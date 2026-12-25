// "First light": one long tune for the air. On the ground a harp and a flute play it; when you fly the strings and the horn take it up, and the drums come in with the speed.
// "All the bells" is the same tune when every letter has come home, a step higher, with voices and bells.
import { score, part, lean, under, broken, line, hits, held, shift, maybe } from '../../engine/audio/score.js';
const PARTS = {
  I: { chords: 'D | G/D | D | A7sus' },
  A: { chords: 'D | A/C# | Bm7 | G | D/F# | G | Em7 | A | D | A/C# | Bm7 | G | Em7 | A7 | D | D', tune: `f#5h a5q | e5h. | d5q e5q f#5q | b4h. | a4q d5q f#5q | g5h f#5q | e5q. f#5e g5q | a5h. | a5h d6q | c#6h a5q | b5q a5q f#5q | g5h. | e5q g5q b5q | a5q. g5e e5q | d5h. | -h.` },
  B: { chords: 'G | D/F# | Em7 | D | G | D/F# | E7 | A | Bm | F#m | G | D | Em7 | F#m7 | G | A7sus', tune: `b5h. | a5q f#5q d5q | g5h e5q | f#5h. | b5q c#6q d6q | a5h f#5q | g#5q. f#5e e5q | a5h. | d6h c#6q | a5h. | b5q. a5e g5q | f#5h d5q | e5q. g5e b5q | a5h c#5q | d5q. e5e g5q | e5h.` },
  C: { chords: 'Bbmaj7 | F/A | Gm7 | D | Bbmaj7 | C | A7sus | A7', tune: `d5h. | c5h f5q | bb4h d5q | a4h. | f5h d5q | g5h e5q | d5h e5q | c#5h.` }
};
export const AIR = level => score({ bpm: 112, beats: 3, form: 'I A B C A B', mid: 62, bass: 44, n: 3, level, parts: PARTS, band({ sec, i, pass, c, next, mel, h }) {
  const fly = h > .42, P = [part('harp', .185, broken(c, ['0 1 2 3 4 3', '0 2 1 3 2 4'][i % 2], .5, 2.6)), part('bass', .17 + .05 * h, line(c, next, fly ? [[0, 0, 1.4], [2, 5, .9, .75]] : [[0, 0, 2.6]]))]; if (sec !== 'I') P.push(part(sec === 'C' ? 'clarinet' : 'flute', fly ? .24 : .28, lean(mel)));
  if (fly || sec === 'C') P.push(part('strings', .05 + .07 * h, held(c, 0, .3))); if (fly && sec === 'B') P.push(part('horn', .10 + .12 * h, shift(mel, -12))); if (fly && sec === 'A' && pass) P.push(part('horn', .14, shift(under(mel, c), 0))); if (sec === 'I') P.push(part('glass', .10, maybe(c, 2, 12, .5, 1, 2)));
  if (h > .55) P.push(part('tom', .09 + .08 * h, (i % 4 === 3 ? [[0, 45], [1, 45], [1.5, 50], [2, 50], [2.5, 55]] : [[0, 43], [2, 48]]).map(([b, n]) => [b, n, .3])), hits('shaker', .05 + .04 * h, [[0, 1], [.5, .5], [1, .8], [1.5, .5], [2, .9], [2.5, .5]])); if (h > .85) P.push(part('nylon', .10, broken(c, '0 1 2 1 3 2', .25, 1.6, 12))); return P; } });
export const HOME = level => score({ bpm: 104, beats: 3, up: 2, form: 'I A B A B C', mid: 62, bass: 44, n: 3, level, parts: PARTS, band({ sec, i, pass, c, next, mel, h }) {
  const P = [part('harp', .15, broken(c, '0 1 2 3 4 5', .5, 2.6)), part('strings', .10, held(c, 0, .3)), part('bass', .22, line(c, next, [[0, 0, 1.6], [2, 5, .9, .7]]))]; if (sec === 'A') P.push(part(pass ? 'choir' : 'flute', .26, shift(lean(mel), pass ? -12 : 0)), part('horn', .14, shift(under(mel, c), pass ? 0 : -12))); if (sec === 'B') P.push(part('strings', .24, lean(mel)), part('horn', .20, shift(mel, -12)), part('hum', .12, held(c))); if (sec === 'C') P.push(part('hum', .22, shift(mel, -12)), part('flute', .12, maybe(c, 3, 12, .6, .5, 1)));
  P.push(part('bell', sec === 'I' ? .13 : .075, i % 2 ? broken(c, 'x x 2 x 3 x', .5, 3, 12) : [[0, c[0].up[0] + 24, 3]])); if (h > .4 || sec === 'B') P.push(part('tom', .11, [[0, 43, .3], [2, 48, .3, .7]])); return P; } });
void hits;
