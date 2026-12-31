// The lie of the sea bed. x runs east, z runs south, y is 0 at the surface and negative below it. Metres.
//   z 60 .. 5    the lagoon, four to seven metres deep, with an islet in the west and a sandbar in the east
//   z ~ 0 .. -25 the reef: a crest three metres down and a wall that bends round the ruins like the seats of a theatre
//   z -25 .. -64 a ledge at twenty-four metres with the drowned ruins, a wreck to the west and a kelp wood to the east
//   z -67 .. -82 a step down to a second ledge at thirty-four metres, where a cargo ship lies on her side and warm springs bubble
//   z < -133     the edge: down into the dark, where things carry their own lights
import { len2, len3 } from '../../engine/fast.js';
import { Net } from '../../engine/play/space.js';
const { sin, cos, max, min, abs, hypot, PI, exp, floor, sqrt } = Math;
export const sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
export const MAP = { org: [-78, -196], size: [156, 264], hres: 384 }, BOUNDS = [-60, -152, 60, 62];
export const SHIP = { x: 6, y: -33.6, z: -104, ry: 1.98, heel: .17, pitch: -.045 }, VENTS = [-33, -100];
export const PLAZA = { x: 0, z: -43, y: -23.2, r: 12.5 }, BOAT = { x: 7.5, z: 34, ry: .7 }, ISLET = [-40, 40], BAR = [36, 46], WRECK = { x: -33, z: -46, ry: 1.05 }, KELP = [34, -43, 13], CLAM = [-13.5, 15.5], ANCHOR = [10.4, 30.2];
// where the six stones lie [x, y, z]; the fifth is in the hold of the wreck, worked out when the wreck is built
export const STONES = [[8.2, -5.35, 32.4], [-13.5, -4.75, 15.5], [18, -14.6, -11.4], [-23.2, -16.1, -10.4], [WRECK.x, -23.4, WRECK.z], [34, -23.7, -43]];
// value noise, for shapes
const P = new Float32Array(4096); { let s = 4711; for (let i = 0; i < 4096; i++) { s = s * 16807 % 2147483647; P[i] = (s % 100003) / 100003; } }
const h3 = (x, y, z) => P[((x * 73 ^ y * 157 ^ z * 311) & 4095)];
export function n3(x, y, z) { const i = floor(x), j = floor(y), k = floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); const q = (y0, z0) => { const p = h3(i, y0, z0); return p + (h3(i + 1, y0, z0) - p) * a; }; const e = q(j, k), f = q(j, k + 1), g = e + (q(j + 1, k) - e) * b, h = f + (q(j + 1, k + 1) - f) * b; return g + (h - g) * c; }
export const n2 = (x, z) => n3(x, 7.5, z), fb = (x, z) => n2(x, z) * .6 + n2(x * 2.1 + 9, z * 2.1) * .28 + n2(x * 4.3, z * 4.3 + 5) * .12;
const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * .25; }, smin = (a, b, k) => -smax(-a, -b, k);

// where the reef wall runs
export const wall = x => -8 - .0098 * x * x + 2.6 * sin(x * .13 + .6) + 1.2 * sin(x * .31);
// the cave: a chain of round rooms through the reef [x, y, z, r]
export const CAVE = [[-31, -18.5, -29, 3.4], [-27, -16.6, -22, 3.2], [-23.6, -14.0, -14.5, 3.5], [-22.2, -13.2, -9.5, 4.9], [-19.8, -9.0, -12.6, 2.6], [-19.0, -5.4, -14.4, 2.2], [-18.8, -.5, -15.0, 2.5]];
export const caveD = (x, y, z) => { let d = 99; for (let i = 0; i < CAVE.length - 1; i++) { const a = CAVE[i], b = CAVE[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))); d = min(d, len3(x - a[0] - dx * t, (y - a[1] - dy * t) * 1.12, z - a[2] - dz * t) - (a[3] + (b[3] - a[3]) * t)); } return d; };
const caveXZ = (x, z) => { let d = 99, y = 0; for (let i = 0; i < CAVE.length - 1; i++) { const a = CAVE[i], b = CAVE[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], t = max(0, min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz + 1e-6))), r = a[3] + (b[3] - a[3]) * t, e = len2(x - a[0] - dx * t, z - a[2] - dz * t) - r; if (e < 4 && a[1] + (b[1] - a[1]) * t - r < y) y = a[1] + (b[1] - a[1]) * t - r; d = min(d, e); } return [d, y]; };
// lone coral heads and pinnacles [x, y, z, r, tall]
export const HEADS = [[-13, -5.6, 21, 2.3, 1.2], [15, -5.4, 19, 3.0, 1.0], [3, -5.2, 12, 1.9, 1.3], [-25, -5.4, 11, 3.2, 1.1], [27, -5.4, 27, 2.4, 1.2], [-4, -6, 29.5, 1.7, 1.0], [11, -5.9, 25.5, 1.9, 1.15], [40, -5.4, 14, 3.4, 1.1], [20, -5, 5, 2.2, 1.2], [-39, -5.6, 17, 2.6, 1.2], [21, -24, -29, 2.8, 2.5], [-17, -24.6, -33, 2.0, 1.9], [47, -25, -56, 3.6, 2.7], [-50, -25, -58, 4.0, 2.9], [16, -25, -63, 2.6, 1.7], [-19, -25, -62, 2.4, 2.0]];
// past the last edge the ground goes down in steps: a cliff, a shelf where the glass forest stands, another step to the hot springs, a winding valley with steep sides, and a round hollow at the end of it.
// e: how far out from the edge. The floor of the valley winds along x = vale(e)
export const HOLLOW = [0, -343, 31], vale = e => 15 * sin((e - 104) * .050), out = (x, z) => -133 + 5 * sin(x * .07 + 1) + .003 * x * x - z;
function below(e, x, z) { if (e <= 0) return 0; let d = 40 * sm(e / 17) + 9 * sm((e - 14) / 38) + 15 * sm((e - 52) / 15) + 4 * sm((e - 66) / 44) + 20 * sm((e - 108) / 60) + 6 * sm((e - 166) / 26); if (e > 98) { const a = abs(x - vale(e) + 4 * (n2(x * .09, z * .09) - .5)), w = sm((e - 100) / 14) * (1 - sm((e - 150) / 18)), r = len2(x - HOLLOW[0], z - HOLLOW[1]) + 5 * (n2(x * .08 + 5, z * .08) - .5); d -= 25 * sm((a - 9.5) / 14) * w + 30 * sm((r - HOLLOW[2] - 2) / 16) * sm((e - 168) / 16); } return d; }
// the ground under everything: sand
export function height(x, z) {
  const d = z - wall(x), far = len2(x * .8, z - 30); let lag = -5.0 - 1.7 * sm((22 - abs(z - 26)) / 26) + .9 * (fb(x * .07, z * .07) - .5) * 2 + .10 * sin(x * .5 + 2 * sin(z * .23)); void far;
  const i = len2((x - ISLET[0]) * .92, z - ISLET[1]) + 2.4 * (n2(x * .13, z * .13) - .5); lag = max(lag, 0) + lerp(lag, 2.3, sm((19 - i) / 17)) - max(lag, 0); const b = len2((x - BAR[0]) * .62, (z - BAR[1]) * 1.15) + 1.6 * (n2(x * .15 + 4, z * .15) - .5); lag = lerp(lag, .42, sm((13 - b) / 11.5)); const rim = sm((len2(x * .92, min(0, z - 40) * .0 + max(0, z - 40) * 1.5) - 52) / 18); lag = lerp(lag, -2.1, rim * .55);
  let deep = -24.4 - .9 * (fb(x * .05 + 3, z * .05) - .5) * 2; const p = len2(x - PLAZA.x, z - PLAZA.z); deep = lerp(deep, PLAZA.y - .55, sm((PLAZA.r + 6 - p) / 6)); const edge = -67 + 4 * sin(x * .09) + .004 * x * x - z; deep = lerp(deep, -34 - 1.0 * (fb(x * .06 + 11, z * .06) - .5) * 2, sm(edge / 15)); { const e2 = -133 + 5 * sin(x * .07 + 1) + .003 * x * x - z; deep -= below(e2, x, z); const v = len2(x - VENTS[0], z - VENTS[1]); if (v < 14) deep += 1.6 * sm((14 - v) / 10) + .5 * sin(x * .9) * sin(z * .8) * sm((12 - v) / 4); } const t = sm((10.6 - d) / 4.6); let y = lerp(lag, deep, t); if (d < 12 && d > -14) { const [c, f] = caveXZ(x, z); if (c < 3.4) y = min(y, lerp(f - 2.2, y, sm((c - 1.2) / 2.2))); } return y;
}
// three gardens, each with a family of colours: 0 rose and violet in the west, 1 ochre and green in the middle, 2 blue and white in the east. Where they meet they reach into each other
export const garden = (x, z) => { const q = x + 11 * (n2(x * .07 + 2, z * .07) - .5) * 2; return q < -8 ? 0 : q < 13 ? 1 : 2; };
const PASS = 8.5;
// the rock: under 0 inside, over 0 in open water
export function rock(x, y, z) {
  if (y > 1.5) return y; const w = wall(x), d = z - w; let r = 99; if (d > -13 && d < 17 && y > -31) {
    const but = 7.4 * exp(-(((x + 21) / 8.5) ** 2) - (((y + 8) / 8) ** 2)), sh = 2.6 * exp(-(((y + 6.2) / 3.4) ** 2)) - 3.2 * exp(-(((y + 14.2 + 1.5 * sin(x * .19)) / 3.2) ** 2)) * (.45 + .55 * sin(x * .11 + 1.2) ** 2) + 2.8 * sm((-19 - y) / 7), f = d + sh + but + 4.4 * (n3(x * .13, y * .10, 3.3) - .5) + 2.4 * (n3(x * .33, y * .30, z * .1 + 8.1) - .5);
    const top = y - (-3.0 - 3.4 * sm((d - 6.5) / 6) - 1.0 * sm((3 - d) / 5) + 2.2 * (n2(x * .17, z * .17) - .5) + .9 * (n2(x * .42 + 3, z * .42) - .5)); r = smax(smax(-f * .8, top, 2.6), (d - 11.5 - 2 * n2(x * .2, 4)) * .75, 2);
    const g = max(abs(x - PASS - 1.6 * sin(z * .22)) - 2.3 - .6 * (n3(x * .2, y * .3, z * .3) - .5) - .07 * (y + 8), lerp(-8.6, -5.6, sm((d - 1) / 9)) - y); r = smax(r, -g, 1.5); if (x < -8 && x > -40) { const c = caveD(x, y, z); if (z > -16 && y < -7) r = min(r, c - 1.4); /* the big room keeps a wall all round it */ r = smax(r, -c, 1.1); } }
  for (const h of HEADS) { const dx = x - h[0], dz = z - h[2]; if (dx * dx + dz * dz > (h[3] + 4) ** 2) continue; const k = (y - h[1]) / h[4], e = len3(dx, dz, k) * (1 + .18 * sin(Math.atan2(dz, dx) * 3 + h[0])) - h[3]; r = smin(r, e * .75, 1); }
  if (r < 4) r += .95 * (n3(x * .62, y * .62, z * .62) - .5) + .42 * (n3(x * 1.5, y * 1.5, z * 1.5 + 3) - .5); return r;
}
// anything else you can bump into: upright posts [x, z, y0, y1, r] and turned boxes [x, y, z, half w, half h, half d, turn]
export const POSTS = [], BLOCKS = [], EXTRA = {};
// the big corals, by the four metres of sea bed they stand on, so that asking costs next to nothing: flat plates you can swim under and domes you cannot [x, y, z, half width, half height, plate?]
export const LUMPS = new Map(), lump = (x, y, z, r, h, plate) => { for (let i = Math.floor((x - r - 1) / 4); i <= Math.floor((x + r + 1) / 4); i++) for (let k = Math.floor((z - r - 1) / 4); k <= Math.floor((z + r + 1) / 4); k++) { const q = i * 997 + k; if (!LUMPS.has(q)) LUMPS.set(q, []); LUMPS.get(q).push([x, y, z, r, h, plate]); } };
const SAND = new Net(height); // (read off a net of half metres: fish ask for it thousands of times a second)
export function field(x, y, z) {
  const g = SAND.at(x, z); let d = min((y - g) * .85, rock(x, y, z)); if (z < -80 && EXTRA.f) d = min(d, EXTRA.f(x, y, z)); if (z < -128 && EXTRA.g) d = min(d, EXTRA.g(x, y, z)); if (g > -2.2) d = min(d, (-1.05 - g) * 2.2); for (const p of POSTS) { const e = len2(x - p[0], z - p[1]) - p[4]; if (e > d) continue; const v = max(p[2] - y, y - p[3]); d = min(d, v > 0 ? len2(max(e, 0), v) : e); }
  const L = LUMPS.get(Math.floor(x / 4) * 997 + Math.floor(z / 4)); if (L) for (const b of L) { const e = len2(x - b[0], z - b[2]), v = y - b[1]; d = min(d, b[5] ? len2(max(e - b[3], 0), max(abs(v) - b[4], 0)) : b[4] > b[3] ? len2(e, max(abs(v) - b[4] + b[3], 0)) - b[3] : len2(max(e - b[3] + b[4], 0), v) - b[4]); }
  for (const b of BLOCKS) { const dx = x - b[0], dy = y - b[1], dz = z - b[2]; if (dx * dx + dy * dy + dz * dz > (b[3] + b[4] + b[5] + 2) ** 2) continue; const c = cos(b[6] || 0), s = sin(b[6] || 0), a = abs(dx * c - dz * s) - b[3], e = abs(dy) - b[4], f = abs(dx * s + dz * c) - b[5]; d = min(d, len3(max(a, 0), max(e, 0), max(f, 0)) + min(0, max(a, e, f))); } return d;
}
// gentle water that turns you round at the edge of things
export function current(x, y, z) { const B = BOUNDS, k = (v, a) => sm(v / a) * 3.2 + max(0, v - a) * 1.3; return [k(B[0] + 8 - x, 8) - k(x - B[2] + 8, 8), y < -46 ? min(4, (-46 - y) * .55) : 0, k(B[1] + 8 - z, 8) - k(z - B[3] + 8, 8)]; }
// what the bed is made of: sand, rubble, rock, gravel
export function bed(x, z) { const d = z - wall(x), r = sm((15 - abs(d - 2)) / 7) * .9, p = len2(x - PLAZA.x, z - PLAZA.z); let rub = r * (.35 + .9 * n2(x * .3, z * .3)); for (const h of HEADS) rub = max(rub, sm((h[3] + 3.2 - len2(x - h[0], z - h[2])) / 3) * .8); rub = max(rub, sm((PLAZA.r + 9 - p) / 6) * .35 * n2(x * .5, z * .5) * 1.6); const g = sm((n2(x * .09 + 8, z * .09) - .62) / .15) * .6; const e = z < -128 ? sm((out(x, z) - 1.5) / 4) * (1 - sm((out(x, z) - 17) / 5)) : 0; /* the last cliff is bare rock */ return [max(.02, 1 - rub - g) * (1 - e), rub * (1 - e), e, g * (1 - e)]; }
// sea grass grows in the lagoon near the islet and in patches elsewhere
export const meadow = (x, z) => { const y = height(x, z); if (y > -1.4 || y < -8) return 0; const a = sm((26 - len2(x - ISLET[0] - 8, z - ISLET[1] + 4)) / 9), b = sm((fb(x * .10 + 20, z * .10) - .55) / .1); return min(1, max(a * sm((fb(x * .2, z * .2) - .36) / .12), b * .8)) * sm((z - wall(x) - 14) / 5); };
void PI; void sqrt;
// what a button is called in a sentence: its picture, or by touch what it looks like
const TOUCHED = { photo: 'The big button', near: 'the ring', use: 'the door', up: 'The arrow up', down: 'the arrow down', lamp: 'the lamp button', ping: 'The ring', view: 'Spreading two fingers' };
export const named = W => k => W.input.chip(k) || TOUCHED[k] || '';
