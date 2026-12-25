// The page's words, cut into black granite. The HTML stays where it is (links, focus, screen readers, every language);
// this file reads where each letter sits, draws the same letters as a cutting plan, and stands a slab of stone exactly behind them.
import * as THREE from 'three';
import { block } from './kit.js';
import { matter, pieces, KIND } from './matter.js';

const PAD = 30, NEAR = 8; // css pixels of bare stone round the words; how far from the eye the slab stands
/** the cutting plan: red = cut, green = gold leaf in the cut, blue = a raised brass plate */
function plan(say, box, k, small) {
  const cv = document.createElement('canvas'); cv.width = Math.round(box.w * k); cv.height = Math.round(box.h * k); const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height); x.scale(k, k); x.translate(-box.x, -box.y); x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  x.strokeStyle = '#ff0'; x.lineWidth = 1.6; x.strokeRect(box.x + 15, box.y + 15, box.w - 30, box.h - 30); for (const a of [0, 1]) for (const b of [0, 1]) { const X = box.x + (a ? box.w - 15 : 15), Y = box.y + (b ? box.h - 15 : 15); x.fillStyle = '#000'; x.fillRect(X - 6, Y - 6, 12, 12); x.fillStyle = '#ff0'; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(X + Math.cos(i * 1.571) * 3.6, Y + Math.sin(i * 1.571) * 3.6, 3.1, 1.7, i * 1.571, 0, 7); x.fill(); } }
  if (small) for (const b of say.querySelectorAll('.btn')) { const r = b.getBoundingClientRect(); x.fillStyle = '#00f'; x.beginPath(); x.roundRect(r.x, r.y, r.width, r.height, 5); x.fill(); }
  const walk = document.createTreeWalker(say, NodeFilter.SHOW_TEXT), R = document.createRange(); let n; while ((n = walk.nextNode())) {
    const el = n.parentElement, head = !!el.closest('h1,h2'); if (!n.data.trim() || el.closest('.sr') || el.closest('details:not([open])>:not(summary)') || !(head || small)) continue; const st = getComputedStyle(el), btn = el.closest('.btn'); x.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; if ('letterSpacing' in x) x.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing;
    x.fillStyle = x.strokeStyle = btn ? '#f0f' : head || el.closest('.gilt,b') ? '#ff0' : '#f00'; const sw = parseFloat(st.webkitTextStrokeWidth) || 0; x.lineWidth = sw; const m = x.measureText('x'), lines = [];
    for (const w of n.data.matchAll(/\S+/g)) { R.setStart(n, w.index); R.setEnd(n, w.index + w[0].length); for (const r of R.getClientRects()) { const L = lines.at(-1); if (L && Math.abs(L.y - r.y) < 3) { if (!L.t.endsWith(w[0])) L.t += ' ' + w[0]; } else lines.push({ y: r.y, x: r.x, h: r.height, t: w[0] }); break; } }
    const up = m.fontBoundingBoxAscent, all = up + m.fontBoundingBoxDescent; for (const L of lines) { const y = L.y + (L.h - all) / 2 + up; x.fillText(L.t, L.x, y); if (sw) x.strokeText(L.t, L.x, y); }
  }
  if (small) for (const im of say.querySelectorAll('img')) if (im.naturalWidth) { const r = im.getBoundingClientRect(), o = Object.assign(document.createElement('canvas'), { width: r.width * k, height: r.height * k }), q = o.getContext('2d'); q.drawImage(im, 0, 0, o.width, o.height); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ff0'; q.fillRect(0, 0, o.width, o.height); x.drawImage(o, r.x, r.y, r.width, r.height); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
}

/** the language a section is wearing right now, read off its own words, so the stone can never disagree with the page */
const worn = (a) => a.say.querySelector('[data-say] .w')?.lang || '';

export class Slabs {
  constructor(film, scene, says) { this.film = film; this.scene = scene; this.all = says.map((say) => ({ say, cuts: new Map(), me: null })); this.k = new THREE.Vector2(); }
  /** throw every slab away: the window changed, so the letters moved */
  clear() { for (const a of this.all) this.drop(a); }
  drop(a) { if (!a.me) return; this.scene.remove(a.me); a.me.geometry.dispose(); a.me.material.dispose(); for (const t of a.cuts.values()) t.dispose(); a.cuts.clear(); a.me = null; }
  box(a) { const S = a.say.getBoundingClientRect(); let l = 1e9, t = 1e9, r = -1e9, b = -1e9; for (const e of a.say.querySelectorAll('h1 .b,h2 .b,.say>.b')) { const q = e.getBoundingClientRect(); if (!q.width) continue; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); } const p = innerWidth / innerHeight < .9 ? 20 : PAD; if (p < PAD) { l = p + 6; r = innerWidth - p - 6; } return { x: l - p, y: t - p, w: r - l + p * 2, h: b - t + p * 2, top: S.top }; }
  cut(a, k) { let t = a.cuts.get(k); if (!t) { const now = this.box(a); t = plan(a.say, { ...a.b, y: a.b.y - a.b.top + now.top }, this.res(a.b), !this.soft); a.cuts.set(k, t); } return t; }
  res(b) { return Math.min(2, Math.max(1.5, this.film.scale * 1.5), 2048 / Math.max(b.w, b.h)); }
  make(a, i) { a.b = this.box(a); const u = this.unit(), w = a.b.w * u, h = a.b.h * u, d = .14, tex = this.cut(a, a.k = worn(a)), M = matter({ carve: { tex, box: new THREE.Vector2(w, h), rim: 11 * u, deep: 7 * this.res(a.b), swap: true }, grain: 5, light: .36 });
    a.me = pieces(block(w, h, d, .022), [{ x: 0, y: 0, z: -d / 2, kind: KIND.polished, c: 0xffffff }], M, false); a.me.matrixAutoUpdate = false; a.me.receiveShadow = false; a.t = 1; a.seed = i; this.scene.add(a.me); }
  /** how big one css pixel is at the slab */
  unit() { return 2 * NEAR * Math.tan(this.film.cam.fov * Math.PI / 360) / innerHeight; }
  frame(dt, shown, ptr, hide) {
    const f = this.film, u = this.unit(), soft = f.scale < .95; if (soft !== this.soft) { this.soft = soft; document.body.classList.toggle('soft', soft); this.clear(); }
    this.all.forEach((a, i) => {
      const top = a.say.getBoundingClientRect().top, near = !hide && Math.abs(top) < innerHeight * 1.05; if (!near) { if (a.me) a.me.visible = false; if (Math.abs(i - shown) > 1) this.drop(a); return; } if (!a.me) this.make(a, i); const me = a.me, c = me.material.cut; me.visible = true;
      const want = worn(a); if (want !== a.k) { const t = this.cut(a, want); c.tWas.value = c.tCut.value; c.tCut.value = t; a.k = want; a.t = 0; } a.t = Math.min(1, a.t + dt / .42); if (i === shown) f.keep = a.t < 1 ? .35 : Math.min(.9, f.keep + dt * 2); /* let go of the old letters */ c.uCut.value = a.t; { /* the lamp in the visitor's hand */ const y0 = a.b.y - a.b.top + top, g = c.uGl.value; g.set((( ptr.sx + 1) / 2 * innerWidth - a.b.x) / a.b.w, 1 - ((1 - ptr.sy) / 2 * innerHeight - y0) / a.b.h, i === shown && ptr.seen ? 1 : 0, a.b.w / a.b.h); }
      // from css pixels to the space in front of the eye, allowing for the shifted lens
      const X = (a.b.x + a.b.w / 2) / innerWidth * 2 - 1 - f.shift[0], Y = 1 - (a.b.y - a.b.top + top + a.b.h) / innerHeight * 2 - f.shift[1], hh = innerHeight / 2 * u, hw = innerWidth / 2 * u, off = top / innerHeight;
      const L = (this.L ||= new THREE.Matrix4()).makeRotationFromEuler((this.E ||= new THREE.Euler()).set(-off * .5 + ptr.sy * -.022, ptr.sx * .035, off * .05)); const mid = a.b.h * u / 2; (this.T ||= new THREE.Matrix4()).makeTranslation(0, -mid, 0); L.multiply(this.T); L.elements[12] += X * hw; L.elements[13] += Y * hh + mid; L.elements[14] += -NEAR;
      const was = (a.was ||= new THREE.Matrix4()); me.matrix.multiplyMatrices(f.cam.matrixWorld, L); me.matrixWorldNeedsUpdate = true; me.material.uM0.value.copy(a.live ? was : me.matrix); was.copy(me.matrix); a.live = true;
    });
  }
}
