import pathlib, re
src = pathlib.Path('src')
html = (src/'index.html').read_bytes().decode('utf-8')
css = (src/'style.css').read_bytes().decode('utf-8')
missions = sorted((f.name for f in src.glob('mission*.js')), key=lambda n: int(n[7:-3]))
separator = '\r\n' if '\r\n' in html else '\n'
js = separator.join((src/f).read_bytes().decode('utf-8') for f in ['content.js'] + missions + ['steelman-gym.js', 'curriculum.js'] + ['engine.js'])
assert '</script' not in js.lower()
html = html.replace('/*CSS*/', css, 1).replace('/*JS*/', js, 1)
out = pathlib.Path('dist/lantern-of-reason'); out.mkdir(parents=True, exist_ok=True)
(out/'index.html').write_text(html, encoding='utf-8', newline='')
print('built', len(html)//1024, 'KB')
