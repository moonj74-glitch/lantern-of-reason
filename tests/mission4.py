"""Mission 4 playthroughs. Usage: python3 tests/mission4.py A|B|C|T
A: thorough best route (the Watch, both locks and the inner doors with a wrong try at each, every record, the lantern on Voss's surplus) -> Read Aloud
B: straight to the Audit, weak answers -> The Orders Stand
C: some evidence, the wrong fallacy name, then blaming Voss for the fire -> Quietly Withdrawn
T: the real hand-off from Mission 3's end screen, locks block until opened and stay open after a reload, a mid-Audit resume"""
import sys; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

def hist(m3finding='open', trust=6):
    return {'m1': {'flags': {'proposal': 'act'}, 'clues': [], 'ending': 'clear', 'trust': 7, 'picked': {}},
            'm2': {'flags': {'ruling': 'guild', 'levyShown': True, 'm2letter': True, 'libraryPostponed': False}, 'clues': [], 'ending': 'kept', 'trust': 7, 'picked': {}},
            'm3': {'flags': {'finding': m3finding, 'concl': 'proportion'}, 'clues': [], 'ending': m3finding, 'trust': trust, 'picked': {}}}

def boot(r, h, extra=None):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()
    r.js("(a) => window.__LR.begin(4, a.hist, a.extra)", {'hist': h, 'extra': extra or {}})
    r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()

def puzzle(r, pid, picks, wrong=None):
    """At an open logic modal: optionally a wrong attempt first, then the right one. Returns the wrong-attempt message."""
    cls = r.js("() => document.querySelector('#modal').className")
    assert 'logic' in cls, f'{pid} not open: {cls}'
    kind = r.js(f"() => window.__LR.mod().logic.{pid}.type")
    msg = ''
    if kind in ('follows', 'question'):
        if wrong:
            for o in wrong: r.click(f'.opts .choice[data-o="{o}"]')
            r.click('#lgCheck'); r.page.wait_for_timeout(80); msg = r.page.inner_text('#modalBody .pmsg')
            for o in wrong: r.click(f'.opts .choice[data-o="{o}"]')
        for o in picks: r.click(f'.opts .choice[data-o="{o}"]')
        r.click('#lgCheck')
    else:
        if wrong:
            r.click(f'.opts .choice[data-o="{wrong[0]}"]'); r.page.wait_for_timeout(80); msg = r.page.inner_text('#modalBody .pmsg')
        r.click(f'.opts .choice[data-o="{picks[0]}"]')
    r.page.wait_for_timeout(120)
    r.click('#lgDone'); r.page.wait_for_timeout(250); r.settle()
    return msg

def end_state(r):
    r.page.wait_for_timeout(900)
    S = r.js('() => window.__LR.S')
    end = r.page.inner_text('#endBody') if r.js('() => window.__LR.screen') == 'end' else ''
    return S, end

def vaults(r, wrong=True):
    m = {}
    r.visit('corra', 'm4.watch2'); m['watch'] = puzzle(r, 'watch', ['b'], ['a'] if wrong else None)
    r.visit('vlock1', 'm4.lock1'); m['lockIf'] = puzzle(r, 'lockIf', ['a', 'c'], ['a', 'b'] if wrong else None)
    r.visit('vlock2', 'm4.lock2'); m['lockOnly'] = puzzle(r, 'lockOnly', ['a', 'c'], ['a', 'b'] if wrong else None)
    r.visit('vin2', 'm4.inner'); m['inner'] = puzzle(r, 'inner', ['c', 'd'], ['a', 'c'] if wrong else None)
    return m

which = sys.argv[1]
with sync_playwright() as pw:
    if which == 'A':
        r = Run('Q4A', pw=pw)
        boot(r, hist('open', 9), {'bond': 2})
        trust0 = r.S('S.trust')
        r.plan = {'m4.quist.hub': ['orders', 'leave'], 'm4.voss.hub': ['files', 'surplus', 'leave'], 'm4.voss.s': 'LAN:else', 'm4.pen.hub': ['saved', 'worry', 'leave']}
        r.visit('quist', 'm4.quist.o'); r.visit('voss4', 'm4.voss.e'); r.visit('penhallow', 'm4.pen.w'); r.visit('sabine4', 'm4.sabine.1')
        shut = r.js("() => window.__LR.walkTile(12, 7)")
        msgs = vaults(r)
        r.visit('cobb', 'm4.cobb.after'); r.visit('corra', 'm4.corra.o')
        r.visit('vwarden', 'm4.warden'); r.visit('vindex', 'm4.index'); r.visit('vyear', 'm4.year2'); r.visit('vminutes', 'm4.minutes')
        r.visit('vorder', 'm4.oren.order'); r.visit('vorder9', 'm4.order9b'); r.visit('veudora', 'm4.eudora2')
        cist = r.visit('vin1', 'm4.cistern')
        r.click('#journalBtn'); r.page.wait_for_timeout(150); r.click('.tab[data-tab="eudora"]'); r.page.wait_for_timeout(100); pages = r.page.inner_text('#modalBody'); r.click('#modalClose')
        S0 = r.js('() => window.__LR.S')
        r.plan = {'m4.quist.hub': ['ready'], 'm4.quist.confirm': 'go', 'm4.c.2': 'EV:v_warden', 'm4.c.3': 'EV:v_minutes', 'm4.c.4': 'EV:v_yearbook', 'm4.c.5': 'EV:v_warden', 'm4.c.6': 'proportion'}
        r.visit('quist', 'm4.c.0')
        S, end = end_state(r); r.shot('end-m4')
        checks = [
            ('the corridor is shut until the Watch is solved', shut is False),
            ('all six Mission 4 clues', len(S0['clueOrder']) == 6),
            ('every lock open', all(S0['lg'].get(k) for k in ['watch', 'lockIf', 'lockOnly', 'inner'])),
            ('Watch wrong try: supposing leads to a contradiction', 'Suppose Corra tells the truth' in msgs['watch']),
            ('If lock wrong try: affirming the consequent named', 'affirming the consequent' in msgs['lockIf']),
            ('Only-if lock wrong try: needed isn’t enough', 'needed isn’t enough' in msgs['lockOnly']),
            ('inner doors wrong try: a yes could mean either', 'could mean either' in msgs['inner']),
            ('new notes all earned, and only-if extended', all(k in S['notes'] for k in ['forms', 'consequent', 'antecedent', 'cases', 'onlyif'])),
            ('lantern caught the surplus argument', S0['flags'].get('heardSurplus') and any('somewhere else' in x for x in S0['notes'].get('consequent', []))),
            ('the cistern door stays shut', 'm4.cistern' in r.log()),
            ('Eudora’s Treasury letter in the journal, earlier pages kept', 'the day before the fire' in pages.lower() and 'never delivered' in pages.lower()),
            ('order nine found (Mission 5 lead)', S0['flags'].get('order9')),
            ('finding: withdrawn, ending Read Aloud', S['flags'].get('finding') == 'withdrawn' and S['ending'] == 'withdrawn' and 'Read Aloud' in end),
            ('every Treasury argument answered', all(S['flags'].get(k) for k in ['warnedShown', 'approvalShown', 'surplusShown', 'dangerShown'])),
            ('offers Mission 5', 'Go on to Mission 5' in end),
            ('Missions 1–3 kept in the record', S['history']['m3']['ending'] == 'open' and S['history']['m1']['ending'] == 'clear' and S['mission'] == 4),
            ('trust carried in and grew', trust0 >= 5 and S['trust'] > trust0),
            ('vault convinced', S['crowd'] >= 70),
        ]
        print('trust', trust0, '->', S['trust'], 'crowd', S['crowd'], 'msgs', msgs)
    elif which == 'B':
        r = Run('Q4B', pw=pw)
        boot(r, hist('blamed', 2))
        r.plan = {'m4.quist.hub': ['ready'], 'm4.quist.confirm': 'go', 'm4.voss.hub': ['leave'], 'm4.c.2': 'form', 'm4.c.3': 'accept', 'm4.c.4': 'praise', 'm4.c.5': 'accept', 'm4.c.6': 'legal'}
        r.visit('voss4', 'm4.voss.1')
        r.visit('quist', 'm4.c.0')
        S, end = end_state(r)
        checks = [('finding: stands', S['flags'].get('finding') == 'stands' and S['ending'] == 'stands' and 'The Orders Stand' in end),
                  ('no locks opened', not any((S.get('lg') or {}).values())),
                  ('the wrong fallacy name costs trust though the hall cheered', 'm4.c.2' in r.log()),
                  ('replay hints offered', 'If you play again' in end and 'year-book' in end),
                  ('trust low', S['trust'] <= 1)]
        print('trust', S['trust'], 'crowd', S['crowd'])
    elif which == 'C':
        r = Run('Q4C', pw=pw)
        boot(r, hist('notest', 5))
        r.plan = {'m4.quist.hub': ['ready'], 'm4.quist.confirm': 'go', 'm4.voss.hub': ['leave'], 'm4.pen.hub': ['saved', 'leave'],
                  'm4.c.2': 'EV:v_index', 'm4.c.3': ['EV:v_delivery', 'needed'], 'm4.c.4': 'EV:v_yearbook', 'm4.c.5': 'EV:v_warden', 'm4.c.6': 'arson'}
        r.visit('voss4', 'm4.voss.1'); r.visit('penhallow', 'm4.pen.s')
        vaults(r, wrong=False)
        r.visit('vwarden', 'm4.warden'); r.visit('vindex', 'm4.index'); r.visit('vyear', 'm4.year2')
        r.visit('quist', 'm4.c.0')
        S, end = end_state(r); log = r.log()
        checks = [('partial evidence spoke and got pushback', 'p.m4.c.2.v_index' in log and 'p.m4.c.2.v_index.r' in log),
                  ('a miss at the approval argument logged', 'v_delivery' in (S['tried'].get('m4.c.3') or [])),
                  ('blaming Voss for the fire: Quietly Withdrawn, and the Audit says why', S['ending'] == 'quiet' and 'not a set fire' in end),
                  ('the warning itself never shown at c.2', not S['flags'].get('warnedShown'))]
        print('trust', S['trust'], 'crowd', S['crowd'])
    elif which == 'T':
        r = Run('Q4T', pw=pw)
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog()
        h = hist()
        r.js("(h) => { window.__LR.begin(3, {m1: h.m1, m2: h.m2}, {}); const S = window.__LR.S; Object.assign(S.flags, { finding: 'open', concl: 'proportion', introDone: true }); S.done = true; S.ending = 'open'; localStorage.setItem('lantern.save.v1', JSON.stringify(S)); }", h)
        r.page.reload(); r.page.wait_for_timeout(500)
        label = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(400)
        endtxt = r.page.inner_text('#endBody')
        r.click('#endNext'); r.page.wait_for_timeout(300)
        intro = r.page.inner_text('#introText')
        for _ in range(3): r.click('#introNext'); r.page.wait_for_timeout(80)
        r.page.wait_for_timeout(600); r.plan = {}; r.dialog()
        st = r.js("() => [window.__LR.S.mission, window.__LR.S.map, window.__LR.S.history.m3.ending, window.__LR.S.history.m2.ending]")
        r.visit('corra', 'm4.watch2'); puzzle(r, 'watch', ['b'])
        r.page.reload(); r.page.wait_for_timeout(500); label2 = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(800)
        st2 = r.js("() => [window.__LR.S.mission, window.__LR.S.map, !!window.__LR.S.lg.watch]")
        through = r.js("() => window.__LR.walkTile(12, 7)")
        shut = r.js("() => window.__LR.walkTile(4, 2)")
        r.plan = {'m4.voss.hub': ['leave'], 'm4.quist.hub': ['ready'], 'm4.quist.confirm': 'go', 'm4.c.2': 'files'}
        r.visit('voss4', 'm4.voss.1')
        r.js("() => window.__LR.walkTo('quist')")
        t0 = time.time()
        while time.time() - t0 < 60:
            s = r.dstate()
            if s['open'] and s['id'] == 'm4.c.3': break
            if s['open'] and s['typing']: r.click('#dlgText')
            elif s['open'] and s['ch']:
                v = r.plan[s['id']]; c = v.pop(0) if isinstance(v, list) else v; r.choose(c, s['id'])
            elif s['open'] and s['next']: r.click('#dlgNext')
            elif not s['open']:
                if not r.js('() => window.__LR.walking()'): r.click('#talkBtn')
            r.page.wait_for_timeout(60)
        c_mid = r.S('S.crowd')
        r.page.wait_for_timeout(600); r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(900)
        resumed = r.dstate()['id']; c_res = r.S('S.crowd')
        checks = [('finished Mission 3 offers its ending, naming the mission', label.startswith('See your ending') and 'Mission 3' in label),
                  ('Mission 3 end screen offers Mission 4', 'A Door Left Open' in endtxt and 'Go on to Mission 4' in endtxt),
                  ('Mission 4 intro follows the Inquiry’s finding', 'The Inquiry asked the Treasury' in intro),
                  ('Mission 4 starts with Missions 1–3 archived', st == [4, 'vaults', 'open', 'kept']),
                  ('reload keeps Mission 4 and the solved Watch', label2.startswith('Continue as') and st2 == [4, 'vaults', True]),
                  ('the Watch door lets you through; the locked vault stays shut', through is not False and shut is False),
                  ('mid-Audit reload resumes at the Audit’s start, gains undone', resumed == 'm4.c.0' and c_res < c_mid)]
        print(st, st2, through, shut, resumed, c_mid, c_res)
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
