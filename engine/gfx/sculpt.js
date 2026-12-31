// Shapes grown from soft rounded forms: a distance field meshed on the spot. For animals and anything else with no hard edge.
//   sculpt(field, [x0, y0, z0], [x1, y1, z1], size) -> { p, n, i }     field(x, y, z) is under 0 inside
import '../fast.js';
const { max, min, hypot, sqrt, ceil, abs, floor } = Math;
export const smin = (a, b, k) => { const h = max(k - Math.abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
export const ball = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = hypot(a, b, d), q = hypot(a / r[0], b / r[1], d / r[2]); return q ? k * (k - 1) / q : -min(...r); };
export const limb = (x, y, z, a, b, r0, r1) => { const px = x - a[0], py = y - a[1], pz = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], t = max(0, min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1))); return hypot(px - bx * t, py - by * t, pz - bz * t) - (r0 + (r1 - r0) * t); };
export function sculpt(f, lo, hi, h) {
  const nx = ceil((hi[0] - lo[0]) / h) + 1, ny = ceil((hi[1] - lo[1]) / h) + 1, nz = ceil((hi[2] - lo[2]) / h) + 1, F = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const id = new Int32Array(nx * ny * nz).fill(-1), p = [], n = [], out = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0; for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; } if (!m || m === 255) continue; let x = 0, y = 0, z = 0, q = 0; for (const [a, b] of E) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; q++; } const X = lo[0] + (i + x / q) * h, Y = lo[1] + (j + y / q) * h, Z = lo[2] + (k + z / q) * h, e = h * .35, gx = f(X + e, Y, Z) - f(X - e, Y, Z), gy = f(X, Y + e, Z) - f(X, Y - e, Z), gz = f(X, Y, Z + e) - f(X, Y, Z - e), l = sqrt(gx * gx + gy * gy + gz * gz) || 1; id[at(i, j, k)] = p.length / 3; p.push(X, Y, Z); n.push(gx / l, gy / l, gz / l); }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? out.push(a, b, c, a, c, d) : out.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = F[at(i, j, k)] < 0; if (a !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a); if (a !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a); if (a !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a); }
  return { p, n, i: out };
}
// ---- an animal from its bones and flesh (beast.js): K is { J, legs, flesh, foot, warp, lo, hi }, plain numbers all of it, so that a second thread can do this
function fieldOf(K) {
  const J = K.J, L = K.legs, F = K.flesh, ft = K.foot, legs = [[J.f, L.f], [J.h, L.h]], bones = legs.map(([p, r]) => [0, 1, 2].map(i => [p[i], p[i + 1], r[i], r[i + 1]])), top = max(J.f[0][1], J.h[0][1]) + .06;
  return (x, y, z) => {
    const X = abs(x); let d = 9; for (const f of F) { const a = f[1] ? X : x; d = d > 8 ? f[0] === 'ball' ? ball(a, y, z, f[2], f[3]) : limb(a, y, z, f[2], f[3], f[4], f[5]) : smin(d, f[0] === 'ball' ? ball(a, y, z, f[2], f[3]) : limb(a, y, z, f[2], f[3], f[4], f[5]), f[f.length - 1]); }
    if (y < top) for (let i = 0; i < 2; i++) { const P = legs[i][0]; let q = 9; for (const b of bones[i]) q = q > 8 ? limb(X, y, z, b[0], b[1], b[2], b[3]) : smin(q, limb(X, y, z, b[0], b[1], b[2], b[3]), .012); const t = P[3], e = P[4]; q = smin(q, ball(X, y, z, [t[0], ft[1] * .96, (t[2] + e[2]) / 2 + .004], ft), .012); d = smin(d, q, y > .2 ? .03 : .008); }
    return d;
  };
}
// a finer mesh where the head is (warp: from here on, that many times as fine), and big empty blocks passed over
export function* grow(K, h) {
  const f = fieldOf(K), [zw, yw] = K.warp, un = (v, w) => v < w[0] ? v : w[0] + (v - w[0]) / w[1], wa = (v, w) => v < w[0] ? v : w[0] + (v - w[0]) * w[1], lo = [K.lo[0], wa(K.lo[1], yw), wa(K.lo[2], zw)], hi = [K.hi[0], wa(K.hi[1], yw), wa(K.hi[2], zw)], S = 4 * h, far = S * 1.05, N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / S) + 2), C = new Float32Array(N[0] * N[1] * N[2]);
  yield; for (let k = 0, o = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) C[o++] = f(lo[0] + (i + .5) * S, un(lo[1] + (j + .5) * S, yw), un(lo[2] + (k + .5) * S, zw)); yield;
  const g = (x, y, z) => { const c = C[(floor((z - lo[2]) / S + 1e-6) * N[1] + floor((y - lo[1]) / S + 1e-6)) * N[0] + floor((x - lo[0]) / S + 1e-6)]; return c > far || c < -far ? c : f(x, un(y, yw), un(z, zw)); }; const m = sculpt(g, lo, hi, h); yield; const e = h * .3;
  for (let v = 0; v < m.p.length; v += 3) { const x = m.p[v], y = m.p[v + 1] = un(m.p[v + 1], yw), z = m.p[v + 2] = un(m.p[v + 2], zw), a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = sqrt(a * a + b * b + c * c) || 1; m.n[v] = a / l; m.n[v + 1] = b / l; m.n[v + 2] = c / l; } return m;
}
