"""Two tabs on one profile (v0.8.2): a synthetic campaign ('Tester') is continued in a second tab, progress is made there, then
the first, stale tab saves. The stale tab must write nothing (main save and backup byte for byte), say why and how to continue,
refuse an explicit save too, and continue the newest game once reloaded; the current tab keeps saving normally.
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
    checks = []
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
        # tab A, still holding the older game, saves (as when it is hidden or closed): from v0.8.2 it must write nothing
        raw = lambda p, k: p.evaluate("(k) => localStorage.getItem(k)", k)
        before = (raw(r.page, GKEY), raw(r.page, BKEY))
        hide(r.page)
        s2, bk = stored(r.page, GKEY), stored(r.page, BKEY)
        checks.append(('storage is still readable, valid saves after both tabs saved', s2 not in (None, 'CORRUPT') and bk not in (None, 'CORRUPT') and s2[3] == 1 and bk[3] == 1))
        checks.append(('the stale tab changed neither the main save nor its backup copy (byte for byte)', (raw(r.page, GKEY), raw(r.page, BKEY)) == before and s2[:3] == p1))
        said = ' | '.join(r.js("() => window.__LR.sr()"))   # every message shown is also announced
        checks.append(('the stale tab says why it stopped saving, and how to continue the newer game', 'saved in another tab or window' in said and 'Reload' in said))
        checks.append(('an explicit save in the stale tab is refused too, and Settings says why', r.js("() => window.__LR.saveNow ? window.__LR.saveNow() : null") is False and 'another tab' in str(r.js("() => window.__LR.saveStatus ? window.__LR.saveStatus() : ''"))))
        checks.append(('still nothing changed after the explicit attempt', (raw(r.page, GKEY), raw(r.page, BKEY)) == before))
        # the current tab can still save, and its previous save becomes the backup as usual
        prev = raw(b, GKEY)
        b.evaluate("(a) => window.__LR.walkTile(a[0], a[1])", list(p0[:2])); b.wait_for_timeout(100)
        for _ in range(100):
            if not b.evaluate("() => window.__LR.walking()"): break
            b.wait_for_timeout(100)
        hide(b); p2 = b.evaluate(POS)
        checks.append(('the current tab still saves; its previous save becomes the backup copy', stored(b, GKEY)[:3] == p2 and p2 != p1 and raw(b, BKEY) == prev))
        # a reloaded tab continues whatever is stored, without errors
        b.goto(URL); b.wait_for_timeout(400); s3 = stored(b, GKEY)
        b.locator('#continueBtn').click(); b.wait_for_timeout(900)
        checks.append(('a reloaded tab continues the newest game without errors', s3 not in (None, 'CORRUPT') and s3[:3] == p2 and b.evaluate(POS) == p2 and not berr))
        # the stale tab, reloaded, continues the newest game and can save again
        r.load(); r.page.locator('#continueBtn').click(); r.page.wait_for_timeout(900)
        checks.append(('the stale tab, once reloaded, continues the newest game and saves normally', r.js(POS) == p2 and r.js("() => window.__LR.saveNow ? window.__LR.saveNow() : null") is True))
        # v0.8.13: a window nobody plays in is hidden, then closed: it must write nothing, and the window in use goes on saving
        r.page.wait_for_timeout(2500); idle = r.ctx.new_page(); idle.goto(URL); idle.wait_for_timeout(400); idle.locator('#continueBtn').click(); idle.wait_for_timeout(6000)
        at = raw(r.page, GKEY); hide(idle); same = raw(r.page, GKEY) == at; idle.close(run_before_unload=True); r.page.wait_for_timeout(500)
        checks.append(('an unused window, hidden and then closed, writes nothing', same and raw(r.page, GKEY) == at))
        q0 = r.js(POS)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if r.js("(a) => window.__LR.walkTile(a[0], a[1])", [q0[0] + dx, q0[1] + dy]): break
        for _ in range(100):   # until the walk is over (a busy computer needs more than a fixed pause)
            r.page.wait_for_timeout(100)
            if r.js(POS) != q0 and not r.js("() => window.__LR.walking()"): break
        r.page.wait_for_timeout(300); hide(r.page)
        checks.append(('the window in use then still saves', r.js(POS) != q0 and stored(r.page, GKEY)[:3] == r.js(POS)))
        checks.append(('no page errors', not r.errors and not berr))
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
