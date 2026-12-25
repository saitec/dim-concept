// The page: turns the scroll into "how far south", shows the right words, and drives the world.
import Lenis from 'lenis';
import * as D from './data.js';
import { World } from './world.js';
import { Sound } from './audio.js';
import { start as gild, arrive } from './tongues.js';
import { open } from './kolam.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), body = document.body;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, lite = matchMedia('(pointer:coarse)').matches || innerWidth < 760, secs = $$('section[data-at]'), says = secs.map((e) => e.firstElementChild), sound = new Sound();
const SKY = ['#0a45a8', '#04506e', '#23218a', '#0a3a63', '#5e0d42', '#0c1c5a', '#33104f', '#260d4c']; // the shadow the words stand in, one colour a stop

const row = (b, s) => `<b>${b}</b><span>${s}</span>`;
$('#svc').innerHTML = D.SERVICES.map(([n, t]) => `<li><button type="button">${row(n, t)}</button></li>`).join('');
$('#films').innerHTML = D.FILMS.map(([id, t]) => `<li><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener"><b>${t}</b></a></li>`).join('');
$('#wins').innerHTML = D.WINS.map(([t, s, y]) => `<li><button type="button">${row(t, `${s} ${y}`)}</button></li>`).join('');
$('#shows').textContent = `${D.SHOWS.slice(0, -1).join(', ')} and ${D.SHOWS.at(-1)} know us too.`;
$('#names').textContent = D.CLIENTS.join(', ') + '.';
$('#rail').innerHTML = D.PLACES.map(([n, la]) => `<button type="button"><b>${n}<small>${la.toFixed(2)}° N</small></b><svg viewBox="0 0 16 22" aria-hidden="true"><path d="M8 0l1.6 4.6-1 1.6c3.6.5 5.9 2.8 5.9 6 0 2.6-1.6 4.6-3.9 5.5L12 20v2H4v-2l1.4-2.3C3.1 16.8 1.5 14.8 1.5 12.200c0-3.200 2.300-5.500 5.900-6l-1-1.600z"/></svg></button>`).join('');

/* where are we: a float stop, 0 (Delhi) to 7 (Kanyakumari) */
let marks = []; const measure = () => { marks = secs.map((e, i) => i === 7 ? document.documentElement.scrollHeight - innerHeight : e.offsetTop + (i ? (e.offsetHeight - innerHeight) * .5 : 0)); }; measure();
const read = () => { const y = scrollY; let i = 0; while (i < 6 && y >= marks[i + 1]) i++; return i + clamp((y - marks[i]) / (marks[i + 1] - marks[i])); };
const lenis = calm || lite ? null : new Lenis({ lerp: .1, wheelMultiplier: .9 }), go = (i) => lenis ? lenis.scrollTo(marks[i], { duration: 2.2 }) : scrollTo({ top: marks[i], behavior: calm ? 'auto' : 'smooth' });
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); go(a.hash === '#top' ? 0 : +$(a.hash).dataset.at); });
const rail = $$('#rail button'); rail.forEach((b, i) => b.addEventListener('click', () => { sound.play('stone', .4, .1); go(i); }));

let s = read(), shown = -1, world = null, look = false, t = 0, clack = 0, lastN = 0, rest = 9;
/** the words come and go with the scroll itself: what you see is where you are, and stopping halfway is fine */
function words(s) {
  const k = clamp(Math.round(s), 0, 7); let on = 0; says.forEach((e, i) => { const d = s - i, hold = i === 5 && lite ? .27 : .2, a = clamp(1 - (Math.abs(d) - hold) / .15); if (a !== e.a) { e.a = a; e.style.visibility = a > 0 ? 'visible' : 'hidden'; e.style.opacity = a; } if (a > 0) { e.style.transform = `translate3d(0,${(-Math.sign(d) * (1 - a) * (calm ? 0 : 34)).toFixed(1)}px,0)`; on = Math.max(on, a); } e.inert = a < .5; }); body.style.setProperty('--on', on.toFixed(3));
  if (k === shown) return; shown = k; body.style.setProperty('--sky', SKY[k]); body.style.setProperty('--lid', k === 5 ? .97 : .62); body.style.setProperty('--deep', `${Math.round(says[k].offsetHeight / innerHeight * 100) - 4}%`); rail.forEach((b, i) => { b.classList.toggle('done', i <= k); if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); const [place, la] = D.PLACES[k]; $('.mark span').textContent = innerWidth / innerHeight < .9 ? `${place}\n${la.toFixed(2)}° N` : 'digitally inspired'; sound.greet(k); arrive(secs[k], calm);
}

/* sound: on from the first touch of the page, off if you say so */
const sb = $('#sound'), hear = (on) => { on ? sound.start() : sound.stop(); sb.setAttribute('aria-pressed', on); }; let asked = false; sb.addEventListener('click', () => { asked = true; hear(!sound.on); }); addEventListener('pointerup', (e) => { if (!asked && !e.target.closest('#sound')) { asked = true; hear(true); } });
/* just look: drag to walk round and up, pinch or wheel to step closer. Stand still and the view develops into a photograph */
const lb = $('#look'), gaze = (on) => { look = on; world.gaze(on); quiet = 0; body.classList.toggle('looking', on); lb.setAttribute('aria-pressed', on); lb.firstElementChild.textContent = on ? 'Back' : 'Just look'; on ? lenis?.stop() : lenis?.start(); }; let quiet = 0; lb.addEventListener('click', () => gaze(!look)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && look) gaze(false); });
{ const touch = new Map(), cv = $('#world'); let gap = 0; cv.addEventListener('pointerdown', (e) => { if (look) { touch.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); gap = 0; } }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, (e) => { touch.delete(e.pointerId); gap = 0; });
  cv.addEventListener('pointermove', (e) => { const p = touch.get(e.pointerId); if (!look || !p) return; quiet = 0; if (touch.size === 1) world.orbit((e.clientX - p[0]) * .006, (e.clientY - p[1]) * .012); touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 2) { const [a, b] = [...touch.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) world.orbit(0, 0, gap / g); gap = g; } }); cv.addEventListener('wheel', (e) => { if (look) { e.preventDefault(); quiet = 0; world.orbit(0, 0, Math.exp(e.deltaY * .0012)); } }, { passive: false }); }
const plain = (why) => { console.warn('[world] plain page:', why); body.classList.add('plain'); body.classList.remove('loading'); says.forEach((e) => { e.inert = false; }); };

function wire() {
  const p = world.ptr, at = (e) => { p.x = e.clientX / innerWidth * 2 - 1; p.y = 1 - e.clientY / innerHeight * 2; }; addEventListener('pointermove', (e) => { at(e); p.seen = e.pointerType === 'mouse'; p.on = p.seen && !e.target.closest?.('.say>*,header,#rail'); }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { p.on = p.seen = false; });
  /* tap a stone: it answers. Dolls and pots ring, walls knock, a hello board says hello */
  let from = [0, 0]; addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; }); addEventListener('click', (e) => { if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8 || e.target.closest('a,button,header,#rail,.say>*')) return; at(e); const on = p.on; p.on = true; world.touch(0, t); p.on = on; const q = world.tap(t); if (!q) return; quiet = 0; q[4] === 'plaque' ? sound.play('chisel', .5) : /pot|kuta|kudu/.test(q[4]) ? sound.play('bell', .28, .12) : q[4] === 'hello' ? sound.play(['ta', 'te', 'kn', 'ml'][q[5]], .8, 0) : sound.play('stone', .45, .12); });
  world.over = (k) => { body.style.cursor = k ? 'pointer' : ''; };
  const touchy = (q, on, off) => $$(q).forEach((e, k) => { for (const n of ['pointerenter', 'focus']) e.addEventListener(n, () => on(k)); for (const n of ['pointerleave', 'blur']) e.addEventListener(n, () => off?.(k)); });
  touchy('#svc button', (k) => world.ring(k, t)); touchy('#films a', (k) => { world.focus = k; }, () => { world.focus = -1; }); touchy('#wins button', (k) => { world.hot = k; }, (k) => { if (world.hot === k) world.hot = -1; }); $$('#wins button').forEach((b) => b.addEventListener('click', () => sound.play('bell', .28, .12)));
}
async function start() {
  const door = open($('#loader'), calm); gild(secs); measure();
  try { world = new World($('#world'), D, { lite, calm }); world.f.r.debug.onShaderError = (gl, p, a, b) => { console.error([a, b].map((x) => gl.getShaderInfoLog(x)).join('\n')); throw new Error('shader'); }; await world.load((k) => door.to(k * .97)); } catch (e) { return plain(e); }
  const cv = $('#world'), f = world.f; let wide = innerWidth; const fit = () => { world.size(cv.clientWidth, cv.clientHeight); measure(); shown = -1; words(s); }; fit(); await world.warm((k) => door.to(k * .97)); addEventListener('resize', () => { if (lite && innerWidth === wide) return; /* a phone's address bar comes and goes: that is not a new window */ wide = innerWidth; fit(); }); wire();
  // how strong is this machine? Time a few frames, and choose how many pixels to draw
  world.jump = true; f.once = true; { const one = new Uint8Array(4), full = f.scale, small = Math.min(full, 480 / Math.max(...f.css)); f.size(...f.css, small); const time = () => { let best = 1e9; const t0 = performance.now(); for (let k = 0; k < 4 && performance.now() - t0 < 200; k++) { const t = performance.now(); world.frame(.016, 0, s); f.r.getContext().readPixels(0, 0, 1, 1, 6408, 5121, one); best = Math.min(best, performance.now() - t); } return best; }; const quick = time() * (full / small) ** 2; f.size(...f.css, full);
    // already hopeless at stamp size? Then don't make anyone wait for the exact number
    if (quick > 120) f.size(...f.css, .75); else { time(); const a = time(); f.once = false; time(); const b = time(); f.once = a < b * .97; const ms = Math.min(a, b); if (ms > 11) f.size(...f.css, Math.max(.75, f.scale * Math.sqrt(11 / ms))); } }
  world.intro = calm || s > .3 ? 1 : 0; world.jump = true; world.frame(.016, 0, s); door.to(1); await door.full; body.classList.remove('loading'); shown = -1; words(s); door.leave(); door.gone.then(() => $('#loader').remove());
  // tests take the wheel with dim.at(stop)
  window.dim = { world, D, get s() { return s; }, get marks() { return marks; }, go, async at(v, n = 3) { dim.hold = true; s = v; lenis?.stop(); document.documentElement.classList.remove('lenis', 'lenis-stopped'); const i = Math.min(6, Math.floor(v)); scrollTo(0, marks[i] + (marks[i + 1] - marks[i]) * (v - i)); body.classList.toggle('moved', v > .1); words(v); world.intro = 1; world.jump = true; for (let i = 0; i < n; i++) { world.frame(1 / 60, 3, s); await new Promise((r) => setTimeout(r)); } } };
  let nap = 0, last = performance.now(), dead = false, was = s; const pace = { t: [], before: 0, from: 0, late: 0, done: false };
  function tick(now) {
    if (dead) return; requestAnimationFrame(tick); if (dim.hold || document.hidden) { last = now; return; } const raw = now - last, dt = clamp(raw / 1000, 0, .05); last = now; lenis?.raf(now); s = read(); const still = s === was; was = s; words(s); body.classList.toggle('moved', scrollY > 60); quiet += dt; rest = still ? rest + dt : 0; body.classList.toggle('going', rest < 1.4 && s > .02); t += dt; if (rest > .8 && world.intro === 1 && t > nap) { nap = t + .4; world.fill(); }
    if (look && world.settled && quiet > .5 && world.intro === 1) { if (f.shots < (lite ? 64 : 160)) world.expose(); return; }
    world.intro = Math.min(1, world.intro + dt / 2.6); world.frame(dt, t, s); sound.update(world.night, s); { const up = s > 5.4, n = up ? Math.round(world.halo.uB.value * 150) : world.built(); clack += Math.abs(n - lastN) > 2000 ? 0 : Math.abs(n - lastN); lastN = n; if (clack > (up ? 9 : 90)) { clack = 0; sound.play(up ? 'bell' : 'stone', up ? .12 : .3, .1); } }
    // running late? Draw fewer pixels, but only while the page stands still, so you never see it happen. If that didn't help, pixels were not the problem: give them back and leave it alone
    if (raw < 250 && !pace.done && pace.t.push(raw) > 50) { const m = pace.t.sort((a, b) => a - b)[25]; pace.t = []; if (pace.before) { if (m > pace.before * .9) { pace.done = true; f.size(...f.css, pace.from); } pace.before = 0; } else if (m > 21) pace.late = m; }
    if (pace.late && still && f.scale > .75) { pace.before = pace.late; pace.from = f.scale; pace.late = 0; pace.t = []; f.size(...f.css, Math.max(.75, f.scale * .8)); }
  }
  // the graphics card can drop a page (sleep, a driver update, too many tabs). Start again at the same spot; twice in a minute means it can't cope, so show the plain page
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; const again = Date.now() - (+sessionStorage.lost || 0) > 6e4, give = setTimeout(() => plain('graphics lost'), 5000); if (!again) { clearTimeout(give); return plain('graphics lost twice'); } sessionStorage.lost = Date.now(); cv.addEventListener('webglcontextrestored', () => { clearTimeout(give); location.reload(); }, { once: true }); });
  requestAnimationFrame(tick);
}
if (location.search.includes('plain') || !document.createElement('canvas').getContext('webgl2')) plain('no WebGL 2'); else start();
