"""The Bridge of Always (v0.8.0): the counterexample bench played as a toy, in a real browser (Chromium).
Plays all four bridges the way a player would, wrong moves first: pick a traveller, say what it will do, watch it turned
back at the gate, cross, or bring the bridge down; then rebuild on the same claim, the opposite and the honest one.
Checks the demonstration (one move, then your turn), help that fades (two questions always / after a miss / after two),
feedback, leave and resume, reload, the card once, replay, the Workshop entry, storage, announcements, and that the stage,
the travellers and the choices are on screen together without scrolling the panel.
Usage: python3 tests/bridge.py [13|SE|desktop|K]   (13 = iPhone 13 with touch taps, the default; K = desktop, keyboard only)"""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *
from bridge_play import *

MODE = sys.argv[1] if len(sys.argv) > 1 else '13'
DEVICE = {'13': 'iPhone 13', 'SE': 'iPhone SE', 'desktop': None, 'K': None}[MODE]
TOUCH = MODE in ('13', 'SE')
AKEY = 'lantern.academy.v1'
CAMP = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.restore.recovery.v1']
def stored(r, keys): return r.js("(ks) => Object.fromEntries(ks.map((k) => [k, localStorage.getItem(k)]))", keys)
LAYOUT = []
SEEN = """(sels) => {   // each thing fully on screen and not covered; the panel itself never scrolled
  const vw = innerWidth, vh = innerHeight, out = [];
  for (const sel of sels) for (const el of document.querySelectorAll(sel)) {
    if (el.hidden || el.offsetParent === null) continue;
    const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, top = document.elementFromPoint(cx, cy);
    out.push({ sel, on: b.top >= -0.5 && b.left >= -0.5 && b.bottom <= vh + 0.5 && b.right <= vw + 0.5, free: !!top && (top === el || el.contains(top) || top.contains(el)), h: Math.round(b.height), top: Math.round(b.top), bottom: Math.round(b.bottom) });
  }
  const body = document.querySelector('#modalBody'), panel = document.querySelector('#modal .mpanel');
  return { items: out, scrolled: (body ? body.scrollTop : 0) + (panel ? panel.scrollTop : 0) + document.querySelector('#modal').scrollTop, wide: document.documentElement.scrollWidth > vw + 1 };
}"""
def layout(r, label, sels, need):
    """every element matched by `need` selectors must be present, fully on screen and uncovered"""
    m = r.js(SEEN, sels); items = m['items']
    bad = [f"{it['sel']} off screen or covered ({it['top']}-{it['bottom']})" for it in items if not (it['on'] and it['free'])]
    for sel in need:
        if not any(it['sel'] == sel for it in items): bad.append(sel + ' missing')
    small = [f"{it['sel']} only {it['h']}px tall" for it in items if it['sel'] in ('#brTray .brwho', '#brPred .brp', '#brSigns .brsign:not(.fell)', '#brNext') and it['h'] < 40]
    stage = next((it for it in items if it['sel'] == '.brstage'), None)
    if stage and stage['h'] < 110: bad.append(f"stage only {stage['h']}px")
    if m['scrolled']: bad.append('the panel scrolled')
    if m['wide']: bad.append('sideways scroll')
    LAYOUT.append({'moment': label, 'stage': stage and [stage['top'], stage['bottom']], 'problems': bad + small})
    return not (bad + small)

with sync_playwright() as pw:
    r = Run('BRIDGE-' + MODE, pw=pw, device=DEVICE)
    checks = []
    def press(sel):
        loc = r.page.locator(sel).first
        if MODE == 'K': loc.focus(); r.page.keyboard.press('Enter')
        elif TOUCH: loc.tap()
        else: loc.click()
        r.page.wait_for_timeout(70)
    def to_hob():
        r.js("() => window.__LR.walkTo('hob')")
        for _ in range(150):
            if br(r): return True
            if r.dstate()['open']: r.dialog()
            r.page.wait_for_timeout(100)
        return False
    try:
        camp0 = stored(r, CAMP)
        r.click('#academyBtn'); r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.page.wait_for_timeout(200)
        for _ in range(4):
            if r.js("() => window.__LR.screen") != 'intro': break
            r.click('#introNext'); r.page.wait_for_timeout(100)
        r.page.wait_for_timeout(700); r.dialog(); r.settle()
        checks.append(('Hob and his bridge stand by the pond, and can be reached', 'hob' in r.js("() => window.__LR.ents()") and 'hob' not in r.js("() => window.__LR.unreachable()")))
        # ---------- 1. the first bridge: one demonstrated move, then your turn ----------
        ok = to_hob(); b = br(r)
        checks.append(('talking to Hob opens the first bridge, with the demonstration running and the travellers locked', ok and b['i'] == 0 and b['stage'] == 'show' and b['busy'] and r.js("() => [...document.querySelectorAll('#brTray .brwho')].every((x) => x.disabled)")))
        checks.append(('Hob states his claim, and the gate says what the claim is about', 'Every bird can fly' in r.js("() => document.querySelector('#brSay').textContent") and 'only birds' in r.js("() => document.querySelector('.brgate').textContent")))
        b = br_idle(r)
        sparrow = next(w for w in b['who'] if w[0] == 'sparrow')
        checks.append(('SHOW: Hob sends one traveller himself (it fits, so it crosses), then it is your turn', sparrow[1] == 'across' and b['deck'] == 'whole' and b['phase'] == 'send' and 'Your turn' in br_task(r) and 'Hob sends the sparrow' in ' '.join(r.js("() => window.__LR.sr()"))))
        checks.append(('layout: the stage and every traveller are on screen together', layout(r, 'bridge 1: your turn', ['.brstage', '#brTray .brwho', '#brSay'], ['.brstage', '#brTray .brwho'])))
        br_pick(r, press, 'bat')
        checks.append(('picking a traveller asks what it will do; the two questions are offered as help', 'What will happen' in r.js("() => document.querySelector('#brPred').textContent") and 'Is it a bird? Can it fly?' in r.js("() => document.querySelector('#brPred').textContent")))
        checks.append(('layout: the stage and the three choices are on screen together', layout(r, 'bridge 1: bat picked', ['.brstage', '#brPred .brp'], ['.brstage', '#brPred .brp'])))
        press('#brPred .brp[data-p="fits"]'); b = br_idle(r); m = br_msg(r)
        checks.append(('a wrong guess is played out, not refused: the bat is turned back at the gate, and why is explained', next(w for w in b['who'] if w[0] == 'bat')[1] == 'turned' and b['deck'] == 'whole' and b['miss'] == 1 and bool(m) and 'bad' in m[0] and 'isn’t a bird' in m[1]))
        checks.append(('the used traveller says what it did, in words', 'turned back' in r.js("() => document.querySelector('#brTray .brwho.used.f-outside').textContent")))
        b = br_send(r, press, 'penguin', 'counter'); m = br_msg(r)
        checks.append(('the counterexample brings the bridge down, and a right guess is confirmed', b['phase'] == 'broken' and b['deck'] == 'broken' and next(w for w in b['who'] if w[0] == 'penguin')[1] == 'splash' and bool(m) and 'good' in m[0] and 'counterexample' in m[1]))
        checks.append(('layout: the fallen bridge, the explanation and Rebuild are on screen', layout(r, 'bridge 1: broken', ['.brstage', '#brMsg', '#brNext'], ['.brstage', '#brMsg', '#brNext'])))
        press('#brNext'); r.page.wait_for_timeout(300); b = br(r)
        checks.append(('SHOW: Hob rebuilds on the same claim himself first', b['phase'] == 'repair' and b['busy']))
        b = br_idle(r)
        checks.append(('the same claim falls the same way, and then it is your turn', b['tried'] == ['same'] and b['deck'] == 'broken' and 'Your turn' in br_task(r) and r.js("() => document.querySelector('#brSigns .brsign.fell').disabled")))
        checks.append(('layout: the stage and the claims still open are on screen', layout(r, 'bridge 1: rebuild', ['.brstage', '#brSigns .brsign:not(.fell)'], ['.brstage', '#brSigns .brsign:not(.fell)'])))
        b = br_rebuild(r, press, 'opposite'); m = br_msg(r)
        checks.append(('the opposite claim goes too far: the sparrow brings it down', 'opposite' in b['tried'] and b['deck'] == 'broken' and next(w for w in b['who'] if w[0] == 'sparrow')[1] == 'splash' and bool(m) and 'bad' in m[0] and 'too far' in m[1]))
        b = br_rebuild(r, press, 'honest'); m = br_msg(r); a = r.js("() => window.__LR.S.ac")
        checks.append(('the honest claim stands on its counterexample; the bridge is done and saved', b['phase'] == 'done' and b['pier'] and b['deck'] == 'whole' and next(w for w in b['who'] if w[0] == 'penguin')[1] == 'pier' and 'exactly what the penguin shows' in br_task(r)
                       and a['benches'].get('counterexample') == 1 and a['skills']['counterexample'].get('show') and 'At least one bird' in r.js("() => document.querySelector('#brSay').textContent")))
        checks.append(('layout: the standing bridge, the lesson and Next are on screen', layout(r, 'bridge 1: stands', ['.brstage', '.thlesson', '#brNext'], ['.brstage', '.thlesson', '#brNext'])))
        press('#brNext'); r.page.wait_for_timeout(500); b = br_idle(r)
        checks.append(('Next opens the second bridge, with help', b['i'] == 1 and b['stage'] == 'guide' and b['phase'] == 'send' and all(w[1] == 'wait' for w in b['who'])))
        # ---------- 2. leave part-way, come back, reload ----------
        b = br_send(r, press, 'n8', 'fits')
        press('#modalClose'); r.page.wait_for_timeout(300)
        checks.append(('leaving closes the bridge and returns to the Academy', br(r) is None and not r.js("() => document.querySelector('#modal').classList.contains('open')") and r.js("() => window.__LR.screen") == 'world'))
        to_hob(); b = br_idle(r)
        checks.append(('coming back resumes at the second bridge, started afresh', b['i'] == 1 and all(w[1] == 'wait' for w in b['who'])))
        press('#modalClose'); r.page.wait_for_timeout(200); r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(300)
        r.load(); r.click('#academyBtn'); r.page.wait_for_timeout(800); r.settle()
        to_hob(); b = br_idle(r)
        checks.append(('after a reload the second bridge is still next', b['i'] == 1 and r.js("() => window.__LR.S.ac.benches.counterexample") == 1))
        checks.append(('layout: four travellers and the stage are on screen together', layout(r, 'bridge 2: start', ['.brstage', '#brTray .brwho'], ['.brstage', '#brTray .brwho'])))
        # ---------- 3. the second bridge, with help ----------
        br_pick(r, press, 'n5')
        checks.append(('GUIDE: the two questions are offered before any miss', 'Does it divide exactly by 2?' in r.js("() => document.querySelector('#brPred').textContent")))
        press('#brPred .brp[data-p="counter"]'); b = br_idle(r); m = br_msg(r)
        checks.append(('the tempting case (5: not divisible by 4, but not by 2 either) is turned back, and explained', next(w for w in b['who'] if w[0] == 'n5')[1] == 'turned' and bool(m) and 'bad' in m[0] and 'isn’t about' in m[1]))
        checks.append(('layout: after a long explanation the stage and the travellers still fit', layout(r, 'bridge 2: after a miss', ['.brstage', '#brMsg', '#brTray .brwho'], ['.brstage', '#brMsg', '#brTray .brwho'])))
        b = br_send(r, press, 'n8', 'fits'); b = br_send(r, press, 'n6', 'counter')
        checks.append(('8 crosses, 6 brings it down', next(w for w in b['who'] if w[0] == 'n8')[1] == 'across' and b['phase'] == 'broken'))
        press('#brNext'); r.page.wait_for_timeout(300); b = br_idle(r)
        b = br_rebuild(r, press, 'same'); m = br_msg(r)
        checks.append(('GUIDE: you may rebuild on the same claim yourself; it falls and is explained', b['tried'] == ['same'] and bool(m) and 'bad' in m[0] and 'falls the same way' in m[1]))
        b = br_rebuild(r, press, 'honest')
        checks.append(('the honest claim stands; the guided stage is earned', b['phase'] == 'done' and r.js("() => !!window.__LR.S.ac.skills.counterexample.guide")))
        press('#brNext'); r.page.wait_for_timeout(500); b = br_idle(r)
        # ---------- 4. the third bridge, less help ----------
        br_pick(r, press, 'tri'); no_help = 'Ask:' not in r.js("() => document.querySelector('#brPred').textContent")
        press('#brPred .brp[data-p="counter"]'); b = br_idle(r)
        br_pick(r, press, 'rect'); helped = 'Does it have four equal sides?' in r.js("() => document.querySelector('#brPred').textContent")
        checks.append(('PRACTICE: no help at first; after a miss the two questions appear', b['stage'] == 'practice' and no_help and helped and next(w for w in b['who'] if w[0] == 'tri')[1] == 'turned'))
        if TOUCH or MODE == 'desktop':
            small = r.js("() => document.querySelector('#brWork').classList.contains('solo')")
            if small:
                press('#brBack'); r.page.wait_for_timeout(120)
                checks.append(('on a small screen the choices take the travellers\' place, and you can go back to pick someone else', r.js("() => !document.querySelector('#brWork').classList.contains('solo') && document.querySelector('#brPred').hidden") and br(r)['sel'] is None))
                br_pick(r, press, 'rect')
        press('#brPred .brp[data-p="outside"]'); b = br_idle(r); m = br_msg(r)
        checks.append(('a right guess about a case outside the claim is confirmed', next(w for w in b['who'] if w[0] == 'rect')[1] == 'turned' and bool(m) and 'good' in m[0]))
        b = br_send(r, press, 'rhombus', 'counter'); press('#brNext'); r.page.wait_for_timeout(300); br_idle(r)
        b = br_rebuild(r, press, 'opposite'); b = br_rebuild(r, press, 'honest')
        checks.append(('the third bridge ends standing on the leaning diamond', b['phase'] == 'done' and next(w for w in b['who'] if w[0] == 'rhombus')[1] == 'pier' and r.js("() => !!window.__LR.S.ac.skills.counterexample.practice")))
        press('#brNext'); r.page.wait_for_timeout(500); b = br_idle(r)
        # ---------- 5. the last bridge, on your own: a "nobody" claim ----------
        cards0 = r.js("() => window.__LR.S.ac.cardOrder.length")
        br_pick(r, press, 'baker'); no_help = 'Ask:' not in r.js("() => document.querySelector('#brPred').textContent")
        press('#brPred .brp[data-p="counter"]'); b = br_idle(r)
        br_pick(r, press, 'docker'); still_none = 'Ask:' not in r.js("() => document.querySelector('#brPred').textContent")
        checks.append(('APPLY: no help, even after one miss', b['stage'] == 'apply' and no_help and still_none))
        checks.append(('layout: the long descriptions fit with the stage', layout(r, 'bridge 4: docker picked', ['.brstage', '#brPred .brp'], ['.brstage', '#brPred .brp'])))
        press('#brPred .brp[data-p="fits"]'); b = br_idle(r)
        b = br_send(r, press, 'tobin', 'counter'); m = br_msg(r)
        checks.append(('one dock worker who reads brings down “nobody”', b['phase'] == 'broken' and bool(m) and '“nobody” is false' in m[1]))
        press('#brNext'); r.page.wait_for_timeout(300); br_idle(r)
        b = br_rebuild(r, press, 'opposite'); m = br_msg(r)
        checks.append(('“everyone” goes too far: the docker who never learned to read brings it down', next(w for w in b['who'] if w[0] == 'docker')[1] == 'splash' and bool(m) and 'too far' in m[1]))
        b = br_rebuild(r, press, 'honest')
        a = r.js("() => window.__LR.S.ac")
        checks.append(('the last bridge stands; every stage of the skill is earned', b['phase'] == 'done' and all(a['skills']['counterexample'].get(g) for g in ('show', 'guide', 'practice', 'apply')) and a['benches']['counterexample'] == 4))
        press('#brNext'); r.page.wait_for_timeout(600)
        card = r.js("() => { const c = document.querySelector('#modalBody .accard.big b'); return c && c.textContent; }")
        a = r.js("() => window.__LR.S.ac")
        checks.append(('finishing gives the Counterexample card, once', card == 'Counterexample' and bool(a['cards'].get('counterexample')) and len(a['cardOrder']) == cards0 + 1))
        back = r.js("() => document.querySelector('#wsBack').textContent")
        press('#wsBack'); r.page.wait_for_timeout(300)
        checks.append(('having come from Hob, you go back to the Academy, not to the Workshop', back == 'Back to the Academy' and not r.js("() => document.querySelector('#modal').classList.contains('open')")))
        # ---------- 6. replay; the Workshop's entry ----------
        to_hob(); b = br_idle(r)
        checks.append(('Hob lets you play again from the first bridge', b['i'] == 0))
        b = br_send(r, press, 'penguin', 'counter'); press('#brNext'); r.page.wait_for_timeout(300); br_idle(r); b = br_rebuild(r, press, 'honest')
        checks.append(('replaying gives no second card and keeps the bench finished', len(r.js("() => window.__LR.S.ac.cardOrder")) == cards0 + 1 and r.js("() => window.__LR.S.ac.benches.counterexample") == 4))
        press('#modalClose'); r.page.wait_for_timeout(300)
        r.js("() => window.__LR.walkTo('argdoor')")
        for _ in range(120):
            if r.js("() => !!document.querySelector('#modalBody .acbench')"): break
            if r.dstate()['open']: r.dialog()
            r.page.wait_for_timeout(100)
        entry = r.js("() => document.querySelector('#modalBody .acbench[data-b=\"1\"]').textContent")
        press('#modalBody .acbench[data-b="1"]'); r.page.wait_for_timeout(400); b = br(r)
        checks.append(('the Workshop still lists the bench, says it is at Hob\'s bridge, and opens it', 'Hob’s bridge' in entry and bool(b) and b['i'] == 0))
        press('#modalClose'); r.page.wait_for_timeout(300)
        # ---------- 7. storage, backups, announcements ----------
        r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(300)
        checks.append(('the campaign\'s storage never changed', stored(r, CAMP) == camp0))
        bk = r.js("() => window.__LR.backup()"); saved = json.loads(r.js(f"() => localStorage.getItem('{AKEY}')"))
        notm = lambda d: {k: v for k, v in (d or {}).items() if k != 'tm'}
        checks.append(('a backup made now holds this Academy (it passes the backup check)', bk['ok'] and notm(bk['academy']) == notm(saved)))
        sr = ' | '.join(r.js("() => window.__LR.sr()"))
        checks.append(('what happens on the bridge is announced in words', 'The gate lets through only' in sr and 'counterexample' in sr and 'Hob rebuilds the bridge on' in sr))
        bad_layout = [x for x in LAYOUT if x['problems']]
        checks.append((f'layout: {len(LAYOUT)} moments measured, all fit without scrolling the panel', not bad_layout))
        for x in bad_layout: print('LAYOUT', x)
        (SHOTS / f'bridge-layout-{MODE}.json').write_text(json.dumps(LAYOUT, indent=1))
        checks.append(('no page errors', not r.errors))
        if r.errors: print('\n'.join(r.errors[:10]))
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
