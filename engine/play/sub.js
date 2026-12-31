// A small submarine: heavy, gentle and forgiving. The stick drives and turns her, the tanks take her up and down, and she carries on a little after you let go. Whatever you look at,
// the lamps swing round to it. Seen from behind, or, a step closer, from your own seat at the window. A second person can sit beside you and look after the lamps.
//
//   const sub = new Sub(W, { field, r: 1.3, limit: () => 82, top: () => -2.4, flow: (x, y, z) => [0, 0, 0] })     W.board(sub)
//   sub.x .y .z .ry .pitch .roll .v     sub.aim = [yaw, pitch] of the lamps, against the hull     sub.dir() the way they shine
//   W.on('tank', 1 | -1) the tanks change their mind    W.on('knock', how hard)    W.on('wash', { x, y, z, k }) the thrusters blow over the ground    W.on('deepest', 0..1) near the limit
//   const mate = new Mate(W, sub)       W.as(W.two, () => W.board(mate))      while sub.mate is set the lamps follow the mate's eyes and not the driver's
import { wrap } from './camera.js';
const { sin, cos, max, min, abs, hypot, exp, PI, atan2, sign } = Math, ease = (dt, k) => 1 - exp(-dt * k), clamp = (v, a, b) => max(a, min(b, v));
const OUT = { dist: 7.6, up: 1.35, side: 1.15, lazy: 1.5, rest: .26, low: -1.15, high: 1.2, wide: 5, free: true, fov: 56 }, IN = { dist: .02, up: .20, side: 0, lazy: .9, rest: .06, low: -.85, high: .85, wide: 3, free: true, fov: 70 };
// what someone on board sees: from behind, or from the seat. eye: where the seat is, forward of the middle
function look(S, cam, dt, eye) {
  const inside = cam.zoom < .8; if (S.was !== inside) { S.was = inside; const k = inside ? IN : OUT; for (const q of ['dist', 'up', 'side', 'low', 'high', 'fov', 'lazy', 'rest', 'wide']) cam[q] = k[q]; S.hides = inside; cam.fx = 1; }
  cam.yaw = wrap(cam.yaw + S.sub.w * dt * (inside ? 1 : .9)); if (inside) { const a = wrap(cam.yaw - PI - S.sub.ry), b = clamp(a, -1.15, 1.15); if (a !== b) cam.yaw = wrap(S.sub.ry + PI + b); cam.zoom = min(cam.zoom, .62); } return inside ? eye : 0;
}
export class Sub {
  scheme = 'sub'; camera = OUT; hides = false;
  constructor(W, o = {}) {
    this.W = W; this.sub = this; this.o = { slow: 3.5, fast: 6.6, lift: 2.8, turn: .92, r: 1.3, seat: [0, -.42, .02], ...o }; this.x = this.z = 0; this.y = -8; this.ry = 0; this.vx = this.vy = this.vz = this.w = 0; this.pitch = this.roll = this.pv = this.rv = 0; this.thr = this.tank = 0; this.aim = [0, 0]; this.lamps = 1; this.k = 1; this.v = 0; this.t = 0; this.mate = null; this.eye = 0; this.hum = 0;
  }
  put(x, y, z, ry) { Object.assign(this, { x, y, z, ry, vx: 0, vy: 0, vz: 0, w: 0, thr: 0, tank: 0, pitch: 0, roll: 0, pv: 0, rv: 0 }); return this; }
  enter() { this.was = undefined; const m = this.W.me; m.act = 'bench'; m.seat = .42; m.busy = true; m.pivot = 0; m.rx = m.rz = 0; m.speed = 0; m.tread = 0; this.W.cam.zoom = 1; }
  leave() { const m = this.W.me; m.act = ''; m.seat = undefined; m.busy = false; m.rx = m.rz = 0; this.thr = this.tank = 0; if (this.W.cam.zoom < .8) this.W.cam.zoom = 1; }
  // somebody sits where their seat is, however she lies
  sit(m, s) { const c = cos(this.ry), n = sin(this.ry), y = s[1] - s[2] * this.pitch; m.x = this.x + c * s[0] + n * s[2]; m.y = this.y + y - .42; m.z = this.z - n * s[0] + c * s[2]; m.ry = this.ry; m.rx = this.pitch; m.rz = this.roll; m.speed = 0; m.air = 0; }
  dir() { const a = this.ry + this.aim[0], p = this.aim[1] - this.pitch * .5; return [sin(a) * cos(p), sin(p), cos(a) * cos(p)]; }
  // the lamps follow the eyes, a little behind them
  follow(cam, dt) { const a = clamp(wrap(cam.yaw + PI - this.ry), -1.3, 1.3), p = clamp(-cam.pitch + (cam.zoom < .8 ? 0 : .05), -1.1, .8), da = a - this.aim[0], dp = p - this.aim[1]; this.aim[0] += da * ease(dt, 5.5); this.aim[1] += dp * ease(dt, 5.5); this.servo = min(1, hypot(da, dp) * 2.2); }
  update(dt, I, cam) {
    const o = this.o, W = this.W, me = W.me, mv = I.move, run = I.held('run'), hold = I.held('brake'), f = -mv.y, up = (I.held('up') ? 1 : 0) - (I.held('down') ? 1 : 0); this.t += dt;
    if (up && up !== this.upWas) W.on('tank', up); this.upWas = up; const go = clamp(f + (run && f > -.1 ? .25 : 0), -1, 1); this.thr += ((hold ? 0 : go) - this.thr) * ease(dt, 2.6); this.tank += ((hold ? 0 : up) - this.tank) * ease(dt, up ? 1.9 : 1.4);
    const turn = clamp(mv.x * (I.keyed ? .85 : 1), -1, 1); this.w += (-sign(turn) * abs(turn) ** 1.25 * o.turn * (run ? .86 : 1) - this.w) * ease(dt, 2.7); this.ry = wrap(this.ry + this.w * dt);
    // along her keel she runs on, sideways the water stops her
    const s = sin(this.ry), c = cos(this.ry), top = run ? o.fast : o.slow, fl = o.flow?.(this.x, this.y, this.z) || [0, 0, 0]; let vf = this.vx * s + this.vz * c, vs = this.vx * c - this.vz * s; const was = vf; vf += (this.thr * (this.thr < 0 ? .6 : 1) * top - vf) * ease(dt, hold ? 3 : abs(this.thr) > .1 ? 1.25 : .7); vs *= 1 - ease(dt, hold ? 4 : 1.7); this.vy += (this.tank * o.lift * (run ? 1.6 : 1) - this.vy) * ease(dt, hold ? 3 : up ? 1.5 : .95); this.vx = s * vf + c * vs; this.vz = c * vf - s * vs;
    this.x += (this.vx + fl[0]) * dt; this.y += (this.vy + fl[1]) * dt; this.z += (this.vz + fl[2]) * dt;
    // the surface, and as deep as the glass is good for
    const roof = o.top?.(this.x, this.z) ?? -2.2, lim = -(o.limit?.() ?? 999); if (this.y > roof) { this.y += (roof - this.y) * ease(dt, 6); if (this.vy > 0) this.vy *= 1 - ease(dt, 5); } const near = clamp((lim + 9 - this.y) / 9, 0, 1.4); if (near > 0) W.on('deepest', near); if (this.y < lim) { this.vy += (min(3, (lim - this.y) * 1.6) - this.vy) * ease(dt, 3); }
    // rock: pushed out of it, sliding along, with a soft knock
    let hit = 0; const F = o.field; if (F) for (let i = 0; i < 3; i++) { const d = F(this.x, this.y, this.z); this.room = d; if (d >= o.r) break; const e = .2, gx = F(this.x + e, this.y, this.z) - F(this.x - e, this.y, this.z), gy = F(this.x, this.y + e, this.z) - F(this.x, this.y - e, this.z), gz = F(this.x, this.y, this.z + e) - F(this.x, this.y, this.z - e), l = hypot(gx, gy, gz) || 1, k = min(.6, o.r - d); this.x += gx / l * k; this.y += gy / l * k; this.z += gz / l * k; const vn = (this.vx * gx + this.vy * gy + this.vz * gz) / l; if (vn < 0) { hit = max(hit, -vn); const b = 1.22; this.vx -= vn * gx / l * b; this.vy -= vn * gy / l * b; this.vz -= vn * gz / l * b; this.pv += gy / l * .1; this.rv += (gx * c - gz * s) / l * -vn * .12; } }
    if (hit > .7 && (this.kt || 0) < this.t) { this.kt = this.t + .5; W.on('knock', hit); I.rumble(min(.8, .2 + hit * .14), .25, 140); cam.shake = min(.55, hit * .12); }
    // the thrusters stir up whatever lies underneath
    const work = max(abs(this.thr) * (run ? 1 : .7), abs(this.tank) * .9, abs(this.w) * .5); if (work > .15 && (this.wt = (this.wt || 0) - dt) < 0) { this.wt = .07; const g = o.floor ? o.floor(this.x, this.z) : -1e9, h = this.y - g; if (h < 4.2) W.on('wash', { x: this.x - s * .7, y: g, z: this.z - c * .7, k: work * (1 - (h - 1) / 3.4), h }); }
    // she nods as she sets off, leans into a turn, and hangs a little in the water when nothing happens
    const wp = clamp(-this.vy * .055 - (vf - was) / max(dt, .004) * .022 * (dt > .001 ? 1 : 0), -.30, .30) + .018 * sin(this.t * .9), wr = clamp(this.w * vf * .055 + vs * .05, -.34, .34) + .022 * sin(this.t * .7 + 1); this.pv += ((wp - this.pitch) * 7 - this.pv * 3.6) * dt; this.pitch += this.pv * dt; this.rv += ((wr - this.roll) * 7 - this.rv * 3.4) * dt; this.roll += this.rv * dt;
    this.v = hypot(vf, vs, this.vy); this.vf = vf; if ((this.hum -= dt) < 0) { this.hum = .12; if (work > .2) I.rumble(.03 * work, .05 + .09 * work, 120); I.trigger?.(hold ? .2 : 0, run ? .28 : 0, 130); }
    this.sit(me, o.seat); const e = this.eye || look(this, cam, dt, -.42); if (!this.mate) this.follow(cam, dt); return { x: this.x + s * e, y: this.y, z: this.z + c * e, ry: this.ry, speed: abs(vf) + .4 * abs(this.vy), fast: max(0, (abs(vf) - o.slow) / (o.fast - o.slow)), slope: clamp(-this.vy * .09, -.3, .3) };
  }
}
// the other seat
export class Mate {
  scheme = 'mate'; camera = OUT; hides = false;
  constructor(W, sub, o = {}) { this.W = W; this.sub = sub; this.o = { seat: [.42, -.42, -.3], ...o }; }
  enter() { this.was = undefined; const m = this.W.me; m.act = 'bench'; m.seat = .42; m.busy = true; m.pivot = 0; m.rx = m.rz = 0; m.tread = 0; this.sub.mate = this; this.W.cam.zoom = .62; this.W.cam.snap(this.sub); }
  leave() { const m = this.W.me; m.act = ''; m.seat = undefined; m.busy = false; m.rx = m.rz = 0; this.sub.mate = null; this.W.cam.zoom = 1; }
  update(dt, I, cam) { const S = this.sub, e = look(this, cam, dt, -.42); S.sit(this.W.me, this.o.seat); S.follow(cam, dt); void I; return { x: S.x + sin(S.ry) * e, y: S.y, z: S.z + cos(S.ry) * e, ry: S.ry, speed: 0, fast: 0 }; }
}
void atan2;
