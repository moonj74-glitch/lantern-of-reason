"""Two tabs on one profile (v0.8.2 QA): a synthetic campaign ('Tester') is continued in a second tab, progress is made there,
then the first, stale tab saves. The project's rules don't define two-tab behaviour, so this checks only what they do define
(storage stays valid and loadable, a reloaded tab continues, no page errors) and records what happens to the newer progress.
Usage: python3 tests/twotab.py [13|desktop]"""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

MODE = sys.argv[1] if len(sys.argv) > 1 else '13'
GKEY, BKEY = 'lantern.save.v1', 'lantern.save.backup.v1'
POS = "() => window.__LR.pos()"
def stored(p, k):
    raw = p.evaluate("(k) => localStorage.getItem(k)", k)
    try: s = json.loads(raw) if raw else None
    except ValueError: return 'CORRUPT'
    return s and [int(s['x'] // 32), int((s['y'] - 4) // 32), s.get('map'), s.get('v')]
def hide(p): p.evaluate("() => window.dispatchEvent(new Event('pagehide'))"); p.wait_for_timeout(300)   # the game's own save trigger

with sync_playwright() as pw:
    r = Run('TWOTAB-' + MODE, pw=pw, device='iPhone 13' if MODE == '13' else None)
    checks, notes = [], []
    try:
        # tab A: a new synthetic game, saved
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog(); r.settle(); hide(r.page)
        p0 = r.js(POS); s0 = stored(r.page, GKEY)
        checks.append(('tab A saved the synthetic game where its player stands', s0 is not None and s0[:3] == p0))
        # tab B: same profile, Continue, then move somewhere else and save
        b = r.ctx.new_page(); berr = []
        b.on('pageerror', lambda e: berr.append(str(e))); b.on('console', lambda m: berr.append(m.text) if m.type == 'error' else None)
        b.goto(URL); b.wait_for_timeout(400)
        b.locator('#continueBtn').click(); b.wait_for_timeout(900)
        checks.append(('tab B continues the same game', b.evaluate(POS) == p0 and b.evaluate("() => window.__LR.S.name") == 'Tester'))
        moved = False
        for dx, dy in ((3, 0), (-3, 0), (0, 3), (0, -3), (2, 2), (-2, 2)):
            if b.evaluate("(a) => window.__LR.walkTile(a[0], a[1])", [p0[0] + dx, p0[1] + dy]):
                for _ in range(100):
                    if not b.evaluate("() => window.__LR.walking()"): break
                    b.wait_for_timeout(100)
                moved = b.evaluate(POS) != p0
                if moved: break
        hide(b); p1 = b.evaluate(POS); s1 = stored(b, GKEY)
        checks.append(('tab B made progress (moved) and saved it', moved and s1 is not None and s1[:3] == p1))
        # tab A, still holding the older game, saves (as when it is hidden or closed)
        hide(r.page)
        s2, bk = stored(r.page, GKEY), stored(r.page, BKEY)
        checks.append(('storage is still readable, valid saves after both tabs saved', s2 not in (None, 'CORRUPT') and bk not in (None, 'CORRUPT') and s2[3] == 1 and bk[3] == 1))
        kept = 'tab B\'s newer save' if s2[:3] == p1 else 'tab A\'s older save' if s2[:3] == p0 else 'something else ' + str(s2)
        notes.append(f'after the stale tab saved, the main save holds {kept}; the backup copy holds ' + ('tab B\'s newer save' if bk[:3] == p1 else 'tab A\'s save' if bk[:3] == p0 else str(bk)))
        notes.append('no warning or notice was shown in either tab' if not r.js("() => [...document.querySelectorAll('.toast')].some((t) => /tab|another/i.test(t.textContent))") else 'a notice appeared')
        # a reloaded tab continues whatever is stored, without errors
        # leaving the page (the reload) runs tab B's own pagehide save first, so compare with what is stored after it
        b.goto(URL); b.wait_for_timeout(400); s3 = stored(b, GKEY)
        notes.append('reloading tab B first saved its in-memory game again, so the main save went back to tab B\'s newer save' if s3[:3] == p1 and s2[:3] != p1 else f'reloading tab B left the main save as {s3}')
        b.locator('#continueBtn').click(); b.wait_for_timeout(900)
        checks.append(('a reloaded tab continues the stored game without errors', s3 not in (None, 'CORRUPT') and b.evaluate(POS) == s3[:3] and not berr))
        checks.append(('no page errors', not r.errors and not berr))
        for n in notes: print('OBSERVED', n)
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
