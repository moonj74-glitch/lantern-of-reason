import hashlib, pathlib, re
src = pathlib.Path('src')
html = (src/'index.html').read_text(encoding='utf-8')
css = (src/'style.css').read_text(encoding='utf-8')
missions = sorted((f.name for f in src.glob('mission*.js')), key=lambda n: int(n[7:-3]))
js = '\n'.join((src/f).read_text(encoding='utf-8') for f in ['content.js'] + missions + ['academy.js', 'engine.js'])
assert '</script' not in js.lower()
html = html.replace('/*CSS*/', css, 1).replace('/*JS*/', js, 1)
out = pathlib.Path('dist/lantern-of-reason'); out.mkdir(parents=True, exist_ok=True)
(out/'index.html').write_text(html, encoding='utf-8', newline='\n')
# the page's own text decides the name of its offline copy, so every new build replaces the old copy
stamp = hashlib.sha256(html.encode('utf-8')).hexdigest()[:12]
sw = (src/'sw.js').read_text(encoding='utf-8'); assert sw.count('__BUILD__') == 1
(out/'sw.js').write_text(sw.replace('__BUILD__', stamp), encoding='utf-8', newline='\n')
print('built', len(html)//1024, 'KB')
