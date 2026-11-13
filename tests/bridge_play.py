"""Shared helpers for playing the Bridge of Always (v0.8.0) in tests. `press(sel)` is the caller's way to activate a button
(a touch tap, a mouse click, or focus + Enter)."""
def br(r): return r.js("() => window.__LR.bridge()")
def br_idle(r, ms=25000):
    """wait until the bridge is open and nothing is moving; returns its state"""
    for _ in range(ms // 100):
        b = br(r)
        if b and not b['busy']: return b
        r.page.wait_for_timeout(100)
    return br(r)
def br_msg(r): return r.js("() => { const m = document.querySelector('#brMsg'); return m && !m.hidden ? [m.className, m.textContent] : null; }")
def br_task(r): return r.js("() => document.querySelector('#brTask').textContent")
def br_k(b, cid): return [w[0] for w in b['who']].index(cid)
def br_pick(r, press, cid):
    b = br(r); press(f'#brTray .brwho[data-k="{br_k(b, cid)}"]'); r.page.wait_for_timeout(120)
def br_send(r, press, cid, pred):
    """pick a traveller, say what it will do, and wait for it to finish"""
    br_pick(r, press, cid); press(f'#brPred .brp[data-p="{pred}"]'); r.page.wait_for_timeout(150)
    return br_idle(r)
def br_rebuild(r, press, q):
    press(f'#brSigns .brsign[data-q="{q}"]'); r.page.wait_for_timeout(150)
    return br_idle(r)
def br_quick(r, press):
    """play every remaining bridge the short way: send the counterexample, rebuild on the honest claim. Returns True if each one ended standing."""
    ok = True
    for _ in range(4):
        b = br_idle(r)
        if not b: return False
        cid = next(w[0] for w in b['who'] if w[2] == 'counter')
        b = br_send(r, press, cid, 'counter'); ok = ok and b['phase'] == 'broken' and b['deck'] == 'broken'
        press('#brNext'); r.page.wait_for_timeout(200); br_idle(r)
        b = br_rebuild(r, press, 'honest'); ok = ok and b['phase'] == 'done' and b['pier'] and b['deck'] == 'whole'
        last = b['i'] == 3
        press('#brNext'); r.page.wait_for_timeout(400)
        if last: break
    return ok
