"""Reload in the middle of conversations; resume must return to a consistent checkpoint without double gains."""
import sys, time; import pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

def until(r, target, timeout=60):
    t0 = time.time()
    while time.time() - t0 < timeout:
        st = r.dstate()
        if st['open'] and st['id'] == target and not st['typing']:
            r.page.wait_for_timeout(600)  # let the save land
            return
        if not st['open']:
            r.page.wait_for_timeout(80); continue
        if st['typing']: r.click('#dlgText'); continue
        cids = [c['cid'] for c in st['ch']]
        if '_cont' in cids: r.click('#dlgChoices button[data-cid="_cont"]'); continue
        if st['ch']:
            v = r.plan[st['id']]; c = v.pop(0) if isinstance(v, list) else v
            r.choose(c, st['id'], cids); continue
        if st['next']: r.click('#dlgNext'); continue
        r.page.wait_for_timeout(50)
    raise AssertionError(f'never reached {target}; at {r.dstate()}')

def reload_resume(r):
    r.page.reload(); r.page.wait_for_timeout(500)
    label = r.page.inner_text('#continueBtn')
    r.click('#continueBtn'); r.page.wait_for_timeout(900)
    return label, r.dstate()['id']

def walk_and_wait(r, ent, target):
    r.js(f"() => window.__LR.walkTo('{ent}')")
    until(r, target)

checks = []
with sync_playwright() as pw:
    r = Run('R', pw=pw)
    r.click('#newBtn'); r.page.fill('#nameIn', 'Tester'); r.click('#nameGo'); r.click('#introSkip'); r.page.wait_for_timeout(600)

    # 1. opening
    r.plan = {'intro.3': 'a'}
    until(r, 'intro.2')
    _, nid = reload_resume(r)
    checks.append(('opening resumes at intro.1', nid == 'intro.1' and not r.S('S.flags.introDone')))
    r.plan = {'intro.3': 'a'}; r.dialog()

    # 2. Fenn's first conversation: interrupted after choosing Trace
    r.plan = {'fenn.start': ['trace', 'trace']}
    walk_and_wait(r, 'fenn', 'fenn.trace')
    refl_before = r.S('S.refl.length')
    _, nid = reload_resume(r)
    checks.append(('Fenn resumes at her rumor intro, not idle', nid == 'fenn.start' and not r.S('S.flags.trace1')))
    checks.append(('Fenn choice not double-logged', r.S('(S.refl || []).length') == refl_before - 1))
    r.dialog()
    checks.append(('Fenn trace completes after resume', r.S('S.flags.trace1') is True and r.S('S.refl.length') == refl_before))

    # Sabine
    r.plan = {'sabine.ask': ['ledger', 'notsick', 'leave']}
    r.visit('sabine', 'sabine.ledger'); r.ledger(['water', 'day'])
    r.visit('sabine', 'sabine.notsick')

    # 3. harbor: interrupted after a crowd/trust gain
    trust0 = r.S('S.trust')
    r.plan = {'harbor.1': ['distinguish', 'distinguish'], 'harbor.2': ['test'], 'harbor.3': 'EV:water', 'harbor.4': 'correct'}
    r.js("() => window.__LR.walkTo('saya')")
    until(r, 'harbor.2')
    mid = (r.S('S.trust'), r.S('S.hcrowd'))
    _, nid = reload_resume(r)
    after = (r.S('S.trust'), r.S('S.hcrowd'), r.S('S.scene'))
    checks.append(('harbor resumes at its start with gains undone', nid == 'harbor.0' and after[0] == trust0 and after[1] == 30 and mid[0] == trust0 + 1))
    r.dialog()
    checks.append(('harbor gains counted once', r.S('S.trust') == trust0 + 1 + 1 + 1 and r.S('S.flags.harborDone') is True))

    # 4. hearing: interrupted mid-hearing
    trust1 = r.S('S.trust')
    r.plan = {'hale.ready': 'go', 'hale.confirm': 'go', 'hear.1b': ['concede', 'concede'], 'hear.2': ['EV:firstcase', 'EV:firstcase'], 'hear.2n': 'posthoc',
              'hear.3': 'EV:water', 'hear.4': 'on', 'hear.5': 'precaution', 'hear.6': ['board', 'board'], 'rebuild': ['academy', 'academy'],
              'epi.closedC': ['limit', 'limit']}
    r.js("() => window.__LR.walkTo('hale')")
    until(r, 'hear.2n')
    crowd_start = None
    _, nid = reload_resume(r)
    checks.append(('hearing resumes at its opening', nid == 'hear.0' and r.S('S.hearing') is True and r.S('S.trust') == trust1 and not r.S('S.flags.concededNeglect')))
    crowd_start = r.S('S.crowd')

    # 5. rebuilding
    until(r, 'rebuild')
    vote = r.S('S.flags.votePassed'); trust2 = r.S('S.trust')
    _, nid = reload_resume(r)
    checks.append(('rebuild resumes at the choice, vote kept', nid == 'rebuild' and r.S('S.flags.votePassed') == vote and r.S('S.trust') == trust2))
    print('trust1', trust1, 'trust2', trust2); checks.append(('hearing gains counted once', trust2 == min(10, trust1 + 6) and vote is True))
    checks.append(('promise acknowledged at rebuild', 'you promised the case counts' in r.page.inner_text('#dlgText')))

    # 6. epilogue
    until(r, 'epi.closedC')
    _, nid = reload_resume(r)
    checks.append(('epilogue resumes at One week later, rebuild kept', nid == 'epi' and r.S('S.flags.rebuild') == 'academy'))
    r.dialog()
    r.page.wait_for_timeout(800)
    checks.append(('ending reached', r.js('() => window.__LR.screen') == 'end'))
    end1 = r.page.inner_text('#endBody')
    label, _ = reload_resume(r)
    checks.append(('finished game offers See your ending', label.startswith('See your ending') and 'Mission 1' in label and r.js('() => window.__LR.screen') == 'end'))
    checks.append(('promise outcome in summary', 'read aloud at the lecture room' in end1))
    checks.append(('water not called clean', 'clean water again' not in end1))
    ok = report(r, checks)
    r.close()
    sys.exit(0 if ok else 1)
