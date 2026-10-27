"""Simulated older-Safari layout check. Usage: python3 tests/oldsafari.py [device]
Safari before 14.1 has no CSS `inset` and no flexbox `gap`, and before 15.4 no :focus-visible. This takes the build,
strips those three from its CSS (and applies the game's `@supports not (inset: 0)` fallback block, as such a browser
would), and checks in Chromium that full-screen layers still cover the screen, the end screen still scrolls to its
buttons, pop-ups still fit, and stacked buttons still have space between them.
This is a simulation of two missing CSS features in Chromium. It is not Safari, and it says nothing else about Safari."""
import sys, re, os, pathlib, tempfile; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import harness
from harness import *

DEV = ' '.join(sys.argv[1:]) or 'iPhone SE'   # device names may contain spaces
if DEV == 'desktop': DEV = None   # 1280x800 desktop viewport
src = pathlib.Path(os.environ['LR_BUILD']).read_text(encoding='utf-8') if os.environ.get('LR_BUILD') else (ROOT / 'dist/lantern-of-reason/index.html').read_text(encoding='utf-8')
head, css, tail = re.split(r'</?style>', src, maxsplit=2)
m = re.search(r'@supports not \(inset: 0\) \{(.*)\n\}\n', css, re.S); assert m, 'fallback block missing'
old = css[:m.start()] + m.group(1) + css[m.end():]                   # the fallback applies
old = re.sub(r'\binset: 0;', '', old)                                  # no inset
old = re.sub(r'(?<![\w-])gap: [^;]+;', '', old)                         # no flex gap (grid gap too: the strictest case)
old = re.sub(r'[^}]*:focus-visible[^{]*\{[^}]*\}', '', old)             # no :focus-visible rules
out = pathlib.Path(tempfile.mkdtemp()) / 'index.html'; out.write_text(head + '<style>' + old + '</style>' + tail, encoding='utf-8')
harness.URL = out.resolve().as_uri()

GEOM = """() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; };
  return { W: innerWidth, H: innerHeight, cv: r('#cv'), title: r('#title'), modal: r('#modal'), panel: r('.mpanel'), close: r('#modalClose'),
           side: document.documentElement.scrollWidth <= innerWidth + 1 }; }"""
def gaps(r, sel):
    return r.js(f"() => {{ const b = [...document.querySelectorAll({sel!r})].filter(e => e.offsetParent).map(e => e.getBoundingClientRect()); const g = []; for (let i = 1; i < b.length; i++) g.push(Math.round(b[i].top - b[i-1].bottom)); return g; }}")

with sync_playwright() as pw:
    r = Run('OLDSAF', pw=pw, device=DEV)
    t = r.js(GEOM); tg = gaps(r, '.tbtns > button')
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog()
    r.js("() => window.__LR.begin(4, {}, {})"); r.page.wait_for_timeout(800); r.plan = {}; r.dialog(); r.settle()
    w = r.js(GEOM)
    r.js("() => window.__LR.walkTo('quist')")
    for _ in range(60):
        r.page.wait_for_timeout(100)
        if r.dstate()['open']: break
    while r.dstate()['open'] and not r.dstate()['ch']:
        r.click('#dlgText' if r.dstate()['typing'] else '#dlgNext'); r.page.wait_for_timeout(60)
    cg = gaps(r, '#dlgChoices > button')
    r.page.keyboard.press('Escape')
    for _ in range(20):
        st = r.dstate()
        if not st['open']: break
        cids = [c['cid'] for c in st['ch']]
        if 'leave' in cids: r.click('#dlgChoices button[data-cid="leave"]')
        elif cids: r.click(f'#dlgChoices button[data-cid="{cids[-1]}"]')
        else: r.click('#dlgNext')
        r.page.wait_for_timeout(80)
    r.click('#journalBtn'); r.page.wait_for_timeout(200); j = r.js(GEOM); r.click('#modalClose')
    # a finished mission: the end screen must scroll to its buttons
    r.js("() => { const S = window.__LR.S; S.done = true; S.ending = 'withdrawn'; S.flags.finding = 'withdrawn'; localStorage.setItem('lantern.save.v1', JSON.stringify(S)); }")
    r.page.reload(); r.page.wait_for_timeout(500); r.click('#continueBtn'); r.page.wait_for_timeout(600)
    e = r.js("() => { const s = document.querySelector('#end'), b = document.querySelector('#endNext') || document.querySelector('#endAgain'); b.scrollIntoView({block: 'end'}); const q = b.getBoundingClientRect(); return { h: s.clientHeight, H: innerHeight, sh: s.scrollHeight, top: q.top, bottom: q.bottom }; }")
    full = lambda g: g and abs(g[0]) < 1 and abs(g[1]) < 1 and abs(g[2] - t['W']) < 2 and abs(g[3] - t['H']) < 2
    checks = [('title layer still covers the screen without inset', full(t['title'])),
              ('title buttons still spaced without flex gap', tg and min(tg) >= 6),
              ('map canvas still covers the screen', full(w['cv'])),
              ('dialogue choices still spaced', cg and min(cg) >= 5),
              ('pop-up layer covers the screen; the panel fits with its close button', full(j['modal']) and j['panel'][1] >= 0 and j['panel'][1] + j['panel'][3] <= j['H'] + 1 and j['close'][1] >= 0),
              ('end screen is the height of the screen and scrolls to its buttons', e['h'] <= e['H'] + 1 and e['bottom'] <= e['H'] + 1 and e['top'] >= 0),
              ('no sideways scrolling', t['side'] and w['side'] and j['side'])]
    print(DEV, 'title gaps', tg, 'choice gaps', cg, 'end', e)
    ok = report(r, checks)
    r.close(); sys.exit(0 if ok else 1)
