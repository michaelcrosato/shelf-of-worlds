// The lie of the land. x runs east, z runs south, y up, metres. One road loops through it; the ground is shaped to meet the road.
const { sin, cos, max, min, abs, hypot, PI, floor, sqrt, atan2, exp } = Math;
export const clamp = (v, a, b) => max(a, min(b, v)), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const MAP = { org: [-430, -330], size: [860, 640] }, BOUNDS = [-405, -305, 405, 292];
// quick smooth noise, 0..1
const H = (i, j) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (H(i, j) * (1 - u) + H(i + 1, j) * u) * (1 - v) + (H(i, j + 1) * (1 - u) + H(i + 1, j + 1) * u) * v; };
export const fbm = (x, y, n = 3) => { let v = 0, a = .5, s = 0; for (let i = 0; i < n; i++) { v += a * noise(x, y); s += a; x = x * 2.03 + 17.1; y = y * 2.03 + 5.3; a *= .5; } return v / s; };

// ---- the road: [x, z, height, half width] in order, a closed loop. It starts at the stop and runs east
const C = [
  [-40, 187, 2.2, 4.4], [20, 189, 1.8, 4.4], [88, 185, 1.1, 4.4], [152, 170, .7, 4.6], [210, 139, .7, 4.8], [241, 88, .9, 4.6], [249, 40, 1.4, 4.2],
  [240, -8, 2.4, 3.6], [212, -38, 3.6, 3.5], [201, -72, 4.8, 3.5], [221, -106, 6.0, 3.5], [219, -142, 7.6, 3.5], [189, -165, 9.4, 3.6], [168, -194, 11.4, 3.8],
  [138, -217, 13.4, 3.3], [94, -226, 14, 3.1], [48, -228, 13.8, 3.3], [10, -224, 13, 4.0], [-24, -212, 11, 4.2], [-56, -190, 7, 4.2], [-84, -166, 2.6, 4.3], [-105, -140, .05, 4.6], [-124, -110, 1.6, 4.4],
  [-134, -74, 4, 4.1], [-137, -34, 7.4, 4.1], [-138, 4, 11.0, 4.6], [-142.6, 16, 12.2, 5.2], [-154, 21, 13.2, 5.4], [-165.4, 16, 14.2, 5.2], [-170, 4, 15.4, 4.6], [-170.5, -32, 19, 4.1], [-171, -62, 22.2, 4.6], [-175.6, -74, 23.4, 5.2], [-187, -79, 24.4, 5.4], [-198.4, -74, 25.6, 5.2], [-203, -62, 26.8, 4.6], [-203.5, -28, 30.4, 4.1], [-204, 2, 33.8, 4.6], [-208.6, 14, 35, 5.2], [-220, 19, 36, 5.4], [-231.4, 14, 37.2, 5.2], [-236, 2, 38.4, 4.6], [-237, -34, 42.4, 4.1], [-242, -72, 46.4, 4.2],
  [-264, -98, 49.4, 4.3], [-298, -92, 51, 4.4], [-322, -56, 52, 4.4], [-328, -8, 52.4, 4.4], [-316, 40, 51, 4.4], [-292, 82, 46, 4.3], [-288, 124, 39.5, 4.3], [-300, 162, 32.5, 4.4], [-284, 198, 26, 4.6], [-246, 210, 20.4, 4.6], [-212, 192, 15.4, 4.4], [-184, 166, 11, 4.4], [-148, 160, 7.4, 4.4], [-112, 172, 4.6, 4.4], [-78, 183, 2.8, 4.4]
];
const STEP = 2;
export const ROAD = (() => {
  // a curve through the points, then points again every STEP metres, then the heights ironed smooth
  const n = C.length, f = []; for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => C[(i + k + n) % n]);
    for (let k = 0; k < 24; k++) { const t = k / 24; f.push([0, 1, 2, 3].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } }
  const L = [0]; for (let i = 1; i <= f.length; i++) L.push(L[i - 1] + hypot(f[i % f.length][0] - f[i - 1][0], f[i % f.length][1] - f[i - 1][1])); const len = L.at(-1), N = Math.round(len / STEP), P = []; let j = 0;
  for (let i = 0; i < N; i++) { const s = i / N * len; while (L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j]), a = f[j], b = f[(j + 1) % f.length]; P.push({ x: mix(a[0], b[0], t), z: mix(a[1], b[1], t), y: mix(a[2], b[2], t), w: mix(a[3], b[3], t), s }); }
  const g = i => P[(i + N) % N]; for (let k = 0; k < 40; k++) { const Y = P.map(p => p.y); P.forEach((p, i) => { p.y = (Y[(i - 1 + N) % N] + 2 * Y[i] + Y[(i + 1) % N]) / 4; }); }
  P.forEach((p, i) => { const a = g(i - 1), b = g(i + 1), l = hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; }); P.forEach((p, i) => { const a = g(i - 2), b = g(i + 2); p.k = (a.tx * b.tz - a.tz * b.tx) / (4 * STEP); });
  for (let q = 0; q < 6; q++) { const K = P.map(p => p.k); P.forEach((p, i) => { p.k = (K[(i - 1 + N) % N] + 2 * K[i] + K[(i + 1) % N]) / 4; }); } return { P, N, len, step: len / N };
})();
export const LEN = ROAD.len;
const near0 = (x, z) => { let b = 0, d = 1e9; for (const p of ROAD.P) { const e = hypot(p.x - x, p.z - z); if (e < d) { d = e; b = p.s; } } return b; };
// how far along the road the named places are
export const AT = { start: near0(-40, 187), lake0: near0(120, 180), slot0: near0(246, 14), slot1: near0(176, -186), tres0: near0(134, -219), tres1: near0(52, -228), arch: near0(-20, -214), ford: near0(-104, -141), hair0: near0(-134, -76), top: near0(-300, -91), down: near0(-296, 76), end: near0(-112, 172) };
// crests that throw the car: [where, height, run-up]
export const JUMPS = [[near0(-296, 140), 1.15, 15], [near0(-232, 204), 1.25, 16], [near0(-130, 165), 1.1, 15], [near0(-318, -40), .7, 12]];
const wrapS = s => (s % LEN + LEN) % LEN; export { wrapS };
export const ds = (a, b) => { let d = wrapS(a - b); return d > LEN / 2 ? d - LEN : d; };
const crest = s => { let y = 0; for (const [j, h, r] of JUMPS) { const d = ds(s, j); if (d > -r && d < 7) y += h * (d < 0 ? sm((d + r) / r) : 1 - sm(d / 7)); } return y; };
export function at(s) { s = wrapS(s); const u = s / ROAD.step, i = floor(u) % ROAD.N, t = u - floor(u), a = ROAD.P[i], b = ROAD.P[(i + 1) % ROAD.N], m = k => a[k] + (b[k] - a[k]) * t; return { x: m('x'), z: m('z'), y: m('y') + crest(s), w: m('w'), tx: m('tx'), tz: m('tz'), k: m('k'), s, ry: atan2(m('tx'), m('tz')) }; }
// a place beside the road: s along, d to the right (+) or left (-)
export const side = (s, d) => { const q = at(s); return [q.x - q.tz * d, q.z + q.tx * d, q]; };

// ---- a lookup of the nearest bit of road for every 2 m of ground
const CELL = 2, W = Math.ceil(MAP.size[0] / CELL) + 1, D = Math.ceil(MAP.size[1] / CELL) + 1, X0 = MAP.org[0], Z0 = MAP.org[1], REACH = 44;
const IX = new Int16Array(W * D).fill(-1); { const B = new Float32Array(W * D).fill(REACH * REACH), r = Math.ceil(REACH / CELL);
  ROAD.P.forEach((p, n) => { const i0 = Math.round((p.x - X0) / CELL), j0 = Math.round((p.z - Z0) / CELL); for (let j = max(0, j0 - r); j <= min(D - 1, j0 + r); j++) for (let i = max(0, i0 - r); i <= min(W - 1, i0 + r); i++) { const x = X0 + i * CELL - p.x, z = Z0 + j * CELL - p.z, d = x * x + z * z, k = j * W + i; if (d < B[k]) { B[k] = d; IX[k] = n; } } });
  }
const cellOf = (x, z) => clamp(Math.round((z - Z0) / CELL), 0, D - 1) * W + clamp(Math.round((x - X0) / CELL), 0, W - 1);
// the road nearest to a place, or null when it is further than about 44 m. d is metres to the right (+) or left of its middle
const Q = { s: 0, d: 0, w: 4, k: 0, y: 0, tx: 0, tz: 1, i: 0 };
export function onRoad(x, z, o = Q) {
  const n = IX[cellOf(x, z)]; if (n < 0) return null; let bd = 1e9, bi = 0, bt = 0, ex = 0, ez = 0; const { P, N } = ROAD;
    for (let k = -3; k < 3; k++) { const i = (n + k + N) % N, a = P[i], b = P[(i + 1) % N], dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1), u = x - a.x - dx * t, v = z - a.z - dz * t, d = u * u + v * v; if (d < bd) { bd = d; bi = i; bt = t; ex = u; ez = v; } }
  const a = P[bi], b = P[(bi + 1) % N]; o.tx = mix(a.tx, b.tx, bt); o.tz = mix(a.tz, b.tz, bt); o.d = sqrt(bd) * (o.tx * ez - o.tz * ex > 0 ? 1 : -1); o.s = a.s + bt * ROAD.step; o.w = mix(a.w, b.w, bt); o.k = mix(a.k, b.k, bt); o.y = mix(a.y, b.y, bt); o.i = bi; return o;
}
export const inS = (s, a, b) => a <= b ? s >= a && s <= b : s >= a || s <= b;
export const onTrestle = s => s > AT.tres0 && s < AT.tres1;
// the shape across the road: crown, two ruts, a low bank of loose stuff thrown to the edges, tilted into the bends
const tilt = q => clamp(q.k * 5.2, -.10, .10) * (onTrestle(q.s) ? 0 : 1);
export function roadY(q) { const a = abs(q.d), w = q.w, wood = q.s > AT.tres0 - 4 && q.s < AT.tres1 + 4, base = q.y + crest(q.s) - tilt(q) * clamp(q.d, -w - 1, w + 1); if (wood) return base; const rut = (a - 1.05) / .42;
  return base + .06 * (1 - (a / w) ** 2) - .055 * exp(-rut * rut) + .22 * exp(-(((a - w - .5) / .62) ** 2)) + .03 * (noise(q.s * .9, q.d * .8) - .5) * min(1, a); }

// ---- the river: [x, z, water level, half width]. It comes from the north, passes under the trestle and over the ford
export const RIVER = (() => { const c = [[104, -350, 3.6, 5], [96, -290, 2.9, 5], [92, -226, 2.1, 5.2], [78, -180, 1.6, 5], [44, -146, 1.2, 5], [4, -130, .9, 5.4], [-44, -132, .62, 6], [-80, -138, .42, 7.5], [-105, -142, .36, 9], [-136, -156, .26, 7.5], [-176, -190, 0, 6], [-226, -222, -.4, 5.6], [-300, -246, -.9, 5.6], [-372, -280, -1.4, 6], [-450, -300, -2, 6]], o = []; for (let i = 0; i < c.length - 1; i++) { const a = c[max(0, i - 1)], b = c[i], e = c[i + 1], d = c[min(c.length - 1, i + 2)]; for (let k = 0; k < 8; k++) { const t = k / 8; o.push([0, 1, 2, 3].map(m => .5 * (2 * b[m] + (e[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * e[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * e[m] + d[m]) * t ** 3))); } } o.push(c.at(-1)); return o; })();
const RB = RIVER.reduce((b, p) => [min(b[0], p[0]), min(b[1], p[1]), max(b[2], p[0]), max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
// how far outside the water a place is (under 0 is in it), and how high the water stands there
export function river(x, z) { if (z > RB[3] + 40) return null; let bd = 60, y = 0;
  for (let i = 1; i < RIVER.length; i++) { const a = RIVER[i - 1], b = RIVER[i]; if (max(a[0], b[0]) + 60 < x || min(a[0], b[0]) - 60 > x) continue; if (max(a[1], b[1]) + 75 < z || min(a[1], b[1]) - 75 > z) continue;
  const dx = b[0] - a[0], dz = b[1] - a[1], ux = x - a[0], uz = z - a[1], t = clamp((ux * dx + uz * dz) / (dx * dx + dz * dz || 1), 0, 1), qx = ux - dx * t, qz = uz - dz * t, e = sqrt(qx * qx + qz * qz) - mix(a[3], b[3], t);
  if (e < bd) { bd = e; y = mix(a[2], b[2], t); } } return bd < 60 ? { d: bd + .9 * (noise(x * .13, z * .13) - .5) * 2, y } : null; }

// ---- the dry lake, and the railway to the south
export const LAKE = { x: 146, z: 92, rx: 76, rz: 58, y: .15 };
export const lake = (x, z) => { const a = (x - LAKE.x) / LAKE.rx, b = (z - LAKE.z) / LAKE.rz, r = hypot(a, b); return (r - 1) * 62 + 7 * (noise(x * .035 + 4, z * .035) - .5) + 3 * sin(atan2(b, a) * 5 + 1); };
export const RAIL = { z: x => 243 + 9 * sin(x * .0062 + .8) + 5 * sin(x * .013), y: 3.2 };
export const STOP = { x: -22, z: 165, level: 2.35 };

// ---- rock: outlines of everything with cliffs round it. top, foot: heights; apron: how far the scree at its foot runs out
const blob = (x, z, r, o = {}) => { const n = o.n || 40, P = [];
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, k = 1 + (o.w ?? .22) * (noise(cos(a) * 1.7 + (o.seed || 0), sin(a) * 1.7 + 9) - .5) * 2 + .10 * sin(a * (o.lobes || 3) + (o.seed || 0)), c = cos(o.ry || 0), s = sin(o.ry || 0), u = cos(a) * r * k, v = sin(a) * r * k * (o.sq || 1);
  P.push([x + u * c - v * s, z + u * s + v * c]); } return P; };
const band = (a, b, d, n) => { const P = []; for (let i = 0; i <= n; i++) { const s = mix(a, b, i / n); P.push(side(s, typeof d === 'function' ? d(s, i / n) : d)); } return P.map(p => [p[0], p[1]]); };
// the walls of the slot: they come within a car's width and a bit of the road, and open like a mouth at each end
const mouth = t => 26 * (1 - sm(t / .10)) ** 1.6 + 20 * (1 - sm((1 - t) / .10)) ** 1.6;
const slotW = (s, t, e) => 5.1 + mouth(t) + 1.5 * sin(s * .085 + e * 1.3) * sin(s * .031 + e) + .9 * sin(s * .19 + e * 2);
export const SLOT = [AT.slot0 - 6, AT.slot1 + 4];
export const ROCKS = [
  { id: 'slotR', kind: 'slot', top: 33, foot: 1, apron: 0, side: 1, P: [...band(SLOT[0], SLOT[1], (s, t) => slotW(s, t, 1), 96), [212, -262], [262, -258], [318, -214], [338, -150], [330, -84], [342, -24], [312, 22], [285, 30]] },
  { id: 'slotL', kind: 'slot', top: 29, foot: 1, apron: 0, side: -1, P: [...band(SLOT[0], SLOT[1], (s, t) => -slotW(s, t, 4), 96), [134, -186], [120, -150], [128, -104], [118, -62], [146, -24], [176, 10], [205, 22]] },
  { id: 'rim', kind: 'rim', top: 51.4, foot: 8, apron: 0, side: 1, P: [[-252, -124], [-298, -139], [-350, -121], [-377, -66], [-384, 2], [-369, 64], [-338, 97], [-324, 76], [-346, 52], [-358, 0], [-353, -58], [-336, -98], [-300, -115], [-266, -110]] },
  { id: 'twinA', kind: 'butte', top: 88, foot: 2, apron: 44, P: blob(26, 26, 27, { seed: 3, sq: .72, ry: .5, lobes: 4 }) }, { id: 'twinB', kind: 'butte', top: 80, foot: 2, apron: 34, P: blob(-28, 58, 13, { seed: 8, sq: .9, n: 26, lobes: 3 }) },
  { id: 'chair', kind: 'butte', top: 56, foot: 3, apron: 30, P: blob(-98, 88, 21, { seed: 12, sq: 1.35, ry: .3, lobes: 5 }) }, { id: 'fin', kind: 'butte', top: 34, foot: 3, apron: 14, P: blob(-34, -84, 26, { seed: 5, sq: .34, ry: -.5, lobes: 4 }) },
  { id: 'fin2', kind: 'butte', top: 25, foot: 3, apron: 10, P: blob(16, -72, 17, { seed: 15, sq: .42, ry: -.35, lobes: 3 }) }, { id: 'north', kind: 'butte', top: 72, foot: 4, apron: 36, P: blob(-40, -276, 34, { seed: 21, sq: .62, ry: .2, lobes: 5 }) },
  { id: 'east', kind: 'butte', top: 66, foot: 2, apron: 38, P: blob(336, 108, 36, { seed: 31, sq: .7, ry: 1.0, lobes: 4 }) }, { id: 'south', kind: 'butte', top: 46, foot: 3, apron: 22, P: blob(-376, 240, 36, { seed: 41, sq: .72, ry: .2, lobes: 5 }) }, { id: 'eastend', kind: 'butte', top: 58, foot: 3, apron: 24, P: blob(378, 238, 34, { seed: 51, sq: .8, ry: .6, lobes: 4 }) }
];
export const ARCH = at(AT.arch); for (const [e, r] of [[-17.5, 5.6], [18.5, 6.4]]) ROCKS.push({ id: 'leg', kind: 'leg', top: ARCH.y + 14, foot: 8, apron: 9, P: blob(...side(AT.arch, e).slice(0, 2), r, { n: 14, seed: e, w: .1 }) });
// the high mesa in the west: level on top, cliffs to the west and north, a long slope to the east and south that the road climbs
export const MESA = [[-262, -118], [-300, -122], [-342, -104], [-362, -60], [-368, 0], [-354, 56], [-330, 84], [-300, 60], [-276, 30], [-262, -20], [-258, -70]], MESA_Y = 50.6;
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const sdf = (P, x, z) => { let d = 1e18; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], ux = x - a[0], uz = z - a[1], t = clamp((ux * dx + uz * dz) / (dx * dx + dz * dz || 1), 0, 1), qx = ux - dx * t, qz = uz - dz * t, e = qx * qx + qz * qz;
  if (e < d) d = e; } d = sqrt(d); return inside(P, x, z) ? -d : d; };
const ROCKJ = r => { const rim = r.kind === 'rim', n = rim ? 1 : r.inner = 97, A = r.P.slice(0, n), B = rim ? r.P.slice(0, 7) : r.P.slice(n - 1).concat([r.P[0]]), o = [];
  for (let i = 1; i < B.length; i++) { const a = B[i - 1], b = B[i], L = hypot(b[0] - a[0], b[1] - a[1]), m = max(1, Math.round(L / 7));
  for (let k = i === 1 && !rim ? 1 : 0; k < m; k++) { const t = k / m, e = 9 * (noise(i * 3.7 + t * L * .06, r.side * 5) - .5) * min(1, min(t, 1 - t) * 6) + 5 * (noise(a[0] * .05, a[1] * .05) - .5); o.push([mix(a[0], b[0], t) + (b[1] - a[1]) / L * e, mix(a[1], b[1], t) - (b[0] - a[0]) / L * e]);
  } } if (rim) { r.outer = o.length + 1; r.P = [r.P[0], ...o.slice(1), ...r.P.slice(6)]; r.outer = o.length + 1; } else r.P = [...A, ...o]; };
for (const r of ROCKS) if (r.kind === 'slot' || r.kind === 'rim') ROCKJ(r);
for (const r of ROCKS) r.box = r.P.reduce((b, p) => [min(b[0], p[0]), min(b[1], p[1]), max(b[2], p[0]), max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
// how far from the nearest rock face: under 0 is inside. Kept on the 2 m grid; WHICH says whose it is
const FAR = 60, SCREE = new Float32Array(W * D), RD = new Float32Array(W * D).fill(FAR), RI = new Int8Array(W * D).fill(-1);
ROCKS.forEach((r, n) => { const b = r.box, e = 56; for (let j = max(0, floor((b[1] - e - Z0) / CELL)); j <= min(D - 1, (b[3] + e - Z0) / CELL); j++) { const z = Z0 + j * CELL; for (let i = max(0, floor((b[0] - e - X0) / CELL)); i <= min(W - 1, (b[2] + e - X0) / CELL); i++) { const x = X0 + i * CELL, k = j * W + i; const q = max(b[0] - x, x - b[2], b[1] - z, z - b[3]); if (q > e) continue; const d = sdf(r.P, x, z); if (r.apron && d < r.apron * 1.4) { const t = clamp(d / (r.apron * (.75 + .6 * noise(x * .045 + n, z * .045))), 0, 1); SCREE[k] = max(SCREE[k], (r.top - r.foot) * .34 * (1 - t) ** 1.7); } if (d < RD[k]) { RD[k] = d; RI[k] = n; } } } });
const lerp = (A, x, z) => { const u = clamp((x - X0) / CELL, 0, W - 1.001), v = clamp((z - Z0) / CELL, 0, D - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * W + i; return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + W] * (1 - f) + A[k + W + 1] * f) * g; };
export const rock = (x, z) => lerp(RD, x, z), whichRock = (x, z) => ROCKS[RI[cellOf(x, z)]] || null;

// ---- the ground between: a sheet stretched over the road, the mesa top and the flat desert, worked out on an 8 m grid
const G8 = 8, w8 = Math.ceil(MAP.size[0] / G8) + 1, d8 = Math.ceil(MAP.size[1] / G8) + 1;
const desert = (x, z) => 2.2 + 3.4 * (fbm(x * .011 + 3, z * .011 + 8, 2) - .45) + 3.5 * sm((z - 262) / 60) + 2 * sm((-z - 250) / 60);
const SHEET = (() => {
  const A = new Float32Array(w8 * d8), F = new Float32Array(w8 * d8), G = new Float32Array(w8 * d8);
    for (let j = 0; j < d8; j++) for (let i = 0; i < w8; i++) { const x = X0 + i * G8, z = Z0 + j * G8, k = j * w8 + i, q = onRoad(x, z), m = sdf(MESA, x, z), l = lake(x, z); let g = desert(x, z); if (l < 26) g = mix(LAKE.y, g, sm(l / 26));
    { const r = abs(z - RAIL.z(x)); if (r < 26) g = mix(RAIL.y - .7, g, sm((r - 6) / 20)); const e = max(abs(x - STOP.x) - 44, abs(z - STOP.z) - 17); if (e < 16) g = mix(STOP.level, g, sm(e / 16)); } G[k] = g; A[k] = m < 0 ? MESA_Y : g;
    if (m < 2) { F[k] = 1; A[k] = MESA_Y + 2.2 * sm(-m / 30); } else if (q && abs(q.d) < 6 && !onTrestle(q.s)) { F[k] = 1; A[k] = q.y; } else F[k] = -(q ? .004 + .05 * sm((abs(q.d) - 16) / 26) : m < 26 && x > -300 ? .02 : .30); }
  for (let it = 0; it < 130; it++) for (let j = 1; j < d8 - 1; j++) for (let i = 1; i < w8 - 1; i++) { const k = j * w8 + i, f = F[k]; if (f > 0) continue; const a = (A[k - 1] + A[k + 1] + A[k - w8] + A[k + w8]) * .25; A[k] += ((a - f * G[k]) / (1 - f) - A[k]) * 1.5; } return A;
})();
const cub = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const sheet = (x, z) => { const u = clamp((x - X0) / G8, 1, w8 - 2.001), v = clamp((z - Z0) / G8, 1, d8 - 2.001), i = u | 0, j = v | 0, f = u - i, g = v - j, r = n => { const k = (j + n) * w8 + i; return cub(SHEET[k - 1], SHEET[k], SHEET[k + 1], SHEET[min(k + 2, SHEET.length - 1)], f); };
  return cub(r(-1), r(0), r(1), j < d8 - 2 ? r(2) : r(1), g); };
// where dust and scree lie deep, and small rises, away from the road
function raw(x, z) {
  const q = onRoad(x, z), off = q ? sm((abs(q.d) - q.w - 2) / 14) : 1, l = lake(x, z), lk = sm(l / 14), rl = sm((abs(z - RAIL.z(x)) - 5) / 9), st = sm((max(abs(x - STOP.x) - 40, abs(z - STOP.z) - 14)) / 10); let h = sheet(x, z);
    h += off * lk * rl * st * (2.6 * (fbm(x * .042, z * .042, 3) - .5) + .7 * (noise(x * .17, z * .17) - .5));
  const r = whichRock(x, z), d = rock(x, z); h += SCREE[cellOf(x, z)] * rl * (q ? sm((abs(q.d) - q.w - 1) / 16) : 1);
  if (r?.kind === 'slot' && d < 12 && d > 0) h += 1.1 * (1 - sm(d / 3.2)) * (q ? sm((abs(q.d) - q.w + .2) / 1.4) : 1);
  const v = river(x, z); if (v && v.d < 30) { const bed = v.y - .5 * sm(-v.d / 2.2) - .10, bank = v.y + .12 + max(0, v.d) * (.36 + .5 * sm((h - v.y - 3) / 6)) + 1.6 * sm((v.d - 1.5) / 4) * noise(x * .1, z * .1); h = v.d < 0 ? min(h, bed) : min(h, bank); } return h;
}
let GR = null; const grid = () => { GR = new Float32Array(W * D); for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL; GR[j * W + i] = shape(x, z, raw(x, z)); } };
function shape(x, z, g) { const q = onRoad(x, z); if (!q) return g; const a = abs(q.d), e = q.w + 1.3; if (a > e + 9 || onTrestle(q.s) && q.s > AT.tres0 + 3 && q.s < AT.tres1 - 3) return g; const r = roadY(q); return a < e ? r : mix(r, g, sm((a - e) / 9)); }
// the ground you see (no rock, no bridge)
export function land(x, z) { if (!GR) grid(); const g = lerp(GR, x, z), q = onRoad(x, z); if (!q) return g; const a = abs(q.d), e = q.w + 1.3; if (a > e + 4 || onTrestle(q.s) && q.s > AT.tres0 + 3 && q.s < AT.tres1 - 3) return g; const r = roadY(q); return a < e ? r : mix(r, g, sm((a - e) / 4)); }
// the ground as a solid thing: rock stands up out of it
export function solid(x, z) { const g = land(x, z), d = rock(x, z); if (d > 0) return g; const r = whichRock(x, z); return r ? mix(g, r.top, sm(-d / 2.4)) : g; }
// ---- what is under the wheels: grip, drag, how rough, and its name
export const wet = (x, z) => { const v = river(x, z); return v && v.d < 1 ? max(0, v.y - land(x, z)) : 0; };
const K = { name: 'gravel', grip: .86, drag: 0, rough: .5 };
export function under(x, z) {
  const q = onRoad(x, z), l = lake(x, z), a = q ? abs(q.d) : 99; let n = 'sand', g = .70, d = .8, r = .75; if (l < 1) { n = 'lake'; g = .74; d = 0; r = .18; }
  if (a < (q?.w || 0) + .9) { if (onTrestle(q.s)) { n = 'wood'; g = .92; d = 0; r = .55; } else if (tar(q.s) && a < 3.5) { n = 'tarmac'; g = 1.06; d = 0; r = .08; } else { n = 'gravel'; g = .88; d = 0; r = .42 + .4 * washboard(q.s); } } else if (max(abs(x - STOP.x) - 40, abs(z - STOP.z) - 14) < 0) { n = 'gravel'; g = .86;
    d = .1; r = .3; }
  if (rock(x, z) < 3 && a > q?.w) { n = 'rock'; g = .9; } K.name = n; K.grip = g; K.drag = d; K.rough = r; return K;
}
export const tar = s => s < 92 || s > LEN - 86;
export const washboard = s => { let k = 0; for (const [a, b] of [[AT.slot0 - 70, AT.slot0 - 26], [AT.top + 30, AT.top + 90]]) k = max(k, sm((s - a) / 8) * sm((b - s) / 8)); return k; };
export { sdf, inside, blob };
// where the ground drops away beside the road, a row of white guard stones: [side, from, to]. No car goes through them
export const EDGE = [[-1, 1328, 1392], [-1, 1706, 1850], [1, 1204, 1284], [1, 1404, 1508], [1, 1712, 1932]], EDGE_AT = 1.4;
export const guarded = (s, sd) => { for (const [k, a, b] of EDGE) if (k === sd && s > a && s < b) return true; return false; };
// the way in past the pumps and out again, worn hard by everybody who ever stopped here
export const YARD = [[-84, 181.4], [-62, 180.2], [-42, 176.4], [-26, 173.6], [-12, 173.4], [0, 174.6], [9, 180], [17, 188.4]];
export const yard = (x, z) => { if (z < 164 || z > 194 || x < -92 || x > 26) return 0; let m = 99; for (let i = 1; i < YARD.length; i++) { const [a, b] = YARD[i - 1], [c, d] = YARD[i], u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); m = min(m, hypot(x - a - u * t, z - b - v * t)); } return 1 - sm((m - 1.7) / 1.7); };

// a dirt track from the road down to the railway, with a crossing where they meet
export const CROSS = { x: -66, z: RAIL.z(-66), from: [-66, 186] };
export const spur = (x, z) => z < CROSS.from[1] || z > CROSS.z + 26 ? 0 : 1 - sm((abs(x - CROSS.x - 1.6 * sin((z - 186) * .09) * sm((z - 188) / 8) * sm((CROSS.z - 6 - z) / 8) * 1) - 1.7) / 1.5);
