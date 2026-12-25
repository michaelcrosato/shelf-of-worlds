// The temple's tune. Nine small birds each know one bar of it. Wood and clay play what has been found so far, and with all of it awake it comes round whole.
import { chance } from '../../engine/audio/forge.js';
const N = [62, 64, 65, 67, 69, 72, 74, 76, 77, 79, 81]; // D, E, F, G, A, C and up: a mode with a soft third and no leading note
// each bar: [beat, step in the scale, length]. The order is the order of BIRDS in plan.js
export const PHRASES = [
  [[0, 4, 1], [1, 6, 1], [2, 5, .5], [2.5, 4, 1.4]], [[0, 3, .5], [.5, 4, .5], [1, 5, 1], [2, 4, 1.8]], [[0, 6, 1], [1, 7, .5], [1.5, 6, .5], [2, 5, .5], [2.5, 3, 1.4]],
  [[0, 2, .5], [.5, 3, .5], [1, 4, .5], [1.5, 2, .5], [2, 0, 1.8]], [[0, 4, .75], [.75, 5, .25], [1, 6, 1], [2, 8, 1.8]], [[0, 7, 1], [1, 6, .5], [1.5, 5, .5], [2, 6, 1.8]],
  [[0, 9, 1], [1, 8, .5], [1.5, 6, .5], [2, 5, .5], [2.5, 6, 1.4]], [[0, 4, .5], [.5, 5, .5], [1, 3, .5], [1.5, 4, .5], [2, 2, 1], [3, 1, .8]], [[0, 4, 1], [1, 2, 1], [2, 0, 1.9]]];
const HOW = [0, 1, 2, 3, 0, 1, 2, 3, 0], CH = [[38, [57, 62, 65]], [36, [55, 60, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]], [38, [57, 62, 65]], [45, [57, 60, 64]], [41, [57, 60, 65]], [36, [55, 60, 64]], [38, [57, 62, 65]]], ORDER = [0, 1, 2, 3, 0, 4, 5, 6, 4, 6, 7, 8];
// a bird sings its bar, two octaves up. Returns how long it takes
export function sing(W, i, at, k = 1) { const beat = .34; for (const [b, n, l] of PHRASES[i]) W.after(b * beat, () => W.sound.play('bird', { x: at.x, y: at.y, z: at.z, f: 440 * 2 ** ((N[n] + 24 - 69) / 12), l: Math.max(.12, l * beat * .85), how: HOW[i], k })); return 3.9 * beat; }
export const phraseNote = i => 440 * 2 ** ((N[i % N.length] - 69) / 12);
// what plays: the more courts are awake, the more there is. One round is forty bars: the birds' tune, the river (drums, wood and thumb piano over chords that move on), the tune again with an answer
// from the other bank, and the night, when only a clay pipe is left, thinking about what it has heard
const RIVER = [[38, [57, 62, 65]], [38, [57, 60, 65]], [36, [55, 60, 64]], [43, [55, 59, 62]], [41, [57, 60, 65]], [45, [57, 60, 64]], [43, [58, 62, 67]], [45, [57, 62, 64]]], NIGHT = [[38, [57, 62, 65]], [43, [55, 59, 62]], [41, [57, 60, 65]], [36, [55, 60, 64]], [38, [57, 62, 65]], [45, [57, 60, 64]], [43, [58, 62, 67]], [45, [57, 62, 64]]];
const drop12 = (L, up) => L.map(([b, n, l, v]) => [b, Array.isArray(n) ? n.map(m => m + up) : n + up, l, v]);
export const TUNE = W => ({ bpm: 76, beats: 4, bars: 40, make(bar) {
  const w = W.court ? W.court.count() : 0, all = W.awake, q = bar % 40, sec = q < 12 ? 0 : q < 20 ? 1 : q < 32 ? 2 : 3, at = sec === 0 ? q : sec === 1 ? q - 12 : sec === 2 ? q - 20 : q - 32, i = ORDER[at % 12], [lo, ch] = sec === 1 ? RIVER[at] : sec === 3 ? NIGHT[at] : CH[i], got = W.songs?.got || [], P = [], V = (voice, k, notes, pan) => notes.length && P.push({ voice, k, notes, pan }), run = Math.min(1, (W.sound?.st?.pace || 0) / 7), lively = all ? 1 : Math.max(w / 5, run);
  // skins and seeds
  V('claydrum', (.15 + .02 * w) * (sec === 3 ? .6 : 1), lively > .15 ? [[0, 38, 1], [2.5, 38, 1, .8], ...(w > 1 || run > .5 ? [[1.5, 45, 1, .7]] : []), ...(w > 2 || sec === 1 ? [[3.5, 43, 1, .7], [.75, 50, 1, .4]] : [])] : bar % 2 ? [] : [[0, 38, 1]]); if (w > 2 || all || sec === 1 && lively > .3) V('seeds', .10, [0, 1, 2, 3].flatMap(b => [[b, 60, .2, .5], [b + .5, 60, .2]]));
  V('bass', .15, [[0, lo, 1.8], [2.5, lo + (at % 2 ? 7 : 0), 1.2, .8]]); if (all || w > 1 || sec === 3) V('pad', .05 + .008 * w, [[0, ch, 4.3]]);
  // wood
  const pat = sec === 1 ? [0, 2, 1, 2, 0, 1, 2, 1] : w > 1 || all ? [0, 1, 2, 1, 2, 0, 1, 2] : [0, 2, 1, 2]; if (sec !== 3) V('marimba', .15 + .01 * w, pat.map((n, j, a) => [j * 4 / a.length, ch[n] - (j ? 0 : 12), 1, j % 2 ? .8 : 1]).filter((_, j) => all || sec === 1 || (bar * 7 + j * 5) % 9 < 5 + w)); if (sec === 1) V('kalimba', .17, [1, 2, 0, 2, 1, 0, 2, 1].map((n, j) => [j * .5 + (j % 3 ? 0 : .25), ch[(n + at) % 3] + 12, .8, j % 3 ? .7 : 1]).filter((_, j) => (at * 5 + j * 3) % 8 < 5 + w));
  // the tune, as far as it is known
  const known = sec % 2 === 0 && (got[i] || all); if (known) { V('clay', .27, PHRASES[i].map(([b, n, l]) => [b, N[n], l])); if (sec === 2) V('flute', .11, PHRASES[i].filter(n => n[2] >= .5).map(([b, n, l]) => [b, N[Math.max(0, n - 2)], l])); if (all) V('kalimba', .09, PHRASES[i].map(([b, n]) => [b + .02, N[n] + 12, 1])); } else if (sec % 2 === 0 && at % 4 === 3) V('clay', .19, [[0, ch[2] + 12, 1.5], [2, ch[1] + 12, 1.6]]);
  if (sec === 3 && at % 2 === 0) { const L = got.map((g, j) => g || all ? j : -1).filter(j => j >= 0), f = L.length ? PHRASES[L[chance() * L.length | 0]] : [[1, 4, 1], [2, 3, 1.5]]; V('clay', .22, f.slice(0, 3).map(([b, n, l]) => [b * 1.5, N[n], l * 1.6])); }
  if (all) { V('hum', .10, [[0, drop12([[0, ch, 4]], 0)[0][1], 4]]); V('bell', .06, [[0, ch[at % 3] + 24, 2]]); } return P; } });
