// Plain-Node tests for the Queue 30 edge cases in BOTH practice modules: read-denied vs missing
// distinction, silent no-op writes (verified by exact readback), empty-string raw treated as
// malformed (not missing), and raw preservation. Focus-on-top-close is browser-only (see
// tests/practice-feedback.py). No browser. Run: node tests/practice-edge-node.js
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const KEYS = { C: 'lantern.curriculum.v1', G: 'lantern.gym.v1' };

function makeStore(opts = {}) {
  const map = new Map(), written = [];
  return {
    map, written,
    getItem: (k) => { if (opts.denyRead) throw new Error('synthetic read denied'); return map.has(k) ? map.get(k) : null; },
    setItem: (k, v) => { written.push(k); if (opts.denyWrite) throw new Error('synthetic quota denied'); if (!opts.silent) map.set(k, String(v)); },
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

const results = [];
function test(name, fn) { try { fn(); results.push([true, name]); } catch (e) { results.push([false, name + ' :: ' + (e && e.message)]); } }

for (const [label, key, mod] of [['academy', KEYS.C, 'C'], ['gym', KEYS.G, 'G']]) {
  test(label + ': read-denied (getItem throws) is DISTINCT from missing and refuses any write', () => {
    const store = makeStore({ denyRead: true });
    const M = loadBoth(store)[mod];
    M.open();
    const r = M.currentRound(M.loadStats(store));
    M.choose(M.answerKey(r));
    assert.equal(store.written.length, 0, 'no write may be attempted when the raw is unreadable');
  });

  test(label + ': future-format raw + read-denied cannot be overwritten (write never attempted)', () => {
    const store = makeStore({ denyRead: true });
    store.map.set(key, '{"v":99,"rounds":5}');
    const M = loadBoth(store)[mod];
    M.open();
    M.choose(M.answerKey(M.currentRound(M.loadStats(store))));
    assert.equal(store.written.length, 0);
    assert.equal(store.map.get(key), '{"v":99,"rounds":5}', 'unknown original preserved');
  });

  test(label + ': silent no-op setItem is UNVERIFIED — raw unchanged, no phantom kept count', () => {
    const store = makeStore({ silent: true });
    const M = loadBoth(store)[mod];
    M.open();
    const r = M.currentRound(M.loadStats(store));
    M.choose(M.answerKey(r));
    assert.equal(store.getItem(key), null, 'silent write stored nothing; storage must stay empty');
    assert.ok(store.written.every((k) => k === key), 'only own key attempted');
    // and with a pre-existing v1 raw, the unrelated older bytes must survive untouched
    const store2 = makeStore({ silent: true });
    const orig = JSON.stringify(Object.assign(M.newStats(), { rounds: 3 }));
    store2.map.set(key, orig);
    const M2 = loadBoth(store2)[mod];
    M2.open();
    M2.choose(M2.answerKey(M2.currentRound(M2.loadStats(store2))));
    assert.equal(store2.getItem(key), orig, 'unverified write must not replace existing bytes');
  });

  test(label + ": empty-string raw is malformed, NOT missing — preserved exactly", () => {
    const store = makeStore();
    store.map.set(key, '');
    const M = loadBoth(store)[mod];
    M.open();
    M.choose(M.answerKey(M.currentRound(M.loadStats(store))));
    assert.equal(store.getItem(key), '', 'empty raw must be preserved, not overwritten with v1');
  });

  test(label + ': supported v1 still reads, extends and verifies a normal save', () => {
    const store = makeStore();
    const M = loadBoth(store)[mod];
    store.map.set(key, JSON.stringify(Object.assign(M.newStats(), { rounds: 2, idx: 1 })));
    M.open();
    const r = M.currentRound(M.loadStats(store));
    M.choose(M.answerKey(r));
    const s = JSON.parse(store.getItem(key));
    assert.equal(s.v, 1);
    assert.equal(s.rounds, 3, 'verified save kept the count');
  });
}

const pass = results.filter((r) => r[0]).length, fail = results.length - pass;
for (const [ok, name] of results) console.log((ok ? 'PASS ' : 'FAIL ') + name);
console.log('---');
console.log(pass + ' passed, ' + fail + ' failed, ' + results.length + ' total');
if (fail) process.exitCode = 1;
