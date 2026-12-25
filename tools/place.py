"""One photograph in, one place you can walk through out (assets/places/<id>.webp, -b.webp, -d.webp).
   python tools/place.py <photos folder> <depth_anything_v2_vits.onnx> [id ...]     settings: tools/places.json
   needs: numpy, opencv-python-headless, pillow, onnxruntime. Depth model: Depth Anything V2 Small, Apache 2.0."""
import json, pathlib, sys
import cv2, numpy as np, onnxruntime as ort
from PIL import Image
here = pathlib.Path(__file__).parent; out = here.parent/'assets/places'; out.mkdir(exist_ok=True)
GX, GY = 384, 256                        # must match js/film.js
o = ort.SessionOptions(); o.intra_op_num_threads = 2
net = ort.InferenceSession(sys.argv[2], o); name = net.get_inputs()[0].name

def look(im):
    x = (cv2.resize(im, (518, 518), interpolation=cv2.INTER_AREA)[:, :, ::-1].astype('f4')/255 - [.485, .456, .406])/[.229, .224, .225]
    return cv2.resize(net.run(None, {name: x.transpose(2, 0, 1)[None].astype('f4')})[0][0], im.shape[1::-1], interpolation=cv2.INTER_CUBIC)
def depth(im):
    """the whole picture, then closer looks at overlapping parts of it for the fine detail. 1 = near, 0 = far"""
    H, W = im.shape[:2]; g = look(im); span = g.max() - g.min(); acc, wt = np.zeros((H, W)), np.full((H, W), 1e-6); t = int(min(H, W)*.55)
    r = np.minimum(np.arange(t) + 1, t - np.arange(t))/(t/2); k = np.outer(r, r) + 1e-3
    for y in np.linspace(0, H - t, max(2, round(H/t*1.6))).astype(int):
        for x in np.linspace(0, W - t, max(2, round(W/t*1.6))).astype(int):
            d, G = look(im[y:y+t, x:x+t]), g[y:y+t, x:x+t]; a, b = np.polyfit(d[::7, ::7].ravel(), G[::7, ::7].ravel(), 1)
            if a > 0: acc[y:y+t, x:x+t] += (G + np.clip(a*d + b - G, -.12*span, .12*span))*k; wt[y:y+t, x:x+t] += k
    m = np.where(wt > 1e-5, acc/wt, g); lo, hi = np.percentile(m, .3), np.percentile(m, 99.9); return np.clip((m - lo)/(hi - lo), 0, 1).astype('f4')
def soften(guide, m, r=6, eps=1e-3):
    """follow the picture's own edges (guided filter)"""
    I, b = cv2.cvtColor(guide, cv2.COLOR_BGR2GRAY).astype('f4')/255, lambda x: cv2.blur(x, (2*r+1, 2*r+1)); mi, mp = b(I), b(m); a = (b(I*m) - mi*mp)/(b(I*I) - mi*mi + eps); return np.clip(b(a)*I + b(mp - a*mi), 0, 1)
def fill(x, known):
    """carry what is known into what is not: small copies fill the big holes, big copies the small ones"""
    k = known.astype('f4'); k3 = k[..., None] if x.ndim == 3 else k
    if min(k.shape) < 4: return np.where(k3 > 0, x, (x*k3).sum((0, 1))/max(k.sum(), 1e-6)) if k.sum() else x
    q = (k.shape[1]//2, k.shape[0]//2); lk = cv2.resize(k, q, interpolation=cv2.INTER_AREA); lx = cv2.resize((x*k3).astype('f4'), q, interpolation=cv2.INTER_AREA)/np.maximum(lk[..., None] if x.ndim == 3 else lk, 1e-6)
    up = cv2.resize(fill(lx, lk > .01).astype('f4'), k.shape[::-1], interpolation=cv2.INTER_LINEAR); return np.where(k3 > 0, x, up)
def poly(pts, W, H): return cv2.fillPoly(np.zeros((H, W), 'u1'), [np.array([[x*W, y*H] for x, y in pts], 'i4')], 255)

def grade(im, contrast=1, warm=0, sat=1, dark=0, tint=(1, 1, 1)):
    """light touch in the darkroom: contrast around the middle, warmer lights, richer colour"""
    x = im.astype('f4')/255; x = np.clip(((x - .5)*contrast + .5 - dark)*np.array(tint[::-1], 'f4'), 0, 1); l = x.mean(2, keepdims=True); x = l + (x - l)*sat; return (np.clip(x + l*l*warm*np.array([-1, .05, .6], 'f4'), 0, 1)*255).astype('u1')
def make(p, photos):
    im = cv2.imread(str(photos/p['photo'])); h, w = im.shape[:2]; x0, y0, x1, y1 = p.get('crop', [0, 0, 1, 1]); im = im[int(y0*h):int(y1*h), int(x0*w):int(x1*w)]
    if p.get('turn'): h, w = im.shape[:2]; im = cv2.warpAffine(im, cv2.getRotationMatrix2D((w/2, h/2), p['turn'], 1), (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    W = p.get('wide', 2048); H = round(W*im.shape[0]/im.shape[1]); im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
    im = grade(im, **p.get('grade', {})); sw = 1200; sh = round(sw*H/W); sm = cv2.resize(im, (sw, sh), interpolation=cv2.INTER_AREA); d = depth(sm)
    # sky: far, high up, then let the colours decide the edge
    sky = np.zeros((sh, sw), 'f4')
    if p.get('sky', True):
        g = np.full((sh, sw), cv2.GC_PR_FGD, 'u1'); line = int(p.get('horizon', .6)*sh); g[(d < .05)] = cv2.GC_PR_BGD; g[cv2.erode((d < .02).astype('u1'), np.ones((9, 9))) > 0] = cv2.GC_BGD; g[cv2.erode((d > .12).astype('u1'), np.ones((5, 5))) > 0] = cv2.GC_FGD; g[line:] = cv2.GC_FGD
        z = [np.zeros((1, 65)) for _ in 'ab']; cv2.grabCut(sm, g, None, *z, 4, cv2.GC_INIT_WITH_MASK); s = np.isin(g, [cv2.GC_BGD, cv2.GC_PR_BGD]).astype('u1')
        n, lab, st, _ = cv2.connectedComponentsWithStats(s); keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] > sw*sh*.0004]); sky = soften(sm, keep.astype('f4')); d = np.where(keep, 0, np.maximum(d, .004)).astype('f4')
    for x0, y0, x1, y1 in p.get('wipe', []):  # wires across the sky: painted out
        X, Y = slice(int(x0*sw), int(x1*sw)), slice(int(y0*sh), int(y1*sh)); t = (sky[Y, X] < .9).astype('u1'); g = cv2.cvtColor(sm[Y, X], cv2.COLOR_BGR2GRAY); t = (t | (cv2.morphologyEx(g, cv2.MORPH_BLACKHAT, np.ones((15, 15))) > 9)) & (1 - cv2.dilate(cv2.morphologyEx(t, cv2.MORPH_OPEN, np.ones((15, 15))), np.ones((9, 9)))); t = cv2.dilate(t, np.ones((5, 5))) > 0; d[Y, X][t] = 0; sky[Y, X][t] = 1
        BX, BY = slice(int(x0*sw)*W//sw, int(x0*sw)*W//sw + t.shape[1]*W//sw), slice(int(y0*sh)*H//sh, int(y0*sh)*H//sh + t.shape[0]*H//sh); b = im[BY, BX]; T = cv2.resize(t.astype('u1'), b.shape[1::-1]) > 0; im[BY, BX] = np.where(T[..., None], np.clip(fill(b.astype('f4'), ~T) + np.random.normal(0, 1.5, b.shape), 0, 255), b).astype('u1'); sm = cv2.resize(im, (sw, sh), interpolation=cv2.INTER_AREA)
    # behind every edge: carry on with what is farther away
    r = int(sw*.03); far = cv2.erode(d, np.ones((r*2+1, r*2+1))); m = cv2.dilate(((d - far) > p.get('tear', .06)).astype('u1'), np.ones((7, 7)))
    q = (sw//2, sh//2); back = cv2.inpaint(cv2.resize(sm, q, interpolation=cv2.INTER_AREA), cv2.resize(m, q, interpolation=cv2.INTER_NEAREST)*255, 5, cv2.INPAINT_TELEA); bd = np.where(m > 0, np.minimum(d, cv2.GaussianBlur(far, (0, 0), r*.4)), d)
    water = np.zeros((sh, sw), 'f4')
    if 'water' in p: water = cv2.GaussianBlur(poly(p['water'], sw, sh).astype('f4')/255, (0, 0), 5)*(1 - sky)
    # the gate: a flat pane in the doorway, as deep as the wall it is cut in, so its edge stays sharp however close you get
    g = poly(p['hole'], W, H) if 'hole' in p else None
    if 'gate' in p:                      # [left, top, right, bottom]: the way through is whatever is far away in this box, to the pixel
        a, b, c, e = p['gate']; X = slice(int(a*sw), int(c*sw)); Y = slice(int(b*sh), int(e*sh)); box = d[Y, X]; wall = np.percentile(box[box > np.percentile(box, 60)], 50) if not p.get('door') else p['door']; f = np.zeros((sh, sw), 'f4'); f[Y, X] = box < wall*p.get('through', .62)
        n, lab, st, _ = cv2.connectedComponentsWithStats((f > 0).astype('u1')); f = (lab == 1 + np.argmax(st[1:, 4])).astype('f4'); f = cv2.morphologyEx(f, cv2.MORPH_CLOSE, np.ones((25, 25))); g = (soften(im, cv2.resize(cv2.dilate(f, np.ones((3, 3))), (W, H)), 4, 1e-4) > .5).astype('u1')*255; near = cv2.dilate(f, np.ones((61, 61))) > 0; g[cv2.resize((near & (sky > .3)).astype('u1'), (W, H)) > 0] = 255; g = cv2.morphologyEx(cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((15, 15))), cv2.MORPH_OPEN, np.ones((7, 7))); pts = np.vstack([c.reshape(-1, 2) for c in cv2.findContours(g, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0] if len(c) > 200]); g = cv2.fillConvexPoly(np.zeros_like(g), cv2.convexHull(pts), 255)  # arches bulge outwards, never in
    door = None
    if g is not None:
        gs = cv2.resize(g, (sw, sh)) > 127; ring = cv2.dilate(gs.astype('u1'), np.ones((15, 15))) > 0; door = p.get('door') or float(np.percentile(d[ring & ~gs], 60)); near = cv2.dilate(gs.astype('u1'), np.ones((81, 81))) > 0
        d = np.where(near & ~gs & (sky < .5) & (d < door), door, d); print('  gate', round(door, 4))
    # three sheets of glass: what stands in front, the wall with the gate in it, and everything behind. Each has its own soft edge and carries on under the one before it
    solid = sky < .5; tidy = lambda m, n: cv2.morphologyEx(m.astype('u1'), cv2.MORPH_OPEN, np.ones((n, n))) > 0
    with_wall = np.zeros((sh, sw), bool)  # 'join': thin things near you (lamp posts) that should move with the wall, not stand in front of it
    for x0, y0, x1, y1 in p.get('join', []): with_wall[int(y0*sh):int(y1*sh), int(x0*sw):int(x1*sw)] = True
    front = tidy(solid & ~with_wall & (d > door*p.get('front', 1.3)), 3) if door else solid; wall = solid & ~front & (d > door*.5) & ~gs if door else np.zeros_like(front)
    if door: lab = cv2.distanceTransformWithLabels((front | gs).astype('u1'), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)[1]; t = np.zeros(lab.max() + 1, bool); t[lab[~(front | gs)]] = wall[~(front | gs)]; own, wall = wall, tidy(wall | front & t[lab], 3)  # the wall goes on underneath
    def spread(x, m, blur):
        """depth inside m, smoothed, carried on outside it"""
        if not m.any(): return x
        w = cv2.GaussianBlur(m.astype('f4'), (0, 0), blur); v = np.where(w > .02, cv2.GaussianBlur(x*m, (0, 0), blur)/np.maximum(w, 1e-6), x); v = np.where(m & (np.abs(v - x) > .35*x), x, v)
        lab = cv2.distanceTransformWithLabels((~m).astype('u1'), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)[1]; t = np.zeros(lab.max() + 1, 'f4'); t[lab[m]] = v[m]; return t[lab]
    wd = spread(np.where(front, door or 0, d).astype('f4'), wall, sw*.03); 
    if door: wd = door + (wd - door)*p.get('flat', .3); wd = np.where(ring, door, wd); wd = cv2.GaussianBlur(wd.astype('f4'), (0, 0), 16); wd[cv2.dilate(gs.astype('u1'), np.ones((9, 9))) > 0] = door
    fd = spread(d, front, 1.2); 
    if door: cover = cv2.dilate((front | wall).astype('u1'), np.ones((13, 13))) > 0; back = np.clip(np.where(((cv2.dilate((wall & ~own).astype('u1'), np.ones((61, 61))) > 0) & (cv2.dilate(gs.astype('u1'), np.ones((31, 31))) < 1))[..., None], fill(sm.astype('f4'), cv2.erode(own.astype('u1'), np.ones((11, 11))) > 0), fill(sm.astype('f4'), ~cover)), 0, 255).astype('u1'); bd = np.where(cover, np.minimum(fill(d, ~cover), door*.8), d).astype('f4')
    edge = lambda m, W, H, r: cv2.GaussianBlur((soften(cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA), cv2.resize(m.astype('f4'), (W, H)), r, 1e-4)*255).astype('u1'), (0, 0), .8)
    A = edge(wall, W, H, 5); bw = (1024, round(1024*H/W)); F = edge(front, *bw, 3) if door else 255 - cv2.resize((sky*255).astype('u1'), bw)
    if door: under = wall & (cv2.dilate(front.astype('u1'), np.ones((31, 31))) > 0) & (cv2.dilate(((sky > .3) | gs | ~(wall | front)).astype('u1'), np.ones((9, 9))) < 1); A = np.where(cv2.resize(under.astype('u1'), (W, H)) > 0, 255, A)  # no gap where wall and front meet
    if door: A = np.where(cv2.dilate(g, np.ones((31, 31))) > 0, 255 - cv2.GaussianBlur(cv2.dilate(g, np.ones((3, 3))), (0, 0), 1.2), A)
    size = lambda x: cv2.resize(x.astype('f4'), (GX, GY), interpolation=cv2.INTER_NEAREST); there = lambda m: cv2.resize(cv2.dilate(m.astype('u1')*255, np.ones((25, 25))), (GX, GY), interpolation=cv2.INTER_NEAREST); sheet = np.zeros((GY*3, GX, 3), 'u1')
    for i, (x, m) in enumerate(((size(bd), cv2.resize(water, (GX, GY))*255), (size(wd), there(wall)), (size(cv2.dilate(fd, np.ones((3, 3)))), there(front)))): v = (np.clip(x, 0, 1)*65535).astype('u4'); sheet[i*GY:(i+1)*GY] = np.dstack([v >> 8, v & 255, m.astype('u4')])
    Image.fromarray(sheet).save(out/f"{p['id']}-d.webp", lossless=True, method=6)
    Image.fromarray(np.dstack([im[:, :, ::-1], A])).save(out/f"{p['id']}.webp", quality=p.get('quality', 80), method=6, exact=True, alpha_quality=80)
    Image.fromarray(np.dstack([cv2.resize(back, bw)[:, :, ::-1], F])).save(out/f"{p['id']}-b.webp", quality=68, method=6, exact=True, alpha_quality=85)
    Image.fromarray(cv2.resize(im, (1100, round(1100*H/W)), interpolation=cv2.INTER_AREA)[:, :, ::-1]).save(out/f"{p['id']}-p.webp", quality=70, method=6)  # the plain page, for browsers without WebGL
    print(p['id'], (W, H), {s or 'photo': (out/f"{p['id']}{s}.webp").stat().st_size//1024 for s in ('', '-b', '-d')}, flush=True)
    return np.hstack([sm, np.dstack([front*0+0, wall*255, front*255]).astype('u1'), cv2.applyColorMap((d*255).astype('u1'), cv2.COLORMAP_INFERNO)])
if __name__ == '__main__':
    for p in json.loads((here/'places.json').read_text()):
        if not sys.argv[3:] or p['id'] in sys.argv[3:]:
            v = make(p, pathlib.Path(sys.argv[1])); cv2.imwrite(str(pathlib.Path(sys.argv[1])/f"check-{p['id']}.jpg"), cv2.resize(v, None, fx=.5, fy=.5))
