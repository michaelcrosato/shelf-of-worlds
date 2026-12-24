// Viewpoints for tools/look.mjs and for the pictures the first screen shows
import { runPoint, height } from './plan.js';
const { PI, atan2, sin, cos } = Math, lit = W => { W.lit = true; W.fin = 1; W.light(1); W.singing = true; W.flare = 1; };
// on the sled, s metres down the run at v metres a second, for k seconds
const ride = (s, v, k) => W => { const S = W.sled, q = runPoint(s), f = runPoint(s + 1.5), ry = atan2(f.x - q.x, f.z - q.z); W.board(S, true); Object.assign(S, { x: q.x, z: q.z, y: height(q.x, q.z), ry, vx: sin(ry) * v, vz: cos(ry) * v }); W.cam.snap({ ...W.me, x: q.x, y: S.y, z: q.z }, ry + PI); return { t: k }; };
export default {
  start: { play: [0, 40, PI] },
  bridge: { eye: [8.6, .8, 28.6], at: [-.6, 1.5, 24.6], fov: 60 },
  square: { eye: [6.5, 2.2, 19.5], at: [-3, 4.2, -4] },
  stall: { eye: [-6, 1.6, .6], at: [-10.4, 1.5, -2.6], fov: 52 },
  pond: { eye: [23.4, 2.4, 6.5], at: [41, .2, -8], fov: 60 },
  skate: W => { W.skates = true; W.off(35, -7.5, -1.0); W.input.move.y = -.8; W.cam.snap(W.me, 2.3); return { t: 1.1 }; },
  top: { eye: [19, 36.6, -150], at: [6, 27, -110], fov: 62 },
  tow: W => { W.input.move.y = 0; W.board(W.tow, true); W.tow.s = 62; W.tow.v = 9; W.cam.snap(W.me, .3); return { t: 1.2 }; },
  sled: ride(62, 11, .8),
  jump: ride(82, 12.4, .85),
  hill: { eye: [30, 22, 34], at: [4, 6, -60], fov: 55 },
  lit: W => { W.off(1.2, 15.5, PI); lit(W); return { eye: [3.5, 1.8, 22], at: [-.5, 5.4, 0], fov: 62, t: .5 }; },
  choir: W => { lit(W); return { eye: [-1.2, 1.7, 13.6], at: [-6, 1.1, 8.6], fov: 48, t: .5 }; },
  cover: W => { W.off(0, 40, PI); lit(W); for (const { p } of W.walkers.list) if (Math.hypot(p.x - 1.7, p.z - 19) < 9) p.visible = false; // nobody walking across the front of the picture
    return { eye: [1.7, 1.55, 19.6], at: [-.2, 6.3, 1], fov: 74, t: .5 }; }
};
