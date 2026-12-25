"""Everything that stands in the lake. Run `python lake.py <name,name|all> [draft|final] [preview.png with @]`.
Each model faces -y (towards the boat's camera) and sits in the water at z = 0. Lamps are the green channel of its light map."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = random.Random(8)
STONE, STONE2, DARK, BRASS, GOLD, CREAM, KUM, TEAK, LEAF = '#9a86a0', '#b8a2b4', '#5d4a6e', '#d9973a', '#f0b84a', '#f1e3d2', '#b3263f', '#8a4a32', '#2f6b5a'
brass = lambda c=BRASS: mat(c, tag='metal'); sin, cos, pi = math.sin, math.cos, math.pi
def fill_night():
    ambient('#ffffff', .34); area((-14, -10, 22), (0, 0, 2), (9, 9), 5200, '#ffffff')

def boat():
    n, k = 44, 11; T = [-1 + 2 * i / n for i in range(n + 1)]
    wide = lambda t: .80 * max(.02, 1 - abs(t) ** 2.4) ** .72; top = lambda t: .44 + (1.55 if t > 0 else .8) * abs(t) ** 4.2; keel = lambda t: -.26 + (1.6 if t > 0 else .85) * abs(t) ** 5.2
    def hull(off, m):
        v, f = [], []
        for t in T:
            w, z1, z0 = max(.015, wide(t) - off), top(t), min(top(t) - .04, keel(t) + off * 1.4)
            for j in range(k + 1): a = pi * j / k; v.append((-cos(a) * w, t * 3.1, z1 - (z1 - z0) * sin(a) ** .72))
        for i in range(n):
            for j in range(k): q = i * (k + 1) + j; f.append((q, q + 1, q + k + 2, q + k + 1) if off == 0 else (q, q + k + 1, q + k + 2, q + 1))
        return mesh(v, f, m)
    hull(0, mat(TEAK)); hull(.055, mat('#a5613f'))
    for s in (-1, 1):
        tube([(s * (wide(t) - .02), t * 3.1, top(t) + .02) for t in T], .045, mat('#5a2c22'), n=7)
        tube([(s * wide(t) * .985, t * 3.1, top(t) * .72 + keel(t) * .28) for t in T], .016, mat(CREAM), n=5)
        for i in range(3, n - 3): t = T[i]; tube([(s * wide(t) * 1.0, t * 3.1, top(t) - .06), (s * wide(t) * .99, t * 3.1 + .03, top(t) - .2)], .011, mat(CREAM), n=4)
    for t in (-.62, -.3, .02, .34, .62): w = wide(t); tube([(-cos(a) * (w - .05), t * 3.1, top(t) - (top(t) - keel(t) - .1) * sin(a) ** .72) for a in [pi * j / 10 for j in range(11)]], .035, mat('#5a2c22'), n=6)
    # a plank floor above the waterline, and a post that closes each end
    D = [t for t in T if abs(t) < .8]; v = [(s_ * (wide(t) - .06) * .9, t * 3.1, .07) for t in D for s_ in (-1, 1)]; mesh(v, [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(len(D) - 1)], mat('#8a5138'))
    for x in (-.45, -.15, .15, .45): box((.02, 3.6, .012), mat('#5a2c22'), (x, 0, .078))
    for e in (-1, 1): tube([(0, e * 3.1 * u, keel(e * u) + .02 + (top(e * u) - keel(e * u)) * q) for u, q in ((.90, 0), (.95, 0), (1, .02), (1.008, .3), (1.01, .65), (1.0, 1.03))], .075, mat('#5a2c22'), n=9)
    for y in (-1.5, -.2, 1.3): box((1.36, .3, .05), mat('#b9744b'), (0, y, .36), bevel=.012)
    # the curled prow, with a garland and a brass eye
    c = [(0, 3.05 + .34 * sin(a) * (1 - a / 9), 1.95 + .36 - .36 * cos(a) * (1 - a / 9)) for a in [5.4 * i / 26 for i in range(27)]]; tube(c, lambda u: .085 * (1 - u * .6), brass(), n=9)
    for i in range(30):
        a = 2 * pi * i / 30; ball(.055, mat(['#ff8f1f', '#ffc23a', '#ff8f1f'][i % 3]), (.2 * cos(a) * 1.15, 2.78 + .12 * sin(a), 1.32 - .30 * (sin(a) * .7 + .5) * abs(cos(a) * .4 + .8)), sub=1)
    for s in (-1, 1): ball(.07, mat(CREAM), (s * .3, 2.5, .72), (.35, 1, 1), 2); ball(.035, mat('#1b1028'), (s * .325, 2.52, .72), (.4, 1, 1), 2)
    # the mast bows forward and the lantern hangs from it
    tube([(0, -1.5, .1), (0, -1.55, .9), (0, -1.5, 1.7), (0, -1.25, 2.4), (0, -.75, 2.85), (0, -.2, 2.95), (0, .1, 2.86)], lambda u: .06 - .028 * u, mat('#5a2c22'), n=9)
    for z in (.95, 1.75, 2.3): lathe([(.062, -.05), (.085, -.02), (.085, .02), (.062, .05)], brass(), (0, -1.52 if z < 2 else -1.3, z), n=14)
    tube([(0, .1, 2.86), (0, .1, 2.62)], .008, brass(), n=5)
    lathe([(.01, .14), (.06, .1), (.05, .05), (.15, .0), (.16, -.03), (.02, -.03)], brass(GOLD), (0, .1, 2.52), n=22)
    # what a storyteller packs: a rolled mat, a brass pot, books, a filter-coffee flask
    cyl(.15, 1.0, mat('#c8344f'), (0, -2.0, .42), (0, pi / 2, 0), n=22); [cyl(.156, .05, mat(GOLD), (x, -2.0, .42), (0, pi / 2, 0), n=22) for x in (-.3, .3)]
    lathe([(0, 0), (.13, .0), (.2, .1), (.19, .2), (.1, .28), (.09, .33), (.14, .37)], brass(), (.34, -1.45, .39), n=26)
    for i, h in enumerate(('#2b8c93', '#f1e3d2', '#c8344f')): box((.34, .25, .06), mat(h), (-.36, -1.46 + i * .015, .42 + i * .062), (0, 0, .15 * i), bevel=.008)
    anchor('lamp', (0, .1, 2.1)); return (lambda: (ambient('#ffffff', .4), area((-6, -4, 9), (0, 0, 0), (5, 5), 700))), (lambda: point((0, .1, 2.12), 95, r=.22))

def pillar(x, y, z, h, m=None, r=.3):
    m = m or mat(STONE2); o = [box((r * 2.5, r * 2.5, .3), m, (x, y, z + .15), bevel=.03), box((r * 1.9, r * 1.9, h * .2), m, (x, y, z + .3 + h * .1), bevel=.04)]
    o += [lathe([(r * .8, 0), (r * .8, .05), (r * .95, .1), (r * .78, .16), (r * .74, h * .22), (r * .95, h * .25), (r * .74, h * .28), (r * .72, h * .42)], m, (x, y, z + .3 + h * .2), n=16), box((r * 1.9, r * 1.9, h * .16), m, (x, y, z + .3 + h * .7), bevel=.04), box((r * 3.4, r * 2.2, h * .1), m, (x, y, z + .3 + h * .84), bevel=.05)]; return o

def kalasha(x, y, z, s=1): return lathe([(0, 0), (.16, 0), (.1, .08), (.2, .2), (.22, .3), (.12, .42), (.07, .46), (.12, .52), (.05, .6), (.012, .86)], brass(GOLD), (x, y, z), n=16) if s == 1 else lathe([(a * s, b * s) for a, b in [(0, 0), (.16, 0), (.1, .08), (.2, .2), (.22, .3), (.12, .42), (.07, .46), (.12, .52), (.05, .6), (.012, .86)]], brass(GOLD), (x, y, z), n=14)

def steps():
    """The corner of a temple tank: ten steps down to the water, a pillared hall, red and white walls."""
    N, dh, dy = 11, .44, .86
    for i in range(N):
        z = -1.1 + i * dh; y = i * dy; w = 25 + i * .3
        for j in range(9): u = w / 9; box((u - .03, dy + .5, dh), mat([STONE, STONE2, '#a893ad', STONE][(i * 3 + j) % 4]), (-w / 2 + u * (j + .5) + R.uniform(-.02, .02), y + .25, z + R.uniform(-.012, .012)), bevel=.035)
        if i > 2:
            for j in range(13):
                if (i + j) % 2 == 0 or i > 8: anchor('diya', (-w / 2 + 1.2 + (w - 2.4) * j / 12 + R.uniform(-.2, .2), y + .02, z + dh / 2 + .02))
        for q in range(3): box((5.6, dy + .45, dh), mat(STONE), (w / 2 + 2.2 - i * .75, y - 1.2 - q * 1.6 + i * .0 - 1.2, z), bevel=.03) if i * .75 < 6 and q * 1.6 < 6 else None
    top, yb = -1.1 + (N - .5) * dh, N * dy
    box((30, 9, .5), mat(STONE), (0, yb + 4.2, top - .24), bevel=.05)
    # the hall
    for x in (-6.2, -3.72, -1.24, 1.24, 3.72, 6.2):
        for y in (yb + 1.3, yb + 4.6): pillar(x, y, top, 3.3)
    box((14.6, 5.4, .34), mat(STONE2), (0, yb + 3, top + 3.55), bevel=.05); box((15.6, 6.4, .22), mat(DARK), (0, yb + 3, top + 3.86), bevel=.09); box((14.2, 5, .3), mat(STONE2), (0, yb + 3, top + 4.1), bevel=.05)
    for i in range(15): x = -7 + i; box((.5, .3, .5), mat([KUM, CREAM][i % 2]), (x, yb + .45, top + 4.45), bevel=.06); ball(.2, mat(CREAM), (x, yb + .45, top + 4.8), sub=2)
    for i, (w, h) in enumerate(((4.6, 1.0), (3.6, .9), (2.6, .8))):
        z = top + 4.3 + sum((1.0, .9, .8)[:i]) + h / 2; box((w, w * .8, h * .72), mat([CREAM, KUM, CREAM][i]), (0, yb + 3, z), bevel=.05); box((w + .35, w * .8 + .35, h * .24), mat(STONE2), (0, yb + 3, z + h * .42), bevel=.05)
        for j in range(5): x = (j - 2) * w / 5.2; box((w / 8, .2, h * .5), mat(DARK), (x, yb + 3 - w * .4 - .02, z), bevel=.02)
    lathe([(0, 1.3), (.5, 1.2), (.95, .8), (1.08, .35), (.9, 0)], mat('#c8687a'), (0, yb + 3, top + 7.0), n=28); kalasha(0, yb + 3, top + 8.2, 1.5)
    # striped walls either side
    for s in (-1, 1):
        for i in range(9): box((.9, .6, 2.4), mat([KUM, CREAM][i % 2]), (s * (8.7 + i * .9), yb + 5.6, top + 1.2), bevel=.02)
        box((8.6, .9, .24), mat(STONE2), (s * 12.4, yb + 5.6, top + 2.5), bevel=.05)
        x = s * 9.2; lathe([(.9, 0), (.95, .1), (.5, .3), (.32, .5), (.3, 2.6), (.5, 2.8), (.72, 3.0), (.62, 3.08), (0, 3.02)], brass(), (x, yb + .7, top), n=28); anchor('flame', (x, yb + .7, top + 3.12))
    for x in (-5, -2.5, 0, 2.5, 5): ball(.16, mat('#ffd9a0', emit=26), (x, yb + 2.6, top + 2.7), sub=2)
    lamps = [(-9.2, yb + .3, top + 3.5, 420), (9.2, yb + .3, top + 3.5, 420)] + [(-10 + i * 4, (3 + (i * 3) % 7) * dy - .3, -1.1 + (3 + (i * 3) % 7) * dh + .75, 58) for i in range(6)] + [(-8 + i * 4, (5 + (i * 5) % 5) * dy - .3, -1.1 + (5 + (i * 5) % 5) * dh + .75, 58) for i in range(5)]
    return fill_night, lambda: [point(p[:3], p[3], r=.12) for p in lamps]

def tumbler():
    """Filter coffee: a brass tumbler standing in its davara, sunk in the lake like a ruin."""
    b, b2 = brass('#dc9c44'), brass('#c98433')
    lathe([(4.4, -2), (5.3, -.8), (5.75, 1.2), (5.9, 2.7), (6.6, 3.15), (6.75, 3.1), (6.7, 3.0), (6.02, 2.55), (5.6, 1.2), (5.1, -.8), (4.2, -1.8), (0, -1.8)], b2, rot=(.05, .05, 0), n=88)
    prof = [(2.75, -1.5), (2.95, 0), (3.12, 2.2), (3.18, 2.3), (3.18, 2.42), (3.13, 2.5), (3.28, 5.2), (3.36, 5.3), (3.36, 5.46), (3.3, 5.55), (3.46, 8.6), (3.62, 9.4), (4.05, 9.86), (4.2, 9.86), (4.18, 9.76), (3.74, 9.3), (3.36, 8.6), (3.3, 8.2)]
    T = [lathe(prof, b, n=88), cyl(3.42, .1, mat('#5a2a1c'), (0, 0, 8.42), n=72, bevel=.0)]
    for i in range(90): a = R.uniform(0, 6.283); r = 3.32 - abs(R.gauss(0, .55)); T.append(ball(R.uniform(.05, .2), mat(['#e3b98a', '#c98d5a', '#f0d3ab'][i % 3]), (r * cos(a), r * sin(a), 8.47), (1, 1, .5), 2))
    for i in range(24): a = 2 * pi * i / 24; T.append(ball(.13, b2, (3.27 * cos(a), 3.27 * sin(a), 6.3), sub=2)); a += pi / 24; T.append(tube([(3.24 * cos(a), 3.24 * sin(a), 5.75), (3.24 * cos(a - .06), 3.24 * sin(a - .06), 6.05), (3.27 * cos(a), 3.27 * sin(a), 6.3)], .04, b2, n=5))
    group(T, (.3, .2, .6), (.06, -.13, 0))
    def bean(x, y, z, s, r):   # an islet-sized coffee bean
        o = [ball(1, mat('#6b3524'), scale=(.72, 1, .5), sub=4)]; me = o[0].data
        for v in me.vertices:
            if v.co.z > 0: v.co.z -= .16 * math.exp(-(v.co.x + .1 * sin(v.co.y * 4)) ** 2 * 60) * (1 - v.co.y ** 2)
        group(o, (x, y, z), r, s)
    for q in ((-7.6, -1.6, .15, 1.3, (.1, .25, .5)), (-9.8, 1.6, .1, .9, (.1, -.3, 1.4)), (7.6, -3.6, .1, 1.1, (-.1, .2, 2.4)), (9.6, .6, .15, 1.5, (.2, -.1, .2)), (3.6, -7.4, .02, .7, (0, .2, 1.1)), (-4.6, -7.0, .0, .55, (.2, 0, 2.8))): bean(*q)
    anchor('steam', (.3, .3, 9.4)); return fill_night, lambda: (point((-1.4, -9.5, 2.2), 1250, r=.7), point((.2, .2, 11.6), 700, r=.8), point((8.5, -4, 1.6), 260, r=.4))

def horns():
    """A clump of brass horns grown like flowers."""
    S = [(-4.4, 1.2, 4.0, 1.05, -.55, .5), (-1.7, -.6, 6.6, 1.5, -.25, .55), (1.3, .9, 9.2, 2.0, .12, .5), (4.3, -.4, 6.0, 1.35, .5, .55), (6.6, 1.6, 7.9, 1.15, .75, .35), (-6.6, 2.4, 6.9, .95, -.8, .3), (2.9, -2.4, 3.1, .9, .3, .75)]
    for k, (x, y, h, r, side, fwd) in enumerate(S):
        d = Vector((sin(side) * .9, -cos(side) * .95, fwd * .62)).normalized(); top = Vector((x + side * 1.2, y - .6, h)); base = Vector((x * .55, y * .5 + .8, -1))
        P = [base, base.lerp(top, .3) + Vector((-side * .9, .5, 0)), top - d * 2.2 + Vector((0, .5, -1.4)), top - d * 1.1 + Vector((0, 0, -.25)), top]
        pts = []
        for i in range(25):   # Bezier through the five
            u = i / 24; Q = [p.copy() for p in P]
            while len(Q) > 1: Q = [a.lerp(b, u) for a, b in zip(Q, Q[1:])]
            pts.append(Q[0])
        d = (pts[-1] - pts[-2]).normalized(); tube(pts, lambda u: .1 + .1 * u * r, brass(), n=12)
        for u in (6, 12, 18): p, q = pts[u], (pts[u + 1] - pts[u]).normalized(); o = lathe([(.12, -.1), (.25, -.05), (.27, .0), (.25, .05), (.12, .1)], brass(GOLD), n=18); o.rotation_euler = q.to_track_quat('Z', 'Y').to_euler(); o.location = p
        n, L = 96, [(.13, 0), (.17, .35), (.26, .75), (.44, 1.1), (.75, 1.36), (1.08, 1.5), (1.16, 1.47)]
        for inner in (0, 1):
            v, f = [], []; K = len(L)
            for i in range(n):
                a = 2 * pi * i / n; lob = 1 + .13 * abs(sin(a * 4)) ** .6
                for j, (q, z) in enumerate(L): e = (j / (K - 1)) ** 2; rr = q * (1 + (lob - 1) * e * 1.6) * r - inner * .035; v.append((rr * cos(a), rr * sin(a), z * r + inner * .02 + e * .16 * r * abs(sin(a * 4)) ** .6))
            for i in range(n):
                for j in range(K - 1): a, b = i * K + j, ((i + 1) % n) * K + j; f.append((a, b, b + 1, a + 1) if not inner else (a, a + 1, b + 1, b))
            o = mesh(v, f, brass('#e0a04a') if not inner else mat(['#c8124f', '#e5245e', '#8a3aa6', '#f26a2e'][k % 4])); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); o.location = pts[-1] - d * .05
        ball(.16 * r, brass(GOLD), tuple(pts[-1] + d * .55 * r), sub=2); anchor('horn', tuple(pts[-1] + d * 1.45 * r), size=(r, r), d=[round(d.x, 3), round(d.z, 3), round(-d.y, 3)])
    for i in range(16):
        a = R.uniform(0, 6.283); q = R.uniform(1.5, 6.5); p = Vector((q * cos(a), q * .5 * sin(a) + .6, -.2)); l = R.uniform(1.4, 3.2); e = Vector((R.uniform(-1, 1), R.uniform(-.8, .4), l)); w = R.uniform(.14, .28); v, f = [], []
        for j in range(9): u = j / 8; c = p + Vector((e.x * u * u, e.y * u * u, l * (u - .28 * u * u))); s = w * sin(pi * min(1, u * .9 + .08)); v += [(c.x - s, c.y, c.z + s * .4), (c.x, c.y + .02, c.z), (c.x + s, c.y, c.z + s * .4)]
        for j in range(8): f += [(j*3, j*3+1, j*3+4, j*3+3), (j*3+1, j*3+2, j*3+5, j*3+4)]
        mesh(v, f + [q[::-1] for q in f], mat([LEAF, '#3f8a6a'][i % 2]))
    return fill_night, lambda: (point((-1, -6.5, 1.0), 720, r=.5), [point(tuple(Vector(q['p'])[i] * (1, -1, 1)[i] for i in (0, 2, 1)), 60 * q['s'][0], r=.15) for q in ANCHORS['horn']])

def arch():
    """A laurel tall enough to sail under."""
    g, g2 = brass(GOLD), brass('#d9982f')
    v = [(0, 0, 0), (.16, .02, .22), (.2, .04, .5), (.12, .03, .82), (0, 0, 1.08), (-.12, .03, .82), (-.2, .04, .5), (-.16, .02, .22), (0, -.05, .5)]; fc = [(i, (i + 1) % 8, 8) for i in range(8)]
    for s in (-1, 1):
        P = [(s * (4.3 * cos(a) + .25 * sin(a * 2)), 0, 5.6 * sin(a) + .2 - 1.2 * (1 - sin(a))) for a in [-.12 + 1.55 * i / 40 for i in range(41)]]; tube(P, lambda u: .13 - .09 * u, g2, n=9)
        for i in range(3, 40):
            p, q = Vector(P[i]), (Vector(P[min(40, i + 1)]) - Vector(P[i - 1])).normalized(); z = 1.25 - .5 * i / 40
            for k, sd in enumerate((-1, 1, 0)):
                if sd == 0 and i % 2: continue
                nrm = Vector((-q.z, 0, q.x)) * sd + Vector((0, (-.8 if sd == 0 else -.25), 0)); d = (q * .9 + nrm * .75).normalized(); m = Matrix.LocRotScale(p, d.to_track_quat('Z', 'Y'), Vector((z,) * 3)); w = [m @ Vector(x) for x in v]; mesh(w, fc + [t[::-1] for t in fc], g if (i + k) % 3 else g2)
            if i % 4 == 0: ball(.1, mat('#ff5d6c'), tuple(p + Vector((0, -.16, 0))), sub=2)
    return (lambda: (ambient('#ffffff', .4), area((-8, -8, 12), (0, 0, 3), (6, 6), 1700))), lambda: (point((0, -1.6, .8), 420, r=.4), point((-4.4, -1.4, .5), 130, r=.2), point((4.4, -1.4, .5), 130, r=.2))

def palm(x, y, z, h, lean, turn, s=1):
    P = [(x + lean * (u ** 1.8) * h * cos(turn), y + lean * (u ** 1.8) * h * sin(turn), z + h * u * (1 - .08 * abs(lean) * u)) for u in [i / 14 for i in range(15)]]; tube(P, lambda u: (.2 - .1 * u + .06 * (1 - u) ** 6) * s, mat('#7a5a62'), n=9)
    c = Vector(P[-1]); [ball(.17 * s, mat('#8a6a2a'), tuple(c + Vector((.24 * cos(a), .24 * sin(a), -.22)) * s), sub=2) for a in (0, 1.6, 3.1, 4.7)]
    for i in range(13):
        a = i * 2.4; el = .75 - (i % 5) * .33; L = R.uniform(2.5, 3.2) * s; v, f = [], []; n = 16
        dx, dy = cos(a), sin(a)
        for j in range(n + 1):
            u = j / n; q = c + Vector((dx * L * u * cos(el * .5), dy * L * u * cos(el * .5), L * (el * u - 1.05 * u * u))); w = .62 * s * sin(pi * min(1, u * .86 + .1)) * (1 if j % 2 else .5); v += [tuple(q + Vector((-dy * w, dx * w, -w * .55))), tuple(q), tuple(q + Vector((dy * w, -dx * w, -w * .55)))]
        for j in range(n): f += [(j*3, j*3+1, j*3+4, j*3+3), (j*3+1, j*3+2, j*3+5, j*3+4)]
        mesh(v, f + [t[::-1] for t in f], mat([LEAF, '#3a7a62', '#27584f'][i % 3]))

def mound(w, d, h, m, seed=1, x=0, y=0):
    o = ball(1, mat(m), sub=5); r = random.Random(seed); ph = [r.uniform(0, 6) for _ in range(6)]
    for v in o.data.vertices: c = v.co; k = 1 + .12 * sin(c.x * 4 + ph[0]) + .1 * sin(c.y * 5 + ph[1]) + .06 * sin(c.x * 11 + c.y * 9 + ph[2]); v.co = Vector((c.x * w * k + x, c.y * d * k + y, max(-1.2, (c.z - .32) * h * 1.45 * (1 + .14 * sin(c.x * 7 + ph[3]) * sin(c.y * 6 + ph[4])))))
    return o

def rock(x, y, z, s, m=DARK):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); r = random.Random(int(x * 31 + y * 17)); [setattr(v, 'co', v.co * r.uniform(.72, 1.12)) for v in bm.verts]
    o = bm_obj(bm, mat(m), (x, y, z), (r.uniform(0, 3), r.uniform(0, 3), r.uniform(0, 3)), smooth=False); o.scale = (s, s * r.uniform(.7, 1), s * r.uniform(.6, 1.1)); return o

def reeds(x, y, n, h, spread):
    for i in range(n):
        a, q = R.uniform(0, 6.283), spread * R.random() ** .6; l = h * R.uniform(.6, 1.1); b = (x + q * cos(a), y + q * .6 * sin(a), -.3); k = R.uniform(-.25, .25); tube([b, (b[0] + k * .3, b[1], l * .5), (b[0] + k, b[1] + .05, l)], lambda u: .028 * (1 - .7 * u), mat(['#4a7a62', '#6b8a58'][i % 2]), n=4)
        if i % 3 == 0: tube([(b[0] + k * .95, b[1], l * .93), (b[0] + k * 1.02, b[1], l * 1.12)], .055, mat('#7a4632'), n=7)

def islet():
    mound(5.6, 3.6, 1.6, '#4e6a5e', 3); palm(-1.2, .4, .7, 7.2, .28, 2.7); palm(.9, .9, .8, 9.0, .16, .4); palm(2.4, -.2, .5, 5.6, .38, .1, .9); palm(-3.0, 1.2, .4, 6.2, .3, 3.3, .85)
    for i in range(22): a = R.uniform(0, 6.283); rock(5.0 * cos(a), 3.1 * sin(a), .1, R.uniform(.25, .8), [DARK, '#6d587c', '#4a3a5c'][i % 3])
    for i in range(16): a = R.uniform(0, 6.283); q = R.uniform(.3, .75); ball(R.uniform(.4, .85), mat([LEAF, '#3f8a6a', '#27584f'][i % 3]), (5.0 * q * cos(a), 3.1 * q * sin(a), .8), (1, 1, .75), 2)
    reeds(-4.8, -1.8, 26, 1.7, 1.3); reeds(4.6, -1.7, 22, 1.5, 1.2); return fill_night, lambda: (point((-.5, -4.2, 1.4), 330, r=.4), point((3.8, -2.6, .9), 90, r=.2))

def rocks():
    for q in ((0, 1.5, .4, 2.5), (2.2, 1.0, .2, 1.8), (-2.3, 1.4, .1, 1.6), (1.0, -.7, 0, 1.0), (-1.1, -.6, -.1, 1.2), (3.6, -.1, 0, .8), (-3.7, .3, 0, .7), (.2, 2.4, 1.8, 1.5)): rock(*q, m=[DARK, '#6d587c', '#4a3a5c'][int(q[3] * 7) % 3])
    reeds(-1.8, -1.6, 34, 2.2, 1.5); reeds(2.6, -1.2, 30, 1.8, 1.4); [ball(R.uniform(.3, .6), mat(LEAF), (R.uniform(-2, 2), R.uniform(.6, 1.8), R.uniform(1.6, 2.4)), sub=2) for _ in range(7)]
    return fill_night, lambda: point((-.6, -3.2, 1.0), 170, r=.3)

def gopuram():
    """The tower on the far shore."""
    cols = ['#e8a2a0', CREAM, '#8fc0b8', '#f0c878', '#c98fb8', CREAM, '#e8a2a0', '#8fc0b8']; z = 3.4; mound(26, 9, 2.3, '#5a7a62', 5, 0, 4)
    for s in (-1, 1): box((4.2, 6, 3.6), mat(STONE2), (s * 3.6, 0, 1.6 + z - 3.4), bevel=.08); [box((.5, .3, 2.6), mat(STONE), (s * (2.0 + k * 1.06), -3.05, 1.8), bevel=.05) for k in range(4)]
    box((3.2, 5, 1.0), mat(STONE2), (0, 0, 2.9), bevel=.06); box((2.9, .3, 2.5), mat('#ffcf8a', emit=3), (0, 1.8, 1.2)); box((12.4, 6.8, .4), mat(DARK), (0, 0, 3.5), bevel=.12); z = 3.7
    for i in range(8):
        w, d, h = 10.8 - i * 1.02, 5.6 - i * .48, 1.75 - i * .1; box((w, d, h * .66), mat(cols[i]), (0, 0, z + h * .33), bevel=.05); box((w + .5, d + .5, h * .16), mat(cols[(i + 3) % 8]), (0, 0, z + h * .74), bevel=.06)
        n = max(3, 9 - i)
        for j in range(n):
            x = (j - (n - 1) / 2) * w / n; mid = j == (n - 1) // 2 and n % 2; box((w / n * .5, .3, h * .55), mat('#ffc778', emit=2.2) if mid else mat(cols[(i + j + 1) % 8]), (x, -d / 2 - .06, z + h * .32), bevel=.03)
            lathe([(0, .42), (.2, .34), (.27, .14), (.22, 0)], mat(cols[(i + j + 2) % 8]), (x, -d / 2 + .05, z + h * .8), n=12); ball(.07, brass(GOLD), (x, -d / 2 + .05, z + h * .8 + .46), sub=1)
        for s in (-1, 1): lathe([(0, .5), (.24, .4), (.32, .16), (.26, 0)], mat(cols[(i + 1) % 8]), (s * w / 2, -d / 2 + .1, z + h * .8), n=12)
        z += h * .84
    o = cyl(.95, 3.7, mat('#c8687a'), (0, 0, z + .5), (0, pi / 2, 0), n=36); [kalasha(-1.5 + k * .5, 0, z + 1.3, 1.1) for k in range(7)]
    for x, h, l in ((-9, 7.5, .2), (-12, 9, -.15), (9.5, 8, .22), (13, 6.5, -.2), (-15.5, 6.6, .25), (16, 8.4, .1), (7.6, 5.4, -.3)): palm(x, R.uniform(-1, 2), 1.4, h, l, R.uniform(-.5, .5))
    for i in range(24): a = R.uniform(3.3, 6.1); rock(24.5 * cos(a), 4 + 8.4 * sin(a), .1, R.uniform(.4, 1.2), [DARK, '#6d587c'][i % 2])
    for i in range(4): box((14 - i * 1.4, 1.2, .5), mat(STONE), (0, -3.6 - (3 - i) * 0.9, -.25 + i * .42), bevel=.05)
    for i in range(14): anchor('diya', (-6 + i * .92, -4.6 - (i % 2) * .9, .62 - (i % 2) * .42))
    return fill_night, lambda: (point((-4, -7, 2.2), 900, r=.6), point((4, -7, 2.2), 900, r=.6), point((0, -8.5, 11), 1100, r=1))

ALL = (boat, steps, tumbler, horns, arch, islet, rocks, gopuram)
def view(path, d=1):
    s = bpy.context.scene; bb = [o.matrix_world @ Vector(c) for o in s.objects if o.type == 'MESH' for c in o.bound_box]; hi = max(v.z for v in bb); w = max(abs(v.x) for v in bb); c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o
    t = Vector((0, 0, hi * .42)); q = max(w * 2.5, hi * 1.9) * d; o.location = t + Vector((-.35, -1, .18)) * q; o.rotation_euler = (t - o.location).to_track_quat('-Z', 'Y').to_euler(); c.lens = 45
    s.render.resolution_x, s.render.resolution_y = 640, 440; s.cycles.samples = 14; s.render.filepath = path; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    which = sys.argv[1].split(','); mode = sys.argv[2] if len(sys.argv) > 2 else 'draft'; out = os.path.join(ROOT, 'assets/lake')
    for f in ALL:
        if which != ['all'] and f.__name__ not in which: continue
        reset(); R.seed(8); fill, key = f(); bpy.context.view_layer.update()
        if len(sys.argv) > 3: fill(); key(); ambient('#8a86c0', .25); view(sys.argv[3].replace('@', f.__name__)); print(f.__name__, 'seen', flush=True)
        if mode != 'look': bake(f.__name__, out, *((1024, 16) if mode == 'draft' else (2048, 24)), fill, key)
