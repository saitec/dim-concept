// The gopuram, the sky, the tank and the camera. The page says where we are (s, 0 Delhi to 7 Kanyakumari); this file draws it.
import * as THREE from 'three';
import { build, block, RINGS, SPAN } from './kit.js';
import { tower, colour } from './tower.js';
import { Film, hdr } from './render.js';
import { U, MODE, matter, pieces, survey, KIND } from './matter.js';
import { land, Air } from './life.js';

const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => x * x * (3 - 2 * x), damp = (k, dt) => 1 - Math.exp(-k * dt), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const WATER = -2.6, G = 5.02, V = 2.98; // the tank's level; how far apart the brand stones stand
// The camera, one row a stop. One crane move: down onto the map, straight up the tower, then back. It never swings back the way it came, which is what used to make the page feel like a boat.
const STOPS = [ // built, look at x y z, far on a wide screen, far on a tall one, turned, raised, hour (0 noon, 1 golden, 2 after sunset)
  [1, 0, 29, 0, 150, 165, -.40, .02, 0], [0, 0, -1, 1, 62, 96, -.36, .86, .1], [0, 0, 12.2, 6, 46, 48, -.32, .035, .35], [0, 0, 18.2, 5, 46, 48, -.28, .035, .7],
  [0, 0, 26.5, 4, 50, 53, -.23, .035, 1], [1, 0, 34.5, 0, 80, 87, -.17, .035, 1.25], [1, 0, 53.5, 0, 80, 80, -.09, .03, 1.6], [1, 0, 25, 0, 190, 209, 0, .012, 2]];
const INDIA = [74,37,77.8,35.5,79,34.4,78.8,32.5,81,30.2,80.1,28.8,83,27.4,85,26.7,88.1,26.4,88.2,27.9,88.9,27.3,89.8,26.7,92,26.9,91.7,27.8,94,29.2,96,29.4,97.3,28.2,95.2,26.7,94.6,25.2,94.1,23.9,93.3,24,92.7,22,92.3,23.7,91.2,23.7,92.2,25.1,89.8,25.3,88.5,26.3,88.1,25.2,88.8,24.2,89,21.7,87,21.4,86.8,20.3,85,19.3,82.3,16.6,80.2,15.8,80.2,13.5,79.8,10.3,78.2,8.9,77.5,8.08,76.3,9.9,74.8,12.9,73.8,15.8,72.8,19,72.7,21,70.5,20.8,69,22.3,68.2,23.7,71,24.4,70,27.8,72.9,29.9,74.6,31.1,75.3,32.3,73.8,34.3,72.6,36.2];
const inside = (x, y) => { let c = false; for (let i = 0, n = INDIA.length / 2, j = n - 1; i < n; j = i++) { const a = INDIA[i * 2], b = INDIA[i * 2 + 1], p = INDIA[j * 2], q = INDIA[j * 2 + 1]; if (b > y !== q > y && x < (p - a) * (y - b) / (q - b) + a) c = !c; } return c; };
const plants = /^(frond|trunk|coconut|bush|pad|lotus|tuft)$/, big = /^(ground|wall\d|stone\d|slab|col|eave|vault|scale|shala|kuta|frond|trunk|flame|gable)$/, free = /^(dancer|dancer2|yali|drummer|peacock|piper|elephant|auto|svc\d|kuta|pot|kudu)$/;
const texture = (src, o = {}) => new Promise((ok, no) => new THREE.TextureLoader().load(src, (t) => ok(Object.assign(t, o)), undefined, no));

const QUILT = [0xa3104f, 0x0a5f78, 0x4a1f94, 0xb0350c, 0x0b6b45, 0x1c3fa8, 0x8f1420]; // the brand wall is painted like the tower: no two neighbours alike
const HOURS = ['day', 'gold', 'dusk'];

export class World {
  constructor(canvas, data, { lite, calm }) {
    Object.assign(this, { D: data, lite, calm, ptr: { x: 0, y: 0, sx: 0, sy: 0 }, v: null, hot: -1, focus: -1, intro: 1, jump: true }); MODE.lite = lite; this.f = new Film(canvas, lite); this.scene = this.f.scene; this.cam = this.f.cam;
    this.map = { uB: { value: 0 } }; this.halo = { uB: { value: 0 } }; this.wall = { uB: { value: 0 }, uHand: { value: new THREE.Vector4(0, -99, 0, 0) }, uTap: { value: [0, 1].map(() => new THREE.Vector4(0, 0, 0, -99)) }, uOut: { value: .75 } };
  }
  add(m, name = '') { m.userData.small = !big.test(name); m.userData.name = name; this.scene.add(m); return m; }
  async load(step) {
    const D = this.D, seen = { generateMipmaps: false, minFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping }, film = { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 };
    let got = 0; const all = [...HOURS.map((n) => hdr(`assets/sky/${n}.hdr`)), ...HOURS.map((n) => texture(`assets/sky/${n}.webp`, seen)), texture('assets/hello.webp', { anisotropy: 8 }), texture(this.lite ? 'assets/clients-small.webp' : 'assets/clients.webp', { anisotropy: 8 }), ...D.FILMS.map(([id]) => texture(`assets/films/${id}.webp`, film))].map((p) => p.then((v) => { step(++got / 16 * .5); return v; }));
    const all1 = await Promise.all(all), light = this.hdrs = all1.slice(0, 3), look = all1.slice(3, 6), [hello, logos, ...films] = all1.slice(6); const breathe = async (k) => { step(k); await new Promise((r) => setTimeout(r)); };
    this.sky(light, look); await breathe(.55); const T = this.T = tower(this.lite); this.stops = STOPS.map((r) => [...r]); for (const [i, k] of [[2, 1], [3, 2], [4, 4]]) this.stops[i][0] = T.done(T.tiers[k].y);
    survey(T.parts, build, this.suns[1], this.lite ? 1.4 : 1); await breathe(.62);
    /* the tower, then the village: one draw for every kind of piece */
    const stone = matter(), glow = matter({ light: 9 }), sway = matter({ wind: 1 }), kindOf = (k) => plants.test(k) ? KIND.leaf : k === 'auto' ? KIND.enamel : k === 'ground' || k === 'diya' ? KIND.granite : KIND.plaster, dim = matter({ far: true }), dimSway = matter({ far: true, wind: 1 }), afar = (k) => k === 'flame' || k === 'win' ? glow : /^(frond|trunk)$/.test(k) ? dimSway : /^(pad|lotus|diya)$/.test(k) ? stone : dim, mat = (k) => /^(bulb|flame|win)$/.test(k) ? glow : /^(frond|trunk|coconut)$/.test(k) ? sway : stone; let n = 0; this.feelers = []; this.rising = [];
    for (const [k, list] of Object.entries(T.parts)) { for (const p of list) { p.kind ??= kindOf(k); if (free.test(k)) p.cell = 1; if (p.z > -2 && (p.order >= 0 || p.cell) && !/ground|bulb|flame|frond|trunk|coconut|lamp|col|frame/.test(k)) this.feelers.push([p.x, p.y + (p.cell ? .9 : .6), p.z, p.order, k]); } const m = this.add(pieces(build(k, !this.lite), list, mat(k), k !== 'bulb'), k); m.userData.flat = k === 'ground'; this.rising.push(m); if (++n % 6 === 0) await breathe(.62 + .22 * n / 48); }
    const village = land(this.lite, WATER); for (const [k, list] of Object.entries(village)) { for (const p of list) p.kind ??= kindOf(k); const m = this.add(pieces(build(k, !/bush|grove/.test(k) && !this.lite), list, afar(k), false), k); m.userData.land = afar(k) !== glow; m.receiveShadow = afar(k) === stone; m.renderOrder = 2; } await breathe(.86);
    this.orders = Object.values(T.parts).flat().map((p) => p.order).sort((a, b) => a - b); this.total = T.count;
    this.add(pieces(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), [{ x: 0, y: -.5, z: -190, s: 420, c: 0xa98a64, rough: .95 }], matter({ sand: true }), false), 'ground'); this.air = new Air(this.f, this.calm, this.lite);
    /* film stills in the frames, hellos on the boards */
    const at = (y) => T.order(y) + .014; this.screens = T.spots.screens.map(([x, y, z], k) => { const t = films[k]; t.repeat.set(.92, 1); t.offset.set(.04, 0); const m = this.add(pieces(new THREE.PlaneGeometry(3.76, 2.3).translate(0, 1.15, 0), [{ x, y, z, order: at(y), rough: .12 }], matter({ map: t, light: .55 }), false), 'slab'); this.rising.push(m); return [x, y + 1.1, z, -1, 'screen']; });
    const boards = T.spots.signs.map(([x, y, z], k) => { this.feelers.push([x, y + 1.5, z + .3, at(y), 'hello', k]); return { x, y, z: z - .15, order: at(y), kind: KIND.polished, cell: k % 2 + (1 - (k >> 1)) * 64 }; }); this.rising.push(this.add(pieces(block(4.2, 3.1, .3, .05), boards, matter({ carve: { tex: hello, grid: new THREE.Vector2(.5, .5), box: new THREE.Vector2(4.2, 3.1), rim: .12, deep: 6 }, light: .12 })), 'slab'));
    /* seven pots of gold, one for each named award */
    const pot = build('kalasam', !this.lite), gold = { c: colour('gold'), metal: 1, rough: .2 }; this.pots = T.spots.pots.map((p) => { const m = this.add(pieces(pot, [{ x: 0, y: 0, z: 0, ...gold }], stone), 'slab'); m.position.set(...p); Object.assign(m, { home: p[1], k: 0, lift: 0 }); return m; });
    /* 150 awards, 150 pots: a halo of gold behind the roof */
    const crown = RINGS.flatMap((R, r) => Array.from({ length: 20 + r * 5 }, (_, i) => { const n = 19 + r * 5, a = (i / n - .5) * 2 * SPAN; return { x: Math.sin(a) * R, y: T.cy + .4 + Math.cos(a) * R, z: -1.6, yaw: Math.PI / 2, tilt: a, s: .42, ...gold, cell: 1, order: r * .13 + Math.abs(i / n - .5) * .5 }; })), shine = matter({ own: this.halo, light: .5 }); this.crown = crown.map((p) => [p.x, p.y, p.z, p.order, 'pot']);
    this.rays = [this.add(pieces(build('mini', !this.lite), crown, shine, false), 'slab'), this.add(pieces(build('halo', !this.lite), [{ x: 0, y: T.cy + .4, z: -1.9, ...gold, rough: .25 }], shine, false), 'slab')];
    /* the map: the north lies flat, the south stands up. North points up the screen, whichever way the camera stands */
    const dots = [], cols = ['red', 'blue', 'yellow', 'teal', 'pink', 'green', 'orange', 'violet'], q = .8, az = this.stops[1][6], c = Math.cos(az), s = Math.sin(az); for (let la = 8; la < 37.3; la += q) for (let lo = 68; lo < 97.5; lo += q) if (inside(lo, la)) { const X = lo - 82, Z = -(la - 21.5) * 1.06, south = la < 19.4 && lo < 84.8, h = south ? 1 + Math.round((19.4 - la) * .28 + (Math.sin(lo * 9 + la * 5) + 1) * .8) : 1; for (let j = 0; j < h; j++) dots.push({ x: X * c + Z * s, y: .2 + j, z: Z * c - X * s + 1, yaw: az, s: .84, c: south ? colour(cols[(Math.round(lo * 3 + la * 7) + j) % 8]) : 0xfffaf0, kind: KIND.plaster, order: clamp((37 - la) / 30 * .7 + j * .05, 0, .93), rough: .26 }); }
    this.india = this.add(pieces(build('brick1'), dots, matter({ own: this.map }), false), 'slab'); this.sea = this.add(pieces(new THREE.CylinderGeometry(1, 1, .3, 96), [{ x: 0, y: 0, z: 0, c: 0x0784b8, rough: .3, kind: KIND.enamel }], stone, false), 'slab'); this.sea.position.set(1, -.08, 0); /* the three seas, in paint */ this.south = dots.map((p) => [p.x, p.y + .6, p.z, p.order, 'stone']);
    /* every logo, cut into black granite and gilded, on one wall in front of the tower. Nobody's name sits on the temple */
    this.wallM = matter({ own: this.wall, carve: { tex: logos, grid: new THREE.Vector2(1 / 7, 1 / 9), box: new THREE.Vector2(4.7, 2.7), rim: .1, deep: this.lite ? 4.5 : 9 }, grain: 1.6, light: .55 }); this.backM = matter({ own: this.wall });
    /* the tank */
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(520, 260).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...U, tR: { value: null }, uSunC: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() } }, vertexShader: 'varying vec3 vW; varying vec4 a; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; a=gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW; varying vec4 a; uniform sampler2D tR,uDetail; uniform float uT,uFog; uniform vec3 uSun,uSunC,uDeep,uFogN,uFogS;
        void main(){ vec3 v=vW-cameraPosition; float far=length(v); v/=far; vec2 p=vW.xz; vec2 n=(texture2D(uDetail,p*.021+uT*vec2(.006,.011)).xy+texture2D(uDetail,p*.047-uT*vec2(.013,.004)).xy-1.004)*1.1+(texture2D(uDetail,p*.16+uT*.02).xy-.502)*.35; n*=.34/(1.+far*.006); vec3 N=normalize(vec3(n.x,1.,n.y));
        float F=.02+.98*pow(1.-max(dot(-v,N),0.),5.); vec2 q=a.xy/a.w*.5+.5; vec3 R=texture2D(tR,clamp(vec2(q.x,1.-q.y)+n*vec2(.10,.26),.002,.998)).rgb; vec3 h=normalize(uSun-v); float g=pow(max(dot(N,h),0.),900.)*60.; vec3 c=mix(uDeep,R,clamp(F*1.15+.06,0.,1.))+uSunC*g*F;
        float fg=1.-exp(-far*uFog); c=mix(c,mix(uFogN,uFogS,pow(max(dot(v,uSun),0.),6.)),fg*.8); gl_FragColor=vec4(c,0.); }` })); this.water.position.set(0, WATER, 151); this.water.frustumCulled = false; this.scene.add(this.water); await breathe(.9);
  }
  sky([A, B, C], [As, Bs, Cs]) {
    const m = this.skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, tA: { value: A }, tB: { value: B }, tC: { value: C }, tAs: { value: As }, tBs: { value: Bs }, tCs: { value: Cs }, uMix: { value: 0 }, uLook: { value: 1 }, uSoft: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 w=vec4(cameraPosition+position*800.,1.); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vD; uniform sampler2D tA,tB,tC,tAs,tBs,tCs; uniform float uMix,uT,uLook,uSoft; uniform vec3 uFogN,uFogS,uSun,uKey;
        /* the .hdr lights the scene; the .webp is the same sky, sharp enough to look at (rows 3 below to 42 above the horizon) */
        vec3 at(sampler2D t,sampler2D s,vec3 d){ float e=asin(clamp(d.y,-1.,1.)),U=atan(d.z,d.x)/6.2831853+.5; vec3 c=textureLod(t,vec2(U,e/3.14159265+.5),0.).rgb; float v=(degrees(e)+3.)/45.,k=uLook*smoothstep(0.,.01,v)*smoothstep(1.,.9,v); if(k>0.){ vec3 q=textureLod(s,vec2(U+sin(uT*.012)*.004*smoothstep(.1,.5,d.y),v),0.).rgb; q*=q; c=mix(c,q/max(1.-q,.02),k); } return c; }
        void main(){ vec3 d=normalize(vD); vec3 c=vec3(0.); if(uMix<1.) c+=at(tA,tAs,d)*(1.-uMix)*(1.+1.5*uLook); if(uMix>0.) c+=at(tB,tBs,d)*(1.-abs(uMix-1.))*(1.+.5*uLook); if(uMix>1.) c+=at(tC,tCs,d)*(uMix-1.)*(1.+.6*uLook); { /* what you look at: a deep blue noon and real colour in the clouds. What lights the stones stays as photographed */ float l=dot(c,vec3(.21,.72,.07)),w=uLook*clamp(1.35-uMix,0.,1.); c=max(mix(vec3(l),c,1.+.75*w),0.); c*=mix(vec3(1.),mix(vec3(1.),vec3(.34,.66,1.12),smoothstep(-.02,.30,c.b/max(l,.001)-1.02)),w); } c+=vec3(.70,.88,1.15)*uSoft*(1.-uLook)*exp((dot(d,uKey)-1.)*9.); c=mix(c,mix(uFogN,uFogS,pow(max(dot(d,uSun),0.),6.)),(d.y<0.?1.:.92*exp(-d.y*24.))); gl_FragColor=vec4(c,0.); }` });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); dome.frustumCulled = false; dome.renderOrder = 5; this.scene.add(dome); this.skyOnly = new THREE.Scene().add(new THREE.Mesh(dome.geometry, m)); this.pm = new THREE.PMREMGenerator(this.f.r);
    this.suns = [V3(-.62, .62, .48).normalize(), V3(-.80, .21, .55).normalize(), V3(-.137, .055, -.989).normalize()]; // late gold from the front left; then it goes down behind the temple, into the sea. tools/sky.py paints the same two
    /* one shadow map over the whole temple, and it stays put: a map that follows the camera makes every shadow edge crawl */
    const L = this.sun = new THREE.DirectionalLight(0xffffff, 1), c = L.shadow.camera; L.castShadow = true; L.shadow.mapSize.setScalar(this.lite ? 1536 : 4096); Object.assign(c, { left: -47, right: 47, top: 47, bottom: -47, near: 10, far: 260 }); c.updateProjectionMatrix(); L.shadow.bias = 0; L.shadow.normalBias = .05; L.target.position.set(0, 25, 0); this.scene.add(L, L.target);
    this.lamps = [-1, 1].map((x) => { const p = new THREE.PointLight(0xffd0a0, 0, 130, 1.1); p.position.set(x * 17, 5, 31); this.scene.add(p); return p; });
  }
  size(w, h) { this.W = w; this.H = h; this.tall = w / h < .9; this.f.size(w, h); this.hang(this.tall ? 3 : 7); }
  /** the resting camera distance at stop i: rows are set for one screen shape, narrower ones step back */
  far(i) { return this.farAt(this.stops[i][this.tall ? 5 : 4]); }
  farAt(d) { const a = this.W / this.H; return d * (this.tall ? clamp(.62 / a, 1, 1.7) : clamp(1.65 / a, 1, 1.5)); }
  /** set the brand stones out in rows of n, on a gentle curve, with one dark slab behind them */
  hang(n) {
    if (this.wide === n) return; this.wide = n; for (const m of [this.board, this.back]) if (m) { this.scene.remove(m); m.geometry.dispose(); } const names = this.D.CLIENTS, rows = this.rows = Math.ceil(names.length / n), R = 70;
    const list = names.map((_, k) => { const c = k % n - (n - 1) / 2, r = k / n | 0, a = c * G / R; return { x: Math.sin(a) * R, y: (rows - 1 - r) * V, z: R - Math.cos(a) * R, yaw: -a, kind: KIND.polished, c: QUILT[(k % n + (k / n | 0) * 3) % QUILT.length], order: .02 + ((rows - 1 - r) * .055 + Math.abs(c) * .05) * (rows > 9 ? .62 : 1), cell: k % 7 + (8 - (k / 7 | 0)) * 64 }; });
    this.plaques = list.map((p, k) => [p.x, p.y + 1.35, p.z, p.order, 'plaque', k]); this.board = this.add(pieces(build('plaque'), list, this.wallM, false), 'slab'); this.back = this.add(pieces(block(n * G + 1.1, rows * V + 1.1, 1, .12), [{ x: 0, y: -.7, z: -1.15, kind: KIND.granite, c: 0x141b38, rough: .8 }], this.backM, false), 'slab'); for (const m of [this.board, this.back]) { m.matrixAutoUpdate = false; m.visible = false; }
  }
  /** stand the wall where the page leaves room for it, facing the resting camera. On a phone it is a long wall, and scrolling reads down it */
  stand(s) {
    const [, x, y, z, , , az, el] = this.stops[5], P = this.tall, asp = this.W / this.H, tan = Math.tan(this.cam.fov * Math.PI / 360), W = this.wide * G, H = this.rows * V, room = P ? .93 : .50, K = .82, d = P ? W / (2 * tan * asp * room) : Math.max(W / (2 * tan * asp * room), H / (2 * tan * .77)), n = V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), right = V3(Math.cos(az), 0, -Math.sin(az)), up = V3().crossVectors(n, right), [sx, sy] = this.shift();
    const slide = P ? mix(.5, -.5, clamp((s - 4.76) / .5)) * Math.max(0, H - 2 * d * tan * .56) : 0, X = ((P ? 0 : .87 - room) - sx) * d * tan * asp, Y = ((P ? .30 : -.01) - sy) * d * tan - H / 2 - slide, M = this.board.matrix.makeBasis(right, up, n).scale(V3(K, K, K)).setPosition(V3(x, y, z).addScaledVector(n, this.far(5) - d * K).addScaledVector(right, X * K).addScaledVector(up, Y * K));
    this.back.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(0, -(1 - ease(clamp(this.wall.uB.value * 1.5))) * H * 1.3, 0)); this.board.matrixWorldNeedsUpdate = this.back.matrixWorldNeedsUpdate = true;
  }
  shift() { return this.look ? [0, .06] : this.tall ? [0, .34] : [.36, 0]; }
  /** which stone is under the pointer? Walk every piece once and keep the nearest one the ray passes through */
  under(list, B, inv, reach = 1.15) {
    const p = this.ptr, P = this.cam.projectionMatrix.elements, a = V3((p.x + P[8]) / P[0], (p.y + P[9]) / P[5], -1).applyMatrix4(this.cam.matrixWorld), o = this.cam.position.clone(); if (inv) { a.applyMatrix4(inv); o.applyMatrix4(inv); } a.sub(o).normalize(); let best = null, near = 1e9;
    for (const q of list) { if (q[3] >= 0 && q[3] > B * 1.06 - .06) continue; const x = q[0] - o.x, y = q[1] - o.y, z = q[2] - o.z, d = x * a.x + y * a.y + z * a.z; if (d < 2 || d > near) continue; if (x * x + y * y + z * z - d * d < reach * reach) { near = d; best = q; } } return best;
  }
  /** the hand on the stones: one point, two ripples. The bending happens on the graphics card */
  touch(dt, t) {
    let hit = null, wall = null; if (this.ptr.on && !this.calm) { if (this.board.visible && this.wall.uB.value > .9) wall = this.under(this.plaques, 1, this.board.matrix.clone().invert(), 1.7); if (!wall && this.halo.uB.value > .9) hit = this.under(this.crown, 1, null, .7); if (!wall && !hit) { const map = this.map.uB.value > .5; hit = this.under(map ? this.south : this.feelers, map ? this.map.uB.value : U.uB.value); } }
    this.hit = wall || hit; if (this.focus >= 0) hit = this.screens[this.focus]; const go = (h, q) => { if (q) { const k = h.w < .03 ? 1 : damp(14, dt); h.set(mix(h.x, q[0], k), mix(h.y, q[1], k), mix(h.z, q[2], k), h.w); } h.w = mix(h.w, q ? 1 : 0, damp(q ? 9 : 4, dt)); if (h.w < .002) h.w = 0; };
    const h = U.uHand.value, was = h.clone(); go(h, hit); go(this.wall.uHand.value, wall); if (this.hit !== this.was) { this.was = this.hit; this.over?.(!!this.hit); } return Math.hypot(h.x - was.x, h.y - was.y, h.z - was.z, h.w - was.w) > .003 || U.uTap.value.some((a) => t > a.w && t - a.w < 2.7);
  }
  /** a tap: a ripple through the stone, and marigolds. Says what was hit, so the page can pick the sound */
  tap(t) { const q = this.hit; if (!q) return null; const wall = q[4] === 'plaque'; this.ripple(q, t, wall ? this.wall : U); const p = V3(q[0], q[1], q[2]); if (wall) p.applyMatrix4(this.board.matrix); this.air.pop(p, t); return q; }
  ripple(q, t, own = U) { this.turn = ((this.turn ?? 0) + 1) % 2; own.uTap.value[this.turn].set(q[0], q[1], q[2], t); }
  ring(k, t) { const A = this.T.tiers[1]; this.ripple([this.T.spots.tools[k], A.y + 1, A.z + 1], t); }
  /** the camera row and the build at a float stop s */
  at(s) { const i = clamp(Math.floor(s), 0, 6), k = ease(clamp((s - i - .06) / .88)), A = this.stops[i], B = this.stops[i + 1], r = A.map((a, n) => mix(a, B[n], k)); r[4] = this.farAt(Math.exp(mix(Math.log(A[this.tall ? 5 : 4]), Math.log(B[this.tall ? 5 : 4]), k))); if (i === 0) r[0] = 1 - ease(clamp((s - .05) / .6)); if (i === 1) r[0] = B[0] * clamp((k - .3) / .7); return r; }
  built() { const t = this.v[0] * 1.06 - .03; let a = 0, b = this.orders.length; while (a < b) { const m = a + b >> 1; this.orders[m] <= t ? a = m + 1 : b = m; } return a; }
  /** make everything ready behind the loader, so nothing has to be made in the middle of a scroll */
  async warm(step) { for (let i = 0; i <= 12; i += 3) { this.light(i / 6, true); step(.9 + i * .004); await new Promise((r) => setTimeout(r)); } this.hour = undefined; const show = this.scene.children.map((m) => m.visible); this.scene.children.forEach((m) => { m.visible = true; }); this.cam.position.set(0, 25, 160); this.cam.lookAt(0, 25, 0); await this.f.r.compileAsync(this.scene, this.cam); step(.96); { const f = this.f, [w, h] = f.css, k = f.scale; f.size(w, h, 64 / Math.max(w, h)); f.once = true; f.owe = true; this.water.material.uniforms.tR.value = f.mirror.texture; f.frame({ exposure: 1, bloom: .05, mirrorY: WATER, water: this.water, shadows: true }); f.size(w, h, k); } /* everything drawn once, stamp-sized, so the first real scroll has nothing left to prepare */ this.scene.children.forEach((m, i) => { m.visible = show[i]; }); step(1); }
  /** h: the hour. 0 noon, 1 golden, 2 after sunset. Every stop has its own, so no two stops share a colour */
  /** five skylights are baked before the doors open. The eight in between are made one at a time, when nobody is scrolling */
  fill() { for (let n = 0; n <= 12; n++) if (!this.envs[n]) { this.light(n / 6, true); this.light(this.hour); return true; } return false; }
  light(h, bake) {
    const u = this.skyM.uniforms, i = Math.min(1, Math.floor(h)), k = h - i, at = (...rows) => { const a = rows[i], b = rows[i + 1]; return a.map((v, n) => mix(v, b[n], k)); }, one = (...v) => mix(v[i], v[i + 1], k), S = U.uSun.value.copy(this.suns[i]).lerp(this.suns[i + 1], ease(k)).normalize(), L = this.sun, w = this.water.material.uniforms; u.uMix.value = h;
    L.color.setRGB(...at([1, .93, .82], [1, .74, .44], [1, .38, .22])); L.intensity = one(6.8, 8, 3.2); U.uSunL.value.copy(L.color).multiplyScalar(L.intensity); U.uLit.value.set(S.x, S.y, S.z, 0); L.position.copy(L.target.position).addScaledVector(S, 130);
    U.uFogN.value.setRGB(...at([.30, .52, .88], [.40, .38, .46], [.13, .08, .24])); U.uFogS.value.setRGB(...at([.75, .82, .92], [1.1, .60, .28], [.95, .26, .20])); U.uLamp.value = one(0, .5, 1); w.uSunC.value.copy(L.color).multiplyScalar(5); w.uDeep.value.setRGB(...at([.015, .13, .17], [.02, .07, .09], [.03, .015, .05]));
    const want = Math.round(h * 6), E = this.envs ||= [], n = bake ? want : E.reduce((a, _, i) => Math.abs(i - want) < Math.abs(a - want) ? i : a, 99); u.uSoft.value = this.soft = one(1.2, 2.4, 1); if (bake) { u.uLook.value = 0; E[n] = this.pm.fromScene(this.skyOnly, 0, 1, 3000, { size: this.lite ? 64 : 128 }); u.uLook.value = 1; this.f.r.autoClear = false; } this.scene.environment = E[n].texture; this.scene.environmentIntensity = one(1.25, 1.15, 1.1);
  }
  /** Just look: drag to walk round and up, wheel or pinch to step closer */
  orbit(dx, dy, zoom = 1) { const e = this.look; e.az -= dx; e.far = clamp(e.far * zoom, 9, 170); e.y = clamp(e.y + dy * e.far * .12, 2, 56); }
  gaze(on) { this.look = on ? { az: -.42, y: 15, far: this.tall ? 74 : 52 } : null; this.eye = null; this.jump = true; }
  frame(dt, t, s) {
    const f = this.f, p = this.ptr, o = this.look, cut = this.jump; this.jump = false; const goal = this.at(o ? 0 : s), v = this.v ||= goal.slice(), k = cut ? 1 : damp(9, dt); for (let i = 0; i < 9; i++) v[i] = Math.abs(goal[i] - v[i]) < 1e-5 ? goal[i] : mix(v[i], goal[i], k); if (o) v[8] = .8; if (this.intro < 1) v[0] = Math.min(v[0], ease(this.intro));
    U.uT.value = t; let moved = this.B !== v[0]; U.uB.value = this.B = v[0]; if (moved) for (const m of this.rising) m.upto(v[0]); const hour = clamp(v[8], 0, 2), dusk = clamp(hour - 1); if (this.hour === undefined || Math.abs(this.hour - hour) > .012 || (this.hour !== hour && hour === goal[8])) { this.hour = hour; this.light(hour); moved = true; } this.night = dusk;
    /* camera */
    const sway = this.calm ? 0 : 1, soft = damp(3, dt); p.sx = mix(p.sx, p.seen ? p.x : 0, soft); p.sy = mix(p.sy, p.seen ? p.y : 0, soft); let [, x, y, z, far, , az, el] = v; az += p.sx * .045 * sway; el += p.sy * -.02 * sway;
    if (o) { const e = this.eye ||= { ...o }; for (const n in o) e[n] = Math.abs(o[n] - e[n]) < 1e-4 ? o[n] : mix(e[n], o[n], damp(7, dt)); x = 0; z = 0; ({ y, far, az } = e); el = .05; this.settled = Object.keys(o).every((n) => e[n] === o[n]); }
    this.cam.position.set(x + Math.sin(az) * Math.cos(el) * far, Math.max(y + Math.sin(el) * far, WATER + 1.2), z + Math.cos(az) * Math.cos(el) * far); this.cam.lookAt(x, y, z); f.shift = this.shift(); this.cam.updateMatrixWorld();
    if (this.touch(dt, t)) moved = true;
    /* what comes and goes: pots, halo, map, brand wall */
    const run = (u, to, speed) => { u.value = cut ? to : mix(u.value, to, damp(speed, dt)); if (Math.abs(u.value - to) < .002) u.value = to; return u.value > .004; };
    this.pots.forEach((m, i) => { const on = o ? 1 : clamp((s - 5.55 - i * .055) * 6) || (s < .9 ? clamp((v[0] - .97) * 40) : 0), was = m.k + m.lift; m.k = cut ? on : mix(m.k, on, damp(7, dt)); m.lift = mix(m.lift, this.hot === i ? 1 : 0, damp(9, dt)); if (Math.abs(m.k + m.lift - was) > 1e-4) moved = true; m.position.y = m.home + (1 - m.k) ** 2 * 16 + m.lift * .8; m.scale.setScalar(Math.max(.001, Math.min(1, m.k * 3)) * (1 + m.lift * .3)); m.rotation.y = (1 - m.k) * 6 + m.lift * 1.2; m.visible = m.k > .004; });
    const halo = run(this.halo.uB, o ? 0 : clamp((s - 5.42) / .46), 5); for (const m of this.rays) m.visible = halo; this.sea.visible = this.india.visible = run(this.map.uB, o ? 0 : clamp(ease(clamp((s - .5) / .42)) - ease(clamp((s - 1.12) / .3))), 8); { const k = ease(clamp(this.map.uB.value * 2)) * 31 + .001; this.sea.scale.set(k, 1, k); } this.board.visible = this.back.visible = run(this.wall.uB, o ? 0 : clamp(ease(clamp((s - 4.5) / .34)) - ease(clamp((s - 5.28) / .3))), 7); if (this.board.visible) this.stand(s);
    this.lamps.forEach((l, i) => { l.intensity = dusk * 420 * (this.calm ? 1 : .96 + .04 * Math.sin(t * 9.1 + i * 2) * Math.sin(t * 5.3 + i)); }); this.air.h = f.h * .5; this.air.frame(t, dusk, o ? 0 : clamp((s - 6.55) * 3));
    const wet = this.cam.position.z > 21 && (far > 60 || y < 15); this.water.visible = this.cam.position.z > 0; this.water.material.uniforms.tR.value = f.mirror.texture; f.frame(this.o = { exposure: mix(1.32, 1.5, clamp(hour / 1.6)), bloom: mix(.04, .1, dusk), mirrorY: wet ? WATER : null, water: this.water, shadows: moved, focus: Math.max(6, far - 8), aperture: mix(.055, .03, clamp((far - 45) / 90)) });
  }
  /** hold still and it becomes a photograph: a real lens, a sun with a size, and sky light that casts its own shadows */
  expose() {
    const f = this.f, L = this.sun, i0 = f.shots, u = U.uSun.value.clone(), SUN = .375, hal = (i, b) => { let f = 1, x = 0; for (i++; i; i = i / b | 0) { f /= b; x += f * (i % b); } return x; }; if (!i0) { this.dome = this.heaven(this.hour); this.nSun = this.nSky = 0; } const col = L.color.clone(), power = L.intensity, flat = this.scene.children.filter((m) => m.userData.flat), land = this.scene.children.filter((m) => m.userData.land);
    return f.expose({ ...this.o, lights: (i) => {
      const sun = (i * .61803 + .2) % 1 < SUN, dir = V3(); if (sun) { const j = this.nSun++, a = hal(j, 2) * 6.2832, r = Math.sqrt(hal(j, 3)) * mix(.03, .09, this.night), x = V3(0, 1, 0).cross(u).normalize(), y = V3().crossVectors(u, x); dir.copy(u).addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r).normalize(); L.intensity = power / SUN; }
      else { const j = this.nSky++, H = this.dome, q = hal(j, 2) * H.total; let a = 0, b = H.sum.length - 1; while (a < b) { const m = a + b >> 1; H.sum[m] < q ? a = m + 1 : b = m; } const az = ((a % 64 + hal(j, 3)) / 64 - .5) * 6.2832, el = (((a / 64 | 0) + hal(j, 5)) / 32 - .5) * Math.PI; dir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)); L.color.fromArray(H.rgb, a * 3); L.intensity = 1 / (1 - SUN); }
      U.uLit.value.set(dir.x, dir.y, dir.z, sun ? 0 : 1); for (const m of flat) m.castShadow = dir.y > 0; for (const m of land) m.castShadow = true; L.position.copy(L.target.position).addScaledVector(dir, 130); L.updateMatrixWorld(); },
    done: () => { L.color.copy(col); L.intensity = power; U.uLit.value.set(u.x, u.y, u.z, 0); L.position.copy(L.target.position).addScaledVector(u, 130); L.updateMatrixWorld(); for (const m of flat) m.castShadow = true; for (const m of land) m.castShadow = false; } });
  }
  dv0(x, y) { const a = ((x + .5) / 64 - .5) * 6.2832, e = ((y + .5) / 32 - .5) * Math.PI; return (this.dq ||= new THREE.Vector3()).set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); }
  /** the sky as 64 x 32 lamps, chosen as often as they are bright. Below the horizon: the red earth, lit by that sky and that sun. */
  heaven(d) { const m0 = Math.min(1, Math.floor(d)), k = d - m0, I = this.scene.environmentIntensity, un = THREE.DataUtils.fromHalfFloat, [A, B] = this.hdrs.slice(m0, m0 + 2).map((t) => t.image), n = 64 * 32, L = new Float32Array(n * 3), E = [0, 0, 0], area = (y) => (Math.sin(((y + 1) / 32 - .5) * Math.PI) - Math.sin((y / 32 - .5) * Math.PI)) * 6.2832 / 64;
    for (let y = 16; y < 32; y++) for (let x = 0; x < 64; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const q = ((y * 4 + j) * 256 + x * 4 + i) * 4 + c; s += mix(un(A.data[q]), un(B.data[q]), k); } s = (s / 16 + [.70, .88, 1.15][c] * this.soft * Math.exp((this.dv0(x, y).dot(U.uKey.value) - 1) * 9)) * I; L[(y * 64 + x) * 3 + c] = s; E[c] += s * area(y) * Math.sin(((y + .5) / 32 - .5) * Math.PI); }
    const su = this.sun, e = Math.max(0, U.uSun.value.y) * .35, earth = [.30, .27, .16]; for (let y = 0; y < 16; y++) for (let x = 0; x < 64; x++) for (let c = 0; c < 3; c++) L[(y * 64 + x) * 3 + c] = earth[c] / Math.PI * (E[c] + su.color.toArray()[c] * su.intensity * e);
    const sum = new Float32Array(n), rgb = new Float32Array(n * 3); let T = 0; for (let i = 0; i < n; i++) { const a = area(i / 64 | 0), l = (L[i * 3] * .3 + L[i * 3 + 1] * .59 + L[i * 3 + 2] * .11 + .01) * a; T += l; sum[i] = T; for (let c = 0; c < 3; c++) rgb[i * 3 + c] = L[i * 3 + c] * a / l; } for (let i = 0; i < n * 3; i++) rgb[i] *= T; return { sum, rgb, total: T }; }
}
