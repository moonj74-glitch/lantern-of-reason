"""The Keystone Arch (v0.8.1): the premises-and-conclusions bench played as a toy, in a real browser (Chromium).
Plays all four arches the way a player would, wrong moves first: pick the keystone (a wrong one wobbles and falls back), then
pull each stone and say first what will happen (the arch sags for a premise; nothing moves for a remark). Checks the
demonstration (one move of each kind, then your turn), help that fades, feedback, leave and resume, reload, the card once,
replay, the Workshop's list, storage, announcements, and that the stage, the stones and the choices are on screen together
without scrolling the panel.
Usage: python3 tests/arch.py [13|SE|desktop|K]   (13 = iPhone 13 with touch taps, the default; K = desktop, keyboard only)"""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *
from bridge_play import *

MODE = sys.argv[1] if len(sys.argv) > 1 else '13'
DEVICE = {'13': 'iPhone 13', 'SE': 'iPhone SE', 'desktop': None, 'K': None}[MODE]
TOUCH = MODE in ('13', 'SE')
AKEY = 'lantern.academy.v1'
CAMP = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.restore.recovery.v1']
FIRST = "() => document.querySelector('#modalBody .acbench[data-b=\"0\"]').textContent"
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
            if sel in ('#arTray .arstone', '#arPred .arp', '#arNext') and it['h'] < 40: bad.append(f"{sel} only {it['h']}px tall")
    stage = next((it for it in items if it['sel'] == '.arstage'), None)
    if stage and stage['h'] < 110: bad.append(f"stage only {stage['h']}px")
    if m['scrolled']: bad.append('the panel scrolled')
    if m['wide']: bad.append('sideways scroll')
    LAYOUT.append({'moment': label, 'stage': stage and [stage['top'], stage['bottom']], 'problems': bad})
    return not bad

with sync_playwright() as pw:
    r = Run('ARCH-' + MODE, pw=pw, device=DEVICE)
    checks = []
    def press(sel):
        loc = r.page.locator(sel).first
        if MODE == 'K': loc.focus(); r.page.keyboard.press('Enter')
        elif TOUCH: loc.tap()
        else: loc.click()
        r.page.wait_for_timeout(70)
    def to_workshop():
        r.js("() => window.__LR.walkTo('argdoor')")
        for _ in range(150):
            if r.js("() => !!document.querySelector('#modalBody .acbench')"): return True
            if r.dstate()['open']: r.dialog()
            r.page.wait_for_timeout(100)
        return False
    def role_of(a, k): return a['stones'][k][2]
    def test_all(a):
        for k2, state, role in a['stones']:
            if state == 'ring': a = ar_pull(r, press, k2, role)
        return a
    try:
        camp0 = stored(r, CAMP)
        r.click('#academyBtn'); r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.page.wait_for_timeout(200)
        for _ in range(4):
            if r.js("() => window.__LR.screen") != 'intro': break
            r.click('#introNext'); r.page.wait_for_timeout(100)
        r.page.wait_for_timeout(700); r.dialog(); r.settle()
        ok = to_workshop()
        checks.append(('the Workshop lists the first bench as the Keystone Arch', ok and 'Keystone Arch' in r.js(FIRST)))
        # ---------- 1. the first arch: Mira shows one move of each kind, then your turn ----------
        press('#modalBody .acbench[data-b="0"]'); r.page.wait_for_timeout(300); a = ar(r)
        checks.append(('the first arch opens with the demonstration running and the stones locked', bool(a) and a['i'] == 0 and a['stage'] == 'show' and a['busy'] and r.js("() => [...document.querySelectorAll('#arTray .arstone')].every((x) => x.disabled)")))
        a = ar_idle(r)
        checks.append(('SHOW: Mira sets the keystone and pulls one premise herself (the arch sags and she puts it back), then it is your turn',
                       a['stones'][a['ci']][1] == 'key' and sum(1 for x in a['stones'] if x[1] == 'holds') == 1 and a['phase'] == 'pull' and 'Your turn' in ar_task(r) and 'Mira lifts the keystone' in ' '.join(r.js("() => window.__LR.sr()"))))
        checks.append(('layout: the stage and the first stone are on screen together', layout(r, 'arch 1: your turn', ['.arstage', '#arTray .arstone', '#arSay'], ['.arstage', '#arTray .arstone'], first_only=('#arTray .arstone',))))
        rem = next(x[0] for x in a['stones'] if x[2] == 'neither')
        press(f'#arTray .arstone[data-k="{rem}"]'); r.page.wait_for_timeout(150)
        pred_text = r.js("() => document.querySelector('#arPred').textContent")
        checks.append(('picking a stone asks what pulling it will do, with the question to ask offered as help', 'what will happen' in pred_text and 'reason to believe the keystone' in pred_text))
        checks.append(('layout: the stage and both choices are on screen together', layout(r, 'arch 1: remark picked', ['.arstage', '#arPred .arp'], ['.arstage', '#arPred .arp'])))
        press('#arPred .arp[data-p="premise"]'); a = ar_idle(r); m = ar_msg(r)
        checks.append(('a wrong guess is played out, not refused: the remark comes out, nothing moves, and why is explained', a['stones'][rem][1] == 'remark' and a['sag'] == 0 and a['miss'] == 1 and bool(m) and 'bad' in m[0] and 'remark' in m[1]))
        checks.append(('the pulled stone says what it did, in words', 'held nothing up' in r.js("(k) => document.querySelector('#arTray .arstone[data-k=\"' + k + '\"]').textContent", rem)))
        k = next(x[0] for x in a['stones'] if x[1] == 'ring')
        press(f'#arTray .arstone[data-k="{k}"]'); press('#arPred .arp[data-p="premise"]'); r.page.wait_for_timeout(900); mid = ar(r)
        checks.append(('pulling a premise makes the arch sag while it is out', mid['sag'] == 1))
        a = ar_idle(r); m = ar_msg(r)
        checks.append(('then it goes back in, and a right guess is confirmed', a['stones'][k][1] == 'holds' and a['sag'] == 0 and bool(m) and 'good' in m[0] and 'premise' in m[1]))
        a = test_all(a)
        checks.append(('the first arch is done and saved: every premise holds it up, the remark is set aside', a['phase'] == 'done' and r.js("() => window.__LR.S.ac.benches.argument") == 1 and r.js("() => !!window.__LR.S.ac.skills.argument.show") and 'stands on its 3 premises' in r.js("() => document.querySelector('#arSay').textContent")))
        checks.append(('layout: the finished arch, the lesson and Next are on screen', layout(r, 'arch 1: done', ['.arstage', '.thlesson', '#arNext'], ['.arstage', '.thlesson', '#arNext'])))
        press('#arNext'); r.page.wait_for_timeout(500); a = ar_idle(r)
        checks.append(('Next opens the second arch, with the keystone already set for you', a['i'] == 1 and a['stage'] == 'guide' and a['phase'] == 'pull' and a['stones'][a['ci']][1] == 'key'))
        # ---------- 2. leave, come back, reload ----------
        k = next(x[0] for x in a['stones'] if x[1] == 'ring'); a = ar_pull(r, press, k, role_of(a, k))
        press('#arLeave'); r.page.wait_for_timeout(300)
        checks.append(('Leave goes back to the Workshop\'s list, which keeps your place', ar(r) is None and 'Step 2' in r.js(FIRST)))
        press('#modalBody .acbench[data-b="0"]'); r.page.wait_for_timeout(300); a = ar_idle(r)
        checks.append(('coming back starts the second arch afresh', a['i'] == 1 and all(x[1] in ('key', 'ring') for x in a['stones'])))
        press('#modalClose'); r.page.wait_for_timeout(200); r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(300)
        r.load(); r.click('#academyBtn'); r.page.wait_for_timeout(800); r.settle()
        to_workshop(); press('#modalBody .acbench[data-b="0"]'); r.page.wait_for_timeout(300); a = ar_idle(r)
        checks.append(('after a reload the second arch is still next', a['i'] == 1 and r.js("() => window.__LR.S.ac.benches.argument") == 1))
        # ---------- 3. the second arch, with help ----------
        a = test_all(a)
        checks.append(('GUIDE: every stone tested; the guided stage is earned', a['phase'] == 'done' and r.js("() => !!window.__LR.S.ac.skills.argument.guide")))
        press('#arNext'); r.page.wait_for_timeout(500); a = ar_idle(r)
        # ---------- 4. the third arch: find the keystone yourself, less help ----------
        no_help = r.js("() => { const h = document.querySelector('#arAsk'); return !h || h.hidden; }")
        wrong = next(x[0] for x in a['stones'] if x[2] == 'neither')
        a = ar_key(r, press, wrong); m = ar_msg(r)
        helped = r.js("() => { const h = document.querySelector('#arAsk'); return !!h && !h.hidden && /reasons for/.test(h.textContent); }")
        checks.append(('PRACTICE: no help at first; a wrong keystone wobbles and falls back, is explained, and then the question appears', a['stage'] == 'practice' and no_help and a['phase'] == 'key' and a['stones'][wrong][1] == 'pile' and bool(m) and 'Not the keystone' in m[1] and helped))
        checks.append(('layout: after a long explanation the stage and the first stone still fit', layout(r, 'arch 3: wrong keystone', ['.arstage', '#arMsg', '#arTray .arstone'], ['.arstage', '#arMsg', '#arTray .arstone'], first_only=('#arTray .arstone',))))
        a = ar_key(r, press, a['ci']); m = ar_msg(r)
        checks.append(('the right keystone goes up and the arch is built around it', a['phase'] == 'pull' and a['stones'][a['ci']][1] == 'key' and bool(m) and 'good' in m[0] and all(x[1] == 'ring' for x in a['stones'] if x[0] != a['ci'])))
        a = test_all(a)
        press('#arNext'); r.page.wait_for_timeout(500); a = ar_idle(r)
        # ---------- 5. the last arch, on your own: the remark comes first, the conclusion second ----------
        cards0 = r.js("() => window.__LR.S.ac.cardOrder.length")
        a = ar_key(r, press, 0); still_none = r.js("() => { const h = document.querySelector('#arAsk'); return !h || h.hidden; }")
        checks.append(('APPLY: the first sentence is a remark, not the keystone; no help after one miss', a['stage'] == 'apply' and a['phase'] == 'key' and still_none))
        a = ar_key(r, press, a['ci']); a = test_all(a)
        a = r.js("() => window.__LR.S.ac")
        checks.append(('the last arch is done; every stage of the skill is earned', all(a['skills']['argument'].get(g) for g in ('show', 'guide', 'practice', 'apply')) and a['benches']['argument'] == 4))
        press('#arNext'); r.page.wait_for_timeout(600)
        card = r.js("() => { const c = document.querySelector('#modalBody .accard.big b'); return c && c.textContent; }")
        a = r.js("() => window.__LR.S.ac")
        checks.append(('finishing gives the Premise and Conclusion card, once', card == 'Premise and Conclusion' and bool(a['cards'].get('argument')) and len(a['cardOrder']) == cards0 + 1))
        back = r.js("() => document.querySelector('#wsBack').textContent")
        press('#wsBack'); r.page.wait_for_timeout(300)
        checks.append(('then back to the Workshop', 'Workshop' in back and r.js("() => !!document.querySelector('#modalBody .acbench')")))
        # ---------- 6. replay ----------
        press('#modalBody .acbench[data-b="0"]'); r.page.wait_for_timeout(300); a = ar_idle(r)
        checks.append(('a finished bench starts again from the first arch', a['i'] == 0))
        a = test_all(a)
        checks.append(('replaying gives no second card and keeps the bench finished', len(r.js("() => window.__LR.S.ac.cardOrder")) == cards0 + 1 and r.js("() => window.__LR.S.ac.benches.argument") == 4))
        press('#arLeave'); r.page.wait_for_timeout(300); press('#wsLeave'); r.page.wait_for_timeout(300)
        # ---------- 7. storage, backups, announcements ----------
        r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(300)
        checks.append(('the campaign\'s storage never changed', stored(r, CAMP) == camp0))
        bk = r.js("() => window.__LR.backup()"); saved = json.loads(r.js(f"() => localStorage.getItem('{AKEY}')"))
        notm = lambda d: {k: v for k, v in (d or {}).items() if k != 'tm'}
        checks.append(('a backup made now holds this Academy (it passes the backup check)', bk['ok'] and notm(bk['academy']) == notm(saved)))
        sr = ' | '.join(r.js("() => window.__LR.sr()"))
        checks.append(('what happens at the arch is announced in words', 'The Keystone Arch' in sr and 'a premise' in sr and 'a remark' in sr))
        bad_layout = [x for x in LAYOUT if x['problems']]
        checks.append((f'layout: {len(LAYOUT)} moments measured, all fit without scrolling the panel', not bad_layout))
        for x in bad_layout: print('LAYOUT', x)
        (SHOTS / f'arch-layout-{MODE}.json').write_text(json.dumps(LAYOUT, indent=1))
        checks.append(('no page errors', not r.errors))
        if r.errors: print('\n'.join(r.errors[:10]))
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
