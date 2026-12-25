// Places to stand for a picture (see tools/look.mjs). Each is { eye, at, fov } for a free camera, { play } for the view you have in the game,
// or a flight: where the wing is, which way it goes, and what the stick does for t seconds.
import { callWhale } from './ship.js';
const PI = Math.PI;
const down = W => { if (W.mover !== W.feet) W.board(W.feet, true); W.input.move.x = W.input.move.y = 0; W.wingrig.k = 0; W.wingrig.update(0, null); W.trail.clear(); };
const still = v => W => { down(W); return { ...v }; };
const fly = (x, y, z, ry, o = {}) => W => { down(W); W.wing.start({ x, y, z, ry, v: o.v ?? 19, open: 1, pitch: o.pitch ?? -.06 }); W.board(W.wing, true); W.wing.v = o.v ?? 19; W.wing.roll = (o.mx || 0) * 1.0; W.wingrig.k = 1; W.cam.snap({ x, y: y - .95, z, ry }, o.yaw === undefined ? undefined : ry + PI + o.yaw); if (o.cam !== undefined) W.cam.pitch = o.cam; W.input.move.x = o.mx || 0; W.input.move.y = o.my || 0; return { t: o.t ?? 1.0, ...(o.eye ? { eye: o.eye, at: o.at, fov: o.fov } : {}) }; };
export default {
  cover: W => { fly(-22, 34, 120, 2.95, { mx: .55, v: 26, t: .1 })(W); for (let i = 0; i < 22; i++) W.step(1 / 30, true); const w = W.wing, s = Math.sin(w.ry), c = Math.cos(w.ry); return { t: 0, eye: [w.x - s * 7.5 - c * 5.2, w.y + 1.0, w.z - c * 7.5 + s * 5.2], at: [w.x + s * 30 + c * 6, w.y - 3.5, w.z + c * 30 - s * 6], fov: 52 }; },
  start: still({ play: [0, 241, PI] }),
  // the end of the round: the whale goes by the ramp, and every lamp in the town and the old tree is lit
  whale: W => { down(W); W.me.x = 0; W.me.z = 222; W.me.y = W.space.floor(0, 222, 9); W.me.ry = PI; W.cam.snap(W.me); callWhale(W); for (let i = 0; i < 22 * 30; i++) W.step(1 / 30, true); return { t: 0, play: [0, 222, PI], pitch: .05 }; },
  whaleside: W => { const B = W.whale; return { t: 0, eye: [W.me.x - 3, W.me.y + 3.5, W.me.z + 8], at: [B.x, B.y, B.z], fov: 60 }; },
  lanterns: W => { down(W); W.lit.tree = W.lit.town = 1; for (let i = 0; i < 90; i++) W.step(1 / 30, true); return { t: 0, eye: [60, 19.5, 164], at: [64.5, 25, 146], fov: 62 }; },
  evening: W => { down(W); return { t: 0, eye: [118, 18.5, -170], at: [130, 19, -196], fov: 64 }; },
  ramp: still({ play: [0, 219, PI] }),
  fly: fly(4, 26, 150, PI, { t: 1.2 }),
  turn: fly(-60, 30, 40, 2.5, { mx: 1, v: 24, t: 1.0 }),
  dive: fly(70, 30, 70, 2.9, { my: -1, v: 28, t: .8 }),
  through: fly(-12, 11, 40, PI, { t: 1.6 }),
  river: fly(33, 34, 90, 2.9, { v: 24, t: 1.0 }),
  land: fly(80, 32.6, 46, PI + .1, { v: 12, my: .3, t: .5 }),
  cloud: fly(-20, -52, 180, -2.4, { v: 24, t: .7 }),
  farmer: still({ play: [-101, 104, -.9] }),
  mill: still({ play: [84, 33, 1.9] }),
  ruins: still({ play: [-10, 9, PI - .2] }),
  square: still({ play: [126, -170, PI + .1] }),
  dome: still({ play: [-114, -126, -2.4] }),
  swing: still({ play: [66, 158, -2.9] }),
  bridge: still({ play: [90, -165, -1.05, 12.2] }),
  wide: still({ eye: [0, 22, 262], at: [-6, 4, 0], fov: 58 }),
  arch: still({ eye: [18, 10, 62], at: [-12, 14, -14], fov: 60 }),
  farm: still({ eye: [-60, 16, 140], at: [-122, -6, 96], fov: 56 }),
  falls: still({ eye: [48, 24, 86], at: [92, 14, 30], fov: 58 }),
  town: still({ eye: [92, 40, -120], at: [140, 14, -196], fov: 58 }),
  ship: still({ eye: [158, 30, -190], at: [203, 27, -243], fov: 60 }),
  peak: still({ eye: [-60, 58, -90], at: [-134, 56, -152], fov: 58 }),
  tree: still({ eye: [30, 22, 182], at: [64, 22, 150], fov: 56 }),
  under: still({ eye: [-60, -52, 60], at: [-10, -10, -14], fov: 66 }),
  sea: still({ eye: [-40, -40, 120], at: [-300, -70, -60], fov: 62 }),
  high: still({ eye: [120, 120, 300], at: [0, -20, -20], fov: 60 }),
  // two players (tools/look.mjs sky --two side): wing by wing, and one of them down on the grass
  two: W => { const put = (x, y, z, ry, mx) => { W.wing.start({ x, y, z, ry, v: 21, open: 1, pitch: -.05 }); W.board(W.wing, true); W.wing.v = 21; W.wingrig.k = 1; W.cam.snap({ x, y: y - .95, z, ry }); W.input.move.x = mx; }; put(-6, 30, 120, 2.95, .35); W.as(W.two, () => put(5, 32, 112, 2.95, .2)); return { t: 1.0 }; },
  apart: W => { down(W); W.off(0, 226, PI); W.cam.snap(W.me); W.as(W.two, () => { W.wing.start({ x: 62, y: 26, z: 112, ry: 2.6, v: 20, open: 1, pitch: -.05 }); W.board(W.wing, true); W.wing.v = 20; W.wingrig.k = 1; W.cam.snap({ x: 62, y: 25, z: 112, ry: 2.6 }); }); return { t: .8 }; }
};
