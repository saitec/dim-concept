// One word in each headline arrives in a southern language, says its piece, and turns back into English. Everything else stays English.
// Written the way people talk. Each visit to a section takes the next language, so all four get their turn.
export const LANGS = ['ta', 'te', 'kn', 'ml'];
export const SAY = { // [Tamil, Telugu, Kannada, Malayalam]; the English lives in index.html
  south: ['தெற்கே.', 'దక్షిణానికి.', 'ದಕ್ಷಿಣಕ್ಕೆ.', 'തെക്കോട്ട്.'],
  half: ['பாதி.', 'సగం.', 'ಅರ್ಧ.', 'പാതി.'],
  hello: ['"வணக்கம்"', '"నమస్కారం"', '"ನಮಸ್ಕಾರ"', '"നമസ്കാരം"'],
  what: ['என்ன', 'ఏం', 'ಏನು', 'എന്ത്'],
  tongue: ['மொழி', 'భాష', 'ಭಾಷೆ', 'ഭാഷ'],
  came: ['வந்தாச்சு.', 'వచ్చేశాయి.', 'ಬಂದವು.', 'വന്നു.'],
  wins: ['விருதுகள்.', 'అవార్డులు.', 'ಪ್ರಶಸ್ತಿಗಳು.', 'അവാർഡുകൾ.'],
  up: ['மேலே.', 'పైకి.', 'ಮೇಲಕ್ಕೆ.', 'മുകളിലേക്ക്.'],
};
const all = [];
class Word {
  constructor(el, i) {
    this.el = el; this.en = el.textContent; this.list = SAY[el.dataset.say]; this.home = el.closest('section'); this.next = i % 4; this.k = -1; this.every = el.dataset.say === 'hello'; // the hello section says all four
    const real = document.createElement('span'); real.className = 'sr'; real.textContent = this.en; /* screen readers get steady English */
    const w = this.w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true'); w.textContent = this.en; el.replaceChildren(real, w);
  }
  show(k) { if (k === this.k) return; this.k = k; const w = this.w; w.textContent = k < 0 ? this.en : this.list[k]; if (k < 0) w.removeAttribute('lang'); else w.lang = LANGS[k]; w.style.fontSize = this.fit?.[k] || ''; w.classList.remove('turn'); void w.offsetWidth; w.classList.add('turn'); }
}
export const start = () => { document.querySelectorAll('[data-say]').forEach((el, i) => all.push(new Word(el, i))); };
/** the English word keeps its place; a longer foreign one shrinks to the space left on the line, so nothing on the page ever moves */
export function room() {
  for (const a of all) { a.el.style.width = ''; a.fit = null; const was = a.k; a.show(-1); const line = a.el.closest('.b'), W = a.el.getBoundingClientRect().width, last = line.lastElementChild === a.el, space = last ? a.el.closest('.slab').getBoundingClientRect().right - a.el.getBoundingClientRect().left - 34 : W; a.fit = a.list.map((_, k) => { a.show(k); const w = a.w.getBoundingClientRect().width; return w > space ? `calc(var(--z)*${(space / w).toFixed(3)})` : ''; }); a.el.style.width = `${Math.ceil(W)}px`; a.k = -2; a.show(was); }
}
/** you have arrived at a section: its word waits in another language, then turns to English. The others get ready for their turn */
let timers = []; export function arrive(section, steady) {
  timers.forEach(clearTimeout); timers = []; for (const a of all) { if (steady) { a.show(-1); continue; } if (a.home !== section) { timers.push(setTimeout(() => a.show(a.next), 400)); continue; }
    a.show(a.next); let t = 1500; if (a.every) for (let i = 1; i < 4; i++, t += 850) timers.push(setTimeout(() => a.show((a.next + i) % 4), t)); timers.push(setTimeout(() => { a.show(-1); a.next = (a.next + 1) % 4; }, t)); }
}
