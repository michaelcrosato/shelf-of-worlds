// "Rain on the awning": the night market's own tune. Electric piano, upright bass and brushes, slow and a little late, with a mallet that hums the tune and a clarinet for
// the middle part. It leaves room for the rain. While you cook a shift the drummer picks up his sticks and the bass starts to walk.
import { score, part, lean, under, broken, chords, line, hits, held, maybe, shift } from '../../engine/audio/score.js';
export const NEON = level => score({
  bpm: 74, beats: 4, swing: .16, form: 'I A A B A S B C', mid: 62, bass: 41, n: 3, level, parts: {
    I: { chords: 'Fmaj7 | Em7 | Dm9 | E7sus E7' },
    A: { chords: 'Fmaj7 | Em7 | Dm9 | Am9 | Fmaj7 | G6 | Em7 A7 | Dm9 E7', tune: `-q a4e c5e e5q. d5e | b4h -q g4e a4e | c5q. a4e f5q e5q | e5h. -q | -q a4e c5e g5q. e5e | d5h -q b4e d5e | e5q. g4e c#5q. e5e | f5q e5e d5e b4h` },
    B: { chords: 'Cmaj7 | B7 | Em9 | A7sus A7 | Dm9 | Bm7b5 E7 | Am9 | Am9', tune: `g5q. e5e c5q d5e e5e | f#5h -e d#5e f#5e a5e | g5q. f#5e e5q b4q | d5h c#5h | -e a4e d5e f5e a5q. g5e | f5q d5q e5q g#4q | b4q. c5e a4h | ~a4h -h` },
    S: { chords: 'Fmaj7 | Em7 | Dm9 | Am9 | Bbmaj7 | Am7 | Gm9 | C7sus E7' },
    C: { chords: 'Am9 | Fmaj7 | Dm9 | E7sus E7 | Am9 | Fmaj7 | Bm7b5 | E7', tune: `e5w | -q c5q a4h | f4q. a4e d5h | -h e4h | c5w | -q a4e c5e e5h | d5q. f5e a5h | g#5h. -q` }
  },
  band({ sec, i, pass, c, next, mel, h, bar }) {
    const P = [], busy = h > .45, thin = sec === 'I' || sec === 'C';
    P.push(part('keys', thin ? .15 : .125, chords(c, c.length > 1 ? [[0, 1.8], [2, 1.7, .9]] : i % 2 ? [[.5, 1.2, .8], [2, 1.8]] : [[0, 1.4], [2.5, 1.3, .8]])));
    P.push(part('bass', .25 + .05 * h, line(c, next, busy ? [[0, 0, .95], [1, 5, .9, .8], [2, c.length > 1 ? 0 : 8, .95], [3, 'n', .9, .85]] : i % 2 ? [[0, 0, 1.4], [2.5, 5, .5, .7], [3, 0, .9, .85]] : [[0, 0, 2.4], [3, 5, .9, .7]])));
    if (sec !== 'I') P.push(hits('brush', .11 + .06 * h, thin ? [1, 3] : [[1, 1], [2.5, .5], [3, 1]]), hits('sweep', .07, [0, 2])); if (h > .3 && !thin) P.push(hits('kick', .16 + .10 * h, busy ? [0, [1.75, .5], [2.5, .8]] : [0, [2.5, .6]]), hits('rim', .05 + .06 * h, busy ? [3, [3.75, .5]] : [3]));
    if (busy) P.push(hits('hat', .05 + .05 * h, [[0, .6], .5, [1, .6], 1.5, [2, .6], 2.5, [3, .6], 3.5]));
    if (sec === 'A') P.push(part('mallet', .29, lean(mel))); if (sec === 'A' && pass % 3 === 1) P.push(part('clarinet', .13, under(mel, c)));
    if (sec === 'B') P.push(part('clarinet', .27, lean(mel))); if (sec === 'B' && i % 2) P.push(part('mallet', .13, broken(c, 'x x x x 2 3 4 3', .5, 1.6, 12)));
    if (sec === 'C') P.push(part('mallet', .22, mel), part('strings', .07, held(c)));
    // the piano player on their own for eight bars: never the same twice
    if (sec === 'S') P.push(part('keys', .20, [...maybe(c, busy ? 6 : 4, 12, .72, .5, .8)], .12)); if (sec === 'I') P.push(part('mallet', .15, maybe(c, 2, 12, .6, 1, 2)));
    if (pass && sec === 'A' && i === 7) P.push(part('mallet', .10, shift(broken(c.slice(-1), '0 1 2 3', .5), 12))); void bar; return P;
  }
});
// The same tune out on the water: slower, lower, with more air round it. The piano leaves drops where the brushes were, a clarinet takes the tune down into its low notes, and voices hum a long way off.
// When you hurry the bass wakes up and a hand drum joins in
const SLOW = { I: { chords: 'Am9 | Fmaj7 | Dm9 | E7sus E7' }, A: { chords: 'Fmaj7 | Em7 | Dm9 | Am9 | Fmaj7 | G6 | Em7 A7 | Dm9 E7', tune: `-q a3e c4e e4q. d4e | b3h -q g3e a3e | c4q. a3e f4q e4q | e4h. -q | -q a3e c4e g4q. e4e | d4h -q b3e d4e | e4q. g3e c#4q. e4e | f4q e4e d4e b3h` }, B: { chords: 'Am9 | Em7 | Fmaj7 | C6 | Dm9 | Am9 | Bm7b5 | E7sus E7', tune: `a4h. -q | g4q. e4e b3h | -q c4e e4e a4h | g4w | -e f4e a4e c5e a4h | e4h. -q | d4q. f4e a4q b4q | g#4h -h` }, D: { chords: 'Dm9 | Am9 | Fmaj7 | Em7 | Dm9 | Am9 | Bm7b5 | E7' } };
export const CANAL = level => score({
  bpm: 60, beats: 4, swing: .12, form: 'I A B D A B', mid: 57, bass: 36, n: 3, level, parts: SLOW,
  band({ sec, i, pass, c, next, mel, h }) {
    const P = [part('bass', .24 + .06 * h, line(c, next, h > .5 ? [[0, 0, 1.4], [1.5, 5, .4, .7], [2, 0, 1.3, .9], [3.5, 'n', .4, .7]] : [[0, 0, 3.0], [3, 5, .9, .55]])), part('keys', .11, chords(c, i % 2 ? [[.5, 2.6, .8]] : [[0, 1.9], [2.5, 1.3, .6]])), part('hum', .06, held(c))];
    P.push(part('glass', .085, maybe(c, 3, 24, .45, .5, 2))); if (sec === 'A') P.push(part('clarinet', .25, lean(mel)), part('mallet', .10, shift(under(mel, c), 0))); if (sec === 'B') P.push(part('mallet', .24, lean(mel)), part('strings', .07, held(c))); if (sec === 'D') P.push(part('keys', .15, [...maybe(c, 4, 12, .6, .5, 1)], .1), part('choir', .05, held(c)));
    if (sec !== 'I') P.push(hits('sweep', .06, [0, 2])); if (h > .35) P.push(hits('claydrum', .12 + .08 * h, [0, [1.75, .5], [2.5, .8]]), hits('seeds', .05 + .04 * h, [[.5, .6], 1.5, [2.5, .6], 3.5])); if (h > .7) P.push(hits('rim', .06, [1, 3])); if (pass && sec === 'A' && i === 7) P.push(part('glass', .08, broken(c.slice(-1), '0 1 2 3', .5))); return P;
  }
});
// Nothing left but a lamp: a few low notes, a hum, and drops
export const UNLIT = level => score({
  bpm: 50, beats: 4, form: 'I A', mid: 55, bass: 36, n: 3, level, parts: { I: { chords: 'Am9 | Am9 | Fmaj7 | Fmaj7 | Dm9 | Dm9 | E7sus | E7' }, A: { chords: 'Am9 | Em7 | Fmaj7 | C6 | Dm9 | Am9 | Bm7b5 | E7sus | Am9 | Em7 | Fmaj7 | C6 | Dm9 | Am9 | E7sus | E7', tune: `a3h c4h | b3w | -h a3q c4q | g3w | f3h a3h | e3w | -q d4q b3h | b3w | -q e4q c4h | b3w | -h c4q e4q | e4w | d4h. a3q | c4w | b3h. a3q | g#3w` } },
  band({ sec, i, c, next, mel }) { const P = [part('hum', .08, held(c)), part('glass', .10, maybe(c, 2, 24, .5, 1, 3))]; if (i % 2 === 0) P.push(part('bass', .20, line(c, next, [[0, 0, 3.8]]))); if (sec === 'A') P.push(part('felt', .22, mel)); return P; }
});
