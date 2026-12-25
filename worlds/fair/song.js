// The music of the fair, written for it: "The Long Goose Waltz", for a fairground organ in five voices. Asleep, only a music box turns it over; every pipe that comes home adds a voice.
import { score, part, lean, under, broken, chords, line, hits, held, shift } from '../../engine/audio/score.js';
export const ORGANTUNE = (W, at) => score({ bpm: 156, beats: 3, form: 'I A A B A C B A', mid: 64, bass: 43, n: 3, at, near: 13, parts: {
  I: { chords: 'G | D7 | G | D7' },
  A: { chords: 'G | G | C | G | Am | D7 | G | D7 | G | G7 | C | Cm | G | D7 | G | G', tune: `d5q b4q g4q | b4h d5q | e5q c5q g4q | d5h. | c5q a4q e5q | f#4q a4q c5q | b4h d5q | a4h. | d5q b4q g4q | b4q d5q f5q | e5h g5q | eb5h c5q | d5q g5q b4q | a4q c5q f#4q | g4h. | -h.` },
  B: { chords: 'Em | Bm | C | G | Am | Em | A7 | D7 | Em | Bm | C | G | Am | D7 | G | D7', tune: `g5h f#5e e5e | d5h b4q | c5q e5q g5q | d5h. | e5h c5q | b4q e5q g5q | c#5q e5q a5q | f#5h. | g5h f#5e e5e | d5h f#5q | e5q g5q c5q | b4h d5q | c5q d5q e5q | f#5q e5q d5q | g5h. | -q a4q c5q` },
  C: { chords: 'C | C | G | G | D7 | D7 | G | G7 | C | Cm | G | Em | A7 | D7 | G | D7', tune: `e5e g5e c6q g5q | e5h g5q | d5e g5e b5q g5q | d5h. | c5e d5e f#5q a5q | f#5h c5q | b4e d5e g5q d5q | f5h. | e5e g5e c6q g5q | eb5h g5q | d5q g5q b5q | g5h e5q | c#5q e5q g5q | f#5q a4q c5q | g4h. | -h.` }
}, band({ sec, i, pass, c, next, mel }) {
  const n = W.voices ?? 0, full = n > 4, P = []; // 0 only the box; 1 + bass and beat, 2 + chords, 3 + the tune on reeds, 4 + a second voice, 5 + bells, brass and drums
  if (sec === 'I') { P.push(part('musicbox', .12, broken(c, '0 1 2', 1, 1))); } else P.push(part('musicbox', n > 2 ? .07 : .15, lean(shift(mel, n > 2 ? 12 : 0))));
  if (n > 0) P.push(part('tuba', .15, line(c, next, [[0, i % 2 ? 5 : 0, .9]]))); if (n > 1) P.push(part('accordion', .085, chords(c, [[1, .42, .9], [2, .42, .75]]))); if (n > 2 && sec !== 'I') P.push(part('reed', .17, lean(mel)), part('flute', .10, lean(shift(mel, 12)))); if (n > 3 && sec !== 'I') P.push(part('clarinet', .10, shift(under(mel, c), sec === 'B' ? 0 : -12)));
  if (full) { P.push(hits('kick', .13, [0]), hits('snare', .045, [1, 2]), part('bell', .06, [[0, c[0].up[2] + 12, 1]])); if (sec === 'C' || pass > 1) P.push(part('brass', .12, held(c, 0, 0)), hits('ride', .04, [0, 1, 2])); if (i % 8 === 7) P.push(hits('snare', .07, [1, 1.5, 2, 2.5])); } return P; } });
