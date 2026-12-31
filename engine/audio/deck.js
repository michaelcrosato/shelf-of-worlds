// The sounds of a skateboard, made in code: small hard wheels on tile, wood, stone and tar, each its own; trucks along steel and along the stone rim of a pool; the clack of the tail,
// feet coming home on the deck, a shoe that brakes, a board that gets away from you. Importing this file teaches them to sound.js.
import { AIRS } from './airs.js';
import { teach } from './motor.js';
import { bit, chance } from './forge.js';
import { LOUD } from './hands.js';
const rnd = (a, b) => a + (b - a) * chance(), clamp = v => Math.max(0, Math.min(1, v));
// two axles over a joint, close together, n joints to a ring
const joints = (R, n, hit, gap = .034) => { for (let i = 0; i < n; i++) { const t = (i + rnd(-.04, .04)) * R.sec / n, k = rnd(.7, 1); R.put(((t % R.sec) + R.sec) % R.sec, hit(k), k); R.put((t + gap + R.sec) % R.sec, hit(k), k * .8); } };
Object.assign(AIRS, {
  // tile: a quick bright patter over the joints, and a round hum under it
  wheeltile: { sec: 3.2, db: -24, make: R => { R.bed('pink', 820, 'band', .8, .34, [2.1, .3]).bed('brown', 210, 'low', .6, .55, [1.3, .25]).bed('white', 3600, 'band', .7, .035); joints(R, 30, () => bit(R.r, t => t.hiss(0, .016, .55, { f: rnd(1900, 2700), q: 1.3, a: .001 }).tone(rnd(300, 380), 0, .028, .34, { to: 210, a: .001 }))); }, speed: v => .55 + .85 * clamp(v), live: { kind: 'lowpass', f: v => 900 + 6000 * clamp(v) } },
  // wood: hollow, with a drum under it
  wheelwood: { sec: 3.4, db: -24, make: R => { R.bed('brown', 260, 'low', .7, .8, [1.9, .3]).bed('pink', 460, 'band', 1.1, .4, [2.6, .3]).hum(96, .10, n => 1 / n ** 1.4, [1.1, .4]); joints(R, 5, () => bit(R.r, t => t.tone(150, 0, .10, .9, { to: 92, a: .002 }).hiss(0, .03, .35, { f: 900, q: .8, a: .001 })), .05); R.drops(24, () => bit(R.r, t => t.tone(rnd(190, 330), 0, .03, .3, { to: 140, a: .001 }))); }, speed: v => .55 + .75 * clamp(v), live: { kind: 'lowpass', f: v => 500 + 2600 * clamp(v) } },
  // smooth stone and old concrete: a dry whisper with grit in it
  wheelstone: { sec: 3.8, db: -26, make: R => { R.bed('pink', 1300, 'band', .7, .5, [1.4, .3]).bed('brown', 260, 'low', .6, .4).bed('white', 4200, 'band', .6, .05, [2.7, .4]); R.drops(70, () => bit(R.r, t => t.hiss(0, .008, rnd(.2, .8), { f: rnd(1800, 4200), q: 1.5, a: .001 }))); joints(R, 3, () => bit(R.r, t => t.tone(210, 0, .04, .7, { to: 120, a: .001 }).hiss(0, .02, .5, { f: 1500, q: 1, a: .001 }))); }, speed: v => .6 + .75 * clamp(v), live: { kind: 'lowpass', f: v => 900 + 5200 * clamp(v) } },
  // tar: coarse and loud, a roar when it goes downhill
  wheeltar: { sec: 3.6, db: -24, make: R => { R.bed('pink', 680, 'band', .6, .8, [2.2, .25]).bed('white', 2100, 'band', .6, .14, [3.1, .3]).bed('brown', 160, 'low', .6, .5, [.8, .3]); R.drops(150, () => bit(R.r, t => t.hiss(0, .010, rnd(.2, .7), { f: rnd(700, 2300), q: 1.1, a: .001 }))); }, speed: v => .6 + .85 * clamp(v), live: { kind: 'lowpass', f: v => 700 + 5400 * clamp(v) } },
  // trucks on a steel bar: a singing scrape
  truckbar: { sec: 2.8, db: -24, make: R => { R.bed('white', 2700, 'band', 2.2, .5, [3.7, .35]).bed('pink', 1100, 'band', 1.4, .4, [5.1, .3]).hum(438, .05, n => [0, 1, .3, .5, .1, .25][n] || 0, [2.3, .4]).hum(1190, .02, n => n === 1 ? 1 : n === 2 ? .4 : 0, [3.1, .5]); R.drops(26, () => bit(R.r, t => t.hiss(0, .012, .6, { f: rnd(2600, 4800), q: 2, a: .001 }))); }, speed: v => .7 + .5 * clamp(v) },
  // trucks on stone: a deep growl, clicking from one block to the next
  truckrim: { sec: 3.0, db: -23, make: R => { R.bed('brown', 420, 'band', .8, .9, [6.1, .4]).bed('pink', 1500, 'band', 1.1, .34, [7.7, .4]).bed('white', 3200, 'band', .8, .05); joints(R, 9, () => bit(R.r, t => t.tone(320, 0, .03, .9, { to: 170, a: .001 }).hiss(0, .018, .8, { f: 2100, q: 1.2, a: .001 })), .045); }, speed: v => .6 + .7 * clamp(v) }
});
teach('deck', {
  // the tail hits, and the board is up: a crack with a knock of maple in it
  tailpop: (S, C) => { const c = C(.3, 3); S.hiss(c, 0, .022, 1, { f: 2300, q: .7, a: .0008 }); S.tone(c, 640, 0, .045, .9, { to: 330, a: .001 }); S.tone(c, 1180, .002, .03, .45, { to: 820, a: .001 }); S.tone(c, 190, 0, .07, .7, { to: 110, a: .001 }); S.hiss(c, .02, .06, .14, { f: 1200, q: .8, a: .004, src: 'pink' }); },
  // feet catch it in the air
  feetcatch: (S, C) => { const c = C(.2, 2); S.tone(c, 250, 0, .05, .9, { to: 150, a: .001 }); S.hiss(c, 0, .03, .7, { f: 1300, q: .9, a: .001 }); S.tone(c, 290, .032, .04, .6, { to: 180, a: .001 }); },
  // four wheels come home: on tile and stone, and on wood
  landhard: (S, C) => { const c = C(.32, 3); for (const [t, k] of [[0, 1], [.026, .8]]) { S.hiss(c, t, .035, .9 * k, { f: 1500, q: .7, a: .001 }); S.tone(c, 210, t, .08, k, { to: 95, a: .001 }); S.tone(c, 760, t, .03, .35 * k, { to: 420, a: .001 }); } S.hiss(c, .05, .10, .16, { f: 900, q: .7, a: .004, src: 'pink' }); },
  landwood: (S, C) => { const c = C(.34, 3); for (const [t, k] of [[0, 1], [.03, .75]]) { S.tone(c, 128, t, .19, k, { to: 64, a: .002 }); S.tone(c, 260, t, .09, .6 * k, { to: 150, a: .001 }); S.hiss(c, t, .04, .6 * k, { f: 800, q: .7, a: .001 }); } },
  // over the rim: one truck, then the other
  clack: (S, C) => { const c = C(.26, 2); for (const [t, k, f] of [[0, 1, 420], [.055, .85, 380]]) { S.tone(c, f, t, .04, k, { to: f * .6, a: .001 }); S.hiss(c, t, .02, .8 * k, { f: 2400, q: 1, a: .001 }); S.tone(c, 1650, t, .05, .18 * k, { to: 1500, a: .001 }); } },
  catchbar: (S, C) => { const c = C(.28, 3); for (const [t, k] of [[0, 1], [.03, .7]]) { S.tone(c, 1320, t, .30, .5 * k, { to: 1296, a: .001 }); S.tone(c, 2210, t, .18, .25 * k, { a: .001 }); S.tone(c, 300, t, .05, .9 * k, { to: 160, a: .001 }); S.hiss(c, t, .03, .8 * k, { f: 3000, q: .9, a: .001 }); } },
  catchrim: (S, C) => { const c = C(.3, 3); for (const [t, k] of [[0, 1], [.03, .8]]) { S.tone(c, 360, t, .06, .9 * k, { to: 170, a: .001 }); S.hiss(c, t, .05, k, { f: 1700, q: .7, a: .001 }); } S.hiss(c, .05, .16, .5, { f: 900, to: 600, q: .8, a: .01, src: 'pink' }); },
  // one foot pushes: a sole on the ground, and the wheels answer
  shoe: (S, C) => { const c = C(.16, 2); S.hiss(c, 0, .13, .9, { f: 900, to: 1500, q: .7, a: .03, src: 'pink' }); S.tone(c, 120, .01, .06, .4, { to: 80, a: .006 }); },
  screech: (S, C) => { const c = C(.2, 3); S.hiss(c, 0, .30, .8, { f: 1700, to: 1100, q: 1.6, a: .02 }); S.tone(c, 880, .02, .24, .22, { to: 640, type: 'triangle', a: .03, vib: [31, .03] }); S.hiss(c, .02, .24, .4, { f: 600, q: .8, a: .03, src: 'pink' }); },
  // a board that goes on without you
  clatter: (S, C) => { const c = C(.3, 4); let t = 0; for (let i = 0; i < 8; i++) { const k = 1 - i * .11; S.tone(c, rnd(280, 520), t, .05, k, { to: 180, a: .001 }); S.hiss(c, t, .025, .7 * k, { f: rnd(1300, 2600), q: .9, a: .001 }); t += rnd(.05, .13) * (1 + i * .12); } S.tone(c, 90, 0, .16, .8, { to: 55, a: .003 }); },
  // the camera starts to turn, and a board of black and white that claps
  roll1: (S, C) => { const c = C(.2, 3); for (let i = 0; i < 16; i++) S.hiss(c, .02 + i * (.075 - i * .0022), .010, .5 + .03 * i, { f: 2500 + i * 40, q: 2, a: .001 }); S.tone(c, 118, 0, .7, .2, { to: 190, type: 'triangle', a: .2 }); },
  slate: (S, C) => { const c = C(.3, 3); S.tone(c, 900, 0, .03, 1, { to: 560, a: .0008 }); S.hiss(c, 0, .03, 1, { f: 2100, q: .6, a: .0008 }); S.tone(c, 420, .001, .07, .8, { to: 300, a: .001 }); S.hiss(c, .012, .14, .7, { f: 1300, q: .8, a: .003, src: 'pink' }); },
  // a rubber animal that is ridden over, and a long drink through a straw
  duck: (S, C) => { const c = C(.2, 3); S.tone(c, 620, 0, .13, 1, { to: 980, type: 'triangle', a: .012, vib: [38, .03] }); S.tone(c, 940, .15, .16, .8, { to: 520, type: 'triangle', a: .02, vib: [34, .03] }); S.hiss(c, 0, .12, .25, { f: 1800, q: 1.4, a: .01 }); },
  sip: (S, C) => { const c = C(.16, 2); for (let i = 0; i < 12; i++) S.hiss(c, i * .05, .045, rnd(.4, 1), { f: 700 + i * 60, to: 1100 + i * 70, q: 3, a: .01 }); S.tone(c, 240, .66, .09, .8, { to: 480, a: .01 }); },
  handclaps: (S, C) => { const c = C(.24, 7); for (let i = 0; i < 26; i++) S.hiss(c, rnd(0, .10) + i * .045, .022, rnd(.4, 1) * (1 - i / 40), { f: rnd(1000, 1900), q: 1.1, a: .001 }); }
});
// two very short cracks: all peak, so a little lower
Object.assign(LOUD, { tailpop: -25.5, slate: -25.5 });
