// Sounds of a kitchen, a cat and two machines. Importing this adds them to sound.js.
import { LOOPS, PLAYS } from '../../engine/audio/motor.js';
const { random } = Math, rnd = (a, b) => a + (b - a) * random();
Object.assign(PLAYS, {
  mew: (S, C) => { const c = C(.16, 5), f = rnd(520, 640); S.tone(c, f, 0, .42, .8, { to: f * 1.45, slide: .16, type: 'sawtooth', lp: 2100, q: 3, a: .05, vib: [7, .02] }); S.tone(c, f * 1.4, .16, .30, .5, { to: f * .8, type: 'triangle', a: .04 }); },
  plop: (S, C) => { const c = C(.34, 5); S.tone(c, 230, 0, .10, .8, { to: 520, slide: .07 }); S.tone(c, 180, .07, .12, .6, { to: 420, slide: .09 }); S.hiss(c, .02, .28, .4, { f: 1500, to: 700, q: .6 }); },
  ladle: (S, C) => { const c = C(.32, 5); S.hiss(c, 0, .42, .7, { f: 900, to: 1700, q: 1.3, a: .05 }); for (let i = 0; i < 4; i++) { const f = rnd(300, 560); S.tone(c, f, .06 + i * .07, .08, .35, { to: f * 1.7 }); } },
  dab: (S, C, o) => { const c = C(.26, 5), f = o.f || 700; S.tone(c, f, 0, .09, .8, { type: 'triangle', to: f * 1.25 }); S.hiss(c, 0, .03, .5, { f: 2600, q: 1.4, a: .001 }); },
  bowl: (S, C) => { const c = C(.24, 5), f = rnd(1500, 1750); S.tone(c, f, 0, .20, .7, { a: .001 }); S.tone(c, f * 1.52, 0, .10, .3, { a: .001 }); S.tone(c, f * .97, .07, .16, .4, { a: .001 }); S.hiss(c, 0, .015, .4, { f: 5200, q: 1, a: .001 }); },
  order: (S, C, o) => { const c = C(.20, 7), f = o.f || 1320; S.tone(c, f, 0, .9, .8, { a: .002 }); S.tone(c, f * 2.7, 0, .3, .25, { a: .001 }); },
  coins: (S, C, o) => { const c = C(.20, 7), n = o.n || 3; for (let i = 0; i < n; i++) { S.tone(c, 2100 * 1.122 ** i, i * .065, .22, .6, { a: .001 }); S.tone(c, 3300 * 1.122 ** i, i * .065, .10, .25, { a: .001 }); } },
  sour: (S, C) => { const c = C(.20, 7); S.tone(c, 330, 0, .24, .8, { type: 'triangle', to: 300 }); S.tone(c, 247, .22, .46, .8, { type: 'triangle', to: 210 }); },
  nope: (S, C) => { const c = C(.16, 5); S.tone(c, 190, 0, .10, 1, { type: 'square', lp: 900 }); S.tone(c, 160, .11, .12, 1, { type: 'square', lp: 800 }); },
  scorch: (S, C) => { const c = C(.24, 6); S.hiss(c, 0, .9, .8, { f: 4200, to: 1900, q: .6, a: .03 }); S.tone(c, 150, 0, .3, .5, { to: 90, type: 'triangle' }); },
  // the arcade: square waves through a small tired speaker
  chip: (S, C, o) => { const c = C(.10, 4); S.tone(c, o.f || 440, 0, o.len || .09, 1, { type: 'square', lp: 3200, hold: 1, r: .02, to: o.to }); }, chipup: (S, C) => { const c = C(.10, 4); [523, 659, 784, 1047].forEach((f, i) => S.tone(c, f, i * .055, .07, 1, { type: 'square', lp: 3400, hold: 1, r: .02 })); }, chipdown: (S, C) => { const c = C(.11, 4); [392, 330, 262, 196, 147].forEach((f, i) => S.tone(c, f, i * .09, .10, 1, { type: 'square', lp: 2600, hold: 1, r: .02 })); },
  // the fortune machine: a coil of springs, cog teeth, three reed notes and a card dropping into the tray
  cogs: (S, C) => { const c = C(.26, 5); for (let i = 0; i < 14; i++) S.hiss(c, i * .09, .024, .7, { f: 1500 + (i % 3) * 420, q: 4, a: .001 }); [392, 494, 587, 740].forEach((f, i) => S.tone(c, f, .25 + i * .24, .5, .30, { type: 'triangle', vib: [5.5, .012], a: .03 })); }, card: (S, C) => { const c = C(.30, 4); S.hiss(c, 0, .16, .5, { f: 2600, to: 4200, q: 1.1, a: .02 }); S.hiss(c, .17, .03, .8, { f: 1300, q: 1.2, a: .001 }); S.tone(c, 988, .22, .9, .5); S.tone(c, 1480, .30, .8, .3); }
});
Object.assign(LOOPS, {
  // pots on a rolling boil, close to
  boil(c, out, nodes, src) { src('pink', 520, 'bandpass', 1.2, .42, [6.7, .6]); src('white', 1700, 'bandpass', 2.4, .06, [9.3, 1]); src('brown', 160, 'lowpass', .6, .5, [3.1, .4]); },
  // slow water against stone, and a pipe that never quite stops
  canal(c, out, nodes, src) { src('pink', 620, 'bandpass', .8, .26, [.37, .7]); src('white', 2300, 'bandpass', 3.2, .035, [5.3, 1]); src('brown', 240, 'lowpass', .4, .4, [.21, .6]); }
});
