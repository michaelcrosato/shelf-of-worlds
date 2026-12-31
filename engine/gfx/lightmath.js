// Lamp light in a 3D grid: how much coloured light passes through each cell of the world, and from which way. Worked out when a world opens,
// with shadows from the solids and one bounce. Walls, people, rain, steam and haze all read it, so hundreds of lamps cost the same as one.
//   lights: [{ p:[x,y,z], c:[r,g,b], i: strength, r: size of the source, n: [facing] or null, t: 'finale' to switch on later }]
//   solids: [{ b:[x0,y0,z0,x1,y1,z1], nl: true to let light through }]
// Nothing here knows of three.js, so that a second thread can do its share (beside.js).
import { ask, forget } from '../beside.js';
import '../fast.js';
let GRIDS = 0;
// ---- the grids of the last few worlds are kept, so that the same world is lit at once when it opens again. Known by everything that went into them; never more than so many megabytes
const KEPT = new Map(), MOST = 10 * 1048576, name = L => { let h = 5381, n = 0; const s = JSON.stringify([L.lights.map(l => [l.p, l.c, l.i, l.r, l.n, l.t]), L.solids.map(q => [q.b, q.nl]), L.reach, L.grid]); for (let i = 0; i < s.length; i++) { h = Math.imul(h, 33) ^ s.charCodeAt(i); n = Math.imul(n, 65599) + s.charCodeAt(i) | 0; } return s.length + ':' + h + ':' + n; };
const kept = L => { const k = L.name ||= name(L), q = KEPT.get(k); if (q) { KEPT.delete(k); KEPT.set(k, q); } return q; }, weigh = q => q.base.byteLength + q.fin.byteLength + q.solid.byteLength + q.bounce.byteLength + q.bounceF.byteLength;
const keep = (L, q) => { KEPT.set(L.name, q); let n = 0; for (const v of KEPT.values()) n += weigh(v); for (const [k, v] of KEPT) { if (n <= MOST) break; n -= weigh(v); KEPT.delete(k); } };

export function makeLighting(L) {
  const sol = L.solids.filter(s => !s.nl), nb = sol.length, B = new Float32Array(nb * 6); sol.forEach((s, i) => B.set(s.b, i * 6));
  const lights = L.lights.map(l => {
    const inside = []; for (let i = 0; i < nb; i++) { const o = i * 6, p = l.p; if (p[0] > B[o] - .01 && p[0] < B[o + 3] + .01 && p[1] > B[o + 1] - .01 && p[1] < B[o + 4] + .01 && p[2] > B[o + 2] - .01 && p[2] < B[o + 5] + .01) inside.push(i); }
    let n = l.n; if (n) { const k = Math.hypot(...n); n = n.map(v => v / k); } const pts = [[0, 0, 0]], R = l.r ?? .2;
    if (R >= .5) { pts.length = 0; const r = R * .6; for (const [a, b] of [[1, .6], [-1, .6], [0, -.8]]) pts.push(n ? (Math.abs(n[2]) > .5 ? [a * r, b * r, 0] : [0, b * r, a * r]) : [a * r, b * r * .5, 0]); }
    return { ...l, r: R, n, inside, pts, last: -1, reach2: Math.min((L.reach || 1e9) ** 2, l.i / .012), fin: l.t === 'finale' };
  });
  // solids and lights sorted on a coarse floor grid, so large worlds stay quick
  const gs = 6, buckets = new Map(), key = (i, k) => i * 4096 + k; for (let i = 0, o = 0; i < nb; i++, o += 6) for (let a = Math.floor(B[o] / gs); a <= Math.floor(B[o + 3] / gs); a++) for (let c = Math.floor(B[o + 2] / gs); c <= Math.floor(B[o + 5] / gs); c++) { const k = key(a, c); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(i); }
  let bx0 = 1e9, bz0 = 1e9, bx1 = -1e9, bz1 = -1e9; for (const k of buckets.keys()) { const c = ((k % 4096) + 6144) % 4096 - 2048, a = (k - c) / 4096; bx0 = Math.min(bx0, a); bx1 = Math.max(bx1, a); bz0 = Math.min(bz0, c); bz1 = Math.max(bz1, c); }
  const bw = bx1 - bx0 + 1, flat = nb ? Array.from({ length: bw * (bz1 - bz0 + 1) }, (_, i) => buckets.get(key(i % bw + bx0, Math.floor(i / bw) + bz0)) || null) : [], within = (a, c) => a >= bx0 && a <= bx1 && c >= bz0 && c <= bz1 ? flat[(c - bz0) * bw + a - bx0] : null;
  const big = nb > 24, seen = new Uint32Array(nb); let stamp = 0, hitter = -1;
  const hitBox = (o, ax, ay, az, ix, iy, iz) => { let t1 = (B[o] - ax) * ix, t2 = (B[o + 3] - ax) * ix, lo = t1 < t2 ? t1 : t2, hi = t1 < t2 ? t2 : t1; t1 = (B[o + 1] - ay) * iy; t2 = (B[o + 4] - ay) * iy; if (t1 > t2) { const q = t1; t1 = t2; t2 = q; } if (t1 > lo) lo = t1; if (t2 < hi) hi = t2; if (lo > hi) return -1; t1 = (B[o + 2] - az) * iz; t2 = (B[o + 5] - az) * iz; if (t1 > t2) { const q = t1; t1 = t2; t2 = q; } if (t1 > lo) lo = t1; if (t2 < hi) hi = t2; if (lo > hi || hi < .002) return -1; return lo; };
  // the same lists of solids in one run of numbers, bucket after bucket: far quicker to go through than lists inside a list
  const CS = new Int32Array(flat.length + 1), CI = (() => { let n = 0; for (let i = 0; i < flat.length; i++) { CS[i] = n; n += flat[i] ? flat[i].length : 0; } CS[flat.length] = n; const L = new Int32Array(n); n = 0; const large = i => (B[i * 6 + 3] - B[i * 6]) * (B[i * 6 + 4] - B[i * 6 + 1]) * (B[i * 6 + 5] - B[i * 6 + 2]); for (const b of flat) if (b) for (const v of b.slice().sort((p, q) => large(q) - large(p))) L[n++] = v; /* the large ones first: they are what stands in the way */ return L; })();
  // first: what stood in the way of this lamp the last time, which is mostly what stands in the way of the next place too
  function blocked(ax, ay, az, bx, by, bz, skip, first = -1) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); if (first >= 0) { const lo = hitBox(first * 6, ax, ay, az, ix, iy, iz); if (lo !== -1 && lo <= .985) return true; }
    if (!big) { for (let i = 0, o = 0; i < nb; i++, o += 6) { const lo = hitBox(o, ax, ay, az, ix, iy, iz); if (lo < -.5 && lo !== lo || lo === -1 || lo > .985) continue; if (skip && skip.includes(i)) continue; hitter = i; return true; } return false; }
    stamp++; let cx = Math.floor(ax / gs), cz = Math.floor(az / gs); const ex = Math.floor(bx / gs), ez = Math.floor(bz / gs), sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1; let tx = dx ? ((cx + (dx > 0 ? 1 : 0)) * gs - ax) * ix : 1e9, tz = dz ? ((cz + (dz > 0 ? 1 : 0)) * gs - az) * iz : 1e9; const ux = Math.abs(gs * ix), uz = Math.abs(gs * iz);
    // (hitBox written out once more: it is asked some millions of times while a world opens)
    for (let g = 0; g < 400; g++) {
      if (cx >= bx0 && cx <= bx1 && cz >= bz0 && cz <= bz1) { const w = (cz - bz0) * bw + cx - bx0; for (let e = CS[w], z = CS[w + 1]; e < z; e++) { const i = CI[e]; if (seen[i] === stamp) continue; seen[i] = stamp; const o = i * 6; let lo, hi, t1 = (B[o] - ax) * ix, t2 = (B[o + 3] - ax) * ix; if (t1 < t2) { lo = t1; hi = t2; } else { lo = t2; hi = t1; } if (lo > .985 || hi < .002) continue; t1 = (B[o + 1] - ay) * iy; t2 = (B[o + 4] - ay) * iy; if (t1 > t2) { const q = t1; t1 = t2; t2 = q; } if (t1 > lo) lo = t1; if (t2 < hi) hi = t2; if (lo > hi) continue; t1 = (B[o + 2] - az) * iz; t2 = (B[o + 5] - az) * iz; if (t1 > t2) { const q = t1; t1 = t2; t2 = q; } if (t1 > lo) lo = t1; if (t2 < hi) hi = t2; if (lo > hi || hi < .002 || lo === -1 || lo > .985) continue; if (skip && skip.includes(i)) continue; hitter = i; return true; } }
      if (cx === ex && cz === ez) break; if (tx < tz) { cx += sx; tx += ux; } else { cz += sz; tz += uz; } } return false;
  }
  // direct light at a point. dirs: also keep the way it comes from
  const nearer = fin => { const s = 8, M = new Map(); lights.forEach((l, i) => { if (l.fin !== fin) return; const r = Math.sqrt(l.reach2); if (r > 200) { M.all = (M.all || []).concat(i); return; } for (let a = Math.floor((l.p[0] - r) / s); a <= Math.floor((l.p[0] + r) / s); a++) for (let c = Math.floor((l.p[2] - r) / s); c <= Math.floor((l.p[2] + r) / s); c++) { const k = key(a, c); if (!M.has(k)) M.set(k, []); M.get(k).push(i); } }); const none = M.all || []; if (M.all) for (const L of M.values()) if (L !== M.all) L.push(...M.all); let at = NaN, was = none; return (x, z) => { const k = key(Math.floor(x / s), Math.floor(z / s)); return k === at ? was : (at = k, was = M.get(k) || none); }; }, nearNow = nearer(false), nearFin = nearer(true);
  const LN = new Float64Array(lights.length * 12); lights.forEach((l, i) => LN.set([l.p[0], l.p[1], l.p[2], l.reach2, l.i, l.r * l.r, l.n ? l.n[0] : 0, l.n ? l.n[1] : 0, l.n ? l.n[2] : 0, l.c[0], l.c[1], l.c[2]], i * 12));
  function direct(x, y, z, nx, ny, nz, hasN, out, fin, dirs) {
    const Q = (fin ? nearFin : nearNow)(x, z); for (let i = 0; i < Q.length; i++) {
      const o = Q[i] * 12, reach2 = LN[o + 3]; let dx = LN[o] - x, dy = LN[o + 1] - y, dz = LN[o + 2] - z; const d2 = dx * dx + dy * dy + dz * dz; if (d2 > reach2) continue; const l = lights[Q[i]], d = Math.sqrt(d2) || 1e-3; dx /= d; dy /= d; dz /= d;
      const far = d2 / reach2; let e = LN[o + 4] / (d2 + LN[o + 5] + .05) * (1 - far * far); if (l.n) { const c = -(LN[o + 6] * dx + LN[o + 7] * dy + LN[o + 8] * dz); e *= c > 0 ? c * .95 + .05 : 0; if (e <= 0) continue; } if (hasN) { const c = (nx * dx + ny * dy + nz * dz + .12) / 1.12; if (c <= 0) continue; e *= c; } if (e < .0015) continue;
      const S = l.pts; let vis = 0; for (let k = 0; k < S.length; k++) { const p = S[k]; if (blocked(x, y, z, LN[o] + p[0], LN[o + 1] + p[1], LN[o + 2] + p[2], l.inside, l.last)) { if (hitter >= 0) l.last = hitter; hitter = -1; } else vis++; } if (!vis) continue; e *= vis / S.length;
      if (dirs) { let v = e * LN[o + 9]; out[0] += v; out[1] += v * dx; out[2] += v * dy; out[3] += v * dz; v = e * LN[o + 10]; out[4] += v; out[5] += v * dx; out[6] += v * dy; out[7] += v * dz; v = e * LN[o + 11]; out[8] += v; out[9] += v * dx; out[10] += v * dy; out[11] += v * dz; } else { out[0] += e * LN[o + 9]; out[1] += e * LN[o + 10]; out[2] += e * LN[o + 11]; }
    }
  }
  const g = L.grid || {}, cell = g.cell || .66, org = g.org || [-6.6, .12, -16.9], N = g.n || [21, 18, 51], total = N[0] * N[1] * N[2], bn = g.bounce ?? .30, sky = g.sky || [.0016, .0030, .0052], hasFin = lights.some(l => l.fin);
  let base = new Float32Array(total * 12), fin = new Float32Array(hasFin ? total * 12 : 0), solid = new Uint8Array(total); const at = (i, j, k) => (k * N[1] + j) * N[0] + i, slab = N[0] * N[1];
  // ---- the work, a row of slabs at a time, so that it can be shared: first what comes straight from the lamps, then one bounce of it
  const out = new Float32Array(12); function straight(k0, k1) {
    for (let k = k0; k < k1; k++) {
      for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) {
        const x = org[0] + i * cell, y = org[1] + j * cell, z = org[2] + k * cell, id = at(i, j, k); const bk = big ? buckets.get(key(Math.floor(x / gs), Math.floor(z / gs))) || [] : null; const n = big ? bk.length : nb;
        for (let q = 0; q < n; q++) { const o = (big ? bk[q] : q) * 6; if (x > B[o] && x < B[o + 3] && y > B[o + 1] && y < B[o + 4] && z > B[o + 2] && z < B[o + 5]) { solid[id] = 1; break; } } if (solid[id]) continue;
        out.fill(0); direct(x, y, z, 0, 0, 0, false, out, false, true); base.set(out, id * 12); if (hasFin) { out.fill(0); direct(x, y, z, 0, 0, 0, false, out, true, true); fin.set(out, id * 12); }
      }
    }
  }
  // one bounce off the ground and the walls, plus a little sky: walk rays through the grid itself
  const nd = g.rays || 26, dirs = []; for (let i = 0; i < nd; i++) { const y = 1 - 2 * (i + .5) / nd, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  const steps = Math.ceil(14 / cell / 1.05), walk = new Int32Array(nd * steps * 4); /* where each step of each ray lands, counted from the cell it starts in */ for (let u = 0, w = 0; u < nd; u++) for (let s = 1; s <= steps; s++, w += 4) { const t = s * 1.05, a = Math.round(dirs[u][0] * t), b = Math.round(dirs[u][1] * t), c = Math.round(dirs[u][2] * t); walk[w] = a; walk[w + 1] = b; walk[w + 2] = c; walk[w + 3] = (c * N[1] + b) * N[0] + a; }
  let add = null, addF = null; function bounced(k0, k1) {
    for (let k = k0; k < k1; k++) {
      for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) {
        const id = at(i, j, k); if (solid[id]) continue; const q = id * 12;
        for (let u = 0; u < nd; u++) {
          const D = dirs[u], dx = D[0], dy = D[1], dz = D[2]; let last = id, hit = 0; for (let s = 0, w = u * steps * 4; s < steps; s++, w += 4) { const a = i + walk[w], b = j + walk[w + 1], c = k + walk[w + 2]; if (b < 0) { hit = 1; break; } if (a < 0 || c < 0 || a >= N[0] || b >= N[1] || c >= N[2]) break; const e = id + walk[w + 3]; if (solid[e] === 1) { hit = 1; break; } last = e; }
          let r = 0, gg = 0, b = 0, fr = 0, fg = 0, fb = 0; if (hit) { const p = last * 12, w = bn / nd * 2; r = base[p] * w; gg = base[p + 4] * w; b = base[p + 8] * w; if (hasFin) { fr = fin[p] * w; fg = fin[p + 4] * w; fb = fin[p + 8] * w; } } else if (dy > 0) { r = sky[0] * 26 / nd; gg = sky[1] * 26 / nd; b = sky[2] * 26 / nd; }
          add[q] += r; add[q + 1] += r * dx; add[q + 2] += r * dy; add[q + 3] += r * dz; add[q + 4] += gg; add[q + 5] += gg * dx; add[q + 6] += gg * dy; add[q + 7] += gg * dz; add[q + 8] += b; add[q + 9] += b * dx; add[q + 10] += b * dy; add[q + 11] += b * dz;
          if (hasFin) { addF[q] += fr; addF[q + 1] += fr * dx; addF[q + 2] += fr * dy; addF[q + 3] += fr * dz; addF[q + 4] += fg; addF[q + 5] += fg * dx; addF[q + 6] += fg * dy; addF[q + 7] += fg * dz; addF[q + 8] += fb; addF[q + 9] += fb * dx; addF[q + 10] += fb * dy; addF[q + 11] += fb * dz; }
        }
      }
    }
  }
  function* build() {
    const old = kept(L), size = Math.max(2, Math.ceil(N[2] / 12)); if (old) { base.set(old.base); fin.set(old.fin); solid.set(old.solid); self.bounce = old.bounce; self.bounceF = old.bounceF; yield 1; return; }
    // shared with the second thread, if there is one: it begins at the far end and the page at the near one, and where they meet it is done. Nobody ever waits for the other
    const share = function* (what, mine, take, more) {
      const parts = []; for (let k = 0; k < N[2]; k += size) parts.push({ k0: k, k1: Math.min(N[2], k + size), j: null, done: false }); if (total > 4000) for (let i = parts.length - 1; i > 0; i--) { const p = parts[i]; if (!(p.j = ask('light', { L: given, what, k0: p.k0, k1: p.k1, ...more }, null, { late: -1 }))) break; }
      for (const p of parts) { if (p.j?.ok) take(p, p.j.got); else { if (p.j) forget(p.j); for (let k = p.k0; k < p.k1; k += 3) { mine(k, Math.min(p.k1, k + 3)); yield (what ? .6 : 0) + .4 * k / N[2]; } } }
    }, given = { lights: L.lights.map(l => ({ p: l.p, c: l.c, i: l.i, r: l.r, n: l.n, t: l.t })), solids: L.solids.filter(s => !s.nl).map(s => ({ b: s.b })), reach: L.reach, grid: { ...g }, id: ++GRIDS };
    yield* share(0, straight, (p, q) => { base.set(q.base, p.k0 * slab * 12); if (hasFin) fin.set(q.fin, p.k0 * slab * 12); solid.set(q.solid, p.k0 * slab); });
    add = new Float32Array(total * 12); addF = new Float32Array(hasFin ? total * 12 : 0); yield* share(1, bounced, (p, q) => { add.set(q.base, p.k0 * slab * 12); if (hasFin) addF.set(q.fin, p.k0 * slab * 12); }, { base, fin, solid });
    self.bounce = add; self.bounceF = hasFin ? addF : new Float32Array(0); for (let i = 0; i < add.length; i++) base[i] += add[i]; for (let i = 0; i < addF.length; i++) fin[i] += addF[i];
    // cells inside a solid take the average of their open neighbours, so nothing beside a wall goes black
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) {
      const id = at(i, j, k); if (solid[id] !== 1) continue; let n = 0; const s = new Float32Array(24);
      for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const p = i + a, q = j + b, r = k + c; if (p < 0 || q < 0 || r < 0 || p >= N[0] || q >= N[1] || r >= N[2]) continue; const o = at(p, q, r); if (solid[o] === 1 || solid[o] === 3 + pass) continue; n++; for (let e = 0; e < 12; e++) { s[e] += base[o * 12 + e]; if (hasFin) s[12 + e] += fin[o * 12 + e]; } }
      if (n) { for (let e = 0; e < 12; e++) { base[id * 12 + e] = s[e] / n; if (hasFin) fin[id * 12 + e] = s[12 + e] / n; } solid[id] = 3 + pass; }
    }
    keep(L, { base: base.slice(), fin: fin.slice(), solid: solid.slice(), bounce: self.bounce, bounceF: self.bounceF }); yield 1;
  }
  // some slabs of it, for whoever helps
  function part({ what, k0, k1, base: b, fin: f, solid: s }) { if (what) { base = b; fin = f; solid = s; add = new Float32Array(total * 12); addF = new Float32Array(hasFin ? total * 12 : 0); bounced(k0, k1); } else straight(k0, k1); const A = what ? add : base, F = what ? addF : fin, u = k0 * slab, v = k1 * slab; return { base: A.slice(u * 12, v * 12), fin: hasFin ? F.slice(u * 12, v * 12) : null, solid: solid.slice(u, v) }; }
  // read the bounced light between cells, for lighting single points
  function sample(src, x, y, z, nx, ny, nz, out) {
    if (!src.length) return; const fx = Math.min(N[0] - 1.001, Math.max(0, (x - org[0]) / cell)), fy = Math.min(N[1] - 1.001, Math.max(0, (y - org[1]) / cell)), fz = Math.min(N[2] - 1.001, Math.max(0, (z - org[2]) / cell)), i = fx | 0, j = fy | 0, k = fz | 0, a = fx - i, b = fy - j, c = fz - k, v = sample.v; v.fill(0);
    for (let q = 0; q < 8; q++) { const w = (q & 1 ? a : 1 - a) * (q & 2 ? b : 1 - b) * (q & 4 ? c : 1 - c); if (!w) continue; const o = at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)) * 12; for (let e = 0; e < 12; e++) v[e] += src[o + e] * w; }
    for (let e = 0; e < 3; e++) { const o = e * 4, c0 = v[o] + 1e-6, h = Math.max(0, .5 + .5 * (nx * v[o + 1] + ny * v[o + 2] + nz * v[o + 3]) / c0); out[e] += c0 * h * h; }
  }
  sample.v = new Float32Array(12); const self = { build, part, base, fin, N, org, cell, direct, sample, blocked, hasFin }; return self;
}
