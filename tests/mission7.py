"""Mission 7 playthroughs. Usage: python3 tests/mission7.py A|B|C|D|T
A: every claim heard, the budget board with a wrong try, honest with Oren, Hale's case stated at its strongest, accounts made public,
   the drains first -> What It Costs (Oren feels it, less for having been told)
B: a straw man of Hale, "do everything" -> Promises Unkept
C: a promise to Oren kept: the library first, honestly costed, after stating Hale's case -> The Long Memory
D: no steelman: a defensible plan the House won't carry -> Behind Closed Doors
T: the real hand-off from Mission 6's end screen, a reload after the budget board, a mid-House resume"""
import sys; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

def hist(m6finding='answered', trust=6, public=True):
    return {'m1': {'flags': {'proposal': 'act', 'rebuild': 'board'}, 'clues': [], 'ending': 'clear', 'trust': 7, 'picked': {}},
            'm2': {'flags': {'ruling': 'guild', 'levyShown': True}, 'clues': [], 'ending': 'kept', 'trust': 7, 'picked': {}},
            'm3': {'flags': {'finding': 'open'}, 'clues': [], 'ending': 'open', 'trust': 7, 'picked': {}},
            'm4': {'flags': {'finding': 'withdrawn'}, 'clues': [], 'ending': 'withdrawn', 'trust': 7, 'picked': {}},
            'm5': {'flags': {'finding': 'sound'}, 'clues': [], 'ending': 'sound', 'trust': 7, 'picked': {}},
            'm6': {'flags': {'finding': m6finding, 'eudoraPublic': public}, 'clues': [], 'ending': m6finding, 'trust': trust, 'picked': {}}}

def boot(r, h, extra=None):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()
    r.js("(a) => window.__LR.begin(7, a.hist, a.extra)", {'hist': h, 'extra': extra or {}})
    r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()

def hear_all(r):
    r.visit('tamsin7', 'm7.tamsin.1'); r.visit('sabine7', 'm7.sabine.1'); r.visit('gorran7', 'm7.gorran.1'); r.visit('warden7', 'm7.warden.1'); r.visit('hale7', 'm7.hale.1')

which = sys.argv[1]
with sync_playwright() as pw:
    if which == 'A':
        r = Run('Q7A', pw=pw)
        boot(r, hist('answered', 9), {'bond': 3})
        trust0 = r.S('S.trust')
        r.plan = {'m7.tess.hub': ['leave'], 'm7.quist.hub': ['board'], 'm7.oren.ask': 'honest', 'm7.tamsin.1': 'stake', 'm7.sallow.1': 'LAN:who', 'm7.pen.1': 'LAN:cost'}
        r.visit('tess7', 'm7.tess.hub'); r.visit('quist7', 'm7.quist.b'); m_budget = r.logic('budget', ['a', 'd', 'f'], ['b', 'a'])
        bond0 = r.S('S.bond')
        r.visit('tamsin7', 'm7.tamsin.s'); r.visit('sabine7', 'm7.sabine.1'); r.visit('gorran7', 'm7.gorran.1'); r.visit('warden7', 'm7.warden.1'); r.visit('hale7', 'm7.hale.1')
        r.visit('sallow7', 'm7.sallow.w'); r.visit('pen7', 'm7.pen.c')
        S0 = r.js('() => window.__LR.S')
        r.plan = {'m7.tess.hub': ['ready'], 'm7.tess.confirm': 'go', 'm7.c.2': 'EV:c_tax', 'm7.c.3s': 'steel', 'm7.c.3b': 'weigh', 'm7.c.4': 'EV:c_purse', 'm7.c.5': 'board', 'm7.c.6': 'health'}
        r.visit('tess7', 'm7.c.0')
        S, end = r.end_state(); log = r.log(); r.shot('end-m7')
        checks = [
            ('all six Mission 7 clues', len(S0['clueOrder']) == 6),
            ('budget wrong try: fifty over', 'fifty over' in m_budget),
            ('Oren asked after the board, and told the truth', S0['flags'].get('orenHonest') and 'm7.oren.h' in r.log()),
            ('Hale’s case stated at its strongest, and he says so', S['flags'].get('steelman') and 'm7.c.3h' in log),
            ('accounts made public', S['flags'].get('accountable')),
            ('new notes all earned', all(k in S['notes'] for k in ['steelman', 'tradeoff', 'accountable'])),
            ('finding: health, ending What It Costs', S['flags'].get('finding') == 'health' and 'What It Costs' in end),
            ('Oren feels it, but less for being told', S['bond'] == bond0 - 1),
            ('Mission 8 set up', 'Last Council' in end),
            ('offers Mission 8', 'Go on to Mission 8' in end),
            ('trust grew', S['trust'] > trust0),
        ]
        print('trust', trust0, '->', S['trust'], 'bond', bond0, '->', S['bond'], 'crowd', S['crowd'])
    elif which == 'B':
        r = Run('Q7B', pw=pw)
        boot(r, hist('clamor', 3, False))
        r.plan = {'m7.tess.hub': ['ready'], 'm7.tess.confirm': 'go', 'm7.quist.hub': ['leave'], 'm7.oren.ask': 'dodge',
                  'm7.c.2': 'attack', 'm7.c.3s': 'straw', 'm7.c.3b': 'library', 'm7.c.4': 'yes', 'm7.c.5': 'treasury', 'm7.c.6': 'both'}
        r.visit('quist7', 'm7.oren.d'); r.visit('tess7', 'm7.c.0')
        S, end = r.end_state(); log = r.log()
        checks = [('the straw man is called out', 'm7.c.3x' in log and 'straw' in S['notes']),
                  ('finding: unkept, ending Promises Unkept', S['flags'].get('finding') == 'unkept' and 'Promises Unkept' in end),
                  ('the borrowing shows up in the outcome', 'must repay a hundred and sixty-five' in end),
                  ('the library was funded, so Oren pays no cost', S['bond'] >= 0),
                  ('replay hints offered', 'If you play again' in end and 'version he’d sign' in end)]
        print('trust', S['trust'], 'crowd', S['crowd'])
    elif which == 'C':
        r = Run('Q7C', pw=pw)
        boot(r, hist('answered', 7), {'bond': 2})
        r.plan = {'m7.tess.hub': ['ready'], 'm7.tess.confirm': 'go', 'm7.quist.hub': ['board'], 'm7.oren.ask': 'promise', 'm7.tamsin.1': 'leave',
                  'm7.c.2': 'concede', 'm7.c.3s': 'steel', 'm7.c.3b': 'weigh', 'm7.c.4': 'LAN:cost', 'm7.c.5': 'board', 'm7.c.6': 'library'}
        r.visit('quist7', 'm7.quist.b'); r.logic('budget', ['a', 'd', 'f']); bond0 = r.S('S.bond')
        hear_all(r)
        r.visit('tess7', 'm7.c.0')
        S, end = r.end_state()
        checks = [('finding: library, ending The Long Memory', S['flags'].get('finding') == 'library' and 'The Long Memory' in end),
                  ('the risk named comes due, and the accounts help', 'one of Tamsin’s two drains cracked' in end and 'nobody fell sick' in end),
                  ('a kept promise costs Oren nothing', S['bond'] == bond0),
                  ('promising before weighing is still flagged in Looking back', S['refl'] and any('promised a conclusion' in x['t'] for x in S['refl']))]
        print('trust', S['trust'], 'crowd', S['crowd'], 'bond', bond0, S['bond'])
    elif which == 'D':
        r = Run('Q7D', pw=pw)
        boot(r, hist('unresolved', 4, False), {'bond': 1})
        r.plan = {'m7.tess.hub': ['ready'], 'm7.tess.confirm': 'go', 'm7.quist.hub': ['leave'], 'm7.oren.ask': 'dodge',
                  'm7.c.2': 'agree', 'm7.c.3s': 'weak', 'm7.c.3b': 'drains', 'm7.c.4': 'yes', 'm7.c.5': 'trust', 'm7.c.6': 'start'}
        r.visit('quist7', 'm7.oren.d'); r.visit('tess7', 'm7.c.0')
        S, end = r.end_state()
        checks = [('a fitting plan without the other side heard: Behind Closed Doors', S['flags'].get('finding') == 'deadlock' and 'Behind Closed Doors' in end),
                  ('Lowmarket noticed', 'Lowmarket noticed' in end)]
        print('trust', S['trust'], 'crowd', S['crowd'])
    elif which == 'T':
        r = Run('Q7T', pw=pw)
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog()
        h = hist()
        r.js("(h) => { window.__LR.begin(6, {m1: h.m1, m2: h.m2, m3: h.m3, m4: h.m4, m5: h.m5}, {}); const S = window.__LR.S; Object.assign(S.flags, { finding: 'answered', concl: 'proportion', introDone: true, logShown: true, clamorShown: true, lanternShown: true, eudoraPublic: true, foundEudora: true, eudoraRevised: true }); S.done = true; S.ending = 'answered'; localStorage.setItem('lantern.save.v1', JSON.stringify(S)); }", h)
        r.page.reload(); r.page.wait_for_timeout(500)
        label = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(400)
        endtxt = r.page.inner_text('#endBody')
        r.click('#endNext'); r.page.wait_for_timeout(300)
        intro = r.page.inner_text('#introText')
        for _ in range(3): r.click('#introNext'); r.page.wait_for_timeout(80)
        r.page.wait_for_timeout(600); r.plan = {}; r.dialog()
        st = r.js("() => [window.__LR.S.mission, window.__LR.S.map, window.__LR.S.history.m6.ending, window.__LR.S.history.m5.ending]")
        r.plan = {'m7.quist.hub': ['board'], 'm7.oren.ask': 'honest'}
        r.visit('quist7', 'm7.quist.b'); r.logic('budget', ['a', 'd', 'f'])
        r.page.reload(); r.page.wait_for_timeout(500); label2 = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(800)
        st2 = r.js("() => [window.__LR.S.mission, window.__LR.S.map, !!window.__LR.S.flags.budgetDone, !!window.__LR.S.flags.orenHonest]")
        r.js("() => window.__LR.walkTo('tess7')")
        got = r.court_until('m7.c.3', {'m7.tess.1': None, 'm7.tess.hub': ['ready'], 'm7.tess.confirm': 'go', 'm7.c.2': 'concede'})
        c_mid = r.S('S.crowd')
        r.page.wait_for_timeout(600); r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(900)
        resumed = r.dstate()['id']; c_res = r.S('S.crowd')
        checks = [('finished Mission 6 offers its ending, naming the mission', label.startswith('See your ending') and 'Mission 6' in label),
                  ('Mission 6 end screen offers Mission 7', 'As Far As It Goes' in endtxt and 'Go on to Mission 7' in endtxt),
                  ('Mission 7 intro plays', 'Common House' in intro),
                  ('Mission 7 starts with Missions 1–6 archived', st == [7, 'commonhouse', 'answered', 'sound']),
                  ('reload keeps Mission 7 and the board', label2.startswith('Continue as') and st2 == [7, 'commonhouse', True, True]),
                  ('mid-House reload resumes at the start, gains undone', got and resumed == 'm7.c.0' and c_res < c_mid)]
        print(st, st2, resumed, c_mid, c_res)
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
