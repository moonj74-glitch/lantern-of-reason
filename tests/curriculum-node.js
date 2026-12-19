// Plain-Node tests for src/curriculum.js (the Lantern Academy, build section I-2):
// the complete paper-derived fallacy + manipulation-tactic curriculum.
// Run from the repo root: node tests/curriculum-node.js
// No browser, no engine: the curriculum file is loaded in a VM with only a window and a
// localStorage stub, which also proves it defines everything at load time without
// touching engine globals or the DOM.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'src', 'curriculum.js'), 'utf8');

/* localStorage stub that records every key written */
function makeStore() {
  const map = new Map(), written = [];
  return {
    map, written,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { written.push(k); map.set(k, String(v)); },
    removeItem: (k) => map.delete(k),
  };
}

/* load the curriculum exactly as build.py will inline it: after content/missions/gym, before
   engine. Here: standalone, with no engine globals and no document at all. */
function loadCurr(store) {
  const ctx = vm.createContext({ console, window: null, localStorage: store });
  ctx.window = ctx;
  vm.runInContext(src, ctx, { timeout: 5000, filename: 'curriculum.js' });
  return ctx.LR_CURRICULUM;
}

const results = [];
function test(name, fn) {
  try { fn(); results.push([true, name]); }
  catch (e) { results.push([false, name + ' :: ' + (e && e.message)]); }
}

/* ---- the complete inventory derived from the private manuscript (ids + display names) ---- */
const EXPECTED = [
  ['affirming-the-consequent', 'Affirming the consequent', 'fallacy', 'formal'],
  ['denying-the-antecedent', 'Denying the antecedent', 'fallacy', 'formal'],
  ['undistributed-middle', 'The undistributed middle', 'fallacy', 'formal'],
  ['existential-fallacy', 'The existential fallacy', 'fallacy', 'formal'],
  ['red-herring', 'The red herring', 'fallacy', 'relevance'],
  ['appeal-to-emotion', 'Appeals to emotion', 'fallacy', 'relevance'],
  ['appeal-to-force', 'The appeal to force', 'fallacy', 'relevance'],
  ['appeal-to-popularity', 'The appeal to popularity', 'fallacy', 'relevance'],
  ['hasty-generalization', 'Hasty generalization', 'fallacy', 'weak-induction'],
  ['biased-sample', 'The biased sample', 'fallacy', 'weak-induction'],
  ['complex-question', 'The complex question', 'fallacy', 'presumption'],
  ['special-pleading', 'Special pleading', 'fallacy', 'presumption'],
  ['no-true-scotsman', 'No true Scotsman', 'fallacy', 'presumption'],
  ['nirvana-fallacy', 'The nirvana fallacy', 'fallacy', 'presumption'],
  ['suppressed-evidence', 'Suppressed evidence', 'fallacy', 'presumption'],
  ['equivocation', 'Equivocation', 'fallacy', 'ambiguity'],
  ['amphiboly', 'Amphiboly', 'fallacy', 'ambiguity'],
  ['composition', 'The fallacy of composition', 'fallacy', 'illicit-transfer'],
  ['division', 'The fallacy of division', 'fallacy', 'illicit-transfer'],
  ['misleading-average', 'The misleading average', 'fallacy', 'illicit-transfer'],
  ['confirmation-bias', 'Confirmation bias', 'bias', 'bias'],
  ['availability-heuristic', 'The availability heuristic', 'bias', 'bias'],
  ['straw-man', 'The straw man', 'tactic', 'tactics'],
  ['false-dilemma', 'The false dilemma', 'tactic', 'tactics'],
  ['tu-quoque', 'Tu quoque', 'tactic', 'tactics'],
  ['ad-hominem', 'Ad hominem', 'tactic', 'tactics'],
  ['appeal-to-loyalty', 'The appeal to in-group loyalty', 'tactic', 'tactics'],
  ['misused-authority', 'The misused appeal to authority', 'tactic', 'tactics'],
  ['appeal-to-nature', 'The appeal to nature', 'tactic', 'tactics'],
  ['appeal-to-tradition', 'The appeal to tradition', 'tactic', 'tactics'],
  ['goalpost-shifting', 'Goalpost-shifting', 'tactic', 'tactics'],
  ['motte-and-bailey', 'Motte-and-bailey', 'tactic', 'tactics'],
  ['principle-of-charity', 'The principle of charity', 'toolkit', 'toolkit'],
  ['burden-of-proof', 'The burden of proof', 'toolkit', 'toolkit'],
  ['seek-disconfirming', 'Seeking disconfirming evidence', 'toolkit', 'toolkit'],
];

/* ---- load-time purity ---- */
test('loads standalone with no engine globals and no document', () => {
  const c = loadCurr(makeStore());
  assert.ok(c, 'window.LR_CURRICULUM registered');
  for (const f of ['open', 'close', 'isOpen', 'attachTitleButton', 'newStats', 'answerKey', 'grade', 'scoreRound', 'currentRound', 'loadStats', 'saveStats', 'statsLine', 'entry', 'entries']) {
    assert.equal(typeof c[f], 'function', 'exports ' + f);
  }
});

test('registers no campaign mission (MODS untouched)', () => {
  const ctx = vm.createContext({ console, window: null, localStorage: makeStore(), MODS: { 1: {}, 7: {} } });
  ctx.window = ctx;
  vm.runInContext(src, ctx, { timeout: 5000 });
  assert.deepEqual(Object.keys(ctx.MODS), ['1', '7'], 'curriculum must not add to MODS');
  assert.equal(ctx.MODS[7].n, undefined, 'existing mission objects untouched');
});

/* ---- inventory completeness: every fallacy and tactic from the paper is present ---- */
test('every fallacy, bias, tactic and toolkit item from the paper is present, exactly once', () => {
  const c = loadCurr(makeStore());
  assert.equal(c.ENTRIES.length, EXPECTED.length, 'entry count');
  const ids = new Set();
  for (const [id, name, kind, family] of EXPECTED) {
    const e = c.entry(id);
    assert.ok(e, 'missing entry ' + id);
    assert.ok(!ids.has(id), 'duplicate entry ' + id); ids.add(id);
    assert.equal(e.name, name, id + ': name');
    assert.equal(e.kind, kind, id + ': kind');
    assert.equal(e.family, family, id + ': family');
  }
  for (const e of c.ENTRIES) assert.ok(EXPECTED.some((x) => x[0] === e.id), 'unexpected extra entry ' + e.id);
});

test('every entry is well-formed and belongs to a declared family', () => {
  const c = loadCurr(makeStore());
  const famIds = new Set(c.FAMILIES.map((f) => f.id));
  assert.equal(c.FAMILIES.length, 9, 'nine families mirroring the paper taxonomy');
  for (const e of c.ENTRIES) {
    assert.ok(famIds.has(e.family), e.id + ': known family');
    assert.ok(['fallacy', 'bias', 'tactic', 'toolkit'].includes(e.kind), e.id + ': kind');
    assert.ok(e.name && e.summary && e.tell && e.answer, e.id + ': prose fields present');
    assert.ok(e.ex && e.ex.who && e.ex.line, e.id + ': synthetic example present');
    assert.ok(Array.isArray(e.cite) && e.cite.length > 0, e.id + ': citations present');
  }
});

/* ---- citations preserved ---- */
test('the manuscript bibliography is preserved verbatim (12 references)', () => {
  const c = loadCurr(makeStore());
  assert.equal(c.BIBLIOGRAPHY.length, 12, 'twelve references');
  const frags = [
    ['Aristotle', 'Sophistical Refutations', 'Pickard-Cambridge', '1928'],
    ['Copi', 'Cohen', 'Introduction to Logic', '2009'],
    ['Damer', 'Attacking Faulty Reasoning', '2012'],
    ['Govier', 'A Practical Study of Argument', '2010'],
    ['Haidt', 'The Righteous Mind', '2012'],
    ['Hamblin', 'Fallacies', 'Methuen', '1970'],
    ['Hurley', 'A Concise Introduction to Logic', '2015'],
    ['Kahneman', 'Thinking, Fast and Slow', '2011'],
    ['Kunda', 'Motivated Reasoning', 'Psychological Bulletin', '1990'],
    ['Shackel', 'Vacuity of Postmodernist Methodology', 'Metaphilosophy', '2005'],
    ['Tversky', 'Judgment under Uncertainty', 'Science', '1974'],
    ['Walton', 'Informal Logic', 'Cambridge', '2008'],
  ];
  const all = c.BIBLIOGRAPHY.join('\n');
  for (const f of frags) for (const frag of f) assert.ok(all.includes(frag), 'bibliography missing: ' + frag);
});

test('every entry citation traces to the preserved bibliography (author + year)', () => {
  const c = loadCurr(makeStore());
  const bib = c.BIBLIOGRAPHY.join('\n');
  for (const e of c.ENTRIES) {
    for (const cite of e.cite) {
      const year = (cite.match(/\b(19|20)\d{2}\b/) || [])[0];
      assert.ok(year, e.id + ': citation has a year: ' + cite);
      assert.ok(bib.includes(year), e.id + ': year ' + year + ' appears in the bibliography');
      const surname = cite.split(/[ ,(]/)[0];
      assert.ok(bib.includes(surname), e.id + ': author ' + surname + ' appears in the bibliography');
    }
  }
});

test('key attributions from the paper are preserved on the right cards', () => {
  const c = loadCurr(makeStore());
  const has = (id, frag) => assert.ok(c.entry(id).cite.some((x) => x.includes(frag)), id + ' cites ' + frag);
  has('motte-and-bailey', 'Shackel'); has('motte-and-bailey', '2005');
  has('appeal-to-loyalty', 'Haidt'); has('appeal-to-loyalty', '2012');
  has('availability-heuristic', 'Tversky'); has('availability-heuristic', '1974');
  has('confirmation-bias', 'Kunda'); has('confirmation-bias', '1990');
  has('seek-disconfirming', 'Kahneman');
  const formal = c.FAMILIES.find((f) => f.id === 'formal');
  assert.ok(/Aristotle/.test(formal.blurb) && /Sophistical Refutations/.test(formal.blurb), 'formal family credits Aristotle');
});

/* ---- privacy: no verbatim passage from the private manuscript may appear ---- */
test('no verbatim passage from the private manuscript appears in the module or the build', () => {
  const dist = fs.readFileSync(path.join(root, 'dist', 'lantern-of-reason', 'index.html'), 'utf8');
  /* blocklist stored as word arrays joined at runtime, so no contiguous multi-word verbatim
     passage from the private manuscript exists anywhere in this repo */
  const W = (words) => words.join(' ');
  const verbatim = [
    W(['Have', 'you', 'stopped', 'cheating', 'on', 'your', 'taxes']),
    W(['No', 'one', 'actually', 'believes', 'the', 'mainstream', 'media']),
    W(['if', 'the', 'economy', 'is', 'strong', 'unemployment', 'is', 'low']),
    W(['Visiting', 'professors', 'can', 'be', 'tedious']),
    W(['all', 'scientists', 'value', 'evidence']),
    W(['each', 'player', 'on', 'the', 'team', 'is', 'excellent']),
    W(['no', 'true', 'Scotsman', 'would', 'do', 'such', 'a', 'thing']),
  ];
  for (const v of verbatim) {
    assert.ok(!src.includes(v), 'verbatim passage in src/curriculum.js: ' + v);
    assert.ok(!dist.includes(v), 'verbatim passage in dist: ' + v);
  }
  assert.ok(dist.includes('Psychological Bulletin 108, no. 3 (1990)'), 'citation preserved in build');
});

/* ---- DRAFT wording convention ---- */
test('every card and every round carries the DRAFT WORDING marker', () => {
  const c = loadCurr(makeStore());
  const markers = (src.match(/DRAFT WORDING — awaiting review/g) || []).length;
  assert.ok(markers >= c.ENTRIES.length + c.ROUNDS.length,
    'markers ' + markers + ' >= cards ' + c.ENTRIES.length + ' + rounds ' + c.ROUNDS.length);
});

/* ---- practice rounds: one per card, answer keys, grading ---- */
test('every card has exactly one practice round, and rounds are well-formed', () => {
  const c = loadCurr(makeStore());
  assert.equal(c.ROUNDS.length, c.ENTRIES.length, 'one round per card');
  const rids = new Set(), keys = new Set();
  for (const r of c.ROUNDS) {
    assert.ok(r.id && !rids.has(r.id), 'unique round id ' + r.id); rids.add(r.id);
    assert.ok(c.entry(r.key), r.id + ': key card exists');
    assert.ok(!keys.has(r.key), 'duplicate round for card ' + r.key); keys.add(r.key);
    assert.ok(r.scene && r.ask, r.id + ': scene/ask present');
    assert.ok(r.opts.length >= 3, r.id + ': at least three options');
    const es = r.opts.map((o) => o.e);
    assert.equal(new Set(es).size, es.length, r.id + ': option cards distinct');
    for (const o of r.opts) {
      assert.ok(c.entry(o.e), r.id + ': option names a real card ' + o.e);
      assert.ok(o.t && o.why && o.why.t && ['good', 'bad'].includes(o.why.tone), r.id + ': option well-formed');
    }
    assert.equal(r.opts.filter((o) => o.e === r.key).length, 1, r.id + ': exactly one keyed option');
  }
  for (const e of c.ENTRIES) assert.ok(keys.has(e.id), 'card without a round: ' + e.id);
});

test('answer key is the keyed option; grading mirrors good/bad why-tones and shows the citation', () => {
  const c = loadCurr(makeStore());
  for (const r of c.ROUNDS) {
    const key = c.answerKey(r);
    assert.ok(key !== null, r.id + ': has an answer key');
    const right = c.grade(r, key);
    assert.equal(right.ok, true, r.id + ': key is ok');
    assert.equal(right.tone, 'good', r.id + ': key tone good');
    assert.ok(right.why, r.id + ': feedback present');
    assert.ok(right.entry && right.entry.cite.length > 0, r.id + ': feedback carries the card citation');
    r.opts.forEach((o, i) => {
      if (String(i) === key) return;
      const gr = c.grade(r, String(i));
      assert.equal(gr.ok, false, r.id + '/' + i + ': not ok');
      assert.equal(gr.tone, 'bad', r.id + '/' + i + ': tone bad');
      assert.ok(gr.why, r.id + '/' + i + ': feedback present');
    });
    assert.equal(c.grade(r, 'nope'), null, r.id + ': unknown choice grades null');
    assert.equal(c.grade(r, '99'), null, r.id + ': out-of-range choice grades null');
  }
});

/* ---- scoring: pure, streaks, wrap-around ---- */
test('scoreRound is pure and tracks rounds/correct/streak/best', () => {
  const c = loadCurr(makeStore());
  let s = c.newStats();
  const s0 = JSON.stringify(s);
  s = c.scoreRound(s, true);
  assert.equal(JSON.stringify(c.newStats()), s0, 'newStats unchanged (purity probe)');
  assert.deepEqual([s.rounds, s.correct, s.streak, s.best], [1, 1, 1, 1]);
  s = c.scoreRound(s, true);
  assert.deepEqual([s.rounds, s.correct, s.streak, s.best], [2, 2, 2, 2]);
  s = c.scoreRound(s, false);
  assert.deepEqual([s.rounds, s.correct, s.streak, s.best], [3, 2, 0, 2], 'miss resets streak, keeps best');
  const before = JSON.stringify(s);
  c.scoreRound(s, true);
  assert.equal(JSON.stringify(s), before, 'scoreRound never mutates its argument');
});

test('idx advances and wraps through all rounds', () => {
  const c = loadCurr(makeStore());
  let s = c.newStats();
  const seen = [];
  for (let i = 0; i < c.ROUNDS.length; i++) {
    seen.push(c.currentRound(s).id);
    s = c.scoreRound(s, true);
  }
  assert.equal(new Set(seen).size, c.ROUNDS.length, 'every round played once per cycle');
  assert.equal(s.idx, 0, 'wraps to the first round');
  assert.equal(c.currentRound(s).id, seen[0]);
});

/* ---- persistence round-trip via a localStorage stub ---- */
test('stats persist round-trip under lantern.curriculum.v1 only', () => {
  const store = makeStore();
  const c = loadCurr(store);
  let s = c.newStats();
  s = c.scoreRound(s, true); s = c.scoreRound(s, true); s = c.scoreRound(s, false);
  assert.equal(c.saveStats(store, s), true);
  assert.deepEqual(store.written, [c.KEY], 'the only key ever written is the curriculum key');
  assert.equal(c.KEY, 'lantern.curriculum.v1');
  const back = c.loadStats(store);
  assert.deepEqual(back, s, 'round-trip is exact');
});

test('corrupt or foreign stored values fall back to safe defaults', () => {
  const store = makeStore();
  const c = loadCurr(store);
  store.setItem(c.KEY, 'not json{');
  assert.deepEqual(c.loadStats(store), c.newStats(), 'corrupt JSON -> defaults');
  store.setItem(c.KEY, JSON.stringify({ rounds: 'x', correct: -3, streak: 1.7, best: 0, idx: 999, evil: 'payload' }));
  const s = c.loadStats(store);
  assert.deepEqual([s.rounds, s.correct, s.streak], [0, 0, 1], 'coerced and clamped');
  assert.ok(s.best >= s.streak, 'best never below streak');
  assert.ok(s.idx >= 0 && s.idx < c.ROUNDS.length, 'idx wrapped into range');
  assert.equal(s.evil, undefined, 'foreign fields dropped');
  store.removeItem(c.KEY);
  assert.deepEqual(c.loadStats(store), c.newStats(), 'missing key -> defaults');
  assert.deepEqual(c.loadStats(null), c.newStats(), 'no store -> defaults');
  assert.equal(c.saveStats(null, s), false, 'no store -> no write');
});

/* ---- the academy never touches campaign storage ---- */
test('a full simulated session never writes a campaign key', () => {
  const store = makeStore();
  store.setItem('lantern.save.v1', JSON.stringify({ name: 'Ari', mission: 7, flags: { steelman: true } }));
  store.setItem('lantern.gym.v1', JSON.stringify({ v: 1, rounds: 3 }));
  const campaignBefore = store.getItem('lantern.save.v1'), gymBefore = store.getItem('lantern.gym.v1');
  store.written.length = 0;
  const c = loadCurr(store);
  let s = c.loadStats(store);
  for (let i = 0; i < c.ROUNDS.length * 2; i++) {
    const r = c.currentRound(s);
    const pick = i % 2 === 0 ? c.answerKey(r) : String((Number(c.answerKey(r)) + 1) % r.opts.length);
    const gr = c.grade(r, pick);
    s = c.scoreRound(s, gr.ok);
    c.saveStats(store, s);
  }
  const bad = store.written.filter((k) => k !== c.KEY);
  assert.deepEqual(bad, [], 'no write outside ' + c.KEY + ': ' + bad.join(','));
  assert.equal(store.getItem('lantern.save.v1'), campaignBefore, 'campaign save byte-identical');
  assert.equal(store.getItem('lantern.gym.v1'), gymBefore, 'gym stats byte-identical');
  for (const k of c.CAMPAIGN_KEYS) assert.ok(!store.written.includes(k), 'never wrote ' + k);
});

test('campaign key list documents the keys the academy must not touch', () => {
  const c = loadCurr(makeStore());
  for (const k of ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.gym.v1']) {
    assert.ok(c.CAMPAIGN_KEYS.includes(k), 'documents ' + k);
  }
});

test('statsLine reports rounds, correct answers and best streak', () => {
  const c = loadCurr(makeStore());
  const line = c.statsLine({ rounds: 4, correct: 3, streak: 1, best: 2, idx: 0, v: 1 });
  assert.match(line, /Rounds played: 4/);
  assert.match(line, /Named correctly: 3/);
  assert.match(line, /Best streak: 2/);
});

/* ---- the built game actually contains the curriculum ---- */
test('the committed dist build contains the whole curriculum and the title hook', () => {
  const dist = fs.readFileSync(path.join(root, 'dist', 'lantern-of-reason', 'index.html'), 'utf8');
  assert.ok(dist.includes('window.LR_CURRICULUM'), 'dist registers LR_CURRICULUM');
  assert.ok(dist.includes('window.LR_CURRICULUM) window.LR_CURRICULUM.attachTitleButton()'), 'dist has the showTitle hook');
  assert.ok(dist.includes('lantern.curriculum.v1'), 'dist has the storage key');
  assert.ok(dist.includes('The Lantern Academy'), 'dist has the academy title');
  const c = loadCurr(makeStore());
  for (const e of c.ENTRIES) assert.ok(dist.includes(e.name), 'dist missing card: ' + e.name);
  for (const r of c.ROUNDS) assert.ok(dist.includes(r.id), 'dist missing round: ' + r.id);
  for (const b of c.BIBLIOGRAPHY) assert.ok(dist.includes(b.slice(0, 40)), 'dist missing reference: ' + b.slice(0, 40));
  const buildPy = fs.readFileSync(path.join(root, 'build.py'), 'utf8');
  assert.ok(buildPy.includes("'curriculum.js'"), 'build.py registers curriculum.js');
});

/* ---- the existing content checks still pass ---- */
test('node tests/check_content.js still passes', () => {
  const out = execFileSync(process.execPath, [path.join(root, 'tests', 'check_content.js')], { cwd: root, encoding: 'utf8' });
  assert.ok(out.includes('CONTENT CHECKS OK'), 'check_content output: ' + out.split('\n')[0]);
});

/* ---- report ---- */
const pass = results.filter((r) => r[0]).length, fail = results.length - pass;
for (const [ok, name] of results) console.log((ok ? 'PASS ' : 'FAIL ') + name);
console.log('---');
console.log(pass + ' passed, ' + fail + ' failed, ' + results.length + ' total');
if (fail) process.exitCode = 1;
