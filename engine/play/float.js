// Where nothing weighs anything: drift where you look, push off from a wall with one button, and carry on until something stops you. Hands and feet meet the wall before the head does.
//
//   W.feet2 = new Float(W, { field: (x, y, z) => how much room there is, r: .5 })     W.board(floater)     floater.put(x, y, z, ry)
//   o.along: (x, y, z) => [x, y, z] the way a passage goes here: with help on (touch) the thumb follows it round the bend     W.on('pat', how hard) a hand on the wall     W.on('kick')
import { wrap } from './camera.js';
import { len3 } from '../fast.js';
const { sin, cos, max, min, abs, exp, PI, atan2, asin } = Math, ease = (dt, k) => 1 - exp(-dt * k), clamp = (v, a, b) => max(a, min(b, v));
export class Float {
  scheme = 'float'; camera = { dist: 2.5, up: .10, side: .22, rest: .10, low: -1.0, high: 1.0, fov: 64, free: true, lazy: .9, wide: 4 }; hides = false;
  constructor(W, o = {}) { this.W = W; this.o = { slow: 1.5, pull: 2.6, kick: 1.9, r: .52, ...o }; this.x = this.y = this.z = this.vx = this.vy = this.vz = this.t = this.rest = 0; this.ry = 0; this.n = [0, 1, 0]; }
  put(x, y, z, ry = 0) { Object.assign(this, { x, y, z, ry, vx: 0, vy: 0, vz: 0 }); const m = this.W.me; m.x = x; m.y = y - .95; m.z = z; m.ry = ry; m.rx = m.rz = 0; return this; }
  enter() { const m = this.W.me; m.act = 'float'; m.speed = 0; m.air = 0; m.pivot = 0; this.W.cam.zoom = 1; }
  leave() { const m = this.W.me; m.act = ''; m.rx = m.rz = 0; }
  update(dt, I, cam) {
    const o = this.o, W = this.W, m = W.me, mv = I.move, mag = min(1, Math.sqrt(mv.x * mv.x + mv.y * mv.y)), free = !m.busy; this.t += dt; const a = cam.yaw + PI, p = clamp(-cam.pitch + .10, -1.2, 1.2); let fx = sin(a) * cos(p), fy = sin(p), fz = cos(a) * cos(p); const rx = -cos(a), rz = sin(a);
    // by touch the thumb means: along the passage, that way
    if (I.assist && o.along && mag > .2) { const t = o.along(this.x, this.y, this.z), k = t[0] * fx + t[2] * fz, s = k < 0 ? -1 : 1; if (abs(k) > .35) { fx = fx * .25 + t[0] * s * .75; fy = fy * .3 + t[1] * s * .75; fz = fz * .25 + t[2] * s * .75; } }
    if (free && mag > .08) { const k = o.pull * dt * mag, q = -mv.y / (mag || 1), r = mv.x / (mag || 1); this.vx += (fx * q + rx * r) * k; this.vy += fy * q * k; this.vz += (fz * q + rz * r) * k; }
    if (free && I.pressed('jump') && this.rest <= 0) { this.rest = .45; this.vx += fx * o.kick; this.vy += fy * o.kick; this.vz += fz * o.kick; W.on('kick', this); I.rumble(.22, .3, 80); } this.rest = max(0, this.rest - dt);
    const v0 = len3(this.vx, this.vy, this.vz), drag = mag > .08 ? .55 : I.assist ? 1.1 : .30, top = o.slow * 1.75; let k = 1 - ease(dt, drag + (v0 > top ? (v0 - top) * 1.5 : 0)); if (!free) k = 1 - ease(dt, 2.5); this.vx *= k; this.vy *= k; this.vz *= k; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    // the wall: a hand goes out, and you come away from it slowly
    for (let i = 0; i < 3; i++) { const d = o.field(this.x, this.y, this.z); if (d >= o.r) break; const e = .06; let gx = o.field(this.x + e, this.y, this.z) - o.field(this.x - e, this.y, this.z), gy = o.field(this.x, this.y + e, this.z) - o.field(this.x, this.y - e, this.z), gz = o.field(this.x, this.y, this.z + e) - o.field(this.x, this.y, this.z - e); const l = len3(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; const u = o.r - d; this.x += gx * u; this.y += gy * u; this.z += gz * u;
      const n = this.vx * gx + this.vy * gy + this.vz * gz; if (n < 0) { const b = 1.22; this.vx -= gx * n * b; this.vy -= gy * n * b; this.vz -= gz * n * b; if (n < -.30 && (this.pt || 0) < this.t) { this.pt = this.t + .35; this.reach = 1; W.on('pat', -n); I.rumble(min(.4, -n * .16), .15, 60); } } }
    // the body turns after the way it goes, a little late, and lies along it
    const v = len3(this.vx, this.vy, this.vz), w = free ? mag > .08 || v > .5 ? 1 : .25 : .4; this.ry = wrap(this.ry + wrap(a - this.ry) * ease(dt, 2.6 * w)); const tilt = clamp((v - .15) * .55, 0, .85) * (free ? 1 : .2), climb = v > .1 ? asin(clamp(this.vy / v, -1, 1)) : 0; m.ry = this.ry; m.rx += (tilt - climb * .5 - m.rx) * ease(dt, 2.2); m.rz += (.10 * sin(this.t * .43) + clamp(mv.x, -1, 1) * -.16 - m.rz) * ease(dt, 1.6); this.reach = max(0, (this.reach || 0) - dt * 1.6);
    m.x = this.x; m.z = this.z; m.y = this.y - .95 + .03 * sin(this.t * .7); m.speed = v; m.air = 0; if (m.act === '') m.act = 'float'; return { x: this.x, y: this.y, z: this.z, ry: v > .4 ? atan2(this.vx, this.vz) : this.ry, speed: v > .5 ? v : 0, fast: 0, slope: 0 };
  }
}
