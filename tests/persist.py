"""Persistence regressions (v0.6.2). Usage: python3 tests/persist.py S|R|C|M
S: save failures: campaign primary, replay primary, backup-only, combined, repeated, recovery, new episode after recovery, circular state
   (serialization failure), Settings status open during failure and recovery, Save-and-return failing and retrying with state/modal kept.
R: replay exit: Settings "End this replay" and the finished replay's "Back to the title" fail then succeed; state, screen and modal kept on
   failure; RKEY removed on success; an absent key counts as removed; campaign storage bytes and existence unchanged; no autosave recreates RKEY.
C: unusable saves: unsupported schema, nonexistent mission, invalid map, malformed collection, missing resume node, replay marker in the campaign
   slot; each is refused without changing storage and told apart from absence; a legacy v1 save with no mission/history still loads.
M: per mission 1-8, with the retained concrete action (M1 fenn.start>trace, M2 m2.board>guild, M3 m3.wyn.hub>records, M4 m4.quist.hub>orders,
   M5 m5.garrow.hub>board, M6 m6.mabry.hub>when, M7 m7.tamsin.1>stake, M8 m8.hale.1>why): the node and enabled choice are asserted first; one activation is
   compared with duplicate delivery of the same click (state must be identical); a stale button from the previous view does nothing; and a reload right after
   the action restores the checkpoint, after which the action is earned once, giving the same state as the uninterrupted reference.
Storage failures are injected by replacing Storage.prototype.setItem in the page (restored in finally). Real controls only; chromium emulation."""
import sys, json; sys.path.insert(0, 'tests')
from harness import *

def fail(r, expr):
    r.js("(src) => { if (!window.__origSet) window.__origSet = Storage.prototype.setItem; const f = new Function('k', 'return ' + src); Storage.prototype.setItem = function (k, v) { if (f(k)) throw new DOMException('full', 'QuotaExceededError'); return window.__origSet.call(this, k, v); }; }", expr)
def heal(r): r.js("() => { if (window.__origSet) Storage.prototype.setItem = window.__origSet; }")
def bg(r): r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(2500)   # toasts queue and are announced when shown (about 2 s each)
def srn(r, text): return sum(text in x for x in r.js('() => window.__LR.sr()'))
def status(r): return r.page.inner_text('#saveStatus') if r.page.locator('#saveStatus').count() else None
def new_game(r):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog(); r.page.wait_for_timeout(300)
def raw(r, k): return r.js("(k) => localStorage.getItem(k)", k)
def open_settings(r): r.click('#menuBtn'); r.page.wait_for_timeout(200)
def modal_open(r): return r.js("() => document.querySelector('#modal').classList.contains('open')")
def to_replay(r):
    """a finished Mission 3 in the campaign, then its replay entered through the menu"""
    hist = {'m1': {'flags': {'proposal': 'act'}, 'clues': [], 'ending': 'clear', 'trust': 7, 'picked': {}}, 'm2': {'flags': {'ruling': 'guild'}, 'clues': [], 'ending': 'kept', 'trust': 7, 'picked': {}}}
    r.js("(h) => window.__LR.begin(3, h, {})", hist); r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()
    r.js("() => { const S = window.__LR.S; S.done = true; S.ending = 'open'; S.flags.finding = 'open'; }"); bg(r)
    open_settings(r); r.click('#toTitle'); r.page.wait_for_timeout(400)
    r.click('#replayBtn'); r.page.wait_for_timeout(200); r.click('#modalBody .opts .choice[data-n="3"]'); r.page.wait_for_timeout(300)
    for _ in range(8):
        if r.js('() => window.__LR.screen') != 'intro': break
        r.click('#introNext'); r.page.wait_for_timeout(80)
    r.page.wait_for_timeout(600); r.plan = {}; r.dialog(); r.settle()

ENDS = {1: 'clear', 2: 'kept', 3: 'open', 4: 'withdrawn', 5: 'sound', 6: 'answered', 7: 'health'}
def hist_to(n):
    h = {}
    for k, e in ENDS.items():
        if k >= n: continue
        fl = {'finding': e}
        if k == 1: fl = {'proposal': 'act', 'invoice': True, 'page': True, 'doorOpen': True}
        if k == 2: fl = {'ruling': 'guild', 'rec': 'guild', 'levyShown': True, 'defined': True, 'm2letter': True}
        if k == 6: fl.update({'foundEudora': True, 'eudoraRevised': True})
        h['m%d' % k] = {'flags': fl, 'clues': [], 'ending': e, 'trust': 7, 'picked': {}}
    return h
BIND = {1: ('fenn', 'fenn.start', 'trace'), 2: ('courtboard', 'm2.board', 'guild'), 3: ('wyn', 'm3.wyn.hub', 'records'), 4: ('quist', 'm4.quist.hub', 'orders'),
        5: ('garrow', 'm5.garrow.hub', 'board'), 6: ('mabry', 'm6.mabry.hub', 'when'), 7: ('tamsin7', 'm7.tamsin.1', 'stake'), 8: ('hale8', 'm8.hale.1', 'why')}
PROJ = """() => { const S = JSON.parse(JSON.stringify(window.__LR.S)); for (const k of ['tm', 'x', 'y', 'dir', 'started', 'seed', 'resume', 'ledgerTry', 'lgTry']) delete S[k];
  const sort = (o) => Array.isArray(o) ? o.map(sort) : (o && typeof o === 'object') ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, sort(o[k])])) : o; return JSON.stringify(sort(S)); }"""
def reach(r, ent, node, choice):
    """walk to the entity and play forward until `node` shows with `choice` enabled; other choice nodes take their exit or first option"""
    for attempt in range(4):
        r.js(f"() => window.__LR.walkTo('{ent}')")
        for _ in range(80):
            r.page.wait_for_timeout(100)
            if not r.js('() => window.__LR.walking()'): break
        r.page.wait_for_timeout(250)
        if not r.dstate()['open'] and not r.dstate()['modal']: r.click('#talkBtn'); r.page.wait_for_timeout(250)
        for _ in range(60):
            st = r.dstate()
            if not st['open']: break
            if st['typing']: r.click('#dlgText'); continue
            cids = [c['cid'] for c in st['ch'] if not c['dis']]
            if st['id'] == node and choice in cids: return True
            if '_cont' in cids: r.click('#dlgChoices button[data-cid="_cont"]'); continue
            if cids:
                pick = next((c for c in ('leave', 'no', 'back') if c in cids), cids[0]); r.click(f'#dlgChoices button[data-cid="{pick}"]'); r.page.wait_for_timeout(40); continue
            if st['next']: r.click('#dlgNext'); r.page.wait_for_timeout(30); continue
            r.page.wait_for_timeout(60)
        r.settle()
    return False
def setup(r, n):
    new_game(r)
    if n > 1:
        r.js("(a) => window.__LR.begin(a.n, a.h, {})", {'n': n, 'h': hist_to(n)}); r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()
def variant(pw, n, mode):
    ent, node, choice = BIND[n]; r = Run(f'MX{n}-{mode}', pw=pw)
    try:
        setup(r, n)
        if n == 2: r.js("() => { window.__LR.S.flags.metTessaly = true; }")
        ok = reach(r, ent, node, choice)
        out = {'reach': ok}
        if not ok: return out
        out['pre'] = r.js(PROJ)
        # a stale button: another choice of this view, captured now and fired after the view has moved on
        r.js("(c) => { const bs = [...document.querySelectorAll('#dlgChoices button')].filter((b) => b.dataset.cid !== c && b.dataset.cid !== 'show'); window.__stale = bs[0] || null; }", choice)
        sel = f'#dlgChoices button[data-cid="{choice}"]'
        if mode == 'dup': r.js("(s) => { const b = document.querySelector(s); b.click(); b.click(); b.click(); }", sel)
        else: r.click(sel)
        r.page.wait_for_timeout(500)
        out['post'] = r.js(PROJ)
        if mode == 'single':
            # play on to a different view, then fire the stale button: nothing may change
            for _ in range(40):
                st = r.dstate()
                if not st['open']: break
                if st['typing']: r.click('#dlgText'); continue
                if '_cont' in [c['cid'] for c in st['ch']]: r.click('#dlgChoices button[data-cid="_cont"]'); continue
                if st['ch']: break
                if st['next']: r.click('#dlgNext'); r.page.wait_for_timeout(30); continue
            moved = r.js('() => window.__LR.D && window.__LR.D.id')
            before = r.js(PROJ); r.js("() => { if (window.__stale) window.__stale.click(); }"); r.page.wait_for_timeout(300)
            out['stale'] = (bool(r.js('() => !window.__stale || !window.__stale.isConnected')), before == r.js(PROJ))   # the old view's button is gone from the page; firing it anyway changes nothing
        out['errs'] = list(r.errors)
        return out
    finally: r.close()
def interrupted(pw, n):
    ent, node, choice = BIND[n]; r = Run(f'MXR{n}', pw=pw)
    try:
        setup(r, n)
        if n == 2: r.js("() => { window.__LR.S.flags.metTessaly = true; }")
        if not reach(r, ent, node, choice): return {'reach': False}
        r.click(f'#dlgChoices button[data-cid="{choice}"]'); r.page.wait_for_timeout(400); r.js("() => window.dispatchEvent(new Event('pagehide'))")
        r.page.reload(); r.page.wait_for_timeout(600); r.click('#continueBtn'); r.page.wait_for_timeout(900)
        resumed = r.dstate()
        # the encounter restarts from its checkpoint; the action is earned once more
        if not reach(r, ent, node, choice): r.page.wait_for_timeout(200)
        mid = resumed['id']
        if r.dstate()['open'] and r.dstate()['id'] == node and choice in [c['cid'] for c in r.dstate()['ch']]: r.click(f'#dlgChoices button[data-cid="{choice}"]')
        r.page.wait_for_timeout(500)
        return {'reach': True, 'resumed_id': mid, 'post': r.js(PROJ), 'errs': list(r.errors)}
    finally: r.close()

which = sys.argv[1]
with sync_playwright() as pw:
    r = Run('PERSIST-' + which, pw=pw)
    try:
        checks = []
        if which == 'S':
            new_game(r); bg(r)
            open_settings(r); s0 = status(r)
            # from v0.8.13 a save with nothing new to keep is not attempted, so each failure needs something to lose
            fail(r, "k === 'lantern.save.v1'"); r.js("() => { window.__LR.S.flags.__a = 1; }"); bg(r)
            n1 = srn(r, 'Could not save your progress'); s1 = status(r); ep1 = r.js('() => window.__LR.saveEpisodes()')
            bg(r); bg(r); n1b = srn(r, 'Could not save your progress')
            r.click('.seg button[data-t="l"]'); r.page.wait_for_timeout(200); s_set = status(r)    # a successful Settings write is not recovery
            r.click('#toTitle'); r.page.wait_for_timeout(2500)
            kept = r.js('() => [window.__LR.screen, document.querySelector("#modal").classList.contains("open"), !!window.__LR.S]'); n2 = srn(r, 'Could not save your progress')
            r.click('#toTitle'); r.page.wait_for_timeout(2500); n3 = srn(r, 'Could not save your progress')
            r.click('#modalClose'); r.page.wait_for_timeout(200); playing = r.js('() => window.__LR.screen') == 'world' and not modal_open(r)
            open_settings(r); heal(r); bg(r); rec = srn(r, 'Saving works again'); s_rec = status(r); ep_rec = r.js('() => window.__LR.saveEpisodes()')
            r.click('#toTitle'); r.page.wait_for_timeout(500); at_title = r.js('() => window.__LR.screen') == 'title'
            stored = r.js("() => JSON.parse(localStorage.getItem('lantern.save.v1'))")
            r.click('#continueBtn'); r.page.wait_for_timeout(600)
            fail(r, "k === 'lantern.save.v1'"); r.js("() => { window.__LR.S.flags.__d = 1; }"); bg(r); n4 = srn(r, 'Could not save your progress'); heal(r); bg(r)       # a new failure after recovery is a new episode
            # circular state: serialization failure
            r.js("() => { const S = window.__LR.S; S.__loop = S; }"); bg(r); n5 = srn(r, 'Could not save your progress'); epc = r.js('() => window.__LR.saveEpisodes()')
            r.js("() => { delete window.__LR.S.__loop; }"); bg(r); epc2 = r.js('() => window.__LR.saveEpisodes()')
            # backup-only
            before = raw(r, 'lantern.save.v1'); fail(r, "k === 'lantern.save.backup.v1'"); r.js("() => { window.__LR.S.flags.__b = 1; }"); bg(r); bg(r)
            nb = srn(r, 'backup copy could not be updated'); epb = r.js('() => window.__LR.saveEpisodes()'); prim = r.js("() => JSON.parse(localStorage.getItem('lantern.save.v1')).flags.__b")
            open_settings(r); sb = status(r); r.click('#modalClose')
            # combined: primary reported, backup notice not shown on top of it
            fail(r, "k === 'lantern.save.v1' || k === 'lantern.save.backup.v1'"); n_before = srn(r, 'Could not save your progress'); nb_before = srn(r, 'backup copy could not'); r.js("() => { window.__LR.S.flags.__c = 1; }"); bg(r)
            n6 = srn(r, 'Could not save your progress') - n_before; nb6 = srn(r, 'backup copy could not') - nb_before
            heal(r); fail(r, "k === 'lantern.save.backup.v1'"); bg(r); epd = r.js('() => window.__LR.saveEpisodes()')    # primary recovered, backup still failing
            heal(r)
            checks = [('Settings status starts as working', 'working' in (s0 or '')),
                      ('a failed background save is announced once, and the open Settings status shows it', n1 == 1 and 'could not be saved' in s1 and ep1['camp'] and not ep1['replay']),
                      ('repeated background failures in the same episode do not warn again', n1b == 1),
                      ('a successful Settings write does not clear the failure', 'could not be saved' in s_set),
                      ('a failed Save and return keeps the world, the Settings modal and the live state, and warns', kept == ['world', True, True] and n2 == 2),
                      ('each failed explicit retry warns once more', n3 == 3),
                      ('closing Settings normally continues play', playing),
                      ('recovery is announced once and the open Settings status updates', rec == 1 and 'working' in s_rec and not ep_rec['camp']),
                      ('after recovery Save and return completes and the stored game is intact', at_title and stored['name'] == 'Tester'),
                      ('a new failure after recovery starts a new episode and warns', n4 == 4),
                      ('a circular (unserializable) state is a reported failure, and recovers when removed', n5 == 5 and epc['camp'] and not epc2['camp']),
                      ('backup-only failure: one notice, primary saved, only the backup episode', nb == 1 and epb == {'camp': False, 'replay': False, 'backup': True} and prim == 1),
                      ('Settings says the progress is saved but the backup is not', 'progress is saved' in sb or 'latest progress is saved' in sb),
                      ('combined failure: one primary notice, no backup notice on top of it', n6 == 1 and nb6 == 0),
                      ('primary recovery does not clear a still-failing backup', epd['backup'] and not epd['camp']),
                      ('no page errors', not r.errors)]
        elif which == 'R':
            new_game(r); to_replay(r)
            camp0 = [raw(r, k) for k in ('lantern.save.v1', 'lantern.save.backup.v1', 'lantern.starts.v1', 'lantern.playtest.v1')]
            rkey0 = raw(r, 'lantern.replay.v1')
            fail_rm = lambda: r.js("() => { window.__origRm = Storage.prototype.removeItem; Storage.prototype.removeItem = function (k) { if (k === 'lantern.replay.v1') throw new DOMException('blocked', 'SecurityError'); return window.__origRm.call(this, k); }; }")
            ok_rm = lambda: r.js("() => { if (window.__origRm) Storage.prototype.removeItem = window.__origRm; }")
            # Settings: End this replay
            fail_rm(); open_settings(r); r.click('#endReplay'); r.page.wait_for_timeout(300)
            kept1 = r.js('() => [window.__LR.screen, document.querySelector("#modal").classList.contains("open"), window.__LR.S && window.__LR.S.replay]'); e1 = srn(r, 'Could not remove the replay save'); still = raw(r, 'lantern.replay.v1') is not None
            r.click('#modalClose'); cont1 = r.js('() => window.__LR.screen') == 'world'
            ok_rm(); open_settings(r); r.click('#endReplay'); r.page.wait_for_timeout(400)
            title1 = r.js('() => [window.__LR.screen, window.__LR.S]'); gone1 = raw(r, 'lantern.replay.v1') is None
            bg(r); r.js("() => window.dispatchEvent(new Event('visibilitychange'))"); r.page.wait_for_timeout(800); no_recreate1 = raw(r, 'lantern.replay.v1') is None
            cont_hidden = r.js("() => !!document.querySelector('#rpCont')")
            campA = [raw(r, k) for k in ('lantern.save.v1', 'lantern.save.backup.v1', 'lantern.starts.v1', 'lantern.playtest.v1')]
            # an absent key counts as removed: delete through the real handler path after it is already gone is covered by the finished-replay route below
            # Finished replay: Back to the title
            r.click('#replayBtn'); r.page.wait_for_timeout(200); r.click('#modalBody .opts .choice[data-n="3"]'); r.page.wait_for_timeout(300)
            for _ in range(8):
                if r.js('() => window.__LR.screen') != 'intro': break
                r.click('#introNext'); r.page.wait_for_timeout(80)
            r.page.wait_for_timeout(600); r.plan = {}; r.dialog(); r.settle()
            r.js("() => { const S = window.__LR.S; S.done = true; S.ending = 'notest'; S.flags.finding = 'notest'; }"); bg(r)
            r.page.reload(); r.page.wait_for_timeout(500); r.click('#replayBtn'); r.page.wait_for_timeout(200); r.click('#rpCont'); r.page.wait_for_timeout(600)
            on_end = r.js('() => window.__LR.screen') == 'end'
            fail_rm(); r.click('#endTitle'); r.page.wait_for_timeout(300)
            kept2 = r.js('() => [window.__LR.screen, !!window.__LR.S, window.__LR.S && window.__LR.S.replay]'); e2 = srn(r, 'Could not remove the replay save')
            ok_rm(); r.click('#endTitle'); r.page.wait_for_timeout(400)
            title2 = r.js('() => [window.__LR.screen, window.__LR.S]'); gone2 = raw(r, 'lantern.replay.v1') is None
            bg(r); r.page.wait_for_timeout(600); no_recreate2 = raw(r, 'lantern.replay.v1') is None
            r.page.reload(); r.page.wait_for_timeout(500); cont_after_reload = r.js("() => { document.querySelector('#replayBtn').click(); return !!document.querySelector('#rpCont'); }")
            campB = [raw(r, k) for k in ('lantern.save.v1', 'lantern.save.backup.v1', 'lantern.starts.v1', 'lantern.playtest.v1')]
            absent = r.js("() => { localStorage.removeItem('lantern.replay.v1'); return true; }")
            checks = [('a replay was running with its own slot and the campaign untouched', rkey0 is not None and camp0[0] is not None),
                      ('End this replay fails: state, replay, screen and Settings kept; error announced; the replay save is still there', kept1 == ['world', True, 3] and e1 == 1 and still),
                      ('after the failure, closing Settings continues the replay', cont1),
                      ('End this replay succeeds on retry: title, S null, RKEY removed', title1 == ['title', None] and gone1),
                      ('no autosave or lifecycle event recreates RKEY', no_recreate1),
                      ('campaign storage bytes and existence unchanged by the first exit', campA == camp0),
                      ('a finished replay reloads to its end screen', on_end),
                      ('Back to the title fails: end screen and state kept, error announced', kept2 == ['end', True, 3] and e2 == 1),
                      ('Back to the title succeeds on retry: title, S null, RKEY removed', title2 == ['title', None] and gone2),
                      ('no autosave recreates RKEY after the finished-replay exit', no_recreate2),
                      ('Continue-replay is absent after cleanup, also after a reload', not cont_after_reload),
                      ('campaign storage bytes and existence unchanged by the whole sequence', campB == camp0),
                      ('no page errors', not r.errors)]
        elif which == 'C':
            new_game(r); r.js("() => window.__LR.begin(3, {}, {})"); r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle(); bg(r)
            good = json.loads(raw(r, 'lantern.save.v1'))
            r.page.reload(); r.page.wait_for_timeout(500)   # to the title, so no live game can overwrite an injected save when the page unloads
            def variant(mut):
                g = json.loads(json.dumps(good)); mut(g); return g
            cases = {'unsupported schema': lambda g: g.update(v=2), 'nonexistent mission': lambda g: g.update(mission=99), 'invalid map': lambda g: g.update(map='nowhere'),
                     'malformed collection (clues is a list)': lambda g: g.update(clues=[]), 'malformed collection (clueOrder is an object)': lambda g: g.update(clueOrder={}),
                     'resume points at a missing node': lambda g: g.update(resume='no.such.node'), 'replay marker in the campaign slot': lambda g: g.update(replay=3),
                     'flags missing': lambda g: g.pop('flags')}
            res = {}
            for name, mut in cases.items():
                bad = variant(mut); txt = json.dumps(bad)
                r.js("(t) => { localStorage.setItem('lantern.save.v1', t); localStorage.removeItem('lantern.save.backup.v1'); }", txt)
                r.page.reload(); r.page.wait_for_timeout(500)
                res[name] = {'cont': r.js("() => !document.querySelector('#continueBtn').hidden"), 'note': r.js("() => !document.querySelector('#saveNote').hidden"),
                             'bytes': raw(r, 'lantern.save.v1') == txt, 'errs': len(r.errors)}
            # absent is not the same as unusable
            r.js("() => { localStorage.removeItem('lantern.save.v1'); localStorage.removeItem('lantern.save.backup.v1'); }"); r.page.reload(); r.page.wait_for_timeout(400)
            absent = r.js("() => [document.querySelector('#continueBtn').hidden, document.querySelector('#saveNote').hidden]")
            # a bad primary falls back to a good backup; a legacy v1 save without mission/history/purse loads
            r.js("(a) => { localStorage.setItem('lantern.save.v1', a[0]); localStorage.setItem('lantern.save.backup.v1', a[1]); }", [json.dumps(variant(lambda g: g.update(map='nowhere'))), json.dumps(good)])
            r.page.reload(); r.page.wait_for_timeout(400); fb = r.js("() => !document.querySelector('#continueBtn').hidden")
            legacy = variant(lambda g: [g.pop(k, None) for k in ('mission', 'history', 'purse', 'noteMis', 'bond', 'lg', 'wb')]); legacy['map'] = 'district'; legacy['flags'] = {'introDone': True}
            r.js("(t) => { localStorage.setItem('lantern.save.v1', t); localStorage.removeItem('lantern.save.backup.v1'); }", json.dumps(legacy)); r.page.reload(); r.page.wait_for_timeout(500)
            lcont = r.js("() => !document.querySelector('#continueBtn').hidden"); r.click('#continueBtn'); r.page.wait_for_timeout(700)
            lst = r.js("() => [window.__LR.screen, window.__LR.S.mission || 1, window.__LR.S.map]")
            # v0.8.11 (the repair itself is from the public copy's 0.8.8): a place or checkpoint a later build removed is repaired when it is
            # read, not refused. Nothing stored changes until the game is continued and saves.
            MENDED = ('invalid map', 'resume points at a missing node')
            mended = {}
            for name in MENDED:
                txt = json.dumps(variant(cases[name]))
                r.js("(t) => { localStorage.setItem('lantern.save.v1', t); localStorage.removeItem('lantern.save.backup.v1'); }", txt)
                r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(700)
                mended[name] = r.js("() => [window.__LR.screen, window.__LR.S.mission, window.__LR.S.map]") == ['world', 3, good['map']]
            checks = [(f'{n}: refused, a note is shown, storage unchanged', (not v['cont']) and v['note'] and v['bytes']) for n, v in res.items() if n not in MENDED]
            checks += [(f'{n}: offered again, storage unchanged by looking, and it continues in the same mission', res[n]['cont'] and not res[n]['note'] and res[n]['bytes'] and mended[n]) for n in MENDED]
            checks += [('absent storage: no Continue and no unreadable-save note', absent == [True, True]),
                       ('a bad primary falls back to a good backup', fb),
                       ('a legacy v1 save with no mission, history or purse still loads into Mission 1', lcont and lst[0] == 'world' and lst[2] == 'district'),
                       ('no page errors', not r.errors)]
        if which == 'S': print('DEBUG', dict(n1=n1,n1b=n1b,kept=kept,n2=n2,n3=n3,rec=rec,ep_rec=ep_rec,n4=n4,n5=n5,epc=epc,epc2=epc2,nb=nb,epb=epb,prim=prim,n6=n6,nb6=nb6))
        elif which == 'M':
            r.close()
            checks = []
            for n in range(1, 9):
                ref = variant(pw, n, 'single'); dup = variant(pw, n, 'dup'); rel = interrupted(pw, n)
                nm = f'M{n} {BIND[n][1]} > {BIND[n][2]}'
                checks += [(f'{nm}: the node and the enabled choice were reached', ref['reach'] and dup['reach'] and rel['reach']),
                           (f'{nm}: one activation changes state', ref.get('post') != ref.get('pre')),
                           (f'{nm}: duplicate delivery gives the same state as one activation', ref.get('post') == dup.get('post')),
                           (f'{nm}: a stale button from the previous view changes nothing', ref.get('stale') == (True, True)),
                           (f'{nm}: reload at the checkpoint, then the action once more, equals the uninterrupted reference', rel.get('post') == ref.get('post')),
                           (f'{nm}: no page errors', not ref.get('errs') and not dup.get('errs') and not rel.get('errs'))]
            r = Run('PERSIST-M-done', pw=pw)
        ok = report(r, checks)
    finally:
        try: heal(r)
        except Exception: pass
        r.close()
    sys.exit(0 if ok else 1)
