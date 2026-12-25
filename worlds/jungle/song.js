// The temple's tune. Nine small birds each know one bar of it. Wood and clay play what has been found so far, and with all of it awake it comes round whole.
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
// what plays: the more courts are awake, the more there is
export const TUNE = W => ({ bpm: 76, beats: 4, make(bar) {
  const w = W.court ? W.court.count() : 0, all = W.awake, i = ORDER[bar % ORDER.length], [lo, ch] = CH[i], got = W.songs?.got || [], P = []; const V = (voice, k, notes) => notes.length && P.push({ voice, k, notes });
  V('claydrum', .24 + .03 * w, w || all ? [[0, 38, 1], [2.5, 38, 1], ...(w > 1 ? [[1.5, 45, 1]] : []), ...(w > 2 ? [[3.5, 43, 1]] : [])] : bar % 2 ? [] : [[0, 38, 1]]);
  V('marimba', .25 + .01 * w, (w > 1 || all ? [0, 1, 2, 1, 2, 0, 1, 2] : [0, 2, 1, 2]).map((q, j, a) => [j * 4 / a.length, ch[q] - (j ? 0 : 12), 1]).filter((_, j) => all || (bar * 7 + j * 5) % 9 < 5 + w)); V('pad', .14 + .04 * w, all || w > 1 ? [[0, ch.map(n => n), 4]] : []); if (w > 2 || all) V('seeds', .30, [0, 1, 2, 3].map(b => [b + .5, 60, .2]));
  if (got[i] || all) { V('clay', .38 + .01 * w, PHRASES[i].map(([b, n, l]) => [b, N[n], l])); if (all) V('marimba', .15, PHRASES[i].map(([b, n]) => [b + .02, N[n] + 12, 1])); } else if (bar % 4 === 3) V('clay', .26, [[0, ch[2] + 12, 1.5], [2, ch[1] + 12, 1.6]]); if (all) V('bell', .05, [[0, ch[0] + 24, 2]]); void lo; return P; } });
