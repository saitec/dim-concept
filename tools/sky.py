"""The three skies of the day, from photographs: python tools/sky.py day photo.hdr     (day, gold or dusk; numpy, scipy, Pillow)
Turns the photograph so its sun stands where ours does, then writes assets/sky/NAME.hdr (512 wide: lights the scene) and NAME.webp (3 below to 42 degrees above the horizon: what you look at)."""
import math, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates
SUN = {'day': (-.62, .62, .48), 'gold': (-.80, .21, .55), 'dusk': (-.137, .055, -.989)}  # the same three directions as js/world.js
LEVEL = {'day': .42, 'gold': .30, 'dusk': .20}; TINT = {'day': (.92, 1., 1.10), 'gold': (1.16, 1.0, 1.0), 'dusk': (1.02, .90, 1.16)}; LIFE = {'day': 1.35, 'gold': 1.75, 'dusk': 1.30}; LOW, HIGH = -3., 42.

def load(path):  # Radiance, run-length coded; bottom row first
    b = open(path, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); _, h, _, w = b[i:j].split(); h, w = int(h), int(w); p = j + 1; out = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        p += 4
        for c in range(4):
            x = 0
            while x < w:
                n = b[p]; p += 1
                if n > 128: out[y, x:x + n - 128, c] = b[p]; p += 1; x += n - 128
                else: out[y, x:x + n, c] = np.frombuffer(b, np.uint8, n, p); p += n; x += n
    return (out[..., :3] * (2. ** (out[..., 3:].astype(np.float32) - 136)))[::-1]

def make(name, photo, out='assets/sky'):
    a = load(photo); h, w = a.shape[:2]; sun = SUN[name]; band = gaussian_filter1d(np.minimum(a[h // 2 + h // 180:int(h * .92)], 60.).sum((0, -1)), w / 60, mode='wrap')
    a = np.roll(a, int(round((math.atan2(sun[2], sun[0]) / (2 * np.pi) + .5) * w - band.argmax())), 1); a = np.minimum(a * (LEVEL[name] / np.minimum(a[h // 2:], 8.).mean()), 9.) * np.array(TINT[name]); l = a @ np.array([.2126, .7152, .0722]); a = np.maximum(l[..., None] + (a - l[..., None]) * LIFE[name], 0)  # its own glare goes; the scene has a sun
    def cut(W, el): return np.stack([map_coordinates(a[..., k], np.meshgrid((el / 180 + .5) * h - .5, (np.arange(W) + .5) / W * w - .5, indexing='ij'), order=1, mode='grid-wrap') for k in range(3)], -1).astype(np.float32)
    look = cut(4096, HIGH - (np.arange(1024) + .5) / 1024 * (HIGH - LOW)); grain = np.random.default_rng(1).random(look.shape[:2])[..., None] - .5; Image.fromarray(np.uint8(np.clip(np.sqrt(look / (1 + look)) * 255 + grain + .5, 0, 255))).save(f'{out}/{name}.webp', quality=82, method=6)
    light = cut(256, (np.arange(128) + .5) / 128 * 180 - 90)[::-1]; m = light.max(-1); e = np.where(m > 1e-9, np.floor(np.log2(np.maximum(m, 1e-9))) + 1, 0); s = np.uint8(np.clip(np.dstack([light * (256 / 2. ** e)[..., None], (e + 128)[..., None]]), 0, 255))
    with open(f'{out}/{name}.hdr', 'wb') as f:
        f.write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 128 +X 256\n')
        for row in s: f.write(bytes((2, 2, 1, 0))); [f.write(bytes((128,)) + row[i:i + 128, k].tobytes()) for k in range(4) for i in (0, 128)]
    print(name, light.mean((0, 1)))
if __name__ == '__main__': make(*sys.argv[1:])
