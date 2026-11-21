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

# ---------- v0.8.1: the Keystone Arch ----------
def ar(r): return r.js("() => window.__LR.arch()")
def ar_idle(r, ms=25000):
    """wait until the arch is open and nothing is moving; returns its state"""
    for _ in range(ms // 100):
        a = ar(r)
        if a and not a['busy']: return a
        r.page.wait_for_timeout(100)
    return ar(r)
def ar_msg(r): return r.js("() => { const m = document.querySelector('#arMsg'); return m && !m.hidden ? [m.className, m.textContent] : null; }")
def ar_task(r): return r.js("() => document.querySelector('#arTask').textContent")
def ar_key(r, press, k):
    press(f'#arTray .arstone[data-k="{k}"]'); r.page.wait_for_timeout(120); return ar_idle(r)
def ar_pull(r, press, k, pred):
    """pick a stone, say what pulling it will do ('premise': the arch sags; 'neither': nothing moves), wait for it to finish"""
    press(f'#arTray .arstone[data-k="{k}"]'); r.page.wait_for_timeout(120); press(f'#arPred .arp[data-p="{pred}"]'); r.page.wait_for_timeout(150)
    return ar_idle(r)
def ar_quick(r, press):
    """play every remaining arch the right way: set the keystone, pull each stone with the right prediction. True if each ended done."""
    ok = True
    for _ in range(4):
        a = ar_idle(r)
        if not a: return False
        if a['phase'] == 'key': a = ar_key(r, press, a['ci'])
        for k, state, role in a['stones']:
            if state == 'ring': a = ar_pull(r, press, k, role)
        ok = ok and a['phase'] == 'done'
        last = a['i'] == 3
        press('#arNext'); r.page.wait_for_timeout(400)
        if last: break
    return ok

# ---------- v0.8.2: the Cistern ----------
def ci(r): return r.js("() => window.__LR.cistern()")
def ci_idle(r, ms=40000):
    """wait until the cistern is open and nothing is moving; returns its state"""
    for _ in range(ms // 100):
        c = ci(r)
        if c and not c['busy']: return c
        r.page.wait_for_timeout(100)
    return ci(r)
def ci_msg(r): return r.js("() => { const m = document.querySelector('#ciMsg'); return m && !m.hidden ? [m.className, m.textContent] : null; }")
def ci_task(r): return r.js("() => document.querySelector('#ciTask').textContent")
def ci_k(c, sid): return [x[0] for x in c['tray']].index(sid)
def ci_pour(r, press, k, pred):
    """pick a situation, say what pouring it will do ('nopour', 'holds' or 'leak'), wait for it to finish"""
    press(f'#ciTray .ciwho[data-k="{k}"]'); r.page.wait_for_timeout(120); press(f'#ciPred .cip[data-p="{pred}"]'); r.page.wait_for_timeout(150)
    return ci_idle(r)
def ci_call(r, press, call):
    press('#ciSealed' if call == 'sealed' else '#ciLeaky'); r.page.wait_for_timeout(150); return ci_idle(r)
def ci_quick(r, press):
    """play every remaining cistern the short way: pour the leak into a leaky vessel, call a sealed one sealed. True if each step ended done."""
    ok = True
    for _ in range(30):
        c = ci_idle(r)
        if not c: return ok
        if c['phase'] in ('vdone', 'done'):
            last = c['phase'] == 'done' and c['i'] == 3
            press('#ciNext'); r.page.wait_for_timeout(400)
            if last: return ok
            continue
        if c['sealed']: c = ci_call(r, press, 'sealed'); ok = ok and c['ves'] == 'sealed'
        else:
            k = next(j for j, x in enumerate(c['tray']) if x[1] == 'leak')
            c = ci_pour(r, press, k, 'leak'); ok = ok and c['ves'] == 'leak'
    return False
