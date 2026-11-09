/* Lantern Academy content checks (v0.7.0). No browser. Run from the repo root: node tests/academy_content.js
   Every authored answer is checked against the exact evaluators (LOGIC from content.js, ACL from academy.js), so a typo in
   an answer, a puzzle with two solutions, or feedback that says "Valid" about an invalid argument fails here.
   node tests/academy_content.js --mutate   applies deliberate mistakes one at a time and fails unless each is caught. */
'use strict';
const fs = require('fs'), vm = require('vm');
const read = (f) => fs.readFileSync('src/' + f, 'utf8');
const MFILES = fs.readdirSync('src').filter((f) => /^mission\d+\.js$/.test(f)).sort((a, b) => parseInt(a.slice(7)) - parseInt(b.slice(7)));

function load() {
  const G = { acHas: () => false, acDone: () => false, acEarn: () => {}, acWorkshop: () => {}, acMap: () => {}, acGate: () => {} };
  const ctx = vm.createContext({ console, window: {}, G, pointTo: () => {} });
  vm.runInContext(['content.js'].concat(MFILES, ['academy.js']).map(read).join('\n') + '\n;globalThis.__A = { ACADEMY, ACL, LOGIC, NODES, SPEAKERS };', ctx);
  return ctx.__A;
}

function check(A) {
  const { ACADEMY, ACL, LOGIC, NODES, SPEAKERS } = A, P = [];
  const fail = (m) => P.push(m);
  // dialogue: every link exists, no dead ends, every speaker is known, the Socrates scene is labelled as imagined
  for (const [id, n] of Object.entries(NODES)) {
    if (!id.startsWith('ac.')) continue;
    if (!SPEAKERS[n.sp]) fail('unknown speaker ' + n.sp + ' at ' + id);
    if (n.next && !NODES[n.next]) fail('missing next ' + n.next + ' at ' + id);
    for (const c of n.ch || []) if (c.go && !NODES[c.go]) fail('missing choice target ' + c.go + ' at ' + id);
    if (!n.ch && !n.end && n.next == null) fail('dead end at ' + id);
  }
  const first = String(NODES['ac.soc.0'] && NODES['ac.soc.0'].t || '');
  if (!/imagined/i.test(first) || !/not Plato/i.test(first)) fail('the Socrates scene must say at its start that it is imagined, not Plato’s words');
  const key = NODES['ac.soc.7'];
  if (!key || !key.key || (key.ch || []).filter((c) => c.why && c.why.tone === 'good').length !== 1) fail('the Socrates key moment needs exactly one rewarded answer');
  // entities: every action leads to a node that exists; ids unique; the hidden card is hidden
  const ids = new Set();
  for (const e of ACADEMY.ents) {
    if (ids.has(e.id)) fail('duplicate entity ' + e.id); ids.add(e.id);
    if (e.act) { const r = e.act(); if (r && !NODES[r]) fail('entity ' + e.id + ' opens missing node ' + r); }
    if (e.kind === 'npc' && !ACADEMY.looks[e.look]) fail('no look for ' + e.id);
  }
  if (!ACADEMY.ents.some((e) => e.id === 'liar' && e.hidden)) fail('the Liar card must be hidden');
  // cards and skills
  const cardIds = ACADEMY.CARDS.map((c) => c.id);
  if (new Set(cardIds).size !== cardIds.length) fail('duplicate card ids');
  for (const c of ACADEMY.CARDS) if (!c.text || !c.tool || !c.how) fail('card ' + c.id + ' needs text, a tool use and how to earn it');
  for (const ad of ACADEMY.ADVENTURES) for (const s of ad.skills) if (!ACADEMY.SKILLS[s]) fail('adventure ' + ad.n + ' names unknown skill ' + s);
  if (ACADEMY.ADVENTURES.length !== 8) fail('there must be eight adventures');
  // benches: SHOW first, APPLY last, at least one guided step; every graded step checked by its evaluator
  for (const [wid, W] of Object.entries(ACADEMY.WORKSHOPS)) for (const b of W.benches) {
    const at = (i) => wid + '/' + b.id + ' step ' + (i + 1);
    if (!ACADEMY.SKILLS[b.skill]) fail('bench ' + b.id + ' unknown skill');
    if (!cardIds.includes(b.card)) fail('bench ' + b.id + ' unknown card');
    const k0 = b.steps[0].kind; if (k0 !== 'show' && k0 !== 'demo') fail(at(0) + ' must show (SHOW comes first)');
    if (!b.steps[b.steps.length - 1].apply) fail(wid + '/' + b.id + ': last step must be applied on your own');
    if (!b.steps.some((s) => s.guided)) fail(wid + '/' + b.id + ': needs a guided step');
    if (b.steps.some((s, i) => s.apply && i !== b.steps.length - 1)) fail(wid + '/' + b.id + ': only the last step is "on your own"');
    let lastPz = null;
    b.steps.forEach((s, i) => {
      if (s.kind === 'show' && !(s.frames && s.frames.length)) fail(at(i) + ': show without frames');
      if (s.kind === 'tag') {
        const conc = s.sentences.filter((x) => x.role === 'conclusion').length;
        if (conc !== 1) fail(at(i) + ': exactly one conclusion');
        if (!s.sentences.some((x) => x.role === 'premise')) fail(at(i) + ': no premise');
        if (s.sentences.some((x) => x.role === 'neither') && !s.apply) fail(at(i) + ': "neither" only appears when applying on your own');
        if (s.guided && !s.sentences.some((x) => x.given)) fail(at(i) + ': a guided tag step marks something for you');
      }
      if (s.kind === 'counter') {
        const right = s.options.filter((o) => ACL.isCounter(s.claim, o.v));
        if (right.length !== 1) fail(at(i) + ': exactly one counterexample (found ' + right.length + ')');
        for (const o of s.options) {
          const isC = ACL.isCounter(s.claim, o.v), meets = !!s.claim.if(o.v);
          if (isC && !/breaks|shows|wrong|false/i.test(o.why)) fail(at(i) + ': the counterexample’s feedback should say it breaks the claim: ' + o.t);
          if (!isC && meets && !/fits|can’t refute/i.test(o.why)) fail(at(i) + ': a case that fits the claim should say so: ' + o.t);
          if (!isC && !meets && !/isn’t about|says nothing|isn’t divisible|aren’t all equal/i.test(o.why)) fail(at(i) + ': a case outside the condition should say the claim isn’t about it: ' + o.t);
        }
      }
      if (s.kind === 'pick') { if (s.options.filter((o) => o.ok).length !== 1) fail(at(i) + ': exactly one rewarded option'); }
      if (s.kind === 'valid') for (const it of s.items) {
        const v = LOGIC.valid(it.terms, it.f.p, it.f.c);
        const says = /\bInvalid\b/.test(it.why) ? false : /\bValid\b/.test(it.why) ? true : null;
        if (says === null) fail(at(i) + ': feedback must say Valid or Invalid: ' + it.conclusion);
        else if (says !== v) fail(at(i) + ': feedback says ' + (says ? 'Valid' : 'Invalid') + ' but the argument is ' + (v ? 'valid' : 'invalid') + ': ' + it.conclusion);
        if (it.premises.length !== it.f.p.length) fail(at(i) + ': premises and formal premises differ in number');
      }
      if (s.kind === 'world') {
        if (LOGIC.valid(s.terms, s.f.p, s.f.c)) fail(at(i) + ': the argument must be invalid');
        const right = s.options.filter((o) => ACL.breaksArgument(s.terms, s.f.p, s.f.c, o.people));
        if (right.length !== 1) fail(at(i) + ': exactly one situation shows it invalid (found ' + right.length + ')');
        for (const o of s.options) if (ACL.breaksArgument(s.terms, s.f.p, s.f.c, o.people) !== /invalid\.?$/i.test(o.why.trim()) && ACL.breaksArgument(s.terms, s.f.p, s.f.c, o.people)) fail(at(i) + ': the right situation’s feedback must end by saying the argument is invalid');
      }
      if (s.kind === 'demo' || s.kind === 'grid') {
        const pz = s.puzzle === 'same' ? lastPz : s.puzzle; if (!pz) { fail(at(i) + ': no puzzle'); return; } lastPz = pz;
        const n = ACL.solutions(pz).length; if (n !== 1) fail(at(i) + ': the puzzle must have exactly one solution (has ' + n + ')');
        for (const c of pz.clues) if (!c.t) fail(at(i) + ': clue without text');
        // in the puzzles the player solves, every clue is needed: dropping it allows more than one arrangement
        if (s.kind === 'grid') pz.clues.forEach((c, j) => { const rest = Object.assign({}, pz, { clues: pz.clues.filter((_, k) => k !== j) }); if (ACL.solutions(rest).length === 1) fail(at(i) + ': clue ' + (j + 1) + ' isn’t needed'); });
        if (s.kind === 'demo') {
          if (s.narration.length !== pz.clues.length) fail(at(i) + ': one narration line per clue');
          s.expect.forEach((ex, j) => { const poss = ACL.possible(pz, j + 1); for (const [p, seats] of Object.entries(ex)) if (JSON.stringify(poss[p]) !== JSON.stringify(seats)) fail(at(i) + ': after clue ' + (j + 1) + ' the grid for ' + p + ' is ' + poss[p] + ', the narration says ' + seats); });
        }
        if (s.kind === 'grid' && !s.solve) {
          const a = ACL.possible(pz, s.given), b = ACL.possible(pz, s.target);
          if (JSON.stringify(a) === JSON.stringify(b)) fail(at(i) + ': the step asks for nothing new');
        }
        if (s.kind === 'grid' && s.solve && s.given) {
          const a = ACL.possible(pz, s.given); if (pz.people.every((p) => a[p].length === 1)) fail(at(i) + ': already solved before the player starts');
        }
      }
    });
  }
  return P;
}

const base = load(); const problems = check(base);
if (process.argv.includes('--mutate')) {
  if (problems.length) { console.log('base content already fails:\n' + problems.join('\n')); process.exit(1); }
  const W = (A) => A.ACADEMY.WORKSHOPS;
  const muts = [
    ['a counterexample option that fits the claim', (A) => { W(A).argument.benches[1].steps[1].options[1].v = 8; }],
    ['validity feedback that says Valid about an invalid argument', (A) => { const it = W(A).argument.benches[3].steps[1].items[1]; it.why = it.why.replace('Invalid', 'Valid'); }],
    ['a valid argument offered as the invalid one', (A) => { const s = W(A).argument.benches[3].steps[3]; s.f.c = { some: ['dreamer', 'sailor'] }; }],
    ['a puzzle with a clue removed (two solutions)', (A) => { W(A).deduction.benches[0].steps[3].puzzle.clues.pop(); }],
    ['a demo narration that disagrees with the grid', (A) => { W(A).deduction.benches[0].steps[0].expect[1] = { Ana: [1] }; }],
    ['two rewarded strawman replies', (A) => { W(A).argument.benches[2].steps[1].options.forEach((o) => { o.ok = true; }); }],
    ['a bench that skips SHOW', (A) => { W(A).argument.benches[0].steps.shift(); }],
    ['two conclusions in one argument', (A) => { W(A).argument.benches[0].steps[2].sentences.forEach((x) => { x.role = 'conclusion'; }); }],
    ['a broken dialogue link', (A) => { A.NODES['ac.soc.3'].next = 'ac.soc.missing'; }],
  ];
  let caught = 0;
  for (const [name, m] of muts) { const A = load(); m(A); const p = check(A); console.log((p.length ? 'caught  ' : 'MISSED  ') + name + (p.length ? '  (' + p[0] + ')' : '')); if (p.length) caught++; }
  console.log(caught === muts.length ? 'ACADEMY MUTATIONS ALL CAUGHT | ' + caught : 'ACADEMY MUTATIONS MISSED ' + (muts.length - caught));
  process.exit(caught === muts.length ? 0 : 1);
}
if (problems.length) { console.log('ACADEMY CONTENT PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
const A = base.ACADEMY, steps = Object.values(A.WORKSHOPS).flatMap((W) => W.benches.flatMap((b) => b.steps));
console.log('ACADEMY CONTENT CHECKS OK | benches ' + Object.values(A.WORKSHOPS).reduce((n, W) => n + W.benches.length, 0) + ' | steps ' + steps.length + ' | cards ' + A.CARDS.length + ' | dialogue nodes ' + Object.keys(base.NODES).filter((k) => k.startsWith('ac.')).length);
