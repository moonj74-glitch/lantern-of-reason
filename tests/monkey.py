"""Randomized playtester. Usage: python3 tests/monkey.py SEED [max_steps] [start_mission]
With start_mission > 1 it jumps there after the opening, with a random record of earlier missions.
Plays with random choices, random wandering, menus, puzzles, and random reloads. From v0.6.0 it sometimes follows
Oren's hint (what a player who asks Oren would do), more often late in a run, and records its path to tests/shots/monkey-SEED.trace.json.
Fails on: page errors, console warnings/errors (e.g. a missing dialogue node), out-of-range values,
a dialogue that can't be advanced, or never reaching the end screen."""
import sys, random, time, json; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import os
CLICK = int(os.getenv('LR_CLICK_MS', '5000'))
from harness import *
from playwright.sync_api import TimeoutError as PWTimeout

seed = int(sys.argv[1]); max_steps = int(sys.argv[2]) if len(sys.argv) > 2 else 5000; start_m = int(sys.argv[3]) if len(sys.argv) > 3 else 1
rng = random.Random(seed)
V = {'problems': [], 'reloads': 0, 'last': None, 'same': 0, 'races': 0}
HEARING = ['hale', 'tessaly', 'wyn', 'quist', 'tess5', 'wyn6', 'tess7', 'tess8']   # who starts each mission's hearing

STATE_JS = """() => {
  const L = window.__LR; const m = document.querySelector('#modal');
  return { screen: L.screen, modal: m.classList.contains('open'), mcls: m.className,
           dlg: document.querySelector('#dlg').classList.contains('open'), D: L.D,
           S: L.S ? {trust: L.S.trust, crowd: L.S.crowd, hcrowd: L.S.hcrowd, map: L.S.map, hearing: L.S.hearing, done: !!L.S.done, x: Math.round(L.S.x), y: Math.round(L.S.y)} : null,
           ch: [...document.querySelectorAll('#dlgChoices button')].map(b => ({id: b.dataset.cid, dis: b.disabled})),
           next: !document.querySelector('#dlgNext').hidden, lan: !document.querySelector('#lanternBtnD').hidden,
           cont: !document.querySelector('#continueBtn').hidden };
}"""

def step(r, s, steps):
    pr = V['problems']
    V.setdefault('trace', []).append([steps, s['screen'], (s['D'] or {}).get('id'), [s['S']['map'], s['S']['x'] // 32, s['S']['y'] // 32] if s['S'] else None])
    if s['S']:
        v = s['S']
        if not (0 <= v['trust'] <= 10 and 0 <= v['crowd'] <= 100 and 0 <= v['hcrowd'] <= 100):
            pr.append(f'out of range at step {steps}: {v}')
    sig = json.dumps([s['screen'], s['modal'], s['D'], s['ch'], s['S']])
    V['same'] = V['same'] + 1 if sig == V['last'] else 0; V['last'] = sig
    if V['same'] > 40 and s['dlg']:
        pr.append(f'dialogue stuck at {s["D"]} choices={s["ch"]} next={s["next"]}'); return 'stop'
    if s['screen'] == 'end' and r.page.locator('#endNext').count() and rng.random() < 0.75 and V.get('next', 0) < 2:
        V['next'] = V.get('next', 0) + 1; r.click('#endNext'); r.page.wait_for_timeout(300); return   # carry on into the next mission
    if start_m > 1 and not V.get('jumped') and s['screen'] == 'world' and not s['dlg'] and not s['modal'] and s['S']:
        V['jumped'] = 1
        pick = lambda *xs: rng.choice(xs)
        hist = {'m1': {'flags': {'proposal': pick('act', 'precaution', 'cautious', 'overclaim', 'overreach', 'wait'), 'votePassed': pick(True, False), 'rebuild': pick('repair', 'board', 'academy'),
                                 'invoice': pick(True, False), 'page': pick(True, False), 'halePromised': pick(True, False)}, 'clues': [], 'ending': pick('clear', 'careful', 'long', 'divided'), 'trust': rng.randrange(0, 11), 'picked': {}},
                'm2': {'flags': {'ruling': pick('guild', 'crew', 'filters', 'crewLib'), 'thirdShown': pick(True, False), 'm2letter': pick(True, False), 'oilLead': pick(True, False)},
                       'clues': [], 'ending': pick('kept', 'costly', 'vague', 'stopgap'), 'trust': rng.randrange(0, 11), 'picked': {}}}
        hist = {k: v for k, v in hist.items() if int(k[1:]) < start_m}
        r.js("(a) => window.__LR.begin(a.n, a.hist, {})", {'n': start_m, 'hist': hist}); r.page.wait_for_timeout(500); return
    if s['screen'] == 'end':
        # a finished game must survive a reload
        r.page.reload(); r.page.wait_for_timeout(400); V['reloads'] += 1
        if r.page.is_visible('#continueBtn') and r.page.inner_text('#continueBtn').startswith('See your ending'):
            r.click('#continueBtn'); r.page.wait_for_timeout(300)
            if r.js('() => window.__LR.screen') != 'end': pr.append('See your ending did not show the end screen')
        else: pr.append('finished game lost its ending after reload')
        return 'stop'
    if s['screen'] == 'title':
        if s['cont'] and (start_m > 1 or rng.random() < 0.95): r.click('#continueBtn')   # a run aimed at a later mission keeps its save
        else:
            # A timed-out click may have already opened the form.
            if not r.page.is_visible('#nameIn'):
                r.click('#newBtn'); r.page.wait_for_timeout(100)
            r.page.fill('#nameIn', rng.choice(['Ari', 'Zoë', "O'Neil", 'Ana-María', 'X'])); r.click('#nameGo')
        r.page.wait_for_timeout(300); return
    if s['screen'] == 'intro':
        r.click('#introSkip' if rng.random() < 0.7 else '#introNext'); r.page.wait_for_timeout(150); return
    if rng.random() < 0.012 and V['reloads'] < 12:   # reload at a random moment
        r.page.wait_for_timeout(rng.choice([50, 400])); r.page.reload(); r.page.wait_for_timeout(400); V['reloads'] += 1; return
    if s['modal']:
        m = s['mcls']
        if 'ledger' in m:
            x = rng.random()
            if x < 0.3: r.click(f'.lsort button[data-sort="{rng.choice(["street", "water", "day"])}"]')
            elif x < 0.65 and r.page.locator('#lq .lopt:not([disabled])').count():
                o = r.page.locator('#lq .lopt:not([disabled])'); o.nth(rng.randrange(o.count())).click(timeout=CLICK)
            elif x < 0.8 and r.page.locator('.tok').count():
                t = r.page.locator('.tok'); t.nth(rng.randrange(t.count())).click(timeout=CLICK)
            else: r.click('#modalClose')
            r.page.wait_for_timeout(60); return
        if 'journal' in m and r.page.locator('#openLedgerBtn').count() and rng.random() < 0.1:
            r.click('#openLedgerBtn'); r.page.wait_for_timeout(60); return
        if 'puzzle' in m:
            if r.page.locator('#goIn').count(): r.click('#goIn')
            elif r.page.locator('#lgDone').count(): r.click('#lgDone')
            elif 'logic' in m:
                o = r.page.locator('.opts .choice:not([disabled])'); x = rng.random()
                if x < 0.1: r.click('#modalClose')
                elif r.page.locator('#lgCheck').count() and x < 0.4: r.click('#lgCheck')
                elif o.count(): o.nth(rng.randrange(o.count())).click(timeout=CLICK)
            elif r.page.locator('#wbDone').count(): r.click('#wbDone')
            elif 'workbench' in m:
                o = r.page.locator('.opts .choice:not([disabled])')
                if o.count() and rng.random() < 0.85: o.nth(rng.randrange(o.count())).click(timeout=CLICK)
                else: r.click('#modalClose')
            elif r.page.locator('.valve').count():
                if rng.random() < 0.25:
                    for k, on in {'N': True, 'W': True, 'E': False}.items():
                        if ('open' in (r.page.locator(f'.valve[data-v="{k}"]').get_attribute('class') or '')) != on: r.click(f'.valve[data-v="{k}"]')
                    r.click('#lever')
                elif rng.random() < 0.15: r.click('#modalClose')
                else:
                    r.click(f'.valve[data-v="{rng.choice("NWE")}"]')
                    if rng.random() < 0.4: r.click('#lever')
            else:
                opts = r.page.locator('.opts .choice')
                if opts.count() and rng.random() < 0.85: opts.nth(rng.randrange(opts.count())).click(timeout=CLICK)
                else: r.click('#modalClose')
        elif 'journal' in m and rng.random() < 0.5:
            tabs = r.page.locator('.tab'); tabs.nth(rng.randrange(tabs.count())).click(timeout=CLICK)
        elif 'settings' in m and rng.random() < 0.15 and r.page.locator('#toTitle').count():
            r.click('#toTitle')
        else:
            r.click('#modalClose')
        r.page.wait_for_timeout(60); return
    if s['dlg']:
        if s['D'] and s['D']['typing']: r.click('#dlgText'); return
        if s['lan'] and rng.random() < 0.3: r.click('#lanternBtnD'); return
        if rng.random() < 0.02: r.click('#menuBtn'); return   # open settings mid-conversation
        enabled = [c['id'] for c in s['ch'] if not c['dis']]
        if s['D'] and str(s['D'].get('id', '')).endswith('.confirm') and 'no' in enabled and steps < max_steps * 0.4 and rng.random() < 0.85:
            r.click('#dlgChoices button[data-cid="no"]'); r.page.wait_for_timeout(30); return   # explore before the hearing starts
        if enabled:
            r.click(f'#dlgChoices button[data-cid="{rng.choice(enabled)}"]'); r.page.wait_for_timeout(30); return
        if s['ch']: pr.append(f'all choices disabled at {s["D"]}'); return 'stop'
        if s['next']: r.click('#dlgNext'); r.page.wait_for_timeout(20); return
        r.page.wait_for_timeout(80); return
    if s['screen'] != 'world':
        r.page.wait_for_timeout(100); return
    x = rng.random(); late = steps > max_steps * 0.6
    if x < 0.08: r.click('#lanternBtn')
    elif x < 0.11: r.click('#journalBtn')
    elif x < 0.12: r.click('#menuBtn')
    elif x < 0.14: r.page.mouse.click(rng.randrange(20, 360), rng.randrange(120, 600))
    else:
        ents = r.js('() => window.__LR.ents()'); hidden = r.js('() => window.__LR.hiddenEnts()')
        if s['S']['map'] == 'station' and rng.random() < 0.25: target = 'exit'
        elif late and any(h in ents for h in HEARING) and rng.random() < 0.5: target = next(h for h in HEARING if h in ents)
        elif rng.random() < (0.45 if late else 0.2) and (r.js('() => window.__LR.hintTarget ? window.__LR.hintTarget().at : null') in ents):
            target = r.js('() => window.__LR.hintTarget().at')   # do what Oren suggests
        else:
            pool = ents + hidden; target = rng.choice(pool) if pool else None
        if target:
            if target in hidden and not r.js('() => window.__LR.lantern()'): r.click('#lanternBtn')
            r.js(f"() => window.__LR.walkTo('{target}')")
            for _ in range(80):
                r.page.wait_for_timeout(100)
                if not r.js('() => window.__LR.walking()'): break
            r.page.wait_for_timeout(150)
            s2 = r.js(STATE_JS)
            if s2['screen'] == 'world' and not s2['dlg'] and not s2['modal'] and rng.random() < 0.6:
                r.page.keyboard.press('Space')
    r.page.wait_for_timeout(30)

with sync_playwright() as pw:
    dev = rng.choice(['iPhone 13', 'iPhone SE', 'iPad Mini', None])
    r = Run(f'M{seed}', pw=pw, device=dev)
    warns = []
    r.page.on('console', lambda m: warns.append(m.text) if m.type in ('warning', 'error') else None)
    _click = r.click
    r.click = lambda sel, timeout=CLICK: _click(sel, timeout=timeout)
    t0 = time.time(); steps = 0
    while steps < max_steps:
        steps += 1
        try:
            st0 = r.js(STATE_JS)
            if steps % 50 == 0: print(f'step {steps}: screen={st0["screen"]} mission={r.js("() => window.__LR.S && window.__LR.S.mission")} D={st0["D"]} map={(st0["S"] or {}).get("map")} hearing={(st0["S"] or {}).get("hearing")}', flush=True)
            if step(r, st0, steps) == 'stop': break
        except PWTimeout:
            print('click timeout', steps, st0['screen'], st0['D'], flush=True)
            V['races'] += 1
            if V['races'] > 80: V['problems'].append('too many click timeouts'); break
    end = r.js('() => window.__LR.screen') == 'end'
    S = r.js('() => window.__LR.S')
    missing = [w for w in warns if 'missing node' in w]
    other = [w for w in warns if 'missing node' not in w]
    checks = [('reached the ending', end), ('no missing dialogue nodes', not missing), ('no console warnings/errors', not other), ('no invariant problems', not V['problems'])]
    fl = (S or {}).get('flags', {})
    print(f'seed {seed} device {dev} steps {steps} reloads {V["reloads"]} click-races {V["races"]} {time.time()-t0:.0f}s mission={S and S.get("mission")} ending={S and S.get("ending")} m1ending={S and (S.get("history") or {}).get("m1", {}).get("ending")} proposal={fl.get("proposal")} rec={fl.get("rec")} ruling={fl.get("ruling")} finding={fl.get("finding")} doors={len([1 for v in ((S or {}).get("lg") or {}).values() if v])} clues={S and len(S["clueOrder"])}')
    for p in V['problems'] + missing[:5] + other[:5]: print('   ', p[:300])
    (SHOTS / f'monkey-{seed}.trace.json').write_text(json.dumps({'seed': seed, 'device': dev, 'steps': V.get('trace', [])}))
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
