"""Strawman Theatre on the smallest phones (v0.8.12): while pieces are left, at least 60 px stay free under the pinned
sentence, so the next piece can always be seen and tapped. Rebuilds scenes 1 to 3 piece by piece at 320x568, with a wrong
piece first (which adds the "I never said that!" aside), in normal text and with the wider letters Windows uses.
It also plays quickly on purpose: up to 0.8.11 a demonstration that was still waiting took the Next button away from a player who
had already moved on, and the theatre could only be closed. LR_PACE=1300 plays slowly enough to miss that.
Usage: python3 tests/theatre_room.py   (LR_BUILD=<file> tests another build)"""
import os, sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *
ROOM = """() => { const w = document.querySelector('#thWork'), f = document.querySelector('#thFrame'); if (!w || !f) return null;
  const free = w.getBoundingClientRect().bottom - f.getBoundingClientRect().bottom, st = document.querySelector('.thstage').getBoundingClientRect();
  return { free: Math.round(free), left: document.querySelectorAll('#thTray .thcard').length, stage: Math.round(st.height) }; }"""
WIDE = "#modal.theatre { letter-spacing: .035em; } #modal.theatre .thtask { font-size: 18px !important; }"
PACE = int(os.environ.get('LR_PACE', 300)); bad = 0
with sync_playwright() as pw:
    for name, css in (('normal letters', ''), ('wider letters', WIDE)):
        r = Run('ROOM ' + name, pw=pw, device='iPhone SE')
        r.click('#academyBtn'); r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(900); r.dialog(); r.settle()
        if css: r.page.add_style_tag(content=css)
        th = lambda: r.js("() => window.__LR.theatre()")
        def wait(fn, n=150):
            for _ in range(n):
                if fn(): return
                r.page.wait_for_timeout(100)
            raise RuntimeError('waited too long at ' + str(th()))
        tap = lambda s: r.page.locator(s).first.evaluate('(e) => e.click()')
        def shown():
            wait(lambda: r.page.locator('#thNext').count() > 0); tap('#thNext'); r.page.wait_for_timeout(250)
        r.js("() => window.__LR.walkTo('theatredoor')"); wait(lambda: th().get('phase') is not None)
        for scene in range(3):
            wait(lambda: th().get('n') == scene)
            for _ in range(40):   # to the rebuild step, by whatever the scene asks for
                ph = th()['phase']
                if ph == 'rebuild' and r.page.locator('#thTray .thcard').count(): break
                if ph == 'spot' and not r.page.locator('#thNext').count():
                    r.js("() => { const w = window.__LR.theatre(), s = ACADEMY.THEATRE.scenes[w.n]; s.straw.forEach((t, i) => { const b = document.querySelector(`#thB button.thtok[data-i=\"${i}\"]`); if (t.bad && b && !b.classList.contains('struck')) b.click(); }); }")
                if r.page.locator('#thNext').count(): tap('#thNext')
                r.page.wait_for_timeout(PACE)
            if scene == 0: wait(lambda: th()['filled'] == 1); r.page.wait_for_timeout(1000)
            pieces = r.js("() => { const w = window.__LR.theatre(); return ACADEMY.THEATRE.scenes[w.n].rebuild.pieces.map((p) => p.ok); }")
            decoy = next((i for i, ok in enumerate(pieces) if ok is None), None); slot = th()['filled']
            if decoy is not None: tap(f'#thTray .thcard[data-i="{decoy}"]'); tap(f'#thFrame .thslot[data-s="{slot}"]')
            seen = []
            for s in range(slot, max(p for p in pieces if p is not None) + 1):
                m = r.js(ROOM); seen.append(m['free'])
                if m['left'] and (m['free'] < 60 or m['stage'] < 100): bad += 1
                tap(f'#thTray .thcard[data-i="{pieces.index(s)}"]'); tap(f'#thFrame .thslot[data-s="{s}"]'); r.page.wait_for_timeout(150)
            print(('ok   ' if min(seen) >= 60 else 'FAIL ') + f'{name}, scene {scene + 1}: free under the sentence before each piece: {seen}')
            for _ in range(60):   # on to the next scene
                if th().get('n') != scene or th()['phase'] == 'sort' and not r.page.locator('#thTray .thcard').count() and not r.page.locator('#thNext').count(): break
                if PACE > 300: r.page.wait_for_timeout(PACE)
                if th()['phase'] == 'sort': r.js("() => { const w = window.__LR.theatre(), s = ACADEMY.THEATRE.scenes[w.n]; s.sort.forEach((l, i) => { const c = document.querySelector(`#thTray .thcard[data-i=\"${i}\"]`); if (c) { c.click(); document.querySelector('.thbin.' + (l.straw ? 'straw' : 'honest')).click(); } }); }")
                if r.page.locator('#thNext').count(): tap('#thNext')
                r.page.wait_for_timeout(300)

print('THEATRE ROOM: ' + ('FAIL' if bad else 'PASS')); sys.exit(1 if bad else 0)
