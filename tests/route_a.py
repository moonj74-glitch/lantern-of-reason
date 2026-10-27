"""Route A: thorough, best-reasoning playthrough. Every clue, both secrets, tentative->help revise, strong evidence, The Rope Goes Up."""
import sys; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

with sync_playwright() as pw:
    r = Run('A', pw=pw)
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo')
    r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {
        'intro.3': 'a',
        'fenn.start': 'trace',
        'sabine.ask': ['ledger', 'notsick', 'leave'],
        'oren.miasma2': 'tentative',
        'ludo.start': 'a',
        'dell.start': 'test',
        'oren.rev.tentative': ['told', 'help'],
        'tobin.2': 'a',
        'fenn.back2': 'a',
        'hollis.start': 'test',
        'wren.2': 'b',
        'harbor.1': ['LAN:clarify', 'EV:firstcase'],
        'harbor.2': ['doubt', 'test'],
        'harbor.3': ['EV:rumor', 'EV:water'],
        'harbor.4': 'correct',
        'hale.ready': 'go', 'hale.confirm': 'go',
        'hear.1b': ['LAN:predict', 'concedeLog'], 'hear.2': 'EV:firstcase', 'hear.2n': 'posthoc', 'hear.3': 'EV:water',
        'hear.4': 'LAN:clarify', 'hear.4c': 'EV:log', 'hear.5': 'act', 'hear.6': 'board', 'rebuild': 'board', 'epi.closedC': 'limit',
    }
    r.dialog()
    r.visit('fenn', 'fenn.trace')
    nocard = 'fenn.trace' in r.log() and r.S('S.refl.length') >= 1 and r.js("() => document.querySelector('#journalBtn').classList.contains('badge')")
    r.visit('sabine', 'sabine.ledger')
    r.shot('ledger-open')
    r.click('.lsort button[data-sort="water"]'); r.page.wait_for_timeout(700); r.shot('ledger-water')
    r.ledger(['street', 'water', 'day'], wrong={'water': 'none', 'day': 'after'})
    ledger_ok = r.S('S.clues.water === true && S.clues.firstcase === true && S.flags.knowsStation === true && !!S.notes.apart')
    r.visit('sabine', 'sabine.notsick')
    r.visit('ludo', 'ludo.2')          # passes into the fish market -> Oren's bad-air idea
    log = r.log()
    assert 'oren.miasma2' in log, 'miasma trigger did not fire'
    r.visit('dell', 'dell.2')          # stall keepers healthy -> revise moment
    assert 'oren.rev.help' in r.log(), 'revise moment did not run'
    r.visit('tobin', 'tobin.3')
    r.visit('fenn', 'fenn.back3')
    r.visit('hollis', 'hollis.3')
    r.visit('wren', 'wren.3')
    r.shot('harbor-before')
    r.visit('saya', 'harbor.6')
    harbor_miss = r.S("(S.tried['harbor.3'] || []).join(',')")
    # waterworks puzzle
    r.visit('stationdoor', 'station.locked')
    r.page.wait_for_timeout(300)
    assert r.dstate()['modal'], 'valve puzzle did not open'
    r.shot('valves')
    r.click('.valve[data-v="W"]'); r.click('.valve[data-v="E"]'); r.click('#lever')
    assert 'Rule 2' in r.page.inner_text('#modalBody')
    r.click('.valve[data-v="N"]'); r.click('#lever')
    assert 'Rule 1' in r.page.inner_text('#modalBody')
    assert r.page.locator('.hint').count() == 1, 'hint should appear after two failures'
    r.click('.valve[data-v="E"]'); r.click('#lever')
    r.click('#goIn'); r.page.wait_for_timeout(700)
    r.settle()
    assert r.js('() => window.__LR.pos()')[2] == 'station'
    r.shot('station-dark')
    # without the lantern the stain stays hidden
    r.click('#lanternBtn'); r.page.wait_for_timeout(200)
    r.visit('stain', 'stain.look')
    r.shot('station-lantern')
    r.visit('desk', 'log.5')
    r.visit('roster', 'roster.look')
    print('before exit', r.js('() => [window.__LR.pos(), window.__LR.walking(), window.__LR.D]'))
    r.js("() => window.__LR.walkTo('exit')")
    for _ in range(30):
        r.page.wait_for_timeout(250)
        print(r.js("() => [window.__LR.pos(), window.__LR.walking(), Math.round(window.__LR.S.x), Math.round(window.__LR.S.y), !!window.__LR.D, document.querySelector('#modal').className]"))
        if r.js('() => window.__LR.pos()')[2] == 'district': break
    print('after exit', r.js('() => [window.__LR.pos(), window.__LR.walking(), window.__LR.D, window.__LR_log.slice(-3)]'))
    assert r.js('() => window.__LR.pos()')[2] == 'district', 'did not leave the station'
    # burned door syllogism
    r.click('#lanternBtn')  # lower
    r.visit('door', 'door.look')
    r.page.wait_for_timeout(300)
    assert r.dstate()['modal'], 'syllogism did not open'
    r.click('.opts .choice[data-o="b"]')
    assert 'Too strong' in r.page.inner_text('#modalBody')
    r.click('.opts .choice[data-o="a"]'); r.click('#goIn'); r.page.wait_for_timeout(300)
    r.dialog()
    assert r.S('S.flags.page') is True
    # secret: owls need the lantern
    r.click('#lanternBtn'); r.page.wait_for_timeout(100)
    r.visit('owls', 'owls.look')
    r.visit('box', 'box.2')
    r.visit('graffiti', 'graffiti.2')
    r.click('#lanternBtn')
    r.shot('district-late')
    # journal
    r.click('#journalBtn'); r.page.wait_for_timeout(150); r.shot('journal-evidence')
    for t in ['notes', 'eudora', 'tasks']:
        r.click(f'.tab[data-tab="{t}"]'); r.page.wait_for_timeout(100); r.shot('journal-' + t)
    r.click('.tab[data-tab="back"]'); r.page.wait_for_timeout(100); r.shot('journal-back')
    backtxt = r.page.inner_text('#modalBody'); badge_after = r.js("() => document.querySelector('#journalBtn').classList.contains('badge')")
    r.click('.tab[data-tab="evidence"]'); evtxt = r.page.inner_text('#modalBody')
    r.click('#modalClose')
    ev = r.js('() => window.__LR.evidence()')
    clues = r.S('S.clueOrder.length')
    # hearing
    r.visit('hale', 'hear.0')
    r.shot('end-screen')
    endtxt = r.page.inner_text('#endBody')
    r.page.fill('#pt1', 'Hale assumed that because the sickness came after the ship, the ship caused it, but the first case came before the ship and the sick shared a pump.')
    r.click('#ptNext button[data-v="Yes"]'); r.click('#ptSave')
    saved = r.js("() => JSON.parse(localStorage.getItem('lantern.playtest.v1'))")
    S = r.js('() => window.__LR.S')
    checks = [
        ('evidence level strong before hearing', ev == 'strong'),
        ('all 10 clues found', clues == 10),
        ('ending The Rope Goes Up', S['ending'] == 'clear' and 'The Rope Goes Up' in endtxt),
        ('vote passed', S['flags'].get('votePassed') is True),
        ('both fire-mystery clues', S['flags'].get('page') and S['flags'].get('invoice')),
        ('teacher corrected', S['flags'].get('eudoraCorrected') is True),
        ('square >= 90', S['crowd'] >= 90),
        ('notes include posthoc, fallacyfallacy, equivocation, onlyif, syllogism, revise, concede, proportion',
         all(k in S['notes'] for k in ['posthoc', 'fallacyfallacy', 'equivocation', 'onlyif', 'syllogism', 'revise', 'concede', 'proportion'])),
        ('playtest answers saved', saved and saved['next'] == 'Yes' and 'first case' in saved['explain']),
        ('history note shown', 'John Snow' in endtxt),
        ('pacing log recorded', S.get('tm', {}).get('walk', 0) > 5 and S['tm']['talk'] > 5 and S['tm']['toHearing'] > 5 and S['tm']['tabs'].get('back', 0) >= 1),
        ('non-key choices show no card, logged to journal', nocard),
        ('Looking back tab lists choices', 'tracing the rumor' in backtxt.lower() and 'the hearing' not in backtxt.lower() and not badge_after),
        ('no counts in journal', ' of 10' not in evtxt and 'found' not in evtxt.split('Evidence')[-1][-12:]),
        ('no tallies on end screen', 'Moves that' not in endtxt and '/ 10' not in endtxt and 'What happened in Lowmarket' in endtxt),
        ('board line in epilogue', 'epi.closedB' in r.log() and 'epi.rb' in r.log()),
        ('ledger readings gave water, first case, apart note', ledger_ok),
        ('a wrong piece of evidence was tried once, then the right one', harbor_miss == 'rumor' and S['tm']['missed'] == 1 and S['tm']['shown'] >= 5),
        ('Hale held to his prediction', S['flags'].get('halePromised') is True and 'hear.1p' in r.log()),
        ('Hale personal moment shown', 'hale.2b' in r.log()),
        ('evidence answered at the hearing', all(x in r.log() for x in ['hear.2d', 'hear.3w', 'hear.4l'])),
        ('no replay hints after a thorough game', 'If you play again' not in endtxt),
    ]
    print('notes:', len(S['notes']), sorted(S['notes'])); print('crowd', S['crowd'], 'trust', S['trust'], 'stats', S['stats'])
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
