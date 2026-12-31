// Sounds of small round worlds: something planted and what grows from it, a bell that is heard everywhere and the bells that answer, a great lamp coming on, shutters, a coupling, a whale that sings.
// Importing this file teaches them to sound.js.
import { teach } from './motor.js';
import { LOUD } from './hands.js';
import { chance as random } from './forge.js';
const rnd = (a, b) => a + (b - a) * random();
teach('orbit', {
  // a stick or a seed pushed into the ground, and a pat
  plant: (S, C) => { const c = C(.3, 4); S.hiss(c, 0, .10, .8, { f: 700, to: 300, q: .8, a: .01, src: 'pink' }); S.tone(c, 160, .06, .10, .9, { to: 78, type: 'triangle' }); S.hiss(c, .20, .07, .5, { f: 500, q: .8, a: .005, src: 'pink' }); S.tone(c, 120, .20, .08, .5, { to: 80, type: 'sine' }); },
  // it climbs: a rising run of soft wood notes with leaves opening round it
  grow: (S, C) => { const c = C(.22); [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24].forEach((n, i) => { const f = 196 * 2 ** (n / 12), t = i * .24; S.tone(c, f, t, .42, .55, { type: 'triangle', a: .02, to: f * 1.004 }); S.tone(c, f * 2, t + .02, .2, .16, { type: 'sine', a: .01 }); S.hiss(c, t + .03, .12, .16, { f: 1800 + i * 180, q: 1.2, a: .03 }); }); S.tone(c, 98, 0, 2.7, .35, { to: 392, type: 'triangle', slide: 2.6, hold: 1, a: .3, r: .4 }); },
  clunk: (S, C) => { const c = C(.4, 5); S.hiss(c, 0, .05, 1, { f: 1500, q: .8, a: .001 }); S.tone(c, 210, 0, .20, 1, { to: 120, type: 'square', lp: 900 }); S.tone(c, 640, .01, .26, .4, { to: 610, type: 'triangle' }); S.hiss(c, .15, .06, .8, { f: 900, q: .9, a: .001 }); S.tone(c, 150, .15, .24, .9, { to: 70, type: 'square', lp: 600 }); },
  pat: (S, C) => { const c = C(.3, 4); for (const t of [0, .16, .30]) { S.hiss(c, t, .07, .8, { f: 520, q: .7, a: .004, src: 'pink' }); S.tone(c, 170, t, .06, .5, { to: 100, type: 'sine' }); } },
  // a light is given: three glass notes and a shimmer
  spark: (S, C) => { const c = C(.22); [0, 4, 7, 11, 14].forEach((n, i) => { const f = 587 * 2 ** (n / 12); S.tone(c, f, i * .085, 1.1 - i * .1, .8 - i * .1, { type: 'sine', a: .004 }); S.tone(c, f * 2.76, i * .085, .35, .16, { type: 'sine', a: .002 }); }); S.hiss(c, .05, .8, .10, { f: 6200, q: 1.4, a: .2 }); },
  creak: (S, C) => { const c = C(.26, 6); for (let i = 0; i < 9; i++) S.tone(c, 210 + i * 13 + rnd(-8, 8), i * .055, .05, rnd(.5, 1), { to: 250 + i * 15, type: 'sawtooth', lp: 1300 }); S.hiss(c, 0, .5, .14, { f: 1500, q: 2, a: .1 }); },
  whale: (S, C) => { const c = C(.24, 8); S.tone(c, 240, 0, 1.1, 1, { to: 400, type: 'triangle', slide: 1.0, hold: 1, a: .2, r: .3, vib: [4, .02], lp: 1400 }); S.tone(c, 390, 1.0, 1.5, .8, { to: 180, type: 'triangle', slide: 1.4, hold: 1, a: .12, r: .6, vib: [5, .025], lp: 1100 }); S.tone(c, 480, 0.05, 1.0, .2, { to: 800, type: 'sine', slide: 1, a: .2 }); S.hiss(c, .1, .7, .3, { f: 900, to: 2600, q: .6, a: .15 }); },
  swell: (S, C) => { const c = C(.26); S.tone(c, 110, 0, 1.4, 1, { to: 165, type: 'triangle', slide: 1.2, hold: 1, a: .3, r: .4, lp: 900 }); S.hiss(c, 0, 1.2, .3, { f: 500, to: 1500, q: .7, a: .4, src: 'pink' }); [330, 415, 494].forEach((f, i) => S.tone(c, f, .9 + i * .1, .7, .4, { type: 'sine', a: .02 })); },
  rap: (S, C) => { const c = C(.36, 5); for (const t of [0, .19, .38]) { S.tone(c, 260, t, .07, 1, { to: 130, type: 'triangle' }); S.hiss(c, t, .03, .6, { f: 1200, q: .9, a: .001 }); } },
  // the great lamp: a match, a deep breath, and warm light in the shape of a chord
  lamp: (S, C) => { const c = C(.3); S.hiss(c, 0, .5, .8, { f: 1600, to: 5200, q: .6, a: .05 }); S.tone(c, 98, .3, 3.4, .9, { to: 98, type: 'triangle', a: .7, hold: 1, r: 1.2 }); [196, 247, 294, 392, 494, 587, 784].forEach((f, i) => { S.tone(c, f, .45 + i * .14, 3.0, .5 - i * .035, { type: i < 3 ? 'triangle' : 'sine', a: .12, vib: [4.5, .003] }); S.tone(c, f * 2.001, .5 + i * .14, 1.4, .1, { type: 'sine', a: .05 }); }); S.hiss(c, .5, 2.2, .12, { f: 5200, q: 1, a: .8 }); },
  shutters: (S, C) => { const c = C(.32, 6); for (let i = 0; i < 6; i++) { const t = i * .21 + rnd(0, .06); S.hiss(c, t, .05, rnd(.6, 1), { f: rnd(800, 1300), q: .8, a: .001 }); S.tone(c, rnd(170, 230), t, .10, .9, { to: 90, type: 'square', lp: 900 }); S.tone(c, rnd(500, 640), t - .0 + .08, .10, .25, { to: 760, type: 'sawtooth', lp: 1500 }); } },
  climb: (S, C) => { const c = C(.26, 4); for (let i = 0; i < 4; i++) { S.hiss(c, i * .13, .08, .7, { f: 1100 + i * 160, q: .9, a: .015 }); S.tone(c, 294 * 2 ** (i * 2 / 12), i * .13, .14, .5, { type: 'triangle', a: .008 }); } },
  sit: (S, C) => { const c = C(.26, 4); S.hiss(c, 0, .16, .8, { f: 700, to: 350, q: .7, a: .04, src: 'pink' }); S.tone(c, 190, .12, .12, .5, { to: 150, type: 'triangle' }); },
  throw: (S, C) => { const c = C(.26, 4); S.hiss(c, 0, .22, 1, { f: 700, to: 2200, q: 1, a: .08 }); }, catch: (S, C) => { const c = C(.32, 4); S.hiss(c, 0, .05, 1, { f: 1300, q: .8, a: .001 }); S.tone(c, 240, 0, .10, .9, { to: 130, type: 'triangle' }); [659, 880].forEach((f, i) => S.tone(c, f, .07 + i * .08, .25, .35, { type: 'sine', a: .004 })); },
  bigbell: (S, C) => { const c = C(.3, 14); [[1, 3.8, 1], [2.0, 2.6, .5], [2.4, 2.2, .45], [3.0, 1.6, .3], [4.52, .9, .22], [5.43, .6, .16], [.5, 3.2, .4]].forEach(([k, l, v]) => S.tone(c, 294 * k, 0, l, v, { type: 'sine', a: .002 })); S.hiss(c, 0, .04, .5, { f: 3200, q: .8, a: .001 }); },
  farbell: (S, C, o) => { const c = C(.16), f = o.f || 440; [[1, 2.4, 1], [2.0, 1.4, .4], [2.4, 1.1, .3], [3.0, .7, .15]].forEach(([k, l, v]) => S.tone(c, f * k, 0, l, v, { type: 'sine', a: .012, lp: 2200 })); },
  over: (S, C) => { const c = C(.2); S.hiss(c, 0, .8, .7, { f: 420, to: 1500, q: .8, a: .3, src: 'pink' }); [392, 587].forEach((f, i) => S.tone(c, f, .1 + i * .16, .8, .35, { type: 'sine', a: .1 })); }
});
Object.assign(LOUD, { plant: -24, grow: -22, clunk: -21, pat: -25, spark: -18.5, creak: -24, whale: -25, swell: -22, lamp: -18, shutters: -22, climb: -24, sit: -27, throw: -25, catch: -22, bigbell: -20, farbell: -25 });
