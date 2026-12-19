// Plain-Node tests for src/steelman-gym.js (the Steelman Gym, build section I-1).
// Run from the repo root: node tests/gym-node.js
// No browser, no engine: the gym file is loaded in a VM with only a window and a
// localStorage stub, which also proves it defines everything at load time without
// touching engine globals or the DOM.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'src', 'steelman-gym.js'), 'utf8');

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

/* load the gym exactly as build.py will inline it: after content/missions, before engine.
   Here: standalone, with no engine globals and no document at all. */
function loadGym(store) {
  const ctx = vm.createContext({ console, window: null, localStorage: store });
  ctx.window = ctx;
  vm.runInContext(src, ctx, { timeout: 5000, filename: 'steelman-gym.js' });
  return ctx.LR_GYM;
}

const results = [];
function test(name, fn) {
  try { fn(); results.push([true, name]); }
  catch (e) { results.push([false, name + ' :: ' + (e && e.message)]); }
}

/* ---- load-time purity ---- */
test('loads standalone with no engine globals and no document', () => {
  const g = loadGym(makeStore());
  assert.ok(g, 'window.LR_GYM registered');
  assert.equal(typeof g.open, 'function');
  assert.equal(typeof g.attachTitleButton, 'function');
});

test('registers no campaign mission (MODS untouched)', () => {
  const ctx = vm.createContext({ console, window: null, localStorage: makeStore(), MODS: { 1: {}, 7: {} } });
  ctx.window = ctx;
  vm.runInContext(src, ctx, { timeout: 5000 });
  assert.deepEqual(Object.keys(ctx.MODS), ['1', '7'], 'gym must not add to MODS');
  assert.equal(ctx.MODS[7].n, undefined, 'existing mission objects untouched');
});

/* ---- answer keys and the m7.c.3s three-way pattern ---- */
test('every round has exactly one steel, one straw, one weak option', () => {
  const g = loadGym(makeStore());
  assert.ok(g.ROUNDS.length >= 6 && g.ROUNDS.length <= 10, '6-10 rounds, got ' + g.ROUNDS.length);
  const ids = new Set();
  for (const r of g.ROUNDS) {
    assert.ok(r.id && !ids.has(r.id), 'unique round id ' + r.id); ids.add(r.id);
    assert.equal(r.opts.length, 3, r.id + ': three options (m7.c.3s pattern)');
    const kinds = r.opts.map((o) => o.kind).sort();
    assert.equal(JSON.stringify(kinds), JSON.stringify(['steel', 'straw', 'weak']), r.id + ': kinds');
    assert.ok(r.claim && r.ask && r.who, r.id + ': claim/ask/who present');
  }
});

test('answer key is the steel option; grading mirrors good/bad why-tones', () => {
  const g = loadGym(makeStore());
  for (const r of g.ROUNDS) {
    const key = g.answerKey(r);
    assert.ok(key, r.id + ': has an answer key');
    const steel = g.grade(r, key);
    assert.equal(steel.ok, true, r.id + ': steel is ok');
    assert.equal(steel.tone, 'good', r.id + ': steel tone good');
    assert.ok(steel.why && steel.reply, r.id + ': feedback present');
    for (const o of r.opts) {
      if (o.kind === 'steel') continue;
      const gr = g.grade(r, o.id);
      assert.equal(gr.ok, false, r.id + '/' + o.id + ': not ok');
      assert.equal(gr.tone, 'bad', r.id + '/' + o.id + ': tone bad');
      assert.ok(gr.why && gr.reply, r.id + '/' + o.id + ': feedback present');
    }
    assert.equal(g.grade(r, 'nope'), null, r.id + ': unknown choice grades null');
  }
});

test('every round cites mission provenance', () => {
  const g = loadGym(makeStore());
  for (const r of g.ROUNDS) {
    assert.match(r.src, /mission\d+\.js/, r.id + ': src cites a mission file');
    assert.match(r.src, /m\d+\./, r.id + ': src cites a node id');
  }
});

/* ---- scoring: pure, streaks, wrap-around ---- */
test('scoreRound is pure and tracks rounds/steelmen/streak/best', () => {
  const g = loadGym(makeStore());
  let s = g.newStats();
  const s0 = JSON.stringify(s);
  s = g.scoreRound(s, true);
  assert.equal(JSON.stringify(g.newStats()), s0, 'newStats unchanged (purity probe)');
  assert.deepEqual([s.rounds, s.steelmen, s.streak, s.best], [1, 1, 1, 1]);
  s = g.scoreRound(s, true);
  assert.deepEqual([s.rounds, s.steelmen, s.streak, s.best], [2, 2, 2, 2]);
  s = g.scoreRound(s, false);
  assert.deepEqual([s.rounds, s.steelmen, s.streak, s.best], [3, 2, 0, 2], 'miss resets streak, keeps best');
  s = g.scoreRound(s, true);
  assert.deepEqual([s.rounds, s.steelmen, s.streak, s.best], [4, 3, 1, 2]);
  const before = JSON.stringify(s);
  g.scoreRound(s, true);
  assert.equal(JSON.stringify(s), before, 'scoreRound never mutates its argument');
});

test('idx advances and wraps through all rounds', () => {
  const g = loadGym(makeStore());
  let s = g.newStats();
  const seen = [];
  for (let i = 0; i < g.ROUNDS.length; i++) {
    seen.push(g.currentRound(s).id);
    s = g.scoreRound(s, true);
  }
  assert.equal(new Set(seen).size, g.ROUNDS.length, 'every round played once per cycle');
  assert.equal(s.idx, 0, 'wraps to the first round');
  assert.equal(g.currentRound(s).id, seen[0]);
});

/* ---- persistence round-trip via a localStorage stub ---- */
test('stats persist round-trip under lantern.gym.v1 only', () => {
  const store = makeStore();
  const g = loadGym(store);
  let s = g.newStats();
  s = g.scoreRound(s, true); s = g.scoreRound(s, true); s = g.scoreRound(s, false);
  assert.equal(g.saveStats(store, s), true);
  assert.deepEqual(store.written, [g.KEY], 'the only key ever written is the gym key');
  assert.equal(g.KEY, 'lantern.gym.v1');
  const back = g.loadStats(store);
  assert.deepEqual(back, s, 'round-trip is exact');
});

test('corrupt or foreign stored values fall back to safe defaults', () => {
  const store = makeStore();
  const g = loadGym(store);
  store.setItem(g.KEY, 'not json{');
  assert.deepEqual(g.loadStats(store), g.newStats(), 'corrupt JSON -> defaults');
  store.setItem(g.KEY, JSON.stringify({ rounds: 'x', steelmen: -3, streak: 1.7, best: 0, idx: 999, evil: 'payload' }));
  const s = g.loadStats(store);
  assert.deepEqual([s.rounds, s.steelmen, s.streak], [0, 0, 1], 'coerced and clamped');
  assert.ok(s.best >= s.streak, 'best never below streak');
  assert.ok(s.idx >= 0 && s.idx < g.ROUNDS.length, 'idx wrapped into range');
  assert.equal(s.evil, undefined, 'foreign fields dropped');
  store.removeItem(g.KEY);
  assert.deepEqual(g.loadStats(store), g.newStats(), 'missing key -> defaults');
  assert.deepEqual(g.loadStats(null), g.newStats(), 'no store -> defaults');
  assert.equal(g.saveStats(null, s), false, 'no store -> no write');
});

/* ---- the gym never touches campaign storage ---- */
test('a full simulated session never writes a campaign key', () => {
  const store = makeStore();
  /* a pre-existing campaign save, as replay.py would find it */
  store.setItem('lantern.save.v1', JSON.stringify({ name: 'Ari', mission: 7, flags: { steelman: true } }));
  const campaignBefore = store.getItem('lantern.save.v1');
  store.written.length = 0;
  const g = loadGym(store);
  let s = g.loadStats(store);
  for (let i = 0; i < g.ROUNDS.length * 2; i++) {
    const r = g.currentRound(s);
    /* alternate steelman and strawman answers */
    const pick = i % 2 === 0 ? g.answerKey(r) : r.opts.find((o) => o.kind === 'straw').id;
    const gr = g.grade(r, pick);
    s = g.scoreRound(s, gr.ok);
    g.saveStats(store, s);
  }
  const bad = store.written.filter((k) => k !== g.KEY);
  assert.deepEqual(bad, [], 'no write outside ' + g.KEY + ': ' + bad.join(','));
  assert.equal(store.getItem('lantern.save.v1'), campaignBefore, 'campaign save byte-identical');
  for (const k of g.CAMPAIGN_KEYS) assert.ok(!store.written.includes(k), 'never wrote ' + k);
});

test('campaign key list documents the keys the gym must not touch', () => {
  const g = loadGym(makeStore());
  for (const k of ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1']) {
    assert.ok(g.CAMPAIGN_KEYS.includes(k), 'documents ' + k);
  }
});

test('statsLine reports rounds, steelmen and best streak', () => {
  const g = loadGym(makeStore());
  const line = g.statsLine({ rounds: 4, steelmen: 3, streak: 1, best: 2, idx: 0, v: 1 });
  assert.match(line, /Rounds played: 4/);
  assert.match(line, /Steelmen landed: 3/);
  assert.match(line, /Best streak: 2/);
});

/* ---- report ---- */
const pass = results.filter((r) => r[0]).length, fail = results.length - pass;
for (const [ok, name] of results) console.log((ok ? 'PASS ' : 'FAIL ') + name);
console.log('---');
console.log(pass + ' passed, ' + fail + ' failed, ' + results.length + ' total');
if (fail) process.exitCode = 1;
