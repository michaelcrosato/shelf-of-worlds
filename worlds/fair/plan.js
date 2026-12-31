// Where everything is. Metres, x to the east (the river), z to the south (the way in). The lane runs from the arch up to the great organ, and the big wheel stands behind it.
import { len2 } from '../../engine/fast.js';
const { sin, cos, max, min, abs, hypot, PI } = Math, sm = v => { v = max(0, min(1, v)); return v * v * (3 - 2 * v); };
export { sm };
export const MAP = { org: [-100, -112], size: [224, 204] }, BOUNDS = [-52, -72, 55.2, 60], WATER = -.75, START = [0, 46.5, PI], ARCH = [0, 40];
export const ORGAN = [0, -34], WHEEL = { x: -3, y: 17.6, z: -56, r: 14.6, n: 16 }, ROUND = { x: -19.5, z: -19, r: 6.8 }, CHAIRS = { x: 42, z: -11 }, HALL = { x: -27, z: 8, w: 23, d: 14, y: .32 }, HOUSE = { x: -27, z: 31, w: 11, d: 12 }, BARN = { x: 36.5, z: 46, w: 11, d: 7 }, STAGE = { x: 14.5, z: -28, ry: -.62 }, FIRE = [35.5, 21], GHOST = { x: -25, z: -43, ry: .66, w: 15, d: 6 }, JETTY = { x: 50.4, z: 9, w: 10, d: 2.6, y: .12 }, STRIKER = [10.6, -9.4], SHELF = [-39.5, -8.6];
// the stalls: what each is, on which side of the lane, and which way it faces
const L = -7.4, R = 7.4, E = PI / 2;
export const STALLS = [['toffee', L, 33, E], ['rings', L, 26.6, E], ['tins', L, 20.2, E], ['lamps', L, 13.8, E], ['corks', L, 7.4, E], ['cocoa', L, 1, E], ['tickets', R, 33, -E], ['sugar', R, 26.6, -E], ['race', R, 20.2, -E], ['buns', R, 13.8, -E], ['toys', R, 7.4, -E], ['pies', R, 1, -E]].map(([what, x, z, ry], i) => ({ what, x, z, ry, i, w: 5.2, d: 2.8, game: ['rings', 'tins', 'corks', 'race'].includes(what) }));
export const stall = k => STALLS.find(s => s.what === k);
// a place in front of a stall: out metres before its counter, u metres along it
export const before = (s, out = 1.9, u = 0) => ({ x: s.x + sin(s.ry) * out + cos(s.ry) * u, z: s.z + cos(s.ry) * out - sin(s.ry) * u });
// the coaster, once round. It starts north from its platform, climbs beside the plaza, and comes home over the river and through the barn
export const RAILS = [[26, 1.5, -4], [26, 1.5, -12], [26, 1.5, -20], [26, 3.2, -27], [26, 9.6, -40], [26, 15.6, -52], [27.2, 17, -58.5], [32, 16.8, -63], [40, 13.4, -65], [49, 5.2, -64.5], [56.5, 1.4, -62], [64, 3.2, -59], [72, 9.4, -53], [76, 11.6, -44], [74, 9.6, -35], [69.5, 3.6, -27], [65, 1.3, -19], [62, 4.6, -10], [61, 8.6, 0], [61.4, 7.2, 9], [63, 2.4, 19], [66, 2.0, 28], [71.5, 6.4, 37], [73, 8.4, 46], [68, 7.4, 54], [59, 5.0, 57], [50, 5.6, 54.5], [44.4, 4.2, 49], [39.8, 2.7, 46.2], [33, 2.5, 45.8], [28.2, 3.6, 43], [26, 5.0, 36.6], [26, 5.7, 28], [26, 5.5, 16], [26, 3.0, 6]];
// ways people walk
export const NODES = { gate: [0, 44], l0: [0, 36], l1: [0, 28], l2: [0, 19], l3: [0, 10], l4: [0, 1], p0: [0, -9], pw: [-9, -14], pe: [9, -15], pn: [3, -24], pn2: [-6, -25], ow: [-11, -33], wh: [-6, -45], oe: [12, -38], w1: [-13, 1], w2: [-13, 17], w3: [-14.5, 31], h1: [-33, -4], c1: [-37, -9], r1: [17, 6], r2: [22, 14], r3: [31, 15], r4: [40, 9], r5: [39, 0], r6: [31, 24], r7: [37, 30], g1: [-20.4, -36.6], g2: [-29.4, -31.4], g3: [-36, -20] };
export const LINKS = [['gate', 'l0', 3], ['l0', 'l1', 4.5], ['l1', 'l2', 4.5], ['l2', 'l3', 4.5], ['l3', 'l4', 4.5], ['l4', 'p0', 4], ['p0', 'pw', 3], ['p0', 'pe', 3], ['pw', 'pn2', 2], ['pe', 'pn', 2.4], ['pn', 'pn2', 2.4], ['pn2', 'ow', 1.6], ['ow', 'wh', 2], ['p0', 'w1', 2], ['w1', 'w2', 1.4], ['w2', 'w3', 1.4], ['pw', 'h1', 1.2], ['h1', 'c1', 1.2], ['p0', 'r1', 2], ['r1', 'r2', 2], ['r2', 'r3', 2.4], ['r3', 'r4', 2], ['r4', 'r5', 2], ['r3', 'r6', 1.6], ['r6', 'r7', 1.6], ['pn', 'oe', 1.6], ['oe', 'wh', 1.6], ['ow', 'g1', 2.4], ['wh', 'g1', 1.6], ['g1', 'g2', 3], ['g2', 'g3', 1.6], ['g3', 'h1', 1.6]];
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return len2(x - a[0] - dx * t, z - a[1] - dz * t); };
// how far a place is from the nearest path's edge (under 0: on it)
const ENDS = [[0, 60], [0, 34], [22.6, -2], [22.6, -20], [-10, -48], [5, -48], [-16, 6], [-16, 12]];
export function path(x, z) { let d = 9; for (let i = 0; i < LINKS.length; i++) { const L = LINKS[i]; d = min(d, seg(x, z, NODES[L[0]], NODES[L[1]]) - L[2] * .62); } d = min(d, len2(x, z + 16) - 11, len2(x - FIRE[0], z - FIRE[1]) - 5.4, seg(x, z, ENDS[0], ENDS[1]) - 3.2, seg(x, z, ENDS[2], ENDS[3]) - 1.6, len2(x - CHAIRS.x + 2, z - CHAIRS.z) - 6, seg(x, z, ENDS[4], ENDS[5]) - 2.4, seg(x, z, ENDS[6], ENDS[7]) - 2); return d; }
export const riverX = z => 60 + 2.4 * sin(z * .035 + .6), HALF = 12;
const lump = (x, z) => .30 * sin(x * .071 + 1.3) * sin(z * .063 + .4) + .12 * sin(x * .19 + z * .11);
export function height(x, z) {
  const d = path(x, z), flat = sm(d / 9), inner = max(0, len2((x + 2) / 46, (z + 2) / 58)), r = abs(x - riverX(z)); let y = lump(x, z) * flat * (.35 + .65 * sm((inner - .6) * 2)) + sm((-x - 58) / 40) * 5 + sm((-z - 76) / 34) * 4.4 + sm((x - 80) / 40) * 5.2 + sm((z - 66) / 28) * 3; for (const o of [HALL, HOUSE, BARN, GHOST]) { const e = max(abs(x - o.x) - o.w / 2, abs(z - o.z) - o.d / 2); y *= sm((e - .4) / 5); } y *= sm((len2(x - WHEEL.x, z - WHEEL.z) - 7) / 6);
  return y + (-2.7 - y) * sm((HALF + 4.2 - r) / 7.4);
}
// what is underfoot, for the sound of it
export const kind = (x, z) => abs(x - riverX(z)) < HALF ? 'water' : path(x, z) < -.2 ? (sin(x * 1.7) * sin(z * 1.3) > .72 ? 'wet' : 'gravel') : path(x, z) < 1.4 ? 'leaf' : 'grass';
// colours of bulbs and paint. Paint is linear light
export const WARM = [1, .58, .20], GOLD = [1, .72, .26], ROSE = [1, .20, .24], TEAL = [.16, .92, .82], BLUE = [.24, .46, 1], LIME = [.62, 1, .26], VIOL = [.70, .30, 1], CREAM = [1, .84, .58];
export const PAINT = { red: [.56, .055, .045], cream: [.86, .76, .55], gold: [.86, .54, .14], navy: [.05, .08, .24], teal: [.04, .30, .30], plum: [.30, .06, .22], green: [.06, .24, .13], sky: [.24, .44, .62], brown: [.22, .12, .07], dark: [.05, .045, .06], white: [.92, .90, .84], pink: [.84, .32, .38], orange: [.86, .34, .06] };
