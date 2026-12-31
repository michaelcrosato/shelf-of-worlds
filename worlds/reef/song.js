// "Slow blue": for the reef. Harp and mallets rise like bubbles through a wide pad, and a glass voice carries a tune in no hurry. When the mosaic is awake, people hum along.
import { score, part, lean, broken, line, held, maybe, hits } from '../../engine/audio/score.js';
export const SONG = (level, awake = () => false) => score({
  bpm: 58, beats: 4, form: 'I A B C A B', mid: 64, bass: 42, n: 4, level, parts: {
    I: { chords: 'Emaj9 | Amaj7' },
    A: { chords: 'Emaj9 | C#m7 | Amaj7 | B7sus | E/G# | G#m7 | Amaj7 | F#m9 B7sus', tune: `g#5h. f#5q | e5h b4h | c#5q e5q g#5h | f#5w | b5h. g#5q | f#5q. d#5e b4h | c#5q e5q b5q. a5e | g#5h f#5h` },
    B: { chords: 'C#m9 | Amaj7 | E/G# | F#m7 | C#m9 | Amaj7 | B7sus | B', tune: `-q e5q g#5q b5q | a5h. g#5q | e5h b4h | c#5q. e5e a5h | -q g#5q b5q c#6q | b5h. a5q | f#5h e5h | d#5h f#5h` },
    C: { chords: 'Amaj7 | B6 | G#m7 | C#m7 | F#m9 | B7sus | Emaj9 | Emaj9', tune: `-w | -h b4q d#5q | f#5w | -q g#4q b4q e5q | c#5w | -q a4q b4q e5q | g#4w | -w` }
  },
  band({ sec, i, pass, c, next, mel, h }) {
    const up = i % 2, P = [part('harp', sec === 'C' ? .20 : .155 + .04 * h, broken(c, h > .45 ? (up ? '0 2 4 3 5 4 6 5' : '0 1 2 3 4 5 6 7') : up ? '0 x 2 x 4 x 3 x' : '0 x 1 x 3 x 5 x', .5, 3)), part('pad', .085, held(c, 0, .4)), part('bass', .19, line(c, next, [[0, 0, c.length > 1 ? 1.9 : 3.4], ...(c.length > 1 ? [[2, 0, 1.8]] : h > .4 ? [[2.5, 5, 1.2, .7]] : [])]))];
    if (sec === 'A' || sec === 'B') P.push(part('glass', .24, lean(mel))); if (sec === 'B' || pass && sec === 'A') P.push(part('mallet', .12, mel.map(([b, n, l]) => [b + .02, n - 12, l]))); if (sec === 'C') P.push(part('mallet', .24, mel), part('glass', .08, maybe(c, 2, 24, .5, 1, 3)));
    if (awake()) P.push(part('hum', .10, held(c, 0, .1)), part('bell', .05, up ? [] : [[2, c[0].up[2] + 24, 2]])); if (h > .55) P.push(hits('shaker', .05, [[1, .7], 1.5, [3, .7], 3.5]), hits('kick', .10, [0, [2, .7]])); return P;
  }
});

// "Half a tune": for the deep. Two slow bars ask something, low on a horn, and then there is room: nobody answers. Once both of them have been brought together, a voice does.
export const DEEP = (level, whole = () => false) => score({
  bpm: 46, beats: 4, form: 'I A B A C', mid: 59, bass: 35, n: 4, level, parts: {
    I: { chords: 'Bmaj7 | Emaj9' },
    A: { chords: 'Bmaj7 | G#m7 | Emaj9 | F#7sus | Bmaj7 | Emaj7', tune: `b3h. f#4q | e4h. d#4q | f#4w | -w | -w | -w` },
    B: { chords: 'C#m9 | G#m7 | Emaj7 | F#7sus', tune: `-h g#4q b4q | d#5h. c#5q | b4w | a#4h -h` },
    C: { chords: 'Emaj9 | D#m7 | C#m9 | F#7sus', tune: `g#4w | f#4h. -q | e4h d#4h | f#4w` }
  },
  band({ sec, i, c, next, mel, h }) {
    const P = [part('pad', .15, held(c, 0, .5)), part('bass', .15, line(c, next, [[0, 0, 3.6]]))]; if (sec === 'A') { P.push(part('horn', .20, lean(mel))); if (whole()) { const A = i === 3 ? [[0, 71, 1.9], [2, 70, 1], [3, 66, .95]] : i === 4 ? [[0, 68, 1], [1, 64, 1], [2, 59, 2]] : null; if (A) P.push(part('hum', .24, A), part('glass', .10, A.map(([b, n, l]) => [b, n + 12, l]))); } }
    if (sec === 'B') P.push(part('glass', .22, lean(mel))); if (sec === 'C') P.push(part('felt', .20, mel), part('choir', .07, held(c, 0, .3))); if (sec !== 'I' && i % 2) P.push(part('bell', .05, maybe(c, 2, 24, .5, 1, 2))); if (h > .4) P.push(part('mallet', .07, broken(c, 'x x 2 x x 4 x 3', .5, 3)));
    return P;
  }
});
