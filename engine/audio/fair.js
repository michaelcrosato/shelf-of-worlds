// The sounds of side shows: tins, hoops, corks, a mallet and a bell.
import { teach } from './motor.js';
teach('fair', {
  tin: (S, C) => { const c = C(.35, 5); S.tone(c, 1240, 0, .16, .5, { to: 900 }); S.tone(c, 2130, 0, .11, .3); S.tone(c, 3310, 0, .07, .2); S.hiss(c, 0, .05, .35, { f: 3600 }); },
  ringon: (S, C) => { const c = C(.3, 4); S.tone(c, 1660, 0, .5, .5); S.tone(c, 2490, .01, .4, .3); S.tone(c, 3320, .02, .3, .16); S.hiss(c, 0, .03, .2, { f: 5000 }); },
  cork: (S, C) => { const c = C(.4, 5); S.tone(c, 420, 0, .07, .8, { to: 160 }); S.hiss(c, 0, .05, .6, { f: 1500 }); },
  wallop: (S, C) => { const c = C(.5, 7); S.tone(c, 110, 0, .22, 1, { to: 52 }); S.tone(c, 260, 0, .10, .4, { to: 120 }); S.hiss(c, 0, .08, .5, { f: 700 }); },
  ding: (S, C) => { const c = C(.5, 12); S.tone(c, 1046, 0, 1.5, .8); S.tone(c, 2110, 0, 1.0, .4); S.tone(c, 3140, .004, .6, .22); S.hiss(c, 0, .03, .3, { f: 4200 }); },
  clunk: (S, C) => { const c = C(.3, 4); S.tone(c, 210, 0, .06, .6, { to: 120 }); S.hiss(c, 0, .04, .5, { f: 900 }); }
});
