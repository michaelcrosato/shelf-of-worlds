// The lie of the harbour. x runs east (0 is the edge of the quay, the sea is west of it), z runs south. Distances in metres, the sea is at 0.
//   x 0 .. 10 the quay | 10 .. 18 the houses along it | 13.5 .. 44 the stepped street, climbing east | 44 .. 62 the square at the top
//   z 24 .. 30 the mole, running west to x -41 | north of z -25 the beach, then the path out to the lighthouse on its headland
const { sin, cos, max, min, abs, hypot, PI, exp, floor } = Math, sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const MAP = { org: [-130, -85], size: [230, 170], hres: 512 }, BOUNDS = [-285, -150, 98, 170], Q = 1.25;
export const QUAY = [0, -25, 10.4, 30.2], MOLE = { x0: -38, x1: 0, z0: 24.2, z1: 30.2, r: 3.6 };
export const STREET = { z0: -1.3, z1: 3.3, x0: 13.5, cyc: 7, run: 2.8, n: 5, rise: 1.26, steps: 7 }, TOP = Q + STREET.n * STREET.rise, SQUARE = [44.3, -9, 62, 11];
export const LIGHT = { x: -52, z: -21, y: 6.6, r: 2.6, top: 9.3 };
export const PIERS = [{ x0: -21, x1: .4, z: -10, w: 2.8 }, { x0: -13.5, x1: .4, z: 9, w: 2.6 }, { x: -29.5, z0: -24.6, z1: -14.5, w: 2.2 }];
export const BUOYS = [[-60, 13], [-79, 33], [-101, 24], [-112, 55]];
export const FAIR = { x: -132, z: 6, r: 134 }; // how far out the boat may go
// further out: an island with a beach on its near side and an old watchtower on its cliffs, a rock with a cave right through it off its south
// shore, a sandbank where seals lie, and the ribs of a wreck on a shoal. WIDE is the second map of the bed, for the sea out there
export const ISLE = { x: -206, z: -32 }, TOWER = { x: -214.5, z: -37, r: 3.4 }, JETTY = { x0: -185, x1: -169.6, z: -31, w: 2.2 }, BANK = { x: -158, z: -68, ry: .45 }, RIBS = { x: -170, z: 70, ry: 2.5 }, WIDE = { org: [-270, -115], size: [152, 230] };
export const TUNNEL = [[-178, .2, 5, 5.6], [-194, .8, 5.5, 5.2], [-205, 1.4, 8, 6.6], [-216, .8, 12.5, 5.2], [-231, .2, 21, 5.8]];
export const PATH = [[5, -24], [2, -29], [-7, -33.5], [-19, -36], [-31, -34.5], [-41, -29.5], [-47, -24.6]], LANE = [[-29.5, -24], [-31.5, -27.5], [-35.5, -30.5], [-41, -29.5]];
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const along = (P, x, z) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = min(d, seg(x, z, P[i - 1], P[i])); return d; };
export const path = (x, z) => min(along(PATH, x, z) - 1.15, along(LANE, x, z) - .85, hypot(x - LIGHT.x, z - LIGHT.z) - 6.4);
export const onQuay = (x, z) => x >= QUAY[0] && x <= QUAY[2] && z >= QUAY[1] && z <= QUAY[3], onMole = (x, z) => x <= 0 && (x >= MOLE.x0 && z >= MOLE.z0 && z <= MOLE.z1 || hypot(x - MOLE.x0, z - 27.2) < MOLE.r);
// how far inland, under 0 is the sea
export function shore(x, z) {
  const e = z < -26 ? -99 : z < 30 ? x : x - 6 - (z - 30) * .55 - 1.6 * sin(z * .31), n = min(-23.2 + 1.1 * sin(x * .21 + 1) + .5 * sin(x * .53) - z - max(0, -31 - x) * .10, x + 74 + 2 * sin(z * .3), z + 80 + 1.5 * sin(x * .17), 95 - x), h = (1 - hypot((x + 52) / 15.5, (z + 21.5) / 13)) * 13 + .9 * sin(x * .55 + z * .3) + .5 * sin(z * .9 - x * .4), k = .6; return Math.log(exp(e * k) + exp(n * k) + exp(h * k)) / k; }
const beach = x => sm((x + 31) / 5) * sm((.5 - x) / 3);
// the street's steps: level landings with flights between
export const tread = x => { const { x0, cyc, run, n, rise, steps } = STREET, t = (x - x0) / cyc; if (t < 0) return Q; const i = floor(t); if (i >= n) return TOP; const f = (t - i) * cyc / run; return Q + rise * (i + (f >= 1 ? 1 : (floor(f * steps) + 1) / steps)); };
export const slope = x => Q + max(0, min(1, (x - 14) / 34)) * (TOP - Q);
function inland(x, z) {
  let h = x < 12 ? Q + .15 : slope(x) + max(0, x - 63) * .22; const nz = sm((-25.5 - z) / 17); h += nz * (4.6 - 2.2 * sm((x - 20) / 30)); h += (.35 * sin(x * .19 + z * .13) + .22 * sin(x * .41 - z * .27)) * sm((abs(z - 1) - 9) / 6); const s = sm((z - 27) / 9); h -= s * 1.2 * sm((x - 14) / 10); h += sm((-52 - z) / 18) * 3.2 * sm((x + 50) / 40);
  const l = hypot(x - LIGHT.x, z - LIGHT.z); h = mix(h, LIGHT.y, 1 - sm((l - 7.5) / 9)); const q = max(SQUARE[0] - x, x - SQUARE[2], SQUARE[1] - z, z - SQUARE[3]); if (q < 5) h = mix(TOP, h, sm(q / 5)); return h;
}
function land(x, z) {
  const d = shore(x, z), b = beach(x), w = mix(2.6, 11, b); if (d > 0) return -.25 + (inland(x, z) + .25) * mix(sm(d / w), min(1, d / w) ** 1.25, b);
  const out = max(-41 - x, z - 30, -8 - (x + 60) * .1 - z > 0 ? -50 - x : -99), deep = mix(1.6, 11, sm((out - 3) / 26)); return max(-deep, -.25 + d * mix(1.3, .15, b));
}
// everything beyond the harbour's own map. Under -90 where there is nothing but deep water
export function bay(x, z) {
  if (x > -118) return -99; let y = -99; const cut = (e, m) => e > 1 ? -(e - 1) * m : 0; let dx = x - ISLE.x, dz = z - ISLE.z, r = hypot(dx, dz);
  if (r < 60) { const a = Math.atan2(dz, dx), e = hypot(dx / 27, dz / 20) / (1 + .09 * sin(a * 3 + 1) + .05 * sin(a * 7 + 2)), d = (1 - e) * 22, west = max(sm((ISLE.x + 4 - x + dz * .3) / 14), .85 * sm((abs(dz + 1) - 9) / 6)), H = 1.5 + 7.3 * sm((ISLE.x + 15 - x) / 25) + .35 * sin(x * .5 + z * .3) + .25 * sin(z * .8 - x * .3); y = d > 0 ? -.25 + (H + .25) * mix(min(1, d / 13) ** 1.2, sm(d / 2.6), west) : -.25 + d * mix(.36, 1.5, west); const t = hypot(x - TOWER.x, z - TOWER.z); if (t < 12) y = mix(8.6, y, sm((t - 5) / 6)); const j = hypot(x + 184, z - JETTY.z); if (j < 11) y = min(y, mix(mix(y, .55, .6), y, sm((j - 3) / 8))); }
  { const e = hypot((x + 204) / 27, (z - 11) / 16); if (e < 2.2) y = max(y, -3.6 - max(0, e - .9) * 9); }
  { const c = cos(BANK.ry), s = sin(BANK.ry); dx = x - BANK.x; dz = z - BANK.z; const u = dx * c - dz * s, v = dx * s + dz * c, e = hypot(u / 17, v / 6.6) * (1 + .10 * sin(u * .4 + 1)); if (e < 3.4) y = max(y, .52 * (1 - e * e * .92) + cut(e, 3.4)); }
  { const e = hypot(x - RIBS.x, z - RIBS.z) / 10; if (e < 3) y = max(y, -1.0 - .5 * e * e + cut(e, 3) + .25 * sin(x * .9) * sin(z * .8)); } return y;
}
export const tunnel = (x, y, z) => { let d = 99; for (let i = 0; i < TUNNEL.length - 1; i++) { const a = TUNNEL[i], b = TUNNEL[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))); d = min(d, hypot(x - a[0] - dx * t, (y - a[1] - dy * t) * 1.16, z - a[2] - dz * t) - a[3] - (b[3] - a[3]) * t); } return d; };
// asking about one place again and again is cheap: a grid of the land
const C = .5, NX = Math.ceil(MAP.size[0] / C) + 2, NZ = Math.ceil(MAP.size[1] / C) + 2; let A = null;
function grid(x, z) { if (!A) { A = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) A[j * NX + i] = land(MAP.org[0] + i * C, MAP.org[1] + j * C); } const u = max(0, min(NX - 1.001, (x - MAP.org[0]) / C)), v = max(0, min(NZ - 1.001, (z - MAP.org[1]) / C)), i = u | 0, j = v | 0, f = u - i, g = v - j, q = j * NX + i; return (A[q] * (1 - f) + A[q + 1] * f) * (1 - g) + (A[q + NX] * (1 - f) + A[q + NX + 1] * f) * g; }
export const ground = grid;
export const inStreet = (x, z) => x > 10 && x < SQUARE[0] && z > STREET.z0 - .35 && z < STREET.z1 + .35;
export function height(x, z) { if (onQuay(x, z) || onMole(x, z)) return Q; if (inStreet(x, z)) return tread(x); return x < -118 ? max(grid(x, z), bay(x, z)) : grid(x, z); }
export function kind(x, z) { if (onQuay(x, z) || onMole(x, z) || inStreet(x, z)) return 'stone'; if (x > SQUARE[0] && x < SQUARE[2] && z > SQUARE[1] && z < SQUARE[3]) return 'stone'; if (x < -118) { const h = bay(x, z); return h < .02 ? 'water' : h < 1.7 ? 'sand' : hypot(x - TOWER.x, z - TOWER.z) < 5 ? 'stone' : 'grass'; } const h = grid(x, z); if (h < .05) return 'water'; const p = path(x, z); if (p < 0) return 'gravel'; const d = shore(x, z); return d < 9 * beach(x) ? 'sand' : d < 2.4 ? 'stone' : 'grass'; }
export { sm, mix, beach };
// how much of a storm gets in where. The sea comes from the west: all of it in the open bay, less inside the mole and behind the headland, and more in the mouth
// between the two, where it piles up. The same twice: for boats, and for the graphics card
export const MOUTH = { x: -47, z: 9 };
export const lee = (x, z) => 1 - .80 * sm((x + 60) / 34) * (1 - sm((z - 23) / 9)) + .34 * exp(-(((x + 57) / 14) ** 2) - ((z - 9) / 17) ** 2) - .42 * exp(-(((x + 168) / 17) ** 2) - ((z + 32) / 17) ** 2);
export const LEE = 'float lee(vec2 q){ vec2 a=(q-vec2(-57.,9.))/vec2(14.,17.),b=(q-vec2(-168.,-32.))/17.; return 1.-.80*smoothstep(-60.,-26.,q.x)*(1.-smoothstep(23.,32.,q.y))+.34*exp(-dot(a,a))-.42*exp(-dot(b,b)); }';
export const SEAS = [[46, 1.95, .10], [28, 1.15, .42], [17, .66, -.28], [10, .32, .75]], WIND = [.97, .24];
