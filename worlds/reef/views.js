// Places to stand for a picture (see tools/look.mjs). Each is { eye, at, fov } for a free camera or { play } for the view you have in the game.
import { world } from './ship.js';
const PI = Math.PI;
export default {
  // two players (--two side): side by side over the reef
  two: W => { for (const [p, x, z, ry] of [[W.first, 4, 34, 3.4], [W.two, 7, 30, 3.0]]) W.as(p, () => { const m = W.me; m.x = x; m.z = z; m.y = -4.6; m.ry = ry; W.swim.vx = W.swim.vy = W.swim.vz = 0; W.input.move.y = -.8; W.cam.snap(m, ry + Math.PI); }); return { t: 1 }; },
  start: { play: [3.4, 37.4, PI, -3.7] },
  // the diver and the turtle over the edge of the reef, with the sun coming down through the window in the surface
  cover: W => { const m = W.me, s = W.swim, a = W.life.turtle.list[0], e = [6, -5.35, 29], D = [.594, -.804], at = (f, r, y) => [e[0] + D[0] * f - D[1] * r, y, e[2] + D[1] * f + D[0] * r], q = at(3.0, -.45, -3.45), t = at(4.2, 1.15, -1.45), v = at(7.5, -1.2, -1.1), u = at(1.6, 2.9, -2.1); W.input.move.y = 0; Object.assign(m, { x: q[0], z: q[2], y: q[1] - .95, ry: Math.atan2(D[0], D[1]) + .55, tread: 0, phase: 2.2 }); s.out = s.leap = false; s.vx = Math.sin(m.ry) * 2.2; s.vy = 1.0; s.vz = Math.cos(m.ry) * 2.2; s.pitch = m.rx = 1.12; W.life.turtle.path(a, [u, t, v, at(9, 5, -3), at(3, 6, -3)], .125); return { t: .02, eye: e, at: at(4, 0, -2.9), fov: 68 }; },
  garden: { eye: [9, -3.6, 29], at: [-2, -5, 8], fov: 60 },
  up: { eye: [2, -7, 26], at: [6, 0, 20], fov: 70 },
  crest: { eye: [2.5, -2.6, -13.5], at: [14, -7.5, -5], fov: 64 },
  wall: { eye: [13, -13, -27], at: [-2, -9.5, -8], fov: 62 },
  cave: { eye: [-29, -17, -26], at: [-21, -12, -9], fov: 62 },
  chamber: { eye: [-24.2, -13.4, -13.2], at: [-22.2, -14.0, -8.5], fov: 74 },
  kelp: { eye: [22, -20, -36], at: [36, -13, -44], fov: 62 },
  wreck: { eye: [-26, -18.6, -40], at: [-34, -23, -46], fov: 60 },
  ruins: { eye: [2, -14, -16], at: [0, -22, -44], fov: 62 },
  temple: { eye: [0, -20.4, -46.4], at: [0, -19.7, -62], fov: 62 },
  mosaic: { eye: [5, -14, -36], at: [0, -23, -43], fov: 60 },
  above: { eye: [14, 3.4, 48], at: [-14, -1, 30], fov: 60 },
  // the second ledge: the ship from the edge, from beside, inside her, the springs, the dark
  edge: { play: [2, -72, PI, -27], eye: [1, -23.5, -71], at: [4, -29, -104], fov: 66 },
  ship: { play: [-14, -84, PI, -28], eye: [-15, -28, -86], at: [6, -28, -106], fov: 64 },
  side: { play: [22, -92, PI, -29], eye: [21, -29, -90], at: [4, -29.5, -105], fov: 62 },
  hold: W => { const p = world(1.0, 2.6, 8.8), q = world(-.6, 2.4, -6); W.me.x = q[0]; W.me.y = q[1] - .95; W.me.z = q[2]; return { play: [q[0], q[2], 0, q[1] - .95], eye: p, at: q, fov: 78, t: .3 }; },
  cabin: W => { const p = world(2.3, 6.6, -9.6), q = world(-.8, 5.4, -15.6); W.chest.open = true; return { play: [q[0], q[2] , 0, q[1]], eye: p, at: q, fov: 72, t: 1.4 }; },
  stern: W => { const p = world(6.4, 8.4, -27), q = world(0, 5.2, -15); return { play: [p[0], p[2], 0, p[1] - 3], eye: p, at: q, fov: 58 }; },
  vents: { play: [-24, -96, PI, -33], eye: [-24.5, -30.5, -92.5], at: [-33.5, -32.2, -100.5], fov: 58 },
  lens: W => { const a = W.life.turtle.list[0].p, x = a.x + 2.1, z = a.z - .6, y = a.y - 1.2, yaw = Math.atan2(x - a.x, z - a.z); Object.assign(W.me, { x, y, z }); if (!W.lens.on) W.board(W.lens, true); W.cam.snap(W.me, yaw); W.cam.pitch = 0; return { t: .1 }; },
  run: W => { const T = W.trials[0]; if (W.mover !== W.swim) W.board(W.swim, true); T.start(); for (let i = 0; i < 100; i++) W.step(1 / 30, true); for (let i = 0; i < 30 * 15.6; i++) W.step(1 / 30, true); return { t: .1, play: null }; },
  dive: W => { for (let i = 0; i < 30 * 23.6; i++) W.step(1 / 30, true); return { t: .1 }; },
  vent: { play: [-36, -97, PI, -33], eye: [-29.0, -30.6, -94.5], at: [-33.6, -31.9, -100.5], fov: 56 },
  host: W => { const h = W.host.at; Object.assign(W.me, { x: h.x + 1.2, y: h.y - 1.2, z: h.z + 5.0, ry: PI }); return { eye: [h.x + 2.2, h.y - .6, h.z + 9.5], at: [h.x, h.y + .2, h.z], fov: 66, t: 2.5 }; },
  kites: W => { const a = W.life.kite.list[0].p; return { eye: [a.x + 4.2, a.y + 2.6, a.z + 4.4], at: [a.x, a.y, a.z], fov: 50, t: 0 }; },
  octopus: W => { const O = W.octo.p, q = world(-1.0, 5.3, -5.4), e = world(-2.7, 6.3, -4.4); Object.assign(W.me, { x: q[0], y: q[1] - .5, z: q[2] }); W.octo.calm = 7; W.octo.st = 'watch'; W.octo.t = 2; return { eye: e, at: [O.x, O.y + .4, O.z], fov: 50, t: .5 }; },
  deck: W => { const e = world(-2.6, 8.6, 7.0), q = world(.6, 5.6, -9); return { eye: e, at: q, fov: 66 }; },
  breach: W => { const e = world(12.5, 4.0, 5.5), q = world(0, 2.4, 1.5); return { eye: e, at: q, fov: 60 }; },
  dark: { play: [0, -132, PI, -40], eye: [2, -40, -134], at: [-6, -58, -164], fov: 70 },
  // the lamp's ring of light on its way through the ruins
  ring: W => { W.quest.items.forEach(i => { i.flash = 1; }); W.under.sound(0, -20, -30); W.under.ping = 14; return { t: .02, eye: [4, -13, -19], at: [-2, -21, -44], fov: 64 }; },
  // last, because it finishes the story
  awake: W => { W.quest.items.forEach(i => { i.got = i.set = true; }); W.awake = true; W.glowing = .98; W.life.whale.near = true; return { t: 3, eye: [9, -15.5, -29], at: [-1, -19.5, -46], fov: 62 }; }
};
