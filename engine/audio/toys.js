// Sounds of small things: wood on wood, glass, a tin whistle, a clockwork key, thunder a long way off. Importing this adds them to sound.js.
import { teach } from './motor.js';
import { chance as random } from './forge.js';
const rnd = (a, b) => a + (b - a) * random();
teach('toys', {
  // o.f how small the thing is (its note), k how hard
  knock: (S, C, o) => { const c = C(.5, 5), f = (o.f || 620) * rnd(.93, 1.07); S.tone(c, f, 0, .07, .8, { type: 'triangle', to: f * .82 }); S.tone(c, f * 2.7, 0, .03, .25); S.hiss(c, 0, .018, .5, { f: f * 3.2, q: 1.1, a: .001 }); },
  clink: (S, C, o) => { const c = C(.26, 5), f = (o.f || 2600) * rnd(.95, 1.05); S.tone(c, f, 0, .16, .7, { a: .001 }); S.tone(c, f * 1.62, 0, .09, .35, { a: .001 }); S.hiss(c, 0, .01, .3, { f: 7000, q: 1, a: .001 }); },
  thud: (S, C) => { const c = C(.4, 4); S.tone(c, 110, 0, .10, .9, { to: 60 }); S.hiss(c, 0, .07, .35, { f: 420, q: .6 }); },
  snap: (S, C) => { const c = C(.42, 6); S.hiss(c, 0, .02, .9, { f: 2400, q: 1.4, a: .001 }); S.tone(c, 880, .02, .5, .5); S.tone(c, 1320, .08, .6, .4); S.tone(c, 1760, .15, .7, .3); },
  whistle: (S, C) => { const c = C(.20, 12); for (const [t, l] of [[0, .22], [.32, .7]]) for (const f of [988, 1244, 1480]) { S.tone(c, f, t, l, .3, { type: 'triangle', hold: 1, a: .03, r: .10, vib: [7, .006] }); } S.hiss(c, 0, 1.0, .10, { f: 3000, q: .7, a: .04 }); },
  wind: (S, C) => { const c = C(.24, 5); for (let i = 0; i < 9; i++) { S.hiss(c, i * .055, .022, .9, { f: 1900 + i * 70, q: 3, a: .001 }); S.tone(c, 420 + i * 14, i * .055, .02, .3, { type: 'square', lp: 1800 }); } },
  boing: (S, C) => { const c = C(.22, 5); S.tone(c, 190, 0, .42, 1, { to: 330, slide: .1, type: 'triangle', vib: [19, .09] }); },
  thunder: (S, C, o) => { const k = o.far ?? 1, c = C(.8, 60); S.hiss(c, 0, 4.6 * k, 1, { f: 150, to: 60, q: .4, src: 'brown', a: .35 }); S.hiss(c, .7, 3.4, .7, { f: 90, to: 45, q: .5, src: 'brown', a: .5 }); for (let i = 0; i < 4; i++) S.hiss(c, .2 + i * rnd(.3, .7), rnd(.5, 1), rnd(.3, .6), { f: rnd(90, 200), q: .6, src: 'brown', a: .1 }); },
  curtain: (S, C) => { const c = C(.32, 9); S.hiss(c, 0, 2.2, .8, { f: 700, to: 1500, q: .6, a: .5 }); for (let i = 0; i < 16; i++) S.hiss(c, .1 + i * .12, .02, .25, { f: 3200, q: 4 }); },
  tick: (S, C) => S.hiss(C(.16, 3), 0, .014, 1, { f: 3400, q: 2.5, a: .001 })
});
