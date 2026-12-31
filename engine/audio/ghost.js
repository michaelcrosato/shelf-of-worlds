// The sounds of a house of polite ghosts: a kindly boo, what people answer to it, a party horn, a very large thing that squeaks, a kettle, glasses, and a sign that needs oil.
import { teach } from './motor.js';
const { sin } = Math;
// a voice made of a few overtones: f from, g to, how long, and how open the mouth is
const voice = (S, c, f, g, w, l, k = .5, o = {}) => { S.tone(c, f, w, l, k, { to: g, type: 'triangle', slide: l * .8 }); S.tone(c, f * 2, w, l * .9, k * .34, { to: g * 2, slide: l * .8 }); S.tone(c, f * 3.01, w, l * .7, k * (o.open ?? .16), { to: g * 3, slide: l * .8 }); if (o.air) S.hiss(c, w, l, k * o.air, { f: o.f || 900 }); };
teach('ghost', {
  boo: (S, C) => { const c = C(.5, 8); S.hiss(c, 0, .05, .3, { f: 700 }); voice(S, c, 236, 330, .02, .26, .5, { air: .10 }); voice(S, c, 330, 262, .26, .62, .55, { air: .12 }); voice(S, c, 333, 265, .28, .6, .22); },
  ohdear: (S, C) => { const c = C(.4, 7); voice(S, c, 420, 560, 0, .14, .5, { air: .1 }); voice(S, c, 560, 340, .13, .42, .5, { air: .12 }); },
  whee: (S, C) => { const c = C(.5, 9); for (const [f, w, l, k] of [[620, 0, .44, .34], [780, .05, .5, .30], [520, .02, .34, .22]]) { voice(S, c, f, f * 1.55, w, l * .4, k, { open: .22, air: .1, f: 2400 }); voice(S, c, f * 1.55, f * 1.1, w + l * .38, l * .7, k, { open: .2 }); } for (let i = 0; i < 7; i++) voice(S, c, 430 + 60 * sin(i * 2.1), 330 + 40 * sin(i), .66 + i * .115, .085, .30 * (1 - i * .08), { air: .3, f: 1500 }); },
  meep: (S, C) => { const c = C(.4, 7); voice(S, c, 900, 1500, 0, .10, .4, { open: .06 }); voice(S, c, 1500, 1050, .10, .16, .4, { open: .06 }); voice(S, c, 1000, 1320, .34, .13, .22, { open: .05 }); },
  toot: (S, C) => { const c = C(.4, 7); S.hiss(c, 0, .5, .12, { f: 1900 }); for (const [w, l] of [[0, .13], [.17, .40]]) { S.tone(c, 415, w, l, .4, { to: 440, type: 'sawtooth', lp: 1700 }); S.tone(c, 622, w, l, .16, { to: 660, type: 'square', lp: 1500 }); } },
  hinge: (S, C) => { const c = C(.3, 7); for (let i = 0; i < 9; i++) S.tone(c, 310 + 26 * i + 12 * sin(i * 3), i * .065, .07, .30, { to: 330 + 26 * i, type: 'sawtooth', lp: 1300 }); S.tone(c, 540, .62, .30, .22, { to: 400, type: 'triangle' }); },
  cheers: (S, C) => { const c = C(.35, 7); for (const [f, w] of [[2093, 0], [2637, .06], [2349, .13], [3136, .22], [2093, .31]]) { S.tone(c, f, w, .5, .28); S.tone(c, f * 2.7, w, .16, .10); } },
  kettle: (S, C) => { const c = C(.3, 7); S.hiss(c, 0, 1.6, .20, { f: 3200 }); S.tone(c, 1180, .1, 1.4, .22, { to: 1580, slide: 1.1 }); S.tone(c, 1770, .3, 1.1, .08, { to: 2370, slide: .9 }); }
});
