// The music of the last evening. "One more go" is a dusty drum and a bass to nod to; how much of it there is follows the chain you are in. "The light goes" is for the long line together,
// and "Full to the brim" for the morning after. All of it written here.
import { score, part, lean, under, broken, chords, line, hits, held, maybe } from '../../engine/audio/score.js';
const { max, min } = Math;
export const TUNE = level => score({ bpm: 88, beats: 4, swing: .16, form: 'I A A B A C B A C', mid: 61, bass: 38, n: 4, level: () => max(0, min(1, level())), parts: {
  I: { chords: 'Gm9 | Gm9 | Ebmaj7 | F6' },
  A: { chords: 'Gm9 | C9 | Ebmaj7 | Dm7 | Gm9 | C9 | Am7b5 | D7', tune: `-q bb4e c5e d5q. f5e | e5q. d5e c5q -q | -q g4e bb4e d5q. c5e | a4h. -q | -q bb4e c5e d5q g5q | e5q. g5e f5e e5e c5q | c5q. eb5e d5e c5e a4q | f#4q a4q c5q -q` },
  B: { chords: 'Ebmaj7 | F6 | Dm7 | Gm9 | Ebmaj7 | F6 | Bbmaj7 | D7', tune: `g5q. f5e d5q bb4q | c5q. d5e a4h | -q a4e c5e f5q. e5e | d5h bb4h | g5q. f5e d5q g5q | a5q. g5e f5q c5q | d5h. f5q | f#5h a4h` },
  C: { chords: 'Cm9 | Cm9 | Gm9 | Gm9 | Cm9 | F7 | Bbmaj7 | D7', tune: `-h eb5e d5e c5q | g5q. eb5e c5h | -h d5e c5e bb4q | d5q. bb4e g4h | -h eb5e f5e g5q | a5q. g5e eb5q c5q | d5h. -q | c5q a4q f#4q -q` }
}, band({ sec, i, pass, c, next, mel, h: k }) {
  // dust: a brush that never quite stops, and an electric piano with the lid half down
  const P = [part('keys', .12 + .03 * k, chords(c, i % 2 ? [[0, 1.4], [2.5, .8, .7]] : [[.5, 1.2, .8], [2, 1.6]]))]; if (sec === 'I') { P.push(hits('brush', .06, [1, 3])); return P; }
  P.push(part('bass', .22 + .05 * k, line(c, next, i % 2 ? [[0, 0, .9], [1.75, 0, .3, .7], [2.5, 5, .7, .9], [3.5, 'n', .4, .8]] : [[0, 0, 1.2], [1.5, 8, .3, .6], [2.25, 0, .5, .9], [3, 5, .7, .8]])));
  P.push(hits('kick', .16 + .08 * k, i % 4 === 3 ? [0, [1.75, .7], 2.5, [3.25, .6]] : [0, [.75, .5], [2.25, .9]]), hits(k > .55 ? 'snare' : 'rim', .10 + .05 * k, [1, 3])); P.push(hits('hat', .035 + .05 * k, k > .4 ? [[0, .6], .5, [1, .5], 1.5, [2, .6], 2.5, [2.75, .4], [3, .5], 3.5] : [.5, 1.5, 2.5, 3.5]));
  if (k > .25) P.push(part('nylon', .09 + .06 * k, broken(c, i % 2 ? 'x 2 1 x 3 x 2 1' : '1 x 3 2 x 1 x 3', .5, .7, 12))); if (k > .5 || pass % 3 === 2) P.push(part(sec === 'C' ? 'clarinet' : 'sax', .13 + .12 * k, lean(mel))); else if (sec !== 'A') P.push(part('mallet', .12, lean(mel)));
  if (k > .7) P.push(part('brass', .09 + .05 * k, under(mel, c)), hits('shaker', .05, [0, .5, 1, 1.5, 2, 2.5, 3, 3.5].map((b, j) => [b, j % 2 ? 1 : .6]))); if (k > .88) P.push(part('strings', .07, held(c, 12)), hits('clap', .07, [1, 3])); if (i % 8 === 7 && k > .3) P.push(hits('snare', .08, [[3.25, .6], [3.5, .8], [3.75, 1]])); return P; } });
export const FAREWELL = level => score({ bpm: 88, beats: 4, swing: .10, form: 'A B A C B C', mid: 62, bass: 40, n: 4, level: () => max(.35, min(1, level())), parts: {
  A: { chords: 'Bbmaj7 | F6 | Gm9 | Ebmaj7 | Bbmaj7 | F6 | Ebmaj7 | F7sus', tune: `d5q. f5e bb5h | a5q. g5e f5q c5q | d5q. g5e bb5q a5q | g5h. -q | d5q. f5e bb5q d6q | c6q. bb5e a5q f5q | g5q. f5e eb5q g5q | f5h. -q` },
  B: { chords: 'Gm9 | Dm7 | Ebmaj7 | Bbmaj7 | Gm9 | Dm7 | Cm9 | F7sus', tune: `bb5q. a5e g5q d5q | f5h. -q | g5q. f5e eb5q bb4q | d5h. -q | bb5q. c6e d6q bb5q | a5q. g5e f5q a5q | g5q. f5e eb5q d5q | c5h f5h` },
  C: { chords: 'Ebmaj7 | F6 | Dm7 | Gm9 | Ebmaj7 | F6 | Bbmaj7 | Bbmaj7', tune: `g5h bb5h | c6q. bb5e a5h | f5q. a5e d6h | bb5h. -q | g5q bb5q eb6q. d6e | c6q. a5e f5q a5q | bb5w | -w` }
}, band({ sec, i, c, next, mel, h: k }) { return [part('keys', .14, chords(c, [[0, 1.8], [2.5, 1.2, .7]])), part('strings', .06 + .05 * k, held(c, 0, .3)), part('bass', .25, line(c, next, [[0, 0, 1.3], [1.5, 5, .4, .7], [2, 0, 1], [3.5, 'n', .4, .8]])), hits('kick', .20, [0, [1.75, .6], 2.5]), hits('snare', .11, [1, 3]), hits('hat', .06, [[0, .5], .5, [1, .5], 1.5, [2, .5], 2.5, [3, .5], 3.5]), part('nylon', .10, broken(c, '0 2 1 3 2 1 2 3', .5, .8, 12)), part(sec === 'B' ? 'clarinet' : 'sax', .24, lean(mel)), (sec === 'C' || k > .7) && part('brass', .12, under(mel, c)), i % 8 === 7 && hits('snare', .09, [3, [3.25, .7], 3.5, 3.75])]; } });
export const MORNING = level => score({ bpm: 76, beats: 3, form: 'A B A C A B', mid: 65, bass: 45, n: 3, level: () => max(0, min(1, level())), parts: {
  A: { chords: 'Bb | F/A | Gm7 | Dm7 | Eb | Bb/D | Cm7 | F7', tune: `f5q bb5q a5q | c6h f5q | d5q g5q bb5q | a5h. | g5q bb5q eb6q | d6h bb5q | c6q g5q bb5q | a5h.` },
  B: { chords: 'Gm7 | C7 | Fmaj7 | Bbmaj7 | Em7b5 | A7 | Dm7 | F7', tune: `d6q bb5q g5q | e5h g5q | a5q c6q e5q | d5h. | g5q bb5q d6q | c#6h a5q | f5q a5q d6q | c6h.` },
  C: { chords: 'Eb | F | Dm7 | Gm7 | Eb | F7sus | Bb | Bb', tune: `bb5q g5q eb5q | a5q c6q f5q | a5h d5q | bb5h. | g5q bb5q c6q | eb6h c6q | d6h. | -h.` }
}, band({ i, c, next, mel }) { return [part('harp', .13, broken(c, '0 2 3 1 3 2', .5, 1.4)), part('bass', .15, line(c, next, [[0, 0, 2.6]])), part('flute', .22, mel), i % 2 && part('glass', .06, maybe(c, 3, 12, .6, .5, 1.5)), part('strings', .05, held(c, 0, .3))]; } });
