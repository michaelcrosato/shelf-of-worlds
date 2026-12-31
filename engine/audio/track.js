// Sounds of a marble run at night: the comb of a music box, one tooth at a time; a small bell; a toy drum; somebody small asleep. Importing this adds them to sound.js.
import { teach } from './motor.js';
teach('track', {
  // o.f its note
  tine: (S, C, o) => { const c = C(.30, 7), f = o.f || 784; S.tone(c, f, 0, 1.5, .8, { a: .001 }); S.tone(c, f * 2.02, 0, .7, .22, { a: .001 }); S.tone(c, f * 5.41, 0, .16, .12, { a: .001 }); S.hiss(c, 0, .010, .3, { f: 5200, q: 1.2, a: .001 }); },
  nightbell: (S, C, o) => { const c = C(.30, 8), f = o.f || 1175; S.tone(c, f, 0, 2.0, .7, { a: .001 }); S.tone(c, f * 2.76, 0, 1.0, .34, { a: .001 }); S.tone(c, f * 5.4, 0, .4, .16, { a: .001 }); S.hiss(c, 0, .012, .4, { f: 6400, q: 1, a: .001 }); },
  toydrum: (S, C) => { const c = C(.5, 7); S.tone(c, 150, 0, .34, 1, { to: 92 }); S.tone(c, 236, 0, .12, .4, { to: 180 }); S.hiss(c, 0, .16, .4, { f: 1500, q: .5, a: .001 }); S.tone(c, 140, .22, .22, .5, { to: 90 }); S.hiss(c, .22, .10, .2, { f: 1500, q: .5, a: .001 }); },
  clack: (S, C) => { const c = C(.42, 6); S.tone(c, 940, 0, .045, .7, { type: 'triangle', to: 720 }); S.tone(c, 1500, .035, .05, .6, { type: 'triangle', to: 1240 }); S.hiss(c, 0, .014, .6, { f: 2600, q: 1.2, a: .001 }); S.hiss(c, .035, .012, .5, { f: 3600, q: 1.2, a: .001 }); },
  slumber: (S, C) => { const c = C(.20, 14); S.hiss(c, 0, 1.5, .8, { f: 520, to: 900, q: .8, src: 'pink', a: .7 }); S.hiss(c, 1.9, 1.9, 1, { f: 760, to: 380, q: .7, src: 'pink', a: .4 }); },
  hush: (S, C) => { const c = C(.22, 9); S.hiss(c, 0, .9, 1, { f: 3600, to: 2600, q: .8, a: .12 }); }
});
