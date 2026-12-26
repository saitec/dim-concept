// The film: a stage of paper sheets, one behind the other, and a camera that walks through them. Plain WebGL 2, no library.
// Some sheets are cut from photographs and old plates, some are real footage you turn like a flip book by scrolling.
export const TAN = .5; // the lens: half the picture's height at distance 1
const V = `#version 300 es
precision highp float; uniform mat4 vp; uniform vec3 at; uniform vec2 size, pin, turn; uniform vec4 rect; out vec2 uv, q;
void main() { q = vec2(gl_VertexID & 1, gl_VertexID >> 1); uv = rect.xy + vec2(q.x, 1. - q.y) * rect.zw; vec2 p = (q - pin) * size, s = vec2(sin(turn.x), cos(turn.x)); p = vec2(p.x * s.y - p.y * s.x, p.x * s.x + p.y * s.y); gl_Position = vp * vec4(at + vec3(p.x * cos(turn.y), p.y, -p.x * sin(turn.y)), 1); }`;
const F = `#version 300 es
precision highp float; precision highp int; uniform sampler2D pic; uniform int kind; uniform float time, alpha, lines; uniform vec2 size, screen; uniform vec4 rect, a, b, hole; uniform vec3 dark, mid, pale; in vec2 uv, q; out vec4 o;
const vec3 PAPER = vec3(.97, .945, .885);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float rag(vec2 p) { return noise(p * 2.3) * .6 + noise(p * 7.) * .26 + noise(p * 24.) * .14; }
/* very close to a sheet: round the pixels off, then print them sharp again */
vec4 near(vec2 u) { vec2 S = vec2(textureSize(pic, 0)), g = fwidth(u) * S; float m = max(g.x, g.y); vec4 c = texture(pic, u); if (m > .7) return c; vec2 t = u * S - .5, i = floor(t), f = t - i, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, k = i + w2 / w, l = (i + .5 + w2 / w) / S, a = (i - .5) / S, b = (i + 2.5) / S;
  vec4 r = texture(pic, l) * w.x * w.y + texture(pic, vec2(a.x, l.y)) * w0.x * w.y + texture(pic, vec2(b.x, l.y)) * w3.x * w.y + texture(pic, vec2(l.x, a.y)) * w.x * w0.y + texture(pic, vec2(l.x, b.y)) * w.x * w3.y; r /= w.x * w.y + w0.x * w.y + w3.x * w.y + w.x * w0.y + w.x * w3.y; float e = clamp((r.a - .5) * .5 / max(m, .08) + .5, 0., 1.); vec3 q = r.a > .02 ? r.rgb / r.a : r.rgb; q = clamp(q + (noise(u * S * 2.3) - .5) * .09 * smoothstep(.7, .2, m), 0., 1.); float ly = dot(q, vec3(.3, .55, .15)), hw = dot(u * S, vec2(.26, .97)) * .42 + noise(u * S * .12) * 1.4, hl = abs(fract(hw) - .5) * 2., hf = fwidth(hw) * 1.5; q = mix(q, ly < .35 ? q * 1.45 + .035 : q * .74, smoothstep(hf, -hf, hl - (.62 - ly * .5)) * .75 * smoothstep(.5, .28, m)); return mix(c, vec4(q * e, e), smoothstep(.7, .5, m)); }
/* a printed picture: strong flat colour, and ruled lines that swell in the dark */
vec3 print(vec3 c, vec2 p) { float L = dot(c, vec3(.3, .55, .15)), n = lines; float J = L * 4. + (noise(p * 190.) - .5) * .5; J = (floor(J) + smoothstep(.3, .7, fract(J))) / 4.; c *= mix(1., (J + .06) / (L + .06), .75); L = mix(L, J, .75); vec3 w = L < .5 ? mix(dark, mid, L * 2.) : mix(mid, pale, L * 2. - 1.); c = mix(c, w, a.x);
  vec2 h = p + (vec2(noise(p * 2.2), noise(p * 2.2 + 7.)) - .5) * .12; float y = (dot(h, vec2(.34, .94)) + L * .03) * n * .8, f = fwidth(y) * .75, k = abs(fract(y) - .5) * 2.; float ink = smoothstep(-f * 2., f * 2., (.62 - L * .9) - k) * a.y * smoothstep(.9, .35, f); return mix(c, dark, ink) * (.96 + .07 * noise(p * 260.)); }
void main() {
  if (kind == 0) { vec4 c = near(uv); float s = texture(pic, uv - b.zw, 3.2).a * a.w; c.rgb = mix(c.rgb, dark * c.a, a.x); o = vec4(c.rgb, c.a + (1. - c.a) * s) * alpha; if (o.a < .004) discard; return; } /* a cut-out and its shadow */
  if (kind == 1 || kind == 2) { /* backdrops: 1 real footage, 2 flat colour with rays */
    vec3 c; if (kind == 1) c = print(texture(pic, uv).rgb, vec2(q.x * size.x / size.y, q.y)); else { vec2 d = (q - b.xy) * vec2(size.x / size.y, 1.); float r = a.x > 0. ? smoothstep(-.02, .02, sin(atan(d.y, d.x) * a.x + time * .02)) * a.y : 0.; c = mix(dark, mid, r) * (.97 + .05 * noise(q * vec2(size.x / size.y, 1.) * 330.)); }
    float m = 1.; if (hole.z > 0.) { vec2 d = (gl_FragCoord.xy / screen - hole.xy) * vec2(screen.x / screen.y, 1.); float e = length(d) - hole.z * (.72 + .56 * rag(d / (hole.z + .25) * .9 + hole.w)), rim = .012 + .05 * rag(d * 3. + 9.) * min(1., hole.z * 2.5); if (e < 0.) discard; c = mix(PAPER * (.93 + .1 * noise(d * 90.)), c * (1. - .35 * smoothstep(.03, 0., e - rim)), smoothstep(0., .003, e - rim)); m = smoothstep(0., .003, e); }
    if (b.z > 0.) { vec2 d = (q - .5) * vec2(size.x / size.y, 1.); float r = length(d), f = fwidth(r), tri = max(-d.x - .035, max(d.x * .5 + abs(d.y) * .866 - .038, 0.) - .0); float disc = smoothstep(.115 + f, .115 - f, r), t = smoothstep(f, -f, max(-d.x - .03, d.x * .55 + abs(d.y) - .036)); c = mix(c, vec3(.98, .77, .2), disc); c = mix(c, vec3(.08, .05, .09), max(t * disc, smoothstep(f, -f, abs(r - .115) - .006))); }
    o = vec4(c * m, m) * alpha; return; }
  if (kind == 3) { /* a logo on a paper flag */ vec2 p = (q - vec2(.5, .5)) * vec2(size.x / size.y, 1.), h = vec2(size.x / size.y * .5, .5) - .06; float cut = abs(p.x) / h.x, d = max(abs(p.x) - h.x, max(p.y - h.y, -p.y - h.y + .13 * (1. - cut))), f = fwidth(d); vec2 g = p + vec2(-.025, .04); float s = max(abs(g.x) - h.x, max(g.y - h.y, -g.y - h.y + .13 * (1. - abs(g.x) / h.x)));
    float body = smoothstep(f, -f, d), sh = smoothstep(.05, -.03, s) * .38; vec2 u = (q - vec2(.5, .54)) / .74 + .5; float ink = (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) ? smoothstep(.16, .62, texture(pic, rect.xy + vec2(u.x, 1. - u.y) * rect.zw).r) : 0.; vec3 c = mix(mid * (.96 + .06 * noise(q * 60.)), dark, ink); o = vec4(c * body, body + (1. - body) * sh) * alpha; if (o.a < .004) discard; return; }
  if (kind == 9) { /* birds: only the dark of the footage, printed on the painted sky */ float L = dot(texture(pic, uv).rgb, vec3(.3, .55, .15)), k = smoothstep(a.x, a.x * .6, L) * smoothstep(0., .08, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y))); o = vec4(dark * k, k) * alpha; if (o.a < .004) discard; return; }
  if (kind == 4) { /* rain, ruled like an engraver would */ vec2 p = gl_FragCoord.xy / screen.y; float s = 0.; for (int i = 0; i < 2; i++) { float k = float(i), n = 26. + k * 22.; vec2 g = vec2(p.x * n + p.y * n * .22, p.y * (1.7 + k) + time * (2.6 + k * .9)); float r = hash(vec2(floor(g.x), k)); g.y += r * 9.; float on = step(.45, hash(vec2(floor(g.x), floor(g.y)))); s += on * smoothstep(.09, .03, abs(fract(g.x) - .5)) * step(fract(g.y), .55) * (.75 - k * .3); } o = vec4(pale * s, s) * alpha * .6; return; }
  if (kind == 5) { /* a strip of real sea, cut along the top like a wave */ float x = q.x * a.z + a.w, w = .5 + .5 * sin(x * 4.4 + .9 * sin(x * 2.1 + 1.)), top = 1. - .2 * (1. - w * w) - .07 * noise(vec2(x * 2.6, 1.)) - .025 * noise(vec2(x * 11., 5.)), y = q.y * 1.12, e = top - y, r = .012 + .05 * pow(noise(vec2(x * 7., 3.)), 2.) * (.3 + w); vec3 c = print(texture(pic, uv).rgb, vec2(q.x * size.x / size.y * .4, q.y * .4)); { float g = pow(max(e, 0.), .7) * 34. + noise(vec2(x * 3., e * 7.)) * 2.4, fw = fwidth(g), l = abs(fract(g) - .5) * 2.; c = mix(c, dark, smoothstep(.5 + fw, .5 - fw, l) * .55 * smoothstep(.75, .0, e)); c = mix(c, pale, smoothstep(.16 + fw, .16 - fw, 1. - l) * .5 * smoothstep(.3, .02, e)); } c = mix(c, PAPER, smoothstep(r + .004, r, e)); float m = smoothstep(0., .005, e), sh = smoothstep(-.09, .0, e) * .4; o = vec4(c * m, m + (1. - m) * sh) * alpha; if (o.a < .004) discard; return; }
  if (kind == 6) { /* a hall you walk through: where does this line of sight touch the floor, the bench, the pillars, the beam or the ceiling? */
    vec2 d = (q - .5) * size, e = b.xy; float t = 1e4, face = 0., side = 1.; vec3 n[5] = vec3[5](vec3(0., -1., .55), vec3(.7071, -.7071, .8132), vec3(1., 0., 1.), vec3(.8856, .4645, 1.4848), vec3(0., 1., 1.9));
    for (int i = 0; i < 5; i++) for (float s = -1.; s < 2.; s += 2.) { vec2 m = vec2(n[i].x * s, n[i].y); float k = dot(m, d); if (k > 1e-5) { float h = (n[i].z - dot(m, e)) / k; if (h < t) { t = h; face = float(i); side = s; } } }
    vec2 P = e + d * t; side = P.x < 0. ? -1. : 1.; float ax = abs(P.x), r = face < .5 ? ax : face < 1.5 ? .6 + (ax - .6) * 1.4142 : face < 2.5 ? 1.1657 + P.y + .15 : face < 3.5 ? 2.6057 + (1. - ax) * 2.1526 : 3.2946 + .68 - ax, Z = t + b.z;
    vec2 u = vec2(Z / 2.54, 1. - (clamp(r / 3.9746, .004, .996) * .5 + (side < 0. ? .5 : 0.))); u.y = 1. - u.y; float gx = min(length(vec2(dFdx(Z), dFdy(Z))) / 2.54, .5); vec3 c = textureGrad(pic, vec2(fract(u.x), u.y), vec2(gx * .5, 0.), vec2(0., fwidth(r) / 7.95)).rgb;
    float lit = .3 + 1.1 * exp(-abs(P.y + .3) * 1.5), far = 1. - exp(-t * .075); lit *= .9 + .1 * sin(time * 3. + Z * 2.); c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, 1.35); c = pow(max(c, 0.), vec3(1.25)) * 1.35; vec3 warm = mix(vec3(.55, .5, 1.12), vec3(1.42, 1.08, .74), clamp(lit, 0., 1.)); c = c * warm * mix(.55, 1.12, clamp(lit, 0., 1.)) * mix(.35, 1., a.x); if (face < .5) c *= .8 + vec3(.9, .45, .12) * smoothstep(.1, .6, ax) * a.x; c = mix(c, mix(dark, vec3(.78, .4, .2), .6 * a.x), far); o = vec4(c, 1) * alpha; return; }
  if (kind == 7) { /* a string between two trees */ float y = 4. * (q.x - .5) * (q.x - .5), d = abs(q.y - y), f = fwidth(q.y - y); float m = smoothstep(f * 1.6, f * .6, d); o = vec4(dark * m, m) * alpha; return; }
  vec2 d = min(q, 1. - q) * abs(size); float e = min(d.x, d.y), f = fwidth(e); float m = smoothstep(f * 1.8, f * .8, e); o = vec4(PAPER * m, m) * alpha; /* 8: the outline of a sheet */
}`;
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u} ${r.status}`); return r; };

/** real footage as a flip book: every frame is its own picture, so it turns forward and back as fast as you scroll */
class Clip {
  bits = new Map(); busy = new Set(); at = -1; ratio = 16 / 9;
  constructor(film, url) { this.film = film; this.ready = get(url).then((r) => r.arrayBuffer()).then((b) => { const n = new Uint32Array(b, 0, 1)[0], len = new Uint32Array(b, 4, n); let p = 4 + 4 * n; this.frames = [...len].map((l) => { const x = new Blob([new Uint8Array(b, p, l)], { type: 'image/webp' }); p += l; return x; }); return this.grab(0); }); }
  async grab(k) { if (this.busy.has(k) || this.bits.has(k) || this.dead) return; this.busy.add(k); try { const b = await createImageBitmap(this.frames[k]); if (this.dead) return b.close(); this.ratio = b.width / b.height; this.bits.set(k, b); } finally { this.busy.delete(k); } }
  /** the frame for k (0..1): the closest one that is ready, while the ones around it are fetched */
  show(k) {
    if (!this.frames) return this.tex; const n = this.frames.length, want = Math.round(clamp(k) * (n - 1)), dir = want >= (this.want ?? 0) ? 1 : -1; this.want = want;
    for (const d of [0, 1, 2, 3, -1, 4, 5, -2]) { const j = want + d * dir; if (j >= 0 && j < n && this.busy.size < 4) this.grab(j); }
    let best = -1; for (const j of this.bits.keys()) if (best < 0 || Math.abs(j - want) < Math.abs(best - want)) best = j;
    if (best >= 0 && best !== this.at) { this.tex = this.film.texture(this.bits.get(best), { mips: false, old: this.tex }); this.at = best; }
    for (const [j, b] of this.bits) if (Math.abs(j - want) > 7) { b.close(); this.bits.delete(j); } return this.tex;
  }
  drop() { this.dead = true; for (const b of this.bits.values()) b.close(); this.bits.clear(); if (this.tex) this.film.gl.deleteTexture(this.tex); }
}

export class Film {
  draws = 0; k = 1; /* everything drawn is scaled by this from where you stand: from the front it changes nothing */ box = new Map();
  /** light: a phone. Smaller sheets, and footage cropped for it */
  constructor(cv, light) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); this.cv = cv; this.light = light; if (!gl) throw new Error('no WebGL 2');
    const p = gl.createProgram(); [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]].forEach(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = this.u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.blank = this.texture(new ImageData(1, 1), { mips: false });
  }
  size(w, h, scale) { this.w = w; this.h = h; this.scale = scale; this.cv.width = Math.round(w * scale); this.cv.height = Math.round(h * scale); this.gl.viewport(0, 0, this.cv.width, this.cv.height); this.gl.uniform2f(this.u.screen, this.cv.width, this.cv.height); this.gl.uniform1f(this.u.lines, clamp(this.cv.height / 4.4, 100, 260)); }
  texture(src, { mips = true, old } = {}) { const gl = this.gl, t = old || gl.createTexture(), T = gl.TEXTURE_2D; gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !(src instanceof ImageBitmap)); gl.texImage2D(T, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mips) gl.generateMipmap(T); if (!old) { gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } return t; }
  /** a sheet by name ('delhi', 'clip:birds', or a path). Comes back at once, fills in when loaded */
  sheet(name) {
    if (this.box.has(name)) return this.box.get(name); let s; if (name.startsWith('clip:')) { s = new Clip(this, `assets/clips/${name.slice(5)}${this.w / this.h < .95 ? '-tall' : ''}.bin`); }
    else { s = { ratio: 1 }; s.ready = get(name.includes('/') ? name : `assets/sheets/${name}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b, { premultiplyAlpha: 'premultiply' })).then(async (b) => { s.ratio = b.width / b.height; if (this.light && b.width > 700 && !name.includes('/')) { const c = await createImageBitmap(b, { resizeWidth: Math.round(b.width * (name === 'corridor' ? .7 : .6)), resizeQuality: 'high', premultiplyAlpha: 'premultiply' }); b.close(); b = c; } if (!s.dead) s.tex = this.texture(b); b.close(); }); s.show = () => s.tex; s.drop = () => { s.dead = true; if (s.tex) this.gl.deleteTexture(s.tex); }; }
    this.box.set(name, s); return s;
  }
  /** forget every sheet that is not in this list */
  keep(names) { for (const [n, s] of this.box) if (!names.has(n)) { s.drop(); this.box.delete(n); } }
  /** eye: where you stand [x, y, how far in]. low: how much of the screen the paper covers. yaw, tip: look from the side (the opening) */
  look(eye, low = 0, yaw = 0, tip = 0) {
    const see = 1 - low, kx = TAN * this.w / (this.h * see), k = TAN / see, sy = -(k - TAN), n = .02, f = 900, cy = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(tip), st = Math.sin(tip), P = new Float32Array([1 / kx, 0, 0, 0, 0, 1 / k, 0, 0, 0, sy / k, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
    const R = mul(new Float32Array([1, 0, 0, 0, 0, ct, st, 0, 0, -st, ct, 0, 0, 0, 0, 1]), new Float32Array([cy, 0, s, 0, 0, 1, 0, 0, -s, 0, cy, 0, 0, 0, 0, 1])); this.eye = eye; this.vp = mul(P, mul(R, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -eye[0], -eye[1], eye[2], 1]))); this.gl.uniformMatrix4fv(this.u.vp, false, this.vp);
  }
  /** where a point lands on the screen, 0..1 from the bottom left */
  spot([x, y, z]) { const M = this.vp, w = M[3] * x + M[7] * y - M[11] * z + M[15]; return [(M[0] * x + M[4] * y - M[8] * z + M[12]) / w * .5 + .5, (M[1] * x + M[5] * y - M[9] * z + M[13]) / w * .5 + .5]; }
  /** only touch this part of the screen: [left, bottom, right, top], 0..1. Nothing = all of it */
  only(b) { const gl = this.gl, W = this.cv.width, H = this.cv.height; if (!b) return gl.disable(gl.SCISSOR_TEST); const [l, d, r, u] = b.map((x) => clamp(x)); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(l * W), Math.floor(d * H), Math.ceil((r - l) * W) + 1, Math.ceil((u - d) * H) + 1); }
  clear(c = [.97, .945, .885]) { const gl = this.gl; gl.clearColor(...c, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.draws = 0; }
  /** put one sheet on the stage */
  draw(kind, tex, { at, size, pin = [.5, .5], turn = 0, face = 0, rect = [0, 0, 1, 1], a = [0, 0, 0, 0], b = [0, 0, 0, 0], ink = [[0, 0, 0], [1, 1, 1], [1, 1, 1]], hole = [0, 0, 0, 0], alpha = 1, time = 0 }) {
    const { gl, u, k } = this; gl.uniform1i(u.kind, kind); gl.bindTexture(gl.TEXTURE_2D, tex || this.blank); gl.uniform3f(u.at, at[0] * k, at[1] * k, -at[2] * k); gl.uniform2f(u.size, size[0] * k, size[1] * k); gl.uniform2f(u.pin, pin[0], pin[1]); gl.uniform2f(u.turn, turn, face); gl.uniform4fv(u.rect, rect); gl.uniform4fv(u.a, a); gl.uniform4fv(u.b, b); gl.uniform3fv(u.dark, ink[0]); gl.uniform3fv(u.mid, ink[1]); gl.uniform3fv(u.pale, ink[2]); gl.uniform4fv(u.hole, hole); gl.uniform1f(u.alpha, alpha); gl.uniform1f(u.time, time); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.draws++;
  }
}
