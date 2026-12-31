// The valley on paper. North is -z. A lake in the south, then a meadow, a ford, a birch wood, an old stone bridge, a narrow place between two cliffs with a fall, and the high meadow in the
// north. The river comes from the fall and winds down beside the way into the lake. The herd goes from the lake to the high meadow, about 260 metres.
import { len2 } from '../../engine/fast.js';
const { sin, cos, max, min, abs, PI, hypot, exp, floor } = Math; export const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
export const MAP = { org: [-96, -200], size: [192, 344] }, BOUNDS = [-78, -186, 78, 130];
const line = (L, z) => { if (z >= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (z >= L[i][0]) { const a = L[i - 1], b = L[i], t = (z - a[0]) / (b[0] - a[0]); return mix(a[1], b[1], t * t * (3 - 2 * t)); } return L.at(-1)[1]; };
// from south to north: how high the floor of the valley is, how wide it is (half), how soon its sides rise, how high they get, and where its middle runs
const LEV = [[140, .1], [112, .55], [90, .9], [60, 1.3], [30, 2.1], [0, 3.0], [-30, 4.3], [-60, 6.2], [-80, 8.4], [-104, 12.6], [-128, 14.6], [-190, 17]], WIDE = [[130, 64], [90, 50], [60, 46], [30, 44], [2, 40], [-26, 27], [-44, 13.5], [-72, 12.5], [-86, 20], [-108, 48], [-150, 60], [-190, 60]], SIDE = [[130, 40], [40, 38], [-10, 30], [-40, 9], [-70, 8], [-88, 26], [-110, 40]], TALL = [[130, 20], [60, 26], [0, 30], [-40, 27], [-72, 27], [-100, 22], [-190, 26]], MID = [[140, -2], [90, -2], [58, 2], [30, 0], [4, 0], [-24, 2], [-50, 3.5], [-70, 3], [-90, 0], [-190, 0]];
export const level = z => line(LEV, z), wide = z => line(WIDE, z);
// ---- the river: x, z and how high the water stands
const SP = [[12.6, -64.5], [11.6, -58], [10.2, -48], [12.6, -36], [11.6, -22], [4, -10.5], [-7, -4], [-18, 3], [-27, 17], [-29, 33], [-21, 47], [-7, 56.5], [8, 61.5], [22, 67], [31, 79], [31, 93], [23, 105], [12, 114], [6, 122]];
export const spline = (P, step = 1.6) => { const o = [], n = P.length, at = i => P[max(0, min(n - 1, i))]; for (let i = 0; i < n - 1; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = max(1, Math.round(len2(c[0] - b[0], c[1] - b[1]) / step)); for (let j = 0; j < k; j++) { const t = j / k; o.push(b.map((_, e) => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } } o.push(P[n - 1]); return o; };
export const RIVER = spline(SP).map(([x, z]) => [x, z, max(-.10, level(z) - .42)]), FALL = { x: 15.8, z: -66.5, y1: 27 };

export const LAKE = { x: -6, z: 146, rx: 62, rz: 27, y: -.10 }, ISLE = null;
const CELL = 3, near = lines => { const g = new Map(); for (const L of lines) for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], s = { a, b }, x0 = min(a[0], b[0]) - 14, x1 = max(a[0], b[0]) + 14, z0 = min(a[1], b[1]) - 14, z1 = max(a[1], b[1]) + 14; for (let x = floor(x0 / CELL); x <= floor(x1 / CELL); x++) for (let z = floor(z0 / CELL); z <= floor(z1 / CELL); z++) { const k = x * 1000 + z; let q = g.get(k); if (!q) g.set(k, q = []); q.push(s); } } const o = [14, 0]; return (x, z) => { let d = 14, y = 0; for (const { a, b } of g.get(floor(x / CELL) * 1000 + floor(z / CELL)) || []) { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), q = len2(x - a[0] - dx * t, z - a[1] - dz * t); if (q < d) { d = q; y = mix(a[2] ?? 0, b[2] ?? 0, t); } } o[0] = d; o[1] = y; return o; }; };
const toRiver = near([RIVER]);
// half as wide as it is: broad and shallow at the ford and where the herd wades beside the bridge
export const breadth = (x, z) => 2.3 + .5 * sin(x * .09 + z * .07) + 2.4 * exp(-(((x - 1) / 9) ** 2) - ((z - 59) / 8) ** 2) + 1.4 * exp(-(((x - 6) / 6) ** 2) - ((z + 13) / 7) ** 2);
export const river = (x, z) => toRiver(x, z)[0] - breadth(x, z), lake = (x, z) => (len2((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) - 1) * 27 + 1.3 * sin(x * .16) + .7 * sin(x * .41 + 2);
// ---- the way the herd takes, and the one people take: over the bridge
export const HERD = spline([[-3, 104], [-3, 90], [-2, 74], [0, 60], [3, 46], [2, 32], [1, 18], [4, 4], [7, -10], [5, -24], [1, -36], [0, -48], [0, -60], [0, -74], [-1, -88], [0, -104], [2, -122], [4, -140]], 2);
export const BRIDGE = { x: -8.6, z: -3.0, ry: .5, len: 9.4, w: 1.9 };
export const PATH = spline([[1, 114], [0, 104], [3, 92], [4, 76], [2, 64], [2, 54], [5, 42], [3, 28], [-2, 14], [-6.6, .8], [-10.6, -6.6], [-8, -16], [-3, -28], [-1, -40], [-2, -52], [-2, -66], [-2, -80], [-2, -94], [-1, -108], [1, -124], [3, -142]], 2);
const toPath = near([PATH]); export const way = (x, z) => toPath(x, z)[0];
const toHerd = near([HERD]); export const herd = (x, z) => toHerd(x, z)[0];
export const NARROW = { x: 0, z: -58 }, HIGH = { x: 0, z: -146, r: 30 }, STONE = { x: 0.2, z: -56, top: .55 };
export function height(x, z) {
  const c = line(MID, z), w = wide(z), s = line(SIDE, z), v = x - c, a = abs(v), nar = sm((-34 - z) / 10) * sm((z + 88) / 12); let h = level(z); const edge = w + (2.6 * sin(z * .11 + (v > 0 ? 2 : 0)) + 1.5 * sin(z * .27 + v * .05)) * (1 - .55 * nar), t = (a - edge) / s;
  h += (line(TALL, z) * sm(t) + 9 * sm((a - edge - s) / 60)) + nar * (1.6 * sin(z * .9 + v * .4) + 1.2 * sin(z * .43 + a * .7)) * sm(t * 2) * (1 - sm(t - .7)); const calm = .30 + .70 * sm((min(way(x, z), herd(x, z)) - 2) / 6);
  h += ((.75 * sin(x * .055 + 1) * sin(z * .046 + 2) + .36 * sin(x * .13 + z * .06) * sin(z * .14 - x * .05)) * (1 - nar) + .10 * sin(x * .52 + 1.3) * sin(z * .57)) * calm * (1 + 1.5 * sm(t)); const hi = 1 - sm((len2(x - HIGH.x, z - HIGH.z) - 24) / 16); if (hi) h = mix(h, 15.5 + .25 * sin(x * .12) * sin(z * .1), hi * .85);
  const [d, y] = toRiver(x, z), W = breadth(x, z); if (d < W + 5) { const k = sm((d - W * .5) / (W * .5 + 3)); h = mix(y - .58, max(h, y + .16), k); if (d > W && h < y + .1) h = y + .1; } const p = lake(x, z); if (p < 8) { const k = sm((p + 9) / 15); h = mix(LAKE.y - 2.6, max(h, LAKE.y + .10), k); }
  return h;
}
// water: how high it stands here and how deep it is. null: none
export function water(x, z) { if (lake(x, z) < 1) { const h = height(x, z); return h < LAKE.y ? { y: LAKE.y, d: LAKE.y - h } : null; } const [d, y] = toRiver(x, z); if (d > breadth(x, z) + .7) return null; const h = height(x, z); return h < y ? { y, d: y - h } : null; }
export const wet = (x, z) => lake(x, z) < .5 || river(x, z) < .4;
export const ground = (x, z) => wet(x, z) ? 'water' : river(x, z) < 1.4 ? 'gravel' : way(x, z) < .9 ? 'sand' : 'grass';
// along a line of points: where one is after s metres, and which way it goes there
export const along = L => { const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + len2(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const len = S.at(-1); return { len, S, at(s, o = {}) { let i = 0, j = L.length - 2; const q = max(0, min(len, s)); while (i < j) { const m = (i + j + 1) >> 1; if (S[m] <= q) i = m; else j = m - 1; } const a = L[i], b = L[i + 1], l = S[i + 1] - S[i] || 1, t = (q - S[i]) / l; o.x = mix(a[0], b[0], t); o.z = mix(a[1], b[1], t); const c = L[max(0, i - 1)], e = L[min(L.length - 1, i + 2)]; o.ry = Math.atan2(e[0] - c[0], e[1] - c[1]); if (s > len) { o.x += sin(o.ry) * (s - len); o.z += cos(o.ry) * (s - len); } if (s < 0) { o.x += sin(o.ry) * s; o.z += cos(o.ry) * s; } return o; }, near(x, z) { let b = 0, d = 1e9; for (let i = 0; i < L.length; i++) { const q = len2(L[i][0] - x, L[i][1] - z); if (q < d) { d = q; b = S[i]; } } return b; } }; };
export const TRACK = along(HERD); void cos; void PI;
