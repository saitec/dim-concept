// Where every piece goes. The tower is a set of rules, not a model: storeys that step in, each with columns, eaves, little shrines and dolls.
// `order` 0..1 is when a piece lands. It follows height, so building the tower is one number going up.
const P = { sand: 0xb3a48c, sand2: 0x9c8d77, teal: 0x14b0a6, blue: 0x1f63d6, sky: 0x4fb6ee, pink: 0xf0509a, rose: 0xf79bb8, yellow: 0xffc71c, orange: 0xf6801f, red: 0xd92b26, green: 0x27a350, mint: 0x7fd4a4, violet: 0x7d4bc4, white: 0xf3ecdc, brown: 0x7b4425, gold: 0xf5b32e, leaf: 0x3f9e3f };
const LOOKS = [ // wall, columns, eaves, shrines, accents
  ['teal', 'yellow', 'red', 'pink', 'blue'], ['pink', 'sky', 'green', 'yellow', 'violet'], ['yellow', 'red', 'blue', 'mint', 'pink'], ['sky', 'orange', 'pink', 'yellow', 'green'],
  ['orange', 'teal', 'violet', 'rose', 'blue'], ['mint', 'pink', 'red', 'sky', 'orange'], ['rose', 'blue', 'yellow', 'teal', 'red']];
const DOLLS = ['dancer', 'yali', 'drummer', 'peacock', 'piper', 'dancer2'];

export function tower(lite) {
  const parts = {}, spots = { signs: [], tools: [], screens: [], pots: [] }; let n = 0, H = 60, seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const put = (part, x, y, z, o = {}) => { const { sy = 1, yaw = 0, c = 'white', s = 1, metal = 0, rough = .24, ao = 1, tilt = 0 } = o, kind = o.kind ?? (c === 'sand' || c === 'sand2' ? 1 : undefined), order = o.order ?? Math.min(.985, Math.max(0, y / H + (rnd() - .5) * .018 + Math.abs(x) * .0005)); (parts[part] ||= []).push({ x, y, z, yaw, s, sy, tilt, c: P[c] ?? c, metal, rough: rough + (rnd() - .5) * .07, ao, order, kind }); n++; };
  const gold = { c: 'gold', metal: 1, rough: .17 };
  const wall = (y, w, d, rows, c, c2, gap = 0) => { for (let r = 0; r < rows; r++) { const P0 = c === 'sand' ? 'stone' : 'wall', Y = y + r * 1.2, col = () => c === 'sand' && rnd() > .6 ? c2 : c, off = r % 2 * 2; // running bond, front, back and sides
    for (const z of [1, -1]) for (let x = -w / 2; x < w / 2 - .01;) { let L = x === -w / 2 && off ? 2 : 4; L = Math.min(L, w / 2 - x); if (z > 0 && gap && Math.abs(x) < gap / 2 && x > -gap / 2 - .01) { x = gap / 2; continue; } if (z > 0 && gap && x < -gap / 2) L = Math.min(L, -gap / 2 - x); const cx = x + L / 2; put(P0 + (L >= 4 ? 4 : L >= 2 ? 2 : 1), L > 1 && L < 2 ? cx - .5 : cx, Y, z * (d / 2 - .5), { c: col(), ao: .8 }); x += L < 2 ? 1 : L >= 4 ? 4 : 2; }
    for (const x of [1, -1]) for (let z = -d / 2 + 1; z < d / 2 - 1.01; z += 4) { const L = d / 2 - 1 - z; put(P0 + (L >= 4 ? 4 : 2), x * (w / 2 - .5), Y, z + (L >= 4 ? 2 : 1), { yaw: Math.PI / 2, c: col(), ao: .8 }); } } };
  const floor = (y, w, d, c) => { for (let x = -w / 2 + 2; x < w / 2 + .1; x += 4) for (const z of [-1, 1]) for (let k = 0; k < 2; k++) put('slab', Math.min(x, w / 2 - 2), y + (Math.min(x, w / 2 - 2) !== x ? .01 : 0), z * (d / 2 - 1 - k * 2), { c, ao: .9 }); for (const x of [-1, 1]) for (let z = -d / 2 + 5; z < d / 2 - 4; z += 4) put('slab', x * (w / 2 - 1), y + .02, z + 1, { yaw: Math.PI / 2, c, ao: .9 }); };
  const eaves = (y, w, d, c, c2) => { let i = 0; const m = Math.round(w / 2); for (let k = 0; k < m; k++) put('eave', (k + .5) * w / m - w / 2, y, d / 2, { c: i++ % 2 ? c : c2 }); for (const x of [1, -1]) { const q = Math.round(d / 2); for (let k = 0; k < q; k++) put('eave', x * w / 2, y, (k + .5) * d / q - d / 2, { yaw: x * Math.PI / 2, c: i++ % 2 ? c : c2 }); } };

  // the ground it stands on
  for (let x = -5; x <= 5; x++) for (let z = -3; z <= 2; z++) put('ground', x * 8, -.4, z * 8, { c: (x * 5 + z * 3) & 3 ? 0xa39781 : 0x8f8573, order: -1 });

  // the stone base, with the gate
  const bw = 36, bd = 17; wall(0, bw, bd, 8, 'sand', 'sand2', 8);
  for (let y = 0; y < 8; y++) for (const x of [-1, 1]) for (let z = 0; z < 2; z++) put('stone4', x * 4.6, y * 1.2, 5 - z * 4, { yaw: Math.PI / 2, c: 'sand2', ao: .55 }); // the passage
  for (let y = 0; y < 8; y++) for (const x of [-2, 2]) put('stone4', x, y * 1.2, -1, { c: 0x3a1c12, ao: .35 });
  for (const x of [-1, 1]) { for (let k = 0; k < 2; k++) for (const s of [0, 1, 2]) put('col', x * (3.6 + k * 1.2), s * 3.2, bd / 2 + .2 + k * .35, { c: ['teal', 'pink'][k] }); for (const X of [8.5, 11.8, 15, 17.4]) for (const s of [0, 1, 2]) put('col', x * X, s * 3.2, bd / 2 + .3, { c: ['sand', 'sand2'][s & 1] });
    put('elephant', x * 6.9, .0, bd / 2 + 3.2, { s: 1.25, order: .1, yaw: -x * .28, c: 'sand', kind: 1 }); put('lamp', x * 4.1, 0, bd / 2 + 4.6, { order: .13, s: 1.15 }); put('flame', x * 4.1, 4.1, bd / 2 + 4.6, { order: .14, s: 1.6 });
    for (const [X, k] of [[10.2, 0], [13.4, 1], [16.2, 4]]) { put('slab', x * X, 1.2, bd / 2 + .6, { c: 'red' }); put(DOLLS[k], x * X, 1.6, bd / 2 + .8, { s: 1.55 }); put('kudu', x * X, 6.1, bd / 2 + .1, { c: ['green', 'blue', 'orange'][k % 3], s: .95 }); } }
  put('kudu', 0, 6.3, bd / 2 + .8, { s: 1.5, c: 'green', order: .175 }); floor(9.6, 38, 19, 'sand2'); eaves(9.0, 38, 19, 'red', 'orange');

  // seven storeys, each a little smaller than the last
  let y = 10; const tiers = [];
  for (let i = 0; i < 7; i++) {
    const w = 32 - i * 2 * 1.65, W = Math.round(w), d = 15 - i * 1.15, rows = i < 4 ? 4 : 3, h = rows * 1.2, L = LOOKS[i], F = d / 2, T = { y, w: W, d, h, z: F }; tiers.push(T);
    wall(y, W, d, rows, L[0], L[4]); const top = y + h, k = h / 3.28; let slots = [];
    if (i === 0) slots = [-11.4, -3.9, 3.9, 11.4].map((x) => (spots.signs.push([x, y + .55, F + .5]), put('frame', x, y + .2, F + .3, { c: L[2], s: 1.12, sy: 1.25 }), [x, 2.7])); if (i === 1) slots = [-10.4, -5.2, 0, 5.2, 10.4].map((x) => (put('slab', x, y, F + .7, { c: 'white', s: .8 }), put('svc' + (spots.tools.push(x) - 1), x, y + .35, F + 1.1, { s: 1.12, c: 0xc9bca2, kind: 1 }), [x, 1.6]));
    if (i === 2 || i === 3) { const g = W / 4; slots = [-1.5, -.5, .5, 1.5].map((q) => (spots.screens.push([q * g, y + 1.35, F + .42]), put('frame', q * g, y + 1.1, F + .25, { c: L[1] }), [q * g, 2.35])); }
    const free = (x, r) => slots.every(([X, R]) => Math.abs(X - x) > R + r - .35);
    // columns and the dolls between them
    const gap = 2.6, m = Math.floor((W / 2 - .6) / gap); for (let q = -m; q <= m; q++) { const x = q * gap; if (free(x, .5)) put('col', x, y, F + .12, { c: L[1], s: 1, tilt: 0, sy: k }); if (q < m && free(x + gap / 2, .7)) { put('slab', x + gap / 2, y, F + .3, { c: L[2], s: .5 }); put(DOLLS[(q * 5 + i * 2 + 30) % 6], x + gap / 2, y + .2, F + .85, { s: 1.12 + rnd() * .1, yaw: (rnd() - .5) * .5 }); } }
    if (i === 0 || i === 1) for (const [x] of slots) for (const s of [-1, 1]) put('col', x + s * (i ? 1.7 : 2.6), y, F + .3, { c: L[1] });
    for (const s of [-1, 1]) for (let z = -F + 1.4; z < F; z += 2.7) { put('col', s * (W / 2 + .1), y, z, { c: L[1], yaw: Math.PI / 2 }); if (z + 1.35 < F) put(DOLLS[(i + Math.round(z * 3) + 60) % 6], s * (W / 2 + .8), y, z + 1.35, { yaw: s * Math.PI / 2 }); }
    // the eave, the ledge, and the row of tiny shrines that every gopuram wears on its shoulders
    eaves(top - .3, W + 1.4, d + 1.4, L[2], L[4]); floor(top + .4, W + 1.6, d + 1.6, L[4]); const Y = top + .8, Z = F + .1, X = W / 2 - .4;
    for (const s of [-1, 1]) { put('kuta', s * X, Y, Z - .3, { c: L[3] }); if (!lite) put('kuta', s * X, Y, -Z + .3, { c: L[3] }); put('shala', s * (X + .1), Y, 0, { yaw: s * Math.PI / 2, c: L[2] }); put('pot', s * X, Y, F * .55, gold); put('pot', s * X, Y, -F * .55, gold); }
    const inner = X - 1.3, c = Math.max(2, Math.round(inner * 2 / 3.6)); for (let q = 0; q < c; q++) { const x = -inner + (q + .5) * inner * 2 / c; if (Math.abs(x) < 1.4) { put('kudu', x, Y - .1, Z - .2, { c: L[1], s: 1.12 }); continue; } put(q % 2 ? 'shala' : 'kudu', x, Y, Z - .35, { c: q % 2 ? L[2] : L[3], s: q % 2 ? 1 : .85 }); if (!lite) put('pot', x + inner / c, Y, Z, gold); }
    if (c % 2 === 0) put('kudu', 0, Y - .1, Z, { c: L[1], s: 1.12 });
    for (let x = -W / 2 - .6; x <= W / 2 + .7; x += lite ? 1.6 : .8) put('bulb', x, top + .32, F + 1.72, { c: 0xf0d6a4, s: .55 });
    y = top + .8;
  }
  // the barrel roof
  const rw = 14, R = 3.1; wall(y, rw - 1, 5.4, 2, 'blue', 'teal'); for (let x = -5; x <= 5; x += 2) put('dancer', x, y, 3.2, { s: .95 }); eaves(y + 2.1, rw, 6.4, 'red', 'yellow'); floor(y + 2.75, rw + 1, 7, 'green'); const cy = y + 3.1 + 1.55;
  for (let k = 0; k < rw / 2; k++) { const x = k * 2 - rw / 2 + 1; put('vault', x, cy, 0, { c: ['teal', 'green'][k & 1], order: .93 }); for (let a = -5; a <= 5; a++) for (const dx of [-.5, .5]) if (!lite || a >= 0) put('scale', x + dx, cy + Math.cos(a * .36) * (R - .04), Math.sin(a * .36) * (R - .04), { tilt: a * .36, c: ['yellow', 'orange', 'rose'][(a + 9) % 3], order: .945 }); }
  for (const s of [-1, 1]) { put('gable', s * rw / 2, cy, 0, { yaw: s * Math.PI / 2, c: 'red', s: 1.04, order: .95 }); put('horn', s * (rw / 2 + .7), cy + 1.2, 0, { yaw: s > 0 ? 0 : Math.PI, c: 'blue', s: 1.1, order: .96 }); }
  put('gable', 0, cy + .1, 2.3, { c: 'red', s: 1.0, order: .955 }); put('yali', 0, cy + 3.3, 2.7, { s: 1.0, order: .96 });
  for (let k = 0; k < 7; k++) spots.pots.push([(k - 3) * 1.85, cy + R - .05, 0]);
  H = y; const top = cy + R + 3.4;

  // around it: palms, an auto that has clearly come a long way, and the crowd
  const palm = (x, z, h, r) => { for (let k = 0; k < h; k++) put('trunk', x + Math.sin(k * .13 + r) * k * .1, k, z, { order: -1, rough: .5 }); const X = x + Math.sin(h * .13 + r) * h * .1; for (let k = 0; k < 10; k++) put('frond', X, h + (k % 2) * .25, z, { yaw: k * .628 + r, order: -1, s: 1.15, rough: .36 }); for (let k = 0; k < 4; k++) put('coconut', X + Math.sin(k * 1.6) * .5, h - .35, z + Math.cos(k * 1.6) * .5, { order: -1 }); };
  for (const [x, z, h, r] of [[-28, 4, 17, 0], [-34, -6, 21, 1], [29, 2, 19, 2], [35, -9, 23, 3], [-24, -16, 16, 4], [25, -17, 18, 5], [-37, 12, 15, 1.7], [38, 11, 16, .6]]) palm(x, z, h, r);
  put('auto', 15.5, 0, 15.6, { yaw: -.85, s: 1.35, order: -1 }); for (const [x, z, k, yaw] of [[-11, 15, 0, .4], [-13.4, 14.2, 2, .9], [-9, 16.6, 5, -.2], [-17.6, 16.4, 3, .5]]) put(DOLLS[k], x, 0, z, { s: 1.35, order: -1, yaw });
  for (let x = -40; x <= 40; x += 4) for (let r = 0; r < 3; r++) put('stone4', x, -1.6 - r * 1.2, 20.5 + r * 1.0, { c: r % 2 ? 'red' : 'white', order: -1, rough: .4, ao: .9 }); // steps into the temple tank
  // when each piece lands: lowest first. The three storeys where the camera stops have a pause after them, so nothing hangs in the air while you read
  const rests = [tiers[1].y, tiers[2].y, tiers[4].y], PAUSE = .076, order = (Y) => Math.min(.925, Y / H * (.911 - rests.length * PAUSE) + PAUSE * rests.filter((r) => Y > r - .05).length), done = (Y) => (order(Y) - PAUSE + .076) / 1.06;
  for (const L of Object.values(parts)) for (const p of L) if (p.order >= 0 && p.order < .925) p.order = Math.min(.925, order(p.y) + rnd() * .014);
  return { parts, spots, tiers, top, cy, count: n, order, done };
}
export const colour = (c) => P[c] ?? c;
