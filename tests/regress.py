"""Targeted regression checks for v0.3.0 risks. Usage: python3 tests/regress.py
Double taps on evidence, the lantern after a miss, partial answers, old (v0.2.2-shaped) saves,
encounter checkpoints after a miss, stable choice order, and every ending-summary combination."""
import sys, json, itertools; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

def new_game(r):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()

def run_until(r, target, timeout=60):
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

checks = []
with sync_playwright() as pw:
    r = Run('REG', pw=pw)
    new_game(r)
    for c in ['firstcase', 'water', 'log', 'wren', 'cluster']: r.js(f"() => window.G.clue('{c}')")
    r.page.wait_for_timeout(200)

    # 1. a miss keeps the lantern; 2. double tap counts once and can't be undone by the lantern
    r.js("() => window.__LR.walkTo('saya')"); r.plan = {}
    st = run_until(r, 'harbor.1')
    h0 = r.S('S.hcrowd')
    r.click('#dlgChoices button[data-cid="show"]'); r.click('#dlgChoices button[data-cid="clue:cluster"]')
    r.page.wait_for_timeout(200)
    lan_visible = r.js("() => !document.querySelector('#lanternBtnD').hidden")
    r.click('#lanternBtnD'); r.page.wait_for_timeout(100)
    clarify_back = r.page.locator('#dlgChoices button[data-cid="clarify"]').count() == 1
    r.click('#lanternBtnD'); r.page.wait_for_timeout(100)
    checks.append(('after a miss the lantern stays usable and clarify comes back', lan_visible and clarify_back))
    h1 = r.S('S.hcrowd')
    r.click('#dlgChoices button[data-cid="show"]'); r.page.wait_for_timeout(50)
    loc = r.page.locator('#dlgChoices button[data-cid="clue:firstcase"]')
    loc.click(); r.js("() => { const b = document.querySelector('#dlgChoices button[data-cid=\"clue:firstcase\"]'); if (b) b.click(); document.querySelector('#lanternBtnD').click(); }")
    r.page.wait_for_timeout(400)
    h2 = r.S('S.hcrowd'); log = r.log()
    checks.append(('double tap on evidence counts once', h2 - h1 == 10 and log.count('harbor.1p') == 1))
    checks.append(('a miss cost the dockhands 4', h0 - h1 == 4))
    r.plan = {'harbor.2': 'test', 'harbor.3': 'EV:wren', 'harbor.4': 'correct'}
    r.dialog()
    checks.append(('partial answer speaks, gets pushback, then moves on', all(x in r.log() for x in ['p.harbor.3.wren', 'p.harbor.3.wren.r', 'harbor.4'])))

    # 3. choice order is stable across a reload, exits stay last
    r.plan = {'sabine.ask': ['notsick']}
    r.js("() => window.__LR.walkTo('sabine')")
    st = run_until(r, 'sabine.ask')
    order1 = [c['cid'] for c in r.dstate()['ch']]
    r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(900)
    st = run_until(r, 'sabine.ask')
    order2 = [c['cid'] for c in r.dstate()['ch']]
    checks.append(('choice order stable after reload, leave last', order1 == order2 and order1[-1] == 'leave'))
    r.choose('leave')
    r.page.wait_for_timeout(300)

    # 4. checkpoint after a miss: reload mid-hearing restores the start of the hearing
    r.plan = {'hale.ready': 'go', 'hale.confirm': 'go', 'hear.1b': 'distinguish'}
    r.js("() => window.__LR.walkTo('hale')")
    run_until(r, 'hear.2')
    c0 = None
    r.click('#dlgChoices button[data-cid="show"]'); r.click('#dlgChoices button[data-cid="clue:cluster"]'); r.page.wait_for_timeout(700)
    tried_before = r.S("(S.tried['hear.2'] || []).length")
    r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn')
    r.page.wait_for_function("() => !!window.__LR.D",timeout=8000)
    print('hearing reload',r.dstate()['id'],tried_before,r.S("(S.tried && S.tried['hear.2'] || []).length"))
    checks.append(('reload after a miss resumes at the hearing start with the miss undone', r.dstate()['id'] == 'hear.0' and tried_before == 1 and r.S("(S.tried && S.tried['hear.2'] || []).length") == 0))
    r.close()

    # 5. an old v0.2.2-shaped save: no seed/ledger/tried, old pacing fields, both readings held without the ledger flag
    r = Run('REG-OLD', pw=pw)
    new_game(r)
    for c in ['firstcase', 'water', 'cluster']: r.js(f"() => window.G.clue('{c}')")
    r.js("() => { const S = window.__LR.S; S.flags.metSabine = true; S.flags.fennTalked = true; S.flags.sabineAsked = true; S.flags.askedNotSick = true; }")
    # Wait for the actual autosave, not merely the 300 ms debounce interval.
    r.page.wait_for_function("""() => {const s=JSON.parse(localStorage.getItem('lantern.save.v1'));
       return s.flags.metSabine && ['firstcase','water','cluster'].every(k=>s.clues[k]);}""", timeout=10000)
    r.js("""() => { const s = JSON.parse(localStorage.getItem('lantern.save.v1'));
       delete s.seed; delete s.ledger; delete s.tried; delete s.mission; delete s.history;
       s.tm = { walk: 1, talk: 1, menu: 0, idle: 0, since: 0, gap: 0, toHearing: 1, hints: 0, tabs: {}, resumes: 0 };
       s.flags = Object.assign({}, s.flags); delete s.flags.ledgerLent;
       localStorage.setItem('lantern.save.v1', JSON.stringify(s)); }""")
    r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(900)
    hint = r.js("() => window.G.hint()")
    checks.append(('old save: hint moves past the ledger', 'ledger' not in hint))
    r.plan = {'harbor.1': 'EV:firstcase', 'harbor.2': 'test', 'harbor.3': 'EV:water', 'harbor.4': 'correct'}
    r.visit('saya', 'harbor.6')
    tm = r.S('S.tm')
    checks.append(('old save: evidence counters are numbers', isinstance(tm.get('shown'), int) and tm['shown'] == 2 and isinstance(r.S('S.seed') if r.S('S.seed') is not None else 0, int)))
    r.close()

    # 6. every ending-summary combination: no gaps, no contradictions
    r = Run('REG-END', pw=pw)
    new_game(r)
    bad = []; n = 0
    for vote, prop, rb, wk, prom, hp, fenn in itertools.product([True, False], ['act', 'precaution', 'overclaim', 'cautious', 'overreach', 'wait'],
                                                               ['repair', 'board', 'academy'], [None, 'harborClosed', 'allGuarded'], [True, False], [True, False], [True, False]):
        if wk == 'allGuarded' and prop != 'overreach': continue
        n += 1
        out = r.js("""(a) => { const S = window.__LR.S; S.flags = { votePassed: a.vote, proposal: a.prop, rebuild: a.rb, promisedBoard: a.prom, halePromised: a.hp, fennCorrected: a.fenn, traced: true };
             if (a.wk) S.flags.pumpWeek = a.wk;
             return { L: window.G.happened(), rb: window.G.rebuildOutcome(), oren: window.G.orenClosing(), node: window.G.epilogueNode(), nodeOk: !!NODES[window.G.epilogueNode()] }; }""",
                   {'vote': vote, 'prop': prop, 'rb': rb, 'wk': wk, 'prom': prom, 'hp': hp, 'fenn': fenn})
        txt = ' '.join(out['L'])
        tag = f'{vote}/{prop}/{rb}/{wk}/{prom}/{hp}/{fenn}'
        if any((not x) or 'undefined' in str(x) for x in out['L']) or 'undefined' in out['rb'] + out['oren'] or not out['nodeOk']: bad.append('gap ' + tag)
        if sum('Wren’s papa' in x for x in out['L']) != 1: bad.append('wren ' + tag)
        if not vote and ('Vessari stayed' in txt or 'never tested' in txt): bad.append('vote contradiction ' + tag)
        if vote and 'kept his word' in txt: bad.append('hale kept word though untested ' + tag)
        if hp != ('Hale' in txt and ('never tested' in txt or 'kept his word' in txt)): bad.append('hale line ' + tag)
        if vote and prop == 'cautious' and 'stayed open' not in txt: bad.append('cautious pump ' + tag)
    checks.append((f'ending summaries consistent across {n} combinations', not bad))
    for b in bad[:8]: print('   ', b)
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
