"""Save backups in a real browser (Chromium): download from Settings, clear the browser's storage, restore from the title
screen's Settings, and continue exactly where the backup was made. Also: a replay travels with the backup, a file that
isn't a Lantern backup changes nothing, and Settings opened from the world and from the title has no page errors.
Usage: python3 tests/backup_browser.py"""
import sys, json, pathlib, tempfile; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

KEYS = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.settings.v1', 'lantern.academy.v1']
def bg(r): r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(600)
def new_game(r):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog(); r.page.wait_for_timeout(300)
SLOT = {'lantern.save.v1': 'campaign', 'lantern.save.backup.v1': 'previous', 'lantern.replay.v1': 'replay', 'lantern.starts.v1': 'starts', 'lantern.settings.v1': 'settings', 'lantern.academy.v1': 'academy'}
def same_as_file(after, bundle): return all(after[k] == bundle[SLOT[k]] for k in KEYS)
def stored(r): return r.js("(ks) => Object.fromEntries(ks.map((k) => [k, JSON.parse(localStorage.getItem(k))]))", KEYS)
def download(r):
    r.click('#menuBtn'); r.page.wait_for_timeout(200)
    with r.page.expect_download() as d: r.click('#downloadBackup')
    data = pathlib.Path(d.value.path()).read_text(encoding='utf-8')
    r.click('#modalClose'); r.page.wait_for_timeout(200)
    return data
def wipe(r):
    """leave the page first (leaving saves the live game), then clear this site's storage on a fresh title page"""
    url = r.page.url; r.page.goto('about:blank'); r.page.goto(url); r.page.wait_for_timeout(500)
    r.js("() => localStorage.clear()"); r.page.reload(); r.page.wait_for_timeout(700)
def restore(r, path):
    r.click('#settingsBtn'); r.page.wait_for_timeout(200)
    r.page.set_input_files('#backupFile', str(path)); r.page.wait_for_timeout(500)
    if r.page.locator('#restoreBackupGo').count():
        r.click('#restoreBackupGo'); r.page.wait_for_timeout(700)
        return True
    return False

with sync_playwright() as pw:
    r = Run('BACKUP', pw=pw)
    r.page.on('dialog', lambda dl: dl.accept())
    tmp = pathlib.Path(tempfile.mkdtemp())
    checks = []
    try:
        # 1. a campaign in Mission 1, with a clue and a note
        new_game(r)
        r.js("() => { window.__LR.S.flags.backupProbe = true; }"); bg(r)
        data = download(r)
        before = stored(r); b = json.loads(data)
        checks.append(('the download is a Lantern backup (format 2) with this campaign and no Academy', b.get('app') == 'lantern-of-reason' and b.get('format') == 2 and b['campaign']['name'] == 'Tester' and b.get('academy', 'missing') is None))
        (tmp / 'save.json').write_text(data, encoding='utf-8')
        r.click('#menuBtn'); r.page.wait_for_timeout(200); r.click('#toTitle'); r.page.wait_for_timeout(500)
        wipe(r)
        checks.append(('after clearing the browser there is nothing to continue', r.js("() => document.querySelector('#continueBtn').hidden")))
        ok = restore(r, tmp / 'save.json')
        after = stored(r)
        checks.append(('restore from the title screen\'s Settings is offered and finishes', ok and r.js('() => window.__LR.screen') == 'title'))
        checks.append(('every stored slot is exactly what the backup file holds', same_as_file(after, b)))
        checks.append(('the backup held the progress at the moment it was made', b['campaign']['flags'].get('backupProbe') is True and before['lantern.starts.v1'] == b['starts']))
        cont = r.js("() => !document.querySelector('#continueBtn').hidden && document.querySelector('#continueBtn').textContent")
        checks.append(('Continue names the restored player', bool(cont) and 'Tester' in cont))
        r.click('#continueBtn'); r.page.wait_for_timeout(900); r.plan = {}; r.dialog(); r.settle()
        checks.append(('continuing lands in the world with the restored progress', r.js('() => window.__LR.screen') == 'world' and r.js('() => !!window.__LR.S.flags.backupProbe')))
        # 2. a file that isn't a Lantern backup changes nothing
        bg(r); before2 = stored(r)
        (tmp / 'bad.json').write_text('{"app":"something-else","format":1}', encoding='utf-8')
        r.click('#menuBtn'); r.page.wait_for_timeout(200)
        r.page.set_input_files('#backupFile', str(tmp / 'bad.json')); r.page.wait_for_timeout(2600)
        checks.append(('a file that is not a Lantern backup is refused with a message', any('not a valid Lantern of Reason backup' in x for x in r.js('() => window.__LR.sr()'))))
        checks.append(('the refused file changed nothing', stored(r) == before2 and r.page.locator('#restoreBackupGo').count() == 0))
        r.click('#modalClose'); r.page.wait_for_timeout(200)
        # 3. a later mission and a replay travel with the backup
        # missions 1 and 2 archived by the game's own hand-off code (complete records), then Mission 3 finished
        for n in (2, 3):
            r.js("(n) => window.__LR.begin(n)", n); r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()
        r.js("() => { const S = window.__LR.S; S.done = true; S.ending = 'open'; S.flags.finding = 'open'; }"); bg(r)
        r.click('#menuBtn'); r.page.wait_for_timeout(200); r.click('#toTitle'); r.page.wait_for_timeout(400)
        r.click('#replayBtn'); r.page.wait_for_timeout(200); r.click('#modalBody .opts .choice[data-n="3"]'); r.page.wait_for_timeout(300)
        for _ in range(8):
            if r.js('() => window.__LR.screen') != 'intro': break
            r.click('#introNext'); r.page.wait_for_timeout(80)
        r.page.wait_for_timeout(600); r.plan = {}; r.dialog(); r.settle(); bg(r)
        before3 = stored(r)
        checks.append(('the replay has its own save before the backup', bool(before3['lantern.replay.v1']) and before3['lantern.replay.v1'].get('replay') == 3))
        data3 = download(r); (tmp / 'replay.json').write_text(data3, encoding='utf-8'); before3 = stored(r)
        r.click('#menuBtn'); r.page.wait_for_timeout(200); r.click('#toTitle'); r.page.wait_for_timeout(400)
        wipe(r); restore(r, tmp / 'replay.json'); after3 = stored(r)
        b3 = json.loads(data3)
        checks.append(('campaign, its backup copy, replay, mission starts, settings and (no) Academy all come back from the file', same_as_file(after3, b3) and b3['replay'] and b3['replay']['replay'] == 3))
        checks.append(('after restoring, the title offers both Continue and Replay', r.js("() => !document.querySelector('#continueBtn').hidden && !document.querySelector('#replayBtn').hidden")))
        checks.append(('no page errors', not r.errors))
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
