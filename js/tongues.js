// The headlines. Every letter is a picture of beaten gold, baked once (tools/gild.py), so it costs nothing to draw and nothing to wait for.
// One word in each arrives in a southern language, says its piece and turns back into English. Each visit takes the next language.
import { HEADLINES, LOUD, SAY, LANGS, cut } from './words.js';
import { SIZE, AT } from './atlas.js';

const GAP = .24, BASE = .80, all = [], em = (v) => `${+v.toFixed(4)}em`;
/** one baked word, standing on the line, k times the size of the headline */
function letters(key, k = 1) {
  const [adv, x, y, w, h, ox, oy] = AT[key], e = document.createElement('i'); e.style.cssText = `font-size:${em(k)};left:${em(ox)};top:${em(BASE / k + oy)};width:${em(w)};height:${em(h)};background-size:${em(SIZE[0])} ${em(SIZE[1])};background-position:${em(-x)} ${em(-y)}`; return [e, adv * k];
}
class Word {
  constructor(el, text, home, room, n) { Object.assign(this, { el, home, next: n % 4, k: -1, hello: text === '"Hello"' }); this.en = letters(text)[0]; const W = AT[text][0]; /* a longer word shrinks to the space it has, so nothing on the line ever moves */ this.list = LANGS.map((l) => letters(`${text}|${l}`, Math.min(1, (room || W) / AT[`${text}|${l}`][0]))[0]); el.append(this.en, ...this.list); this.show(-1); }
  show(k) { if (k === this.was) return; this.was = k; [this.en, ...this.list].forEach((e, i) => { e.hidden = i !== k + 1; }); }
}
/** swap every headline for gold. The words stay in the page for anyone who listens to it or searches it */
export function start(secs) {
  secs.forEach((sec, n) => {
    const h = sec.querySelector('h1,h2'), lines = HEADLINES[n].map(cut), wide = Math.max(...lines.map((l, i) => LOUD(n, i) * l.reduce((x, [t]) => x + AT[t][0] + GAP, -GAP))), real = document.createElement('span'); real.className = 'sr'; real.textContent = h.textContent; h.style.setProperty('--w', wide.toFixed(3)); h.replaceChildren(real);
    lines.forEach((line, at) => { const row = document.createElement('span'); row.className = 'line'; row.setAttribute('aria-hidden', 'true'); const loud = LOUD(n, at); row.style.fontSize = em(loud); let x = 0; line.forEach(([t, turns], i) => { const e = document.createElement('span'), W = AT[t][0]; e.style.left = em(x); e.style.width = em(W); if (turns) { e.className = 'turns'; all.push(new Word(e, t, sec, i === line.length - 1 ? Math.max(wide / loud - x, W) : W, n)); } else e.append(letters(t)[0]); row.append(e); x += W + GAP; }); h.append(row); });
  });
}
let timers = [];
export function arrive(sec, steady) {
  timers.forEach(clearTimeout); timers = []; const later = (f, t) => timers.push(setTimeout(f, t));
  for (const a of all) { if (steady) { a.show(-1); continue; } if (a.home !== sec) { later(() => a.show(a.next), 400); continue; } a.show(a.next); let t = 1500; if (a.hello) for (let i = 1; i < 4; i++, t += 850) later(() => a.show((a.next + i) % 4), t); later(() => { a.show(-1); a.next = (a.next + 1) % 4; }, t); }
}
