// The toy room: where everything is. One unit is about 5 cm, so the room is 80 by 94 across and 48 high, and you are as tall as a pencil.
// x runs east, z runs south, y up. The tall window is in the north wall; the bed fills the west side; desk and dolls' house stand on the east.
const { sin, cos, max, min, abs, hypot, atan2, PI, sqrt, floor } = Math;
export const ROOM = { x0: -40, x1: 40, z0: -47, z1: 47, top: 48 }, BOUNDS = [-39.1, -46.1, 39.1, 46.1];
export const MAP = { org: [-44, -51], size: [88, 102] };
export const RUG = { x0: -12, x1: 20.5, z0: -11.5, z1: 24.5, y: .30 }, START = [2.5, 18.0, PI];
export const WINDOW = { x0: -12, x1: 14, y0: 15, y1: 42, sill: 14.6, out: -41.4 };
export const BED = { x0: -39.5, x1: -20, z0: -45, z1: 4, under: 6.2, top: 11.2, hill: [-39.4, -32.4], foot: 15.5 };
export const DESK = { x0: 14.6, x1: 39.6, z0: -46.6, z1: -26, top: 15 };
// the drawers stand open like a stair, each less far than the one below; rulers lean from one up to the next
export const DRAWERS = [0, 1, 2, 3].map(i => ({ y: 3.6 + i * 3.45, z1: [-16.4, -19.6, -22.8, -25.9][i], z0: DESK.z1, x0: 29.6, x1: 38.8 }));
export const HOUSE = { x0: 29, x1: 39.4, z0: -13.6, z1: 2.4, g: .45, f1: 6.0, f2: 11.4, roof: 18 };
export const THEATRE = { x: 2, z: -38.4, w: 15, d: 8, y: 1.3, h: 11.6 };
export const SHELF = { x0: -39.8, x1: -33.2, z0: 18, z1: 45 };
export const TOWER = { x: 13.5, z: 16.5 }, RULER = { x: 17.6, z: 17.6 };

// ---- lines through points: a smooth closed or open curve, measured along its length
export function line(P, closed, step = .5) {
  const n = P.length, at = i => P[closed ? (i + n) % n : max(0, min(n - 1, i))], O = [], m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), q = 14;
    for (let k = 0; k < q; k++) { const t = k / q; O.push([0, 1, 2].map(e => { const A = a[e] || 0, B = b[e] || 0, C = c[e] || 0, D = d[e] || 0; return .5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t); })); } } if (!closed) O.push([...at(n - 1), 0].slice(0, 3)); else O.push(O[0].slice());
  const S = [0]; for (let i = 1; i < O.length; i++) S.push(S[i - 1] + hypot(O[i][0] - O[i - 1][0], O[i][1] - O[i - 1][1])); const len = S.at(-1), N = Math.ceil(len / step), T = []; let j = 1;
    for (let i = 0; i <= N; i++) { const s = i / N * len; while (j < S.length - 1 && S[j] < s) j++; const f = (s - S[j - 1]) / (S[j] - S[j - 1] || 1); T.push([0, 1, 2].map(e => O[j - 1][e] + (O[j][e] - O[j - 1][e]) * f)); }
  const L = { len, pts: T, step: len / N, closed, at(s, o = {}) { if (closed) s = ((s % len) + len) % len; else s = max(0, min(len, s)); const q = s / len * N, i = min(N - 1, floor(q)), f = q - i, a = T[i], b = T[i + 1]; o.x = a[0] + (b[0] - a[0]) * f; o.z = a[1] + (b[1] - a[1]) * f; o.y = a[2] + (b[2] - a[2]) * f;
    const p = T[max(0, i - 1)], r = T[min(N, i + 2)]; const c = closed && i === 0 ? T[N - 1] : p, d = closed && i >= N - 1 ? T[1] : r; o.ry = atan2(d[0] - c[0], d[1] - c[1]); o.slope = (d[2] - c[2]) / (hypot(d[0] - c[0], d[1] - c[1]) || 1); o.s = s; return o; },
    near(x, z) { let b = 0, bd = 1e9; for (let i = 0; i < T.length; i++) { const d = (T[i][0] - x) ** 2 + (T[i][1] - z) ** 2; if (d < bd) { bd = d; b = i; } } return { s: b / N * len, d: sqrt(bd) }; } }; return L;
}
// ---- the railway: a loop round the rug, over a bridge on the east side, under the desk, past the theatre, and through a tunnel of books by the bed. [x, z, y]
export const TRACK = line([[3, 28], [14, 27.6], [21.6, 25], [25.6, 19.4, .2], [26.2, 12, 2.7], [26.2, 6, 3.4], [26.2, 0, 3.4], [26.2, -6, 2.8], [26, -13, .3], [25.4, -20], [22.4, -26.6], [16.6, -29.4], [9, -28.2], [0, -26.4], [-7.6, -24.2], [-12.8, -19], [-15, -11.6], [-15.4, -3], [-15.4, 6], [-15.2, 14.6], [-13.4, 22.2],
  [-7, 27]].map(p => [p[0], p[1], p[2] || 0]), true);
export const RAIL = .30, STOPS = [{ name: 'Rug halt', x: 3, z: 28 }, { name: 'Window halt', x: 6, z: -27.8 }, { name: 'Pillow halt', x: -15.4, z: -9 }].map(o => ({ ...o, s: TRACK.near(o.x, o.z).s }));
export const TUNNEL = { x: -15.4, z: 5.6, len: 7.4 };

// ---- the great chain, in order. Lines of dominoes: [x, z, y] to walk along, and how far apart
export const DOM = { w: 1.15, h: 2.3, d: .36, gap: 1.49 };
export const L1 = line([[5.4, 6.4], [8.6, 4.2], [13, 4.6], [17, 3.4], [21.4, 1.6], [26.2, 1.8], [30.4, 5.2], [33.6, 9.4], [35.1, 14.1]], false, .25), STEP1 = [27.8, 5, .5]; // from how far along it climbs, steps, how high each
export const RUN = line([[35.35, 15.4, 2.62], [36.2, 19.6, 2.46], [36.7, 26, 2.24], [36.5, 34, 1.96], [34.4, 40, 1.72], [29, 43.2, 1.50], [21, 43.8, 1.24], [12, 43.7, .96], [2, 43.4, .66], [-5.6, 42.6, .44], [-10.6, 41.0, .30]], false, .25), PLANK = [44.2, 48.6]; // the stretch of the marble run that is missing
export const L3 = line([[-12.2, 40.3], [-17, 38.4], [-22, 36], [-26.4, 32.2], [-29.4, 27.4], [-30, 23], [-30, 19.9]], false, .25), BOOKS = { x: -30, w: 3.6, a: [27.2, 24.2], b: [21.8, 17.2], y: 1.5 }; // two flat books with a gap between them; steps lead up from the south
export const LANE = { x: -30, w: 2.5, z0: 17.0, z1: -27.4, ramp: [17.2, 10.4] }; // where the cotton reel rolls, under the bed
export const L5 = line([[-30, -28.9], [-28.7, -32.6], [-25, -35.6], [-20, -37], [-14.6, -37.6]], false, .25);
export const SEESAW = { x: -10.4, z: -37.7, len: 5.4, y: .85, tilt: .24 };
export const SIGNAL = { x: -11.2, z: -29.0 }, BELL = { x: -7.6, y: 7.6, z: -36.2 };
export const HALT = TRACK.near(3, 28).s; // the train waits here
export const L6 = line([[4.8, -29.5], [2.2, -29.9], [-1.0, -30.7], [-4.7, -32.3]], false, .25);
// where the six missing pieces lie, and which bit of the chain wants them
const STAIR = [[27.0, 0, -15.25], [37.2, 3.7, -15.4], [37.6, 3.5, -18.5], [30.4, 7.2, -18.5], [30.6, 7.0, -21.7], [37.8, 10.6, -21.7], [37.6, 10.4, -24.8], [30.2, 15.0, -24.8], [28.8, 15.0, -28.4]]; // up the drawers, from ruler to ruler
export const PIECES = [
  { id: 'red', name: 'the red domino', Name: 'The red domino', at: [34.8, .45, -9.6], where: 'in the dolls\' house, where somebody was using it as a table' },
  { id: 'marble', name: 'the marble', Name: 'The marble', at: [10.4, WINDOW.sill, -44], where: 'on the window sill, behind the cactus', up: [...STAIR, [15.4, 15, -44.9]] },
  { id: 'plank', name: 'the plank', Name: 'The plank', at: [-27, BED.top + .3, -27.5], where: 'on top of the bed', up: [[-35.9, 0, 16.6], [-35.9, 11.3, 2.5]] },
  { id: 'matchbox', name: 'the matchbox bridge', Name: 'The matchbox bridge', at: [-26.4, 0, -26.6], where: 'under the bed, near the torch' },
  { id: 'reel', name: 'the cotton reel', Name: 'The cotton reel', at: [22.4, DESK.top, -37.4], where: 'on the desk, by the lamp', up: STAIR },
  { id: 'bell', name: 'the bell', Name: 'The bell', at: [-15.4, 6.95, 5.6], where: 'on top of the book tunnel', up: [[-12.1, 0, 18.6], [-12.4, 4.6, 9.5], [-12.5, 5.8, 8.4], [-13.0, 6.9, 7.2]] }]; // up: the way there, from the floor
export const REDAT = 9; // which domino of the first line is the red one

// ---- the ground. The rug has a soft edge; everything else that can be stood on is a deck of its own
const ss = (a, b, v) => { v = max(0, min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const onRug = (x, z) => x > RUG.x0 && x < RUG.x1 && z > RUG.z0 && z < RUG.z1;
export const height = (x, z) => { const e = min(x - RUG.x0, RUG.x1 - x, z - RUG.z0, RUG.z1 - z); return e <= -.1 ? 0 : RUG.y * ss(-.1, .28, e); };
// the blanket: flat over the mattress with soft folds, a long tongue of it falling over the foot of the bed to the floor
export const PILLOWS = [[-30.6, -38.6, 7.4, 4.6, .06], [-27.6, -35.4, 5.2, 3.6, -.35]];
export function blanket(x, z) {
  const B = BED, fold = .22 * sin(x * .55 + z * .21) + .16 * sin(z * .72 - x * .33 + 1) + .10 * sin(x * 1.3 + z * .9); let y = B.top + fold * ss(B.x1 + .2, B.x1 - 3, x);
    for (const [px, pz, a, b, r] of PILLOWS) { const c = cos(r), s = sin(r), u = ((x - px) * c - (z - pz) * s) / a, v = ((x - px) * s + (z - pz) * c) / b, q = u * u * u * u + v * v * v * v; if (q < 1) y = max(y, B.top + 2.9 * sqrt(sqrt(1 - q)) * (1 - .18 * u * u)); }
  if (z > B.z1 - 2.5) { const t = (z - B.z1 + 2.5) / (B.foot - B.z1 + 2.5), k = t < 1 ? 1 - ss(0, 1, t * .94 + .03) : 0; y = y * k + .16 + .24 * sin(z * 1.7 + x * .5) * k * t; } const e = min(x - B.x0 + .2, B.x1 - x + .1); if (e < .9) y -= (.9 - max(0, e)) ** 2 * .9; return y;
}
export const kind = (x, z) => onRug(x, z) ? 'grass' : 'wood';
void abs;
