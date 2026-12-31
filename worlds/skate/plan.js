// The lie of the old baths. x runs east, z runs south, metres. One function, high(x, z), is everything a wheel can roll on: pools, ramps, steps, the street.
//   z -36 .. -30 the bath house | -30 .. -25.5 its terrace | -23 .. -12 the plaza | -12 .. 2 the deep pool | the shallow pool east of it | the kidney and the ditch to the south | outside: a street going down and round
const { sin, cos, max, min, abs, hypot, PI, floor, sqrt, atan2, tan } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
export const MAP = { org: [-60, -52], size: [124, 116] }, BOUNDS = [-51, -29.6, 57.2, 48], START = [-1.4, 9.8, PI + .96], TILT = 80 * PI / 180;
const KS = sin(TILT), KC = 1 - cos(TILT);
// ---- pools: how far inside the edge (under 0 is outside), and how deep there
const box = (cx, cz, hx, hz, r) => (x, z) => { const a = abs(x - cx) - hx + r, b = abs(z - cz) - hz + r; return -(min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r); };
const kid = (x, z) => { const a = hypot(x - 8, z - 15.6) - 5.2, b = hypot(x - 15.4, z - 17.6) - 4.5, k = 3.4, h = max(k - abs(a - b), 0) / k; return -(min(a, b) - h * h * k * .25); };
export const POOLS = {
  deep: { c: [-12, -5], b: [-27, -12, 3, 2], in: box(-12, -5, 15, 7, 3.6), deep: x => 2.9 - 1.6 * sm((x + 21) / 15), n: 132 },
  shallow: { c: [22, -9], b: [11, -15.5, 33, -2.5], in: box(22, -9, 11, 6.5, 2.3), deep: () => .95, n: 108 },
  kidney: { c: [11.4, 16.5], b: [2.6, 10, 20.2, 22.4], in: kid, deep: () => 2.15, n: 96 }
};
// the round of a wall: d from the lip in, D deep. It meets the lip at 80 degrees and the floor without a crease
export const bowl = (d, D) => { if (d <= 0) return 0; const r = D / KC, u = r * KS - d; return u <= 0 ? -D : -D + r - sqrt(r * r - u * u); };
export const wide = D => D / KC * KS;
// a quarter pipe standing on the ground: u from its foot in, h high
export const quarter = (u, h) => { if (u <= 0) return 0; const r = h / KC, w = r * KS; return u >= w ? h : r - sqrt(r * r - u * u); };
// ---- the rest: each with a box, and how high it is there. dig: it goes down
export const TOWER = { x: -27, z: -5, w: 2.6, h: 3.0, back: -30.8 }, HALF = { x: -32, z: 17.6, flat: 3.4, w: 7.4, h: 1.9, top: 1.5 }, EAST = { x: 38.2, z: 15.5, w: 8, h: 1.7 }, WEST = { x: -39.6, z: -19, w: 6.6, h: 1.55 },
  TABLE = { x: 29, z: 6.2, l: 2.74, w: 1.525, h: .76, ramp: 1.95 }, FOUNT = { x: -14.5, z: 8.6, r: 2.5, h: .42 }, TERR = { x0: -34, x1: 8, z0: -30, z1: -25.5, h: .9, ramp: 5.4 }, STEPS = { x0: -17.4, x1: -8.6, z0: -25.5, z1: -23.1, n: 6 },
  DIP = { x0: 14.6, x1: 21.4, z0: -2.5, z1: -4.7, n: 5 }, DITCH = { x0: -24, x1: 31, z: 27, top: 2.6, flat: .8, h: 1.15 }, BRIDGE = { x: 3, w: 2.2 }, BOIL = { x0: 35.6, x1: 44.2, z0: -24, z1: -12, door: [-19.4, -16.6] }, GATE = [2, 8], DOOR2 = { x: -20.5, z: 17, w: 1.6, l: 2.1, h: .55 };
// where the lamp poles stand
export const POLES = [[3.6, -17.8], [3.4, 2.4], [24.2, 10.4]];
export const LEDGES = [ // [x0, z0, x1, z1, wide, high, kind]
  [16, -26.5, 40, -26.5, .5, .45, 'wood'], [-37.6, -11, -37.6, -3, .55, .44, 'stone'], [-37.6, 1, -37.6, 8, .55, .44, 'stone'], [-8, 12.6, -1.6, 12.6, .6, .40, 'stone'], [23.4, 13.2, 23.4, 20.4, .6, .42, 'stone'], [-3, -19.4, 4.4, -19.4, .62, .34, 'stone'], [36.4, -8.6, 36.4, -1.6, .5, .44, 'wood']];
export const RAILS = [ // round bars: points, and the posts stand under them
  { p: [[-6.6, .36, 5.2], [1.4, .36, 5.2]] }, { p: [[-13, 1.58, -26.6], [-13, 1.58, -25.5], [-13, .66, -23.1], [-13, .66, -22.1]], k: 'hand' }, { p: [[18, .72, -1.4], [18, .72, -2.5], [18, -.24, -4.7], [18, -.24, -5.6]], k: 'hand' }, { p: [[-26, .40, 24.0], [-19, .40, 24.0]] }];
const F = [], put = (x0, z0, x1, z1, f, kind) => { F.push({ x0, z0, x1, z1, f, kind }); };
for (const k in POOLS) { const p = POOLS[k]; put(...p.b, (x, z) => { const d = p.in(x, z); return d > 0 ? bowl(d, p.deep(x, z)) : undefined; }, 'tile'); }
// broad steps count as a slope with teeth: a little wave on it is the rattle
const flight = (t, h, n) => { const q = cl(t) * n, i = floor(q), f = q - i; return h * (i + sm((f - .25) / .5)) / n; };
export const flightAt = flight;
put(DIP.x0, DIP.z1, DIP.x1, DIP.z0, (x, z) => -.95 * flight((DIP.z0 - z) / (DIP.z0 - DIP.z1), 1, DIP.n), 'step');
put(TERR.x0, TERR.z0, TERR.x1, TERR.z1, () => TERR.h, 'stone'); put(STEPS.x0, STEPS.z0, STEPS.x1, STEPS.z1, (x, z) => TERR.h * flight((STEPS.z1 - z) / (STEPS.z1 - STEPS.z0), 1, STEPS.n), 'step');
put(TERR.x1, TERR.z0 + .6, TERR.x1 + TERR.ramp, TERR.z1, x => TERR.h * (1 - sm((x - TERR.x1) / TERR.ramp)), 'stone'); put(TERR.x0 - TERR.ramp, TERR.z0 + .6, TERR.x0, TERR.z1, x => TERR.h * sm((x - TERR.x0 + TERR.ramp) / TERR.ramp), 'stone');
put(TOWER.back, TOWER.z - TOWER.w / 2, TOWER.x, TOWER.z + TOWER.w / 2, x => min(TOWER.h, (TOWER.x - x) * tan(TILT)), 'wood'); put(TOWER.back - 4.4, TOWER.z - .8, TOWER.back, TOWER.z + .8, x => TOWER.h * (1 - (TOWER.back - x) / 4.4), 'wood');
{ const H = HALF, w = wide(H.h), e = H.flat / 2 + w + H.top; put(H.x - e, H.z - H.w / 2, H.x + e, H.z + H.w / 2, x => quarter(abs(x - H.x) - H.flat / 2, H.h) + .02, 'ply'); put(H.x - e - 2.9, H.z - 1, H.x - e, H.z + 1, x => H.h * (1 - (H.x - e - x) / 2.9), 'ply'); }
put(EAST.x, EAST.z - EAST.w / 2, EAST.x + wide(EAST.h) + 1.3, EAST.z + EAST.w / 2, x => quarter(x - EAST.x, EAST.h), 'ply'); put(WEST.x - wide(WEST.h) - 1.2, WEST.z - WEST.w / 2, WEST.x, WEST.z + WEST.w / 2, x => quarter(WEST.x - x, WEST.h), 'ply');
{ const T = TABLE, a = T.l / 2; put(T.x - a - T.ramp, T.z - T.w / 2, T.x + a + T.ramp, T.z + T.w / 2, x => { const u = abs(x - T.x) - a; return u <= 0 ? T.h : T.h * (1 - u / T.ramp); }, 'board'); } { const D = DOOR2; put(D.x - D.l / 2, D.z - D.w / 2, D.x + D.l / 2, D.z + D.w / 2, x => D.h * (x - D.x + D.l / 2) / D.l, 'board'); }
put(FOUNT.x - FOUNT.r, FOUNT.z - FOUNT.r, FOUNT.x + FOUNT.r, FOUNT.z + FOUNT.r, (x, z) => { const d = hypot(x - FOUNT.x, z - FOUNT.z); return d > FOUNT.r ? undefined : d > FOUNT.r - .5 ? FOUNT.h : .04; }, 'stone');
for (const [a, b, c, d, w, h, k] of LEDGES) { const v = a === c; put(v ? a - w / 2 : a, v ? b : b - w / 2, v ? c + w / 2 : c, v ? d : d + w / 2, () => h, k); }
{ const D = DITCH; put(D.x0, D.z - D.top, D.x1, D.z + D.top, (x, z) => { const e = min(1, (min(x - D.x0, D.x1 - x)) / 3.4), k = 1 - sm((abs(z - D.z) - D.flat) / (D.top - D.flat)); return -D.h * sm(e) * k; }, 'concrete'); }
// what stands where, on a grid, so that asking about one place looks at one or two things
const C = 2, GX = -46, GZ = -32, NX = 52, NZ = 34, GRID = Array.from({ length: NX * NZ }, () => null); for (const f of F) for (let i = floor((f.x0 - GX) / C); i <= floor((f.x1 - GX) / C); i++) for (let j = floor((f.z0 - GZ) / C); j <= floor((f.z1 - GZ) / C); j++) if (i >= 0 && j >= 0 && i < NX && j < NZ) (GRID[j * NX + i] ||= []).push(f);
// ---- the street outside: down along the east wall, round the corner, and home along the south
export const ROAD = { x: 51, z: 42, r: 6, z0: -34, x1: -50, half: 3.6, walk: 5.7, end: 174.4 };
const drop = s => { const k = max(0, s - 20); return -.062 * (k * k / (k + 6)); };
const Q = { s: 0, d: 0, y: 0, tx: 0, tz: 1 };
export function road(x, z, o = Q) { // s along it, d across (+ is the outer side), y how high
  const R = ROAD, zc = R.z - R.r, xc = R.x - R.r, L1 = zc - R.z0, arc = PI / 2 * R.r; if (z < zc && x > xc - 2) { o.s = z - R.z0; o.d = x - R.x; o.tx = 0; o.tz = 1; } else if (x > xc) { const a = atan2(z - zc, x - xc); o.s = L1 + a * R.r; o.d = hypot(x - xc, z - zc) - R.r; o.tx = -sin(a); o.tz = cos(a); } else { o.s = L1 + arc + xc - x; o.d = z - R.z; o.tx = -1; o.tz = 0; } o.y = drop(o.s); return o; }
export const along = (s, d = 0) => { const R = ROAD, zc = R.z - R.r, xc = R.x - R.r, L1 = zc - R.z0, arc = PI / 2 * R.r, y = drop(s); if (s < L1) return [R.x + d, y, R.z0 + s, 0]; if (s < L1 + arc) { const a = (s - L1) / R.r; return [xc + cos(a) * (R.r + d), y, zc + sin(a) * (R.r + d), -a]; } return [xc - (s - L1 - arc), y, R.z + d, -PI / 2]; };
let KIND = 'tile';
export function high(x, z) {
  if (x > 44 || z > 31.2) { KIND = 'street'; const q = road(x, z), e = abs(q.d), kerb = q.y + .12 * cl((e - ROAD.half) / .06), g = x > 44 && z > GATE[0] - 1 && z < GATE[1] + 1 && x < 47.6 ? 1 : 0; if (g) { const t = sm((x - 40.6) / 6.6); return t * q.y; } if (e > ROAD.walk && z > 31.2) { if (q.d < 0) { const t = sm((z - 31.2) / 5.1); return x > 44 ? kerb : -.02 * (1 - t) + kerb * t; } } return kerb; }
  if (x > 40.6 && z > GATE[0] - 1 && z < GATE[1] + 1) { KIND = 'stone'; return sm((x - 40.6) / 6.6) * road(47.4, z).y; }
  const L = GRID[floor((z - GZ) / C) * NX + floor((x - GX) / C)]; KIND = 'tile'; if (!L) return 0; let h = 0, got = false; for (const f of L) { if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue; const v = f.f(x, z); if (v === undefined) continue; if (!got || v > h && !(f.kind === 'tile') || v < 0 && f.kind === 'step') { h = v; KIND = v === 0 && f.kind === 'concrete' ? 'tile' : f.kind; got = true; } } return h;
}
// how high the lip of the ramp is that stands there (0 for the pools)
export const lipAt = (x, z) => abs(z - HALF.z) < HALF.w / 2 && abs(x - HALF.x) < 6 ? HALF.h : x > EAST.x - .1 && abs(z - EAST.z) < EAST.w / 2 ? EAST.h : x < WEST.x + .1 && abs(z - WEST.z) < WEST.w / 2 ? WEST.h : 0;
export const kind = (x, z) => { high(x, z); return KIND; };
export const FOOT = { tile: 'stone', step: 'stone', stone: 'stone', concrete: 'stone', street: 'stone', wood: 'wood', ply: 'wood', board: 'wood' };
// ---- outlines and edges
export function outline(p, n = p.n) { const [cx, cz] = p.c, o = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = cos(a), s = sin(a); let lo = 0, hi = 40; for (let k = 0; k < 34; k++) { const m = (lo + hi) / 2; if (p.in(cx + c * m, cz + s * m) > 0) lo = m; else hi = m; } o.push([cx + c * lo, cz + s * lo]); } return even(o, n); }
// the same line with its points at even distances
function even(o, n) { const L = [0]; for (let i = 1; i <= o.length; i++) L.push(L[i - 1] + hypot(o[i % o.length][0] - o[i - 1][0], o[i % o.length][1] - o[i - 1][1])); const T = L.at(-1), r = []; let j = 1; for (let i = 0; i < n; i++) { const s = i / n * T; while (L[j] < s) j++; const t = (s - L[j - 1]) / (L[j] - L[j - 1]), a = o[j - 1], b = o[j % o.length]; r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return r; }
// which way is in, at a place on the rim
export const inward = (p, x, z) => { const e = .05, a = p.in(x + e, z) - p.in(x - e, z), b = p.in(x, z + e) - p.in(x, z - e), l = hypot(a, b) || 1; return [a / l, b / l]; };
export const RIMS = Object.fromEntries(Object.entries(POOLS).map(([k, p]) => [k, outline(p)]));
// what a board can slide along: { id, pts, closed, kind, low: which side is the lower one (x, z), for a coping }
export const EDGES = []; { const E = (id, pts, o = {}) => EDGES.push({ id, pts, kind: 'stone', ...o });
  // (the deep pool's rim stops where the tower wall goes on up, the shallow one's where its steps go down)
  const gap = { deep: ([x, z]) => x < TOWER.x + .3 && abs(z - TOWER.z) < TOWER.w / 2 + .15, shallow: ([x, z]) => z > DIP.z0 - .3 && x > DIP.x0 - .1 && x < DIP.x1 + .1, kidney: () => false };
  for (const k in POOLS) { const R = RIMS[k], i0 = R.findIndex((p, i) => gap[k](R[(i + R.length - 1) % R.length]) && !gap[k](p)); const pt = i => { const p = R[i % R.length]; return [p[0], .03, p[1]]; }; if (i0 < 0) E(k, R.map((_, i) => pt(i)), { closed: true, kind: 'coping', pool: k }); else { const L = []; for (let i = i0; i < i0 + R.length && !gap[k](R[i % R.length]); i++) L.push(pt(i)); E(k, L, { kind: 'coping', pool: k }); } }
  const H = HALF, w = H.flat / 2 + wide(H.h); for (const s of [-1, 1]) E('half' + s, [[H.x + s * w, H.h + .05, H.z - H.w / 2], [H.x + s * w, H.h + .05, H.z + H.w / 2]], { kind: 'steel', low: [-s, 0] });
  E('east', [[EAST.x + wide(EAST.h), EAST.h + .03, EAST.z - EAST.w / 2], [EAST.x + wide(EAST.h), EAST.h + .03, EAST.z + EAST.w / 2]], { kind: 'steel', low: [-1, 0] }); E('west', [[WEST.x - wide(WEST.h), WEST.h + .03, WEST.z - WEST.w / 2], [WEST.x - wide(WEST.h), WEST.h + .03, WEST.z + WEST.w / 2]], { kind: 'steel', low: [1, 0] });
  E('tower', [[TOWER.x - TOWER.h / tan(TILT), TOWER.h + .03, TOWER.z - TOWER.w / 2], [TOWER.x - TOWER.h / tan(TILT), TOWER.h + .03, TOWER.z + TOWER.w / 2]], { kind: 'steel', low: [1, 0] });
  for (const [a, b, c, d, wd, h, k] of LEDGES) for (const s of [-1, 1]) { const v = a === c, o = s * (wd / 2 - .05); E('ledge', [[a + (v ? o : 0), h + .01, b + (v ? 0 : o)], [c + (v ? o : 0), h + .01, d + (v ? 0 : o)]], { kind: k, low: v ? [s, 0] : [0, s] }); }
  for (const r of RAILS) E(r.k || 'rail', r.p, { kind: 'steel' }); const T = TERR; for (const [a, b] of [[T.x0, STEPS.x0], [STEPS.x1, T.x1]]) E('terrace', [[a, T.h + .01, T.z1 - .03], [b, T.h + .01, T.z1 - .03]], { low: [0, 1] });
  E('fountain', Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 2 * PI; return [FOUNT.x + cos(a) * (FOUNT.r - .06), FOUNT.h + .01, FOUNT.z + sin(a) * (FOUNT.r - .06)]; }), { closed: true, low: null }); for (const s of [-1, 1]) E('table', [[TABLE.x - TABLE.l / 2, TABLE.h + .01, TABLE.z + s * (TABLE.w / 2 - .03)], [TABLE.x + TABLE.l / 2, TABLE.h + .01, TABLE.z + s * (TABLE.w / 2 - .03)]], { kind: 'wood', low: [0, s] });
  for (const s of [-1, 1]) E('bridge', [[BRIDGE.x + s * BRIDGE.w / 2, .5, DITCH.z - 3.2], [BRIDGE.x + s * BRIDGE.w / 2, .5, DITCH.z + 3.2]], { kind: 'steel' }); { const L = []; for (let s = 96; s <= 128; s += 8) { const [x, y, z] = along(s, -ROAD.walk + .5); L.push([x, y + .62, z]); } E('street', L, { kind: 'steel' }); }
}
// ---- what is solid
export const ARCH = { x: -44, z0: -26, n: 9, pitch: 4.5, open: 3.3, top: 5.0, h: 6.4, deep: 1.0 };
export const TREES = [{ x: 29.4, z: -11.4, y: -.95, s: .62, ry: 1, seed: 1 }, { x: -39.2, z: 11.6, s: .8, ry: 0 }, { x: 40.6, z: 26, s: .9, ry: 2.2, seed: 1 }, { x: 26.6, z: 23.4, s: .72, ry: 4 }];
export function solid(S) {
  const top = 9; S.box(ARCH.x, ARCH.z0 + ARCH.n * ARCH.pitch / 2, .3, ARCH.n * ARCH.pitch, { y0: -1, y1: 3.4, cam: false }); for (let i = 0; i <= ARCH.n; i++) S.box(ARCH.x, ARCH.z0 + i * ARCH.pitch - (ARCH.pitch) / 2 + ARCH.pitch / 2, ARCH.deep, ARCH.pitch - ARCH.open, { y0: -1, y1: ARCH.h }); S.box(-44, -28.6, 1, 5, { y1: top }); S.box(-44, 23, 1, 17, { y0: -1, y1: 4 }); S.box(-13, -33, 42.6, 6, { y0: -1, y1: top }); S.box(28, -29.1, 27, 2.6, { y0: -1, y1: 2.5 }); S.box(15, -33, 14, 6, { y0: -1, y1: 7 }); S.box(-38.6, -31.6, 10, 3.2, { y0: -1, y1: 5 });
  S.box(0, 31.2, 89, .5, { y0: -12, y1: 1.35 }); const B = BOIL, [d0, d1] = B.door; S.box(44.3, 20, .6, 23, { y0: -9, y1: 2.6 }); S.box(44.3, -5, .6, 13.6, { y0: -9, y1: 2.6 }); S.box(44.3, -27.3, .6, 6.6, { y0: -2, y1: 2.6 });
  // the boiler house: four walls with a way right through, and what stands along it
  for (const x of [B.x0, B.x1]) { S.box(x, (B.z0 + d0) / 2, .4, d0 - B.z0, { y0: -1, y1: 5.4 }); S.box(x, (d1 + B.z1) / 2, .4, B.z1 - d1, { y0: -1, y1: 5.4 }); S.box(x, (d0 + d1) / 2, .4, d1 - d0, { y0: 2.7, y1: 5.4 }); } for (const z of [B.z0, B.z1]) S.box((B.x0 + B.x1) / 2, z, B.x1 - B.x0, .4, { y0: -1, y1: 5.4 }); S.box((B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2, B.x1 - B.x0, B.z1 - B.z0, { y0: 5.2, y1: 5.6 }); S.box(40, -22.3, 5, 2.6, { y0: -1, y1: 3 }); S.box(40, -13.6, 4, 2.2, { y0: -1, y1: 1.4 });
  for (const t of TREES) S.post(t.x, t.z, .30, { y0: -2, y1: 4 }); for (const [x, z] of POLES) S.post(x, z, .10, { y0: -1, y1: 5 }); S.deck(BRIDGE.x, DITCH.z, BRIDGE.w, 6.4, .03, { kind: 'wood' });
  // outside: the fronts on the far side, the bank under the south wall, the two ends
  S.box(57.4, 4, .8, 90, { y0: -9, y1: 9 }); S.box(3, 48.2, 110, .8, { y0: -20, y1: 6 }); S.box(-3, 34.4, 95, 4, { y0: -12, y1: -.4, cam: false }); S.box(-51.4, 42, .8, 13, { y0: -20, y1: 0 }); S.box(51, -35, 13, .8, { y0: -2, y1: 6 });
  for (let s = 14; s < 172; s += 22) { const [x, y, z] = along(s, 4.2); S.post(x, z, .12, { y0: y - 1, y1: y + 6 }); }
}
