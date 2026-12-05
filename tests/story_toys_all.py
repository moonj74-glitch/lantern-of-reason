"""v0.8.8 the story toys after Mission 1, in a real browser (Chromium). Usage: py tests/story_toys_all.py [13|SE|desktop] [mission ...]

Missions 2, 4, 5, 6 and 8 each offer one optional toy at a hearing (3 and 7 have no invalid argument to test) (Mission 1's two are covered by story_toys.py, along its real route).
This jumps to each mission, opens the toy's node directly (a test-only shortcut) and plays both first calls in separate games:
the toy is the first choice and the hidden outcomes stay hidden; Back changes nothing; the call picks the node's own outcome
with exactly its effects (crowd, trust, flags); the reaction plays; the call buttons fit; the Academy's progress is untouched."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

MODE = sys.argv[1] if len(sys.argv) > 1 else '13'
DEV = {'13': 'iPhone 13', 'SE': 'iPhone SE', 'desktop': None}[MODE]
ONLY = set(int(a) for a in sys.argv[2:])
# mission: node, its hidden outcomes, then per first call the outcome it picks, the reaction node, (crowd, trust) change and flags it sets
TOYS = {
    2: ('m2.c.3', ['gapT'], {'leaky': ('gapT', 'm2.c.3tL', (4, 0), ['gapNamed']), 'sealed': ('accept', 'm2.c.3tS', (2, 0), [])}),
    4: ('m4.c.4', ['consequentT'], {'leaky': ('consequentT', 'm4.c.4tL', (3, 0), []), 'sealed': ('praise', 'm4.c.4tS', (2, 0), [])}),
    5: ('m5.c.2', ['whichT'], {'leaky': ('whichT', 'm5.c.2w', (2, 0), []), 'sealed': ('size', 'm5.c.2tS', (3, 0), [])}),
    6: ('m6.c.3', ['whenT'], {'leaky': ('whenT', 'm6.c.3tL', (2, 0), []), 'sealed': ('agree', 'm6.c.3tS', (3, 0), [])}),
    8: ('m8.c.4', ['oneT'], {'leaky': ('oneT', 'm8.c.4tL', (2, 0), []), 'sealed': ('sallowtoo', 'm8.c.4tS', (4, -1), [])}),
}
FITS = """() => { const vh = innerHeight, vw = innerWidth;
  return ['.cistage', '#ciSealed', '#ciLeaky', '#ciTray .ciwho'].every((s) => { const e = document.querySelector(s); if (!e) return false;
    const b = e.getBoundingClientRect(); return b.top >= -0.5 && b.bottom <= vh + 0.5 && b.right <= vw + 0.5; }); }"""
checks = []

def game(n, call, probe):
    node, hidden, calls = TOYS[n]
    want, react, (dc, dt), flags = calls[call]
    name = f'TOYS{n}-{MODE}-{call}'
    r = Run(name, pw=pw, device=DEV)
    try:
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog()
        r.js(f"() => window.__LR.begin({n})"); r.page.wait_for_timeout(700)
        for _ in range(40):   # close the mission's opening lines without choosing anything
            st = r.dstate()
            if not st['open'] or st['ch']: break
            r.click('#dlgText' if st['typing'] else '#dlgNext'); r.page.wait_for_timeout(60)
        if r.dstate()['open']: r.js("() => { document.querySelector('#dlg').classList.remove('open'); }")
        ac0 = r.js("() => JSON.stringify(window.__LR.S.ac || null)")
        r.js(f"() => window.__LR.say('{node}')"); r.page.wait_for_timeout(400)
        for _ in range(40):
            st = r.dstate()
            if not st['typing']: break
            r.click('#dlgText'); r.page.wait_for_timeout(60)
        cids = [c['cid'] for c in st['ch']]
        checks.append((f'{name}: {node} offers the toy first, beside the old choices; hidden outcomes stay hidden',
                       st['id'] == node and cids[:1] == ['test'] and len(cids) > 1 and not any(h in cids for h in hidden)))
        if probe:
            c0, t0 = r.S('S.crowd'), r.S('S.trust')
            r.click('#dlgChoices button[data-cid="test"]'); r.page.wait_for_timeout(300); c = r.toy_idle()
            task = r.js("() => document.querySelector('#ciTask').textContent")
            checks.append((f'{name}: the toy teaches itself in one line, no Academy needed', c['stage'] == 'guide' and 'One leaks if' in task and c['help']))
            checks.append((f'{name}: layout: the stage, call buttons and a situation fit', r.js(FITS)))
            r.shot('toy')
            r.click('#ciLeave'); r.page.wait_for_timeout(300); st = r.dstate()
            checks.append((f'{name}: Back returns to the same choices, nothing changed', r.js("() => window.__LR.cistern()") is None and st['id'] == node
                           and 'test' in [x['cid'] for x in st['ch']] and (r.S('S.crowd'), r.S('S.trust')) == (c0, t0)))
        c0, t0 = r.S('S.crowd'), r.S('S.trust')
        r.choose('TOY:' + call, node); r.page.wait_for_timeout(300)
        got = (r.S('S.crowd') - c0, r.S('S.trust') - t0)
        checks.append((f'{name}: a first "{call}" picks {want} with exactly its effects (crowd/trust {got})',
                       r.S(f"!!S.picked['{node}#{want}'] && !!S.picked['{node}#test']") and got == (dc, dt) and all(r.S(f"!!S.flags['{f}']") for f in flags)))
        if call == 'sealed':
            sr = ' '.join(r.js("() => window.__LR.sr()"))
            checks.append((f'{name}: the wrong call was played out: the leak was poured and explained', 'Leaks' in sr))
        for _ in range(60):   # play on, without choosing, until the reaction has been shown
            if react in r.log(): break
            st = r.dstate()
            if not st['open'] or st['ch']: break
            r.click('#dlgText' if st['typing'] else '#dlgNext'); r.page.wait_for_timeout(60)
        checks.append((f'{name}: a character answers ({react})', react in r.log()))
        checks.append((f'{name}: the Academy’s progress is untouched', r.js("() => JSON.stringify(window.__LR.S.ac || null)") == ac0))
        checks.append((f'{name}: no page errors', not r.errors))
    finally:
        r.close()

with sync_playwright() as pw:
    for n in TOYS:
        if ONLY and n not in ONLY: continue
        game(n, 'sealed', probe=True)
        game(n, 'leaky', probe=False)
fails = [c for c in checks if not c[1]]
for name, ok in checks: print(('  ok   ' if ok else '  FAIL ') + name)
print('== TOYS-ALL-' + MODE + ': ' + ('PASS' if not fails else 'FAIL'))
sys.exit(1 if fails else 0)
