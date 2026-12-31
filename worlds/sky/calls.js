// The sounds of the Cloud Cup. How a sound is written: docs/SOUND.md
import { teach } from '../../engine/audio/motor.js';
import { chance } from '../../engine/audio/forge.js';
const rnd = (a, b) => a + (b - a) * chance();
teach('sky', {
  // one goose, close to: two reeds that do not agree
  goose: (S, C) => { const c = C(.26, 9), f = rnd(330, 380); for (const [t, l, k] of [[0, .16, .8], [.19, .26, 1]]) { S.tone(c, f, t, l, .7 * k, { to: f * 1.42, slide: .05, type: 'sawtooth', lp: 2300, lpTo: 1300, a: .012 }); S.tone(c, f * 2.03, t + .02, l * .8, .35 * k, { to: f * 2.6, type: 'square', lp: 2600, a: .015 }); S.hiss(c, t, .05, .3, { f: 1600, q: 1.4 }); } },
  // through the middle of a gate: a breath, and a fifth that rises
  breath: (S, C, o) => { const c = C(.30), f = o.f || 587; S.hiss(c, 0, .55, .7, { f: 500, to: 2600, q: .8, a: .05 }); for (const [m, t, k] of [[1, 0, .6], [1.5, .07, .6], [2, .14, .5], [3, .20, .25]]) S.tone(c, f * m, t, .6, k, { a: .01, type: 'triangle' }); },
  // somebody goes past: cloth, wood, and air closing behind them
  goby: (S, C) => { const c = C(.40, 8); S.hiss(c, 0, .60, .9, { f: 420, to: 1500, q: .7, a: .16 }); S.hiss(c, .22, .5, .6, { f: 1500, to: 380, q: .8, a: .02, src: 'pink' }); S.tone(c, 118, .06, .4, .5, { to: 74, a: .10, type: 'triangle' }); },
  // in the still air behind another wing
  tow: (S, C) => { const c = C(.26); S.hiss(c, 0, 1.0, .8, { f: 260, to: 760, q: 1.2, a: .35, src: 'pink' }); S.tone(c, 147, 0, .9, .4, { to: 220, slide: .8, a: .3, type: 'triangle' }); },
  bikebell: (S, C) => { const c = C(.20, 7); for (const t of [0, .11, .30, .41]) for (const [f, k] of [[2350, .5], [3790, .3], [5230, .16]]) S.tone(c, f, t, .32, k, { a: .001 }); },
  // the horn that starts them
  startinghorn: (S, C) => { const c = C(.34, 14); for (const [m, k] of [[1, .8], [2, .5], [3, .34], [4, .2], [5.02, .12]]) S.tone(c, 196 * m, 0, 1.1, k, { a: .05, type: m < 3 ? 'triangle' : 'sine', vib: [5, .006] }); S.hiss(c, 0, .16, .3, { f: 700, q: .8 }); }
});
