// Viewpoints for tools/look.mjs and for the pictures the first screen shows
import { HYDRANT, DRUM, FLORIST } from './street.js';
import { CHESS, PLAY, DIAMOND, LOG } from './extra.js';
const foot = (W, v) => { W.input.value = () => 0; W.seat = null; if (W.mover !== W.feet) W.board(W.feet, true); return v; };
const { PI } = Math;
export default {
  cover: { eye: [12.2, 3.5, 35.6], at: [-6.2, 3.5, 23], fov: 58, t: 2.4 },
  crossing: { eye: [1.4, 2.0, 48.6], at: [-7.6, 3.0, 20], fov: 56, t: 2.4 },
  start: { play: [6.3, 51, Math.PI] },
  avenue: { eye: [-3, 2.0, 56], at: [-7, 3.4, 10] },
  corner: { eye: [12.5, 5.5, 94], at: [-6, 4, 40] },
  bridge: { eye: [66, 1.6, -41], at: [50, 0.8, -60] },
  terrace: { eye: [72, 3.6, -9], at: [57, 1.6, -30] },
  mall: { eye: [62, 2.2, 49], at: [62, 2.4, 0] },
  stand: W => { W.played = true; return { eye: [65, 2.6, 69], at: [61.6, 2.0, 57], t: 1 }; },
  lawn: { eye: [22, 2.4, 20], at: [38, 1.2, 2] },
  hero: { eye: [7.6, 1.5, 48.6], at: [6.3, 1.0, 51], fov: 40 },
  street: { eye: [-1, 1.7, 30], at: [-8, 3.0, 0] },
  bike: W => { W.board(W.bike, true); Object.assign(W.bike, { x: 15, z: 39.4, ry: 1.7, v: 5, y: .3 }); W.input.value = k => k === 'go' ? 1 : 0; W.cam.snap(W.me, 1.7 + 2.5); return { t: .7 }; },
  cafe: { eye: [-9.7, 1.9, 38.2], at: [-13.2, 1.0, 34], fov: 60 },
  cart: { eye: [4.6, 1.8, 31], at: [7.8, 1.0, 34], fov: 50 },
  picnic: { eye: [31.2, 1.5, 4.8], at: [33, .5, 1.6], fov: 45 },
  row: W => { const b = W.boats.find(b => b.row); return { eye: [b.x + 3.6, .6, b.z + 3.2], at: [b.x, -.1, b.z], fov: 45, t: .1 }; },
  dog: W => { const s = W.stray; return { eye: [s.x + 1.8, 1.4, s.z + 1.8], at: [s.x, .7, s.z], fov: 45, t: .05 }; },
  rock: { eye: [77, 1.9, 32], at: [87, 1.7, 20], fov: 52 },
  walkers: W => { const w = W.walkers.list.find(q => q.p.hold === 'leash').p; return { eye: [w.x + Math.sin(w.ry) * 3.4 + .8, w.y + 1.5, w.z + Math.cos(w.ry) * 3.4], at: [w.x, w.y + .8, w.z], fov: 45, t: .05 }; },
  above: { eye: [40, 60, 110], at: [40, 0, 0], fov: 60 },
  // where you really stand
  shops: W => foot(W, { play: [-11.2, 21, Math.PI * .75, .14, -.6] }),
  hydrant: { eye: [HYDRANT[0] - 2.4, 1.7, HYDRANT[1] + 5.4], at: [HYDRANT[0] + 1.6, .8, HYDRANT[1]], fov: 50, t: 2 },
  drummer: { eye: [DRUM[0] - 2.6, 1.6, DRUM[1] + 4.0], at: [DRUM[0] - .4, .8, DRUM[1]], fov: 48 },
  florist: { eye: [FLORIST[0] - 4.4, 1.6, FLORIST[1] - 3.2], at: [FLORIST[0], 1.0, FLORIST[1]], fov: 48 },
  chess: { eye: [CHESS[0][0] - .6, 2.6, CHESS[0][1] + 4.0], at: [CHESS[0][0] + 1.0, 1.7, CHESS[0][1] - .8], fov: 48 },
  playground: { eye: [PLAY[0] + 10, 3.0, PLAY[1] + 10], at: [PLAY[0], 1.1, PLAY[1]], fov: 50 },
  game: { eye: [DIAMOND[0] + 8.6, 3.6, DIAMOND[1] + 12.5], at: [DIAMOND[0] - .6, 1.2, DIAMOND[1] + 1.5], fov: 50, t: 1.5 },
  dock: W => foot(W, { play: [73, -36.2, Math.PI, .05] }),
  log: { eye: [LOG[0] + 1.6, .5, LOG[1] + 3.8], at: [LOG[0], -.4, LOG[1]], fov: 42 },
  swing: { eye: [PLAY[0] - 1, 1.8, PLAY[1] + 1.4], at: [PLAY[0] - 4.2, 1.2, PLAY[1] - 1.5], fov: 48 },
  fetch: W => { foot(W); W.off(33, 9, Math.PI); const s = W.stray; s.x = 32.2; s.z = 6.6; s.friend = 90; W.fetch.state = 'ground'; W.fetch.m.visible = true; Object.assign(W.fetch, { x: 32.6, z: 7.6, y: W.space.floor(32.6, 7.6, 9) + .055, chase: false }); s.y = W.space.floor(s.x, s.z, 9); return { play: [33, 9, Math.PI], t: 1.2 }; },
  // the ground at your feet, as a player sees it: a path through the trees, long grass by a trunk, the lawn, the foot of the big rock, the long walk
  'play: path': W => foot(W, { play: [27, 33, 2.4] }), 'play: lawn': W => foot(W, { play: [30, 12, 2.6] }), 'play: trees': W => foot(W, { play: [22.6, 12, -.5] }), 'play: rock': W => foot(W, { play: [80.6, 30, 2.4] }), 'play: mall': W => foot(W, { play: [60, 40, PI] }), feet: { eye: [26.4, 1.75, 26.5], at: [28.6, .5, 23.4], fov: 50 },
  // two players (tools/look.mjs park --two side --shots two,race2): one on foot by the lawn, one out on the bike; and both on bikes
  two: W => { foot(W, {}); W.off(14, 41, 1.2); W.cam.snap(W.me, 1.2 + 2.7); W.as(W.two, () => { W.board(W.bike, true); Object.assign(W.bike, { x: 20, z: 36, ry: 2.4, v: 5, y: .3 }); W.input.value = k => k === 'go' ? 1 : 0; W.cam.snap(W.me, 2.4 + 2.6); }); return { t: .7 }; },
  race2: W => { for (const [p, d] of [[W.first, 0], [W.two, 2.2]]) W.as(p, () => { W.board(W.bike, true); Object.assign(W.bike, { x: 49 + d, z: -8 + d, ry: 3.5, v: 7, y: W.space.floor(49, -8, 5) }); W.input.value = k => k === 'go' ? 1 : 0; W.cam.snap(W.me, 3.5 + 2.9); }); return { t: .6 }; }
};
