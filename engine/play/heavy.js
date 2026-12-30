// A boat in a heavy sea, and a tow behind her. In quiet water she is the same boat as in move.js, to the last number; as sea.rough rises she begins to climb, hang
// at the top of a wave, drop, slam and slide, and then the angle you take a wave at and the throttle you give her matter.
//
//   new Heavy(me, W, { ...what Boat takes, mass: 1 })     W.on('slam', k) when the bow comes down hard, W.on('green', k) when water comes over it, W.on('race', k) when the screw is out of the water
//   const T = new Tow(W, { boat, other: { x, z, ry, len, beam }, length: 12, from: [0, .8, -3], to: [0, .8, 1.9] }); T.throw(...); T.made = true; T.update(dt)
//   new Rope(W, { n: 14, r: .03, look }) is the rope itself: rope.a, rope.b (points), rope.slack (metres), rope.update(dt)
import * as THREE from 'three';
import { Boat } from './move.js';
import { wrap } from './camera.js';
import { drift } from '../gfx/gale.js';
import { Geo } from '../gfx/geo.js';
const { sin, cos, max, min, abs, hypot, atan2, exp, sign, floor, random } = Math, ease = (dt, k) => 1 - exp(-dt * k), clamp = (v, a, b) => max(a, min(b, v));

export class Heavy extends Boat {
  constructor(me, W, o) { super(me, W, o); this.air = 0; this.yawv = 0; this.eye = 0; this.pull = null; }
  // how much of the storm there is where she lies
  here() { const s = this.W.sea; return s.gale && s.rough > .001 ? s.rough * s.gale.lee(this.x, this.z) : 0; }
  leave() { super.leave(); this.pull = null; }
  update(dt, I, cam) {
    const G = this.W.sea.rough > .02 ? this.here() : 0; this.wild = G; if (!(this.W.sea.rough > .02)) { this.eye = 0; if (this.low) { cam.rest = this.camera.rest; this.low = false; } return super.update(dt, I, cam); }
    this.low = true; cam.rest = this.camera.rest - .15 * min(1, G * 1.3);
      /* down low, so that the waves stand up in front of you */ const o = this.o, S = this.W.space, sea = this.W.sea, L = (o.len || 6) * .40, B = (o.beam || 2.2) * .42, top = o.top || 7, run = I.held('run'), g = this.go(I),
      astern = I.held('brake'), want = astern ? -.5 : run ? 1.4 : g; let s = sin(this.ry), c = cos(this.ry);
    // the water under her: at the bow, the stern and either side
    const h = (a, b) => sea.at(this.x + s * a + c * b, this.z + c * a - s * b)[0], f = h(L, 0), r = h(-L, 0), p = h(0, B), q = h(0, -B), m = h(0, 0), y = f * .27 + r * .27 + p * .13 + q * .13 + m * .20, along = (f - r) / (2 * L),
      across = (p - q) / (2 * B), under = this.y - y, out = under > .34, dip = h(L * 1.15, 0) - (this.y - sin(this.pitch) * L * 1.15 + .62);
    // the engine takes its time, and does nothing while the screw is in the air. Uphill she labours, downhill she runs
    this.thr += (want - this.thr) * ease(dt, 1.5); const wet = out ? .12 : 1, race = out && this.thr > .3; if (race && !this.racing) this.W.on?.('race', this.thr); this.racing = race; const w = drift(sea, this.x, this.z), wf = w[0] * s + w[1] * c, ws = w[0] * c - w[1] * s;
    this.v += (this.thr * top - this.v) * ease(dt, .55 * wet) - along * 4.8 * dt * min(1, G * 1.4) * (this.v > 0 && along > 0 ? .55 + .45 * min(1, this.v / 4) : 1); { const w1 = sea.gale.wind, u = w1[0] * s + w1[1] * c;
      this.v += u * (u < 0 ? 1.05 : .55) * min(1, G) * dt; } this.v += this.push || 0; this.push = 0; this.v = clamp(this.v, -3.4, top * 1.65);
    // steering. A sea on her quarter tries to swing her round: hold her against it. Slow, she hardly answers
    const st = this.steer(I, cam); this.st += (st - this.st) * ease(dt, 2.6);
      const bow = sea.at(this.x + s * L, this.z + c * L), lx = bow[1] * c - bow[2] * s, kick = clamp(-lx * 1.5, -.55, .55) * min(1, G) * (I.assist ? .45 : .8),
      rud = -this.st * (.62 + .10 * abs(this.v)) * min(1, abs(this.v) / 2.4 + abs(this.thr) * .62) * (this.v < -.2 ? -1 : 1) * (out ? .3 : 1); this.yawv += (rud + kick + (this.turnBy || 0) - this.yawv) * ease(dt, 4.2); this.turnBy = 0;
      const tr = this.yawv; this.ry = wrap(this.ry + tr * dt); this.slide += (-tr * this.v * .35 - this.slide) * ease(dt, 1.3) - across * 4.2 * min(1, G * 1.4) * dt;
    const rg = o.range; if (rg) { const dx = rg.x - this.x, dz = rg.z - this.z, d = hypot(dx, dz) || 1, k = min(1, max(0, (d - rg.r) / 16)); if (k > 0) { const e = wrap(atan2(dx, dz) - this.ry), away = max(0, -cos(e));
      this.v *= 1 - min(1, dt * 2.4 * k * away); this.ry = wrap(this.ry + clamp(e * 1.4, -1, 1) * k * 1.6 * dt); this.x += dx / d * k * 3.6 * dt; this.z += dz / d * k * 3.6 * dt; if (!this.told && k > .12) { this.told = true;
      rg.told?.(this); } } else if (this.told && d < rg.r - 5) this.told = false; }
    s = sin(this.ry); c = cos(this.ry); this.x += (s * (this.v + wf) + c * (this.slide + ws)) * dt; this.z += (c * (this.v + wf) - s * (this.slide + ws)) * dt;
    if (S.push(this, o.r || 1.5, -1, 3, 0) > 0) { const into = -(s * S.nx + c * S.nz) * sign(this.v); if (into > .2 && abs(this.v) > 1.2) { this.W.on?.('bump', abs(this.v)); cam.shake = min(1, abs(this.v) * .12);
      I.rumble(.8, .4, 160); } this.v *= into > .2 ? -.25 : 1 - min(1, dt * 2); const e = S.nx * c - S.nz * s; this.ry = wrap(this.ry + e * dt * 2.2 * (this.thr < 0 ? -1 : 1));
      /* head on against something small she slides off to one side, and does not hang there */ if (into > .2 && S.what?.r < 2) { const side = abs(e) > .08 ? sign(e) : this.st < -.1 ? 1 : -1; this.slide += side * 1.5;
      this.yawv += side * 1.1; } }
    const dep = o.depth?.(this.x, this.z) ?? 9; if (dep < 1.1) { const gx = o.depth(this.x + 1, this.z) - o.depth(this.x - 1, this.z), gz = o.depth(this.x, this.z + 1) - o.depth(this.x, this.z - 1), l = hypot(gx, gz) || 1;
      this.x += gx / l * (1.1 - dep) * 3.4 * dt; this.z += gz / l * (1.1 - dep) * 3.4 * dt; this.v *= 1 - min(1, dt * 2.5); }
    // she is heavy: she comes up late, and if the wave falls away from under her she hangs, and drops
    this.t += dt; const was = this.vy; if (out) { this.vy -= 9.8 * dt; this.air += dt; } else { this.vy += ((y - this.y) * 24 - this.vy * 4.4) * dt;
      if (this.air > .16 && was < -.9) { const k = min(1.3, -was / 4.2 + this.air * .3); this.slam(k, I, cam); } this.air = 0; } this.y += this.vy * dt; if (this.y < y - .55) { this.y = y - .55; this.vy = max(this.vy, 0); }
    const lift = max(0, this.v) / 7 * .05, wp = -Math.atan(along) - lift - this.thr * .02, wr = -Math.atan(across) + tr * this.v * .035, stiff = out ? .22 : 1;
      this.vp += ((wp - this.pitch) * 15 * stiff - this.vp * (out ? .5 : 4.2) + (out ? .5 : 0)) * dt; this.pitch = clamp(this.pitch + this.vp * dt, -.62, .62); this.vr += ((wr - this.roll) * 11 * stiff - this.vr * 3.0) * dt;
      this.roll = clamp(this.roll + this.vr * dt, -.50, .50);
    // the bow goes into the next one: it stops her, and comes aboard
    this.gulp = max(0, (this.gulp || 0) - dt); if (dip > .10 && this.v > 1.6 && !this.gulp && G > .3) { this.gulp = .9; const k = min(1, .35 + dip * .9 + this.v * .05); this.v *= 1 - .26 * k; this.slam(k * .8, I, cam, true); }
    // what the hands feel: the engine through the triggers, and the sea through the wheel
    if ((this.hum = (this.hum || 0) - dt) < 0) { this.hum = .10; const w2 = min(1, abs(this.vp) * .35 + abs(this.vr) * .25) * min(1, G); I.rumble(.05 * w2 + (race ? .10 : 0), .10 * abs(this.thr) + .22 * w2, 110);
      I.trigger?.(astern ? .22 : 0, abs(this.thr) * (.10 + .25 * max(0, along * 3)) + (race ? .4 : 0), 110); }
    if (abs(this.v) > .8 && (this.wk = (this.wk || 0) - dt * abs(this.v)) < 0) { this.wk = 2.4; sea.wake(this.x - s * L * 1.1, this.z - c * L * 1.1, s, c, min(1, abs(this.v) / 6)); }
    if (sea.spray && this.v > 1.8 && !out) { this.sp = (this.sp || 0) + dt * (this.v - 1.4) * (2.4 + max(0, this.vp) * 20); const n = min(6, floor(this.sp)); this.sp -= n;
      for (let i = 0; i < n; i++) { const e = i % 2 ? 1 : -1, j = random(), a = L * .95, w1 = B * .6, k = min(1.4, this.v / 7 + max(0, this.vp) * .6);
      sea.spray(this.x + s * (a - j) + c * e * w1, this.y + .3, this.z + c * (a - j) - s * e * w1, s * this.v * .4 + c * e * (1 + j * 1.6) * k, (1.1 + j * 2) * k, c * this.v * .4 - s * e * (1 + j * 1.6) * k); } }
    this.rest(); o.pose?.(this); this.seat();
    // the camera rides higher than the waves between it and her, and does not go up and down with every one of them
    const e = cam.c?.position, over = e ? sea.at(e.x, e.z)[0] : 0, mid = this.W.sea.at((e?.x ?? this.x) * .5 + this.x * .5, (e?.z ?? this.z) * .5 + this.z * .5)[0], to = max(this.y * .62, over - .95, mid - 1.0);
      this.eye += (to - this.eye) * ease(dt, to > this.eye ? 5 : 2.2); return { x: this.x, y: this.eye, z: this.z, ry: this.ry, speed: abs(this.v), fast: max(0, (this.v - 6) / 4) };
  }
  // the bow comes down
  slam(k, I, cam, green) {
    const sea = this.W.sea, s = sin(this.ry), c = cos(this.ry), L = (this.o.len || 6) * .42, B = (this.o.beam || 2.2) * .45; cam.shake = max(cam.shake || 0, min(.85, k * .62));
      I.rumble(min(1, .35 + k * .6), min(1, .25 + k * .4), 110 + 130 * k); this.W.on?.(green ? 'green' : 'slam', k); const Q = this.W.squall;
      for (const e of [-1, 1]) { Q?.burst(this.x + s * L * .8 + c * e * B, this.y + .35, this.z + c * L * .8 - s * e * B, s * this.v * .35 + c * e * (2 + 2.4 * k), 2.4 + 3.4 * k, c * this.v * .35 - s * e * (2 + 2.4 * k),
      2 + floor(k * 5), .35 + .45 * k, 1.1 + .4 * k); for (let i = 0; i < 9 * k; i++) { const j = random();
      sea.spray?.(this.x + s * (L - j) + c * e * B, this.y + .4, this.z + c * (L - j) - s * e * B, s * this.v * .4 + c * e * (1.5 + j * 3) * (.6 + k), (2 + j * 3.4) * (.5 + k * .7), c * this.v * .4 - s * e * (1.5 + j * 3) * (.6 + k));
      } }
    if (green) Q?.burst(this.x + s * L * .9, this.y + .8, this.z + c * L * .9, -s * 2.4, 2.6 * k + 1, -c * 2.4, 5, .6, 1.2); Q?.splash?.(Math.round(3 + 7 * k), 1 + .5 * k);
  }
}

// ---- a rope: a row of points with a length between them, that hangs, floats and pulls straight. a and b are its ends; b: null lets go of that end
export class Rope {
  constructor(W, o = {}) { this.W = W; this.n = o.n || 14; this.r = o.r || .028; this.len = o.len || 10; this.a = { x: 0, y: 0, z: 0 }; this.b = { x: 0, y: 0, z: 0 };
    this.p = Array.from({ length: this.n + 1 }, () => ({ x: 0, y: -60, z: 0, ox: 0, oy: -60, oz: 0 })); const g = new Geo(2); g.set(o.look || { l: 'fabric', c: [.92, .80, .54], u: 6 });
    g.tube(Array.from({ length: this.n + 1 }, (_, i) => [0, 0, i]), 1, 5, { keep: 1 }); const q = g.geometry(), P = q.attributes.position;
    this.at = Array.from({ length: P.count }, (_, i) => [Math.round(P.getZ(i)), atan2(P.getY(i), P.getX(i)), hypot(P.getX(i), P.getY(i))]); this.g = q; P.setUsage(THREE.DynamicDrawUsage);
    q.attributes.normal?.setUsage(THREE.DynamicDrawUsage); this.m = W.add(q, { actor: true }); this.m.frustumCulled = false; this.m.visible = false; }
  // laid straight from one end to the other
  lay() { const { a, b, p, n } = this; p.forEach((q, i) => { const t = i / n; q.x = q.ox = a.x + (b.x - a.x) * t; q.y = q.oy = a.y + (b.y - a.y) * t; q.z = q.oz = a.z + (b.z - a.z) * t; }); }
  update(dt, free) {
    const { a, b, p, n } = this, sea = this.W.sea, seg = this.len / n, h = min(.02, dt / 2 || 0); if (dt > 0) for (let k = 0; k < 2; k++) { for (let i = 0; i <= n; i++) { const q = p[i]; if (i === 0 || i === n && !free) continue;
      const lvl = sea ? sea.at(q.x, q.z)[0] : -99, low = q.y < lvl + .02, d = low ? .90 : .992, x = q.x, y = q.y, z = q.z; q.x += (q.x - q.ox) * d; q.y += (q.y - q.oy) * d - 9.8 * h * h; q.z += (q.z - q.oz) * d;
      if (low) q.y += (lvl + .03 - q.y) * .5; q.ox = x; q.oy = y; q.oz = z; } for (let it = 0; it < 7; it++) { Object.assign(p[0], a); if (!free) Object.assign(p[n], b);
      for (let i = 0; i < n; i++) { const u = p[i], v = p[i + 1], dx = v.x - u.x, dy = v.y - u.y, dz = v.z - u.z, d = hypot(dx, dy, dz) || 1e-4; if (d <= seg) continue;
      const e = (d - seg) / d, wu = i === 0 ? 0 : i === n - 1 && !free ? 1 : .5, wv = i === 0 ? 1 : i === n - 1 && !free ? 0 : .5; u.x += dx * e * wu; u.y += dy * e * wu; u.z += dz * e * wu; v.x -= dx * e * wv; v.y -= dy * e * wv;
      v.z -= dz * e * wv; } } Object.assign(p[0], a); if (!free) Object.assign(p[n], b); }
    const P = this.g.attributes.position, N = this.g.attributes.normal; let last = -1, ux = 1, uy = 0, uz = 0, vx = 0, vy = 1, vz = 0; for (let j = 0; j < this.at.length; j++) { const [i, an, r] = this.at[j], q = p[i];
      if (i !== last) { last = i; const u = p[max(0, i - 1)], v = p[min(n, i + 1)]; let tx = v.x - u.x, ty = v.y - u.y, tz = v.z - u.z; const l = hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const hh = hypot(tx, tz) || 1e-3;
      ux = tz / hh; uy = 0; uz = -tx / hh; vx = ty * uz - tz * uy; vy = tz * ux - tx * uz; vz = tx * uy - ty * ux;
      } const ca = cos(an), sa = sin(an), nx = ux * ca + vx * sa, ny = uy * ca + vy * sa, nz = uz * ca + vz * sa, R = r * this.r; P.setXYZ(j, q.x + nx * R, q.y + ny * R, q.z + nz * R); if (N) N.setXYZ(j, nx, ny, nz);
      } P.needsUpdate = true; if (N) N.needsUpdate = true;
  }
}

// ---- something on the end of a line. The line goes tight and slack with the waves; tight, it pulls her bow round and drags at your stern
export class Tow {
  constructor(W, o) { this.W = W; this.o = o; this.boat = o.boat; this.b = { vx: 0, vz: 0, w: 0, y: 0, pitch: 0, roll: 0, vy: 0, vp: 0, vr: 0, len: 4.6, beam: 1.7, ...o.other }; this.rope = o.rope; this.made = false; this.T = 0; this.t = 0; this.hard = 0; }
  // a point of a boat in the world. q: [side, up, forward]
  point(b, q, to) { const s = sin(b.ry), c = cos(b.ry), y = q[1] - sin(b.pitch || 0) * q[2] + sin(b.roll || 0) * q[0]; to.x = b.x + c * q[0] + s * q[2]; to.y = b.y + y; to.z = b.z - s * q[0] + c * q[2]; return to; }
  update(dt) {
    const { b, o, boat, W } = this, sea = W.sea, R = this.rope; if (dt <= 0) return; this.t += dt;
      const s = sin(b.ry), c = cos(b.ry), L = b.len * .4, B = b.beam * .42, h = (u, v) => sea.at(b.x + s * u + c * v, b.z + c * u - s * v)[0], f = h(L, 0), r = h(-L, 0), p = h(0, B), q = h(0, -B), y = (f + r + p + q) / 4,
      along = (f - r) / (2 * L), across = (p - q) / (2 * B), k = (sea.rough || 0) * (sea.gale?.lee(b.x, b.z) ?? 0); let fx = 0, fz = 0, tq = 0; this.T += (0 - this.T) * ease(dt, 9);
    if (this.made) {
      const A = this.point(boat, o.from, R.a), E = this.point(b, o.to, R.b), dx = A.x - E.x, dy = A.y - E.y, dz = A.z - E.z, d = hypot(dx, dy, dz) || 1, over = d - R.len, bs = sin(boat.ry), bc = cos(boat.ry),
        rv = ((bs * boat.v + bc * boat.slide - b.vx) * dx + (bc * boat.v - bs * boat.slide - b.vz) * dz) / d; if (over > 0) { const T = clamp(over * 9 + max(0, rv) * 2.4, 0, 13); if (T > this.T + 3.2 && !this.hard) { this.hard = .7;
        W.on?.('jerk', min(1, T / 11)); } this.T += (T - this.T) * ease(dt, 16); const n = this.T / d; fx = dx * n; fz = dz * n; const pull = -(fx * bs + fz * bc) * .74, side = -(fx * bc - fz * bs) * .46; boat.v += pull * dt;
        boat.slide += side * dt * .8; boat.turnBy = (boat.turnBy || 0) + clamp(-side * .050, -.35, .35); tq = (fx * c - fz * s) * .62; if (over > 1.6) { const e = (over - 1.6) / d; b.x += dx * e; b.z += dz * e;
        } } this.hard = max(0, this.hard - dt);
    }
    // she swings: with a broken rudder she never lies straight behind
    const wander = this.made ? sin(this.t * .55) * .55 + sin(this.t * .23 + 1) * .4 : 0; let vf = b.vx * s + b.vz * c, vs = b.vx * c - b.vz * s; vf += (fx * s + fz * c) * dt - along * 5.2 * k * dt;
      vs += (fx * c - fz * s) * dt - across * 3.6 * k * dt; vf *= exp(-dt * .60); vs *= exp(-dt * 1.5); b.w += (tq * 1.1 + wander * (.10 + abs(vf) * .10) - b.w * 1.9) * dt;
      if (o.anchor && !this.made) { const ax = o.anchor[0] - b.x, az = o.anchor[1] - b.z; b.vx = b.vz = 0; vf = clamp((ax * s + az * c) * .8, -2.6, 2.6); vs = clamp((ax * c - az * s) * .8, -1.6, 1.6);
      b.w += (wrap((o.face ?? 0) + sin(this.t * .37) * .5 - b.ry) * .8 - b.w) * dt; } b.ry = wrap(b.ry + b.w * dt); b.vx = s * vf + c * vs; b.vz = c * vf - s * vs; b.x += b.vx * dt; b.z += b.vz * dt; b.v = vf;
    // not into her helper, not into stone
    const ex = b.x - boat.x, ez = b.z - boat.z, ed = hypot(ex, ez) || 1, near = (o.gap || 3.6) - ed; if (near > 0) { b.x += ex / ed * near * .7; b.z += ez / ed * near * .7;
      } if (o.solid !== false && W.space.push(b, .9, -1, 3, 0) > 0) { b.vx *= .5; b.vz *= .5; } const dep = o.depth?.(b.x, b.z) ?? 9;
      if (dep < .8) { const gx = o.depth(b.x + 1, b.z) - o.depth(b.x - 1, b.z), gz = o.depth(b.x, b.z + 1) - o.depth(b.x, b.z - 1), l = hypot(gx, gz) || 1; b.x += gx / l * (.8 - dep) * 3 * dt; b.z += gz / l * (.8 - dep) * 3 * dt; }
    b.vy += ((y - b.y) * 26 - b.vy * 5) * dt; b.y += b.vy * dt; b.vp += ((-Math.atan(along) - b.pitch) * 18 - b.vp * 4) * dt; b.pitch += b.vp * dt; b.vr += ((-Math.atan(across) - b.roll) * 13 - b.vr * 2.6) * dt; b.roll += b.vr * dt;
  }
}
