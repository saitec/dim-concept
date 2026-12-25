// Every headline, line by line. The {word} arrives in a southern language and turns back into English.
// New words? Run tools/fonts.py after, so the fonts have the letters.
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
const PX = 220, LEAD = .92, cv = new OffscreenCanvas(8, 8), c = cv.getContext('2d'), FONT = (px) => `800 ${px}px Head`;
const pieces = (line) => line.split(/[{}]/).map((t, i) => [t, i % 2 === 1]).filter(([t]) => t);
/** draws headline n; tongue 0..3 = that language, 4 = English. gap: all on one line, with this much room (in letters) in the middle. Returns [canvas, width over height] */
export function paint(n, tongue, gap = 0, mid = false) {
  const lines = gap ? [HEADLINES[n].join(' '.repeat(Math.round(gap * 4.6)))] : HEADLINES[n]; c.font = FONT(PX); const wide = Math.ceil(Math.max(...lines.map((l) => c.measureText(l.replace(/[{}]/g, '')).width))) + 60, high = Math.ceil(lines.length * PX * LEAD + PX * .42);
  if (cv.width !== wide || cv.height !== high) { cv.width = wide; cv.height = high; } else c.clearRect(0, 0, wide, high); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
  lines.forEach((l, i) => { c.font = FONT(PX); let x = mid ? (wide - c.measureText(l.replace(/[{}]/g, '')).width) / 2 : 6; const y = PX * (.86 + i * LEAD); for (const [t, turns] of pieces(l)) { c.font = FONT(PX); const w = c.measureText(t).width; if (turns && tongue < 4) { const say = SAY[t][tongue], k = Math.min(1, (wide - x - 8) / c.measureText(say).width, w * 1.25 / c.measureText(say).width); c.font = FONT(PX * k); c.fillText(say, x, y); } else c.fillText(t, x, y); x += w; } });
  return [cv, wide / high];
}
export const ready = () => Promise.all(['a', 'த', 'త', 'ಕ', 'മ'].map((t) => document.fonts.load(`800 40px Head`, t)));
