"""Accessibility checks for the campaign's puzzle boards and dialogue. Usage: python3 tests/a11y.py N|K
N: narrow phone (iPhone SE, 320px) at the largest text size with reduced motion: every kind of puzzle board fits without sideways
   scrolling, choice text stays at least 16px, toggles show a tick (not colour alone), and reduced motion switches animations off.
K: keyboard only (desktop): talk, read, solve a single-answer puzzle and a choose-all puzzle with Tab / Space / Enter, close with Escape.
These run in Chromium only; they say nothing about Safari or a real phone."""
import sys, json; sys.path.insert(0, 'tests')
from harness import *

def settings(r, **kw):
    s = {'instant': True, 'sound': 0, 'text': 'm', 'reduced': False, 'left': False}; s.update(kw)
    r.js("s => localStorage.setItem('lantern.settings.v1', s)", json.dumps(s)); r.page.reload(); r.page.wait_for_timeout(400)

def start(r, n, hist=None):
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()
    r.js("(a) => window.__LR.begin(a.n, a.h, {})", {'n': n, 'h': hist or {}}); r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()

FITS_JS = """() => { const b = document.querySelector('#modalBody'), d = document.documentElement;
  const ch = [...document.querySelectorAll('#modalBody .choice')].map(c => parseFloat(getComputedStyle(c).fontSize));
  return { body: b.scrollWidth <= b.clientWidth + 1, page: d.scrollWidth <= innerWidth + 1, minFont: Math.min(...ch), n: ch.length, w: innerWidth }; }"""

which = sys.argv[1]
with sync_playwright() as pw:
    if which == 'N':
        r = Run('A11Y-N', pw=pw, device='iPhone SE')
        settings(r, text='l', reduced=True)
        title_anim = r.js("() => getComputedStyle(document.querySelector('.tlantern') || document.body).animationName")
        reduced_cls = r.js("() => document.body.classList.contains('reduced')")
        res = {}
        cases = [(3, {}, 'tdoor1', 'm3.door1', {}), (4, {}, 'corra', 'm4.watch2', {}), (5, {}, 'sampleboard', 'm5.board', {}),
                 (6, {}, 'warden', 'm6.warden.b', {'m6.warden.hub': ['report', 'found', 'board']}), (7, {}, 'qboard', 'm7.quist.b', {'m7.quist.hub': ['board'], 'm7.oren.ask': 'honest'})]
        for n, hist, ent, node, plan in cases:
            if n != 3: r.page.reload(); r.page.wait_for_timeout(400); r.js("() => localStorage.removeItem('lantern.save.v1')"); r.page.reload(); r.page.wait_for_timeout(400)
            start(r, n, hist)
            r.plan = dict(plan)
            r.visit(ent, node); r.page.wait_for_timeout(250)
            first = r.page.locator('#modalBody .opts .choice').first
            first.click(); r.page.wait_for_timeout(80)
            tick = r.js("() => { const t = document.querySelector('#modalBody .choice.tog.on'); return t ? getComputedStyle(t, '::before').content : 'n/a'; }")
            res[n] = dict(r.js(FITS_JS), tick=tick)
            r.shot(f'a11y-n-m{n}')
            r.click('#modalClose'); r.page.wait_for_timeout(150)
        print(json.dumps(res))
        checks = [('reduced motion: class set and title animation off', reduced_cls and title_anim == 'none')]
        for n, v in res.items():
            checks.append((f'Mission {n} board fits 320px at large text (no sideways scroll)', v['body'] and v['page'] and v['w'] <= 320))
            checks.append((f'Mission {n} choice text at least 16px', v['minFont'] >= 16))
            if v['tick'] != 'n/a': checks.append((f'Mission {n} toggles show a tick, not colour alone', '✔' in v['tick']))
    elif which == 'K':
        r = Run('A11Y-K', pw=pw, device=None)
        start(r, 4)
        kb = r.page.keyboard
        def tab_to(sel, limit=30):
            for _ in range(limit):
                if r.js(f"() => !!document.activeElement && document.activeElement.matches({json.dumps(sel)})"): return True
                kb.press('Tab')
            return False
        def talk_to(ent):
            r.js(f"() => window.__LR.walkTo('{ent}')")
            for _ in range(60):
                r.page.wait_for_timeout(100)
                if not r.js('() => window.__LR.walking()'): break
            r.page.wait_for_timeout(200)
            if not r.dstate()['open'] and not r.dstate()['modal']: kb.press('Space'); r.page.wait_for_timeout(250)
        def read_through(limit=40):
            for _ in range(limit):
                st = r.dstate()
                if st['modal'] or not st['open']: return st
                kb.press('Enter'); r.page.wait_for_timeout(120)
            return r.dstate()
        # single-answer puzzle by keyboard
        talk_to('corra'); st = read_through()
        ok1 = st['modal'] and tab_to('#modalBody .choice[data-o="b"]')
        kb.press('Enter'); r.page.wait_for_timeout(200)
        done_focus = r.js("() => document.activeElement && document.activeElement.id === 'lgDone'")
        kb.press('Enter'); r.page.wait_for_timeout(400); read_through()
        watch = r.S('!!(S.lg && S.lg.watch)')
        # choose-all puzzle by keyboard
        talk_to('vlock1'); st = read_through()
        ok2 = st['modal'] and tab_to('#modalBody .choice[data-o="a"]'); kb.press('Space'); r.page.wait_for_timeout(80)
        pressed = r.js("() => document.querySelector('#modalBody .choice[data-o=\"a\"]').getAttribute('aria-pressed')")
        tab_to('#modalBody .choice[data-o="c"]'); kb.press('Space'); r.page.wait_for_timeout(80)
        tab_to('#lgCheck'); kb.press('Enter'); r.page.wait_for_timeout(250)
        kb.press('Enter'); r.page.wait_for_timeout(400); read_through()
        lock = r.S('!!(S.lg && S.lg.lockIf)')
        # Escape closes the journal
        kb.press('j'); r.page.wait_for_timeout(200); opened = r.dstate()['modal']; kb.press('Escape'); r.page.wait_for_timeout(200); closed = not r.dstate()['modal']
        checks = [('talk and read by keyboard alone, puzzle opens', bool(ok1)),
                  ('single-answer puzzle solved with Tab and Enter; focus moves to the next step', watch and done_focus),
                  ('toggle reports its state to assistive tech (aria-pressed)', pressed == 'true'),
                  ('choose-all puzzle solved with Tab, Space and Enter', bool(ok2) and lock),
                  ('journal opens with J and closes with Escape', opened and closed)]
        print(watch, done_focus, pressed, lock, opened, closed)
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
