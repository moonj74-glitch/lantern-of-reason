r"""Steelman Gym browser test (build section I-1). Plain Playwright, no repo harness import.

Usage (from the repo root):
    C:\Users\jason\AppData\Local\Python\bin\python.exe tests/gym.py [path-to-index.html]

Defaults to dist/lantern-of-reason/index.html. Override with argv[1] or the LR_GYM_BUILD
environment variable (point it at a scratch build outside the repo while the parent is still
wiring build.py). If chromium.launch() fails, set:
    PLAYWRIGHT_BROWSERS_PATH=C:\Users\jason\pw-browsers

What it checks:
  1. window.LR_GYM exists in the build (fails loudly if the parent has not yet extended
     build.py to inline src/steelman-gym.js).
  2. LR_GYM.attachTitleButton() adds a #gymBtn next to #continueBtn/#replayBtn, and clicking
     it opens the gym modal (the same call the parent's one-line showTitle() hook makes).
  3. One full round can be played: the steelman choice shows good-tone feedback and the
     character's reply; a strawman choice on the next round shows bad-tone feedback.
  4. Gym stats persist under lantern.gym.v1 (rounds/steelmen/streak/best).
  5. The campaign save key lantern.save.v1 is byte-identical before and after, and no other
     campaign key is written.
"""
import json, os, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
TARGET = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else (
    pathlib.Path(os.environ['LR_GYM_BUILD']).resolve() if os.environ.get('LR_GYM_BUILD')
    else ROOT / 'dist' / 'lantern-of-reason' / 'index.html')
URL = TARGET.as_uri()

SENTINEL = json.dumps({'name': 'Ari', 'mission': 7, 'flags': {'steelman': True}, 'trust': 5})
CAMPAIGN_KEYS = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1',
                 'lantern.starts.v1', 'lantern.playtest.v1', 'lantern.playtest.replay.v1']

failures = []


def check(name, cond, detail=''):
    print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(detail)) if (detail and not cond) else ''))
    if not cond:
        failures.append(name)


def main():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_context(viewport={'width': 1280, 'height': 800}).new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL)
        # plant a sentinel campaign save, then reload so the engine sees it
        page.evaluate("s => localStorage.setItem('lantern.save.v1', s)", SENTINEL)
        page.goto(URL)
        page.wait_for_timeout(400)

        gym = page.evaluate('() => typeof window.LR_GYM')
        check('build includes the gym (window.LR_GYM present)', gym == 'object', gym)
        if gym != 'object':
            print('NOTE: dist does not include src/steelman-gym.js yet — the parent must extend '
                  'build.py\'s inline list (see the I-1 report) before this test can pass.')
            browser.close()
            return 2

        # title-screen hook: showTitle() calls attachTitleButton() via the engine hook,
        # so #gymBtn may already exist; a direct call must then be a no-op.
        hooked = page.query_selector('#title .tbtns #gymBtn') is not None
        added = page.evaluate('() => window.LR_GYM.attachTitleButton()')
        check('title screen shows #gymBtn (engine hook or direct call)', hooked or added is True)
        again = page.evaluate('() => window.LR_GYM.attachTitleButton()')
        check('attachTitleButton() is idempotent', again is False)
        btn = page.query_selector('#title .tbtns #gymBtn')
        check('#gymBtn sits in the title button bar', btn is not None)
        if btn:
            # DOM adjacency: inserted immediately after #replayBtn (which may be hidden,
            # in which case it has no bounding box — compare boxes only when both show)
            order = page.evaluate("""() => {
                const bar = document.querySelector('#title .tbtns');
                return [...bar.children].map(b => b.id);
            }""")
            check('#gymBtn immediately follows #replayBtn in the button bar',
                  'replayBtn' in order and order.index('gymBtn') == order.index('replayBtn') + 1, order)
            rp = page.query_selector('#replayBtn')
            if rp and rp.is_visible():
                box, rbox = btn.bounding_box(), rp.bounding_box()
                check('#gymBtn is visually next to #replayBtn', box and rbox and abs(box['y'] - rbox['y']) < 60)

        page.click('#gymBtn')
        page.wait_for_timeout(150)
        check('gym modal opens', page.evaluate("() => window.LR_GYM.isOpen()") is True)
        check('modal uses the engine modal DOM', page.evaluate(
            "() => document.querySelector('#modal').classList.contains('open')") is True)

        # ---- play round 1: the steelman ----
        r1 = page.evaluate("""() => {
            const g = window.LR_GYM, s = g.loadStats(localStorage), r = g.currentRound(s);
            return { id: r.id, key: g.answerKey(r), n: g.ROUNDS.length,
                     choices: [...document.querySelectorAll('#modalBody .opts .choice')].map(b => b.dataset.gym) };
        }""")
        check('round 1 renders three choices', sorted(r1['choices']) == sorted(['steel', 'straw', 'weak']), r1)
        page.click('#modalBody .opts .choice[data-gym="%s"]' % r1['key'])
        page.wait_for_timeout(150)
        fb = page.evaluate("""() => {
            const p = document.querySelector('#modalBody .pmsg');
            return p ? { cls: p.className, text: p.textContent } : null;
        }""")
        check('steelman choice shows good-tone feedback', fb and 'good' in fb['cls'] and len(fb['text']) > 20, fb)
        check('character reply is shown', page.evaluate(
            "() => !!document.querySelector('#modalBody .lask b')") is True)
        st = page.evaluate("() => JSON.parse(localStorage.getItem('lantern.gym.v1'))")
        check('gym stats saved under lantern.gym.v1',
              st and st['rounds'] == 1 and st['steelmen'] == 1 and st['streak'] == 1 and st['best'] == 1, st)

        # ---- next round: a strawman ----
        page.click('#gymNext')
        page.wait_for_timeout(150)
        r2 = page.evaluate("""() => {
            const g = window.LR_GYM, s = g.loadStats(localStorage), r = g.currentRound(s);
            const straw = r.opts.find(o => o.kind === 'straw');
            return { id: r.id, straw: straw.id };
        }""")
        check('next round advances', r2['id'] != r1['id'], (r1['id'], r2['id']))
        page.click('#modalBody .opts .choice[data-gym="%s"]' % r2['straw'])
        page.wait_for_timeout(150)
        fb2 = page.evaluate("() => { const p = document.querySelector('#modalBody .pmsg'); return p ? p.className : null; }")
        check('strawman choice shows bad-tone feedback', fb2 and 'bad' in fb2, fb2)
        st2 = page.evaluate("() => JSON.parse(localStorage.getItem('lantern.gym.v1'))")
        check('streak resets on a miss, best kept',
              st2 and st2['rounds'] == 2 and st2['steelmen'] == 1 and st2['streak'] == 0 and st2['best'] == 1, st2)

        # ---- close, and campaign storage untouched ----
        page.click('#gymCloseBtn')
        page.wait_for_timeout(150)
        check('gym closes', page.evaluate("() => window.LR_GYM.isOpen()") is False)
        after = page.evaluate("() => localStorage.getItem('lantern.save.v1')")
        check('campaign save key byte-identical', after == SENTINEL)
        keys = page.evaluate('() => Object.keys(localStorage)')
        stray = [k for k in keys if k.startswith('lantern.') and k not in
                 ('lantern.gym.v1', 'lantern.settings.v1', 'lantern.save.v1')]
        check('no stray lantern.* keys written', not stray, stray)
        for k in CAMPAIGN_KEYS:
            if k == 'lantern.save.v1':
                continue
            check('campaign key untouched: ' + k, page.evaluate("k => localStorage.getItem(k)", k) is None)
        check('no page errors', not errors, errors)
        browser.close()
    print('---')
    print(('ALL PASS' if not failures else 'FAILURES: ' + ', '.join(failures)))
    return 0 if not failures else 1


if __name__ == '__main__':
    sys.exit(main())
