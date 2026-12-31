// Flying under a cloth wing, and walking where the ground can end. The two are one flow: run off an edge and the wing snaps open,
// come in low and slow and your feet reach down and run it out.
//   const feet = W.feet = new Edgewalk(me, W);  const wing = W.wing = new Glide(me, W, {
//     air: (x, y, z) => [push x, lift, push z, how deep in a river of wind 0..1],   solid: (x, y, z) => how far off the nearest hard thing is,
//     sea: y below which a gust throws you back up,   home: () => { x, y, z, ry } where to,   range: { x, z, r, told }, top: how high the air carries,
//     aloft: true while nobody wants to land: the grass only brushes you, unless you slow down for it })
// Things that happen go to W.on: 'open', 'fold', 'touch' { v, hard, x, z }, 'skim' k, 'stall', 'bump', 'gust', 'river'.
import * as THREE from 'three';
import { wrap } from './camera.js';
import { Walk } from './move.js';
const { sin, cos, max, min, abs, hypot, atan2, exp, PI } = Math, ease = (dt, k) => 1 - exp(-dt * k), sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), X = new THREE.Vector3(1, 0, 0);

export class Glide {
  scheme = 'glide'; holds = true; camera = { dist: 8.4, up: 1.7, side: 0, lazy: 1.9, rest: .15, wide: 17, free: true, low: -1.2, high: 1.25, fov: 56 };
  constructor(me, W, o = {}) { this.me = me; this.W = W; this.o = { solid: () => 99, air: () => [0, 0, 0, 0], sea: -1e9, top: 150, ...o }; this.x = this.y = this.z = this.ry = this.pitch = this.roll = 0; this.v = 0; this.open = 0; this.legs = 0; this.vx = this.vy = this.vz = 0; this.wx = this.wy = this.wz = 0; this.sx = this.sy = 0; this.mush = 0; this.clear = 99; this.river = 0; }
  // take off from wherever you are, as fast as you are going
  start(o = {}) { const m = this.me; this.x = o.x ?? m.x; this.y = o.y ?? m.y + .95; this.z = o.z ?? m.z; this.ry = o.ry ?? m.ry; const h = o.v ?? hypot(this.vx = o.vx ?? 0, this.vz = o.vz ?? 0); this.v = max(o.min ?? 13, min(30, h * .9 + max(0, -(o.vy ?? 0)) * .55)); this.pitch = o.pitch ?? -.14; this.vy = max(-9, o.vy ?? 0); this.vx = sin(this.ry) * this.v; this.vz = cos(this.ry) * this.v; this.sx = this.sy = this.roll = 0; this.open = o.open ?? 0; this.legs = 0; this.gust = null; this.t = 0; this.fresh = !!o.run; }
  enter() { const m = this.me; m.act = 'glide'; m.pivot = .95; m.busy = false; m.speed = 0; m.air = 0; m.turn = 0; m.snap = false; this.told = false; }
  leave() { const m = this.me; m.pivot = 0; m.rx = m.rz = 0; m.act = ''; this.open = 0; }
  update(dt, I, cam) {
    // fresh: the push that ran you off the edge is not a dive
    const o = this.o, W = this.W, S = W.space; this.t += dt; if (this.gust) return this.thrown(dt); if (W.trial?.hold) return this.hang(dt); this.hy = undefined; const help = I.assist, mv = I.move, k = I.keyed ? 3.0 : 7; let sx = mv.x, sy = help ? -mv.y : mv.y; if (abs(sx) < .06) sx = 0; if (abs(sy) < .10) sy = 0; if (this.fresh) { if (sy === 0 || this.t > (help ? 5 : 1.3)) this.fresh = false; else sy *= .12; } this.sx += (sx - this.sx) * ease(dt, sx ? k : k + 1.5); this.sy += (sy - this.sy) * ease(dt, k);
    const tuck = I.held('run'), flare = I.held('brake'), clear = this.clear = this.under(S), near = clear < 9, settle = near && !o.aloft && !tuck && this.sy > -.35 ? sm((7.5 - clear) / 6) : 0; // over ground, hands off, it settles by itself
    // ---- where the nose wants to be. By touch the stick says where to go, on a controller and keys it moves the nose
    let nose = this.sy > 0 ? this.sy * (help ? .46 : .66) : this.sy * (help ? .52 : .78); nose -= .055; if (tuck) nose = min(nose, -.80) + this.sy * .22; if (flare) nose = max(nose, -.16) * .5 - .03 + .17 * sm((13 - this.v) / 4);
    if (help && this.v < 15 && !tuck) nose = min(nose, (this.v - 11.5) * .09); const mush = tuck ? 0 : sm((10.8 - this.v) / 2.4) * (near && (flare || settle > .2) ? .12 : 1); this.mush += (mush - this.mush) * ease(dt, 5); nose = mix(nose, -.42, this.mush); if (near && !tuck && nose < 0) nose *= mix(.12, 1, sm((clear - 1) / 6)); if (this.y > o.top) nose = min(nose, -.05 - (this.y - o.top) * .02);
    this.pitch += (nose - this.pitch) * ease(dt, tuck ? 3.4 : 2.5); const bank = this.sx * (flare ? .72 : 1.02) * (near ? mix(.45, 1, sm(clear / 5)) : 1); this.roll += (bank - this.roll) * ease(dt, sx ? 3.6 : 2.9);
    // ---- speed for height, and height for speed
    const p = this.pitch, drag = .0019 * this.v * this.v + .034 * max(0, this.v - 28) ** 2 + settle * .0085 * this.v * this.v + (flare ? .019 * this.v * this.v : 0) + .7 * abs(sin(this.roll)) * (this.v > 12 ? 1 : 0); this.v += (-9.8 * sin(p) - drag) * dt; if (help) this.v = max(this.v, near && (flare || settle > .3) ? 7.5 : 11.6); this.v = max(7, min(37, this.v));
    this.ry = wrap(this.ry - sin(this.roll) * (8.4 / this.v + .36) * dt); const w = o.air(this.x, this.y, this.z), lag = ease(dt, 1.8); this.wx += (w[0] - this.wx) * lag; this.wy += (w[1] - this.wy) * lag; this.wz += (w[2] - this.wz) * lag; if (w[3] > .3) { this.v += (23 - this.v) * dt * .7 * w[3]; if (this.river < .3) W.on('river', this); } this.river += (w[3] - this.river) * ease(dt, 3);
    const sink = .36 + this.mush * 3.6 + abs(this.roll) * .55 + (flare ? 2.2 * sm((19 - this.v) / 7) + .3 : 0) + settle * 1.25, c = cos(p) * this.v, g = ease(dt, 5.2); this.vx += (sin(this.ry) * c - this.vx) * g; this.vz += (cos(this.ry) * c - this.vz) * g; this.vy += (sin(p) * this.v - sink - this.vy) * ease(dt, 6.5);
    // ---- the edge of the sky: the wind leans on you until you come round
    const R = o.range; if (R) { const dx = R.x - this.x, dz = R.z - this.z, d = hypot(dx, dz) || 1, f = sm((d - R.r) / 90); if (f > 0) { const a = wrap(atan2(dx, dz) - this.ry); this.ry = wrap(this.ry + max(-1, min(1, a * 1.2)) * f * 1.5 * dt); this.wx += dx / d * f * 7 * dt; this.wz += dz / d * f * 7 * dt; if (!this.told && f > .06) { this.told = true; R.told?.(this); } } else if (d < R.r - 30) this.told = false; }
    this.x += (this.vx + this.wx) * dt; this.y += (this.vy + this.wy) * dt; this.z += (this.vz + this.wz) * dt;
    // ---- rock and roofs: slide off, lose a little, never stick
    const D = o.solid; for (let i = 0; i < 3; i++) { const d = D(this.x, this.y, this.z), r = .92; if (!i) this.near = d; /* how far off the nearest hard thing is */ if (d >= r) break; const e = .3; let nx = D(this.x + e, this.y, this.z) - D(this.x - e, this.y, this.z), ny = D(this.x, this.y + e, this.z) - D(this.x, this.y - e, this.z), nz = D(this.x, this.y, this.z + e) - D(this.x, this.y, this.z - e); const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const q = min(1.4, r - d); this.x += nx * q; this.y += ny * q; this.z += nz * q; const vn = this.vx * nx + this.vy * ny + this.vz * nz; if (vn < 0) { this.vx -= vn * nx * 1.25; this.vy -= vn * ny * 1.25; this.vz -= vn * nz * 1.25; if (ny < .75) { const hard = -vn; if (hard > 3 && !(this.hurt > 0)) { this.hurt = .4; W.on('bump', hard); cam.shake = min(.9, hard * .06); I.rumble(.7, .4, 140); } this.v = max(9, this.v - hard * .45 * min(1, dt * 30)); if (hypot(this.vx, this.vz) > 1) this.ry = wrap(this.ry + wrap(atan2(this.vx, this.vz) - this.ry) * min(1, .10 + hard * .04)); this.pitch = mix(this.pitch, ny > 0 ? .1 : -.15, .1); } } } this.hurt = max(0, (this.hurt || 0) - dt);
    // ---- the ground: legs down when it is close, then run it out; or skim if you come in fast
    const over = this.clear = this.under(S), f = this.y - .95 - over, slow = this.v < 21; const reach = (over < 6 && slow && !tuck && this.vy < 2.5) || flare ? 1 : 0; this.legs += (reach - this.legs) * ease(dt, 5); if (over < 2.4 && this.v > 15 && (this.sk = (this.sk || 0) - dt) < 0) { this.sk = .09; W.on('skim', (2.4 - over) / 2.4); I.rumble(.12, .35 * (1 - over / 2.4), 70); }
    if (over <= .10 && this.t > .5) { const hard = max(0, -this.vy); if (o.aloft ? flare : this.v < 19 || flare || help || W.trial?.hold) { this.y = f + .95; const L = { v: this.v, hard, x: this.x, z: this.z, y: f }; this.land(L); W.on('touch', L); return { x: this.x, y: f, z: this.z, ry: this.ry, speed: this.v, fast: 0, slope: 0 }; } this.y = f + 1.05; this.vy = max(this.vy, 1.2); this.v -= 15 * dt + .5; this.pitch = max(this.pitch, .02); W.on('skim', 1); I.rumble(.45, .3, 90); }
    if (this.mush > .5 && !this.shook) { this.shook = true; if (!flare) W.on('stall', this); I.rumble(.35, .5, 260); } else if (this.mush < .15) this.shook = false; if (I.device === 'pad' && this.t - (this.tr || 0) > .1) { this.tr = this.t; if (tuck || this.v > 27) I.trigger(0, min(.35, (this.v - 20) * .02), 110); }
    if (I.pressed('jump') && this.t > .35) { this.fold(); return this.view(); } if (this.y < o.sea) this.lift();
    this.open += (1 - this.open) * ease(dt, 7); this.seat(dt); return this.view();
  }
  // how far below you the ground is; under an island there is none
  under(S) { const d = this.y - .95 - S.floor(this.x, this.z, this.y + .4, .2); return d < -1.6 ? 99 : d; }
  view() { return { x: this.x, y: this.y - .95, z: this.z, ry: this.ry, speed: this.v, fast: min(1.25, max(0, (this.v - 15.5) / 15)), slope: -this.pitch * .62 }; }
  // the body hangs level under the wing: head first, feet trailing, and swings upright to land
  seat() { const m = this.me, l = this.legs * this.legs * (3 - 2 * this.legs), op = 1 - this.open; E.set(-this.pitch * mix(1, .3, l), this.ry, this.roll * mix(1, .45, l)); Q.setFromEuler(E); Q2.setFromAxisAngle(X, mix(1.40, .30, max(l, op * .6))); Q.multiply(Q2); E.setFromQuaternion(Q); m.rx = E.x; m.ry = E.y; m.rz = E.z; m.x = this.x; m.y = this.y - .95; m.z = this.z; m.act = 'glide'; m.k = l; m.steer = this.sx; m.tuck = max(0, min(1, (this.v - 21) / 9)); m.pivot = .95; m.speed = 0; m.phase += .016 * (2 + this.v * .1); }
  land(L) { const W = this.W, F = W.feet, m = this.me, ry = this.ry; W.board(F, true); m.ry = ry; m.x = L.x; m.y = L.y; m.z = L.z; const v = min(8.5, L.v * .62); F.vx = sin(ry) * v; F.vz = cos(ry) * v; F.ground = true; F.run = 1; F.folded = false; m.speed = v; }
  fold() { const W = this.W, F = W.feet, m = this.me, ry = this.ry, vx = this.vx, vy = this.vy, vz = this.vz; W.board(F, true); m.ry = ry; m.x = this.x; m.y = this.y - .95; m.z = this.z; F.vx = vx * .62; F.vz = vz * .62; F.vy = max(-14, min(4, vy)) + 1.2; F.ground = false; F.coyote = 0; F.folded = true; F.air = 0; m.air = 1; W.on('fold', this); }
  // waiting for a count: hang on the wind, nose level, ready to go
  hang(dt) { this.hy ??= this.y; this.held = (this.held || 0) + dt; this.y = this.hy + sin(this.held * 1.7) * .12; this.v = 14; this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = this.sx = this.sy = 0; this.roll *= 1 - ease(dt, 4); this.pitch += (-.03 - this.pitch) * ease(dt, 4); this.open += (1 - this.open) * ease(dt, 6); this.legs *= 1 - ease(dt, 4); this.fresh = true; this.t = .4; this.clear = 99; this.seat(dt); return { ...this.view(), speed: 3, fast: 0 }; }
  // ---- the great soft gust: a curve from the cloud up to a place beside the last island, arriving in level flight
  lift() { const h = this.o.home(), a = [this.x, this.y, this.z], b = [h.x, h.y, h.z], d = hypot(b[0] - a[0], b[2] - a[2]), up = max(a[1], b[1]) + 34; this.gust = { t: 0, len: 2.3 + min(2.6, d / 95), a, b, c: [a[0] + (b[0] - a[0]) * .12, up - 18, a[2] + (b[2] - a[2]) * .12], e: [b[0] - sin(h.ry) * 34, up, b[2] - cos(h.ry) * 34], ry: h.ry, r0: this.ry }; this.W.on('gust', this); }
  thrown(dt) {
    const g = this.gust, m = this.me; g.t += dt; const u = min(1, g.t / g.len), t = u * .55 + sm(u) * .45, s = 1 - t, at = i => s * s * s * g.a[i] + 3 * s * s * t * g.c[i] + 3 * s * t * t * g.e[i] + t * t * t * g.b[i], x = at(0), y = at(1), z = at(2), q = 1 / max(dt, .001); this.vx += ((x - this.x) * q - this.vx) * .3; this.vy += ((y - this.y) * q - this.vy) * .3; this.vz += ((z - this.z) * q - this.vz) * .3; this.x = x; this.y = y; this.z = z; const h = hypot(this.vx, this.vz); this.ry = wrap(g.r0 + wrap(g.ry - g.r0) * sm(u * 1.15) + (1 - u) * 2.2 * sin(u * PI)); this.roll = .5 * sin(u * 9) * (1 - u); this.pitch = min(.9, atan2(this.vy, max(6, h))) * (1 - sm((u - .6) / .4)) - .04 * u; this.v = 16; this.open += ((u < .25 ? .25 : 1) - this.open) * ease(dt, 6); this.legs *= 1 - min(1, dt * 4); this.wx = this.wy = this.wz = 0; this.seat(); this.clear = 99;
    if (u >= 1) { this.ry = g.ry; this.v = 15; this.pitch = -.03; this.vx = sin(this.ry) * 15; this.vz = cos(this.ry) * 15; this.vy = -.4; this.sx = this.sy = 0; this.gust = null; this.t = .3; this.W.on('thrown', this); } void m; return { x, y: y - .95, z, ry: this.ry, speed: 12, fast: .5 * sin(u * PI), slope: -.10 };
  }
}
// on foot where the ground can end. Off an edge the wing opens by itself after a moment; press jump in the air to open it sooner
export class Edgewalk extends Walk {
  constructor(me, W, o) { super(me, W, o); this.air = 0; this.run = 0; this.slip = () => this.run > 0 ? .10 + .5 * (1 - this.run) : 1; }
  enter() { super.enter(); this.air = 0; this.folded = false; this.run = 0; }
  update(dt, I, cam) {
    const m = this.me, S = this.W.space, y = m.y, was = this.ground; if (this.run > 0) this.run = max(0, this.run - dt * (hypot(I.move.x, I.move.y) > .3 ? 1.6 : 1.15));
    if (!was) { const nx = m.x + this.vx * dt * 1.6, nz = m.z + this.vz * dt * 1.6; if (S.floor(nx, nz, y + 60, .1) > y + 1.1 && S.floor(m.x, m.z, y, .1) < y - .3 && S.height(nx, nz) > y + 1.1) { this.vx *= -.2; this.vz *= -.2; } } // beside a cliff, not inside it
    const press = I.pressed('jump'), F = super.update(dt, I, cam); this.air = this.ground ? 0 : this.air + dt; if (this.ground) { this.folded = false; return F; }
    const gap = m.y - S.floor(m.x, m.z, m.y, .1), fly = this.W.wing; if (!fly || m.busy) return F; if (press && !was && this.air > .10 && gap > 1.7 || !this.folded && gap > 7 && this.air > .34 || m.y < fly.o.sea + 6) this.W.fly({ run: 1, vx: this.vx, vy: this.vy, vz: this.vz, v: hypot(this.vx, this.vz) }); return F;
  }
}
