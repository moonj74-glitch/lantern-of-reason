"""Strawman Theatre layout on real screen sizes (v0.7.3): what the player can actually see while playing.
Plays all four scenes at iPhone SE (320x568), iPhone 13 (390x664) and a 1280x800 desktop, with real touch taps on phones
(page.touchscreen) and never scrolling the panel. At every interactive moment it measures on-screen positions:
  - the stage is fully on screen and at least 100 px tall;
  - every gap (rebuild), both bins (sort) or every tappable word (spot) is fully on screen and not covered by anything;
  - at least the first row of pieces is fully on screen and uncovered;
  - the buttons are on screen; bubbles don't overlap the stage or run off screen; no sideways overflow;
  - touch targets keep their size (pieces, gaps, bins, buttons >= 40 px tall; words >= 36) and text >= 14 px.
The same checks run again just after a wrong move, while the feedback caption is showing. A piece lower in the tray may be
scrolled into view inside the piece area only; the test then checks the stage and gaps are still on screen.
Usage: python3 tests/theatre_layout.py [SE|13|desktop]   (default: all three). Measurements go to tests/shots/layout-<dev>.json"""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

DEVS = {'SE': 'iPhone SE', '13': 'iPhone 13', 'desktop': None}
pick = sys.argv[1:] or ['SE', '13', 'desktop']

MEASURE = r"""(kind) => {
  const vw = innerWidth, vh = innerHeight, R = (e) => { const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right, h: b.height }; };
  const on = (e) => { const b = R(e); return b.t >= -1 && b.b <= vh + 1 && b.l >= -1 && b.r <= vw + 1 && b.h > 0; };
  const free = (e) => { const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + Math.min(b.height / 2, 14), t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
  const q = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent !== null);
  const stage = document.querySelector('.thstage'), out = { vw, vh, kind, fails: [] };
  const fail = (m) => out.fails.push(m);
  out.stage = R(stage); if (!on(stage)) fail('stage not fully on screen'); if (out.stage.h < 100) fail('stage shorter than 100px');
  const targets = kind === 'spot' ? q('#thB button.thtok') : kind === 'rebuild' ? q('#thFrame .thslot:not(.ok)') : kind === 'sort' ? q('.thbins .thbin') : [];
  out.targets = targets.length; targets.forEach((e) => { if (!on(e)) fail('target off screen: ' + e.textContent.trim().slice(0, 30)); else if (!free(e)) fail('target covered: ' + e.textContent.trim().slice(0, 30)); });
  const cards = q('#thTray .thcard'), work = document.querySelector('#thWork');
  if (work && work.scrollTop > 1) {
    const sel = document.querySelector('#thTray .thcard.sel'); out.scrolled = work.scrollTop;
    if (sel && !(on(sel) && free(sel))) fail('the picked-up piece is not visible');
  } else if (cards.length) {
    const top = Math.min(...cards.map((c) => c.getBoundingClientRect().top)), row = cards.filter((c) => Math.abs(c.getBoundingClientRect().top - top) < 4);
    out.firstRow = row.map((c) => c.textContent.trim()); out.firstRowBottom = Math.max(...row.map((c) => c.getBoundingClientRect().bottom));
    row.forEach((c) => { if (!on(c)) fail('first-row piece off screen: ' + c.textContent.trim().slice(0, 30)); else if (!free(c)) fail('first-row piece covered: ' + c.textContent.trim().slice(0, 30)); });
    out.cardsOnScreen = cards.filter(on).length; out.cards = cards.length;
  } else if (kind === 'rebuild' || kind === 'sort') { /* every piece already placed: nothing to show */ }
  const btns = q('#thBtns .btn'); btns.forEach((b) => { if (!on(b)) fail('button off screen: ' + b.textContent); else if (!free(b)) fail('button covered: ' + b.textContent); });
  q('.thbub.on').forEach((b) => { const r = R(b); if (r.l < -1 || r.r > vw + 1 || r.t < -1) fail('bubble off screen'); if (r.b > out.stage.t + 1) fail('bubble overlaps the stage'); });
  if (document.scrollingElement.scrollWidth > vw + 1) fail('page scrolls sideways');
  const panel = document.querySelector('#modal.theatre .mpanel'); if (panel.scrollWidth > panel.clientWidth + 1) fail('panel scrolls sideways');
  out.panelScroll = panel.scrollTop; if (panel.scrollTop > 1) fail('the panel itself had to scroll');
  const tgt = [...targets, ...cards, ...btns]; tgt.forEach((e) => { const min = e.classList.contains('thtok') ? 36 : 40; if (e.getBoundingClientRect().height < min - 0.5) fail('touch target too small (' + Math.round(e.getBoundingClientRect().height) + 'px): ' + e.textContent.trim().slice(0, 20)); });
  [...cards, ...targets, ...q('.thbub.on')].forEach((e) => { const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 14) fail('text smaller than 14px: ' + e.textContent.trim().slice(0, 20)); });
  const m = document.querySelector('#thMsg'); if (m && !m.hidden) { out.feedback = R(m); if (!on(m)) fail('feedback not fully on screen'); }
  { const sb = stage.getBoundingClientRect(); for (const [fx, fy] of [[.5, .55], [.2, .55], [.8, .55], [.5, .8]]) { const t = document.elementFromPoint(sb.left + sb.width * fx, sb.top + sb.height * fy); if (!t || t.id !== 'thCv') { fail('the stage is covered (actors or prop hidden)'); break; } } }
  return out;
}"""

def th(r): return r.js("() => window.__LR.theatre()")
def data(r): return r.js("() => { const w = window.__LR.theatre(); return ACADEMY.THEATRE.scenes[w.n]; }")

for key in pick:
    dev = DEVS[key]
    with sync_playwright() as pw:
        r = Run('LAYOUT-' + key, pw=pw, device=dev)
        checks, log = [], []
        touch = dev is not None
        def tap_el(sel, scroll_ok=False):
            """tap an element where it is on screen; inside the piece area it may be scrolled into view (only that area)"""
            loc = r.page.locator(sel).first
            if not loc.count(): log.append(('MISSING', sel)); raise RuntimeError('not on the page: ' + sel)
            if scroll_ok: loc.evaluate("""(e) => { const w = e.closest('.thwork'); if (!w) return; const pin = w.querySelector(':scope > .thframe, :scope > .thbins');
                const a = w.getBoundingClientRect(), top = pin ? pin.getBoundingClientRect().bottom : a.top, b = e.getBoundingClientRect();
                if (b.bottom > a.bottom) w.scrollTop += b.bottom - a.bottom + 4; else if (b.top < top) w.scrollTop -= top - b.top + 4; }""")
            b = loc.bounding_box(); vh = r.page.viewport_size['height']
            ok = b and b['y'] >= -1 and b['y'] + b['height'] <= vh + 1
            if not ok: log.append(('UNREACHABLE without scrolling the panel', sel)); return False
            x, y = b['x'] + b['width'] / 2, b['y'] + min(b['height'] / 2, 14)
            if touch: r.page.touchscreen.tap(x, y)
            else: r.page.mouse.click(x, y)
            r.page.wait_for_timeout(110); return True
        def measure(label, kind):
            m = r.js(MEASURE, kind); m['label'] = label; log.append(m); return m
        def nxt():
            if not r.page.locator('#thNext').count():
                print('NO NEXT', th(r), [x for x in log if isinstance(x, tuple)][-3:], [ (m['label'], m['fails']) for m in log if isinstance(m, dict)][-3:], r.js("() => document.querySelector('#thMsg').textContent"))
            tap_el('#thNext'); r.page.wait_for_timeout(150)
        def wait(fn, n=80):
            for _ in range(n):
                if fn(): return True
                r.page.wait_for_timeout(100)
            return False
        try:
            def play():
                r.click('#academyBtn'); r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(900); r.dialog(); r.settle()
                r.js("() => window.__LR.walkTo('theatredoor')"); wait(lambda: th(r).get('phase') is not None, 120)
                # SHOW (v0.8.0): the game shows one move of each kind, then the player finishes; measure what the player sees on their turn
                sc0 = data(r)
                nxt(); nxt(); wait(lambda: th(r)['found'] == 1); r.page.wait_for_timeout(1100); measure('show spot, your turn', 'spot')
                for i, t in enumerate(sc0['straw']):
                    if t.get('bad') and r.page.locator(f'#thB button.thtok[data-i="{i}"]:not(.struck)').count(): tap_el(f'#thB button.thtok[data-i="{i}"]')
                nxt(); wait(lambda: th(r)['filled'] == 1); r.page.wait_for_timeout(1100); measure('show rebuild, your turn', 'rebuild')
                for sl in range(1, len([x for x in sc0['rebuild']['frame'] if isinstance(x, int)])):
                    i = next(k for k, p in enumerate(sc0['rebuild']['pieces']) if p.get('ok') == sl)
                    tap_el(f'#thTray .thcard[data-i="{i}"]', True); tap_el(f'#thFrame .thslot[data-s="{sl}"]')
                wait(lambda: th(r)['real'] == 1)
                nxt(); wait(lambda: th(r)['sorted'] == 1); r.page.wait_for_timeout(1100); measure('show sort, your turn', 'sort')
                for i, l in enumerate(sc0['sort']):
                    if r.page.locator(f'#thTray .thcard[data-i="{i}"]').count(): tap_el(f'#thTray .thcard[data-i="{i}"]', True); tap_el('.thbin.' + ('straw' if l['straw'] else 'honest'))
                checks.append(('scene 1: after one shown move of each kind, the player finished it by tapping', th(r)['sorted'] == 2 and th(r)['real'] == 1))
                nxt(); nxt(); r.page.wait_for_timeout(500)
                for scene in (1, 2):
                    sc = data(r)
                    nxt(); nxt(); r.page.wait_for_timeout(300)
                    measure(sc['id'] + ' spot', 'spot')
                    fair = [i for i, t in enumerate(sc['straw']) if t.get('fair')]
                    if fair: tap_el(f'#thB button.thtok[data-i="{fair[0]}"]'); measure(sc['id'] + ' spot, after a wrong tap', 'spot')
                    for i, t in enumerate(sc['straw']):
                        if t.get('bad'): tap_el(f'#thB button.thtok[data-i="{i}"]')
                    nxt(); r.page.wait_for_timeout(300)
                    measure(sc['id'] + ' rebuild', 'rebuild')
                    pieces = sc['rebuild']['pieces']; decoy = next(i for i, p in enumerate(pieces) if p.get('ok') is None)
                    tap_el(f'#thTray .thcard[data-i="{decoy}"]', True); tap_el('#thFrame .thslot[data-s="0"]')
                    measure(sc['id'] + ' rebuild, after a wrong piece', 'rebuild')
                    for s in range(len([x for x in sc['rebuild']['frame'] if isinstance(x, int)])):
                        i = next(k for k, p in enumerate(pieces) if p.get('ok') == s)
                        tap_el(f'#thTray .thcard[data-i="{i}"]', True)
                        m = measure(sc['id'] + f' rebuild, piece for gap {s + 1} picked up', 'rebuild')
                        tap_el(f'#thFrame .thslot[data-s="{s}"]')
                    checks.append((f'{sc["id"]}: the fair answer was built by tapping, the prop turned into the real thing', th(r)['real'] == 1))
                    nxt(); r.page.wait_for_timeout(300); measure(sc['id'] + ' sort', 'sort')
                    for i, l in enumerate(sc['sort']):
                        tap_el(f'#thTray .thcard[data-i="{i}"]', True); tap_el('.thbin.' + ('straw' if l['straw'] else 'honest'))
                    nxt(); r.page.wait_for_timeout(300); nxt(); r.page.wait_for_timeout(500)
                # APPLY
                sc = data(r); nxt(); nxt(); nxt(); nxt(); r.page.wait_for_timeout(300)
                measure('ferry sort', 'sort')
                honest_rude = next(i for i, l in enumerate(sc['lines']) if not l['straw'] and 'Honestly' in l['t'])
                tap_el(f'#thTray .thcard[data-i="{honest_rude}"]', True); tap_el('.thbin.straw'); measure('ferry sort, after a wrong drop', 'sort')
                for i, l in enumerate(sc['lines']):
                    tap_el(f'#thTray .thcard[data-i="{i}"]', True); tap_el('.thbin.' + ('straw' if l['straw'] else 'honest'))
                nxt(); r.page.wait_for_timeout(300); measure('ferry rebuild', 'rebuild')
                pieces = sc['rebuild']['pieces']
                for s in range(3):
                    i = next(k for k, p in enumerate(pieces) if p.get('ok') == s)
                    tap_el(f'#thTray .thcard[data-i="{i}"]', True); measure(f'ferry rebuild, piece for gap {s + 1} picked up', 'rebuild'); tap_el(f'#thFrame .thslot[data-s="{s}"]')
                checks.append(('ferry: the fair answer was built by tapping, the ship became a ferry', th(r)['real'] == 1))
                nxt(); r.page.wait_for_timeout(800)
                checks.append(('the whole theatre was completed with taps only; the card was given', th(r)['progress'] == 4 and r.js("() => !!window.__LR.S.ac.cards.restate")))
                if r.page.locator('#thLeave').count(): tap_el('#thLeave')
                else: tap_el('#modalClose')
                r.page.wait_for_timeout(400)
                checks.append(('Leave returns to exploring the Academy', not r.js("() => document.querySelector('#modal').classList.contains('open')") and r.js("() => window.__LR.screen") == 'world'))
            stuck = None
            try: play()
            except Exception as ex: stuck = str(ex).split('\n')[0][:200]
            checks.append(('played every scene to the end without getting stuck' + (' (stuck: ' + stuck + ')' if stuck else ''), stuck is None))
            ms = [m for m in log if isinstance(m, dict)]
            bad = [(m['label'], m['fails']) for m in ms if m['fails']]
            unreach = [x for x in log if isinstance(x, tuple)]
            for lab in ['spot', 'rebuild', 'sort']:
                group = [m for m in ms if m['kind'] == lab]
                checks.append((f'{lab}: stage, every target and the first row of pieces on screen and uncovered, buttons reachable, nothing clipped ({len(group)} moments measured)', bool(group) and not [m for m in group if m['fails']]))
            checks.append(('every tap was on screen without scrolling the panel', not unreach))
            if bad: print('LAYOUT FAILS:', json.dumps(bad, indent=1)[:3000])
            if unreach: print('UNREACHABLE:', unreach[:10])
            out = pathlib.Path(__file__).resolve().parent / 'shots'; out.mkdir(exist_ok=True)
            (out / f'layout-{key}.json').write_text(json.dumps(ms, indent=1))
            checks.append(('no page errors', not r.errors))
            if r.errors: print('\n'.join(r.errors[:8]))
            ok = report(r, checks)
        finally:
            r.close()
        if not ok: sys.exit(1)
sys.exit(0)
