// Viewpoints for tools/look.mjs and for the pictures the first screen shows
import { dock, homeward } from './boats.js';
import { LIGHT } from './plan.js';
const PI = Math.PI;
// the same place once the lamp is lit: k how far the evening has come, home: whether the boats are in
const dusk = (v, k = 1, home = true) => W => { W.lit = true; W.quest.items.forEach(i => { i.got = true; i.b.on = true; i.b.k = 1; }); W.quest.done = true; if (home) W.fleet.forEach(dock); W.e = k; W.light.evening(k, W, true); W.glow?.(k); return v; };
const V = {
  cover: { eye: [.7, 3.9, 12.6], at: [-26, 4.9, -5.2], fov: 47 },
  start: { play: [12.5, 1, -PI / 2 - .14] },
  back: { eye: [-24, 3.2, -4], at: [14, 5, 1], fov: 56 },
  quay: { eye: [2.9, 2.8, -6.2], at: [6.0, 3.2, 14], fov: 58 },
  market: { eye: [4.6, 2.75, -9.8], at: [4.0, 2.7, -18.6], fov: 56 },
  nets: { eye: [6.4, 2.7, 17.6], at: [-6, 1.9, 24.4], fov: 54 },
  street: { eye: [15.4, 3.4, 1.1], at: [44, 8.2, .8], fov: 62 },
  down: { eye: [38.6, 9.0, .5], at: [10, 2.6, 1.0], fov: 50 },
  mole: { eye: [-39.5, 3.0, 27.6], at: [2, 3.6, 8], fov: 52 },
  head: { eye: [-24, 4, 6], at: [-52, 8, -21], fov: 50 },
  tower: { eye: [-40, 9, -8], at: [-52, 11, -21], fov: 60 },
  square: { eye: [44.9, 9.7, -.6], at: [55, 9.7, .6], fov: 62 },
  pier: { eye: [1.6, 3.1, 10.6], at: [-14, 1.0, 6.4], fov: 56 },
  sea: { eye: [-20, 1.9, 14], at: [-60, 0, 38], fov: 60 },
  aerial: { eye: [30, 46, 62], at: [-14, 0, -6], fov: 60 }
};
// the fleet on its way in, s metres along
const coming = (v, s) => W => { dusk(v, .75, false)(W); W.fleet.forEach(f => { f.done = false; f.away = true; f.route = null; f.b.visible = false; }); for (let i = 0; i < s; i++) W.fleet.forEach((f, k) => homeward(W, f, k, .1)); return v; };
export default { ...V, home: coming({ eye: [-41.2, 4.2, 29.6], at: [-70, 1.6, 10], fov: 50 }, 175), gallery: { play: [LIGHT.x + 2.4, LIGHT.z + .6, PI / 2 - .3, LIGHT.y + LIGHT.top + .06] }, path: { eye: [-14, 6.2, -33.6], at: [-48, 9, -24], fov: 52 }, beach: { eye: [-6, 2.2, -24.2], at: [-32, 1.4, -17], fov: 56 }, boat: W => { W.board(W.boat, true); Object.assign(W.boat, { x: -48, z: 12, ry: -1.0, v: 6 }); W.boat.rest(); return { play: [-48, 12, -1.0] }; },
  evecover: dusk(V.cover), evening: dusk(V.start), eveback: dusk(V.back), evequay: dusk(V.quay), evestreet: dusk(V.street), evehead: dusk(V.head), evepier: dusk(V.nets), evemole: dusk(V.mole) };
