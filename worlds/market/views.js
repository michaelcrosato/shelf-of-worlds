import { startShift } from './bar.js';
const PI = Math.PI;
export default {
  // two players (--two side): in the street, and by the canal
  two: W => { W.off(0, 7, Math.PI); W.cam.snap(W.me); W.as(W.two, () => { W.off(-14.4, 1.2, -Math.PI / 2 - .5); W.cam.snap(W.me); }); return { t: .5 }; },
  cover: W => { if (W.mover !== W.feet) W.off(0, 6, PI); W.lit = true; W.fin = 1; W.light(1); W.off(-.15, 6.2, PI); return { eye: [.75, 1.35, 11.2], at: [-.45, 2.75, -4], fov: 50, t: 1 }; },
  start: { play: [0, 11.2, PI] },
  stalls: { eye: [1.6, 1.7, 3.6], at: [-3.6, 1.6, -3.2], fov: 56 },
  down: { eye: [0.4, 1.8, 8.5], at: [-0.4, 2.6, -14], fov: 56 },
  tanks: { eye: [0.6, 1.6, -0.6], at: [4.4, 1.2, -0.9], fov: 55 },
  hero: { eye: [1.3, 1.5, 8.9], at: [0, 1.0, 11.2], fov: 42 },
  alley: { eye: [-1.2, 1.7, 1.9], at: [-6, 1.5, 1.1], fov: 60 },
  counter: { eye: [-1.0, 1.9, -3.0], at: [-4.6, 1.1, -3.0], fov: 62 },
  passage: { play: [-7.6, 1.25, -PI / 2] },
  heron: { play: [-12.6, 1.6, -PI / 2] },
  quay: { eye: [-12.4, 1.75, 13.6], at: [-18.5, 1.6, -8], fov: 62 },
  north: { eye: [-15.2, 1.7, 5.5], at: [-21.5, 2.4, -16], fov: 60 },
  south: { eye: [-20.4, 2.5, -9.6], at: [-19.5, 1.0, 12], fov: 62 },
  shrine: { play: [-26.6, -10, -PI / 2] },
  raft: { play: [-18.3, 3.4, -1.9] },
  machines: { eye: [-15.6, 1.6, .9], at: [-11.6, 1.2, 1.0], fov: 70 },
  cat: W => { const c = W.cats.list[0]; W.off(c.x + 2.6, c.z - 1.2, -1.6); W.cam.snap(W.me); for (let i = 0; i < 30; i++) W.step(1 / 30, true); return { eye: [c.x + 1.3, .62, c.z - .5], at: [c.x, .16, c.z], fov: 32, t: .4 }; },
  fortune: { eye: [-13.6, 1.62, -2.2], at: [-11.9, 1.35, -2.6], fov: 46 },
  back: { play: [-14.4, 1.2, PI / 2] },
  shift: W => { startShift(W); W.input.move.x = 0; const B = W.bar; B.t = 40; for (let i = 0; i < 3; i++) B.come(); for (const g of B.people) if (g.state === 'in') { g.state = 'wait'; g.left = g.pat * (.9 - .3 * g.seat); Object.assign(g.p, { x: -2.62, z: [-4.4, -3, -1.5][g.seat], ry: -1.5, act: 'sit', speed: 0 }); } B.pots[0].s = 'ready'; B.pots[0].t = 7; B.pots[1].s = 'boil'; B.pots[1].t = 2; B.hold = new Set(['noodle', B.people[0].order?.[1] || 'amber']); W.me.z = -2.36; return { t: .4 }; },
  tower: W => { if (W.mover === W.bar) W.bar.stop(1); W.board(W.arcade, true); W.arcade.L = [0, 1, -2, 1, 0, 2, -1, 1]; return { t: .5 }; },
  lit: W => { if (W.mover !== W.feet) W.off(0, 6, PI); W.lit = true; W.fin = 1; W.light(1); return { eye: [2.2, 1.7, 4.4], at: [-3.2, 3.4, -5], fov: 60, t: 1 }; }
};
