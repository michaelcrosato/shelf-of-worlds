// Loose things with weight: boxes, balls and short round posts (reels, coins, pencils) that fall, roll, stack, topple and come to rest.
//
//   const L = new Loose({ ground: (x, z, y) => height, kind: (x, z, y) => 'rug', hit: (a, b, speed, x, y, z) => { } });
//   L.solid({ x, y, z, size: [w, h, d], ry, rx, rz });                 something that never moves: a step, a ramp, a wall
//   const b = L.box({ x, y, z, ry, size: [1, 1, 1], mat: 'wood' });    L.ball({ r }); L.post({ r, h }): round, its axis along y
//   L.step(dt);  L.show(R, mat, geometry, [bodies]);                   move everything, and draw many copies of one shape
//
// How it works: fixed steps of 1/60 s, each cut in four. Contacts are found once a step and solved softly a little at a time, starting from what
// they pushed with last time, so a tower of ten blocks stands still. Things that touch and lie still fall asleep together and then cost nothing.
import * as THREE from 'three';
const { max, min, abs, hypot, sqrt, PI, exp } = Math, SUB = 4, DT = 1 / 60, H = DT / SUB, EDGE = .04, SLOP = .006;
// how heavy for its size, how it grips and bounces, and how fast rolling dies away
export const STUFF = { wood: { d: 1, f: .55, e: .12, roll: .10 }, paint: { d: 1, f: .42, e: .16, roll: .10 }, glass: { d: 2.2, f: .22, e: .38, roll: .05 }, cork: { d: .35, f: .75, e: .2, roll: .5 }, rubber: { d: .7, f: .9, e: .68, roll: .22 }, metal: { d: 3, f: .35, e: .2, roll: .06 }, card: { d: .25, f: .6, e: .05, roll: .6 },
  wool: { d: .2, f: .9, e: .15, roll: 1.4 }, rug: { d: 1, f: .8, e: .02, roll: .55 }, cloth: { d: 1, f: .9, e: 0, roll: 1.2 } };
let NEXT = 1;
class Body {
  constructor(o, kind) {
    Object.assign(this, { id: NEXT++, kind, x: o.x || 0, y: o.y || 0, z: o.z || 0, qx: 0, qy: 0, qz: 0, qw: 1, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, hx: 0, hy: 0, hz: 0, r: 0, im: 0, ix: 0, iy: 0, iz: 0, mass: 0, mat: o.mat || 'wood', fr: .5, re: 0, roll: .1, still: 0, asleep: false, fixed: false, kin: false, held: false, off: false, ax: 0, ay: 0, az: 0,
      tx: 0, ty: 0, tz: 0, touch: 0, root: null, rs: 0, tint: o.tint || null, name: o.name || '', set: null, slot: 0, dirty: true, px: 0, py: 0, pz: 0, p0: 0, p1: 0, p2: 0, p3: 1, hinge: null, floor: '', on: 0, seen: -1, ghost: false, size: 1, rx: 0, ry: 0, rz: 0 });
    this.R = new Float64Array(9); this.J = new Float64Array(6); const m = STUFF[this.mat] || STUFF.wood; this.fr = o.f ?? m.f; this.re = o.e ?? m.e; this.roll = o.roll ?? m.roll;
    if (kind === 0) { [this.hx, this.hy, this.hz] = o.size.map(v => v / 2); const v = 8 * this.hx * this.hy * this.hz; this.mass = o.mass ?? v * m.d; const k = 3 / this.mass, a = this.hx ** 2, b = this.hy ** 2, c = this.hz ** 2; this.I = [k / (b + c), k / (a + c), k / (a + b)]; this.rad = hypot(this.hx, this.hy, this.hz); }
    else if (kind === 1) { this.r = o.r; this.mass = o.mass ?? 4 / 3 * PI * o.r ** 3 * m.d; const k = 2.5 / (this.mass * o.r * o.r); this.I = [k, k, k]; this.rad = o.r; this.hx = this.hy = this.hz = o.r; }
    else { this.r = o.r; this.hy = o.h / 2; this.hx = this.hz = o.r; this.mass = o.mass ?? PI * o.r ** 2 * o.h * m.d; const s = 12 / (this.mass * (3 * o.r ** 2 + o.h ** 2)); this.I = [s, 2 / (this.mass * o.r ** 2), s]; this.rad = hypot(o.r, this.hy); }
    this.im = 1 / this.mass; this.turn(o.rx || 0, o.ry || 0, o.rz || 0);
  }
  turn(rx, ry, rz) { E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); this.qx = Q.x; this.qy = Q.y; this.qz = Q.z; this.qw = Q.w; this.spin(); this.still = 0; this.dirty = true; this.keep(); }
  keep() { this.px = this.x; this.py = this.y; this.pz = this.z; this.p0 = this.qx; this.p1 = this.qy; this.p2 = this.qz; this.p3 = this.qw; }
  // the turned axes, the reach along x, y and z, and how hard it is to turn as it lies now
  spin() {
    const { qx: x, qy: y, qz: z, qw: w, R } = this; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y);
    if (this.kind === 1) { this.ax = this.ay = this.az = this.r; } else if (this.kind === 0) { const { hx: a, hy: b, hz: c } = this; this.ax = abs(R[0]) * a + abs(R[1]) * b + abs(R[2]) * c; this.ay = abs(R[3]) * a + abs(R[4]) * b + abs(R[5]) * c; this.az = abs(R[6]) * a + abs(R[7]) * b + abs(R[8]) * c; } else { const r = this.r, h = this.hy;
      this.ax = abs(R[1]) * h + r * sqrt(max(0, 1 - R[1] * R[1])); this.ay = abs(R[4]) * h + r * sqrt(max(0, 1 - R[4] * R[4])); this.az = abs(R[7]) * h + r * sqrt(max(0, 1 - R[7] * R[7])); }
    const J = this.J; if (this.hinge) { const a = this.hinge, k = a[3]; J[0] = a[0] * a[0] * k; J[1] = a[1] * a[1] * k; J[2] = a[2] * a[2] * k; J[3] = a[0] * a[1] * k; J[4] = a[0] * a[2] * k; J[5] = a[1] * a[2] * k; return; }
    if (!this.im) { J.fill(0); return; } const [a, b, c] = this.I; J[0] = R[0] * R[0] * a + R[1] * R[1] * b + R[2] * R[2] * c; J[1] = R[3] * R[3] * a + R[4] * R[4] * b + R[5] * R[5] * c; J[2] = R[6] * R[6] * a + R[7] * R[7] * b + R[8] * R[8] * c; J[3] = R[0] * R[3] * a + R[1] * R[4] * b + R[2] * R[5] * c;
      J[4] = R[0] * R[6] * a + R[1] * R[7] * b + R[2] * R[8] * c; J[5] = R[3] * R[6] * a + R[4] * R[7] * b + R[5] * R[8] * c;
  }
  // turn only about one line through the middle, like a seesaw. axis [x, y, z]
  pin(x, y, z) { const l = hypot(x, y, z), k = this.kind === 0 ? [this.hx ** 2, this.hy ** 2, this.hz ** 2] : [0, 0, 0]; void k; this.hinge = [x / l, y / l, z / l, 3 / (this.mass * (this.hx ** 2 + this.hy ** 2))]; this.im = 0; this.spin(); return this; }
  stop() { this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = 0; }
  get up() { return this.R[4]; } // 1 upright, 0 on its side
  get speed() { return hypot(this.vx, this.vy, this.vz); }
  // a point of its own, out in the world
  at(a, b, c, o = {}) { const R = this.R; o.x = this.x + R[0] * a + R[1] * b + R[2] * c; o.y = this.y + R[3] * a + R[4] * b + R[5] * c; o.z = this.z + R[6] * a + R[7] * b + R[8] * c; return o; }
  // a knock at a point: j is weight times speed
  knock(jx, jy, jz, x = this.x, y = this.y, z = this.z) { if (this.fixed || this.kin) return; const J = this.J, rx = x - this.x, ry = y - this.y, rz = z - this.z, a = ry * jz - rz * jy, b = rz * jx - rx * jz, c = rx * jy - ry * jx; this.vx += jx * this.im; this.vy += jy * this.im; this.vz += jz * this.im; this.wx += J[0] * a + J[3] * b + J[4] * c;
    this.wy += J[3] * a + J[1] * b + J[5] * c; this.wz += J[4] * a + J[5] * b + J[2] * c; this.wake(); }
  wake() { if (this.asleep) { this.asleep = false; this.keep(); } this.still = 0; }
}
const E = new THREE.Euler(), Q = new THREE.Quaternion();
// where two things touch: the way out of the first into the second, and up to four points
class Touch {
  constructor(a, b) { this.a = a; this.b = b; this.n = 0; this.nx = 0; this.ny = 1; this.nz = 0; this.age = 0; this.mark = 0; this.P = Array.from({ length: 4 }, () => new Point()); this.O = Array.from({ length: 4 }, () => new Point()); this.fr = 0; this.re = 0; this.fresh = true; }
}
class Point { constructor() { this.x = this.y = this.z = this.s = 0; this.jn = this.jt = this.ju = this.top = 0; this.ax = this.ay = this.az = this.bx = this.by = this.bz = 0; this.mn = this.mt = this.mu = 0; this.v0 = 0; this.s0 = 0; this.lx = this.ly = this.lz = 0; } }
const CL = Array.from({ length: 16 }, () => [0, 0, 0]), CM = Array.from({ length: 16 }, () => [0, 0, 0]), FOUND = Array.from({ length: 16 }, () => [0, 0, 0, 0]);
let found = 0; const put = (x, y, z, s) => { if (found < 16) { const f = FOUND[found++]; f[0] = x; f[1] = y; f[2] = z; f[3] = s; } };

export class Loose {
  constructor(o = {}) { this.o = o; this.g = o.g ?? 24; this.list = []; this.solids = []; this.grid = new Map(); this.touches = new Map(); this.sets = []; this.left = 0; this.live = []; this.stamp = 0; this.alpha = 1; this.awake = 0; this.kind = o.kind || (() => 'wood'); }
  add(b) { this.list.push(b); return b; }
  box(o) { return this.add(new Body(o, 0)); } ball(o) { return this.add(new Body(o, 1)); } post(o) { return this.add(new Body(o, 2)); }
  // never moves. Kept on a grid so that only what is near is looked at
  solid(o) { const b = new Body({ ...o, mass: 1 }, 0); b.fixed = true; b.im = 0; b.spin(); b.asleep = true; this.solids.push(b); this.hash(b, true); return b; }
  hash(b, on) { for (let i = Math.floor((b.x - b.ax - .2) / 4); i <= Math.floor((b.x + b.ax + .2) / 4); i++) for (let k = Math.floor((b.z - b.az - .2) / 4); k <= Math.floor((b.z + b.az + .2) / 4); k++) { const q = i * 4096 + k; let L = this.grid.get(q); if (!L) this.grid.set(q, L = []); if (on) L.push(b);
    else { const n = L.indexOf(b); if (n >= 0) L.splice(n, 1); } } }
  unsolid(b) { this.hash(b, false); this.solids = this.solids.filter(s => s !== b); this.stir(b.x, b.y, b.z, b.rad + .4); }
  // moved by the game, not by weight: a wagon, a gate. Set its speed and it carries what stands on it
  mover(o) { const b = this.box({ ...o, mass: 1 }); b.kin = true; b.im = 0; b.spin(); b.asleep = true; return b; }
  // put something down somewhere, standing still. sleep: at rest already
  place(b, x, y, z, ry = 0, sleep = false, rx = 0, rz = 0) { this.stir(b.x, b.y, b.z, b.rad + .2, b); b.x = x; b.y = y; b.z = z; b.stop(); b.turn(rx, ry, rz); b.held = b.off = false; b.asleep = sleep; b.dirty = true; this.forget(b); if (!sleep) this.stir(x, y, z, b.rad, b); }
  forget(b) { for (const [k, t] of this.touches) if (t.a === b || t.b === b) this.touches.delete(k); }
  // wake what lies near a place
  stir(x, y, z, r, not) { for (const b of this.list) if (b !== not && b.asleep && !b.kin && abs(b.x - x) < b.ax + r && abs(b.y - y) < b.ay + r && abs(b.z - z) < b.az + r) b.wake(); }
  // ---- time
  step(dt) {
    this.left = min(this.left + dt, DT * 4); let n = 0; while (this.left >= DT - 1e-6) { this.left -= DT; this.tick(); n++; } this.alpha = this.left / DT; this.draw(); return n;
  }
  tick() {
    const g = this.g, live = this.live; live.length = 0; for (const b of this.list) if (!b.asleep && !b.held && !b.off) { live.push(b); b.keep(); b.touch = 0; b.on = this.stamp + 1; b.root = b; } this.awake = live.length; if (!live.length) return; this.stamp++;
    this.pairs(); const C = this.C ||= []; C.length = 0; for (const [k, t] of this.touches) { if (t.mark !== this.stamp) { if (t.b.on !== this.stamp && !(t.a && t.a.on === this.stamp)) continue; this.touches.delete(k); if (t.n && t.a && !t.a.fixed) { const s = t.a.asleep ? t.a : t.b.asleep ? t.b : null; if (s && !s.kin) s.wake(); } continue;
      } if (t.n) C.push(t); }
    for (const t of C) this.ready(t); for (let s = 0; s < SUB; s++) {
      for (const b of live) { if (b.kin) continue; if (b.im) { b.vy -= g * H; const v2 = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz; if (v2 > 1600) { const k = 40 / sqrt(v2); b.vx *= k; b.vy *= k; b.vz *= k; } } const w2 = b.wx * b.wx + b.wy * b.wy + b.wz * b.wz; if (w2 > 1200) { const k = 34.6 / sqrt(w2); b.wx *= k; b.wy *= k; b.wz *= k; } }
      for (const t of C) this.warm(t); for (const t of C) this.solve(t, true); for (const b of live) { b.tx += b.vx * H; b.ty += b.vy * H; b.tz += b.vz * H; b.rx += b.wx * H; b.ry += b.wy * H; b.rz += b.wz * H; } for (const t of C) this.solve(t, false);
    }
    for (const t of C) this.bounce(t);
    // carry the moves over, turn, tire and fall asleep
    for (const b of live) {
      b.x += b.tx; b.y += b.ty; b.z += b.tz; const a = b.rx * .5, c = b.ry * .5, d = b.rz * .5, { qx, qy, qz, qw } = b; b.qx += a * qw + c * qz - d * qy; b.qy += c * qw + d * qx - a * qz; b.qz += d * qw + a * qy - c * qx; b.qw += -a * qx - c * qy - d * qz; const l = 1 / hypot(b.qx, b.qy, b.qz, b.qw); b.qx *= l; b.qy *= l; b.qz *= l; b.qw *= l;
        b.tx = b.ty = b.tz = b.rx = b.ry = b.rz = 0; b.spin(); b.dirty = true; if (b.kin) continue;
      const air = exp(-DT * (b.kind === 1 ? .03 : .10)); b.vx *= air; b.vy *= air; b.vz *= air; const R = b.touch && b.kind ? exp(-DT * (b.roll + b.touch)) : exp(-DT * .25); b.wx *= R; b.wy *= R; b.wz *= R; if (b.touch && b.kind) { const k = exp(-DT * (b.roll + b.touch) * .5); b.vx *= k; b.vz *= k; }
      const slow = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz < .020 && b.wx * b.wx + b.wy * b.wy + b.wz * b.wz < .030; b.still = slow ? b.still + DT : 0; b.root = b; if (b.y < -30) { b.stop(); b.asleep = true; this.o.lost?.(b); }
    }
    const up = b => { while (b.root !== b) b = b.root = b.root.root || b.root; return b; }; for (const t of C) if (t.a && t.a.im && t.b.im && t.a.on === this.stamp && t.b.on === this.stamp) { const p = up(t.a), q = up(t.b); if (p !== q) p.root = q; } for (const b of live) if (!b.kin) b.rs = 9;
      for (const b of live) if (!b.kin) { const r = up(b); r.rs = min(r.rs, b.still); } for (const b of live) if (!b.kin && up(b).rs > .4) { b.asleep = true; b.stop(); b.keep(); }
    for (const b of live) if (b.kin && !b.vx && !b.vy && !b.vz && !b.wy) b.asleep = true;
  }
  // ---- who touches whom
  pairs() {
    const live = this.live, all = this.list; for (const a of live) {
      for (const b of all) { if (b === a || b.held || b.off || a.kin && b.kin || !b.asleep && b.id < a.id) continue; if (abs(a.x - b.x) > a.ax + b.ax + EDGE || abs(a.z - b.z) > a.az + b.az + EDGE || abs(a.y - b.y) > a.ay + b.ay + EDGE) continue; const [p, q] = a.id < b.id ? [a, b] : [b, a]; this.meet(p, q); }
      if (a.kin) continue; const m = this.stamp; for (let i = Math.floor((a.x - a.ax) / 4); i <= Math.floor((a.x + a.ax) / 4); i++) for (let k = Math.floor((a.z - a.az) / 4); k <= Math.floor((a.z + a.az) / 4); k++) { const L = this.grid.get(i * 4096 + k);
        if (L) for (const b of L) { if (b.seen === m * 512 + a.id % 512) continue; b.seen = m * 512 + a.id % 512; if (abs(a.x - b.x) > a.ax + b.ax + EDGE || abs(a.z - b.z) > a.az + b.az + EDGE || abs(a.y - b.y) > a.ay + b.ay + EDGE) continue; this.meet(b, a); } }
      if (a.im) this.land(a); }
  }
  touch(a, b, key) { let t = this.touches.get(key); if (!t) { this.touches.set(key, t = new Touch(a, b)); const p = a ? a.fr : .6; t.fr = sqrt(p * b.fr); t.re = a ? max(a.re, b.re) * (a.fixed ? .9 : 1) : b.re; } t.mark = this.stamp; return t; }
  meet(a, b) {
    found = 0; N[0] = 0; N[1] = 1; N[2] = 0; const ka = a.kind, kb = b.kind; let flip = false, ok; if (!ka && !kb) ok = boxBox(a, b); else if (!ka && kb === 1) ok = boxBall(a, b); else if (ka === 1 && !kb) { ok = boxBall(b, a); flip = true; } else if (ka === 1 && kb === 1) ok = ballBall(a, b); else if (!ka && kb === 2) ok = boxPost(a, b);
      else if (ka === 2 && !kb) { ok = boxPost(b, a); flip = true; } else if (ka === 2 && kb === 1) ok = postBall(a, b); else if (ka === 1 && kb === 2) { ok = postBall(b, a); flip = true; } else ok = postPost(a, b);
    if (!ok || !found) return; if (flip) { N[0] = -N[0]; N[1] = -N[1]; N[2] = -N[2]; } const key = a.id * 65536 + b.id; if (this.touches.get(key)?.mark === this.stamp) return; const t = this.touch(a, b, key); this.fill(t);
    if (a.asleep !== b.asleep && !a.fixed) { const s = a.asleep ? a : b, w = a.asleep ? b : a; if (!s.kin && (w.kin ? w.vx || w.vz || w.vy : t.fresh || w.vx * w.vx + w.vy * w.vy + w.vz * w.vz + (w.wx * w.wx + w.wy * w.wy + w.wz * w.wz) * w.rad * w.rad > .05)) this.join(s); } t.fresh = false;
  }
  // knocked awake: it joins in at once, or the knock would be lost on it
  join(s) { s.wake(); s.keep(); s.on = this.stamp; s.root = s; s.touch = 0; this.live.push(s); }
  // on the ground itself
  land(b) {
    const G = this.o.ground; if (!G) return; const y = b.y - b.ay - .3, g0 = G(b.x, b.z, b.y); if (y > g0 + 1.2 && b.rad < 3) return; found = 0; const e = .15;
      if (b.kind === 1) { const gx = (G(b.x + e, b.z, b.y) - G(b.x - e, b.z, b.y)) / (2 * e), gz = (G(b.x, b.z + e, b.y) - G(b.x, b.z - e, b.y)) / (2 * e), k = abs(gx) + abs(gz) < 3 ? 1 / hypot(gx, 1, gz) : 1; N[0] = k < 1 ? -gx * k : 0; N[1] = k; N[2] = k < 1 ? -gz * k : 0; const s = (b.y - g0) * k - b.r;
      if (s < EDGE) put(b.x - N[0] * b.r, b.y - N[1] * b.r, b.z - N[2] * b.r, s); }
    else { let gx = (G(b.x + e, b.z, b.y) - G(b.x - e, b.z, b.y)) / (2 * e), gz = (G(b.x, b.z + e, b.y) - G(b.x, b.z - e, b.y)) / (2 * e); if (abs(gx) + abs(gz) > 3) gx = gz = 0; const k = 1 / hypot(gx, 1, gz); N[0] = -gx * k; N[1] = k; N[2] = -gz * k;
      const one = p => { const s = (p.y - G(p.x, p.z, p.y + .25)) * k; if (s < EDGE) put(p.x, p.y, p.z, max(s, -.6)); }; if (!b.kind) { for (let i = 0; i < 8; i++) one(b.at(i & 1 ? b.hx : -b.hx, i & 2 ? b.hy : -b.hy, i & 4 ? b.hz : -b.hz, TMP)); } else rim(b, 0, 1, 0, one); }
    if (!found) return; const t = this.touch(null, b, b.id); const k = this.kind(b.x, b.z, b.y), m = STUFF[k] || STUFF.wood; b.floor = k; t.fr = sqrt(m.f * b.fr); t.re = b.re * (m.e < .05 ? .2 : 1); if (b.kind) b.touch = max(b.touch, m.roll); this.fill(t);
  }
  // take the found points, no more than four, and carry over what each pushed with last time
  fill(t) {
    if (found > 4) { // keep the deepest, then the three furthest apart
      let a = 0; for (let i = 1; i < found; i++) if (FOUND[i][3] < FOUND[a][3] - 1e-4) a = i; [FOUND[0], FOUND[a]] = [FOUND[a], FOUND[0]];
        for (let k = 1; k < 4; k++) { let b = k, bd = -1; for (let i = k; i < found; i++) { let d = 1e9; for (let j = 0; j < k; j++) d = min(d, (FOUND[i][0] - FOUND[j][0]) ** 2 + (FOUND[i][1] - FOUND[j][1]) ** 2 + (FOUND[i][2] - FOUND[j][2]) ** 2); if (d > bd) { bd = d; b = i; } } [FOUND[k], FOUND[b]] = [FOUND[b], FOUND[k]]; } found = 4; }
    const O = t.P, P = t.O, b = t.b, on = t.n; t.P = P; t.O = O; t.nx = N[0]; t.ny = N[1]; t.nz = N[2]; t.n = found;
      for (let i = 0; i < found; i++) { const p = P[i], f = FOUND[i], dx = f[0] - b.x, dy = f[1] - b.y, dz = f[2] - b.z, R = b.R; p.x = f[0]; p.y = f[1]; p.z = f[2]; p.s = f[3]; p.lx = R[0] * dx + R[3] * dy + R[6] * dz; p.ly = R[1] * dx + R[4] * dy + R[7] * dz; p.lz = R[2] * dx + R[5] * dy + R[8] * dz; p.jn = p.jt = p.ju = 0; let bd = b.kind === 1 ? 9 : .04;
      for (let j = 0; j < on; j++) { const o = O[j], d = b.kind === 1 ? 0 : (o.lx - p.lx) ** 2 + (o.ly - p.ly) ** 2 + (o.lz - p.lz) ** 2; if (d < bd) { bd = d; p.jn = o.jn; p.jt = o.jt; p.ju = o.ju; } } }
  }
  // ---- pushing apart
  ready(t) {
    const { a, b, nx, ny, nz } = t; if (abs(nx) > .7) { const l = hypot(nx, ny); t.t1x = -ny / l; t.t1y = nx / l; t.t1z = 0; } else { const l = hypot(ny, nz); t.t1x = 0; t.t1y = nz / l; t.t1z = -ny / l; } t.t2x = ny * t.t1z - nz * t.t1y; t.t2y = nz * t.t1x - nx * t.t1z; t.t2z = nx * t.t1y - ny * t.t1x;
    const A = t.A = a && a.on === this.stamp ? a : null, B = t.B = b.on === this.stamp ? b : null, ia = A ? A.im : 0, ib = B ? B.im : 0; t.ia = ia; t.ib = ib;
    if (a) { if (a.kind) a.touch = max(a.touch, STUFF[b.mat]?.f > .6 ? .25 : .03); if (b.kind) b.touch = max(b.touch, STUFF[a.mat]?.f > .6 ? .25 : .03); }
    const soft = !A || !B || !ia || !ib ? 2 : 1, hz = min(30, .25 / H) * soft, om = 2 * PI * hz, a1 = 20 + H * om, a2 = H * om * a1, a3 = 1 / (1 + a2); t.rate = om / a1; t.ms = a2 * a3; t.is = a3; let hard = 0, hx = 0, hy = 0, hz2 = 0;
    for (let i = 0; i < t.n; i++) { const p = t.P[i]; p.ax = a ? p.x - a.x : 0; p.ay = a ? p.y - a.y : 0; p.az = a ? p.z - a.z : 0; p.bx = p.x - b.x; p.by = p.y - b.y; p.bz = p.z - b.z; p.mn = 1 / (ia + ib + ang(A, p.ax, p.ay, p.az, nx, ny, nz) + ang(B, p.bx, p.by, p.bz, nx, ny, nz) + 1e-9);
      p.mt = 1 / (ia + ib + ang(A, p.ax, p.ay, p.az, t.t1x, t.t1y, t.t1z) + ang(B, p.bx, p.by, p.bz, t.t1x, t.t1y, t.t1z) + 1e-9); p.mu = 1 / (ia + ib + ang(A, p.ax, p.ay, p.az, t.t2x, t.t2y, t.t2z) + ang(B, p.bx, p.by, p.bz, t.t2x, t.t2y, t.t2z) + 1e-9); p.top = 0; rel(A, B, p); p.v0 = D[0] * nx + D[1] * ny + D[2] * nz;
      if (p.v0 < hard && p.s < .02) { hard = p.v0; hx = p.x; hy = p.y; hz2 = p.z; } }
    if (hard < -.8 && this.o.hit) this.o.hit(a, b, -hard, hx, hy, hz2);
  }
  warm(t) { const { A, B, nx, ny, nz, t1x, t1y, t1z, t2x, t2y, t2z } = t; for (let i = 0; i < t.n; i++) { const p = t.P[i]; push(A, B, p, nx * p.jn + t1x * p.jt + t2x * p.ju, ny * p.jn + t1y * p.jt + t2y * p.ju, nz * p.jn + t1z * p.jt + t2z * p.ju); } }
  solve(t, bias) {
    const { A, B, a, b, nx, ny, nz, t1x, t1y, t1z, t2x, t2y, t2z } = t; for (let i = 0; i < t.n; i++) {
      const p = t.P[i]; let mx = 0, my = 0, mz = 0; if (B) { mx = b.tx + b.ry * p.bz - b.rz * p.by; my = b.ty + b.rz * p.bx - b.rx * p.bz; mz = b.tz + b.rx * p.by - b.ry * p.bx; } if (A) { mx -= a.tx + a.ry * p.az - a.rz * p.ay; my -= a.ty + a.rz * p.ax - a.rx * p.az; mz -= a.tz + a.rx * p.ay - a.ry * p.ax; } const s = p.s + mx * nx + my * ny + mz * nz;
      let bi = 0, ms = 1, is = 0; if (s > 0) bi = s / H; else if (bias) { bi = max(t.rate * min(0, s + SLOP), -5); ms = t.ms; is = t.is; }
      rel(A, B, p); let j = -p.mn * ms * (D[0] * nx + D[1] * ny + D[2] * nz + bi) - is * p.jn, n = max(0, p.jn + j); j = n - p.jn; p.jn = n; if (n > p.top) p.top = n; push(A, B, p, nx * j, ny * j, nz * j);
      const lim = t.fr * p.jn; rel(A, B, p); let u = max(-lim, min(lim, p.jt - p.mt * (D[0] * t1x + D[1] * t1y + D[2] * t1z))), w = max(-lim, min(lim, p.ju - p.mu * (D[0] * t2x + D[1] * t2y + D[2] * t2z))); const du = u - p.jt, dw = w - p.ju; p.jt = u; p.ju = w; push(A, B, p, t1x * du + t2x * dw, t1y * du + t2y * dw, t1z * du + t2z * dw);
    }
  }
  bounce(t) { if (t.re <= 0) return; const { A, B, nx, ny, nz } = t; for (let i = 0; i < t.n; i++) { const p = t.P[i]; if (p.v0 > -1.2 || !p.top) continue; rel(A, B, p); const v = D[0] * nx + D[1] * ny + D[2] * nz, j = max(0, -p.mn * (v + t.re * p.v0)); p.jn += j; push(A, B, p, nx * j, ny * j, nz * j); } }
  // ---- for the player: what is underfoot, and what is in the way
  // the top of the highest loose thing under a place, no higher than y
  top(x, z, y, not) { let h = -1e9, who = null; for (const b of this.list) { if (b.held || b.off || b === not || abs(b.x - x) > b.ax || abs(b.z - z) > b.az || b.y - b.ay > y || b.rad < .3 || b.ghost) continue; const t = topOf(b, x, z); if (t <= y && t > h) { h = t; who = b; } } this.on = who; return h; }
  // the nearest point of a thing to a post standing at x, z from y0 to y1. Fills P[x, y, z] and returns how far off it is
  gap(b, x, z, y0, y1) { let y = max(y0, min(y1, b.y)); for (let i = 0; i < 2; i++) { nearest(b, x, y, z); y = max(y0, min(y1, NP[1])); } const d = hypot(x - NP[0], z - NP[2]); return abs(NP[1] - y) > .02 ? 9 : NP[3] ? 0 : d; }
  get near() { return NP; }
  // ---- drawing: one call for every copy of a shape
  show(R, mat, geo, list, o = {}) { const n = list.length, a = new Float32Array(n * 4); list.forEach((b, i) => { const c = b.tint || [1, 1, 1]; a.set([sqrt(max(0, c[0]) / 2), sqrt(max(0, c[1]) / 2), sqrt(max(0, c[2]) / 2), .5], i * 4); }); geo.setAttribute('iTint', new THREE.InstancedBufferAttribute(a, 4)); const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const s = { m, list }; list.forEach((b, i) => { b.set = s; b.slot = i; b.dirty = true; }); this.sets.push(s); R.add(m, { actor: true, cast: true, ...o }); this.draw(true); return m; }
  draw(all) {
    const k = this.alpha; for (const s of this.sets) { let ch = false; const M = s.m.instanceMatrix.array;
      for (let i = 0; i < s.list.length; i++) { const b = s.list[i]; if (!all && !b.dirty && b.asleep) continue; ch = true; b.dirty = !b.asleep; const o = i * 16; if (b.off) { M.fill(0, o, o + 16); M[o + 15] = 1; continue; } const f = b.asleep || b.held ? 1 : k, z = b.size || 1;
      let x = b.p0 + (b.qx - b.p0) * f, y = b.p1 + (b.qy - b.p1) * f, w = b.p2 + (b.qz - b.p2) * f, q = b.p3 + (b.qw - b.p3) * f; const l = 1 / hypot(x, y, w, q); x *= l; y *= l; w *= l; q *= l;
      M[o] = (1 - 2 * (y * y + w * w)) * z; M[o + 1] = 2 * (x * y + w * q) * z; M[o + 2] = 2 * (x * w - y * q) * z; M[o + 3] = 0; M[o + 4] = 2 * (x * y - w * q) * z; M[o + 5] = (1 - 2 * (x * x + w * w)) * z; M[o + 6] = 2 * (y * w + x * q) * z; M[o + 7] = 0; M[o + 8] = 2 * (x * w + y * q) * z; M[o + 9] = 2 * (y * w - x * q) * z;
        M[o + 10] = (1 - 2 * (x * x + y * y)) * z; M[o + 11] = 0; M[o + 12] = b.px + (b.x - b.px) * f; M[o + 13] = b.py + (b.y - b.py) * f; M[o + 14] = b.pz + (b.z - b.pz) * f; M[o + 15] = 1; } if (ch) s.m.instanceMatrix.needsUpdate = true; }
  }
}
// ---- small sums
const D = [0, 0, 0], N = [0, 1, 0], TMP = {}, NP = [0, 0, 0, false];
const ang = (b, rx, ry, rz, x, y, z) => { if (!b || !b.im && !b.hinge) return 0; const a = ry * z - rz * y, c = rz * x - rx * z, d = rx * y - ry * x, J = b.J; return a * (J[0] * a + J[3] * c + J[4] * d) + c * (J[3] * a + J[1] * c + J[5] * d) + d * (J[4] * a + J[5] * c + J[2] * d); };
const rel = (A, B, p) => { let x = 0, y = 0, z = 0; if (B) { x = B.vx + B.wy * p.bz - B.wz * p.by; y = B.vy + B.wz * p.bx - B.wx * p.bz; z = B.vz + B.wx * p.by - B.wy * p.bx; } if (A) { x -= A.vx + A.wy * p.az - A.wz * p.ay; y -= A.vy + A.wz * p.ax - A.wx * p.az; z -= A.vz + A.wx * p.ay - A.wy * p.ax; } D[0] = x; D[1] = y; D[2] = z; };
const push = (A, B, p, x, y, z) => { if (B && (B.im || B.hinge)) { const a = p.by * z - p.bz * y, c = p.bz * x - p.bx * z, d = p.bx * y - p.by * x, J = B.J; B.vx += x * B.im; B.vy += y * B.im; B.vz += z * B.im; B.wx += J[0] * a + J[3] * c + J[4] * d; B.wy += J[3] * a + J[1] * c + J[5] * d; B.wz += J[4] * a + J[5] * c + J[2] * d;
  } if (A && (A.im || A.hinge)) { const a = p.ay * z - p.az * y, c = p.az * x - p.ax * z, d = p.ax * y - p.ay * x, J = A.J; A.vx -= x * A.im; A.vy -= y * A.im; A.vz -= z * A.im; A.wx -= J[0] * a + J[3] * c + J[4] * d; A.wy -= J[3] * a + J[1] * c + J[5] * d; A.wz -= J[4] * a + J[5] * c + J[2] * d; } };
// ---- two boxes: try every way they could be apart, then lay one face on the other and keep what overlaps
const CC = new Float64Array(9), AC = new Float64Array(9), DA = [0, 0, 0], DB = [0, 0, 0], HA = [0, 0, 0], HB = [0, 0, 0];
function boxBox(a, b) {
  const A = a.R, B = b.R, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; HA[0] = a.hx; HA[1] = a.hy; HA[2] = a.hz; HB[0] = b.hx; HB[1] = b.hy; HB[2] = b.hz;
  for (let i = 0; i < 3; i++) { DA[i] = dx * A[i] + dy * A[3 + i] + dz * A[6 + i]; DB[i] = dx * B[i] + dy * B[3 + i] + dz * B[6 + i]; for (let j = 0; j < 3; j++) { const c = A[i] * B[j] + A[3 + i] * B[3 + j] + A[6 + i] * B[6 + j]; CC[i * 3 + j] = c; AC[i * 3 + j] = abs(c) + 1e-7; } }
  let best = -1e9, ax = -1; for (let i = 0; i < 3; i++) { const s = abs(DA[i]) - HA[i] - HB[0] * AC[i * 3] - HB[1] * AC[i * 3 + 1] - HB[2] * AC[i * 3 + 2]; if (s > EDGE) return false; if (s > best + (ax < 0 ? 0 : .003)) { best = s; ax = i; } } for (let j = 0; j < 3; j++) { const s = abs(DB[j]) - HB[j] - HA[0] * AC[j] - HA[1] * AC[3 + j] - HA[2] * AC[6 + j];
    if (s > EDGE) return false; if (s > best + .004) { best = s; ax = 3 + j; } }
  let ei = -1, ej = 0, eb = best + .012, elx = 0, ely = 0, elz = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const c = CC[i * 3 + j], q = 1 - c * c; if (q < .01) continue;
    const lx = A[3 + i] * B[6 + j] - A[6 + i] * B[3 + j], ly = A[6 + i] * B[j] - A[i] * B[6 + j], lz = A[i] * B[3 + j] - A[3 + i] * B[j], il = 1 / sqrt(q), i1 = (i + 1) % 3, i2 = (i + 2) % 3, j1 = (j + 1) % 3, j2 = (j + 2) % 3, ra = HA[i1] * AC[i2 * 3 + j] + HA[i2] * AC[i1 * 3 + j], rb = HB[j1] * AC[i * 3 + j2] + HB[j2] * AC[i * 3 + j1],
    d = dx * lx + dy * ly + dz * lz, s = (abs(d) - ra - rb) * il; if (s > EDGE) return false; if (s > eb) { eb = s; ei = i; ej = j; const k = d < 0 ? -il : il; elx = lx * k; ely = ly * k; elz = lz * k; } }
  if (ei >= 0) { // edge on edge: one point between them
    let px = a.x, py = a.y, pz = a.z, qx = b.x, qy = b.y, qz = b.z; for (let k = 0; k < 3; k++) { if (k !== ei) { const s = A[k] * elx + A[3 + k] * ely + A[6 + k] * elz > 0 ? HA[k] : -HA[k]; px += A[k] * s; py += A[3 + k] * s; pz += A[6 + k] * s; } if (k !== ej) { const s = B[k] * elx + B[3 + k] * ely + B[6 + k] * elz > 0 ? -HB[k] : HB[k]; qx += B[k] * s;
      qy += B[3 + k] * s; qz += B[6 + k] * s; } }
    const ux = A[ei], uy = A[3 + ei], uz = A[6 + ei], vx = B[ej], vy = B[3 + ej], vz = B[6 + ej], wx = px - qx, wy = py - qy, wz = pz - qz, bb = ux * vx + uy * vy + uz * vz, d1 = ux * wx + uy * wy + uz * wz, e1 = vx * wx + vy * wy + vz * wz, den = 1 - bb * bb, s = max(-HA[ei], min(HA[ei], (bb * e1 - d1) / den)),
      t = max(-HB[ej], min(HB[ej], (e1 - bb * d1) / den)); px += ux * s; py += uy * s; pz += uz * s; qx += vx * t; qy += vy * t; qz += vz * t; N[0] = elx; N[1] = ely; N[2] = elz; put((px + qx) / 2, (py + qy) / 2, (pz + qz) / 2, eb); return true; }
  const fa = ax < 3, X = fa ? a : b, Y = fa ? b : a, i = ax % 3, RX = X.R, RY = Y.R, hx = fa ? HA : HB, hy = fa ? HB : HA, sg = (fa ? DA[i] : -DB[i]) < 0 ? -1 : 1, nx = RX[i] * sg, ny = RX[3 + i] * sg, nz = RX[6 + i] * sg; let k = 0, bk = -1, ks = 1;
    for (let j = 0; j < 3; j++) { const d = nx * RY[j] + ny * RY[3 + j] + nz * RY[6 + j]; if (abs(d) > bk) { bk = abs(d); k = j; ks = d > 0 ? -1 : 1; } }
  const u = (k + 1) % 3, v = (k + 2) % 3, cx = Y.x + RY[k] * ks * hy[k], cy = Y.y + RY[3 + k] * ks * hy[k], cz = Y.z + RY[6 + k] * ks * hy[k]; let P = CL, S = CM, n = 4;
    for (let c = 0; c < 4; c++) { const su = c === 0 || c === 3 ? hy[u] : -hy[u], sv = c < 2 ? hy[v] : -hy[v], p = P[c]; p[0] = cx + RY[u] * su + RY[v] * sv; p[1] = cy + RY[3 + u] * su + RY[3 + v] * sv; p[2] = cz + RY[6 + u] * su + RY[6 + v] * sv; }
  for (let e = 1; e < 3; e++) { const w = (i + e) % 3; for (let q = -1; q < 2; q += 2) { const wx = RX[w] * q, wy = RX[3 + w] * q, wz = RX[6 + w] * q, off = wx * X.x + wy * X.y + wz * X.z + hx[w]; let m = 0;
    for (let c = 0; c < n; c++) { const p = P[c], r = P[(c + 1) % n], d0 = p[0] * wx + p[1] * wy + p[2] * wz - off, d1 = r[0] * wx + r[1] * wy + r[2] * wz - off;
    if (d0 <= 0) { const o = S[m++]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; } if (d0 * d1 < 0 && m < 15) { const f = d0 / (d0 - d1), o = S[m++]; o[0] = p[0] + (r[0] - p[0]) * f; o[1] = p[1] + (r[1] - p[1]) * f; o[2] = p[2] + (r[2] - p[2]) * f; } } [P, S] = [S, P]; n = m; if (!n) return false; } }
  const off = nx * X.x + ny * X.y + nz * X.z + hx[i]; for (let c = 0; c < n; c++) { const p = P[c], s = p[0] * nx + p[1] * ny + p[2] * nz - off; if (s < EDGE) put(p[0], p[1], p[2], s); } const f = fa ? 1 : -1; N[0] = nx * f; N[1] = ny * f; N[2] = nz * f; return true;
}
// the nearest point of a thing to a place; NP[3] says the place is inside it
function nearest(b, x, y, z) {
  const R = b.R, dx = x - b.x, dy = y - b.y, dz = z - b.z; if (b.kind === 1) { const l = hypot(dx, dy, dz) || 1e-6; NP[3] = l < b.r; const k = b.r / l; NP[0] = b.x + dx * k; NP[1] = b.y + dy * k; NP[2] = b.z + dz * k; return; }
  const lx = dx * R[0] + dy * R[3] + dz * R[6], ly = dx * R[1] + dy * R[4] + dz * R[7], lz = dx * R[2] + dy * R[5] + dz * R[8]; let cx, cy = max(-b.hy, min(b.hy, ly)), cz;
    if (b.kind) { const l = hypot(lx, lz), k = l > b.r ? b.r / l : 1; cx = lx * k; cz = lz * k; } else { cx = max(-b.hx, min(b.hx, lx)); cz = max(-b.hz, min(b.hz, lz)); } NP[3] = cx === lx && cy === ly && cz === lz; NP[0] = b.x + R[0] * cx + R[1] * cy + R[2] * cz; NP[1] = b.y + R[3] * cx + R[4] * cy + R[5] * cz;
    NP[2] = b.z + R[6] * cx + R[7] * cy + R[8] * cz;
}
// how high a thing stands over one spot of ground
function topOf(b, x, z) {
  const dx = x - b.x, dz = z - b.z, R = b.R; if (b.kind === 1) { const q = b.r * b.r - dx * dx - dz * dz; return q > 0 ? b.y + sqrt(q) : -1e9; } let hi = 1e9, lo = -1e9; const h = [b.hx, b.hy, b.hz];
    if (b.kind && abs(R[4]) < .9) { const q = b.ax * b.az; void q; } for (let i = 0; i < 3; i++) { const o = dx * R[i] + dz * R[6 + i], d = R[3 + i]; if (abs(d) < 1e-5) { if (abs(o) > h[i]) return -1e9; continue; } let t1 = (-h[i] - o) / d, t2 = (h[i] - o) / d; if (t1 > t2) [t1, t2] = [t2, t1]; if (t1 > lo) lo = t1; if (t2 < hi) hi = t2;
    } return lo > hi ? -1e9 : b.y + hi;
}
function boxBall(a, b) { nearest(a, b.x, b.y, b.z); if (NP[3]) { const R = a.R, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, h = [a.hx, a.hy, a.hz]; let k = 0, bd = 1e9, sg = 1; for (let i = 0; i < 3; i++) { const o = dx * R[i] + dy * R[3 + i] + dz * R[6 + i], d = h[i] - abs(o); if (d < bd) { bd = d; k = i; sg = o < 0 ? -1 : 1; } } N[0] = R[k] * sg;
  N[1] = R[3 + k] * sg; N[2] = R[6 + k] * sg; put(b.x - N[0] * b.r, b.y - N[1] * b.r, b.z - N[2] * b.r, -bd - b.r); return true; } const dx = b.x - NP[0], dy = b.y - NP[1], dz = b.z - NP[2], l = hypot(dx, dy, dz); if (l > b.r + EDGE) return false; N[0] = dx / l; N[1] = dy / l; N[2] = dz / l; put(NP[0], NP[1], NP[2], l - b.r); return true; }
function ballBall(a, b) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = hypot(dx, dy, dz) || 1e-6; if (l > a.r + b.r + EDGE) return false; N[0] = dx / l; N[1] = dy / l; N[2] = dz / l; put(a.x + N[0] * a.r, a.y + N[1] * a.r, a.z + N[2] * a.r, l - a.r - b.r); return true; }
function postBall(a, b) { return boxBall({ ...near2(a), R: a.R, x: a.x, y: a.y, z: a.z, hx: a.hx, hy: a.hy, hz: a.hz, kind: 2, r: a.r }, b); } const near2 = () => ({});
// the lowest points of a round post, looking along n: two for one lying down, four for one on end
function rim(c, nx, ny, nz, one) {
  const R = c.R, ax = R[1], ay = R[4], az = R[7], k = ax * nx + ay * ny + az * nz; let ex = -(nx - k * ax), ey = -(ny - k * ay), ez = -(nz - k * az); let l = hypot(ex, ey, ez); if (l < 1e-3) { ex = R[0]; ey = R[3]; ez = R[6]; l = 1; } ex /= l; ey /= l; ez /= l; const fx = ay * ez - az * ey, fy = az * ex - ax * ez, fz = ax * ey - ay * ex, r = c.r, p = TMP;
  if (abs(k) > .85) { const s = k > 0 ? -c.hy : c.hy; for (let i = 0; i < 4; i++) { const u = i === 0 ? r : i === 2 ? -r : 0, v = i === 1 ? r : i === 3 ? -r : 0; p.x = c.x + ax * s + ex * u + fx * v; p.y = c.y + ay * s + ey * u + fy * v; p.z = c.z + az * s + ez * u + fz * v; one(p); } } else for (const s of [-c.hy, c.hy]) { p.x = c.x + ax * s + ex * r;
    p.y = c.y + ay * s + ey * r; p.z = c.z + az * s + ez * r; one(p); }
}
function boxPost(a, b) {
  const R = a.R, B = b.R, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, ax = B[1], ay = B[4], az = B[7], h = [a.hx, a.hy, a.hz], reach = (x, y, z) => { const k = ax * x + ay * y + az * z; return b.hy * abs(k) + b.r * sqrt(max(0, 1 - k * k)); }; let best = -1e9, nx = 0, ny = 0, nz = 0, way = 0;
  for (let i = 0; i < 3; i++) { const d = dx * R[i] + dy * R[3 + i] + dz * R[6 + i], s = abs(d) - h[i] - reach(R[i], R[3 + i], R[6 + i]); if (s > EDGE) return false; if (s > best) { best = s; const g = d < 0 ? -1 : 1; nx = R[i] * g; ny = R[3 + i] * g; nz = R[6 + i] * g; } }
  { const d = dx * ax + dy * ay + dz * az, s = abs(d) - b.hy - (h[0] * abs(ax * R[0] + ay * R[3] + az * R[6]) + h[1] * abs(ax * R[1] + ay * R[4] + az * R[7]) + h[2] * abs(ax * R[2] + ay * R[5] + az * R[8])); if (s > EDGE) return false; if (s > best + .01) { best = s; const g = d < 0 ? -1 : 1; nx = ax * g; ny = ay * g; nz = az * g; way = 1; } }
  // out from the round side to the nearest bit of the box
  let px = b.x, py = b.y, pz = b.z; for (let i = 0; i < 3; i++) { nearest(a, px, py, pz); const t = max(-b.hy, min(b.hy, (NP[0] - b.x) * ax + (NP[1] - b.y) * ay + (NP[2] - b.z) * az)); px = b.x + ax * t; py = b.y + ay * t; pz = b.z + az * t; } nearest(a, px, py, pz);
    const qx = NP[0], qy = NP[1], qz = NP[2], ex = px - qx, ey = py - qy, ez = pz - qz, l = hypot(ex, ey, ez);
    if (!NP[3] && l > 1e-4) { const x = ex / l, y = ey / l, z = ez / l, s = dx * x + dy * y + dz * z - reach(x, y, z) - (h[0] * abs(x * R[0] + y * R[3] + z * R[6]) + h[1] * abs(x * R[1] + y * R[4] + z * R[7]) + h[2] * abs(x * R[2] + y * R[5] + z * R[8])); if (s > EDGE) return false; if (s > best + .012) { best = s; nx = x; ny = y; nz = z; way = 2; } }
  N[0] = nx; N[1] = ny; N[2] = nz; const face = a.x * nx + a.y * ny + a.z * nz + h[0] * abs(nx * R[0] + ny * R[3] + nz * R[6]) + h[1] * abs(nx * R[1] + ny * R[4] + nz * R[7]) + h[2] * abs(nx * R[2] + ny * R[5] + nz * R[8]);
  if (way < 2) rim(b, nx, ny, nz, p => { const ox = p.x - a.x, oy = p.y - a.y, oz = p.z - a.z; for (let i = 0; i < 3; i++) if (abs(ox * R[i] + oy * R[3 + i] + oz * R[6 + i]) > h[i] + .05 && abs(nx * R[i] + ny * R[3 + i] + nz * R[6 + i]) < .7) return; const s = p.x * nx + p.y * ny + p.z * nz - face; if (s < EDGE) put(p.x, p.y, p.z, s); });
  if (way === 1) { const c = b.x * nx + b.y * ny + b.z * nz - b.hy; for (let i = 0; i < 8; i++) { const p = a.R, X = i & 1 ? h[0] : -h[0], Y = i & 2 ? h[1] : -h[1], Z = i & 4 ? h[2] : -h[2], x = a.x + p[0] * X + p[1] * Y + p[2] * Z, y = a.y + p[3] * X + p[4] * Y + p[5] * Z, z = a.z + p[6] * X + p[7] * Y + p[8] * Z, s = c - (x * nx + y * ny + z * nz),
    k = (x - b.x) * ax + (y - b.y) * ay + (z - b.z) * az; if (s < EDGE && hypot(x - b.x - ax * k, y - b.y - ay * k, z - b.z - az * k) < b.r) put(x, y, z, s); } }
  if (!found) put(qx, qy, qz, best); return true;
}
// two round posts: near enough to two sausages
function postPost(a, b) { const u = [a.R[1], a.R[4], a.R[7]], v = [b.R[1], b.R[4], b.R[7]], wx = a.x - b.x, wy = a.y - b.y, wz = a.z - b.z, k = u[0] * v[0] + u[1] * v[1] + u[2] * v[2], d = u[0] * wx + u[1] * wy + u[2] * wz, e = v[0] * wx + v[1] * wy + v[2] * wz, den = 1 - k * k, ha = max(.01, a.hy - a.r * .6), hb = max(.01, b.hy - b.r * .6);
  let s = den < 1e-4 ? 0 : max(-ha, min(ha, (k * e - d) / den)), t = max(-hb, min(hb, s * k + e)); s = max(-ha, min(ha, t * k - d)); const px = a.x + u[0] * s, py = a.y + u[1] * s, pz = a.z + u[2] * s, dx = b.x + v[0] * t - px, dy = b.y + v[1] * t - py, dz = b.z + v[2] * t - pz, l = hypot(dx, dy, dz) || 1e-6; if (l > a.r + b.r + EDGE) return false;
  N[0] = dx / l; N[1] = dy / l; N[2] = dz / l; put(px + N[0] * a.r, py + N[1] * a.r, pz + N[2] * a.r, l - a.r - b.r); return true; }
