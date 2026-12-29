/* Static content checks: run `node tests/check_content.js` from the repo root. No browser needed. */
const fs = require('fs');
const MFILES = fs.readdirSync('src').filter((f) => /^mission\d+\.js$/.test(f)).sort((a, b) => parseInt(a.slice(7)) - parseInt(b.slice(7)));
const src = ['content.js'].concat(MFILES).map((f) => fs.readFileSync('src/' + f, 'utf8')).join('\n');
const eng = fs.readFileSync('src/engine.js', 'utf8');
global.window = {};
global.G = { has: () => false, f: () => false, evidence: () => 'thin', picked: () => false, hasNote: () => false, m1: () => false, m1picked: () => false, mh: () => false, S: { history: {}, lg: {} }, purse: () => 0 };
eval(src + '\n;global.__C = { NODES, PRESENT, CLUES, CLUE_ORDER, NOTES, NOTE_ORDER, LEDGER, MODS, LOGIC, PROP, KK, GRAIN: typeof GRAIN !== "undefined" ? GRAIN : undefined };' + (src.includes('const MISSIONS') ? 'global.__C.MISSIONS = MISSIONS;' : ''));
const { NODES, PRESENT, CLUES, CLUE_ORDER, NOTES, NOTE_ORDER, LEDGER, MODS, LOGIC, PROP, KK } = global.__C; const GRAIN_ = global.__C.GRAIN;
const problems = [];
const ids = new Set(Object.keys(NODES));
const dyn = new Set(['dock.idle', 'oren.rev', 'm2.wb', 'm2.bid', 'm3.lg']); // built at runtime, or a journal place-name prefix
// every quoted node-like id used anywhere must exist
for (const text of [src, eng]) for (const m of text.matchAll(/['"]([a-z][a-z0-9]*\.[A-Za-z0-9.]+)['"]/g)) {
  const id = m[1]; const head = id.split('.')[0];
  if (!/^(intro|oren|fenn|ludo|tobin|sabine|hollis|dell|wren|harbor|station|log|stain|roster|pipe|sign|graffiti|notice|poster|rope|pump|fountain|door|owls|bench|box|hale|hear|rebuild|epi|saya|gorran|porter|mother|arno|dock|m[0-9]|p)$/.test(head)) continue;
  if (id.endsWith('.') || id.startsWith('p.') && !ids.has(id) && id.split('.').length < 3) continue;
  const isPrefix = [...ids].some((n) => n.startsWith(id + '.')); // journal place-name prefixes
  if (!ids.has(id) && !dyn.has(id) && !/^m\d+\.lg$/.test(id) && !isPrefix) problems.push('missing node ' + id);
}
for (const [id, n] of Object.entries(NODES)) {
  for (const c of n.ch || []) if (c.present && !PRESENT[id]) problems.push('show choice without PRESENT at ' + id);
  if (!n.ch && !n.end && n.next == null) problems.push('dead end (no ch/next/end) at ' + id);
}
// evidence table: every clue of the same mission classed at every moment
const tiers = {};
for (const [id, P] of Object.entries(PRESENT)) {
  if (!NODES[id]) problems.push('PRESENT for missing node ' + id);
  const pool = (P.pool || CLUE_ORDER);
  for (const cl of pool) {
    const inOk = P.ok[cl], inMiss = P.miss && P.miss[cl], un = (P.unreachable || []).includes(cl);
    if ([inOk, inMiss, un].filter(Boolean).length !== 1) problems.push(`clue ${cl} at ${id} must be classed exactly once (ok/miss/unreachable)`);
    if (inOk && !['strong', 'partial'].includes(inOk.tier)) problems.push(`clue ${cl} at ${id} has no tier`);
    if (inOk && (!inOk.go || !NODES[inOk.go])) problems.push(`clue ${cl} at ${id} goes nowhere`);
    if (inOk && !inOk.why) problems.push(`clue ${cl} at ${id} has no why`);
    const al = inOk && inOk.alt; // an alternate tier that applies in some states (e.g. a witness who isn't there to be questioned)
    if (al && (typeof al.when !== 'function' || !['strong', 'partial'].includes(al.tier) || !al.go || !NODES[al.go] || !al.why)) problems.push(`clue ${cl} at ${id}: alternate needs when, tier, go and why`);
    tiers[id] = tiers[id] || { strong: [], partial: [], miss: [], unreachable: [] };
    tiers[id][inOk ? inOk.tier : inMiss ? 'miss' : 'unreachable'].push(cl);
  }
  for (const cl of Object.keys(P.ok).concat(Object.keys(P.miss || {}))) if (!CLUES[cl]) problems.push('unknown clue ' + cl + ' at ' + id);
}
for (const k of NOTE_ORDER) if (!NOTES[k]) problems.push('note order missing ' + k);
// the engine's table of ending titles (campaign record, replay menu) must match each mission's own end screen
{ const blk = eng.slice(eng.indexOf('const ENDING_TITLES = {'), eng.indexOf('};', eng.indexOf('const ENDING_TITLES = {')));
  for (const m of blk.matchAll(/^\s+(\d): \{([^\n]*)\},?$/gm)) {
    const n = +m[1]; if (n < 2) continue;
    const src_ = MODS[n].endInfo.toString();
    for (const t of m[2].matchAll(/(\w+): '([^']+)'/g)) if (!src_.includes("['" + t[2] + "'")) problems.push(`ENDING_TITLES ${n}.${t[1]} "${t[2]}" not on Mission ${n}'s end screen`);
    const keys = [...m[2].matchAll(/(\w+): '/g)].map((x) => x[1]); const want = [...src_.matchAll(/(\w+): \['/g)].map((x) => x[1]);
    if (keys.sort().join() !== want.sort().join()) problems.push(`ENDING_TITLES ${n} keys ${keys} differ from end screen ${want}`);
  } }
for (const k of Object.keys(NOTES)) if (!NOTE_ORDER.includes(k)) problems.push('note not in order ' + k);
for (const m of (src + eng).matchAll(/G\.note\('([a-z0-9]+)'/g)) if (!NOTES[m[1]]) problems.push('unknown note ' + m[1]);
for (const m of (src + eng).matchAll(/G\.clue\('([a-z0-9]+)'/g)) if (!CLUES[m[1]]) problems.push('unknown clue ' + m[1]);
for (const [k, c] of Object.entries(CLUES)) if (!c.short) problems.push('no short for ' + k);
// ledger arithmetic must match what the script says
const R = LEDGER.rows; const cnt = (w) => R.filter((r) => r[1] === w).length;
const want = { harbor: 26, fountain: 3, rope: 0, unknown: 2 };
for (const [w, n] of Object.entries(want)) if (cnt(w) !== n) problems.push(`ledger ${w} sick ${cnt(w)} != ${n}`);
if (R.length !== 31) problems.push('ledger rows ' + R.length);
const D = LEDGER.doors; if (D.harbor + D.fountain + D.rope + D.unknown !== LEDGER.doorsTotal) problems.push('door total mismatch');
const rate = (w) => cnt(w) / D[w];
if (Math.abs(rate('harbor') - 0.2) > 0.03) problems.push('harbor rate not about one in five: ' + rate('harbor'));
if (Math.abs(1 / rate('fountain') - 30) > 3) problems.push('fountain rate not about one in thirty: ' + rate('fountain'));
const first = Math.max(...R.map((r) => r[2])); const before = R.filter((r) => r[2] > LEDGER.shipDay);
if (first - LEDGER.shipDay !== 4 || before.length !== 1 || !/Tobin/.test(before[0][3])) problems.push('first case must be Tobin’s son, alone, four days before the ship');
const lastWeek = R.filter((r) => r[2] <= 7).length; if (!(lastWeek > 11)) problems.push('last week must exceed the epilogue’s eleven: ' + lastWeek);
if (R.filter((r) => r[1] === 'fountain' && /docks/.test(r[3])).length !== 2) problems.push('two Fountain households must work the docks');
// reference answers worked out by hand (GPT's LRv2 list), independent of the authored puzzles: the evaluators themselves must give them
{ const rows = [[false, false], [false, true], [true, false], [true, true]];   // (P, Q) = FF, FT, TF, TT
  const tbl = (F) => rows.map(([p, q]) => (PROP.val(F, { P: p, Q: q }) ? 'T' : 'F')).join(',');
  const P_ = { v: 'P' }, Q_ = { v: 'Q' };
  if (tbl({ if: [P_, Q_] }) !== 'T,T,F,T') problems.push('reference: "P only if Q" over FF,FT,TF,TT must be T,T,F,T; got ' + tbl({ if: [P_, Q_] }));
  if (tbl({ if: [Q_, P_] }) !== 'T,F,T,T') problems.push('reference: "P if Q" over FF,FT,TF,TT must be T,F,T,T; got ' + tbl({ if: [Q_, P_] }));
  // one truth-teller and one liar both answer No to "Does your partner tell the truth?", so it can't tell them apart
  if (KK.answer('otherTrue', true, 'W') !== false || KK.answer('otherTrue', false, 'W') !== false || KK.works('otherTrue')) problems.push('reference: both clerks must answer No to "Does your partner tell the truth?", and it must not work');
  // modern (empty-class) convention: "All A are B" doesn't give "Some A are B"; adding "some A exists" does
  if (LOGIC.valid(['A', 'B'], [{ all: ['A', 'B'] }], { some: ['A', 'B'] })) problems.push('reference: "All A are B" must not establish "Some A are B" when A may be empty');
  if (!LOGIC.valid(['A', 'B'], [{ all: ['A', 'B'] }, { exists: ['A'] }], { some: ['A', 'B'] })) problems.push('reference: with "an A exists" added, "Some A are B" must follow');
  // the levy: 600 collected evenly over five years is 120 a year; with 40 saved by the orders, the year's surplus is 160
  const yb = NODES['m4.year'].t, lv = (NODES['m2.levy'] || {}).t || '';
  if (600 / 5 !== 120 || !/Surplus: 160 crowns/.test(yb) || !/120, the year’s Harbor Levy/.test(yb) || !/one to forty, 40/.test(yb)) problems.push('reference: the year-book must show 160 = 120 levy + 40 saved');
  if (!/Five years of entries: six hundred crowns/.test(typeof lv === 'function' ? lv() : lv)) problems.push('reference: Mission 2 must record six hundred crowns over five years');
  // optional fixture: 9 spoiled crates among 108 flagged is 8⅓ %; against a base rate of one in twelve, that is no difference
  if (Math.abs(9 / 108 - 1 / 12) > 1e-12 || LOGIC.rateClaim({ observed: { n: 9, of: 108 }, base: 1 / 12 }) !== 'same') problems.push('reference: 9 of 108 is 8⅓%, the same as a one-in-twelve base rate');
  if (LOGIC.rateClaim({ observed: { n: 30, of: 40 }, base: 0.75 }) !== 'same') problems.push('reference: 30 of 40 against a base rate of three in four is no difference'); }
// v0.6.2 reasoning corrections, with expected answers worked out by hand (not read from the evaluators)
{ const L6 = MODS[6].logic, byId = (P, id) => LOGIC.items(P).find((x) => x.id === id);
  // sources: two sources are independent when they have different origins; a shared interest alone does not make them dependent
  const expectIndep = { a: false, b: true, c: false, d: true, e: false, f: true };
  for (const [id, want] of Object.entries(expectIndep)) { const it = byId(L6.sources, id); if (!it) problems.push('M6 sources: missing pair ' + id); else if (LOGIC.right(L6.sources, it) !== want) problems.push('M6 sources: pair ' + id + ' should be ' + (want ? 'independent' : 'not independent')); }
  // fits: no account is excluded by weather alone, and each excluded account contradicts an explicit observation
  const F = L6.fits;
  if (F.statements.some((x) => /lightning/i.test(x.t) && x.contradicts.length)) problems.push('M6 fits: lightning must not be excluded by the weather');
  if (Object.keys(F.observations).some((k) => /clear|night|weather/i.test(F.observations[k]))) problems.push('M6 fits: weather must not be used as an observation');
  for (const x of F.statements) if (x.contradicts.some((k) => !F.observations[k])) problems.push('M6 fits: ' + x.id + ' contradicts an unknown observation');
  const fitting = F.statements.filter((x) => !x.contradicts.length).map((x) => x.id).sort().join();
  if (fitting !== 'c,d') problems.push('M6 fits: the accident (c) and the deliberate fire (d) should be the accounts that fit; got ' + fitting);
  // the glass and crowd are stated as observations, not as general rules about heat or crowds
  const everyM6 = Object.values(NODES).filter((n) => n && typeof n.t === 'string').map((n) => n.t).join(' ') + JSON.stringify(Object.values(CLUES).map((c) => c.text + c.short));
  if (/Heat (blows|bursts) glass outward/i.test(everyM6)) problems.push('M6: a general rule about heat and glass is still stated');
  // Mission 3: no line claims Sallow's own presence disproves the rule
  const m3 = JSON.stringify(Object.entries(NODES).filter(([k]) => k.startsWith('m3.c.3')).map(([, v]) => v.t));
  if (/absurd|would convict you too/i.test(m3)) problems.push('M3: Sallow\u2019s presence must not be presented as disproving his rule'); }
// logic doors and locks: every authored verdict must agree with the exact evaluators (LOGIC / PROP / KK)
let doors = 0;
for (const M of Object.values(MODS)) for (const [id, P] of Object.entries(M.logic || {})) {
  doors++;
  const items = LOGIC.items(P), ok = items.map((it) => LOGIC.right(P, it)), fs_ = (L) => L.map((x) => x.f);
  const sys = P.sys === 'prop' ? PROP : null;
  if (P.premises) { const consistent = sys ? PROP.sat(P.terms, fs_(P.premises)) : LOGIC.worlds(P.terms, LOGIC.consts(fs_(P.premises))).some((w) => fs_(P.premises).every((x) => LOGIC.holds(x, w, P.terms))); if (!consistent) problems.push(id + ': premises can never all be true'); }
  const yesRe = { follows: /^Follows/, question: /^Works/, sample: /^Fair/, design: /^Needed/, sources: /^Independent/, fits: /^Fits/, budget: /^Fits/ }[P.type] || /^Yes/;
  if (P.type === 'budget') for (const it of items) { for (const k of Object.keys(it.alloc)) if (P.costs[k] == null) problems.push(id + ' ' + it.id + ': unknown claim ' + k); const sum = Object.values(it.alloc).reduce((x, y) => x + y, 0); const m = it.why.match(/([\d,]+) crowns/); if (m && +m[1].replace(/,/g, '') !== sum) problems.push(id + ' ' + it.id + ': text says ' + m[1] + ' crowns, the package is ' + sum); }
  if (P.type === 'fits') for (const it of items) for (const o of it.contradicts) if (!P.observations[o]) problems.push(id + ' ' + it.id + ': contradicts unknown observation ' + o);
  if (P.type === 'design') { const got = new Set(items.filter((it, i) => ok[i]).flatMap((it) => it.adds)); for (const n of P.needs) if (!got.has(n)) problems.push(id + ': the right steps never supply ' + n); }
  items.forEach((it, i) => { if (ok[i] !== yesRe.test(it.why)) problems.push(`${id} ${it.id}: evaluator says ${ok[i] ? 'right' : 'wrong'}, the text says otherwise`); });
  if (LOGIC.multi(P)) { if (!ok.some(Boolean) || ok.every(Boolean)) problems.push(id + ': needs both right and wrong items'); }
  else if (ok.filter(Boolean).length !== 1) problems.push(id + ': must have exactly one right answer, has ' + ok.filter(Boolean).length);
  if (P.type === 'follows') for (const st of P.statements) { const m = st.why.match(/Add "there is at least one (\w+)"/); if (m && !P.terms.some((x) => LOGIC.valid(P.terms, fs_(P.premises).concat([{ exists: [x] }]), st.f))) problems.push(`${id} ${st.id}: adding an existence premise doesn't make it follow`); }
  if (P.type === 'counter' && LOGIC.valid(P.terms, fs_(P.premises), P.conclusion.f)) problems.push(id + ': the form is valid, so no counterexample can exist');
  if (P.type === 'missing') { if ((sys || LOGIC).valid(P.terms, fs_(P.premises), P.conclusion.f)) problems.push(id + ': already valid without a missing premise'); for (const o of P.options) if (o.circular && JSON.stringify(o.f) !== JSON.stringify(P.conclusion.f)) problems.push(`${id} ${o.id}: marked circular but isn't the conclusion`); }
  if (P.type === 'who' && KK.solutions(P).length !== 1) problems.push(id + ': the speakers’ statements must fix exactly one answer, they fix ' + KK.solutions(P).length);
  if (P.note ? !NOTES[P.note[0]] : typeof P.done !== 'function') problems.push(id + ': bad note');
}
// Mission 5 numbers: the granary, the sour count, the sample and the week-later count must agree with the script
if (typeof GRAIN_ !== 'undefined') {
  const st = GRAIN_.stacks, sacks = st.front.sacks + st.middle.sacks + st.back.sacks, moldy = st.front.moldy + st.middle.moldy + st.back.moldy;
  if (sacks !== 2000 || moldy !== 220 || st.front.moldy !== 0 || st.middle.moldy !== 40 || st.back.moldy !== 180) problems.push('granary numbers changed: update the week-later text');
  if (Math.abs(moldy / sacks - 1 / 9) > 0.005) problems.push('granary moldy rate is not about one in nine');
  if (GRAIN_.sour.n / GRAIN_.sour.of !== GRAIN_.vessariShare) problems.push('the sour count should match the Vessari share exactly');
  if (!LOGIC.fairDraw({ front: st.front.sacks, middle: st.middle.sacks, back: st.back.sacks }, { front: GRAIN_.sample.front, middle: GRAIN_.sample.middle, back: GRAIN_.sample.back })) problems.push('the fair sample is not proportional');
  if (GRAIN_.sample.moldy !== GRAIN_.sample.moldyBack || GRAIN_.sample.front + GRAIN_.sample.middle + GRAIN_.sample.back !== 20) problems.push('sample text: twenty sacks, both moldy from the back');
  const exp = GRAIN_.sample.back * st.back.moldy / st.back.sacks + GRAIN_.sample.middle * st.middle.moldy / st.middle.sacks; if (Math.abs(exp - GRAIN_.sample.moldy) > 1) problems.push('sample result far from what the granary would give: expected ' + exp);
  const w = MODS[5].weekLater.toString(); if (!/220 of 2,000/.test(w) || !/40 in the middle, 180 at the back/.test(w)) problems.push('week-later count text does not match GRAIN');
}
// each mission's clues: present in its own PRESENT pools only
for (const M of Object.values(MODS)) for (const cl of M.clueOrder || []) if (!CLUES[cl]) problems.push('mission ' + M.n + ' unknown clue ' + cl);
// v0.8.7: Academy toys inside the story. Every pour's feedback starts with its computed verdict (ACL.pour), an invalid
// vessel has exactly one leak beside a hold and a won't-pour, and each call maps to a real choice of that node:
// the right call ("it leaks") to a choice explained as good, the wrong call to one that isn't.
let toys = 0;
{ const ctx = require('vm').createContext({ console, window: {} });
  require('vm').runInContext(['content.js'].concat(MFILES, ['academy.js']).map((f) => fs.readFileSync('src/' + f, 'utf8')).join('\n') + '\n;globalThis.__ACL = ACL;', ctx);
  const ACL = ctx.__ACL, tone = (c) => { const w = typeof c.why === 'function' ? c.why() : c.why; return w && w.tone; };
  for (const [id, n] of Object.entries(NODES)) for (const c of n.ch || []) {
    if (!c.toy) continue; toys++; const T0 = c.toy, at = id + ' toy: ';
    if (!T0.step || T0.step.kind !== 'cistern' || (T0.step.vessels || []).length !== 1) { problems.push(at + 'must be one Cistern vessel'); continue; }
    const v = T0.step.vessels[0], fates = v.tray.map((x) => ACL.pour(v, x.people));
    if (ACL.sealed(v)) problems.push(at + 'a sealed story vessel is not supported yet');
    v.tray.forEach((x, j) => { const r = fates[j], lead = r.fate === 'nopour' ? 'Won’t pour: premise ' + (r.premise + 1) + ' is false here.' : r.fate === 'holds' ? 'Holds:' : 'Leaks:';
      if (!x.why.startsWith(lead)) problems.push(at + x.id + ' should start "' + lead + '"');
      if (r.fate === 'leak' && !/Invalid\.$/.test(x.why)) problems.push(at + x.id + ' leak should end "Invalid."'); });
    if (fates.filter((r) => r.fate === 'leak').length !== 1 || !fates.some((r) => r.fate === 'holds') || !fates.some((r) => r.fate === 'nopour')) problems.push(at + 'needs one leak, a hold and a won’t-pour');
    const right = n.ch.find((x) => x.id === T0.map.leaky), wrong = n.ch.find((x) => x.id === T0.map.sealed);
    if (!right || !wrong || right.toy || wrong.toy) problems.push(at + 'calls must map to this node’s own choices');
    for (const k of ['leaky', 'sealed']) if (T0.react && !NODES[T0.react[k]]) problems.push(at + 'reaction to ' + k + ' is not a node');
    else if (tone(right) !== 'good' || tone(wrong) === 'good') problems.push(at + 'the right call must map to a good choice, the wrong one to a choice that isn’t');
  }
}
console.log([...new Set(problems)].join('\n') || 'CONTENT CHECKS OK', '| nodes', ids.size, '| logic doors', doors, '| story toys', toys);
console.log(JSON.stringify(tiers));
process.exit(problems.length ? 1 : 0);
