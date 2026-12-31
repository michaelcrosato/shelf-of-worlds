// Sounds of the canal: iron doors, a pulley, wood on stone, the current going and coming back, and somebody who practises behind a violet door. Taught to sound.js by the market's noise.js.
import { teach } from '../../../engine/audio/motor.js';
import { chance as random } from '../../../engine/audio/forge.js';
const rnd = (a, b) => a + (b - a) * random();
teach('canal', {
  knock: (S, C) => { const c = C(.34, 6); S.tone(c, 118, 0, .20, .9, { to: 74, type: 'triangle', a: .002 }); S.hiss(c, 0, .05, .7, { f: 620, q: .9, a: .001 }); S.tone(c, 310, .004, .07, .35, { to: 240, a: .001 }); S.hiss(c, .05, .22, .25, { f: 900, to: 380, q: .7 }); },
  crank: (S, C) => { const c = C(.22, 6), f = rnd(420, 560); S.tone(c, f, 0, .13, .5, { to: f * 1.22, type: 'sawtooth', lp: 1500, q: 4, a: .03 }); for (let i = 0; i < 3; i++) S.hiss(c, i * .07, .02, .6, { f: 1500 + i * 260, q: 4, a: .001 }); },
  // the wheel stops: everything that hummed runs down, and one big switch falls
  powerdown: (S, C) => { const c = C(.42, 30); S.hiss(c, 0, .05, .9, { f: 1700, q: 1, a: .001 }); S.tone(c, 96, 0, .30, .9, { to: 48, type: 'square', lp: 420, a: .002 }); S.tone(c, 220, .12, 2.6, .6, { to: 34, slide: 2.4, type: 'sawtooth', lp: 900, a: .02 }); S.tone(c, 331, .16, 2.2, .35, { to: 50, slide: 2.0, type: 'sawtooth', lp: 1100, a: .02 }); S.hiss(c, .3, 2.0, .22, { f: 900, to: 160, q: .6, a: .1 }); },
  powerup: (S, C) => { const c = C(.40, 30); S.tone(c, 34, 0, 2.6, .7, { to: 110, slide: 2.3, type: 'sawtooth', lp: 700, a: .3 }); S.tone(c, 51, .3, 2.4, .4, { to: 220, slide: 2.0, type: 'sawtooth', lp: 1200, a: .3 }); for (let i = 0; i < 7; i++) S.tone(c, 74, i * .36, .16, .6, { to: 52, type: 'triangle', a: .002 }); S.hiss(c, 2.3, .06, .6, { f: 2100, q: 1.2, a: .001 }); },
  // one sign: a relay, and the gas in the tube catches
  relay: (S, C, o) => { const c = C(.26, 12), f = o.f || 220; S.hiss(c, 0, .02, .9, { f: 2600, q: 1.6, a: .001 }); S.tone(c, 160, 0, .06, .5, { to: 110, type: 'square', lp: 900, a: .001 }); for (let i = 0; i < 4; i++) S.tone(c, f * 2, .05 + i * .06 * (1 + random()), .035, .4, { type: 'sawtooth', lp: 2400, a: .002 }); S.tone(c, f, .30, .7, .35, { type: 'sawtooth', lp: 1300, a: .04 }); S.tone(c, f * 4, .30, .5, .10, { type: 'triangle', a: .04 }); },
  hey: (S, C) => { const c = C(.26, 9), f = rnd(190, 330); S.tone(c, f, 0, .16, .8, { to: f * 1.35, type: 'sawtooth', lp: 1300, q: 3, a: .03 }); S.tone(c, f * 1.38, .16, .30, .7, { to: f * 1.02, type: 'sawtooth', lp: 1500, q: 3, a: .03, vib: [6, .015] }); },
  chimes: (S, C) => { const c = C(.24, 20); [523, 659, 784, 988, 1175, 1318, 1568].forEach((f, i) => { S.tone(c, f, i * .13, 1.5, .5 - i * .035, { a: .002 }); S.tone(c, f * 2.76, i * .13, .4, .10, { a: .001 }); }); },
  // four bars of a trumpet with a felt hat over it, and the player stops to think
  riff: (S, C, o) => { const c = C(.24, 10), f = o.f || 392, L = random() < .5 ? [[0, 1, .28], [.32, 1.189, .14], [.48, 1.335, .5], [1.12, 1.189, .2], [1.36, 1, .7]] : [[0, 1.498, .4], [.46, 1.335, .16], [.66, 1.189, .16], [.86, .891, .3], [1.24, 1, .8]]; for (const [t, k, l] of L) { S.tone(c, f * k, t, l, .7, { type: 'sawtooth', lp: 1500, q: 2, a: .03, vib: [5.4, .010] }); S.tone(c, f * k * 2, t, l * .8, .22, { type: 'triangle', a: .03 }); } }
});
