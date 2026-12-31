// Where everything is: the balls, their suns, the lie of their ground, who lives where. Directions are (up, round) in degrees from the middle of each ball, or plain vectors.
import { dir as from, vec } from '../../engine/play/round.js';
const { sin, cos, max, min, abs, exp, hypot } = Math;
// you start at the top of home and look along -z, as in every world: round is counted from behind you
export const dir = (up, round) => from(up, round + 180), w3 = (x, y, z) => vec(-x, y, -z);
const wave = (d, a, b, c, p) => sin(d.x * a + p) * cos(d.y * b - p * 1.7) + sin(d.z * c + d.x * a * .6 + p * 2.3) * .6;
export const BALLS = [
  { id: 'home', c: [0, 0, 0], r: 9, h: d => .16 * wave(d, 3.1, 2.7, 3.7, 1) * min(1, (1.02 - d.y) * 2.5), kind: d => ON.home?.(d) || 'grass' },
  { id: 'sea', c: [10.98, -3.71, 21.73], r: 9.5, h: d => max(-.52, island(d)), kind: d => island(d) > .02 ? 'sand' : 'water' },
  { id: 'tree', c: [-12.86, 8.71, 13.69], r: 5.5, h: d => .12 * wave(d, 4, 3.3, 3.9, 4), kind: () => 'leaf' },
  { id: 'block', c: [-11.72, -17.84, .59], r: 6, h: () => 0, kind: () => 'stone' },
  { id: 'desert', c: [8.74, 19.76, 17.85], r: 8, h: d => .20 * wave(d, 3.3, 5, 2.9, 7) * min(1, max(0, abs(d.dot(RAIL)) * 6 - .9)), kind: d => abs(d.dot(RAIL)) < .10 ? 'gravel' : 'sand' },
  { id: 'winter', c: [-2.94, -19.28, 16.32], r: 5.6, h: d => .10 * wave(d, 3.7, 3.1, 4.1, 2), kind: d => ON.winter?.(d) || 'snow' },
  { id: 'hollow', c: [-10.55, 29.51, 3.21], r: 11.5, h: d => .18 * wave(d, 4.1, 3.9, 4.7, 5), kind: () => 'grass' },
  { id: 'garden', c: [-10.55, 29.51, 3.21], r: 9, inner: 'hollow', h: d => .14 * wave(d, 3.3, 4.1, 3.5, 9), kind: d => ON.garden?.(d) || 'grass', g: 8, view: { dist: 1, look: 1.15 } },
  { id: 'small', c: [14.50, 7.67, -2.56], r: 2.2, h: () => 0, kind: () => 'grass', view: { dist: 1.25 }, g: 8 },
  { id: 'dark', c: [-23.09, 3.37, -15.49], r: 8, h: d => .15 * wave(d, 3.5, 4.4, 3.2, 12), kind: () => 'stone' }
];
// what lies on the ground here and there (set by the builders)
export const ON = {};
// made here, from plain numbers, so that a world that was left is not held on to
export const lies = {
  path: L => d => { for (let i = 0; i < L.length; i += 2) if (L[i].distanceToSquared(d) < .0045) return 'gravel'; return 'grass'; }, pond: (at, r) => d => d.angleTo(at) < r ? 'ice' : 'snow',
  garden: (brook, tour, r) => d => { const q = Math.asin(max(-1, min(1, d.dot(brook)))) + .22; return abs(q) * r < .75 ? 'water' : abs(Math.asin(max(-1, min(1, d.dot(tour)))) - .1) * r < .7 ? 'gravel' : 'grass'; }
};
// the desert's railway runs round this axle
export const RAIL = dir(38, 62);
// ---- the sea ball: three small islands, and shallows round them. Height over the water
export const ISLES = [[dir(-9, 207), 3.0, .75], [dir(74, 190), 2.7, .72], [dir(-44, 254), 2.4, .62], [dir(6, 70), 1.6, .5]];
export function island(d) { let h = -1.3; for (const [c, r, t] of ISLES) { const a = Math.acos(min(1, d.dot(c))) * 9.5, w = 1 + .14 * sin(a * .2 + Math.atan2(d.x - c.x, d.y - c.y + d.z - c.z) * 3); h = max(h, t * (1 - (a / r / w) ** 2.2)); } return max(-1.3, h); }

// each one's own small sun: which way it stands, its colour, what the ground throws back, the colour of its air
export const SUNS = {
  home: { dir: [-.80, .46, .30], c: [3.5, 2.55, 1.65], back: [.13, .13, .06], air: [.62, .36, .30], thick: .85 },
  sea: { dir: [-.62, .55, -.52], c: [3.4, 2.7, 1.9], back: [.05, .14, .17], air: [.34, .46, .62] },
  tree: { dir: [.55, .62, -.58], c: [3.5, 2.6, 1.6], back: [.16, .10, .04], air: [.66, .42, .22], span: 17 },
  block: { dir: [.62, .10, -.78], c: [3.3, 2.5, 1.8], back: [.16, .12, .10], air: [.58, .34, .40], span: 10 },
  desert: { dir: [-.45, -.30, -.84], c: [3.0, 2.0, 1.05], back: [.24, .13, .06], air: [.80, .42, .20] },
  winter: { dir: [.70, -.25, -.66], c: [2.0, 1.72, 1.66], back: [.17, .21, .34], air: [.42, .48, .78] },
  hollow: { dir: [.70, -.62, .36], c: [3.3, 2.5, 1.7], back: [.10, .12, .06], air: [.52, .38, .34] },
  garden: { dir: [0, 1, 0], c: [2.15, 1.62, .98], back: [.07, .10, .05], air: [1.05, .66, .30], sky: .55 },
  small: { dir: [-.35, .80, -.48], c: [3.5, 2.7, 1.8], back: [.14, .15, .06], air: [.60, .44, .36], span: 5, thick: 1.2 },
  dark: { dir: [.55, .70, .46], c: [3.4, 2.5, 1.7], back: [.035, .075, .17], air: [.22, .30, .62], day: .0, lamps: 0, sky: .55, thick: .5 }
};
// the hours. warm, mid, cool, deep: the sky from its warm side to its cool one
export const HOURS = {
  rose: { warm: [1.30, .50, .22], mid: [.44, .135, .215], cool: [.105, .050, .185], deep: [.018, .016, .085], cloud: [1.05, .42, .36], veil: 1, band: .20, dots: .8, stars: .9, worlds: .8, light: [[.80, .46, .42], [.17, .15, .42]] },
  night: { warm: [.105, .085, .26], mid: [.052, .058, .215], cool: [.022, .028, .125], deep: [.008, .012, .062], cloud: [.12, .13, .34], veil: .7, band: .85, dots: 3, stars: 1.7, worlds: .40, light: [[.26, .25, .52], [.09, .11, .32]] },
  gold: { warm: [2.2, 1.28, .52], mid: [1.12, .72, .56], cool: [.30, .50, .80], deep: [.09, .24, .56], cloud: [1.9, 1.45, 1.0], veil: 1, band: .03, dots: 0, stars: .12, worlds: 1.1, light: [[1.10, .88, .62], [.34, .42, .62]] }
};
void exp; void hypot;
for (const b of BALLS) b.c = [-b.c[0], b.c[1], -b.c[2]]; for (const k in SUNS) SUNS[k].dir = [-SUNS[k].dir[0], SUNS[k].dir[1], -SUNS[k].dir[2]];
