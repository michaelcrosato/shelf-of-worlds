// The lamps of the canal quarter, worked out once into a grid as in engine/gfx/lightgrid.js, but only over the water and just behind the walls beside it, where anybody can be. A wall is wherever
// plan.js says there is no water. Every place keeps two lights: what burns by itself, and what hangs on the wire. So the current can fail, and come back sign by sign.
import { THREE } from '../../../engine/world.js';
import { deep, sight, BOX } from './plan.js';
const { hypot, sqrt, max, min, floor, abs, exp } = Math;
export class Lamps {
  constructor(R) { this.R = R; this.L = []; this.lids = []; this.rooms = []; /* rooms behind open fronts: [x, y, z, how far round] */ this.cell = .92; this.org = [BOX[0] + .4, -1.0, BOX[1] + 3]; this.N = [138, 11, 136]; const n = this.n = this.N[0] * this.N[1] * this.N[2]; this.H = [0, 1, 2, 3].map(() => new Uint16Array(n * 4)); }
  // p: where, c: colour, i: strength, o: { r: size, n: the way it looks, flame: 1 burns by itself, z: which switch it hangs on (counted along the way) }
  add(p, c, i, o = {}) { let n = o.n; if (n) { const k = hypot(...n) || 1; n = n.map(v => v / k); } this.L.push({ p, c, i, r: o.r ?? .15, n, flame: !!o.flame, reach2: i / .014 }); }
  // something flat overhead that keeps light from above in or out: [x0, y0, z0, x1, y1, z1]
  lid(b) { this.lids.push(b); }
  shut(ax, ay, az, bx, by, bz) { for (const b of this.lids) { let lo = 0, hi = 1; const t = (a, d, u, v) => { if (abs(d) < 1e-6) return a > u && a < v; let p = (u - a) / d, q = (v - a) / d; if (p > q) { const s = p; p = q; q = s; } lo = max(lo, p); hi = min(hi, q); return lo < hi; }; if (t(ax, bx - ax, b[0], b[3]) && t(ay, by - ay, b[1], b[4]) && t(az, bz - az, b[2], b[5]) && lo < .97) return true; } return false; }
  *build() {
    const { N, org, cell, n } = this, [nx, ny, nz] = N, G = 8, near = new Map(), open = [], A = new Float32Array(n * 12), B = new Float32Array(n * 12), idx = new Int32Array(nx * nz).fill(-1); this.open = open;
    for (const l of this.L) { const r = sqrt(l.reach2); for (let a = floor((l.p[0] - r) / G); a <= floor((l.p[0] + r) / G); a++) for (let c = floor((l.p[2] - r) / G); c <= floor((l.p[2] + r) / G); c++) { const k = a * 4096 + c; near.has(k) ? near.get(k).push(l) : near.set(k, [l]); } }
    const none = [], seen = new Map(); let work = 0;
    const column = (i, k) => {
      const x = org[0] + i * cell, z = org[2] + k * cell, d = deep(x, z); if (d < -1.5 && !(d > -4.5 && this.rooms.some(r => hypot(r[0] - x, r[2] - z) < r[3]))) return; const thick = max(1.65, .4 - d); const c = k * nx + i; idx[c] = open.length; open.push(c); const Q = near.get(floor(x / G) * 4096 + floor(z / G)) || none;
      // the place is moved off the wall before it looks for lamps, so that nothing beside a wall goes black
      for (const l of Q) { const lx = l.p[0] - x, lz = l.p[2] - z, h2 = lx * lx + lz * lz; if (h2 > l.reach2) continue; if (h2 > 1.4 && !sight(x, z, l.p[0], l.p[2], max(thick, 1.65))) continue; const T = l.flame ? A : B;
        for (let j = 0; j < ny; j++) { const y = org[1] + j * cell, ly = l.p[1] - y, d2 = h2 + ly * ly; if (d2 > l.reach2) continue; const D = sqrt(d2) + 1e-3, dx = lx / D, dy = ly / D, dz = lz / D; let e = l.i / (d2 + l.r * l.r + .10) * (1 - (d2 / l.reach2) ** 2); if (l.n) { const q = -(l.n[0] * dx + l.n[1] * dy + l.n[2] * dz); e *= q > 0 ? q * .92 + .08 : .03; } if (e < .002 || this.lids.length && this.shut(x, y, z, l.p[0], l.p[1], l.p[2])) continue; const o = ((k * ny + j) * nx + i) * 12; for (let q = 0; q < 3; q++) { const v = e * l.c[q], w = o + q * 4; T[w] += v; T[w + 1] += v * dx; T[w + 2] += v * dy; T[w + 3] += v * dz; } } work++; }
    };
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { column(i, k); if (work > 260) { work = 0; yield; } }
    // light that has bounced: each place takes a share of what is round it, twice, and lets half of it go on
    const soft = (T, warm) => { const M = new Float32Array(open.length * ny * 3), P = new Float32Array(M.length); open.forEach((c, u) => { const i = c % nx, k = c / nx | 0; for (let j = 0; j < ny; j++) for (let q = 0; q < 3; q++) M[(u * ny + j) * 3 + q] = T[((k * ny + j) * nx + i) * 12 + q * 4]; }); return { M, P, T, warm }; };
    const pass = (s, u0, u1) => { const { M, P } = s; for (let u = u0; u < u1; u++) { const c = open[u], i = c % nx, k = c / nx | 0; for (let j = 0; j < ny; j++) for (let q = 0; q < 3; q++) { let v = 0, w = 0; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [0, 0]]) { const I = i + a, K = k + b; if (I < 0 || K < 0 || I >= nx || K >= nz) continue; const r = idx[K * nx + I]; if (r < 0) continue; for (const J of [j - 1, j + 1]) { v += M[(r * ny + max(0, min(ny - 1, J))) * 3 + q]; w++; } } P[(u * ny + j) * 3 + q] = w ? v / w : 0; } } };
    const both = [soft(A), soft(B)]; yield; for (const s of both) for (let it = 0; it < 2; it++) { for (let u = 0; u < open.length; u += 900) { pass(s, u, min(open.length, u + 900)); yield; } const t = s.M; s.M = s.P; s.P = t; const T = s.T, k0 = it ? .20 : .24; for (let u = 0; u < open.length; u++) { const c = open[u], i = c % nx, k = c / nx | 0; for (let j = 0; j < ny; j++) for (let q = 0; q < 3; q++) T[((k * ny + j) * nx + i) * 12 + q * 4] += s.M[(u * ny + j) * 3 + q] * k0; } yield; }
    this.A = A; this.B = B; this.idx = idx; void seen; void exp;
    const mk = i => { const t = this.R.own(new THREE.Data3DTexture(this.H[i], nx, ny, nz)); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; return t; }; this.tex = [0, 1, 2, 3].map(mk); this.on = new Float32Array(open.length).fill(-1); for (let u = 0; u < open.length; u += 1500) { this.fill(u, min(open.length, u + 1500), () => 1); yield; } this.sent();
    this.U = { uVolR: this.tex[0], uVolG: this.tex[1], uVolB: this.tex[2], uVolC: this.tex[3] }; this.o3 = [org[0] - cell / 2, org[1] - cell / 2, org[2] - cell / 2]; this.i3 = [1 / (nx * cell), 1 / (ny * cell), 1 / (nz * cell)];
  }
  // how much current each column of the grid has now: f(x, z) 0..1. Only what has changed is written
  fill(u0, u1, f) { const { N, org, cell, open, A, B, H, on } = this, [nx, ny] = N, F = THREE.DataUtils.toHalfFloat, sky = [0, 0, 0]; let n = 0; for (let u = u0; u < u1; u++) { const c = open[u], i = c % nx, k = c / nx | 0, v = f(org[0] + i * cell, org[2] + k * cell, u); if (abs(v - on[u]) < .004) continue; on[u] = v; n++; const moon = 1 + (1 - v) * 9; sky[0] = .0014 * moon; sky[1] = .0024 * moon; sky[2] = .0048 * moon; /* the dark is not black: the sky does a little more then */ for (let j = 0; j < ny; j++) { const p = (k * ny + j) * nx + i, o = p * 12, w = p * 4; for (let q = 0; q < 3; q++) { const a = q * 4, h = H[q], s = A[o + a] + B[o + a] * v + sky[q]; h[w] = F(s); h[w + 1] = F(A[o + a + 1] + B[o + a + 1] * v); h[w + 2] = F(A[o + a + 2] + B[o + a + 2] * v + sky[q] * .4); h[w + 3] = F(A[o + a + 3] + B[o + a + 3] * v); H[3][w + q] = h[w]; } H[3][w + 3] = F(v); } } return n; }
  power(f) { if (this.fill(0, this.open.length, f)) this.sent(); }
  sent() { for (const t of this.tex) t.needsUpdate = true; }
  // hand it to the shaders, or take it away again (the street's own grid is put back by the caller)
  use(U) { for (const k in this.U) U[k].value = this.U[k]; U.uVolOrg.value.set(...this.o3); U.uVolInv.value.set(...this.i3); }
  // how bright it is at a place, for the crowd's glow and for tests
  at(x, y, z) { const { N, org, cell } = this, i = floor((x - org[0]) / cell + .5), j = floor((y - org[1]) / cell + .5), k = floor((z - org[2]) / cell + .5), p = (k * N[1] + max(0, min(N[1] - 1, j))) * N[0] + i, F = THREE.DataUtils.fromHalfFloat; return [0, 1, 2, 3].map(q => F(this.H[3][p * 4 + q])); }
}
