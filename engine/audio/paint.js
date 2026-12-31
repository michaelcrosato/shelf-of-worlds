// Wet colour and dry pencils: bristles on rough paper, a brush in a pot, drops, a wash that opens, something waking up in colour, rubbing out. Importing this file teaches them to sound.js.
import { teach } from './motor.js';
import { AIRS } from './airs.js';
import { chance } from './forge.js';
import { LOUD, NEAR, KEYED } from './hands.js';
const rnd = (a, b) => a + (b - a) * chance();
Object.assign(LOUD, { dip: -23, splat: -25, drip: -29, bloom: -20, scribble: -27, rubout: -25, flick: -25, pour: -23, riffle: -26, sprout: -26, bristles: -28, greatbird: -21 }); Object.assign(NEAR, { greatbird: 40, bloom: 9, splat: 5, pour: 8 }); Object.assign(KEYED, { bloom: 0, sprout: 0 });
teach('paint', {
  dip: (S, C) => { const c = C(.24); S.tone(c, 190, 0, .10, .8, { to: 420, type: 'sine', a: .004 }); S.hiss(c, .01, .16, .5, { f: 900, to: 420, q: .7, a: .01 }); for (let i = 0; i < 4; i++) { const f = rnd(420, 900); S.tone(c, f, .12 + i * rnd(.05, .08), .06, .4, { to: f * 1.7, type: 'sine', a: .003 }); } },
  splat: (S, C) => { const c = C(.24); S.hiss(c, 0, .07, 1, { f: 1500, to: 520, q: .7, a: .001 }); S.tone(c, rnd(200, 260), 0, .06, .5, { to: 110, type: 'sine', a: .001 }); for (let i = 0; i < 3; i++) S.hiss(c, .05 + i * .035, .03, .3, { f: rnd(1800, 3200), q: 1, a: .001 }); },
  drip: (S, C) => { const c = C(.2), f = rnd(620, 1050); S.tone(c, f, 0, .07, 1, { to: f * 1.8, type: 'sine', a: .002 }); S.hiss(c, .0, .02, .2, { f: 3000, q: .8, a: .001 }); },
  flick: (S, C) => { const c = C(.24); S.hiss(c, 0, .22, 1, { f: 700, to: 3000, q: .9, a: .05 }); S.hiss(c, .16, .08, .4, { f: 2400, q: .8, a: .004 }); },
  pour: (S, C) => { const c = C(.24); S.hiss(c, 0, 1.6, .7, { f: 420, to: 1100, q: .6, a: .4, src: 'pink' }); for (let i = 0; i < 14; i++) { const f = rnd(260, 700); S.tone(c, f, .1 + i * .095 + rnd(0, .05), .08, .4, { to: f * 1.6, type: 'sine', a: .004 }); } },
  // colour comes into something: a breath through paper and a small spread chord
  bloom: (S, C) => { const c = C(.22); S.hiss(c, 0, .8, .20, { f: 600, to: 2600, q: .7, a: .22 }); [261.6, 392, 523.3, 659.3, 784].forEach((f, i) => { S.tone(c, f, i * .055, 1.0 - i * .08, .55 - i * .06, { type: 'triangle', a: .02 }); S.tone(c, f * 2.003, i * .055, .5, .12, { type: 'sine', a: .02 }); }); },
  sprout: (S, C) => { const c = C(.2); [523.3, 784].forEach((f, i) => S.tone(c, f, i * .07, .3, .7, { to: f * 1.02, type: 'triangle', a: .01 })); S.hiss(c, 0, .2, .3, { f: 1400, to: 3000, q: .8, a: .05 }); },
  // the great bird answers: two long notes, the second bent up
  greatbird: (S, C) => { const c = C(.22); for (const [f, t, l, k] of [[698, 0, .6, 1.12], [932, .62, 1.0, 1.26]]) { S.tone(c, f, t, l, 1, { to: f * k, type: 'triangle', a: .07, hold: 1, r: .25, vib: [5.5, .012], lp: 3000 }); S.tone(c, f * 1.5, t + .03, l * .8, .22, { to: f * 1.5 * k, type: 'sine', a: .1 }); S.hiss(c, t, l * .8, .06, { f: 2000, q: 1.2, a: .1 }); } },
  scribble: (S, C) => { const c = C(.22); let t = 0; for (let i = 0; i < 7; i++) { const l = rnd(.05, .09); S.hiss(c, t, l, i % 2 ? .7 : 1, { f: i % 2 ? 2100 : 2700, to: i % 2 ? 2700 : 2000, q: 1.6, a: l * .4 }); t += l * 1.05; } },
  rubout: (S, C) => { const c = C(.24); for (let i = 0; i < 6; i++) S.hiss(c, i * .11, .10, 1 - (i % 2) * .3, { f: i % 2 ? 760 : 1050, to: i % 2 ? 1050 : 700, q: 1.1, a: .03, src: 'pink' }); },
  riffle: (S, C) => { const c = C(.22); S.hiss(c, 0, .34, 1, { f: 1500, to: 3600, q: .7, a: .10 }); S.hiss(c, .26, .12, .6, { f: 900, q: .8, a: .01, src: 'pink' }); }
});
// wet hair on rough paper: it catches on the tooth of the sheet, over and over
AIRS.bristles = { sec: 5, db: -28, make: R => { R.bed('pink', 1250, 'band', .7, .34, [3.1, .35], [9.7, .25]).bed('white', 3100, 'band', .8, .10, [6.3, .5], [.9, .3]).bed('pink', 420, 'band', .9, .22, [2.2, .3]); } };
