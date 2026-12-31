// Sounds of animals as big as houses: a foot that comes down softly and is felt more than heard, slow breath, calls that carry over a valley, a small wooden flute that answers them,
// and what a very young one has to say. Importing this file teaches them to sound.js.
import { teach } from './motor.js';
import { LOUD } from './hands.js';
import { chance as random } from './forge.js';
const rnd = (a, b) => a + (b - a) * random();
// a voice from a very large chest: slow to start, a low body with a second voice a fifth over it, and breath
const voice = (S, c, f, t, l, o = {}) => { const b = o.bend ?? 1.06; S.tone(c, f, t, l, .62, { to: f * b, slide: l * .6, type: 'triangle', lp: 900, hold: 1, a: l * .24, r: l * .42, vib: [3.6, .006] }); S.tone(c, f * 2, t + .03, l * .94, .30, { to: f * 2 * b, slide: l * .6, type: 'sine', hold: 1, a: l * .28, r: l * .4, vib: [3.6, .008] }); S.tone(c, f * 1.5, t + .12, l * .7, .16, { type: 'sine', hold: 1, a: l * .3, r: l * .4 }); S.tone(c, f * 3, t + .06, l * .7, .10, { type: 'sine', hold: 1, a: l * .3, r: l * .3 }); S.hiss(c, t, l * .9, .09, { f: f * 4, q: 1.1, src: 'pink', a: l * .3 }); };
teach('herd', {
  // f: the lowest note of it. up: whether it asks or answers
  call: (S, C, o) => { const c = C(.5, 46), f = o.f || 110; voice(S, c, f, 0, 2.5, { bend: 1.12 }); },
  callback: (S, C, o) => { const c = C(.5, 46), f = o.f || 98; voice(S, c, f * 1.12, 0, 1.3, { bend: .92 }); voice(S, c, f, 1.0, 2.0, { bend: .96 }); },
  note: (S, C, o) => { const c = C(.45, 24), f = o.f || 165; voice(S, c, f, 0, .95, { bend: 1.0 }); },
  tread: (S, C) => { const c = C(.55, 14), f = rnd(48, 58); S.tone(c, f * 1.7, 0, .42, .9, { to: f * .8, type: 'sine', a: .012, r: .2 }); S.tone(c, f * 3.1, 0, .16, .32, { to: f * 1.6, type: 'triangle', a: .004 }); S.hiss(c, .0, .34, .42, { f: 340, to: 160, q: .5, a: .02, src: 'brown' }); for (let i = 0; i < 5; i++) S.hiss(c, .06 + i * .05 + rnd(0, .03), .07, .16, { f: rnd(1300, 3000), q: 1.2, src: 'pink' }); },
  splosh: (S, C) => { const c = C(.5, 12); S.hiss(c, 0, .7, 1, { f: 700, to: 1500, q: .5, a: .03, src: 'pink' }); S.tone(c, 130, 0, .3, .5, { to: 62, type: 'sine' }); for (let i = 0; i < 9; i++) S.tone(c, rnd(260, 700), .12 + i * rnd(.05, .08), .07, .22, { to: rnd(500, 1100) }); },
  breath: (S, C) => { const c = C(.4, 9); S.hiss(c, 0, 1.7, 1, { f: 240, to: 480, q: .7, a: .55, src: 'pink' }); S.hiss(c, 1.7, 2.3, .85, { f: 520, to: 190, q: .6, a: .4, src: 'pink' }); S.tone(c, 58, 1.7, 1.8, .24, { to: 46, type: 'triangle', hold: 1, a: .4, r: .8 }); },
  snort: (S, C) => { const c = C(.4, 7); S.hiss(c, 0, .5, 1, { f: 620, to: 240, q: .6, a: .02, src: 'pink' }); for (let i = 0; i < 9; i++) S.hiss(c, .05 + i * .042, .04, .5, { f: 300, q: 1.4, src: 'brown' }); },
  munch: (S, C) => { const c = C(.3, 6); for (let k = 0; k < 3; k++) { const t = k * .36; S.hiss(c, t, .13, .8, { f: rnd(900, 1500), q: .9, src: 'pink', a: .02 }); S.hiss(c, t + .15, .10, .5, { f: rnd(400, 700), q: 1, src: 'pink', a: .02 }); S.tone(c, rnd(90, 120), t, .1, .25, { to: 70 }); } },
  purr: (S, C) => { const c = C(.4, 9); for (let i = 0; i < 26; i++) S.tone(c, 62 + 6 * Math.sin(i * .5), i * .075, .09, .5 * Math.sin(Math.PI * (i + .5) / 26), { to: 50, type: 'triangle' }); S.hiss(c, 0, 1.9, .16, { f: 260, q: .7, src: 'brown', a: .6 }); },
  // the calf: a short horn that breaks upwards
  peep: (S, C) => { const c = C(.35, 12), f = rnd(228, 262); S.tone(c, f, 0, .42, .7, { to: f * 1.5, slide: .3, type: 'triangle', lp: 1700, hold: 1, a: .05, r: .12, vib: [7, .012] }); S.tone(c, f * 2, .02, .36, .22, { to: f * 3, slide: .3, type: 'sine', hold: 1, a: .06, r: .1 }); S.hiss(c, 0, .3, .12, { f: 1500, q: 1.4, src: 'pink', a: .05 }); },
  giggle: (S, C) => { const c = C(.3, 14), f = rnd(280, 320); for (let i = 0; i < 4; i++) S.tone(c, f * (1 + i * .06), i * .13, .11, .6, { to: f * 1.35, type: 'triangle', lp: 1900 }); },
  // a flute cut from elder: breath first, then the note, a little wild at the top
  pipe: (S, C, o) => { const c = C(.3, 9), f = o.f || 523; S.hiss(c, 0, .10, .5, { f: f * 2.4, q: 1.4, src: 'pink', a: .01 }); S.tone(c, f * .985, 0, .72, .75, { to: f, slide: .06, type: 'sine', hold: 1, a: .05, r: .22, vib: [5.2, .010] }); S.tone(c, f * 2, .02, .62, .18, { type: 'sine', hold: 1, a: .07, r: .2 }); S.tone(c, f * 3, .02, .5, .07, { type: 'sine', hold: 1, a: .08, r: .2 }); S.hiss(c, .03, .6, .10, { f: f * 2, q: 2.4, src: 'pink', a: .08 }); },
  scratch: (S, C) => { const c = C(.25, 4); for (let i = 0; i < 5; i++) S.hiss(c, i * .075, .06, .8, { f: rnd(1700, 2600), q: 1.1, src: 'pink', a: .015 }); },
  pop: (S, C) => { const c = C(.4, 5); S.tone(c, 210, 0, .10, .9, { to: 640, type: 'triangle' }); S.hiss(c, .02, .07, .6, { f: 1900, q: 1, a: .002 }); S.tone(c, 880, .07, .3, .2, { a: .004 }); },
  timber: (S, C) => { const c = C(.5, 16); S.tone(c, 78, 0, .9, .6, { to: 112, slide: .7, type: 'sawtooth', lp: 480, hold: 1, a: .2, r: .2, vib: [10, .06] }); for (let i = 0; i < 6; i++) S.hiss(c, .5 + i * .07, .06, .6, { f: rnd(700, 1600), q: 1 }); S.tone(c, 84, .98, .5, 1, { to: 40, type: 'triangle' }); S.hiss(c, .98, .6, .6, { f: 420, to: 180, q: .5, src: 'brown' }); }
});
Object.assign(LOUD, { call: -20, callback: -20, note: -21, tread: -25, splosh: -25, breath: -29, snort: -25, munch: -28, purr: -27, peep: -23, giggle: -25, pipe: -22, scratch: -29, pop: -25, timber: -20 });
