// A small lander on one engine, where there is no air: the stick leans it, one button holds it up. Gentle, easy to read, and it cannot be broken: too hard is a bounce.
//
//   const craft = new Hover(W, { floor: (x, z) => y, g: 1.62, legs: 1.1, burn: 1 })     W.board(craft)
//   craft.put(x, y, z, ry)   craft.x .y .z (y: the soles of its feet)  .ry .pitch .roll   .thr 0..1   .jets [x, z] what the little ones do   .fuel 1..0   .down: standing
//   craft.h: how high the feet are     craft.safe: how fast it may fall from here and still land softly
//   W.on('touch', { v, side, craft })  feet on the ground, and how fast     W.on('lift', craft)     craft.used: what has been burnt, in the same kilos as o.tank
// By touch (I.assist) it steadies itself: it stops drifting when the thumb is lifted, and the engine wakes by itself before it falls too fast.
import { wrap } from './camera.js';
import { len2, len3 } from '../fast.js';
const { sin, cos, max, min, abs, exp, PI, atan2 } = Math, ease = (dt, k) => 1 - exp(-dt * k), clamp = (v, a, b) => max(a, min(b, v));
export class Hover {
  scheme = 'hover'; camera = { dist: 10.5, up: 1.7, side: 0, rest: .40, low: -.25, high: 1.35, fov: 56, wide: 5, lazy: .5, free: false }; hides = false;
  constructor(W, o = {}) { this.W = W; this.o = { g: 1.62, lift: 3.9, side: 2.3, top: 13, legs: 1.1, tank: 60, burn: 1, floor: (x, z) => W.space.floor(x, z, 1e3), seat: [0, 1.5, 0], ...o }; this.x = this.y = this.z = this.vx = this.vy = this.vz = this.ry = this.pitch = this.roll = this.thr = this.used = this.squash = this.sv = this.t = 0; this.jets = [0, 0]; this.down = false; this.held = false; this.me = W.me; }
  put(x, y, z, ry = 0) { Object.assign(this, { x, y, z, ry, vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, thr: 0, down: false, squash: 0, sv: 0, held: false }); this.ground = this.o.floor(x, z); this.h = y - this.ground; if (this.h < .05) { this.y = this.ground; this.down = true; } return this; }
  get fuel() { return max(0, 1 - this.used / this.o.tank); }
  get safe() { return .75 + max(0, this.h) * .16; }
  enter() { const m = this.me = this.W.me; m.act = 'bench'; m.seat = .42; m.busy = true; m.pivot = 0; m.speed = 0; m.rx = m.rz = 0; }
  leave() { const m = this.me; m.act = ''; m.seat = undefined; m.busy = false; m.rx = m.rz = 0; this.thr = 0; this.jets[0] = this.jets[1] = 0; }
  update(dt, I, cam) {
    const o = this.o, W = this.W, mv = I.move, help = I.assist, y0 = cam.yaw, mag = min(1, len2(mv.x, mv.y)); this.t += dt; let wx = 0, wz = 0; if (mag > .08 && !this.down) { wx = mv.x * cos(y0) + mv.y * sin(y0); wz = -mv.x * sin(y0) + mv.y * cos(y0); }
    let want = this.held ? 0 : max(I.value('go'), I.held('go') ? 1 : 0); const steady = I.held('brake');
    // falling too fast for how near the ground is: with help on, the engine wakes by itself, and just enough
    this.auto = 0; if (!this.down && (help || steady) && this.vy < -this.safe * .92) { const k = clamp((-this.vy - this.safe * .92) * 1.6 + o.g / o.lift, 0, 1); if (k > want) { this.auto = 1; want = k; } }
    if (this.fuel <= 0) want = min(want, .46); this.thr += (want - this.thr) * ease(dt, want > this.thr ? 7 : 9);
    if (this.down) { if (this.thr * o.lift > o.g * 1.12) { this.down = false; this.vy = .15; this.y += .03; W.on('lift', this); } }
    else {
      // sideways: four little jets, which also stop what is left once the stick is let go
      const e = this.jets, v = len2(this.vx, this.vz), hold = mag > .08 ? 0 : steady ? 1.6 : help ? 1.1 : .42; let ax = wx * o.side, az = wz * o.side; if (hold && v > .02) { const k = min(o.side, v * hold) / v; ax -= this.vx * k; az -= this.vz * k; } else if (mag > .08 && v > .3) { /* turning is quicker than speeding up */ const d = (this.vx * wx + this.vz * wz) / v / mag; if (d < .8) { ax -= this.vx * .5 * (1 - d); az -= this.vz * .5 * (1 - d); } }
      if (v > o.top) { const k = (v - o.top) * 1.5 / v; ax -= this.vx * k; az -= this.vz * k; } e[0] += (ax / o.side - e[0]) * ease(dt, 10); e[1] += (az / o.side - e[1]) * ease(dt, 10); this.vx += ax * dt; this.vz += az * dt; this.vy += (this.thr * o.lift - o.g) * dt; this.vy = clamp(this.vy, -11, 6); if (o.roof && this.y > o.roof && this.vy > 0) this.vy *= 1 - ease(dt, 2.5);
      this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; const b = o.bounds || W.space.bounds; if (this.x < b[0] + 6 || this.x > b[2] - 6) { this.x = clamp(this.x, b[0] + 6, b[2] - 6); this.vx *= -.3; } if (this.z < b[1] + 6 || this.z > b[3] - 6) { this.z = clamp(this.z, b[1] + 6, b[3] - 6); this.vz *= -.3; }
      this.used += (this.thr * 1.0 + (abs(e[0]) + abs(e[1])) * .10) * o.burn * dt;
      // it stays clear of what stands there: masts, rocks, a tower
      const p = this.p ||= { x: 0, z: 0 }; p.x = this.x; p.z = this.z; if (this.y - this.o.floor(this.x, this.z) < 45 && W.space.push(p, 1.7, this.y, 3.2, .3) > 0) { const S = W.space, n = this.vx * S.nx + this.vz * S.nz; if (n < 0) { this.vx -= n * S.nx * 1.4; this.vz -= n * S.nz * 1.4; if (n < -.6 && (this.kt || 0) < this.t) { this.kt = this.t + .5; W.on('knock', -n); I.rumble(min(.7, .2 - n * .1), .2, 130); } } this.x = p.x; this.z = p.z; }
    }
    const g = this.ground = o.floor(this.x, this.z); this.h = this.y - g;
    if (!this.down && this.h <= 0 && this.vy <= 0) { const v = max(0, -this.vy), side = len2(this.vx, this.vz); this.y = g; this.h = 0; this.squash = min(.34, v * .09 + this.squash); this.sv = 0; const hard = v > 2.1; if (hard) { this.vy = v * .34; this.vx *= .5; this.vz *= .5; } else { this.vy = this.vx = this.vz = 0; this.down = true; this.thr = 0; } I.rumble(min(.9, .22 + v * .22), min(.6, .1 + v * .1), 90 + min(200, v * 70)); W.on('touch', { v, side, craft: this, bounced: hard }); }
    // legs give a little; the hull leans the way it is pushed, and rights itself
    this.sv += (-this.squash * 90 - this.sv * 11) * dt; this.squash = clamp(this.squash + this.sv * dt, -.05, .4); const c = cos(this.ry), s = sin(this.ry), e = this.jets, f = e[0] * s + e[1] * c, r = e[0] * c - e[1] * s, tp = this.down ? 0 : f * .30, tr = this.down ? 0 : -r * .30; this.pitch += (tp - this.pitch) * ease(dt, this.down ? 7 : 3.6); this.roll += (tr - this.roll) * ease(dt, this.down ? 7 : 3.6);
    if (!this.down) { const d = wrap(y0 + PI - this.ry); this.ry = wrap(this.ry + d * ease(dt, .9)); } if ((this.hum = (this.hum || 0) - dt) < 0) { this.hum = .12; if (this.thr > .05) I.rumble(.05 + .16 * this.thr, .05 + .12 * this.thr, 130); I.trigger?.(0, this.fuel > 0 ? .25 * this.thr : .5, 130); }
    this.sit(this.me); const v = len3(this.vx, this.vy, this.vz); return { x: this.x, y: this.y, z: this.z, ry: v > 2 ? atan2(this.vx, this.vz) : this.ry, speed: v > 2 ? min(3, v * .3) : 0, fast: min(1, v / 14), slope: 0 };
  }
  sit(m) { const [a, b, d] = this.o.seat, c = cos(this.ry), s = sin(this.ry); m.x = this.x + a * c + d * s; m.y = this.y + b - this.squash; m.z = this.z - a * s + d * c; m.ry = this.ry; m.rx = this.pitch; m.rz = this.roll; m.air = 0; m.speed = 0; }
}
