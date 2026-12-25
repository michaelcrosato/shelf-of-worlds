// "Dust behind": a picked steel string over a train beat, for a small loud car on a long road. Standing still there is one guitar; the faster you go, the more of the band is there,
// and flat out they play it an octave up. The second strain belongs to the harmonica.
import { score, part, lean, under, broken, chords, line, hits, shift, held, maybe } from '../../engine/audio/score.js';
export const TUNE = level => score({ bpm: 126, beats: 4, form: 'I A A B D A C B', mid: 59, bass: 42, n: 3, level, parts: {
  I: { chords: 'Em | Em | A | Em' },
  A: { chords: 'Em | Em | A | Em | G | D | A | Em', tune: `b4e a4e g4e e4e g4q a4q | b4h -e a4e g4q | a4e c#5e e5q d5e c#5e a4q | b4q. g4e e4h | g4e b4e d5q. b4e d5q | a4q. f#4e d4h | a4e b4e c#5e e5e a4q c#5q | e4h. -q` },
  B: { chords: 'C | G | D | Em | C | G | B7 | B7', tune: `g5q. e5e c5q e5q | d5h b4h | a4q. d5e f#5q a5q | g5q f#5e e5e b4h | e5q. g5e c6q b5q | a5e g5e d5q b4h | f#5q. d#5e b4q d#5q | f#5h a5h` },
  C: { chords: 'Em | Em | C | D | Em | Em | A | B7', tune: `-h e4q g4q | b4h. a4q | g4q. e4e c4h | f#4q. a4e d5h | -h e4q g4q | b4h. d5q | c#5q. a4e e5h | d#5h b4h` },
  D: { chords: 'Em | G | D | A | Em | G | D | B7', tune: `b4e e5e e5q d5e b4e d5q | b4q. a4e g4h | f#4e a4e d5q a4e d5e f#5q | e5q. c#5e a4h | b4e e5e e5q g5e e5e d5q | b4q. d5e g5h | f#5e d5e a4q f#5e e5e d5q | d#5h. b4q` }
}, band({ sec, i, pass, c, next, mel, h }) {
  // thumb on the beat, fingers between
  const P = [part('twang', .15, line(c, next, [[0, 0, .9], [1, 5, .9, .85], [2, 0, .9], [3, 5, .9, .85]]), -.1), part('pluck', .12 + .03 * h, broken(c, h > .35 ? 'x 1 x 2 x 3 x 2' : 'x 2 x 1 x 3 x x', .5, 1.4))];
  if (sec !== 'I' && !(sec === 'B')) P.push(part('twang', sec === 'C' ? .27 : .28, lean(mel), .14)); if (sec === 'B') P.push(part('harmonica', .24, lean(mel)), pass && part('twang', .12, shift(under(mel, c), -12), .14)); if ((sec === 'A' || sec === 'D') && h > .72) P.push(part('twang', .12, shift(mel, 12), .3)); if (sec === 'I') P.push(part('twang', .13, maybe(c, 3, 12, .5, .5, .8), .2));
  if (h > .10) P.push(part('bass', .20 + .06 * h, line(c, next, h > .5 ? [[0, 0, .9], [1, 5, .9, .8], [2, 0, .9], [3, 5, .45, .8], [3.5, 'n', .45, .8]] : [[0, 0, 1.8], [2, 5, 1.8, .85]])));
  if (h > .2) P.push(hits('brush', .07 + .08 * h, Array.from({ length: 16 }, (_, j) => [j / 4, j % 4 === 2 ? 1 : j % 2 ? .28 : .5]).filter((_, j) => h > .4 || j % 2 === 0))); if (h > .42) P.push(hits('kick', .17 + .05 * h, h > .75 ? [0, 2, [2.5, .7]] : [0, 2]), hits('snare', .07 + .07 * h, i % 8 === 7 ? [1, 3, [3.25, .6], 3.5, [3.75, .8]] : [1, 3]));
  if (h > .8) P.push(hits('hat', .05, [.5, 1.5, 2.5, 3.5]), part('nylon', .10, chords(c, [[.5, .2], [1.5, .2], [2.5, .2], [3.5, .2]], 12), .3)); if (sec === 'C') P.push(part('strings', .06, held(c)), h > .3 && hits('clap', .06, [1, 3])); return P; } });
void hits;
