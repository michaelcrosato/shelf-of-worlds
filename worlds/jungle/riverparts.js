// The five parts of the river, each built a little at a time when it is needed: ground, rock, what people left there long ago, and the green. Each has one great thing at every bend, and room round it.
import { THREE } from '../../engine/world.js';
import { Geo, LAYER, random, curve } from '../../engine/gfx/geo.js';
import { paintMap, tints } from '../../engine/gfx/foliage.js';
import { sculpt, ball, limb, smin } from '../../engine/gfx/sculpt.js';
import { steam } from '../../engine/gfx/weather.js';
import { RUN, PARTS, GATE, HEAD, CAVE, DOCK, LOW, SEA, ground, slopeR, deepAt, fbm, noise, clamp, smooth, lerp } from './riverplan.js';
import { face, crag, boulderGeo, ROCK } from './land.js';
import { root, dressed, STONE } from './stone.js';
import { falls, mist } from './water.js';
const { max, min, abs, hypot, sin, cos, PI, floor, ceil, sqrt, atan2, sign } = Math;
export const P = (s, q = 0) => RUN.place(s, q), yaw = s => { const p = P(s); return atan2(p[2], p[3]); }, wide = s => RUN.width(s), lvl = s => RUN.base(s);
const STON = { ...STONE, river: 1 }, WARM = [1.06, 1.0, .86];

// ---- the ground of one part, laid out along the river: close together at the water's edge, wide apart up the slope
const OUT = [0, .5, 1.2, 2.3, 4, 6.4, 10, 15.5, 23, 33, 46], INN = [.94, .84, .70, .50, .26];
export function* bed(W, i, o = {}) {
  const A = PARTS[i], s0 = A.s0 - (i ? 0 : 0), s1 = A.s1 + (i < 4 ? 0 : 60), low = W.R.quality.lod < .7, ds = low ? 3.2 : 2.5, nr = ceil((s1 - s0) / ds), far = o.far || 46, D = OUT.filter(d => d <= far),
    C = [...D.map(d => [1, d]).reverse(), ...INN.map(k => [k, 0]), [0, 0], ...INN.map(k => [-k, 0]).reverse(), ...D.map(d => [-1, -d])], nc = C.length - 1, g = new Geo(3); g.set({ l: 'litter', c: [1, 1, 1], u: 1 });
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const Q = [];
  for (let r = 0; r <= nr; r++) { const s = lerp(s0, s1, r / nr), w = wide(s);
    for (let c = 0; c <= nc; c++) { const [k, d] = C[c], p = P(s, k * w + d), y = min(ground(p[0], p[1]), o.cap !== undefined && d > 0 ? lvl(s) + o.cap : 1e9); Q.push([p[0], y, p[1]]); x0 = min(x0, p[0]); x1 = max(x1, p[0]);
    z0 = min(z0, p[1]); z1 = max(z1, p[1]); } if (r % 14 === 13) yield; }
  const at = (r, c) => Q[clamp(r, 0, nr) * (nc + 1) + clamp(c, 0, nc)]; for (let r = 0; r <= nr; r++) for (let c = 0; c <= nc; c++) { const a = at(r - 1, c), b = at(r + 1, c), d = at(r, c - 1), e = at(r, c + 1),
    u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - d[0], e[1] - d[1], e[2] - d[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], f = n[1] < 0 ? -1 : 1, p = at(r, c);
    g.v(...p, n[0] * f, n[1] * f, n[2] * f, p[0], p[2], [1, 1, 1], 1); } for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { const q = r * (nc + 1) + c; g.i.push(q, q + nc + 2, q + nc + 1, q, q + 1, q + nc + 2); }
  yield; const org = [x0 - 2, z0 - 2], size = [x1 - x0 + 4, z1 - z0 + 4], e = {}, city = i === 3, shore = i === 4;
    const splat = paintMap(W.R, { org, size }, 256, (x, z) => { RUN.near(x, z, e); const d = abs(e.q) - e.w, n = fbm(x * .11, z * .11, 3), sl = d > 0 ? slopeR(x, z)[0] : 0,
    rock = max(smooth(.55, .95, sl), d < 1.5 ? (i === 1 || i === 2 ? .8 : .25) * smooth(-3, 0, d) : 0), sand = d < 0 ? .95 - .5 * smooth(.55, .7, n) : shore ? smooth(7, 1, d + n * 3) : smooth(2.2, .4, d) * .6,
    m = smooth(.34, .56, n + (city ? .1 : .06) + .14 * smooth(9, 2, d)) * (1 - rock) * (1 - sand); const wood = i === 0 || i === 2 ? .62 : .3;
    return [(1 - rock) * (1 - sand) * (1 - m * (1 - wood)), m * (1 - wood), rock * (1 - sand * .5), sand]; });
  W.add(g, { cells: [70, 70], ground: true, dens: 0, cast: i > 0 && i < 3, river: 1, terrain: { splat, on: { org, size }, tile: [.42, .36, .29, .30], lays: [LAYER.litter, LAYER.moss, LAYER.cliff, LAYER.trod] } }); yield;
}
// a rock face beside the river from s0 to s1. side 1 left, -1 right. H: how high, off: how far out its foot is
function* cliff(W, g, s0, s1, side, H, o = {}) { g.set({ l: 'cliff', c: [1, 1, 1], u: .115 }); const L = o.len || 22, n = ceil((s1 - s0) / L), nu = o.nu || 15, nv = o.nv || 14;
  for (let i = 0; i < n; i++) { const a = lerp(s0, s1, i / n), b = lerp(s0, s1, (i + 1) / n);
  face(g, (u, v) => { const s = side > 0 ? lerp(a, b, u) : lerp(b, a, u), h = H(s), y = lvl(s) - 3 + (h + 3) * v, k = crag(s * 1.0 + side * 90 + 300, y + 40), up = clamp((y - lvl(s)) / h),
  ent = smooth(0, .05, up) * smooth(1.02, .9, up), over = (o.over ?? 1.6) * smooth(.25, .9, up) * noise(s * .045 + side * 7, 3), out = .5 + 2.6 * (1 - up) * -.1 - k * 3.6 * ent * (o.k ?? 1) + 2.6 - over * 1.6,
  p = P(s, side * (wide(s) + (o.off || 0) + max(-.5, out))); return [p[0], y + (v === 1 ? -.3 : 0), p[1], s * side, .42 + .58 * smooth(-1, 12, y - lvl(s) + 3 * noise(s * .2, y * .2))]; }, nu, nv); yield; } }
// ---- trees that lean over the water: a trunk bent towards the light, with clouds of leaves along it. L: the list of the green
function lean(g, L, R, s, side, o = {}) {
  const w = wide(s), d = o.d ?? R(1.4, 4.5), a = P(s, side * (w + d)), over = o.over ?? R(.15, .75), h = o.h ?? R(8.5, 12.5), t = P(s + R(-5, 5), side * w * (1 - over * 1.35)), y0 = ground(a[0], a[1]) - .5, y = lvl(s),
    r = o.r ?? R(.34, .62), m = [lerp(a[0], t[0], .22), lerp(y0, y + h, .62), lerp(a[1], t[1], .22)],
    Q = curve([[a[0], y0, a[1]], [lerp(a[0], m[0], .35), lerp(y0, m[1], .5), lerp(a[1], m[2], .35)], m, [lerp(m[0], t[0], .55), y + h * .93, lerp(m[2], t[1], .55)], [t[0], y + h, t[1]]], 13);
    g.set({ l: 'bark', c: [.80, .74, .64], u: .32 });
    g.tube(Q, f => r * (1.35 * (1 - f) ** 2.2 + .9 - .62 * f), 7, { keep: 1, ur: 1.6, col: (f, u) => { const k = .66 + .5 * noise(f * 16 + s, u * 5), m = smooth(.5, .75, noise(f * 7 + s, 3)) * .5;
    return [.80 * k * (1 - m * .5), .76 * k, .62 * k * (1 - m * .6), .5 + .5 * f]; } });
  for (let i = 0; i < 4; i++) { const b = R(0, 6.3);
    root(g, [[a[0] + cos(b) * r * .5, y0 + 1.3, a[1] + sin(b) * r * .5], [a[0] + cos(b) * r * 1.8, y0 + .75, a[1] + sin(b) * r * 1.8], [a[0] + cos(b) * r * 4, ground(a[0] + cos(b) * r * 4, a[1] + sin(b) * r * 4) - .15,
    a[1] + sin(b) * r * 4]], r * .42, r * .12, { k: 5, n: 6 }); }
  const n = o.n ?? 4; for (let i = 0; i < n; i++) { const p = Q[floor(lerp(6, 13, (i + R(0, .8)) / n))];
    put(L, 'crown', p[0] + R(-2, 2), p[1] + R(.4, 1.8), p[2] + R(-2, 2), R(.75, 1.2), { c: o.c || [R(.75, 1.1), R(.92, 1.08), R(.7, .95)] }); } for (let i = 0; i < (o.vines ?? 2); i++) { const p = Q[floor(R(6, 12.9))];
    put(L, 'drape', p[0], p[1] - .1, p[2], R(.7, 1.6), { ry: R(0, 6.3) }); } return Q;
}
export const put = (L, kind, x, y, z, s, o = {}) => L.push({ kind, x, y, z, s, ry: (x * 7.3 + z * 3.1) % 6.283, c: [.86 + .24 * noise(x, z), .92 + .16 * noise(z, x), .72 + .2 * noise(x * 2, z)], ...o });
// low green along both banks, thinner where the eye should rest
function banks(L, R, s0, s1, n, o = {}) { for (let i = 0; i < n; i++) { const s = R(s0, s1), side = R() < .5 ? 1 : -1, d = R() ** 1.7 * (o.deep || 17) + (o.from ?? .5), p = P(s, side * (wide(s) + d)), y = ground(p[0], p[1]);
  if (y < lvl(s) + .12 || slopeR(p[0], p[1])[0] > 1.5 || o.not?.(s, side, d)) continue; const q = R(), b = smooth(1, 7, d), k = o.kinds || [.40, .62, .78, .86, .93];
  put(L, q < k[0] ? 'fern' : q < k[1] ? 'elephant' : q < k[2] ? 'bush' : q < k[3] ? 'treefern' : q < k[4] ? 'banana' : 'palm', p[0], y - .05, p[1], R(.6, 1.15) * (.7 + .45 * b)); } }
// green hills in rows beyond the trees, paler the further off. at: their middle, list: [near edge, far edge, how high, from angle, to angle]
export function hills(W, at, y, list) { const g = new Geo(91); g.set({ l: 'hedge', c: [.4, .56, .34], u: .035 });
  for (const [r0, r1, h, a0, a1] of list) g.surf((u, v) => { const a = lerp(a0, a1, u), r = lerp(r0, r1, v), k = sin(PI * v) ** .8 * smooth(0, .10, u) * smooth(1, .90, u), n = .30 + 1.15 * fbm(a * 5 + r0, r0 * .1, 4);
  return [at[0] + cos(a) * r, y - 2 + h * k * n + 3 * noise(a * 46, v * 7) * k, at[1] + sin(a) * r]; }, 56, 6, { both: false, size: [r0 * (a1 - a0), r1 - r0], col: (u, v) => { const k = .66 + .5 * noise(u * 80, v * 8);
  return [.26 * k, .40 * k, .19 * k, .5 + .5 * v]; } }); W.add(g, { cast: false }); }
// round stones, by themselves and in heaps. list: [x, y, z, size]
function stones(W, list, seed = 3, o = {}) { const V = [0, 1].map(k => ({ g: boulderGeo(seed + k, k ? 9 : 12, k ? 5 : 7, o.c).geometry(), L: [] })); list.forEach((p, i) => V[p[3] > .9 ? 0 : 1].L.push(p));
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), R = random(seed * 7);
  for (const v of V) { if (!v.L.length) continue; const m = new THREE.InstancedMesh(v.g, W.mat({ ...ROCK, mossy: o.mossy ?? .5, river: 1 }), v.L.length);
  v.L.forEach((p, i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(p[0], p[1], p[2]), q.setFromEuler(e.set(R(-.3, .3), R(0, 6.3), R(-.3, .3))), new THREE.Vector3(p[3] * R(.9, 1.25), p[3] * R(.75, 1.1), p[3] * R(.9, 1.2)))));
  m.computeBoundingSphere(); W.R.add(m, { cast: true, mirror: v === V[0] ? undefined : false }); } }
const standing = (s0, s1) => RUN.stones.filter(q => q.s >= s0 && q.s < s1 && q.r < 3).map(q => [q.x, lvl(q.s) - q.r * .28, q.z, q.r * 1.08]);
const block = (S, q) => { const y = lvl(q.s); S.post(q.x, q.z, q.r * .96, { y0: y - 4, y1: y + q.r * .9, cam: q.r > 1.2 }); };
const edgeStones = (R, s0, s1, n, big = 1) => Array.from({ length: n }, () => { const s = R(s0, s1), side = R() < .5 ? 1 : -1, d = R(-2.2, 1.6), p = P(s, side * (wide(s) + d)), z = (R() ** 2 * 1.2 + .25) * big;
  return [p[0], min(ground(p[0], p[1]), lvl(s) + .9) + z * .22, p[1], z]; });

// ==== 1. the green tunnel
export function* tunnel(W, K) {
  const L = K.plants, R = random(2101), g = new Geo(31), S = W.space; yield* bed(W, 0); for (const q of RUN.stones) if (q.s < 222) block(S, q);
  // the cave it comes out of: a throat of rock, dark, with the light at its end
  { const c = new Geo(32); c.set({ l: 'cliff', c: [1, 1, 1], u: .115 }); const n = 13;
    c.surf((u, v) => { const s = lerp(4, CAVE + 5, v), a = lerp(-.62, PI + .62, u), w = wide(s) + 1.6, k = 1 + .22 * (noise(u * 9, s * .22) - .5) + .10 * (noise(u * 21, s * .6) - .5), h = 6.4 + 2.4 * v,
    p = P(s, cos(a) * w * k * (1 + .2 * v)); return [p[0], lvl(s) - .4 + max(-3, sin(a) * h * k), p[1]]; }, 22, n, { both: false, size: [24, 40], col: (u, v) => { const k = .5 + .5 * noise(u * 14, v * 20);
    return [.62 * k, .64 * k, .60 * k, .25 + .6 * v ** 3]; } }); W.add(c, { ...ROCK, river: 1, side: THREE.DoubleSide, dens: 1 });
    const m = new Geo(33); m.set({ l: 'cliff', c: [1, 1, 1], u: .115 }); m.surf((u, v) => { const a = lerp(-.62, PI + .62, u), w0 = wide(CAVE + 5) + 1.6, r = 1 + v * 2.3, k = 1 + .22 * (noise(u * 9, (CAVE + 5) * .22) - .5),
      s = CAVE + 5 + 2.2 * sin(v * PI * .8) + 2.4 * noise(u * 11, v * 6) * v - 12 * v * v, p = P(s, cos(a) * w0 * 1.2 * k * r); return [p[0], lvl(CAVE) - .4 + max(-3, sin(a) * (8.8 * k) * (1 + v * 1.2)) + 2 * v * noise(u * 7, 4),
      p[1]]; }, 26, 7, { both: false, size: [30, 14], col: (u, v) => { const k = .6 + .5 * noise(u * 20, v * 9); return [.72 * k, .74 * k, .66 * k, .5 + .5 * v]; } });
      W.add(m, { ...ROCK, mossy: .85, river: 1, side: THREE.DoubleSide }); for (let i = 0; i < 26; i++) { const a = R(.15, PI - .15), p = P(CAVE + 5.6 + R(0, 1.6), cos(a) * (wide(CAVE) + 2) * 1.16);
      put(L, i % 4 ? 'drape' : 'fern', p[0], lvl(CAVE) + sin(a) * 9 + R(-.2, .8), p[1], R(.6, 1.5), { ry: PI / 2 + R(-.4, .4) }); } } yield;
  // leaning trees by turns from either side, close at first, then with gaps where light falls in
  const at = [[54, 1], [58, -1], [66, 1], [71, -1], [80, -1], [86, 1], [97, -1], [103, 1], [111, 1], [120, -1], [131, 1], [138, -1], [169, 1], [176, -1], [186, 1], [193, -1], [203, 1], [211, -1]];
    for (const [s, side] of at) { const Q = lean(g, L, R, s, side, { n: s > 60 && s < 200 ? 5 : 4 }); K.boughs.push({ s, side, Q });
    if (R() < .6) lean(g, L, R, s + R(2, 4), side, { over: R(0, .3), h: R(6, 9), r: R(.22, .36), n: 2, d: R(3, 7), vines: 1 }); } yield;
  // the great fig whose roots stand in the river like the door of a hall
  { const s = 154, y = lvl(s), w = wide(s), arch = (d, h, r, k, ph) => { const Q = [];
    for (let i = 0; i <= 22; i++) { const u = i / 22, a = PI * u, c = cos(a), p = P(s + d + 1.1 * sin(u * 9 + ph), c * (w + 2.6 + ph * .2) * (1 + .06 * sin(u * 13 + ph)));
    Q.push([p[0], y - 1.6 + (h + 1.6) * sin(a) ** .62 + .35 * sin(u * 11 + ph), p[1]]); } root(g, Q, r, r * .86, { k, n: 46, c: [.86, .80, .68] }); return Q; }; const A = arch(0, 8.6, 1.05, 9, 0); arch(1.3, 7.9, .62, 7, 2);
    arch(-1.4, 9.3, .70, 7, 4); arch(.5, 10.2, .5, 6, 1); arch(2.4, 8.9, .34, 6, 5); K.arch = { s, Q: A };
    for (let i = 0; i < 9; i++) { const f = (i + .5) / 9, p = A[clamp(round(f * 22), 0, 22)], e = i % 2 ? 1 : -1;
      root(g, [[p[0], p[1], p[2]], [p[0] + e * R(.5, 1.4), p[1] - R(1.5, 3), p[2] + R(-.6, .6)], [p[0] + e * R(.4, 1.6), max(y - 1.5, p[1] - R(4, 9)), p[2] + R(-.8, .8)]], .16, .06, { k: 5, n: 8 });
      } for (const e of [1, -1]) for (let i = 0; i < 5; i++) { const p = P(s + R(-2, 3), e * (w + R(2, 4))), t = P(s + R(-6, 7), e * (w + R(5, 13)));
      root(g, [[p[0], y + R(1, 3), p[1]], [lerp(p[0], t[0], .5), max(ground(t[0], t[1]), y) + 1.0, lerp(p[1], t[1], .5)], [t[0], ground(t[0], t[1]) - .2, t[1]]], .6, .16, { k: 6, n: 9 }); }
    const c = P(s, 0); root(g, [[c[0], y + 8.4, c[1]], [c[0] + .8, y + 13, c[1] + .5], [c[0] - .5, y + 19, c[1] - .4], [c[0] + 1, y + 25, c[1]]], 1.7, .7, { k: 9, n: 10 });
      for (let i = 0; i < 20; i++) { const a = i * 2.4, q = 1.5 + 8.5 * sqrt(i / 20); put(L, 'crown', c[0] + cos(a) * q, y + 15 + R(-1.5, 5) - q * .35, c[1] + sin(a) * q, R(1.1, 1.7), { c: [.9, 1.02, .72] }); } for (let i = 0;
      i < 12; i++) { const p = A[floor(R(3, 19.9))]; put(L, 'drape', p[0] + R(-1, 1), p[1] - .3, p[2], R(.9, 2), { ry: PI / 2 + R(-.5, .5) }); } } yield;
  // the wood behind: tall stems in the haze, and their roof
  for (let i = 0; i < 64; i++) { const s = R(CAVE + 12, 232), side = i % 2 ? 1 : -1, d = R(7, 38), p = P(s, side * (wide(s) + d)), y = ground(p[0], p[1]), h = R(13, 22), r = R(.22, .55);
    g.set({ l: 'bark', c: [.62, .60, .54], u: .3 }); g.tube([[p[0], y - .4, p[1]], [p[0] + R(-.5, .5), y + h * .5, p[1] + R(-.5, .5)], [p[0] + R(-1, 1), y + h, p[1] + R(-1, 1)]], t => r * (1.25 - .6 * t), 6,
    { keep: 1, ur: 1.2 }); for (let k = 0; k < 2; k++) put(L, 'crown', p[0] + R(-2.5, 2.5), y + h * R(.72, 1.02), p[1] + R(-2.5, 2.5), R(1.0, 1.7)); }
  W.add(g, { cells: [46, 46], mossy: .55, bump: 1.3, river: 1 }); yield; banks(L, R, CAVE + 8, 226, 560, { deep: 15 });
    for (let i = 0; i < 16; i++) { const s = R(60, 215), side = i % 2 ? 1 : -1, p = P(s, side * (wide(s) + R(.6, 3)));
    put(L, 'bloom', p[0], max(ground(p[0], p[1]), lvl(s)), p[1], R(.7, 1.2), { c: [[1.6, .28, .55], [1.7, .9, .16], [1.6, 1.5, 1.4]][i % 3] }); } stones(W, [...standing(0, 222), ...edgeStones(R, CAVE + 6, 224, 54)], 5,
    { mossy: .8 }); yield;
  K.beam(56, [[70, -1.5, 3.0], [92, 2, 3.4], [116, -1, 3.8], [144, 2.4, 4.2], [165, -1.5, 5], [182, 1.4, 3.6], [199, -2, 4]]);
}
const { round } = Math;

// ==== 2. the canyon of faces. One head, carved once, set up many times: brow, heavy lids, a broad nose, full lips, a band across the forehead and discs at the ears
export function* headGeo(h) {
  const f = (x, y, z) => { const X = abs(x); let d = ball(x, y, z, [0, .02, -.05], [.80, 1.04, .72]); d = smin(d, ball(x, y, z, [0, -.52, .16], [.60, .52, .52]), .3); d = max(d, -(z + .42)); // jaw, and a flat back
    d = smin(d, ball(X, y, z, [.40, -.18, .40], [.26, .22, .22]), .22); d = smin(d, limb(X, y, z, [.10, .30, .62], [.62, .26, .38], .085, .075), .10); d = smin(d, limb(x, y, z, [0, .30, .60], [0, -.16, .80], .085, .135), .10);
      d = smin(d, ball(X, y, z, [.13, -.17, .70], [.12, .09, .11]), .08); /* nose */
    d = smin(d, ball(X, y, z, [.33, .10, .53], [.20, .105, .125]), .035); d = max(d, -(limb(X, y, z, [.17, .055, .68], [.50, .045, .54], .020, .018)));
      /* lids, and the line where they meet */ d = smin(d, limb(X, y, z, [.0, -.42, .665], [.25, -.44, .56], .072, .040), .045); d = smin(d, limb(X, y, z, [.0, -.545, .645], [.20, -.525, .56], .085, .045), .045);
      d = max(d, -(limb(X, y, z, [0, -.480, .76], [.30, -.470, .58], .016, .013))); d = smin(d, ball(x, y, z, [0, -.80, .50], [.24, .15, .17]), .12);
    const band = max(ball(x, y, z, [0, .30, -.05], [.90, 1.04, .84]), abs(y - .62) - .15); d = smin(d, band, .04); d = min(d, max(ball(x, y, z, [0, .30, -.05], [.98, 1.12, .92]), abs(y - .80) - .045));
      d = smin(d, max(ball(x, y, z, [0, .62, -.1], [.74, .86, .66]), -(y - .82)), .05);
      for (let i = -3; i <= 3; i++) { const a = i * .30; d = smin(d, limb(x, y, z, [sin(a) * .80, .84, cos(a) * .72 - .1], [sin(a) * .62, 1.42 - abs(i) * .05, cos(a) * .52 - .15], .10, .075), .05);
      } d = smin(d, ball(x, y, z, [0, .63, .80], [.13, .13, .07]), .04);
    const e = hypot(y + .06, z - .02) - .235; d = min(d, max(e, abs(X - .86) - .11)); d = max(d, -(max(hypot(y + .06, z - .02) - .10, abs(X - 1.0) - .09)));
      d = smin(d, limb(X, y, z, [.86, -.30, .02], [.80, -.78, .06], .075, .10), .06); return d + .012 * (noise(x * 7 + 3, y * 7 + z * 5) - .5); };
  // the stone is felt out a few layers at a time, so that nobody on the raft notices the work; only then is it carved (sculpt asks for the same places in the same order)
  const lo = [-1.10, -1.16, -.52], hi = [1.10, 1.58, 1.0], N = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1), F = new Float32Array(N[0] * N[1] * N[2]); let c = 0;
  for (let k = 0; k < N[2]; k++) { for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) F[c++] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); if (k % 4 === 3) yield; } c = 0;
  const S = sculpt((x, y, z) => c < F.length ? F[c++] : f(x, y, z), lo, hi, h); yield; const g = new Geo(3); g.set({ l: 'temple', c: WARM, u: 1.2 });
    return dressed(g, S, [1.12, 1.05, .90], .62, (x, y, z, n) => .22 + .78 * smooth(-.30, .62, f(x + n[0] * .13, y + n[1] * .13, z + n[2] * .13) / .13));
}
export const HEADS = [ // [s, q beyond the edge, turn towards the water, size, sink, tilt]
  [250, 1, .4, .62, 6.0, .4, .00], [252, -1, .6, .62, 6.2, .6, .02], [HEAD.s + .5, 0, 0, 2.75, 4.5, 1.1, .5], [327, 1, 1.2, .45, 4.8, 2.4, -.10], [345, -1, -.4, .85, 9.0, 1.0, .0], [379, 1, .8, .5, 5.0, 1.0, .06],
    [374, -1, .8, .4, 4.6, .5, -.05]];
export function* canyon(W, K) {
  const L = K.plants, R = random(2202), S = W.space, g = new Geo(41), low = W.R.quality.lod < .7; yield* bed(W, 1, { far: 6.4, cap: .7 }); for (const q of RUN.stones) if (q.s >= 222 && q.s < 408) block(S, q);
  const H = s => lerp(7, 30, smooth(218, 240, s)) * (1 + .25 * (noise(s * .05, 8) - .5)) * lerp(1, .55, smooth(398, 416, s)), Hs = side => side > 0 ? s => H(s) * lerp(1, .46, smooth(224, 246, s)) : H;
    for (const side of [1, -1]) yield* cliff(W, g, 219, 414, side, Hs(side), { nu: low ? 12 : 16, nv: low ? 12 : 16 });
  W.add(g, { ...ROCK, mossy: .42, hang: .34, river: 1, cells: [40, 40], dens: 1 }); yield;
  // the faces
  const geo = (yield* headGeo(low ? .102 : .056)).geometry(); yield; const m = new THREE.InstancedMesh(geo, W.mat({ ...STON, hang: .30, mossy: .62, bump: 1.5 }), HEADS.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(),
    e = new THREE.Euler(0, 0, 0, 'YXZ'); HEADS.forEach(([s, side, off, turn, size, sink, tilt], i) => { const mid = !side, p = P(s, mid ? HEAD.q : side * (wide(s) + off + size * .10)), a = yaw(s) + PI,
    ry = mid ? a + .5 : a + side * turn; q.setFromEuler(e.set(mid ? -.50 : -.06, ry, mid ? .42 : tilt));
    m.setMatrixAt(i, M.compose(new THREE.Vector3(p[0], lvl(s) + size * 1.12 - sink, p[1]), q, new THREE.Vector3(size, size, size))); K.heads.push({ x: p[0], y: lvl(s) + size * .9, z: p[1], s, size }); });
    m.computeBoundingSphere(); W.R.add(m, { cast: true }); yield;
  // orchids and a small tree on the fallen one, green on the brows of the others, and curtains from the rim
  { const h = K.heads[2], O = [[1.5, .3, .9], [1.7, 1.5, 1.6], [1.6, .55, .2], [1.0, .35, 1.6]]; for (let i = 0; i < 26; i++) { const a = R(0, 6.3), r = R(.4, 3.3);
    put(L, i % 3 === 2 ? 'fern' : 'bloom', h.x + cos(a) * r, h.y + 1.7 - r * .55 + R(-.3, .5), h.z + sin(a) * r, R(.6, 1.15), i % 3 === 2 ? {} : { c: O[i % 4] });
    } lean(g2, L, R, HEAD.s + 1, 1, { d: -wide(HEAD.s) - 1.2, over: .92, h: 9.5, r: .2, n: 3, vines: 1 }); for (const k of [0, 1, 3, 4, 5, 6]) { const q = K.heads[k];
    for (let i = 0; i < 5; i++) { const a = R(0, 6.3); put(L, i % 2 ? 'fern' : 'bush', q.x + cos(a) * q.size * .55, q.y + q.size * .62, q.z + sin(a) * q.size * .5, R(.7, 1.3)); } } }
  for (let i = 0; i < 120; i++) { const s = R(226, 408), side = i % 2 ? 1 : -1, h = Hs(side)(s), p = P(s, side * (wide(s) + R(.9, 2.4))), rim = R() < .55;
    put(L, 'drape', p[0], lvl(s) + (rim ? h * R(.9, 1.0) : h * R(.25, .8)), p[1], R(1.1, 2.6), { ry: yaw(s) + side * PI / 2 * -1 });
    if (rim && i % 3 === 0) put(L, i % 2 ? 'bush' : 'fern', p[0], lvl(s) + h * .97, p[1], R(1, 1.8)); } for (let i = 0; i < 26; i++) { const s = R(224, 408), side = i % 2 ? 1 : -1, p = P(s, side * (wide(s) + R(5, 9)));
    put(L, 'crown', p[0], lvl(s) + Hs(side)(s) + R(1, 3.4), p[1], R(1.1, 1.8)); }
  W.add(g2, { mossy: .5, river: 1 }); g2 = new Geo(43); banks(L, R, 226, 404, 60, { deep: 2.6, from: -.2, kinds: [.7, .85, 1, 1, 1] }); stones(W, [...standing(222, 408), ...edgeStones(R, 226, 404, 44)], 11, { mossy: .7 }); yield;
  // water that comes from the lips of the great one, and mist where it falls. Then the gate
  { const h = K.heads[4], p = P(h.s, 0), a = atan2(p[0] - h.x, p[1] - h.z), f = yaw(h.s) + PI - .85 * -1 * -1; void a; const mx = h.x + sin(f) * h.size * .66, mz = h.z + cos(f) * h.size * .66,
    my = lvl(h.s) + h.size * 1.12 - 1.0 - .47 * h.size; K.falls.push(falls(W, [{ x: mx, z: mz, y1: my, y0: lvl(h.s) - .2, w: 1.35, ry: f, out: 1.5, seed: 4, lay: 3 }])); K.lips = [mx + sin(f) * 1.7, mz + cos(f) * 1.7];
    steam(W.R, Array.from({ length: 4 }, (_, i) => [K.lips[0] + (i - 1.5) * .9, lvl(h.s) + .1, K.lips[1] + (i % 2) * .8, 2.6]), { sun: true, per: 5, rise: .5, dens: .34, drift: .4, color: [.92, .98, .98] }); }
  gate(W, K); yield; K.beam(60, [[262, 1, 4], [300, -4.5, 4.4], [331, 1.5, 4]]);
}
let g2 = new Geo(43);
// the old water gate: two towers of worn blocks, a beam over them, two leaves of green bronze, and the wheel that opens them, on a ledge you can reach from the raft
function gate(W, K) {
  const s = GATE.s, w = wide(s), y = lvl(s), p = P(s), a = yaw(s), g = new Geo(51), S = W.space; g.push(p[0], y, p[1], a); const bl = (x, h, z, W_, H_, D_, k = 1, t = .02) => { const v = g.rnd(.84, 1.1) * k;
    g.set({ l: 'temple', c: WARM.map(c => c * v), u: .28 }); g.push(x, h, z, g.rnd(-t, t), g.rnd(-t, t), g.rnd(-t, t)).box(W_, H_, D_, .10).pop(); };
  for (const e of [1, -1]) { for (let i = 0; i < 7; i++) for (const k of [0, 1]) bl(e * (5.0 + k * 2.3 + (i % 2) * .5), -2.2 + i * 1.72, .1 * (i % 3), 2.5, 1.66, 3.4 - i * .16); g.set({ l: 'glyph', c: WARM, u: .16 });
    g.push(e * 5.2, 7.4, -1.55).box(2.6, 1.5, .5, .06).pop(); bl(e * 5.4, 10.6, 0, 3.4, .8, 3.2); g.set({ l: 'temple', c: WARM, u: .3 });
    g.push(e * 5.4, 11, 0).lathe([[1.1, 0], [1.2, .3], [.7, .7], [.55, 1.1], [.02, 1.9]], 10, { keep: 1 }).pop(); }
  for (let i = -2; i <= 2; i++) bl(i * 2.3, 9.3 + .05 * (i % 2), 0, 2.35, 1.4, 2.8); g.set({ l: 'glyph', c: WARM.map(c => c * 1.05), u: .19 });
    for (let i = -2; i <= 2; i++) g.push(i * 2.2, 9.3, -1.45).box(2.1, 1.15, .16, .03).pop(); bl(0, 10.4, 0, 4.4, .9, 2.4); g.set({ l: 'temple', c: WARM, u: .3 }); g.push(0, 10.9, -.2, 0, PI / 2).cyl(1.2, 1.2, .5, 20).pop();
  // the ledge with the wheel, on the left
  for (let i = 0; i < 4; i++) bl(5.7 + (i % 2) * 1.8, -1.2 + floor(i / 2) * 1.0, -5.2, 1.9, 1.1, 3.8); g.pop(); W.add(g, { ...STON, bump: 1.2, cells: [40, 40] });
    for (const e of [1, -1]) { const q = P(s, e * 6.4); S.box(q[0], q[1], 4.6, 3.6, { y0: y - 3, y1: y + 12, ry: a }); }
  { const q = P(s); K.bar = S.box(q[0], q[1], 9.5, 1.0, { y0: y - 3, y1: y + 7, ry: a }); K.bar.off = K.gateK > .5; }
  // the leaves, hung at the towers
  const leaf = new Geo(52); leaf.set({ l: 'temple', c: [.36, .66, .54], m: .30, r: -.25, u: .5 }); leaf.push(1.95, 2.5, 0).box(3.9, 7.4, .34, .05).pop();
    for (let i = 0; i < 4; i++) { leaf.set({ l: 'glyph', c: [.42, .74, .60], u: .27, m: .2 }); leaf.push(1.95, -.2 + i * 1.8, -.2).box(3.5, 1.5, .10, .03).pop(); leaf.set({ l: 'timber', c: [.5, .42, .30], u: .5 });
    leaf.push(1.95, .72 + i * 1.8, -.26).box(3.9, .22, .16, .03).pop(); } const LG = leaf.geometry();
    K.doors = [1, -1].map(e => { const G = W.group(), q = P(s, e * 3.95); G.position.set(q[0], y, q[1]); W.add(LG, { ...STON, mossy: .3, parent: G, actor: true, cast: true, side: THREE.DoubleSide }); return { G, e, a }; });
  const wh = new Geo(53); wh.set({ l: 'temple', c: WARM.map(c => c * 1.05), u: .5 }); wh.push(0, 0, 0, 0, PI / 2); wh.lathe([[.95, -.14], [1.15, -.14], [1.2, 0], [1.15, .14], [.95, .14], [.9, 0], [.95, -.14]], 22, { keep: 1 });
    wh.cyl(.28, .28, .4, 12).pop(); for (let i = 0; i < 6; i++) { const b = i * PI / 3; wh.set({ l: 'timber', c: [.62, .46, .30], u: .8 }); wh.tube([[0, 0, 0], [cos(b) * 1.45, sin(b) * 1.45, 0]], .065, 6, { keep: 1 });
    } const G = W.group(), q = P(s - 5.0, 5.35); G.position.set(q[0], y + 1.95, q[1]); G.rotation.y = a; W.add(wh, { ...STON, mossy: .3, parent: G, actor: true, cast: true }); const ax = new Geo(54);
    ax.set({ l: 'temple', c: WARM, u: .4 }); for (const e of [-1, 1]) ax.push(q[0] + sin(a) * e * .5, y + .9, q[1] + cos(a) * e * .5, a).box(.5, 2.3, .34, .06).pop(); W.add(ax, STON);
    K.wheel = { G, x: q[0], z: q[1], y: y + 1.95, a: 0 }; K.swing();
}

// ==== 3. the rapids
export function* rapids(W, K) {
  const L = K.plants, R = random(2303), S = W.space, g = new Geo(61), low = W.R.quality.lod < .7; yield* bed(W, 2); for (const q of RUN.stones) if (q.s >= 408 && q.s < 592) block(S, q);
  const H = s => lerp(16, 6.5, smooth(410, 432, s)) * (1 + .7 * (noise(s * .07, 5) - .5)) * lerp(1, .35, smooth(560, 592, s));
    for (const side of [1, -1]) yield* cliff(W, g, 409, 590, side, H, { nu: low ? 9 : 13, nv: 7, over: .6, off: 1.0, k: .8 });
  // a needle of rock left standing in the last bend, with one tree on it, and the low sun behind
  { const s = 517, q = P(s, -(wide(s) + 6.5)), y = lvl(s); g.set({ l: 'cliff', c: [1, 1, 1], u: .10 });
    g.surf((u, v) => { const a = -u * 2 * PI, k = (4.4 - 2.3 * v ** .8 + .5 * sin(v * 9)) * (.78 + .5 * noise(cos(a) * 2 + 5, sin(a) * 2 + v * 5)) * (v > .97 ? .6 : 1);
    return [q[0] + cos(a) * k + v * 1.6, y - 3 + 25 * v, q[1] + sin(a) * k - v]; }, 14, 15, { both: false, wrap: true, size: [24, 25], col: (u, v) => { const n = .6 + .5 * noise(u * 14, v * 22);
    return [.74 * n, .74 * n, .66 * n, .5 + .5 * v]; } }); S.post(q[0], q[1], 4, { y0: y - 4, y1: y + 20, cam: true });
    root(g, [[q[0] + 1.6, y + 21.5, q[1] - 1], [q[0] + 2.6, y + 24, q[1] - 1.6], [q[0] + 5, y + 26.6, q[1] + .4]], .34, .16, { k: 6, n: 7 });
    for (let i = 0; i < 7; i++) put(L, 'crown', q[0] + 4.6 + R(-3, 3), y + 27 + R(-.8, 1.6), q[1] + R(-3, 3), R(.7, 1.1), { c: [1.05, 1, .6] });
    for (let i = 0; i < 16; i++) { const a = R(0, 6.3); put(L, i % 3 ? 'drape' : 'bush', q[0] + cos(a) * 2.4 + 1, y + R(9, 22), q[1] + sin(a) * 2.4, R(.8, 1.8), { ry: PI / 2 - a }); } K.needle = q; }
  W.add(g, { ...ROCK, mossy: .52, hang: .3, river: 1, cells: [44, 44], dens: 1 }); yield;
  const g3 = new Geo(62); for (const [s, side, over] of [[414, 1, .1], [436, -1, .2], [455, 1, .15], [470, -1, .1], [487, 1, .25], [503, 1, 0], [534, -1, .2], [548, 1, .3], [563, -1, .25], [578, 1, .2]]) lean(g3, L, R, s, side,
    { over, h: R(9, 13), d: R(4.5, 7), n: 4, vines: 1, c: [1.0, 1.0, .7] }); for (let i = 0; i < 44; i++) { const s = R(424, 596), side = i % 2 ? 1 : -1, d = R(10, 40), p = P(s, side * (wide(s) + d)), y = ground(p[0], p[1]),
    h = R(8, 17), r = R(.2, .45); g3.set({ l: 'bark', c: [.66, .62, .54], u: .3 }); g3.tube([[p[0], y - .4, p[1]], [p[0] + R(-.6, .6), y + h * .5, p[1] + R(-.6, .6)], [p[0] + R(-1.2, 1.2), y + h, p[1] + R(-1, 1)]],
    t => r * (1.25 - .6 * t), 6, { keep: 1 }); for (let k = 0; k < 3; k++) put(L, 'crown', p[0] + R(-3, 3), y + h * R(.75, 1.05), p[1] + R(-3, 3), R(.9, 1.6)); } W.add(g3, { cells: [60, 60], mossy: .4, river: 1 }); yield;
  banks(L, R, 420, 592, 190, { from: 3, deep: 18, not: (s, e, d) => d < 5 && s < 560 });
    stones(W, [...standing(408, 592), ...edgeStones(R, 412, 588, 110, 1.7), ...Array.from({ length: 18 }, () => { const s = R(414, 580), side = R() < .5 ? 1 : -1, p = P(s, side * (wide(s) + R(1, 4))), z = R(1.4, 2.6);
    return [p[0], ground(p[0], p[1]) + z * .2, p[1], z]; })], 17, { mossy: .32, c: [.80, .80, .74] }); yield;
  hills(W, P(500), 4, [[92, 180, 30, PI * .56, PI * .92], [86, 170, 34, PI * 1.05, PI * 1.86]]);
    for (const d of RUN.drops) steam(W.R, Array.from({ length: 5 }, (_, i) => { const p = P(d.s + d.len + 1 + i % 2 * 3, (i - 2) * 3); return [p[0], lvl(d.s + d.len + 2) + .1, p[1], 2.4]; }),
    { sun: true, per: 4, rise: .5, dens: .22, drift: .5, color: [.94, .98, .98] });
}

// ==== 4. the drowned city. The lake lies still over streets, stairs and roofs; what stood highest is still dry
const TOPS = []; export const cityTops = () => TOPS;
export function* city(W, K) {
  const L = K.plants, R = random(2404), S = W.space, g = new Geo(71), Y = LOW; TOPS.length = 0; yield* bed(W, 3, { far: 33 });
  const c1 = k => WARM.map(c => c * g.rnd(.80, 1.08) * k), box = (x, y, z, w, h, d, ry, k = 1, l = 'temple', u = .24) => { g.set({ l, c: c1(k), u }); g.push(x, y + h / 2, z, ry).box(w, h, d, .10).pop(); },
    floorAt = (x, z) => ground(x, z) - .3;
  // a house or hall: walls down to the street, a worn edge, dark doors, sometimes with its roof fallen in
  const house = (s, q, w, d, top, o = {}) => { const p = P(s, q), y0 = floorAt(p[0], p[1]), a = (o.ry ?? yaw(s) + g.rnd(-.12, .12)), y1 = Y + top, n = 2 + (o.steps || 0); let W_ = w, D_ = d, y = y0;
    for (let i = 0; i < n; i++) { const t = i === n - 1 ? y1 : lerp(y0, y1, (i + 1) / n); box(p[0], y, p[1], W_, t - y, D_, a); g.set({ l: 'temple', c: c1(1.04), u: .22 });
    g.push(p[0], t + .06, p[1], a).box(W_ + .5, .34, D_ + .5, .08).pop(); y = t; W_ *= .78; D_ *= .78; } const c = cos(a), e = sin(a);
    for (let i = 0; i < (o.doors ?? 2); i++) { const side = i % 2 ? 1 : -1, x = (g.rnd(-.3, .3)) * w; g.set({ l: 'temple', c: [.07, .08, .08], u: .3 });
    g.push(p[0] + c * x + e * side * d * .502, y0 + 1.6, p[1] - e * x + c * side * d * .502, a).box(1.5, 3.0, .12, 0).pop(); } if (top > .1) { S.box(p[0], p[1], w + .5, d + .5, { y0: Y - 3, y1: Y + 6, ry: a, cam: top > 2 });
    } else if (top > -.6) S.box(p[0], p[1], w * .9, d * .9, { y0: Y - 3, y1: Y + .4, ry: a, cam: false }); TOPS.push({ x: p[0], z: p[1], y: y1 + .23, w: W_ / .78, d: D_ / .78, a, s, q }); return { p, y1, a }; };
  // roofs you glide over, close under the raft
  for (const [s, q, w, d, t] of [[628, 6, 9, 7, -1.5], [645, -11, 11, 8, -1.2], [663, 9, 10, 9, -1.7], [676, -7, 8, 8, -1.3], [690, 13, 12, 8, -1.4], [707, -4, 10, 10, -1.8], [722, 10, 9, 8, -1.3], [738, -9, 12, 9, -1.5],
    [756, 5, 9, 8, -1.6], [771, -8, 9, 7, -1.4]]) house(s, q, w, d, t, { steps: 1 }); yield;
  // and those that still stand out of it
  for (const [s, q, w, d, t, st] of [[640, 24, 9, 8, 2.2, 0], [655, -27, 10, 9, 3.4, 1], [668, 31, 11, 9, 1.4, 0], [742, -31, 10, 10, 2.8, 1], [757, 27, 8, 8, 4.4, 1], [776, -21, 8, 7, 1.6, 0], [624, -19, 7, 7, 1.1, 0],
    [728, 38, 12, 10, 1.9, 0]]) house(s, q, w, d, t, { steps: st, doors: 3 }); yield;
  // the first thing: a gate you pass under, all by itself in the water
  { const s = 652, p = P(s, 0), a = yaw(s), y0 = floorAt(p[0], p[1]); g.push(p[0], 0, p[1], a);
    for (const e of [1, -1]) { for (let i = 0; i < 5; i++) { g.set({ l: i === 3 ? 'glyph' : 'temple', c: c1(1.02), u: i === 3 ? .17 : .24 });
    g.push(e * 6.0, lerp(y0, Y + 8, (i + .5) / 5), 0, g.rnd(-.02, .02)).box(3.4 - i * .12, (Y + 8 - y0) / 5 + .02, 3.2 - i * .1, .10).pop(); } g.set({ l: 'temple', c: c1(1.06), u: .24 });
    g.push(e * 5.7, Y + 8.2, 0).box(4.4, .6, 3.9, .1).pop(); } for (let i = -2; i <= 2; i++) { g.set({ l: 'glyph', c: c1(1.05), u: .17 });
    g.push(i * 2.5, Y + 9.3 - .06 * i * i * .5, 0, 0, 0, -.03 * i).box(2.55, 1.7, 3.2, .08).pop(); } g.set({ l: 'temple', c: c1(1.06), u: .24 }); g.push(0, Y + 10.4, 0).box(11.2, .5, 3.8, .1).pop();
    for (const x of [-3.6, 0, 3.6]) { g.set({ l: 'temple', c: c1(1), u: .3 }); g.push(x, Y + 10.6, 0).lathe([[.8, 0], [.9, .3], [.5, .7], [.42, 1.2 + (x ? 0 : .8)], [.02, 1.9 + (x ? 0 : .9)]], 9, { keep: 1 }).pop(); } g.pop();
    for (const e of [1, -1]) { const q = P(s, e * 6); S.box(q[0], q[1], 3.6, 3.4, { y0: Y - 6, y1: Y + 11, ry: a }); } K.cityGate = p; for (let i = 0; i < 8; i++) { const q = P(s + g.rnd(-1.4, 1.4), g.rnd(-6, 6));
    put(L, i % 3 ? 'drape' : 'bush', q[0], Y + 10.5, q[1], g.rnd(.7, 1.4), { ry: PI / 2 }); } } yield;
  // the great one: a stepped temple as tall as the first, sunk to its shoulders. Its stair goes on down under you
  { const s = 716, p = P(s, -35), a = yaw(s) + .18, y0 = floorAt(p[0], p[1]), st = [[34, 28, -3.2], [27, 22, .5], [20, 16.4, 4.3], [13.4, 11, 8.2], [7.4, 6.4, 11.8]]; let y = y0;
    for (const [w, d, t] of st) { const n = 3; for (let i = 0; i < n; i++) box(p[0], lerp(y, Y + t, i / n), p[1], w - i * .5, (Y + t - y) / n + .02, d - i * .5, a, 1, i === 1 ? 'glyph' : 'temple', i === 1 ? .16 : .22);
    g.set({ l: 'temple', c: c1(1.05), u: .22 }); g.push(p[0], Y + t + .1, p[1], a).box(w + .7, .5, d + .7, .1).pop(); y = Y + t; } g.push(p[0], 0, p[1], a); const N = 34;
    for (let i = 0; i < N; i++) { const t = i / N, h = lerp(y0, Y + 11.8, t), z = lerp(19, 4, t) * 1.0 + 1; g.set({ l: 'temple', c: c1(1.02), u: .3 }); g.push(0, h - .8, z).box(6.4, 1.6, 1.5, .05).pop();
    } for (const e of [1, -1]) { g.set({ l: 'temple', c: c1(.98), u: .24 }); g.push(e * 3.8, lerp(y0, Y + 11.8, .5) + .3, 12.4, 0, Math.atan2(Y + 11.8 - y0, 15)).box(1.1, 1.3, hypot(15, Y + 11.8 - y0) - 2.4, .1).pop();
    } g.set({ l: 'temple', c: c1(.9), u: .24 }); g.push(0, Y + 13.6, .2).box(5.6, 3.6, 4.6, .08).pop(); g.set({ l: 'temple', c: [.06, .07, .07], u: .3 }); g.push(0, Y + 13.2, 3.3).box(1.8, 2.8, .4, 0).pop();
    for (const e of [-1, 1]) { g.set({ l: 'glyph', c: c1(1), u: .3 }); g.push(e * 2.2, Y + 11.9, 2.6).box(1.5, 3.4, 1.4, .08).pop(); } g.set({ l: 'temple', c: c1(1.05), u: .24 });
    g.push(0, Y + 15.6, .6).box(7.6, .9, 6.6, .1).pop(); g.push(0, Y + 16.4, .3).box(5.4, 1.0, 4.6, .1).pop(); g.pop(); S.box(p[0], p[1], 28, 23, { y0: Y - 6, y1: Y + 12, ry: a });
    { const c = cos(a), e = sin(a); S.box(p[0] + e * 13, p[1] + c * 13, 8, 10, { y0: Y - 6, y1: Y + 4, ry: a }); } K.pyramid = { p, a };
    for (let i = 0; i < 46; i++) { const k = st[1 + floor(g.rnd(0, 3.99))], e = g.rnd() < .5, u = g.rnd(-.48, .48) * k[0], v = g.rnd() < .7 ? .5 : -.5, x = e ? u : v * k[0], z = e ? v * k[1] : g.rnd(-.48, .48) * k[1], c = cos(a),
    n = sin(a); if (abs(x) < 4.6 && z > 0) continue; put(L, i % 3 === 0 ? 'bush' : i % 3 === 1 ? 'fern' : 'drape', p[0] + c * x + n * z, Y + k[2] + .3, p[1] - n * x + c * z, g.rnd(.7, 1.6),
    { ry: a + (e ? (v > 0 ? 0 : PI) : (v > 0 ? PI / 2 : -PI / 2)) }); } } yield;
  // a street of columns that crosses under you, some of them broken
  { const s = 692; for (let i = -6; i <= 6; i++) { if (i === 0 || i === 1 || i === -3) continue; const q = i * 5.2 + 1, p = P(s + sin(i) * .4, q), y0 = floorAt(p[0], p[1]),
    top = Y + [3.8, 5.4, 1.1, 5.4, 5.5, .6, 5.4][abs(i * 3) % 7]; g.push(p[0], y0, p[1], g.rnd(0, 1), g.rnd(-.03, .03), g.rnd(-.03, .03)); const h = top - y0, n = ceil(h / 1.5);
    for (let k = 0; k < n; k++) { g.set({ l: 'temple', c: c1(1), u: .3 }); g.push(g.rnd(-.05, .05), k * h / n, g.rnd(-.05, .05)).cyl(.78, .76, h / n + .01, 12).pop(); } if (top > Y + 5) {
    g.set({ l: 'temple', c: c1(1.05), u: .3 }); g.push(0, h, 0).box(2.1, .5, 2.1, .08).pop(); } g.pop(); S.post(p[0], p[1], .9, { y0: Y - 5, y1: Y + 5, cam: false });
    if (abs(i) % 2 === 0) put(L, 'drape', p[0], top + .3, p[1], .8); } for (const q of [-19, 24]) { const p = P(s, q + .6); g.set({ l: 'glyph', c: c1(1.03), u: .2 });
    g.push(p[0], Y + 6.2, p[1], yaw(s) + .02).box(6.8, .9, 1.7, .08).pop(); } }
  // a round hall with a great tree grown through its roof
  { const s = 744, p = P(s, 30), y0 = floorAt(p[0], p[1]); g.push(p[0], y0, p[1]); g.set({ l: 'temple', c: WARM, u: .22 });
    g.lathe([[8.2, 0], [8.0, Y - y0 + 1.6], [8.5, Y - y0 + 1.7], [8.5, Y - y0 + 2.2], [7.6, Y - y0 + 2.3], [7.0, Y - y0 + 3.6], [5.4, Y - y0 + 5.2], [3.4, Y - y0 + 6.0]], 24,
    { keep: 1, col: (u, v) => { const k = .74 + .4 * noise(u * 22, v * 16); return [1.06 * k, k, .86 * k, .6 + .4 * v]; } }); g.pop(); S.post(p[0], p[1], 8.6, { y0: Y - 5, y1: Y + 6, cam: true }); K.dome = p;
    const T = new Geo(72); root(T, [[p[0], Y + 4.5, p[1]], [p[0] - .6, Y + 9, p[1] + .5], [p[0] + .8, Y + 14, p[1] - .5]], 1.5, .8, { k: 9, n: 9 }); for (let i = 0; i < 9; i++) { const a = i * .7 + R(-.2, .2), q = R(6.5, 10);
    root(T, [[p[0] + cos(a) * .8, Y + 7, p[1] + sin(a) * .8], [p[0] + cos(a) * 4, Y + 6.1, p[1] + sin(a) * 4], [p[0] + cos(a) * 7.6, Y + 3.0, p[1] + sin(a) * 7.6], [p[0] + cos(a) * q * .95, Y - 1.5, p[1] + sin(a) * q * .95],
    [p[0] + cos(a) * q, Y - 5, p[1] + sin(a) * q]], .5, .16, { k: 6, n: 14 }); } for (let i = 0; i < 6; i++) { const a = i * 1.05, q = R(5, 8);
    root(T, [[p[0], Y + 11, p[1]], [p[0] + cos(a) * q * .5, Y + 14.5, p[1] + sin(a) * q * .5], [p[0] + cos(a) * q, Y + 16.5, p[1] + sin(a) * q]], .5, .14, { k: 6, n: 7 }); } W.add(T, { mossy: .4, river: 1 });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 9.5 * sqrt(i / 26); put(L, 'crown', p[0] + cos(a) * q, Y + 18.4 - q * .32 + R(-1, 1.2), p[1] + sin(a) * q, R(1.2, 1.8), { c: [1.05, 1.0, .62] }); } for (let i = 0; i < 14;
    i++) { const a = R(0, 6.3), q = R(4, 9); put(L, 'drape', p[0] + cos(a) * q, Y + 15.5, p[1] + sin(a) * q, R(1.4, 2.8)); } } yield;
  W.add(g, { ...STON, cells: [46, 46], bump: 1.2 }); yield;
  // the shore all round, leaves on the water in the lee of the walls, and hills behind
  banks(L, R, 600, 800, 240, { from: .4, deep: 26, kinds: [.30, .48, .72, .80, .90] });
    hills(W, P(695), Y, [[96, 190, 24, PI * .12, PI * .94], [96, 190, 24, PI * 1.06, PI * 1.86], [170, 330, 52, PI * .16, PI * .90], [170, 330, 58, PI * 1.10, PI * 1.84]]);
    for (let i = 0; i < 150; i++) { const s = R(598, 802), side = i % 2 ? 1 : -1, p = P(s, side * (wide(s) + R(3, 31))), y = ground(p[0], p[1]); if (i % 3 === 0) put(L, 'palm', p[0] + 2, y - .1, p[1], R(.8, 1.3));
    for (let k = 0; k < 2; k++) put(L, 'crown', p[0] + R(-2, 2), y + R(3, 8), p[1] + R(-2, 2), R(1.1, 1.9)); } for (let i = 0; i < 60; i++) { const t = TOPS[floor(R(0, TOPS.length - .01))], a = R(0, 6.3), q = R(6, 10),
    x = t.x + cos(a) * q, z = t.z + sin(a) * q, e = RUN.near(x, z); if (abs(e.q) < 5.5 || abs(e.q) > e.w - 1) continue; put(L, 'lily', x, Y + .02, z, R(1.0, 2.0));
    if (i % 4 === 0) put(L, 'bloom', x, Y - .25, z, .5, { c: [1.6, 1.3, 1.4] }); } stones(W, edgeStones(R, 600, 798, 40, 1.4), 23, { mossy: .6 }); yield;
}

// ==== 5. the mouth: mangroves, then the open sea, and a village on stilts that has waited for the river
export const VIL = { decks: [], lamps: [], at: (x, z) => P(DOCK.s + x, DOCK.q + z), a: yaw(DOCK.s), y: SEA + .92 };
export function* mouth(W, K) {
  const L = K.plants, R = random(2505), S = W.space, g = new Geo(81), Y = SEA, w0 = { l: 'timber', c: [.66, .54, .40], u: .5 }; VIL.decks.length = VIL.lamps.length = 0; yield* bed(W, 4, { far: 33 });
  // mangroves on both sides, their feet in the water, closing in and then letting go
  for (let i = 0; i < 118; i++) { const s = R(796, 912), side = i % 2 ? 1 : -1, d = R() ** 1.4 * 15 - 1.6, p = P(s, side * (wide(s) + d)), z = R(.8, 1.45); if (side > 0 && s > 902) continue;
    put(L, 'mangrove', p[0], max(ground(p[0], p[1]), Y - 1) - .1, p[1], z, { c: [R(.8, 1.1), 1, R(.6, .85)] }); } for (let i = 0; i < 26; i++) { const s = R(806, 900), side = i % 2 ? 1 : -1, p = P(s, side * (wide(s) + R(8, 26))),
    y = ground(p[0], p[1]); put(L, 'palm', p[0], y - .1, p[1], R(.9, 1.4)); } yield;
  // ---- the village: boards on stilts along the left bank, round a small harbour that looks out to sea
  const D = VIL.at, a = VIL.a, H = .92, deckY = VIL.y;
  const boards = (x0, x1, z0, z1, o = {}) => { const n = Math.round((x1 - x0) / .46), c = D((x0 + x1) / 2, (z0 + z1) / 2); for (let i = 0; i < n; i++) { if (g._r() < .015) continue;
    const p = D(lerp(x0, x1, (i + .5) / n), (z0 + z1) / 2), k = g.rnd(.64, 1.1); g.set({ ...w0, c: w0.c.map(v => v * k) });
    g.push(p[0], deckY - .05 + g.rnd(-.012, .012), p[1], a + g.rnd(-.02, .02)).box(z1 - z0 + g.rnd(-.12, .12), .09, .42, 0).pop(); } for (let x = x0 + .6; x < x1; x += 3.1) for (const z of [z0 + .35, z1 - .35]) {
    const p = D(x, z), y0 = min(ground(p[0], p[1]), Y - .5) - .3; g.set({ l: 'bark', c: [.56, .50, .42], u: .8 }); g.push(p[0], y0, p[1], 0, g.rnd(-.03, .03), g.rnd(-.03, .03)).cyl(.13, .11, deckY - y0 - .08, 7).pop();
    } S.deck(c[0], c[1], x1 - x0, z1 - z0, deckY, { ry: a - PI / 2, kind: 'wood' }); VIL.decks.push([x0, x1, z0, z1]); };
  boards(-14, 16, 6, 10); boards(-2.2, 2.2, 0, 6); boards(16, 20, -4, 22); boards(4, 16, 10, 20); boards(-14, -10.2, 10, 24); yield;
  // houses with steep roofs of palm leaves
  const hut = (x, z, turn, k = 1, hue = [.74, .60, .42]) => { const p = D(x, z), ry = a + turn, w = 4.4 * k, d = 3.8 * k, h = 2.4 * k, y = deckY; g.push(p[0], y, p[1], ry);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.set({ l: 'bark', c: [.58, .50, .40], u: .8 }); g.push(sx * w * .48, -2.2, sz * d * .48).cyl(.12, .10, 2.3 + h, 7).pop();
    } g.set({ l: 'timber', c: hue.map(v => v * .8), u: .4 }); g.push(0, -.06, 0).box(w + .5, .14, d + 1.1, .02).pop(); const N = 13;
    for (const [x0, z0, x1, z1] of [[-.5, -.5, .5, -.5], [.5, -.5, .5, .5], [-.5, .5, -.5, -.5], [.5, .5, .16, .5], [-.16, .5, -.5, .5]]) { const l = hypot((x1 - x0) * w, (z1 - z0) * d), n = Math.round(l / .30);
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, q = g.rnd(.78, 1.12); g.set({ l: 'timber', c: hue.map(v => v * q), u: .6 });
    g.push(lerp(x0, x1, t) * w, h / 2, lerp(z0, z1, t) * d, atan2(-(z1 - z0) * d, (x1 - x0) * w)).box(.29, h, .07, .01).pop(); } void N; } g.set({ l: 'timber', c: [1.0, .55, .16], g: 0, u: .4 });
    g.set({ l: 'plastic', c: [1.0, .50, .16], g: .9 }); g.push(0, h * .5, -d * .30).box(w * .7, h * .8, .05, 0).pop(); // light inside, seen through the door
    for (let j = 0; j < 5; j++) { const t0 = j / 5, y0 = h - .35 + t0 * 2.5 * k, r = 1 - t0 * .92; g.set({ l: 'litter', c: [.98 - .06 * (j % 2), .78, .46], u: .5, r: .1 }); const X = w * .72 * (r * .85 + .15), Z = d * .78 * r,
      X2 = w * .72 * ((r - .2) * .85 + .15) * .96, Z2 = d * .78 * max(.02, r - .24), y1 = y0 + .62 * k;
      for (const [A, B, C, E] of [[[-X, y0, Z], [X, y0, Z], [X2, y1, Z2], [-X2, y1, Z2]], [[X, y0, -Z], [-X, y0, -Z], [-X2, y1, -Z2], [X2, y1, -Z2]], [[X, y0, Z], [X, y0, -Z], [X2, y1, -Z2], [X2, y1, Z2]],
      [[-X, y0, -Z], [-X, y0, Z], [-X2, y1, Z2], [-X2, y1, -Z2]]]) { g.quad(A, B, C, E); g.quad(B.map((v, i) => i === 1 ? v - .05 : v * .97), A.map((v, i) => i === 1 ? v - .05 : v * .97), E, C); } } g.pop();
      S.box(p[0], p[1], w + .2, d + .2, { y0: Y - 1, y1: deckY + h + 1, ry }); VIL.lamps.push([p[0] + sin(ry) * (d * .5 + .55), y + h - .35, p[1] + cos(ry) * (d * .5 + .55)]); };
  hut(-9.5, 13.6, PI * .5 + PI / 2 + PI * .5, 1, [.80, .52, .36]); hut(-3.4, 13.4, PI, 1.05); hut(-12, 27, -PI * .5 - PI / 2, .95, [.52, .62, .58]); hut(10, 23.6, PI, 1.1, [.78, .66, .44]);
    hut(23.6, 13, -PI / 2, 1, [.62, .56, .72]); hut(23.4, 3, -PI / 2, .9); hut(3, 27, PI, .9, [.82, .60, .34]); hut(-22, 12, PI / 2 + .3, .9, [.7, .6, .46]); yield;
  // the table, posts for the lamps, boats, nets, baskets
  const T = (x, y, z, f) => { const p = D(x, z); g.push(p[0], deckY + y, p[1], a); f(); g.pop(); }; T(10, 0, 15, () => { g.set({ ...w0, c: [.80, .60, .40] }); g.push(0, .72, 0).box(1.3, .07, 6.4, .02).pop();
    for (const e of [-1, 1]) for (const z of [-2.6, 0, 2.6]) { g.push(e * .5, .36, z).box(.10, .7, .10, .01).pop(); } for (const e of [-1, 1]) { g.push(e * 1.15, .40, 0).box(.42, .06, 6.0, .02).pop();
    for (const z of [-2.5, 2.5]) g.push(e * 1.15, .2, z).box(.36, .4, .10, .01).pop(); } const F = [[1.4, .7, .1], [1.5, .25, .12], [.4, .8, .2], [1.3, 1.0, .5]];
    for (let i = 0; i < 16; i++) { const z = -2.8 + i * .37, x = i % 2 ? .28 : -.26; g.set({ l: 'plastic', c: [.86, .74, .58], r: .2 });
    g.push(x, .76, z).lathe([[.02, 0], [.10, .01], [.17, .07], [.16, .075], [.02, .03]], 12, { keep: 1 }).pop(); g.set({ l: 'fabric', c: F[i % 4], u: 3 });
    for (let k = 0; k < 3; k++) g.push(x + cos(k * 2.1) * .06, .82, z + sin(k * 2.1) * .06).sphere(.055, 7, 5).pop(); } g.set({ l: 'frond', c: [.20, .42, .12], u: 1 }); g.push(0, .762, 0).box(.5, .01, 6, 0).pop(); });
    S.box(...D(10, 15), 1.5, 6.6, { y0: deckY - .5, y1: deckY + .8, ry: a, cam: false });
  for (const [x, z] of [[-13.6, 6.3], [-7, 6.2], [-2, .4], [2, .4], [6.6, 6.2], [16.3, -3.6], [19.7, -3.6], [19.7, 7], [16.4, 21.6], [4.4, 19.7], [4.4, 10.4], [15.6, 19.6], [-10.6, 23.6], [-14.2, 16]]) { const p = D(x, z);
    g.set({ l: 'bark', c: [.6, .5, .4], u: .8 }); g.push(p[0], Y - .6, p[1], 0, g.rnd(-.02, .02), g.rnd(-.02, .02)).cyl(.075, .06, H + 3.1, 7).pop(); g.push(p[0], deckY + 2.42, p[1], a + (x > 10 ? PI : 0));
    g.tube([[0, 0, 0], [0, .10, .26], [0, 0, .42]], .022, 5, { keep: 1 }); g.pop(); const q = a + (x > 10 ? PI : 0); VIL.lamps.push([p[0] + sin(q) * .42, deckY + 2.14, p[1] + cos(q) * .42]);
    S.post(p[0], p[1], .12, { y0: deckY - 1, y1: deckY + 2.4 }); }
  const boat = (x, z, turn, hue) => { const p = D(x, z); g.push(p[0], Y + .02, p[1], a + turn, 0, g.rnd(-.05, .05)); g.set({ l: 'timber', c: hue, u: .7 });
    g.surf((u, v) => { const t = v * 2 - 1, w = .62 * (1 - abs(t) ** 2.6) + .02, b = u * PI, h = .46 + .34 * t * t; return [-cos(b) * w, h - sin(b) ** .7 * (.62 + .1 * t * t) * (1 - abs(t) ** 4), t * 2.6]; }, 8, 14,
    { thick: .05, size: [2, 5] }); g.set({ ...w0 }); for (const e of [-1, .2, 1.2]) g.push(0, .32, e).box(1.05, .05, .26, .01).pop(); g.pop(); }; boat(-5, 3.6, .3, [.86, .36, .20]); boat(-9, 3.0, -.15, [.24, .52, .56]);
    boat(22, -6, 1.2, [.90, .72, .30]); boat(-20, 1, .6, [.70, .64, .52]); boat(30, -20, 2.2, [.80, .40, .30]);
  for (let i = 0; i < 9; i++) { const p = D(g.rnd(-13, 15), g.pick([6.5, 9.6])); g.set({ l: 'fabric', c: g.pick([[.8, .6, .34], [.62, .44, .26], [.9, .7, .44]]), u: 2.5 });
    g.push(p[0], deckY, p[1]).lathe([[.20, 0], [.28, .10], [.30, .28], [.26, .36], [.24, .34], [.02, .30]], 11, { keep: 1 }).pop(); }
  // where the paintings will hang: a line between two posts, along the boards over the water
  { const p = D(-11, 9.3), q = D(-.6, 9.3); void p; void q; for (const x of [-12.4, 1.2]) { const p = D(x, 9.6); g.set({ l: 'bark', c: [.6, .5, .4], u: .8 }); g.push(p[0], Y - .6, p[1]).cyl(.08, .065, H + 3.2, 7).pop();
    } } W.add(g, { cells: [40, 40], river: 1 }); yield;
  // palms on the last spit, stones, and islands far out
  for (const [x, z, s] of [[-26, 24, 1.3], [-20, 31, 1.1], [14, 31, 1.25], [20, 27, 1], [28, 20, 1.2], [-6, 33, 1.2], [8, 34, 1.35], [33, 9, 1.1]]) { const p = D(x, z);
    put(L, 'palm', p[0], max(ground(p[0], p[1]), Y - .5) - .2, p[1], s); } const I = new Geo(82);
    for (const [s, q, r, h] of [[1300, -340, 120, 20], [1440, -170, 76, 30], [1520, 270, 150, 26], [1260, 360, 80, 14], [1800, 90, 130, 48]]) { const p = P(s, q); I.set({ l: 'hedge', c: [.40, .54, .36], u: .03 });
    I.surf((u, v) => { const b = -u * 2 * PI, k = r * (1 - v ** 2.2) * (.7 + .6 * noise(cos(b) * 2 + s, sin(b) * 2 + v * 2));
    return [p[0] + cos(b) * k, -3 + h * v ** .75 * (.7 + .5 * noise(cos(b) * 3 + 9, sin(b) * 3)), p[1] + sin(b) * k]; }, 18, 6,
    { both: false, wrap: true, size: [r * 6, h], col: (u, v) => { const k = .6 + .5 * noise(u * 18, v * 7); return [.40 * k, .52 * k, .32 * k, 1]; } }); } W.add(I, { cast: false });
    stones(W, edgeStones(R, 806, 900, 14), 29, { mossy: .5 }); yield;
}
export const BUILD = [tunnel, canyon, rapids, city, mouth]; void hypot; void mist; void sign; void deepAt; void tints;
