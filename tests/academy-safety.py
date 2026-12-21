"""Queue 28 browser regression for the Lantern Academy safety repairs, synthetic data only.
Two iPhone-sized tabs on one origin share localStorage: a stale displayed round must be
refreshed, never graded or double-counted; a quota-denied save must show truthful persisted
stats plus a recovery note; Escape must move focus off the hidden #modalClose to the visible
Academy launcher. NOT RUN in environments without Playwright — run on the PC:
    python3 tests/academy-safety.py
Requires the built dist/lantern-of-reason/index.html (python3 build.py).
"""
import json, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist/lantern-of-reason/index.html').as_uri()
KEY = 'lantern.curriculum.v1'
DEV = {'viewport': {'width': 390, 'height': 844}, 'is_mobile': True, 'has_touch': True}


def seed(page):
    page.goto(URL)
    page.evaluate("s => localStorage.setItem('lantern.settings.v1', s)",
                  json.dumps({'instant': True, 'sound': 0, 'text': 'm', 'reduced': False, 'left': False}))
    page.evaluate("k => localStorage.removeItem(k)", KEY)
    page.goto(URL)
    page.wait_for_timeout(300)


def open_academy(page):
    page.locator('#currBtn').click()
    page.wait_for_selector('#currRound')
    page.locator('#currModePractice').click()
    page.wait_for_selector('.opts .choice[data-curr]')


def stats(page):
    return page.evaluate("k => JSON.parse(localStorage.getItem(k) || 'null')", KEY)


def main():
    fails = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(**DEV)
        a, b = ctx.new_page(), ctx.new_page()
        for p in (a, b):
            p.on('pageerror', lambda e: fails.append('pageerror: ' + str(e)))
        seed(a)
        seed(b)

        # --- two tabs, same origin: stale round refusal ---
        open_academy(a)
        open_academy(b)
        qa = a.locator('.opts .choice[data-curr]').first.get_attribute('data-curr')
        answer = a.evaluate("() => LR_CURRICULUM.answerKey(LR_CURRICULUM.currentRound(LR_CURRICULUM.loadStats(localStorage)))")
        a.locator(f'.opts .choice[data-curr="{answer}"]').click()  # tab A answers correctly
        a.wait_for_selector('#currNext')
        assert stats(a)['rounds'] == 1 and stats(a)['correct'] == 1 and stats(a)['idx'] == 1, 'tab A saved one correct round'
        # tab B still shows the first question; clicking must NOT grade the unseen second round
        b.locator(f'.opts .choice[data-curr="{qa}"]').click()
        b.wait_for_timeout(400)
        s = stats(b)
        assert s['rounds'] == 1 and s['correct'] == 1, f'stale tab double-counted: {s}'
        assert 'changed in another tab' in b.locator('#currNote').inner_text(), 'clear status note expected'
        assert b.locator('.opts .choice[data-curr]').count() == 3, 'refreshed view shows the current round options'
        print('PASS stale displayed round refused, refreshed with status, no double-count')

        # --- quota-denied save: truthful persisted stats + recovery note ---
        b.keyboard.press('Escape')  # close the still-open modal from the stale check first
        b.wait_for_timeout(300)
        b.evaluate("k => localStorage.removeItem(k)", KEY)
        b.reload()  # fresh page so no modal/view state carries over
        b.wait_for_timeout(300)
        open_academy(b)
        b.evaluate("""k => { window.__origSetItem = Storage.prototype.setItem;
            Storage.prototype.setItem = function(kk, vv){ if (kk === k) throw new Error('synthetic quota denied'); return window.__origSetItem.call(this, kk, vv); }; }""", KEY)
        ans = b.evaluate("() => LR_CURRICULUM.answerKey(LR_CURRICULUM.currentRound(LR_CURRICULUM.loadStats(localStorage)))")
        b.locator(f'.opts .choice[data-curr="{ans}"]').click()
        b.wait_for_selector('#currNext')
        assert stats(b) is None, 'nothing persisted when the write is refused'
        line = b.locator('#modalBody').inner_text()
        assert 'Rounds played: 0' in line, 'stats line must show persisted (zero) rounds: ' + line[:200]
        assert 'not kept' in line, 'explicit recovery status expected'
        b.evaluate("() => { Storage.prototype.setItem = window.__origSetItem; delete window.__origSetItem; }")  # restore the native method
        print('PASS quota-denied save stays truthful with retry status')

        # --- Escape restores focus to the visible Academy launcher ---
        b.keyboard.press('Escape')
        b.wait_for_timeout(300)
        assert not b.locator('#modal').evaluate('m => m.classList.contains("open")'), 'modal closed on Escape'
        focused = b.evaluate("() => (document.activeElement && document.activeElement.id) || ''")
        assert focused == 'currBtn', f'focus should return to #currBtn, got {focused!r}'
        print('PASS Escape moves focus off hidden modalClose to the Academy launcher')

        assert not fails, 'page errors: ' + '; '.join(fails)
        browser.close()
    print('ALL PASSED academy-safety')


if __name__ == '__main__':
    main()
