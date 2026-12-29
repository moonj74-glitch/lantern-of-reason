"""Playwright harness for Lantern of Reason playthroughs."""
import json, time, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
import os
# LR_BUILD points a long run at a frozen copy of the build, so a rebuild mid-run can't change what is being tested
URL = pathlib.Path(os.environ['LR_BUILD']).resolve().as_uri() if os.environ.get('LR_BUILD') else (ROOT / 'dist/lantern-of-reason/index.html').as_uri()
SHOTS = ROOT / 'tests/shots'; SHOTS.mkdir(exist_ok=True)


class Run:
    def __init__(self, name, device='iPhone 13', instant=True, pw=None):
        self.name = name
        self.pw = pw
        dev = pw.devices[device] if device else {'viewport': {'width': 1280, 'height': 800}}
        self.browser = pw.chromium.launch(executable_path=os.environ.get('LR_CHROMIUM') or None)
        self.ctx = self.browser.new_context(**dev)
        self.ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin='null') if False else None
        self.page = self.ctx.new_page()
        self.errors = []
        self.page.on('console', lambda m: self.errors.append('console: ' + m.text) if m.type == 'error' else None)
        self.page.on('pageerror', lambda e: self.errors.append('pageerror: ' + str(e)))
        self.plan = {}
        self.instant = instant
        self.load(first=True)

    def load(self, first=False):
        if first:
            self.page.goto(URL)
            self.page.evaluate("s => localStorage.setItem('lantern.settings.v1', s)",
                               json.dumps({'instant': self.instant, 'sound': 0, 'text': 'm', 'reduced': False, 'left': False}))
        self.page.goto(URL)
        self.page.wait_for_timeout(300)

    def js(self, expr, arg=None):
        return self.page.evaluate(expr, arg) if arg is not None else self.page.evaluate(expr)

    def shot(self, label):
        self.page.screenshot(path=str(SHOTS / f'{self.name}-{label}.png'))

    # LR_CLICK_MS raises the click limit on a heavily loaded computer (clicks took 3-4 s on Jason's PC on 2026-11-22)
    def click(self, sel, timeout=int(os.environ.get('LR_CLICK_MS', 5000))):
        self.page.locator(sel).first.click(timeout=timeout)

    # ---------- dialogue ----------
    def dstate(self):
        return self.js("""() => {
          const open = document.querySelector('#dlg').classList.contains('open');
          const D = window.__LR.D;
          const ch = [...document.querySelectorAll('#dlgChoices button')].map(b => ({cid: b.dataset.cid, dis: b.disabled}));
          const next = !document.querySelector('#dlgNext').hidden;
          const modal = document.querySelector('#modal').classList.contains('open');
          return {open, id: D && D.id, typing: D && D.typing, ch, next, modal};
        }""")

    def dialog(self, timeout=60):
        """Play the open dialogue using self.plan until it closes. Returns list of node ids seen."""
        t0 = time.time(); seen = []
        while time.time() - t0 < timeout:
            st = self.dstate()
            if st['modal'] and not st['open']:
                return seen
            if not st['open']:
                return seen
            if st['id'] and (not seen or seen[-1] != st['id']):
                seen.append(st['id'])
            if st['typing']:
                self.click('#dlgText'); continue
            cids = [c['cid'] for c in st['ch']]
            if '_cont' in cids:
                self.click('#dlgChoices button[data-cid="_cont"]'); self.page.wait_for_timeout(30); continue
            if st['ch']:
                nid = st['id']
                if nid not in self.plan:
                    raise AssertionError(f'{self.name}: no plan for choice node {nid}; options {cids}')
                v = self.plan[nid]
                if isinstance(v, list):
                    if not v:
                        raise AssertionError(f'{self.name}: plan exhausted for {nid}')
                    c = v.pop(0)
                else:
                    c = v
                self.choose(c, nid, cids); continue
            if st['next']:
                self.click('#dlgNext'); self.page.wait_for_timeout(20); continue
            self.page.wait_for_timeout(40)
        raise AssertionError(f'{self.name}: dialogue timeout at {self.dstate()}')

    def choose(self, c, nid=None, cids=None):
        """Pick a choice id. 'LAN:x' raises the lantern first; 'EV:clue' shows that piece of evidence."""
        if c.startswith('LAN:'):
            c = c[4:]
            if not self.js("() => document.querySelector('#lanternBtnD').classList.contains('raised')"):
                self.click('#lanternBtnD'); self.page.wait_for_timeout(50)
        if c.startswith('TOY:'):
            self.click('#dlgChoices button[data-cid="test"]'); self.page.wait_for_timeout(300); self.toy(c[4:]); return
        clue = None
        if c.startswith('EV:'):
            clue, c = c[3:], 'show'
        sel = f'#dlgChoices button[data-cid="{c}"]'
        if self.page.locator(sel).count() == 0:
            raise AssertionError(f'{self.name}: choice {c} not shown at {nid}; options {cids}')
        if self.page.locator(sel).first.is_disabled():
            raise AssertionError(f'{self.name}: choice {c} disabled at {nid}')
        self.click(sel); self.page.wait_for_timeout(30)
        if clue:
            csel = f'#dlgChoices button[data-cid="clue:{clue}"]'
            if self.page.locator(csel).count() == 0:
                raise AssertionError(f'{self.name}: evidence {clue} not offered at {nid}')
            self.click(csel); self.page.wait_for_timeout(60)

    def toy_idle(self, ms=40000):
        for _ in range(ms // 100):
            c = self.js("() => window.__LR.cistern()")
            if c and not c['busy']: return c
            self.page.wait_for_timeout(100)
        raise AssertionError(f'{self.name}: the story Cistern never settled')

    def toy(self, call):
        """In a story toy (v0.8.7, one Cistern vessel): make the first call 'sealed' (after pouring one that holds) or 'leaky'
        (then pour the leak), let it play out, and press Go on."""
        c = self.toy_idle(); k = {f: j for j, (_, f) in reversed(list(enumerate(c['tray'])))}
        def pour(f):
            self.click(f'#ciTray .ciwho[data-k="{k[f]}"]'); self.page.wait_for_timeout(150)
            self.click(f'#ciPred .cip[data-p="{f}"]'); self.page.wait_for_timeout(150); return self.toy_idle()
        if call == 'sealed':
            pour('holds'); self.click('#ciSealed')
        else:
            self.click('#ciLeaky'); self.page.wait_for_timeout(200); self.toy_idle(); pour('leak')
        self.page.wait_for_timeout(200); c = self.toy_idle()
        if c['phase'] != 'done': raise AssertionError(f'{self.name}: story toy not done after {call}: {c}')
        self.click('#ciNext'); self.page.wait_for_timeout(300)

    LEDGER_OK = {'street': 'several', 'water': 'rates', 'day': 'before'}

    def ledger(self, sorts, wrong=None):
        """In the open ledger: sort each way and pick the sound reading (optionally a wrong one first). Then close."""
        assert 'ledger' in self.js("() => document.querySelector('#modal').className"), 'ledger not open'
        for k in sorts:
            self.click(f'.lsort button[data-sort="{k}"]'); self.page.wait_for_timeout(80)
            if wrong and k in wrong:
                self.click(f'#lq .lopt[data-o="{wrong[k]}"]'); self.page.wait_for_timeout(60)
            self.click(f'#lq .lopt[data-o="{self.LEDGER_OK[k]}"]'); self.page.wait_for_timeout(80)
        self.click('#modalClose'); self.page.wait_for_timeout(200)
        self.settle()

    def settle(self):
        """Play any dialogue that opens (triggers), until idle."""
        for _ in range(6):
            self.page.wait_for_timeout(350)
            st = self.dstate()
            if st['open']:
                self.dialog(); continue
            return

    def log(self):
        return self.js('() => window.__LR_log || []')

    def visit(self, ent, expect=None, tries=4):
        """Walk to an entity (tap-to-move pathing), which talks on arrival; play dialogues; repeat until expect node seen."""
        for _ in range(tries):
            start = len(self.log())
            ok = self.js(f"() => window.__LR.walkTo('{ent}')")
            if not ok:
                raise AssertionError(f'{self.name}: no path to {ent} from {self.js("() => window.__LR.pos()")}')
            t0 = time.time()
            while time.time() - t0 < 60:
                st = self.dstate()
                if st['open'] or st['modal']:
                    break
                if not self.js('() => window.__LR.walking()'):
                    self.page.wait_for_timeout(200)
                    st = self.dstate()
                    if not (st['open'] or st['modal']):
                        # arrived but nothing: press talk
                        self.click('#talkBtn') if self.js("() => getComputedStyle(document.querySelector('#talkBtn')).display !== 'none' && document.body.classList.contains('inworld') && !document.body.classList.contains('talking')") else None
                        self.page.wait_for_timeout(250)
                    break
                self.page.wait_for_timeout(100)
            st = self.dstate()
            if st['open']:
                self.dialog()
            self.settle()
            newlog = self.log()[start:]
            if expect is None or expect in newlog:
                return newlog
        raise AssertionError(f'{self.name}: never reached node {expect} at {ent}; log tail {self.log()[-6:]}')

    def logic(self, pid, picks, wrong=None):
        """At an open door/lock/board puzzle: optionally a wrong attempt first, then the right one; close it. Returns the wrong-attempt message."""
        cls = self.js("() => document.querySelector('#modal').className")
        assert 'logic' in cls, f'{self.name}: puzzle {pid} not open ({cls})'
        multi = self.js(f"() => window.__LR.multi('{pid}')")
        msg = ''
        if multi:
            if wrong:
                for o in wrong: self.click(f'.opts .choice[data-o="{o}"]')
                self.click('#lgCheck'); self.page.wait_for_timeout(80); msg = self.page.inner_text('#modalBody .pmsg')
                for o in wrong: self.click(f'.opts .choice[data-o="{o}"]')
            for o in picks: self.click(f'.opts .choice[data-o="{o}"]')
            self.click('#lgCheck')
        else:
            if wrong:
                self.click(f'.opts .choice[data-o="{wrong[0]}"]'); self.page.wait_for_timeout(80); msg = self.page.inner_text('#modalBody .pmsg')
            self.click(f'.opts .choice[data-o="{picks[0]}"]')
        self.page.wait_for_timeout(120)
        self.click('#lgDone'); self.page.wait_for_timeout(250); self.settle()
        return msg

    def end_state(self):
        self.page.wait_for_timeout(900)
        S = self.js('() => window.__LR.S')
        end = self.page.inner_text('#endBody') if self.js('() => window.__LR.screen') == 'end' else ''
        return S, end

    def court_until(self, stop_node, plan, timeout=60):
        """Walk into the hearing already started by the plan and play until stop_node is on screen (for mid-hearing reloads)."""
        self.plan = plan
        t0 = time.time()
        while time.time() - t0 < timeout:
            s = self.dstate()
            if s['open'] and s['id'] == stop_node: return True
            if s['open'] and s['typing']: self.click('#dlgText')
            elif s['open'] and '_cont' in [c['cid'] for c in s['ch']]: self.click('#dlgChoices button[data-cid="_cont"]')
            elif s['open'] and s['ch']:
                v = self.plan[s['id']]; c = v.pop(0) if isinstance(v, list) else v; self.choose(c, s['id'])
            elif s['open'] and s['next']: self.click('#dlgNext')
            elif not s['open'] and not self.js('() => window.__LR.walking()'):
                # a walk's arrival can open the dialogue (hiding the Talk button) between the check above and this click
                if self.page.locator('#talkBtn').is_visible():
                    try: self.click('#talkBtn', timeout=1500)
                    except Exception:
                        if not self.dstate()['open']: raise
            self.page.wait_for_timeout(60)
        return False

    def S(self, expr):
        return self.js(f'() => {{ const S = window.__LR.S; return {expr}; }}')

    def close(self):
        self.browser.close()


def report(run, checks):
    ok = all(v for _, v in checks) and not run.errors
    print(f'\n== {run.name}: {"PASS" if ok else "FAIL"}')
    for label, v in checks:
        print(('  ok   ' if v else '  FAIL ') + label)
    for e in run.errors:
        print('  ERR  ' + e)
    return ok
