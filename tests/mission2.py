"""Mission 2 playthroughs. Usage: python3 tests/mission2.py A|B|C|T|H|P
A: thorough best route (every clue, workbench, both purchases, the fire threads) -> Promises in Writing
B: weak reasoning, fair portrait denied, unfunded bid -> the court overrules you -> Sand and Hope
C: Tamsin's crew without the levy; the library pays -> The Library Waits (Oren's cost)
T: the real hand-off from Mission 1's end screen, reloads before and during Mission 2, a mid-hearing resume
H: Hale admitted his error in Mission 1; a fair portrait owned; partial and crowd-pleasing evidence at the hearing
P: the hearing's prerequisite, both bids read: with neither, with each one alone (guild first in one game, Marrow first in another),
   with a reload between the two, and then both. Tessaly won't open the hearing and Oren keeps pointing at the board until both are read."""
import sys, json; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

def boot(r, m1, extra):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()
    r.js("(a) => window.__LR.beginM2(a.m1, a.extra)", {'m1': m1, 'extra': extra})
    r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()

def workbench(r, wrong=True):
    assert 'workbench' in r.js("() => document.querySelector('#modal').className"), 'workbench not open'
    if wrong: r.click('.opts .choice[data-o="c"]'); r.page.wait_for_timeout(60)
    r.click('.opts .choice[data-o="a"]'); r.page.wait_for_timeout(80)
    r.click('.opts .choice[data-o="source"]'); r.page.wait_for_timeout(80)
    r.click('#wbDone'); r.page.wait_for_timeout(200); r.settle()

def court_end(r):
    r.page.wait_for_timeout(900)
    S = r.js('() => window.__LR.S')
    end = r.page.inner_text('#endBody') if r.js('() => window.__LR.screen') == 'end' else ''
    return S, end

def court_state(r):
    """Talk to Tessaly and note whether the hearing can be opened; back out without opening it."""
    r.js("() => window.__LR.walkTo('tessaly')")
    for _ in range(60):
        r.page.wait_for_timeout(100)
        if r.dstate()['open'] or not r.js('() => window.__LR.walking()'): break
    r.page.wait_for_timeout(250)
    if not r.dstate()['open']: r.click('#talkBtn'); r.page.wait_for_timeout(250)
    seen = set()
    for _ in range(40):
        st = r.dstate()
        if not st['open']: break
        if st['typing']: r.click('#dlgText'); continue
        cids = [c['cid'] for c in st['ch']]
        if st['id'] == 'm2.tess.hub': seen.update(cids); r.click('#dlgChoices button[data-cid="leave"]'); continue
        if cids: r.click(f'#dlgChoices button[data-cid="{cids[0] if cids[0] not in ("ready", "go") else "leave"}"]'); continue
        r.click('#dlgNext'); r.page.wait_for_timeout(30)
    r.settle()
    return {'ready': 'ready' in seen, 'notyet': 'notyet' in seen, 'hint': r.js('() => window.__LR.hintTarget().at'),
            'bids': r.js("() => [!!window.__LR.S.clues.q_lislebid, !!window.__LR.S.clues.q_marrowbid]"), 'hearing': r.js('() => !!window.__LR.S.hearing')}

def read_bid(r, which_bid):
    r.plan = {'m2.board': [which_bid, 'leave'] if which_bid else ['leave'], 'm2.bidL': 'back', 'm2.bidM': 'back'}
    r.visit('courtboard', 'm2.bidL' if which_bid == 'guild' else 'm2.bidM' if which_bid == 'marrow' else 'm2.board')

which = sys.argv[1]
with sync_playwright() as pw:
    if which == 'A':
        r = Run('QA', pw=pw)
        boot(r, {'votePassed': True, 'proposal': 'act', 'rebuild': 'board', 'promisedBoard': True, 'fennCorrected': True, 'page': True, 'invoice': True, 'eudoraCorrected': True}, {'trust': 8, 'bond': 2})
        r.plan = {
            'm2.tess.hub': ['rule', 'leave', 'ready'], 'm2.tess.confirm': 'go',
            'm2.board': ['guild', 'marrow', 'leave'], 'm2.bidL': ['LAN:catch', 'back'],
            'm2.lisle.hub': ['LAN:guar', 'air', 'trust', 'marrow', 'leave'], 'm2.lisle.g': 'clear', 'm2.lisle.x': 'field', 'm2.lisle.f': 'write', 'm2.lisle.s': 'check',
            'm2.marrow.hub': ['LAN:safe', 'how', 'plan', 'buy', 'leave'],
            'm2.odile.1': 'sick',
            'm2.tamsin.hub': ['cistern', 'estimate', 'fountain', 'crew', 'filter', 'leave'],
            'm2.voss.2': 'LAN:purses', 'm2.amb.1': 'levy',
            'm2.hale.2': 'LAN:third',
            'm2.brisk.1': ['LAN:which', 'buy', 'expose'],
            'm2.ines.hub': ['eudora', 'hollow', 'oil', 'leave'],
            'm2.dunn.1': 'twelve', 'm2.dunn.2': 'book',
            # the hearing
            'm2.c.2': 'EV:q_lislebid', 'm2.c.def': 'count', 'm2.c.3': 'EV:q_spring', 'm2.c.4': 'EV:q_marrowbid', 'm2.c.5': 'EV:q_filter',
            'm2.c.6c': 'test', 'm2.c.7a': 'correct', 'm2.c.7b': 'EV:q_tamsin', 'm2.c.7v': 'stake', 'm2.c.8': 'EV:q_levy', 'm2.c.9': 'split', 'm2.c.rec': 'guild',
        }
        r.visit('tessaly', 'm2.tess.rule')
        r.visit('courtboard', 'm2.bidM')
        r.visit('lisle', 'm2.lisle.w'); workbench(r)
        r.visit('marrow', 'm2.marrow.b')
        r.visit('odile', 'm2.odile.2')
        r.visit('tamsin', 'm2.tamsin.t')
        r.visit('voss', 'm2.voss.l')
        r.visit('amberly2', 'm2.levy')
        r.visit('hale2', 'm2.hale.t3')
        r.visit('brisk', 'm2.brisk.b')
        r.visit('ines', 'm2.ines.h')
        r.visit('brisk', 'm2.brisk.x')
        r.visit('dunn', 'm2.dunn.3')
        r.click('#lanternBtn'); r.page.wait_for_timeout(100)
        r.visit('owlsq', 'm2.owls'); r.visit('stone', 'm2.letter2')
        r.click('#lanternBtn')
        r.click('#journalBtn'); r.page.wait_for_timeout(150); r.shot('journal-m2'); jt = r.page.inner_text('#modalBody')
        r.click('.tab[data-tab="eudora"]'); r.page.wait_for_timeout(100); et = r.page.inner_text('#modalBody'); r.click('#modalClose')
        S0 = r.js('() => window.__LR.S')
        r.visit('tessaly', 'm2.c.0')
        S, end = court_end(r)
        r.shot('end-m2')
        checks = [
            ('all thirteen Mission 2 clues', len(S0['clueOrder']) == 13),
            ('both purchases made with Oren’s extra crown', S0['purse'] == 0 and S0['flags'].get('boughtFilter') and S0['clues'].get('q_label')),
            ('Mission 1 pages still in the journal', 'found in the burned archive alcove' in et.lower() and 'behind a stone at vale books' in et.lower()),
            ('workbench gave the gap', S0['clues'].get('q_gap') and S0['flags'].get('gapQuestion')),
            ('ruling: the guild, levy-funded', S['flags'].get('ruling') == 'guild' and not S['flags'].get('overruled')),
            ('ending Promises in Writing', S['ending'] == 'kept' and 'Promises in Writing' in end),
            ('straw man corrected with the actual proposal', 'straw' in S['notes'] and S['flags'].get('strawFixed')),
            ('new notes all earned', all(k in S['notes'] for k in ['define', 'hidden', 'expert', 'testimony', 'factvalue', 'straw', 'dilemma', 'misquote'])),
            ('Mission 1 notes reused with Mission 2 examples', all(k in S['notes'] for k in ['equivocation', 'popular', 'attack']) and any('guild' in x for x in S['notes']['equivocation'])),
            ('library intact', not S['flags'].get('libraryPostponed')),
            ('fire threads found', S['clues'].get('q_oil') and S['flags'].get('m2letter') and 'Temple' in end),
            ('Mission 1 record kept', S['history']['m1']['flags'].get('proposal') == 'act' and S['mission'] == 2),
            ('offers Mission 3', 'Go on to Mission 3' in end and 'not in this build yet' not in end),
            ('gallery convinced', S['crowd'] >= 80),
        ]
        print('crowd', S['crowd'], 'trust', S['trust'], 'ruling', S['flags'].get('ruling'))
    elif which == 'B':
        r = Run('QB', pw=pw)
        boot(r, {'votePassed': False, 'proposal': 'wait', 'rebuild': 'repair'}, {'trust': 2, 'bond': 0})
        r.plan = {'m2.tess.hub': ['ready'], 'm2.tess.confirm': 'go', 'm2.board': ['guild', 'marrow', 'leave'], 'm2.bidL': 'back',
                  'm2.c.2': 'praise', 'm2.c.3': 'accept', 'm2.c.4': 'laugh', 'm2.c.5': ['EV:q_marrowbid', 'trust'], 'm2.c.6c': 'jab', 'm2.c.7a': 'correct',
                  'm2.c.7b': 'hale', 'm2.c.8': 'make', 'm2.c.9': 'facts', 'm2.c.rec': 'asis'}
        r.visit('courtboard', 'm2.bidM')
        r.visit('tessaly', 'm2.c.0')
        S, end = court_end(r)
        checks = [('fair portrait denied costs trust', 'm2.c.7a' in r.log()),
                  ('the court overrules an unfunded bid', S['flags'].get('overruled') and S['flags'].get('ruling') == 'filters'),
                  ('ending Sand and Hope', S['ending'] == 'stopgap' and 'Sand and Hope' in end and 'ruled otherwise' in end),
                  ('a miss at Marrow’s claim logged', 'q_marrowbid' in (S['tried'].get('m2.c.5') or [])),
                  ('replay hints offered', 'If you play again' in end),
                  ('trust low', S['trust'] <= 1)]
        print('crowd', S['crowd'], 'trust', S['trust'])
    elif which == 'C':
        r = Run('QC', pw=pw)
        boot(r, {'votePassed': True, 'proposal': 'precaution', 'rebuild': 'academy', 'fennCorrected': True}, {'trust': 6, 'bond': 3})
        r.plan = {'m2.tess.hub': ['ready'], 'm2.tess.confirm': 'go', 'm2.board': ['guild', 'marrow', 'leave'], 'm2.bidL': 'back',
                  'm2.tamsin.hub': ['crew', 'leave'],
                  'm2.c.2': 'LAN:clean', 'm2.c.def': 'count', 'm2.c.3': 'accept', 'm2.c.4': 'EV:q_marrowbid', 'm2.c.5': 'LAN:which', 'm2.c.6c': 'exp',
                  'm2.c.7a': 'correct', 'm2.c.7b': 'EV:q_tamsin', 'm2.c.7v': 'stake', 'm2.c.8': 'library', 'm2.c.9': 'split', 'm2.c.rec': 'crew'}
        r.visit('courtboard', 'm2.bidM')
        r.visit('tamsin', 'm2.tamsin.w')
        bond0 = r.S('S.bond')
        r.visit('tessaly', 'm2.c.0')
        S, end = court_end(r)
        checks = [('library pays for the crew', S['flags'].get('ruling') == 'crewLib' and S['flags'].get('libraryPostponed')),
                  ('ending The Library Waits', S['ending'] == 'costly' and 'The Library Waits' in end),
                  ('Oren feels it', S['bond'] < bond0),
                  ('the portrait was a straw man and you corrected it', 'm2.c.7a' in r.log() and S['trust'] >= 6)]
        print('crowd', S['crowd'], 'trust', S['trust'], 'bond', bond0, '->', S['bond'])
    elif which == 'T':
        r = Run('QT', pw=pw)
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog()
        r.js("() => { const S = window.__LR.S; Object.assign(S.flags, { votePassed: true, proposal: 'cautious', rebuild: 'board', fennCorrected: true }); S.notes.trace = ['x']; S.noteOrder.push('trace'); S.done = true; S.ending = 'careful'; localStorage.setItem('lantern.save.v1', JSON.stringify(S)); }")
        r.page.reload(); r.page.wait_for_timeout(500)
        label = r.page.inner_text('#continueBtn')
        r.click('#continueBtn'); r.page.wait_for_timeout(400)
        endtxt = r.page.inner_text('#endBody')
        r.click('#endNext'); r.page.wait_for_timeout(300)
        intro = r.page.inner_text('#introText')
        for _ in range(4): r.click('#introNext'); r.page.wait_for_timeout(80)
        r.page.wait_for_timeout(600); r.plan = {}; r.dialog()
        st = r.js("() => [window.__LR.S.mission, window.__LR.S.map, window.__LR.S.history.m1.ending, window.__LR.S.notes.trace ? 1 : 0]")
        r.page.reload(); r.page.wait_for_timeout(500)
        label2 = r.page.inner_text('#continueBtn'); r.click('#continueBtn'); r.page.wait_for_timeout(800)
        st2 = r.js("() => [window.__LR.S.mission, window.__LR.S.map]")
        r.plan = {'m2.tess.hub': ['ready'], 'm2.tess.confirm': 'go', 'm2.board': ['guild', 'marrow', 'leave'], 'm2.bidL': 'back', 'm2.c.2': 'praise'}
        r.visit('courtboard', 'm2.bidM')
        r.js("() => window.__LR.walkTo('tessaly')")
        t0 = time.time()
        while time.time() - t0 < 60:
            s = r.dstate()
            if s['open'] and s['id'] == 'm2.c.3': break
            if s['open'] and s['typing']: r.click('#dlgText')
            elif s['open'] and s['ch']:
                v = r.plan[s['id']]; c = v.pop(0) if isinstance(v, list) else v; r.choose(c, s['id'])
            elif s['open'] and s['next']: r.click('#dlgNext')
            r.page.wait_for_timeout(60)
        c_mid = r.S('S.crowd')
        r.page.wait_for_timeout(600); r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(900)
        resumed = r.dstate()['id']; c_res = r.S('S.crowd')
        checks = [('finished Mission 1 offers its ending, naming the mission', label.startswith('See your ending') and 'Mission 1' in label and 'Go on to Mission 2' not in label),
                  ('Mission 1 end screen leads on', 'Careful Watch' in endtxt),
                  ('Mission 2 intro plays', 'Ten days after the hearing' in intro),
                  ('Mission 2 starts with Mission 1 archived and notes kept', st == [2, 'quarter', 'careful', 1]),
                  ('reload keeps Mission 2', label2.startswith('Continue as') and st2 == [2, 'quarter']),
                  ('mid-hearing reload resumes at the hearing’s start, gains undone', resumed == 'm2.c.0' and c_res < c_mid)]
        print(st, st2, resumed, c_mid, c_res)
    elif which == 'H':
        r = Run('QH', pw=pw)
        boot(r, {'votePassed': False, 'proposal': 'overreach', 'rebuild': 'board', 'halePromised': True}, {'trust': 4, 'bond': 1})
        r.plan = {'m2.tess.hub': ['ready'], 'm2.tess.confirm': 'go', 'm2.board': ['guild', 'marrow', 'leave'], 'm2.bidL': 'back',
                  'm2.marrow.hub': ['buy', 'leave'], 'm2.odile.1': 'works', 'm2.tamsin.hub': ['filter', 'leave'], 'm2.lisle.hub': ['trust', 'leave'], 'm2.lisle.f': 'write',
                  'm2.c.2': 'EV:q_filter', 'm2.c.def': 'perfect', 'm2.c.3': 'EV:q_gap', 'm2.c.4': 'EV:q_marrowbid', 'm2.c.5': ['EV:q_testimony', 'EV:q_filter'],
                  'm2.c.6c': 'test', 'm2.c.7a': 'own', 'm2.c.7b': 'LAN:third', 'm2.c.8': 'LAN:purses', 'm2.c.9': 'opinion', 'm2.c.rec': 'filters'}
        r.visit('courtboard', 'm2.bidM')
        r.visit('marrow', 'm2.marrow.b'); r.visit('odile', 'm2.odile.2'); r.visit('tamsin', 'm2.tamsin.t')
        r.visit('lisle', 'm2.lisle.w'); workbench(r, wrong=False)
        r.visit('tessaly', 'm2.c.0')
        S, end = court_end(r)
        log = r.log()
        checks = [('Brann says it; Hale corrects him', 'm2.c.6h' in log),
                  ('partial answers spoke and got pushback', all(x in log for x in ['p.m2.c.2.q_filter', 'p.m2.c.2.q_filter.r', 'p.m2.c.3.q_gap'])),
                  ('crowd-pleasing testimony still a miss', 'q_testimony' in (S['tried'].get('m2.c.5') or [])),
                  ('fair portrait owned', 'm2.c.7a' in log),
                  ('filters chosen and granted', S['flags'].get('ruling') == 'filters' and not S['flags'].get('overruled')),
                  ('ending Sand and Hope', S['ending'] == 'stopgap')]
        print('crowd', S['crowd'], 'trust', S['trust'])
    elif which == 'P':
        res = {}
        for first, second in (('guild', 'marrow'), ('marrow', 'guild')):
            r = Run('QP-' + first, pw=pw)
            boot(r, {'proposal': 'act', 'votePassed': True}, {})
            r.plan = {'m2.tess.1': None}
            st0 = court_state(r)                      # neither bid
            read_bid(r, first); st1 = court_state(r)  # one bid
            r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(900); r.settle()
            st2 = court_state(r)                      # still one bid after a reload
            n_log = len(r.log()); read_bid(r, second); oren = 'm2.oren.bids' in r.log()[n_log:] or 'm2.oren.bids' in r.log()
            st3 = court_state(r)                      # both
            res[first] = (st0, st1, st2, st3, oren)
            if first == 'guild': r_keep = r
            else: r.close()
        r = r_keep
        g, m_ = res['guild'], res['marrow']
        print(json.dumps(res)[:900])
        checks = []
        for k, (st0, st1, st2, st3, oren) in res.items():
            checks += [(f'[{k} first] neither bid: no hearing, Oren points at the board', not st0['ready'] and st0['notyet'] and st0['hint'] == 'courtboard' and st0['bids'] == [False, False]),
                       (f'[{k} first] one bid: still no hearing, still the board', not st1['ready'] and st1['hint'] == 'courtboard' and sum(st1['bids']) == 1),
                       (f'[{k} first] reload between bids keeps the one bid, still no hearing', not st2['ready'] and st2['bids'] == st1['bids']),
                       (f'[{k} first] both bids: Tessaly offers the hearing, Oren moves on, nothing opened yet', st3['ready'] and st3['hint'] != 'courtboard' and st3['bids'] == [True, True] and oren and not st3['hearing'])]
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
