// The line the pictures hang on at the mouth of the river: a rope with two pegs for each
import { Geo, sag } from '../../engine/gfx/geo.js';
import { VIL } from './riverparts.js';
export function hut(R) { if (R.rope) return; const W = R.W, g = new Geo(191), a = VIL.at(-12.4, 9.6), b = VIL.at(1.2, 9.6), y = VIL.y + 2.24; g.set({ l: 'fabric', c: [.72, .60, .40], u: 4 });
  g.tube(sag([a[0], y, a[1]], [b[0], y, b[1]], .10, 18), .012, 5, { keep: 1 }); for (const x of [-10.6, -7.9, -5.2, -2.5, .1]) for (const e of [-.75, .75]) { const p = VIL.at(x + e, 9.62);
  g.set({ l: 'timber', c: [.86, .66, .42], u: 2 }); g.push(p[0], VIL.y + 2.17, p[1], VIL.a).box(.04, .11, .03, .005).pop(); } R.rope = W.add(g, { cast: false }); }
