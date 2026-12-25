// The wind-up racer: the engine's car (engine/play/car.js) with a light tin body, soft springs and a big key, and a course round the rug,
// over book ramps, round the desk leg and under the bed.
import { Car } from '../../engine/play/car.js';
import { Geo, curve } from '../../engine/gfx/geo.js';
import { Trial, gatesAt, phantom } from '../../engine/play/trial.js';
import { line, onRug, BED } from './plan.js';
import { C, paint, shade, book, slope, letters, starShape, stand, pale } from './parts.js';
const { sin, cos, PI, max, min, abs, hypot, atan2 } = Math;
export const HOME = [-8.4, 17.4, PI];
// the course, as a line to follow. [x, z]
export const COURSE = line([[-8.6, 13], [-9, 4], [-8.4, -5], [-3.4, -10.6], [4.4, -15.6], [12.4, -19.6], [19.4, -24.6], [21.4, -30.6], [18.4, -36], [13.4, -35.4], [12.4, -28.6], [9.6, -22.4], [2.6, -20.9], [-7.6, -21], [-15.6, -21.8], [-21.6, -20.6], [-24.6, -15.6], [-25, -9], [-24.5, -1], [-24.4, 9], [-22.6, 17.6], [-18.4, 22.4], [-12.8, 22.4], [-9.2, 18]],
  true, .5);
export const RAMPS = [[[-.9, -12.4], [5.2, -16.3], 1.05, 4.6], [[-24.9, -9.4], [-24.5, -3.6], 1.1, 4.4]];
// how far round the course the car is. In a run it only looks a little back and ahead, because two legs of the course pass close by each other
export function along(W, c) { if (!W.trial?.on || c.cs === undefined) { const q = COURSE.near(c.x, c.z); c.cs = q.s; return q; } const P = COURSE.pts, n = P.length - 1, k = Math.round(c.cs / COURSE.len * n); let b = k, bd = 1e9;
  for (let i = k - 8; i <= k + 24; i++) { const p = P[((i % n) + n) % n], d = (p[0] - c.x) ** 2 + (p[1] - c.z) ** 2; if (d < bd) { bd = d; b = i; } } c.cs = (((b % n) + n) % n) / n * COURSE.len; return { s: c.cs, d: Math.sqrt(bd) }; }
function body(g, tint, coat = [.82, .16, .08]) { const c = v => tint ? [1, 1, 1] : v; g.set(paint(c(coat), { r: -.18, m: .15 })); const sec = [[-1.62, .30, .34, .10], [-1.45, .52, .62, .28], [-.9, .72, .78, .40], [-.2, .74, .74, .42], [.5, .66, .70, .36], [1.2, .46, .58, .28], [1.68, .20, .34, .16]];
  g.loft(sec.map(([z, w, h, b]) => Array.from({ length: 20 }, (_, i) => { const a = i / 20 * PI * 2, q = cos(a), s = sin(a); return [Math.sign(q) * abs(q) ** .7 * w, .02 + (s > 0 ? s ** .8 * h * .62 : s * b * .55), z]; })), { size: [4, 3.4] }); if (tint) return g;
  g.set(paint(C.cream, { r: -.18 })); g.push(0, .34, .95, 0, .16).cyl(.30, .30, .06, 20).pop(); g.set(paint(C.ink)); g.push(0, .405, .95, 0, -PI / 2 + .16); letters(g, '7', .36, .035); g.pop(); g.set(paint(C.cream, { r: -.18 })); for (const s of [-1, 1]) g.push(s * .10, .47, -1.18, 0, -.5).box(.10, .02, .7, .005).pop();
    g.set({ l: 'fabric', c: [.20, .10, .07], u: 1 }); g.push(0, .30, -.46).box(.82, .16, .8, .06).pop(); g.push(0, .56, -.86, 0, -.2).box(.82, .56, .16, .06).pop(); g.set({ l: 'plastic', c: [.7, .72, .76], m: .8, r: -.2 });
    g.surf((u, v) => { const a = (u - .5) * 1.9; return [sin(a) * .50, .46 + v * .30, .18 + cos(a) * .16 - v * .10]; }, 8, 2, { thick: .02 }); g.push(0, .56, .02, 0, 1.0).tube(Array.from({ length: 15 }, (_, i) => [cos(i / 14 * PI * 2) * .20, 0, sin(i / 14 * PI * 2) * .20]), .035, 6, { keep: 1 }).pop();
    for (const s of [-1, 1]) { g.push(s * .56, .18, 1.30, 0, PI / 2 - .1).cyl(.15, .12, .14, 14).pop(); g.set({ l: 'plastic', c: [1, .88, .6], g: 2.6 }); g.push(s * .56, .17, 1.44, 0, PI / 2 - .1).cyl(.11, .11, .02, 12, 2).pop(); g.set({ l: 'plastic', c: [.7, .72, .76], m: .8, r: -.2 });
    g.tube(curve([[s * .72, .02, .3], [s * .80, .0, -.4], [s * .74, .02, -1.2]], 8), .05, 6, { keep: 1 }); } g.set(paint(shade(C.red, .5))); g.push(0, -.12, 0).box(1.1, .12, 2.5, .04).pop(); return g; }
// coat: the paint. The second player's racer stands beside the first, and is not there before they are
export function carIn(W, coat, at = HOME) {
  const g = body(new Geo(111), false, coat), b = W.group(); W.add(g, { actor: true, parent: b }); const k = new Geo(112); k.set({ l: 'plastic', c: C.brass, m: .8, r: -.2 }); k.push(0, 0, 0, 0, -PI / 2).cyl(.07, .07, .5, 9).pop();
    for (const s of [-1, 1]) k.push(s * .27, 0, -.58).tube(Array.from({ length: 15 }, (_, i) => [sin(i / 14 * PI * 2) * .25, cos(i / 14 * PI * 2) * .25, 0]), .06, 6, { keep: 1 }).pop(); const key = W.add(k, { actor: true, parent: b }); key.position.set(0, .42, -1.42); const w = new Geo(113); w.set({ l: 'rubber', c: [.05, .05, .055] });
    w.push(0, 0, 0, 0, 0, PI / 2).push(0, -.12, 0).lathe([[.20, 0], [.31, .0], [.34, .05], [.34, .19], [.31, .24], [.20, .24]], 20, { keep: 1 }).pop().pop(); w.set(paint(C.mustard, { r: -.2 })); for (const s of [-1, 1]) w.push(s * .10, 0, 0, 0, 0, s * -PI / 2).cyl(.21, .18, .05, 16).pop();
    const wg = w.geometry(), wheels = [0, 1, 2, 3].map(() => W.add(wg, { actor: true, parent: b }));
  const opts = { spec: { push: 9.5, power: 74, gears: [7, 11.5, 16, 20], spring: 30, damp: 2.1, travel: .30, back: 6, lock: .70, air: .0034, brake: 13, bump: 240 }, grip: 1.45, x: at[0], z: at[1], ry: at[2], body: b, under: (x, z) => onRug(x, z) ? { grip: .98, drag: .25, rough: .16, name: 'rug' } : { grip: .84, drag: 0, rough: .10, name: 'boards' },
    home: c => { const q = along(W, c), a = COURSE.at(q.s, {}); return { x: a.x, z: a.z, y: (W.ground(a.x, a.z, 3) || 0) + 1, ry: a.ry }; }, pace: c => { const q = along(W, c); if (q.d > 6) return 11; const a = COURSE.at(q.s, {}), f = COURSE.at(q.s + 3 + c.v * .55, {}); return max(7.5, 17 - abs(atan2(sin(f.ry - a.ry), cos(f.ry - a.ry))) * 13);
    }, help: c => { if (!W.trial?.on) return 0; const q = along(W, c); if (q.d > 6) return 0; const f = COURSE.at(q.s + 3.2 + c.v * .32, {}), to = atan2(f.x - c.x, f.z - c.z) - c.ry; return -Math.sin(to) * .9; },
    enter: () => { W.sound.play('wind'); W.sound.loop('clock', 'clockwork', { k: .7 }); W.sound.rate('clock', 0); W.goal();
      if (!W.drove) { W.drove = true; const I = W.input; W.after(.1, () => W.ui.say(I.device === 'touch' ? '<b>Push the way you want to go.</b> The key does the rest.' : `<b>${I.chip('go')} to go, ${I.chip('brake')} to stop, ${I.chip('slide')} to slide.</b> The rug has roads. You need not use them.`, 6)); } }, leave: () => { W.sound.drop('clock');
      W.me.seat = undefined; W.me.act = ''; W.goal(); }, frame: (c, dt) => drive(W, c, dt), on: (c, what, a, at) => { if (what === 'stuck') c.reset();
      else if (what === 'land' && a > 2.4) { W.sound.play('land', { k: min(1.2, a / 6), x: c.x, y: c.y, z: c.z }); W.input.rumble(min(.8, a * .09), .3, 90); for (let i = 0; i < 5; i++) W.puff(c.x + (Math.random() - .5) * 1.4, c.y - .6, c.z + (Math.random() - .5) * 1.4, .25, .7, [.6, .54, .46], .25, 1);
      } else if (what === 'hit') { W.sound.play('knock', { f: 340, k: min(1.4, a / 5), x: at.x, y: .5, z: at.z }); W.input.rumble(min(.9, a * .1), .3, 100); W.cam.shake = min(.8, a * .07); } } };
  const c = W.car = new Car(W.me, W, opts); c.key = key; c.wheels = wheels; c.camera = { ...c.camera, dist: 6.2, up: 1.3, rest: .20, wide: 9, fov: 57 }; pose(c);
    c.solid = W.space.mover({ get x() { return c.x; }, get z() { return c.z; }, hw: .82, hd: 1.55, get c() { return cos(c.ry); }, get s() { return sin(c.ry); }, get y0() { return c.y - .6; }, get y1() { return c.y + .5; }, cam: false }); if (!coat) ramps(W);
    W.spots.add({ get x() { return c.x; }, get z() { return c.z; }, get y() { return c.y - .5; }, r: 2.5, label: 'Drive the racer', when: () => W.car === c && W.mover === W.feet && !W.me.busy && !W.hold && W.chain.state !== 'run', use: () => W.board(c) }); return c;
}
function pose(c) { c.w.forEach((q, i) => { const m = c.wheels[i]; m.position.set(q.x, -(q.hang ?? .28), q.z); m.rotation.set(q.roll || 0, q.turn || 0, 0, 'YXZ'); }); }
function drive(W, c, dt) { pose(c); along(W, c); c.key.rotation.z -= dt * (1 + c.speed * .8); W.sound.rate('clock', c.speed > .4 || c.c.go > .1 ? min(1, .35 + c.speed / 14) : 0, min(1, c.speed / 16)); const m = W.me; m.act = 'rally'; m.seat = .46; const L = W.loose;
  for (const b of L.list) { if (b.held || b.off || b.kin || b.fixed || b.hinge || abs(b.x - c.x) > 3.4 || abs(b.z - c.z) > 3.4 || abs(b.y - c.y) > 2) continue; const s = sin(c.ry), k = cos(c.ry), dx = b.x - c.x, dz = b.z - c.z, f = dx * s + dz * k, r = dx * k - dz * s, e = min(b.rad, .9); if (abs(f) > 1.7 + e || abs(r) > .85 + e) continue;
  const ox = 1.7 + e - abs(f), oy = .85 + e - abs(r); let nx, nz; if (ox < oy) { nx = s * Math.sign(f); nz = k * Math.sign(f); } else { nx = k * Math.sign(r); nz = -s * Math.sign(r); } const v = c.vx * nx + c.vz * nz, vb = b.vx * nx + b.vz * nz;
  if (v - vb > 0) { const j = min(14, (v - vb) * 1.25) * b.mass; b.knock(nx * j, j * .22, nz * j, b.x - nx * e * .5, b.y - b.ay * .1, b.z - nz * e * .5); const l = min(.5, b.mass / 26); c.vx -= nx * (v - vb) * l; c.vz -= nz * (v - vb) * l; } }
  if (c.speed > 5 && c.slip > .3 && (c.pf = (c.pf || 0) - dt) < 0) { c.pf = .05; for (const i of [2, 3]) W.puff(c.w[i].wx, c.w[i].y + .1, c.w[i].wz, .16, .6, onRug(c.x, c.z) ? [.42, .46, .36] : [.6, .54, .46], .2, .8); } }
// books to jump from, and a finish arch made of pencils
function ramps(W) { const g = new Geo(114); RAMPS.forEach(([a, b, h, w], i) => { const y0 = onRug(a[0], a[1]) ? .3 : 0, p = slope(W, [a[0], y0, a[1]], [b[0], h, b[1]], w, { t: .2, mat: 'card' }), c = [C.coral, C.teal][i]; g.push(p.x, p.y, p.z, p.ry, 0, p.rz); g.set({ l: 'fabric', c, u: .5, r: -.2 }); g.push(0, -.06, 0).box(p.len, .12, w, .04, 40).pop();
  g.push(0, -.42, 0).box(p.len, .12, w, .04, 40).pop(); g.set({ l: 'card', c: [.9, .85, .72], u: 1.4 }); g.push(-.05, -.24, 0).box(p.len - .12, .26, w - .24, .02, 40).pop(); g.set(paint(C.cream));
  for (const s of [-1.1, .5]) g.push(s, .006, 0, 0, -PI / 2).push(0, 0, 0, 0, 0, -PI / 2).extrude([[-1.0, -.5], [0, .3], [1.0, -.5], [1.0, 0], [0, .8], [-1.0, 0]], .006, { back: false, sides: false }).pop().pop(); g.pop(); const m = 1.3, dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz); g.push(b[0] - dx / l * 1.0, 0, b[1] - dz / l * 1.0, p.ry);
  const hh = h - .62; if (hh > .1) { g.push(0, 0, 0, PI / 2); book(g, w * .8, hh, 1.5, pale(c, .5), { bands: false }); g.pop(); } g.pop(); void m; const ux = dx / l, uz = dz / l; W.space.box(b[0] - ux * .3, b[1] - uz * .3, .5, w - .2, { ry: p.ry, y0: -1, y1: h * .6, cam: false }); }); void starShape; void stand; void BED; W.add(g); }
export function lap(W) {
  const G = [], n = 13, q = {}; for (let i = 1; i <= n; i++) { COURSE.at(COURSE.len * i / n + 1, q); G.push([q.x, q.z, W.ground(q.x, q.z, 3)]); } const ghost = () => phantom(W, body(new Geo(115), true).geometry());
    return new Trial(W, { id: 'rug', title: 'Round the rug', words: 'In the wind-up racer: over the books, round the desk leg and under the bed', look: 'gate', gates: gatesAt([[-8.6, 13, .3], ...G], 2.9).slice(1), laps: 2, slack: 1.2, medals: [45, 50, 61], go: () => { const c = W.car; if (W.hold) W.hands.put(); W.chain.camOut(); W.train.home();
    W.feet.vx = W.feet.vz = 0; W.me.busy = false; W.me.act = ''; c.put(-8.5, 15.6, PI, 1); c.cs = COURSE.len - 2; W.board(c); c.fresh = true; W.ui.hush(); }, body: () => W.car, ghost, beside: 2.4 });
}
