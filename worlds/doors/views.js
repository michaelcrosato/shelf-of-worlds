// Viewpoints for tools/look.mjs and for the picture the first screen shows. A view in another room says which: room, and eye and at from its middle
import { ROOMS, at, START } from './plan.js';
import { lift, drop, opened } from './story.js';
const { PI } = Math;
export const stand = (W, id, x, z, ry, k = 1) => { W.unseen = false; W.T.from = null; if (W.carry) drop(W); const [X, Z] = at(id, x, z); if (W.mover !== W.feet) W.board(W.feet, true); W.feet.k = k; W.me.grow = k; W.off(X, Z, ry); W.me.y = W.space.floor(X, Z, 30 * k); W.cam.snap(W.me); W.cam.c.home_ = W.doors.roomOf(X, Z); for (let i = 0; i < 40; i++) W.step(1 / 60, true); };
// a free camera in a room, with you somewhere out of the way
const see = (id, eye, to, o = {}) => W => { const [X, Z] = ROOMS[id].o; stand(W, id, o.me?.[0] ?? eye[0], o.me?.[1] ?? eye[2], o.me?.[2] ?? 0); o.do?.(W); const c = W.R.camera; W.unseen = !o.me && !o.home; c.room_ = W.T.from = W.T.rooms.get(id); c.home_ = W.T.rooms.get(o.home || id); return { eye: [X + eye[0], eye[1], Z + eye[2]], at: [X + to[0], to[1], Z + to[2]], fov: o.fov || 58, t: .001, room: id }; };
const play = (id, x, z, ry, o = {}) => W => { stand(W, id, x, z, ry, o.k); o.do?.(W); return { t: .4 }; };
// walk on with the stick held for so many seconds, from a place in a room
const go = (id, x, z, ry, secs, o = {}) => W => { stand(W, id, x, z, ry, o.k); o.do?.(W); const I = W.input, m = I.move; I.move = { x: 0, y: -(o.v ?? 1) }; for (let i = 0; i < secs * 60; i++) W.step(1 / 60, true); I.move = m; return { t: .001 }; };
const wide = (W, id, k = 1) => { const d = W.doors.doors.find(q => q.id === id); d.held = k; for (let i = 0; i < 60; i++) W.doors.tick(1 / 30); d.held = undefined; };
// you in one room while the camera is in another
const over = (W, id, x, z, ry) => { const [X, Z] = at(id, x, z); W.off(X, Z, ry); W.me.y = W.space.floor(X, Z, 9); W.unseen = false; for (let i = 0; i < 20; i++) W.step(1 / 60, true); };
export default {
  cover: see('hall', [-.46, 1.0, -3.05], [2.3, 1.33, -4.60], { fov: 46.5, home: 'meadow', do: W => { wide(W, 'meadow'); over(W, 'meadow', -.36, 10.4, PI - .3); } }),
  start: play('hall', .4, 4.6, PI), hall2: see('hall', [-3.6, 2.2, 5.8], [1.2, 1.3, -4]), hall3: see('hall', [1.9, 1.7, -5.9], [-2, 1.6, 6]), cupboard: see('hall', [.2, 1.5, -2.2], [3.4, 1.0, -4.6], { do: W => wide(W, 'meadow') }),
  'play:in': play('hall', 1.6, -4.35, PI / 2), meadow: see('meadow', [5, 2.2, 9], [-5, 1.6, -5]), back: see('meadow', [.8, 1.6, 7.5], [0, 1.0, 13], { do: W => wide(W, 'meadow', -1) }), ...Object.fromEntries([.9, 1.3, 1.7, 2.1, 2.5].map((t, i) => ['cross' + i, go('hall', .8, -4.35, PI / 2, t, { v: .8 })])), 'play:out': play('meadow', 0, 11.0, PI),
  'play:ball': W => { stand(W, 'meadow', 6.0, 4.9, -2.4); lift(W, W.ball); W.step(1 / 60, true); return { t: .4 }; }, 'play:lamp': W => { stand(W, 'snow', 0, -6, PI - .7); W.spots.list.find(q => q.label === 'Take the lantern').use(); return { t: .4 }; }, 'play:plane': W => { stand(W, 'hall', -2.0, 2.4, PI + .5); W.spots.list.find(q => q.label === 'Fold a paper plane').use(); return { t: .4 }; }, 'play:small': play('twins', 2.9, -1.0, -PI / 2, { k: .2 }), 'play:dial': play('library', 3.6, -1.3, PI / 2), 'play:snow': play('snow', 0, -9.6, PI), 'play:moon': play('glass', 2.2, 2.6, PI + .6), 'play:doll': play('landing', -.7, .3, -2.1),
  // both players: one in the hall at the cupboard, the other in the twin room, small
  two: W => { stand(W, 'hall', 1.75, -4.1, PI / 2 + .1); W.as(W.two, () => stand(W, 'meadow', -.3, 10.7, .05)); return { t: 1.4 }; },
  // moments of the story
  'play:corridor': go('corridor', 0, -8, PI, 1.6), 'play:balcony': play('library', -.2, -8.1, .15), 'play:bell': W => { stand(W, 'twins', .4, .6, -2.4); const m = W.marble; m.r = m.r0 * 5; m.put(W.K.twins.x - 1.4, .5, W.K.twins.z - 1.35); m.r = m.r0 * 5; m.vx = 1.6; return { t: 2.2 }; },
  'play:arch': W => { stand(W, 'stairs', 1.425, .95, PI); W.backs = .85; const I = W.input, m = I.move; I.move = { x: 0, y: -1 }; for (let i = 0; i < 26; i++) W.step(1 / 60, true); I.move = m; return { t: .5 }; }, 'play:tide': W => { stand(W, 'glass', 3.2, 1.6, -2.1); W.spots.list.find(q => /moon/.test(W.spots.label(q))).use(); return { t: 4.5 }; },
  'play:reach': W => { stand(W, 'landing', -1.05, -.5, -PI / 2); W.spots.list.find(q => /push the wardrobe/.test(W.spots.label(q)))?.use(); return { t: 1.1 }; },
  'play:turn': W => { stand(W, 'upside', -1.0, .1, PI / 2); W.spots.list.find(q => W.spots.label(q) === 'Twist the chandelier').use(); return { t: 2.4 }; },
  'play:front': W => { stand(W, 'hall', 0, 3.6, 0); W.front = true; opened(W, true); wide(W, 'front'); return { t: .6 }; },
  keeper: see('hall', [.95, 1.35, 3.9], [1.75, 1.1, 2.35], { fov: 50 }),
  twins: see('twins', [3.6, 2.0, 3.6], [-2.2, .9, -2.2]), twins2: see('twins', [-3.4, 1.6, -3.6], [3.0, .8, .6]), corridor: see('corridor', [.2, 1.5, -12], [0, 1.3, -20]), library: see('library', [.4, 1.7, 5.8], [-.3, 2.6, -6]), library2: see('library', [-3.4, 4.9, -7.2], [2.2, 1.6, 4]), dial: see('library', [1.6, 1.6, -.2], [5, 1.2, -1.8]),
  gallery: see('gallery', [2.4, 1.7, 3.8], [-1.2, 1.4, -4]), sea: see('sea', [.6, 1.9, 1.5], [.9, 1.3, -12]), sea2: see('sea', [3.4, 1.6, -8.4], [.4, 1.6, 0]), snow: see('snow', [.6, 1.7, 2.6], [-.2, 1.9, -12]), upside: see('upside', [3.0, 1.5, 3.4], [-1.2, 1.5, -1.6]),
  stairs: see('stairs', [1.5, 1.55, 1.75], [-.6, .6, -1.8]), well: see('stairs', [.5, 2.6, .5], [-.4, 9, -.6], { fov: 74 }), landing: see('landing', [3.2, 1.7, 2.6], [-2.2, 1.1, -1.4]), doll: see('landing', [-.55, 1.42, -.25], [-1.9, 1.16, -.5], { fov: 50, me: [-.9, -1.3, -PI / 2] }), window: see('landing', [-1.4, 1.5, 1.5], [4, 1.5, -.8], { me: [-.95, -.5, -PI / 2] }),
  glass: see('glass', [1.2, 1.7, 4.7], [-.5, 1.7, -2.6]), glass2: see('glass', [4.0, 1.8, 2.6], [-1.6, 1.3, -2.4]), garden: see('garden', [1.4, 1.7, 13], [-.6, 4.0, -4]), garden2: see('garden', [.4, 1.8, -.4], [0, 1.8, 16])
};
