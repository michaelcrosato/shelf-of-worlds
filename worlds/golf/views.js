// Viewpoints for tools/look.mjs and for the pictures the first screen shows
import { START } from './plan.js';
const { sin, cos, PI } = Math;
// the player at the tee of a hole, as they see it; and a hole from its own corner. a: turned by so much from the way it is played
const at = (i, p = 0) => W => { W.golf.begin(W.g, i, { mute: true }); W.g.putt.cut(); if (p) { W.input.held = k => k === 'hit'; W.g.putt.held = p; } return { t: 1.5 }; };
const hole = (i, a, d, y, up = .8, fov = 50) => W => { const B = W.golf.boards[i], q = B.span, r = B.dir + a; return { eye: [q.x - sin(r) * d, y, q.z - cos(r) * d], at: [q.x, up, q.z], fov, t: .4 }; };
// for the picture on the first screen: at a tee with the club drawn back. Where the camera stands, counted from the ball: back, to the right, up; and what it looks at
const posed = (i, p, [b, s, y], [lb, ls, ly], fov) => W => { W.golf.quest.items.forEach((q, k) => { if (k < 6) q.got = true; }); at(i, p)(W); const B = W.golf.boards[i], [x, , z] = B.start, c = cos(B.dir), n = sin(B.dir), P = (b, s, y) => [x - n * b - c * s, y, z - c * b + n * s]; return { eye: P(b, s, y), at: P(lb, ls, ly), fov, t: 1.6 }; };
// on foot somewhere on the table
const foot = play => W => { if (W.mover === W.g.putt) W.off(play[0], play[1], play[2]); return { play }; };
export default {
  start: foot(START),
  cover: posed(8, .75, [2.6, 1.5, 1.25], [-6, -1.6, 1.9], 50),
  'play: book': foot([-28.0, 24.6, PI * .85]), 'play: middle': foot([0, 9.5, PI]), 'play: north': foot([-9.5, -12.5, PI * .8]), 'play: edge': foot([35, 7, -PI * .6]), 'play: under': foot([12.5, -9.6, -.8]), 'play: cushion': foot([-14.6, 14.2, -PI * .62]),
  tee1: at(0), tee2: at(1), tee3: at(2), tee4: at(3), tee5: at(4), tee6: at(5), tee7: at(6), tee8: at(7), tee9: at(8), tee10: at(9),
  all: { eye: [-37, 13, 37], at: [6, 0, -6], fov: 52 },
  hole1: hole(0, .7, 12, 6), hole2: hole(1, .7, 12, 7), hole3: hole(2, .6, 12, 7), hole4: hole(3, .6, 12, 7), hole5: hole(4, -.7, 12, 7), hole6: hole(5, .8, 12, 5), hole7: hole(6, .8, 12, 6), hole8: hole(7, .8, 12, 6), hole9: hole(8, .8, 13, 6),
  street: { eye: [-22.5, 1.5, 22.9], at: [-12, .9, 22.9], fov: 58 }, carousel: { eye: [5.5, 2.6, 26.5], at: [8.2, .9, 22.6], fov: 52 }, clam: { eye: [27.5, 1.6, 23.4], at: [26.8, .6, 19], fov: 56 }, ferry: { eye: [24.0, 1.9, 5.4], at: [25.8, .6, .2], fov: 56 },
  run: { eye: [12.6, 4.2, -1.6], at: [5, .9, .2], fov: 56 }, isles: { eye: [-11.0, 3.0, 3.6], at: [-19, 1.2, 0], fov: 54 }, loop: { eye: [-28.5, 2.0, -18.0], at: [-24.6, 1.9, -22.0], fov: 56 }, crater: { eye: [1.8, 2.4, -17.8], at: [-3, .5, -22], fov: 56 }, wheel: { eye: [17.6, 2.8, -17.0], at: [23.6, 2.0, -22.2], fov: 56 },
  cat: { eye: [-26.5, 4.0, 18.0], at: [-20.4, 1.2, 11.0], fov: 54 }, tower: { eye: [-26, 6, 22], at: [-34, 6.5, 13], fov: 54 }, dish: { eye: [28.4, 3.2, -23.4], at: [34.8, .6, -28.6], fov: 54 },
  lamp: { eye: [-14, 5, 22], at: [-5, 7, 10], fov: 56 }
};
