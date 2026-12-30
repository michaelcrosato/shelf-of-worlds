// The small sounds of the table: a brass foot on painted wood, wood on wood, a ball round a lip and down into the cup, a tiny crowd. Importing this teaches them to the machine.
import { teach } from '../../engine/audio/motor.js';
import { LOUD } from '../../engine/audio/hands.js';
import { chance as random } from '../../engine/audio/forge.js';
const rnd = (a, b) => a + (b - a) * random();
teach('golf', {
  putt: (S, C) => { const c = C(.5, 5); S.hiss(c, 0, .012, .9, { f: 3600, q: 1.0, a: .0008 }); S.tone(c, 1180, 0, .035, .8, { type: 'triangle', to: 960, a: .0008 }); S.tone(c, 520, .001, .09, .7, { to: 420, a: .001 }); S.tone(c, 2360, 0, .02, .3, { a: .0008 }); },
  tock: (S, C, o) => { const c = C(.45, 5), f = (o.f || 640) * rnd(.95, 1.06); S.tone(c, f, 0, .06, .9, { type: 'triangle', to: f * .84, a: .001 }); S.tone(c, f * 2.42, 0, .028, .3, { a: .001 }); S.hiss(c, 0, .014, .5, { f: f * 3, q: 1.1, a: .001 }); },
  cork: (S, C) => { const c = C(.4, 5); S.tone(c, 300, 0, .09, 1, { to: 520, slide: .05, type: 'triangle', a: .002 }); S.hiss(c, 0, .03, .3, { f: 900, q: .8 }); },
  rattle: (S, C) => { const c = C(.45, 6); let t = 0, g = .085; for (let i = 0; i < 8; i++) { const f = rnd(560, 700); S.tone(c, f, t, .05, .9 - i * .09, { type: 'triangle', to: f * .8, a: .001 }); S.hiss(c, t, .012, .4 - i * .04, { f: 2100, q: 1.2, a: .001 }); t += g; g *= .82; } S.tone(c, 210, .05, .16, .8, { to: 150 }); },
  ding9: (S, C, o) => { const c = C(.3, 9), f = o.f || 1318; for (const [m, k, l] of [[1, .6, 1.6], [2.76, .22, .6], [5.4, .08, .25], [.5, .16, 1.0]]) S.tone(c, f * m, 0, l, k, { a: .001 }); S.hiss(c, 0, .01, .3, { f: 6000, q: 1, a: .001 }); },
  hooray: (S, C) => { const c = C(.3, 14); for (let i = 0; i < 14; i++) { const f = rnd(560, 1050), t = rnd(0, .22); S.tone(c, f, t, rnd(.35, .7), .16, { to: f * rnd(1.15, 1.4), type: 'triangle', a: .05, vib: [6, .02] }); } S.hiss(c, .02, .7, .35, { f: 1700, q: .5, a: .08 }); for (let i = 0; i < 16; i++) S.hiss(c, .25 + i * .055 + rnd(0, .02), .014, .4, { f: rnd(1400, 2400), q: 1.5, a: .001 }); },
  aww: (S, C) => { const c = C(.22, 12); for (let i = 0; i < 9; i++) { const f = rnd(480, 760), t = rnd(0, .10); S.tone(c, f, t, rnd(.4, .6), .2, { to: f * .74, type: 'triangle', a: .06 }); } },
  plop: (S, C) => { const c = C(.4, 6); S.tone(c, 210, 0, .12, 1, { to: 620, slide: .09, a: .004 }); S.hiss(c, .01, .26, .5, { f: 1500, to: 700, q: .8, a: .01 }); S.tone(c, 420, .13, .07, .4, { to: 900, slide: .05, a: .003 }); },
  poof: (S, C) => { const c = C(.3, 5); S.hiss(c, 0, .22, 1, { f: 900, to: 380, q: .6, a: .012, src: 'pink' }); S.tone(c, 330, .02, .12, .3, { to: 520 }); },
  notch: (S, C, o) => { const c = C(.2, 3), f = o.f || 420; S.tone(c, f, 0, .022, .8, { type: 'triangle', a: .001 }); S.hiss(c, 0, .008, .5, { f: 3200, q: 2, a: .001 }); },
  hop: (S, C) => { const c = C(.25, 4); S.tone(c, 520, 0, .05, .7, { type: 'triangle', to: 700, a: .002 }); S.hiss(c, 0, .02, .4, { f: 1800, q: 1.2, a: .001 }); },
  brushup: (S, C) => { const c = C(.3, 6); S.hiss(c, 0, .30, .8, { f: 1500, to: 2600, q: .8, a: .08 }); S.hiss(c, .26, .26, .7, { f: 2400, to: 1300, q: .8, a: .06 }); [784, 988, 1175].forEach((f, i) => S.tone(c, f, .42 + i * .07, .5, .3, { a: .003 })); }
});
Object.assign(LOUD, { putt: -25, tock: -26, cork: -23, rattle: -21, ding9: -22, hooray: -23, aww: -26, plop: -22, poof: -25, notch: -33, hop: -31, brushup: -23 });
