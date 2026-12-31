// The great chain: dominoes, a marble run, a bridge made of a matchbox, a cotton reel that rolls under the bed, a seesaw, a string with a bell,
// the train, and last of all the curtain of the toy theatre. All of it is really knocked over; the only trick is a kind hand (kindly) that gives
// the next piece a nudge when a link has stood still too long, so that it always gets there.
import * as THREE from 'three';
import { Geo } from '../../engine/gfx/geo.js';
import { DOM, L1, STEP1, RUN, PLANK, L3, BOOKS, LANE, L5, SEESAW, SIGNAL, BELL, HALT, L6, PIECES, REDAT, TRACK, THEATRE, RUG } from './plan.js';
import { C, paint, wood, shade, pale, domino, reel, book, slope, stand, starShape } from './parts.js';
const { sin, cos, PI, max, min, abs, hypot, exp, atan2 } = Math, clamp = (v, a, b) => max(a, min(b, v));
const HUE = [C.coral, [.93, .46, .10], C.yellow, C.leaf, C.teal, C.sky, [.30, .24, .60], C.rose], BALL = .45, REEL = { r: .9, h: 1.5 }, BOX = [3.0, 1.5, 2.3], SPAN = PLANK[1] - PLANK[0];
export class Chain {
  // what each of two players sees of it is their own: whether the camera goes along, and where it is
  get film1() { return this.W.film ||= { mine: false, watching: false, fresh: 0, eye: new THREE.Vector3(), look: new THREE.Vector3() }; }
  get mine() { return this.film1.mine; } set mine(v) { this.film1.mine = v; } get watching() { return this.film1.watching; } set watching(v) { this.film1.watching = v; } get fresh() { return this.film1.fresh; } set fresh(v) { this.film1.fresh = v; } get eye() { return this.film1.eye; } get look() { return this.film1.look; }
  constructor(W) { this.W = W; this.lines = []; this.state = 'ready'; this.t = 0; this.stage = 0; this.idle = 0; this.ends = 0; this.bell = 0; this.arm = 0; this.green = 0; this.nudges = 0; }
  // ---- setting it out
  build() {
    const W = this.W, L = W.loose, g = new Geo(91), S = W.space, ground = (x, z) => W.ground(x, z, 1); // steps under the end of the first line, and under the third
    const under = (x, y, z, ry, h, w, c, d = DOM.gap - .02) => { g.push(x, y, z, ry); g.set(paint(c, { r: -.05 })); g.push(0, h / 2, 0).box(w, h, d, .05).pop(); g.pop(); stand(W, x, y, z, w, h, d, { ry, y0: y - .5 }); };
    const lay = (Q, n, up, tint, seg) => { const out = [], q = {}; for (let i = 0; i < n; i++) { let s = i * DOM.gap; Q.at(s, q);
      for (const e of [0, .22, -.22, .4, -.4, .6]) { Q.at(s + e, q); const y = [[.6, .2], [-.6, .2], [.6, -.2], [-.6, -.2]].map(([a, b]) => ground(q.x + cos(q.ry) * a + sin(q.ry) * b, q.z - sin(q.ry) * a + cos(q.ry) * b)); if (max(...y) - min(...y) < .01) break; } const h = up(i, s, q);
      const b = L.box({ x: q.x, y: ground(q.x, q.z) + h + DOM.h / 2, z: q.z, ry: q.ry - PI / 2, size: [DOM.d, DOM.h, DOM.w], mat: 'paint', f: .24, e: .05, tint: tint(i), name: 'domino' }); b.asleep = true; b.chain = true; b.seg = seg; b.n = i; b.home = [b.x, b.y, b.z, q.ry - PI / 2]; b.dir = q.ry; out.push(b); } this.lines.push(out); return out; };
    // first line, with its stair of bricks
    { const n = Math.floor(L1.len / DOM.gap + .01) + 1, n0 = Math.ceil(STEP1[0] / DOM.gap), h = i => clamp(i - n0 + 1, 0, STEP1[1]) * STEP1[2]; const A = lay(L1, n, i => h(i), i => i === REDAT ? [1, 1, 1] : HUE[i % 8], 0); for (let i = n0; i < n; i++) { const b = A[i]; under(b.x, 0, b.z, b.dir, h(i), 2.0, pale(HUE[(i + 3) % 8], .25)); } this.red = A[REDAT];
      this.red.off = true; }
    // the marble run: a wooden trough on legs of blocks, falling a little all the way round two walls
    { const q = {}, a = 1.0, prof = [[a, .42], [a, -.12], [-a, -.12], [-a, .42], [-a + .2, .42], [-a + .22, .04], [-.3, -.02], [.3, -.02], [a - .22, .04], [a - .2, .42], [a, .42]].reverse(), piece = (s0, s1, c) => { const n = max(2, Math.ceil((s1 - s0) / 1.2)); g.set(wood(c, { u: .35 }));
      g.surf((u, v) => { const p = prof[Math.round(u * (prof.length - 1))]; RUN.at(s0 + (s1 - s0) * v, q); return [q.x + cos(q.ry) * p[0], q.y + p[1], q.z - sin(q.ry) * p[0]]; }, prof.length - 1, n, { both: false, size: [3, s1 - s0] }); }; const cuts = [0, 8, 16, 24, 31, 38, PLANK[0]], c2 = [PLANK[1], 55, 62, RUN.len];
      [cuts, c2].forEach(K => K.slice(1).forEach((s, i) => piece(K[i] + .02, s - .02, [1, .82 - .10 * (i % 2), .56 - .10 * (i % 2)])));
      for (let s = 0; s < RUN.len; s += 1.6) { const s1 = min(RUN.len, s + 1.6), m = (s + s1) / 2; if (m > PLANK[0] - .4 && m < PLANK[1] + .4) continue; this.trough(s, s1); } for (let s = 4; s < RUN.len - 3; s += 7.2) { if (abs(s - (PLANK[0] + PLANK[1]) / 2) < 1.6) continue; RUN.at(s, q); let y = 0, i = 0; const h = q.y - .14;
        while (y < h - .05) { const k = min(.95, h - y); g.set(paint(i % 2 ? C.cream : HUE[Math.floor(s) % 8], { r: -.05 })); g.push(q.x, y + k / 2, q.z, q.ry).box(1.5, k - .02, 1.1, .06).pop(); y += k; i++; } } for (const s of [PLANK[0] - .7, PLANK[1] + .7]) { RUN.at(s, q); const h = q.y - .14; g.set(paint(C.red));
        g.push(q.x, h / 2, q.z, q.ry).box(2.1, h, .9, .06).pop(); }
      RUN.at(.55, q); this.ballHome = [q.x, q.y + BALL + .01, q.z]; }
    // the third line: up three steps, over two books and the matchbox between them
    { const n = Math.floor(L3.len / DOM.gap + .01) + 1, B = BOOKS, up = (i, s, q) => q.z < B.a[0] + .3 ? B.y : q.z < B.a[0] + 1.6 ? 1.0 : q.z < B.a[0] + 2.9 ? .5 : 0, A = lay(L3, n, up, i => HUE[(i + 4) % 8], 1);
      for (const b of A) { const h = b.y - DOM.h / 2; if (h > .1 && h < 1.4) under(b.x, 0, b.z, b.dir, h, 2.0, pale(HUE[(b.n + 1) % 8], .3)); } for (const [z0, z1, c, t] of [[...B.a, C.plum, 'TIDES'], [...B.b, C.teal, 'HOW THINGS ROLL']]) { g.push(B.x, 0, (z0 + z1) / 2, PI / 2); book(g, z0 - z1, B.y, B.w, c, { bands: false }); g.pop();
      stand(W, B.x, 0, (z0 + z1) / 2, B.w, B.y, z0 - z1, { mat: 'card' }); void t; } this.over = A.filter(b => b.z < B.a[1] + .25 && b.z > B.b[0] - .25); for (const b of this.over) b.off = true; }
    // the reel's ramp, and the fifth and sixth lines
    { const R = LANE.ramp, p = slope(W, [LANE.x, .02, R[1]], [LANE.x, BOOKS.y, R[0]], LANE.w, { t: .16 }); g.push(p.x, p.y - .08, p.z, p.ry, 0, p.rz); g.set(wood([1, .82, .5], { u: .35 })); g.box(p.len + .1, .16, LANE.w, .03, 40).pop(); this.reelHome = [LANE.x, BOOKS.y + REEL.r, 18.35];
      } lay(L5, Math.floor(L5.len / DOM.gap + .01) + 1, () => 0, i => HUE[i % 8], 2); lay(L6, Math.floor(L6.len / DOM.gap + .01) + 1, () => 0, i => HUE[(i * 3) % 8], 3);
    W.add(g, { cells: [22, 22] });
    // the seesaw, turning on a pin
    { const s = SEESAW, h = new Geo(92); h.set(wood([1, .78, .48], { u: .5 })); h.box(s.len, .22, 1.5, .05); h.set(paint(C.coral)); for (const e of [-1, 1]) h.push(e * (s.len / 2 - .5), .12, 0).box(.8, .03, 1.5, .01).pop(); h.set(paint(C.cream)); h.push(-s.len / 2 + .5, .14, 0, 0, -PI / 2).extrude(starShape(.26), .01, { back: false, sides: false }).pop();
      this.see = L.box({ x: s.x, y: s.y, z: s.z, size: [s.len, .22, 1.5], mat: 'wood', name: 'seesaw' }).pin(0, 0, 1); this.see.chain = true; this.see.home = [s.x, s.y, s.z, 0]; this.see.turn(0, 0, -s.tilt); this.see.asleep = true; this.see.ghost = true; const m = W.mat({ tint: 1 }); L.show(W.R, m, h.geometry(), [this.see], { parent: W.root });
      const f = new Geo(93); f.set(paint(C.teal)); f.push(s.x, 0, s.z - .9).extrude([[-.8, 0], [.8, 0], [.12, s.y + .1], [-.12, s.y + .1]], .2).pop(); f.push(s.x, 0, s.z + .7).extrude([[-.8, 0], [.8, 0], [.12, s.y + .1], [-.12, s.y + .1]], .2).pop(); W.add(f); }
    // the missing pieces themselves
    const T = W.mat({ tint: 1 }), P = this.pieces = PIECES.map((o, i) => { let b; const at = { x: o.at[0], y: o.at[1], z: o.at[2], name: o.name, tint: [1, 1, 1] }; if (o.id === 'red') b = L.box({ ...at, y: at.y + DOM.d / 2 + .62, size: [DOM.d, DOM.h, DOM.w], rz: PI / 2, ry: .4, mat: 'paint', f: .24, e: .05 });
      else if (o.id === 'marble') b = L.ball({ ...at, y: at.y + BALL, r: BALL, mat: 'glass', roll: .02 }); else if (o.id === 'plank') b = L.box({ ...at, y: at.y + .5, size: [SPAN - .1, .30, 2.0], ry: .5, mass: 2, mat: 'wood' }); else if (o.id === 'matchbox') b = L.box({ ...at, y: at.y + BOX[1] / 2, size: BOX, ry: .7, mass: 2, mat: 'card' });
      else if (o.id === 'reel') b = L.post({ ...at, y: at.y + REEL.h / 2, r: REEL.r, h: REEL.h, mat: 'wood', roll: .012, f: .5, e: .02 }); else b = L.box({ ...at, y: at.y + .55, size: [1.0, 1.1, 1.0], ry: .3, mass: 1.6, mat: 'metal' }); b.piece = { ...o, i }; b.start = [b.x, b.y, b.z, b.qx, b.qy, b.qz, b.qw]; return b; });
    const show = (f, i) => { const q = new Geo(94 + i); f(q); L.show(W.R, T, q.geometry(), [P[i]], { parent: W.root }); }; show(q => q.add(domino({ a: 2, b: 6 }), [.72, .05, .035]), 0);
      show(q => { q.set({ l: 'plastic', c: [1, 1, 1], r: -.38 }); q.sphere(BALL, 30, 20, 1, (u, v) => { const a = u * PI * 2 + v * 5.5, k = sin(a * 2) * sin(v * PI), w = sin(a * 2 + 1.4) * sin(v * PI); return k > .45 ? [.12, .36, .78, 1] : w > .62 ? [.98, .74, .20, 1] : [.62, .82, .84, 1]; }); }, 1);
      show(q => { q.set(paint(C.red, { r: -.05 })); q.box(SPAN - .1, .14, 2.0, .04); for (const s of [-1, 1]) q.push(0, .17, s * .9).box(SPAN - .1, .44, .2, .05).pop(); q.set(paint(C.cream)); for (const x of [-1.5, 0, 1.5]) q.push(x, .075, 0, 0, -PI / 2).extrude(starShape(.34), .01, { back: false, sides: false }).pop(); }, 2);
    show(q => { const [w, h, d] = BOX; q.set({ l: 'card', c: [.86, .30, .14], u: .5 }); q.box(w, h, d, .03); q.set({ l: 'card', c: [.94, .82, .56], u: .6 }); q.push(0, h / 2 + .004, 0).box(w * .82, .01, d * .74, .002).pop(); q.set(paint(C.teal));
      q.push(-.55, h / 2 + .012, .1, 0, -PI / 2).extrude(starShape(.52, 8, .7), .008, { back: false, sides: false }).pop(); q.push(.6, h / 2 + .012, 0, 0, -PI / 2).box(.9, .16, .01, .002).pop(); q.set({ l: 'rubber', c: [.16, .07, .05], u: 1.4 }); for (const s of [-1, 1]) q.push(s * (w / 2 + .004), 0, 0).box(.012, h * .7, d * .92, .002).pop();
      q.set({ l: 'card', c: [.9, .86, .74], u: .8 }); for (const s of [-1, 1]) q.push(0, 0, s * (d / 2 + .003)).box(w * .92, h * .82, .01, .002).pop(); }, 3); show(q => reel(q, REEL.r, REEL.h, [.80, .14, .22]), 4);
      show(q => { q.set({ l: 'plastic', c: [.95, .62, .20], m: .8, r: -.24 }); q.push(0, -.5, 0).lathe([[.48, 0], [.50, .05], [.40, .22], [.33, .62], [.22, .82], [.001, .88]], 26, { keep: 1 }).lathe([[.46, 0], [.36, .24], [.28, .6], [.001, .78]].reverse(), 26, { keep: 1 }).pop();
      q.push(0, .46, 0).tube(Array.from({ length: 13 }, (_, i) => [cos(i / 12 * PI * 2) * .12, sin(i / 12 * PI * 2) * .12, 0]), .035, 6, { keep: 1 }).pop(); q.push(0, -.50, 0).sphere(.11, 10, 8).pop(); q.set(paint(C.red)); q.push(0, .36, .0).box(.5, .10, .12, .03).pop(); }, 5);
    const all = this.lines.flat(); L.show(W.R, T, domino().geometry(), all, { parent: W.root }); this.red.tint = [.72, .05, .035];
      this.gaps = [[this.red.home[0], this.red.home[1], this.red.home[2], this.red.home[3], DOM.d, DOM.h, DOM.w], [...this.ballHome, 0, BALL * 2, BALL * 2, BALL * 2], this.plankAt(), [BOOKS.x, BOOKS.y / 2, (BOOKS.a[1] + BOOKS.b[0]) / 2, 0, ...BOX], [...this.reelHome, 0, REEL.h, REEL.r * 2, REEL.r * 2], [BELL.x, BELL.y, BELL.z, 0, 1, 1.1, 1]]; void shade;
  }
  plankAt() { const q = RUN.at((PLANK[0] + PLANK[1]) / 2, {}); return [q.x, q.y, q.z, q.ry - PI / 2, SPAN, .5, 2.0]; }
  // the trough between two places on the run, as solid boards
  trough(s0, s1) { const W = this.W, a = RUN.at(s0, {}), b = RUN.at(s1, {}), dx = b.x - a.x, dz = b.z - a.z, l = hypot(dx, dz), ry = atan2(-dz, dx), an = atan2(b.y - a.y, l), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, my = (a.y + b.y) / 2, L = W.loose, out = [L.solid({ x: mx, y: my - .13, z: mz, size: [l + .06, .22, 2.0], ry, rz: an, f: .4 })];
    for (const e of [-1, 1]) out.push(L.solid({ x: mx + dz / l * e * .92, y: my + .22, z: mz - dx / l * e * .92, size: [l + .1, .60, .2], ry, rz: an, f: .02, e: .1 })); W.space.box(mx, mz, l, 2.0, { ry, y0: my - .3, y1: my + .15, cam: false }); W.space.deck(mx, mz, l + .1, 2.0, my + .05, { ry }); return out; }
  // ---- the pieces
  get left() { return this.pieces.filter(b => !b.fitted).length; }
  gapNear(b, x, z, y) { const g = this.gaps[b.piece.i], dy = abs(g[1] - y); return hypot(g[0] - x, g[2] - z) < (b.piece.id === 'bell' ? 3.0 : 3.6) && dy < (b.piece.id === 'bell' ? 12 : 5); }
  fit(b, quiet) {
    const W = this.W, id = b.piece.id, g = this.gaps[b.piece.i]; b.fitted = true; b.held = false; b.chain = true; W.loose.forget(b);
      if (id === 'red') { b.off = true; b.dirty = true; b.asleep = true; b.stop(); this.red.off = false; this.pop(this.red, 0); } else if (id === 'plank') { b.off = false; W.loose.place(b, g[0], g[1] - .06, g[2], g[3], true); const q = RUN.at(PLANK[0], {}), r = RUN.at(PLANK[1], {}); b.turn(0, g[3], -atan2(r.y - q.y, SPAN) * -1); b.asleep = true;
      b.held = true; this.board = this.trough(PLANK[0], PLANK[1]); } else if (id === 'matchbox') { b.held = true; W.loose.place(b, g[0], g[1], g[2], 0, true); b.held = true; this.block = stand(W, g[0], 0, g[2], BOX[0], BOX[1], BOX[2], { mat: 'card' });
      for (const [i, d] of this.over.entries()) { d.off = false; this.pop(d, .15 + i * .1); } } else if (id === 'marble') W.loose.place(b, ...this.ballHome, 0, true); else if (id === 'reel') { W.loose.place(b, ...this.reelHome, 0, true, 0, PI / 2); } else { W.loose.place(b, BELL.x, BELL.y, BELL.z, 0, true); b.held = true; } b.home = [b.x, b.y, b.z];
      b.keep(); b.dirty = true; b.q0 = [b.qx, b.qy, b.qz, b.qw];
    if (!quiet) { W.sound.play('snap', { x: g[0], y: g[1], z: g[2] }); W.input.rumble(.5, .5, 120); W.sparks.burst(g[0], g[1] + .4, g[2], 34, 1.4, [1, .72, .30]); }
  }
  // spring up out of nothing, a little too big and then right
  pop(b, wait = 0) { const [x, y, z, ry] = b.home; this.W.loose.place(b, x, y, z, ry, true); b.up0 = -wait; b.size = .001; (this.pops ||= []).push(b); }
  // everything back on its feet
  restore(fast) { const W = this.W; let k = 0; for (const L of this.lines) for (const b of L) { if (b.off || b === this.red && !this.pieces[0].fitted) continue; const moved = hypot(b.x - b.home[0], b.y - b.home[1], b.z - b.home[2]) > .05 || b.up < .98;
    if (moved) { if (fast) W.loose.place(b, ...b.home, true); else { this.pop(b, k * .028); k++; } } } for (const b of this.pieces) if (b.fitted && b.piece.id !== 'red') { W.loose.place(b, ...b.home, 0, true); [b.qx, b.qy, b.qz, b.qw] = b.q0; b.spin(); b.keep(); if (['plank', 'matchbox', 'bell'].includes(b.piece.id)) b.held = true;
    } this.see.turn(0, 0, -SEESAW.tilt); this.see.stop(); this.see.asleep = true; this.see.dirty = true; this.state = 'ready'; this.stage = 0; this.idle = 0; this.lies = 0; this.arm = 0; this.green = 0; this.wait = 0; if (k) W.sound.play('wind'); return k; }
  // ---- running
  fell(b) { return b.up < .80 || b.y < b.home[1] - .35; }
  start() { const W = this.W, T = W.train; this.state = 'run'; this.stage = 0; this.idle = 0; this.t = 0; this.nudges = 0; this.front = 0; const f = this.lines[0][0]; this.at(f.x, f.y, f.z); W.all(() => { if (W.mover === T) W.off(...W.train.p[0] ? [T.p[0].x + 2.4, T.p[0].z] : [0, 0]); }); const d = ((HALT - T.s) % TRACK.len + TRACK.len) % TRACK.len;
    if (d > .3 && d < TRACK.len - .3) T.auto = { to: HALT, v: 16 }; W.all(() => { this.watching = true; this.camIn(); }); W.show.want = 0; W.onChain?.('start'); }
  knock(b, dir, k) { b.knock(sin(dir) * k * b.mass, 0, cos(dir) * k * b.mass, b.x, b.y + b.ay * .8, b.z); this.nudges++; }
  update(dt) {
    const W = this.W; if (this.pops) { for (const b of this.pops) { b.up0 += dt * 3.4; const u = clamp(b.up0, 0, 1); b.size = u <= 0 ? .001 : u >= 1 ? 1 : 1 + (u - 1) * (1 - u) * (1 - 3.2 * u) * 1.0; b.dirty = true; if (u >= 1) { b.size = 1; b.done = true; } else b.done = false;
      } if (this.pops.length && this.pops.some(b => b.done)) { this.tk = (this.tk || 0) + 1; if (this.tk % 3 === 0) W.sound.play('tick', { x: this.pops[0].x, y: 1, z: this.pops[0].z }); } this.pops = this.pops.filter(b => !b.done); if (!this.pops.length) this.pops = null; }
    const first = this.lines[0][0]; if (this.state === 'ready') { const down = this.down(); if (down) { if (this.fell(first) && !this.left) this.start(); else { this.state = 'mess'; this.lies = 0; this.first = this.fell(first); if (this.first) W.onChain?.('try'); } } }
    else if (this.state === 'mess') { if (this.first && !this.left && !this.fell(this.lines[0][6])) { this.start(); return; } const h = W.held(), busy = this.lines.flat().some(b => !b.asleep) || h && !h.piece; this.lies = busy ? 0 : this.lies + dt; const near = this.lines.flat().some(b => this.fell(b) && W.everyone.some(me => hypot(b.x - me.x, b.z - me.z) < 1.6));
      if (this.lies > (near ? 6 : 2.4)) { this.restore(); W.onChain?.('up'); } }
    else if (this.state === 'run') { this.t += dt; this.run(dt); } this.dress(dt);
  }
  down() { for (const L of this.lines) for (const b of L) if (!b.off && !b.asleep && this.fell(b)) return b; return null; }
  next(s) { this.stage = s; this.idle = 0; this.front = 0; this.W.onChain?.('stage', s); }
  // a line of dominoes: how many are down, and a nudge for the next if nothing has moved for a while. True when the last one is
  line(k, dt) { const L = this.lines[k]; let n = this.front; while (n < L.length && (L[n].off || this.fell(L[n]))) n++; if (n > this.front) { this.front = n; this.idle = 0; } else this.idle += dt; const at = L[min(n, L.length - 1)]; this.at(at.x, at.y, at.z); if (n >= L.length) return true;
    if (this.idle > 1.1) { this.idle = .5; this.knock(L[n], L[n].dir, 2.6); } return false; }
  at(x, y, z) { this.x = x; this.y = y; this.z = z; }
  run(dt) {
    const W = this.W, P = this.pieces, ball = P[1], rl = P[4], S = W.sound; switch (this.stage) {
      case 0: if (this.line(0, dt) || ball.speed > 1.2) this.next(1); break;
      // the marble: carried on by its own weight, and by a breath of wind when it is slow
      case 1: { const q = RUN.near(ball.x, ball.z), r = RUN.at(q.s, {}), v = ball.vx * sin(r.ry) + ball.vz * cos(r.ry), want = 5.6 + 1.6 * min(1, q.s / 20); this.at(ball.x, ball.y, ball.z); if (this.idle > .5 || q.s > 1.4) { if (v < want) { const j = min(want - v, 7 * dt) * ball.mass; ball.knock(sin(r.ry) * j, 0, cos(r.ry) * j); } } this.idle += dt;
        const d0 = this.lines[1][0], left = RUN.len - q.s, gx = d0.x - ball.x, gz = d0.z - ball.z, gl = hypot(gx, gz) || 1;
        if (left < 2.4 && this.idle > 1) { const side = ball.vx * gz / gl - ball.vz * gx / gl, j = side * min(1, dt * 9) * ball.mass; ball.knock(-j * gz / gl, 0, j * gx / gl);
        if (gl < 1.7 && !this.fell(d0)) { this.touch = (this.touch || 0) + dt; if (this.touch > .4) { this.touch = 0; d0.turn(0, d0.home[3] ?? d0.dir, 0); this.knock(d0, d0.dir, 2.6); } } else this.touch = 0; }
        if (left > 1 && (ball.y < r.y - .7 || q.d > 1.6)) { W.loose.place(ball, r.x, r.y + BALL + .05, r.z); ball.vx = sin(r.ry) * 4; ball.vz = cos(r.ry) * 4; this.nudges++; } S.rate('roll', min(1, ball.speed / 8), min(1, ball.speed / 9));
          if (this.fell(this.lines[1][0]) || q.s > RUN.len - .4 && this.lines[1][0].up < .95) { S.rate('roll', 0); this.next(2); } else if (this.idle > 24) { W.loose.place(ball, RUN.at(RUN.len - 1, {}).x, RUN.at(RUN.len - 1, {}).y + BALL, RUN.at(RUN.len - 1, {}).z); this.knock(this.lines[1][0], this.lines[1][0].dir, 2.6); } break; }
      case 2: if (this.line(1, dt) || rl.z < this.reelHome[2] - .5) { S.rate('roll', 0); this.next(3); } break;
      // the reel: down the ramp and away under the bed
      case 3: { this.idle += dt; this.at(rl.x, rl.y, rl.z); const v = -rl.vz, want = rl.z > 9 ? 3.5 : 6.6; if (this.idle > .35 && v < want) rl.knock(0, 0, -min(want - v, 8 * dt) * rl.mass); const off = rl.x - LANE.x;
        if (abs(off) > .9 || abs(rl.R[1]) < .8) { W.loose.place(rl, LANE.x, (rl.z > LANE.ramp[1] ? BOOKS.y * clamp((rl.z - LANE.ramp[1]) / 6.8, 0, 1) : 0) + REEL.r + .05, rl.z, 0, false, 0, PI / 2); rl.vz = -5; rl.wx = -5 / REEL.r; this.nudges++; } rl.vx *= 1 - min(1, dt * 6); rl.wy *= 1 - min(1, dt * 6); S.rate('roll', min(1, rl.speed / 7), .25);
        const d = this.lines[2][0]; if (this.fell(d) || rl.z < d.z + 1.0 && d.up < .95) { S.rate('roll', 0); this.next(4); } else if (this.idle > 16) this.knock(d, d.dir, 2.6); break; }
      case 4: if (this.line(2, dt) || this.see.R[3] > -.02) this.next(5); break;
      // the seesaw goes over, its string rings the bell and lifts the signal
      case 5: { this.idle += dt; const s = this.see; this.at(s.x, 4, s.z); if (s.R[3] < .12 && this.idle > .9) s.wz += 1.6 * dt * 10;
        if (!this.rung && s.R[3] > .05) { this.rung = true; this.bell = 1; this.green = .01; for (let i = 0; i < 4; i++) W.after(i * .42, () => { S.play('bell', { x: BELL.x, y: BELL.y, z: BELL.z, k: 1.3 - i * .25 }); W.input.rumble(.25, .4, 90); }); } if (this.rung && this.idle > 2.5) { this.rung = false; this.next(6); const T = W.train;
        T.auto = { to: TRACK.near(-15.2, -7).s, v: 9.6 }; T.whistle(); } break; }
      case 6: { const p = W.train.p[0]; this.idle += dt; this.at(p.x, p.y + 1.4, p.z); if (this.fell(this.lines[3][0]) || !W.train.auto) this.next(7); break; }
      case 7: if (this.line(3, dt)) { this.next(8); this.idle = 0; S.play('snap', { x: -5, y: 1, z: -33 }); } break;
      case 8: this.idle += dt; this.at(THEATRE.x, 5, THEATRE.z); if (this.idle > .45 && !this.opened) { this.opened = true; W.show.want = 1; S.play('curtain', { x: THEATRE.x, y: 5, z: THEATRE.z }); W.onChain?.('open'); } if (this.idle > 21) { this.opened = false; this.state = 'done'; this.ends++; W.all(() => this.camOut()); W.onChain?.('done'); } break; }
  }
  // the bell, the string and the signal follow what the seesaw does
  dress(dt) {
    const W = this.W, s = this.see, b = this.pieces[5], e = -SEESAW.len / 2 + .2, a = s.at(e, .12, .5, {}); this.bell = max(0, this.bell - dt * .28); const sw = this.bell > 0 ? .75 * this.bell * sin(W.t * 11) : 0;
      if (b.fitted) { b.turn(0, 0, sw); b.x = BELL.x + sin(sw) * .6; b.y = BELL.y - (1 - cos(sw)) * .5; b.keep(); } const up = clamp((s.R[3] + .24) / .48, 0, 1); this.arm += ((this.green > 0 ? 1 : 0) - this.arm) * (1 - exp(-dt * 5)); W.arm.rotation.z = -.05 + this.arm * .85; const t = W.eye.geometry.attributes.iTint, g = this.arm;
      t.array.set([Math.sqrt((1.6 * (1 - g) + .1) / 2), Math.sqrt((.08 + 1.3 * g) / 2), Math.sqrt((.05 + .5 * g) / 2), .5]); t.needsUpdate = true; W.string.set([[a.x, a.y, a.z], [BELL.x - 1.5, 9.5, BELL.z], [BELL.x, 9.1, BELL.z], [BELL.x, 8.3 + .1 * up, BELL.z], [BELL.x, 9.1, BELL.z], [BELL.x - 1.5, 9.55, BELL.z], [SIGNAL.x + .1, 6.3, SIGNAL.z + .2]]);
  }
  // ---- the camera goes along with it. Moving, looking or jumping takes it back. Each player has a seat of their own (W.film)
  camIn() { const W = this.W, c = W.cam; if (c.update !== Object.getPrototypeOf(c).update && !this.mine) delete c.update; this.mine = true; this.eye.copy(W.R.camera.position); this.look.set(this.x ?? W.me.x, 1.5, this.z ?? W.me.z); this.fresh = 1.2; c.update = (dt, t, look, zoom, as) => this.film(dt, t, look, zoom, as); }
  camOut(jump) { const c = this.W.cam; if (!this.mine) return; this.mine = false; this.watching = false; delete c.update; c.yaw = this.W.me.ry + PI; c.fx = 1; c.idle = 0; void jump; }
  shot() {
    const x = this.x, y = this.y, z = this.z; switch (this.stage) {
      case 0: return z > 6 || x > 31 ? [[x - 6.2, y + 3.2, z + 3.2], [x + .8, y, z + .6]] : [[x - 5.6, y + 3.0, z + 6.4], [x + 1.2, y, z - .4]];
      case 1: { const r = RUN.at(RUN.near(x, z).s, {}), sx = sin(r.ry), cz = cos(r.ry); return [[clamp(x - sx * 5.4 - cz * 2.0, -30, 35.4), y + 3.0 + .6 * cz, min(41, z - cz * 5.4 - sx * -4.2 * (z > 38 ? 1 : 1) - (z > 36 ? 3.2 : 0))], [x + sx * 3, y, z + cz * 3]]; }
      case 2: return [[x + 7.6, y + 3.0, z + 1.2], [x - .4, y - .3, z - .8]]; case 3: return z > 8 ? [[x + 5.4, y + 2.3, z + 3.6], [x, y, z - 2]] : [[x + 3.6, max(1.8, y + 1.2), z + 6.2], [x, y, z - 4]];
      case 4: return x < -21 ? [[x + 4.6, 2.6, z + 6.6], [x + .6, .9, z]] : [[x + 3.4, 3.0, z + 7.6], [x + 1, 1, z]]; case 5: return this.idle < 1.2 ? [[-5.4, 3.8, -27.6], [-10.6, 3.0, -37]] : [[-2.5, 5.2, -21.5], [-10, 5.4, -33]];
      case 6: { const p = this.W.train.p[0], s = sin(p.ry), c = cos(p.ry), cut = this.W.train.v < 2; return cut ? [[10.4, 3.6, 34.4], [p.x, 1.6, p.z]] : [[p.x - s * 7.4 + c * 5.0, p.y + 3.6, p.z - c * 7.4 - s * 5.0], [p.x + s * 3, p.y + 1.4, p.z + c * 3]]; }
      case 7: return [[4.4, 3.8, -20.4], [-1.6, 1.2, -31]]; default: { const k = min(1, this.idle / 9); return [[1.2 + 1.8 * sin(this.idle * .16), 5.0 + .6 * k, -20.5 - 3.2 * k], [2, 5.9, -38]]; } }
  }
  film(dt, t, look) {
    const W = this.W, I = W.input, c = W.R.camera; if (hypot(I.move.x, I.move.y) > .35 && this.t > .5 || abs(look.x) + abs(look.y) > .03) { this.camOut(); return W.cam.update(dt, t, look, 0, 1); } const [e, l] = this.shot(), far = hypot(e[0] - this.eye.x, e[2] - this.eye.z); this.fresh = max(0, this.fresh - dt); const cut = far > 26;
      if (cut) { this.eye.set(...e); this.look.set(...l); } const k = 1 - exp(-dt * (this.stage === 8 ? 1.5 : this.stage === 1 || this.stage === 6 ? 3.4 : 2.4)), m = 1 - exp(-dt * 4.2); this.eye.lerp(V.set(...e), k); this.look.lerp(V.set(...l), m);
    c.position.copy(this.eye); c.up.set(0, 1, 0); c.lookAt(this.look); const port = c.aspect < 1; c.fov += ((port ? 70 : 54) - c.fov) * k; c.updateProjectionMatrix(); W.cam.close = 9; W.cam.yaw = atan2(this.eye.x - this.look.x, this.eye.z - this.look.z); W.R.focus = null;
  }
}
const V = new THREE.Vector3(); void RUG;
