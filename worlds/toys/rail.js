// The wooden railway: a track that goes right round the rug, over a bridge and through a tunnel of books, and a small engine with three wagons
// that you can drive, load with blocks and marbles, or leave to run by itself when the great chain throws its switch.
import * as THREE from 'three';
import { wrap } from '../../engine/world.js';
import { Geo, curve } from '../../engine/gfx/geo.js';
import { TRACK, RAIL, STOPS, TUNNEL, HALT } from './plan.js';
import { C, paint, wood, shade, pale, book, stand, slope, letters, starShape } from './parts.js';
const { sin, cos, PI, max, min, abs, hypot, exp, sign, floor, atan2 } = Math, ease = (dt, k) => 1 - exp(-dt * k);
export function railway(W) {
  const g = new Geo(61), S = W.space, L = TRACK, q = {}, PR = [[1.30, 0], [1.30, .22], [1.22, .30], [.86, .30], [.83, .21], [.62, .21], [.59, .30], [0, .30], [-.59, .30], [-.62, .21], [-.83, .21], [-.86, .30], [-1.22, .30], [-1.30, .22], [-1.30, 0]], N = Math.round(L.len / 6.2), per = L.len / N;
  // lengths of beech, each with its own tone, joined by a dark peg
  for (let k = 0; k < N; k++) { const s0 = k * per + .03, s1 = (k + 1) * per - .03, tone = .88 + .22 * abs(sin(k * 5.1)); g.set(wood([1 * tone, .80 * tone, .54 * tone], { u: .3, r: -.05 }));
    g.surf((u, v) => { const p = PR[Math.round(u * (PR.length - 1))]; L.at(s0 + (s1 - s0) * v, q); const c = cos(q.ry), s = sin(q.ry); return [q.x + c * p[0], q.y + p[1], q.z - s * p[0]]; }, PR.length - 1, 8, { both: false, size: [3.2, per] }); L.at(s1 + .03, q); g.set({ l: 'beech', c: [.36, .20, .10], u: .8 });
    g.push(q.x, q.y + .302, q.z, q.ry).cyl(.26, .26, .012, 14, 2).pop(); }
  for (let s = 0; s < L.len; s += 2) { const a = L.at(s, {}), b = L.at(s + 2, {}), l = hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, k = (b.y - a.y) / l, ry = atan2(-uz, ux); if (a.y > .1 || b.y > .1) slope(W, [a.x, a.y + RAIL, a.z], [b.x, b.y + RAIL, b.z], 2.6, { t: .3 });
    else { S.deck((a.x + b.x) / 2, (a.z + b.z) / 2, l + .2, 2.6, () => RAIL, { ry }); W.loose.solid({ x: (a.x + b.x) / 2, y: RAIL / 2, z: (a.z + b.z) / 2, size: [l + .1, RAIL, 2.6], ry }); } void k; if (a.y > 1.2) S.box((a.x + b.x) / 2, (a.z + b.z) / 2, l, 2.7, { ry, y0: a.y - .3, y1: a.y + .15 }); }
  // the bridge: painted piers, arches between them, low rails
  const P = [15.2, 9.0, 5.4, -2.0, -5.8, -10.2], top = z => { const s = L.near(26.2, z).s; return L.at(s, {}); };
    P.forEach((z, i) => { const o = top(z), h = o.y; if (h < .5) return; const c = [C.coral, C.teal, C.mustard, C.teal, C.mustard, C.coral][i]; let y = 0;
    for (let n = 0; y < h - .02; n++) { const k = min(1.12, h - y); g.set(paint(n % 2 ? pale(c, .72) : c, { r: -.06 })); g.push(o.x, y + k / 2, z).box(2.3, k - .03, .95, .07).pop(); y += k; } S.box(o.x, z, 2.3, .95, { y0: 0, y1: h }); W.loose.solid({ x: o.x, y: h / 2, z, size: [2.3, h, .95] }); });
  for (const [z0, z1] of [[8.5, 5.9], [4.9, -1.5], [-2.5, -5.3]]) { const zc = (z0 + z1) / 2, w = z0 - z1, h = top(zc).y; g.set(paint(pale(C.red, .15), { r: -.06 }));
    for (const s of [-1, 1]) { const A = [], n = 14; for (let i = 0; i <= n; i++) { const a = PI * i / n; A.push([cos(a) * w / 2 * .94, h - 1.05 + sin(a) * .85]); } g.push(top(zc).x + s * 1.0 - .1, 0, zc, PI / 2).extrude([[w / 2, h - 1.05], [w / 2, h - .02], [-w / 2, h - .02], [-w / 2, h - 1.05], ...A.slice(1, -1).reverse()], .22).pop(); } }
  g.set(paint(C.cream, { r: -.05 })); for (const s of [-1.24, 1.24]) { const R = []; for (let z = 14; z >= -9; z -= 1) { const o = top(z); R.push([o.x + s, o.y + .95, z]); if (z % 2 === 0) g.push(o.x + s, o.y + .6, z).box(.12, .75, .16, .02).pop(); } g.tube(R, .085, 6, { keep: 1 }); }
  // the tunnel: two stacks of books with two more across, and a picture book leaning on them as a way up
  const T = TUNNEL, bk = (x, y, z, w, h, d, c, r, o) => { g.push(x, y, z, r); book(g, w, h, d, c, o); g.pop(); stand(W, x, y, z, abs(cos(r)) > .7 ? w : d, h, abs(cos(r)) > .7 ? d : w, { mat: 'card' }); };
    [[0, 1.2, C.plum, ''], [1.2, 1.15, C.teal, 'TIDES'], [2.35, 1.1, C.mustard, 'KNOTS AND ROPES'], [3.45, 1.2, C.coral, 'THE LONG WAY HOME']].forEach(([y, h, c, t], i) => bk(-18.25, y, T.z + (i % 2 ? .15 : -.1), 2.5, h, T.len - (i % 2) * .4, c, PI, {}));
    [[0, 1.15, C.blue, 'MAPS'], [1.15, 1.2, C.red, 'SEA BIRDS'], [2.35, 1.15, C.green, 'SMALL ENGINES'], [3.5, 1.15, C.mustard, 'RAIN']].forEach(([y, h, c, t], i) => bk(-12.6, y, T.z + (i % 2 ? -.15 : .1), 2.4, h, T.len - (i % 2) * .3, c, PI, { title: t }));
  bk(-15.4, 4.65, T.z - .1, 6.4, 1.15, 8.2, C.teal, PI / 2, { title: 'A BOOK OF CLOUDS', face: 'CLOUDS', faceH: .9 }); bk(-15.3, 5.80, T.z + .2, 5.0, 1.15, 6.2, C.coral, PI / 2 + .05, {});
    { const p = slope(W, [-12.1, .30, 17.6], [-12.1, 4.72, 8.74], 3.4, { t: .5, mat: 'card' }); g.push(p.x, p.y, p.z, p.ry, 0, p.rz).push(0, -.58, 0, 0); g.set({ l: 'fabric', c: [.16, .34, .56], u: .5, r: -.2 }); g.box(p.len + .3, .14, 3.5, .05, 40); g.push(0, .5, 0).box(p.len + .3, .14, 3.5, .05, 40).pop(); g.set({ l: 'card', c: [.9, .85, .72], u: 1.4 });
    g.push(0, .25, 0).box(p.len, .38, 3.2, .02, 40).pop(); g.set(paint(C.cream)); g.push(0, .575, 0, 0, -PI / 2); g.push(-.4, 0, .005).extrude(starShape(1.0), .012, { back: false, sides: false }).pop(); g.push(2.6, 0, 0, 0, 0, -PI / 2); letters(g, 'UP', 1.0, .07, 1); g.pop().pop().pop().pop(); }
  // halts: a small platform, a name on a post, a lamp
  STOPS.forEach((o, i) => { L.at(o.s, q); const side = i === 0 ? 1 : i === 1 ? 1 : -1, c = cos(q.ry), s = sin(q.ry), X = d => [q.x + c * d * side, q.z - s * d * side], [px, pz] = X(2.75); g.push(px, 0, pz, q.ry); g.set(paint([C.teal, C.coral, C.mustard][i])); g.push(0, .22, 0).box(1.9, .44, 6.4, .06).pop(); g.set(wood([.94, .72, .48], { u: .4 }));
    for (let k = 0; k < 8; k++) g.push(0, .47, -2.8 + k * .8).box(2.0, .10, .74, .02).pop(); g.set(paint(C.cream)); g.push(side * .6, 0, -2.4).cyl(.09, .07, 3.4, 8).pop(); g.push(side * .6, 0, 2.4).cyl(.09, .07, 3.4, 8).pop(); g.set(paint([C.teal, C.coral, C.mustard][i], { r: -.1 })); g.push(side * .6, 3.0, 0).box(.16, .95, 5.4, .06).pop();
    g.set(paint(C.cream)); for (const f of [-1, 1]) { g.push(side * .6 + f * .10, 3.0, 0, f * PI / 2); letters(g, o.name.toUpperCase(), .44, .045); g.pop(); } g.pop(); stand(W, px, 0, pz, 1.9, .52, 6.4, { ry: q.ry }); { const [bx, bz] = X(3.35); W.space.box(bx, bz, .3, 5.4, { y0: 2.5, y1: 3.5, ry: q.ry }); } o.at = X(2.2); });
  W.add(g, { cells: [22, 22] }); train(W); void shade; void curve; void floor;
}
// ---- the train itself
export const CARS = [{ d: 0, len: 4.0, half: 1.35 }, { d: 4.35, len: 3.5, half: 1.15 }, { d: 8.25, len: 3.5, half: 1.15 }, { d: 12.15, len: 3.5, half: 1.15 }], TOP = 9.5, R = .52;
function train(W) {
  const M = W.mat({}), mesh = f => { const g = new Geo(63); f(g); return W.add(g, { actor: true, parent: W.root }); }, disk = (g, x, y, z, r, t, c) => { g.set(paint(c, { r: -.1 })); g.push(x, y, z, 0, 0, PI / 2).push(0, -t / 2, 0).cyl(r, r, t, 20).pop().pop(); }; void M;
  const engine = mesh(g => { const e = [.70, .10, .07], b = shade(C.teal, .9); g.set(paint(b, { r: -.12 })); g.push(0, .78, 0).box(1.55, .34, 3.9, .08).pop(); g.set(paint(e, { r: -.16 })); g.push(0, 1.62, -.15, 0, PI / 2).push(0, 0, 0).lathe([[.001, 0], [.60, 0], [.70, .10], [.70, 1.9], [.60, 2.0], [.001, 2.02]], 26, { keep: 1 }).pop().pop();
    g.set({ l: 'plastic', c: C.brass, m: .7, r: -.15 }); for (const z of [.10, .85, 1.55]) g.push(0, 1.62, z, 0, PI / 2).lathe([[.70, -.05], [.735, -.04], [.735, .04], [.70, .05]], 26, { keep: 1 }).pop(); g.push(0, 1.62, 1.88, 0, PI / 2).cyl(.40, .34, .10, 20, 2).pop();
    g.push(0, 2.2, .75).lathe([[.26, 0], [.30, .2], [.20, .42], [.001, .5]], 16, { keep: 1 }).pop(); g.set(paint(b, { r: -.12 })); g.push(0, 2.2, 1.45).lathe([[.20, 0], [.20, .55], [.36, .95], [.38, 1.05], [.24, 1.05], [.20, .8]], 18, { keep: 1 }).pop();
    g.set(paint(e, { r: -.16 })); g.push(0, 1.35, -1.75).box(1.5, .8, .14, .04).pop(); for (const s of [-1, 1]) g.push(s * .70, 1.40, -1.1).box(.12, .9, 1.4, .04).pop(); g.set(wood([.8, .56, .34], { u: .6 })); g.push(0, 1.08, -1.25).box(1.3, .14, .8, .04).pop(); g.set({ l: 'plastic', c: C.brass, m: .7 });
      for (const [x, z] of [[-.68, -.45], [.68, -.45], [-.68, -1.72], [.68, -1.72]]) g.push(x, 1.8, z).cyl(.05, .05, 1.75, 7).pop(); g.set(paint(b, { r: -.12 })); g.surf((u, v) => { const a = (u - .5) * 2.0; return [sin(a) * 1.05, 3.52 + cos(a) * .55 - .55 + .10, -2.0 + v * 1.8]; }, 10, 1, { thick: .10 }); g.set(paint(C.cream));
      g.push(0, .60, 1.98).box(1.5, .30, .12, .03).pop(); g.set(paint(C.ink)); for (const s of [-.45, .45]) g.push(s, .62, 2.02, 0, PI / 2).cyl(.14, .16, .16, 12).pop(); g.set({ l: 'plastic', c: [1, .85, .55], g: 3.5 }); g.push(0, 1.62, 1.98, 0, PI / 2).cyl(.17, .17, .05, 14).pop(); g.set(paint(C.cream));
      for (const f of [-1, 1]) { g.push(f * .77, 1.42, -1.1, f * PI / 2); letters(g, '4', .5, .05); g.pop(); }
    // an arm on the off side that knocks the last line over as the engine arrives
    g.set({ l: 'plastic', c: C.brass, m: .7 }); g.push(-1.15, 1.35, .6).box(.95, .12, .16, .03).pop(); g.push(-1.62, 1.35, .6).sphere(.16, 10, 8).pop(); });
  const wag = c => g => { g.set(paint(shade(c, .55))); g.push(0, .74, 0).box(1.5, .26, 3.3, .06).pop(); g.set(paint(c, { r: -.1 })); for (const s of [-1, 1]) { for (const y of [1.12, 1.56]) { g.push(s * .92, y, 0).box(.13, .40, 3.5, .04).pop(); g.push(0, y, s * 1.70).box(1.9, .40, .13, .04).pop(); } } g.set(wood([1, .82, .58], { u: .5 }));
    g.push(0, .90, 0).box(1.78, .08, 3.34, .02).pop(); g.set(paint(C.cream)); for (const s of [-1, 1]) for (const z of [-1.2, 1.2]) g.push(s * .99, 1.33, z).box(.05, .84, .16, .015).pop(); for (const s of [-1, 1]) g.push(s * .995, 1.34, 0, s * PI / 2).extrude(starShape(.26), .03, { back: false }).pop(); g.set({ l: 'plastic', c: C.steel, m: .8 });
    g.tube([[0, .72, 1.6], [0, .72, 2.05]], .06, 6, { keep: 1 }); g.push(0, .72, 2.08, PI / 2).tube(Array.from({ length: 11 }, (_, i) => [cos(i / 10 * PI * 2) * .11, sin(i / 10 * PI * 2) * .11, 0]), .035, 5, { keep: 1 }).pop(); };
  const cars = [engine, mesh(wag([.92, .58, .12])), mesh(wag([.20, .50, .44])), mesh(wag([.24, .40, .66]))]; const wg = new Geo(64); wg.set(paint([.80, .56, .30], { r: -.05 })); wg.push(0, 0, 0, 0, 0, PI / 2).push(0, -.14, 0).lathe([[.001, 0], [R - .06, 0], [R, .05], [R, .23], [R - .06, .28], [.001, .28]], 22, { keep: 1 }).pop().pop();
    wg.set(paint(C.cream)); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; wg.push(s * .145, sin(a) * .28, cos(a) * .28, 0, 0, PI / 2).cyl(.07, .07, .01, 8).pop(); } wg.set({ l: 'plastic', c: C.brass, m: .7 }); for (const s of [-1, 1]) wg.push(s * .16, 0, 0).sphere(.10, 8, 6).pop();
  const wm = new THREE.InstancedMesh(wg.geometry(), W.mat({}), 16); wm.frustumCulled = false; wm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); W.R.add(wm, { actor: true, cast: true, parent: W.root });
  // what loose things feel: a floor and four sides for each wagon, one lump for the engine
  const F = W.loose, kin = CARS.map((c, i) => i ? [[0, .84, 0, 1.8, .20, 3.4], [.93, 1.3, 0, .16, .95, 3.5], [-.93, 1.3, 0, .16, .95, 3.5], [0, 1.3, 1.70, 1.9, .95, .16], [0, 1.3, -1.70, 1.9, .95, .16]] : [[0, 1.45, .1, 1.5, 1.8, 3.9],
    [-1.2, 1.35, .6, 1.0, .5, .3]]).map(L => L.map(([x, y, z, w, h, d]) => { const b = F.mover({ x: 0, y: 0, z: 0, size: [w, h, d], mat: 'wood' }); b.o = [x, y, z]; b.part = 'train'; return b; }));
  const T = W.train = new Train(W, cars, wm, kin); T.s = HALT; T.lay(0, true); T.solid = CARS.map((c, i) => W.space.mover({ x: 0, z: 0, hw: .98, hd: c.len / 2 - .1, c: 1, s: 0, y0: 0, y1: i ? 1.7 : 2.4, cam: false, v: [0, 0] })); T.lay(0, true);
}
export class Train {
  scheme = 'train'; camera = { dist: 9.2, up: 3.3, side: 0, lazy: 1.7, rest: .36, wide: 7, stiff: 6, high: 1.2, low: -.1, fov: 56 };
  constructor(W, cars, wheels, kin) { Object.assign(this, { W, cars, wheels, kin, s: 0, v: 0, thr: 0, brk: 0, roll: 0, auto: null, made: new Set(), puff: 0, p: CARS.map(() => ({ x: 0, y: 0, z: 0, ry: 0, rx: 0 })) }); this.m = new THREE.Matrix4(); this.w = new THREE.Matrix4(); }
  who = null; // whoever sits at the throttle
  enter() { this.who = this.W.who; this.W.me.act = 'drive'; this.W.me.seat = .52; this.W.me.speed = 0; this.auto = null; }
  leave() { this.thr = this.brk = 0; const m = this.W.me; m.rx = m.rz = 0; m.act = ''; m.seat = undefined; }
  // a player at the throttle
  update(dt, I, cam) {
    void cam; const push = I.assist ? max(I.value('go'), -I.move.y > .2 ? min(1, -I.move.y * 1.2) : 0) : I.value('go'), back = I.assist ? max(I.value('brake'), I.move.y > .4 ? 1 : 0) : I.value('brake'); this.thr += (push - this.thr) * ease(dt, 4); this.brk = back; if (I.pressed('bell')) this.whistle(); const p = this.p[0], m = this.W.me;
      m.x = p.x - sin(p.ry) * 1.25; m.z = p.z - cos(p.ry) * 1.25; m.y = p.y + 1.02 - .30; m.ry = p.ry; m.rx = p.rx; m.speed = 0; m.air = 0; if (I.device === 'pad' && (this.tk = (this.tk || 0) - dt) < 0) { this.tk = .16; const k = abs(this.v) / TOP; if (k > .05) I.rumble(.05 + .08 * k, .10 + .18 * k, 120); }
    return { x: p.x, y: p.y, z: p.z, ry: p.ry, speed: abs(this.v), fast: max(0, abs(this.v) / TOP - .5), slope: 0 };
  }
  whistle() { const p = this.p[0], W = this.W; W.sound.play('whistle', { x: p.x, y: p.y, z: p.z }); for (let i = 0; i < 6; i++) W.puff(p.x + sin(p.ry) * 1.45, p.y + 3.4, p.z + cos(p.ry) * 1.45, .3, 1.6 + i * .3, [2.3, 2.3, 2.4], .5, 1.4); }
  // every frame, driven or not
  tick(dt) { return this.W.as(this.who, () => this.tick1(dt)); }
  tick1(dt) {
    const W = this.W, L = TRACK, mine = W.mover === this, q = L.at(this.s, this.q ||= {}), a = this.auto; let go = mine ? this.thr : 0, br = mine ? this.brk : 1;
      if (a) { let left = a.to - this.s; left = ((left % L.len) + L.len) % L.len; if (left > L.len - 1) left = 0; const want = min(a.v, Math.sqrt(2 * 5 * max(0, left - .05))); this.v += max(-9 * dt, min(4.5 * dt, want - this.v)); go = br = 0; if (left < .12) { this.v = 0; this.auto = null; a.done?.(); } }
    else { this.v += go * 5.2 * dt * (1 - max(0, this.v) / TOP); if (br > .1) { if (this.v > .05) this.v = max(0, this.v - 8.5 * br * dt); else if (mine) this.v = max(-3.6, this.v - 3.4 * br * dt); else this.v = min(0, this.v + 7 * dt); } else if (this.v < 0) this.v = min(0, this.v + 3 * dt);
      this.v -= q.slope * 5 * dt * (abs(this.v) > .15 || go > .1 ? 1 : 0); this.v *= exp(-dt * (go > .05 ? .02 : .22)); if (abs(this.v) < .05 && go < .05 && br < .1) this.v = 0; }
    this.lay(dt); const k = abs(this.v) / TOP; W.sound.rate('rails', min(1, k * 1.3), k); if (go > .1 || a && this.v > .5) { this.puff += dt * (1.5 + abs(this.v) * .75); if (this.puff > 1) { this.puff = 0; const p = this.p[0]; W.puff(p.x + sin(p.ry) * 1.45, p.y + 3.4, p.z + cos(p.ry) * 1.45, .24, 1.3, [2.2, 2.2, 2.3], .34, 1.5); } }
    if (mine) { const at = STOPS.findIndex(o => { const d = abs(((this.s - o.s) % L.len + L.len * 1.5) % L.len - L.len / 2); return d < 3.2; });
      if (at >= 0 && abs(this.v) < .15 && this.last !== at && this.far > 8) { this.last = at; this.made.add(at); this.far = 0; W.sound.play('chime', { f: [523, 587, 698][at], k: .8 });
      W.tell?.('halts', this.made.size); W.ui.say(`<b>${STOPS[at].name}.</b> ${this.made.size === 3 ? 'That\'s all three halts. A proper timetable.' : ['Mind the fringe.', 'Theatre on one side, desk on the other.', 'All change for the blanket hill.'][at]}`, 4); W.stopped?.(at); } this.far = (this.far ?? 0) + abs(this.v) * dt; if (at < 0) this.last = -1; }
  }
  // put every car where it belongs on the line
  lay(dt, now) {
    this.idle = this.v === 0 && this.s === this.laid ? (this.idle || 0) + 1 : 0; this.laid = this.s; if (!now && this.idle > 4) return; // it stands: everything lies where it lay
    const L = TRACK, W = this.W; this.s = ((this.s + this.v * dt) % L.len + L.len) % L.len; this.roll += this.v * dt / R; const f = this.fa ||= {}, r = this.ra ||= {}, M = this.m, w = this.w; let n = 0; CARS.forEach((c, i) => {
      L.at(this.s - c.d + c.half, f); L.at(this.s - c.d - c.half, r); const p = this.p[i], ox = p.x, oy = p.y, oz = p.z, or = p.ry; p.x = (f.x + r.x) / 2; p.z = (f.z + r.z) / 2; p.y = (f.y + r.y) / 2 + RAIL - .10; p.ry = atan2(f.x - r.x, f.z - r.z); p.rx = -atan2(f.y - r.y, 2 * c.half);
        const jig = .012 * sin(this.roll * 2.1 + i * 2) * min(1, abs(this.v) / 5), o = this.cars[i]; o.position.set(p.x, p.y + abs(jig), p.z); o.rotation.set(p.rx, p.ry, jig, 'YXZ'); o.updateMatrixWorld(true);
      for (const [x, z] of [[.72, c.half - .15], [-.72, c.half - .15], [.72, -c.half + .15], [-.72, -c.half + .15]]) { w.makeRotationX(this.roll); w.setPosition(x, R + .05, z); M.multiplyMatrices(o.matrixWorld, w).toArray(this.wheels.instanceMatrix.array, n++ * 16); }
      // the loose world: speeds first, places after the step (settle)
      const h = dt || 1 / 60, vx = now ? 0 : (p.x - ox) / h, vy = now ? 0 : (p.y - oy) / h, vz = now ? 0 : (p.z - oz) / h, wy = now ? 0 : wrap(p.ry - or) / h, go = abs(vx) + abs(vz) > .01;
        for (const b of this.kin[i]) { const c0 = cos(p.ry), s0 = sin(p.ry), [bx, by, bz] = b.o, cr = cos(p.rx), sr = sin(p.rx), y1 = by * cr - bz * sr, z1 = by * sr + bz * cr, X = p.x + bx * c0 + z1 * s0, Y = p.y + y1, Z = p.z - bx * s0 + z1 * c0; b.x = X - vx * h; b.y = Y - vy * h; b.z = Z - vz * h; b.turn(p.rx, p.ry, 0);
        b.vx = go ? vx + wy * (Z - p.z) : 0; b.vy = go ? vy : 0; b.vz = go ? vz - wy * (X - p.x) : 0; b.wx = b.wz = 0; b.wy = go ? wy : 0; if (go) b.asleep = false; else if (!b.asleep) b.asleep = true; if (now) { b.x = X; b.y = Y; b.z = Z; } }
      const q = this.solid?.[i]; if (q) { q.x = p.x; q.z = p.z; q.c = cos(p.ry); q.s = sin(p.ry); q.y0 = p.y; q.y1 = p.y + (i ? 1.6 : 2.4); q.v[0] = vx; q.v[1] = vz; } }); this.wheels.instanceMatrix.needsUpdate = true; void W;
  }
  // straight back to the first halt with everything it carries, so that the road is clear for a race
  home() {
    const W = this.W, had = W.loose.list.filter(b => b.im && !b.kin && !b.held && !b.off && !b.chain && b.y > this.p[1].y && b.y < this.p[1].y + 8).map(b => [b, this.over(b.x, b.z)]).filter(q => q[1]).map(([b, i]) => { const p = this.p[i], c = cos(p.ry), s = sin(p.ry), x = b.x - p.x, z = b.z - p.z; return [b, i, x * c - z * s, b.y - p.y, x * s + z * c]; });
    this.auto = null; this.v = 0; this.s = HALT; this.lay(0, true); for (const [b, i, x, y, z] of had.sort((u, v) => u[3] - v[3])) { const p = this.p[i], c = cos(p.ry), s = sin(p.ry); W.loose.place(b, p.x + x * c + z * s, p.y + y + .02, p.z - x * s + z * c, p.ry); }
  }
  // which wagon a place is over, if any
  over(x, z) { for (let i = 1; i < 4; i++) { const p = this.p[i], dx = x - p.x, dz = z - p.z, a = dx * cos(p.ry) - dz * sin(p.ry), b = dx * sin(p.ry) + dz * cos(p.ry); if (abs(a) < 1.2 && abs(b) < 1.9) return i; } return 0; }
}
void sign;
