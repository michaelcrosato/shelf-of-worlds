// Rides: tracks with trains that run on real height and drag, and arms that turn (a big wheel, a carousel, flying chairs), with you in any seat.
//
//   const track = new Track(points, { lift: [s0, s1, 3], brake: [s0, s1, 2.4], stop: s });     points: [[x, y, z], ...], a closed ring; banked by how fast it is taken
//   const train = new Train(track, { cars: 5, gap: 2.3, seats: [[-.4, .5, 0], [.4, .5, 0]] });  each frame: train.step(dt)
//   new Wheel({ x, y, z, r, n }), new Round({ x, y, z, seats: [[r, angle, y], ...] }), new Chairs({ x, y, z, r, chain, n })
//   W.board(new Seat(W, train, i, { act: 'drive', camera: { dist: 2.8 }, off: { x, z, ry } }))
//
// A ride has seats: [{ p: person or null }], place(i, M) (where seat i is now, as a matrix: +z ahead, +y up), and vel(i) for how fast it goes. Anybody can sit there:
// ride.sit(i, person, act) and ride.pose(dt). The camera (RideCam) hangs on the seat: it leans some of the way, breathes, widens with speed and lets you look about.
import * as THREE from 'three';
import { Follow, wrap } from './camera.js';
import { SCHEMES } from '../input/input.js';
const { sin, cos, max, min, abs, hypot, exp, PI, atan2, sqrt, ceil, floor, sign } = Math, G = 9.81, ease = (dt, k) => 1 - exp(-dt * k), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// ways of holding the controls that rides and side shows bring with them
SCHEMES.ride ||= { title: 'On a ride', move: 'Lean', actions: { jump: { keys: ['Space'], mouse: [0], pad: [0, 7], label: 'Hands up, hold', touch: { kind: 'hold', icon: 'up', slot: 0 } }, use: { keys: ['KeyE', 'KeyF', 'Enter'], pad: [3, 1], label: 'Get off', touch: { kind: 'lift', icon: 'off', slot: 1 } } } };
SCHEMES.aim ||= { title: 'At a side show', move: 'Aim', actions: { shoot: { keys: ['Space', 'KeyE', 'Enter'], mouse: [0], pad: [7, 0, 2], label: 'Hold and let go', touch: { kind: 'hold', icon: 'use', slot: 0 } }, use: { keys: ['KeyF', 'KeyX', 'Backspace'], pad: [3, 1], label: 'Step away', touch: { kind: 'lift', icon: 'off', slot: 1 } } } };

// ---- a line through the air, sampled every half metre: place, way, up
export class Track {
  constructor(P, o = {}) {
    this.o = o; const C = new THREE.CatmullRomCurve3(P.map(p => V3(...p)), o.closed !== false, 'centripetal'); C.arcLengthDivisions = P.length * 60; const L = this.len = C.getLength(), n = this.n = ceil(L / .5), h = this.h = L / n, p = this.p = [], T = this.t = [], U = this.u = [];
    for (let i = 0; i < n; i++) p.push(C.getPointAt(i / n)); for (let i = 0; i < n; i++) T.push(p[(i + 1) % n].clone().sub(p[(i + n - 1) % n]).normalize());
    // how fast it will be taken at each place, worked out from the height and what is lost on the way; then lean every bend to suit
    const lift = o.lift || [0, 0, 3], v2 = new Float32Array(n), i0 = floor(lift[1] / h); let e = lift[2] ** 2; for (let k = 0; k < n; k++) { const i = (i0 + k) % n, j = (i0 + k + 1) % n; v2[i] = max(2, e); e += 2 * G * (p[i].y - p[j].y) - 2 * h * ((o.roll ?? .022) * G + (o.drag ?? .0022) * e); e = max(6, min(500, e)); if (this.within(i * h, lift)) e = v2[i] = lift[2] ** 2; if (o.brake && this.within(i * h, o.brake)) e = max(o.brake[2] ** 2, e * .9); }
    const A = T.map((_, i) => { const a = T[(i + 3) % n], b = T[(i + n - 3) % n]; return V3(a.x - b.x, 0, a.z - b.z).multiplyScalar(v2[i] / (6 * h) * (o.bank ?? .8)); }), w = o.smooth ?? 6; for (let i = 0; i < n; i++) { const a = V3(); for (let k = -w; k <= w; k++) a.add(A[(i + k + n) % n]); a.multiplyScalar(1 / (2 * w + 1)); if (a.length() > G * 1.5) a.setLength(G * 1.5); a.y = G; U.push(a.addScaledVector(T[i], -a.dot(T[i])).normalize()); } this.v2 = v2;
  }
  within(s, z) { const L = this.len, a = ((s - z[0]) % L + L) % L; return a < ((z[1] - z[0]) % L + L) % L; }
  // the place s metres along, as a matrix
  matrix(s, M) { const n = this.n, f = ((s / this.h) % n + n) % n, i = floor(f), j = (i + 1) % n, k = f - i; A1.lerpVectors(this.p[i], this.p[j], k); Z1.lerpVectors(this.t[i], this.t[j], k).normalize(); Y1.lerpVectors(this.u[i], this.u[j], k); X1.crossVectors(Y1, Z1).normalize(); Y1.crossVectors(Z1, X1); return M.makeBasis(X1, Y1, Z1).setPosition(A1); }
  slope(s) { const n = this.n, f = ((s / this.h) % n + n) % n, i = floor(f), k = f - i; return this.t[i].y * (1 - k) + this.t[(i + 1) % n].y * k; }
  // how far along is nearest to a place
  near(x, y, z) { let b = 0, d = 1e9; this.p.forEach((q, i) => { const e = (q.x - x) ** 2 + (q.y - y) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; b = i; } }); return b * this.h; }
}
const A1 = V3(), X1 = V3(), Y1 = V3(), Z1 = V3(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), E1 = new THREE.Euler(0, 0, 0, 'YXZ'), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();

// ---- what all rides share: seats and who is in them
export class Ride {
  constructor(n) { this.seats = Array.from({ length: n }, () => ({ p: null })); this.t = 0; }
  sit(i, p, act = 'bench', h = .5) { const s = this.seats[i]; s.p = p; s.act = act; s.h = h; if (p) { p.act = act; p.seat = h; p.busy = true; p.speed = 0; p.air = 0; p.pivot = 0; } return s; }
  stand(i) { const s = this.seats[i], p = s?.p; if (p) { p.busy = false; p.act = ''; p.seat = undefined; p.rx = p.rz = 0; p.happy = 0; s.p = null; } }
  empty(from = 0, to = this.seats.length) { for (let i = from; i < to; i++) if (!this.seats[i].p) return i; return -1; }
  vel() { return 0; }
  // bodies where their seats are
  pose() { for (let i = 0; i < this.seats.length; i++) { const s = this.seats[i], p = s.p; if (!p) continue; this.place(i, M1); this.put(p, M1, s.h); } }
  put(p, M, h = .5) { const e = M.elements; p.x = e[12] - e[4] * h; p.y = e[13] - e[5] * h; p.z = e[14] - e[6] * h; E1.setFromRotationMatrix(M); p.ry = E1.y; p.rx = E1.x; p.rz = E1.z; p.speed = 0; p.air = 0; }
}
// ---- a train of cars. s: where its middle is. It waits at the stop until go() is called
export class Train extends Ride {
  constructor(track, o = {}) {
    super(o.cars * o.seats.length); this.k = track; this.o = { gap: 2.4, roll: .022, drag: .0022, ...o }; this.n = o.cars; this.v = 0; this.s = track.o.stop || 0; this.state = 'wait'; this.wait = 0; this.pull = 0; this.lat = 0; this.g = 1; this.spin = 0; this.trips = 0; this.click = 0;
  }
  car(i, M) { return this.k.matrix(this.s + ((this.n - 1) / 2 - i) * this.o.gap, M); } // 0 is the front one
  place(i, M) { const q = this.o.seats.length, a = this.o.seats[i % q]; this.car(floor(i / q), M); return M.multiply(M2.makeTranslation(a[0], a[1], a[2])); }
  vel() { return this.v; }
  go() { if (this.state === 'wait') { this.state = 'out'; this.left = 0; } }
  step(dt) {
    const K = this.k, o = this.o, T = K.o; this.t += dt; this.click = 0; if (this.state === 'wait') { this.v = 0; this.wait += dt; return; } this.wait = 0; let n = max(1, ceil(dt * 90)); const h = dt / n; for (; n; n--) {
      let sl = 0; for (let i = 0; i < this.n; i++) sl += K.slope(this.s + (i - (this.n - 1) / 2) * o.gap); sl /= this.n; let a = -G * sl - sign(this.v) * (o.roll * G + o.drag * this.v * this.v); const L = T.lift, B = T.brake; this.lifting = false;
      if (L && K.within(this.s, L) && this.v <= L[2] + .3) { this.lifting = true; a = max(a, (L[2] - this.v) * 3); } if (B && K.within(this.s, B)) a += (B[2] - this.v) * (this.v > B[2] ? 1.5 : 2.4) + G * sl; if (this.left < 6) a = max(a, (2.2 - this.v) * 1.6); this.v += a * h; if (this.v < .5 && this.state === 'out') this.v = .5; // (it can never be stranded in a dip)
      const was = this.s; this.s += this.v * h; this.left += this.v * h; const L2 = K.len; if (this.left > L2 * .5 && T.stop !== undefined) { const d = ((T.stop - this.s) % L2 + L2) % L2, e = ((T.stop - was) % L2 + L2) % L2; if (d < 5) this.v = min(this.v, max(.35, sqrt(2 * 1.0 * d))); if (d > e + .001 || d < .02) { this.s = T.stop; this.v = 0; this.state = 'wait'; this.trips++; this.home?.(); break; } } if (this.s > L2) this.s -= L2; if (this.lifting) { this.tooth = (this.tooth || 0) + this.v * h; if (this.tooth > .55) { this.tooth -= .55; this.click = 1; } } } this.spin += this.v * dt;
  }
  // how heavy you feel in seat i: under 1 is floating
  weight(i) { const s = this.s + ((this.n - 1) / 2 - floor(i / this.o.seats.length)) * this.o.gap, a = this.k.slope(s - 1), b = this.k.slope(s + 1); return 1 + (b - a) / 2 * this.v * this.v / G; }
}
// ---- a big wheel: n cabins with two seats each, that hang and rock
export class Wheel extends Ride {
  constructor(o) { super(o.n * 2); this.o = { drop: 1.5, top: .15, face: 0, ...o }; this.a = 0; this.v = 0; this.want = this.o.top; this.rock = Array.from({ length: o.n }, () => ({ a: 0, v: 0 })); }
  angle(c) { return this.a + c / this.o.n * 2 * PI; } // 0 is the lowest place, and it comes round towards +x
  cabin(c, M) { const o = this.o, a = this.angle(c); return M.makeRotationFromEuler(E1.set(0, o.face, this.rock[c].a, 'YXZ')).setPosition(o.x + sin(a) * o.r, o.y - cos(a) * o.r, o.z); }
  place(i, M) { this.cabin(i >> 1, M); return M.multiply(M2.makeTranslation((i & 1 ? .42 : -.42), -this.o.drop, 0)); }
  vel() { return abs(this.v) * this.o.r; }
  // the cabin that will be at the bottom next, with room for one more
  call(ok = () => true) { let b = -1, d = 9; for (let c = 0; c < this.o.n; c++) { const w = ((-this.angle(c)) % (2 * PI) + 2 * PI) % (2 * PI); if (w < d && w > .02 && (!this.seats[c * 2].p || !this.seats[c * 2 + 1].p) && ok(c)) { d = w; b = c; } } this.stop = b; return b; }
  get landed() { return this.stop >= 0 && abs(wrap(this.angle(this.stop))) < .012; }
  step(dt) { this.t += dt; let w = this.want; if (this.stop >= 0) { const d = ((-this.angle(this.stop)) % (2 * PI) + 2 * PI) % (2 * PI), e = d > PI * 1.96 ? d - 2 * PI : d; w = max(-.1, min(this.want * 2.2, e * 1.8)); if (abs(e) < .008) { w = 0; this.v *= .5; } } const v0 = this.v; this.v += (w - this.v) * ease(dt, 2.2); this.a = wrap(this.a + this.v * dt); const acc = (this.v - v0) / max(dt, 1e-3); this.rock.forEach((q, c) => { const a = this.angle(c); q.v += (-q.a * 5.6 - q.v * .55 + acc * cos(a) * 1.6 + (q.push || 0) + .05 * sin(this.t * .7 + c * 1.9)) * dt; q.push = 0; q.a = max(-.42, min(.42, q.a + q.v * dt)); }); }
}
// ---- things that go round on a floor and rise and fall on their poles. seats: [[radius, angle, height], ...]
export class Round extends Ride {
  constructor(o) { super(o.seats.length); this.o = { v: .62, bob: .28, beat: 1.9, ...o }; this.a = 0; this.v = 0; this.want = this.o.v; }
  lift(i) { return sin(this.a * this.o.beat * 2 + i * 2.4) * this.o.bob * min(1, abs(this.v) * 3); }
  place(i, M) { const o = this.o, [r, b, y] = o.seats[i], a = this.a + b; return M.makeRotationFromEuler(E1.set(-cos(this.a * o.beat * 2 + i * 2.4) * .06, a + PI / 2, 0, 'YXZ')).setPosition(o.x + sin(a) * r, o.y + y + this.lift(i), o.z + cos(a) * r); }
  vel(i) { return abs(this.v) * this.o.seats[i][0]; }
  step(dt) { this.t += dt; this.v += (this.want - this.v) * ease(dt, .7); this.a = wrap(this.a + this.v * dt); }
}
// ---- chairs on chains: the faster it turns, the further out they fly. The head climbs as it starts
export class Chairs extends Ride {
  constructor(o) { super(o.n); this.o = { v: 1.15, rise: 3, chain: 5, ...o }; this.a = 0; this.v = 0; this.out = 0; this.ov = 0; this.up = 0; this.on = 0; this.lag = Array.from({ length: o.n }, () => ({ a: 0, v: 0 })); }
  hook(i, P) { const o = this.o, a = this.a + i / o.n * 2 * PI, r = o.r * (i % 2 ? .78 : 1); return P.set(o.x + sin(a) * r, o.y + this.up * o.rise + this.tilt(a), o.z + cos(a) * r); }
  tilt(a) { return sin(a + this.t * .35) * .5 * this.up; }
  place(i, M) { const o = this.o, a = this.a + i / o.n * 2 * PI, q = this.lag[i], t = this.out + q.a; this.hook(i, A1); const d = o.chain; A1.x += sin(a) * sin(t) * d; A1.z += cos(a) * sin(t) * d; A1.y -= cos(t) * d; return M.makeRotationFromEuler(E1.set(0, a + PI / 2, t, 'YXZ')).setPosition(A1); }
  vel(i) { return abs(this.v) * (this.o.r + sin(this.out) * this.o.chain); }
  step(dt) { const o = this.o; this.t += dt; const w = this.on ? o.v : 0; this.v += (w - this.v) * ease(dt, this.on ? .32 : .5); if (!this.on && this.v < .02) this.v = 0; this.up += ((this.v > .35 ? 1 : 0) - this.up) * ease(dt, .4); this.a = wrap(this.a + this.v * dt); const f = this.v * this.v * (o.r + sin(this.out) * o.chain) * cos(this.out) - G * sin(this.out); this.ov += (f / o.chain * 1.0 - this.ov * .9) * dt; this.out = max(-.05, min(1.2, this.out + this.ov * dt)); this.lag.forEach((q, i) => { q.v += (-q.a * 4 - q.v * .5 + (q.push || 0) + .12 * sin(this.t * 1.3 + i * 2.1) * this.v) * dt; q.push = 0; q.a = max(-.3, min(.3, q.a + q.v * dt)); }); }
}

// ---- the camera on a ride. The nearest setting of the camera button looks out of your own eyes
export class RideCam extends Follow {
  constructor(old, o = {}) { super(old.c, null, {}); this.old = old; this.o = { dist: 2.8, up: .55, eye: .62, roll: .5, back: 1.4, fov: 60, wide: 16, side: 0, tip: .10, soft: 9, home: true, ...o }; this.ya = o.yaw || 0; this.pa = 0; this.q = new THREE.Quaternion(); this.at = V3(); this.v = V3(); this.fresh = true; this.zoom = old.zoom < .8 ? .62 : 1; this.half = old.half; this.f = this.o.fov; this.kk = 0; this.jig = 0; }
  set() { }
  get first() { return this.zoom < .8 || !!this.o.first; }
  hang(M) { this.M = M; }
  update(dt, t, look, zoom) {
    const o = this.o, c = this.c, M = this.M; if (!M) return; this.t += dt; const moved = abs(look.x) + abs(look.y) > .0006; this.ya = o.span ? max(-o.span, min(o.span, this.ya - look.x)) : wrap(this.ya - look.x); this.pa = max(o.low ?? -1.1, min(o.high ?? 1.2, this.pa + look.y)); this.idle = moved ? 0 : this.idle + dt; if (zoom) this.zoom = max(.45, min(2.2, this.zoom * (1 + zoom * .12)));
    if (o.home && this.idle > o.back) { const k = ease(dt, 1.6 * min(1, this.idle - o.back)); this.ya += -this.ya * k; this.pa += -this.pa * k; }
    // the seat's own way, with only some of its lean, and a little behind it in time
    E1.setFromRotationMatrix(M); E1.z *= this.first ? min(1, o.roll * 1.5) : o.roll; if (o.level) E1.x *= 1 - o.level; Q1.setFromEuler(E1); if (this.fresh) { this.q.copy(Q1); this.fresh = false; this.jump = true; } else this.q.slerp(Q1, ease(dt, this.first ? 22 : o.soft)); A1.setFromMatrixPosition(M);
    Q2.setFromEuler(E1.set(this.pa + (this.first ? 0 : o.tip), this.ya, 0, 'YXZ')); Q2.premultiply(this.q); const narrow = this.half ? max(0, min(1, (1.3 - c.aspect) / .6)) : c.aspect < 1 ? 1 : 0, br = sin(this.t * 1.7) * .012, U = Y1.set(0, 1, 0).applyQuaternion(this.q), F = Z1.set(0, 0, 1).applyQuaternion(Q2), d = this.first ? 0 : o.dist * this.zoom * (1 + .2 * narrow);
    const e = this.v; e.copy(A1).addScaledVector(U, (this.first ? o.eye : o.up + o.eye) + br); if (!this.first) e.addScaledVector(F, -d); else e.addScaledVector(F, .06); if (o.side && !this.first) e.addScaledVector(X1.crossVectors(U, F), o.side); if (o.floor !== undefined && e.y < o.floor) e.y = o.floor;
    if (o.keep) o.keep(e); if (this.shake > 0) this.shake = max(0, this.shake - dt * 2.4); const jig = this.shake * this.shake * .07 + (t.jig || 0); if (jig) { e.x += sin(this.t * 61) * jig; e.y += sin(this.t * 73 + 1) * jig; } c.position.copy(e); c.up.copy(U); c.lookAt(X1.copy(e).addScaledVector(F, 6)); const G2 = this.glance(dt, o); this.close = this.first ? 0 : e.distanceTo(A1); this.yaw = atan2(-F.x, -F.z); this.pitch = -Math.asin(max(-1, min(1, F.y)));
    this.kk += ((t.fast || 0) - this.kk) * ease(dt, 3); const fov = this.fit(this.o.fov + 12 * narrow + this.kk * o.wide, o.fov); c.fov = G2 ? fov + (this.fit((G2.fov || 50) + 14 * narrow, 50) - fov) * this.out : fov; c.updateProjectionMatrix();
  }
  // for a moment, the ride from outside with you in it. o.glance: { t0, t1, eye(M): where it is seen from, at(M): what it looks at, fov }. Looking about yourself ends it
  out = 0; glance(dt, o) { const g = o.glance; if (!g) return null; const c = this.c, t = this.t; if (this.idle < .02 && t > g.t0) g.t1 = min(g.t1, t); const w = t > g.t0 && t < g.t1 ? 1 : 0; this.og = max(0, min(1, (this.og || 0) + (w ? dt : -dt) / 1.5)); const k = this.out = this.og * this.og * (3 - 2 * this.og); if (k < .001) return null; const E2 = g.eye(this.M), A2 = g.at(this.M); g.q ||= [V3(), V3()]; g.q[0].copy(c.position).lerp(E2, k); g.q[1].copy(X1).lerp(A2, k); c.position.copy(g.q[0]); c.up.set(0, 1, 0); c.lookAt(g.q[1]); return g; }
  snap() { this.fresh = true; }
}
// ---- sitting in seat i of a ride. o: act, h (height of the seat), camera (see RideCam), off: where you get off, or a function; can(): whether you may just now; lean(ride, i, x, dt); on(seat, dt)
export class Seat {
  scheme = 'ride'; camera = {};
  constructor(W, ride, i, o = {}) { this.W = W; this.ride = ride; this.i = i; this.o = { act: 'bench', h: .5, ...o }; this.me = W.me; this.M = new THREE.Matrix4(); this.v = 0; this.up = 0; }
  enter() { const W = this.W; this.old = W.cam; W.cam = new RideCam(W.cam, this.o.camera); W.cam.hang(this.M); this.ride.sit(this.i, this.me, this.o.act, this.o.h); this.ride.place(this.i, this.M); this.ride.put(this.me, this.M, this.o.h); this.x = this.me.x; this.z = this.me.z; this.y = this.me.y; this.ry = this.me.ry; this.o.start?.(this); }
  leave() { const W = this.W, c = W.cam; this.ride.stand(this.i); this.me.rx = this.me.rz = 0; this.me.phase = 0; if (c.old) { W.cam = this.old; this.old.half = c.half; this.old.yaw = c.yaw; this.old.pitch = .12; this.old.y = null; this.old.zoom = c.zoom; c.c.up.set(0, 1, 0); } this.o.stop?.(this); }
  out() { const W = this.W, o = this.o; if (o.can && !o.can(this)) { W.ui.say(o.wait || 'Not while it is moving. Hold on.', 2.4); return false; } const p = typeof o.off === 'function' ? o.off(this) : o.off; W.off(p.x + (W.who.n ? 1 : 0), p.z, p.ry); W.space.push(W.me, .28, W.me.y); W.cam.snap(W.me); W.sound.play('step'); o.done?.(this); return true; }
  update(dt, I) {
    const m = this.me, R = this.ride, o = this.o; if (I.pressed('use')) { I.eat('use'); if (this.out()) return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: 0, fast: 0 }; } o.lean?.(R, this.i, I.move.x, dt);
    R.place(this.i, this.M); R.put(m, this.M, o.h); this.x = m.x; this.y = m.y; this.z = m.z; this.ry = m.ry; this.up += ((I.held('jump') ? 1 : 0) - this.up) * ease(dt, 8); m.happy = this.up > .02 ? this.up : 0; this.hides = this.W.cam.first && !(this.W.cam.out > .1); const v = this.v = R.vel(this.i); o.on?.(this, dt, I); this.hand = I.held('jump');
    return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: v, fast: min(1.3, max(0, (v - (o.quick ?? 5)) / 11)), jig: this.jig || 0 };
  }
}

// ---- small electric cars that bump. box: [x0, z0, x1, z1]; each car is { x, z, ry, vx, vz, p: who drives, me: true if a player steers }
export class Bumpers {
  constructor(o) { this.o = { r: .82, top: 4.3, ...o }; this.cars = []; this.hits = []; this.on = true; this.t = 0; }
  add(c) { this.cars.push({ x: 0, z: 0, ry: 0, vx: 0, vz: 0, go: 0, st: 0, nod: 0, rock: 0, wheel: 0, cool: 0, stuck: 0, i: this.cars.length, ...c }); return this.cars.at(-1); }
  // those nobody steers pick somebody to chase, and think again now and then
  think(c, dt) { const B = this.o.box; c.cool -= dt; if (c.cool <= 0 || !c.to) { c.cool = 1.6 + (c.i * 37 % 10) * .22 + Math.random() * 1.5; const L = this.cars.filter(q => q !== c), me = L.filter(q => q.me && !(q.calm > 0)); c.to = me.length && Math.random() < .42 ? me[floor(Math.random() * me.length)] : Math.random() < .5 ? L[floor(Math.random() * L.length)] : { x: B[0] + 2 + Math.random() * (B[2] - B[0] - 4), z: B[1] + 2 + Math.random() * (B[3] - B[1] - 4) }; } const w = wrap(atan2(c.to.x - c.x, c.to.z - c.z) - c.ry), v = hypot(c.vx, c.vz); c.stuck = v < .5 ? c.stuck + dt : max(0, c.stuck - dt * 2); if (c.stuck > 1.1) { c.back = .9; c.stuck = 0; } if (c.back > 0) { c.back -= dt; c.go = -.7; c.st = c.i % 2 ? 1 : -1; } else { c.go = abs(w) > 1.6 ? .55 : .9; c.st = max(-1, min(1, -w * 1.6)); } if (hypot(c.to.x - c.x, c.to.z - c.z) < 1.4) c.cool = min(c.cool, .3); }
  // somebody has just got in: the car is turned to where the floor is most open, those right beside it are eased off, and nobody comes after it for a moment
  clear(c) { const B = this.o.box, r = this.o.r; let best = -1, way = c.ry; for (let i = 0; i < 16; i++) { const a = c.ry + i * PI / 8 * (i % 2 ? 1 : -1), s = sin(a), k = cos(a); let d = min(s > .01 ? (B[2] - c.x) / s : s < -.01 ? (B[0] - c.x) / s : 99, k > .01 ? (B[3] - c.z) / k : k < -.01 ? (B[1] - c.z) / k : 99) - r; for (const q of this.cars) { if (q === c) continue; const x = q.x - c.x, z = q.z - c.z, f = x * s + z * k, l = abs(x * k - z * s); if (f > 0 && l < r * 2.3) d = min(d, f - r * 2); } if (d > best + .4) { best = d; way = a; } } c.ry = wrap(way); c.vx = c.vz = 0; this.ease(c, 12); }
  // those beside it are eased off, and for so many seconds nobody comes after it and nobody can hold it up
  ease(c, calm) { const B = this.o.box, r = this.o.r; c.calm = calm; for (const q of this.cars) { if (q === c) continue; if (q.to === c) q.to = null; const x = q.x - c.x, z = q.z - c.z, d = hypot(x, z) || 1; if (d < r * 3.4) { q.vx = x / d * 2; q.vz = z / d * 2; q.back = 0; q.to = { x: max(B[0] + 1, min(B[2] - 1, q.x + x / d * 5)), z: max(B[1] + 1, min(B[3] - 1, q.z + z / d * 5)) }; q.cool = 1.6; } } }
  step(dt) {
    const o = this.o, B = o.box; this.t += dt; this.hits.length = 0; for (const c of this.cars) { if (c.calm > 0) c.calm -= dt; if (!c.me) if (this.on) this.think(c, dt); else c.go = c.st = 0; const s = sin(c.ry), k = cos(c.ry); let f = c.vx * s + c.vz * k, l = c.vx * k - c.vz * s; const live = this.on ? 1 : 0; f += (c.go * live * (c.go < 0 ? 2.6 : o.top * (c.pace || 1)) - f) * ease(dt, abs(c.go) > .05 ? 1.7 : .9); l *= exp(-dt * 3.4); c.ry = wrap(c.ry - c.st * 2.3 * min(1, .3 + abs(f) / 1.6) * live * dt * (f < -.2 ? -1 : 1)); c.vx = s * f + k * l; c.vz = k * f - s * l; c.x += c.vx * dt; c.z += c.vz * dt; c.nod += -c.nod * ease(dt, 7); c.rock += -c.rock * ease(dt, 6); c.wheel += (c.st - c.wheel) * ease(dt, 9); c.v = f;
      const wall = (nx, nz, d) => { if (d < o.r) { c.x += nx * (o.r - d); c.z += nz * (o.r - d); const v = c.vx * nx + c.vz * nz; if (v < 0) { this.bang(c, null, -v, c.x - nx * o.r, c.z - nz * o.r); c.vx -= 1.55 * v * nx; c.vz -= 1.55 * v * nz; } } }; wall(1, 0, c.x - B[0]); wall(-1, 0, B[2] - c.x); wall(0, 1, c.z - B[1]); wall(0, -1, B[3] - c.z); }
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) { const a = this.cars[i], b = this.cars[j], dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz), R = o.r * 2; if (d >= R || d < 1e-4) continue; const nx = dx / d, nz = dz / d, p = R - d, wa = a.calm > 0 ? .06 : b.calm > 0 ? .94 : .5, wb = 1 - wa; /* who has only just got in is not held up */ a.x -= nx * p * wa; a.z -= nz * p * wa; b.x += nx * p * wb; b.z += nz * p * wb; const v = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (v < 0) { const q = -v * 1.84; a.vx -= q * nx * wa; a.vz -= q * nz * wa; b.vx += q * nx * wb; b.vz += q * nz * wb; this.bang(a, b, -v, a.x + nx * o.r, a.z + nz * o.r); } }
  }
  bang(a, b, v, x, z) { if (v < .5) return; const k = min(1, v / 6); for (const c of [a, b]) if (c) { const s = sin(c.ry), q = cos(c.ry), dx = x - c.x, dz = z - c.z; c.nod += (dx * s + dz * q) * k * .22; c.rock += (dx * q - dz * s) * k * .2; } this.hits.push({ a, b, v, x, z }); }
}
// steering one of them. o: off (where you get out), camera, on(mover, dt)
export class Bumper {
  scheme = 'car'; act = 'drive';
  constructor(W, B, c, o = {}) { this.W = W; this.B = B; this.c = c; this.o = o; this.me = W.me; this.camera = { dist: 4.4, up: 1.7, side: 0, lazy: 1.7, rest: .30, wide: 5, fov: 58, ...o.camera }; }
  enter() { const c = this.c; c.was = c.p; c.p = this.me; c.me = true; this.B.clear(c); this.me.act = 'drive'; this.me.seat = .42; this.me.busy = true; this.me.speed = 0; this.o.start?.(this); }
  leave() { const c = this.c, m = this.me; c.me = false; c.go = c.st = 0; c.p = c.was || null; m.busy = false; m.act = ''; m.seat = undefined; m.rx = m.rz = 0; this.o.stop?.(this); }
  steer(I, cam) { if (I.device === 'keys' || !I.assist) return I.move.x; const m = hypot(I.move.x, I.move.y); if (m < .15) return 0; const y = cam.yaw, wx = I.move.x * cos(y) + I.move.y * sin(y), wz = -I.move.x * sin(y) + I.move.y * cos(y); return max(-1, min(1, -wrap(atan2(wx, wz) - this.c.ry) * 1.6)); }
  update(dt, I, cam) { const c = this.c, W = this.W; if (I.pressed('use')) { I.eat('use'); const p = this.o.off; W.off(p.x + W.who.n, p.z, p.ry); W.cam.snap(W.me); return { x: p.x, y: W.me.y, z: p.z, ry: p.ry, speed: 0, fast: 0 }; } c.go = I.held('brake') ? -1 : I.assist && I.device !== 'keys' ? min(1, hypot(I.move.x, I.move.y) * 1.2) : I.value('go') || (I.device === 'pad' ? max(0, -I.move.y) : 0); c.st = this.steer(I, cam); if (!this.went && abs(c.go) > .1) { this.went = true; this.B.ease(c, 2); } /* the quiet lasts until you first drive off, and a moment longer */ this.o.on?.(this, dt, I); this.x = c.x; this.z = c.z; this.y = this.B.o.y; this.ry = c.ry; return { x: c.x, y: this.B.o.y, z: c.z, ry: c.ry, speed: abs(c.v || 0), fast: 0 }; }
}
