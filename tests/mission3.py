"""Mission 3 playthroughs. Usage: python3 tests/mission3.py A|B|C|T
A: thorough best route (all four doors with a wrong try at each, every record, Hesk, the lantern on the threshold) -> A Door Left Open
B: no doors, weak answers at the Inquiry -> The Easy Answer (the Inquiry blames Ione)
C: partial evidence, Sallow caught, then accused without evidence -> Not Established
T: the real hand-off from Mission 2's end screen, doors block until opened and stay open after a reload, a mid-Inquiry resume"""
import sys; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

M2_DONE = {'ruling': 'guild', 'rec': 'guild', 'thirdShown': True, 'm2letter': True, 'oilLead': True, 'defined': True, 'levyShown': True}

def boot(r, hist, extra):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()
    r.js("(a) => window.__LR.begin(3, a.hist, a.extra)", {'hist': hist, 'extra': extra})
    r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()

def hist(m2flags, trust=6):
    return {'m1': {'flags': {'proposal': 'act', 'invoice': True, 'page': True}, 'clues': [], 'ending': 'clear', 'trust': 7, 'picked': {}},
            'm2': {'flags': m2flags, 'clues': ['q_oil'], 'ending': 'kept', 'trust': trust, 'picked': {}}}

def modal_cls(r):
    return r.js("() => document.querySelector('#modal').className")

def door(r, n, picks, wrong=None):
    """At an open logic modal: optionally a wrong attempt first, then the right one. Returns the wrong-attempt message."""
    assert 'logic' in modal_cls(r), f'door {n} puzzle not open: {modal_cls(r)}'
    msg = ''
    kind = r.js(f"() => window.__LR.mod().logic.door{n}.type")
    if kind == 'follows':
        if wrong:
            for o in wrong: r.click(f'.opts .choice[data-o="{o}"]')
            r.click('#lgCheck'); r.page.wait_for_timeout(80); msg = r.page.inner_text('#modalBody .pmsg')
            for o in wrong: r.click(f'.opts .choice[data-o="{o}"]')  # untoggle
        for o in picks: r.click(f'.opts .choice[data-o="{o}"]')
        r.click('#lgCheck')
    else:
        if wrong:
            r.click(f'.opts .choice[data-o="{wrong[0]}"]'); r.page.wait_for_timeout(80); msg = r.page.inner_text('#modalBody .pmsg')
            assert r.page.locator(f'.opts .choice[data-o="{wrong[0]}"]').is_disabled(), 'wrong option not disabled after trying'
        r.click(f'.opts .choice[data-o="{picks[0]}"]')
    r.page.wait_for_timeout(120)
    r.click('#lgDone'); r.page.wait_for_timeout(250); r.settle()
    return msg

def end_state(r):
    r.page.wait_for_timeout(900)
    S = r.js('() => window.__LR.S')
    end = r.page.inner_text('#endBody') if r.js('() => window.__LR.screen') == 'end' else ''
    return S, end

INQ_BEST = {'m3.wyn.hub': ['ready'], 'm3.wyn.confirm': 'go', 'm3.c.2': 'concede', 'm3.c.3': 'EV:t_night', 'm3.c.4': 'EV:t_keys', 'm3.c.5': 'EV:t_dust', 'm3.c.6': 'proportion'}

def all_doors(r, wrong=True):
    m = {}
    r.visit('tdoor1', 'm3.door1'); m[1] = door(r, 1, ['a', 'c'], ['a', 'b'] if wrong else None)
    r.visit('tpage1', 'm3.page1')
    r.visit('tdoor2', 'm3.door2'); m[2] = door(r, 2, ['a', 'b'], ['a', 'b', 'c'] if wrong else None)
    r.visit('tpage2', 'm3.page2')
    r.visit('tdoor3', 'm3.door3'); m[3] = door(r, 3, ['ines'], ['sallow'] if wrong else None)
    r.visit('tpage3', 'm3.page3b')
    r.visit('tdoor4', 'm3.door4'); m[4] = door(r, 4, ['a'], ['c'] if wrong else None)
    return m

which = sys.argv[1]
with sync_playwright() as pw:
    if which == 'A':
        r = Run('Q3A', pw=pw)
        boot(r, hist(M2_DONE, 8), {'bond': 2})
        trust0 = r.S('S.trust')
        r.plan = {'m3.wyn.hub': ['records', 'leave'], 'm3.ione.hub': ['night', 'quarrel', 'leave'], 'm3.sallow.hub': ['LAN:airtight', 'records', 'leave'],
                  'm3.hesk.hub': ['rules', 'week', 'leave']}
        r.visit('wyn', 'm3.wyn.r'); r.visit('ione', 'm3.ione.q'); r.visit('sallow', 'm3.sallow.r'); r.visit('hesk', 'm3.hesk.w')
        locked = r.js("() => window.__LR.walkTile(3, 3)")
        msgs = all_doors(r)
        r.click('#lanternBtn'); r.page.wait_for_timeout(100)
        r.visit('tdust', 'm3.dust')
        r.click('#lanternBtn')
        r.visit('tkeys', 'm3.keys2'); r.visit('tnight', 'm3.night'); r.visit('torder', 'm3.oren.records')
        r.click('#journalBtn'); r.page.wait_for_timeout(150); r.click('.tab[data-tab="back"]'); r.page.wait_for_timeout(100); back = r.page.inner_text('#modalBody')
        r.click('.tab[data-tab="eudora"]'); r.page.wait_for_timeout(100); pages = r.page.inner_text('#modalBody'); r.shot('journal-m3'); r.click('#modalClose')
        S0 = r.js('() => window.__LR.S')
        r.plan = dict(INQ_BEST)
        r.visit('wyn', 'm3.c.0')
        S, end = end_state(r); r.shot('end-m3')
        checks = [
            ('doors start shut (no path past the first)', locked is False),
            ('all six Mission 3 clues', len(S0['clueOrder']) == 6),
            ('all four doors open', all(S0['lg'].get('door%d' % i) for i in range(1, 5))),
            ('door 1 wrong try explains the over-reach', 'Doesn’t follow' in msgs[1]),
            ('door 2 wrong try names the existence gap', 'at least one archivist' in msgs[2]),
            ('door 3 wrong try: conclusion true of Sallow', 'conclusion is true of him' in msgs[3]),
            ('door 4 wrong try: circular', 'circle' in msgs[4]),
            ('new notes all earned', all(k in S['notes'] for k in ['valid', 'counter', 'exist', 'convert'])),
            ('wrong door tries in Looking back', 'the doors' in back.lower() and back.lower().count('fell short') >= 4 and 'arguing in a circle' in back),
            ('Eudora’s three pages in the journal, and her Mission 2 letter still there', 'behind the third door' in pages.lower() and 'I am sure of it' in pages and 'never delivered' in pages.lower()),
            ('Hesk’s account unlocked by the Mission 2 oil lead', S0['clues'].get('t_hesk')),
            ('finding: open, ending A Door Left Open', S['flags'].get('finding') == 'open' and S['ending'] == 'open' and 'A Door Left Open' in end),
            ('premise, keys and Sallow all exposed', S['flags'].get('premiseBroken') and S['flags'].get('keysShown') and S['flags'].get('sallowCaught')),
            ('offers Mission 4', 'Go on to Mission 4' in end),
            ('Missions 1 and 2 kept in the record', S['history']['m2']['ending'] == 'kept' and S['history']['m1']['ending'] == 'clear' and S['mission'] == 3),
            ('trust carried in and grew', trust0 >= 4 and S['trust'] > trust0),
            ('hall convinced', S['crowd'] >= 70),
        ]
        print('trust', trust0, '->', S['trust'], 'crowd', S['crowd'], 'msgs', msgs)
    elif which == 'B':
        r = Run('Q3B', pw=pw)
        boot(r, hist({'ruling': 'filters', 'overruled': True}, 2), {})
        r.plan = {'m3.wyn.hub': ['ready'], 'm3.wyn.confirm': 'go', 'm3.ione.hub': ['night', 'leave'],
                  'm3.c.2': 'deny', 'm3.c.3': 'motive', 'm3.c.4': 'door', 'm3.c.5': 'defer', 'm3.c.6': 'innocent'}
        heskq = None
        r.visit('ione', 'm3.ione.n2')
        r.visit('wyn', 'm3.c.0')
        S, end = end_state(r)
        checks = [('finding: blamed', S['flags'].get('finding') == 'blamed' and S['ending'] == 'blamed' and 'The Easy Answer' in end),
                  ('no doors opened', not any((S.get('lg') or {}).values())),
                  ('replay hints offered', 'If you play again' in end and 'lantern' in end.lower()),
                  ('"innocent" is never the rewarded conclusion', S['flags'].get('concl') == 'innocent' and 'proportion' not in S['notes']),
                  ('trust low', S['trust'] <= 2)]
        print('trust', S['trust'], 'crowd', S['crowd'])
    elif which == 'C':
        r = Run('Q3C', pw=pw)
        boot(r, hist({'ruling': 'crewLib', 'libraryPostponed': True}, 5), {})
        r.plan = {'m3.wyn.hub': ['ready'], 'm3.wyn.confirm': 'go', 'm3.ione.hub': ['night', 'leave'], 'm3.hesk.hub': ['leave'],
                  'm3.c.2': 'concede', 'm3.c.3': 'EV:t_ione', 'm3.c.4': ['EV:t_dust', 'ask'], 'm3.c.5': 'EV:t_dust', 'm3.c.6': 'sallow'}
        r.visit('ione', 'm3.ione.n2')
        r.visit('hesk', 'm3.hesk.1')
        heskWeek = r.js("() => !!document.querySelector('#dlgChoices')")
        all_doors(r, wrong=False)
        r.click('#lanternBtn'); r.page.wait_for_timeout(100); r.visit('tdust', 'm3.dust'); r.click('#lanternBtn')
        r.visit('wyn', 'm3.c.0')
        S, end = end_state(r); log = r.log()
        checks = [('partial evidence spoke and got pushback', 'p.m3.c.3.t_ione' in log and 'p.m3.c.3.t_ione.r' in log),
                  ('a miss at the key argument logged', 't_dust' in (S['tried'].get('m3.c.4') or [])),
                  ('Sallow caught by the threshold', S['flags'].get('sallowCaught')),
                  ('accusing Sallow: Not Established, and the Inquiry says why', S['ending'] == 'notest' and 'no better supported' in end),
                  ('the accusation is logged as a fallacy', 'fallacyfallacy' in S['notes']),
                  ('Hesk’s question still needs a lead (none here)', not S['clues'].get('t_hesk'))]
        print('trust', S['trust'], 'crowd', S['crowd'])
    elif which == 'T':
        r = Run('Q3T', pw=pw)
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog()
        r.js("(f) => { window.__LR.beginM2({ votePassed: true, proposal: 'act', rebuild: 'board' }, { trust: 7 }); const S = window.__LR.S; Object.assign(S.flags, f); S.done = true; S.ending = 'kept'; localStorage.setItem('lantern.save.v1', JSON.stringify(S)); }", M2_DONE)
        r.page.reload(); r.page.wait_for_timeout(500)
        label = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(400)
        endtxt = r.page.inner_text('#endBody')
        r.click('#endNext'); r.page.wait_for_timeout(300)
        intro = r.page.inner_text('#introText')
        for _ in range(4): r.click('#introNext'); r.page.wait_for_timeout(80)
        r.page.wait_for_timeout(600); r.plan = {}; r.dialog()
        st = r.js("() => [window.__LR.S.mission, window.__LR.S.map, window.__LR.S.history.m2.ending, window.__LR.S.history.m1.ending]")
        r.plan = {'m3.ione.hub': ['night', 'leave']}
        r.visit('ione', 'm3.ione.n2')
        r.visit('tdoor1', 'm3.door1'); door(r, 1, ['a', 'c'])
        r.page.reload(); r.page.wait_for_timeout(500); label2 = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(800)
        st2 = r.js("() => [window.__LR.S.mission, window.__LR.S.map, !!window.__LR.S.lg.door1]")
        through = r.js("() => window.__LR.walkTile(3, 3)")
        shut2 = r.js("() => window.__LR.walkTile(9, 3)")
        r.plan = {'m3.wyn.hub': ['ready'], 'm3.wyn.confirm': 'go', 'm3.c.2': 'concede'}
        r.js("() => window.__LR.walkTo('wyn')")
        t0 = time.time()
        while time.time() - t0 < 60:
            s = r.dstate()
            if s['open'] and s['id'] == 'm3.c.3': break
            if s['open'] and s['typing']: r.click('#dlgText')
            elif s['open'] and s['ch']:
                v = r.plan[s['id']]; c = v.pop(0) if isinstance(v, list) else v; r.choose(c, s['id'])
            elif s['open'] and s['next']: r.click('#dlgNext')
            elif not s['open']:
                if not r.js('() => window.__LR.walking()'): r.click('#talkBtn')
            r.page.wait_for_timeout(60)
        c_mid = r.S('S.crowd'); n_mid = r.S('Object.keys(S.notes).length')
        r.page.wait_for_timeout(600); r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(900)
        resumed = r.dstate()['id']; c_res = r.S('S.crowd')
        checks = [('finished Mission 2 offers its ending, naming the mission', label.startswith('See your ending') and 'Mission 2' in label),
                  ('Mission 2 end screen offers Mission 3', 'Promises in Writing' in endtxt and 'Go on to Mission 3' in endtxt),
                  ('Mission 3 intro plays', 'Inquiry into the Academy fire' in intro),
                  ('Mission 3 starts with Missions 1 and 2 archived', st[0] == 3 and st[1] == 'temple' and st[2] == 'kept' and st[3]),
                  ('reload keeps Mission 3 and the open door', label2.startswith('Continue as') and st2 == [3, 'temple', True]),
                  ('opened door lets you through; the next stays shut', through is not False and shut2 is False),
                  ('mid-Inquiry reload resumes at the Inquiry’s start, gains undone', resumed == 'm3.c.0' and c_res < c_mid)]
        print(st, st2, through, shut2, resumed, c_mid, c_res)
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
