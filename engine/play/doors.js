// Walking through openings that lead somewhere else (gfx/through.js draws them). You, your camera, what you carry, a ball or a second player go through without a seam, turned and made larger or
// smaller as the two sides of the opening say. The follow camera may stand in one room while you are in the next: it looks at you through the doorway, and comes after you when it gets there.
//
//   const D = W.doors = new Doors(W, T);   D.crowd()                                                 // once W.crowd is there
//   first: W => W.feet = new Stride(W.me, W, W.doors, {...})   and in join(W) the same for player two; then D.eyes(W.cam)
//   D.door({ a: { room, x, y, z, ry }, b: { ... }, w: 1.05, h: 2.15, leaf: geometry, auto: true })     // a pair of openings with a leaf that swings away from whoever comes
//   D.tick(dt) every frame.  D.roomOf(x, z), D.route(from, to) -> the opening to take first
//   new Ball(D, { x, y, z, r, mesh })                                                                // rolls, bounces, goes through
import * as THREE from 'three';
import { Walk } from './move.js';
import { wrap } from './camera.js';
import { NB, COLS, X0 } from '../gfx/figure.js';
const { sin, cos, max, min, abs, hypot, PI, exp, sign, floor } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), va = V(), vb = V(), vc = V(), ease = (dt, k) => 1 - exp(-dt * k);

export class Doors {
  constructor(W, T) { this.W = W; this.T = T; this.doors = []; this.balls = []; this.twins = new Map(); this.q = new THREE.Quaternion(); }
  roomOf(x, z) { const L = this.last; if (L && x >= L.box[0] - .6 && x <= L.box[2] + .6 && z >= L.box[1] - .6 && z <= L.box[3] + .6) return L; for (const r of this.T.rooms.values()) { const b = r.box; if (x >= b[0] - .6 && x <= b[2] + .6 && z >= b[1] - .6 && z <= b[3] + .6) return this.last = r; } return this.T.first; }
  // which opening the way from a to b goes through, and where along it: { g, t } or null. slack: how far inside its edges
  through(a, b, slack = 0, need = .35) {
    const r = this.roomOf(a.x, a.z); let best = null; for (const g of r.gates) { if (g.open < need || !g.to || g.shut) continue; const p = g.local(a, va), q = g.local(b, vb); if (!(p.z > -1e-4 && q.z <= 0) || p.z === q.z) continue; const t = p.z / (p.z - q.z), x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t; if (abs(x) > g.w / g.s / 2 - slack || y < -.35 || y > g.h / g.s - slack) continue; if (!best || t < best.t) best = { g, t }; } return best;
  }
  // ---- the camera. It asks how far it can see from your head to where it wants to be; the answer may lead through a doorway
  eyes(cam, feet) {
    const D = this, S = this.W.space, k = () => feet.k, head = V(); cam.space = { height: () => -1e9, clear: (ax, ay, az, bx, by, bz) => { head.set(ax, ay, az); const K = k(), r = .22 * K, step = .2 * K, a = { x: ax, y: ay, z: az }, b = { x: bx, y: by, z: bz }, L = hypot(bx - ax, by - ay, bz - az) || 1, X = D.through(a, b, .07, .5), t0 = X ? X.t : 1; const n = Math.ceil(L * t0 / step), free = (p, room, r) => D.free(p, room, r);
      for (let i = 1; i <= n; i++) { const t = i / n * t0; if (X && t0 - t < .3 * K / L) break; vc.set(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t); if (!free(vc, D.roomOf(ax, az), r)) return max(0, (i - 1) / n * t0); } if (!X) return 1;
      const g = X.g, M = g.over, rr = r * g.grow, far = g.to.r, n2 = Math.ceil(L * (1 - t0) / step); for (let i = 1; i <= n2; i++) { const t = t0 + (1 - t0) * i / n2; vc.set(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t).applyMatrix4(M); if ((t - t0) * L < .3 * K) continue; if (!free(vc, far, rr)) return max(t0, t0 + (1 - t0) * (i - 1) / n2); } return 1; } };
    const old = cam.mind; cam.mind = (c, dt) => { old?.call(cam, c, dt); const K = k(), home = D.roomOf(head.x, head.z), X = D.through(head, c.position, 0, .5); c.home_ = home; cam.link = null; let near = .12 * K; cam.close /= K; (cam.eye ||= V()).copy(c.position); if (X) { const g = X.g; c.position.applyMatrix4(g.over); c.quaternion.premultiply(D.q.setFromAxisAngle(V(0, 1, 0), g.turn)); near *= g.grow; c.room_ = g.to.r; cam.link = g; } else c.room_ = home; c.near = near; c.updateMatrixWorld(); };
  }
  // while the camera is still on the far side of an opening, it keeps you in sight through it: not over the lintel, not behind a jamb
  steer(cam, m, k) {
    const g = cam.link; if (!g || cam.idle < .25) return; const p = g.local({ x: m.x, y: m.y + cam.up, z: m.z }, va), w = g.w / g.s / 2 - .10, h = g.h / g.s - .11; if (p.z < .12 || p.z > 6) return; const a = cam.yaw - g.ry, c = -cos(a); if (c < .25) return; const x = p.x + sin(a) / c * p.z, q = max(-w, min(w, x)); if (q !== x) cam.yaw = wrap(g.ry + PI - Math.atan2(q - p.x, p.z)); const t = hypot(q - p.x, p.z), top = Math.atan2(h - p.y, t); if (cam.pitch > top && top > -.3) cam.pitch = top; void k;
  }
  // is there room for a camera here
  free(p, r, m) { const b = r.box; if (p.x < b[0] + m || p.x > b[2] - m || p.z < b[1] + m || p.z > b[3] - m || p.y > (r.top ?? 40) - m) return false; if (!r.loose && p.y < this.W.space.height(p.x, p.z) + m) return false; return !this.W.space.inside(p.x, p.y, p.z, m) && !(r.no && r.no(p, m)); }
  // ---- people seen from two sides at once: somebody half way through a doorway stands on both sides of it
  crowd() {
    const C = this.W.crowd, D = this, up = C.update.bind(C), eye = { position: V(), getWorldDirection: v => v.set(0, 0, 0) }, T = this.T; C.update = (dt, cam) => { const W = D.W; eye.position.copy(W.first.kept.cam?.eye || W.cam?.eye || cam.position); for (const me of W.everyone) { let t = D.twins.get(me); if (!t && C.people.length < C.max) { t = C.person({ ...me.o, asis: true, at: { x: 0, z: 0, y: -50 } }); t.id = me.id; t.fm = null; t.lods = me.lods; C.paint(t, me.worn); D.twins.set(me, t); } if (t) { t.g = me.visible && !me.ghost ? D.astride(me) : null; t.visible = !!t.g; t.x = me.x; t.y = me.y; t.z = me.z; t.ry = me.ry; t.grow = me.grow; } }
      for (const [m, t] of D.twins) if (!W.everyone.includes(m)) t.visible = false; for (const p of C.people) if (!p.o.hero && !p.kept) { p.kept = true; p.lods = [p.lods[0], p.lods[0], p.lods[0], p.lods[0]]; } up(dt, eye, 99, null); for (const [m, t] of D.twins) if (t.visible) D.copy(C, m, t); };
  }
  // the opening somebody is close enough to that a part of them may be in it
  astride(m) { const k = m.grow || 1, r = this.roomOf(m.x, m.z); for (const g of r.gates) { if (g.open < .05 || !g.to) continue; const p = g.local(m, va), q = k / g.s; if (p.z < .85 * q && p.z > -.3 && abs(p.x) < g.w / g.s / 2 + .3 * q && p.y < g.h / g.s && p.y > -2 * q) return g; } return null; }
  copy(C, m, t) { // the pose as it was worked out, carried through the opening bone by bone
    const a = C.a, M = t.g.over.elements, i0 = m.row * COLS * 4, o0 = t.row * COLS * 4; for (let c = 0; c < COLS; c += 3) { const i = i0 + c * 4, o = o0 + c * 4; if (c >= NB * 3 && c < X0 * 3) { for (let e = 0; e < 12; e++) a[o + e] = a[i + e]; continue; } this.bone(M, a, i, a, o); }
    if (m.items.length) { const w = this.w ||= new Float32Array(NB * 12); for (let b = 0; b < NB; b++) this.bone(M, m.rig.w, b * 12, w, b * 12); C.holdThings({ thin: 0, items: m.items, rig: { w } }); }
  }
  bone(M, a, i, b, o) { for (let r = 0; r < 3; r++) for (let e = 0; e < 4; e++) b[o + r * 4 + e] = 0; for (let e = 0; e < 4; e++) { const x = a[i + e], y = a[i + 4 + e], z = a[i + 8 + e]; for (let r = 0; r < 3; r++) b[o + r * 4 + e] = M[r] * x + M[4 + r] * y + M[8 + r] * z + (e === 3 ? M[12 + r] : 0); } }
  // ---- doors
  // a, b: the two sides { room, x, y, z, ry, s }. leaf: a shape hung on x = 0, reaching to x = w, 0 to h high (in the measure of side a). auto: opens for whoever comes near. can: () => may it
  door(o) {
    const T = this.T, w = o.w ?? 1.05, h = o.h ?? 2.15, A = T.gate({ w: w * (o.a.s || 1), h: h * (o.a.s || 1), id: o.id + 'A', ...o.a, open: 0 }), B = T.gate({ w: w * (o.b.s || 1), h: h * (o.b.s || 1), id: o.id + 'B', ...o.b, open: 0 }); T.pair(A, B); A.walk = B.walk = o.walk !== false; const d = { auto: true, ...o, w, h, A, B, k: 0, v: 0, want: 0, side: 1, leaves: [] }; A.door = B.door = d; this.doors.push(d);
    if (o.leaf) for (const g of [A, B]) { const m = new THREE.Mesh(o.leaf, o.mat), P = new THREE.Group(); P.add(m); (g.r.group || T.R.root).add(P); T.R.add(m, { actor: true, parent: P }); P.matrixAutoUpdate = false; d.leaves.push({ P, g, m }); } this.W.space.mover(this.block(A, d)); this.W.space.mover(this.block(B, d)); this.hang(d); return d;
  }
  // an opening without a leaf: a painting, a hatch, an arch
  hole(o) { const T = this.T, w = o.w, h = o.h, A = T.gate({ w: w * (o.a.s || 1), h: h * (o.a.s || 1), id: o.id + 'A', ...o.a }), B = T.gate({ w: w * (o.b.s || 1), h: h * (o.b.s || 1), id: o.id + 'B', ...o.b }); A.walk = B.walk = !!o.walk; return T.pair(A, B); }
  // while it is shut it is a wall
  block(g, d) { const o = { hw: g.w / 2, hd: .06, c: cos(g.ry), s: sin(g.ry), y0: g.y, y1: g.y + g.h, cam: false, x: g.x - sin(g.ry) * .1, z: g.z - cos(g.ry) * .1 }; Object.defineProperty(o, 'off', { get: () => d.k > .55 }); return o; }
  // the leaf hangs in both rooms at once, as one leaf would. side 1: it swings into b's room
  hang(d) { const a = d.k * 1.75 * d.side, M = this.mm ||= new THREE.Matrix4(), R = new THREE.Matrix4(), L = d.leaves; if (!L.length) return; R.makeRotationY(a).setPosition(-d.w / 2, 0, 0); L[0].P.matrix.multiplyMatrices(M.copy(d.A.m).multiply(new THREE.Matrix4().makeScale(1, 1, 1)), R); L[1].P.matrix.multiplyMatrices(d.A.over, L[0].P.matrix); for (const l of L) { l.P.updateMatrixWorld(true); l.P.visible = d.k < .001 || true; } d.A.open = d.B.open = d.k; }
  // an opening that is not where it was
  move(g, o) { Object.assign(g, o); g.set(); this.T.place(g); if (g.door) this.hang(g.door); }
  tick(dt) {
    const W = this.W; for (const d of this.doors) {
      let near = 0; if (d.auto && (!d.can || d.can())) for (const m of W.everyone) for (const g of [d.A, d.B]) { if (this.roomOf(m.x, m.z) !== g.r) continue; const p = g.local(m, va), k = (m.grow || 1) / g.s; if (abs(p.x) < d.w / 2 + .75 && p.z < (d.k > .1 ? 2.7 : 2.0) && p.z > -.4 && abs(p.y) < 1.4) { near = g === d.A ? 1 : -1; } void k; }
      if (d.held !== undefined) near = d.held; const want = near ? 1 : 0; if (want && d.k < .02) d.side = near; if (want !== d.want) { d.want = want; const g = W.everyone.some(m => this.roomOf(m.x, m.z) === d.A.r) ? d.A : d.B; W.sound?.play?.(want ? 'dooropen' : 'doorshut', { x: g.x, y: g.y + 1, z: g.z, near: 2.5 }); if (want) W.def.opened?.(W, d); }
      if (d.k !== want || d.v) { d.v += ((want - d.k) * 46 - d.v * 11.5) * dt; d.k += d.v * dt; if (d.k > 1.04) { d.k = 1.04; d.v = 0; } if (d.k < 0) { d.k = 0; d.v = 0; } if (abs(d.k - want) < .002 && abs(d.v) < .02) { d.k = want; d.v = 0; } this.hang(d); }
    }
    for (const b of this.balls) b.tick(dt);
  }
  // ---- the way from one room to another: the first opening to take, or null when you are there
  route(from, to, can = g => g.walk && !g.shut) { if (from === to) return null; const was = new Map([[from, null]]), Q = [from]; while (Q.length) { const r = Q.shift(); for (const g of r.gates) { if (!g.to || !can(g) || was.has(g.to.r)) continue; was.set(g.to.r, g); if (g.to.r === to) { let e = g; while (e.r !== from) e = was.get(e.r); return e; } Q.push(g.to.r); } } return null; }
}

// ---- on foot, at any size. The walk is worked out as if you were as tall as ever and the world had changed, so every step, leap and stair feels the same
export class Stride extends Walk {
  constructor(me, W, D, o = {}) {
    super(me, W, o); this.D = D; this.k = 1; const S = W.space, q = { x: 0, z: 0 }, self = this, space = { height: (x, z) => S.height(x * self.k, z * self.k) / self.k, floor: (x, z, y, step = .5) => { const k = self.k, h = S.floor(x * k, z * k, y * k, step * k) / k; space.under = S.under; return h; },
      push: (p, r, y = 0, tall = 1.7, step = .42) => { const k = self.k; q.x = p.x * k; q.z = p.z * k; q.self = p.self; const h = S.push(q, r * k, y * k, tall * k, step * k) / k; p.x = q.x / k; p.z = q.z / k; space.nx = S.nx; space.nz = S.nz; space.what = S.what; return h; } };
    this.W = Object.create(W, { space: { value: space }, on: { value: (what, a) => { if (what === 'step') { a.x *= self.k; a.y *= self.k; a.z *= self.k; a.size = self.k; } W.on(what, a); } } });
  }
  enter() { super.enter(); this.base = null; }
  update(dt, I, cam) {
    const m = this.me, k = this.k, ox = m.x, oy = m.y, oz = m.z; this.base ||= { dist: cam.dist, up: cam.up, side: cam.side }; m.x /= k; m.y /= k; m.z /= k; const F = super.update(dt, I, cam); m.x *= k; m.y *= k; m.z *= k; this.D.W.def.treads?.(this.D.W, this, ox, oy, oz);
    const X = this.D.through({ x: ox, y: oy + .05 * k, z: oz }, { x: m.x, y: m.y + .05 * k, z: m.z }, 0); if (X) this.pass(X.g, cam); const n = this.k, B = this.base; cam.dist = B.dist * n; cam.up = B.up * n; cam.side = B.side * n; m.grow = n; this.D.steer(cam, m, n); return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: F.speed, fast: F.fast * .4, slope: 0 };
  }
  // through an opening: everything that has a place or a direction is carried over
  pass(g, cam) {
    const m = this.me, M = g.over, a = g.turn, s = g.grow, D = this.D; vc.set(m.x, m.y, m.z).applyMatrix4(M); m.x = vc.x; m.y = vc.y; m.z = vc.z; m.ry = wrap(m.ry + a); const c = cos(a), n = sin(a), x = this.vx, z = this.vz; this.vx = x * c + z * n; this.vz = z * c - x * n; cam.yaw = wrap(cam.yaw + a); if (cam.y !== null) cam.y = g.to.y + (cam.y - g.y) * s; this.k *= s; if (abs(this.k - 1) < .02) this.k = 1; m.grow = this.k; if (m.fa) { m.fa.lx = m.x; m.fa.lz = m.z; m.fa.lr = m.ry; }
    D.W.def.passed?.(D.W, g, this);
  }
}

// ---- something round that rolls
export class Ball {
  constructor(D, o) { this.D = D; Object.assign(this, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: .12, bounce: .55, drag: .5, home: null }, o); this.r0 = this.r; this.home ||= [this.x, this.y, this.z]; this.q = new THREE.Quaternion(); this.still = false; D.balls.push(this); this.rest(); }
  get k() { return this.r / this.r0; } rest() { const m = this.mesh; if (!m) return; m.position.set(this.x, this.y, this.z); m.quaternion.copy(this.q); m.scale.setScalar(this.r / this.r0); m.updateMatrixWorld(true); m.visible = !this.held; }
  put(x, y, z) { this.x = x; this.y = y; this.z = z; this.vx = this.vy = this.vz = 0; this.still = false; this.r = this.r0; this.rest(); }
  tick(dt) {
    if (this.held) { this.rest(); return; } const W = this.D.W, S = W.space, r = this.r, k = max(.4, this.k); // a nudge from whoever walks into it
    for (const m of W.everyone) { const dx = this.x - m.x, dz = this.z - m.z, d = hypot(dx, dz), R = r + .24 * (m.grow || 1); if (d < R && this.y - r < m.y + 1 * (m.grow || 1) && this.y + r > m.y) { const f = W.of(m)?.kept.feet || W.feet, sp = hypot(f.vx || 0, f.vz || 0) * (m.grow || 1), nx = dx / (d || 1), nz = dz / (d || 1), heavy = min(1, .35 * (m.grow || 1) / r); this.x = m.x + nx * R; this.z = m.z + nz * R; const v = max(.4, sp * 1.25) * heavy, al = this.vx * nx + this.vz * nz; if (al < v) { this.vx += nx * (v - al); this.vz += nz * (v - al); if (v > 1.2 && !(this.hush > 0)) { W.sound.play('roll1', { x: this.x, y: this.y, z: this.z, k: min(1, v / 5) }); this.hush = .3; } } this.still = false; } } this.hush = (this.hush || 0) - dt;
    if (this.still) return; const n = max(1, Math.ceil(hypot(this.vx, this.vy, this.vz) * dt / (r * .5))), h = dt / n; for (let i = 0; i < min(n, 8); i++) {
      const ox = this.x, oy = this.y, oz = this.z; this.vy -= 9.8 * k * h; this.x += this.vx * h; this.y += this.vy * h; this.z += this.vz * h; const X = this.D.through({ x: ox, y: oy, z: oz }, this, 0); if (X) { const g = X.g; if (this.r > g.w * .52 || g.no?.(this)) { this.x = ox; this.z = oz; this.vx *= -.4; this.vz *= -.4; } else { vc.set(this.x, this.y, this.z).applyMatrix4(g.over); this.x = vc.x; this.y = vc.y; this.z = vc.z; const a = g.turn, c = cos(a), s = sin(a), e = g.grow, x = this.vx, z = this.vz; this.vx = (x * c + z * s) * e; this.vz = (z * c - x * s) * e; this.vy *= e; this.r *= e; if (abs(this.r / this.r0 - 1) < .03) this.r = this.r0; this.went?.(g, this); } }
      const p = this.p ||= {}; p.x = this.x; p.z = this.z; if (S.push(p, this.r * .96, this.y - this.r * .8, this.r * 1.6, 0) > 0) { const v = this.vx * S.nx + this.vz * S.nz; this.x = p.x; this.z = p.z; if (v < 0) { this.vx -= S.nx * v * (1 + this.bounce); this.vz -= S.nz * v * (1 + this.bounce); if (v < -.8) this.knock(-v); } }
      const f = S.floor(this.x, this.z, this.y - this.r, .35 * this.r + .04); if (this.y - this.r <= f) { this.y = f + this.r; if (this.vy < 0) { const hard = this.vy < -.7 * max(1, k); if (hard) this.knock(-this.vy); this.vy = hard ? -this.vy * this.bounce : 0; } const e = exp(-h * this.drag); this.vx *= e; this.vz *= e; const gx = S.floor(this.x + .1, this.z, this.y, .2) - S.floor(this.x - .1, this.z, this.y, .2), gz = S.floor(this.x, this.z + .1, this.y, .2) - S.floor(this.x, this.z - .1, this.y, .2); if (abs(gx) < .2 && abs(gz) < .2) { this.vx -= gx * 16 * h; this.vz -= gz * 16 * h; } }
      const sp = hypot(this.vx, this.vz); if (sp > .01) { this.q.premultiply(this.D.q.setFromAxisAngle(va.set(this.vz / sp, 0, -this.vx / sp), sp * h / this.r)); } }
    if (hypot(this.vx, this.vz) < .04 && abs(this.vy) < .3) { this.vx = this.vz = 0; if ((this.calm = (this.calm || 0) + dt) > .5) this.still = true; } else this.calm = 0; this.rest(); void sign; void floor; void wrap; void ease;
  }
  knock(v) { if ((this.hush || 0) > 0) return; this.hush = .1; this.D.W.sound.play('knock', { x: this.x, y: this.y, z: this.z, k: min(1, v / 5) * (this.quiet || 1), near: 3 }); }
}
