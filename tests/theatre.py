"""The Strawman Theatre (v0.7.2) in a real browser.
Plays all four scenes the way a player would: SHOW (the game shows one move of each kind, then it is your turn), GUIDE, PRACTICE, APPLY. Uses the three input
styles: taps (touch, iPhone 13), mouse drags of pieces onto gaps and bins, and keyboard only (K, desktop). Each graded move
is tried wrong first: a fair word tapped as twisted, a twisted piece dropped in a gap, a fair piece in the wrong gap, an
honest objection sent through the trapdoor, a personal attack offered as an objection. Then: the card is given once, a replay
gives nothing new, leaving resumes at the next scene, a reload keeps progress, and the campaign's storage never changes.
Usage: python3 tests/theatre.py [K]"""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

MODE = sys.argv[1] if len(sys.argv) > 1 else 'A'
CAMP = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.restore.recovery.v1']
def stored(r, keys): return r.js("(ks) => Object.fromEntries(ks.map((k) => [k, localStorage.getItem(k)]))", keys)
def th(r): return r.js("() => window.__LR.theatre()")
def msg(r): return r.js("() => { const m = document.querySelector('#thMsg'); return m && !m.hidden ? [m.className, m.textContent] : null; }")
def bubble(r, side): return r.js(f"() => document.querySelector('#th{side}').textContent")
def wait(r, fn, n=100):
    for _ in range(n):
        if fn(): return True
        r.page.wait_for_timeout(100)
    return False
def tap(r, sel):
    if MODE == 'K': r.page.locator(sel).first.focus(); r.page.keyboard.press('Enter')
    else: r.click(sel)
    r.page.wait_for_timeout(80)
def nxt(r):
    if not r.page.locator('#thNext').count(): print('NO NEXT', th(r), msg(r), r.js("() => [document.querySelector('#thTask').textContent, [...document.querySelectorAll('#thTray .thcard')].map((x) => x.textContent), [...document.querySelectorAll('#thFrame .thslot')].map((x) => x.textContent)]"))
    tap(r, '#thNext'); r.page.wait_for_timeout(120)
def by_text(sel, text): return f"{sel}:has-text(\"{text}\")"
DRAGS = []
def drag(r, src, dst):
    """a real mouse drag; both ends must be on screen, as they would be for a finger"""
    r.page.locator(dst).first.scroll_into_view_if_needed(); r.page.locator(src).first.scroll_into_view_if_needed()
    vh = r.page.viewport_size['height']; a = r.page.locator(src).first.bounding_box(); b = r.page.locator(dst).first.bounding_box()
    if not (0 < a['y'] + a['height'] / 2 < vh and 0 < b['y'] + b['height'] / 2 < vh):
        r.page.locator(dst).first.evaluate("(el) => el.scrollIntoView({ block: 'end' })"); a = r.page.locator(src).first.bounding_box(); b = r.page.locator(dst).first.bounding_box()
    DRAGS.append((0 < a['y'] + a['height'] / 2 < vh) and (0 < b['y'] + b['height'] / 2 < vh))
    r.page.mouse.move(a['x'] + a['width'] / 2, a['y'] + a['height'] / 2); r.page.mouse.down()
    for i in range(1, 9): r.page.mouse.move(a['x'] + a['width'] / 2 + (b['x'] + b['width'] / 2 - a['x'] - a['width'] / 2) * i / 8, a['y'] + a['height'] / 2 + (b['y'] + b['height'] / 2 - a['y'] - a['height'] / 2) * i / 8); r.page.wait_for_timeout(20)
    r.page.mouse.up(); r.page.wait_for_timeout(150)
def put(r, card_text, target, how):
    """move a piece: 'drag' with the mouse, or pick it up and place it (tap, or Enter in keyboard mode)"""
    src = (f'#thTray .thcard:text-is("{card_text}")' if target.startswith('#thFrame') else by_text('#thTray .thcard', card_text))
    if how == 'drag' and MODE != 'K': drag(r, src, target)
    else: tap(r, src); tap(r, target)
def enter_theatre(r):
    if MODE == 'K': r.js("() => window.__LR.walkTo('theatredoor')")
    else:
        ex, ey = r.js("() => window.__LR.entPos('theatredoor')")
        r.js(f"() => window.__LR.walkTile({ex}, {ey + 2})"); wait(r, lambda: not r.js('() => window.__LR.walking()'))
        cx, cy, z = r.js("() => window.__LR.cam()"); r.page.mouse.click((ex * 32 + 16 - cx) * z, (ey * 32 + 16 - cy) * z)
    return wait(r, lambda: th(r).get('phase') is not None)

with sync_playwright() as pw:
    r = Run('THEATRE' + MODE, pw=pw, device=None if MODE == 'K' else 'iPhone 13')
    checks = []
    try:
        camp0 = stored(r, CAMP)
        r.click('#academyBtn'); r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(900); r.dialog(); r.settle()
        # ---------- 1. SHOW (v0.8.0): one demonstrated move of each kind, then the player's turn ----------
        ok = enter_theatre(r)
        t = th(r)
        checks.append(('the theatre opens from its door' + (' (a tap on the door)' if MODE != 'K' else '') + ', on scene 1, Watch and try', ok and t['n'] == 0 and t['stage'] == 'show' and t['phase'] == 'claim' and 'bench outside the Academy' in bubble(r, 'A')))
        nxt(r)
        checks.append(('SHOW: the distortion appears and grows into a prop on stage', th(r)['big'] == 1 and 'furniture warehouse' in bubble(r, 'B')))
        nxt(r); wait(r, lambda: th(r)['found'] == 1, 60); r.page.wait_for_timeout(1100)
        t = th(r)
        checks.append(('SHOW: the game strikes out one twisted phrase itself, then stops for you', t['found'] == 1 and t['big'] < 1 and r.js("() => document.querySelectorAll('#thB .thtok.struck').length") == 1 and 'Your turn' in r.js("() => document.querySelector('#thTask').textContent")))
        tap(r, '#thB .thtok:not(.struck)'); wait(r, lambda: th(r)['found'] == 2, 30)
        checks.append(('SHOW: you strike out the other one, and the prop shrinks again', th(r)['found'] == 2 and r.js("() => document.querySelectorAll('#thB .thtok.struck').length") == 2))
        nxt(r); wait(r, lambda: th(r)['filled'] == 1, 60); r.page.wait_for_timeout(1100)
        checks.append(('SHOW: the game places the first piece itself, then stops for you (gaps are labelled)', th(r)['filled'] == 1 and 'Your turn' in r.js("() => document.querySelector('#thTask').textContent") and 'where?' in r.js("() => document.querySelector('#thFrame').textContent")))
        put(r, 'a giant furniture warehouse', '#thFrame .thslot[data-s="1"]', 'tap'); m = msg(r)
        checks.append(('SHOW: a piece Juno never said is refused and explained', th(r)['filled'] == 1 and bool(m) and 'bad' in m[0] and 'warehouse' in m[1]))
        put(r, 'outside the Academy', '#thFrame .thslot[data-s="1"]', 'tap'); put(r, 'so people can sit while reading', '#thFrame .thslot[data-s="2"]', 'drag'); put(r, 'a bench right by the door would block the path', '#thFrame .thslot[data-s="3"]', 'tap')
        wait(r, lambda: th(r)['real'] == 1, 80)
        t = th(r)
        checks.append(('SHOW: you finish the fair answer; the furniture mountain becomes one bench', t['filled'] == 4 and t['big'] == 0 and t['real'] == 1))
        wait(r, lambda: 'one bench' in bubble(r, 'A'), 30)
        checks.append(('SHOW: Juno agrees with the fair version, and Pip\'s honest objection stands', 'one bench' in bubble(r, 'A') and 'block the path' in bubble(r, 'B')))
        nxt(r); wait(r, lambda: th(r)['sorted'] == 1, 60); r.page.wait_for_timeout(1100)
        checks.append(('SHOW: the game sends the strawman through the trapdoor itself, then stops for you', th(r)['sorted'] == 1 and 'Your turn' in r.js("() => document.querySelector('#thTask').textContent")))
        put(r, 'Fair enough', '.thbin.honest', 'tap'); wait(r, lambda: th(r)['sorted'] == 2, 30)
        kept = r.js("() => document.querySelector('.thbin.honest .thkept').textContent")
        checks.append(('SHOW: you keep the honest objection on stage', th(r)['sorted'] == 2 and 'block the path' in kept))
        nxt(r)
        a = r.js("() => window.__LR.S.ac")
        checks.append(('SHOW: finishing the scene records it (scene 1 done, the skill shown)', th(r)['phase'] == 'end' and th(r)['progress'] == 1 and a['skills']['restate']['show']))
        # leaving between scenes, then coming back, resumes at the next scene
        tap(r, '#thLeave'); r.page.wait_for_timeout(300)
        closed = not r.js("() => document.querySelector('#modal').classList.contains('open')")
        enter_theatre(r)
        checks.append(('leaving and coming back starts the next scene', closed and th(r)['n'] == 1 and th(r)['stage'] == 'guide'))
        # ---------- 2. GUIDE: with help ----------
        nxt(r); nxt(r)
        tap(r, by_text('#thB button.thtok', 'the library')); m = msg(r)
        glow = r.js("() => document.querySelectorAll('#thB .thtok.glow').length")
        checks.append(('GUIDE: tapping words Bram did say is refused with why, Bram reacts, and the twisted words light up', bool(m) and 'bad' in m[0] and 'did say' in m[1] and 'did say that part' in bubble(r, 'A') and glow == 2))
        tap(r, by_text('#thB button.thtok', 'open all night')); tap(r, by_text('#thB button.thtok', 'every night of the year'))
        m = msg(r)
        checks.append(('GUIDE: both twisted phrases struck, each with why, and the prop shrinks', th(r)['found'] == 2 and th(r)['big'] < 1 and bool(m) and 'good' in m[0] and 'not every night of the year' in m[1]))
        nxt(r)
        checks.append(('GUIDE: every gap is labelled (what? how much later? when? your objection)', r.js("() => [...document.querySelectorAll('#thFrame .thslot small')].map((x) => x.textContent).join('|')") == 'what?|how much later?|when?|your objection'))
        put(r, 'all night', '#thFrame .thslot[data-s="1"]', 'tap'); m = msg(r)
        checks.append(('GUIDE: a twisted piece in a gap bounces back: Bram says "I never said that!" and the reason is given', bool(m) and 'bad' in m[0] and 'never said all night' in m[1] and 'never said that' in bubble(r, 'A') and th(r)['filled'] == 0))
        put(r, 'one hour later', '#thFrame .thslot[data-s="0"]', 'tap'); m = msg(r)
        checks.append(('GUIDE: a fair piece in the wrong gap is refused, without calling it twisted', bool(m) and 'different gap' in m[1] and th(r)['filled'] == 0))
        tap(r, by_text('#thTray .thcard', 'the library'))
        lit = r.js("() => [...document.querySelectorAll('#thFrame .thslot.glow')].map((x) => x.dataset.s)")
        tap(r, '#thFrame .thslot[data-s="0"]')
        checks.append(('GUIDE: picking up a piece lights the gap it belongs in', lit == ['0'] and th(r)['filled'] == 1))
        put(r, 'one hour later', '#thFrame .thslot[data-s="1"]', 'drag'); put(r, 'during exam week', '#thFrame .thslot[data-s="2"]', 'drag')
        put(r, 'who would pay the librarian for that extra hour', '#thFrame .thslot[data-s="3"]', 'tap')
        t = th(r)
        checks.append(('GUIDE: pieces can be dragged onto gaps' + (' (mouse drag)' if MODE != 'K' else ' (keyboard here)') + '; the moon becomes a clock', t['filled'] == 4 and t['real'] == 1 and t['big'] == 0))
        nxt(r)
        put(r, 'who would pay the librarian for that extra hour', '.thbin.straw', 'drag'); m = msg(r)
        checks.append(('GUIDE: an honest objection dropped in the trapdoor is refused: disagreeing is not a strawman', bool(m) and 'bad' in m[0] and 'does it twist' in m[1] and th(r)['sorted'] == 0))
        put(r, 'who would pay the librarian for that extra hour', '.thbin.honest', 'tap'); put(r, 'all night, every night', '.thbin.straw', 'drag')
        nxt(r)
        checks.append(('GUIDE: sorted and finished (scene 2 done, skill guided)', th(r)['phase'] == 'end' and th(r)['progress'] == 2 and r.js("() => window.__LR.S.ac.skills.restate.guide")))
        # a reload keeps progress
        r.page.wait_for_timeout(300); r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(300)
        r.load(); r.click('#academyBtn'); r.page.wait_for_timeout(900); r.settle()
        enter_theatre(r)
        checks.append(('after a reload, the theatre opens on scene 3 (Practise)', th(r)['n'] == 2 and th(r)['stage'] == 'practice'))
        # ---------- 3. PRACTICE: less help ----------
        nxt(r); nxt(r)
        checks.append(('PRACTICE: no glowing help at the start', r.js("() => document.querySelectorAll('#thB .thtok.glow').length") == 0 and 'Which words' not in r.js("() => document.querySelector('#thTask').textContent")))
        tap(r, by_text('#thB button.thtok', 'students')); m1 = msg(r)
        tap(r, by_text('#thB button.thtok', 'students')); m2 = msg(r)
        checks.append(('PRACTICE: the hint arrives only after a second miss', bool(m1) and 'Which words' not in m1[1] and bool(m2) and 'Which words' in m2[1]))
        tap(r, by_text('#thB button.thtok', 'every book gets soaked')); tap(r, by_text('#thB button.thtok', 'buckets of water'))
        nxt(r)
        checks.append(('PRACTICE: the gaps have no labels', r.js("() => document.querySelectorAll('#thFrame .thslot small').length") == 0))
        put(r, 'students', '#thFrame .thslot[data-s="0"]', 'drag'); put(r, 'a closed water bottle', '#thFrame .thslot[data-s="1"]', 'tap')
        put(r, 'into the reading room', '#thFrame .thslot[data-s="2"]', 'drag'); put(r, 'even closed bottles get knocked over', '#thFrame .thslot[data-s="3"]', 'tap')
        checks.append(('PRACTICE: the wave drains into one closed bottle', th(r)['real'] == 1 and th(r)['big'] == 0))
        nxt(r); put(r, 'every book gets soaked', '.thbin.straw', 'tap'); put(r, 'Even closed bottles', '.thbin.honest', 'tap'); nxt(r)
        checks.append(('PRACTICE: finished (scene 3 done, skill practised)', th(r)['progress'] == 3 and r.js("() => window.__LR.S.ac.skills.restate.practice")))
        # ---------- 4. APPLY: honest objections and a strawman, mixed ----------
        cards0 = r.js("() => window.__LR.S.ac.cardOrder.length")
        nxt(r); r.page.wait_for_timeout(500)
        checks.append(('APPLY: a new disagreement, on your own', th(r)['stage'] == 'apply' and 'island museum' in bubble(r, 'A')))
        nxt(r); nxt(r); nxt(r)
        checks.append(('APPLY: Pip answers three times; the strawman one brings the giant ship', th(r)['big'] == 1 and r.js("() => document.querySelectorAll('#thTray .thline').length") == 3))
        nxt(r)
        put(r, 'Honestly, that’s a bad idea', '.thbin.straw', 'drag'); m = msg(r)
        checks.append(('APPLY: a blunt, rude but honest objection is not a strawman: refused with why', bool(m) and 'bad' in m[0] and 'not a strawman' in m[1] and th(r)['sorted'] == 0))
        put(r, 'quit school', '.thbin.honest', 'tap'); m = msg(r)
        checks.append(('APPLY: the strawman kept on stage is refused with why', bool(m) and 'bad' in m[0] and 'Did Juno say that' in m[1]))
        put(r, 'quit school', '.thbin.straw', 'tap'); big = th(r)['big']
        put(r, 'The ferry costs three crowns', '.thbin.honest', 'tap'); put(r, 'Honestly, that’s a bad idea', '.thbin.honest', 'drag')
        checks.append(('APPLY: the strawman drops through the trapdoor (the ship shrinks); both honest objections stay', big <= 0.3 and th(r)['sorted'] == 3 and r.js("() => document.querySelectorAll('.thbin.honest .thkept span').length") == 2))
        nxt(r)
        put(r, 'Juno never thinks things through', '#thFrame .thslot[data-s="2"]', 'tap'); m = msg(r)
        checks.append(('APPLY: a personal attack offered as the objection is refused: it is about Juno, not the plan', bool(m) and 'about Juno' in m[1]))
        put(r, 'take the ferry to the island museum', '#thFrame .thslot[data-s="0"]', 'drag'); put(r, 'on Friday', '#thFrame .thslot[data-s="1"]', 'tap')
        put(r, 'the forecast says storms on Friday', '#thFrame .thslot[data-s="2"]', 'drag')
        t = th(r)
        checks.append(('APPLY: either honest objection completes a fair answer; the ship becomes a small ferry', t['filled'] == 3 and t['real'] == 1 and t['big'] == 0))
        nxt(r); r.page.wait_for_timeout(700)
        a = r.js("() => window.__LR.S.ac")
        checks.append(('APPLY: finishing gives the Fair Restatement card once and marks the skill applied', a['cards'].get('restate') and len(a['cardOrder']) == cards0 + 1 and a['skills']['restate']['apply'] and th(r)['progress'] == 4))
        # ---------- 5. replay: everything open, nothing awarded twice ----------
        tap(r, '#thNext'); r.page.wait_for_timeout(300)
        prog = r.js("() => document.querySelectorAll('#modalBody [data-n]').length")
        tap(r, '#modalBody [data-n="3"]'); r.page.wait_for_timeout(300)
        nxt(r); nxt(r); nxt(r); nxt(r)
        put(r, 'quit school', '.thbin.straw', 'tap'); put(r, 'The ferry costs three crowns', '.thbin.honest', 'tap'); put(r, 'Honestly, that’s a bad idea', '.thbin.honest', 'tap'); nxt(r)
        put(r, 'take the ferry to the island museum', '#thFrame .thslot[data-s="0"]', 'tap'); put(r, 'on Friday', '#thFrame .thslot[data-s="1"]', 'tap'); put(r, 'the ferry costs three crowns each', '#thFrame .thslot[data-s="2"]', 'tap')
        nxt(r); r.page.wait_for_timeout(700)
        checks.append(('the programme lists all four scenes; replaying the last one gives no second card', prog == 4 and r.js("() => window.__LR.S.ac.cardOrder.length") == cards0 + 1 and th(r)['progress'] == 4))
        tap(r, '#thLeave'); r.page.wait_for_timeout(200)
        # ---------- 6. the rest of the Academy ----------
        r.click('#journalBtn'); r.page.wait_for_timeout(200)
        card = r.js("() => [...document.querySelectorAll('#modalBody .accard.got b')].map((x) => x.textContent)")
        r.click('#modalClose'); r.page.wait_for_timeout(150)
        checks.append(('the album shows the Fair Restatement card', 'Fair Restatement' in card))
        sr = r.js("() => window.__LR.sr().join(' | ')")
        checks.append(('the stage is described for screen readers (who says what, what the props do)', 'Juno says:' in sr and 'enormous ship' in sr and 'small ferry' in sr))
        r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(300)
        checks.append(('the campaign\'s storage never changed', stored(r, CAMP) == camp0))
        bk = r.js("() => window.__LR.backup()"); saved = json.loads(r.js("() => localStorage.getItem('lantern.academy.v1')"))
        notm = lambda d: {k: v for k, v in (d or {}).items() if k != 'tm'}   # play time keeps counting
        checks.append(('a backup made now holds this played Academy, theatre progress included (it passes the backup check)', bk['ok'] and bk['format'] == 2 and notm(bk['academy']) == notm(saved) and bk['academy']['ac']['benches'].get('theatre') == 4))
        if MODE != 'K': checks.append((f'mouse drags were real drags with both ends on screen ({len(DRAGS)} drags)', len(DRAGS) >= 8 and all(DRAGS)))
        checks.append(('no page errors', not r.errors))
        if r.errors: print('\n'.join(r.errors[:10]))
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
