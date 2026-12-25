// The camera and the film in it. One pass draws the world; the graphics chip smooths its edges; a little glow, a tone curve, done.
// No effect here looks at the previous frame, so nothing can smear, swim or wobble when the camera moves.
import * as THREE from 'three';
import { U, quarry, detail } from './matter.js';

export async function hdr(url) { // Radiance .hdr to half floats
  const b = new Uint8Array(await (await fetch(url)).arrayBuffer()); let p = 0, line = () => { let s = ''; while (b[p] !== 10) s += String.fromCharCode(b[p++]); p++; return s; }, l; while (!(l = line()).startsWith('-Y')); const [, h, , w] = l.split(' ').map(Number), px = new Uint16Array(w * h * 4), row = new Uint8Array(w * 4), hf = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < h; y++) { p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let n = b[p++]; if (n > 128) { n -= 128; const v = b[p++]; while (n--) row[x++ + c * w] = v; } else while (n--) row[x++ + c * w] = b[p++]; }
    for (let x = 0; x < w; x++) { const e = 2 ** (row[x + 3 * w] - 136), q = ((h - 1 - y) * w + x) * 4; for (let c = 0; c < 3; c++) px[q + c] = hf(Math.min(60000, row[x + c * w] * e)); px[q + 3] = 15360; } }
  const t = new THREE.DataTexture(px, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}

const PIXEL = `precision highp float; precision highp sampler2D; precision highp sampler3D; in vec2 u; out vec4 o; uniform vec2 px; float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); } `;
const AGX = `/* AgX: colours give way to white slowly, the way film does, so a hot orange stays believable */
    vec3 agx(vec3 c){ c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*max(c,1e-6); c=clamp((log2(c)+12.47393)/16.5,0.,1.); vec3 a=c*c,b=a*a; c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;
      float l=lum(c); c=pow(max(c,0.),vec3(1.62)); l=pow(l,1.62); c=l+1.12*(c-l); c=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c; return pow(clamp(c,0.,1.),vec3(2.2)); }`;
const SHADERS = {
  // the glow: shrink the picture four times, then add each size back on the way up
  sip: `uniform sampler2D tC; void main(){ vec4 s=vec4(0.); for(int i=0;i<4;i++){ vec3 c=min(textureLod(tC,u+(vec2(i&1,i>>1)*2.-1.)*px,0.).rgb,vec3(30.)); float w=1./(1.+lum(c)); s+=vec4(c*w,w); } o=vec4(s.rgb/s.a,1.); }`,
  down: `uniform sampler2D tC; void main(){ vec3 c=texture(tC,u).rgb*4.; for(int i=0;i<4;i++) c+=texture(tC,u+(vec2(i&1,i>>1)*2.-1.)*px).rgb; o=vec4(c/8.,1.); }`,
  up: `uniform sampler2D tC,tB; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 k=vec2(i&1,i>>1)*2.-1.; c+=texture(tC,u+k*px*.5).rgb*2.+texture(tC,u+vec2(k.x+k.y,k.x-k.y)*.5*px).rgb; } o=vec4(mix(texture(tB,u).rgb,c/12.,.62),1.); }`,
  film: `uniform sampler2D tC,tB; uniform sampler3D tL; uniform float uEx,uBloom; ${AGX}
    void main(){ vec3 c=mix(max(texture(tC,u).rgb,0.),texture(tB,u).rgb,uBloom); c=agx(c*uEx); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c=texture(tL,c*(31./32.)+.5/32.).rgb; vec2 q=u-.5; c*=1.-dot(q,q)*.3; o=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/200.,1.); }`,
  // a photograph: one more exposure averaged in
  add: `uniform sampler2D tC,tH; uniform float uK; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec3 c=clamp(texelFetch(tC,p,0).rgb,0.,24.); if(any(isnan(c))) c=vec3(0.); o=vec4(mix(texelFetch(tH,p,0).rgb,c,uK),1.); }`,
};
/** the grade: warm lamps, blue-green shade, a little more life in the middle. 32 steps a side. */
function lut(N = 32) { const d = new Uint8Array(N ** 3 * 4); let i = 0; const m = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { let c = [r, g, b].map((v) => v / (N - 1)); const l = c[0] * .2126 + c[1] * .7152 + c[2] * .0722, sat = Math.max(...c) - Math.min(...c), lo = 1 - sm(0, .5, l), hi = sm(.45, 1, l); c = c.map((v) => m(l, v, 1.16)); c = c.map((v, k) => v + lo * [-.006, .002, .016][k] * sm(0, .12, l) + hi * [.014, .004, -.016][k]); c = c.map((v) => { v = Math.min(1, Math.max(0, v)); return m(v, v * v * (3 - 2 * v), .38); }); for (const v of c) d[i++] = Math.round(Math.min(1, Math.max(0, v)) * 255); d[i++] = 255; }
  const t = new THREE.Data3DTexture(d, N, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }

const halton = (i, b) => { let f = 1, x = 0; for (i++; i; i = i / b | 0) { f /= b; x += f * (i % b); } return x; };

export class Film {
  constructor(canvas, lite) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', depth: false, stencil: false });
    r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; r.shadowMap.autoUpdate = false; r.setPixelRatio(1); r.autoClear = false; r.info.autoReset = false;
    this.lite = lite; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(28, 1, 1, 900); this.shift = [0, 0]; this.n = 0; this.shots = 0; this.scale = Math.min(globalThis.devicePixelRatio || 1, 1.5);
    this.screen = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), null); this.screen.frustumCulled = false; this.stage = new THREE.Scene().add(this.screen); this.flat = new THREE.Camera();
    this.mats = Object.fromEntries(Object.entries(SHADERS).map(([k, f]) => [k, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position; out vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: PIXEL + f, depthTest: false, depthWrite: false, uniforms: { px: { value: new THREE.Vector2() } } })]));
    U.uDetail.value = detail(256); quarry(r, lite ? 512 : 1024); this.lut = lut();
  }
  /** the picture inside the canvas can be smaller than the canvas, for slow machines */
  size(w, h, scale = this.scale) {
    this.css = [w, h]; this.scale = scale; const W = Math.max(2, Math.round(w * scale)), H = Math.max(2, Math.round(h * scale)); if (W === this.w && H === this.h) return;
    this.w = W; this.h = H; this.r.setSize(W, H, false); this.cam.aspect = W / H; this.targets?.forEach((t) => t.dispose()); this.acc?.forEach((t) => t.dispose()); this.acc = null;
    const T = (a, b, o) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.main = T(W, H, { depthBuffer: true, samples: 4 }); this.mirror = T(W * .4, H * .4, { depthBuffer: true }); this.glow = [4, 8, 16, 32].map((k) => [T(W / k, H / k), T(W / k, H / k)]); this.targets = [this.main, this.mirror, ...this.glow.flat()]; this.fresh = true;
  }
  pass(name, uniforms, to, from) { const m = this.mats[name]; for (const n in uniforms) (m.uniforms[n] ||= {}).value = uniforms[n]; m.uniforms.px.value.set(1 / from.width, 1 / from.height); this.screen.material = m; this.r.setRenderTarget(to); this.r.render(this.stage, this.flat); }
  /** the tank: the scene again, from under the water. Small things are left out; nobody can find them in a ripple */
  reflect(y, hide) {
    const { r, cam, scene } = this, c = this.under ||= new THREE.PerspectiveCamera(), flip = new THREE.Matrix4().makeScale(1, -1, 1), M = flip.clone(); M.elements[13] = 2 * y; c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false;
    c.matrixWorld.multiplyMatrices(M, cam.matrixWorld).multiply(flip); c.matrix.copy(c.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrix.elements[9] *= -1; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const off = scene.children.filter((m) => m.visible && (m === hide || m.userData.small)); for (const m of off) m.visible = false; U.uClip.value = y; r.setRenderTarget(this.mirror); r.clear(); r.render(scene, c); U.uClip.value = -99; for (const m of off) m.visible = true;
  }
  lens() { const P = this.cam.projectionMatrix; this.cam.updateProjectionMatrix(); P.elements[8] -= this.shift[0]; P.elements[9] -= this.shift[1]; return P; }
  /** depth first, colour second. Worth it on most graphics chips; some phones already do it in hardware, so main.js times both */
  depth() { const { r, scene, cam } = this, due = r.shadowMap.needsUpdate, all = scene.children.filter((m) => m.visible && m.material?.pre), was = all.map((m) => m.material), hide = scene.children.filter((m) => m.visible && m.material && !m.material.pre); r.shadowMap.needsUpdate = false; for (const m of hide) m.visible = false; for (const m of all) m.material = m.material.pre; r.render(scene, cam); all.forEach((m, i) => { m.material = was[i]; }); for (const m of hide) m.visible = true; r.shadowMap.needsUpdate = due; }
  /** glow, tone, screen */
  develop(o, src) {
    let s = src; this.glow.forEach(([d], i) => { this.pass(i ? 'down' : 'sip', { tC: s.texture }, d, s); s = d; });
    for (let i = this.glow.length - 2; i >= 0; i--) { this.pass('up', { tC: s.texture, tB: this.glow[i][0].texture }, this.glow[i][1], s); s = this.glow[i][1]; }
    this.pass('film', { tC: src.texture, tB: s.texture, tL: this.lut, uEx: o.exposure, uBloom: o.bloom }, null, src);
  }
  /** o: exposure, bloom, mirrorY (or null), water, shadows (has anything that throws one moved?) */
  frame(o) {
    const { r, cam, scene } = this; r.info.reset(); const P = this.lens(); cam.projectionMatrixInverse.copy(P).invert(); cam.updateMatrixWorld();
    this.owe ||= o.shadows; r.shadowMap.needsUpdate = this.owe && (this.fresh || this.n % 2 === 0); if (r.shadowMap.needsUpdate) this.owe = false;
    if (o.mirrorY != null && (this.fresh || this.n % 2 === 0)) this.reflect(o.mirrorY, o.water);
    r.setRenderTarget(this.main); r.clear(); if (this.once) this.depth(); r.render(scene, cam); this.calls = r.info.render.calls; this.tris = r.info.render.triangles; this.develop(o, this.main); this.n++; this.shots = 0; this.fresh = false;
  }
  /** Stand still and the view becomes a photograph: every call adds one exposure from another point on the lens, lit by another point of the sun or piece of sky, each with its own shadows. o.lights(i) points the lamp */
  expose(o) {
    const { r, cam, scene } = this, i = this.shots, home = cam.position.clone(); if (!this.acc) this.acc = [0, 1].map(() => new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
    U.uAcc.value = 1; U.uJ.value = i * .7549 % 1; o.lights(i); r.shadowMap.needsUpdate = true; const P = this.lens(), a = halton(i, 3) * 6.2832, k = Math.sqrt(halton(i, 2)) * o.aperture * o.focus / P.elements[5], x = Math.cos(a) * k, y = Math.sin(a) * k;
    cam.position.add(new THREE.Vector3(x, y, 0).applyQuaternion(cam.quaternion)); cam.updateMatrixWorld(); P.elements[8] += (halton(i, 5) - .5) * 2 / this.w - P.elements[0] * x / o.focus; P.elements[9] += (halton(i, 7) - .5) * 2 / this.h - P.elements[5] * y / o.focus; cam.projectionMatrixInverse.copy(P).invert();
    if (o.mirrorY != null) this.reflect(o.mirrorY, o.water); r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); const [A, B] = this.acc; this.pass('add', { tC: this.main.texture, tH: B.texture, uK: 1 / (i + 1) }, A, A); this.acc.reverse();
    cam.position.copy(home); cam.updateMatrixWorld(); U.uAcc.value = 0; o.done(); this.owe = true; if (i > 10) this.develop(o, A); return ++this.shots;
  }
}
