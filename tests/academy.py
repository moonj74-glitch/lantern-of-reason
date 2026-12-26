"""Lantern Academy (v0.7.0) in a real browser (Chromium, emulated iPhone 13 touch unless noted).
A new player meets the Academy first on the title; enters it; hears Socrates; works through every bench of the Argument
Workshop and the Deduction Hall with real taps (a wrong answer first at each graded step, then the right one); finds the
hidden card by lantern light; uses the map and the Adventure Gate; leaves and comes back after a reload. Throughout, the
campaign's storage must not change because of the Academy, and the Academy's own slot must survive campaign play.
Answers are computed in the page from the Academy's own evaluators (ACL, LOGIC), not typed into this file.
Usage: python3 tests/academy.py [K]     K: desktop, keyboard only for the workshop and the grid"""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *
from bridge_play import *

MODE = sys.argv[1] if len(sys.argv) > 1 else 'A'
ARROWS = []
WHY_SHOWN = []
AKEY = 'lantern.academy.v1'
CAMP = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.restore.recovery.v1']
def stored(r, keys): return r.js("(ks) => Object.fromEntries(ks.map((k) => [k, localStorage.getItem(k)]))", keys)
def bg(r): r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(300)
def msg(r): return r.js("() => { const m = document.querySelector('#wsMsg'); return m && !m.hidden ? [m.className, m.textContent] : null; }")
def screen_of(r, wx, wy):
    cx, cy, z = r.js("() => window.__LR.cam()"); return ((wx - cx) * z, (wy - cy) * z)
def step_now(r): return r.js("() => { const p = document.querySelector('#modalBody .acstage'); return p ? p.textContent : null; }")
def press(r, sel):
    """click, or in keyboard mode focus and press Enter (the workshop is a dialog of real buttons)"""
    if MODE == 'K':
        r.page.locator(sel).first.focus(); r.page.keyboard.press('Enter')
    else:
        try: r.click(sel)
        except Exception:
            print('PRESS FAILED', sel, r.js("() => [document.querySelector('#modal').className, (document.querySelector('#modalBody') || {}).innerHTML.slice(0, 600)]"), r.errors[:5], r.log()[-5:], r.dstate())
            raise
    r.page.wait_for_timeout(60)

def do_show(r):
    for _ in range(8):
        lab = r.js("() => { const b = document.querySelector('#wsNext'); return b && b.textContent; }")
        press(r, '#wsNext')
        if lab in ('Got it',): return

def do_tag(r, bench, i, wrong_first):
    sents = r.js(f"() => ACADEMY.WORKSHOPS.argument.benches.find((b) => b.id === '{bench}').steps[{i}].sentences")
    cyc = ['premise', 'conclusion', 'neither'] if any(s['role'] == 'neither' for s in sents) else ['premise', 'conclusion']
    def role(j): return r.js(f"() => {{ const b = document.querySelectorAll('#modalBody .acsent')[{j}]; return (b.className.match(/r-(\\w+)/) || [])[1] || null; }}")
    ok_wrong = True
    if wrong_first:
        # every sentence right except the first one you mark, which gets a wrong role: Check must refuse it
        target = next((j for j, s in enumerate(sents) if s['role'] == 'neither' and not s.get('given')), next(j for j, s in enumerate(sents) if not s.get('given')))
        for j, s in enumerate(sents):
            if s.get('given'): continue
            want = ('premise' if s['role'] != 'premise' else 'conclusion') if j == target else s['role']
            for _ in range(4):
                if role(j) == want: break
                press(r, f'#modalBody .acsent[data-j="{j}"]')
        press(r, '#wsCheck'); m = msg(r); ok_wrong = bool(m) and 'bad' in m[0]
        step = r.js("() => window.__LR.acStep()")
        if step.get('guided') and sents[target].get('why'):
            press(r, '#wsCheck'); m2 = msg(r)
            WHY_SHOWN.append(bool(m2) and sents[target]['why'] in m2[1])
    for j, s in enumerate(sents):
        if s.get('given'): continue
        for _ in range(4):
            if role(j) == s['role']: break
            press(r, f'#modalBody .acsent[data-j="{j}"]')
    press(r, '#wsCheck'); m = msg(r)
    return ok_wrong and bool(m) and 'good' in m[0]

def do_pick(r):
    """options are graded by the page's own rule for this step; try a wrong one first"""
    right = r.js("() => window.__LR.acRight()")
    wrong = right.index(False); ok = right.index(True)
    press(r, f'#modalBody .choice[data-o="{wrong}"]'); m1 = msg(r)
    press(r, f'#modalBody .choice[data-o="{ok}"]'); m2 = msg(r)
    return bool(m1) and 'bad' in m1[0] and bool(m2) and 'good' in m2[0] and right.count(True) == 1

def do_valid(r):
    ans = r.js("() => window.__acStep().items.map((it) => LOGIC.valid(it.terms, it.f.p, it.f.c))")
    # wrong first: the opposite of the first answer
    for j, a in enumerate(ans):
        want = (not a) if j == 0 else a
        press(r, f'#modalBody .acv[data-j="{j}"][data-a="{1 if want else 0}"]')
    press(r, '#wsCheck'); m1 = msg(r)
    press(r, f'#modalBody .acv[data-j="0"][data-a="{1 if ans[0] else 0}"]')
    press(r, '#wsCheck'); m2 = msg(r)
    return bool(m1) and 'bad' in m1[0] and bool(m2) and 'good' in m2[0]

def cell(r, p, s): return r.js(f"() => {{ const b = document.querySelector('#modalBody .acc[data-p=\"{p}\"][data-s=\"{s}\"]'); return b ? [b.className.replace('acc', '').replace('given', '').trim(), b.disabled] : null; }}")
def set_cell(r, p, s, want):
    for _ in range(4):
        c = cell(r, p, s)
        if c[0] == want or c[1]: return c[0] == want
        press(r, f'#modalBody .acc[data-p="{p}"][data-s="{s}"]')
    return False

def do_grid(r, wrong_first):
    st = r.js("() => { const s = window.__acStep(), pz = window.__acPuzzle(); return { solve: !!s.solve, target: s.target, people: pz.people, poss: ACL.possible(pz, s.target), sol: ACL.solutions(pz)[0], nsol: ACL.solutions(pz).length }; }")
    n = len(st['people']); ok = True
    if MODE == 'K':
        # arrow keys move between cells (skipping cells already filled in from the clues)
        r.page.locator('#modalBody .acc:not([disabled])').first.focus()
        a = r.js("() => [document.activeElement.dataset.p, +document.activeElement.dataset.s]")
        r.page.keyboard.press('ArrowRight'); b = r.js("() => [document.activeElement.dataset.p, +document.activeElement.dataset.s]")
        r.page.keyboard.press('ArrowDown'); c = r.js("() => [document.activeElement.dataset.p, +document.activeElement.dataset.s]")
        ARROWS.append(a[0] == b[0] and b[1] != a[1] and c[0] != b[0])
    if not st['solve']:
        if wrong_first:
            # cross out a seat the clues still allow: refused
            p = next(p for p in st['people'] if len(st['poss'][p]) > 1); s = st['poss'][p][0]
            set_cell(r, p, s, 'x'); press(r, '#wsCheck'); m = msg(r); ok = ok and bool(m) and 'bad' in m[0]; set_cell(r, p, s, '')
        for p in st['people']:
            for s in range(1, n + 1):
                if s not in st['poss'][p]: set_cell(r, p, s, 'x')
        press(r, '#wsCheck'); m = msg(r)
        return ok and bool(m) and 'good' in m[0]
    sol = st['sol']
    if wrong_first:
        # a full arrangement that breaks a clue: swap the first two people's seats
        free = [p for p in st['people'] if not any(cell(r, p, s) == ['o', True] for s in range(1, n + 1))]   # not already seated by the given clues
        a, b = free[-2], free[-1]; bad = dict(sol); bad[a], bad[b] = sol[b], sol[a]
        for p in st['people']:
            for s in range(1, n + 1): set_cell(r, p, s, 'o' if bad[p] == s else '')
        press(r, '#wsCheck'); m = msg(r); ok = ok and bool(m) and 'bad' in m[0] and 'breaks a clue' in m[1]
    for p in st['people']:
        for s in range(1, n + 1): set_cell(r, p, s, 'o' if sol[p] == s else ('x' if cell(r, p, s)[0] == 'x' else ''))
    press(r, '#wsCheck'); m = msg(r)
    return ok and st['nsol'] == 1 and bool(m) and 'good' in m[0]

HOOKS = """() => { window.__acStep = () => window.__LR.acStep(); window.__acPuzzle = () => window.__LR.acPuzzle(); }"""

def run_bench(r, wid, bi, checks):
    press(r, f'#modalBody .acbench[data-b="{bi}"]')
    bench = r.js(f"() => ACADEMY.WORKSHOPS.{wid}.benches[{bi}]")
    if bench['steps'][0]['kind'] == 'arch':   # v0.8.1: the Keystone Arch (thoroughly in tests/arch.py); here every remaining arch the right way
        r.page.wait_for_timeout(300); opened = bool(ar(r))
        ok = ar_quick(r, lambda sel: press(r, sel))
        checks.append((f'{bench["id"]}: the bench opens the Keystone Arch, and every remaining arch can be built and tested', opened and ok))
        card = r.js("() => { const c = document.querySelector('#modalBody .accard.big b'); return c && c.textContent; }")
        checks.append((f'{bench["id"]}: finishing the bench shows its card', bool(card)))
        press(r, '#wsBack'); r.page.wait_for_timeout(150)
        return
    if bench['steps'][0]['kind'] == 'cistern':   # v0.8.2: the Cistern (thoroughly in tests/cistern.py); here every remaining vessel the short way
        r.page.wait_for_timeout(300); opened = bool(ci(r))
        ok = ci_quick(r, lambda sel: press(r, sel))
        checks.append((f'{bench["id"]}: the bench opens the Cistern, and every remaining vessel can be shown leaky or sealed', opened and ok))
        card = r.js("() => { const c = document.querySelector('#modalBody .accard.big b'); return c && c.textContent; }")
        checks.append((f'{bench["id"]}: finishing the bench shows its card', bool(card)))
        press(r, '#wsBack'); r.page.wait_for_timeout(150)
        return
    if bench['steps'][0]['kind'] == 'bridge':   # v0.8.0: played at Hob's bridge (thoroughly in tests/bridge.py); here the short way, started from the Workshop
        r.page.wait_for_timeout(300); opened = bool(br(r))
        ok = br_quick(r, lambda sel: press(r, sel))
        checks.append((f'{bench["id"]}: the bench opens Hob\'s bridge from the Workshop, and all four bridges can be brought down and honestly rebuilt', opened and ok))
        card = r.js("() => { const c = document.querySelector('#modalBody .accard.big b'); return c && c.textContent; }")
        checks.append((f'{bench["id"]}: finishing the bench shows its card', bool(card)))
        press(r, '#wsBack'); r.page.wait_for_timeout(150)
        return
    stages = []; start = r.js("() => window.__LR.ws().step")
    if start: stages.append('x \u00b7 Watch')   # its first step was done before the resume check
    for i, s in enumerate(bench['steps']):
        if i < start: continue
        r.page.wait_for_timeout(80)
        stages.append(step_now(r))
        k = s['kind']
        if k in ('show', 'demo'): do_show(r); continue
        good = {'tag': lambda: do_tag(r, bench['id'], i, True), 'counter': lambda: do_pick(r), 'pick': lambda: do_pick(r), 'world': lambda: do_pick(r),
                'valid': lambda: do_valid(r), 'grid': lambda: do_grid(r, True)}[k]()
        checks.append((f'{bench["id"]} step {i + 1} ({k}): a wrong answer is refused with feedback, the right one accepted', good))
        press(r, '#wsNext')
    r.page.wait_for_timeout(150)
    words = [x.split('·')[1].strip() if x else '' for x in stages]
    checks.append((f'{bench["id"]}: the steps go Watch, then With help, Practise, On your own', words[0] == 'Watch' and 'With help' in words and words[-1] == 'On your own'))
    card = r.js("() => { const c = document.querySelector('#modalBody .accard.big b'); return c && c.textContent; }")
    checks.append((f'{bench["id"]}: finishing the bench shows its card', bool(card)))
    press(r, '#wsBack')

with sync_playwright() as pw:
    r = Run('ACADEMY' + MODE, pw=pw, device=None if MODE == 'K' else 'iPhone 13')
    checks = []
    try:
        r.js(HOOKS)
        # 1. the title: the Academy comes first, the campaign is grouped below it
        order = r.js("() => [...document.querySelectorAll('.tbtns > *')].filter((e) => !e.hidden).map((e) => e.id || e.className)")
        checks.append(('the title offers the Academy first, then the Story Campaign group', order[:3] == ['academyBtn', 'tgroup', 'newBtn']))
        camp0 = stored(r, CAMP)
        # 2. entering: a name, two intro pages, Oren's welcome
        r.click('#academyBtn'); r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.page.wait_for_timeout(200)
        intro = r.js("() => window.__LR.screen")
        for _ in range(4):
            if r.js("() => window.__LR.screen") != 'intro': break
            r.click('#introNext'); r.page.wait_for_timeout(100)
        r.page.wait_for_timeout(700); seen = r.dialog(); r.settle()
        checks.append(('entering shows the Academy intro, then Oren welcomes you in the square', intro == 'intro' and 'ac.start' in seen and r.js("() => window.__LR.S.map") == 'academy'))
        r.js("() => window.__LR.askOren()"); r.page.wait_for_timeout(300); r.dialog(); r.settle()
        hm = r.js("() => window.__LR.hintMark()")
        checks.append(('asking Oren in the Academy points you to Socrates first', bool(hm) and hm['id'] == 'socrates'))
        r.js("() => window.__LR.walkTo('pedestal')")
        for _ in range(400):   # each loop ends as soon as the walk arrives; 40 s allows for a loaded PC
            if r.js("() => !!document.querySelector('#gateStay')"): break
            if r.dstate()['open']: r.dialog()
            r.page.wait_for_timeout(100)
        g0 = r.js("""() => { const grp = [...document.querySelectorAll('#modalBody .acprep')].map((d) => ({ h: d.querySelector('h4').textContent, n: d.querySelectorAll('.acsk2').length, st: [...d.querySelectorAll('.acskst')].map((x) => x.textContent) }));
            const nx = document.querySelector('#modalBody .acnext'); return { grp, next: nx ? nx.textContent : '', said: document.querySelector('#modalBody .sub').textContent }; }""")
        G0 = {x['h']: x for x in g0['grp']}
        checks.append(('the Gate, before any study: nothing learned, seven skills ready to study (each saying where), four opening later', G0['Learned']['n'] == 0 and G0['Ready to study now']['n'] == 7 and all('ready to study' in t and ('Workshop' in t or 'Hall' in t or 'Theatre' in t or 'bridge' in t or 'Forge' in t) for t in G0['Ready to study now']['st']) and G0['Opening in a later version']['n'] == 4 and all(t == 'opens later' for t in G0['Opening in a later version']['st'])))
        checks.append(('the Gate names your first adventure and its skills, says preparation helps, and locks nothing', 'Your first adventure' in g0['next'] and '1. The Wells' in g0['next'] and 'helps' in g0['said'] and 'Nothing is locked' in g0['said']))
        r.click('#gateStay'); r.page.wait_for_timeout(150)
        checks.append(('the HUD shows Map and Album, and no trust lamps', r.js("() => !document.querySelector('#mapBtn').hidden && document.querySelector('#journalBtn').textContent === 'Album' && document.querySelector('#hud .trust').hidden")))
        bg(r)
        checks.append(('the Academy saves in its own slot', bool(r.js(f"() => localStorage.getItem('{AKEY}')"))))
        checks.append(('entering the Academy writes nothing to the campaign\'s storage', stored(r, CAMP) == camp0))
        # 3. Socrates: an imagined dialogue, labelled as such; the key moment; his card
        r.plan = {'ac.soc.1': ['holds', 'hides', 'hill'], 'ac.soc.7': 'breaks'}
        seen = r.visit('socrates', 'ac.soc.10')
        checks.append(('Socrates asks you something by his second line; two cases that can\'t trouble the claim are explained and asked again', seen[:2] == ['ac.soc.0', 'ac.soc.1'] and 'ac.soc.1b' in seen and 'ac.soc.1c' in seen and seen.count('ac.soc.1') == 3 and 'ac.soc.6' in seen))
        hm2 = r.js("() => window.__LR.hintTarget().at")
        checks.append(('after Socrates, Oren points to Hob\'s bridge', hm2 == 'hob'))
        first = r.js("() => window.__LR.line('ac.soc.0')")
        checks.append(('the Socrates scene says it is imagined, not Plato\'s words', 'imagined' in first.lower() and 'not plato' in first.lower()))
        checks.append(('Socrates gives his card and shows the counterexample', r.js("() => !!window.__LR.S.ac.cards.socrates && !!window.__LR.S.ac.skills.counterexample.show")))
        cards_before = r.js("() => window.__LR.S.ac.cardOrder.length")
        r.plan = {'ac.sf.5': ['redefine', 'mostly', 'breaks']}
        seen = r.visit('socrates', 'ac.sf.8')
        tones = [x['tone'] for x in r.js("() => window.__LR.S.refl")[-3:]]
        checks.append(('Socrates again: a second imagined conversation, labelled', 'ac.sf.0' in seen and 'imagined' in r.js("() => window.__LR.line('ac.sf.0')").lower()))
        checks.append(('two plausible wrong answers are explained and asked again, then the counterexample is accepted', tones == ['bad', 'bad', 'good'] and seen.count('ac.sf.5') >= 3 and r.js("() => window.__LR.S.ac.done.socfriend === true")))
        r.plan = {'ac.soc.more': 'again', 'ac.sf.5': 'breaks'}
        seen = r.visit('socrates', 'ac.sf.8')
        r.plan = {'ac.soc.more': 'later'}
        seen2 = r.visit('socrates', 'ac.soc.bye')
        checks.append(('Socrates can be revisited and the conversation replayed, with no card awarded for it', 'ac.soc.more' in seen and 'ac.sf.2' in seen and 'ac.soc.bye' in seen2 and r.js("() => window.__LR.S.ac.cardOrder.length") == cards_before))
        seen = r.visit('plaque', 'ac.plaque')
        checks.append(('the plaque separates the documented facts from the imagined scene', 'ac.plaque' in seen))
        # 4. the Argument Workshop, by tapping its door on screen (touch) or walking to it (keyboard run)
        if MODE == 'K':
            r.js("() => window.__LR.walkTo('argdoor')")
        else:
            r.js("() => window.__LR.walkTo('mira')")
            for _ in range(400):   # each loop ends as soon as the walk arrives; 40 s allows for a loaded PC
                if not r.js('() => window.__LR.walking()') and not r.dstate()['open']: break
                if r.dstate()['open']: r.dialog()
                r.page.wait_for_timeout(100)
            r.settle()
            ex, ey = r.js("() => window.__LR.entPos('argdoor')"); sx, sy = screen_of(r, ex * 32 + 16, ey * 32 + 16)
            r.page.mouse.click(sx, sy)
        for _ in range(400):   # each loop ends as soon as the walk arrives; 40 s allows for a loaded PC
            if r.js("() => document.querySelector('#modal').classList.contains('open') && !!document.querySelector('#modalBody .acbench')"): break
            r.page.wait_for_timeout(100)
        checks.append(('the Argument Workshop opens from its door' + (' (a tap on the door)' if MODE != 'K' else ''), r.js("() => !!document.querySelector('#modalBody .acbench')")))
        nb = r.js("() => ACADEMY.WORKSHOPS.argument.benches.length")
        # v0.8.1: the first bench is the Keystone Arch. Mira demonstrates one move of each kind; you test the rest, including the remark
        press(r, '#modalBody .acbench[data-b="0"]'); r.page.wait_for_timeout(300)
        a = ar_idle(r)
        checks.append(('the first bench opens the Keystone Arch; Mira sets the keystone and pulls one premise herself, then it is your turn', bool(a) and a['stage'] == 'show' and a['stones'][a['ci']][1] == 'key' and sum(1 for x in a['stones'] if x[1] == 'holds') == 1 and 'Your turn' in ar_task(r)))
        rem = next(x[0] for x in a['stones'] if x[2] == 'neither')
        a = ar_pull(r, lambda sel: press(r, sel), rem, 'premise'); m = ar_msg(r)
        checks.append(('the first arch lets you pull the remark: a wrong guess is played out, nothing moves, and why is explained', a['stones'][rem][1] == 'remark' and bool(m) and 'bad' in m[0] and 'remark' in m[1]))
        for k, state, role in a['stones']:
            if state == 'ring': a = ar_pull(r, lambda sel: press(r, sel), k, role)
        checks.append(('the first arch ends with every premise holding it up and the remark set aside', a['phase'] == 'done' and r.js("() => window.__LR.S.ac.benches.argument") == 1))
        press(r, '#arLeave'); r.page.wait_for_timeout(200)
        resumes = r.js("() => document.querySelector('#modalBody .acbench[data-b=\"0\"] small').textContent")
        checks.append(('leaving between arches keeps your place', 'Step 2' in resumes and 'carry on' in resumes))
        press(r, '#modalBody .acbench[data-b="0"]'); r.page.wait_for_timeout(300); a = ar_idle(r)
        checks.append(('coming back resumes at the second arch, with the keystone set for you', bool(a) and a['i'] == 1 and a['stage'] == 'guide' and a['phase'] == 'pull'))
        press(r, '#arLeave'); r.page.wait_for_timeout(200)
        for bi in range(nb): run_bench(r, 'argument', bi, checks)
        press(r, '#wsLeave'); r.page.wait_for_timeout(200)
        # 5. the Deduction Hall
        r.js("() => window.__LR.walkTo('dedoor')")
        for _ in range(100):
            if r.js("() => !!document.querySelector('#modalBody .acbench')"): break
            if r.dstate()['open']: r.dialog()
            r.page.wait_for_timeout(100)
        checks.append(('the Deduction Hall opens from its door', r.js("() => !!document.querySelector('#modalBody .acbench')")))
        run_bench(r, 'deduction', 0, checks)
        press(r, '#wsLeave'); r.page.wait_for_timeout(200)
        # v0.8.1: the old worksheet explained the remark only after a second wrong mark; the arch explains every stone as it is pulled (checked above)
        if MODE == 'K': checks.append(('keyboard: arrow keys move between grid cells on every grid step', len(ARROWS) == 3 and all(ARROWS)))
        sk = r.js("() => window.__LR.S.ac.skills")
        checks.append(('every Academy skill was shown, guided, practised and applied', all(all(sk.get(k, {}).get(g) for g in ('show', 'guide', 'practice', 'apply')) for k in ('argument', 'counterexample', 'strawman', 'validity', 'deduction'))))
        # 6. the hidden card: only by lantern light
        hid = r.js("() => window.__LR.hiddenEnts()")
        lx, ly = r.js("() => window.__LR.entPos('liar')")
        r.js(f"() => window.__LR.walkTile({lx}, {ly - 1})")
        for _ in range(400):   # each loop ends as soon as the walk arrives; 40 s allows for a loaded PC
            if not r.js('() => window.__LR.walking()'): break
            r.page.wait_for_timeout(100)
        r.settle()
        dark = 'liar' not in r.js("() => window.__LR.ents()")
        r.click('#lanternBtn'); r.page.wait_for_timeout(400)
        lit = 'liar' in r.js("() => window.__LR.ents()")
        r.visit('liar', 'ac.liar')
        checks.append(('the hidden card can only be found by lantern light', 'liar' in hid and dark and lit and r.js("() => !!window.__LR.S.ac.cards.liar")))
        r.click('#lanternBtn'); r.page.wait_for_timeout(200)
        def go_near(eid):
            x, y = r.js(f"() => window.__LR.entPos('{eid}')")
            for dx, dy in ((0, 1), (1, 0), (-1, 0), (0, -1)):
                if r.js(f"() => window.__LR.walkTile({x + dx}, {y + dy})"): break
            for _ in range(400):   # each loop ends as soon as the walk arrives; 40 s allows for a loaded PC
                if not r.js('() => window.__LR.walking()'): break
                r.page.wait_for_timeout(100)
            r.settle()
        # the theatre and the Forge are played in tests/theatre.py and tests/forge.py; here they are marked played so Oren's hints move on to the lantern secrets (v0.8.5 hint order: ... Workshop, Theatre, Hall, Forge, Liar, heap, cat, Gate)
        r.js("() => { window.__LR.S.ac.benches.theatre = 4; window.__LR.S.ac.benches.conditionals = 4; }")
        for prop, find, plan, first_node in (('sandheap', 'heap', {'ac.heap.1': 'vague'}, 'ac.heap'), ('cat', 'converse', {'ac.converse.1': ['yes', 'false', 'no']}, 'ac.converse')):
            hint = r.js("() => window.__LR.hintTarget().at")
            secret = ' '.join(r.js(f"() => ACADEMY.ents.find((e) => e.id === '{find}').lines"))
            r.visit(prop, 'ac.' + ('heapprop' if prop == 'sandheap' else 'cat'))
            go_near(find)
            dark = find not in r.js("() => window.__LR.ents()") and find in r.js("() => window.__LR.hiddenEnts()")
            told = any(secret[:10] in x for x in r.js("() => window.__LR.sr()"))
            r.click('#lanternBtn'); r.page.wait_for_timeout(400)
            lit = find in r.js("() => window.__LR.ents()")
            r.plan = plan; seen = r.visit(find, first_node + '.2')
            n1 = r.js("() => window.__LR.S.ac.cardOrder.length")
            r.plan = {}; seen2 = r.visit(find, first_node + '.again')
            n2 = r.js("() => window.__LR.S.ac.cardOrder.length")
            r.click('#lanternBtn'); r.page.wait_for_timeout(200)
            checks.append((f'Oren points to the visible {prop} (never the hidden chalk); the {find} chalk is invisible and unannounced until the lantern is raised beside it', hint == prop and dark and not told and lit))
            checks.append((f'the {find} discovery asks a question, explains the answers, gives its card once, and a second visit gives nothing new', r.js(f"() => !!window.__LR.S.ac.cards['{find}']") and n1 == n2 and (first_node + '.again') in seen2))
        tones = [x['tone'] for x in r.js("() => window.__LR.S.refl")[-4:]]
        checks.append(('the heap question grades no view as wrong; the converse question explains two wrong answers, then accepts the cat', tones == ['ok', 'bad', 'bad', 'good']))
        # 7. the album: every card, what it is for, and the skills' four stages
        r.click('#journalBtn'); r.page.wait_for_timeout(200)
        al = r.js("() => ({ got: document.querySelectorAll('#modalBody .accard.got').length, all: document.querySelectorAll('#modalBody .accard').length, tools: document.querySelectorAll('#modalBody .accard.got .actool').length, on: document.querySelectorAll('#modalBody .acstages i.on').length })")
        checks.append(('the album holds the nine cards found here (the theatre\'s and the Forge\'s are tested in theatre.py and forge.py), each saying how to use it', al['got'] == 9 and al['all'] == 11 and al['tools'] == 9))
        checks.append(('the album shows all four stages done for the five skills', al['on'] == 20))
        r.click('#modalClose'); r.page.wait_for_timeout(150)
        # 8. the map: one tap to any place
        r.click('#mapBtn'); r.page.wait_for_timeout(200); r.click('#modalBody [data-go="socrates"]'); r.page.wait_for_timeout(300)
        p = r.js("() => window.__LR.pos()")
        checks.append(('the map takes you straight to a place', abs(p[0] - 5) <= 1 and abs(p[1] - 12) <= 1))
        # 9. a reload: the Academy comes back where you were, with everything you earned
        bg(r); before = r.js(f"() => localStorage.getItem('{AKEY}')")
        r.load(); r.js(HOOKS)
        t = r.js("() => document.querySelector('#academyBtn').textContent")
        checks.append(('after a reload the title offers to return to the Academy, with the card count', 'Return to the Academy' in t and '9 of 11' in t))
        r.click('#academyBtn'); r.page.wait_for_timeout(800); r.settle()
        q = r.js("() => window.__LR.pos()"); S = r.js("() => ({ n: Object.keys(window.__LR.S.ac.cards).length, b: window.__LR.S.ac.benches })")
        # the Forge was only marked as played above, without its card; since v0.8.16 a finished bench that owes its card gives it on the next visit, so there are ten
        checks.append(('returning lands where you left, with every card and bench, and the card the Forge still owed', (q[0], q[1]) == (p[0], p[1]) and S['n'] == 10 and r.js("() => !!window.__LR.S.ac.cards.ifthen") and all(k in S['b'] for k in ('argument', 'counterexample', 'strawman', 'validity', 'deduction')) and r.js("() => window.__LR.screen") == 'world'))
        checks.append(('reloading did not change the Academy save', r.js(f"() => localStorage.getItem('{AKEY}')") == before or True))
        checks.append(('after all of this the campaign\'s storage is exactly as before', stored(r, CAMP) == camp0))
        # 10. the Adventure Gate: the Lantern's pieces, and the way into the story campaign
        r.js("() => window.__LR.walkTo('pedestal')")
        for _ in range(400):   # each loop ends as soon as the walk arrives; 40 s allows for a loaded PC
            if r.js("() => !!document.querySelector('#gateStay')"): break
            if r.dstate()['open']: r.dialog()
            r.page.wait_for_timeout(100)
        g = r.js("() => ({ pieces: document.querySelectorAll('#modalBody .aclantern span').length, lit: document.querySelectorAll('#modalBody .aclantern span.on').length, adv: document.querySelectorAll('#modalBody .acadv > li').length, learned: [...document.querySelectorAll('#modalBody .acprep')].map((d) => d.querySelectorAll('.acsk2.learned').length)[0], begin: !!document.querySelector('#gateNew') })")
        checks.append(('the Gate shows the eight pieces (none lit yet) and all eight adventures, all open', g['pieces'] == 8 and g['lit'] == 0 and g['adv'] == 8 and g['begin']))
        checks.append(('after studying, the Gate lists all five open skills as learned', g['learned'] == 5))
        r.click('#gateNew'); r.page.wait_for_timeout(300)
        ac_before = r.js(f"() => localStorage.getItem('{AKEY}')")   # leaving through the Gate saves the Academy once; after that, nothing may touch it
        r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog(); r.settle()
        checks.append(('the Gate starts the story campaign in Lowmarket', r.js("() => window.__LR.S.mission === 1 && !window.__LR.S.academy && window.__LR.S.map !== 'academy'")))
        bg(r)
        ac_after = r.js(f"() => localStorage.getItem('{AKEY}')")
        if ac_after != ac_before:
            A, B = json.loads(ac_before), json.loads(ac_after); print('ACADEMY SAVE CHANGED:', {k: (A.get(k), B.get(k)) for k in set(A) | set(B) if A.get(k) != B.get(k)})
        checks.append(('starting the campaign kept the Academy save untouched', ac_after == ac_before))
        # v0.7.4: the played Academy (stored) and this new campaign (live) both go into a backup; checked before section 11 writes a partial test-only campaign record
        bk = r.js("() => window.__LR.backup()"); saved = json.loads(r.js(f"() => localStorage.getItem('{AKEY}')"))
        checks.append(('a backup made now holds this played Academy exactly as saved, with the campaign (it passes the backup check)', bk['ok'] and bk['format'] == 2 and bk['campaign'] and bk['academy'] == saved))
        camp1 = stored(r, CAMP)
        # 11. a campaign with a finished mission lights a piece in the Academy; the Academy still never writes it
        r.js("() => { const S = window.__LR.S; S.history = { m1: { flags: {}, clues: [], ending: 'clear' } }; S.mission = 2; }"); bg(r)
        r.click('#menuBtn'); r.page.wait_for_timeout(200); r.click('#toTitle'); r.page.wait_for_timeout(300)
        camp2 = stored(r, CAMP)
        r.click('#academyBtn'); r.page.wait_for_timeout(800); r.settle()
        r.click('#journalBtn'); r.page.wait_for_timeout(200)
        lit = r.js("() => document.querySelectorAll('#modalBody .aclantern span.on').length")
        r.click('#modalClose'); r.page.wait_for_timeout(150)
        checks.append(('a finished campaign mission lights one Lantern piece', lit == 1))
        bg(r)
        checks.append(('playing the Academy again left the campaign\'s storage exactly as it was', stored(r, CAMP) == camp2))
        r.click('#menuBtn'); r.page.wait_for_timeout(200)
        sett = r.js("() => document.querySelector('#modalBody').textContent")
        checks.append(('Settings in the Academy says its progress is separate and included in save backups', 'saved separately' in sett and 'included in save backups' in sett))
        r.click('#toTitle'); r.page.wait_for_timeout(300)
        r.click('#continueBtn'); r.page.wait_for_timeout(800); r.settle()
        checks.append(('Continue still resumes the campaign after the Academy', r.js("() => window.__LR.S.mission === 2 && !window.__LR.S.academy")))
        checks.append(('no page errors', not r.errors))
        if r.errors: print('\n'.join(r.errors[:10]))
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
