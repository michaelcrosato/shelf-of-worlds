// Viewpoints for tools/look.mjs and for the pictures the first screen shows
import { THREE } from '../../engine/world.js';
import { runPoint, height } from './plan.js';
import { startFight, toss } from './snow.js';
import SKI from './skiviews.js';
const { PI, atan2, sin, cos } = Math, lit = W => { W.lit = true; W.fin = 1; W.light(1); W.singing = true; W.flare = 1; };
// on the sled, s metres down the run at v metres a second, for k seconds
const ride = (s, v, k) => W => { const S = W.sled, q = runPoint(s), f = runPoint(s + 1.5), ry = atan2(f.x - q.x, f.z - q.z); W.board(S, true); Object.assign(S, { x: q.x, z: q.z, y: height(q.x, q.z), ry, vx: sin(ry) * v, vz: cos(ry) * v }); W.cam.snap({ ...W.me, x: q.x, y: S.y, z: q.z }, ry + PI); return { t: k }; };
export default {
  start: { play: [0, 38.6, PI] },
  bridge: { eye: [8.6, .8, 28.6], at: [-.6, 1.5, 24.6], fov: 60 },
  square: { eye: [6.5, 2.2, 19.5], at: [-3, 4.2, -4] },
  stall: { eye: [-6, 1.6, .6], at: [-10.4, 1.5, -2.6], fov: 52 },
  pond: { eye: [23.4, 2.4, 6.5], at: [41, .2, -8], fov: 60 },
  skate: W => { W.skates = true; W.off(35, -7.5, -1.0); W.input.move.y = -.8; W.cam.snap(W.me, 2.3); return { t: 1.1 }; },
  top: { eye: [19, 36.6, -150], at: [6, 27, -110], fov: 62 },
  tow: W => { W.input.move.y = 0; W.board(W.tow, true); W.tow.s = 62; W.tow.v = 9; W.cam.snap(W.me, .3); return { t: 1.2 }; },
  sled: ride(62, 11, .8),
  jump: ride(82, 12.4, .85),
  fall: ride(52, 11, .7),
  slick: W => { ride(70, 9, .3)(W); return { eye: [-27.6, 26.6, -111.0], at: [-33.6, 22.6, -101.5], fov: 62 }; },
  ice: { eye: [-33.6, 27.6, -98.6], at: [-42, 27.2, -103.4], fov: 62 },
  bend: ride(118, 11, .8),
  hut: W => { W.off(0, 40, PI); const [x, z] = W.hill.hut, a = W.hill.hutRy; return { eye: [x + sin(a) * 9 + cos(a) * 3.5, W.hill.hutY + 2.0, z + cos(a) * 9 - sin(a) * 3.5], at: [x, W.hill.hutY + 1.5, z], fov: 50 }; },
  under: ride(146, 11.5, .5),
  watch: ride(204, 12, .35),
  fox: W => { ride(66, 8, .1)(W); const f = W.hill.fox; W.hill.going = 1; const q = runPoint(88); f.x = q.x + 1; f.z = q.z - 2; f.y = height(f.x, f.z); return { eye: [q.x - 2.2, Math.max(q.y + 1.2, height(q.x - 2.2, q.z + 3.4) + 1.1), q.z + 3.4], at: [q.x + 1.2, q.y + .4, q.z - .6], fov: 46, t: .12 }; },
  green: { eye: [-1.4, 1.9, 45.4], at: [.7, 1.1, 35], fov: 60 },
  fight: W => { W.input.chip ||= k => k; startFight(W); W.fight.t = 20; W.kids.forEach((p, i) => { const f = p.f; p.x = f.x; p.z = f.z; p.y = height(f.x, f.z); f.s = i % 2 ? 'aim' : 'duck'; f.t = i % 2 ? .3 : 2; }); W.arm.on = true; W.arm.k = .55; W.input.held = k => k === 'use'; return { t: .25 }; },
  brawl: W => { W.input.chip ||= k => k; W.fight ||= startFight(W) || W.fight; W.input.held = k => k === 'use'; for (let i = 0; i < 90; i++) W.step(1 / 30, true); W.arm.on = true; W.arm.k = .3; let i = 0; while (i++ < 200 && !(W.balls.L.length > 1 && W.kids.some(p => p.f?.s === 'hit' || p.f?.s === 'aim'))) { if (i % 12 === 0) toss(W, .1); W.arm.on = true; W.step(1 / 30, true); } const m = W.me; return { eye: [m.x + 1.3, 1.9, m.z + .6], at: [m.x - .4, 1.0, m.z - 6], fov: 50, t: .01 }; },
  kid: W => { const p = W.kids[1], f = p.f; if (f) { f.s = 'aim'; f.t = .02 + .2; p.act = 'toss'; } return { eye: [p.x + 1.6, p.y + 1.1, p.z + 2.6], at: [p.x + .2, p.y + .75, p.z], fov: 46, t: .1 }; },
  marks: W => { if (W.fight) W.fight = null; W.input.held = () => false; W.arm.on = false; W.off(-10.6, -6.4, -2.2); W.cam.snap(W.me); for (let i = 0; i < 6; i++) { W.cam.yaw = -2.2 + PI + (i - 2.5) * .10; W.cam.pitch = .02 + (i % 3) * -.06; toss(W, .4); for (let k = 0; k < 14; k++) W.step(1 / 30, true); } W.cam.yaw = -2.2 + PI; console.log('marks', W.snow.marks.count, JSON.stringify(W.snow.M.map(q => q.p.map(v => +v.toFixed(1))))); return { eye: [-12.0, 2.2, -8.0], at: [-15.6, 2.9, -10.4], fov: 48, t: .1 }; },
  roll: W => { W.off(-1.9, 36.6, -2.2); W.cam.snap(W.me); W.man.cur = { x: -5.6, z: 31.4, ry: .7, n: 1, hat: null }; W.cam.pitch = .4; W.man.roll = { r: .42, goal: .48, x: -2.6, y: 0, z: 36.0, rot: new THREE.Quaternion(), told: 0 }; return { t: .2 }; },
  man: W => { W.man.roll = null; W.me.unseen = false; W.man.cur = null; W.man.done = [{ x: -5.6, z: 31.4, ry: .7, n: 5, hat: 0 }, { x: -7.4, z: 32.4, ry: .9, n: 5, hat: 1 }, { x: -5.9, z: 29.6, ry: .3, n: 5, hat: 2 }]; W.off(-1.5, 38.5, -2.2); W.cam.snap(W.me); W.me.unseen = true; return { eye: [-2.9, 1.5, 33.0], at: [-6.7, 1.0, 30.9], fov: 50, t: .2 }; },
  hill: { eye: [30, 22, 34], at: [4, 6, -60], fov: 55 },
  lit: W => { W.off(1.2, 15.5, PI); lit(W); return { eye: [3.5, 1.8, 22], at: [-.5, 5.4, 0], fov: 62, t: .5 }; },
  choir: W => { lit(W); return { eye: [-1.2, 1.7, 13.6], at: [-6, 1.1, 8.6], fov: 48, t: .5 }; },
  // the ground at your feet, as a player sees it: over the bridge, by a stall, off the path by a fence, under lit windows, a side path, the edge of the ice
  'play: square': { play: [3.0, 18.6, PI + .25] }, 'play: stalls': { play: [-6.0, 10.5, -2.3] }, 'play: deep': { play: [1.4, 42.4, 1.75] }, 'play: wall': { play: [6.6, 36.6, 1.2] }, 'play: path': { play: [-15.4, 10.7, -1.45] }, 'play: ice': { play: [25.6, 1.6, 2.0] },
  glow: { eye: [3.6, 2.1, 41.4], at: [8.6, .6, 38.0], fov: 56 },
  feet: { eye: [2.2, 1.55, 37.8], at: [.9, 0, 34.6], fov: 50 },
  // two players (--two side): a snowball each on the square, and side by side down the run
  two: W => { const go = (x, z, tx, tz, k) => { const ry = atan2(tx - x, tz - z); W.off(x, z, ry); W.cam.snap(W.me, ry + PI); W.cam.pitch = -.02; if (k) { W.arm.on = true; W.arm.k = k; W.input.held = q => q === 'use'; } }; go(5.0, 18.6, -1.2, 13.4, .62); W.as(W.two, () => go(-1.2, 13.4, 5.0, 18.6, .2)); return { t: .18 }; },
  race2: W => { for (const [p, s, d] of [[W.first, 60, -1.1], [W.two, 64.5, 1.2]]) W.as(p, () => { ride(s, 11.5, .8)(W); const S = W.sled, r = S.ry; S.x += cos(r) * d; S.z -= sin(r) * d; S.y = height(S.x, S.z); W.input.move.x = -.25; }); return { t: .7 }; },
  cover: W => { W.off(0, 40, PI); lit(W); for (const { p } of W.walkers.list) if (Math.hypot(p.x - 1.7, p.z - 19) < 9) p.visible = false; // nobody walking across the front of the picture
    return { eye: [1.7, 1.55, 19.6], at: [-.2, 6.3, 1], fov: 74, t: .5 }; },
  // the second chapter
  ...SKI
};
