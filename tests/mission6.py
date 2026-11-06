"""Mission 6 playthroughs. Usage: python3 tests/mission6.py A|B|C|T
A: thorough best route (the log under the lantern, the Warden, the Watch, Hale's roll checked, both boards with a wrong try, Eudora found, corrected and testifying) -> As Far As It Goes
B: straight to the Inquiry, the log taken as written, the Clamor blamed -> The Old Suspicion
C: Eudora found but deferred to; evidence shown; then arson alleged without evidence -> Smoke
T: the real hand-off from Mission 5's end screen, a reload after finding Eudora, a mid-Inquiry resume"""
import sys; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

def hist(m5finding='sound', trust=6):
    return {'m1': {'flags': {'proposal': 'act'}, 'clues': [], 'ending': 'clear', 'trust': 7, 'picked': {}},
            'm2': {'flags': {'ruling': 'guild', 'levyShown': True}, 'clues': [], 'ending': 'kept', 'trust': 7, 'picked': {}},
            'm3': {'flags': {'finding': 'open'}, 'clues': [], 'ending': 'open', 'trust': 7, 'picked': {}},
            'm4': {'flags': {'finding': 'withdrawn'}, 'clues': [], 'ending': 'withdrawn', 'trust': 7, 'picked': {}},
            'm5': {'flags': {'finding': m5finding}, 'clues': [], 'ending': m5finding, 'trust': trust, 'picked': {}}}

def boot(r, h, extra=None):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()
    r.js("(a) => window.__LR.begin(6, a.hist, a.extra)", {'hist': h, 'extra': extra or {}})
    r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()

which = sys.argv[1]
with sync_playwright() as pw:
    if which == 'A':
        r = Run('Q6A', pw=pw)
        boot(r, hist('sound', 9), {'bond': 2})
        trust0 = r.S('S.trust'); bond0 = r.S('S.bond')
        r.plan = {'m6.wyn.hub': ['leave'], 'm6.mabry.hub': ['when', 'leave'], 'm6.log': 'LAN:ink', 'm6.warden.hub': ['report', 'found', 'board'],
                  'm6.hale.1': 'check', 'm6.ione.hub': ['sources'], 'm6.ines.q': ['yes', 'none'],
                  'm6.eudora.hub': ['change', 'LAN:lan', 'evidence', 'testify', 'leave']}
        r.visit('wyn6', 'm6.wyn.hub'); r.visit('mabry', 'm6.mabry.w')
        r.click('#lanternBtn'); r.page.wait_for_timeout(80)
        r.visit('mlog', 'm6.log.ink')
        r.click('#lanternBtn')
        r.visit('nstair', 'm6.stair2')
        r.visit('warden', 'm6.warden.b'); m_fits = r.logic('fits', ['c', 'd'], ['a', 'c'])
        r.visit('tull', 'm6.tull.1'); r.visit('hale6', 'm6.hale.c')
        r.visit('ione6', 'm6.ione.s'); m_src = r.logic('sources', ['b', 'd', 'f'], ['a', 'b'])
        r.visit('ines6', 'm6.ines.wrong'); r.visit('ines6', 'm6.ines.f')
        r.visit('eudora', 'm6.eudora.t')
        r.click('#journalBtn'); r.page.wait_for_timeout(150); r.click('.tab[data-tab="eudora"]'); r.page.wait_for_timeout(100); pages = r.page.inner_text('#modalBody'); r.click('#modalClose')
        S0 = r.js('() => window.__LR.S')
        r.plan = {'m6.wyn.hub': ['ready'], 'm6.wyn.confirm': 'go', 'm6.c.2': 'EV:f_ink', 'm6.c.3': 'EV:f_watch', 'm6.c.4': 'EV:f_lantern', 'm6.c.5': 'proportion'}
        r.visit('wyn6', 'm6.c.0')
        S, end = r.end_state(); log = r.log(); r.shot('end-m6')
        checks = [
            ('all seven Mission 6 clues', len(S0['clueOrder']) == 7),
            ('both boards solved', S0['lg'].get('fits') and S0['lg'].get('sources')),
            ('fits wrong try: glass outward', 'no glass lay inside' in m_fits),
            ('sources wrong try: one source said twice', 'said twice' in m_src),
            ('Ines tests the Temple lesson, and a wrong answer is refused', 'm6.ines.wrong' in log and S0['flags'].get('foundEudora')),
            ('Eudora: asked what would change her mind, then shown it, then revised', S0['flags'].get('askedChange') and S0['flags'].get('eudoraRevised') and S0['flags'].get('eudoraTestifies')),
            ('Eudora’s revision on her own page', 'under her own name' in pages.lower() and 'fear do my reasoning' in pages),
            ('new notes all earned', all(k in S['notes'] for k in ['reliable', 'independent', 'alternatives', 'against'])),
            ('Eudora speaks at the Inquiry', 'm6.c.3e' in log and S['flags'].get('eudoraPublic')),
            ('finding: answered, ending As Far As It Goes', S['flags'].get('finding') == 'answered' and S['ending'] == 'answered' and 'As Far As It Goes' in end),
            ('no arson finding, Ione restored on no evidence against her', 'no finding of arson' in end and 'no evidence against Ione' in end),
            ('Mission 7 set up', 'Common House' in end),
            ('offers Mission 7', 'Go on to Mission 7' in end),
            ('trust and bond grew', S['trust'] > trust0 and S['bond'] > bond0),
            ('courtyard convinced', S['crowd'] >= 75),
        ]
        print('trust', trust0, '->', S['trust'], 'bond', bond0, '->', S['bond'], 'crowd', S['crowd'])
    elif which == 'B':
        r = Run('Q6B', pw=pw)
        boot(r, hist('banned', 2))
        r.plan = {'m6.wyn.hub': ['ready'], 'm6.wyn.confirm': 'go', 'm6.c.2': 'written', 'm6.c.3': 'agree', 'm6.c.4': 'ione', 'm6.c.5': 'clamor'}
        r.visit('wyn6', 'm6.c.0')
        S, end = r.end_state()
        checks = [('finding: the Clamor blamed, ending The Old Suspicion', S['flags'].get('finding') == 'clamor' and 'The Old Suspicion' in end),
                  ('Hale walks away from the council', 'stopped coming to the council' in end),
                  ('replay hints offered', 'If you play again' in end and 'lantern' in end.lower()),
                  ('trust very low', S['trust'] <= 1)]
        print('trust', S['trust'], 'crowd', S['crowd'])
    elif which == 'C':
        r = Run('Q6C', pw=pw)
        boot(r, hist('patched', 5))
        r.plan = {'m6.wyn.hub': ['ready'], 'm6.wyn.confirm': 'go', 'm6.warden.hub': ['report', 'leave'], 'm6.hale.1': 'trust', 'm6.ines.q': 'none',
                  'm6.eudora.hub': ['defer', 'blunt', 'leave'], 'm6.ione.hub': ['leave'],
                  'm6.c.2': 'EV:f_eudora', 'm6.c.3': ['EV:f_eudora', 'EV:f_roll'], 'm6.c.4': 'EV:f_register', 'm6.c.5': 'arson'}
        r.visit('warden', 'm6.warden.r'); r.visit('hale6', 'm6.hale.t'); r.visit('ines6', 'm6.ines.f')
        r.visit('eudora', 'm6.eudora.b'); r.visit('ione6', 'm6.ione.1')
        S0 = r.js('() => window.__LR.S')
        r.visit('wyn6', 'm6.c.0')
        S, end = r.end_state(); log = r.log()
        checks = [('deferring to Eudora costs bond', S0['bond'] < 3 and not S0['flags'].get('eudoraRevised')),
                  ('Eudora stays away from the Inquiry unless she agrees', not S['flags'].get('eudoraPublic')),
                  ('her fear counted as a miss, with no applause', 'f_eudora' in (S['tried'].get('m6.c.3') or [])),
                  ('Hale’s own roll is only partial', 'p.m6.c.3.f_roll.r' in log),
                  ('arson without evidence: Smoke, and the Inquiry won’t find it', S['ending'] == 'unresolved' and 'will not find arson without evidence' in end),
                  ('replay hint points at what would change Eudora’s mind', 'change her mind' in end)]
        print('trust', S['trust'], 'crowd', S['crowd'], 'bond', S0['bond'])
    elif which == 'T':
        r = Run('Q6T', pw=pw)
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog()
        h = hist()
        r.js("(h) => { window.__LR.begin(5, {m1: h.m1, m2: h.m2, m3: h.m3, m4: h.m4}, {}); const S = window.__LR.S; Object.assign(S.flags, { finding: 'sound', concl: 'proportion', introDone: true, sampleShown: true, rateShown: true, sampleDone: true }); S.done = true; S.ending = 'sound'; localStorage.setItem('lantern.save.v1', JSON.stringify(S)); }", h)
        r.page.reload(); r.page.wait_for_timeout(500)
        label = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(400)
        endtxt = r.page.inner_text('#endBody')
        r.click('#endNext'); r.page.wait_for_timeout(300)
        intro = r.page.inner_text('#introText')
        for _ in range(3): r.click('#introNext'); r.page.wait_for_timeout(80)
        r.page.wait_for_timeout(600); r.plan = {}; r.dialog()
        st = r.js("() => [window.__LR.S.mission, window.__LR.S.map, window.__LR.S.history.m5.ending, window.__LR.S.history.m4.ending]")
        r.plan = {'m6.ines.q': 'none'}
        r.visit('ines6', 'm6.ines.f')
        r.page.reload(); r.page.wait_for_timeout(500); label2 = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(800)
        st2 = r.js("() => [window.__LR.S.mission, window.__LR.S.map, !!window.__LR.S.flags.foundEudora, window.__LR.ents().includes('eudora')]")
        r.js("() => window.__LR.walkTo('wyn6')")
        got = r.court_until('m6.c.3', {'m6.wyn.hub': ['ready'], 'm6.wyn.confirm': 'go', 'm6.c.2': 'when'})
        c_mid = r.S('S.crowd')
        r.page.wait_for_timeout(600); r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(900)
        resumed = r.dstate()['id']; c_res = r.S('S.crowd')
        checks = [('finished Mission 5 offers its ending, naming the mission', label.startswith('See your ending') and 'Mission 5' in label),
                  ('Mission 5 end screen offers Mission 6', 'An Honest Count' in endtxt and 'Go on to Mission 6' in endtxt),
                  ('Mission 6 intro: Eudora’s note', 'I am safe' in intro),
                  ('Mission 6 starts with Missions 1–5 archived', st == [6, 'archive', 'sound', 'withdrawn']),
                  ('reload keeps Mission 6, and Eudora found', label2.startswith('Continue as') and st2 == [6, 'archive', True, True]),
                  ('mid-Inquiry reload resumes at the start, gains undone', got and resumed == 'm6.c.0' and c_res < c_mid)]
        print(st, st2, resumed, c_mid, c_res)
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
