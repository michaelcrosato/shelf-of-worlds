// The sounds of a night on the rails, made in code: wheels over the joints as you hear them through a carpet and as you hear them out in the cold, a tunnel, a steam engine that labours,
// a whistle in the hills, sliding doors, tea in cups, a shovel in coal. Importing this file teaches them to sound.js.
import { AIRS } from './airs.js';
import { teach } from './motor.js';
import { bit, chance } from './forge.js';
const rnd = (a, b) => a + (b - a) * chance(), clamp = v => Math.max(0, Math.min(1, v));
// two axles over a joint, then the next two: da-dum, da-dum
const beat = (R, n, hit, a = .115, b = .46) => { for (let i = 0; i < n; i++) { const t = i * R.sec / n; for (const [o, k] of [[0, 1], [a, .82], [b, .7], [b + a, .6]]) R.put((t + o * R.sec / n) % R.sec, hit(), k * rnd(.88, 1)); } };
Object.assign(AIRS, {
  // inside: soft thuds from under the floor, wood that ticks, a low hum
  wheels: { sec: 6.4, db: -27, make: R => { R.bed('brown', 150, 'low', .6, .75, [.47, .2]).bed('pink', 420, 'band', .7, .10, [.31, .4]).hum(41, .10, n => 1 / n ** .9, [.9, .2]); beat(R, 8, () => bit(R.r, t => t.tone(92, 0, .13, .75, { to: 54, a: .004 }).tone(176, 0, .06, .30, { to: 110, a: .003 }).hiss(0, .05, .20, { f: 520, q: .9, a: .003 }))); R.drops(14, () => bit(R.r, t => t.hiss(0, .012, .35, { f: rnd(1300, 2400), q: 3, a: .001 })), [.1, .4]); }, speed: v => .42 + .62 * clamp(v), live: { kind: 'lowpass', f: v => 500 + 2300 * clamp(v) } },
  // outside: steel on steel, wind, the whole weight of it
  wheelsout: { sec: 5.2, db: -21, make: R => { R.bed('brown', 260, 'low', .6, .7, [.6, .25]).bed('pink', 1100, 'band', .8, .20, [.4, .4]).bed('white', 3400, 'band', .6, .03, [.7, .5]); beat(R, 8, () => bit(R.r, t => t.hiss(0, .06, .8, { f: 1000, q: .9, a: .002 }).tone(118, 0, .10, .9, { to: 60, a: .002 }).ring(0, [[1290, .12, .10], [2210, .07, .08], [610, .12, .12]]))); }, speed: v => .42 + .62 * clamp(v), live: { kind: 'lowpass', f: v => 900 + 5200 * clamp(v) } },
  // in a tunnel all of it comes back off the walls
  tunnel: { sec: 5.6, db: -22, make: R => { R.bed('brown', 240, 'band', .5, .9, [.8, .3]).bed('pink', 640, 'band', .8, .34, [1.1, .4]).hum(58, .09, n => 1 / n ** .8, [1.4, .3]); beat(R, 7, () => bit(R.r, t => t.tone(130, 0, .22, .6, { to: 66, a: .006 }).hiss(0, .2, .35, { f: 700, q: .7, a: .01 }))); }, speed: v => .5 + .5 * clamp(v) },
  // the engine: four puffs to a turn of the wheels, hoarse when she works
  steam: { sec: 3.2, db: -22, make: R => { for (let i = 0; i < 16; i++) { const k = [1, .74, .86, .70][i % 4] * rnd(.9, 1.05); R.put(i * R.sec / 16, bit(R.r, t => t.hiss(0, .13, 1, { f: 620, to: 380, q: .7, a: .012, src: 'pink' }).hiss(.01, .09, .35, { f: 1900, to: 1200, q: .8, a: .012 }).tone(84, 0, .12, .7, { to: 58, a: .01 })), k); } R.bed('pink', 900, 'band', .8, .10, [1.2, .4]); }, speed: v => .10 + 1.15 * clamp(v), live: { kind: 'lowpass', f: v => 900 + 3600 * clamp(v) } },
  // a small steel fork that has not stopped
  forkhum: { sec: 4, db: -35, make: R => { R.hum(440, .22, n => [0, 1, .06, .02][n] || 0, [.5, .35]).hum(2752, .012, n => n === 1 ? 1 : 0, [.75, .5]); } },
  snore: { sec: 7.2, db: -31, make: R => { for (const t0 of [.1, 3.7]) { R.put(t0, bit(R.r, t => { t.hiss(0, 1.35, .7, { f: 210, to: 330, q: 1.6, a: .5, src: 'pink' }); t.tone(62, .05, 1.25, .5, { type: 'sawtooth', lp: 420, vib: [23, .10], a: .45, hold: 1, r: .3 }); }), 1); R.put(t0 + 1.8, bit(R.r, t => t.hiss(0, 1.2, .30, { f: 620, to: 380, q: 1.0, a: .25, src: 'pink' })), 1); } } },
  // snow thrown aside by the plough
  ploughing: { sec: 4.4, db: -23, make: R => { R.bed('pink', 700, 'band', .5, .7, [1.7, .4]).bed('white', 2600, 'band', .5, .16, [2.3, .5]).bed('brown', 170, 'low', .6, .5); R.drops(60, () => bit(R.r, t => t.hiss(0, rnd(.02, .06), .7, { f: rnd(500, 1500), q: .8, a: .004 })), [.1, .6]); }, speed: v => .6 + .6 * clamp(v), live: { kind: 'lowpass', f: v => 700 + 4300 * clamp(v) } }
});
teach('rails', {
  doorslide: (S, C) => { const c = C(.2, 3); S.hiss(c, 0, .30, .6, { f: 700, to: 1200, q: .8, a: .05, src: 'pink' }); for (let i = 0; i < 5; i++) S.hiss(c, .04 + i * .05, .012, .35, { f: 1700, q: 2 }); S.tone(c, 130, .29, .07, .7, { to: 80 }); S.hiss(c, .29, .03, .5, { f: 900 }); },
  doorshut: (S, C) => { const c = C(.2, 3); S.hiss(c, 0, .26, .45, { f: 1000, to: 620, q: .8, a: .06, src: 'pink' }); S.tone(c, 118, .26, .10, 1, { to: 66 }); S.hiss(c, .26, .035, .7, { f: 1100 }); S.tone(c, 1500, .28, .05, .12); },
  // three notes at once, the way the big ones are tuned, rising as the steam comes and falling away down the valley
  steamwhistle: (S, C) => { const c = C(.3, 20); for (const [t, l] of [[0, .55], [.75, 1.5]]) { for (const [f, k] of [[311, .8], [370, .7], [466, .6], [622, .22]]) S.tone(c, f * .94, t, l, k, { to: f, slide: .16, type: 'triangle', lp: 2300, hold: 1, a: .06, r: .22, vib: [5.2, .004] }); S.hiss(c, t, l, .30, { f: 1500, q: .6, a: .05 }); } },
  crash: (S, C) => { const c = C(.5, 9); S.tone(c, 90, 0, .5, 1, { to: 38 }); S.hiss(c, 0, .35, .8, { f: 420, to: 180, q: .7, src: 'brown' }); for (let i = 0; i < 15; i++) { const t = .06 + i * .055 + rnd(0, .05), f = rnd(1100, 4200); S.tone(c, f, t, rnd(.05, .4), rnd(.08, .28), { to: f * .97 }); if (i % 3 === 0) { S.tone(c, rnd(120, 260), t, .09, .5, { to: 80 }); S.hiss(c, t, .05, .5, { f: 900 }); } } },
  bubble: (S, C) => { const c = C(.2, 2); for (let i = 0; i < 3; i++) { const f = rnd(260, 480); S.tone(c, f, i * rnd(.07, .13), .07, .7, { to: f * 2.1, a: .006 }); } },
  shovel: (S, C) => { const c = C(.3, 4); S.hiss(c, 0, .16, .8, { f: 1900, to: 900, q: .7, a: .02 }); for (let i = 0; i < 9; i++) S.hiss(c, .02 + i * .018 + rnd(0, .012), .02, rnd(.3, .8), { f: rnd(700, 2300), q: 1.6 }); S.tone(c, 1480, .02, .16, .10); for (let i = 0; i < 8; i++) S.hiss(c, .34 + i * .022 + rnd(0, .02), .03, rnd(.3, .7), { f: rnd(400, 1100), q: 1.2 }); S.tone(c, 104, .36, .14, .7, { to: 62 }); },
  whoof: (S, C) => { const c = C(.3, 4); S.hiss(c, 0, .55, 1, { f: 240, to: 520, q: .6, a: .08, src: 'pink' }); S.hiss(c, .05, .30, .4, { f: 900, q: .7, a: .06 }); S.tone(c, 74, 0, .4, .5, { to: 52, a: .05 }); },
  hissing: (S, C) => { const c = C(.24, 6); S.hiss(c, 0, 1.1, 1, { f: 3300, to: 1700, q: .5, a: .04 }); S.hiss(c, 0, .5, .5, { f: 900, q: .6, a: .02, src: 'pink' }); },
  chink: (S, C) => { const c = C(.2, 2); for (let i = 0; i < 3; i++) { const f = rnd(2300, 3500); S.tone(c, f, i * rnd(.03, .07), .16, .6 - i * .15, { to: f * .995 }); S.tone(c, f * 1.52, i * .05, .08, .2); } },
  slop: (S, C) => { const c = C(.2, 2); S.hiss(c, 0, .10, .8, { f: 1300, to: 700, q: 1, a: .008 }); for (let i = 0; i < 4; i++) { const f = rnd(500, 900); S.tone(c, f, .03 + i * .04, .04, .5, { to: f * 1.7, a: .003 }); } },
  pour: (S, C) => { const c = C(.2, 2); S.hiss(c, 0, .9, .7, { f: 1100, to: 2300, q: 1.3, a: .08 }); for (let i = 0; i < 16; i++) { const f = rnd(500, 800) + i * 34; S.tone(c, f, .06 + i * .05, .04, .35, { to: f * 1.5, a: .003 }); } },
  bagon: (S, C) => { const c = C(.4, 5); S.hiss(c, 0, .16, 1, { f: 480, to: 220, q: .8, a: .004, src: 'pink' }); S.tone(c, 96, 0, .18, .9, { to: 50 }); S.tone(c, 2100, .005, .18, .18); S.tone(c, 1380, .01, .22, .16); },
  swish: (S, C) => { const c = C(.24, 3); S.hiss(c, 0, .22, 1, { f: 900, to: 2600, q: 1.1, a: .06 }); },
  passby: (S, C) => { const c = C(.3, 9); S.hiss(c, 0, .5, 1, { f: 700, to: 260, q: .6, a: .10, src: 'pink' }); S.hiss(c, .04, .26, .4, { f: 2200, to: 800, q: .7, a: .06 }); },
  roomgong: (S, C) => { const c = C(.35, 14); for (const [f, k, l] of [[147, 1, 3.2], [221, .55, 2.4], [296, .45, 2.0], [419, .3, 1.5], [583, .2, 1.1], [871, .10, .7]]) S.tone(c, f, 0, l, k, { a: .012, vib: [2.7, .003] }); S.hiss(c, 0, .08, .3, { f: 700, a: .004 }); },
  // one key of an upright piano. o.f: which
  pianokey: (S, C, o) => { const c = C(.3, 5), f = o.f || 293; for (const [n, k, l] of [[1, 1, 1.9], [2.001, .42, 1.3], [3.004, .20, .9], [4.01, .10, .6], [5.02, .05, .4]]) S.tone(c, f * n, 0, l, k, { a: .003 }); S.tone(c, f * 1.0025, 0, 1.6, .5, { a: .003 }); S.hiss(c, 0, .03, .12, { f: 900, a: .001 }); },
  windowdown: (S, C) => { const c = C(.24, 3); S.hiss(c, 0, .34, .7, { f: 620, to: 420, q: .8, a: .03, src: 'pink' }); S.tone(c, 150, .33, .09, 1, { to: 82 }); S.tone(c, 1900, .33, .06, .14); }
});
