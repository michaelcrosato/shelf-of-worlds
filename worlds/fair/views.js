// Viewpoints for tools/look.mjs and for the pictures the first screen shows
import { THREE } from '../../engine/world.js';
import * as P from './plan.js';
const { PI } = Math, all = W => { for (let i = 0; i < 8; i++) W.lit[i] = 1; W.fin = 1; W.light(1); W.awake = 5; }, view = (o, on) => W => { if (on !== 0) all(W); by(W, o); return { t: .8, ...o }; };
// you stand just behind the eye, so that people near it are there in full
const by = (W, { eye: e, at: a }) => { const m = W.me, l = Math.hypot(a[0] - e[0], a[2] - e[2]), x = e[0] - (a[0] - e[0]) / l * 2.6, z = e[2] - (a[2] - e[2]) / l * 2.6; m.x = x; m.z = z; m.y = e[1] > 5 ? e[1] : W.space.floor(x, z, 1); m.ry = Math.atan2(a[0] - e[0], a[2] - e[2]); W.feet.o.g = 0; W.cam.snap(m); };
// on a ride, after s seconds of it
const seat = (f, s, zoom) => W => { all(W); f(W); W.cam.zoom = zoom || 1; for (let i = 0; i < s * 30; i++) W.step(1 / 30, true); return { t: .1 }; };
export default {
  cover: W => { const o = view({ eye: [1.5, 3.3, 34.4], at: [-.5, 6.7, -20], fov: 60 })(W); for (const p of W.folk) if (Math.hypot(p.x - 1.5, p.z - 34.4) < 6.5) p.visible = false; return o; },
  start: { play: P.START },
  lane: view({ eye: [1.4, 1.75, 30], at: [-.4, 4.4, -20], fov: 62 }),
  river: view({ eye: [71, 2.6, 16], at: [8, 8.5, -30], fov: 56 }),
  organ: view({ eye: [4.6, 2.2, -20.5], at: [-.6, 4.2, -36], fov: 58 }),
  round: view({ eye: [-9.6, 2.0, -9.6], at: [-19.5, 2.8, -19], fov: 56 }),
  hall: view({ eye: [-12.2, 2.4, 13.6], at: [-27, 1.8, 6.4], fov: 62 }),
  chairs: view({ eye: [31, 2.0, 3.4], at: [43, 6, -12], fov: 60 }),
  house: view({ eye: [-12.6, 2.2, 25], at: [-26, 3.6, 31], fov: 60 }),
  stalls: view({ eye: [-1.6, 1.7, 23.4], at: [-7.6, 1.6, 20], fov: 60 }),
  vans: view({ eye: [-33, 2.2, -2], at: [-44, 2, -8.6], fov: 58 }),
  fire: view({ eye: [29.6, 1.9, 15.2], at: [36.6, 1.6, 22.4], fov: 58 }),
  sky: view({ eye: [-40, 34, 58], at: [6, 2, -18], fov: 56 }),
  wheel: seat(W => W.ride('wheel', true), 15), coaster: seat(W => W.ride('train', true), 19), drop: seat(W => W.ride('train', true), 22.5, .62), goose: seat(W => W.ride('round', true), 6), fly: seat(W => W.ride('chairs', true), 14), bump: seat(W => W.ride('bump', true), 4), tins: seat(W => W.play('tins', true), 2), corks: seat(W => W.play('corks', true), 2), rings: seat(W => W.play('rings', true), 2), race: seat(W => W.play('race', true), 2), inside: view({ eye: [P.HOUSE.x + 1.3, 1.75, P.HOUSE.z + 4.4], at: [P.HOUSE.x + 1.2, 1.3, P.HOUSE.z - 4], fov: 74 }),
  station: view({ eye: [18.6, 2.3, -1.6], at: [25.6, 2.0, -12], fov: 60 }), pip: view({ eye: [1.6, 1.8, -45.4], at: [-2.6, 3.4, -55], fov: 60 }),
  end: W => { all(W); W.done = true; W.dancing = true; W.lamp.on = 1; W.lamp.m.geometry.instanceCount = 130; W.lamp.t0 = W.t - 38; W.rise.fill(1); for (let i = 0; i < 5; i++) W.quest.items[i].got = true; by(W, { eye: [47.2, 2.2, 13.4], at: [38, 9.5, -40] }); return { t: 1.6, eye: [47.2, 2.2, 13.4], at: [38, 9.5, -40], fov: 64 }; }, dance: W => { all(W); W.done = W.dancing = true; for (const p of W.stood) p.happy = p.id % 2; for (let i = 0; i < 5; i++) W.quest.items[i].got = true; W.rise.fill(1); by(W, { eye: [3.4, 1.9, -23.6], at: [-.8, 3.9, -35] }); return { t: 1.2, eye: [3.4, 1.9, -23.6], at: [-.8, 3.9, -35], fov: 62 }; },
  // the ground at your feet, as a player sees it: the meadow by the crooked house, the big stage, the way in, and out over the fields
  'play: house': { play: [-15.6, 29.4, -1.45] }, 'play: stage': { play: [7.6, -20.4, 2.45] }, 'play: field': { play: [-44, 14, -1.75] }, feet: view({ eye: [1.6, 1.55, 24], at: [-.4, 0, 20.4], fov: 50 }),
  'play: lane': { play: [.6, 16, PI + .2] }, 'play: plaza': { play: [2, -4, PI + .1] }, 'play: river': { play: [24, 12, 1.5] }, 'play: vans': { play: [-31, -6, -1.7] }, 'play: jetty': { play: [51, 9, 1.2] }, stage: view({ eye: [9.4, 1.9, -19.6], at: [14.6, 1.9, -28.4], fov: 54 }),
  shore: view({ eye: [47.4, 1.0, 30], at: [38, 6.2, -20], fov: 62 }), cover2: view({ eye: [-2.6, 3.2, 25], at: [.8, 6.6, -26], fov: 64 })
};
void THREE;
