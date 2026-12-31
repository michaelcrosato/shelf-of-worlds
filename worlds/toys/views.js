// Viewpoints for tools/look.mjs and for the pictures the first screen shows
import { START } from './plan.js';
import { COURSE } from './car.js';
import { TASKS } from './nightplan.js';
import { GREAT } from './runs.js';
import { KINDS } from '../../engine/play/build.js';
const { PI } = Math;
// something in the arms, the player beside the gap it belongs to
const holding = (W, i, x, z, ry) => { const b = W.chain.pieces[i]; if (W.hands.b !== b) { if (W.hands.b) W.hands.free(); W.hands.take(b); } W.hands.lift = 1; W.off(x, z, ry); };
const lit = W => { W.show.want = 1; W.show.open = 1; W.show.on = 1; W.light?.(1); };
// after bedtime. dark: the night is there; at: the builder at one of the five places, with the first n pieces of a run that works
const dark = W => { if (!W.night.on) W.night.now(() => { }); W.cam.mind = null; }, SOLVED = { bed: 'GFFFZ', chair: 'BFZ', house: 'AEFEFSFDBCZ', dog: 'RDEACRZ', bear: 'FGCIRRIRIIRABRZ' };
const place = (W, id, n) => { dark(W); const t = TASKS.find(q => q.id === id), N = W.night; W.night.v.runs[id] = null; for (const q of [...N.B.runs]) q.free(); N.runs = []; N.great = null; N.task(t); const b = W.builder; b.run.clear(); b.run.load(SOLVED[id].slice(0, n), true); b.o.cut = true; b.enter(); b.planned = [...SOLVED[id].slice(n)].map(c => c === 'Z' ? 'Z' : KINDS.findIndex(k => k.c === c)); b.best(); for (let i = 0; i < 3; i++) b.view(W.R.camera, 1); return b; };
const roll = (W, id, s) => { const b = place(W, id, 99); b.roll(); for (let i = 0; i < s * 60; i++) { W.night.B.update(1 / 60); b.view(W.R.camera, 1 / 60); } return { t: .1 }; };
const great = (W, s = 0, ride) => { dark(W); if (ride) { W.night.ride(); const r = W.rider; r.inside = ride > 1; r.b.hold = null; for (let i = 0; i < s * 60; i++) { r.update(1 / 60, W.input, W.cam); W.night.B.update(1 / 60); r.view(W.R.camera, 1 / 60); } } else { const N = W.night; if (!N.great?.full) { N.great = { run: N.greatTrack(), full: true }; N.great.run.load(GREAT.all, true); } N.fin = 1; N.strings(true); N.lit.value[0] = 1; W.night.great.go = true; for (let k = 0; k < 4; k++) { N.great.run.go(); for (let i = 0; i < 260; i++) N.B.update(1 / 60); } } };
export default {
  // two players (--two side): one with a block in their arms, one at the wheel; and both racers on the rug
  two: W => { W.off(8, 22, 2.4); W.cam.snap(W.me, 2.4 + 2.7); const b = W.blocks[0]; W.loose.place(b, 9, 1, 21); W.hands.take(b); W.as(W.two, () => { W.drove = true; const c = W.car; W.board(c); c.put(-1, 27, 1.9, 1); c.vx = 6; c.vz = -2; W.cam.snap(W.me, 1.9 + Math.PI); W.input.value = k => k === 'go' ? .8 : 0; }); return { t: .7 }; },
  race2: W => { for (const [p, x, z, v] of [[W.first, -8.5, 13, 9], [W.two, -5.8, 9.5, 10]]) W.as(p, () => { W.drove = true; const c = W.car; W.board(c); c.put(x, z, Math.PI, 1); c.vz = -v; c.fresh = true; W.cam.snap(W.me, 0); W.input.value = k => k === 'go' ? .9 : 0; }); return { t: .5 }; },
  start: { play: START },
  room: { eye: [-6, 5, 38], at: [6, 9, -20], fov: 62 },
  window: { eye: [4, 6, -6], at: [1, 20, -47], fov: 62 },
  bed: { eye: [-8, 9, 22], at: [-32, 7, -8], fov: 58 },
  cave: { eye: [-24.5, 2.0, 1.5], at: [-31, 1.2, -30], fov: 60 },
  desk: { eye: [17, 9, -4], at: [32, 11, -34], fov: 58 },
  desktop: { eye: [18.5, 17.2, -26.2], at: [31, 18, -42], fov: 62 },
  sill: { eye: [13, 17.0, -41.8], at: [0, 17.4, -45.6], fov: 60 },
  house: { eye: [15, 8, -3], at: [33, 7.4, -5.6], fov: 56 },
  parlour: { eye: [28.2, 3.2, -6.6], at: [36, 1.6, -10.6], fov: 62 },
  stage: { eye: [5, 5.5, -19], at: [2, 6.6, -38], fov: 56 },
  show: W => { W.show.want = 1; W.show.open = 1; W.show.on = 1; W.light?.(1); return { eye: [.5, 5, -22], at: [2, 6.2, -38], fov: 52, t: .4 }; },
  hero: { play: [2.5, 6, .5, undefined, .9], pitch: -.02 },
  face: W => { if (W.hands.b) W.hands.free(); W.off(2.5, 18, PI); return { eye: [3.3, 1.9, 14.7], at: [2.4, 1.25, 18], fov: 44, t: .3 }; },
  train: { eye: [13, 4.6, 33.5], at: [-1, 1.4, 27], fov: 52 },
  bridge: { eye: [16, 3.2, 10], at: [27, 2.6, -1], fov: 60 },
  tunnel: { eye: [-9, 4.6, 17], at: [-15.6, 3.6, 4], fov: 60 },
  shelf: { eye: [-14, 6, 36], at: [-34, 8, 31], fov: 60 },
  elephant: { eye: [12, 5.4, 22], at: [27, 5.4, 33], fov: 56 },
  rug: { eye: [-3.6, 5.2, 14.4], at: [7, .6, 0], fov: 60 },
  corner: { eye: [21, 5, 20], at: [35, 2, 22], fov: 60 },
  foot: { eye: [-20, 5, 24], at: [-31, 1.2, 14], fov: 60 },
  see: { eye: [-4.6, 5, -26], at: [-10, 2.2, -37], fov: 56 },
  carry: W => { holding(W, 0, 1.6, 7.4, 2.2); W.cam.snap(W.me, 2.6); return { t: .4 }; },
  ride: W => { W.rode = W.drove = true; if (W.hands.b) W.hands.free(); W.off(3, 25); W.train.s = 60; W.board(W.train, true); W.train.v = 7; W.train.lay(0, true); W.me.x = W.train.p[0].x; W.me.z = W.train.p[0].z; W.me.ry = W.train.p[0].ry; W.cam.snap(W.me); W.cam.pitch = .36; return { t: .3 }; },
  race: W => { W.drove = true; const c = W.car, q = COURSE.at(40, {}); W.board(c, true); c.put(q.x, q.z, q.ry, 1); c.v = 11; W.me.ry = q.ry; W.cam.snap(W.me); W.cam.pitch = .2; return { t: .3 }; },
  cover: W => { lit(W); W.off(2.3, 10.6, .42); for (const b of W.blocks) if (Math.hypot(b.x - 5.6, b.z - 11.6) < 1.8) W.loose.place(b, 8.6, 1.1, 11.4, .4); return { eye: [3.9, 1.2, 14.1], at: [3.75, 4.35, -8], fov: 62, t: .5 }; },
  hill: W => { W.off(-36, 13.6, PI); W.cam.snap(W.me); return { t: .1 }; },
  summit: W => { W.off(-34, -8, 2.2); W.me.y = 11.6; W.cam.snap(W.me); return { t: .1 }; },
  climb: W => { W.off(30, -15.25, PI / 2); W.me.y = .8; W.cam.snap(W.me); return { t: .1 }; },
  back: { eye: [0, 7, -30], at: [2, 9, 40], fov: 66 },
  // ---- after bedtime
  night: W => { dark(W); W.off(-13, 24, 2.6); W.night.S.stars = 1; return { eye: [-9, 6.5, 33], at: [3, 14, -22], fov: 64, t: .4 }; },
  asleep: W => { dark(W); return { eye: [-16.5, 18.6, -26], at: [-30, 14, -33], fov: 46, t: .3 }; },
  moon: W => { dark(W); return { eye: [8, 13, -20], at: [1.5, 21, -46], fov: 54, t: .3 }; },
  dog: W => { dark(W); W.off(-4.6, 19.6, 2.4); return { eye: [-6.4, 5.4, 25.4], at: [6, 3, 10], fov: 54, t: .3 }; },
  dog2: W => { dark(W); W.off(2, 26, 2.4); return { eye: [-9.5, 5.6, 9], at: [3.5, 2, 13.8], fov: 50, t: .3 }; },
  dog3: W => { dark(W); return { eye: [3, 13, 2], at: [3.5, 1, 13.6], fov: 50, t: .1 }; },
  stars: W => { dark(W); W.night.S.stars = 1; W.night.N.starU.uK.value = 1; return { eye: [6, 4, 26], at: [2, 38, -6], fov: 72, t: .3 }; },
  bird: W => { place(W, 'chair', 2); return { eye: [-20.4, 9.6, 41.5], at: [-31.5, 7.6, 34.6], fov: 54, t: .3 }; },
  nbed: W => { place(W, 'bed', 2); return { t: .3 }; },
  nchair: W => { place(W, 'chair', 1); return { t: .3 }; },
  nhouse: W => { place(W, 'house', 6); return { t: .3 }; },
  ndog: W => { place(W, 'dog', 3); return { t: .3 }; },
  nbear: W => { place(W, 'bear', 6); return { t: .3 }; },
  bells: W => { place(W, 'house', 99); return { eye: [15, 9, -5], at: [33, 6.4, -5.6], fov: 54, t: .3 }; },
  marble: W => roll(W, 'bed', 3.2),
  marble2: W => roll(W, 'dog', 7),
  great: W => { great(W); return { eye: [15, 22, 41], at: [-9, 17, -4], fov: 66, t: .3 }; },
  // two marbles side by side on their way down
  lanes: W => { dark(W); const N = W.night; N.race(); for (const b of N.B.balls) { b.hold = null; b.asleep = false; } const r = W.rider; r.inside = false; for (let i = 0; i < 170; i++) { r.update(1 / 60, W.input, W.cam); N.B.update(1 / 60); r.view(W.R.camera, 1 / 60); } return { t: .05 }; },
  smile: W => { dark(W); W.night.S.smile = true; W.night.N.smile = 1; return { eye: [-20.5, 17.4, -34.5], at: [-30.3, 15.7, -37], fov: 40, t: .5 }; },
  dawn: W => { great(W); W.night.fin = 1; W.skies.go('morning', 0); W.skies.finish(); return { eye: [17, 9, 34], at: [-6, 13, -16], fov: 66, t: .6 }; },
  inside: W => { great(W, 24, 2); return { t: .05 }; },
  behind: W => { great(W, 13, 1); return { t: .05 }; },
  nwalk: W => { dark(W); W.board(W.feet, true); W.off(-14.4, 2, 2.6); W.me.y = 0; W.cam.snap(W.me); return { t: .3 }; }
};
