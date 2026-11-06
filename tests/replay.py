"""Replays and the campaign record. Usage: python3 tests/replay.py R|F|O
R: a campaign reaches Mission 4 through the real hand-off from Mission 3 (ending The Easy Answer). From the title, replay
   Mission 3: it starts from the snapshot taken when Mission 3 began; leave early and come back; reload mid-replay; finish
   it with a different ending. Throughout, the campaign save, its backup, the mission-entry snapshots and the campaign's
   playtest answers stay byte-for-byte unchanged, and the campaign continues in Mission 4 exactly as it was left.
F: the final screen lists all eight endings ("Your campaign"); replaying Mission 8 to a different ending labels its record
   as the replay's and leaves the campaign's Mission 8 ending as it was.
O: a save written by the frozen v0.5.0 build loads in this build: Continue resumes it, the notebook groups by mission,
   finished missions are listed but marked as not replayable (no snapshot), and the next hand-off takes a snapshot."""
import sys, os, json, pathlib; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *
import re as _re
EXPECT_VERSION = _re.search(r"const VERSION = '([^']+)'", (pathlib.Path(__file__).resolve().parent.parent / 'src/engine.js').read_text(encoding='utf-8')).group(1)

KEYS = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.starts.v1', 'lantern.playtest.v1']
def store(r): return r.js("(ks) => ks.map(k => localStorage.getItem(k))", KEYS)
def title_state(r):
    return r.js("""() => ({ cont: document.querySelector('#continueBtn').hidden ? null : document.querySelector('#continueBtn').innerText,
      replay: !document.querySelector('#replayBtn').hidden })""")
def to_title(r):
    r.click('#menuBtn'); r.page.wait_for_timeout(150); r.click('#toTitle'); r.page.wait_for_timeout(300)
def menu(r):
    r.click('#replayBtn'); r.page.wait_for_timeout(200)
    return r.js("""() => ({ text: document.querySelector('#modalBody').innerText,
      items: [...document.querySelectorAll('#modalBody .opts .choice')].map(b => ({ n: +b.dataset.n, on: !b.disabled, t: b.innerText })),
      cont: !!document.querySelector('#rpCont') })""")
def intro_through(r):
    first = r.page.inner_text('#introText')
    for _ in range(8):
        if r.js('() => window.__LR.screen') != 'intro': break
        r.click('#introNext'); r.page.wait_for_timeout(80)
    r.page.wait_for_timeout(600); r.plan = {}; r.dialog(); r.settle()
    return first

GOOD = {'m1': 'clear', 'm2': 'kept', 'm3': 'open', 'm4': 'withdrawn', 'm5': 'sound', 'm6': 'answered', 'm7': 'health'}
def hist(upto, ends=GOOD):
    h = {}
    for k, e in ends.items():
        if int(k[1:]) > upto: continue
        fl = {'finding': e}
        if k == 'm1': fl = {'proposal': 'act', 'invoice': True, 'page': True, 'doorOpen': True}
        if k == 'm2': fl = {'ruling': 'guild', 'rec': 'guild', 'levyShown': True, 'defined': True, 'm2letter': True, 'oilLead': True}
        if k == 'm6': fl.update({'foundEudora': True, 'eudoraRevised': True, 'eudoraPublic': True})
        h[k] = {'flags': fl, 'clues': ['q_oil'] if k == 'm2' else [], 'ending': e, 'trust': 7, 'picked': {}}
    return h

def new_game(r):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()

M3_WEAK = {'m3.wyn.hub': ['ready'], 'm3.wyn.confirm': 'go', 'm3.ione.hub': ['night', 'leave'],
           'm3.c.2': 'deny', 'm3.c.3': 'motive', 'm3.c.4': 'door', 'm3.c.5': 'defer', 'm3.c.6': 'innocent'}
M3_BEST = {'m3.wyn.hub': ['ready'], 'm3.wyn.confirm': 'go', 'm3.c.2': 'concede', 'm3.c.3': 'EV:t_night', 'm3.c.4': 'EV:t_keys', 'm3.c.5': 'EV:t_dust', 'm3.c.6': 'proportion'}

def m3_thorough(r):
    r.plan = {'m3.ione.hub': ['night', 'quarrel', 'leave'], 'm3.hesk.hub': ['rules', 'week', 'leave']}
    r.visit('ione', 'm3.ione.q'); r.visit('hesk', 'm3.hesk.w')
    for n in (1, 2, 3, 4):
        r.visit('tdoor%d' % n, 'm3.door%d' % n); r.logic('door%d' % n, r.js(f"() => window.__LR.answers('door{n}')"))
    r.click('#lanternBtn'); r.page.wait_for_timeout(100); r.visit('tdust', 'm3.dust'); r.click('#lanternBtn')
    r.visit('tkeys', 'm3.keys2'); r.visit('tnight', 'm3.night'); r.visit('torder', 'm3.oren.records')

which = sys.argv[1]
with sync_playwright() as pw:
    if which == 'R':
        r = Run('RPR', pw=pw)
        new_game(r)
        r.js("(h) => window.__LR.begin(3, h, {})", hist(2)); r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()
        notes_at_m3 = r.js('() => window.__LR.S.noteOrder.length')
        r.plan = dict(M3_WEAK); r.visit('ione', 'm3.ione.n2'); r.visit('wyn', 'm3.c.0')
        r.page.wait_for_timeout(900); end3 = r.page.inner_text('#endBody')
        r.click('#endNext'); r.page.wait_for_timeout(300); intro_through(r)
        r.plan = {'m4.quist.hub': ['leave']}; r.visit('quist', None)
        r.page.wait_for_timeout(500); r.js('() => window.__LR.S') ; r.page.evaluate('() => {}')
        to_title(r)
        camp = r.js('() => JSON.parse(localStorage.getItem("lantern.save.v1"))')
        # the title names the campaign's mission and offers replays (storage is captured after this reload, so the
        # campaign's own save on leaving the page is not mistaken for a replay writing it)
        r.page.reload(); r.page.wait_for_timeout(500); t0 = title_state(r); before = store(r)
        m0 = menu(r)
        # replay Mission 3
        r.click('#modalBody .opts .choice[data-n="3"]'); r.page.wait_for_timeout(300)
        first = intro_through(r)
        S1 = r.js('() => window.__LR.S'); tag = r.js("() => [document.querySelector('#rtag').hidden, document.querySelector('#rtag').innerText]")
        after_entry = store(r)
        # early exit after some progress, then reload and continue the replay
        r.plan = {'m3.wyn.hub': ['leave']}; r.visit('wyn', None)
        to_title(r); after_exit = store(r); t1 = title_state(r)
        r.page.reload(); r.page.wait_for_timeout(500)
        m1 = menu(r); r.click('#rpCont'); r.page.wait_for_timeout(800); r.plan = {}; r.settle()
        S2 = r.js('() => window.__LR.S')
        # finish the replay differently, with a reload in the middle of it
        m3_thorough(r)
        r.page.reload(); r.page.wait_for_timeout(500); menu(r); r.click('#rpCont'); r.page.wait_for_timeout(800); r.plan = {}; r.settle()
        S3 = r.js('() => window.__LR.S')
        r.plan = dict(M3_BEST); r.visit('wyn', 'm3.c.0'); r.page.wait_for_timeout(900)
        endR = r.page.inner_text('#endBody'); btnR = r.js("() => [!!document.querySelector('#endNext'), !!document.querySelector('#endTitle'), !!document.querySelector('#endAgain')]")
        r.page.fill('#pt1', 'replay answer'); r.click('#ptSave'); r.page.wait_for_timeout(100)
        after_done = store(r); prk = r.js("() => localStorage.getItem('lantern.playtest.replay.v1') || ''")
        # reload on the finished replay, then back to the title
        r.page.reload(); r.page.wait_for_timeout(500); m2 = menu(r); r.click('#rpCont'); r.page.wait_for_timeout(500)
        end_again = r.page.inner_text('#endBody') if r.js('() => window.__LR.screen') == 'end' else ''
        r.click('#endTitle'); r.page.wait_for_timeout(300)
        rkey_gone = r.js("() => localStorage.getItem('lantern.replay.v1') === null"); m3 = menu(r); r.click('#modalClose')
        # the campaign continues where it was
        r.click('#continueBtn'); r.page.wait_for_timeout(800); r.settle()
        S4 = r.js('() => window.__LR.S')
        diff = lambda a: [KEYS[i] for i in range(len(KEYS)) if a[i] != before[i]]
        print('menu', [(i['n'], i['on']) for i in m0['items']], '| changed after entry', diff(after_entry), 'exit', diff(after_exit), 'done', diff(after_done))
        print('end buttons', btnR, '| end text', endR[:200].replace('\n', ' / '))
        print('menu after', [(i['n'], i['on']) for i in m3['items']], m3['cont'])
        checks = [
            ('campaign reached Mission 4 by the real hand-off, Mission 3 ending The Easy Answer', 'The Easy Answer' in end3 and camp['mission'] == 4 and camp['history']['m3']['ending'] == 'blamed'),
            ('title names the campaign mission', t0['cont'] and 'Mission 4' in t0['cont'] and 'Truth Vaults' in t0['cont'] and t0['replay']),
            ('replay menu: labeled; 1 (new game) and 3 (real hand-in) replayable; 2 (no snapshot) marked unavailable', 'saved separately' in m0['text'] and [i['n'] for i in m0['items'] if i['on']] == [1, 3] and sorted(i['n'] for i in m0['items']) == [1, 2, 3] and 'Replay unavailable' in m0['text']),
            ('menu shows the campaign ending', 'The Easy Answer' in [i['t'] for i in m0['items'] if i['n'] == 3][0]),
            ('replay intro is labeled', first.startswith('Replay of Mission 3') and 'saved separately' in first),
            ('replay uses the Mission 3 entry context', S1['replay'] == 3 and S1['mission'] == 3 and sorted(S1['history'].keys()) == ['m1', 'm2'] and len(S1['noteOrder']) == notes_at_m3 and not S1['flags'].get('finding')),
            ('HUD shows the replay tag', tag[0] is False and 'Replay' in tag[1] and '3' in tag[1]),
            ('entering the replay changes no campaign storage', after_entry == before),
            ('early exit changes no campaign storage; title still offers the campaign', after_exit == before and t1['cont'] and 'Mission 4' in t1['cont']),
            ('reload: the replay continues where it was left', m1['cont'] and S2['replay'] == 3 and S2['flags'].get('metWyn')),
            ('second reload mid-replay keeps the replay progress', S3['replay'] == 3 and len(S3['clueOrder']) >= 5),
            ('replay ends with a different ending, labeled, without a hand-off', 'replay' in endR.lower().split('complete')[0] and 'A Door Left Open' in endR and btnR == [False, True, False] and 'This was a replay' in endR),
            ('finishing the replay changes no campaign storage; its playtest answers kept apart', after_done == before and 'replay answer' in prk),
            ('reload on a finished replay shows its ending again', 'A Door Left Open' in end_again),
            ('back to the title ends the replay; Mission 3 still replayable', rkey_gone and not m3['cont'] and [i['n'] for i in m3['items'] if i['on']] == [1, 3]),
            ('campaign continues in Mission 4 as left', S4['mission'] == 4 and not S4.get('replay') and S4['history']['m3']['ending'] == 'blamed' and S4['flags'].get('metQuist') and S4['noteOrder'] == camp['noteOrder']),
        ]
    elif which == 'F':
        r = Run('RPF', pw=pw)
        new_game(r)
        r.js("(h) => window.__LR.begin(8, h, {bond: 3})", hist(7)); r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()
        r.plan = {'m8.tess.hub': ['ready'], 'm8.tess.confirm': 'go', 'm8.c.2': 'deny', 'm8.c.3': 'agree', 'm8.c.4': 'sallowtoo', 'm8.c.5': 'grant', 'm8.c.6': 'asis'}
        r.visit('tess8', 'm8.c.0'); r.page.wait_for_timeout(900)
        endC = r.page.inner_text('#endBody'); rec = r.js("() => [...document.querySelectorAll('.happened.record li')].map(l => l.innerText)")
        r.page.reload(); r.page.wait_for_timeout(500); before = store(r); m = menu(r)
        r.click('#modalBody .opts .choice[data-n="8"]'); r.page.wait_for_timeout(300); intro_through(r)
        r.plan = {'m8.tess.hub': ['leave', 'ready'], 'm8.tess.confirm': 'go', 'm8.hale.1': 'why', 'm8.eudora.hub': ['board'], 'm8.c.2': 'concedeEv', 'm8.c.3': 'EV:l_plan', 'm8.c.4': 'EV:l_masters', 'm8.c.5': 'EV:l_record', 'm8.c.6': 'reform'}
        r.visit('tess8', 'm8.oren.log'); r.visit('hale8', None); r.visit('eudora8', 'm8.eudora.b'); r.logic('lesson', r.js("() => window.__LR.answers('lesson')"))
        r.visit('ione8', None); r.visit('wyn8', None); r.visit('sabine8', None); r.visit('quist8', None)
        r.visit('tess8', 'm8.c.0'); r.page.wait_for_timeout(900)
        endR = r.page.inner_text('#endBody'); after = store(r)
        camp = json.loads(after[0])
        checks = [
            ('final screen lists all eight endings', len(rec) == 8 and 'Your campaign' in endC and 'The Old Academy' in rec[7] and 'The Rope Goes Up' in rec[0] and 'What It Costs' in rec[6]),
            ('Mission 8 replayable from the title (and Mission 1, from the new game)', [i['n'] for i in m['items'] if i['on']] == [1, 8]),
            ('replay record is labeled as the replay’s, with the new ending', 'campaign record in this replay' in endR and 'The Lantern Passed On' in endR),
            ('campaign storage untouched by the replay', after == before and camp['ending'] == 'old'),
        ]
    elif which == 'O':
        r = Run('RPO', pw=pw)
        v050 = pathlib.Path(os.environ.get('LR_V050', '/tmp/claude-0/-home-user/fa273d94-5f58-5e2b-9f09-1bc9c87282e9/scratchpad/final050/index.html')).resolve().as_uri()
        r.page.goto(v050); r.page.wait_for_timeout(400)
        old_version = r.js('() => window.__LR.version')
        new_game(r)
        r.js("(h) => window.__LR.begin(3, h, {})", hist(2)); r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()
        r.plan = {'m3.ione.hub': ['night', 'leave']}; r.visit('ione', 'm3.ione.n2')
        r.page.wait_for_timeout(600)
        # an old save carries notes from earlier missions with no record of where each was learned (v0.5.0 didn't keep one)
        r.js("() => { const s = window.__LR.S; s.notes.trace = ['old example']; s.notes.define = []; s.noteOrder.push('trace', 'define'); delete s.noteMis; localStorage.setItem('lantern.save.v1', JSON.stringify(s)); }")
        old = r.js("() => [localStorage.getItem('lantern.save.v1'), localStorage.getItem('lantern.starts.v1')]")
        r.load()   # the current build, same browser storage
        new_version = r.js('() => window.__LR.version'); t = title_state(r); m = menu(r); r.click('#modalClose')
        r.click('#continueBtn'); r.page.wait_for_timeout(800); r.settle()
        S = r.js('() => window.__LR.S')
        r.click('#journalBtn'); r.page.wait_for_timeout(150); r.click('.tab[data-tab="notes"]'); r.page.wait_for_timeout(100); notes = r.page.inner_text('#modalBody'); r.click('#modalClose')
        r.plan = dict(M3_WEAK); r.visit('wyn', 'm3.c.0'); r.page.wait_for_timeout(900)
        r.click('#endNext'); r.page.wait_for_timeout(300); intro_through(r)
        snaps = r.js("() => Object.keys((JSON.parse(localStorage.getItem('lantern.starts.v1') || '{}').snaps) || {})")
        checks = [
            ('the old save came from v0.5.0, with no snapshots', old_version == '0.5.0' and old[0] and old[1] is None),
            ('this build is the version in src/engine.js (' + EXPECT_VERSION + ')', new_version == EXPECT_VERSION),
            ('title continues the old save and names its mission', t['cont'] and 'Mission 3' in t['cont']),
            ('finished missions listed but not replayable', m['items'] and not any(i['on'] for i in m['items']) and 'Replay unavailable' in m['text']),
            ('the old save resumes in Mission 3 with its progress', S['mission'] == 3 and S['flags'].get('metIone') is not None or S['clues'].get('t_ione')),
            ('notebook grouped by mission, old notes placed by where they belong', 'MISSION 1 · THE WELLS' in notes.upper() and 'MISSION 2 · THE MARKET OF PROMISES' in notes.upper() and notes.upper().index('MISSION 1') < notes.upper().index('MISSION 2')),
            ('the next hand-off takes a snapshot', snaps == ['4']),
        ]
    ok = report(r, checks)
    r.close(); sys.exit(0 if ok else 1)
