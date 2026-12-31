// The lie of the sky. x runs east, z runs south, y is up; the cloud sea lies at -100 and the islands hang above it. Metres.
//   south (z 232) the post hut | south west the terraces | north of it the arch, in the middle | east the falls, and the island with the tree
//   far north west the cold peak | far north east the moorings, with two small rocks on rope bridges
import { len2, len3 } from '../../engine/fast.js';
const { sin, cos, max, min, abs, hypot, PI, exp, floor, sqrt, atan2 } = Math;
export const sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, wrap = a => atan2(sin(a), cos(a));
export const SEA = -100, VOID = -150, MAP = { org: [-205, -275], size: [430, 550], hres: 768 }, BOUNDS = [-900, -900, 900, 900], MID = { x: 6, z: 4, r: 330 };
// value noise, for shapes
const P = new Float32Array(4096); { let s = 90210; for (let i = 0; i < 4096; i++) { s = s * 16807 % 2147483647; P[i] = (s % 100003) / 100003; } }
const h3 = (x, y, z) => P[((x * 73 ^ y * 157 ^ z * 311) & 4095)];
export function n3(x, y, z) { const i = floor(x), j = floor(y), k = floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); const q = (y0, z0) => { const p = h3(i, y0, z0); return p + (h3(i + 1, y0, z0) - p) * a; }; const e = q(j, k), f = q(j, k + 1), g = e + (q(j + 1, k) - e) * b, h = f + (q(j + 1, k + 1) - f) * b; return g + (h - g) * c; }
export const n2 = (x, z) => n3(x, 7.5, z);
const rand = s => () => { s = s * 16807 % 2147483647; return (s % 99991) / 99991; };

// ---- the islands. r: how far across (half), y: the lie of the top, deep: how far the rock hangs down. mat: where the post lands, from the middle
const A = [-22, -20]; // the top of the orchard: terraces are rings about this place
export const STREAM = [[13, -13], [9, -6], [4, 0], [2, 8], [-3, 16], [-9, 23], [-13, 29], [-17, 37]];
export const ISLES = [
  { id: 'hut', x: 0, z: 232, y: 4, r: 25, deep: 42, seed: 3, mat: [11, 9], pads: [[-10.5, -4.5, 4.6], [12, -8, 4], [0, -10, 5]] },
  { id: 'farm', x: -122, z: 96, y: -7, r: 39, deep: 52, seed: 11, mat: [24, 1], pads: [] },
  { id: 'falls', x: 96, z: 24, y: 28, r: 33, deep: 56, seed: 23, mat: [-17, 2], pads: [[2.6, 18, 4.6]] },
  { id: 'arch', x: -12, z: -14, y: -4, r: 31, deep: 46, seed: 31, mat: [1, 19], pads: [] },
  { id: 'town', x: 128, z: -186, y: 14, r: 37, deep: 54, seed: 47, mat: [-3, 17], pads: [[0, 0, 13]] },
  { id: 'peak', x: -134, z: -152, y: 44, r: 45, deep: 80, seed: 59, mat: [20, 25], pads: [[5, 17, 10]] },
  { id: 'tree', x: 64, z: 150, y: 16, r: 13.5, deep: 25, seed: 71, mat: [.5, 8.2], pads: [] },
  { id: 'west', x: 70, z: -154, y: 11.5, r: 10, deep: 20, seed: 83, pads: [[0, 0, 5]] },
  { id: 'north', x: 188, z: -224, y: 17, r: 9.5, deep: 19, seed: 97, pads: [[0, 0, 5]] }
];
export const isle = Object.fromEntries(ISLES.map(i => [i.id, i]));
for (const I of ISLES) {
  const R = rand(I.seed * 7919), a = [0, 1, 2, 3, 4].map(() => R() * 6.28), N = 360; I.rim = new Float32Array(N + 1); I.max = 0;
  for (let i = 0; i <= N; i++) { const t = i / N * 2 * PI; const k = 1 + .085 * sin(t * 2 + a[0]) + .065 * sin(t * 3 + a[1]) + .045 * sin(t * 5 + a[2]) + .026 * sin(t * 9 + a[3]) + .016 * sin(t * 17 + a[4]); I.rim[i] = I.r * k; I.max = max(I.max, I.rim[i]); }
  // the rock hangs in columns: a great one in the middle and lesser ones about it, each its own length
  const n = I.r > 20 ? 19 : 9; I.cols = [[(R() - .5) * I.r * .3, (R() - .5) * I.r * .3, I.r * .34, I.deep, R() * 6]]; for (let i = 0; i < n; i++) { const t = i * 2.39996 + R() * .5, q = .20 + .62 * Math.sqrt((i + .5) / n); I.cols.push([cos(t) * q * I.r, sin(t) * q * I.r, I.r * (.12 + R() * .13), I.deep * (.34 + .72 * R()) * (1.16 - .82 * q), R() * 6]); }
  I.low = I.y - I.deep - 4;
}
export const rim = (I, x, z) => { let t = atan2(z - I.z, x - I.x) / (2 * PI) * 360; if (t < 0) t += 360; const i = t | 0, f = t - i; return I.rim[i] * (1 - f) + I.rim[min(360, i + 1)] * f; };
// how far in from the edge; under 0 is thin air
export const edge = (I, x, z) => rim(I, x, z) - len2(x - I.x, z - I.z);
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return [len2(x - a[0] - dx * t, z - a[1] - dz * t), t]; };
export const along = (L, x, z) => { let d = 1e9, t = 0; for (let i = 1; i < L.length; i++) { const s = seg(x, z, L[i - 1], L[i]); if (s[0] < d) { d = s[0]; t = i - 1 + s[1]; } } return [d, t / (L.length - 1)]; };
export const STEP = 1.9, ring = p => p < 15 ? 0 : (p - 15) / 8 + 1;           // which terrace
export const lane = (x, z) => (x - A[0]) * -.7071 + (z - A[1]) * .7071;          // how far off the orchard's middle path
export const bed = t => isle.falls.y + 5.6 - 6.8 * t - 1.1 * sm((t - .9) / .1);  // the stream's bed, by how far along
const PEAK = [-10, -13];
// the lie of each top, before anything is levelled for a house. x, z from the middle of the island
const RAW = {
  hut: (x, z) => .5 * n2(x * .09, z * .09) + .9 * sm((len2(x + 14, z - 12) - 3) / -14),
  // five terraces with a wall to each; under the last of them the ground runs down to the edge as one long grassy slope
  farm: (x, z) => { const p = len2(x - A[0], z - A[1]), v = lane(x, z), q = ring(p), L = p < 15 ? 0 : q < 5.5 ? floor(q) : q - .5, way = 1 - sm((abs(v) - 1.5) / .5), r = max(0, q - .5); return 9 - STEP * lerp(L, r, way); },
  falls: (x, z) => 6.4 * sm((x * .62 - z * .62 + 9) / 34) + .5 * n2(x * .1, z * .1),
  arch: (x, z) => 1.4 * n2(x * .07 + 3, z * .07) + .8 * sm((abs(x) - 14) / 8),
  town: (x, z) => 1.0 * n2(x * .06 + 9, z * .06) + 3.0 * sm((-z - 15) / 12),
  peak: (x, z) => { const d = len2(x - PEAK[0], z - PEAK[1]), t = atan2(z - PEAK[1], x - PEAK[0]), rd = 1 + .16 * sin(t * 3 + 1) + .12 * sin(t * 7 + 2 + d * .1), k = max(0, 1 - d / (34 * rd)), g = 1 - abs(2 * n2(x * .085 + 2, z * .085) - 1), g2 = 1 - abs(2 * n2(x * .19 + 7, z * .19) - 1); return 40 * k ** 1.9 + (12 * (g - .45) + 5 * (g2 - .5)) * sm(k * 2.2) * (1 - .55 * sm((k - .55) / .4)) + 4 * k; },
  tree: (x, z) => 1.7 * (1 - (x * x + z * z) / 180), west: () => 0, north: () => 0
};
for (const I of ISLES) { const f = RAW[I.id]; I.flat = [...(I.mat ? [[...I.mat, I.r < 20 ? 3.4 : 4.6]] : []), ...I.pads].map(([x, z, r]) => [x, z, r, f(x, z)]); }
function lie(I, x, z, e) { const u = x - I.x, v = z - I.z; let h = RAW[I.id](u, v); if (I.id === 'falls') { const [d, t] = along(STREAM, u, v), b = bed(t) - I.y; h = lerp(b - .35, h, sm((d - 1.0) / 3.4)); } for (const [a, b, r, y] of I.flat) { const d = len2(u - a, v - b); if (d < r + 3) h = lerp(y, h, sm((d - r) / 3)); } return I.y + h - 1.5 * (1 - sm(e / 4.5)); }
export function at(x, z, out = 0) { for (const I of ISLES) { const dx = x - I.x, dz = z - I.z, r = I.max + out; if (dx * dx + dz * dz > r * r) continue; if (edge(I, x, z) > -out) return I; } return null; }
export function height(x, z) { const I = at(x, z); return I ? lie(I, x, z, edge(I, x, z)) : VOID; }
// the same, but reaching out past the edges, for the picture of the ground that the light works from
export function wide(x, z) { const I = at(x, z, 9); return I ? lie(I, x, z, max(0, edge(I, x, z))) : VOID; }
export function kind(x, z) { const I = at(x, z); if (!I) return 'stone'; const u = x - I.x, v = z - I.z; if (I.mat && len2(u - I.mat[0], v - I.mat[1]) < 4.2) return 'wood'; if (I.id === 'peak') return 'snow'; if (I.id === 'falls' && along(STREAM, u, v)[0] < 1.5) return 'water'; if (path(x, z) < 0) return 'gravel'; return 'grass'; }

// ---- worn paths [from the middle of the island]
const WAYS = { hut: [[[0, 22], [0, 8], [0, -18]], [[0, 2], [-5, -.8]], [[0, 4], [7, 8]]], farm: [[[-14, -12], [12, 14], [26, 28]], [[17, 19], [24, 4]]], falls: [[[-17, 2], [-6, 5], [3, 5.5], [9, 9], [7, 14]], [[-17, 2], [-12, -10], [2, -16]]], arch: [[[1, 19], [0, 6], [0, -14]], [[0, 4], [-13, 2]], [[0, 4], [13, -2]]], town: [[[-3, 17], [0, 4], [2, -10]], [[0, 2], [-18, 9], [-33, 18]], [[0, 0], [20, -11], [33, -21]], [[0, 2], [22, 10], [31, 12]]], peak: [[[20, 25], [8, 18]]], tree: [[[.5, 8], [0, 2]]], west: [], north: [] };
export const path = (x, z) => { const I = at(x, z); if (!I) return 9; let d = 9; for (const L of WAYS[I.id]) d = min(d, along(L, x - I.x, z - I.z)[0]); return d - 1.15 - .5 * (n2(x * .5, z * .5) - .5); };

// ---- the rock, as a distance: under 0 is inside it. Good enough near the surface to slide along
const smin = (a, b, k) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - h * h * k * .25; };
export const ARCH = { x: 23, top: 39, z: 0 }; { const L = ARCH.line = []; for (let i = 0; i <= 14; i++) { const f = i / 14 * PI, c = cos(f), s = sin(f); L.push([-ARCH.x * Math.sign(c) * abs(c) ** .82, -5 + (ARCH.top + 1) * s ** .74, 1.6 * sin(f * 3 + .6), lerp(7.4, 4.5, s ** 1.4)]); } }
const archD = (u, h, v) => { let d = 99; const L = ARCH.line; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], t = max(0, min(1, ((u - a[0]) * x + (h - a[1]) * y + (v - a[2]) * z) / (x * x + y * y + z * z))), px = u - a[0] - x * t, py = h - a[1] - y * t, pz = (v - a[2] - z * t) * .86; d = min(d, len3(px, py, pz) - lerp(a[3], b[3], t)); } return d; };
export const CROWN = isle.arch.y + ARCH.top - 1.0; // where you can stand on top of the arch
export function rock(I, x, y, z) {
  const u = x - I.x, v = z - I.z, r = len2(u, v), top = I.y - 1.2, dn = top - y, R = rim(I, x, z), w = n3(x * .10, y * .10, z * .10) - .5, w2 = n3(x * .31 + 7, y * .21, z * .31) - .5;
  const D = I.deep * .34, cl = I.deep * .13 + 1.5, t = max(0, dn / D); let d = max((r - R * (1 - .06 * sm(dn / cl) + .012 * sin(atan2(v, u) * 27 + w * 5))) * .9, (r - R * (1.04 - max(0, dn - cl) / D)) * D / len2(D, I.r)); const kk = I.r * .09 + .6;
  for (const [cx, cz, cr, len, sd] of I.cols) { const px = u - cx, pz = v - cz, q = len2(px, pz); if (q > cr * 2.4 + 9) continue; const s = dn / len; let e; if (s > 1) e = len2(q, dn - len); else { const a = atan2(pz, px), k = max(0, 1 - max(0, s)); e = (q - cr * k ** .72 * (1 + .13 * sin(a * 4 + sd + y * .05) + .07 * sin(a * 9 + sd * 3))) * .86; } d = smin(d, e, kk); }
  if (dn > -3) d += w * (I.r > 20 ? 4.4 : 2.4) + w2 * 1.5 + .55 * sin(y * .82 + w * 7) * sm(t * 6);
  if (dn < 14) { const e = max(0, R - r), cap = y - (lie(I, x, z, e) - .55); d = max(d, cap); }
  if (I.id === 'arch' && y > I.y - 10 && abs(u) < 36 && abs(v) < 14) { let a = archD(u, y - I.y, v) + w * 3.4 + w2 * 1.6; if (abs(u) < 13) a = max(a, y - (CROWN - .3) - .16 * max(0, abs(u) - 8.5)); d = smin(d, a, 3.5); }
  return d;
}
// everything hard in the air at one place: how far off it is
export function solid(x, y, z, S, cam) {
  let d = 40; if (y > -100 && y < 100) for (const I of ISLES) { const dx = x - I.x, dz = z - I.z, q = I.max + 14; if (dx * dx + dz * dz > q * q || y < I.low - 6) continue; const e = edge(I, x, z); if (e > 0) { const h = lie(I, x, z, e); if (y > h - 1 && I.id !== 'arch') { d = min(d, y - h); continue; } } d = min(d, rock(I, x, y, z)); }
  if (S) { for (const s of S.near(x, z)) { if (s.deck && !s.solid || s.air || cam && (s.cam === false || s.r && !s.cam)) continue; const y0 = s.deck ? s.y0 : s.y0, dy = max(y0 - y, y - s.y1), dx = x - s.x, dz = z - s.z; let h; if (s.r) h = len2(dx, dz) - s.r; else { const lx = abs(dx * s.c - dz * s.s) - s.hw, lz = abs(dx * s.s + dz * s.c) - s.hd; h = max(lx, lz) > 0 ? len2(max(0, lx), max(0, lz)) : max(lx, lz); } d = min(d, h > 0 && dy > 0 ? len2(h, dy) : max(h, dy)); } for (const s of S.shells || []) d = min(d, s(x, y, z)); }
  return d;
}

// ---- the air. Warm columns that lift, and rivers of wind between the islands
export const WARM = [{ x: 7, z: 170, r: 19, top: 62 }, { x: -70, z: 44, r: 20, top: 66 }, { x: 40, z: 24, r: 19, top: 78 }, { x: -64, z: -98, r: 21, top: 100 }, { x: 92, z: -104, r: 20, top: 74 }, { x: 26, z: -200, r: 19, top: 84 }];
export const RIVERS = [ // [x, y, z] along the middle
  [[30, 26, 148], [30, 34, 96], [38, 40, 40], [60, 42, -30], [84, 40, -90], [98, 34, -140]],
  [[-128, 14, 50], [-166, 24, -4], [-178, 46, -70], [-164, 66, -118]],
  [[92, 38, -212], [40, 50, -246], [-28, 62, -240], [-84, 70, -196]],
  [[90, 12, -92], [78, 24, -50], [60, 38, -8], [58, 44, 30]],
  [[-66, 34, -120], [-58, 26, -50], [-56, 20, 30], [-44, 18, 110], [-18, 18, 176]]
];
// a curve through the points, cut into even steps: [x, y, z] and the way it goes
export function smooth(L, step = 6) { const q = []; const pt = (a, b, c, d, t) => a.map((_, i) => .5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t ** 3)); for (let i = 0; i < L.length - 1; i++) { const a = L[max(0, i - 1)], b = L[i], c = L[i + 1], d = L[min(L.length - 1, i + 2)], n = max(1, Math.round(hypot(...c.map((v, e) => v - b[e])) / step)); for (let k = 0; k < n; k++) q.push(pt(a, b, c, d, k / n)); } q.push(L.at(-1).slice()); return q; }
export const FLOW = RIVERS.map(r => smooth(r, 8));
// what the air does at a place: [push x, lift, push z, how deep in a river]
const OUT = [0, 0, 0, 0];
export function air(x, y, z, o = OUT) {
  o[0] = o[1] = o[2] = o[3] = 0; for (const w of WARM) { const d = len2(x - w.x, z - w.z); if (d > w.r * 1.3) continue; const k = 1 - sm((d - w.r * .50) / (w.r * .75)); o[1] += 13.5 * k * sm((w.top - y) / 14) * sm((y - SEA + 6) / 12); const s = 2.6 * k; if (d > 1) { o[0] -= (x - w.x) / d * s; o[2] -= (z - w.z) / d * s; } }
  for (const F of FLOW) { let b = 1e9, bi = 0; for (let i = 0; i < F.length; i += 3) { const p = F[i], d = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2; if (d < b) { b = d; bi = i; } } if (b > 1200) continue; b = 1e9; for (let i = max(1, bi - 3); i <= min(F.length - 1, bi + 4); i++) { const p = F[i - 1], q = F[i], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = dx * dx + dy * dy + dz * dz, t = max(0, min(1, ((x - p[0]) * dx + (y - p[1]) * dy + (z - p[2]) * dz) / l)), ex = p[0] + dx * t - x, ey = p[1] + dy * t - y, ez = p[2] + dz * t - z, d = len3(ex, ey, ez); if (d < b) { b = d; const k = 1 - sm((d - 4) / 8), L = sqrt(l); if (k > o[3]) { o[3] = k; o[0] = dx / L * 15 * k + ex * .5 * k; o[1] = dy / L * 15 * k + ey * .7 * k; o[2] = dz / L * 15 * k + ez * .5 * k; } } } }
  return o;
}
export { A as APEX, PEAK, exp };
