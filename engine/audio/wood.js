// Sounds of small animals in a wood, made in code: a cub that calls, a whimper under leaves, a mouse, a nose at work, paws digging. Importing this file teaches them to sound.js.
import { teach } from './motor.js';
import { chance as random } from './forge.js';
const rnd = (a, b) => a + (b - a) * random();
teach('wood', {
  yip: (S, C) => { const c = C(.24), f = rnd(760, 900); S.tone(c, f, 0, .09, 1, { to: f * 1.5, type: 'triangle', a: .008 }); S.tone(c, f * 1.25, .12, .10, .8, { to: f * .9, type: 'triangle', a: .008 }); S.hiss(c, 0, .10, .12, { f: 2600, q: 1 }); },
  whine: (S, C) => { const c = C(.17), f = rnd(820, 960); S.tone(c, f, 0, .5, 1, { to: f * 1.28, type: 'triangle', a: .10, vib: [7, .02] }); S.tone(c, f * 1.3, .55, .34, .7, { to: f * .85, type: 'triangle', a: .05 }); },
  squeak: (S, C) => { const c = C(.16); for (let i = 0; i < 3; i++) S.tone(c, rnd(2500, 3000), i * .075, .045, 1, { to: 3500, type: 'sine', a: .004 }); },
  sniffs: (S, C) => { const c = C(.16); for (const t of [0, .16, .30]) S.hiss(c, t, .09, 1, { f: 1500, to: 2300, q: 1.1, a: .03 }); },
  dig: (S, C) => { const c = C(.26); S.hiss(c, 0, .12, 1, { f: 900, to: 420, q: .8, a: .01, src: 'pink' }); S.hiss(c, .02, .10, .5, { f: 3200, q: .7, a: .01 }); },
  nuzzle: (S, C) => { const c = C(.20); [523, 659, 784].forEach((f, i) => S.tone(c, f, i * .09, .5, .7 - i * .12, { type: 'sine', a: .01 })); },
  chuff: (S, C) => { const c = C(.24); S.hiss(c, 0, .16, 1, { f: 420, to: 260, q: .9, a: .02, src: 'pink' }); S.hiss(c, .20, .12, .6, { f: 380, to: 240, q: .9, a: .02, src: 'pink' }); }
});
