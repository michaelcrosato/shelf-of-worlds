// Moving over roofs without stopping. A Walk that chains: sprint that builds, vault, slide, leap, roll, mantle, wall run, wall jump,
// balance, zip and swing, all from run, jump and use. The world decides which move fits; well timed ones keep or raise your speed.
//
//   W.feet = new Flow(me, W, { street: -42, lines: { beams: [{ a: [x,y,z], b }], zips: [{ a, b, sag }], poles: [{ x, y, z, ax, az, w }] } });
//   W.on('move', { name, clean, n, x, y, z })   each move of a chain      W.on('chain', { n, kinds, clean })   a chain that ended
//   W.on('caught', { x, y, z, ry, back })        a miss, and where you will be set down again
//   flow.k 0..1: how well it is going (music and camera follow it).  flow.tilt: how far the camera leans, for the world to turn it by
//   W.carry?.(me) -> [vx, vz] when what you stand on is moving
import { wrap } from './camera.js';
const { sin, cos, max, min, abs, hypot, atan2, exp, PI, sign, floor, sqrt } = Math, ease = (dt, k) => 1 - exp(-dt * k), cl = (v, a = 0, b = 1) => max(a, min(b, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); }, HAND = 2.06;

export class Flow {
  scheme = 'walk'; camera = { dist: 4.2, up: 1.40, side: .32, fov: 55, wide: 13, rest: .17, low: -.7, high: 1.1, lazy: 1.25 };
  constructor(me, W, o = {}) {
    this.me = me; this.W = W; this.o = { walk: 1.9, run: 4.4, sprint: 6.3, top: 8.7, jump: 5.5, g: 13.4, r: .28, street: -40, ...o }; this.L = { beams: [], zips: [], poles: [], ...(o.lines || {}) };
    this.reset(); this.safe = { x: me.x, y: me.y, z: me.z, ry: me.ry }; this.k = 0; this.chain = 0; this.kinds = []; this.cleans = 0;
  }
  reset() { this.vx = this.vz = this.vy = 0; this.ground = true; this.coyote = 0; this.want = 0; this.heat = 0; this.mode = ''; this.t = 0; this.airT = 0; this.tilt = 0; this.tip = 0; this.still = 0; this.roll = 0; this.ups = 0; this.lastN = null; this.slope = 0; this.gap = 0; this.off = 0; this.squash = 0; this.early = 0; }
  enter() { this.reset(); const m = this.me; m.act = ''; m.rx = m.rz = m.pivot = 0; m.turn = 0; m.snap = false; }
  leave() { const m = this.me; m.rx = m.rz = m.pivot = 0; m.act = ''; }
  get speed() { return hypot(this.vx, this.vz); }
  // put me somewhere, at rest
  place(x, z, ry, y) { const m = this.me; this.reset(); m.x = x; m.z = z; m.y = y ?? this.W.space.floor(x, z, 200); if (ry !== undefined) m.ry = ry; m.act = ''; m.rx = m.rz = m.pivot = 0; m.speed = 0; Object.assign(this.safe, { x, z, y: m.y, ry: m.ry }); }

  // ---- what is around
  // the first solid thing along a line at body height. Returns { s, d: how far, top, under }
  ahead(dx, dz, far, y = this.me.y, from = 0) {
    const S = this.W.space, m = this.me; for (let d = from; d <= far; d += .12) { const x = m.x + dx * d, z = m.z + dz * d; for (const s of S.near(x, z)) { if (s.deck || s.off || s.y1 <= y + .46 || s.y0 >= y + 1.66) continue; if (inside(s, x, z, .10)) return { s, d, top: s.y1 - y, under: s.y0 - y }; } } return null;
  }
  // how far on until a thing is behind you
  past(s, dx, dz, d) { const m = this.me; let q = d; while (q < d + 6 && inside(s, m.x + dx * q, m.z + dz * q, .02)) q += .1; return q; }
  free(x, z, y, tall = 1.7, r = .2) { for (const s of this.W.space.near(x, z)) if (!s.deck && !s.off && y + .46 < s.y1 && y + tall > s.y0 && inside(s, x, z, r)) return false; return true; }
  wallAt(x, z, y) { for (const s of this.W.space.near(x, z)) if (!s.deck && !s.off && !s.slick && s.y1 > y + 1.5 && s.y0 < y + .5 && inside(s, x, z, .04)) return s; return null; }
  drop(x, z, y) { return y - this.W.space.floor(x, z, y, .5); }

  // ---- the chain
  move(name, clean, add = .13) {
    const m = this.me; this.chain++; this.still = 0; if (!this.kinds.includes(name)) this.kinds.push(name); if (clean) this.cleans++; const n = this.kinds.length; this.k = min(1, this.k + add * (clean ? 1.6 : 1) * (this.last === name ? .6 : 1)); this.last = name; this.W.on?.('move', { name, clean, n: this.chain, kinds: n, x: m.x, y: m.y, z: m.z });
  }
  break_() { if (this.chain > 1) this.W.on?.('chain', { n: this.chain, kinds: this.kinds.length, clean: this.cleans }); this.chain = 0; this.kinds = []; this.cleans = 0; this.last = ''; }
  start(mode, act, o = {}) { const m = this.me; this.mode = mode; this.t = 0; this.q = o; m.act = act; m.k = 0; m.air = 0; m.snap = true; m.rx = m.rz = m.pivot = 0; m.side = o.side || 1; }
  done(o = {}) { const m = this.me; this.mode = ''; m.act = ''; m.rx = m.rz = m.pivot = 0; m.k = 0; this.t = 0; if (o.air) { this.ground = false; this.airT = .1; this.coyote = 0; } else { this.ground = true; this.vy = 0; m.snap = false; } }
  run_(sp) { const m = this.me; this.vx = sin(m.ry) * sp; this.vz = cos(m.ry) * sp; }

  update(dt, I, cam) {
    const m = this.me, mv = I.move, y0 = cam.yaw, mag = min(1, hypot(mv.x, mv.y)), wx = mv.x * cos(y0) + mv.y * sin(y0), wz = -mv.x * sin(y0) + mv.y * cos(y0), l = hypot(wx, wz) || 1; this.dx = wx / l; this.dz = wz / l; this.mag = mag; this.running = I.held('run') && mag > .1 && !m.busy;
    this.want = I.pressed('jump') && !m.busy ? .20 : max(0, this.want - dt); this.held = I.held('jump'); this.t += dt; const oy = m.y, ox = m.x, oz = m.z; if (this.roll > 0) this.rolling(dt);
    if (this.mode) this[this.mode](dt, I, cam); else if (this.ground) this.onGround(dt, I, cam); else this.inAir(dt, I, cam);
    const real = hypot(m.x - ox, m.z - oz) / max(dt, 1e-4), sp = this.speed; this.flowing(dt, real); this.film(dt, cam, sp, m.y - oy); return { x: m.x, y: m.y + (this.lift || 0), z: m.z, ry: this.mode === 'swing' || sp < 1 ? m.ry : atan2(this.vx, this.vz), speed: max(real > 30 ? 0 : min(real, 12), m.speed), fast: this.fast || 0, slope: 0 };
  }
  // how well it goes: rises with moves and speed, sinks when you dawdle
  flowing(dt, real) { const m = this.me; if (this.mode === 'caught') return; if (real > 5.4 || this.mode) { this.still = 0; this.k = min(1, this.k + dt * .022); } else { this.still += dt * (real < 2.4 ? 1.6 : .7); if (this.still > .5) this.k = max(0, this.k - dt * (real < 2 ? .34 : .10)); if (this.still > 1.5 && this.chain) this.break_(); } void m; }
  // the camera: low and wide at speed, further off over big gaps, leaning on walls
  film(dt, cam, sp) {
    const m = this.me, C = this.camera, k = cl((sp - 4) / 5), big = !this.ground && !this.mode ? cl(this.gap / 7) : 0; this.fast = (this.fast || 0) + (k * 1.0 + this.k * .25 + (this.mode === 'zip' ? .35 : 0) - (this.fast || 0)) * ease(dt, 2.6); const d = C.dist + .80 * k + .9 * big + (this.mode === 'swing' ? 1.0 : 0) + (this.mode === 'zip' ? .9 : 0) + (this.mode === 'caught' ? 2 : 0);
    cam.dist += (d - cam.dist) * ease(dt, 2.4); const zip = this.mode === 'zip';
    // under a duct the view goes down with you, and stays down until it is out on the other side
    this.duck = this.mode === 'slide' ? .55 : max(0, (this.duck || 0) - dt); const low = this.duck > 0; cam.up += ((low ? .60 : C.up - .16 * k - (zip ? .60 : 0)) - cam.up) * ease(dt, low ? 9 : 4); cam.side += ((zip ? 1.25 : C.side) - cam.side) * ease(dt, 3); cam.rest = low ? 0 : C.rest; if (low) cam.pitch += (.01 - cam.pitch) * ease(dt, 9);
    cam.lazy = 1.25 + 1.1 * k; const w = this.mode === 'wall' ? -this.q.side * .17 : cl(-(this.lean || 0) * .10, -.06, .06); this.tilt += (w - this.tilt) * ease(dt, this.mode === 'wall' ? 7 : 4); void m;
  }

  // ---- feet on something
  onGround(dt, I) {
    const m = this.me, o = this.o, S = this.W.space, { dx, dz, mag, running: run } = this; let sp = this.speed; this.airT = 0; this.ups = 0; this.lastN = null; m.air += -m.air * ease(dt, 12);
    this.heat = run && sp > 4.5 ? min(1, this.heat + dt / 2.3) : max(0, this.heat - dt * (run ? .2 : 1.4)); const top = run ? o.sprint + (o.top - o.sprint) * this.heat + .8 * this.k * this.heat : I.keyed ? o.run * .84 : mag < .55 ? o.walk * mag / .55 : o.walk + (o.run - o.walk) * (mag - .55) / .45;
    const go = mag > .05 && !m.busy, a = !go ? 9 : sp > top ? 2.6 : 8.5 - 3.2 * cl(sp / 9); this.vx += ((go ? dx * top : 0) - this.vx) * ease(dt, a); this.vz += ((go ? dz * top : 0) - this.vz) * ease(dt, a); sp = this.speed; if (sp < .05 && !go) this.vx = this.vz = sp = 0;
    const ux = sp > .1 ? this.vx / sp : sin(m.ry), uz = sp > .1 ? this.vz / sp : cos(m.ry);
    if (this.off > 0) this.off -= dt; else if (sp > 2.2 && go && this.lines(ux, uz, I)) return;
    // things in the way: over, under or up, whichever fits
    if (run && sp > 3 && this.off <= 0 || this.want > 0 && sp > 1) { const A = this.ahead(ux, uz, .42 + sp * .125); if (A && this.meet(A, ux, uz, sp, run)) return; }
    // no sprint, but a full push straight at something low with roof behind it: over it all the same. Only a wall at an edge stays a wall
    else if (!run && this.mag > .8 && sp > 2.6 && this.off <= 0) { const A = this.ahead(ux, uz, .42 + sp * .10); if (A && (A.top <= 1.42 || A.under > .62 && A.under < 1.66) && m.y - this.W.space.floor(m.x + ux * (A.d + 2.4), m.z + uz * (A.d + 2.4), m.y + 1.6) < 1.6 && this.meet(A, ux, uz, sp, run)) return; }
    if (I.pressed('use') && !this.W.near && sp > 4.2 && go) { I.eat?.('use'); return this.slideOn(sp, true); }
    // going along. When you are not sprinting, an edge stops you
    const ox = m.x, oz = m.z; m.x += this.vx * dt; m.z += this.vz * dt; const c = this.W.carry?.(m); if (c) { m.x += c[0] * dt; m.z += c[1] * dt; } if (S.push(m, o.r, m.y, 1.7, .46) > 0) { const vn = this.vx * S.nx + this.vz * S.nz; if (vn < 0) { this.vx -= vn * S.nx; this.vz -= vn * S.nz; if (vn < -5) this.W.on?.('bump', -vn * .7); } }
    let f = S.floor(m.x, m.z, m.y); this.under = S.under; const guard = !c && (!run || sp < 3.2) && m.y - f > 1.5 && this.want <= 0;
      if (guard) { const fx = m.y - S.floor(m.x, oz, m.y) > 1.5, fz = m.y - S.floor(ox, m.z, m.y) > 1.5; if (fx || !fz) { m.x = ox; this.vx *= .3; } if (fz || !fx) { m.z = oz; this.vz *= .3; } f = S.floor(m.x, m.z, m.y); if (m.y - f > 1.5) { m.x = ox; m.z = oz; f = S.floor(m.x, m.z, m.y); } }
    if (sp > .25) { const d = wrap(atan2(this.vx, this.vz) - m.ry); m.ry = wrap(m.ry + d * ease(dt, 12 * min(1, .35 + sp / 3))); this.lean = (this.lean || 0) + (cl(d * 1.4, -1, 1) * min(1, sp / 5) - (this.lean || 0)) * ease(dt, 6); m.turn += (cl(d * 1.3, -1, 1) * min(1, sp / 4) * .30 - m.turn) * ease(dt, 7); } else { m.turn += -m.turn * ease(dt, 7); this.lean = 0; }
    if (this.want > 0 && !m.busy) return this.leap(sp);
    const drop = m.y - f; if (drop > .62) { this.ground = false; this.coyote = .24; this.vy = 0; this.airT = 0; this.from = { x: m.x, y: m.y, z: m.z }; this.gap = 0; } else { const y = m.y; m.y += (f - m.y) * ease(dt, f > m.y ? 20 : 15); this.slope = (m.y - y) / max(.01, sp * dt); }
    this.stride(dt, sp); if (!c && !m.busy && (this.safeT = (this.safeT || 0) - dt) <= 0 && this.under !== 'beam') { this.safeT = .12; const e = .9; if (drop < .3 && this.drop(m.x + e, m.z, m.y) < .8 && this.drop(m.x - e, m.z, m.y) < .8 && this.drop(m.x, m.z + e, m.y) < .8 && this.drop(m.x, m.z - e, m.y) < .8) Object.assign(this.safe, { x: m.x, y: f, z: m.z, ry: m.ry }); }
  }
  // the run itself: steps, and the pose's numbers
  stride(dt, sp, quiet) {
    const m = this.me; m.speed += (sp - m.speed) * ease(dt, 14); m.vy = 0; m.slope = cl(this.slope || 0, -.5, .5) * min(1, m.speed); this.slope *= .9; if (this.squash > 0) { this.squash = max(0, this.squash - dt * 3.4); m.squat = sm(this.squash); } else if (m.squat) m.squat = 0;
    if (!this.roll && !this.mode) m.act = sp > 6.6 && !m.busy ? 'dash' : m.act === 'dash' || m.act === 'leap' ? '' : m.act; const ph = m.phase; m.phase += dt * (m.speed < 2.2 ? 1.5 + m.speed * 2.15 : 4.4 + m.speed * 1.12) * min(1, m.speed * 1.6);
      if (!quiet && !this.roll && m.speed > .4 && floor(ph / PI + .5) !== floor(m.phase / PI + .5)) this.W.on?.('step', { kind: this.under, k: min(1, m.speed / 6), x: m.x, y: m.y, z: m.z, foot: floor(m.phase / PI + .5) & 1, ry: m.ry });
  }
  // what to do about a solid thing ahead. Returns true when a move has begun
  meet(A, ux, uz, sp, run) {
    const m = this.me, S = this.W.space, { s, d, top, under } = A; if (s.slick) return false; const early = this.want > 0; if (under > .62 && under < 1.66) { this.want = 0; this.slideOn(sp); return true; }
    if (top <= 1.42) { // over it, or up onto it when it is deep
      const q = this.past(s, ux, uz, d), thick = q - d, on = thick > 1.9 || !this.free(m.x + ux * (q + .5), m.z + uz * (q + .5), m.y + .1) || m.y - S.floor(m.x + ux * (q + .55), m.z + uz * (q + .55), s.y1 + .1) > 7; const far = on ? d + .55 : q + .55, x = m.x + ux * far, z = m.z + uz * far, y = on ? S.floor(x, z, s.y1 + .1, .3) : S.floor(x, z, s.y1 + .1, .2);
        if (on && abs(y - s.y1) > .3) return false; if (!this.free(x, z, y)) return false;
      this.want = 0; const v = max(5.2, sp); this.start('over', on ? 'hop' : 'vault', { x0: m.x, y0: m.y, z0: m.z, x1: x, y1: y, z1: z, top: s.y1 + (on ? .02 : .10), T: max(.24, far / v), v: early ? min(this.o.top + 1.2, sp + .5) : sp * .985, side: this.chain & 1 ? 1 : -1, clean: early, on }); this.vx = ux * v; this.vz = uz * v; m.ry = atan2(ux, uz); return true;
    }
    if (top <= 2.3 && run || early && top <= 2.5) { const x = m.x + ux * (d + .6), z = m.z + uz * (d + .6); if (abs(S.floor(x, z, s.y1 + .1, .3) - s.y1) < .5 && this.free(x, z, s.y1)) { this.want = 0; this.climb(s, ux, uz, d, sp, early); return true; } }
    // a tall wall, met nearly head on: a few steps straight up it
    if (d < .55 && (early || run && sp > 3.5) && top < 4.4 && top > 2.3) { const n = normal(s, m.x, m.z), h = -(ux * n[0] + uz * n[1]);
        if (h > .72) { this.want = 0; this.ground = false; this.vy = min(6.6, sqrt(2 * 15 * (top - 1.35))); this.ups = 1; this.upN = n; this.vx = -n[0] * 1.4; this.vz = -n[1] * 1.4; m.ry = atan2(-n[0], -n[1]); this.start('up', 'mantle', { s, n }); this.W.on?.('jump', this); return true; } }
    return false;
  }
  over(dt) {
    const m = this.me, q = this.q, k = min(1, this.t / q.T), c = 2 * q.top - .5 * (q.y0 + q.y1); m.x = q.x0 + (q.x1 - q.x0) * k; m.z = q.z0 + (q.z1 - q.z0) * k; m.y = q.on ? q.y0 + (max(q.top, q.y1) - q.y0) * sm(k * 1.35) : (1 - k) ** 2 * q.y0 + 2 * k * (1 - k) * c + k * k * q.y1; m.k = k; m.speed = this.speed; m.phase += dt * 6;
    if (!q.said && k > .12) { q.said = 1; this.move(q.on ? 'climb' : 'vault', q.clean); } if (this.want > 0 && k > .55 && !q.on) q.again = true; if (k >= 1) { this.done(); this.run_(q.v); this.off = .05; if (q.again) this.want = .1; if (this.drop(m.x, m.z, m.y) > .7) { this.ground = false; this.coyote = .2; } }
  }
  // both hands on an edge, and up
  climb(s, ux, uz, d, sp, clean) { const m = this.me, S = this.W.space, q = this.past(s, ux, uz, d), thin = q - d < .8, far = thin ? q + .5 : d + .62, x = m.x + ux * far, z = m.z + uz * far, y = S.floor(x, z, s.y1 + .1, .3), h = s.y1 - m.y;
      this.start('mantle', 'mantle', { x0: m.x, y0: m.y, z0: m.z, x1: x, y1: thin ? max(y, s.y1 - 9) : s.y1, z1: z, top: s.y1, T: .24 + .13 * cl(h, 0, 2.4), v: max(4.2, sp * (clean ? 1 : .86)), clean, d }); this.vx = ux * 3; this.vz = uz * 3; m.ry = atan2(ux, uz); this.W.on?.('grab', { x: m.x, y: s.y1, z: m.z }); }
  mantle(dt) {
    const m = this.me, q = this.q, k = min(1, this.t / q.T), a = sm(k / .72), b = sm((k - .34) / .66), near = max(0, q.d - .38) / hypot(q.x1 - q.x0, q.z1 - q.z0); m.y = q.y0 + (q.top + .02 - q.y0) * a + (q.y1 - q.top) * sm((k - .8) / .2); const f = near * sm(k / .3) + (1 - near) * b; m.x = q.x0 + (q.x1 - q.x0) * f; m.z = q.z0 + (q.z1 - q.z0) * f; m.k = k; m.speed = 2; void dt;
    if (!q.said && k > .3) { q.said = 1; this.move('climb', q.clean, .10); } if (k >= 1) { this.done(); this.run_(this.mag > .3 ? q.v : 1.2); this.off = .05; if (this.drop(m.x, m.z, m.y) > .7) { this.ground = false; this.coyote = .2; } }
  }
  // running straight up a wall, until the hands reach the top
  up(dt) {
    const m = this.me, { s, n } = this.q; this.vy -= 15 * dt; m.y += this.vy * dt; m.phase += dt * 15; m.k = .22; m.speed = 3; const h = s.y1 - m.y; if (h < 2.0 && h > .2) { this.done({ air: 1 }); this.climb(s, -n[0], -n[1], .34, 5.4, false); return; }
    if (this.want > 0 && this.t > .1) return this.kick(n); if (this.vy < -1 || !this.wallAt(m.x - n[0] * .5, m.z - n[1] * .5, m.y)) { this.done({ air: 1 }); this.vx = n[0]; this.vz = n[1]; }
  }

  // ---- low and fast
  slideOn(sp, free) { const m = this.me; this.start('slide', 'slide', { v: max(6.2, sp + .4), free, side: 1 }); m.snap = true; this.W.on?.('slide', true); }
  slide(dt) {
    const m = this.me, S = this.W.space, q = this.q, sp0 = this.speed || 1; q.v = max(4.6, q.v - dt * 1.6); let ux = this.vx / sp0, uz = this.vz / sp0; if (this.mag > .2) { ux += (this.dx - ux) * dt * 1.6; uz += (this.dz - uz) * dt * 1.6; const l = hypot(ux, uz) || 1; ux /= l; uz /= l; } this.vx = ux * q.v;
      this.vz = uz * q.v; m.x += this.vx * dt; m.z += this.vz * dt; S.push(m, this.o.r, m.y, .62, .46); m.ry = wrap(m.ry + wrap(atan2(this.vx, this.vz) - m.ry) * ease(dt, 10)); m.k = min(1, this.t / .16); m.speed = q.v;
    const f = S.floor(m.x, m.z, m.y); this.under = S.under; let open = this.free(m.x, m.z, m.y, 1.7, .3); if (!open) q.was = 1; const went = hypot(m.x - q.px, m.z - q.pz); q.px = m.x; q.pz = m.z; q.jam = went < 1.5 * dt ? (q.jam || 0) + dt : 0; if (q.jam > .25) { open = true; q.free = 0; q.was = 1; this.t = 1; }
      if (!q.said && (q.was || this.t > .3)) { q.said = 1; this.move('slide', false, q.was ? .13 : .05); } const end = (f2, air) => { this.W.on?.('slide', false); this.done({ air }); this.run_(max(5, q.v)); this.off = .04; void f2; };
    if (m.y - f > .7) { end(0, 1); this.coyote = .2; this.vy = 0; this.from = { x: m.x, y: m.y, z: m.z }; return; } m.y += (f - m.y) * ease(dt, 18); if (open && this.t > .22) { if (this.want > 0) { end(); return this.leap(this.speed); } const A = this.ahead(ux, uz, .5 + q.v * .10); if (!(A && A.under > .62 && A.under < 1.66) && (this.t > .5 || !q.free && q.was)) end(); }
  }

  // ---- off the ground
  // a jump. When you are sprinting it looks for somewhere to come down, and stretches a little to reach it
  leap(sp) {
    const m = this.me, o = this.o; this.want = this.coyote = 0; let vy = o.jump + .35 * this.heat, k = 1, turn = 0; const ux = sp > .5 ? this.vx / sp : sin(m.ry), uz = sp > .5 ? this.vz / sp : cos(m.ry); this.gap = 0;
    if (sp > 3.6) { const gap = this.drop(m.x + ux * 1.6, m.z + uz * 1.6, m.y) > 1.6; if (gap) { let best = null;
          find: for (const j of [0, .5, 1.0]) for (const q of [1, 1.1, 1.2, 1.32, .9, .8, 1.45]) for (const a of [0, .09, -.09, .18, -.18]) { const c = cos(a), s = sin(a), F = this.flight(ux * c + uz * s, uz * c - ux * s, max(sp, 5) * q, vy + j); if (F) { best = [j, q, a, F]; break find; } }
          if (best) { vy += best[0]; k = best[1] * max(sp, 5) / sp; turn = best[2]; this.gap = best[3].d; } } else k = max(1, min(1.06, (sp + .4) / sp)); }
    const c = cos(turn), s = sin(turn), vx = this.vx * k, vz = this.vz * k; this.vx = vx * c + vz * s; this.vz = vz * c - vx * s; this.vy = vy; this.ground = false; this.airT = 0; m.snap = true; this.from = { x: m.x, y: m.y, z: m.z }; m.side = floor(m.phase / PI + .5) & 1 ? 1 : -1; this.squash = 0;
      m.squat = 0; if (this.roll) { this.roll = 0; m.rx = m.pivot = 0; } this.W.on?.('jump', this); if (this.gap > 3.2) this.move('leap', false, .11);
  }
  // where a jump would come down: a top to land on, or an edge the hands can reach
  flight(ux, uz, v, vy) { const m = this.me, S = this.W.space, g = this.o.g; let y = m.y, x = m.x, z = m.z, w = vy, t = 0; const h = .035;
      while (t < 1.9) { t += h; w -= g * h; y += w * h; x += ux * v * h; z += uz * v * h; if (t < .12) continue; if (t > .25) for (const p of this.L.poles) { const c = ux * -p.az + uz * p.ax, a = (p.x - x) * p.ax + (p.z - z) * p.az, q = (p.x - x) * ux + (p.z - z) * uz;
        if (abs(c) > .6 && abs(a) < p.w / 2 && q > -.2 && q < .8 && abs(p.y - y - 1.9) < 1.1) return { d: hypot(x - m.x, z - m.z), y }; } const f = S.floor(x, z, y - w * h, .05);
        if (f > this.o.street + 2 && w < 0 && y <= f) { if (hypot(x - m.x, z - m.z) < 2.2) continue; return S.floor(x - ux * .25, z - uz * .25, f + .2, .3) > f - .5 && S.floor(x + ux * .3, z + uz * .3, f + .2, .6) > f - .6 ? { d: hypot(x - m.x, z - m.z), y: f } : null; }
        for (const s of S.near(x, z)) if (!s.deck && !s.off && y + .3 < s.y1 && y + 1.7 > s.y0 && inside(s, x, z, .2)) { const r = s.y1 - y; return r < 1.95 && w < 2.5 && !s.slick && abs(S.floor(x + ux * .9, z + uz * .9, s.y1 + .1, .3) - s.y1) < .6 ? { d: hypot(x - m.x, z - m.z), y: s.y1 } : null; } } return null; }
  inAir(dt, I) {
    const m = this.me, o = this.o, S = this.W.space, { dx, dz, mag } = this; this.airT += dt; this.coyote = max(0, this.coyote - dt); let sp = this.speed; const top = max(sp, this.running ? o.sprint : o.run * .8); if (mag > .05 && !m.busy) { const a = ease(dt, 1.9); this.vx += (dx * top - this.vx) * a; this.vz += (dz * top - this.vz) * a; } sp = this.speed;
    if (this.want > 0 && this.coyote > 0) return this.leap(sp); if (this.off > 0) this.off -= dt; else if (this.lines(sp > .1 ? this.vx / sp : sin(m.ry), sp > .1 ? this.vz / sp : cos(m.ry), I, true)) return;
    this.vy -= (this.vy > 0 && !this.held ? 1.18 : 1) * o.g * dt; if (this.vy < -17) this.vy = -17; m.x += this.vx * dt; m.z += this.vz * dt; m.y += this.vy * dt; const f = S.floor(m.x, m.z, m.y - this.vy * dt, .12); this.under = S.under;
    // a wall close beside you, when there is nothing to land on ahead (or it is a hoarding, made for it)
    if (this.running && this.airT > .10 && sp > 4 && this.vy > -6) for (const e of [1, -1]) { const ux = this.vx / sp, uz = this.vz / sp, w = this.wallAt(m.x + e * uz * .82, m.z - e * ux * .82, m.y); if (!w || this.gap && !w.board) continue; const n = normal(w, m.x, m.z), c = ux * n[0] + uz * n[1];
        if (abs(c) > .5 || this.lastN && this.lastN[0] * n[0] + this.lastN[1] * n[1] > .7) continue; const tx = ux - c * n[0], tz = uz - c * n[1], l = hypot(tx, tz) || 1; return this.wallOn(w, n[0], n[1], tx / l, tz / l, sp); }
    if (S.push(m, o.r, m.y, 1.75, .3) > 0 && this.touch(S, sp)) return;
    if (m.y <= f && this.vy <= 0) return this.landed(f, -this.vy, sp); if (sp > .5) { const t = wrap(atan2(this.vx, this.vz) - m.ry); m.ry = wrap(m.ry + t * ease(dt, 5)); }
    m.speed += (sp - m.speed) * ease(dt, 10); m.vy = this.vy; if (sp > 4.6 && this.airT > .03) { m.act = 'leap'; m.k = cl(.5 - this.vy / 11); m.air = 0; } else { if (m.act === 'leap' || m.act === 'dash') m.act = ''; m.air += (1 - m.air) * ease(dt, 18); }
    // too far down, with nothing below: something catches you
    if (m.y < this.safe.y - 5.2 && this.vy < -7 && m.y - S.floor(m.x, m.z, m.y, 0) > 8 || m.y < o.street + 5) this.fallen();
  }
  // hands or feet against a wall in the air
  touch(S, sp) {
    const m = this.me, s = S.what, nx = S.nx, nz = S.nz, vn = this.vx * nx + this.vz * nz, into = sp > .3 ? -vn / sp : 1; if (!s || s.slick) { if (vn < 0) { this.vx -= vn * nx; this.vz -= vn * nz; } return false; } const h = s.y1 - m.y;
    // an edge within reach
    if (h > .12 && h < 2.12 && this.vy < 3.2 && (into > .35 || h < 1.2 && into > .1) && this.mag > .1) { const x = m.x - nx * .9, z = m.z - nz * .9; if (abs(S.floor(x, z, s.y1 + .1, .3) - s.y1) < .55 || h < 1.6) { this.climb(s, -nx, -nz, .32, max(5, sp), this.want > 0); this.want = 0; return true; } }
    if (h > 1.4 && into < .80 && sp > 3.6 && this.running && this.airT > .05 && this.vy > -8 && !(this.lastN && this.lastN[0] * nx + this.lastN[1] * nz > .7)) { const tx = this.vx - vn * nx, tz = this.vz - vn * nz, l = hypot(tx, tz) || 1; this.wallOn(s, nx, nz, tx / l, tz / l, sp); return true; }
    if (h > 1.4 && into > .62 && this.running && this.airT > .05) { const same = this.lastN && this.lastN[0] * nx + this.lastN[1] * nz > .7; if (!same && this.lastN || this.want > 0) { this.start('hang', 'kick', { n: [nx, nz] }); m.ry = atan2(-nx, -nz); this.vx = this.vz = 0; this.vy = max(-1, min(1, this.vy)); return true; }
        if (!this.ups && this.vy > -5 && h < 4.6) { this.ups = 1; this.vy = max(this.vy, min(7.4, sqrt(30 * max(.4, h - 1.7)))); this.start('up', 'mantle', { s, n: [nx, nz] }); m.ry = atan2(-nx, -nz); return true; } }
    if (vn < 0) { this.vx -= vn * nx; this.vz -= vn * nz; } return false;
  }
  landed(f, hard, sp) {
    const m = this.me; m.y = f; this.ground = true; this.vy = 0; m.snap = false; m.air = 0; if (m.act === 'leap') m.act = ''; const fell = (this.from?.y ?? f) - f; this.W.on?.('land', hard);
      if ((hard > 8.2 || fell > 1.7) && sp > 3.4 && this.mag > .2) { this.roll = .52; m.act = 'roll'; m.pivot = .46; m.k = 0; this.move('roll', false, .10); } else { this.squash = cl(hard / 9, .25, 1); if (sp < 2) { this.vx *= .5; this.vz *= .5; } }
  }
  rolling(dt) { const m = this.me; this.roll = max(0, this.roll - dt); const k = 1 - this.roll / .52; if (this.mode || !this.ground || this.roll <= 0) { this.roll = 0; m.rx = m.pivot = 0; if (m.act === 'roll') m.act = ''; return; } m.k = k; m.pivot = .46 - .10 * sin(PI * k); m.rx = 2 * PI * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)); }

  // ---- along a wall
  wallOn(s, nx, nz, tx, tz, sp) { const m = this.me, side = nz * tx - nx * tz > 0 ? 1 : -1; this.start('wall', 'wallrun', { n: [nx, nz], t: [tx, tz], side, v: max(6.6, sp) }); this.vy = cl(this.vy * .25 + 1.9, 1.0, 2.7); m.ry = atan2(tx, tz); this.move('wall', false, .15); this.W.on?.('wall', true); }
  wall(dt) {
    const m = this.me, S = this.W.space, q = this.q, [nx, nz] = q.n, [tx, tz] = q.t; this.vy -= (this.t < .15 ? 0 : 3.4) * dt; q.v = max(6, q.v - dt * .5); m.x += (tx * q.v - nx * 3) * dt; m.z += (tz * q.v - nz * 3) * dt; m.y += this.vy * dt; this.vx = tx * q.v; this.vz = tz * q.v;
      S.push(m, this.o.r, m.y, 1.6, .3); const f = S.floor(m.x, m.z, m.y + .1, .1); m.speed = q.v; m.phase += dt * 14.5; m.rz = q.side * .36 * sm(this.t / .16); m.ry = wrap(m.ry + wrap(atan2(tx, tz) - m.ry) * ease(dt, 14)); m.k = min(1, this.t / 1.5);
      if ((q.st = (q.st || 0) - dt) < 0) { q.st = .20; this.W.on?.('step', { kind: 'wall', k: 1, x: m.x - nx * .3, y: m.y + .2, z: m.z - nz * .3, foot: 0, ry: m.ry }); }
    const off = () => { this.W.on?.('wall', false); this.lastN = q.n; }; if (this.want > 0 && this.t > .08) { this.want = 0; off(); this.done({ air: 1 }); const v = q.v * .92; this.vx = tx * v + nx * 4.6; this.vz = tz * v + nz * 4.6; this.vy = 5.3; m.ry = atan2(this.vx, this.vz);
        this.from = { x: m.x, y: m.y, z: m.z }; this.W.on?.('jump', this); this.move('wall jump', true, .14); return; }
    if (m.y <= f) { off(); this.done(); m.y = f; this.run_(q.v); return; } if (this.t > .22 && ![.42, .60, .85].some(d => this.wallAt(m.x - nx * d, m.z - nz * d, m.y - .3))) { off(); this.done({ air: 1 }); this.vx = tx * q.v + nx * .4; this.vz = tz * q.v + nz * .4; this.vy = max(this.vy, 3.4); this.coyote = .26; this.from = { x: m.x, y: m.y, z: m.z }; return; }
    if (this.t > 1.5) { off(); this.done({ air: 1 }); this.vx = tx * q.v * .8 + nx * 1.6; this.vz = tz * q.v * .8 + nz * 1.6; }
  }
  // feet flat on a wall for a moment, ready to spring back off it
  hang(dt) { const m = this.me, n = this.q.n; this.vy -= 5 * dt; m.y += this.vy * dt; m.k = min(1, this.t / .12); m.speed = 0; if (this.want > 0 && this.t > .05) return this.kick(n); if (this.t > .42) { this.lastN = n; this.done({ air: 1 }); this.vx = n[0] * 1.2; this.vz = n[1] * 1.2; } }
  kick(n) { const m = this.me; this.want = 0; this.lastN = n; this.ups = 0; this.done({ air: 1 }); this.vx = n[0] * 5.4 + (this.mag > .2 ? this.dx * 1.6 : 0); this.vz = n[1] * 5.4 + (this.mag > .2 ? this.dz * 1.6 : 0); this.vy = 6.1; m.ry = atan2(this.vx, this.vz); this.from = { x: m.x, y: m.y, z: m.z }; this.W.on?.('jump', this); this.move('wall jump', true, .14); }

  // ---- wires, beams and poles
  lines(ux, uz, I, air) {
    const m = this.me, L = this.L, y = m.y; if (!air) for (const b of L.beams) { const q = along(b, m.x, m.z); if (q.side > .95 || q.s < -.7 || q.s > q.L + .7 || abs(q.y - y) > .7) continue; const c = ux * q.ux + uz * q.uz; if (abs(c) < .6) continue; const out = q.s < .6 && c > 0 || q.s > q.L - .6 && c < 0 || q.s > .6 && q.s < q.L - .6;
        if (!out || this.base(m.x + ux * .8, m.z + uz * .8, y) < .7 && !(q.s > .6 && q.s < q.L - .6)) continue; this.start('beam', 'balance', { b, s: cl(q.s, 0, q.L), dir: sign(c), v: min(this.speed, 6), side: 1 }); this.wob = (this.wob || 0); return true; }
    if (air && this.airT > .04 || this.want > 0 || this.running) for (const z of L.zips) { const q = along(z, m.x, m.z), h = q.y - sagAt(z, q) - (y + HAND); if (q.side > 1.05 || q.s < -.4 || q.s > q.L - 4 || abs(h) > (air ? 1.0 : .75) || ux * q.ux + uz * q.uz < .35) continue;
        if (!air && this.base(m.x + ux * 1.0, m.z + uz * 1.0, y) < 1 && this.want <= 0) continue; this.want = 0; this.start('zip', 'zip', { z, s: max(.05, q.s), v: max(6.5, this.speed), side: 1, off: q.side * q.sgn }); m.ry = atan2(q.ux, q.uz); this.move('zip', false, .16); this.W.on?.('zip', true); return true; }
    if (air && this.airT > .06) for (const p of L.poles) { const c = ux * -p.az + uz * p.ax; if (abs(c) < .5 || this.speed < 2.5) continue; const dx = p.x - m.x, dz = p.z - m.z, a = dx * p.ax + dz * p.az; if (abs(a) > p.w / 2 + .5) continue; const fx = -p.az * sign(c), fz = p.ax * sign(c), d = dx * fx + dz * fz, h = p.y - (y + 1.9);
        if (d < -.35 || d > 1.35 || abs(h) > 1.5) continue; this.start('swing', 'swing', { p, f: [fx, fz], a: cl(-a, -p.w / 2, p.w / 2), th0: -cl(d * .62 + .25, .3, 1.15), v: this.speed }); m.ry = atan2(fx, fz); m.x = p.x + p.ax * this.q.a * 1; this.move('swing', false, .16); this.W.on?.('grab', { x: p.x, y: p.y, z: p.z, pole: 1 }); return true; }
    return false;
  }
  // how far the floor drops there when beams do not count
  base(x, z, y) { const S = this.W.space, f = S.floor(x, z, y, .5); return S.under === 'beam' ? 9 : y - f; }
  beam(dt) {
    const m = this.me, q = this.q, b = q.b, A = along(b, m.x, m.z), c = this.mag > .1 ? this.dx * A.ux + this.dz * A.uz : 0, top = this.running ? 6.0 : 3.0, want = abs(c) > .25 ? sign(c) * top * min(1, this.mag * 1.2) * min(1, abs(c) * 1.4) : 0; this.vs = (this.vs ?? 0);
      if (this.t <= dt * 1.5) { this.vs = q.dir * q.v; this.move('balance', false, .12); } this.vs += (want - this.vs) * ease(dt, 5); q.s += this.vs * dt; const k = ease(dt, 13), x = b.a[0] + A.ux * q.s, z = b.a[2] + A.uz * q.s, y = b.a[1] + (b.b[1] - b.a[1]) * cl(q.s / A.L) - (b.sag || 0) * 4 * cl(q.s / A.L) * (1 - cl(q.s / A.L));
      m.x += (x - m.x) * k; m.z += (z - m.z) * k; if (this.t > .35) { m.x = x; m.z = z; } m.y += (y - m.y) * ease(dt, 16);
    this.vx = A.ux * this.vs; this.vz = A.uz * this.vs; const sp = abs(this.vs); if (sp > .4) m.ry = wrap(m.ry + wrap(atan2(this.vx, this.vz) - m.ry) * ease(dt, 10)); this.under = b.kind || 'metal'; this.stride(dt, sp); m.act = 'balance'; this.wob += dt * (1.6 + sp * .5); m.rz = (sin(this.wob * 1.7) * .05 + sin(this.wob * 2.9) * .03) * (b.cable ? 1.6 : 1); m.k = m.rz / .08;
    if (this.want > 0) { const s = this.speed; this.done(); this.leap(s); return; } if (q.s < -.15 || q.s > A.L + .15) { const s = this.speed; this.done(); this.off = .3; this.run_(max(s, 1)); }
  }
  zip(dt, I) {
    const m = this.me, q = this.q, z = q.z, A = along(z, m.x, m.z), u = q.s / A.L, e = .01, h = t => z.a[1] + (z.b[1] - z.a[1]) * t - (z.sag || 0) * 4 * t * (1 - t), slope = (h(min(1, u + e)) - h(u)) / (e * A.L); q.v = cl(q.v + (-slope * 11 + 3.2 - q.v * .10) * dt, 6, 15.5); q.s += q.v * dt;
      q.off *= 1 - ease(dt, 6); const t = min(1, q.s / A.L), nx = -A.uz, nz = A.ux, sway = sin(this.t * 3.1) * .10 * min(1, this.t); m.x = z.a[0] + A.ux * q.s + nx * q.off; m.z = z.a[2] + A.uz * q.s + nz * q.off; m.y += (h(t) - HAND - m.y) * (this.t < .25 ? ease(dt, 18) : 1);
      m.ry = wrap(m.ry + wrap(atan2(A.ux, A.uz) - m.ry) * ease(dt, 10)); m.rz = sway; m.rx = .16 + .10 * sin(this.t * 2.3); m.pivot = HAND; m.k = min(1, q.v / 14); m.speed = q.v; this.vx = A.ux * q.v; this.vz = A.uz * q.v; this.W.on?.('zipping', { v: q.v / 14, x: m.x, y: m.y + HAND, z: m.z }); I.rumble?.(.05, .12 + q.v * .012, 50);
    const jump = this.want > 0 && this.t > .25; if (jump || q.s > A.L - (z.end ?? .9)) { this.want = 0; const v = min(8.8, q.v * .8); this.W.on?.('zip', false); this.done({ air: 1 }); this.vx = A.ux * v; this.vz = A.uz * v; this.vy = jump ? 3.6 : .6; this.off = .5; this.from = { x: m.x, y: m.y, z: m.z }; this.heat = 1; }
  }
  // one swing round a pole, and off at the top of it
  swing(dt) {
    const m = this.me, q = this.q, p = q.p, R = 1.98, T = .62, k = this.t / T, th = q.th0 + (1.02 - q.th0) * (k < 1 ? sm(k) * .5 + k * .5 : 1), x = p.x + p.ax * q.a + q.f[0] * sin(th) * R, z = p.z + p.az * q.a + q.f[1] * sin(th) * R, y = p.y - cos(th) * R, j = this.t < .12 ? ease(dt, 26) : 1;
      m.x += (x - m.x) * j; m.z += (z - m.z) * j; m.y += (y - m.y) * j; m.rx = -th; m.k = cl(k); m.speed = 4; m.ry = atan2(q.f[0], q.f[1]); this.vx = q.f[0] * 6; this.vz = q.f[1] * 6;
    const j2 = this.want > 0 && k > .45; if (j2 || k >= 1) { const v = max(7.0, min(9, q.v)) + (j2 ? .7 : 0); this.want = 0; m.y += .15; this.done({ air: 1 }); this.vx = q.f[0] * v; this.vz = q.f[1] * v; this.vy = 4.9 + (j2 ? .6 : 0); this.off = .30; this.from = { x: m.x, y: m.y, z: m.z }; this.W.on?.('jump', this); if (j2) this.move('swing off', true, .10); this.reach_(); }
  }
  // after a swing or a wall jump: a little more or less push, so that it comes down on something
  reach_() { const sp = this.speed, ux = this.vx / sp, uz = this.vz / sp; for (const j of [0, .5, 1, 1.5]) for (const q of [1, 1.1, .9, 1.2, .8, 1.3, .7]) { const F = this.flight(ux, uz, sp * q, this.vy + j); if (F) { this.vx *= q; this.vz *= q; this.vy += j; this.gap = F.d; return; } } }

  // ---- a miss is not a fall: something catches you and throws you back
  fallen() { const m = this.me, b = this.safe; this.break_(); this.k *= .35; this.heat = 0; const go = { x: b.x, y: b.y, z: b.z, ry: b.ry }; this.start('caught', 'caught', { x0: m.x, y0: m.y, z0: m.z, vy: this.vy, go }); this.W.on?.('caught', { x: m.x, y: m.y - 1.5, z: m.z, ry: atan2(b.x - m.x, b.z - m.z), back: go }); }
  caught(dt, I) {
    const m = this.me, q = this.q, A = .42, T = .98, t = this.t; if (t < A) { const k = t / A; m.x = q.x0 + this.vx * .10 * sin(k * PI / 2); m.z = q.z0 + this.vz * .10 * sin(k * PI / 2); m.y = q.y0 - 1.5 * sin(k * PI * .72) + .1 * k; m.rx = -.9 * sm(k * 2); m.pivot = .8; m.k = 0; q.x2 = m.x; q.y2 = m.y; q.z2 = m.z; m.speed = 0; return; }
      if (!q.up) { q.up = 1; this.W.on?.('flung', q.go); I.rumble?.(.5, .3, 140); }
    const k = min(1, (t - A) / T), g = q.go, top = max(q.y2, g.y) + 1.9, c = 2 * top - .5 * (q.y2 + g.y); m.x = q.x2 + (g.x - q.x2) * sm(k) * .4 + (g.x - q.x2) * k * .6; m.z = q.z2 + (g.z - q.z2) * sm(k) * .4 + (g.z - q.z2) * k * .6; m.y = (1 - k) ** 2 * q.y2 + 2 * k * (1 - k) * c + k * k * g.y;
      m.rx = -.9 + 2 * PI * sm(k) * 1 + .9 * sm(k); m.pivot = .8; m.k = k; m.ry = wrap(m.ry + wrap(g.ry - m.ry) * ease(dt, 5)); if (k >= 1) { this.done(); m.x = g.x; m.y = g.y; m.z = g.z; m.ry = g.ry; this.vx = this.vz = 0; this.squash = 1; this.W.on?.('land', 5); this.W.on?.('back', g); }
  }
}
// ---- shapes
const inside = (s, x, z, r) => { const a = x - s.x, b = z - s.z; return s.r ? a * a + b * b < (s.r + r) ** 2 : abs(a * s.c - b * s.s) < s.hw + r && abs(a * s.s + b * s.c) < s.hd + r; };
// the face of a box that a place is nearest to
const normal = (s, x, z) => { const a = x - s.x, b = z - s.z; if (s.r) { const l = hypot(a, b) || 1; return [a / l, b / l]; } const lx = a * s.c - b * s.s, lz = a * s.s + b * s.c, ex = abs(lx) - s.hw, ez = abs(lz) - s.hd, X = ex > ez ? sign(lx) : 0, Z = ex > ez ? 0 : sign(lz); return [X * s.c + Z * s.s, -X * s.s + Z * s.c]; };
// where a place is beside a line: how far along, how far to the side, how high the line is there
export function along(b, x, z) { const L = b.L ||= hypot(b.b[0] - b.a[0], b.b[2] - b.a[2]), ux = (b.b[0] - b.a[0]) / L, uz = (b.b[2] - b.a[2]) / L, dx = x - b.a[0], dz = z - b.a[2], s = dx * ux + dz * uz, w = dx * -uz + dz * ux; return { L, ux, uz, s, side: abs(w), sgn: sign(w) || 1, y: b.a[1] + (b.b[1] - b.a[1]) * cl(s / L) }; }
const sagAt = (z, q) => { const t = cl(q.s / q.L); return (z.sag || 0) * 4 * t * (1 - t); };
void exp;
