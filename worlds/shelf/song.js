// "One lamp left on": slow, for a felt piano and glass, with a good deal of silence in it so that the models can put their own notes there. And what the music box plays: a small piece made
// round four bars that every model brings with it, so that it knows the world you came from.
import { score, part, lean, under, broken, chords, line, held, shift } from '../../engine/audio/score.js';
import { teach } from '../../engine/audio/motor.js';
import { LOUD } from '../../engine/audio/hands.js';
import { chance } from '../../engine/audio/forge.js';
const PARTS = {
  I: { chords: 'Gadd9 | Em9 | Cmaj9 | D7sus' },
  A: { chords: 'Gadd9 | D/F# | Em9 | Cmaj7 | G/B | Am9 | D7sus | D7', tune: `d5h. | a4q b4h | g4h. | -q e5h | d5q b4h | c5h. | a4q g4h | f#4h.` },
  B: { chords: 'Em9 | Bm7 | Cmaj7 | G/B | Am9 | Em7/G | Fmaj7 | D7sus', tune: `b5h. | a5q f#5h | g5h e5q | d5h. | e5q g5h | b4h. | c5q a4h | a4h.` },
  C: { chords: 'Cmaj9 | G/B | Am9 | G | Cmaj9 | Bm7 | Am7 | D7sus' }
};
// a hand that is in no hurry: some notes a hair late
const late = L => L.map(([b, n, l, v = 1]) => [b + chance() * .05, n, l, v * (.86 + .22 * chance())]);
export const ROOMTUNE = level => score({ bpm: 66, beats: 3, form: 'I A C B A', mid: 62, bass: 43, n: 3, level, parts: PARTS, band({ sec, i, pass, c, next, mel, h }) {
 const P = [part('felt', .19, late(line(c, next, [[0, 0, 2.8]]))), part('felt', .11, late(broken(c, sec === 'C' ? 'x 1 2 3 2 1' : 'x 1 2 x 2 x', .5, 2.2)))]; if (sec === 'A' || sec === 'B') P.push(part('felt', .27, late(lean(mel))));
    if (sec === 'B' || sec === 'A' && pass) P.push(part('glass', .10, shift(under(mel, c), 12))); if (sec === 'C') P.push(part('glass', .13, i % 2 ? late([[1, c[0].up[2] + 12, 2], [2, c[0].up[1] + 12, 2]]) : [[0, c[0].up[0] + 24, 3]]), part('strings', .055, held(c)));
    if (sec === 'I' && i % 2) P.push(part('glass', .10, [[1.5, c[0].up[1] + 24, 2.5]])); if (h > .45) P.push(part('strings', .05 + .03 * h, held(c)), part('nylon', .07, chords(c, [[2, .8]]))); return P; } });
// the box. air: { chords, tune } of four bars in three; without one it has a tune of its own
const OWN = { chords: 'G | Em | Am | D', tune: 'b4q d5q g5q | f#5h e5q | c5q e5q a5q | f#5h.' }, worn = L => L.map(([b, n, l, v = 1]) => [max0(b + chance() * .04), n, l, v * (.88 + .2 * chance())]), max0 = v => v > 0 ? v : 0;
export const BOX = air => { const q = air?.tune ? air : OWN; return score({ bpm: 104, beats: 3, form: 'A A B A C A B A C B A E', mid: 64, bass: 48, n: 3,
  parts: { A: q, B: { chords: 'C | G/B | Am7 | D7', tune: 'e5q g5q e5q | d5h b4q | c5q b4q a4q | d5h.' }, C: { chords: 'Em | C | Am7 | D7' }, E: { chords: 'G | G', tune: 'g5h. | -h.' } },
  band({ sec, i, pass, c, next, mel }) { const P = [sec === 'C' ? part('musicbox', .20, worn(broken(c, '1 2 3 2 3 2', .5, 1.2, 12))) : part('musicbox', .30, worn(shift(mel, 12)))];
  if (sec !== 'E') P.push(part('musicbox', .10, worn(shift(line(c, next, [[0, 0, 2]]), 12))), part('musicbox', .08, worn(chords(c, [[1, .8], [2, .8]])))); else if (!i) P.push(part('glass', .08, [[0, c[0].up[0] + 24, 3]])); void pass; return P; } }); };
// ---- the sounds of the room
const rnd = (a, b) => a + (b - a) * chance();
teach('shelf', {
  // a model's own note: a small bell of glass with a soft hammer
  mote: (S, C, o) => { const c = C(.3, 4), f = o.f || 660; S.tone(c, f, 0, 1.5, .8, { a: .004 }); S.tone(c, f * 2.76, 0, .5, .16, { a: .002 }); S.tone(c, f * 2, 0, .9, .22, { a: .004 }); S.hiss(c, 0, .02, .12, { f: 3000, q: 1, a: .001 }); },
  sink: (S, C) => { const c = C(.4, 9); S.hiss(c, 0, 1.5, .8, { f: 240, to: 2600, q: .7, a: .9 }); S.tone(c, 98, 0, 1.5, .5, { to: 196, a: .6 }); S.tone(c, 147, .1, 1.4, .35, { to: 294, a: .7 }); },
  settle: (S, C) => { const c = C(.3, 4); S.hiss(c, 0, .34, .9, { f: 520, to: 260, q: .5, a: .05 }); S.tone(c, 132, .04, .16, .35, { to: 96, type: 'triangle' }); S.hiss(c, .16, .2, .3, { f: 1500, q: .7, a: .06 }); },
  rung: (S, C) => { const c = C(.32, 4), f = rnd(210, 270); S.tone(c, f, 0, .09, .8, { to: f * .8, type: 'triangle' }); S.tone(c, f * 2.6, 0, .04, .25); S.hiss(c, 0, .03, .5, { f: 900, q: 1, a: .002 }); S.tone(c, f * 1.5, .10, .12, .10, { to: f * 1.62, type: 'sawtooth', lp: 900, a: .03 }); },
  latch: (S, C) => { const c = C(.3, 4); S.hiss(c, 0, .014, .9, { f: 2600, q: 2, a: .001 }); S.tone(c, 1240, 0, .05, .35, { type: 'triangle' }); S.hiss(c, .06, .012, .6, { f: 1800, q: 2, a: .001 }); },
  lid: (S, C) => { const c = C(.3, 4); S.tone(c, 340, 0, .07, .8, { to: 250, type: 'triangle' }); S.hiss(c, 0, .04, .5, { f: 1200, q: .8, a: .001 }); },
  windup: (S, C) => { const c = C(.26, 4); for (let i = 0; i < 12; i++) { const t = i * .078 + (i > 5 ? .12 : 0); S.hiss(c, t, .018, .9, { f: 2100 + (i % 6) * 90, q: 3, a: .001 }); S.tone(c, 520 + (i % 6) * 22, t, .03, .3, { type: 'triangle' }); } },
  leaf2: (S, C) => { const c = C(.28, 4); S.hiss(c, 0, .22, .9, { f: 1500, to: 4200, q: .6, a: .06 }); S.hiss(c, .15, .10, .6, { f: 2600, to: 1400, q: .7, a: .01 }); },
  log: (S, C) => { const c = C(.42, 5); S.tone(c, 150, 0, .12, .9, { to: 90, type: 'triangle' }); S.hiss(c, 0, .08, .6, { f: 700, q: .7, a: .002 }); for (let i = 0; i < 9; i++) S.hiss(c, .1 + rnd(0, .7), .02, rnd(.3, .9), { f: rnd(1400, 3800), q: 1.2, a: .001 }); S.hiss(c, .1, .8, .4, { f: 480, q: .5, a: .2 }); }
}); Object.assign(LOUD, { mote: -27, sink: -21, settle: -25, rung: -25, latch: -25, lid: -25, windup: -25, leaf2: -24, log: -22 });
