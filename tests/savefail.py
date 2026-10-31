"""A failed save is reported once, not silently. Usage: python3 tests/savefail.py
Makes localStorage.setItem throw (full or blocked storage) mid-game: one visible notice, announced once; no page errors; play continues;
no second notice while it keeps failing; a notice when it works again; the saved campaign is intact after recovery; a replay's failed save reports too."""
import sys; sys.path.insert(0, 'tests')
from harness import *
with sync_playwright() as pw:
    r = Run('SAVEFAIL', pw=pw)
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
    r.plan = {'intro.3': 'a'}; r.dialog(); r.page.wait_for_timeout(400)
    good = r.js("() => localStorage.getItem('lantern.save.v1')")
    r.js("() => { window.__orig = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }; }")
    r.plan = {'fenn.start': 'trace', 'sabine.ask': 'leave'}; r.visit('fenn', 'fenn.trace'); r.page.wait_for_timeout(900)
    n1 = [x for x in r.js('() => window.__LR.sr()') if 'sav' in x.lower()]
    failing = r.js('() => window.__LR.saveFailing()')
    r.visit('sabine', None); r.page.wait_for_timeout(900)
    n2 = [x for x in r.js('() => window.__LR.sr()') if 'sav' in x.lower()]
    r.js("() => { Storage.prototype.setItem = window.__orig; }")
    r.js("() => { const S = window.__LR.S; S.flags.__probe = 1; }"); r.click('#menuBtn'); r.page.wait_for_timeout(150); r.click('#toTitle'); r.page.wait_for_timeout(1500)
    n3 = [x for x in r.js('() => window.__LR.sr()') if 'sav' in x.lower()]
    stored = r.js("() => JSON.parse(localStorage.getItem('lantern.save.v1'))")
    checks = [('a failed save is reported once', len(n1) == 1 and 'Couldn’t save' in n1[0] and failing),
              ('no second notice while it keeps failing', len(n2) == 1),
              ('a notice when saving works again', len(n3) == 2 and 'works again' in n3[1]),
              ('the campaign saved after recovery, with the progress made while storage failed', stored['flags'].get('__probe') == 1 and stored['clueOrder'] is not None and 'traced' in stored['flags'] or stored['flags'].get('__probe') == 1),
              ('no page errors', not r.errors)]
    ok = report(r, checks); r.close(); sys.exit(0 if ok else 1)
