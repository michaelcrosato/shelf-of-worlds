// Sounds of small things: wood on wood, glass, a tin whistle, a clockwork key, thunder a long way off. Importing this adds them to sound.js.
import { LOOPS, PLAYS } from './motor.js';
const { random, max, min } = Math, rnd = (a, b) => a + (b - a) * random();
Object.assign(PLAYS, {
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
Object.assign(LOOPS, {
  // wooden wheels on a wooden track. tune: 0..1 how fast
  rails(c, out, nodes, src) { const a = src('pink', 520, 'bandpass', 1.1, .5, [5, .8]), b = src('white', 1700, 'bandpass', 2, .10, [10, .9]); nodes.tune = v => { const t = c.currentTime; a.fl.frequency.setTargetAtTime(300 + v * 500, t, .1); a.n.playbackRate.setTargetAtTime(.6 + v * .7, t, .1); b.fl.frequency.setTargetAtTime(1100 + v * 1500, t, .1); }; },
  // a clockwork motor: a spring running down through small gears
  clockwork(c, out, nodes, src, osc) { const a = src('white', 2600, 'bandpass', 3.5, .30, [23, 1]), b = osc('square', 74, .05, 520); nodes.tune = v => { const t = c.currentTime; a.fl.frequency.setTargetAtTime(1700 + v * 2100, t, .06); a.n.playbackRate.setTargetAtTime(.6 + v * .9, t, .06); b.n.frequency.setTargetAtTime(52 + v * 96, t, .06); }; },
  // one marble rolling in a wooden groove
  roll(c, out, nodes, src) { const a = src('pink', 380, 'bandpass', 1.6, .7), b = src('white', 1500, 'bandpass', 2.4, .08); nodes.tune = v => { const t = c.currentTime; a.fl.frequency.setTargetAtTime(220 + v * 560, t, .06); b.fl.frequency.setTargetAtTime(900 + v * 1700, t, .06); }; },
  // rain on a window, close to: a soft hush with drops you can pick out
  pane(c, out, nodes, src) { src('white', 5200, 'bandpass', .5, .05, [.23, .3]); src('pink', 1300, 'bandpass', .5, .16, [.17, .25]); src('white', 2400, 'bandpass', 7, .10, [7.3, 1]); src('white', 3300, 'bandpass', 9, .07, [11.1, 1]); }
});
void max; void min;
