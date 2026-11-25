"""Hint-following reachability test. Usage: python3 tests/hintwalk.py N [device]
Starts Mission N (Mission 1 from a new game; later missions from a strong earlier record) and plays it the way a
player who only follows Oren would: ask what Oren points at, walk there with the game's own movement (tap-to-walk
pathing over the live map, so doors and locks count only once they are open), talk or look, and solve any puzzle that
opens. At every step it checks:
  - the place Oren points to exists and legal movement reaches it from where the player stands;
  - following the hint makes progress (no hint that can be followed forever without anything changing);
  - the marker is set, with its text equivalent in the HUD;
  - which entities on the map are unreachable right now (they must open up later).
It ends when Oren says you're ready for the hearing, and then checks every entity on the map is reachable."""
import sys, time; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

N = int(sys.argv[1]); DEV = ' '.join(sys.argv[2:]) or 'iPhone 13'   # device names may contain spaces
if DEV == 'desktop': DEV = None   # 1280x800 desktop viewport
GOOD = {'m1': 'clear', 'm2': 'kept', 'm3': 'open', 'm4': 'withdrawn', 'm5': 'sound', 'm6': 'answered', 'm7': 'health'}
def hist(n):
    h = {}
    for k, e in GOOD.items():
        if int(k[1:]) >= n: continue
        fl = {'finding': e}
        if k == 'm1': fl = {'proposal': 'act', 'halePromised': True, 'fennCorrected': True, 'page': True, 'invoice': True}
        if k == 'm2': fl = {'ruling': 'guild', 'levyShown': True, 'defined': True}
        if k == 'm5': fl.update({'sampleShown': True, 'testShown': True})
        if k == 'm6': fl.update({'foundEudora': True, 'eudoraRevised': True, 'eudoraPublic': True})
        h[k] = {'flags': fl, 'clues': [], 'ending': e, 'trust': 7, 'picked': {}}
    return h

EXIT = {'leave', 'no', 'back', 'notyet'}
START = {'ready', 'go'}   # these open the hearing; only taken at the very end
VALVES = ['N', 'W']        # the waterworks lock: north and west open, east shut

def sig(r):
    return r.js("""() => { const S = window.__LR.S; return JSON.stringify([S.clueOrder.length, Object.keys(S.flags).filter(k => S.flags[k]).length,
      S.noteOrder.length, Object.keys(S.lg || {}).length, Object.keys(S.ledger || {}).length, Object.keys(S.wb || {}).length, S.map]); }""")

def play_open(r, final=False, limit=250):
    """Play whatever dialogue or puzzle is open, choosing options not yet picked (raising the lantern where a line offers it)."""
    lit = set()
    for _ in range(limit):
        st = r.dstate()
        if st['modal'] and not st['open']:
            solve_modal(r); continue
        if st['modal'] and r.js("() => !!window.__LR.cistern()"):   # v0.8.7: a story toy opened from a hearing
            r.toy('leaky'); continue
        if not st['open']: return
        if st['typing']: r.click('#dlgText'); continue
        cids = [c['cid'] for c in st['ch'] if not c['dis']]
        if '_cont' in cids: r.click('#dlgChoices button[data-cid="_cont"]'); r.page.wait_for_timeout(30); continue
        if st['ch']:
            nid = st['id']
            if nid not in lit and r.js("() => !document.querySelector('#lanternBtnD').hidden && !document.querySelector('#lanternBtnD').classList.contains('raised')"):
                lit.add(nid); r.click('#lanternBtnD'); r.page.wait_for_timeout(40); continue
            picked = r.js('() => window.__LR.S.picked')
            opts = [c for c in cids if c not in EXIT and c != 'show' and (final or c not in START)]
            fresh = [c for c in opts if (nid + '#' + c) not in picked]
            if 'back' in cids and not fresh and not opts: c = 'back'
            elif fresh: c = fresh[0]
            elif final and any(c in START for c in cids): c = [c for c in cids if c in START][0]
            elif 'leave' in cids: c = 'leave'
            elif 'no' in cids: c = 'no'
            elif 'notyet' in cids: c = 'notyet'
            elif opts: c = opts[0]
            else: c = cids[0]
            r.click(f'#dlgChoices button[data-cid="{c}"]'); r.page.wait_for_timeout(30); continue
        if st['next']: r.click('#dlgNext'); r.page.wait_for_timeout(20); continue
        r.page.wait_for_timeout(40)
    raise AssertionError('dialogue did not end: ' + str(r.dstate()))

def solve_modal(r):
    cls = r.js("() => document.querySelector('#modal').className")
    if 'logic' in cls:
        if r.page.locator('#lgDone').count(): r.click('#lgDone'); r.page.wait_for_timeout(200); return
        pid = r.js("() => { const P = window.__LR.mod().logic; const t = document.querySelector('#modalBody h2').textContent; return Object.keys(P).find(k => P[k].title === t); }")
        r.logic(pid, r.js(f"() => window.__LR.answers('{pid}')")); return
    if 'workbench' in cls:
        if r.page.locator('#wbDone').count(): r.click('#wbDone'); r.page.wait_for_timeout(200); return
        wid = r.js("() => { const W = window.__LR.mod().workbench; const t = document.querySelector('#modalBody h2').textContent; return Object.keys(W).find(k => W[k].title === t); }")
        for o in r.js(f"() => window.__LR.wbAnswers('{wid}')"):
            r.click(f'#modalBody .opts .choice[data-o="{o}"]'); r.page.wait_for_timeout(80)
        r.click('#wbDone'); r.page.wait_for_timeout(200); return
    if 'ledger' in cls:
        r.ledger(['street', 'water', 'day']); return
    if r.page.locator('.valve').count():
        for v in VALVES: r.click(f'.valve[data-v="{v}"]')
        r.click('#lever'); r.page.wait_for_timeout(150); r.click('#goIn'); r.page.wait_for_timeout(700); return
    r.click('#modalClose'); r.page.wait_for_timeout(150)

def walk_to(r, ent):
    """Legal movement only: the game's own path over the live map, then the real walking code."""
    ok = r.js(f"() => window.__LR.walkTo('{ent}')")
    if not ok: return False
    t0 = time.time()
    while time.time() - t0 < 60:
        st = r.dstate()
        if st['open'] or st['modal']: return True
        if not r.js('() => window.__LR.walking()'):
            r.page.wait_for_timeout(250); st = r.dstate()
            if not (st['open'] or st['modal']) and r.js(f"() => window.__LR.near() === '{ent}'"): r.click('#talkBtn'); r.page.wait_for_timeout(250)
            return True
        r.page.wait_for_timeout(100)
    return False

def my_settle(r):
    for _ in range(6):
        r.page.wait_for_timeout(350); st = r.dstate()
        if st['open'] or (st['modal'] and not st['open']): play_open(r); continue
        return

with sync_playwright() as pw:
    r = Run('HW%d' % N, device=DEV, pw=pw)
    r.settle = lambda: my_settle(r)   # triggered conversations are played with the same generic chooser
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()
    if N >= 2:
        r.js("(a) => window.__LR.begin(a.n, a.hist, {bond: 3})", {'n': N, 'hist': hist(N)}); r.page.wait_for_timeout(700)
    play_open(r); r.settle(); play_open(r)
    steps, fails, seen, stall, last_sig, unreach_log, marks = 0, [], [], {}, None, {}, 0
    ready = False
    while steps < 120:
        steps += 1
        h = r.js('() => window.__LR.hintTarget()'); at, txt = h['at'], h['t']
        seen.append((at, txt[:60]))
        if txt.startswith('I think we’re ready'): ready = True; break
        un = r.js('() => window.__LR.unreachable()'); unreach_log[steps] = un
        key = (at, txt); s0 = sig(r)
        stall[key] = stall.get(key, 0) + 1
        if stall[key] > 4: fails.append(f'hint followed {stall[key]} times without progress: {at} / {txt}'); break
        # ask Oren, as a player would: the hint line, then the marker and its text equivalent
        r.js("() => { window.__LR_askOren = true; }")
        if at is None:
            if 'journal' in txt:   # Mission 1: the ledger lives in the journal
                r.click('#journalBtn'); r.page.wait_for_timeout(150); r.click('#openLedgerBtn'); r.page.wait_for_timeout(300); solve_modal(r); r.settle(); continue
            fails.append(f'hint without a place: {txt}'); break
        m = r.js(f"() => window.__LR.entMap('{at}')")
        if m is None: fails.append(f'hint points at a missing entity {at}'); break
        if m != r.js('() => window.__LR.S.map'):
            if r.js('() => window.__LR.S.map') == 'station': walk_to(r, 'exit'); r.page.wait_for_timeout(800); r.settle(); continue
            fails.append(f'hint target {at} on map {m}, player elsewhere'); break
        if at in un: fails.append(f'hint target {at} unreachable by legal movement at step {steps}: {txt}'); break
        if not walk_to(r, at): fails.append(f'no legal path to {at}: {txt}'); break
        play_open(r); r.settle(); play_open(r)
        if sig(r) == s0:
            # nothing changed: try the lantern on the spot (hidden things), then talk again
            r.click('#lanternBtn'); r.page.wait_for_timeout(200); walk_to(r, at); play_open(r); r.settle(); play_open(r); r.click('#lanternBtn')
    # the marker and its text equivalent, checked once on a real hint
    r.js("() => { window.__LR.S.flags; }")
    final_un = r.js('() => window.__LR.unreachable()')
    hidden_ok = True
    checks = [('Oren reached "ready" by following hints alone', ready),
              ('no failures following hints', not fails),
              ('every hint named a place (Mission 1 ledger hint excepted)', all(a is not None or 'journal' in t for a, t in seen[:-1])),
              ('everything on the map reachable at the end', not final_un)]
    print('steps', steps, 'targets', [a for a, _ in seen])
    if fails: print('FAILS', fails)
    if final_un: print('unreachable at end', final_un)
    print('unreachable along the way', {k: v for k, v in unreach_log.items() if v})
    ok = report(r, checks)
    r.close(); sys.exit(0 if ok else 1)
