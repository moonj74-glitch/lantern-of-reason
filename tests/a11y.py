"""Accessibility checks for the campaign's puzzle boards and dialogue. Usage: python3 tests/a11y.py N|K|S
N: narrow phone (iPhone SE, 320px) at the largest text size with reduced motion: every kind of puzzle board fits without sideways
   scrolling, choice text stays at least 16px, toggles show a tick (not colour alone), and reduced motion switches animations off.
K: keyboard only (desktop): talk, read, solve a single-answer puzzle and a choose-all puzzle with Tab / Space / Enter, close with Escape.
S: screen-reader announcements (desktop, typing on): one polite live region; each line announced whole, once, never mid-typing;
   Oren's map marker has a visible text equivalent that is announced once; Looking-back notes and hidden things are not announced;
   the trust lamps, the Talk button and pop-ups carry text labels; a solved puzzle is announced. No screen reader is run.
These run in Chromium only; they say nothing about Safari or a real phone."""
import sys, json; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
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
    elif which == 'S':
        r = Run('A11Y-S', pw=pw, device=None, instant=False)
        sr = lambda: r.js('() => window.__LR.sr()')
        shell = r.js("() => ({ dlgLive: document.querySelector('#dlg').getAttribute('aria-live'), sr: [document.querySelector('#sr').getAttribute('role'), document.querySelector('#sr').getAttribute('aria-live')], modalRole: document.querySelector('#modal').getAttribute('role') })")
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.page.wait_for_timeout(400)
        intro1 = r.page.inner_text('#introText'); r.click('#introNext'); r.page.wait_for_timeout(400); intro2 = r.page.inner_text('#introText')
        a_intro = sr()
        r.click('#introSkip'); r.page.wait_for_timeout(900)
        mid = r.js('() => [window.__LR.D && window.__LR.D.typing, document.querySelector("#dlgText").textContent]')
        a_mid = sr()
        r.plan = {'intro.3': 'a'}; seen = r.dialog(); r.settle()
        a_dlg = sr()
        # Oren's hint: the marker's text equivalent
        n0 = len(sr()); r.js('() => window.__LR.askOren()'); r.page.wait_for_timeout(300); r.plan = {}; r.dialog(); r.page.wait_for_timeout(900)
        tag = r.js("() => [document.querySelector('#hintTag').hidden, document.querySelector('#hintTag').innerText]")
        a_hint = sr()[n0:]
        # a non-key choice: its explanation goes to Looking back, not to the screen reader
        r.plan = {'fenn.start': 'trace'}; r.visit('fenn', 'fenn.trace')
        refl = r.js('() => (window.__LR.S.refl || []).map(x => x.t)')
        a_all = sr()
        r.page.wait_for_timeout(400)   # standing next to Fenn after the talk: the Talk button names her
        labels = r.js("() => ({ trust: document.querySelector('#trustLamps').getAttribute('aria-label'), talk: document.querySelector('#talkBtn').getAttribute('aria-label') })")
        r.click('#journalBtn'); r.page.wait_for_timeout(200); mlabel = r.js("() => document.querySelector('#modal').getAttribute('aria-label')"); r.click('#modalClose')
        # a solved puzzle is announced
        r.js("() => window.__LR.begin(4, {}, {})"); r.page.wait_for_timeout(800); r.plan = {}; r.dialog(); r.settle()
        r.plan = {'m4.corra.hub': ['watch']}
        try: r.visit('corra', None)
        except AssertionError: pass
        solved = False
        if 'logic' in r.js("() => document.querySelector('#modal').className"):
            k = len(sr()); r.click('#modalBody .opts .choice[data-o="' + r.js("() => window.__LR.answers('watch')")[0] + '"]'); r.page.wait_for_timeout(600)
            solved = any('Cobb' in x or 'door' in x.lower() for x in sr()[k:])
        hidden_names = ['Chalk marks', 'Wet wall', 'Old paint']
        checks = [('one polite live region; the dialogue box itself is not live; pop-ups are dialogs', shell['dlgLive'] is None and shell['sr'] == ['status', 'polite'] and shell['modalRole'] == 'dialog'),
                  ('intro pages announced as they appear', any(intro1 in x for x in a_intro) and any(intro2 in x for x in a_intro)),
                  ('a line is announced whole while it is still typing on screen', mid[0] and any(len(x) > len(mid[1]) + 5 for x in a_mid[len(a_intro):])),
                  ('no line announced in pieces (no announcement is a prefix of a later one)', not any(b.startswith(a) and a != b for i, a in enumerate(a_dlg) for b in a_dlg[i + 1:])),
                  ('no more than one announcement per line shown, plus notices', len(a_dlg) - len(a_intro) <= len(seen) + 3),
                  ('Oren’s marker: visible text tag, announced once', tag[0] is False and 'Oren pointed' in tag[1] and sum('Oren pointed to' in x for x in a_hint) == 1),
                  ('Looking-back explanations are not announced', refl and not any(t[:40] in x for t in refl for x in a_all)),
                  ('hidden things are never announced', not any(h in x for h in hidden_names for x in a_all)),
                  ('trust lamps and Talk button have text labels; pop-ups are labelled', labels['trust'].startswith('Trust:') and (labels['talk'] or '').startswith('Talk to') and mlabel == 'Journal'),
                  ('a solved puzzle is announced', solved)]
        print('sr entries', len(a_all), '| hint', a_hint, '| tag', tag, '| labels', labels, mlabel)
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
