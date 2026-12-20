// The world: a dusk lake in a violet meadow (grass, reeds, wildflowers), a ring of stones, glowing shards,
// fireflies and petals, and a sculpture of ~22k beads that starts as the DIM
// crystal and turns into a new shape each chapter. The camera orbits it as you
// scroll, then flies into it. Everything goes through bloom and a lens pass
// (colour split, vignette, grain, fade to the page colour).
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

THREE.ColorManagement.enabled = false; // colours are authored straight in sRGB
export { THREE };

const FOG = new THREE.Color('#d9b3e3');
const PAGE = new THREE.Vector3(0.973, 0.945, 0.957); // --bg, so the fade meets the page
const S = new THREE.Vector3(0, 9.5, -30);            // where the sculpture floats
const LAKE = { cx: 0, cz: -24, rx: 64, rz: 27 };
const BEADS = [['#7B2FBE', 3.2], ['#9D4EDD', 3], ['#B66BF0', 2.4], ['#E5245E', 1.6], ['#F45C9C', 2.6],
  ['#F78FC9', 1.6], ['#F7941D', .35], ['#FFE9F6', 2.2], ['#D8A6FF', 1.8]];

// Camera stops, one per chapter, as an orbit around the sculpture:
// a = angle (deg, 0 = in front), r = distance, h = camera height,
// x = look-target offset sideways (negative puts the sculpture right of the text), y = up/down.
const KEYS = [
  { a: 0, r: 34, h: 2.6, x: -10, y: -1 },   // crystal
  { a: -38, r: 36, h: 4.2, x: -11, y: 0 },  // cube
  { a: 32, r: 33, h: 2, x: -11, y: 1 },     // heart, from below
  { a: -14, r: 28, h: 7, x: -10, y: -.5 },  // sphere, high
  { a: 0, r: 27, h: 1.3, x: 0, y: -1.5 },   // ring, centred and low
  { a: 0, r: 3.5, h: 9.5, x: 0, y: 0 },     // into the beads
];
const REVEAL = { a: 22, r: 50, h: 3.6, x: 0, y: -6 };   // last screen: up on the meadow, looking over the flowers to the lake

const ss = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
function lakeD(x, z) { const dx = (x - LAKE.cx) / LAKE.rx, dz = (z - LAKE.cz) / LAKE.rz; return Math.sqrt(dx * dx + dz * dz); }
function heightAt(x, z) {
  const d = lakeD(x, z);
  let h = ss(0.86, 1.25, d) * 1.25 - 0.8;
  h += vnoise(x * 0.035, z * 0.035) * 1.4 * ss(1.0, 1.5, d);
  h += vnoise(x * 0.14, z * 0.14) * 0.22;
  h += ss(60, 170, -z) * 9 * (0.55 + 0.45 * vnoise(x * 0.012, 3.1));
  h += ss(90, 150, Math.abs(x)) * 6;
  return h;
}

// camera stop (possibly between two keys) -> position and look target
const UP = new THREE.Vector3(0, 1, 0), _f = new THREE.Vector3(), _r = new THREE.Vector3();
function stopAt(p) {
  const n = KEYS.length - 1, q = Math.min(n, Math.max(0, p)), i = Math.min(n - 1, Math.floor(q));
  const t = ss(0.15, 0.9, q - i), A = KEYS[i], B = KEYS[i + 1], o = {};
  for (const k in A) o[k] = A[k] + (B[k] - A[k]) * t;
  return o;
}
function place(s, pos, tgt, mobile) {
  const ang = THREE.MathUtils.degToRad(s.a);
  pos.set(S.x + Math.sin(ang) * s.r, s.h, S.z + Math.cos(ang) * s.r);
  _f.subVectors(S, pos).normalize();
  _r.crossVectors(_f, UP).normalize();
  tgt.copy(S).addScaledVector(_r, mobile ? 0 : s.x).addScaledVector(UP, mobile ? s.y - 3.5 : s.y);
}
// sample the whole camera path once, so grass and rocks keep out of the lens
const PATH = [];
for (let p = 0; p <= 4.4; p += 0.05) { const v = new THREE.Vector3(); place(stopAt(p), v, new THREE.Vector3(), false); PATH.push(v); }
{ const v = new THREE.Vector3(); place(REVEAL, v, new THREE.Vector3(), false); PATH.push(v); }
const nearPath = (x, z) => PATH.reduce((m, v) => Math.min(m, (x - v.x) ** 2 + (z - v.z) ** 2), 1e9);

// the DIM mark as a solid: faceted shards fanning up from one point (the first sculpture shape)
export function crystalGeometry() {
  const parts = [];
  const shard = (r, up, dn, sides, rx, rz, x, y, z) => {
    const g = new THREE.LatheGeometry([new THREE.Vector2(0, -dn), new THREE.Vector2(r, 0), new THREE.Vector2(r * .55, up * .55), new THREE.Vector2(0, up)], sides);
    g.rotateZ(rz); g.rotateX(rx); g.translate(x, y, z);
    const g2 = g.toNonIndexed(); g2.deleteAttribute('uv'); g2.deleteAttribute('normal');
    parts.push(g2);
  };
  shard(2.4, 4.6, 5.8, 6, 0, 0, 0, 0, 0);
  shard(1.6, 3.6, 2.4, 5, .25, .55, -2.4, 1.6, .4);
  shard(1.5, 3.4, 2.2, 5, -.2, -.6, 2.5, 1.3, -.3);
  shard(1.1, 2.6, 1.6, 5, .5, .95, -3.4, -.4, .8);
  shard(1.0, 2.4, 1.5, 5, -.4, -1.0, 3.3, -.6, .5);
  const m = mergeGeometries(parts);
  m.computeVertexNormals();
  return m;
}

function heartGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -3.2);
  s.bezierCurveTo(-1.2, -2, -4.6, -.6, -4.6, 1.6);
  s.bezierCurveTo(-4.6, 3.6, -2.6, 4.6, -1.3, 4.3);
  s.bezierCurveTo(-.6, 4.1, -.1, 3.6, 0, 3.0);
  s.bezierCurveTo(.1, 3.6, .6, 4.1, 1.3, 4.3);
  s.bezierCurveTo(2.6, 4.6, 4.6, 3.6, 4.6, 1.6);
  s.bezierCurveTo(4.6, -.6, 1.2, -2, 0, -3.2);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelThickness: 1.1, bevelSize: .9, bevelSegments: 6, curveSegments: 24 });
  g.center(); g.scale(1.12, 1.12, 1.12);
  return g;
}

function sampleSurface(geo, n, sink) {
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
  const out = new Float32Array(n * 3), v = new THREE.Vector3(), nr = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    sampler.sample(v, nr);
    const k = -Math.random() * sink;
    out.set([v.x + nr.x * k, v.y + nr.y * k, v.z + nr.z * k], i * 3);
  }
  return out;
}

// round, lit beads drawn as points (shared by the sculpture and its halo)
const BEAD_FRAG = /* glsl */`
  uniform float uGlow; varying vec3 vColor; varying float vAlpha;
  void main(){
    vec2 c = gl_PointCoord * 2. - 1.; c.y = -c.y;
    float r = dot(c, c); if (r > 1.) discard;
    vec3 n = vec3(c, sqrt(1. - r));
    float diff = max(dot(n, normalize(vec3(-.35, .55, .75))), 0.);
    float spec = pow(max(dot(n, normalize(vec3(-.25, .45, .85))), 0.), 24.);
    vec3 col = vColor * (.45 + .7 * diff) + spec * (.9 + uGlow) + vColor * pow(1. - n.z, 3.) * .5;
    gl_FragColor = vec4(col * (1. + uGlow), vAlpha * (1. - smoothstep(.8, 1., r)));
  }`;

// ============================================================================
export class World {
  constructor(canvas) {
    this.mobile = window.matchMedia('(max-width: 900px)').matches;
    const q = this.mobile ? 0.45 : 1;
    this.progress = 0;
    this.mode = 'story';
    this.mouse = new THREE.Vector2();
    this.mouseS = new THREE.Vector2();
    this.clock = new THREE.Clock();
    this.uTime = { value: 0 };
    this.uProj = { value: 900 }; // pixels per world unit at distance 1, for point sizes
    this.kick = 0;               // lens pulse on chapter change
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.dream = false; this.dreamK = 0; this.orbit = 0;   // dream mode: the camera drifts on its own
    this.lost = false;
    // reused every frame (no allocation in render)
    this._tp = new THREE.Vector3(); this._tt = new THREE.Vector3(); this._hit = new THREE.Vector3(); this._dir = new THREE.Vector3();
    this._ray = new THREE.Raycaster(); this._plane = new THREE.Plane();

    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, this.mobile ? 1.5 : 1.6));
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.setClearColor(FOG);
    // a lost GPU context leaves a frozen frame: say so, and let the page fall back to the gradient
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.onLost?.(); });
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(FOG, 45, 240);
    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 900);
    this.camPos = new THREE.Vector3(); this.camTgt = new THREE.Vector3();
    place(KEYS[0], this.camPos, this.camTgt, this.mobile);

    this.scene.add(new THREE.HemisphereLight('#efe2ff', '#6a3388', 3.1));
    const sun = new THREE.DirectionalLight('#ffd9e8', 2.6); sun.position.set(40, 50, -80); this.scene.add(sun);
    const fill = new THREE.DirectionalLight('#c9b2ff', 1.6); fill.position.set(-30, 20, 40); this.scene.add(fill);

    this.sky(); this.terrain(); this.water(); this.rocks(); this.shards();
    this.meadow(Math.round(150000 * q)); this.sculpture(Math.round(22000 * (this.mobile ? .45 : 1)));
    this.petals(Math.round(1600 * q)); this.fireflies(Math.round(520 * q));
    this.post();

    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('pointermove', (e) => this.mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)));
  }

  sky() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: this.uTime },
      vertexShader: /* glsl */`varying vec3 vDir;
        void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
      fragmentShader: /* glsl */`uniform float uTime; varying vec3 vDir;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n(p); p*=2.03; a*=.5; } return v; }
        void main(){
          vec3 d = normalize(vDir); float y = d.y;
          vec3 col = mix(vec3(.99,.80,.84), vec3(.80,.69,.95), smoothstep(-.02,.22,y));
          col = mix(col, vec3(.55,.47,.88), smoothstep(.22,.85,y));
          float s = max(dot(d, normalize(vec3(.42,.06,-1.))), 0.);
          col += vec3(1.,.72,.52) * pow(s, 6.) * .32 + vec3(1.,.9,.85) * pow(s, 260.) * 1.5; // sun disk blooms
          vec2 uv = d.xz / (max(y, .02) + .18) + vec2(uTime * .006, uTime * .002);
          float c = fbm(uv * .9 + fbm(uv * 1.7) * .6);
          float cl = smoothstep(.48, .82, c) * smoothstep(.0, .2, y) * (1. - smoothstep(.55,.95,y));
          col = mix(col, mix(vec3(.96,.66,.86), vec3(1.,.86,.92), smoothstep(.6,.9,c)), cl * .62);
          col = mix(col, vec3(.85,.70,.89), smoothstep(.0,-.2,y));
          gl_FragColor = vec4(col, 1.);
        }`,
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), mat);
    m.frustumCulled = false;
    this.scene.add(m);
  }

  terrain() {
    const seg = this.mobile ? 140 : 220;
    const geo = new THREE.PlaneGeometry(520, 520, seg, seg);
    geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -90);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
    const lo = new THREE.Color('#4a1a6c'), hi = new THREE.Color('#6e2c94'), sand = new THREE.Color('#b59bbf'), hill = new THREE.Color('#7d4f9c');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = heightAt(x, z);
      pos.setY(i, y);
      c.copy(lo).lerp(hi, 0.5 + 0.5 * vnoise(x * .05, z * .05)).lerp(sand, 1 - ss(0.05, 0.5, y)).lerp(hill, ss(4, 10, y));
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    this.scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  }

  water() {
    const shader = {
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: this.uTime, fogColor: { value: FOG } },
      vertexShader: /* glsl */`uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; varying float vDepth;
        void main(){ vUv = textureMatrix * vec4(position,1.); vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz;
          vec4 mv = viewMatrix * w; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */`uniform vec3 color; uniform sampler2D tDiffuse; uniform float uTime; uniform vec3 fogColor;
        varying vec4 vUv; varying vec3 vW; varying float vDepth;
        void main(){
          vec2 d = vec2(sin(vW.x*.55 + uTime*.9) + sin(vW.z*1.25 - uTime*1.2) * .6,
                        cos(vW.z*.8 + uTime*.7) + sin(vW.x*1.6 + vW.z*.3 + uTime*.5) * .5) * .0045;
          vec4 uv = vUv; uv.xy += d * uv.w;
          vec3 col = mix(texture2DProj(tDiffuse, uv).rgb, color, .28);
          col += smoothstep(.985, 1., sin(vW.x*2.1 + vW.z*3.3 + uTime*1.3) * sin(vW.z*1.7 - uTime)) * .5; // glints bloom
          gl_FragColor = vec4(mix(col, fogColor, smoothstep(45., 240., vDepth)), 1.);
        }`,
    };
    const k = this.mobile ? .35 : .5;
    this.mirror = new Reflector(new THREE.PlaneGeometry(260, 140), {
      textureWidth: innerWidth * k, textureHeight: innerHeight * k, color: new THREE.Color('#ad98d6'), shader, clipBias: 0.003,
    });
    this.mirror.rotation.x = -Math.PI / 2;
    this.mirror.position.set(0, 0, LAKE.cz);
    this.scene.add(this.mirror);
  }

  rocks() {
    const mat = new THREE.MeshLambertMaterial({ color: '#8a7795', flatShading: true });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), tint = new THREE.Color();
    for (let v = 0; v < 6; v++) {
      const g = new THREE.IcosahedronGeometry(1, v % 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + vnoise(x * 2 + v * 7, z * 2 + y) * 0.28;
        p.setXYZ(i, x * k, y * k + (y > 0 ? 0.15 : 0), z * k);
      }
      g.computeVertexNormals();
      const per = this.mobile ? 13 : 22, inst = new THREE.InstancedMesh(g, mat, per);
      for (let i = 0; i < per;) {
        const a = Math.random() * Math.PI * 2, ring = 1.08 + Math.random() * 0.45;
        const x = LAKE.cx + Math.cos(a) * LAKE.rx * ring, z = LAKE.cz + Math.sin(a) * LAKE.rz * ring;
        if (nearPath(x, z) < 14 * 14) continue;
        const big = Math.random() < .2, s = (big ? 2.4 : 1.2) + Math.random() * (big ? 2.2 : 1.6);
        sc.set(s * (0.8 + Math.random() * .5), s * (1.3 + Math.random() * 1.6), s * (0.8 + Math.random() * .5));
        ps.set(x, heightAt(x, z) - 0.4 + sc.y * 0.35, z);
        q.setFromEuler(e.set((Math.random() - .5) * .25, Math.random() * Math.PI, (Math.random() - .5) * .25));
        inst.setMatrixAt(i, m.compose(ps, q, sc));
        inst.setColorAt(i, tint.set('#8a7795').offsetHSL((Math.random() - .5) * .04, (Math.random() - .5) * .08, (Math.random() - .5) * .08));
        i++;
      }
      this.scene.add(inst);
    }
  }

  shards() {
    const g = new THREE.OctahedronGeometry(1, 0); g.scale(0.6, 2.4, 0.6);
    const mat = new THREE.MeshLambertMaterial({ color: '#f472b6', emissive: '#ff4fa8', emissiveIntensity: 1.35, flatShading: true });
    this.shardList = [[-48, -62], [52, -58], [-70, -30], [74, -12], [-30, -70], [30, -75], [62, 18], [-58, 14]].map(([x, z], i) => {
      const s = new THREE.Mesh(g, mat), k = 1.4 + (i % 3) * .7;
      s.scale.setScalar(k);
      s.position.set(x, heightAt(x, z) + 2.2 * k, z);
      s.rotation.set((Math.random() - .5) * .3, Math.random() * 3, (Math.random() - .5) * .3);
      s.userData.y = s.position.y;
      this.scene.add(s);
      return s;
    });
  }

  // The meadow: one instanced mesh for every blade, reed and flower stem, plus points for the flower heads.
  // Blades curl, taper and catch the low sun through their tips; wind rolls across the field in waves.
  meadow(N) {
    const SEG = 6, verts = [], idx = [];
    for (let i = 0; i <= SEG; i++) { const t = i / SEG, w = 0.5 * Math.pow(1 - t, 0.85); verts.push(-w, t, 0, w, t, 0); }
    for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const geo = new THREE.InstancedBufferGeometry();
    geo.setIndex(idx);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));

    const B = { off: [], scl: [], rot: [], shade: [], curve: [], width: [], kind: [] }, heads = [];
    const add = (x, z, scale, width, kind, shade = Math.random()) => {
      B.off.push(x, heightAt(x, z) - 0.05, z); B.scl.push(scale); B.rot.push(Math.random() * Math.PI * 2);
      B.shade.push(shade); B.curve.push((Math.random() - 0.3) * 0.5); B.width.push(width); B.kind.push(kind);
      return B.scl.length - 1;
    };
    const ok = (x, z) => { const y = heightAt(x, z); return y > 0.12 && y < 6; };
    const FLOWER = [[1, .78, .93], [1, .45, .78], [.96, .95, 1], [1, .74, .36], [.80, .62, 1]];
    // kind 0 grass (1 in 12 pale, 1 in 18 dry gold), 1 reed, 2 flower stem
    for (let n = 0, guard = 0; n < N && guard < N * 30; guard++) {
      const x = (Math.random() - .5) * 170, z = 34 - Math.random() * 120;
      if (!ok(x, z)) continue;
      const near = nearPath(x, z);
      if (near < 16 || Math.random() > (near < 900 ? 1 : near < 4200 ? 0.5 : 0.12)) continue;
      const short = near < 120 ? 0.55 : 1;   // keep blades right by the lens low, so they never wall off the view
      add(x, z, (0.3 + Math.random() * 0.45 + (near > 900 ? 0.25 : 0)) * short, 0.05 + Math.random() * 0.04, 0);
      n++;
    }
    // the last screen looks out over the meadow, so the patch in front of that camera is lush
    const cam = new THREE.Vector3(); place(REVEAL, cam, new THREE.Vector3(), false);
    for (let n = 0, guard = 0; n < N * 0.2 && guard < N; guard++) {
      const ang = Math.random() * Math.PI * 2, rad = 3.5 + Math.random() ** 0.7 * 30;
      const x = cam.x + Math.cos(ang) * rad, z = cam.z + Math.sin(ang) * rad;
      if (!ok(x, z)) continue;
      add(x, z, 0.28 + Math.random() * 0.35, 0.035 + Math.random() * 0.03, 0);
      if (Math.random() < 0.06 && vnoise(x * 0.2, z * 0.2) > -0.1) {
        const i = add(x, z, 0.4 + Math.random() * 0.4, 0.022, 2);
        heads.push(i, ...FLOWER[Math.floor(Math.random() * FLOWER.length)]);
      }
      n++;
    }
    for (let n = 0, guard = 0; n < N * 0.02 && guard < N; guard++) {   // reeds hug the shore in clumps
      const a = Math.random() * Math.PI * 2, r = 0.97 + Math.random() * 0.14;
      const x = LAKE.cx + Math.cos(a) * LAKE.rx * r, z = LAKE.cz + Math.sin(a) * LAKE.rz * r;
      if (!ok(x, z) || nearPath(x, z) < 36 || vnoise(x * 0.08, z * 0.08) < 0) continue;
      for (let k = 0; k < 5; k++) add(x + (Math.random() - .5) * 1.6, z + (Math.random() - .5) * 1.6, 1.4 + Math.random() * 1.4, 0.06, 1);
      n += 5;
    }
    for (let n = 0, guard = 0; n < N * 0.045 && guard < N * 2; guard++) {  // wildflowers grow in patches
      const x = (Math.random() - .5) * 150, z = 30 - Math.random() * 100;
      if (!ok(x, z) || vnoise(x * 0.06 + 7, z * 0.06) < 0.02) continue;
      const near = nearPath(x, z);
      if (near < 20 || (near > 2500 && Math.random() < 0.7)) continue;
      const i = add(x, z, 0.45 + Math.random() * 0.5, 0.025, 2);
      const c = FLOWER[Math.floor(Math.random() * FLOWER.length)];
      heads.push(i, ...c);
      n++;
    }

    const f32 = (a) => new Float32Array(a);
    const attrs = { aOffset: [f32(B.off), 3], aScale: [f32(B.scl), 1], aRot: [f32(B.rot), 1], aShade: [f32(B.shade), 1],
      aCurve: [f32(B.curve), 1], aWidth: [f32(B.width), 1], aKind: [f32(B.kind), 1] };
    for (const k in attrs) geo.setAttribute(k, new THREE.InstancedBufferAttribute(...attrs[k]));
    geo.instanceCount = B.scl.length;

    this.gust = { value: 0 };
    const U = { uTime: this.uTime, uFog: { value: FOG }, uGust: this.gust, uSun: { value: new THREE.Vector3(.42, .06, -1).normalize() }, uScale: this.uProj };
    const WIND = /* glsl */`
      attribute vec3 aOffset; attribute float aScale, aRot, aCurve;
      uniform float uTime, uGust;
      // where a point at height h (0 root .. 1 tip) of this plant has moved to
      vec3 plant(vec3 p, float h){
        p.z += aCurve * h * h;
        float c = cos(aRot), s = sin(aRot);
        p.xz = mat2(c, -s, s, c) * p.xz;
        p *= aScale;
        float roll = sin(dot(aOffset.xz, vec2(.05, .032)) - uTime * 1.15) * .5 + .5;          // waves rolling over the field
        float w = (sin(uTime * 1.6 + aOffset.x * .13 + aOffset.z * .09) * .4
                 + sin(uTime * 2.9 + aOffset.x * .43 + aOffset.z * .27) * .12 + roll * .75) * (1. + uGust * 2.);
        vec2 d = vec2(w + .2, w * .3) * h * h * aScale * .5;
        return aOffset + p + vec3(d.x, -dot(d, d) * .3, d.y);
      }`;
    const blades = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: U,
      vertexShader: WIND + /* glsl */`
        attribute float aShade, aWidth, aKind; uniform vec3 uSun;
        varying float vH, vShade, vKind, vFog, vBack, vSide;
        void main(){
          float h = position.y;
          vec3 w = plant(vec3(position.x * aWidth / max(aScale, .01), h, 0.), h);
          vec4 mv = viewMatrix * vec4(w, 1.);
          gl_Position = projectionMatrix * mv;
          vec3 toCam = normalize(cameraPosition - w);
          vBack = pow(max(dot(-toCam, uSun), 0.), 4.);     // looking toward the sun: light glows through the blade
          vSide = .72 + .28 * sin(aRot * 3.1 + aOffset.x);  // each blade faces the light a little differently
          vH = h; vShade = aShade; vKind = aKind; vFog = smoothstep(45., 240., -mv.z);
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uFog; varying float vH, vShade, vKind, vFog, vBack, vSide;
        void main(){
          vec3 root = vec3(.10, .02, .17);
          vec3 mid = mix(vec3(.46, .19, .70), vec3(.66, .27, .70), vShade);
          vec3 tip = mix(vec3(.84, .62, .96), vec3(1., .70, .82), vShade);
          if (vKind == 0. && vShade > .94) { mid = vec3(.62, .42, .40); tip = vec3(.98, .80, .55); }   // dry gold blades
          else if (vKind == 0. && vShade > .86) { mid = vec3(.68, .52, .86); tip = vec3(.95, .88, 1.); } // pale blades
          if (vKind == 1.) { mid = vec3(.30, .12, .40); tip = vec3(.62, .40, .66); }                    // reeds, darker
          if (vKind == 2.) { mid = vec3(.36, .22, .48); tip = mid; }                                     // flower stems
          vec3 col = mix(root, mid, smoothstep(0., .5, vH));
          col = mix(col, tip, smoothstep(.45, 1., vH) * .85);
          col *= vSide * (.55 + .45 * smoothstep(0., .35, vH));                 // darker down in the thatch
          col += vec3(1., .58, .76) * vBack * vH * vH * 1.1;                     // low sun through the tips
          gl_FragColor = vec4(mix(col, uFog, vFog), 1.);
        }`,
    }));
    blades.frustumCulled = false;
    this.scene.add(blades);

    // flower heads ride the tips of their stems
    const H = heads.length / 4, ho = new Float32Array(H * 3), hs = new Float32Array(H), hr = new Float32Array(H),
      hc = new Float32Array(H), hcol = new Float32Array(H * 3);
    for (let j = 0; j < H; j++) {
      const i = heads[j * 4];
      ho.set(B.off.slice(i * 3, i * 3 + 3), j * 3); hs[j] = B.scl[i]; hr[j] = B.rot[i]; hc[j] = B.curve[i];
      hcol.set(heads.slice(j * 4 + 1, j * 4 + 4), j * 3);
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(H * 3), 3));
    hg.setAttribute('aOffset', new THREE.BufferAttribute(ho, 3));
    hg.setAttribute('aScale', new THREE.BufferAttribute(hs, 1));
    hg.setAttribute('aRot', new THREE.BufferAttribute(hr, 1));
    hg.setAttribute('aCurve', new THREE.BufferAttribute(hc, 1));
    hg.setAttribute('aColor', new THREE.BufferAttribute(hcol, 3));
    const flowers = new THREE.Points(hg, new THREE.ShaderMaterial({
      uniforms: U, transparent: true,
      vertexShader: WIND + /* glsl */`
        uniform float uScale; attribute vec3 aColor; varying vec3 vColor; varying float vFog, vSpin;
        void main(){
          vec4 mv = viewMatrix * vec4(plant(vec3(0., 1., 0.), 1.), 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (.16 + aScale * .1) * uScale / -mv.z;
          vColor = aColor; vFog = smoothstep(45., 240., -mv.z); vSpin = aRot;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uFog; varying vec3 vColor; varying float vFog, vSpin;
        void main(){
          vec2 c = gl_PointCoord * 2. - 1.;
          float r = length(c), a = atan(c.y, c.x) + vSpin;
          float edge = .55 + .4 * pow(abs(cos(a * 2.5)), .7);                  // five petals
          if (r > edge) discard;
          vec3 col = vColor * (.75 + .35 * (1. - r / edge));
          col = mix(col, vec3(1.45, 1.1, .52), smoothstep(.28, .12, r));        // warm centre, over the 1.0 bloom threshold
          gl_FragColor = vec4(mix(col, uFog, vFog), 1. - smoothstep(edge - .1, edge, r));
        }`,
    }));
    flowers.frustumCulled = false;
    this.scene.add(flowers);
  }

  sculpture(N) {
    const shapes = [
      sampleSurface(crystalGeometry().translate(0, -0.2, 0), N, .5),
      sampleSurface(new THREE.BoxGeometry(7.4, 7.4, 7.4, 4, 4, 4), N, .6),
      sampleSurface(heartGeometry(), N, .5),
      sampleSurface(new THREE.IcosahedronGeometry(5.2, 6), N, .7),
      sampleSurface(new THREE.TorusGeometry(4.6, 1.7, 24, 96), N, .5),
    ];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
    shapes.forEach((s, i) => geo.setAttribute('p' + i, new THREE.BufferAttribute(s, 3)));
    const col = new Float32Array(N * 3), size = new Float32Array(N), rnd = new Float32Array(N), c = new THREE.Color();
    const total = BEADS.reduce((a, b) => a + b[1], 0);
    for (let i = 0; i < N; i++) {
      let r = Math.random() * total, hex = BEADS[0][0];
      for (const [h, w] of BEADS) if ((r -= w) <= 0) { hex = h; break; }
      c.set(hex).offsetHSL((Math.random() - .5) * .03, 0, (Math.random() - .5) * .08);
      col.set([c.r, c.g, c.b], i * 3);
      size[i] = 0.7 + Math.random() ** 2.4;
      rnd[i] = Math.random();
    }
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));

    this.U = { uTime: this.uTime, uScale: this.uProj, uMorph: { value: 0 }, uBurst: { value: 0 }, uGlow: { value: 0 }, uMouse: { value: new THREE.Vector3(99, 99, 99) } };
    this.beads = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: this.U, transparent: true,
      vertexShader: /* glsl */`attribute vec3 p0, p1, p2, p3, p4, aColor; attribute float aSize, aRand;
        uniform float uTime, uMorph, uBurst, uScale; uniform vec3 uMouse;
        varying vec3 vColor; varying float vAlpha;
        vec3 shape(float i){ return i < .5 ? p0 : i < 1.5 ? p1 : i < 2.5 ? p2 : i < 3.5 ? p3 : p4; }
        void main(){
          float m = clamp(uMorph, 0., 4.), i0 = min(floor(m), 3.), f = m - i0;
          float t = smoothstep(aRand * .45, aRand * .45 + .55, f);
          vec3 pos = mix(shape(i0), shape(i0 + 1.), t);
          float mid = sin(t * 3.14159);                       // beads swirl outward mid-morph
          pos += normalize(pos + .001) * mid * (1.2 + aRand * 3.2);
          pos += vec3(sin(uTime*.7 + aRand*40.), cos(uTime*.55 + aRand*31.), sin(uTime*.63 + aRand*23.)) * (.05 + mid * .9);
          vec3 away = pos - uMouse;                            // the pointer pushes beads aside
          pos += normalize(away + .0001) * smoothstep(3.5, 0., length(away)) * 1.6;
          float b = uBurst * (.6 + aRand);                     // the last chapter blows it apart
          pos *= 1. + b * b * 5.; pos.z += b * 14.;
          vec4 mv = modelViewMatrix * vec4(pos, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * .21 * uScale / -mv.z * (1. + uBurst * 1.5);
          vColor = aColor; vAlpha = 1. - smoothstep(.55, 1., uBurst);
        }`,
      fragmentShader: BEAD_FRAG,
    }));
    this.beads.position.copy(S);
    this.beads.scale.setScalar(1.45);
    this.beads.frustumCulled = false;
    this.scene.add(this.beads);

    // three tilted rings of tiny bright beads circling the sculpture
    const H = this.mobile ? 1200 : 2600, hp = new Float32Array(H * 3), hc = new Float32Array(H * 3), hs = new Float32Array(H), hr = new Float32Array(H);
    for (let i = 0; i < H; i++) {
      const ring = i % 3, a = Math.random() * Math.PI * 2, rad = 9 + ring * 2.2 + (Math.random() - .5) * .9;
      const v = new THREE.Vector3(Math.cos(a) * rad, (Math.random() - .5) * .5, Math.sin(a) * rad)
        .applyEuler(new THREE.Euler(.5 + ring * .55, ring * 1.3, ring * .4));
      hp.set([v.x, v.y, v.z], i * 3);
      c.set(['#FFE9F6', '#F78FC9', '#FDB913'][Math.random() < .12 ? 2 : Math.random() < .5 ? 1 : 0]);
      hc.set([c.r, c.g, c.b], i * 3);
      hs[i] = 0.25 + Math.random() * 0.35; hr[i] = Math.random();
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.BufferAttribute(hp, 3));
    hg.setAttribute('aColor', new THREE.BufferAttribute(hc, 3));
    hg.setAttribute('aSize', new THREE.BufferAttribute(hs, 1));
    hg.setAttribute('aRand', new THREE.BufferAttribute(hr, 1));
    this.halo = new THREE.Points(hg, new THREE.ShaderMaterial({
      uniforms: { uTime: this.uTime, uScale: this.uProj, uBurst: this.U.uBurst, uGlow: { value: .6 } }, transparent: true, depthWrite: false,
      vertexShader: /* glsl */`attribute vec3 aColor; attribute float aSize, aRand; uniform float uTime, uScale, uBurst;
        varying vec3 vColor; varying float vAlpha;
        void main(){
          vec3 p = position * (1. + uBurst * 3.);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * .21 * uScale / -mv.z;
          vColor = aColor; vAlpha = (.55 + .45 * sin(uTime * 2. + aRand * 30.)) * (1. - uBurst);
        }`,
      fragmentShader: BEAD_FRAG,
    }));
    this.halo.position.copy(S);
    this.halo.frustumCulled = false;
    this.scene.add(this.halo);
  }

  petals(N) {
    const pos = new Float32Array(N * 3), seed = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos.set([(Math.random() - .5) * 120, Math.random() * 34, 30 - Math.random() * 110], i * 3);
      seed.set([Math.random(), Math.random(), Math.random()], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    const m = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: this.uTime, uPR: this.uProj, uFog: { value: FOG }, uGust: this.gust },
      vertexShader: /* glsl */`attribute vec3 aSeed; uniform float uTime, uPR, uGust; varying float vSeed, vRot, vFog;
        void main(){
          vec3 p = position;
          p.y = mod(p.y - uTime * (.5 + aSeed.x * .7), 34.) - 1.;
          p.x = mod(p.x + sin(uTime * .6 + aSeed.y * 6.28) * 2. + uTime * (.6 + uGust * 3.) * (aSeed.z - .3) + 60., 120.) - 60.;
          p.z += cos(uTime * .5 + aSeed.z * 6.28) * 1.6;
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (.06 + aSeed.y * .14) * uPR / -mv.z;
          vSeed = aSeed.x; vRot = uTime * (1. + aSeed.z * 2.) + aSeed.y * 6.; vFog = smoothstep(30., 140., -mv.z);
        }`,
      fragmentShader: /* glsl */`uniform vec3 uFog; varying float vSeed, vRot, vFog;
        void main(){
          vec2 c = gl_PointCoord - .5; float cs = cos(vRot), sn = sin(vRot);
          c = mat2(cs, -sn, sn, cs) * c; c.x *= 2.2;
          float d = length(c); if (d > .5) discard;
          vec3 col = vSeed < .7 ? vec3(.30,.16,.34) : vec3(.95,.55,.82);
          gl_FragColor = vec4(mix(col, uFog, vFog * .7), (1. - smoothstep(.35,.5,d)) * .85);
        }`,
    }));
    m.frustumCulled = false;
    this.scene.add(m);
  }

  // warm specks drifting over the grass and around the sculpture; bright enough to bloom
  fireflies(N) {
    const pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      if (i < N * .4) {
        const v = new THREE.Vector3().randomDirection().multiplyScalar(8 + Math.random() * 16);
        pos.set([S.x + v.x, S.y + v.y, S.z + v.z], i * 3);
      } else {
        const x = (Math.random() - .5) * 120, z = 30 - Math.random() * 100;
        pos.set([x, Math.max(0.3, heightAt(x, z)) + 0.4 + Math.random() * 3.5, z], i * 3);
      }
      seed[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: this.uTime, uPR: this.uProj },
      vertexShader: /* glsl */`attribute float aSeed; uniform float uTime, uPR; varying float vA, vS;
        void main(){
          vec3 p = position + vec3(cos(uTime * .3 + aSeed * 13.) * .8, sin(uTime * .5 + aSeed * 20.) * .7, sin(uTime * .27 + aSeed * 7.) * .8);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          vA = pow(.5 + .5 * sin(uTime * (1. + aSeed * 2.) + aSeed * 40.), 3.); vS = aSeed;
          gl_PointSize = (.08 + aSeed * .12) * uPR / -mv.z;
        }`,
      fragmentShader: /* glsl */`varying float vA, vS;
        void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
          vec3 c = vS > .8 ? vec3(2.2, 1.5, .6) : vec3(2., 1.3, 1.8);
          gl_FragColor = vec4(c, pow(1. - d * 2., 2.) * vA); }`,
    }));
    m.frustumCulled = false;
    this.scene.add(m);
  }

  // bloom, then one lens pass: colour split + warp (pulses on chapter change), vignette, grain, fade to the page
  post() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.5, 1.0);
    this.composer.addPass(this.bloom);
    this.lens = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uAberr: { value: 0 }, uFade: { value: 0 }, uDream: { value: 0 }, uTime: this.uTime, uPage: { value: PAGE } },
      vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uAberr, uFade, uDream, uTime; uniform vec3 uPage; varying vec2 vUv;
        void main(){
          vec2 c = vUv - .5; float r2 = dot(c, c);
          vec2 uv = vUv - c * r2 * uAberr * .5;
          vec2 k = c * (.0012 + uAberr * .04) * (.4 + r2 * 2.5);
          vec3 col = vec3(texture2D(tDiffuse, uv + k).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - k).b);
          col = mix(col, col * vec3(.72, .6, .86), smoothstep(.25, .75, r2 * 2.2) * .55);
          // dream: a soft wash that drifts between rose, lilac and peach, a touch more contrast, a wider vignette
          vec3 tint = .5 + .5 * cos(6.2832 * (uTime * .015 + vec3(0., .33, .67)) + vec3(0., .6, 1.2));
          vec3 dream = pow(max(col, 0.), vec3(1.08)) * mix(vec3(1.), .8 + .4 * tint, .5);
          col = mix(col, dream * (1. - r2 * .9), uDream);
          col += (fract(sin(dot(vUv * 1000. + fract(uTime) * 17., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .045;
          gl_FragColor = vec4(mix(col, uPage, uFade), 1.);
        }`,
    });
    this.composer.addPass(this.lens);
  }

  setProgress(p) { this.progress = p; }
  setMode(m) { this.mode = m; }
  setGust(g) { this.gustT = g; }
  pulse() { if (!this.reduced) this.kick = 1; }
  setDream(on) { this.dream = on; }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.mobile = w <= 900; // same test as the CSS (max-width:900px)
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 64 : 44;
    this.camera.updateProjectionMatrix();
    this.uProj.value = (h * this.renderer.getPixelRatio() / 2) / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const k = this.mobile ? .35 : .5;
    this.mirror.getRenderTarget().setSize(Math.round(w * k), Math.round(h * k));
  }

  render(velocity = 0) {
    if (this.lost) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const per = (k) => 1 - Math.pow(1 - k, dt * 60);   // a per-frame easing at 60 fps, the same speed at any frame rate
    this.dreamK += ((this.dream ? 1 : 0) - this.dreamK) * per(0.02);
    const D = this.dreamK, slow = 1 - D * 0.45;          // dream mode runs the world at about half speed
    const t = (this.uTime.value += dt * slow);
    const story = this.mode === 'story', p = story ? this.progress : 0;
    this.gust.value += ((this.gustT || 0) - this.gust.value) * per(0.1);

    // camera: glide toward the current stop, nudged by the pointer; in dream mode it also orbits slowly
    const tp = this._tp, tt = this._tt, stop = { ...(story ? stopAt(p) : REVEAL) };
    this.orbit += dt * D * 4.5;                          // degrees per second
    if (!this.dream && D < 0.001) this.orbit = 0;       // back on the story path once awake
    stop.a += this.orbit * D; stop.r += D * 6 * Math.sin(t * 0.07); stop.h += D * 3 * (0.5 + 0.5 * Math.sin(t * 0.05)); stop.x *= 1 - D;
    place(stop, tp, tt, this.mobile);
    this.mouseS.lerp(this.mouse, per(0.05));
    tp.x += this.mouseS.x * 0.9; tp.y = Math.max(0.9, tp.y + this.mouseS.y * 0.45);
    const k = this.reduced ? 1 : 1 - Math.pow(0.0016, dt) * (1 - D) - Math.pow(0.15, dt) * D;
    this.camPos.lerp(tp, k); this.camTgt.lerp(tt, k);
    this.camera.position.copy(this.camPos);
    if (!this.reduced) this.camera.position.y += Math.sin(t * .5) * 0.06;
    this.camera.lookAt(this.camTgt);

    // sculpture: one shape per chapter, burst at the end (no burst with reduced motion or in dream mode)
    const U = this.U, m = Math.max(0, Math.min(4, p - 0.55)), i = Math.floor(m);
    const morph = i + ss(0, 0.55, m - i);
    U.uMorph.value = this.reduced ? morph : U.uMorph.value + (morph - U.uMorph.value) * (1 - Math.pow(0.002, dt));
    const burst = story && !this.reduced && !this.dream ? ss(4.55, 5.0, p) : 0;
    U.uBurst.value += (burst - U.uBurst.value) * per(0.15);
    U.uGlow.value = U.uBurst.value * 1.5 + this.kick * .4;
    const still = this.reduced ? 0 : 1;
    this.spin = (this.spin || 0) + dt * slow * (0.08 + U.uBurst.value * 1.4) * still;
    this.beads.rotation.set(Math.sin(t * .3) * .08 * still, (Math.sin(t * 0.22) * 0.55 + this.spin * .3) * still, 0);
    this.beads.position.y = S.y + Math.sin(t * .8) * .35 * still;
    this.halo.rotation.y = t * .12 * still; this.halo.rotation.x = Math.sin(t * .2) * .15 * still;
    this.halo.position.y = this.beads.position.y;

    // pointer, in sculpture space (a plane through the sculpture facing the camera)
    this._ray.setFromCamera(this.mouseS, this.camera);
    this._plane.setFromNormalAndCoplanarPoint(this.camera.getWorldDirection(this._dir).negate(), this.beads.position);
    if (this._ray.ray.intersectPlane(this._plane, this._hit)) U.uMouse.value.copy(this.beads.worldToLocal(this._hit));

    if (!this.reduced) this.shardList.forEach((s, j) => { s.rotation.y += dt * .2; s.position.y = s.userData.y + Math.sin(t * .6 + j) * .4; });

    this.kick *= Math.pow(0.02, dt);
    this.lens.uniforms.uAberr.value = this.reduced ? 0 : Math.min(1.2, this.kick + Math.min(1, Math.abs(velocity) / 80) * .35);
    this.lens.uniforms.uFade.value = story ? ss(4.68, 4.98, p) * (1 - D) : 0;
    this.lens.uniforms.uDream.value = D;
    this.bloom.strength = 0.6 + U.uBurst.value * 1.2 - D * 0.15;
    this.composer.render(dt);
  }
}
