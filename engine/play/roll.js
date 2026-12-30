// A ball that rolls truly. It meets the same shapes that are drawn: slopes, banks, rails, ramps, loops, tubes, a cup with a real hole in the felt, and parts that move, carry it or knock it.
//
//   const R = new Roll({ g: 9.8, kinds: { felt: { roll: .85, drag: .1, bounce: .35 }, rail: { bounce: .76 } } });
//   R.solid(geo, 'felt');                                  a Geo (engine/gfx/geo.js), drawn or not. Bevels cost time, so give it plain boxes
//   const p = R.moving(geo, 'wood', (t, m) => m.makeTranslation(sin(t), 0, 0), { at: [x, z, reach] });       m: where the part is at t seconds of the ball's own clock
//   o.hold: it is only passing through on this one (a ferry, a lift), so lying still there is not lying still
//   R.zone({ box: [x0, y0, z0, x1, y1, z1], g, push: [x, y, z], drag, lost: 'splash' });                    lighter, windy, or a place that gives the ball back
//   const c = R.cup({ x, y, z, r });   const b = R.ball({ r: .17 });   R.put(b, x, y, z);
//   R.strike(b, angle, speed);   R.step(dt);               angle as everywhere: 0 is +z, a quarter turn is +x
//   R.ahead(b, angle, speed, o) -> [[x, y, z], ...]        the first stretch and the first bounce, for a line to aim by
//
// Time goes in steps of 1/240 s, and a fast ball takes several small ones to each, so it never gets through a wall. What moves is a plain function of the clock (R.n steps), so the same stroke
// at the same step always gives the same roll, to the last figure: a ghost, a test and "watch it again" need the strokes alone (R.log on, then R.strokes and R.replay).
// What happens is told to R.on(what, ball, a): 'hit' { v, kind, x, y, z }, 'cup', 'lip', 'lost', 'rest', 'knock' (two balls), 'land'.
import * as THREE from 'three';
const { sin, cos, sqrt, max, min, abs, floor, ceil, hypot, atan2 } = Math, H = 1 / 240, SKIN = .004, BASE = { roll: .8, drag: .08, bounce: .3, side: .03 };

// the triangles of one shape, with a plane and a height range each, on a grid of the ground
class Net {
  constructor(cell) { this.cell = cell; this.T = []; this.K = []; this.grid = new Map(); this.x0 = this.y0 = this.z0 = 1e9; this.x1 = this.y1 = this.z1 = -1e9; this.none = new Int32Array(0); }
  add(P, I, kind) {
    const T = this.T; for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b], by = P[b + 1], bz = P[b + 2], cx = P[c], cy = P[c + 1], cz = P[c + 2]; let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); const l = hypot(nx, ny, nz); if (l < 1e-7) continue; nx /= l; ny /= l; nz /= l;
      const lo = min(ay, by, cy), hi = max(ay, by, cy), id = this.K.length; T.push(ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, nx * ax + ny * ay + nz * az, lo, hi); this.K.push(kind); const x0 = min(ax, bx, cx), x1 = max(ax, bx, cx), z0 = min(az, bz, cz), z1 = max(az, bz, cz), C = this.cell, e = .24;
      this.x0 = min(this.x0, x0); this.x1 = max(this.x1, x1); this.z0 = min(this.z0, z0); this.z1 = max(this.z1, z1); this.y0 = min(this.y0, lo); this.y1 = max(this.y1, hi);
      for (let u = floor((x0 - e) / C); u <= floor((x1 + e) / C); u++) for (let w = floor((z0 - e) / C); w <= floor((z1 + e) / C); w++) { const k = u * 8192 + w; let L = this.grid.get(k); if (!L) this.grid.set(k, L = []); L.push(id); } }
  }
  done() { this.t = Float64Array.from(this.T); this.T = null; for (const [k, L] of this.grid) this.grid.set(k, Int32Array.from(L)); }
  // the deepest touch of a ball of radius r at x y z, better than what `out` already holds: out = [depth, nx, ny, nz, kind, net]. Edges and corners count as much as faces
  touch(x, y, z, r, out) {
    const L = this.grid.get(floor(x / this.cell) * 8192 + floor(z / this.cell)); if (!L) return; const t = this.t, R = r + SKIN; for (let q = 0; q < L.length; q++) {
      const o = L[q] * 15; if (y - R > t[o + 14] || y + R < t[o + 13]) continue; const pd = t[o + 9] * x + t[o + 10] * y + t[o + 11] * z - t[o + 12]; if (pd > R || pd < -R) continue; if (R - abs(pd) <= out.d) continue;
      // the closest place on the triangle
      const ax = t[o], ay = t[o + 1], az = t[o + 2], abx = t[o + 3] - ax, aby = t[o + 4] - ay, abz = t[o + 5] - az, acx = t[o + 6] - ax, acy = t[o + 7] - ay, acz = t[o + 8] - az, apx = x - ax, apy = y - ay, apz = z - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let u, v;
      if (d1 <= 0 && d2 <= 0) u = v = 0; else { const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) { u = 1; v = 0; } else { const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { u = d1 / (d1 - d3); v = 0; } else { const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) { u = 0; v = 1; } else { const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { u = 0; v = d2 / (d2 - d6); } else { const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { v = (d4 - d3) / (d4 - d3 + (d5 - d6)); u = 1 - v; } else { const e = 1 / (va + vb + vc); u = vb * e; v = vc * e; } } } } } }
      const dx = apx - abx * u - acx * v, dy = apy - aby * u - acy * v, dz = apz - abz * u - acz * v, d = sqrt(dx * dx + dy * dy + dz * dz), pen = R - d; if (pen <= out.d) continue; out.d = pen; if (d > 1e-7) { out.x = dx / d; out.y = dy / d; out.z = dz / d; } else { out.x = t[o + 9]; out.y = t[o + 10]; out.z = t[o + 11]; } out.k = this.K[L[q]]; out.net = this; }
  }
}
const M4 = THREE.Matrix4;
export class Roll {
  constructor(o = {}) { this.g = o.g ?? 9.8; this.kinds = {}; for (const k in o.kinds || {}) this.kinds[k] = { ...BASE, ...o.kinds[k], name: k }; this.kinds.plain = { ...BASE, name: 'plain' }; this.still = new Net(o.cell || .5); this.parts = []; this.zones = []; this.cups = []; this.balls = []; this.n = 0; this.acc = 0; this.on = o.on || (() => { }); this.help = o.help ?? .7; this.c = { d: 0, x: 0, y: 0, z: 0, k: null, net: null, u: 0, v: 0, w: 0 }; this.hush = false; }
  get t() { return this.n * H; }
  kind(k) { return this.kinds[k] || this.kinds.plain; }
  solid(g, kind) { this.still.add(g.p, g.i, this.kind(kind)); }
  // o.at: [x, z, how far it ever reaches], so that it costs nothing while no ball is near
  moving(g, kind, pose, o = {}) { const n = new Net(o.cell || .7); for (const [q, k] of Array.isArray(g) ? g : [[g, kind]]) n.add(q.p, q.i, this.kind(k)); n.done(); const p = { net: n, pose, m: new M4(), was: new M4(), inv: new M4(), at: o.at || null, n: -9, bounce: o.bounce, hold: !!o.hold }; this.parts.push(p); return p; }
  zone(z) { this.zones.push(z); return z; }
  cup(c) { c.r ??= .30; c.depth ??= .42; this.cups.push(c); return c; }
  ready() { this.still.done(); return this; }
  ball(o = {}) { const b = { r: .17, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ux: 0, uy: 0, uz: 0, nx: 0, ny: 1, nz: 0, q: new THREE.Quaternion(), on: false, k: null, part: null, asleep: true, live: false, cup: null, rest: 0, gone: 0, age: 0, px: 0, py: 0, pz: 0, zone: null, ...o }; this.balls.push(b); return b; }
  // set down somewhere, at rest. It settles by itself
  put(b, x, y, z) { Object.assign(b, { x, y, z, px: x, py: y, pz: z, vx: 0, vy: 0, vz: 0, ux: 0, uy: 0, uz: 0, on: false, asleep: false, live: true, cup: null, rest: 0, gone: 0, age: 0, zone: null, part: null, lost: null }); return b; }
  strike(b, a, v) {
    if (this.log) this.strokes.push([this.n, b.x, b.y, b.z, a, v]); const c = this.c, p = this.feel(b), on = c.d > 0 && c.y > .3; b.on = on; b.part = on ? p : null; b.ux = on ? c.u : 0; b.uy = on ? c.v : 0; b.uz = on ? c.w : 0; b.nx = on ? c.x : 0; b.ny = on ? c.y : 1; b.nz = on ? c.z : 0; let x = sin(a) * v, y = 0, z = cos(a) * v;
    if (on) { const d = x * c.x + z * c.z, k = v / (hypot(x - d * c.x, -d * c.y, z - d * c.z) || 1); y = -d * c.y * k; x = (x - d * c.x) * k; z = (z - d * c.z) * k; } b.vx = b.ux + x; b.vy = b.uy + y; b.vz = b.uz + z; b.asleep = false; b.live = true; b.rest = b.age = b.bumps = b.gone = 0; b.told = false; b.cup = b.near = null; b.dip = false;
  }
  // where a part is now, and where it was a step ago
  place(p, n) { if (p.n === n) return; if (p.n === n - 1) p.was.copy(p.m); else p.pose((n - 1) * H, p.was); p.pose(n * H, p.m); p.inv.copy(p.m).invert(); p.n = n; }
  // for drawing: the same thing at a time between two steps
  poseAt(p, m) { p.pose(this.n * H + this.acc, m); return m; }
  step(dt) { this.acc += min(dt, .1); while (this.acc >= H) { this.acc -= H; this.tick(); } }
  // where a ball is drawn: between its last two steps
  seen(b, o) { const f = this.acc / H; o.x = b.px + (b.x - b.px) * f; o.y = b.py + (b.y - b.py) * f; o.z = b.pz + (b.z - b.pz) * f; return o; }
  tick() { this.n++; for (const b of this.balls) { b.px = b.x; b.py = b.y; b.pz = b.z; if (b.live && !b.asleep) this.roll(b); } if (this.balls.length > 1) this.knock(); }
  roll(b) {
    const g = b.gone || 0; b.age += H; if (g) { b.gone -= H; if (b.gone <= 0) { b.gone = 0; b.live = false; this.tell('lost', b, b.lost); return; } }
    const sp = hypot(b.vx, b.vy, b.vz), n = max(1, ceil(sp * H / (b.r * .32))), h = H / n; b.hit = null; for (let i = 0; i < n; i++) this.move(b, h);
    // turning with the ground
    const wx = b.ny * (b.vz - b.uz) - b.nz * (b.vy - b.uy), wy = b.nz * (b.vx - b.ux) - b.nx * (b.vz - b.uz), wz = b.nx * (b.vy - b.uy) - b.ny * (b.vx - b.ux), w = hypot(wx, wy, wz); if (b.on) { b.wx = wx; b.wy = wy; b.wz = wz; b.w = w; } if (b.w > .01) { TQ.setFromAxisAngle(TV.set(b.wx / b.w, b.wy / b.w, b.wz / b.w), b.w * H / b.r); b.q.premultiply(TQ); if ((this.n & 63) === 0) b.q.normalize(); }
    this.cupped(b);
    // at rest when it has hardly moved for a moment on something that holds it
    const v = hypot(b.vx - b.ux, b.vy - b.uy, b.vz - b.uz); if (b.on && v < .05 && !b.part?.hold) { if ((b.rest += H) > .28 && !g) { if (!b.part) { b.vx = b.vy = b.vz = 0; b.asleep = true; } if (!b.told) { b.told = true; this.tell('rest', b); } } } else { b.rest = 0; b.told = false; }
  }
  // how high the ground is under a place: the highest thing below y there that is flat enough to stand on (still things only), or -1e9
  under(x, z, y = 1e9, steep = .45) { const N = this.still, L = N.grid.get(floor(x / N.cell) * 8192 + floor(z / N.cell)); let top = -1e9; if (!L) return top; const t = N.t; for (let q = 0; q < L.length; q++) { const o = L[q] * 15; if (abs(t[o + 10]) < steep || t[o + 13] > y) continue; const ax = t[o], az = t[o + 2], bx = t[o + 3] - ax, bz = t[o + 5] - az, cx = t[o + 6] - ax, cz = t[o + 8] - az, D = bx * cz - bz * cx; if (abs(D) < 1e-9) continue; const px = x - ax, pz = z - az, u = (px * cz - pz * cx) / D, v = (bx * pz - bz * px) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const h = (t[o + 12] - t[o + 9] * x - t[o + 11] * z) / t[o + 10]; if (h > top && h <= y) { top = h; this.what = N.K[L[q]]; } } return top; }
  // the deepest thing a ball touches where it is: which way out (c.x y z), how far (c.d), and how fast that thing moves there (c.u v w). Returns the moving part, if it is one
  feel(b) {
    const c = this.c; c.d = 0; c.net = null; c.u = c.v = c.w = 0; let P = null; this.still.touch(b.x, b.y, b.z, b.r, c);
    for (const p of this.parts) {
      if (p.off || p.at && (abs(b.x - p.at[0]) > p.at[2] || abs(b.z - p.at[1]) > p.at[2])) continue; this.place(p, this.n); const e = p.inv.elements, X = e[0] * b.x + e[4] * b.y + e[8] * b.z + e[12], Y = e[1] * b.x + e[5] * b.y + e[9] * b.z + e[13], Q = e[2] * b.x + e[6] * b.y + e[10] * b.z + e[14], N = p.net, r = b.r + .01; if (X < N.x0 - r || X > N.x1 + r || Y < N.y0 - r || Y > N.y1 + r || Q < N.z0 - r || Q > N.z1 + r) continue;
      const d0 = c.d; N.touch(X, Y, Q, b.r, c); if (c.d === d0) continue; P = p; const m = p.m.elements, w = p.was.elements, a = c.x, q = c.y, s = c.z, lx = X - a * b.r, ly = Y - q * b.r, lz = Q - s * b.r; c.x = m[0] * a + m[4] * q + m[8] * s; c.y = m[1] * a + m[5] * q + m[9] * s; c.z = m[2] * a + m[6] * q + m[10] * s; if (this.frozen) continue;
      c.u = ((m[0] - w[0]) * lx + (m[4] - w[4]) * ly + (m[8] - w[8]) * lz + m[12] - w[12]) / H; c.v = ((m[1] - w[1]) * lx + (m[5] - w[5]) * ly + (m[9] - w[9]) * lz + m[13] - w[13]) / H; c.w = ((m[2] - w[2]) * lx + (m[6] - w[6]) * ly + (m[10] - w[10]) * lz + m[14] - w[14]) / H; }
    return P;
  }
  // one small step: forces, then out of whatever it touches, the deepest first
  move(b, h) {
    let G = this.g, Z = null; for (const z of this.zones) { const q = z.box; if (b.x > q[0] && b.x < q[3] && b.y > q[1] && b.y < q[4] && b.z > q[2] && b.z < q[5]) { if (z.lost) { if (!b.gone && !b.cup) { b.gone = z.wait ?? .7; b.lost = z; if (z.lost === 'splash') this.tell('hit', b, { v: 3, kind: z.lost, x: b.x, y: b.y, z: b.z }); } if (z.sink) { b.vx *= 1 - 4 * h; b.vz *= 1 - 4 * h; b.vy *= 1 - 5 * h; } continue; } if (z.g !== undefined) G = z.g; Z = z; if (z.push) { const k = z.gust ? z.gust(this.n * H) : 1; b.vx += z.push[0] * k * h; b.vy += z.push[1] * k * h; b.vz += z.push[2] * k * h; } if (z.drag) { const k = 1 - z.drag * h; b.vx *= k; b.vy *= k; b.vz *= k; } } } b.zone = Z;
    if (b.on) { const N = b.ny, k = G * h; b.vx += k * N * b.nx * 5 / 7 - k * N * b.nx; b.vz += k * N * b.nz * 5 / 7 - k * N * b.nz; b.vy += -k * (1 - N * N) * 5 / 7 - k * N * N; } else b.vy -= G * h; // rolling, a ball gathers five sevenths of the speed a sliding one would
    b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; const c = this.c; let on = false, best = -2, kn = null, pt = null, nx = 0, ny = 1, nz = 0, ux = 0, uy = 0, uz = 0;
    for (let it = 0; it < 5; it++) {
      const P = this.feel(b), vx = c.u, vy = c.v, vz = c.w;
      if (c.d <= 0) break; const deep = c.d - SKIN, K = c.k; if (deep > 0) { b.x += c.x * deep; b.y += c.y * deep; b.z += c.z * deep; } const rx = b.vx - vx, ry = b.vy - vy, rz = b.vz - vz, vn = rx * c.x + ry * c.y + rz * c.z; if (deep <= 0 && vn > .02) break;
      if (vn < 0) { const e = vn < -.5 ? (P && P.bounce) ?? K.bounce : 0, j = (1 + e) * vn; b.vx -= j * c.x; b.vy -= j * c.y; b.vz -= j * c.z; if (vn < -.5 && c.y < .75 && K.side) { const s = 1 - K.side; b.vx = vx + (b.vx - vx) * s; b.vz = vz + (b.vz - vz) * s; } if (vn < -.42 && !this.hush && (!b.hit || -vn > b.hit.v)) { b.hit = { v: -vn, kind: K.name, x: b.x - c.x * b.r, y: b.y - c.y * b.r, z: b.z - c.z * b.r, flat: c.y > .75, part: P }; this.tell(c.y > .75 ? 'land' : 'hit', b, b.hit); } if (vn < -.42) b.bumps = (b.bumps || 0) + (c.y > .75 ? 0 : 1); }
      if (vn < .3 && c.y > best) { on = true; best = c.y; kn = K; pt = P; nx = c.x; ny = c.y; nz = c.z; ux = vx; uy = vy; uz = vz; } if (deep <= 0) break; }
    b.on = on; b.part = pt; if (!on) { b.ux = b.uy = b.uz = 0; b.k = null; return; } b.nx = nx; b.ny = ny; b.nz = nz; b.ux = ux; b.uy = uy; b.uz = uz; b.k = kn;
    // the ground slows it, and carries it along where the ground itself moves
    let rx = b.vx - ux, ry = b.vy - uy, rz = b.vz - uz; const vn = rx * nx + ry * ny + rz * nz; rx -= vn * nx; ry -= vn * ny; rz -= vn * nz; const s = hypot(rx, ry, rz), dec = (kn.roll * max(0, ny) * (G / 9.8) ** .5 + kn.drag * s) * h, f = s > dec ? 1 - dec / s : 0; b.vx = ux + rx * f + vn * nx; b.vy = uy + ry * f + vn * ny; b.vz = uz + rz * f + vn * nz;
  }
  // in the cup, round its lip, or a hair's breadth from it
  cupped(b) {
    for (const c of this.cups) { const dx = b.x - c.x, dz = b.z - c.z, d = hypot(dx, dz); if (d > c.r + .7 || abs(b.y - c.y) > 1) { if (b.near === c) { b.near = null; if (!b.cup && b.dip && !this.hush) this.tell('lip', b, c); b.dip = false; } continue; } b.near = c; if (b.y < c.y + b.r - .035 && d < c.r + .02) b.dip = true;
      if (!b.cup && b.y < c.y + b.r * .2 && d < c.r) { b.cup = c; b.cupT = 0; this.tell('cup', b, c); } if (b.cup === c) { b.vx *= .985; b.vz *= .985; if (b.y > c.y + b.r) b.cup = null; } else if (b.on && d > c.r * .3 && d < c.r * 1.75) { const v = hypot(b.vx, b.vz); if (v < 2.4) { b.vx -= dx / d * this.help * H; b.vz -= dz / d * this.help * H; } } }
  }
  // two balls meet: they trade what goes along the line between them
  knock() {
    const B = this.balls; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (!a.live || !b.live || a.cup || b.cup || a.asleep && b.asleep) continue; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = hypot(dx, dy, dz), R = a.r + b.r; if (d >= R || d < 1e-6) continue; const nx = dx / d, ny = dy / d, nz = dz / d, e = (R - d) / 2; a.x -= nx * e; a.y -= ny * e; a.z -= nz * e; b.x += nx * e; b.y += ny * e; b.z += nz * e; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + (a.vz - b.vz) * nz; a.asleep = b.asleep = false; a.rest = b.rest = 0; if (v <= 0) continue; const k = v * .96; a.vx -= k * nx; a.vy -= k * ny; a.vz -= k * nz; b.vx += k * nx; b.vy += k * ny; b.vz += k * nz; b.told = a.told = false; this.tell('knock', a, { v, other: b, x: a.x + nx * a.r, y: a.y, z: a.z + nz * a.r }); }
  }
  tell(what, b, a) { if (!this.hush) this.on(what, b, a); }
  // what would happen: the way of the ball until a little after its first bounce. What moves is taken as it stands. o: { time: 2.4 s at most, after: .5 m past the bounce, gap: metres between points, bounces }
  ahead(b, a, v, o = {}) {
    const S = this.ghost ||= { q: new THREE.Quaternion() }, q = S.q; Object.assign(S, b, { q, told: true, bumps: 0, near: null }); const P = [[b.x, b.y, b.z]], n0 = this.n, gap = o.gap || .3, log = this.log; this.log = false; this.hush = this.frozen = true; this.strike(S, a, v); let left = -1, was = P[0], run = 0; const N = ceil((o.time || 2.4) / H); for (let i = 0; i < N && S.live && !S.asleep; i++) { this.roll(S); const d = hypot(S.x - was[0], S.y - was[1], S.z - was[2]); if (d >= gap) { P.push(was = [S.x, S.y, S.z]); run += d; } if (S.cup || S.gone) break; if (S.bumps >= (o.bounces || 1)) { if (left < 0) { left = run + (o.after ?? .9); P.bounce = P.length; } } if (left >= 0 && run > left || run > (o.far || 99)) break; }
    P.cup = !!S.cup; P.end = [S.x, S.y, S.z]; this.hush = this.frozen = false; this.n = n0; this.log = log; return P;
  }
  // ---- the same strokes again
  record() { this.log = true; this.strokes = []; }
  // put the clock back to the stroke and play it. The ball it is given rolls exactly as it did
  replay(b, s) { const [n, x, y, z, a, v] = s; this.n = n; this.acc = 0; this.put(b, x, y, z); const l = this.log; this.log = false; this.strike(b, a, v); this.log = l; }
}
const TQ = new THREE.Quaternion(), TV = new THREE.Vector3();
export { H as STEP };
