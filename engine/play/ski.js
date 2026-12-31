// Skis. Gravity does the pushing, edges do the steering, and the snow says how fast it lets you go.
//
//   W.skis = new Skis(me, W, { high: (x, z) => y, under: (x, z) => 'piste' | 'powder' | 'ice', help: skis => -1..1 })     help: where to lean, for touch
//   W.board(W.skis)                    get on.    W.skis.place(x, z, ry, v)     stand somewhere, or come through at v metres a second
//   on(W, 'pop' | 'air' | 'touch' | 'trick' | 'tumble' | 'knock', ...)          what happened, for sound, snow and the story
//
// One stick is enough. Left and right lean, and the edges take you round. Forward tucks, back turns the skis across and stops. In the air left and right spin, forward is a daffy, back a grab. A press hops.
// Deep snow is slow and soft, a groomed way is quick, ice is quicker and lets go. A fall is a puff of snow and up again. Every number is metres, seconds, radians.
//
// The body is a pose for people.js ('ski'), read from p.sk (see stance), so that others can ski too: Tail, at the end, comes down behind or ahead of somebody along a line.
import { wrap } from './camera.js';
import { len2 } from '../fast.js';
import { ACTS, reach, grab } from '../gfx/poses.js';
import { Geo } from '../gfx/geo.js';
const { sin, cos, max, min, abs, atan2, atan, exp, PI, sign, sqrt, round, ceil } = Math, ease = (dt, k) => 1 - exp(-dt * k), cl = (v, a = 0, b = 1) => max(a, min(b, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); }, G = 10.4;
// how each kind of snow holds you back (standing up and tucked: with speed, and with its square), and how well an edge bites
const SNOW = { piste: { a: .040, b: .0076, ta: .014, tb: .0036, grip: 6.5, turn: 1 }, powder: { a: .125, b: .0086, ta: .090, tb: .0062, grip: 4.2, turn: .86 }, ice: { a: .016, b: .0066, ta: .008, tb: .0034, grip: 1.7, turn: .80 } };
export const stance = () => ({ lean: 0, tuck: 0, brake: 0, crouch: 0, pole: 0, air: 0, daffy: 0, grab: 0, spread: 0, fall: 0, fell: 1, deep: 0, wob: 0, seat: 0, torch: 0 });

export class Skis {
  scheme = 'ski'; camera = { dist: 4.5, up: 1.12, side: 0, lazy: 2.6, rest: .16, wide: 15, fov: 57, low: -.5 }; name = 'skis';
  constructor(me, W, o) { this.me = me; this.W = W; this.o = o; this.x = me.x; this.z = me.z; this.y = me.y; this.ry = me.ry; this.sk = stance(); this.clear(); }
  clear() { this.vx = this.vz = this.vy = this.vyg = 0; this.yb = null; this.ground = true; this.st = 0; this.wait = true; this.airT = 0; this.spin = this.spun = 0; this.fall = 0; this.tuck = 0; this.brake = 0; this.squash = 0; this.carve = 0; this.pitch = this.roll = 0; this.kind = 'piste'; this.did = null; this.free = 0; this.poleT = 0; this.last = ''; this.vb = 0; this.quiet = 0; }
  enter() { const m = this.me; m.act = 'ski'; m.speed = 0; m.busy = false; m.turn = m.lean = m.air = m.squat = 0; m.sk = this.sk; m.snap = true; this.dress(true); this.seat(1); }
  leave() { const m = this.me; m.act = ''; m.rx = m.rz = 0; m.snap = false; m.y = this.o.high(this.x, this.z); this.dress(false); const c = this.W.cam; if (c.mind === this.mind) c.mind = null; }
  dress(on) { wear(this.me, on); }
  place(x, z, ry, v = 0) { this.clear(); this.x = x; this.z = z; this.y = this.o.high(x, z); this.ry = ry; this.vx = sin(ry) * v; this.vz = cos(ry) * v; this.wait = v < .1; Object.assign(this.sk, stance()); this.seat(1); }
  get speed() { return len2(this.vx, this.vz); }
  update(dt, I, cam) {
    const n = max(1, ceil(dt / .0171)), h = dt / n; let sx = I.move.x, sy = I.move.y; const tucks = I.held('run') || sy < -.55; if (I.assist && this.o.help) { const q = this.o.help(this); sx = cl(sx + q * (1 - .75 * abs(sx)), -1, 1); }
    // by touch nobody has to hold anything: whoever has not leaned for a moment goes into a tuck
    this.calmT = abs(I.move.x) > .3 || sy > .2 ? 0 : (this.calmT || 0) + dt; const auto = I.assist && this.calmT > .8 && this.speed > 5; this.sx = sx; this.sy = sy; this.easy = I.assist; this.want = { tuck: tucks || auto ? 1 : 0, brake: max(I.held('brake') ? 1 : 0, sy > .4 && !this.airT ? cl((sy - .3) / .6) : 0), push: sy < -.25 || I.held('run') };
    if (this.wait && (len2(I.move.x, sy) > .25 || I.held('run') || I.pressed('jump'))) this.wait = false; if (this.fall > 0) this.tumble(dt); else { if (I.pressed('jump') && this.ground) this.hop(); if (I.pressed('flip') && !this.ground) this.did = 'spread'; for (let i = 0; i < n && !(this.fall > 0); i++) this.ground ? this.glide(h) : this.fly(h, I); }
    this.seat(dt); this.film(dt, cam); const sp = this.speed; return { x: this.x, y: this.y, z: this.z, ry: sp > 1.2 ? atan2(this.vx, this.vz) : this.ry, speed: sp, fast: cl((sp - 8) / 13, 0, 1.25), slope: cl(this.pitch * .62, -.1, .42) };
  }
  slope(x, z, e = .6) { const H = this.o.high; this.gx = (H(x + e, z) - H(x - e, z)) / (2 * e); this.gz = (H(x, z + e) - H(x, z - e)) / (2 * e); }
  // ---- on the snow
  glide(h) {
    this.slope(this.x, this.z); const q = this.want, K = SNOW[this.kind = this.o.under(this.x, this.z)], { gx, gz } = this, k = G / (1 + gx * gx + gz * gz); if (this.wait) { this.vx = this.vz = 0; this.y = this.o.high(this.x, this.z); this.yb = null; return; }
    this.st += (this.sx - this.st) * ease(h, abs(this.sx) > abs(this.st) ? 6.5 : 9); this.tuck += (q.tuck * (1 - .5 * abs(this.st)) - this.tuck) * ease(h, 5); this.brake += (q.brake - this.brake) * ease(h, 7); let { vx, vz } = this; vx -= gx * k * h; vz -= gz * k * h;
    const sp = len2(vx, vz), st = this.st; let w = st * 2.35 / (1 + sp * .070) * min(1, .35 + sp / 5) * K.turn * (1 - .28 * this.tuck) * (1 + .5 * this.brake); this.ry = wrap(this.ry - w * h); const s = sin(this.ry), c = cos(this.ry); let f = vx * s + vz * c, l = vx * c - vz * s; const l0 = l;
    // the edge turns the way you slide into the way you point: what it takes from the side it mostly gives forward again
    l *= exp(-h * K.grip * (1 - .5 * this.brake)); f = sign(f || 1) * sqrt(f * f + (l0 * l0 - l * l) * .84); const T = this.tuck, sp1 = abs(f), drag = (K.a + (K.ta - K.a) * T) * sp1 + (K.b + (K.tb - K.b) * T) * sp1 * sp1 + abs(st) ** 3 * sp1 * .035; f -= sign(f) * min(sp1, drag * h);
    if (this.brake > .05) { const b = 7.5 * this.brake * h; f -= sign(f) * min(abs(f), b); l -= sign(l) * min(abs(l), b); } if (q.push && sp < 3.6 && !(q.brake > .3)) { f += 3.4 * h; this.poleT += h * 1.5; } else this.poleT = 0;
    // skis held across the slope stay where they are
    if (sp < .5 && !q.push && (abs(-gx * s - gz * c) < .16 || this.brake > .5)) { f *= exp(-h * 9); l *= exp(-h * 9); } this.vx = s * f + c * l; this.vz = c * f - s * l; this.w = w; this.carve = (abs(l0) * .55 + abs(st) * sp * .085) * (this.kind === 'ice' ? .5 : 1) + this.brake * min(1, sp / 5) * 2.6; this.move(h);
    // knees swallow small bumps. Where the ground falls away faster than you do, you fly
    const y = this.o.high(this.x, this.z), v = this.vx * gx + this.vz * gz; if (this.yb === null) { this.yb = y; this.vb = v; } this.vb -= G * h; this.yb += this.vb * h; const up = this.yb - y; if (up <= 0) { this.yb = y; this.vb = v; this.free = 0; } else this.free += h; if (up > .17 && sp > 5) { this.y = this.yb; this.vy = this.vb + (sp > 9 ? .9 : 0); this.off(); } else { this.vyg = v; this.y = y; }
  }
  move(h) {
    this.x += this.vx * h; this.z += this.vz * h; const S = this.W.space; if (S.push(this, .34, this.y, 1.5, .3) > 0) { const nx = S.nx, nz = S.nz, vn = this.vx * nx + this.vz * nz; if (vn < 0) { this.W.on?.('knock', { v: -vn, nx, nz }); if (vn < (this.easy ? -15 : -10.5) && this.quiet <= 0) { this.vx -= vn * 1.5 * nx; this.vz -= vn * 1.5 * nz; this.down(); return; } const b = 1.12; this.vx -= vn * b * nx; this.vz -= vn * b * nz; const d = wrap(atan2(this.vx, this.vz) - this.ry); if (len2(this.vx, this.vz) > 1 && abs(d) < 2) this.ry = wrap(this.ry + d * .6); } }
    this.o.keep?.(this, h);
  }
  hop() { this.wait = false; const sp = this.speed; this.vy = max(0, this.vyg) + 3.5 + min(.9, sp * .04); if (this.free > .02) this.vy = max(this.vy, this.vb + 2.6); this.W.on?.('pop', this); this.off(true); }
  off(hopped) { this.ground = false; this.airT = 0.001; this.spun = 0; this.spin = 0; this.did = null; this.tricks = { daffy: 0, grab: 0, spread: 0 }; this.y0 = this.y; this.top = this.y; this.yb = null; if (!hopped) this.W.on?.('air', this); }
  // ---- in the air
  left() { const y = this.o.high(this.x + this.vx * .25, this.z + this.vz * .25), d = max(0, this.y - y), v = this.vy; return (v + sqrt(max(0, v * v + 2 * G * d))) / G; }
  fly(h, I) {
    this.airT += h; this.vy -= G * .92 * h; this.y += this.vy * h; this.top = max(this.top, this.y); const left = this.left(), end = left < .27, sx = I.move.x, sy = I.move.y; void I;
    // it turns while you lean; near the ground it comes round to the nearest way that can be landed
    if (!end && abs(sx) > .35 && this.airT > .03) this.spin += (-sx * 6.9 - this.spin) * ease(h, 9); else if (!end) this.spin *= exp(-h * 1.2); if (end) { const goal = round(this.spun / PI) * PI, d = goal - this.spun; this.spin = d / max(.07, left) * .9; if (abs(this.spin) > 9) this.spin = 9 * sign(this.spin); } this.spun += this.spin * h; const t = this.tricks, on = !end && this.airT > .05; if (sy < -.5 && on) this.did = 'daffy'; else if (sy > .5 && on) this.did = 'grab'; else if (this.did !== 'spread' || end) this.did = null; if (this.did && !end) t[this.did] += h;
    this.move(h); if (this.fall > 0) return; const y = this.o.high(this.x, this.z); if (this.y <= y) this.land(y);
  }
  land(y) {
    this.slope(this.x, this.z); const v = this.vx * this.gx + this.vz * this.gz, hard = v - this.vy, sp = this.speed, half = round(this.spun / PI), off = abs(this.spun - half * PI), T = this.tricks, air = this.airT; this.y = y; this.ground = true; this.yb = null; this.vyg = v; this.airT = 0; this.did = null; this.kind = this.o.under(this.x, this.z); this.squash = min(1, hard / 8); if (off > 1.0 && air > .5 && sp > 6) { this.down(); return; }
    this.ry = wrap(sp > 2 ? atan2(this.vx, this.vz) : this.ry); this.turnT = half % 2 ? 1 : 0; this.W.on?.('touch', { hard, air, sp }); const names = [], turns = abs(half); if (turns > 0) names.push(['', 'Half turn', 'Three sixty', 'Five forty', 'Seven twenty', 'Nine hundred', 'Ten eighty'][min(6, turns)]); if (T.daffy > .12) names.push('daffy'); if (T.grab > .12) names.push('grab'); if (T.spread > .12) names.push('spread eagle'); if (names.length) { const n = names.join(' and '); this.W.on?.('trick', { name: n[0].toUpperCase() + n.slice(1), air, n: names.length, turns }); }
  }
  // ---- down, and up again
  down() { this.fall = .001; this.sk.fell = this.st < 0 ? -1 : 1; this.ground = true; this.airT = 0; this.did = null; this.W.on?.('tumble', this); }
  tumble(dt) { const T = 1.45; this.fall += dt; const k = this.fall / T; this.slope(this.x, this.z); const a = G / (1 + this.gx ** 2 + this.gz ** 2) * .6; this.vx -= this.gx * a * dt; this.vz -= this.gz * a * dt; const d = exp(-dt * (k < .5 ? 2.2 : 3.2)); this.vx *= d; this.vz *= d; this.quiet = 1; this.move(dt); this.y = this.o.high(this.x, this.z); if (k >= 1) { this.fall = 0; this.st = 0; const l = len2(this.gx, this.gz); this.ry = l > .05 ? atan2(-this.gx, -this.gz) : this.ry; this.vx = sin(this.ry) * 2; this.vz = cos(this.ry) * 2; this.yb = null; this.quiet = .8; } }
  // ---- how it looks
  seat(dt) {
    const m = this.me, s = this.sk, k = q => ease(dt, q), sp = this.speed, fw = this.gx * sin(this.ry) + this.gz * cos(this.ry) || 0, sd = this.gx * cos(this.ry) - this.gz * sin(this.ry) || 0, air = !this.ground; this.quiet = max(0, this.quiet - dt); if (this.turnT > 0) this.turnT = max(0, this.turnT - dt * 1.8); this.squash *= exp(-dt * 5);
    this.pitch += ((air ? cl(-atan(this.vy / max(6, sp)) * .5, -.35, .5) : atan(-fw)) - this.pitch) * k(air ? 2.5 : 14); const lean = air ? 0 : cl((this.w || 0) * sp * .058, -.78, .78) * (this.kind === 'powder' ? .8 : 1); s.lean += (lean - s.lean) * k(8); this.roll += ((air ? 0 : atan(sd) * .30) - this.roll) * k(8);
    s.tuck += ((air ? .25 : this.tuck) - s.tuck) * k(6); s.brake += (this.brake * min(1, sp / 2.5) * (air ? 0 : 1) - s.brake) * k(9); s.crouch += (cl(this.squash * .9 + (air && this.vy > 0 ? .1 : 0)) - s.crouch) * k(this.squash > .2 ? 22 : 7); s.air += ((air ? 1 : 0) - s.air) * k(air ? 9 : 12); s.pole = this.poleT % 1; s.deep += ((this.kind === 'powder' && !air ? 1 : 0) - s.deep) * k(4); s.wob = this.kind === 'ice' && !air ? min(1, sp / 12) : 0; for (const t of ['daffy', 'grab', 'spread']) s[t] += ((this.did === t ? 1 : 0) - s[t]) * k(this.did === t ? 11 : 13); s.fall = this.fall > 0 ? cl(this.fall / 1.45) : 0;
    this.side = s.brake * (this.st < -.1 ? -1 : 1) * 1.15; m.x = this.x; m.y = this.y - .05 * s.deep; m.z = this.z; m.ry = wrap(this.ry + (air ? this.spun : 0) + (this.turnT > 0 ? PI * sm(this.turnT) : 0) - this.side); const c = cos(this.side), q = sin(this.side); m.rx = this.pitch * c - this.roll * q * 0; m.rz = (this.roll + s.lean) * c + this.pitch * q; m.speed = 0; m.phase += dt * 2; this.o.put?.(this, m);
  }
  // the camera: low and close behind, lower and further back the faster it goes, and it leans a little into the turn
  film(dt, cam) {
    const C = this.camera, D = this.W.def.camera?.ski || C, sp = this.speed, calm = cam.constructor.calm, f = cl((sp - 6) / 15), air = this.ground ? 0 : cl(this.airT * 1.6); this.near = (this.near ?? 0) + ((f * 1.5 + air * 1.1) - (this.near ?? 0)) * ease(dt, 1.8); cam.dist = (D.dist ?? C.dist) + (calm ? .7 : this.near); cam.up = (D.up ?? C.up) - (calm ? 0 : .12 * f) + .25 * air; cam.rest = (D.rest ?? C.rest) - (calm ? 0 : .055 * f); this.bank = (this.bank || 0) + ((calm ? 0 : -this.sk.lean * .11) - (this.bank || 0)) * ease(dt, 4); this.mind ||= c => { if (abs(this.bank) > .001) c.rotateZ(this.bank); }; if (!cam.mind) cam.mind = this.mind;
  }
}

// ---- what one wears for it: two skis and two poles, held by the crowd (people.js)
export function gear(W, max_ = 12) {
  const g = new Geo(3), L = 1.62, n = 14; g.set({ l: 'plastic', c: [1, 1, 1], r: -.25 }); g.surf((u, v) => { const z = -.72 + L * u, t = max(0, (z - .52) / .38), b = max(0, (-.60 - z) / .12), w = .050 * (1 - .10 * sin(u * PI)) * (t > .55 ? sqrt(max(.02, 1 - ((t - .55) / .45) ** 2)) : 1) * (1 - .2 * b); const k = round(v * 4), up = k === 1 || k === 2 ? .022 : 0; return [(k === 0 || k === 1 || k === 4 ? 1 : -1) * w, .004 + up + .11 * t * t + .01 * b, z]; }, n, 4, { col: u => u > .80 || u < .07 ? [1.0, .36, .06, 1] : u > .74 || u < .11 ? [.95, .90, .78, 1] : [.05, .20, .36, 1] }); g.set({ l: 'plastic', c: [.05, .05, .06] }); g.push(0, .030, .06).box(.062, .030, .10, .006).pop(); g.push(0, .034, -.12).box(.066, .036, .08, .006).pop(); W.crowd.thing('ski', g.geometry(), W.mat({ side: 2 }), max_ * 2);
  const p = new Geo(2); p.set({ l: 'plastic', c: [.75, .78, .84], r: -.2 }); p.tube([[0, .06, 0], [0, -1.02, 0]], .0085, 5, { keep: 1 }); p.set({ l: 'plastic', c: [.05, .05, .06] }); p.push(0, .02, 0).cyl(.017, .015, .13, 6).pop(); p.push(0, -.94, 0).cyl(.045, .045, .008, 8).pop(); W.crowd.thing('pole', p.geometry(), W.mat({}), max_ * 2);
}
export function wear(m, on, poles = true) { m.items = m.items.filter(i => i.thing !== 'ski' && i.thing !== 'pole'); if (on) { m.items.push({ thing: 'ski', bone: 'footL', at: [.004, -.092, .03] }, { thing: 'ski', bone: 'footR', at: [-.004, -.092, .03] }); if (poles) m.items.push({ thing: 'pole', bone: 'handL', at: [0, -.05, .02], turn: [-.55, 0, .1] }, { thing: 'pole', bone: 'handR', at: [0, -.05, .02], turn: [-.55, 0, -.1] }); } }

// ---- the body: knees that give, hips inside the turn, the chest quiet over them, hands out in front
const hips = 1, spine = 2, chest = 3, neck = 4, head = 5, armL = 6, foreL = 7, handL = 8, armR = 9, foreR = 10, handR = 11;
const blend = (g, b, k, x = 0, y = 0, z = 0) => { b *= 3; g.r[b] += (x - g.r[b]) * k; g.r[b + 1] += (y - g.r[b + 1]) * k; g.r[b + 2] += (z - g.r[b + 2]) * k; };
ACTS.ski = (g, p, t, id) => {
  const s = p.sk; if (!s) return; const drop = p.drop || 0, L = s.lean, T = s.tuck, A = s.air, F = s.fall, B = s.brake, br = sin(t * 2.0 + id) * .012, jit = s.wob * sin(t * 47 + id) * .012; if (F > 0) return fallen(g, p, s, F, t); if (s.seat > .5) return seated(g, p, s, t, id);
  const D = s.daffy, R = s.grab, E = s.spread, sink = .10 + .17 * T + .26 * s.crouch + .10 * abs(L) + .08 * B + .04 * A + .16 * R + .03 * s.deep, fwd = .46 + .62 * T + .30 * s.crouch - .12 * A + .5 * R - .3 * D; g.o[4] = drop - sink + jit; g.o[5] = -.07 - .10 * T - .06 * s.crouch; g.o[3] = -L * .10;
  g.set(hips, fwd * .55, B * .0, -L * .10); g.set(spine, fwd * .52 + br, 0, -L * .42); g.set(chest, fwd * .26, 0, -L * .30);
  // the feet stay flat on the snow while the body leans: the inner knee bends more, the inner ski a little ahead
  const tan = Math.tan(cl(L, -.9, .9)), up = .10 * A + .16 * R; for (const e of [1, -1]) { const w = .105 + .03 * s.deep * 0 + .05 * B + .34 * E, x = e * w, y = .092 - x * tan * .9 + up + (e > 0 ? D : -D) * .02, inn = -e * L > 0 ? abs(L) : 0, z = .02 + .09 * inn + e * D * .42; reach(g, p, e, x - L * .10 * 0, y, z, D * e * -.95 + .10 * A - .22 * E * 0, e * (.02 + .30 * E)); }
  // arms: out in front with the poles behind; tucked they come together under the chin; in the air they find the balance
  const P = s.pole, po = P > 0 ? sin(P * 2 * PI) : 0, a = T * (1 - A), l = .42 - .26 * a + .30 * A + .12 * abs(L); g.set(armL, -.62 - .72 * a + po * .8 - .1 * A, .10, l + L * .20); g.set(armR, -.62 - .72 * a + po * .8 - .1 * A, -.10, -l + L * .20); g.set(foreL, -.80 - .62 * a + po * .3, 0, -.18 - .2 * a); g.set(foreR, -.80 - .62 * a + po * .3, 0, .18 + .2 * a); g.set(handL, .25 + .5 * a, 0, 0); g.set(handR, .25 + .5 * a, 0, 0);
  if (E + D > .02) { const k = max(E, D); blend(g, armL, k, -.35 - D * .5, 0, 1.45); blend(g, armR, k, -.35 + D * .5, 0, -1.45); blend(g, foreL, k, -.25); blend(g, foreR, k, -.25); }
  if (R > .02) { const w = [0, 1, 2, 3, 4, 5].map(i => g.r[armR * 3 + i]); grab(g, p, -1, -.16, .20 + up, .16); for (let i = 0; i < 6; i++) { const q = armR * 3 + i; g.r[q] = w[i] + (g.r[q] - w[i]) * R; } blend(g, armL, R, -.5, 0, 1.6); }
  const pt = g.r[hips * 3] + g.r[spine * 3] + g.r[chest * 3]; g.set(neck, -pt * .42, (p.look || 0) * .4, L * .34); g.set(head, -pt * .40 + .06, (p.look || 0) * .5, L * .34); void foreL;
  // a torch held high in the right hand
  if (s.torch) { g.set(armR, -2.15 + br, 0, -.42 + L * .2); g.set(foreR, -.55, 0, .1); g.set(handR, .3, 0, 0); }
};
// on the chair: thighs level, skis hanging, a hand on the bar
const seated = (g, p, s, t, id) => { const w = sin(t * .9 + id), v = sin(t * 1.17 + id * 2); g.o[4] = (p.drop || 0) - .34; g.set(hips, -.16, 0, 0); g.set(spine, .04 + .01 * w, 0, 0); g.set(chest, .06 + .012 * sin(t * 1.6 + id), 0, 0); for (const e of [1, -1]) { const T = e > 0 ? 12 : 15; g.set(T, -1.28, 0, e * .05); g.set(T + 1, 1.18 + .10 * (e > 0 ? w : v), 0, 0); g.set(T + 2, .30 - .06 * (e > 0 ? w : v), 0, 0); } g.set(armL, -.62, 0, .20); g.set(armR, -.62, 0, -.20); g.set(foreL, -.62, 0, -.2); g.set(foreR, -.62, 0, .2); g.set(neck, -.02, (p.look || 0) * .5, 0); g.set(head, .02 - (p.lookx || 0) + .03 * v, (p.look || 0) * .6, 0); };
const fallen = (g, p, s, k, t) => { const d = s.fell, r = sm(k / .22), u = sm((k - .70) / .30), a = r * (1 - u); g.o[4] = (p.drop || 0) - .66 * a - .14 * u * (1 - u) * 4; g.set(hips, -.9 * a, d * .9 * r * (1 - u), d * 1.15 * a); g.set(spine, .3 * a, 0, -d * .2 * a); g.set(chest, .2 * a); for (const e of [1, -1]) { const T = e > 0 ? 12 : 15; g.set(T, -.9 * a - .2 * (1 - a), 0, e * .28 * a); g.set(T + 1, .9 * a + .35 * (1 - a) + .2 * sin(t * 5 + e) * a); g.set(T + 2, -.1 * a); } g.set(armL, .2 * a - .5 * (1 - a), 0, 1.2 * a + .4); g.set(armR, .2 * a - .5 * (1 - a), 0, -1.2 * a - .4); g.set(foreL, -.6); g.set(foreR, -.6); g.set(neck, .2 * a); g.set(head, .2 * a + .12 * sin(t * 7) * a); };

// ---- somebody else on skis: along a line, s metres down it, in even turns to both sides. o: { line: { at(s, d, out) }, high, wide: how far to the side, long: metres for both turns, put(tail) }
export class Tail {
  constructor(p, o) { this.p = p; this.o = o; this.s = 0; this.v = 0; this.on = false; this.a = {}; this.b = {}; p.sk = stance(); this.d = 0; this.k = 1; this.lost = 0; }
  start(s) { this.s = s; this.v = 0; this.on = true; this.p.act = 'ski'; wear(this.p, true, !this.p.sk.torch); this.lay(.016, true); } stop() { this.on = false; this.p.act = ''; this.p.rx = this.p.rz = 0; wear(this.p, false); }
  // how far to the side it is after s metres
  side(s) { const o = this.o; return o.wide * sin(s / o.long * 2 * PI) * this.k; }
  move(dt, v) { this.v += (v - this.v) * ease(dt, 1.4); const c = sqrt(1 + (this.o.wide * 2 * PI / this.o.long * cos(this.s / this.o.long * 2 * PI) * this.k) ** 2); this.s += this.v / c * dt; this.lay(dt); }
  lay(dt, snap) {
    const p = this.p, o = this.o, a = o.line.at(this.s, this.side(this.s), this.a), b = o.line.at(this.s + .8, this.side(this.s + .8), this.b), H = o.high, y = H(a.x, a.z), ry = atan2(b.x - a.x, b.z - a.z), e = .7, gx = (H(a.x + e, a.z) - H(a.x - e, a.z)) / (2 * e), gz = (H(a.x, a.z + e) - H(a.x, a.z - e)) / (2 * e), w = snap ? 0 : wrap(ry - p.ry) / max(dt, .004), s = p.sk; this.w = (this.w || 0) + (w - (this.w || 0)) * ease(dt, 6);
    this.vy = (this.vy || 0) - G * dt; const free = (this.y ?? y) + this.vy * dt; if (snap || free <= y) { this.y = y; this.vy = gx * sin(ry) * this.v + gz * cos(ry) * this.v; this.up = 0; } else { this.y = free; this.up = free - y; } p.x = a.x; p.z = a.z; p.y = this.y; p.ry = ry; p.speed = 0; const q = snap ? 1 : ease(dt, 8); s.lean += (cl(-this.w * this.v * .058, -.7, .7) - s.lean) * q; s.air += ((this.up > .2 ? 1 : 0) - s.air) * q; s.tuck += (cl((this.v - 15) / 6) * .7 - s.tuck) * q; p.rx = atan(-(gx * sin(ry) + gz * cos(ry))); p.rz = s.lean + atan(gx * cos(ry) - gz * sin(ry)) * .3; o.put?.(this);
  }
}
