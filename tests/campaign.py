"""Full campaign progression: one new game played from Mission 1 to the end of Mission 8 through the real end-screen hand-offs
("Go on to Mission N"), using each mission's thorough route, with a reload between missions. Slow: allow 40+ minutes.
Usage: python3 tests/campaign.py"""
import sys, time; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

def next_mission(r, n):
    end = r.page.inner_text('#endBody')
    assert f'Go on to Mission {n}' in end, f'no hand-off to Mission {n}'
    # a finished mission survives a reload before moving on
    r.page.reload(); r.page.wait_for_timeout(500)
    assert r.page.inner_text('#continueBtn').startswith('See your ending'), 'finished mission lost its ending after reload'
    r.click('#continueBtn'); r.page.wait_for_timeout(400)
    r.click('#endNext'); r.page.wait_for_timeout(300)
    r.click('#introSkip'); r.page.wait_for_timeout(700)
    r.plan = {}; r.dialog(); r.settle()
    assert r.js('() => window.__LR.S.mission') == n, f'did not start Mission {n}'
    return end

def m1(r):
    r.plan = {'intro.3': 'a', 'fenn.start': 'trace', 'sabine.ask': ['ledger', 'notsick', 'leave'], 'oren.miasma2': 'tentative', 'ludo.start': 'a', 'dell.start': 'test',
              'oren.rev.tentative': ['told', 'help'], 'tobin.2': 'a', 'fenn.back2': 'a', 'hollis.start': 'test', 'wren.2': 'b',
              'harbor.1': ['LAN:clarify', 'EV:firstcase'], 'harbor.2': ['doubt', 'test'], 'harbor.3': 'EV:water', 'harbor.4': 'correct',
              'hale.ready': 'go', 'hale.confirm': 'go', 'hear.1b': ['LAN:predict', 'concedeLog'], 'hear.2': 'EV:firstcase', 'hear.2n': 'posthoc', 'hear.3': 'EV:water',
              'hear.4': 'LAN:clarify', 'hear.4c': 'EV:log', 'hear.5': 'act', 'hear.6': 'board', 'rebuild': 'board', 'epi.closedC': 'limit'}
    r.dialog()
    r.visit('fenn', 'fenn.trace'); r.visit('sabine', 'sabine.ledger'); r.ledger(['street', 'water', 'day'])
    r.visit('sabine', 'sabine.notsick'); r.visit('ludo', 'ludo.2'); r.visit('dell', 'dell.2'); r.visit('tobin', 'tobin.3'); r.visit('fenn', 'fenn.back3')
    r.visit('hollis', 'hollis.3'); r.visit('wren', 'wren.3'); r.visit('saya', 'harbor.6')
    r.visit('stationdoor', 'station.locked'); r.page.wait_for_timeout(300)
    r.click('.valve[data-v="N"]'); r.click('.valve[data-v="W"]'); r.click('#lever'); r.click('#goIn'); r.page.wait_for_timeout(700); r.settle()
    r.click('#lanternBtn'); r.page.wait_for_timeout(200)
    r.visit('stain', 'stain.look'); r.visit('desk', 'log.5'); r.visit('roster', 'roster.look')
    r.js("() => window.__LR.walkTo('exit')")
    for _ in range(40):
        r.page.wait_for_timeout(250)
        if r.js('() => window.__LR.pos()')[2] == 'district': break
    r.click('#lanternBtn')
    r.visit('door', 'door.look'); r.page.wait_for_timeout(300); r.click('.opts .choice[data-o="a"]'); r.click('#goIn'); r.page.wait_for_timeout(300); r.dialog()
    r.click('#lanternBtn'); r.page.wait_for_timeout(100)
    r.visit('owls', 'owls.look'); r.visit('box', 'box.2'); r.visit('graffiti', 'graffiti.2')
    r.click('#lanternBtn')
    r.visit('hale', 'hear.0')
    r.page.wait_for_timeout(800)

def wb(r):
    r.click('.opts .choice[data-o="a"]'); r.page.wait_for_timeout(80); r.click('.opts .choice[data-o="source"]'); r.page.wait_for_timeout(80); r.click('#wbDone'); r.page.wait_for_timeout(200); r.settle()

def m2(r):
    r.plan = {'m2.tess.hub': ['rule', 'leave', 'ready'], 'm2.tess.confirm': 'go', 'm2.board': ['guild', 'marrow', 'leave'], 'm2.bidL': ['LAN:catch', 'back'],
              'm2.lisle.hub': ['LAN:guar', 'air', 'trust', 'marrow', 'leave'], 'm2.lisle.g': 'clear', 'm2.lisle.x': 'field', 'm2.lisle.f': 'write', 'm2.lisle.s': 'check',
              'm2.marrow.hub': ['LAN:safe', 'how', 'plan', 'buy', 'leave'], 'm2.odile.1': 'sick', 'm2.tamsin.hub': ['cistern', 'estimate', 'fountain', 'crew', 'filter', 'leave'],
              'm2.voss.2': 'LAN:purses', 'm2.amb.1': 'levy', 'm2.hale.2': 'LAN:third', 'm2.brisk.1': ['LAN:which', 'leave', 'expose'], 'm2.ines.hub': ['eudora', 'hollow', 'oil', 'leave'],
              'm2.dunn.1': 'twelve', 'm2.dunn.2': 'book',
              'm2.c.2': 'EV:q_lislebid', 'm2.c.def': 'count', 'm2.c.3': 'EV:q_spring', 'm2.c.4': 'EV:q_marrowbid', 'm2.c.5': 'EV:q_filter',
              'm2.c.6c': 'test', 'm2.c.7a': 'correct', 'm2.c.7b': 'EV:q_tamsin', 'm2.c.7v': 'stake', 'm2.c.8': 'EV:q_levy', 'm2.c.9': 'split', 'm2.c.rec': 'guild'}
    r.visit('tessaly', 'm2.tess.rule'); r.visit('courtboard', 'm2.bidM'); r.visit('lisle', 'm2.lisle.w'); wb(r)
    for ent, node in [('marrow', 'm2.marrow.b'), ('odile', 'm2.odile.2'), ('tamsin', 'm2.tamsin.t'), ('voss', 'm2.voss.l'), ('amberly2', 'm2.levy'), ('hale2', 'm2.hale.t3'),
                      ('brisk', 'm2.brisk.w'), ('ines', 'm2.ines.h'), ('brisk', 'm2.brisk.x'), ('dunn', 'm2.dunn.3')]:
        r.visit(ent, node)
    r.click('#lanternBtn'); r.page.wait_for_timeout(100); r.visit('owlsq', 'm2.owls'); r.visit('stone', 'm2.letter2'); r.click('#lanternBtn')
    r.visit('tessaly', 'm2.c.0'); r.page.wait_for_timeout(800)

def m3(r):
    r.plan = {'m3.wyn.hub': ['records', 'leave', 'ready'], 'm3.wyn.confirm': 'go', 'm3.ione.hub': ['night', 'quarrel', 'leave'], 'm3.sallow.hub': ['LAN:airtight', 'records', 'leave'],
              'm3.hesk.hub': ['rules', 'week', 'leave'], 'm3.c.2': 'concede', 'm3.c.3': 'EV:t_night', 'm3.c.4': 'EV:t_keys', 'm3.c.5': 'EV:t_dust', 'm3.c.6': 'proportion'}
    r.visit('wyn', 'm3.wyn.r'); r.visit('ione', 'm3.ione.q'); r.visit('sallow', 'm3.sallow.r'); r.visit('hesk', 'm3.hesk.w')
    r.visit('tdoor1', 'm3.door1'); r.logic('door1', ['a', 'c']); r.visit('tpage1', 'm3.page1')
    r.visit('tdoor2', 'm3.door2'); r.logic('door2', ['a', 'b']); r.visit('tpage2', 'm3.page2')
    r.visit('tdoor3', 'm3.door3'); r.logic('door3', ['ines']); r.visit('tpage3', 'm3.page3b')
    r.visit('tdoor4', 'm3.door4'); r.logic('door4', ['a'])
    r.click('#lanternBtn'); r.page.wait_for_timeout(100); r.visit('tdust', 'm3.dust'); r.click('#lanternBtn')
    r.visit('tkeys', 'm3.keys2'); r.visit('tnight', 'm3.night'); r.visit('torder', 'm3.oren.records')
    r.visit('wyn', 'm3.c.0'); r.page.wait_for_timeout(800)

def m4(r):
    r.plan = {'m4.quist.hub': ['orders', 'leave', 'ready'], 'm4.quist.confirm': 'go', 'm4.voss.hub': ['files', 'surplus', 'leave'], 'm4.voss.s': 'LAN:else', 'm4.pen.hub': ['saved', 'worry', 'leave'],
              'm4.c.2': 'EV:v_warden', 'm4.c.3': 'EV:v_minutes', 'm4.c.4': 'EV:v_yearbook', 'm4.c.5': 'EV:v_warden', 'm4.c.6': 'proportion'}
    r.visit('quist', 'm4.quist.o'); r.visit('voss4', 'm4.voss.e'); r.visit('penhallow', 'm4.pen.w'); r.visit('sabine4', 'm4.sabine.1')
    r.visit('corra', 'm4.watch2'); r.logic('watch', ['b']); r.visit('vlock1', 'm4.lock1'); r.logic('lockIf', ['a', 'c'])
    r.visit('vlock2', 'm4.lock2'); r.logic('lockOnly', ['a', 'c']); r.visit('vin2', 'm4.inner'); r.logic('inner', ['c', 'd'])
    for ent, node in [('vwarden', 'm4.warden'), ('vindex', 'm4.index'), ('vyear', 'm4.year2'), ('vminutes', 'm4.minutes'), ('vorder', 'm4.oren.order'), ('vorder9', 'm4.order9b'), ('veudora', 'm4.eudora2')]:
        r.visit(ent, node)
    r.visit('quist', 'm4.c.0'); r.page.wait_for_timeout(800)

def m5(r):
    r.plan = {'m5.tess.hub': ['leave', 'ready'], 'm5.tess.confirm': 'go', 'm5.garrow.1': 'LAN:where', 'm5.garrow.hub': ['dry', 'board', 'leave'], 'm5.garrow.d': 'LAN:else',
              'm5.bask.1': 'LAN:base', 'm5.oda.hub': ['read'], 'm5.gorran.hub': ['damp', 'leave'], 'm5.tansy.hub': ['week', 'test'],
              'm5.c.2': 'EV:d_sample', 'm5.c.3': 'EV:d_mill', 'm5.c.4': 'EV:d_test', 'm5.c.5': 'proportion'}
    r.visit('tess5', 'm5.tess.hub'); r.visit('garrow', 'm5.garrow.b'); r.visit('sampleboard', 'm5.board'); r.logic('sample', ['c', 'd'])
    r.visit('bask', 'm5.bask.b'); r.visit('oda', 'm5.oda.r'); r.logic('rate', ['b']); r.visit('gorran5', 'm5.gorran.d'); r.visit('tansy', 'm5.tansy.t'); r.logic('fairtest', ['a', 'b', 'c'])
    r.visit('tess5', 'm5.c.0'); r.page.wait_for_timeout(800)

def m6(r):
    r.plan = {'m6.wyn.hub': ['leave', 'ready'], 'm6.wyn.confirm': 'go', 'm6.mabry.hub': ['when', 'leave'], 'm6.log': 'LAN:ink', 'm6.warden.hub': ['report', 'found', 'board'],
              'm6.hale.1': 'check', 'm6.ione.hub': ['sources'], 'm6.ines.q': 'none', 'm6.eudora.hub': ['change', 'evidence', 'testify', 'leave'],
              'm6.c.2': 'EV:f_ink', 'm6.c.3': 'EV:f_watch', 'm6.c.4': 'EV:f_lantern', 'm6.c.5': 'proportion'}
    r.visit('wyn6', 'm6.wyn.hub'); r.visit('mabry', 'm6.mabry.w'); r.visit('mlog', 'm6.log.ink')
    r.visit('warden', 'm6.warden.b'); r.logic('fits', ['c', 'd']); r.visit('tull', 'm6.tull.1'); r.visit('hale6', 'm6.hale.c')
    r.visit('ione6', 'm6.ione.s'); r.logic('sources', ['b', 'd', 'f']); r.visit('ines6', 'm6.ines.f'); r.visit('eudora', 'm6.eudora.t')
    r.visit('wyn6', 'm6.c.0'); r.page.wait_for_timeout(800)

def m7(r):
    r.plan = {'m7.tess.hub': ['leave', 'ready'], 'm7.tess.confirm': 'go', 'm7.quist.hub': ['board'], 'm7.oren.ask': 'honest', 'm7.tamsin.1': 'stake', 'm7.sallow.1': 'LAN:who', 'm7.pen.1': 'LAN:cost',
              'm7.c.2': 'EV:c_tax', 'm7.c.3s': 'steel', 'm7.c.3b': 'weigh', 'm7.c.4': 'EV:c_purse', 'm7.c.5': 'board', 'm7.c.6': 'start'}
    r.visit('tess7', 'm7.tess.hub'); r.visit('quist7', 'm7.quist.b'); r.logic('budget', ['a', 'd', 'f'])
    for ent, node in [('tamsin7', 'm7.tamsin.s'), ('sabine7', 'm7.sabine.1'), ('gorran7', 'm7.gorran.1'), ('warden7', 'm7.warden.1'), ('hale7', 'm7.hale.1'), ('sallow7', 'm7.sallow.w'), ('pen7', 'm7.pen.c')]:
        r.visit(ent, node)
    r.visit('tess7', 'm7.c.0'); r.page.wait_for_timeout(800)

def m8(r):
    r.plan = {'m8.tess.hub': ['leave', 'ready'], 'm8.tess.confirm': 'go', 'm8.hale.1': 'why', 'm8.eudora.hub': ['board'],
              'm8.c.2': 'concedeEv', 'm8.c.3': 'EV:l_plan', 'm8.c.4': 'EV:l_masters', 'm8.c.5': 'EV:l_record', 'm8.c.6': 'reform'}
    r.visit('tess8', 'm8.oren.log'); r.visit('hale8', 'm8.hale.w'); r.visit('ione8', 'm8.ione.1')
    r.visit('eudora8', 'm8.eudora.b'); r.logic('lesson', ['a', 'c'])
    for ent, node in [('wyn8', 'm8.wyn.1'), ('sabine8', 'm8.sabine.1'), ('quist8', 'm8.quist.1')]:
        r.visit(ent, node)
    r.visit('tess8', 'm8.c.0'); r.page.wait_for_timeout(800)

with sync_playwright() as pw:
    r = Run('CAMPAIGN', pw=pw)
    t0 = time.time(); ends = {}; times = {}
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    for n, play in enumerate([m1, m2, m3, m4, m5, m6, m7, m8], start=1):
        t1 = time.time()
        if n > 1: ends[n - 1] = next_mission(r, n)
        play(r)
        assert r.js('() => window.__LR.screen') == 'end', f'Mission {n} did not reach its end screen'
        times[n] = round(time.time() - t1)
        print(f'Mission {n} done in {times[n]}s, ending', r.js('() => window.__LR.S.ending'), flush=True)
    final = r.page.inner_text('#endBody'); S = r.js('() => window.__LR.S')
    r.shot('campaign-end')
    r.page.reload(); r.page.wait_for_timeout(500); label = r.page.inner_text('#continueBtn'); sub = r.page.inner_text('.tsub')
    r.click('#continueBtn'); r.page.wait_for_timeout(400); again = r.page.inner_text('#endBody')
    H = S['history']
    want = {'m1': 'clear', 'm2': 'kept', 'm3': 'open', 'm4': 'withdrawn', 'm5': 'sound', 'm6': 'answered', 'm7': 'start'}
    checks = [
        ('all eight missions played through real hand-offs', len(times) == 8 and S['mission'] == 8),
        ('every earlier ending recorded as played', all(H.get(k, {}).get('ending') == v for k, v in want.items())),
        ('final ending: The Lantern Passed On, Hale joins', S['ending'] == 'open' and 'The Lantern Passed On' in final and 'Hale votes with it' in final),
        ('campaign record: seven of seven', 'Across the campaign, all seven earlier missions' in final),
        ('campaign complete, no further hand-off', 'The campaign is complete' in final and 'Go on to Mission' not in final),
        ('the finished campaign survives a reload', label.startswith('See your ending') and 'Mission 8' in label and 'The Lantern Passed On' in again),
        ('title screen names the whole campaign', sub.strip() == 'An Academy to explore, and a campaign in eight missions'),
        ('notebook carried the whole way', len(S['notes']) >= 40 and all(k in S['notes'] for k in ['trace', 'define', 'valid', 'forms', 'sample', 'reliable', 'steelman', 'hasty'])),
        ('Oren stayed with you', S['bond'] >= 1),
    ]
    print('times', times, 'total', round(time.time() - t0), 's', 'notes', len(S['notes']), 'trust', S['trust'], 'bond', S['bond'])
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
