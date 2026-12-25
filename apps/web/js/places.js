// The journey, north to south. Each place is a list of paper sheets, back to front. Where every sheet comes from is in THIRD-PARTY.md.
// z: how far away. x, y: where on the screen (-1..1). h: height, w: the most width it may take (both: 1 = the whole screen). pin: the point of the sheet that sits there. tall: other numbers for phones.
// gate: the real opening in the monument you walk through, as a point on its sheet (0..1 from the bottom left). clip: real footage, turned by scrolling. ink: [dark, middle, light] it is printed in.
import { flags, cinema, corridor } from './stage.js';
const FOOT = [.5, 0], rush = (side, from, to) => ({ q }) => side * (1.6 * Math.pow(Math.max(0, (q - from) / (to - from)), 2) + Math.max(0, from - q) * 3); /* flies past the window: in from the side, then out again */
export const PLACES = [
  { id: 'delhi', name: 'Delhi', lat: 28.61, hello: 'hi', stay: .5, air: [.16, .5, .54], seed: 1, sheets: [
    { clip: 'birds', back: true, z: 60, duo: .9, ink: [[.03, .2, .25], [.13, .56, .6], [.8, .9, .8]] },
    { n: 'cloud1', z: 40, x: -.62, y: .34, h: .2, w: .6, tall: { x: -.5, y: .62, w: .8 } }, { n: 'cloud3', z: 34, x: .72, y: .06, h: .2, w: .5, tall: { x: .6, y: .2, w: .8 } }, { n: 'cloud2', z: 28, x: .4, y: .74, h: .13, w: .4, tall: { h: 0 } },
    { words: true, gap: 7.8, z: 20, x: -.015, y: .12, h: .5, w: .94, ink: '#ef5138', tall: { gap: 0, z: 9, y: .62, w: .84, h: .5, mid: true } },
    { n: 'delhi', z: 12, gate: [.5, .27], y: -1.06, h: .93, w: .62, pin: FOOT, tall: { h: .78, w: .86 } },
    { n: 'auto', z: 9, x: 1.05, y: -1, h: .28, w: .5, pin: FOOT, drive: ({ q, w }) => -1.1 * q - w * 1.2, tall: { h: .2, w: .5, x: .7 } },
    { n: 'p_holigarna', z: 6.6, x: -.98, y: -.62, h: .62, w: .5, sway: .012, flip: true, pin: [.55, .5], tall: { h: .36, w: .7, y: -.78 } }, { n: 'p_hibiscus', z: 5.6, x: 1.02, y: -.66, h: .62, w: .5, sway: .014, tall: { h: .34, w: .75, y: -.86 } },
    { n: 'p_butea', z: 4, x: -1.02, y: .86, h: .74, w: .5, turn: .3, sway: .016, tall: { h: .36, w: .7, x: -1.1, y: .98 } }, { n: 'b_leaf', z: 4.6, x: 1, y: .84, h: .5, w: .4, sway: .02, tall: { h: .24, w: .5, x: .84, y: .06 } } ] },
  { id: 'mumbai', name: 'Mumbai', lat: 18.92, stay: .7, air: [.4, .48, .56], seed: 4, also: ['clip:sea'], sheets: [
    { clip: 'skyline', back: true, z: 60, duo: .9, ink: [[.07, .1, .19], [.33, .43, .55], [.84, .86, .82]] },
    { n: 'cloud3', z: 42, x: -.5, y: .8, h: .3, w: .9, haze: .45 }, { n: 'cloud1', z: 34, x: .62, y: .72, h: .36, w: .8, haze: .3 },
    { words: true, z: 18, x: 0, y: .66, h: .36, w: .8, gap: 1, ink: '#ffc629', rim: '#141c30', tall: { gap: 0, z: 9, y: .74, h: .5, w: .88 } },
    { n: 'mumbai', z: 12, gate: [.5, .2], y: -.98, h: .74, w: .7, pin: FOOT, tall: { h: .8, w: 1.02 } },
    { wave: .5, z: 9, y: -1.2, h: .52, ink: [[.02, .13, .2], [.08, .42, .5], [.82, .92, .86]] }, { wave: -.42, z: 7, y: -1.32, h: .5, cut: .3, ink: [[.02, .12, .22], [.05, .34, .46], [.8, .92, .88]] }, { wave: .6, z: 5.2, y: -1.42, h: .5, cut: .15, ink: [[.02, .08, .18], [.04, .25, .38], [.72, .88, .88]] },
    { n: 'b_kingfisher', z: 4.4, x: .92, y: -.4, h: .66, w: .42, sway: .01, pin: [.4, .5], flip: true, tall: { h: .36, w: .6, x: .9, y: -.7 } }, { n: 'p_long', z: 3.8, x: -1, y: .84, h: .6, w: .5, turn: .5, sway: .018, tall: { h: .3, w: .7, x: -1.1, y: .98 } }, { rain: [.86, .92, .95], z: 3 } ] },
  { id: 'train', ride: true, stay: 2.2, seed: 7, sheets: [
    { clip: 'train', back: true, z: 60, duo: .35, ink: [[.02, .13, .12], [.25, .6, .4], [.98, .93, .72]] },
    { n: 'p_kino', z: 7, x: -.8, y: .5, h: .7, w: .5, sway: .02, turn: .4, drive: rush(-1, 0, .5) }, { n: 'p_copal', z: 6.4, x: .8, y: -.75, h: .8, w: .6, sway: .02, drive: rush(1, 0, .45) }, { n: 'p_holigarna', z: 6, x: -.8, y: -.7, h: .8, w: .6, sway: .02, drive: rush(-1, .3, .8) }, { n: 'p_nutmeg', z: 5.6, x: .8, y: .7, h: .8, w: .6, sway: .02, drive: rush(1, .42, .9) }, { n: 'b_blue', z: 5, x: -.95, y: .3, h: .6, w: .45, sway: .02, drive: rush(-1, .62, 1.3), tall: { h: .34 } }, { n: 'p_butea', z: 4.4, x: .8, y: -.7, h: .9, w: .7, sway: .02, drive: rush(1, .7, 1.4) } ] },
  { id: 'hyderabad', name: 'Hyderabad', lat: 17.36, hello: 'te', stay: 1.1, air: [.95, .7, .6], seed: 2, sheets: [
    { clip: 'charminar', back: true, z: 60, duo: .72, ink: [[.28, .05, .24], [.95, .5, .42], [1, .87, .62]] },
    { n: 'cloud2', z: 40, x: -.6, y: .55, h: .24, w: .6 }, { n: 'cloud1', z: 34, x: .7, y: .3, h: .22, w: .6 },
    { words: true, z: 18, x: 0, y: .5, h: .5, w: .92, gap: 5.7, ink: '#0d6b74', tall: { gap: 0, z: 9.4, y: .77, h: .36, w: .8, mid: true } },
    { n: 'hyderabad', z: 12, gate: [.5, .1], y: -1.1, h: .96, w: .6, pin: FOOT, tall: { h: .84, w: .9 } },
    { n: 'auto', z: 8, x: -1.5, y: -1, h: .34, w: .55, pin: FOOT, drive: ({ q, w }) => 2.9 * q + w * 2, tall: { h: .24, w: .6 } },
    { n: 'p_pods', z: 5.4, x: 1.0, y: -.7, h: .74, w: .55, sway: .012, tall: { h: .4, w: .8, y: -.9 } }, { n: 'b_parakeet', z: 4.6, x: 1.02, y: -.02, h: .8, w: .4, sway: .02, tall: { h: .36, x: .86, y: .1 } }, { n: 'p_nutmeg', z: 3.8, x: -1.16, y: 1, h: .6, w: .5, turn: .3, sway: .014, tall: { h: .32, w: .7, x: -1.1, y: 1 } } ] },
  { id: 'hampi', name: 'Hampi', lat: 15.32, stay: 2.2, air: [.35, .66, .56], seed: 5, sheets: [
    { back: true, z: 60, rays: 26, sun: [.5, .42], ink: [[.98, .78, .3], [.99, .84, .42], [1, 1, 1]] },
    { n: 'cloud3', z: 40, x: -.7, y: .5, h: .24, w: .7 }, { n: 'cloud2', z: 34, x: .75, y: .62, h: .22, w: .5 },
    { n: 'p_talipot', z: 18, x: -.8, y: -1.05, h: .98, w: .5, pin: FOOT, tall: { h: .6 } }, { n: 'p_talipot', z: 15, x: .86, y: -1.05, h: .86, w: .5, pin: FOOT, flip: true, tall: { h: .5 } },
    { n: 'hampi', z: 12, gate: [.5, .2], x: 0, y: -1.05, h: .92, w: .7, pin: FOOT, tall: { h: .7, w: 1.05, y: -1 } },
    { words: true, z: 8, x: .3, y: .62, h: .3, w: .6, ink: '#c2203b', tall: { x: 0, y: .78, h: .36, w: .9 } },
    { fn: cinema, z: 8.4, x: .34, y: -.38, w: .5, tall: { x: 0, y: -.56, w: .84 } },
    { n: 'b_owl', z: 5, x: 1, y: -.62, h: .62, w: .4, sway: .008, tall: { h: 0 } }, { n: 'p_holigarna', z: 4.2, x: -1.05, y: .9, h: .7, w: .5, turn: 2.7, sway: .014, tall: { h: .24 } } ] },
  { id: 'thanjavur', name: 'Thanjavur', lat: 10.78, stay: 1.3, air: [.93, .45, .3], seed: 8, sheets: [
    { clip: 'flock', back: true, z: 60, duo: .92, ink: [[.16, .06, .3], [.93, .35, .3], [1, .8, .42]] },
    { n: 'cloud1', z: 40, x: .7, y: .2, h: .26, w: .7 }, { n: 'cloud3', z: 32, x: -.72, y: -.1, h: .24, w: .7 },
    { words: true, z: 20, x: .02, y: .5, h: .4, w: .84, gap: 4.2, ink: '#4b1a7a', tall: { gap: 0, z: 9, y: .76, h: .4, w: .84 } },
    { n: 'thanjavur', z: 12, y: -1.05, h: 1, w: .7, pin: FOOT, tall: { h: .74, w: .96 } },
    { n: 'p_fan', z: 8, x: -.86, y: -1.08, h: .74, w: .6, pin: FOOT, flip: true, sway: .008, tall: { h: .36 } }, { n: 'p_fan', z: 7, x: .9, y: -1.12, h: .66, w: .6, pin: FOOT, sway: .008, tall: { h: .32 } },
    { n: 'doorL', z: 5.4, x: -1, y: 0, h: 1.24, w: .4, pin: [.62, .5], shade: .6, tall: { pin: [.8, .5] } }, { n: 'doorR', z: 5, x: 1, y: 0, h: 1.24, w: .4, pin: [.38, .5], shade: .6, tall: { pin: [.2, .5] } },
    { n: 'b_flycatcher', z: 4, x: .98, y: -.3, h: .8, w: .4, sway: .014, tall: { h: .34, y: .1 } } ] },
  { id: 'kerala', name: 'Alappuzha', lat: 9.5, stay: 3.6, step: 0, air: [.2, .55, .45], seed: 3, also: ['assets/clients.webp'], sheets: [
    { clip: 'river', back: true, z: 60, duo: .62, ink: [[0, .17, .16], [.12, .56, .46], [1, .9, .6]] },
    { n: 'p_talipot', z: 22, x: -.86, y: -1.1, h: 1.02, w: .5, pin: FOOT }, { n: 'p_talipot', z: 18, x: .9, y: -1.2, h: 1.1, w: .5, pin: FOOT, flip: true },
    { fn: flags, z: 5.6, papers: [[.97, .945, .885], [1, .8, .28], [.97, .945, .885], [.98, .6, .5], [.97, .945, .885], [.62, .86, .78]] },
    { n: 'boat', z: 4.6, x: .1, y: -1.12, h: .5, w: .9, pin: FOOT, tall: { h: .4, w: 1.3, x: 0, y: -1.05 } },
    { n: 'p_fan', z: 3.6, x: -1.15, y: .9, h: .7, w: .5, flip: true, turn: -.5, sway: .02, tall: { h: 0 } }, { n: 'p_butea', z: 3.4, x: 1.04, y: -.9, h: .7, w: .5, sway: .014, flip: true, tall: { h: 0 } },
    { words: true, z: 3.2, x: .06, y: .68, h: .2, w: .7, gap: .3, ink: '#e8412f', tall: { gap: 0, x: 0, y: .8, h: .3, w: .9 } } ] },
  { id: 'rameswaram', name: 'Rameswaram', lat: 9.29, stay: 3, step: 5, dusk: .6, air: [.07, .03, .16], seed: 6, also: ['corridor', 'diya'], sheets: [
    { back: true, z: 90, ink: [[.07, .03, .16], [.1, .05, .2], [1, 1, 1]] }, { fn: corridor, z: 30 },
    { words: true, hold: true, z: 7, x: .22, y: .6, h: .3, w: .56, ink: '#ffc629', rim: '#1b0d33', tall: { x: 0, y: .76, h: .4, w: .9 } } ] },
  { id: 'bridge', ride: true, stay: 2, seed: 9, sheets: [
    { clip: 'bridge', back: true, z: 60, duo: .5, ink: [[.03, .12, .25], [.2, .55, .62], [.97, .9, .74]] },
    { n: 'b_kingfisher', z: 6, x: -.86, y: -.5, h: .6, w: .5, sway: .012, drive: rush(-1, 0, .7), tall: { h: .36 } }, { n: 'cloud1', z: 9, x: 1, y: .8, h: .3, w: .8, drive: rush(1, 0, .8) }, { n: 'cloud3', z: 8, x: -.9, y: .7, h: .3, w: .8, drive: rush(-1, .1, 1) }, { n: 'p_long', z: 4, x: 1.05, y: .8, h: .7, w: .6, flip: true, turn: -.4, sway: .02, drive: rush(1, .2, .9) } ] },
  { id: 'kanyakumari', name: 'Kanyakumari', lat: 8.08, hello: 'ta', stay: 1, dusk: .3, air: [.95, .45, .2], seed: 0, also: ['clip:sea'], sheets: [
    { clip: 'sunrise', back: true, z: 60, duo: .55, ink: [[.3, .04, .2], [.95, .36, .12], [1, .86, .4]] },
    { n: 'cloud3', z: 36, x: -.6, y: .5, h: .2, w: .7, haze: .3 }, { n: 'cloud1', z: 30, x: .75, y: .7, h: .22, w: .6, haze: .2 },
    { words: true, z: 17, x: -.02, y: .52, h: .34, w: .74, ink: '#fff4d9', rim: '#4a0f3a', tall: { x: 0, y: .74, h: .4, w: .92 } },
    { n: 'statue', z: 13, x: .4, y: -.5, h: .46, w: .74, pin: FOOT, tall: { x: .1, h: .5, w: 1.1, y: -.5 } },
    { wave: .4, z: 10, y: -1, h: .66, ink: [[.2, .03, .2], [.7, .2, .22], [1, .82, .5]] }, { wave: -.5, z: 7.6, y: -1.2, h: .6, cut: .3, ink: [[.14, .02, .2], [.42, .1, .28], [1, .7, .5]] }, { wave: .55, z: 5.6, y: -1.42, h: .58, cut: .15, ink: [[.08, .02, .16], [.22, .06, .26], [.98, .6, .5]] },
    { n: 'p_copal', z: 4, x: 1.05, y: .9, h: .66, w: .5, turn: -.4, sway: .014, tall: { h: 0 } } ] },
];
