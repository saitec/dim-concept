"""Bakes every headline word as beaten gold: assets/words.webp + js/atlas.js. Also the four hello boards: assets/hello.webp.
   python tools/gild.py      needs node + playwright (a browser shapes the Indian scripts properly), numpy, scipy, pillow"""
import json, os, subprocess, tempfile
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); EM = 288; K = EM / 208; PAD = 39; SHEET = 2816
RASTER = r'''
const { chromium } = require('playwright'), fs = require('fs'), [, , root, out, EM] = process.argv;
(async () => { const { HEADLINES, SAY, LANGS, cut } = await import('file://' + root + '/js/words.js'), { HELLOS } = await import('file://' + root + '/js/data.js');
  const face = (n, f) => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${fs.readFileSync(root + '/' + f).toString('base64')})}`, F = { ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam' };
  const b = await chromium.launch(), p = await b.newPage(); await p.setContent(`<style>${face('Display', 'fonts/cut-latin.woff2')}${Object.values(F).map((n) => face(n, `tools/fonts/cut-${n.toLowerCase()}.woff2`)).join('')}</style>`);
  const list = [], add = (key, text, font, size) => list.some((q) => q.key === key) || list.push({ key, text, font, size });
  for (const [t, word] of HEADLINES.flat().flatMap(cut)) { add(t, t, 'Display', 1); if (word) SAY[t].forEach((w, i) => add(t + '|' + LANGS[i], w, 'Display,' + F[LANGS[i]], /ta|ml/.test(LANGS[i]) ? .76 : .74)); }
  const got = await p.evaluate(async ({ list, EM, HELLOS }) => { for (const f of ['Display', 'Tamil', 'Telugu', 'Kannada', 'Malayalam']) await document.fonts.load('40px ' + f, 'Aaவணనమನമന'); await document.fonts.ready;
    const words = list.map(({ key, text, font, size }) => { const c = document.createElement('canvas'), x = c.getContext('2d'), set = () => { x.font = `${EM * size}px ${font}`; x.letterSpacing = size === 1 ? `${-.015 * EM}px` : '0px'; }; set(); const w = x.measureText(text).width; c.width = Math.ceil(w) + 60; c.height = EM * 2; set(); x.fillStyle = x.strokeStyle = '#fff'; x.fillText(text, 30, EM * 1.3); if (size < 1) { x.lineWidth = EM * .017; x.lineJoin = 'round'; x.strokeText(text, 30, EM * 1.3); } return [key, w, c.toDataURL()]; });
    const h = document.createElement('canvas'); h.width = 1024; h.height = 768; const x = h.getContext('2d'); x.fillRect(0, 0, 1024, 768); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = x.strokeStyle = '#ff0';
    HELLOS.forEach(([word, f], k) => { const X = k % 2 * 512, Y = (k >> 1) * 384; let z = 160; do x.font = `${z -= 4}px ${f}`; while (x.measureText(word).width > 400); x.save(); x.translate(X + 256, Y + 200); x.scale(1, 1.35); x.fillText(word, 0, 0); x.restore(); x.lineWidth = 4.5; x.strokeRect(X + 29, Y + 29, 454, 326); }); return { words, hello: h.toDataURL() }; }, { list, EM: +EM, HELLOS });
  fs.writeFileSync(out, JSON.stringify(got)); await b.close(); })();
'''
rng = np.random.default_rng(4)
def noise(h, w, s, o=3):
    out = np.zeros((h, w)); a = 1
    for _ in range(o): n = rng.standard_normal((int(h / s) + 4, int(w / s) + 4)); out += a * nd.zoom(n, (h / (n.shape[0] - 3), w / (n.shape[1] - 3)), order=3)[:h, :w]; a *= .5; s = max(2, s / 2)
    return out / 1.6
def png(u):
    import base64, io; return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))
def gild(m):
    """m: coverage. A bevelled letter of beaten gold leaf, lit by the same low sun as the temple, with the shadow it throws"""
    h, w = m.shape; W = EM * .075; d = np.minimum(nd.distance_transform_edt(m > .5), W); z = d * .78 + noise(h, w, 72, 2) * 1.5 * K; z = nd.gaussian_filter(z, 1.5 * K)
    gy, gx = np.gradient(z); n = np.dstack([-gx, gy, np.ones_like(z)]); n /= np.linalg.norm(n, axis=2, keepdims=True); L = np.array([-.50, .70, .50]); H = L + [0, 0, 1]; H = H / np.linalg.norm(H); q = n @ L
    # metal is a mirror: what an edge faces is what colour it is. Down = dark earth, straight at you = deep gold, up at the sun = nearly white
    c = np.dstack([np.interp(q, [-.35, .05, .36, .50, .64, .82, 1], v) for v in ([.10, .30, .72, .93, .99, 1., 1.], [.035, .12, .38, .60, .72, .88, .97], [.012, .03, .06, .13, .24, .50, .74])]); c = c * (1 + noise(h, w, 166) * .10)[..., None] + np.array([1., .85, .5]) * (np.clip(n @ H, 0, 1) ** 60 * .16)[..., None]; c = np.clip(c, 0, 1)
    sh = nd.gaussian_filter(nd.shift(m, (7 * K, 6 * K), order=1), 4.4 * K) * .72; sh = np.maximum(sh, nd.gaussian_filter(m, 18 * K) * .42); a = m + sh * (1 - m); rgb = np.where(a[..., None] > 1e-3, (c * m[..., None] + np.array([.055, .03, .015]) * (sh * (1 - m))[..., None]) / np.maximum(a, 1e-3)[..., None], .04); return (np.dstack([rgb, a]) * 255 + .5).astype('uint8')
with tempfile.TemporaryDirectory() as T:
    js, out = T + '/r.cjs', T + '/o.json'; open(js, 'w').write(RASTER); subprocess.run(['node', js, ROOT, out, str(EM)], check=True); got = json.load(open(out))
art = []
for key, w, u in got['words']:
    m = np.asarray(png(u))[..., 3] / 255.; ys, xs = np.nonzero(m > .02); y0, y1, x0, x1 = max(0, ys.min() - PAD), ys.max() + PAD, max(0, xs.min() - PAD), xs.max() + PAD; im = Image.fromarray(gild(m)[y0:y1, x0:x1]); art.append((key, w / 2, np.asarray(im.convert('RGBa').resize((im.width // 2, im.height // 2), Image.BOX).convert('RGBA')), (x0 - 30) / 2, (y0 - EM * 1.3) / 2))
EM //= 2  # drawn at twice the size, then halved: clean edges
art.sort(key=lambda a: -a[2].shape[0]); x = y = row = 0; at = {}; place = []
for key, w, im, ox, oy in art:
    h, W = im.shape[:2]
    if x + W > SHEET: x, y, row = 0, y + row + 2, 0
    place.append((im, x, y)); at[key] = [round(v / EM, 4) for v in (w, x, y, W, h, ox, oy)]; x += W + 2; row = max(row, h)
sheet = np.zeros((y + row, SHEET, 4), 'uint8')
for im, X, Y in place: sheet[Y:Y + im.shape[0], X:X + im.shape[1]] = im
Image.fromarray(sheet).save(ROOT + '/assets/words.webp', quality=52, method=6, alpha_quality=70); png(got['hello']).convert('RGB').save(ROOT + '/assets/hello.webp', quality=88, method=6)
open(ROOT + '/js/atlas.js', 'w').write('// Made by tools/gild.py. Where each word sits in assets/words.webp, in ems: advance, x, y, width, height, offset x, offset from the baseline\nexport const SIZE = ' + json.dumps([round(SHEET / EM, 4), round(sheet.shape[0] / EM, 4)]) + ';\nexport const AT = ' + json.dumps(dict(sorted(at.items())), ensure_ascii=False).replace('], ', '],\n  ') + ';\n')
print(sheet.shape, os.path.getsize(ROOT + '/assets/words.webp') // 1024, 'KB', os.path.getsize(ROOT + '/assets/hello.webp') // 1024, 'KB')
