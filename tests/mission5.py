"""Mission 5 playthroughs. Usage: python3 tests/mission5.py A|B|C|T
A: thorough best route (lantern on Garrow and Bask, the sample board, the mill ledger and the fair test with a wrong try each) -> An Honest Count
B: straight to the hearing, the crowd-pleasing answers, a ban -> The Wrong Ban
C: the right evidence, then an overreaction (burn it all) -> Half Measures
T: the real hand-off from Mission 4's end screen, a reload with a solved puzzle, a mid-hearing resume"""
import sys; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

def hist(m4finding='withdrawn', trust=6):
    return {'m1': {'flags': {'proposal': 'act', 'fennCorrected': True}, 'clues': [], 'ending': 'clear', 'trust': 7, 'picked': {}},
            'm2': {'flags': {'ruling': 'guild', 'levyShown': True}, 'clues': [], 'ending': 'kept', 'trust': 7, 'picked': {}},
            'm3': {'flags': {'finding': 'open'}, 'clues': [], 'ending': 'open', 'trust': 7, 'picked': {}},
            'm4': {'flags': {'finding': m4finding, 'order9': True}, 'clues': [], 'ending': m4finding, 'trust': trust, 'picked': {}}}

def boot(r, h, extra=None):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()
    r.js("(a) => window.__LR.begin(5, a.hist, a.extra)", {'hist': h, 'extra': extra or {}})
    r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()

BEST = {'m5.tess.hub': ['ready'], 'm5.tess.confirm': 'go', 'm5.c.2': 'EV:d_sample', 'm5.c.3': 'EV:d_mill', 'm5.c.4': 'EV:d_test', 'm5.c.5': 'proportion'}

which = sys.argv[1]
with sync_playwright() as pw:
    if which == 'A':
        r = Run('Q5A', pw=pw)
        boot(r, hist('withdrawn', 9), {'bond': 2})
        trust0 = r.S('S.trust')
        r.plan = {'m5.tess.hub': ['leave'], 'm5.garrow.1': 'LAN:where', 'm5.garrow.hub': ['dry', 'board', 'leave'], 'm5.garrow.d': 'LAN:else',
                  'm5.bask.1': 'LAN:base', 'm5.oda.hub': ['read'], 'm5.gorran.hub': ['damp', 'leave'], 'm5.tansy.hub': ['week', 'test']}
        r.visit('tess5', 'm5.tess.hub'); r.visit('garrow', 'm5.garrow.b')
        r.visit('sampleboard', 'm5.board'); m_sample = r.logic('sample', ['c', 'd'], ['a', 'c'])
        r.visit('bask', 'm5.bask.b')
        r.visit('oda', 'm5.oda.r'); m_rate = r.logic('rate', ['b'], ['a'])
        r.visit('gorran5', 'm5.gorran.d'); r.visit('sabine5', 'm5.sabine.1'); r.visit('saya5', 'm5.saya.1')
        r.visit('tansy', 'm5.tansy.t'); m_test = r.logic('fairtest', ['a', 'b', 'c'], ['a', 'e'])
        r.click('#lanternBtn'); r.page.wait_for_timeout(100); r.visit('gseep', 'm5.seep2'); r.click('#lanternBtn')
        S0 = r.js('() => window.__LR.S')
        r.plan = dict(BEST)
        r.visit('tess5', 'm5.c.0')
        S, end = r.end_state(); r.shot('end-m5')
        checks = [
            ('all six Mission 5 clues', len(S0['clueOrder']) == 6),
            ('all three puzzles solved', all(S0['lg'].get(k) for k in ['sample', 'rate', 'fairtest'])),
            ('sample wrong try: front row only', 'front row' in m_sample),
            ('ledger wrong try: what you’d expect', 'what you’d expect' in m_rate),
            ('fair-test wrong try: nothing to compare with', 'nothing to compare with' in m_test),
            ('lantern on Garrow and Bask', S0['clues'].get('d_tally') and 'baserate' in S0['notes'] and 'posthoc' in S0['notes']),
            ('the damp found by lantern', S0['flags'].get('sawDamp')),
            ('new notes all earned', all(k in S['notes'] for k in ['sample', 'baserate', 'fairtest'])),
            ('finding: sound, ending An Honest Count', S['flags'].get('finding') == 'sound' and S['ending'] == 'sound' and 'An Honest Count' in end),
            ('the full count matches the script', '220 of 2,000' in end and 'had found two' in end),
            ('Mission 6 set up: Eudora alive', 'dated after the fire' in end.lower()),
            ('offers Mission 6', 'Go on to Mission 6' in end),
            ('earlier missions kept', S['history']['m4']['ending'] == 'withdrawn' and S['mission'] == 5),
            ('trust carried in and grew', trust0 >= 5 and S['trust'] > trust0),
        ]
        print('trust', trust0, '->', S['trust'], 'crowd', S['crowd'])
    elif which == 'B':
        r = Run('Q5B', pw=pw)
        boot(r, hist('stands', 2))
        r.plan = {'m5.tess.hub': ['ready'], 'm5.tess.confirm': 'go', 'm5.garrow.1': 'fine', 'm5.garrow.hub': ['leave'],
                  'm5.c.2': 'size', 'm5.c.3': 'motive', 'm5.c.4': 'grant', 'm5.c.5': 'ban'}
        r.visit('garrow', 'm5.garrow.1'); r.visit('tess5', 'm5.c.0')
        S, end = r.end_state()
        checks = [('finding: banned, ending The Wrong Ban', S['flags'].get('finding') == 'banned' and 'The Wrong Ban' in end),
                  ('back stacks still sold', 'still sour' in end),
                  ('replay hints offered', 'If you play again' in end and 'Tide Mill' in end),
                  ('trust low', S['trust'] <= 1)]
        print('trust', S['trust'], 'crowd', S['crowd'])
    elif which == 'C':
        r = Run('Q5C', pw=pw)
        boot(r, hist('quiet', 5))
        r.plan = {'m5.tess.hub': ['ready'], 'm5.tess.confirm': 'go', 'm5.garrow.1': 'fine', 'm5.garrow.hub': ['board', 'leave'], 'm5.oda.hub': ['read'],
                  'm5.tansy.hub': ['week', 'leave'], 'm5.gorran.hub': ['damp', 'leave'],
                  'm5.c.2': 'EV:d_gorran', 'm5.c.3': ['EV:d_sample', 'EV:d_mill'], 'm5.c.4': 'EV:d_tansy', 'm5.c.5': 'burn'}
        r.visit('garrow', 'm5.garrow.b'); r.visit('sampleboard', 'm5.board'); r.logic('sample', ['c', 'd'])
        r.visit('oda', 'm5.oda.r'); r.logic('rate', ['b']); r.visit('tansy', 'm5.tansy.w'); r.visit('gorran5', 'm5.gorran.d')
        r.visit('tess5', 'm5.c.0')
        S, end = r.end_state(); log = r.log()
        checks = [('partial evidence spoke and got pushback', 'p.m5.c.2.d_gorran' in log and 'p.m5.c.4.d_tansy.r' in log),
                  ('a miss at Bask’s count logged', 'd_sample' in (S['tried'].get('m5.c.3') or [])),
                  ('burning everything: Half Measures, and the Arbiter refuses', S['ending'] == 'patched' and 'won’t burn sound grain' in end),
                  ('two changes at once noted', 'posthoc' in S['notes'])]
        print('trust', S['trust'], 'crowd', S['crowd'])
    elif which == 'T':
        r = Run('Q5T', pw=pw)
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog()
        h = hist()
        r.js("(h) => { window.__LR.begin(4, {m1: h.m1, m2: h.m2, m3: h.m3}, {}); const S = window.__LR.S; Object.assign(S.flags, { finding: 'withdrawn', concl: 'proportion', introDone: true, warnedShown: true, approvalShown: true, surplusShown: true }); S.clues.v_warden = 1; S.done = true; S.ending = 'withdrawn'; localStorage.setItem('lantern.save.v1', JSON.stringify(S)); }", h)
        r.page.reload(); r.page.wait_for_timeout(500)
        label = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(400)
        endtxt = r.page.inner_text('#endBody')
        r.click('#endNext'); r.page.wait_for_timeout(300)
        intro = r.page.inner_text('#introText')
        for _ in range(3): r.click('#introNext'); r.page.wait_for_timeout(80)
        r.page.wait_for_timeout(600); r.plan = {}; r.dialog()
        st = r.js("() => [window.__LR.S.mission, window.__LR.S.map, window.__LR.S.history.m4.ending, window.__LR.S.history.m3.ending]")
        r.plan = {'m5.garrow.1': 'fine', 'm5.garrow.hub': ['board', 'leave']}
        r.visit('garrow', 'm5.garrow.b'); r.visit('sampleboard', 'm5.board'); r.logic('sample', ['c', 'd'])
        r.page.reload(); r.page.wait_for_timeout(500); label2 = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(800)
        st2 = r.js("() => [window.__LR.S.mission, window.__LR.S.map, !!window.__LR.S.lg.sample, !!window.__LR.S.clues.d_sample]")
        r.js("() => window.__LR.walkTo('tess5')")
        got = r.court_until('m5.c.3', {'m5.tess.1': None, 'm5.tess.hub': ['ready'], 'm5.tess.confirm': 'go', 'm5.c.2': 'EV:d_sample'})
        c_mid = r.S('S.crowd')
        r.page.wait_for_timeout(600); r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(900)
        resumed = r.dstate()['id']; c_res = r.S('S.crowd')
        checks = [('finished Mission 4 offers its ending, naming the mission', label.startswith('See your ending') and 'Mission 4' in label),
                  ('Mission 4 end screen offers Mission 5', 'Read Aloud' in endtxt and 'Go on to Mission 5' in endtxt),
                  ('Mission 5 intro follows the Audit’s finding', 'review of the economy orders began with order nine' in intro),
                  ('Mission 5 starts with Missions 1–4 archived', st == [5, 'docks', 'withdrawn', 'open']),
                  ('reload keeps Mission 5 and the solved sample', label2.startswith('Continue as') and st2 == [5, 'docks', True, True]),
                  ('mid-hearing reload resumes at the hearing’s start, gains undone', got and resumed == 'm5.c.0' and c_res < c_mid)]
        print(st, st2, resumed, c_mid, c_res)
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
