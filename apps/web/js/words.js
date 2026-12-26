// Every headline, line by line. The {word} arrives in a southern language and turns back into English.
// New words? Run packages/paper/fonts.py after, so the fonts have the letters.
export const HEADLINES = [
  ['Go down', '{south.}'],
  ['Your map has a', 'bottom {half.}'],
  ['{"Hello"}', "won't do."],
  ['Films that speak', 'the {language.}'],
  ['{What} are we', 'building?'],
  ['The top brands', '{came along.}'],
  ['150+ {awards.}', 'One lamp each.'],
  ["That's as far south", 'as it goes. Now, {up.}'],
];
// Tamil, Telugu, Kannada, Malayalam, the way people say it
export const SAY = {
  'south.': ['தெற்கே.', 'దక్షిణానికి.', 'ದಕ್ಷಿಣಕ್ಕೆ.', 'തെക്കോട്ട്.'],
  'half.': ['பாதி.', 'సగం.', 'ಅರ್ಧ.', 'പാതി.'],
  '"Hello"': ['"வணக்கம்"', '"నమస్కారం"', '"ನಮಸ್ಕಾರ"', '"നമസ്കാരം"'],
  'What': ['என்ன', 'ఏం', 'ಏನು', 'എന്ത്'],
  'language.': ['மொழி.', 'భాష.', 'ಭಾಷೆ.', 'ഭാഷ.'],
  'came along.': ['வந்தாச்சு.', 'వచ్చేశాయి.', 'ಬಂದವು.', 'വന്നു.'],
  'awards.': ['விருதுகள்.', 'అవార్డులు.', 'ಪ್ರಶಸ್ತಿಗಳು.', 'അവാർഡുകൾ.'],
  'up.': ['மேலே.', 'పైకి.', 'ಮೇಲಕ್ಕೆ.', 'മുകളിലേക്ക്.'],
};
const PX = 220, LEAD = .96, EDGE = 9, cv = new OffscreenCanvas(8, 8), c = cv.getContext('2d'), FONT = (px) => `800 ${px}px Head`, bare = (l) => l.replace(/[{}]/g, '');
const pieces = (line) => line.split(/[{}]/).map((t, i) => [t, i % 2 === 1]).filter(([t]) => t);
/** the press was a little dry: fine hatching at the foot of the letters and specks where the ink did not take */
function worn(w, h) { let k = 7; const r = () => (k = (k * 16807) % 2147483647) / 2147483647; c.save(); c.globalCompositeOperation = 'source-atop'; c.strokeStyle = 'rgba(20,8,30,.2)'; c.lineWidth = 2.4; c.beginPath(); for (let l = 0; l < h / (PX * LEAD); l++) for (let y = PX * (l * LEAD + .62); y < PX * (l * LEAD + 1.02); y += 8) { c.moveTo(0, y); for (let x = 0; x <= w; x += 60) c.lineTo(x, y + Math.sin(x * .013 + l) * 5); } c.stroke(); c.fillStyle = 'rgba(255,248,230,.5)'; for (let i = 0; i < w * h / 1500; i++) { const s = 1 + r() * r() * 4; c.fillRect(r() * w, r() * h, s, s * (.6 + r())); } c.restore(); }
/** cuts headline n out of paper: coloured letters with a paper rim. tongue 0..3 = that language, 4 = English. gap: all on one line, with this much room (in letters) in the middle. Returns [canvas, width over height] */
export function paint(n, tongue, { gap = 0, mid = false, ink = '#ef5138', rim = '#f7f1e2' }) {
  const lines = gap ? [HEADLINES[n].join(' '.repeat(Math.round(gap * 4.6)))] : HEADLINES[n]; c.font = FONT(PX); const size = lines.map((l) => c.measureText(bare(l)).width), wide = Math.ceil(Math.max(...size)) + 90, high = Math.ceil(lines.length * PX * LEAD + PX * .5);
  cv.width = wide; cv.height = high; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineWidth = EDGE * 2; c.strokeStyle = rim; c.fillStyle = ink;
  const run = (draw) => lines.forEach((l, i) => { let x = mid ? (wide - size[i]) / 2 : 40; const y = PX * (.95 + i * LEAD); for (const [t, turns] of pieces(l)) { c.font = FONT(PX); const w = c.measureText(t).width; if (turns && tongue < 4) { const say = SAY[t][tongue], r = c.measureText(say).width; c.font = FONT(PX * Math.min(1, (wide - x - 40) / r, w * 1.25 / r)); draw(say, x, y); } else draw(t, x, y); x += w; } });
  run((t, x, y) => c.strokeText(t, x, y)); run((t, x, y) => c.fillText(t, x, y)); worn(wide, high); return [cv, wide / high];
}
export const ready = () => Promise.all(['a', 'த', 'త', 'ಕ', 'മ'].map((t) => document.fonts.load(`800 40px Head`, t)));
