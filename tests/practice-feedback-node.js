// Plain-Node tests for the Queue 29 practice fixes in BOTH practice modules (Lantern Academy
// and Steelman Gym): feedback retains the answered round/speaker, exact raw snapshot binding
// refuses stale and already-consumed clicks (including a full-cycle wrap with the same round
// id), unknown/corrupt/future raw is preserved, failed saves keep truthful stats, and only each
// module's own key is ever written. No browser; document is a stub.
// Run from the repo root: node tests/practice-feedback-node.js
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const CURR_KEY = 'lantern.curriculum.v1';
const GYM_KEY = 'lantern.gym.v1';
const CAMPAIGN_KEYS = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.playtest.v1', 'lantern.playtest.replay.v1', 'lantern.settings.v1'];

function makeStore(opts = {}) {
  const map = new Map(), written = [];
  return {
    map, written,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { written.push(k); if (opts.deny) throw new Error('synthetic quota denied'); map.set(k, String(v)); },
    removeItem: (k) => map.delete(k),
  };
}
function loadBoth(store) {
  const sandbox = {
    console, localStorage: store,
    document: { querySelector: () => null, getElementById: () => null, addEventListener: () => {} },
    setTimeout,
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const f of ['steelman-gym.js', 'curriculum.js'])
    vm.runInContext(fs.readFileSync(path.join(root, 'src', f), 'utf8'), sandbox, { timeout: 5000, filename: f });
  return { C: sandbox.LR_CURRICULUM, G: sandbox.LR_GYM };
}
const stats = (o) => Object.assign({ v: 1, rounds: 0, correct: 0, streak: 0, best: 0, idx: 0 }, o);

const results = [];
function test(name, fn) { try { fn(); results.push([true, name]); } catch (e) { results.push([false, name + ' :: ' + (e && e.message)]); } }

for (const [label, KEY, mod] of [['academy', CURR_KEY, 'C'], ['gym', GYM_KEY, 'G']]) {
  test(label + ': feedback render retains the answered round, not the advanced one', () => {
    const store = makeStore();
    const { C, G } = loadBoth(store);
    const M = mod === 'C' ? C : G;
    M.open();
    const r0 = M.currentRound(M.loadStats(store));
    M.choose(M.answerKey(r0));
    assert.equal(M.view().fbRoundId, r0.id, 'feedback must keep the answered round id');
    assert.notEqual(M.currentRound(M.loadStats(store)).id, undefined);
    const advanced = M.currentRound(M.loadStats(store));
    if (M.loadStats(store).rounds === 1) assert.equal(M.view().fbRoundId, r0.id, 'advanced stats must not change the feedback round');
    assert.ok(store.written.every((k) => k === KEY), 'only own key written');
    assert.ok(!CAMPAIGN_KEYS.some((k) => store.written.includes(k)), 'no campaign key written');
    assert.ok(advanced, 'storage advanced for Next');
  });

  test(label + ': full-cycle wrap (same round id, changed stats) is refused via raw snapshot', () => {
    const store = makeStore();
    const { C, G } = loadBoth(store);
    const M = mod === 'C' ? C : G;
    M.open();
    const r0 = M.currentRound(M.loadStats(store));
    const n = M.ROUNDS.length;
    // another tab plays a FULL cycle: same idx, but rounds advanced
    store.map.set(KEY, JSON.stringify(Object.assign(stats(M.loadStats(store)), { idx: r0 ? M.currentRound(M.loadStats(store)).id ? (M.loadStats(store).idx) : 0 : 0, rounds: n, correct: n })));
    const before = store.getItem(KEY);
    const sameId = M.currentRound(M.loadStats(store)).id === r0.id;
    assert.ok(sameId, 'test setup: round id must wrap to the same id');
    M.choose(M.answerKey(M.currentRound(M.loadStats(store))));
    assert.equal(store.getItem(KEY), before, 'wrapped-but-changed snapshot must be refused');
  });

  test(label + ': an already-consumed click is refused (no double count)', () => {
    const store = makeStore();
    const { C, G } = loadBoth(store);
    const M = mod === 'C' ? C : G;
    M.open();
    const r0 = M.currentRound(M.loadStats(store));
    M.choose(M.answerKey(r0));
    const afterFirst = store.getItem(KEY);
    assert.equal(JSON.parse(afterFirst).rounds, 1);
    M.choose(M.answerKey(M.currentRound(M.loadStats(store)))); // same session clicks again
    assert.equal(store.getItem(KEY), afterFirst, 'second click must not write again');
    assert.equal(JSON.parse(store.getItem(KEY)).rounds, 1, 'no double count');
  });

  test(label + ': unknown/corrupt/future raw is preserved byte-identical', () => {
    for (const raw of ['{"v":99,"rounds":5}', '{"v":1', 'nope']) {
      const store = makeStore();
      store.map.set(KEY, raw);
      const { C, G } = loadBoth(store);
      const M = mod === 'C' ? C : G;
      M.open();
      M.choose(M.answerKey(M.currentRound(M.loadStats(store))));
      assert.equal(store.getItem(KEY), raw);
    }
  });

  test(label + ': quota-denied save keeps storage truthful and only attempts its own key', () => {
    const store = makeStore({ deny: true });
    const { C, G } = loadBoth(store);
    const M = mod === 'C' ? C : G;
    M.open();
    const r0 = M.currentRound(M.loadStats(store));
    M.choose(M.answerKey(r0)); // must not throw
    assert.equal(store.getItem(KEY), null, 'nothing persisted');
    assert.ok(store.written.every((k) => k === KEY));
  });
}

const pass = results.filter((r) => r[0]).length, fail = results.length - pass;
for (const [ok, name] of results) console.log((ok ? 'PASS ' : 'FAIL ') + name);
console.log('---');
console.log(pass + ' passed, ' + fail + ' failed, ' + results.length + ' total');
if (fail) process.exitCode = 1;
