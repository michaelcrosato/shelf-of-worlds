// A raft on a river (gfx/river.js): heavy, soft in the middle, and carried along whatever you do. The water under its four sides moves it, turns it, lifts it and bends it. You steer with a
// long sweep, push on or hold back, and shift your weight. Nothing here can go wrong for good: it slides off whatever it hits, and whoever falls in comes up, drifts along and is fished out.
//
//   const F = new Raft(me, W, { river, x, z, ry, len: 5.4, beam: 3.4, seat: [.30, -1.55] });   W.board(F)
//   F.deck(lx, lz, ly, out)      where a place on it is in the world, bent as it is now: lx metres to the left, lz ahead, ly up
//   F.fix = { s, q } or null     held where it is (a pole in the ground, a mooring). F.helm: what a second pair of hands adds, -1..1
//   events: W.on('bonk', { k, x, z }), ('grind', { k, x, z }), ('dip', { k, x, z }) when water comes over the bow, ('overboard'), ('aboard')
//   F.throw()                    you go in. new Dip(F) is what moves you until you are back
import { wrap } from './camera.js';
const { sin, cos, max, min, abs, hypot, atan2, exp, sign, PI } = Math, ease = (dt, k) => 1 - exp(-dt * k), clamp = (v, a, b) => max(a, min(b, v));

export class Raft {
  scheme = 'raft'; act = 'raft';
  constructor(me, W, o) {
    this.me = me; this.W = W; this.o = { len: 5.4, beam: 3.4, seat: [.30, -1.55], ...o }; this.R = o.river; this.camera = { dist: 8.6, up: 1.7, side: 0, lazy: 1.15, rest: .20, fov: 54, wide: 8, stiff: 9, low: -.12, high: 1.1,
      ...o.camera };
    this.w = {}; this.b = {}; this.a = {}; this.l = {}; this.r = {}; this.p = { x: 0, z: 0 }; this.v3 = { x: 0, y: 0, z: 0 }; this.t = 0; this.helm = 0; this.fix = null; this.dip = new Dip(this);
      this.put(o.x || 0, o.z || 0, o.ry || 0);
  }
  put(x, z, ry) { Object.assign(this, { x, z, ry, vx: 0, vz: 0, yawv: 0, vy: 0, pitch: 0, roll: 0, vp: 0, vr: 0, flex: 0, vf: 0, twist: 0, sw: 0, sweep: 0, lift: 0, lifta: 0, stuck: 0, wet: 0, head: ry, k: 0 });
    this.R.at(x, z, this.W.t, this.w); this.y = this.w.y; this.vx = this.w.vx * .6; this.vz = this.w.vz * .6; this.head = this.ahead(); return this; }
  // on the river by its own measure
  to(s, q = 0) { const p = this.R.place(s, q); return this.put(p[0], p[1], atan2(p[2], p[3])); }
  get s() { return this.w.s; } get q() { return this.w.q; } get speed() { return hypot(this.vx, this.vz); }
  ahead() { const n = min(this.R.n - 1, max(0, Math.round(this.w.s + 7))); return atan2(this.R.TX[n], this.R.TZ[n]); }
  enter() { const m = this.me; m.busy = true; m.act = 'angle'; m.speed = 0; m.pivot = 0; m.k = .25; this.seat(); }
  leave() { const m = this.me; m.busy = false; m.act = ''; m.rx = m.rz = 0; m.steer = 0; m.rodR = m.rodL = undefined; m.k = 1; }
  deck(lx, lz, ly = 0, out = this.v3) {
    const s = sin(this.ry), c = cos(this.ry), h = this.o.len / 2, u = lz / h, e = lx / (this.o.beam / 2), y = this.flex * (u * u - .33) + this.twist * u * e + lz * sin(this.pitch) + lx * sin(this.roll);
      out.x = this.x + c * lx + s * lz - s * ly * this.pitch - c * ly * this.roll; out.z = this.z - s * lx + c * lz - c * ly * this.pitch + s * ly * this.roll; out.y = this.y + y + ly; return out;
  }
  update(dt, I, cam) { const n = Math.ceil(dt / .021), h = dt / n; for (let i = 0; i < n; i++) this.move(h, I); this.seat(); this.feel(dt, I, cam); const h2 = this.ahead();
    this.head = wrap(this.head + wrap(h2 + .30 * clamp(wrap(this.ry - h2), -.9, .9) - this.head) * ease(dt, 2.2)); return { x: this.x, y: this.y + .15, z: this.z, ry: this.head, speed: max(this.speed, this.fix ? 0 : .6),
    fast: clamp((this.speed - 4) / 4, 0, 1) }; }
  // one short step. I may be null: then it drifts
  move(dt, I) {
    const R = this.R, W = this.W, t = R.time ?? W.R.time, o = this.o, L = o.len * .40, B = o.beam * .42, s = sin(this.ry), c = cos(this.ry); this.t += dt; const x = this.x, z = this.z, w = R.at(x, z, t, this.w),
      b = R.at(x + s * L, z + c * L, t, this.b), a = R.at(x - s * L, z - c * L, t, this.a), l = R.at(x + c * B, z - s * B, t, this.l), r = R.at(x - c * B, z + s * B, t, this.r);
    // hands: the sweep, pushing on or holding back, and where your weight is
    let st = 0, go = 0, lean = 0; if (I) { st = clamp(I.move.x, -1, 1); const fy = -I.move.y; go = clamp(max(I.value('go'), fy > .25 ? (fy - .25) / .75 : 0) - max(I.value('brake'), fy < -.25 ? (-fy - .25) / .75 : 0), -1, 1);
      lean = clamp(fy, -1, 1); this.brace = I.held('brake') || fy < -.5; } st = clamp(st + this.helm, -1.3, 1.3); this.helm = 0; this.sweep += (st - this.sweep) * ease(dt, 5);
      this.go = (this.go || 0) + (go - (this.go || 0)) * ease(dt, 3); this.lean = (this.lean || 0) + (lean - (this.lean || 0)) * ease(dt, 4);
    // the water carries it: the mean of what runs under it, and what the sweep adds to that. A stick to the right goes to the right
    const mx = w.vx * .4 + (b.vx + a.vx) * .2 + (l.vx + r.vx) * .1, mz = w.vz * .4 + (b.vz + a.vz) * .2 + (l.vz + r.vz) * .1, run = hypot(mx, mz), side = -this.sweep * (1.15 + .20 * run), on = this.go * (this.go > 0 ? 1.25 : .9),
      /* sideways and on are what the river means by them, however far round the raft has been knocked: right stays right */ way = atan2(w.tx, w.tz), off = wrap(way - this.ry), hd = way - clamp(off, -.6, .6), hs = sin(hd), hc = cos(hd), px = mx + hc * side + hs * on, pz = mz - hs * side + hc * on, D = ease(dt, .85 + .16 * run); this.vx += (px - this.vx) * D; this.vz += (pz - this.vz) * D;
    // it slides downhill off a step, and a stone it hangs on lets go of it
    this.vx += w.nx * 3.0 * dt; this.vz += w.nz * 3.0 * dt; const sh = ((b.vx - a.vx) * c - (b.vz - a.vz) * s) / (2 * L),
      /* the sweep turns the bow up to a point and no further: whoever leans on the stick for long goes across, and not round and round */ far = -off * -this.sweep > 0 ? clamp(1 - abs(off) / .85, 0, 1) : 1,
      want = -this.sweep * (.55 + .06 * run) * far + sh * .55 + clamp(off, -1.2, 1.2) * (.22 + .10 * run) * (abs(off) > .9 ? 1.9 : abs(this.sweep) > .3 ? .45 : 1); this.yawv += (want - this.yawv) * ease(dt, 1.8);
    // dead water behind a stone: nobody hangs there for longer than a breath, a little current reaches in and takes it along
    this.dead = !this.fix && hypot(this.vx, this.vz) < .35 && w.s < R.len - 60 ? min(3, (this.dead || 0) + dt) : max(0, (this.dead || 0) - dt * .8); if (this.dead > 1.2) { const e = w.q < 0 ? -1 : 1; this.vx += (w.tx * 1.5 + w.tz * e * .7) * dt * 1.6; this.vz += (w.tz * 1.5 - w.tx * e * .7) * dt * 1.6; }
    if (this.fix) { const p = R.place(this.fix.s, this.fix.q), k = 2.6; this.vx += ((p[0] - x) * k - this.vx * 3) * dt * 1.6; this.vz += ((p[1] - z) * k - this.vz * 3) * dt * 1.6;
      if (this.fix.ry !== undefined) this.yawv += wrap(this.fix.ry - this.ry) * dt * 2.2; }
    this.ry = wrap(this.ry + this.yawv * dt); this.x += this.vx * dt; this.z += this.vz * dt; this.touch(dt, I);
    // how it lies: the water under each side, with some spring in it
    const lb = this.lifta, hb = b.y + max(0, lb) * .5, ha = a.y + max(0, -lb) * .5, hy = w.y * .34 + (hb + ha) * .22 + (l.y + r.y) * .11, y = hy + abs(lb) * .22,
      wp = Math.asin(clamp((hb - ha) / (2 * L), -.6, .6)) - this.lean * .030 - .012 * this.go, wr = Math.asin(clamp((l.y - r.y) / (2 * B), -.5, .5)) + this.sweep * .035 + this.lift;
      this.vy += ((y - this.y) * 46 - this.vy * 8.5) * dt; this.y += this.vy * dt; this.vp += ((wp - this.pitch) * 40 - this.vp * 7.5) * dt; this.pitch += this.vp * dt; this.vr += ((wr - this.roll) * 34 - this.vr * 7) * dt;
      this.roll += this.vr * dt;
    const f = clamp((hb + ha) * .5 - w.y, -.55, .55) * .8; this.vf += ((f - this.flex) * 70 - this.vf * 6) * dt; this.flex += this.vf * dt;
      const tw = clamp((R.flow(b.s, b.q + B, t).y - R.flow(b.s, b.q - B, t).y - (R.flow(a.s, a.q + B, t).y - R.flow(a.s, a.q - B, t).y)) * .16, -.18, .18); this.twist += (tw - this.twist) * ease(dt, 9);
      this.lift *= exp(-dt * 3.2); this.lifta *= exp(-dt * 2.6);
    // the bow goes under a wave: cold water over everybody
    const nose = this.y + L * sin(this.pitch) + this.flex * .5, dip = b.y - nose; this.wet = max(0, this.wet - dt); if (dip > .20 && this.wet <= 0 && this.speed > 2) { this.wet = .7;
      const k = clamp(.3 + (dip - .20) * 2.4 + max(0, this.lean) * .15 - max(0, -this.lean) * .2, .2, 1); this.vx *= 1 - .12 * k; this.vz *= 1 - .12 * k; W.on?.('dip', { k, x: this.x + s * L, z: this.z + c * L, y: b.y }); }
  }
  // stones, banks, and whatever else is solid there. Three rounds along it do for its shape
  touch(dt, I) {
    const R = this.R, W = this.W, o = this.o, r = o.beam * .46, p = this.p, sp = this.speed; let hit = 0, nx = 0, nz = 0, at = 0; for (const e of [1, 0, -1]) { const s = sin(this.ry), c = cos(this.ry), d = e * (o.len / 2 - r);
      p.x = this.x + s * d; p.z = this.z + c * d; const x0 = p.x, z0 = p.z, n = R.near(p.x, p.z, this.e ||= {}), lim = n.w - r * .86 - (o.shore || 0); if (abs(n.q) > lim) { const k = abs(n.q) - lim, g = sign(n.q);
      p.x -= n.tz * k * g; p.z += n.tx * k * g; } W.space.push(p, r, this.y + .05, 1.4, 0); const dx = p.x - x0, dz = p.z - z0, k = hypot(dx, dz); if (k < 1e-4) continue;
      const kx = dx / k, kz = dz / k, into = -(this.vx * kx + this.vz * kz); this.x += dx; this.z += dz; if (into > 0) { this.vx += kx * into * 1.22; this.vz += kz * into * 1.22;
      } this.yawv += (c * kx - s * kz) * d * (into > 0 ? into * .22 : 0) + (c * kx - s * kz) * sign(d) * min(.5, k) * .5; if (max(into, 0) + k > hit) { hit = max(into, 0) + k; nx = kx; nz = kz; at = d; this.into = into; } }
    this.grind = max(0, (this.grind || 0) - dt * 4); if (hit > 0) { const s = sin(this.ry), c = cos(this.ry), al = abs(this.vx * nz - this.vz * nx), x = this.x + s * at - nx * r, z = this.z + c * at - nz * r;
      if (this.into > .9 && (this.bonked || 0) < this.t) { this.bonked = this.t + .35; W.on?.('bonk', { k: clamp(this.into / 4, .2, 1.2), x, z }); this.lift += -sign(c * nx - s * nz) * min(.16, this.into * .035);
      } else if (al > .7) { this.grind = 1; this.lift += -sign(c * nx - s * nz) * min(.5, al * .10) * dt * 5; this.lifta = clamp(this.lifta + sign(at) * al * dt * .9, -.5, .5);
      if ((this.gr = (this.gr || 0) - dt) < 0) { this.gr = .10; W.on?.('grind', { k: clamp(al / 5, .15, 1), x, z }); } } }
    // hung up: it always finds a way off
    const run = hypot(this.w.vx, this.w.vz); if (!this.fix && sp < .35 && run > .3) { if ((this.stuck += dt) > 1.6) { const g = this.w.q > 0 ? -1 : 1; this.vx += (this.w.tz * g * 1.6 + this.w.tx * 1.4) * dt * 2;
      this.vz += (-this.w.tx * g * 1.6 + this.w.tz * 1.4) * dt * 2; this.yawv += g * dt * .8; } } else this.stuck = max(0, this.stuck - dt * 2); void I;
  }
  // what the hands feel, and where you stand
  feel(dt, I, cam) { if (!I || (this.hum = (this.hum || 0) - dt) > 0) return; this.hum = .11; const k = clamp((this.w.foam || 0) * this.speed / 7, 0, 1);
    if (k > .12 || this.grind > .5) I.rumble(.10 * k + .16 * this.grind, .16 * k + .12 * this.grind, 120); I.trigger?.(0, abs(this.sweep) * (.12 + .3 * k), 120); if (k > .5) cam.shake = max(cam.shake || 0, .18 * k); }
  seat() { const m = this.me, o = this.o, p = this.deck(o.seat[0], o.seat[1], 0, this.sp ||= {}); m.x = p.x; m.z = p.z; m.y = p.y + (o.top ?? .16); m.ry = this.ry; m.rx = -this.pitch * .5; m.rz = this.roll * .5; m.speed = 0;
    m.air = 0; m.steer = -this.sweep * .8; m.k = .22 + .5 * abs(this.sweep) + (this.brace ? .3 : 0); const h = -.32 + .34 * -this.sweep; m.rodR = [h - .02, 1.02 - .10 * abs(this.sweep), .34];
    m.rodL = [h + .16, .98 - .10 * abs(this.sweep), .40]; }
  // it goes on without you, slowly, and comes back to where you are
  drift(dt, to) { const n = Math.ceil(dt / .021), h = dt / n; for (let i = 0; i < n; i++) { this.move(h, null); if (to) { const dx = to.x - this.x, dz = to.z - this.z, d = hypot(dx, dz) || 1, k = min(1, max(0, d - 2) / 4);
    this.vx += (dx / d * k * 3.2 - 0) * h * 1.6; this.vz += (dz / d * k * 3.2) * h * 1.6; } } }
  throw(vx = 0, vz = 0) { if (this.W.mover !== this) return; const d = this.dip; d.x = this.x - this.w.tz * 0; const p = this.deck(this.w.q > 0 ? -2.0 : 2.0, .4, 0, {}); d.x = p.x; d.z = p.z; d.vx = this.vx * .8 + vx;
    d.vz = this.vz * .8 + vz; this.W.board(d, true); this.W.on?.('overboard', { x: d.x, z: d.z, k: 1 }); }
}
// ---- in the water: you come up, are carried along, may swim, and climb back on
export class Dip {
  scheme = 'raft'; act = 'dip'; camera = { dist: 6.4, up: 1.1, side: 0, lazy: 1, rest: .26, fov: 54, wide: 6, low: -.05 };
  constructor(raft) { this.F = raft; this.w = {}; this.t = 0; }
  enter() { const m = this.F.me; this.t = 0; this.up = 0; this.y = this.F.W.waterY?.(this.x, this.z) ?? this.F.y; m.busy = true; m.act = 'float'; m.speed = 0; m.ry = this.F.ry; this.sink = 1; } leave() { const m = this.F.me;
    m.busy = false; m.act = ''; m.rx = m.rz = 0; m.tread = 0; }
  update(dt, I, cam) {
    const F = this.F, W = F.W, m = F.me, R = F.R, t = W.R.time, w = R.at(this.x, this.z, t, this.w); this.t += dt; F.drift(dt, this); let ix = I.move.x, iy = I.move.y; const y = cam.yaw, X = ix * cos(y) + iy * sin(y),
      Z = -ix * sin(y) + iy * cos(y), l = min(1, hypot(X, Z)); let gx = X * 1.9, gz = Z * 1.9; const dx = F.x - this.x, dz = F.z - this.z, d = hypot(dx, dz);
      if (l < .2 && this.t > 1 || this.t > 5) { const k = 1.3 + min(2.4, max(0, this.t - 2) * .6); gx = dx / (d || 1) * k; gz = dz / (d || 1) * k; }
    if (this.up > 0) { this.up += dt * 1.5; const k = min(1, this.up), p = F.deck(F.o.seat[0], F.o.seat[1], F.o.top ?? .16, {}), e = k * k * (3 - 2 * k); m.x = this.x + (p.x - this.x) * e; m.z = this.z + (p.z - this.z) * e;
      m.y = this.y - .9 + (p.y - this.y + .9) * min(1, k * 1.5) + .25 * sin(PI * k); m.act = 'mantle'; m.k = k; if (this.up >= 1) { W.board(F, true); W.on?.('aboard', {}); } return {
      x: m.x, y: F.y, z: m.z, ry: F.head, speed: 1, fast: 0 }; }
    this.vx += (w.vx + gx - this.vx) * ease(dt, 2.2); this.vz += (w.vz + gz - this.vz) * ease(dt, 2.2); this.x += this.vx * dt; this.z += this.vz * dt; const p = F.p; p.x = this.x; p.z = this.z;
      W.space.push(p, .34, w.y + .1, 1, 0); const n = R.near(p.x, p.z, this.e ||= {}); if (abs(n.q) > n.w - .7) { const k = abs(n.q) - n.w + .7, g = sign(n.q); p.x -= n.tz * k * g; p.z += n.tx * k * g; } this.x = p.x;
      this.z = p.z; this.sink = max(0, this.sink - dt * 1.4); this.y = w.y; const s = min(1, hypot(gx, gz) / 1.6);
    m.x = this.x; m.z = this.z; m.act = s > .4 ? 'swim' : 'float'; m.speed = s * 1.6; m.phase += dt * (4 + 5 * s); if (s > .2) m.ry = wrap(m.ry + wrap(atan2(gx, gz) - m.ry) * ease(dt, 5)); m.rx = s > .4 ? 1.25 : 0;
      m.y = w.y - (s > .4 ? .22 : 1.22) - 1.0 * this.sink * this.sink + .05 * sin(this.t * 2.6); if ((this.sp = (this.sp || 0) - dt) < 0) { this.sp = .45; W.on?.('stroke', { x: m.x, z: m.z, k: .4 + s }); }
    if (this.t > 1.1 && d < 2.9) { this.up = .01; m.rx = 0; W.on?.('climb', {}); } return { x: this.x, y: w.y - .1, z: this.z, ry: F.head, speed: 1.2, fast: 0 };
  }
}
void PI;
