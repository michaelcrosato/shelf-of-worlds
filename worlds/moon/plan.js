// The lie of the land. x runs east, z runs south, y up, metres. A wide crater with the base in the middle; the sun stands low in the west-south-west
// and never moves, so its shadows can be worked out once. Craters of every size are stamped into one grid, big to small.
const { sin, cos, max, min, abs, hypot, PI, floor, sqrt, atan2, exp } = Math;
export const clamp = (v, a, b) => max(a, min(b, v)), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const unit = v => { const l = hypot(...v); return v.map(a => a / l); };
export const MAP = { org: [-350, -340], size: [840, 680] }, BOUNDS = [-332, -322, 472, 322];
export const SUNDIR = unit([-.852, .342, .397]), EARTH = unit([.10, .285, -.947]);
// quick smooth noise, 0..1
const H = (i, j) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (H(i, j) * (1 - u) + H(i + 1, j) * u) * (1 - v) + (H(i, j + 1) * (1 - u) + H(i + 1, j + 1) * u) * v; };
export const fbm = (x, y, n = 3) => { let v = 0, a = .5, s = 0; for (let i = 0; i < n; i++) { v += a * noise(x, y); s += a; x = x * 2.03 + 17.1; y = y * 2.03 + 5.3; a *= .5; } return v / s; };
// the same numbers for a whole row of points at once, c apart: noise((x) * k + ox, y) with o layers. Along a row the same four corners serve many points, so most of the work falls away
const rowOf = (out, n, c, k, ox, y, o = 1) => { let a = .5, s = 0; for (let q = 0; q < o; q++) { const j = floor(y), b = y - j, v = b * b * (3 - 2 * b); let at = NaN, p = 0, r = 0, t = 0, w = 0; for (let i = 0; i < n; i++) { let x = (X0 + i * c) * k + ox; for (let e = 0; e < q; e++) x = x * 2.03 + 17.1; const f = floor(x), d = x - f, u = d * d * (3 - 2 * d); if (f !== at) { at = f; p = H(f, j); r = H(f + 1, j); t = H(f, j + 1); w = H(f + 1, j + 1); }
  const h = (p * (1 - u) + r * u) * (1 - v) + (t * (1 - u) + w * u) * v; out[i] = o === 1 ? h : (q ? out[i] : 0) + a * h; } s += a; y = y * 2.03 + 5.3; a *= .5; } if (o > 1) for (let i = 0; i < n; i++) out[i] /= s; return out; };
export const dice = (s = 1) => { const R = (a = 0, b = 1) => { s = s * 16807 % 2147483647; return a + (b - a) * (s % 99991) / 99991; }; for (let i = 0; i < 4; i++) R(); return R; };

// ---- where everything is
export const HUB = { x: 0, z: -7, r: 7.4 }, LOCK = { x: 0, z0: .15, z1: 3.9, w: 1.35 }, GREEN = { x0: 11, x1: 28, z: -7, r: 4 }, BUNK = { x: -13.6, z: -10.65, r: 4.7 }, GARAGE = { x: -22, z: 5, ry: .12 }, FLOOR = .14;
export const START = [8, 37, PI], MAST = [10.5, 11], DISH = { x: 24, z: -31 }, PAD = { x: 47, z: 31, r: 10 }, LANDER = { x: 71, z: 7, ry: -.6 }, SOLAR = { x: -45, z: 36 }, ROVER0 = [-13.5, 19.5, 2.3];
export const RELAY = { x: 112, z: -98 }, BREAK = { x: 67, z: -66 }, AERIAL = { x: -88, z: -56 }, BOULDER = { x: -90.6, z: -56.9, r: 2.1 }, PROBE = { x: 98, z: 98, ry: 2.2 }, BENCH = { x: 24, z: -209 }, ARRAY = { x: 392, z: 22 }, HEAT = { x: 352, z: -30 }, LEAP = { x: -12, z: 104, dx: -.68, dz: .733 };
// ---- the second chapter (launch.js): where the rocket stands, the hut that looks at it, an old lander somebody left beside the way, and three small pads to come down on
export const SITE = { x: -26, z: -112, r: 13, ry: .10 }, HUT = { x: 1.5, z: -91, ry: atan2(-27.5, -21) }, OLD = { x: -50, z: -62, ry: 1.0 }, SOFT = [{ x: 52, z: -92, r: 4.6, n: 2 }, { x: -62, z: -127, r: 4.6, n: 3, y: -4.1 }, { x: -62, z: 8, r: 4.6, n: 1 }];
export const LIFT = { LOAD: 0, DRIVE: 1, HOSES: 2, STOW: 3, BOARD: 4, UP: 5, DOWN: 6, ALL: 7 }; // how far the second chapter has got
export const ROAD = [[-14.5, 18.5], [-26, 16.5], [-34.5, 9], [-37, -4], [-36.5, -24], [-36, -46], [-35.5, -68], [-33, -86], [-29.5, -98]];
// x, z, how far, and how high
const SITES = [[SITE.x, SITE.z, 21, 0], [HUT.x, HUT.z, 7, 0], [OLD.x, OLD.z, 6, 0], [52, -92, 8, 0], [-62, -127, 7, -4.1], [-62, 8, 8, 0]];
// is this one of those places? pad: how much wider to count
export const onSite = (x, z, pad = 0) => { if (x < -72 || x > 64 || z < -142 || z > 26) return false; for (const s of SITES) if ((x - s[0]) ** 2 + (z - s[1]) ** 2 < (s[2] * .8 + pad) ** 2) return true; if (x < -10 && x > -44 && pad < 3) for (let i = 1; i < ROAD.length; i++) { const [ax, az] = ROAD[i - 1], dx = ROAD[i][0] - ax, dz = ROAD[i][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < (2.6 + pad) ** 2) return true; } return false; };
// places kept level and free of big holes: x, z, how far, and how high (or as it comes)
const FLAT = [[0, -4, 35, 0], [-22, 6, 14, 0], [47, 31, 15], [71, 7, 9], [-45, 36, 16], [2, 40, 12, 0], [112, -98, 7], [-88, -56, 9], [98, 98, 10], [24, -209, 6], [392, 22, 52], [352, -30, 10], [24, -31, 9, 0], [-13, 21, 9, 0]]; const FREE = FLAT.length; FLAT.push(...SITES);

// the timed run by rover, as a line on the ground, and two kickers built up on it: [x, z, heading, half width, run-up, height]
export const TRACK = [[4, 64], [48, 60], [90, 34], [122, 14], [146, 4], [322, -78], [342, -71], [336, -26], [322, 28], [292, 70], [255, 108], [217, 133], [178, 138.5], [138, 139], [94, 136], [56, 131], [14, 131], [-32, 127], [-54, 105], [-66, 88], [-42, 70], [4, 64]];
export const KICK = [[182, 138, atan2(-1, .03), 6.5, 17, 2.7], [12, 131, atan2(-1, -.05), 7, 16, 2.3]];
// an even way up out of the big bowl on the run home: from, to, their heights, half width
const RAMP = [-41, 121, -66, 90, -5.2, .1, 7], ramp = () => { const [ax, az, bx, bz, ha, hb, w] = RAMP, l = hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * C, z = Z0 + j * C; if (x < -100 || x > -10 || z < 60 || z > 150) continue;
  const s = (x - ax) * ux + (z - az) * uz, d = abs(-(x - ax) * uz + (z - az) * ux); if (s < -8 || s > l + 14 || d > w + 9) continue; const t = clamp(s / l, 0, 1), k = (1 - sm((d - w) / 9)) * sm((s + 8) / 8) * sm((l + 14 - s) / 14), o = j * NX + i; G[o] = mix(G[o], mix(ha, hb, t * .55 + sm(t) * .45), k); } };
export const trackD = (x, z) => { let b = 1e9; for (let i = 1; i < TRACK.length; i++) { const p = TRACK[i - 1], q = TRACK[i], dx = q[0] - p[0], dz = q[1] - p[1], t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = hypot(x - p[0] - dx * t, z - p[1] - dz * t); if (d < b) b = d; } return b; };

// long work over a grid, a band of rows at a time, with a stop after each
const bands = function* (n, m, f) { for (let a = 0; a < n; a += m) { f(a, min(n, a + m)); yield; } };

// ---- the main crater: crest height all the way round, [degrees from east towards south, metres]
const CREST = [[-180, 43], [-135, 36], [-104, 38], [-84, 41], [-58, 30], [-32, 15], [0, 13], [22, 15], [36, 5.5], [50, 5.5], [66, 22], [96, 28], [136, 36], [180, 43]];
const crestAt = a => { const d = a * 180 / PI; let i = 1; while (i < CREST.length - 1 && CREST[i][0] < d) i++; const p = CREST[i - 1], q = CREST[i]; return mix(p[1], q[1], sm((d - p[0]) / (q[0] - p[0]))); };
function basin(x, z, lo = fbm(x * .017 + 3, z * .017 + 8, 3), pl = fbm(x * .0085 + 1, z * .0085 + 5, 3)) {
  const r = hypot(x, z), low = 1.7 * (lo - .45); if (r < 129) return low; const a = atan2(z, x), c = cos(a), s = sin(a), n = noise(c * 2.3 + 9, s * 2.3 + 4), R = 214 + 22 * (n - .5) + 7 * (noise(c * 9, s * 9 + 3) - .5), r0 = 143 + 26 * (noise(c * 3 + 2, s * 3) - .5), top = crestAt(a);
  const lump = 5 * (noise(c * 21, s * 21 + r * .03) - .5) * sm((r - r0) / 40) * (1 - sm((r - R) / 50)) * min(1, top / 26), plain = 3.2 + 7 * (pl - .5);
  if (r > R) { const t = (r - R) / (34 + top * .95); const e = exp(-(t ** 1.35)); return plain * (1 - e) + (top + lump) * e; }
  if (r < r0) return low; const w = (r - r0) / (R - r0), step = .034 * sin(w * PI * 5 + 5 * n) * sin(w * PI), groove = (fbm(a * 17, r * .02, 3) - .5) * 5.5 * sin(w * PI) * min(1, top / 24); return low * (1 - w) + top * (sm(w) * .62 + w * w * .38 + step) + groove + lump; }

// ---- holes in the ground you can go into: a lava tube big enough to drive through, and a crack in the rock with ice in it.
// Each follows a line; s is how far along it, d how far to the side. The ground above them is ordinary ground
export class Burrow {
  constructor(o) { Object.assign(this, o); const [ax, az] = o.a, [bx, bz] = o.b, l = this.len = hypot(bx - ax, bz - az); this.ux = (bx - ax) / l; this.uz = (bz - az) / l; this.box = [min(ax, bx) - 34, min(az, bz) - 34, max(ax, bx) + 34, max(az, bz) + 34]; }
  near(x, z) { const b = this.box; return x > b[0] && x < b[2] && z > b[1] && z < b[3]; }
  find(x, z, o = {}) { const a = x - this.a[0], b = z - this.a[1]; o.s = a * this.ux + b * this.uz; o.d = -a * this.uz + b * this.ux - this.off(o.s); return o; }
  at(s, d = 0) { const e = d + this.off(s); return [this.a[0] + this.ux * s - this.uz * e, this.a[1] + this.uz * s + this.ux * e]; }
  // how high the roof is over the floor at a place across the tunnel
  arch(s, d) { const t = abs(d) / this.w(s); return t >= 1 ? 0 : this.c(s) * sqrt(1 - t ** 2.7); }
  sky(s, d) { const k = this.light; return k && ((s - k.s) / k.l) ** 2 + (d / k.w) ** 2 < 1 + .30 * (noise(s * .35, d * .5) - .5); }
  // 0 ordinary ground, 1 the open mouth, 2 roofed over, 3 under the hole in the roof
  kind(x, z, g, q = this.find(x, z, Q)) { if (q.s < -4 || q.s > this.len + 4 || abs(q.d) >= this.w(q.s)) return 0; const f = this.f(q.s); if (g < f + .3) return 0; if (this.sky(q.s, q.d)) return 3; return g < f + this.arch(q.s, q.d) + .55 ? 1 : 2; }
}
const Q = { s: 0, d: 0 };
export const TUBE = new Burrow({ id: 'tube', a: [146, 4], b: [322, -78], off: s => 7 * sm((s - 134) / 52) - 6 * sm((44 - s) / 46), w: s => 7.6 + 1.1 * sin(s * .055 + 1) + .6 * sin(s * .13), c: s => 9.4 + .9 * sin(s * .04 + 2), f: s => .3 + 2.9 * sm(s / 190) + .25 * sin(s * .07), s0: 25, s1: 168, top: 14.6, front: 11, wide: 17, light: { s: 84, l: 17, w: 5.2 } });
export const CAVE = new Burrow({ id: 'cave', a: [-138, 32], b: [-196, 47], off: s => 1.6 * sin(s * .13), w: s => s > 57 ? .3 : 1.75 + .35 * sin(s * .5) + 6.6 * sm((s - 26) / 11) * sm((58 - s) / 9), c: s => 6.2 + 2.0 * sm((s - 24) / 12) * sm((58 - s) / 9) - 4.5 * sm((s - 52) / 7), f: s => 1.1 + 1.1 * sm(s / 26), s0: 13, s1: 200, top: 15, front: 6, wide: 13 });
export const BURROWS = [TUBE, CAVE];
function hill(b, x, z, h) { // the rise that holds the tunnel, and a level way in
  const q = b.find(x, z, Q), a = abs(q.d), w = b.w(clamp(q.s, 0, b.len)); if (q.s < -34 || q.s > b.len + 34) return h; const f = b.f(clamp(q.s, 0, b.len)), ends = min(sm((q.s - b.s0) / b.front), sm((b.s1 - q.s) / b.front)), out = sm(1 - max(0, a - w - 2.5) / b.wide);
  const way = (1 - sm((a - w - .5) / 9)) * sm((q.s + 32) / 20) * sm((b.len + 32 - q.s) / 20) * (ends > 0 ? 1 : 1); h = mix(h, f, way * max(sm((b.s0 + 14 - q.s) / 14), sm((q.s - b.s1 + 14) / 14))); const e = ends * out; return h + max(0, f + (b.top + 2.6 * (noise(x * .09, z * .09) - .5)) * e - h) * min(1, e * 5); }

// ---- the grid that everything stands on: 1.25 m between points
export const C = 1.25, NX = 673, NZ = 545, X0 = MAP.org[0], Z0 = MAP.org[1]; export const G = new Float32Array(NX * NZ);
const cone = (A, nx, nz, c, x, z, r, dep, lip, soft = 1) => { // press one crater into a grid: a bowl with a round lip
  const R = r * 2.1, i0 = max(0, Math.ceil((x - R - X0) / c)), i1 = min(nx - 1, floor((x + R - X0) / c)), j0 = max(0, Math.ceil((z - R - Z0) / c)), j1 = min(nz - 1, floor((z + R - Z0) / c));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = X0 + i * c - x, dz = Z0 + j * c - z, t = sqrt(dx * dx + dz * dz) / r; if (t > 2.1) continue; const e = t - 1, k = t < 1 ? .30 * soft : .42; A[j * nx + i] += (t < 1 ? -dep * (1 - t * t) * (1 - .25 * t * t) : 0) + lip * exp(-(e * e) / (k * k)) * (t > 1 ? sm((2.1 - t) / .7) : 1); } };
// x, z, radius, depth, lip, and how fresh (bright rays round it)
export const BIG = [[-34, 128, 31, 6.4, 1.7], [66, -134, 25, 5, 1.4], [-62, -128, 20, 4.4, 1.2], [126, 52, 21, 4.6, 1.5, .5], [-104, 82, 17, 3.6, 1.0], [30, 78, 9, 2.0, .6], [67, -66, 4.4, 1.15, .40, 1], [18, 50, 4.6, 1.0, .35], [-16, 62, 7, 1.5, .5], [-6, -62, 8, 1.6, .5], [-66, -14, 10, 2.1, .7], [92, 8, 6.5, 1.5, .5],
  [400, 170, 52, 10, 3], [262, 208, 34, 7.5, 2.4, .7], [372, -210, 46, 9.5, 2.8], [250, -190, 22, 5, 1.5], [452, -92, 26, 5.4, 1.6], [300, 92, 15, 3.4, 1.1], [-262, -160, 26, 5.6, 1.7], [-268, 190, 30, 6.4, 1.8], [-150, 262, 34, 7, 2], [40, 270, 26, 5.6, 1.7], [150, -262, 30, 6.4, 1.9, .6], [-80, -278, 24, 5, 1.6], [330, 24, 7, 1.7, .55]];
const freeOf = (x, z, r) => { if (r > 2.4 && trackD(x, z) < 4 + r * 1.5) return false; for (let i = 0; i < FREE; i++) { const f = FLAT[i]; if (hypot(x - f[0], z - f[1]) < f[2] * .85 + r * 1.5) return false; } for (const b of BURROWS) if (b.near(x, z)) { const q = b.find(x, z, Q); if (abs(q.d) < 13 + r * 1.4 && q.s > -30 && q.s < b.len + 26) return false; } return true; };
export const SCAR = []; // middling craters, kept so that boulders can lie round the fresh ones
// the ground is raised when the world opens (raise), a band of rows at a time. Whoever asks before that gets it at once
function* raising() { const lev = FLAT.map(f => f[3] ?? basin(f[0], f[1]));
  const [A, B, D, E] = [0, 1, 2, 3].map(() => new Float64Array(NX)); yield* bands(NZ, 90, (j0, j1) => { for (let j = j0; j < j1; j++) { const z = Z0 + j * C; rowOf(A, NX, C, .017, 3, z * .017 + 8, 3); rowOf(B, NX, C, .0085, 1, z * .0085 + 5, 3); rowOf(D, NX, C, .045, 11, z * .045, 2); rowOf(E, NX, C, .16, 0, z * .16);
    for (let i = 0; i < NX; i++) { let h = basin(X0 + i * C, z, A[i], B[i]); h += 1.0 * (D[i] - .5) + .35 * (E[i] - .5); G[j * NX + i] = h; } } });
  for (const b of BIG) cone(G, NX, NZ, C, b[0], b[1], b[2], b[3], b[4]);
  const R = dice(4177); for (let n = 0; n < 1050; n++) { const x = X0 + R() * MAP.size[0], z = Z0 + R() * MAP.size[1], r = min(15, 2.1 * (R(.004, 1)) ** -.54), fr = R(); if (!freeOf(x, z, r)) continue; if (onSite(x, z, r * 1.5)) { if (r > 3.2) SCAR.push([x, z, r, fr, 1]); /* not dug, but still counted, so that every stone elsewhere stays where it was */ continue; } const d = r * (.13 + .12 * fr); cone(G, NX, NZ, C, x, z, r, d, d * (.22 + .12 * fr)); if (r > 3.2) SCAR.push([x, z, r, fr]); }
  yield; // each of these reaches only so far: the points round it, one place after another
  const round = (x0, z0, x1, z1, f) => { const i0 = max(0, floor((x0 - X0) / C)), i1 = min(NX - 1, Math.ceil((x1 - X0) / C)), j0 = max(0, floor((z0 - Z0) / C)), j1 = min(NZ - 1, Math.ceil((z1 - Z0) / C)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * NX + i; G[k] = f(X0 + i * C, Z0 + j * C, G[k]); } };
  FLAT.forEach((f, n) => { const w = f[2] * 1.5; round(f[0] - w, f[1] - w, f[0] + w, f[1] + w, (x, z, h) => { const dx = x - f[0], dz = z - f[1], d = sqrt(dx * dx + dz * dz); return d < w ? mix(lev[n], h, sm((d / f[2] - .72) / .78)) : h; }); }); yield;
  for (const b of BURROWS) round(...b.box, (x, z, h) => b.near(x, z) ? hill(b, x, z, h) : h);
  for (const [kx, kz, ry, w, run, up] of KICK) round(kx - 30, kz - 30, kx + 30, kz + 30, (x, z, h) => { const dx = x - kx, dz = z - kz, a = dx * sin(ry) + dz * cos(ry), l = abs(dx * cos(ry) - dz * sin(ry)); return a > -run && a < 5 && l < w + 6 ? h + up * (a < 0 ? ((a + run) / run) ** 1.7 : 1 - sm(a / 5)) * (1 - sm((l - w) / 6)) : h; });
  ramp(); }
let up = raising(), busy = false; export function* raise() { while (up) { busy = true; const r = up.next(); busy = false; if (r.done) up = null; else yield; } } const now = () => { for (const _ of raise()) void _; };
const lerp = (A, x, z) => { const u = clamp((x - X0) / C, 0, NX - 1.001), v = clamp((z - Z0) / C, 0, NZ - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * NX + i; return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + NX] * (1 - f) + A[k + NX + 1] * f) * g; };
// the ground seen from above, roofs of tunnels included
export const land = (x, z) => { if (up && !busy) now(); return lerp(G, x, z); };
export const inBurrow = (x, z, g = land(x, z)) => { for (const b of BURROWS) if (b.near(x, z)) { const k = b.kind(x, z, g); if (k) return b; } return null; };
export const floorOf = (b, x, z) => { const q = b.find(x, z, Q); return b.f(q.s) + .16 * (noise(x * .6, z * .6) - .5) * 2; };
// the ground as a solid thing: the floor inside a tunnel. What lies over it is a deck (solid.js)
export function height(x, z) { const g = land(x, z), b = inBurrow(x, z, g); return b ? floorOf(b, x, z) : g; }
export const slope = (x, z, e = .9) => [(land(x + e, z) - land(x - e, z)) / (2 * e), (land(x, z + e) - land(x, z - e)) / (2 * e)];

// ---- twice as fine, for the picture only: small craters, which way the ground leans, how bright it is, and where the sun does not reach
export const FC = C / 2, FX = 1344, FZ = 1088; export let SHADE = null, HS = null;
export function* relief() {
  const F = new Float32Array(FX * FZ), row = new Float32Array(FX * (NZ + 2)), g = (i, j) => G[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)];
  yield* bands(NZ, 280, (j0, j1) => { for (let j = j0; j < j1; j++) for (let i = 0; i < FX; i++) { const a = i >> 1; row[j * FX + i] = i & 1 ? (9 * (g(a, j) + g(a + 1, j)) - g(a - 1, j) - g(a + 2, j)) / 16 : g(a, j); } });
  yield* bands(FZ, 600, (y0, y1) => { for (let j = y0; j < y1; j++) { const b = j >> 1, o = j * FX, r0 = max(0, b - 1) * FX, r1 = b * FX, r2 = min(NZ - 1, b + 1) * FX, r3 = min(NZ - 1, b + 2) * FX; if (j & 1) for (let i = 0; i < FX; i++) F[o + i] = (9 * (row[r1 + i] + row[r2 + i]) - row[r0 + i] - row[r3 + i]) / 16; else for (let i = 0; i < FX; i++) F[o + i] = row[r1 + i]; } });
  const R = dice(991), A = new Float32Array(FX * FZ).fill(1); yield* bands(7600, 2600, (n0, n1) => { for (let n = n0; n < n1; n++) { const x = X0 + R() * MAP.size[0], z = Z0 + R() * MAP.size[1], r = .75 * R(.03, 1) ** -.42, fr = R(); if (r < 2.3 && hypot(x, z + 4) > 27) cone(F, FX, FZ, FC, x, z, r, r * (.12 + .16 * fr), r * .055, .9); } });
  // bright rays thrown out by the fresh ones
  const FRESH = [...BIG, ...SCAR.filter(s => s[3] > .90 && s[2] > 4 && !s[4]).map(s => [s[0], s[1], s[2], 0, 0, .55])].filter(b => b[5]); yield* bands(FRESH.length, 6, (n0, n1) => { for (let n = n0; n < n1; n++) { const [x, z, r, , , fr] = FRESH[n]; const W = r * 6.5, i0 = max(0, floor((x - W - X0) / FC)), i1 = min(FX - 1, floor((x + W - X0) / FC)), j0 = max(0, floor((z - W - Z0) / FC)), j1 = min(FZ - 1, floor((z + W - Z0) / FC));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = X0 + i * FC - x, dz = Z0 + j * FC - z, d = sqrt(dx * dx + dz * dz), t = d / r; if (t > 6.5) continue;
      const a = atan2(dz, dx), ray = noise(cos(a) * 5 + x, sin(a) * 5 + z) * .6 + noise(cos(a) * 13 + z, sin(a) * 13) * .4, k = t < 1.15 ? .55 : exp(-(t - 1.15) / 1.9) * sm((ray - .36) * 4) * .75; A[j * FX + i] += fr * k * .75; } } });
  // shadows of the land: swept from the sunny side, each dot from the two before it in its own row and the next, so the last row comes first. S is the height below which it is dark, D how far off what throws it stands
  const lx = -SUNDIR[0], hz = hypot(SUNDIR[0], SUNDIR[2]), dz = SUNDIR[2] / lx, st = FC * hz / lx, drop = st * SUNDIR[1] / hz, S = new Float32Array(FX * FZ).fill(-99), D = new Float32Array(FX * FZ);
  yield* bands(FZ, 280, (n0, n1) => { for (let j = FZ - 1 - n0; j >= FZ - n1; j--) for (let i = 1; i < FX; i++) { const k = j * FX + i, a = k - 1, b = j < FZ - 1 ? a + FX : a, ha = max(F[a], S[a]), hb = max(F[b], S[b]); S[k] = ha + (hb - ha) * dz - drop; D[k] = (F[a] >= S[a] ? 0 : D[a]) * (1 - dz) + (F[b] >= S[b] ? 0 : D[b]) * dz + st; } });
  const px = new Uint8Array(FX * FZ * 4), sh = SHADE = new Uint8Array(FX * FZ); HS = S; const byte = v => clamp(Math.round(v * 255), 0, 255), NA = new Float64Array(FX), NB = new Float64Array(FX);
  yield* bands(FZ, 180, (y0, y1) => { for (let j = y0; j < y1; j++) { const z = Z0 + j * FC; rowOf(NA, FX, FC, .013, 3, z * .013); rowOf(NB, FX, FC, .11, 0, z * .11); for (let i = 0; i < FX; i++) { const k = j * FX + i, gx = (F[j * FX + min(FX - 1, i + 1)] - F[j * FX + max(0, i - 1)]) / (2 * FC), gz = (F[min(FZ - 1, j + 1) * FX + i] - F[max(0, j - 1) * FX + i]) / (2 * FC), l = 1 / sqrt(1 + gx * gx + gz * gz), w = .07 + .011 * D[k], o = k * 4;
    const lit = sm((F[k] - S[k]) / w * .5 + .5); px[o] = byte(-gx * l * .5 + .5); px[o + 1] = byte(-gz * l * .5 + .5); px[o + 2] = byte((A[k] * (.80 + .34 * NA[i] + .10 * (NB[i] - .5)) * (1 + .22 * sm((1 - l) * 5))) * .5); px[o + 3] = sh[k] = byte(lit); } } });
  return { px, D };
}
// how much sun reaches a place: 0 in the shade of the land, 1 in the open
export function sunAt(x, z, y) { if (!HS) return 1; const i = clamp(floor((x - X0) / FC), 0, FX - 1), j = clamp(floor((z - Z0) / FC), 0, FZ - 1), k = j * FX + i; return y === undefined ? SHADE[k] / 255 : sm((y - HS[k]) / .8 + .5); }
export const under = (x, z) => inBurrow(x, z) ? 'rock' : hypot(x - PAD.x, z - PAD.z) < PAD.r || hypot(x - SITE.x, z - SITE.z) < SITE.r || SOFT.some(p => hypot(x - p.x, z - p.z) < p.r) ? 'pad' : 'dust';
