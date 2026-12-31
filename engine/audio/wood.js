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
  // a fox's song: three long calls, the last one falling away. Then somebody asleep under the roots, three hungry beaks, ice that gives
  song: (S, C) => { const c = C(.20); [[540, 0, .55, 1.42], [610, .72, .60, 1.36], [700, 1.48, 1.05, .70]].forEach(([f, t, l, k]) => { S.tone(c, f, t, l, 1, { to: f * k, type: 'triangle', a: .07, hold: 1, r: .18, vib: [6, .016], lp: 2400 }); S.tone(c, f * 2.01, t + .02, l * .8, .22, { to: f * 2 * k, type: 'sine', a: .09 }); S.hiss(c, t, l * .7, .05, { f: 1800, q: 1.4, a: .08 }); }); },
  snore: (S, C) => { const c = C(.24); S.hiss(c, 0, 1.0, 1, { f: 210, to: 330, q: 2.4, a: .5, src: 'pink' }); S.hiss(c, 1.35, 1.1, .55, { f: 620, to: 380, q: 1.2, a: .3, src: 'pink' }); },
  cheep: (S, C) => { const c = C(.15); for (let i = 0; i < 5; i++) { const f = rnd(3300, 4100); S.tone(c, f, i * .115 + rnd(0, .02), .07, rnd(.6, 1), { to: f * 1.22, type: 'sine', a: .008 }); } },
  crack: (S, C) => { const c = C(.24); S.hiss(c, 0, .05, 1, { f: 3000, q: .7, a: .001 }); S.tone(c, 1900, .004, .30, .6, { to: 620, type: 'sine', a: .001 }); S.tone(c, 2700, .10, .22, .35, { to: 1100, type: 'sine', a: .001 }); S.hiss(c, .10, .03, .5, { f: 4200, q: .8, a: .001 }); },
  chuff: (S, C) => { const c = C(.24); S.hiss(c, 0, .16, 1, { f: 420, to: 260, q: .9, a: .02, src: 'pink' }); S.hiss(c, .20, .12, .6, { f: 380, to: 240, q: .9, a: .02, src: 'pink' }); }
});
