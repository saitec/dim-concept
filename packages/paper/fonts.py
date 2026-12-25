"""Cuts Anek (by Ek Type, OFL) down to what the page uses. python packages/paper/fonts.py <folder with latin.ttf tamil.ttf ...>"""
import re, sys, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as pin
from fontTools import subset
src, root = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent.parent.parent/'apps/web'
words = (root/'js/words.js').read_text()
scripts = dict(tamil=(0xb80, 0xbff), telugu=(0xc00, 0xc7f), kannada=(0xc80, 0xcff), malayalam=(0xd00, 0xd7f))
latin = set(range(0x20, 0x7f)) | set(map(ord, '’‘“”–°·×'))
def cut(name, axes, keep, out):
    f = pin(TTFont(src/f'{name}.ttf'), axes); o = subset.Options(); o.layout_features = ['*']; o.flavor = 'woff2'
    s = subset.Subsetter(o); s.populate(unicodes=keep); s.subset(f); f.flavor = 'woff2'; out = root/f'fonts/{out}.woff2'; f.save(out); print(out.name, out.stat().st_size)
cut('latin', dict(wdth=94, wght=(400, 800)), latin, 'text')          # what you read
cut('latin', dict(wdth=75, wght=800), latin, 'head-latin')            # what you see
for n, (lo, hi) in scripts.items(): cut(n, dict(wdth=75, wght=800), {ord(c) for c in words if lo <= ord(c) <= hi} | set(map(ord, ' ."”“\u200c\u200d')), f'head-{n}')
