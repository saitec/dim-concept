// Liquid-glass carousel: an endless row of pictures seen through a WebGL lens that bends,
// splits colour at its rim and rings with light. Drag, flick, use the arrow keys, or click the
// middle picture to bring it forward. Ported to plain JS from the "Liquid Glass Carousel" on
// 21st.dev (@harshjadhavconnect), with page-friendly changes:
//   - vertical wheel and vertical swipes scroll the page; only sideways input moves the row
//   - the entry animation waits until the row first scrolls into view
//   - colours pass through untouched (no colour-space conversion), to match the page
//   - clicking anywhere while a picture is forward puts it back
//   - the ground is see-through, so the lake shows behind the pictures and through the lens
import * as THREE from 'three';
import { gsap } from 'gsap';

const LENS = {
  sizeX: 0.565, sizeY: 1, posX: 0.5, posY: 0.5, rotation: 65, zoom: 0, dispersion: 11, blur: 0,
  glow: 4.2, whiteGlow: 0.24, novaSize: 12, ring: 6, ringRadius: 0.49, ringWidth: 0.014,
  shimmerFreq: 12, shimmerSpeed: 3.5, shimmerDepth: 0.12, rimStart: 0.578, rimTangential: 0.6,
  rimFreq1: 2, rimFreq2: 1, rimLine: 1.4, rimLinePos: 0.488, rimLineWidth: 0.003, samples: 16,
};
const FOCUS = { cardDuration: 0.7, focusDuration: 0.9, cardEase: 'power4.out', focusEase: 'power3.out', stagger: 0.06, dropDist: 1.4, centerScale: 1.18, lensFade: 0.85 };
const ENTRY = { startH: 80, riseDuration: 1.0, stagger: 0.07, riseEase: 'power3.out', fromBelow: 0.9, growDelay: 0.25, growDuration: 2.15, growEase: 'expo.inOut', growStagger: 0.085, lensBloom: 1.4 };
const FX_KEYS = ['uDispersion', 'uRing', 'uRimLine', 'uRimTangential'];
const REPEATS = 4, CLICK_SLOP = 6, TOUCH_CLICK_SLOP = 12, FLICK_IDLE_MS = 90;

const VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uCenter;
uniform float uSizeX, uSizeY, uAspect, uZoom, uDispersion, uGlow, uWhiteGlow, uNovaSize, uRing, uRingRadius, uRingWidth;
uniform float uShimmer, uShimmerFreq, uShimmerSpeed, uShimmerDepth, uTime, uRimStart, uRimTangential, uRimFreq1, uRimFreq2;
uniform vec3 uRingColor;
uniform float uRimLine, uRimLinePos, uRimLineWidth, uRotation;
const int N = 16;
float seen;
vec3 lens(out float outA) {
  vec2 p = vUv - uCenter; p.x *= uAspect;
  float ca = cos(uRotation), sa = sin(uRotation);
  p = mat2(ca, -sa, sa, ca) * p;
  float dist = length(p / vec2(uSizeX, uSizeY));
  outA = 0.0;
  if (dist > 1.0) return vec3(0.0);
  float nd = clamp(dist, 0.0, 1.0);
  vec2 offset = vUv - uCenter;
  vec2 radial = normalize(offset + 1e-6), tangent = vec2(-radial.y, radial.x);
  float angle = atan(p.y, p.x);
  float rim = smoothstep(uRimStart, 1.0, nd);
  float wave = sin(angle * uRimFreq1) * 0.55 + sin(angle * uRimFreq2) * 0.25;
  vec2 base = uCenter + offset * (1.0 - uZoom * 0.3 * nd * nd) + tangent * wave * rim * (uSizeX + uSizeY) * 0.5 * uRimTangential;
  vec2 disp = offset * uDispersion * 0.004 * smoothstep(0.55, 1.0, nd);
  vec3 col = vec3(0.0), wsum = vec3(0.0);
  for (int i = 0; i < N; i++) {
    float t = float(i) / float(N - 1);
    vec4 q = texture2D(uTex, base + disp * (t - 0.5)); vec3 s = q.rgb; seen = max(seen, q.a);
    vec3 w = vec3(exp(-pow(t / 0.38, 2.0)), exp(-pow((t - 0.5) / 0.38, 2.0)), exp(-pow((t - 1.0) / 0.38, 2.0)));
    col += s * w; wsum += w;
  }
  col /= max(wsum, vec3(0.001));
  col *= mix(0.91, 1.0, smoothstep(0.0, 0.38, nd));
  float r2 = nd * nd * 0.25, gs = max(uNovaSize * uGlow * 0.003, 0.004);
  col += vec3((exp(-r2 / gs) + exp(-r2 / (gs * 7.0)) * 0.18) * uWhiteGlow * (uGlow / 17.0) * 1.15);
  float dC = nd * 0.5, rW = max(uRingWidth, 0.003);
  float ring = exp(-pow((dC - uRingRadius) / rW, 2.0)) * uRing * (uGlow / 17.0) * 1.8;
  if (uShimmer > 0.5) ring *= sin(angle * uShimmerFreq + uTime * uShimmerSpeed) * uShimmerDepth + (1.0 - uShimmerDepth);
  float aura = exp(-pow((dC - uRingRadius) / (rW * 6.0), 2.0)) * 0.28 * uRing * (uGlow / 17.0);
  col += uRingColor * (ring + aura);
  col += vec3(exp(-pow((dC - uRimLinePos) / max(uRimLineWidth, 0.0001), 2.0)) * uRimLine);
  outA = smoothstep(1.0, 0.93, dist);
  return col;
}
void main() {
  vec4 outc = texture2D(uTex, vUv);
  float a; seen = 0.0; vec3 c = lens(a), o = mix(outc.rgb, c, a);
  // see-through wherever there is no picture: light only adds its own brightness (premultiplied alpha)
  gl_FragColor = vec4(o, clamp(max(mix(outc.a, seen, a), max(o.r, max(o.g, o.b))), 0.0, 1.0));
}`;

const pad = (n) => String(n).padStart(2, '0');

/**
 * Mount a carousel in `root` (give it a height). Returns null without WebGL.
 * items: [{ src, title, href?, aspect }]
 * opts: { panelHeight, gap, background, ring, label, reduced, onActive(i), onFocus(open), onLost() }
 */
export function mountCarousel(root, items, opts = {}) {
  const { panelHeight = 450, gap = 14, background = 'transparent', ring = '#ff5fa2', label = 'Carousel', reduced = false } = opts;
  if (!items.length) return null;

  // overlay: title, counter, cursor, close, live region
  root.classList.add('lgc');
  root.tabIndex = 0;
  root.setAttribute('role', 'region');
  root.setAttribute('aria-roledescription', 'carousel');
  root.setAttribute('aria-label', label);
  root.innerHTML = `<div class="lgc__mount"></div>
    <p class="lgc__title"></p><a class="lgc__go" target="_blank" rel="noopener"></a>
    <p class="lgc__count"></p><div class="lgc__cursor" aria-hidden="true">View</div>
    <button class="lgc__close" type="button" aria-label="Put the picture back">Close</button>
    <p class="sr-only" aria-live="polite"></p>`;
  const mount = root.querySelector('.lgc__mount'), titleEl = root.querySelector('.lgc__title'), goEl = root.querySelector('.lgc__go');
  const countEl = root.querySelector('.lgc__count'), cursorEl = root.querySelector('.lgc__cursor'), closeEl = root.querySelector('.lgc__close');
  const liveEl = root.querySelector('[aria-live]');

  let W = Math.max(1, mount.clientWidth), H = Math.max(1, mount.clientHeight);
  const maxAspect = Math.max(...items.map((it) => it.aspect || 0.75));
  const panelHFor = () => Math.max(120, Math.min(panelHeight, Math.round(H * 0.56), Math.round((W * 0.8) / maxAspect)));
  let PANEL_H = panelHFor();
  const EASE = reduced ? 0.28 : 0.09, SNAP_EASE = reduced ? 0.22 : 0.05, WHEEL = 1.4, DRAG = 1.6, TOUCH_DRAG = 1, TOUCH_EASE = 0.22;
  const FRICTION = 0.865, SNAP_IDLE_MS = 120, SHRINK_MAX = 60, SHRINK_ATTACK = 0.25, SHRINK_DECAY = 0.06;

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { root.classList.add('lgc--flat'); return null; }
  let dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(new THREE.Color(0x000000), 0); renderer.domElement.style.background = background;
  const el = renderer.domElement;
  el.setAttribute('aria-hidden', 'true');
  mount.appendChild(el);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -100, 100);
  camera.position.z = 10;

  const loader = new THREE.TextureLoader();
  const sources = items.map((it) => {
    const s = { tex: null, aspect: it.aspect || 0.75 };
    loader.load(it.src, (tex) => {
      tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      s.tex = tex;
    });
    return s;
  });
  const slotWidth = (i) => sources[i].aspect * PANEL_H + gap;
  let offsets = [], totalWidth = 0;
  function recompute() {
    offsets = []; let acc = 0;
    for (let i = 0; i < sources.length; i++) { offsets.push(acc); acc += slotWidth(i); }
    totalWidth = acc;
  }
  recompute();
  const slotCenter = (i) => offsets[i] + slotWidth(i) / 2 - gap / 2;
  const centerForIndex = (idx) => {
    const n = sources.length, loop = Math.floor(idx / n), s = ((idx % n) + n) % n;
    return slotCenter(s) + loop * totalWidth;
  };
  function nearest(value, wrapped) {
    let best = 0, bestD = Infinity;
    for (let i = 0; i < sources.length; i++) {
      const c = slotCenter(i), k = Math.round((value - c) / totalWidth), d = Math.abs(c + k * totalWidth - value);
      if (d < bestD) { bestD = d; best = wrapped ? i : i + k * sources.length; }
    }
    return best;
  }

  const pool = [];
  for (let r = 0; r < REPEATS; r++) for (let i = 0; i < sources.length; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.visible = false; scene.add(mesh);
    pool.push({ mesh, mat, srcIndex: i, bound: false });
  }

  let scroll = centerForIndex(0), target = scroll, velocity = 0, prevScroll = scroll, energy = 0;
  let pendingFocus = null, lastInput = performance.now(), snapped = false, lastCenter = -1;

  const rt = new THREE.WebGLRenderTarget(W * dpr, H * dpr);
  const lensScene = new THREE.Scene(), lensCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const U = {
    uTex: { value: rt.texture }, uCenter: { value: new THREE.Vector2(LENS.posX, LENS.posY) },
    uSizeX: { value: LENS.sizeX }, uSizeY: { value: LENS.sizeY }, uAspect: { value: W / H }, uZoom: { value: LENS.zoom },
    uDispersion: { value: LENS.dispersion }, uGlow: { value: LENS.glow }, uWhiteGlow: { value: LENS.whiteGlow },
    uNovaSize: { value: LENS.novaSize }, uRing: { value: LENS.ring }, uRingRadius: { value: LENS.ringRadius }, uRingWidth: { value: LENS.ringWidth },
    uShimmer: { value: reduced ? 0 : 1 }, uShimmerFreq: { value: LENS.shimmerFreq }, uShimmerSpeed: { value: LENS.shimmerSpeed },
    uShimmerDepth: { value: LENS.shimmerDepth }, uTime: { value: 0 }, uRimStart: { value: LENS.rimStart },
    uRimTangential: { value: LENS.rimTangential }, uRimFreq1: { value: LENS.rimFreq1 }, uRimFreq2: { value: LENS.rimFreq2 },
    uRingColor: { value: new THREE.Color(ring) }, uRimLine: { value: LENS.rimLine }, uRimLinePos: { value: LENS.rimLinePos },
    uRimLineWidth: { value: LENS.rimLineWidth }, uRotation: { value: THREE.MathUtils.degToRad(LENS.rotation) },
  };
  const lensMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG });
  const lensQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lensMat);
  lensScene.add(lensQuad);
  const fxFull = Object.fromEntries(FX_KEYS.map((k) => [k, U[k].value]));

  const entryOn = !reduced;
  const focus = { active: false, srcIndex: -1, poolIdx: -1, lensFx: entryOn ? 0 : 1, anim: null };
  const drop = new Array(pool.length).fill(0);
  const lastX = new Array(pool.length);
  const pEntry = new Array(pool.length).fill(entryOn ? 0 : 1);
  const grow = new Array(pool.length).fill(entryOn ? 0 : 1);
  let focusScale = 1, entryActive = entryOn, entrySettled = false, entryPlayed = !entryOn, entryAnim = null;
  let rects = [], centered = null;

  function layout() {
    rects = []; centered = null;
    let cd = Infinity;
    const half = W / 2, buffer = PANEL_H, n = sources.length, midRep = Math.floor(REPEATS / 2);
    const inEntry = entryActive || entrySettled, cSrc = nearest(scroll, true);
    pool.forEach((p, idx) => {
      const rep = Math.floor(idx / n), i = p.srcIndex, src = sources[i];
      let x = slotCenter(i) - scroll;
      x = ((x % totalWidth) + totalWidth) % totalWidth;
      x += (rep - midRep) * totalWidth;
      if (x > half + totalWidth) x -= totalWidth * REPEATS;
      const cx = x;
      if (!inEntry && (cx < -half - buffer || cx > half + buffer)) { p.mesh.visible = false; lastX[idx] = undefined; return; }
      lastX[idx] = cx;
      const shrink = 1 - 0.25 * energy, h = PANEL_H * shrink, w = src.aspect * PANEL_H * shrink;
      if (src.tex && !p.bound) { p.mat.map = src.tex; p.mat.color.set(0xffffff); p.mat.needsUpdate = true; p.bound = true; }
      let y = 0, dw = w, dh = h;
      const isFocused = focus.active && focus.poolIdx === idx;
      if (isFocused) { dw = w * focusScale; dh = h * focusScale; } else if (drop[idx] > 0) y = -drop[idx] * H * FOCUS.dropDist;
      p.mesh.visible = true;
      let fx = cx, fy = y, fw = dw, fh = dh;
      if (inEntry) {
        if (rep !== midRep) { p.mesh.visible = false; lastX[idx] = undefined; return; }
        fh = ENTRY.startH + (dh - ENTRY.startH) * grow[idx]; fw = fh * src.aspect;
        let di = i - cSrc;
        if (di > n / 2) di -= n; if (di < -n / 2) di += n;
        const slotH = (s) => ENTRY.startH + (PANEL_H - ENTRY.startH) * grow[midRep * n + s];
        let off = 0;
        const step = di > 0 ? 1 : -1;
        for (let k = 0; k < Math.abs(di); k++) {
          const sa = (((cSrc + k * step) % n) + n) % n, sb = (((cSrc + (k + 1) * step) % n) + n) % n;
          off += step * ((sources[sa].aspect * slotH(sa) + sources[sb].aspect * slotH(sb)) / 2 + gap);
        }
        fx = off;
        if (fx < -half - buffer || fx > half + buffer) { p.mesh.visible = false; lastX[idx] = undefined; return; }
        const below = -H * ENTRY.fromBelow;
        fy = below + (y - below) * pEntry[idx];
      }
      p.mesh.position.set(fx, fy, 0);
      p.mesh.scale.set(fw, fh, 1);
      const sx = cx + W / 2, sy = H / 2 - y;
      rects.push({ left: sx - dw / 2, right: sx + dw / 2, top: sy - dh / 2, bottom: sy + dh / 2, idx, srcIndex: i, cx });
      if (Math.abs(cx) < cd) { cd = Math.abs(cx); centered = { srcIndex: i, idx }; }
    });
  }
  const hitAt = (x, y) => rects.find((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) || null;
  const local = (e) => { const b = el.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };

  // ---- pointer, wheel, cursor
  let dragging = false, dragId = null, dragLastX = 0, dragDist = 0, dragVel = 0, dragT = 0, suppressClick = false, dragType = 'mouse';
  let px = NaN, py = NaN, inside = false, overPanel = false;
  gsap.set(cursorEl, { xPercent: 20, yPercent: 30, scale: 0, autoAlpha: 0 });
  const moveX = gsap.quickTo(cursorEl, 'x', { duration: 0.5, ease: 'power3.out' });
  const moveY = gsap.quickTo(cursorEl, 'y', { duration: 0.5, ease: 'power3.out' });
  const locked = () => focus.active || entryActive || entrySettled;
  function setView(on) {
    if (locked() || dragging) on = false;
    el.style.cursor = focus.active ? 'zoom-out' : dragging ? 'grabbing' : on ? 'grab' : '';
    if (on === overPanel) return;
    overPanel = on;
    gsap.killTweensOf(cursorEl, 'scale,autoAlpha');
    gsap.to(cursorEl, { scale: on ? 1 : 0, autoAlpha: on ? 1 : 0, duration: on ? 0.35 : 0.25, ease: on ? 'power3.out' : 'power3.in' });
  }
  function onWheel(e) {
    // sideways scroll moves the row; up and down belong to the page
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || locked()) return;
    e.preventDefault();
    pendingFocus = null; target += e.deltaX * WHEEL; lastInput = performance.now(); snapped = false;
  }
  function onDown(e) {
    suppressClick = false;
    if (locked() || dragging || (e.button !== 0 && e.pointerType === 'mouse')) return;
    dragging = true; dragId = e.pointerId; dragType = e.pointerType || 'mouse';
    try { el.setPointerCapture(e.pointerId); } catch {}
    const p = local(e);
    dragLastX = px = p.x; py = p.y; dragDist = 0; dragVel = 0; dragT = lastInput = performance.now();
    setView(false); velocity = 0; pendingFocus = null; snapped = false;
  }
  function onMove(e) {
    const p = local(e);
    if (dragging && e.pointerId === dragId) {
      const sens = dragType === 'mouse' ? DRAG : TOUCH_DRAG, dx = p.x - dragLastX;
      dragLastX = p.x; dragDist += Math.abs(dx); target -= dx * sens;
      dragVel = dragVel * 0.6 - dx * sens * 0.4; dragT = lastInput = performance.now(); snapped = false;
    }
    px = p.x; py = p.y; inside = true;
    if (e.pointerType !== 'mouse') return;
    moveX(p.x); moveY(p.y);
    setView(!focus.active && !!hitAt(p.x, p.y));
  }
  function onUp(e) {
    if (!dragging || (e && dragId !== null && e.pointerId !== dragId)) return;
    dragging = false;
    try { el.releasePointerCapture(dragId); } catch {}
    dragId = null;
    velocity = performance.now() - dragT > FLICK_IDLE_MS ? 0 : dragVel;
    dragVel = 0; lastInput = performance.now(); snapped = false;
    suppressClick = dragDist > (dragType === 'mouse' ? CLICK_SLOP : TOUCH_CLICK_SLOP);
    setView(dragType === 'mouse' && !!hitAt(px, py));
  }
  function onClick(e) {
    if (suppressClick) { suppressClick = false; return; }
    if (focus.active) { closeFocus(); return; }
    if (locked()) return;
    const p = local(e), hit = hitAt(p.x, p.y);
    if (!hit) return;
    if (centered && hit.idx === centered.idx) { pendingFocus = null; openFocus(); return; }
    velocity = 0; target = centerForIndex(nearest(scroll + hit.cx)); snapped = true;
    pendingFocus = { srcIndex: hit.srcIndex }; setView(false);
  }
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('pointerleave', () => { inside = false; setView(false); });
  el.addEventListener('click', onClick);

  // ---- focus: the middle picture comes forward, the rest drop away
  function ranked(list, far) {
    let rank = 0, prev = -1;
    return list.sort((a, b) => (far ? b.d - a.d : a.d - b.d)).map((o) => {
      if (prev >= 0 && Math.abs(o.d - prev) > 1) rank++;
      prev = o.d; return { idx: o.idx, rank };
    });
  }
  function openFocus() {
    if (focus.active || !centered || !sources[centered.srcIndex].tex) return;
    focus.active = true; focus.srcIndex = centered.srcIndex; focus.poolIdx = centered.idx;
    target = centerForIndex(nearest(scroll));
    const fx = lastX[focus.poolIdx] || 0;
    const others = ranked(pool.map((_, idx) => ({ idx, x: lastX[idx] })).filter((o) => o.idx !== focus.poolIdx && o.x !== undefined)
      .map((o) => ({ idx: o.idx, d: Math.abs(o.x - fx) })), false);
    focus.anim?.kill();
    const sp = { v: focusScale }, tl = gsap.timeline();
    tl.to(focus, { lensFx: 0, duration: FOCUS.lensFade, ease: 'power3.out' }, 0);
    tl.to(sp, { v: FOCUS.centerScale, duration: FOCUS.focusDuration, ease: FOCUS.focusEase, onUpdate: () => { focusScale = sp.v; } }, 0);
    others.forEach((o) => tl.to(drop, { [o.idx]: 1, duration: FOCUS.cardDuration, ease: FOCUS.cardEase }, o.rank * FOCUS.stagger));
    focus.anim = tl; setView(false); setFocused(true);
  }
  function closeFocus() {
    if (!focus.active) return;
    focus.anim?.kill();
    const fx = lastX[focus.poolIdx] || 0;
    const others = ranked(pool.map((_, idx) => ({ idx, x: lastX[idx] })).filter((o) => o.x !== undefined && drop[o.idx] > 0)
      .map((o) => ({ idx: o.idx, d: Math.abs(o.x - fx) })), true);
    setFocused(false);
    const sp = { v: focusScale };
    const tl = gsap.timeline({ onComplete: () => { focus.active = false; focus.srcIndex = -1; setView(false); } });
    tl.to(focus, { lensFx: 1, duration: FOCUS.lensFade * 0.8, ease: 'power3.inOut' }, 0);
    tl.to(sp, { v: 1, duration: FOCUS.focusDuration * 0.85, ease: FOCUS.focusEase, onUpdate: () => { focusScale = sp.v; } }, 0);
    others.forEach((o) => tl.to(drop, { [o.idx]: 0, duration: FOCUS.cardDuration * 0.85, ease: FOCUS.cardEase }, o.rank * FOCUS.stagger * 0.7));
    focus.anim = tl;
  }

  // ---- entry: thin slivers rise from below, then grow into full pictures
  function playEntry() {
    if (entryPlayed) return;
    entryPlayed = true;
    target = scroll = centerForIndex(nearest(scroll)); velocity = 0; snapped = true;
    layout();
    const visible = []; lastX.forEach((x, k) => { if (x !== undefined) visible.push(k); });
    const tl = gsap.timeline({ delay: 0.2 }), spread = ENTRY.stagger * Math.max(visible.length - 1, 1);
    let riseEnd = 0;
    visible.forEach((idx) => {
      const at = Math.random() * spread; riseEnd = Math.max(riseEnd, at + ENTRY.riseDuration);
      tl.to(pEntry, { [idx]: 1, duration: ENTRY.riseDuration, ease: ENTRY.riseEase }, at);
    });
    tl.call(() => { entryActive = false; entrySettled = true; }, [], riseEnd);
    const n = sources.length, c = nearest(scroll, true), midRep = Math.floor(REPEATS / 2);
    const list = [];
    let maxRank = 0;
    lastX.forEach((x, k) => {
      if (x === undefined || Math.floor(k / n) !== midRep) return;
      let di = (k % n) - c; if (di > n / 2) di -= n; if (di < -n / 2) di += n;
      maxRank = Math.max(maxRank, Math.abs(di)); list.push({ idx: k, r: Math.abs(di) });
    });
    const start = riseEnd + ENTRY.growDelay;
    let end = start;
    tl.to(focus, { lensFx: 1, duration: ENTRY.lensBloom, ease: 'power2.inOut' }, start);
    list.forEach((o) => {
      const at = start + (maxRank - o.r) * ENTRY.growStagger; end = Math.max(end, at + ENTRY.growDuration);
      tl.to(grow, { [o.idx]: 1, duration: ENTRY.growDuration, ease: ENTRY.growEase }, at);
    });
    tl.call(() => { entrySettled = false; grow.fill(1); pEntry.fill(1); root.classList.add('is-ready'); }, [], end);
    entryAnim = tl;
  }
  if (!entryOn) root.classList.add('is-ready');

  function step(dir) {
    if (locked()) return;
    velocity = 0; pendingFocus = null; target = centerForIndex(nearest(target) + dir); snapped = true; lastInput = performance.now();   // from the target, so quick presses add up
  }

  // ---- text over the canvas
  function setActive(i) {
    const it = items[i];
    titleEl.textContent = it.title;
    countEl.textContent = `${pad(i + 1)}/${pad(items.length)}`;
    liveEl.textContent = `${it.title}, ${i + 1} of ${items.length}`;
    if (it.href) { goEl.href = it.href; goEl.textContent = opts.goLabel || 'Open'; }
    opts.onActive?.(i);
  }
  function setFocused(on) {
    root.classList.toggle('is-focused', on);
    closeEl.tabIndex = on ? 0 : -1;
    goEl.tabIndex = on && items[focus.srcIndex]?.href ? 0 : -1;
    root.classList.toggle('has-go', on && !!items[focus.srcIndex]?.href);
    opts.onFocus?.(on);
  }
  closeEl.addEventListener('click', closeFocus);
  closeEl.tabIndex = -1; goEl.tabIndex = -1;
  root.addEventListener('keydown', (e) => {
    if (e.target !== root) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'Escape') closeFocus();
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); focus.active ? closeFocus() : openFocus(); }
  });

  // ---- frame
  let raf = 0, visible = false, alive = true;
  function tick() {
    raf = 0;
    if (!alive || !visible || document.hidden) return;
    if (!dragging) {
      target += velocity; velocity *= FRICTION;
      if (Math.abs(velocity) < 0.05) velocity = 0;
      if (!snapped && !focus.active && performance.now() - lastInput > SNAP_IDLE_MS) { target = centerForIndex(nearest(scroll)); snapped = true; }
    }
    const follow = dragging && dragType !== 'mouse' ? TOUCH_EASE : snapped && !pendingFocus ? SNAP_EASE : EASE;
    scroll += (target - scroll) * follow;
    const ci = nearest(scroll, true);
    if (ci !== lastCenter) { lastCenter = ci; setActive(ci); }
    const speed = scroll - prevScroll; prevScroll = scroll;
    const norm = Math.min(1, Math.abs(speed) / SHRINK_MAX);
    energy += (norm - energy) * (norm > energy ? SHRINK_ATTACK : SHRINK_DECAY);
    layout();
    if (inside && !Number.isNaN(px) && !focus.active) setView(!!hitAt(px, py));
    if (pendingFocus && !focus.active && Math.abs(target - scroll) < 0.5) {
      const pf = pendingFocus; pendingFocus = null;
      if (centered && centered.srcIndex === pf.srcIndex) openFocus();
    }
    U.uAspect.value = W / H;
    U.uTime.value = performance.now() * 0.001;
    for (const k of FX_KEYS) U[k].value = fxFull[k] * focus.lensFx;
    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.render(lensScene, lensCam);
    raf = requestAnimationFrame(tick);
  }
  const start = () => { if (alive && !raf && visible) raf = requestAnimationFrame(tick); };

  function resize() {
    W = Math.max(1, mount.clientWidth); H = Math.max(1, mount.clientHeight);
    PANEL_H = panelHFor(); recompute();
    renderer.setSize(W, H);
    Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 }); camera.updateProjectionMatrix();
    dpr = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(dpr);
    rt.setSize(W * dpr, H * dpr);
    target = scroll = centerForIndex(nearest(scroll));
  }
  const ro = new ResizeObserver(resize); ro.observe(mount);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && e.intersectionRatio > 0.35) playEntry();
    start();
  }, { threshold: [0, 0.35] });
  io.observe(root);
  document.addEventListener('visibilitychange', start);
  el.addEventListener('webglcontextlost', (e) => { e.preventDefault(); alive = false; root.classList.add('lgc--flat'); opts.onLost?.(); });

  setActive(0); lastCenter = 0;   // so the first frame doesn't announce item 0 a second time
  return { next: () => step(1), previous: () => step(-1), closeFocus };
}
