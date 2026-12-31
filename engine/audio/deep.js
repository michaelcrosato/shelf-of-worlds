// Sounds of a small submarine and of what lives far below it: ballast, thrusters, the arm, a ping and what comes back, a hull that settles, and two very large voices.
// Importing this file teaches them to sound.js.
import { teach } from './motor.js';
import { LOUD } from './hands.js';
import { AIRS } from './airs.js';
import { chance as random } from './forge.js';
const rnd = (a, b) => a + (b - a) * random(), HZ = n => 440 * 2 ** ((n - 69) / 12);
// a voice like a very big animal's: each note slides into the next, with a breath under it. L: [note, seconds, how far it bends]
const sing = (S, c, L, o = {}) => { let t = 0; for (const [n, l, b = 0] of L) { if (n) { const f = HZ(n); S.tone(c, f * 2 ** ((b < 0 ? b : 0) / 12), t, l * 1.12, .62, { to: f * 2 ** ((b > 0 ? b : 0) / 12), slide: l * .5, type: 'triangle', lp: o.lp || 1100, hold: 1, a: .22, r: .5, vib: [o.v || 4.2, .009] }); S.tone(c, f * 2, t + .04, l, .20, { type: 'sine', hold: 1, a: .30, r: .5, vib: [o.v || 4.2, .012] }); S.tone(c, f * 3.01, t + .08, l * .8, .07, { type: 'sine', hold: 1, a: .35, r: .4 }); S.hiss(c, t, l, .05, { f: f * 2.4, q: 2.2, src: 'pink', a: .3 }); } t += l; } };
// the tune in two halves: the one below asks, the one above answers. In B, slow
export const HALF = [[47, 1.3, 1], [54, 1.1], [52, 1.7, -1], [51, .7], [54, 2.3, 2]], REPLY = [[59, 1.2, -1], [58, .8], [54, 1.5], [56, .8, 1], [52, .9], [47, 2.6, -1]];
teach('deep', {
  sonar: (S, C) => { const c = C(.4, 20); S.tone(c, 980, 0, .9, .8, { to: 940, a: .004, r: .7 }); S.tone(c, 1960, 0, .35, .22, { a: .003 }); S.tone(c, 965, .42, .8, .28, { a: .05, r: .6 }); S.tone(c, 950, .9, .9, .12, { a: .08, r: .7 }); },
  echo: (S, C, o) => { const c = C(.3, 12), f = o.f || 760; S.tone(c, f, 0, .5, .7, { a: .02, r: .4 }); S.tone(c, f * 1.5, .02, .3, .2, { a: .03 }); },
  hiss: (S, C) => { const c = C(.3, 5); S.hiss(c, 0, .75, 1, { f: 2600, to: 1300, q: .6, a: .03 }); S.hiss(c, .02, .5, .4, { f: 700, to: 420, q: .8, src: 'pink' }); for (let i = 0; i < 6; i++) S.tone(c, rnd(180, 420), .25 + i * .08, .07, .3, { to: rnd(420, 760) }); },
  blow: (S, C) => { const c = C(.4, 6); S.hiss(c, 0, 1.5, 1, { f: 900, to: 2300, q: .5, a: .12, src: 'pink' }); for (let i = 0; i < 16; i++) S.tone(c, rnd(140, 520), .1 + i * rnd(.05, .09), .08, rnd(.2, .5), { to: rnd(400, 900) }); },
  arm: (S, C) => { const c = C(.2, 4); S.tone(c, 210, 0, .5, .5, { to: 320, type: 'sawtooth', lp: 1200, hold: 1, a: .05, r: .08 }); S.tone(c, 423, 0, .5, .16, { to: 640, type: 'square', lp: 1700, hold: 1, a: .05, r: .08 }); },
  grab: (S, C) => { const c = C(.4, 5); S.hiss(c, 0, .03, 1, { f: 1500, q: 1.4, a: .001 }); S.tone(c, 300, 0, .12, .8, { to: 150, type: 'triangle' }); S.tone(c, 1240, .01, .3, .22, { a: .001 }); },
  knock: (S, C) => { const c = C(.5, 6); S.tone(c, 96, 0, .35, 1, { to: 52, type: 'triangle' }); S.tone(c, 233, 0, .5, .3, { a: .002 }); S.tone(c, 391, .004, .32, .16, { a: .002 }); S.hiss(c, 0, .12, .4, { f: 500, q: .6 }); },
  creak: (S, C) => { const c = C(.3, 6), f = rnd(88, 120); S.tone(c, f, 0, 1.1, .7, { to: f * 1.35, slide: .8, type: 'sawtooth', lp: 620, hold: 1, a: .3, r: .3, vib: [11, .05] }); S.tone(c, f * 2.7, .5, .5, .2, { to: f * 2.2, type: 'triangle', a: .1 }); },
  lever: (S, C) => { const c = C(.4, 7); S.tone(c, 74, 0, .8, .8, { to: 128, type: 'sawtooth', lp: 460, hold: 1, a: .15, r: .2, vib: [8, .05] }); S.tone(c, 110, .78, .3, 1, { to: 60 }); S.hiss(c, .76, .09, .5, { f: 900, q: .8 }); },
  // a horn of stone and bronze, as wide as a house
  shell: (S, C, o) => { const c = C(.5, 30), f = o.f || 123.5; for (const [m, k] of [[1, .7], [2, .34], [3, .22], [4, .10], [5, .05]]) S.tone(c, f * m, .02 * m, 2.6, k, { type: 'sine', hold: 1, a: .25 + .05 * m, r: 1.1, vib: [3.1, .004] }); S.hiss(c, 0, 2.2, .10, { f: f * 5, q: 1.2, src: 'pink', a: .4 }); },
  half: (S, C) => sing(S, C(.5, 60), HALF), reply: (S, C) => sing(S, C(.5, 60), REPLY, { lp: 1500, v: 5 }),
  // breath of something asleep, and one eye opening
  sigh: (S, C) => { const c = C(.4, 30); S.hiss(c, 0, 2.4, 1, { f: 170, to: 300, q: .8, a: .9, src: 'brown', type: 'lowpass' }); S.tone(c, 62, .2, 1.9, .5, { to: 49, type: 'triangle', hold: 1, a: .5, r: .8 }); S.tone(c, 124, .2, 1.8, .2, { to: 98, type: 'sine', hold: 1, a: .5, r: .8 }); },
  twinkle: (S, C, o) => { const c = C(.2, 5), f = o.f || 1319; S.tone(c, f, 0, .5, .6, { a: .004, r: .4 }); S.tone(c, f * 2.01, .03, .3, .2, { a: .004 }); }
});
Object.assign(LOUD, { sonar: -20, echo: -27, hiss: -25, blow: -22, arm: -29, grab: -22, knock: -21, creak: -27, lever: -21, shell: -19, half: -20, reply: -20, sigh: -23, twinkle: -27 });
// thrusters under water: water first, a motor under it; and the ground humming where it is hot
AIRS.thrust ??= { sec: 4, db: -27, make: R => R.bed('pink', 480, 'band', .7, .5, [6.5, .25], [.6, .2]).bed('brown', 170, 'low', .6, .3).hum(82, .10, n => 1 / n ** 1.2, [5, .1]).hum(164.5, .05, n => 1 / n), speed: v => .7 + .55 * Math.min(1, v), live: { kind: 'lowpass', f: v => 420 + 2300 * Math.min(1, v) } };
AIRS.vents ??= { sec: 7, db: -26, make: R => R.bed('brown', 150, 'low', .6, .8, [.5, .3], [1.7, .2]).bed('pink', 620, 'band', .8, .16, [2.1, .4]).hum(55, .05, n => 1 / n) };
AIRS.abyss ??= { sec: 15, db: -27, make: R => R.bed('brown', 140, 'low', .6, .6, [.07, .4], [.17, .2]).bed('pink', 330, 'band', 1.6, .05, [.11, .7]).hum(61.7, .035, n => 1 / n ** 1.4, [.07, .5]).hum(92.5, .012, n => 1 / n, [.13, .6]) };
AIRS.servo2 ??= { sec: 2, db: -34, make: R => R.hum(196, .16, n => 1 / n ** 1.1, [9, .1]).bed('pink', 1300, 'band', 2, .08, [7, .3]), speed: v => .8 + .4 * Math.min(1, v) };
