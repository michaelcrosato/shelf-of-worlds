// The ground, the hills out to the horizon, the two tunnels, and every loose rock.
import { THREE } from '../../engine/world.js';
import { Geo, LAYER, random } from '../../engine/gfx/geo.js';
import { Scatter } from '../../engine/gfx/foliage.js';
import * as P from './plan.js';
import { icy } from './ground.js';
const { sin, cos, max, min, abs, hypot, PI, floor, sqrt, atan2, exp, round } = Math, { G, NX, NZ, C, X0, Z0, MAP, land, height, noise, fbm, sm, mix, clamp, TUBE, CAVE, BURROWS } = P;

// ---- pictures the shaders read: the relief (lean, brightness, shade), and heights with the shadow over them
export function* pictures(W) {
  const R = W.R, r = yield* P.relief(), t = R.own(new THREE.DataTexture(r.px, P.FX, P.FZ)); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = R.quality.aniso; t.needsUpdate = true; W.lunar.u.uRelief.value = t;
  const n = 896, m = round(n * MAP.size[1] / MAP.size[0]), a = new Uint16Array(n * m * 4), H = THREE.DataUtils.toHalfFloat, [w, d] = MAP.size;
    const some = (j0, j1) => { for (let j = j0; j < j1; j++) for (let i = 0; i < n; i++) { const x = X0 + (i + .5) / n * w, z = Z0 + (j + .5) / m * d, o = (j * n + i) * 4, k = min(P.FZ - 1, round((z - Z0) / P.FC)) * P.FX + min(P.FX - 1, round((x - X0) / P.FC)), tun = TUBE.near(x, z) && (() => { const q = TUBE.find(x, z); return q.s > 6 && q.s < TUBE.len + 4 && abs(q.d) < TUBE.w(q.s) + 2; })();
    const gr = land(x, z), bu = P.inBurrow(x, z, gr); a[o] = H(bu ? P.floorOf(bu, x, z) : gr); a[o + 1] = H(tun ? -90 : P.HS[k]); a[o + 2] = H(.10 + .012 * r.D[k]); a[o + 3] = H(gr); } }; for (let j = 0; j < m; j += 180) { some(j, min(m, j + 180)); yield; }
  const g = R.own(new THREE.DataTexture(a, n, m, THREE.RGBAFormat, THREE.HalfFloatType)); g.minFilter = g.magFilter = THREE.LinearFilter; g.needsUpdate = true; W.map.ground = g;
}
// where a triangle of the ground is left out, because a tunnel opens there
const hole = (x, z, g) => { for (const b of BURROWS) if (b.near(x, z)) { const k = b.kind(x, z, g); if (k === 1 || k === 3) return true; } return false; };

// ---- the ground: tiles, each at three finenesses, swapped by how near you are. Skirts hang from the edges so that no gap shows
const TX = 56, TZ = 68;
// (a little wider than the hole itself, so that no corner of the ground hangs in the mouth: the lip of rock lies over the gap. Not at the ice cave, whose face is too steep for it)
const EDGE = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(q => q.map(v => v * C * .85));
export class Ground {
  constructor(W) { this.W = W; this.T = []; this.mat = W.floor.dress(W.mat({ land: 1, bump: 1.0 })); }
  *build() { const W = this.W; for (let j = 0; j < NZ - 1; j += TZ) { for (let i = 0; i < NX - 1; i += TX) { const L = [1, 2, 4].map(s => this.tile(i, j, s)), t = { x: X0 + (i + TX / 2) * C, z: Z0 + (j + TZ / 2) * C, holes: L[0].holes, on: -1 }; t.m = L.map(g => W.add(g.geo, { material: this.mat, rims: 1, ground: true, cast: false }));
    t.m.forEach(m => { m.visible = false; }); t.m[1].visible = true; this.T.push(t); } yield; } }
  tile(i0, j0, s) {
    const nx = TX / s, nz = TZ / s, w = nx + 1, n = w * (nz + 1), skirt = 2 * (nx + nz) + 4 /* no corner left over: one at 0, 0 would stretch every tile to the middle of the map, and none would ever be out of view */, p = new Float32Array((n + skirt) * 3), nr = new Int8Array((n + skirt) * 4), c = new Uint8Array((n + skirt) * 4).fill(180), f = new Uint8Array((n + skirt) * 4), I = []; let holes = 0; const at = (i, j) => G[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)];
    const put = (k, i, j, dy) => { p[k * 3] = X0 + i * C; p[k * 3 + 1] = at(i, j) - dy; p[k * 3 + 2] = Z0 + j * C; const gx = (at(i + 1, j) - at(i - 1, j)) / (2 * C), gz = (at(i, j + 1) - at(i, j - 1)) / (2 * C), l = 127 / sqrt(1 + gx * gx + gz * gz); nr[k * 4] = -gx * l; nr[k * 4 + 1] = l; nr[k * 4 + 2] = -gz * l; f[k * 4] = LAYER.regolith; f[k * 4 + 2] = 128; c[k * 4 + 3] = 255; };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) put(j * w + i, i0 + i * s, j0 + j * s, 0);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1, x = X0 + (i0 + (i + .5) * s) * C, z = Z0 + (j0 + (j + .5) * s) * C; if (s === 1 && (hole(x, z, land(x, z)) || TUBE.near(x, z) && EDGE.some(([a, b]) => hole(x + a, z + b, land(x + a, z + b))))) { holes++; continue; } if ((i + j) & 1) I.push(a, d, b, b, d, e); else I.push(a, d, e, a, e, b); }
    let k = n; const edge = (N, back, fn) => { /* only the side that looks out of the tile: the other is never seen */ const st = k; for (let q = 0; q <= N; q++) { const [i, j] = fn(q); put(k++, i0 + i * s, j0 + j * s, /* deeper on a cliff, where a coarse neighbour can stand metres off; and none hangs down into a tunnel */ P.inBurrow(X0 + (i0 + i * s) * C, Z0 + (j0 + j * s) * C) ? .04 : .5 + s * .6 + min(6, .8 * max(abs(at(i0 + i * s + 2, j0 + j * s) - at(i0 + i * s - 2, j0 + j * s)), abs(at(i0 + i * s, j0 + j * s + 2) - at(i0 + i * s, j0 + j * s - 2))))); if (q) { const a = fn(q - 1), u = a[1] * w + a[0], v = j * w + i; if (back) I.push(u, v, st + q - 1, v, st + q, st + q - 1); else I.push(u, st + q - 1, v, v, st + q - 1, st + q); } } };
      edge(nx, 1, q => [q, 0]); edge(nx, 0, q => [q, nz]); edge(nz, 0, q => [0, q]); edge(nz, 1, q => [nx, q]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aFx', new THREE.BufferAttribute(f, 4, true));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere(); return { geo: g, holes };
  }
  pick(c) { const k = this.W.R.quality.lod; for (const t of this.T) { const d = max(abs(t.x - c.x) - TX * C / 2, abs(t.z - c.z) - TZ * C / 2, 0) / k, on = t.holes && d < 260 || d < 34 ? 0 : d < 150 ? 1 : 2; if (on !== t.on) { t.on = on; t.m.forEach((m, i) => { m.visible = i === on; }); } } }
}
// ---- past the edge of the map: bare rounded mountains, sharp to the horizon
export function beyond(W) {
  const [x0, z0] = MAP.org, [w, d] = MAP.size, per = 2 * (w + d), n = 260, D = [0, 10, 26, 50, 84, 130, 190, 270, 370, 500, 660, 860, 1100, 1400, 1800], g = new Geo(3); g.set({ l: 'regolith', c: [1, 1, 1] });
  const rim = s => { if (s < w) return [x0 + s, z0 + d]; s -= w; if (s < d) return [x0 + w, z0 + d - s]; s -= d; if (s < w) return [x0 + w - s, z0]; return [x0, z0 + s - w]; }, cx = x0 + w / 2, cz = z0 + d / 2, massif = (x, z, r) => { const a = fbm(x * .0021 + 5, z * .0021 + 2, 2), b = fbm(x * .0062 + 1, z * .0062 + 7, 4);
    return sm((a - .38) / .5) * 190 * sm((r - 200) / 760) * (.62 + .7 * b) + 34 * (b - .5) * sm(r / 240); };
  const top = (x, z, r) => { const e = [clamp(x, x0, x0 + w - .01), clamp(z, z0, z0 + d - .01)]; return mix(land(...e), 3.2 + 3 * noise(x * .01, z * .01), sm(r / 130)) + massif(x, z, r) - r * r * 6e-6; };
  const S = P.SUNDIR, sh = S[1] / hypot(S[0], S[2]), ux = S[0] / hypot(S[0], S[2]), uz = S[2] / hypot(S[0], S[2]), pt = [];
  for (let j = 0; j < D.length; j++) for (let i = 0; i <= n; i++) { const [X, Z] = rim((i % n) / n * per), ax = X - cx, az = Z - cz, l = hypot(ax, az), x = X + ax / l * D[j], z = Z + az / l * D[j], y = top(x, z, D[j]); pt.push([x, y, z, D[j]]); }
  const SH = []; for (const [x, y, z, r] of pt) { const e = 5 + r * .02, gx = (top(x + e, z, r) - top(x - e, z, r)) / (2 * e), gz = (top(x, z + e, r) - top(x, z - e, r)) / (2 * e); let lit = 1;
    for (let q = 1; q < 26 && r > 60; q++) { const t = q * q * 1.9 + 6, X = x + ux * t, Z = z + uz * t, o = max(x0 - X, X - x0 - w, z0 - Z, Z - z0 - d, 0); lit = min(lit, sm((y + sh * t - top(X, Z, o)) / (4 + t * .02) + .5)); if (lit <= 0) break; } SH.push(lit); g.v(x, y - (r ? 0 : .02), z, -gx, 1, -gz, 0, 0, [1, 1, 1], lit); }
  // (seen from high above, one dark corner alone would be a black tooth: near by, each takes on what its neighbours have)
  for (let j = 0; j < D.length; j++) if (D[j] < 480) for (let i = 0; i <= n; i++) { let v = 0; for (let q = -4; q <= 4; q++) v += SH[j * (n + 1) + (i + q + n) % n] * (5 - abs(q)); g.c[(j * (n + 1) + i) * 4 + 3] = sm(v / 25 * 1.3 - .1); }
  for (let j = 0; j < D.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1; g.i.push(a, c, b, b, c, e); } W.add(g, { material: W.ground.mat, cast: false, auto: true }); /* (whole: a shorter list for far off leaves holes, which show from high above) */
}

// ---- tunnels. A closed skin seen from inside: floor, walls and roof, its ends cut to the lie of the ground they open through.
// lamps: [{ s, d, y, c, k }] light it a little, worked out here and kept in the glow of each corner
// a second corner at the place of corner k, looking like corner f
const twin = (g, k, f) => { for (const [L, n, q] of [[g.p, 3, k], [g.n, 3, f], [g.t, 2, k], [g.c, 4, f], [g.f, 4, f]]) for (let e = 0; e < n; e++) L.push(L[q * n + e]); return g.p.length / 3 - 1; };
const LINE = { s: 0, d: 0 };
function skin(b, o) {
  const g = new Geo(o.seed), nu = 30, ns = round(b.len / o.step), P0 = [], id = []; g.set({ l: o.wall, c: [1, 1, 1], u: o.u }); const from = o.from, to = o.to;
  for (let j = 0; j <= ns; j++) for (let i = 0; i <= nu; i++) { // round the section: along the floor from left to right, then back over the roof
    const u = i / nu, fl = u < .30; let s = from + (to - from) * j / ns, d, y; const w = b.w(s), a = (u - .30) / .70 * PI; if (fl) { d = -w + 2 * w * u / .30; y = 0; } else { d = cos(a) * w * (abs(cos(a)) < 1 ? 1 : 1); y = b.arch(s, d * .9995); }
    if (!fl) { const rough = o.rough * (fbm(s * .21 + 3, a * 2.2 + 7, 3) - .5) * 2 + o.rough * .5 * (noise(s * .9, a * 7) - .5), k = sm(y / 1.2); d *= 1 + rough * .10 * k; y *= 1 + rough * .085 * k; s += rough * .5 * k * sm(j / 3) * sm((ns - j) / 3); } const [x, z] = b.at(s, d), f = b.f(s); P0.push(i === nu ? P0.at(-nu).slice() : [x, fl ? P.floorOf(b, x, z) : f + max(0, y - .06), z, s, d, fl]); }
  const at = (i, j) => P0[clamp(j, 0, ns) * (nu + 1) + (i + nu + (i < 0 || i > nu ? 0 : 0)) % (nu + 1)], sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
  for (let j = 0; j <= ns; j++) for (let i = 0; i <= nu; i++) { const p = P0[j * (nu + 1) + i], a = sub(at(min(nu, i + 1), j), at(max(0, i - 1), j)), c = sub(at(i, j + 1), at(i, j - 1)); let n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]]; const l = hypot(...n) || 1; n = n.map(v => v / l);
    const [mx, mz] = b.at(p[3]), my = b.f(p[3]) + b.c(p[3]) * .4; if (n[0] * (mx - p[0]) + n[1] * (my - p[1]) + n[2] * (mz - p[2]) < 0) n = n.map(v => -v);
    const q = o.paint(p, n), run = p[5] ? p[4] : p[4] * .5 + p[1] * .9; g.s.g = q[3] || 0; g.s.l = p[5] && !o.icefloor ? LAYER.regolith : LAYER[o.wall]; id.push(g.v(p[0], p[1], p[2], ...n, p[3] * o.u, run * o.u, q, q[4] ?? 1)); }
  // where floor and wall meet, the floor has a last row of corners of its own, so that its surface ends in a line and not in teeth
  const last = Math.ceil(nu * .30 - 1e-6) - 1, rim = []; for (let j = 0; j <= ns; j++) { const k = id[j * (nu + 1) + last + 1], f = id[j * (nu + 1) + last]; rim.push(twin(g, k, f)); } const seam = []; for (let j = 0; j <= ns; j++) seam.push(twin(g, id[j * (nu + 1) + nu], id[j * (nu + 1) + nu - 1]));
  const cut = (i, j) => { const p = P0[j * (nu + 1) + i], q = P0[(j + 1) * (nu + 1) + min(nu, i + 1)], x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2, y = (p[1] + q[1]) / 2, gr = land(x, z), k = b.kind(x, z, gr); return k === 3 && !p[5] || !p[5] && y > gr - .05 || !p[5] && k === 0 && gr < y || p[5] && gr < b.f(p[3]) + .28 && k !== 2; };
  for (let j = 0; j < ns; j++) for (let i = 0; i < nu; i++) { if (cut(i, j)) continue; const a = id[j * (nu + 1) + i], c = a + 1, d = a + nu + 1, e = d + 1; if (i === last) g.i.push(a, rim[j], rim[j + 1], a, rim[j + 1], d); else if (i === nu - 1) g.i.push(a, seam[j], seam[j + 1], a, seam[j + 1], d); else g.i.push(a, c, e, a, e, d); }
  // which way round: seen from inside
  { const I = g.i, v = k => [g.p[k * 3], g.p[k * 3 + 1], g.p[k * 3 + 2]]; for (let t = 0; t < I.length; t += 3) { const a = v(I[t]), c = sub(v(I[t + 1]), a), d = sub(v(I[t + 2]), a), n = [c[1] * d[2] - c[2] * d[1], c[2] * d[0] - c[0] * d[2], c[0] * d[1] - c[1] * d[0]], q = b.find(a[0], a[2], LINE), m = b.at(q.s),
    my = b.f(q.s) + b.c(q.s) * .4; if (n[0] * (m[0] - a[0]) + n[1] * (my - a[1]) + n[2] * (m[1] - a[2]) < 0) { const e = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = e; } } } return g;
}
// the lip of a mouth: a collar of broken rock lying on the ground round the opening, and turning in under it
function lip(b, sEnd, dir, o) {
  const g = new Geo(o.seed), nu = 40, rows = [1.62, 1.40, 1.20, 1.06, .98, .955, .95], pts = []; g.set({ l: 'breccia', c: o.c || [.42, .41, .40], u: .22 });
  for (let r = 0; r < rows.length; r++) for (let i = 0; i <= nu; i++) { const a = i / nu * PI, w = b.w(sEnd), k = rows[r] * (r < 5 ? 1 + .10 * (noise(i * .45, r + o.seed) - .5) * (r < 4 ? 1 : .3) : 1), d = cos(a) * w * k, y = (cos(a) ** 2 > .9999 ? 0 : b.arch(sEnd, cos(a) * w)) * k; const fy = b.f(sEnd) + y;
    let s = sEnd - dir * 16; for (let q = 0; q < 120; q++) { const [x, z] = b.at(s, d); if (land(x, z) >= max(fy, b.f(sEnd) + .8)) break; s += dir * .27; } s = dir > 0 ? min(s, sEnd + 13) : max(s, sEnd - 13); // slide into the hill until the ground is as high as this point
    const inn = max(0, r - 4) * (b === TUBE ? 1.9 : 1.15), out = r < 4 ? .16 + .55 * noise(i * .8, r * 1.7 + o.seed) * (r ? 1 : 0) : .1; const [x, z] = b.at(s + dir * (inn - out * .8), d); pts.push([x, r ? fy + out * .5 : min(fy, land(x, z)) - .25, z]); }
  const at = (i, r) => pts[clamp(r, 0, rows.length - 1) * (nu + 1) + clamp(i, 0, nu)], sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]], st = g.p.length / 3; for (let r = 0; r < rows.length; r++) for (let i = 0; i <= nu; i++) { const a = sub(at(i + 1, r), at(i - 1, r)), c = sub(at(i, r + 1), at(i, r - 1));
    let n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]]; const l = hypot(...n) || 1, sg = (n[0] * -b.ux + n[2] * -b.uz) * dir + n[1] * .3 * (r < 4 ? 1 : 0) < 0 && r < 5 ? -1 : 1; n = n.map(v => v / l * sg); const p = at(i, r), v = .8 + .4 * noise(i * .7, r * 2.1);
    g.v(...p, ...n, i / nu * 26 * .22, r * .5, (o.c || [.42, .41, .40]).map(e => e * v), r > 4 ? .5 : 1); }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < nu; i++) { const a = st + r * (nu + 1) + i, c = a + 1, d = a + nu + 1, e = d + 1; g.i.push(a, c, e, a, e, d); } return g;
}
// the walls of the hole in the roof, from the ground above down to the roof of the tube
function shaft(b) {
  const k = b.light, g = new Geo(77), n = 56, rows = [[1.30, 1], [1.13, 1], [1.02, .93], [.985, .7], [.97, .4], [1.0, .10], [1.14, -.03], [1.34, -.045]]; g.set({ l: 'breccia', c: [.5, .49, .47], u: .2 }); const st = 0, pt = [];
  for (let r = 0; r < rows.length; r++) for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI; let e = 1; for (let q = 0; q < 14; q++) { e = .72 + q * .045; if (!b.sky(k.s + cos(a) * k.l * e, sin(a) * k.w * e)) break;
    } const wob = 1 + (r > 1 ? .07 * (noise(i * .9, r * 1.3) - .5) : 0), s = k.s + cos(a) * k.l * e * rows[r][0] * wob, d = sin(a) * k.w * e * rows[r][0] * wob, [x, z] = b.at(s, d), g0 = land(x, z), lo = b.f(s) + b.arch(s, d), y = mix(lo, g0 + (r === 0 ? -.15 : r === 1 ? .10 : 0), rows[r][1]); pt.push([x, y, z]); }
  const at = (i, r) => pt[clamp(r, 0, rows.length - 1) * (n + 1) + (i + n) % n], sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]], [mx, mz] = b.at(k.s); for (let r = 0; r < rows.length; r++) for (let i = 0; i <= n; i++) { const a = sub(at(i + 1, r), at(i - 1, r)), c = sub(at(i, r + 1), at(i, r - 1));
    let m = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]]; const l = hypot(...m) || 1, p = at(i, r); if ((r < 2 ? m[1] : m[0] * (mx - p[0]) + m[2] * (mz - p[2])) < 0) m = m.map(v => -v); m = m.map(v => v / l); const v = .75 + .5 * noise(i * .6, r * 1.7); g.v(...p, ...m, i / n * 18, r * .9, [.5 * v, .49 * v, .47 * v], r > 4 ? .6 : 1); }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = st + r * (n + 1) + i, c = a + 1, d = a + n + 1, e = d + 1; g.i.push(a, e, c, a, d, e); } return g;
}
export function* tunnels(W) {
  // the tube: grey basalt with a few work lamps along one side and, under the hole, light thrown back up from the bright floor
  const L = W.tubeLamps = [36, 58, 136, 158].map((s, i) => { const d = (i & 1 ? -1 : 1) * (TUBE.w(s) - 1.3); return { s, d, y: 2.5, c: [1, .72, .40], k: 1 }; }), pool = [97, 127], glow = (p, n) => { let r = 0, gg = 0, bb = 0; const f = TUBE.f(p[3]);
    for (const l of L) { const ds = p[3] - l.s, dd = p[4] - l.d, dy = p[1] - f - l.y, q = ds * ds + dd * dd + dy * dy, k = 1.5 / (q + 1.6) * .8; r += k * l.c[0]; gg += k * l.c[1]; bb += k * l.c[2]; } const e = max(0, pool[0] - p[3], p[3] - pool[1]), b = .34 / (1 + e * e * .012) * (p[5] ? .12 : .4 + .6 * max(0, -n[1] + .3)); return [r + b, gg + b * .97, bb + b * .92]; };
  const tint = p => { const v = .30 + .12 * fbm(p[3] * .09, p[4] * .3 + p[1] * .2, 3) + (p[5] ? .10 : 0); return [v, v * .975, v * .95]; }, g = skin(TUBE, { seed: 5, step: 1.45, u: .17, wall: 'breccia', rough: 1, from: 12, to: 181, paint: (p, n) => { const c = tint(p), e = glow(p, n), m = lumi(e); return [...c, m, 1]; } }); yield;
  W.add(g, { rego: 1, bump: 1.3, cast: true, dens: 1, cells: [60, 0] }); const E = new Geo(9); E.add(lip(TUBE, TUBE.s0, 1, { seed: 3 })); E.add(lip(TUBE, TUBE.s1, -1, { seed: 14 })); E.add(shaft(TUBE)); W.add(E, { rego: 1, bump: 1.4, cast: true, side: THREE.DoubleSide, cells: [90, 0] }); yield;
  // the crack: rock at the mouth, ice further in. Two lamps by the drill make the ice shine from inside
  const I = W.caveLamps = [{ s: 27, d: -3.4, y: 3.2, c: [.55, .85, 1], k: 1 }, { s: 41, d: 5.2, y: 4.2, c: [.45, .80, 1], k: 1.5 }, { s: 50, d: -4.6, y: 1.6, c: [.35, .75, 1], k: 1.1 }], ice = p => sm((p[3] - 21) / 9);
  const c = skin(CAVE, { seed: 8, step: .9, u: .26, wall: 'glacier', icefloor: 0, rough: 1.25, from: 2, to: 57.6, paint: (p, n) => { const k = p[5] ? ice(p) * .55 : ice(p), f = CAVE.f(p[3]); let e = 0; for (const l of I) { const ds = p[3] - l.s, dd = p[4] - l.d, dy = p[1] - f - l.y, q = ds * ds + dd * dd + dy * dy;
    e += l.k * (1.7 / (q + 2.2) + .030 * exp(-q * .012)); } const v = .30 + .14 * fbm(p[3] * .2, p[4] * .5 + p[1] * .4, 3); void n; return [mix(v, .20, k), mix(v * .98, .56, k), mix(v * .96, .86, k), e * (.25 + .85 * k), 1]; } }); yield;
  W.add(c, { material: icy(W), cast: true, dens: 1 }); W.add(lip(CAVE, CAVE.s0, 1, { seed: 21, c: [.40, .40, .41] }), { rego: 1, bump: 1.4, cast: true, side: THREE.DoubleSide }); yield;
}
const lumi = e => (e[0] + e[1] + e[2]) / 3;

// ---- rocks. A few shapes, each cut from a ball by blunt planes and roughened; thousands of copies, sorted by size so that small ones go first
export function rockGeo(seed, det, o = {}) {
  const R = random(seed), cuts = Array.from({ length: 11 }, () => { const a = R(0, 6.283), y = R(-.8, 1), r = sqrt(1 - y * y); return [cos(a) * r, y, sin(a) * r, R(.66, .97)]; }), ico = new THREE.IcosahedronGeometry(1, det), p = ico.attributes.position, V = new Map(), g = new Geo(seed),
    key = i => [0, 1, 2].map(e => round(p.array[i * 3 + e] * 1e3)).join(), N = []; g.set({ l: 'breccia', c: [1, 1, 1], u: o.u || .5 }); const pts = [], idx = [];
  for (let i = 0; i < p.count; i++) { const k = key(i); let n = V.get(k); if (n === undefined) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let r = 1; for (const c of cuts) { const q = x * c[0] + y * c[1] + z * c[2];
    if (q > .05) { const h = c[3] / q; r = r < h ? r - max(0, .10 - (h - r)) * .25 : h + max(0, .10 - (r - h)) * .1; } } r *= .93 + .14 * fbm(x * 2.3 + seed, y * 2.3 + z * 1.9, 3); n = pts.length; V.set(k, n); pts.push([x * r * 1.06, y * r * .82, z * r]); N.push([0, 0, 0]); } idx.push(n); }
  for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [pts[idx[t]], pts[idx[t + 1]], pts[idx[t + 2]]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (let e = 0; e < 3; e++) for (let q = 0; q < 3; q++) N[idx[t + e]][q] += n[q]; }
  pts.forEach((q, i) => { const n = N[i], a = abs(n[0]), b = abs(n[1]), c = abs(n[2]), dust = sm((n[1] / hypot(...n) - .55) * 2.4) * .16, k = .92 + dust; g.v(...q, ...n, (b > a && b > c ? q[0] : a > c ? q[2] : q[0]) * g.s.u + seed, (b > a && b > c ? q[2] : q[1]) * g.s.u, [k, k, k], .55 + .45 * sm((q[1] + .5) * 1.4)); }); g.i.push(...idx); return g.geometry();
}
export function* rocks(W) {
  const R = random(77), S = W.space, big = [], mid = [], small = [], C0 = (k = 1) => { const v = R(.34, .50) * k; return [v, v * .985, v * .965]; };
    const free = (x, z, r) => { if (hypot(x - 1, z - 8) < 34 + r || hypot(x - P.PAD.x, z - P.PAD.z) < 14 + r || hypot(x - P.LANDER.x, z - P.LANDER.z) < 7 + r || hypot(x - P.SOLAR.x, z - P.SOLAR.z) < 13 + r || hypot(x - P.PROBE.x, z - P.PROBE.z) < 6 + r || hypot(x - P.AERIAL.x, z - P.AERIAL.z) < 6 + r || hypot(x - P.BENCH.x,
    z - P.BENCH.z) < 5 + r || hypot(x - P.HEAT.x, z - P.HEAT.z) < 7 + r || hypot(x - P.DISH.x, z - P.DISH.z) < 8 + r) return false; if (abs(x - P.ARRAY.x) < 48 && abs(z - P.ARRAY.z) < 42 && r > .3) return false; if (r > .16 && P.trackD(x, z) < 6.5 + r) return false;
    for (const b of BURROWS) if (b.near(x, z)) { const q = b.find(x, z, LINE); if (abs(q.d) < b.w(clamp(q.s, 0, b.len)) + r + (r > .5 ? 1.5 : 0) && q.s > -14 && q.s < b.len + 14) return false; } return true; };
  const put = (x, z, r, sink = .3) => { if (!free(x, z, r)) return; const y = land(x, z), p = { x, z, y: y - r * sink * .8, ry: R(0, 6.28), rx: R(-.3, .3), rz: R(-.3, .3), s: [r * R(.85, 1.2), r * R(.75, 1.1), r * R(.85, 1.15)], c: C0() }; if (P.onSite(x, z, r)) return; (r > .9 ? big : r > .28 ? mid : small).push(p);
    if (r > .42) { S.post(x, z, r * .86, { y0: y - 2, y1: y + r * .95, cam: r > 1.2 }); if (r > .55) S.deck(x, z, r * 1.1, r * 1.1, y + r * (.82 - sink * .8) * .98, { kind: 'rock' }); } };
  // the boulder field under the west wall, a few giants among many small ones; then rings round fresh craters; then a thin scatter everywhere
  for (let i = 0; i < 620; i++) { const a = R(0, 6.283), d = 56 * sqrt(R()), x = -126 + cos(a) * d * 1.05, z = -92 + sin(a) * d * .9; put(x, z, min(6.2, .30 * R(.004, 1) ** -.58), R(.15, .5)); } yield;
  for (const [x, z, r, , , fr] of [...P.BIG, ...P.SCAR.filter(s => s[2] > 4).map(s => [s[0], s[1], s[2], 0, 0, s[3] > .7 ? .5 : 0])]) { const n = round((fr ? 26 : 5) * min(3, r / 7)); for (let i = 0; i < n; i++) { const a = R(0, 6.283), d = r * (.85 + R() ** 2 * 1.5); put(x + cos(a) * d, z + sin(a) * d, min(r * .16, .18 * R(.01, 1) ** -.55), R(.2, .5)); } }
  for (let i = 0; i < 1500; i++) { const x = X0 + 16 + R() * (MAP.size[0] - 32), z = Z0 + 16 + R() * (MAP.size[1] - 32); put(x, z, min(2.6, .16 * R(.006, 1) ** -.5), R(.2, .55)); } yield;
  for (let i = 0; i < 900; i++) { const a = R(0, 6.283), d = 12 + 80 * sqrt(R()); put(cos(a) * d, 10 + sin(a) * d, R(.05, .2), .3); }
  // rubble under the hole in the roof of the tube, heaped to one side so that you can still drive by
  for (let i = 0; i < 70; i++) { const s = 84 + R(-15, 15), e = R(0, 1), d = -TUBE.w(s) * (.98 - .42 * e * e), [x, z] = TUBE.at(s, d), r = R(.25, 1) ** 2 * (1.9 - e), y = P.floorOf(TUBE, x, z) + (1 - e) * .8; if (r > .5 && abs(d) < 3.4 + r) continue;
    const p = { x, z, y: y - r * .2, ry: R(0, 6.28), rx: R(-.6, .6), rz: R(-.6, .6), s: [r, r * .8, r], c: C0(.95) }; (r > .9 ? big : r > .28 ? mid : small).push(p); if (r > .45) S.post(x, z, r * .85, { y0: y - 1, y1: y + r * .8 }); }
  const M = W.mat({ rego: 1, tint: 1, bump: 1.2 }); const mk = (L, cell, lv, cast) => { const n = 3; for (let q = 0; q < n; q++) { const A = L.filter((_, i) => i % n === q); if (A.length) W.scatters.push(new Scatter(W.R, M, lv.map(([d, r]) => [d === null ? null : rockGeo(11 + q * 7, d, { u: L === big ? .8 : .5 }), r]), A, { cell, cast, castAt: 0, add: { cells: 0 } })); } };
  mk(big, 90, [[3, 60], [2, 200], [1, 900]], true); mk(mid, 60, [[2, 26], [1, 95], [null, 1e9]], true); mk(small, 40, [[1, 42], [null, 1e9]], false); W.rockCount = [big.length, mid.length, small.length]; void exp; void atan2; void floor;
}
