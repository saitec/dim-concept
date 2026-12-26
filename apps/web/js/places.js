// The journey, north to south. Each place is a list of paper sheets, back to front. Where every sheet comes from is in THIRD-PARTY.md.
// z: how far away. x, y: where on the screen (-1..1). h: height, w: the most width it may take (both: 1 = the whole screen). pin: the point of the sheet that sits there. tall: other numbers for phones.
// gate: the real opening in the monument you walk through, as a point on its sheet (0..1 from the bottom left). clip: real footage, turned by scrolling. ink: [dark, middle, light] it is printed in.
import { flags, cinema, corridor } from './stage.js';
const FOOT = [.5, 0], rush = (side, from, to) => ({ q }) => side * (1.6 * Math.pow(Math.max(0, (q - from) / (to - from)), 2) + Math.max(0, from - q) * 3); /* flies past the window: in from the side, then out again */
const train = ({ q }) => 2.3 * Math.pow(Math.max(0, 1 - q / .5), 1.6) - Math.max(0, q - .5) * .12; /* the engine rolls onto the bridge */
export const PLACES = [
  { id: 'delhi', name: 'Delhi', lat: 28.61, hello: 'hi', stay: .5, air: [.16, .5, .54], seed: 1, sheets: [
    { n: 'sky_delhi', back: true, z: 60, ink: [[.05, .3, .34], [.13, .56, .6], [.8, .9, .8]] }, { clip: 'birds', over: .3, z: 50, ink: [.03, .16, .2] },
    { n: 'puff1', z: 34, x: -.66, y: .5, h: .34, w: .6, haze: .12, tall: { x: -.6, y: .5, w: .9 } }, { n: 'hills', z: 15, x: -.7, y: -1.12, h: .6, w: .8, pin: FOOT, haze: .16, tall: { h: .36, w: 1.1 } }, { n: 'hills', z: 14, x: .8, y: -1.2, h: .54, w: .8, pin: FOOT, flip: true, tall: { h: .32, w: 1.1 } },
    { words: true, gap: 8.5, z: 11.4, x: -.015, y: .12, h: .5, w: .94, ink: '#ef5138', tall: { gap: 0, z: 9, y: .62, w: .84, h: .5, mid: true } },
    { n: 'delhi', z: 12, gate: [.5, .27], y: -1.06, h: .93, w: .62, pin: FOOT, tall: { h: .78, w: .86 } },
    { n: 'auto', z: 9, x: .7, y: -1, h: .3, w: .5, pin: FOOT, drive: ({ q, w }) => -1.1 * q - w * 1.2, tall: { h: .2, w: .5, x: .7 } },
    { n: 'jungle', z: 7.4, x: -1.04, y: -1.12, h: 0.92, w: .5, pin: [1, 0], flip: true, sway: .004, tall: { h: 0.42, w: .5 } }, { n: 'jungle', z: 7, x: 1.04, y: -1.12, h: 0.56, w: .5, pin: [1, 0], sway: .004, tall: { h: 0.36, w: .5 } },
    { n: 'p_holigarna', z: 6.6, x: -.98, y: -.62, h: .62, w: .5, sway: .012, flip: true, pin: [.55, .5], tall: { h: .36, w: .7, y: -.78 } }, { n: 'p_hibiscus', z: 5.6, x: 1.14, y: -.5, h: .56, w: .5, sway: .014, tall: { h: .34, w: .75, y: -.86 } },
    { n: 'p_butea', z: 4, x: -1.02, y: .86, h: .74, w: .5, turn: .3, sway: .016, tall: { h: .36, w: .7, x: -1.1, y: .98 } }, { n: 'b_leaf', z: 4.6, x: .82, y: .56, h: .34, w: .4, sway: .02, tall: { h: .24, w: .5, x: .84, y: .06 } } ] },
  { id: 'mumbai', name: 'Mumbai', lat: 18.92, stay: .7, air: [.4, .48, .56], seed: 4, also: ['clip:sea'], sheets: [
    { n: 'sky_mumbai', back: true, z: 60, ink: [[.16, .22, .32], [.33, .43, .55], [.84, .86, .82]] },
    { words: true, z: 18, x: 0, y: .66, h: .36, w: .8, gap: .25, ink: '#ffc629', rim: '#141c30', tall: { gap: 0, z: 9, y: .74, h: .5, w: .88 } },
    { n: 'mumbai', z: 12, gate: [.5, .2], y: -.98, h: .74, w: .7, pin: FOOT, tall: { h: .8, w: 1.32, y: -.86 } },
    { wave: .5, z: 9, y: -1.2, h: .52, ink: [[.02, .13, .2], [.08, .42, .5], [.82, .92, .86]] }, { wave: -.42, z: 7, y: -1.32, h: .5, cut: .3, ink: [[.02, .12, .22], [.05, .34, .46], [.8, .92, .88]] }, { wave: .6, z: 5.2, y: -1.42, h: .5, cut: .15, ink: [[.02, .08, .18], [.04, .25, .38], [.72, .88, .88]] },
    { n: 'b_kingfisher', z: 4.4, x: .7, y: -.3, h: .62, w: .42, sway: .01, pin: [.4, .5], flip: true, tall: { h: .4, w: .7, x: .7, y: -.62 } }, { n: 'p_long', z: 3.8, x: -1.04, y: .36, h: .74, w: .5, turn: .5, sway: .018, tall: { h: .3, w: .7, x: -1.1, y: .98 } }, { rain: [.86, .92, .95], z: 3 } ] },
  { id: 'train', ride: true, stay: 2.2, seed: 7, sheets: [
    { n: 'sky_hyderabad', back: true, z: 60, duo: .85, ink: [[.95, .66, .36], [.99, .8, .5], [1, .96, .82]] },
    { n: 'hills', z: 30, x: -.5, y: -.62, h: .74, w: 1.9, pin: FOOT, haze: .34, air: [.8, .82, .6], tall: { h: .34, w: 2.4, y: -.2 } }, { n: 'hills', z: 26, x: .46, y: -.74, h: .62, w: 1.9, pin: FOOT, flip: true, haze: .14, air: [.8, .82, .6], tall: { h: .28, w: 2.4, y: -.2 } },
    { n: 'puff1', z: 17, x: .62, y: .62, h: .4, w: .7, drive: train, tall: { h: .22, w: 1.1, x: 1.1, y: .42 } }, { n: 'puff1', z: 16.5, x: .98, y: .82, h: .52, w: .9, flip: true, drive: train, tall: { h: .28, w: 1.4, x: 1.9, y: .56 } },
    { n: 'loco', z: 16, x: .24, y: -.16, h: .52, w: 1.3, pin: [.5, .012], drive: train, tall: { h: .27, w: 3, x: .5, y: -.06 } },
    { n: 'viaduct', z: 15, x: 0, y: -.14, h: 1.05, w: 1.35, pin: [.5, .822], tall: { h: .84, w: 5, y: -.05, pin: [.56, .822] } },
    { n: 'jungle', z: 8, x: -1.04, y: -1.12, h: 1.1, w: .5, pin: [1, 0], flip: true, sway: .004, drive: rush(-1, 0, .7), tall: { h: 0.6, w: .5 } }, { n: 'jungle', z: 7.6, x: 1.04, y: -1.12, h: 1.0, w: .5, pin: [1, 0], sway: .004, drive: rush(1, 0, .6), tall: { h: 0.5, w: .5 } },
    { n: 'p_kino', z: 7, x: -.8, y: .5, h: .7, w: .5, sway: .02, turn: .4, drive: rush(-1, 0, .5) }, { n: 'p_copal', z: 6.4, x: .8, y: -.75, h: .8, w: .6, sway: .02, drive: rush(1, 0, .45) }, { n: 'p_holigarna', z: 6, x: -.8, y: -.7, h: .8, w: .6, sway: .02, drive: rush(-1, .3, .8) }, { n: 'p_nutmeg', z: 5.6, x: .8, y: .7, h: .8, w: .6, sway: .02, drive: rush(1, .42, .9) }, { n: 'b_blue', z: 5, x: -.95, y: .3, h: .6, w: .45, sway: .02, drive: rush(-1, .62, 1.3), tall: { h: .34 } }, { n: 'p_butea', z: 4.4, x: .8, y: -.7, h: .9, w: .7, sway: .02, drive: rush(1, .7, 1.4) } ] },
  { id: 'hyderabad', name: 'Hyderabad', lat: 17.36, hello: 'te', stay: 1.1, air: [.95, .7, .6], seed: 2, sheets: [
    { n: 'sky_hyderabad', back: true, z: 60, ink: [[.93, .5, .44], [.95, .5, .42], [1, .87, .62]] },
    { words: true, z: 18, x: 0, y: .5, h: .5, w: .94, gap: 7.6, ink: '#0b5560', tall: { gap: 0, z: 9.4, y: .77, h: .36, w: .8, mid: true } },
    { n: 'hyderabad', z: 12, gate: [.5, .1], y: -1.1, h: .96, w: .6, pin: FOOT, tall: { h: .84, w: .9 } },
    { n: 'auto', z: 8, x: -1.5, y: -1, h: .34, w: .55, pin: FOOT, drive: ({ q, w }) => 2.9 * q + w * 2, tall: { h: .24, w: .6 } },
    { n: 'jungle', z: 6.6, x: -1.04, y: -1.12, h: 0.7, w: .5, pin: [1, 0], flip: true, sway: .004, tall: { h: 0.34, w: .5 } }, { n: 'jungle', z: 6.2, x: 1.04, y: -1.12, h: 0.56, w: .5, pin: [1, 0], sway: .004, tall: { h: 0.4, w: .5 } },
    { n: 'p_pods', z: 5.4, x: 1.0, y: -.7, h: .74, w: .55, sway: .012, tall: { h: .4, w: .8, y: -.9 } }, { n: 'b_parakeet', z: 4.6, x: 1.02, y: -.02, h: .8, w: .4, sway: .02, tall: { h: .36, x: .86, y: .1 } }, { n: 'p_nutmeg', z: 3.8, x: -1.1, y: .06, h: .6, w: .5, turn: .3, sway: .014, tall: { h: .32, w: .7, x: -1.1, y: 1 } } ] },
  { id: 'hampi', name: 'Hampi', lat: 15.32, stay: 2.2, air: [.35, .66, .56], seed: 5, sheets: [
    { n: 'sky_hampi', back: true, z: 60, ink: [[.93, .7, .32], [.99, .84, .42], [1, 1, 1]] },
    { n: 'mountain', z: 24, x: -.55, y: -1.1, h: .86, w: 1, pin: FOOT, haze: .1, tall: { h: .5, w: 1.6 } }, { n: 'hills', z: 22, x: .6, y: -1.2, h: .62, w: 1.4, pin: FOOT, flip: true, haze: .1, tall: { h: .36, w: 1.8 } },
    { n: 'p_talipot', z: 18, x: -.74, y: -1.05, h: 1.0, w: .5, pin: FOOT, tall: { h: .6 } }, { n: 'p_talipot', z: 15, x: .86, y: -1.05, h: .86, w: .5, pin: FOOT, flip: true, tall: { h: .5 } },
    { n: 'hampi', z: 12, gate: [.5, .2], x: -.12, y: -1.05, h: .84, w: .7, pin: FOOT, tall: { h: .7, w: 1.05, y: -1 } },
    { n: 'jungle', z: 9.6, x: -1.1, y: -1.62, h: .52, w: .8, pin: [1, 0], flip: true, tall: { h: .34, y: -1.5, w: 1.2 } }, { n: 'jungle', z: 9.4, x: 1.1, y: -1.66, h: .5, w: .8, pin: [1, 0], tall: { h: .34, y: -1.5, w: 1.2 } },
    { words: true, z: 8, x: .5, y: .65, h: .27, w: .46, ink: '#a3142f', tall: { x: 0, y: .78, h: .36, w: .9 } },
    { fn: cinema, z: 8.4, x: .62, y: -.5, w: .29, tall: { x: .06, y: -.57, w: .72 } },
    { n: 'b_owl', z: 9, x: -.88, y: .12, h: .34, w: .4, sway: .008, tall: { h: 0 } }, { n: 'p_holigarna', z: 4.2, x: -1.05, y: .9, h: .7, w: .5, turn: 2.7, sway: .014, tall: { h: .24 } } ] },
  { id: 'thanjavur', name: 'Thanjavur', lat: 10.78, stay: 1.3, air: [.93, .45, .3], seed: 8, sheets: [
    { n: 'sky_thanjavur', back: true, z: 60, duo: .8, ink: [[.5, .13, .2], [.86, .36, .24], [1, .8, .46]] }, { clip: 'flock', over: .34, twig: .3, z: 50, ink: [.16, .05, .2] },
    { n: 'hills', z: 24, x: -.6, y: -1.1, h: .5, w: .9, pin: FOOT, haze: .25, tall: { h: .34, w: 1.2 } }, { n: 'hills', z: 22, x: .7, y: -1.15, h: .46, w: .9, pin: FOOT, flip: true, haze: .15, tall: { h: .3, w: 1.2 } },
    { words: true, z: 20, x: .02, y: .5, h: .4, w: .78, gap: 5.2, ink: '#fff1d2', rim: '#2b0c38', tall: { gap: 0, z: 4.6, y: .77, h: .3, w: .76 } },
    { n: 'thanjavur', z: 12, y: -1.05, h: 1, w: .7, pin: FOOT, tall: { h: .74, w: .96 } },
    { n: 'p_fan', z: 8, x: -.86, y: -1.08, h: .74, w: .6, pin: FOOT, flip: true, sway: .008, tall: { h: .36 } }, { n: 'p_fan', z: 7, x: 1.02, y: -1.12, h: .66, w: .6, pin: FOOT, sway: .008, tall: { h: .32 } },
    { n: 'doorL', z: 5.4, x: -1, y: 0, h: 1.24, w: .4, pin: [.62, .5], shade: .6, tall: { h: 1.3, w: 2, x: -1.06, pin: [.74, .5] } }, { n: 'doorR', z: 5, x: 1, y: 0, h: 1.24, w: .4, pin: [.38, .5], shade: .6, tall: { h: 1.3, w: 2, x: 1.06, pin: [.26, .5] } },
    { n: 'b_flycatcher', z: 4, x: .84, y: -.35, h: .8, w: .4, sway: .014, tall: { h: .34, y: .1 } } ] },
  { id: 'kerala', name: 'Alappuzha', lat: 9.5, stay: 3.6, step: 0, air: [.2, .55, .45], seed: 3, also: ['assets/clients.webp'], sheets: [
    { n: 'sky_kerala', back: true, z: 60, ink: [[.02, .24, .22], [.2, .62, .5], [.97, .94, .72]] },
    { wave: .3, z: 26, y: -.42, h: .4, ink: [[0, .2, .2], [.1, .46, .4], [.9, .95, .72]] }, { wave: -.36, z: 20, y: -.7, h: .44, cut: .3, ink: [[0, .17, .19], [.06, .4, .38], [.86, .93, .72]] },
    { n: 'p_talipot', z: 22, x: -.86, y: -1.1, h: 1.02, w: .5, pin: FOOT }, { n: 'p_talipot', z: 18, x: .9, y: -1.2, h: 1.1, w: .5, pin: FOOT, flip: true },
    { wave: .42, z: 13, y: -1.02, h: .56, cut: .15, ink: [[0, .13, .17], [.03, .32, .34], [.8, .92, .74]] }, { wave: -.5, z: 9, y: -1.36, h: .62, cut: .3, ink: [[0, .1, .14], [.02, .24, .28], [.74, .9, .74]] },
    { fn: flags, z: 5.6, papers: [[.97, .945, .885], [1, .8, .28], [.97, .945, .885], [.98, .6, .5], [.97, .945, .885], [.62, .86, .78]] },
    { n: 'boat', z: 4.6, x: -.1, y: -1.46, h: .47, w: 1.1, pin: FOOT, tall: { h: .5, w: 1.7, x: 0, y: -1.36 } },
    { n: 'p_butea', z: 3.4, x: 1.2, y: -1.12, h: .56, w: .4, sway: .014, flip: true, tall: { h: 0 } },
    { words: true, z: 3.2, x: .06, y: .68, h: .2, w: .7, gap: .3, ink: '#ffc93c', rim: '#062f2b', tall: { gap: 0, x: 0, y: .8, h: .3, w: .9 } } ] },
  { id: 'rameswaram', name: 'Rameswaram', lat: 9.29, stay: 3, step: 5, dusk: .6, air: [.07, .03, .16], seed: 6, also: ['ceiling', 'pillar', 'diya'], sheets: [
    { back: true, z: 90, ink: [[.07, .03, .16], [.1, .05, .2], [1, 1, 1]] }, { fn: corridor, z: 30 },
    { words: true, hold: true, z: 7, x: .0, y: .64, h: .3, w: .5, ink: '#ffc629', rim: '#1b0d33', tall: { x: 0, y: .76, h: .4, w: .9 } } ] },
  { id: 'bridge', ride: true, stay: 2, seed: 9, also: ['clip:sea'], sheets: [
    { n: 'sky_hampi', back: true, z: 60, duo: .9, ink: [[.36, .62, .66], [.66, .84, .78], [1, .95, .8]] }, { clip: 'birds', over: .3, z: 50, ink: [.05, .16, .26] },
    { n: 'puff1', z: 40, x: .5, y: .62, h: .3, w: .6, haze: .5, air: [1, .95, .84], drive: ({ q }) => .1 - q * .2 }, { n: 'puff1', z: 38, x: -.6, y: .76, h: .36, w: .7, flip: true, haze: .4, air: [1, .95, .84], drive: ({ q }) => .1 - q * .3 },
    ...[[.3, 30, -.42, .66], [-.36, 25, -1.1, 1.14], [.42, 20, -1.3, .88]].map(([wave, z, y, h], k) => ({ wave, z, y, h, cut: k * .12, ink: [[[.05, .3, .42], [.2, .62, .66], [.95, .97, .86]], [[.03, .22, .36], [.12, .5, .58], [.9, .95, .86]], [[.02, .16, .3], [.07, .4, .52], [.86, .94, .86]]][k] })),
    { n: 'pamban', z: 14, x: 0, y: -.98, h: 1.3, w: 1.3, pin: FOOT, drive: ({ q }) => .3 - q * .6, tall: { h: .62, w: 5, y: -.8, drive: ({ q }) => 1.5 - q * 3 } },
    { wave: .5, z: 9.4, y: -1.3, h: .62, tall: { h: .5 }, ink: [[.02, .1, .24], [.05, .32, .46], [.86, .94, .86]] }, { wave: -.45, z: 6.8, y: -1.4, h: .5, tall: { h: .42 }, cut: .3, ink: [[.02, .08, .2], [.04, .24, .38], [.8, .92, .86]] },
    { n: 'p_talipot', z: 8, x: -.72, y: -1.15, h: 1.02, w: .8, pin: FOOT, sway: .006, drive: rush(-1, .15, 1.1), tall: { h: .5, x: -1 } }, { n: 'jungle', z: 7, x: 1.04, y: -1.12, h: .62, w: .5, pin: [1, 0], sway: .004, drive: rush(1, .2, 1.2), tall: { h: .4 } },
    { n: 'p_fan', z: 6.4, x: -.98, y: -1.2, h: .6, w: .6, pin: FOOT, flip: true, sway: .008, drive: rush(-1, .2, 1.1), tall: { h: .34 } }, { n: 'b_kingfisher', z: 5, x: .66, y: -.42, h: .56, w: .5, sway: .012, drive: rush(1, .45, 1.3), tall: { h: .3 } } ] },
  { id: 'kanyakumari', name: 'Kanyakumari', lat: 8.08, hello: 'ta', stay: 1, dusk: .1, air: [.95, .45, .2], seed: 0, also: ['clip:sea'], sheets: [
    { n: 'sky_kanya', back: true, z: 60, ink: [[.36, .05, .2], [.96, .42, .14], [1, .88, .46]] },
    { words: true, z: 17, x: -.24, y: .5, h: .34, w: .6, ink: '#fff4d9', rim: '#4a0f3a', tall: { x: 0, y: .74, h: .4, w: .92 } },
    { n: 'statue', z: 13, x: .64, y: -.78, h: .78, w: .6, pin: FOOT, tall: { x: .34, h: .47, w: .8, y: -.56 } },
    { wave: .4, z: 10, y: -1, h: .66, ink: [[.2, .03, .2], [.7, .2, .22], [1, .82, .5]] }, { wave: -.5, z: 7.6, y: -1.2, h: .6, cut: .3, ink: [[.14, .02, .2], [.42, .1, .28], [1, .7, .5]] }, { wave: .55, z: 5.6, y: -1.42, h: .58, cut: .15, ink: [[.08, .02, .16], [.22, .06, .26], [.98, .6, .5]] },
    { n: 'p_hibiscus', z: 4.2, x: 1.02, y: -.86, h: .7, w: .5, turn: .1, sway: .014, tall: { h: .34, w: .7, x: .95, y: -.42 } }, { n: 'p_copal', z: 4, x: -1.06, y: .74, h: .74, w: .5, turn: 2.6, sway: .014, tall: { h: 0 } }, { n: 'b_flycatcher', z: 3.8, x: -.8, y: .1, h: .56, w: .4, sway: .012, tall: { h: .3, w: .6, x: -.72, y: .06 } } ] },
];
