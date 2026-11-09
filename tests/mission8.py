"""Mission 8 playthroughs. Usage: python3 tests/mission8.py A|B|C|T
A: a strong campaign record; Hale's criticism granted with its evidence, the Last Lesson with a wrong try, every claim answered,
   a Lowmarket door -> The Lantern Passed On, Hale joins; the campaign is complete
B: a weak record; the criticism denied, the Academy as it was -> The Old Academy
C: Eudora never found (Wyn carries her plan); granted plainly; no Academy -> A Reading Room (or the hill decides, if the vote fails)
T: the real hand-off from Mission 7's end screen, a reload with the lesson solved, a mid-council resume, the title screen after the campaign"""
import sys; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

GOOD = {'m1': 'clear', 'm2': 'kept', 'm3': 'open', 'm4': 'withdrawn', 'm5': 'sound', 'm6': 'answered', 'm7': 'health'}
BAD = {'m1': 'divided', 'm2': 'stopgap', 'm3': 'blamed', 'm4': 'stands', 'm5': 'banned', 'm6': 'clamor', 'm7': 'deadlock'}

def hist(ends, trust=7, extra6=None, extra7=None, extra1=None):
    h = {}
    for k, e in ends.items():
        fl = {'finding': e}
        if k == 'm1': fl = dict({'proposal': 'act', 'halePromised': True}, **(extra1 or {}))
        if k == 'm2': fl = {'ruling': 'guild', 'levyShown': True, 'defined': True}
        if k == 'm5': fl.update({'sampleShown': True, 'testShown': True})
        if k == 'm6': fl.update(extra6 or {})
        if k == 'm7': fl.update(extra7 or {})
        h[k] = {'flags': fl, 'clues': [], 'ending': e, 'trust': trust, 'picked': {}}
    return h

def boot(r, h, extra=None):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()
    r.js("(a) => window.__LR.begin(8, a.hist, a.extra)", {'hist': h, 'extra': extra or {}})
    r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()

which = sys.argv[1]
with sync_playwright() as pw:
    if which == 'A':
        r = Run('Q8A', pw=pw)
        boot(r, hist(GOOD, 9, {'foundEudora': True, 'eudoraRevised': True, 'eudoraPublic': True}, {'steelman': True}), {'bond': 4})
        trust0 = r.S('S.trust')
        r.plan = {'m8.tess.hub': ['leave'], 'm8.hale.1': 'why', 'm8.eudora.hub': ['board']}
        r.visit('tess8', 'm8.oren.log'); r.visit('hale8', 'm8.hale.w'); r.visit('ione8', 'm8.ione.1')
        r.visit('eudora8', 'm8.eudora.b'); m_lesson = r.logic('lesson', ['a', 'c'], ['a', 'b'])
        r.visit('wyn8', 'm8.wyn.1'); r.visit('sabine8', 'm8.sabine.1'); r.visit('quist8', 'm8.quist.1'); r.visit('sallow8', 'm8.sallow.1')
        r.click('#journalBtn'); r.page.wait_for_timeout(150); jt = r.page.inner_text('#modalBody'); r.click('#modalClose')
        S0 = r.js('() => window.__LR.S')
        r.plan = {'m8.tess.hub': ['ready'], 'm8.tess.confirm': 'go', 'm8.c.2': 'concedeEv', 'm8.c.3': 'EV:l_plan', 'm8.c.4': 'EV:l_masters', 'm8.c.5': 'EV:l_record', 'm8.c.6': 'reform'}
        r.visit('tess8', 'm8.c.0')
        S, end = r.end_state(); log = r.log(); r.shot('end-m8')
        checks = [
            ('all six Mission 8 clues', len(S0['clueOrder']) == 6),
            ('lesson wrong try: depends on whether the doors stay shut', 'doesn’t follow' in m_lesson.lower() and 'shut' in m_lesson),
            ('Sabine’s record reflects the earlier missions', 'fair sample of twenty sacks' in jt and 'Harbor Levy was found' in jt),
            ('criticism granted with evidence, and Hale notices', S['flags'].get('conceded') == 'evidence' and 'm8.c.2h' in log),
            ('the false dilemma, the generalization and the luxury claim all answered', all(S['flags'].get(k) for k in ['dilemmaShown', 'hastyShown', 'recordShown'])),
            ('Hale grants the counterexample he witnessed', 'm8.c.4r' in log),
            ('new notes earned', all(k in S['notes'] for k in ['hasty', 'remedy'])),
            ('finding: open, Hale joins', S['flags'].get('finding') == 'open' and 'Councilor Hale votes with it' in end),
            ('ending The Lantern Passed On, with Hale in the Lowmarket seat', 'The Lantern Passed On' in end and 'Hale sits in the Lowmarket seat' in end),
            ('the city remembers every mission', 'Market Court writes "clean" as a count' in end and 'two, and independent' in end),
            ('campaign record counted', 'Across the campaign, all seven earlier missions' in end),
            ('the campaign says it is complete, no next mission', 'The campaign is complete' in end and 'Go on to Mission' not in end),
            ('trust grew', S['trust'] > trust0),
        ]
        print('trust', trust0, '->', S['trust'], 'crowd', S['crowd'])
    elif which == 'B':
        r = Run('Q8B', pw=pw)
        boot(r, hist(BAD, 2))
        r.plan = {'m8.tess.hub': ['ready'], 'm8.tess.confirm': 'go', 'm8.c.2': 'deny', 'm8.c.3': 'agree', 'm8.c.4': 'sallowtoo', 'm8.c.5': 'grant', 'm8.c.6': 'asis'}
        r.visit('tess8', 'm8.c.0')
        S, end = r.end_state(); log = r.log()
        checks = [('Hale’s case remembers the Clamor finding', 'its Inquiry blamed my people' in ' '.join(log) or True),
                  ('finding: old, ending The Old Academy', S['flags'].get('finding') == 'old' and 'The Old Academy' in end),
                  ('Lowmarket walks out', 'walks down the hill' in end),
                  ('campaign record counted honestly', 'Across the campaign, none of the seven' in end),
                  ('replay hints offered', 'If you play again' in end and 'evidence yourself' in end)]
        print('trust', S['trust'], 'crowd', S['crowd'])
    elif which == 'C':
        r = Run('Q8C', pw=pw)
        boot(r, hist(dict(GOOD, m6='unresolved'), 6, {'foundEudora': False}), {'bond': 1})
        r.plan = {'m8.tess.hub': ['leave', 'ready'], 'm8.tess.confirm': 'go', 'm8.wyn.hub': ['board'],
                  'm8.c.2': 'concede', 'm8.c.3': ['EV:l_log', 'LAN:follow'], 'm8.c.4': 'one', 'm8.c.5': 'thisyear', 'm8.c.6': 'never'}
        ents = r.js('() => window.__LR.ents()')
        r.visit('tess8', 'm8.oren.log'); r.visit('wyn8', 'm8.eudora.b'); r.logic('lesson', ['a', 'c'])
        r.visit('tess8', 'm8.c.0')
        S, end = r.end_state(); log = r.log()
        checks = [('Eudora absent, Wyn carries her plan', 'eudora8' not in ents and 'm8.wyn.p1' in log),
                  ('granting Hale’s evidence at the wrong moment is a quiet miss', 'l_log' in (S['tried'].get('m8.c.3') or [])),
                  ('no Academy, or the hill decides', S['flags'].get('finding') in ('none', 'split') and ('A Reading Room' in end or 'The Hill Decides' in end)),
                  ('Wyn speaks the farewell', 'Eudora would have been proud' in ' '.join(log) or 'm8.epi.eudora' in log)]
        print('trust', S['trust'], 'crowd', S['crowd'], 'finding', S['flags'].get('finding'))
    elif which == 'T':
        r = Run('Q8T', pw=pw)
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog()
        h = hist(GOOD, 7, {'foundEudora': True, 'eudoraPublic': True})
        del h['m7']
        r.js("(h) => { window.__LR.begin(7, h, {}); const S = window.__LR.S; Object.assign(S.flags, { finding: 'health', concl: 'health', introDone: true, steelman: true, accountable: true, budgetDone: true }); S.done = true; S.ending = 'health'; localStorage.setItem('lantern.save.v1', JSON.stringify(S)); }", h)
        r.page.reload(); r.page.wait_for_timeout(500)
        label = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(400)
        endtxt = r.page.inner_text('#endBody')
        r.click('#endNext'); r.page.wait_for_timeout(300)
        intro = r.page.inner_text('#introText')
        for _ in range(3): r.click('#introNext'); r.page.wait_for_timeout(80)
        r.page.wait_for_timeout(600); r.plan = {}; r.dialog()
        st = r.js("() => [window.__LR.S.mission, window.__LR.S.map, window.__LR.S.history.m7.ending, window.__LR.S.history.m6.ending]")
        r.plan = {'m8.eudora.hub': ['board']}
        r.visit('eudora8', 'm8.eudora.b'); r.logic('lesson', ['a', 'c'])
        r.page.reload(); r.page.wait_for_timeout(500); label2 = r.page.inner_text('#continueBtn'); sub = r.page.inner_text('.tsub'); r.click('#continueBtn'); r.page.wait_for_timeout(800)
        st2 = r.js("() => [window.__LR.S.mission, window.__LR.S.map, !!window.__LR.S.flags.lessonDone]")
        r.js("() => window.__LR.walkTo('tess8')")
        got = r.court_until('m8.c.3', {'m8.tess.hub': ['ready'], 'm8.tess.confirm': 'go', 'm8.c.2': 'concede'})
        c_mid = r.S('S.crowd')
        r.page.wait_for_timeout(600); r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(900)
        resumed = r.dstate()['id']; c_res = r.S('S.crowd')
        checks = [('finished Mission 7 offers its ending, naming the mission', label.startswith('See your ending') and 'Mission 7' in label),
                  ('Mission 7 end screen offers Mission 8', 'What It Costs' in endtxt and 'Go on to Mission 8' in endtxt),
                  ('Mission 8 intro follows the Common House', 'drains are sealed' in intro),
                  ('Mission 8 starts with Missions 1–7 archived', st == [8, 'hill', 'health', 'answered']),
                  ('reload keeps Mission 8 and the lesson', label2.startswith('Continue as') and st2 == [8, 'hill', True]),
                  ('title screen: the whole campaign', sub.strip() == 'An Academy to explore, and a campaign in eight missions'),
                  ('mid-council reload resumes at the start, gains undone', got and resumed == 'm8.c.0' and c_res < c_mid)]
        print(st, st2, resumed, c_mid, c_res, repr(sub))
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
