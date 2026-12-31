// The lie of the land. x runs east (0 is the middle of the avenue), z runs south. Distances in metres.
//   x -14 .. -9.5 pavement by the houses | -9.5 .. 3.5 the avenue | 3.5 .. 9 pavement by the park | 9 and on, the park
//   z 78 .. 90 the cross street along the park's south side
import { len2 } from '../../engine/fast.js';
const { sin, cos, max, min, abs, hypot, PI, exp, floor } = Math, sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
export const MAP = { org: [-36, -106], size: [152, 204] }, BOUNDS = [-14, -97, 108, 94];
export const ROAD = [-9.5, 3.5], WALK_W = -14, WALL = 9, CROSS = [78, 90], WATER = -.62;
export const GATES = [[-30, 5.2], [40, 6.4]], FOUNTAIN = [62, -18], STAND = [62, 58], ROCK = [88, 20], BRIDGE = { x: 52, z0: -45.5, z1: -70.5, w: 4.2, rise: 2.15 }, DOCK = [73, -31.5];
const LAKE = [[77, -53, 27, 21], [50, -58, 15, 9.5], [36, -60, 9, 6.5]];
// how far from the shore: under 0 is water
export function shore(x, z) { let s = 0; const k = .55; for (let i = 0; i < LAKE.length; i++) { const L = LAKE[i], r = L[2], q = L[3], u = (x - L[0]) / r, v = (z - L[1]) / q, d = (Math.sqrt(u * u + v * v) - 1) * min(r, q); s += exp(-d * k); } return -Math.log(s) / k + .55 * sin(x * .31 + z * .23) + .35 * sin(x * .13 - z * .41); }
// the same, for painting and shaping the ground: anywhere well away from the lake is just 'far' (9)
export const lakeside = (x, z) => x < 14 || x > 117 || z < -87 || z > -19 ? 9 : shore(x, z);
// paths: [width, points]. kind h: laid with paving, a: smooth tar
const bend = (p, n = 6) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, q = e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3); o.push([q(0), q(1)]); } } o.push(p.at(-1)); return o; };
export const PATHS = [
  { w: 7.6, k: 'h', p: [[62, 48], [62, -8]] },
  { w: 3.4, k: 'a', p: bend([[9, 40], [18, 39], [28, 32], [38, 20], [48, 4], [56, -8]]) },
  { w: 3.4, k: 'a', p: bend([[13, 71], [22, 66], [34, 64], [46, 58], [54, 58]]) },
  { w: 3.2, k: 'a', p: bend([[9, -30], [18, -32], [26, -40], [27, -56], [26, -72], [36, -82], [52, -84], [70, -86], [88, -84], [104, -74]]) },
  { w: 2.8, k: 'a', p: bend([[56, -26], [51, -32], [50, -39], [52, -45]]) },
  { w: 2.8, k: 'a', p: bend([[52, -70.5], [52, -76], [54, -84]]) },
  { w: 2.8, k: 'a', p: bend([[18, 39], [20, 22], [19, 4], [20, -14], [19, -32]]) },
  { w: 3.0, k: 'a', p: bend([[70, 58], [82, 56], [94, 46], [100, 30], [98, 8], [92, -10], [82, -20], [70, -22]]) },
  { w: 2.4, k: 'a', p: bend([[22, 66], [22, 52], [19, 40]]) },
  { w: 2.6, k: 'a', p: bend([[62, 66], [62, 74]], 1) },
  { w: 2.4, k: 'a', p: bend([[72, -25], [73, -29]], 1) },
  { w: 3.0, k: 'a', p: bend([[104, -74], [105, -40], [102, -18], [92, -10]]) }
];
const ROUND = [[FOUNTAIN[0], FOUNTAIN[1], 13.5, 'h'], [STAND[0], STAND[1], 9.6, 'h'], [11.5, 71.5, 4.6, 'h']];
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); const u = x - a[0] - dx * t, v = z - a[1] - dz * t; return Math.sqrt(u * u + v * v); };
const boxes = PATHS.map(q => q.p.reduce((b, p) => [min(b[0], p[0]), min(b[1], p[1]), max(b[2], p[0]), max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]));
// how far outside the nearest path or square, and what it is laid with
// (asked about a million times while the ground is painted, so each 4 m square of the park knows which pieces of path are near it)
const NEARBY = new Map(), pieces = (i, j) => { const q = i * 4096 + j; let L = NEARBY.get(q); if (L) return L; L = []; const cx = (i - 512) * 4 + 2, cz = (j - 512) * 4 + 2; PATHS.forEach(p => { for (let n = 1; n < p.p.length; n++) if (seg(cx, cz, p.p[n - 1], p.p[n]) - p.w / 2 < 6 + 2.9) L.push([p.p[n - 1], p.p[n], p.w / 2, p.k]); }); NEARBY.set(q, L); return L; };
export function path(x, z, reach = 6) { let d = reach, k = ''; if (reach > 6) { PATHS.forEach((q, i) => { const b = boxes[i], e = reach + q.w / 2; if (x < b[0] - e || x > b[2] + e || z < b[1] - e || z > b[3] + e) return; for (let j = 1; j < q.p.length; j++) { const v = seg(x, z, q.p[j - 1], q.p[j]) - q.w / 2; if (v < d) { d = v; k = q.k; } } }); } else for (const q of pieces(Math.floor(x / 4) + 512, Math.floor(z / 4) + 512)) { const v = seg(x, z, q[0], q[1]) - q[2]; if (v < d) { d = v; k = q[3]; } } for (const [a, b, r, h] of ROUND) { const v = len2(x - a, z - b) - r; if (v < d + (h === 'h' ? .02 : 0)) { d = v; k = h; } } return [d, k]; }
const FLAT = [[62, -18, 17, .75, 9], [62, 58, 13, .62, 9], [62, 20, 9, .72, 8], [62, 36, 9, .70, 8], [62, 6, 9, .75, 8], [62, 46, 9, .66, 8], [34, 6, 13, .55, 12], [52, -45, 3, .35, 6], [52, -71, 3, .35, 6], [73, -28, 3, .10, 5]];
// old grey rock that ice has worn into steps: beds of stone, tipped a little, each with a ledge on top and a broken edge. bed: how far up in its bed a place is, and which bed
// joints run down through it too, so that it breaks into blocks
const BED = .74, block = (x, z) => { const u = floor((x * .86 + z * .5) / 1.9 + .22 * sin(z * .8)), v = floor((z * .86 - x * .5) / 2.5 + .2 * sin(x * .7)), h = sin(u * 12.99 + v * 78.23) * 43758.5; return h - floor(h); }, dip = (x, z) => .30 * block(x, z) + .075 * (x - ROCK[0]) - .05 * (z - ROCK[1]) + .16 * sin(x * .9 + z * .4) + .10 * sin(z * 1.7 - x * .6);
const hump = (x, z) => { const d = len2((x - ROCK[0]) / 9.5, (z - ROCK[1]) / 7.5); if (d > 1.05) return 0; const s = 3.3 * sm((1 - d) * 1.5), st = .16 * sin(x * 1.1 + z * .5) * sin(z * 1.3 - x * .3); return max(0, s + st * min(1, s)); };
export const bed = (x, z) => { const q = (hump(x, z) + dip(x, z)) / BED + 20, f = floor(q); return [q - f, f]; };
export function rock(x, z) { const h = hump(x, z); if (h < .05) return h; const [r, f] = bed(x, z), t = (f - 20 + sm((r - .70) / .24)) * BED - dip(x, z); return max(.02, h + (t - h) * .88 * sm((h - .05) / .5)); }
function land(x, z) {
  const e = sm(min((x - WALL) / 10, (74.5 - z) / 10, 1)); let h = 1.05 + .75 * sin(x * .083 + .6) * sin(z * .068 + 1.1) + .42 * sin(x * .17 + z * .11) + .30 * sin(x * .06 - z * .13 + 2); h = .14 + (max(.1, h) - .14) * e; for (const [a, b, r, y, s] of FLAT) { const k = 1 - sm((len2(x - a, z - b) - r) / s); h += (y - h) * k; }
  const d = lakeside(x, z); if (d < 7) { const k = 1 - sm((d - .4) / 6.6); h += ((WATER + .34) - h) * k; if (d < .6) h = min(h, WATER + .34 - (0.6 - d) * .42); h = max(h, -2.4); } return h;
}
// the grid keeps asking about one place cheap
const G = { n: 0 }; const CELL = .5; { const [x0, z0] = MAP.org, [w, d] = MAP.size; G.x = x0; G.z = z0; G.w = Math.ceil(w / CELL) + 2; G.h = Math.ceil(d / CELL) + 2; G.a = null; }
const cached = (x, z) => { if (!G.a) { G.a = new Float32Array(G.w * G.h); for (let j = 0; j < G.h; j++) for (let i = 0; i < G.w; i++) { const X = G.x + i * CELL, Z = G.z + j * CELL; G.a[j * G.w + i] = X > 8 && Z < 76 ? land(X, Z) : .14; } } const u = max(0, min(G.w - 1.001, (x - G.x) / CELL)), v = max(0, min(G.h - 1.001, (z - G.z) / CELL)), i = u | 0, j = v | 0, f = u - i, g = v - j, a = G.a, q = j * G.w + i; return (a[q] * (1 - f) + a[q + 1] * f) * (1 - g) + (a[q + G.w] * (1 - f) + a[q + G.w + 1] * f) * g; };
export function ground(x, z) { if (z > CROSS[0] && z < CROSS[1]) return 0; if (x < WALL || z > 74.3) return x > ROAD[0] && x < ROAD[1] ? 0 : .14; return cached(x, z); }
export const height = (x, z) => ground(x, z) + (x > 76 && x < 100 && z > 10 && z < 30 ? rock(x, z) : 0);
export function kind(x, z) { if (x < WALL || z > 74) return 'stone'; if (rock(x, z) > .15) return 'stone'; const s = shore(x, z); if (s < .3) return 'water'; const [d] = path(x, z, 1); return d < 0 ? 'stone' : s < 1.4 ? 'gravel' : 'grass'; }
export const bridgeY = z => { const t = (z - BRIDGE.z0) / (BRIDGE.z1 - BRIDGE.z0) * 2 - 1; return .36 + BRIDGE.rise * max(0, 1 - t * t); };
// nets for people on foot
export const NODES = { s0: [6.3, -90], s1: [6.3, -30], s2: [6.3, 40], s3: [6.3, 70], sc: [6.3, 76], w0: [-11.9, -90], w1: [-11.9, -30], w2: [-11.9, 40], w3: [-11.9, 76], p0: [-11.9, 92], p1: [6.3, 92], p2: [58, 92.2], p3: [102, 92.2], n1: [58, 76.2], n2: [102, 76.2], ga: [13, -31], gb: [15, 39.5], gc: [13, 71], a1: [28, 32], a2: [38, 20], a3: [48, 4], a4: [56, -8], m1: [62, 46], m2: [62, 20], m3: [62, -4], t1: [57, -24], b0: [52, -44], b1: [52, -72], n3: [54, -84], n4: [36, -82], n5: [26, -72], n6: [27, -56], n7: [26, -40], n8: [88, -84], n9: [103, -74], c1: [34, 64], c2: [47, 58], e1: [82, 56], e2: [99, 32], e3: [98, 8], e4: [82, -20], e5: [72, -22], e6: [104, -40], v1: [20, 22], v2: [19, 4], v3: [20, -14] };
export { sm, sin, cos, abs, PI };
