// Sounds of running over roofs: a hand on brick, a slide, a roll, a hook on a wire, a weather vane, a tower clock. Importing this adds them to sound.js.
import { LOOPS, PLAYS } from './motor.js';
const { random, max, min } = Math, rnd = (a, b) => a + (b - a) * random();
Object.assign(PLAYS, {
  // a palm on top of a wall and cloth going past
  vault: (S, C) => { const c = C(.42, 4); S.hiss(c, 0, .035, .8, { f: 900, q: .9, a: .001 }); S.tone(c, 150, 0, .07, .5, { to: 80 }); S.hiss(c, .02, .22, .32, { f: 700, to: 2100, q: .7, a: .06 }); },
  scrape: (S, C) => { const c = C(.30, 4); S.hiss(c, 0, .55, .9, { f: 2600, to: 900, q: .7, a: .02 }); S.hiss(c, 0, .45, .5, { f: 420, to: 240, q: .6, src: 'pink', a: .03 }); },
  tumble: (S, C) => { const c = C(.36, 4); S.tone(c, 92, 0, .12, .9, { to: 52 }); S.hiss(c, .01, .30, .4, { f: 520, to: 260, q: .6, src: 'pink' }); S.tone(c, 78, .20, .10, .5, { to: 46 }); S.hiss(c, .24, .10, .3, { f: 1500, q: .8 }); },
  grab: (S, C) => { const c = C(.40, 4); S.hiss(c, 0, .03, .9, { f: 1300, q: 1, a: .001 }); S.tone(c, 170, 0, .06, .6, { to: 95 }); }, pole: (S, C) => { const c = C(.22, 5); for (const [f, k, l] of [[392, .5, .5], [1012, .3, .32], [1890, .2, .2]]) S.tone(c, f * rnd(.99, 1.01), 0, l, k, { a: .001 }); S.hiss(c, .05, .5, .28, { f: 500, to: 1600, q: .8, a: .16 }); },
  hook: (S, C) => { const c = C(.26, 5); S.hiss(c, 0, .03, .8, { f: 3200, q: 2, a: .001 }); for (const f of [1240, 2310, 3470]) S.tone(c, f, .004, .22, .28, { a: .001 }); }, unhook: (S, C) => { const c = C(.20, 5); S.hiss(c, 0, .02, .8, { f: 2600, q: 2, a: .001 }); S.tone(c, 960, 0, .12, .4, { to: 720, a: .001 }); },
  // a line of washing takes you, stretches, and lets go
  catch: (S, C) => { const c = C(.46, 6); S.hiss(c, 0, .16, .8, { f: 420, to: 1400, q: .7, a: .02 }); S.tone(c, 84, .02, .36, .9, { to: 150, slide: .3, type: 'triangle', vib: [13, .07] }); }, fling: (S, C) => { const c = C(.32, 6); S.tone(c, 130, 0, .24, .8, { to: 330, slide: .16, type: 'triangle' }); S.hiss(c, .02, .45, .8, { f: 500, to: 1900, q: .8, a: .10 }); },
  vane: (S, C) => { const c = C(.20, 7); for (let i = 0; i < 7; i++) { const t = i * .13 + i * i * .006; S.tone(c, 1480 + (i % 2) * 240, t, .10, .5 - i * .05, { to: 1320 + (i % 2) * 210, type: 'triangle', a: .02 }); } S.hiss(c, 0, .9, .15, { f: 2800, to: 1400, q: 3, a: .05 }); },
  // the tower: one great stroke
  stroke: (S, C) => { const c = C(.55, 160); for (const [m, k, l] of [[1, .7, 5.5], [2.01, .42, 4.0], [2.4, .30, 3.2], [3.01, .22, 2.4], [4.52, .13, 1.4], [6.8, .06, .7]]) S.tone(c, 98 * m, 0, l, k, { a: .004 }); S.hiss(c, 0, .05, .5, { f: 900, q: .8, a: .001 }); },
  tip: (S, C, o) => { const c = C(.20, 5), n = o.n || 3; for (let i = 0; i < n; i++) { S.tone(c, 1760 * 2 ** ([0, 4, 7, 12, 16][i] / 12), i * .07, .5, .5 - i * .05, { a: .002 }); S.tone(c, 5200 + i * 300, i * .07, .06, .18, { a: .001 }); } }, chainup: (S, C, o) => {
    const c = C(.13), f = 392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][min(10, o.n || 0)] / 12); S.tone(c, f, 0, .22, .7, { type: 'triangle' }); S.tone(c, f * 2, .02, .16, .25); }, meow: (S, C) => { const c = C(.22, 4), f = rnd(560, 700);
    S.tone(c, f, 0, .5, .7, { to: f * .72, slide: .45, type: 'sawtooth', lp: 1700, lpTo: 900, a: .08, vib: [6, .02] }); }, purr: (S, C) => { const c = C(.20, 2.5); for (let i = 0; i < 22; i++) S.hiss(c, i * .055, .035, .8, { f: 150, q: 1.2, src: 'brown' }); }
});
Object.assign(LOOPS, {
  // a hook running down a steel wire. tune: 0..1 how fast
  wire(c, out, nodes, src, osc) { const a = src('white', 1900, 'bandpass', 5, .55, [31, .5]), b = osc('sawtooth', 210, .06, 1500), d = src('pink', 700, 'bandpass', .8, .35);
    nodes.tune = v => { const t = c.currentTime; a.fl.frequency.setTargetAtTime(1100 + v * 2300, t, .06); a.n.playbackRate.setTargetAtTime(.7 + v * .8, t, .06); b.n.frequency.setTargetAtTime(130 + v * 260, t, .06); d.fl.frequency.setTargetAtTime(500 + v * 900, t, .08); }; },
  // air past the ears
  rush(c, out, nodes, src) { const a = src('pink', 900, 'bandpass', .6, .5, [.31, .3]), b = src('white', 3200, 'bandpass', .5, .04, [.7, .5]); nodes.tune = v => { const t = c.currentTime; a.fl.frequency.setTargetAtTime(420 + v * 1100, t, .15); b.fl.frequency.setTargetAtTime(2200 + v * 2400, t, .15); }; },
  // a train on an iron viaduct
  viaduct(c, out, nodes, src, osc) { const a = src('brown', 210, 'lowpass', .5, 1.0, [3.4, .5]), b = src('pink', 900, 'bandpass', 1.3, .16, [6.8, .9]), d = osc('sawtooth', 64, .05, 320);
    nodes.tune = v => { const t = c.currentTime; a.fl.frequency.setTargetAtTime(110 + v * 190, t, .2); b.fl.frequency.setTargetAtTime(500 + v * 700, t, .2); d.n.frequency.setTargetAtTime(38 + v * 46, t, .2); }; },
  // machines on roofs
  fan(c, out, nodes, src, osc) { src('pink', 340, 'bandpass', .9, .35, [8.2, .15]); osc('triangle', 98, .10, 400); },
  // a projector: teeth pulling film
  reel(c, out, nodes, src, osc) { src('white', 2700, 'bandpass', 3, .30, [18, 1]); osc('square', 48, .03, 420); }
});
void max; void min;
