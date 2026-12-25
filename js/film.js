// The film: real photographs you walk through. Each place is one photo, unfolded into 3D by its own depth map, with a gate in it.
// Scroll walks you to the gate; behind it is the next place. Plain WebGL 2, no library.
const W = 384, H = 256;
const PLACE_V = `#version 300 es
precision highp float; precision highp int;
uniform highp sampler2D dep; uniform mat4 vp; uniform vec4 lens; uniform int layer; out vec2 uv; out float water, depth;
void main() {
  ivec2 g = ivec2(gl_VertexID % ${W}, gl_VertexID / ${W}); vec3 q = texelFetch(dep, g + ivec2(0, layer * ${H}), 0).rgb; uv = vec2(g) / vec2(${W - 1}, ${H - 1}); water = layer == 0 ? q.b : 0.;
  float z = 1. / mix(1. / lens.w, 1. / lens.z, (q.r * 65280. + q.g * 255.) / 65535.); depth = z; gl_Position = vp * vec4((uv * 2. - 1.) * vec2(1, -1) * lens.xy * z, -z, 1);
}`;
/* pic: the photo, its alpha is the wall. back: what is behind things, its alpha is what stands in front */
const PLACE_F = `#version 300 es
precision highp float; precision highp int; uniform sampler2D pic, back; uniform float open, fade, time, sky, grip; uniform int layer; uniform vec4 lens; uniform vec3 grade, past; uniform vec4 door; /* past: how much of what lies past the gate is gone, how far you have walked, how fast */ in vec2 uv; in float water, depth; out vec4 o;
void main() {
  vec2 p = uv; if (water > .01) { float k = (uv.y - sky) * 3.; p += water * vec2(sin(uv.y * 210. / (.25 + k) + time * 1.7 + sin(uv.x * 31.) * 2.), .35 * cos(uv.x * 90. + time * 1.3)) * .0011 * (.3 + k); }
  float rush = past.z * smoothstep(.05, .5, distance(uv, door.xy)), a = 1.; vec3 c = texture(pic, p, rush).rgb;
  if (layer == 0) { vec2 q = abs(uv - door.xy) / max(door.zw, .001);
    if (depth > lens.w * .8) c = texture(pic, p).rgb; /* the sky is too far away to rush past */
    c = mix(c, texture(back, p, rush).rgb, smoothstep(.01, .12, max(texture(pic, uv, 4.).a, texture(back, uv, 3.).a)) * mix(1., open, 1. - smoothstep(1.4, 1.8, max(q.x, q.y))) /* gate still shut: no seam */);
    a = 1. - open * (1. - smoothstep(2.6, 3.1, max(q.x, q.y))); a *= 1. - past.x;
  } else if (layer == 1) { a = smoothstep(.3, .85, texture(pic, uv).a); c = mix(c, texture(back, p, rush).rgb, smoothstep(.02, .3, texture(back, uv, 3.).a)); }
  else a = smoothstep(.3, .8, texture(back, uv).a) * smoothstep(grip * .3, grip, (depth - past.y) / depth) /* right by your shoulder: let go of it */;
  a *= fade; if (a < .01) discard; o = vec4(c * grade * a, a);
}`;
const CARD_V = `#version 300 es
precision highp float; uniform mat4 vp; uniform vec3 at; uniform vec2 size; uniform vec4 rect; out vec2 uv, q;
void main() { q = vec2(gl_VertexID & 1, gl_VertexID >> 1); uv = rect.xy + vec2(q.x, 1. - q.y) * rect.zw; gl_Position = vp * vec4(at + vec3((q - vec2(.5, 0)) * size, 0), 1); }`;
const CARD_F = `#version 300 es
precision highp float; uniform sampler2D pic; uniform vec4 ink; uniform int kind; uniform float time; in vec2 uv, q; out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  if (kind == 0) { vec4 c = texture(pic, uv); float a = c.a * ink.a; o = vec4(ink.rgb * a, a); } /* words: alpha is the letter */
  else if (kind == 1) { float a = smoothstep(.42, .58, texture(pic, uv).r) * ink.a; o = vec4(ink.rgb * a, a); } /* logos: white on black */
  else if (kind == 2) { vec2 u = uv + vec2(sin(q.y * 34. + time * 2.1) * .006, 0); float a = smoothstep(.3, .7, texture(pic, u).r) * ink.a * q.y * (.75 + .25 * sin(q.y * 60. - time * 3.)); o = vec4(ink.rgb * a, a); } /* logos in the water */
  else if (kind == 3) { vec3 c = texture(pic, uv).rgb; o = vec4(c * ink.rgb * ink.a, ink.a); } /* a film still */
  else if (kind == 4) { vec2 p = (q - vec2(.5, .3)) * vec2(2., 1.); float f = .5 + .5 * sin(time * 9. + ink.r * 40.) * sin(time * 5.3 + ink.r * 17.), y = p.y + .06, w = .085 * (1. - smoothstep(-.02, .34 + f * .05, y)) * smoothstep(-.06, .06, y); float x = p.x + sin(time * 6. + ink.r * 30.) * y * .12, core = smoothstep(w, w * .25, abs(x)) * step(.001, w), glow = exp(-dot(p, p) * 9.) * (.42 + .08 * f); vec3 c = mix(vec3(1., .42, .08), vec3(1., .93, .7), core) * core * 1.5 + vec3(1., .47, .13) * glow; o = vec4(c * ink.a, core * ink.a); } /* a lamp */
  else { vec2 g = vec2(q.x * ink.r, (1. - q.y) * ink.g), c = floor(g) + .5; float n = 1. - c.y / ink.g, r = clamp((ink.b * 2.1 - (1. - n) - hash(c) * .22) * 1.35, 0., 1.) * .78, d = length(g - c); float a = smoothstep(r - .07, r + .02, d) * step(r, .77); o = vec4(vec3(ink.a) * a, a); } /* the opening: paper full of dots, growing from the top down */
}`;
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const bitmap = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u} ${r.status}`); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

export class Film {
  draws = 0;
  /** light: a phone. Coarser mesh and no extra edge smoothing; the edges are soft in the photos already */
  constructor(cv, light) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: !light, alpha: false, powerPreference: 'high-performance' }); this.cv = cv; this.step = light ? 2 : 1; if (!gl) throw new Error('no WebGL 2');
    const program = (v, f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } gl.useProgram(p); if (u.dep) { gl.uniform1i(u.dep, 1); gl.uniform1i(u.back, 2); } return { p, u }; };
    this.P = program(PLACE_V, PLACE_F); this.C = program(CARD_V, CARD_F); this.none = gl.createVertexArray(); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  size(w, h, scale) { this.w = w; this.h = h; this.scale = scale; this.cv.width = Math.round(w * scale); this.cv.height = Math.round(h * scale); this.gl.viewport(0, 0, this.cv.width, this.cv.height); }
  texture(src, { exact = false, mips = true, old } = {}) { const gl = this.gl, t = old || gl.createTexture(), T = gl.TEXTURE_2D; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(T, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mips && !exact) gl.generateMipmap(T); if (!old) { gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, exact ? gl.NEAREST : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, exact ? gl.NEAREST : mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } return t; }
  async card(url) { const b = await bitmap(url), t = this.texture(b); b.close(); return t; }

  /** a photograph becomes a place: three skins, back to front */
  async place(o) {
    const [a, b, d] = await Promise.all(['', '-b', '-d'].map((s) => bitmap(`assets/places/${o.id}${s}.webp`))), gl = this.gl, n = W * H, c = new OffscreenCanvas(W, H * 3).getContext('2d', { willReadFrequently: true }); c.drawImage(d, 0, 0);
    const px = c.getImageData(0, 0, W, H * 3).data, z = o.z = new Float32Array(n * 3), has = (l, k) => px[(l * n + k) * 4 + 2] > 0; for (let i = 0; i < z.length; i++) z[i] = 1 / lerp(1 / o.far, 1 / o.near, (px[i * 4] * 256 + px[i * 4 + 1]) / 65535);
    o.top = new Uint8Array(n).map((_, k) => has(2, k) ? 2 : has(1, k) ? 1 : 0); o.aspect = a.width / a.height; o.lens = [Math.tan(o.fov / 2) * o.aspect, Math.tan(o.fov / 2)]; o.tex = [this.texture(a), this.texture(b), this.texture(d, { exact: true })];
    o.skins = [0, 1, 2].map((l) => { const s = this.step, I = new Uint32Array((W - 1) * (H - 1) * 6), off = l * n; let m = 0; for (let y = 0; y < H - 1; y += s) for (let x = 0; x < W - 1; x += s) { const k = y * W + x, r = Math.min(s, W - 1 - x), d = Math.min(s, H - 1 - y) * W, q = [k, k + r, k + d, k + d + r]; if (l && !q.some((j) => has(l, j)) && !(s > 1 && (has(l, k + 1) || has(l, k + W) || has(l, k + W + 1)))) continue; if (l === 2) { const v = q.map((j) => z[off + j]); if (Math.max(...v) > (o.tear || 1.5) * Math.min(...v)) continue; } I.set([q[0], q[2], q[1], q[1], q[2], q[3]], m); m += 6; } const v = gl.createVertexArray(), e = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I.subarray(0, m), gl.STATIC_DRAW); gl.bindVertexArray(null); return { v, e, n: m }; });
    for (const x of [a, b, d]) x.close(); if (o.gate) o.door = z[n + Math.round(o.gate[1] * (H - 1)) * W + Math.round(o.gate[0] * (W - 1))]; o.ready = true; return o;
  }
  drop(o) { if (!o.ready) return; const gl = this.gl; o.tex.forEach((t) => gl.deleteTexture(t)); o.skins.forEach((s) => { gl.deleteVertexArray(s.v); gl.deleteBuffer(s.e); }); o.ready = false; o.z = o.top = null; }
  /** the 3D point under a spot of the photo (0..1 across, 0..1 down): [x, y, how far ahead] */
  at(o, x, y) { const k = clamp(Math.round(y * (H - 1)), 0, H - 1) * W + clamp(Math.round(x * (W - 1)), 0, W - 1), z = o.z[o.top[k] * W * H + k]; return [(x * 2 - 1) * o.lens[0] * z, (1 - y * 2) * o.lens[1] * z, z]; }

  /** eye: where you stand. aim: which spot of the photo sits in the middle of the screen [x,y]. zoom: 1 = the photo just covers the screen */
  look(o, eye, aim, zoom) {
    const see = 1 - (o.low || 0), asp = this.w / this.h / see, k0 = Math.min(o.lens[1], o.lens[0] / asp) / zoom, kx = k0 * asp, k = k0 / see, n = .02, f = 9000, room = [Math.max(0, o.lens[0] - kx), Math.max(0, o.lens[1] - k0)], sx = clamp((aim[0] * 2 - 1) * o.lens[0], -room[0], room[0]), sy = clamp((1 - aim[1] * 2) * o.lens[1], -room[1], room[1]) - (k - k0); /* the part of the screen above the paper gets the picture */
    const P = new Float32Array([1 / kx, 0, 0, 0, 0, 1 / k, 0, 0, sx / kx, sy / k, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]); o.k = [kx, k, sx, sy]; o.eye = eye;
    return o.vp = mul(P, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -eye[0], -eye[1], eye[2], 1]));
  }
  /** only touch this part of the screen: [left, bottom, right, top], 0..1. Nothing = all of it */
  only(b) { const gl = this.gl, W = this.cv.width, H = this.cv.height; if (!b) return gl.disable(gl.SCISSOR_TEST); const [l, d, r, u] = b.map((x) => clamp(x)); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(l * W), Math.floor(d * H), Math.ceil((r - l) * W) + 1, Math.ceil((u - d) * H) + 1); }
  /** the part of the screen a place's open gate covers, with its soft edge */
  gate(o) { const [x, y, w, h] = o.gate, m = 3.2, z = o.door, p = (u, v) => { const X = (u * 2 - 1) * o.lens[0] * z, Y = (1 - v * 2) * o.lens[1] * z, M = o.vp, k = M[3] * X + M[7] * Y - M[11] * z + M[15]; return k < .02 ? null : [(M[0] * X + M[4] * Y - M[8] * z + M[12]) / k * .5 + .5, (M[1] * X + M[5] * Y - M[9] * z + M[13]) / k * .5 + .5]; }, a = p(x - w * m, y + h * m), b = p(x + w * m, y - h * m); return a && b ? [a[0], a[1], b[0], b[1]] : [0, 0, 1, 1]; }
  clear(z = false) { const gl = this.gl; gl.clearColor(1, 1, 1, 1); gl.clear(z ? gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (!z) this.draws = 0; }
  /** back to front: 0 what is behind, 1 the wall, 2 what stands in front */
  draw(o, layers, { open = 0, fade = 1, time = 0, gone = 0, rush = 0 }) {
    const { gl, P: { p, u } } = this; gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, o.vp); gl.uniform4f(u.lens, o.lens[0], o.lens[1], o.near, o.far); gl.uniform1f(u.open, open); gl.uniform1f(u.fade, fade); gl.uniform1f(u.time, time); gl.uniform1f(u.sky, o.water || 0); gl.uniform1f(u.grip, o.grip || .3); gl.uniform3fv(u.grade, o.grade || [1, 1, 1]); gl.uniform3f(u.past, gone, o.eye[2], rush); gl.uniform4f(u.door, ...(o.gate || [.5, .5, 0, 0]));
    [o.tex[0], o.tex[2], o.tex[1]].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    for (const i of layers) if (o.skins[i].n) { gl.uniform1i(u.layer, i); gl.bindVertexArray(o.skins[i].v); gl.drawElements(gl.TRIANGLES, o.skins[i].n, gl.UNSIGNED_INT, 0); this.draws++; }
  }
  /** something standing in the place: words, a logo, a still, a lamp. at = middle of its foot, y negative size = upside down */
  stand(o, tex, kind, at, size, rect, ink, time = 0) { const { gl, C: { p, u } } = this; gl.useProgram(p); gl.bindVertexArray(this.none); gl.uniformMatrix4fv(u.vp, false, o.vp); gl.uniform3f(u.at, at[0], at[1], -at[2]); gl.uniform2fv(u.size, size); gl.uniform4fv(u.rect, rect); gl.uniform4fv(u.ink, ink); gl.uniform1i(u.kind, kind); gl.uniform1f(u.time, time); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.draws++; }
  /** the opening: white paper, and the picture coming through it in dots, top to bottom */
  paper(k) { const gl = this.gl, flat = { vp: new Float32Array([2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, -1, 0, 1]) }, n = this.w > this.h ? 46 : 22; gl.disable(gl.DEPTH_TEST); this.stand(flat, null, 5, [0, 0, 0], [1, 1], [0, 0, 1, 1], [n, n * this.h / this.w, k, 1]); gl.enable(gl.DEPTH_TEST); }
}
