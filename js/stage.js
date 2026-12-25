// One place, put on the stage: its sheets, back to front, sliding in as you arrive and passing you as you walk.
import { TAN, lerp, clamp, ease } from './film.js';
const NONE = [0, 0, 1, 1], out = (x) => 1 - Math.pow(1 - clamp(x), 3);

/** the numbers for this screen: a sheet may ask for something else on a tall one */
const fit = (s, tall) => tall && s.tall ? (s.fit ||= { ...s, ...s.tall }) : s;
export const names = (p) => [...(p.sheets.flatMap((s) => s.clip ? 'clip:' + s.clip : s.n || [])), ...(p.also || [])];

/** go: how far into the place you are { q: standing there, w: walking to the gate, r: arriving (1 = all in), said: the headline is up, clip: 0..1 through the footage, hole: how far the backdrop is torn open } */
export function play(T, p, go) {
  const { film, calm, ptr, clock } = T, tall = film.w / film.h < .95, low0 = tall ? p.rest || 0 : 0, asp = film.w / (film.h * (1 - low0)), { q = 0, w = 0, r = 1, hole = 0, exploded = 0 } = go, S = (p.order ||= [])[+tall] ||= p.sheets.map((s) => fit(s, tall)).sort((a, b) => b.z - a.z), big = (s, ratio) => Math.min(s.h * TAN * 2 * s.z, (s.w || 9) * 2 * asp * TAN * s.z / ratio), door0 = S.find((s) => s.gate), g = door0 && (() => { const t = film.sheet(door0.n).ratio, H = big(door0, t); return [(door0.x || 0) * asp * TAN * door0.z + (door0.gate[0] - .5) * H * t, door0.y * TAN * door0.z + door0.gate[1] * H, door0.z]; })();
  // the camera: a small step in while you stand there, then to the gate and through it
  const D = g ? g[2] : 9, start = (r - 1) * 1.6 + q * (p.step ?? .8), left = g ? (D - start) * Math.pow(.012, w) : D - start - w * 3, eye = [(g ? g[0] * ease(0, .5, w) : 0) + ptr[0] * .34 * (1 - w), (g ? g[1] * ease(0, .5, w) : 0) + ptr[1] * .16 * (1 - w), D - left];
  if (exploded) { const e = exploded, y = .82 * e, t = .2 * e, m = 15.5, far = lerp(m, tall ? 37 : 28, e), px = (tall ? 1 : 3) * e; film.look([px + Math.sin(y) * Math.cos(t) * far, Math.sin(t) * far, m - Math.cos(y) * Math.cos(t) * far], p.low || 0, y, t); } else film.look(eye, p.low || 0);
  let door = [.5, .5, 0]; if (hole) { const [x, y] = g ? film.spot(g) : [.5, .5 + (p.low || 0) / 2]; door = [clamp(x, -.2, 1.2), clamp(y, -.2, 1.2), hole]; }
  p.door = door; const box = (s) => [asp * TAN * s.z, TAN * s.z], order = S.length;
  const put = { film, T, p, asp, tall, box, go, q, w, r, clock, calm, eye };
  S.forEach((s, i) => {
    film.k = exploded ? lerp(1, (7.5 + (order - 1 - i) * 1.25) / s.z, exploded) : 1; const Z = s.hold ? s.z + eye[2] : s.z, ahead = Z - eye[2]; if (ahead < .16 && !s.fn && !exploded) return; const [bx, by] = box(s), t = s.n || s.clip ? film.sheet(s.clip ? 'clip:' + s.clip : s.n) : null, near = exploded ? 1 : clamp((ahead - .16) / .5);
    // how it comes in, and how it gets out of the way of the gate
    const come = s.back ? 1 : g && s.z >= D && !s.words ? out((r + .15) / .3) : out((r - .1 - .5 * i / order) / .4), off = s.from || [(s.x || 0) < -.3 ? -1.5 : (s.x || 0) > .3 ? 1.5 : 0, Math.abs(s.x || 0) > .3 ? 0 : (s.y || 0) > .2 ? 1.5 : -2], part = !s.back && g && s.z > D ? ease(.05, .5, w) : 0; let x = ((s.x || 0) + off[0] * (1 - come)) * bx, y = ((s.y || 0) + off[1] * (1 - come)) * by; if (part) { x += (s.x >= 0 ? 1 : -1) * part * bx * 1.4; }
    if (exploded) { const f = go.drop ? go.drop(i, order, !t || t.tex || t.bits?.size || t.lost, s) : 1; y += (1 - f) * by * 5; if (f <= 0) return; }
    if (s.fn) return s.fn(put, s, x, y);
    if (s.back) { const need = [bx * 2 * Math.max(1, (film.w / film.h) / asp) * 1.12, by * 2 * 1.12], ra = t?.ratio || 1.78, W = Math.max(need[0], need[1] * (s.clip ? ra : 1)), H = s.clip ? Math.max(need[1], W / ra) : need[1], at = [s.clip ? 0 : 0, 0, s.z], h = hole ? [...door, p.seed || 0] : undefined;
      film.draw(s.clip && !t.lost ? 1 : 2, s.clip ? t.show(go.clip ?? 0) : null, { at, size: [W, H], a: s.clip && t.lost ? [1, 1, 0, 0] : s.clip ? [s.duo ?? .5, s.rule ?? .6, 0, 0] : [s.rays || 0, 1, 0, 0], b: [...(s.sun || [.5, .4]), 0, 0], ink: s.ink, hole: h, time: calm ? 0 : clock }); if (exploded) film.draw(8, null, { at, size: [W, H], alpha: exploded }); return; }
    if (s.rain) return film.draw(4, null, { at: [eye[0], eye[1], s.z], size: [bx * 4, by * 4], ink: [[0, 0, 0], [0, 0, 0], s.rain], alpha: r * (1 - ease(.3, .6, w)), time: calm ? 3 : clock });
    if (s.wave) { const W = bx * 2 * 1.5, H = by * s.h, k = calm ? 0 : clock * s.wave + q * s.wave * 6; return film.draw(5, film.sheet('clip:sea').show((q + w + r) / 3), { at: [x + Math.sin(k) * bx * .04, y + Math.sin(k * 1.7) * by * .012, s.z], size: [W, H], pin: [.5, 0], rect: [s.cut || 0, .1, .6, .5], a: [s.duo ?? .6, .9, W / H * 1.1, s.z * 1.7 + k * .5], ink: s.ink, alpha: near }); }
    let tex = t?.tex, ratio = t?.ratio; if (s.words) { const m = T.sign(p, s, tall); tex = m.tex; ratio = m.ratio; if (go.said !== undefined) y += (1 - go.said) * by * 2.2; const lid = (1 - 2 * T.head / (film.h * (1 - low0))) * by; y += tall ? lid - s.y * by : Math.min(0, lid - s.y * by - big(s, ratio) / 2); /* never under the header. Phones: hangs right below it */ } if (!tex) return;
    const H = big(s, ratio), sway = calm || !s.sway ? 0 : Math.sin(clock * .7 + i * 2) * s.sway, W = H * ratio * (s.flip ? -1 : 1), pin = s.words && tall ? [.5, 1] : s.pin || [.5, .5];
    if (s.drive) x += s.drive(put) * bx; film.draw(0, tex, { at: [x + (s.hold ? eye[0] : 0), y, Z], size: [W, H], pin: s.flip ? [1 - pin[0], pin[1]] : pin, turn: (s.turn || 0) + sway, a: [s.haze || 0, 0, 0, s.shade ?? .42], b: [0, 0, (s.flip ? -1 : 1) * .012 / Math.max(1, ratio), .014], ink: [s.air || p.air || [0, 0, 0], [1, 1, 1], [1, 1, 1]], alpha: near });
    if (exploded) film.draw(8, null, { at: [x, y, s.z], size: [W, H], pin: s.flip ? [1 - pin[0], pin[1]] : pin, turn: s.turn || 0, alpha: exploded * near });
  }); film.k = 1;
}

/** the top brands, strung across the river like a festival. The boat takes you under row after row */
export function flags({ film, p, asp, tall, q, w, r, calm, clock, eye }, s) {
  const logos = film.sheet('assets/clients.webp').tex; if (!logos) return; const cols = tall ? 3 : 5, rows = Math.ceil(63 / cols), gap = tall ? 1.5 : 1.7, run = (calm ? 0 : q + w * .1) * (rows + .5) * gap, papers = s.papers;
  for (let row = rows - 1; row >= 0; row--) { const z = 5.6 + row * gap - run + eye[2]; const ahead = z - eye[2]; if (ahead < 2.9 || ahead > 5.6 + gap * 2.6) continue; const n = Math.min(cols, 63 - row * cols), W = TAN * asp * 5.6 * 2 * (tall ? .98 : .9), one = W / cols, tall1 = one * .66, top = TAN * ahead * ((tall ? .42 : .36) - .32 * (ahead - 5.6) + (1 - out((r - .3) / .6)) * 3), see = ease(5.6 + gap * 2.6, 5.6 + gap * 1.8, ahead), sag = one * .3, x0 = (tall ? 0 : W * .06);
    film.draw(7, null, { at: [x0, top - sag, z], size: [W * 1.5, sag * 2.25], pin: [.5, 0], ink: [[.12, .1, .1], [1, 1, 1], [1, 1, 1]], alpha: see });
    for (let c = 0; c < n; c++) { const k = row * cols + c, u = (c - (n - 1) / 2) / cols, y = top - sag + sag * 2.25 * 4 * (u / 1.5) ** 2, turn = calm ? 0 : Math.sin(clock * 1.3 + k * 1.9) * .035; film.draw(3, logos, { at: [x0 + u * W, y + .01, z], size: [one * .95, tall1], pin: [.5, .95], turn, rect: [(k % 7) / 7 + .006, Math.floor(k / 7) / 9 + .008, 1 / 7 - .012, 1 / 9 - .016], ink: [[.09, .07, .1], papers[(k * 2 + row) % papers.length], [1, 1, 1]], alpha: see }); } }
}
/** a travelling cinema in the ruins, showing the real films */
export function cinema({ film, T, tall, q, w, r, calm, box }, s, x, y) {
  y -= ease(0, .22, w) * box(s)[1] * 2.4; /* folds away before you walk on */
  const at = T.focus >= 0 ? T.focus : calm ? 0 : clamp(q * 8, 0, 7.99), k = Math.floor(at), mix = T.focus >= 0 ? 0 : ease(.8, 1, at - k), still = (n) => film.sheet(`assets/films/${T.D.FILMS[n][0]}.webp`).tex, [bx] = box(s), W = s.w * 2 * bx, H = W * 9 / 16, b = W * .022;
  film.draw(2, null, { at: [x + b * .8, y - b * 1.2, s.z], size: [W + b * 2, H + b * 2], ink: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], alpha: .32 }); film.draw(2, null, { at: [x, y, s.z], size: [W + b * 2, H + b * 2], ink: [[.97, .945, .885], [1, 1, 1], [1, 1, 1]] }); film.draw(0, still(k), { at: [x, y, s.z], size: [W, H], b: [0, 0, 0, 0] });
  if (mix > 0 && k < 7 && still(k + 1)) film.draw(0, still(k + 1), { at: [x, y + H / 2, s.z], size: [W, H * mix], pin: [.5, 1], rect: [0, 0, 1, mix] }); /* the next reel is pulled down over it */
}
/** the corridor: one picture cut into rings that stand behind each other, and 150 lamps, one for each award */
export function corridor({ film, T, tall, asp, q, w, r, calm, clock, eye }, s) {
  const pic = film.sheet('corridor').tex, lamp = film.sheet('diya'); if (!pic) return; const mid = [.5045, .632], N = 9, z0 = 2.6, near = (z) => clamp((z - eye[2] - .12) / .35), size = (z) => { const H = TAN * 2 * Math.max(1, asp / 1.333) * z * 1.16; return [H * 1.333, H]; };
  const show = calm ? 150 : clamp(q * 1.12) * 150 * (r < 1 ? 0 : 1), lamps = (from, to) => { for (let k = 149; k >= 0; k--) { const on = ease(0, 1.6, show - k); if (!on) continue; const z = 2.2 + Math.floor(k / 2) * .34; if (z < from || z >= to || z - eye[2] < .5) continue; const side = k % 2 ? 1 : -1, h = .3 * (1 + .5 * Math.sin(on * 3.14)), f = calm ? 0 : Math.floor(clock * 7 + k * 1.7) % 4; film.draw(0, lamp.tex, { at: [side * (tall ? .62 : .98) + .04, -.62 - (1 - on) * .5, z], size: [h * 1.079, h], pin: [.5, 0], rect: [f / 4, 0, .25, 1], a: [0, 0, 0, .3], b: [0, 0, .006, .02], alpha: near(z) * on }); } };
  for (let i = N - 1; i >= 0; i--) { const z = z0 * Math.pow(1.5, i), d = z - eye[2]; if (d > .12) { const hole = i === N - 1 ? 0 : 1 / Math.pow(1.5, i + 1) * 1.02, come = calm ? 1 : i > 1 ? 1 : out((r - .2 - .15 * (1 - i)) / .5), [W, H] = size(z), sc = 1 / Math.pow(1.5, i), u = [.5 * Math.min(1, sc * 2.4), .5 * Math.min(1, sc * 2.4)], x0 = Math.max(0, mid[0] - u[0]), y0 = Math.max(0, mid[1] - u[1] * 1.27), x1 = Math.min(1, mid[0] + u[0]), y1 = Math.min(1, mid[1] + u[1] * .8);
      const k = size(z0)[1] / z0; /* every ring lines up with the whole picture when you stand at the door */ const X = (v) => (v - mid[0]) * k * 1.333 * z, Y = (v) => (mid[1] - v) * k * z; film.draw(6, pic, { at: [X(x0), Y(y1) - (1 - come) * H * (i % 2 ? 1 : -1) * 1.2, z], size: [X(x1) - X(x0), Y(y0) - Y(y1)], pin: [0, 0], rect: [x0, y0, x1 - x0, y1 - y0], a: [Math.max(.0001, .5 * hole), Math.max(.0001, .42 * hole), 0, clamp(.26 + i * .035 - eye[2] * .02)], b: [mid[0], mid[1], 0, 0], ink: [[.07, .03, .16], [1, 1, 1], [1, 1, 1]], alpha: near(z) }); }
    lamps(z0 * Math.pow(1.5, i - 1), i === N - 1 ? 99 : z); }
}
