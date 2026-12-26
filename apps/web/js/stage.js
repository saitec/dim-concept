// One place, put on the stage: its sheets, back to front, sliding in as you arrive and passing you as you walk.
import { TAN, lerp, clamp, ease } from './film.js';
const NONE = [0, 0, 1, 1], out = (x) => 1 - Math.pow(1 - clamp(x), 3);

/** the numbers for this screen: a sheet may ask for something else on a tall one */
const fit = (s, tall) => tall && s.tall ? (s.fit ||= { ...s, ...s.tall }) : s;
export const names = (p) => [...(p.sheets.flatMap((s) => s.clip ? 'clip:' + s.clip : s.near ? [s.n, s.n + '-near'] : s.n || [])), ...(p.also || [])];

/** go: how far into the place you are { q: standing there, w: walking to the gate, r: arriving (1 = all in), said: the headline is up, clip: 0..1 through the footage, hole: how far the backdrop is torn open } */
export function play(T, p, go) {
  const { film, calm, ptr, clock } = T, tall = film.w / film.h < .95, low0 = tall ? p.rest || 0 : 0, asp = film.w / (film.h * (1 - low0)), { q = 0, w = 0, r = 1, hole = 0, exploded = 0 } = go, S = (p.order ||= [])[+tall] ||= p.sheets.map((s) => fit(s, tall)).sort((a, b) => b.z - a.z), big = (s, ratio) => Math.min(s.h * TAN * 2 * s.z, (s.w || 9) * 2 * asp * TAN * s.z / ratio), door0 = S.find((s) => s.gate), g = door0 && (() => { const t = film.sheet(door0.n).ratio, H = big(door0, t); return [(door0.x || 0) * asp * TAN * door0.z + (door0.gate[0] - .5) * H * t, door0.y * TAN * door0.z + door0.gate[1] * H, door0.z]; })();
  // the camera: a small step in while you stand there, then to the gate and through it
  const D = g ? g[2] : 9, start = (r - 1) * 1.6 + q * (p.step ?? .8), left = g ? (D - start) * Math.pow(.012, w) : D - start - w * 3, eye = [(g ? g[0] * ease(0, .5, w) : 0) + ptr[0] * .34 * (1 - w), (g ? g[1] * ease(0, .5, w) : 0) + ptr[1] * .16 * (1 - w), D - left];
  if (exploded) { const e = exploded, y = .42 * e, t = .17 * e, m = 15.5, far = lerp(m, tall ? 27.5 : 22.5, e), px = (tall ? .6 : 1.7) * e; film.look([px + Math.sin(y) * Math.cos(t) * far, Math.sin(t) * far + (tall ? 1.1 * e : 0), m - Math.cos(y) * Math.cos(t) * far], p.low || 0, y, t); } else film.look(eye, p.low || 0);
  let door = [.5, .5, 0]; if (hole) { const [x, y] = g ? film.spot(g) : [.5, .5 + (p.low || 0) / 2]; door = [clamp(x, -.2, 1.2), clamp(y, -.2, 1.2), hole]; }
  p.door = door; const box = (s) => [asp * TAN * s.z, TAN * s.z], order = S.length;
  const put = { film, T, p, asp, tall, box, go, q, w, r, clock, calm, eye };
  S.forEach((s, i) => {
    film.k = exploded ? lerp(1, (7.5 + (order - 1 - i) * 1.25) / s.z, exploded) : 1; const Z = s.hold ? s.z + eye[2] : s.z, ahead = Z - eye[2]; if (ahead < .16 && !s.fn && !exploded) return; const [bx, by] = box(s), t = s.n || s.clip ? film.sheet(s.clip ? 'clip:' + s.clip : s.n) : null, near = exploded ? 1 : clamp((ahead - .16) / .5);
    // how it comes in, and how it gets out of the way of the gate
    const come = s.back ? 1 : (g && s.z >= D && !s.words) || s.wave ? out((r + .15) / .3) : out((r - .1 - .5 * i / order) / .4), off = s.from || [(s.x || 0) < -.3 ? -1.5 : (s.x || 0) > .3 ? 1.5 : 0, Math.abs(s.x || 0) > .3 ? 0 : (s.y || 0) > .2 ? 1.5 : -2], part = !s.back && g && s.z > D ? ease(.05, .5, w) : 0; let x = ((s.x || 0) + off[0] * (1 - come)) * bx, y = ((s.y || 0) + off[1] * (1 - come)) * by; if (part) { x += (s.x >= 0 ? 1 : -1) * part * bx * 1.4; }
    if (exploded) { const f = go.drop ? go.drop(i, order, !t || t.tex || t.bits?.size || t.lost, s) : 1; y += (1 - f) * by * 5; if (f <= 0) return; }
    if (exploded > .05 && s.only === 'front') return;
    if (s.fn) return s.fn(put, s, x, y);
    if (s.back) { const need = [bx * 2 * Math.max(1, (film.w / film.h) / asp) * 1.12, by * 2 * 1.12], ra = t?.ratio || 1.78, W = Math.max(need[0], need[1] * (t ? ra : 1)), H = t ? Math.max(need[1], W / ra) : need[1], at = [tall ? (s.pan || 0) * (W - need[0]) / 2 : 0, 0, s.z], h = hole ? [...door, p.seed || 0] : undefined;
      film.draw(t && !t.lost ? 1 : 2, t ? t.show(go.clip ?? 0) : null, { at, size: [W, H], a: t?.lost ? [1, 1, 0, 0] : s.n ? [s.duo ?? 0, 0, .12, 0] : s.clip ? [s.duo ?? 0, s.rule ?? .6, .12, 0] : [s.rays || 0, 1, 0, 0], b: [...(s.sun || [.5, .4]), 0, 0], ink: s.ink, hole: h, time: calm ? 0 : clock }); if (exploded) film.draw(8, null, { at, size: [W, H], alpha: exploded }); return; }
    if (s.over) { const ra = t.ratio || 1.78, H = Math.max(by * 2.2, bx * 2.2 / ra); return film.draw(9, t.show(go.clip ?? 0), { at: [x, y, s.z], size: [H * ra, H], ink: [s.ink, s.ink, s.ink], a: [s.over, s.twig || 0, tall ? s.sky || 0 : 0, 0] /* sky: no birds under this, so none sits on a roof like a fin. twig: a branch in the top left corner of the footage, left out */, alpha: near * (t.tex ? 1 : 0) }); }
    if (s.rain) return film.draw(4, null, { at: [eye[0], eye[1], s.z], size: [bx * 4, by * 4], ink: [[0, 0, 0], [0, 0, 0], s.rain], alpha: r * (1 - ease(.3, .6, w)), time: calm ? 3 : clock });
    if (s.wave) { const W = bx * 2 * 1.5, H = by * s.h, k = calm ? 0 : clock * s.wave + q * s.wave * 6; return film.draw(5, film.sheet('clip:sea').show((q + w + r) / 3), { at: [x + Math.sin(k) * bx * .04, y + Math.sin(k * 1.7) * by * .012, s.z], size: [W, H], pin: [.5, 0], rect: [s.cut || 0, .1, .6, .5], a: [s.duo ?? .6, .9, W / H * 1.1, s.z * 1.7 + k * .5], ink: s.ink, alpha: near }); }
    let tex = t?.tex, ratio = t?.ratio; if (s.words) { const m = T.sign(p, s, tall); tex = m.tex; ratio = m.ratio; if (go.said !== undefined) y += (1 - go.said) * by * 2.2; const lid = (1 - 2 * T.head / (film.h * (1 - low0))) * by; y += tall ? lid - (s.y + .035) * by : Math.min(0, lid - s.y * by - big(s, ratio) / 2); /* never under the header. Phones: hangs right below it */ } if (!tex) return;
    const H = big(s, ratio), sway = calm || !s.sway ? 0 : Math.sin(clock * .7 + i * 2) * s.sway, W = H * ratio * (s.flip ? -1 : 1), pin = s.words && tall ? [.5, 1] : s.pin || [.5, .5];
    if (s.drive) x += s.drive(put) * bx; film.draw(0, tex, { at: [x + (s.hold ? eye[0] : 0), y, Z], size: [W, H], pin: s.flip ? [1 - pin[0], pin[1]] : pin, turn: (s.turn || 0) + sway, a: [s.haze || 0, 0, 0, (s.shade ?? .42) * clamp((ahead - 2) / 4)] /* the shadow goes as you come close: it lies on what is behind */, b: [0, 0, (s.flip ? -1 : 1) * .012 / Math.max(1, ratio), .014], ink: [s.air || p.air || [0, 0, 0], [1, 1, 1], [1, 1, 1]], alpha: near });
    if (s.near && !exploded) { const c = ease(.62, .4, ahead / s.z), n = w > 0 && film.sheet(s.n + '-near').tex, [l, d, rr, u] = s.near; if (c && n) film.draw(0, n, { at: [x, y, Z], size: [W * (rr - l), H * (u - d)], pin: [(pin[0] - l) / (rr - l), (pin[1] - d) / (u - d)], alpha: near * c }); } /* walking into the gate: a plate of just the archway, cut finer, takes over */
    if (exploded) film.draw(8, null, { at: [x, y, s.z], size: [W, H], pin: s.flip ? [1 - pin[0], pin[1]] : pin, turn: s.turn || 0, alpha: exploded * near });
  }); film.k = 1;
}

const FINE = [14, 16, 19, 24, 27, 28, 33, 35, 37, 41, 49, 52, 55, 56, 57, 60], ORDER = [0, 40, ...[...Array(63).keys()].filter((k) => k && k !== 40 && !FINE.includes(k)), ...FINE]; /* logos with small print hang last, where you are slowest */
/** the top brands, strung across the river like a festival. The boat takes you under row after row */
export function flags({ film, p, asp, tall, q, w, r, calm, clock, eye }, s) {
  const logos = film.sheet('assets/clients.webp').tex; if (!logos) return; const cols = tall ? 2 : 4, rows = Math.ceil(63 / cols), gap = tall ? 1.25 : 1.7, run = (calm ? 0 : Math.max(0, q - .14) / .86 + w * .1) /* the first row waits for you: it holds the two names on the card */ * (rows + .5) * gap, papers = s.papers;
  for (let row = rows - 1; row >= 0; row--) { const z = 5.6 + row * gap - run + eye[2]; const ahead = z - eye[2]; if (ahead < 2.9 || ahead > 5.6 + gap * 2) continue; const n = Math.min(cols, 63 - row * cols), W = TAN * asp * 5.6 * 2 * (tall ? .94 : .86), one = W / cols, tall1 = one * (tall ? .56 : .54), top = TAN * ahead * ((tall ? .4 : .42) - (tall ? .36 : .34) * (ahead - 5.6) + (1 - out((r - .3) / .6)) * 3), see = 1, lift = (1 - ease(5.6 + gap * 2, 5.6 + gap * 1.7, ahead) * ease(4.7, 5.35, ahead)) * TAN * ahead * 2.8 /* let down on its string, pulled up again before it covers the headline */, sag = one * (tall ? .16 : .3), x0 = 0;
    film.draw(7, null, { at: [x0, top - sag + lift, z], size: [W * 1.5, sag * 2.25], pin: [.5, 0], ink: [[.12, .1, .1], [1, 1, 1], [1, 1, 1]], alpha: see });
    for (let c = 0; c < n; c++) { const k = row * cols + c, u = (c - (n - 1) / 2) / cols, y = lift + top - sag + sag * 2.25 * 4 * (u / 1.5) ** 2, turn = calm ? 0 : Math.sin(clock * 1.3 + k * 1.9) * .035; film.draw(3, logos, { at: [x0 + u * W, y + .01, z], size: [one * .95, tall1], pin: [.5, .95], turn, rect: [(ORDER[k] % 7) / 7 + .006, Math.floor(ORDER[k] / 7) / 9 + .008, 1 / 7 - .012, 1 / 9 - .016], ink: [[.09, .07, .1], papers[(k * 2 + row) % papers.length], [1, 1, 1]], alpha: see }); } }
}
/** a travelling cinema in the ruins, showing the real films */
export function cinema({ film, T, tall, q, w, r, calm, box }, s, x, y) {
  y -= ease(0, .22, w) * box(s)[1] * 2.4; /* folds away before you walk on */
  const at = T.focus >= 0 ? T.focus : calm ? 0 : clamp(q * 8, 0, 7.99), k = Math.floor(at), mix = T.focus >= 0 ? 0 : ease(.8, 1, at - k), still = (n) => film.sheet(`assets/films/${T.D.FILMS[n][0]}.webp`).tex, [bx] = box(s), W = s.w * 2 * bx, H = W * 9 / 16, b = W * .022, tilt = tall ? -.018 : -.03;
  if (!still(k)) return; /* no picture yet: no frame either */
  film.draw(2, null, { at: [x + b * .8, y - b * 1.2, s.z], size: [W + b * 2, H + b * 2], ink: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], alpha: .32, turn: tilt }); film.draw(2, null, { at: [x, y, s.z], size: [W + b * 2, H + b * 2], ink: [[.97, .945, .885], [1, 1, 1], [1, 1, 1]], turn: tilt }); const reel = { turn: tilt, a: [.72, .9, 0, 0], b: [0, 0, 1, 0], ink: [[.2, .07, .12], [.82, .47, .24], [1, .93, .74]] }; if (still(k)) film.draw(1, still(k), { at: [x, y, s.z], size: [W, H], ...reel });
  if (mix > 0 && k < 7 && still(k + 1)) film.draw(1, still(k + 1), { ...reel, at: [x - Math.sin(tilt) * H / 2, y + Math.cos(tilt) * H / 2, s.z], size: [W, H * mix], pin: [.5, 1], rect: [0, 0, 1, mix] }); /* the next reel is pulled down over it */
}
/** the corridor: paper pillars down both sides, and 150 lamps, one for each award */
export function corridor({ film, tall, asp, q, r, calm, clock, eye }) {
  const pic = film.sheet('ceiling').tex, lamp = film.sheet('diya'), post = film.sheet('pillar'); if (!pic) return; const S = 1.62, far = eye[2] + 20, lit = calm ? 1 : clamp(q * 1.6 + .25) * (r < 1 ? r : 1), near = (z) => clamp((z - eye[2] - .12) / .35), show = calm ? 150 : clamp(q * 1.12) * 150 * (r < 1 ? 0 : 1), ink = [[.1, .035, .17], [.5, .13, .16], [1, .62, .24]], side0 = tall ? .82 : 1.24, bench = tall ? .56 : .92;
  film.draw(6, pic, { at: [eye[0], eye[1], eye[2] + 1], size: [TAN * 2 * asp * 1.9, TAN * 2 * 2.6], a: [lit, side0 + .8, 0, 0], b: [eye[0] / S, eye[1] / S + .05, eye[2] / S, 0], ink, alpha: clamp(r * 1.6), time: calm ? 0 : clock });
  const lamps = (from, to) => { for (let k = 149; k >= 0; k--) { const z = 2.2 + Math.floor(k / 2) * .34; if (z >= to || z < from || z - eye[2] < .5) continue; const on = ease(0, 1.6, show - k); if (!on) continue; const side = k % 2 ? 1 : -1, h = .3 * (1 + .5 * Math.sin(on * 3.14)), f = calm ? 0 : Math.floor(clock * 7 + k * 1.7) % 4; film.draw(0, lamp.tex, { at: [side * bench + .04, -.9 - (1 - on) * .5, z], size: [h * 1.079, h], pin: [.5, 0], rect: [f / 4, 0, .25, 1], a: [0, 0, 0, .3], b: [0, 0, .006, .02], alpha: near(z) * on }); } };
  let back = 1e9; for (let k = Math.floor((far - 3) / 2.1); k >= 0; k--) { const z = 3 + k * 2.1; lamps(z, back); back = z; if (z - eye[2] < .3 || !post.tex) continue; const h = 3.5, w = h * post.ratio, haze = Math.min(.97, 1 - Math.exp(-Math.max(0, z - eye[2] - 2.4) * .3) * (.62 + .38 * lit)); for (const s of [-1, 1]) film.draw(0, post.tex, { at: [s * side0, -1.02, z], size: [w * s, h], pin: [0, 0], a: [clamp(haze), 0, 0, .4], ink, alpha: clamp((z - eye[2] - .3) / .5) * clamp(r * 1.6) }); }
  lamps(0, back);
}
