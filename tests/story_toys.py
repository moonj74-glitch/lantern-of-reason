"""v0.8.7 toys inside the story, Mission 1, in a real browser (Chromium). Usage: py tests/story_toys.py [13|SE|desktop]

Two hearings offer an Academy toy as one more choice: at the harbor, "Test Oren's argument"; at the hearing, after the
lantern catches "safe", "Test Amberly's argument". Each opens one Cistern vessel. The player's first call decides which of
the node's own outcomes follows (the right call "it leaks" -> the good outcome, a first "sealed" -> the other one, played
out: the leak is poured and explained). Checks both mappings at both beats, that Back returns to the choices with nothing
changed, that the toy teaches itself (its own one-line help, no Academy needed), that it leaves the Academy's progress
alone, and that the stage and the call buttons fit the screen."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

MODE = sys.argv[1] if len(sys.argv) > 1 else '13'
DEV = {'13': 'iPhone 13', 'SE': 'iPhone SE', 'desktop': None}[MODE]
checks = []
FITS = """() => { const vh = innerHeight, vw = innerWidth, body = document.querySelector('#modalBody');
  return ['.cistage', '#ciSealed', '#ciLeaky', '#ciTray .ciwho'].every((s) => { const e = document.querySelector(s); if (!e) return false;
    const b = e.getBoundingClientRect(); return b.top >= -0.5 && b.bottom <= vh + 0.5 && b.right <= vw + 0.5; }) && !(body && body.scrollTop); }"""

def until(r, target, timeout=90):
    """play the plan until `target` is on screen with its choices"""
    t0 = time.time()
    while time.time() - t0 < timeout:
        st = r.dstate()
        if st['open'] and st['id'] == target and st['ch'] and not st['typing']: return st
        if st['open'] and st['typing']: r.click('#dlgText')
        elif st['open'] and any(c['cid'] == '_cont' for c in st['ch']): r.click('#dlgChoices button[data-cid="_cont"]')
        elif st['open'] and st['ch']:
            v = r.plan[st['id']]; c = v.pop(0) if isinstance(v, list) else v; r.choose(c, st['id'])
        elif st['open'] and st['next']: r.click('#dlgNext')
        r.page.wait_for_timeout(50)
    raise AssertionError(f'never reached {target}: {r.dstate()}')

def game(name, harbor_call, hearing_call, probe=False):
    r = Run(name, pw=pw, device=DEV)
    try:
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog()
        for c in ['firstcase', 'water', 'log', 'wren']: r.js(f"() => window.G.clue('{c}')")
        r.js("() => window.G.set('metSabine')")
        ac0 = r.js("() => JSON.stringify(window.__LR.S.ac || null)")
        r.plan = {'harbor.1': 'EV:firstcase', 'harbor.2': 'test', 'harbor.3': 'EV:water',
                  'hale.ready': 'go', 'hale.confirm': 'go', 'hear.1b': 'concedeLog', 'hear.2': 'EV:firstcase', 'hear.2n': 'posthoc',
                  'hear.3': 'EV:water', 'hear.4': 'LAN:clarify', 'hear.5': 'act', 'hear.6': 'board', 'rebuild': 'board', 'epi.closedC': 'limit'}
        r.js("() => window.__LR.walkTo('saya')")
        st = until(r, 'harbor.4')
        cids = [c['cid'] for c in st['ch']]
        checks.append((f'{name}: the harbor offers the toy first, beside the old choices', cids[0] == 'test' and {'correct', 'agree'} <= set(cids)))
        if probe:
            crowd0 = r.S('S.hcrowd')
            r.click('#dlgChoices button[data-cid="test"]'); r.page.wait_for_timeout(300); c = r.toy_idle()
            top = r.js("() => document.querySelector('#modalBody').textContent")
            task = r.js("() => { const e = document.querySelector('#ciTask'), b = e.getBoundingClientRect(); return b.height > 0 && b.bottom <= innerHeight ? e.textContent : ''; }")
            checks.append(('the toy opens as Oren’s argument and teaches itself in a visible line (no Academy needed)', c['stage'] == 'guide' and 'Oren’s argument' in top and 'One leaks if the premise is true there and the conclusion false' in task and c['help']))
            checks.append(('layout: the stage, the call buttons and a situation fit without scrolling', r.js(FITS)))
            r.shot('harbor-toy')
            checks.append(('Back is offered while it is open', r.js("() => { const b = document.querySelector('#ciLeave'); return !!b && !b.hidden && b.textContent.trim() === 'Back'; }")))
            r.click('#ciLeave'); r.page.wait_for_timeout(300)
            st = r.dstate()
            checks.append(('Back returns to the same choices, nothing changed', r.js("() => window.__LR.cistern()") is None and st['open'] and st['id'] == 'harbor.4'
                           and 'test' in [x['cid'] for x in st['ch']] and r.S('S.hcrowd') == crowd0))
        crowd0 = r.S('S.hcrowd')
        r.choose('TOY:' + harbor_call, 'harbor.4')
        r.page.wait_for_timeout(300)
        note = ' '.join(r.S('S.notes.fallacyfallacy || []'))
        want = 'correct' if harbor_call == 'leaky' else 'agree'
        checks.append((f'{name}: a first "{harbor_call}" at the harbor leads to the "{want}" outcome', r.S(f"!!S.picked['harbor.4#{want}']")
                       and r.S("!!S.picked['harbor.4#test']") and ('pointed out' in note if want == 'correct' else 'you agreed' in note)
                       and r.S('S.hcrowd') - crowd0 == (4 if want == 'correct' else -2)))
        if harbor_call == 'sealed':
            sr = ' '.join(r.js("() => window.__LR.sr()"))
            checks.append((f'{name}: the wrong call was played out: the leak was poured and explained', 'Bad reasoning can still land on a true conclusion' in sr or 'Leaks' in sr))
        r.dialog(); r.settle()
        react = 'harbor.4tL' if harbor_call == 'leaky' else 'harbor.4tS'
        checks.append((f'{name}: a character answers the leak ({react}), then the harbor goes on', react in r.log() and 'harbor.5' in r.log()))
        r.js("() => window.__LR.walkTo('hale')")
        st = until(r, 'hear.4c')
        cids = [c['cid'] for c in st['ch']]
        checks.append((f'{name}: after the lantern, the hearing offers the toy, and the hidden outcomes stay hidden', cids[0] == 'test' and 'point' in cids and 'pointT' not in cids and 'pointS' not in cids))
        crowd0, trust0 = r.S('S.crowd'), r.S('S.trust')
        r.choose('TOY:' + hearing_call, 'hear.4c')
        r.page.wait_for_timeout(300)
        want = 'pointT' if hearing_call == 'leaky' else 'pointS'
        dc, dt = r.S('S.crowd') - crowd0, r.S('S.trust') - trust0
        checks.append((f'{name}: a first "{hearing_call}" at the hearing leads to {want} (crowd {dc:+}, trust {dt:+})', r.S(f"!!S.picked['hear.4c#{want}']") and (dc, dt) == (3, 0)))   # exactly the old 'point' choice's effects, whichever call came first
        r.dialog()
        react = 'hear.4tL' if hearing_call == 'leaky' else 'hear.4tS'
        checks.append((f'{name}: the hearing reacts ({react}), then goes on', react in r.log() and 'hear.5' in r.log()))
        checks.append((f'{name}: the hearing goes on to an ending', r.S('S.ending') is not None or 'hear.5' in r.log()))
        checks.append((f'{name}: story toys leave the Academy’s progress alone', r.js("() => JSON.stringify(window.__LR.S.ac || null)") == ac0))
        checks.append((f'{name}: no page errors', not r.errors))
    finally:
        r.close()

with sync_playwright() as pw:
    game('TOYS-' + MODE + '-a', 'sealed', 'leaky', probe=True)
    game('TOYS-' + MODE + '-b', 'leaky', 'sealed')
fails = [c for c in checks if not c[1]]
for name, ok in checks: print(('  ok   ' if ok else '  FAIL ') + name)
print('== TOYS-' + MODE + ': ' + ('PASS' if not fails else 'FAIL'))
sys.exit(1 if fails else 0)
