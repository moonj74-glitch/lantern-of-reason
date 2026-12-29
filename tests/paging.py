"""Long lines are shown in pages on small screens. Every plain line of every mission is split only at sentence ends, the
pages put back together are exactly the line, no page is much over the limit, a screen reader hears the whole line once, and the player steps through the pages before the next line.
Usage: python3 tests/paging.py"""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

with sync_playwright() as pw:
    r = Run('PAGING', device='iPhone SE', pw=pw)
    checks = []
    try:
        r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)
        r.plan = {'intro.3': 'a'}; r.dialog(); r.settle()
        stat = r.js("""() => {
          const out = { lines: 0, paged: 0, bad: [], longest: 0, choiceSplit: 0 };
          const all = window.__LR.allNodes();
          for (const [id, n] of Object.entries(all)) {
            if (typeof n.t !== 'string') continue;
            const t = n.t.replace(/\\{name\\}/g, 'Tester'); out.lines++;
            const p = window.__LR.pages(t);
            if (p.length > 1) out.paged++;
            if (p.join(' ').replace(/\\s+/g, ' ') !== t.trim().replace(/\\s+/g, ' ')) out.bad.push(id + ': pages differ from the line');
            for (const x of p) { const w = x.split(/\\s+/).length; if (p.length > 1) out.longest = Math.max(out.longest, w); }
            if (p.length > 1 && !/[.!?\\u2026]["'\\u201d\\u2019)]*$/.test(p[0])) out.bad.push(id + ': first page does not end a sentence');
          }
          return out; }""")
        checks.append(('every plain line, put back together from its pages, is exactly the line (%d lines, %d paged)' % (stat['lines'], stat['paged']), not stat['bad'] and stat['paged'] > 0))
        checks.append(('no page is over 60 words (longest %d)' % stat['longest'], stat['longest'] <= 60))
        r.js("(n) => window.__LR.begin(n)", 6); r.page.wait_for_timeout(700); r.plan = {}; r.dialog(); r.settle()
        before = len(r.js('() => window.__LR.sr()'))
        r.js("() => window.__LR.say('m6.eudora.2')"); r.page.wait_for_timeout(300)
        if r.dstate()['typing']: r.click('#dlgText')
        line = r.js("() => window.__LR.line('m6.eudora.2')")
        p1 = r.page.inner_text('#dlgText'); nxt = r.page.inner_text('#dlgNext')
        checks.append(('a long line opens on its first page, with "More (1 of 2)"', line.startswith(p1.strip()) and len(p1) < len(line) and 'More (1 of 2)' in nxt))
        r.page.wait_for_timeout(300)
        heard = r.js('() => window.__LR.sr()')[before:]
        checks.append(('a screen reader hears the whole line once', sum(line.replace('\n', ' ') in x for x in heard) == 1))
        r.click('#dlgNext'); r.page.wait_for_timeout(300)
        if r.dstate()['typing']: r.click('#dlgText')
        p2 = r.page.inner_text('#dlgText'); nxt2 = r.page.inner_text('#dlgNext')
        checks.append(('the next press shows the rest, then Continue', (p1.strip() + ' ' + p2.strip()) == ' '.join(line.split()) and 'Continue' in nxt2 and r.dstate()['id'] == 'm6.eudora.2'))
        r.click('#dlgNext'); r.page.wait_for_timeout(300)
        checks.append(('Continue then moves on to the next line', r.dstate()['id'] != 'm6.eudora.2'))
        checks.append(('no page errors', not r.errors))
        ok = report(r, checks)
    finally:
        r.close()
    sys.exit(0 if ok else 1)
