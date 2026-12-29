"""The Seating Bench (v0.8.4): the Deduction Hall's puzzles on a real bench, in a real browser (Chromium).
Checks that the bench seats exactly whom the grid seats, that a clue's lamp lights only once the clue is in use, that lamps are
live while Imani shows and in the guided step but appear only at Check when practising and on your own, that a broken clue is
announced, that the canvas never widens the panel (a v0.8.4 freeze), and that the bench is still finished the old way.
Usage: python3 tests/hall.py [13|SE|desktop]"""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

MODE = sys.argv[1] if len(sys.argv) > 1 else '13'
DEVICE = {'13': 'iPhone 13', 'SE': 'iPhone SE', 'desktop': None}[MODE]
HALL = "() => window.__LR.hall()"
WIDE = "() => { const c = document.querySelector('#dhCv'), m = document.querySelector('#modal .mpanel') || document.querySelector('#modalBody'); return !!c && c.getBoundingClientRect().width <= m.getBoundingClientRect().width + 1 && c.width <= 2400 && document.documentElement.scrollWidth <= innerWidth + 1; }"
def click(r, sel): r.js("(s) => document.querySelector(s).click()", sel); r.page.wait_for_timeout(250)   # JS clicks: input timing on this PC is unreliable
def cell(r, p, s): click(r, f'#modalBody .acc[data-p="{p}"][data-s="{s}"]')
def lamps(h): return [h['lamps'].get(str(j)) for j in range(len(h['lamps']))]

with sync_playwright() as pw:
    r = Run('HALL-' + MODE, pw=pw, device=DEVICE)
    checks = []
    try:
        r.click('#academyBtn', timeout=20000); r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.page.wait_for_timeout(200)
        for _ in range(4):
            if r.js("() => window.__LR.screen") != 'intro': break
            r.click('#introNext'); r.page.wait_for_timeout(100)
        r.page.wait_for_timeout(700); r.dialog(); r.settle()
        r.js("() => window.__LR.walkTo('dedoor')")
        for n in range(900):
            if r.js("() => !!document.querySelector('#modalBody .acbench')"): break
            if n % 100 == 99: r.js("() => window.__LR.walkTo('dedoor')")
            if r.dstate()['open']: r.dialog()
            r.page.wait_for_timeout(100)
        click(r, '#modalBody .acbench[data-b="0"]'); r.page.wait_for_timeout(500); h = r.js(HALL)
        checks.append(('the demonstration opens on the bench: clue 1 seats only Cai, and only clue 1 has a lamp', h and h['live'] and h['seated'] == {'Ana': 0, 'Ben': 0, 'Cai': 3, 'Dee': 0, 'Eli': 0} and lamps(h)[0] == 'holds' and all(x is None for x in lamps(h)[1:])))
        checks.append(('the canvas never widens the panel', r.js(WIDE)))
        for _ in range(4): click(r, '#wsNext')
        h = r.js(HALL)
        checks.append(('after the last clue everyone sits where the clues proved, and every clue holds', h['seated'] == {'Ana': 5, 'Ben': 4, 'Cai': 3, 'Dee': 2, 'Eli': 1} and lamps(h) == ['holds'] * 5))
        click(r, '#wsNext'); h = r.js(HALL)
        checks.append(('GUIDE: lamps are live for the clues in use (1 to 3); Nia and Kit, proved by clues 1 and 2, already sit in seats 1 and 2', h['live'] and h['upto'] == 3 and h['seated']['Nia'] == 1 and h['seated']['Kit'] == 2 and lamps(h)[3] is None))
        cell(r, 'Lou', 5); cell(r, 'Lou', 5); h = r.js(HALL); said = ' '.join(r.js("() => window.__LR.sr()")[-2:])
        checks.append(('seating Lou at the end breaks "Lou does not sit at either end": the lamp says so in words and it is announced',
                       h['seated']['Lou'] == 5 and lamps(h)[2] == 'broken' and 'broken' in r.js("() => document.querySelectorAll('#modalBody .aclamp')[2].textContent") and 'Lou does not sit at either end' in said))
        cell(r, 'Lou', 5); h = r.js(HALL)
        checks.append(('clearing the seat sends Lou back in front and the lamp to "can’t tell yet"', h['seated']['Lou'] == 0 and lamps(h)[2] == 'open'))
        cell(r, 'Lou', 5)   # now cross it out: clue 3 rules out seat 5 for Lou
        click(r, '#wsCheck'); m = r.js("() => document.querySelector('#wsMsg').textContent")
        checks.append(('the guided step is still graded the old way', 'Exactly right' in m))
        click(r, '#wsNext'); h = r.js(HALL)
        checks.append(('PRACTICE: no lamps while working', not h['live'] and not h['reveal'] and all(x is None for x in lamps(h))))
        cell(r, 'Max', 3); cell(r, 'Max', 3); h = r.js(HALL)
        checks.append(('seating someone still moves them onto the bench, without lighting any lamp', h['seated']['Max'] == 3 and all(x is None for x in lamps(h))))
        click(r, '#wsCheck'); h = r.js(HALL)
        checks.append(('pressing Check lights the lamps', h['reveal'] and any(x for x in lamps(h))))
        checks.append(('no page errors', not r.errors))
        if r.errors: print('\n'.join(r.errors[:5]))
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
