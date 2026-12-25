// A car with real feel and forgiving hands. Four wheels each find the ground under them, springs and dampers carry the body, and the tyres grip,
// then let go a little at a time. Everything runs in small steps of about 1/120 s, so it drives the same at 30 and at 60 frames a second.
//
//   const c = new Car(me, W, { x, z, ry, body, under: (x, z) => ({ grip, drag, rough, name }), wet: (x, z) => depth, home: car => ({ x, y, z, ry }) });
//   o.g: how strongly things fall there, if it is not the Earth.
//   W.board(c);                      a player drives it with the 'car' controls
//   c.drive(dt, { steer, go, brake, hand });   anything else can drive it the same way: rivals, a film
//
// Weights are left out: every force is worked out for one kilogram, so numbers read as metres a second a second.
import { wrap } from './camera.js';
const { sin, cos, max, min, abs, hypot, atan2, exp, PI, sign, sqrt, round } = Math, ease = (dt, k) => 1 - exp(-dt * k), clamp = (v, a, b) => max(a, min(b, v));
const G = 9.8, ROAD = { grip: .9, drag: 0, rough: .3, name: 'gravel' };
export const SPEC = {
  axle: [1.22, -1.20], track: .74, r: .33, rest: .34, travel: .26, hub: .16, // front and rear axle from the middle, half the track, wheel radius, spring
  spring: 26, damp: 3.0, bump: 300, mass: [1.55, .62, 1.75], cg: .46, roll: .5, // stiffness and damping of each corner, how hard it is to pitch, roll and turn, height of the weight, share of it that rolls the body
  push: 8.0, power: 112, air: .00190, tyres: .16, brake: 9.4, back: 9, // most push, power, air and rolling drag, brakes, top speed in reverse
  gears: [11, 18.5, 26, 33, 41], shift: .20, lock: .62, peak: .185, tail: .70, rear: .66, loose: .42, swing: 4.2 // where each gear runs out, seconds a change takes, most steering, slip where grip is best, how much is left in a full slide, share of the push at the back, how much side grip the back keeps under full power, how hard power swings the back out on loose ground
};
export class Car {
  scheme = 'car'; holds = true; camera = { dist: 5.4, up: 1.05, side: 0, rest: .16, low: -.12, high: 1.1, fov: 58, wide: 13 }; act = 'drive';
  constructor(me, W, o = {}) {
    this.me = me; this.W = W; this.o = o; this.k = { ...SPEC, ...o.spec }; this.g = o.g ?? G; this.body = o.body; this.c = { steer: 0, go: 0, brake: 0, hand: 0 };
      this.w = [0, 1, 2, 3].map(i => ({ i, x: (i & 1 ? 1 : -1) * this.k.track, z: this.k.axle[i >> 1], c: 0, on: false, slip: 0, spin: 0, turn: 0, y: 0, wx: 0, wy: 0, wz: 0, u: { ...ROAD }, wet: 0, load: 0 }));
    this.steer = 0; this.shove = [0, 0]; this.t = 0; this.put(o.x || 0, o.z || 0, o.ry || 0, o.y);
  }
  // set it down somewhere, standing still
  put(x, z, ry, y) { this.x = x; this.z = z; this.ry = ry; const g = this.ground(x, z, y ?? 1e4); this.y = g + this.k.r + this.k.rest - this.g / 4 / this.k.spring - .02; this.vx = this.vy = this.vz = 0; this.pitch = this.roll = 0; this.wp = this.wr = this.wy = 0;
    const e = 1.1, f = this.ground(x + sin(ry) * e, z + cos(ry) * e, this.y + .3), b = this.ground(x - sin(ry) * e, z - cos(ry) * e, this.y + .3); this.pitch = -atan2(f - b, 2 * e); this.gear = 1; this.rev = .2; this.lift = 0; this.air = 0; this.v = 0; this.slide = 0; this.over = 0; this.deep = 0; this.hit = 0;
    for (const w of this.w) { w.slip = 0; w.spin = 0; } this.look = ry; this.rest(); }
  ground(x, z, y) { return this.W.space.floor(x, z, y, .5); }
  rest() { const b = this.body; if (!b) return; b.position.set(this.x, this.y, this.z); b.rotation.set(this.pitch, this.ry, this.roll, 'YXZ'); b.updateMatrixWorld(true); }
  get speed() { return hypot(this.vx, this.vz); }
  // ---- one small step
  step(h) {
    const k = this.k, c = this.c, sy = sin(this.ry), cy = cos(this.ry), sp = sin(this.pitch), cp = cos(this.pitch), sr = sin(this.roll), cr = cos(this.roll); let fy = 0, tp = 0, tr = 0, on = 0, gx = 0, gz = 0;
    // each wheel: where it is, how far its spring is pressed, how hard it stands on the ground
    for (const w of this.w) {
      const lx = w.x * cr, ly = w.x * sr, lz = w.z, ox = lx, oy = ly * cp - lz * sp, oz = ly * sp + lz * cp, wx = this.x + ox * cy + oz * sy, wz = this.z - ox * sy + oz * cy, wy = this.y + oy; w.wx = wx; w.wz = wz; const g = this.ground(wx, wz, wy); w.y = g; const len = wy - g - k.r, press = k.rest - len; const was = w.c;
        w.c = clamp(press, 0, k.rest + .1); w.on = press > 0; w.load = 0; w.hang = min(k.rest, max(k.rest - k.travel, len));
      if (w.on) { on++; const rate = clamp((w.c - was) / h, -6, 6), over = max(0, w.c - k.travel); let f = k.spring * w.c + (rate > 0 ? k.damp : k.damp * 1.25) * rate + k.bump * over; f = clamp(f, 0, 34); w.load = f; fy += f; tp -= f * lz; tr += f * w.x; const e = .45;
        gx += (this.ground(wx + e, wz, wy) - this.ground(wx - e, wz, wy)) / (2 * e); gz += (this.ground(wx, wz + e, wy) - this.ground(wx, wz - e, wy)) / (2 * e); } }
    // the engine: gears, a lift between them, and what reaches the ground
    const vf = this.vx * sy + this.vz * cy, vs = this.vx * cy - this.vz * sy, v = hypot(vf, vs), beta = v > 2.5 ? atan2(vs, abs(vf) + .4) : 0; this.v = vf; this.vs = vs; this.beta = beta; this.lift = max(0, this.lift - h);
      const back = this.gear === 0, top = k.gears[max(0, this.gear - 1)], wheel = this.w[2].spin * .5 + this.w[3].spin * .5, rw = abs(vf) + wheel; let want = back ? min(1, rw / k.back) : rw / top; const go = this.held ? 0 : c.go, brk = this.held ? 1 : c.brake;
    if (vf < .8 && brk > .2 && go < .1 && !this.held) this.gear = 0; else if (back && (go > .1 || vf > 1.2)) this.gear = 1;
      if (this.gear > 0 && this.lift <= 0) { if (abs(vf) > top * .97 && this.gear < k.gears.length && on > 1) { this.gear++; this.lift = k.shift; this.event('gear', this.gear); } else if (this.gear > 1 && abs(vf) < k.gears[this.gear - 2] * .74) { this.gear--; if (go > .4) this.lift = k.shift * .5; this.event('gear', this.gear); } }
    want = this.gear === 0 ? min(1, rw / k.back) : rw / k.gears[this.gear - 1]; const idle = .16 + (go > 0 && on < 2 ? go * .8 : 0), rv = this.held ? .18 + .62 * c.go * (.86 + .14 * sin(this.t * 23)) : max(idle, min(1.04, want)); this.rev += (rv - this.rev) * ease(h, this.lift > 0 ? 9 : 16);
    let drive = 0; const back2 = this.gear === 0; if (this.held) drive = 0; else if (back2) drive = -brk * 4.6 * clamp(1 - rw / k.back, 0, 1); else if (this.lift <= 0) drive = go * min(k.push, k.power / max(6, abs(vf)));
      const coast = !back2 && go < .05 ? .55 + 1.1 * this.rev : 0, stop = this.held ? k.brake : back2 ? (go > 0 ? go * k.brake : 0) : brk * k.brake;
    // steering: less lock the faster you go, and the front wheels lean into a slide by themselves
    const lock = k.lock / (1 + (abs(vf) / 15.5) ** 1.6) + .035, into = c.steer * beta > 0 ? min(1, abs(c.steer) * 1.2) * go : 0, aid = (c.aid ?? .55) * (vf > 3 ? 1 : 0) * (1 - .75 * into); const st = clamp(-c.steer * lock * (1 + abs(beta) * .9) + beta * aid * (c.hand > .3 ? .15 : 1), -k.lock, k.lock);
      this.steer += (st - this.steer) * ease(h, 15);
    // tyres: slip decides grip. A little slip grips best, a lot still holds most of it
    let ax = 0, az = 0, ty = 0; const total = fy || 1, bite = s => { const q = s / k.peak; return q < 1 ? q * (1.5 - .5 * q * q) : max(k.tail, 1 - (q - 1) * .085); };
    for (const w of this.w) {
      const front = w.i < 2, u = this.under(w); w.turn = front ? this.steer : 0;
        if (!w.on) { w.slip *= .97; w.spin += ((front ? 0 : drive > 0 ? 12 * go : 0) - w.spin) * ease(h, 6); continue; } const a = w.turn, dx = sin(a), dz = cos(a), px = vs + this.wy * w.z, pz = vf - this.wy * w.x, vl = px * dx + pz * dz, vt = px * dz - pz * dx; // speed along the wheel and across it
      const hand = !front && c.hand > .3, mu = u.grip * (1 - min(.35, w.wet * .5)) * (this.o.grip ?? 1), cap = mu * w.load * (1.06 - .012 * min(14, w.load)); let along = drive * (front ? 1 - k.rear : k.rear) * .5 * 1.0;
        const slow = (stop * (front ? .60 : .40) * .5 + coast * (front ? .3 : .7) * .5 + (hand ? 6.5 : 0)) * 1, vsg = clamp(vl / .5, -1, 1); along -= slow * vsg; along -= (k.tyres * 1.2 + u.drag + min(3.5, w.wet * 9) + (k.air * v * v) * 4 / 4) * .25 * vsg;
      const ang = atan2(vt, abs(vl) + 1.6), s = abs(ang), locked = hand && v > 1.5; let side = -sign(ang) * bite(s) * cap * (locked ? .30 : front ? 1.06 : .97 - .16 * clamp((go - .5) * 2, 0, 1) * min(1, v / 9)); const want2 = hypot(along, side), over = want2 / (cap + .01);
        if (over > 1) { if (front && along > 0) { const room = sqrt(max(0, cap * cap - side * side)); along = max(min(along, cap * .30), min(along, room)); } else { const lk = min(abs(along), cap * .92) * sign(along), room = sqrt(max(0, cap * cap - lk * lk));
        if (abs(side) > room) side = sign(side) * max(room, abs(side) * (locked ? .35 : front ? .62 : k.loose)); along = lk; } }
      const spin = drive !== 0 && abs(along) > cap * .80 ? (abs(drive) * .5 - cap * .75) : 0; w.spin += ((spin > 0 ? min(9, spin * 5 * (1 - min(.8, v / 34))) : 0) - w.spin) * ease(h, 5);
        w.slip = min(1.6, max(s / k.peak - .75, 0) * min(1, v / 5) * .55 + (locked ? .7 * min(1, v / 8) : 0) + w.spin * .10 + (stop > 5 && over > .9 ? .3 : 0));
      const FX = along * dx + side * dz, FZ = along * dz - side * dx; ax += FX; az += FZ; ty += FX * w.z - FZ * w.x; }
    void total; const n = on / 4; // slopes pull you down, held by the tyres when you stand still
    const gX = on ? gx / on : 0, gZ = on ? gz / on : 0, q = 1 / (1 + gX * gX + gZ * gZ); let sx = -gX * q * this.g * n, sz = -gZ * q * this.g * n; if (v < .7 && drive === 0 && n > .5) { sx *= .12; sz *= .12; this.vx *= exp(-h * 5); this.vz *= exp(-h * 5); this.wy *= exp(-h * 8); }
    const drag = on ? 0 : k.air * v; this.vx += (ax * cy + az * sy + sx - drag * this.vx) * h; this.vz += (-ax * sy + az * cy + sz - drag * this.vz) * h; this.vy += (fy - this.g) * h;
    // turning. Past a big angle the car is eased back, so a slide is held and not lost
    const far = abs(beta) - (c.hand > .3 ? 1.05 : c.save ?? .85), wide = c.steer * beta > 0 ? abs(beta) : 0; if (n > .4 && v > 4 && vf > 0) {
      if (c.hand > .3) ty -= c.steer * c.hand * 7.5 * min(1, v / 11) * clamp((1.05 - wide) / .35, 0, 1); // the handbrake swings the back round, and stops short of a spin
      else if (go > .5 && abs(c.steer) > .3) { const loose = clamp(1.16 - this.w[2].u.grip, .06, .42) / .42 * clamp(1 - ((c.aid ?? .55) - .55) / .3, 0, 1); ty -= c.steer * (go - .5) * 2 * k.swing * loose * min(1, v / 9) * clamp((.52 - wide) / .3, 0, 1); } } // power does the same on loose ground, up to an angle you can hold
     this.wy += ty / k.mass[2] * h; if (on) { this.wy *= exp(-h * (1.15 + .9 * (1 - min(1, v / 9)))); if (far > 0 && v > 6 && vf > 0) this.wy += sign(beta) * far * 26 * h; } const wmax = 2.9; this.wy = clamp(this.wy, -wmax, wmax); this.ry = wrap(this.ry + this.wy * h);
    // the body leans with what the tyres do
    tp -= az * k.cg * 1.7; tr += ax * k.cg * k.roll * 2; this.wp += tp / k.mass[0] * h; this.wr += tr / k.mass[1] * h;
      if (!on) { this.air += h; this.wy *= exp(-h * 1.4); this.wp *= exp(-h * 1.6); this.wr *= exp(-h * 3); const path = -atan2(this.vy, max(4, v)); this.wp += (clamp(path, -.35, .35) * .8 - this.pitch) * 5 * h; this.wr -= this.roll * 9 * h; } else { this.wp *= exp(-h * .8); this.wr *= exp(-h * 1.6);
      if (abs(this.roll) > .30) this.wr -= sign(this.roll) * (abs(this.roll) - .30) * 60 * h; }
    this.pitch = clamp(this.pitch + this.wp * h, -.95, .95); this.roll = clamp(this.roll + this.wr * h, -1.5, 1.5); this.x += this.vx * h; this.z += this.vz * h; this.y += this.vy * h;
    if (on && this.air > 0) { if (this.air > .16) this.event('land', this.drop, this.air); this.air = 0; } if (!on) this.drop = -this.vy;
    // the floor pan never goes into the ground
    const f = this.ground(this.x, this.z, this.y + .4) + .30; if (this.y < f) { this.y = f; if (this.vy < 0) { if (this.vy < -3) this.event('scrape', -this.vy); this.vy *= -.12; } }
  }
  under(w) { if ((w.n = (w.n || w.i) + 1) % 4 === 0 || !w.name) { const u = this.o.under?.(w.wx, w.wz) || ROAD; w.u.grip = u.grip; w.u.drag = u.drag; w.u.rough = u.rough; w.name = w.u.name = u.name; w.wet = this.o.wet?.(w.wx, w.wz) || 0; } return w.u; }
  event(what, a, b) { this.o.on?.(this, what, a, b); }
  // out of walls: two round bumpers, front and back, that scrape along and bounce a little
  walls() {
    const S = this.W.space, s = sin(this.ry), c = cos(this.ry);
      for (const e of [1.05, -1.05]) { const p = this.p ||= { x: 0, z: 0 }; p.self = this.solid; p.x = this.x + s * e; p.z = this.z + c * e; const x0 = p.x, z0 = p.z; if (S.push(p, .86, this.y - .55, 1.2, .3) <= 0) continue; const dx = p.x - x0, dz = p.z - z0, l = hypot(dx, dz); if (l < 1e-6) continue; const nx = dx / l, nz = dz / l;
      this.x += dx; this.z += dz; const rx = s * e, rz = c * e, vx = this.vx + this.wy * rz, vz = this.vz - this.wy * rx, vn = vx * nx + vz * nz, arm = rz * nx - rx * nz;
      if (vn < 0) { const hard = -vn, j = -(1 + (hard > 3 ? .28 : 0)) * vn / (1 + arm * arm / this.k.mass[2]); const tx = -nz, tz = nx, vt = vx * tx + vz * tz, f = clamp(-vt * .25, -j * .22, j * .22); this.vx += nx * j + tx * f; this.vz += nz * j + tz * f; this.wy += (arm * j * .8 + (rz * tx - rx * tz) * f) / this.k.mass[2];
        this.bang(hard, x0 - nx * .86, z0 - nz * .86, S.what); } }
  }
  bang(hard, x, z, what) { if (hard > this.hit) this.hit = hard; if (hard > 1.2 && this.t - (this.lastHit || -1) > .12) { this.lastHit = this.t; this.event('hit', hard, { x, z, what }); } else if (this.speed > 3) this.scrape = this.t; }
  // ---- a frame with these controls: { steer: -1 left .. 1 right, go, brake, hand: 0..1, aid: help in a slide }
  drive(dt, c) {
    if (c) Object.assign(this.c, c); if (!(dt > 0)) return; /* paused: nothing may be divided by no time at all */ dt = min(dt, .1); const n = max(1, round(dt * 120)), h = dt / n; this.hit = 0; for (let i = 0; i < n; i++) { this.t += h; this.step(h); if (i % 2 || i === n - 1) this.walls(); } const w = this.w;
      for (const q of w) { const r = q.i > 1 && this.c.hand > .3 && q.on ? 0 : (this.v + (this.gear ? 1 : -1) * q.spin) / this.k.r; q.roll = ((q.roll || 0) + r * dt) % (2 * PI); }
    this.slip = max(w[2].slip, w[3].slip, w[0].slip * .7, w[1].slip * .7); this.on = w.reduce((a, q) => a + (q.on ? 1 : 0), 0); this.rough = w.reduce((a, q) => a + (q.on ? q.u.rough : 0), 0) / 4; this.wetness = max(w[0].wet, w[1].wet, w[2].wet, w[3].wet);
    if (this.c.go > .5 && !this.held && this.speed < .9 && !this.away) { if ((this.stuck = (this.stuck || 0) + dt) > 2.2) { this.stuck = 0; this.event('stuck'); } } else this.stuck = 0; // nose against a rock
    // stuck on its side, in deep water, or fallen off the world: back to the road
    this.over = abs(this.roll) > 1.0 || abs(this.pitch) > .9 ? this.over + dt : 0; this.deep = this.wetness > .8 ? this.deep + dt : 0; if ((this.over > 2 || this.deep > 1.6 || this.y < -60 || !Number.isFinite(this.x + this.y + this.z + this.ry)) && !this.away) this.reset(true); this.rest();
  }
  // back on the road, facing on. The world gives the place; a fade hides the jump
  reset(self) { if (this.away) return; const go = () => { const h = this.o.home?.(this) || { x: this.x, z: this.z, ry: this.ry }; if (!Number.isFinite(h.x)) return; this.put(h.x, h.z, h.ry, h.y); this.event('reset', self); };
    if (this.o.fade) { this.away = true; this.o.fade(() => { go(); this.away = false; this.fresh = true; }); } else go(); }
  // ---- a player at the wheel
  enter() { const m = this.me; m.speed = 0; m.act = this.act; const cam = this.W.cam; if (cam) { cam.update = (dt, t, look, zoom, as) => this.chase(cam, dt, t, look, zoom, as); this.cy = undefined; } this.o.enter?.(this); }
  leave() { const cam = this.W.cam; if (cam) { delete cam.update; cam.c.up.set(0, 1, 0); } this.me.rx = this.me.rz = 0; this.c.go = this.c.brake = this.c.steer = 0; this.c.hand = 1; this.o.leave?.(this); }
  read(dt, I, cam) {
    const c = this.c, x = I.move.x, y = I.move.y; if (I.device !== 'keys' && I.assist && this.o.assist !== false) { // a thumb: push where you want to go. It drives by itself, eases off for corners and holds the slide
      const m = min(1, hypot(x, y)), back = y > .55 && abs(x) < .72, on = m > .15; let st = 0;
        if (on && !back) { const y0 = cam.yaw, wx = x * cos(y0) + y * sin(y0), wz = -x * sin(y0) + y * cos(y0), to = wrap(atan2(wx, wz) - this.ry); st = clamp(-to * 1.75, -1, 1) * min(1, m * 1.3); const help = this.o.help?.(this) || 0; st = clamp(st + help * (1 - .55 * abs(st)), -1, 1);
        } const safe = this.o.pace?.(this) ?? 99, ease2 = clamp((safe * 1.04 - this.v) / 3, 0, 1); c.steer += (st - c.steer) * ease(dt, 10); c.go = on && !back && !I.held('brake') ? min(1, m * 1.15) * max(this.v < 9 ? .7 : .12, ease2) : 0;
        c.brake = I.held('brake') || on && back ? 1 : on && this.v > safe * 1.05 ? min(1, (this.v / safe - 1) * 5) : 0; c.aid = .85; c.save = .62;
    } else { const keyed = I.device === 'keys'; c.steer += (x - c.steer) * ease(dt, keyed ? (abs(x) > .05 ? 5.2 : 9) : 20); if (keyed && abs(c.steer) < .01) c.steer = 0; const g = I.value('go'), b = I.value('brake');
      if (keyed) { c.go += (g - c.go) * ease(dt, g > c.go ? 9 : 14); c.brake += (b - c.brake) * ease(dt, b > c.brake ? 10 : 16); if (c.go < .02) c.go = 0; if (c.brake < .02) c.brake = 0; } else { c.go = g; c.brake = b; } c.aid = keyed ? .66 : .55; c.save = keyed ? .74 : .85; }
    c.hand = I.held('slide') ? 1 : 0;
  }
  update(dt, I, cam) {
    this.I = I; this.read(dt, I, cam); if (I.pressed('reset')) this.reset(); this.held = !!(this.W.trial?.hold || this.o.hold?.(this)); this.drive(dt); const v = this.speed; this.feel(dt, I); this.o.frame?.(this, dt); const m = this.me; m.x = this.x; m.y = this.y - .5; m.z = this.z; m.ry = this.ry; m.rx = this.pitch;
      m.rz = this.roll; m.steer = this.c.steer; m.speed = 0; m.air = 0;
    return { x: this.x, y: this.y, z: this.z, ry: this.ry, speed: v, fast: clamp((v - 8) / 24, 0, 1.15) };
  }
  // what the hands feel: the ground, wheels that slip or lock, a landing
  feel(dt, I) { if ((this.ft = (this.ft || 0) - dt) > 0) return; this.ft = .07; const v = this.speed, g = this.on ? this.rough * min(1, v / 16) : 0, s = this.on ? min(1, this.slip) : 0; const weak = min(.6, g * .34 + s * .22 + (this.lift > 0 ? .12 : 0)), strong = min(.5, max(0, g - .45) * .4 + s * .10);
    if (I.device === 'pad' && (weak > .05 || strong > .05)) I.rumble(strong, weak, 90); if (I.device === 'pad') { const lockd = this.c.brake > .5 && s > .3; I.trigger?.(lockd ? .55 : 0, this.w[2].spin + this.w[3].spin > 2.4 ? .45 : 0, 80); } }
  // ---- the camera: low and close, swings wide in a slide, draws back with speed, and looks where you are sliding to. Its distance button goes round: near, far, over the bonnet
  chase(cam, dt, t, look, zoom, as) {
    const c = cam.c, I = this.I, moved = abs(look.x) + abs(look.y) > .0006, v = this.speed, port = cam.half ? clamp((1.3 - c.aspect) / .6, 0, 1) : c.aspect < 1 ? 1 : 0; void as; void zoom; cam.t += dt; this.ph ??= cam.pitch;
      if (this.cy === undefined || this.fresh || abs(wrap(cam.yaw - this.cy - (this.off || 0))) > .02) { this.cy = this.fresh ? wrap(this.ry + PI) : cam.yaw; this.off = 0; this.up = 0; this.hy = this.y; this.fresh = false; cam.fx = 1; } this.off = wrap((this.off || 0) - look.x); this.up = clamp((this.up || 0) + look.y, -.35, .9);
      this.idle = moved ? 0 : (this.idle ?? 9) + dt; if (this.idle > .9) { const e = ease(dt, min(4, .8 + v * .12)); this.off -= this.off * e; this.up -= this.up * e; }
    const way = v > 3 && this.v > -1 ? wrap(atan2(this.vx, this.vz) - this.ry) : 0, back = this.v < -1.2 && this.c.brake > .3 ? 1 : 0, aim = wrap(this.ry + clamp(way, -.9, .9) * .60 - this.wy * .06 + PI); if (!back || v > 5) this.cy = wrap(this.cy + wrap(aim - this.cy) * ease(dt, 2.6 + min(3.2, v * .22)));
      cam.yaw = wrap(this.cy + this.off);
    const bonnet = cam.zoom < .8 || (this.o.view === 'bonnet'); const shake = I?.set?.shake === false ? 0 : (this.on ? this.rough * min(1, v / 20) * .020 : 0) + cam.shake * cam.shake * .10; cam.shake = max(0, cam.shake - dt * 2.4);
      const n1 = sin(cam.t * 47) * .6 + sin(cam.t * 31 + 1) * .4, n2 = sin(cam.t * 53 + 2) * .6 + sin(cam.t * 29) * .4;
    if (bonnet) { const M = this.body.matrixWorld.elements, b = this.o.bonnet || [0, .62, .62], X = M[0] * b[0] + M[4] * b[1] + M[8] * b[2] + M[12], Y = M[1] * b[0] + M[5] * b[1] + M[9] * b[2] + M[13], Z = M[2] * b[0] + M[6] * b[1] + M[10] * b[2] + M[14], a = this.ry + clamp(way, -.5, .5) * .35 + this.off, p = -this.pitch * .75 - .035 - this.up;
      c.position.set(X, Y + n2 * shake * .6, Z); c.up.set(sin(this.roll) * -cos(this.ry) * .6, 1, sin(this.roll) * sin(this.ry) * .6).normalize(); c.lookAt(X + sin(a) * 10, Y + p * 10, Z + cos(a) * 10); cam.close = 9; cam.pitch = .1; }
    else { const far = cam.zoom > 1.25 ? 1.45 : 1, D = (cam.dist + min(1.7, v * .048)) * far * (1 + .24 * port), slope = clamp(-this.pitch * .55, -.22, .22), pt = clamp((cam.rest || .16) + (far > 1 ? .07 : 0) + this.up - slope * .75, cam.low, cam.high); cam.pitch += (pt - cam.pitch) * ease(dt, moved ? 20 : 4);
      this.hy += (this.y - this.hy) * ease(dt, 13); if (abs(this.hy - this.y) > 1.5) this.hy = this.y + clamp(this.hy - this.y, -1.5, 1.5);
      const cp = cos(cam.pitch), sp = sin(cam.pitch), sY = sin(cam.yaw), cY = cos(cam.yaw), lead = clamp(way, -.8, .8) * .9, tx = this.x + cos(this.ry) * lead * .5, tz = this.z - sin(this.ry) * lead * .5, ty = this.hy + cam.up * (far > 1 ? 1.25 : 1); let ex = tx + sY * cp * D, ey = ty + sp * D, ez = tz + cY * cp * D;
      const S = this.W.space, k = S.clear(this.x, ty, this.z, ex, ey, ez, .3), w2 = max(.16, k); cam.fx += (w2 - cam.fx) * (w2 < cam.fx ? 1 : ease(dt, 3)); const f = cam.fx; ex = this.x + (ex - this.x) * f; ey = ty + (ey - ty) * f; ez = this.z + (ez - this.z) * f; const g = S.floor(ex, ez, ey + .3) + .34; if (ey < g) ey = g;
        ex += cY * n1 * shake; ez -= sY * n1 * shake; ey += n2 * shake; c.position.set(ex, ey, ez); c.up.set(0, 1, 0); const lx = tx - sY * cp * 4, ly = ty - sp * 3.2 + (.18 - .03 * port), lz = tz - cY * cp * 4; c.lookAt(lx, ly, lz); c.rotateZ(clamp(-this.wy * .012 * min(1, v / 14), -.03, .03));
        cam.close = hypot(ex - this.x, ey - this.y, ez - this.z); }
    cam.kick += ((t.fast || 0) - cam.kick) * ease(dt, 3); const fov = cam.fit((bonnet ? 66 : cam.fov + 13 * port) + cam.kick * cam.wide, cam.fov); c.fov = fov; c.updateProjectionMatrix(); this.off0 = this.off;
  }
}
// two cars that touch push each other fairly
export function nudge(a, b, on) {
  const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 25 || abs(a.y - b.y) > 1.6) return 0; let best = 0;
    for (const e of [1.02, -1.02]) for (const f of [1.02, -1.02]) { const ax = a.x + sin(a.ry) * e, az = a.z + cos(a.ry) * e, bx = b.x + sin(b.ry) * f, bz = b.z + cos(b.ry) * f, x = bx - ax, z = bz - az, d = hypot(x, z) || .01, over = 1.72 - d; if (over <= 0) continue; const nx = x / d, nz = z / d; a.x -= nx * over * .5;
    a.z -= nz * over * .5; b.x += nx * over * .5; b.z += nz * over * .5; const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (vn < 0) { const j = -vn * .62; a.vx -= nx * j; a.vz -= nz * j; b.vx += nx * j; b.vz += nz * j; a.wy = clamp(a.wy - (cos(a.ry) * e * nx - sin(a.ry) * e * nz) * j * .22, -1.4, 1.4); b.wy = clamp(b.wy + (cos(b.ry) * f * nx - sin(b.ry) * f * nz) * j * .22, -1.4, 1.4); best = max(best, -vn);
    if (on && -vn > 1) on(a, b, -vn, ax + nx * .86, az + nz * .86); } } return best;
}
