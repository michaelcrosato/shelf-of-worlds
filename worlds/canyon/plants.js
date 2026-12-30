// What grows, lies and rolls about here: tall branching cactus, sage, straw grass, agave, dead trees, stones and tumbleweed.
import { THREE } from '../../engine/world.js';
import { Geo, random } from '../../engine/gfx/geo.js';
import { Scatter, tints } from '../../engine/gfx/foliage.js';
import { boulder, bedColour } from './rock.js';
import { soil } from './soil.js';
import * as P from './plan.js';
const { sin, cos, PI, max, min, abs, hypot, atan2, floor } = Math, { land, onRoad, rock, whichRock, lake, river, MAP, STOP, RAIL, noise, sm, mix } = P;
// a ribbed column along a bent line
function column(g, pts, r, ribs, o = {}) {
  const V = pts.map(p => new THREE.Vector3(...p)), n = ribs * 2, st = g.p.length / 3, m = V.length;
    for (let j = 0; j < m; j++) { const a = V[max(0, j - 1)], b = V[min(m - 1, j + 1)], T = b.clone().sub(a).normalize(), S = new THREE.Vector3(0, 0, 1).cross(T); if (S.lengthSq() < .01) S.set(1, 0, 0); S.normalize(); const U = T.clone().cross(S), t = j / (m - 1), R = r(t);
    for (let i = 0; i <= n; i++) { const k = i % 2 ? 1 : .80, q = i / n * 2 * PI, x = cos(q) * R * k, z = sin(q) * R * k, N = S.clone().multiplyScalar(cos(q)).add(U.clone().multiplyScalar(sin(q))).addScaledVector(T, t > .9 ? 1.2 : 0); const c = i % 2 ? [.43, .50, .27] : [.15, .25, .13], f = .75 + .35 * t;
    g.v(V[j].x + S.x * x + U.x * z, V[j].y + S.y * x + U.y * z, V[j].z + S.z * x + U.z * z, N.x, N.y, N.z, i * .2, t * 4, (o.dry && t < .12 ? [.42, .30, .19] : c).map(v => v * f), i % 2 ? 1 : .55); } }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = st + j * (n + 1) + i; g.i.push(a, a + n + 2, a + 1, a, a + n + 1, a + n + 2); }
}
const dome = t => t > .93 ? Math.sqrt(max(0, 1 - ((t - .93) / .07) ** 2)) * .98 + .02 : 1;
export function cactus(seed, far) { const R = random(seed * 41 + 3), g = new Geo(seed), H = R(4.2, 6.6), r = R(.24, .33), ribs = far ? 4 : 8, n = far ? 4 : 12; g.set({ l: 'plastic', c: [1, 1, 1], r: .35 });
  const line = far ? [0, .5, .93, 1] : Array.from({ length: n + 1 }, (_, i) => i < n - 2 ? i / (n - 2) * .93 : [.93, .975, 1][i - n + 2]).filter((v, i, L) => !i || v > L[i - 1]);
  column(g, line.map(t => [.12 * sin(t * 2 + seed), t * H - .2, .08 * sin(t * 3)]), t => r * (.80 + .35 * sin(PI * min(1, t * .9 + .1))) * dome(t), ribs, { dry: 1 }); const arms = 1 + floor(R(1, 4));
  for (let k = 0; k < arms; k++) { const a = k / arms * 2 * PI + R(-.5, .5), y = H * R(.30, .58), out = R(.55, .95), up = H * R(.22, .5), q = r * R(.62, .8); const C = [];
  for (const t of far ? [0, .4, .97, 1] : [0, .12, .24, .36, .5, .7, .9, .95, .98, 1]) { const b = min(1, t / .36), x = out * sin(b * PI / 2), yy = y - .12 + out * .75 * (1 - cos(b * PI / 2)) + max(0, t - .36) / .64 * up; C.push([cos(a) * x, yy, sin(a) * x]); } column(g, C, t => q * (.85 + .2 * t) * dome(t), far ? 3 : 7);
  } if (!far) { g.set({ l: 'plastic', c: [1.3, .95, .9], r: .2 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; g.push(cos(a) * r * .55 + .12 * sin(2 + seed), H - .24, sin(a) * r * .55).sphere(.06, 5, 4).pop(); } } return g; }
// a clump of thin leaves from one root. n leaves, h high, spread, colours at foot and tip
function clump(seed, n, h, spread, w, c0, c1, o = {}) { const R = random(seed * 17 + 5), g = new Geo(seed); g.set({ l: 'plastic', c: [1, 1, 1], r: .4 });
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + R(-.3, .3), e = Math.sqrt((i + .5) / n) * spread, L = h * R(.65, 1.1) * (1 - e * (o.fall ?? .25)), bx = cos(a), bz = sin(a), r0 = e * (o.base ?? .15) * h, x0 = bx * r0, z0 = bz * r0, lean = e * (o.lean ?? .9), k = (o.k ?? 1) * R(.75, 1.2), st = g.p.length / 3, sx = -bz, sz = bx;
  const pt = t => [x0 + bx * lean * L * t ** 1.4, L * t * (1 - .22 * lean * t) + (o.y || 0) * R(.6, 1), z0 + bz * lean * L * t ** 1.4]; const mid = o.mid ?? .5;
  [[0, .6], [mid, 1], [1, 0]].forEach(([t, ww]) => { const p = pt(t), c = [0, 1, 2].map(q => mix(c0[q], c1[q], t) * k); for (const s of ww ? [-1, 1] : [0]) g.v(p[0] + sx * s * w * ww, p[1], p[2] + sz * s * w * ww, bx * .45 + s * sx * .2, .85, bz * .45 + s * sz * .2, .3, t, c, mix(.45, 1, t)); });
  g.i.push(st, st + 1, st + 3, st, st + 3, st + 2, st + 2, st + 3, st + 4); } return g; }
export const sage = s => clump(s, 58, .85, 1, .045, [.20, .17, .12], [.52, .56, .40], { base: .35, lean: .95, y: .05, mid: .62, fall: .35 });
export const straw = s => clump(s, 26, .62, .8, .014, [.62, .40, .20], [1.15, .82, .42], { base: .16, lean: .7, fall: .1 });
export const agave = s => clump(s, 24, .85, 1, .065, [.20, .28, .16], [.42, .50, .30], { base: .10, lean: 1.1, fall: .1, mid: .35 });
export function dead(seed) { const R = random(seed * 23 + 9), g = new Geo(seed); g.set({ l: 'timber', c: [.80, .66, .54], u: .8 });
  const go = (p, d, L, r, k) => { const q = [p.slice()], v = d.slice(); let x = p.slice();
  for (let i = 0; i < 4; i++) { v[0] += R(-.35, .35); v[1] += R(-.2, .25); v[2] += R(-.35, .35); const l = hypot(...v); for (let e = 0; e < 3; e++) { v[e] /= l; x[e] += v[e] * L / 4; } q.push(x.slice()); } g.tube(q, t => r * (1 - .62 * t), k > 1 ? 7 : 4, { keep: 1 });
  if (k > 0) for (let i = 0; i < 3; i++) go(q[2 + i % 3], [v[0] + R(-1, 1), v[1] * .6 + R(0, .7), v[2] + R(-1, 1)], L * R(.5, .75), r * .45, k - 1); }; go([0, -.2, 0], [.15, 1, .1], 2.5, .20, 2); return g; }
export function weed() { const R = random(11), g = new Geo(3);
  for (let i = 0; i < 22; i++) { const a = R(0, 6.28), b = R(-1.2, 1.2), n = 7, w = R(.7, 1), t0 = R(0, 6), L = R(1.4, 3.4), p = [];
  for (let k = 0; k <= n; k++) { const t = t0 + k / n * L, x = cos(t), y = sin(t) * cos(b), z = sin(t) * sin(b); const r = .46 * w * (1 + .10 * sin(t * 5 + i)); p.push([(x * cos(a) + z * sin(a)) * r, y * r, (-x * sin(a) + z * cos(a)) * r]); } g.set({ l: 'timber', c: [1.0, .74, .44].map(v => v * R(.7, 1.15)), u: 2 });
  g.tube(p, .010, 3, { keep: 1 }); } return g; }

// what grows where: how much of it (sage, straw), and what it does to their colour; and what the loose stones are made of
const GROWS = { sand: [1, 1, [1, 1, 1], [1, 1, 1]], basalt: [.35, .8, [.8, .78, .8], [1.05, .95, .8]], gypsum: [.5, .7, [1.15, 1.1, .95], [1.05, 1.05, .95]], dune: [.4, .75, [1.05, 1, .75], [1.12, 1, .75]], clay: [.7, .9, [.9, .85, .7], [1, .9, .8]], wash: [2.2, 1.6, [.72, 1.12, .60], [.62, .92, .48]] }, STONE = { basalt: [.20, .175, .175], gypsum: [1.25, 1.17, 1.05], dune: [.85, .55, .32], clay: [.46, .17, .11], wash: [.62, .53, .44] };
const stoneAt = (x, z, c) => { const o = soil(x, z), q = STONE[o.name]; return q ? c.map((v, e) => v + (q[e] * (.75 + .5 * o.n) - v) * .85) : c; }, drift = (x, z, k, seed) => { const o = GROWS[soil(x, z).name] || GROWS.sand; return noise(x * .07 + seed, z * .07) * .75 + noise(x * .31, z * .31 + seed) * .25 > .62 - .17 * o[k]; }, hue = (x, z, k, c) => { const q = GROWS[soil(x, z).name][k + 2]; return c.map((v, e) => v * q[e]); };
export function* plants(W) {
  const R0 = W.R, S = W.space, R = random(31), low = R0.quality.grass < .3, k = low ? .55 : R0.quality.grass < .6 ? .8 : 1.1, tint = W.mat({ tint: 1, sway: [.05, .010, .1, .9], side: THREE.DoubleSide, bump: .3 }), solid = W.mat({ tint: 1, bump: 1.4 }), green = W.mat({ tint: 1, bump: .2 }); W.scatters = [];
    const add = (m, L, list, o) => { if (list.length) W.scatters.push(new Scatter(R0, m, L, list, { cast: true, cell: 84, ...o })); };
  const clear = (x, z, m = 1.5) => { const q = onRoad(x, z); if (q && abs(q.d) < q.w + m) return false; if (max(abs(x - STOP.x) - 46, abs(z - STOP.z) - 18) < 2 && z < 197) return false; if (abs(z - RAIL.z(x)) < 5) return false; const v = river(x, z); if (v && v.d < 1.2) return false; return rock(x, z) > 2.2; };
  const spots = (n, test, seed) => { const r = random(seed), o = []; for (let i = 0; i < n * 9 && o.length < n; i++) { const x = r(MAP.org[0] + 20, MAP.org[0] + MAP.size[0] - 20), z = r(MAP.org[1] + 20, MAP.org[1] + MAP.size[1] - 30); if (test(x, z, r)) o.push([x, z, r(0, 6.28), r(0, 1)]); } return o; };
  // things near the road matter most: half of everything is placed along it
  const beside = (n, seed, test, lo, hi) => { const r = random(seed), o = []; for (let i = 0; i < n * 5 && o.length < n; i++) { const s = r(0, P.LEN), d = r(lo, hi) * (r(0, 1) < .5 ? -1 : 1), [x, z] = P.side(s, d); if (abs(x) < 415 && z < 296 && z > -315 && test(x, z, r)) o.push([x, z, r(0, 6.28), r(0, 1)]); } return o; };
  { const ok = (x, z) => clear(x, z, 3.2) && lake(x, z) > 10 && noise(x * .022, z * .022) > .40, L = [...beside(52, 5, ok, 8, 40), ...spots(64, ok, 9)];
    for (let s = 0; s < 3; s++) { const q = L.filter((_, i) => i % 3 === s).map(([x, z, ry, t]) => ({ x, z, y: land(x, z), ry, s: .62 + .62 * t, c: [.86 + .3 * t, .95 + .1 * t, .9] })); for (const p of q) S.post(p.x, p.z, .34 * p.s, { y1: p.y + 5 });
    add(green, [[cactus(s + 1).geometry(), 95], [cactus(s + 1, 1).geometry(), 520]], q, { cell: 120 }); } } yield;
  { const near = (x, z) => clear(x, z, 1.4) && lake(x, z) > 2; const sg = [...beside(1300 * k, 15, (x, z) => near(x, z) && drift(x, z, 0, 4), 6, 42), ...spots(900 * k, (x, z) => near(x, z) && drift(x, z, 0, 4), 19)];
    for (let s = 0; s < 2; s++) add(tint, [[sage(s + 1).geometry(), 175]], sg.filter((_, i) => i % 2 === s).map(([x, z, ry, t]) => ({ x, z, y: land(x, z) - .04, ry, s: [.8 + .8 * t, .7 + .7 * t, .8 + .8 * t], c: hue(x, z, 0, [.9 + .35 * t, .95, .95 - .3 * t]) })), { add: {} });
    const st = [...beside(2600 * k, 25, (x, z) => near(x, z) && drift(x, z, 1, 7), 5.4, 26), ...beside((low ? 700 : 1300) * k, 26, near, 5.2, 8.5), ...spots(600 * k, near, 29)];
      add(tint, [[straw(1).geometry(), 95]], st.map(([x, z, ry, t]) => ({ x, z, y: land(x, z) - .03, ry, s: .7 + .9 * t, c: hue(x, z, 1, [1, .9 + .2 * t, .9]) })), { cast: false }); add(tint, [[agave(2).geometry(), 130]], beside(120 * k, 35, near, 7, 30).map(([x, z, ry, t]) => ({ x, z, y: land(x, z) - .05, ry, s: .7 + .7 * t, c: [.95, 1, .9] })));
      } yield;
  // stones: big blocks at the feet of the cliffs, middling ones about, and pebbles at the road's edge
  { const big = [], r = random(45); for (let i = 0; i < 2600 && big.length < 210; i++) { const x = r(-400, 400), z = r(-310, 285), d = rock(x, z); if (d < 1.2 || d > 24 || !clear(x, z, 3.5)) continue; if (r(0, 1) < d / 26) continue; const w = whichRock(x, z), t = r(0, 1) ** 2.4;
    big.push([x, z, r(0, 6.3), .55 + 2.9 * t, stoneAt(x, z, w ? bedColour(w.top * r(.2, .95)) : [.8, .36, .2])]); } const mid = beside(260 * k, 47, (x, z) => clear(x, z, .9) && lake(x, z) > 3, 5.4, 34).map(([x, z, ry, t]) => [x, z, ry, .10 + .50 * t ** 4, stoneAt(x, z, bedColour(8 + 40 * t))]);
    // and in families along the road: one big, a few middling, small ones round them
    { const q = random(77); for (let i = 0; i < 34; i++) { const s = (i + q(-.3, .3)) / 34 * P.LEN, d = q(7.5, 12) * (q() < .5 ? -1 : 1), [x, z] = P.side(s, d); if (!clear(x, z, 2.6) || lake(x, z) < 4 || P.spur(x, z) > 0) continue; const n = 2 + floor(q(0, low ? 3 : 5)), S0 = q(.45, 1.15); for (let j = 0; j <= n; j++) { const a = q(0, 6.3), e = j ? S0 * q(.9, 2.2) : 0, X = x + cos(a) * e, Z = z + sin(a) * e; if (clear(X, Z, 1.6)) mid.push([X, Z, q(0, 6.3), j ? S0 * q(.16, .5) : S0, stoneAt(X, Z, bedColour(10 + 30 * q()))]); } } }
    for (const [x, z, , s] of [...big, ...mid]) if (s > .42) S.post(x, z, s * .78, { y1: land(x, z) + s * .7 });
    const all = [...big, ...mid].map(([x, z, ry, s, c], i) => ({ x, z, y: land(x, z) + s * .16, ry, rx: .25 * sin(i * 3.1), rz: .2 * sin(i * 1.7), s: [s, s * (.7 + .4 * ((i * .37) % 1)), s * (.8 + .4 * ((i * .73) % 1))], c: c.map(v => min(1.9, v * 1.05)) }));
    for (let e = 0; e < 3; e++) { const q = all.filter((_, i) => i % 3 === e); add(solid, [[boulder(e + 1).geometry(), 70], [boulder(e + 1, { nu: 8, nv: 5 }).geometry(), 330]], q, { cell: 110 }); } } yield;
  { const q = beside(16, 55, (x, z) => clear(x, z, 4) && lake(x, z) > 8, 9, 40); add(solid, [[dead(3).geometry(), 240]], q.map(([x, z, ry, t]) => ({ x, z, y: land(x, z), ry, s: .8 + .6 * t, c: [1, .95, .9] })), { cell: 200 }); for (const [x, z] of q) S.post(x, z, .25, { y1: land(x, z) + 2 }); }
  // balanced rocks by the road
  { const g = new Geo(7); for (const [s, d, h] of [[330, 13, 2.4], [868, -15, 3.0], [1015, 13, 2.2], [1655, -14, 2.0], [2040, 12, 2.3]]) { const [x, z] = P.side(s, d), y = land(x, z), b = boulder(floor(s) % 9 + 2, { sq: .55 }), n = boulder(floor(s) % 7 + 4, { sq: 1, n: 11 });
    g.push(x, y + h * .35, z, s, .06, .04, [.55 * h * .55, h * .62, .55 * h * .5]).add(n, bedColour(9)).pop(); g.push(x + .1, y + h * 1.12, z, s * 2, .05, -.06, [h * .82, h * .46, h * .70]).add(b, bedColour(23)).pop(); S.post(x, z, h * .5, { y1: y + h * 1.6 }); } W.add(g, { cells: [160, 160], bump: 1.4 }); }
  // tumbleweed
  { const n = 12, m = R0.add(new THREE.InstancedMesh(weed().geometry(), W.mat({ bump: .4 }), n), { actor: true, cast: true }); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    W.weeds = { m, L: Array.from({ length: n }, (_, i) => { const [x, z] = P.side(i * P.LEN / n + 20, R(-14, 14)); return { x, z, y: 0, vx: 0, vz: 0, vy: 0, a: 0, s: R(.6, 1.05), q: new THREE.Quaternion(), t: R(0, 9) }; }) }; }
}
void tints; void atan2;
// weeds roll with the wind and jump out of the way of cars
const AX = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), V = new THREE.Vector3(), SC = new THREE.Vector3();
export function rollWeeds(W, dt) { const w = W.weeds, me = W.me;
  w.L.forEach((b, i) => { b.t += dt; const g = max(0, sin(b.t * .55 + i) + .55), tx = 2.6 * g, tz = 1.1 * g + .8 * sin(b.t * .3 + i * 2); b.vx += (tx - b.vx) * dt * .8; b.vz += (tz - b.vz) * dt * .8; for (const c of W.cars) { const dx = b.x - c.x, dz = b.z - c.z, d = hypot(dx, dz); if (d < 1.9 && c.speed > 2) { b.vx = c.vx * 1.1 + dx * 2; b.vz = c.vz * 1.1 + dz * 2; b.vy = 3 + c.speed * .16; if (c === W.car) { W.sound.play('land', { k: .4, x: b.x, z: b.z }); W.fx.burst(b.x, b.y, b.z, 5, { c: [.9, .7, .45], speed: 2 }); } } } b.x += b.vx * dt; b.z += b.vz * dt; const y = land(b.x, b.z) + .44 * b.s, d = rock(b.x, b.z); b.vy -= 7 * dt; b.y += b.vy * dt; if (b.y < y) { b.y = y; b.vy = abs(b.vy) > .7 ? abs(b.vy) * .45 : .5 * min(1.6, hypot(b.vx, b.vz) * .4) * abs(sin(b.t * 2.2)); } const v = hypot(b.vx, b.vz); AX.set(b.vz, 0, -b.vx).normalize(); if (v > .05) b.q.premultiply(Q.setFromAxisAngle(AX, v * dt / (.46 * b.s))); if (d < 1 || hypot(b.x - me.x, b.z - me.z) > 170 || abs(b.x) > 400 || abs(b.z) > 300) { const q = onRoad(me.x, me.z, {}), s = (q ? q.s : 0) + 50 + 70 * ((i * .618 + b.t) % 1), [x, z] = P.side(s, -13 - 8 * ((i * .37 + b.t) % 1)); if (rock(x, z) > 2) { b.x = x; b.z = z; b.y = land(x, z) + .5; b.vx = b.vz = 0; } } M.compose(V.set(b.x, b.y, b.z), b.q, SC.setScalar(b.s)).toArray(w.m.instanceMatrix.array, i * 16); });
  w.m.instanceMatrix.needsUpdate = true; }
