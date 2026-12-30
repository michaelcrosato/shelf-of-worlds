// "Short putts": a small tune for plucked strings and brushes, written for this table. It leaves gaps on purpose, for the click and the cup. A clarinet has the middle, a thumb piano the quiet part, and when somebody plays
// against the clock the bass begins to walk. "All the way down" is the same tune at a run, with a music box and bells, for the tenth hole.
import { score, part, lean, under, broken, chords, line, hits, shift } from '../../engine/audio/score.js';
const PARTS = {
  I: { chords: 'F | C7' },
  A: { chords: 'F | Dm7 | Gm7 | C7 | F | Am7 D7 | Gm7 C7 | F', tune: `c5e a4e -q f5q. e5e | d5q a4q -h | d5e bb4e -q g5q. f5e | e5h. -q | c5e f5e a5q g5e f5e c5q | e5q. c5e d5q f#5q | g5e f5e d5e bb4e c5q e5q | f5h. -q` },
  B: { chords: 'Bb | C/Bb | Am7 | Dm7 | Gm7 | C7 | F | C7sus', tune: `d5q f5e g5e a5h | g5q e5q c5h | c5q e5e g5e a5q. g5e | f5h. -q | bb4e d5e f5e a5e g5q f5q | e5q g5q c5h | a5q. g5e f5q e5q | g5h. -q` },
  C: { chords: 'Dm | Am | Bb | F/A | Gm7 | Dm | Bb C | C7', tune: `f5h. e5q | c5w | d5h. f5q | c5w | bb4h d5h | a4w | d5h e5h | g5h. -q` }
};
export const PUTTS = level => score({ bpm: 92, beats: 4, swing: .14, form: 'I A B A C B', mid: 62, bass: 41, n: 3, level, parts: PARTS, band({ sec, i, pass, c, next, mel, h }) {
  const P = [], quiet = sec === 'C'; P.push(quiet ? part('kalimba', .15, broken(c, '0 1 2 x 3 2 1 x', .5, 1.8)) : part('nylon', .13, broken(c, 'x 1 2 x x 2 1 x', .5, 1.2)), part('bass', .15, line(c, next, h > .55 ? [[0, 0, .9], [1, 3, .9], [2, 5, .9], [3, 5, .9, .8]] : [[0, 0, 1.6], ...(i % 2 ? [[2.5, 5, 1.2, .7]] : [])])));
  if (sec === 'A') P.push(part('pluck', .26, lean(mel))); if (sec === 'A' && pass) P.push(part('flute', .09, under(mel, c))); if (sec === 'B') P.push(part('clarinet', .20, lean(mel)), part('pluck', .10, chords(c, [[1, .4], [3, .4]]))); if (quiet) P.push(part('nylon', .17, lean(mel)));
  if (!quiet) P.push(hits('sweep', .06, [0, 2]), hits('brush', .07, h > .5 ? [1, 3, 3.5] : [1, 3])); if (h > .6) P.push(hits('shaker', .05, [0, .5, 1, 1.5, 2, 2.5, 3, 3.5])); return P; } });
export const DOWN = score({ bpm: 138, beats: 4, form: 'A B A C A B C', mid: 64, bass: 41, n: 3, parts: PARTS, band({ sec, i, pass, c, next, mel, bar }) {
  const P = [part('nylon', .12, broken(c, '0 2 1 2 3 2 1 2', .5, 1)), part('bass', .19, line(c, next, [[0, 0, .9], [2, 5, .9]])), part('musicbox', .24, shift(lean(mel), 12)), hits('brush', .09, [1, 3]), hits('shaker', .05, [0, .5, 1, 1.5, 2, 2.5, 3, 3.5])]; if (bar >= 8) P.push(part('clarinet', .14, sec === 'B' ? mel : under(mel, c)), part('pluck', .10, chords(c, [[.5, .3], [1.5, .3], [2.5, .3], [3.5, .3]]))); if (bar >= 16) P.push(part('flute', .13, mel), i % 2 === 0 && part('bell', .08, [[0, c[0].up[2] + 24, 2]])); void pass; return P; } });
