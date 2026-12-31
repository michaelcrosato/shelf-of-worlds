// The modelling kit. Every code-drawn shape in every world is made with Geo: boxes, turned shapes, tubes, lofts, cloth.
//
//   const g = new Geo();
//   g.set({ l: 'brick', c: [.6, .3, .25], u: .5 });      // surface name, colour, texture repeats a metre
//   g.push(x, y, z, turn).box(2, 1, .3).pop();            // push/pop move the pen; boxes are centred on it
//   scene.add(new THREE.Mesh(g.geometry(), R.surface()));
//
// Colours are linear (0..1, up to 2 for a bright tint). Glow is light given off, 0 to 16.
import '../fast.js';
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), NIL = [0, 0], NIL1 = [1, 1], BH = new Float64Array(3), BI = new Float64Array(3), BP = new Float64Array(3), BQ = new Float64Array(3);
// a place seen from another: what Matrix4.compose, Euler and multiply do, number for number, but with nothing made anew on the way. A world does this some ten thousand times while it opens
function moved(a, x, y, z, ry, rx, rz, sx, sy, sz) {
  const M = new THREE.Matrix4(), o = M.elements, c1 = Math.cos(rx / 2), c2 = Math.cos(ry / 2), c3 = Math.cos(rz / 2), s1 = Math.sin(rx / 2), s2 = Math.sin(ry / 2), s3 = Math.sin(rz / 2), qx = s1 * c2 * c3 + c1 * s2 * s3, qy = c1 * s2 * c3 - s1 * c2 * s3, qz = c1 * c2 * s3 - s1 * s2 * c3, qw = c1 * c2 * c3 + s1 * s2 * s3;
  const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2, b11 = (1 - (yy + zz)) * sx, b21 = (xy + wz) * sx, b31 = (xz - wy) * sx, b12 = (xy - wz) * sy, b22 = (1 - (xx + zz)) * sy, b32 = (yz + wx) * sy, b13 = (xz + wy) * sz, b23 = (yz - wx) * sz, b33 = (1 - (xx + yy)) * sz;
  for (let i = 0; i < 4; i++) { const p = a[i], q = a[i + 4], r = a[i + 8], s = a[i + 12]; o[i] = p * b11 + q * b21 + r * b31 + s * 0; o[i + 4] = p * b12 + q * b22 + r * b32 + s * 0; o[i + 8] = p * b13 + q * b23 + r * b33 + s * 0; o[i + 12] = p * x + q * y + r * z + s * 1; } return M;
}
// cosines and sines all the way round, for one ring after another. how: the two ways a turned shape and a tube have always counted
let TURN = new Float64Array(130), TN = -1, T0 = 0, T1 = 0, TH = false; function turned(n, a0, a1, how = false) {
  if (n === TN && a0 === T0 && a1 === T1 && how === TH) return TURN; if (TURN.length < n * 2 + 2) TURN = new Float64Array(n * 2 + 2); for (let i = 0; i <= n; i++) { const a = how ? i / n * Math.PI * 2 : a0 + (a1 - a0) * i / n; TURN[i * 2] = Math.cos(a); TURN[i * 2 + 1] = Math.sin(a); } TN = n; T0 = a0; T1 = a1; TH = how; return TURN;
}
// how normals turn with it: the inverse, turned over (Matrix3.getNormalMatrix)
function upright(o, m) {
  const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10], t11 = i * e - f * h, t12 = f * g - i * d, t13 = h * d - e * g, det = a * t11 + b * t12 + c * t13; if (det === 0) { o.fill(0); return; } const k = 1 / det;
  o[0] = t11 * k; o[3] = (c * h - i * b) * k; o[6] = (f * b - c * e) * k; o[1] = t12 * k; o[4] = (i * a - c * g) * k; o[7] = (c * d - f * a) * k; o[2] = t13 * k; o[5] = (b * g - h * a) * k; o[8] = (e * a - b * d) * k;
}

// Surface names -> layers of the texture array. A world picks its own list with useSurfaces() before it builds anything.
export const LAYER = {};
export function useSurfaces(names) {
  for (const k in LAYER) delete LAYER[k];
  names.forEach((n, i) => { LAYER[n] = i; });
  LAYER.list = names.slice();
  return LAYER;
}

export class Geo {
  constructor(seed = 1) {
    this.p = []; this.n = []; this.t = []; this.c = []; this.f = []; this.i = [];
    this.m = new THREE.Matrix4(); this.st = []; this.nm = new THREE.Matrix3();
    this.s = { l: 0, c: [1, 1, 1], a: 1, g: 0, r: 0, m: 0, u: .5 };
    this.seed = seed; this._v = V(0, 0, 0);
  }
  // l surface, c colour, a own shading (0 dark..1), g glow, r rougher(+) or shinier(-), m metal, u texture repeats a metre
  set(o) {
    Object.assign(this.s, { g: 0, r: 0, m: 0, a: 1 }, o);
    if (typeof o.l === 'string') { const k = LAYER[o.l]; if (k === undefined) throw new Error('surface not in this world\'s list: ' + o.l); this.s.l = k; }
    return this;
  }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    this.st.push(this.m); const many = typeof s === 'object'; this.m = moved(this.m.elements, x, y, z, ry, rx, rz, many ? s[0] : s, many ? s[1] : s, many ? s[2] : s); upright(this.nm.elements, this.m.elements); return this;
  }
  pop() { this.m = this.st.pop(); upright(this.nm.elements, this.m.elements); return this; }
  v(x, y, z, nx, ny, nz, u, w, col, ao) {
    const e = this.m.elements, k = this.nm.elements, X = k[0] * nx + k[3] * ny + k[6] * nz, Y = k[1] * nx + k[4] * ny + k[7] * nz, Z = k[2] * nx + k[5] * ny + k[8] * nz, l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1), s = this.s, c = col || s.c;
    this.n.push(X * l, Y * l, Z * l); this.t.push(u, w); this.c.push(c[0], c[1], c[2], ao ?? c[3] ?? s.a); this.f.push(s.l, s.g, s.r, s.m);
    return this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]) / 3 - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  _r() { this.seed = (this.seed || 1) * 16807 % 2147483647; return (this.seed % 997) / 997; }
  rnd(a = 0, b = 1) { return a + (b - a) * this._r(); }
  pick(a) { return a[Math.min(a.length - 1, Math.floor(this._r() * a.length))]; }

  // flat patch: origin o, edges a and b (normal = a x b), split into cells no larger than seg
  patch(o, a, b, seg = 9, uo = NIL) { return this._flat(o[0], o[1], o[2], a[0], a[1], a[2], b[0], b[1], b[2], seg, uo[0], uo[1]); }
  // the same with every number by itself. A flat patch has one normal and one colour, so both are worked out once and not for each corner
  _flat(ox, oy, oz, ax, ay, az, bx, by, bz, seg, u0, u1) {
    const la = Math.sqrt(ax * ax + ay * ay + az * az), lb = Math.sqrt(bx * bx + by * by + bz * bz), na = Math.max(1, Math.ceil(la / seg)), nb = Math.max(1, Math.ceil(lb / seg)), nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, st = this.p.length / 3, S = this.s, w = S.u, c = S.c, c3 = c[3] ?? S.a, { p, n, t, c: C, f } = this, I = this.i;
    const e = this.m.elements, k = this.nm.elements, e0 = e[0], e1 = e[1], e2 = e[2], e4 = e[4], e5 = e[5], e6 = e[6], e8 = e[8], e9 = e[9], e10 = e[10], e12 = e[12], e13 = e[13], e14 = e[14], X = k[0] * nx + k[3] * ny + k[6] * nz, Y = k[1] * nx + k[4] * ny + k[7] * nz, Z = k[2] * nx + k[5] * ny + k[8] * nz, l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1), N0 = X * l, N1 = Y * l, N2 = Z * l;
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const q = i / na, r = j / nb, x = ox + ax * q + bx * r, y = oy + ay * q + by * r, z = oz + az * q + bz * r; n.push(N0, N1, N2); t.push(u0 + q * la * w, u1 + r * lb * w); C.push(c[0], c[1], c[2], c3); f.push(S.l, S.g, S.r, S.m); p.push(e0 * x + e4 * y + e8 * z + e12, e1 * x + e5 * y + e9 * z + e13, e2 * x + e6 * y + e10 * z + e14); }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = st + j * (na + 1) + i; I.push(q, q + 1, q + na + 2, q, q + na + 2, q + na + 1); }
    return this;
  }
  // a four-cornered patch, corners going round anticlockwise as seen from its front
  quad(a, b, c, d, seg = 99) {
    const n = cross(sub(b, a), sub(d, a)), la = len(sub(b, a)), lb = len(sub(d, a)), k = this.s.u, na = Math.max(1, Math.ceil(la / seg)), nb = Math.max(1, Math.ceil(lb / seg)), st = this.p.length / 3;
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const s = i / na, t = j / nb, o = 1 - s, r = 1 - t; this.v((a[0] * o + b[0] * s) * r + (d[0] * o + c[0] * s) * t, (a[1] * o + b[1] * s) * r + (d[1] * o + c[1] * s) * t, (a[2] * o + b[2] * s) * r + (d[2] * o + c[2] * s) * t, n[0], n[1], n[2], s * la * k, t * lb * k); }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = st + j * (na + 1) + i; this.i.push(q, q + 1, q + na + 2, q, q + na + 2, q + na + 1); }
    return this;
  }
  // box with chamfered edges, centred
  box(w, h, d, bv = .012, seg = 9) {
    const x = w / 2, y = h / 2, z = d / 2, b = Math.min(bv, x * .45, y * .45, z * .45), X = x - b, Y = y - b, Z = z - b;
    this._flat(-X, -Y, z, 2 * X, 0, 0, 0, 2 * Y, 0, seg, this._r(), this._r()); this._flat(X, -Y, -z, -2 * X, 0, 0, 0, 2 * Y, 0, seg, this._r(), this._r()); this._flat(x, -Y, Z, 0, 0, -2 * Z, 0, 2 * Y, 0, seg, this._r(), this._r());
    this._flat(-x, -Y, -Z, 0, 0, 2 * Z, 0, 2 * Y, 0, seg, this._r(), this._r()); this._flat(-X, y, Z, 2 * X, 0, 0, 0, 0, -2 * Z, seg, this._r(), this._r()); this._flat(-X, -y, -Z, 2 * X, 0, 0, 0, 0, 2 * Z, seg, this._r(), this._r());
    if (b < .004 || Math.max(w, h, d) < .13) return this;
    const H = BH, I = BI, p = BP, q = BQ; H[0] = x; H[1] = y; H[2] = z; I[0] = X; I[1] = Y; I[2] = Z;
    for (let c = 0; c < 3; c++) { const A = (c + 1) % 3, B = (c + 2) % 3; for (let s1 = 1; s1 > -2; s1 -= 2) for (let s2 = 1; s2 > -2; s2 -= 2) { // the 12 edges
      p[A] = s1 * H[A]; p[B] = s2 * I[B]; p[c] = -I[c]; q[A] = s1 * I[A]; q[B] = s2 * H[B]; q[c] = -I[c];
      const f = s1 * s2 > 0, o = f ? p : q, r = f ? q : p, L = 2 * I[c]; this._flat(o[0], o[1], o[2], r[0] - o[0], r[1] - o[1], r[2] - o[2], c === 0 ? L : 0, c === 1 ? L : 0, c === 2 ? L : 0, seg, 0, 0); } }
    if (b > .02) for (let a = 1; a > -2; a -= 2) for (let c = 1; c > -2; c -= 2) for (let e = 1; e > -2; e -= 2) { const t0 = this.v(a * x, c * Y, e * Z, a, c, e, 0, 0), t1 = this.v(a * X, c * y, e * Z, a, c, e, .1, 0), t2 = this.v(a * X, c * Y, e * z, a, c, e, 0, .1); if (a * c * e > 0) this.i.push(t0, t1, t2); else this.i.push(t0, t2, t1); }
    return this;
  }
  // a plain box standing on the pen, sides only where asked: for big simple masses
  block(w, h, d, o = {}) {
    const x = w / 2, z = d / 2, seg = o.seg || 99, u = [this._r(), this._r()];
    if (o.f !== false) this.patch([-x, 0, z], [w, 0, 0], [0, h, 0], seg, u); if (o.b !== false) this.patch([x, 0, -z], [-w, 0, 0], [0, h, 0], seg, u);
    if (o.r !== false) this.patch([x, 0, z], [0, 0, -d], [0, h, 0], seg, u); if (o.l !== false) this.patch([-x, 0, -z], [0, 0, d], [0, h, 0], seg, u);
    if (o.t !== false) this.patch([-x, h, z], [w, 0, 0], [0, 0, -d], seg, u); return this;
  }
  // rings: list of [radius, y]; a turned shape around y
  lathe(pts, n = 16, o = {}) {
    if (!o.col && !o.a1 && !o.keep) { let R = 0; for (const p of pts) R = Math.max(R, p[0]); n = R < .035 ? Math.min(n, 7) : R < .09 ? Math.min(n, 10) : R < .16 ? Math.min(n, 14) : n; }
    const st = this.p.length / 3, m = pts.length, a0 = o.a0 || 0, a1 = o.a1 || Math.PI * 2, wide = Math.max(.2, Math.PI * 2 * (o.ur ?? pts[m >> 1][0])), uu = this.s.u, col = o.col, CS = turned(n, a0, a1); let ln = 0;
    for (let j = 0; j < m; j++) {
      if (j) ln += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
      const p = pts[Math.max(0, j - 1)], q = pts[Math.min(m - 1, j + 1)]; let nr = q[1] - p[1], ny = -(q[0] - p[0]); const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      const r = pts[j][0], y = pts[j][1]; for (let i = 0; i <= n; i++) { const c = CS[i * 2], s = CS[i * 2 + 1]; this.v(c * r, y, -s * r, c * nr, ny, -s * nr, i / n * wide * uu, ln * uu, col?.(i / n, j / (m - 1), i, j)); }
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const q = st + j * (n + 1) + i; this.i.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); }
    return this;
  }
  cyl(r0, r1, h, n = 12, caps = 3) {
    const b = Math.min(.01, h * .2, r0 * .3, r1 * .3), P = [];
    if (caps & 1) P.push([.0001, 0], [r0 - b, 0], [r0 - b, 0], [r0, b], [r0, b]); else P.push([r0, 0]);
    if (caps & 2) P.push([r1, h - b], [r1, h - b], [r1 - b, h], [r1 - b, h], [.0001, h]); else P.push([r1, h]);
    return this.lathe(P, n);
  }
  sphere(r, n = 10, m = 7, sy = 1, col) { const P = []; for (let j = 0; j <= m; j++) { const a = -Math.PI / 2 + Math.PI * j / m; P.push([Math.max(.0001, Math.cos(a) * r), Math.sin(a) * r * sy]); } return this.lathe(P, n, { col, ur: r }); }
  tube(pts, r, n = 6, o = {}) {
    if (typeof r === 'number' && !o.keep) n = r < .009 ? Math.min(n, 3) : r < .016 ? Math.min(n, 4) : r < .03 ? Math.min(n, 5) : n;
    const P = pts.map(p => V(...p)), m = P.length, st = this.p.length / 3, T = V(), S = V(), U = V(), CS = turned(n, 0, Math.PI * 2, true); let up = V(0, 1, 0), ln = 0;
    for (let j = 0; j < m; j++) {
      const a = P[o.closed ? (j - 1 + m) % m : Math.max(0, j - 1)], b = P[o.closed ? (j + 1) % m : Math.min(m - 1, j + 1)]; T.subVectors(b, a).normalize();
      if (Math.abs(T.dot(up)) > .98) up = Math.abs(T.y) > .9 ? V(1, 0, 0) : V(0, 1, 0); S.crossVectors(T, up).normalize(); U.crossVectors(S, T).normalize(); up.copy(U);
      if (j) ln += P[j].distanceTo(P[j - 1]); const R = typeof r === 'function' ? r(j / (m - 1)) : r;
      for (let i = 0; i <= n; i++) { const c = CS[i * 2], s = CS[i * 2 + 1], x = S.x * c + U.x * s, y = S.y * c + U.y * s, z = S.z * c + U.z * s; this.v(P[j].x + x * R, P[j].y + y * R, P[j].z + z * R, x, y, z, i / n * (o.ur ?? .2), ln * this.s.u, o.col?.(j / (m - 1), i / n)); }
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const q = st + j * (n + 1) + i; this.i.push(q, q + n + 2, q + 1, q, q + n + 1, q + n + 2); }
    return this;
  }
  // any surface from a function of (u,v); both adds the back face
  surf(fn, nu, nv, o = {}) {
    const k = this.s.u, L = o.size || NIL1, wrap = o.wrap, w = nu + 1, all = w * (nv + 1) * 3, P = new Float64Array(all), N = new Float64Array(all), col = o.col; for (let j = 0, q = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv); P[q++] = p[0]; P[q++] = p[1]; P[q++] = p[2]; }
    for (let j = 0, q = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, q += 3) {
      const a = (j * w + (wrap ? (i - 1 + nu) % nu : i > 0 ? i - 1 : 0)) * 3, b = (j * w + (wrap ? (i + 1) % nu : i < nu ? i + 1 : nu)) * 3, c = ((j > 0 ? j - 1 : 0) * w + i) * 3, d = ((j < nv ? j + 1 : nv) * w + i) * 3;
      const x0 = P[b] - P[a], x1 = P[b + 1] - P[a + 1], x2 = P[b + 2] - P[a + 2], y0 = P[d] - P[c], y1 = P[d + 1] - P[c + 1], y2 = P[d + 2] - P[c + 2], n0 = x1 * y2 - x2 * y1, n1 = x2 * y0 - x0 * y2, n2 = x0 * y1 - x1 * y0, l = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2) || 1; N[q] = n0 / l; N[q + 1] = n1 / l; N[q + 2] = n2 / l; }
    for (let sg = 1; sg > (o.both === false ? 0 : -2); sg -= 2) {
      const st = this.p.length / 3, h = sg < 0 ? (o.thick ?? .006) : 0;
      for (let j = 0, q = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, q += 3) { const n0 = N[q], n1 = N[q + 1], n2 = N[q + 2]; this.v(P[q] - n0 * h, P[q + 1] - n1 * h, P[q + 2] - n2 * h, n0 * sg, n1 * sg, n2 * sg, i / nu * L[0] * k, j / nv * L[1] * k, col?.(i / nu, j / nv, sg)); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = st + j * (nu + 1) + i; if (sg > 0) this.i.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); else this.i.push(q, q + nu + 2, q + 1, q, q + nu + 1, q + nu + 2); }
    }
    return this;
  }
  // a flat outline [[x,y]..] (anticlockwise) pushed along z from 0 to d: gables, cut-outs, letters, hulls seen from the side
  extrude(shape, d, o = {}) {
    const holes = o.holes || [], F = THREE.ShapeUtils.triangulateShape(shape.map(p => new THREE.Vector2(...p)), holes.map(h => h.map(p => new THREE.Vector2(...p)))), all = [shape, ...holes].flat(), k = this.s.u;
    for (const s of o.back === false ? [1] : [1, 0]) { const st = this.p.length / 3; for (const p of all) this.v(p[0], p[1], s ? d : 0, 0, 0, s ? 1 : -1, p[0] * k, p[1] * k); for (const t of F) if (s) this.i.push(st + t[0], st + t[1], st + t[2]); else this.i.push(st + t[0], st + t[2], st + t[1]); }
    if (o.sides !== false) [shape, ...holes].forEach(q => { let ln = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; this.patch([a[0], a[1], d], [0, 0, -d], [b[0] - a[0], b[1] - a[1], 0], 99, [0, ln * k]); ln += l; } });
    return this;
  }
  // skin a row of closed rings (each the same number of [x,y,z] points, going anticlockwise seen from the front end)
  loft(rings, o = {}) {
    const n = rings[0].length, m = rings.length; const at = (i, j) => rings[j][(i % n + n) % n];
    this.surf((u, v) => at(Math.round(u * n), Math.round(v * (m - 1))), n, m - 1, { both: false, wrap: true, ...o });
    for (const e of o.caps === false ? [] : [0, m - 1]) { const r = rings[e], c = [0, 1, 2].map(a => r.reduce((s, p) => s + p[a], 0) / n), d = sub(rings[e ? m - 1 : 0][0], rings[e ? m - 2 : 1][0]), nn = r.reduce((s, p, i) => { const q = cross(sub(p, c), sub(r[(i + 1) % n], c)); return [s[0] + q[0], s[1] + q[1], s[2] + q[2]]; }, [0, 0, 0]), fl = dot(nn, d) < 0, N = fl ? nn.map(v => -v) : nn, st = this.p.length / 3; this.v(...c, ...N, 0, 0); for (const p of r) this.v(...p, ...N, (p[0] - c[0]) * this.s.u, (p[1] - c[1]) * this.s.u); for (let i = 0; i < n; i++) { const a = st + 1 + i, b = st + 1 + (i + 1) % n; if (fl) this.i.push(st, b, a); else this.i.push(st, a, b); } }
    return this;
  }
  // copy another kit's shape in at the pen
  add(g, tint) {
    const st = this.p.length / 3, n = g.p.length / 3, e = this.m.elements, k = this.nm.elements, { p, n: N, t: T, c: C, f: F } = this, P = g.p, Q = g.n, U = g.t, D = g.c, G = g.f, t0 = tint ? tint[0] : 1, t1 = tint ? tint[1] : 1, t2 = tint ? tint[2] : 1, I = this.i, J = g.i;
    for (let i = 0, o = 0, q = 0; i < n; i++, o += 3, q += 4) {
      const x = P[o], y = P[o + 1], z = P[o + 2], w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]), a = Q[o], b = Q[o + 1], c = Q[o + 2], X = k[0] * a + k[3] * b + k[6] * c, Y = k[1] * a + k[4] * b + k[7] * c, Z = k[2] * a + k[5] * b + k[8] * c, l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1);
      p.push((e[0] * x + e[4] * y + e[8] * z + e[12]) * w, (e[1] * x + e[5] * y + e[9] * z + e[13]) * w, (e[2] * x + e[6] * y + e[10] * z + e[14]) * w); N.push(X * l, Y * l, Z * l); T.push(U[i * 2], U[i * 2 + 1]); C.push(D[q] * t0, D[q + 1] * t1, D[q + 2] * t2, D[q + 3] * 1); F.push(G[q], G[q + 1], G[q + 2], G[q + 3]); }
    for (let i = 0; i < J.length; i++) I.push(J[i] + st); return this;
  }
  // stretch everything drawn so far
  scale(x, y, z) { for (let i = 0; i < this.p.length; i += 3) { this.p[i] *= x; this.p[i + 1] *= y; this.p[i + 2] *= z; } return this; }
  get tris() { return this.i.length / 3; }
  // packed for the graphics card: 32 bytes a corner
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    packLook(g, n, this.n, this.t, this.c, this.f);
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); ball(g); return g;
  }
}
// normals, texture coordinates, colours and looks in bytes; the shaders undo this (DECODE in glsl.js)
export function packLook(g, n, N, T, C, F) {
  const a = new Int8Array(n * 4), c = new Uint8Array(n * 4), f = new Uint8Array(n * 4), sq = Math.sqrt, b = v => v > 0 ? v < 255 ? v + .5 | 0 : 255 : 0, t = v => v > 1 ? 127 : v < -1 ? -127 : Math.round(v * 127);
  // most corners have the look of the one before them, and many its normal too, so those are only copied
  let n0 = NaN, n1 = NaN, n2 = NaN, c0 = NaN, c1 = NaN, c2 = NaN, c3 = NaN, f1 = NaN, f2 = NaN, f3 = NaN; for (let i = 0, o = 0, q = 0; i < n; i++, o += 4, q += 3) {
    const x = N[q], y = N[q + 1], z = N[q + 2]; if (x === n0 && y === n1 && z === n2) { a[o] = a[o - 4]; a[o + 1] = a[o - 3]; a[o + 2] = a[o - 2]; } else { a[o] = t(n0 = x); a[o + 1] = t(n1 = y); a[o + 2] = t(n2 = z); }
    const r = C[o], s = C[o + 1], u = C[o + 2]; if (r === c0 && s === c1 && u === c2) { c[o] = c[o - 4]; c[o + 1] = c[o - 3]; c[o + 2] = c[o - 2]; } else { c[o] = b(sq((c0 = r) / 2) * 255); c[o + 1] = b(sq((c1 = s) / 2) * 255); c[o + 2] = b(sq((c2 = u) / 2) * 255); } c[o + 3] = C[o + 3] === c3 ? c[o - 1] : b((c3 = C[o + 3]) * 255);
    f[o] = F[o]; const g1 = F[o + 1], g2 = F[o + 2], g3 = F[o + 3]; if (g1 === f1 && g2 === f2 && g3 === f3) { f[o + 1] = f[o - 3]; f[o + 2] = f[o - 2]; f[o + 3] = f[o - 1]; } else { f[o + 1] = (f1 = g1) ? b(sq(g1 / 16) * 255) : 0; f[o + 2] = b(((f2 = g2) * .5 + .5) * 255); f[o + 3] = b((f3 = g3) * 255); }
  }
  g.setAttribute('normal', new THREE.BufferAttribute(a, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(T), 2)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aFx', new THREE.BufferAttribute(f, 4, true));
}
// the ball a shape fits in, for telling what is out of view
export function ball(g) {
  const P = g.attributes.position.array, S = g.boundingSphere ||= new THREE.Sphere(), c = S.center; let x0 = 1 / 0, y0 = 1 / 0, z0 = 1 / 0, x1 = -1 / 0, y1 = -1 / 0, z1 = -1 / 0, r = 0; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  if (!(x1 >= x0)) { c.set(0, 0, 0); S.radius = 0; return S; } c.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); for (let i = 0; i < P.length; i += 3) { const x = P[i] - c.x, y = P[i + 1] - c.y, z = P[i + 2] - c.z, d = x * x + y * y + z * z; if (d > r) r = d; } S.radius = Math.sqrt(r); return S;
}
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a);
export const mul = (c, k) => c.map(v => v * k), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const curve = (pts, n, closed = false) => new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed).getPoints(n).map(p => [p.x, p.y, p.z]);
export const sag = (a, b, s, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - s * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; });
// a repeatable run of numbers
export const random = (seed = 1) => { let s = seed; const R = (a = 0, b = 1) => { s = s * 16807 % 2147483647; return a + (b - a) * (s % 99991) / 99991; }; R.pick = a => a[Math.min(a.length - 1, Math.floor(R() * a.length))]; for (let i = 0; i < 4; i++) R(); return R; };

// one-line lettering: strokes on a 4 x 6 grid, drawn for these worlds
export const FONT = { A: '06 02 20 42 46|04 44', B: '03 33 42 41 30 00 06 36 45 44 33', C: '41 30 10 01 05 16 36 45', D: '00 30 41 45 36 06 00', E: '40 00 06 46|03 33', F: '40 00 06|03 33', G: '41 30 10 01 05 16 36 45 43 23', H: '00 06|40 46|03 43', I: '20 26', J: '40 45 36 16 05', K: '00 06|40 03 46', L: '00 06 46', M: '06 00 23 40 46', N: '06 00 46 40', O: '10 01 05 16 36 45 41 30 10', P: '06 00 30 41 42 33 03', Q: '10 01 05 16 36 45 41 30 10|24 46', R: '06 00 30 41 42 33 03|23 46', S: '41 30 10 01 02 13 33 44 45 36 16 05', T: '00 40|20 26', U: '00 05 16 36 45 40', V: '00 26 40', W: '00 16 23 36 40', X: '00 46|40 06', Y: '00 23 40|23 26', Z: '00 40 06 46',
  0: '10 01 05 16 36 45 41 30 10', 1: '11 20 26', 2: '01 10 30 41 42 06 46', 3: '00 40 23 33 44 45 36 16 05', 4: '30 04 44|30 36', 5: '40 00 03 33 44 45 36 16 05', 6: '40 10 01 05 16 36 45 44 33 13 04', 7: '00 40 16', 8: '10 01 02 13 33 44 45 36 16 05 04 13|33 42 41 30 10', 9: '42 33 13 02 01 10 30 41 45 36 16 05', '&': '46 12 11 20 31 04 05 16 26 44', '-': '13 33', "'": '20 21', '.': '26 26.1', ' ': '' };
export function strokes(text) { // -> {w, lines:[[[x,y]..]]}: height 1, y up
  let x = 0; const out = [];
  for (const ch of text) { const f = FONT[ch] ?? '', nar = ch === 'I' || ch === '1' || ch === "'" || ch === '.'; for (const s of f.split('|')) if (s) out.push(s.split(' ').map(q => [x + (+q[0] - (nar ? 2 : 0) + (ch === '1' ? .6 : 0)) / 6, 1 - parseFloat(q.slice(1)) / 6])); x += (ch === ' ' ? 2.6 : nar ? 1.5 : 5.5) / 6; }
  return { w: x - 1.5 / 6, lines: out };
}
// soften the corners of a stroke
export const round = (line, k = .3) => { if (line.length < 3) return line; const o = [line[0]], closed = line[0][0] === line.at(-1)[0] && line[0][1] === line.at(-1)[1], L = closed ? [...line, line[1]] : line; if (closed) o.pop(); for (let i = 1; i < L.length - 1; i++) { const a = L[i - 1], b = L[i], c = L[i + 1], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), d = Math.min(k * .4, la * .45, lc * .45), p = [b[0] + (a[0] - b[0]) * d / la, b[1] + (a[1] - b[1]) * d / la], q = [b[0] + (c[0] - b[0]) * d / lc, b[1] + (c[1] - b[1]) * d / lc]; for (const t of [0, .33, .66, 1]) o.push([p[0] * (1 - t) ** 2 + 2 * b[0] * t * (1 - t) + q[0] * t * t, p[1] * (1 - t) ** 2 + 2 * b[1] * t * (1 - t) + q[1] * t * t]); } o.push(closed ? o[0] : line.at(-1)); return o; };

// cut a merged shape into pieces on a grid of the ground, so what is out of view is not drawn. cell: [x, z] in metres, 0 = no cut that way
export function chunk(g, cell = [16, 16]) {
  const P = g.attributes.position.array, I = g.index.array, N = I.length / 3, at = new Map(), of = new Int32Array(N), size = [], cx = cell[0] ? 1 / cell[0] / 3 : 0, cz = cell[1] ? 1 / cell[1] / 3 : 0;
  for (let t = 0, i = 0; t < N; t++, i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, id = Math.floor((P[a] + P[b] + P[c]) * cx) * 65536 + Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) * cz); let k = at.get(id); if (k === undefined) { at.set(id, k = size.length); size.push(0); } of[t] = k; size[k] += 3; }
  const L = size.map(n => new Uint32Array(n)), n = new Int32Array(size.length); for (let t = 0, i = 0; t < N; t++, i += 3) { const k = of[t], l = L[k], q = n[k]; l[q] = I[i]; l[q + 1] = I[i + 1]; l[q + 2] = I[i + 2]; n[k] = q + 3; } return L.map(b => pickVerts(g, b));
}
let SEEN = new Int32Array(0); // where each corner went, with 0 for not yet. Kept from one call to the next, and put back to 0 after each
export function pickVerts(g, b) {
  const all = g.attributes.position.count; if (SEEN.length < all) SEEN = new Int32Array(all); const idx = new Uint32Array(b.length), from = new Uint32Array(Math.min(all, b.length)); let m = 0; for (let i = 0; i < b.length; i++) { const v = b[i]; let q = SEEN[v]; if (!q) { from[m] = v; SEEN[v] = q = ++m; } idx[i] = q - 1; } for (let i = 0; i < m; i++) SEEN[from[i]] = 0;
  const h = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], A = a.array, n = a.itemSize, o = new A.constructor(m * n); for (let q = 0, w = 0; q < m; q++) for (let e = 0, r = from[q] * n; e < n; e++) o[w++] = A[r++]; h.setAttribute(k, new THREE.BufferAttribute(o, n, a.normalized)); }
  h.setIndex(new THREE.BufferAttribute(m > 65535 ? idx : new Uint16Array(idx), 1)); ball(h); return h;
}
