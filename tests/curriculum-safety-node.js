// Plain-Node safety tests for the Lantern Academy repairs (Queue 28): stale displayed-round
// refusal, truthful quota-denied save, unknown/corrupt raw-data protection, campaign-key
// isolation. No browser; document is a stub that reports no modal, so currRender records the
// displayed round and returns false while currChoose's storage logic still runs.
// Run from the repo root: node tests/curriculum-safety-node.js
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'src', 'curriculum.js'), 'utf8');
const KEY = 'lantern.curriculum.v1';
const CAMPAIGN_KEYS = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.playtest.v1', 'lantern.playtest.replay.v1', 'lantern.settings.v1', 'lantern.gym.v1'];

function makeStore(opts = {}) {
  const map = new Map(), written = [];
  return {
    map, written,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      written.push(k);
      if (opts.deny) throw new Error('synthetic quota denied');
      map.set(k, String(v));
    },
    removeItem: (k) => map.delete(k),
  };
}
function loadCurr(store) {
  const sandbox = {
    console, localStorage: store,
    document: { querySelector: () => null, getElementById: () => null, addEventListener: () => {} },
    setTimeout,
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { timeout: 5000, filename: 'curriculum.js' });
  return sandbox.LR_CURRICULUM;
}
const stats = (o) => Object.assign({ v: 1, rounds: 0, correct: 0, streak: 0, best: 0, idx: 0 }, o);

const results = [];
function test(name, fn) { try { fn(); results.push([true, name]); } catch (e) { results.push([false, name + ' :: ' + (e && e.message)]); } }

test('a stale displayed round is refused: storage snapshot moved on, nothing graded or written', () => {
  const store = makeStore();
  store.map.set(KEY, JSON.stringify(stats({ idx: 0 })));
  const C = loadCurr(store);
  C.open(); // records the displayed round (idx 0) even without a DOM
  // another tab answers: storage advances to idx 1
  store.map.set(KEY, JSON.stringify(stats({ idx: 1, rounds: 1, correct: 1 })));
  const before = store.getItem(KEY);
  C.choose('0'); // the still-displayed first question
  assert.equal(store.getItem(KEY), before, 'stale answer must not write');
  assert.equal(JSON.parse(store.getItem(KEY)).rounds, 1, 'no double-count');
  assert.ok(store.written.every((k) => k === KEY), 'only the academy key is ever touched');
});

test('a current displayed round grades and saves normally, only under the academy key', () => {
  const store = makeStore();
  const C = loadCurr(store);
  C.open();
  const r = C.currentRound(C.loadStats(store));
  C.choose(C.answerKey(r));
  const s = JSON.parse(store.getItem(KEY));
  assert.equal(s.rounds, 1);
  assert.equal(s.correct, 1);
  assert.equal(s.idx, 1);
  assert.ok(store.written.every((k) => k === KEY));
  assert.ok(!CAMPAIGN_KEYS.some((k) => store.written.includes(k)), 'no campaign key written');
});

test('a quota-denied save keeps storage truthful and never throws or touches other keys', () => {
  const store = makeStore({ deny: true });
  const C = loadCurr(store);
  C.open();
  const r = C.currentRound(C.loadStats(store));
  C.choose(C.answerKey(r)); // must not throw
  assert.equal(store.getItem(KEY), null, 'nothing persisted when the write is refused');
  assert.ok(store.written.every((k) => k === KEY), 'write attempts only ever target the academy key');
});

test('unknown future-format and corrupt raw data are never overwritten', () => {
  for (const raw of ['{"v":99,"rounds":5}', '{"v":1', '"just a string"', '42']) {
    const store = makeStore();
    store.map.set(KEY, raw);
    const C = loadCurr(store);
    C.open();
    const r = C.currentRound(C.loadStats(store));
    C.choose(C.answerKey(r));
    assert.equal(store.getItem(KEY), raw, 'raw data must stay byte-identical: ' + raw);
  }
});

test('prior supported v1 data is read and extended, not clobbered', () => {
  const store = makeStore();
  store.map.set(KEY, JSON.stringify(stats({ rounds: 7, correct: 4, streak: 2, best: 3, idx: 2 })));
  const C = loadCurr(store);
  const loaded = C.loadStats(store);
  assert.equal(loaded.rounds, 7);
  assert.equal(loaded.idx, 2);
  C.open();
  const r = C.currentRound(loaded);
  C.choose(C.answerKey(r));
  const s = JSON.parse(store.getItem(KEY));
  assert.equal(s.v, 1);
  assert.equal(s.rounds, 8);
  assert.equal(s.correct, 5);
});

const pass = results.filter((r) => r[0]).length, fail = results.length - pass;
for (const [ok, name] of results) console.log((ok ? 'PASS ' : 'FAIL ') + name);
console.log('---');
console.log(pass + ' passed, ' + fail + ' failed, ' + results.length + ' total');
if (fail) process.exitCode = 1;
