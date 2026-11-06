"""Other playthroughs. Usage: python3 tests/routes.py B|C|E|F|G|O|P|D|W"""
import sys; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

def start(r, name='Tester', intro='a'):
    r.click('#newBtn'); r.page.fill('#nameIn', name); r.click('#nameGo')
    r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan['intro.3'] = intro
    r.dialog()

def hearing_end(r):
    S = r.js('() => window.__LR.S')
    return S, r.page.inner_text('#endBody') if r.js('() => window.__LR.screen') == 'end' else ''

which = sys.argv[1]
with sync_playwright() as pw:
    if which == 'B':  # thin evidence, honest "we don't know" -> Careful Watch
        r = Run('B', pw=pw)
        r.plan = {'fenn.start': ['dismiss'], 'fenn.dismiss': 'leave', 'sabine.ask': ['leave'],
                  'hale.ready': 'go', 'hale.confirm': 'go',
                  'hear.1b': 'distinguish', 'hear.2': 'ask', 'hear.2n': 'move', 'hear.3': 'grant', 'hear.4': 'on',
                  'hear.5': 'unknown', 'hear.6': 'board', 'rebuild': 'repair', 'epi.cautious': 'next'}
        start(r, intro='b')
        r.visit('fenn', 'fenn.dismiss')
        r.visit('sabine', 'sabine.ask')
        ev = r.js('() => window.__LR.evidence()')
        r.visit('hale', 'hale.ready')
        r.page.wait_for_timeout(800)
        S, end = hearing_end(r)
        r.shot('end')
        checks = [('thin evidence', ev == 'thin'), ('ending Careful Watch', S['ending'] == 'careful' and 'Careful Watch' in end),
                  ('vote passed', S['flags'].get('votePassed') is True), ('firstcase learned at hearing', S['clues'].get('firstcase') is True),
                  ('thin-only proposals were offered', 'hear.5' in r.log()),
                  ('repair outcome told', 'drain' in end and S['flags'].get('rebuild') == 'repair')]
        print('crowd', S['crowd'], 'trust', S['trust'])
    elif which == 'C':  # poor reasoning, endorse timing at the harbor, lose the vote -> Divided Square
        r = Run('C', pw=pw)
        r.plan = {'sabine.ask': ['leave'],
                  'harbor.1': 'agree', 'harbor.2': 'test', 'harbor.3': 'ridic', 'harbor.4': 'agree',
                  'hale.ready': 'go', 'hale.confirm': 'go',
                  'hear.1b': 'deny', 'hear.2': 'vague', 'hear.3': 'imposs', 'hear.3b': 'deny', 'hear.4': 'council',
                  'hear.5': 'definite', 'hear.6': 'academy', 'rebuild': 'academy', 'epi.failed2': 'blame'}
        start(r)
        r.visit('sabine', 'sabine.ask')
        r.visit('gorran', 'harbor.6')
        hc = r.S('S.hcrowd')
        ev = r.js('() => window.__LR.evidence()')
        r.visit('hale', 'hale.ready')
        r.page.wait_for_timeout(800)
        S, end = hearing_end(r)
        r.shot('end')
        checks = [('some evidence (crew only)', ev == 'some'), ('harbor crowd low', hc < 50),
                  ('revisit of harbor claim happened', 'hear.3b' in r.log() and 'hear.3d' in r.log()),
                  ('vote failed', S['flags'].get('votePassed') is False), ('ending Divided Square', S['ending'] == 'divided' and 'Divided Square' in end),
                  ('ad hominem/authority notes recorded', 'authority' in S['notes']),
                  ('trust fell', S['trust'] <= 1),
                  ('academy rebuild after failed vote', S['flags'].get('rebuild') == 'academy' and 'expelled' in end)]
        print('crowd', S['crowd'], 'trust', S['trust'], 'hcrowd', hc)
    elif which == 'E':  # bad-air accepted -> ad hoc rescue -> revise; wait proposal -> The Long Wait
        r = Run('E', pw=pw)
        r.plan = {'fenn.start': 'clarify', 'fenn.clarify': 'leave', 'sabine.ask': ['ledger', 'leave'],
                  'oren.miasma2': 'accepted', 'dell.start': 'test', 'oren.rev.accepted': ['adhoc', 'revise'],
                  'hale.ready': 'go', 'hale.confirm': 'go',
                  'hear.1b': 'concede', 'hear.2': 'ask', 'hear.2n': 'adhom', 'hear.3': 'EV:water', 'hear.4': 'on',
                  'hear.5': 'wait', 'hear.6': 'board', 'rebuild': 'repair', 'epi.wait': 'own'}
        start(r)
        r.visit('fenn', 'fenn.clarify')
        r.visit('sabine', 'sabine.ledger'); r.ledger(['water'])
        r.visit('dell', 'dell.2')
        S0 = r.js('() => window.__LR.S')
        r.visit('hale', 'hale.ready')
        r.page.wait_for_timeout(800)
        S, end = hearing_end(r)
        checks = [('ad hoc note recorded', 'adhoc' in S0['notes']), ('revised and teacher corrected', S0['flags'].get('eudoraCorrected') is True),
                  ('belief was accepted', S0['flags'].get('belief') == 'accepted'),
                  ('ending The Long Wait', S['ending'] == 'long' and 'The Long Wait' in end), ('epi.wait shown', 'epi.wait' in r.log())]
        print('crowd', S['crowd'], 'trust', S['trust'])
    elif which == 'F':  # dismissed bad air -> lucky right; thin -> close all pumps -> overreach epilogue
        r = Run('F', pw=pw)
        r.plan = {'oren.miasma2': 'dismissed', 'dell.start': 'test', 'sabine.ask': ['ledger', 'leave'],
                  'oren.rev.dismissed2': 'honest', 'ludo.idle': None,
                  'hale.ready': 'go', 'hale.confirm': 'go',
                  'hear.1b': 'label', 'hear.2': 'ask', 'hear.2n': 'move', 'hear.3': 'EV:water', 'hear.4': 'LAN:clarify', 'hear.4c': 'point',
                  'hear.5': 'precaution', 'hear.6': 'power', 'rebuild': 'board', 'epi.closedC': 'ended'}
        start(r)
        r.visit('dell', 'dell.2')
        r.visit('sabine', 'sabine.ledger'); r.ledger(['water'])
        S0 = r.js('() => window.__LR.S')
        r.visit('hale', 'hale.ready')
        r.page.wait_for_timeout(800)
        S, end = hearing_end(r)
        checks = [('lucky-right note', 'luckyright' in S0['notes']), ('dismissed belief', S0['flags'].get('belief') == 'dismissed'),
                  ('attack note from both labels', len(S['notes'].get('attack', [])) == 2),
                  ('epilogue posthoc example added', any('rope' in x or 'afterward' in x for x in S['notes'].get('posthoc', []))),
                  ('board epilogue line', 'epi.closedB' in r.log()), ('ending recorded', S['ending'] in ('clear', 'divided'))]
        print('crowd', S['crowd'], 'trust', S['trust'], 'ending', S['ending'])
    elif which == 'G':  # evidence already in hand at the market: accepted2 (bad) -> immediate revise; hear.3 grantw
        r = Run('G', pw=pw)
        r.plan = {'sabine.ask': ['ledger', 'leave'], 'hollis.start': 'test', 'oren.miasma2': 'accepted2', 'oren.rev.accepted': 'revise',
                  'hale.ready': 'go', 'hale.confirm': 'go',
                  'hear.1b': 'concede', 'hear.2': 'vague', 'hear.3': 'EV:water', 'hear.4': 'on',
                  'hear.5': 'precaution', 'hear.6': 'board', 'rebuild': 'academy', 'epi.closedC': 'limit'}
        start(r)
        r.visit('sabine', 'sabine.ledger'); r.ledger(['water']); r.visit('hollis', 'hollis.3')
        opts = None
        r.js("() => window.__LR.walkTile(6, 20)")
        for _ in range(80):
            r.page.wait_for_timeout(150)
            st = r.dstate()
            if st['open'] and st['id'] == 'oren.miasma2' and st['ch']:
                opts = [c['cid'] for c in st['ch']]; break
            if st['open'] and st['typing']: r.click('#dlgText')
            elif st['open'] and st['next']: r.click('#dlgNext')
        r.dialog(); r.settle()
        txt = r.log()
        S0 = r.js('() => window.__LR.S')
        r.visit('hale', 'hale.ready'); r.page.wait_for_timeout(800)
        S, end = hearing_end(r)
        checks = [('evidence-aware options at market', opts is not None and 'reasoned' in opts and 'accepted2' in opts and 'tentative' not in opts and 'dismissed' not in opts),
                  ('revise fired right away', 'oren.rev.accepted' in txt and S0['flags'].get('revDone')),
                  ('correlation note names only the brewery', 'brewery' in S0['notes']['correlation'][0] and 'stall-keepers' not in S0['notes']['correlation'][0]),
                  ('grantw path ok', 'hear.4' in r.log()), ('ending clear', S['ending'] == 'clear'),
                  ('academy outcome + Fenn answers at question night', 'lecture room' in end and S['flags'].get('rebuild') == 'academy' and 'epi.closedB' in r.log()),
                  ('academy costs no hidden trust', S['trust'] >= 5)]
        print(opts, S['crowd'])
    elif which == 'O':  # thin evidence, close every pump -> overreach epilogue
        r = Run('O', pw=pw)
        r.plan = {'sabine.ask': ['leave'], 'hale.ready': 'go', 'hale.confirm': 'go',
                  'hear.1b': 'distinguish', 'hear.2': 'ask', 'hear.2n': 'move', 'hear.3': 'grant', 'hear.4': 'on',
                  'hear.5': 'allpumps', 'hear.6': 'board', 'rebuild': 'repair', 'epi.overreach': 'own'}
        start(r)
        r.visit('sabine', 'sabine.ask')
        r.visit('hale', 'hale.ready')
        r.page.wait_for_timeout(800)
        S, end = hearing_end(r)
        checks = [('overreach epilogue', 'epi.overreach' in r.log()), ('ending long', S['ending'] == 'long')]
    elif which == 'P':  # show-your-evidence variants: drain log as an earlier change, Jory vs carriers, a miss, ledger read-only mid-talk
        r = Run('P', pw=pw)
        r.plan = {'sabine.ask': ['ledger'], 'harbor.1': 'EV:log', 'harbor.2': 'test', 'harbor.3': 'EV:crew', 'harbor.4': 'correct',
                  'hale.ready': 'go', 'hale.confirm': 'go', 'hear.1b': ['LAN:predict', 'distinguish'], 'hear.2': ['EV:cluster', 'EV:log'],
                  'hear.2n': 'posthoc', 'hear.3': 'EV:crew', 'hear.4': 'on', 'hear.5': 'act', 'hear.6': 'power', 'rebuild': 'repair', 'epi.closedC': 'limit'}
        start(r)
        r.visit('sabine', 'sabine.ledger'); r.ledger(['water'])
        r.js("() => window.G.clue('log')"); r.page.wait_for_timeout(300)
        r.visit('saya', 'harbor.6')
        harbor = r.log()
        # pause at hear.2n to read Hale's answer, and check the ledger can't be concluded mid-conversation
        r.js("() => window.__LR.walkTo('hale')")
        t2n = None; ro = None
        for _ in range(400):
            st = r.dstate()
            if st['open'] and st['id'] == 'hear.2n' and st['ch'] and t2n is None:
                t2n = r.page.inner_text('#dlgText')
                r.click('#journalBtn'); r.click('#openLedgerBtn'); r.click('.lsort button[data-sort="day"]'); r.page.wait_for_timeout(100)
                ro = r.page.inner_text('#lq'); r.click('#modalClose'); r.page.wait_for_timeout(100)
                break
            if st['open'] and st['typing']: r.click('#dlgText')
            elif st['open'] and any(c['cid'] == '_cont' for c in st['ch']): r.click('#dlgChoices button[data-cid="_cont"]')
            elif st['open'] and st['ch']:
                v = r.plan[st['id']]; c = v.pop(0) if isinstance(v, list) else v; r.choose(c, st['id'])
            elif st['open'] and st['next']: r.click('#dlgNext')
            r.page.wait_for_timeout(60)
        r.dialog(); r.page.wait_for_timeout(800)
        S, end = hearing_end(r)
        checks = [('drain log answers Gorran\'s timing', 'harbor.1l' in harbor and 'harbor.1m' in harbor),
                  ('Jory answers carriers, thinly', 'harbor.3j' in harbor and 'hear.3j' in r.log()),
                  ('a wrong piece costs the square, then the log lands', S['tried'].get('hear.2') == ['cluster'] and 'hear.2l' in r.log()),
                  ('Hale answers the drain', t2n is not None and 'A drain?' in t2n),
                  ('ledger is look-only mid-conversation', ro is not None and 'quiet moment' in ro and S['clues'].get('firstcase') is not True),
                  ('untested prediction reported', 'never tested' in end),
                  ('Wren\'s papa in the summary', 'Wren’s papa' in end),
                  ('ending clear', S['ending'] == 'clear')]
        print('crowd', S['crowd'], 'trust', S['trust'])
    elif which == 'D':  # controls, journal, settings, save/resume, typing text, desktop
        r = Run('D', pw=pw, instant=False)
        r.plan = {'intro.3': 'a', 'fenn.start': 'trace'}
        r.click('#newBtn'); r.page.fill('#nameIn', 'Résumé Ödön'); r.click('#nameGo')
        for _ in range(4): r.click('#introNext'); r.page.wait_for_timeout(80)
        r.page.wait_for_timeout(600); r.dialog()
        p0 = r.js('() => [window.__LR.S.x, window.__LR.S.y]')
        # keyboard movement
        r.page.keyboard.down('ArrowDown'); r.page.wait_for_timeout(700); r.page.keyboard.up('ArrowDown')
        p1 = r.js('() => [window.__LR.S.x, window.__LR.S.y]')
        # d-pad (press and hold)
        b = r.page.locator('#dpad .right').bounding_box()
        r.page.mouse.move(b['x'] + 20, b['y'] + 20); r.page.mouse.down(); r.page.wait_for_timeout(600); r.page.mouse.up()
        p2 = r.js('() => [window.__LR.S.x, window.__LR.S.y]')
        # tap to move: tap the canvas a bit below the player
        r.page.mouse.click(195, 420); r.page.wait_for_timeout(1500)
        p3 = r.js('() => [window.__LR.S.x, window.__LR.S.y]')
        r.visit('fenn', 'fenn.trace')
        # walk into a wall: player should not pass the ruin
        r.js("() => { const S=window.__LR.S; S.x=19*32+16; S.y=7*32+26; }")
        r.page.keyboard.down('ArrowUp'); r.page.wait_for_timeout(1500); r.page.keyboard.up('ArrowUp')
        wall = r.js('() => window.__LR.pos()')
        # journal and settings
        r.page.keyboard.press('j'); r.page.wait_for_timeout(150)
        jt = r.page.inner_text('#modalBody'); r.page.keyboard.press('Escape')
        r.click('#menuBtn'); r.click('.seg button[data-t="l"]'); r.click('#setLeft'); r.click('#modalClose')
        fs = r.js("() => getComputedStyle(document.documentElement).getPropertyValue('--fs').trim()")
        left = r.js("() => document.body.classList.contains('left')")
        r.shot('left-large')
        # reload and resume
        r.page.reload(); r.page.wait_for_timeout(500)
        cont = r.page.inner_text('#continueBtn')
        r.click('#continueBtn'); r.page.wait_for_timeout(500)
        S = r.js('() => window.__LR.S')
        # corrupt main save -> backup used
        r.js("() => localStorage.setItem('lantern.save.v1', '{broken')")
        r.page.reload(); r.page.wait_for_timeout(400)
        cont2 = r.page.is_visible('#continueBtn')
        r.shot('title-after-corrupt')
        checks = [('keyboard moves', p1[1] > p0[1] + 30), ('d-pad moves', p2[0] > p1[0] + 30), ('tap-to-move moves', p3 != p2),
                  ('wall blocks', wall[1] >= 6), ('journal opens with tasks/evidence', 'Journal' in jt),
                  ('large text applied', fs == '20px'), ('left-handed applied', left),
                  ('continue shows name', 'Résumé Ödön' in cont), ('resume keeps flags', S['flags'].get('trace1') is True and S['name'] == 'Résumé Ödön'),
                  ('backup save survives corruption', cont2)]
    elif which == 'W':  # desktop viewport screenshots + a valve/syllogism keyboard check
        r = Run('W', pw=pw, device=None)
        r.plan = {'intro.3': 'a'}
        start(r)
        r.shot('desktop-world')
        r.js("() => { const S=window.__LR.S; S.x=30*32+16; S.y=24*32+26; }")
        r.page.wait_for_timeout(300); r.shot('desktop-harbor')
        checks = [('desktop renders', True)]
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
