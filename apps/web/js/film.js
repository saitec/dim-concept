// The film: a stage of paper sheets, one behind the other, and a camera that walks through them. Plain WebGL 2, no library.
// Some sheets are cut from photographs and old plates, some are real footage you turn like a flip book by scrolling.
export const TAN = .5; // the lens: half the picture's height at distance 1
const V = `#version 300 es
precision highp float; uniform mat4 vp; uniform vec3 at; uniform vec2 size, pin, turn; uniform vec4 rect; out vec2 uv, q;
void main() { q = vec2(gl_VertexID & 1, gl_VertexID >> 1); uv = rect.xy + vec2(q.x, 1. - q.y) * rect.zw; vec2 p = (q - pin) * size, s = vec2(sin(turn.x), cos(turn.x)); p = vec2(p.x * s.y - p.y * s.x, p.x * s.x + p.y * s.y); gl_Position = vp * vec4(at + vec3(p.x * cos(turn.y), p.y, -p.x * sin(turn.y)), 1); }`;
/* one shader for every kind of sheet, compiled once per kind, so a sheet only ever runs its own part */
const F = (kind) => `#version 300 es
#define kind ${kind}
precision highp float; precision highp int; uniform sampler2D pic; uniform float time, alpha, lines; uniform vec2 size, screen; uniform vec4 rect, a, b, hole; uniform vec3 dark, mid, pale; in vec2 uv, q; out vec4 o;
const vec3 PAPER = vec3(.97, .945, .885);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float rag(vec2 p) { return noise(p * 2.3) * .6 + noise(p * 7.) * .26 + noise(p * 24.) * .14; }
/* very close to a sheet: round the pixels off, then print them sharp again */
vec4 near(vec2 u) { vec2 S = vec2(textureSize(pic, 0)), g = fwidth(u) * S; float m = max(g.x, g.y); vec4 c = texture(pic, u); if (m > .7 || c.a < .004) return c; vec2 t = u * S - .5, i = floor(t), f = t - i, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, k = i + w2 / w, l = (i + .5 + w2 / w) / S, a = (i - .5) / S, b = (i + 2.5) / S;
  vec4 r = texture(pic, l) * w.x * w.y + texture(pic, vec2(a.x, l.y)) * w0.x * w.y + texture(pic, vec2(b.x, l.y)) * w3.x * w.y + texture(pic, vec2(l.x, a.y)) * w.x * w0.y + texture(pic, vec2(l.x, b.y)) * w.x * w3.y; r /= w.x * w.y + w0.x * w.y + w3.x * w.y + w.x * w0.y + w.x * w3.y; float e = clamp((r.a - .5) * .5 / max(m, .08) + .5, 0., 1.); vec3 q = r.a > .02 ? r.rgb / r.a : r.rgb; q = clamp(q + (noise(u * S * 2.3) - .5) * .09 * smoothstep(.7, .2, m), 0., 1.); float ly = dot(q, vec3(.3, .55, .15)), hw = dot(u * S, vec2(.26, .97)) * .42 + noise(u * S * .12) * 1.4, hl = abs(fract(hw) - .5) * 2., hf = fwidth(hw) * 1.5; q = mix(q, ly < .35 ? q * 1.7 + .07 : q * .74, smoothstep(hf, -hf, hl - (.62 - ly * .5)) * .75 * smoothstep(.5, .28, m)); return mix(c, vec4(q * e, e), smoothstep(.7, .5, m)); }
/* a printed picture: strong flat colour, and ruled lines that swell in the dark */
vec3 print(vec3 c, vec2 p) { float L = dot(c, vec3(.3, .55, .15)), n = lines; float J = L * 4. + (hash(floor(p * 640.)) - .5) * .85; J = (floor(J) + smoothstep(.2, .8, fract(J))) / 4.; c *= mix(1., (J + .06) / (L + .06), .55); L = mix(L, J, .55); vec3 w = L < .5 ? mix(dark, mid, L * 2.) : mix(mid, pale, L * 2. - 1.); c = mix(c, w, a.x);
  vec2 h = p + (vec2(noise(p * 2.2), noise(p * 2.2 + 7.)) - .5) * .12; float y = (dot(h, vec2(.34, .94)) + L * .03) * n * .8, f = fwidth(y) * .75, k = abs(fract(y) - .5) * 2.; float ink = smoothstep(-f * 2., f * 2., (.62 - L * .9) - k) * a.y * smoothstep(.9, .35, f); return mix(c, dark, ink) * (.96 + .07 * noise(p * 260.)); }
/* footage that was cut into a plate beforehand (packages/paper/clips.py). Only the ruled shade is added here, so it stays still while the picture moves */
vec3 plate(vec2 u, vec2 p) { vec3 c = texture(pic, u).rgb; float L = dot(c, vec3(.3, .55, .15)), T = L < .5 ? L * 2. : L * 2. - 1.; c = clamp(mix(vec3(L), c, 1. + a.z), 0., 1.) * (1. + a.z * .3); c = mix(c, L < .5 ? mix(dark, mid, T) : mix(mid, pale, T), a.x); if (a.y <= 0.) return c;
  float m = min(lines, 190.), y = (dot(p, vec2(.16, .987)) + (noise(p * 2.4) - .5) * .05 + (L - .5) * .03) * m, fy = fwidth(y) * .8, r = smoothstep(-fy, fy, (.78 - L * 1.3) - abs(fract(y) - .5) * 2.); return mix(c, dark, r * a.y) * (.965 + .06 * hash(floor(gl_FragCoord.xy * .7))); }
void main() {
  if (kind == 0) { vec2 g = fwidth(uv) * vec2(textureSize(pic, 0)); vec4 c = near(uv); float s = c.a > .995 ? 0. : textureLod(pic, uv - b.zw, max(0., log2(max(g.x, g.y))) + 3.2).a * a.w; if (c.a + s < .004) discard; c.rgb = mix(c.rgb, dark * c.a, a.x); o = vec4(c.rgb, c.a + (1. - c.a) * s) * alpha; if (o.a < .004) discard; return; } /* a cut-out and its shadow */
  if (kind == 1 || kind == 2) { /* backdrops: 1 real footage, 2 flat colour with rays */
    vec3 c; if (kind == 1) c = a.z > 0. ? plate(uv, vec2(q.x * size.x / size.y, q.y)) : print(texture(pic, uv).rgb, vec2(q.x * size.x / size.y, q.y)); else { vec2 d = (q - b.xy) * vec2(size.x / size.y, 1.); float r = a.x > 0. ? smoothstep(-.02, .02, sin(atan(d.y, d.x) * a.x + time * .02)) * a.y : 0.; c = mix(dark, mid, r) * (.97 + .05 * noise(q * vec2(size.x / size.y, 1.) * 330.)); }
    float m = 1.; if (hole.z > 0.) { vec2 d = (gl_FragCoord.xy / screen - hole.xy) * vec2(screen.x / screen.y, 1.); vec2 n = normalize(d + 1e-5); /* read round the rim, so the tear is one line and never leaves islands */ float e = length(d) - hole.z * (.74 + .4 * noise(n * 1.7 + hole.w) + .11 * noise(n * 7. + hole.w) + .045 * noise(n * 24.)) + .005 * noise(d * 90.) + .005 * noise(d * 260.), rim = (.005 + .055 * pow(noise(n * 4. + 9.), 2.) + .014 * noise(n * 19.) + .006 * noise(d * 60.) + .009 * noise(d * 240.)) * min(1., hole.z * 2.5); if (e < 0.) discard; c = mix(PAPER * (.84 + .1 * noise(d * 70.) + .07 * noise(d * 210.) + .06 * noise(d * 520.)), c * (1. - .35 * smoothstep(.03, 0., e - rim)), smoothstep(0., .003, e - rim)); m = smoothstep(0., .003, e); }
    if (b.z > 0.) { vec2 d = (q - vec2(.115, .2)) * vec2(size.x / size.y, 1.); float r = length(d), f = fwidth(r), tri = max(-d.x - .035, max(d.x * .5 + abs(d.y) * .866 - .038, 0.) - .0); float disc = smoothstep(.115 + f, .115 - f, r), t = smoothstep(f, -f, max(-d.x - .03, d.x * .55 + abs(d.y) - .036)); c = mix(c, vec3(.98, .77, .2), disc); c = mix(c, vec3(.08, .05, .09), max(t * disc, smoothstep(f, -f, abs(r - .115) - .006))); }
    o = vec4(c * m, m) * alpha; return; }
  if (kind == 3) { /* a logo on a paper flag */ vec2 p = (q - vec2(.5, .5)) * vec2(size.x / size.y, 1.), h = vec2(size.x / size.y * .5, .5) - .06; float cut = abs(p.x) / h.x, d = max(abs(p.x) - h.x, max(p.y - h.y, -p.y - h.y + .13 * (1. - cut))), f = fwidth(d); vec2 g = p + vec2(-.025, .04); float s = max(abs(g.x) - h.x, max(g.y - h.y, -g.y - h.y + .13 * (1. - abs(g.x) / h.x)));
    float body = smoothstep(f, -f, d), sh = smoothstep(.05, -.03, s) * .38; vec2 u = (q - vec2(.5, .54)) / .74 + .5; float ink = (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) ? smoothstep(.1, .78, texture(pic, rect.xy + vec2(u.x, 1. - u.y) * rect.zw, -1.).r) : 0.; vec3 c = mix(mid * (.96 + .06 * noise(q * 60.)), dark, ink); o = vec4(c * body, body + (1. - body) * sh) * alpha; if (o.a < .004) discard; return; }
  if (kind == 9) { /* birds: only the dark of the footage, printed on the painted sky */ vec3 t = texture(pic, uv).rgb; float L = max(t.r, max(t.g, t.b)) * .75, k = smoothstep(a.x, a.x * .6, L) * smoothstep(0., .08, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y))); if (q.x < a.y && q.y > .7) k = 0.; k *= smoothstep(a.z, a.z + .02, q.y); o = vec4(dark * k, k) * alpha; if (o.a < .004) discard; return; }
  if (kind == 4) { /* rain, ruled like an engraver would */ vec2 p = gl_FragCoord.xy / screen.y; float s = 0.; for (int i = 0; i < 2; i++) { float k = float(i), n = 26. + k * 22.; vec2 g = vec2(p.x * n + p.y * n * .22, p.y * (1.7 + k) + time * (2.6 + k * .9)); float r = hash(vec2(floor(g.x), k)); g.y += r * 9.; float on = step(.45, hash(vec2(floor(g.x), floor(g.y)))); s += on * smoothstep(.09, .03, abs(fract(g.x) - .5)) * step(fract(g.y), .55) * (.75 - k * .3); } o = vec4(pale * s, s) * alpha * .6; return; }
  if (kind == 5) { /* a strip of real sea, cut along the top like a wave */ float x = q.x * a.z + a.w, w = .5 + .5 * sin(x * 4.4 + .9 * sin(x * 2.1 + 1.)), top = 1. - .2 * (1. - w * w) - .07 * noise(vec2(x * 2.6, 1.)) - .025 * noise(vec2(x * 11., 5.)), y = q.y * 1.12, e = top - y, r = .012 + .05 * pow(noise(vec2(x * 7., 3.)), 2.) * (.3 + w); if (e < -.09) discard; vec3 c = print(texture(pic, uv).rgb, vec2(q.x * size.x / size.y * .4, q.y * .4)); c = mix(mix(mid, dark, smoothstep(.0, .8, e)), c, .3); /* the footage only tints it: the sea is drawn in line */ if (e < 1.1) { float g = pow(max(e, 0.), .7) * 34. + noise(vec2(x * 3., e * 7.)) * 2.4, fw = fwidth(g), l = abs(fract(g) - .5) * 2.; c = mix(c, dark, smoothstep(.5 + fw, .5 - fw, l) * .55 * smoothstep(1.3, .0, e)); c = mix(c, pale, smoothstep(.16 + fw, .16 - fw, 1. - l) * .5 * smoothstep(.62, .02, e)); } c = mix(c, PAPER, smoothstep(r + .004, r, e)); float m = smoothstep(0., .005, e), sh = smoothstep(-.09, .0, e) * .4; o = vec4(c * m, m + (1. - m) * sh) * alpha; if (o.a < .004) discard; return; }
  if (kind == 6) { /* the hall between the pillars: floor below, painted ceiling above */
    vec2 d = (q - .5) * size, e = b.xy; float up = step(0., d.y), t = (up > .5 ? 1.92 - e.y : .62 + e.y) / max(abs(d.y), 1e-4), X = e.x + d.x * t, Z = t + b.z, far = 1. - exp(-t * .085), ax = abs(X); vec3 c;
    if (up > .5) { float v = Z / 1.3, gz = min(fwidth(Z) / 1.3, .5); c = textureGrad(pic, vec2(clamp(X / 1.64 + .5, .003, .997), fract(v)), vec2(fwidth(X) / 1.64, 0.), vec2(0., gz)).rgb * (.3 + .3 * a.x); c = mix(c, dark, smoothstep(.8, .83, ax)); }
    else { float g = X * 26. + noise(vec2(X * 5., Z * 1.3)) * 1.6, f = fwidth(g), l = abs(fract(g) - .5) * 2., J = abs(fract(Z * .8) - .5) * 2., glow = exp(-abs(ax - .6) * 4.) * a.x; c = mix(mid, pale, clamp(glow * (.85 + .15 * sin(time * 5. + Z * 3.)), 0., 1.)); c = mix(c, dark, smoothstep(f, -f, l - .5 + glow * .4) * .7 * smoothstep(1.4, .5, f)); c = mix(c, dark, smoothstep(.96, .985, J) * .7 * smoothstep(12., 4., t)); c = mix(c, dark, smoothstep(1.1, 2.6, ax) * .55); { float pz = abs(fract((Z * 1.62 - 3.) / 2.1 + .5) - .5) * 2.1, px = abs(ax * 1.62 - a.y); c = mix(c, dark, .9 * smoothstep(1.25, .55, length(vec2(px / .9, pz / .42)))); } /* the shade each pillar stands in */ c = mix(c, pale, smoothstep(.02, .008, abs(ax - .74)) * .5 * smoothstep(9., 2., t)); c = mix(c, dark, smoothstep(.8, .76, ax) * smoothstep(.72, .76, ax) * .8); } /* the walk is edged in stone; the pillars stand outside it */
    o = vec4(mix(c, dark, far), 1) * alpha; return; }
  if (kind == 7) { /* a string between two trees */ float y = 4. * (q.x - .5) * (q.x - .5), d = abs(q.y - y), f = fwidth(q.y - y); float m = smoothstep(f * 1.6, f * .6, d); o = vec4(dark * m, m) * alpha; return; }
  vec2 d = min(q, 1. - q) * abs(size); float e = min(d.x, d.y), f = fwidth(e); float m = smoothstep(f * 1.8, f * .8, e); o = vec4(PAPER * m, m) * alpha; /* 8: the outline of a sheet */
}`;
/* The press. Everything on the stage, whatever it was cut from, goes through it once: one ink for the darks, one key line round every edge, one sheet of rag paper */
const PRESS = `#version 300 es
precision highp float; uniform sampler2D pic, rag; uniform vec2 screen; uniform float fine; out vec4 o;
const vec3 INK = vec3(.095, .06, .10), W = vec3(.3, .55, .15);
void main() { vec2 g = gl_FragCoord.xy, u = g / screen, d = fine * 1.1 / screen, p = g / fine; vec3 c = texture(pic, u).rgb, n = texture(pic, u + vec2(0, d.y)).rgb, s = texture(pic, u - vec2(0, d.y)).rgb, e = texture(pic, u + vec2(d.x, 0)).rgb, w = texture(pic, u - vec2(d.x, 0)).rgb;
  c = clamp(c + (c - (n + s + e + w) * .25) * .55, 0., 1.); float L = dot(c, W), k = length(vec2(dot(n - s, W), dot(e - w, W)));
  c = mix(c, INK * (.7 + L), (1. - smoothstep(.04, .36, L)) * .72); c = mix(c, INK, smoothstep(.2, .55, k) * smoothstep(.95, .5, L) * .5);
  vec2 G = texture(rag, p / 512.).rg; float t = G.r;
  c = mix(c, c * .62 + INK * .12, smoothstep(.06, -.06, t - (.62 - L) * .62 - .12) * .55 * smoothstep(.9, .55, L)); /* tooth: the ink catches on the paper more where the plate is dark */
  c += (1. - c) * smoothstep(.74, .86, t) * (1. - smoothstep(.0, .5, L)) * .16; /* and misses it here and there */
  c *= vec3(1., .982, .945) * (.95 + .1 * G.g); o = vec4(c, 1); }`;
/* the paper's grain, worked out once: r is the tooth, g is the lighter and darker fibre */
const rag = (N = 512) => { const px = new Uint8Array(N * N * 4), layer = (n) => { const g = Float32Array.from({ length: n * n }, Math.random), f = n / N, X = Array.from({ length: N }, (_, i) => { const x = i * f, k = x | 0, t = x - k; return [k, (k + 1) % n, t * t * (3 - 2 * t)]; }); return (x, y) => { const [a, b, u] = X[x], [c, d, v] = X[y], p = g[c * n + a], q = g[d * n + a]; return (p + (g[c * n + b] - p) * u) * (1 - v) + (q + (g[d * n + b] - q) * u) * v; }; }, A = layer(488), B = layer(511), C = layer(280), D = layer(9);
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k += 4) { px[k] = 255 * (A(x, y) * .55 + B(y, x) * .45); px[k + 1] = 255 * (C(x, y) * .68 + D(x, y) * .32); px[k + 3] = 255; } return px; };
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
    const link = (V, F) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]].forEach(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }); gl.linkProgram(p); return p; };
    const fail = (p) => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map((x) => gl.getShaderInfoLog(x)).join('')); return p; };
    const all = Array.from({ length: 10 }, (_, k) => link(V, F(k))), f = this.fold = link('#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0, 1); }', PRESS); // all are sent off first, then asked for, so the browser can work on them side by side
    this.kinds = all.map((p) => { fail(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; }); fail(f);
    this.at = { screen: gl.getUniformLocation(f, 'screen'), fine: gl.getUniformLocation(f, 'fine') }; gl.useProgram(f); gl.uniform1i(gl.getUniformLocation(f, 'rag'), 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, rag()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.activeTexture(gl.TEXTURE0);
    this.bed = gl.createFramebuffer(); this.sheetTex = gl.createTexture();
    gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.blank = this.texture(new ImageData(1, 1), { mips: false });
  }
  size(w, h, scale) { this.w = w; this.h = h; this.scale = scale; this.cv.width = Math.round(w * scale); this.cv.height = Math.round(h * scale); this.gl.viewport(0, 0, this.cv.width, this.cv.height); this.lines = clamp(this.cv.height / 4.4, 100, 260);
    const { gl } = this, T = gl.TEXTURE_2D; gl.bindTexture(T, this.sheetTex); gl.texImage2D(T, 0, gl.RGBA8, this.cv.width, this.cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const k of ['MIN', 'MAG']) gl.texParameteri(T, gl[`TEXTURE_${k}_FILTER`], gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, this.bed); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, this.sheetTex, 0); }
  /** pull the print: what was put on the stage goes through the press and onto the screen */
  press() { const { gl, at, cv } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(this.fold); gl.disable(gl.BLEND); gl.uniform2f(at.screen, cv.width, cv.height); gl.uniform1f(at.fine, Math.max(1, this.scale * (this.light ? .75 : .8))); gl.bindTexture(gl.TEXTURE_2D, this.sheetTex); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); }
  texture(src, { mips = true, old } = {}) { const gl = this.gl, t = old || gl.createTexture(), T = gl.TEXTURE_2D; gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !(src instanceof ImageBitmap)); gl.texImage2D(T, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mips) gl.generateMipmap(T); if (!old) { gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } return t; }
  /** a sheet by name ('delhi', 'clip:birds', or a path). Comes back at once, fills in when loaded */
  sheet(name) {
    if (this.box.has(name)) return this.box.get(name); let s; if (name.startsWith('clip:')) { s = new Clip(this, `assets/clips/${name.slice(5)}${this.w / this.h < .95 ? '-tall' : ''}.bin`); }
    else { s = { ratio: 1 }; s.ready = get(name.includes('/') ? name : `assets/sheets/${name}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b, { premultiplyAlpha: 'premultiply' })).then(async (b) => { s.ratio = b.width / b.height; if (this.light && b.width > 700 && !name.includes('/')) { const c = await createImageBitmap(b, { resizeWidth: Math.round(b.width * (name === 'hyderabad' ? .8 : .6)) /* you walk right up to that one */, resizeQuality: 'high', premultiplyAlpha: 'premultiply' }); b.close(); b = c; } if (!s.dead) s.tex = this.texture(b); b.close(); }); s.show = () => s.tex; s.drop = () => { s.dead = true; if (s.tex) this.gl.deleteTexture(s.tex); }; }
    this.box.set(name, s); return s;
  }
  /** forget every sheet that is not in this list */
  keep(names) { for (const [n, s] of this.box) if (!names.has(n)) { s.drop(); this.box.delete(n); } }
  /** eye: where you stand [x, y, how far in]. low: how much of the screen the paper covers. yaw, tip: look from the side (the opening) */
  look(eye, low = 0, yaw = 0, tip = 0) {
    const see = 1 - low, kx = TAN * this.w / (this.h * see), k = TAN / see, sy = -(k - TAN), n = .02, f = 900, cy = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(tip), st = Math.sin(tip), P = new Float32Array([1 / kx, 0, 0, 0, 0, 1 / k, 0, 0, 0, sy / k, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
    const R = mul(new Float32Array([1, 0, 0, 0, 0, ct, st, 0, 0, -st, ct, 0, 0, 0, 0, 1]), new Float32Array([cy, 0, s, 0, 0, 1, 0, 0, -s, 0, cy, 0, 0, 0, 0, 1])); this.eye = eye; this.vp = mul(P, mul(R, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -eye[0], -eye[1], eye[2], 1])));
  }
  /** where a point lands on the screen, 0..1 from the bottom left */
  spot([x, y, z]) { const M = this.vp, w = M[3] * x + M[7] * y - M[11] * z + M[15]; return [(M[0] * x + M[4] * y - M[8] * z + M[12]) / w * .5 + .5, (M[1] * x + M[5] * y - M[9] * z + M[13]) / w * .5 + .5]; }
  /** only touch this part of the screen: [left, bottom, right, top], 0..1. Nothing = all of it */
  only(b) { const gl = this.gl, W = this.cv.width, H = this.cv.height; if (!b) return gl.disable(gl.SCISSOR_TEST); const [l, d, r, u] = b.map((x) => clamp(x)); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(l * W), Math.floor(d * H), Math.ceil((r - l) * W) + 1, Math.ceil((u - d) * H) + 1); }
  clear(c = [.97, .945, .885]) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.bed); gl.clearColor(...c, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.draws = 0; }
  /** put one sheet on the stage */
  draw(kind, tex, { at, size, pin = [.5, .5], turn = 0, face = 0, rect = [0, 0, 1, 1], a = [0, 0, 0, 0], b = [0, 0, 0, 0], ink = [[0, 0, 0], [1, 1, 1], [1, 1, 1]], hole = [0, 0, 0, 0], alpha = 1, time = 0 }) {
    const { gl, k, cv } = this, { p, u } = this.kinds[kind]; gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform2f(u.screen, cv.width, cv.height); gl.uniform1f(u.lines, this.lines); gl.bindTexture(gl.TEXTURE_2D, tex || this.blank); gl.uniform3f(u.at, at[0] * k, at[1] * k, -at[2] * k); gl.uniform2f(u.size, size[0] * k, size[1] * k); gl.uniform2f(u.pin, pin[0], pin[1]); gl.uniform2f(u.turn, turn, face); gl.uniform4fv(u.rect, rect); gl.uniform4fv(u.a, a); gl.uniform4fv(u.b, b); gl.uniform3fv(u.dark, ink[0]); gl.uniform3fv(u.mid, ink[1]); gl.uniform3fv(u.pale, ink[2]); gl.uniform4fv(u.hole, hole); gl.uniform1f(u.alpha, alpha); gl.uniform1f(u.time, time); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.draws++;
  }
}
