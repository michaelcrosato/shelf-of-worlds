// "The key on the shelf": a small waltz for a music box that is not quite true, written for this room, with a thumb piano, and a clarinet for the middle strain. When you go about
// quickly a shaker and plucked strings come along. For the show everybody plays, tuba and all.
import { score, part, lean, under, broken, chords, line, hits, held, shift } from '../../engine/audio/score.js';
import { chance } from '../../engine/audio/forge.js';
const PARTS = {
  A: { chords: 'G | D/F# | C/E | G | G/B | Em | Am7 D7 | G', tune: `d5q b4q g4q | a4h b4q | c5q e5q d5q | b4h. | d5q e5q f#5q | g5h d5q | c5q b4q a4q | g4h.` },
  B: { chords: 'C | G/B | Am7 | D | G | Bm7 | Am7 D7 | G', tune: `e5q. f#5e g5q | f#5q e5q d5q | c5q d5q e5q | d5h. | b4q d5q g5q | f#5q. e5e c5q | a4q d5q f#5q | g5h.` },
  C: { chords: 'Em | Bm | C | G | Em | Bm | Am7 | D7 | Em | Bm | C | G/B | Am7 | Bm7 | C | D7', tune: `e5h g5q | f#5h d5q | e5q. d5e c5q | b4h. | g5h b5q | a5h f#5q | e5q. f#5e g5q | f#5h. | b5h g5q | a5h f#5q | g5q. e5e c5q | d5h. | c5q e5q g5q | f#5q. d5e b4q | e5h g5q | a5h f#5q` },
  // the left hand alone, so that the rain can be heard
  L: { chords: 'G | D/F# | Em | C | G/B | Am7 | D7sus | D7' }
};
// the box is worn: some teeth are late
const worn = L => L.map(([b, n, l, v = 1]) => [Math.max(0, b + chance() * .035), n, l, v * (.9 + .2 * chance())]);
export const WALTZ = level => score({ bpm: 112, beats: 3, form: 'A A B A C L A B A L', mid: 64, bass: 45, n: 3, level, parts: PARTS, band({ sec, i, of, pass, c, next, mel, h }) {
  const P = []; if (sec !== 'C') P.push(part('musicbox', .10, worn([...line(c, next, [[0, 0, 2]]).map(([b, n, l]) => [b, n + 12, l]), ...(c.length > 1 || i === of - 1 && sec !== 'L' ? chords(c, [[2, 1, .8]]) : chords(c, [[1, 1, .8], [2, 1, .8]]))]))); else P.push(part('kalimba', .16, broken(c, '0 1 2', 1, 1.6)));
  if (sec === 'A' || sec === 'B') P.push(part('musicbox', .28, worn(shift(mel, pass % 2 ? 12 : 0)))); if (sec === 'A' && pass > 1) P.push(part('kalimba', .13, under(mel, c))); if (sec === 'C') P.push(part('clarinet', .24, lean(mel)), part('musicbox', .08, i % 2 ? worn(broken(c, 'x x 3 x 4 x', .5, 2, 12)) : [])); if (sec === 'L' && i % 4 === 3) P.push(part('musicbox', .17, worn([[1, c[0].up[2] + 12, 1], [2, c[0].up[1] + 12, 1]])));
  if (h > .3 || sec === 'C') P.push(part('bass', .14 + .06 * h, line(c, next, [[0, 0, 1.4], ...(h > .6 ? [[2, 5, .8, .7]] : [])]))); if (h > .5) P.push(hits('shaker', .05 + .03 * h, [[0, 1], [1, .7], 1.5, [2, .8]]), part('pluck', .10, chords(c, [[1, .4], [2, .4]]), .3)); if (h > .8) P.push(hits('rim', .06, [1, 2]), part('flute', .10, sec === 'C' ? shift(under(mel, c), 12) : [])); return P; } });
export const SHOW = score({ bpm: 150, beats: 3, form: 'A A B A C B A C A', mid: 64, bass: 43, n: 3, parts: PARTS, band({ sec, i, pass, c, next, mel, bar }) {
  const P = [part('tuba', .24, line(c, next, [[0, i % 2 && c.length < 2 ? 5 : 0, .8]])), part('accordion', .11, chords(c, [[1, .35], [2, .35]])), hits('kick', .14, [0]), hits(sec === 'C' ? 'brush' : 'snare', .09, i % 8 === 7 ? [1, 1.5, 2, 2.5] : [1, 2])]; if (sec === 'C') P.push(part('clarinet', .26, lean(mel)), part('strings', .07, held(c))); else P.push(part('musicbox', .26, shift(mel, 12)), bar >= 8 && part('flute', .20, lean(mel)), bar >= 16 && part('brass', sec === 'B' ? .20 : .13, sec === 'B' ? mel : under(mel, c)));
  if (bar >= 16 && i % 4 === 0) P.push(part('bell', .11, [[0, c[0].up[2] + 24, 2]])); void pass; return P; } });

// "Until it runs down": the box again after bedtime, on its own. The spring runs down over sixteen bars, slower and slower, and somebody winds it up again. Few notes, so that the track can play its own.
const SLOW = { A: { chords: 'G | Em | C | D | G | Bm | C | D7', tune: `d5q b4h | g4h. | e5q c5h | a4h. | b4q d5h | f#5h. | e5q d5q c5q | a4h.` }, B: { chords: 'Em | C | G/B | D | Am7 | C | D7sus | D7', tune: `g5h e5q | e5q d5q c5q | d5h. | a4h d5q | c5h e5q | g5q e5h | d5h. | -h.` }, N: { chords: 'G | C | G | D7sus' } };
let turns = 0; export const LULL = Object.assign(score({ bpm: 80, beats: 3, form: 'A B N A B A N', mid: 62, bass: 43, n: 3, level: () => .3, parts: SLOW, band({ sec, i, pass, c, next, mel, bar }) { turns = bar % 16; const P = [part('musicbox', .085, worn(line(c, next, [[0, 0, 2.4]]).map(([b, n, l]) => [b, n + 24, l])))]; if (sec !== 'N') P.push(part('musicbox', .21, worn(mel))); if (i % 2 === 0) P.push(part('pad', .055, held(c))); if (pass % 2 && sec === 'A') P.push(part('kalimba', .07, broken(c, 'x 1 2', 1, 1.8))); if (sec === 'N' && i % 2) P.push(part('felt', .09, [[1, c[0].up[1] + 12, 2]])); return P; } }), {});
Object.defineProperty(LULL, 'bpm', { get: () => 84 - 1.9 * turns });
