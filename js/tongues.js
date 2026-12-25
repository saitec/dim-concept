// Words that keep switching between Tamil, Telugu, Hindi, Malayalam, Kannada and English. Real words only, same meaning in each.
export const LANGS = ['ta', 'te', 'hi', 'ml', 'kn'];
export const SAY = {
  south: ['தெற்கே போங்க.', 'దక్షిణానికి వెళ్ళండి.', 'दक्षिण चलिए।', 'തെക്കോട്ട് പോകൂ.', 'ದಕ್ಷಿಣಕ್ಕೆ ಹೋಗಿ.'],
  hello: ['வணக்கம்', 'నమస్కారం', 'नमस्ते', 'നമസ്കാരം', 'ನಮಸ್ಕಾರ'],
  brands: ['54 பிராண்டுகள்', '54 బ్రాండ్లు', '54 ब्रांड', '54 ബ്രാൻഡുകൾ', '54 ಬ್ರ್ಯಾಂಡ್‌ಗಳು'],
  wins: ['ஏழு வெற்றிகள்.', 'ఏడు విజయాలు.', 'सात जीत।', 'ഏഴ് വിജയങ്ങൾ.', 'ಏಳು ಗೆಲುವುಗಳು.'],
  up: ['இப்போ, மேலே.', 'ఇప్పుడు, పైకి.', 'अब, ऊपर।', 'ഇനി, മുകളിലേക്ക്.', 'ಈಗ, ಮೇಲಕ್ಕೆ.'],
  name: ['டிஜிட்டலி இன்ஸ்பயர்டு', 'డిజిటల్లీ ఇన్‌స్పైర్డ్', 'डिजिटली इंस्पायर्ड', 'ഡിജിറ്റലി ഇൻസ്പയേർഡ്', 'ಡಿಜಿಟಲಿ ಇನ್‌ಸ್ಪೈರ್ಡ್'],
};
/* each stop, written the way that city writes it */
export const CITY = [['hi', 'दिल्ली'], ['hi', 'मुंबई'], ['te', 'హైదరాబాద్'], ['ta', 'சென்னை'], ['kn', 'ಬೆಂಗಳೂರು'], ['ml', 'കൊച്ചി'], ['ta', 'மதுரை'], ['ta', 'கன்னியாகுமரி']];

const all = [];
class Word {
  constructor(el) {
    this.el = el; this.en = el.textContent; this.list = SAY[el.dataset.say]; const real = document.createElement('span'); real.className = 'sr'; real.textContent = this.en; /* screen readers get plain English */
    this.w = document.createElement('span'); this.w.className = 'w'; this.w.setAttribute('aria-hidden', 'true'); this.w.textContent = this.en; this.w.lang = 'en'; el.replaceChildren(real, this.w); this.k = -1;
  }
  show(k, flip) {
    if (k === this.k) return; this.k = k; const { el, w } = this, from = el.offsetWidth; const put = () => { w.textContent = k < 0 ? this.en : this.list[k]; w.lang = k < 0 ? 'en' : LANGS[k]; w.style.fontSize = ''; el.style.width = ''; const room = innerWidth - el.getBoundingClientRect().left - 14; if (el.offsetWidth > room) w.style.fontSize = `${.8 * room / el.offsetWidth}em`; return el.offsetWidth; };
    if (!flip || !from) { put(); return; }
    w.animate([{ transform: 'none' }, { transform: 'rotateX(90deg)' }], { duration: 90, easing: 'ease-in' }).onfinish = () => { const to = put(); el.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration: 190, easing: 'cubic-bezier(.3,1.4,.5,1)' }); w.animate([{ transform: 'rotateX(-90deg)' }, { transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.3,1.6,.5,1)' }); };
  }
}
/* English holds longest, then a quick run through the five */
export const beat = (t) => { const c = t % 8.6; return c < 3.2 ? -1 : Math.min(4, Math.floor((c - 3.2) / 1.08)); };
export const start = () => { for (const el of document.querySelectorAll('[data-say]')) all.push(new Word(el)); };
export const speak = (k, section, flip = true) => { for (const a of all) { const home = a.el.closest('section'); if (!home || home === section) a.show(k, flip); else if (a.k >= 0) a.show(-1, false); } };
