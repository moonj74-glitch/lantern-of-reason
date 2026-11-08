"""Touch controls (v0.6.6): a tap shows where it sends you, a tap on a wall shows a cross and doesn't move you, holding a
finger down and dragging steers the walk, and the smoothly following camera stays in step with taps: tapping a person
on screen while the camera is still catching up reaches that person. Emulated iPhone 13 touch, not a real device.
Usage: python3 tests/controls.py"""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

def screen_of(r, wx, wy):
    cx, cy, z = r.js("() => window.__LR.cam()"); return ((wx - cx) * z, (wy - cy) * z)
def tile_screen(r, tx, ty): return screen_of(r, tx * 32 + 16, ty * 32 + 16)
def wait_still(r, limit=6000):
    for _ in range(limit // 100):
        r.page.wait_for_timeout(100)
        if not r.js('() => window.__LR.walking()'): return True
    return False

with sync_playwright() as pw:
    r = Run('CONTROLS', pw=pw)
    checks = []
    try:
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog(); r.settle(); r.page.wait_for_timeout(400)
        x0, y0, _ = r.js('() => window.__LR.pos()')
        # 1. a tap on open ground three tiles down: a marker, then the walk ends on that tile
        tx, ty = x0, y0 + 3
        sx, sy = tile_screen(r, tx, ty); r.page.mouse.click(sx, sy); r.page.wait_for_timeout(120)
        fx = r.js('() => window.__LR.tapFx()')
        checks.append(('a tap on open ground shows where it sends you', bool(fx) and fx['ok'] and fx['walking']))
        wait_still(r); p = r.js('() => window.__LR.pos()')
        checks.append(('the walk ends on the tapped tile', (p[0], p[1]) == (tx, ty)))
        # 2. a tap on a wall: a cross, and no movement
        wall = r.js("""() => { const S = window.__LR.S, m = window.__LR.mapGrid(); const [px, py] = window.__LR.pos();
            for (let d = 1; d < 8; d++) for (const [dx, dy] of [[0, -d], [d, 0], [-d, 0], [0, d]]) { const x = px + dx, y = py + dy; if (m.solid(x, y)) return [x, y]; } return null; }""")
        before = r.js('() => window.__LR.pos()')
        sx, sy = tile_screen(r, *wall); r.page.mouse.click(sx, sy); r.page.wait_for_timeout(150)
        fx = r.js('() => window.__LR.tapFx()')
        r.page.wait_for_timeout(500)
        checks.append(('a tap on a wall shows a cross and does not move you', bool(fx) and not fx['ok'] and r.js('() => window.__LR.pos()') == before))
        # 3. hold and drag: the walk follows the finger
        p = r.js('() => window.__LR.pos()'); start = tile_screen(r, p[0], p[1] + 1)
        goal_t = (p[0] + 3, p[1] + 2); 
        r.page.mouse.move(*start); r.page.mouse.down()
        for i in range(1, 9):
            gx, gy = tile_screen(r, *goal_t); r.page.mouse.move(start[0] + (gx - start[0]) * i / 8, start[1] + (gy - start[1]) * i / 8); r.page.wait_for_timeout(90)
        r.page.wait_for_timeout(1500); r.page.mouse.up(); wait_still(r)
        q = r.js('() => window.__LR.pos()')
        checks.append(('holding and dragging steers the walk to where the finger ends', abs(q[0] - goal_t[0]) + abs(q[1] - goal_t[1]) <= 1))
        # 4. tap a person while the camera is still catching up
        r.js("() => window.__LR.walkTile(" + str(q[0]) + "," + str(q[1] + 4) + ")"); r.page.wait_for_timeout(250)
        moving_cam = r.js("() => window.__LR.walking()")
        vw, vh = r.page.viewport_size['width'], r.page.viewport_size['height']
        pick = None
        for eid in r.js("() => window.__LR.ents()"):
            ep = r.js(f"() => window.__LR.entKind('{eid}')")
            if ep[0] != 'npc': continue
            sx, sy = screen_of(r, ep[1] * 32 + 16, ep[2] * 32 + 18)
            if 40 < sx < vw - 40 and 160 < sy < vh - 260: pick = (eid, sx, sy); break
        clicked = None
        if pick: r.page.mouse.click(pick[1], pick[2]); clicked = pick[0]
        for _ in range(80):
            r.page.wait_for_timeout(100)
            if r.dstate()['open']: break
        checks.append(('tapping a person on screen while walking (camera still following) reaches that person (%s)' % clicked,
                       bool(pick) and moving_cam and r.dstate()['open'] and r.js('() => window.__LR.near()') == clicked))
        checks.append(('no page errors', not r.errors))
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
