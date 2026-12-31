// A ride in the dark: a small round car that follows a line from scene to scene, swings round to face each of them, and carries a lantern for everybody in it.
//
//   const car = new Dark({ seats: [[-.36, .56, -.1], [.36, .56, -.1]], legs: [{ track, from, to, pace: [[s, metres a second], ...], face: [[s, angle], ...], stops: [{ s, hold, spin }] }, ...] })
//   W.board(new Lantern(W, car, i, { off, on, stop }))        look about to aim the light, steer to turn the car a little; hold to lift the lantern
//   each frame: car.step(dt); car.car(M) for the car, car.beams[i] = { p, d, up } for the light of seat i
//
// A leg is a stretch of line (gfx/… Track with closed: false). The legs follow one another, and each may lie somewhere else altogether: from the last dark metre of one it goes on in the first of the next.
import * as THREE from 'three';
import { Ride, Seat } from './ride.js';
import { SCHEMES } from '../input/input.js';
const { sin, cos, max, min, abs, exp, PI, atan2, asin } = Math, ease = (dt, k) => 1 - exp(-dt * k), V3 = () => new THREE.Vector3(), sm = v => { v = max(0, min(1, v)); return v * v * (3 - 2 * v); };
SCHEMES.dark ||= { title: 'In the dark', move: 'Turn the car, light up and down', actions: { jump: { keys: ['Space'], mouse: [0], pad: [0, 7], label: 'Lift the lantern, hold', touch: { kind: 'hold', icon: 'up', slot: 0 } }, use: { keys: ['KeyE', 'KeyF', 'Enter'], pad: [3, 1], label: 'Get off', touch: { kind: 'lift', icon: 'off', slot: 1 } } } };
SCHEMES.boo ||= { title: 'Under a sheet', move: 'Pick a place to stand', actions: { boo: { keys: ['Space'], mouse: [0], pad: [0, 7, 2], label: 'Say boo', touch: { kind: 'press', icon: 'use', slot: 0 } }, use: { keys: ['KeyE', 'KeyF', 'Backspace'], pad: [3, 1], label: 'Hang up the sheet', touch: { kind: 'lift', icon: 'off', slot: 1 } } } };
const A = V3(), F = V3(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ');
// a value that is told at some places and glides between them. L: [[s, v], ...]
export const told = (L, s) => { if (typeof L === 'function') return L(s); if (!L?.length) return 0; if (s <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (s < L[i][0]) { const a = L[i - 1], b = L[i]; return a[1] + (b[1] - a[1]) * sm((s - a[0]) / (b[0] - a[0])); } return L.at(-1)[1]; };
// where a car stands s metres along a line, turned by `turn` from the way it goes
export function stand(track, s, turn, M, tip = 0) { track.matrix(max(.02, min(track.len - .02 - track.h, s)), M1); const e = M1.elements; F.set(e[8], e[9], e[10]); A.set(e[12], e[13], e[14]); M.makeRotationFromEuler(E.set(-asin(max(-1, min(1, F.y))) + tip, atan2(F.x, F.z), 0)); M.multiply(M2.makeRotationY(turn)); return M.setPosition(A); }
export class Dark extends Ride {
  constructor(o) { super(o.seats.length); this.o = o; this.legs = o.legs; this.leg = 0; this.s = this.legs[0].from; this.v = 0; this.state = 'wait'; this.wait = 0; this.turn = 0; this.tv = 0; this.want = o.seats.map(() => 0); this.beams = o.seats.map(() => ({ p: V3(), d: new THREE.Vector3(0, 0, 1), up: 0, on: 0 })); this.spin = 0; this.trips = 0; this.jolt = 0; this.time = 0; this.sway = 0; }
  go() { if (this.state !== 'wait') return; this.state = 'go'; this.leg = 0; this.s = this.legs[0].from; this.time = 0; this.spin = 0; this.held = null; for (const l of this.legs) for (const q of l.stops || []) q.done = false; }
  get track() { return this.legs[this.leg].track; }
  car(M) { const l = this.legs[this.leg]; stand(l.track, this.s, told(l.face, this.s) + this.turn + this.spin, M, this.jolt); return M; }
  place(i, M) { this.car(M); const a = this.o.seats[i]; return M.multiply(M2.makeTranslation(a[0], a[1], a[2])); }
  vel() { return this.v; }
  step(dt) {
    this.t += dt; const w = this.want.reduce((a, b) => a + b, 0) / max(1, this.seats.filter(s => s.p?.self).length); this.tv += ((w * .72 - this.turn) * 26 - this.tv * 8.4) * dt; this.turn += this.tv * dt; this.jolt += (-this.jolt) * ease(dt, 7); if (this.state === 'wait') { this.v = 0; this.wait += dt; return; } this.wait = 0; this.time += dt;
    const l = this.legs[this.leg], q = this.held; if (q) { q.t += dt; const k = sm(q.t / q.hold); this.spin = q.spin0 + q.spin * k; this.v += -this.v * ease(dt, 6); if (q.t >= q.hold) { this.held = null; this.spin %= 2 * PI; } return; }
    let v = told(l.pace, this.s); for (const p of l.stops || []) if (!p.done && p.s > this.s) v = min(v, max(.3, Math.sqrt(2 * 1.1 * (p.s - this.s)))); this.v += (v - this.v) * ease(dt, this.v > v ? 3.4 : 1.5); const s0 = this.s; this.s += this.v * dt; for (const p of l.stops || []) if (!p.done && this.s >= p.s && s0 <= p.s) { p.done = true; this.held = { ...p, t: 0, spin0: this.spin }; }
    this.joint = (this.joint || 0) + this.v * dt; if (this.joint > 2.2) { this.joint -= 2.2; this.jolt = .012; this.clack = 1; } if (this.s >= l.to) { if (this.leg < this.legs.length - 1) { this.leg++; this.s = this.legs[this.leg].from; this.o.next?.(this, this.leg); } else { this.leg = 0; this.s = this.legs[0].from; this.state = 'wait'; this.v = 0; this.wait = 0; this.spin = 0; this.trips++; this.o.home?.(this); } }
  }
}
// sitting in it with a lantern
export class Lantern extends Seat {
  scheme = 'dark';
  constructor(W, ride, i, o = {}) { super(W, ride, i, { act: 'bench', h: .5, quick: 30, ...o, camera: { first: true, eye: .64, span: 1.7, home: true, back: 1.8, roll: .35, low: -.75, high: .75, fov: 66, wide: 0, ...o.camera } }); this.lift = 0; this.dv = V3(); this.beam = ride.beams[i]; }
  enter() { super.enter(); this.beam.on = 1; this.beam.d.set(0, 0, 1).transformDirection(this.M); }
  leave() { this.beam.on = 0; this.ride.want[this.i] = 0; super.leave(); }
  update(dt, I, cam) {
    const c = this.W.cam, R = this.ride, out = super.update(dt, I, cam); if (this.W.mover !== this) return out; R.want[this.i] = -I.move.x; if (abs(I.move.y) > .12) { c.pa = max(-.7, min(.7, (c.pa || 0) + I.move.y * dt * 1.5)); c.idle = 0; } this.me.happy = 0; this.lift += ((this.hand ? 1 : 0) - this.lift) * ease(dt, 7);
    // seen from behind when the view button says so
    if (c.o) c.o.first = c.zoom < 1.3; this.hides = c.first; const b = this.beam, a = R.o.seats[this.i], side = a[0] < 0 ? 1 : -1; R.car(M3); b.p.set(-side * .78, 1.0 + this.lift * .34, .72).applyMatrix4(M3); // the light hangs a little behind the way you look
    F.set(0, 0, -1).applyQuaternion(c.c.quaternion).multiplyScalar(c.first ? 7 : 11).add(c.c.position).sub(b.p).normalize(); /* onto what is in the middle of the view */ const q = this.aim?.(b, F); void q; this.dv.x += ((F.x - b.d.x) * 90 - this.dv.x * 13) * dt; this.dv.y += ((F.y - b.d.y) * 90 - this.dv.y * 13) * dt; this.dv.z += ((F.z - b.d.z) * 90 - this.dv.z * 13) * dt; b.d.addScaledVector(this.dv, dt).normalize(); b.up = this.lift; return out;
  }
}
export { sm }; void sin; void cos;
