// Viewpoints for tools/look.mjs and for the picture on the first screen
import { WORLDS } from '../list.js';
import { bays } from '../shelves.js';
import { START, SNUG } from './plan.js';
import { sit, climb, rise, goIn } from './play.js';
const { sin, cos, PI } = Math, stand = (W, i) => { const a = W.models.L[i].at; W.off(a.sx, a.sz, a.sry); W.me.y = 0; W.cam.snap(W.me); };
// leaned in to one model, awake and moving. The camera is the one the player gets
const near = i => W => { rise(W); stand(W, i); W.still = 9; W.idleLook = 9; W.leaned = null; W.shotK = 0; return { t: 1.9 }; };
const views = {
  start: W => { W.cam.zoom = SNUG; return { play: START }; },
  wide: W => { W.off(1.2, -.9, PI); return { eye: [4.05, 1.72, 1.5], at: [-2.4, 1.15, -1.2], fov: 60, t: .3 }; },
  // a dark evening with the lamps low and the fire high, and every model in the picture awake
  cover: W => { W.skies?.go('night', 0); W.skies?.finish(); rise(W); W.off(-.95, -1.42, -2.5); W.me.y = 0; W.leaned = null; W.shotK = 0; W.idleLook = 0; const M = W.models, up = M.update.bind(M); M.update = dt => up(dt, () => 1.25); W.lampK = .72; W.light(W.sky.lamp * .72, W.sky.win); W.logs = 1; W.fireHi.value = 1.9; return { eye: [1.35, 1.36, -1.70], at: [-1.93, 1.12, -2.61], fov: 52, t: .05 }; },
  sink: W => { rise(W); stand(W, 4); W.still = 9; for (let i = 0; i < 50; i++) W.step(1 / 30, true); goIn(W, W.models.L[4]); W.sink.gone = true; return { t: .8 }; },
  two: W => { rise(W); stand(W, 4); W.still = 9; W.as(W.two, () => { W.off(-1.0, .6, -2.3); W.me.y = 0; W.cam.snap(W.me); }); return { t: 1.6 }; },
  cards: { eye: [.52, .75, 1.95], at: [.52, .30, 2.7], fov: 50 }, calendar: { eye: [3.75, 1.36, 2.0], at: [4.5, 1.30, 2.08], fov: 44 },
  south: { eye: [-.4, 1.62, -1.9], at: [.1, .85, 2.6], fov: 70 },
  west: { eye: [-.8, 1.5, .5], at: [-4.5, 1.35, 0], fov: 58 },
  desk: { eye: [1.35, 1.46, 1.05], at: [2.4, .88, 2.7], fov: 58 },
  fire: { eye: [-1.5, 1.05, .35], at: [-2.2, .55, 2.3], fov: 56 },
  cabinet: { eye: [.35, 1.35, 1.35], at: [.52, .98, 3], fov: 52 },
  p_along: W => { W.off(-1.0, -1.75, PI / 2); W.me.y = 0; W.cam.snap(W.me, -PI / 2 + .35); return { t: .3 }; },
  p_window: W => { rise(W); sit(W, 'window'); return { t: 1.6 }; }, p_chair: W => { rise(W); sit(W, 'chair'); return { t: 1.6 }; }, p_desk: W => { rise(W); sit(W, 'stool'); return { t: 1.6 }; }, p_ladder: W => { rise(W); climb(W); return { t: 3.4 }; }
};
bays(WORLDS).flatMap(b => b.worlds).forEach((w, i) => { views['m_' + w.id] = near(i); }); void sin; void cos;
// every view starts afresh. The ones with an eye of their own have all the cats drawn, for the room only counts what its own camera sees
for (const n in views) { const v = views[n]; views[n] = W => { if (W.sink) { W.sink = null; W.app.sinking = false; W.me.busy = false; W.shotK = 0; } const r = typeof v === 'function' ? v(W) : v; if (n !== 'start') W.cam.zoom = 1; W.allCats = !!r?.eye; return r; }; }
export default views;
