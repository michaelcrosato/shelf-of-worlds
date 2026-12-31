// The lie of the painted valley: how high the paper stands, where the river runs, and where everything is. x goes from the paper's edge in the west (where you start) to the pass in the east.
import { random as chance } from '../../engine/gfx/geo.js';
const { sin, cos, max, min, abs, hypot, floor, PI } = Math;
export const sm = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const X0 = -132, Z0 = -100, NX = 264, NZ = 200, BOUNDS = [-122, -90, 122.5, 90], START = [-98, -3, PI * .5 + .17];
const h2 = (i, j) => { const s = sin(i * 127.1 + j * 311.7) * 43758.5453; return s - floor(s); };
export const noise = (x, z) => { const i = floor(x), j = floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v); };

// ---- the pigments: what is in the five pots, and clean water. Colours as they look on paper
export const POTS = [
  { id: 'water', name: 'Clean water', c: [.93, .95, .96] },
  { id: 'blue', name: 'Blue', c: [.16, .44, .74] }, { id: 'yellow', name: 'Yellow', c: [.97, .74, .16] }, { id: 'red', name: 'Red', c: [.84, .24, .17] }, { id: 'green', name: 'Green', c: [.35, .57, .20] }, { id: 'ink', name: 'Ink', c: [.17, .17, .26] }
];
export const C = Object.fromEntries(POTS.map(p => [p.id, p.c]));

// ---- water. The river's middle line with the height of its water, below the fall and above it
export const RIVER = [[84, -20, 5.9], [75, -17, 5.5], [61, -8, 4.9], [46, 3, 4.1], [30, 9, 3.4], [14, 6, 2.7], [-4, -1, 1.9], [-20, 1, 1.0], [-31, 8, .25], [-40, 12, 0]];
export const BROOK = [[121, -20, 31.6], [112, -19, 31.2], [107.5, -18, 31], [104.6, -18, 21.6], [97, -17, 21.1], [87.4, -20, 20.8]];
export const LAKE = { x: -56, z: 13, rx: 26, rz: 19, y: 0 }, FALL = { x: 85.4, z: -20, y0: 5.9, y1: 20.8 }, FALL2 = { x: 106, z: -18, y0: 21.6, y1: 31 };
const along = (L, x, z) => { let b = 1e9, y = 0, t = 0; for (let i = 1; i < L.length; i++) { const a = L[i - 1], c = L[i], dx = c[0] - a[0], dz = c[1] - a[1], k = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = hypot(x - a[0] - dx * k, z - a[1] - dz * k); if (d < b) { b = d; y = a[2] + (c[2] - a[2]) * k; t = i - 1 + k; } } return [b, y, t]; };
export const river = (x, z) => along(RIVER, x, z), brook = (x, z) => along(BROOK, x, z), lakeAt = (x, z) => hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) + .10 * (noise(x * .11, z * .11) - .5);
export const wideAt = t => 2.6 + .9 * sin(t * 2.1) + .9 * sm(6, 9, t);

// ---- places
export const TREE = { x: 10, z: -46 }, MILL = { x: 47, z: 55, ry: -2.5 }, BRIDGE = { x: 14.3, z: 6, ry: .22, len: 13 }, JETTY = { x: -79, z: 12 }, IVY = { x: 85.2, z: -47.5 }, CLOUD = { x: 104.7, z: 6, r: 3.3 }, SMUDGE = { x: 114.5, z: 4 };
export const SAILOR = { x: -85.4, z: 9.2, ry: 1.3 }, CHILD = { x: 26, z: 31, ry: -2 }, BAKER = { x: -9.5, z: 32.5, ry: 2.6 }, GARDENER = { x: 45, z: -43, ry: -1.6 };
// the houses of the village: x, z, turn, width, depth, height to the eaves, wall, roof, how crooked. The first is the bakery
const W1 = [.95, .86, .70], W2 = [.90, .77, .62], W3 = [.86, .84, .82], W4 = [.93, .80, .74], R1 = [.76, .30, .20], R2 = [.84, .42, .20], R3 = [.55, .30, .32], R4 = [.40, .44, .56];
export const HOUSES = [
  { x: -13.5, z: 38.5, ry: 2.75, w: 7.2, d: 6, h: 4, wall: W1, roof: R1, k: 1, bake: 1 }, { x: 2, z: 47, ry: 3.0, w: 6, d: 5.4, h: 5.2, wall: W4, roof: R2, k: -.8 }, { x: -2.4, z: 28.5, ry: -.1, w: 5.4, d: 5, h: 3.6, wall: W2, roof: R3, k: .7 }, { x: 11.5, z: 43, ry: -2.3, w: 5.6, d: 5.4, h: 4.4, wall: W3, roof: R1, k: 1.1 },
  { x: 13, z: 30.5, ry: -1.2, w: 5, d: 4.8, h: 3.4, wall: W1, roof: R4, k: -1 }, { x: -24, z: 34, ry: 1.9, w: 5.6, d: 5, h: 3.6, wall: W4, roof: R2, k: .9 }, { x: -22, z: 47, ry: 2.5, w: 6.2, d: 5.2, h: 4.6, wall: W2, roof: R1, k: -.7 }, { x: -9, z: 54, ry: 3.1, w: 5.2, d: 5, h: 5.6, wall: W1, roof: R3, k: 1.2 },
  { x: 6, z: 58, ry: -2.8, w: 5.6, d: 5.2, h: 3.8, wall: W3, roof: R2, k: -.9 }, { x: 21, z: 50, ry: -2.0, w: 5, d: 5, h: 3.5, wall: W2, roof: R1, k: .8 }, { x: -37, z: 40, ry: 1.7, w: 5, d: 4.6, h: 3.2, wall: W3, roof: R4, k: 1 }, { x: 40, z: -30, ry: -.7, w: 5.4, d: 5, h: 3.4, wall: W1, roof: R2, k: -.8 }
];
// ways people have worn: a list of lines
export const WAYS = [
  [[-112, -4], [-98, -3], [-90, 1], [-87.4, 8], [-86.6, 16], [-81, 31], [-58, 41.5], [-40, 34], [-26, 40], [-14, 32], [0, 36], [12, 37], [16, 24], [17.6, 13]], [[11, -1], [6, -14], [2, -26], [8, -38]], [[11, -1], [26, -14], [38, -36], [47, -46], [58, -50], [70, -51], [82, -47]], [[0, 36], [-2, 50], [12, 52], [30, 50], [42, 52]], [[12, 37], [28, 32], [38, 42], [42, 52]],
  [[89, -46], [93, -30], [96, -8], [100, 4]], [[110, 4], [114, 4], [121, 2]]
];
const wayD = (x, z) => { let b = 1e9; for (const L of WAYS) for (let i = 1; i < L.length; i++) { const a = L[i - 1], c = L[i], dx = c[0] - a[0], dz = c[1] - a[1], k = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = hypot(x - a[0] - dx * k, z - a[1] - dz * k); if (d < b) b = d; } return b; };

// ---- the ground, worked out once on a grid of a metre and read back from there
function raw(x, z) {
  const [d, wy, t] = river(x, z), n1 = noise(x * .045 + 3, z * .045), n2 = noise(x * .13, z * .13 + 9), west = sm(-117, -96, x), up = sm(84.2, 87.4, x + 1.6 * (n2 - .5)), top = sm(105.4, 107.8, x + 1.2 * (n2 - .5));
  let h = mix(1.0, 7.0, sm(-40, 84, x)); const side = x < -40 ? abs(z - 12) : d; h += (3.0 * sm(8, 34, side) + 21 * sm(44, 104, side) ** 1.3) * (.55 + .45 * sm(-60, 0, x)) + 3.4 * (n1 - .5) * sm(6, 30, side) + .7 * (n2 - .5) * sm(5, 16, side);
  { const e = hypot((x + 99) / 15, (z + 4) / 27); h += 8.6 * sm(1.25, .25, e); }                      // the bluff where you start
  { const r = hypot(x - TREE.x, z - TREE.z); h = mix(h, 17.2 - r * r * .006, sm(31, 6, r)); }                          // the hill of the great tree
  { const r = hypot(x - MILL.x, z - MILL.z); h = mix(h, 14.6 - r * r * .004, sm(27, 6, r)); }                          // the mill
  { const r = hypot((x + 3) / 1.35, z - 42); h = mix(h, 4.6 + .03 * (z - 42), sm(25, 13, r) * .96); }                 // the village green
  { const w = sm(-80, -70, z) * sm(-30, -38, z) * sm(46, 50, x) * sm(92, 86, x), k = (x - 49) / 7.2 + .10 * sin(z * .13), s = floor(k), f = k - s, ramp = sm(3.4, 1.8, abs(z + 50.5)); h = mix(h, 6.2 + 1.7 * (s + mix(sm(.86, 1, f), f, ramp)), w); }   // the terraces of the orchard, with a ramp through them
  if (up > 0) { let u = 21.2 + 1.6 * (n1 - .5) + 9.8 * top + .5 * (n2 - .5); u += 32 * sm(24, 4, hypot((x - 113) / 1.2, z + 48)) + 30 * sm(27, 4, hypot((x - 116) / 1.1, z - 43)) + 16 * sm(24, 4, hypot(x - 95, z - 60)) + 14 * sm(24, 4, hypot(x - 94, z + 78)) + 8 * sm(62, 84, abs(z - 3)); { const q = x * .11 + z * .05, c = abs(noise(q, z * .12 - x * .03) - .5) * 2, e = abs(noise(q * 2.3 + 7, z * .27) - .5) * 2, pk = sm(26, 44, u); u += pk * (15 * (.45 - c) + 6 * (.45 - e)); } const [bd, by] = brook(x, z); u = mix(by - .8, u, sm(.9, 3.0, bd)); h = mix(h, u, up); }   // above the cliff: the high meadow, the snow and the pass
  else { const w = wideAt(t); h = mix(min(h, wy - 1.05), h, sm(w * .55, w * 1.7, d)); }
  { const l = lakeAt(x, z); if (l < 1.5) h = mix(min(h, -1.7 + 1.3 * sm(.45, .98, l)), h, sm(.93, 1.32, l)); }
  h = mix(.35 + .12 * (n2 - .5), h, west); return h - .25 * sm(1.6, .5, wayD(x, z)) * (d > 6 ? 1 : 0);
}
let G = null; const g1 = NX + 1;
export function form() { if (G) return G; G = new Float32Array(g1 * (NZ + 1)); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) G[j * g1 + i] = raw(X0 + i, Z0 + j); return G; }
export function height(x, z) { const g = G || form(), u = max(0, min(NX - .001, x - X0)), v = max(0, min(NZ - .001, z - Z0)), i = floor(u), j = floor(v), a = u - i, b = v - j, k = j * g1 + i; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + g1] * (1 - a) + g[k + g1 + 1] * a) * b; }
export const slope = (x, z) => [height(x + .6, z) - height(x - .6, z), height(x, z + .6) - height(x, z - .6)].map(v => v / 1.2);
export const way = (x, z) => wayD(x, z);
// is there a bed for water here, and how high does it stand once it is painted
export function bed(x, z) { if (lakeAt(x, z) < 1.12 && height(x, z) < .02) return 0; if (x < 86.5) { const [d, y] = river(x, z); if (d < 5 && height(x, z) < y - .02) return y; } else { const [d, y] = brook(x, z); if (d < 3 && height(x, z) < y - .02) return y; } return null; }

// ---- where the trees stand
export function trees() {
  const R = chance(41), L = [], ok = (x, z, r) => way(x, z) > 2.2 && river(x, z)[0] > 5.5 && lakeAt(x, z) > 1.28 && HOUSES.every(h => hypot(h.x - x, h.z - z) > 6.2) && hypot(x - TREE.x, z - TREE.z) > 13 && hypot(x - MILL.x, z - MILL.z) > 9 && L.every(q => hypot(q.x - x, q.z - z) > r) && hypot(x - START[0], z - START[1]) > 7;
  const put = (x, z, kind, s) => { const [a, b] = slope(x, z); if (hypot(a, b) > .75) return; L.push({ x, z, y: height(x, z) - .1, kind, s, ry: R(0, 6.3) }); };
  for (let k = 0; k < 7; k++) for (let i = 0; i < 4; i++) { const x = 52 + i * 7.2 + 1.2, z = -76 + k * 6.4; if (abs(z + 50.5) > 3.4 && way(x, z) > 2) put(x, z, 'fruit', R(.85, 1.1)); }                 // the orchard, in rows
  for (const [cx, cz, r, n, kind] of [[-88, -30, 17, 14, 'round'], [-84, 42, 15, 10, 'poplar'], [-60, -28, 22, 16, 'round'], [-34, -38, 20, 15, 'round'], [-14, -22, 12, 5, 'poplar'], [-52, 58, 24, 17, 'round'], [-28, 70, 20, 13, 'fir'], [10, 74, 20, 12, 'round'], [30, 22, 8, 3, 'poplar'], [62, 36, 17, 12, 'round'], [66, 70, 18, 13, 'fir'], [36, -70, 18, 12, 'fir'], [30, -12, 8, 4, 'round'], [58, 12, 9, 5, 'poplar'], [94, 28, 12, 9, 'fir'], [93, -62, 8, 6, 'fir'], [-104, 26, 8, 4, 'poplar'], [-10, -76, 16, 9, 'fir'], [72, 6, 8, 5, 'round'], [-108, -44, 12, 7, 'round']])
    for (let i = 0, c = 0; i < n * 9 && c < n; i++) { const a = R(0, 6.3), q = r * Math.sqrt(R()), x = cx + cos(a) * q, z = cz + sin(a) * q; if (abs(x) < 118 && abs(z) < 92 && ok(x, z, kind === 'poplar' ? 2.6 : 4)) { put(x, z, kind, R(.8, 1.3)); c++; } }
  return L;
}
export const ground = (x, z) => height(x, z) > 20.5 && x > 86 ? 'snow' : way(x, z) < 1.2 ? 'gravel' : 'grass';
export const MAP = { org: [X0, Z0], size: [NX, NZ], cell: 3, hres: 512 };
// ---- the colour every place would have had, and the places that come alive together
export function tone(x, z) {
  if (bed(x, z) !== null) return C.blue; const n = noise(x * .055 + 5, z * .055), q = noise(x * .19, z * .19 + 4), c = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t); if (x > 84) return c([.60, .68, .84], [.50, .58, .78], q);
  let g = c([.33, .56, .21], [.60, .66, .24], sm(.30, .75, n * .7 + q * .3)); g = c(g, C.yellow, sm(30, 20, hypot(x - 46, z - 52)) * sm(.15, .45, q + .25)); g = c(g, [.86, .74, .46], sm(27, 17, hypot((x + 3) / 1.2, z - 42)) * .85); if (q > .66 && hypot(x + 6, z - 36) < 42 && hypot(x + 3, z - 42) > 13) g = c.length ? [.84, .30, .20] : g; g = c(g, [.44, .66, .30], sm(8, 3, x < 86 ? river(x, z)[0] - 4 : 99) * .6); return g;
}
const rag = (x, z) => 7 * (noise(x * .11, z * .11 + 40) - .5) + 4 * (noise(x * .37, z * .37) - .5);
export const ZONES = {
  start: { from: [-104, -4], box: [-128, -46, -70, 34], in: (x, z) => sm(27, 22, hypot((x + 102) / 1.1, z + 3) + rag(x, z)) },
  lake: { from: [LAKE.x, LAKE.z], box: [-100, -34, 90, 48], in: (x, z) => bed(x, z) !== null ? 1 : max(sm(1.75, 1.45, lakeAt(x, z) + rag(x, z) * .035), x < 88 ? sm(12, 8, river(x, z)[0] + rag(x, z) * .8) : 0) },
  mill: { from: [47, 50], box: [8, 14, 84, 90], in: (x, z) => sm(34, 29, hypot(x - 44, z - 50) + rag(x, z)) },
  village: { from: [-9, 34], box: [-50, 12, 36, 78], in: (x, z) => sm(33, 28, hypot((x + 5) / 1.15, z - 42) + rag(x, z)) },
  orchard: { from: [47, -46], box: [-24, -92, 87, -8], in: (x, z) => max(sm(36, 31, hypot(x - TREE.x, z - TREE.z) + rag(x, z)), sm(42, 38, abs(x - 64) + rag(x, z) * .6) * sm(-20, -26, z + rag(x, z) * .7)) * sm(84.4, 83, x) },
  high: { from: [114, 4], box: [82, -98, 131, 98], in: (x, z) => sm(83, 85, x) },
  all: { from: [TREE.x, TREE.z] }
};
// five corners of the map that nobody can walk to: what the five parts of the bird take their colour from
export const FEATHER = [0, 1, 2, 3, 4].map(i => [130.5, -98 + i * 3]);
