// Page wiring: loader and audio gate, scroll-driven chapters over the 3D world,
// then the light page (what we do, films, awards, clients, contact).
import { Sound } from './audio.js';
import { SERVICES, FILMS, WINS, SHOWS, CLIENTS, FOUNDED } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const sound = new Sound();
let world = null, lenis = null, trophy = null, entered = false;

// ---------------------------------------------------------------- content ----
// headline letters become spans so they can blur in and smear out
$$('.chapter h1, .chapter h2').forEach((h) => {
  let i = 0;
  h.innerHTML = h.textContent.trim().split(/\s+/).map((w) =>
    `<span class="w">${[...w].map((c) => `<span class="ch" style="--i:${i++}">${c}</span>`).join('')}</span>`).join(' ');
});
const para = $('.what__para');
para.innerHTML = para.textContent.trim().split(/\s+/).map((w) => `<span class="fw">${w}</span>`).join(' ');

$('#services').innerHTML = SERVICES.map(([name, what], i) =>
  `<li><b>0${i + 1}</b><span class="svc">${name}</span><span class="sub">${what}</span></li>`).join('');
$('#cards').innerHTML = FILMS.map(([id, title], i) =>
  `<a class="card c${i + 1}" data-id="${id}" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener"><span class="card__media"><canvas></canvas></span><span class="card__title">${title}</span></a>`).join('');
$('#wins').innerHTML = WINS.map(([what, show, yr]) => `<li><span>${what}</span><i>${show}</i><b>${yr}</b></li>`).join('');
$('#shows').textContent = ['Also', ...SHOWS].join(' · ');
// one illustrated tile per client, all in the same bead-sculpture look (assets/brands)
const slug = (n) => n.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
$('#brands').innerHTML = CLIENTS.map((n) =>
  `<li><img src="assets/brands/${slug(n)}.webp" alt="" loading="lazy" width="400" height="500"><span>${n}</span></li>`).join('');

// ------------------------------------------------------------------ boot ----
let pctTarget = 8, pctShown = 0;
(function pctLoop() {
  pctShown += (pctTarget - pctShown) * 0.08;
  if (pctTarget - pctShown < 0.5) pctShown = pctTarget;
  $('#loaderPct').textContent = String(Math.round(pctShown)).padStart(3, '0');
  $('#loaderFill').style.transform = `scaleX(${pctShown / 100})`;
  if (pctShown < 100) requestAnimationFrame(pctLoop);
  else if (params.has('skip')) enter(false);
  else $('#loader').classList.add('is-ready');
})();

(async () => {
  const lenisP = import('lenis').then((m) => m.default).catch(() => null);
  document.fonts.ready.then(() => { pctTarget = Math.max(pctTarget, 35); });
  try {
    if (params.has('nogl')) throw new Error('forced fallback');
    const W = await import('./world.js');
    pctTarget = Math.max(pctTarget, 60);
    world = new W.World($('#world'));
    world.render();
    trophy = makeTrophy(W);
  } catch (e) {
    console.warn('[world] no WebGL, using the flat background:', e.message);
    world = null;
    document.body.classList.add('no-webgl');
  }
  const L = await lenisP;
  if (L && !REDUCED) { lenis = new L({ lerp: 0.085, wheelMultiplier: 0.9 }); lenis.stop(); }
  await document.fonts.ready;
  pctTarget = 100;
})();

function enter(withAudio) {
  if (entered) return;
  entered = true;
  if (withAudio) { sound.start(); sound.loaded.then(() => sound.play('enter', 0.6)); }
  $('#soundToggle').setAttribute('aria-pressed', String(withAudio));
  $('#loader').classList.add('is-gone');
  document.body.classList.remove('is-loading');
  lenis?.start();
  setTimeout(() => setChapter(0), 450);
}
$('#enterAudio').addEventListener('click', () => enter(true));
$('#enterSilent').addEventListener('click', () => enter(false));

// ----------------------------------------------------------------- sound ----
$('#soundToggle').addEventListener('click', (e) => {
  const on = !sound.on;
  if (on) { sound.start(); sound.loaded.then(() => sound.play('toggle-on', 0.5)); }
  else { sound.play('toggle-off', 0.5); setTimeout(() => sound.stop(), 200); }
  e.currentTarget.setAttribute('aria-pressed', String(on));
});
// press on pointerdown, release on the next pointerup anywhere (so the pair always matches)
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('a, button');
  if (!el || el.id === 'soundToggle' || el.closest('.loader')) return;
  sound.press();
  addEventListener('pointerup', () => sound.play(el.classList.contains('card') ? 'film' : 'release', 0.4), { once: true });
});

// --------------------------------------------------------------- anchors ----
const ease = (t) => 1 - Math.pow(1 - t, 4);
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const target = a.hash === '#top' ? 0 : $(a.hash);
  if (lenis) lenis.scrollTo(target, { duration: target === 0 ? 3 : 2.2, easing: ease });
  else (target === 0 ? document.body : target).scrollIntoView({ behavior: 'smooth' });
});

// -------------------------------------------------------------- chapters ----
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
  if (prev !== -1) { sound.whoosh(i > prev || i === -1); world?.pulse(); }
}

// ----------------------------------------------------------------- clock ----
function clock() {
  const now = new Date(), p = (n) => String(n).padStart(2, '0');
  let y = now.getFullYear() - FOUNDED.getFullYear(), m = now.getMonth() - FOUNDED.getMonth(), d = now.getDate() - FOUNDED.getDate();
  if (d < 0) { m--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  $('#clock').textContent = `${y}y ${p(m)}m ${p(d)}d ${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}`;
}
clock(); setInterval(clock, 1000);

$$('.copy').forEach((b) => b.addEventListener('click', () => {
  navigator.clipboard?.writeText(b.dataset.copy).catch(() => {});
  b.classList.add('is-copied'); setTimeout(() => b.classList.remove('is-copied'), 1400);
}));

// --------------------------------------------------------------- films ----
// each card draws its film still (assets/films) on a canvas, so it can glitch in; clicking opens YouTube
const tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
const cards = $$('.card').map((el) => {
  const o = { el, cv: $('canvas', el), img: new Image(), g: 1, gT: 1, ready: false };
  o.ctx = o.cv.getContext('2d');
  o.img.onload = () => { o.ready = true; fit(o); draw(o); };
  o.img.src = `assets/films/${el.dataset.id}.jpg`;
  el.addEventListener('pointerenter', () => { o.gT = 0.5; setTimeout(() => { o.gT = 0; }, 240); });
  return o;
});
function fit(o) {
  const r = o.cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
  o.cv.width = Math.max(2, r.width * dpr); o.cv.height = Math.max(2, r.height * dpr);
}
function draw(o) {
  if (!o.ready) return;
  const { ctx, cv, img } = o, W = cv.width, H = cv.height, g = REDUCED ? 0 : o.g;
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
  if (sw / sh > W / H) { const nw = sh * W / H; sx += (sw - nw) / 2; sw = nw; } else { const nh = sw * H / W; sy += (sh - nh) / 2; sh = nh; }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  if (g < 0.02) { ctx.imageSmoothingEnabled = true; ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H); return; }
  const block = Math.round(2 + g * g * 46);                     // pixelate
  tmp.width = Math.ceil(W / block); tmp.height = Math.ceil(H / block);
  tctx.drawImage(img, sx, sy, sw, sh, 0, 0, tmp.width, tmp.height);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#140a1c'; ctx.fillRect(0, 0, W, H);
  const n = 7 + Math.round(g * 12);                                // shifted slices
  for (let s = 0; s < n; s++) {
    const y0 = s / n * H, dx = (Math.random() - .5) * g * W * (Math.random() < .5 ? .18 : .04);
    ctx.drawImage(tmp, 0, s / n * tmp.height, tmp.width, tmp.height / n, dx, y0, W, H / n + 1);
  }
  ctx.globalCompositeOperation = 'screen';                         // colour ghosts
  ctx.globalAlpha = .5 * g; ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, -g * 26, 0, W, H);
  ctx.globalCompositeOperation = 'overlay';                        // bars in the DIM colours
  ctx.globalAlpha = .85 * g;
  ['#7b2fbe', '#e5245e', '#f7941d', '#fdb913', '#ff2bd6'].forEach((c) => {
    for (let b = 0; b < 2; b++) {
      const bh = H * (.03 + Math.random() * .2);
      ctx.fillStyle = c; ctx.fillRect(Math.random() * W, H * (.55 + Math.random() * .45) - bh, W / (8 + Math.random() * 18), bh);
    }
  });
}
const seen = new IntersectionObserver((es) => es.forEach((e) => {
  const o = cards.find((c) => c.el === e.target);
  o.visible = e.isIntersecting;
  if (e.isIntersecting && !o.seen) { o.seen = true; o.gT = 0; }
}), { threshold: 0.15 });
cards.forEach((c) => seen.observe(c.el));
addEventListener('resize', () => cards.forEach((c) => { fit(c); draw(c); }));

// --------------------------------------------------------------- trophy ----
// the DIM crystal as a solid, spinning; drag to turn it
function makeTrophy(W) {
  const { THREE } = W, cv = $('#trophy');
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 100);
  cam.position.set(0, 3, 34); cam.lookAt(0, -.3, 0);
  const geo = W.crystalGeometry().toNonIndexed(), P = geo.attributes.position;
  const pal = ['#5B2A86', '#8A3AA6', '#7B2FBE', '#C21E6B', '#E5245E', '#EC4B40', '#F26A2E', '#F7941D', '#FDB913'];
  const col = new Float32Array(P.count * 3), c = new THREE.Color();
  for (let i = 0; i < P.count; i += 3) {
    const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3;
    c.set(pal[Math.min(8, Math.floor((1 - clamp((y + 6) / 11)) * 6 + Math.random() * 3))]); // purple top, amber bottom
    for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], (i + j) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .35, metalness: .15 }));
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 1), new THREE.LineBasicMaterial({ color: '#fff3fa', transparent: true, opacity: .35 })));
  scene.add(mesh, new THREE.HemisphereLight('#fff0fb', '#6a2a80', 3.6));
  const key = new THREE.DirectionalLight('#ffffff', 4.2); key.position.set(-6, 10, 12);
  const rim = new THREE.DirectionalLight('#ffb0d8', 3.6); rim.position.set(8, 2, -8);
  scene.add(key, rim);
  let drag = 0, dragV = 0, lx = null;
  cv.addEventListener('pointerdown', (e) => { lx = e.clientX; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (lx !== null) { dragV = (e.clientX - lx) * 0.01; lx = e.clientX; } });
  cv.addEventListener('pointerup', () => { lx = null; });
  const size = () => { const b = cv.getBoundingClientRect(); r.setSize(b.width, b.height, false); cam.aspect = b.width / Math.max(1, b.height); cam.updateProjectionMatrix(); };
  size(); addEventListener('resize', size);
  return (t, turn) => {
    drag += dragV; dragV *= 0.94;
    mesh.rotation.set(0, t * 0.45 + drag + turn, Math.sin(t * .7) * .08);
    mesh.position.y = Math.sin(t * 1.1) * .35;
    r.render(scene, cam);
  };
}

// ------------------------------------------------------------------ loop ----
const story = $('#story'), reveal = $('#reveal'), header = $('#header'), worldEl = $('#world');
const services = $$('#services li'), fws = $$('.fw'), awards = $('#awards');
let lastY = scrollY, vel = 0, counted = false, burst = false;

function frame(time) {
  requestAnimationFrame(frame);
  lenis?.raf(time);
  const vh = innerHeight;
  vel += (scrollY - lastY - vel) * 0.2;
  lastY = scrollY;

  const sr = story.getBoundingClientRect(), rr = reveal.getBoundingClientRect();
  const p = clamp(-sr.top / (sr.height - vh)) * 5;
  const inStory = sr.bottom > 0, inReveal = rr.top < vh;
  if (entered) setChapter(inStory && p < 4.62 ? Math.min(4, Math.floor(p)) : -1);
  if (entered && !burst && p > 4.5) { burst = true; sound.play('burst', 0.7); sound.play('shimmer-long', 0.35, 0.25); }
  if (p < 4.3) burst = false;
  story.classList.toggle('is-scrolled', p > 0.04);
  header.classList.toggle('is-ink', !(inStory && sr.bottom > 70) && !(inReveal && rr.top < 70));

  worldEl.style.visibility = inStory || inReveal ? 'visible' : 'hidden';
  if (world && (inStory || inReveal)) {
    world.setMode(inStory ? 'story' : 'reveal');
    world.setProgress(p);
    world.setGust(Math.min(1, Math.abs(vel) / 60));
    world.render(vel);
  }
  sound.update(inStory || inReveal ? 1 : 0, Math.abs(vel) / 50);
  if (inStory) return;

  // paragraph darkens word by word
  const pr = para.getBoundingClientRect(), on = Math.round(clamp((vh * .85 - pr.top) / (pr.height + vh * .3)) * fws.length);
  fws.forEach((w, i) => w.classList.toggle('on', i < on));

  // the service nearest the middle of the screen lights up
  let best = null, bd = 1e9;
  services.forEach((li) => { const b = li.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - vh / 2); if (d < bd) { bd = d; best = li; } });
  services.forEach((li) => li.classList.toggle('is-on', li === best));

  // film cards lean with scroll speed and settle out of the glitch
  const v = clamp(vel, -45, 45);
  cards.forEach((c) => {
    if (!c.visible) return;
    if (!REDUCED) c.cv.parentNode.style.transform = `perspective(1000px) rotateX(${(-v * .18).toFixed(2)}deg) scaleY(${(1 + Math.abs(v) * .0025).toFixed(4)})`;
    if (c.g > 0.01 || c.gT > 0) { c.g += (c.gT - c.g) * .09; if (!(time - (c.t || 0) < 55)) { c.t = time; draw(c); } }
    else if (c.g) { c.g = 0; draw(c); }
  });

  const ar = awards.getBoundingClientRect();
  if (!counted && ar.top < vh * .7) {
    counted = true;
    const t0 = performance.now();
    (function count(now) { const k = clamp((now - t0) / 2000); $('#awardCount').textContent = Math.round(150 * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(count); })(t0);
  }
  if (trophy && ar.top < vh && ar.bottom > 0) trophy(time / 1000, -ar.top * .002);

}
requestAnimationFrame(frame);
