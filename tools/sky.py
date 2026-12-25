"""The two skies, as light (HDRI) and as a picture. The site uses photographs: python sky.py assets/sky gold photo.hdr   needs Blender's bpy, numpy, scipy, Pillow
The air is a physical sky from Blender (sun 4 degrees up, then on the horizon, coastal dust). The clouds are two layers seen in true perspective, lit from the sun's side.
Writes gold.hdr, dusk.hdr (512 wide: what lights the scene) and gold.webp, dusk.webp (4096 wide, 3 below to 42 degrees above the horizon: what you look at).
To use a photographed sky instead: python sky.py assets/sky gold photo.hdr   turns it so its sun stands where ours does and writes the same two files."""
import bpy, math, os, sys, tempfile
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates
SUN = {'gold': (-.80, .21, .55), 'dusk': (-.137, .055, -.989)}  # the same two directions as js/world.js
LOW, HIGH = -3., 42.; LEVEL, WARM = {'gold': .30, 'dusk': .20}, {'gold': (1.95, 1.0, .5), 'dusk': (1.25, .92, .78)}

def unit(v): v = np.array(v, float); return v / np.linalg.norm(v)
def rays(w, el):  # u = atan2(z, x), like the shader
    az = (np.arange(w) + .5) / w * 2 * np.pi - np.pi; a, e = np.meshgrid(az, np.radians(el)); return np.stack([np.cos(e) * np.cos(a), np.sin(e), np.cos(e) * np.sin(a)], -1)
def load(path): i = bpy.data.images.load(os.path.abspath(path)); w, h = i.size; return np.array(i.pixels[:], np.float32).reshape(h, w, -1)[:, :, :3]  # bottom row first
def turn(a, sun):  # roll so the brightest part of the low sky (a sun, not a street lamp) stands at our sun
    h, w = a.shape[:2]; band = gaussian_filter1d(np.minimum(a[h // 2 + h // 180:h // 2 + h // 9], 30.).sum((0, -1)), w / 60, mode='wrap'); return np.roll(a, int(round((math.atan2(sun[2], sun[0]) / (2 * np.pi) + .5) * w - band.argmax())), 1)
    h, w = a.shape[:2]; band = a[h // 2:].sum(-1); x = np.unravel_index(band.argmax(), band.shape)[1]; return np.roll(a, int(round((math.atan2(sun[2], sun[0]) / (2 * np.pi) + .5) * w - x)), 1)

def air(elev, dust):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.render.resolution_x, sc.render.resolution_y = 1024, 512; sc.view_settings.view_transform = 'Raw'; f = sc.render.filepath = tempfile.mktemp('.hdr'); sc.render.image_settings.file_format = 'HDR'
    w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; nt = w.node_tree; s = nt.nodes.new('ShaderNodeTexSky'); s.sky_type = 'MULTIPLE_SCATTERING'; s.sun_disc = False; s.sun_elevation = math.radians(elev); s.air_density = 1.; s.aerosol_density = dust; s.ozone_density = 1.6
    nt.links.new(s.outputs[0], nt.nodes['Background'].inputs[0]); c = bpy.data.cameras.new('c'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; o = bpy.data.objects.new('c', c); o.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(o); sc.camera = o; bpy.ops.render.render(write_still=True); return load(f)

rnd = np.random.default_rng(11); TILE = [np.pad(rnd.random((256, 256)), 0) for _ in range(9)]
def noise(p, k): return map_coordinates(TILE[k % 9], [p[..., 0] % 256, p[..., 1] % 256], order=1, mode='grid-wrap')
def fbm(p, n, gain=.52):
    s, a, t = 0., 1., 0.
    for k in range(n): q = p * 2.03 ** k + k * 17.3; s = s + a * noise(q, k); t += a; a *= gain
    return s / t
def smooth(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)

def clouds(sky, d, sun, name):
    y = np.maximum(d[..., 1], .0); dome = 1 / np.sqrt(y * y + .0035); flat = d[..., [0, 2]] * dome[..., None]; to = np.array([sun[0], sun[2]]) / math.hypot(sun[0], sun[2]); near = np.clip(d @ sun, -1, 1); glow = ((near + 1) / 2) ** 1.6; far = smooth(.012, .10, y)
    hot, pink, grey = (np.array(c) for c in {'gold': ((2.6, .86, .24), (.46, .20, .17), (.055, .050, .080)), 'dusk': ((2.4, .62, .15), (.30, .105, .12), (.028, .026, .050))}[name])
    for scale, lo, hi, thick, stretch in ((1.15, .555, .70, .80, 2.6), (2.3, .50, .68, .97, 1.35)):  # high streaks, then broken cloud
        p = flat * scale; along = p @ to; side = p @ np.array([-to[1], to[0]]); q = np.stack([side * 1.0, along * (1 / stretch)], -1) if stretch < 2 else np.stack([side * .45 + along * .35, along * 1.6 - side * .2], -1)
        q = q + 23.7 * stretch; q = q + (np.stack([fbm(q * .9 + 5, 4), fbm(q * .9 + 41, 4)], -1) - .5) * 1.5; n = fbm(q, 8); a = smooth(lo, hi, n); step = np.array([0, .16 / stretch]) if stretch < 2 else np.array([.05, .12]); lit = np.clip(.5 + (n - fbm(q + step, 6)) * 4.2, 0, 1); body = smooth(lo + .04, hi + .16, n)
        rim = (1 - body) * .9 + .1; warm = pink + (hot - pink) * glow[..., None]; c = grey * (.7 + .9 * glow[..., None]) + (warm - grey * .5) * (lit * .75 + .25 * rim)[..., None] * (1 - .45 * body[..., None]) + hot * ((np.clip(near, 0, 1) ** 24) * rim * 1.4)[..., None]
        a = (a * thick * far * (.45 + .55 * smooth(.0, .3, y)))[..., None]; sky = sky * (1 - a) + c * a
    return sky

def make(name, photo=None):
    sun = unit(SUN[name]); els = {'look': HIGH - (np.arange(1024) + .5) / 1024 * (HIGH - LOW), 'light': (np.arange(256) + .5) / 256 * 180 - 90}
    if photo:  # as bright as the sky it replaces, a touch warmer, and without the sun's own glare: the scene has a sun of its own
        base = turn(load(photo), sun); h = base.shape[0]; base = np.minimum(base * (LEVEL[name] / np.minimum(base[h // 2:], 8.).mean()), 9.) * np.array(WARM[name])
    else: base = turn(air(4. if name == 'gold' else .4, 3.2 if name == 'gold' else 4.), sun)
    out = {}
    for part, el in els.items():
        d = rays(4096 if part == 'look' else 512, el); h, w = base.shape[:2]; a, y = np.arctan2(d[..., 2], d[..., 0]) / (2 * np.pi) + .5, np.radians(np.maximum(el, .3 if not photo else -90))[:, None] / np.pi + .5
        c = np.stack([map_coordinates(base[..., k], [np.broadcast_to(y * h - .5, a.shape), a * w - .5], order=1, mode='grid-wrap') for k in range(3)], -1)
        if not photo:
            v = np.percentile(base[h // 2:].max(-1), 55); c = np.minimum(c / v * (.115 if name == 'gold' else .07), 3.) * np.array((.92, .96, 1.25)); up = np.maximum(d[..., 1], 0); near = np.clip((d @ sun + 1) / 2, 0, 1)[..., None]; low = np.exp(-up * (8.5 if name == 'gold' else 9.))[..., None]
            tint = np.array((1.25, .47, .16) if name == 'gold' else (1.25, .36, .11)); c = c * (1 - .78 * low) + tint * low * ((.34 if name == 'gold' else .22) + .80 * near ** 2.2); c = c + tint * np.array((1.3, 1., .7)) * (5.5 if name == 'gold' else 1.6) * (np.clip(d @ sun, 0, 1) ** 220)[..., None] + tint * (1.1 if name == 'gold' else .5) * (np.clip(d @ sun, 0, 1) ** 14)[..., None]
            c = clouds(c, d, sun, name); land = smooth(.004, -.02, d[..., 1])[..., None]; c = c * (1 - land) + np.array((.09, .06, .04) if name == 'gold' else (.03, .02, .02)) * land
        out[part] = np.maximum(c, 0).astype(np.float32)
    n = rnd.random(out['look'].shape[:2])[..., None] - .5; t = np.sqrt(out['look'] / (1 + out['look'])); Image.fromarray(np.uint8(np.clip(t * 255 + n + .5, 0, 255))).save(f'{OUT}/{name}.webp', quality=88, method=6)
    a = out['light'][::-1]; m = a.max(-1); e = np.where(m > 1e-9, np.floor(np.log2(np.maximum(m, 1e-9))) + 1, 0); s = np.uint8(np.clip(np.dstack([a * (256 / 2. ** e)[..., None], (e + 128)[..., None]]), 0, 255))
    with open(f'{OUT}/{name}.hdr', 'wb') as f:
        f.write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 256 +X 512\n')
        for row in s:
            f.write(bytes((2, 2, 2, 0)))
            for k in range(4):
                for i in range(0, 512, 128): f.write(bytes((128,)) + row[i:i + 128, k].tobytes())
    print(name, out['light'].mean((0, 1)), out['look'].max())

OUT = sys.argv[1]
if len(sys.argv) > 3: make(sys.argv[2], sys.argv[3])
else: make('gold'); make('dusk')
