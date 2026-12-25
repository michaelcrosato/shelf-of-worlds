// The music of the roofs. "Eaves": it is there according to how well you move: a pad and a bell when you stand still, then the bass, a hat, a plucked figure, drums, and the
// horns with the tune when the chain runs hot. "Last light" is what the player on the west roof turns over; the roof party has a number of its own; and the box plays a small round.
import { score, part, lean, under, broken, chords, line, hits, held, maybe, shift } from '../../engine/audio/score.js';
const { max, min } = Math;
export const groove = level => score({ bpm: 104, beats: 4, swing: .07, form: 'A A B A C A B C', mid: 62, bass: 40, n: 4, level: () => max(0, min(1, level())), parts: {
  A: { chords: 'Dm9 | Dm9 | G9 | G9 | Bbmaj7 | C6 | Am7 | A7sus A7', tune: `a5q. g5e f5e d5e -q | -h e5e f5e a5q | b5q. a5e g5e d5e -q | -h f5e g5e b5q | d6q. c6e a5e f5e a5q | g5h. e5q | e5q. g5e c6e b5e g5q | a5h. -q` },
  B: { chords: 'Fmaj7 | Em7 | Dm9 | Dm9 | Fmaj7 | G6 | Bbmaj7 | A7', tune: `c6q. a5e g5e a5e c6q | b5h g5h | a5h. -q | -h d5e e5e g5q | a5q. c6e e6q c6q | d6q. b5e g5h | f5q. a5e d6q c6q | c#6h a5h` },
  C: { chords: 'Dm9 | Bbmaj7 | Gm9 | A7sus | Dm9 | Bbmaj7 | C6 | C6', tune: `-w | d5q. f5e a5h | bb5q. a5e f5h | e5h. -q | -w | d5q. f5e a5q d6q | g5w | -w` }
}, band({ sec, i, pass, c, next, mel, h: k }) {
  const P = [part('pad', .11, held(c, 0, .3))]; if (k < .34) P.push(part('bell', .09, maybe(c, 2, 12, .6, .5, 1.5))); if (k > .10) P.push(part('bass', .20 + .06 * k, line(c, next, k > .5 ? [[0, 0, .6], [.75, 0, .3, .7], [1.5, 5, .5, .9], [2, c.length > 1 ? 0 : 8, .7], [3.5, 'n', .4, .8]] : [[0, 0, .7], [1.5, 5, .5, .8], [2, 0, 1.3]])));
  if (k > .18) P.push(hits('hat', .05 + .06 * k, k > .5 ? [[0, .5], .5, [1, .5], 1.5, [1.75, .5], [2, .5], 2.5, [3, .5], 3.5, [3.75, .6]] : [.5, 1.5, 2.5, 3.5])); if (k > .28) P.push(part('pluck', .09 + .07 * k, broken(c, i % 2 ? '3 2 x 1 2 x 4 3' : '1 x 2 3 x 4 3 2', .5, .9, 12)));
  if (k > .42) P.push(hits('kick', .20 + .06 * k, i % 2 ? [0, [.75, .7], 2.5] : [0, [1.75, .7], 2.5]), hits(k > .7 ? 'snare' : 'rim', .10 + .04 * k, i % 8 === 7 ? [1, 3, [3.5, .7], [3.75, .8]] : [1, 3]));
  if (k > .60 || pass % 3 === 2 && k > .3) P.push(part(sec === 'C' ? 'sax' : 'brass', .15 + .11 * k, lean(mel))); else if (k > .2 && sec !== 'A') P.push(part('mallet', .16, lean(mel))); if (k > .80) P.push(part('sax', .12, under(mel, c)), part('strings', .07, held(c, 12)), hits('clap', .06, [1, 3])); return P; } });
export const HORN = at => score({ bpm: 72, beats: 4, swing: .12, at, near: 11, form: 'A B A C B', mid: 60, bass: 41, n: 3, parts: {
  A: { chords: 'Dm9 | G9 | Dm9 | Am7 | Bbmaj7 | Gm9 | A7sus | A7', tune: `-h a4q c5q | d5h. b4e a4e | f4q. e4e d4h | -q e4q g4q a4q | d5q. c5e a4h | bb4q. a4e g4q d4q | e4h. -q | -e c#4e e4e g4e bb4q a4q` },
  B: { chords: 'Fmaj7 | Em7b5 A7 | Dm9 | G9 | Gm9 | C7sus | Fmaj7 | A7', tune: `c5q. a4e e5h | d5q bb4q c#5q. a4e | f5h. -q | -q b4q d5q f5q | d5q. bb4e g4h | f4q g4q bb4q d5q | c5h. -q | -h a4e g4e e4q` },
  C: { chords: 'Bbmaj7 | C6 | Am7 | Dm9 | Gm9 | Gm9 | A7sus | A7', tune: `f5h. d5q | e5q. c5e g4h | c5q. b4e a4h | -w | bb4q. c5e d5q a4q | bb4h. -q | d5q. c5e a4q g4q | c#5h. -q` }
}, band({ i, c, mel }) { return [part('sax', .36, lean(mel)), part('pad', .10, held(c, 0, .3)), i % 4 === 3 && part('keys', .10, chords(c, [[2, 1.5]]))]; } });
export const PARTY = at => score({ bpm: 118, beats: 4, swing: .05, at, near: 10, form: 'A A B A C B', mid: 62, bass: 41, n: 3, parts: {
  A: { chords: 'Dm7 | Dm7 | G9 | G9 | Bbmaj7 | Bbmaj7 | C6 | A7', tune: `d5e -e f5e d5e -e a5q g5e | -h f5e g5e a5q | b5e -e a5e g5e -e d5q. | -w | bb5e -e a5e f5e -e d5q. | -h f5e a5e c6q | g5e -e a5e g5e -e e5q. | c#5e e5e g5e a5e -h` },
  B: { chords: 'Fmaj7 | Fmaj7 | Em7 | Em7 | Dm7 | Dm7 | Bbmaj7 | C6', tune: `a5h c6h | ~c6q a5q g5q a5q | b5h. g5q | e5h -h | f5h a5h | ~a5q f5q e5q f5q | d5h. f5q | g5h e5h` },
  C: { chords: 'Dm7 | Dm7 | Dm7 | Dm7 | G9 | G9 | A7 | A7' }
}, band({ sec, i, c, next, mel }) { return [hits('kick', .22, [0, 1, 2, 3]), hits('hat', .12, [.5, 1.5, 2.5, 3.5]), hits('clap', .11, [1, 3]), hits('shaker', .05, [0, .25, .5, .75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75].map((b, j) => [b, j % 2 ? .5 : 1])), part('bass', .27, line(c, next, [[0, 0, .4], [.75, 0, .3, .8], [1.5, 5, .4, .9], [2.5, 8, .4, .85], [3.25, 'n', .3, .8]])), part('keys', .13, chords(c, [[.5, .3], [2, .3], [2.75, .3, .8]])), mel.length && part('brass', .22, lean(mel)), sec === 'C' && part('keys', .19, maybe(c, 7, 12, .7, .5, .5), .2), i % 8 === 7 && hits('snare', .10, [3, 3.25, 3.5, 3.75])]; } });
// the music box in the third parcel's paper
export const BOX = score({ bpm: 84, beats: 3, form: 'A B A C', mid: 67, bass: 57, n: 3, parts: {
  A: { chords: 'Dm | C | Bb | A | Dm | F | Gm | A', tune: `a5q d6q c6q | g5h e5q | f5q bb5q a5q | e5h. | f5q a5q d6q | c6h a5q | bb5q g5q d5q | c#5h e5q` }, B: { chords: 'F | C | Gm | Dm | Bb | F | Em7b5 | A', tune: `c6q a5q f5q | e5h g5q | bb5q a5q g5q | f5h. | d6q bb5q f5q | c6h a5q | g5q e5q bb5q | a5h.` }, C: { chords: 'Bb | C | Dm | Dm | Gm | A | Dm | Dm', tune: `d5q f5q bb5q | g5h c6q | a5h. | -h. | bb5q g5q d6q | c#6h e5q | d5h. | -h.` }
}, band({ c, mel }) { return [part('musicbox', .30, mel), part('musicbox', .12, broken(c, '0 1 2', 1, 1.5))]; } });
void shift;
