// A dry, twangy tune that writes itself: a picked guitar over a train beat. The faster you go, the more of the band joins in.
const E = 40, CH = [[0, 7, 12, 15, 19], [0, 7, 12, 15, 19], [3, 10, 15, 19, 22], [-2, 5, 10, 14, 17], [0, 7, 12, 15, 19], [5, 12, 17, 21, 24], [-4, 3, 8, 12, 15], [-5, 2, 7, 11, 14]], SC = [0, 3, 5, 7, 10, 12, 15, 17, 19];
const LICK = [[[0, 7, .5], [.5, 6, .5], [1, 5, 1], [2.5, 3, .5], [3, 2, 1]], [[0, 5, 1.5], [1.5, 6, .5], [2, 5, .5], [2.5, 3, 1.5]], [[.5, 2, .5], [1, 3, .5], [1.5, 5, 1], [3, 6, .5], [3.5, 7, .5]], [[0, 8, 2], [2, 7, .5], [2.5, 6, .5], [3, 5, 1]], [[1, 3, .5], [1.5, 2, .5], [2, 0, 2]]];
export const TUNE = heat => ({ bpm: 126, beats: 4, swing: .06, make(bar) {
  const h = heat(), c = CH[bar % 8], r = Math.random, parts = [], n = d => E + 12 + d; // picking: thumb on the beat, fingers between
  parts.push({ voice: 'twang', k: .30, notes: [[0, n(c[0]), 1], [1, n(c[1]), 1], [2, n(c[0]), 1], [3, n(c[1]), 1]] });
    { const a = []; for (const b of [.5, 1.5, 2.5, 3.5]) if (r() < .55 + h * .4) a.push([b, n(c[2 + (r() * 3 | 0)]), .5]); if (h > .35) for (const b of [.25, 1.25, 2.25, 3.25]) if (r() < h * .5) a.push([b, n(c[2 + (r() * 3 | 0)]), .3]); parts.push({ voice: 'pluck', k: .24, notes: a }); }
  if (h > .12) parts.push({ voice: 'bass', k: .34 + .12 * h, notes: h > .5 ? [[0, E + c[0], .9], [1, E + c[1], .9], [2, E + c[0], .9], [3, E + c[1] - 12, .45], [3.5, E + c[0], .45]] : [[0, E + c[0], 1.8], [2, E + c[1], 1.8]] });
  if (h > .22) { const a = []; for (let i = 0; i < 16; i++) if (i % 4 === 2 || r() < .35 + h * .6) a.push([i / 4, 60, .2]); parts.push({ voice: 'brush', k: .10 + .16 * h, notes: a });
    } if (h > .45) parts.push({ voice: 'kick', k: .34, notes: [[0, 36, .2], [2, 36, .2], ...(h > .75 ? [[2.5, 36, .2]] : [])] }, { voice: 'snare', k: .13 + .12 * h, notes: [[1, 38, .2], [3, 38, .2]] });
  if (bar % 8 > 1 && r() < .35 + h * .35) { const L = LICK[r() * LICK.length | 0]; parts.push({ voice: 'twang', k: .26, notes: L.map(([b, d, l]) => [b, E + 24 + SC[d], l]) }); } if (h < .3 && bar % 4 === 0) parts.push({ voice: 'pad', k: .26, notes: [[0, [n(c[0]), n(c[2]), n(c[3])], 7]] }); return parts; } });
