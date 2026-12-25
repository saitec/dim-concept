// The page. Scroll = how far south you have walked. Each place holds still for a while (its words are up), then you walk to its gate and through it.
import Lenis from 'lenis';
import * as D from './data.js';
import { PLACES } from './places.js';
import { Film, lerp, clamp, ease } from './film.js';
import { paint, ready, HEADLINES } from './words.js';
import { Sound } from './audio.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], body = document.body, N = PLACES.length;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches, secs = $$('main>section'), says = secs.map((e) => e.firstElementChild), sound = new Sound();

$('#svc').innerHTML = D.SERVICES.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('');
$('#films').innerHTML = D.FILMS.map(([id, t]) => `<li><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener"><b>${t}</b></a></li>`).join('');
$('#wins').innerHTML = D.WINS.map(([t, s, y]) => `<li><b>${t}</b><span>${s} ${y}</span></li>`).join('');
$('#shows').textContent = `${D.SHOWS.slice(0, -1).join(', ')} and ${D.SHOWS.at(-1)} know us too.`;
$('#names').textContent = D.CLIENTS.join(', ') + '.';
$('#hellos').innerHTML = D.HELLOS.map(([w, l, k]) => `<li><button type="button" data-say="${k}" lang="${k}" aria-label="Hear hello in ${l}">${w}</button></li>`).join('');
$('#rail').innerHTML = PLACES.map((p) => `<button type="button"><b>${p.name} <small>${p.lat.toFixed(2)}° N</small></b><i></i></button>`).join('');
const rail = $$('#rail button'), films = $$('#films a');

/* where are we: place i, how long we have stood there (q, 0..1), how far along the walk to the next one (t, 0..1) */
const WALK = 1.7; let marks = [], vh = innerHeight;
let paper = []; const measure = () => { vh = innerHeight; paper = says.map((e) => innerWidth / innerHeight > .95 ? 0 : e.offsetHeight / vh); let y = 0; marks = PLACES.map((p, i) => { const m = [y, y + p.stay * vh]; y = m[1] + (i < N - 1 ? WALK * vh : 0); secs[i].style.height = `${y - m[0] + (i === N - 1 ? vh : 0)}px`; return m; }); };
const read = (y) => { let i = 0; while (i < N - 1 && y >= marks[i + 1][0]) i++; const [a, b] = marks[i]; return { i, q: b > a ? clamp((y - a) / (b - a)) : 1, t: i < N - 1 ? clamp((y - b) / (marks[i + 1][0] - b)) : 0 }; };
const spot = (i) => marks[i][0] + (marks[i][1] - marks[i][0]) * (i && i < N - 1 ? .3 : 0) + (i ? 2 : 0), lenis = calm || touch ? null : new Lenis({ lerp: .09, wheelMultiplier: .9 });
const go = (i) => lenis ? lenis.scrollTo(spot(i), { duration: 2.6 }) : scrollTo({ top: spot(i), behavior: calm ? 'auto' : 'smooth' });
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); go(a.hash === '#top' ? 0 : secs.findIndex((s) => '#' + s.id === a.hash)); } }); rail.forEach((b, i) => b.addEventListener('click', () => go(i)));
measure();

const plain = (why) => { console.warn('[film] plain page:', why); body.classList.add('plain'); body.classList.remove('loading'); secs.forEach((e, i) => { e.style.height = ''; e.style.setProperty('--photo', `url(../assets/places/${PLACES[i].id}-p.webp)`); }); says.forEach((e) => { e.inert = false; }); };

async function start() {
  const cv = $('#film'), film = new Film(cv, touch), P = PLACES, wide = () => innerWidth / innerHeight > .95, ptr = [0, 0, 0, 0];
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; film.size(w, h, Math.min(devicePixelRatio, 1.75, Math.sqrt((touch ? 1.4e6 : 4.6e6) / (w * h)))); }; size(); body.style.setProperty('--n', N);
  const slow = (k) => { film.clear(); film.paper(k); }; slow(0);

  /* load the first place, then the rest in walking order; only the ones near you stay in memory */
  const busy = new Map(), fetchPlace = (i) => { const p = P[i]; if (!p || p.ready || busy.has(i)) return busy.get(i); const j = film.place(p).then(() => p.setup?.(film, p)).catch((e) => { p.failed = true; console.warn(e.message); }).finally(() => busy.delete(i)); busy.set(i, j); return j; };
  const near = async (i) => { for (const k of [i, i + 1, i - 1, i + 2]) if (k >= 0 && k < N && !P[k].ready && !P[k].failed && busy.size < 2) fetchPlace(k); P.forEach((p, k) => { if (Math.abs(k - i) > 2) film.drop(p); }); };
  await Promise.all([ready(), fetchPlace(0)]); if (P[0].failed) throw new Error('no first photo');
  const art = {}; film.card('assets/clients.webp').then((t) => { art.logos = t; }); D.FILMS.forEach(([id], k) => film.card(`assets/films/${id}.webp`).then((t) => { (art.films ||= [])[k] = t; }));

  /* headlines are painted once per language and stand in the place itself, behind whatever is in front of them */
  const signs = HEADLINES.map(() => ({ since: -1 })), sign = (n, tongue, gap, mid) => { const g = signs[n], key = `${tongue} ${gap}`; if (g.key !== key) { const [c, r] = paint(n, tongue, gap, mid); g.tex = film.texture(c, { old: g.tex }); g.ratio = r; g.key = key; } return g; };
  let clock = 0, shown = -1, intro = 0, focus = -1;
  const tongue = (n, q) => n === 2 ? (calm ? 4 : [0, 1, 2, 3, 4][Math.min(4, Math.floor(q * 5.4))]) : calm ? 4 : clamp(Math.floor((clock - signs[n].since) / .42) - .01 | 0, 0, 4);

  /** how far up place n's paper is, 0..1. It slides like a sheet and the picture follows its edge */
  const up = (n, i, t) => n === i ? 1 - ease(.03, .2, t) : n === i + 1 ? ease(.82, .98, t) : 0;
  function words(i, q, t) {
    const k = t > .5 ? i + 1 : i; says.forEach((e, n) => { const a = up(n, i, t); if (e.a !== a) { e.a = a; e.style.visibility = a > .01 ? 'visible' : 'hidden'; e.inert = a < .5; e.style.setProperty('--up', `${((1 - a) * 101).toFixed(2)}%`); } });
    if (k !== shown) { shown = k; signs[k].since = clock + (intro < 1 ? 1.2 : .35); rail.forEach((b, n) => { b.classList.toggle('done', n <= k); n === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }); body.dataset.place = P[k].id; sound.greet(P[k].hello); }
  }
  /** put a place in front of the camera. q: standing there, w: 0..1 walked to the gate, r: 0..1 arriving from the last gate */
  function stage(p, q, w, r) {
    const v = wide(), g = p.gate, room = p.door || p.stand, rest = room * (p.step || .05), z0 = calm ? 0 : rest * ease(0, 1, r) * .6 + rest * .4 * q + (p.walk || 0) * q; let eye = [0, 0, z0], aim = (v ? p.aim : p.aimTall) || p.aim, zoom = v ? p.zoom || 1.05 : p.zoomTall || 1.03;
    if (g && w > 0) { const L = p.lens, end = Math.min(g[2] * 2 * L[0] / (Math.min(L[1], L[0] / (film.w / film.h)) * film.w / film.h), g[3] * 2 * L[1] / Math.min(L[1], L[0] / (film.w / film.h))) * room * zoom * .74, closer = Math.pow((room - z0) / end, w), m = p.legs || 1 /* 1: all walking. Less: part of it is zoom, so people close to you do not stretch */, left = (room - z0) / Math.pow(closer, m), k = (room - left - z0) / (room - z0), c = [(g[0] * 2 - 1) * L[0] * room, (1 - g[1] * 2) * L[1] * room];  eye = [c[0] * k, c[1] * k, room - left]; zoom *= Math.pow(closer, 1 - m); const a = ease(0, .55, w); aim = [lerp(aim[0], g[0], a), lerp(aim[1], g[1], a)]; }
    const sway = (1 - w) * room * .012 * (p.legs || 1); eye[0] += ptr[0] * sway; eye[1] += ptr[1] * sway * .6; const back = 1 / (2 * p.lens[0] * room); film.low = p.low = paper[P.indexOf(p)] * (p.up ?? 1); film.look(p, eye, [aim[0] - ptr[0] * sway * back, aim[1] + ptr[1] * sway * .6 * back * p.aspect], zoom);
  }
  /** a spot on the screen (-1..1, up is +) at some distance, as it was when you arrived */
  const spotAt = (p, x, y, z) => { const [kx, k, sx, sy] = p.k, see = 1 - (p.low || 0); return [(sx + x * kx) * z, (sy + (1 - see + y * see) * k) * z, z, kx * z, k * z]; };
  function headline(n, a, q) {
    const p = P[n], s = wide() ? p.sign : p.signTall, g = sign(n, tongue(n, q), s.gap, s.mid), z = (p.door || p.stand) * s.far, w = Math.min(s.w, s.h ? s.h * g.ratio / (film.w / film.h) : 9), [x, y, , kx] = spotAt(p, s.x + (s.left ? w : 0), s.top ? Math.min(s.y, 1 - 2 * 58 / (film.h * (1 - (p.low || 0)))) /* clear of the header */ : s.y, z), W = w * 2 * kx, foot = y - W / g.ratio * (s.top ? 1 : .5), gl = film.gl, e = s.hold ? p.eye : [0, 0, 0]; gl.depthMask(false); if (s.flip) gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE_MINUS_SRC_COLOR); /* white on dark, dark on light */
    film.stand(p, g.tex, 0, [x + e[0], foot + e[1], z + e[2]], [W, W / g.ratio], [0, 0, 1, 1], [...(s.ink || [1, 1, 1]), a]); gl.depthMask(true); if (s.flip) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  const tools = { film, art, spotAt, wide, D, get clock() { return clock; }, get focus() { return focus; }, calm };
  function shot(n, { q = 0, w = 0, r = 1, open = 0, fade = 1, a = 0 }) {
    const p = P[n], how = { open, fade, time: calm ? 0 : clock, gone: open * ease(.36, .5, w), rush: ease(.04, .4, w) * 2.6 }, say = () => { if (fade === 1 && a > .004) headline(n, a * intro, q); }, behind = (wide() ? p.sign : p.signTall).far > 1; stage(p, q, w, r);
    film.draw(p, [0], how); if (behind) say(); film.draw(p, [1, 2], how); if (!behind) say(); p.extra?.(tools, p, { q, w, r, a: a * fade });
  }

  function frame({ i, q, t }) {
    words(i, q, t); P.forEach((p, n) => { p.up = up(n, i, t); }); const under = t < .03 || i === N - 1 ? paper[i] * .97 : 0; while (i > 0 && !P[i].ready) { i--; q = 1; t = 1; } const next = P[i + 1], on = next?.ready; film.clear();
    if (calm) { shot(i, { q: 0, a: 1 }); if (t > 0 && on) { film.clear(true); shot(i + 1, { fade: ease(.3, .7, t), a: ease(.8, .95, t) }); } }
    else {
      const w = on ? ease(.02, .8, t) : Math.min(.35, ease(.02, .8, t)), open = on ? ease(.07, .24, t) : 0, gone = on ? ease(.76, .84, t) : 0, said = 1 - ease(.02, .2, t);
      if (open > 0) { if (gone === 0) { stage(P[i], q, w, 1); film.only(film.gate(P[i])); } shot(i + 1, { r: ease(.55, 1, t), a: ease(.84, .97, t) }); film.only(); film.clear(true); } if (gone < 1) { if (under) film.only([0, under, 1, 1]); shot(i, { q, w, open, fade: 1 - gone, a: said }); film.only(); }
    }
    if (intro < 1) film.paper(intro);
  }

  /* the opening */
  let last = performance.now(), dead = false, was = '', idle = 0; addEventListener('resize', () => { if (touch && cv.clientWidth === film.w) return; size(); measure(); was = ''; });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { ptr[2] = e.clientX / innerWidth * 2 - 1; ptr[3] = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
  films.forEach((a, k) => { for (const n of ['pointerenter', 'focus']) a.addEventListener(n, () => { focus = k; }); for (const n of ['pointerleave', 'blur']) a.addEventListener(n, () => { focus = -1; }); });
  $$('#hellos button').forEach((b) => b.addEventListener('click', () => { sound.start(); sb.setAttribute('aria-pressed', true); sound.play(b.dataset.say, .9, 0); }));
  measure(); /* the real type is here now, so the papers have their real height */ if (calm) intro = 1; near(0); body.classList.remove('loading');
  window.dim = { film, P, read, get marks() { return marks; }, go, /** tests: stand at place i, q through the stay, t along the walk */ async at(i, q = .5, t = 0) { dim.hold = true; intro = 1; for (const k of [i, i + 1]) while (P[k] && !P[k].ready && !P[k].failed) { await fetchPlace(k); await new Promise((r) => setTimeout(r, 20)); } clock += 9; frame({ i, q, t }); clock += 9; frame({ i, q, t }); } };
  const pace = []; let slowSpots = 0;
  function tick(now) {
    if (dead) return; requestAnimationFrame(tick); if (dim.hold || document.hidden) { last = now; return; } const raw = now - last, dt = Math.min(.05, raw / 1000); last = now; clock += dt; lenis?.raf(now); if (intro < 1) intro = Math.min(1, intro + dt / 2.2);
    ptr[0] += (ptr[2] - ptr[0]) * Math.min(1, dt * 3); ptr[1] += (ptr[3] - ptr[1]) * Math.min(1, dt * 3); const s = read(scrollY); near(s.t > .5 ? s.i + 1 : s.i); body.classList.toggle('moved', scrollY > 40); frame(s); sound.update(P[s.i].dusk || 0, s.i);
    // too slow for this machine? Draw fewer pixels
    if (raw < 200 && intro === 1 && slowSpots < 3 && pace.push(raw) > 60) { const m = pace.sort((a, b) => a - b)[30]; pace.length = 0; if (m > 22 && film.scale > .8) { slowSpots++; film.size(film.w, film.h, Math.max(.8, film.scale * .78)); } }
  }
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; const again = Date.now() - (+sessionStorage.lost || 0) > 6e4; sessionStorage.lost = Date.now(); if (!again) return plain('graphics lost twice'); const give = setTimeout(() => plain('graphics lost'), 5000); cv.addEventListener('webglcontextrestored', () => { clearTimeout(give); location.reload(); }, { once: true }); });
  requestAnimationFrame(tick);
}

/* sound: on from the first touch of the page, off if you say so */
const sb = $('#sound'), hear = (on) => { on ? sound.start() : sound.stop(); sb.setAttribute('aria-pressed', on); }; let asked = false; sb.addEventListener('click', () => { asked = true; hear(!sound.on); }); addEventListener('pointerup', (e) => { if (!asked && !e.target.closest('#sound')) { asked = true; hear(true); } });
if (location.search.includes('plain')) plain('asked for'); else start().catch(plain);
