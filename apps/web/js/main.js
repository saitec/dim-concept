// The page. Scroll = how far south you have walked. Each place holds still for a while (its words are up), then you walk through its gate and the sky tears open on the next one.
import Lenis from 'lenis';
import * as D from './data.js';
import { PLACES } from './places.js';
import { Film, clamp, ease } from './film.js';
import { play, names } from './stage.js';
import { paint, ready } from './words.js';
import { Sound } from './audio.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], body = document.body, N = PLACES.length, NIGHT = [.03, .13, .15];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches, secs = $$('main>section'), says = secs.map((e) => e.firstElementChild), sound = new Sound();
const stops = PLACES.flatMap((p, i) => p.ride ? [] : [i]); /* places with words; the rest are rides between them */

$('#svc').innerHTML = D.SERVICES.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('');
$('#films').innerHTML = D.FILMS.map(([id, t]) => `<li><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener"><b>${t}</b></a></li>`).join('');
$('#wins').innerHTML = D.WINS.map(([t, s, y]) => `<li><b>${t}</b><span>${s} ${y}</span></li>`).join('');
$('#shows').textContent = `${D.SHOWS.slice(0, -1).join(', ')} and ${D.SHOWS.at(-1)} know us too.`;
$('#names').textContent = D.CLIENTS.join(', ') + '.';
$('#hellos').innerHTML = D.HELLOS.map(([w, l, k]) => `<li><button type="button" data-say="${k}" lang="${k}" aria-label="Hear hello in ${l}">${w}</button></li>`).join('');
$('#rail').innerHTML = stops.map((i) => PLACES[i]).map((p) => `<button type="button"><b>${p.name} <small>${p.lat.toFixed(2)}° N</small></b><i></i></button>`).join('');
const rail = $$('#rail button'), films = $$('#films a');

/* where are we: place i, how long we have stood there (q, 0..1), how far along the walk to the next one (t, 0..1) */
const WALK = 1.7; let marks = [], vh = innerHeight, paper = [];
const measure = () => { vh = innerHeight; paper = says.map((e) => !e || innerWidth / innerHeight > .95 ? 0 : e.offsetHeight / vh); let y = 0; marks = PLACES.map((p, i) => { const m = [y, y + p.stay * vh]; y = m[1] + (i < N - 1 ? WALK * vh : 0); secs[i].style.height = `${y - m[0] + (i === N - 1 ? vh : 0)}px`; return m; }); };
const read = (y) => { let i = 0; while (i < N - 1 && y >= marks[i + 1][0]) i++; const [a, b] = marks[i]; return { i, q: b > a ? clamp((y - a) / (b - a)) : 1, t: i < N - 1 ? clamp((y - b) / (marks[i + 1][0] - b)) : 0 }; };
const spot = (i) => marks[i][0] + (marks[i][1] - marks[i][0]) * (i && i < N - 1 ? .3 : i ? .9 : 0) + (i ? 2 : 0), lenis = calm || touch ? null : new Lenis({ lerp: .09, wheelMultiplier: .9 });
const go = (i) => lenis ? lenis.scrollTo(spot(i), { duration: 2.6 }) : scrollTo({ top: spot(i), behavior: calm ? 'auto' : 'smooth' });
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); go(a.hash === '#top' ? 0 : secs.findIndex((s) => '#' + s.id === a.hash)); } }); rail.forEach((b, i) => b.addEventListener('click', () => go(stops[i])));
measure();

const plain = (why) => { console.warn('[film] plain page:', why); body.classList.add('plain'); body.classList.remove('loading'); secs.forEach((e, i) => { e.style.height = ''; e.style.setProperty('--photo', `url(../assets/plain/${PLACES[i].id}.webp)`); }); says.forEach((e) => { if (e) e.inert = false; }); };

async function start() {
  const cv = $('#film'), film = new Film(cv, touch), P = PLACES, ptr = [0, 0, 0, 0];
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; film.size(w, h, Math.min(devicePixelRatio, 1.75, Math.sqrt((touch ? 1.4e6 : 4.6e6) / (w * h)))); }; size(); film.clear(NIGHT);

  /* only the sheets of the places around you stay in memory */
  let here = -1; const load = (k) => Promise.all(P[k] ? names(P[k]).map((n) => film.sheet(n)).map((s) => s.ready.catch((e) => { s.lost = true; console.warn(e.message); })) : []);
  const near = (i) => { if (i === here) return; here = i; const around = [i, i + 1, i - 1].filter((k) => P[k]); film.keep(new Set(around.flatMap((k) => names(P[k])))); around.forEach(load); };
  const ok = (k) => names(P[k]).every((n) => { const s = film.sheet(n); return s.tex || s.bits?.size || s.lost; /* a file that never came does not stop the trip */ });

  /* headlines are cut once per language and stand in the place itself */
  const signs = P.map(() => ({ since: -1 })); let clock = 0, shown = -1, intro = calm ? 1 : 0, focus = -1; const came = new Map(); /* when each sheet of the first place landed */
  const T = { head: 0, film, ptr, calm, D, get clock() { return clock; }, get focus() { return focus; },
    sign(p, s) { const n = P.indexOf(p), g = signs[n], tongue = calm ? 4 : p.id === 'hyderabad' ? Math.min(4, Math.floor(T.q * 5.4)) : clamp(Math.floor((clock - g.since) / .42), 0, 4), key = `${tongue} ${s.gap} ${s.mid}`; if (g.key !== key) { const [c, r] = paint(stops.indexOf(n), tongue, s); g.tex = film.texture(c, { old: g.tex }); g.ratio = r; g.key = key; } return g; } };

  /** how far up place n's paper is, 0..1. It slides like a sheet and the picture follows its edge */
  const up = (n, i, t) => n === i ? 1 - ease(.03, .2, t) : n === i + 1 ? ease(.82, .98, t) : 0;
  function words(i, t) {
    const k = t > .5 ? i + 1 : i; says.forEach((e, n) => { if (!e) return; const a = intro < .98 ? 0 : up(n, i, t); if (e.a !== a) { e.a = a; e.style.visibility = a > .01 ? 'visible' : 'hidden'; e.inert = a < .5; e.style.setProperty('--up', `${((1 - a) * 101).toFixed(2)}%`); } });
    if (k !== shown) { shown = k; signs[k].since = clock + (intro < 1 ? 2.8 : .5); const at = stops.findLastIndex((n) => n <= k); rail.forEach((b, n) => { b.classList.toggle('done', n <= at); n === at ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }); body.dataset.place = P[k].id; if (P[k].hello) sound.greet(P[k].hello); }
  }
  const frame = (at) => { compose(at); film.press(); };
  function compose({ i, q, t }) {
    words(i, t); T.q = q; P.forEach((p, n) => { p.rest = paper[n]; p.low = paper[n] * (intro < 1 ? ease(.7, 1, intro) : up(n, i, t)); });
    if (calm) { const k = t > .5 ? i + 1 : i; P[k].low = P[k].rest; film.clear(); return play(T, P[k], { clip: k === N - 1 ? 1 : .5 }); }
    if (intro < 1) { film.clear(NIGHT); return play(T, P[0], { exploded: 1 - ease(.5, 1, intro), clip: intro * .2, said: 1, drop: (n, of, here, s) => { if (here && !came.has(s)) came.set(s, Math.max(clock, .12 * n)); return 1 - Math.pow(1 - clamp((clock - (came.get(s) ?? 1e9)) / .55), 3); } }); }
    const next = P[i + 1], on = next && ok(i + 1), walk = on ? t : Math.min(t, .12), hole = on ? Math.pow(ease(.05, .6, t), 1.25) * 1.75 : 0;
    film.clear();
    if (hole) { if (hole < .7 && P[i].door) { const [x, y] = P[i].door, m = (hole + .12) * 1.35, k = film.h / film.w; film.only([x - m * k, y - m, x + m * k, y + m]); } play(T, next, { r: ease(.12, 1, t), clip: ease(.1, 1, t) * .22, said: ease(.62, .95, t) }); film.only(); }
    if (hole < 1.74) play(T, P[i], { q, w: ease(.02, P[i].gate ? .86 : .7, walk), hole, clip: i ? .22 + q * .6 + t * .18 : .2 + q * .5 + t * .3, said: 1 - ease(.03, .3, t) });
  }

  /* the opening: every sheet drops in from the north, then the stage snaps together */
  let last = performance.now(), dead = false; addEventListener('resize', () => { if (touch && cv.clientWidth === film.w) return; size(); measure(); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { ptr[2] = e.clientX / innerWidth * 2 - 1; ptr[3] = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
  films.forEach((a, k) => { for (const n of ['pointerenter', 'focus']) a.addEventListener(n, () => { focus = k; }); for (const n of ['pointerleave', 'blur']) a.addEventListener(n, () => { focus = -1; }); });
  $$('#hellos button').forEach((b) => b.addEventListener('click', () => { sound.start(); sb.setAttribute('aria-pressed', true); sound.play(b.dataset.say, .9, 0); }));
  load(0); await Promise.all([ready(), film.sheet(names(P[0])[0]).ready.catch(() => {})]); /* the sky first; the other sheets drop in as they arrive */
  T.head = $('header').offsetHeight + 4; measure(); /* the real type is here now, so the papers have their real height */ body.classList.remove('loading'); if (scrollY > 40) intro = 1; near(0);
  window.dim = { film, P, read, get marks() { return marks; }, go, /** tests: stand at place i, q through the stay, t along the walk; o: how far into the opening */ async at(i, q = .5, t = 0, o = 1) { dim.hold = true; intro = o; near(i); await load(i); await load(i + 1); clock += 9; frame({ i, q, t }); await new Promise((r) => setTimeout(r, 400)); clock += 9; frame({ i, q, t }); } };
  const pace = []; let slowSpots = 0;
  function tick(now) {
    if (dead) return; requestAnimationFrame(tick); if (dim.hold || document.hidden) { last = now; return; } const raw = now - last, dt = Math.min(.05, raw / 1000); last = now; clock += dt; lenis?.raf(now); if (intro < 1) intro = Math.min(ok(0) && clock > 1.5 ? 1 : .5, intro + dt / (scrollY > 8 ? 1 : 2.6));
    ptr[0] += (ptr[2] - ptr[0]) * Math.min(1, dt * 3); ptr[1] += (ptr[3] - ptr[1]) * Math.min(1, dt * 3); const s = read(scrollY); near(s.t > .8 ? s.i + 1 : s.i); body.classList.toggle('moved', scrollY > 40); frame(s); sound.update(P[s.i].dusk || 0, s.i);
    // too slow for this machine? Draw fewer pixels
    if (raw < 900 && intro === 1 && slowSpots < 3 && pace.push(raw) > (raw > 50 ? 12 : 60)) { const m = pace.sort((a, b) => a - b)[pace.length >> 1]; pace.length = 0; if (m > 22 && film.scale > .8) { slowSpots++; film.size(film.w, film.h, Math.max(.8, film.scale * .78)); } }
  }
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; const again = Date.now() - (+sessionStorage.lost || 0) > 6e4; sessionStorage.lost = Date.now(); if (!again) return plain('graphics lost twice'); const give = setTimeout(() => plain('graphics lost'), 5000); cv.addEventListener('webglcontextrestored', () => { clearTimeout(give); location.reload(); }, { once: true }); });
  requestAnimationFrame(tick);
}

/* sound: on from the first touch of the page, off if you say so */
const sb = $('#sound'), hear = (on) => { on ? sound.start() : sound.stop(); sb.setAttribute('aria-pressed', on); }; let asked = false; sb.addEventListener('click', () => { asked = true; hear(!sound.on); }); addEventListener('pointerup', (e) => { if (!asked && !e.target.closest('#sound')) { asked = true; hear(true); } });
if (location.search.includes('plain')) plain('asked for'); else start().catch(plain);
