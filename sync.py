"""One place for shared parts. Edit them in index.html, then run: python sync.py

Every element marked data-shared in index.html (header, footer, contact, SEO tool cards) is copied over the
element with the same id and data-shared on the other pages, with the CSS and JS versions."""
import re
from pathlib import Path

ROOT = Path(__file__).parent
SHARED = re.compile(r'<(\w+) id="([\w-]+)"[^>]*? data-shared.*?</\1>', re.S)
VERSION = re.compile(r'((?:style\.css|main\.js)\?v=)[\w-]+')

home = (ROOT / 'index.html').read_text('utf-8')
parts = {m[2]: m[0] for m in SHARED.finditer(home)}
versions = {m[1]: m[0] for m in VERSION.finditer(home)}
assert set(parts) == {'hdr', 'contact', 'foot', 'seo-tools'} and len(versions) == 2, (list(parts), versions)

pages = [p for p in [*ROOT.glob('*.html'), *ROOT.glob('services/*.html'), *ROOT.glob('tools/*.html')] if p.name != 'index.html']
for path in [*pages, ROOT / '_headers']:
    old = path.read_text('utf-8')
    url = '/' + path.relative_to(ROOT).with_suffix('').as_posix()

    def fill(m):
        part = parts[m[2]]
        # a section this page does not have lives on the homepage
        part = re.sub(r'href="#([\w-]+)"', lambda a: a[0] if f'id="{a[1]}"' in old else f'href="/#{a[1]}"', part)
        return part.replace(f'href="{url}"', f'href="{url}" aria-current="page"') if m[2] == 'hdr' else part

    new = VERSION.sub(lambda m: versions[m[1]], SHARED.sub(fill, old))
    if path.suffix == '.html':
        assert {'hdr', 'foot'} <= {m[2] for m in SHARED.finditer(new)}, f'{path.name}: shared header or footer missing'
    if new != old:
        path.write_text(new, 'utf-8', newline='\n')
        print('updated', path.relative_to(ROOT))
