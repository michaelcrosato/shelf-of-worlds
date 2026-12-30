// The sounds of a storm at sea, made in code like all the others: thunder near and far, a sea on stone, a hull coming down, a line that goes tight, a radio with
// more weather in it than words. And three that go on: a gale in the rigging, rain driven flat, and breakers.
import { teach } from './motor.js';
import { AIRS } from './airs.js';
import { LOUD, NEAR } from './hands.js';
import { bit, chance as random } from './forge.js';
const rnd = (a, b) => a + (b - a) * random(), clamp = v => Math.max(0, Math.min(1, v));
teach('gale', {
  // thunder overhead: a tear, a blow, and the hills handing it round; and thunder from the far side of the bay
  bolt: (S, C) => { const c = C(.8, 90); S.hiss(c, 0, .34, .9, { f: 2600, to: 700, q: .35, a: .002 });
    for (let i = 0; i < 7; i++) S.hiss(c, .02 + i * rnd(.03, .06), rnd(.05, .12), rnd(.4, 1), { f: rnd(900, 3200), q: .8, a: .001 }); S.hiss(c, .10, 2.4, 1, { f: 240, to: 70, q: .5, src: 'brown', a: .03 });
    for (let i = 0; i < 6; i++) S.hiss(c, .5 + i * rnd(.35, .55), rnd(.8, 1.5), rnd(.3, .7) * (1 - i * .1), { f: rnd(90, 210), q: .5, src: 'brown', a: .12 }); S.hiss(c, .3, 4.2, .20, { f: 520, to: 180, q: .4, src: 'pink', a: .3 }); },
  peal: (S, C) => { const c = C(.7, 120); S.hiss(c, 0, 5.2, .7, { f: 130, to: 60, q: .4, src: 'brown', a: .9 });
    for (let i = 0; i < 7; i++) S.hiss(c, .2 + i * rnd(.45, .7), rnd(.9, 1.7), rnd(.35, .9) * (1 - i * .09), { f: rnd(80, 190), q: .6, src: 'brown', a: .25 }); S.hiss(c, .4, 4.4, .16, { f: 380, to: 150, q: .5, src: 'pink', a: .8 });
    },
  // a sea against the mole: the blow, the climb, and what falls back
  breaker: (S, C) => { const c = C(.7, 16); S.tone(c, 78, 0, .5, .9, { to: 38 }); S.hiss(c, 0, .5, 1, { f: 340, to: 130, q: .5, src: 'brown', a: .02 }); S.hiss(c, .05, 1.5, .55, { f: 1500, to: 620, q: .4, a: .18, src: 'pink' });
    S.hiss(c, .5, 1.9, .30, { f: 3600, to: 1500, q: .5, a: .4 }); for (let i = 0; i < 10; i++) S.hiss(c, rnd(.8, 2.0), .05, rnd(.05, .2), { f: rnd(900, 2600), q: 1.5, a: .004 }); },
  // the hull comes down flat; and water over the bow, that runs away along the boards
  slam: (S, C) => { const c = C(.6, 9); S.tone(c, 112, 0, .30, 1, { to: 46, type: 'triangle' }); S.tone(c, 212, 0, .10, .35, { to: 96, type: 'triangle' }); S.hiss(c, 0, .16, .7, { f: 700, to: 260, q: .5 }); S.hiss(c, .04, .9, .42, { f: 2100, to: 900, q: .4, a: .05, src: 'pink' }); },
  green: (S, C) => { const c = C(.6, 9); S.tone(c, 90, 0, .34, .7, { to: 44 }); S.hiss(c, 0, .7, 1, { f: 900, to: 420, q: .4, a: .03, src: 'pink' }); S.hiss(c, .15, 1.4, .42, { f: 3000, to: 1300, q: .5, a: .12 });
    for (let i = 0; i < 8; i++) S.tone(c, rnd(300, 700), .4 + i * rnd(.06, .12), .06, rnd(.05, .16), { to: rnd(700, 1200) }); },
  // a wet line that takes the strain
  taut: (S, C) => { const c = C(.4, 7), f = rnd(150, 190); for (let i = 0; i < 9; i++) S.hiss(c, i * rnd(.028, .045), .03, rnd(.4, 1), { f: f * 7 + i * 90, q: 5, a: .002 });
    S.tone(c, f, .02, .42, .7, { to: f * 1.5, type: 'sawtooth', lp: 900, hold: 1, a: .05, r: .16 }); S.tone(c, 74, .10, .22, .7, { to: 52 }); },
  heave: (S, C) => { const c = C(.36, 6); S.hiss(c, 0, .36, 1, { f: 480, to: 1900, q: 1.1, a: .16 }); S.hiss(c, .26, .6, .3, { f: 2400, to: 1200, q: 1.8, a: .04 }); },
  // the set on the office wall: a click, a crackle, and somebody a long way off
  static: (S, C) => { const c = C(.24, 5); S.hiss(c, 0, .03, 1, { f: 1900, q: 1, a: .001 }); S.hiss(c, .03, 1.7, .40, { f: 1700, q: .8, a: .03 });
    for (let i = 0; i < 13; i++) S.hiss(c, rnd(.05, 1.6), .012, rnd(.4, 1), { f: rnd(1500, 3000), q: 2, a: .001 }); let t = .2; for (let i = 0; i < 6; i++) { const f = rnd(150, 230), l = rnd(.09, .20);
    S.tone(c, f, t, l, .5, { to: f * rnd(.85, 1.1), type: 'sawtooth', lp: 1500, q: 2, hold: 1, a: .02, r: .05 }); t += l + rnd(.02, .08); } S.hiss(c, 1.72, .03, .8, { f: 1500, q: 1, a: .001 }); },
  shut: (S, C) => { const c = C(.5, 10); S.tone(c, 190, 0, .10, 1, { to: 82, type: 'triangle' }); S.hiss(c, 0, .06, .9, { f: 1300, q: .6, a: .001 }); S.tone(c, 420, .004, .07, .3, { type: 'square', lp: 1500 });
    S.tone(c, 150, .17, .08, .4, { to: 80, type: 'triangle' }); S.hiss(c, .17, .04, .4, { f: 1000, q: .7, a: .001 }); },
  // a new mantle catches: a match, a soft thump of gas, and the hiss of the light
  mantle: (S, C) => { const c = C(.4, 6); S.hiss(c, 0, .22, .7, { f: 2600, to: 1200, q: .8, a: .01 }); S.tone(c, 130, .30, .30, 1, { to: 62 }); S.hiss(c, .30, .5, .7, { f: 420, to: 1300, q: .5, a: .03, src: 'pink' });
    S.hiss(c, .5, 1.6, .30, { f: 4200, q: .9, a: .4 }); for (const [f, t] of [[392, .8], [587.3, .95], [784, 1.1]]) S.tone(c, f, t, 1.2, .16, { a: .1 }); },
  // the bell on a buoy, rung by the sea and nobody
  knell: (S, C) => { const c = C(.4, 20), f = rnd(228, 236); for (const [t, k] of [[0, 1], [rnd(.5, .8), .55]]) for (const [m, a, l] of [[1, .7, 2.6], [2.02, .45, 1.5], [2.98, .32, 1.1], [4.2, .2, .6]]) S.tone(c, f * m, t, l,
    a * k, { a: .002 }); S.hiss(c, 0, .02, .5, { f: 2600, q: 1, a: .001 }); }
});
Object.assign(LOUD, { bolt: -16, peal: -20, breaker: -20, slam: -20, green: -20, taut: -24, heave: -24, static: -24, shut: -25, mantle: -21, knell: -24 }); Object.assign(NEAR, { bolt: 90, peal: 120, breaker: 16, slam: 9, green: 9, taut: 7, shut: 10, knell: 20 });

Object.assign(AIRS, {
  // the wind in wires and masts: three notes that lean on each other, over a great deal of air
  gale: { sec: 15, db: -25, make: R => { R.bed('brown', 210, 'low', .6, .55, [.13, .45], [.4, .25]).bed('pink', 420, 'band', .7, .62, [.13, .55], [.33, .35]).bed('pink', 980, 'band', 1.0, .26, [.2, .7], [.53, .3]).bed('pink', 615,
    'band', 11, .30, [.13, .9], [.6, .35]).bed('pink', 820, 'band', 13, .20, [.2, .9], [.46, .5]).bed('white', 3300, 'band', .5, .02, [.27, .8]);
    }, live: { kind: 'lowpass', f: v => 700 + 5600 * clamp(v) }, speed: v => .80 + .40 * clamp(v) },
  // rain that comes in sideways, in sheets
  downpour: { sec: 11, db: -24, make: R => { R.bed('white', 2300, 'band', .35, .16, [.18, .4], [.45, .25]).bed('pink', 760, 'band', .4, .20, [.18, .45]).bed('brown', 240, 'low', .6, .12);
    const t = () => bit(R.r, q => q.hiss(0, rnd(.003, .008), 1, { f: rnd(1200, 4600), q: 1.6, a: .0008 })); R.drops(560, t, [.05, .34]); } },
  // big seas, one after another, never quite the same
  breakers: { sec: 19, db: -24, make: R => { const r = R.r; R.bed('brown', 190, 'low', .6, .42, [.16, .5]).bed('pink', 900, 'band', .4, .10, [.11, .6]);
    for (const [at, k] of [[0, 1], [4.1, .6], [8.6, .9], [12.3, .7], [15.6, .5]]) { R.put(at, bit(r, t => t.hiss(0, 2.6, .9, { src: 'brown', f: 180, to: 420, type: 'lowpass', q: .7, a: 1.3 })), k);
    R.put(at + 1.3, bit(r, t => t.hiss(0, 3.6, .7, { src: 'pink', f: 1700, to: 520, q: .4, a: .25 })), k * 1.1); R.put(at + 1.6, bit(r, t => t.hiss(0, 3.0, .3, { f: 3900, to: 1900, q: .5, a: .4 })), k * .4); } } }
});
