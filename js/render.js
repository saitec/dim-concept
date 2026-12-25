// The camera and the darkroom. One forward pass (sky light, sun, plastic and gold) writes colour, depth and per-pixel motion;
// then contact shade, temporal anti-aliasing, motion blur, bloom and a film tone curve. Nothing here knows what a temple is.
import * as THREE from 'three';

export const U = { uB: { value: 1 }, uB0: { value: 1 }, uVP: { value: new THREE.Matrix4() }, uVP0: { value: new THREE.Matrix4() }, uClip: { value: -99 }, uDetail: { value: null }, uFogN: { value: new THREE.Color() }, uFogS: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(.5, .6, .6).normalize() }, uFog: { value: .0042 }, uT: { value: 0 }, uLamp: { value: 0 } };

// a piece falls into place: from its order and the build number. The same sum with last frame's number gives exact motion.
const PLACE = `
uniform float uB; uniform float uB0; uniform mat4 uVP, uVP0, uM0; attribute vec4 iA, iB, iC; attribute vec2 iD; attribute vec4 ink;
float h1(float n){ return fract(sin(n*91.7)*4375.5); }
mat3 spin(float y,float x){ float c=cos(y),s=sin(y),k=cos(x),q=sin(x); return mat3(c,0.,-s, 0.,1.,0., s,0.,c)*mat3(1.,0.,0., 0.,k,q, 0.,-q,k); }
float land(float B){ return iB.w<0. ? 1. : clamp((B*1.06-iB.w)/.06,0.,1.); }
mat3 turnOf(float B){ float e=1.-land(B); e*=e; float r=h1(iA.x*3.1+iA.y*7.7+iA.z); return spin(iA.w+e*(r-.5)*9., iD.x+e*(h1(r*9.)-.5)*7.); }
vec3 place(vec3 p,float B){ float k=land(B),e=1.-k,r=h1(iA.x*3.1+iA.y*7.7+iA.z); vec3 out3=normalize(vec3(iA.x+.01,0.,iA.z+4.)); return turnOf(B)*(p*vec3(1.,iD.y,1.)*iC.x*smoothstep(0.,.25,k))+iA.xyz+e*e*(vec3(0.,16.+r*10.,0.)+out3*(5.+r*13.)); }`;

export function plastic({ map = null, light = 0, normal = .11, own = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap: U.uDetail.value, roughnessMap: U.uDetail.value }); m.normalScale.set(normal, normal); m.uM0 = { value: new THREE.Matrix4() }; m.uGlow = { value: light };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uM0: m.uM0, uGlow: m.uGlow }, own || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${PLACE}\nvarying vec4 vC1,vC0,vInk; varying vec3 vMR,vW;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=turnOf(uB)*normal;')
      .replace('#include <begin_vertex>', `vec3 transformed=place(position,uB); vec4 w1=modelMatrix*vec4(transformed,1.); vW=w1.xyz; vC1=uVP*w1; vC0=uVP0*uM0*vec4(place(position,uB0),1.); vInk=vec4(mix(iB.rgb,ink.rgb,step(.25,ink.a)),1.); float g=step(.25,ink.a)*step(ink.a,.75); vMR=vec3(max(iC.y,g),mix(iC.z,.2,g),iC.w);
        vec3 an=abs(normal); vec2 buv=(an.x>an.y&&an.x>an.z?position.zy:an.y>an.z?position.xz:position.xy)*.24+vec2(h1(iA.x+iA.y),h1(iA.z-iA.y)); vNormalMapUv=buv; vRoughnessMapUv=buv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nlayout(location=1) out highp vec4 oVel; varying vec4 vC1,vC0,vInk; varying vec3 vMR,vW; uniform float uClip,uFog,uGlow,uLamp; uniform vec3 uFogN,uFogS,uSun;`)
      .replace('#include <clipping_planes_fragment>', 'if(vW.y<uClip) discard;')
      .replace('#include <color_fragment>', map ? 'float bare=1.-step(.001,vMapUv.x)*step(vMapUv.x,.999)*step(.001,vMapUv.y)*step(vMapUv.y,.999);' : 'diffuseColor.rgb*=vInk.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMR.y*(.72+.56*texture2D(roughnessMap,vRoughnessMapUv).a),.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMR.x;')
      .replace('#include <aomap_fragment>', `float occ=vMR.z*mix(.62,1.,clamp(normal.y*.5+.75,0.,1.)); reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=mix(occ,1.,.35)*clamp(.45+vMR.z*.6,0.,1.);
        ${map ? 'totalEmissiveRadiance+=diffuseColor.rgb*uGlow*(.35+uLamp);' : `reflectedLight.directDiffuse+=diffuseColor.rgb*diffuseColor.rgb*.05*(1.-vMR.x); totalEmissiveRadiance+=vInk.rgb*uGlow*uLamp;`} // a little light gets through ABS`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        vec3 vd=vW-cameraPosition; float far=length(vd); vd/=far; float fg=1.-exp(-far*uFog*exp(-max(vW.y,0.)*.012)); gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uFogN,uFogS,pow(max(dot(vd,uSun),0.),6.)),fg);
        oVel=vec4((vC1.xy/vC1.w-vC0.xy/vC0.w)*.5,0.,1.);`).replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', ''); };
  m.customProgramCacheKey = () => `brick${map ? 1 : 0}`; return m;
}
const depthMat = () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uM0: { value: new THREE.Matrix4() } }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${PLACE}`).replace('#include <begin_vertex>', 'vec3 transformed=place(position,uB);'); }; return m; };
export function pieces(geo, list, mat, shadow = true) { // list of { x,y,z,yaw,s,tilt,c,metal,rough,ao,order }
  const n = list.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), D = new Float32Array(n * 4), E = new Float32Array(n * 2), c = new THREE.Color(); list.forEach((p, i) => { A.set([p.x, p.y, p.z, p.yaw || 0], i * 4); c.set(p.c ?? 0xffffff); B.set([c.r, c.g, c.b, p.order ?? -1], i * 4); D.set([p.s ?? 1, p.metal || 0, p.rough ?? .3, p.ao ?? 1], i * 4); E.set([p.tilt || 0, p.sy ?? 1], i * 2); });
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); if (!g.attributes.ink) g.setAttribute('ink', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(D, 4)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(E, 2)); g.instanceCount = n;
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.customDepthMaterial = pieces.depth ||= depthMat(); return m;
}

/** one tile of moulded plastic: orange peel, hairline scratches and finger grease. rgb = normal, a = roughness */
export function detail(N = 512) {
  const H = new Float32Array(N * N), R = new Float32Array(N * N); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, W = (i) => ((i % N) + N) % N;
  const soft = (F, cell, amp) => { const g = Array.from({ length: cell * cell }, r), f = (x) => x * x * (3 - 2 * x); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * cell, v = y / N * cell, i = u | 0, j = v | 0, a = f(u - i), b = f(v - j), q = (p, o) => g[(p % cell) + (o % cell) * cell]; F[y * N + x] += amp * ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b - .5); } };
  soft(H, 26, 1.1); soft(H, 64, .42); soft(R, 5, .5); soft(R, 13, .35); soft(R, 90, .16);
  for (let k = 0; k < 230; k++) { let x = r() * N, y = r() * N, a = r() * 6.28, L = 12 + r() * 90, d = .1 + r() * .24; for (let i = 0; i < L; i++) { x += Math.cos(a); y += Math.sin(a); a += (r() - .5) * .03; const q = W(y | 0) * N + W(x | 0); H[q] -= d; R[q] += d * .9; } }
  const px = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const at = (i, j) => H[W(j) * N + W(i)], dx = (at(x - 1, y) - at(x + 1, y)) * 1.5, dy = (at(x, y - 1) - at(x, y + 1)) * 1.5, l = 1 / Math.hypot(dx, dy, 1), q = (y * N + x) * 4; px[q] = 127.5 + dx * l * 127; px[q + 1] = 127.5 + dy * l * 127; px[q + 2] = 127.5 + l * 127; px[q + 3] = Math.max(0, Math.min(255, 128 + R[y * N + x] * 190)); }
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export async function hdr(url) { // Radiance .hdr to half floats
  const b = new Uint8Array(await (await fetch(url)).arrayBuffer()); let p = 0, line = () => { let s = ''; while (b[p] !== 10) s += String.fromCharCode(b[p++]); p++; return s; }, l; while (!(l = line()).startsWith('-Y')); const [, h, , w] = l.split(' ').map(Number), px = new Uint16Array(w * h * 4), row = new Uint8Array(w * 4), hf = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < h; y++) { p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let n = b[p++]; if (n > 128) { n -= 128; const v = b[p++]; while (n--) row[x++ + c * w] = v; } else while (n--) row[x++ + c * w] = b[p++]; }
    for (let x = 0; x < w; x++) { const e = 2 ** (row[x + 3 * w] - 136), q = ((h - 1 - y) * w + x) * 4; for (let c = 0; c < 3; c++) px[q + c] = hf(Math.min(60000, row[x + c * w] * e)); px[q + 3] = 15360; } }
  const t = new THREE.DataTexture(px, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}

const V = 'out vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', HEAD = 'precision highp float; precision highp sampler2D; in vec2 u; uniform vec2 px; ';
const F = {
  // ambient occlusion and a short march toward the sun, at half size
  shade: `${HEAD} out vec4 o; uniform sampler2D tD; uniform mat4 uP,uIP; uniform vec3 uL; uniform float uF;
    vec3 at(vec2 q){ vec4 p=uIP*vec4(q*2.-1.,textureLod(tD,q,0.).r*2.-1.,1.); return p.xyz/p.w; }
    void main(){ float z=textureLod(tD,u,0.).r; if(z>.99999){ o=vec4(1.); return; } vec3 p=at(u),a=at(u+vec2(px.x,0.))-p,b=p-at(u-vec2(px.x,0.)),c=at(u+vec2(0.,px.y))-p,d=p-at(u-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy+uF*5.588,vec2(.06711056,.00583715)))),occ=0.,gap=.02-p.z*px.y*1.6/uP[1][1]/max(dot(n,-normalize(p)),.03); float R=1.7*uP[1][1]/-p.z*.5; R=clamp(R,.004,.2);
      for(int i=0;i<10;i++){ float r=sqrt((float(i)+ig)/10.),t=float(i)*2.39996+ig*6.283; vec3 q=at(u+vec2(cos(t)*px.x/px.y,sin(t))*r*R)-p; float l=length(q); occ+=max(0.,dot(q/l,n)-.1+p.z*.0006-gap/l*.5)*smoothstep(3.2,.6,l); }
      float sh=1.; vec3 s=p+n*(.03+gap*.25); for(int i=1;i<=8;i++){ vec3 q=s+uL*(float(i)-ig)*.13; vec4 e=uP*vec4(q,1.); vec2 w=e.xy/e.w*.5+.5; float dz=at(w).z-q.z; if(dz>gap&&dz<gap+.5){ sh=0.; break; } } if(dot(n,uL)<.05) sh=1.;
      float near=smoothstep(210.,120.,-p.z); o=vec4(mix(1.,pow(clamp(1.-occ/10.*2.3,0.,1.),1.25),near),mix(1.,sh,near),0.,1.); }`,
  taa: `${HEAD} out vec4 o; uniform sampler2D tC,tV,tD,tS,tH; uniform float uKeep;
    vec3 Y(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); } vec3 Z(vec3 c){ return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z); }
    vec3 cur(vec2 q){ vec3 c=min(textureLod(tC,q,0.).rgb,vec3(40.)); return c/(1.+max(c.r,max(c.g,c.b))); }
    vec3 hist(vec2 q){ vec2 s=1./px,p=q*s,c=floor(p-.5)+.5,f=p-c,f2=f*f,f3=f2*f,w0=-.5*f3+f2-.5*f,w1=1.5*f3-2.5*f2+1.,w2=-1.5*f3+2.*f2+.5*f,w3=.5*f3-.5*f2,w=w1+w2; vec2 m=(c+w2/w)*px,a=(c-1.)*px,b=(c+2.)*px;
      vec4 r=vec4(textureLod(tH,vec2(m.x,a.y),0.).rgb,1.)*(w.x*w0.y)+vec4(textureLod(tH,vec2(a.x,m.y),0.).rgb,1.)*(w0.x*w.y)+vec4(textureLod(tH,m,0.).rgb,1.)*(w.x*w.y)+vec4(textureLod(tH,vec2(b.x,m.y),0.).rgb,1.)*(w3.x*w.y)+vec4(textureLod(tH,vec2(m.x,b.y),0.).rgb,1.)*(w.x*w3.y); return max(r.rgb/r.a,0.); }
    void main(){ vec2 best=u; float z=1.; vec3 m=vec3(0.),q=vec3(0.),c; for(int i=0;i<9;i++){ vec2 k=u+vec2(i%3-1,i/3-1)*px; float d=textureLod(tD,k,0.).r; if(d<z){ z=d; best=k; } vec3 y=Y(cur(k)); m+=y; q+=y*y; } m/=9.; q=sqrt(max(q/9.-m*m,0.)); c=cur(u);
      vec2 s=texture(tS,u).rg; c*=mix(vec3(.30,.27,.36),vec3(1.),s.r)*mix(vec3(.62,.62,.72),vec3(1.),s.g);
      vec3 a0=mix(vec3(.30,.27,.36),vec3(1.),s.r)*mix(vec3(.62,.62,.72),vec3(1.),s.g); m=Y(Z(m)*a0); q*=max(a0.r,.5); vec2 v=textureLod(tV,best,0.).xy,h=u-v; float keep=uKeep; if(h.x<0.||h.y<0.||h.x>1.||h.y>1.) keep=0.;
      vec3 H=Y(hist(h)),e=q*1.35+.002,d=(H-m)/e; float t=max(abs(d.x),max(abs(d.y),abs(d.z))); if(t>1.) H=m+(H-m)/t; o=vec4(mix(c,max(Z(H),0.),keep),1.); }`,
  open: `${HEAD} out vec4 o; uniform sampler2D tC; vec3 g(vec2 d){ vec3 c=texture(tC,u+d*px).rgb; c=c/max(1.-max(c.r,max(c.g,c.b)),.02); float l=max(c.r,max(c.g,c.b)); return min(c,vec3(30.))*smoothstep(1.1,3.2,l)/(1.+l*.12); } void main(){ o=vec4((g(vec2(1.))+g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.)))*.25,1.); }`,
  down: `${HEAD} out vec4 o; uniform sampler2D tC; void main(){ vec3 c=texture(tC,u).rgb*4.; for(int i=0;i<4;i++) c+=texture(tC,u+(vec2(i&1,i>>1)*2.-1.)*px).rgb; o=vec4(c/8.,1.); }`,
  up: `${HEAD} out vec4 o; uniform sampler2D tC,tB; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 k=vec2(i&1,i>>1)*2.-1.; c+=texture(tC,u+k*px*.5).rgb*2.+texture(tC,u+vec2(k.x+k.y,k.x-k.y)*.5*px).rgb; } o=vec4(c/12.*.85+texture(tB,u).rgb,1.); }`,
  film: `${HEAD} out vec4 o; uniform sampler2D tC,tV,tB; uniform float uShut,uEx,uF,uBloom,uFade; uniform vec3 uTint;
    vec3 un(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),.02); }
    vec3 aces(vec3 c){ c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
    void main(){ float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+uF*5.588,vec2(.06711056,.00583715)))); vec2 v=texture(tV,u).xy; for(int i=0;i<8;i++){ float a=(float(i)+n)*.785; vec2 k=texture(tV,u+vec2(cos(a),sin(a))*px*(i%2==0?4.:9.)).xy; if(dot(k,k)>dot(v,v)*1.4) v=k; } v*=uShut; float L=length(v/px); v*=min(1.,28./max(L,1.)); vec3 c=vec3(0.); if(L>.7){ for(int i=0;i<9;i++) c+=texture(tC,u+v*((float(i)+n)/9.-.5)).rgb; c/=9.; }
      else { vec3 a=texture(tC,u).rgb,b=(texture(tC,u+vec2(px.x,0.)).rgb+texture(tC,u-vec2(px.x,0.)).rgb+texture(tC,u+vec2(0.,px.y)).rgb+texture(tC,u-vec2(0.,px.y)).rgb)*.25; c=max(a+(a-b)*.35,0.); }
      c=un(min(c,vec3(.98)))+texture(tB,u).rgb*uBloom; c*=uEx*uTint; vec2 q=u-.5; c*=1.-dot(q,q)*.42; c=aces(c); c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.09); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(n-.5)*.018; o=vec4(c,1.); }`,
};

export class Film {
  constructor(canvas, lite) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', depth: false, stencil: false }); r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.setPixelRatio(1); r.autoClear = false; this.lite = lite;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(28, 1, 1, 900); this.shift = [0, 0]; this.n = 0; this.scale = 1; this.keep = .9; this.qs = new THREE.Scene(); this.qc = new THREE.Camera(); this.q = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), null); this.q.frustumCulled = false; this.qs.add(this.q); this.m = {};
    for (const k in F) this.m[k] = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: V.replace('out vec2', 'in vec3 position; out vec2'), fragmentShader: F[k], depthTest: false, depthWrite: false, uniforms: {} });
    U.uDetail.value = detail(lite ? 256 : 512);
  }
  size(w, h, scale = this.scale) {
    this.scale = scale; w = Math.max(2, Math.round(w * scale)); h = Math.max(2, Math.round(h * scale)); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; for (const t of this.all || []) t.dispose();
    const T = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.main = T(w, h, { count: 2, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); this.main.textures[1].minFilter = this.main.textures[1].magFilter = THREE.NearestFilter;
    this.sh = T(w / 2, h / 2, { type: THREE.UnsignedByteType }); this.hist = [T(w, h), T(w, h)]; this.bl = []; for (let i = 0, a = w / 2, b = h / 2; i < 5; i++, a /= 2, b /= 2) this.bl.push([T(a, b), T(a, b)]); this.mir = T(w * (this.lite ? .4 : .6), h * (this.lite ? .4 : .6), { depthBuffer: true }); this.all = [this.main, this.sh, ...this.hist, ...this.bl.flat(), this.mir]; this.fresh = true;
  }
  pass(k, u, to) { const m = this.m[k]; for (const n in u) (m.uniforms[n] ||= {}).value = u[n]; (m.uniforms.px ||= { value: new THREE.Vector2() }).value.set(1 / (u.w ?? this.w), 1 / (u.h ?? this.h)); this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); }
  /** o: exposure, bloom, tint, shutter, mirrorY (or null), hide (objects the mirror must not see) */
  frame(o) {
    const { r, cam, scene } = this, P = cam.projectionMatrix; cam.updateProjectionMatrix(); P.elements[8] -= this.shift[0]; P.elements[9] -= this.shift[1]; cam.updateMatrixWorld(); const clean = P.clone(); U.uVP0.value.copy(this.fresh ? new THREE.Matrix4().multiplyMatrices(clean, cam.matrixWorldInverse) : U.uVP.value); U.uVP.value.multiplyMatrices(clean, cam.matrixWorldInverse);
    if (this.fresh) U.uB0.value = U.uB.value; if (this.dirty !== U.uB.value || o.sunMoved) { r.shadowMap.needsUpdate = true; this.dirty = U.uB.value; }
    if (o.mirrorY != null) { const c = this.mc ||= new THREE.PerspectiveCamera(); c.matrixAutoUpdate = false; const M = new THREE.Matrix4().makeScale(1, -1, 1); M.elements[13] = 2 * o.mirrorY; const flip = new THREE.Matrix4().makeScale(1, -1, 1); c.matrixWorld.multiplyMatrices(M, cam.matrixWorld).multiply(flip); c.matrix.copy(c.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.matrixWorldAutoUpdate = false; c.projectionMatrix.copy(clean); c.projectionMatrix.elements[9] *= -1; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); for (const h of o.hide) h.visible = false; U.uClip.value = o.mirrorY; r.setRenderTarget(this.mir); r.clear(); r.render(scene, c); U.uClip.value = -99; for (const h of o.hide) h.visible = true; }
    const hal = (i, b) => { let f = 1, x = 0; while (i) { f /= b; x += f * (i % b); i = i / b | 0; } return x - .5; }, j = this.n % 16 + 1; if (this.keep > 0) { P.elements[8] += hal(j, 2) * 2 / this.w; P.elements[9] += hal(j, 3) * 2 / this.h; } cam.projectionMatrixInverse.copy(P).invert();
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); this.calls = r.info.render.calls; this.tris = r.info.render.triangles; const [C, Vl] = this.main.textures, D = this.main.depthTexture;
    this.pass('shade', { tD: D, uP: P, uIP: cam.projectionMatrixInverse, uL: U.uSun.value.clone().transformDirection(cam.matrixWorldInverse), uF: this.n % 32 }, this.sh); const [a, b] = this.hist;
    this.pass('taa', { tC: C, tV: Vl, tD: D, tS: this.sh.texture, tH: b.texture, uKeep: this.fresh ? 0 : this.keep }, a); this.hist.reverse(); let s = a.texture, W = this.w, H = this.h; this.bl.forEach(([d], i) => { this.pass(i ? 'down' : 'open', { tC: s, w: W, h: H }, d); s = d.texture; W = d.width; H = d.height; });
    for (let i = this.bl.length - 2; i >= 0; i--) { const t = this.bl[i][1]; this.pass('up', { tC: s, tB: this.bl[i][0].texture, w: W, h: H }, t); s = t.texture; W = t.width; H = t.height; }
    this.pass('film', { tC: a.texture, tV: Vl, tB: s, uShut: o.shutter, uEx: o.exposure, uBloom: o.bloom, uF: this.n % 32, uTint: o.tint }, null); U.uB0.value = U.uB.value; this.n++; this.fresh = false;
  }
}
