"""Lantern Academy progress in save backups (v0.7.4, format 2), in a real browser (Chromium, emulated iPhone 13).

A  an Academy-only player downloads a backup from Settings and the file holds the Academy (on v0.7.3 this fails: no file at all).
B  that actual downloaded file is restored in a SEPARATE fresh browser profile through the file input, the preview and the
   native confirmation; every saved Academy field comes back; a reload and the ordinary Academy entry give no second reward.
C  campaign + its backup copy + replay + mission starts + settings + Academy, downloaded, restored in another fresh profile;
   every slot compared with the file immediately after the restore.
D  a real format 1 file (downloaded from the v0.7.3 build: tests/fixtures/format1-v073.json) into a profile with Academy
   progress (Academy bytes identical) and into a fresh profile (no Academy added); the preview explains the older file.
E  refused before any change: invalid JSON, another app, format 3, missing academy, unknown Academy ids, contradictory card
   order, an oversize file; cancelling the file choice, closing the preview and declining the confirmation change nothing.
F  storage faults during a restore (Academy write refused; the rollback refused too), interrupted restores with the new
   6-slot and the old 5-slot records, a malformed record. Injected storage functions are always put back.

Progress beyond a few genuine interactions (entering, Oren's welcome, finding the Liar by lantern light) is a LABELLED
FIXTURE written into the live state: a legal Academy record built from ACADEMY's own data, not played.
Usage: python3 tests/academy_backup.py"""
import sys, json, pathlib, tempfile, traceback; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

AKEY = 'lantern.academy.v1'; GKEY = 'lantern.save.v1'; RESTORE = 'lantern.restore.recovery.v1'
SLOTS = {'campaign': 'lantern.save.v1', 'previous': 'lantern.save.backup.v1', 'replay': 'lantern.replay.v1', 'starts': 'lantern.starts.v1', 'settings': 'lantern.settings.v1', 'academy': AKEY}
F1 = pathlib.Path(__file__).resolve().parent / 'fixtures/format1-v073.json'
checks = []
def check(label, v): checks.append((label, bool(v))); return bool(v)
def bg(r): r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(400)
# every stored slot except the note of when a backup was last downloaded (the public copy's 0.8.8), which a download is meant to update
def everything(r): return r.js("() => Object.fromEntries(Object.keys(localStorage).filter((k) => k !== 'lantern.backupnote.v1').sort().map((k) => [k, localStorage.getItem(k)]))")
def notm(d): return {k: v for k, v in (d or {}).items() if k != 'tm'}
def live(r): return r.js("() => window.__LR.S ? JSON.stringify(Object.assign({}, window.__LR.S, { tm: null })) : null")
def said(r): return ' | '.join(r.js("() => window.__LR.sr()"))
def wait_said(r, text, ms=7000):
    """toasts are queued (about two seconds each), so wait for the expected one to be announced"""
    for _ in range(ms // 250):
        if text in said(r): return said(r)
        r.page.wait_for_timeout(250)
    return said(r)
DIALOGS = []
def on_dialog(dl):
    DIALOGS.append(dl.message)
    (dl.dismiss if DECLINE else dl.accept)()
DECLINE = False

def open_settings(r):
    r.click('#settingsBtn' if r.js("() => window.__LR.screen") == 'title' else '#menuBtn'); r.page.wait_for_timeout(250)
def download(r, path):
    open_settings(r)
    try:
        with r.page.expect_download(timeout=4000) as d: r.click('#downloadBackup')
        data = pathlib.Path(d.value.path()).read_text(encoding='utf-8')
    except Exception:
        data = None
    r.page.wait_for_timeout(300); told = wait_said(r, 'Backup download requested' if data is not None else 'could not')
    r.click('#modalClose'); r.page.wait_for_timeout(200)
    if data is not None: path.write_text(data, encoding='utf-8')
    return data, told
def choose(r, path):
    """pick a file in Settings; returns the preview text, or None if no preview opened"""
    open_settings(r)
    r.page.set_input_files('#backupFile', str(path)); r.page.wait_for_timeout(700)
    return r.js("() => { const p = document.querySelector('#restorePlan'); return p && document.querySelector('#restoreBackupGo') ? p.textContent : null; }")
def confirm_restore(r):
    r.click('#restoreBackupGo'); r.page.wait_for_timeout(800)
def matches_file(r, b):
    """each slot holds exactly the file's part (byte for byte as the game writes it), or is absent where the file has null.
    v0.8.6: a file from before Music (no settings.music) keeps the profile's Music level, so only that one key may be added."""
    return r.js("""(b) => Object.entries(b.slots).every(([part, key]) => {
        const v = b.file[part], have = localStorage.getItem(key);
        if (part === 'settings' && v && !('music' in v) && have) { const h = JSON.parse(have); if (typeof h.music !== 'number') return false; delete h.music; return JSON.stringify(h) === JSON.stringify(v); }
        return v === null ? have === null : have === JSON.stringify(v);
      }) && localStorage.getItem('lantern.restore.recovery.v1') === null""", {'file': b, 'slots': {p: k for p, k in SLOTS.items() if p in b}})
def enter_academy(r, name):
    r.click('#academyBtn'); r.page.wait_for_timeout(300)
    if r.page.locator('#nameIn').count():
        r.page.fill('#nameIn', name); r.click('#nameGo'); r.page.wait_for_timeout(200)
        for _ in range(4):
            if r.js("() => window.__LR.screen") != 'intro': break
            r.click('#introNext'); r.page.wait_for_timeout(100)
    r.page.wait_for_timeout(700); r.dialog(); r.settle()
def find_liar(r):
    lx, ly = r.js("() => window.__LR.entPos('liar')")
    r.js(f"() => window.__LR.walkTile({lx}, {ly - 1})")
    for _ in range(80):
        if not r.js('() => window.__LR.walking()'): break
        r.page.wait_for_timeout(100)
    r.settle(); r.click('#lanternBtn'); r.page.wait_for_timeout(400)
    seen = r.visit('liar'); r.click('#lanternBtn'); r.page.wait_for_timeout(200)
    return seen
FIXTURE = """() => {   // LABELLED FIXTURE: legal progress from ACADEMY's own data, written into the live Academy state
  const a = window.__LR.S.ac, t0 = Date.now();
  a.skills.argument = { show: true, guide: true, practice: true, apply: true }; a.skills.restate = { show: true, guide: true };
  a.benches.argument = ACADEMY.WORKSHOPS.argument.benches.find((b) => b.id === 'argument').steps.length; a.benches.validity = 2; a.benches.theatre = 2;
  for (const id of ['argument', 'socrates']) if (!a.cards[id]) { a.cards[id] = t0; a.cardOrder.push(id); }
  a.done = Object.assign({}, a.done, { socfriend: true });
}"""
def fresh(pw, name):
    r = Run(name, pw=pw); r.page.on('dialog', on_dialog); return r
def finish_run(r):
    for e in r.errors: checks.append(('no page errors in ' + r.name + ': ' + e, False))
    r.close()

with sync_playwright() as pw:
    tmp = pathlib.Path(tempfile.mkdtemp()); runs = []
    try:
        # ---------------- A. an Academy-only player downloads a backup ----------------
        p1 = fresh(pw, 'ABK1'); runs.append(p1)
        enter_academy(p1, 'Nia 星 "quoted"')
        seen = find_liar(p1)
        check('A: genuine play: entered the Academy, Oren welcomed, the Liar found by lantern light (card earned in play)', 'ac.liar' in seen and p1.js("() => !!window.__LR.S.ac.cards.liar"))
        p1.js(FIXTURE); bg(p1)
        check('A: this profile has Academy progress and no campaign or replay', p1.js(f"() => !!localStorage.getItem('{AKEY}') && !localStorage.getItem('{GKEY}') && !localStorage.getItem('lantern.replay.v1')"))
        before = everything(p1); live0 = live(p1)
        data, told = download(p1, tmp / 'academy-only.json')
        check('A: Settings download makes a file for an Academy-only player', data is not None)
        if data is None:
            print('  (no file was made; the game said: ' + told[-300:] + ')')
            raise SystemExit
        fa = json.loads(data); saved = json.loads(before[AKEY])
        check('A: the file is format 2 with no campaign, and holds the Academy exactly as saved', fa['format'] == 2 and fa['campaign'] is None and fa['replay'] is None and notm(fa['academy']) == notm(saved) and fa['academy']['ac'] == saved['ac'])
        check('A: downloading changed no storage and no live progress', everything(p1) == before and live(p1) == live0)
        check('A: the message says the download was requested (it does not claim the file was saved)', 'Backup download requested' in told and 'saved to' not in told)
        # ---------------- B. restore that actual file in a separate, fresh browser profile ----------------
        p2 = fresh(pw, 'ABK2'); runs.append(p2)
        check('B: the second profile is fresh: no Academy, no campaign', p2.js(f"() => localStorage.getItem('{AKEY}') === null && localStorage.getItem('{GKEY}') === null"))
        pv = choose(p2, tmp / 'academy-only.json')
        check('B: the preview names each part: the Academy will be added, there is no campaign', bool(pv) and 'Lantern Academy' in pv and 'added' in pv and 'Story campaign' in pv and 'none in the backup or on this device' in pv)
        check('B: nothing changed while the preview is open', p2.js(f"() => localStorage.getItem('{AKEY}') === null"))
        n0 = len(DIALOGS); confirm_restore(p2)
        check('B: the native confirmation was asked once', len(DIALOGS) == n0 + 1 and 'Replace this device' in DIALOGS[-1])
        check('B: every slot now holds exactly what the downloaded file holds (Academy byte for byte)', matches_file(p2, fa))
        got = json.loads(p2.js(f"() => localStorage.getItem('{AKEY}')"))
        check('B: name, place, cards in order with their times, skills, benches, theatre progress and milestones all came back',
              all(got[k] == fa['academy'][k] for k in ('name', 'x', 'y', 'dir', 'flags', 'picked')) and got['ac']['cardOrder'] == fa['academy']['ac']['cardOrder'] and got['ac']['cards'] == fa['academy']['ac']['cards'] and got['ac']['skills'] == fa['academy']['ac']['skills'] and got['ac']['benches'] == fa['academy']['ac']['benches'] and got['ac']['benches'].get('theatre') == 2 and got['ac'].get('done') == {'socfriend': True})
        check('B: the restore returned to a usable title screen', p2.js("() => window.__LR.screen") == 'title' and not p2.js("() => document.querySelector('#academyBtn').disabled"))
        p2.page.reload(); p2.page.wait_for_timeout(600)
        t = p2.js("() => document.querySelector('#academyBtn').textContent")
        n_cards = len(fa['academy']['ac']['cardOrder'])
        check('B: after a reload the title offers to return to the restored Academy', 'Return to the Academy' in t and f'{n_cards} of' in t)
        enter_academy(p2, 'unused'); bg(p2)
        after = json.loads(p2.js(f"() => localStorage.getItem('{AKEY}')"))
        check('B: the ordinary Academy entry continues the restored progress (no second welcome, same cards)', after['ac'] == fa['academy']['ac'] and p2.js("() => window.__LR.S.map") == 'academy')
        seen2 = find_liar(p2); bg(p2)
        again = json.loads(p2.js(f"() => localStorage.getItem('{AKEY}')"))
        check('B: finding the Liar again gives no second card', 'ac.liar.again' in seen2 and again['ac']['cardOrder'] == fa['academy']['ac']['cardOrder'] and again['ac']['cards'] == fa['academy']['ac']['cards'])
        # ---------------- C. everything at once ----------------
        p1.click('#menuBtn'); p1.page.wait_for_timeout(200); p1.click('#toTitle'); p1.page.wait_for_timeout(400)
        p1.click('#newBtn'); p1.page.fill('#nameIn', 'Both'); p1.click('#nameGo'); p1.click('#introSkip'); p1.page.wait_for_timeout(600)
        p1.plan = {'intro.3': 'a'}; p1.dialog(); p1.page.wait_for_timeout(300)
        for n in (2, 3):
            p1.js("(n) => window.__LR.begin(n)", n); p1.page.wait_for_timeout(700); p1.plan = {}; p1.dialog(); p1.settle()
        p1.js("() => { const S = window.__LR.S; S.done = true; S.ending = 'open'; S.flags.finding = 'open'; }"); bg(p1)
        p1.click('#menuBtn'); p1.page.wait_for_timeout(200); p1.click('#toTitle'); p1.page.wait_for_timeout(400)
        p1.click('#replayBtn'); p1.page.wait_for_timeout(200); p1.click('#modalBody .opts .choice[data-n="3"]'); p1.page.wait_for_timeout(300)
        for _ in range(8):
            if p1.js('() => window.__LR.screen') != 'intro': break
            p1.click('#introNext'); p1.page.wait_for_timeout(80)
        p1.page.wait_for_timeout(600); p1.plan = {}; p1.dialog(); p1.settle(); bg(p1)
        allc = everything(p1)
        check('C: this profile now has a campaign, its backup copy, a replay, mission starts, settings and the Academy', all(allc.get(k) for k in SLOTS.values()))
        data_c, _ = download(p1, tmp / 'combined.json'); fc = json.loads(data_c)
        check('C: the file holds all six parts (format 2)', fc['format'] == 2 and all(fc[p] is not None for p in SLOTS))
        p3 = fresh(pw, 'ABK3'); runs.append(p3)
        pv = choose(p3, tmp / 'combined.json'); confirm_restore(p3)
        check('C: in a fresh profile, every slot is exactly the file\'s, checked straight after the restore', bool(pv) and matches_file(p3, fc))
        check('C: the title then offers Continue, Replay and the restored Academy', p3.js("() => !document.querySelector('#continueBtn').hidden && !document.querySelector('#replayBtn').hidden && /Return to the Academy/.test(document.querySelector('#academyBtn').textContent)"))
        # ---------------- D. a real format 1 file (from v0.7.3) ----------------
        f1 = json.loads(F1.read_text(encoding='utf-8'))
        check('D: the fixture is a genuine format 1 file (no academy field)', f1['format'] == 1 and 'academy' not in f1)
        ac_bytes = p3.js(f"() => localStorage.getItem('{AKEY}')")
        pv = choose(p3, F1)
        check('D: the preview says the file is older and the Academy here is kept as it is', bool(pv) and 'older version' in pv and 'kept as it is' in pv)
        confirm_restore(p3)
        check('D: format 1 into a profile with Academy progress: the Academy bytes are identical, the campaign is the file\'s', p3.js(f"() => localStorage.getItem('{AKEY}')") == ac_bytes and matches_file(p3, f1))
        p4 = fresh(pw, 'ABK4'); runs.append(p4)
        pv = choose(p4, F1)
        check('D: in a fresh profile the preview says the older file has no Academy and none is here', bool(pv) and 'not in this older backup' in pv)
        confirm_restore(p4)
        check('D: format 1 into a fresh profile: campaign restored, still no Academy', matches_file(p4, f1) and p4.js(f"() => localStorage.getItem('{AKEY}') === null"))
        p4.click('#continueBtn'); p4.page.wait_for_timeout(900); p4.plan = {}; p4.dialog(); p4.settle()
        check('D: the old campaign continues where its file was made', p4.js("() => window.__LR.screen === 'world' && !!window.__LR.S.flags.formatOneProbe"))
        # ---------------- E. refused before any change (from inside the Academy, so live progress is compared too) ----------------
        enter_academy(p3, 'unused'); bg(p3)
        base = everything(p3); live_e = live(p3)
        def bad_file(name, text):
            path = tmp / name; path.write_text(text, encoding='utf-8'); return path
        def variant(change): x = json.loads(data_c); change(x); return json.dumps(x)
        def drop_academy(x): del x['academy']
        def unknown_card(x): x['academy']['ac']['cards']['dragon'] = 1; x['academy']['ac']['cardOrder'].append('dragon')
        def contradict(x): x['academy']['ac']['cardOrder'] = x['academy']['ac']['cardOrder'][1:]
        def bad_bench(x): x['academy']['ac']['benches']['theatre'] = 9
        def bad_coord(x): x['academy']['x'] = -40
        cases = [('not JSON', '{this is not json'), ('another app', variant(lambda x: x.update(app='something-else'))), ('format 3', variant(lambda x: x.update(format=3))),
                 ('format 2 without academy', variant(drop_academy)), ('unknown card id', variant(unknown_card)), ('card order contradicts the cards', variant(contradict)),
                 ('theatre past its scenes', variant(bad_bench)), ('coordinate off the map', variant(bad_coord))]
        for label, text in cases:
            pv = choose(p3, bad_file('bad.json', text)); msg = wait_said(p3, 'not a valid Lantern of Reason backup')
            check(f'E: {label}: refused with a message, no preview, nothing changed', pv is None and 'not a valid Lantern of Reason backup' in msg and everything(p3) == base and live(p3) == live_e)
            p3.click('#modalClose'); p3.page.wait_for_timeout(150)
        big = tmp / 'big.json'; big.write_bytes(b' ' * 16000001)
        pv = choose(p3, big); msg = wait_said(p3, 'too large')
        check('E: a file over 16,000,000 bytes is refused unread, nothing changed', pv is None and 'too large' in msg and everything(p3) == base)
        p3.click('#modalClose'); p3.page.wait_for_timeout(150)
        open_settings(p3); p3.page.set_input_files('#backupFile', []); p3.page.wait_for_timeout(400)
        check('E: cancelling the file choice changes nothing', p3.page.locator('#restoreBackupGo').count() == 0 and everything(p3) == base and live(p3) == live_e)
        p3.click('#modalClose'); p3.page.wait_for_timeout(150)
        pv = choose(p3, tmp / 'academy-only.json'); p3.click('#modalClose'); p3.page.wait_for_timeout(300)
        check('E: closing the preview changes nothing', bool(pv) and everything(p3) == base and live(p3) == live_e and p3.js("() => window.__LR.screen") == 'world')
        pv = choose(p3, tmp / 'academy-only.json')
        check('E: a backup without a campaign says in the preview what it removes', bool(pv) and 'removed from this device' in pv)
        DECLINE = True; n0 = len(DIALOGS); confirm_restore(p3); DECLINE = False
        check('E: declining the native confirmation changes nothing (it named what would be removed)', len(DIALOGS) == n0 + 1 and 'This removes' in DIALOGS[-1] and everything(p3) == base and live(p3) == live_e)
        p3.click('#modalClose'); p3.page.wait_for_timeout(150)
        # ---------------- F. faults, interruptions and recovery ----------------
        p3.click('#menuBtn'); p3.page.wait_for_timeout(200); p3.click('#toTitle'); p3.page.wait_for_timeout(400)
        base = everything(p3)
        INJECT = """(mode) => {   // replaces Storage's own setItem while a restore is under way; PUT BACK by the finally below
          const o = window.__origStore = window.__origStore || { set: Storage.prototype.setItem, del: Storage.prototype.removeItem }; let n = 0;
          // v0.8.8: a restore skips slots that already hold their new bytes, so removals count too: the first change goes through, then storage refuses
          const refuse = (st, k) => k !== 'lantern.restore.recovery.v1' && Storage.prototype.getItem.call(st, 'lantern.restore.recovery.v1') !== null
            && (mode === 'academy' ? k === 'lantern.academy.v1' : ++n >= 2);
          Storage.prototype.setItem = function (k, v) { if (refuse(this, k)) throw new DOMException('refused', 'QuotaExceededError'); return o.set.call(this, k, v); };
          if (mode !== 'academy') Storage.prototype.removeItem = function (k) { if (refuse(this, k)) throw new DOMException('refused', 'QuotaExceededError'); return o.del.call(this, k); };
        }"""
        PUT_BACK = "() => { const o = window.__origStore; if (o) { Storage.prototype.setItem = o.set; Storage.prototype.removeItem = o.del; } return !o || (Storage.prototype.setItem === o.set && Storage.prototype.removeItem === o.del); }"
        try:
            pv = choose(p3, tmp / 'academy-only.json')
            p3.js(INJECT, 'academy'); confirm_restore(p3); msg = wait_said(p3, 'Restore could not finish')
        finally:
            put = p3.js(PUT_BACK)
        check('F: the Academy write refused mid-restore: every slot rolled back to its exact bytes, honest message', put and 'Restore could not finish' in msg and everything(p3) == base)
        check('F: after a rolled-back restore the game is not blocked', not p3.js("() => document.querySelector('#academyBtn').disabled"))
        p3.click('#modalClose'); p3.page.wait_for_timeout(200)
        try:
            pv = choose(p3, tmp / 'academy-only.json')
            p3.js(INJECT, 'rollback'); confirm_restore(p3); p3.page.wait_for_timeout(300)
            blocked = p3.js("() => document.querySelector('#academyBtn').disabled && document.querySelector('#newBtn').disabled")
        finally:
            put = p3.js(PUT_BACK)
        mid = everything(p3)
        check('F: the rollback refused too: back on the title, the record is kept, the Academy and new games are blocked, and the player is told', put and blocked and mid.get(RESTORE) is not None and p3.js("() => window.__LR.screen") == 'title' and 'needs recovery' in wait_said(p3, 'needs recovery'))
        p3.page.reload(); p3.page.wait_for_timeout(700)
        check('F: with storage working again, the next load recovers every slot exactly', everything(p3) == base and not p3.js("() => document.querySelector('#academyBtn').disabled"))
        rows6 = [[k, base.get(k)] for k in SLOTS.values()]
        p3.js("(rows) => { localStorage.setItem('lantern.restore.recovery.v1', JSON.stringify(rows)); localStorage.setItem('lantern.save.v1', 'partial'); localStorage.setItem('lantern.academy.v1', 'partial'); }", rows6)
        p3.page.reload(); p3.page.wait_for_timeout(700)
        check('F: an interrupted restore with the new 6-slot record recovers on reload, Academy included', everything(p3) == base)
        rows5 = rows6[:5]
        p3.js("(rows) => { localStorage.setItem('lantern.restore.recovery.v1', JSON.stringify(rows)); localStorage.setItem('lantern.save.v1', 'partial'); }", rows5)
        p3.page.reload(); p3.page.wait_for_timeout(700)
        check('F: an old 5-slot record (v0.6.x-v0.7.3) still recovers, leaving the Academy alone', everything(p3) == base)
        bad_rows = [rows6[1], rows6[0]] + rows6[2:]
        p3.js("(rows) => localStorage.setItem('lantern.restore.recovery.v1', JSON.stringify(rows))", bad_rows); held = everything(p3)
        p3.page.reload(); p3.page.wait_for_timeout(700)
        check('F: a malformed (unordered) record is refused: kept, nothing written, the Academy and new games are blocked', everything(p3) == held and p3.js("() => document.querySelector('#academyBtn').disabled && document.querySelector('#newBtn').disabled"))
        p3.js("() => localStorage.removeItem('lantern.restore.recovery.v1')"); p3.page.reload(); p3.page.wait_for_timeout(600)
        check('F: the playtest answers were never touched', everything(p3).get('lantern.playtest.v1') == base.get('lantern.playtest.v1'))
    except SystemExit:
        pass
    except Exception as e:
        import traceback; traceback.print_exc(limit=3); checks.append(('the test ran to the end without getting stuck: ' + str(e).split(chr(10))[0][:200], False))
    finally:
        for r in runs: finish_run(r)
    ok = all(v for _, v in checks)
    print(f'\n== ACADEMY BACKUP: {"PASS" if ok else "FAIL"}')
    for label, v in checks: print(('  ok   ' if v else '  FAIL ') + label)
    sys.exit(0 if ok else 1)
