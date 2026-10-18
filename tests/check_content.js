/* Static content checks: run `node tests/check_content.js` from the repo root. No browser needed. */
const fs = require('fs');
const src = ['content.js', 'mission2.js', 'mission3.js'].map((f) => fs.readFileSync('src/' + f, 'utf8')).join('\n');
const eng = fs.readFileSync('src/engine.js', 'utf8');
global.window = {};
global.G = { has: () => false, f: () => false, evidence: () => 'thin', picked: () => false, hasNote: () => false, m1: () => false, m1picked: () => false, mh: () => false, S: { history: {}, lg: {} }, purse: () => 0 };
eval(src + '\n;global.__C = { NODES, PRESENT, CLUES, CLUE_ORDER, NOTES, NOTE_ORDER, LEDGER, MODS, LOGIC };' + (src.includes('const MISSIONS') ? 'global.__C.MISSIONS = MISSIONS;' : ''));
const { NODES, PRESENT, CLUES, CLUE_ORDER, NOTES, NOTE_ORDER, LEDGER, MODS, LOGIC } = global.__C;
const problems = [];
const ids = new Set(Object.keys(NODES));
const dyn = new Set(['dock.idle', 'oren.rev', 'm2.wb', 'm2.bid', 'm3.lg']); // built at runtime, or a journal place-name prefix
// every quoted node-like id used anywhere must exist
for (const text of [src, eng]) for (const m of text.matchAll(/['"]([a-z][a-z0-9]*\.[A-Za-z0-9.]+)['"]/g)) {
  const id = m[1]; const head = id.split('.')[0];
  if (!/^(intro|oren|fenn|ludo|tobin|sabine|hollis|dell|wren|harbor|station|log|stain|roster|pipe|sign|graffiti|notice|poster|rope|pump|fountain|door|owls|bench|box|hale|hear|rebuild|epi|saya|gorran|porter|mother|arno|dock|m[0-9]|p)$/.test(head)) continue;
  if (id.endsWith('.') || id.startsWith('p.') && !ids.has(id) && id.split('.').length < 3) continue;
  const isPrefix = [...ids].some((n) => n.startsWith(id + '.')); // journal place-name prefixes
  if (!ids.has(id) && !dyn.has(id) && !isPrefix) problems.push('missing node ' + id);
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
    tiers[id] = tiers[id] || { strong: [], partial: [], miss: [], unreachable: [] };
    tiers[id][inOk ? inOk.tier : inMiss ? 'miss' : 'unreachable'].push(cl);
  }
  for (const cl of Object.keys(P.ok).concat(Object.keys(P.miss || {}))) if (!CLUES[cl]) problems.push('unknown clue ' + cl + ' at ' + id);
}
for (const k of NOTE_ORDER) if (!NOTES[k]) problems.push('note order missing ' + k);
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
// logic doors: every authored verdict must agree with the exact evaluator
const sat = (terms, sts) => LOGIC.worlds(terms, LOGIC.consts(sts)).some((w) => sts.every((x) => LOGIC.holds(x, w, terms)));
const fs_ = (L) => L.map((x) => x.f);
let doors = 0;
for (const M of Object.values(MODS)) for (const [id, P] of Object.entries(M.logic || {})) {
  doors++;
  if (!sat(P.terms, fs_(P.premises))) problems.push(id + ': premises can never all be true');
  if (P.type === 'follows') {
    const v = P.statements.map((st) => LOGIC.valid(P.terms, fs_(P.premises), st.f));
    P.statements.forEach((st, i) => { if (v[i] !== /^Follows/.test(st.why)) problems.push(`${id} ${st.id}: evaluator says ${v[i] ? 'follows' : 'does not follow'}, text says otherwise`); });
    if (!v.some(Boolean) || v.every(Boolean)) problems.push(id + ': needs both valid and invalid statements');
    for (const st of P.statements) { const m = st.why.match(/Add "there is at least one (\w+)"/); if (m) { const t = P.terms.find((x) => P.premises.concat(P.statements).some((q) => JSON.stringify(q.f).includes('"' + x + '"')) && true); const ex = P.terms.filter((x) => LOGIC.valid(P.terms, fs_(P.premises).concat([{ exists: [x] }]), st.f)); if (!ex.length) problems.push(`${id} ${st.id}: adding an existence premise doesn't make it follow`); } }
  } else if (P.type === 'counter') {
    const c = P.cards.map((k) => LOGIC.counter(P.terms, fs_(P.premises), P.conclusion.f, P.name, k.in));
    if (c.filter(Boolean).length !== 1) problems.push(id + ': must have exactly one counterexample card, has ' + c.filter(Boolean).length);
    P.cards.forEach((k, i) => { if (c[i] !== /^Yes/.test(k.why)) problems.push(`${id} ${k.id}: evaluator and text disagree`); });
    if (LOGIC.valid(P.terms, fs_(P.premises), P.conclusion.f)) problems.push(id + ': the form is valid, so no counterexample can exist');
  } else if (P.type === 'missing') {
    if (LOGIC.valid(P.terms, fs_(P.premises), P.conclusion.f)) problems.push(id + ': already valid without a missing premise');
    const ok = P.options.map((o) => !o.circular && LOGIC.valid(P.terms, fs_(P.premises).concat([o.f]), P.conclusion.f));
    if (ok.filter(Boolean).length !== 1) problems.push(id + ': must have exactly one right premise, has ' + ok.filter(Boolean).length);
    P.options.forEach((o, i) => { if (ok[i] !== /^Yes/.test(o.why)) problems.push(`${id} ${o.id}: evaluator and text disagree`); if (o.circular && JSON.stringify(o.f) !== JSON.stringify(P.conclusion.f)) problems.push(`${id} ${o.id}: marked circular but isn't the conclusion`); });
  } else problems.push(id + ': unknown door type ' + P.type);
  if (!P.note || !NOTES[P.note[0]]) problems.push(id + ': bad note');
}
// each mission's clues: present in its own PRESENT pools only
for (const M of Object.values(MODS)) for (const cl of M.clueOrder || []) if (!CLUES[cl]) problems.push('mission ' + M.n + ' unknown clue ' + cl);
console.log([...new Set(problems)].join('\n') || 'CONTENT CHECKS OK', '| nodes', ids.size, '| logic doors', doors);
console.log(JSON.stringify(tiers));
process.exit(problems.length ? 1 : 0);
