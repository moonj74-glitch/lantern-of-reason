"""v0.8.14: offline play, on a test website on this computer (made-up saves only; Chromium, not Safari or a real iPhone).
   python tests/offline.py            uses dist/lantern-of-reason"""
import http.server, json, os, pathlib, re, shutil, sys, tempfile, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
site = pathlib.Path(tempfile.mkdtemp()); game = site / 'play-lantern'; shutil.copytree(ROOT / 'dist/lantern-of-reason', game)
MODE = {'v': 'ok'}; HITS = []
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=str(site), **k)
    def log_message(self, *a): pass
    def do_GET(self):
        HITS.append(self.path)
        if MODE['v'] == 'busy': self.send_response(503); self.send_header('content-type', 'text/html'); self.end_headers(); self.wfile.write(b'<h1>busy</h1>'); return
        if MODE['v'] == 'slow' and not self.path.endswith('sw.js'): time.sleep(8)
        try: super().do_GET()
        except (BrokenPipeError, ConnectionResetError): pass
    def end_headers(self): self.send_header('cache-control', 'no-store'); super().end_headers()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/play-lantern/'
ok = 0; bad = 0
def check(name, good, extra=''):
    global ok, bad
    print(('  ok   ' if good else '  FAIL ') + name + ('' if good else f'  {extra}')); ok += bool(good); bad += not good
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('LR_CHROMIUM') or None); c = b.new_context(**pw.devices['iPhone 13']); p = c.new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(URL); p.evaluate("""() => { localStorage.setItem('lantern.settings.v1', JSON.stringify({instant:true,sound:0,text:'m',reduced:true,left:false})); localStorage.setItem('other-game', 'mine'); return caches.open('other-game-cache').then(c => c.put('./x', new Response('x'))); }""")
    p.goto(URL); p.wait_for_timeout(400)   # the game writes its settings back in its own order once
    kept = p.evaluate("() => Promise.race([navigator.serviceWorker.ready.then(() => new Promise(r => setTimeout(() => r(true), 400))), new Promise(r => setTimeout(() => r(false), 8000))])")
    names = p.evaluate("() => caches.keys()"); v = p.evaluate("() => window.__LR ? __LR.version : ''") or p.evaluate("() => (window.LR_TEST||{}).version || ''")
    check('after one visit a copy of the game is kept', kept and any(n.startswith('lantern-of-reason-') for n in names), names)
    ALL = "() => JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]))"; save0 = p.evaluate(ALL)
    c.set_offline(True)
    try: p.goto(URL); up = p.locator('#app').count() == 1 and 'Lantern' in p.title() and p.evaluate("() => !!document.querySelector('button')")
    except Exception as e: up = False; print('    ', str(e).split(chr(10))[0])
    check('with the connection off, the game opens', up)
    if up:
        check('...and the saves are exactly as they were', p.evaluate(ALL) == save0, p.evaluate(ALL)[:300] + ' WAS ' + save0[:300])
        p.goto(URL + 'index.html?from=home#x'); check('the same with index.html and extra words in the address', 'Lantern' in p.title())
        try: r = p.goto(URL + 'nothing-here.html'); other = False
        except Exception: other = True
        check('another address is not answered with the game', other)
    c.set_offline(False); MODE['v'] = 'busy'; p.goto(URL); check('while the website answers "busy", the kept copy opens', 'Lantern' in p.title(), p.title())
    MODE['v'] = 'slow'; t = time.time(); p.goto(URL, wait_until='domcontentloaded'); s = time.time() - t
    check(f'on a very slow connection the kept copy opens after 3 seconds ({s:.1f} s)', 'Lantern' in p.title() and s < 7, s); MODE['v'] = 'ok'
    # a new version on the website is shown at the next visit, and then offline too; other games' copies are left alone
    page = (game / 'index.html').read_text(encoding='utf-8'); (game / 'index.html').write_text(page.replace('<title>Lantern of Reason', '<title>NEWER Lantern of Reason', 1), encoding='utf-8')
    sw = (game / 'sw.js').read_text(encoding='utf-8'); (game / 'sw.js').write_text(re.sub(r"PREFIX \+ '[0-9a-f]+'", "PREFIX + 'newer0000000'", sw), encoding='utf-8')
    time.sleep(6); p.goto(URL); check('a new version is shown at once, not the old copy', p.title().startswith('NEWER'), p.title())
    p.wait_for_timeout(2500); names = p.evaluate("() => caches.keys()")
    check('the old copy is replaced by the new one, and another game\'s copy is left alone', [n for n in names if n.startswith('lantern')] == ['lantern-of-reason-newer0000000'] and 'other-game-cache' in names, names)
    c.set_offline(True); p.goto(URL); check('the new version opens without a connection', p.title().startswith('NEWER'), p.title())
    check('no page errors', not errs, errs); c.close()
    # from a file nothing is registered and the game runs as before
    q = b.new_page(); fe = []; q.on('pageerror', lambda e: fe.append(str(e))); q.on('console', lambda m: fe.append(m.text) if m.type == 'error' else None)
    q.goto((ROOT / 'dist/lantern-of-reason/index.html').as_uri()); q.wait_for_timeout(500); check('opened from a file: runs as before, no errors', 'Lantern' in q.title() and not fe, fe); b.close()
srv.shutdown(); shutil.rmtree(site, ignore_errors=True)
print(f'\n{ok} passed, {bad} failed'); sys.exit(1 if bad else 0)
