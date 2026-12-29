"""The Symbolic Logic Forge (v0.8.5): the conditionals bench played as a toy, in a real browser (Chromium).
Plays all four steps the way a player would, wrong moves first: say whether a link holds or snaps in a row, turn an
"only if" round, say whether something is needed or enough, predict whether two links snap in the same rows, and call
chains (arguments) holding or snapping before testing rows of the rack. Checks Petra's demonstrations (she never tests the
player's row), that wrong calls are played out and explained, that "holds" is earned by trying every row and "snaps" by
finding the row that breaks the chain, shape names only after a chain is settled, an "only if" premise's letters hidden
until then, help that fades, leave and resume, reload, the card once, replay, storage, announcements, and that the stage,
the rack and the choices are on screen without scrolling the panel.
Usage: py tests/forge.py [13|SE|desktop|K]   (13 = iPhone 13 with touch taps, the default; K = desktop, keyboard only)"""
import sys, json, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *
from bridge_play import *

MODE = sys.argv[1] if len(sys.argv) > 1 else '13'
DEVICE = {'13': 'iPhone 13', 'SE': 'iPhone SE', 'desktop': None, 'K': None}[MODE]
TOUCH = MODE in ('13', 'SE')
AKEY = 'lantern.academy.v1'
CAMP = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.restore.recovery.v1']
BENCH = '#modalBody .acbench[data-b="0"]'
TITLE = "() => document.querySelector('#modalBody .acbench[data-b=\"0\"]').textContent"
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
            if sel in ('#fgPred .fgp', '#fgNext', '.fgtest') and it['h'] < 30: bad.append(f"{sel} only {it['h']}px tall")
    stage = next((it for it in items if it['sel'] == '.fgstage'), None)
    if stage and stage['h'] < 100: bad.append(f"stage only {stage['h']}px")
    if m['scrolled']: bad.append('the panel scrolled')
    if m['wide']: bad.append('sideways scroll')
    LAYOUT.append({'moment': label, 'stage': stage and [stage['top'], stage['bottom']], 'problems': bad})
    r.shot('layout-' + ''.join(ch if ch.isalnum() else '-' for ch in label))
    return not bad

with sync_playwright() as pw:
    r = Run('FORGE-' + MODE, pw=pw, device=DEVICE)
    checks = []
    def press(sel):
        loc = r.page.locator(sel).first
        if MODE == 'K': loc.focus(); r.page.keyboard.press('Enter')
        elif TOUCH: loc.tap()
        else: loc.click()
        r.page.wait_for_timeout(70)
    def to_forge():
        r.js("() => window.__LR.walkTo('forgedoor')")
        for n in range(600):
            if r.js("() => !!document.querySelector('#modalBody .acbench')"): return True
            if n % 100 == 99: r.js("() => window.__LR.walkTo('forgedoor')")
            if r.dstate()['open']: r.dialog()
            r.page.wait_for_timeout(100)
        return False
    def sr(): r.page.wait_for_timeout(300); return ' | '.join(r.js("() => window.__LR.sr()"))   # announcements are batched for 150 ms
    def cells(row): return r.js("(k) => [...document.querySelectorAll('#fgWork .fgrack tbody tr[data-r=\"' + k + '\"] td')].map((t) => t.textContent)", row)
    def arg(): return r.js("() => { const a = document.querySelector('#fgArg'); return a ? a.textContent : ''; }")
    try:
        camp0 = stored(r, CAMP)
        r.click('#academyBtn'); r.page.fill('#nameIn', 'Tess'); r.click('#nameGo'); r.page.wait_for_timeout(200)
        for _ in range(4):
            if r.js("() => window.__LR.screen") != 'intro': break
            r.click('#introNext'); r.page.wait_for_timeout(100)
        r.page.wait_for_timeout(700); r.dialog(); r.settle()
        ok = to_forge()
        checks.append(('the Forge has a door on the map, and inside it lists Petra’s bench', ok and 'If… then' in r.js(TITLE) and r.js("() => document.querySelector('#wsLeave').textContent") == 'Leave the Forge'))
        # ---------- 1. SHOW: Petra tests three rows, then the last row is yours ----------
        press(BENCH); r.page.wait_for_timeout(300); f = fg(r)
        checks.append(('the first step opens with Petra’s demonstration running and the choices locked', bool(f) and f['i'] == 0 and f['stage'] == 'show' and f['busy'] and f['demo']))
        f = fg_idle(r)
        checks.append(('SHOW: Petra tests three rows, saying first what will happen, then hands over the last one', f['ti'] == 2 and f['phase'] == 'settled' and sorted(f['tested']) == [0, 1, 2] and f['miss'] == 0
                       and 'I say it snaps' in sr() and 'Snaps: the IF happened' in sr() and 'didn’t happen' in sr()))
        checks.append(('the rack is a real table: the tested rows say lit, dark, holds or snaps in words', cells(1) == ['lit', 'dark', 'snaps'] and cells(2) == ['dark', 'lit', 'holds'] and cells(3) == ['dark', 'dark', '']))
        checks.append(('layout: the stage, the rack and Your turn are on screen', layout(r, 'step 1: demo done', ['.fgstage', '.fgrack', '#fgNext'], ['.fgstage', '.fgrack', '#fgNext'])))
        press('#fgNext'); r.page.wait_for_timeout(300); f = fg_idle(r)
        p = fg_pred(r)
        checks.append(('your row: both lamps dark; asked to say first, with the question to ask', f['ti'] == 3 and f['phase'] == 'predict' and 'Row 4' in p and 'IF dark, THEN dark' in p and 'Ask:' in p))
        checks.append(('layout: the stage, the rack and both choices are on screen together', layout(r, 'step 1: your row', ['.fgstage', '.fgrack', '#fgPred .fgp'], ['.fgstage', '.fgrack', '#fgPred .fgp'])))
        f = fg_say(r, press, 'snaps'); m = fg_msg(r)
        checks.append(('a wrong guess is played out, not refused: the link holds, and why is explained', f['phase'] == 'done' and f['miss'] == 1 and bool(m) and 'bad' in m[0] and 'Not as you said. Holds:' in m[1] and cells(3) == ['dark', 'dark', 'holds']))
        checks.append(('the first step is done and saved', r.js("() => window.__LR.S.ac.benches.conditionals") == 1 and r.js("() => !!window.__LR.S.ac.skills.conditionals.show")))
        checks.append(('layout: the lesson and Next are on screen', layout(r, 'step 1: done', ['.fgstage', '.thlesson', '#fgNext'], ['.thlesson', '#fgNext'])))
        # ---------- 2. GUIDE: "only if", needed or enough, turned around and flipped ----------
        press('#fgNext'); r.page.wait_for_timeout(500); f = fg_idle(r)
        heads = r.js("() => [...document.querySelectorAll('#fgWork .fgrack thead th')].map((t) => t.textContent)")
        checks.append(('the second step, with help: letters now, and both ways the link could run', f['i'] == 1 and f['stage'] == 'guide' and f['do'] == 'turn' and f['help'] and 'D → B' in heads and 'B → D' in heads and 'only if' in r.js("() => document.querySelector('#fgWork .fgarg').textContent")))
        checks.append(('layout: the stage, the sign and both long choices are on screen (the empty rack may step aside on a small screen)', layout(r, 'step 2: which way', ['.fgstage', '.fgarg', '.fgrack', '#fgPred .fgp'], ['.fgstage', '.fgarg', '#fgPred .fgp'])))
        wrong = 1 - f['answer']; f = fg_say(r, press, wrong); m = fg_msg(r)
        checks.append(('the wrong way round is played out on the rusted-door row: B → D snaps and D → B holds', f['miss'] == 1 and f['tested'] == [2] and bool(m) and 'Not that one' in m[1] and 'B → D snaps' in m[1] and cells(2) == ['dark', 'lit', 'holds', 'snaps']))
        press('#fgNext'); r.page.wait_for_timeout(300); f = fg_idle(r)
        checks.append(('needed or enough? asked with the rusted-door row still on the rack, and the hint', f['do'] == 'need' and cells(2)[2:] == ['holds', 'snaps'] and '“Only if” names what is needed' in fg_pred(r)))
        f = fg_say(r, press, 'enough'); m = fg_msg(r)
        checks.append(('a wrong answer is explained with the rusted door, and names the right one', f['miss'] == 2 and bool(m) and 'bad' in m[0] and 'needed' in m[1] and 'rusted' in m[1]))
        press('#fgNext'); r.page.wait_for_timeout(300); f = fg_idle(r)
        checks.append(('turned around and flipped: ¬ is explained before the question', f['do'] == 'same' and '¬B → ¬D' in r.js("() => document.querySelector('#fgWork .fgrack thead').textContent") and '¬ means “not”' in r.js("() => document.querySelector('#fgSay').textContent")))
        f = fg_say(r, press, 'same'); m = fg_msg(r)
        checks.append(('Petra tests both links in every row; they snap in the same row, as you said', f['phase'] == 'done' and sorted(f['tested']) == [0, 1, 2, 3] and bool(m) and 'As you said. The same rows' in m[1] and cells(1)[2:] == ['snaps', 'snaps'] and r.js("() => !!window.__LR.S.ac.skills.conditionals.guide")))
        # ---------- 3. PRACTICE: Petra pulls two chains, then leave, come back, reload ----------
        press('#fgNext'); r.page.wait_for_timeout(500); f = fg_idle(r, 90000)
        s1 = sr()
        if not (f['ti'] == 1 and f['phase'] == 'settled' and sorted(f['tested']) == [0, 1, 2]): print('PRACTICE DEMO', json.dumps(f))
        checks.append(('PRACTICE starts with Petra’s two chains: one holds after every row, one snaps at its breaking row', f['i'] == 2 and f['ti'] == 1 and f['phase'] == 'settled' and sorted(f['tested']) == [0, 1, 2] and 'modus ponens' in s1 and 'converse' in s1 and 'Snaps in row 3' in r.js("() => document.querySelector('.citag').textContent")))
        checks.append(('a row where a premise is false is said to be no test', 'Premise 1 is false here, so this row can’t break the chain' in s1 and cells(1)[-1] == 'no test'))
        press('#fgLeave'); r.page.wait_for_timeout(300)
        checks.append(('Leave goes back to the bench list, which keeps your place', fg(r) is None and 'Step 3' in r.js(TITLE)))
        press('#modalClose'); r.page.wait_for_timeout(200); r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(300)
        r.load(); r.click('#academyBtn'); r.page.wait_for_timeout(800); r.settle()
        to_forge(); press(BENCH); r.page.wait_for_timeout(300); f = fg_idle(r, 90000)
        checks.append(('after a reload the third step is next, and Petra pulls her chains again', f['i'] == 2 and f['ti'] == 1 and r.js("() => window.__LR.S.ac.benches.conditionals") == 2))
        press('#fgNext'); r.page.wait_for_timeout(300); f = fg_idle(r)
        p = fg_pred(r)
        checks.append(('your first chain: no help yet, and no shape name before it is settled', f['ti'] == 2 and f['phase'] == 'predict' and not f['help'] and 'Ask of each row' not in p and 'consequent' not in (p + arg()).lower()))
        checks.append(('layout: the stage, the whole chain and the choices fit (the empty rack may step aside on a small screen)', layout(r, 'step 3: chain called', ['.fgstage', '#fgArg', '.fgrack', '#fgPred .fgp'], ['.fgstage', '#fgArg', '#fgPred .fgp'])))
        f = fg_say(r, press, 'holds')
        checks.append(('calling it opens the rack for testing', f['phase'] == 'test' and r.js("() => document.querySelectorAll('#fgWork .fgtest:not(:disabled)').length") == 4))
        checks.append(('layout: once testing starts, the chain and the rack’s Test buttons are on screen', layout(r, 'step 3: testing', ['.fgstage', '#fgArg', '.fgtest'], ['.fgstage', '#fgArg', '.fgtest'])))
        f = fg_test(r, press, 0)
        checks.append(('a row that holds says so, and the chain is not settled by it', f['phase'] == 'test' and 'Every premise is true here, and so is the conclusion' in fg_msg(r)[1]))
        f = fg_test(r, press, f['breakRows'][0]); m = fg_msg(r)
        checks.append(('finding the breaking row settles it: a wrong call is played out, then the shape is named', f['phase'] == 'settled' and f['miss'] == 1 and bool(m) and 'Not as you said. Snaps:' in m[1] and 'Affirming the consequent' in m[1]))
        press('#fgNext'); r.page.wait_for_timeout(300); f = fg_idle(r)
        checks.append(('after one miss, help is offered', f['help'] and 'Ask of each row' in fg_pred(r)))
        f = fg_say(r, press, 'holds')
        no_rest = not r.js("() => !!document.querySelector('#fgRest')")
        f = fg_test(r, press, 0)
        rest = r.js("() => { const b = document.querySelector('#fgRest'); return !!b && b.offsetParent !== null; }")
        press('#fgRest'); r.page.wait_for_timeout(300); f = fg_idle(r)
        m = fg_msg(r)
        checks.append(('after you say “always holds” and test a row yourself, Test the rest sweeps the other rows', no_rest and rest))
        checks.append(('“holds” is earned only after every row: then confirmed, and named', f['phase'] == 'settled' and sorted(f['tested']) == [0, 1, 2, 3] and f['miss'] == 1 and 'As you said. Holds:' in m[1] and 'modus tollens' in m[1]))
        press('#fgNext'); r.page.wait_for_timeout(300); fg_idle(r)
        ok = fg_quick(r, press, stop=3)
        checks.append(('the rest of PRACTICE, played right', ok and r.js("() => !!window.__LR.S.ac.skills.conditionals.practice") and r.js("() => window.__LR.S.ac.benches.conditionals") == 3))
        # ---------- 4. APPLY: on your own, with an "only if" premise ----------
        f = fg_idle(r)
        checks.append(('the last step: on your own, the “only if” premise’s letters are hidden until it is settled', f['i'] == 3 and f['stage'] == 'apply' and not f['help'] and '?' in arg() and 'L → V' not in arg()))
        f = fg_say(r, press, 'snaps')
        for row in range(4):
            if f['phase'] == 'test': f = fg_test(r, press, row)
        m = fg_msg(r)
        checks.append(('a wrong call on a chain that holds: every row is tried, it holds, and “only if” is turned round', f['phase'] == 'settled' and f['miss'] == 1 and 'Not as you said. Holds:' in m[1] and 'L → V' in arg()))
        press('#fgNext'); r.page.wait_for_timeout(300); f = fg_idle(r)
        no_help = 'Ask of each row' not in fg_pred(r)
        cards0 = r.js("() => window.__LR.S.ac.cardOrder.length")
        f = fg_say(r, press, 'holds'); f = fg_test(r, press, f['breakRows'][0]); m = fg_msg(r)
        checks.append(('APPLY: no help after one miss; the converse trap snaps at its row', no_help and f['phase'] == 'done' and f['miss'] == 2 and 'Snaps:' in m[1] and 'needed for a lit lamp, not enough' in m[1]))
        a = r.js("() => window.__LR.S.ac")
        checks.append(('every stage of the skill is earned and the bench is finished', all(a['skills']['conditionals'].get(g) for g in ('show', 'guide', 'practice', 'apply')) and a['benches']['conditionals'] == 4))
        press('#fgNext'); r.page.wait_for_timeout(600)
        card = r.js("() => { const c = document.querySelector('#modalBody .accard.big b'); return c && c.textContent; }")
        a = r.js("() => window.__LR.S.ac")
        checks.append(('finishing gives the If… then card, once', card == 'If… then' and bool(a['cards'].get('ifthen')) and len(a['cardOrder']) == cards0 + 1))
        press('#wsBack'); r.page.wait_for_timeout(300)
        # ---------- 5. replay ----------
        press(BENCH); r.page.wait_for_timeout(300); f = fg(r)
        checks.append(('a finished bench starts again from the first step', f['i'] == 0))
        ok = fg_quick(r, press); r.page.wait_for_timeout(300)
        checks.append(('replaying gives no second card and keeps the bench finished', ok and len(r.js("() => window.__LR.S.ac.cardOrder")) == cards0 + 1 and r.js("() => window.__LR.S.ac.benches.conditionals") == 4))
        if r.js("() => !!document.querySelector('#wsBack')"): press('#wsBack'); r.page.wait_for_timeout(300)
        press('#wsLeave'); r.page.wait_for_timeout(300)
        # ---------- 6. the Academy around it, storage, backups, announcements ----------
        checks.append(('Petra speaks outside, and the skill counts as learned', r.js("() => window.__LR.line('ac.petra')").startswith('You’ve pulled every chain') and r.js("() => !!window.__LR.S.ac.skills.conditionals.apply")))
        r.js("() => window.dispatchEvent(new Event('pagehide'))"); r.page.wait_for_timeout(300)
        checks.append(('the campaign\'s storage never changed', stored(r, CAMP) == camp0))
        bk = r.js("() => window.__LR.backup()"); saved = json.loads(r.js(f"() => localStorage.getItem('{AKEY}')"))
        notm = lambda d: {k: v for k, v in (d or {}).items() if k != 'tm'}
        checks.append(('a backup made now holds this Academy (it passes the backup check)', bk['ok'] and notm(bk['academy']) == notm(saved)))
        s = sr()
        checks.append(('what happens at the forge is announced in words', 'The Symbolic Logic Forge' in s and 'Testing row' in s and 'Holds:' in s and 'Snaps:' in s and 'Premise 1:' in s))
        bad_layout = [x for x in LAYOUT if x['problems']]
        checks.append((f'layout: {len(LAYOUT)} moments measured, all fit without scrolling the panel', not bad_layout))
        for x in bad_layout: print('LAYOUT', x)
        (SHOTS / f'forge-layout-{MODE}.json').write_text(json.dumps(LAYOUT, indent=1))
        checks.append(('no page errors', not r.errors))
        if r.errors: print('\n'.join(r.errors[:10]))
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
