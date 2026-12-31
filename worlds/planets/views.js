// Places to look from. at(): stand there and face an angle. to(): stand there and face something. Both let the camera settle behind you
import { vec } from '../../engine/play/round.js';
import { dir } from './plan.js';
import { ORDER } from './story.js';
import { HOMES, PLACE, SNOWMAN } from './far.js';
const settle = (W, n = 40) => { for (let i = 0; i < n; i++) W.step(1 / 30, true); }, down = W => { if (W.mover !== W.feet) W.board(W.feet, true); W.cam.mind = null; W.me.busy = false; W.me.act = ''; };
const at = (W, id, d, face, n) => { down(W); W.feet.put(W.field.of[id], d, face); W.cam.snap(W.me); settle(W, n); };
const to = (W, id, d, p, n) => { const b = W.field.of[id]; at(W, id, d, p.clone().sub(b.at(d)), n); }, of = (W, id, d, y = 0) => W.field.of[id].at(d, y), mid = (W, id) => W.field.of[id].c;
// some lights already won, so that the kite is long
const lights = (W, n) => { for (const id of ORDER.slice(0, n)) W.story.give(id, W.me); W.me.happy = 0; settle(W, 60); };
export default {
  start: W => { at(W, 'home', dir(90, 0), Math.PI); return {}; },
  cover: W => { lights(W, 6); at(W, 'home', dir(72, 0), Math.PI - .2, 60); W.me.happy = 0; return { eye: [2.4, 10.6, 3.6], at: [-1.5, 8.5, -9], fov: 60 }; },
  front: { eye: [3, 15, -11], at: [0, 6, 4], fov: 50 },
  patch: W => { at(W, 'home', dir(48, 40), 1.5); return {}; },
  bench: W => { at(W, 'home', dir(44, -78), 1.2); return {}; },
  back: W => { at(W, 'home', dir(8, 180), 0); return {}; },
  small: W => { at(W, 'small', dir(10, 170), .4); return {}; },
  sea: W => { at(W, 'sea', dir(-20, 205), 2.6); return {}; },
  light: W => { at(W, 'sea', dir(76, 215), 1.2); return {}; },
  tree: W => { at(W, 'tree', dir(-20, 60), 5.6); return {}; },
  wood: W => { to(W, 'tree', dir(20, 150), of(W, 'tree', dir(50, 100), 2)); return {}; },
  block: W => { to(W, 'block', dir(24, 118), of(W, 'block', HOMES[2], 2)); return {}; },
  street: W => { to(W, 'block', dir(-22, 118), of(W, 'block', HOMES[4], 2)); return {}; },
  desert: W => { at(W, 'desert', dir(-30, 40), .8); return {}; },
  winter: W => { to(W, 'winter', W.field.of.winter.go(SNOWMAN, W.field.of.winter.sun, 3.4), of(W, 'winter', SNOWMAN, 1)); return {}; },
  hollow: W => { at(W, 'hollow', dir(-40, 60), 3.6); return {}; },
  inside: W => { to(W, 'garden', W.tour.at(.5), of(W, 'garden', W.tour.at(.95), 3)); return {}; },
  inside2: W => { to(W, 'garden', W.tour.at(3.4), of(W, 'garden', W.tour.at(3.9), 3)); return {}; },
  dark: W => { at(W, 'dark', dir(5, 60), 5.4); return {}; },
  far: { eye: [-70, 30, 30], at: [4, 5, -5], fov: 50 },
  // while something is going on
  'play:kite': W => { lights(W, 5); at(W, 'home', dir(66, 140), 2.2); W.input.move = { x: 0, y: -1 }; settle(W, 34); W.input.move = { x: 0, y: 0 }; return {}; },
  'play:leaves': W => { W.story.step.tree = 1; at(W, 'tree', dir(10, 200), 2.2, 10); const m = W.input.move; for (let i = 0; i < 120; i++) { W.input.move = { x: 0, y: -1 }; W.step(1 / 30, true); } W.input.move = m; return {}; },
  'play:vine': W => { to(W, 'home', dir(52, 120), mid(W, 'tree')); W.toys.plant(); settle(W, 110); return {}; },
  'play:comet': W => { down(W); const b = W.comet.b; W.feet.put(b, dir(80, 0), 0); W.cam.snap(W.me); settle(W, 90); return {}; },
  'play:lamp': W => { lights(W, 8); to(W, 'dark', W.field.of.dark.go(PLACE, W.field.of.dark.sun, 3), of(W, 'dark', PLACE, 1)); W.story.finale(); settle(W, 380); return {}; },
  'play:open': W => { settle(W, 460); W.story.dance = 0; settle(W, 260); return {}; },
  cat: W => { const h = W.field.of.home, p = vec(W.cat.b.x, W.cat.b.y, W.cat.b.z), d = h.to(p); to(W, 'home', h.go(d, h.frame(d, 0).E.clone().addScaledVector(W.cat.b.x < 0 ? vec(-1, 0, 0) : vec(1, 0, 0), 2), 2.2), p); return {}; },
  'play:cat': W => { const p = W.cat.b; return { eye: [p.x - 1.5, p.y + 1.0, p.z - 1.1], at: [p.x, p.y + .15, p.z], fov: 40 }; },
  two: W => { [W.first, W.two].forEach((p, i) => p && W.as(p, () => { W.feet.put(W.field.of.home, dir(i ? 66 : 76, i ? 150 : 30), Math.PI + (i ? .5 : -.2)); W.cam.snap(W.me); })); settle(W, 40); return {}; }
};
