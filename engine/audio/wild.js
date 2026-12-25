// Sounds of the jungle and of an old stone temple, made in code: leaves that rustle in the hand, a creaking vine, monkeys, parrots, frogs, songbirds,
// stone that grinds, bronze that turns, light that wakes something. Importing this file teaches them to sound.js.
import { PLAYS, LOOPS } from './motor.js';
const { random } = Math, rnd = (a, b) => a + (b - a) * random();
Object.assign(PLAYS, {
  // hands and feet
  rustle: (S, C) => { const c = C(.34); S.hiss(c, 0, .13, 1, { f: rnd(2100, 3000), q: .7, a: .015 }); S.hiss(c, .05, .12, .5, { f: 5200, q: .6, a: .02 }); S.tone(c, rnd(130, 180), 0, .07, .35, { to: 80 }); },
  creak: (S, C) => { const c = C(.20), f = rnd(150, 210); S.tone(c, f, 0, .5, .7, { to: f * 1.5, type: 'sawtooth', lp: 700, q: 3, a: .08, vib: [31, .10] }); S.hiss(c, 0, .22, .8, { f: 2400, q: .7, a: .02 }); },
  heave: (S, C) => { const c = C(.26); S.hiss(c, 0, .20, .8, { f: 800, to: 1700, q: .8, a: .05 }); S.tone(c, 110, .10, .13, .9, { to: 60 }); S.hiss(c, .12, .10, .5, { f: 1500, q: .7 }); },
  rush: (S, C) => S.hiss(C(.26), 0, .75, 1, { f: 320, to: 1300, q: .7, a: .28, src: 'pink' }),
  // the old stones
  grind: (S, C) => { const c = C(.42, 9); S.hiss(c, 0, 1.2, 1, { f: 160, to: 240, q: .7, a: .12, src: 'brown' }); S.hiss(c, .05, 1.0, .35, { f: 900, to: 620, q: 1.2, a: .1, src: 'pink' }); S.tone(c, 48, 0, 1.1, .5, { to: 40, a: .1 }); },
  thud: (S, C) => { const c = C(.55, 12); S.tone(c, 82, 0, .5, 1, { to: 33 }); S.hiss(c, 0, .20, .5, { f: 380, q: .6, src: 'pink' }); S.hiss(c, .06, .5, .14, { f: 1400, q: .6 }); },
  tick2: (S, C) => { const c = C(.24, 5); S.tone(c, 760, 0, .05, .6, { to: 520, type: 'triangle' }); S.hiss(c, 0, .018, .7, { f: 2100, q: 2, a: .001 }); },
  // light finds a place: a bronze bowl, with others joining it
  aim: (S, C, o) => { const c = C(.22, 9), f = o.f || 392; S.tone(c, f, 0, 1.6, .7, { a: .02 }); S.tone(c, f * 2.76, 0, .7, .14); S.tone(c, f * 1.5, .06, 1.2, .25, { a: .05 }); },
  wake: (S, C) => { const c = C(.26, 30); [147, 220, 294, 440, 587, 880].forEach((f, i) => { S.tone(c, f, i * .16, 3.6 - i * .3, .55 - i * .05, { a: .05 }); S.tone(c, f * 2.76, i * .16, 1.4, .07); }); S.hiss(c, 0, 2.6, .20, { f: 500, to: 3400, q: .6, a: 1.2 }); },
  rumble: (S, C) => { const c = C(.60, 60); S.hiss(c, 0, 5.5, 1, { f: 70, to: 110, q: .5, a: 1.0, src: 'brown' }); S.hiss(c, .4, 5.0, .35, { f: 320, to: 200, q: .7, a: .8, src: 'brown' }); S.tone(c, 36, 0, 5.2, .5, { a: .8, vib: [3.1, .05] }); },
  flower: (S, C, o) => { const c = C(.15, 6), f = o.f || 587; S.tone(c, f, 0, .9, .7, { a: .01 }); S.tone(c, f * 2, .07, .7, .25, { a: .02 }); S.hiss(c, 0, .35, .18, { f: 3400, q: .7, a: .08 }); },
  // animals
  monkey: (S, C) => { const c = C(.26, 9), n = 2 + (random() * 4 | 0), f = rnd(520, 760); for (let i = 0; i < n; i++) S.tone(c, f * (1 + i * .06), i * .13, .11, .8, { to: f * 1.6, type: 'triangle', lp: 2600, a: .02 }); },
  chatter: (S, C) => { const c = C(.24, 10); for (let i = 0; i < 9; i++) S.tone(c, rnd(700, 1150), i * .07 + rnd(0, .02), .06, .8, { to: rnd(1000, 1700), type: 'sawtooth', lp: 2800, a: .008 }); },
  squawk: (S, C) => { const c = C(.16, 14), n = 1 + (random() * 2.4 | 0); for (let i = 0; i < n; i++) { const f = rnd(620, 820); S.tone(c, f, i * .30, .24, .8, { to: f * .62, type: 'sawtooth', lp: 3200, q: 2.4, a: .02, vib: [44, .11] }); S.hiss(c, i * .30, .2, .3, { f: 2900, q: 1.1, a: .02 }); } },
  frog: (S, C) => { const c = C(.20, 7), f = rnd(260, 380), n = 1 + (random() * 3 | 0); for (let i = 0; i < n; i++) S.tone(c, f, i * .20, .13, .9, { to: f * 1.35, type: 'square', lp: 1100, q: 4, a: .01, vib: [38, .12] }); },
  yawn: (S, C) => { const c = C(.16, 5); S.tone(c, 240, 0, 1.3, .8, { to: 150, type: 'triangle', lp: 700, a: .4, vib: [3.4, .03] }); },
  // one note of a songbird. o.f, o.l, o.how: 0 pure, 1 slurred up, 2 trilled, 3 reedy
  bird: (S, C, o) => { const c = C(.20, 7), f = o.f || 1568, l = o.l || .22, h = o.how || 0; if (h === 2) for (let i = 0; i < Math.max(2, l / .06); i++) S.tone(c, f * (i % 2 ? 1.122 : 1), i * .06, .055, .6, { a: .006 }); else if (h === 3) { S.tone(c, f / 2, 0, l, .5, { type: 'triangle', a: .02, hold: 1, r: .05, vib: [24, .02] }); S.tone(c, f, 0, l, .35, { a: .02, hold: 1, r: .05 }); } else { S.tone(c, h ? f * .80 : f * 1.04, 0, l, .75, { to: f, slide: h ? l * .5 : .04, a: .012, hold: 1, r: .06 }); S.tone(c, f * 2, 0, l * .5, .07, { a: .01 }); } }
});
Object.assign(LOOPS, {
  // night and day insects, near and far; big water; a slope of water under you; a mirror on its bearing
  insects: (c, g, nodes, src) => { src('white', 5400, 'bandpass', 9, .10, [13.3, .9]); src('white', 6800, 'bandpass', 12, .07, [8.1, 1]); src('white', 4100, 'bandpass', 8, .05, [.31, .9]); src('pink', 2600, 'bandpass', .6, .03, [.13, .7]); },
  bigfall: (c, g, nodes, src) => { src('brown', 260, 'lowpass', .3, 1.0, [.21, .15]); src('pink', 900, 'bandpass', .3, .42, [.43, .12]); src('white', 3200, 'bandpass', .3, .10); },
  stream: (c, g, nodes, src) => { src('pink', 760, 'bandpass', .6, .30, [1.7, .35]); src('white', 2600, 'bandpass', .7, .07, [2.9, .5]); },
  drips: (c, g, nodes, src) => { src('brown', 180, 'lowpass', .5, .5, [.09, .4]); src('white', 2200, 'bandpass', 16, .22, [3.7, 1]); },
  bronze: function (c, g, nodes, src, osc) { const a = src('brown', 420, 'bandpass', 1.2, .9), b = osc('triangle', 96, .10, 500); nodes.tune = v => { a.fl.frequency.setTargetAtTime(300 + v * 500, c.currentTime, .1); b.n.frequency.setTargetAtTime(84 + v * 40, c.currentTime, .1); }; },
  spray: (c, g, nodes, src) => { const a = src('white', 1700, 'bandpass', .5, .40), b = src('pink', 520, 'bandpass', .5, .5); nodes.tune = v => { a.fl.frequency.setTargetAtTime(1100 + v * 2400, c.currentTime, .1); void b; }; }
});
