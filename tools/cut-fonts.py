"""Cuts open-licence fonts with "scissors": curves become a few straight snips, corners get a small round, nothing sits quite level.
Same cut on every script, so English, Tamil, Telugu, Hindi, Malayalam and Kannada read as one typeface.
usage: python cut-fonts.py <folder with the source .woff2 files> <out folder>      needs fonttools + brotli"""
import math, random, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

def flat(gs, name, sx=1.):
    pen = DecomposingRecordingPen(gs); gs[name].draw(pen); out, cur = [], []
    for op, a in pen.value:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'qCurveTo':
            pts = list(a)
            if pts[-1] is None: pts = pts[:-1]; s = ((pts[0][0] + pts[-1][0]) / 2, (pts[0][1] + pts[-1][1]) / 2); cur = [s]; pts.append(s)
            p0 = cur[-1]
            for i, c in enumerate(pts[:-1]):
                e = pts[-1] if i == len(pts) - 2 else ((c[0] + pts[i + 1][0]) / 2, (c[1] + pts[i + 1][1]) / 2)
                for k in range(1, 9): t = k / 8; cur.append(tuple((1 - t) ** 2 * p0[j] + 2 * t * (1 - t) * c[j] + t * t * e[j] for j in (0, 1)))
                p0 = e
        elif op == 'curveTo':
            p0, (b, c, d) = cur[-1], a
            for k in range(1, 11): t = k / 10; u = 1 - t; cur.append(tuple(u**3 * p0[j] + 3*u*u*t * b[j] + 3*u*t*t * c[j] + t**3 * d[j] for j in (0, 1)))
        elif op in ('closePath', 'endPath'):
            if len(cur) > 2: out.append(cur if math.dist(cur[0], cur[-1]) > 1 else cur[:-1])
    return out

def rdp(p, e):
    if len(p) < 3: return p
    a, b = p[0], p[-1]; L = math.dist(a, b) or 1e-9
    d = [abs((b[0]-a[0])*(a[1]-q[1]) - (a[0]-q[0])*(b[1]-a[1])) / L if L > 1e-6 else math.dist(a, q) for q in p]; i = max(range(len(p)), key=d.__getitem__)
    return rdp(p[:i+1], e)[:-1] + rdp(p[i:], e) if d[i] > e else [a, b]

def area(p): return sum(p[i-1][0]*p[i][1] - p[i][0]*p[i-1][1] for i in range(len(p))) / 2
def snip(c, e, wob, r, rnd):
    """fewer points, moved a little, corners eased"""
    far = max(range(len(c)), key=lambda i: math.dist(c[0], c[i])); q = rdp(c[:far+1], e)[:-1] + rdp(c[far:] + [c[0]], e)[:-1]
    if len(q) < 3 or area(q) * area(c) <= 0: q = c
    q = [(x + rnd.uniform(-wob, wob), y + rnd.uniform(-wob, wob)) for x, y in q]; out = []
    for i, p in enumerate(q):
        a, b = q[i-1], q[(i+1) % len(q)]; f = lambda o: min(r / (math.dist(o, p) or 1), .42)
        out.append((tuple(p[j] + (a[j]-p[j]) * f(a) for j in (0, 1)), p, tuple(p[j] + (b[j]-p[j]) * f(b) for j in (0, 1))))
    return out

def cut(src, out, family, e, wob, r, caps=False, lean=0., widen=1.):
    f = TTFont(src); em = f['head'].unitsPerEm; gs = f.getGlyphSet(); rnd = random.Random(7); order = f.getGlyphOrder(); cmap = f.getBestCmap(); new, adv = {}, {}
    source = {n: n for n in order}
    if caps:  # small letters are a second, differently cut set of capitals
        for u in range(97, 123): source[cmap[u]] = cmap[u - 32]
    for n in order:
        shapes = flat(gs, source[n]); pen = TTGlyphPen(None); w = f['hmtx'][source[n]][0]; adv[n] = w
        if shapes:
            t = rnd.uniform(-lean, lean); cx, cy = w / 2, em * .35; co, si = math.cos(t), math.sin(t); k = rnd.uniform(1 - lean * .8, 1 + lean * .8); dy = rnd.uniform(-lean, lean) * em * .22
            for c in shapes:
                small = min(1., math.sqrt(abs(area(c))) / (em * .22)); c = [(cx + ((x-cx)*co - (y-cy)*si) * k, cy + ((x-cx)*si + (y-cy)*co) * k + dy) for x, y in c]
                s = snip(c, em * e * max(small, .35), em * wob * max(small, .3), em * r * max(small, .3), rnd)
                for i, (a, p, b) in enumerate(s):
                    R = lambda v: (round(v[0]), round(v[1])); (pen.moveTo if i == 0 else pen.lineTo)(R(a)); pen.qCurveTo(R(p), R(b))
                pen.closePath()
        new[n] = pen.glyph()
    g = f['glyf'] if 'glyf' in f else None; assert g is not None, src + ' is not TrueType'
    for n in order: g[n] = new[n]
    for n in order: g[n].recalcBounds(g); f['hmtx'][n] = (adv[n], getattr(g[n], 'xMin', 0) if g[n].numberOfContours else 0)
    for t in ('fpgm', 'prep', 'cvt ', 'gasp', 'hdmx', 'VDMX', 'LTSH', 'DSIG', 'STAT', 'fvar', 'gvar', 'avar', 'HVAR', 'MVAR'):
        if t in f: del f[t]
    if caps:
        for t in ('GSUB', 'GPOS', 'kern'):
            if t in f: del f[t]
    for rec in f['name'].names:
        if rec.nameID in (1, 3, 4, 6, 16): rec.string = family.replace(' ', '') if rec.nameID == 6 else family
    f.flavor = 'woff2'; f.save(out)

if __name__ == '__main__':
    A, B = sys.argv[1:3]
    cut(f'{A}/latin.woff2', f'{B}/cut-latin.woff2', 'South Cut Latin', .030, .008, .020, True, .035)
    for s in ('tamil', 'telugu', 'kannada', 'malayalam', 'devanagari'): cut(f'{A}/{s}.woff2', f'{B}/cut-{s}.woff2', f'South Cut {s.title()}', .017, .0045, .010)
