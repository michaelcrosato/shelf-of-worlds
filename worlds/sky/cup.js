// The Cloud Cup: once a year the islands race. Five others (racers.js), three courses and one for the goose (courses.js), gates you can see from far off, a wind laid along the way,
// and boosts that come from flying well: the middle of a gate, rock close by, a clean dive, the still air behind another wing.
//   W.cup.start('roots')   what is kept is under pw:sky:cup: { best: { course: place }, time: { course: s }, won: [patterns], wear, goose, supper }
import * as THREE from 'three';
import { Trial, clock } from '../../engine/play/trial.js';
import { Geo } from '../../engine/gfx/geo.js';
import { letters } from '../../engine/kit/build.js';
import { CLOTH, ROPE, BRASS, DARK, PINE } from './build.js';
import { fx } from './air.js';
import { COURSES, PUSH, LIFT, course, along, place as at } from './courses.js';
import { CAST, Racer } from './racers.js';
import { PATTERNS, pattern } from './patterns.js';
import { GALLOP } from './song.js';
import { feast, lay } from './supper.js';
import { photo } from './finish.js';
import { WARM, isle, height, sm } from './plan.js';
const { sin, cos, max, min, abs, hypot, atan2, exp, PI, floor, round } = Math, wrap = a => atan2(sin(a), cos(a)), ease = (dt, k) => 1 - exp(-dt * k);
export const KEY = 'pw:sky:cup', ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'];
const keep = v => { try { if (v === null) localStorage.removeItem(KEY); else if (v) localStorage.setItem(KEY, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* then it lasts while the page is open */ } return {}; };
const POINTS = [0, 6, 4, 3, 2, 1, 1, 1]; export const cupMedal = K => { const b = K?.best || {}, L = ['roots', 'breath', 'lantern'].map(k => b[k]); if (L.some(v => !v)) return -1; const n = L.reduce((a, v) => a + POINTS[v], 0); return n >= 14 ? 0 : n >= 9 ? 1 : 2; };

// ---- one player's race: the engine's timed run, with a field to be in and wind to use
class Race extends Trial {
  constructor(W, cup, id, main) { const C = course(id); super(W, { id: 'cup-' + id, title: C.title, words: C.words, look: 'ring', gates: C.gates, medals: [], foot: true, slack: 1.2, body: W => W.mover === W.wing ? W.wing : W.me, go: W => this.line(W), end: W => this.away(W) }); this.C = C;
    this.cup = cup; this.best = null; this.main = main; if (!main) this.main = undefined; this.e = { me: true, s: 0, a: 0, b: 0, air: false }; this.hot = 0; }
  help() { return this.C.words + '.'; }
  start() { this.cup.start(this.C.id); }
  // stand at the line, in the middle of the row (or side by side)
  line(W) {
    const C = this.C, L = C.line, n = W.who.n, lane = W.two ? L.lanes[n ? 1 : 0] : L.lanes[0], x = L.x + cos(L.ry) * lane, z = L.z - sin(L.ry) * lane, w = W.wing; if (W.swinging) { W.swinging = false; W.swing.by = null; } W.wingrig.k = 0; W.off(x, z, L.ry); W.me.y = W.space.floor(x, z, 99);
      W.board(new Dash(W, this), true); W.cam.snap(W.me); W.cam.pitch = .10; Object.assign(this.e, { front: null, met: null, rang: -9, n: 0, who: W.who, s: 0, a: lane, b: 0, air: false, done: 0, place: 0 }); this.k = 0; this.far = 0; this.kick = this.shave = this.dive = this.mid = this.row = 0; this.missed = 0; this.word = ''; this.rank = 0;
    w.o.still ||= w.o.air; w.o.home0 ||= w.o.home; w.o.air = (x, y, z, o) => this.wind(x, y, z); w.o.home = () => this.back(); w.o.sea0 ??= w.o.sea; w.o.sea = -92; w.o.aloft = true; this.B = [0, 0, 0, 0];
  }
  away(W) { const w = W.wing; if (w.o.still) { w.o.air = w.o.still; w.o.home = w.o.home0; w.o.sea = w.o.sea0; w.o.aloft = false; } if (W.mover instanceof Dash) W.board(W.feet, true); if (W.mover === w) W.cam.set(w.camera); this.cup.left(this); }
  // the wind along the way: it pushes on, and leans you gently back towards the middle. The natural rivers rest while a race is on; warm air still lifts a little
  wind(x, y, z) {
    const C = this.C, o = this.B, k = this.k = along(C, x, y, z, this.k, 10), p = C.P[k], T = C.T, ex = p[0] - x, ey = p[1] - y, ez = p[2] - z, d = hypot(ex, ey, ez), q = 1 - sm((d - 11) / 20), w = C.w[k] * q * (this.lull > 0 ? .15 : 1), h = this.W.input.assist, c = (h ? .34 : .22) * q * (this.hold ? 0 : 1);
      const ty = T[k * 3 + 1]; o[0] = T[k * 3] * PUSH * w + ex * c; o[1] = ty * (ty > 0 ? LIFT : PUSH) * w + ey * c * (h ? 1.25 : 1); o[2] = T[k * 3 + 2] * PUSH * w + ez * c; o[3] = min(.29, w * .29);
    if (q < .5) for (const v of WARM) { const e = hypot(x - v.x, z - v.z); if (e < v.r) o[1] += 6 * (1 - e / v.r) * sm((v.top - y) / 14); } return o;
  }
  // thrown back up out of the cloud: to a place just before the next gate
  back() { const C = this.C, G = this.gate(this.n) || C.gates.at(-1), i = max(2, G.i - 20), p = C.P[i], T = C.T; return { x: p[0], y: p[1] + 2, z: p[2], ry: atan2(T[i * 3], T[i * 3 + 2]) }; }
  update(dt) {
    const W = this.W, was = this.hold; if (was && this.cup.calm && !this.cup.set(W)) return super.update(0); super.update(dt); if (this.gates) this.gates.m[0].material.uniforms.uA.value *= .62; if (!this.on) return; if (was && !this.hold && !this.main) this.cup.go(); if (this.hold) return;
    const C = this.C, e = this.e, w = W.wing, up = W.mover === w && !w.gust, b = up ? w : W.me, P = C.P; let k = this.k; if (W.mover !== w) k = this.k = along(C, b.x, b.y, b.z, k, 10);
      const p = P[k], T = C.T, j = k * 3, h = hypot(T[j], T[j + 2]) || 1, dx = b.x - p[0], dy = b.y - p[1], dz = b.z - p[2]; e.s = C.S[k] + dx * T[j] + dy * T[j + 1] + dz * T[j + 2]; const G = this.gate(this.n), low = this.n ? C.gates[this.n - 1].s : 0; if (G) e.s = max(low, min(G.s - .1, e.s));
      e.a = (dx * T[j + 2] - dz * T[j]) / h; e.b = dy; e.air = up; e.x = b.x; e.y = b.y; e.z = b.z;
    this.lull = max(0, (this.lull || 0) - dt); if (!up) { this.kick = 0; e.v = 0; return; } e.v = w.v; W.cam.up += (3.1 - W.cam.up) * ease(dt, 2); W.cam.dist += (9.4 - W.cam.dist) * ease(dt, 2); // a little higher than usual, to see over your own wing
    // ---- rock close by: the wind squeezes through with you
    const n = w.near ?? 99, close = n < 4.6 && n > .95 && w.v > 13 ? 1 - max(0, n - 2) / 2.6 : 0; this.shave += (close - this.shave) * ease(dt, 4); if (this.shave > .25) { w.v = min(36.5, w.v + 6.5 * this.shave * dt); this.brush = (this.brush || 0) + dt;
      if ((this.sh = (this.sh || 0) - dt) < 0) { this.sh = .16; W.puffs.burst(w.x, w.y, w.z, { n: 2, wide: 6, tall: 1.5, sp: 2, size: .12, a: .5, c: [1.2, 1.05, .9], life: .5, vx: w.vx * .5, vz: w.vz * .5 }); W.input.rumble(.10, .28 * this.shave, 60); } if (this.brush > .5 && !this.b0) { this.b0 = 1;
      W.sound.play('goby', { k: .7 }); this.once('rock', '<b>Close to the rock.</b> The wind squeezes through there and takes you with it.'); } } else { if (this.brush > .5) { this.b0 = 0; W.tell('shave', this.brush); } this.brush = 0; }
    // ---- a clean dive: nose well down for a moment, then out of it without touching anything
    if (w.pitch < -.40) this.dive += dt; else if (w.pitch > -.12) { if (this.dive > .75 && !(w.hurt > 0)) { this.kick += min(6, 2.5 + this.dive * 2); this.dives = (this.dives || 0) + 1; W.sound.play('breath', { f: 392, k: .8 }); W.input.rumble(.3, .5, 200);
      this.once('dive', '<b>A clean dive.</b> Pull out smoothly and you keep the speed.'); } this.dive = 0; } if (w.hurt > 0) { this.dive = 0; this.bumped = 1; }
    // ---- the still air behind somebody else
    const tow = this.cup.tow(e, w); this.tw = (this.tw || 0) + (tow - (this.tw || 0)) * ease(dt, 4); if (this.tw > .3) { w.v = min(36.5, w.v + 4.6 * this.tw * dt); this.towed = (this.towed || 0) + dt; if (!this.t0) { this.t0 = 1; W.sound.play('tow'); W.input.rumble(.08, .3, 240);
      } if (this.towed > 1.1) this.once('tow', '<b>In their slipstream.</b> It pulls you along. Swing out when you are close.'); } else if (this.tw < .1) { if (this.towed > 1.5) this.kick += 2.5; this.t0 = 0; this.towed = 0; }
    if (w.v < 19 && this.B[3] > .1) w.v += (19 - w.v) * .5 * dt; // (a slow wing in a good wind is picked up by it)
    if (this.kick > 0) { const q = min(this.kick, 15 * dt); this.kick -= q; w.v = min(36.5, w.v + q); }
    // by touch, with a helping hand, the wing leans towards the way by itself while your thumb rests
    if (W.input.assist) { const g = min(C.n - 1, k + 9), q = P[g], a = wrap(atan2(q[0] - w.x, q[2] - w.z) - w.ry), free = 1 - min(1, abs(W.input.move.x) * 1.5); w.ry = wrap(w.ry + max(-.8, min(.8, a)) * (.12 + .46 * free) * (C.first || 1) * dt); const rise = (q[1] - w.y) * (C.first || 1), ny = 1 - min(1, abs(W.input.move.y) * 1.6);
      w.vy += max(-7, min(7, rise * .45)) * dt * (.5 + .7 * ny); }
  }
  // said the first time it happens, and never again
  once(k, words) { const K = this.cup.K; K.told ||= {}; if (K.told[k] || this.W.ui.sayT > .4) return; K.told[k] = 1; keep(K); this.W.ui.say(words, 4.5); }
  pass(G, fine) {
    const W = this.W, w = W.wing, b = W.mover === w ? w : W.me, d = hypot((b.x - G.x) * cos(G.ry) - (b.z - G.z) * sin(G.ry), (b.y - G.y) * cos(G.rx || 0)) / G.r, last = this.n >= this.total - 1; if (!fine) { this.missed++; w.v *= .86; this.lull = W.input.assist ? 1 : 1.8; this.kick = 0;
      this.row = 0; W.ui.say('<b>Wide of the gate.</b> The wind drops for a moment.', 2.4); W.sound.play('back'); this.split.push(this.t); this.n++; this.was = null; if (this.n >= this.total) this.finish(); return; }
    const mid = d < .45; this.kick += mid ? 5 : 2.2; if (mid) { this.mid++; this.row++; } else this.row = 0; if (mid && !last) { W.sound.play('breath', { f: 440 * 2 ** ([0, 2, 4, 7, 9, 12][min(5, this.row - 1)] / 12) }); W.input.rumble(.25, .55, 120);
      W.sparks.burst(G.x, G.y, G.z, 12, 3, [1, .85, .45]); if (this.row === 1) this.once('mid', '<b>Right through the middle.</b> That is where the wind is strongest.'); } this.cup.through(G, mid); super.pass(G, true); }
  finish() {
    const W = this.W, C = this.C, cup = this.cup, e = this.e; e.done = this.t; e.s = C.len; e.place = cup.rank(e); this.on = false; this.over = W.two ? 14 : 13; this.last = { time: this.t, medal: e.place - 1 }; cup.over(this, e.place); this.show(); }
  show() {
    this.gapT = max(0, (this.gapT || 0) - 1 / 60); const c = Math.ceil(this.count), W = this.W, n = this.cup.all?.length || 6, r = this.on ? this.rank : this.e.place;
      W.ui.clock({ time: this.hold ? (c > 0 && c < 4 ? String(c) : '') : clock(this.t), big: this.hold, of: `${ORD[r] || ''} of ${n}`, gap: this.gapT > 0 ? this.word : '', ahead: this.good, medal: this.on ? '' : this.e.place < 4 ? this.e.place - 1 : '', name: this.title, over: !this.on }); }
}
// ---- the start: everybody runs at the edge together. You lean, you run, the ground stops, the wing opens
class Dash {
  scheme = 'glide'; holds = true; camera = { dist: 6.6, up: 1.75, side: 0, lazy: 1.2, rest: .10, wide: 12, free: true, fov: 58 };
  constructor(W, race) { this.W = W; this.me = W.me; this.race = race; this.v = 0; this.ry = W.me.ry; }
  enter() { const m = this.me; m.act = ''; m.pivot = 0; m.rx = m.rz = 0; m.busy = true; } leave() { this.me.busy = false; this.me.rx = 0; this.me.lean = 0; }
  update(dt, I) {
    const m = this.me, W = this.W, S = W.space, L = this.race.C.line, up = I.assist ? 0 : I.move.y; if (this.race.hold) { m.speed = 0; m.rx = .16 * sm(1 - this.race.count / 1.2);
      /* while they count, the picture swings along the row, so that you see who you are up against */ const I2 = W.input.look, tall = W.R.camera.aspect < 1; if (I2.x || I2.y) this.own = 1; if (!this.own) { const q = sm((this.race.count - .55) / 2.3); W.cam.yaw = L.ry + PI + (tall ? 1.15 : .90) * q;
      W.cam.pitch = .10 + .05 * q; W.cam.idle = 0; } return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: 0, fast: 0 }; }
    this.v += (9.4 - this.v) * ease(dt, 2.3); m.rx = .14; void up; const a = L.ry - I.move.x * .10, y = m.y; m.ry = a; m.x += sin(a) * this.v * dt; m.z += cos(a) * this.v * dt; m.speed = this.v; m.phase += dt * this.v * 2.1; const f = S.floor(m.x, m.z, y + .8, .1);
      if ((this.st = (this.st || 0) + this.v * dt) > 1.5) { this.st = 0; W.on('step', { kind: 'wood', k: .8 }); }
    if (f < y - 1.0) { const v = this.v; W.fly({ run: 1, y: y + 1.25, vx: sin(a) * v, vy: 2.2, vz: cos(a) * v, v: 17, min: 17, pitch: -.02 }); W.cam.shake = .25; I.rumble(.6, .6, 260); return W.wing.view(); } m.y = f; return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: this.v, fast: .2 }; }
}

// ---- what stands in the air: a hoop of wood and cloth held up by two paper balloons; by night a hoop of lanterns; and the last one, with a banner
function hoop(kind) {
  const g = new Geo(12), n = 40, C = [CLOTH.coral, CLOTH.cream], ring = (r, w, col, m = n) => g.tube(Array.from({ length: m + 1 }, (_, i) => { const a = i / m * 2 * PI; return [cos(a) * r, sin(a) * r, 0]; }), w, 6, { keep: 1, col });
  if (kind === 'night') { g.set({ l: 'timber', c: [.30, .22, .20] }); ring(1, .016, undefined); for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * 2 * PI, x = cos(a), y = sin(a); g.set({ l: 'plastic', c: i % 4 ? [1.9, .95, .30] : [1.9, .48, .26], g: 1.7 });
    g.push(x * 1.0, y * 1.0 - .055, 0).lathe([[.016, -.050], [.036, -.022], [.036, .022], [.014, .050]], 8, { keep: 1 }).pop(); } return g; }
  g.set({ l: 'fabric', c: [1, 1, 1], u: 8 }); ring(1, .030, t => [...(kind === 'end' ? [[.08, .07, .10], [1.25, 1.12, .92]] : C)[floor(t * (kind === 'end' ? 40 : 20) * .9999) % 2], 1], kind === 'end' ? 80 : 60);
  for (const s of [-1, 1]) { const x = s * .80, y = 1.0; g.set(ROPE); g.tube([[s * .70, .71, 0], [x, y - .02, 0]], .005, 3); g.set({ l: 'fabric', c: [1, 1, 1], u: 4, g: .15 });
    g.push(x, y + .17, 0).surf((u, v) => { const a = u * 2 * PI, b = (v - .5) * PI, r = .155 * cos(b) * (1 + .04 * cos(a * 8)); return [cos(a) * r, .19 * sin(b) + .02 * sin(b) ** 3, -sin(a) * r]; }, 16, 8, { both: false, col: (u, v) => [...[CLOTH.gold, CLOTH.cream][floor(u * 7.99) % 2], .7 + .3 * v] }).pop();
    }
  for (let i = 0; i < 7; i++) { const a = -PI * (.22 + i * .093), x = cos(a), y = sin(a), c = [CLOTH.coral, CLOTH.gold, CLOTH.teal, CLOTH.cream][i % 4]; g.set({ l: 'fabric', c, u: 5 });
    for (const s of [1, -1]) { const p = [[-.035, 0], [.035, 0], [0, -.13]].map(([u, v]) => g.v(x + u, y - .02 + v, .012 * s * 0, 0, 0, s, u * 4, v * 4)); s > 0 ? g.tri(p[0], p[2], p[1]) : g.tri(p[0], p[1], p[2]); } }
  if (kind === 'end') { g.set({ l: 'fabric', c: [1, 1, 1], u: 3 }); g.surf((u, v) => [(u - .5) * 1.30, .74 + .05 * sin(u * PI) - v * .19, .02 * sin(u * 12)], 24, 4, { both: true, thick: .004, col: (u, v) => [...((u * 23.99 | 0) + (v * 3.99 | 0)) % 2 ? [.07, .06, .09] : [1.3, 1.2, 1.0], 1] });
    } return g;
}
export class Cup {
  constructor(W) {
    this.W = W; this.K = { best: {}, time: {}, won: [], ...keep() }; this.runs = {}; this.now = null; const own = (g, n) => { const q = new THREE.InstancedMesh(g.geometry(), W.mat({}), n); q.frustumCulled = false; q.count = 0; q.visible = false; W.R.add(q, { actor: true, cast: false }); return q; };
      this.hoops = { day: own(hoop('day'), 24), night: own(hoop('night'), 24), end: own(hoop('end'), 1) }; this.board(); this.M = new THREE.Matrix4();
  }
  // the others, one at a time while the world is being put together
  *cast() { this.racers = []; for (const c of CAST) { this.racers.push(new Racer(this.W, c)); yield; } this.wake = new Wakes(this.W, this.racers); this.streaks = new Streaks(this.W); lay(this.W); }
  // ---- the board by the ramp, with the cup on it
  board() {
    const W = this.W, H = isle.hut, x = this.x = H.x + 5.0, z = this.z = H.z - 5.2, y = this.y = height(x, z), g = W.g, ry = -.42; g.push(x, y, z, ry); g.set(DARK); for (const s of [-1.05, 1.05]) g.push(s, 1.15, 0).box(.13, 2.3, .13, .02).pop(); g.set({ ...PINE, c: [.98, .78, .56] });
      g.push(0, 1.45, .03).box(2.3, 1.15, .08, .02).pop(); g.set({ l: 'plastic', c: [.07, .16, .30], r: .2 }); g.push(0, 1.785, .075).box(2.16, .40, .03, .008).pop(); g.set({ l: 'shingle', c: [.26, .44, .52], u: .6 });
      for (const s of [-1, 1]) g.push(0, 2.40, s * .16, 0, s * .55).box(2.7, .05, .46, .01).pop();
    letters(g, 'CLOUD CUP', 0, 1.785, .10, .25, { l: 'plastic', c: [1.5, 1.25, .80], g: .25, r: .3 }, { r: .026 }); const C = [CLOTH.leaf, CLOTH.sky, [.10, .10, .28]]; for (let i = 0; i < 3; i++) { const u = (i - 1) * .70; g.set({ l: 'card', c: [1.35, 1.25, 1.05], u: 3 });
      g.push(u, 1.27, .08, 0, 0, (i - 1) * -.03).box(.60, .46, .012, .003).pop(); g.set({ l: 'fabric', c: C[i], u: 4 }); g.push(u, 1.30, .09); for (let k = 0; k < 3; k++) g.tube(Array.from({ length: 7 }, (_, j) => [-.22 + j * .073, .09 * sin(j * (.7 + .2 * i) + k * 1.3) - .05 * k + .03, .004]), .009, 4);
      g.pop(); g.set(BRASS); g.push(u, 1.51, .095).sphere(.018, 6, 4).pop(); }
    g.push(0, 2.58, 0); cup(g, .86); g.pop(); g.pop(); W.space.box(x, z, 2.4, .4, { ry, y1: y + 2.4, cam: false }); this.front = [x + sin(ry) * 1.3, z + cos(ry) * 1.3];
  }
  spots() {
    const W = this.W, foot = () => W.mover === W.feet && !W.swinging && !this.now && !W.dining; W.spots.add({ get x() { return W.me.x; }, get z() { return W.me.z; }, get y() { return W.me.y; }, r: 4, tall: 9, when: () => this.again && !this.now && !W.dining && !W.swinging && !W.trial?.on, label: () => `Next race: ${this.next().title}`, use: () => this.start(this.next().id) }); W.spots.add({ x: this.front[0], z: this.front[1], y: this.y, r: 2.1, when: foot, label: () => { const c = this.next(); return `Race: ${c.title}`; }, use: () => this.start(this.next().id) });
    for (const r of this.racers) { let i = -1;
      W.spots.add({ get x() { return r.x; }, get z() { return r.z; }, get y() { return r.gy; }, r: r.id === 'goose' ? 2.2 : 2.7, when: () => foot() && r.state === 'rest', label: r.id === 'goose' ? 'Race the goose' : `Talk to ${r.name}`, use: () => { if (r.id === 'goose') { W.sound.play('goose', { x: r.x, z: r.z }); return this.start('goose'); } const L = r.c.says.ready; W.ui.say(`<b>${r.name}:</b> "${L[++i % L.length]}"`, 5); W.sound.play('ui'); if (r.people[0]?.act === '') { r.people[0].act = 'wave'; W.after(2, () => { r.people[0].act = ''; }); } } });
      }
  }
  // which course comes next: the first you have not flown, then the one you did worst in
  // while you are here for the cup, the line at the top speaks of the cup: how many of the three courses have been flown, and which comes next. It lets go once you are off somewhere else
  think() {
    const W = this.W, old = this.goal0 ||= W.goal.bind(W), n = () => COURSES.slice(0, 3).filter(c => this.K.best[c.id]).length; if (this.mind) return W.goal(); this.mind = true;
    W.goal = () => { if (!this.mind) return old(); const k = n(), t = this.now ? 'Through the rings, and home' : k === 3 ? 'All three courses flown' : `Next race: ${this.next().title}`; for (const u of W.two ? [W.app.ui, W.two.ui] : [W.ui]) u.goal(k, 3, t); }; W.goal();
    let t = 0; W.each(dt => { if ((t += dt) < 1) return false; t = 0; if (this.now || W.dining || this.again || hypot(W.me.x - this.front[0], W.me.z - this.front[1]) < 40) return false; this.mind = false; W.goal(); return true; });
  }
  // over the line: for a while the next race is one button away, wherever you are
  offer() { let t = 0; this.again = true; this.W.each(dt => { t += dt; if (t < 30 && !this.now && this.W.live) return false; this.again = false; return true; }); }
  next() { const b = this.K.best, L = COURSES.slice(0, 3); return L.find(c => !b[c.id]) || [...L].sort((p, q) => b[q.id] - b[p.id])[0]; }
  run(id) { return this.runs[id] ||= new Race(this.W, this, id); }
  // ---- a race
  start(id) {
    const W = this.W, C = course(id); if (W.dining) W.dining.leave(true); W.first && W.as(W.first, () => { const on = W.trial; if (on?.on) on.stop(true); }); if (W.two) W.as(W.two, () => { if (W.trial?.on) W.trial.stop(true); }); if (!C.room) { C.room = new Float32Array(C.n);
      for (let i = 0; i < C.n; i++) C.room[i] = max(1.2, min(9, W.space.solid(...C.P[i]) - 2.6)); }
    { const s = this.sky; this.shut(true); this.sky = s; } const run = this.now = this.run(id); this.C = C; this.going = false; this.t = 0; this.quiet = 2; const crew = this.crew = C.goose ? this.racers.filter(r => r.id === 'goose') : this.racers.slice();
    // out of the way: the airship to the other side of the sky; and the whale, asked to wait in the middle of the lantern round
    { const s = W.ship; if (s.free) { s.s = id === 'roots' ? 330 : 1150; const p = s.path[floor(s.s / 10) % s.path.length]; s.x = p[0]; s.y = p[1]; s.z = p[2]; } const B = W.whale; if (C.dusk) { B.pass = null; B.stay = { x: -1, y: 31, z: 98, ry: 2.3 }; B.x = 40; B.y = -40; B.z = 150; B.ry = 2.9; } }
    if (W.skies && C.dusk && W.skies.now !== 'dusk') { this.sky = W.skies.now; W.skies.go('dusk', 1.6); } else if (this.sky && !C.dusk) { W.skies.go(this.sky, 1.6); this.sky = null; }
    this.gates(C); this.streaks.set(C); const start = q => { W.ping = 0; q.begin(); }; W.as(W.first, () => start(run)); if (W.two) W.as(W.two, () => { const T = run.twin ||= new Race(W, this, id, run); start(T); }); const P = [run.e, ...(W.two ? [run.twin.e] : [])];
      crew.forEach((r, i) => r.ready(C, C.line.lanes[i + P.length], i)); this.all = [...crew, ...P]; this.places(true);
    this.calm = Object.keys(this.K.best).length || C.goose || W.two ? null : { t: 0 }; const I = W.input, how = I.device === 'touch' ? 'Push your left thumb forward' : I.device === 'pad' ? 'Push the left stick' : I.chip('jump');
    if (this.calm) W.ui.say(`<b>The Cloud Cup.</b> Six wings, one line through the rings. You run, you jump, and the wing opens by itself. ${how} when you are ready.`, 40); else W.all(() => { W.ui.say(`<b>${C.title}.</b> ${C.words}.`, 3.4); }); W.sound.song(W.tunes.race, { k: .95 }); W.tell('raced', id); }
  // before the very first race nobody counts until you say so: there is a row of rivals to look at, and a line to read. A push of the stick or a button, and it begins
  set(W) { const I = W.input, c = this.calm; c.t += 1 / 60; if (c.t < .8 || !(hypot(I.move.x, I.move.y) > .45 || I.pressed('jump') || I.pressed('use') || I.pressed('run') || W.two || c.t > 40)) return false; this.calm = null; W.sound.play('ok'); W.ui.say(`<b>${this.C.title}.</b> ${this.C.words}.`, 3.4); return true; }
  go() { this.going = true; this.crew.forEach(r => { r.state = 'run'; }); const W = this.W; W.sound.play('startinghorn'); W.sound.play('cheer', { x: W.me.x, z: W.me.z, k: .8 }); }
  // someone ran out of ground
  leap(r) { const W = this.W; W.sound.play(r.id === 'goose' ? 'goose' : 'flap', { x: r.x, z: r.z, k: .7 }); if (W.afar(r.x, r.z) < 60) W.puffs.burst(r.x, r.y - .6, r.z, { n: 5, wide: 1.5, sp: 2, size: .4, a: .4, c: [.86, .78, .62], life: .7 }); }
  gates(C) {
    const D = this.D = C.dusk, M = this.M, Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3(); for (const k in this.hoops) { this.hoops[k].visible = false; this.hoops[k].count = 0;
      } this.stand = C.gates.map(G => M.compose(V.set(G.x, G.y, G.z), Q.setFromEuler(E.set((G.rx || 0) * .8, G.ry, 0)), S.setScalar(G.r + .5)).toArray()); void D; this.seen = ''; this.hang(); }
  // the gate just behind you and the next four hang there; the rest would only confuse
  hang() { const r = this.now, N = [r, r.twin].filter(q => q && (q.on || q.over > 0)).map(q => q.n || 0), id = N.join(); if (id === this.seen) return; this.seen = id; const q = this.hoops[this.D ? 'night' : 'day'], e = this.hoops.end, last = this.stand.length - 1; let n = 0; e.count = 0;
    this.stand.forEach((m, i) => { if (!N.some(k => i >= k - 1 && i < k + 4)) return; if (i === last) { e.instanceMatrix.array.set(m, 0); e.count = 1; } else q.instanceMatrix.array.set(m, n++ * 16); }); q.count = n; q.visible = n > 0; e.visible = e.count > 0;
    q.instanceMatrix.needsUpdate = e.instanceMatrix.needsUpdate = true; }
  // who is where. Everyone's distance along the way; those who are home, in the order they came
  // (two who fly side by side do not change places ten times a second: one has to be a length ahead before it counts)
  places(quiet) {
    const L = this.all;
    for (const e of L) {
      let n = 1, who = null, way = 0; const F = e.me ? e.front ||= new Map() : null;
      for (const o of L) { if (o === e) continue; const sure = o.done || e.done || quiet; let on = o.done ? !e.done || o.done < e.done : !e.done && o.s > e.s; if (F) { const was = F.get(o); if (was !== undefined && !sure && on !== was && abs(o.s - e.s) < 1.6) on = was; if (was !== undefined && was !== on) { who = o; way += on ? -1 : 1; } F.set(o, on); } if (on) n++; }
      const was = e.n; e.n = n; if (!e.me) continue; if (!quiet && !e.done && was && was !== n && who) this.changed(e, was, n, who); const r = this.raceOf(e); if (r) r.rank = n;
    } }
  raceOf(e) { const r = this.now; return !r ? null : r.e === e ? r : r.twin?.e === e ? r.twin : null; }
  rank(e) { this.places(true); return e.n; }
  // you pass somebody, or somebody passes you: heard, felt, and written under the clock
  changed(e, was, n, o) {
    const W = this.W, r = this.raceOf(e), up = n < was, two = o.id === 'twins'; if (!r || this.t < 3) return; r.word = o.me ? (up ? 'Past the other one' : 'Overtaken') : up ? `Past ${o.name.replace('The', 'the')}` : `${o.name} ${two ? 'go' : 'goes'} by`; r.good = up; r.gapT = 2.4;
    const M = e.met ||= new Map(), last = M.get(o) ?? -9, fresh = this.t - last > 5; M.set(o, this.t); // the same one again so soon is only written, not celebrated
    if (this.t - (e.rang ?? -9) > .7) { e.rang = this.t; W.as(e.who, () => { W.sound.play('goby', { x: o.x, z: o.z, k: up ? .9 : .6 }); W.input.rumble(up ? .35 : .15, .45, up ? 160 : 90); if (up && fresh) W.sound.play('ok', { k: .8 }); }); }
    if (up && fresh) r.kick += .8; if (!o.me && fresh && abs(o.s - e.s) < 25) this.call(o, up ? 'passed' : 'pass', e.who); }
  // a word from one of them, never on top of another
  call(r, k, who, force) { const W = this.W, L = r.c.says[k]; if (!L || r.cool > 0 && !force || this.quiet > 0 && !force) return; if (k !== 'win' && k !== 'lose' && W.as(who || W.who, () => W.ui.sayT > .3)) return; r.cool = 9; this.quiet = 4.5;
    const s = Array.isArray(L) ? L[floor(Math.random() * L.length)] : L; W.as(who || W.who, () => { W.ui.say(`<b>${r.name}:</b> "${s}"`, 2.6); if (r.id === 'goose') W.sound.play('goose', { x: r.x, z: r.z, k: .8 }); else if (r.id === 'crumb') W.sound.play('bikebell', { x: r.x, z: r.z, k: .8 }); }); }
  oops(r) { const W = this.W, p = this.all.find(e => e.me && !e.done && hypot(e.x - r.x, e.y - r.y, e.z - r.z) < 45); if (r.c.oops === 'loaf') this.drop(r); if (p) this.call(r, 'oops', p.who); void W; }
  // a loaf over the side
  drop(r) { const W = this.W; W.puffs.burst(r.x, r.y - 1.2, r.z, { n: 3, wide: .8, sp: .6, up: -3, size: .22, grow: .1, a: 1, c: [1.1, .56, .20], life: 1.6, vx: r.vx * .7, vz: r.vz * .7 }); }
  // far in front they dawdle a little, far behind they dig in: a few parts in a hundred, and only when nobody can see it
  ease(r) { let b = -1e9; for (const e of this.all) if (e.me && !e.done) b = max(b, e.s); if (b < -1e8) return 0; const g = r.s - b; return g > 50 ? min(.50, (g - 50) * .006) : g < -60 ? -min(.55, (-g - 60) * .006) : 0; }
  // how well somebody sits in another's slipstream
  tow(e, w) { let k = 0; const s = sin(w.ry), c = cos(w.ry); for (const o of this.all) { if (o === e || o.done || !(o.air ?? o.flying)) continue; const dx = o.x - w.x, dy = o.y - w.y, dz = o.z - w.z, f = dx * s + dz * c; if (f < 2.5 || f > 26) continue;
    const l = hypot(dx * c - dz * s, dy * .8), W = 2.4 + f * .07; k = max(k, (1 - sm((l - W * .5) / W)) * (1 - sm((f - 14) / 12))); } return k; }
  through(G, mid) { void G; void mid; }
  home(r) { r.done = r.done0 = this.t; this.placed = (this.placed || 0) + 1; }
  update(dt) {
    const W = this.W, C = this.C; for (const r of this.racers) { if (this.now && this.crew.includes(r) || W.dining) continue; if (r.state === 'home') r.update(dt, this); else if (r.state === 'rest' && W.afar(r.x, r.z) < 420) r.update(dt, this); else if (r.rig) r.rig.G.visible = r.G.visible = false;
      }
    if (!this.now) { this.wake.update(dt, null); return; } this.quiet -= dt; if (this.going) this.t += dt;
    for (const r of this.crew) { r.air = r.flying; r.tow = r.air ? this.tow2(r) : 0; r.update(dt, this); } if (this.going) this.places();
    // close by: they feel you, and say so
    for (const e of this.all) if (e.me && e.air && !e.done) for (const r of this.crew) { if (!r.air) continue; const d = hypot(r.x - e.x, r.y - e.y, r.z - e.z), n = r.c.near + 1.6; if (d < n && (r.brush || 0) <= 0) { r.brush = 4; r.startle(1 - d / n * .5);
      W.as(e.who, () => { W.input.rumble(.3, .5, 130); W.sound.play('goby', { x: r.x, z: r.z, k: .8 }); }); r.va += (r.a > e.a ? 1 : -1) * 3; this.call(r, 'close', e.who); } r.brush = max(0, (r.brush || 0) - dt); }
    this.hang(); this.wake.update(dt, this.crew); if (this.D) this.glow(); void C; }
  tow2(r) { let k = 0; for (const o of this.all) { if (o === r || o.done || !o.air) continue; const f = o.s - r.s; if (f < 2.5 || f > 24) continue; k = max(k, 1 - sm(hypot((o.a ?? 0) - r.a, (o.b ?? 0) - r.b) / 4)); } return k * .3; }
  // lanterns throw light of their own into the evening
  glow() { const L = W_L, C = this.C, W = this.W; L.length = 0; const n = this.now.n; for (let i = n; i < min(C.gates.length, n + 4); i++) { const G = C.gates[i]; for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI + .3;
    L.push({ x: G.x + cos(a) * cos(G.ry) * G.r, y: G.y + sin(a) * G.r, z: G.z - cos(a) * sin(G.ry) * G.r, s: 2.6, k: i === n ? .8 + .25 * sin(W.t * 5) : .4 }); } } W.more = L; }
  // the end of it for one player
  over(run, n) {
    const W = this.W, C = this.C, K = this.K, e = run.e, first = !W.who.n, o = this.all.filter(q => !q.me).sort((a, b) => a.n - b.n), t = run.t, was = K.best[C.id], other = this.all.length; W.sound.play(n === 1 ? 'done' : n < 4 ? 'take' : 'ok'); W.sound.play('cheer', { x: W.me.x, z: W.me.z, k: 1 });
      W.input.rumble(.8, .7, 380); this.confetti(e); if (C.goose) W.tell('goose', n); else W.tell('cup', { course: C.id, place: n, time: t, mid: run.mid, missed: run.missed });
    const news = []; if (first) { if (!C.goose) { if (!was || n < was) K.best[C.id] = n; } if (!K.time[C.id] || t < K.time[C.id]) K.time[C.id] = round(t * 100) / 100; const win = id => { if (K.won.includes(id)) return; K.won.push(id); news.push(id); };
      if (C.goose) { if (n < other || n === 1) { K.goose = 1; win('goose'); } } else { win({ roots: 'leaf', breath: 'cloud', lantern: 'night' }[C.id]); if (n === 1) win('first'); } if (news.length) { K.wear = news.at(-1); this.dress(); } keep(K); }
    const near = o.map(q => q.done ? t - q.done : -(q.s ? (C.len - q.s) / 26 : 9)).sort((a, b) => abs(a) - abs(b))[0] ?? 9, by = abs(near), words = C.goose ? (n === 1 ? 'The goose looks the other way. Nothing happened here.' : 'The goose has already forgotten about it.') : n === 1 ? by < .8 ? `By ${by.toFixed(1)} of a second. They will talk about that one.` : 'Not a wing in front of you.' : by < .8 && near > 0 ? `So close. ${by.toFixed(1)} of a second.` : n < 4 ? 'A good clean race.' : 'There is room at the table for everyone. Go again?';
      W.ui.say(`<b>${ORD[n]} of ${other}</b>, in ${clock(t)}. ${words}`, 5.6);
    photo(this, run, n); if (news.length) W.after(6, () => { if (!W.live) return; W.sound.play('card'); W.ui.say(`<b>New cloth for your wing:</b> ${news.map(i => pattern(i).name).join(', and ')}. It is on already. The menu has the others.`, 6.5); });
      else { const r = o.find(q => q.id !== 'goose') || o[0]; W.after(6, () => { if (this.now === run && r) this.call(r, r.n < n ? 'win' : 'lose', W.who, true); }); } }
  confetti(e) { const W = this.W, C = [[1.6, .35, .18], [1.6, 1.0, .20], [.25, .9, .9], [1.5, 1.4, 1.2]];
    for (let i = 0; i < 6; i++) W.puffs.burst(e.x + (Math.random() - .5) * 8, e.y + 3, e.z + (Math.random() - .5) * 8, { n: 7, wide: 6, tall: 3, sp: 4, up: 2, size: .10, grow: .2, a: 1, c: C[i % 4], life: 2.2, vx: (e.v || 0) * .3 * sin(W.wing.ry), vz: (e.v || 0) * .3 * cos(W.wing.ry) }); }
  // somebody's run is over or given up. When nobody is in it any more the others go home
  left(run) { const W = this.W, r = this.now; if (!r || run !== r && run !== r.twin) return; const others = [r, r.twin].filter(q => q && q !== run && W.two && (q.on || q.over > 0)); if (others.length) return;
    const C = this.C, eat = r.e.done && !C.goose && !this.K.supper && COURSES.slice(0, 3).every(c => this.K.best[c.id]); this.shut(eat); if (r.e.done && !eat) this.offer(); if (this.mind) W.goal(); if (eat) W.after(.4, () => { if (W.live && !this.now) feast(W); }); }
  // late: keep the evening, there is supper
  shut(late) { const W = this.W; if (!this.now) return; this.now = null; this.going = false; for (const r of this.crew) r.leave(); for (const k in this.hoops) this.hoops[k].visible = false; this.streaks.set(null); this.all = null; W.more = null; W.whale.stay = null;
    W.sound.song(W.home ? W.tunes.home : W.tunes.air, { k: .7 }); W.cur = W.sound.cur; if (this.sky && !late) { const s = this.sky; this.sky = null; W.after(.1, () => { if (!this.now && !W.dining && W.skies?.now === 'dusk') W.skies.go(s, 4); }); } }
  // ---- the wing you chose
  dress() { const W = this.W, a = pattern(this.K.wear).at; W.as(W.first, () => W.wingrig.wear(a)); }
  // rows for the menu
  things() {
    const K = this.K, b = K.best, L = COURSES.slice(0, 3).map(c => ({ name: 'Cloud Cup: ' + c.title, help: `${c.words}. ${K.time[c.id] ? 'Your best time is ' + clock(K.time[c.id]) + '.' : 'Six wings, one line.'}`, state: b[c.id] ? (b[c.id] === 1 ? 'Done, first' : ORD[b[c.id]]) : '', go: () => this.start(c.id) })), m = cupMedal(K);
      L.push({ name: 'Against the goose', help: 'Any time, for no reason. The goose waits behind the post hut.', state: K.goose ? 'Done' : '', go: () => this.start('goose') });
      if (m >= 0) L.push({ name: 'Supper under the lanterns', help: 'Everyone who flew, at one long table.', state: K.supper ? 'Done' : '', go: () => feast(this.W) }); return L; }
  menu() { const K = this.K, on = pattern(K.wear);
    return [{ name: 'Cloth of your wing', state: on.name, help: 'Six patterns to win in the Cloud Cup.', page: () => PATTERNS.map(p => { const got = p.id === 'morning' || K.won.includes(p.id); return { name: p.name, state: p === on ? 'On your wing' : got ? '' : 'Not yet', help: p.how, go: () => { if (!got) { this.W.sound.play('back'); return; } K.wear = p.id; keep(K); this.dress(); this.W.app.pause(false); this.W.ui.say(`<b>${p.name}.</b> It is on your wing.`, 3); } }; }) }];
    }
  save() { keep(this.K); }
  forget() { keep(null); }
}
const W_L = [];
// a cup, as tall as h
export function cup(g, h = 1) { g.push(0, 0, 0, 0, 0, 0, h); g.set({ l: 'timber', c: [.30, .20, .15], u: 2 }); g.push(0, .07, 0).box(.42, .14, .42, .02).pop(); g.set({ l: 'plastic', c: [1.5, .92, .22], m: 1, r: -.25 });
  g.push(0, .14, 0).lathe([[.001, 0], [.15, 0], [.13, .05], [.05, .10], [.04, .26], [.08, .32], [.22, .42], [.30, .62], [.33, .86], [.30, .86], [.24, .60], [.001, .44]], 18, { keep: 1 }).pop();
  for (const s of [-1, 1]) g.tube([[s * .30, .94, 0], [s * .46, .92, 0], [s * .47, .74, 0], [s * .33, .62, 0], [s * .22, .60, 0]], .022, 6, { keep: 1 }); g.pop(); }

// ---- white lines off everybody's wing tips: where they have been, and where the still air is
class Wakes {
  constructor(W, L) { this.W = W; this.L = L; const N = this.N = 16, n = L.length * 2 * N * 2, g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.d = new Float32Array(n * 3); this.k = new Float32Array(n * 2); const I = [];
    for (let r = 0; r < L.length * 2; r++) for (let i = 0; i < N - 1; i++) { const a = (r * N + i) * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2);
    } for (const [k, a, z] of [['position', this.p, 3], ['aD', this.d, 3], ['aK', this.k, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, z).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
    this.m = fx(W.R, g, {}, 'in vec3 aD; in vec2 aK; out vec2 vQ; void main(){ vec3 V=cameraPosition-position; vec3 w=normalize(cross(aD+1e-4,V)); vec3 p=position+w*aK.x*(.035+length(V)*.0016); vQ=aK; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', 'in vec2 vQ; out vec4 o; void main(){ float a=(1.-vQ.x*vQ.x)*vQ.y; o=vec4((uSunCol*.26+uSkyUp*.9)*a*uGain,a*.5); }', 22);
    this.m.visible = false; this.H = L.map(() => [[], []]); this.t = 0; this.v = new THREE.Vector3(); }
  update(dt, on) {
    if (!on) { if (this.m.visible) { this.m.visible = false; this.H = this.L.map(() => [[], []]); } return; } this.t -= dt; const add = this.t <= 0; if (add) this.t = .045; const N = this.N;
      this.L.forEach((r, j) => { const go = on.includes(r) && r.air && this.W.afar(r.x, r.z) < 190, s = go ? min(1, .25 + max(0, r.v - 17) / 9) : 0; for (let e = 0; e < 2; e++) { const H = this.H[j][e]; if (go) { const p = r.tip(e ? -1 : 1, this.v); if (add || !H.length) H.unshift([p.x, p.y, p.z, s]); else { H[0][0] = p.x; H[0][1] = p.y; H[0][2] = p.z; } } else if (add) H.pop(); if (H.length > N) H.length = N; for (let i = 0; i < N; i++) { const a = H[min(i, H.length - 1)], b = H[min(i + 1, H.length - 1)] || a, k = a && i < H.length ? a[3] * (1 - i / N) ** 1.3 : 0; for (let q = 0; q < 2; q++) { const o = ((j * 2 + e) * N + i) * 2 + q; if (a) { this.p[o * 3] = a[0]; this.p[o * 3 + 1] = a[1]; this.p[o * 3 + 2] = a[2]; this.d[o * 3] = a[0] - b[0]; this.d[o * 3 + 1] = a[1] - b[1]; this.d[o * 3 + 2] = a[2] - b[2]; } this.k[o * 2] = q ? 1 : -1; this.k[o * 2 + 1] = k * .7; } } } });
      const A = this.g.attributes; A.position.needsUpdate = A.aD.needsUpdate = A.aK.needsUpdate = true; this.m.visible = true; }
}
// ---- the wind along the course, as long thin streaks: some way ahead of you and a little behind
class Streaks {
  constructor(W) { this.W = W; const S = 8, n = round(130 * (W.R.quality.lod < .7 ? .6 : 1)), g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i <= S; i++) { P.push(-1, i / S, 0, 1, i / S, 0); if (i < S) { const k = i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2);
    } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); const R = new Float32Array(n * 4); for (let i = 0; i < R.length; i++) R[i] = Math.random(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(R, 4)); g.instanceCount = n;
    const t = this.t = W.R.own(new THREE.DataTexture(new Float32Array(1024 * 4), 1024, 1, THREE.RGBAFormat, THREE.FloatType)); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; this.u = { uF: { value: t }, uS: { value: 0 }, uN: { value: 2 } };
    this.m = fx(W.R, g, this.u, /* glsl */`in vec4 aR; uniform highp sampler2D uF; uniform float uS,uN; out vec3 vQ; vec4 at(float s){ s=clamp(s,0.,uN-1.001); int i=int(s); return mix(texelFetch(uF,ivec2(i,0),0),texelFetch(uF,ivec2(i+1,0),0),s-float(i)); }
      void main(){ float s0=uS-7.,h=s0+mod(aR.x*64.+uTime*(5.5+2.5*aR.y)-s0,64.),L=1.6+2.4*aR.w,s=h-position.y*L; vec4 q=at(s); vec3 p=q.xyz,d=normalize(at(s+.5).xyz-at(s-.5).xyz+1e-4),X=normalize(cross(d,vec3(0.,1.,0.))),Y=cross(X,d);
        float a=aR.z*6.28+s*.05,r=2.4+8.5*sqrt(aR.y)*(.8+.2*sin(s*.5+aR.x*9.)); p+=(X*cos(a)+Y*sin(a))*r; vec3 V=cameraPosition-p; float dd=length(V); vec3 W=normalize(cross(d,V)); p+=W*position.x*(.022+dd*.0013); float e=(h-s0)/64.;
        vQ=vec3(position.xy,(.20+.8*min(1.,q.w))*smoothstep(0.,.10,e)*smoothstep(1.,.75,e)*smoothstep(1.,6.,dd)*step(1.,s)*step(s,uN-2.)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`, 'in vec3 vQ; out vec4 o; void main(){ float a=(1.-vQ.x*vQ.x)*sin(clamp(vQ.y,0.,1.)*3.1416)*vQ.z*.46; o=vec4((uSunCol*.24+uSkyUp*.8+.10)*a*uGain,a*.5); }', 20); this.m.visible = false; }
  set(C) { this.C = C; this.m.visible = !!C; if (!C) return; const D = this.t.image.data; for (let i = 0; i < min(1024, C.n); i++) { const p = C.P[i]; D[i * 4] = p[0]; D[i * 4 + 1] = p[1]; D[i * 4 + 2] = p[2]; D[i * 4 + 3] = C.w[i]; } this.t.needsUpdate = true; this.u.uN.value = min(1024, C.n); }
  see(k) { this.u.uS.value += (k - this.u.uS.value) * (abs(k - this.u.uS.value) > 20 ? 1 : .2); }
}
export { Race, Dash }; void at;
