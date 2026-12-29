import sys; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *
with sync_playwright() as pw:
    r = Run('smoke', pw=pw, instant=False)
    r.shot('title')
    r.click('#newBtn'); r.page.wait_for_timeout(200)
    r.page.fill('#nameIn', 'Tester'); r.click('#nameGo')
    r.shot('intro')
    for _ in range(4): r.click('#introNext'); r.page.wait_for_timeout(100)
    r.page.wait_for_timeout(700)
    r.shot('intro-dlg')
    r.plan = {'intro.3': 'a'}
    dialogue = r.dialog()
    print(dialogue)
    r.page.wait_for_timeout(300)
    r.shot('world')
    pos = r.js('() => window.__LR.pos()')
    print('pos', pos)
    print(r.errors)
    r.close()
    if dialogue != ['intro.' + str(i) for i in range(1,6)] or pos != [20,7,'district'] or r.errors:
        raise AssertionError((dialogue, pos, r.errors))
    print('PASS smoke')
