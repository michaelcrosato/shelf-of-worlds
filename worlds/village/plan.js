// The lie of the land. x runs east, z runs south, metres. The square is round 0, 4; the hill climbs to the north; the stream crosses the south.
const { sin, cos, max, min, abs, hypot, PI, exp, sqrt } = Math, sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, clamp = (v, a, b) => max(a, min(b, v));
export const MAP = { org: [-76, -162], size: [152, 214] }, BOUNDS = [-62, -153, 62, 47], ICE = -.75, TREE = [0, 3], POND = [38, -3, 14.2, 11.2], BRIDGE = { x: 0, z0: 21.6, z1: 30.4, w: 3.6, rise: .85 }, TOWER = [-17.5, -11], FIRE = [6.2, 13.6];
export const TOW = { a: [46, -24], b: [27, -141] }, TOP = [14, -143];
const bend = (p, n = 8) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, q = e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3); o.push([q(0), q(1)]); } } o.push(p.at(-1)); return o; };
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return hypot(x - a[0] - dx * t, z - a[1] - dz * t); };

// ---- houses and other places that stand on level ground: [x, z, turn, width, depth, ...]
export const HOUSES = [
  { id: 'inn', x: -2.5, z: -15.2, ry: 0, w: 10.5, d: 7.6, up: 2, wall: [.86, .74, .56], wood: [.34, .19, .11], shut: [.10, .26, .20], balcony: 1, sign: 'THE WARM BEAR' },
  { id: 'bakery', x: 10.3, z: -13.8, ry: -.16, w: 8, d: 7.4, up: 1, wall: [.80, .52, .36], wood: [.42, .26, .15], shut: [.48, .10, .07], sign: 'BREAD' },
  { id: 'sleds', x: 18.2, z: -6.6, ry: -1.12, w: 7.6, d: 6.6, up: 1, wall: [.62, .70, .72], wood: [.30, .20, .14], shut: [.10, .20, .38], sign: 'SLEDS' },
  { id: 'east', x: 18.4, z: 11.8, ry: -1.75, w: 8, d: 7, up: 1, wall: [.86, .80, .68], wood: [.38, .20, .11], shut: [.44, .20, .07], balcony: 1 },
  { id: 'post', x: -18.8, z: 3.6, ry: PI / 2, w: 9.4, d: 7.6, up: 2, wall: [.70, .58, .62], wood: [.27, .16, .10], shut: [.32, .08, .10], sign: 'POST', balcony: 1 },
  { id: 'corner', x: -14.6, z: 16.0, ry: 2.25, w: 7.6, d: 6.6, up: 1, wall: [.88, .82, .72], wood: [.44, .27, .15], shut: [.08, .28, .30] },
  { id: 'west1', x: -33.5, z: 8.5, ry: 1.35, w: 7.6, d: 6.8, up: 1, wall: [.78, .62, .44], wood: [.30, .18, .11], shut: [.12, .22, .34], balcony: 1 },
  { id: 'west2', x: -33, z: -8, ry: 1.75, w: 8, d: 7, up: 1, wall: [.84, .80, .74], wood: [.36, .20, .12], shut: [.46, .12, .06] },
  { id: 'south1', x: -11.6, z: 38.6, ry: 1.25, w: 7.6, d: 6.8, up: 1, wall: [.82, .66, .46], wood: [.38, .22, .13], shut: [.10, .28, .22], balcony: 1 },
  { id: 'south2', x: 12.4, z: 38.2, ry: -1.4, w: 7.8, d: 6.8, up: 1, wall: [.70, .72, .74], wood: [.32, .19, .12], shut: [.46, .11, .08] },
  { id: 'cabin', x: 57.5, z: 10.5, ry: -2.1, w: 6.6, d: 5.8, up: 0, wall: [.46, .28, .17], wood: [.40, .24, .14], shut: [.42, .10, .06], logs: 1 },
  { id: 'hut', x: 32.6, z: -149.2, ry: -.75, w: 5.6, d: 4.8, up: 0, wall: [.44, .27, .16], wood: [.38, .23, .13], shut: [.10, .26, .20], logs: 1 },
  { id: 'barn', x: -48, z: -56, ry: 1.0, w: 8.4, d: 9.5, up: 0, wall: [.36, .20, .13], wood: [.34, .19, .12], shut: [.3, .2, .1], logs: 1, barn: 1 }
];
export const STALLS = [{ x: -9.4, z: -2.2, ry: 1.25, c: [.52, .08, .07], what: 'drinks' }, { x: -9.6, z: 7.4, ry: 1.75, c: [.09, .30, .24], what: 'lights' }, { x: 9.4, z: -1.6, ry: -1.3, c: [.70, .42, .10], what: 'sweets' }, { x: 10.4, z: 6.6, ry: -1.62, c: [.14, .22, .44], what: 'wool' }];

// ---- the ice. Under 0 is on it
const STREAM = bend([[38, 2], [40, 11], [32, 20], [17, 25], [0, 26], [-16, 25.4], [-30, 29], [-46, 33], [-64, 35], [-80, 36]], 5);
export function shore(x, z) { const p = (hypot((x - POND[0]) / POND[2], (z - POND[1]) / POND[3]) - 1) * POND[3]; let s = 40; if (z > -4) for (let i = 1; i < STREAM.length; i++) s = min(s, seg(x, z, STREAM[i - 1], STREAM[i])); s -= 2.5 + .35 * sin(x * .5 + z * .31); const k = .8; return -Math.log(exp(-p * k) + exp(-s * k)) / k + .30 * sin(x * .43 - z * .37) + .18 * sin(x * .9 + z * .8); }

// ---- the hill, before anything is cut into it
const FLAT = [...HOUSES.map(h => [h.x, h.z, hypot(h.w, h.d) * .5 + .6, 5]), [TOP[0], TOP[1], 5, 8], [TOW.a[0], TOW.a[1], 4, 7], [TOW.b[0], TOW.b[1], 4, 6], [TOWER[0], TOWER[1], 6, 5]];
function raw(x, z) {
  const t = clamp((-20.5 - z) / 118, 0, 1.2), up = 34 * (.30 * sm(t) + .70 * (t - .5 * max(0, t - .9) ** 2 / .3)), n = sin(x * .085 + .6) * sin(z * .07 + 1.1) + .5 * sin(x * .17 + z * .13) + .35 * sin(x * .05 - z * .15 + 2), wide = sm((-z - 14) / 30);
  const e = 24 * sm((abs(x + 2) - 40) / 44) * (.55 + .45 * sm((30 - z) / 40)) * (1 - .45 * sm((-z - 90) / 60)), s = 5 * sm((z - 42) / 14); return .22 + min(up, 33.5) + e + s + n * (.05 + 1.0 * wide + .6 * sm(e / 6));
}
const pads = FLAT.map(([x, z, r, s]) => [x, z, r, s, raw(x, z)]);
function land(x, z) { let h = raw(x, z); for (const [a, b, r, s, y] of pads) { const d = hypot(x - a, z - b) - r; if (d < s) h += (y - h) * (1 - sm(d / s)); } return h; }

// ---- the sled run
export const RUN = (() => {
  const P = bend([[14, -143], [11, -136], [1, -128], [-15, -122], [-30, -112], [-33, -99], [-20, -89], [2, -83], [17, -74], [19, -61], [6, -51.5], [-10, -46], [-17, -38.5], [-8, -31.5], [6, -30], [18, -27], [28, -19.5], [35, -9]], 7); let s = 0; const L = P.map((p, i) => { if (i) s += hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); return { x: p[0], z: p[1], s, y: land(p[0], p[1]) }; });
  for (let k = 0; k < 14; k++) { const Y = L.map(p => p.y); for (let i = 1; i < L.length - 1; i++) L[i].y = (Y[i - 1] + Y[i] * 2 + Y[i + 1]) / 4; } { const y0 = L[0].y; for (const p of L) { const u = max(0, p.s - 4), T = y0 - .190 * u + .00021 * u * u, k = .66 * sm((p.s - 2) / 10); p.y += (T - p.y) * k; } } L.at(-1).y = ICE + .02; for (let i = L.length - 2; i >= 0; i--) L[i].y = max(L[i].y, L[i + 1].y + (L[i + 1].s - L[i].s) * (L[i].s > s - 14 ? .012 : .05));
  L.forEach((p, i) => { const a = L[max(0, i - 2)], b = L[min(L.length - 1, i + 2)], l = hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; }); L.forEach((p, i) => { const a = L[max(0, i - 2)], b = L[min(L.length - 1, i + 2)]; p.k = (a.tx * b.tz - a.tz * b.tx) / max(1, b.s - a.s); }); for (let n = 0; n < 4; n++) { const K = L.map(p => p.k); L.forEach((p, i) => { p.k = (K[max(0, i - 1)] + 2 * K[i] + K[min(L.length - 1, i + 1)]) / 4; }); } return { P: L, len: s };
})();
export const JUMPS = [36, 100, 212], GATE = [9, RUN.len - 16];
const bump = s => { let y = 0; for (const j of JUMPS) { const d = s - j; if (d > -9 && d < 3) y += 1.75 * (d < 0 ? ((d + 9) / 9) ** 1.7 : 1 - sm(d / 2.4)); } return y; };
export function runPoint(s) { const L = RUN.P; let i = 1; while (i < L.length - 1 && L[i].s < s) i++; const a = L[i - 1], b = L[i], t = clamp((s - a.s) / (b.s - a.s || 1), 0, 1), m = k => a[k] + (b[k] - a[k]) * t; return { x: m('x'), z: m('z'), y: m('y') + bump(s), tx: m('tx'), tz: m('tz'), k: m('k'), s }; }
// where on the run a place is: d metres to its right (+) or left, s metres along
export function onRun(x, z) { const L = RUN.P; let bd = 1e9, r = null; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz || 1, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / q, 0, 1), ex = x - a.x - dx * t, ez = z - a.z - dz * t, d = ex * ex + ez * ez; if (d < bd) { bd = d; r = { i, t, ex, ez, a, b }; } } const { a, b, t, ex, ez } = r, tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t; return { d: sqrt(bd) * (tx * ez - tz * ex > 0 ? 1 : -1), s: a.s + (b.s - a.s) * t, y: a.y + (b.y - a.y) * t, k: a.k + (b.k - a.k) * t }; }
const HALF = 3.1;
function runY(q) { const a = abs(q.d), tilt = clamp(q.k * 5.5, -.26, .26), side = -tilt * clamp(q.d, -4.2, 4.2), end = sm((RUN.len - q.s) / 12) * sm(q.s / 7); return q.y + bump(q.s) * (1 - sm((a - 2.6) / 1.2)) + side * end + .85 * sm((a - HALF + .5) / 1.6) * end + .012 * a * a; }

// ---- paths people have trodden: [half width, points]
export const PATHS = [{ w: 1.7, p: bend([[0, 47], [.4, 38], [0, 30], [0, 22], [0, 14]]) }, { w: 1.4, p: bend([[11, 3], [16, 3.5], [21.6, 2.4], [26, 0]]) }, { w: 1.2, p: bend([[-8, -6], [-13, -7.6], [-15, -8.6]]) }, { w: 1.2, p: bend([[-8, 11], [-15, 10.5], [-23, 12], [-28.6, 9.8]]) }, { w: 1.1, p: bend([[-24, 11.6], [-26, 4], [-27.6, -6]]) }, { w: 1.2, p: bend([[-1.6, 34], [-5, 36.4], [-7.6, 37.6]]) }, { w: 1.2, p: bend([[1.6, 34.6], [5, 36.4], [8.4, 37.4]]) }, { w: 1.2, p: bend([[36, -13], [40, -17.4], [44, -22]]) }, { w: 1.1, p: bend([[14, 5.4], [14.6, 8.4], [14.8, 10.6]], 4) }, { w: 1.1, p: bend([[50.6, 2.6], [53, 5], [54.8, 7.6]], 4) }, { w: 1.2, p: bend([[14, -143], [20, -144.4], [25, -143], [29.4, -146]], 5) }];
export function path(x, z, reach = 4) { let d = hypot(x - TREE[0], (z - TREE[1]) * 1.04) - 12.4 - .5 * sin(Math.atan2(x, z) * 5); if (d > reach) d = reach; for (const q of PATHS) for (let j = 1; j < q.p.length; j++) { const a = q.p[j - 1], b = q.p[j]; if (min(a[0], b[0]) - 6 > x || max(a[0], b[0]) + 6 < x || min(a[1], b[1]) - 6 > z || max(a[1], b[1]) + 6 < z) continue; d = min(d, seg(x, z, a, b) - q.w); } return d; }

// ---- everything together, kept on a grid so that asking is cheap
const CELL = .5, W = Math.ceil(MAP.size[0] / CELL) + 2, H = Math.ceil(MAP.size[1] / CELL) + 2; let A = null, Q = null;
// worked out once, some rows at a time while the world opens (shape), or all at once if somebody asks before that
const build = () => { for (const _ of making()) void _; };
export function* shape() { if (!A) yield* making(); }
function* making() {
  // which blocks of 4 m the run and the trodden paths can touch at all, asked once in the middle of each
  const BW = (W >> 3) + 1, BH = (H >> 3) + 1, near = new Uint8Array(BW * BH); for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) { const x = MAP.org[0] + (i * 8 + 3.5) * CELL, z = MAP.org[1] + (j * 8 + 3.5) * CELL; near[j * BW + i] = (abs(onRun(x, z).d) < 15 ? 1 : 0) + (path(x, z, 6) < 3.4 ? 2 : 0); }
  yield; const A1 = new Float32Array(W * H), Q1 = new Float32Array(W * H).fill(99), row = j => { for (let i = 0; i < W; i++) {
    const x = MAP.org[0] + i * CELL, z = MAP.org[1] + j * CELL, k = j * W + i; let h = land(x, z); const by = near[(j >> 3) * BW + (i >> 3)]; if (by & 1 && z < 0 && z > -152 && x > -46 && x < 42) { const q = onRun(x, z), a = abs(q.d); if (a < 12) { const e = 1 - sm((a - HALF - 1.5) / 6.5); h += (runY(q) - h) * e; Q1[k] = q.s < .5 || q.s > RUN.len - .5 ? 99 : q.d; } }
    const d = z > -24 ? shore(x, z) : 9; if (d < 5) { const lip = ICE + .10 + .34 * sm(d / .9) + .30 * sm((d - .6) / 3.4), e = 1 - sm((d - 2.2) / 2.8), r = Q1[k] > 90 ? 1 : sm((abs(Q1[k]) - 3.2) / 3); h += (min(h, lip) - h) * e * r; if (d < .15) h = ICE - .25 * sm((.15 - d) / .7); } if (by & 2 && (d >= 5 || Q1[k] > 90)) { const p = path(x, z, 1.2); h -= .075 * (1 - sm((p + .1) / .6)); } A1[k] = h;
  } };
  for (let j = 0; j < H; j++) { row(j); if (j % 48 === 47) yield; } A = A1; Q = Q1;
}
const read = (a, x, z) => { const u = clamp((x - MAP.org[0]) / CELL, 0, W - 1.001), v = clamp((z - MAP.org[1]) / CELL, 0, H - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, q = j * W + i; return (a[q] * (1 - f) + a[q + 1] * f) * (1 - g) + (a[q + W] * (1 - f) + a[q + W + 1] * f) * g; };
export const ground = (x, z) => { if (!A) build(); return read(A, x, z); };
export const height = (x, z) => { const h = ground(x, z); return h < ICE + .03 && z > -24 ? ICE : h; };
export const lane = (x, z) => { if (!A) build(); return Q[clamp(Math.round((z - MAP.org[1]) / CELL), 0, H - 1) * W + clamp(Math.round((x - MAP.org[0]) / CELL), 0, W - 1)]; }; // metres off the middle of the run, 99 when nowhere near
export const icy = (x, z) => z > -24 && ground(x, z) < ICE + .03;
export const kind = (x, z) => icy(x, z) ? 'ice' : 'snow';
export const bridgeY = z => { const t = (z - BRIDGE.z0) / (BRIDGE.z1 - BRIDGE.z0) * 2 - 1; return .20 + BRIDGE.rise * max(0, 1 - t * t); };
export const towY = t => { const x = TOW.a[0] + (TOW.b[0] - TOW.a[0]) * t, z = TOW.a[1] + (TOW.b[1] - TOW.a[1]) * t; return [x, ground(x, z), z]; };
export const NODES = { s0: [0, 44], s1: [0, 33], s2: [0, 19], q1: [-3.0, 13.0], q2: [-6.4, 4.4], q3: [-4.4, -4.8], q4: [4, -5.2], q5: [6.2, 2.4], q6: [3.4, 9.8], e1: [16, 3.4], e2: [22.4, 1.8], w1: [-15, 10.6], w2: [-23, 12], w3: [-26, 3], w4: [-27.4, -5], n1: [-12.6, -7.4], i1: [-2.5, -8.8], b1: [9, -7.6], h1: [-6, 36.8], h2: [6.6, 36.8] };
export { sm, clamp, bend };
