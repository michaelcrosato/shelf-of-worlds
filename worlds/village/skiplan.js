// The mountain above the village, as numbers. x runs east, z runs south, metres, in the same coordinates as the village (plan.js): the top is far in the north, and the ways down end on the village's own hill.
// Nothing here is worked out until somebody goes up: shape() does it, some rows at a time, and high() is cheap from then on.
import { MAP, HOUSES, ground as home, height as homeHigh, onRun, bend, sm } from './plan.js';
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const { sin, cos, max, min, abs, hypot, exp, floor, sqrt, PI } = Math, sg = (a, m, s) => exp(-(((a - m) / s) ** 2));
export const SKI = { org: [-340, -1200], size: [680, 1440] }, CELL = 2, NX = SKI.size[0] / CELL, NZ = SKI.size[1] / CELL, TOP = [8, -1112], BASE = [-39, -31];
// the village's own ground, which stays as it is
export const HOME = [MAP.org[0], MAP.org[1], MAP.org[0] + MAP.size[0], MAP.org[1] + MAP.size[1]];
// the sun of this morning stands where the moon stands in the evening, so what lies in shade is worked out once for both
export const SUN = (v => { const l = hypot(...v); return v.map(q => q / l); })([.80, .315, .40]);

// ---- noise that repeats nowhere near
const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const vn = (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };

// ---- a way down: points every two metres, each with its height, the way it goes and how it bends
export class Line {
  constructor(id, P, o = {}) {
    this.id = id; this.half = 8; Object.assign(this, o); const Q = bend(P, 14), L = this.P = []; let s = 0, left = 0;
    for (let i = 0; i < Q.length; i++) { if (i) { const [a, b] = [Q[i - 1], Q[i]], l = hypot(b[0] - a[0], b[1] - a[1]); let t = left; while (t < l) { L.push({ x: a[0] + (b[0] - a[0]) * t / l, z: a[1] + (b[1] - a[1]) * t / l, s: 0, y: 0, tx: 0, tz: 1, k: 0 }); t += 2; } left = t - l; } }
    L.push({ x: Q.at(-1)[0], z: Q.at(-1)[1], s: 0, y: 0, tx: 0, tz: 1, k: 0 }); for (let i = 1; i < L.length; i++) L[i].s = s += hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z); this.len = s;
    L.forEach((p, i) => { const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], l = hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; }); L.forEach((p, i) => { const a = L[max(0, i - 3)], b = L[min(L.length - 1, i + 3)]; p.k = (a.tx * b.tz - a.tz * b.tx) / max(1, b.s - a.s); });
  }
  // the place s metres down it, d metres to its right (+) or left
  at(s, d = 0, o = {}) { const L = this.P, i = clamp(floor(s / 2), 0, L.length - 2), a = L[i], b = L[i + 1], t = clamp((s - a.s) / (b.s - a.s || 1), 0, 1), tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t; o.x = a.x + (b.x - a.x) * t - tz * d; o.z = a.z + (b.z - a.z) * t + tx * d; o.y = a.y + (b.y - a.y) * t; o.tx = tx; o.tz = tz; o.k = a.k; o.s = s; return o; }
  // where on it a place is: s along, d to the side. from: where it was a moment ago, or undefined for a look at all of it
  near(x, z, from, o = {}) { const L = this.P; let b = 0, bd = 1e12, i0 = 0, i1 = L.length - 1; if (from !== undefined) { i0 = max(0, floor(from / 2) - 12); i1 = min(i1, floor(from / 2) + 24); } for (let i = i0; i <= i1; i++) { const e = (L[i].x - x) ** 2 + (L[i].z - z) ** 2; if (e < bd) { bd = e; b = i; } } const p = L[b], ex = x - p.x, ez = z - p.z; o.s = clamp(p.s + ex * p.tx + ez * p.tz, 0, this.len); o.d = p.tx * ez - p.tz * ex; o.i = b; return o; }
}
// the way they all share at the end: down the west side of the village's hill, past the barn, between the bell tower and the inn, to the great fir
const LAST = [[-46, -166], [-54, -134], [-55.5, -112], [-51, -92], [-40, -69], [-34.5, -51], [-26, -37], [-16.4, -28.6], [-11.4, -21], [-10.4, -14], [-9.2, -8.8], [-6.2, -5.4], [-1, -5.2], [6, -5.8]];
const JOIN = [[-40, -205], [-43, -184]];
export const WAYS = {
  // wide and in the sun: long open bends
  sun: new Line('sun', [[...TOP], [-16, -1108], [-62, -1084], [-112, -1044], [-176, -986], [-196, -906], [-132, -838], [-74, -766], [-128, -688], [-206, -612], [-176, -520], [-94, -448], [-100, -366], [-142, -296], [-92, -236], ...JOIN, ...LAST], { half: 15, name: 'The sunny side', jumps: [[318, 1.0], [640, 1.2]] }),
  // through the firs, with the frozen fall on the way
  firs: new Line('firs', [[...TOP], [22, -1080], [52, -1022], [84, -952], [48, -884], [6, -826], [36, -760], [76, -700], [50, -632], [2, -574], [-8, -506], [40, -444], [78, -378], [40, -312], [-4, -258], ...JOIN, ...LAST], { half: 6.5, name: 'Through the firs', jumps: [[196, .9], [705, 1.1]], fall: 462 }),
  // along the ridge, steep, under the cornice
  ridge: new Line('ridge', [[...TOP], [44, -1094], [112, -1062], [186, -1006], [232, -928], [226, -842], [204, -762], [228, -676], [250, -590], [226, -506], [168, -444], [176, -366], [128, -292], [60, -238], [4, -214], ...JOIN, ...LAST], { half: 7.5, name: 'Under the ridge', jumps: [[560, 1.2], [860, 1.2]] })
};
export const IDS = ['sun', 'firs', 'ridge'];
// how far down each one the village's own hill begins
export const last = L => L.last ??= L.P.find(p => p.z > HOME[1] + 1).s;

// ---- the crest of the ridge: some metres east of the way under it
const CREST = WAYS.ridge.P.filter(p => p.z > -1070 && p.z < -470 && p.s < 900).map(p => [p.x - p.tz * -19, p.z + p.tx * -19]);
export function crest(z) { let i = 0; const C = CREST; if (z <= C[0][1]) return C[0][0]; while (i < C.length - 2 && C[i + 1][1] < z) i++; const a = C[i], b = C[i + 1], t = clamp((z - a[1]) / (b[1] - a[1] || 1), 0, 1); return a[0] + (b[0] - a[0]) * t; }
// how high it stands over the way: nothing at the notches, where one looks out over the whole range
export const wall = z => { const on = sm((z + 1035) / 40) * sm((-480 - z) / 60); return on * (3 + 9 * sm((z + 985) / 45) * sm((-868 - z) / 40) + 10 * sm((z + 806) / 40) * sm((-640 - z) / 46) + 2.4 * sin(z * .05)); };

// ---- the mountain before any way is cut into it
const ridged = (x, y) => 1 - abs(2 * vn(x, y) - 1);
function raw(x, z) {
  const u = (-162 - z) / 950, v = clamp(u, 0, 1.02); let y = 32.1 + 292 * (v + .0175 * sin(v * 18.8 + .5) + .0042 * sin(v * 50)); if (z < -1118) y -= (-1118 - z) * .55;
  const up = sm(u * 7), n = vn(x / 117 + 3, z / 104) - .5, m = vn(x / 41 + 9, z / 36 + 4) - .5, gul = ridged(x / 74 + n * .9 + 2, z / 230 + 5) - .5; y += up * (n * 20 + m * 6 + gul * 13 + (vn(x / 13, z / 15) - .5) * 1.4);
  // the shoulder in the west, a broad bowl under it, a back in the middle, and the land falling to the sides at the top
  const w = -232 - 30 * n; y += up * (74 * sm((w - x) / 95) * (.55 + .9 * ridged(z / 66 + x / 210, x / 160)) - 8 * sg(x, -132, 74) + 6 * sg(x, 10, 58)); y -= 46 * sm((-z - 880) / 240) * sm((abs(x - 40) - 120) / 200) * (x < 0 ? 1 : .4);
  // the ridge: it falls away on the far side as steep as snow will lie, and further
  const c = crest(z), on = sm((z + 1085) / 90) * sm((-420 - z) / 110), d = x - c; if (on > 0) { const h = wall(z); y += on * (d < 0 ? (h + 5) * exp(-((d / 21) ** 2)) + 9 * exp(-((d / 60) ** 2)) : h + 14 - .92 * d - (4 * ridged(z / 23, d / 90) + 3 * sin(d * .11 + z * .07)) * sm(d / 20)); } y += (1 - on) * 34 * sm((x - 205) / 120) * up;
  // bands of rock, where the ground breaks off for a few metres
  const g = sm((vn(x / 90 + 40, z / 70) - .52) / .14) * .9 + sm((-228 - x) / 30), q = y / 33 + n * 2.2 + .25, f = q - floor(q); if (g > 0) y += min(1, g) * up * (sm((f - .40) / .16) - f) * 8.5; return y;
}
// the sides of the valley round the village, and the ground between them and the mountain
function around(x, z) {
  const X = clamp(x, HOME[0] + .6, HOME[2] - .6), Z = clamp(z, HOME[1] + .6, HOME[3] - .6), d = hypot(x - X, z - Z), e = home(X, Z) + (8 + 37 * sm((20 - z) / 130) - home(X, Z)) * sm(d / 46), n = vn(x / 60, z / 55) - .5, side = sm((z + 178) / 150);
  return e + 5.5 * (1 - exp(-abs(x - X) / 10)) * side + side * (56 * sm((abs(x) - 84) / 210) * (.7 + .7 * ridged(x / 120, z / 90)) + 30 * sm((z - 70) / 170)) + n * 14 * sm(d / 50) + (vn(x / 17, z / 17) - .5) * 2 * sm(d / 20);
}
function land(x, z) { if (x > HOME[0] && x < HOME[2] && z > HOME[1] && z < HOME[3]) return home(x, z); const dz = HOME[1] - z, k = dz <= 0 ? 0 : sm(dz / 84), a = k < 1 ? around(x, z) : 0; return k > 0 ? a + (raw(x, z) - a) * k : a; }

// ---- everything together, on a net of two metres that is read with soft joints, the same way here and on the card (gfx/slope.js)
let H = null, D = null; export const net = () => ({ H, ...D });
const W1 = NX + 1, H1 = NZ + 1, SOFT = 19;
export function* shape() {
  if (H) return; const A = new Float32Array(W1 * H1), row = j => { const z = SKI.org[1] + j * CELL; for (let i = 0; i < W1; i++) A[j * W1 + i] = land(SKI.org[0] + i * CELL, z); }; for (let j = 0; j < H1; j++) { row(j); if (j % 24 === 23) yield; }
  const at = (x, z) => { const u = (x - SKI.org[0]) / CELL, v = (z - SKI.org[1]) / CELL, i = clamp(floor(u), 0, NX - 1), j = clamp(floor(v), 0, NZ - 1), f = u - i, g = v - j, k = j * W1 + i; return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + W1] * (1 - f) + A[k + W1 + 1] * f) * g; }, yT = at(...TOP) - 2;
  const side = new Float32Array(W1 * H1).fill(99), who = new Uint8Array(W1 * H1), deep = new Float32Array(W1 * H1).fill(99), sum = new Float32Array(W1 * H1), share = new Float32Array(W1 * H1), most = new Float32Array(W1 * H1); let n = 0;
  const smooth = (P, k, n, e = P.length - 1) => { for (let q = 0; q < n; q++) { let was = P[0][k]; for (let i = 1; i < e; i++) { const v = P[i][k]; P[i][k] = (was + 2 * v + P[i + 1][k]) / 4; was = v; } } };
  // how high each way lies: the land under it, made smooth, always down, with its jumps. It leans with the slope it crosses, only less. They all leave from one flat place, and meet at one height
  const lay = L => { const P = L.P, end = last(L), e = P.findIndex(p => p.s > end - 6), S = WAYS.sun, w = max(9, L.half); for (const p of P) { p.y = at(p.x, p.z); p.c = clamp((at(p.x - p.tz * w, p.z + p.tx * w) - at(p.x + p.tz * w, p.z - p.tx * w)) / (2 * w), -.6, .6) * .72; } smooth(P, 'c', 14); smooth(P, 'y', 26, e);
    for (const p of P) { const k = 1 - sm((p.s - 8) / 40); p.y += (yT - .10 * p.s - p.y) * k; p.c *= 1 - k; if (L !== S && p.s > end - 90) { const q = S.near(p.x, p.z, undefined, tmp), r = sm((p.s - end + 90) / 66); p.y += (S.at(q.s, 0, tmp).y - p.y) * r; } p.c *= 1 - sm((p.s - end + 60) / 50); } smooth(P, 'y', 6, e);
    for (let i = 1; i < e; i++) P[i].y = min(P[i].y, P[i - 1].y - .24); for (let i = e - 1; i >= 0; i--) P[i].y = max(P[i].y, P[i + 1].y + .22);
    for (const p of P) { for (const [s, h] of L.jumps) { const d = p.s - s; if (d > -14 && d < 5) p.y += h * (d < 0 ? ((d + 14) / 14) ** 1.7 : 1 - sm(d / 4.5)); } if (L.fall) { const d = p.s - L.fall; p.y += 2.7 * sm((d + 46) / 42) * (d < 0 ? 1 : 1 - sm(d / 2.6)) - 2.9 * (d > 0 ? sm(d / 2.6) * (1 - sm((d - 30) / 60)) : 0); } } };
  const tmp = {}, paint = (L, q) => { const R = L.half + SOFT, end = last(L), P = L.P; for (let m = 0; m < P.length; m++) { const p = P[m], o = P[min(m + 1, P.length - 1)]; if (p.s > end + 3) break; const g = m + 1 < P.length ? (o.y - p.y) / 2 : 0, i0 = max(0, Math.ceil((p.x - R - SKI.org[0]) / CELL)), i1 = min(NX, floor((p.x + R - SKI.org[0]) / CELL)), j0 = max(0, Math.ceil((p.z - R - SKI.org[1]) / CELL)), j1 = min(NZ, floor((p.z + R - SKI.org[1]) / CELL)), tilt = p.c - clamp(p.k * 7, -.13, .13);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = SKI.org[0] + i * CELL - p.x, z = SKI.org[1] + j * CELL - p.z, t = x * p.tx + z * p.tz; if (abs(t) > 1.8) continue; const d = p.tx * z - p.tz * x, a = abs(d) - L.half; if (a > SOFT) continue; const k = j * W1 + i, e = 1 - sm(a / SOFT), w = e * e * (1 - abs(t) * .5) + 1e-5; sum[k] += w * (p.y + g * t + tilt * clamp(d, -L.half - 5, L.half + 5)); share[k] += w; if (e > most[k]) most[k] = e; if (a < deep[k]) { deep[k] = a; side[k] = d; who[k] = q + 1; } } } };
  for (const id of IDS) { lay(WAYS[id]); yield; } for (const id of IDS) { paint(WAYS[id], n++); yield; }
  const cut = (j0, j1) => { for (let k = j0 * W1; k < j1 * W1; k++) { if (share[k] < 1e-6) continue; const z = SKI.org[1] + floor(k / W1) * CELL, x = SKI.org[0] + (k % W1) * CELL; if (z > HOME[1] && x > HOME[0] && x < HOME[2]) continue; A[k] += (sum[k] / share[k] - A[k]) * most[k] * (z > HOME[1] - 24 ? sm((HOME[1] - z) / 24) : 1); } }; for (let j = 0; j < H1; j += 90) { cut(j, min(H1, j + 90)); yield; }
  D = { side, who, deep }; H = A;
}
// soft joints: three by three points, each with its share
export function high(x, z) {
  const u = clamp((x - SKI.org[0]) / CELL, 1, NX - 1), v = clamp((z - SKI.org[1]) / CELL, 1, NZ - 1), i = floor(u + .5), j = floor(v + .5), f = u - i, g = v - j, a0 = .5 * (.5 - f) * (.5 - f), a1 = .75 - f * f, a2 = .5 * (.5 + f) * (.5 + f), b0 = .5 * (.5 - g) * (.5 - g), b1 = .75 - g * g, b2 = .5 * (.5 + g) * (.5 + g); let k = (j - 1) * W1 + i;
  const r0 = H[k - 1] * a0 + H[k] * a1 + H[k + 1] * a2; k += W1; const r1 = H[k - 1] * a0 + H[k] * a1 + H[k + 1] * a2; k += W1; return r0 * b0 + r1 * b1 + (H[k - 1] * a0 + H[k] * a1 + H[k + 1] * a2) * b2;
}
const inHome = (x, z) => x > HOME[0] + .5 && x < HOME[2] - .5 && z > HOME[1] + .5 && z < HOME[3] - .5;
// two stacks of wood stand between the bell tower and the inn. Last night's snow has made one long bank of them, and a small last jump
export const BANK = [-11.2, -18.2]; export const bank = (x, z) => { const a = abs(x - BANK[0]), d = z - BANK[1]; if (a > 5 || d < -8 || d > 5) return 0; return 1.5 * (1 - sm((a - 2.7) / 2.1)) * (d < .9 ? sm((d + 7.6) / 8.5) : 1 - sm((d - .9) / 3.1)); };
export const height = (x, z) => inHome(x, z) ? homeHigh(x, z) + (z < -12 && z > -27 && x < -5 && x > -17 ? bank(x, z) : 0) : high(x, z);
// what one skis on: 'piste' is groomed and fast, 'powder' deep and soft, 'ice' quick and hard. The last stretch on the village's hill has been packed by everybody
export function under(x, z) { if (inHome(x, z)) { const q = ending(x, z); return z > -24 || abs(q.d) < 6.5 ? 'piste' : 'powder'; } const k = clamp(Math.round((z - SKI.org[1]) / CELL), 0, NZ) * W1 + clamp(Math.round((x - SKI.org[0]) / CELL), 0, NX); return glaze(x, z, who1(k), D.deep[k]) > .5 ? 'ice' : D.deep[k] < 0 ? 'piste' : 'powder'; }
// where on the last stretch, which all of them share, a place is
export function ending(x, z) { const L = WAYS.sun, A = L.P, i0 = floor(last(L) / 2) - 4; let b = i0, bd = 1e12; for (let i = i0; i < A.length; i++) { const e = (A[i].x - x) ** 2 + (A[i].z - z) ** 2; if (e < bd) { bd = e; b = i; } } const p = A[b]; U.d = p.tx * (z - p.z) - p.tz * (x - p.x); U.s = p.s; return U; }
const U = {}, who1 = k => D.who[k];
// blue ice, where the wind on the ridge has taken the snow
export const glaze = (x, z, w, a) => w === 3 && a < 1 && z > -1040 && z < -520 ? sm((vn(x / 13 + 5, z / 19) - .60) / .10) : 0;
export { sm };
void HOUSES; void onRun; void cos; void sqrt; void PI;

// ---- the lift: from the foot of the hill to just under the top, over a lane kept free of trees
export const LIFT = { a: BASE, b: [-2, -1090], up: 9.6 };
export const LEN = hypot(LIFT.b[0] - LIFT.a[0], LIFT.b[1] - LIFT.a[1]), LU = [(LIFT.b[0] - LIFT.a[0]) / LEN, (LIFT.b[1] - LIFT.a[1]) / LEN];
export const offLift = (x, z) => { const ex = x - LIFT.a[0], ez = z - LIFT.a[1], t = clamp(ex * LU[0] + ez * LU[1], 0, LEN); return hypot(ex - LU[0] * t, ez - LU[1] * t); };
// the posts: closer where the ground bends. Each: metres along, height of the rope
export function posts() {
  const L = [], y = t => height(LIFT.a[0] + LU[0] * t, LIFT.a[1] + LU[1] * t); for (let t = 26; t < LEN - 20; t += 62) L.push({ t, y: y(t) + LIFT.up }); for (let n = 0; n < 5; n++) for (let i = 1; i < L.length - 1; i++) { const m = (L[i - 1].y + L[i + 1].y) / 2; L[i].y = clamp(L[i].y + (m - L[i].y) * .5, y(L[i].t) + 7.4, y(L[i].t) + 14); } const g = y(0) + 4.2, h = y(LEN) + 4.0; return [{ t: 0, y: g, end: 1 }, ...L, { t: LEN, y: h, end: 1 }];
}
