// The lines the friends skate, as plain steps for the pilot in tape.js, and the long one that everybody rides together at the end.
import * as P from './plan.js';
const { PI, max } = Math;
export const OPTS = W => ({ high: P.high, kind: P.kind, edgeSet: OPTS.set, edges: P.EDGES, inward: (k, x, z) => P.inward(P.POOLS[k], x, z), depth: (x, z) => max(0, -P.high(x, z)), rim: P.lipAt, ...(W ? { floor: (x, z, y) => W.space.floor(x, z, y, .1) } : {}) });
export const LINES = {
  // Juno: the plaza from end to end, everything on the way kicked over
  juno: { start: [-41.2, -19, PI / 2, 2], sec: 34, steps: [{ to: [-28, -19.6], pop: .35, flip: 0 }, { to: [-17, -21.4], pop: .3, flip: 7 }, { to: [-4.6, -19.05], r: .7, pop: .30, edge: 0 }, { to: [10, -20], pop: .3, flip: 3 }, { to: [19, -22] }, { to: [30, -21.4], pop: .3, flip: 0 }, { to: [33, -18] }, { to: [24, -19.6] }, { to: [6, -21], pop: .32, spin: .9 }, { to: [-14, -20.5], pop: .34, flip: 5 }, { to: [-32, -19] }, { to: [-41, -19], r: .6 }, { s: 1.2, x: 0 }, { to: [-34, -21], brake: 1, max: 2 }] },
  // Bo: rails and ledges, never in a hurry
  bo: { start: [-24, 6.4, PI / 2, 1], sec: 30, steps: [{ to: [-19, 5.6] }, { to: [-7.8, 5.2], r: .9, pop: .32, edge: 0 }, { to: [6.4, 4.2] }, { to: [8.4, 6.4], brake: .1 }, { to: [4.0, 8.6] }, { to: [-.9, 12.86], r: .5, pop: .3, edge: 6 }, { to: [-9, 12.0] }, { to: [-18, 13.2] }, { to: [-26, 11] }, { to: [-28, 6.4] }, { to: [-24.6, 5], brake: 1, max: 2 }] },
  // Tomo: round and round the kidney
  tomo: { start: [1.0, 13.6, PI / 2, 2.4], sec: 26, steps: [{ to: [6, 14.6] }, { to: [15, 14.6] }, { to: [18, 18] }, { to: [14, 20] }, { to: [8, 18.4] }, { to: [5, 15] }, { to: [9, 12.4] }, { to: [16, 15] }, { to: [17.6, 18.6] }, { to: [12.4, 19.4] }, { to: [2.4, 15.2], lip: 1, flip: 7, max: 5 }, { to: [-1.4, 14.2], max: 3 }, { to: [-1.6, 13.6], brake: 1, max: 1.5 }] },
  // Ines: the deep end, straight up and down, higher every time
  ines: { start: [-20.6, -14.6, 0, 2.4], sec: 26, steps: [{ to: [-20.6, -6] }, { s: 13.5, y: -1, airs: [{}, { grab: 8 }, { flip: 0 }, { grab: 4 }, { spin: 1 }, { grab: 0 }] }, { to: [-20, -11.7], lip: 1, max: 4 }, { to: [-20.4, -16.6], brake: 1, max: 2 }] },
  // Fitz: the half pipe, there and back
  fitz: { start: [-28.0, 17.4, -PI / 2, 2.2], sec: 26, steps: [{ s: 24, y: -1, airs: [{}, { flip: 0 }, { grab: 0 }, {}, { flip: 7 }, { grab: 5 }] }] },
  // Wanda: the shallow pool, the steps, and the table on the way back
  wanda: { start: [18.8, 4.6, PI, 1], sec: 34, steps: [{ to: [19.4, -.6], r: .5, pop: .34 }, { to: [19.4, -7] }, { to: [16, -10] }, { to: [10.8, -10], lip: 1, max: 5 }, { to: [7.6, -8] }, { to: [7.6, 3] }, { to: [16, 6.4] }, { to: [24.6, 6.2], r: .7 }, { to: [31.0, 6.2], r: .5, pop: .25, flip: 0 }, { to: [37, 5] }, { to: [35, 1.4] }, { to: [24, 1.6] }, { to: [19, 4.4], brake: 1, max: 3 }] }
};
export const LONG = { start: [-14.6, -29.0, 0, 3.4], sec: 60, steps: [{ to: [-14.6, -25.9], r: .5, pop: .3 }, { to: [-14.6, -14] }, { to: [-14.6, -4] }, { to: [-14.6, 2.2], lip: 1, grab: 8, max: 4 }, { to: [-13.4, 5.0] }, { to: [-8, 7.6] }, { to: [-1, 9.4] }, { to: [5, 13.4] }, { to: [12, 16.6] }, { to: [20.6, 19.6], lip: 1, flip: 0, max: 4 }, { to: [23.0, 19] }, { to: [23.6, 12.6] }, { to: [20.4, 7.6] }, { to: [19.0, 3] }, { to: [18.9, -.8], r: .5, pop: .3 }, { to: [18.6, -7] }, { to: [15.4, -10] }, { to: [10.6, -10.4], lip: 1, max: 4 }, { to: [7.6, -13] }, { to: [3, -20] }, { to: [-1, -22.4], max: 4 }, { to: [-2.4, -23.2], brake: 1, max: 2 }] };
