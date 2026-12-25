// The page: turns the scroll into "how far south", shows the right words, and drives the world.
import Lenis from 'lenis';
import * as D from './data.js';
import { World } from './world.js';
import { Sound } from './audio.js';
import { TIERS } from './render.js';
import { start as learn, arrive, room } from './tongues.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, lite = matchMedia('(pointer:coarse)').matches || innerWidth < 760, body = document.body, secs = $$('section[data-at]'), sound = new Sound();

$('#svc').innerHTML = D.SERVICES.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('');
$('#films').innerHTML = D.FILMS.map(([id, t]) => `<li><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${t}</a></li>`).join('');
$('#wins').innerHTML = D.WINS.map(([t, s, y]) => `<li><button type="button"><img src="assets/laurel.svg" alt="" width="200" height="124"><span class="t"><i>${s} ${y}</i><b>${t}</b></span></button></li>`).join('');
$('#shows').textContent = `${D.SHOWS.slice(0, -1).join(', ')} and ${D.SHOWS.at(-1)} know us too.`;
$('#names').textContent = D.CLIENTS.join(', ') + '.'; 

/* where are we: a float stop, 0 (Delhi) to 7 (Kanyakumari) */
let marks = secs.map((_, i) => i); const measure = () => { marks = secs.map((e, i) => i === 7 ? document.documentElement.scrollHeight - innerHeight : e.offsetTop + (i ? (e.offsetHeight - innerHeight) * .5 : 0)); }, stops = () => marks;
const read = () => { const y = scrollY, A = stops(); let i = 0; while (i < 6 && y >= A[i + 1]) i++; return i + clamp((y - A[i]) / (A[i + 1] - A[i])); };
const lenis = calm || lite ? null : new Lenis({ lerp: .1, wheelMultiplier: .9 }); measure();
const go = (i) => { const y = stops()[i]; lenis ? lenis.scrollTo(y, { duration: 2.2 }) : scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }); };
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const t = a.hash === '#top' ? 0 : +$(a.hash).dataset.at; go(t); });
learn(); let here = -1, s = read(), shown = -1, world = null, look = false, lastN = 0, clack = 0, was6 = false;
function words(k) { if (k === shown) return; shown = k; secs.forEach((e, i) => { e.classList.toggle('on', i === k); e.firstElementChild.inert = i !== k && !body.classList.contains('plain'); }); arrive(secs[k], calm); }
const text = (q, v) => { const e = $(q); if (e.was !== v) e.textContent = e.was = v; };
function hud(s, B) { const i = Math.min(6, Math.floor(s)), k = clamp((s - i - .22) / .62), a = D.PLACES[i], b = D.PLACES[i + 1]; text('#lat', `${(a[1] + (b[1] - a[1]) * k).toFixed(2)}° N`); const c = k > .5 ? i + 1 : i; if (c !== here) { text('#place', D.PLACES[c][0]); if (sound.on) sound.greet(c); here = c; pots(c); }
  if (!world) return; const up = c === 6, n = up ? world.crowned() : world.landed(B); text('#count', n.toLocaleString('en-IN')); text('#kind', up ? 'awards up' : 'stones up'); if (up !== was6) { was6 = up; lastN = n; } clack += Math.abs(n - lastN); lastN = n; if (clack > (up ? 9 : 90)) { clack = 0; sound.play(up ? 'bell' : 'stone', up ? .12 : .3, .1); } }

/* the rail: eight little pots down the side, one a stop. They fill with gold as you pass */
$('#rail').innerHTML = D.PLACES.map(([n]) => `<button type="button" aria-label="${n}"><b>${n}</b><svg viewBox="0 0 16 22" aria-hidden="true"><path d="M8 0l1.6 4.6-1 1.6c3.6.5 5.9 2.8 5.9 6 0 2.6-1.6 4.6-3.9 5.5L12 20v2H4v-2l1.4-2.300C3.1 16.8 1.5 14.8 1.5 12.2c0-3.2 2.3-5.500 5.900-6l-1-1.600z"/></svg></button>`).join('');
const rail = $$('#rail button'); rail.forEach((b, i) => b.addEventListener('click', () => { sound.play('stone', .4, .1); go(i); }));
const pots = (k) => rail.forEach((b, i) => { b.classList.toggle('done', i <= k); if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });

/* sound: on from the first touch of the page, off if you say so */
const sb = $('#sound'), hear = (on) => { on ? sound.start() : sound.stop(); sb.setAttribute('aria-pressed', on); }; let asked = false; sb.addEventListener('click', (e) => { e.stopPropagation(); asked = true; hear(!sound.on); }); addEventListener('pointerup', (e) => { if (!asked && !e.target.closest('#sound')) { asked = true; hear(true); } });
/* just look: walk round the temple. Pause, and the same view develops into a photograph (Film.expose) */
let still = false, stale = true, burst = 1, t = 0; const pb = $('#play'), shots = $('#shots'), kn = $('#knobs'), vb = $$('#booth [role=group] button');
const booth = () => { stale = true; if (lite && world && world.f.t.pocket === still) world.f.tier(still ? 'low' : 'pocket'); /* a phone borrows the big darkroom for as long as the photograph takes */ body.classList.toggle('still', still); shots.textContent = ''; }; pb.addEventListener('click', () => { still = !still; booth(); });
vb.forEach((b, i) => b.addEventListener('click', () => { world.eye = { ...world.views[i] }; stale = true; vb.forEach((x) => x === b ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')); }));
$('#dials').addEventListener('click', (e) => { kn.hidden = !kn.hidden; e.currentTarget.setAttribute('aria-expanded', !kn.hidden); }); $$('input', kn).forEach((x) => x.addEventListener('input', () => { world.knob[x.dataset.k] = +x.value; stale = true; }));
{ const touch = new Map(), cv = $('#world'); let gap = 0; cv.addEventListener('pointerdown', (e) => { if (look) { touch.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); gap = 0; } }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, (e) => { touch.delete(e.pointerId); gap = 0; });
  cv.addEventListener('pointermove', (e) => { const p = touch.get(e.pointerId); if (!look || !p) return; if (touch.size === 1) world.orbit((e.clientX - p[0]) * .006, (e.clientY - p[1]) * .004); touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 2) { const [a, b] = [...touch.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) world.orbit(0, 0, gap / g); gap = g; } stale = true; }); cv.addEventListener('wheel', (e) => { if (look) { e.preventDefault(); world.orbit(0, 0, Math.exp(e.deltaY * .0012)); stale = true; } }, { passive: false }); }
const lb = $('#look'), gaze = (on) => { look = on; still = false; if (on && world) { world.eye = { ...world.views[0] }; world.eye1 = null; } booth(); body.classList.toggle('looking', on); lb.classList.toggle('back', on); lb.setAttribute('aria-pressed', on); on ? lenis?.stop() : lenis?.start(); }; lb.addEventListener('click', () => gaze(!look)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && look) gaze(false); });
const plain = (why) => { console.warn('[world] plain page:', why); body.classList.add('plain'); body.classList.remove('loading'); $('#loader').classList.add('off'); secs.forEach((e) => { e.firstElementChild.inert = false; }); };

function wire() {
  addEventListener('pointermove', (e) => { world.ptr.x = e.clientX / innerWidth * 2 - 1; world.ptr.y = 1 - e.clientY / innerHeight * 2; world.ptr.seen = e.pointerType === 'mouse'; world.ptr.on = world.ptr.seen && !e.target.closest?.('.say>*,header,#booth,#rail'); }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { world.ptr.on = world.ptr.seen = false; });
  /* tap a stone: it answers. Dolls and pots ring, walls knock, a hello board says hello */
  let from = [0, 0]; addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; }); addEventListener('click', (e) => { if (still || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8 || e.target.closest('a,button,label,input,header,#booth,#rail,.say>*')) return; Object.assign(world.ptr, { x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }); const on = world.ptr.on; world.ptr.on = true; world.touch(0, t, { look }); world.ptr.on = on; const q = world.tap(t); if (!q) return; q[4] === 'plaque' ? sound.play('chisel', .5) : /pot|kuta|kudu/.test(q[4]) ? sound.play('bell', .28, .12) : q[4] === 'hello' ? sound.play(['ta', 'te', 'kn', 'ml'][q[5]], .8, 0) : sound.play('stone', .45, .12); });
  world.over = (k) => { body.style.cursor = k ? 'pointer' : ''; };
  $$('#svc li').forEach((li, k) => li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') world.ring(k, t); }));
  $$('#films a').forEach((a, k) => { const on = () => { world.focus = k; }, off = () => { world.focus = -1; }; a.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && on()); a.addEventListener('pointerleave', off); a.addEventListener('focus', on); a.addEventListener('blur', off); });
  /* the row of laurels: whichever stands in the middle lifts its pot */
  const row = $('#wins'); let due = 0; row.addEventListener('scroll', () => { if (due) return; due = setTimeout(() => { due = 0; const m = row.scrollLeft + row.clientWidth / 2; let k = 0, best = 1e9; [...row.children].forEach((e, i) => { const d = Math.abs(e.offsetLeft - row.offsetLeft + e.offsetWidth / 2 - m); if (d < best) { best = d; k = i; } }); world.hot = row.scrollWidth > row.clientWidth + 8 ? k : -1; }, 90); }, { passive: true });
  $$('#wins button').forEach((b, k) => { const on = () => { world.hot = k; }, off = () => { if (world.hot === k) world.hot = -1; }; b.addEventListener('pointerenter', on); b.addEventListener('pointerleave', off); b.addEventListener('focus', on); b.addEventListener('blur', off); b.addEventListener('click', () => { on(); sound.press(); }); });
}
async function start() {
  const bar = (k) => { $('#loader b').style.transform = `scaleX(${k})`; return new Promise((r) => setTimeout(r)); };
  try { world = new World($('#world'), D, { lite, calm }); world.says = secs.map((e) => e.firstElementChild); world.f.r.debug.onShaderError = (gl, p, a, b) => { const log = [a, b].map((x) => gl.getShaderInfoLog(x)).join('\n'); console.error(log); throw new Error('shader'); }; await world.load(bar); } catch (e) { return plain(e); }
  const cv = $('#world'), fit = () => { room(); world.size(cv.clientWidth, cv.clientHeight); measure(); }; let wide = innerWidth; fit(); await world.warm(); addEventListener('resize', () => { if (lite && innerWidth === wide) return; /* a phone's address bar comes and goes: that is not a new window */ wide = innerWidth; fit(); }); wire(); world.intro = calm || s > .3 ? 1 : 0; world.jump = true;
  let last = performance.now(); $$('input', kn).forEach((x) => { x.value = world.knob[x.dataset.k]; }); const f = world.f, ask = new URLSearchParams(location.search), set = (name) => { f.tier(name); f.scale = Math.min(devicePixelRatio || 1, f.t.px); f.size(...f.css); };
  // the words are cut in stone where there is power to spare. Elsewhere the page wears a photograph of the same stone, and the letters stay sharp
  const stone = (on) => { if (!on) world.slabs?.quit(); body.classList.toggle('carved', on); };
  const draw = (dt) => { t += dt; world.intro = Math.min(1, world.intro + dt / 2.6); world.frame(dt, t, { s, look, shown, play: !still }); };
  world.frame(.016, 0, { s });
  // how strong is this machine? Draw a few frames and time them, then pick a quality
  if (TIERS[ask.get('tier')]) set(ask.get('tier')); else { const one = new Uint8Array(4), sync = () => f.r.getContext().readPixels(0, 0, 1, 1, 6408, 5121, one), time = () => { world.frame(.016, 0, { s }); sync(); const t0 = performance.now(); let k = 0; while (k < 5 && performance.now() - t0 < 400) { world.frame(.016, 0, { s }); sync(); k++; } return (performance.now() - t0) / k; }; set(lite ? 'pocket' : 'high'); const ms = time(); if (lite) { if (ms > 11) { f.scale = Math.max(.8, f.scale * Math.sqrt(11 / ms)); f.size(...f.css); } } else set(ms < 7 ? 'ultra' : ms < 15 ? 'high' : ms < 30 ? 'medium' : 'low'); }
  world.jump = true; if (ask.has('debug')) import('./debug.js').then((m) => m.panel(world, set)); stone(!!world.slabs && !/low|medium|pocket/.test(f.tierName)); body.classList.remove('loading'); $('#loader').classList.add('off'); words(Math.round(s));
  document.fonts.ready.then(() => { room(); measure(); world.slabs?.clear(); });
  // tests take the wheel with dim.at(stop): settle, let the anti-aliasing converge, stop the clock
  window.dim = { arrive: () => arrive(secs[shown], false), world, D, get last() { return s; }, stops, go, async at(v, settle = 6) { dim.hold = true; s = v; lenis?.stop(); document.documentElement.classList.remove('lenis', 'lenis-stopped'); const A = stops(), i = Math.min(6, Math.floor(v)); scrollTo(0, A[i] + (A[i + 1] - A[i]) * (v - i)); body.classList.toggle('moved', v > .1); words(Math.round(v)); world.intro = 1; world.jump = true; for (let i = 0; i < 24; i++) { const f = world.f.frame; if (i < 23 - settle) world.f.frame = () => {}; world.frame(i < 14 ? .4 : 1 / 60, 3, { s, look, shown }); world.f.frame = f; if (i > 22 - settle) await new Promise((r) => setTimeout(r)); } hud(s, world.v[0]); } };
  let dead = false; const pace = { t: [], was: 0, from: 1, done: false };
  function tick(now) {
    if (dead) return; requestAnimationFrame(tick); if (dim.hold || document.hidden) { last = now; return; } const raw = now - last; f.ms = f.ms ? f.ms * .95 + raw * .05 : raw; const dt = Math.max(0, Math.min(.05, raw / 1000)); last = now; lenis?.raf(now); const was = s; s = read(); words(clamp(Math.round(s), 0, 7)); body.classList.toggle('moved', scrollY > 60);
    if (look && still) { /* one live frame to set the camera, then only photographs, until it is done */ if (stale) { stale = false; world.frame(0, t, { s, look, shown, play: false }); burst = 1; return; } if (f.i >= world.knob.samples) return; burst = Math.min(8, Math.max(1, raw < 22 ? burst + .25 : burst * .7)); for (let k = 0; k < Math.floor(burst); k++) world.expose(); f.print(world.o); shots.textContent = f.i < world.knob.samples ? `Developing ${Math.round(f.i / world.knob.samples * 100)}%` : ''; return; }
    draw(dt); hud(s, world.v[0]); sound.update(clamp(world.v[7]), s);
    // keep it smooth: if frames run late, draw fewer pixels. If that didn't help, pixels were not the problem (a phone saving battery draws 30 a second whatever we do): give them back and leave it alone
    if (raw < 250 && !pace.done && pace.t.push(raw) > 50) { const m = pace.t.sort((a, b) => a - b)[25]; pace.t = []; if (pace.was && m > pace.was * .9) { f.scale = pace.from; pace.done = true; f.size(...f.css); } else if (m > 21 && f.scale > .7) { pace.was = m; pace.from = f.scale; f.scale *= .8; f.size(...f.css); if (f.scale < .95) stone(false); } else pace.was = 0; }
  }
  // the graphics card can drop a page (sleep, a driver update, too many tabs). Start again at the same spot; twice in a minute means it can't cope, so show the plain page
  $('#world').addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; const again = Date.now() - (+sessionStorage.lost || 0) > 6e4, give = setTimeout(() => plain('graphics lost'), 5000); if (!again) { clearTimeout(give); return plain('graphics lost twice'); } sessionStorage.lost = Date.now(); $('#world').addEventListener('webglcontextrestored', () => { clearTimeout(give); location.reload(); }, { once: true }); });
  requestAnimationFrame(tick);
}
if (location.search.includes('plain') || !document.createElement('canvas').getContext('webgl2')) plain('no WebGL 2'); else start();
