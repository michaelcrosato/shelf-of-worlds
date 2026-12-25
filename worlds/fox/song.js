// The music of the wood, written for it. One round of chords and four tunes that belong to it: a flute for spring, a guitar for summer, low strings for autumn, a glass voice for winter. You hear
// the one of the season you stand in, over a harp that says little. When all four cubs are home and night has come, the four are played together, and turn out to have been one tune all along.
import { score, part, lean, broken, line, held, maybe, hits } from '../../engine/audio/score.js';
export const SONG = (level, where, night = () => false) => score({ bpm: 74, beats: 4, form: 'I A B A C B', mid: 62, bass: 40, n: 4, level, parts: {
  I: { chords: 'Dadd9 | G6 | Dadd9 | Asus4' },
  A: { chords: 'D | A/C# | Bm7 | G | D/F# | G | Em7 | A7sus', tune: `-w | -w | -w | -w | -w | -w | -w | -w`, more: {
    spring: `-q a5q d6e c#6e a5q | e5h. -q | -q b5q d6e b5e a5q | g5h. -q | -q f#5q a5e b5e d6q | b5h a5h | g5q. f#5e e5q b4q | e5w`,
    summer: `d4q f#4q a4q. b4e | c#5h a4h | b4q d5q f#5q. e5e | d5h b4h | a4q f#4q a4q. d5e | b4h g4h | e4q g4q b4q. d5e | c#5h a4h`,
    autumn: `f#4h. e4q | e4w | d4h. f#4q | g4h b4h | a4h. f#4q | g4h. f#4q | e4h g4h | a4w`,
    winter: `-h f#6q. e6e | -w | -h d6q. f#6e | -h g6h | -h a6q. f#6e | -w | -h b5q. e6e | -h c#6h` } },
  B: { chords: 'Bm7 | F#m7 | G | D/F# | Em7 | Bm7 | G | A7sus A', tune: `-w | -w | -w | -w | -w | -w | -w | -w`, more: {
    spring: `d6q. c#6e b5q f#5q | a5h c#6h | b5q. a5e g5q b5q | a5h. -q | g5q. f#5e e5q g5q | f#5h b5h | d6q. c#6e b5q g5q | a5h. -q`,
    summer: `-q b4q d5q f#5q | e5h c#5h | d5q. b4e g4q b4q | a4h f#4h | -q e4q g4q b4q | d5h b4h | b4q. a4e g4q d5q | d5h c#5h`,
    autumn: `b3h. d4q | c#4h a3h | b3h. d4q | f#4h. -q | g4h. e4q | d4h f#4h | g4h. b4q | e4h c#4h`,
    winter: `-h b5h | -h a5q c#6q | -h d6h | -w | -h e6h | -h f#6q d6q | -h g6h | -h e6h` } },
  C: { chords: 'Gmaj7 | D/F# | Em9 | D | Gmaj7 | A7sus | Bm7 | A' }
}, band({ sec, i, c, next, more, h }) {
  const w = where(), all = night(), P = [part('harp', .15 + .04 * h, broken(c, h > .5 ? (i % 2 ? '0 2 1 3 2 4 3 5' : '0 1 2 3 4 3 2 1') : i % 2 ? '0 x x 2 x 3 x x' : '0 x 1 x 3 x x x', .5, 3)), part('bass', .15, line(c, next, [[0, 0, c.length > 1 ? 1.9 : 3.5], ...(c.length > 1 ? [[2, 0, 1.8]] : [])])), part('pad', w === 'winter' || all ? .075 : .05, held(c, 0, .4))];
  if (more?.spring) { const on = k => all || w === k, q = all ? .8 : 1; if (on('spring')) P.push(part('flute', .19 * q, lean(more.spring))); if (on('summer')) P.push(part('nylon', .24 * q, lean(more.summer))); if (on('autumn')) P.push(part('strings', .20 * q, lean(more.autumn))); if (on('winter')) P.push(part('glass', .19 * q, lean(more.winter))); }
  if (sec === 'C') P.push(part('mallet', .12, maybe(c, 2, 12, .55, .5, 2))); if (h > .6) P.push(hits('shaker', .05, [0, [.5, .6], 1, [1.5, .6], 2, [2.5, .6], 3, [3.5, .6]]), hits('kick', .13, [0, [1.5, .5], 2, [3.5, .5]]), part('pluck', .10, broken(c, '0 2 1 2 3 2 1 2', .5, 2, 0))); return P; } });
