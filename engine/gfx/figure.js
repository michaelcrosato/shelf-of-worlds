// What people are made of: the bones, a small modelling tool for bodies that bend, and the parts everybody has (head, eyes, ears, neck, hands).
// Hair is in hair.js, clothes in wardrobe.js, faces and swinging things are moved by motion.js, and people.js puts it all together.
// Every part is made once for each level of detail and then copied into each kind of outfit, so a new outfit costs next to nothing.
import * as THREE from 'three';
import { LAYER } from './geo.js';
const PI = Math.PI, { sin, cos, max, min, abs, hypot, atan2, sqrt, exp, sign, round } = Math;

// name, parent, resting place
export const BONES = [['root', -1, 0, 0, 0], ['hips', 0, 0, .90, 0], ['spine', 1, 0, 1.02, 0], ['chest', 2, 0, 1.18, 0], ['neck', 3, 0, 1.36, -.005], ['head', 4, 0, 1.43, 0], ['armL', 3, .172, 1.31, 0], ['foreL', 6, .222, 1.065, -.012], ['handL', 7, .250, .84, .025], ['armR', 3, -.172, 1.31, 0], ['foreR', 9, -.222, 1.065, -.012],
  ['handR', 10, -.250, .84, .025], ['thighL', 1, .085, .88, 0], ['shinL', 12, .095, .49, .015], ['footL', 13, .095, .09, -.015], ['thighR', 1, -.085, .88, 0], ['shinR', 15, -.095, .49, .015], ['footR', 16, -.095, .09, -.015], ['tail1', 3, .03, 1.37, -.10], ['tail2', 18, .035, 1.20, -.165], ['tail3', 19, .04, 1.02, -.19]];
export const B = Object.fromEntries(BONES.map((b, i) => [b[0], i])), NB = BONES.length;
// small bones: the face, fingers, toes, loose hair, hems, and switches for glasses, lines and freckles. Only near people work these out
export const X0 = 28, SMALL = ['skull', 'jaw', 'lip', 'corner', 'cheek', 'nose', 'eyeL', 'eyeR', 'lidU', 'lidD', 'browL', 'browR', 'fingL', 'tipL', 'idxL', 'idtL', 'thumbL', 'fingR', 'tipR', 'idxR', 'idtR', 'thumbR', 'toeL', 'toeR', 'hair1', 'hair2', 'hemFL', 'hemFR', 'hemBL', 'hemBR', 'glass', 'lines', 'freck'];
SMALL.forEach((n, i) => { B[n] = X0 + i; });
// far people share one shape for everybody, and these switch its pieces on and off (they take the places of the small bones)
export const FARS = ['skirt', 'long', 'bun', 'dome', 'brim', 'pack', 'puff', 'coat']; FARS.forEach((n, i) => { B['f_' + n] = X0 + i; });
export const COLS = (X0 + SMALL.length) * 3;
// clothes colours by number, so that people can share a body. fore and shin: bare or covered, for far people
export const PART = { skin: 1, top: 2, trim: 3, pants: 4, hair: 5, shoe: 6, accent: 7, glow: 8, eye: 9, brow: 10, fore: 11, shin: 12, cap: 13, gown: 14 };
const SURF = ['plastic', 'fabric', 'rubber', 'panel', 'wood'], PLOOK = { skin: [0, .10], top: [1, -.05], trim: [1, -.05], pants: [1, 0], hair: [0, .06], shoe: [0, .06], accent: [1, 0], glow: [1, 0], eye: [0, -.32], brow: [0, .1], fore: [0, .1], shin: [0, .1], cap: [1, 0], gown: [1, 0] };

export const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), sm = (v, a = 0, b = 1) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t, bell = (d, s) => exp(-d * d / (s * s)), hash = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export const wave = (x, y, z) => sin(x * 1.7 + 1.3 * sin(y * 1.1 + z)) * .5 + sin(y * 2.3 + 1.7 * sin(z * 1.3 + x * .7)) * .3 + sin(z * 2.9 + x * 1.9) * .2;
export const lin = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// ---- the modelling tool: everything is a bent sheet of cells
const one = {}; export const on = b => one[b] ??= (w => () => w)([[B[b], 1]]);
// along a limb: bones change over at the given heights. list: [bone, y, softness, bone, y, softness, bone]
export const chain = (...L) => { const n = L.length, id = []; for (let i = 0; i < n; i += 3) id.push(B[L[i]]); return (x, y) => { const W = []; let left = 1; for (let i = 0; i < id.length - 1; i++) { const h = L[i * 3 + 1], s = L[i * 3 + 2], k = sm(h - y, -s, s), v = left * (1 - k); if (v > .004) W.push([id[i], v]); left *= k;
  if (left < .004) return W; } W.push([id[id.length - 1], left]); return W; }; };
export class Shape {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.f = []; this.b = []; this.w = []; this.k = []; this.i = []; }
  corner(x, y, z, nx, ny, nz, u, v, s, tint, ao, W) {
    const L = PLOOK[s.part], c = s.c, a = typeof tint === 'number', id = this.k.length; this.p.push(x, y, z); this.n.push(nx, ny, nz); this.t.push(u, v); const r = (c ? c[0] : 1) * (a ? tint : tint[0]), g = (c ? c[1] : 1) * (a ? tint : tint[1]), b = (c ? c[2] : 1) * (a ? tint : tint[2]); this.c.push(r, g, b, ao);
      this.f.push(s.l !== undefined ? SURF.indexOf(s.l) : L ? L[0] : 0, s.g || 0, (L ? L[1] : 0) + (s.r || 0), s.m || 0); this.k.push(PART[s.part] || 0);
    let sum = 0; W = W.length > 4 ? W.slice().sort((q, e) => e[1] - q[1]).slice(0, 4) : W; for (const q of W) sum += q[1]; for (let i = 0; i < 4; i++) { this.b.push(W[i] ? W[i][0] : 0); this.w.push(W[i] ? W[i][1] / sum : 0); } return id;
  }
  // us, vs: how many cells, or the list of places. at(u, v, i, j) gives a point.
  // o: styles [{ part, c, l, g, r, m }] with cell(i, j) to pick one (less than 0 leaves a hole); tint, ao, bones as functions of (x, y, z, u, v); wrap; flip; uv [across, along]
  grid(us, vs, at, o = {}) {
    if (typeof us === 'number') us = lin(us); if (typeof vs === 'number') vs = lin(vs); const U = us.length, V = vs.length, P = new Float32Array(U * V * 3), N = new Float32Array(U * V * 3), T = o.uv || [1, 1], fl = o.flip ? -1 : 1, styles = o.styles || [o]; let q = 0;
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = at(us[i], vs[j], i, j); P[q++] = a[0]; P[q++] = a[1]; P[q++] = a[2]; }
    const same = (a, b) => abs(P[a * 3] - P[b * 3]) + abs(P[a * 3 + 1] - P[b * 3 + 1]) + abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-5;
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { // smooth normals, looking past corners that sit on each other
      const e = j * U + i; let i0 = i, i1 = i, j0 = j, j1 = j; for (let k = 0; k < 3; k++) { if (i0 > 0) i0--; else if (o.wrap) i0 = U - 2; else break; if (!same(j * U + i0, e)) break; } for (let k = 0; k < 3; k++) { if (i1 < U - 1) i1++; else if (o.wrap) i1 = 1; else break; if (!same(j * U + i1, e)) break;
        } while (j0 > 0) { j0--; if (!same(j0 * U + i, e)) break; } while (j1 < V - 1) { j1++; if (!same(j1 * U + i, e)) break; }
      const a = (j * U + i0) * 3, b = (j * U + i1) * 3, c = (j0 * U + i) * 3, d = (j1 * U + i) * 3; let x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], X = P[d] - P[c], Y = P[d + 1] - P[c + 1], Z = P[d + 2] - P[c + 2];
      if (abs(x) + abs(y) + abs(z) < 1e-5) { const jj = j < V / 2 ? min(V - 1, j + 1) : max(0, j - 1), A = (jj * U + i0) * 3, D = (jj * U + i1) * 3; x = P[D] - P[A]; y = P[D + 1] - P[A + 1]; z = P[D + 2] - P[A + 2]; }
      let nx = y * Z - z * Y, ny = z * X - x * Z, nz = x * Y - y * X; const l = (hypot(nx, ny, nz) || 1) * fl; N[e * 3] = nx / l; N[e * 3 + 1] = ny / l; N[e * 3 + 2] = nz / l; }
    const ids = styles.map(() => new Int32Array(U * V).fill(-1)), bones = o.bones || (() => [[0, 1]]), get = (i, j, s) => { const e = j * U + i, I = ids[s]; if (I[e] >= 0) return I[e]; const x = P[e * 3], y = P[e * 3 + 1], z = P[e * 3 + 2], u = us[i], v = vs[j], S = styles[s];
      return I[e] = this.corner(x, y, z, N[e * 3], N[e * 3 + 1], N[e * 3 + 2], u * T[0], v * T[1], S, (S.tint || o.tint)?.(x, y, z, u, v, i, j) ?? 1, o.ao ? o.ao(x, y, z, u, v, i, j) : 1, bones(x, y, z, u, v)); };
    for (let j = 0; j < V - 1; j++) for (let i = 0; i < U - 1; i++) { const s = o.cell ? o.cell(i, j) : 0; if (s < 0) continue; const e = j * U + i, ab = same(e, e + 1), cd = same(e + U, e + U + 1), ad = same(e, e + U), bc = same(e + 1, e + U + 1); if (ab && cd || ad && bc) continue;
      const a = get(i, j, s), b = get(i + 1, j, s), c = get(i + 1, j + 1, s), d = get(i, j + 1, s), I = this.i; if (fl > 0) { if (!ab && !bc) I.push(a, b, c); if (!cd && !ad) I.push(a, c, d); else if (ab) I.push(a, c, d); } else { if (!ab && !bc) I.push(a, c, b); if (!cd && !ad) I.push(a, d, c); else if (ab) I.push(a, d, c); } }
    const lat = { on(u, v, off = 0) { let i = 0, j = 0; while (i < U - 2 && us[i + 1] < u) i++; while (j < V - 2 && vs[j + 1] < v) j++; const s = clamp((u - us[i]) / (us[i + 1] - us[i] || 1)), t = clamp((v - vs[j]) / (vs[j + 1] - vs[j] || 1)), e = j * U + i, r = [0, 0, 0], n = [0, 0, 0]; for (let k = 0; k < 3;
      k++) { const g = A => mix(mix(A[e * 3 + k], A[e * 3 + 3 + k], s), mix(A[(e + U) * 3 + k], A[(e + U) * 3 + 3 + k], s), t); r[k] = g(P); n[k] = g(N); } const l = hypot(...n) || 1; return [r[0] + n[0] / l * off, r[1] + n[1] / l * off, r[2] + n[2] / l * off]; }, bones, o };
    return lat;
  }
  // a piece laid on a sheet: pockets, bands, buttons, prints. h how thick; its edges turn down to the cloth
  patch(lat, u0, u1, v0, v1, nu, nv, h, o = {}) { const eu = (u1 - u0) * (o.edge ?? .06), ev = (v1 - v0) * (o.edge ?? .06), us = h ? [u0, u0 + eu, ...lin(nu, u0 + eu * 2, u1 - eu * 2).slice(1, -1), u1 - eu, u1] : lin(nu, u0, u1), vs = h ? [v0, v0 + ev, ...lin(nv, v0 + ev * 2, v1 - ev * 2).slice(1, -1), v1 - ev, v1] : lin(nv, v0,
    v1), U = us.length - 1, V = vs.length - 1; return this.grid(us, vs, (u, v, i, j) => { const q = o.shape ? o.shape((u - u0) / (u1 - u0), (v - v0) / (v1 - v0)) : null; return lat.on(q ? mix(u0, u1, q[0]) : u, q ? mix(v0, v1, q[1]) : v, h ? i === 0 || j === 0 || i === U || j === V ? -.003 : h : o.off ?? .002); }, { bones: lat.bones, uv: lat.o.uv, flip: lat.o.flip, ...o }); }
  // a tube of n sides through pts, rad [r | [rx, rz]] at each. o.side: which way its first side looks
  tube(pts, rad, n, o = {}) {
    const m = pts.length, F = []; let sx = o.side || [1, 0, 0]; for (let j = 0; j < m; j++) { const a = pts[max(0, j - 1)], b = pts[min(m - 1, j + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...t) || 1; for (let e = 0; e < 3; e++) t[e] /= l;
      const d = sx[0] * t[0] + sx[1] * t[1] + sx[2] * t[2], s = [sx[0] - t[0] * d, sx[1] - t[1] * d, sx[2] - t[2] * d], k = hypot(...s) || 1; for (let e = 0; e < 3; e++) s[e] /= k; sx = s; F.push([s, [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]]]); }
    return this.grid(n, lin(m - 1), (u, v, i, j) => { const a = (u + (o.turn || 0)) * PI * 2, r = rad[j], rx = r.length ? r[0] : r, rz = r.length ? r[1] : r, k = o.bump ? o.bump(u, v, j) : 1, x = cos(a) * rx * k, z = sin(a) * rz * k, [s, q] = F[j], p = pts[j]; return [p[0] + s[0] * x + q[0] * z, p[1] + s[1] * x + q[1] * z, p[2] + s[2] * x + q[2] * z]; }, { wrap: true, flip: true, ...o });
  }
  // a turned shape round an upright line: list of [radius, height]
  lathe(c, pts, n, o = {}) { return this.grid(n, lin(pts.length - 1), (u, v, i, j) => { const a = u * PI * 2, r = pts[j][0]; return [c[0] + sin(a) * r * (o.sx || 1), c[1] + pts[j][1], c[2] + cos(a) * r * (o.sz || 1)]; }, { wrap: true, ...o }); }
  ball(c, r, n, m, o = {}) { const R = r.length ? r : [r, r, r]; return this.grid(n, m, (u, v) => { const a = u * PI * 2, e = (v - .5) * PI, k = cos(e); return [c[0] + sin(a) * k * R[0], c[1] + sin(e) * R[1], c[2] + cos(a) * k * R[2]]; }, { wrap: true, ...o }); }
  pack() {
    const n = this.k.length, a = new Int8Array(n * 4), c = new Uint8Array(n * 4), f = new Uint8Array(n * 4), b = v => max(0, min(255, round(v))); for (let i = 0; i < n; i++) { const q = i * 4; for (let e = 0; e < 3; e++) { a[q + e] = round(this.n[i * 3 + e] * 127); c[q + e] = b(sqrt(max(0, this.c[q + e]) / 2) * 255);
      } c[q + 3] = b(this.c[q + 3] * 255); f[q] = this.f[q]; f[q + 1] = b(sqrt(this.f[q + 1] / 16) * 255); f[q + 2] = b((this.f[q + 2] * .5 + .5) * 255); f[q + 3] = b(this.f[q + 3] * 255); }
    return { n, p: new Float32Array(this.p), a, t: new Float32Array(this.t), c, f, b: new Uint8Array(this.b), w: new Uint8Array(this.w.map(v => round(v * 255))), k: new Uint8Array(this.k), i: this.i.slice() };
  }
}
// parts already made, for as long as the page is open
const MADE = new Map(); export const made = (key, make) => { let s = MADE.get(key); if (!s) { const g = new Shape(); make(g); MADE.set(key, s = g.pack()); } return s; };
// several parts as one shape for the graphics card, ready for up to `count` people
export function weld(parts, count) {
  let n = 0, m = 0; for (const s of parts) { n += s.n; m += s.i.length; } const P = new Float32Array(n * 3), A = new Int8Array(n * 4), T = new Float32Array(n * 2), C = new Uint8Array(n * 4), F = new Uint8Array(n * 4), Bn = new Uint8Array(n * 4), W = new Uint8Array(n * 4), K = new Uint8Array(n),
    I = new (n > 65535 ? Uint32Array : Uint16Array)(m), lay = SURF.map(s => LAYER[s] ?? LAYER.fabric ?? 0); let v = 0, q = 0;
  for (const s of parts) { P.set(s.p, v * 3); A.set(s.a, v * 4); T.set(s.t, v * 2); C.set(s.c, v * 4); F.set(s.f, v * 4); Bn.set(s.b, v * 4); W.set(s.w, v * 4); K.set(s.k, v); for (let i = 0; i < s.n; i++) F[(v + i) * 4] = lay[s.f[i * 4]]; for (let i = 0; i < s.i.length; i++) I[q++] = s.i[i] + v; v += s.n; }
  const g = new THREE.InstancedBufferGeometry(), at = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm)); at('position', P, 3); at('normal', A, 4, true); at('uv', T, 2); at('aCol', C, 4, true); at('aFx', F, 4, true); at('aBone', Bn, 4, true); at('aWeight', W, 4, true); at('aPart', K, 1); g.setIndex(new THREE.BufferAttribute(I, 1));
  const r = new THREE.InstancedBufferAttribute(new Float32Array(count), 1); r.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRow', r); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g;
}

// ---- the head. A smooth blend of simple masses, felt for from its middle, so that rows and columns can crowd together on the face
export const SK = [0, 1.588, -.014], SR = [.106, .117, .122]; // the round of the skull: hair and hats sit on it
export const MY = 1.4895, EYE = [.0415, 1.5545, .0755, .0250]; // the line of the mouth; the eyes: across, up, forward, size
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, ell = (x, y, z, a, b, c, r, s, t) => { x = (x - a) / r; y = (y - b) / s; z = (z - c) / t; return (sqrt(x * x + y * y + z * z) - 1) * min(r, s, t); };
const HC = [0, 1.55, -.006]; // the middle it is felt from
function face(x, y, z) {
  const X = abs(x); let d = ell(x, y, z, SK[0], SK[1], SK[2], SR[0], SR[1], SR[2]); d = smin(d, ell(X, y, z, 0, 1.500, .018, .083, .070, .081), .055); // skull, jaw
  d = smin(d, ell(X, y, z, .046, 1.517, .062, .036, .032, .034), .030); d = smin(d, ell(X, y, z, 0, 1.489, .076, .046, .030, .031), .030); d = smin(d, ell(x, y, z, 0, 1.450, .068, .030, .023, .029), .030); // cheeks, mouth, chin
  d = smin(d, ell(X, y, z, .040, 1.594, .080, .040, .015, .026), .026); // brow
  const e = ell(X, y, z, EYE[0], EYE[1], .104, .0265, .0225, .0150); d = -smin(-d, e, .014); // sockets
  const t = clamp((1.572 - y) / .046), nz = .097 + .034 * t - .004 * t * t, nr = .0095 + .0075 * t; let q = hypot(x, max(0, y - 1.572, 1.526 - y), z - nz + .004) - nr; q = smin(q, ell(X, y, z, .0135, 1.5215, .1105, .0105, .0090, .0120), .010); q = smin(q, ell(x, y, z, 0, 1.5225, .1255, .0145, .0125, .0125), .008); return smin(d, q, .014); // nose: ridge, wings, tip
}
const feel = (dx, dy, dz) => { let r = .165; for (let k = 0; k < 16; k++) { const d = face(HC[0] + dx * r, HC[1] + dy * r, HC[2] + dz * r); r -= d * .92; if (d < 3e-4) break; } return r; };
// push a point out of the head by at least h
export const outside = (p, h) => { const x = p[0] - HC[0], y = p[1] - HC[1], z = p[2] - HC[2], l = hypot(x, y, z), r = feel(x / l, y / l, z / l) + h; return l > r ? p : [HC[0] + x / l * r, HC[1] + y / l * r, HC[2] + z / l * r]; };
// where hair starts: how far down it reaches (as an angle on the skull) at each bearing, 0 the front
export const hairline = a => { a = abs(a); return a < .62 ? .335 - .05 * sm(a, .2, .62) : a < 1.05 ? mix(.285, -.02, sm(a, .62, 1.05)) : a < 1.32 ? mix(-.02, -.20, sm(a, 1.05, 1.18)) : a < 1.9 ? mix(-.20, -.06, sm(a, 1.28, 1.42)) - .62 * sm(a, 1.62, 1.95) : mix(-.68, -.86, sm(a, 1.9, 2.5)); };
function headBones(x, y, z) {
  const X = abs(x), fr = sm(z, -.02, .06), n = .92 * bell(x, .021) * sm(y, 1.500, 1.514) * sm(1.585 - y, 0, .03) * sm(z, .088, .112), c = .85 * exp(-((X - .031) ** 2 + (y - MY) ** 2 * 1.4) / 2.3e-4) * fr, k = .75 * exp(-((X - .062) ** 2 + (y - 1.515) ** 2) / 8e-4) * fr * (1 - c); let f = n + c + k; const s = f > .96 ? .96 / f : 1; f *= s;
  const dn = MY - y, li = (y > MY + 2.4 * x * x + .0002 ? 0 : sm(1 - X / (.0345 + dn * 1.6), 0, .55) * fr * (1 - sm(dn, .055, .085))), ja = sm(1.530 - y, 0, .045) * mix(.55, 1, fr), r = 1 - f; return [[B.skull, r * (1 - li) * (1 - ja)], [B.jaw, r * (1 - li) * ja], [B.lip, r * li], [B.nose, n * s], [B.corner, c * s], [B.cheek, k * s]].filter(q => q[1] > .01);
}
// q: 0 the player, 1 near, 2 middle. bare: no hair over it. plain: nobody with this head ever has glasses, lines or freckles
export function head(g, q, bare, plain) {
  const cols = [44, 30, 18][q], k = .60, us = lin(cols), az = u => { const s = u * 2 - 1; return PI * (s - k * sin(PI * s) / PI); }, D = PI / 180, M = -30.9;
  const rows = [[90, 72, 56, 44, 34, 26, 20.5, 15.5, 11, 7, 2, -3, -7.5, -11, -14, -17, -20, -23, -26, -29, -32.5, -36, -40.5, -46, -53, -61, -72], [90, 66, 46, 33, 23.5, 16.5, 9.5, 2, -5.5, -11.5, -16.5, -21.5, -26, -29, -33.5, -40, -49, -60, -72], [90, 58, 35, 20, 8, -4, -12, -18, -25, -29, -34, -48, -68]][q];
  const el = (r, a) => { const e = rows[r], c = abs(a), cv = c < .33 ? (c / .33) ** 2 : bell(c - .33, .30); return (e + 2.6 * cv * bell(e - M, 9)) * D; };
  const cover = (x, y, z) => { if (bare) return false; const a = atan2((x - SK[0]) / SR[0], (z - SK[2]) / SR[2]), e = Math.asin(clamp((y - SK[1]) / hypot((x - SK[0]) / SR[0] * SR[1], y - SK[1], (z - SK[2]) / SR[2] * SR[1]), -1, 1)); return e > hairline(a) + (abs(a) > 1 && abs(a) < 1.65 ? .30 : .20); }, hid = [];
  g.grid(us, rows.map((_, i) => i), (u, v, i, j) => {
    const a = az(u), e = el(j, a), dx = sin(a) * cos(e), dy = sin(e), dz = cos(a) * cos(e), r = feel(dx, dy, dz); let x = HC[0] + dx * r, y = HC[1] + dy * r, z = HC[2] + dz * r; hid[j * us.length + i] = cover(x, y, z); return [x, y, z];
  }, { wrap: true, uv: [.8, .04], part: 'skin', bones: headBones,
    cell: (i, j) => { const n = us.length; return hid[j * n + i] && hid[j * n + i + 1] && hid[j * n + n + i] && hid[j * n + n + i + 1] ? -1 : 0; },
    tint: (x, y, z) => { const X = abs(x), b = .8 * exp(-((X - .060) ** 2 + (y - 1.512) ** 2) / 5.2e-4) * sm(z, 0, .05) + .45 * bell(X, .016) * bell(y - 1.521, .012) * sm(z, .10, .125), s = z > .05 ? .07 * exp(-((X - EYE[0]) ** 2 + (y - 1.566) ** 2 * 1.5) / 5e-4) : 0; return [(1 + .05 * b) * (1 - s), (1 - .25 * b) * (1 - s), (1 - .27 * b) * (1 - s * .9)]; },
    ao: (x, y, z) => mix(1, .45, sm(1.475 - y, 0, .05) * sm(.075 - z, 0, .06)) * (z > .05 ? 1 - .35 * exp(-((abs(x) - EYE[0]) ** 2 + (y - 1.572) ** 2) / 3e-4) : 1) });
  mouth(g, q); ears(g, q);
  eyes(g, q); if (q < 2 && !plain) marks(g, q);
}
// lips with a line between them. The line opens on teeth and dark as the lower lip goes down with the jaw
function mouth(g, q) {
  const R = [[.0070, .0002, 0], [.0038, .0030, 0], [.0007, .0016, 0], [.0002, .0002, .5], [-.0008, .0014, 1], [-.0050, .0036, 1], [-.0098, .0002, 1]], L = q === 2 ? [0, 2, 4, 6] : lin(6, 0, 6), W = .0315;
  g.grid([12, 8, 4][q], L.map((_, i) => i), (u, v) => { const t = (u - .5) * 2, x = t * W * (1 + .02 * v), [h, off] = R[L[v]], s = sqrt(max(0, 1 - t * t)), bow = L[v] === 0 ? 1 - .22 * bell(t, .16) - .15 * abs(t) : 1; return skinAt(x, MY + 2.4 * x * x + h * bow * (abs(h) < .001 ? 1 : s), .1, off * s + .0004);
    }, { flip: false, styles: [{ part: 'skin' }, { c: [.90, .87, .80], l: 'plastic', r: -.1 }, { c: [.13, .022, .025], l: 'plastic' }],
    cell: (i, j) => { const k = L[j]; return q === 2 ? j === 1 ? 2 : 0 : k === 2 ? 1 : k === 3 ? 2 : 0; }, tint: (x, y, z, u, v) => { const k = L[v]; return k === 2 && q < 2 || k === 3 || k === 4 && 0 ? 1 : k === 0 || k === 6 ? [.99, .83, .79] : k === 1 ? [.88, .60, .56] : k === 5 ? [.97, .69, .65] : [.80, .48, .45]; },
    bones: (x, y, z, u, v) => { const t = abs(u - .5) * 2, c = .85 * sm(t, .45, 1), l = (1 - c) * R[L[v]][2] * (1 - t * t * t); return [[B.corner, c], [B.lip, l], [B.skull, 1 - c - l]].filter(w => w[1] > .01); } });
}
function ears(g, q) {
  for (const s of [-1, 1]) g.grid([10, 7, 5][q], [6, 4, 2][q], (u, v) => { const a = u * PI * 2, e = (v - .5) * PI, k = cos(e); let y = -cos(a) * k, z = sin(a) * k, x = sin(e); const lobe = 1 - .28 * sm(-y, 0, 1); const dent = v > .5 ? bell(hypot(y + .1, z - .15), .62) * 1.35 * x : 0; x = x * .55 - dent * .60;
    return [s * (.1075 + x * .0145 + (z < 0 ? -z * .010 : 0)), 1.546 + y * .031 - z * .004, -.012 + z * .0205 * lobe - y * -.005]; }, { wrap: true, flip: s > 0, part: 'skin', bones: on('skull'), tint: (x, y, z, u, v) => v > .72 ? [.80, .52, .48] : [1.0, .84, .80] });
}
function eyes(g, q) {
  const [ex, ey, ez, R] = EYE, n = [12, 9, 7][q], D = PI / 180, W = { c: [.95, .94, .91], l: 'plastic', r: -.24 }, K = { c: [.012, .010, .012], l: 'plastic', r: -.34 }, iris = { part: 'eye' }, rim = { part: 'eye', c: [.35, .35, .35] };
  for (const s of [-1, 1]) {
    const A = q < 2 ? [0, 17, 17, 31, 31, 35, 35, 62, 92] : [0, 19, 19, 35, 35, 80], S = q < 2 ? [K, 0, iris, 0, rim, 0, W, W] : [K, 0, iris, 0, W], st = [K, iris, rim, W], turn = (x, y, z) => [s * ex + x, ey + y, ez + z];
    g.grid(n, A.map((_, i) => i), (u, v, i, j) => { const a = u * PI * 2, e = A[j] * D, r = R * (e < .62 && e > 0 ? 1 + .012 * cos(e) : 1); return turn(sin(a) * sin(e) * r, cos(a) * sin(e) * r, cos(e) * r);
      }, { wrap: true, flip: true, styles: st, cell: (i, j) => S[j] ? st.indexOf(S[j]) : -1, tint: (x, y, z) => y < ey ? 1.25 : .85 + .4 * sm(ey + .012 - y, 0, .012), bones: on(s > 0 ? 'eyeL' : 'eyeR'), ao: (x, y) => 1 - .45 * sm(y - ey, .002, .016) });
    if (q < 2) for (const [hx, hy, hr] of q ? [[-.0052, .0068, .0036]] : [[-.0052, .0068, .0036], [.0052, -.0058, .0018]]) g.grid(q ? 5 : 6, [0, 1], (u, v) => { const a = u * PI * 2, x = hx + sin(a) * hr * v, y = hy + cos(a) * hr * v; return turn(x, y, sqrt(R * R - x * x - y * y) + .0011);
      }, { wrap: true, flip: true, styles: [{ c: [1.9, 1.9, 1.9], g: .5, l: 'plastic' }], bones: on(s > 0 ? 'eyeL' : 'eyeR') }); // the light in the eye
    // lids: half shells that turn about the line through both eyes, so the corners of the eye stay put
    const lid = (b0, b1, bone, up, lash) => { const r = R + .0016, m = [8, 6, 4][q], us = lin(m), vs = q < 2 ? [0, 0, .10, .45, 1] : [0, .3, 1]; g.grid(us, vs.map((_, i) => i), (u, v, i, j) => { const c = -cos(u * PI), h = sin(u * PI), b = mix(b0, b1, vs[j]) * D,
      k = r + (j === 1 || q === 2 && !j ? .0010 : 0) - (j ? 0 : .0018) + (up ? .0008 : 0); return turn(c * (r + .001), sin(b) * h * k, cos(b) * h * k); }, { flip: !up, styles: [{ part: 'skin' }, { c: [.05, .03, .028], l: 'plastic' }], cell: (i, j) => j < (lash && q < 2 ? 2 : 0) ? 1 : 0, bones: on(bone), tint: (x, y, z, u, v) => up ? [.90, .76, .72] : [.98, .84, .80], ao: () => .92 }); };
    lid(33, 128, 'lidU', true, true); lid(-41, -118, 'lidD', false, false);
    // brows: a soft leaf of hair, thick by the nose
    const bn = [7, 5, 3][q]; g.grid(bn, q < 2 ? 3 : 1, (u, v) => { const x = mix(.0165, .0725, u), w = .0066 * (1 - u * .62) * sm(u, -.12, .10) + .0008, y = 1.5925 + .0115 * sin(u * 2.35) - .010 * u * u + (v - .5) * 2 * w, k = feel(...unit(x, y, .098 - u * .026)); const d = unit(x, y, .098 - u * .026);
      return [s * (HC[0] + d[0] * k), HC[1] + d[1] * k, HC[2] + d[2] * k + .0012 + .0042 * sin(v * PI) * (1 - u * .4)]; }, { flip: s < 0, part: 'brow', bones: on(s > 0 ? 'browL' : 'browR'), tint: (x, y, z, u, v) => .8 + .35 * v });
  }
}
const unit = (x, y, z) => { x -= HC[0]; y -= HC[1]; z -= HC[2]; const l = hypot(x, y, z); return [x / l, y / l, z / l]; }, skinAt = (x, y, z, off) => { const d = unit(x, y, z), r = feel(...d) + off; return [HC[0] + d[0] * r, HC[1] + d[1] * r, HC[2] + d[2] * r]; };
// lines of age, freckles and glasses: on everybody, folded away to nothing on those who have none
function marks(g, q) {
  const line = (pts, w) => { const P = pts.map(p => skinAt(p[0], p[1], .09, 0)); g.grid(P.length - 1, 2, (u, v, i, j) => { const p = P[i], b = P[min(P.length - 1, i + 1)], a = P[max(0, i - 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = hypot(tx, ty) || 1, h = w * sin(PI * mix(.12, .9, u)), s = (v - .5) * 2;
    return skinAt(p[0] - ty / l * h * s, p[1] + tx / l * h * s, p[2], j === 1 ? .0004 : .0012); }, { part: 'skin', bones: (x, y, z) => [[B.lines, 1]], tint: (x, y, z, u, v) => v === .5 ? [.58, .42, .38] : [.88, .78, .74] }); };
  for (const s of [-1, 1]) { line([[s * .022, 1.520], [s * .034, 1.505], [s * .039, 1.488]], .0022); line([[s * .070, 1.560], [s * .082, 1.566]], .0016); line([[s * .070, 1.552], [s * .083, 1.550]], .0016); line([[s * .030, 1.527], [s * .044, 1.524], [s * .056, 1.530]], .0016); } if (!q) for (const y of [1.618, 1.630]) line([[-.034, y], [-.012, y + .002], [.012, y + .002], [.034, y]], .0017);
  for (let i = 0; i < 16; i++) { const s = i & 1 ? 1 : -1, x = s * (.014 + .046 * hash(i)), y = 1.508 + .026 * hash(i + 40), r = .0011 + .0009 * hash(i + 9); g.grid(3, [0, 1], (u, v) => { const a = u * PI * 2; return skinAt(x + sin(a) * r * v, y + cos(a) * r * v, .1, .0007); }, { wrap: true, flip: true, part: 'skin', tint: () => [.70, .50, .42], bones: on('freck') }); }
  // glasses: two round rims, a bridge, and arms back to the ears
  const [ex, ey] = EYE, G = { c: [.05, .035, .03], l: 'plastic', r: -.25 }, n = q ? 10 : 14, z0 = .1115; for (const s of [-1, 1]) { g.grid(n, 3, (u, v) => { const a = u * PI * 2, b = v * PI * 2, r = .0300 + .0021 * cos(b);
    return [s * (ex + sin(a) * r * 1.04), ey - .001 + cos(a) * r * .94, z0 - .010 * ((ex + s * 0 + sin(a) * r) / .07) ** 2 * 1.4 + .0021 * sin(b)]; }, { wrap: true, flip: s > 0, styles: [G], bones: on('glass') });
    g.tube([[s * .072, ey + .004, .100], [s * .1055, ey + .006, .070], [s * .1115, ey + .006, .010], [s * .1125, ey - .004, -.022]], [.0020, .0022, .0020, .0016], 3, { styles: [G], bones: on('glass') }); }
  g.tube([[-.0125, ey + .003, z0 - .001], [0, ey + .008, z0 + .004], [.0125, ey + .003, z0 - .001]], [.0018, .0018, .0018], 3, { styles: [G], bones: on('glass') });
}
export function neck(g, q) { const Y = [[1.486, .046, .046, -.018], [1.455, .047, .047, -.017], [1.420, .046, .047, -.015], [1.385, .050, .051, -.013], [1.355, .070, .058, -.012], [1.325, .118, .070, -.010]]; g.grid([14, 10, 7][q], (q === 2 ? [0, 2, 4, 5] : lin(5, 0, 5)), (u, v) => { const [y, rx, rz, z] = Y[v], a = u * PI * 2;
  return [sin(a) * rx, y - .012 * cos(a) * (v < 2 ? 1 : 0) - (v === 5 ? .02 * max(0, cos(a)) : 0), z + cos(a) * rz]; }, { wrap: true, flip: true, part: 'skin', bones: chain('head', 1.452, .035, 'neck', 1.370, .03, 'chest'), ao: (x, y, z) => mix(.5, 1, sm(1.475 - y, .01, .09)), tint: () => [1, .95, .93] }); }

// ---- hands. Fingers point down and the palm looks in at the leg; they close about the front to back line, so what is held lies along it
export function hands(g, q, glove) {
  const f = glove ? .0026 : 0, part = glove ? 'accent' : 'skin', tint = glove ? () => 1 : (x, y) => y < .775 ? [1.0, .90, .87] : 1;
  for (const s of [-1, 1]) { const e = s > 0 ? 'L' : 'R', X = x => s * x, bn = { palm: (x, y) => { const k = sm(y, .848, .872); return k > .01 ? [[B['hand' + e], 1 - k], [B['fore' + e], k]] : [[B['hand' + e], 1]]; } }, fin = (a, b, y1) => (x, y) => { const k = sm(y1 + .004 - y, 0, .010), p = sm(y, .764, .776); return [[B['hand' + e], p], [B[a + e], (1 - p) * (1 - k)], [B[b + e], (1 - p) * k]]; };
    if (q === 2) { g.tube([[X(.2485), .872, .0235], [X(.2510), .835, .026], [X(.2530), .785, .031], [X(.2520), .735, .032], [X(.2480), .700, .031]], [[.019, .021], [.018, .027], [.016, .037], [.013, .033], [.004, .014]], 6, { part, tint, turn: .083, bones: (x, y) => y < .765 ? y < .72 ? [[B['tip' + e], 1]] : [[B['fing' + e],
      1]] : bn.palm(x, y) }); g.tube([[X(.246), .825, .050], [X(.238), .782, .078]], [.013, .008], 3, { part, tint, bones: on('thumb' + e) }); continue; }
    g.tube([[X(.2480), .885, .0225], [X(.2490), .855, .0245], [X(.2510), .830, .0275], [X(.2535), .800, .0300], [X(.2540), .774, .0310], [X(.2535), .762, .0310]], [[.0185 + f, .0215 + f], [.0180 + f, .0225 + f], [.0190 + f, .0320 + f], [.0165 + f, .0380 + f], [.0135 + f, .0385 + f], [.0080, .0330]], q ? 7 : 9, { part, tint, bones: bn.palm });
    const n = q ? 4 : 5; [[.0295, .063, .0098, 'idx', 'idt'], [.0100, .071, .0101, 'fing', 'tip'], [-.0095, .066, .0098, 'fing', 'tip'], [-.0280, .053, .0088, 'fing', 'tip']].forEach(([z, l, r, a, b], i) => { const y0 = .775 - abs(z) * .16, zz = .031 + z, sp = z * .10, y1 = y0 - l * .52, P = q ? [0, .52, .90, 1] : [0, .30, .52,
      .80, .96, 1.02], Rr = q ? [1.04, 1.0, .86, .35] : [1.02, .96, 1.03, .92, .60, .05]; g.tube(P.map(t => [X(.2535 - .0045 * t * t), y0 - l * t, zz + sp * t]), Rr.map(k => r * k + f), n, { part, turn: .5 / n, bones: fin(a, b, y1), tint, side: [s, 0, 0] }); });
    const T = q ? [0, .45, .9, 1] : [0, .3, .55, .85, 1]; g.tube(T.map(t => [X(.2470 - .0125 * t), .828 - .050 * t, .049 + .030 * sin(t * 1.35)]), (q ? [1.1, 1.0, .85, .3] : [1.15, 1.0, 1.02, .85, .2]).map(k => .0118 * k + f), n, { part, tint, bones: (x, y, z) => { const k = sm(z, .046, .058); return [[B['hand' + e], 1 - k], [B['thumb' + e], k]]; } });
    if (glove) g.tube([[X(.2465), .902, .0215], [X(.2470), .896, .0216], [X(.2480), .868, .0230], [X(.2483), .862, .0235]], [[.030, .032], [.034, .036], [.032, .034], [.024, .026]], q ? 7 : 10, { part, bones: on('fore' + e), tint: () => .8 }); }
}
