// Sounds of the shore, made in code like all the others: seals, a goat, dolphins, a fishing reel, a line that gives way, a camera under water.
// Importing this file teaches them to sound.js (it looks in PLAYS and LOOPS for names that are not its own).
import { PLAYS, LOOPS } from './motor.js';
const { random } = Math, rnd = (a, b) => a + (b - a) * random();
Object.assign(PLAYS, {
  // a seal: a hoarse bark that falls away
  seal: (S, C) => { const c = C(.30, 9), n = 1 + (random() * 3 | 0), f = rnd(190, 260); for (let i = 0; i < n; i++) { const t = i * rnd(.32, .42), l = rnd(.22, .34); S.tone(c, f * 1.25, t, l, .8, { to: f * .78, type: 'sawtooth', lp: 1250, hold: 1, a: .03, r: .09, vib: [27, .05] }); S.hiss(c, t, l, .22, { f: 900, q: .9, src: 'pink' }); } },
  // a goat, with something to say about it
  bleat: (S, C) => { const c = C(.24, 8), f = rnd(330, 410), l = rnd(.7, 1.0); S.tone(c, f, 0, l, .8, { to: f * .86, type: 'sawtooth', lp: 1900, q: 2, hold: 1, a: .05, r: .16, vib: [13, .045] }); S.tone(c, f * 2.02, 0, l * .9, .22, { type: 'square', lp: 2600, hold: 1, a: .06, r: .16, vib: [13, .05] }); },
  dolphin: (S, C) => { const c = C(.30, 9); let t = 0; for (let i = 0; i < 3; i++) { const f = rnd(3200, 5200); S.tone(c, f, t, .16, .7, { to: f * rnd(1.25, 1.6) }); t += rnd(.12, .2); } for (let i = 0; i < 9; i++) S.hiss(c, t + i * .035, .012, .7, { f: rnd(4200, 6200), q: 4, a: .001 }); },
  // fishing: the rod through the air, the float on the water, a click of the reel, the line giving way, a tug
  cast: (S, C) => { const c = C(.34); S.hiss(c, 0, .24, 1, { f: 700, to: 2900, q: 1.3, a: .09 }); S.hiss(c, .16, .75, .22, { f: 3600, to: 1700, q: 2.2, a: .05 }); }, plop: (S, C) => { const c = C(.42, 9); S.tone(c, 240, 0, .11, 1, { to: 640 }); S.hiss(c, .01, .22, .5, { f: 1500, to: 600, q: .7 }); }, dip: (S, C) => S.tone(C(.26, 9), 330, 0, .08, 1, { to: 520 }),
  click3: (S, C, o) => S.hiss(C(.42), 0, .016, 1, { f: o.f || 2900, q: 3, a: .001 }), twig: (S, C) => { const c = C(.34); S.hiss(c, 0, .05, 1, { f: 2400, q: .8, a: .001 }); S.tone(c, 620, 0, .16, .7, { to: 160, type: 'triangle' }); }, tug: (S, C) => { const c = C(.36); S.tone(c, 130, 0, .16, 1, { to: 74, type: 'triangle' }); S.hiss(c, 0, .10, .3, { f: 900, q: 1 }); },
  coins: (S, C) => { const c = C(.16); for (let i = 0; i < 5; i++) { const f = rnd(2600, 4200); S.tone(c, f, i * rnd(.05, .09), .3, .5); S.tone(c, f * 1.52, i * .07, .16, .2); } }, fire: (S, C) => { const c = C(.40, 7); S.hiss(c, 0, 1.4, 1, { f: 300, to: 900, q: .5, a: .3, src: 'pink' }); for (let i = 0; i < 9; i++) S.hiss(c, rnd(.1, 1.3), .02, rnd(.4, 1), { f: rnd(1300, 3200), q: 2, a: .001 }); },
  // a camera in its housing: two soft clicks and a wind of the film; and an old lid that opens
  shutter: (S, C) => { const c = C(.40); S.hiss(c, 0, .022, 1, { f: 2100, q: 1.4, a: .001 }); S.tone(c, 210, 0, .05, .5, { to: 120, type: 'triangle' }); S.hiss(c, .075, .03, .8, { f: 1300, q: 1.6, a: .001 }); for (let i = 0; i < 7; i++) S.hiss(c, .20 + i * .028, .012, .22, { f: 3100 + i * 90, q: 4, a: .001 }); },
  chest: (S, C) => { const c = C(.34, 6); S.tone(c, 92, 0, .9, .8, { to: 150, type: 'sawtooth', lp: 520, hold: 1, a: .2, r: .2, vib: [9, .05] }); S.hiss(c, .1, .7, .3, { f: 420, to: 900, q: 1.6, a: .2, src: 'pink' }); S.tone(c, 74, .85, .22, 1, { to: 46 }); }
});
Object.assign(LOOPS, {
  // line running off a reel. tune: 0..1 how fast
  drag(c, out, nodes, src, osc) { const a = src('white', 3400, 'bandpass', 5, .5, [38, .95]), b = src('pink', 900, 'bandpass', 1.4, .22), o = osc('sawtooth', 96, .05, 1400); nodes.tune = v => { const t = c.currentTime; a.n.playbackRate.setTargetAtTime(.7 + v * .7, t, .06); a.fl.frequency.setTargetAtTime(2500 + v * 1700, t, .06); b.a.gain.setTargetAtTime(.1 + v * .2, t, .08); o.n.frequency.setTargetAtTime(70 + v * 90, t, .05); }; },
  // the inn after dark, heard through its door
  inn(c, out, nodes, src) { src('pink', 480, 'bandpass', .7, .5, [.31, .5]); src('pink', 900, 'bandpass', 1.1, .28, [1.7, .8]); src('brown', 210, 'lowpass', .6, .5, [.13, .4]); }
});
