// More sounds made in code, for worlds with engines in them: a small tuned engine that follows its revs, tyres on gravel, skids, a freight train,
// crackles, a crowd that cheers. sound.js looks here when a name is not one of its own.
import { chance as random } from './forge.js';
const rnd = (a, b) => a + (b - a) * random();
// what goes on is in airs.js; a loop that has to be wired up by hand can still be added here as (c, out, nodes, src, osc) => {}, with nodes.tune(v) for what rate() gives it
export const LOOPS = {}, PLAYS = {};
// a file of sounds under a name of its own. Two files may have a sound of the same name: S.scene({ packs: ['toys'] }) says whose comes first
export const teach = (pack, L) => { for (const k in L) { PLAYS[pack + ':' + k] = L[k]; PLAYS[k] ??= L[k]; } };
// one-offs: (S, C, o). C(volume, near) gives a place to play into
teach('motor', {
  beep: (S, C, o) => S.tone(C(.16), o.f || 660, 0, o.len || .16, 1, { type: 'square', lp: 2600, hold: 1 }), click2: (S, C) => S.hiss(C(.3), 0, .04, 1, { f: 1800, q: 1 }),
  pop: (S, C) => { const c = C(.34, 5), n = 1 + (random() * 3 | 0); for (let i = 0; i < n; i++) { const t = i * rnd(.035, .09); S.hiss(c, t, .05, rnd(.6, 1), { f: rnd(700, 1500), q: .7, a: .001 }); S.tone(c, rnd(120, 190), t, .06, .8, { to: 60, type: 'square', lp: 900 }); } },
  flutter: (S, C) => { const c = C(.16, 4); for (let i = 0; i < 6; i++) S.hiss(c, i * .034, .032, 1 - i * .13, { f: 2700 - i * 190, q: 1.6 }); }, shift: (S, C) => { const c = C(.20, 4); S.hiss(c, 0, .03, 1, { f: 1500, q: 1.4 }); S.tone(c, 150, .01, .06, .7, { to: 70, type: 'triangle' }); },
  rev: (S, C) => { const c = C(.30, 5); for (const [t, l] of [[0, .5], [.55, .7]]) { S.tone(c, 60, t, l, .8, { to: 150, type: 'sawtooth', lp: 1100, slide: l * .6, hold: 1, a: .05, r: .25 }); S.tone(c, 30, t, l, .5, { to: 75, type: 'square', lp: 500, slide: l * .6, hold: 1, a: .05, r: .25 }); } },
  bang: (S, C) => { const c = C(.62, 5); S.tone(c, 150, 0, .16, 1, { to: 48, type: 'triangle' }); S.hiss(c, 0, .12, .8, { f: 1100, q: .4 }); for (let i = 0; i < 3; i++) S.tone(c, rnd(500, 1500), .01 + i * .02, rnd(.08, .22), .16, { type: 'square', lp: 3200 }); }, rattle: (S, C) => { const c = C(.30, 5);
    for (let i = 0; i < 6; i++) S.hiss(c, i * rnd(.025, .05), .03, rnd(.4, 1), { f: rnd(1300, 3600), q: 5 }); }, thump: (S, C) => { const c = C(.6, 5); S.tone(c, 92, 0, .22, 1, { to: 36 }); S.hiss(c, 0, .16, .5, { f: 420, q: .5 }); S.hiss(c, .02, .20, .25, { f: 2100, q: .7 }); },
  honk: (S, C) => { const c = C(.17, 9); for (const [f, t] of [[415, 0], [523, 0], [415, .20], [523, .20]]) S.tone(c, f, t, t ? .42 : .13, .6, { type: 'sawtooth', lp: 1700, hold: 1, a: .012, r: .05 }); }, train: (S, C) => { const c = C(.50, 34);
    for (const [t, l] of [[0, 1.5], [1.9, 1.4], [3.7, .5], [4.5, 2.6]]) for (const f of [277, 330, 415, 494]) S.tone(c, f, t, l, .28, { type: 'sawtooth', lp: 1500, hold: 1, a: .09, r: .35, to: f * .985 }); },
  cheer: (S, C) => { const c = C(.30, 9); for (let i = 0; i < 7; i++) { const f = rnd(330, 760), t = rnd(0, .35), l = rnd(.5, 1.1); S.tone(c, f, t, l, .16, { to: f * rnd(1.1, 1.5), slide: l * .4, type: 'sawtooth', lp: 1500, q: 2, a: .08, vib: [rnd(5, 8), .02] }); } S.hiss(c, 0, 1.3, .35, { f: 1500, q: .7, src: 'pink', a: .15 });
    for (let i = 0; i < 14; i++) S.hiss(c, rnd(.1, 1.3), .02, .5, { f: rnd(1600, 2600), q: 2 }); }, hawk: (S, C) => { const c = C(.09, 40); S.tone(c, 2500, 0, 1.0, .8, { to: 1650, slide: .9, type: 'sawtooth', lp: 4200, a: .06, vib: [31, .012] }); }
});
