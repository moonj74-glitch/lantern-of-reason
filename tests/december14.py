"""v0.8.11: the repairs made on the public copy on December 14 (its 0.8.8 to 0.8.10), now in the source. Synthetic player, real browser.
LR_BUILD points it at another build, to see it fail there. Usage: python3 tests/december14.py"""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *
ACTIVE = "() => { const a = document.activeElement; return !!a && document.querySelector('#modal').contains(a); }"
checks = []
def check(name, fn):
    try: ok = bool(fn())
    except Exception as e: ok = False; name += ' (' + str(e).split('\n')[0][:120] + ')'
    checks.append((name, ok))
with sync_playwright() as pw:
    r = Run('DEC14', pw=pw, device=None); p = r.page; p.set_default_timeout(4000)
    r.click('#newBtn')
    check('the name box has a real label', lambda: p.locator('label[for="nameIn"]').count() == 1)
    p.fill('#nameIn', "Mo'Ari"); r.click('#nameGo'); r.click('#introSkip'); p.wait_for_timeout(600); r.plan = {'intro.3': 'a'}; r.dialog(); r.settle()
    check('pinch zoom is allowed', lambda: 'user-scalable=no' not in p.get_attribute('meta[name=viewport]', 'content'))
    check('a page rule refuses outside connections', lambda: "connect-src 'none'" in p.get_attribute('meta[http-equiv="Content-Security-Policy"]', 'content', timeout=1000))
    p.focus('#menuBtn'); p.keyboard.press('Enter'); p.wait_for_timeout(200)
    check('opening Settings from the keyboard moves focus into it', lambda: r.js(ACTIVE))
    def wraps():
        for _ in range(40):
            p.keyboard.press('Tab')
            if not r.js(ACTIVE): return False
        p.keyboard.press('Shift+Tab'); return r.js(ACTIVE)
    check('Tab stays inside the open panel', wraps)
    check('the world behind it is hidden from screen readers', lambda: r.js("() => !!document.querySelector('#hud').closest('[aria-hidden=true]')"))
    p.keyboard.press('Escape'); p.wait_for_timeout(200)
    check('closing it gives focus back to the button', lambda: r.js("() => !document.querySelector('#modal').classList.contains('open') && document.activeElement.id === 'menuBtn'"))
    check('and the world is readable again', lambda: r.js("() => !document.querySelector('#hud').closest('[aria-hidden=true]')"))
    def here():
        p.focus('#hereBtn'); p.keyboard.press('Enter'); p.wait_for_timeout(200)
        n = p.locator('#modalBody [data-here]').count(); at = r.js('() => window.__LR.pos()')
        p.locator('#modalBody [data-here]').nth(n - 1).click(); p.wait_for_timeout(2500)
        return n >= 2 and (r.js('() => window.__LR.pos()') != at or r.js("() => document.querySelector('#dlg').classList.contains('open')"))
    check('"Who and what is here" lists the place and walks to a choice', here)
    check('small buttons are at least 44 points high', lambda: r.js("() => ['menuBtn','journalBtn'].every((i) => document.getElementById(i).getBoundingClientRect().height >= 44)"))
    check('a name with an apostrophe shows as typed', lambda: r.js("() => window.__LR.S.name") == "Mo'Ari")
    check('no page errors', lambda: not r.errors)
    if r.errors: print(r.errors[:3])
    r.browser.close()
print('== DECEMBER 14: ' + ('PASS' if all(c[1] for c in checks) else 'FAIL'))
for n, ok in checks: print('  ' + ('ok  ' if ok else 'FAIL'), n)
sys.exit(0 if all(c[1] for c in checks) else 1)
