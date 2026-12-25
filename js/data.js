// Everything below is from digitallyinspiredmedia.com (21 Dec 2026).
export const SERVICES = [
  ['Strategy', 'Research, positioning, go-to-market, media'],
  ['Digital marketing', 'Social, search, influencers, activations'],
  ['Branding & design', 'Identity, illustration, print, UI/UX'],
  ['Film', 'TV commercials, digital, vertical, animation'],
  ['Development', 'Websites, apps, landing pages'],
];

// Hello, four ways: word, typeface, board, paint
export const HELLOS = [
  ['வணக்கம்', 'Tamil', '#d92b26', '#ffc71c'],
  ['నమస్కారం', 'Telugu', '#ffc71c', '#7a1240'],
  ['ನಮಸ್ಕಾರ', 'Kannada', '#1f4fc4', '#ffffff'],
  ['നമസ്കാരം', 'Malayalam', '#14806f', '#fff1c9'],
];

// Case-study films on the DigitallyInspiredTV YouTube channel. Each still (assets/films) is a real
// frame from the film itself (YouTube's own mid-film frame), not the thumbnail with its text.
export const FILMS = [
  ['R8yieSvgFd0', 'Made in the language of the land'],
  ['9PUQH18fsxU', 'Zee5’il Thee Paravattum'],
  ['PQTs3LdppwM', 'Sustainability. Experienced.'],
  ['f_X4qsn7tiE', 'The ad they thought was cinema'],
  ['FhgpA4Q8T5Y', 'When a dog became the star'],
  ['dsYgQevMDbE', 'From event to experience'],
  ['GUrgo-fzIaM', 'It’s in our nature'],
  ['F1RHKBBp8Xc', 'Performance that converts'],
];

// The titles named on the awards wall; the other shows appear there as logos only
export const WINS = [
  ['Digital Agency of the Year', 'Maddys', 2026],
  ['Media Agency of the Year', 'Maddys', 2026],
  ['Grand Prix', 'Maddys', 2026],
  ['Agency of the Year, South', 'Shark Awards', 2026],
  ['Agency CEO of the Year, South', 'Shark Awards', 2026],
  ['Campaign of the Year, South', 'Shark Awards', 2026],
  ['Digital Agency of the Year', 'Maddys', 2024],
];
export const SHOWS = ['IMA South', 'Foxglove', 'ABBY', 'Pepper', 'Big Bang', 'LOA'];
// The awards counter on digitallyinspiredmedia.com counts up to this number
export const AWARDS_TOTAL = 150;

// ShopOS, the group Digitally Inspired belongs to (lines from the ShopOS voice guide, 21 Dec 2026)
export const SHOPOS = {
  line: 'ShopOS acquires creative studios and accelerates them with context and the best of AI.',
  studios: ['Herd Unherd', 'Content Factory', 'Crafeed', '4Lunches', 'KTLG', 'Sloosh'],
  url: 'https://shopos.ai',
};

export const CLIENTS = [
  'Netflix', 'Spotify', 'Pepsi', 'Tinder', 'Flipkart', 'PhonePe', 'Rapido', 'JioHotstar', 'ZEE5', 'Star Sports',
  'Horlicks', 'Saint-Gobain', 'OM System', 'Nua', 'Woodward’s', 'Shopsy', 'Sun TV', 'Zee Tamil', 'Colors', 'Gemini TV',
  'HDFC Life', 'PVR Cinemas', 'SPI Cinemas', 'Radisson Blu', 'Phoenix Marketcity', 'Netmeds', 'CashKaro', 'CavinKare',
  'Chettinad', 'Chola', 'GRT Jewellers', 'TAFE', 'Naturals', 'Green Trends', 'Limelite', 'Vurve', 'Medall', 'Billroth Hospitals',
  'Kaleesuwari', 'Parry’s', 'Gold Winner', 'Nyle Naturals', 'Hot Breads', 'Torino', 'Fedora', 'Indica', 'Endemol India',
  'The Indian Express', 'Dinamani', 'Asan Memorial', 'Veranda K-12', 'Shree Niketan', 'Knockout', 'Ad Club Madras',
];

export const FOUNDED = new Date('2012-05-08T00:00:00+05:30');

// Where each stop stands. Real latitudes, so the number only ever goes down.
export const PLACES = [['Delhi', 28.61], ['Mumbai', 19.08], ['Hyderabad', 17.39], ['Chennai', 13.08], ['Bengaluru', 12.97], ['Kochi', 9.93], ['Madurai', 9.92], ['Kanyakumari', 8.08]];
/* names cut from the brand's real logo (assets/clients.webp, one cell per client, same order as CLIENTS). Everyone else is lettered until we get their file */
export const LOGOS = Object.fromEntries(['Netflix', 'Spotify', 'Pepsi', 'Tinder', 'Flipkart', 'PhonePe', 'ZEE5', 'Star Sports', 'Saint-Gobain', 'OM System', 'Zee Tamil', 'The Indian Express', 'Colors', 'Radisson Blu', 'Netmeds', 'TAFE'].map((n) => [n, CLIENTS.indexOf(n)]));
