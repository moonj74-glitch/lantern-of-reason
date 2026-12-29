/* Lantern of Reason — engine: world, lantern, dialogue/debate, puzzles, journal, saves */
(() => {
'use strict';
const T = 32;
const VERSION = '0.8.19';
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function hash(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }

// Never treat a missing mission module as evidence that its player's save is bad.
if (typeof MODS === 'undefined' || typeof ACADEMY === 'undefined' ||
    [2,3,4,5,6,7,8].some(n => !MODS[n])) return;

/* ---------------- storage ---------------- */
const SKEY = 'lantern.settings.v1', GKEY = 'lantern.save.v1', BKEY = 'lantern.save.backup.v1', PKEY = 'lantern.playtest.v1';
/* replays: a separate save slot, mission-entry snapshots of the campaign, and their own playtest answers. A replay never writes GKEY or BKEY. */
const RKEY = 'lantern.replay.v1', NKEY = 'lantern.starts.v1', PRKEY = 'lantern.playtest.replay.v1';
const RESTORE_KEY='lantern.restore.recovery.v1';
/* v0.7.0: Lantern Academy keeps its own slot. Nothing in the Academy ever writes the campaign, its backup, its snapshots or a replay. */
const AKEY = 'lantern.academy.v1';
/* v0.8.8: when this device last downloaded a backup and last showed the reminder. Not part of a backup, a restore or a new game. */
const BNKEY = 'lantern.backupnote.v1';
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* ignore */ }
/* the stored slots a backup restore replaces, in order (recovery runs at startup, so these are defined first); a format 1 file (before v0.7.4) never touches the Academy slot */
const CAMPAIGN_KEYS = [GKEY, BKEY, RKEY, NKEY];   // what starting a new campaign replaces (v0.8.8, with the same rollback record)
const RESTORE_KEYS = CAMPAIGN_KEYS.concat([SKEY]), RESTORE_KEYS_ACADEMY = RESTORE_KEYS.concat([AKEY]);
let restoreBlocked=false, restoreRecordBad=false;
// localStorage has no compare-and-swap. Serialize the complete read/check/write
// operation across cooperating tabs, not just individual storage calls.
let locks = null, writing = false, pendingWrites = 0;
try { locks = navigator.locks; } catch (_) { /* restricted origin */ }
function serial(fn, busy) {
  if (!locks || writing) return fn();
  // A second save in this same document queues rather than reporting contention.
  const tryOnly = !!busy && !pendingWrites;
  pendingWrites++;
  return locks.request('lantern.write.v1', { ifAvailable: tryOnly }, async lock => {
    if (!lock) return busy();
    writing = true;
    try { return fn(); } finally {
      writing = false;
      // Keep the lock through the task boundary that dispatches storage events.
      if (busy) await new Promise(resolve => setTimeout(resolve, 20));
    }
  }).finally(() => { pendingWrites--; });
}
function guard(fn) {
  return function(...args) {
    const session = S, el = this;
    return serial(() => {
      if (session !== S || (el && el.isConnected === false)) return false;
      if (rawOf(RESTORE_KEY) !== null) { toast(SAVE_CONFLICT, 'bad'); return false; }
      return fn(...args);
    });
  };
}
function recoverAtBoot() {
  try { recoverInterruptedRestore(); } catch(e) { restoreBlocked=true; restoreRecordBad = e instanceof SyntaxError || (e && e.message === 'Invalid restore recovery record'); }
}
if (!locks) recoverAtBoot();
function lsGet(k) { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function lsSet(k, v) { if (restoreBlocked) return false; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function lsDel(k) { if (restoreBlocked) return false; try { localStorage.removeItem(k); return true; } catch (e) { return false; } }

let reducedPref = false;
try { reducedPref = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }
const SET = Object.assign({ text: 'm', instant: reducedPref, reduced: reducedPref, left: false, sound: 0.5, music: 0.5 }, lsGet(SKEY) || {});
/* v0.8.10: when the system's reduced-motion setting changes while the game is open, Reduced motion and Instant text follow
   it, unless the player set that box in Settings. Those choices are kept in their own key, so the settings record and save
   backups keep their exact shape. A box that already differs from the old system setting counts as the player's choice. */
const MCKEY = 'lantern.motionchoice.v1';
function markMotionChoice(k) { const mc = lsGet(MCKEY) || {}; mc[k] = true; lsSet(MCKEY, mc); }
function watchReducedMotion() {
  let mq = null; try { mq = matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) { return; }
  if (!mq) return;
  let was = reducedPref;
  const follow = () => {
    const now = !!mq.matches; if (now === was) return;
    const mc = lsGet(MCKEY) || {}; let changed = false, marked = false;
    ['reduced', 'instant'].forEach((k) => {
      if (mc[k]) return;
      if (SET[k] === was) { SET[k] = now; changed = true; } else { mc[k] = true; marked = true; }   // differed: the player's choice, kept from now on
    });
    was = now;
    if (marked) lsSet(MCKEY, mc);
    if (!changed) return;
    applySettings();
    const r = document.getElementById('setReduced'), i = document.getElementById('setInstant');
    if (r) r.checked = !!SET.reduced; if (i) i.checked = !!SET.instant;
  };
  try { if (mq.addEventListener) mq.addEventListener('change', follow); else if (mq.addListener) mq.addListener(follow); } catch (e) { /* ignore */ }
}
watchReducedMotion();
function applySettings() {
  document.documentElement.dataset.text = SET.text;
  document.body.classList.toggle('left', !!SET.left);
  document.body.classList.toggle('reduced', !!SET.reduced);
  lsSet(SKEY, SET);
}

/* ---------------- state ---------------- */
let S = null;
function newState(name) {
  return { v: 1, name: name || 'Ari', map: 'district', x: 20 * T + 16, y: 7 * T + 26, dir: 'd',
    flags: {}, clues: {}, clueOrder: [], notes: {}, noteOrder: [], picked: {},
    trust: 3, crowd: 35, hcrowd: 30, bond: 0, scene: null, hearing: false, done: false,
    stats: { good: 0, ok: 0, bad: 0 }, started: Date.now(), tm: newTm(), seed: Math.floor(Math.random() * 1e9), ledger: {}, tried: {},
    mission: 1, history: {}, purse: 0 };
}
function newTm() { return { walk: 0, talk: 0, menu: 0, idle: 0, since: 0, gap: 0, toHearing: 0, hints: 0, tabs: {}, resumes: 0, shown: 0, missed: 0, ledgerMiss: 0 }; }
function tmProgress() { if (!S) return; const t = S.tm || (S.tm = newTm()); if (t.since > t.gap) t.gap = t.since; t.since = 0; }
function tmTick(dt) {
  if (!S || S.done || screen !== 'world') return;
  const t = S.tm || (S.tm = newTm());
  const k = D ? 'talk' : modalOpen() ? 'menu' : moving ? 'walk' : 'idle';
  t[k] += dt; t.since += dt;
  if (!S.hearing) t.toHearing += dt;
}
let saveTimer = 0;
/* Save status. Runtime bookkeeping only (no save schema change). Three independent failure episodes, each tied to the run it happened in:
   camp = campaign primary, replay = replay primary, backup = the campaign's backup copy. Only a successful write of the same slot clears its episode:
   a Settings write, another slot's save or a no-state save is no evidence of recovery. */
const SAVEFAIL = { camp: null, replay: null, backup: null, academy: null };
/* v0.8.2: the exact stored text of this tab's slot when it last loaded or wrote it. If the slot has changed since (the same game
   saved in another tab or window), this tab stops saving rather than overwrite that newer progress and its backup. Memory only. */
let OWN = { key: null, raw: null, s: null };   // s: the game object this was recorded for; any other object's first save adopts the slot
const SAVE_CONFLICT = 'This game was saved in another tab or window. To keep that newer progress, this tab has stopped saving. Reload the page to continue from it.';
function rawOf(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
const slotOf = () => (S.academy ? 'academy' : S.replay ? 'replay' : 'camp');
function ownSlot() { if (S) { const k = S.academy ? AKEY : S.replay ? RKEY : GKEY; OWN = { key: k, raw: rawOf(k), s: S }; } }
function saveConflicted() { const f = S && SAVEFAIL[slotOf()]; return !!(f && f.conflict); }
const saveCtx = () => (S.academy ? 'a' : S.replay ? 'r' + S.replay : 'c') + ':' + S.seed;
function saveStatusText() {
  if (saveConflicted()) return SAVE_CONFLICT;
  if (SAVEFAIL.academy && S && S.academy) return 'Your Academy progress could not be saved on this device. Keep this page open and try Save and return to title again later.';
  if (SAVEFAIL.camp || SAVEFAIL.replay) return 'Your ' + (SAVEFAIL.replay ? 'replay progress' : 'progress') + ' could not be saved on this device. Keep this page open, and try Save and return to title again later, or keep playing.';
  if (SAVEFAIL.backup) return 'Your latest progress is saved, but the backup copy could not be updated.';
  return 'Saving on this device is working.';
}
function refreshSaveStatus() { const el = $('#saveStatus'); if (el) el.textContent = saveStatusText(); }
/* one primary write attempt finished: returns ok. A background failure warns once per episode; an explicit failed attempt always warns, once. */
function savePrimary(slot, ok, ctx, explicit) {
  const cur = SAVEFAIL[slot];
  if (ok) { if (cur) { SAVEFAIL[slot] = null; toast('Saving works again.', 'clue'); } return true; }
  const warn = explicit || !cur || cur.ctx !== ctx;
  SAVEFAIL[slot] = { ctx };
  if (warn) toast('Could not save ' + (slot === 'replay' ? 'replay progress' : slot === 'academy' ? 'your Academy progress' : 'your progress') + '. Keep this page open and try again.', 'bad');
  return false;
}
/* v0.8.13: the time counters (tm) alone are not progress. A window nobody plays in used to save them when it was closed or
   hidden, and the window in use then found a changed save and stopped saving. This is a game's text without them. */
function workOf(s) { return JSON.stringify(Object.assign({}, s, { tm: 0 })); }
function nothingNew() {   // true only when that is certain; anything odd goes on to the real save, which reports it
  try {
    if (OWN.work === undefined) OWN.work = OWN.raw ? workOf(JSON.parse(OWN.raw)) : null;
    let o = S; if (D && D.ck) { o = JSON.parse(D.ck.json); o.resume = D.ck.node; }
    return OWN.work !== null && OWN.work === workOf(o);
  } catch (e) { return false; }
}
function save(explicit = false) {
  if (!S) return true;   // no state: a successful no-op, no storage writes, no change to any failure episode
  if (locks && !writing) {
    const session = S;
    return serial(() => {
      if (S !== session) return false;
      const ok = save(explicit);
      if (!ok && screen === 'end') showEnd();
      return ok;
    }, () => {
      if (S !== session) return false;
      const slot = slotOf();
      if (OWN.s === S && rawOf(OWN.key) !== OWN.raw) {
        SAVEFAIL[slot] = { ctx: saveCtx(), conflict: true };
        toast(SAVE_CONFLICT, 'bad');
      } else {
        savePrimary(slot, false, saveCtx(), explicit);
        if (!explicit) saveSoon();
      }
      refreshSaveStatus();
      if (screen === 'end') showEnd();
      return false;
    });
  }
  const slot = S.academy ? 'academy' : S.replay ? 'replay' : 'camp', key = S.academy ? AKEY : S.replay ? RKEY : GKEY, ctx = saveCtx();
  if (rawOf(RESTORE_KEY) !== null) return savePrimary(slot, false, ctx, explicit);
  if (SAVEFAIL[slot]?.handoff && OWN.s === S && OWN.raw === rawOf(key)) return false;
  if (OWN.s === S && OWN.key === key && rawOf(key) !== OWN.raw) {
    // a stale tab: write nothing (neither the slot nor its backup copy); say so once, and again whenever asked to save
    const cur = SAVEFAIL[slot]; SAVEFAIL[slot] = { ctx, conflict: true };
    if (explicit || !cur || !cur.conflict) toast(SAVE_CONFLICT, 'bad');
    refreshSaveStatus(); return false;
  }
  // A failed handoff is retried by Go on, not by saving the same ending on page hide.
  const retryWrite = SAVEFAIL[slot] && !SAVEFAIL[slot].handoff;
  if (OWN.s === S && OWN.key === key && !retryWrite && nothingNew() && !(slot === 'camp' && SAVEFAIL.backup)) return true;
  let out = S;
  if (D && D.ck) {
    // prepare from the active checkpoint before touching storage; a malformed checkpoint must not fall back to the later live state
    try { out = JSON.parse(D.ck.json); out.resume = D.ck.node; if (S.tm) out.tm = S.tm; }
    catch (e) { const r = savePrimary(slot, false, ctx, explicit); refreshSaveStatus(); return r; }
  }
  let backupOk = null;   // null: no backup write was attempted (no prior save, or a replay)
  /* v0.8.15: a stored save the game could not load is not copied over a backup it can load */
  const pinned = slot === 'camp' && MIS() === 1 && loadable(lsGet(BKEY)) && lsGet(BKEY).seed !== S.seed;
  const prev = slot === 'camp' && lsGet(GKEY);
  const ok = lsSet(key, out);
  if (!pinned && ok && prev && (loadable(prev) || !loadable(lsGet(BKEY)))) backupOk = lsSet(BKEY, repaired(prev));
  if (ok) OWN = { key, raw: JSON.stringify(out), s: S };
  savePrimary(slot, ok, ctx, explicit);
  if (backupOk === true) SAVEFAIL.backup = null;
  else if (backupOk === false) {
    const cur = SAVEFAIL.backup; SAVEFAIL.backup = { ctx };
    // the more serious primary failure is reported first and is never hidden by the backup notice
    if (ok && (!cur || cur.ctx !== ctx)) toast('Your progress is saved, but the backup copy could not be updated.', 'note');
  }
  refreshSaveStatus();
  return ok;
}
/* A page that is going away, or a phone putting it to sleep, may never get its turn at the lock, so this write does not wait.
   save() still refuses a slot another tab has changed. */
function saveNow() { writing = true; try { return save(); } finally { writing = false; } }
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(() => save(), 300); }
// A closing document may never receive an asynchronous lock. On reload, replay
// this tab's checkpoint only under the lock and only against its exact parent.
const RELOAD_KEY = 'lantern.pending.reload.v1';
function stageReload() {
  if (!locks || !S || OWN.s !== S || restoreBlocked || rawOf(OWN.key) !== OWN.raw) return;
  try {
    if (nothingNew()) { sessionStorage.removeItem(RELOAD_KEY); return; }
    let out = S;
    if (D && D.ck) { out = JSON.parse(D.ck.json); out.resume = D.ck.node; out.tm = S.tm; }
    sessionStorage.setItem(RELOAD_KEY, JSON.stringify([OWN.key, OWN.raw, out]));
  } catch (_) { /* the regular visibility save is still attempted */ }
}
function resumeReload() {
  if (!locks || restoreBlocked) return;
  const previous = OWN;
  try {
    const raw = sessionStorage.getItem(RELOAD_KEY); if (!raw) return;
    const [key, parent, out] = JSON.parse(raw);
    const type = out.academy ? AKEY : out.replay ? RKEY : GKEY;
    if (key === type && localStorage.getItem(key) === parent &&
        (type === AKEY ? academyOk(out) : saveOk(out))) {
      S = out; OWN = { key, raw: parent, s: S };
      if (!save()) return;
    }
    sessionStorage.removeItem(RELOAD_KEY);
  } catch (_) { /* never replace a slot on an unreadable checkpoint */ }
  finally { S = null; OWN = previous; }
}
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
/* A saved game is checked as detached data before anything adopts it. Older v1 saves are fine: mission, history, purse and the like may be absent.
   What is present must be the right kind of thing and must point at something that exists. */
function saveOk(s) {
  if (!isObj(s) || s.v !== 1 || typeof s.x !== 'number' || typeof s.y !== 'number' || !isObj(s.flags)) return false;
  const n = s.mission == null ? 1 : s.mission;
  if (!Number.isInteger(n) || n < 1 || (n > 1 && !MODS[n])) return false;
  if (s.clues != null && !isObj(s.clues)) return false;
  if (s.notes != null && !isObj(s.notes)) return false;
  if (s.history != null && !isObj(s.history)) return false;
  for (const k of ['clueOrder', 'noteOrder']) if (s[k] != null && !Array.isArray(s[k])) return false;
  if (typeof s.map !== 'string' || !MAPS[s.map]) return false;
  if (s.resume != null && !NODES[s.resume]) return false;
  if (s.replay != null && !(Number.isInteger(s.replay) && s.replay >= 1 && (s.replay === 1 || MODS[s.replay]))) return false;
  return true;
}
/* unreadable (stored but not usable) is told apart from absent (nothing stored) */
function savedButUnusable() {
  const raw = (k) => { try { return localStorage.getItem(k) !== null; } catch (e) { return false; } };
  return (raw(GKEY) || raw(BKEY)) && !loadSave();
}
/* v0.8.8: a later build may rename or remove a checkpoint or a map. Repair such a save instead of rejecting it: an unknown
   checkpoint is dropped, and an unknown map puts the player at the start of their mission's area. Returns true if it changed. */
function repairSave(s) {
  if (!isObj(s)) return false;
  let fixed = false;
  if (s.resume != null && !(typeof s.resume === 'string' && Object.prototype.hasOwnProperty.call(NODES, s.resume))) { delete s.resume; fixed = true; }
  if (typeof s.map !== 'string' || !Object.prototype.hasOwnProperty.call(MAPS, s.map)) {
    const n = s.mission == null ? 1 : s.mission, M = Number.isInteger(n) && n >= 2 ? MODS[n] : null;
    let st = null;
    if (M && M.start) st = { map: M.map, x: M.start.x * T + 16, y: M.start.y * T + 26, dir: M.start.dir || 'u' };
    else if (n === 1) { const b = newState(); st = { map: b.map, x: b.x, y: b.y, dir: b.dir }; }
    if (st) { Object.assign(s, st); fixed = true; }
  }
  return fixed;
}
const REPAIRED = new WeakSet();
function repaired(s) { if (repairSave(s)) REPAIRED.add(s); return s; }
function loadSave() {
  if(restoreBlocked)return null;
  const a = repaired(lsGet(GKEY)); if (saveOk(a) && !a.replay) return a;
  const b = repaired(lsGet(BKEY)); if (saveOk(b) && !b.replay) return b;
  return null;
}
/* would loadSave take it? (asked of a copy: the check may repair what it looks at) */
function loadable(s) { if (!s) return false; try { const c = JSON.parse(JSON.stringify(s)); repairSave(c); return saveOk(c) && !c.replay; } catch (e) { return false; } }
function loadReplay() { if(restoreBlocked)return null;const r = repaired(lsGet(RKEY)); return saveOk(r) && r.replay ? r : null; }
/* Mission-entry snapshots of the campaign (from v0.6.0), so a finished mission can be replayed from exactly where it began. */
function snapsFor(sv) { const st = lsGet(NKEY); return st && sv && st.seed === sv.seed && st.snaps ? st.snaps : {}; }
function withEntry(st) {

  const live = JSON.parse(JSON.stringify(S)); delete live.resume;
  const out = st && st.seed === S.seed && st.snaps ? st : { seed: S.seed, snaps: {} };
  out.snaps[S.mission || 1] = live;
  return out;
}
function snapTake() {
  if (!S || S.replay || S.academy || (OWN.s === S && rawOf(GKEY) !== OWN.raw)) return;
  const out = withEntry(lsGet(NKEY));
  // if storage is full this mission just can't be replayed; the campaign save is unaffected, and the player is told once
  if (!lsSet(NKEY, out)) toast('This mission\u2019s starting point couldn\u2019t be stored, so it won\u2019t be replayable later. Your campaign still saves.', 'note');
}

/* Portable backups: explicit typed validation before any stored progress changes. */
const BACKUP_LIMIT = 16000000;
let backupRepaired = false;
function validateBackup(value) {
  backupRepaired = false;
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const bad = () => { throw new Error('Invalid Lantern backup'); };
  const num = (lo=0,hi=1e12) => v => { if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)bad();return v; };
  const integer = (lo,hi) => v => { num(lo,hi)(v);if(!Number.isInteger(v))bad();return v; };
  const bool = v => { if(typeof v!=='boolean')bad();return v; };
  const text = (max=4000) => v => { if(typeof v!=='string'||v.length>max)bad();return v; };
  const id = v => { if(typeof v!=='string'||!/^[A-Za-z0-9_.:#-]{1,160}$/.test(v)||['__proto__','constructor','prototype'].includes(v))bad();return v; };
  const choice = a => v => { if(!a.includes(v))bad();return v; };
  const known = o => v => { if(typeof v!=='string'||!own(o,v))bad();return v; };
  const nullable = f => v => v===null?null:f(v);
  const object = (v,spec,required=[]) => { if(!v||typeof v!=='object'||Array.isArray(v))bad();const out={};for(const k of Object.keys(v)){if(!own(spec,k)||['__proto__','prototype','constructor'].includes(k))bad();out[k]=spec[k](v[k]);}if(required.some(k=>!own(v,k)))bad();return out; };
  const rec = (spec,required) => v => object(v,spec,required);
  const dict = (key,val,max=5000) => v => { if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length>max)bad();const out={};for(const k of Object.keys(v)){id(k);key(k);out[k]=val(v[k]);}return out; };
  const array = (f,max=5000) => v => { if(!Array.isArray(v)||v.length>max)bad();return v.map(f); };
  const flags = dict(id,v=>typeof v==='boolean'?v:typeof v==='number'?num(-1e9,1e9)(v):id(v));
  const picked = dict(id,bool);
  const tmSpec = Object.fromEntries(Object.keys(newTm()).filter(k=>k!=='tabs').map(k=>[k,num()]));
  tmSpec.tabs=dict(id,num(),30);const timing=rec(tmSpec,Object.keys(tmSpec));
  const historySpec={flags,clues:array(known(CLUES)),ending:id,trust:num(0,10),crowd:num(0,100),bond:num(-3,5),picked,tm:timing};
  const history = dict(choice(['m1','m2','m3','m4','m5','m6','m7','m8']),rec(historySpec,Object.keys(historySpec)),8);
  const exactly = x => v => { if(v!==x)bad();return v; };
  const stateSpec = () => ({v:choice([1]),name:text(100),map:known(MAPS),x:num(),y:num(),dir:choice(['u','d','l','r']),
      flags,clues:dict(known(CLUES),bool),clueOrder:array(known(CLUES)),notes:dict(known(NOTES),array(text(),1000)),noteOrder:array(known(NOTES)),picked,
      trust:num(0,10),crowd:num(0,100),hcrowd:num(0,100),bond:num(-3,5),scene:nullable(choice(['hearing','harbor','court'])),hearing:bool,done:bool,
      stats:rec({good:integer(0,1e9),ok:integer(0,1e9),bad:integer(0,1e9),trade:integer(0,1e9)},['good','ok','bad']),started:num(0,1e14),tm:timing,seed:integer(0,1e9),
      ledger:dict(id,bool),tried:dict(known(NODES),array(known(CLUES),1000)),mission:integer(1,8),history,purse:integer(0,1e9),
      noteMis:dict(known(NOTES),integer(1,8)),replay:integer(1,8),resume:known(NODES),ending:nullable(id),wb:dict(id,integer(0,100)),lg:dict(id,bool),lgTry:dict(id,integer(0,1e9)),
      refl:array(rec({p:text(),c:text(),tone:choice(['good','ok','bad','trade']),t:text()},['p','c','tone','t']),20000),reflNew:bool});
  const STATE_REQUIRED=['v','name','map','x','y','dir','flags','clues','clueOrder','notes','noteOrder','picked','trust','crowd','hcrowd','bond','scene','hearing','done','stats','started','tm','seed','ledger','tried','mission','history','purse'];
  function state(v) {
    // v0.8.8: a checkpoint removed by a later build is dropped on a copy (never on the file's own data); an unknown map is still refused
    if(isObj(v)&&v.resume!=null&&!(typeof v.resume==='string'&&own(NODES,v.resume))){v=Object.assign({},v);delete v.resume;backupRepaired=true;}
    const spec=stateSpec();
    const out=object(v,spec,STATE_REQUIRED);
    const map=MAPS[out.map];if(out.x>=map.W*T||out.y>=map.H*T)bad();
    if(out.replay&&out.replay!==out.mission)bad();
    if(out.done&&(!out.ending||!own(ENDING_TITLES[out.mission]||{},out.ending)))bad();
    // Archived records are complete and contiguous: only earlier missions belong here.
    if(Object.keys(out.history).length!==out.mission-1)bad();
    for(let n=1;n<out.mission;n++)if(!own(out.history,'m'+n))bad();
    for(const [k,h] of Object.entries(out.history)){if(!own(ENDING_TITLES[+k.slice(1)]||{},h.ending))bad();}
    const missionMap=out.mission===1?['district','station']:[MODS[out.mission].map];
    if(!missionMap.includes(out.map))bad();
    if(out.hearing){if(out.scene!==(out.mission===1?'hearing':'court'))bad();}
    else if(out.scene!==null&&!(out.mission===1&&out.scene==='harbor'&&out.map==='district'))bad();
    if(out.resume){
      if(out.done)bad();
      const node=out.resume.replace(/^p\./,''),owner=/^m([2-8])\./.exec(node);
      const shared=node==='oren.hint'||node==='poster.look'&&out.mission===2;
      if(!shared&&(owner?+owner[1]:1)!==out.mission)bad();
      const court=/^m[2-8]\.(c|epi)(\.|$)/.test(node)||/^(hear|rebuild|epi)(\.|$)/.test(node);
      if(!shared&&court!==out.hearing)bad();
      if(out.mission===1&&court&&out.map!=='district')bad();
    }
    return out;
  }
  /* v0.7.4: Lantern Academy progress, checked on its own terms. The campaign validator above is unchanged and still refuses mission 9.
     Every domain comes from the Academy's own data: skills, the four stages, cards, each bench's number of steps, the theatre's
     scenes and the named milestones that G.acSet records. Older Academy saves (v0.7.0) have no ac.done; that is accepted. */
  function acRecord(v) {
    if(typeof ACADEMY==='undefined')bad();
    const skills=Object.keys(ACADEMY.SKILLS),cards=ACADEMY.CARDS.map(c=>c.id),limits={};
    for(const W of Object.values(ACADEMY.WORKSHOPS))for(const b of W.benches)limits[b.id]=b.steps.length;
    limits.theatre=ACADEMY.THEATRE.scenes.length;
    const benches=w=>{const out=dict(choice(Object.keys(limits)),integer(0,1e9),Object.keys(limits).length)(w);for(const [k,n] of Object.entries(out))if(n>limits[k])bad();return out;};
    const out=object(v,{skills:dict(choice(skills),rec(Object.fromEntries(AC_STAGES.map(g=>[g,exactly(true)])),[]),skills.length),
      cards:dict(choice(cards),num(1,1e14),cards.length),cardOrder:array(choice(cards),cards.length),benches,
      done:dict(choice(AC_MILESTONES),exactly(true),AC_MILESTONES.length),started:bool},['skills','cards','cardOrder','benches','started']);
    const got=Object.keys(out.cards);
    if(new Set(out.cardOrder).size!==out.cardOrder.length||got.length!==out.cardOrder.length||got.some(k=>!out.cardOrder.includes(k)))bad();
    return out;
  }
  function academyState(v) {
    const spec=stateSpec();delete spec.replay;delete spec.ending;
    Object.assign(spec,{map:exactly('academy'),mission:exactly(9),academy:exactly(true),scene:exactly(null),hearing:exactly(false),done:exactly(false),
      history:h=>object(h,{}),noteMis:dict(known(NOTES),exactly(9)),
      resume:r=>{known(NODES)(r);if(!/^ac\./.test(r)&&r!=='oren.hint')bad();return r;},ac:acRecord});
    const out=object(v,spec,STATE_REQUIRED.concat(['academy','ac']));
    const map=MAPS.academy;if(!map||out.x>=map.W*T||out.y>=map.H*T)bad();
    return out;
  }
  const settings=rec({text:choice(['s','m','l']),instant:bool,reduced:bool,left:bool,sound:num(0,1),music:num(0,1)},['text','instant','reduced','left','sound']);
  /* format 1 keeps its original contract exactly (no academy field allowed); format 2 adds a required, nullable academy */
  const parts={app:choice(['lantern-of-reason']),format:choice([1,2]),campaign:nullable(state),previous:nullable(state),replay:nullable(state),
    starts:nullable(rec({seed:integer(0,1e9),snaps:dict(choice(['1','2','3','4','5','6','7','8']),state,8)},['seed','snaps'])),settings};
  const FORMAT1=['app','format','campaign','previous','replay','starts','settings'];
  if(!value||typeof value!=='object'||Array.isArray(value))bad();
  let bundle;
  if(value.format===1)bundle=object(value,parts,FORMAT1);
  else if(value.format===2)bundle=object(value,Object.assign({},parts,{academy:nullable(academyState)}),FORMAT1.concat(['academy']));
  else bad();
  if(!bundle.campaign&&!bundle.replay&&!(bundle.format===2&&bundle.academy))bad();
  if(bundle.campaign&&bundle.campaign.replay||bundle.previous&&bundle.previous.replay||bundle.replay&&!bundle.replay.replay)bad();
  if(bundle.starts){if(!bundle.campaign||bundle.starts.seed!==bundle.campaign.seed)bad();for(const [n,s] of Object.entries(bundle.starts.snaps))if(s.replay||s.seed!==bundle.starts.seed||s.mission!==+n)bad();}
  return bundle;
}
const backupError = (code) => { const e = new Error('Backup not made: ' + code); e.code = code; return e; };
/* The Academy's stored progress, read for a backup. Absent is null; present but unreadable is an error, never silently left out. */
function storedAcademy() {
  let raw; try { raw = localStorage.getItem(AKEY); } catch (e) { throw backupError('academy'); }
  if (raw === null) return null;
  try { return JSON.parse(raw); } catch (e) { throw backupError('academy'); }
}
function staleSession() { return !!S && OWN.s === S && rawOf(OWN.key) !== OWN.raw; }
function backupSnapshot() {
  if(restoreBlocked)throw backupError('blocked');
  let current=staleSession()?null:S;
  if(current&&D&&D.ck){current=JSON.parse(D.ck.json);current.resume=D.ck.node;current.tm=S.tm;}

  const campaign=current&&!current.replay&&!current.academy?current:loadSave();
  const previous=repaired(lsGet(BKEY)),replay=current&&current.replay&&!current.academy?current:loadReplay();
  const academy=current&&current.academy?current:storedAcademy();
  const bundle=JSON.parse(JSON.stringify({app:'lantern-of-reason',format:2,campaign,previous,replay,starts:campaign?lsGet(NKEY):null,settings:SET,academy}));
  // Older saves' timing records predate these counters; the game reads a missing one as 0, so the backup writes 0. Storage is not changed.
  const fillTm=s=>{if(!isObj(s))return;for(const t of [s.tm].concat(isObj(s.history)?Object.values(s.history).map(h=>h&&h.tm):[]))if(isObj(t))for(const k of ['shown','missed','ledgerMiss'])if(!Object.prototype.hasOwnProperty.call(t,k))t[k]=0;};
  // The game also plays saves from before missions, the record and the purse. On these copies the missing parts get what a new game has.
  const fillOld=s=>{if(!isObj(s)||!saveOk(s))return;const base=newState(s.name);for(const k of Object.keys(base))if(s[k]==null&&k!=='scene')s[k]=base[k];if(!Object.prototype.hasOwnProperty.call(s,'scene'))s.scene=null;if(isObj(s.tm))for(const k of Object.keys(base.tm))if(s.tm[k]==null)s.tm[k]=base.tm[k];};
  const copies=[bundle.campaign,bundle.previous,bundle.replay].concat(bundle.starts&&isObj(bundle.starts.snaps)?Object.values(bundle.starts.snaps):[]);
  copies.forEach(fillOld);copies.concat(bundle.academy).forEach(fillTm);
  try { return validateBackup(bundle); }
  catch(e) {
    // name the Academy when it is the part that can't be backed up
    if(bundle.academy){try{validateBackup({app:'lantern-of-reason',format:2,campaign:null,previous:null,replay:null,starts:null,settings:bundle.settings,academy:bundle.academy});}catch(e2){throw backupError('academy');}}
    throw e;
  }
}
function downloadBackup() {
  try {
    const json=JSON.stringify(backupSnapshot()),blob=new Blob([json],{type:'application/json'});
    if(blob.size>BACKUP_LIMIT)throw new Error('Too large');
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Lantern-of-Reason-save-'+new Date().toISOString().slice(0,10)+'.json';
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    { const bn = lsGet(BNKEY) || {}; bn.lastBackupAt = Date.now(); lsSet(BNKEY, bn); }
    toast('Backup download requested. Keep the file outside the browser.');
  } catch(e) {
    toast(e.code==='academy'?'Your Academy progress on this device could not be read, so no backup file was made. Nothing has changed.':
      e.code==='blocked'?'An interrupted restore needs recovery first, so no backup file was made. Free some storage and reload. Nothing has changed.':
      'A restorable backup could not be created. Existing progress has not changed.');
  }
}
function restoreEntries(b){const e=[[GKEY,b.campaign],[BKEY,b.previous],[RKEY,b.replay],[NKEY,b.starts],[SKEY,b.settings]];if(b.format===2)e.push([AKEY,b.academy]);return e;}
/* Replace stored slots as one step: [key, raw or null] rows. A rollback record of the exact old bytes is written first and
   removed once every slot is verified; if anything fails the old bytes go back. With `expected` (old raw values), a slot
   that changed since they were read (another tab) stops it before anything is written, and it returns false. */
function replaceStoredSlots(rows, expected) {
  if (restoreBlocked || localStorage.getItem(RESTORE_KEY) !== null) throw new Error('Recovery must finish first');
  const previous = rows.map(([k]) => [k, localStorage.getItem(k)]);
  if (expected && previous.some(([, raw], i) => raw !== expected[i])) return false;
  localStorage.setItem(RESTORE_KEY, JSON.stringify(previous));
  try {
    for (const [k, raw] of rows) { if (localStorage.getItem(k) === raw) continue; if (raw === null) localStorage.removeItem(k); else localStorage.setItem(k, raw); }
    if (rows.some(([k, raw]) => localStorage.getItem(k) !== raw)) throw new Error('Slot verification failed');
    localStorage.removeItem(RESTORE_KEY);
  } catch (e) { try { recoverInterruptedRestore(); } catch (recoveryError) { restoreBlocked = true; } throw e; }
  return true;
}
function restoreBackup(bundle, expected) {
  const b = validateBackup(bundle), fixed = backupRepaired;
  if (!replaceStoredSlots(restoreEntries(b).map(([k, v]) => [k, v === null ? null : JSON.stringify(v)]), expected)) return false;
  clearTimeout(saveTimer);dropDialog();S=null;Object.assign(SET,b.settings);applySettings();modalOnClose=null;closeModal();showTitle();
  if (fixed) toast('Part of this backup pointed at a checkpoint that has changed. You will resume in the same area, without that checkpoint.', 'note');
}
/* A rollback record lists [key, old value or null] for exactly the slots replaced: the four of a new campaign (v0.8.8), the
   five of a format 1 restore (also every record written before v0.7.4), or those five and the Academy slot. Anything else is refused and kept. */
function recoverInterruptedRestore() {
  let raw;try{raw=localStorage.getItem(RESTORE_KEY);}catch(e){return;}if(!raw)return;
  const rows=JSON.parse(raw),keys=Array.isArray(rows)&&[CAMPAIGN_KEYS,RESTORE_KEYS,RESTORE_KEYS_ACADEMY].find((g)=>g.length===rows.length);
  if(!keys||rows.some((r,i)=>!Array.isArray(r)||r.length!==2||r[0]!==keys[i]||(r[1]!==null&&typeof r[1]!=='string')))throw new Error('Invalid restore recovery record');
  // a slot that already holds its old bytes (the restore never reached it, or its write was refused) is left alone
  for(const [k,v] of rows){if(localStorage.getItem(k)===v)continue;if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}
  localStorage.removeItem(RESTORE_KEY);
}
/* what a restore would do to each part of this device's progress, for the preview (computed, never stored) */
const BACKUP_PARTS=[['campaign',GKEY,'Story campaign'],['previous',BKEY,'Campaign backup copy'],['replay',RKEY,'Mission replay'],['starts',NKEY,'Mission starting points'],['settings',SKEY,'Settings'],['academy',AKEY,'Lantern Academy']];
function restorePlan(b, snapshot) {
  const here=(k)=>snapshot ? snapshot.get(k)!==null : rawOf(k)!==null;

  return BACKUP_PARTS.map(([part,key,label])=>{
    const has=here(key);
    if(part==='academy'&&b.format===1)return {part,label,act:'kept',has};
    const v=b[part];return {part,label,has,act:v!==null?(has?'replace':'add'):(has?'remove':'none')};
  });
}
function backupPartText(b,p) {
  const v=b[p.part];
  const what=p.part==='campaign'&&v?v.name+', '+misLabel(v.mission||1):p.part==='replay'&&v?'Replay of Mission '+v.replay:p.part==='academy'&&v?v.name+', '+v.ac.cardOrder.length+' of '+ACADEMY.CARDS.length+' cards':'';
  const act={replace:'replaces what is on this device',add:'added (there is none on this device now)',remove:'removed from this device: the backup has none',none:'none in the backup or on this device',
    kept:p.has?'kept as it is: this backup is from an older version, made before Academy progress could be saved':'not in this older backup, and there is none on this device'}[p.act];
  return '<li><b>'+esc(p.label)+'</b>'+(what?': '+esc(what):'')+' — '+esc(act)+'</li>';
}
async function chooseBackup(file) {
  if(!file)return;if(file.size>BACKUP_LIMIT){toast('That backup is too large. Nothing has changed.');return;}
  try {
    const raw=await file.text();if(raw.length>BACKUP_LIMIT)throw new Error('Too large');
    const b=validateBackup(JSON.parse(raw));
    const snapshot=new Map(BACKUP_PARTS.map(([,k])=>[k,localStorage.getItem(k)]));
    const expected=restoreEntries(b).map(([k])=>snapshot.get(k));
    const plan=restorePlan(b,snapshot),gone=plan.filter(p=>p.act==='remove').map(p=>p.label);
    openModal('<h2>Restore backup</h2><ul class="restoreplan" id="restorePlan">'+plan.map(p=>backupPartText(b,p)).join('')+'</ul>'+
      '<p class="sub">Nothing changes until you confirm. Download your current backup first if you want to keep what is on this device.</p><button class="btn primary" id="restoreBackupGo">Restore this backup</button>','backup');
    $('#restoreBackupGo').onclick=guard(() =>{if(!confirm('Replace this device’s Lantern progress with the selected backup?'+(gone.length?' This removes: '+gone.join(', ')+'.':'')))return;try{
      if(restoreBackup(b,expected)===false){openSettings();toast(SAVE_CONFLICT, 'bad');return;}
      toast('Backup restored. Choose Continue, Replay or the Academy.');}catch(e){toast('Restore could not finish. Existing progress was kept for recovery.');
      // the rollback could not finish either: nothing may play or save until a later load recovers, so show the title with its notice
      if(restoreBlocked){clearTimeout(saveTimer);dropDialog();S=null;modalOnClose=null;closeModal();showTitle();}}});
  } catch(e) { toast('That is not a valid Lantern of Reason backup. Nothing has changed.'); }
}

const MIS = () => (S && S.mission) || 1;
const MOD = () => (S && S.academy && typeof ACADEMY !== 'undefined' ? ACADEMY : MODS[MIS()]) || null;
const MCLUES = () => MIS() >= 2 ? MOD().clueOrder : CLUE_ORDER;
function mh(n, k) { const h = S && S.history && S.history['m' + n]; return h && h.flags ? h.flags[k] : undefined; }
function m1(k) { return !!mh(1, k); }

/* ---------------- audio ---------------- */
let AC = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state !== 'running' && AC.state !== 'closed') { try { AC.resume(); } catch (e) { /* ignore */ } } return AC; }
function tone(freq, dur, type = 'sine', vol = 0.2, when = 0) {
  if (!SET.sound) return; const a = ac(); if (!a) return;
  const t0 = a.currentTime + when; const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol * SET.sound, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.05);
}
const SFX = {
  blip() { tone(660, 0.05, 'triangle', 0.05); },
  clue() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, i * 0.07)); },
  note() { [392, 523, 659].forEach((f, i) => tone(f, 0.3, 'sine', 0.12, i * 0.09)); },
  good() { tone(587, 0.18, 'sine', 0.12); tone(880, 0.25, 'sine', 0.1, 0.08); },
  bad() { tone(220, 0.25, 'triangle', 0.1); tone(196, 0.3, 'triangle', 0.08, 0.1); },
  lantern() { tone(330, 0.2, 'sine', 0.08); tone(495, 0.3, 'sine', 0.06, 0.05); },
  door() { tone(110, 0.4, 'sawtooth', 0.05); tone(165, 0.4, 'triangle', 0.06, 0.15); },
  wrong() { tone(160, 0.25, 'square', 0.04); },
  present() { tone(98, 0.3, 'triangle', 0.16); [392, 494, 587, 784].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, 0.06 + i * 0.05)); },
  murmur(up) { (up ? [330, 392, 440] : [262, 247, 233]).forEach((f, i) => tone(f, 0.22, 'sine', 0.04, i * 0.06)); },
};

/* v0.8.6: music. A soft score made on the spot (no audio files): a slow chord and a few pentatonic notes, one mood per place.
   It has its own volume (Settings, Music), is silent while the tab is hidden, and starts only after a tap, as browsers require. */
const MOODS = {
  academy: { root: 293.66, scale: [0, 2, 4, 7, 9], chords: [[0, 7, 16], [5, 12, 21], [-3, 7, 12], [7, 14, 19]], beat: 0.75, rest: 0.4 },
  town: { root: 220, scale: [0, 3, 5, 7, 10], chords: [[0, 7, 15], [-4, 3, 8], [-2, 5, 10], [-5, 2, 7]], beat: 0.8, rest: 0.45 },
  hearing: { root: 196, scale: [0, 2, 3, 7, 8], chords: [[0, 7, 15], [-4, 3, 8], [-5, 2, 7], [-4, 3, 8]], beat: 1, rest: 0.6 },
  night: { root: 174.61, scale: [0, 3, 5, 7, 10], chords: [[0, 7, 15], [-2, 5, 10]], beat: 1.2, rest: 0.7 },
};
const MUS = { gain: null, next: 0, beat: 0, step: 2, mood: null, notes: 0 };
function musicMood() { return !S || S.academy ? 'academy' : S.scene ? 'hearing' : MAPS[S.map] && MAPS[S.map].dark ? 'night' : 'town'; }
function musicLevel() { return 0.16 * (SET.music || 0); }   // gentle beside the sound effects; the slider's top is still quiet
function musicVoice(a, freq, t0, dur, peak, type) {
  const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.9, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(MUS.gain); o.start(t0); o.stop(t0 + dur + 0.05); MUS.notes++;
}
function musicTick() {
  const a = AC, on = !!(a && a.state === 'running' && SET.music > 0 && !document.hidden);
  if (MUS.gain) MUS.gain.gain.setTargetAtTime(on ? musicLevel() : 0, a.currentTime, 0.4);
  if (!on) { MUS.next = 0; return; }
  if (!MUS.gain) { MUS.gain = a.createGain(); MUS.gain.gain.value = 0; MUS.gain.connect(a.destination); }
  if (MUS.next < a.currentTime) MUS.next = a.currentTime + 0.1;
  while (MUS.next < a.currentTime + 0.6) {
    const mood = musicMood(), M = MOODS[mood], t0 = MUS.next, hz = (n) => M.root * Math.pow(2, n / 12);
    if (mood !== MUS.mood) { MUS.mood = mood; MUS.beat = 0; }
    if (MUS.beat % 8 === 0) for (const n of M.chords[(MUS.beat / 8) % M.chords.length]) musicVoice(a, hz(n - 12), t0, M.beat * 8.4, 0.05, 'sine');
    if (Math.random() > M.rest) {
      MUS.step = clamp(MUS.step + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)], 0, M.scale.length * 2 - 1);
      musicVoice(a, hz(M.scale[MUS.step % M.scale.length] + 12 * Math.floor(MUS.step / M.scale.length)), t0, M.beat * 1.6, 0.07, 'triangle');
    }
    MUS.beat++; MUS.next += M.beat;
  }
}

/* ---------------- maps ---------------- */
// tiles: 0 street, 1 grass, 2 water, 3 dock, 4 stone wall, 5 ash, 6 secret hedge, 7 plaza, 8 hedge, 9 floor, 10 inner wall, 11 cistern
const SOLID_TILES = new Set([2, 4, 6, 8, 10, 11]);
function grid(w, h, v) { return Array.from({ length: h }, () => new Array(w).fill(v)); }
function fill(g, x0, y0, x1, y1, v) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y] && g[y][x] !== undefined) g[y][x] = v; }

const MAPS = {};
(function buildDistrict() {
  const W = 40, H = 30, g = grid(W, H, 0);
  fill(g, 0, 0, 39, 0, 4); fill(g, 0, 0, 0, 24, 4); fill(g, 39, 0, 39, 24, 4);
  fill(g, 0, 25, 39, 29, 2);
  fill(g, 5, 25, 6, 28, 3); fill(g, 20, 25, 20, 25, 3); fill(g, 34, 25, 35, 27, 3);
  fill(g, 12, 6, 27, 7, 1); fill(g, 25, 1, 26, 5, 1); fill(g, 12, 1, 14, 5, 1);
  fill(g, 1, 1, 10, 6, 1);
  fill(g, 11, 1, 11, 7, 8); fill(g, 1, 7, 10, 7, 8); g[3][11] = 6;
  fill(g, 13, 9, 25, 16, 7);
  const B = [
    { x: 15, y: 1, w: 10, h: 5, kind: 'ruin' },
    { x: 2, y: 9, w: 6, h: 4, kind: 'brewery', label: 'COPPER KETTLE' },
    { x: 2, y: 14, w: 6, h: 2, kind: 'house', c: 1 },
    { x: 28, y: 9, w: 6, h: 4, kind: 'healer', label: 'HEALER' },
    { x: 34, y: 9, w: 5, h: 5, kind: 'house', c: 2 },
    { x: 27, y: 1, w: 5, h: 5, kind: 'house', c: 0 },
    { x: 33, y: 1, w: 6, h: 5, kind: 'house', c: 3 },
    { x: 13, y: 18, w: 5, h: 4, kind: 'house', c: 1 },
    { x: 20, y: 18, w: 6, h: 4, kind: 'crb', label: 'CIVIC RENEWAL' },
    { x: 30, y: 18, w: 7, h: 5, kind: 'station', label: 'WATERWORKS' },
  ];
  MAPS.district = { id: 'district', name: 'Lowmarket', W, H, g, B, dark: false };
})();
(function buildStation() {
  const W = 14, H = 11, g = grid(W, H, 9);
  fill(g, 0, 0, 13, 1, 10); fill(g, 0, 0, 0, 10, 10); fill(g, 13, 0, 13, 10, 10); fill(g, 0, 10, 13, 10, 10);
  g[10][7] = 9;
  fill(g, 3, 4, 8, 6, 11);
  MAPS.station = { id: 'station', name: 'The old waterworks', W, H, g, B: [], dark: true };
})();

(function buildQuarter() {
  const W = 30, H = 22, g = grid(W, H, 0);
  fill(g, 0, 0, 29, 0, 4); fill(g, 0, 0, 0, 21, 4); fill(g, 29, 0, 29, 21, 4); fill(g, 0, 21, 29, 21, 4); g[21][14] = 7; g[21][15] = 7;
  fill(g, 1, 1, 28, 5, 1); fill(g, 1, 6, 8, 6, 8); fill(g, 21, 6, 28, 6, 8);
  fill(g, 8, 7, 21, 14, 7);
  const B = [
    { x: 10, y: 1, w: 10, h: 4, kind: 'ruin' },
    { x: 1, y: 7, w: 7, h: 4, kind: 'court', label: 'MARKET COURT' },
    { x: 22, y: 7, w: 7, h: 4, kind: 'guild', label: 'PUMPWRIGHTS' },
    { x: 1, y: 14, w: 6, h: 4, kind: 'books', label: 'VALE BOOKS' },
    { x: 23, y: 14, w: 6, h: 4, kind: 'customs', label: 'CUSTOMS HOUSE' },
  ];
  MAPS.quarter = { id: 'quarter', name: 'The Archive Quarter', W, H, g, B, dark: false };
})();
for (const M of Object.values(MODS)) if (M.buildMaps) M.buildMaps({ grid, fill, MAPS });
if (typeof ACADEMY !== 'undefined') ACADEMY.buildMaps({ grid, fill, MAPS });

const LOOKS = {
  oren: { robe: '#b8742e', trim: '#f0c27a', skin: '#c99a73', hair: '#3b2a1c' },
  you: { robe: '#2f8f83', trim: '#bfe8de', skin: '#d8b08c', hair: '#4a3324' },
  fenn: { robe: '#a6597f', trim: '#e6b5cc', skin: '#d6a882', hair: '#8a8a8a', scarf: '#e9d5a0' },
  ludo: { robe: '#5d6f99', trim: '#aab8d8', skin: '#c08a66', hair: '#2a1d14', apron: '#ddd3bf' },
  tobin: { robe: '#7d6a4a', trim: '#c7b48e', skin: '#b98262', hair: '#cfcfcf', hat: '#5b4a32' },
  sabine: { robe: '#4f8a5c', trim: '#cfe8c8', skin: '#8d5b3e', hair: '#1d1410', apron: '#f2efe4' },
  hollis: { robe: '#a2763a', trim: '#e8c98c', skin: '#e0b090', hair: '#a3542a', apron: '#7a5a3a' },
  dell: { robe: '#3d7f93', trim: '#9fd3e0', skin: '#a8714f', hair: '#2b1b12', apron: '#dcd5c5' },
  saya: { robe: '#6b4a8f', trim: '#d0b4ee', skin: '#9c6a4c', hair: '#151018', hat: '#3c2a55' },
  gorran: { robe: '#8e4136', trim: '#e0a397', skin: '#c48e6b', hair: '#3a2416', rosette: true },
  dock: { robe: '#6e5a48', trim: '#b9a58e', skin: '#b78763', hair: '#2a1a10', rosette: true },
  hale: { robe: '#7a2f2a', trim: '#f0c36a', skin: '#d4a07a', hair: '#5c5c5c', rosette: true, cape: '#b9862c' },
  amberly: { robe: '#5d6670', trim: '#c9d0d8', skin: '#e2bd9c', hair: '#6a4b2e', hat: '#3d444c' },
  wren: { robe: '#d7a440', trim: '#f6e2a6', skin: '#b5805c', hair: '#3a2416', kid: true },
};

/* Entities: x,y in tiles. act() returns a node id (or runs something). */
const ENTS = [
  // district people
  { id: 'fenn', map: 'district', x: 16, y: 11, kind: 'npc', name: 'Fenn', look: 'fenn',
    act: () => { if (f('traced') && !f('fennCorrected')) return 'fenn.back'; if (!f('fennTalked')) { G.set('fennTalked'); return 'fenn.start'; } if (!f('trace1') && !f('traced')) return 'fenn.clarify'; if (f('trace1') && !f('traced')) return 'fenn.wait'; return 'fenn.idle'; } },
  { id: 'hale', map: 'district', x: 23, y: 11, kind: 'npc', name: 'Councilor Hale', look: 'hale', act: () => 'hale.start' },
  { id: 'sabine', map: 'district', x: 30, y: 13, kind: 'npc', name: 'Sabine', look: 'sabine', act: () => f('metSabine') ? 'sabine.ask' : 'sabine.start' },
  { id: 'hollis', map: 'district', x: 5, y: 13, kind: 'npc', name: 'Hollis', look: 'hollis', act: () => has('brewery') ? 'hollis.idle' : 'hollis.start' },
  { id: 'dell', map: 'district', x: 3, y: 19, kind: 'npc', name: 'Dell', look: 'dell', act: () => has('fishmarket') ? 'dell.idle' : 'dell.start' },
  { id: 'ludo', map: 'district', x: 9, y: 19, kind: 'npc', name: 'Ludo', look: 'ludo', act: () => (f('trace1') && !f('trace2')) ? 'ludo.start' : 'ludo.idle' },
  { id: 'tobin', map: 'district', x: 6, y: 28, kind: 'npc', name: 'Tobin', look: 'tobin', act: () => (f('trace2') && !f('traced')) ? 'tobin.start' : 'tobin.idle' },
  { id: 'wren', map: 'district', x: 14, y: 24, kind: 'npc', name: 'Wren', look: 'wren', act: () => has('wren') ? 'wren.idle' : 'wren.start' },
  { id: 'saya', map: 'district', x: 20, y: 25, kind: 'npc', name: 'Captain Saya', look: 'saya', act: () => f('harborDone') ? 'saya.idle' : 'harbor.0' },
  { id: 'gorran', map: 'district', x: 18, y: 24, kind: 'npc', name: 'Gorran', look: 'gorran', act: () => f('harborDone') ? 'gorran.idle' : 'harbor.0' },
  { id: 'dock1', map: 'district', x: 17, y: 23, kind: 'npc', name: 'Dockhand', look: 'dock', act: () => f('harborDone') ? 'dock.idle' : 'harbor.0' },
  { id: 'dock2', map: 'district', x: 22, y: 24, kind: 'npc', name: 'Dockhand', look: 'dock', act: () => f('harborDone') ? 'dock.idle' : 'harbor.0' },
  { id: 'porter', map: 'district', x: 27, y: 16, kind: 'npc', name: 'Porter', look: 'dock', act: () => 'porter.idle' },
  { id: 'mother', map: 'district', x: 36, y: 15, kind: 'npc', name: 'Neighbor', look: 'fenn', act: () => 'mother.idle' },
  { id: 'oldman', map: 'district', x: 9, y: 9, kind: 'npc', name: 'Old Arno', look: 'tobin', act: () => 'arno.idle' },
  { id: 'planter1', map: 'district', x: 13, y: 16, kind: 'planter', nointer: true },
  { id: 'planter2', map: 'district', x: 25, y: 16, kind: 'planter', nointer: true },
  { id: 'benchsq', map: 'district', x: 17, y: 9, kind: 'bench', nointer: true },
  { id: 'benchsq2', map: 'district', x: 21, y: 9, kind: 'bench', nointer: true },
  // district objects
  { id: 'notice', map: 'district', x: 24, y: 9, kind: 'notice', name: 'Notice board', act: () => 'notice.look' },
  { id: 'poster', map: 'district', x: 14, y: 9, kind: 'poster', name: 'Poster', act: () => 'poster.look' },
  { id: 'sign', map: 'district', x: 16, y: 6, kind: 'sign', name: 'Academy sign', act: () => 'sign.look' },
  { id: 'fountain', map: 'district', x: 19, y: 12, kind: 'fountain', name: 'Fountain Pump', act: () => 'fountain.look' },
  { id: 'ropewell', map: 'district', x: 9, y: 12, kind: 'well', name: 'Rope Street Well', act: () => 'rope.look' },
  { id: 'harborpump', map: 'district', x: 12, y: 23, kind: 'pump', name: 'Harbor Pump', act: () => 'pump.look' },
  { id: 'door', map: 'district', x: 19, y: 5, kind: 'archdoor', name: 'Burned door', solid: true, act: () => f('doorOpen') ? 'door.open' : 'door.look' },
  { id: 'stationdoor', map: 'district', x: 33, y: 22, kind: 'stationdoor', name: 'Waterworks door', act: () => { if (f('stationOpen')) { G.enterStation(); return null; } return 'station.locked'; } },
  { id: 'graffiti', map: 'district', x: 8, y: 10, kind: 'graffiti', name: 'Old paint', hidden: true, solid: false, act: () => 'graffiti.look' },
  { id: 'owls', map: 'district', x: 12, y: 3, kind: 'owls', name: 'Chalk marks', hidden: true, solid: false, act: () => 'owls.look' },
  { id: 'bench', map: 'district', x: 4, y: 3, kind: 'bench', name: 'Reading bench', act: () => 'bench.look' },
  { id: 'box', map: 'district', x: 6, y: 3, kind: 'box', name: 'Tin box', act: () => f('invoice') ? 'box.empty' : 'box.look' },
  { id: 'stall1', map: 'district', x: 3, y: 18, kind: 'stall', c: 0, nointer: true },
  { id: 'stall2', map: 'district', x: 6, y: 18, kind: 'stall', c: 1, nointer: true },
  { id: 'stall3', map: 'district', x: 9, y: 18, kind: 'stall', c: 2, nointer: true },
  { id: 'stall4', map: 'district', x: 3, y: 21, kind: 'stall', c: 3, nointer: true },
  { id: 'stall5', map: 'district', x: 9, y: 21, kind: 'stall', c: 1, nointer: true },
  { id: 'barrels', map: 'district', x: 26, y: 23, kind: 'crates', nointer: true },
  { id: 'crates2', map: 'district', x: 10, y: 15, kind: 'crates', nointer: true },
  { id: 'ship', map: 'district', x: 16, y: 26, w: 9, h: 3, kind: 'ship', nointer: true },
  // station interior
  { id: 'desk', map: 'station', x: 11, y: 6, kind: 'desk', name: 'Logbook', act: () => 'log.read' },
  { id: 'stain', map: 'station', x: 5, y: 1, kind: 'stain', name: 'Wet wall', hidden: true, solid: false, act: () => 'stain.look' },
  { id: 'pipe', map: 'station', x: 7, y: 1, kind: 'pipe', name: 'Old drain', solid: false, act: () => 'pipe.look' },
  { id: 'roster', map: 'station', x: 11, y: 1, kind: 'roster', name: 'Crew board', solid: false, act: () => 'roster.look' },
  { id: 'exit', map: 'station', x: 7, y: 10, kind: 'exit', name: 'Way out', solid: false, act: () => { G.leaveStation(); return null; } },
];
const HEARING_CROWD = [];
(function () {
  const spots = [[14, 15], [15, 16], [16, 15], [17, 16], [21, 16], [22, 15], [23, 16], [24, 15], [14, 13], [25, 13], [15, 14], [24, 14], [20, 16]];
  const robes = ['#7e6a52', '#5c7a8e', '#8e5c5c', '#6a8e5c', '#8e7e5c', '#6a5c8e', '#9a7a48', '#4f6f6a'];
  spots.forEach(([x, y], i) => HEARING_CROWD.push({ id: 'crowd' + i, map: 'district', x, y, kind: 'npc', crowd: true, nointer: true,
    lookObj: { robe: robes[i % robes.length], trim: '#d9cdb5', skin: ['#d6a882', '#a8714f', '#c08a66', '#8d5b3e'][i % 4], hair: ['#2a1a10', '#5c5c5c', '#8a5a2a'][i % 3], rosette: i % 3 === 0 } }));
})();
const AMBERLY = { id: 'amberly', map: 'district', x: 20, y: 11, kind: 'npc', name: 'Clerk Amberly', look: 'amberly', nointer: true, hearingOnly: true };
const MOD_CROWDS = {};
if (typeof ACADEMY !== 'undefined') { Object.assign(LOOKS, ACADEMY.looks); for (const e of ACADEMY.ents) { e.m = 9; ENTS.push(e); } }
for (const [n, M] of Object.entries(MODS)) {
  Object.assign(LOOKS, M.looks || {});
  for (const e of M.ents || []) { e.m = +n; ENTS.push(e); }
  const robes = ['#6a5c8e', '#7e6a52', '#4f6f6a', '#8e5c5c', '#9a7a48', '#5c7a8e', '#6a8e5c', '#8e7e5c'];
  MOD_CROWDS[n] = (M.crowdSpots || []).map(([x, y], i) => ({ id: 'gal' + n + '_' + i, map: (M.court && M.court.map) || M.map, x, y, kind: 'npc', crowd: true, nointer: true,
    lookObj: { robe: robes[i % robes.length], trim: '#d9cdb5', skin: ['#a8714f', '#d6a882', '#8d5b3e', '#c08a66'][i % 4], hair: ['#5c5c5c', '#2a1a10', '#8a5a2a'][i % 3], hat: i % 4 === 1 ? '#3d444c' : undefined } }));
}

function entExists(e) {
  if (e.crowd || e.hearingOnly) return !!(S && S.hearing) && e.map === S.map;
  if (S && S.hearing && ['wren', 'tobin', 'hollis', 'dell', 'ludo', 'dock1', 'dock2', 'porter', 'mother', 'oldman', 'benchsq', 'benchsq2'].includes(e.id)) return false;
  if (e.m && e.m !== MIS()) return false;
  if (e.exists) return !!e.exists();
  return true;
}
function allEnts() { return S && S.hearing ? ENTS.concat(MIS() >= 2 ? MOD_CROWDS[MIS()] || [] : HEARING_CROWD.concat([AMBERLY])) : ENTS; }
function entSolid(e) { return (typeof e.solid === 'function' ? e.solid() : e.solid !== false) && !e.hidden; }

/* hearing positions for named people */
const HEARING_POS = { fenn: [15, 12], hale: [21, 11], sabine: [17, 14], gorran: [22, 13], saya: [25, 11] };
function entPos(e) {
  if (S && S.hearing && MIS() >= 2) { const cp = MOD().courtPos || {}; if (cp[e.id]) return cp[e.id]; return [e.x, e.y]; }
  if (S && S.hearing && HEARING_POS[e.id]) return HEARING_POS[e.id];
  return [e.x, e.y];
}

/* ---------------- collision ---------------- */
let occ = new Set(); let occDirty = true;
function buildOcc() {
  occ = new Set();
  for (const e of allEnts()) {
    if (e.map !== S.map || !entExists(e) || !entSolid(e)) continue;
    const [x, y] = entPos(e); const w = e.w || 1, h = e.h || 1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) occ.add((x + i) + ',' + (y + j));
  }
  occDirty = false;
}
function tileSolid(m, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= m.W || ty >= m.H) return true;
  const t = m.g[ty][tx];
  if (t === 6) return !f('secretOpen');
  if (SOLID_TILES.has(t)) return true;
  for (const b of m.B) if (tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) return true;
  return false;
}
function solidAt(tx, ty) {
  if (occDirty) buildOcc();
  const m = MAPS[S.map];
  return tileSolid(m, tx, ty) || occ.has(tx + ',' + ty);
}
function boxFree(x, y) {
  const box = (bx, by) => [[bx - 8, by - 9], [bx + 8, by - 9], [bx - 8, by + 3], [bx + 8, by + 3]].map(([px, py]) => [Math.floor(px / T), Math.floor(py / T)]);
  if (occDirty) buildOcc();
  const m = MAPS[S.map], here = new Set(box(S.x, S.y).map(([a, b]) => a + ',' + b));
  for (const [tx, ty] of box(x, y)) {
    if (tileSolid(m, tx, ty)) return false;
    // someone or something that appeared where you stand never traps you: you can always step off it
    if (occ.has(tx + ',' + ty) && !here.has(tx + ',' + ty)) return false;
  }
  return true;
}

/* ---------------- game API used by content ---------------- */
function f(k) { return S && S.flags[k]; }
function has(id) { return !!(S && S.clues[id]); }
const G = window.G = {
  get name() { return S.name; },
  f, has,
  set(k, v = true) { if (S.flags[k] !== v) tmProgress(); S.flags[k] = v; occDirty = true; saveSoon(); },
  clue(id) {
    if (S.clues[id] || !CLUES[id]) return;
    S.clues[id] = true; S.clueOrder.push(id); SFX.clue(); tmProgress();
    toast('Evidence: ' + CLUES[id].name, 'clue'); saveSoon();
  },
  note(id, ex) {
    if (!NOTES[id]) return;
    const fresh = !S.notes[id];
    if (fresh) { S.notes[id] = []; S.noteOrder.push(id); S.noteMis = S.noteMis || {}; S.noteMis[id] = MIS(); tmProgress(); }
    if (ex && !S.notes[id].includes(ex)) S.notes[id].push(ex);
    if (fresh) { SFX.note(); toast('New field note: ' + NOTES[id].title, 'note'); }
    saveSoon();
  },
  hasNote(id) { return !!(S && S.notes[id]); },
  trust(d) { S.trust = clamp(S.trust + d, 0, 10); updateHud(); },
  crowd(d) { if (S.scene === 'harbor') S.hcrowd = clamp(S.hcrowd + d, 0, 100); else S.crowd = clamp(S.crowd + d, 0, 100); updateMeter(true, d); crowdReact(d); },
  bond(d) { S.bond = clamp(S.bond + d, -3, 5); },
  picked(n, c) { return !!S.picked[n + '#' + c]; },
  evidence() {
    const water = has('water'), mech = has('seep') || has('log'), spared = has('brewery') || has('fishmarket') || has('crew');
    if (water && mech && spared) return 'strong';
    if (water || has('seep') || has('crew') || has('log') || has('wren')) return 'some';
    return 'thin';
  },
  evidenceSummary() {
    const lv = G.evidence();
    const d = lv === 'strong' ? 'several kinds of evidence, and they agree.' : lv === 'some' ? 'some evidence, pointing one way, with gaps.' : 'very little so far.';
    return 'On what’s making people sick, you have ' + d + ' You’ve found ' + S.clueOrder.length + ' of ' + CLUE_ORDER.length + ' pieces of evidence.';
  },
  m1, mh, mission: MIS, get S() { return S; },
  m1picked(n, c) { return !!(S && S.history && S.history.m1 && S.history.m1.picked && S.history.m1.picked[n + '#' + c]); },
  purse() { return S.purse || 0; },
  spend(n) { if ((S.purse || 0) < n) return false; S.purse -= n; updateHud(); saveSoon(); return true; },
  earn(n) { S.purse = (S.purse || 0) + n; updateHud(); saveSoon(); },
  startCourt() {
    const C = MOD().court; S.hearing = true; S.scene = 'court'; S.crowd = clamp(MOD().courtStart(), 0, 100);
    S.map = C.map || MOD().map; S.x = C.pos[0] * T + 16; S.y = C.pos[1] * T + 26; S.dir = 'u'; path = null;
    occDirty = true; trail.length = 0; save();
  },
  openWorkbench(id) { pendingAfter = () => openWorkbench(id); },
  openLogic(id) { pendingAfter = () => openLogic(id); },
  hint() {
    HINT.at = null;
    if (MIS() >= 2) return MOD().hint();
    if (!f('fennTalked')) return pointTo('fenn', 'Fenn is by the fountain, just south of the ruins. Everyone’s hearing her poison story.');
    if (!f('metSabine')) return pointTo('sabine', 'Sabine’s house is east of the fountain, the one with the green roof.');
    if (f('trace1') && !f('trace2')) return pointTo('ludo', 'Ludo has the eel stall at the fish market, down the west lane.');
    if (f('trace2') && !f('traced')) return pointTo('tobin', 'Tobin mends nets on the west pier, past the Harbor Pump.');
    if (f('traced') && !f('fennCorrected')) return pointTo('fenn', 'We should tell Fenn what Tobin actually saw.');
    if (!f('ledgerLent') && !(has('water') && has('firstcase'))) return pointTo('sabine', 'Sabine keeps a ledger of every sick household. If we sorted it the right way, it might show us something.');
    if (!has('water') || !has('firstcase')) return 'Sabine’s ledger is in your journal now. Try sorting it a different way, and ask what the sick have in common.';
    if (!f('askedNotSick')) return pointTo('sabine', 'We’ve looked hard at who’s sick. What about the people who aren’t? Sabine might know.');
    if (!f('harborDone')) return pointTo('gorran', 'There’s trouble at the harbor, by the Vessari ship. Gorran’s been shouting all morning.');
    if (!has('brewery')) return pointTo('hollis', 'Sabine said nobody at Hollis’s brewery is sick. The Copper Kettle is on Rope Street, west of the square.');
    if (!has('fishmarket')) return pointTo('dell', 'Sabine said the fish-stall keepers are fine. Dell runs the stalls in the market.');
    if (!f('stationOpen')) return pointTo('stationdoor', 'The Harbor Pump draws from the old waterworks on the east quay. That door has some kind of puzzle lock.');
    if (!has('log') || !has('seep')) return pointTo(S.map === 'station' ? (!has('log') ? 'desk' : 'stain') : 'stationdoor', 'There’s more to see inside the waterworks. Keep the lantern up in there.');
    HINT.at = 'hale'; let s = 'I think we’re ready for the hearing whenever you are. Talk to Hale at the fountain.';
    if (!f('doorOpen')) s += ' Though that burned door at the ruins keeps nagging at me.';
    else if (!f('invoice')) s += ' Eudora used to hide things around the old grounds, you know. With her owl mark.';
    return s;
  },
  harborStart() { S.scene = 'harbor'; },
  harborEnd() { S.scene = null; G.set('harborDone'); updateMeter(false); },
  startHearing() {
    S.hearing = true; S.scene = 'hearing';
    S.crowd = clamp(35 + (f('fennCorrected') ? 5 : 0) + (f('harborDone') && S.hcrowd >= 50 ? 5 : 0) + (S.trust >= 6 ? 3 : 0), 0, 100);
    S.map = 'district'; S.x = 19 * T + 16; S.y = 15 * T + 26; S.dir = 'u'; path = null;
    occDirty = true; trail.length = 0; save();
  },
  voteText() {
    const pass = S.crowd >= 50; G.set('votePassed', pass);
    return pass ? 'Hale calls the vote. Hands rise against expulsion, slowly at first, then all at once. The Morning Gull stays.'
      : 'Hale calls the vote. The hands for expulsion win, barely. The Morning Gull will sail at dawn.';
  },
  afterVoteText() {
    const p = f('proposal');
    if (!f('votePassed')) return 'In the shouting afterward, nobody acts on anything you proposed. The Harbor Pump stays open.';
    if (p === 'act' || p === 'precaution') return 'By nightfall a rope is tied across the Harbor Pump, and Harbor households carry their buckets to Rope Street.';
    if (p === 'overclaim') return 'By nightfall a rope is tied across the Harbor Pump. Clerk Amberly writes down exactly what you claimed, and underlines it.';
    if (p === 'cautious') return 'Sabine’s helpers go door to door: boil the water, and care for the sick.';
    if (p === 'overreach') return 'Every pump in Lowmarket is roped off. By morning the line at the Rope Street Well, the only water left open, stretches around the block.';
    return 'Nothing changes at the Harbor Pump. People go home and drink what they always drink.';
  },
  pumpClosed() { return !!f('votePassed') && ['act', 'precaution', 'overclaim', 'overreach'].includes(f('proposal')); },
  rebuildOutcome() {
    const r = f('rebuild'), closed = G.pumpClosed();
    const promised = !!f('promisedBoard');
    if (r === 'repair') return 'The drain is patched and the cistern scrubbed out. ' + (closed ? 'The Harbor Pump stays roped off until its water can be properly checked. Clear-looking water can still make people sick.' : 'The Harbor Pump was never roped off, so Sabine is going door to door: the water may look clearer now, but clear-looking water can still make people sick. Boil it until it\u2019s been properly checked.') + ' The fund is spent. There was nothing left for anything else.' +
      (promised ? ' True to your promise, Sabine chalks each day\u2019s count on the fountain\u2019s stone rim. It\u2019s one rough column that the rain keeps washing away.' : '');
    if (r === 'board') return 'The Case Board is the busiest spot in the square. People read it, argue over it, and correct each other.' + (promised ? ' It\u2019s the promise you made at the hearing, kept.' : '') + ' The drain above the cistern is still broken, though.' + (closed && f('proposal') !== 'overreach' ? ' And a few Harbor households, tired of the walk, have been slipping back to the roped pump at night.' : '');
    return 'The lecture room is full most evenings. Sabine shows people how to read her ledger, Wren comes every night, and ' + (f('fennCorrected') ? 'Fenn runs a question night where rumors get traced back to whoever started them.' : 'there\u2019s a question night where rumors get traced back to whoever started them. Fenn sits at the back, listening.') + (promised ? ' The daily counts you promised are read aloud there each evening, for whoever comes. Plenty of people never hear them.' : '') + ' The drain is still broken, and someone has chalked MARBLE AGAIN on the door. Some of the dockhands won\u2019t come near it.';
  },
  epilogueNode() {
    if (!f('votePassed')) return 'epi.failed';
    const p = f('proposal');
    if (p === 'act' || p === 'precaution' || p === 'overclaim') return 'epi.closed';
    if (p === 'cautious') return 'epi.cautious';
    if (p === 'overreach') return 'epi.overreach';
    return 'epi.wait';
  },
  ending() {
    if (!f('votePassed')) return 'divided';
    const p = f('proposal');
    if (p === 'act' || p === 'precaution' || p === 'overclaim') return 'clear';
    if (p === 'cautious') return 'careful';
    return 'long';
  },
  orenClosing() {
    const e = G.ending();
    let s = { clear: 'Most of Lowmarket’s off the Harbor water, for now.', careful: 'Lowmarket’s careful now. That’s a start.', long: 'We lost a week. Let’s not lose another.', divided: 'We’ll do better in the next district. We have to.' }[e];
    if (S.bond >= 1) s += ' And {name}? Thanks for not making me feel stupid about the air.';
    if (f('page') || f('invoice')) {
      if (f('page')) s += ' ...Eudora’s page asked who brought the lamp oil.';
      if (f('invoice')) s += f('page') ? ' And that invoice says someone ordered twelve jars of it, the day before the fire.' : ' ...That invoice under Eudora’s bench says someone ordered twelve jars of lamp oil, the day before the fire.';
      s += ' Whoever it was, the answer’s up in the Archive Quarter.';
      if (f('rebuild') === 'academy') s += ' At least this time the Academy came down the hill.';
    } else s += ' And somewhere up the hill, someone knows what really happened to the Academy.';
    return s;
  },
  teaser() { return 'End of Mission 1: The Wells. Next district: the Archive Quarter.'; },
  happened() {
    const L = []; const p = f('proposal'), r = f('rebuild');
    L.push(f('votePassed') ? 'The Vessari stayed. The Morning Gull is still at the quay.' : 'The Vessari were expelled. The Morning Gull sailed at dawn, and the sickness stayed.');
    if (!f('votePassed')) L.push('The Harbor Pump stayed open after the vote.');
    else L.push({ act: 'After the vote, the Harbor Pump was closed and the case counts were watched.', precaution: 'After the vote, the Harbor Pump was closed as a precaution while the search went on.', overclaim: 'After the vote, the Harbor Pump was closed. Clerk Amberly wrote down that you called it certain.', cautious: 'After the vote, Sabine\u2019s helpers asked every household to boil its water. The Harbor Pump stayed open.', overreach: 'After the vote, every pump was closed, and people crowded the one well left open.', wait: 'After the vote, nothing changed at the Harbor Pump.' }[p]);
    if (f('halePromised')) L.push(f('votePassed') ? 'Hale\u2019s prediction was never tested: the Vessari stayed.' : 'Hale kept his word. In the square, he said the sickness hadn\u2019t left with the Vessari.');
    const wk = f('pumpWeek');
    if (wk === 'harborClosed') L.push(p === 'overreach' && f('votePassed') ? 'A week later, the other pumps reopened, and only the Harbor Pump stayed closed, with someone posted beside it.' : 'A week later, the Harbor Pump was roped off until its water tests clean.');
    if (wk === 'allGuarded') L.push('A week later, every pump in Lowmarket was put under guard.');
    L.push({ repair: 'Gorran\u2019s crew fixed the drain and cleaned the cistern. Nobody has checked the Harbor water yet' + (G.pumpClosed() || f('pumpWeek') === 'harborClosed' ? ', so the pump stays roped off.' : ', and people are still drinking it.'), board: 'Sabine\u2019s Case Board stands by the fountain, open to anyone' + (f('promisedBoard') ? ', as you promised at the hearing.' : '.'), academy: 'The Academy\u2019s lecture room at the foot of the hill is open to anyone.' }[r]);
    if (f('promisedBoard') && r !== 'board') L.push(r === 'repair' ? 'You\u2019d promised daily case counts. Sabine chalks them on the fountain\u2019s rim, as best she can.' : 'You\u2019d promised daily case counts. They\u2019re read aloud at the lecture room instead, which fewer people hear.');
    L.push(!f('votePassed') || p === 'wait' ? 'Wren\u2019s papa is back on his feet. Wren\u2019s uncle, who drinks the same Harbor water, fell sick on Tuesday.'
      : p === 'cautious' ? 'Wren\u2019s papa is back on his feet. Wren\u2019s mother boils every drop now, and makes him drink it.'
      : 'Wren\u2019s papa is back on his feet, grumbling about the walk to Rope Street. Nobody else in their house has fallen sick.');
    L.push(f('fennCorrected') ? 'Fenn stopped telling the poison story, and told others what Tobin actually saw.' : f('traced') ? 'You found out what Tobin really saw, but Fenn never heard it from you.' : 'The poison story is still going around.');
    L.push(f('eudoraCorrected') ? 'Eudora\u2019s line about bad air now has your correction under it.' : 'Eudora\u2019s line about bad air is still uncorrected.');
    L.push(S.trust >= 7 ? 'People in Lowmarket stop you in the street to ask what you think.' : S.trust >= 4 ? 'Lowmarket is still making up its mind about you.' : 'Lowmarket doesn\u2019t trust you yet.');
    L.push(f('page') && f('invoice') ? 'Eudora\u2019s page asks who brought the lamp oil, and an invoice says someone ordered twelve jars the day before the fire.' : f('page') || f('invoice') ? 'You found one thread of the Academy fire. There\u2019s another somewhere near the ruins.' : 'The Academy fire is still a mystery. Something near the ruins is waiting to be found.');
    return L;
  },
  finish() { if (D) D.ck = null; S.done = true; S.ending = MIS() >= 2 ? MOD().ending() : G.ending(); save(); },
  openSyllogism() { pendingAfter = openSyllogism; },
  openLedger() { pendingAfter = () => openLedger(); },
  enterStation() {
    S.map = 'station'; S.x = 7 * T + 16; S.y = 8 * T + 26; S.dir = 'u'; path = null; occDirty = true; trail.length = 0;
    fade(); SFX.door(); save();
    if (!f('enteredStation')) { G.set('enteredStation'); setTimeout(() => startDialog('station.enter'), 350); }
  },
  leaveStation() {
    S.map = 'district'; S.x = 33 * T + 16; S.y = 23 * T + 26; S.dir = 'd'; path = null; occDirty = true; trail.length = 0; fade(); save();
  },
};
const ev = () => G.evidence();

NODES['dock.idle'] = { sp: 'narr', t: 'The dockhand shrugs. "Gorran does the talking."', end: true };

/* ---------------- screen-reader announcements ----------------
   One polite live region (#sr). Lines are announced whole when they appear, never while typing, and
   batched so a burst of changes is read once. Only what is already on screen is announced: no hidden
   entities, no answer tiers, nothing from Looking back until the player opens it. */
let srQ = [], srT = 0;
function announce(t) {
  if (!t) return; srQ.push(String(t)); clearTimeout(srT);
  srT = setTimeout(() => { const el = $('#sr'); if (!el) return; const line = srQ.join(' '); srQ = []; { const sl = window.__LR_sr = window.__LR_sr || []; sl.push(line); if (sl.length > 300) sl.shift(); } el.textContent = ''; setTimeout(() => { el.textContent = line; }, 40); }, 150);
}

/* ---------------- toast & hud ---------------- */
let toastQ = [], toastBusy = false;
function toast(msg, kind) { toastQ.push([msg, kind]); if (!toastBusy) nextToast(); }
function nextToast() {
  const el = $('#toast'); const it = toastQ.shift();
  if (!it) { toastBusy = false; el.classList.remove('show'); return; }
  toastBusy = true; el.textContent = it[0]; el.className = 'show ' + (it[1] || ''); announce(it[0]);
  setTimeout(() => { el.classList.remove('show'); setTimeout(nextToast, 200); }, toastQ.length ? 1300 : 2100);
}
function updateHud() {
  if (!S) return;
  const lamps = $('#trustLamps'); let h = '';
  for (let i = 0; i < 10; i++) h += '<i class="' + (i < S.trust ? 'on' : '') + '"></i>';
  lamps.innerHTML = h; lamps.setAttribute('aria-label', 'Trust: ' + S.trust + ' of 10');
  const rt = $('#rtag'); if (rt) { rt.hidden = !S.replay; rt.textContent = S.replay ? 'Replay \u00b7 Mission ' + S.replay : ''; }
  const ht = $('#hintTag'); if (ht) { ht.hidden = !hintMark || S.hearing; ht.textContent = hintMark ? 'Oren pointed: ' + hintMark.name : ''; }
  { const hb = $('#hereBtn'); if (hb) hb.hidden = !!S.hearing; }
  { const tr = document.querySelector('#hud .trust'); if (tr) tr.hidden = !!S.academy; const mb = $('#mapBtn'); if (mb) mb.hidden = !S.academy; $('#journalBtn').textContent = S.academy ? 'Album' : 'Journal'; }
  const ph = dayPhase();
  $('#place').textContent = S.hearing ? (MIS() >= 2 ? MOD().court.label : 'The hearing, at dusk') : MAPS[S.map].name + (daylit() ? ' \u00b7 ' + PHASES[ph] : '');
  cv.setAttribute('aria-label', $('#place').textContent);
  const pu = $('#purse'); if (pu) { pu.hidden = !(MIS() >= 2 && MOD().purse); pu.textContent = (S.purse || 0) + (S.purse === 1 ? ' crown' : ' crowns'); }
  $('#journalBtn').classList.toggle('badge', !!S.reflNew);
  if (lastPhase == null || S.hearing || S.done) lastPhase = ph;
  else if (ph > lastPhase && !D && daylit()) { lastPhase = ph; toast((MIS() >= 2 ? MOD().phaseToasts : PHASE_TOAST)[ph]); }
}
let lastPhase = null;
const PHASES = ['afternoon', 'late afternoon', 'sunset'];
const PHASE_TOAST = ['', 'The shadows are getting longer. The hearing is at dusk.', 'The sun is sinking over the harbor. Lanterns are going up around the fountain.'];
function daylit() { return S && !S.hearing && (MIS() === 1 ? S.map === 'district' : !!(MOD().daylight && S.map === MOD().map)); }
function dayProgress() { if (!S) return 0; if (MIS() >= 2) return clamp(MOD().progress(), 0, 1); return clamp((S.clueOrder.length + (f('harborDone') ? 2 : 0) + (f('stationOpen') ? 1 : 0)) / 12, 0, 1); }
function dayPhase() { const p = dayProgress(); return p < 0.34 ? 0 : p < 0.67 ? 1 : 2; }

/* crowd reactions: a line of murmur and a ripple through the people on screen */
const REACT = {
  big: ['A cheer goes up.', 'Heads nod all through the crowd.', '\u201cThat\u2019s right!\u201d someone shouts.', 'People turn to their neighbors, nodding.'],
  up: ['A murmur of agreement.', 'A few people nod.', '\u201cFair,\u201d someone says.', 'The crowd leans in.'],
  down: ['Some grumbling.', 'A few people frown.', '\u201cAcademy talk,\u201d someone mutters.', 'Arms fold across the crowd.'],
  bad: ['Boos from the back.', '\u201cEasy for the Academy to say!\u201d', 'People turn away, shaking their heads.', 'Someone laughs, and not kindly.'],
};
let cheer = { t: -9, d: 0 };
function crowdReact(d) {
  if (!d || !S.scene) return;
  const pool = d >= 10 ? REACT.big : d > 0 ? REACT.up : d <= -8 ? REACT.bad : REACT.down;
  const el = $('#meterReact'); el.textContent = pool[Math.floor(Math.random() * pool.length)];
  const v = S.scene === 'harbor' ? S.hcrowd : S.crowd; announce(el.textContent + ' ' + meterLabel() + ': ' + Math.round(v) + '.');
  el.className = d > 0 ? 'up' : 'down'; void el.offsetWidth; el.classList.add('pop');
  cheer = { t: nowT, d }; SFX.murmur(d > 0);
}
function meterLabel() { return S.scene === 'harbor' ? 'Dockhands with you' : S.scene === 'court' ? (MIS() >= 2 && MOD().court.meter) || 'The gallery with you' : 'The square with you'; }
function updateMeter(show, d) {
  const m = $('#meter');
  if (!show || !S.scene) { m.classList.remove('show'); return; }
  const v = S.scene === 'harbor' ? S.hcrowd : S.crowd;
  m.classList.add('show');
  $('#meterLabel').textContent = meterLabel();
  $('#meterFill').style.width = v + '%';
  $('#meterVal').textContent = Math.round(v);
  if (d) { const dd = $('#meterDelta'); dd.textContent = (d > 0 ? '+' : '') + d; dd.className = d > 0 ? 'up' : 'down'; void dd.offsetWidth; dd.classList.add('pop'); }
}

/* ---------------- dialogue ---------------- */
let D = null; // { id, node, typing, full, lantern, onEnd }
let pendingAfter = null;
let typeTimer = 0;
/* the speaker's face beside their name (v0.6.6): drawn with the same cartoon figure, framed on the head */
function lookFor(sp) {
  if (sp === 'narr' || sp === 'note') return null;
  if (LOOKS[sp]) return LOOKS[sp];
  const e = allEnts().find((x) => x.id === sp && x.kind === 'npc'); return e ? (e.lookObj || LOOKS[e.look] || null) : null;
}
function drawFace(sp) {
  const c = $('#dlgFace'); if (!c) return;
  const lk = lookFor(sp); c.hidden = !lk; if (!lk) return;
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
  const k = c.width / (lk.hat ? 37 : 33);  // the head and shoulders; a little wider with a hat so it is not cut off
  g.setTransform(k, 0, 0, k, c.width / 2, c.height / 2 + (lk.hat ? 28 : 24) * k);
  personDraw(g, 0, 0, Object.assign({}, lk, { kid: false }), 'd', { key: 'f', step: 0, bob: 0, blink: false }, 1);
}
function speakerName(sp) { const s = SPEAKERS[sp] || SPEAKERS.narr; return s.n.replace('{name}', () => S.name); }
function fillName(t) { return String(t).replace(/\{name\}/g, () => S.name); }
function startDialog(id, onEnd) {
  if (!NODES[id]) { console.warn('missing node', id); return; }
  if (id === 'oren.hint' && S && S.tm) S.tm.hints++;
  stopMove(); nearSaid = null;   // v0.8.10: say what is in reach again after the conversation
  D = { onEnd: onEnd || null };
  document.body.classList.add('talking');
  $('#dlg').classList.add('open');
  showNode(id);
}
function resolve(v) { return typeof v === 'function' ? v() : v; }
function showNode(id) {
  if (id == null) return endDialog();
  const n = NODES[id];
  if (!n) { console.warn('missing node', id); return endDialog(); }
  if (!D.ck || n.ckpt) { const live = Object.assign({}, S); delete live.resume; D.ck = { node: id, json: JSON.stringify(live) }; }
  D.id = id; D.node = n; D.lantern = false; D.locked = false; { const lg = (window.__LR_log = window.__LR_log || []); lg.push(id); if (lg.length > 300) lg.shift(); }
  const text = fillName(resolve(n.t));
  if (n.fx) n.fx();
  // A long line is shown in pages so it fits a phone screen. Only plain lines: a line with choices or a lantern
  // reading stays whole, so what the choices answer and what the lantern marks are always on screen together.
  D.pages = (!n.ch && !n.lantern) ? pagesOf(text) : [text]; D.page = 0;
  D.full = D.pages[0];
  const sp = resolve(n.sp) || 'narr';
  const nameEl = $('#dlgName');
  nameEl.textContent = speakerName(sp); nameEl.style.color = (SPEAKERS[sp] || SPEAKERS.narr).c;
  nameEl.style.display = sp === 'narr' ? 'none' : '';
  drawFace(sp);
  $('#dlgText').className = 'dlg-text ' + (sp === 'narr' ? 'narr' : sp === 'note' ? 'note' : '');
  $('#dlgChoices').innerHTML = ''; $('#dlgNote').innerHTML = ''; $('#dlgNote').hidden = true;
  $('#lanternBtnD').hidden = !n.lantern; $('#lanternBtnD').classList.remove('raised');
  $('#lanternBtnD').classList.toggle('glow', !!n.lantern);
  $('#dlgNext').hidden = true;
  updateMeter(!!n.crowd);
  announce((sp === 'narr' ? '' : speakerName(sp) + ': ') + text.replace(/\s+/g, ' '));
  if (id === 'oren.hint') setHintMark(HINT.at);
  typeText(D.full);
}
/* split at sentence ends into pages of about PAGE_WORDS words; a line that is short enough is one page */
const PAGE_WORDS = 45;
function pagesOf(text) {
  const words = (t) => t.trim().split(/\s+/).filter(Boolean).length;
  if (words(text) <= PAGE_WORDS + 15 || /\n/.test(text)) return [text];
  const parts = text.match(/[^.!?\u2026]+(?:[.!?\u2026]+["'\u201d\u2019)]*\s*|$)/g) || [text];
  const pages = []; let cur = '';
  for (const p of parts) {
    if (cur && words(cur) + words(p) > PAGE_WORDS) { pages.push(cur.trim()); cur = ''; }
    cur += p;
  }
  if (cur.trim()) pages.push(cur.trim());
  // never leave a short tail on its own page
  if (pages.length > 1 && words(pages[pages.length - 1]) < 12) pages.splice(-2, 2, pages[pages.length - 2] + ' ' + pages[pages.length - 1]);
  return pages.join(' ').replace(/\s+/g, ' ') === text.trim().replace(/\s+/g, ' ') ? pages : [text];
}
function typeText(text) {
  clearInterval(typeTimer);
  const el = $('#dlgText');
  if (SET.instant) { D.typing = false; el.innerHTML = renderText(text); afterTyped(); return; }
  D.typing = true; let i = 0; el.textContent = '';
  const step = () => {
    i = Math.min(text.length, i + 2); el.textContent = text.slice(0, i);
    if (i % 8 === 0) SFX.blip();
    if (i >= text.length) { clearInterval(typeTimer); D.typing = false; el.innerHTML = renderText(text); afterTyped(); }
  };
  typeTimer = setInterval(step, 22);
}
function finishTyping() { if (D && D.typing) { clearInterval(typeTimer); D.typing = false; $('#dlgText').innerHTML = renderText(D.full); afterTyped(); } }
/* v0.8.9: a lantern word is marked only as a whole word or phrase, never inside a longer word ("safe" in "unsafe").
   No lookbehind: Safari before 16.4 can't parse it. The character before the word is captured and put back. */
const LW_EDGE = 'A-Za-z0-9\u00C0-\u024F';
/* v0.8.10: words are marked on the raw text with two control characters, then the text is escaped and the marks put in,
   so a word can never match inside an escaped character or inside a mark tag. */
function renderText(text) {
  let raw = String(text);
  if (D && D.lantern && D.node.lantern) {
    raw = raw.replace(/[\u0001\u0002]/g, '');
    for (const w of D.node.lantern.words) {
      const re = new RegExp('(^|[^' + LW_EDGE + '])(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![' + LW_EDGE + '])', 'gi');
      raw = raw.replace(re, '$1\u0001$2\u0002');
    }
    return esc(raw).replace(/\u0001/g, '<mark class="lw">').replace(/\u0002/g, '</mark>');
  }
  return esc(raw);
}
function afterTyped() {
  const n = D.node;
  if (n.ch) renderChoices();
  else {
    const more = D.pages && D.page < D.pages.length - 1;
    $('#dlgNext').innerHTML = more ? 'More (' + (D.page + 1) + ' of ' + D.pages.length + ') &#9656;' : 'Continue &#9656;';
    $('#dlgNext').hidden = false; if (!modalOpen()) $('#dlgNext').focus({ preventScroll: true });
  }
}
/* the conversation's own control, for when a panel over it closes */
function focusDialog() {
  if (!D || D.typing || isTouch && D.node.ch) return;
  const b = $('#dlgNext').hidden ? $('#dlgChoices').querySelector('button:not([disabled])') : $('#dlgNext');
  if (b) b.focus({ preventScroll: true });
}
/* Choice order is shuffled once per game, so the sound answer isn't always first. Exits stay last. */
const LAST_IDS = new Set(['leave', 'no']);
function strHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function choiceList() {
  const n = D.node; const seed = S.seed != null ? S.seed : (S.started || 0);
  return n.ch.filter((c) => (!c.if || c.if()) && (!c.lan || D.lantern) && (!c.present || heldClues().length))
    .map((c) => [LAST_IDS.has(c.id) ? 1 : c.toy ? -1 : 0, strHash(seed + ':' + D.id + ':' + c.id), c])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
}
function heldClues() { return MCLUES().filter((id) => has(id)); }
function renderChoices() {
  const box = $('#dlgChoices'); box.innerHTML = '';
  if (D) D.view = (D.view || 0) + 1;
  if (D.locked) return;
  for (const c of choiceList()) {
    const b = document.createElement('button');
    b.className = 'choice'; b.dataset.cid = c.id;
    if (c.present) {
      b.classList.add('present');
      b.innerHTML = '<span class="evi" aria-hidden="true"></span><span class="ct">Show what you found\u2026</span>';
      b.onclick = () => openPresent();
    } else if (c.toy) {
      // v0.8.7: test the argument with an Academy toy; the first call picks one of this node's own choices
      b.classList.add('present', 'toy');
      b.innerHTML = '<span class="evi" aria-hidden="true"></span><span class="ct">' + esc(c.toy.label) + '</span>';
      b.onclick = () => openStoryToy(c);
    } else {
      b.innerHTML = (c.tag ? '<span class="tag">' + esc(c.tag) + '</span>' : '') + '<span class="ct">' + esc(fillName(resolve(c.t))) + '</span>';
      b.onclick = () => pick(c);
    }
    if (c.lan) b.classList.add('lan');
    // one view, one activation: a button from an earlier view (even of the same node, like a hub) or a repeated delivery does nothing
    { const inner = b.onclick, nid = D.id, view = D.view; b.onclick = (ev) => { if (!D || D.id !== nid || D.view !== view || !b.isConnected || b.dataset.used) return; if (!c.present && !c.toy) b.dataset.used = '1'; inner(ev); }; }
    box.appendChild(b);
  }
  const first = box.querySelector('button:not([disabled])'); if (first && !isTouch && !modalOpen()) first.focus({ preventScroll: true });
}
function pick(c) {
  const id = D.id;
  S.picked[id + '#' + c.id] = true;
  if (c.fx) c.fx();
  const go = () => showNode(resolve(c.go));
  const why = resolve(c.why);
  if (why) {
    S.stats[why.tone] = (S.stats[why.tone] || 0) + 1;
    logReflection(id, fillName(resolve(c.t)), why);
    if (D.node.key) { if (why.tone === 'good') SFX.good(); else if (why.tone === 'bad') SFX.bad(); D.locked = true; $('#lanternBtnD').hidden = true; showWhy(why, go); } // answered once
    else go();
  } else go();
  saveSoon();
}

function openStoryToy(c0) {
  const nid = D.id, T0 = c0.toy;
  openCistern(null, { id: 'story', steps: [T0.step] }, 0, null, { title: T0.title, who: T0.who,
    done: (first) => { if (!D || D.id !== nid) return; const k = first || 'leaky', c = D.node.ch.find((x) => x.id === T0.map[k]); if (c) { S.picked[nid + '#' + c0.id] = true; pick(T0.react ? Object.assign({}, c, { go: T0.react[k] }) : c); } },
    cancel: () => { if (D && D.id === nid) renderChoices(); } });
}
/* Show your evidence: pick the clue that answers what was just claimed */
function openPresent() {
  const P = PRESENT[D.id]; if (!P) return;
  const box = $('#dlgChoices'); const tried = (S.tried && S.tried[D.id]) || [];
  box.innerHTML = '<div class="pick"><div class="pickh">What answers this?</div><p class="claim">' + esc(fillName(P.claim)) + '</p></div>';
  for (const id of heldClues()) {
    const b = document.createElement('button'); b.className = 'choice clue'; b.dataset.cid = 'clue:' + id;
    b.innerHTML = '<b>' + esc(CLUES[id].name) + '</b><span class="cs">' + esc(CLUES[id].short) + '</span>';
    if (tried.includes(id)) { b.disabled = true; b.classList.add('tried'); }
    b.onclick = () => presentClue(id); box.appendChild(b);
  }
  const back = document.createElement('button'); back.className = 'choice cont'; back.dataset.cid = 'back'; back.textContent = 'Not yet';
  back.onclick = () => renderChoices(); box.appendChild(back);
  const first = box.querySelector('button:not([disabled])'); if (first && !isTouch) first.focus({ preventScroll: true });
}
function presentClue(id) {
  if (D.locked) return;
  const nodeId = D.id; const P = PRESENT[nodeId]; const ok0 = P.ok[id]; const ok = ok0 && ok0.alt && ok0.alt.when() ? ok0.alt : ok0; const name = CLUES[id].name;
  S.picked[nodeId + '#show'] = true;
  if (ok) {
    D.locked = true; if (S.tm) S.tm.shown = (S.tm.shown || 0) + 1;
    if (ok.fx) ok.fx();
    const why = resolve(ok.why);
    if (why) { S.stats[why.tone] = (S.stats[why.tone] || 0) + 1; logReflection(nodeId, 'You showed: ' + name, why); }
    $('#dlgChoices').innerHTML = ''; if (ok.tier === 'strong') { slam(name); SFX.present(); } else SFX.blip(); announce('You showed: ' + name + '.'); saveSoon();
    setTimeout(() => { if (D && D.id === nodeId) showNode(resolve(ok.go)); }, ok.tier !== 'strong' || SET.reduced || SET.instant ? 120 : 700);
    return;
  }
  if (S.tm) S.tm.missed = (S.tm.missed || 0) + 1;
  S.tried = S.tried || {}; (S.tried[nodeId] = S.tried[nodeId] || []).push(id);
  const m = (P.miss && P.miss[id]) || {};
  const t = m.t || 'That\u2019s real evidence, but it doesn\u2019t answer the claim in front of you. ' + P.claim;
  S.stats.bad = (S.stats.bad || 0) + 1; logReflection(nodeId, 'You showed: ' + name, { tone: 'bad', t });
  G.crowd(m.crowd != null ? m.crowd : -4); SFX.bad();
  const r = P.retort; const sp = r.sp;
  const nameEl = $('#dlgName'); nameEl.textContent = speakerName(sp); nameEl.style.color = (SPEAKERS[sp] || SPEAKERS.narr).c; nameEl.style.display = '';
  $('#dlgText').className = 'dlg-text'; $('#dlgChoices').innerHTML = '';
  D.lantern = false; $('#lanternBtnD').hidden = !D.node.lantern; $('#lanternBtnD').classList.remove('raised'); $('#dlgNote').hidden = true;
  D.full = fillName(r.t); announce('You showed: ' + name + '. ' + speakerName(sp) + ': ' + D.full); typeText(D.full); saveSoon();
}
function slam(name) {
  const el = $('#slam'); $('#slamName').textContent = name;
  el.className = ''; void el.offsetWidth; el.className = 'on';
  if (!SET.reduced) { const d = $('#dlg .dlg-in'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); }
  setTimeout(() => { el.className = ''; }, 1100);
}
const PLACES = [['ledger', 'Sabine\u2019s ledger'], ['intro', 'Setting out'], ['fenn', 'Tracing the rumor'], ['ludo', 'Tracing the rumor'], ['tobin', 'Tracing the rumor'], ['sabine', 'Sabine\u2019s ledger'],
  ['oren.miasma', 'The bad-air idea'], ['oren.rev', 'The bad-air idea'], ['hollis', 'Who isn\u2019t sick'], ['dell', 'Who isn\u2019t sick'], ['wren', 'Wren'],
  ['harbor', 'At the harbor'], ['hear', 'The hearing'], ['rebuild', 'Rebuilding'], ['epi', 'One week later']];
function placeOf(id) { const mm = id.match(/^(?:p\.)?m(\d+)\./); if (mm && MODS[mm[1]]) return MODS[mm[1]].placeOf(id.replace(/^p\./, '')); for (const [k, v] of PLACES) if (id.startsWith(k)) return v; return 'Lowmarket'; }
function logReflection(id, said, why) {
  S.refl = S.refl || [];
  S.refl.push({ p: placeOf(id), c: said, tone: why.tone, t: why.t });
  S.reflNew = true; updateHud();
}
const TONE_HEAD = { good: 'Held up', ok: 'Worth a second look', bad: 'Fell short', trade: 'The trade-off' };
function showWhy(why, go) {
  const box = $('#dlgChoices');
  const head = { good: 'Why that worked', ok: 'Worth noticing', bad: 'Why that fell short', trade: 'The trade-off' }[why.tone] || 'Worth noticing';
  box.innerHTML = '<div class="why ' + why.tone + '"><div class="whyh">' + head + '</div><div class="whyt">' + esc(fillName(why.t)) + '</div></div>'; announce(head + '. ' + fillName(why.t));
  const b = document.createElement('button'); b.className = 'choice cont'; b.dataset.cid = '_cont'; b.textContent = 'Continue';
  b.onclick = go; box.appendChild(b); if (!isTouch) b.focus({ preventScroll: true });
}
function advance() {
  if (!D) return;
  if (D.typing) return finishTyping();
  const n = D.node;
  if (n.ch) return;
  if (D.pages && D.page < D.pages.length - 1) { D.page++; D.full = D.pages[D.page]; $('#dlgNext').hidden = true; return typeText(D.full); }
  if (n.end || !n.next) return endDialog();
  showNode(resolve(n.next));
}
function toggleDialogLantern() {
  if (!D || !D.node.lantern || D.typing || D.locked) return;
  D.lantern = !D.lantern; SFX.lantern();
  if (D.lantern && !S.flags.lanternTalk) S.flags.lanternTalk = true;
  $('#lanternBtnD').classList.toggle('raised', D.lantern);
  $('#dlgText').innerHTML = renderText(D.full);
  const nb = $('#dlgNote');
  if (D.lantern) { nb.hidden = false; nb.innerHTML = '<b>Lantern:</b> ' + esc(D.node.lantern.note); announce('Lantern: ' + D.node.lantern.note); } else { nb.hidden = true; }
  if (D.node.ch) renderChoices();
}
function dropDialog() {
  clearInterval(typeTimer); D = null; pendingAfter = null;
  $('#dlg').classList.remove('open'); document.body.classList.remove('talking'); updateMeter(false);
}
function endDialog() {
  clearInterval(typeTimer);
  const cb = D && D.onEnd; D = null;
  $('#dlg').classList.remove('open'); document.body.classList.remove('talking');
  updateMeter(false); updateHud(); save();
  if (S.done) { setTimeout(showEnd, 300); return; }
  if (cb) cb();
  if (pendingAfter) { const p = pendingAfter; pendingAfter = null; p(); return; }
  checkTriggers();
}
function checkTriggers() {
  if (D || modalOpen() || screen !== 'world' || !S) return;
  if (MIS() >= 2) { const n = MOD().trigger(); if (n) setTimeout(() => { if (!D && !modalOpen() && screen === 'world') startDialog(n); }, 250); return; }
  const b = f('belief');
  if (['accepted', 'tentative', 'dismissed'].includes(b) && !f('revDone') && has('water') && (has('fishmarket') || has('brewery'))) {
    setTimeout(() => { if (!D && !modalOpen() && screen === 'world') startDialog('oren.rev.' + b); }, 250);
  }
}

/* ---------------- modals ---------------- */
function modalOpen() { return $('#modal').classList.contains('open'); }
/* v0.8.8: screen readers (VoiceOver on iPhone included) are moved into every panel, kept there, and returned where they were */
let modalLastFocus = null;
function modalHideBackground(on) {
  document.querySelectorAll('#app > *').forEach((el) => {
    if (el.id === 'modal' || el.id === 'sr' || el.id === 'toast') return;
    if (on && !el.hasAttribute('inert')) { el.setAttribute('inert', ''); el.dataset.mi = '1'; }
    if (!on && el.dataset.mi) { el.removeAttribute('inert'); delete el.dataset.mi; }
    if (on) { if (!el.hasAttribute('aria-hidden')) { el.setAttribute('aria-hidden', 'true'); el.dataset.mh = '1'; } }
    else if (el.dataset.mh) { el.removeAttribute('aria-hidden'); delete el.dataset.mh; }
  });
}
function openModal(html, cls) {
  stopMove();
  const m = $('#modal');
  if (!m.classList.contains('open')) { modalLastFocus = document.activeElement; modalHideBackground(true); }
  m.className = 'open ' + (cls || '');
  $('#modalBody').innerHTML = html; m.scrollTop = 0; $('#modalBody').scrollTop = 0; $('.mpanel').scrollTop = 0;
  modalNameAndFocus();
}
function modalNameAndFocus() {
  const m = $('#modal'), h2 = $('#modalBody h2'); m.setAttribute('aria-label', h2 ? h2.textContent : 'Panel');
  const target = h2 || $('#modalClose'); if (h2) h2.setAttribute('tabindex', '-1');
  try { target.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
}
/* v0.8.10: swap an open panel's contents in place (a lock or door solved). The dialog's name follows the new heading,
   and focus moves to it, because the button that was pressed is gone. */
function modalSwap(html) {
  $('#modalBody').innerHTML = html; $('#modal').scrollTop = 0; $('#modalBody').scrollTop = 0; $('.mpanel').scrollTop = 0;
  modalNameAndFocus();
}
function closeModal() {
  $('#modal').className = ''; $('#modalBody').innerHTML = ''; if (modalOnClose) { const c = modalOnClose; modalOnClose = null; c(); }
  nearSaid = null;   // v0.8.10: say what is in reach again after a panel
  if (!modalOpen()) {
    modalHideBackground(false);
    const back = modalLastFocus; modalLastFocus = null;
    if (back && back !== document.body && document.contains(back) && back.getClientRects().length) { try { back.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    focusDialog();
  }
  checkTriggers();
}
/* Tab and Shift+Tab wrap inside an open panel */
function modalTrapTab(e) {
  if (e.key !== 'Tab' || !modalOpen()) return;
  const all = Array.prototype.filter.call($('#modal').querySelectorAll('button, summary, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
    (el) => !el.disabled && el.getClientRects().length);
  if (!all.length) return;
  const first = all[0], last = all[all.length - 1], at = document.activeElement;
  // A heading may follow the sole enabled button in DOM order.
  if (first === last) { e.preventDefault(); first.focus(); return; }
  if (e.shiftKey && (at === first || !$('#modal').contains(at))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (at === last || !$('#modal').contains(at))) { e.preventDefault(); first.focus(); }
}
let modalOnClose = null;

/* journal */
let jTab = 'evidence';
const JOURNAL_PAGE_SIZE = 12;
// Bound DOM work without discarding any imported notes or history. A note's
// examples are paged too; limiting only the number of note cards is insufficient.
function journalWindow(total, requested) {
  const pages = Math.max(1, Math.ceil(total / JOURNAL_PAGE_SIZE));
  const page = clamp(Number.isSafeInteger(requested) ? requested : 0, 0, pages - 1);
  return { page, pages, start: page * JOURNAL_PAGE_SIZE, end: Math.min(total, (page + 1) * JOURNAL_PAGE_SIZE) };
}
function journalPager(w) {
  if (w.pages < 2) return '';
  return '<nav aria-label="Journal pages"><button class="btn ghost" data-jpage="' + (w.page - 1) + '"' + (w.page === 0 ? ' disabled' : '') + '>Previous page</button> <span>Page ' + (w.page + 1) + ' of ' + w.pages + '</span> <button class="btn ghost" data-jpage="' + (w.page + 1) + '"' + (w.page + 1 === w.pages ? ' disabled' : '') + '>Next page</button></nav>';
}
function openJournal(tab, page = 0) {
  if (tab) jTab = tab;
  if (S && S.tm) S.tm.tabs[jTab] = (S.tm.tabs[jTab] || 0) + 1;
  const tabs = [['evidence', 'Evidence'], ['notes', 'Field notes'], ['back', 'Looking back'], ['eudora', 'Eudora’s pages'], ['tasks', 'Tasks']];
  if (jTab === 'back') { S.reflNew = false; updateHud(); }
  let h = '<h2>Journal</h2><div class="tabs">' + tabs.map(([k, l]) => '<button class="tab' + (k === jTab ? ' on' : '') + '" data-tab="' + k + '">' + l + '</button>').join('') + '</div><div class="tabbody">';
  if (jTab === 'evidence') {
    h += '<p class="sub">What each piece bears on. What it adds up to is your call.</p>';
    if (f('ledgerLent')) h += '<button class="btn ledgerbtn" id="openLedgerBtn">Open Sabine\u2019s ledger</button>';
    if (!S.clueOrder.length) h += '<p class="empty">No evidence yet. Talk to people; look closely.</p>';
    for (const id of MCLUES()) {
      if (!S.clues[id]) continue; const c = CLUES[id];
      h += '<div class="card"><h3>' + esc(c.name) + '</h3><p>' + esc(c.text) + '</p><ul class="bears">' + c.bears.map(([a, b]) => '<li><b>' + esc(a) + ':</b> ' + esc(b) + '</li>').join('') + '</ul></div>';
    }
  } else if (jTab === 'notes') {
    h += '<p class="sub">You learn a move by doing it. Its name comes after.</p>';
    if (!S.noteOrder.length) h += '<p class="empty">Nothing yet.</p>';
    const home = (id) => (S.noteMis && S.noteMis[id]) || NOTE_HOME[id] || 1;
    const groups = [];
    let count = 0;
    for (let n = 1; n <= 8; n++) for (const id of NOTE_ORDER.filter(k => S.notes[k] && home(k) === n)) {
      const size = Math.max(1, S.notes[id].length);
      groups.push({ id, n, start: count, end: count + size }); count += size;
    }
    const w = journalWindow(count, page);
    for (const g of groups) {
      const lo = Math.max(w.start, g.start), hi = Math.min(w.end, g.end);
      if (lo >= hi) continue;
      const nt = NOTES[g.id];
      h += '<h3 class="rplace">' + esc(misLabel(g.n)) + '</h3><div class="card"><div class="kind ' + nt.kind.toLowerCase() + '">' + nt.kind + '</div><h3>' + esc(nt.title) + '</h3>' + (nt.latin ? '<p class="latin">' + esc(nt.latin) + '</p>' : '') + '<p>' + esc(nt.body) + '</p>';
      if (S.notes[g.id].length) h += '<div class="ex"><b>Where you used it:</b>' + S.notes[g.id].slice(lo - g.start, hi - g.start).map(e => '<p>' + esc(fillName(e)) + '</p>').join('') + '</div>';
      h += '</div>';
    }
    h += journalPager(w);
  } else if (jTab === 'back') {
    h += '<p class="sub">Your choices, and what to notice about them. Nothing here is a score.</p>';
    const R = S.refl || [];
    if (!R.length) h += '<p class="empty">Nothing yet.</p>';
    const w = journalWindow(R.length, page);
    let last = null;
    for (let i = R.length - 1 - w.start; i >= R.length - w.end; i--) {
      const r = R[i];
      if (r.p !== last) { h += '<h3 class="rplace">' + esc(r.p) + '</h3>'; last = r.p; }
      h += '<div class="card refl ' + r.tone + '"><p class="said">\u201c' + esc(r.c) + '\u201d</p><p class="rh">' + TONE_HEAD[r.tone] + '</p><p>' + esc(fillName(r.t)) + '</p></div>';
    }
    h += journalPager(w);
  } else if (jTab === 'eudora') {
    h += '<p class="sub">Your teacher’s unfinished notebook.</p>';
    for (const p of EUDORA) {
      h += '<div class="page"><p class="' + (p.crossed ? 'crossed' : '') + '">' + esc(p.t) + '</p>' + (p.under ? '<p class="under">' + esc(p.under) + '</p>' : '');
      if (p.id === 'smell' && (f('eudoraCorrected') || m1('eudoraCorrected'))) h += '<p class="yours">Your note: Foul air can come from the same filth that spreads disease. But here, most of the sick drank Harbor water, and the people breathing the stink stayed well.</p>';
      h += '</div>';
    }
    if (f('page') || m1('page')) h += '<div class="page found"><p class="lbl">Found in the burned archive alcove</p><p>They say Ione the archivist set the fire because she was in the Archive that night. Being there shows she had the chance, not that she did it. Others were there too, some of them masters. Before anyone is condemned: who brought the lamp oil?</p></div>';
    if (f('invoice') || m1('invoice')) h += '<div class="page found"><p class="lbl">Found under Eudora’s reading bench</p><p>A scorched invoice: "Twelve jars of lamp oil, delivered to the Archive, by order of—" The name is burned away. Dated the day before the fire.</p></div>';
    for (let n = 2; n <= MIS(); n++) if (MODS[n]) h += MODS[n].pages(n === MIS() ? f : (k) => mh(n, k)).map((x) => '<div class="page found"><p class="lbl">' + esc(x.lbl) + '</p><p>' + esc(fillName(x.t)) + '</p></div>').join('');
  } else {
    h += '<ul class="tasks">' + tasks().map(([d, t]) => '<li class="' + (d ? 'done' : '') + '">' + esc(t) + '</li>').join('') + '</ul>';
  }
  h += '</div>';
  openModal(h, 'journal');
  document.querySelectorAll('#modalBody .tab').forEach((b) => b.onclick = () => openJournal(b.dataset.tab));
  document.querySelectorAll('#modalBody [data-jpage]').forEach(b => b.onclick = () => openJournal(jTab, Number(b.dataset.jpage)));
  const lb = $('#openLedgerBtn'); if (lb) lb.onclick = () => openLedger();
}
function tasks() {
  if (MIS() >= 2) return MOD().tasks();
  const L = [];
  L.push([f('fennTalked'), 'Hear what people are saying at the fountain.']);
  L.push([f('metSabine'), 'Talk to Sabine the healer.']);
  if (f('trace1')) L.push([f('traced'), 'Trace Fenn’s poison story to whoever actually saw something.']);
  if (f('traced')) L.push([f('fennCorrected'), 'Tell Fenn what you found.']);
  if (f('metSabine')) L.push([has('water') && has('firstcase'), 'Find the pattern in Sabine’s ledger.']);
  if (f('askedNotSick')) L.push([has('brewery') && has('fishmarket'), 'Find out why some people near the harbor aren’t sick.']);
  L.push([f('harborDone'), 'See what’s happening at the Vessari ship.']);
  if (f('knowsStation') || f('stationOpen')) L.push([has('log') && has('seep'), 'Look inside the old waterworks.']);
  L.push([S.done, 'The hearing at the fountain (talk to Hale when you’re ready).']);
  if (f('doorOpen') || f('secretOpen')) L.push([f('page') && f('invoice'), 'Optional: the mystery of the Academy fire.']);
  return L;
}

/* settings */
function openSettings() {
  const sel = (v) => (SET.text === v ? ' on' : '');
  const h = '<h2>Settings</h2>' +
    '<div class="row"><span>Text size</span><span class="seg"><button data-t="s" class="' + sel('s') + '">S</button><button data-t="m" class="' + sel('m') + '">M</button><button data-t="l" class="' + sel('l') + '">L</button></span></div>' +
    '<label class="row"><span>Instant text</span><input type="checkbox" id="setInstant"' + (SET.instant ? ' checked' : '') + '></label>' +
    '<label class="row"><span>Reduced motion</span><input type="checkbox" id="setReduced"' + (SET.reduced ? ' checked' : '') + '></label>' +
    '<label class="row"><span>Left-handed controls</span><input type="checkbox" id="setLeft"' + (SET.left ? ' checked' : '') + '></label>' +
    '<label class="row"><span>Sound</span><input type="range" id="setSound" min="0" max="1" step="0.1" value="' + SET.sound + '"></label>' +
    '<label class="row"><span>Music</span><input type="range" id="setMusic" min="0" max="1" step="0.1" value="' + SET.music + '"></label>' +
    (S ? '<div class="row btns"><button id="toTitle" class="btn">Save and return to title</button>' + (S.replay ? '<button id="endReplay" class="btn">End this replay</button>' : '') + '</div>' : '') +
    (S && S.academy ? '<p class="sub small">You are in Lantern Academy. Its progress is saved separately from your story campaign, and is included in save backups.</p>' : '') +
    (S && S.replay ? '<p class="sub small">You are replaying Mission ' + S.replay + '. It is saved separately from your campaign.</p>' : '') +
    '<p class="sub small">Progress saves automatically on this device.</p><p class="sub small" id="saveStatus">' + esc(saveStatusText()) + '</p>' +
    '<h3>Save backup</h3><p class="sub small">Download your campaign, notebook, mission checkpoints, replay, Lantern Academy progress and settings before clearing browser data. Keep the file in Downloads or another safe folder. Restore is also available here from the title screen.</p><p class="sub small">On iPhone and iPad, Safari can erase progress if you don’t open the game for a week. Download a backup, or add the game to your Home Screen.</p>' +
    '<button id="downloadBackup" class="btn">Download save backup</button><label class="row"><span>Restore a downloaded backup</span><input id="backupFile" type="file" accept=".json,application/json"></label>';
  openModal(h, 'settings');
  document.querySelectorAll('#modalBody .seg button').forEach((b) => b.onclick = () => { SET.text = b.dataset.t; applySettings(); openSettings(); });
  $('#setInstant').onchange = (e) => { SET.instant = e.target.checked; markMotionChoice('instant'); applySettings(); };
  $('#setReduced').onchange = (e) => { SET.reduced = e.target.checked; markMotionChoice('reduced'); applySettings(); };
  $('#setLeft').onchange = (e) => { SET.left = e.target.checked; applySettings(); };
  $('#setSound').oninput = (e) => { SET.sound = +e.target.value; applySettings(); };
  $('#setMusic').oninput = (e) => { SET.music = +e.target.value; applySettings(); ac(); musicTick(); };
  const db = $('#downloadBackup'); if (db) db.onclick = downloadBackup;
  const bf = $('#backupFile'); if (bf) bf.onchange = (e) => chooseBackup(e.target.files[0]);
  const tt = $('#toTitle'); if (tt) tt.onclick = guard(() => {
    if (!save(true)) return;
    clearTimeout(saveTimer); S = null; dropDialog(); modalOnClose = null; closeModal(); showTitle();
  });
  const er = $('#endReplay'); if (er) er.onclick = guard(() => {


    if (!mayEndReplay()) return;
    if (!lsDel(RKEY)) { toast('Could not remove the replay save. You can keep playing or try again.', 'bad'); return; }
    dropDialog(); modalOnClose = null; closeModal(); S = null; showTitle();
  });
}

/* valve puzzle */
function openValves() {
  const st = { N: false, E: false, W: false, fails: 0 };
  const render = (msg, cls) => {
    const h = '<h2>The waterworks lock</h2><p class="sub">Set the valves so every rule on the brass plate is true, then pull the lever.</p>' +
      '<ol class="rules">' + VALVE_PUZZLE.rules.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ol>' +
      '<div class="valves">' + ['N', 'W', 'E'].map((k) => '<button class="valve' + (st[k] ? ' open' : '') + '" data-v="' + k + '"><span class="wheel"></span><b>' + { N: 'North', E: 'East', W: 'West' }[k] + '</b><i>' + (st[k] ? 'Open' : 'Shut') + '</i></button>').join('') + '</div>' +
      '<button class="btn primary" id="lever">Pull the lever</button>' +
      (msg ? '<p class="pmsg ' + (cls || '') + '">' + esc(msg) + '</p>' : '') +
      (st.fails >= 2 ? '<p class="hint">' + esc(VALVE_PUZZLE.hint) + '</p>' : '');
    openModal(h, 'puzzle');
    document.querySelectorAll('#modalBody .valve').forEach((b) => b.onclick = () => { st[b.dataset.v] = !st[b.dataset.v]; SFX.blip(); render(); });
    $('#lever').onclick = () => {
      const r = VALVE_PUZZLE.check(st);
      if (r) { st.fails++; SFX.wrong(); render(r.t, 'bad'); return; }
      SFX.door(); G.set('stationOpen');
      G.note('onlyif', 'The waterworks lock: "West only if North" meant West could never be open without North. North and West open, East shut.');
      modalOnClose = () => { G.enterStation(); };
      modalSwap('<h2>The lock turns</h2><p>North and West open, East shut. Every rule holds. Somewhere inside, a bolt slides back.</p><p class="sub">"West only if North" runs one way: West needs North. North doesn’t need West.</p><button class="btn primary" id="goIn">Go inside</button>');
      $('#goIn').onclick = closeModal;
    };
  };
  render();
}

/* Sabine's ledger */
let ledgerSort = null; let ledgerMsg = null;
function ledgerSolved(k) { return !!(S.ledger && S.ledger[k]) || (k === 'water' && has('water')) || (k === 'day' && has('firstcase')); }
function ledgerGroups(k) {
  const L = LEDGER; const R = L.rows.map((r, i) => ({ i, street: r[0], water: r[1], day: r[2], note: r[3] }));
  if (k === 'street') return L.streets.map((st) => ({ label: st, sub: L.harborStreets.includes(st) ? 'by the harbor' : '', items: R.filter((r) => r.street === st), cls: () => (L.harborStreets.includes(st) ? 'near' : 'far') }));
  if (k === 'water') return ['harbor', 'fountain', 'rope', 'unknown'].map((w) => { const n = R.filter((r) => r.water === w).length; return { label: L.waters[w], sub: n + ' sick of ' + L.doors[w] + ' households', items: R.filter((r) => r.water === w), cls: () => 'w-' + w }; });
  if (k === 'day') {
    const days = [...new Set(R.map((r) => r.day))].sort((a, b) => b - a); const out = [];
    for (const d of days) {
      if (d < L.shipDay && !out.some((g) => g.ship)) out.push({ ship: true, label: 'The Vessari ship docks', sub: L.shipDay + ' days ago', items: [] });
      out.push({ label: d + ' days ago', items: R.filter((r) => r.day === d), cls: () => (d > L.shipDay ? 'before' : 'after') });
    }
    return out;
  }
  const order = R.slice().sort((a, b) => strHash('L' + a.i) - strHash('L' + b.i));
  return [{ label: 'Not sorted yet', items: order, cls: () => 'plain' }];
}
function ledgerLine(i) { const r = LEDGER.rows[i]; return r[0] + '. ' + LEDGER.waters[r[1]] + '. Fell sick ' + r[2] + ' days ago.' + (r[3] ? ' ' + r[3] : ''); }
function ledgerChart() {
  return ledgerGroups(ledgerSort).map((g) => g.ship
    ? '<div class="lrow lship"><div class="llab">' + esc(g.label) + '<small>' + esc(g.sub) + '</small></div><div class="ltoks"></div></div>'
    : '<div class="lrow"><div class="llab">' + esc(g.label) + (g.sub ? '<small>' + esc(g.sub) + '</small>' : '') + '</div><div class="ltoks">' +
      (g.items.length ? g.items.map((r) => '<button class="tok ' + g.cls() + (r.note ? ' named' : '') + '" data-i="' + r.i + '" aria-label="' + esc(ledgerLine(r.i)) + '"></button>').join('') : '<span class="lnone">none sick</span>') + '</div></div>').join('');
}
function ledgerQuestion() {
  if (!ledgerSort) return '<p class="sub">Choose how to sort the ledger.</p>';
  const Q = LEDGER.questions[ledgerSort]; const okOpt = Q.opts.find((o) => o.ok);
  if (D && !ledgerSolved(ledgerSort)) return '<p class="sub">You can look, but working out what it means will have to wait for a quiet moment, away from this conversation.</p>';
  if (ledgerSolved(ledgerSort)) return '<div class="lsolved"><b>In your notebook:</b> ' + esc(okOpt.t) + (ledgerMsg && ledgerMsg.ok ? '<p>' + esc(ledgerMsg.t) + '</p>' : '') + '</div>' + (ledgerSort === 'water' ? '<p class="lmargin">' + esc(LEDGER.margin) + '</p>' : '');
  return '<p class="lask">' + esc(Q.ask) + '</p><div class="opts">' + Q.opts.map((o) => '<button class="choice lopt" data-o="' + o.id + '"' + ((ledgerTried[ledgerSort] || []).includes(o.id) ? ' disabled' : '') + '><span class="ct">' + esc(o.t) + '</span></button>').join('') + '</div>' +
    (ledgerMsg && !ledgerMsg.ok ? '<p class="pmsg bad">' + esc(ledgerMsg.t) + '</p>' : '');
}
let ledgerTried = {};
function ledgerAnswer(o) {
  const k = ledgerSort; ledgerMsg = { id: o.id, ok: !!o.ok, t: o.why };
  const tr = ledgerTried[k] = ledgerTried[k] || [];
  if (tr.includes(o.id)) return; tr.push(o.id);
  logReflection('ledger', o.t, { tone: o.ok ? 'good' : 'bad', t: o.why });
  S.stats[o.ok ? 'good' : 'bad'] = (S.stats[o.ok ? 'good' : 'bad'] || 0) + 1;
  if (!o.ok) { SFX.wrong(); if (S.tm) S.tm.ledgerMiss = (S.tm.ledgerMiss || 0) + 1; ledgerDraw(false); return; }
  S.ledger = S.ledger || {}; S.ledger[k] = true; tmProgress();
  if (k === 'street') { SFX.good(); G.note('apart', 'Sorted by street, Sabine\u2019s ledger showed the sick clustered near the harbor. That fit the ship, the harbor stink and the Harbor Pump alike, so it couldn\u2019t choose between them.'); }
  if (k === 'water') { G.clue('water'); G.set('knowsStation'); G.note('apart', 'Sorted by which water they drew, the sick piled up at the Harbor Pump, and not one drew from the Rope Street Well. That fits some explanations and not others.'); }
  if (k === 'day') { G.clue('firstcase'); G.note('test', 'If the ship had brought the sickness, the first case should have come after it docked. Sorted by date, Sabine\u2019s ledger showed the first case four days before.'); }
  saveSoon(); ledgerDraw(false);
}
function ledgerDraw(animate) {
  const chart = $('#lchart'); if (!chart) return;
  const before = {};
  if (animate && !SET.reduced) chart.querySelectorAll('.tok').forEach((t) => { before[t.dataset.i] = t.getBoundingClientRect(); });
  chart.innerHTML = ledgerChart();
  if (animate && !SET.reduced) chart.querySelectorAll('.tok').forEach((t) => {
    const a = before[t.dataset.i]; if (!a) return; const b = t.getBoundingClientRect();
    t.style.transition = 'none'; t.style.transform = 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)';
    void t.offsetWidth; t.style.transition = 'transform .55s cubic-bezier(.2,.8,.2,1)'; t.style.transform = '';
  });
  chart.querySelectorAll('.tok').forEach((t) => t.onclick = () => {
    const r = LEDGER.rows[+t.dataset.i]; chart.querySelectorAll('.tok.sel').forEach((x) => x.classList.remove('sel')); t.classList.add('sel');
    $('#lentry').textContent = ledgerLine(+t.dataset.i);
  });
  document.querySelectorAll('#modalBody .lsort button').forEach((b) => b.classList.toggle('on', b.dataset.sort === ledgerSort));
  $('#lq').innerHTML = ledgerQuestion();
  document.querySelectorAll('#lq .lopt').forEach((b) => b.onclick = () => ledgerAnswer(LEDGER.questions[ledgerSort].opts.find((o) => o.id === b.dataset.o)));
}
function openLedger() {
  ledgerMsg = null; ledgerTried = {};
  const h = '<h2>Sabine\u2019s ledger</h2><p class="sub">Thirty-one households with the gripe. Sort them and look for what they share. Tap a house to read Sabine\u2019s line.</p><p class="llimits">' + esc(LEDGER.limits) + '</p>' +
    '<div class="seg lsort">' + [['street', 'Where they live'], ['water', 'Which water'], ['day', 'When they fell sick']].map(([k, l]) => '<button data-sort="' + k + '">' + l + '</button>').join('') + '</div>' +
    '<div class="lchart" id="lchart"></div><p class="lentry" id="lentry">\u00a0</p><div id="lq"></div>';
  openModal(h, 'ledger');
  document.querySelectorAll('#modalBody .lsort button').forEach((b) => b.onclick = () => { if (ledgerSort === b.dataset.sort) return; ledgerSort = b.dataset.sort; ledgerMsg = null; SFX.blip(); ledgerDraw(true); });
  ledgerDraw(false);
}

/* syllogism door */
function openSyllogism() {
  const P = SYLLOGISM_PUZZLE;
  const render = (msg, cls) => {
    const h = '<h2>The burned archive door</h2><div class="premises">' + P.premises.map((p) => '<p>' + esc(p) + '</p>').join('') + '</div><p class="sub">' + esc(P.ask) + '</p>' +
      '<div class="opts">' + P.options.map((o) => '<button class="choice" data-o="' + o.id + '"><span class="ct">' + esc(o.t) + '</span></button>').join('') + '</div>' +
      (msg ? '<p class="pmsg ' + cls + '">' + esc(msg) + '</p>' : '');
    openModal(h, 'puzzle');
    document.querySelectorAll('#modalBody .opts .choice').forEach((b) => b.onclick = () => {
      const o = P.options.find((x) => x.id === b.dataset.o);
      if (!o.ok) { SFX.wrong(); render(o.why, 'bad'); return; }
      SFX.door(); G.set('doorOpen'); G.note('syllogism', 'The burned archive door: some people in the Archive held keys, all keyholders were masters, so some people in the Archive were masters. Nothing more follows.');
      modalOnClose = () => startDialog('door.solved');
      modalSwap('<h2>The door gives way</h2><p>' + esc(o.why) + '</p><button class="btn primary" id="goIn">Look inside</button>');
      $('#goIn').onclick = closeModal;
    });
  };
  render();
}

/* ---------------- world: input & movement ---------------- */
const keys = {}; let padDir = null; let path = null; let pathTarget = null; let lantern = false;
const trail = []; let oren = { x: 0, y: 0, dir: 'd' };
const isTouch = matchMedia('(pointer: coarse)').matches;
function stopMove() { for (const k in keys) keys[k] = false; padDir = null; path = null; pathTarget = null; moving = false; }
let moving = false;

function inputDir() {
  let dx = 0, dy = 0;
  if (keys.ArrowLeft || keys.a || keys.A) dx--; if (keys.ArrowRight || keys.d || keys.D) dx++;
  if (keys.ArrowUp || keys.w || keys.W) dy--; if (keys.ArrowDown || keys.s || keys.S) dy++;
  if (padDir) { dx += padDir[0]; dy += padDir[1]; }
  return [clamp(dx, -1, 1), clamp(dy, -1, 1)];
}
function busy() { return !S || D || modalOpen() || screen !== 'world'; }

function bfs(sx, sy, goals) {
  const m = MAPS[S.map]; const W = m.W, H = m.H;
  const key = (x, y) => y * W + x; const prev = new Map(); const q = [[sx, sy]]; prev.set(key(sx, sy), null);
  const goalSet = new Set(goals.map(([x, y]) => key(x, y)));
  while (q.length) {
    const [x, y] = q.shift();
    if (goalSet.has(key(x, y))) { const out = []; let k = key(x, y); while (k != null) { out.push([k % W, Math.floor(k / W)]); k = prev.get(k); } return out.reverse(); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const k = key(nx, ny); if (prev.has(k) || solidAt(nx, ny)) continue; prev.set(k, key(x, y)); q.push([nx, ny]);
    }
  }
  return null;
}
function walkToTile(tx, ty, target) {
  const sx = Math.floor(S.x / T), sy = Math.floor((S.y - 4) / T);
  let goals;
  if (target) {
    const [ex, ey] = entPos(target); const w = target.w || 1, h = target.h || 1; goals = [];
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
      const gx = ex + i, gy = ey + j;
      if ((i === -1 || i === w) && (j === -1 || j === h)) continue;
      if (i >= 0 && i < w && j >= 0 && j < h) { if (!solidAt(gx, gy)) goals.push([gx, gy]); continue; }
      if (!solidAt(gx, gy)) goals.push([gx, gy]);
    }
  } else {
    if (solidAt(tx, ty)) return false;
    goals = [[tx, ty]];
  }
  const p = bfs(sx, sy, goals); if (!p) return false;
  path = p.slice(1).map(([x, y]) => [x * T + 16, y * T + 24]); pathTarget = target || null;
  if (!path.length) { path = null; if (target) arriveAt(target); }
  return true;
}
function arriveAt(e) {
  const [ex, ey] = entPos(e);
  const dx = ex * T + 16 - S.x, dy = ey * T + 16 - S.y;
  S.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
  interact(e);
}

function update(dt) {
  if (busy()) { moving = false; wasMoving = false; return; }
  let [dx, dy] = inputDir();
  if (dx || dy) { path = null; pathTarget = null; }
  else if (path) {
    // a point reached on the way is passed, not stopped at: aim at the next one at once
    for (;;) {
      const [px, py] = path[0]; const vx = px - S.x, vy = py - S.y; const d = Math.hypot(vx, vy);
      if (d >= 3) { dx = vx / d; dy = vy / d; break; }
      path.shift(); if (!path.length) { path = null; const t = pathTarget; pathTarget = null; if (t) arriveAt(t); return; }
    }
  }
  moving = !!(dx || dy);
  if (!moving) { if (wasMoving) sayNear(); wasMoving = false; return; }
  wasMoving = true;
  const len = Math.hypot(dx, dy) || 1; const sp = 125 * dt;
  const mx = dx / len * sp, my = dy / len * sp;
  if (Math.abs(dx) > Math.abs(dy)) S.dir = dx > 0 ? 'r' : 'l'; else S.dir = dy > 0 ? 'd' : 'u';
  const ox = S.x, oy = S.y;
  if (boxFree(S.x + mx, S.y)) S.x += mx; else if (path) nudge(mx, 0);
  if (boxFree(S.x, S.y + my)) S.y += my; else if (path) nudge(0, my);
  if (path && sp > 0.4 && Math.hypot(S.x - ox, S.y - oy) < 0.01) { stuckT += dt; if (stuckT > 0.25) { path = null; pathTarget = null; stuckT = 0; } } else stuckT = 0;
  if (S.x !== ox || S.y !== oy) { trail.push([S.x, S.y, S.dir]); if (trail.length > 60) trail.shift(); }
  zoneChecks();
  posSaveT += dt; if (posSaveT > 4) { posSaveT = 0; saveSoon(); }
}
let posSaveT = 0; let stuckT = 0;
function nudge(mx, my) { /* corner slide for path following */
  for (const o of [2, -2, 4, -4]) {
    if (mx && boxFree(S.x + mx, S.y + o)) { S.y += o; S.x += mx; return; }
    if (my && boxFree(S.x + o, S.y + my)) { S.x += o; S.y += my; return; }
  }
}
function zoneChecks() {
  if (S.map === 'station') { if (S.y > 10 * T + 4) G.leaveStation(); return; }
  if (MIS() >= 2) { if (S.hearing) return; const z = MOD().zone(Math.floor(S.x / T), Math.floor((S.y - 4) / T), S.map); if (z) startDialog(z); return; }
  if (S.hearing || !f('introDone')) return;
  const tx = Math.floor(S.x / T), ty = Math.floor((S.y - 4) / T);
  if (!f('belief') && tx >= 1 && tx <= 11 && ty >= 17 && ty <= 22) { startDialog('oren.miasma'); return; }
  if (!f('harborDone') && tx >= 15 && tx <= 23 && ty >= 22 && ty <= 24) { startDialog('harbor.0'); return; }
}

/* interaction */
function lanternRadius() { return MAPS[S.map].dark ? (lantern ? 130 : 46) : (lantern ? 105 : 0); }
function revealed(e) {
  if (!e.hidden) return 1;
  if (!lantern) return 0;
  const [ex, ey] = entPos(e); const d = Math.hypot(ex * T + 16 - S.x, ey * T + 16 - (S.y - 10));
  return clamp((lanternRadius() - d) / 40, 0, 1);
}
function nearestTarget() {
  let best = null, bd = 1e9;
  for (const e of allEnts()) {
    if (e.map !== S.map || e.nointer || !entExists(e)) continue;
    if (e.hidden && revealed(e) < 0.5) continue;
    if (MAPS[S.map].dark && !e.hidden && e.id !== 'exit' && !lantern && e.kind !== 'desk') { /* still allow */ }
    const [ex, ey] = entPos(e); const w = e.w || 1, h = e.h || 1;
    const cx = clamp(S.x, ex * T, (ex + w) * T), cy = clamp(S.y - 8, ey * T, (ey + h) * T);
    const d = Math.hypot(cx - S.x, cy - (S.y - 8));
    if (d < 34 && d < bd) { bd = d; best = e; }
  }
  if (!best && f('introDone') && !S.hearing) {
    const d = Math.hypot(oren.x - S.x, oren.y - S.y); if (d < 40) best = { id: 'oren', name: 'Oren', oren: true };
  }
  return best;
}
function targetLabel(tg) { return (tg.kind === 'npc' || tg.oren ? 'Talk: ' : tg.enter ? 'Enter: ' : 'Look: ') + tg.name; }
/* v0.8.9: when the player stops walking, screen readers hear what is in reach (the words of the on-screen prompt), once per thing */
let wasMoving = false, nearSaid = null;
function sayNear() { const tg = nearestTarget(); const id = tg ? S.map + ':' + tg.id : null; if (id && id !== nearSaid) announce(targetLabel(tg) + '.'); nearSaid = id; }
/* v0.8.9: who and what can be reached on this map, nearest first, for screen-reader and keyboard players. It lists only what
   the map already shows: nothing the lantern hasn't found. Choosing one walks there, as tapping it on the map does. */
function hereList() {
  if (!S || S.hearing) return [];
  const out = [];
  for (const e of allEnts()) {
    if (e.map !== S.map || e.nointer || !e.name || !e.act || !entExists(e)) continue;
    if (e.hidden && revealed(e) < 0.5) continue;
    const [ex, ey] = entPos(e); out.push([Math.hypot(ex * T + 16 - S.x, ey * T + 16 - S.y), e]);
  }
  out.sort((a, b) => a[0] - b[0]);
  return out.map((x) => x[1]);
}
function openHere() {
  if (busy()) return;
  const L = hereList(); const orenHere = f('introDone') && !S.hearing;
  let h = '<h2>Who and what is here</h2><p class="sub">' + esc($('#place').textContent) + '. Nearest first. Choose one to walk there.</p><div class="opts">';
  if (orenHere) h += '<button class="choice" data-here="oren"><span class="ct">Talk: Oren</span></button>';
  h += L.map((e, i) => '<button class="choice" data-here="' + i + '"><span class="ct">' + esc(targetLabel(e)) + '</span></button>').join('');
  if (!L.length && !orenHere) h += '<p class="sub">Nothing to talk to or look at here yet.</p>';
  openModal(h + '</div>', 'here');
  document.querySelectorAll('#modalBody [data-here]').forEach((b) => b.onclick = () => {
    const k = b.dataset.here; closeModal(); if (busy()) return;
    if (k === 'oren') { interact({ id: 'oren', name: 'Oren', oren: true }); return; }
    const e = L[+k]; if (!e) return;
    if (!walkToTile(0, 0, e)) announce('There is no way to reach ' + e.name + ' from here yet.');
    else if (!busy()) announce('Walking to ' + e.name + '.');
  });
}
let hintMark = null; // { id, name }: what Oren's last hint pointed at
function setHintMark(id) {
  const e = id && allEnts().find((x) => x.id === id && entExists(x));
  hintMark = e ? { id: e.id, name: e.name } : null; updateHud();
  if (hintMark) setTimeout(() => announce('Oren pointed to ' + hintMark.name + '. It\u2019s marked on the map.'), 600);
}
function interact(e) {
  if (busy()) return;
  e = e || nearestTarget(); if (!e) return;
  if (hintMark && e.id === hintMark.id) { hintMark = null; updateHud(); }
  if (e.oren) { startDialog('oren.hint'); return; }
  if (e.hidden && revealed(e) < 0.5) { if (e.id === 'stain') startDialog('stain.dark'); return; }
  const r = e.act ? e.act() : null;
  if (!r) return;
  if (r === 'station.locked') { startDialog(r, openValves); return; }
  startDialog(r);
}
function toggleLantern() {
  if (D) return toggleDialogLantern();
  if (busy()) return;
  lantern = !lantern; SFX.lantern();
  $('#lanternBtn').classList.toggle('raised', lantern);
}

/* ---------------- rendering ---------------- */
const cv = $('#cv'); const ctx = cv.getContext('2d');
let vw = 0, vh = 0, dpr = 1, zoom = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); vw = window.innerWidth; vh = window.innerHeight;
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  zoom = clamp(Math.min(vw / (15 * T), vh / (11 * T)), 1, 2.2);
}
window.addEventListener('resize', resize);

const baseCache = {};
/* v0.6.6: the map is drawn once at the screen's own pixel density (it used to be drawn at one pixel per unit and enlarged
   two to four times without smoothing, which made everything blocky). Capped at about 8 million pixels, inside the canvas
   limits of older iPhones; below the cap it is copied pixel for pixel. Only one map is kept at a time. */
function base(mapId) {
  const m = MAPS[mapId], want = Math.max(1, dpr * zoom), k = Math.min(want, Math.sqrt(8e6 / (m.W * T * m.H * T)));
  const hit = baseCache[mapId]; if (hit && Math.abs(hit.k - k) < 0.01) return hit.c;
  for (const key of Object.keys(baseCache)) delete baseCache[key];
  const c = document.createElement('canvas'); c.width = Math.ceil(m.W * T * k); c.height = Math.ceil(m.H * T * k); const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
  for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) drawTile(g, m, x, y);
  // v0.6.1: break up the tile grid (patchy light and wear) and give walls a soft shadow on the floor beside them
  for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
    const t = m.g[y][x], px = x * T, py = y * T, h = hash(x, y, 77), h2 = hash(x, y, 91);
    if (!SOLID_TILES.has(t) && t !== 2 && t !== 3 && t !== 11) {
      g.fillStyle = h > 0.5 ? 'rgba(255,240,200,' + ((h - 0.5) * 0.05).toFixed(3) + ')' : 'rgba(30,20,10,' + ((0.5 - h) * 0.06).toFixed(3) + ')'; g.fillRect(px, py, T, T);
      if (h2 > 0.93 && (t === 7 || t === 9 || t === 0)) { g.fillStyle = 'rgba(40,28,16,.10)'; g.beginPath(); g.ellipse(px + 6 + h * 20, py + 6 + h2 * 20, 5, 3, h * 3, 0, 7); g.fill(); }
      const wallN = y > 0 && SOLID_TILES.has(m.g[y - 1][x]) && m.g[y - 1][x] !== 2, wallW = x > 0 && SOLID_TILES.has(m.g[y][x - 1]) && m.g[y][x - 1] !== 2;
      if (wallN) { const gr = g.createLinearGradient(0, py, 0, py + 10); gr.addColorStop(0, 'rgba(10,6,2,.30)'); gr.addColorStop(1, 'rgba(10,6,2,0)'); g.fillStyle = gr; g.fillRect(px, py, T, 10); }
      if (wallW) { const gr = g.createLinearGradient(px, 0, px + 7, 0); gr.addColorStop(0, 'rgba(10,6,2,.20)'); gr.addColorStop(1, 'rgba(10,6,2,0)'); g.fillStyle = gr; g.fillRect(px, py, 7, T); }
    }
  }
  for (const b of m.B) drawBuilding(g, b);
  bakeLight(g, m);
  baseCache[mapId] = { c, k }; return c;
}
/* v0.6.6: warm light baked into the map. Indoors, pools of lamplight on the floor in a loose grid; outdoors, a faint sunny
   wash from the upper left. Drawn once with the map, so it costs nothing per frame. */
function bakeLight(g, m) {
  let outdoor = 0, floor = 0;
  for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) { const t = m.g[y][x]; if (t === 1 || t === 2 || t === 6 || t === 8 || t === 11) outdoor++; if (!SOLID_TILES.has(t)) floor++; }
  g.save(); g.globalCompositeOperation = 'lighter';
  if (outdoor < 6) {
    for (let y = 2; y < m.H - 1; y += 6) for (let x = 3 + (y % 12 ? 3 : 0); x < m.W - 1; x += 9) {
      if (SOLID_TILES.has(m.g[y][x])) continue;
      const cx = x * T + 16 + (hash(x, y, 31) - 0.5) * 20, cy = y * T + 16 + (hash(x, y, 32) - 0.5) * 20, R = T * (3.2 + hash(x, y, 33) * 1.4);
      const gr = g.createRadialGradient(cx, cy, 4, cx, cy, R); gr.addColorStop(0, 'rgba(255,190,110,.16)'); gr.addColorStop(0.5, 'rgba(255,170,90,.06)'); gr.addColorStop(1, 'rgba(255,170,90,0)');
      g.fillStyle = gr; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    }
  } else {
    const gr = g.createLinearGradient(0, 0, m.W * T, m.H * T); gr.addColorStop(0, 'rgba(255,230,170,.10)'); gr.addColorStop(0.6, 'rgba(255,230,170,.02)'); gr.addColorStop(1, 'rgba(255,230,170,0)');
    g.fillStyle = gr; g.fillRect(0, 0, m.W * T, m.H * T);
  }
  g.restore();
}
function drawTile(g, m, x, y) {
  const t = m.g[y][x]; const px = x * T, py = y * T; const r = (s) => hash(x, y, s);
  switch (t) {
    case 0: { g.fillStyle = '#a89c86'; g.fillRect(px, py, T, T);
      for (let i = 0; i < 6; i++) { const sx = px + 3 + r(i) * 26, sy = py + 3 + r(i + 9) * 26; g.fillStyle = r(i + 20) > 0.5 ? '#b5aa94' : '#9a8e78'; g.beginPath(); g.ellipse(sx, sy, 4 + r(i + 3) * 3, 3 + r(i + 4) * 2, 0, 0, 7); g.fill(); }
      break; }
    case 7: { g.fillStyle = '#a3957a'; g.fillRect(px, py, T, T);   // v0.6.6: soft rounded flagstones with light from the upper left
      const v = Math.round((r(3) - 0.5) * 6) / 50; rrect(g, px + 1, py + 1, T - 2, T - 2, 4);
      const gr = g.createLinearGradient(px, py, px + T, py + T); gr.addColorStop(0, shade('#cdbf9f', 0.14 + v)); gr.addColorStop(0.55, shade('#cdbf9f', v)); gr.addColorStop(1, shade('#cdbf9f', -0.07 + v)); g.fillStyle = gr; g.fill();
      if (r(1) > .9) { g.strokeStyle = 'rgba(110,92,64,.2)'; g.lineWidth = 0.7; g.beginPath(); const cx = px + 6 + r(5) * 16; g.moveTo(cx, py + 5 + r(6) * 8); g.lineTo(cx + 4, py + 12 + r(7) * 6); g.lineTo(cx + 2, py + 20 + r(8) * 6); g.stroke(); }
      break; }
    case 1: { g.fillStyle = shade('#6e8c4c', Math.round((r(3) - 0.5) * 4) / 50); g.fillRect(px, py, T, T);   // v0.6.6: varied grass, curved blades, a few flowers
      if (r(11) > .55) { g.fillStyle = r(12) > .5 ? 'rgba(160,200,110,.18)' : 'rgba(40,70,30,.16)'; g.beginPath(); g.ellipse(px + 8 + r(13) * 16, py + 8 + r(14) * 16, 9, 6, r(15) * 3, 0, 7); g.fill(); }
      g.lineWidth = 1.3; g.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const sx = px + 2 + r(i) * 28, sy = py + 7 + r(i + 7) * 23; g.strokeStyle = i % 2 ? '#5c7a3e' : '#86a65c'; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + 1, sy - 3, sx + 2.5, sy - 5.5); g.moveTo(sx + 2.5, sy); g.quadraticCurveTo(sx + 3.5, sy - 2.5, sx + 5, sy - 4); g.stroke(); }
      g.lineCap = 'butt';
      if (r(16) > .9) { const fx = px + 6 + r(17) * 20, fy = py + 6 + r(18) * 20; g.fillStyle = r(19) > .5 ? '#f3ead2' : '#f2c75c'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(fx + Math.cos(k * 1.57) * 1.6, fy + Math.sin(k * 1.57) * 1.6, 1.3, 0, 7); g.fill(); } g.fillStyle = '#d9822b'; g.beginPath(); g.arc(fx, fy, 0.9, 0, 7); g.fill(); }
      break; }
    case 2: { g.fillStyle = '#285d79'; g.fillRect(px - 0.5, py - 0.5, T + 1, T + 1);   // v0.6.6: even water, no banding between rows
      if (r(2) > 0.6) { g.fillStyle = 'rgba(120,175,200,.10)'; g.beginPath(); g.ellipse(px + 6 + r(5) * 20, py + 8 + r(6) * 16, 8, 3, 0, 0, 7); g.fill(); }
      if (y > 0 && m.g[y - 1][x] !== 2 && m.g[y - 1][x] !== 3) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(px, py, T, 3); g.fillStyle = '#6d6252'; g.fillRect(px, py - 4, T, 4); }
      break; }
    case 3: { g.fillStyle = '#245570'; g.fillRect(px, py, T, T); g.fillStyle = '#8b6a44'; g.fillRect(px + 1, py, T - 2, T); g.strokeStyle = '#6d5133'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(px + 1, py + i * 8); g.lineTo(px + T - 1, py + i * 8); g.stroke(); } break; }
    case 4: { g.fillStyle = '#4f483f'; g.fillRect(px, py, T, T);   // v0.6.6: rounded, slightly varied stones with a lit top edge
      for (let j = 0; j < 4; j++) { const o = j % 2 ? 8 : 0; for (let i = -1; i < 3; i++) { const bx = px + o + i * 16, w = 15; const cx0 = Math.max(px, bx + 0.5), cx1 = Math.min(px + T, bx + w + 0.5); if (cx1 - cx0 < 2) continue;
        rrect(g, cx0, py + j * 8 + 0.6, cx1 - cx0, 6.8, 1.6); g.fillStyle = shade('#6a6156', Math.round((hash(x * 4 + i, y * 4 + j, 3) - 0.5) * 5) / 50); g.fill(); g.fillStyle = 'rgba(255,240,215,.08)'; g.fillRect(cx0 + 1, py + j * 8 + 1, cx1 - cx0 - 2, 1.2); } }
      if (y + 1 < m.H && !SOLID_TILES.has(m.g[y + 1][x])) { g.fillStyle = 'rgba(255,236,200,.12)'; g.fillRect(px, py + T - 3, T, 3); }
      break; }
    case 6: case 8: { g.fillStyle = '#6e8c4c'; g.fillRect(px, py, T, T); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#3d6a37' : '#467a3f'; g.beginPath(); g.arc(px + 6 + r(i) * 20, py + 6 + r(i + 5) * 20, 8 + r(i + 2) * 3, 0, 7); g.fill(); } break; }
    case 9: { g.fillStyle = '#463c33'; g.fillRect(px, py, T, T);   // v0.6.6: indoor flagstones, two courses a tile, softly bevelled
      for (let j = 0; j < 2; j++) { const off = (y * 2 + j) % 2 ? 10 : 22; for (const [x0, x1] of [[0, off], [off, T]]) { if (x1 - x0 < 3) continue;
        rrect(g, px + x0 + 0.6, py + j * 16 + 0.6, x1 - x0 - 1.2, 14.8, 2.5); const gr = g.createLinearGradient(0, py + j * 16, 0, py + j * 16 + 16); const v = Math.round((hash(x * 3 + x0, y * 2 + j, 5) - 0.5) * 5) / 50;
        gr.addColorStop(0, shade('#5a4e43', 0.08 + v)); gr.addColorStop(1, shade('#5a4e43', -0.06 + v)); g.fillStyle = gr; g.fill(); } }
      break; }
    case 10: { g.fillStyle = '#3a332d'; g.fillRect(px, py, T, T); g.fillStyle = '#463e36'; for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) g.fillRect(px + i * 16 + (j % 2) * 8 + 1, py + j * 8 + 1, 14, 6); break; }
    case 11: { g.fillStyle = '#1d3a45'; g.fillRect(px, py, T, T); g.fillStyle = 'rgba(120,170,160,.15)'; g.fillRect(px + 4, py + 10, 12, 2); break; }
    default: g.fillStyle = '#a89c86'; g.fillRect(px, py, T, T);
  }
}
const HOUSE_COLORS = [['#b4553a', '#e9dbbf'], ['#a8673d', '#e2d0ae'], ['#9c4f45', '#ead9c2'], ['#b06c4c', '#d9c7a4']];
function drawBuilding(g, b) {
  const px = b.x * T, py = b.y * T, w = b.w * T, h = b.h * T;
  if (b.kind === 'ruin') {
    // v0.6.6: the burned Academy, same footprint: a scorched floor, rubble, charred beams, column stumps, weeds coming back
    const fg = g.createRadialGradient(px + w / 2, py + h / 2, 10, px + w / 2, py + h / 2, Math.max(w, h) * 0.7); fg.addColorStop(0, '#3a312c'); fg.addColorStop(1, '#2a2421');
    g.fillStyle = fg; g.fillRect(px, py, w, h);
    for (let i = 0; i < 70; i++) { const rx = px + 10 + hash(i, 1, b.x) * (w - 20), ry = py + 10 + hash(i, 2, b.x) * (h - 20), rs = 1.5 + hash(i, 3, b.x) * 4.5;
      g.fillStyle = ['#4b423c', '#57493f', '#2d2723', '#5e5348'][Math.floor(hash(i, 4, b.x) * 4)]; g.beginPath(); g.ellipse(rx, ry, rs, rs * 0.7, hash(i, 5, b.x) * 3, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(15,10,8,.35)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(px + hash(i, 6, b.x) * w, py + 20 + hash(i, 7, b.x) * (h - 40), 22 + hash(i, 8, b.x) * 20, 10 + hash(i, 9, b.x) * 8, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 4; i++) { const bx = px + 30 + hash(i, 10, b.x) * (w - 80), by = py + 30 + hash(i, 11, b.x) * (h - 60), a = (hash(i, 12, b.x) - 0.5) * 1.4;
      g.save(); g.translate(bx, by); g.rotate(a); rrect(g, -22, -3, 44, 6, 2); g.fillStyle = '#231a14'; g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 0.8; g.stroke(); g.fillStyle = 'rgba(160,80,40,.25)'; g.fillRect(-20, -1, 30, 1.2); g.restore(); }
    for (let i = 0; i < 12; i++) { const gx = px + 12 + hash(i, 13, b.x) * (w - 24), gy = py + 14 + hash(i, 14, b.x) * (h - 28); g.strokeStyle = 'rgba(110,140,70,.75)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(gx, gy); g.quadraticCurveTo(gx - 1, gy - 3, gx - 2.5, gy - 5); g.moveTo(gx + 2, gy); g.quadraticCurveTo(gx + 3, gy - 3, gx + 4.5, gy - 4.5); g.stroke(); }
    // what is left of the walls: rounded, outlined, with a lit top edge
    const wall = (x, y, ww, hh) => { rrect(g, x, y, ww, hh, 2); g.fillStyle = '#5c4c40'; g.fill(); g.strokeStyle = PROP_OL; g.lineWidth = 1; g.stroke(); g.fillStyle = 'rgba(255,230,190,.12)'; g.fillRect(x + 1.5, y + 1.2, Math.max(0, ww - 3), 1.5); };
    wall(px, py, w, 8); wall(px, py, 8, h); wall(px + w - 8, py, 8, h); wall(px, py + h - 10, w * .38, 10); wall(px + w * .62, py + h - 10, w * .38, 10);
    for (let i = 0; i < 5; i++) { const sx = px + 18 + i * 62 * (w / 320); rrect(g, sx - 1, py + 16, 6, 32, 2); g.fillStyle = '#1e1a17'; g.fill(); g.fillStyle = 'rgba(255,170,90,.12)'; g.fillRect(sx, py + 17, 1.4, 28); }
    for (let i = 0; i < 4; i++) { const cx = px + 40 + i * 76, cy = py + 64;
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(cx + 2, cy + 4, 11, 5, 0, 0, 7); g.fill();
      const cg = g.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, 10); cg.addColorStop(0, '#9a8c7d'); cg.addColorStop(1, '#6d6054'); g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill(); g.strokeStyle = PROP_OL; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#4e443b'; g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,30,25,.5)'; g.lineWidth = 0.7; g.beginPath(); g.arc(cx, cy, 3.5, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(px, py + h, w, 4);
    return;
  }
  let roof = '#b4553a', wall = '#e9dbbf', door = '#6b4a2e';
  if (b.kind === 'house') [roof, wall] = HOUSE_COLORS[b.c || 0];
  if (b.kind === 'brewery') { roof = '#4f7f6a'; wall = '#dcc79c'; }
  if (b.kind === 'healer') { roof = '#5f8a52'; wall = '#efe6d2'; door = '#3f7a46'; }
  if (b.kind === 'station') { roof = '#56606b'; wall = '#a7a093'; door = '#4a4036'; }
  if (b.kind === 'crb') { roof = '#9e3e33'; wall = '#e8d6b6'; }
  if (b.kind === 'court') { roof = '#4d5a73'; wall = '#e6dcc6'; door = '#3a3020'; }
  if (b.kind === 'guild') { roof = '#7a5a2e'; wall = '#d8c49a'; door = '#4a3520'; }
  if (b.kind === 'books') { roof = '#6b4a72'; wall = '#eadfc8'; door = '#5a3a2a'; }
  if (b.kind === 'customs') { roof = '#5d6670'; wall = '#cfc7b6'; door = '#3d444c'; }
  if (b.kind === 'granary') { roof = '#8a6a3a'; wall = '#d8c8a0'; door = '#5a4026'; }
  if (b.kind === 'mill') { roof = '#5a6a4a'; wall = '#e0d4b8'; door = '#4a3a26'; }
  if (b.kind === 'bakers') { roof = '#a8553a'; wall = '#f0e2c4'; door = '#6a3a22'; }
  if (b.kind === 'theatre') { roof = '#8e2f3a'; wall = '#efe0c4'; door = '#5a1e24'; }
  if (b.kind === 'forge') { roof = '#4a3e3a'; wall = '#c9b49a'; door = '#3a2418';   // a smithy: a sooty roof and a chimney with a glow
    rr(g, px + w - 26, py - 12, 14, 20, 2, '#6a5a52', 1); g.fillStyle = 'rgba(255,150,60,.55)'; g.fillRect(px + w - 23, py - 12, 8, 3); }
  const roofH = h - T;
  // v0.6.6: soft shaded walls, shingled roofs with a lit ridge and a dark eave, framed windows, arched doors
  g.fillStyle = 'rgba(0,0,0,.24)'; g.beginPath(); g.ellipse(px + w / 2 + 3, py + h + 2, w / 2 + 2, 5, 0, 0, 7); g.fill();
  { const wg = g.createLinearGradient(0, py + roofH, 0, py + h); wg.addColorStop(0, shade(wall, -0.12)); wg.addColorStop(0.3, wall); wg.addColorStop(1, shade(wall, -0.06)); rrect(g, px, py + roofH, w, T, 2); g.fillStyle = wg; g.fill(); g.strokeStyle = PROP_OL; g.lineWidth = 1; g.stroke(); }
  { const rg = g.createLinearGradient(0, py, 0, py + roofH); rg.addColorStop(0, shade(roof, 0.16)); rg.addColorStop(1, shade(roof, -0.18)); rrect(g, px - 2, py, w + 4, roofH + 3, 4); g.fillStyle = rg; g.fill();
    g.save(); rrect(g, px - 2, py, w + 4, roofH + 3, 4); g.clip(); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 1;
    for (let yy = py + 7, row = 0; yy < py + roofH + 3; yy += 7, row++) { g.beginPath(); for (let xx = px - 2 - (row % 2) * 5; xx < px + w + 4; xx += 10) { g.moveTo(xx, yy); g.arc(xx + 5, yy, 5, Math.PI, 0, true); } g.stroke(); }
    g.restore(); rrect(g, px - 2, py, w + 4, roofH + 3, 4); g.strokeStyle = PROP_OL; g.lineWidth = 1.1; g.stroke(); }
  g.fillStyle = 'rgba(255,245,220,.18)'; g.fillRect(px, py + 1.5, w, 3);
  g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(px - 1, py + roofH + 3, w + 2, 3);
  // windows
  const doorX = b.kind === 'station' ? px + 3 * T + 8 : px + Math.floor(b.w / 2) * T - 6;
  for (let xx = px + 10; xx < px + w - 16; xx += 30) { if (Math.abs(xx - doorX) < 24) continue;
    rrect(g, xx - 1.5, py + roofH + 6.5, 15, 15, 2.5); g.fillStyle = '#6b4a2e'; g.fill(); g.strokeStyle = PROP_OL; g.lineWidth = 0.8; g.stroke();
    const gl = g.createLinearGradient(xx, py + roofH + 8, xx + 12, py + roofH + 20); gl.addColorStop(0, '#7fa3b6'); gl.addColorStop(1, '#3a5568'); g.fillStyle = gl; g.fillRect(xx, py + roofH + 8, 12, 12);
    g.fillStyle = '#6b4a2e'; g.fillRect(xx + 5.4, py + roofH + 8, 1.2, 12); g.fillRect(xx, py + roofH + 13.4, 12, 1.2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(xx + 1, py + roofH + 9, 3, 3); }
  { const dy = py + roofH + 6, dh = T - 6; g.beginPath(); g.moveTo(doorX, dy + dh); g.lineTo(doorX, dy + 8); g.arc(doorX + 8, dy + 8, 8, Math.PI, 0); g.lineTo(doorX + 16, dy + dh); g.closePath(); g.fillStyle = door; g.fill(); g.strokeStyle = PROP_OL; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(doorX + 2.5, dy + 6, 2, dh - 8); g.fillStyle = '#d9b25f'; g.beginPath(); g.arc(doorX + 12.5, dy + dh / 2 + 3, 1.3, 0, 7); g.fill(); }
  if (b.kind === 'healer') { g.fillStyle = '#3f7a46'; g.fillRect(doorX + 20, py + roofH + 8, 10, 3); g.fillRect(doorX + 23.5, py + roofH + 4.5, 3, 10); }
  if (b.kind === 'theatre') { /* drapes either side of the door and two masks over it */ const dx = px + Math.floor(b.w / 2) * T - 6; for (const x of [dx - 14, dx + 22]) { rrect(g, x, py + roofH + 3, 8, T - 4, 2); g.fillStyle = '#a52a36'; g.fill(); g.strokeStyle = PROP_OL; g.lineWidth = 0.8; g.stroke(); }
    for (const [mx, c] of [[dx - 26, '#f3e7c4'], [dx + 42, '#e2c27a']]) { g.fillStyle = c; g.beginPath(); g.arc(mx, py + roofH - 2, 6, 0, 7); g.fill(); g.strokeStyle = PROP_OL; g.stroke(); g.fillStyle = '#3a2a1c'; g.fillRect(mx - 3, py + roofH - 4, 2, 1.6); g.fillRect(mx + 1, py + roofH - 4, 2, 1.6); } }
  if (b.kind === 'court') { g.fillStyle = '#c9c0a8'; for (let i = 0; i < 4; i++) g.fillRect(px + 14 + i * ((w - 40) / 3), py + roofH + 2, 6, T - 4); }
  if (b.kind === 'guild') { g.fillStyle = '#b08d57'; g.beginPath(); g.arc(px + w - 20, py + roofH / 2, 8, 0, 7); g.fill(); g.fillStyle = '#7a5a2e'; g.fillRect(px + w - 22, py + roofH / 2 - 8, 4, 16); }
  if (b.kind === 'crb') { g.fillStyle = '#c0392b'; g.fillRect(px + 8, py + 6, 10, roofH - 6); g.fillRect(px + w - 18, py + 6, 10, roofH - 6); g.fillStyle = '#f0c36a'; g.fillRect(px + 10, py + 10, 6, 6); g.fillRect(px + w - 16, py + 10, 6, 6); }
  if (b.label) {
    g.font = 'bold 9px Georgia, serif'; const tw = g.measureText(b.label).width + 10;
    const lx = px + w / 2 - tw / 2, ly = py + roofH - 16;
    rrect(g, lx, ly, tw, 13, 3); g.fillStyle = '#3a2a1c'; g.fill(); g.strokeStyle = 'rgba(217,178,95,.7)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#f2e3c0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.label, px + w / 2, ly + 7); g.textBaseline = 'alphabetic';
  }
}

/* v0.6.6: rounded cartoon people. Same looks (robe, trim, skin, hair, apron, scarf, hat, cape, rosette, kid) as before, so
   everyone stays recognisable; now with soft shading, an outline, big eyes that blink, a small smile, swinging arms, stepping
   feet, idle breathing and a few hair styles chosen from the look itself. Reduced motion keeps them still. */
const SHADE = new Map();
function shade(hex, f) {
  const k = hex + f; let v = SHADE.get(k); if (v) return v;
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16), m = (c) => Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f));
  v = 'rgb(' + m(n >> 16) + ',' + m((n >> 8) & 255) + ',' + m(n & 255) + ')'; SHADE.set(k, v); return v;
}
const PSTYLE = new Map();
function lookSeed(lk) {
  const k = lk.robe + lk.hair + lk.skin + (lk.hat || ''); let v = PSTYLE.get(k); if (v != null) return v;
  let h = 7; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
  v = Math.abs(h) % 997 / 997; PSTYLE.set(k, v); return v;
}
const PGRAD = new Map();   // gradients are in the person's own coordinates, so one per colour serves everyone
function pgrad(g, key, make) { let v = PGRAD.get(key); if (!v) { v = make(); PGRAD.set(key, v); } return v; }
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const P_OUT = 'rgba(38,26,18,.88)';
/* the fixed shapes of a person, built once (Path2D) instead of every frame */
let PSH_ = null;
const buildPSH = () => {
  const top = -21, bot = -3, R = 9, hy = -30, P = () => new Path2D();
  const body = P(); body.moveTo(-6, top); body.quadraticCurveTo(-9, top + 1, -9.5, top + 7); body.lineTo(-10.6, bot - 2.2); body.quadraticCurveTo(-10.6, bot, -8.2, bot);
  body.lineTo(8.2, bot); body.quadraticCurveTo(10.6, bot, 10.6, bot - 2.2); body.lineTo(9.5, top + 7); body.quadraticCurveTo(9, top + 1, 6, top); body.closePath();
  const trim = P(); trim.moveTo(-10.45, bot - 3.4); trim.lineTo(10.45, bot - 3.4); trim.lineTo(10.6, bot - 2.2); trim.quadraticCurveTo(10.6, bot, 8.2, bot); trim.lineTo(-8.2, bot); trim.quadraticCurveTo(-10.6, bot, -10.6, bot - 2.2); trim.closePath();
  const rr = (x, y, w, h, r) => { const p = P(); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p; };
  const head = P(); head.arc(0, hy, R, 0, 7);
  const hairD = P(); hairD.arc(0, hy - 0.8, R + 0.5, 0.98 * Math.PI, 2.02 * Math.PI); hairD.quadraticCurveTo(4.5, hy - 6.4, 0.5, hy - 4.4); hairD.quadraticCurveTo(-4, hy - 6.6, -R - 0.5, hy - 0.4); hairD.closePath();
  const hairS = P(); hairS.arc(0, hy - 0.4, R + 0.5, 0.62 * Math.PI, 1.97 * Math.PI); hairS.quadraticCurveTo(5, hy - 5.8, 1, hy - 4.6); hairS.quadraticCurveTo(-3, hy - 2, -5.2, hy + 5); hairS.closePath();
  const hairU = P(); hairU.arc(0, hy - 0.3, R + 0.5, 0, 7);
  return { body, trim, head, hairD, hairS, hairU, arm: rr(-2.3, 0, 4.6, 10.5, 2.3), apron: rr(-5.2, top + 6, 10.4, 12, 2.4), scarf: rr(-7.6, top - 1.6, 15.2, 4.6, 2.2), crown: rr(-6.6, hy - 15, 13.2, 9.4, 3.4) };
};
/* A pose is quantized (8 walking frames, 5 breathing levels, eyes open or blinking), so each pose of each look is drawn once
   into a small cached bitmap at the screen's pixel scale and then copied: drawing a crowd costs about as much as copying images. */
function poseOf(lk, t, walking) {
  const seed = lookSeed(lk);
  if (SET.reduced) return { key: 's', step: 0, bob: 0, blink: false };
  if (walking) { const q = Math.floor((((t * 10 + seed * 6) / (2 * Math.PI)) % 1) * 8); const a = q / 8 * 2 * Math.PI; return { key: 'w' + q, step: Math.sin(a), bob: -Math.abs(Math.sin(a)) * 1.6, blink: false }; }
  const b = Math.round((Math.sin(t * 2.2 + seed * 9) + 1) * 2), blink = ((t * 0.31 + seed * 5) % 1) < 0.04;
  return { key: 'i' + b + (blink ? 'k' : ''), step: 0, bob: (b / 2 - 1) * 0.45, blink };
}
const PCACHE = new Map(); let pxScale = 1;
let person = function (g, x, y, lk, dir, t, walking, scale = 1) {
  const pose = poseOf(lk, t, walking);
  if (g !== ctx) return personDraw(g, x, y, lk, dir, pose, scale);
  const k = Math.round(pxScale * scale * 4) / 4, key = lk.robe + lk.hair + lk.skin + (lk.hat || '') + (lk.apron || '') + (lk.scarf || '') + (lk.cape || '') + (lk.rosette ? 'r' : '') + (lk.kid ? 'k' : '') + lk.trim + dir + pose.key + '@' + k;
  let c = PCACHE.get(key);
  if (!c) {
    if (PCACHE.size > 500) { let n = 0; for (const old of PCACHE.keys()) { PCACHE.delete(old); if (++n >= 120) break; } }
    c = document.createElement('canvas'); c.width = Math.ceil(30 * k); c.height = Math.ceil(54 * k);
    const cg = c.getContext('2d'); cg.setTransform(k, 0, 0, k, 15 * k, 48 * k); personDraw(cg, 0, 0, lk, dir, pose, 1);
    PCACHE.set(key, c);
  }
  g.drawImage(c, x - 15 * scale, y - 48 * scale, c.width / k * scale, c.height / k * scale);
};
function personDraw(g, x, y, lk, dir, pose, scale) {
  const PSH = PSH_ || (PSH_ = buildPSH());
  const seed = lookSeed(lk), style = Math.floor(seed * 4), still = SET.reduced;
  const step = pose.step, bob = pose.bob;
  const s = scale * (lk.kid ? 0.8 : 1);
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,.24)'; g.beginPath(); g.ellipse(0, 0, 10, 3.6, 0, 0, 7); g.fill();
  const side = dir === 'l' || dir === 'r';
  if (dir === 'l') g.scale(-1, 1);          // the side view is drawn facing right and mirrored for left
  // feet
  g.fillStyle = shade(lk.robe, -0.6);
  if (side) { g.beginPath(); g.ellipse(-2.5 + step * 3, -1.6, 3.3, 2, 0, 0, 7); g.ellipse(2.5 - step * 3, -1.6, 3.3, 2, 0, 0, 7); g.fill(); }
  else { g.beginPath(); g.ellipse(-4, -1.6 - Math.max(0, step) * 1.6, 3, 2.1, 0, 0, 7); g.ellipse(4, -1.6 - Math.max(0, -step) * 1.6, 3, 2.1, 0, 0, 7); g.fill(); }
  g.translate(0, bob);
  const top = -21, bot = -3, hy = -30, R = 9;
  // cape, behind everything else
  if (lk.cape) { g.fillStyle = shade(lk.cape, dir === 'u' ? 0 : -0.15); g.beginPath(); g.moveTo(-8, top + 1); g.quadraticCurveTo(-13, bot - 4, -12, bot + 0.5); g.lineTo(12, bot + 0.5); g.quadraticCurveTo(13, bot - 4, 8, top + 1); g.closePath(); g.fill(); g.strokeStyle = P_OUT; g.lineWidth = 1; g.stroke(); }
  const arm = (ax, ay, rot) => {
    g.save(); g.translate(ax, ay); g.rotate(rot);
    g.fillStyle = shade(lk.robe, -0.12); g.fill(PSH.arm); g.strokeStyle = P_OUT; g.lineWidth = 0.9; g.stroke(PSH.arm);
    g.beginPath(); g.arc(0, 11, 2.3, 0, 7); g.fillStyle = lk.skin; g.fill(); g.stroke();
    g.restore();
  };
  if (dir === 'u') { arm(-9.3, top + 2, 0.14 - step * 0.22); arm(9.3, top + 2, -0.14 + step * 0.22); }
  // body: a rounded bell, lit from the upper left
  g.fillStyle = pgrad(g, 'b' + lk.robe, () => { const gr = g.createLinearGradient(-10, top, 9, bot); gr.addColorStop(0, shade(lk.robe, 0.22)); gr.addColorStop(0.45, lk.robe); gr.addColorStop(1, shade(lk.robe, -0.28)); return gr; });
  g.fill(PSH.body);
  g.fillStyle = lk.trim; g.fill(PSH.trim);
  if (lk.apron && dir !== 'u') { g.fillStyle = lk.apron; g.fill(PSH.apron); g.fillStyle = shade(lk.apron, -0.12); g.fillRect(-5.2, top + 6, 10.4, 1.4); }
  g.strokeStyle = P_OUT; g.lineWidth = 1.15; g.stroke(PSH.body);
  if (lk.scarf) { g.fillStyle = lk.scarf; g.fill(PSH.scarf); g.strokeStyle = P_OUT; g.lineWidth = 0.9; g.stroke(PSH.scarf); }
  if (lk.rosette && dir !== 'u') { const rx = side ? 3 : -4; g.fillStyle = '#c0392b'; g.beginPath(); g.arc(rx, top + 6, 2.7, 0, 7); g.fill(); g.fillStyle = '#f0c36a'; g.beginPath(); g.arc(rx, top + 6, 1.1, 0, 7); g.fill(); }
  if (dir === 'd') { arm(-9.6, top + 2, 0.16 + step * 0.22); arm(9.6, top + 2, -0.16 - step * 0.22); }
  else if (side) arm(0.5, top + 2.5, -step * 0.55);
  // long hair falls behind the head and onto the shoulders
  if (style === 2 && dir !== 'u') { g.fillStyle = lk.hair; g.strokeStyle = P_OUT; g.lineWidth = 1; g.beginPath(); if (side) g.ellipse(-4.5, hy + 3, 6, 9.5, 0.15, 0, 7); else g.ellipse(0, hy + 3, 11, 9.5, 0, 0, 7); g.fill(); g.stroke(); }
  // head
  g.fillStyle = pgrad(g, 'h' + lk.skin, () => { const gr = g.createRadialGradient(-3, hy - 3.5, 1, 0, hy, R + 1); gr.addColorStop(0, shade(lk.skin, 0.25)); gr.addColorStop(0.6, lk.skin); gr.addColorStop(1, shade(lk.skin, -0.14)); return gr; });
  g.fill(PSH.head); g.strokeStyle = P_OUT; g.lineWidth = 1.15; g.stroke(PSH.head);
  // face
  if (dir !== 'u') {
    const blink = pose.blink;
    const eye = (ex) => {
      if (blink) { g.strokeStyle = '#2a1d16'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(ex - 1.8, hy + 0.8); g.quadraticCurveTo(ex, hy + 2, ex + 1.8, hy + 0.8); g.stroke(); return; }
      g.fillStyle = '#fbf6ec'; g.beginPath(); g.ellipse(ex, hy + 0.4, 2.1, 2.6, 0, 0, 7); g.fill();
      g.fillStyle = '#2a1d16'; g.beginPath(); g.arc(ex + (side ? 0.6 : 0), hy + 0.9, 1.35, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + (side ? 0.1 : -0.5), hy + 0.2, 0.5, 0, 7); g.fill();
    };
    g.fillStyle = 'rgba(232,120,110,.32)';
    if (side) { g.beginPath(); g.arc(4.6, hy + 3.8, 1.8, 0, 7); g.fill(); eye(4.6); }
    else { g.beginPath(); g.arc(-5.3, hy + 3.6, 1.8, 0, 7); g.arc(5.3, hy + 3.6, 1.8, 0, 7); g.fill(); eye(-3.3); eye(3.3); }
    g.strokeStyle = '#5a3424'; g.lineWidth = 0.9; g.beginPath();
    if (side) g.arc(5.6, hy + 4.4, 1.4, 0.35 * Math.PI, 0.9 * Math.PI); else g.arc(0, hy + 4, 1.7, 0.2 * Math.PI, 0.8 * Math.PI);
    g.stroke();
  }
  // hair
  g.fillStyle = lk.hair; g.strokeStyle = P_OUT; g.lineWidth = 1;
  { const hp = dir === 'u' ? PSH.hairU : side ? PSH.hairS : PSH.hairD; g.fill(hp); g.stroke(hp); }
  if (style === 1) { g.beginPath(); g.arc(dir === 'u' ? 0 : side ? -4 : 0, hy - R - 1.5, 3.4, 0, 7); g.fill(); g.stroke(); }                       // bun
  else if (style === 3) { for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(i * 3.6, hy - R + 0.6 - (2 - Math.abs(i)) * 0.6, 2.6, 0, 7); g.fill(); } }       // curls
  g.strokeStyle = shade(lk.hair, 0.35); g.lineWidth = 1; g.beginPath(); g.arc(0, hy - 0.5, R - 2.2, 1.18 * Math.PI, 1.45 * Math.PI); g.stroke();      // shine
  if (lk.hat) {
    g.fillStyle = lk.hat; g.strokeStyle = P_OUT; g.lineWidth = 1;
    g.beginPath(); g.ellipse(0, hy - 6.2, 11.2, 3.1, 0, 0, 7); g.fill(); g.stroke();
    g.fill(PSH.crown); g.stroke(PSH.crown);
    g.fillStyle = shade(lk.hat, 0.3); g.fillRect(-6.1, hy - 8.4, 12.2, 1.6);
  }
  g.restore();
}
/* v0.6.6: props in the same soft, outlined style as the people */
const PROP_OL = 'rgba(40,28,18,.8)';
function rr(g, x, y, w, h, r, fill, lw = 1) { rrect(g, x, y, w, h, r); g.fillStyle = fill; g.fill(); g.strokeStyle = PROP_OL; g.lineWidth = lw; g.stroke(); }
function shadowAt(g, cx, cy, rx, ry) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill(); }
function drawEnt(g, e, t) {
  const [ex, ey] = entPos(e); const px = ex * T, py = ey * T;
  if (e.m === 9 && drawAcademyEnt(g, e, px, py, t)) return;
  switch (e.kind) {
    case 'npc': {
      const lk = e.lookObj || LOOKS[e.look]; let dir = 'd';
      if (!e.crowd) { const dx = S.x - (px + 16), dy = S.y - (py + 26); if (Math.hypot(dx, dy) < 90) dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
        else if (!SET.reduced && !S.hearing) { const c = (t * 0.18 + hash(ex, ey, 41)) % 1; if (c < 0.09) dir = hash(ex, ey, 42) > 0.5 ? 'l' : 'r'; else if (c > 0.5 && c < 0.56) dir = hash(ex, ey, 42) > 0.5 ? 'r' : 'l'; } }  // v0.6.6: a glance around now and then
      else dir = 'u';
      if (S.hearing && MIS() >= 2 && (e.crowd || (MOD().courtPos || {})[e.id])) dir = e.crowd ? 'u' : 'd';
      else if (S.hearing && (e.crowd || HEARING_POS[e.id])) dir = e.crowd ? (py > 13 * T ? 'u' : (px < 19 * T ? 'r' : 'l')) : 'd';
      let ox = 0, oy = 0; const age = t - cheer.t;
      if (age >= 0 && age < 1.3 && !SET.reduced && (e.crowd || (S.scene === 'harbor' && ['dock1', 'dock2', 'gorran'].includes(e.id)))) {
        const amp = (1 - age / 1.3) * Math.min(1, Math.abs(cheer.d) / 8);
        if (cheer.d > 0) oy = -Math.abs(Math.sin(t * 15 + ex * 1.7 + ey)) * 5 * amp; else ox = Math.sin(t * 38 + ex * 2.3) * 1.8 * amp;
      }
      person(g, px + 16 + ox, py + 28 + oy, lk, dir, t + ex, false);
      if (e.crowd && S.hearing && hash(ex, ey) > 0.5) { g.fillStyle = 'rgba(255,200,110,.9)'; g.beginPath(); g.arc(px + 26, py + 10, 3, 0, 7); g.fill(); }
      break; }
    case 'fountain': {
      shadowAt(g, px + 16, py + 28, 16, 5);
      g.fillStyle = '#a39a86'; g.beginPath(); g.ellipse(px + 16, py + 22, 16, 9, 0, 0, 7); g.fill(); g.strokeStyle = PROP_OL; g.lineWidth = 1; g.stroke();
      const wg = g.createRadialGradient(px + 13, py + 19, 1, px + 16, py + 21, 12); wg.addColorStop(0, '#7fb6cc'); wg.addColorStop(1, '#3f7590');
      g.fillStyle = wg; g.beginPath(); g.ellipse(px + 16, py + 21, 12, 6, 0, 0, 7); g.fill();
      if (!SET.reduced) { const rp = (t * 0.6) % 1; g.strokeStyle = 'rgba(220,240,250,' + (0.5 * (1 - rp)).toFixed(3) + ')'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(px + 10, py + 21, 1 + rp * 5, 0.5 + rp * 2.4, 0, 0, 7); g.stroke(); }
      rr(g, px + 13, py - 2, 6, 22, 2, '#7d7464'); rr(g, px + 8, py + 1.5, 10, 3.5, 1.5, '#6f6657', 0.8);
      if (!SET.reduced) { g.fillStyle = 'rgba(200,235,250,.75)'; g.beginPath(); g.ellipse(px + 10, py + 6 + (t * 20 % 12), 1.1, 1.8, 0, 0, 7); g.fill(); }
      break; }
    case 'well': {
      shadowAt(g, px + 16, py + 28, 14, 4.5);
      g.fillStyle = '#958c7b'; g.beginPath(); g.ellipse(px + 16, py + 20, 13, 9, 0, 0, 7); g.fill(); g.strokeStyle = PROP_OL; g.lineWidth = 1; g.stroke();
      g.strokeStyle = 'rgba(60,50,40,.35)'; g.lineWidth = 0.7; g.beginPath(); for (const a of [0.6, 1.4, 2.2, 3.4, 4.3, 5.4]) { g.moveTo(px + 16 + Math.cos(a) * 9, py + 20 + Math.sin(a) * 6); g.lineTo(px + 16 + Math.cos(a) * 12.6, py + 20 + Math.sin(a) * 8.6); } g.stroke();
      g.fillStyle = '#1f3a46'; g.beginPath(); g.ellipse(px + 16, py + 18, 8, 5, 0, 0, 7); g.fill();
      g.strokeStyle = '#5b4632'; g.lineWidth = 3; g.beginPath(); g.moveTo(px + 4, py + 18); g.lineTo(px + 4, py - 2); g.lineTo(px + 28, py - 2); g.lineTo(px + 28, py + 18); g.stroke();
      g.strokeStyle = '#a58a5c'; g.lineWidth = 1; g.beginPath(); g.moveTo(px + 16, py - 2); g.lineTo(px + 16, py + 12); g.stroke();
      break; }
    case 'pump': {
      shadowAt(g, px + 16, py + 28, 12, 4.5);
      rr(g, px + 6, py + 16, 20, 10, 2.5, '#7e8a8f'); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(px + 8, py + 17.2, 16, 1.3);
      g.fillStyle = '#88957c'; g.beginPath(); g.ellipse(px + 16, py + 18.5, 7, 2.6, 0, 0, 7); g.fill();
      rr(g, px + 13, py - 4, 7, 22, 2.2, '#4c5458'); rr(g, px + 7, py + 1.5, 8, 3.5, 1.5, '#434a4e', 0.8); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(px + 14.5, py - 2.5, 1.4, 18);
      g.strokeStyle = '#4c5458'; g.lineWidth = 3; g.beginPath(); g.moveTo(px + 19, py); g.lineTo(px + 28, py - 6); g.stroke();
      if (S.map === 'district' && S.flags.votePassed && ['act', 'precaution', 'overclaim', 'overreach'].includes(S.flags.proposal)) { g.strokeStyle = '#d9b25f'; g.lineWidth = 2; g.beginPath(); g.moveTo(px + 2, py + 8); g.lineTo(px + 30, py + 14); g.stroke(); }
      break; }
    case 'notice': case 'poster': case 'sign': {
      shadowAt(g, px + 16, py + 29, 12, 3.5);
      rr(g, px + 6, py + 6, 3, 23, 1.2, '#5b4632', 0.8); rr(g, px + 23, py + 6, 3, 23, 1.2, '#5b4632', 0.8);
      if (e.kind === 'sign') { rr(g, px + 1, py + 2, 30, 14, 2.5, '#2f2620'); g.fillStyle = '#d6c193'; g.font = 'bold 6px Georgia'; g.textAlign = 'center'; g.fillText('ACADEMY', px + 16, py + 11); }
      else { rr(g, px + 2, py, 28, 20, 2.5, '#7a5d3e'); g.fillStyle = 'rgba(255,230,190,.18)'; g.fillRect(px + 4, py + 1.4, 24, 1.2);
        rr(g, px + 5, py + 3, e.kind === 'poster' ? 22 : 10, 14, 1, e.kind === 'poster' ? '#c0392b' : '#f1e8d0', 0.6);
        if (e.kind === 'notice') { rr(g, px + 17, py + 4, 10, 12, 1, '#e6dabb', 0.6); g.strokeStyle = 'rgba(90,70,50,.45)'; g.lineWidth = 0.7; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(px + 6.5, py + 6 + i * 2.6); g.lineTo(px + 13.5, py + 6 + i * 2.6); } g.stroke(); }
        else { g.fillStyle = '#f0c36a'; g.beginPath(); g.arc(px + 16, py + 10, 3, 0, 7); g.fill(); } }
      break; }
    case 'archdoor': {
      if (f('doorOpen')) { g.fillStyle = '#120e0c'; g.fillRect(px + 4, py + 4, 24, 28); g.fillStyle = '#5a3f28'; g.save(); g.translate(px + 4, py + 4); g.rotate(-0.5); g.fillRect(0, 0, 6, 28); g.restore(); }
      else { g.fillStyle = '#4a3220'; g.fillRect(px + 3, py + 2, 26, 30); g.fillStyle = '#21160f'; g.fillRect(px + 3, py + 2, 10, 14); g.fillStyle = '#b08d57'; g.fillRect(px + 7, py + 18, 18, 2); g.fillRect(px + 7, py + 23, 14, 2); g.fillStyle = '#8a7a52'; g.beginPath(); g.arc(px + 24, py + 16, 2, 0, 7); g.fill(); }
      break; }
    case 'stationdoor': {
      g.fillStyle = f('stationOpen') ? '#16120f' : '#4a4036'; g.fillRect(px + 6, py + 6, 20, 26);
      g.fillStyle = '#b08d57'; if (!f('stationOpen')) { for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(px + 10 + i * 6, py + 16, 2.5, 0, 7); g.fill(); } g.fillRect(px + 22, py + 12, 2, 10); }
      break; }
    case 'graffiti': {
      const a = revealed(e); if (a <= 0) break;
      g.globalAlpha = a; g.fillStyle = 'rgba(240,220,170,.85)'; g.font = 'bold 7px Georgia'; g.textAlign = 'left';
      g.save(); g.translate(px - 6, py + 4); g.rotate(-0.05); g.fillText('THE ACADEMY', 0, 0); g.fillText('NEVER CAME', 0, 9); g.fillText('DOWN THE HILL', 0, 18); g.restore(); g.globalAlpha = 1;
      break; }
    case 'owls': {
      const a = revealed(e); if (a <= 0) break; g.globalAlpha = a; g.strokeStyle = '#f4f0e6'; g.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) { const ox = px + 4 + i * 9, oy = py + 12 + (i % 2) * 6; g.beginPath(); g.arc(ox, oy, 3.4, 0, 7); g.moveTo(ox - 3, oy - 3); g.lineTo(ox - 2, oy - 6); g.moveTo(ox + 3, oy - 3); g.lineTo(ox + 2, oy - 6); g.moveTo(ox - 4, oy); g.lineTo(ox - 9, oy + 1); g.stroke(); }
      g.globalAlpha = 1; break; }
    case 'planter': { shadowAt(g, px + 16, py + 28, 13, 4); rr(g, px + 5, py + 15, 22, 13, 3, '#9b6a45'); g.fillStyle = 'rgba(255,230,190,.18)'; g.fillRect(px + 7, py + 16.5, 18, 2);
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#457437' : '#5a8c48'; g.beginPath(); g.arc(px + 8 + i * 5, py + 12 - (i % 2) * 3, 6, 0, 7); g.fill(); } g.strokeStyle = 'rgba(30,50,20,.55)'; g.lineWidth = 0.8; g.beginPath(); for (let i = 0; i < 4; i++) g.arc(px + 8 + i * 5, py + 12 - (i % 2) * 3, 6, 3.6, 5.9); g.stroke();
      g.fillStyle = '#f0cf6a'; g.beginPath(); g.arc(px + 12, py + 8, 2, 0, 7); g.arc(px + 21, py + 10, 2, 0, 7); g.fill(); g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(px + 17, py + 6, 1.6, 0, 7); g.fill(); break; }
    case 'bench': { shadowAt(g, px + 16, py + 26, 16, 3.5); rr(g, px + 2, py + 15, 4, 11, 1.5, '#5e4630'); rr(g, px + 26, py + 15, 4, 11, 1.5, '#5e4630'); rr(g, px, py + 10, 32, 6, 2, '#8a6743'); rr(g, px, py + 2, 32, 5, 2, '#9b7650'); g.fillStyle = 'rgba(255,235,200,.22)'; g.fillRect(px + 2, py + 3, 28, 1.2); g.fillRect(px + 2, py + 11, 28, 1.2); break; }
    case 'stone': { shadowAt(g, px + 16, py + 25, 12, 3); rr(g, px + 6, py + 11, 20, 13, 3, f('m2letter') ? '#6c655c' : '#8d857a'); g.fillStyle = 'rgba(255,245,225,.16)'; g.fillRect(px + 8, py + 12.5, 16, 1.5); if (f('m2letter')) { rr(g, px + 9, py + 15, 14, 6, 1.2, '#2a241f', 0.6); } break; }
    case 'stairs': { g.fillStyle = '#8f846f'; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#8f846f' : '#a39780'; g.fillRect(px - 16, py + 8 + i * 6, 64, 6); } break; }
    case 'box': { shadowAt(g, px + 16, py + 25, 9, 2.6); rr(g, px + 8, py + 14, 16, 11, 2, f('invoice') ? '#6f7477' : '#9aa0a3'); rr(g, px + 7.5, py + 13, 17, 3.5, 1.5, '#5f6467', 0.8); break; }
    case 'stall': {
      const cols = [['#c0392b', '#f2e3c0'], ['#2f7f9b', '#f2e3c0'], ['#d4a017', '#f6efd8'], ['#5f8a52', '#f2e3c0']][e.c || 0];
      shadowAt(g, px + 16, py + 28, 18, 3.5);
      rr(g, px, py + 14, 32, 12, 2, '#7a5b3a'); g.fillStyle = 'rgba(255,230,190,.16)'; g.fillRect(px + 2, py + 15.3, 28, 1.2);
      if (e.goods === 'jars') { for (let i = 0; i < 3; i++) { g.fillStyle = '#c9b88a'; g.fillRect(px + 4 + i * 9, py + 12, 6, 8); g.fillStyle = '#3a3330'; g.fillRect(px + 4 + i * 9, py + 16, 6, 4); } }
      else if (e.goods === 'bottles') { for (let i = 0; i < 4; i++) { g.fillStyle = ['#6fae7f', '#d98f6a', '#6fae7f', '#d9c06a'][i]; g.fillRect(px + 4 + i * 7, py + 11, 4, 8); g.fillRect(px + 5 + i * 7, py + 8, 2, 3); } }
      else if (e.goods === 'oil') { for (let i = 0; i < 3; i++) { g.fillStyle = '#b07a2e'; g.beginPath(); g.ellipse(px + 7 + i * 9, py + 16, 4, 5, 0, 0, 7); g.fill(); g.fillStyle = '#5a3a14'; g.fillRect(px + 6 + i * 9, py + 9, 2, 3); } }
      else { g.fillStyle = '#b8c4c8'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(px + 7 + i * 9, py + 18, 4, 2, 0.3, 0, 7); g.fill(); } }
      rr(g, px + 0.5, py + 6, 2.5, 9, 1, '#5e4630', 0.6); rr(g, px + 29, py + 6, 2.5, 9, 1, '#5e4630', 0.6);
      for (let i = 0; i < 4; i++) { g.fillStyle = cols[i % 2]; g.beginPath(); g.moveTo(px - 2 + i * 9, py - 2); g.lineTo(px + 7 + i * 9, py - 2); g.lineTo(px + 7 + i * 9, py + 7); g.arc(px + 2.5 + i * 9, py + 7, 4.5, 0, Math.PI); g.closePath(); g.fill(); }
      g.strokeStyle = PROP_OL; g.lineWidth = 1; g.beginPath(); g.moveTo(px - 2, py + 7); g.lineTo(px - 2, py - 2); g.lineTo(px + 34, py - 2); g.lineTo(px + 34, py + 7); for (let i = 3; i >= 0; i--) g.arc(px + 2.5 + i * 9, py + 7, 4.5, 0, Math.PI); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(px - 1, py - 1, 34, 1.4);
      break; }
    case 'crates': { shadowAt(g, px + 16, py + 27, 15, 3.5); for (const [cx, cy, w, h] of [[2, 10, 14, 16], [16, 14, 14, 12]]) { rr(g, px + cx, py + cy, w, h, 1.6, '#8f6e47'); g.strokeStyle = 'rgba(70,50,30,.6)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(px + cx + 2, py + cy + 2); g.lineTo(px + cx + w - 2, py + cy + h - 2); g.moveTo(px + cx + w - 2, py + cy + 2); g.lineTo(px + cx + 2, py + cy + h - 2); g.stroke(); g.fillStyle = 'rgba(255,235,200,.2)'; g.fillRect(px + cx + 1.5, py + cy + 1.2, w - 3, 1.2); } break; }
    case 'ship': {
      const w = 9 * T, sx = px, sy = py; const rock = SET.reduced ? 0 : Math.sin(t * 1.3) * 1.5;
      g.save(); g.translate(0, rock);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(sx + w / 2, sy + 82, w / 2, 14, 0, 0, 7); g.fill();
      g.fillStyle = '#5a3c26'; g.beginPath(); g.moveTo(sx + 10, sy + 20); g.lineTo(sx + w - 30, sy + 20); g.quadraticCurveTo(sx + w + 4, sy + 46, sx + w - 30, sy + 74); g.lineTo(sx + 10, sy + 74); g.quadraticCurveTo(sx - 4, sy + 47, sx + 10, sy + 20); g.fill();
      g.fillStyle = '#9b7a52'; g.beginPath(); g.moveTo(sx + 18, sy + 28); g.lineTo(sx + w - 36, sy + 28); g.quadraticCurveTo(sx + w - 8, sy + 47, sx + w - 36, sy + 66); g.lineTo(sx + 18, sy + 66); g.quadraticCurveTo(sx + 8, sy + 47, sx + 18, sy + 28); g.fill();
      g.strokeStyle = '#7a5d3e'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(sx + 20, sy + 32 + i * 6); g.lineTo(sx + w - 40, sy + 32 + i * 6); g.stroke(); }
      g.fillStyle = '#e8dcc0'; g.fillRect(sx + 80, sy + 40, 110, 6); g.fillStyle = '#4a3020'; g.beginPath(); g.arc(sx + 135, sy + 43, 6, 0, 7); g.fill();
      g.strokeStyle = '#4a3020'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx + 135, sy + 43); g.lineTo(sx + 135, sy - 6); g.stroke();
      g.fillStyle = '#6b4a8f'; g.beginPath(); g.moveTo(sx + 135, sy - 6); g.lineTo(sx + 156, sy - 1); g.lineTo(sx + 135, sy + 4); g.fill();
      g.fillStyle = '#6d5a43'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(sx + 45 + i * 16, sy + 58, 6, 5, 0, 0, 7); g.fill(); }
      g.restore();
      g.font = 'italic 8px Georgia'; g.fillStyle = 'rgba(240,230,210,.7)'; g.textAlign = 'center'; g.fillText('Morning Gull', sx + w / 2 - 20, sy + 82);
      break; }
    case 'desk': { shadowAt(g, px + 16, py + 28, 19, 3.5); rr(g, px - 2, py + 10, 36, 16, 2.5, '#6b4f34'); g.fillStyle = 'rgba(255,230,190,.16)'; g.fillRect(px, py + 11.5, 32, 1.5); rr(g, px + 6, py + 12, 18, 10, 1, '#efe6cf', 0.7); g.strokeStyle = '#8a7a5a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(px + 15, py + 12.5); g.lineTo(px + 15, py + 21.5); for (let i = 0; i < 3; i++) { g.moveTo(px + 8, py + 14.5 + i * 2.5); g.lineTo(px + 13.5, py + 14.5 + i * 2.5); g.moveTo(px + 16.5, py + 14.5 + i * 2.5); g.lineTo(px + 22, py + 14.5 + i * 2.5); } g.stroke(); break; }
    case 'roster': { g.fillStyle = '#6b4f34'; g.fillRect(px + 2, py + 6, 28, 22); g.fillStyle = '#d8ccb0'; g.fillRect(px + 5, py + 9, 22, 16); g.strokeStyle = '#8a2a20'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(px + 7, py + 12 + i * 4); g.lineTo(px + 25, py + 12 + i * 4); g.stroke(); } break; }
    case 'pipe': { g.fillStyle = '#5f5a52'; g.fillRect(px - 64, py + 10, 96, 8); g.fillStyle = '#3e3a34'; g.fillRect(px - 36, py + 10, 10, 8); g.fillStyle = '#2a2622'; g.fillRect(px - 40, py + 17, 14, 6); break; }
    case 'stain': { const a = revealed(e); if (a <= 0) break; g.globalAlpha = a; const gr = g.createLinearGradient(0, py, 0, py + 64); gr.addColorStop(0, 'rgba(40,52,30,.9)'); gr.addColorStop(1, 'rgba(40,52,30,0)'); g.fillStyle = gr; g.fillRect(px + 4, py + 14, 24, 56); g.fillStyle = 'rgba(120,150,90,.8)'; if (!SET.reduced) g.fillRect(px + 14, py + 18 + (t * 30 % 40), 2, 4); g.globalAlpha = 1; break; }
    case 'exit': { g.fillStyle = 'rgba(255,220,150,.18)'; g.fillRect(px, py, T, T); break; }
    case 'tdoor': {
      if (e.isOpen()) { g.fillStyle = '#2a231d'; g.fillRect(px + 2, py, 28, T); g.fillStyle = '#6b4f34'; g.fillRect(px, py, 3, T); g.fillRect(px + 29, py, 3, T); break; }
      g.fillStyle = '#5a3f28'; g.fillRect(px + 1, py - 2, 30, T + 2); g.strokeStyle = '#3a2818'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(px + 1 + i * 7.5, py - 2); g.lineTo(px + 1 + i * 7.5, py + T); g.stroke(); }
      const lab = e.label || ['I', 'II', 'III', 'IV'][+e.id.slice(-1) - 1] || ''; g.fillStyle = '#e0b45a'; g.font = 'bold ' + (lab.length > 2 ? 8 : 11) + 'px Georgia'; g.textAlign = 'center'; g.fillText(lab, px + 16, py + 14);
      g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(px + 24, py + 22, 2, 0, 7); g.fill(); break; }
    case 'dust': {
      const a = revealed(e); if (a <= 0) break; g.globalAlpha = a * .85; g.fillStyle = 'rgba(214,204,180,.55)'; g.fillRect(px + 2, py + 4, 28, 24);
      g.fillStyle = 'rgba(70,58,46,.8)'; for (const [fx, fy] of [[9, 24], [19, 18], [10, 12], [20, 6]]) { g.beginPath(); g.ellipse(px + fx, py + fy, 2.6, 4, 0, 0, 7); g.fill(); }
      g.globalAlpha = 1; break; }
  }
}

let lastT = 0; let flick = 0;
/* v0.6.6: the intro's picture. Aster at dusk: stars, the sea, the island's lit windows and the Academy on its hill, and
   the two of you on the near cliff with the lantern. Drawn on its own small canvas while the intro is open; still with
   reduced motion. Hidden on very short screens so the text keeps its room. */
function drawIntroArt(t) {
  const c = $('#introArt'); if (!c || c.offsetParent === null) return;
  const g = c.getContext('2d'), W = c.width, H = c.height, still = SET.reduced; if (still && c.dataset.drawn) return; c.dataset.drawn = '1';
  g.setTransform(1, 0, 0, 1, 0, 0);
  const sky = g.createLinearGradient(0, 0, 0, H * 0.62); sky.addColorStop(0, '#1b2140'); sky.addColorStop(0.6, '#5a3d5c'); sky.addColorStop(1, '#d9875a'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) { const x = hash(i, 1, 5) * W, y = hash(i, 2, 5) * H * 0.42, tw = still ? 0.7 : 0.45 + 0.45 * Math.sin(t * (1 + hash(i, 3, 5) * 2) + i); g.fillStyle = 'rgba(255,244,220,' + (tw * (0.4 + hash(i, 4, 5) * 0.6)).toFixed(3) + ')'; g.beginPath(); g.arc(x, y, 0.8 + hash(i, 6, 5) * 1.2, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,236,200,.85)'; g.beginPath(); g.arc(W * 0.82, H * 0.16, 15, 0, 7); g.fill(); g.fillStyle = '#2a2547'; g.beginPath(); g.arc(W * 0.82 + 6, H * 0.16 - 3, 13, 0, 7); g.fill();
  const seaY = H * 0.62, sea = g.createLinearGradient(0, seaY, 0, H); sea.addColorStop(0, '#3b4a6b'); sea.addColorStop(1, '#141a2c'); g.fillStyle = sea; g.fillRect(0, seaY, W, H - seaY);
  for (let i = 0; i < 26; i++) { const x = (hash(i, 7, 5) * W + (still ? 0 : t * 8 * (0.5 + hash(i, 8, 5)))) % W, y = seaY + 6 + hash(i, 9, 5) * (H - seaY - 10); g.strokeStyle = 'rgba(255,200,140,' + (0.12 + 0.18 * (1 - (y - seaY) / (H - seaY))).toFixed(3) + ')'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + hash(i, 10, 5) * 10, y); g.stroke(); }
  // the island: a hill with the Academy, then the town
  g.fillStyle = '#2b2236'; g.beginPath(); g.moveTo(W * 0.18, seaY); g.quadraticCurveTo(W * 0.42, seaY - 92, W * 0.62, seaY - 50); g.quadraticCurveTo(W * 0.8, seaY - 30, W * 0.92, seaY); g.closePath(); g.fill();
  // the Academy as it is now: burned, its roof broken and two columns gone, a thin trail of smoke
  const ax = W * 0.46, ay = seaY - 74; g.fillStyle = "#3a2f45"; g.fillRect(ax - 34, ay + 10, 68, 10);
  g.beginPath(); g.moveTo(ax - 40, ay); g.lineTo(ax - 8, ay - 15); g.lineTo(ax - 2, ay - 6); g.lineTo(ax + 6, ay - 11); g.lineTo(ax + 14, ay - 2); g.lineTo(ax + 18, ay); g.closePath(); g.fill();
  for (const [i, hgt] of [[0, 16], [1, 16], [3, 9], [4, 13]]) g.fillRect(ax - 30 + i * 14, ay + 16 - hgt, 5, hgt);
  for (let i = 0; i < 5; i++) { const p = ((still ? 0.4 : t * 0.07) + i / 5) % 1; g.fillStyle = 'rgba(190,175,190,' + (0.22 * (1 - p)).toFixed(3) + ')'; g.beginPath(); g.arc(ax + 4 + Math.sin(p * 5 + i) * 6 + p * 18, ay - 8 - p * 60, 4 + p * 9, 0, 7); g.fill(); }
  for (let i = 0; i < 16; i++) { const bx = W * 0.24 + i * W * 0.04 + hash(i, 11, 5) * 6, bh = 14 + hash(i, 12, 5) * 18, by = seaY - bh + Math.max(0, Math.abs(i - 7) * 2.5 - 4);
    g.fillStyle = '#251d30'; g.fillRect(bx, by, W * 0.036, seaY - by); g.beginPath(); g.moveTo(bx - 2, by); g.lineTo(bx + W * 0.018, by - 7); g.lineTo(bx + W * 0.038, by); g.fill();
    if (hash(i, 13, 5) > 0.3) { const fl = still ? 1 : 0.8 + 0.2 * Math.sin(t * 3 + i * 2); g.fillStyle = 'rgba(255,200,110,' + (0.85 * fl).toFixed(3) + ')'; g.fillRect(bx + 4, by + 5, 3, 3); if (hash(i, 14, 5) > 0.5) g.fillRect(bx + 11, by + 9, 3, 3); }
    g.fillStyle = 'rgba(255,190,110,.18)'; g.fillRect(bx + 4, seaY + 3 + (hash(i, 15, 5) * 6), 3, 10); }
  // the near cliff, the two of you, and the lantern's glow
  g.fillStyle = '#16121c'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.74); g.quadraticCurveTo(W * 0.16, H * 0.68, W * 0.3, H * 0.82); g.lineTo(W * 0.34, H); g.closePath(); g.fill();
  const lx = W * 0.1 + 21, ly = H * 0.86 - 20, R = 70 + (still ? 0 : Math.sin(t * 7) * 3);
  const glow = g.createRadialGradient(lx, ly, 2, lx, ly, R); glow.addColorStop(0, 'rgba(255,214,140,.55)'); glow.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = glow; g.beginPath(); g.arc(lx, ly, R, 0, 7); g.fill();
  if (S && LOOKS.you && LOOKS.oren) {
    g.save(); g.setTransform(1.9, 0, 0, 1.9, W * 0.1, H * 0.86); personDraw(g, 0, 0, LOOKS.you, 'r', { key: 'a', step: 0, bob: 0, blink: false }, 1); g.restore();
    g.save(); g.setTransform(1.9, 0, 0, 1.9, W * 0.2, H * 0.86); personDraw(g, 0, 0, LOOKS.oren, 'r', { key: 'a', step: 0, bob: still ? 0 : Math.sin(t * 2.2) * 0.45, blink: false }, 1); g.restore();
  }
  g.fillStyle = '#3a2a1c'; g.fillRect(lx - 4, ly - 5, 8, 10); g.fillStyle = 'rgba(255,214,120,' + (still ? 1 : 0.85 + Math.sin(t * 11) * 0.15).toFixed(3) + ')'; g.fillRect(lx - 2.5, ly - 3, 5, 6);
}
/* v0.6.6: a little life in the air. Indoors, dust motes drifting in the lamplight; outdoors on grassy maps, a few petals
   on the breeze; and small dust puffs at the player's feet when walking on stone. Positions come from a hash over a grid
   in the world, so nothing is stored; none of it is drawn with reduced motion or in the dark. */
let puffs = [], puffT = 0;
/* v0.8.6: a livelier world. Pigeons peck on outdoor squares and streets and take off when you come close (back a while
   later); now and then a flock crosses overhead. Decoration only: they block nothing. Off with reduced motion and in the dark. */
function pigeonHomes(m) {
  const near = allEnts().filter((e) => e.map === m.id).map((e) => entPos(e)), out = [];
  for (let y = 0; y < m.H && out.length < 10; y++) for (let x = 0; x < m.W && out.length < 10; x++) {
    const v = m.g[y][x]; if ((v !== 7 && v !== 0) || hash(x, y, 71) > 0.06) continue;
    if (near.some(([ex, ey]) => Math.abs(ex - x) < 2 && Math.abs(ey - y) < 2)) continue;
    const px = x * T + 6 + hash(x, y, 72) * 20, py = y * T + 10 + hash(x, y, 73) * 18;
    out.push({ x: px, y: py, fly: 0, back: 0, dir: 1, ph: hash(x, y, 74) * 6 });
  }
  return out;
}
function drawPigeons(g, t, m, camX, camY) {
  if (SET.reduced || m.dark || !m.amb || m.amb.indoor) return;   // m.amb is set by drawAmbient on the first frame
  if (!m.birds) m.birds = pigeonHomes(m);
  const viewW = vw / zoom, viewH = vh / zoom;
  for (const b of m.birds) {
    if (!b.fly && t > b.back && Math.hypot(S.x - b.x, S.y - 8 - b.y) < 40) { b.fly = t; b.dir = S.x < b.x ? 1 : -1; }
    let x = b.x, y = b.y, k = 0;
    if (b.fly) { k = t - b.fly; if (k > 2) { b.fly = 0; b.back = t + 15; continue; } x += b.dir * k * 70; y -= k * k * 45 + k * 10; }
    else if (t < b.back) continue;
    if (x < camX - 20 || x > camX + viewW + 20 || y < camY - 20 || y > camY + viewH + 20) continue;
    g.save(); g.translate(x, y); g.scale(b.dir < 0 ? -1.35 : 1.35, 1.35);
    if (!b.fly) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(0, 2.6, 4, 1.3, 0, 0, 7); g.fill(); }
    const peck = b.fly ? 0 : Math.max(0, Math.sin(t * 2.2 + b.ph) - 0.6) * 4;
    g.fillStyle = '#8b8e98'; g.beginPath(); g.ellipse(0, 0, 4, 2.6, -0.15, 0, 7); g.fill();
    g.fillStyle = '#6c7182'; g.beginPath(); g.arc(3.4, -2.2 + peck, 1.7, 0, 7); g.fill();
    g.fillStyle = '#d9a441'; g.fillRect(4.8, -2.3 + peck, 1.3, 0.7);
    if (b.fly) { const w = Math.sin(t * 28) * 4; g.strokeStyle = '#7a7e89'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-1, -1); g.lineTo(-4, -3 - w); g.moveTo(1, -1); g.lineTo(3, -3 - w); g.stroke(); }
    g.restore();
  }
}
function drawFlock(g, t, m, camX, camY) {
  if (m.amb.indoor) return;
  const ph = t % 40; if (ph > 14) return;
  const viewW = vw / zoom, x0 = camX - 60 + (viewW + 120) * (ph / 14), y0 = camY + 24 + hash(Math.floor(t / 40), 1, 75) * 40;
  g.strokeStyle = 'rgba(40,36,48,0.55)'; g.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) { const x = x0 - Math.abs(i - 2) * 12, y = y0 + Math.abs(i - 2) * 7 + (i - 2) * 1.5, w = Math.sin(t * 9 + i) * 2.5;
    g.beginPath(); g.moveTo(x - 4, y - 1 - w); g.quadraticCurveTo(x - 1.5, y - 2, x, y); g.quadraticCurveTo(x + 1.5, y - 2, x + 4, y - 1 - w); g.stroke(); }
}
function drawAmbient(g, t, m, camX, camY) {
  if (SET.reduced || m.dark) { puffs = []; return; }
  const viewW = vw / zoom, viewH = vh / zoom, cell = 96;
  if (!m.amb) { const has = (f) => m.g.some((row) => row.some(f)); const ind = !has((v) => v === 1 || v === 2 || v === 6 || v === 8); m.amb = { indoor: ind, grassy: !ind && has((v) => v === 1) }; }
  const indoor = m.amb.indoor, grassy = m.amb.grassy;
  drawFlock(g, t, m, camX, camY);
  if (indoor || grassy) {
    for (let cy = Math.floor(camY / cell); cy <= Math.floor((camY + viewH) / cell); cy++) for (let cx = Math.floor(camX / cell); cx <= Math.floor((camX + viewW) / cell); cx++) {
      const h = hash(cx, cy, 61); if (h > (indoor ? 0.55 : 0.28)) continue;
      const sp = 0.3 + hash(cx, cy, 62) * 0.5, ph = (t * sp * 0.05 + hash(cx, cy, 63)) % 1;
      if (indoor) {
        const x = cx * cell + hash(cx, cy, 64) * cell + Math.sin(t * 0.5 + h * 9) * 10, y = cy * cell + cell - ph * cell * 1.2;
        const a = Math.sin(ph * Math.PI) * 0.55; g.fillStyle = 'rgba(255,226,170,' + a.toFixed(3) + ')'; g.beginPath(); g.arc(x, y, 0.9 + hash(cx, cy, 65) * 0.8, 0, 7); g.fill();
      } else {
        const x = cx * cell + ph * cell * 1.5, y = cy * cell + hash(cx, cy, 64) * cell + Math.sin(t * 1.3 + h * 7) * 6 + ph * 20;
        const a = Math.sin(ph * Math.PI) * 0.75, rot = t * 2 + h * 10; g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = (hash(cx, cy, 66) > 0.5 ? 'rgba(250,236,214,' : 'rgba(244,190,200,') + a.toFixed(3) + ')';
        g.beginPath(); g.ellipse(0, 0, 2.2, 1.1, 0, 0, 7); g.fill(); g.restore();
      }
    }
  }
  // dust at the feet, on stone ground only
  const tile = m.g[Math.floor((S.y - 4) / T)] && m.g[Math.floor((S.y - 4) / T)][Math.floor(S.x / T)];
  if (moving && (tile === 0 || tile === 7 || tile === 9) && t - puffT > 0.28) { puffT = t; puffs.push({ x: S.x + (Math.random() - 0.5) * 6, y: S.y - 1, t0: t }); if (puffs.length > 8) puffs.shift(); }
  puffs = puffs.filter((p) => t - p.t0 < 0.6);
  for (const p of puffs) { const a = 1 - (t - p.t0) / 0.6; g.fillStyle = 'rgba(220,205,180,' + (a * 0.35).toFixed(3) + ')'; g.beginPath(); g.ellipse(p.x, p.y - (1 - a) * 3, 2.5 + (1 - a) * 4, 1.4 + (1 - a) * 2, 0, 0, 7); g.fill(); }
}
/* v0.6.6: the camera follows smoothly (it used to be locked to the player) and is shared by drawing and tapping, so a tap
   always lands where it looks. A jump (a new map, a reload) snaps; reduced motion snaps always. */
const cam = { x: 0, y: 0, map: null, t: 0 };
let hold = null, tapFx = null;
function camera(t) {
  const m = MAPS[S.map], viewW = vw / zoom, viewH = vh / zoom;
  let tx = S.x - viewW / 2, ty = S.y - 20 - viewH / 2;
  tx = m.W * T <= viewW ? (m.W * T - viewW) / 2 : clamp(tx, 0, m.W * T - viewW);
  ty = m.H * T <= viewH ? (m.H * T - viewH) / 2 : clamp(ty, 0, m.H * T - viewH);
  const dt = Math.min(0.1, Math.max(0, t - cam.t)); cam.t = t;
  if (SET.reduced || cam.map !== S.map || Math.hypot(tx - cam.x, ty - cam.y) > 160 || !dt) { cam.x = tx; cam.y = ty; cam.map = S.map; }
  else { const a = 1 - Math.exp(-dt * 9); cam.x += (tx - cam.x) * a; cam.y += (ty - cam.y) * a; if (Math.abs(tx - cam.x) < 0.05) cam.x = tx; if (Math.abs(ty - cam.y) < 0.05) cam.y = ty; }
  return [cam.x, cam.y];
}
/* where a tap sends you: an expanding ring, then a small marker at the destination while you walk; a tap that can't be
   reached gets a brief cross instead of nothing */
function drawTapFx(g, t) {
  if (!tapFx) return;
  const age = t - tapFx.t0;
  if (!tapFx.ok) {
    if (age > 0.6) { tapFx = null; return; }
    const a = 1 - age / 0.6; g.strokeStyle = 'rgba(240,150,120,' + a.toFixed(3) + ')'; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(tapFx.x - 5, tapFx.y - 9); g.lineTo(tapFx.x + 5, tapFx.y + 1); g.moveTo(tapFx.x + 5, tapFx.y - 9); g.lineTo(tapFx.x - 5, tapFx.y + 1); g.stroke(); g.lineCap = 'butt';
    return;
  }
  if (!path && age > 0.5) { tapFx = null; return; }
  if (age < 0.5 && !tapFx.quiet && !SET.reduced) { const a = 1 - age / 0.5; g.strokeStyle = 'rgba(255,214,140,' + (a * 0.9).toFixed(3) + ')'; g.lineWidth = 2; g.beginPath(); g.ellipse(tapFx.x, tapFx.y - 2, 6 + age * 22, 3 + age * 10, 0, 0, 7); g.stroke(); }
  if (path) { const end = path[path.length - 1], pulse = SET.reduced ? 0 : Math.sin(t * 6) * 0.8; g.fillStyle = 'rgba(255,214,140,.35)'; g.beginPath(); g.ellipse(end[0], end[1] - 2, 5.5 + pulse, 2.6 + pulse * 0.4, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,224,160,.8)'; g.lineWidth = 1.2; g.stroke(); }
}
let staticDrawn = null;   // v0.8.8: the title and end screens are cleared once, not every frame
let modalDrawn = null;    // v0.8.9: the world under an open panel is drawn once per canvas size
function render(t) {
  if (modalOpen() && /(^| )(theatre|bridge|arch|cistern|forge)( |$)/.test($('#modal').className)) return;
  // v0.8.9: under any other panel the world is drawn once (and again after a resize), then left still until the panel closes
  if (modalOpen()) { const mk = cv.width + 'x' + cv.height; if (modalDrawn === mk) return; modalDrawn = mk; } else modalDrawn = null;
  if (screen === 'title' || screen === 'end') { if (staticDrawn === screen + ':' + cv.width + 'x' + cv.height) return; staticDrawn = screen + ':' + cv.width + 'x' + cv.height; } else staticDrawn = null;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#14100d'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (screen === 'intro') drawIntroArt(t);
  if (!S || screen !== 'world') return;
  const m = MAPS[S.map]; const b = base(S.map);
  const [camX, camY] = camera(t);
  ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -camX * dpr * zoom, -camY * dpr * zoom);
  pxScale = dpr * zoom;
  ctx.imageSmoothingEnabled = true; ctx.drawImage(b, 0, 0, m.W * T, m.H * T);
  // secret gap
  if (S.map === 'district' && f('secretOpen')) { ctx.fillStyle = '#7a9a58'; ctx.fillRect(11 * T + 6, 3 * T, 20, T); ctx.fillStyle = '#467a3f'; ctx.beginPath(); ctx.arc(11 * T + 4, 3 * T + 16, 6, 0, 7); ctx.arc(11 * T + 28, 3 * T + 16, 6, 0, 7); ctx.fill(); }
  // water shimmer
  // v0.6.6: every visible water tile on every map shimmers (it used to be only Lowmarket's harbor)
  if (!SET.reduced) {
    const x0 = Math.max(0, Math.floor(camX / T)), x1 = Math.min(m.W - 1, Math.floor((camX + vw / zoom) / T)), y0 = Math.max(0, Math.floor(camY / T)), y1 = Math.min(m.H - 1, Math.floor((camY + vh / zoom) / T));
    ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const tt = m.g[y][x]; if (tt !== 2 && tt !== 11) continue;
      for (let k = 0; k < 2; k++) { const sp = 0.5 + hash(x, y, 70 + k), ph = (t * 0.25 * sp + hash(x, y, 72 + k)) % 1, wx = x * T + ph * (T + 8) - 8, wy = y * T + 6 + hash(x, y, 74 + k) * 20;
        ctx.strokeStyle = 'rgba(215,238,250,' + (Math.sin(ph * Math.PI) * (tt === 2 ? 0.32 : 0.18)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 4, wy - 2.5, wx + 8, wy); ctx.stroke(); }
    }
    ctx.lineCap = 'butt';
  }
  drawTapFx(ctx, t);
  drawPigeons(ctx, t, m, camX, camY);
  // entities sorted by y
  const list = [];
  for (const e of allEnts()) { if (e.map !== S.map || !entExists(e)) continue; const [, ey] = entPos(e); list.push([ (ey + (e.h || 1)) * T - (e.kind === 'pipe' || e.kind === 'stain' || e.kind === 'roster' ? 64 : 0), 'e', e]); }
  const showOren = f('introDone') && (!S.hearing);
  if (S.hearing) { if (MIS() >= 2) { const o = MOD().court.oren; oren.x = o[0] * T + 16; oren.y = o[1] * T + 26; } else { oren.x = 18 * T + 16; oren.y = 15 * T + 26; } oren.dir = 'u'; list.push([oren.y, 'o']); }
  else if (showOren) { const k = trail.length - 16; if (k >= 0) { oren.x = trail[k][0]; oren.y = trail[k][1]; oren.dir = trail[k][2]; } else if (!oren.x || oren.map !== S.map) { oren.x = S.x + 22; oren.y = S.y; oren.dir = S.dir; } oren.map = S.map; list.push([oren.y, 'o']); }
  else if (!f('introDone')) { if (MIS() >= 2) { oren.x = S.x + 22; oren.y = S.y; } else { oren.x = 21 * T + 16; oren.y = 8 * T + 26; } oren.dir = 'l'; list.push([oren.y, 'o']); }
  list.push([S.y, 'p']);
  list.sort((a, b2) => a[0] - b2[0]);
  for (const [, k, e] of list) {
    if (k === 'e') drawEnt(ctx, e, t);
    else if (k === 'o') person(ctx, oren.x, oren.y, LOOKS.oren, oren.dir, t, moving && !S.hearing);
    else drawPlayer(t);
  }
  drawAmbient(ctx, t, m, camX, camY);
  // late light
  if (daylit()) {
    const p = dayProgress();
    if (p > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = 'rgba(255,140,60,' + (0.14 * p).toFixed(3) + ')'; ctx.fillRect(0, 0, cv.width, cv.height);
      if (p > 0.5) { ctx.fillStyle = 'rgba(50,25,85,' + (0.34 * (p - 0.5)).toFixed(3) + ')'; ctx.fillRect(0, 0, cv.width, cv.height); }
      ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -camX * dpr * zoom, -camY * dpr * zoom);
    }
  }
  // lantern / darkness
  if (m.dark) {
    const dk = darkCanvas(); const dg = dk.getContext('2d');
    dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalCompositeOperation = 'source-over'; dg.fillStyle = 'rgba(6,5,4,.95)'; dg.fillRect(0, 0, dk.width, dk.height);
    dg.globalCompositeOperation = 'destination-out';
    const sx = (S.x - camX) * zoom * dpr, sy = (S.y - 14 - camY) * zoom * dpr; const R = (lanternRadius() + (SET.reduced ? 0 : Math.sin(t * 9) * 3)) * zoom * dpr;
    const gr = dg.createRadialGradient(sx, sy, R * 0.25, sx, sy, R); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    dg.fillStyle = gr; dg.beginPath(); dg.arc(sx, sy, R, 0, 7); dg.fill();
    const ex = (7 * T + 16 - camX) * zoom * dpr, ey = (10 * T + 10 - camY) * zoom * dpr; const g2 = dg.createRadialGradient(ex, ey, 2, ex, ey, 40 * zoom * dpr); g2.addColorStop(0, 'rgba(0,0,0,.8)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = g2; dg.beginPath(); dg.arc(ex, ey, 40 * zoom * dpr, 0, 7); dg.fill();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(dk, 0, 0);
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -camX * dpr * zoom, -camY * dpr * zoom);
  }
  if (lantern) {
    const R = lanternRadius(); const gr = ctx.createRadialGradient(S.x, S.y - 30, 4, S.x, S.y - 30, R);
    gr.addColorStop(0, 'rgba(255,214,140,.32)'); gr.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(S.x, S.y - 30, R, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
  }
  if (S.hearing) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(70,35,90,.38)'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -camX * dpr * zoom, -camY * dpr * zoom);
    ctx.globalCompositeOperation = 'lighter';
    for (const [lx, ly] of (MIS() >= 2 ? MOD().court.lights : [[13, 9], [25, 9], [13, 16], [25, 16], [19, 9]])) { const g3 = ctx.createRadialGradient(lx * T + 16, ly * T + 16, 2, lx * T + 16, ly * T + 16, 70); g3.addColorStop(0, 'rgba(255,190,100,.35)'); g3.addColorStop(1, 'rgba(255,190,100,0)'); ctx.fillStyle = g3; ctx.beginPath(); ctx.arc(lx * T + 16, ly * T + 16, 70, 0, 7); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
  }
  // prompt
  const pr = $('#prompt');
  const tg = (!D && !modalOpen() && !moving) ? nearestTarget() : null;
  if (tg) {
    let tx2, ty2; if (tg.oren) { tx2 = oren.x; ty2 = oren.y - 46; } else { const [ex, ey] = entPos(tg); tx2 = (ex + (tg.w || 1) / 2) * T; ty2 = ey * T - (tg.kind === 'npc' ? 18 : 2); }
    pr.style.transform = 'translate(' + Math.round((tx2 - camX) * zoom) + 'px,' + Math.round((ty2 - camY) * zoom) + 'px) translate(-50%,-100%)';
    pr.textContent = targetLabel(tg); pr.classList.add('show');
    $('#talkBtn').classList.add('ready'); $('#talkBtn').setAttribute('aria-label', (tg.kind === 'npc' || tg.oren ? 'Talk to ' : tg.enter ? 'Enter ' : 'Look at ') + tg.name);
  } else { pr.classList.remove('show'); $('#talkBtn').classList.remove('ready'); $('#talkBtn').removeAttribute('aria-label'); }
  // Oren's hint marker (its text equivalent is the "Oren pointed" tag in the HUD)
  if (hintMark && !S.hearing) {
    const he = allEnts().find((x) => x.id === hintMark.id);
    if (!he || !entExists(he)) { hintMark = null; updateHud(); }
    else if (he.map === S.map) {
      const [ex, ey] = entPos(he); const cx = (ex + (he.w || 1) / 2) * T, cy = ey * T - (he.kind === 'npc' ? 30 : 10) - (SET.reduced ? 0 : Math.sin(t * 4) * 3);
      ctx.save();   // v0.6.6: a soft glowing teardrop marker instead of a blocky arrow
      const mg = ctx.createRadialGradient(cx, cy, 1, cx, cy, 13); mg.addColorStop(0, 'rgba(255,214,130,.45)'); mg.addColorStop(1, 'rgba(255,214,130,0)'); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd27a'; ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cx, cy + 9); ctx.bezierCurveTo(cx - 3, cy + 4, cx - 7, cy + 1, cx - 7, cy - 3); ctx.arc(cx, cy - 3, 7, Math.PI, 0); ctx.bezierCurveTo(cx + 7, cy + 1, cx + 3, cy + 4, cx, cy + 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(cx, cy - 3, 2.6, 0, 7); ctx.fill(); ctx.restore();
    }
  }
  // lantern hint pulse
  let hint = false;
  if (!lantern) for (const e of allEnts()) { if (e.map !== S.map || !e.hidden) continue; if (e.id === 'owls' && f('secretOpen')) continue; if (e.id === 'owlsq' && f('owlsQ')) continue; if (e.id === 'graffiti' && f('sawGraffiti')) continue; if (e.id === 'stain' && has('seep')) continue; if (e.found && e.found()) continue; const [ex, ey] = entPos(e); if (Math.hypot(ex * T + 16 - S.x, ey * T + 16 - S.y) < 4 * T) hint = true; }
  if (m.dark && !lantern) hint = true;
  $('#lanternBtn').classList.toggle('pulse', hint && !SET.reduced);
  // v0.6.1: soft vignette; darker and warmer at the edges indoors and at dusk
  { ctx.setTransform(1, 0, 0, 1, 0, 0); const W = cv.width, H = cv.height, d = Math.hypot(W, H) / 2;
    if (!vigC || vigC.w !== W || vigC.h !== H) { vigC = { w: W, h: H, g: ctx.createRadialGradient(W / 2, H / 2, d * 0.45, W / 2, H / 2, d) }; vigC.g.addColorStop(0, 'rgba(12,8,4,0)'); vigC.g.addColorStop(1, 'rgba(12,8,4,.46)'); }
    ctx.fillStyle = vigC.g; ctx.fillRect(0, 0, W, H); }
}
let vigC = null;
let darkC = null;
function darkCanvas() { if (!darkC || darkC.width !== cv.width || darkC.height !== cv.height) { darkC = document.createElement('canvas'); darkC.width = cv.width; darkC.height = cv.height; } return darkC; }
function drawPlayer(t) {
  const lk = Object.assign({}, LOOKS.you);
  person(ctx, S.x, S.y, lk, S.dir, t, moving);
  // lantern
  // v0.6.6: a rounded brass lantern with a glass glow, held at the hand (raised above the head when lit)
  const raised = lantern; const lx = S.x + (S.dir === 'l' ? -11 : S.dir === 'u' ? 9 : 11), ly = S.y - (raised ? 44 : 9);
  const fl = SET.reduced ? 1 : 0.85 + Math.sin(t * 11) * 0.15;
  const halo = ctx.createRadialGradient(lx, ly, 1, lx, ly, raised ? 16 : 9); halo.addColorStop(0, 'rgba(255,214,130,' + (raised ? 0.55 * fl : 0.3).toFixed(3) + ')'); halo.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(lx, ly, raised ? 16 : 9, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(lx, ly - 6, 2.6, Math.PI, 0); ctx.stroke();
  rrect(ctx, lx - 4, ly - 5.5, 8, 11, 2.2); ctx.fillStyle = '#7a5a2e'; ctx.fill(); ctx.strokeStyle = 'rgba(40,28,18,.9)'; ctx.lineWidth = 1; ctx.stroke();
  rrect(ctx, lx - 2.6, ly - 3.6, 5.2, 7.2, 1.6); ctx.fillStyle = raised ? 'rgba(255,224,140,' + fl.toFixed(3) + ')' : 'rgba(255,205,120,.8)'; ctx.fill();
  ctx.fillStyle = 'rgba(255,250,220,.85)'; ctx.beginPath(); ctx.ellipse(lx, ly + 0.5, 0.9, 1.8, 0, 0, 7); ctx.fill();
}

/* ---------------- screens ---------------- */
let screen = 'title';
function setScreen(s) {
  screen = s;
  ['title', 'intro', 'end'].forEach((k) => $('#' + k).classList.toggle('open', k === s));
  document.body.classList.toggle('inworld', s === 'world');
}
const MISSION_NAMES = ['', 'The Wells', 'The Market of Promises', 'Temple of Syllogism', 'The Truth Vaults', 'The Grain Docks', 'The Academy Fire', 'The Common House', 'The Last Council'];
const misLabel = (n) => 'Mission ' + n + ' \u00b7 ' + (MISSION_NAMES[n] || '');
function showTitle() {
  setScreen('title'); titleSub();
  if(restoreBlocked){toast(restoreRecordBad?'An interrupted restore left a recovery record that can\u2019t be read. Use the button below to download a copy of it and then discard it.':'An interrupted restore needs recovery. Free some storage and reload before playing. Your recovery copy has been kept.');$('#newBtn').disabled=true;if($('#academyBtn'))$('#academyBtn').disabled=true;}
  const sv = loadSave(), rp = loadReplay();
  $('#continueBtn').hidden = !sv;
  $('#continueBtn').innerHTML = sv ? esc(sv.done ? 'See your ending' : 'Continue as ' + sv.name) + '<small>' + esc(misLabel(sv.mission || 1)) + '</small>' : 'Continue';
  $('#replayBtn').hidden = !(rp || replayList(sv).length);
  { const ab = $('#academyBtn'), as = loadAcademy(); if (ab) ab.innerHTML = as ? 'Return to the Academy<small>' + esc(as.name) + ' \u00b7 ' + as.ac.cardOrder.length + ' of ' + ACADEMY.CARDS.length + ' cards</small>' : 'Enter Lantern Academy<small>' + (sv ? 'Explore, puzzle and collect' : 'Start here: learn the tools first') + '</small>'; }
  $('#newBtn').innerHTML = sv ? 'New game' : 'New game<small>Jump into the story</small>';   // v0.8.10: first-visit hints
  const un = $('#saveNote'); if (un) { un.hidden = restoreBlocked || !savedButUnusable(); un.textContent = 'A saved game was found on this device but couldn\u2019t be read. If you downloaded a save backup, restore it in Settings; starting a new game will replace the unreadable save.'; }
  recoveryDiscardButton();
  backupReminder(sv || as0());
}
function as0() { try { return loadAcademy(); } catch (e) { return null; } }
/* v0.8.8: Safari on iPhone and iPad can erase a site's storage after a week without a visit. Remind, gently, when progress
   exists and no backup has been downloaded in five days; at most once a day. */
const BACKUP_NUDGE_MS = 5 * 864e5;
function backupReminder(has) {
  if (!has || restoreBlocked) return;
  const bn = lsGet(BNKEY) || {}, now = Date.now();
  if (typeof bn.lastBackupAt === 'number' && now - bn.lastBackupAt < BACKUP_NUDGE_MS) return;
  if (typeof bn.nudgedAt === 'number' && now - bn.nudgedAt < 864e5) return;
  bn.nudgedAt = now; lsSet(BNKEY, bn);
  toast(typeof bn.lastBackupAt === 'number' ? 'It has been a while since your last save backup. You can download one in Settings.' : 'Tip: download a save backup in Settings, so your progress is safe if the browser clears its storage.', 'note');
}
/* v0.8.8: an unreadable restore-recovery record would block play for good. Offer to download a copy of it, then discard it. */
function recoveryDiscardButton() {
  const old = $('#discardRecovery'); if (old) old.remove();
  if (!restoreBlocked || !restoreRecordBad) return;
  let raw = null; try { raw = localStorage.getItem(RESTORE_KEY); } catch (e) { return; }
  if (raw === null) return;
  const b = document.createElement('button'); b.id = 'discardRecovery'; b.className = 'btn ghost';
  b.textContent = 'Discard the unreadable recovery record';
  let saved = false;
  b.onclick = () => {
    if (!saved) {
      try {
        const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' })), a = document.createElement('a');
        a.href = url; a.download = 'Lantern-of-Reason-recovery-record-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); let request; a.addEventListener('click', e => { request = e; }, { once: true }); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); if (!request || request.defaultPrevented) throw new Error();
      } catch (e) { toast('The copy could not be downloaded. Nothing has changed.', 'bad'); return; }
      saved = true; b.textContent = 'Copy downloaded. Discard the record and reload';
      toast('A copy of the record was downloaded. Press the button again to discard it and reload.', 'note');
      return;
    }
    try { if (localStorage.getItem(RESTORE_KEY) !== raw) { toast(SAVE_CONFLICT, 'bad'); return; } localStorage.removeItem(RESTORE_KEY); } catch (e) { toast('The record could not be removed. Nothing has changed.', 'bad'); return; }
    location.reload();
  };
  const tb = document.querySelector('#title .tbtns'); if (tb) tb.appendChild(b);
}
/* finished missions of the campaign save, each with its campaign ending and whether a mission-entry snapshot exists */
function recordedTitle(n, key, entry) {
  if (n === 2 && key === 'kept' && entry && entry.flags && !entry.flags.defined) return 'A Promise, Not in Writing';
  return (ENDING_TITLES[n] || {})[key];
}
function replayList(sv) {
  if (!sv) return [];
  const snaps = snapsFor(sv), L = [];
  for (let n = 1; n <= (sv.mission || 1); n++) {
    const done = n < (sv.mission || 1) || sv.done; if (!done) continue;
    const key = n === (sv.mission || 1) ? sv.ending : sv.history && sv.history['m' + n] && sv.history['m' + n].ending;
    L.push({ n, title: recordedTitle(n, key, n === (sv.mission || 1) ? sv : sv.history && sv.history['m' + n]) || '', ok: !!snaps[n] });
  }
  return L;
}
function mayEndReplay() {
  if (S && S.replay && OWN.s === S && OWN.key === RKEY) {
    try { const now = localStorage.getItem(RKEY); if (now === null || now === OWN.raw) return true; } catch (e) { /* refuse */ }
  }
  toast(SAVE_CONFLICT, 'bad'); return false;
}
function openReplayMenu() {
  const viewed = [GKEY, NKEY, RKEY].map(rawOf);
  const sv = loadSave(), rp = loadReplay(), L = replayList(sv);
  let h = '<h2>Replay a mission</h2><p class="sub">A replay starts a finished mission from the moment it began, with the record and notebook you had then. It is saved separately. Nothing you do in a replay changes your campaign, its notebook, its endings or later missions.</p>';
  if (rp) h += '<div class="row btns"><button class="btn primary" id="rpCont">Continue your replay of ' + esc(misLabel(rp.replay)) + '</button></div>';
  h += '<div class="opts">' + L.map((r) => '<button class="choice" data-n="' + r.n + '"' + (r.ok ? '' : ' disabled') + '><span class="ct">' + esc(misLabel(r.n)) + '<small>' +
    esc(r.ok ? 'Your campaign ending: ' + (r.title || 'finished') : 'Replay unavailable: no entry snapshot was found for this mission.') + '</small></span></button>').join('') + '</div>';
  if (rp) h += '<p class="sub small">Starting another replay ends your unfinished replay of Mission ' + rp.replay + '.</p>';
  openModal(h, 'replay');
  const c = $('#rpCont'); if (c) c.onclick = guard(() => { modalOnClose = null; closeModal(); resumeSaved(loadReplay()); });
  document.querySelectorAll('#modalBody .opts .choice').forEach((b) => b.onclick = guard(() => {
    if ([GKEY, NKEY, RKEY].some((key, i) => rawOf(key) !== viewed[i])) { openReplayMenu(); toast(SAVE_CONFLICT, 'bad'); return; }
    startReplay(+b.dataset.n);
  }));

}
function startReplay(n) {
  const sv = loadSave(); const sn = snapsFor(sv)[n]; if (!sn) return;
  const next = JSON.parse(JSON.stringify(sn)); next.replay = n; delete next.resume;
  if (!lsSet(RKEY, next)) { savePrimary('replay',false,'r'+n,true); return; }
  modalOnClose = null; closeModal(); S = next;
  OWN = { key: RKEY, raw: JSON.stringify(next), s: S }; SAVEFAIL.replay = null;

  const M = n >= 2 ? MODS[n] : null;
  const first = 'Replay of ' + misLabel(n) + '. It starts where the mission began. Your campaign is saved separately, and nothing in this replay changes it.';
  startIntro([first].concat(M ? M.intro : INTRO), M ? M.introLast || 'Begin' : 'Go down the hill');
}
function resumeSaved(sv) {
  if (!sv) return; const fixed = REPAIRED.has(sv); S = sv; ownSlot();
  if (fixed) toast('Resumed at the start of this area.', 'note'); if (S.done) { delete S.resume; showEnd(); return; }
  const r = S.resume; delete S.resume; if (S.hearing) S.scene = MIS() >= 2 ? 'court' : 'hearing'; else if (S.scene === 'harbor') S.scene = null; enterWorld(r);
}
/* v0.8.8 (from the Playtest Hub's reset-guard candidate): starting over says what it replaces and can be cancelled; the four
   campaign slots are replaced together with a rollback record; a newer save from another tab stops it, before or during. */
function newGame(fromEnding) {
  let previous;
  try { previous = CAMPAIGN_KEYS.map((k) => localStorage.getItem(k)); }
  catch (e) { toast('Could not read your saved campaign. Check browser storage and try again.', 'bad'); return; }
  if (fromEnding && (OWN.s !== S || OWN.key !== GKEY || OWN.raw !== previous[0])) { toast(SAVE_CONFLICT, 'bad'); return; }
  const replacing = previous.some((raw) => raw !== null);
  const h = '<h2>A new student</h2><label for="nameIn" class="sub">Choose a name for your student (any name you like)</label><input id="nameIn" maxlength="16" value="Ari" autocomplete="off">' +
    (replacing ? '<p class="sub small">Starting over replaces your campaign and mission starting points and ends any saved replay. To keep them, download your backup in Settings first.</p>' : '') +
    '<p id="newGameError" role="alert" hidden></p><div class="row btns"><button class="btn primary" id="nameGo">' + (replacing ? 'Start new campaign' : 'Begin') + '</button><button class="btn" id="nameCancel">Cancel</button></div>';
  openModal(h, 'name');
  const inp = $('#nameIn'), warn = $('#newGameError'); setTimeout(() => { inp.focus(); inp.select(); }, 50);
  const fail = (t) => { warn.textContent = t; warn.hidden = false; };
  const go = () => {
    const next = newState(cleanName(inp.value)), saved = lsGet(GKEY), raw = JSON.stringify(next);
    // the backup copy keeps the last campaign: the main save if it is a campaign, else the existing copy
    const backup = loadable(saved) ? JSON.stringify(repaired(saved)) : (previous[1] === null ? previous[0] : previous[1]);
    try {
      if (!replaceStoredSlots([[GKEY, raw], [BKEY, backup], [RKEY, null], [NKEY, JSON.stringify({ seed: next.seed, snaps: { 1: next } })]], previous)) return fail(SAVE_CONFLICT);
    } catch (e) { return fail(restoreBlocked ? 'The new campaign could not start. Reload to recover the previous save.' : 'The new campaign could not be saved. Your existing progress was kept. Try again.'); }
    clearTimeout(saveTimer); S = next; OWN = { key: GKEY, raw, s: S }; SAVEFAIL.camp = null; SAVEFAIL.backup = null;
    modalOnClose = null; closeModal(); startIntro();
  };
  $('#nameGo').onclick = guard(go); $('#nameCancel').onclick = closeModal; inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); $('#nameGo').click(); } };
}
/* letters (any script), digits, spaces, apostrophes and hyphens; Unicode property escapes need Safari 11.1, so older engines fall back to a plain list */
let NAME_RE = null; try { NAME_RE = new RegExp('[^\\p{L}\\p{N} \'\\-]', 'gu'); } catch (e) { NAME_RE = /[^A-Za-z0-9\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF \'\-]/g; }
function cleanName(v) { return String(v || '').replace(NAME_RE, '').trim().slice(0, 16) || 'Ari'; }
const INTRO = [
  'The city of Aster sits on a bright island in a dark sea. For two hundred years its Academy taught people to reason together.',
  'Last winter, the Academy burned. Master Eudora, your teacher, vanished the same night.',
  'You are {name}, her last student. In the ashes you found her lantern and her unfinished notebook.',
  'Now Lowmarket, the harbor district below the hill, is sick. Tonight at dusk, Councilor Hale of the Civic Renewal will ask the people to expel the Vessari merchants.',
];
let introI = 0; let introList = INTRO; let introLast = 'Go down the hill';
function startIntro(list, last) { introI = 0; introList = list || INTRO; introLast = last || 'Go down the hill'; setScreen('intro'); showIntro(); }
function showIntro() { $('#introText').textContent = fillName(introList[introI]); announce(fillName(introList[introI])); $('#introNext').textContent = introI < introList.length - 1 ? 'Next' : introLast; $('#introDots').innerHTML = introList.map((_, i) => '<i class="' + (i === introI ? 'on' : '') + '"></i>').join(''); }
function introNext() { introI++; if (introI >= introList.length) return introDone(); showIntro(); }
function introDone() { if (!acAfterIntro()) enterWorld(); }

/* the campaign: finishing a mission archives it, the next one starts fresh; notebook, name, Oren and the record carry over */
function summarize() { return { flags: Object.assign({}, S.flags), clues: Object.keys(S.clues), ending: S.ending || (MIS() >= 2 ? MOD().ending() : G.ending()), trust: S.trust, crowd: S.crowd, bond: S.bond, picked: Object.assign({}, S.picked), tm: S.tm }; }
function beginMission(n, skipIntro) {
  if (!skipIntro && locks && !writing) return guard(() => beginMission(n))();
  const M = MODS[n]; if (!M) return;
  const old = S, record = summarize();
  S = Object.assign({}, old, { history: Object.assign({}, old.history) });
  S.history['m' + MIS()] = record;
  Object.assign(S, { mission: n, flags: {}, clues: {}, clueOrder: [], picked: {}, tried: {}, ledger: {}, scene: null, hearing: false, done: false, ending: null,
    crowd: 35, hcrowd: 30, map: M.map, x: M.start.x * T + 16, y: M.start.y * T + 26, dir: M.start.dir || 'u', tm: newTm(), wb: {}, lg: {} });
  delete S.resume;
  S.trust = M.startTrust(); S.purse = M.startPurse ? M.startPurse() : (S.purse || 0);
  if (skipIntro) { // synthetic jump helper, not a player handoff
    save(); snapTake();
  } else {
    // Commit the outgoing ending and incoming entry in the existing four-slot journal.
    let committed = false, conflict = false, raw;
    try {
      const before = CAMPAIGN_KEYS.map(k => localStorage.getItem(k));
      conflict = OWN.s !== old || OWN.key !== GKEY || before[0] !== OWN.raw;
      if (!conflict) {
        raw = JSON.stringify(S);
        const starts = withEntry(JSON.parse(before[3]));
        committed = replaceStoredSlots([[GKEY, raw], [BKEY, JSON.stringify(old)], [RKEY, before[2]], [NKEY, JSON.stringify(starts)]], before);
        conflict = !committed;
      }
    } catch (e) { /* the journal restores any partial writes */ }
    if (!committed) {
      S = old;
      SAVEFAIL.camp = { ctx: saveCtx(), conflict, handoff: true };
      showEnd(); toast(conflict ? SAVE_CONFLICT : saveStatusText(), 'bad'); return;
    }
    clearTimeout(saveTimer); OWN = { key: GKEY, raw, s: S };
    SAVEFAIL.camp = SAVEFAIL.backup = null;
  }
  HINT.at = null; hintMark = null;

  if (skipIntro) enterWorld(); else startIntro(M.intro, M.introLast || 'Begin');
}
function enterWorld(resumeAt) {
  setScreen('world'); lastPhase = null; updateHud(); occDirty = true; trail.length = 0; oren.x = 0; lantern = false; $('#lanternBtn').classList.remove('raised');
  if (resumeAt && NODES[resumeAt]) { if (S.tm) S.tm.resumes++; setTimeout(() => startDialog(resumeAt, resumeAt === 'station.locked' ? openValves : undefined), 400); }
  else if (!f('introDone')) setTimeout(() => startDialog(MIS() >= 2 ? MOD().prefix + 'intro.1' : 'intro.1'), 400);
  else checkTriggers();
}
function fade() { if (SET.reduced) return; const el = $('#fade'); el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 250); }

/* ending */
const ENDINGS = {
  clear: ['The Rope Goes Up', 'The expulsion failed, and the Harbor Pump was closed.'],
  careful: ['Careful Watch', 'The expulsion failed, and Lowmarket boiled its water while the search went on.'],
  long: ['The Long Wait', 'The expulsion failed, but the response didn’t fit the evidence.'],
  divided: ['Divided Square', 'The expulsion passed. The sickness stayed.'],
};
/* every mission's ending titles, for the campaign record and the replay menu (check_content.js checks they match each mission's end screen) */
const ENDING_TITLES = {
  1: { clear: ENDINGS.clear[0], careful: ENDINGS.careful[0], long: ENDINGS.long[0], divided: ENDINGS.divided[0] },
  2: { kept: 'Promises in Writing', costly: 'The Library Waits', vague: 'Clear as Promised', stopgap: 'Sand and Hope' },
  3: { open: 'A Door Left Open', notest: 'Not Established', blamed: 'The Easy Answer' },
  4: { withdrawn: 'Read Aloud', quiet: 'Quietly Withdrawn', stands: 'The Orders Stand' },
  5: { sound: 'An Honest Count', patched: 'Half Measures', banned: 'The Wrong Ban' },
  6: { answered: 'As Far As It Goes', unresolved: 'Smoke', clamor: 'The Old Suspicion' },
  7: { health: 'What It Costs', library: 'The Long Memory', start: 'A Start on Both', deadlock: 'Behind Closed Doors', unkept: 'Promises Unkept' },
  8: { open: 'The Lantern Passed On', none: 'A Reading Room', old: 'The Old Academy', split: 'The Hill Decides' },
};
/* the end screen in a replay: labeled, no hand-off, back to the title instead of a new campaign */
function endButtons(n, hasNext) {
  const bk = '<div class="row btns"><button class="btn ghost" id="endBackup">Download save backup</button></div><p class="sub small">Keep the file outside the browser, so this progress survives if the browser clears its storage.</p>';
  if (S.replay) return '<p class="sub small replaynote">This was a replay. Your campaign is saved separately and hasn\u2019t changed.</p><div class="row btns"><button class="btn primary" id="endTitle">Back to the title</button><button class="btn" id="endNotes">Read your field notes</button></div>' + bk;
  return '<div class="row btns">' + (hasNext ? '<button class="btn primary" id="endNext">Go on to Mission ' + (n + 1) + '</button>' : '') + '<button class="btn" id="endNotes">Read your field notes</button><button class="btn" id="endAgain">Play again from the start</button></div>' + bk;
}
function wireEndButtons() {
  $('#end').scrollTop = 0;
  const failure = SAVEFAIL[slotOf()];
  if (failure && failure.ctx === saveCtx()) {
    const warning = saveStatusText();
    $('#endBody h1').insertAdjacentHTML('afterend', '<p role="alert" class="pmsg bad">' + esc(warning) + '</p>' +
      (!failure.conflict && !failure.handoff && !restoreBlocked ? '<button class="btn" id="endRetry">Try again.</button>' : ''));
    const retry = $('#endRetry'); if (retry) retry.onclick = async () => { const current = S; await save(true); if (S === current) showEnd(); };
    announce(warning);
  }
  const t = $('#endTitle'); if (t) t.onclick = guard(() => {
    if (!mayEndReplay()) return;
    if (!lsDel(RKEY)) { toast('Could not remove the replay save. Try again.', 'bad'); return; }
    S = null; showTitle();
  });
  const a = $('#endAgain'); if (a) a.onclick = () => newGame(true);
  const bk = $('#endBackup'); if (bk) bk.onclick = downloadBackup;
  const h = $('#endBody h1'); if (h) { h.setAttribute('tabindex', '-1'); setTimeout(() => { try { h.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 50); }
}
function campaignRecord() {
  const L = []; for (let n = 1; n <= 8; n++) {
    const entry = n === MIS() ? S : S.history && S.history['m' + n];
    const key = n === MIS() ? (S.ending || (n >= 2 ? MODS[n].ending() : G.ending())) : entry && entry.ending;
    L.push([n, recordedTitle(n, key, entry) || 'Not played']);
  }
  return '<div class="happened record"><h3>' + (S.replay ? 'The campaign record in this replay' : 'Your campaign') + '</h3><ol>' + L.map(([n, t]) => '<li><span>' + esc(misLabel(n)) + '</span> <b>' + esc(t) + '</b></li>').join('') + '</ol></div>';
}
/* v0.8.8: stored playtest answers prefill only for the campaign (seed) that wrote them; older answers without a seed stay stored but are not shown */
function ptMine(a) { return isObj(a) && a.seed === S.seed ? a : {}; }
function showEnd() {
  setScreen('end'); toastQ = []; $('#toast').classList.remove('show');
  if (MIS() >= 2) return showEndMod();
  const [title, sub] = ENDINGS[S.ending || G.ending()];
  const secrets = (f('page') ? 1 : 0) + (f('invoice') ? 1 : 0);
  const prop = { act: 'Close the pump and watch the counts to check yourself', precaution: 'Close the pump as a precaution, keep investigating', cautious: 'Boil water and keep investigating', overclaim: 'Close the pump (claimed as certain)', overreach: 'Close every pump', wait: 'Change nothing' }[f('proposal')] || '—';
  const PK = S.replay ? PRKEY : PKEY; const pt = ptMine(S.replay ? (lsGet(PK) || {}).m1 : lsGet(PK));
  $('#endBody').innerHTML =
    '<p class="kicker">' + (S.replay ? 'Replay \u00b7 ' : '') + 'Mission 1 complete</p><h1>' + esc(title) + '</h1><p class="sub">' + esc(sub) + '</p>' +
    '<div class="happened"><h3>What happened in Lowmarket</h3><ul>' + G.happened().map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' +
    (nextTime().length ? '<div class="happened again"><h3>If you play again</h3><ul>' + nextTime().map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '') +
    '<div class="history"><h3>The real history</h3><p>' + esc(HISTORY_NOTE) + '</p><button class="btn ghost small" id="endSources">Sources and notes</button></div>' +
    '<div class="playtest"><h3>Playtest questions</h3>' +
    '<label>In your own words: why didn’t Councilor Hale’s argument hold up?<textarea id="pt1" rows="3">' + esc(pt.explain || '') + '</textarea></label>' +
    '<label>Did any choice feel like guessing what the writer wanted? Which?<textarea id="pt2" rows="2">' + esc(pt.guessing || '') + '</textarea></label>' +
    '<label>Was exploring fun? What do you want more of?<textarea id="pt3" rows="2">' + esc(pt.more || '') + '</textarea></label>' +
    '<div class="q">Do you want to find out what happens in the next district?<div class="seg" id="ptNext">' + ['Yes', 'Maybe', 'No'].map((v) => '<button data-v="' + v + '" class="' + (pt.next === v ? 'on' : '') + '">' + v + '</button>').join('') + '</div></div>' +
    '<div class="row btns"><button class="btn primary" id="ptSave">Save answers</button><button class="btn" id="ptCopy">Copy results</button></div><p class="sub small" id="ptMsg"></p></div>' +
    endButtons(1, true);
  let nextV = pt.next || '';
  document.querySelectorAll('#ptNext button').forEach((b) => b.onclick = () => { nextV = b.dataset.v; document.querySelectorAll('#ptNext button').forEach((x) => x.classList.toggle('on', x === b)); });
  const collect = () => ({ explain: $('#pt1').value, guessing: $('#pt2').value, more: $('#pt3').value, next: nextV, ending: title, at: new Date().toISOString(), seed: S.seed });
  const store1 = (a) => { if (!S.replay) { const old = lsGet(PKEY); return lsSet(PKEY, isObj(old) && old.seed === S.seed ? Object.assign({}, old, a) : a); } const all = lsGet(PRKEY) || {}; all.m1 = a; lsSet(PRKEY, all); };
  $('#ptSave').onclick = () => { $('#ptMsg').textContent = store1(collect()) ? 'Saved on this device.' : 'Couldn\u2019t save on this device.'; };
  $('#ptCopy').onclick = () => {
    const a = collect(); store1(a);
    const rb = { repair: 'Repair the drain', board: 'Public Case Board', academy: 'Open the lecture room' }[f('rebuild')] || '\u2014';
    const txt = 'Lantern of Reason, Mission 1 ' + (S.replay ? 'replay ' : '') + 'playtest (v' + VERSION + ')\nEnding: ' + title + '\nProposal: ' + prop + '\nRebuild: ' + rb +
      '\nEvidence gathered: ' + S.clueOrder.map((k) => CLUES[k].name).join('; ') + '\nBad-air idea at the market: ' + (f('belief') || 'never came up') + ' | Fire mystery threads: ' + secrets +
      '\n\nWhat happened:\n- ' + G.happened().join('\n- ') + '\n\nPacing: ' + paceText() +
      '\n\nWhy Hale’s argument failed (own words): ' + a.explain + '\nFelt like guessing: ' + a.guessing + '\nExploring / more of: ' + a.more + '\nWant the next district: ' + a.next;
    copyText(txt).then((ok) => { $('#ptMsg').textContent = ok ? 'Copied. Paste it anywhere.' : 'Couldn’t copy automatically. Select the text below and copy it.'; if (!ok) { const ta = document.createElement('textarea'); ta.value = txt; ta.rows = 8; ta.className = 'copybox'; $('#ptMsg').after(ta); ta.select(); } });
  };
  $('#endNotes').onclick = () => openJournal('notes');
  $('#endSources').onclick = () => openSources();
  const nx = $('#endNext'); if (nx) nx.onclick = () => { ac(); beginMission(2); };
  wireEndButtons();
}
function showEndMod() {
  const M = MOD(), n = MIS(), E = M.endInfo(); const PK = S.replay ? PRKEY : PKEY; const pt = ptMine((lsGet(PK) || {})['m' + n]); const nextM = MODS[n + 1];
  $('#endBody').innerHTML =
    '<p class="kicker">' + (S.replay ? 'Replay \u00b7 ' : '') + 'Mission ' + n + ' complete</p><h1>' + esc(E.title) + '</h1><p class="sub">' + esc(E.sub) + '</p>' +
    '<div class="happened"><h3>What happened</h3><ul>' + E.happened.map((x) => '<li>' + esc(fillName(x)) + '</li>').join('') + '</ul></div>' +
    (E.again.length ? '<div class="happened again"><h3>If you play again</h3><ul>' + E.again.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '') +
    (nextM ? '' : campaignRecord()) +
    '<div class="history"><h3>Next</h3><p>' + esc(E.next) + '</p><button class="btn ghost small" id="endSources">Sources and notes</button></div>' +
    '<div class="playtest"><h3>Playtest questions</h3>' +
    '<label>' + esc(M.playtestQ) + '<textarea id="pt1" rows="3">' + esc(pt.explain || '') + '</textarea></label>' +
    '<label>Did any choice feel like guessing what the writer wanted? Which?<textarea id="pt2" rows="2">' + esc(pt.guessing || '') + '</textarea></label>' +
    '<label>Was it fun to explore? What do you want more of?<textarea id="pt3" rows="2">' + esc(pt.more || '') + '</textarea></label>' +
    '<div class="row btns"><button class="btn primary" id="ptSave">Save answers</button><button class="btn" id="ptCopy">Copy results</button></div><p class="sub small" id="ptMsg"></p></div>' +
    endButtons(n, !!nextM);
  const collect = () => ({ explain: $('#pt1').value, guessing: $('#pt2').value, more: $('#pt3').value, ending: E.title, at: new Date().toISOString(), seed: S.seed });
  const store = (a) => { const all = lsGet(PK) || {}; all['m' + n] = a; return lsSet(PK, all); };
  const nx = $('#endNext'); if (nx) nx.onclick = () => { ac(); beginMission(n + 1); };
  $('#ptSave').onclick = () => { $('#ptMsg').textContent = store(collect()) ? 'Saved on this device.' : 'Couldn\u2019t save on this device.'; };
  $('#ptCopy').onclick = () => {
    const a = collect(); store(a);
    const txt = 'Lantern of Reason, Mission ' + n + ' ' + (S.replay ? 'replay ' : '') + 'playtest (v' + VERSION + ')\nOutcome: ' + E.title + (M.copyLine ? '\n' + M.copyLine() : '') +
      '\nEvidence gathered: ' + S.clueOrder.map((k) => CLUES[k].name).join('; ') + '\nEarlier endings: ' + Object.keys(S.history || {}).map((k) => k + ' ' + S.history[k].ending).join(', ') +
      '\n\nWhat happened:\n- ' + E.happened.map(fillName).join('\n- ') + '\n\nPacing: ' + paceText() +
      '\n\n' + M.playtestQ + '\n' + a.explain + '\nFelt like guessing: ' + a.guessing + '\nExploring / more of: ' + a.more;
    copyText(txt).then((ok) => { $('#ptMsg').textContent = ok ? 'Copied. Paste it anywhere.' : 'Couldn\u2019t copy automatically. Select the text below and copy it.'; if (!ok) { const ta = document.createElement('textarea'); ta.value = txt; ta.rows = 8; ta.className = 'copybox'; $('#ptMsg').after(ta); ta.select(); } });
  };
  $('#endNotes').onclick = () => openJournal('notes');
  $('#endSources').onclick = () => openSources();
  wireEndButtons();
}

/* argument workbench: find the unstated premise an argument needs, then judge whether it holds */
function openWorkbench(id) {
  const W = MOD().workbench[id]; let stage = (S.wb && S.wb[id]) || 0; let msg = null; const tried = { 0: [], 1: [] };
  const render = () => {
    const step = stage === 0 ? { ask: W.ask, opts: W.options } : { ask: W.then.ask, opts: W.then.opts };
    const h = '<h2>' + esc(W.title) + '</h2><p class="sub">' + esc(W.intro) + '</p><div class="premises">' +
      W.premises.map((p, i) => '<p><b>' + (i + 1) + '.</b> ' + esc(p) + '</p>').join('') +
      '<p class="gap"><b>' + (W.premises.length + 1) + '.</b> ' + (stage === 0 ? '<i>?</i>' : esc(W.options.find((o) => o.ok).t)) + '</p>' +
      '<p class="concl"><b>So:</b> ' + esc(W.conclusion) + '</p></div>' +
      (stage < 2 ? '<p class="lask">' + esc(step.ask) + '</p><div class="opts">' + step.opts.map((o) => '<button class="choice" data-o="' + o.id + '"' + (tried[stage].includes(o.id) ? ' disabled' : '') + '><span class="ct">' + esc(o.t) + '</span></button>').join('') + '</div>' : '') +
      (msg ? '<p class="pmsg ' + (msg.ok ? 'good' : 'bad') + '">' + esc(msg.t) + '</p>' : '') +
      (stage === 2 ? '<button class="btn primary" id="wbDone">Back to the market</button>' : '');
    openModal(h, 'puzzle workbench');
    document.querySelectorAll('#modalBody .opts .choice').forEach((b) => b.onclick = () => {
      const o = step.opts.find((x) => x.id === b.dataset.o);
      if (!o.ok) { tried[stage].push(o.id); msg = { ok: false, t: o.why }; SFX.wrong(); logReflection('m2.wb', o.t, { tone: 'bad', t: o.why }); render(); return; }
      SFX.good(); msg = { ok: true, t: o.why }; logReflection('m2.wb', o.t, { tone: 'good', t: o.why });
      stage++; S.wb = S.wb || {}; S.wb[id] = stage; W.done(stage); saveSoon(); render();
    });
    const d = $('#wbDone'); if (d) d.onclick = closeModal;
  };
  render();
}

/* logic doors and locks: graded exactly by LOGIC / PROP / KK (content.js), never by a hand-written key */
function openLogic(id) {
  const P = MOD().logic[id]; S.lgTry = S.lgTry || {}; const picked = new Set(); let msg = null; let solved = false; const tried = [];
  const items = LOGIC.items(P), multi = LOGIC.multi(P), yes = P.yes || 'Follows', no = P.no || 'Doesn’t follow';
  const argHtml = () => (P.premises ? '<div class="premises">' + P.premises.map((p, i) => '<p><b>' + (i + 1) + '.</b> ' + esc(p.t) + '</p>').join('') +
    (P.type === 'missing' ? '<p class="gap"><b>' + (P.premises.length + 1) + '.</b> <i>?</i></p>' : '') +
    (P.conclusion ? '<p class="concl"><b>So:</b> ' + esc(P.conclusion.t.replace(/^So,? /, '')) + '</p>' : '') + '</div>' : '') +
    (P.said ? '<div class="premises">' + P.said.map((x) => '<p><b>' + esc(x.who || x.by) + ':</b> “' + esc(x.t) + '”</p>').join('') + '</div>' : '');
  const success = (why, summary) => {
    solved = true; P.done(); SFX.door(); save(); announce(why + ' ' + (P.opened || 'The door swings open.'));
    openModal('<h2>' + esc(P.title) + '</h2>' + argHtml() + '<p class="pmsg good">' + esc(why) + '</p>' + (summary || '') + '<p class="sub">' + esc(P.opened || 'The door swings open.') + '</p><button class="btn primary" id="lgDone">' + esc(P.goLabel || 'Go through') + '</button>', 'puzzle logic');
    $('#lgDone').onclick = closeModal;
    if (!isTouch) { $('#lgDone').focus(); $('#lgDone').scrollIntoView({block: 'nearest'}); }
  };
  const wrongMsg = (said, t) => { msg = { ok: false, t }; SFX.wrong(); S.lgTry[id] = (S.lgTry[id] || 0) + 1; logReflection(MOD().prefix + 'lg', said, { tone: 'bad', t }); save(); };
  const label = (it) => it.t;
  const render = () => {
    if (solved) return;
    let body;
    if (multi) body = '<div class="opts">' + items.map((it) => '<button class="choice tog' + (picked.has(it.id) ? ' on' : '') + '" aria-pressed="' + picked.has(it.id) + '" data-o="' + it.id + '"><span class="ct">' + esc(label(it)) + '</span></button>').join('') + '</div><button class="btn primary" id="lgCheck">' + esc(P.checkLabel || 'Try the door') + '</button>';
    else body = '<div class="opts">' + items.map((it) => '<button class="choice' + (it.d ? ' clue' : '') + '" data-o="' + it.id + '"' + (tried.includes(it.id) ? ' disabled' : '') + '>' + (it.d ? '<b>' + esc(it.t) + '</b><span>' + esc(it.d) + '</span>' : '<span class="ct">' + esc(it.t) + '</span>') + '</button>').join('') + '</div>';
    openModal('<h2>' + esc(P.title) + '</h2><p class="sub">' + esc(P.intro) + '</p>' + argHtml() + (P.ask ? '<p class="lask">' + esc(P.ask) + '</p>' : '') + body + (msg ? '<p class="pmsg ' + (msg.ok ? 'good' : 'bad') + '" role="status">' + esc(msg.t) + '</p>' : ''), 'puzzle logic');
    document.querySelectorAll('#modalBody .opts .choice').forEach((b) => b.onclick = () => {
      const k = b.dataset.o, it = items.find((x) => x.id === k);
      if (multi) { if (picked.has(k)) picked.delete(k); else picked.add(k); b.classList.toggle('on', picked.has(k)); b.setAttribute('aria-pressed', String(picked.has(k))); const pm = $('#modalBody .pmsg'); if (pm) pm.remove(); msg = null; return; }
      if (LOGIC.right(P, it)) { logReflection(MOD().prefix + 'lg', it.t, { tone: 'good', t: it.why }); return success(it.why); }
      tried.push(k); wrongMsg(it.t, it.why); render();
    });
    if (msg) {
      const feedback = $('#modalBody .pmsg');
      feedback.tabIndex = -1; feedback.focus(); feedback.scrollIntoView({block: 'nearest'});
    }
    const ck = $('#lgCheck');
    if (ck) ck.onclick = () => {
      const want = new Set(items.filter((it) => LOGIC.right(P, it)).map((it) => it.id));
      const extra = items.find((it) => picked.has(it.id) && !want.has(it.id));
      const missing = items.some((it) => want.has(it.id) && !picked.has(it.id));
      if (!extra && !missing) {
        const sum = '<ul class="lgsum">' + items.map((it) => '<li><b>' + esc(want.has(it.id) ? yes : no) + ':</b> ' + esc(it.t) + '<br><span>' + esc(it.why) + '</span></li>').join('') + '</ul>';
        logReflection(MOD().prefix + 'lg', P.title, { tone: 'good', t: 'You chose exactly these: ' + items.filter((it) => want.has(it.id)).map((it) => '“' + it.t + '”').join(' and ') + '.' });
        return success(P.solvedLine || 'Exactly what follows, and nothing more.', sum);
      }
      if (extra) wrongMsg(extra.t, extra.why);
      else if (!picked.size) { msg = { ok: false, t: 'Choose the ones you think are right first.' }; }
      else wrongMsg('Too few chosen at ' + P.title, P.tooFew || 'Everything you chose does follow, but something else must follow too. Read the premises together again.');
      render();
    };
  };
  render();
}

function openSources() {
  openModal('<h2>Sources and notes</h2><p class="sub">The game’s places, people and numbers are invented. Where it leans on history or on how reasoning works, these are the sources, and how each was checked.</p>' +
    SOURCES.map((x) => '<div class="card"><p><b>' + esc(x.t) + '</b></p><p class="sub">Used for: ' + esc(x.use) + '</p><p class="sub small">' + esc(x.status) + '</p></div>').join(''), 'about');
}
function nextTime() {
  const L = [];
  if (!f('lanternTalk')) L.push('Eudora\u2019s lantern flickers when someone says something slippery. Try raising it in the middle of a conversation.');
  if (G.evidence() !== 'strong') L.push('There was more to find before the hearing. Who stayed well, and where does the Harbor Pump\u2019s water come from?');
  if (!f('halePromised')) L.push('One line of Hale\u2019s speech is a promise that can be checked. Hold him to it.');
  if (!(f('page') && f('invoice'))) L.push('The ruins on the hill are hiding more about the night the Academy burned.');
  if (!f('ledgerLent') && !(has('water') && has('firstcase'))) L.push('Sabine\u2019s ledger can be sorted more than one way.');
  return L.slice(0, 3);
}
function paceText() {
  const t = S.tm; if (!t) return 'not recorded';
  const m = (x) => Math.round(x / 60);
  const total = t.walk + t.talk + t.menu + t.idle;
  const TAB = { evidence: 'Evidence', notes: 'Field notes', back: 'Looking back', eudora: 'Eudora\u2019s pages', tasks: 'Tasks' };
  return 'played ' + m(total) + ' min (walking ' + m(t.walk) + ', in conversation ' + m(t.talk) + ', journal and puzzles ' + m(t.menu) + ', standing still ' + m(t.idle) + '). ' +
    'Reached the hearing after ' + m(t.toHearing) + ' min. Longest stretch with nothing new: ' + Math.max(1, Math.round(Math.max(t.gap, t.since) / 60)) + ' min. ' +
    'Evidence shown that answered: ' + (t.shown || 0) + ', that missed: ' + (t.missed || 0) + '. ' + (MIS() === 1 ? 'Ledger readings that missed: ' + (t.ledgerMiss || 0) + '. ' : '') + 'Lantern raised in conversation: ' + (f('lanternTalk') ? 'yes' : 'no') + '. ' +
    'Hints asked from Oren: ' + t.hints + '. Journal tabs opened: ' + (Object.keys(TAB).map((k) => TAB[k] + ' ' + (t.tabs[k] || 0)).join(', ')) + '. Resumed from a save mid-scene: ' + t.resumes + '.';
}
function stat(l, v) { return '<div class="stat"><b>' + esc(String(v)) + '</b><span>' + esc(l) + '</span></div>'; }
function copyText(t) {
  return new Promise((res) => {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => res(true), () => res(fallback()));
    else res(fallback());
    function fallback() { try { const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; } }
  });
}

/* ---------------- wiring ---------------- */
function titleSub() {
  const n = Object.keys(MODS).length + 1, el = document.querySelector('.tsub'); if (!el) return;
  el.textContent = n >= 8 ? 'An Academy to explore, and a campaign in eight missions' : 'A campaign in eight missions \u00b7 Missions 1\u2013' + n + ' playable';
}
/* ---------------- Lantern Academy (v0.7.0) ----------------
   Its own save slot (AKEY). A state is a normal game state with academy: true, mission 9 and an `ac` record:
   ac.skills[skill][stage] (show, guide, practice, apply), ac.cards[id] (time earned), ac.cardOrder, ac.benches[id]
   (index of the next step to do), ac.started. The campaign save is only ever read here (for the Lantern's pieces). */
const AC_STAGES = ['show', 'guide', 'practice', 'apply'];
/* the named milestones G.acSet may record (tests/academy_content.js checks every G.acSet call in academy.js is listed here) */
const AC_MILESTONES = ['socfriend'];
const AC_STAGE_NAMES = { show: 'Shown', guide: 'Guided', practice: 'Practised', apply: 'Applied' };
function acNew() { return { skills: {}, cards: {}, cardOrder: [], benches: {}, done: {}, started: false }; }
function academyOk(s) {
  if (!isObj(s) || s.v !== 1 || s.academy !== true || s.map !== 'academy' || typeof s.x !== 'number' || typeof s.y !== 'number' || !isObj(s.flags) || !isObj(s.ac)) return false;
  const a = s.ac; if (!isObj(a.skills) || !isObj(a.cards) || !Array.isArray(a.cardOrder) || !isObj(a.benches) || (a.done !== undefined && !isObj(a.done))) return false;
  return a.cardOrder.every((c) => typeof c === 'string' && ACADEMY.CARDS.some((k) => k.id === c));
}
function loadAcademy() { if (restoreBlocked) return null; const a = lsGet(AKEY); return academyOk(a) ? a : null; }
function acState() { return S && S.academy ? S.ac : null; }
function acEarn(card, skill, stage) {
  const a = acState(); if (!a) return;
  if (skill) { a.skills[skill] = a.skills[skill] || {}; a.skills[skill][stage] = true; }
  if (card && !a.cards[card]) {
    a.cards[card] = Date.now(); a.cardOrder.push(card);
    const c = ACADEMY.CARDS.find((k) => k.id === card);
    if (c) { SFX.clue(); slamCard('New card', c.name); toast('Card added to your album: ' + c.name + '.', 'clue'); }
  }
  save();
}
function slamCard(kind, name) {
  const el = $('#slam'); if (!el) return; const k = el.querySelector('.slam-k'); if (k) k.textContent = kind; $('#slamName').textContent = name;
  el.className = ''; void el.offsetWidth; el.className = 'on'; setTimeout(() => { el.className = ''; }, 1100);
}
function acBenchDone(id) { const a = acState(); if (!a) return false; for (const W of Object.values(ACADEMY.WORKSHOPS)) for (const b of W.benches) if (b.id === id) return (a.benches[id] || 0) >= b.steps.length; return false; }
function acWorkshopDone(wid) { const W = ACADEMY.WORKSHOPS[wid]; return !!W && W.benches.every((b) => acBenchDone(b.id)); }
/* the Lantern's pieces: one per finished campaign mission, read from the campaign save, never written */
let acPiecesCache = null;
function acPieces() {
  const sv = loadSave(), out = [];
  for (let n = 1; n <= 8; n++) out.push(!!(sv && ((sv.history && sv.history['m' + n]) || ((sv.mission || 1) === n && sv.done))));
  acPiecesCache = out; return out;
}
Object.assign(G, {
  acHas: (id) => { const a = acState(); return !!(a && a.cards[id]); },
  /* small named milestones that aren't cards (v0.7.1: Socrates' second conversation); older saves have no `done` yet */
  acFlag: (id) => { const a = acState(); return !!(a && a.done && a.done[id]); },
  acSet: (id) => { const a = acState(); if (!a || !AC_MILESTONES.includes(id)) return; a.done = isObj(a.done) ? a.done : {}; a.done[id] = true; save(); },
  acDone: (id) => (id === 'theatre' ? theatreDone() : ACADEMY.WORKSHOPS[id] ? acWorkshopDone(id) : acBenchDone(id)),
  acTheatre: () => { setTimeout(() => openTheatre(), 0); },
  /* v0.8.0: Hob's bridge is the counterexample bench, played outdoors; it resumes at the bench's next step */
  acBridge: () => { brFrom = 'world'; setTimeout(() => { const b = bridgeBench(), a = acState(); if (a) openBridge('argument', b, acBenchDone(b.id) ? 0 : (a.benches[b.id] || 0)); }, 0); },
  acEarn: (card, skill, stage) => acEarn(card, skill, stage),
  acWorkshop: (id) => { pendingAfter = null; setTimeout(() => openWorkshop(id), 0); },
  acMap: () => { pendingAfter = () => openAcademyMap(); },
  acGate: () => { setTimeout(() => openGate(), 0); },
});

/* entering: from the title. A new student gives a name (the campaign's name is offered), sees two intro pages, and
   arrives in the square with Oren. */
const ACADEMY_INTRO = [
  'Since the fire, the Academy of Aster has stood half empty. Oren has an idea: rebuild it as a place where anyone can come to argue, puzzle and ask questions.',
  'Some halls are open already. Wander, talk to people, try the workshops. When you are ready for a real adventure, the Adventure Gate leads to Lowmarket, where the wells have gone bad.',
];
function startAcademy() {
  const viewed = rawOf(AKEY);
  const ex = loadAcademy();
  if (ex) { enterAcademy(ex); return; }
  const sv = loadSave(), nm0 = sv && sv.name ? sv.name : 'Ari';
  const h = '<h2>Lantern Academy</h2><label for="nameIn" class="sub">Choose a name for your student (any name you like)</label><input id="nameIn" maxlength="16" value="' + esc(nm0) + '" autocomplete="off"><div class="row btns"><button class="btn primary" id="nameGo">Enter the Academy</button></div>' +
    '<p class="sub small">The Academy keeps its own progress. Your story campaign is not changed.</p>';
  openModal(h, 'name');
  const inp = $('#nameIn'); setTimeout(() => { inp.focus(); inp.select(); }, 50);
  const go = () => {
    if (rawOf(AKEY) !== viewed) { closeModal(); showTitle(); toast(SAVE_CONFLICT, 'bad'); return; }
    const nm = cleanName(inp.value); modalOnClose = null; closeModal();
    const st = newState(nm); const [sx, sy] = ACADEMY.start;
    Object.assign(st, { academy: true, mission: 9, map: 'academy', x: sx * T + 16, y: sy * T + 26, dir: 'u', flags: { introDone: true }, ac: acNew() });
    S = st; ownSlot(); save();
    startIntro(ACADEMY_INTRO, 'Walk into the square');
  };
  $('#nameGo').onclick = guard(go); inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); $('#nameGo').click(); } };
}
/* a bench finished in an older version, but left without pressing Finish, gave no card */
function acOwedCards() {
  const a = acState(); if (!a) return;
  for (const W of Object.values(ACADEMY.WORKSHOPS)) for (const b of W.benches) if (b.card && !a.cards[b.card] && acBenchDone(b.id)) { a.cards[b.card] = Date.now(); a.cardOrder.push(b.card); }
}
function enterAcademy(st) {
  S = st; ownSlot(); delete S.resume; acPieces(); acOwedCards(); enterWorld();
  if (!S.ac.started) { S.ac.started = true; save(); setTimeout(() => { if (!D && !modalOpen()) startDialog('ac.start'); }, 450); }
}
/* the campaign's intro ends in finishIntro(); for the Academy the same intro screen ends in the square */
function acAfterIntro() { if (S && S.academy) { enterAcademy(S); return true; } return false; }

/* ---------- the album: cards, skills and the Lantern ---------- */
function openAlbum() {
  const a = acState(); if (!a) return;
  const cards = ACADEMY.CARDS.map((c) => {
    const got = !!a.cards[c.id];
    return '<li class="accard' + (got ? ' got' : '') + '"><div class="ack">' + esc(got ? c.kind : '?') + '</div><b>' + esc(got ? c.name : (c.hidden ? 'A hidden card' : c.name)) + '</b>' +
      (got ? '<p>' + esc(c.text) + '</p><p class="actool"><span>Use it:</span> ' + esc(c.tool) + '</p>' : '<p class="achow">' + esc(c.how) + '</p>') + '</li>';
  }).join('');
  const sk = Object.entries(ACADEMY.SKILLS).filter(([, v]) => !v.later).map(([id, v]) => {
    const st = a.skills[id] || {};
    return '<li><b>' + esc(v.name) + '</b> <span class="sub small">' + esc(v.where) + '</span><span class="acstages">' +
      AC_STAGES.map((g) => '<i class="' + (st[g] ? 'on' : '') + '" aria-label="' + AC_STAGE_NAMES[g] + (st[g] ? ': done' : ': not yet') + '">' + AC_STAGE_NAMES[g] + '</i>').join('') + '</span></li>';
  }).join('');
  const n = a.cardOrder.length;
  openModal('<h2>Your album</h2><p class="sub">' + n + ' of ' + ACADEMY.CARDS.length + ' cards. Cards are tools: each one says how to use it.</p><ul class="acalbum">' + cards + '</ul>' +
    '<h3>Skills</h3><p class="sub small">Each skill is taught in four steps: shown, guided, practised, then applied on your own.</p><ul class="acskills">' + sk + '</ul>' + lanternHtml() +
    '<h3>Save backup</h3><p class="sub small">Download your Academy and campaign progress, and keep the file outside the browser.</p><button id="albumBackup" class="btn">Download save backup</button>', 'album');
  const ab = $('#albumBackup'); if (ab) ab.onclick = downloadBackup;
}
function lanternHtml() {
  const p = acPiecesCache || acPieces(), n = p.filter(Boolean).length;
  return '<h3>The Lantern of the Eight Adventures</h3><p class="sub small">Each adventure in the story campaign you finish lights one piece. ' + n + ' of 8 lit.</p><div class="aclantern" role="img" aria-label="' + n + ' of 8 lantern pieces lit">' +
    p.map((on, i) => '<span class="' + (on ? 'on' : '') + '" title="Adventure ' + (i + 1) + '"></span>').join('') + '</div>';
}

/* ---------- the map: every place, one tap to go there ---------- */
const AC_PLACES = [
  { id: 'fountain', name: 'The square and fountain', at: [14, 13] },
  { id: 'socrates', name: 'Socrates’ Square', at: [5, 12], note: 'Socrates and Dion' },
  { id: 'hob', name: 'Hob’s bridge', at: [12, 17], note: 'the Bridge of Always, by the pond' },
  { id: 'argdoor', name: 'The Argument Workshop', at: [6, 7], note: 'Mira’s four benches' },
  { id: 'theatre', name: 'The Strawman Theatre', at: [15, 7], note: 'Juno, Pip and Bram on stage' },
  { id: 'dedoor', name: 'The Deduction Hall', at: [23, 7], note: 'Imani’s seating puzzles' },
  { id: 'gate', name: 'The Adventure Gate', at: [14, 19], note: 'the story campaign' },
  { id: 'forgedoor', name: 'The Symbolic Logic Forge', at: [26, 14], note: 'Petra’s links and chains' },
  { id: 'lab', name: 'The Evidence Laboratory', at: [26, 20], later: true },
  { id: 'garden', name: 'The Paradox Garden', at: [5, 14], later: true },
];
function openAcademyMap() {
  openModal('<h2>Map of the Academy</h2><p class="sub">Tap a place to go straight there.</p><div class="opts">' +
    AC_PLACES.map((p) => '<button class="choice" data-go="' + p.id + '"><b>' + esc(p.name) + '</b>' + (p.later ? '<small>Opening later. You can visit the door.</small>' : p.note ? '<small>' + esc(p.note) + '</small>' : '') + '</button>').join('') + '</div>', 'acmap');
  document.querySelectorAll('#modalBody [data-go]').forEach((b) => b.onclick = () => {
    const p = AC_PLACES.find((x) => x.id === b.dataset.go); modalOnClose = null; closeModal();
    path = null; S.x = p.at[0] * T + 16; S.y = p.at[1] * T + 26; S.dir = 'u'; trail.length = 0; occDirty = true; save(); announce('You walk to ' + p.name + '.');
  });
}

/* ---------- the Adventure Gate: the Lantern, what each adventure draws on, and the way into the campaign ---------- */
/* each skill's state for the Gate: learned (applied on your own), started, ready to study now, or opening in a later version */
function acSkillState(id) {
  const a = acState(), k = ACADEMY.SKILLS[id], st = (a && a.skills[id]) || {};
  if (st.apply) return 'learned';
  if (k.later) return 'later';
  return AC_STAGES.some((g) => st[g]) ? 'started' : 'ready';
}
const AC_STATE_LABEL = { learned: '\u2713 learned', started: 'started', ready: 'ready to study', later: 'opens later' };
function skillChip(id) {
  const k = ACADEMY.SKILLS[id], st = acSkillState(id);
  return '<li class="acsk2 ' + st + '"><span class="acskn">' + esc(k.name) + '</span><span class="acskst">' + AC_STATE_LABEL[st] + (st === 'ready' || st === 'started' ? ' \u00b7 ' + esc(k.where) : '') + '</span></li>';
}
function openGate() {
  const a = acState(); if (!a) return; acPieces();
  const sv = loadSave(), nextN = !sv ? 1 : sv.done ? ((sv.mission || 1) >= 8 ? 0 : (sv.mission || 1) + 1) : (sv.mission || 1);
  const ids = Object.keys(ACADEMY.SKILLS), by = (st) => ids.filter((id) => acSkillState(id) === st);
  const learned = by('learned'), study = by('started').concat(by('ready')), later = by('later');
  const group = (title, list, empty) => '<div class="acprep"><h4>' + title + '</h4>' + (list.length ? '<ul class="acsk2s">' + list.map(skillChip).join('') + '</ul>' : '<p class="sub small">' + empty + '</p>') + '</div>';
  const adv = (ad) => '<li><b>' + ad.n + '. ' + esc(ad.name) + '</b>' + (acPiecesCache[ad.n - 1] ? ' <span class="acdone">\u2713 piece lit</span>' : '') + '<ul class="acsk2s">' + ad.skills.map(skillChip).join('') + '</ul></li>';
  const next = nextN ? ACADEMY.ADVENTURES[nextN - 1] : null;
  const nextHtml = next ? '<div class="acnext"><div class="acnexth">' + (sv ? 'Your next adventure' : 'Your first adventure') + '</div><b>' + next.n + '. ' + esc(next.name) + '</b>' +
    '<p class="sub small">Skills that help here (' + next.skills.filter((id) => acSkillState(id) === 'learned').length + ' of ' + next.skills.length + ' learned):</p><ul class="acsk2s">' + next.skills.map(skillChip).join('') + '</ul></div>' : '<div class="acnext"><div class="acnexth">The campaign is finished</div><p class="sub small">You can replay any adventure from the title.</p></div>';
  const go = sv ? '<button class="btn primary" id="gateGo">Continue the story campaign<small>' + esc(misLabel(sv.mission || 1)) + '</small></button>' : '<button class="btn primary" id="gateNew">Begin the story campaign</button>';
  openModal('<h2>The Adventure Gate</h2><p class="sub">Beyond the gate is the story of Lowmarket. What you practise in the Academy helps there: the people you meet make claims you will need to take apart and test. Nothing is locked. Go whenever you like.</p>' +
    nextHtml + '<div class="row btns">' + go + '<button class="btn" id="gateStay">Stay in the Academy</button></div>' +
    '<h3>Your preparation</h3>' + group('Learned', learned, 'Nothing yet. Finish a bench in a workshop to learn its skill.') + group('Ready to study now', study, 'You have studied everything that is open.') +
    group('Opening in a later version', later, '') + lanternHtml() +
    '<details class="acall"><summary>All eight adventures and their skills</summary><ul class="acadv">' + ACADEMY.ADVENTURES.map(adv).join('') + '</ul></details>', 'gate');
  $('#gateStay').onclick = () => { modalOnClose = null; closeModal(); };
  const leave = guard((then) => { if (!save(true)) return; modalOnClose = null; closeModal(); dropDialog(); S = null; then(); });
  if ($('#gateGo')) $('#gateGo').onclick = () => leave(() => resumeSaved(loadSave()));
  if ($('#gateNew')) $('#gateNew').onclick = () => leave(() => { showTitle(); newGame(); });
}

/* ---------- workshops ---------- */
let WS = null;   // the open workshop: { wid, bench, step, ... }
function hostFace(sp) {
  const c = document.createElement('canvas'); c.width = 88; c.height = 88; c.className = 'achost'; c.setAttribute('aria-hidden', 'true');
  const lk = LOOKS[sp]; if (!lk) return c; const g = c.getContext('2d'), k = c.width / 33; g.setTransform(k, 0, 0, k, c.width / 2, c.height / 2 + 24 * k);
  personDraw(g, 0, 0, Object.assign({}, lk, { kid: false }), 'd', { key: 'f', step: 0, bob: 0, blink: false }, 1); return c;
}
function openWorkshop(wid) {
  const W = ACADEMY.WORKSHOPS[wid]; if (!W || !acState()) return;
  WS = { wid }; SFX.door();
  const a = acState();
  const list = W.benches.map((b, i) => {
    const done = acBenchDone(b.id), at = a.benches[b.id] || 0;
    return '<button class="choice acbench' + (done ? ' done' : '') + '" data-b="' + i + '"><b>' + esc(b.title) + '</b><small>' + (done ? 'Done. Card: ' + esc((ACADEMY.CARDS.find((c) => c.id === b.card) || {}).name || '') + '. Do it again any time.' : at ? 'Step ' + (at + 1) + ' of ' + b.steps.length + ': carry on where you left off' : b.steps.length + ' steps') + (b.place ? ' ' + esc(b.place) : '') + '</small></button>';
  }).join('');
  openModal('<div class="achead"></div><h2>' + esc(W.title) + '</h2><p class="sub">' + esc(W.welcome) + '</p><div class="opts">' + list + '</div><div class="row btns"><button class="btn" id="wsLeave">Leave the ' + (W.leave || (wid === 'argument' ? 'Workshop' : 'Hall')) + '</button></div>', 'workshop');
  $('#modalBody .achead').appendChild(hostFace(W.host));
  document.querySelectorAll('#modalBody .acbench').forEach((b) => b.onclick = () => { brFrom = 'workshop'; const bench = W.benches[+b.dataset.b]; const at = acBenchDone(bench.id) ? 0 : (a.benches[bench.id] || 0); runStep(wid, bench, at); });
  $('#wsLeave').onclick = () => { WS = null; modalOnClose = null; closeModal(); };
  modalOnClose = () => { WS = null; };
}
function stageOf(st, i) { return i === 0 ? 'show' : st.apply ? 'apply' : st.guided ? 'guide' : 'practice'; }
/* a step is finished: its stage is earned and the bench remembers where you are (saved at once) */
function stepMark(bench, i) {
  const a = acState(), st = bench.steps[i];

  if ((a.benches[bench.id] || 0) < i + 1) a.benches[bench.id] = i + 1;
  if (i + 1 >= bench.steps.length) a.benches[bench.id] = bench.steps.length;
  // One save contains the accepted answer, position and any new card together.
  acEarn(i + 1 >= bench.steps.length ? bench.card : null, bench.skill, stageOf(st, i));

}
function stepDone(wid, bench, i) {
  stepMark(bench, i);
  if (i + 1 >= bench.steps.length) return finishBench(wid, bench);
  runStep(wid, bench, i + 1);
}
function finishBench(wid, bench) {
  const W = ACADEMY.WORKSHOPS[wid], c = ACADEMY.CARDS.find((k) => k.id === bench.card), outdoors = !!bench.place && brFrom === 'world';
  openModal('<div class="achead"></div><h2>' + esc(bench.title) + ': done</h2><p class="sub">You saw it shown, did it with help, practised it, and then used it on a new problem on your own.</p>' +
    (c ? '<div class="accard got big"><div class="ack">' + esc(c.kind) + '</div><b>' + esc(c.name) + '</b><p>' + esc(c.text) + '</p><p class="actool"><span>Use it:</span> ' + esc(c.tool) + '</p></div>' : '') +
    '<div class="row btns"><button class="btn primary" id="wsBack">' + (outdoors ? 'Back to the Academy' : 'Back to the ' + esc(W.title.replace(/^The /, ''))) + '</button></div>', 'workshop');
  $('#modalBody .achead').appendChild(hostFace(outdoors ? 'hob' : W.host));
  if (c) acEarn(c.id);
  $('#wsBack').onclick = () => { if (outdoors) { WS = null; modalOnClose = null; closeModal(); } else openWorkshop(wid); };
}
function stepShell(wid, bench, i, body) {
  const W = ACADEMY.WORKSHOPS[wid], st = bench.steps[i], stage = stageOf(st, i);
  const dots = bench.steps.map((s2, j) => '<i class="' + (j < i ? 'done' : j === i ? 'now' : '') + '" aria-hidden="true"></i>').join('');
  openModal('<div class="achead"></div><p class="acstage"><span>' + esc(bench.title) + '</span> · ' + esc({ show: 'Watch', guide: 'With help', practice: 'Practise', apply: 'On your own' }[stage]) + ' · step ' + (i + 1) + ' of ' + bench.steps.length + '</p><div class="acdots">' + dots + '</div>' +
    '<p class="achostline">' + esc(st.t) + '</p>' + body + '<p class="pmsg" id="wsMsg" role="status" hidden></p><div class="row btns" id="wsBtns"></div>', 'workshop');
  $('#modalBody .achead').appendChild(hostFace(W.host));
  const btns = $('#wsBtns');
  const out = document.createElement('button'); out.className = 'btn'; out.textContent = 'Leave this bench'; out.onclick = () => openWorkshop(wid); btns.appendChild(out);
  return btns;
}
function wsMsg(ok, t) { const m = $('#wsMsg'); m.hidden = false; m.className = 'pmsg ' + (ok ? 'good' : 'bad'); m.textContent = t; announce(t); if (ok) SFX.good(); else SFX.wrong(); }
function primaryBtn(btns, label, fn, id) { const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = label; if (id) b.id = id; b.onclick = fn; btns.insertBefore(b, btns.firstChild); if (!isTouch) b.focus(); return b; }
function runStep(wid, bench, i) {
  WS = { wid, bench: bench.id, step: i };
  const st = bench.steps[i];
  ({ show: stepShow, tag: stepTag, counter: stepPick, pick: stepPick, valid: stepValid, world: stepPick, demo: stepDemo, grid: stepGrid, bridge: openBridge, arch: openArch, cistern: openCistern, forge: openForge })[st.kind](wid, bench, i, st);
}
const ROLE_NAMES = { premise: 'Premise', conclusion: 'Conclusion', neither: 'Neither' };
function sentenceHtml(sents, roles, opts) {
  return '<div class="premises acsents">' + sents.map((x, j) => {
    const r = roles[j];
    return opts && opts.buttons ? '<button class="acsent' + (r ? ' r-' + r : '') + '" data-j="' + j + '"' + (x.given ? ' disabled' : '') + '><span class="acrole">' + (r ? ROLE_NAMES[r] : 'Tap to mark') + '</span>' + esc(x.t) + '</button>'
      : '<p class="acsent' + (r ? ' r-' + r : '') + '"><span class="acrole">' + (r ? ROLE_NAMES[r] : '') + '</span>' + esc(x.t) + '</p>';
  }).join('') + '</div>';
}
function stepShow(wid, bench, i, st) {
  let f = 0;
  const draw = () => {
    let body = '';
    if (st.sentences) {
      const shown = st.reveal ? st.reveal[Math.min(f, st.reveal.length - 1)] : (f >= 1 ? ['conclusion', 'premise'] : ['conclusion']);
      body += sentenceHtml(st.sentences, st.sentences.map((x) => (shown.includes(x.role) ? x.role : null)));
    }
    body += '<p class="acframe">' + esc(st.frames[f]) + '</p>';
    const btns = stepShell(wid, bench, i, body); announce(st.frames[f]);
    if (f + 1 < st.frames.length) primaryBtn(btns, 'Next', () => { f++; draw(); }, 'wsNext');
    else primaryBtn(btns, 'Got it', () => stepDone(wid, bench, i), 'wsNext');
  };
  draw();
}
function stepTag(wid, bench, i, st) {
  const roles = st.sentences.map((x) => (x.given ? x.role : null)), cycle = st.sentences.some((x) => x.role === 'neither') ? ['premise', 'conclusion', 'neither'] : ['premise', 'conclusion'];
  const btns = stepShell(wid, bench, i, sentenceHtml(st.sentences, roles, { buttons: true }) + (st.guided ? '<p class="sub small achint">' + esc(st.hint) + '</p>' : ''));
  const wire = () => document.querySelectorAll('#modalBody .acsent').forEach((b) => b.onclick = () => {
    const j = +b.dataset.j, cur = roles[j]; roles[j] = cycle[(cycle.indexOf(cur) + 1) % cycle.length];
    b.className = 'acsent r-' + roles[j]; b.querySelector('.acrole').textContent = ROLE_NAMES[roles[j]]; b.setAttribute('aria-label', ROLE_NAMES[roles[j]] + ': ' + st.sentences[j].t);
  });
  document.querySelectorAll('#modalBody .acsent').forEach((b) => b.setAttribute('aria-label', (roles[+b.dataset.j] ? ROLE_NAMES[roles[+b.dataset.j]] : 'Not marked') + ': ' + st.sentences[+b.dataset.j].t + '. Tap to change.'));
  wire();
  let tries = 0;
  primaryBtn(btns, 'Check', () => {
    if (roles.some((r) => !r)) return wsMsg(false, 'Mark every sentence first.');
    const wrong = st.sentences.findIndex((x, j) => x.role !== roles[j]);
    if (wrong < 0) {
      const rem = st.sentences.filter((x) => x.role === 'neither');
      wsMsg(true, 'Right: ' + quoted(st.sentences.find((x) => x.role === 'conclusion').t) + ' is the conclusion.' + (rem.length ? ' ' + rem.map((x) => (x.why || '“' + x.t + '” is a remark.')).join(' ') : ' The others are its premises.'));
      swapToNext(wid, bench, i); return;
    }
    tries++;
    const w = st.sentences[wrong], help = st.guided || tries >= 2;
    wsMsg(false, 'Not quite: look again at ' + quoted(w.t) + (/[.!?]$/.test(w.t) ? '' : '.') + (help ? ' ' + (w.why && tries >= (st.guided ? 2 : 3) ? w.why : st.hint) : ''));
  }, 'wsCheck');
}
/* a sentence quoted inside feedback, without the comma or semicolon it had inside its argument */
function quoted(t) { return '\u201c' + String(t).replace(/[,;]\s*$/, '') + '\u201d'; }
function swapToNext(wid, bench, i) {
  stepMark(bench, i);
  const c = $('#wsCheck'); if (c) c.remove();
  document.querySelectorAll('#modalBody .acsent, #modalBody .choice, #modalBody .acv').forEach((b) => { b.disabled = true; });
  const last = i + 1 >= bench.steps.length;
  primaryBtn($('#wsBtns'), last ? 'Finish' : 'Next', () => last ? finishBench(wid, bench) : runStep(wid, bench, i + 1), 'wsNext');
}
/* one right answer among options, graded by the step's own rule: a counterexample test, a model check, or the authored strawman verdict */
function optionRight(st, o) {
  if (st.kind === 'counter') return ACL.isCounter(st.claim, o.v);
  if (st.kind === 'world') return ACL.breaksArgument(st.terms, st.f.p, st.f.c, o.people);
  return !!o.ok;
}
function stepPick(wid, bench, i, st) {
  const arg = st.premises ? '<div class="premises">' + st.premises.map((p, j) => '<p><b>' + (j + 1) + '.</b> ' + esc(p) + '</p>').join('') + '<p class="concl"><b>So:</b> ' + esc(st.conclusion) + '</p></div>' : '';
  const btns = stepShell(wid, bench, i, arg + (st.guided ? '<p class="sub small achint">' + esc(st.hint) + '</p>' : '') + '<div class="opts">' + st.options.map((o, j) => '<button class="choice" data-o="' + j + '">' + esc(o.t) + '</button>').join('') + '</div>');
  let tries = 0;
  document.querySelectorAll('#modalBody .choice[data-o]').forEach((b) => b.onclick = () => {
    const o = st.options[+b.dataset.o];
    if (optionRight(st, o)) { b.classList.add('right'); wsMsg(true, o.why); swapToNext(wid, bench, i); return; }
    tries++; b.disabled = true; b.classList.add('tried'); wsMsg(false, o.why + (tries >= 2 && !st.guided ? ' ' + st.hint : ''));
  });
  void btns;
}
function stepValid(wid, bench, i, st) {
  const ans = st.items.map(() => null);
  const body = (st.guided ? '<p class="sub small achint">' + esc(st.hint) + '</p>' : '') + st.items.map((it, j) => '<div class="acvitem"><div class="premises">' + it.premises.map((p, k) => '<p><b>' + (k + 1) + '.</b> ' + esc(p) + '</p>').join('') + '<p class="concl"><b>So:</b> ' + esc(it.conclusion) + '</p></div>' +
    '<div class="acvbtns" role="group" aria-label="Argument ' + (j + 1) + '"><button class="acv" data-j="' + j + '" data-a="1" aria-pressed="false">Must be true</button><button class="acv" data-j="' + j + '" data-a="0" aria-pressed="false">Doesn’t have to be</button></div><p class="sub small acvwhy" id="acvw' + j + '" hidden></p></div>').join('');
  const btns = stepShell(wid, bench, i, '<p class="lask">If the premises were true, would the conclusion have to be true?</p>' + body);
  document.querySelectorAll('#modalBody .acv').forEach((b) => b.onclick = () => {
    const j = +b.dataset.j; ans[j] = b.dataset.a === '1';
    document.querySelectorAll('#modalBody .acv[data-j="' + j + '"]').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
  });
  primaryBtn(btns, 'Check', () => {
    if (ans.some((x) => x === null)) return wsMsg(false, 'Answer each one first.');
    let bad = 0;
    st.items.forEach((it, j) => {
      const valid = LOGIC.valid(it.terms, it.f.p, it.f.c);
      const w = $('#acvw' + j); w.hidden = false;
      if (ans[j] === valid) { w.textContent = '✓ ' + it.why; w.className = 'sub small acvwhy good'; }
      else { bad++; w.textContent = 'Look again at this one.' + (st.guided ? ' Could the premises be true and the conclusion false?' : ''); w.className = 'sub small acvwhy bad'; }
    });
    if (!bad) { wsMsg(true, 'All right. Valid means the steps hold; it says nothing yet about whether the premises are true.'); swapToNext(wid, bench, i); }
    else wsMsg(false, bad === 1 ? 'One of them isn’t right yet.' : bad + ' of them aren’t right yet.');
  }, 'wsCheck');
}

/* ---------- the seating grid: rows are people, columns are seats. A cell is open, crossed out, or the person's seat. ----------
   Demonstrations draw ACL.possible after each clue. Practice is checked against ACL.possible (exact deduction) or, when the
   step asks for a solution, against ACL.arrangementOk: never against a stored answer. */
function gridHtml(pz, cells, upto, opts) {
  const n = pz.people.length, live = !!(opts && opts.live);
  const clues = '<ol class="acclues">' + pz.clues.map((c, j) => '<li class="' + (j < upto ? 'used' : '') + '">' + esc(c.t) + '</li>').join('') + '</ol>';
  let t = '<div class="acgridwrap"><table class="acgrid" role="grid" aria-label="Seating grid: rows are people, columns are seats 1 to ' + n + '"><thead><tr><th scope="col"><span class="sr-only">Person</span></th>';
  for (let s = 1; s <= n; s++) t += '<th scope="col">Seat ' + s + '</th>';
  t += '</tr></thead><tbody>';
  pz.people.forEach((p, r) => {
    t += '<tr><th scope="row">' + esc(p) + '</th>';
    for (let s = 1; s <= n; s++) {
      const v = cells[p][s], sym = v === 'x' ? '✕' : v === 'o' ? '●' : '', lab = p + ', seat ' + s + ': ' + (v === 'x' ? 'ruled out' : v === 'o' ? 'sits here' : 'still possible');
      t += '<td>' + (live ? '<button class="acc ' + (v || '') + '" data-p="' + esc(p) + '" data-s="' + s + '" data-r="' + r + '" aria-label="' + esc(lab) + '">' + sym + '</button>' : '<span class="acc ' + (v || '') + '" role="img" aria-label="' + esc(lab) + '">' + sym + '</span>') + '</td>';
    }
    t += '</tr>';
  });
  return clues + t + '</tbody></table></div>';
}
/* cells from the exact possibilities: a person with one seat left is placed there */
function cellsFrom(pz, poss) {
  const c = {}; for (const p of pz.people) { c[p] = {}; for (let s = 1; s <= pz.people.length; s++) c[p][s] = poss[p].includes(s) ? (poss[p].length === 1 ? 'o' : '') : 'x'; } return c;
}
/* ---------------- The Seating Bench (v0.8.4) ----------------
   The Deduction Hall's puzzles on a real bench: a stage above the grid shows five numbered seats; whoever the grid seats
   (exactly one ● in their row) walks over and sits, everyone else waits in front. Each clue card has a lamp, computed by
   ACL.seatOk from the people seated so far: holds (everyone it names is seated and it is true), broken, or can't tell yet.
   Lamps are live while Imani shows and in the guided step; when practising and on your own they light only at Check, so the
   bench never replaces the reasoning (the grading is unchanged). The canvas is decorative; the grid stays the controls. */
let DH = null;
const DH_LAMP = { holds: '✓ holds', broken: '✕ broken', open: 'can’t tell yet' };
function dhLook(name) {
  let h = 7; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  const pick = (a, k) => a[(h >> k) % a.length];
  return { robe: pick(['#c4553f', '#3f6fa8', '#6a8f3e', '#8a5aa8', '#c48a2a', '#2f8a8a'], 0), trim: pick(['#f4d58a', '#dfe8f2', '#f1e0a6'], 2),
    skin: pick(['#e2b48e', '#7a4a32', '#c48a64', '#a86e4a', '#f0c9a4'], 3), hair: pick(['#5a2e1a', '#16100c', '#c9a24e', '#7a7068', '#a8402a'], 5) };
}
const cluePeople = (c) => (c.at || c.notAt ? [(c.at || c.notAt)[0]] : c.end || c.notEnd ? [c.end || c.notEnd] : c.rightOf || c.leftOfAny || c.nextTo || c.notNextTo);
/* who is seated: a person with exactly one ● whose seat nobody else claims */
function dhSeated(pz, cells) {
  const n = pz.people.length, pos = {}, taken = {};
  for (const p of pz.people) { const s = []; for (let k = 1; k <= n; k++) if (cells[p][k] === 'o') s.push(k); if (s.length === 1) { pos[p] = s[0]; taken[s[0]] = (taken[s[0]] || 0) + 1; } }
  for (const p of Object.keys(pos)) if (taken[pos[p]] > 1) delete pos[p];
  return pos;
}
function clueLamp(c, pos, n) { return cluePeople(c).every((p) => pos[p]) ? (ACL.seatOk(c, pos, n) ? 'holds' : 'broken') : 'open'; }
const dhStageHtml = () => '<div class="dhstage"><canvas id="dhCv" aria-hidden="true"></canvas></div>';
function dhStart(pz, cells, live, upto) {
  const keep = DH && DH.pz === pz ? DH.who : null;
  if (DH) cancelAnimationFrame(DH.raf);
  DH = { pz, cells, live, upto, reveal: false, raf: 0, wob: -9e9, lamps: {},
    who: keep || pz.people.map((p, j) => ({ p, look: dhLook(p), x: (j + 0.5) / pz.people.length, seat: 0 })) };
  dhRefresh(true); DH.raf = requestAnimationFrame(dhLoop);
}
function dhRefresh(quiet) {
  if (!DH) return; const pz = DH.pz, n = pz.people.length, pos = dhSeated(pz, DH.cells);
  for (const w of DH.who) w.seat = pos[w.p] || 0;
  const show = DH.live || DH.reveal; let broke = null;
  document.querySelectorAll('#modalBody .acclues li').forEach((li, j) => {
    // a clue not yet in use never lights
    const c = pz.clues[j], st = show && j < DH.upto ? clueLamp(c, pos, n) : null; let l = li.querySelector('.aclamp');
    if (!l) { l = document.createElement('b'); l.className = 'aclamp'; li.appendChild(l); }
    l.className = 'aclamp' + (st ? ' l-' + st : ''); l.textContent = st ? DH_LAMP[st] : '';
    if (st === 'broken' && DH.lamps[j] !== 'broken') broke = c;
    DH.lamps[j] = st;
  });
  if (broke && !quiet) { DH.wob = performance.now(); SFX.bad(); announce('This seating breaks a clue: ' + broke.t); }
}
function dhLoop(now) {
  const c = $('#dhCv'); if (!DH || !c) { if (DH) DH.raf = 0; return; }
  DH.raf = requestAnimationFrame(dhLoop);
  const r = c.parentNode.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2.5), W = Math.min(2400, Math.max(10, Math.round(r.width * d))), H = Math.min(600, Math.max(10, Math.round(r.height * d)));
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const g = c.getContext('2d'), u = H / 140, red = SET.reduced, t = now / 1000, n = DH.pz.people.length;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round';
  // the Hall: a stone wall, a window of light, a wooden floor
  const wall = g.createLinearGradient(0, 0, 0, H); wall.addColorStop(0, '#5f6f5a'); wall.addColorStop(1, '#8e9a7c'); g.fillStyle = wall; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,236,170,.18)'; g.beginPath(); g.moveTo(W * 0.62, 0); g.lineTo(W * 0.8, 0); g.lineTo(W * 0.95, H * 0.8); g.lineTo(W * 0.7, H * 0.8); g.closePath(); g.fill();
  const fy = H * 0.8; g.fillStyle = '#8a6a44'; g.fillRect(0, fy, W, H - fy);
  // the bench: five numbered seats; it wobbles once when a seating breaks a clue
  const age = (now - DH.wob) / 1000, wob = !red && age < 0.6 ? Math.sin(age * 40) * 3 * u * (1 - age / 0.6) : 0;
  const bx0 = W * 0.06, bx1 = W * 0.94, sw = (bx1 - bx0) / n, by = H * 0.6;
  g.save(); g.translate(wob, 0);
  rr(g, bx0, by - 30 * u, bx1 - bx0, 9 * u, 3 * u, '#9b6b3c', 1.3 * u);
  const seatX = (s) => bx0 + (s - 0.5) * sw;
  // seated people sit behind the seat plank
  // each person eases toward their seat, or back to their own place in front
  for (const w of DH.who) { const tx = w.seat ? seatX(w.seat) / W : (DH.pz.people.indexOf(w.p) + 0.5) / n; w.x += red ? tx - w.x : (tx - w.x) * 0.12; }
  const pos = (w) => w.x * W;
  for (const w of DH.who) if (w.seat) brDrawWho(g, { kind: 'person', look: w.look }, pos(w) - wob, by + 2 * u, u * 0.95, t, { dir: 'd' });
  for (let s = 1; s <= n; s++) { rr(g, seatX(s) - sw / 2 + 2 * u, by - 1 * u, sw - 4 * u, 10 * u, 2.5 * u, '#b98248', 1.3 * u);
    g.fillStyle = '#3a2a18'; g.font = 'bold ' + Math.round(9 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(s), seatX(s), by + 4.5 * u); }
  for (const x of [bx0 + 6 * u, bx1 - 6 * u]) rr(g, x - 3 * u, by + 9 * u, 6 * u, fy - by - 8 * u, 1.5 * u, '#7a5230', 1.1 * u);
  g.restore();
  // everyone not yet seated waits in front, with a name plate
  g.font = 'bold ' + Math.round(8 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const w of DH.who) {
    const x = pos(w), y = w.seat ? by + 2 * u : H * 0.99, top = w.seat ? by - 42 * u : H * 0.99 - 44 * u;
    if (!w.seat) brDrawWho(g, { kind: 'person', look: w.look }, x, y, u * 0.95, t, { dir: 'd' });
    const tw = g.measureText(w.p).width; rr(g, x - tw / 2 - 3 * u, top - 6 * u, tw + 6 * u, 11 * u, 2.5 * u, w.seat ? '#f8d982' : '#f3ead2', 1 * u);
    g.fillStyle = '#2a2018'; g.fillText(w.p, x, top - 0.5 * u);
  }
}
function stepDemo(wid, bench, i, st) {
  let k = 0;
  const draw = () => {
    const poss = ACL.possible(st.puzzle, k + 1), cells = cellsFrom(st.puzzle, poss);
    const btns = stepShell(wid, bench, i, dhStageHtml() + gridHtml(st.puzzle, cells, k + 1) + '<p class="acframe">' + esc(st.narration[k]) + '</p>');
    dhStart(st.puzzle, cells, true, k + 1);
    announce(st.narration[k]);
    if (k + 1 < st.narration.length) primaryBtn(btns, 'Next clue', () => { k++; draw(); }, 'wsNext');
    else primaryBtn(btns, 'Got it', () => stepDone(wid, bench, i), 'wsNext');
  };
  draw();
}
function stepPuzzle(bench, i) { for (let j = i; j >= 0; j--) { const p = bench.steps[j].puzzle; if (p && p !== 'same') return p; } return null; }
function stepGrid(wid, bench, i, st) {
  const pz = stepPuzzle(bench, i), n = pz.people.length;
  const cells = st.given ? cellsFrom(pz, ACL.possible(pz, st.given)) : cellsFrom(pz, Object.fromEntries(pz.people.map((p) => [p, pz.people.map((_, j) => j + 1)])));
  const locked = {}; if (st.given) for (const p of pz.people) for (let s = 1; s <= n; s++) if (cells[p][s]) locked[p + s] = true;
  const btns = stepShell(wid, bench, i, dhStageHtml() + gridHtml(pz, cells, st.given || 0, { live: true }) + '<p class="sub small achint">Tap a cell once to cross it out, twice to seat the person there, a third time to clear it.' + (st.given ? ' Cells already filled from the clues used so far stay as they are.' : '') + ' Arrow keys move between cells.</p>' + (st.guided ? '<p class="sub small achint">' + esc(st.hint) + '</p>' : ''));
  const label = (p, s) => p + ', seat ' + s + ': ' + (cells[p][s] === 'x' ? 'ruled out' : cells[p][s] === 'o' ? 'sits here' : 'still possible');
  document.querySelectorAll('#modalBody .acc').forEach((b) => {
    const p = b.dataset.p, s = +b.dataset.s;
    if (locked[p + s]) { b.disabled = true; b.classList.add('given'); }
    b.onclick = () => { const v = cells[p][s]; cells[p][s] = v === '' ? 'x' : v === 'x' ? 'o' : ''; b.className = 'acc ' + cells[p][s]; b.textContent = cells[p][s] === 'x' ? '✕' : cells[p][s] === 'o' ? '●' : ''; b.setAttribute('aria-label', label(p, s)); SFX.blip(); dhRefresh(); };
    b.onkeydown = (e) => {
      const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!d) return; e.preventDefault();
      let r = +b.dataset.r, c = s;
      for (let tries = 0; tries < 30; tries++) { r = (r + d[0] + n) % n; c = ((c - 1 + d[1] + n) % n) + 1; const nb = document.querySelector('#modalBody .acc[data-r="' + r + '"][data-s="' + c + '"]'); if (nb && !nb.disabled) { nb.focus(); return; } if (!d[0] && false) break; }
    };
  });
  dhStart(pz, cells, !!st.guided, st.solve ? pz.clues.length : st.target);
  let tries = 0;
  const help = () => st.guided || tries >= (st.apply ? 2 : 1);   // help fades: always with help, after one miss practising, after two on your own
  primaryBtn(btns, 'Check', () => {
    if (DH && !DH.reveal) { DH.reveal = true; dhRefresh(true); }   // practising and on your own, the lamps light only now
    if (st.solve) {
      const pos = {}; let bad = '';
      for (const p of pz.people) { const seats = []; for (let s = 1; s <= n; s++) if (cells[p][s] === 'o') seats.push(s); if (seats.length !== 1) { bad = bad || p; continue; } pos[p] = seats[0]; }
      if (bad) return wsMsg(false, 'Seat everyone first: tap a cell twice to seat a person. ' + bad + ' has ' + (Object.values(cells[bad]).filter((v) => v === 'o').length ? 'more than one seat.' : 'no seat yet.'));
      if (new Set(Object.values(pos)).size !== n) return wsMsg(false, 'Two people are in the same seat.');
      if (ACL.arrangementOk(pz, pos)) { wsMsg(true, 'Every clue holds, and because each step followed from the clues, this is the only arrangement that works. Solved.'); swapToNext(wid, bench, i); return; }
      tries++;
      const broken = pz.clues.find((c) => !ACL.seatOk(c, pos, n));
      return wsMsg(false, 'Not yet: this breaks a clue: “' + broken.t + '”' + (help() ? ' ' + st.hint : ''));
    }
    const poss = ACL.possible(pz, st.target);
    let wrongX = null, missing = null;
    for (const p of pz.people) for (let s = 1; s <= n; s++) {
      const ok = poss[p].includes(s);
      if (ok && cells[p][s] === 'x' && !wrongX) wrongX = [p, s];
      if (!ok && cells[p][s] !== 'x' && !missing) missing = [p, s];
    }
    if (!wrongX && !missing) { wsMsg(true, 'Exactly right: the clues so far rule out those seats and no others.'); swapToNext(wid, bench, i); return; }
    tries++;
    if (wrongX) return wsMsg(false, 'Careful: the clues don’t rule out ' + wrongX[0] + ' in seat ' + wrongX[1] + ' yet.' + (help() ? ' ' + st.hint : ''));
    wsMsg(false, 'There’s still a seat the clues rule out. ' + (help() ? st.hint : 'Look at the clue you’re using now.'));
  }, 'wsCheck');
}

/* ---------- drawing the Academy's own props ---------- */
function drawAcademyEnt(g, e, px, py, t) {
  if (e.kind === 'portal') {
    if (e.id === 'gate') {
      shadowAt(g, px + 16, py + 30, 22, 4);
      rr(g, px - 14, py - 14, 8, 44, 2.5, '#8d857a'); rr(g, px + 38, py - 14, 8, 44, 2.5, '#8d857a');
      g.strokeStyle = '#8d857a'; g.lineWidth = 7; g.beginPath(); g.arc(px + 16, py - 10, 26, Math.PI, 0); g.stroke(); g.strokeStyle = PROP_OL; g.lineWidth = 1; g.beginPath(); g.arc(px + 16, py - 10, 29.5, Math.PI, 0); g.stroke();
      const gl = 0.35 + (SET.reduced ? 0 : Math.sin(t * 2) * 0.12); const gr = g.createRadialGradient(px + 16, py + 6, 2, px + 16, py + 6, 30);
      gr.addColorStop(0, 'rgba(255,214,140,' + gl.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gr; g.fillRect(px - 8, py - 30, 48, 62);
      return true;
    }
    const gl = 0.25 + (SET.reduced ? 0 : Math.sin(t * 2.2 + px) * 0.08);
    g.fillStyle = 'rgba(255,220,150,' + gl.toFixed(3) + ')'; g.beginPath(); g.ellipse(px + 16, py + 26, 15, 5, 0, 0, 7); g.fill();
    return true;
  }
  if (e.kind === 'pedestal') {
    shadowAt(g, px + 16, py + 29, 12, 3.5); rr(g, px + 8, py + 12, 16, 16, 2.5, '#9a9184'); rr(g, px + 5, py + 9, 22, 5, 2, '#b0a796');
    const lit = (acPiecesCache || []).filter(Boolean).length;
    for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + k * Math.PI / 4; g.fillStyle = k < lit ? '#ffd27a' : 'rgba(80,70,60,.55)'; g.beginPath(); g.arc(px + 16 + Math.cos(a) * 6, py + 1 + Math.sin(a) * 6, 1.8, 0, 7); g.fill(); }
    rr(g, px + 13, py - 3, 6, 9, 2, '#b8893f'); g.fillStyle = 'rgba(255,220,150,' + (0.25 + lit * 0.08).toFixed(3) + ')'; g.beginPath(); g.arc(px + 16, py + 1, 4, 0, 7); g.fill();
    return true;
  }
  if (e.kind === 'sign' && e.label) {
    shadowAt(g, px + 16, py + 29, 12, 3.5); rr(g, px + 14, py + 10, 4, 19, 1.2, '#5b4632', 0.8);
    rr(g, px - 2, py + 1, 36, 13, 2.5, '#2f2620'); g.fillStyle = '#d6c193'; g.font = 'bold 6px Georgia'; g.textAlign = 'center'; g.fillText(e.label, px + 16, py + 10);
    return true;
  }
  if (e.kind === 'chalk') {
    const a = revealed(e); if (a <= 0) return true;
    const L = e.lines || [];
    g.globalAlpha = a; g.fillStyle = e.ink === 'dark' ? 'rgba(40,30,26,.92)' : 'rgba(244,240,230,.9)'; g.font = 'italic 6px Georgia'; g.textAlign = 'center';
    L.forEach((ln, k) => g.fillText(ln, px + 16, py + 12 + (k - (L.length - 2) / 2) * 8)); g.globalAlpha = 1;
    return true;
  }
  if (e.kind === 'footbridge') {   // Hob's little bridge over the pond (three tiles wide)
    for (const bx of [px - 3, px + 95]) rr(g, bx, py + 2, 5, 26, 1.6, '#6e4a2c');
    for (let j = 0; j < 8; j++) rr(g, px + 1 + j * 12, py + 9, 11, 13, 1.6, j % 2 ? '#a8743f' : '#b98248');
    g.strokeStyle = '#6e4a2c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px - 1, py + 5); g.quadraticCurveTo(px + 48, py + 11, px + 97, py + 5); g.stroke();
    rr(g, px + 33, py - 6, 30, 11, 2.5, '#f6e7bf'); g.fillStyle = '#3a2a18'; g.font = 'bold 6px sans-serif'; g.textAlign = 'center'; g.fillText('EVERY', px + 48, py + 2);
    return true;
  }
  if (e.kind === 'sandheap') {
    shadowAt(g, px + 16, py + 27, 13, 3.5);
    g.fillStyle = '#d9c18f'; g.strokeStyle = PROP_OL; g.lineWidth = 1; g.beginPath(); g.moveTo(px + 3, py + 26); g.quadraticCurveTo(px + 16, py + 6, px + 29, py + 26); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,245,215,.35)'; g.beginPath(); g.ellipse(px + 13, py + 17, 4, 2.2, -0.5, 0, 7); g.fill();
    g.fillStyle = 'rgba(120,95,60,.55)'; for (const [dx, dy] of [[6, 24], [10, 21], [22, 23], [18, 25], [25, 25]]) { g.beginPath(); g.arc(px + dx, py + dy, 0.6, 0, 7); g.fill(); }
    rr(g, px + 26, py + 25, 5, 2, 1, '#f3efe6', 0.6);
    return true;
  }
  if (e.kind === 'cat') {
    shadowAt(g, px + 16, py + 28, 9, 2.6);
    const sway = SET.reduced ? 0 : Math.sin(t * 1.6) * 2;
    g.strokeStyle = '#1d1a1f'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(px + 22, py + 25); g.quadraticCurveTo(px + 30, py + 22, px + 27 + sway, py + 14); g.stroke(); g.lineCap = 'butt';
    g.fillStyle = '#1d1a1f'; g.strokeStyle = PROP_OL; g.lineWidth = 1;
    g.beginPath(); g.ellipse(px + 16, py + 22, 8, 6, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.arc(px + 13, py + 14, 5.2, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(px + 9, py + 12); g.lineTo(px + 9.5, py + 6.5); g.lineTo(px + 12.5, py + 10); g.moveTo(px + 14, py + 9.5); g.lineTo(px + 17, py + 6.5); g.lineTo(px + 17.5, py + 12); g.fill();
    g.fillStyle = '#e8d36a'; g.beginPath(); g.arc(px + 11.3, py + 14, 1.1, 0, 7); g.arc(px + 15, py + 14, 1.1, 0, 7); g.fill();
    return true;
  }
  return false;
}

/* ---------------- The Strawman Theatre (v0.7.2) ----------------
   A stage game inside the Academy's modal panel: a canvas stage (curtains, backdrop, two actors drawn by personDraw, a prop
   that grows with a distortion and shrinks back into the real thing, an audience) above speech bubbles and a workspace of
   pieces. Every action is a real button, so touch, mouse and keyboard all work: tap a piece then tap where it goes, or drag
   it there. Progress: S.ac.benches.theatre = scenes finished; the card is given once, on finishing the last scene. */
const TH_STAGE = { show: 'Watch and try', guide: 'With help', practice: 'Practise', apply: 'On your own' };
let TH = null;
function thProgress() { const a = acState(); return a ? Math.min(a.benches.theatre || 0, ACADEMY.THEATRE.scenes.length) : 0; }
function theatreDone() { return thProgress() >= ACADEMY.THEATRE.scenes.length; }
function thName(id) { return ACADEMY.THEATRE.names[id] || id; }
function openTheatre(n) {
  if (!acState()) return;
  const N = ACADEMY.THEATRE.scenes.length;
  if (n == null) { if (theatreDone()) return openProgramme(); n = thProgress(); }
  SFX.door();
  openModal('<div class="thwrap"><h2 class="sr-only">The Strawman Theatre</h2><div class="thtop" id="thTop"></div>' +
    '<div class="thsay"><div class="thbub thA" id="thA" aria-live="off"></div><div class="thbub thB" id="thB" aria-live="off"></div></div>' +
    '<div class="thstage"><canvas id="thCv" aria-hidden="true"></canvas></div>' +
    '<div class="thcoach" id="thCoach"><p class="thtask" id="thTask"></p><p class="pmsg" id="thMsg" role="status" hidden></p></div><div class="thwork" id="thWork"></div><div class="row btns" id="thBtns"></div></div>', 'theatre');
  const sc = ACADEMY.THEATRE.scenes[n];
  TH = { n, sc, phase: null, big: 0, bigT: 0, real: 0, realT: 0, curtain: 0, curtainT: 1, cheer: -9, puffs: [], act: {}, tries: 0, token: {}, found: 0, t0: performance.now(), raf: 0, sel: null };
  TH.act[sc.a] = { x: 0.2, re: null, t: 0 }; TH.act[sc.b] = { x: 0.8, re: null, t: 0 };
  $('#thTop').innerHTML = '<b>' + esc(ACADEMY.THEATRE.title) + '</b><span>Scene ' + (n + 1) + ' of ' + N + ' · ' + esc(sc.title) + ' · ' + TH_STAGE[sc.stage] + '</span>';
  $('#modalClose').setAttribute('aria-label', 'Leave the theatre');
  modalOnClose = () => { if (TH) cancelAnimationFrame(TH.raf); TH = null; thDropGhost(); $('#modalClose').setAttribute('aria-label', 'Close'); };
  thSize(); TH.raf = requestAnimationFrame(thLoop);
  $('#thMsg').onclick = () => thMsg(null);   // a tap on the caption puts it away
  if (!thSize.wired) { thSize.wired = true; window.addEventListener('resize', () => { if (TH) { thSize(); thRoom(); } }); }
  announce('The Strawman Theatre. Scene ' + (n + 1) + ' of ' + N + ': ' + sc.title + '. ' + sc.intro);
  thPhase('claim');
}
function openProgramme() {
  const S2 = ACADEMY.THEATRE.scenes, done = thProgress();
  openModal('<h2>The Strawman Theatre</h2><p class="sub">Every scene is open. Play any of them again; the card stays in your album.</p><div class="opts">' +
    S2.map((sc, i) => '<button class="choice" data-n="' + i + '"><b>Scene ' + (i + 1) + ': ' + esc(sc.title) + '</b><small>' + TH_STAGE[sc.stage] + (i < done ? ' · played' : '') + '</small></button>').join('') + '</div>', 'programme');
  document.querySelectorAll('#modalBody [data-n]').forEach((b) => b.onclick = () => { modalOnClose = null; openTheatre(+b.dataset.n); });
}
function thSize() { const c = $('#thCv'); if (!c) return; const r = c.parentNode.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2.5); c.width = Math.max(10, Math.round(r.width * d)); c.height = Math.max(10, Math.round(r.height * d)); TH.dpr = d; }
function thSay(who, html, text) {
  const sc = TH.sc, el = who === sc.a ? $('#thA') : $('#thB');
  el.innerHTML = html ? '<span class="thwho">' + esc(thName(who)) + '</span>' + html : ''; el.classList.toggle('on', !!html);
  if (html) { thReact(who, 'talk'); announce(thName(who) + ' says: ' + (text || el.textContent.replace(thName(who), ''))); }
}
function thReact(who, kind) { const a = TH && TH.act[who]; if (a) { a.re = kind; a.t = performance.now(); } }
/* feedback takes the instruction's place, just under the stage, so it never covers the actors or the prop */
function thMsg(ok, t) { const m = $('#thMsg'); if (!m) return; const c = $('#thCoach'); if (t == null) { m.hidden = true; if (c) c.classList.remove('msg'); return; } m.hidden = false; if (c) c.classList.add('msg'); m.className = 'pmsg ' + (ok === true ? 'good' : ok === false ? 'bad' : ''); m.textContent = t; announce(t); if (ok === true) SFX.good(); else if (ok === false) SFX.wrong(); }
function thTask(t) { $('#thTask').textContent = t; }
function thButtons(list) {
  const box = $('#thBtns'); box.innerHTML = '';
  for (const [label, fn, primary, id] of list) { const b = document.createElement('button'); b.className = 'btn' + (primary ? ' primary' : ''); b.textContent = label; if (id) b.id = id; b.onclick = fn; box.appendChild(b); }
  const out = document.createElement('button'); out.className = 'btn'; out.id = 'thLeave'; out.textContent = 'Leave'; out.setAttribute('aria-label', 'Leave the theatre'); out.onclick = () => { modalOnClose && modalOnClose(); modalOnClose = null; closeModal(); }; box.appendChild(out);
  box.classList.toggle('only-leave', !list.length);   // while you work, the × in the corner leaves; the row comes back with Next
  const p = box.querySelector('.primary'); if (p && !isTouch) p.focus({ preventScroll: true });
}
/* words and gaps in one line, with no space before punctuation */
function thJoin(items) {
  const out = [];
  items.forEach(([h, txt]) => { if (out.length && /^[,.!?;:]+$/.test(String(txt).trim())) out[out.length - 1] = '<span class="thnw">' + out[out.length - 1] + esc(String(txt).trim()) + '</span>'; else out.push(h); });
  return out.join(' ');
}
const thStrawText = (toks) => toks.map((t) => t.w).join(' ').replace(/ ([,.!?])/g, '$1');
function thStrawLine() { return TH.sc.lines ? TH.sc.lines.find((l) => l.straw) : { tokens: TH.sc.straw }; }
function thPropSay(which) { const p = TH.sc.prop; announce(which === 'big' ? p.bigText : p.realText); }
/* the scene, one phase at a time */
/* v0.7.3: while the player is working (spotting, rebuilding, sorting) the stage is shorter and the panel does not scroll, so
   the stage, the gaps or bins and the first row of pieces fit on a phone screen together; only the piece area scrolls */
function thLayout(compact, solo) {
  const w = $('#modalBody .thwrap'); if (!w) return;
  w.classList.toggle('thc', !!compact); w.classList.toggle('thsolo', !!solo); thSize();
}
/* v0.8.12: the filled sentence grows, and on a very small phone it covered the last piece. While pieces are left, keep a
   piece's height free under it: first the smaller bubble without its aside, then (once a piece is placed) without the instruction */
function thRoom() {
  const w = $('#modalBody .thwrap'), work = $('#thWork'), f = $('#thFrame'); if (!w || !work) return;
  w.classList.remove('thtight', 'thtight2'); if (!f || !document.querySelector('#thTray .thcard')) return;
  const short = () => work.getBoundingClientRect().bottom - f.getBoundingClientRect().bottom < 72;
  if (short()) w.classList.add('thtight'); if (TH && TH.filled && short()) w.classList.add('thtight2');
}
function thPhase(ph) {
  if (!TH) return; TH.phase = ph; TH.tries = 0; thMsg(null); const sc = TH.sc, show = sc.stage === 'show';
  $('#thWork').innerHTML = ''; $('#thWork').scrollTop = 0;
  thLayout(['spot', 'rebuild', 'sort', 'lines'].includes(ph), ph === 'rebuild' || ph === 'sort');
  if (ph === 'claim') {
    TH.curtainT = 1; thSay(sc.a, esc(sc.claim), sc.claim); thSay(sc.b, '');
    thTask(sc.intro); thButtons([['Next', () => thPhase(sc.lines ? 'lines' : 'straw'), true, 'thNext']]);
  } else if (ph === 'straw') {
    thSay(sc.b, thJoin(sc.straw.map((t, i) => ['<span class="thtok' + (t.bad ? ' bad' : '') + '" data-i="' + i + '">' + esc(t.w) + '</span>', t.w])), thStrawText(sc.straw));
    TH.bigT = 1; thReact(sc.a, 'shake'); thPropSay('big');
    thTask(show ? sc.demo[0] : 'That isn’t what ' + thName(sc.a) + ' said. Look how big it has grown.');
    thButtons([[show ? 'Show me' : 'Fix it', () => thPhase('spot'), true, 'thNext']]);
  } else if (ph === 'lines') {
    TH.lineI = 0; thTask(sc.intro); thLines();
  } else if (ph === 'spot') thSpot();
  else if (ph === 'rebuild') thRebuild();
  else if (ph === 'sort') thSort();
  else if (ph === 'end') thEnd();
  thRoom();
}
/* APPLY: Pip's three answers arrive one by one, as cards; the strawman one brings the giant prop with it */
function thLines() {
  const sc = TH.sc, L = sc.lines, i = TH.lineI, l = L[i];
  thSay(sc.b, esc(l.t), l.t);
  if (l.straw) { TH.bigT = 1; thReact(sc.a, 'shake'); thPropSay('big'); }
  const w = $('#thWork'); w.innerHTML = '<div class="thtray" id="thTray">' + L.slice(0, i + 1).map((x, j) => '<span class="thline">' + esc(x.t) + '</span>').join('') + '</div>';
  if (i + 1 < L.length) thButtons([['Next', () => { TH.lineI++; thLines(); }, true, 'thNext']]);
  else thButtons([['Sort them', () => thPhase('sort'), true, 'thNext']]);
}
/* tap the words that were never said */
function thSpot() {
  const sc = TH.sc, show = sc.stage === 'show', toks = sc.straw, nBad = toks.filter((t) => t.bad).length;
  TH.found = 0;
  $('#thB').innerHTML = '<span class="thwho">' + esc(thName(sc.b)) + '</span>' + thJoin(toks.map((t, i) => [(t.bad || t.fair) ? '<button class="thtok" data-i="' + i + '" aria-pressed="false">' + esc(t.w) + '</button>' : '<span class="thglue">' + esc(t.w) + '</span>', t.w]));
  thTask(show ? sc.demo[1] : 'Tap every word in ' + thName(sc.b) + '’s line that ' + thName(sc.a) + ' never said.' + (sc.stage === 'guide' ? ' ' + sc.hint : ''));
  const hit = (b) => {
    const t = toks[+b.dataset.i]; if (b.classList.contains('struck')) return;
    if (t.bad) {
      b.classList.add('struck'); b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', t.w + ': never said'); TH.found++; TH.bigT = Math.max(0.35, 1 - TH.found / nBad * 0.6); thPuff(); thReact(sc.a, 'nod');
      thMsg(true, t.why); if (TH.found === nBad) { thTask('Every twisted word found.'); thButtons([['Rebuild the answer', () => thPhase('rebuild'), true, 'thNext']]); }
    } else {
      TH.tries++; thReact(sc.a, 'nod'); thSay(sc.a, esc(sc.claim) + '<em class="thaside">(I did say that part.)</em>', 'I did say that part.');
      thMsg(false, sc.fairWhy + (sc.stage === 'guide' || TH.tries >= 2 ? ' ' + sc.hint : ''));
      if (sc.stage === 'guide') document.querySelectorAll('#thB .thtok').forEach((x) => { if (toks[+x.dataset.i].bad) x.classList.add('glow'); });
    }
  };
  document.querySelectorAll('#thB .thtok').forEach((b) => { b.onclick = () => { if (!show || TH.turn) hit(b); }; });
  thButtons([]);
  // SHOW (v0.8.0): one demonstrated move, then the player's turn
  if (show) { TH.turn = false; const first = [...document.querySelectorAll('#thB .thtok')].find((b) => toks[+b.dataset.i].bad);
    thDemoSoon(() => TH.found < nBad, [() => { first.classList.add('demohl'); hit(first); }], () => { TH.turn = true; if (TH.found < nBad) thTask('Your turn. Tap the other words ' + thName(sc.a) + ' never said.'); }); }
}
/* v0.8.12: a demonstration waits a moment before it starts. If the player has moved on by then, or already finished the step,
   it must not start: it cleared the buttons, and "Next" with them, so the theatre could only be closed */
function thDemoSoon(left, steps, then) {
  const at = TH, ph = TH.phase; setTimeout(() => { if (TH && TH === at && TH.phase === ph && left()) thDemo(steps, then); }, SET.reduced ? 100 : 700);
}
/* SHOW: the game does each move itself, slowly, highlighting what it touches */
function thDemo(steps, then) {
  const tok = TH.token = {}; $('#thBtns').innerHTML = '';
  const ph = TH.phase, go = (i) => { if (!TH || TH.token !== tok || TH.phase !== ph) return; if (i >= steps.length) { then(); return; } steps[i](); setTimeout(() => go(i + 1), SET.reduced ? 250 : 900); };
  go(0);
}
/* rebuild the fair answer from pieces: drag a piece to a gap, or tap a piece and then a gap */
function thRebuild() {
  const sc = TH.sc, R = sc.rebuild, show = sc.stage === 'show', guide = sc.stage === 'guide' || show;
  const nSlots = R.frame.filter((x) => typeof x === 'number').length; TH.filled = 0;
  const frame = thJoin(R.frame.map((x) => [typeof x === 'number' ? '<button class="thslot" data-s="' + x + '" aria-label="Gap ' + (x + 1) + (guide && R.slotHints ? ': ' + R.slotHints[x] : '') + ', empty">' + (guide && R.slotHints ? '<small>' + esc(R.slotHints[x]) + '</small>' : '…') + '</button>' : '<span class="thglue">' + esc(x) + '</span>', typeof x === 'number' ? 'x' : x]));
  const order = R.pieces.map((p, i) => i).sort((a, b) => (hash(a, TH.n, S.seed % 997) - hash(b, TH.n, S.seed % 997)));
  $('#thWork').innerHTML = '<div class="thframe" id="thFrame">' + frame + '</div><div class="thtray" id="thTray">' + order.map((i) => '<button class="thcard" data-i="' + i + '" aria-pressed="false">' + esc(R.pieces[i].t) + '</button>').join('') + '</div>';
  thTask(show ? sc.demo[2] : 'Build a fair answer: ' + thName(sc.a) + '’s own words first, then an honest objection. Drag or tap a piece, then a gap.');
  const place = (card, slot) => {
    const p = R.pieces[+card.dataset.i], s = +slot.dataset.s; if (slot.classList.contains('ok')) return;
    if (p.ok === s) {
      slot.classList.add('ok'); slot.textContent = p.t; slot.disabled = true; slot.setAttribute('aria-label', 'Gap ' + (s + 1) + ': ' + p.t);
      card.remove(); TH.filled++; thSelect(null); SFX.good(); thReact(sc.a, 'nod'); thPuff(); $('#thWork').scrollTop = 0;   // the remaining pieces come back up under the gaps
      if (s < nSlots - 1) TH.bigT = Math.max(0.12, TH.bigT - 0.18);
      if (TH.filled === nSlots) { thMsg(null); thRebuilt(); } else thMsg(null); thRoom();
    } else {
      TH.tries++; card.classList.remove('shakeit'); void card.offsetWidth; card.classList.add('shakeit'); thSelect(null);
      if (p.ok != null) thMsg(false, 'Those are fair words, but they belong in a different gap.' + (TH.tries >= 2 ? ' Read the sentence aloud with it in each gap.' : ''));
      else { thReact(sc.a, 'shake'); thSay(sc.a, esc(sc.claim || '') + '<em class="thaside">(I never said that!)</em>', 'I never said that!'); thMsg(false, p.why + (TH.tries >= 2 && sc.hint ? ' ' + sc.hint : '')); }
    }
  };
  thWire('#thTray .thcard', '#thFrame .thslot', place, guide ? (card) => { const p = card ? R.pieces[+card.dataset.i] : {}; document.querySelectorAll('#thFrame .thslot').forEach((sl) => sl.classList.toggle('glow', p.ok != null && +sl.dataset.s === p.ok && !sl.classList.contains('ok'))); } : null);
  if (show) {   // the first piece is placed for you; the rest are yours, with the gaps labelled
    const step = () => { const i = R.pieces.findIndex((p) => p.ok === 0); const card = document.querySelector('#thTray .thcard[data-i="' + i + '"]'), slot = document.querySelector('#thFrame .thslot[data-s="0"]'); if (card && slot && !slot.classList.contains('ok')) { card.classList.add('demohl'); place(card, slot); } };
    thButtons([]); thDemoSoon(() => TH.filled < nSlots, [step], () => { if (TH.filled < nSlots) thTask('Your turn. Tap a piece, then the gap it belongs in.'); });
  } else thButtons([]);
}
function thRebuilt() {
  const sc = TH.sc, R = sc.rebuild, filled = thJoin([...document.querySelectorAll('#thFrame > *')].map((e) => [e.textContent, e.textContent]));
  TH.bigT = 0; TH.realT = 1; thPuff(true); TH.cheer = performance.now(); thPropSay('real'); thLayout(true, false);
  thSay(sc.b, esc(filled), filled); setTimeout(() => { if (TH && TH.phase === 'rebuild') { thSay(sc.a, esc(sc.agree), sc.agree); thReact(sc.a, 'jump'); } }, SET.reduced ? 0 : 900);
  thTask(sc.stage === 'show' ? sc.demo[3] : 'A fair answer: ' + thName(sc.a) + '’s real view, and a real objection to it.');
  thButtons([[sc.lines ? 'Take a bow' : 'Next', () => thPhase(sc.lines ? 'end' : 'sort'), true, 'thNext']]);
}
/* sort lines into honest disagreement (stays on stage) and strawman (through the trapdoor) */
function thSort() {
  const sc = TH.sc, show = sc.stage === 'show', L = sc.lines || sc.sort, B = ACADEMY.THEATRE.bins; TH.sorted = 0;
  $('#thWork').innerHTML = '<div class="thbins"><button class="thbin honest" data-b="honest"><b>' + esc(B.honest) + '</b><small>stays on stage</small><span class="thkept"></span><span class="thkeptn"></span></button><button class="thbin straw" data-b="straw"><b>' + esc(B.straw) + '</b><small>through the trapdoor</small></button></div>' +
    '<div class="thtray" id="thTray">' + L.map((l, i) => '<button class="thcard thline" data-i="' + i + '" aria-pressed="false">' + esc(l.t) + '</button>').join('') + '</div>';
  thTask(show ? sc.demo[4] : sc.lines ? sc.hint : 'Sort what ' + thName(sc.b) + ' said. Disagreeing, even strongly, is not a strawman.');
  const place = (card, bin) => {
    const l = L[+card.dataset.i], toStraw = bin.dataset.b === 'straw';
    if (toStraw === !!l.straw) {
      card.remove(); TH.sorted++; thSelect(null); $('#thWork').scrollTop = 0;
      if (toStraw) { TH.trap = performance.now(); TH.bigT = Math.min(TH.bigT, 0.3); thPuff(); thMsg(true, 'Through the trapdoor. ' + l.why); }
      else { const k = bin.querySelector('.thkept'); k.insertAdjacentHTML('beforeend', '<span>' + esc(l.t) + '</span>'); bin.querySelector('.thkeptn').textContent = 'Kept on stage: ' + k.children.length; thReact(sc.b, 'nod'); thMsg(true, l.why); }
      if (TH.sorted === L.length) { thTask(sc.lines ? 'Sorted. Now answer the real plan.' : 'Sorted.'); thButtons([[sc.lines ? 'Answer fairly' : 'Finish the scene', () => thPhase(sc.lines ? 'rebuild' : 'end'), true, 'thNext']]); }
    } else {
      TH.tries++; card.classList.remove('shakeit'); void card.offsetWidth; card.classList.add('shakeit'); thSelect(null);
      thMsg(false, l.straw ? 'Look again at what ' + thName(sc.b) + ' says ' + thName(sc.a) + ' wants. Did ' + thName(sc.a) + ' say that? ' + l.why : 'This one disagrees, but does it twist ' + thName(sc.a) + '’s plan? ' + l.why);
    }
  };
  thWire('#thTray .thcard', '.thbins .thbin', place, null);
  thButtons([]);
  if (show) thDemoSoon(() => TH.sorted < L.length, [() => { const l = L[0], c = document.querySelector('#thTray .thcard[data-i="0"]'), b = document.querySelector('.thbin.' + (l.straw ? 'straw' : 'honest')); if (c && b) { c.classList.add('demohl'); place(c, b); } }], () => { if (TH.sorted < L.length) thTask('Your turn. Sort the other line.'); });
}
function thEnd() {
  const sc = TH.sc, N = ACADEMY.THEATRE.scenes.length, n = TH.n, a = acState(), first = (a.benches.theatre || 0) <= n;
  if ((a.benches.theatre || 0) < n + 1) a.benches.theatre = n + 1;
  acEarn(null, ACADEMY.THEATRE.skill, sc.stage);
  TH.curtainT = 0; TH.cheer = performance.now(); SFX.clue();
  thSay(sc.a, ''); thSay(sc.b, ''); $('#thWork').innerHTML = '<p class="thlesson">' + esc(sc.lesson) + '</p>';
  thTask(n + 1 < N ? 'Curtain. Scene ' + (n + 2) + ' is ready.' : 'Curtain. That was the last scene.'); announce(sc.lesson);
  if (n + 1 >= N && first && !G.acHas(ACADEMY.THEATRE.card)) setTimeout(() => acEarn(ACADEMY.THEATRE.card), 300);
  const next = n + 1 < N ? [['Next scene', () => { modalOnClose = null; if (TH) cancelAnimationFrame(TH.raf); TH = null; openTheatre(n + 1); }, true, 'thNext']] : [['The programme', () => { modalOnClose = null; if (TH) cancelAnimationFrame(TH.raf); TH = null; openProgramme(); }, true, 'thNext']];
  thButtons(next);
}
/* pieces: tap to pick up (and tap a target), or drag onto a target; keyboard: Enter on a piece, then Enter on a target */
let thGhost = null;
function thDropGhost() { if (thGhost) { thGhost.remove(); thGhost = null; } }
function thSelect(card) {
  if (!TH) return; if (TH.sel) { TH.sel.classList.remove('sel'); TH.sel.setAttribute('aria-pressed', 'false'); }
  TH.sel = card || null; if (card) { card.classList.add('sel'); card.setAttribute('aria-pressed', 'true'); }
  document.querySelectorAll('.thslot, .thbin').forEach((x) => x.classList.toggle('ready', !!card));
}
function thWire(cardSel, targetSel, place, onPick) {
  document.querySelectorAll(cardSel).forEach((card) => {
    card.onclick = () => { if (card.dataset.dragged) return; if (TH.sel === card) { thSelect(null); if (onPick) onPick(null); return; } thSelect(card); if (onPick) onPick(card); announce('Picked up: ' + card.textContent + '. Now choose where it goes.'); };
    card.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return; const sx = e.clientX, sy = e.clientY; let drag = false;
      const at = (ev) => { const el = document.elementFromPoint(ev.clientX, ev.clientY); return el && el.closest(targetSel); };
      const move = (ev) => {
        if (!drag && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) { drag = true; thDropGhost(); thGhost = card.cloneNode(true); thGhost.className = card.className + ' thghost'; document.body.appendChild(thGhost); card.classList.add('lifting'); thSelect(card); if (onPick) onPick(card); }
        if (drag) { ev.preventDefault(); thGhost.style.left = ev.clientX + 'px'; thGhost.style.top = ev.clientY + 'px'; document.querySelectorAll(targetSel).forEach((t) => t.classList.remove('over')); const t = at(ev); if (t) t.classList.add('over'); }
      };
      const up = (ev) => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (!drag) return; card.classList.remove('lifting'); thDropGhost(); document.querySelectorAll(targetSel).forEach((t) => t.classList.remove('over'));
        card.dataset.dragged = '1'; setTimeout(() => { delete card.dataset.dragged; }, 50);
        const t = ev.type === 'pointerup' ? at(ev) : null; if (t && TH) place(card, t); else thSelect(null);
      };
      window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
  });
  document.querySelectorAll(targetSel).forEach((t) => { t.onclick = () => { if (TH && TH.sel) place(TH.sel, t); else thMsg(null, 'Pick up a piece first: tap it, or drag it here.'); }; });
}
function thPuff(big) { if (!TH || SET.reduced) return; const now = performance.now(); for (let i = 0; i < (big ? 26 : 10); i++) TH.puffs.push({ a: hash(i, now % 997, 3) * 6.28, v: 0.25 + hash(i, 5, now % 991) * (big ? 0.8 : 0.45), t: now, c: big ? '#ffe3a0' : '#f3efe6' }); }

/* the stage */
function thLoop(now) {
  if (!TH) return; TH.raf = requestAnimationFrame(thLoop);
  const c = $('#thCv'); if (!c) return; const g = c.getContext('2d'), W = c.width, H = c.height, k = H / 300, red = SET.reduced;
  const ease = (cur, tgt, sp) => (red ? tgt : cur + (tgt - cur) * Math.min(1, sp));
  TH.big = ease(TH.big, TH.bigT, 0.08); TH.real = ease(TH.real, TH.realT, 0.06); TH.curtain = ease(TH.curtain, TH.curtainT, 0.06);
  const t = now / 1000, sc = TH.sc;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  // backdrop and a starry painted sky, warmer as the scene resolves
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, sc.backdrop); bg.addColorStop(1, shade(sc.backdrop, -0.45)); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,240,200,.5)'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(hash(i, 1, TH.n) * W, hash(i, 2, TH.n) * H * 0.5, (1 + hash(i, 3, 1) * 1.6) * k, 0, 7); g.fill(); }
  const floorY = H * 0.8;
  // spotlight on whoever spoke last
  for (const [id, a] of Object.entries(TH.act)) { const age = now - a.t; if (age < 4000 && a.re === 'talk') { const x = a.x * W, sg = g.createRadialGradient(x, floorY, 4, x, floorY - H * 0.25, H * 0.55); sg.addColorStop(0, 'rgba(255,236,170,.32)'); sg.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = sg; g.fillRect(0, 0, W, H); } }
  // floor
  const fg = g.createLinearGradient(0, floorY, 0, H); fg.addColorStop(0, '#8a5a36'); fg.addColorStop(1, '#4a2e1c'); g.fillStyle = fg; g.fillRect(0, floorY, W, H - floorY);
  g.strokeStyle = 'rgba(30,18,10,.35)'; g.lineWidth = Math.max(1, k); for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, floorY + i * (H - floorY) / 6); g.lineTo(W, floorY + i * (H - floorY) / 6); g.stroke(); }
  // the trapdoor, which opens briefly when a strawman goes through it
  const trapAge = TH.trap ? now - TH.trap : 9e9, open = trapAge < 900 ? Math.sin(Math.min(1, trapAge / 900) * Math.PI) : 0;
  g.fillStyle = '#2a1a10'; g.fillRect(W * 0.62, floorY + 4 * k, W * 0.14, (H - floorY) * 0.5); g.fillStyle = 'rgba(0,0,0,' + (0.3 + open * 0.6).toFixed(3) + ')'; g.fillRect(W * 0.62, floorY + 4 * k, W * 0.14, (H - floorY) * 0.5 * Math.max(0.15, open));
  // the prop: the distortion (big) and the real thing (real)
  const cx = W * 0.5;
  if (TH.big > 0.01) thDrawProp(g, sc.prop.big, cx, floorY, k, TH.big, t, red);
  if (TH.real > 0.01) thDrawProp(g, sc.prop.real, cx, floorY, k, TH.real, t, red);
  // puffs
  TH.puffs = TH.puffs.filter((p) => now - p.t < 900);
  for (const p of TH.puffs) { const age = (now - p.t) / 900, r = age * p.v * H * 0.5; g.fillStyle = p.c; g.globalAlpha = 1 - age; g.beginPath(); g.arc(cx + Math.cos(p.a) * r, floorY - H * 0.22 + Math.sin(p.a) * r * 0.7, (3 + 5 * (1 - age)) * k, 0, 7); g.fill(); g.globalAlpha = 1; }
  // actors
  const sc2 = H * 0.36 / 33;
  for (const [id, a] of Object.entries(TH.act)) {
    const lk = ACADEMY.THEATRE.looks[id], age = (now - a.t) / 1000; let dx = 0, dy = 0;
    if (!red) {
      if (a.re === 'talk' && age < 2.2) dy = -Math.abs(Math.sin(age * 9)) * 3 * k;
      if (a.re === 'shake' && age < 0.7) dx = Math.sin(age * 40) * 5 * k * (1 - age / 0.7);
      if (a.re === 'nod' && age < 0.6) dy = Math.sin(age / 0.6 * Math.PI * 2) * 3 * k;
      if (a.re === 'jump' && age < 0.8) dy = -Math.sin(age / 0.8 * Math.PI) * 18 * k;
      if (a.re === 'bow' && age < 1.2) dy = Math.sin(age / 1.2 * Math.PI) * 5 * k;
    }
    const x = a.x * W + dx, y = floorY + dy - 2 * k, dir = a.x < 0.5 ? 'r' : 'l';
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(a.x * W, floorY + 2 * k, 13 * sc2, 3.5 * sc2, 0, 0, 7); g.fill();
    g.save(); g.translate(x, y); personDraw(g, 0, 0, lk, dir, red ? { key: 's', step: 0, bob: 0, blink: false } : poseOf(lk, t + a.x * 3, a.re === 'talk' && age < 2.2), sc2); g.restore();
  }
  // curtains and valance
  const cw = W * 0.5 * (1 - TH.curtain * 0.86);
  for (const side of [0, 1]) {
    const x0 = side ? W - cw : 0, cg = g.createLinearGradient(x0, 0, x0 + cw, 0);
    for (let i = 0; i <= 6; i++) cg.addColorStop(i / 6, i % 2 ? '#7d1d27' : '#a52a36'); g.fillStyle = cg; g.fillRect(x0, 0, cw, H);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(side ? x0 : x0 + cw - 3 * k, 0, 3 * k, H);
  }
  g.fillStyle = '#8e2330'; g.fillRect(0, 0, W, H * 0.08); g.fillStyle = '#d9b25f'; g.fillRect(0, H * 0.08, W, 2 * k);
  for (let i = 0; i < 12; i++) { g.fillStyle = '#8e2330'; g.beginPath(); g.arc((i + 0.5) * W / 12, H * 0.08, W / 24, 0, Math.PI); g.fill(); }
  // footlights and the audience, who bounce when something good happens
  for (let i = 0; i < 7; i++) { const x = (i + 0.5) * W / 7, lg = g.createRadialGradient(x, H, 1, x, H, 30 * k); lg.addColorStop(0, 'rgba(255,220,140,.55)'); lg.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = lg; g.fillRect(x - 30 * k, H - 30 * k, 60 * k, 30 * k); }
  const cheerAge = (now - TH.cheer) / 1000;
  for (let i = 0; i < 14; i++) { const x = (i + 0.5) * W / 14 + (hash(i, 7, 1) - 0.5) * 10 * k, hop = !red && cheerAge < 1.6 ? Math.abs(Math.sin(cheerAge * 9 + i)) * 7 * k * (1 - cheerAge / 1.6) : 0;
    g.fillStyle = ['#1a1310', '#221813', '#15100d'][i % 3]; g.beginPath(); g.arc(x, H - 6 * k - hop, 10 * k, 0, 7); g.fill(); g.fillRect(x - 12 * k, H - 6 * k - hop, 24 * k, 12 * k); }
}
/* props, drawn in the Academy's rounded, outlined style; s (0..1) is how far they have grown */
function thDrawProp(g, kind, cx, fy, k, s, t, red) {
  const OL = PROP_OL; g.save(); g.translate(cx, fy); g.scale(k, k); g.lineWidth = 1.4; g.strokeStyle = OL;
  const box = (x, y, w, h, c, r = 3) => { rrect(g, x, y, w, h, r); g.fillStyle = c; g.fill(); g.stroke(); };
  const wob = red ? 0 : Math.sin(t * 3) * 2 * s;
  if (kind === 'furniture') {
    g.scale(s, s); g.rotate(wob * 0.01);
    const items = [[-70, -26, 60, 26, '#8a5a36'], [10, -30, 70, 30, '#a66e3f'], [-50, -62, 50, 36, '#6e4a2c'], [5, -70, 55, 40, '#9a6b3e'], [-30, -105, 70, 34, '#b07a46'], [-12, -140, 40, 36, '#7a4e2e'], [-62, -128, 30, 24, '#c48a52'], [30, -112, 34, 30, '#8f5d35']];
    for (const [x, y, w, h, c] of items) { box(x, y, w, h, c); g.strokeStyle = 'rgba(40,25,15,.5)'; g.beginPath(); g.moveTo(x + 4, y + h / 2); g.lineTo(x + w - 4, y + h / 2); g.stroke(); g.strokeStyle = OL; }
    for (const [x, y] of [[-80, -160], [40, -150], [-10, -175]]) { g.strokeStyle = '#5a3a22'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 30); g.moveTo(x, y + 14); g.lineTo(x + 18, y + 14); g.lineTo(x + 18, y + 30); g.stroke(); }
  } else if (kind === 'bench') {
    g.scale(s, s); box(-34, -24, 68, 7, '#a0703f'); box(-34, -40, 68, 6, '#b07a46'); g.fillStyle = '#5e4630'; g.fillRect(-30, -17, 5, 17); g.fillRect(25, -17, 5, 17); g.fillRect(-30, -40, 4, 18); g.fillRect(26, -40, 4, 18);
  } else if (kind === 'night') {
    g.globalAlpha = Math.min(1, s); g.fillStyle = 'rgba(10,12,40,.55)'; g.fillRect(-400, -400, 800, 400); g.globalAlpha = 1;
    const r = 55 * s; const mg = g.createRadialGradient(-10, -150, 4, 0, -140, r); mg.addColorStop(0, '#fffbe6'); mg.addColorStop(1, '#e8d58a'); g.fillStyle = mg; g.beginPath(); g.arc(0, -140, r, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(180,160,100,.5)'; g.beginPath(); g.arc(-14 * s, -150, 9 * s, 0, 7); g.arc(16 * s, -128, 6 * s, 0, 7); g.fill();
    box(-40 * s, -50 * s, 80 * s, 50 * s, '#5a4a6e'); g.fillStyle = '#ffd27a'; for (let i = 0; i < 3; i++) g.fillRect((-30 + i * 22) * s, -38 * s, 12 * s, 14 * s);
    g.fillStyle = '#fff6c8'; g.font = 'bold ' + Math.round(14 * s + 1) + 'px Georgia'; g.textAlign = 'center'; g.fillText('Z z z', 60 * s, -80 * s);
  } else if (kind === 'clock') {
    g.scale(s, s); g.fillStyle = '#5e4630'; g.fillRect(-4, -40, 8, 40); box(-24, -86, 48, 48, '#f3ead2', 24);
    g.strokeStyle = '#3a2a1c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -62); g.lineTo(0, -78); g.moveTo(0, -62); g.lineTo(12, -56); g.stroke();
    g.fillStyle = '#c8963e'; g.font = 'bold 9px Georgia'; g.textAlign = 'center'; g.fillText('+1 hour', 0, -92);
  } else if (kind === 'wave') {
    g.scale(s, s); for (let i = 0; i < 5; i++) box(-60 + i * 4, -20 - i * 18, 50, 18, ['#8a3f3f', '#3f5a8a', '#5a7a3f', '#8a6a3f', '#5a3f7a'][i], 2);
    const wy = red ? 0 : Math.sin(t * 2.4) * 6; g.fillStyle = '#3f86b8'; g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(10, -150 + wy, 90, -170 + wy); g.quadraticCurveTo(40, -140 + wy, 60, -110 + wy); g.quadraticCurveTo(110, -80, 100, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#e8f4fb'; g.beginPath(); g.arc(88, -168 + wy, 8, 0, 7); g.arc(72, -160 + wy, 6, 0, 7); g.arc(100, -158 + wy, 5, 0, 7); g.fill();
  } else if (kind === 'bottle') {
    g.scale(s, s); box(-9, -46, 18, 46, '#7fb6d6', 5); box(-6, -54, 12, 9, '#3f6e8a', 2); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-5, -40, 3, 30);
  } else if (kind === 'ship') {
    g.scale(s, s); g.rotate(wob * 0.02);
    g.fillStyle = '#5a3c26'; g.beginPath(); g.moveTo(-110, -40); g.lineTo(110, -40); g.lineTo(80, 0); g.lineTo(-80, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#3a2a1c'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.arc(i * 26, -22, 5, 0, 7); g.fill(); }
    g.fillStyle = '#4a3020'; g.fillRect(-4, -190, 8, 150); g.fillRect(-64, -150, 6, 110); g.fillRect(58, -150, 6, 110);
    for (const [x, y, w, h] of [[-50, -180, 100, 50], [-46, -125, 92, 50], [-96, -140, 60, 70], [36, -140, 60, 70]]) { g.fillStyle = '#f2ead6'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y + 12, x + w, y); g.lineTo(x + w, y + h); g.quadraticCurveTo(x + w / 2, y + h - 10, x, y + h); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(4, -190); g.lineTo(34, -182); g.lineTo(4, -174); g.fill();
  } else if (kind === 'ferry') {
    g.scale(s, s); g.fillStyle = '#6b4a2e'; g.beginPath(); g.moveTo(-40, -16); g.lineTo(40, -16); g.lineTo(30, 0); g.lineTo(-30, 0); g.closePath(); g.fill(); g.stroke();
    box(-14, -34, 28, 18, '#e8dcc0', 2); g.fillStyle = '#7fa3b6'; g.fillRect(-9, -30, 7, 7); g.fillRect(2, -30, 7, 7); g.fillStyle = '#3a2a1c'; g.fillRect(-2, -48, 4, 14);
  }
  g.restore();
}

/* Shift or Caps Lock may change while a letter key is held: it is still the same key */
const keyName = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
function wire() {
  let padFinger = null; // the finger on the pad: another one lifting does not stop the walk
  window.addEventListener('keydown', (e) => {
    ac();
    modalTrapTab(e);
    if (e.key === 'Escape') { if (modalOpen()) { closeModal(); e.preventDefault(); } return; }
    if (screen === 'intro' && (e.key === 'Enter' || e.key === ' ')) { if (e.target instanceof HTMLButtonElement) return; e.preventDefault(); if (e.repeat) return; introNext(); return; }
    if (modalOpen()) return;
    if (screen !== 'world') return;
    if (D) {
      if (e.key === ' ' || e.key === 'Enter') { const tag = document.activeElement && document.activeElement.tagName; if (tag === 'BUTTON' && !D.typing) return; e.preventDefault(); advance(); }
      if (e.key === 'l' || e.key === 'L') toggleDialogLantern();
      return;
    }
    // v0.8.8 (Playtest Hub keyboard-HUD candidate): a focused HUD button (Map, Album, Settings, Lantern) keeps its own Enter and Space
    if ((e.key === ' ' || e.key === 'Enter') && e.target instanceof HTMLButtonElement) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') { e.preventDefault(); interact(); return; }
    if (e.key === 'l' || e.key === 'L') { toggleLantern(); return; }
    if (e.key === 'j' || e.key === 'J') { if (S && S.academy) openAlbum(); else openJournal(); return; }
    if (e.key.startsWith('Arrow')) e.preventDefault();
    keys[keyName(e)] = true;
  });
  window.addEventListener('keyup', (e) => { keys[keyName(e)] = false; });
  window.addEventListener('blur', () => stopMove());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopMove(); saveNow(); } else if (saveConflicted()) toast(SAVE_CONFLICT, 'bad'); });
  window.addEventListener('pagehide', e => {
    if (e.isTrusted) stageReload();
    saveNow();
  });
  ['touchend', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, () => { if (AC || SET.sound || SET.music) ac(); }, { passive: true }));
  setInterval(musicTick, 200);
  window.addEventListener('pointerup', (e) => { if (padDir && padFinger !== null && e.pointerId !== padFinger) return; padDir = null; padFinger = null; document.querySelectorAll('#dpad button.held').forEach((x) => x.classList.remove('held')); });
  // pad
  document.querySelectorAll('#dpad button').forEach((b) => {
    const d = b.dataset.d.split(',').map(Number);
    const on = (e) => { e.preventDefault(); ac(); try { b.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } padDir = d; padFinger = e.pointerId; path = null; b.classList.add('held'); };
    const off = (e) => { if (padDir === d) padDir = null; b.classList.remove('held'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  $('#talkBtn').onclick = () => { ac(); interact(); };
  $('#lanternBtn').onclick = () => { ac(); toggleLantern(); };
  $('#journalBtn').onclick = () => (S && S.academy ? openAlbum() : openJournal());
  { const hb = $('#hereBtn'); if (hb) hb.onclick = () => { ac(); openHere(); }; }
  { const mb = $('#mapBtn'); if (mb) mb.onclick = () => { if (S && S.academy && !busy()) openAcademyMap(); }; }
  { const ab = $('#academyBtn'); if (ab) ab.onclick = () => {
    ac();
    if (rawOf(AKEY) === null) startAcademy();
    else guard(startAcademy)();
  }; }
  $('#menuBtn').onclick = () => openSettings();
  $('#modalClose').onclick = closeModal;
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  $('#dlgNext').onclick = advance;
  $('#dlgText').onclick = () => { if (D && D.typing) finishTyping(); else if (D && !D.node.ch) advance(); };
  $('#lanternBtnD').onclick = toggleDialogLantern;
  // tap to move
  cv.addEventListener('pointerdown', (e) => {
    ac(); if (busy()) return;
    const camX = cam.x, camY = cam.y;
    const wx = e.clientX / zoom + camX, wy = e.clientY / zoom + camY;
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, t: nowT, steer: false };
    const tx = Math.floor(wx / T), ty = Math.floor(wy / T);
    // tapped an entity (or near the top half of an npc)?
    let hit = null;
    for (const en of allEnts()) {
      if (en.map !== S.map || en.nointer || !entExists(en)) continue; if (en.hidden && revealed(en) < 0.5) continue;
      const [ex, ey] = entPos(en); const w = en.w || 1, h = en.h || 1;
      if (tx >= ex && tx < ex + w && ((ty >= ey && ty < ey + h) || (en.kind === 'npc' && ty === ey - 1 + 0))) { hit = en; break; }
    }
    if (!hit && f('introDone') && !S.hearing && Math.hypot(wx - oren.x, wy - (oren.y - 16)) < 18) { hold = null; interact({ id: 'oren', oren: true }); return; }
    if (hit) { hold = null; const tgt = nearestTarget(); if (tgt && tgt.id === hit.id) { interact(hit); return; } const ok = walkToTile(0, 0, hit); const [ex, ey] = entPos(hit); tapFx = { x: (ex + (hit.w || 1) / 2) * T, y: (ey + (hit.h || 1)) * T - 4, t0: nowT, ok }; return; }
    const ok = walkToTile(tx, ty, null); tapFx = { x: tx * T + 16, y: ty * T + 24, t0: nowT, ok };
  });
  // v0.6.6: hold and drag to steer: while a finger stays down on the map and moves, the walk follows it
  cv.addEventListener('pointermove', (e) => {
    if (!hold || e.pointerId !== hold.id || busy()) return;
    if (!hold.steer && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 14) return;
    hold.steer = true; if (nowT - hold.t < 0.12) return; hold.t = nowT;
    const wx = e.clientX / zoom + cam.x, wy = e.clientY / zoom + cam.y, tx = Math.floor(wx / T), ty = Math.floor(wy / T);
    if (walkToTile(tx, ty, null)) tapFx = { x: tx * T + 16, y: ty * T + 24, t0: nowT, ok: true, quiet: true };
  });
  const release = (e) => { if (hold && e.pointerId === hold.id) hold = null; };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
  // title
  $('#newBtn').onclick = () => { ac(); newGame(); };
  $('#continueBtn').onclick = guard(() => { ac(); resumeSaved(loadSave()); });
  $('#replayBtn').onclick = () => { ac(); openReplayMenu(); };
  $('#settingsBtn').onclick = () => openSettings();
  $('#aboutBtn').onclick = () => { openModal('<h2>About</h2><p>Lantern of Reason is a prototype campaign: eight missions across the island city of Aster' + (Object.keys(MODS).length + 1 >= 8 ? '.' : ', of which the first ' + (Object.keys(MODS).length + 1) + ' are built.') + ' It tests two things: whether investigating is fun, and whether players can explain why an argument fails without leaning on its label.</p><p>Lantern Academy is a school to explore: try each idea with your hands, then use it in the story.</p><p>In a debate, choose Show what you found\u2026 to put a piece of evidence forward. Some evidence answers a claim outright, some only chips at it, and some doesn\u2019t bear on it at all. The crowd cheers what it likes to hear, which isn\u2019t always the same thing.</p><p class="sub">Keyboard: arrows or WASD to move, Space to talk, L for the lantern, J for the journal, Esc to close. On a phone: the pad, or tap where you want to go.</p><button class="btn ghost" id="aboutSources">Sources and notes</button>', 'about'); $('#aboutSources').onclick = () => openSources(); };
  $('#introNext').onclick = introNext;
  $('#introSkip').onclick = introDone;
}

/* ---------------- The Bridge of Always (v0.8.0) ----------------
   The counterexample bench, played as a toy. Hob builds a bridge on a claim about every case. The gate lets through only
   what the claim is about; whatever crosses either fits the claim (the bridge holds) or goes against it (the bridge falls).
   The player picks a traveller, says what it will do, and watches. Then the bridge is rebuilt on a new claim and the same
   travellers test it. Every outcome is computed (ACL.fate, ACL.breaker, ACL.stands); nothing is looked up.
   It is the bench `counterexample` of the Argument Workshop: same id, same four steps, same card and skill. */
const BR_STAGE = { show: 'Watch and try', guide: 'With help', practice: 'Practise', apply: 'On your own' };
const BR_FATE = { outside: 'Turned back at the gate', fits: 'Crosses safely', counter: 'Breaks the bridge' };
const BR_DID = { outside: 'turned back', fits: 'crossed', counter: 'broke the bridge' };
const BR_X = { l: 0.33, r: 0.72, gate: 0.30, mid: 0.525, hob: 0.93, ground: 0.60, water: 0.82 };
let BR = null, brFrom = 'workshop';
function bridgeBench() { return ACADEMY.WORKSHOPS.argument.benches.find((b) => b.id === 'counterexample'); }
function brStop() { if (BR) { cancelAnimationFrame(BR.raf); BR.token = null; } BR = null; }
function openBridge(wid, bench, i) {
  if (!acState()) return;
  brStop(); arStop(); ciStop();
  const st = bench.steps[i], stage = stageOf(st, i), N = bench.steps.length, n = st.cases.length;
  WS = { wid, bench: bench.id, step: i }; SFX.door();
  openModal('<div class="thwrap thc thsolo brwrap"><h2 class="sr-only">The Bridge of Always</h2><div class="thtop"><span id="brTop"></span></div>' +
    '<div class="thsay"><div class="thbub thA on" id="brSay" aria-live="off"></div></div>' +
    '<div class="thstage brstage"><canvas id="brCv" aria-hidden="true"></canvas></div>' +
    '<div class="thcoach" id="brCoach"><p class="thtask" id="brTask"></p><p class="pmsg" id="brMsg" role="status" hidden></p></div>' +
    '<div class="thwork brwork" id="brWork"></div><div class="row btns" id="brBtns"></div></div>', 'bridge');
  const order = st.cases.map((c, k) => k).sort((a, b) => hash(a, i + 11, S.seed % 997) - hash(b, i + 11, S.seed % 997));
  BR = { wid, bench, i, st, stage, phase: 'send', busy: false, sel: null, miss: 0, tried: {}, token: {}, raf: 0, across: 0, dpr: 1,
    deck: { state: 'whole', t: 0, word: st.claim.word }, gate: { ok: true, t: -9e9 }, hob: { re: null, t: 0 }, drops: [],
    who: st.cases.map((c, k) => { const pos = order.indexOf(k), home = 0.065 + pos * (0.175 / Math.max(1, n - 1)); return { c, k, home, x: home, fx: null, tx: 0, t0: 0, dur: 1, state: 'wait', face: 'r', st: 0 }; }),
    order };
  $('#brTop').textContent = (i + 1) + ' of ' + N + ' · ' + st.title + ' · ' + BR_STAGE[stage];
  $('#modalClose').setAttribute('aria-label', 'Leave the bridge');
  modalOnClose = () => { brStop(); WS = null; $('#modalClose').setAttribute('aria-label', 'Close'); };
  brSize(); BR.raf = requestAnimationFrame(brLoop);
  $('#brMsg').onclick = () => brMsg(null);
  if (!brSize.wired) { brSize.wired = true; window.addEventListener('resize', () => { if (BR) brSize(); }); }
  brSay(esc(st.brag) + ' <b>' + esc(st.claim.t) + '</b>');
  announce('The Bridge of Always. Bridge ' + (i + 1) + ' of ' + N + ': ' + st.title + '. Hob says: ' + st.brag + ' ' + st.claim.t + ' The gate lets through only ' + st.claim.about + '.');
  brTray();
  if (stage === 'show' && st.demo) {
    // SHOW: one demonstrated move, then the player's turn
    const w = BR.who.find((x) => x.c.id === st.demo.send);
    BR.phase = 'demo'; BR.busy = true; brLock(true); brTask(st.t);
    brSeq([brWait(1100), (next) => { const b = brBtn(w.k); if (b) b.classList.add('demohl'); w.st = performance.now(); brTask(st.demo.say); announce(st.demo.say); next(); }, brWait(1500), () => brSend(w.k, ACL.fate(st.claim, w.c.v), true)]);
  } else { brTask(st.t); brButtons([]); }
}
function brSize() { const c = $('#brCv'); if (!c || !BR) return; const r = c.parentNode.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2.5); c.width = Math.max(10, Math.round(r.width * d)); c.height = Math.max(10, Math.round(r.height * d)); BR.dpr = d; }
/* on a small screen the stage gives up some height when the words and buttons below it would not otherwise fit */
function brFit() {
  const wk = $('#brWork'), wrap = wk && wk.closest('.brwrap'); if (!wrap || !BR) return;
  wrap.classList.remove('tight'); if (wk.scrollHeight > wk.clientHeight + 2) wrap.classList.add('tight');
  brSize();
}
function brSay(html) { const el = $('#brSay'); if (el) el.innerHTML = '<span class="thwho">Hob</span>' + html; brFit(); }
function brTask(t) { const el = $('#brTask'); if (el) el.textContent = t; brFit(); }
function brMsg(ok, t) { const m = $('#brMsg'); if (!m) return; const c = $('#brCoach'), wk = $('#brWork'); if (wk) wk.classList.toggle('hasmsg', t != null); if (t == null) { m.hidden = true; c.classList.remove('msg'); brFit(); return; } m.hidden = false; c.classList.add('msg'); m.className = 'pmsg ' + (ok === true ? 'good' : ok === false ? 'bad' : ''); m.textContent = t; brFit(); announce(t); if (ok === true) SFX.good(); else if (ok === false) SFX.wrong(); }
function brButtons(list) {
  const box = $('#brBtns'); if (!box) return; box.innerHTML = '';
  for (const [label, fn, primary, id] of list) { const b = document.createElement('button'); b.className = 'btn' + (primary ? ' primary' : ''); b.textContent = label; if (id) b.id = id; b.onclick = fn; box.appendChild(b); }
  const out = document.createElement('button'); out.className = 'btn'; out.id = 'brLeave'; out.textContent = 'Leave'; out.setAttribute('aria-label', 'Leave the bridge'); out.onclick = () => { modalOnClose && modalOnClose(); modalOnClose = null; closeModal(); }; box.appendChild(out);
  box.classList.toggle('only-leave', !list.length); brFit();
  const p = box.querySelector('.primary'); if (p && !isTouch) p.focus({ preventScroll: true });
}
function brBtn(k) { return document.querySelector('#brTray .brwho[data-k="' + k + '"]'); }
function brLock(on) { document.querySelectorAll('#brWork button').forEach((b) => { if (on) { if (!b.disabled) { b.disabled = true; b.dataset.lock = '1'; } } else if (b.dataset.lock) { b.disabled = false; delete b.dataset.lock; } }); }
/* a tiny sequencer: each step calls next() when it is done; leaving the bridge drops whatever is still queued */
function brSeq(steps) { if (!BR) return; const tok = BR.token = {}; let j = 0; const next = () => { if (!BR || BR.token !== tok) return; const f = steps[j++]; if (f) f(next); }; next(); }
const brWait = (ms) => (next) => setTimeout(next, SET.reduced ? Math.min(ms, 80) : ms);
const brMove = (w, x, ms) => (next) => { const d = SET.reduced ? 0 : ms; w.fx = w.x; w.tx = x; w.t0 = performance.now(); w.dur = Math.max(1, d); w.face = x >= w.x ? 'r' : 'l'; setTimeout(() => { w.x = x; w.fx = null; next(); }, d + 30); };
/* the travellers waiting on the bank, as buttons: pick one, then say what it will do */
function brTray() {
  const st = BR.st;
  $('#brWork').innerHTML = '<p class="brgate">The gate lets through only <b>' + esc(st.claim.about) + '</b>.</p><div class="brtray" id="brTray">' +
    BR.order.map((k) => { const c = st.cases[k]; return '<button class="brwho" data-k="' + k + '" aria-pressed="false"><canvas class="bricon" width="72" height="72" aria-hidden="true"></canvas><span class="brlab"><span class="brname">' + esc(c.t) + '</span><small class="brdid" hidden></small></span></button>'; }).join('') +
    '</div><div class="brpred" id="brPred" hidden></div>';
  document.querySelectorAll('#brTray .brwho').forEach((b) => {
    const k = +b.dataset.k, c = st.cases[k], g = b.querySelector('canvas').getContext('2d'), s = c.draw.kind === 'person' ? 1.2 : 2.3;
    brDrawWho(g, c.draw, 36, 66, s, 0, { still: true });
    b.onclick = () => brPick(k);
  });
}
function brPick(k) {
  if (!BR || BR.busy || BR.phase !== 'send') return; const w = BR.who[k]; if (w.state !== 'wait') return;
  const st = BR.st, c = w.c, help = BR.stage === 'show' || BR.stage === 'guide' || (BR.stage === 'practice' && BR.miss >= 1) || BR.miss >= 2;
  BR.sel = k; w.st = performance.now(); brMsg(null);
  document.querySelectorAll('#brTray .brwho').forEach((b) => { const on = +b.dataset.k === k; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  const pr = $('#brPred'); pr.hidden = false;
  pr.innerHTML = '<p class="brq"><b>' + esc(c.d || c.t) + '.</b> What will happen at the bridge?</p>' + (help ? '<p class="brask">Ask: ' + esc(st.ask[0]) + ' ' + esc(st.ask[1]) + '</p>' : '') +
    '<div class="brpreds">' + ['outside', 'fits', 'counter'].map((f) => '<button class="brp" data-p="' + f + '">' + BR_FATE[f] + '</button>').join('') + '</div>';
  pr.insertAdjacentHTML('beforeend', '<button class="brback" id="brBack">Pick a different traveller</button>');
  pr.querySelectorAll('.brp').forEach((b) => { b.onclick = () => brSend(k, b.dataset.p, false); });
  const wk = $('#brWork'); wk.classList.remove('solo'); wk.scrollTop = 0; brFit();
  if (wk.scrollHeight > wk.clientHeight + 2) { wk.classList.add('solo'); brFit(); }   // a small screen: the choices take the travellers' place
  $('#brBack').onclick = () => brUnpick();
  announce((c.d || c.t) + '. What will happen at the bridge? ' + (help ? st.ask.join(' ') : ''));
  if (!isTouch) pr.querySelector('.brp').focus({ preventScroll: true });
}
function brUnpick() { if (!BR || BR.busy) return; BR.sel = null; const wk = $('#brWork'); wk.classList.remove('solo'); const pr = $('#brPred'); if (pr) pr.hidden = true; document.querySelectorAll('#brTray .brwho').forEach((b) => { b.classList.remove('sel'); b.setAttribute('aria-pressed', 'false'); }); brFit(); }
/* one traveller sets off. The gate decides whether the claim is about it; the bridge decides whether it goes against the claim. */
function brSend(k, pred, auto) {
  if (!BR) return; const st = BR.st, w = BR.who[k], fate = ACL.fate(st.claim, w.c.v);
  BR.busy = true; BR.sel = null; brLock(true); const pr = $('#brPred'); if (pr) pr.hidden = true; $('#brWork').classList.remove('solo');
  const steps = [brMove(w, BR_X.gate - 0.035, 650), (next) => { BR.gate = { ok: fate !== 'outside', t: performance.now() }; if (fate !== 'outside') SFX.blip(); next(); }, brWait(520)];
  if (fate === 'outside') steps.push(brMove(w, w.home, 600), (next) => { w.state = 'turned'; w.face = 'r'; next(); });
  else if (fate === 'fits') steps.push(brMove(w, 0.785 + BR.across * 0.045, 1250), (next) => { w.state = 'across'; w.st = performance.now(); BR.across++; next(); });
  else steps.push(brMove(w, BR_X.mid, 720), (next) => { brBreak(w); next(); }, brWait(950));
  steps.push(() => brSent(k, pred, fate, auto));
  brSeq(steps);
}
function brBreak(w) {
  const now = performance.now(); BR.deck.state = 'broken'; BR.deck.t = now; w.state = 'splash'; w.st = now; BR.hob = { re: 'shock', t: now }; SFX.bad();
  if (!SET.reduced) for (let j = 0; j < 14; j++) BR.drops.push({ a: -Math.PI * (0.15 + 0.7 * hash(j, 3, now % 991)), v: 0.5 + hash(j, 7, now % 997), t: now + 380 });
}
function brSent(k, pred, fate, auto) {
  if (!BR) return; const st = BR.st, w = BR.who[k], c = w.c, b = brBtn(k);
  BR.busy = false; brLock(false);
  if (b) { b.classList.remove('sel', 'demohl'); b.classList.add('used', 'f-' + fate); b.disabled = true; b.setAttribute('aria-pressed', 'false'); const d = b.querySelector('.brdid'); d.hidden = false; d.textContent = BR_DID[fate]; b.setAttribute('aria-label', c.t + ': ' + BR_DID[fate]); }
  if (auto) brMsg(null, c.why);
  else if (pred === fate) brMsg(true, 'As you said. ' + c.why);
  else { BR.miss++; brMsg(false, 'Not as you said. ' + c.why); }
  if (fate === 'counter') {
    BR.phase = 'broken'; brSay(esc(st.brag) + ' <b><s>' + esc(st.claim.t) + '</s></b><em class="thaside">(My bridge!)</em>');
    brTask('Down it goes. One counterexample was enough.');
    brButtons([['Rebuild the bridge', () => brRepair(), true, 'brNext']]);
  } else {
    BR.phase = 'send';
    brTask(auto ? 'Your turn. Pick a traveller, then say what it will do. Can you bring the bridge down?' : 'Pick another traveller. Which one can bring the bridge down?');
    brButtons([]);
  }
}
/* the bridge is down: which claim should the new one stand on? The same travellers test it. */
function brRepair() {
  if (!BR) return; const st = BR.st, show = BR.stage === 'show';
  BR.phase = 'repair'; brMsg(null);
  const order = st.repairs.map((r, j) => j).sort((a, b) => hash(a, BR.i + 5, S.seed % 991) - hash(b, BR.i + 5, S.seed % 991));
  $('#brWork').innerHTML = '<div class="brsigns" id="brSigns">' + order.map((j) => '<button class="brsign" data-q="' + st.repairs[j].q + '"><span>' + esc(st.repairs[j].t) + '</span><small hidden></small></button>').join('') + '</div>';
  document.querySelectorAll('#brSigns .brsign').forEach((b) => { b.onclick = () => brTry(b.dataset.q, false); });
  $('#brWork').scrollTop = 0;
  brTask('Hob wants to rebuild. Which claim should the new bridge stand on?' + (BR.stage === 'guide' || show ? ' Ask what the counterexample really showed.' : ''));
  brButtons([]);
  if (show && st.demo && st.demo.repair) {
    BR.busy = true; brLock(true);
    brSeq([brWait(900), (next) => { const b = document.querySelector('#brSigns .brsign[data-q="' + st.demo.repair + '"]'); if (b) b.classList.add('demohl'); brTask(st.demo.resay); announce(st.demo.resay); next(); }, brWait(1300), () => brTry(st.demo.repair, true)]);
  }
}
function brTry(q, auto) {
  if (!BR || (BR.busy && !auto) || BR.tried[q]) return; const st = BR.st, r = st.repairs.find((x) => x.q === q), now = performance.now();
  BR.busy = true; brLock(true); brMsg(null);
  for (const w of BR.who) { w.state = 'wait'; w.x = w.home; w.fx = null; w.face = 'r'; } BR.across = 0;
  BR.deck = { state: 'rising', t: now, word: r.word }; BR.hob = { re: 'build', t: now };
  brSay((q === 'same' ? 'I’ll build it again, just the same:' : 'Then I’ll build it on this:') + ' <b>' + esc(r.t) + '</b>');
  brTask('The new bridge goes up. The same travellers will test it.'); announce('Hob rebuilds the bridge on: ' + r.t);
  const bk = ACL.breaker(st.claim, q, st.cases), steps = [brWait(850), (next) => { BR.deck.state = 'whole'; next(); }];
  const gate = (ok) => (next) => { BR.gate = { ok, t: performance.now() }; if (ok) SFX.blip(); next(); };
  if (!ACL.stands(st.claim, q, st.cases)) {
    const w = BR.who[bk];
    steps.push(brMove(w, BR_X.gate - 0.035, 600), gate(true), brWait(380), brMove(w, BR_X.mid, 700), (next) => { brBreak(w); next(); }, brWait(950), () => {
      if (!BR) return; BR.busy = false; brLock(false); BR.tried[q] = true;
      const b = document.querySelector('#brSigns .brsign[data-q="' + q + '"]'); if (b) { b.classList.remove('demohl'); b.classList.add('fell'); b.disabled = true; const sm = b.querySelector('small'); sm.hidden = false; sm.textContent = 'fell'; b.setAttribute('aria-label', r.t + ' (this bridge fell)'); b.parentNode.appendChild(b); $('#brWork').scrollTop = 0; }
      brSay('<b><s>' + esc(r.t) + '</s></b><em class="thaside">(Not again!)</em>');
      if (auto) brMsg(null, r.why); else brMsg(false, r.why);
      brTask(auto ? 'Your turn. Which of the other two claims can stand?' : 'Choose another claim.');
    });
  } else {
    // an honest claim stands on its counterexample: that traveller becomes the pier, and everyone else crosses or is turned back
    const ci = st.cases.findIndex((c) => ACL.isCounter(st.claim, c.v)), pier = BR.who[ci];
    steps.push(brMove(pier, BR_X.gate - 0.035, 600), gate(true), brWait(300), brMove(pier, BR_X.mid, 650), (next) => { pier.state = 'pier'; pier.st = performance.now(); BR.deck.pier = true; SFX.blip(); next(); }, brWait(500));
    for (const w of BR.who) if (w !== pier && ACL.fate(st.claim, w.c.v) === 'fits') steps.push(brMove(w, BR_X.gate - 0.035, 500), gate(true), brWait(250), brMove(w, 0.785 + BR.across * 0.045, 1100), (next) => { w.state = 'across'; w.st = performance.now(); BR.across++; next(); });
    steps.push(() => {
      if (!BR) return; BR.busy = false; BR.phase = 'done'; BR.hob = { re: 'cheer', t: performance.now() }; SFX.clue();
      brSay('<b>' + esc(r.t) + '</b><em class="thaside">(It holds!)</em>');
      brMsg(null); SFX.good();
      const N = BR.bench.steps.length, i = BR.i, wid = BR.wid, bench = BR.bench;
      $('#brWork').innerHTML = '<p class="thlesson">' + esc(st.lesson) + '</p>'; $('#brWork').scrollTop = 0; brTask(r.why); announce(r.why + ' ' + st.lesson);
      stepMark(bench, i);
      brButtons([[i + 1 < N ? 'Next bridge' : 'Finish', () => { modalOnClose = null; brStop(); $('#modalClose').setAttribute('aria-label', 'Close'); if (i + 1 < N) openBridge(wid, bench, i + 1); else finishBench(wid, bench); }, true, 'brNext']]);
    });
  }
  brSeq(steps);
}
/* travellers, drawn in the Academy's rounded, outlined style. (x, y) is where the feet stand; u is the unit size. */
function brDrawWho(g, d, x, y, u, t, o) {
  o = o || {}; const still = o.still || SET.reduced, hop = o.walking && !still ? Math.abs(Math.sin(t * 11)) * 2.4 * u : 0;
  g.save(); g.translate(x, y - hop - (o.lift || 0));
  if (d.kind === 'person') { personDraw(g, 0, 0, d.look, o.dir || 'r', still ? { key: 's', step: 0, bob: 0, blink: false } : poseOf(d.look, t, !!o.walking), (o.ps || 1.14) * u); g.restore(); return; }
  if (o.dir === 'l' && d.kind !== 'num' && d.kind !== 'shape') g.scale(-1, 1);
  g.scale(u, u); g.lineWidth = 1.3; g.strokeStyle = PROP_OL; g.lineJoin = 'round';
  const ell = (cx, cy, rx, ry, c, rot, line) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, rot || 0, 0, 7); g.fillStyle = c; g.fill(); if (line !== false) g.stroke(); };
  const poly = (pts, c) => { g.beginPath(); pts.forEach(([px, py], j) => (j ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); };
  const eye = (ex, ey, r) => { ell(ex, ey, r, r, '#fff', 0, false); ell(ex + r * 0.3, ey, r * 0.55, r * 0.55, '#1d1410', 0, false); };
  const feet = (c, w, y0) => { ell(-w, y0 || -1.5, 3.2, 1.8, c); ell(w, y0 || -1.5, 3.2, 1.8, c); };
  if (d.kind === 'sparrow') {
    g.strokeStyle = '#8a5a2a'; g.beginPath(); g.moveTo(-2, -5); g.lineTo(-2, 0); g.moveTo(3, -5); g.lineTo(3, 0); g.stroke(); g.strokeStyle = PROP_OL;
    poly([[-8, -12], [-17, -17], [-15, -8]], '#6a4e33'); ell(0, -11, 9.5, 7.5, '#8f6f4d'); ell(2.5, -9, 5.5, 4.2, '#dcc7a3', 0, false);
    ell(-2, -12.5, 6, 3.6, '#6a4e33', -0.35); ell(8, -18.5, 5.6, 5.4, '#7f5f40'); poly([[13, -20], [18.5, -18], [13, -16.2]], '#e4a531'); eye(9.4, -19.6, 1.7);
  } else if (d.kind === 'bat') {
    const fl = still ? 0 : Math.sin(t * 9) * 2.5;
    poly([[-4, -15], [-19, -22 + fl], [-15.5, -13], [-18, -7 + fl], [-4, -8]], '#3d384b'); poly([[4, -15], [19, -22 + fl], [15.5, -13], [18, -7 + fl], [4, -8]], '#3d384b');
    poly([[-5, -18], [-4, -25], [-1, -19]], '#4d475c'); poly([[1, -19], [4, -25], [5, -18]], '#4d475c');
    ell(0, -11.5, 6.4, 8.6, '#4d475c'); eye(-2.4, -14, 1.6); eye(2.4, -14, 1.6); feet('#3d384b', 2.6, -2);
  } else if (d.kind === 'penguin') {
    feet('#f0a030', 4.2); ell(0, -13.5, 9.2, 13, '#24242c'); ell(1.6, -11.5, 6.2, 9.6, '#f5f1e6', 0, false); ell(-8.2, -12, 2.6, 7.2, '#24242c', 0.22);
    poly([[6.5, -20], [12.5, -18.3], [6.5, -16.6]], '#f0a030'); eye(3.8, -21, 1.7);
  } else if (d.kind === 'num') {
    feet('#7a5a34', 4.5); ell(0, -13.5, 11.5, 11.5, '#f6e7bf'); g.strokeStyle = 'rgba(138,93,20,.55)'; g.beginPath(); g.arc(0, -13.5, 9, 0, 7); g.stroke(); g.strokeStyle = PROP_OL;
    g.fillStyle = '#3a2a18'; g.font = 'bold 16px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d.n), 0, -12.8);
  } else if (d.kind === 'shape') {
    const S2 = { square: ['#5b8fd0', [[-9.5, -21], [9.5, -21], [9.5, -2], [-9.5, -2]], [-3.6, 3.6, -12.5], 6], rect: ['#d07a5b', [[-15.5, -15], [15.5, -15], [15.5, -2], [-15.5, -2]], [-4.2, 4.2, -9], 9],
      tri: ['#7fb069', [[-12, -2], [12, -2], [0, -22.8]], [-3.2, 3.2, -8.5], 6], rhombus: ['#b07fd0', [[-12, -2], [4, -2], [12, -15.9], [-4, -15.9]], [-2.6, 4, -9.4], 5] }[d.shape];
    feet('#4a3a2a', S2[3]); poly(S2[1], S2[0]); eye(S2[2][0], S2[2][2], 1.8); eye(S2[2][1], S2[2][2], 1.8);
  }
  g.restore();
}
const BR_TALL = { person: 38, sparrow: 25, bat: 26, penguin: 27, num: 26, shape: 23 };
function brLoop(now) {
  if (!BR) return; BR.raf = requestAnimationFrame(brLoop);
  const c = $('#brCv'); if (!c) return; const g = c.getContext('2d'), W = c.width, H = c.height, u = H / 200, red = SET.reduced, t = now / 1000, st = BR.st;
  const gy = BR_X.ground * H, wy = BR_X.water * H, x0 = BR_X.l * W, x1 = BR_X.r * W, xm = BR_X.mid * W;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round';
  // sky, sun, hills, clouds
  const sky = g.createLinearGradient(0, 0, 0, wy); sky.addColorStop(0, st.sky); sky.addColorStop(1, '#f7efd9'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,236,170,.9)'; g.beginPath(); g.arc(W * 0.8, H * 0.17, 13 * u, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; for (let j = 0; j < 3; j++) { const cx = ((hash(j, 2, BR.i) * W + (red ? 0 : t * 4 * u * (1 + j * 0.4))) % (W + 80 * u)) - 40 * u, cy = H * (0.1 + 0.11 * j); g.beginPath(); g.ellipse(cx, cy, 20 * u, 6 * u, 0, 0, 7); g.ellipse(cx + 12 * u, cy - 4 * u, 13 * u, 6 * u, 0, 0, 7); g.fill(); }
  g.fillStyle = '#b9d3a6'; g.beginPath(); g.moveTo(0, gy); g.quadraticCurveTo(W * 0.25, gy - 46 * u, W * 0.5, gy - 8 * u); g.quadraticCurveTo(W * 0.78, gy - 52 * u, W, gy - 14 * u); g.lineTo(W, gy); g.closePath(); g.fill();
  // a traveller in the water bobs behind the water's surface
  const drawWho = (w) => {
    let x = w.x, walking = false; if (w.fx != null) { const p = Math.min(1, (now - w.t0) / w.dur); x = w.fx + (w.tx - w.fx) * p; walking = true; }
    let y = gy, lift = 0, ps = 1.14; const age = (now - w.st) / 1000;
    if (w.state === 'splash') { const f = red ? 1 : Math.min(1, age / 0.45); y = gy + (wy + 15 * u - gy) * f * f + (f >= 1 && !red ? Math.sin(t * 2.6) * 1.6 * u : 0); }
    else if (w.state === 'pier') { y = wy - 1 * u; ps = 0.8; }
    else if (w.state === 'across' && age < 1.2 && !red) lift = Math.abs(Math.sin(age * 8)) * 6 * u * (1 - age / 1.2);
    else if (w.state === 'wait' && BR.sel === w.k && !red) lift = Math.abs(Math.sin((now - w.st) / 160)) * 3.5 * u;
    else if (w.state === 'wait' && age < 0.5 && age >= 0 && !red) lift = Math.sin(age / 0.5 * Math.PI) * 5 * u;
    if (w.state !== 'splash' && w.state !== 'pier') { g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x * W, gy + 1.5 * u, 9 * u, 2.4 * u, 0, 0, 7); g.fill(); }
    brDrawWho(g, w.c.draw, x * W, y, u, t + w.k, { dir: w.face, walking, lift, ps });
    if (w.state === 'turned') { g.fillStyle = 'rgba(160,50,40,.9)'; g.font = 'bold ' + Math.round(11 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('✕', x * W, gy - (BR_TALL[w.c.draw.kind] + 6) * u); }
  };
  for (const w of BR.who) if (w.state === 'splash') drawWho(w);
  // water
  const wg = g.createLinearGradient(0, wy, 0, H); wg.addColorStop(0, 'rgba(74,144,186,.92)'); wg.addColorStop(1, '#2f6f96'); g.fillStyle = wg; g.fillRect(0, wy, W, H - wy);
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.2 * u; for (let j = 0; j < 7; j++) { const wx = ((hash(j, 4, 2) * W + (red ? 0 : t * 9 * u)) % W), wy2 = wy + (4 + (j % 3) * 9) * u; g.beginPath(); g.moveTo(wx, wy2); g.quadraticCurveTo(wx + 5 * u, wy2 - 2.2 * u, wx + 10 * u, wy2); g.stroke(); }
  // an honest bridge stands on its counterexample: a rock, the traveller, and a stone cap up to the deck
  const pier = BR.who.find((w) => w.state === 'pier');
  if (pier) { g.fillStyle = '#8d857a'; g.strokeStyle = PROP_OL; g.lineWidth = 1.2 * u; g.beginPath(); g.ellipse(xm, wy + 3 * u, 17 * u, 5.5 * u, 0, 0, 7); g.fill(); g.stroke(); drawWho(pier);
    const top = wy - 1 * u - BR_TALL[pier.c.draw.kind] * (pier.c.draw.kind === 'person' ? 0.8 : 1) * u, capH = top - (gy + 5 * u); if (capH > 0) rr(g, xm - 8 * u, gy + 5 * u, 16 * u, capH + 1.5 * u, 2 * u, '#b0a796', 1.2 * u); }
  // banks
  for (const [bx, bw] of [[0, x0], [x1, W - x1]]) { g.fillStyle = '#7a5d3e'; g.fillRect(bx, gy + 5 * u, bw, H - gy); g.fillStyle = '#86b36a'; g.strokeStyle = PROP_OL; g.lineWidth = 1.2 * u; rrect(g, bx - 4 * u, gy - 1 * u, bw + 8 * u, 8 * u, 3 * u); g.fill(); g.stroke(); }
  // the bridge: planks, rope rail and the plaque with the claim's first word
  const dk = BR.deck, age = now - dk.t, NP = 7, pw = (x1 - x0) / NP;
  for (let j = 0; j < NP; j++) {
    let dy = 0, rot = 0, a = 1;
    if (dk.state === 'broken') { const f = red ? 2 : Math.max(0, age - Math.abs(j - 3) * 55) / 1000; if (j === 0 || j === NP - 1) { rot = (j ? -1 : 1) * Math.min(0.5, f * 2.2); dy = Math.min(6 * u, f * 30 * u); } else { dy = 520 * u * f * f; rot = f * (j % 2 ? 3 : -3); if (gy + dy > H) continue; } }
    else if (dk.state === 'rising') { const f = red ? 1 : Math.min(1, Math.max(0, (age - j * 45) / 420)); dy = (1 - f) * (wy - gy + 10 * u); a = 0.35 + 0.65 * f; }
    g.save(); g.globalAlpha = a; g.translate(x0 + (j + 0.5) * pw, gy + 2 * u + dy); g.rotate(rot); rr(g, -pw / 2 + 0.6 * u, -3.5 * u, pw - 1.2 * u, 7 * u, 1.6 * u, j % 2 ? '#a8743f' : '#b98248', 1.1 * u); g.restore();
  }
  for (const px of [x0 - 2 * u, x1 + 2 * u]) rr(g, px - 2 * u, gy - 17 * u, 4 * u, 18 * u, 1.2 * u, '#6e4a2c', 1.1 * u);
  if (dk.state === 'whole') {
    g.strokeStyle = '#6e4a2c'; g.lineWidth = 1.6 * u; g.beginPath(); g.moveTo(x0 - 2 * u, gy - 15 * u); g.quadraticCurveTo(xm, gy - 7 * u, x1 + 2 * u, gy - 15 * u); g.stroke();
    g.font = 'bold ' + Math.round(11 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(dk.word).width;
    rr(g, xm - tw / 2 - 6 * u, gy - 35 * u, tw + 12 * u, 16 * u, 3 * u, '#f6e7bf', 1.2 * u); g.fillStyle = '#3a2a18'; g.fillText(dk.word, xm, gy - 26.6 * u);
    g.strokeStyle = '#6e4a2c'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(xm - tw / 3, gy - 19 * u); g.lineTo(xm - tw / 3, gy - 9.5 * u); g.moveTo(xm + tw / 3, gy - 19 * u); g.lineTo(xm + tw / 3, gy - 9.5 * u); g.stroke();
  }
  // the gate, with what the claim is about on its sign, and a lamp that shows its last decision
  const gx = BR_X.gate * W, gAge = now - BR.gate.t, lit = gAge < 1300;
  rr(g, gx - 11 * u, gy - 40 * u, 4 * u, 41 * u, 1.4 * u, '#8d857a', 1.1 * u); rr(g, gx + 7 * u, gy - 40 * u, 4 * u, 41 * u, 1.4 * u, '#8d857a', 1.1 * u);
  const words = st.claim.gate.length > 8 && st.claim.gate.includes(' ') ? (() => { const ws = st.claim.gate.split(' '); let best = null; for (let h = 1; h < ws.length; h++) { const two = [ws.slice(0, h).join(' '), ws.slice(h).join(' ')], m = Math.max(two[0].length, two[1].length); if (!best || m < best[0]) best = [m, two]; } return best[1]; })() : [st.claim.gate];
  g.font = 'bold ' + Math.round(9.5 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const sw = Math.max(...words.map((x) => g.measureText(x).width)) + 9 * u, sh = (words.length * 10.5 + 5) * u;
  rr(g, gx - sw / 2, gy - 43 * u - sh, sw, sh, 2.5 * u, '#2f2620', 1.1 * u); g.fillStyle = '#e8d6a8'; words.forEach((x, j) => g.fillText(x, gx, gy - 43 * u - sh + (j * 10.5 + 8) * u));
  rr(g, gx - 13 * u, gy - 44 * u, 26 * u, 5 * u, 1.6 * u, '#9a9184', 1.1 * u);
  if (lit) { g.fillStyle = BR.gate.ok ? '#5fae5f' : '#c0392b'; g.beginPath(); g.arc(gx, gy - 31 * u, 6.5 * u, 0, 7); g.fill(); g.strokeStyle = PROP_OL; g.lineWidth = 1.1 * u; g.stroke(); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(9 * u) + 'px sans-serif'; g.fillText(BR.gate.ok ? '✓' : '✕', gx, gy - 30.5 * u);
    if (!BR.gate.ok) rr(g, gx - 11 * u, gy - 17 * u, 22 * u, 3.5 * u, 1.2 * u, '#c0392b', 1 * u); }
  // travellers on the banks and the bridge, then Hob
  for (const w of BR.who) if (w.state !== 'splash' && w.state !== 'pier') drawWho(w);
  { const hb = BR.hob, a2 = (now - hb.t) / 1000; let dx = 0, dy = 0;
    if (!red) { if (hb.re === 'shock' && a2 < 0.9) { dx = Math.sin(a2 * 40) * 3 * u * (1 - a2 / 0.9); dy = -Math.sin(Math.min(1, a2 / 0.35) * Math.PI) * 10 * u; } if (hb.re === 'cheer' && a2 < 2) dy = -Math.abs(Math.sin(a2 * 7)) * 9 * u * (1 - a2 / 2); if (hb.re === 'build' && a2 < 0.8) dy = Math.sin(a2 / 0.8 * Math.PI * 2) * 2 * u; }
    const hx = BR_X.hob * W; g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(hx, gy + 1.5 * u, 10 * u, 2.6 * u, 0, 0, 7); g.fill();
    brDrawWho(g, { kind: 'person', look: ACADEMY.looks.hob }, hx + dx, gy + dy, u, t, { dir: 'l' }); }
  // splash
  BR.drops = BR.drops.filter((d) => now - d.t < 700);
  g.fillStyle = 'rgba(210,235,250,.9)'; for (const d of BR.drops) { const a2 = (now - d.t) / 700; if (a2 < 0) continue; const r = a2 * d.v * 46 * u; g.globalAlpha = 1 - a2; g.beginPath(); g.arc(xm + Math.cos(d.a) * r, wy + Math.sin(d.a) * r + a2 * a2 * 26 * u, (1.5 + 2 * (1 - a2)) * u, 0, 7); g.fill(); g.globalAlpha = 1; }
}

/* ---------------- The Keystone Arch (v0.8.1) ----------------
   The premises-and-conclusions bench, played as a toy. An argument is an arch: the conclusion is the keystone at the top and
   the premises hold it up. The sentences start as numbered stones on the ground. The player picks the keystone (the wrong
   stone wobbles and falls back), and the rest go up into the arch. Then the player pulls each stone and says first what will
   happen: a premise makes the arch sag and Mira puts it back; a remark comes out, the arch closes up without it, and it is
   set aside. Roles are authored (whether a sentence supports a conclusion isn't computable); the arch only shows what each
   role means. It is the bench `argument` of the Argument Workshop: same id, four steps, card and skill. */
const AR_ASK_KEY = 'Ask: which sentence do the others give reasons for?';
const AR_ASK_PULL = 'Ask: is it a reason to believe the keystone? If it goes, does the argument lose support?';
const AR_FATE = { premise: 'The arch sags', neither: 'Nothing moves' };
const AR_DID = { premise: 'holds it up', neither: 'held nothing up' };
let AR = null;
function arStop() { if (AR) cancelAnimationFrame(AR.raf); AR = null; }
function openArch(wid, bench, i) {
  if (!acState()) return;
  arStop(); brStop(); ciStop();
  const st = bench.steps[i], stage = stageOf(st, i), N = bench.steps.length, S2 = st.sentences;
  const ci = S2.findIndex((x) => x.role === 'conclusion'), others = S2.map((x, k) => k).filter((k) => k !== ci);
  // the arch's two sides: premises alternate first, so each side always keeps one; remarks join a side at a seeded place;
  // within a side the order is shuffled, so a stone's place never tells you its role
  const seed = (S && S.seed ? S.seed % 997 : 7) + i * 31, side = { L: [], R: [] };
  others.filter((k) => S2[k].role === 'premise').forEach((k, j) => side[j % 2 ? 'R' : 'L'].push(k));
  others.filter((k) => S2[k].role !== 'premise').forEach((k, j) => side[hash(k, j, seed) < 0.5 ? 'L' : 'R'].push(k));
  for (const sd of ['L', 'R']) side[sd].sort((a, b) => hash(a, 3, seed) - hash(b, 3, seed));
  WS = { wid, bench: bench.id, step: i }; SFX.door();
  openModal('<div class="thwrap thc thsolo brwrap arwrap"><h2 class="sr-only">The Keystone Arch</h2><div class="thtop"><span id="arTop"></span></div>' +
    '<div class="thsay"><div class="thbub thA on" id="arSay" aria-live="off"></div></div>' +
    '<div class="thstage brstage arstage"><canvas id="arCv" aria-hidden="true"></canvas></div>' +
    '<div class="thcoach" id="arCoach"><p class="thtask" id="arTask"></p><p class="pmsg" id="arMsg" role="status" hidden></p></div>' +
    '<div class="thwork brwork" id="arWork"></div><div class="row btns" id="arBtns"></div></div>', 'bridge arch');
  AR = { wid, bench, i, st, stage, ci, side, member: new Set(others), lay: {}, phase: 'key', busy: false, sel: null, miss: 0, raf: 0, dpr: 1,
    sag: 0, sagT: 0, shake: 0, built: 0, builtT: 0, mira: { re: null, t: 0 }, dust: [], set: 0,
    stones: S2.map((x, k) => ({ k, at: { p: k }, from: null, t0: 0, dur: 1, state: 'pile' })) };
  $('#arTop').textContent = (i + 1) + ' of ' + N + ' · ' + st.title + ' · ' + BR_STAGE[stage];
  $('#modalClose').setAttribute('aria-label', 'Leave the arch');
  modalOnClose = () => { arStop(); WS = null; $('#modalClose').setAttribute('aria-label', 'Close'); };
  arSize(); AR.raf = requestAnimationFrame(arLoop);
  $('#arMsg').onclick = () => arMsg(null);
  if (!arSize.wired) { arSize.wired = true; window.addEventListener('resize', () => { if (AR) arSize(); }); }
  arSay(esc(st.say));
  announce('The Keystone Arch. Arch ' + (i + 1) + ' of ' + N + ': ' + st.title + '. Mira says: ' + st.say + ' The stones: ' + S2.map((x, k) => (k + 1) + ', ' + x.t).join(' '));
  arTray();
  if (stage === 'show' && st.demo) {
    // SHOW: Mira sets the keystone and pulls one premise herself, then it is the player's turn
    AR.busy = true; arLock(true); arTask(st.t);
    arSeq([brWait(1000), (next) => { arBtn(ci).classList.add('demohl'); arTask(st.demo.key); announce(st.demo.key); next(); }, brWait(1300),
      (next) => arKey(ci, true, next), brWait(700),
      (next) => { const b = arBtn(st.demo.pull); if (b) b.classList.add('demohl'); arTask(st.demo.pullSay); announce(st.demo.pullSay); next(); }, brWait(1300),
      () => arPull(st.demo.pull, 'premise', true)]);
  } else if (S2[ci].given) {
    AR.busy = true; arLock(true); arTask(st.t);
    arSeq([brWait(500), (next) => arKey(ci, true, next), () => { AR.busy = false; arLock(false); AR.phase = 'pull'; arTask(st.t); arButtons([]); }]);
  } else { arTask(st.t + ' Pick the keystone: the claim the other sentences are reasons for.'); arButtons([]); arHelp(); }
}
function arSize() { const c = $('#arCv'); if (!c || !AR) return; const r = c.parentNode.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2.5); c.width = Math.max(10, Math.round(r.width * d)); c.height = Math.max(10, Math.round(r.height * d)); AR.dpr = d; }
/* on a small screen the stage gives up some height when the words and buttons below it would not otherwise fit */
function arFit() {
  const wk = $('#arWork'), wrap = wk && wk.closest('.arwrap'); if (!wrap || !AR) return;
  wrap.classList.remove('tight'); if (wk.scrollHeight > wk.clientHeight + 2) wrap.classList.add('tight');
  arSize();
}
function arSay(html) { const el = $('#arSay'); if (el) el.innerHTML = '<span class="thwho">Mira</span>' + html; arFit(); }
function arTask(t) { const el = $('#arTask'); if (el) el.textContent = t; arFit(); }
function arMsg(ok, t) {
  const m = $('#arMsg'); if (!m) return; const c = $('#arCoach'), wk = $('#arWork'), wr = wk && wk.closest('.arwrap');
  if (wk) wk.classList.toggle('hasmsg', t != null); if (wr) wr.classList.toggle('msgon', t != null);
  if (t == null) { m.hidden = true; c.classList.remove('msg'); arFit(); return; }
  m.hidden = false; c.classList.add('msg'); m.className = 'pmsg ' + (ok === true ? 'good' : ok === false ? 'bad' : ''); m.textContent = t; arFit();
  if (wk && !wk.classList.contains('solo')) wk.scrollTop = 0;   // back to the top, so the first stone shows
  announce(t); if (ok === true) SFX.good(); else if (ok === false) SFX.wrong();
}
function arButtons(list) {
  const box = $('#arBtns'); if (!box) return; box.innerHTML = '';
  for (const [label, fn, primary, id] of list) { const b = document.createElement('button'); b.className = 'btn' + (primary ? ' primary' : ''); b.textContent = label; if (id) b.id = id; b.onclick = fn; box.appendChild(b); }
  // like any bench: Leave goes back to the Workshop's list, and stays visible while working
  const out = document.createElement('button'); out.className = 'btn'; out.id = 'arLeave'; out.textContent = 'Leave'; out.setAttribute('aria-label', 'Leave the arch, back to the Workshop');
  out.onclick = () => { const wid = AR && AR.wid; modalOnClose && modalOnClose(); modalOnClose = null; if (wid) openWorkshop(wid); else closeModal(); }; box.appendChild(out);
  box.classList.toggle('only-leave', !list.length); arFit();
  const p = box.querySelector('.primary'); if (p && !isTouch) p.focus({ preventScroll: true });
}
function arBtn(k) { return document.querySelector('#arTray .arstone[data-k="' + k + '"]'); }
function arLock(on) { document.querySelectorAll('#arWork button').forEach((b) => { if (on) { if (!b.disabled) { b.disabled = true; b.dataset.lock = '1'; } } else if (b.dataset.lock) { b.disabled = false; delete b.dataset.lock; } }); }
/* a sequence of timed steps; sequences can nest (the demonstration runs the keystone's own), and leaving the arch drops them all */
function arSeq(steps) { if (!AR) return; const owner = AR; let j = 0; const next = () => { if (AR !== owner) return; const f = steps[j++]; if (f) f(next); }; next(); }
/* move a stone to a place: { p } the pile, { s: k } its place in the arch, { key } the keystone, { q } the remarks' corner, { out: k } pulled out */
const arMove = (k, at, ms) => (next) => { const o = AR.stones[k], d = SET.reduced ? 0 : ms; o.from = o.at; o.at = at; o.t0 = performance.now(); o.dur = Math.max(1, d); setTimeout(() => { if (AR) o.from = null; next(); }, d + 30); };
/* help fades: always in Watch-and-try and With help; after one miss when practising; after two on your own */
function arHelpOn() { return AR.stage === 'show' || AR.stage === 'guide' || (AR.stage === 'practice' && AR.miss >= 1) || AR.miss >= 2; }
function arHelp() {
  const w = $('#arWork'); if (!w) return; let h = $('#arAsk');
  if (!h) { w.insertAdjacentHTML('afterbegin', '<p class="brask arask" id="arAsk" hidden></p>'); h = $('#arAsk'); }
  h.hidden = !arHelpOn(); h.textContent = AR.phase === 'key' ? AR_ASK_KEY : AR_ASK_PULL; arFit(); w.scrollTop = 0;
}
function arTray() {
  const st = AR.st;
  $('#arWork').innerHTML = '<div class="artray" id="arTray">' + st.sentences.map((x, k) => '<button class="arstone" data-k="' + k + '" aria-pressed="false"><span class="arnum" aria-hidden="true">' + (k + 1) + '</span><span class="artext">' + esc(x.t) + '<small class="ardid" hidden></small></span></button>').join('') + '</div><div class="brpred arpred" id="arPred" hidden></div>';
  document.querySelectorAll('#arTray .arstone').forEach((b) => { b.onclick = () => arTap(+b.dataset.k); });
}
function arTap(k) {
  if (!AR || AR.busy) return;
  if (AR.phase === 'key') return arKey(k, false);
  if (AR.phase !== 'pull') return;
  const o = AR.stones[k]; if (k === AR.ci || o.state !== 'ring') return;
  const st = AR.st, x = st.sentences[k]; AR.sel = k; arMsg(null);
  document.querySelectorAll('#arTray .arstone').forEach((b) => { const on = +b.dataset.k === k; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  const pr = $('#arPred'); pr.hidden = false;
  pr.innerHTML = '<p class="brq"><b>Stone ' + (k + 1) + '.</b> If you pull it out, what will happen?</p>' + (arHelpOn() ? '<p class="brask">' + esc(AR_ASK_PULL) + '</p>' : '') +
    '<div class="brpreds arpreds">' + ['premise', 'neither'].map((f) => '<button class="brp arp" data-p="' + f + '">' + AR_FATE[f] + '</button>').join('') + '</div><button class="brback" id="arBack">Pick a different stone</button>';
  pr.querySelectorAll('.arp').forEach((b) => { b.onclick = () => arPull(k, b.dataset.p, false); });
  const wk = $('#arWork'); wk.classList.remove('solo'); wk.scrollTop = 0; arFit();
  if (wk.scrollHeight > wk.clientHeight + 2) { wk.classList.add('solo'); arFit(); }   // a small screen: the choices take the stones' place
  $('#arBack').onclick = () => arUnpick();
  announce('Stone ' + (k + 1) + ': ' + x.t + ' If you pull it out, what will happen?');
  if (!isTouch) pr.querySelector('.arp').focus({ preventScroll: true });
}
function arUnpick() { if (!AR || AR.busy) return; AR.sel = null; $('#arWork').classList.remove('solo'); const pr = $('#arPred'); if (pr) pr.hidden = true; document.querySelectorAll('#arTray .arstone').forEach((b) => { b.classList.remove('sel'); b.setAttribute('aria-pressed', 'false'); }); arFit(); }
/* the keystone: the right stone goes up and the arch is built around it; any other wobbles at the top and falls back */
function arKey(k, auto, then) {
  const st = AR.st, x = st.sentences[k], ok = k === AR.ci;
  AR.busy = true; arLock(true); arMsg(null);
  const steps = [arMove(k, { key: 1 }, 650)];
  if (ok) {
    steps.push((next) => { AR.stones[k].state = 'key'; SFX.blip(); AR.mira = { re: 'nod', t: performance.now() }; next(); });
    st.sentences.forEach((y, j) => { if (j !== k) steps.push(arMove(j, { s: j }, 420), (next) => { AR.stones[j].state = 'ring'; SFX.blip(); next(); }); });
    steps.push((next) => { AR.builtT = 1; AR.phase = 'pull'; next(); }, brWait(350), () => {
      const b = arBtn(k); if (b) { b.classList.remove('demohl'); b.classList.add('used', 'f-key'); b.disabled = true; const d = b.querySelector('.ardid'); d.hidden = false; d.textContent = 'the keystone: the conclusion'; b.setAttribute('aria-label', 'Stone ' + (k + 1) + ': ' + x.t + ' The keystone: the conclusion.'); }
      if (!auto) arMsg(true, 'Yes, the keystone. ' + x.why);
      if (then) return then();   // a demonstration keeps the controls locked until it is finished
      AR.busy = false; arLock(false);
      arTask('Now pull each of the other stones. Say first what will happen.'); arButtons([]); arHelp();
    });
  } else {
    steps.push((next) => { AR.shake = performance.now(); AR.mira = { re: 'shake', t: performance.now() }; SFX.bad(); next(); }, brWait(700), arMove(k, { p: k }, 500), () => {
      AR.busy = false; arLock(false); AR.miss++;
      arMsg(false, 'Not the keystone: the other sentences aren’t reasons for it. ' + x.why); arHelp();
    });
  }
  arSeq(steps);
}
/* pull a stone: a premise leaves the arch sagging until Mira puts it back; a remark comes out and the arch closes up without it */
function arPull(k, pred, auto) {
  if (!AR) return; const st = AR.st, x = st.sentences[k], role = x.role;
  AR.busy = true; AR.sel = null; arLock(true); const pr = $('#arPred'); if (pr) pr.hidden = true; $('#arWork').classList.remove('solo'); arMsg(null);
  const steps = [arMove(k, { out: k }, 550)];
  if (role === 'premise') steps.push((next) => { AR.sagT = 1; AR.mira = { re: 'shake', t: performance.now() }; SFX.bad(); arDust(); next(); }, brWait(1100),
    (next) => { AR.mira = { re: 'push', t: performance.now() }; next(); }, arMove(k, { s: k }, 500), (next) => { AR.sagT = 0; AR.stones[k].state = 'holds'; SFX.blip(); next(); }, brWait(300));
  else steps.push(brWait(500), (next) => { AR.member.delete(k); next(); }, arMove(k, { q: AR.set }, 650), (next) => { AR.stones[k].state = 'remark'; AR.set++; SFX.note(); next(); });
  steps.push(() => arPulled(k, pred, auto));
  arSeq(steps);
}
function arPulled(k, pred, auto) {
  if (!AR) return; const st = AR.st, x = st.sentences[k], b = arBtn(k);
  AR.busy = false; arLock(false);
  if (b) { b.classList.remove('sel', 'demohl'); b.classList.add('used', 'f-' + x.role); b.disabled = true; b.setAttribute('aria-pressed', 'false'); const d = b.querySelector('.ardid'); d.hidden = false; d.textContent = AR_DID[x.role]; b.setAttribute('aria-label', 'Stone ' + (k + 1) + ': ' + x.t + ' It ' + AR_DID[x.role] + '.'); }
  if (auto) arMsg(null, x.why);
  else if (pred === x.role) arMsg(true, 'As you said. ' + x.why);
  else { AR.miss++; arMsg(false, 'Not as you said. ' + x.why); }
  const left = AR.stones.filter((o) => o.state === 'ring').length;
  if (!left) return arDone();
  arTask(auto ? 'Your turn. Pull another stone. Will the arch sag, or will nothing move?' : left === 1 ? 'One stone left to test.' : 'Pull another stone.');
  arButtons([]); arHelp();
}
function arDone() {
  const st = AR.st, N = AR.bench.steps.length, i = AR.i, wid = AR.wid, bench = AR.bench;
  AR.phase = 'done'; AR.mira = { re: 'cheer', t: performance.now() }; SFX.clue();
  const prem = st.sentences.filter((x) => x.role === 'premise').length, rem = st.sentences.filter((x) => x.role === 'neither').length;
  arSay('The arch stands on its ' + prem + ' premise' + (prem === 1 ? '' : 's') + '. ' + (rem === 1 ? 'The remark held nothing up.' : 'The remarks held nothing up.'));
  const wk = $('#arWork'); wk.classList.add('ardone'); wk.insertAdjacentHTML('beforeend', '<p class="thlesson">' + esc(st.lesson) + '</p>'); wk.scrollTop = 0; announce(st.lesson);
  const as = $('#arAsk'); if (as) as.hidden = true;
  arTask('Arch ' + (i + 1) + ' tested.');
  stepMark(bench, i);
  arButtons([[i + 1 < N ? 'Next arch' : 'Finish', () => { modalOnClose = null; arStop(); $('#modalClose').setAttribute('aria-label', 'Close'); if (i + 1 < N) openArch(wid, bench, i + 1); else finishBench(wid, bench); }, true, 'arNext']]);
}
function arDust() { if (SET.reduced) return; const now = performance.now(); for (let j = 0; j < 16; j++) AR.dust.push({ a: hash(j, 9, now % 997) * 6.28, v: 0.3 + hash(j, 4, now % 991) * 0.7, t: now }); }
/* the arch's geometry. Each side runs from a fixed springer stone at the foot up to the keystone; the stones still in the
   arch share their side evenly, so when a remark comes out the others close up the gap */
const AR_KD = Math.PI / 12, AR_SP = Math.PI / 10;
function arGeo(W, H) { const cx = W * 0.44, gy = H * 0.86, R2 = Math.min(W * 0.3, H * 0.66), R1 = R2 * 0.58; return { cx, gy, R1, R2, rm: (R1 + R2) / 2 }; }
function arTarget() {
  const out = {};
  for (const sd of ['L', 'R']) {
    const ks = AR.side[sd].filter((k) => AR.member.has(k)), w = (Math.PI / 2 - AR_KD - AR_SP) / Math.max(1, ks.length);
    ks.forEach((k, j) => { out[k] = sd === 'L' ? [Math.PI - AR_SP - j * w, Math.PI - AR_SP - (j + 1) * w] : [AR_SP + (j + 1) * w, AR_SP + j * w]; });
  }
  return out;
}
/* where a place is on the stage: x, y of the stone's centre and its angle */
function arPos(at, W, H, u) {
  const G = arGeo(W, H), n = AR.st.sentences.length;
  const mid = (k) => { const l = AR.lay[k] || arTarget()[k] || [Math.PI / 2, Math.PI / 2]; return (l[0] + l[1]) / 2; };
  if (at.key) return { x: G.cx, y: G.gy - G.rm, r: 0 };
  if (at.s != null) { const a = mid(at.s); return { x: G.cx + G.rm * Math.cos(a), y: G.gy - G.rm * Math.sin(a), r: Math.PI / 2 - a }; }
  if (at.out != null) { const a = mid(at.out), r = G.R2 + (G.R2 - G.R1) * 0.9; return { x: G.cx + r * Math.cos(a), y: G.gy - r * Math.sin(a), r: (Math.PI / 2 - a) * 0.5 }; }
  if (at.q != null) return { x: W * 0.8 - at.q * 30 * u, y: G.gy - 8 * u, r: 0 };
  const w = W * 0.62 / Math.max(1, n - 1); return { x: G.cx - W * 0.31 + at.p * w, y: G.gy - 8 * u, r: 0 };
}
function arLoop(now) {
  if (!AR) return; AR.raf = requestAnimationFrame(arLoop);
  const c = $('#arCv'); if (!c) return; const g = c.getContext('2d'), W = c.width, H = c.height, u = H / 200, red = SET.reduced, t = now / 1000;
  const ease = (cur, tgt, sp) => (red ? tgt : cur + (tgt - cur) * Math.min(1, sp));
  AR.sag = ease(AR.sag, AR.sagT, 0.12); AR.built = ease(AR.built, AR.builtT, 0.05);
  // the stones in the arch ease to their share of their side
  const tg = arTarget(); for (const k of Object.keys(tg)) { const l = AR.lay[k]; AR.lay[k] = l ? [ease(l[0], tg[k][0], 0.12), ease(l[1], tg[k][1], 0.12)] : tg[k].slice(); }
  const G = arGeo(W, H), { cx, gy, R1, R2 } = G, sh = (R2 - R1) * 0.96, bw = (R2 - R1) * 1.05;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round';
  // sky, the Workshop's yard, a hedge
  const sky = g.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#e8d6b8'); sky.addColorStop(1, '#f6ecd6'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#9fbf86'; g.beginPath(); g.moveTo(0, gy); for (let x = 0; x <= W; x += 18 * u) g.quadraticCurveTo(x + 9 * u, gy - 26 * u - hash(x | 0, 3, 1) * 8 * u, x + 18 * u, gy); g.lineTo(W, gy); g.closePath(); g.fill();
  g.fillStyle = '#c7a878'; g.fillRect(0, gy, W, H - gy); g.fillStyle = 'rgba(90,60,30,.18)'; for (let j = 0; j < 9; j++) g.fillRect(hash(j, 1, 2) * W, gy + 4 * u + hash(j, 2, 2) * (H - gy - 8 * u), 10 * u, 2 * u);
  // the wooden centring that holds the arch up while it is built; it goes once the keystone is in
  if (AR.built < 0.99) { g.globalAlpha = 1 - AR.built; g.strokeStyle = '#8a6a3a'; g.lineWidth = 4 * u; g.beginPath(); g.arc(cx, gy, R1 - 3 * u, Math.PI, 0); g.stroke();
    g.lineWidth = 2.5 * u; for (let j = 1; j < 6; j++) { const a = Math.PI - j * Math.PI / 6; g.beginPath(); g.moveTo(cx, gy); g.lineTo(cx + (R1 - 3 * u) * Math.cos(a), gy - (R1 - 3 * u) * Math.sin(a)); g.stroke(); } g.globalAlpha = 1; }
  const sagY = (a) => AR.sag * H * 0.12 * Math.pow(Math.max(0, Math.sin(a)), 2);
  // a wedge-shaped stone between two angles of the arch
  const wedge = (a0, a1, dy, fill, line, lw, label) => {
    const gap = 0.012; a0 -= gap; a1 += gap; g.beginPath();
    g.moveTo(cx + R2 * Math.cos(a0), gy - R2 * Math.sin(a0) + dy); g.arc(cx, gy + dy, R2, -a0, -a1, false);
    g.lineTo(cx + R1 * Math.cos(a1), gy - R1 * Math.sin(a1) + dy); g.arc(cx, gy + dy, R1, -a1, -a0, true); g.closePath();
    g.fillStyle = fill; g.fill(); g.strokeStyle = line || PROP_OL; g.lineWidth = (lw || 1.2) * u; g.stroke();
    if (label) { const a = (a0 + a1) / 2, rm = (R1 + R2) / 2; g.fillStyle = '#3a2a18'; g.font = 'bold ' + Math.round(12 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, cx + rm * Math.cos(a), gy - rm * Math.sin(a) + dy + 1 * u); }
  };
  const block = (x, y, r, fill, line, label) => { g.save(); g.translate(x, y); g.rotate(r); rrect(g, -bw / 2, -sh * 0.32, bw, sh * 0.64, 3 * u); g.fillStyle = fill; g.fill(); g.strokeStyle = line || PROP_OL; g.lineWidth = (line ? 2.4 : 1.2) * u; g.stroke(); g.rotate(-r); if (label) { g.fillStyle = '#3a2a18'; g.font = 'bold ' + Math.round(12 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, 1 * u); } g.restore(); };
  // the two springer stones at the foot of the arch, and its abutments
  rr(g, cx - R2 - 4 * u, gy - 4 * u, R2 - R1 + 8 * u, 7 * u, 2 * u, '#a9a092', 1.2 * u); rr(g, cx + R1 - 4 * u, gy - 4 * u, R2 - R1 + 8 * u, 7 * u, 2 * u, '#a9a092', 1.2 * u);
  wedge(Math.PI, Math.PI - AR_SP, 0, '#b8afa0'); wedge(AR_SP, 0, 0, '#b8afa0');
  const fillOf = (o) => (o.state === 'key' ? '#f1d38a' : o.state === 'holds' || o.state === 'remark' ? '#ddd0b4' : '#cfc3ad');
  const lineOf = (o) => (o.state === 'key' ? '#c99a2e' : o.state === 'holds' ? '#4f9a5f' : null);
  // stones resting in the arch, as wedges
  const shake = !red && now - AR.shake < 650 ? Math.sin((now - AR.shake) / 650 * Math.PI * 8) * 5 * u * (1 - (now - AR.shake) / 650) : 0;
  for (const o of AR.stones) {
    if (o.from) continue;
    if (o.at.key && o.state === 'key') { wedge(Math.PI / 2 + AR_KD, Math.PI / 2 - AR_KD, sagY(Math.PI / 2), fillOf(o), lineOf(o), 2.4, String(o.k + 1)); continue; }
    if (o.at.s != null && (o.state === 'ring' || o.state === 'holds') && AR.lay[o.k]) { const l = AR.lay[o.k]; wedge(l[0], l[1], sagY((l[0] + l[1]) / 2), fillOf(o), lineOf(o), lineOf(o) ? 2.4 : 1.2, String(o.k + 1)); }
  }
  // stones on the ground, in the air, or set aside
  const order = AR.stones.slice().sort((a, b) => (a.from ? 1 : 0) - (b.from ? 1 : 0));
  for (const o of order) {
    const inArch = !o.from && ((o.at.key && o.state === 'key') || (o.at.s != null && (o.state === 'ring' || o.state === 'holds')));
    if (inArch) continue;
    let p = arPos(o.at, W, H, u);
    if (o.from) { const f = arPos(o.from, W, H, u), e = Math.min(1, (now - o.t0) / o.dur), k2 = e < 0.5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2, lift = Math.sin(e * Math.PI) * 18 * u; p = { x: f.x + (p.x - f.x) * k2, y: f.y + (p.y - f.y) * k2 - lift, r: f.r + (p.r - f.r) * k2 }; }
    block(p.x + (o.at.key ? shake : 0), p.y, p.r, fillOf(o), lineOf(o), String(o.k + 1));
    if (o.state === 'remark' && !o.from) { g.fillStyle = '#5f9a4f'; for (const [fx, fy] of [[-6, -9], [0, -12], [6, -9]]) { g.beginPath(); g.arc(p.x + fx * u, p.y + fy * u, 3.2 * u, 0, 7); g.fill(); } g.fillStyle = '#e8b04a'; g.beginPath(); g.arc(p.x, p.y - 12 * u, 1.6 * u, 0, 7); g.fill(); }
  }
  // cracks while the arch sags
  if (AR.sag > 0.25) { g.strokeStyle = 'rgba(60,40,25,' + (AR.sag * 0.8).toFixed(2) + ')'; g.lineWidth = 1.4 * u; for (const sx of [-1, 1]) { const x0 = cx + sx * R2 * 0.42, y0 = gy - R2 * 0.92 + AR.sag * H * 0.05; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + sx * 5 * u, y0 + 7 * u); g.lineTo(x0 + sx * 2 * u, y0 + 12 * u); g.stroke(); } }
  // dust
  AR.dust = AR.dust.filter((d) => now - d.t < 900);
  g.fillStyle = 'rgba(200,180,150,.8)'; for (const d of AR.dust) { const e = (now - d.t) / 900, r = e * d.v * 40 * u; g.globalAlpha = 1 - e; g.beginPath(); g.arc(cx + Math.cos(d.a) * r, gy - R2 * 0.8 + Math.sin(d.a) * r * 0.6, (2 + 3 * (1 - e)) * u, 0, 7); g.fill(); g.globalAlpha = 1; }
  // Mira, beside her arch
  { const mr = AR.mira, a2 = (now - mr.t) / 1000; let dx = 0, dy = 0;
    if (!red) { if (mr.re === 'shake' && a2 < 0.7) dx = Math.sin(a2 * 40) * 3 * u * (1 - a2 / 0.7); if (mr.re === 'nod' && a2 < 0.6) dy = Math.sin(a2 / 0.6 * Math.PI * 2) * 2 * u; if (mr.re === 'push' && a2 < 0.6) dx = -Math.sin(a2 / 0.6 * Math.PI) * 10 * u; if (mr.re === 'cheer' && a2 < 2) dy = -Math.abs(Math.sin(a2 * 7)) * 9 * u * (1 - a2 / 2); }
    const hx = W * 0.92; g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(hx, gy + 1.5 * u, 10 * u, 2.6 * u, 0, 0, 7); g.fill();
    brDrawWho(g, { kind: 'person', look: LOOKS.mira }, hx + dx, gy + dy, u, t, { dir: 'l' }); }
}

/* ---------------- loop ---------------- */
let nowT = 0;
function loop(ts) {
  const t = ts / 1000; const dt = Math.min(0.05, t - (lastT || t)); lastT = t; nowT = t;
  update(dt); tmTick(dt); render(t);
  requestAnimationFrame(loop);
}

/* ---------------- The Cistern (v0.8.2) ----------------
   The validity bench, played as a toy. An argument is a stone vessel: its premises are carved on its bands, its conclusion
   is the water it should hold. The player picks a situation (who is there and everything true of them), says what will
   happen, and watches it poured in. ACL.pour computes it: it won't pour (a premise is false there, so it tests nothing), it
   holds (premises and conclusion true), or it leaks (every premise true, the conclusion false: the argument is invalid).
   A leak settles a vessel. "Sealed" is called, then earned: Mira tries every way to make the conclusion false and each
   breaks a premise; LOGIC.valid (ACL.sealed) confirms it. A wrong call is played out and explained, never refused.
   It is the bench `validity` of the Argument Workshop: same id, four steps, card and skill. */
const CI_FATE = { nopour: 'Won’t pour', holds: 'Holds', leak: 'Leaks' };
let CI = null;
function ciStop() { if (CI) cancelAnimationFrame(CI.raf); CI = null; }
/* v0.8.7: `story` runs one vessel inside a mission's conversation: { title, who, done(firstCall), cancel() }. It records no
   Academy progress; Back returns to the conversation's choices, and finishing hands the player's first call back. */
function openCistern(wid, bench, i, _st, story) {   // the bench dispatcher passes the step as the 4th argument
  if (!story && !acState()) return;
  ciStop(); brStop(); arStop();
  const st = bench.steps[i], stage = story ? 'guide' : stageOf(st, i);
  WS = story ? null : { wid, bench: bench.id, step: i }; SFX.door();
  openModal('<div class="thwrap thc thsolo brwrap ciwrap"><h2 class="sr-only">The Cistern</h2><div class="thtop"><span id="ciTop"></span></div>' +
    '<div class="thsay"><div class="thbub thA on" id="ciSay" aria-live="off"></div></div>' +
    '<div class="thstage brstage cistage"><canvas id="ciCv" aria-hidden="true"></canvas></div>' +
    '<div class="thcoach" id="ciCoach"><p class="thtask" id="ciTask"></p><p class="pmsg" id="ciMsg" role="status" hidden></p></div>' +
    '<div class="thwork brwork" id="ciWork"></div><div class="row btns" id="ciBtns"></div></div>', 'bridge cistern');
  CI = { wid, bench, i, st, stage, vi: 0, phase: 'pour', busy: false, sel: null, miss: 0, raf: 0, dpr: 1, called: false,
    ves: { level: 0, tgt: 0, state: 'empty', prem: -1, t: 0 }, jug: 0, jugT: 0, stream: false, mira: { re: null, t: 0 }, drops: [], story: story || null, first: null };
  $('#modalClose').setAttribute('aria-label', story ? 'Back to the conversation' : 'Leave the cistern');
  modalOnClose = () => { const c = CI; ciStop(); WS = null; $('#modalClose').setAttribute('aria-label', 'Close'); if (c && c.story) { if (c.phase === 'done') c.story.done(c.first); else c.story.cancel(); } };
  ciSize(); CI.raf = requestAnimationFrame(ciLoop);
  $('#ciMsg').onclick = () => ciMsg(null);
  if (!ciSize.wired) { ciSize.wired = true; window.addEventListener('resize', () => { if (CI) ciSize(); }); }
  ciSay(esc(st.say));
  announce(story ? story.title + '. ' + st.say : 'The Cistern. Cistern ' + (i + 1) + ' of ' + bench.steps.length + ': ' + st.title + '. Mira says: ' + st.say);
  ciVessel(0);
}
const ciV = () => CI.st.vessels[CI.vi];
function ciVessel(vi) {
  const st = CI.st, v = st.vessels[vi], n = st.vessels.length;
  Object.assign(CI, { vi, phase: 'pour', busy: false, sel: null, called: false });
  CI.ves = { level: 0, tgt: 0, state: 'empty', prem: -1, t: 0 };
  $('#ciTop').textContent = CI.story ? CI.story.title + ' · ' + st.title : (CI.i + 1) + ' of ' + CI.bench.steps.length + ' · ' + st.title + ' · ' + BR_STAGE[CI.stage];
  CI.vlab = n > 1 ? 'Vessel ' + (vi + 1) + ' of ' + n + '. ' : '';
  ciMsg(null);
  const who = CI.who = (people) => Object.entries(people).map(([nm, ts]) => esc(nm) + ': ' + (ts.length ? ts.map((t) => esc(v.badges[t])).join(', ') : 'none of these')).join(' · ');
  $('#ciWork').innerHTML = '<div class="ciarg" id="ciArg">' + v.premises.map((p, j) => '<p><span class="cinum">' + (j + 1) + '</span>' + esc(p) + '</p>').join('') + '<p class="ciso"><span class="cinum">So</span>' + esc(v.conclusion) + '</p></div>' +
    '<div class="civerdict" id="ciVerdict"><span>Call it:</span><button class="btn" id="ciSealed">It’s sealed</button><button class="btn" id="ciLeaky">It leaks</button></div>' +
    '<p class="cirule">Each situation lists all that’s true of everyone in it. No one else is there.</p>' +
    '<div class="citray" id="ciTray">' + v.tray.map((s, k) => '<button class="ciwho" data-k="' + k + '" aria-pressed="false"><span class="ciname">' + esc(s.t) + '</span><span class="cicast">' + who(s.people) + '</span><small class="cidid" hidden></small></button>').join('') + '</div>' +
    '<div class="brpred cipred" id="ciPred" hidden></div>';
  document.querySelectorAll('#ciTray .ciwho').forEach((b) => { b.onclick = () => ciPick(+b.dataset.k); });
  $('#ciSealed').onclick = () => ciCall('sealed'); $('#ciLeaky').onclick = () => ciCall('leaky');
  announce((n > 1 ? 'Vessel ' + (vi + 1) + ' of ' + n + '. ' : '') + v.premises.map((p, j) => 'Premise ' + (j + 1) + ': ' + p).join(' ') + ' So: ' + v.conclusion);
  if (CI.stage === 'show' && vi === 0 && st.demo) return ciDemo();
  ciTask(CI.vlab + (vi === 0 ? st.t : CI.stage === 'show' ? 'Your turn. Pour situations, then call it: sealed, or it leaks.' : 'Pour situations, then call it: sealed, or it leaks.')); ciButtons([]);
}
function ciSize() { const c = $('#ciCv'); if (!c || !CI) return; const r = c.parentNode.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2.5); c.width = Math.max(10, Math.round(r.width * d)); c.height = Math.max(10, Math.round(r.height * d)); CI.dpr = d; }
/* on a small screen the stage gives up height first; if that is not enough, Mira's opening line steps aside */
function ciFit() { const wk = $('#ciWork'), wrap = wk && wk.closest('.ciwrap'); if (!wrap || !CI) return; wrap.classList.remove('tight', 'nosay'); if (wk.scrollHeight > wk.clientHeight + 2) { wrap.classList.add('tight'); if (wk.scrollHeight > wk.clientHeight + 2) wrap.classList.add('nosay'); } ciSize(); }
function ciSay(html) { const el = $('#ciSay'); if (el) el.innerHTML = '<span class="thwho">' + esc(CI && CI.story ? CI.story.who : 'Mira') + '</span>' + html; ciFit(); }
function ciTask(t) { const el = $('#ciTask'); if (el) el.textContent = t; ciFit(); }
function ciMsg(ok, t) {
  const m = $('#ciMsg'); if (!m) return; const c = $('#ciCoach'), wk = $('#ciWork'), wr = wk && wk.closest('.ciwrap');
  if (wk) wk.classList.toggle('hasmsg', t != null); if (wr) wr.classList.toggle('msgon', t != null);
  if (t == null) { m.hidden = true; c.classList.remove('msg'); ciFit(); return; }
  m.hidden = false; c.classList.add('msg'); m.className = 'pmsg ' + (ok === true ? 'good' : ok === false ? 'bad' : ''); m.textContent = t; ciFit();
  if (wk && !wk.classList.contains('solo')) wk.scrollTop = 0;
  announce(t); if (ok === true) SFX.good(); else if (ok === false) SFX.wrong();
}
function ciButtons(list) {
  const box = $('#ciBtns'); if (!box) return; box.innerHTML = '';
  for (const [label, fn, primary, id] of list) { const b = document.createElement('button'); b.className = 'btn' + (primary ? ' primary' : ''); b.textContent = label; if (id) b.id = id; b.onclick = fn; box.appendChild(b); }
  // like any bench: Leave goes back to the Workshop's list, and stays visible while working
  const out = document.createElement('button'); out.className = 'btn'; out.id = 'ciLeave'; out.textContent = 'Leave'; out.setAttribute('aria-label', 'Leave the cistern, back to the Workshop');
  out.onclick = () => { const wid = CI && CI.wid; modalOnClose && modalOnClose(); modalOnClose = null; if (wid) openWorkshop(wid); else closeModal(); }; box.appendChild(out);
  if (CI && CI.story) { out.textContent = 'Back'; out.setAttribute('aria-label', 'Back to the conversation'); out.hidden = CI.phase === 'done'; }
  ciFit(); const p = box.querySelector('.primary'); if (p && !isTouch) p.focus({ preventScroll: true });
}
function ciLock(on) { document.querySelectorAll('#ciWork button, #ciSealed, #ciLeaky').forEach((b) => { if (on) { if (!b.disabled) { b.disabled = true; b.dataset.lock = '1'; } } else if (b.dataset.lock) { b.disabled = false; delete b.dataset.lock; } }); }
function ciSeq(steps) { if (!CI) return; const owner = CI; let j = 0; const next = () => { if (CI !== owner) return; const f = steps[j++]; if (f) f(next); }; next(); }
/* help fades: always in Watch-and-try and With help; after one miss when practising; after two on your own */
function ciHelpOn() { return CI.stage === 'show' || CI.stage === 'guide' || (CI.stage === 'practice' && CI.miss >= 1) || CI.miss >= 2; }
function ciBtn(k) { return document.querySelector('#ciTray .ciwho[data-k="' + k + '"]'); }
function ciPick(k) {
  if (!CI || CI.busy || CI.phase !== 'pour') return; const b = ciBtn(k); if (!b || b.classList.contains('used')) return;
  const s = ciV().tray[k], help = ciHelpOn(); CI.sel = k; ciMsg(null);
  document.querySelectorAll('#ciTray .ciwho').forEach((x) => { const on = +x.dataset.k === k; x.classList.toggle('sel', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  const pr = $('#ciPred'); pr.hidden = false;
  pr.innerHTML = '<p class="brq"><b>' + esc(s.t) + '</b> <span class="cicast">(' + CI.who(s.people) + ')</span>. Pour it into this vessel: what happens?</p>' + (help ? '<p class="brask">Ask: ' + esc(CI.st.ask.join(' ')) + '</p>' : '') +
    '<div class="brpreds">' + ['nopour', 'holds', 'leak'].map((f) => '<button class="brp cip" data-p="' + f + '">' + CI_FATE[f] + '</button>').join('') + '</div><button class="brback" id="ciBack">Pick a different situation</button>';
  pr.querySelectorAll('.cip').forEach((x) => { x.onclick = () => ciPour(k, x.dataset.p, false); });
  const wk = $('#ciWork'); wk.classList.remove('solo'); ciFit();
  if (wk.scrollHeight > wk.clientHeight + 2) { wk.classList.add('solo'); ciFit(); }   // a small screen: the choices take the tray's place
  wk.scrollTop = 0; if (pr.getBoundingClientRect().bottom > wk.getBoundingClientRect().bottom + 1) wk.scrollTop = wk.scrollHeight;   // the argument stays in view when the choices fit under it
  $('#ciBack').onclick = () => ciUnpick();
  announce(s.t + '. Pour it into this vessel: what happens? ' + (help ? CI.st.ask.join(' ') : ''));
  if (!isTouch) pr.querySelector('.cip').focus({ preventScroll: true });
}
function ciUnpick() { if (!CI || CI.busy) return; CI.sel = null; $('#ciWork').classList.remove('solo'); const pr = $('#ciPred'); if (pr) pr.hidden = true; document.querySelectorAll('#ciTray .ciwho').forEach((b) => { b.classList.remove('sel'); b.setAttribute('aria-pressed', 'false'); }); ciFit(); }
/* the pour itself: the jug tips, then a lid (won't pour), a vessel that fills and holds, or one that fills and cracks */
function ciAnim(r) {
  const V = CI.ves, steps = [];
  // decided when it runs, not now: the steps for several tries are made before the first one is poured
  steps.push((next) => { if (V.state === 'empty') return next(); V.state = 'empty'; V.prem = -1; V.tgt = 0; brWait(420)(next); });
  steps.push((next) => { CI.jugT = 1; next(); }, brWait(380), (next) => { CI.stream = true; SFX.blip(); next(); });
  if (r.fate === 'nopour') steps.push((next) => { V.state = 'lid'; V.prem = r.premise; V.t = performance.now(); CI.mira = { re: 'shake', t: performance.now() }; next(); }, brWait(800));
  else steps.push((next) => { V.tgt = 0.82; next(); }, brWait(950));
  if (r.fate === 'leak') steps.push((next) => { CI.stream = false; V.state = 'leak'; V.t = performance.now(); CI.mira = { re: 'shake', t: performance.now() }; SFX.bad(); ciSpray(); next(); }, (next) => { V.tgt = 0.22; next(); }, brWait(1100));
  steps.push((next) => { CI.stream = false; CI.jugT = 0; if (r.fate === 'holds') { V.state = 'holds'; SFX.note(); CI.mira = { re: 'nod', t: performance.now() }; } next(); }, brWait(300));
  return steps;
}
function ciPour(k, pred, auto, then) {
  if (!CI) return; const v = ciV(), s = v.tray[k], r = ACL.pour(v, s.people);
  CI.busy = true; CI.sel = null; ciLock(true); const pr = $('#ciPred'); if (pr) pr.hidden = true; $('#ciWork').classList.remove('solo'); ciMsg(null);
  announce('Pouring: ' + s.t + '.');
  ciSeq(ciAnim(r).concat([() => ciPoured(k, pred, r, auto, then)]));
}
function ciPoured(k, pred, r, auto, then) {
  if (!CI) return; const s = ciV().tray[k], b = ciBtn(k);
  const did = r.fate === 'nopour' ? 'won’t pour: premise ' + (r.premise + 1) + ' is false here' : r.fate === 'holds' ? 'held' : 'leaked';
  if (b) { b.classList.remove('sel', 'demohl'); b.classList.add('used', 'f-' + r.fate); b.disabled = true; b.setAttribute('aria-pressed', 'false'); const d = b.querySelector('.cidid'); d.hidden = false; d.textContent = did; b.setAttribute('aria-label', s.t + ': ' + did); }
  if (auto) ciMsg(null, s.why);
  else if (pred === r.fate) ciMsg(true, 'As you said. ' + s.why);
  else { CI.miss++; ciMsg(false, 'Not as you said. ' + s.why); }
  if (then) return then();
  if (r.fate === 'leak') {
    if (CI.stage === 'apply' && pred !== 'leak') CI.needsRetry = true;
    return ciVesselDone('leaky');
  }
  CI.busy = false; ciLock(false);
  const left = document.querySelectorAll('#ciTray .ciwho:not(.used)').length;
  ciTask(CI.called ? 'You called it leaky. Find the situation that leaks.' : left ? 'Pour another situation, or call it: sealed, or it leaks.' : 'Every situation is poured. Call it: is the vessel sealed, or could some other situation leak?');
  if (CI.called) { const x = $('#ciLeaky'); if (x) x.disabled = true; }
}
/* the player calls the vessel. A right "it leaks" still has to be shown; anything else is played out and explained */
function ciCall(call) {
  if (!CI || CI.busy || CI.phase !== 'pour') return; const v = ciV(), sealed = ACL.sealed(v);
  if (!CI.first) CI.first = call;
  ciUnpick();
  if (call === 'sealed' && sealed) return ciSeal('right');
  if (call === 'leaky' && !sealed) { CI.called = true; ciMsg(true, 'Then show it. Pour the situation that leaks: every premise true, the conclusion false.'); ciTask('Find the situation that leaks.'); const x = $('#ciLeaky'); if (x) x.disabled = true; return; }
  CI.miss++;
  if (CI.stage === 'apply') CI.needsRetry = true;
  if (call === 'leaky') return ciSeal('wrong');
  // called sealed, but it leaks: Mira pours the situation that shows it
  const k = v.tray.findIndex((s) => ACL.pour(v, s.people).fate === 'leak');
  ciMsg(false, 'Not sealed. Watch this one.'); CI.busy = true; ciLock(true);
  ciSeq([brWait(1100), (next) => { const b = ciBtn(k); if (b) b.classList.add('demohl'); next(); }, brWait(700), () => ciPour(k, null, true, () => ciVesselDone('leaky'))]);
}
/* earning "sealed": Mira tries each way to make the conclusion false; each breaks a premise, so no situation can leak */
function ciSeal(how, then) {
  const v = ciV(), steps = [], right = how === 'right';
  CI.busy = true; ciLock(true);
  ciTask('Mira tries every way to make the conclusion false.');
  if (how === 'wrong') ciMsg(false, 'Not as you said. Let’s look for the leak properly.');
  for (const tr of v.tries) {
    const r = ACL.pour(v, tr.people);
    steps.push(brWait(how === 'wrong' ? 1300 : 300), (next) => { ciMsg(null, 'Try: ' + tr.t + '.'); next(); }, brWait(700));
    steps.push(...ciAnim(r), (next) => { ciMsg(null, tr.why); next(); }, brWait(1700));
  }
  steps.push((next) => { CI.ves = { level: 0.82, tgt: 0.82, state: 'sealed', prem: -1, t: performance.now() }; CI.mira = { re: 'cheer', t: performance.now() }; SFX.clue(); next(); }, () => {
    ciMsg(right ? true : null, (right ? 'Yes, sealed. ' : '') + v.seal);
    if (then) return then();
    ciVesselDone('sealed');
  });
  ciSeq(steps);
}
function ciVesselDone(kind, quiet) {
  const v = ciV(), st = CI.st, last = CI.vi + 1 >= st.vessels.length;
  CI.phase = 'vdone'; CI.busy = false; ciLock(false);
  document.querySelectorAll('#ciTray .ciwho:not(.used)').forEach((b) => { b.disabled = true; }); $('#ciVerdict').hidden = true;
  const tag = kind === 'sealed' ? 'Valid: no situation can make it leak.' + (v.unsound ? ' Not sound: premise ' + v.unsound + ' is false in the real world.' : v.sound ? ' Sound: its premises are true as well.' : '')
    : 'Invalid: a situation with every premise true and the conclusion false.';
  const ar = $('#ciArg'); if (ar) ar.insertAdjacentHTML('afterend', '<p class="citag ' + (kind === 'sealed' ? 'c-sealed' : 'c-leaky') + '">' + esc(tag) + '</p>');
  if (!quiet) announce(tag);
  if (!last) { ciTask(kind === 'sealed' ? 'Sealed.' : 'It leaks.'); ciButtons([['Next vessel', () => ciVessel(CI.vi + 1), true, 'ciNext']]); }
  else ciDone(kind);
}
function ciDone(kind) {
  const st = CI.st, N = CI.bench.steps.length, i = CI.i, wid = CI.wid, bench = CI.bench;
  CI.phase = 'done'; CI.mira = { re: 'cheer', t: performance.now() };
  ciTask((kind === 'sealed' ? 'Sealed.' : 'It leaks.') + (CI.story ? '' : ' Cistern ' + (i + 1) + ' tested.'));
  const wk = $('#ciWork'); wk.classList.add('cidone'); wk.insertAdjacentHTML('beforeend', '<p class="thlesson">' + esc(st.lesson) + '</p>'); ciFit(); wk.scrollTop = wk.scrollHeight; announce(st.lesson);
  if (CI.story) return ciButtons([['Go on', () => closeModal(), true, 'ciNext']]);   // closing hands the first call back to the conversation
  if (CI.needsRetry) return ciButtons([['Try again.', () => openCistern(wid, bench, i), true, 'ciNext']]);
  stepMark(bench, i);
  ciButtons([[i + 1 < N ? 'Next cistern' : 'Finish', () => { modalOnClose = null; ciStop(); $('#modalClose').setAttribute('aria-label', 'Close'); if (i + 1 < N) openCistern(wid, bench, i + 1); else finishBench(wid, bench); }, true, 'ciNext']]);
}
/* SHOW: Mira pours one that won't pour and one that holds, then earns "sealed"; the second vessel is the player's */
function ciDemo() {
  const st = CI.st, v = st.vessels[0], d = st.demo, k0 = v.tray.findIndex((s) => s.id === d.pour[0]), k1 = v.tray.findIndex((s) => s.id === d.pour[1]);
  CI.busy = true; ciButtons([]); ciLock(true); ciTask(st.t);
  const hl = (k) => (next) => { const b = ciBtn(k); if (b) b.classList.add('demohl'); next(); };
  ciSeq([brWait(1000), hl(k0), (next) => { ciTask(d.say); announce(d.say); next(); }, brWait(1300), (next) => ciPour(k0, null, true, next), brWait(2200),
    hl(k1), (next) => { ciTask(d.resay); announce(d.resay); next(); }, brWait(1200), (next) => ciPour(k1, null, true, next), brWait(2200),
    (next) => { const b = $('#ciSealed'); if (b) b.classList.add('demohl'); ciTask(d.sealSay); announce(d.sealSay); next(); }, brWait(1400),
    () => ciSeal('demo', () => { CI.busy = false; ciVesselDone('sealed'); ciTask('Your turn: the next vessel is yours.'); })]);
}
function ciSpray() { if (SET.reduced) return; const now = performance.now(); for (let j = 0; j < 18; j++) CI.drops.push({ a: -0.5 + hash(j, 5, now % 997) * 1.1, v: 0.5 + hash(j, 8, now % 991) * 0.8, t: now + j * 35 }); }
function ciLoop(now) {
  if (!CI) return; CI.raf = requestAnimationFrame(ciLoop);
  const c = $('#ciCv'); if (!c) return; const g = c.getContext('2d'), W = c.width, H = c.height, u = H / 200, red = SET.reduced, t = now / 1000, V = CI.ves, v = ciV();
  const ease = (cur, tgt, sp) => (red ? tgt : cur + (tgt - cur) * Math.min(1, sp));
  V.level = ease(V.level, V.tgt, 0.06); CI.jug = ease(CI.jug, CI.jugT, 0.15);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round';
  const gy = H * 0.9, cx = W * 0.42, bh = 116 * u, bw = 48 * u, top = gy - bh, mouth = 27 * u;
  // the Workshop's yard: a warm wall and flagstones
  const sky = g.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#e3cfa9'); sky.addColorStop(1, '#f3e6cb'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(120,85,50,.12)'; for (let y = 10 * u; y < gy; y += 22 * u) for (let x = ((y / (22 * u)) % 2) * 20 * u; x < W; x += 40 * u) g.fillRect(x, y, 38 * u, 1.2 * u);
  g.fillStyle = '#b89a6c'; g.fillRect(0, gy, W, H - gy);
  // the vessel: an urn whose body is the clip for its water
  const body = () => { g.beginPath(); g.moveTo(cx - mouth, top); g.bezierCurveTo(cx - bw * 1.9, top + bh * 0.35, cx - bw * 1.2, gy - 6 * u, cx - bw * 0.55, gy); g.lineTo(cx + bw * 0.55, gy); g.bezierCurveTo(cx + bw * 1.2, gy - 6 * u, cx + bw * 1.9, top + bh * 0.35, cx + mouth, top); g.closePath(); };
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(cx, gy + 2 * u, bw * 1.1, 4 * u, 0, 0, 7); g.fill();
  body(); g.fillStyle = V.state === 'sealed' ? '#c9bd9f' : '#b3a68c'; g.fill();
  g.save(); body(); g.clip();
  if (V.level > 0.01) { const wy = gy - bh * V.level, wg = g.createLinearGradient(0, wy, 0, gy); wg.addColorStop(0, 'rgba(90,160,200,.95)'); wg.addColorStop(1, '#2f6f96'); g.fillStyle = wg; g.fillRect(0, wy, W, gy - wy);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4 * u; g.beginPath(); for (let x = cx - bw * 2; x < cx + bw * 2; x += 6 * u) g.lineTo(x, wy + (red ? 0 : Math.sin(x / (9 * u) + t * 3) * 1.2 * u)); g.stroke(); }
  // the premises' bands, numbered, and the conclusion's band at the top
  const nP = v.premises.length;
  for (let j = 0; j <= nP; j++) {
    const y = gy - bh * (0.2 + 0.62 * (j / nP)), concl = j === nP, bad = V.state === 'lid' && V.prem === j;
    g.strokeStyle = 'rgba(60,45,30,.45)'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(cx - bw * 1.8, y + 7 * u); g.lineTo(cx + bw * 1.8, y + 7 * u); g.stroke();
    g.fillStyle = bad ? '#c0392b' : concl ? '#9fc6dc' : '#e9dcbc'; g.strokeStyle = PROP_OL; g.beginPath(); g.arc(cx, y, 8.5 * u, 0, 7); g.fill(); g.stroke();
    g.fillStyle = bad ? '#fff' : '#3a2a18'; g.font = 'bold ' + Math.round((concl ? 7.5 : 10) * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(concl ? 'So' : bad ? '✕' : String(j + 1), cx, y + 0.5 * u);
  }
  g.restore();
  body(); g.strokeStyle = PROP_OL; g.lineWidth = 1.6 * u; g.stroke();
  rr(g, cx - mouth - 5 * u, top - 4 * u, (mouth + 5 * u) * 2, 8 * u, 3 * u, '#9d917a', 1.4 * u);
  // a leak: a crack and spray from the vessel's side
  if (V.state === 'leak') {
    const x0 = cx + bw * 1.15, y0 = gy - bh * 0.42; g.strokeStyle = '#2a1d12'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(x0 - 6 * u, y0 - 16 * u); g.lineTo(x0 + 2 * u, y0 - 6 * u); g.lineTo(x0 - 3 * u, y0 + 2 * u); g.lineTo(x0 + 5 * u, y0 + 12 * u); g.stroke();
    CI.drops = CI.drops.filter((d) => now - d.t < 900); g.fillStyle = 'rgba(120,180,215,.95)';
    for (const d of CI.drops) { const a2 = (now - d.t) / 900; if (a2 < 0) continue; const r = a2 * d.v * 70 * u; g.globalAlpha = 1 - a2; g.beginPath(); g.arc(x0 + Math.cos(d.a) * r, y0 + Math.sin(d.a) * r + a2 * a2 * 60 * u, (1.6 + 2 * (1 - a2)) * u, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (!red && V.level > 0.25) { g.strokeStyle = 'rgba(90,160,200,.9)'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + 22 * u, y0 + 4 * u, x0 + 30 * u, gy); g.stroke(); }
  }
  // won't pour: a lid over the mouth, marked with the premise that is false here
  if (V.state === 'lid') {
    const a2 = red ? 1 : Math.min(1, (now - V.t) / 300), lx = cx + (1 - a2) * 60 * u;
    rr(g, lx - mouth - 9 * u, top - 12 * u, (mouth + 9 * u) * 2, 9 * u, 3 * u, '#8a6a3a', 1.4 * u);
    const lab = 'premise ' + (V.prem + 1) + ' false'; g.font = 'bold ' + Math.round(9 * u) + 'px sans-serif'; const tw = g.measureText(lab).width;
    rr(g, lx - tw / 2 - 5 * u, top - 30 * u, tw + 10 * u, 14 * u, 3 * u, '#c0392b', 1.2 * u); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab, lx, top - 22.5 * u);
  }
  if (V.state === 'sealed') { g.strokeStyle = 'rgba(224,180,90,' + (red ? 0.8 : 0.55 + 0.3 * Math.sin(t * 3)) + ')'; g.lineWidth = 3 * u; body(); g.stroke();
    g.font = 'bold ' + Math.round(10 * u) + 'px sans-serif'; const tw = g.measureText('✓ sealed').width; rr(g, cx - tw / 2 - 6 * u, top - 26 * u, tw + 12 * u, 15 * u, 3 * u, '#4f9a5f', 1.2 * u); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✓ sealed', cx, top - 18 * u); }
  // the jug, tipping to pour; the stream falls into the mouth (or onto the lid)
  { const jx = cx + 50 * u, jy = top - 24 * u, a = -CI.jug * 1.1; g.save(); g.translate(jx, jy); g.rotate(a);
    g.beginPath(); g.ellipse(0, 0, 14 * u, 17 * u, 0, 0, 7); g.fillStyle = '#c47f4a'; g.fill(); g.strokeStyle = PROP_OL; g.lineWidth = 1.3 * u; g.stroke();
    g.beginPath(); g.moveTo(-10 * u, -13 * u); g.lineTo(-20 * u, -19 * u); g.lineTo(-8 * u, -16 * u); g.fillStyle = '#c47f4a'; g.fill(); g.stroke();
    g.beginPath(); g.arc(13 * u, 0, 7 * u, -1.2, 1.2); g.stroke(); g.restore();
    if (CI.stream && CI.jug > 0.6) { const sx = jx - 22 * u, sy = jy - 8 * u, ey = V.state === 'lid' ? top - 14 * u : gy - bh * Math.max(V.level, 0.05); g.strokeStyle = 'rgba(90,160,200,.9)'; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx - 6 * u, (sy + ey) / 2, cx + 4 * u, ey); g.stroke(); } }
  // Mira watches; she shakes her head at a leak or a lid and cheers a seal
  { const m = CI.mira, a2 = (now - m.t) / 1000; let dx = 0, dy = 0;
    if (!red) { if (m.re === 'shake' && a2 < 0.8) dx = Math.sin(a2 * 36) * 2.5 * u * (1 - a2 / 0.8); if (m.re === 'cheer' && a2 < 2) dy = -Math.abs(Math.sin(a2 * 7)) * 9 * u * (1 - a2 / 2); if (m.re === 'nod' && a2 < 0.6) dy = Math.sin(a2 / 0.6 * Math.PI) * 3 * u; }
    const mx = W * 0.85; g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(mx, gy + 1.5 * u, 10 * u, 2.6 * u, 0, 0, 7); g.fill();
    brDrawWho(g, { kind: 'person', look: ACADEMY.looks.mira }, mx + dx, gy + dy, u, t, { dir: 'l' }); }
}

/* ---------------- The Symbolic Logic Forge (v0.8.5) ----------------
   The conditionals bench, played as a toy. Every sentence is a lamp (lit: true, dark: false). An "if" is a link between two
   lamps: it snaps only when its IF lamp is lit and its THEN lamp is dark. An argument is a chain: it breaks in a row where
   every premise is true and the conclusion is false. The rack under the stage is the truth table itself, filled in as rows
   are tested, so the canvas is never needed. Every verdict comes from PROP and ACL. The player says first what will happen;
   wrong calls are played out and explained, never refused; a chain called "holds" is earned only by trying every row, and
   one called "snaps" only by finding the row that breaks it. Help fades as on the other toys. The `forge` workshop's bench. */
let FG = null;
const FG_WORD = { lit: 'lit', dark: 'dark', holds: 'holds', snaps: 'snaps', breaks: 'breaks', notest: 'no test', true: 'true', false: 'false' };
function fgStop() { if (FG) { cancelAnimationFrame(FG.raf); FG.owner = null; } FG = null; }
const fgK = () => FG.st.tasks[FG.ti];
const fgBusy = () => !!(FG.busy || FG.demoing);   // a demonstration or an answer being played out keeps everything locked between rows
const fgAtoms = () => fgK().atoms || FG.st.atoms;
const fgNames = () => fgK().names || FG.st.names;
const fgLetters = () => FG.st.letters !== false;   // the first step uses words only; letters arrive with the second
const fgSym = (f) => '<span class="fgsym">' + esc(ACL.sym(f)) + '</span>';
/* what a sentence does in a row: a link holds or snaps; any other sentence is a lamp, lit or dark */
function fgCell(f, e) { const t = PROP.val(f, e); return f.if ? (t ? 'holds' : 'snaps') : (t ? 'lit' : 'dark'); }
function fgChainCell(k, e) { return ACL.breaks(k, e) ? 'breaks' : k.p.every((x) => PROP.val(x.f, e)) ? 'holds' : 'notest'; }
function fgAtomName(a, j) { return fgLetters() ? a : j ? 'THEN' : 'IF'; }
function fgRowWords(e) { return fgAtoms().map((a, j) => fgAtomName(a, j) + ' ' + (e[a] ? 'lit' : 'dark')).join(', '); }
/* the answer each task is graded against, always computed */
function fgAnswer(k) {
  const A = fgAtoms();
  if (k.do === 'row') return fgCell(FG.st.link.f, k.e);
  if (k.do === 'turn') return k.options.findIndex((o) => ACL.same(A, o.f, ACL.means(k.s)));
  if (k.do === 'need') return ACL.need(A, ACL.means(k.s), k.of[0], k.of[1]);
  if (k.do === 'same') return ACL.same(A, k.a.f, k.b.f) ? 'same' : 'differ';
  if (k.do === 'chain') return ACL.chainHolds(k) ? 'holds' : 'snaps';
  return null;
}
const fgRowOf = (e) => ACL.rack(fgAtoms()).findIndex((x) => fgAtoms().every((a) => x[a] === e[a]));
function openForge(wid, bench, i) {
  if (!acState()) return;
  fgStop(); ciStop(); brStop(); arStop();
  const st = bench.steps[i], stage = stageOf(st, i);
  WS = { wid, bench: bench.id, step: i }; SFX.door();
  openModal('<div class="thwrap thc thsolo brwrap ciwrap fgwrap"><h2 class="sr-only">The Symbolic Logic Forge</h2><div class="thtop"><span id="fgTop"></span></div>' +
    '<div class="thsay"><div class="thbub thA on" id="fgSay" aria-live="off"></div></div>' +
    '<div class="thstage brstage cistage fgstage"><canvas id="fgCv" aria-hidden="true"></canvas></div>' +
    '<div class="thcoach" id="fgCoach"><p class="thtask" id="fgTask"></p><p class="pmsg" id="fgMsg" role="status" hidden></p></div>' +
    '<div class="thwork brwork" id="fgWork"></div><div class="row btns" id="fgBtns"></div></div>', 'bridge forge');
  FG = { wid, bench, i, st, stage, ti: 0, phase: 'predict', busy: false, miss: 0, pred: null, tested: {}, now: -1, raf: 0,
    view: { e: null, t: 0 }, petra: { re: null, t: 0 }, sparks: [] };
  FG.owner = FG;
  $('#modalClose').setAttribute('aria-label', 'Leave the forge');
  modalOnClose = () => { fgStop(); WS = null; $('#modalClose').setAttribute('aria-label', 'Close'); };
  fgSize(); FG.raf = requestAnimationFrame(fgLoop);
  $('#fgMsg').onclick = () => fgMsg(null);
  if (!fgSize.wired) { fgSize.wired = true; window.addEventListener('resize', () => { if (FG) fgSize(); }); }
  $('#fgTop').textContent = (i + 1) + ' of ' + bench.steps.length + ' · ' + st.title + ' · ' + BR_STAGE[stage];
  fgSay(esc(st.say));
  announce('The Symbolic Logic Forge. Step ' + (i + 1) + ' of ' + bench.steps.length + ': ' + st.title + '. Petra says: ' + st.say);
  fgTask(0);
}
function fgSize() { const c = $('#fgCv'); if (!c || !FG) return; const r = c.parentNode.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2.5); c.width = Math.min(2400, Math.max(10, Math.round(r.width * d))); c.height = Math.min(900, Math.max(10, Math.round(r.height * d))); }
/* on a small screen the stage gives up height first, then Petra's opening line; if that is still not enough while the player
   is saying what will happen, the rack (nothing in it yet but lamps) steps aside until rows are tested */
function fgFit() {
  const wk = $('#fgWork'), wrap = wk && wk.closest('.fgwrap'); if (!wrap || !FG) return; const over = () => wk.scrollHeight > wk.clientHeight + 2;
  wrap.classList.remove('tight', 'nosay', 'norack');
  if (over()) { wrap.classList.add('tight'); if (over()) { wrap.classList.add('nosay'); if (over() && FG.phase === 'predict' && fgK().do !== 'row') wrap.classList.add('norack'); } }
  fgSize();
}
function fgSay(html) { const el = $('#fgSay'); if (el) el.innerHTML = '<span class="thwho">Petra</span>' + html; fgFit(); }
function fgTaskLine(t) { const el = $('#fgTask'); if (el) el.textContent = t; fgFit(); }
function fgMsg(ok, t) {
  const m = $('#fgMsg'); if (!m) return; const c = $('#fgCoach'), wk = $('#fgWork'), wr = wk && wk.closest('.fgwrap');
  if (wk) wk.classList.toggle('hasmsg', t != null); if (wr) wr.classList.toggle('msgon', t != null);
  if (t == null) { m.hidden = true; c.classList.remove('msg'); fgFit(); return; }
  m.hidden = false; c.classList.add('msg'); m.className = 'pmsg ' + (ok === true ? 'good' : ok === false ? 'bad' : ''); m.textContent = t; fgFit();
  announce(t); if (ok === true) SFX.good(); else if (ok === false) SFX.wrong();
}
function fgButtons(list) {
  const box = $('#fgBtns'); if (!box) return; box.innerHTML = '';
  for (const [label, fn, primary, id] of list) { const b = document.createElement('button'); b.className = 'btn' + (primary ? ' primary' : ''); b.textContent = label; if (id) b.id = id; b.onclick = fn; box.appendChild(b); }
  const out = document.createElement('button'); out.className = 'btn'; out.id = 'fgLeave'; out.textContent = 'Leave'; out.setAttribute('aria-label', 'Leave the forge, back to the bench list');
  out.onclick = () => { const wid = FG && FG.wid; modalOnClose && modalOnClose(); modalOnClose = null; if (wid) openWorkshop(wid); else closeModal(); }; box.appendChild(out);
  box.classList.toggle('only-leave', !list.length);   // like the theatre: while there is nothing else to press, the close button leaves
  fgFit(); const p = box.querySelector('.primary'); if (p && !isTouch) p.focus({ preventScroll: true });
}
function fgSeq(steps) { if (!FG) return; const owner = FG.owner; let j = 0; const next = () => { if (!FG || FG.owner !== owner) return; const f = steps[j++]; if (f) f(next); }; next(); }
/* help fades: always while watching and with help; after one miss when practising; after two on your own */
function fgHelpOn() { return FG.stage === 'show' || FG.stage === 'guide' || (FG.stage === 'practice' && FG.miss >= 1) || FG.miss >= 2; }
function fgCols(k) {
  const A = fgAtoms(), cols = A.map((a, j) => ({ h: fgAtomName(a, j), f: FV(a), atom: true }));
  if (k.do === 'row') cols.push({ h: fgLetters() ? ACL.sym(FG.st.link.f) : 'Link', f: FG.st.link.f });
  if (k.do === 'turn' || k.do === 'need') { const tk = k.do === 'turn' ? k : FG.st.tasks.find((x) => x.do === 'turn'); for (const o of tk.options) cols.push({ h: ACL.sym(o.f), f: o.f }); }
  if (k.do === 'same') cols.push({ h: ACL.sym(k.a.f), f: k.a.f }, { h: ACL.sym(k.b.f), f: k.b.f });
  if (k.do === 'chain') { k.p.forEach((x, j) => cols.push({ h: String(j + 1), f: x.f, part: true })); cols.push({ h: 'So', f: k.c.f, part: true }, { h: 'Chain', chain: true }); }
  return cols;
}
function fgRackHtml(k) {
  const cols = FG.cols = fgCols(k), test = k.do === 'chain';
  let h = '<table class="fgrack" aria-label="The rack: one row for each way the lamps can be lit or dark"><thead><tr><th scope="col">' + (test ? '<span class="sr-only">Row</span>' : 'Row') + '</th>' + cols.map((c) => '<th scope="col">' + esc(c.h) + '</th>').join('') + '</tr></thead><tbody>';
  ACL.rack(fgAtoms()).forEach((e, r) => { h += '<tr data-r="' + r + '"><th scope="row">' + (test ? '<button class="fgtest" data-r="' + r + '" disabled>Test ' + (r + 1) + '</button>' : String(r + 1)) + '</th>' + cols.map((_, j) => '<td data-c="' + j + '"></td>').join('') + '</tr>'; });
  return h + '</tbody></table>';
}
/* fill the rack: the lamps of every row are always shown; links, premises and the chain only in rows that were tested */
function fgPaint() {
  if (!FG) return; const rows = ACL.rack(fgAtoms()), k = fgK();
  document.querySelectorAll('#fgWork .fgrack tbody tr').forEach((tr) => {
    const r = +tr.dataset.r, e = rows[r], on = !!FG.tested[r];
    tr.classList.toggle('now', FG.now === r); tr.classList.toggle('done', on);
    tr.querySelectorAll('td').forEach((td) => {
      const c = FG.cols[+td.dataset.c], v = c.atom ? fgCell(c.f, e) : !on ? null : c.chain ? fgChainCell(k, e) : c.part ? String(PROP.val(c.f, e)) : fgCell(c.f, e);
      td.className = v ? 'c-' + v : ''; td.textContent = v ? FG_WORD[v] : '';
    });
    const b = tr.querySelector('.fgtest');
    if (b) { b.disabled = on || FG.phase !== 'test' || fgBusy(); b.setAttribute('aria-label', 'Test row ' + (r + 1) + ': ' + fgRowWords(e) + (on ? ', tested' : '')); }
  });
}
function fgItems(k) {
  if (k.do === 'row') return [{ f: FG.st.link.f, lab: fgLetters() ? ACL.sym(FG.st.link.f) : 'IF → THEN' }];
  if (k.do === 'turn' || k.do === 'need') { const tk = k.do === 'turn' ? k : FG.st.tasks.find((x) => x.do === 'turn'); return tk.options.map((o) => ({ f: o.f, lab: ACL.sym(o.f) })); }
  if (k.do === 'same') return [{ f: k.a.f, lab: ACL.sym(k.a.f) }, { f: k.b.f, lab: ACL.sym(k.b.f) }];
  return k.p.map((x, j) => ({ f: x.f, lab: String(j + 1) })).concat([{ f: k.c.f, lab: 'So', concl: true }]);
}
/* a new task: the sentences, the letters, the rack and what to say first */
function fgTask(ti) {
  // the rack keeps its filled rows while the same link is tested row by row, and for the question about the row just tested
  const st = FG.st, k = st.tasks[ti], keep = k.do === 'need' || (k.do === 'row' && ti > 0);
  Object.assign(FG, { ti, phase: 'predict', busy: false, pred: null, now: -1 }); if (!keep) FG.tested = {};
  FG.view = { e: null, t: 0, items: fgItems(k), chain: k.do === 'chain' };
  const A = fgAtoms(), N = fgNames(), L = fgLetters(), sign = (k.s && k.s.t) || (k.do === 'need' && st.tasks.find((x) => x.do === 'turn').s.t);
  let top = '';
  if (k.do === 'row') top = '<div class="ciarg fgarg"><p><span class="cinum">If</span>' + esc(st.link.t) + (L ? fgSym(st.link.f) : '') + '</p></div>';
  if (sign) top = '<div class="ciarg fgarg"><p><span class="cinum">Sign</span>' + esc(sign) + '</p></div>';
  if (k.do === 'same') top = '<div class="ciarg fgarg"><p><span class="cinum">A</span>' + esc(k.a.t) + fgSym(k.a.f) + '</p><p><span class="cinum">B</span>' + esc(k.b.t) + fgSym(k.b.f) + '</p></div>';
  if (k.do === 'chain') top = '<div class="ciarg fgarg" id="fgArg">' + k.p.map((x, j) => '<p><span class="cinum">' + (j + 1) + '</span>' + esc(x.t) + (x.only ? '<span class="fgsym fgq" data-sym="' + esc(ACL.sym(x.f)) + '">?</span>' : fgSym(x.f)) + '</p>').join('') + '<p class="ciso"><span class="cinum">So</span>' + esc(k.c.t) + fgSym(k.c.f) + '</p></div>';
  // without letters the link's own sentence names its IF and THEN, so the legend is only for letters
  const legend = L ? '<p class="fglegend">' + A.map((a) => '<b>' + a + '</b> ' + esc(N[a])).join(' · ') + '</p>' : '';
  $('#fgWork').classList.remove('fgdone');
  $('#fgWork').innerHTML = top + legend + fgRackHtml(k) + '<div class="brpred fgpred" id="fgPred" hidden></div>';
  document.querySelectorAll('#fgWork .fgtest').forEach((b) => { b.onclick = () => fgTest(+b.dataset.r); });
  fgMsg(null); fgPaint(); fgButtons([]);
  if (k.say && !k.demo) fgSay(esc(k.say));
  const n = st.tasks.filter((x) => x.do === 'chain' && !x.demo).length, nth = st.tasks.filter((x, j) => j <= ti && x.do === 'chain' && !x.demo).length;
  announce((k.do === 'chain' ? (k.demo ? 'Petra’s chain. ' : 'Chain ' + nth + ' of ' + n + '. ') + k.p.map((x, j) => 'Premise ' + (j + 1) + ': ' + x.t).join(' ') + ' So: ' + k.c.t : '') + ' ' + legend.replace(/<[^>]+>/g, ''));
  if (k.demo) return fgDemo();
  fgAsk();
}
/* say first: what will happen? */
function fgAsk() {
  const st = FG.st, k = fgK(), pr = $('#fgPred'), help = fgHelpOn();
  let q = '', opts = [];
  if (k.do === 'need') FG.now = fgRowOf(st0e());
  if (k.do === 'row') { FG.now = fgRowOf(k.e); q = 'Your turn. Row ' + (FG.now + 1) + ': ' + fgRowWords(k.e) + '. Will the link hold or snap?'; opts = [['holds', 'Holds'], ['snaps', 'Snaps']]; }
  if (k.do === 'turn') { q = 'Which link says what the sign says?'; opts = k.options.map((o, j) => [String(j), o.t, ACL.sym(o.f)]); }
  if (k.do === 'need') { q = k.q; opts = [['needed', 'Needed'], ['enough', 'Enough'], ['both', 'Both']]; }
  if (k.do === 'same') { q = k.q; opts = [['same', 'Yes, the same rows'], ['differ', 'No, different rows']]; }
  if (k.do === 'chain') { q = 'Does this chain always hold, or can it snap?'; opts = [['holds', 'Always holds'], ['snaps', 'Can snap']]; }
  fgPaint();
  const helpLine = help ? (k.do === 'turn' || k.do === 'need' ? st.hint : k.do === 'same' ? '' : st.ask) : '';
  pr.hidden = false;
  pr.innerHTML = '<p class="brq">' + esc(q) + '</p>' + (helpLine ? '<p class="brask">' + esc(helpLine) + '</p>' : '') +
    '<div class="brpreds fgpreds n' + opts.length + (k.do === 'turn' ? ' long' : '') + '">' + opts.map(([v, t, sym]) => '<button class="brp fgp" data-p="' + v + '">' + esc(t) + (sym ? '<span class="fgsym">' + esc(sym) + '</span>' : '') + '</button>').join('') + '</div>';
  pr.querySelectorAll('.fgp').forEach((b) => { b.onclick = () => fgPick(b.dataset.p); });
  fgTaskLine('');   // the question says it
  announce(q + (helpLine ? ' ' + helpLine : ''));
  const wk = $('#fgWork'); fgFit(); wk.scrollTop = 0;
  if (!isTouch) { const f = pr.querySelector('.fgp'); if (f) f.focus({ preventScroll: true }); }
}
/* light a row's lamps on the stage, then (a moment later) its links hold or snap, and the rack fills in */
function fgPlayRow(r, then) {
  const e = ACL.rack(fgAtoms())[r], k = fgK(); FG.busy = true; FG.now = r; fgPaint();
  FG.view.e = e; FG.view.t = performance.now();
  const snap = k.do === 'chain' ? ACL.breaks(k, e) : FG.view.items.some((x) => x.f.if && !PROP.val(x.f, e));
  fgSeq([brWait(600), (next) => {
    FG.tested[r] = true; fgPaint();
    if (snap) { SFX.bad(); fgSpark(); FG.petra = { re: 'shake', t: performance.now() }; } else { SFX.note(); FG.petra = { re: 'nod', t: performance.now() }; }
    next();
  }, brWait(500), () => { FG.busy = false; fgPaint(); if (then) then(); }]);
}
function fgPick(p) {
  if (!FG || fgBusy() || FG.phase !== 'predict') return;
  const k = fgK(), ans = fgAnswer(k), pr = $('#fgPred');
  FG.pred = p; pr.hidden = true; fgMsg(null);
  if (k.do !== 'chain') FG.demoing = true;   // the answer is being played out; fgSettle ends it
  if (k.do === 'row') return fgPlayRow(FG.now, () => fgSettle(p === ans, k.why));
  if (k.do === 'turn') {
    const right = +p === ans; fgMsg(null, k.row);
    return fgSeq([brWait(900), (next) => fgPlayRow(fgRowOf(k.e), next), () => fgSettle(right, (right ? 'Yes. ' : 'Not that one. ') + k.why, true)]);
  }
  if (k.do === 'need') return fgSettle(p === ans, k.whys[p] || '', true);
  if (k.do === 'same') {
    fgTaskLine('Petra tests both links in every row.');
    const steps = []; ACL.rack(fgAtoms()).forEach((e, r) => steps.push((next) => fgPlayRow(r, next), brWait(400)));
    return fgSeq(steps.concat([() => fgSettle(p === ans, k.why)]));
  }
  if (k.do === 'chain') {
    FG.phase = 'test'; fgPaint();
    const help = fgHelpOn();
    pr.hidden = false; pr.innerHTML = '<p class="brq">You said it ' + (p === 'holds' ? 'always holds. To show that, test every row.' : 'can snap. To show that, find the row that breaks it.') + '</p>' + (help ? '<p class="brask">' + esc(FG.st.ask) + '</p>' : '');
    fgTaskLine(''); announce(pr.textContent);
    const b = document.querySelector('#fgWork .fgtest:not(:disabled)'); if (b && !isTouch) b.focus({ preventScroll: true });
    fgFit();
  }
}
const st0e = () => FG.st.tasks.find((x) => x.do === 'turn').e;
/* test one row of a chain: it can't test the chain (a premise is false), it holds there, or it breaks there */
function fgTest(r) {
  if (!FG || fgBusy() || FG.phase !== 'test' || FG.tested[r]) return;
  const k = fgK(), e = ACL.rack(fgAtoms())[r];
  fgMsg(null); announce('Testing row ' + (r + 1) + ': ' + fgRowWords(e) + '.');
  fgPlayRow(r, () => {
    if (ACL.breaks(k, e)) return fgChainDone();
    if (ACL.rack(fgAtoms()).every((x, j) => FG.tested[j])) return fgChainDone();
    fgMsg(null, fgRowSay(k, e, r));
    if (FG.sweep) return fgRest();
    // v0.8.6 (ChatGPT's critique): once you have said "always holds" and tested a row yourself, the rest can be swept; a
    // "can snap" call still needs its breaking row found by hand
    if (FG.pred === 'holds' && !k.demo && !$('#fgRest')) fgButtons([['Test the rest', fgRest, false, 'fgRest']]);
    const b = document.querySelector('#fgWork .fgtest:not(:disabled)'); if (b && !isTouch) b.focus({ preventScroll: true });
  });
}
function fgRest() { if (!FG || fgBusy() || FG.phase !== 'test') return; FG.sweep = true; const r = ACL.rack(fgAtoms()).findIndex((x, j) => !FG.tested[j]); if (r >= 0) fgTest(r); }
function fgRowSay(k, e, r) {
  const bad = k.p.findIndex((x) => !PROP.val(x.f, e));
  return 'Row ' + (r + 1) + ': ' + fgRowWords(e) + '. ' + (bad >= 0 ? 'Premise ' + (bad + 1) + ' is false here, so this row can’t break the chain.' : 'Every premise is true here, and so is the conclusion: the chain holds in this row.');
}
function fgChainDone() {
  FG.sweep = false;
  const k = fgK(), ans = fgAnswer(k), br = ACL.breakRows(k);
  document.querySelectorAll('#fgArg .fgq').forEach((x) => { x.textContent = x.dataset.sym; x.classList.remove('fgq'); });
  const tag = ans === 'snaps' ? 'Snaps in row ' + (br[0] + 1) + ': every premise true, the conclusion false.' : 'Holds: no row has every premise true and the conclusion false.';
  const ar = $('#fgArg'); if (ar) ar.insertAdjacentHTML('afterend', '<p class="citag ' + (ans === 'holds' ? 'c-sealed' : 'c-leaky') + '">' + esc(tag) + '</p>');
  fgSettle(k.demo ? null : FG.pred === ans, k.why + ' ' + k.name);
}
/* a task is settled: right, wrong (played out and explained), or Petra's own */
function fgSettle(right, why, quiet) {
  if (!FG) return; const st = FG.st, last = FG.ti + 1 >= st.tasks.length, k = fgK();
  FG.phase = 'settled'; FG.busy = false; FG.demoing = false; fgPaint();
  const pr = $('#fgPred'); if (pr) pr.hidden = true;
  if (right === false) FG.miss++;
  const pre = right == null || quiet ? '' : right ? 'As you said. ' : 'Not as you said. ';
  fgMsg(right, pre + why);
  FG.petra = { re: right === false ? 'shake' : 'cheer', t: performance.now() };
  if (last) return fgDone();
  const nx = st.tasks[FG.ti + 1];
  if (k.demo && nx.demo) { FG.busy = true; return fgSeq([brWait(2600), () => fgTask(FG.ti + 1)]); }
  fgTaskLine(k.demo ? 'Your turn next.' : 'Settled.');
  fgButtons([[k.demo ? 'Your turn' : 'Next', () => fgTask(FG.ti + 1), true, 'fgNext']]);
}
function fgDone() {
  const st = FG.st, N = FG.bench.steps.length, i = FG.i, wid = FG.wid, bench = FG.bench;
  FG.phase = 'done';
  fgTaskLine('Step ' + (i + 1) + ' done.');
  const wk = $('#fgWork'); wk.classList.add('fgdone'); wk.insertAdjacentHTML('beforeend', '<p class="thlesson">' + esc(st.lesson) + '</p>'); fgFit(); wk.scrollTop = wk.scrollHeight; announce(st.lesson);
  stepMark(bench, i);
  fgButtons([[i + 1 < N ? 'Next step' : 'Finish', () => { modalOnClose = null; fgStop(); $('#modalClose').setAttribute('aria-label', 'Close'); if (i + 1 < N) openForge(wid, bench, i + 1); else finishBench(wid, bench); }, true, 'fgNext']]);
}
/* Petra's own turn: she says what will happen first, then plays it out */
function fgDemo() {
  const k = fgK(); FG.busy = true; FG.demoing = true; fgButtons([]);
  fgSay(esc(k.say)); fgTaskLine('Watch Petra.'); announce('Petra says: ' + k.say);
  const rows = ACL.rack(fgAtoms());
  if (k.do === 'row') return fgSeq([brWait(1500), (next) => fgPlayRow(fgRowOf(k.e), next), () => fgSettle(null, k.why)]);
  // a chain: she tests rows in order until one breaks it, or every row has been tried
  FG.phase = 'test'; const steps = [brWait(1400)];
  for (let r = 0; r < rows.length; r++) {
    // a row that breaks the chain settles it, and the sequence stops there
    steps.push((next) => fgPlayRow(r, next), (next) => { if (ACL.breaks(k, rows[r])) return fgChainDone(); fgMsg(null, fgRowSay(k, rows[r], r)); next(); }, brWait(1500));
  }
  steps.push(() => fgChainDone());
  fgSeq(steps);
}
function fgSpark() { if (SET.reduced || !FG) return; const now = performance.now(); for (let j = 0; j < 16; j++) FG.sparks.push({ a: -Math.PI * hash(j, 3, now % 997), v: 0.5 + hash(j, 9, now % 991) * 0.9, t: now + j * 20 }); }
/* the stage: Petra's forge. Lamps hang from the beam, one per letter; the links (or the chain) hang below them */
function fgLoop(now) {
  if (!FG) return; FG.raf = requestAnimationFrame(fgLoop);
  const c = $('#fgCv'); if (!c) return; const g = c.getContext('2d'), W = c.width, H = c.height, u = H / 200, red = SET.reduced, t = now / 1000, V = FG.view;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = 'round'; g.lineCap = 'round';
  const gy = H * 0.9, wall = g.createLinearGradient(0, 0, 0, gy); wall.addColorStop(0, '#2e221c'); wall.addColorStop(1, '#4e3a2c'); g.fillStyle = wall; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1 * u;
  for (let y = 14 * u, row = 0; y < gy; y += 14 * u, row++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); for (let x = (row % 2) * 13 * u; x < W; x += 26 * u) { g.moveTo(x, y); g.lineTo(x, y - 14 * u); } g.stroke(); }
  g.fillStyle = '#241a14'; g.fillRect(0, gy, W, H - gy);
  // the hearth, glowing at the left
  { const hx = Math.max(22 * u, W * 0.07), fl = red ? 0.5 : 0.5 + 0.25 * Math.sin(t * 7) * Math.sin(t * 3.1);
    const hg = g.createRadialGradient(hx, gy - 14 * u, 2 * u, hx, gy - 14 * u, 70 * u); hg.addColorStop(0, 'rgba(255,150,50,' + (0.45 + 0.2 * fl) + ')'); hg.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = hg; g.fillRect(0, 0, W, H);
    rr(g, hx - 20 * u, gy - 40 * u, 40 * u, 40 * u, 6 * u, '#3a2a22', 1.3 * u);
    for (let j = 0; j < 6; j++) { g.fillStyle = j % 2 ? '#ff9a3a' : '#ffd36a'; g.beginPath(); g.arc(hx - 13 * u + j * 5.2 * u, gy - 8 * u - (j % 3) * 2 * u, 3.2 * u, 0, 7); g.fill(); } }
  // the beam the lamps hang from
  const x0 = W * 0.2, x1 = W * 0.76, by = 12 * u; rr(g, x0 - 10 * u, by - 5 * u, x1 - x0 + 20 * u, 8 * u, 2 * u, '#6b4a2e', 1.2 * u);
  const A = fgAtoms(), n = A.length, ly = 44 * u, e = V.e, lit = (a) => !!(e && e[a]);
  A.forEach((a, j) => {
    const x = x0 + (j + 0.5) * (x1 - x0) / n, on = lit(a);
    g.strokeStyle = '#2a1d14'; g.lineWidth = 1.4 * u; g.beginPath(); g.moveTo(x, by); g.lineTo(x, ly - 12 * u); g.stroke();
    if (on) { const lg = g.createRadialGradient(x, ly, 2 * u, x, ly, 34 * u); lg.addColorStop(0, 'rgba(255,220,120,.7)'); lg.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = lg; g.beginPath(); g.arc(x, ly, 34 * u, 0, 7); g.fill(); }
    rr(g, x - 9 * u, ly - 12 * u, 18 * u, 22 * u, 5 * u, on ? '#ffd86a' : e ? '#2f2f38' : '#4a4640', 1.3 * u);
    rr(g, x - 11 * u, ly - 15 * u, 22 * u, 5 * u, 2 * u, '#3a2a1c', 1 * u);
    g.fillStyle = on ? '#3a2a10' : '#e8dcc0'; g.font = 'bold ' + Math.round(9 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(fgAtomName(a, j), x, ly + 20 * u);
  });
  // the links: each one holds or snaps a moment after the lamps light
  const age = e ? (now - V.t) / 1000 - 0.6 : -1, items = V.items || [], m = items.length, cy = H * 0.66;
  const link = (cx, cy2, w, state, a2) => {
    const rx = w * 0.3, ry = w * 0.17, gap = state === 'snaps' ? Math.min(1, red ? 1 : a2 * 3) : 0, col = state === 'slack' ? '#6a625a' : '#c4bcb0';
    g.lineWidth = 4.5 * u;
    g.save(); g.translate(cx - w * 0.2 - gap * 5 * u, cy2 + gap * 4 * u); g.rotate(-gap * 0.25); g.strokeStyle = '#1a1410'; g.lineWidth = 6.5 * u; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = 4 * u; g.stroke(); g.restore();
    g.save(); g.translate(cx + w * 0.2 + gap * 9 * u, cy2 + gap * 12 * u); g.rotate(gap * 0.5); g.strokeStyle = '#1a1410'; g.lineWidth = 6.5 * u; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = 4 * u; g.stroke(); g.restore();
    if (state === 'holds' && a2 < 0.8 && !red) { g.strokeStyle = 'rgba(255,200,90,' + (0.8 - a2) + ')'; g.lineWidth = 2 * u; g.beginPath(); g.ellipse(cx, cy2, w * 0.55, w * 0.25, 0, 0, 7); g.stroke(); }
  };
  if (!V.chain) {
    items.forEach((it, j) => {
      const cx = x0 + (j + 0.5) * (x1 - x0) / m, w = Math.min(70 * u, (x1 - x0) / m * 0.8), st2 = age < 0 ? 'idle' : PROP.val(it.f, e) ? 'holds' : 'snaps';
      link(cx, cy, w, st2, age);
      g.fillStyle = '#f3e6c8'; g.font = 'bold ' + Math.round(9 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.lab, cx, cy + 26 * u);
    });
  } else {
    // a chain: the premises' links hooked together, hung from the conclusion's plate at the right
    const prem = items.filter((x) => !x.concl), concl = items.find((x) => x.concl), k = fgK();
    const w = Math.min(56 * u, (x1 - x0) / (prem.length + 1.4)), brk = age >= 0 && ACL.breaks(k, e), drop = brk ? Math.min(1, red ? 1 : age * 2.5) : 0;
    prem.forEach((it, j) => {
      const cx = x0 + w * 0.6 + j * w, st2 = age < 0 ? 'idle' : PROP.val(it.f, e) ? 'idle' : 'slack';
      link(cx, cy + drop * 18 * u, w, st2, age);
      g.fillStyle = '#f3e6c8'; g.font = 'bold ' + Math.round(9 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.lab, cx, cy + 26 * u + drop * 18 * u);
    });
    const px = x0 + w * 0.6 + prem.length * w + 10 * u, on = age >= 0 && PROP.val(concl.f, e);
    rr(g, px - 2 * u, cy - 14 * u, 34 * u, 28 * u, 5 * u, on ? '#e8c76a' : age >= 0 ? '#3b3530' : '#5a5048', 1.3 * u);
    g.fillStyle = on ? '#3a2a10' : '#e8dcc0'; g.font = 'bold ' + Math.round(10 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('So', px + 15 * u, cy);
    if (brk) { g.fillStyle = '#ff8a6a'; g.font = 'bold ' + Math.round(10 * u) + 'px sans-serif'; g.fillText('✕ breaks', (x0 + px) / 2, cy - 30 * u); }
  }
  // sparks where something snapped
  FG.sparks = FG.sparks.filter((d) => now - d.t < 700);
  for (const d of FG.sparks) { const a2 = (now - d.t) / 700; if (a2 < 0) continue; const r = a2 * d.v * 50 * u; g.globalAlpha = 1 - a2; g.fillStyle = '#ffcf6a'; g.beginPath(); g.arc((x0 + x1) / 2 + Math.cos(d.a) * r, cy + Math.sin(d.a) * r + a2 * a2 * 30 * u, 1.8 * u, 0, 7); g.fill(); g.globalAlpha = 1; }
  // Petra watches from the anvil; she shakes her head at a snap and cheers a settled call
  { const pp = FG.petra, a2 = (now - pp.t) / 1000; let dx = 0, dy = 0;
    if (!red) { if (pp.re === 'shake' && a2 < 0.8) dx = Math.sin(a2 * 36) * 2.5 * u * (1 - a2 / 0.8); if (pp.re === 'cheer' && a2 < 2) dy = -Math.abs(Math.sin(a2 * 7)) * 9 * u * (1 - a2 / 2); if (pp.re === 'nod' && a2 < 0.6) dy = Math.sin(a2 / 0.6 * Math.PI) * 3 * u; }
    const mx = W * 0.88; rr(g, mx - 30 * u, gy - 16 * u, 22 * u, 16 * u, 3 * u, '#4a4a50', 1.2 * u);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(mx, gy + 1.5 * u, 10 * u, 2.6 * u, 0, 0, 7); g.fill();
    brDrawWho(g, { kind: 'person', look: ACADEMY.looks.petra }, mx + dx, gy + dy, u, t, { dir: 'l' }); }
}

/* ---------------- test hooks ---------------- */
window.__LR = {
  get S() { return S; }, get D() { return D ? { id: D.id, typing: D.typing } : null; }, get screen() { return screen; },
  walkToXY(x, y) { return walkToTile(Math.floor(x / T), Math.floor(y / T)); },
  walkTo(id) { const e = allEnts().find((x) => x.id === id); if (!e) return false; return walkToTile(0, 0, e); },
  walking() { return !!path; }, near() { const t = nearestTarget(); return t ? t.id : null; },
  pos() { return [Math.floor(S.x / T), Math.floor((S.y - 4) / T), S.map]; },
  walkTile(x, y) { return walkToTile(x, y, null); }, lantern() { return lantern; }, mod() { return MOD(); }, multi(id) { return LOGIC.multi(MOD().logic[id]); },
  evidence() { return G.evidence(); },
  ents() { return allEnts().filter((e) => e.map === S.map && !e.nointer && entExists(e) && !(e.hidden && revealed(e) < 0.5)).map((e) => e.id); },
  hiddenEnts() { return allEnts().filter((e) => e.map === S.map && e.hidden && entExists(e)).map((e) => e.id); },
  beginM2(m1flags, extra) { if (!S) S = newState('Tester'); S.flags = Object.assign({ introDone: true }, m1flags || {}); Object.assign(S, extra || {}); S.done = true; S.ending = S.ending || G.ending(); beginMission(2, true); },
  /* jump to mission n with earlier missions' records supplied: hist = { m1: {flags, ending}, m2: {...} } */
  begin(n, hist, extra) { if (!S) S = newState('Tester'); S.history = Object.assign({}, S.history || {}, hist || {}); Object.assign(S, extra || {}); S.mission = n - 1; const keep = S.history['m' + (n - 1)]; if (keep) { S.flags = Object.assign({}, keep.flags); S.trust = keep.trust != null ? keep.trust : S.trust; S.ending = keep.ending; } beginMission(n, true); if (keep) S.history['m' + (n - 1)] = keep; snapTake(); save(); },
  /* what Oren's hint would point at right now (no dialogue), and the entities on this map that legal movement can't reach from here */
  hintTarget() { const t = G.hint(); return { at: HINT.at, t }; },
  /* long-line paging: the pages a text would be shown in, and a dialogue started at one node (tests only) */
  /* draws every look facing every way onto a canvas (tests and art review only) */
  sprites(cv2, sc) { const g = cv2.getContext('2d'); g.fillStyle = '#c9bc9c'; g.fillRect(0, 0, cv2.width, cv2.height); let i = 0; for (const [k, lk] of Object.entries(LOOKS)) { ['d', 'r', 'l', 'u'].forEach((d, j) => person(g, (30 + j * 34 + (i % 2) * 150) * sc, (50 + Math.floor(i / 2) * 60) * sc, lk, d, 1.2 + i, j === 1, sc)); i++; } return i; },
  /* average milliseconds per frame drawn (tests and tuning only); mode 'nocache' draws people without the pose cache */
  bench(n, mode) { const keep = person; let r; if (mode === 'nocache') person = (g, x, y, lk, dir, t, w, sc = 1) => personDraw(g, x, y, lk, dir, poseOf(lk, t, w), sc); try { const t0 = performance.now(); for (let i = 0; i < n; i++) render(lastT + i / 60); r = (performance.now() - t0) / n; } finally { person = keep; } return r; },
  poseCache() { return PCACHE.size; },
  openBoard(id) { openLogic(id); },
  entKind(id) { const e = allEnts().find((x) => x.id === id); if (!e) return null; const p = entPos(e); return [e.kind, p[0], p[1]]; },
  mapGrid() { return { solid: (x, y) => solidAt(x, y) }; }, entPos(id) { const e = allEnts().find((x) => x.id === id); return e ? entPos(e) : null; },
  cam() { return [cam.x, cam.y, zoom]; }, tapFx() { return tapFx ? { ok: tapFx.ok, quiet: !!tapFx.quiet, walking: !!path } : null; },
  baseBuildMs() { for (const key of Object.keys(baseCache)) delete baseCache[key]; const t0 = performance.now(); base(S.map); return performance.now() - t0; },
  face(sp) { const d = $('#dlg'); d.classList.add('open'); drawFace(sp); },
  pages(t) { return pagesOf(t); }, say(id) { startDialog(id); }, allNodes() { return NODES; }, line(id) { return fillName(resolve(NODES[id].t)); },
  hintMark() { return hintMark; },
  /* v0.7.2 Strawman Theatre (tests only): the scene, phase, prop sizes and progress */
  theatre() { return TH ? { n: TH.n, id: TH.sc.id, stage: TH.sc.stage, phase: TH.phase, big: TH.bigT, real: TH.realT, filled: TH.filled || 0, sorted: TH.sorted || 0, found: TH.found || 0, progress: thProgress() } : { progress: thProgress() }; },
  /* v0.8.4 the Seating Bench (tests only): who sits where on the bench, the lamps, and whether they are live */
  hall() { return DH ? { live: DH.live, reveal: DH.reveal, upto: DH.upto, seated: Object.fromEntries(DH.who.map((w) => [w.p, w.seat])), lamps: Object.assign({}, DH.lamps) } : null; },
  /* v0.8.3 (tests only): an explicit save, as Save and return does, and the Settings save-status line */
  saveNow() { return save(true); }, saveStatus() { return saveStatusText(); },
  /* v0.8.5 the Symbolic Logic Forge (tests only): the task, its phase, the rows tested and the computed answer */
  music() { return { ctx: AC ? AC.state : null, mood: MUS.mood, want: musicMood(), notes: MUS.notes, gain: MUS.gain ? MUS.gain.gain.value : null, level: musicLevel() }; },
  birds() { const m = MAPS[S.map]; return m && m.birds ? m.birds.map((b) => ({ x: b.x, y: b.y, fly: !!b.fly })) : []; },
  forge() { if (!FG) return null; const k = fgK(); return { i: FG.i, stage: FG.stage, ti: FG.ti, n: FG.st.tasks.length, do: k.do, demo: !!k.demo, phase: FG.phase, busy: fgBusy(), miss: FG.miss, help: fgHelpOn(), pred: FG.pred, tested: Object.keys(FG.tested).map(Number), breakRows: k.do === 'chain' ? ACL.breakRows(k) : null, answer: fgAnswer(k) }; },
  /* v0.8.2 the Cistern (tests only) */
  cistern() { return CI ? { i: CI.i, stage: CI.stage, phase: CI.phase, busy: CI.busy, vi: CI.vi, miss: CI.miss, called: CI.called, ves: CI.ves.state, help: ciHelpOn(), sealed: ACL.sealed(ciV()), tray: ciV().tray.map((x) => [x.id, ACL.pour(ciV(), x.people).fate]) } : null; },
  /* v0.8.1 the Keystone Arch (tests only) */
  arch() { return AR ? { i: AR.i, stage: AR.stage, phase: AR.phase, busy: AR.busy, sag: AR.sagT, sel: AR.sel, miss: AR.miss, ci: AR.ci, stones: AR.stones.map((o) => [o.k, o.state, AR.st.sentences[o.k].role]) } : null; },
  /* v0.8.0 the Bridge of Always (tests only) */
  bridge() { return BR ? { i: BR.i, stage: BR.stage, phase: BR.phase, busy: BR.busy, deck: BR.deck.state, pier: !!BR.deck.pier, sel: BR.sel, miss: BR.miss, who: BR.who.map((w) => [w.c.id, w.state, ACL.fate(BR.st.claim, w.c.v)]), tried: Object.keys(BR.tried) } : null; },
  /* v0.7.4 (tests only): what a backup made now would hold, or why none could be made; it never downloads or stores anything */
  backup() { try { const b = backupSnapshot(); return { ok: true, format: b.format, academy: b.academy, campaign: !!b.campaign, music: b.settings ? b.settings.music : null }; } catch (e) { return { ok: false, code: e.code || null }; } },
  /* v0.7.0 Academy (tests only): the open workshop step, its puzzle, and how the page grades each option */
  ws() { return WS ? Object.assign({}, WS) : null; },
  acStep() { if (!WS || WS.bench == null) return null; const b = ACADEMY.WORKSHOPS[WS.wid].benches.find((x) => x.id === WS.bench); return b.steps[WS.step]; },
  acPuzzle() { if (!WS || WS.bench == null) return null; const b = ACADEMY.WORKSHOPS[WS.wid].benches.find((x) => x.id === WS.bench); return stepPuzzle(b, WS.step); },
  acRight() { const s = this.acStep(); return s && s.options ? s.options.map((o) => optionRight(s, o)) : null; },
  saveFailing() { return !!(SAVEFAIL.camp || SAVEFAIL.replay); },
  saveEpisodes() { return { camp: !!SAVEFAIL.camp, replay: !!SAVEFAIL.replay, backup: !!SAVEFAIL.backup }; },
  askOren() { if (!busy() && f('introDone') && !S.hearing) interact({ id: 'oren', name: 'Oren', oren: true }); },
  unreachable() {
    const sx = Math.floor(S.x / T), sy = Math.floor((S.y - 4) / T); const out = [];
    for (const e of allEnts()) {
      if (e.map !== S.map || e.nointer || !entExists(e)) continue;
      const [ex, ey] = entPos(e); const w = e.w || 1, h = e.h || 1; const goals = [];
      for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { if ((i === -1 || i === w) && (j === -1 || j === h)) continue; if (!solidAt(ex + i, ey + j)) goals.push([ex + i, ey + j]); }
      if (!goals.length || !bfs(sx, sy, goals)) out.push(e.id);
    }
    return out;
  },
  sr() { return (window.__LR_sr || []).slice(); },
  answers(id) { const P = MOD().logic[id]; return LOGIC.items(P).filter((it) => LOGIC.right(P, it)).map((it) => it.id); },
  wbAnswers(id) { const W = MOD().workbench[id]; return [W.options.find((o) => o.ok).id, W.then.opts.find((o) => o.ok).id]; },
  entMap(id) { const e = allEnts().find((x) => x.id === id); return e ? e.map : null; },
  replayList() { return replayList(loadSave()); },
  version: VERSION,
};

serial(() => {
  if (locks) { recoverAtBoot(); resumeReload(); Object.assign(SET, lsGet(SKEY) || {}); }
  applySettings(); resize(); wire(); showTitle(); requestAnimationFrame(loop);
});
/* v0.8.14: after one visit the game opens without a connection (sw.js keeps a copy of the page and nothing else; saves are not
   touched). Only on a website or this computer's own test address, never from a file; if the browser refuses, nothing changes. */
try {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) && window.top === window)
    navigator.serviceWorker.register('sw.js').catch(() => {});
} catch (e) { /* offline play is an extra */ }
})();
