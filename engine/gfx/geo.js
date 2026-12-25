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

const V = (x, y, z) => new THREE.Vector3(x, y, z);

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
    this.st.push(this.m);
    const q = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s));
    this.m = this.m.clone().multiply(q); this.nm.getNormalMatrix(this.m); return this;
  }
  pop() { this.m = this.st.pop(); this.nm.getNormalMatrix(this.m); return this; }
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
  patch(o, a, b, seg = 9, uo = [0, 0]) {
    const la = Math.hypot(...a), lb = Math.hypot(...b), na = Math.max(1, Math.ceil(la / seg)), nb = Math.max(1, Math.ceil(lb / seg));
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], k = this.s.u, st = this.p.length / 3;
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const s = i / na, t = j / nb; this.v(o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t, ...n, uo[0] + s * la * k, uo[1] + t * lb * k); }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = st + j * (na + 1) + i; this.i.push(q, q + 1, q + na + 2, q, q + na + 2, q + na + 1); }
    return this;
  }
  // a four-cornered patch, corners going round anticlockwise as seen from its front
  quad(a, b, c, d, seg = 99) {
    const n = cross(sub(b, a), sub(d, a)), la = len(sub(b, a)), lb = len(sub(d, a)), k = this.s.u, na = Math.max(1, Math.ceil(la / seg)), nb = Math.max(1, Math.ceil(lb / seg)), st = this.p.length / 3;
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const s = i / na, t = j / nb, q = [0, 1, 2].map(e => (a[e] * (1 - s) + b[e] * s) * (1 - t) + (d[e] * (1 - s) + c[e] * s) * t); this.v(...q, ...n, s * la * k, t * lb * k); }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = st + j * (na + 1) + i; this.i.push(q, q + 1, q + na + 2, q, q + na + 2, q + na + 1); }
    return this;
  }
  // box with chamfered edges, centred
  box(w, h, d, bv = .012, seg = 9) {
    const x = w / 2, y = h / 2, z = d / 2, b = Math.min(bv, x * .45, y * .45, z * .45), X = x - b, Y = y - b, Z = z - b;
    const F = (o, a, c) => this.patch(o, a, c, seg, [this._r(), this._r()]);
    F([-X, -Y, z], [2 * X, 0, 0], [0, 2 * Y, 0]); F([X, -Y, -z], [-2 * X, 0, 0], [0, 2 * Y, 0]); F([x, -Y, Z], [0, 0, -2 * Z], [0, 2 * Y, 0]);
    F([-x, -Y, -Z], [0, 0, 2 * Z], [0, 2 * Y, 0]); F([-X, y, Z], [2 * X, 0, 0], [0, 0, -2 * Z]); F([-X, -y, -Z], [2 * X, 0, 0], [0, 0, 2 * Z]);
    if (b < .004 || Math.max(w, h, d) < .13) return this;
    const H = [x, y, z], I = [X, Y, Z];
    for (let c = 0; c < 3; c++) { const A = (c + 1) % 3, B = (c + 2) % 3; for (const s1 of [1, -1]) for (const s2 of [1, -1]) { // the 12 edges
      const p = [0, 0, 0], q = [0, 0, 0], e = [0, 0, 0]; p[A] = s1 * H[A]; p[B] = s2 * I[B]; p[c] = -I[c]; q[A] = s1 * I[A]; q[B] = s2 * H[B]; q[c] = -I[c]; e[c] = 2 * I[c];
      const f = s1 * s2 > 0, o = f ? p : q, r = f ? q : p; this.patch(o, [r[0] - o[0], r[1] - o[1], r[2] - o[2]], e, seg); } }
    if (b > .02) for (const a of [1, -1]) for (const c of [1, -1]) for (const e of [1, -1]) { const n = [a, c, e], t = [this.v(a * x, c * Y, e * Z, ...n, 0, 0), this.v(a * X, c * y, e * Z, ...n, .1, 0), this.v(a * X, c * Y, e * z, ...n, 0, .1)]; if (a * c * e > 0) this.i.push(...t); else this.i.push(t[0], t[2], t[1]); }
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
    const st = this.p.length / 3, m = pts.length, a0 = o.a0 || 0, a1 = o.a1 || Math.PI * 2; let ln = 0;
    for (let j = 0; j < m; j++) {
      if (j) ln += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
      const p = pts[Math.max(0, j - 1)], q = pts[Math.min(m - 1, j + 1)]; let nr = q[1] - p[1], ny = -(q[0] - p[0]); const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, c = Math.cos(a), s = Math.sin(a), r = pts[j][0]; this.v(c * r, pts[j][1], -s * r, c * nr, ny, -s * nr, i / n * Math.max(.2, Math.PI * 2 * (o.ur ?? pts[m >> 1][0])) * this.s.u, ln * this.s.u, o.col?.(i / n, j / (m - 1), i, j)); }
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
    const P = pts.map(p => V(...p)), m = P.length, st = this.p.length / 3, T = V(), S = V(), U = V(); let up = V(0, 1, 0), ln = 0;
    for (let j = 0; j < m; j++) {
      const a = P[o.closed ? (j - 1 + m) % m : Math.max(0, j - 1)], b = P[o.closed ? (j + 1) % m : Math.min(m - 1, j + 1)]; T.subVectors(b, a).normalize();
      if (Math.abs(T.dot(up)) > .98) up = Math.abs(T.y) > .9 ? V(1, 0, 0) : V(0, 1, 0); S.crossVectors(T, up).normalize(); U.crossVectors(S, T).normalize(); up.copy(U);
      if (j) ln += P[j].distanceTo(P[j - 1]); const R = typeof r === 'function' ? r(j / (m - 1)) : r;
      for (let i = 0; i <= n; i++) { const g = i / n * Math.PI * 2, c = Math.cos(g), s = Math.sin(g), x = S.x * c + U.x * s, y = S.y * c + U.y * s, z = S.z * c + U.z * s; this.v(P[j].x + x * R, P[j].y + y * R, P[j].z + z * R, x, y, z, i / n * (o.ur ?? .2), ln * this.s.u, o.col?.(j / (m - 1), i / n)); }
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const q = st + j * (n + 1) + i; this.i.push(q, q + n + 2, q + 1, q, q + n + 1, q + n + 2); }
    return this;
  }
  // any surface from a function of (u,v); both adds the back face
  surf(fn, nu, nv, o = {}) {
    const k = this.s.u, L = o.size || [1, 1], pts = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(fn(i / nu, j / nv));
    const at = (i, j) => pts[j * (nu + 1) + i], wrap = o.wrap, N = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = at(wrap ? (i - 1 + nu) % nu : Math.max(0, i - 1), j), b = at(wrap ? (i + 1) % nu : Math.min(nu, i + 1), j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(nv, j + 1));
      const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1; N.push(n.map(v => v / l)); }
    for (const sg of o.both === false ? [1] : [1, -1]) {
      const st = this.p.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i, j), n = N[j * (nu + 1) + i], h = sg < 0 ? (o.thick ?? .006) : 0; this.v(p[0] - n[0] * h, p[1] - n[1] * h, p[2] - n[2] * h, n[0] * sg, n[1] * sg, n[2] * sg, i / nu * L[0] * k, j / nv * L[1] * k, o.col?.(i / nu, j / nv, sg)); }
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
    const st = this.p.length / 3, n = g.p.length / 3, a = this._v; for (let i = 0; i < n; i++) { a.set(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]).applyMatrix4(this.m); this.p.push(a.x, a.y, a.z); a.set(g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]).applyMatrix3(this.nm).normalize(); this.n.push(a.x, a.y, a.z); this.t.push(g.t[i * 2], g.t[i * 2 + 1]); for (let e = 0; e < 4; e++) { this.c.push(g.c[i * 4 + e] * (tint && e < 3 ? tint[e] : 1)); this.f.push(g.f[i * 4 + e]); } }
    for (const q of g.i) this.i.push(q + st); return this;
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
  for (let i = 0, o = 0, q = 0; i < n; i++, o += 4, q += 3) {
    a[o] = t(N[q]); a[o + 1] = t(N[q + 1]); a[o + 2] = t(N[q + 2]); c[o] = b(sq(C[o] / 2) * 255); c[o + 1] = b(sq(C[o + 1] / 2) * 255); c[o + 2] = b(sq(C[o + 2] / 2) * 255);
    c[o + 3] = b(C[o + 3] * 255); f[o] = F[o]; f[o + 1] = F[o + 1] ? b(sq(F[o + 1] / 16) * 255) : 0; f[o + 2] = b((F[o + 2] * .5 + .5) * 255); f[o + 3] = b(F[o + 3] * 255);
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
