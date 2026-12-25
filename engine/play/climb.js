// Getting about in high places: climb vines, roots and ledges, swing on hanging vines, pull yourself up, slide down wet slopes, float in pools.
//
//   W.holds = new Holds();                                            what can be held
//   W.holds.wall({ x, z, nx, nz, w, y0, y1, over, lean });            a flat face: its middle at the top, the way it faces, half its width. over: you can get up on
//                                                                     top of it. lean: how far it comes out for every metre down. in: how far in from the edge you end up
//   W.holds.pole({ x, z, r, y0, y1, over });                          a trunk or a pillar to go round
//   W.holds.vine({ x, z, y, len });                                   hangs from y, to swing on
//   W.pads = [{ x, y, z, r }];                                        good places to land: a leap that nearly gets there does
//   W.waterAt = (x, z) => height of the water there, or null
//   W.feet = new Foot(me, W); W.ropes = new Ropes(W);  then each frame W.ropes.update(dt)
//
// Foot is Walk with all of this in it: it takes hold, catches, floats and slides by itself. A deck of kind 'slick' is something to slide down.
// A long fall is never the end: over water you splash, over ground a vine swings you back to where you last stood well.
// What happens is told to W.on: grab, catch, release, mantle, slip, splash, float, stroke, rescue.
import * as THREE from 'three';
import { Walk } from './move.js';
import { wrap } from './camera.js';
import { Geo, random } from '../gfx/geo.js';
import { ACTS, grab, reach } from '../gfx/poses.js';
const { sin, cos, max, min, abs, hypot, atan2, exp, PI, sqrt, sign, floor } = Math, ease = (dt, k) => 1 - exp(-dt * k), clamp = (v, a, b) => max(a, min(b, v)), sm = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
export const HAND = 1.80, OFF = .37; // how high the hands are when hanging, and how far the body stays off a wall

// ---- what can be held
export class Holds {
  constructor() { this.walls = []; this.vines = []; }
  wall(o) { const l = hypot(o.nx, o.nz); this.walls.push(o = { over: true, ...o, nx: o.nx / l, nz: o.nz / l }); o.R = o.w + 1 + (o.lean || 0) * (o.y1 - o.y0); return o; }
  pole(o) { this.walls.push(o = { over: false, ...o, pole: 1 }); o.R = o.r + 1; return o; }
  vine(o) { this.vines.push(o = { lo: 3.4, hi: .9, ...o, i: this.vines.length, wait: 0, p: [0, 0, 0], v: [0, 0, 0], e: [0, 0, 0], ev: [0, 0, 0] }); return o; }
  // where on a face a place is: how far along (to the right as you look at it), how far off it, and the way it faces there
  on(h, x, z, y) { const l = h.lean ? h.lean * max(0, h.y1 - y) : 0, dx = x - h.x - (l ? h.nx * l : 0), dz = z - h.z - (l ? h.nz * l : 0); if (h.pole) { const d = hypot(dx, dz) || 1, a = atan2(dx, dz); return { u: a * h.r, off: d - h.r, nx: dx / d, nz: dz / d, out: 0 }; } const u = dx * h.nz - dz * h.nx; return { u, off: dx * h.nx + dz * h.nz, nx: h.nx, nz: h.nz, out: max(0, abs(u) - h.w) }; }
  at(h, u, off, y) { if (h.lean) off += h.lean * max(0, h.y1 - y); if (h.pole) { const a = u / h.r; return { x: h.x + sin(a) * (h.r + off), z: h.z + cos(a) * (h.r + off), nx: sin(a), nz: cos(a) }; } return { x: h.x + h.nz * u + h.nx * off, z: h.z - h.nx * u + h.nz * off, nx: h.nx, nz: h.nz }; }
  // the nearest face within reach of a body with its feet at y
  near(x, y, z, r = .7) { let b = null, bd = r; for (const h of this.walls) { if (h.off || y + 1.5 < h.y0 || y + .5 > h.y1 || abs(x - h.x) > h.R || abs(z - h.z) > h.R) continue; const q = this.on(h, x, z, y); if (q.off < -.3 || q.out > .25) continue; if (q.off + q.out < bd) { bd = q.off + q.out; b = { h, ...q }; } } return b; }
}

// ---- on foot, with everything a body does between footsteps
export class Foot extends Walk {
  constructor(me, W, o = {}) { super(me, W, { jump: 5.5, g: 13.5, run: 4.5, sprint: 6.7, accel: 10, ...o }); this.climber = new Climber(me, W, this); this.swinger = new Swinger(me, W, this); this.slider = new Slider(me, W, this); this.good = []; this.tick = 0; this.free = 0; this.fling = 0; this.push = 0; this.peak = me.y; W.pads ||= []; }
  // o: keep going with a speed, in the air or not
  enter() { const c = this.carry; super.enter(); this.me.act = ''; this.me.pivot = 0; this.afloat = false; if (c) { this.vx = c.vx; this.vy = c.vy; this.vz = c.vz; this.ground = !c.air; this.coyote = 0; if (c.air) this.me.snap = true; this.fling = c.fling ? 1 : 0; this.carry = null; } this.peak = this.me.y; }
  leave() { this.me.act = ''; this.me.pivot = 0; this.me.rx = this.me.rz = 0; this.script = null; this.afloat = false; }
  // the way the stick points, over the ground
  wish(I, cam) { const v = I.move, y = cam.yaw; return [v.x * cos(y) + v.y * sin(y), -v.x * sin(y) + v.y * cos(y), min(1, hypot(v.x, v.y))]; }
  frame(dt, k = 14) { const m = this.me; return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: m.speed, fast: max(0, (m.speed - 5) / 3), slope: 0 }; }
  update(dt, I, cam) {
    const m = this.me, W = this.W, S = W.space, H = W.holds; if (this.script) return this.play(dt); this.free = max(0, this.free - dt); for (const v of H.vines) v.wait = max(0, v.wait - dt); const top = W.waterAt?.(m.x, m.z) ?? -1e3; if (this.afloat) return this.float(dt, I, cam, top);
    const ox = m.x, oz = m.z, was = [this.vx, this.vz], up = this.ground, [wx, wz, mag] = this.wish(I, cam), deep = top - m.y; super.update(dt, I, cam);
    // thrown off a vine or a slide you keep most of your speed in the air
    if (this.fling > 0) { if (this.ground) this.fling = 0; else { const w = this.wish(I, cam), k = w[2] < .2 ? .45 : w[0] * was[0] + w[1] * was[1] < 0 ? .1 : .80; this.vx += (was[0] - this.vx) * k; this.vz += (was[1] - this.vz) * k; if (this.vy < 1) for (const p of W.pads) if (hypot(p.x - m.x, p.z - m.z) < p.r * .95 && m.y > p.y - .1 && m.y < p.y + 5) { const b = exp(-dt * (I.assist ? 5 : 3.2)); this.vx *= b; this.vz *= b; } } } // (over a good place to land you slow down)
    // ground too steep to stand on: no way up, and it eases you down
    if (this.ground && !m.busy) { const h = S.height(m.x, m.z); if (abs(S.floor(m.x, m.z, m.y) - h) < .02) { const e = .45, gx = (S.height(m.x + e, m.z) - S.height(m.x - e, m.z)) / (2 * e), gz = (S.height(m.x, m.z + e) - S.height(m.x, m.z - e)) / (2 * e), g = hypot(gx, gz); if (g > .95) { const k = sm((g - .95) / .35), ux = gx / g, uz = gz / g, d = (m.x - ox) * ux + (m.z - oz) * uz; m.x -= ux * (max(0, d) + dt * 2.6) * k; m.z -= uz * (max(0, d) + dt * 2.6) * k; this.steep = k; } else this.steep = 0; } else this.steep = 0; }
    // wading slows you, and past the chest you float
    if (deep > .3 && this.ground) { const k = 1 - .42 * sm((deep - .3) / .8); m.x = ox + (m.x - ox) * k; m.z = oz + (m.z - oz) * k; } if (top - S.floor(m.x, m.z, m.y) > 1.12 && m.y < top - (this.ground ? 1.0 : 1.05)) { const v = -this.vy; this.afloat = true; this.pitch = .3; m.act = 'dive'; m.pivot = .95; m.busy = false; W.on('splash', { x: m.x, y: top, z: m.z, k: clamp(v / 11, .12, 1.2) }); if (v > 4) I.rumble(min(1, v / 14), .3, 140); this.vy = 0; this.ground = true; this.fling = 0; return this.frame(dt); }
    if (m.busy) return this.frame(dt); const push = mag > .3, dx = push ? wx / mag : sin(m.ry), dz = push ? wz / mag : cos(m.ry);
    // take hold: of a vine in the air, of a face you walk or fly into
    if (!this.ground && this.vy < 5) { const v = this.reachVine(I.assist ? 1.7 : 1.35); if (v) { this.swinger.take(v, [this.vx, this.vy, this.vz]); W.board(this.swinger, true); return this.frame(dt); } }
    if (this.free <= 0) { const q = H.near(m.x, m.y, m.z, this.ground ? .68 : .95); if (q) { const into = -(dx * q.nx + dz * q.nz); if (push && into > (this.ground ? .5 : .1) && mag > .35 || !this.ground && -(this.vx * q.nx + this.vz * q.nz) > 1.2) { this.climber.take(q); W.board(this.climber, true); return this.frame(dt); } } }
    // pull yourself up on a ledge: in the air if your hands can reach it, or from a step's height by walking on
    this.push = push && this.ground && hypot(m.x - ox, m.z - oz) < mag * 2.2 * dt ? this.push + dt : 0; if ((!this.ground && this.vy < 3.6 || this.push > .16) && (push || !this.ground)) { const l = this.ledge(dx, dz, this.ground ? 1.2 : 2.2, this.ground ? .42 : .38); if (l) { this.mantle(l); return this.frame(dt); } }
    if (this.ground && S.under === 'slick' && !this.steep) { this.slider.take(this.vx, this.vz); W.board(this.slider, true); return this.frame(dt); }
    this.keepSafe(dt, up); return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: m.speed, fast: max(0, (max(m.speed, this.fling ? hypot(this.vx, this.vz) : 0) - 5) / 3), slope: 0 };
  }
  // the vine your hands can reach, if there is one
  reachVine(r) { const m = this.me, y = m.y + HAND; let b = null, bd = r; for (const v of this.W.holds.vines) { if (v.off || v.held || v.wait > 0 || y > v.y - 2.4 || y < v.y - v.len + .15) continue; const k = (v.y - y) / v.len, d = min(hypot(v.x + v.p[0] * k - m.x, v.z + v.p[2] * k - m.z), hypot(v.x - m.x, v.z - m.z)); if (d < bd) { bd = d; b = v; } } return b; }
  // the edge of something to stand on, ahead of you and within reach
  ledge(dx, dz, hi, lo) { const m = this.me, S = this.W.space; for (const d of [.5, .85]) { const x = m.x + dx * d, z = m.z + dz * d, h = S.floor(x, z, m.y + hi, 0); if (h - m.y < lo || h - m.y > hi) continue; if (abs(h - S.height(x, z)) < .02) { const e = .5, g = hypot(S.height(x + e, z) - S.height(x - e, z), S.height(x, z + e) - S.height(x, z - e)); if (g > .85) continue; } const p = { x: x + dx * .22, z: z + dz * .22 }; if (S.floor(p.x, p.z, h, .2) < h - .3 || S.push(p, .16, h, 1.5) > .02) continue; return { x: p.x, z: p.z, y: h, ex: m.x + dx * (d - .22), ez: m.z + dz * (d - .22), dx, dz }; } return null; }
  mantle(l) { const m = this.me, up = l.y - m.y; this.script = { kind: 'up', t: 0, T: .22 + .17 * max(.4, up), a: [m.x, m.y, m.z], b: [l.x, l.y, l.z], l, ry: atan2(l.dx, l.dz) }; m.act = 'mantle'; m.grip = null; m.air = 0; this.fling = 0; this.W.on('mantle', { x: l.ex, y: l.y, z: l.ez, k: up }); this.W.input.rumble(.2, .35, 70); }
  // a vine takes you back to where you last stood
  rescue() { const m = this.me, q = this.good.at(-1) || { x: this.W.def.start[0], z: this.W.def.start[1], y: this.W.space.floor(this.W.def.start[0], this.W.def.start[1]) }; this.script = { kind: 'back', t: 0, T: 1.15 + min(.9, hypot(q.x - m.x, q.y - m.y, q.z - m.z) * .03), a: [m.x, m.y, m.z], b: [q.x, q.y, q.z], ry: q.ry ?? m.ry }; m.act = 'hang'; m.kick = 0; this.W.on('rescue', q); this.W.input.rumble(.5, .6, 200); }
  play(dt) {
    const s = this.script, m = this.me; s.t += dt; const k = min(1, s.t / s.T); m.speed = 0; if (s.kind === 'up') { const y = sm(k * 1.45), f = sm((k - .38) / .62); m.x = s.a[0] + (s.b[0] - s.a[0]) * f; m.z = s.a[2] + (s.b[2] - s.a[2]) * f; m.y = s.a[1] + (s.b[1] - s.a[1]) * y; m.ry = wrap(m.ry + wrap(s.ry - m.ry) * ease(dt, 16)); m.air = 0; m.k = k; m.grip = local(m, [[s.l.ex, s.l.y + .02, s.l.ez, .20], [s.l.ex, s.l.y + .02, s.l.ez, -.20]]); }
    else { const u = sm(k), up = 4.6 * sin(PI * u) * .7, sw = sin(k * PI * 2) * .35; m.x = s.a[0] + (s.b[0] - s.a[0]) * u; m.z = s.a[2] + (s.b[2] - s.a[2]) * u; m.y = s.a[1] + (s.b[1] - s.a[1]) * u + up; m.kick = sw; m.rx = sw * .5 * (1 - k); m.pivot = HAND; m.ry = wrap(m.ry + wrap(s.ry - m.ry) * ease(dt, 3)); this.hung = k < .93 ? { x: m.x, y: m.y + HAND, z: m.z } : null; }
    if (k >= 1) { this.script = null; this.hung = null; m.act = ''; m.pivot = 0; m.rx = 0; m.grip = null; this.vy = 0; this.ground = true; this.peak = m.y; const v = s.kind === 'up' ? 2.6 : 0; this.vx = sin(s.ry) * v; this.vz = cos(s.ry) * v; this.free = .1; if (s.kind === 'back') this.W.on('land', 3); } return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: s.kind === 'back' ? 3 : 1.2, fast: 0, slope: 0 };
  }
  // remember good footing, and know when a fall has gone on for too long
  keepSafe(dt, was) {
    const m = this.me, S = this.W.space; if (this.ground) { this.peak = m.y; if (!was) this.tick = 0; if ((this.tick -= dt) < 0) { this.tick = .3; if (!this.steep && S.under !== 'slick' && [[.7, 0], [-.7, 0], [0, .7], [0, -.7]].every(([a, b]) => abs(S.floor(m.x + a, m.z + b, m.y) - m.y) < .55)) { this.good.push({ x: m.x, y: m.y, z: m.z, ry: m.ry }); if (this.good.length > 4) this.good.shift(); } } return; }
    this.peak = max(this.peak, m.y); if (this.vy > -7) return; const f = S.floor(m.x, m.z, m.y), w = this.W.waterAt?.(m.x, m.z) ?? -1e3; if (w - f > .9 || this.peak - f < 7.6 || m.y > (this.good.at(-1)?.y ?? this.peak) - 4.5) return; this.rescue(); // (not while there is still something to catch)
  }
  // at the top of deep water: a soft stroke, faster with a push, and a leap that gets you to a ledge or a vine
  float(dt, I, cam, top) {
    const m = this.me, W = this.W, S = W.space, [wx, wz, mag] = this.wish(I, cam), run = I.held('run') && mag > .1, sp0 = run ? 4.3 : 2.7, w = W.flowAt?.(m.x, m.z) || [0, 0], pulse = 1 + .16 * sin(m.phase * 2); this.vx += (wx * sp0 * pulse - this.vx) * ease(dt, 2.6); this.vz += (wz * sp0 * pulse - this.vz) * ease(dt, 2.6); const ox = m.x, oz = m.z; m.x += (this.vx + w[0]) * dt; m.z += (this.vz + w[1]) * dt; S.push(m, .4, top - .6, .9, 0); const h = hypot(m.x - ox, m.z - oz) / max(dt, 1e-4), sp = hypot(this.vx, this.vz);
    m.y += (top - (sp > .8 ? .26 : .40) + .03 * sin(m.phase * .7) - .95 - m.y) * ease(dt, 7); if (sp > .25) { const d = wrap(atan2(this.vx, this.vz) - m.ry); m.ry = wrap(m.ry + d * min(1, sp) * ease(dt, 5)); m.rz += (clamp(-d * .9, -.6, .6) - m.rz) * ease(dt, 4); } else m.rz += -m.rz * ease(dt, 3); this.pitch += ((sp > .5 ? min(1.25, .3 + sp * .40) : .10) - this.pitch) * ease(dt, 3.6); m.rx = this.pitch; m.pivot = .95; m.act = 'dive'; m.out = true; m.tread = (m.tread ?? 1) + (clamp(1.35 - sp * .95, 0, 1) - (m.tread ?? 1)) * ease(dt, 4); m.k = min(1, sp / 3); m.speed = sp; m.air = 0;
    const ph = m.phase; m.phase += dt * (sp < .4 ? 3.2 : 2 + sp * 1.7); if (floor(ph / (2 * PI)) !== floor(m.phase / (2 * PI)) && sp > .8) W.on('stroke', { x: m.x, y: top, z: m.z, k: min(1, sp / 4) }); this.peak = m.y;
    const out = () => { this.afloat = false; m.act = ''; m.pivot = 0; m.rx = m.rz = 0; }, dx = mag > .3 ? wx / mag : sin(m.ry), dz = mag > .3 ? wz / mag : cos(m.ry); if (I.pressed('jump')) { out(); m.y = top - 1.0; this.vy = 5.0; this.ground = false; m.snap = true; this.coyote = 0; W.on('splash', { x: m.x, y: top, z: m.z, k: .3 }); return this.frame(dt); }
    const bed = S.floor(m.x, m.z, top - .5, .4); if (top - bed < 1.0) { out(); m.y = max(m.y, bed); this.ground = true; this.vy = 0; W.on('surface', m); return this.frame(dt); } if (mag > .3) { const q = W.holds.near(m.x, top - 1.1, m.z, .75); if (q && -(dx * q.nx + dz * q.nz) > .4) { out(); m.y = top - 1.0; this.climber.take(q); W.board(this.climber, true); return this.frame(dt); } const l = this.ledge(dx, dz, 1.9, .6); if (l && h < 1.4) { out(); this.mantle(l); } } return this.frame(dt);
  }
}
// places in the world, given to a body as its own: [x, y, z, how far to its left]
const local = (m, L) => { const s = sin(m.ry), c = cos(m.ry); return L.map(([x, y, z, side]) => { const dx = x - m.x + c * side, dz = z - m.z - s * side; return [dx * c - dz * s, y - m.y, dx * s + dz * c]; }); };

// ---- hand over hand
const LIMB = [[-.23, 1.66], [.23, 1.66], [-.16, .24], [.16, .24]]; // left hand, right hand, left foot, right foot: along the face and up from the feet
export class Climber {
  scheme = 'climb'; get camera() { return { dist: 4.8, up: 1.30, side: .30, high: 1.2, low: -.9 }; }
  constructor(me, W, foot) { this.me = me; this.W = W; this.foot = foot; this.R = random(5); }
  take(q) { const m = this.me; this.h = q.h; this.u = q.u; this.y = m.y; this.vu = this.vy = 0; this.ph = 0; this.half = 0; this.old = 0; this.in = 0; this.x0 = m.x; this.z0 = m.z; this.L = LIMB.map(([a, b], i) => { const p = this.spot(i, 0, 0); return { a: p, b: p, k: 1 }; }); }
  // a hold for one limb, a little ahead of the way you go
  spot(i, lu, ly) { const [a, b] = LIMB[i], h = this.h; let u = this.u + a + lu + this.R(-.04, .04), y = this.y + b + ly + this.R(-.04, .04); if (h.pole) u = this.u + a * .8 + lu; else u = clamp(u, -h.w + .02, h.w - .02); y = min(y, h.y1 + (h.over ? .02 : -.05)); if (h.rung) y = Math.round(y / h.rung) * h.rung; const p = this.W.holds.at(h, u, i < 2 ? .05 : .11, y - (h.lean ? .0 : 0)); return [p.x, y, p.z]; }
  enter() { const m = this.me; m.act = 'climb'; m.speed = 0; m.air = 0; m.turn = 0; m.snap = false; this.W.on('grab', { x: m.x, y: m.y + 1.6, z: m.z, k: 1 }); this.W.input.rumble(.25, .3, 60); }
  leave() { const m = this.me; m.act = ''; m.grip = null; m.rx = 0; }
  // off the face: v along it, out from it, up
  drop(along, out, up, wait = .32) { const f = this.foot, p = this.W.holds.at(this.h, this.u, OFF, this.y); f.carry = { vx: p.nz * along + p.nx * out, vz: -p.nx * along + p.nz * out, vy: up, air: 1 }; f.free = wait; this.W.board(f, true); }
  update(dt, I, cam) {
    const m = this.me, W = this.W, S = W.space, h = this.h, H = W.holds, mv = I.move, q = H.at(h, this.u, OFF, this.y); this.old += dt; const right = [cos(cam.yaw), -sin(cam.yaw)], face = right[0] * q.nz - right[1] * q.nx, su = mv.x * (abs(face) > .25 ? sign(face) : 1), sy = -mv.y, mag = min(1, hypot(su, sy)), run = I.held('run') ? 1.5 : 1, beat = .55 + .75 * abs(sin(this.ph * PI));
    this.vu += (su * 1.9 * run * beat - this.vu) * ease(dt, 11); this.vy += (sy * (sy > 0 ? 2.45 : 2.9) * run * beat - this.vy) * ease(dt, 11); if (mag < .1 && hypot(this.vu, this.vy) < .05) this.vu = this.vy = 0; this.u += this.vu * dt; this.y += this.vy * dt; if (h.pole) this.u = wrap(this.u / h.r) * h.r; else this.u = clamp(this.u, -h.w + .1, h.w - .1);
    // each half beat the other hand and foot let go and reach on
    const go = hypot(this.vu, this.vy); this.ph += go * dt / .50; if (floor(this.ph) !== this.half) { this.half = floor(this.ph); const s = this.half & 1, l = go || 1; for (const i of s ? [0, 3] : [1, 2]) this.L[i] = { a: this.L[i].b, b: this.spot(i, this.vu / l * .30, this.vy / l * .30), k: 0 }; W.on('grab', { x: q.x, y: this.y + 1.7, z: q.z, k: .35, ry: m.ry }); }
    for (const l of this.L) l.k = min(1, l.k + dt * (2.2 + go * 2.6)); const p = H.at(h, this.u, OFF, this.y); this.in = min(1, this.in + dt * 7); const e = sm(this.in); m.x = this.x0 + (p.x - this.x0) * e; m.z = this.z0 + (p.z - this.z0) * e; m.y = this.y; m.ry = wrap(m.ry + wrap(atan2(-p.nx, -p.nz) - m.ry) * ease(dt, 14)); m.grip = local(m, this.L.map(l => { const k = sm(l.k), o = sin(PI * k) * .10; return [l.a[0] + (l.b[0] - l.a[0]) * k + p.nx * o, l.a[1] + (l.b[1] - l.a[1]) * k + o * .5, l.a[2] + (l.b[2] - l.a[2]) * k + p.nz * o, 0]; })); m.k = go; m.lean = 0; m.rx = h.lean ? Math.atan(h.lean) * .7 : 0; m.sway = this.vu; m.climbUp = this.vy;
    // the top, the bottom, and leaving
    if (this.y + 1.42 > h.y1 && h.over) { if (this.vy > .1 || this.y + 1.3 > h.y1) { const n = h.in || .95, l = !h.in && this.foot.ledge(-p.nx, -p.nz, 2.4, .3) || { x: p.x - p.nx * n, z: p.z - p.nz * n, y: S.floor(p.x - p.nx * n, p.z - p.nz * n, h.y1 + .6), ex: p.x - p.nx * OFF, ez: p.z - p.nz * OFF, dx: -p.nx, dz: -p.nz }; const f = this.foot; f.free = .3; W.board(f, true); f.mantle(l); return f.frame(dt); } } else if (this.y + 2.0 > h.y1 && !h.over) { this.y = h.y1 - 2.0; this.vy = min(0, this.vy); }
    const f0 = S.floor(m.x, m.z, this.y + .1, .25); if (this.y < f0 + .04 && this.vy <= 0 && this.old > .25) { this.y = m.y = f0; const f = this.foot; f.free = sy < -.3 || go < .1 ? .5 : .1; if (sy < -.2 || this.old > .8) { W.board(f, true); return f.frame(dt); } } if (this.y < h.y0 - .35 && this.vy < 0) { this.drop(0, .6, -.5, .6); return this.foot.frame(dt); }
    if (this.y < f0) this.y = f0; const wt = W.waterAt?.(m.x, m.z) ?? -1e3; if (wt - 1.35 > this.y && this.vy < 0) { this.drop(0, 1.2, 0, .7); return this.foot.frame(dt); }
    if (I.pressed('jump')) { W.on('jump', this); I.rumble(.2, .3, 60); if (mv.y < -.45 && abs(su) < .5 && this.y + 2.6 < h.y1) { this.vy = 7.5; this.ph += .5; m.hop = 1; } else if (abs(su) > .4) this.drop(su * 4.9, 1.0, 4.6, .26); else { m.ry = atan2(p.nx, p.nz); this.drop(0, 4.6, 5.0, .45); } if (W.mover !== this) return this.foot.frame(dt); }
    if (I.pressed('use')) { I.eat?.('use'); this.drop(0, .9, 0, .7); } return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: go * .5, fast: 0, slope: 0 };
  }
}

// ---- on a hanging vine: a real pendulum. Holding the stick pumps it; the higher you let go, the further you fly
const G = 19;
export class Swinger {
  scheme = 'swing'; get camera() { return { dist: 6.0, up: 1.35, side: .15, high: 1.1, low: -.7, wide: 12 }; }
  constructor(me, W, foot) { this.me = me; this.W = W; this.foot = foot; this.t = 0; this.v = [0, 0, 0]; this.p = [0, 0, 0]; }
  take(vine, v) { const m = this.me, y = vine.y - (m.y + HAND); this.vine = vine; this.L = max(2.2, y); this.goal = clamp(y, vine.len - vine.lo, vine.len - vine.hi); this.p = [m.x - vine.x, -y, m.z - vine.z]; const h = hypot(v[0], v[2]), k = h > .5 ? max(1.12, 4.2 / h) : 1; this.v = [v[0] * k, v[1], v[2] * k]; this.dir = h > .5 ? [v[0] / h, v[2] / h] : [sin(m.ry), cos(m.ry)]; this.t = 0; this.kick = 0; vine.held = true; }
  enter() { const m = this.me; m.act = 'hang'; m.speed = 0; m.turn = 0; m.pivot = HAND; m.snap = false; this.W.on('catch', { x: m.x, y: m.y + HAND, z: m.z, vine: this.vine }); this.W.input.rumble(.45, .35, 110); }
  leave() { const m = this.me; m.act = ''; m.pivot = 0; m.rx = m.rz = 0; if (this.vine) { this.vine.held = false; this.vine.wait = .9; } }
  update(dt, I, cam) {
    const m = this.me, W = this.W, V = this.vine, p = this.p, v = this.v, [wx, wz, mag] = this.foot.wish(I, cam); this.t += dt; this.L += (this.goal - this.L) * ease(dt, 3); const n = Math.ceil(dt * 120), h = dt / n; let pump = 0;
    for (let i = 0; i < n; i++) { const top = G * this.L * (1 - cos(1.22)), E = .5 * (v[0] ** 2 + v[1] ** 2 + v[2] ** 2) + G * (p[1] + this.L); if (mag > .25) { const hard = I.held('run') ? 1.3 : 1, a = v[0] * wx + v[2] * wz, s = a >= -.05 ? 1 : -1, full = E < top ? 1 : 0; pump = s * mag; v[0] += wx * s * (s > 0 ? 5.4 : 4.2) * hard * full * h; v[2] += wz * s * (s > 0 ? 5.4 : 4.2) * hard * full * h; const l = mag || 1, ux = wx / l, uz = wz / l, side = v[0] * uz - v[2] * ux; v[0] -= uz * side * h * 1.1; v[2] += ux * side * h * 1.1; } v[1] -= G * h; for (let e = 0; e < 3; e++) p[e] += v[e] * h; const l = hypot(...p) || 1, r = (v[0] * p[0] + v[1] * p[1] + v[2] * p[2]) / l; for (let e = 0; e < 3; e++) { v[e] = (v[e] - p[e] / l * r) * (1 - .035 * h); p[e] *= this.L / l; } }
    const x = V.x + p[0], y = V.y + p[1], z = V.z + p[2], sp = hypot(...v), hs = hypot(v[0], v[2]); m.x = x; m.y = y - HAND; m.z = z; for (let e = 0; e < 3; e++) V.p[e] = p[e] * (V.len / this.L); V.grip = this.L; V.gp = p; V.gv = v;
    // face the way of the swing, and trail it with the legs
    if (mag > .25) { const w = atan2(wx, wz); m.ry = wrap(m.ry + wrap(w - m.ry) * ease(dt, 5)); } else if (hs > 2.5 && v[0] * sin(m.ry) + v[2] * cos(m.ry) > 0) m.ry = wrap(m.ry + wrap(atan2(v[0], v[2]) - m.ry) * ease(dt, 3)); const s = sin(m.ry), c = cos(m.ry), f = p[0] * s + p[2] * c, l = p[0] * c - p[2] * s, fw = v[0] * s + v[2] * c; m.rx = -atan2(f, -p[1]) * .92; m.rz = atan2(l, -p[1]) * .92; m.pivot = HAND; this.kick += (clamp(fw * .13 + pump * .35, -1, 1) - this.kick) * ease(dt, 6); m.kick = this.kick; m.act = 'hang'; m.speed = 0; m.k = sp;
    const wsh = abs(fw) > 4 && sign(fw) !== this.ws; if (wsh) { this.ws = sign(fw); W.on('rush', { k: min(1, sp / 9), x, y, z }); }
    // things in the way, and the ground
    const q = { x: m.x, z: m.z }; if (W.space.push(q, .3, m.y + .2, 1.5) > 0) { const S = W.space, vn = v[0] * S.nx + v[2] * S.nz; if (vn < 0) { v[0] -= vn * 1.3 * S.nx; v[2] -= vn * 1.3 * S.nz; if (vn < -3) W.on('bump', -vn); } p[0] += (q.x - m.x) * .5; p[2] += (q.z - m.z) * .5; } const fl = W.space.floor(m.x, m.z, m.y + .4, .2); if (fl > m.y + .05 && this.t > .3) { m.y = fl; this.off(v[0] * .8, 0, v[2] * .8, 0); return this.foot.frame(dt); }
    if (I.pressed('jump')) { this.leap(I, wx, wz, mag); return this.foot.frame(dt); } if (I.pressed('use')) { I.eat?.('use'); this.off(v[0] * .6, v[1] * .5, v[2] * .6, 1); return this.foot.frame(dt); }
    return { x: m.x, y: m.y, z: m.z, ry: hs > 2 && mag < .2 ? m.ry : m.ry, speed: min(4, sp * .5), fast: max(0, (sp - 5) / 6), slope: 0 };
  }
  off(vx, vy, vz, air) { this.foot.carry = { vx, vy, vz, air, fling: air }; this.foot.free = .15; this.W.board(this.foot, true); }
  // let go: a little lift, and if it was going to be close, it is close enough
  leap(I, wx, wz, mag) {
    const v = this.v, m = this.me, k = 1.10; let x = v[0] * k, z = v[2] * k, y = max(v[1], -1) * .95 + 3.1; if (mag > .3) { x += wx * .9; z += wz * .9; } const h = hypot(x, z); if (h > 1.6 || mag > .4) { const dx = h > 1.6 ? x / h : wx / mag, dz = h > 1.6 ? z / h : wz / mag; let best = null, bs = 1e9; const g = this.foot.o.g, tries = [...this.W.pads.map(p => ({ x: p.x, z: p.z, y: p.y, r: p.r })), ...this.W.holds.vines.filter(q => q !== this.vine && !q.off && !q.held).map(q => ({ x: q.x, z: q.z, y: q.y - q.len + 1.5 - HAND + .9, r: .8 }))];
      for (const t of tries) { const ex = t.x - m.x, ez = t.z - m.z, d = hypot(ex, ez), a = (ex * dx + ez * dz) / (d || 1); if (d < .5 || d > 15 || a < (d < 3 ? .3 : .80)) continue; const D = y * y + 2 * g * (m.y - t.y); if (D < 0) continue; const T = (y + sqrt(D)) / g, need = max(0, d - t.r * .5) / T, q = need / max(2.5, h); if (q > (I.assist ? 1.9 : 1.55) || q < (d < 5 ? .12 : .5)) continue; const sc = d * .12 + abs(1 - q) * 3 + (1 - a) * 8; if (sc < bs) { bs = sc; best = { ex: ex / d, ez: ez / d, need: d / T }; } }
      if (best) { const w = I.assist ? 1 : .85; x += (best.ex * best.need - x) * w; z += (best.ez * best.need - z) * w; } }
    this.W.on('release', { k: min(1, hypot(x, z) / 9), x: m.x, y: m.y, z: m.z }); I.rumble(.2, .5, 80); m.ry = h > .5 ? atan2(x, z) : m.ry; this.off(x, y, z, 1);
  }
}

// ---- down a wet slope on your back
export class Slider {
  scheme = 'walk'; get camera() { return { dist: 5.2, up: 1.05, side: 0, lazy: 1.6, rest: .22, wide: 14 }; }
  constructor(me, W, foot) { this.me = me; this.W = W; this.foot = foot; this.v = [0, 0]; this.off = 0; }
  take(vx, vz) { this.v = [vx, vz]; this.off = 0; this.t = 0; this.w = 0; }
  enter() { const m = this.me; m.act = 'chute'; m.speed = 0; m.air = 0; this.W.on('slip', { on: 1 }); }
  leave() { const m = this.me; m.act = ''; m.rx = m.rz = 0; this.W.on('slip', { on: 0 }); }
  update(dt, I, cam) {
    const m = this.me, S = this.W.space, v = this.v, e = .6, h = (x, z) => S.floor(x, z, m.y + 1.2), gx = (h(m.x + e, m.z) - h(m.x - e, m.z)) / (2 * e), gz = (h(m.x, m.z + e) - h(m.x, m.z - e)) / (2 * e), k = 1 / (1 + gx * gx + gz * gz); this.t += dt; v[0] -= gx * k * 17 * dt; v[1] -= gz * k * 17 * dt; let sp = hypot(...v); const [wx, wz] = this.foot.wish(I, cam), l = sp || 1, fx = v[0] / l, fz = v[1] / l, side = wx * fz - wz * fx; v[0] += fz * side * 7 * dt; v[1] -= fx * side * 7 * dt; const c = this.W.chute?.(m.x, m.z); if (c) { v[0] += c[0] * dt * 16; v[1] += c[1] * dt * 16; } const f = exp(-dt * (.10 + sp * .018)); v[0] *= f; v[1] *= f; sp = hypot(...v);
    m.x += v[0] * dt; m.z += v[1] * dt; if (S.push(m, .35, m.y, 1) > 0) { const vn = v[0] * S.nx + v[1] * S.nz; if (vn < 0) { v[0] -= vn * S.nx; v[1] -= vn * S.nz; } } const y = h(m.x, m.z), under = S.under; m.y += (y - m.y) * ease(dt, 22); if (sp > .4) m.ry = wrap(m.ry + wrap(atan2(v[0], v[1]) - m.ry) * ease(dt, 9)); const s = sin(m.ry), co = cos(m.ry); m.rx += (-Math.atan(gx * s + gz * co) * .9 - m.rx) * ease(dt, 10); m.rz += (Math.atan(gx * co - gz * s) * .6 - side * .18 - m.rz) * ease(dt, 8); m.act = 'chute'; m.k = min(1, sp / 9); m.speed = 0; m.lean2 = side; this.W.on('slide', { x: m.x, y: m.y, z: m.z, vx: v[0], vz: v[1], k: min(1, sp / 9), dt });
    const wt = this.W.waterAt?.(m.x, m.z) ?? -1e3, end = under !== 'slick' || wt > m.y + .5 || sp < .8 && this.t > .6; this.w = end ? this.w + dt : 0; if (I.pressed('jump')) { this.foot.carry = { vx: v[0], vz: v[1], vy: 5.2, air: 1, fling: 1 }; this.W.on('jump', this); this.foot.free = .2; this.W.board(this.foot, true); } else if (this.w > .07) { this.foot.carry = { vx: v[0], vz: v[1], vy: wt > m.y ? 1.5 : 0, air: wt > m.y, fling: wt > m.y }; this.foot.free = .1; this.W.board(this.foot, true); } return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: sp, fast: max(0, (sp - 5) / 5), slope: .06 };
  }
}

// ---- how a body does it
const B = { hips: 1, spine: 2, chest: 3, neck: 4, head: 5, armL: 6, foreL: 7, handL: 8, armR: 9, foreR: 10, handR: 11, thighL: 12, shinL: 13, footL: 14, thighR: 15, shinR: 16, footR: 17 };
Object.assign(ACTS, {
  climb(g, p, t) { const q = p.grip; if (!q) return; const up = clamp((p.climbUp || 0) / 2.5, -1, 1), sw = clamp((p.sway || 0) / 2, -1, 1), a = (q[0][1] - q[1][1]) * .5; g.o[3] = -.05 * sw + (q[2][1] - q[3][1]) * .10; g.o[4] = -.06 + .012 * sin(t * 1.9); g.o[5] = -.03; g.set(B.hips, .10, 0, a * .16); g.set(B.spine, .06, 0, -a * .14 - .08 * sw); g.set(B.chest, -.04, -a * .22, -a * .16); g.set(B.neck, -.16 - .16 * up, -.25 * sw, 0); g.set(B.head, -.20 - .20 * up, -.35 * sw, 0); grab(g, p, 1, q[0][0], q[0][1], q[0][2]); grab(g, p, -1, q[1][0], q[1][1], q[1][2]); reach(g, p, 1, q[2][0] + .02, q[2][1], q[2][2], .42, .5); reach(g, p, -1, q[3][0] - .02, q[3][1], q[3][2], .42, .5); },
  mantle(g, p) { const q = p.grip, k = p.k || 0, c = sin(PI * min(1, k * 1.05)); g.o[4] = -.30 * c; g.o[5] = -.10 * c; g.set(B.hips, .35 * c); g.set(B.spine, .40 * c); g.set(B.chest, .15 * c); g.set(B.head, -.45 * c); g.set(B.thighL, -1.15 * c); g.set(B.shinL, 1.55 * c); g.set(B.thighR, -.25 * c); g.set(B.shinR, .75 * c); g.set(B.footR, .4 * c); if (q && k < .74) { grab(g, p, 1, q[0][0], q[0][1], q[0][2]); grab(g, p, -1, q[1][0], q[1][1], q[1][2]); } },
  hang(g, p, t) { const k = p.kick || 0; g.o[3] = 0; g.o[4] = .02; g.o[5] = -.05 - .05 * k; g.set(B.hips, -.10 - .42 * k); g.set(B.spine, -.04 - .10 * k); g.set(B.chest, -.08); g.set(B.neck, -.10); g.set(B.head, -.10 + .15 * k); g.set(B.thighL, -.62 * max(0, k) + .30 * max(0, -k) - .16, 0, .05); g.set(B.shinL, .26 + .62 * max(0, -k) + .1 * sin(t * 2.3)); g.set(B.footL, .5); g.set(B.thighR, -.82 * max(0, k) + .22 * max(0, -k) - .30, 0, -.03); g.set(B.shinR, .55 + .55 * max(0, -k)); g.set(B.footR, .5); grab(g, p, 1, .02, HAND + .02, .10); grab(g, p, -1, -.02, HAND - .20, .11); },
  chute(g, p, t) { const s = p.lean2 || 0, k = p.k || 0, j = .03 * sin(t * 31) * k; g.o[3] = 0; g.o[4] = .17 - .90 + j; g.o[5] = -.10; g.set(B.hips, -.62, 0, -.12 * s); g.set(B.spine, .22, 0, -.10 * s); g.set(B.chest, .16); g.set(B.head, .16, -.2 * s, 0); g.set(B.thighL, -.98, 0, .14); g.set(B.thighR, -1.10, 0, -.14); g.set(B.shinL, .22 + .1 * sin(t * 7)); g.set(B.shinR, .50); g.set(B.footL, -.15); g.set(B.footR, -.1); g.set(B.armL, -.6 - 1.3 * k, 0, .75 + .25 * s); g.set(B.armR, -.5 - 1.3 * k, 0, -.75 + .25 * s); g.set(B.foreL, -.35 - .2 * sin(t * 9) * k); g.set(B.foreR, -.35 + .2 * sin(t * 9) * k); }
});

// ---- the vines you see: one drawing call. Each is bent through the place it is held and trails a loose end
const BEND = /* glsl */`mat4 I=instanceMatrix; float vt=-p.y; vec3 A=I[0].xyz,C=I[1].xyz,Gp=I[2].xyz,E=I[3].xyz; float tg=I[0].w; vec3 ce,dv; if(vt<tg){ float s=vt/tg; ce=mix(mix(A,C,s),mix(C,Gp,s),s); dv=mix(C-A,Gp-C,s); } else { float s=(vt-tg)/max(1e-3,1.-tg); vec3 K=Gp+normalize(Gp-C)*I[1].w*(1.-tg)*.5; ce=mix(mix(Gp,K,s),mix(K,E,s),s); dv=mix(K-Gp,E-K,s); }
 vec3 D=normalize(dv+vec3(0.,-1e-4,0.)); vec3 X=normalize(cross(D,vec3(.03,0.,1.))),Z=cross(X,D); vec4 w=vec4(ce+X*p.x+Z*p.z,1.); vN=X*n.x+Z*n.z-D*n.y;`;
export class Ropes {
  // o: { geo: a Geo one unit long hanging down from 0 (x and z in metres), look: surface options }
  constructor(W, o = {}) {
    this.W = W; const n = W.holds.vines.length + 1, m = W.R.surface(W.tex, { vine: 1, ...(o.look || {}) }); m.vertexShader = m.vertexShader.replace('vec4 w=M*vec4(p,1.); vN=mat3(M)*n;', BEND); const M = this.mesh = new THREE.InstancedMesh((o.geo || ropeGeo()).geometry(), m, n); M.frustumCulled = false; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); W.R.add(M, { actor: true, mirror: false }); this.t = 0; this.update(.016);
  }
  update(dt) {
    this.t += dt; const a = this.mesh.instanceMatrix.array, L = this.W.holds.vines, t = this.t, d = max(dt, 1e-3); L.forEach((v, i) => {
      const o = i * 16; if (!v.held) { // left alone it swings on by itself, then only stirs in the air
        const k = v.gv; if (k) { const l = v.len, h = min(d, .034); for (const e of [0, 2]) { k[e] = (k[e] - v.p[e] / l * G * h) * exp(-h * 1.0); v.p[e] += k[e] * h; } v.p[1] = -sqrt(max(1, l * l - v.p[0] ** 2 - v.p[2] ** 2)); } else { v.p[0] = .10 * sin(t * .7 + i * 2.1); v.p[2] = .08 * sin(t * .53 + i); v.p[1] = -v.len; } v.g = .62; if (k && hypot(k[0], k[2], v.p[0], v.p[2]) < .25) v.gv = null; } else v.g = clamp(v.grip / v.len, .2, .97);
      const G0 = [v.x + v.p[0] * v.g, v.y + v.p[1] * v.g, v.z + v.p[2] * v.g], vel = v.gv || [0, 0, 0], b = v.held ? .055 : .05, tail = v.len * (1 - v.g), want = [G0[0] + v.p[0] / v.len * tail * .55, G0[1] - tail * .97, G0[2] + v.p[2] / v.len * tail * .55]; if (!v.ready) { v.e = want.slice(); v.ready = 1; } for (let e = 0; e < 3; e++) { v.ev[e] += ((want[e] - v.e[e]) * 46 - v.ev[e] * 7) * min(d, .03); v.e[e] += v.ev[e] * min(d, .03); } const el = hypot(v.e[0] - G0[0], v.e[1] - G0[1], v.e[2] - G0[2]) || 1, ek = el > tail * 1.05 ? tail * 1.05 / el : 1;
      a[o] = v.x; a[o + 1] = v.y; a[o + 2] = v.z; a[o + 3] = v.g; for (let e = 0; e < 3; e++) { a[o + 4 + e] = ([v.x, v.y, v.z][e] + G0[e]) / 2 - vel[e] * b * (e === 1 ? .3 : 1); a[o + 8 + e] = G0[e]; a[o + 12 + e] = G0[e] + (v.e[e] - G0[e]) * ek; } a[o + 7] = v.len; });
    // the one that saves you
    const o = L.length * 16, Q = this.W, h = Q.feet?.hung || Q.two && (Q.who === Q.two ? Q.first : Q.two).kept.feet?.hung; /* (whichever of the two it is) */ if (h) { const A = [h.x, h.y + 13, h.z]; a.set([...A, .8, h.x + 1.2 * sin(t * 3), h.y + 6, h.z, 15, h.x, h.y, h.z, 0, h.x - .3, h.y - 2.6, h.z, 0], o); } else a.fill(0, o, o + 16), a[o + 1] = a[o + 5] = a[o + 9] = a[o + 13] = -99, a[o + 3] = .5; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
// a plain twisted vine, one unit long
export function ropeGeo() { const g = new Geo(4), n = 22; g.set({ l: 'bark', c: [.62, .60, .42], r: -.1 }); for (const k of [0, 1]) g.tube(Array.from({ length: n + 1 }, (_, i) => { const a = i * .9 + k * PI; return [cos(a) * .022, -i / n, sin(a) * .022]; }), .030, 5, { keep: 1, ur: .3 }); return g; }
