// Two tunes for a hot afternoon. "Long grass": guitar, flute and an upright bass, always there. "Bandstand strut": the band's own piece in an old ragtime step, written
// for this park: three strains, each with its own turn, for cornet, clarinet, tuba, squeezebox and drums.
import { score, part, lean, under, broken, chords, line, hits, held, shift, maybe } from '../../engine/audio/score.js';
export const SOFT = level => score({
  bpm: 94, beats: 4, form: 'I A A B C A B', mid: 62, bass: 42, n: 3, level, parts: {
    I: { chords: 'G | Cmaj7 | G | D7sus' },
    A: { chords: 'G | Em7 | Cmaj7 | D7sus D7 | G | Bm7 | Cmaj7 D | G', tune: `b4q. d5e g5q f#5e e5e | d5q. b4e e5h | -e c5e e5e g5e f#5q. e5e | d5h. -q | b4q. d5e g5q a5q | f#5q. d5e b4h | c5q e5q d5e c5e a4q | g4h. -q`, more: { two: `b4q. d5e g5q a5e b5e | d6q. b5e g5h | -e e5e g5e b5e a5q. g5e | f#5h a5h | b5q. a5e g5q d5q | f#5q. a5e b5h | c6q b5e a5e f#5q a5q | g5h. -q` } },
    B: { chords: 'Em7 | Bm7 | Cmaj7 | G/B | Am7 | D7 | Bm7 E7 | Am7 D7', tune: `g5q. f#5e e5q b4q | d5h -e b4e d5e f#5e | e5q. g5e b5q a5e g5e | d5h. -q | c5q. e5e a5q g5q | f#5q. e5e d5q c5q | d5q. f#5e e5q g#4q | a4q c5q f#4q a4q` },
    C: { chords: 'Cmaj7 | G/B | Am7 | G | Fmaj7 | C/E | D7sus | D7', tune: `e4h g4q. b4e | d4h -h | c4q. e4e a4h | g4h -q b3q | c4q. e4e a4q c5q | g4h -h | a4q. g4e a4q d5q | c5h f#4h` }
  },
  band({ sec, i, pass, c, next, mel, more, h }) {
    const P = [part('nylon', sec === 'C' || sec === 'I' ? .20 : .16, broken(c, ['0 2 1 2 3 2 1 2', '0 1 2 3 2 1 2 1'][i % 2], .5, 2))]; P.push(part('bass', .21 + .05 * h, line(c, next, h > .5 ? [[0, 0, .9], [1.5, 0, .45, .7], [2, 5, .9], [3.5, 'n', .45, .7]] : [[0, 0, 1.8], [2, c.length > 1 ? 0 : 5, 1.7, .85]])));
    if (h > .25) P.push(hits('shaker', .05 + .07 * h, [[0, 1], [.5, .6], [1, .9], [1.5, .6], [2, 1], [2.5, .6], [3, .9], [3.5, .6]])); if (h > .5) P.push(hits('brush', .08 + .05 * h, [1, 3]), hits('kick', .15, [0, [2.5, .6]])); if (h > .7) P.push(part('nylon', .09, chords(c, [[.5, .3], [1.5, .3], [2.5, .3], [3.5, .3]], 12), .3));
    if (sec === 'A' && pass % 3 < 2) P.push(part('flute', .29, lean(pass === 1 ? more.two : mel))); if (sec === 'A' && pass === 2) P.push(part('clarinet', .26, lean(mel)), part('flute', .10, broken(c, 'x x 3 x x 4 x x', .5, 1.4, 12)));
    if (sec === 'B') P.push(part(pass ? 'flute' : 'clarinet', .28, lean(mel)), part('strings', .055 + .03 * h, held(c))); if (sec === 'B' && pass) P.push(part('clarinet', .13, under(mel, c)));
    if (sec === 'C') P.push(part('clarinet', .25, mel), part('harp', .10, maybe(c, 3, 24, .5, .5, 1.5))); return P;
  }
});
// ---- the band. Two beats to a bar
const STRUT = score({
  bpm: 81, beats: 2, form: 'I A A B B A C C B', mid: 65, bass: 41, n: 3, parts: {
    I: { chords: 'F | D7 | G7 C7 | F', tune: `f5e. c5s a4e f5e | f#5e. d5s a4e f#5e | g5e f5s d5s e5e c5e | f5e -e -q` },
    A: { chords: 'F | F | C7 | C7 | C7 | C7 | F | F | F | F7 | Bb | Bbm | F/C | D7 | G7 C7 | F', tune: `c5s d5s c5e a4s c5e. | f5e e5s d5s c5q | bb4s c5s bb4e g4s bb4e. | e5e d5s c#5s c5q | g4s a4s bb4s b4s c5e e5e | g5e. e5s d5e c5e | a4s c5e a4s c5q | -e c5s c#5s d5e c5e | c5s d5s c5e a4s c5e. | f5e eb5s d5s eb5q | d5s f5e d5s bb4e d5e | db5s f5e db5s bb4q | c5e a4s c5s f5e a5e | f#5e. a5s d5q | g5s f5s d5s b4s c5e e5e | f5q -q` },
    B: { chords: 'Bb | Bb | F | F | C7 | C7 | F | F7 | Bb | Bb | F | D7 | G7 | C7 | F | F', tune: `d5q f5e d5e | bb5e. a5s g5e f5e | a5q c5q | -e c5e f5e a5e | g5q e5e g5e | bb5e. a5s g5e e5e | f5q a5q | eb5e c5e a4e -e | d5e d5s eb5s f5e g5e | bb5e. g5s d5q | c5e f5s g5s a5e f5e | f#5e a5s f#5s d5q | g5e b4s d5s g5e f5e | e5s g5e e5s c5e bb4e | a4e c5s f5s a5e c5e | f5q -q` },
    C: { chords: 'Bb | Bb/D | Eb | Eb | F7 | F7 | Bb | Bb | Gm | Gm | Cm | Cm | F7 | F7 | Bb F7 | Bb', tune: `f5q. d5e | bb4q d5e f5e | g5q. eb5e | g4h | a4q c5e eb5e | g5q f5e eb5e | d5q. f5e | bb4h | bb5q. a5e | g5q d5q | eb5q. g5e | c5h | f5e eb5e c5e a4e | c5e eb5e g5e f5e | d5e bb4e a4e c5e | bb4q -q` }
  },
  band({ sec, i, of, pass, c, next, mel }) {
    const two = c.length > 1, end = i === of - 1, P = [part('tuba', .30, line(c, next, end ? [[0, 0, .4], [1, 0, .3]] : [[0, 0, .42], [1, two ? 0 : 5, .42, .9]]))]; if (!end) P.push(part('accordion', sec === 'C' ? .10 : .125, chords(c, [[.5, .22], [1.5, .22]])));
    P.push(hits('kick', .15, end ? [0, 1] : [0, [1, .8]])); P.push(sec === 'C' ? hits('brush', .13, [.5, 1.5]) : hits('snare', .11, end ? [0, 1] : i % 4 === 3 ? [.5, [1, .6], [1.25, .7], 1.5, [1.75, .7]] : [.5, [1.25, .5], 1.5]));
    if (sec === 'C') P.push(part('clarinet', .30, lean(mel)), part(pass ? 'brass' : 'flute', .10, pass ? under(mel, c) : broken(c, 'x 3 x 4', .5, .8, 12))); else P.push(part('brass', .28, lean(mel.map(([b, n, l]) => [b, n, l * .9]))), part('clarinet', sec === 'B' ? .16 : .12, under(mel, c)), part('flute', sec === 'B' || pass % 2 ? .08 : 0, shift(mel, 12)));
    if (sec === 'B') P.push(hits('hat', .08, [0, .5, 1, 1.5])); return P;
  }
});
export const RAG = { ...STRUT, near: 11 };
void maybe;
