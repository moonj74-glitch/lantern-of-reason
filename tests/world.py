"""v0.8.6 music and a livelier world, in a real browser (Chromium). Usage: py tests/world.py [13|desktop]

Music: a Music slider in Settings (default 0.5), separate from Sound; nothing plays before a tap; notes are scheduled
once the player has tapped; the mood follows the place (the Academy, a mission's town, a hearing); Music at 0 silences it
and stops new notes; the setting is saved and goes into backups. Birds: pigeons on the Academy's open ground take off when
the player comes close and come back later; none are drawn with reduced motion. No sound is heard (headless)."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

MODE = (sys.argv[1] if len(sys.argv) > 1 else '13')
DEV = {'13': 'iPhone 13', 'desktop': None}[MODE]
checks = []
with sync_playwright() as pw:
    r = Run('WORLD-' + MODE, pw=pw, device=DEV)
    try:
        m0 = r.js("() => window.__LR.music()")
        checks.append(('before any tap nothing plays (no notes scheduled)', m0['notes'] == 0 and m0['ctx'] in (None, 'suspended')))
        r.click('#settingsBtn'); r.page.wait_for_timeout(200)
        sl = r.js("() => { const s = document.querySelector('#setMusic'); return s && [s.value, s.closest('label').textContent]; }")
        checks.append(('Settings has its own Music slider, at 0.5 by default, beside Sound', bool(sl) and sl[0] == '0.5' and 'Music' in sl[1] and r.js("() => !!document.querySelector('#setSound')")))
        r.click('#modalClose'); r.page.wait_for_timeout(150)
        # the Academy
        r.click('#academyBtn'); r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.page.wait_for_timeout(200)
        for _ in range(4):
            if r.js("() => window.__LR.screen") != 'intro': break
            r.click('#introNext'); r.page.wait_for_timeout(100)
        r.page.wait_for_timeout(700); r.dialog(); r.settle()
        r.page.wait_for_timeout(2500)
        m1 = r.js("() => window.__LR.music()")
        checks.append(('after a tap, music plays in the Academy mood', m1['ctx'] == 'running' and m1['notes'] > 0 and m1['mood'] == 'academy' and m1['gain'] is not None and m1['gain'] > 0))
        # Music at 0: silent, and no new notes
        r.click('#menuBtn'); r.page.wait_for_timeout(200)
        r.js("() => { const s = document.querySelector('#setMusic'); s.value = '0'; s.dispatchEvent(new Event('input')); }")
        r.click('#modalClose'); r.page.wait_for_timeout(1500)
        n1 = r.js("() => window.__LR.music().notes"); r.page.wait_for_timeout(1500); m2 = r.js("() => window.__LR.music()")
        checks.append(('Music at 0 fades it out and stops new notes', m2['notes'] == n1 and m2['gain'] < 0.005 and m2['level'] == 0))
        saved = r.js("() => JSON.parse(localStorage.getItem('lantern.settings.v1')).music")
        checks.append(('the Music setting is saved', saved == 0))
        bk = r.js("() => window.__LR.backup().music")
        checks.append(('a backup made now carries the Music setting', bk == 0))
        r.click('#menuBtn'); r.page.wait_for_timeout(200)
        r.js("() => { const s = document.querySelector('#setMusic'); s.value = '0.6'; s.dispatchEvent(new Event('input')); }")
        r.click('#modalClose'); r.page.wait_for_timeout(2000)
        m3 = r.js("() => window.__LR.music()")
        checks.append(('turning it back up plays again', m3['notes'] > m2['notes'] and m3['gain'] > 0.01))
        # pigeons on the Academy's open ground
        birds = r.js("() => window.__LR.birds()")
        r.shot('academy-pigeons')
        checks.append(('pigeons wait on the Academy’s open ground', 3 <= len(birds) <= 10 and not any(x['fly'] for x in birds)))
        far = r.js("() => { const p = window.__LR.pos(), b = window.__LR.birds(); let k = 0, d = 0; b.forEach((x, j) => { const dd = Math.hypot(x.x - p[0] * 32, x.y - p[1] * 32); if (dd > d) { d = dd; k = j; } }); return k; }")
        tgt = birds[far]
        r.js("(b) => window.__LR.walkToXY(b.x, b.y)", tgt)
        flew = False
        for _ in range(150):
            if r.js("(k) => (window.__LR.birds()[k] || {}).fly", far): flew = True; break
            r.page.wait_for_timeout(100)
        checks.append(('a pigeon takes off when you walk up to it', flew))
        checks.append(('no page errors', not r.errors))
    finally:
        r.close()
    # reduced motion: no pigeons drawn
    r = Run('WORLD-' + MODE + '-reduced', pw=pw, device=DEV)
    try:
        r.page.evaluate("() => { const s = JSON.parse(localStorage.getItem('lantern.settings.v1')); s.reduced = true; localStorage.setItem('lantern.settings.v1', JSON.stringify(s)); }")
        r.load()
        r.click('#academyBtn'); r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.page.wait_for_timeout(200)
        for _ in range(4):
            if r.js("() => window.__LR.screen") != 'intro': break
            r.click('#introNext'); r.page.wait_for_timeout(100)
        r.page.wait_for_timeout(700); r.dialog(); r.settle(); r.page.wait_for_timeout(800)
        checks.append(('with reduced motion no pigeons are drawn', r.js("() => window.__LR.birds()") == []))
    finally:
        r.close()
fails = [c for c in checks if not c[1]]
for name, ok in checks: print(('  ok   ' if ok else '  FAIL ') + name)
print('== WORLD-' + MODE + ': ' + ('PASS' if not fails else 'FAIL'))
sys.exit(1 if fails else 0)
