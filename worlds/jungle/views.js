// Places to stand for a picture (see tools/look.mjs)
import { NEST, TB, BIRDS } from './plan.js';
import river from './riverviews.js';
const PI = Math.PI;
const solve = W => { const C = W.court, L = C.mirrors; for (const i of [0, 1, 2]) L[i].yaw = L[i].aims()[0]; C.dirty = 1; };
/* the picture tools have no real pad, so the hints get empty button names */
const feet = W => { W.input.chip ||= () => ''; W.input.rumble ||= () => {}; W.board(W.feet, true); return W.me; };
/* a picture does not move the clock of the shaders, so the butterflies are set off some seconds ago by hand */
const fly = (W, s) => { W.flutter.burst(); W.flutter.u.uB.value = W.R.U.uTime.value - s; };
export default {
  ...river,
  start: { play: [6, 104, PI] },
  cover: W => { feet(W); Object.assign(W.me, { x: 3.62, z: 44.0, y: 10.8, ry: PI + .10 }); W.awake = false; W.show = { t: 0 }; for (let i = 0; i < 30 * 15.6; i++) W.step(1 / 30, true); W.show = null; W.me.busy = false; W.awake = true; fly(W, 6.5); return { eye: [4.8, 13.1, 50.0], at: [2.5, 16.9, -20], fov: 48, t: .1 }; },
  bridge: { play: [4, 46, PI, 10.9] },
  plaza: { play: [4, 14, PI] },
  gorge: { eye: [40, 9, 40], at: [-40, 8, 12], fov: 60 },
  fall: { eye: [-52, 13, 4], at: [-90, 18, -40], fov: 62 },
  over: { eye: [60, 62, 110], at: [-10, 8, -20], fov: 60 },
  nest: { play: [48, 93, 2.4], eye: [40, 20, 101], at: [59, 19, 80], fov: 62 },
  tops: { eye: [70, 26, 48], at: [38, 18.5, 62], fov: 66 },
  slides: { eye: [30, 16, 48], at: [14, 14, 60], fov: 62 },
  garden: { eye: [-22.4, 25.6, -47.5], at: [-60, 23, -57], fov: 62 },
  court: { eye: [-39, 13.4, -9.5], at: [-49, 7.4, -23], fov: 66 },
  yard: { eye: [42.5, 12.6, -8.5], at: [54, 12.6, -18], fov: 70 },
  dark: { play: [-19, -6, PI] },
  beams: W => { solve(W); return { eye: [-9.5, 13.2, -23], at: [6, 13.2, -40], fov: 74, t: .1 }; },
  mirror: W => { W.me.x = .2; W.me.z = -34; W.me.y = 10.05; const n = W.court.mirrors[0]; W.court.eyes[0]; W.turner?.M; return { play: [.2, -33.9, 2.4], eye: [-3.4, 12.7, -31.0], at: [6, 11.4, -38.5], fov: 62 }; },
  cross: W => { const C = W.court; C.mirrors[3].yaw = C.mirrors[3].aims()[0]; C.dirty = 1; return { eye: [-58, 25.2, -48], at: [-24, 24.5, -48.5], fov: 60, t: .4 }; },
  climb: W => { const m = feet(W); Object.assign(m, { x: -.6, z: -12.7, y: 19.4, ry: Math.PI }); const q = W.holds.near(m.x, m.y, m.z, 2); W.feet.climber.take(q); W.board(W.feet.climber, true); W.input.move.y = -1; for (let i = 0; i < 24; i++) W.step(1 / 30, true); W.input.move.y = 0; W.cam.yaw = .75; W.cam.pitch = .12; return { t: .1 }; },
  swing: W => { const m = feet(W); Object.assign(m, { x: -27.6, z: -52.3, y: 22.6, ry: -Math.PI / 2 }); W.feet.swinger.take(W.holds.vines[1], [-7, 0, -.4]); W.board(W.feet.swinger, true); for (let i = 0; i < 17; i++) W.step(1 / 30, true); W.cam.yaw = 1.05; W.cam.pitch = .10; return { t: .05 }; },
  chute: W => { const m = feet(W); Object.assign(m, { x: -70.4, z: -47, y: 19.6, ry: -.2 }); W.feet.slider.take(-1, 4); W.board(W.feet.slider, true); for (let i = 0; i < 18; i++) W.step(1 / 30, true); W.cam.snap(W.me); return { t: .1 }; },
  top: W => { feet(W); W.show = { t: 30 }; W.step(1 / 30, true); W.awake = true; return { play: [1.5, -27, 0, 35], eye: [-6.5, 39.5, -40], at: [10, 32, 10], fov: 66, t: .3 }; },
  wings: W => { feet(W); W.awake = false; W.show = { t: 0 }; for (let i = 0; i < 30 * 18.5; i++) W.step(1 / 30, true); fly(W, 8); return { t: .1 }; },
  waking: W => { feet(W); W.awake = false; W.show = { t: 0 }; for (let i = 0; i < 30 * 15.2; i++) W.step(1 / 30, true); fly(W, 5); return { t: .1 }; },
  troop: W => { feet(W); return { play: [NEST.x + 1.6, NEST.z + 1.4, 2.6, NEST.y], eye: [NEST.x + .4, NEST.y + 1.9, NEST.z - 6.6], at: [NEST.x + 3.2, NEST.y + 1.4, NEST.z - 2.6], fov: 60, t: 1.2 }; },
  monkey: W => { const m = feet(W); Object.assign(m, { x: NEST.x + 4.2, z: NEST.z - 5.4, y: NEST.y, ry: 0 }); for (let i = 0; i < 40; i++) W.step(1 / 30, true); return { eye: [NEST.x + 3.7, NEST.y + 1.0, NEST.z - 5.0], at: [NEST.x + 4.4, NEST.y + .55, NEST.z - 2.4], fov: 44, t: .1 }; },
  leader: W => { const m = feet(W); Object.assign(m, { x: NEST.x + 5.4, z: NEST.z - 5.0, y: NEST.y, ry: 0 }); for (let i = 0; i < 40; i++) W.step(1 / 30, true); return { eye: [NEST.x + 5.2, NEST.y + 2.7, NEST.z - 4.6], at: [NEST.x + 2.9, NEST.y + 2.75, NEST.z - 3.4], fov: 40, t: .1 }; },
  frog: W => { const f = W.frogs.L[0]; return { eye: [f.x + .5, f.y + .35, f.z + .6], at: [f.x, f.y + .08, f.z], fov: 44, t: .05 }; },
  parrots: W => { const M = W.parrots.m.instanceMatrix.array, i = 2; return { eye: [M[i * 16 + 12] + 2.4, M[i * 16 + 13] + 1.4, M[i * 16 + 14] + 2.2], at: [M[i * 16 + 12], M[i * 16 + 13], M[i * 16 + 14]], fov: 50, t: 0 }; },
  sloth: { eye: [TB.x + Math.sin(3.95) * 6.6 + 1.2, TB.y + 2.4, TB.z + Math.cos(3.95) * 6.6], at: [TB.x + Math.sin(3.95) * 4.2, TB.y + 2.1, TB.z + Math.cos(3.95) * 4.2], fov: 40 },
  camp: { play: [-1.4, 99.6, 2.8], eye: [1.6, 13.6, 101.2], at: [-2.6, 12.7, 96.6], fov: 46, t: 1 },
  bird: W => (W.songs.birds.forEach(b => { b.g.visible = true; }), { eye: [BIRDS[2].at[0] + .9, BIRDS[2].at[1] + .35, BIRDS[2].at[2] - .7], at: [BIRDS[2].at[0], BIRDS[2].at[1] + .15, BIRDS[2].at[2]], fov: 40, t: 0 }),
  bird2: W => (W.songs.birds.forEach(b => { b.g.visible = true; }), { eye: [BIRDS[7].at[0] + .9, BIRDS[7].at[1] + .3, BIRDS[7].at[2] + .5], at: [BIRDS[7].at[0], BIRDS[7].at[1] + .15, BIRDS[7].at[2]], fov: 40, t: 0 }),
  hall: { eye: [-10, 12.4, -24], at: [12, 13.5, -38], fov: 70 }
};
