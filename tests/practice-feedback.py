"""Queue 29 browser regression: in BOTH the Lantern Academy and the Steelman Gym, the
feedback after an answer must keep the ANSWERED question and speaker on screen (not the next
one), Next must advance, a stale tab's click must be refused with a status note, and Escape
must return focus to the visible launcher. Synthetic data only. NOT RUN without Playwright:
    python3 tests/practice-feedback.py   (after python3 build.py)
"""
import json, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist/lantern-of-reason/index.html').as_uri()
DEV = {'viewport': {'width': 390, 'height': 844}, 'is_mobile': True, 'has_touch': True}


def seed(page, key):
    page.goto(URL)
    page.evaluate("s => localStorage.setItem('lantern.settings.v1', s)",
                  json.dumps({'instant': True, 'sound': 0, 'text': 'm', 'reduced': False, 'left': False}))
    page.evaluate("k => localStorage.removeItem(k)", key)
    page.goto(URL)
    page.wait_for_timeout(300)


def run_module(pw, launcher, key, round_sel, note_id, label):
    browser = pw.chromium.launch()
    ctx = browser.new_context(**DEV)
    a, b = ctx.new_page(), ctx.new_page()
    errs = []
    for p in (a, b):
        p.on('pageerror', lambda e: errs.append(str(e)))
        seed(p, key)
    for p in (a, b):
        p.locator(launcher).click()
        p.wait_for_selector(round_sel)

    # question + speaker identity retained through feedback
    q_before = a.locator('#modalBody .lask').first.inner_text()
    ans = a.evaluate(f"() => ({'LR_CURRICULUM' if label == 'academy' else 'LR_GYM'}).answerKey(({'LR_CURRICULUM' if label == 'academy' else 'LR_GYM'}).currentRound(({'LR_CURRICULUM' if label == 'academy' else 'LR_GYM'}).loadStats(localStorage)))")
    mod = 'LR_CURRICULUM' if label == 'academy' else 'LR_GYM'
    attr = 'data-curr' if label == 'academy' else 'data-gym'
    a.locator(f'{round_sel.split(" ")[0]} .choice[{attr}="{ans}"]').first.click()
    a.wait_for_selector('#' + ('currNext' if label == 'academy' else 'gymNext'))
    q_after = a.locator('#modalBody .lask').first.inner_text()
    assert q_before == q_after, f'{label}: feedback changed the question/speaker:\n{q_before}\n!=\n{q_after}'
    print(f'PASS {label}: answered question and speaker retained through feedback')
    # Next advances to a different round
    a.locator('#' + ('currNext' if label == 'academy' else 'gymNext')).click()
    a.wait_for_selector(round_sel)
    q_next = a.locator('#modalBody .lask').first.inner_text()
    assert q_next != q_before, f'{label}: Next did not advance'
    print(f'PASS {label}: Next advances to the new question')

    # stale tab: b still shows round 0; a answered -> b click refused with note, no double count
    s_before = json.loads(a.evaluate("k => localStorage.getItem(k)", key))
    b.locator(f'{round_sel.split(" ")[0]} .choice').first.click()
    b.wait_for_timeout(400)
    s_after = json.loads(b.evaluate("k => localStorage.getItem(k)", key))
    assert s_after == s_before, f'{label}: stale tab changed storage {s_before} -> {s_after}'
    assert 'changed in another tab' in b.locator('#' + note_id).inner_text(), f'{label}: missing status note'
    print(f'PASS {label}: stale tab click refused with status, storage unchanged')

    # Escape returns focus to the visible launcher
    b.keyboard.press('Escape')
    b.wait_for_timeout(300)
    focused = b.evaluate("() => (document.activeElement && document.activeElement.id) || ''")
    assert focused == launcher.lstrip('#'), f'{label}: focus after Escape = {focused!r}'
    print(f'PASS {label}: Escape restores focus to {launcher}')
    assert not errs, f'{label} page errors: ' + '; '.join(errs)
    browser.close()


def main():
    with sync_playwright() as pw:
        run_module(pw, '#currBtn', 'lantern.curriculum.v1', '#currRound .opts .choice', 'currNote', 'academy')
        run_module(pw, '#gymBtn', 'lantern.gym.v1', '#gymRound .opts .choice', 'gymNote', 'gym')
    print('ALL PASSED practice-feedback')


if __name__ == '__main__':
    main()
