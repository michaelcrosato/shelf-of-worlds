// The music of the valley, written for it. A slow round in D with long gaps in it for the herd to call into. A low clay pipe and a clarinet have the tune, strings lie under it like mist, and
// voices without words come in when they walk. Every page filled in the book adds a line to it, so that the whole of it is only heard once everybody has been counted.
import { score, part, lean, broken, line, held, maybe, hits } from '../../engine/audio/score.js';
export const SONG = (level, pages, walking = () => 0, night = () => 0) => score({ bpm: 63, beats: 4, form: 'I A B A C B', mid: 58, bass: 36, n: 4, level, parts: {
  I: { chords: 'Dsus2 | Gadd9 | Dsus2 | Asus4' },
  A: { chords: 'D | G/D | Bm7 | A | G | D/F# | Em7 | Asus4', tune: `d4h. e4q | b3w | f#4h e4q d4q | e4w | g4h. f#4q | a4h d4h | e4h. g4q | a4w`, more: { low: `d3w | g3h. d3q | b2w | a2w | g2w | f#2w | e3h. b2q | a2w`, high: `-w | -h d5h | -w | -h e5q c#5q | b4w | -h a4h | -w | -h. e5q` } },
  B: { chords: 'Bm7 | G | D | A | Bm7 | G | Em7 | A', tune: `f#4q. e4e d4h | b3h d4h | a4h. f#4q | e4w | f#4q. e4e d4q b3q | d4h g4h | g4q. f#4e e4h | e4h. -q`, more: { low: `b2w | g2h d3h | d3w | a2w | b2w | g2w | e3w | a2h. c#3q`, high: `-h f#5h | -w | -h d5h | -w | -h b4q d5q | -w | -h e5h | c#5w` } },
  C: { chords: 'Gmaj7 | D | Em9 | Bm7 | Gmaj7 | D/F# | Em7 | A7sus' }
}, band({ sec, i, c, next, mel, more, h }) {
  const got = pages(), n = got === true ? 7 : got /* true: all of it, for the test that measures it */, w = walking(), dark = night() > .5, P = [part('strings', .13 + .03 * w, held(c, 3)), part('bass', .13, line(c, next, [[0, 0, 3.4]]))]; if (sec !== 'I' && mel) P.push(part(i % 8 < 4 ? 'clay' : 'clarinet', dark ? .13 : .20, lean(mel)));
  if (n > 0) P.push(part('harp', .12, broken(c, i % 2 ? '0 x 2 x 3 x x x' : '0 x x 1 x 2 x x', .5, 3))); if (n > 1) P.push(part('marimba', .085, maybe(c, 2, 6, .5, .5, 1))); if (n > 2 && more?.low) P.push(part('horn', .13, lean(more.low))); if (n > 3 && more?.high) P.push(part('flute', .10, lean(more.high))); if (n > 4) P.push(part('hum', .13, held(c, 2))); if (n > 5 && !dark) P.push(part('nylon', .11, broken(c, '0 2 1 3 2 1 2 1', .5)));
  if (n > 6 || w) P.push(part('choir', .11 + .05 * w, held(c, 3))); if (w) P.push(hits('claydrum', .15, [0, [2, .7]]), hits('tom', .08, [[3.5, .5]])); if (w > 1) P.push(part('brass', .09, held(c, 3)), hits('shaker', .05, [0, [1, .6], 2, [3, .6]])); if (h > .7) P.push(hits('shaker', .05, [0, [.5, .5], 1, [1.5, .5], 2, [2.5, .5], 3, [3.5, .5]]), part('pluck', .09, broken(c, '0 2 1 2 3 2 1 2', .5))); return P;
} });
