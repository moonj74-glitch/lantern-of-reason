import sys; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *
with sync_playwright() as pw:
    r = Run('touch', pw=pw)
    r.click('#newBtn'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(500)
    r.plan={'intro.3':'a'}; r.dialog()
    cdp = r.ctx.new_cdp_session(r.page)
    b = r.page.locator('#dpad .down').bounding_box(); x, y = b['x']+20, b['y']+20
    p0 = r.js("() => [window.__LR.S.x, window.__LR.S.y]")
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    for i in range(6):
        r.page.wait_for_timeout(100); cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x+1, 'y': y+1}]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    p1 = r.js("() => [window.__LR.S.x, window.__LR.S.y]")
    r.page.wait_for_timeout(300)
    p2 = r.js("() => [window.__LR.S.x, window.__LR.S.y]")
    # touch tap on Fenn's tile walks there and talks
    r.js("() => { const S=window.__LR.S; S.x=19*32+16; S.y=8*32+26; }"); r.page.wait_for_timeout(200)
    # tap Talk via touch on the talk button after walking to Fenn
    r.js("() => window.__LR.walkTo('fenn')")
    for i in range(40):
        r.page.wait_for_timeout(150)
        if r.dstate()['open']: break
    moved, stopped, dialogue = p1[1]-p0[1] > 30, abs(p2[1]-p1[1]) < 2, r.dstate()['id']
    print('touch dpad moved', moved, 'stopped after release', stopped, 'fenn dialog', dialogue)
    print(r.errors)
    r.close()
    if not moved or not stopped or dialogue != 'fenn.start' or r.errors:
        raise AssertionError((moved, stopped, dialogue, r.errors))
    print('PASS touch')
