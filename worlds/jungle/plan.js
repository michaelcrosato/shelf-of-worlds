// Jungle temple: where everything is. x runs east, z runs south, y up. The river is at 0, the banks at about 10, the top of the temple at 36.
const { sin, cos, max, min, abs, hypot, floor, PI, atan2 } = Math;
export const MAP = { org: [-112, -130], size: [224, 260] }, BOUNDS = [-103, -119, 104, 122], SUN = (() => { const v = [.74, .46, .42], l = hypot(...v); return v.map(q => q / l); })();
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
// (the numbers at the corners are remembered, since the same few are asked for again and again while the land is made)
const HV = new Float64Array(16384), HI = new Int32Array(16384).fill(1 << 30), HJ = new Int32Array(16384);
const h2 = (i, j) => { const k = (i & 127) | (j & 127) << 7; if (HI[k] === i && HJ[k] === j) return HV[k]; const s = sin(i * 127.1 + j * 311.7) * 43758.5453; HI[k] = i; HJ[k] = j; return HV[k] = s - floor(s); };
export const noise = (x, z) => { const i = floor(x), j = floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
export const fbm = (x, z, n = 4) => { let v = 0, a = .5, k = 1; for (let i = 0; i < n; i++) { v += a * noise(x * k + i * 17.3, z * k - i * 9.1); a *= .5; k *= 2.03; } return v / (1 - .5 ** n); };

// ---- the river, from the pool under the great fall to the low east. [x, z, half width]
const RV = [[-82, -36, 12.5], [-79, -20, 11], [-74, -4, 9], [-60, 14, 8.5], [-36, 29, 8.5], [-10, 35, 8], [18, 37, 8], [44, 33, 8.5], [72, 37, 9.5], [112, 48, 11], [150, 60, 13]];
export const RIVER = (() => { const L = [], n = RV.length; for (let i = 0; i < n - 1; i++) { const p = RV[max(0, i - 1)], a = RV[i], b = RV[i + 1], q = RV[min(n - 1, i + 2)]; for (let k = 0; k < 8; k++) { const t = k / 8, u = t * t, w = u * t; L.push([0, 1, 2].map(e => .5 * (2 * a[e] + (b[e] - p[e]) * t + (2 * p[e] - 5 * a[e] + 4 * b[e] - q[e]) * u + (3 * a[e] - p[e] - 3 * b[e] + q[e]) * w))); } } L.push(RV[n - 1]); return L; })();
// how far from the bank (under 0 in the water), how far along (0..1), and which side (1 north, -1 south)
// (only the reaches that can be the nearest are tried: each 8 m square keeps its own short list)
const RS = RIVER.slice(1).map((b, i) => { const a = RIVER[i], dx = b[0] - a[0], dz = b[1] - a[1]; return { i, x: a[0], z: a[1], dx, dz, l: 1 / (dx * dx + dz * dz), w: a[2], dw: b[2] - a[2] }; }), RC = new Map();
const reach = (s, x, z) => { const t = clamp(((x - s.x) * s.dx + (z - s.z) * s.dz) * s.l), u = x - s.x - s.dx * t, v = z - s.z - s.dz * t; return Math.sqrt(u * u + v * v) - s.w - s.dw * t; };
// rv: the same without a new list for every question: how far, how far along and which side are left in RQ
const RQ = new Float64Array(3); function rv(x, z) {
  const ci = floor(x / 8), cj = floor(z / 8), key = ci * 4096 + cj; let L = RC.get(key); if (!L) { const D = RS.map(s => reach(s, ci * 8 + 4, cj * 8 + 4)), m = min(...D) + 14; RC.set(key, L = RS.filter((s, i) => D[i] <= m)); }
  let d = 1e9, s = null; for (let i = 0; i < L.length; i++) { const e = reach(L[i], x, z); if (e < d) { d = e; s = L[i]; } }
  const t = clamp(((x - s.x) * s.dx + (z - s.z) * s.dz) * s.l); RQ[0] = d; RQ[1] = (s.i + t) / RS.length; RQ[2] = (x - s.x - s.dx * t) * s.dz - (z - s.z - s.dz * t) * s.dx > 0 ? 1 : -1; rv.t = t; return s;
}
export const river = (x, z) => { const s = rv(x, z); return [RQ[0], RQ[1], RQ[2], s.w + s.dw * rv.t, s.dx, s.dz]; };
export const bank = (x, z) => { rv(x, z); return RQ[0]; };
export const DEEP = 2.6;

// ---- the temple: four steps, each a little further in. Its middle, the foot, and half width, half depth, top of each step
export const T = { x: 0, z: -34, y: 10 }, STEPS = [[30, 27, 16.5], [23, 20.5, 23], [16, 14, 29.5], [8.5, 8.5, 35]];
export const step = i => { const [w, d, y] = STEPS[i]; return { x0: T.x - w, x1: T.x + w, z0: T.z - d, z1: T.z + d, y1: y, y0: i ? STEPS[i - 1][2] : T.y }; };
export const STAIR = { x: 0, w: 8.4, z0: -7, z1: 4 }; // the great stair up the front to the first step
export const HALL = { x0: -13, x1: 20.5, z0: -47, z1: -21, y0: 10, y1: 21 }, HOLE = { x: 19.2, z: -24.6, r: 1.7 }, DOOR = { x: -19, w: 3.4, h: 3.8 };
export const PASS = [[-20.7, -17.3, -29.4, -5], [-20.7, -12, -32.8, -29.4]]; // the dark way in: rectangles [x0, x1, z0, z1]
export const COURT = { x0: -57, x1: -37, z0: -29, z1: -7, y: 7 }, // the sunken court of water
  WELL = { x: -47, z: -18, w: 1.7, bed: 2.6, low: 3.2, high: 7.05 }, // the shaft in the court of water, and where the floating stone lies and rises to
  YARD = { x0: 38, x1: 60, z0: -28, z1: -6, y: 10 }, // the court of the stone
  PLAZA = { x0: -26, x1: 26, z0: -7, z1: 16 };
// ---- the hanging garden: from the second step west to a ledge beside the great fall
export const ISLES = [[-36.4, -53.2, 2.1, 22.2], [-50.6, -55.8, 2.1, 21.6]], LEDGE = { x: -68, z: -56, r: 5.2, y: 22 };
export const CLIFF = { west: -92, north: -93 }, FALL = { x: -88.2, z: -36, w: 8.5, y: 43, ledge: 4.4 }, // half width of the great fall, its lip, the path behind it
  FALLS = [[-34, -91.4, 2.6, 40], [31, -91.8, 3.6, 41], [52, -90.4, 1.5, 39], [-89.5, 14, 2.2, 34]]; // small ones: x, z, half width, lip
// ---- ways over the gorge and up in the trees
export const BRIDGE = { x: 4, z0: 23.2, z1: 50.6, y0: 11.05, y1: 11.05, sag: 1.6, w: 2.0 };
export const bridgeY = z => { const t = clamp((z - BRIDGE.z0) / (BRIDGE.z1 - BRIDGE.z0)); return lerp(BRIDGE.y0, BRIDGE.y1, t) - BRIDGE.sag * 4 * t * (1 - t); };
export const LOG = { a: [24.5, 97.5, 10.9], b: [51.6, 87.0, 19.6], r: 1.25 };                       // a fallen giant you can walk up
export const NEST = { x: 58.5, z: 84, r: 2.7, y: 19.6, deck: 7.0 }, TB = { x: 63, z: 57, r: 2.2, y: 20.6, deck: 6.8 }, TC = { x: 41.5, z: 58.5, r: 2.0, y: 20.0, deck: 4.8 }, TD = { x: 23.5, z: 63.5, r: 1.9, y: 19.2, deck: 4.6 };
export const BOUGH = { a: [57.2, 77.4, 19.7], b: [60.4, 62.2, 20.6], w: 1.3 }, ROPE = { a: [36.9, 59.6, 20.0], b: [28.0, 62.4, 19.2], sag: .7, w: 1.5 };
export const SLIDE = { a: [20.0, 60.6, 19.0], b: [7.4, 53.6, 11.7], w: 1.9 }, SLIDE2 = { a: [-69.5, -50.8, 21.9], b: [-74.5, -27.4, 1.6], w: 2.0 };
// vines to swing on: x, z, the bough they hang from, how long, and their name
export const VINES = [[51.9, 57.6, 33.4, 13.7, 'run'], [-29.6, -52.4, 35.0, 12.9, 'g1'], [-43.6, -54.4, 34.8, 13.4, 'g2'], [-57.0, -55.6, 34.6, 13.4, 'g3'], [27, 11, 22.4, 10.8, 'play'], [-13.5, 79, 23.2, 10.7, 'first'], [-17.5, 24.4, 19, 9.6, 'river']].map(([x, z, y, len, id]) => ({ x, z, y, len, id }));

// ---- where the ground is trodden
export const PATHS = [[[6, 112], [5, 98], [8, 84], [6, 70], [3.6, 60], [4, 49]], [[7, 92], [15, 96], [25, 97.6]], [[4, 19], [2, 12], [0, 5]], [[0, 11], [-18, 10], [-30, 2], [-33, -9], [-33, -20]], [[-33, 0], [-46, 1], [-60, -4]], [[2, 11], [22, 8], [36, 0], [44, -4]], [[35, 0], [35, -34], [30, -66], [0, -70], [-33, -66], [-34, -34], [-33, -14]], [[4, 52], [-14, 56], [-26, 50], [-34, 41]], [[8, 84], [28, 82], [46, 80], [60, 74]], [[-34, -62], [-52, -66], [-70, -62]], [[-40, 12], [-34, 5], [-28, 2]]];
// (each 8 m square keeps the few stretches that can be the nearest)
const PS = PATHS.flatMap(P => P.slice(1).map((c, i) => { const a = P[i], dx = c[0] - a[0], dz = c[1] - a[1]; return { x: a[0], z: a[1], dx, dz, l: dx * dx + dz * dz }; })), PC = new Map();
const pd = (s, x, z) => { const t = clamp(((x - s.x) * s.dx + (z - s.z) * s.dz) / s.l), u = x - s.x - s.dx * t, v = z - s.z - s.dz * t; return u * u + v * v; };
export const path = (x, z) => {
  const ci = floor(x / 8), cj = floor(z / 8), key = ci * 4096 + cj; let L = PC.get(key); if (!L) { const D = PS.map(s => Math.sqrt(pd(s, ci * 8 + 4, cj * 8 + 4))), m = min(...D) + 12; PC.set(key, L = PS.filter((s, i) => D[i] <= m)); }
  let b = 1e18; for (let i = 0; i < L.length; i++) { const e = pd(L[i], x, z); if (e < b) b = e; } return Math.sqrt(b);
};
// easy ways down to the water, one on each bank, and the way behind the great fall: [from, to, half width]
const RAMPS = [[[-54, 21, -.7], [-33, 4, 10], 3.2], [[-34, 40.5, -.7], [-15, 57, 11], 3.2], [[-72, -61, 10], [-90, -56, 4.5], 3.0], [[-92.5, -54, 4.4], [-92.5, -17, 4.4], 3.3], [[-91.5, -17, 4.4], [-88, -4, .3], 3.0], [[-70, -8, -.8], [-60, -2, 7.5], 3.0], [[-60, -2, 7.5], [-52, 2, 10], 3.0]];
const inR = (x, z, r, p = 0) => max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1) - p; // how far outside a rectangle
// the foot of the two great walls
export const westX = z => CLIFF.west + 5 * (noise(z * .07, 3) - .5) * smooth(9, 20, abs(z - FALL.z)), northZ = x => CLIFF.north + 7 * (noise(x * .06, 9) - .5);
// ---- the height of the ground
const LEVEL = { x0: -36, x1: 62, z0: -64, z1: 15 }, RL = RAMPS.map(([a, b, w]) => { const dx = b[0] - a[0], dz = b[1] - a[1]; return { a, b, w, dx, dz, l: dx * dx + dz * dz }; });
export function height(x, z) {
  rv(x, z); const d = RQ[0], along = RQ[1], n = fbm(x * .06, z * .06, 3), flat = smooth(-9, 9, min(inR(x, z, LEVEL), 99)), south = RQ[2] < 0;
  // the banks: level round the temple, rolling elsewhere, rising to low hills east and south and to walls west and north
  let top = south ? 11 + (n - .5) * 2.4 * smooth(4, 16, hypot(x - 4, z - 50)) : lerp(10, 10.4 + (n - .42) * 4.2, flat); top += 7 * smooth(104, 124, z) + 6 * smooth(80, 104, x) * (.6 + .6 * n);
  const west = westX(z), north = northZ(x); if (!south) { top = lerp(top, 43 + 3 * n, smooth(0, -3.6, x - west)); top = lerp(top, 44 + 3 * n, smooth(0, -4.2, z - north)); } else top = lerp(top, 34 + 4 * n, smooth(-86, -93, x));
  const wall = 5.4 + 2.6 * noise(along * 26, 5) - 1.2 * smooth(.32, .4, along) * (1 - smooth(.62, .7, along)), k = smooth(0, wall, d); let y = d < 0 ? -.35 - (DEEP - .35) * smooth(0, 5, -d) : lerp(-.35, top, k ** .85);
  for (let i = 0; i < RL.length; i++) { const { a, b, w, dx, dz, l } = RL[i], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l), u = x - a[0] - dx * t, v = z - a[1] - dz * t, q = Math.sqrt(u * u + v * v); if (q < w + 2.8) y = lerp(y, lerp(a[2], b[2], t), 1 - smooth(w, w + 2.8, q)); }
  const c = inR(x, z, COURT); if (c < .5) y = lerp(COURT.y - .75, y, smooth(-.1, .5, c)); if (abs(x - WELL.x) < WELL.w && abs(z - WELL.z) < WELL.w) y = WELL.bed; return y;
}
// what is underfoot, for the sound of steps
export const kind = (x, z) => { if (inR(x, z, COURT) < 0 || inR(x, z, PLAZA) < 0 || inR(x, z, YARD) < 0 || inR(x, z, step(0)) < 0) return 'stone'; if (bank(x, z) < 1.4 && height(x, z) < .8) return 'water'; return path(x, z) < 1.4 ? 'gravel' : 'grass'; };
// how steep, and which way is down
export const slope = (x, z, e = .7) => { const gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e); return [hypot(gx, gz), gx, gz]; };
// the same for the painted maps, which ask at every point of one grid: the heights are worked out once. Gives [slope, distance to the river]
let FD = null; export function field(map, n, x, z) { if (!FD) { const [x0, z0] = map.org, [w, d] = map.size, H = new Float32Array(n * n).fill(NaN); FD = { H, x0, z0, w, d, at(i, j) { const k = j * n + i, h = H[k]; return h === h ? h : H[k] = height(x0 + (i + .5) / n * w, z0 + (j + .5) / n * d); } }; } // (each place is worked out when it is first asked for: most of a painted map never is)
  const i = clamp(Math.round((x - FD.x0) / FD.w * n - .5), 0, n - 1), j = clamp(Math.round((z - FD.z0) / FD.d * n - .5), 0, n - 1), a = max(0, i - 1), b = min(n - 1, i + 1), c = max(0, j - 1), e = min(n - 1, j + 1), F = FD; return [hypot((F.at(b, j) - F.at(a, j)) / ((b - a) * F.w / n), (F.at(i, e) - F.at(i, c)) / ((e - c) * F.d / n)), bank(F.x0 + (i + .5) / n * F.w, F.z0 + (j + .5) / n * F.d)]; }
export const fieldDone = () => { FD = null; };
// where plants may not stand: buildings, courts, paths, water, decks at ground level
export const built = (x, z) => min(inR(x, z, step(0)), inR(x, z, COURT, 1.2), inR(x, z, YARD, .5), inR(x, z, { x0: -7, x1: 7, z0: -8, z1: 16 }), hypot(x - 6, z - 104) - 5);
// the nine songbirds: where each one sits, and what it looks like. at: the perch; from: how near you must stand
export const BIRDS = [
  { id: 'bell', at: [-1.6, 13.6, 96.4], c: [[.95, .32, .10], [.10, .10, .13], [1.1, .85, .2]], name: 'the ember tit', where: 'on the easel by the camp' },
  { id: 'reed', at: [5.75, 14.0, 51.1], c: [[.10, .45, .85], [.95, .95, .90], [.05, .08, .2]], name: 'the bridge jay', where: 'on a post of the long bridge' },
  { id: 'coin', at: [-27.4, 4.6, 43.4], c: [[.95, .80, .15], [.16, .30, .10], [.1, .1, .1]], name: 'the ford canary', where: 'low by the south shore' },
  { id: 'drop', at: [55.6, 21.1, 78.9], c: [[.80, .12, .30], [.35, .05, .15], [.95, .9, .8]], name: 'the nest finch', where: 'in the monkeys\' tree' },
  { id: 'loom', at: [23.6, 11.6, -1.6], c: [[.15, .70, .45], [.08, .25, .35], [.95, .5, .1]], name: 'the stone wren', where: 'on a fallen head by the great stair' },
  { id: 'moss', at: [-11.9, 12.5, -36.4], c: [[.45, .55, .95], [.75, .8, 1.0], [.2, .2, .5]], name: 'the hall swift', where: 'inside, where the light comes down' },
  { id: 'fall', at: [-94.0, 6.2, -30], c: [[.92, .92, .96], [.25, .55, .75], [.1, .15, .2]], name: 'the spray dipper', where: 'behind the great fall' },
  { id: 'leaf', at: [36, 11.9, -48], c: [[.55, .25, .75], [.95, .65, .15], [.2, .1, .3]], name: 'the plum trogon', where: 'east of the temple, on a broken pillar' },
  { id: 'dawn', at: [22.6, 24.9, -54.0], c: [[1.0, .55, .60], [.95, .95, .75], [.6, .15, .1]], name: 'the dawn rosefinch', where: 'on the second step, at the back corner' }];
void PI; void atan2; void cos; void abs;

// ---- light. Mirrors: where they stand, how high their middle is, what they should face, and how they were left
export const MIRRORS = { a: { x: .9, y: 11.6, z: -35.0, to: 'b', yaw: 2.75 }, b: { x: 11, y: 11.6, z: -41.5, to: 'c', yaw: .55 }, c: { x: -10.5, y: 11.6, z: -43.5, to: 'hall', yaw: 1.5 }, g: { x: -66.4, y: 23.4, z: -55.2, to: 'garden', yaw: 2.6 } };
export const SPLIT = { x: -23.4, y: 25.3, z: -14.3 }, BOWL = { x: 53.4, z: -13.2 }, SITTER = { x: 50.4, z: -18.25, s: 1.25 };
