// "Round and round": a round, of course. One tune of four lines over one harmony, so that each line fits under every other. Alone it is a music box; with each light another player joins,
// and with every second one another voice, four bars behind the last. A middle part lets everybody breathe.
import { score, part, lean, broken, line, hits, held, shift, maybe } from '../../engine/audio/score.js';
const { floor, min } = Math, L = [`d4q g4q b4q | b4h g4q | g4q e4q c5q | a4q. g4e f#4q`, `b4h d5q | g4h b4q | e5q d5q c5q | c5q a4q d5q`, `g5e f#5e g5q d5q | e5e d5e e5q b4q | c5e d5e e5q g5q | f#5q d5h`, `g4h b4q | -q e4q g4q | c5h -q | d4q f#4q a4q`], turn = k => [0, 1, 2, 3].map(i => L[(i - k + 4) % 4]).join(' | ');
const PARTS = {
  I: { chords: 'G | Em7' },
  A: { chords: 'G | Em7 | C | D7 | G | Em7 | C | D7 | G | Em7 | C | D7 | G | Em7 | C | D7', tune: turn(0), more: { two: turn(1), three: turn(2), four: turn(3) } },
  B: { chords: 'Em7 | Bm7 | C | G | Am7 | G/B | C | D7sus', tune: `b4q. c5e b4q | f#4h a4q | g4q. a4e c5q | b4h. | c5q. b4e a4q | d5h b4q | e5q. d5e c5q | a4h.` },
  C: { chords: 'C | G/B | Am7 | G | C | G/B | Am7 | D7', tune: `e5h. | d5h. | c5h b4q | b4h. | e5h g5q | d5h. | c5q b4q a4q | a4h.` }
};
// n(): lights so far, 0 to 9 (9: everything lit)
export const CANON = (level, n) => score({ bpm: 100, beats: 3, form: 'I A B A C I', mid: 62, bass: 43, n: 3, level, parts: PARTS, band({ sec, i, pass, c, next, mel, more, h }) {
  const got = n(), voices = min(4, 1 + floor(got / 2)), P = [], again = pass > 0, q = floor(i / 4); // each voice waits its turn the first time round, and is there from the start the second time
  if (sec === 'I') return [part('musicbox', .17, broken(c, '0 2 4', 1, 1.8, 12)), got > 0 && part('bass', .15, line(c, next, [[0, 0, 2.6]]))].filter(Boolean);
  if (sec === 'A') { P.push(part('musicbox', .26, shift(lean(mel), 12))); const on = k => voices > k && (again || q >= k); if (on(1)) P.push(part('clarinet', .22, lean(more.two))); if (on(2)) P.push(part('flute', .20, shift(lean(more.three), 0))); if (on(3)) P.push(part('horn', .19, shift(lean(more.four), -12))); }
  if (sec === 'B') P.push(part(got > 3 ? 'flute' : 'musicbox', got > 3 ? .24 : .26, got > 3 ? lean(mel) : shift(lean(mel), 12)), got > 4 && part('strings', .10, held(c, 0, .3)));
  if (sec === 'C') P.push(part(got > 6 ? 'choir' : 'glass', got > 6 ? .24 : .20, got > 6 ? shift(lean(mel), -12) : lean(mel)), part('harp', .12, broken(c, '0 1 2 3 4 3', .5, 2.4)));
  if (got > 0) P.push(part('bass', .17 + .05 * h, line(c, next, h > .5 ? [[0, 0, 1], [1, 5, .8, .6], [2, 7, .8, .6]] : [[0, 0, 1.8], [2, 5, .9, .7]]))); if (got > 1 && sec !== 'C') P.push(part('nylon', .11, broken(c, i % 2 ? 'x 1 2' : 'x 2 1', 1, 1.2)));
  if (got > 2) P.push(hits('shaker', .035 + .03 * h, [[1, .7], [2, .9]])); if (got > 5 && h > .3) P.push(part('mallet', .10, broken(c, '0 2 1 3 2 4', .5, 1, 12))); if (got > 6) P.push(part('strings', .06 + .05 * h, held(c, 0, .3))); if (got > 7 && i % 4 === 0) P.push(part('bell', .09, [[0, c[0].up[0] + 24, 3]])); if (got > 8) P.push(part('hum', .12, held(c)), part('bell', .06, maybe(c, 3, 24, .5, 1, 2)));
  if (h > .6) P.push(part('tom', .10 * h, [[0, 43, .3], [2, 48, .3, .6]]), hits('brush', .06 * h, [[1, .7], [2, .9]])); return P.filter(Boolean); } });
