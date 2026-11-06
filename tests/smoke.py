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
    print(r.dialog())
    r.page.wait_for_timeout(300)
    r.shot('world')
    print('pos', r.js('() => window.__LR.pos()'))
    print(r.errors)
    r.close()
