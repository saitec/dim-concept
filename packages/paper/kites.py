"""black kites, drawn feather by feather: eight wingbeats seen from three sides -> out/kites.webp (8 across, 3 down)"""
import numpy as np, os
from PIL import Image, ImageDraw
C, SS = 280, 4; N = C * SS; sheet = Image.new('RGBA', (C * 8, C * 3))
INK, MID, PALE, RIM = (30, 17, 26), (74, 47, 43), (150, 112, 84), (243, 232, 208)
unit = lambda v: v / np.linalg.norm(v)

def wing(s, a, b):
    """one wing as blades (back to front), each a root, a tip and a width. a: how high the arm is. b: how high the hand is"""
    S = np.array([.13, s * .07, .05]); up = lambda t: np.array([0, s * np.cos(t), np.sin(t)])
    W = S + up(a) * .4 + np.array([.1, 0, 0]); T = W + up(b) * .3 + np.array([-.05, 0, 0]); out = []
    for i in range(9):                                        # the row along the arm, trailing back
        u = i / 8; p = S + (W - S) * u; out.append((p, p + np.array([-.33 - .03 * np.sin(u * 3), 0, 0]) + up(a) * .035 * u, .044, 0))
    for i in range(9):                                        # the hand: long feathers that open like fingers
        u = i / 8; p = W + (T - W) * (u * .62); t = 1.32 - 1.12 * u; l = .33 + .11 * np.sin(u * 2.2); d = np.array([-np.sin(t), 0, 0]) + up(b + (u - .4) * .16) * np.cos(t); out.append((p, p + d * l, .038 - .008 * u, 1 if 1 < i < 6 else 0))
    n = np.array([-.075, 0, 0]); return out, [S + [.03, 0, 0], W + [.035, 0, 0], W + (T - W) * .75, W + (T - W) * .7 + n * .7, W + n * 1.4, S + n * 2.1]

def bird(a, b, yaw, pitch, roll):
    im = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(im); cy, sy, cp, sp, cr, sr = (f(q) for q in (yaw, pitch, roll) for f in (np.cos, np.sin))
    R = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]) @ np.array([[cy, -sy, 0], [sy, cy, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cr, -sr], [0, sr, cr]])
    P = lambda p: (R @ np.asarray(p, float)) * [1, 1, 1]; scr = lambda p: (N * (.5 + P(p)[0] * .5), N * (.52 - P(p)[2] * .5))
    def blade(p, t, w, light):
        A, B = np.array(scr(p)), np.array(scr(t)); L = np.linalg.norm(B - A)
        if L < 4: return
        v = (B - A) / L; q = np.array([-v[1], v[0]]) * w * N * .5; k = [(.0, .75), (.3, 1), (.72, .95), (.9, .62), (1, .08)]; pts = [tuple(A + v * L * u + q * h) for u, h in k] + [tuple(A + v * L * u - q * h) for u, h in k[::-1]]
        d.polygon(pts, fill=MID if not light else tuple((np.array(MID) * .55 + np.array(PALE) * .45).astype(int))); d.line(pts + pts[:1], fill=INK, width=int(SS * 1.1), joint='curve'); d.line([tuple(A), tuple(A + v * L * .9)], fill=INK, width=int(SS * .7))
        if L > N * .1: d.polygon([tuple(A + v * L * .76 + q * .8), tuple(A + v * L * .9 + q * .55), tuple(B), tuple(A + v * L * .9 - q * .55), tuple(A + v * L * .76 - q * .8)], fill=INK)
    def side(s):
        bl, arm = wing(s, a, b); [blade(*x) for x in bl]; pts = [scr(p) for p in arm]; d.polygon(pts, fill=INK); d.line(pts + pts[:1], fill=INK, width=SS * 3, joint='curve')
        S, W = np.array(arm[0]), np.array(arm[1])             # the small feathers over the arm: rows of short pale strokes
        for r in range(2):
            for i in range(7): p = S + (W - S) * ((i + .5 * r) / 7) + [-.035 - r * .045, 0, 0]; d.line([scr(p), scr(p + [-.03, 0, 0])], fill=PALE, width=int(SS * .9))
    def body():
        for i in range(8): u = i / 7 * 2 - 1; root = np.array([-.24, u * .02, 0]); blade(root, root + [-.26 - .05 * abs(u), u * .13, .0], .036, 0)   # a tail with a notch in it: that is how you know a kite
        for x, r in zip(np.linspace(-.27, .3, 60), np.interp(np.linspace(0, 1, 60), [0, .3, .62, .82, .9, 1], [.018, .06, .085, .058, .056, .03])): X, Y = scr((x, 0, 0)); r *= N * .5; d.ellipse([X - r, Y - r, X + r, Y + r], fill=INK)
        X, Y = scr((.3, 0, .0)); r = .046 * N * .5; d.ellipse([X - r, Y - r, X + r, Y + r], fill=MID); d.polygon([scr((.325, 0, .022)), scr((.385, 0, .004)), scr((.378, 0, -.03)), scr((.33, 0, -.016))], fill=(214, 160, 60)); X, Y = scr((.318, 0, .012)); d.ellipse([X - SS * 1.2, Y - SS * 1.2, X + SS * 1.2, Y + SS * 1.2], fill=RIM)
        for i in range(9): x = -.16 + i * .045; d.line([scr((x, 0, -.045 + .01 * (i % 2))), scr((x - .03, 0, -.05))], fill=PALE, width=int(SS * .8))
    near = 1 if P((0, 1, 0))[1] < P((0, -1, 0))[1] else -1; side(-near); body(); side(near); return im

VIEW = [(.35, -.75, .1), (-.45, .95, -.12), (.15, -1.2, .5)]     # from below, from above, leaning into a turn
for r, v in enumerate(VIEW):
    for c in range(8):
        t = c / 8 * 2 * np.pi; k = [1, 1, .35][r]; im = np.asarray(bird(.2 + .62 * k * np.sin(t), .08 + .8 * k * np.sin(t - .85), *v).resize((C, C), Image.LANCZOS)).astype('f4') / 255
        al = im[..., 3]; import cv2; rim = np.clip(cv2.GaussianBlur(cv2.dilate(al, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))), (0, 0), .6), 0, 1)   # cut out with a little paper left on
        A = al + rim * (1 - al); rgb = (im[..., :3] * al[..., None] + np.array(RIM) / 255 * (rim * (1 - al))[..., None]) / np.maximum(A, 1e-4)[..., None]
        sheet.paste(Image.fromarray((np.dstack([rgb, A]).clip(0, 1) * 255).round().astype('u1')), (c * C, r * C))
os.makedirs('out', exist_ok=True); sheet.save('out/kites.webp', quality=84, method=6); print(sheet.size, os.path.getsize('out/kites.webp') // 1024, 'KB')
