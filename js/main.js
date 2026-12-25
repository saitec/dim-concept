// Page wiring: loader (always enters with sound), then one voyage. Scroll position is turned into a point on the boat's route
// (js/lake.js) and the lake stays behind every section: five chapters, what we do, films, awards, ShopOS, brands, contact at dawn.
// Dream mode (header button or ?dream) sails the whole route by itself and hides everything else.
import { Sound } from './audio.js';
import { SERVICES, FILMS, WINS, SHOWS, CLIENTS, FOUNDED, AWARDS_TOTAL, SHOPOS } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const sound = new Sound();
let world = null, lenis = null, entered = false;

// ---------------------------------------------------------------- content ----
// headline letters become spans so they can blur in and smear out; screen readers get the plain line
$$('.chapter h1, .chapter h2').forEach((h) => {
  let i = 0;
  const text = h.textContent.trim();
  h.setAttribute('aria-label', text);
  h.innerHTML = text.split(/\s+/).map((w) =>
    `<span class="w" aria-hidden="true">${[...w].map((c) => `<span class="ch" style="--i:${i++}">${c}</span>`).join('')}</span>`).join(' ');
});
const para = $('.what__para');
para.innerHTML = para.textContent.trim().split(/\s+/).map((w) => `<span class="fw">${w}</span>`).join(' ');

$('#services').innerHTML = SERVICES.map(([name, what], i) =>
  `<li><b>${String(i + 1).padStart(2, '0')}</b><span class="svc">${name}</span><span class="sub">${what}</span></li>`).join('');
$('#shows').textContent = `Also from ${SHOWS.join(' · ')}`;
$('#brandCount').textContent = CLIENTS.length;
$('#shoposLine').textContent = SHOPOS.line;
$('#shoposSisters').textContent = `Alongside ${SHOPOS.studios.slice(0, -1).join(', ')} and ${SHOPOS.studios.at(-1)}.`;
$('#shoposLink').href = SHOPOS.url;

// the seven named wins, each in a gold laurel drawn here (one leaf = one path, so they can grow in)
function laurel() {
  const leaf = 'M0,0 C5.5,-6 5.5,-17 0,-25 C-5.5,-17 -5.5,-6 0,0Z', R = 84, A0 = 118, A1 = 246, N = 12;
  const at = (deg) => [100 + Math.cos(deg * Math.PI / 180) * R, 100 + Math.sin(deg * Math.PI / 180) * R].map((v) => v.toFixed(1));
  let leaves = '', l = 0;
  for (let k = 0; k < N; k++) {
    const f = k / (N - 1), deg = A0 + f * (A1 - A0), phi = deg * Math.PI / 180, s = 1 - f * 0.38;
    const x = 100 + Math.cos(phi) * R, y = 100 + Math.sin(phi) * R, ox = Math.cos(phi) * 6, oy = Math.sin(phi) * 6, rot = deg + 180;
    leaves += `<g transform="translate(${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}) rotate(${(rot + 34).toFixed(1)}) scale(${s.toFixed(2)})"><path class="leaf" style="--l:${l++}" d="${leaf}"/></g>`;
    leaves += `<g transform="translate(${(x - ox).toFixed(1)},${(y - oy).toFixed(1)}) rotate(${(rot - 34).toFixed(1)}) scale(${(s * .9).toFixed(2)})"><path class="leaf" style="--l:${l++}" d="${leaf}"/></g>`;
  }
  const [x0, y0] = at(A0), [x1, y1] = at(A1);
  const branch = `<path d="M${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1}" fill="none" stroke="url(#gold)" stroke-width="2.2" stroke-linecap="round"/>${leaves}`;
  return `<svg viewBox="0 0 200 200" aria-hidden="true" fill="url(#gold)"><g>${branch}</g><g transform="translate(200,0) scale(-1,1)">${branch}</g></svg>`;
}
const LAUREL = laurel();
$('#laurels').innerHTML = WINS.map(([what, show, yr], i) =>
  `<li class="laurel" style="--i:${i}">${LAUREL}<p class="laurel__text"><span class="laurel__show">${show}</span><span class="laurel__what">${what}</span><span class="laurel__yr">${yr}</span></p></li>`).join('');
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6D98B"/><stop offset=".5" stop-color="#D9A441"/><stop offset="1" stop-color="#A87420"/></linearGradient></defs></svg>`);

// ------------------------------------------------------------------ boot ----
let pctTarget = 8, pctShown = 0;
(function pctLoop() {
  pctShown += (pctTarget - pctShown) * 0.08;
  if (pctTarget - pctShown < 0.5) pctShown = pctTarget;
  $('#loaderPct').textContent = String(Math.round(pctShown)).padStart(3, '0');
  $('#loaderFill').style.transform = `scaleX(${pctShown / 100})`;
  if (pctShown < 100) return requestAnimationFrame(pctLoop);
  $('#loaderStatus').textContent = 'Loaded';
  if (params.has('skip')) enter();
  else { $('#loader').classList.add('is-ready'); $('#enter').focus({ preventScroll: true }); }
})();

(async () => {
  const lenisP = import('lenis').then((m) => m.default).catch(() => null);
  document.fonts.ready.then(() => { pctTarget = Math.max(pctTarget, 35); });
  try {
    if (params.has('nogl')) throw new Error('forced fallback');
    const { Lake } = await import('./lake.js');
    const w = new Lake($('#world'), { small: matchMedia('(max-width: 760px), (pointer: coarse)').matches, reduced: REDUCED });
    w.onLost = () => { setDream(false); world = null; document.body.classList.add('no-webgl'); };
    w.size(innerWidth, innerHeight);
    w.setFilms(FILMS.map(([id]) => `assets/films/${id}.webp`));
    await w.load((k) => { pctTarget = Math.max(pctTarget, 35 + k * 60); });
    world = w;
    if (params.has('debug')) Object.assign(window, { world, sound });   // ?debug: poke at it from the console
  } catch (e) {
    console.warn('[lake] no WebGL, using the flat background:', e.message);
    world = null;
    document.body.classList.add('no-webgl');
  }
  const L = await lenisP;
  if (L && !REDUCED) { lenis = new L({ lerp: 0.085, wheelMultiplier: 0.9 }); lenis.stop(); }
  await document.fonts.ready;
  pctTarget = 100;
  mountCarousels();
})();

// one door in, and it always turns the sound on (the click is the gesture browsers need for audio)
function enter() {
  if (entered) return;
  entered = true;
  sound.start(); sound.loaded.then(() => sound.play('enter', 0.6));
  $('#soundToggle').setAttribute('aria-pressed', 'true');
  $('#loader').classList.add('is-gone');
  document.body.classList.remove('is-loading');
  lenis?.start();
  setTimeout(() => setChapter(0), 450);
  if (params.has('dream')) setTimeout(() => setDream(true), 900);
}
$('#enter').addEventListener('click', enter);

// ----------------------------------------------------------------- sound ----
$('#soundToggle').addEventListener('click', (e) => {
  const on = !sound.on;
  if (on) { sound.start(); sound.loaded.then(() => sound.play('toggle-on', 0.5)); }
  else { sound.play('toggle-off', 0.5); setTimeout(() => sound.stop(), 200); }
  e.currentTarget.setAttribute('aria-pressed', String(on));
});
const quiet = (el) => !el || el.id === 'soundToggle' || el.closest('.loader');
// press on pointerdown, release on the next pointerup anywhere (so the pair always matches)
document.addEventListener('pointerdown', (e) => {
  sound.ctx?.resume();
  const el = e.target.closest('a, button');
  if (quiet(el)) return;
  sound.press();
  addEventListener('pointerup', () => sound.play('release', 0.4), { once: true });
});
// the keyboard gets the same pair (and, like a click, lets the browser start the sound)
document.addEventListener('keydown', (e) => {
  sound.ctx?.resume();
  if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
  const el = e.target.closest?.('a, button');
  if (quiet(el)) return;
  sound.press();
  setTimeout(() => sound.play('release', 0.4), 90);
});

// --------------------------------------------------------------- anchors ----
const ease = (t) => 1 - Math.pow(1 - t, 4);
const menuBtn = $('#menuBtn'), nav = $('#nav'), header = $('#header');
function setMenu(open) {
  menuBtn.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
  header.classList.toggle('menu-open', open);
}
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setMenu(false); setDream(false); } });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  setMenu(false);
  const target = a.hash === '#top' ? 0 : $(a.hash);
  if (lenis) lenis.scrollTo(target, { duration: target === 0 ? 3 : 2.2, easing: ease });
  else (target === 0 ? document.body : target).scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
});

// -------------------------------------------------------------- chapters ----
// chapter changes are silent; the lens pulses
const chapters = $$('.chapter');
let current = -1;
function setChapter(i) {
  if (i === current) return;
  const prev = current;
  current = i;
  chapters.forEach((c, k) => {
    if (k === i) { c.classList.remove('is-out'); void c.offsetWidth; c.classList.add('is-in'); }
    else if (c.classList.contains('is-in')) {
      c.classList.replace('is-in', 'is-out');
      clearTimeout(c.t); c.t = setTimeout(() => c.classList.remove('is-out'), 900);
    }
  });
  if (prev !== -1) world?.pulse();
}

// ----------------------------------------------------------------- clock ----
// time since 8 May 2012, 00:00 in Chennai, counted on India's calendar wherever you are
const IST = 5.5 * 3600e3;
function clock() {
  const n = new Date(Date.now() + IST), f = new Date(FOUNDED.getTime() + IST), p = (v) => String(v).padStart(2, '0');
  let y = n.getUTCFullYear() - f.getUTCFullYear(), m = n.getUTCMonth() - f.getUTCMonth(), d = n.getUTCDate() - f.getUTCDate();
  if (d < 0) { m--; d += new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), 0)).getUTCDate(); }
  if (m < 0) { y--; m += 12; }
  $('#clock').textContent = `${y}y ${p(m)}m ${p(d)}d ${p(n.getUTCHours())}:${p(n.getUTCMinutes())}:${p(n.getUTCSeconds())}`;
}
clock(); setInterval(clock, 1000);

// "Copied" only when the copy worked; otherwise select the address so it can be copied by hand
$$('.copy').forEach((b) => b.addEventListener('click', () => {
  const ok = () => { b.classList.add('is-copied'); setTimeout(() => b.classList.remove('is-copied'), 1400); };
  const fail = () => { const r = document.createRange(); r.selectNodeContents(b); getSelection().removeAllRanges(); getSelection().addRange(r); };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(b.dataset.copy).then(ok, fail); else fail();
}));

// ------------------------------------------------------------- carousels ----
const slug = (n) => n.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const FILM_ITEMS = FILMS.map(([id, title]) => ({ src: `assets/films/${id}.webp`, title, href: `https://www.youtube.com/watch?v=${id}`, aspect: 16 / 9 }));
const BRAND_ITEMS = CLIENTS.map((n) => ({ src: `assets/brands/${slug(n)}.webp`, title: n, aspect: 4 / 5 }));
function flat(el, items) {
  el.classList.remove('lgc', 'lgc--flat', 'is-ready', 'is-focused', 'has-go');
  el.classList.add('is-flat');
  el.innerHTML = items.map((it) => `<figure>${it.href ? `<a href="${it.href}" target="_blank" rel="noopener">` : ''}<img src="${it.src}" alt="" loading="lazy" width="${Math.round(600 * it.aspect)}" height="600">${it.href ? '</a>' : ''}<figcaption>${it.title}</figcaption></figure>`).join('');
}
async function mountCarousels() {
  const sets = [[$('#films'), FILM_ITEMS, { panelHeight: 430, ring: '#ff6fa8', label: 'Films', goLabel: 'Watch the film' }],
    [$('#brands'), BRAND_ITEMS, { panelHeight: 470, ring: '#ff8a5c', label: 'Brands we work with' }]];
  const mod = world ? await import('./carousel.js').catch((e) => { console.warn('[carousel]', e.message); return null; }) : null;
  sets.forEach(([el, items, o]) => {
    let first = true;
    const c = mod?.mountCarousel(el, items, { ...o, reduced: REDUCED,
      onActive: () => { if (first) first = false; else sound.play('release', 0.16); },
      onFocus: (open) => sound.play(open ? 'film' : 'release', open ? 0.45 : 0.3),
      onLost: () => flat(el, items) });   // a lost GPU context turns it into the plain scroller
    if (!c) flat(el, items);
  });
}

// ---------------------------------------------------------------- awards ----
const laurels = $('#laurels');
new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return;
  io.disconnect();
  laurels.classList.add('is-in');
  const t0 = performance.now(), out = $('#awardCount');
  if (REDUCED) { out.textContent = AWARDS_TOTAL; return; }
  (function count(now) { const k = clamp((now - t0) / 2000); out.textContent = Math.round(AWARDS_TOTAL * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(count); })(t0);
}, { threshold: 0.2 }).observe(laurels);

// ---------------------------------------------------------------- ShopOS ----
// the presence study runs in a frame; it loads near the section, pauses off screen, surges on arrival
const studio = $('#studio'), presence = $('#presence');
const tell = (m) => presence.contentWindow?.postMessage(m, location.origin);
let near = false;
presence.addEventListener('load', () => { presence.classList.add('is-on'); tell({ paused: !near }); });   // messages sent before load are lost
new IntersectionObserver(([e]) => {
  near = e.isIntersecting;
  if (e.isIntersecting && !presence.getAttribute('src')) presence.src = 'shopos/index.html?embed#embed';   // the hash survives hosts that drop the query
  if (!presence.getAttribute('src')) return;
  tell({ paused: !e.isIntersecting });
  if (e.intersectionRatio > 0.5) tell({ surge: true });
}, { rootMargin: '50% 0px', threshold: [0, 0.5] }).observe(studio);

// ------------------------------------------------------------ dream mode ----
let dreaming = false, dreamT = 0, dreamY = 0, settleT = 0;
const DREAM_LOOP = 170;   // seconds to sail to the far shore and back
function setDream(on) {
  if (on === dreaming || (on && !world)) return;
  dreaming = on;
  document.body.classList.toggle('is-dreaming', on);
  $('#dreamBtn').setAttribute('aria-pressed', String(on));
  $('#dream').setAttribute('aria-hidden', String(!on));
  if (world) world.dreamOn = on;
  clearTimeout(settleT);
  if (on) {
    setMenu(false);
    dreamY = scrollY;
    dreamT = Math.max(7, Math.acos(clamp(1 - world.v / 5.4, -1, 1)) / (2 * Math.PI) * DREAM_LOOP);   // pick up where the camera is
    lenis?.stop();
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else scrollTo(0, 0);
    setChapter(-1);
    settleT = setTimeout(() => document.body.classList.add('dream-settled'), 4000);
    $('#wake').focus({ preventScroll: true });
  } else {
    document.body.classList.remove('dream-settled');
    if (lenis) { lenis.start(); lenis.scrollTo(dreamY, { immediate: true, force: true }); } else scrollTo(0, dreamY);
  }
}
$('#dreamBtn').addEventListener('click', () => setDream(!dreaming));
$('#wake').addEventListener('click', () => setDream(false));

// ----------------------------------------------------------------- voyage ----
// where the boat is for a scroll position: [scroll y, stop], measured from the page itself
const story = $('#story'), reveal = $('#reveal'), services = $$('#services li'), fws = $$('.fw');
let route = [];
function chart() {
  const vh = innerHeight, y0 = scrollY, top = (el) => el.getBoundingClientRect().top + y0, mid = (el) => top(el) + el.offsetHeight / 2 - vh / 2, one = (story.offsetHeight - vh) / 5;
  route = [[0, 0]];
  for (let i = 0; i < 5; i++) route.push([top(story) + (i + 0.45) * one, i], [top(story) + (i + 0.75) * one, i + 0.06]);
  const s = $('#services'); route.push([top($('#about')), 4.8], [top(s) + s.offsetHeight / 2 - vh / 2, 5.05], [mid($('#work')), FILM_STOP], [top($('#awards')), 6.8], [top($('#awards')) + $('#awards').offsetHeight - vh * 0.7, 7.75], [mid($('#studio')), 8], [mid($('#clients')), 9], [top($('#contact')) - vh * 0.04, 10], [top(reveal), 11]);
  for (let i = 1; i < route.length; i++) route[i][0] = Math.max(route[i][0], route[i - 1][0] + 1);
}
const FILM_STOP = 6;
const voyage = (y) => { let i = 1; while (i < route.length - 1 && route[i][0] < y) i++; const [a, va] = route[i - 1], [b, vb] = route[i]; return va + (vb - va) * clamp((y - a) / (b - a)); };
chart();
let lastW = innerWidth;
addEventListener('resize', () => { if (!(innerWidth === lastW && matchMedia('(pointer: coarse)').matches)) chart(); lastW = innerWidth; world?.size(innerWidth, innerHeight); });
new ResizeObserver(chart).observe($('.page'));

addEventListener('pointermove', (e) => { if (world && e.pointerType !== 'touch') { world.ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); stir(e); } }, { passive: true });
let stirred = 0;
function stir(e) { const now = performance.now(); if (now - stirred < 260 || e.target.closest?.('a, button, .carousel')) return; stirred = now; world.touch(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); }
// click the lake and a lamp floats there
document.addEventListener('click', (e) => {
  if (!world || !entered || e.target.closest('a, button, .carousel, .loader') || String(getSelection())) return;
  if (world.drop(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)) sound.play('release', 0.3);
});

// ------------------------------------------------------------------ loop ----
let lastY = scrollY, vel = 0, burst = false, lastT = 0, slow = 1 / 60, frames = 0;

function frame(time) {
  requestAnimationFrame(frame);
  const raw = (time - lastT) / 1000 || 0, dt = Math.min(0.05, raw); lastT = time;
  if (document.hidden || window.hold) return;
  lenis?.raf(time);
  const vh = innerHeight;
  // a machine that cannot keep up gets fewer pixels, not fewer frames
  if (world && raw < 0.2) { slow += (raw - slow) * 0.04; if (++frames > 90 && slow > 0.026 && world.q > 0.55) { world.q *= 0.84; world.size(innerWidth, innerHeight); frames = 0; } }

  if (dreaming && world) {
    dreamT += dt;
    const v = 5.4 - 5.4 * Math.cos(2 * Math.PI * dreamT / DREAM_LOOP);
    world.service(Math.floor(dreamT / 2) % 5);
    world.render(dt, v, { gust: 0.2 });
    sound.update(1, 0, 1);
    return;
  }

  vel += (scrollY - lastY - vel) * (1 - Math.pow(0.8, dt * 60));
  lastY = scrollY;
  const sr = story.getBoundingClientRect(), p = clamp(-sr.top / (sr.height - vh)) * 5, inStory = sr.bottom > 0;
  if (entered) setChapter(inStory && p < 4.8 ? Math.min(4, Math.floor(p)) : -1);
  if (entered && !burst && p > 4.0 && p < 4.9) { burst = true; if (!REDUCED) sound.play('burst', 0.5); }
  if (p < 3.8) burst = false;
  story.classList.toggle('is-scrolled', p > 0.04);
  header.classList.toggle('is-over', sr.bottom < vh);
  world?.render(dt, voyage(scrollY), { gust: Math.min(1, Math.abs(vel) / 60) });
  sound.update(1, Math.abs(vel) / 50);
  if (inStory && sr.bottom > vh) return;

  // paragraph brightens word by word
  const pr = para.getBoundingClientRect(), on = Math.round(clamp((vh * .85 - pr.top) / (pr.height + vh * .3)) * fws.length);
  fws.forEach((w, i) => w.classList.toggle('on', i < on));

  // the service nearest the middle of the screen lights up, and so does its lamp in the kolam
  let best = 0, bd = 1e9;
  services.forEach((li, i) => { const b = li.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - vh / 2); if (d < bd) { bd = d; best = i; } });
  services.forEach((li, i) => li.classList.toggle('is-on', i === best));
  world?.service(best);
}
requestAnimationFrame(frame);
// for tests and screenshots: settle the lake at a stop without waiting for real time
window.dim = { at: (v, secs = 2) => { window.hold = true; world.noDraw = true; world.v = Math.max(0, v - 0.2); for (let i = 0; i < secs * 30; i++) world.render(1 / 30, v); world.noDraw = false; world.render(1 / 60, v); }, enter, get world() { return world; }, voyage, get route() { return route; } };
