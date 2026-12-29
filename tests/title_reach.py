"""The title page on short screens: everything on it can be reached, by scrolling, by tapping and from the keyboard.
Before the repair the page was centred in a way that pushed its top above the screen, where nothing could scroll to it.

  python3 tests/title_reach.py                    check the build (LR_BUILD=file checks another one)
  python3 tests/title_reach.py --same-as FILE     also: on screens tall enough, nothing has moved compared with that build

Made-up progress in a throwaway browser. Prints one line per check and exits 1 if any fails."""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
NEW = pathlib.Path(os.environ.get('LR_BUILD') or ROOT / 'dist/lantern-of-reason/index.html').resolve()
OLD = pathlib.Path(sys.argv[sys.argv.index('--same-as') + 1]).resolve() if '--same-as' in sys.argv else None
SHORT, TALL = [(320, 568), (375, 667), (568, 320), (844, 390)], [(390, 844), (768, 1024), (1280, 800), (1920, 1080)]
STATES = ['fresh', 'played', 'unreadable save']
failed = []


def check(ok, name, detail=''):
    if not ok: failed.append(name)
    print(('ok    ' if ok else 'FAIL  ') + name + ('' if ok else '  ' + str(detail)[:300]), flush=True)


# where each part of the page is, for the parts that are showing
PARTS = """() => Object.fromEntries([...document.querySelectorAll('#title .tlantern, #title h1, #title .tsub, #title .tgroup, #title button, #title .tfoot')]
  .filter(e => e.getClientRects().length).map((e, i) => { const r = e.getBoundingClientRect();
    return [e.id || e.className.baseVal || e.className || e.tagName + i, [r.left, r.top, r.width, r.height].map(v => Math.round(v * 100) / 100)]; }))"""


def open_title(browser, build, size, state, text='m', touch=False):
    """The title page in one state, reached through the game's own code. The swaying lantern is held still."""
    ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=touch)
    page = ctx.new_page(); page.errors = []
    page.on('pageerror', lambda e: page.errors.append(str(e)))
    page.goto(build.as_uri())
    page.wait_for_function("() => !!document.querySelector('#newBtn').onclick")
    if state == 'played':       # a finished first mission, a second one begun, an Academy: every button on the page
        page.evaluate("() => { document.querySelector('#newBtn').click(); document.querySelector('#nameGo').click(); }")
        page.wait_for_function("() => window.__LR.screen === 'intro'")
        page.evaluate("() => { window.G.finish(); window.__LR.begin(2); }")
        page.wait_for_function("() => JSON.parse(localStorage.getItem('lantern.save.v1')).mission === 2")
        page.goto(build.as_uri())
        page.wait_for_function("() => !!document.querySelector('#academyBtn').onclick")
        page.evaluate("() => { document.querySelector('#academyBtn').click(); document.querySelector('#nameGo').click(); }")
        page.wait_for_function("() => !!localStorage.getItem('lantern.academy.v1')")
    if state == 'unreadable save': page.evaluate("() => localStorage.setItem('lantern.save.v1', '{cut')")
    page.evaluate("t => localStorage.setItem('lantern.settings.v1', JSON.stringify({ text: t, instant: true, reduced: true, left: false, sound: 0, music: 0 }))", text)
    page.goto(build.as_uri()); page.wait_for_timeout(150)
    return page


def seen(page, sel):
    """Is all of it on the screen, with nothing on top of it?"""
    return page.evaluate("""s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return r.top >= -0.5 && r.bottom <= innerHeight + 0.5 && r.left >= -0.5 && r.right <= innerWidth + 0.5 && !!at && (e.contains(at) || at.contains(e)); }""", sel)


def focused(page): return page.evaluate("document.activeElement.id")


def short_screen(browser, size, state, text):
    name = f'{size[0]}x{size[1]}, {state}, text {text}'
    page = open_title(browser, NEW, size, state, text)
    buttons = page.evaluate("[...document.querySelectorAll('#title button')].filter(b => b.offsetParent && !b.disabled).map(b => b.id)")
    if state == 'played': check(buttons == ['academyBtn', 'continueBtn', 'replayBtn', 'newBtn', 'settingsBtn', 'aboutBtn'], name + ': every button is here', buttons)
    scrolls = page.evaluate("(() => { const t = document.querySelector('#title'); return t.scrollHeight - t.clientHeight; })()")
    if state == 'played' or size != (375, 667): check(scrolls > 0, name + ': the page really is too tall for this screen', scrolls)
    check(page.evaluate("document.querySelector('.tcard').getBoundingClientRect().top") >= 0, name + ': opens at its top', page.evaluate(PARTS))
    check(seen(page, '#title .tlantern'), name + ': the lantern is whole')
    page.mouse.move(size[0] / 2, size[1] / 2)
    page.mouse.wheel(0, 5000); page.wait_for_timeout(150)
    check(seen(page, '#title .tfoot:last-of-type'), name + ': the wheel reaches the last line')
    page.mouse.wheel(0, -5000); page.wait_for_timeout(150)
    check(seen(page, '#title h1'), name + ': and comes back to the name of the game')
    hidden = []
    for sel in ['#title h1', '#title .tsub', '#title .tgroup'] + ['#' + b for b in buttons]:
        page.locator(sel).scroll_into_view_if_needed()
        if not seen(page, sel): hidden.append(sel)
    check(not hidden, name + ': each part can be brought onto the screen', hidden)
    # keyboard only
    page.evaluate("() => { document.activeElement.blur(); document.querySelector('#title').scrollTop = 0; }")
    order, bad = [], []
    for _ in buttons:
        page.keyboard.press('Tab'); page.wait_for_timeout(40); order.append(focused(page))
        if not seen(page, '#' + (order[-1] or 'title')): bad.append(order[-1])
    check(order == buttons and not bad, name + ': Tab visits every button in order, each one in view', (order, bad))
    for _ in buttons[1:]: page.keyboard.press('Shift+Tab')
    page.wait_for_timeout(40)
    check(focused(page) == buttons[0] and seen(page, '#' + buttons[0]), name + ': Shift+Tab comes back to the first')
    page.keyboard.press('End'); page.wait_for_timeout(300); end = page.evaluate("document.querySelector('#title').scrollTop")
    page.keyboard.press('Home'); page.wait_for_timeout(300)
    check((end > 0 or not scrolls) and seen(page, '#title .tlantern'), name + ': End and Home reach both ends', end)
    check(page.evaluate("document.documentElement.scrollWidth <= innerWidth && document.querySelector('#title').scrollWidth <= innerWidth"), name + ': nothing sticks out sideways')
    check(not page.errors, name + ': no page errors', page.errors)
    page.context.close()


def swipe(browser, size):
    """A finger, not a wheel: down to the end and back to the top."""
    page = open_title(browser, NEW, size, 'played', touch=True); cdp = page.context.new_cdp_session(page)
    def drag(start, end):
        x, steps = size[0] // 2, 10
        for k in range(steps + 1):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove' if k else 'touchStart', 'touchPoints': [{'x': x, 'y': start + (end - start) * k / steps}]}); page.wait_for_timeout(16)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); page.wait_for_timeout(400)
    low, high = 20, size[1] - 20
    for _ in range(3): drag(high, low)
    at_end = seen(page, '#aboutBtn')
    for _ in range(3): drag(low, high)
    check(at_end and seen(page, '#title .tlantern'), f'{size[0]}x{size[1]}: a finger reaches the last button and the top again')
    page.context.close()


def routes(browser, size):
    """Each button still does what it did, from the page as a player finds it."""
    name = f'{size[0]}x{size[1]}'
    for button, state, want in (('academyBtn', 'fresh', '#nameIn'), ('newBtn', 'fresh', '#nameIn'), ('settingsBtn', 'fresh', '#downloadBackup'), ('aboutBtn', 'fresh', '#modalBody h2'),
                                ('replayBtn', 'played', '#modalBody .opts .choice')):
        for how in ('tap', 'Enter'):
            page = open_title(browser, NEW, size, state)
            if how == 'tap': page.click('#' + button)
            else: page.locator('#' + button).focus(); page.keyboard.press('Enter')
            page.wait_for_timeout(120); opened = page.locator(want).first.is_visible()
            page.keyboard.press('Escape'); page.wait_for_timeout(60)
            closed = not page.evaluate("document.querySelector('#modal').classList.contains('open')")
            check(opened and closed and seen(page, '#' + button), f'{name}: {button} by {how} opens, Escape closes', (opened, closed))
            page.context.close()
    for button, want in (('continueBtn', 'campaign'), ('academyBtn', 'academy')):
        page = open_title(browser, NEW, size, 'played'); page.click('#' + button); page.wait_for_timeout(300)
        got = page.evaluate("[document.body.classList.contains('inworld'), document.querySelector('#title').classList.contains('open'), !!window.__LR.S.academy ? 'academy' : 'campaign', window.__LR.S.mission]")
        check(got[:3] == [True, False, want] and (want == 'academy' or got[3] == 2), f'{name}: {button} goes on to the saved {want}', got)
        page.context.close()


def tall_screen(browser, size, state):
    name = f'{size[0]}x{size[1]}, {state}'
    page = open_title(browser, NEW, size, state)
    card = page.evaluate("(() => { const r = document.querySelector('.tcard').getBoundingClientRect(); return [r.top, innerHeight - r.bottom, r.left, innerWidth - r.right]; })()")
    check(min(card) >= 0 and abs(card[0] - card[1]) <= 1 and abs(card[2] - card[3]) <= 1, name + ': the card is in the middle', card)
    if OLD:
        before = open_title(browser, OLD, size, state)
        check(page.evaluate(PARTS) == before.evaluate(PARTS), name + ': nothing has moved', (before.evaluate(PARTS), page.evaluate(PARTS)))
        check(page.screenshot() == before.screenshot(), name + ': the picture is the same, pixel for pixel')
        before.context.close()
    page.context.close()


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=__import__('os').environ.get('LR_CHROMIUM') or None)
    for size in SHORT:
        for state in STATES: short_screen(b, size, state, 'm')
        short_screen(b, size, 'played', 'l')
        swipe(b, size); routes(b, size)
    for size in TALL:
        for state in STATES: tall_screen(b, size, state)
    page = open_title(b, NEW, (390, 844), 'played')          # turning the phone, and turning it back
    first = page.evaluate(PARTS); page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_timeout(100)
    turned = seen(page, '#title .tlantern'); page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(100)
    check(turned and page.evaluate(PARTS) == first, 'turning the phone sideways and back')
    b.close()
print(json.dumps({'status': 'FAIL' if failed else 'PASS', 'failed': len(failed), 'build': NEW.name}))
sys.exit(1 if failed else 0)
