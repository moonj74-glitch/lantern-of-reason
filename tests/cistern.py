"""The Cistern (v0.8.2): the validity bench played as a toy, in a real browser (Chromium).
Plays all four cisterns the way a player would, wrong moves first: pick a situation, say what pouring it will do (won't
pour, holds, leaks), watch, and call each vessel sealed or leaky. Checks the demonstration (one move of each kind, then your
turn), that wrong guesses and wrong calls are played out and explained, that "sealed" is earned by Mira's tries, help that
fades, leave and resume, reload, the card once, replay, the Workshop's list, storage, announcements, and that the stage,
the argument, the situations and the choices are on screen together without scrolling the panel.
Usage: python3 tests/cistern.py [13|SE|desktop|K]   (13 = iPhone 13 with touch taps, the default; K = desktop, keyboard only)"""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *
from bridge_play import *

MODE = sys.argv[1] if len(sys.argv) > 1 else '13'
DEVICE = {'13': 'iPhone 13', 'SE': 'iPhone SE', 'desktop': None, 'K': None}[MODE]
TOUCH = MODE in ('13', 'SE')
AKEY = 'lantern.academy.v1'
CAMP = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.restore.recovery.v1']
BENCH = '#modalBody .acbench[data-b="3"]'
TITLE = "() => document.querySelector('#modalBody .acbench[data-b=\"3\"]').textContent"
def stored(r, keys): return r.js("(ks) => Object.fromEntries(ks.map((k) => [k, localStorage.getItem(k)]))", keys)
LAYOUT = []
SEEN = """(sels) => {
  const vw = innerWidth, vh = innerHeight, out = [];
  for (const sel of sels) for (const el of document.querySelectorAll(sel)) {
    if (el.hidden || el.offsetParent === null) continue;
    const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, top = document.elementFromPoint(cx, cy);
    out.push({ sel, on: b.top >= -0.5 && b.left >= -0.5 && b.bottom <= vh + 0.5 && b.right <= vw + 0.5, free: !!top && (top === el || el.contains(top) || top.contains(el)), h: Math.round(b.height), top: Math.round(b.top), bottom: Math.round(b.bottom) });
  }
  const body = document.querySelector('#modalBody'), panel = document.querySelector('#modal .mpanel');
  return { items: out, scrolled: (body ? body.scrollTop : 0) + (panel ? panel.scrollTop : 0) + document.querySelector('#modal').scrollTop, wide: document.documentElement.scrollWidth > vw + 1 };
}"""
def layout(r, label, sels, need, first_only=()):
    """every element matched by `need` must be present, fully on screen and uncovered; for `first_only` selectors only the first match must be"""
    m = r.js(SEEN, sels); items = m['items']; bad = []
    for sel in sels:
        mine = [it for it in items if it['sel'] == sel]
        if sel in need and not mine: bad.append(sel + ' missing')
        for it in (mine[:1] if sel in first_only else mine):
            if not (it['on'] and it['free']): bad.append(f"{sel} off screen or covered ({it['top']}-{it['bottom']})")
            if sel in ('#ciTray .ciwho', '#ciPred .cip', '#ciNext', '#ciSealed', '#ciLeaky') and it['h'] < 40: bad.append(f"{sel} only {it['h']}px tall")
    stage = next((it for it in items if it['sel'] == '.cistage'), None)
    if stage and stage['h'] < 110: bad.append(f"stage only {stage['h']}px")
    if m['scrolled']: bad.append('the panel scrolled')
    if m['wide']: bad.append('sideways scroll')
    LAYOUT.append({'moment': label, 'stage': stage and [stage['top'], stage['bottom']], 'problems': bad})
    return not bad

with sync_playwright() as pw:
    r = Run('CISTERN-' + MODE, pw=pw, device=DEVICE)
    checks = []
    def press(sel):
        loc = r.page.locator(sel).first
        if MODE == 'K': loc.focus(); r.page.keyboard.press('Enter')
        elif TOUCH: loc.tap()
        else: loc.click()
        r.page.wait_for_timeout(70)
    def to_workshop():
        r.js("() => window.__LR.walkTo('argdoor')")
        for n in range(600):
            if r.js("() => !!document.querySelector('#modalBody .acbench')"): return True
            if n % 100 == 99: r.js("() => window.__LR.walkTo('argdoor')")
            if r.dstate()['open']: r.dialog()
            r.page.wait_for_timeout(100)
        return False
    def fate_k(c, fate): return next(j for j, x in enumerate(c['tray']) if x[1] == fate)
    def asks(): return r.js("() => { const p = document.querySelector('#ciPred'); return !!p && !p.hidden && /Ask:/.test(p.textContent); }")
    def pick(k): press(f'#ciTray .ciwho[data-k="{k}"]'); r.page.wait_for_timeout(150)
    def predict(p): press(f'#ciPred .cip[data-p="{p}"]'); r.page.wait_for_timeout(150); return ci_idle(r)
    try:
        camp0 = stored(r, CAMP)
        r.click('#academyBtn'); r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.page.wait_for_timeout(200)
        for _ in range(4):
            if r.js("() => window.__LR.screen") != 'intro': break
            r.click('#introNext'); r.page.wait_for_timeout(100)
        r.page.wait_for_timeout(700); r.dialog(); r.settle()
        ok = to_workshop()
        checks.append(('the Workshop lists the validity bench as the Cistern', ok and 'The Cistern' in r.js(TITLE)))
        # ---------- 1. the first cistern: Mira shows one move of each kind, then your turn ----------
        press(BENCH); r.page.wait_for_timeout(300); c = ci(r)
        checks.append(('the first cistern opens with the demonstration running and everything locked', bool(c) and c['i'] == 0 and c['stage'] == 'show' and c['busy'] and r.js("() => [...document.querySelectorAll('#ciTray .ciwho, #ciSealed, #ciLeaky')].every((x) => x.disabled)")))
        c = ci_idle(r)
        marks = r.js("() => [...document.querySelectorAll('#ciTray .ciwho')].map((b) => b.className)")
        r.page.wait_for_timeout(300)   # announcements are batched (150 ms): let the last one land before reading the log
        sr = ' '.join(r.js("() => window.__LR.sr()"))
        checks.append(('SHOW: Mira pours one that won’t pour and one that holds, then tries every way to make it leak, and calls it sealed',
                       c['vi'] == 0 and c['phase'] == 'vdone' and c['ves'] == 'sealed' and c['miss'] == 0 and sum('f-nopour' in m for m in marks) == 1 and sum('f-holds' in m for m in marks) == 1
                       and 'Try: ' in sr and 'sealed. Valid' in sr and 'Not sound: premise 1 is false in the real world' in r.js("() => document.querySelector('.citag').textContent")))
        checks.append(('the demonstration never pours a leak', not any('f-leak' in m for m in marks)))
        checks.append(('layout: the sealed vessel and Next are on screen', layout(r, 'cistern 1: demo done', ['.cistage', '#ciNext'], ['.cistage', '#ciNext'])))
        press('#ciNext'); r.page.wait_for_timeout(300); c = ci_idle(r)
        checks.append(('then the second vessel is yours', c['vi'] == 1 and c['phase'] == 'pour' and not c['sealed'] and 'Your turn' in ci_task(r)))
        checks.append(('layout: the stage, the call buttons and the first situation are on screen together', layout(r, 'cistern 1: your turn', ['.cistage', '#ciSealed', '#ciLeaky', '#ciTray .ciwho'], ['.cistage', '#ciSealed', '#ciTray .ciwho'], first_only=('#ciTray .ciwho',))))
        hk = fate_k(c, 'holds'); pick(hk)
        pred_text = r.js("() => document.querySelector('#ciPred').textContent")
        checks.append(('picking a situation asks what pouring it will do, shows who is in it, and offers the questions to ask', 'what happens' in pred_text and 'Tom: cat, black' in pred_text and asks()))
        checks.append(('layout: the stage and all three choices are on screen together', layout(r, 'cistern 1: situation picked', ['.cistage', '#ciPred .cip'], ['.cistage', '#ciPred .cip'])))
        c = predict('leak'); m = ci_msg(r)
        checks.append(('a wrong guess is played out, not refused: it holds, and why is explained', c['ves'] == 'holds' and c['miss'] == 1 and bool(m) and 'bad' in m[0] and 'Holds:' in m[1]))
        checks.append(('the poured situation says what it did, in words', 'held' in r.js("(k) => document.querySelector('#ciTray .ciwho[data-k=\"' + k + '\"]').textContent", hk)))
        checks.append(('layout: after a long explanation the stage and the call buttons still fit', layout(r, 'cistern 1: wrong guess', ['.cistage', '#ciMsg', '#ciSealed'], ['.cistage', '#ciMsg', '#ciSealed'])))
        press('#ciSealed'); r.page.wait_for_timeout(200); c = ci_idle(r); m = ci_msg(r)
        checks.append(('calling a leaky vessel sealed is played out: Mira pours the leak, and it is a miss', c['miss'] == 2 and c['ves'] == 'leak' and c['phase'] == 'done' and bool(m) and 'Leaks:' in m[1] and 'invalid' in r.js("() => document.querySelector('.citag').textContent").lower()))
        checks.append(('the first cistern is done and saved', r.js("() => window.__LR.S.ac.benches.validity") == 1 and r.js("() => !!window.__LR.S.ac.skills.validity.show")))
        checks.append(('layout: the lesson and Next are on screen', layout(r, 'cistern 1: done', ['.cistage', '.thlesson', '#ciNext'], ['.cistage', '.thlesson', '#ciNext'])))
        # ---------- 2. the second cistern, with help: a wrong call on a sealed vessel, then a right "it leaks" that must be shown ----------
        press('#ciNext'); r.page.wait_for_timeout(500); c = ci_idle(r)
        checks.append(('Next opens the second cistern, with help', c['i'] == 1 and c['stage'] == 'guide' and c['vi'] == 0 and c['help']))
        nk = fate_k(c, 'nopour'); pick(nk); c = predict('nopour'); m = ci_msg(r)
        checks.append(('a right guess is confirmed, and the false premise is named on the stage and in words', c['ves'] == 'lid' and c['miss'] == 0 and bool(m) and 'good' in m[0] and 'premise' in m[1] and 'is false here' in r.js("(k) => document.querySelector('#ciTray .ciwho[data-k=\"' + k + '\"] .cidid').textContent", nk)))
        press('#ciLeaky'); r.page.wait_for_timeout(200); c = ci_idle(r)
        sr = ' '.join(r.js("() => window.__LR.sr()"))
        checks.append(('calling a sealed vessel leaky is played out: Mira tries to make it leak and every try breaks a premise', c['miss'] == 1 and c['ves'] == 'sealed' and c['phase'] == 'vdone' and 'Try: Ember not green, still a dragon' in sr))
        press('#ciNext'); r.page.wait_for_timeout(300); c = ci_idle(r)
        press('#ciLeaky'); r.page.wait_for_timeout(200); c = ci_idle(r); m = ci_msg(r)
        checks.append(('a right "it leaks" is not a miss, but must still be shown', c['called'] and c['miss'] == 1 and c['phase'] == 'pour' and bool(m) and 'show it' in m[1] and r.js("() => document.querySelector('#ciLeaky').disabled")))
        lk = fate_k(c, 'leak'); pick(lk); c = predict('leak')
        checks.append(('pouring the leak finishes the cistern', c['ves'] == 'leak' and c['phase'] == 'done' and r.js("() => !!window.__LR.S.ac.skills.validity.guide")))
        # ---------- 3. leave, come back, reload ----------
        press('#ciNext'); r.page.wait_for_timeout(500); c = ci_idle(r)
        pick(fate_k(c, 'holds')); c = predict('holds')
        press('#ciLeave'); r.page.wait_for_timeout(300)
        checks.append(('Leave goes back to the Workshop\'s list, which keeps your place', ci(r) is None and 'Step 3' in r.js(TITLE)))
        press(BENCH); r.page.wait_for_timeout(300); c = ci_idle(r)
        checks.append(('coming back starts the third cistern afresh', c['i'] == 2 and c['vi'] == 0 and c['ves'] == 'empty' and c['miss'] == 0))
        press('#modalClose'); r.page.wait_for_timeout(200); r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(300)
        r.load(); r.click('#academyBtn'); r.page.wait_for_timeout(800); r.settle()
        to_workshop(); press(BENCH); r.page.wait_for_timeout(300); c = ci_idle(r)
        checks.append(('after a reload the third cistern is still next', c['i'] == 2 and r.js("() => window.__LR.S.ac.benches.validity") == 2))
        # ---------- 4. the third cistern: practice, help after one miss ----------
        pick(fate_k(c, 'holds')); no_help = not asks(); c = predict('nopour')
        pick(fate_k(c, 'nopour')); helped = asks(); c = predict('nopour')
        checks.append(('PRACTICE: no help at first; after one miss the questions are offered', c['stage'] == 'practice' and no_help and helped and c['miss'] == 1))
        c = ci_call(r, press, 'sealed')
        checks.append(('a right "sealed" is confirmed after Mira’s tries, and the vessel is called sound', c['ves'] == 'sealed' and c['miss'] == 1 and 'Sound: its premises are true as well' in r.js("() => document.querySelector('.citag').textContent")))
        for _ in range(2):
            press('#ciNext'); r.page.wait_for_timeout(300); c = ci_idle(r)
            pick(fate_k(c, 'leak')); c = predict('leak')
        checks.append(('the third cistern’s two leaky vessels are shown leaking', c['vi'] == 2 and c['phase'] == 'done' and r.js("() => !!window.__LR.S.ac.skills.validity.practice")))
        press('#ciNext'); r.page.wait_for_timeout(500); c = ci_idle(r)
        # ---------- 5. the last cistern, on your own ----------
        cards0 = r.js("() => window.__LR.S.ac.cardOrder.length")
        pick(fate_k(c, 'holds')); c = predict('leak'); pick(fate_k(c, 'nopour')); still_none = not asks(); c = predict('holds')
        pick(fate_k(c, 'leak')); helped = asks(); c = predict('leak')
        checks.append(('APPLY: no help after one miss, help after two; the leak is found', c['stage'] == 'apply' and still_none and helped and c['miss'] == 2 and c['phase'] == 'done'))
        a = r.js("() => window.__LR.S.ac")
        checks.append(('every stage of the skill is earned and the bench is finished', all(a['skills']['validity'].get(g) for g in ('show', 'guide', 'practice', 'apply')) and a['benches']['validity'] == 4))
        press('#ciNext'); r.page.wait_for_timeout(600)
        card = r.js("() => { const c = document.querySelector('#modalBody .accard.big b'); return c && c.textContent; }")
        a = r.js("() => window.__LR.S.ac")
        checks.append(('finishing gives the Valid Isn’t True card, once', card == 'Valid Isn’t True' and bool(a['cards'].get('validity')) and len(a['cardOrder']) == cards0 + 1))
        press('#wsBack'); r.page.wait_for_timeout(300)
        # ---------- 6. replay ----------
        press(BENCH); r.page.wait_for_timeout(300); c = ci_idle(r)
        checks.append(('a finished bench starts again from the first cistern', c['i'] == 0))
        ok = ci_quick(r, press)
        r.page.wait_for_timeout(300)
        checks.append(('replaying gives no second card and keeps the bench finished', ok and len(r.js("() => window.__LR.S.ac.cardOrder")) == cards0 + 1 and r.js("() => window.__LR.S.ac.benches.validity") == 4))
        if r.js("() => !!document.querySelector('#wsBack')"): press('#wsBack'); r.page.wait_for_timeout(300)
        press('#wsLeave'); r.page.wait_for_timeout(300)
        # ---------- 7. storage, backups, announcements ----------
        r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(300)
        checks.append(('the campaign\'s storage never changed', stored(r, CAMP) == camp0))
        bk = r.js("() => window.__LR.backup()"); saved = json.loads(r.js(f"() => localStorage.getItem('{AKEY}')"))
        notm = lambda d: {k: v for k, v in (d or {}).items() if k != 'tm'}
        checks.append(('a backup made now holds this Academy (it passes the backup check)', bk['ok'] and notm(bk['academy']) == notm(saved)))
        sr = ' | '.join(r.js("() => window.__LR.sr()"))
        checks.append(('what happens at the cistern is announced in words', 'The Cistern' in sr and 'Won’t pour' in sr and 'Leaks:' in sr and 'Holds:' in sr and 'Premise 1:' in sr))
        bad_layout = [x for x in LAYOUT if x['problems']]
        checks.append((f'layout: {len(LAYOUT)} moments measured, all fit without scrolling the panel', not bad_layout))
        for x in bad_layout: print('LAYOUT', x)
        (SHOTS / f'cistern-layout-{MODE}.json').write_text(json.dumps(LAYOUT, indent=1))
        checks.append(('no page errors', not r.errors))
        if r.errors: print('\n'.join(r.errors[:10]))
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
