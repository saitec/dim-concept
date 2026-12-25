// The page: turns the scroll into "how far south", shows the right words, and drives the world.
import Lenis from 'lenis';
import * as D from './data.js';
import { World } from './world.js';
import { Sound } from './audio.js';
import { TIERS } from './render.js';
import { start as learn, speak, beat, CITY } from './tongues.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, lite = matchMedia('(pointer:coarse)').matches || innerWidth < 760, body = document.body, secs = $$('section[data-at]'), sound = new Sound();

$('#svc').innerHTML = D.SERVICES.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('');
$('#films').innerHTML = D.FILMS.map(([id, t]) => `<li><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${t}</a></li>`).join('');
$('#wins').innerHTML = D.WINS.map(([t, s, y]) => `<li><button type="button">${t}<span>${s} ${y}</span></button></li>`).join('');
$('#shows').textContent = `${D.AWARDS_TOTAL}+ awards in all. ${D.SHOWS.slice(0, -1).join(', ')} and ${D.SHOWS.at(-1)} know us too.`;
$('#names').textContent = D.CLIENTS.join(', ') + '.'; 

/* where are we: a float stop, 0 (Delhi) to 7 (Kanyakumari) */
let tops = []; const measure = () => { tops = secs.map((e) => e.offsetTop); }, stops = () => secs.map((e, i) => i === 7 ? document.documentElement.scrollHeight - innerHeight : tops[i] + (i ? (e.offsetHeight - innerHeight) * .5 : 0));
const read = () => { const y = scrollY, A = stops(); let i = 0; while (i < 6 && y >= A[i + 1]) i++; return i + clamp((y - A[i]) / (A[i + 1] - A[i])); };
const lenis = calm ? null : new Lenis({ lerp: .1, wheelMultiplier: .9 }); measure();
const go = (i) => { const y = stops()[i]; lenis ? lenis.scrollTo(y, { duration: 2.2 }) : scrollTo(0, y); };
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const t = a.hash === '#top' ? 0 : +$(a.hash).dataset.at; go(t); });
learn(); let local = false, s = read(), shown = -1, world = null, look = false, lastN = 0, clack = 0;
function words(k) { if (k === shown) return; shown = k; secs.forEach((e, i) => { e.classList.toggle('on', i === k); e.firstElementChild.inert = i !== k && !body.classList.contains('plain'); }); }
function hud(s, B) { const i = Math.min(6, Math.floor(s)), k = clamp((s - i - .22) / .62), a = D.PLACES[i], b = D.PLACES[i + 1]; $('#lat').textContent = `${(a[1] + (b[1] - a[1]) * k).toFixed(2)}° N`; const c = k > .5 ? i + 1 : i, own = local && CITY[c], P = $('#place'), T = own ? own[1] : D.PLACES[c][0]; if (P.textContent !== T) { P.textContent = T; P.lang = own ? own[0] : 'en'; } if (world) { const n = world.landed(B); $('#count').textContent = n.toLocaleString('en-IN'); clack += Math.abs(n - lastN); lastN = n; if (clack > 90) { clack = 0; sound.play(Math.random() > .5 ? 'press' : 'release', .22); } } }

/* sound: on from the first touch of the page, off if you say so */
const sb = $('#sound'), hear = (on) => { on ? sound.start() : sound.stop(); sb.setAttribute('aria-pressed', on); }; let asked = false; sb.addEventListener('click', (e) => { e.stopPropagation(); asked = true; hear(!sound.on); }); addEventListener('pointerup', (e) => { if (!asked && !e.target.closest('#sound')) { asked = true; hear(true); } });
/* just look */
const lb = $('#look'), gaze = (on) => { look = on; body.classList.toggle('looking', on); lb.textContent = on ? 'Back' : 'Just look'; on ? lenis?.stop() : lenis?.start(); }; lb.addEventListener('click', () => gaze(!look)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && look) gaze(false); });
const plain = (why) => { console.warn('[world] plain page:', why); body.classList.add('plain'); body.classList.remove('loading'); $('#loader').classList.add('off'); secs.forEach((e) => { e.firstElementChild.inert = false; }); };

function wire() {
  addEventListener('pointermove', (e) => { world.ptr.x = e.clientX / innerWidth * 2 - 1; world.ptr.y = 1 - e.clientY / innerHeight * 2; }, { passive: true });
  $$('#films a').forEach((a, k) => { const on = () => { world.focus = k; }, off = () => { world.focus = -1; }; a.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && on()); a.addEventListener('pointerleave', off); a.addEventListener('focus', on); a.addEventListener('blur', off); });
  $$('#wins button').forEach((b, k) => { const on = () => { world.hot = k; }, off = () => { if (world.hot === k) world.hot = -1; }; b.addEventListener('pointerenter', on); b.addEventListener('pointerleave', off); b.addEventListener('focus', on); b.addEventListener('blur', off); b.addEventListener('click', () => { on(); sound.press(); }); });
}
async function start() {
  const bar = (k) => { $('#loader b').style.transform = `scaleX(${k})`; return new Promise((r) => setTimeout(r)); };
  try { world = new World($('#world'), D, { lite, calm }); world.f.r.debug.onShaderError = (gl, p, a, b) => { const log = [a, b].map((x) => gl.getShaderInfoLog(x)).join('\n'); console.error(log); throw new Error('shader'); }; await world.load(bar); } catch (e) { return plain(e); }
  const fit = () => { world.size(innerWidth, innerHeight); measure(); }; fit(); addEventListener('resize', fit); wire(); world.intro = calm || s > .3 ? 1 : 0; world.jump = true;
  let last = performance.now(), slow = 0, fast = 0, n = 0, t = 0, dpr = 1; const f = world.f, set = (name) => { f.tier(name); f.scale = dpr = Math.min(devicePixelRatio || 1, f.t.px); fit(); }, ask = new URLSearchParams(location.search);
  const draw = (dt) => { t += dt; world.intro = Math.min(1, world.intro + dt / 2.6); world.frame(dt, t, { s, look }); };
  world.frame(.016, 0, { s });
  // how strong is this machine? Draw a few frames and time them, then pick a quality
  if (TIERS[ask.get('tier')]) set(ask.get('tier')); else { const one = new Uint8Array(4), sync = () => f.r.getContext().readPixels(0, 0, 1, 1, 6408, 5121, one); set(lite ? 'medium' : 'high'); world.frame(.016, 0, { s }); sync(); const t0 = performance.now(); let k = 0; while (k < 5 && performance.now() - t0 < 400) { world.frame(.016, 0, { s }); sync(); k++; } const ms = (performance.now() - t0) / k; if (lite) ms > 24 && set('low'); else set(ms < 7 ? 'ultra' : ms < 15 ? 'high' : ms < 30 ? 'medium' : 'low'); }
  world.jump = true; if (ask.has('debug')) import('./debug.js').then((m) => m.panel(world, set)); body.classList.remove('loading'); $('#loader').classList.add('off'); words(Math.round(s));
  document.fonts.ready.then(measure);
  // tests take the wheel with dim.at(stop): settle, let the anti-aliasing converge, stop the clock
  window.dim = { tongue(k) { speak(k, secs[shown], false); local = k >= 0; hud(s, world.v[0]); }, world, D, get last() { return s; }, stops, go, async at(v, settle = 6) { dim.hold = true; s = v; lenis?.stop(); document.documentElement.classList.remove('lenis', 'lenis-stopped'); const A = stops(), i = Math.min(6, Math.floor(v)); scrollTo(0, A[i] + (A[i + 1] - A[i]) * (v - i)); body.classList.toggle('moved', v > .1); words(Math.round(v)); world.intro = 1; world.jump = true; for (let i = 0; i < 24; i++) { const f = world.f.frame; if (i < 23 - settle) world.f.frame = () => {}; world.frame(i < 14 ? .4 : 1 / 60, 3, { s, look }); world.f.frame = f; if (i > 22 - settle) await new Promise((r) => setTimeout(r)); } hud(s, world.v[0]); } };
  function tick(now) {
    requestAnimationFrame(tick); if (dim.hold || document.hidden) { last = now; return; } const raw = now - last; f.ms = f.ms ? f.ms * .95 + raw * .05 : raw; const dt = Math.min(.05, raw / 1000); last = now; lenis?.raf(now); const was = s; s = read(); words(clamp(Math.round(s), 0, 7)); if (!calm) { const b = beat((now - (f.t0 ??= now)) / 1000); /* real time, so a slow machine still changes language on the beat */ speak(b, secs[shown]); local = b >= 0; } body.classList.toggle('moved', scrollY > 60); draw(dt); hud(s, world.v[0]); sound.update(1, Math.abs(s - was) * 14, look ? 1 : 0);
    // keep it smooth: trade pixels for frames, and give them back only when there is room
    if (raw < 250 && ++n > 40) { slow = raw > 21 ? slow + 1 : Math.max(0, slow - .5); fast = raw < 14 ? fast + 1 : 0; if (slow > 24 && f.scale > .55) { f.scale *= .84; fit(); slow = 0; } else if (fast > 420 && f.scale < dpr * .98) { f.scale = Math.min(dpr, f.scale * 1.1); fit(); fast = -600; } }
  }
  requestAnimationFrame(tick);
}
if (location.search.includes('plain') || !document.createElement('canvas').getContext('webgl2')) plain('no WebGL 2'); else start();
