// Sandstone. Every wall, butte and block takes its layers from one table of beds by height above the sea, so the bands run level through the whole country.
import { Geo, random } from '../../engine/gfx/geo.js';
import { ROCKS, ARCH, AT, noise, fbm, sm, mix, clamp, land, side, at } from './plan.js';
const { sin, cos, max, min, abs, hypot, PI, floor, sqrt, atan2 } = Math;

// ---- the beds: thin dark red ones low down, thick orange walls, pale bands between, a hard cream cap
const RED = [.64, .245, .145], ORANGE = [.84, .365, .195], DARK = [.44, .155, .105], SALMON = [.92, .475, .295], CREAM = [1.02, .74, .52], PALE = [1.06, .83, .62], WINE = [.38, .14, .115];
export const BEDS = (() => {
  const R = random(77), o = []; let y = -14; const add = (h, c, out) => { o.push({ y0: y, y1: y + h, c: c.map(v => v * R(.9, 1.1)), out }); y += h; };
  while (y < 9) add(R(.7, 1.9), R.pick([RED, DARK, RED, WINE]), R(-.55, .45)); add(1.3, CREAM, .75); add(.8, WINE, -.7);
  while (y < 21) add(R(3.2, 5.2), R.pick([ORANGE, ORANGE, SALMON]), R(-.15, .35)); add(.7, WINE, -.65); add(2.1, CREAM, .6); add(.9, RED, -.35);
  while (y < 39) add(R(4.2, 7.5), R.pick([ORANGE, SALMON, ORANGE]), R(-.2, .4)); add(.8, DARK, -.8); add(1.6, PALE, .8);
  while (y < 51) add(R(1.6, 3.6), R.pick([RED, ORANGE, DARK]), R(-.6, .5)); add(3.4, CREAM, .9); add(1.0, WINE, -.9); add(2.2, PALE, .5);
  while (y < 70) add(R(3.6, 6.4), R.pick([ORANGE, SALMON, RED]), R(-.3, .4)); add(1.1, WINE, -.9); add(2.6, CREAM, .9);
  while (y < 84) add(R(1.4, 3.6), R.pick([RED, ORANGE, DARK]), R(-.7, .5)); while (y < 190) add(R(3, 6), R.pick([CREAM, SALMON, ORANGE]), R(-.4, .8)); return o;
})();
// the same beds with the thin ones lumped together, for rock far off
const LUMPS = (() => { const o = []; for (const b of BEDS) { const p = o.at(-1), pale = b.c[0] > .98; if (p && !pale && !p.pale && p.y1 - p.y0 < 11 || p && b.y1 - b.y0 < 1.3) { const t = (b.y1 - b.y0) / (b.y1 - p.y0); p.c = p.c.map((v, i) => mix(v, b.c[i], t)); p.y1 = b.y1; } else o.push({ ...b, pale }); } return o; })();
const bedAt = y => { let a = 0, b = BEDS.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (BEDS[m].y0 <= y) a = m; else b = m - 1; } return BEDS[a]; };
export const bedColour = y => bedAt(y).c;
const U = .115; // texture repeats a metre on big walls

// one face of rock along a line on the ground. P: [[x, z]...], the outside on the left as you go (o.flip: on the right)
// o: { foot(x, z), top, style: 'block'|'slot', sp (metres between columns), seed, closed, rough, cap: 'centre'|metres inward, tall: how uneven the top is }
export function cliff(g, P, o) {
  const sg = o.flip ? -1 : 1, n = P.length, cl = o.closed, L = [0]; for (let i = 1; i < n + (cl ? 1 : 0); i++) L.push(L[i - 1] + hypot(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1])); const len = L.at(-1), R = random((o.seed || 1) * 131 + 7);
  const line = u => { if (cl) u = (u % len + len) % len; else u = clamp(u, 0, len); let i = 1; while (i < L.length - 1 && L[i] < u) i++; const t = (u - L[i - 1]) / (L[i] - L[i - 1] || 1), a = P[i - 1], b = P[i % n]; return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; };
  const nrm = u => { const e = 2.2, a = line(u - e), b = line(u + e), dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1; return [dz / l * sg, -dx / l * sg]; };
  const put = (p, N, c, ao, u) => g.v(p[0], p[1], p[2], N[0], N[1], N[2], u * U, p[1] * U, c, ao);
  // colour of the rock: its bed, a slow change along the wall, dark stains that run down from the ledges
  const tint = (u, y, b, dark) => { const v = .86 + .30 * noise(u * .045 + 9, y * .05), st = b.y1 - b.y0 > 2.4 ? sm((noise(u * .55 + 3, y * .022 + o.seed) - .60) / .16) * .42 : 0, k = v * (1 - st) * (1 - dark); return [b.c[0] * k, b.c[1] * k * (1 - .04 * st), b.c[2] * k * (1 + .25 * st)]; };
  const cross = (a, b, c) => { const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], q = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = hypot(...q) || 1; return q.map(v => v / l * -sg); };
  if (o.style === 'slot') { // smooth, water-worn, leaning in over the road
    const m = Math.round(len / (o.sp || 1.5)), rows = o.rows || 27, foot = i => { const u = len * i / m, p = line(u); return land(p[0], p[1]) - .6; }, top = u => o.top + 2.2 * (noise(u * .06, o.seed) - .5) * 2;
    const pos = (u, y, f, T) => { const [x, z] = line(u), N = nrm(u), h = clamp((y - f) / (T - f), 0, 1), e = min(1, min(u, len - u) / 20), up = sm((y - f - 1.2) / 3.5), b = bedAt(y);
      const lean = 2.5 * sm(h * 1.5) * (1 - .75 * sm((h - .72) / .28)) * (.45 + 1.0 * noise(u * .028 + o.seed, 2)), swirl = 1.25 * sin(y * .40 + u * .06 + 3 * noise(u * .035, y * .05 + o.seed)) + 2.4 * (noise(u * .075 + o.seed, y * .10) - .5), fl = .16 * sin(y * 2.3 + 5 * noise(u * .05, y * .06)) + .22 * b.out;
      const q = (lean + swirl * .8) * e * up + fl * up - .25 * (1 - up) - (1 - e) * 1.6 * h; return [x + N[0] * q, y, z + N[1] * q, q]; };
    const st = g.p.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= m; i++) { const u = len * i / m, f = foot(i), T = top(u), t = j / rows, y = mix(f, T, t), a = pos(u, y, f, T), b = pos(u + .7, y, f, T), c = pos(u, y + .5, f, T), N = cross(a, b, c), d2 = pos(u, min(T, y + 1.6), f, T)[3] + pos(u, max(f, y - 1.6), f, T)[3] - 2 * a[3], ao = clamp(.92 - max(0, d2) * .34, .35, 1) * mix(.62, 1, sm((y - f) / 5));
      // light bounces from wall to wall on its way down: the rock glows orange, most of all high up
      const k = tint(u, y, bedAt(y), 0), H = clamp((y - f) / (T - f), 0, 1), in2 = sm(min(u, len - u) / 14); g.s.g = in2 * (.10 + .55 * H ** 1.5) * (.55 + .9 * noise(u * .05 + 4, y * .06 + o.seed)); put(a, N, [k[0] * (1 + .16 * in2), k[1] * (1 + .10 * in2 * H), k[2] * (1 - .30 * in2)], ao, u); }
    g.s.g = 0; for (let j = 0; j < rows; j++) for (let i = 0; i < m; i++) { const q = st + j * (m + 1) + i; if (sg < 0) g.i.push(q, q + 1, q + m + 2, q, q + m + 2, q + m + 1); else g.i.push(q, q + m + 2, q + 1, q, q + m + 1, q + m + 2); }
    rim(m, i => { const u = len * i / m, f = foot(i), T = top(u), p = pos(u, T, f, T); return [p, nrm(u), u]; }); return g;
  }
  // blocky walls: upright joints cut the wall into columns, and each bed is its own step
  const K = []; { let u = 0; const lo = o.block?.[0] || 3.4, hi = o.block?.[1] || 9.5;
    while (u < len - .01) { let w = R(lo, hi) * (R(0, 1) < .25 ? .55 : 1); if (len - u - w < lo * .7) w = len - u; K.push({ u0: u, u1: u + w, o: R(-1, 1) * (o.rough ?? .9), s: R(0, 99), t: R(-1, 1), tier: [R(-1, 1), R(-1, 1), R(-1, 1), R(-1, 1)] }); u += w; } }
  const alc = o.alcove || [], pos = (u, y, k, b, T, f) => { const [x, z] = line(u), N = nrm(u), w = k.u1 - k.u0, t = (u - k.u0) / w, edge = min(t, 1 - t) * w, h = (y - f) / max(1, T - f);
    let q = k.o + k.tier[floor(y / 23) & 3] * .7 * (o.rough ?? .9) + b.out * (o.beds ?? 1) - .75 * (1 - sm(edge / .9)) ** 2 + (o.batter ?? 3.2) * ((1 - h) ** 1.6 - 1) - (o.steps ? o.steps.reduce((v, [e, w]) => v + (y < o.top * e + k.t * 1.2 ? 0 : w), 0) : 0) + 1.6 * (noise(u * .05 + o.seed * 3, y * .045) - .5) * 2 * (o.wave ?? 1);
    q -= .22 * (1 - sm((y - b.y0) / .4)) + .30 * (1 - sm((b.y1 - y) / .5)); for (const [au, ay, aw, ah, ad] of alc) { const e = 1 - ((u - au) / aw) ** 2 - (max(0, y - ay) / ah) ** 2 - (max(0, ay - y) / (ah * .55)) ** 2; if (e > 0) q -= ad * sqrt(e); } return [x + N[0] * q, y, z + N[1] * q, q]; };
  const tops = [];
  for (const k of K) {
    const w = k.u1 - k.u0, m = max(2, Math.round(w / (o.sp || 2.4)) + 1), T = o.top + k.t * (o.tall ?? 1.4), us = Array.from({ length: m + 1 }, (_, i) => { const t = i / m; return k.u0 + w * (t < .5 ? .5 * (2 * t) ** 1.35 : 1 - .5 * (2 - 2 * t) ** 1.35); }); let f = 1e9, last = null;
      for (const u of us) { const [x, z] = line(u); const N = nrm(u); f = min(f, o.foot(x, z) - 1.6, o.foot(x + N[0] * 3, z + N[1] * 3) - 1); }
    const N0 = nrm(us[0]), N1 = nrm(us[m]), flat = (a, b, c, d, N, col, ao) => { const st = g.p.length / 3; [a, b, c, d].forEach((p, i) => g.v(p[0], p[1], p[2], N[0], N[1], N[2], (p[0] + p[2]) * U, p[1] * U, col, ao[i])); if (sg < 0) g.i.push(st, st + 1, st + 2, st, st + 2, st + 3);
      else g.i.push(st, st + 2, st + 1, st, st + 3, st + 2); };
    for (const b of o.lumps ? LUMPS : BEDS) { if (b.y1 <= f || b.y0 >= T) continue; const y0 = max(b.y0, f), y1 = min(b.y1, T), r = max(1, Math.ceil((y1 - y0) / (o.rowh || 3.4))), st = g.p.length / 3, G = [];
      for (let j = 0; j <= r; j++) { const row = []; for (const u of us) { const y = mix(y0, y1, j / r), a = pos(u, y, k, b, T, f), B = pos(u + (u > k.u1 - .1 ? -.25 : .25), y, k, b, T, f), up = pos(u, y + (j === r ? -.25 : .25), k, b, T, f), N = cross(a, u > k.u1 - .1 ? [2 * a[0] - B[0], 2 * a[1] - B[1], 2 * a[2] - B[2]] : B, j === r ? [2 * a[0] - up[0], 2 * a[1] - up[1], 2 * a[2] - up[2]] : up), e = min(u - k.u0, k.u1 - u);
      let al = 0; for (const [au, ay, aw, ah] of alc) al = max(al, 1 - ((u - au) / aw) ** 2 - ((y - ay) / ah) ** 2); put(a, N, tint(u, y, b, 0), clamp((.55 + .45 * sm(e / .8)) * (b.out < -.4 ? .72 : 1) * (1 - .55 * max(0, al)), .25, 1), u); row.push(a); } G.push(row); }
      for (let j = 0; j < r; j++) for (let i = 0; i < m; i++) { const q = st + j * (m + 1) + i; if (sg < 0) g.i.push(q, q + 1, q + m + 2, q, q + m + 2, q + m + 1); else g.i.push(q, q + m + 2, q + 1, q, q + m + 1, q + m + 2); }
      // the cheeks of the block go back into the crack, and each step has a tread
      const back = (p, N) => [p[0] - N[0] * 4.2, p[1], p[2] - N[1] * 4.2], cb = b.c.map(v => v * .8);
        { const A = G[0][0], B = G[r][0], C = G[0][m], D = G[r][m]; flat(back(A, N0), A, B, back(B, N0), [-N0[1] * -sg, 0, N0[0] * -sg], cb, [.25, .7, .7, .25]); flat(C, back(C, N1), back(D, N1), D, [N1[1] * -sg, 0, -N1[0] * -sg], cb, [.7, .25, .25, .7]); }
      if (last) for (let i = 0; i < m; i++) { const A = last.row[i], B = last.row[i + 1], C = G[0][i + 1], D = G[0][i], up = A[3] + B[3] > C[3] + D[3], c = (up ? last.c : b.c).map(v => v * (up ? 1 : .6)); flat(A, B, C, D, [0, up ? 1 : -1, 0], c, up ? [1, 1, .6, .6] : [.35, .35, .7, .7]); } last = { row: G[r], c: b.c }; }
    const bt = bedAt(T - .01); us.forEach((u, i) => { if (i < m || !cl || k !== K.at(-1)) tops.push([pos(u, T, k, bt, T, f), nrm(u), u]); });
  }
  if (cl) tops.push(tops[0]); rim(tops.length - 1, i => tops[i]);
  // the top: in from the edge a little way, or right across to the middle
  function rim(m, edge) { const E = Array.from({ length: m + 1 }, (_, i) => edge(i)); let cx = 0, cz = 0; for (const [p] of E) { cx += p[0]; cz += p[2]; } cx /= m + 1; cz /= m + 1; const all = o.cap === 'centre', S = all ? [0, .06, .30, .62, 1] : [0, .08, .45, 1], st = g.p.length / 3;
    for (let j = 0; j < S.length; j++) for (let i = 0; i <= m; i++) { const [p, N] = E[i], s = S[j]; let x, y, z;
    if (all) { x = mix(p[0], cx, s); z = mix(p[2], cz, s); y = mix(p[1], o.top + (o.dome ?? 2.5), sm(s * 1.2)) + (j ? 1.6 * (noise(x * .13, z * .13) - .5) : 0); } else { const d = o.cap * s; x = p[0] - N[0] * d; z = p[2] - N[1] * d;
    y = mix(p[1], o.top - .8, sm(s)) + (j && j < S.length - 1 ? .8 * (noise(x * .2, z * .2) - .4) : 0) - (j === S.length - 1 ? .6 : 0); } const c = bedAt(o.top - .5).c, k = .72 + .3 * noise(x * .16, z * .16); g.v(x, y, z, N[0] * (j ? .05 : .35), 1, N[1] * (j ? .05 : .35), x * U, z * U, [c[0] * k, c[1] * k, c[2] * k], 1); }
    for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < m; i++) { const q = st + j * (m + 1) + i; if (sg < 0) g.i.push(q, q + 1, q + m + 2, q, q + m + 2, q + m + 1); else g.i.push(q, q + m + 2, q + 1, q, q + m + 1, q + m + 2); } }
  return g;
}
// all the rock in the plan
export function* walls(add) {
  for (const r of ROCKS) { const g = new Geo(3); g.set({ l: 'strata', c: [1, 1, 1] }); const area = r.P.reduce((s, p, i) => { const q = r.P[(i + 1) % r.P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), flip = area < 0, seed = r.id.length + r.P[0][0] * .01;
    if (r.kind === 'slot') { const A = r.P.slice(0, r.inner), B = [...r.P.slice(r.inner - 1), r.P[0]]; g.set({ l: 'slick', c: [1, 1, 1] }); cliff(g, A, { style: 'slot', foot: land, top: r.top, flip, seed: seed + 2, cap: 12 }); g.set({ l: 'strata', c: [1, 1, 1] });
      cliff(g, B, { foot: land, top: r.top, flip, seed: seed + 5, cap: 12, sp: 3.2, rowh: 4, rough: 1.1, block: [4.5, 12] }); }
    else if (r.kind === 'rim') cliff(g, r.P.slice(0, r.outer), { foot: land, top: r.top, flip, seed, cap: 17, sp: 3.2, rough: 1.3, steps: [[.66, 2.6]], block: [5, 13], alcove: [[150, 34, 13, 9, 7]] });
    else if (r.kind === 'butte') { const big = r.top > 50, e = min(1, sqrt(abs(area) / 2 / PI) / 27);
      cliff(g, r.P, { closed: true, foot: land, top: r.top, flip, seed, cap: 'centre', sp: big ? 2.6 : 2, rough: big ? 1.25 : .8, batter: big ? 5 * e : 2, tall: big ? 3.4 : 2, dome: big ? 3 : 1.4, steps: big ? [[.46, 3.4 * e], [.80, 2.4 * e]] : [[.6, 1.0]], block: big ? [4, 11] : [2.6, 6.5], alcove: big ? [[r.P.length * 1.3, r.top * .42, 8, 7, 5]] : [] });
      }
    if (g.i.length) add(g, r); yield; }
  { const g = new Geo(4); g.set({ l: 'strata', c: [1, 1, 1] }); arch(g); add(g, { id: 'arch' }); } yield;
}
// the natural arch over the road
function arch(g) {
  const L = [[-19.5, -5, 8.2], [-18.6, 2, 7.0], [-17.4, 9, 5.8], [-14.2, 16, 4.9], [-8, 21.2, 4.2], [0, 23.4, 3.7], [8, 22.0, 3.9], [14.2, 17.2, 4.7], [18.0, 10, 5.9], [19.8, 2, 7.2], [21, -5, 8.8]], n = 60, m = 18, q = ARCH, st = g.p.length / 3, pt = t => { const u = t * (L.length - 1), i = min(L.length - 2, floor(u)), f = u - i, G = k => L[clamp(k, 0, L.length - 1)], c = e => { const a = G(i - 1)[e], b = G(i)[e], d = G(i + 1)[e], w = G(i + 2)[e];
    return .5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - w) * f * f + (3 * b - a - 3 * d + w) * f ** 3); }; return [c(0), c(1), c(2)]; };
  const pos = (t, a) => { const [x, y, r] = pt(t), p = pt(min(1, t + .01)), o = pt(max(0, t - .01)), dx = p[0] - o[0], dy = p[1] - o[1], l = hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, ca = cos(a), sa = sin(a), sq = 1 / max(abs(ca), abs(sa)) ** .45; let R = r * sq;
    let X = x + nx * ca * R, Y = y + ny * ca * R, Z = sa * R * .74; const wy = q.y + Y, b = bedAt(wy), d = b.out * .55 + 2.0 * (noise(t * 14 + 3 + ca * 1.3, sa * 1.3 + 5) - .5) + .9 * (noise(X * .5, wy * .6 + Z) - .5); R += d; X = x + nx * ca * R; Y = y + ny * ca * R; Z = sa * R * .74;
    return [q.x - q.tz * X + q.tx * Z, wy + Y - Y, q.z + q.tx * X + q.tz * Z, Y]; };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const t = j / n, a = i / m * 2 * PI, P = pos(t, a), y = q.y + P[3], A = [P[0], y, P[2]], e = pos(t, a + .06), f = pos(min(1, t + .006), a), h = pos(max(0, t - .006), a), v = [e[0] - A[0], q.y + e[3] - y, e[2] - A[2]], w = [f[0] - h[0], f[3] - h[3], f[2] - h[2]], N = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]], b = bedAt(y), k = .86 + .3 * noise(t * 9 + cos(a), sin(a) + 4), under = max(0, -N[1] / (hypot(...N) || 1));
    g.v(A[0], y, A[2], ...N, (a * 5 + t * 3) * U, y * U, b.c.map(c => c * k), .95 - .30 * max(0, -cos(a)) * (P[3] > 8 ? 1 : .4)); void under; }
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = st + j * (m + 1) + i; g.i.push(a, a + 1, a + m + 2, a, a + m + 2, a + m + 1); }
}
// a broken block: a ball cut flat by a dozen planes
export function boulder(seed, o = {}) {
  const R = random(seed * 977 + 5), g = new Geo(seed), F = [], n = o.n || 13, sq = o.sq || .72;
    for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = sqrt(1 - y * y), a = i * 2.39996 + R(-.3, .3), N = [cos(a) * r + R(-.2, .2), y + R(-.2, .2), sin(a) * r + R(-.2, .2)], l = hypot(...N); F.push([N.map(v => v / l), R(.62, .98) * (abs(y) > .6 ? sq : 1)]); }
  g.set({ l: 'strata', c: [1, 1, 1] }); const nu = o.nu || 14, nv = o.nv || 9, V = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const b = -PI / 2 + PI * j / nv, a = i / nu * 2 * PI, d = [cos(a) * cos(b), sin(b), -sin(a) * cos(b)]; let t = 9, k = 0; F.forEach(([N, h], q) => { const e = d[0] * N[0] + d[1] * N[1] + d[2] * N[2]; if (e > .05 && h / e < t) { t = h / e; k = q; } }); t = min(t, 1.25);
    V.push([d.map(v => v * t), F[k][0]]); }
  // each little face takes the flat of the plane it lies on, so edges stay sharp
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = [j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i], p = q.map(k => V[k][0]), e1 = p[2].map((v, k) => v - p[0][k]), e2 = p[3].map((v, k) => v - p[1][k]), N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = hypot(...N) || 1, st = g.p.length / 3;
    q.forEach((k, w) => { const m = V[k][1], s = p[w]; g.v(...s, N[0] / l + m[0] * .8, N[1] / l + m[1] * .8, N[2] / l + m[2] * .8, (s[0] + s[2]) * .32, s[1] * .32, null, clamp(.72 + .4 * s[1], .4, 1)); }); g.i.push(st, st + 1, st + 2, st, st + 2, st + 3); } return g;
}
void side; void at; void AT; void fbm; void atan2;
