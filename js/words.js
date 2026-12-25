// Every headline, line by line. {word} is the one that arrives in a southern language and turns back into English.
// tools/gild.py bakes all of this into assets/words.webp, so run it again after changing anything here.
export const LANGS = ['ta', 'te', 'kn', 'ml'];
export const HEADLINES = [
  ['Go down {south.}', 'Send your', 'numbers north.'],
  ['Your map has', 'a bottom {half.}'],
  ['{"Hello"}', "won't do."],
  ['{What} are we', 'building?'],
  ['Films that speak', 'the {language.}'],
  ['The top brands', '{came along.}'],
  ['150+ {awards.}', 'We ran out of roof.'],
  ["That's as far", 'south as it goes.', 'Now, {up.}'],
];
/** lines that shout: headline, line, how many times bigger */
export const LOUD = (n, i) => n === 6 && i === 0 ? 1.62 : 1;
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
/** a line as [text, does it change?] pieces */
export const cut = (line) => line.split(/[{}]/).map((t, i) => [t.trim(), i % 2 === 1]).filter(([t]) => t);
