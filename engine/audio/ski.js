// The sounds of skis, made in code: the hiss of a groomed way, the hush of deep snow, the chatter of ice, an edge that bites, a fall into something soft; and an old chairlift with its wheels.
// Importing this file teaches them to sound.js.
import { AIRS } from './airs.js';
import { teach } from './motor.js';
import { bit, chance } from './forge.js';
import { LOUD } from './hands.js';
const rnd = (a, b) => a + (b - a) * chance(), clamp = v => Math.max(0, Math.min(1, v));
Object.assign(AIRS, {
  // groomed snow: a bright dry hiss that opens with speed, fine ribs running under it
  skipiste: { sec: 4.6, db: -25, make: R => { R.bed('white', 2300, 'band', .5, .30, [2.3, .3], [.7, .3]).bed('pink', 760, 'band', .6, .42, [1.7, .25]).bed('white', 5200, 'band', .6, .06, [3.1, .4]); R.drops(260, () => bit(R.r, t => t.hiss(0, rnd(.003, .008), rnd(.2, .6), { f: rnd(1800, 5200), q: 1.4, a: .001 }))); }, speed: v => .62 + .62 * clamp(v), live: { kind: 'lowpass', f: v => 900 + 7600 * clamp(v) } },
  // deep snow: hardly more than breath, with a soft weight in it
  skipow: { sec: 5.4, db: -27, make: R => { R.bed('pink', 420, 'low', .6, .8, [.9, .4], [.35, .3]).bed('pink', 980, 'band', .5, .22, [1.3, .45]).bed('white', 3200, 'band', .5, .03, [2.1, .4]); for (let i = 0; i < 9; i++) R.put(i * R.sec / 9 + rnd(-.1, .1) + .1, bit(R.r, t => t.hiss(0, .34, rnd(.3, .7), { src: 'pink', f: 520, to: 330, q: .7, a: .10 }))); }, speed: v => .7 + .45 * clamp(v), live: { kind: 'lowpass', f: v => 500 + 3000 * clamp(v) } },
  // ice: a hard rattle, and a note in the steel
  skiice: { sec: 3.2, db: -25, make: R => { R.bed('white', 3000, 'band', 1.4, .36, [7.2, .4]).bed('pink', 1250, 'band', 1.1, .5, [9.1, .4]).hum(612, .025, n => [0, 1, .4, .3][n] || 0, [5.3, .5]); for (let i = 0; i < 44; i++) R.put((i + rnd(-.2, .2)) * R.sec / 44 + .02, bit(R.r, t => t.hiss(0, .014, rnd(.4, 1), { f: rnd(1500, 3300), q: 1.2, a: .001 }).tone(rnd(420, 560), 0, .02, .25, { to: 300, a: .001 }))); }, speed: v => .7 + .55 * clamp(v), live: { kind: 'lowpass', f: v => 1200 + 6200 * clamp(v) } },
  // the lift: a slow motor somewhere below, rope and wheels
  liftrun: { sec: 6.4, db: -27, make: R => { R.bed('brown', 170, 'low', .7, .8, [.4, .3]).hum(58, .12, n => 1 / n ** 1.2, [.3, .2]).bed('pink', 640, 'band', 1.4, .12, [1.9, .4]); for (let i = 0; i < 8; i++) R.put(i * R.sec / 8 + .05, bit(R.r, t => t.tone(196, 0, .05, .35, { to: 150, a: .002 }).hiss(0, .03, .2, { f: 1100, q: 1.2, a: .002 }))); }, speed: v => .5 + .5 * clamp(v), live: { kind: 'lowpass', f: v => 400 + 1500 * clamp(v) } }
});
teach('snow', {
  // an edge goes in: a quick rising tear with crumbs behind it
  edge: (S, C) => { const c = C(.24, 3); S.hiss(c, 0, .30, .9, { f: 1300, to: 2600, q: .8, a: .05 }); S.hiss(c, .04, .34, .5, { f: 620, to: 460, q: .7, a: .06, src: 'pink' }); for (let i = 0; i < 12; i++) S.hiss(c, .08 + i * .026, .010, rnd(.2, .6), { f: rnd(1700, 3900), q: 1.6, a: .001 }); },
  skihop: (S, C) => { const c = C(.2, 2); S.hiss(c, 0, .14, .8, { f: 900, to: 1700, q: .8, a: .02 }); S.tone(c, 150, 0, .07, .6, { to: 92, a: .002 }); S.tone(c, 720, .03, .05, .16, { to: 560, a: .001 }); },
  // home again: soft and wide in new snow, short and flat on the packed
  skiland: (S, C) => { const c = C(.3, 3); S.tone(c, 118, 0, .15, 1, { to: 58, a: .003 }); S.hiss(c, 0, .24, .9, { f: 900, to: 480, q: .6, a: .006, src: 'pink' }); S.hiss(c, .02, .20, .4, { f: 2400, to: 1500, q: .7, a: .012 }); S.tone(c, 640, .012, .035, .22, { to: 420, a: .001 }); },
  // into the snow, all of you
  flump: (S, C) => { const c = C(.32, 4); S.tone(c, 96, 0, .24, 1, { to: 46, a: .006 }); S.hiss(c, 0, .55, .9, { f: 620, to: 260, q: .6, a: .012, src: 'pink' }); for (let i = 0; i < 18; i++) S.hiss(c, .10 + i * .035, .014, rnd(.15, .5) * (1 - i / 22), { f: rnd(1300, 3200), q: 1.5, a: .001 }); S.tone(c, 300, .16, .06, .3, { to: 190, a: .002 }); },
  // a bough lets go of its snow
  bough: (S, C) => { const c = C(.24, 5); S.hiss(c, 0, .5, .8, { f: 1500, to: 520, q: .6, a: .03 }); S.hiss(c, .18, .36, .9, { f: 420, to: 260, q: .6, a: .03, src: 'pink' }); S.tone(c, 110, .30, .10, .6, { to: 62, a: .006 }); },
  poletap: (S, C) => { const c = C(.14, 2); S.tone(c, 980, 0, .03, .5, { to: 700, a: .001 }); S.hiss(c, 0, .05, .8, { f: 1500, q: .9, a: .002 }); S.hiss(c, .02, .07, .4, { f: 700, q: .8, a: .004, src: 'pink' }); },
  // the chair takes you behind the knees; a post goes by; the big wheel wakes up
  chairup: (S, C) => { const c = C(.26, 3); S.tone(c, 210, 0, .10, 1, { to: 120, a: .003 }); S.hiss(c, 0, .07, .5, { f: 900, q: .8, a: .003 }); S.tone(c, 520, .07, .25, .22, { to: 470, type: 'triangle', a: .02, vib: [9, .02] }); S.tone(c, 1240, .10, .3, .10, { to: 1180, a: .03 }); },
  postclack: (S, C) => { const c = C(.2, 6); for (let i = 0; i < 4; i++) { S.tone(c, 236, i * .085, .05, .9 - i * .12, { to: 150, a: .002 }); S.hiss(c, i * .085, .025, .6, { f: 1300, q: 1.1, a: .001 }); } S.tone(c, 940, .02, .35, .10, { to: 915, a: .004 }); },
  wheelwake: (S, C) => { const c = C(.3, 6); S.tone(c, 74, 0, 1.1, .9, { to: 118, type: 'triangle', a: .2 }); S.tone(c, 300, .1, .8, .25, { to: 420, type: 'sawtooth', lp: 900, a: .15, vib: [6, .05] }); for (let i = 0; i < 6; i++) S.tone(c, 210, .2 + i * (.17 - i * .012), .06, .7, { to: 130, a: .002 }); S.hiss(c, 0, 1.1, .3, { f: 520, q: .8, a: .3, src: 'pink' }); },
  shovel: (S, C) => { const c = C(.24, 2); S.hiss(c, 0, .16, .9, { f: 760, to: 1500, q: .8, a: .02 }); S.tone(c, 1180, .02, .09, .16, { to: 1090, a: .001 }); S.hiss(c, .24, .22, .8, { f: 600, to: 340, q: .7, a: .02, src: 'pink' }); },
  // small feet in a great hurry; and somebody large and golden, a long way up
  hop: (S, C) => { const c = C(.16, 5); for (let i = 0; i < 6; i++) { S.hiss(c, i * .19, .07, .8 - i * .09, { f: 820, to: 540, q: .8, a: .01, src: 'pink' }); S.tone(c, 130, i * .19, .04, .4, { to: 84, a: .003 }); } },
  eagle: (S, C) => { const c = C(.16, 12); for (const [t, k] of [[0, 1], [.42, .8], [.80, .6]]) { S.tone(c, 1880, t, .30, .8 * k, { to: 1180, type: 'triangle', a: .02, vib: [22, .02] }); S.hiss(c, t, .26, .16 * k, { f: 2600, to: 1800, q: 2, a: .02 }); } }
});
Object.assign(LOUD, { edge: -29, skihop: -26, skiland: -23, flump: -21, bough: -25, poletap: -30, chairup: -24, postclack: -30, wheelwake: -21, shovel: -24, hop: -30, eagle: -26 });
