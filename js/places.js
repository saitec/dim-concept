// The eight places, north to south. Photos are made into places by tools/place.py; where they come from is in CREDITS.md.
// fov, near, far: the lens. aim: the spot of the photo in the middle of the screen. gate: [across, down, half width, half height, (metres)] of the way through.
// sign: where the headline stands: x, y on the screen (-1..1), w = half its width, far = how deep (times the gate's distance). behind: the building may stand in front of it.
import { ease, clamp } from './film.js';

/** 63 logos on the water, in rows, coming past you as you go */
function brands(T, p, { q, a }) {
  if (!T.art.logos || a < .01) return; const wide = T.wide(), cols = wide ? 5 : 3, rows = Math.ceil(63 / cols), gap = p.gap, foot = p.tall, run = q * (rows + 1.2) * gap;
  for (let r = rows - 1; r >= 0; r--) { const z = p.first + r * gap - run * (T.calm ? 0 : 1); if (z < p.first * .34 || z > p.first + gap * 3) continue; const n = Math.min(cols, 63 - r * cols), see = a * ease(p.first + gap * 3, p.first + gap * 1.5, z) * ease(p.first * .36, p.first * .62, z);
    const g = T.film.gl; if (z < p.first) g.disable(g.DEPTH_TEST);
    for (let c = 0; c < n; c++) { const k = r * cols + c, w = p.logo * (wide ? 1 : .66), x = (c - (n - 1) / 2) * w * 1.32 + p.mid * z, bob = Math.sin(T.clock * 1.1 + k * 1.7) * w * .012, rect = [(k % 7) / 7 + .006, Math.floor(k / 7) / 9 + .008, 1 / 7 - .012, 1 / 9 - .016], y = -foot + bob; T.film.stand(p, T.art.logos, 2, [x, y - w * .04, z], [w, -w * .55], rect, [1, 1, 1, see * .34], T.clock + k); T.film.stand(p, T.art.logos, 1, [x, y - w * .05, z], [w, w * .55], rect, [1, 1, 1, see]); } g.enable(g.DEPTH_TEST); }
}
/** a travelling cinema: one screen in the ruins, showing the real films */
function cinema(T, p, { q, a }) {
  const f = T.art.films; if (!f || a < .01) return; const v = T.wide() ? p.screen : p.screenTall, z = p.door * v.z, [x, y, , kx] = T.spotAt(p, v.x, v.y, z), w = v.w * 2 * kx, h = w * 9 / 16, b = w * .016, at = T.focus >= 0 ? T.focus : T.calm ? 0 : clamp(q * 8, 0, 7.99), k = Math.floor(at), mix = T.focus >= 0 ? 0 : ease(.82, 1, at - k), one = [0, 0, 1, 1];
  T.film.stand(p, f[k] || null, 5, [x, y - b, z + .02], [w + b * 2, h + b * 2], one, [1, 1, 0, a]); if (f[k]) T.film.stand(p, f[k], 3, [x, y, z], [w, h], [0, .125, 1, .75].map((v, i) => p.crop43 ? v : one[i]), [1, 1, 1, a]); if (mix > 0 && f[k + 1]) T.film.stand(p, f[k + 1], 3, [x, y, z - .01], [w, h], one, [1, 1, 1, a * mix]);
}
/** 150 lamps down both sides of the corridor, lit one after another as you walk */
function lamps(T, p, { q, w, r }) {
  const g = T.film.gl, lit = T.calm ? 150 : q * 160 * (r < 1 ? 0 : 1), left = 1 - ease(.5, .75, w); g.depthMask(false);
  for (let k = 149; k >= 0; k--) { const on = clamp(lit - k); if (!on) continue; const side = k % 2 ? 1 : -1, z = p.lampFrom + Math.floor(k / 2) * p.lampGap, s = p.lampSize * (1 + .3 * (1 - on)); if (z - p.eye[2] < .1) continue; T.film.stand(p, T.art.logos || null, 4, [p.mid * z + side * p.lampSide, p.lampFoot, z], [s, s * 2], [0, 0, 1, 1], [((k * 37) % 101) / 101, 0, 0, on * left], T.clock); }
  g.depthMask(true);
}
const INK = [.07, .05, .06];
export const PLACES = [
  { id: 'delhi', legs: .07, name: 'Delhi', lat: 28.61, hello: 'hi', stay: .3, fov: .75, near: 2.2, far: 900, aim: [.5, .4], aimTall: [.4915, .4], gate: [.4915, .5, .038, .13], step: .001, sign: { x: 0, y: .1, w: .9, far: 1.5, gap: 5.6 }, signTall: { x: 0, y: -.42, w: .62, far: .06, top: true, hold: true } },
  { id: 'mumbai', legs: .1, name: 'Mumbai', lat: 18.92, stay: .5, fov: .85, near: 1.6, far: 700, aim: [.5, .72], aimTall: [.475, .6], gate: [.485, .7, .065, .12], step: .002, sign: { x: -.01, y: .28, w: .84, far: .7, gap: 4.6 }, signTall: { x: .02, y: .24, w: .8, far: .6, top: true } },
  { id: 'hyderabad', name: 'Hyderabad', lat: 17.36, hello: 'te', stay: 1, fov: 1.15, near: 1.6, far: 700, aim: [.5, .2], aimTall: [.5, .4], gate: [.52, .83, .1, .085], step: .03, sign: { x: .02, y: .28, w: .42, far: 1.3, mid: true, ink: INK }, signTall: { x: .02, y: .6, w: .37, far: 1.3, mid: true, ink: INK } },
  { id: 'hampi', name: 'Hampi', lat: 15.32, stay: 2.2, fov: .8, near: 3, far: 500, aim: [.5, .55], aimTall: [.5, .55], gate: [.5, .76, .035, .07], step: .05, sign: { x: .2, y: .42, w: .5, far: .55 }, signTall: { x: 0, y: .78, w: .88, far: .5, top: true }, screen: { x: .2, y: -.86, w: .34, z: .6 }, screenTall: { x: 0, y: -.74, w: .72, z: .6 }, extra: cinema },
  { id: 'thanjavur', name: 'Thanjavur', lat: 10.78, stay: 1.2, fov: .8, near: 1.4, far: 160, aim: [.5, .5], aimTall: [.5, .5], gate: [.502, .48, .24, .48], step: .03, sign: { x: .004, y: .5, w: .9, far: .3, gap: 3.4, flip: true }, signTall: { x: 0, y: .8, w: .84, far: .3, top: true, flip: true } },
  { id: 'kerala', name: 'Alappuzha', lat: 9.5, stay: 3.4, fov: .75, near: 2, far: 120, aim: [.55, .5], aimTall: [.57, .5], gate: [.59, .62, .23, .25], step: .03, water: .66, sign: { x: 0, y: .56, w: .84, far: .5, gap: .3 }, signTall: { x: 0, y: .8, w: .9, far: .5, top: true }, setup(film, p) { const d = p.door; p.tall = d * p.lens[1] * .8; p.first = d * 1.02; p.gap = d * .3; p.logo = d * .19; p.mid = (p.gate[0] * 2 - 1) * p.lens[0] * .7; }, extra: brands },
  { id: 'rameswaram', legs: .3, name: 'Rameswaram', lat: 9.29, stay: 3, fov: .9, near: 1.6, far: 90, aim: [.5, .55], aimTall: [.52, .55], gate: [.521, .56, .096, .22], step: .02, walk: .5, mid: .042, grip: .015, sign: { x: .2, y: .42, w: .55, far: .06, hold: true }, signTall: { x: 0, y: .78, w: .9, far: .06, top: true, hold: true }, lampFrom: 2.4, lampGap: .42, lampSide: 1.2, lampFoot: -.75, lampSize: .16, extra: lamps },
  { id: 'kanyakumari', name: 'Kanyakumari', lat: 8.08, hello: 'ta', stay: 1, fov: .85, near: 1.8, far: 600, aim: [.5, .45], aimTall: [.7, .45], stand: 30, water: .37, step: .04, sign: { x: -.08, y: .5, w: .5, far: 1.1 }, signTall: { x: 0, y: .74, w: .88, far: .5, top: true } },
];
