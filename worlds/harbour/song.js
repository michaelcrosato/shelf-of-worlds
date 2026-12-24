// "My Bonnie Lies over the Ocean", a traditional Scottish song (in the public domain), set as a slow waltz for one accordion and a few plucked strings.
import { drift } from '../../engine/audio/sound.js';
const V = [ // the verse: [bar, beat, note, length], three beats to a bar
  [0, 0, 76, 1.5], [0, 1.5, 74, .5], [0, 2, 72, 1], [1, 0, 74, 1], [1, 1, 72, 1], [1, 2, 69, 1], [2, 0, 67, 1], [2, 1, 64, 4], [3, 2, 67, 1], [4, 0, 76, 1.5], [4, 1.5, 74, .5], [4, 2, 72, 1], [5, 0, 72, 1], [5, 1, 71, 1], [5, 2, 72, 1], [6, 0, 74, 5], [7, 2, 67, 1],
  [8, 0, 76, 1.5], [8, 1.5, 74, .5], [8, 2, 72, 1], [9, 0, 74, 1], [9, 1, 72, 1], [9, 2, 69, 1], [10, 0, 67, 1], [10, 1, 64, 4], [11, 2, 67, 1], [12, 0, 69, 1], [12, 1, 74, 1], [12, 2, 72, 1], [13, 0, 71, 1], [13, 1, 69, 1], [13, 2, 71, 1], [14, 0, 72, 5.5]];
const R = [[0, 0, 67, 3], [1, 0, 72, 3], [2, 0, 69, 3], [3, 0, 74, 2], [3, 2, 72, 1], [4, 0, 71, 1], [4, 1, 71, 1], [4, 2, 71, 1], [5, 0, 71, 1], [5, 1, 69, 1], [5, 2, 71, 1], [6, 0, 72, 2], [6, 2, 74, 1], [7, 0, 76, 2.8], [8, 0, 67, 3], [9, 0, 72, 3], [10, 0, 69, 3], [11, 0, 74, 2], [11, 2, 72, 1], [12, 0, 71, 1], [12, 1, 71, 1], [12, 2, 71, 1], [13, 0, 71, 1], [13, 1, 69, 1], [13, 2, 71, 1], [14, 0, 72, 5]];
const T = -5, tune = [...V.map(([b, q, n, l]) => [b * 3 + q, n + T, l * .96]), ...R.map(([b, q, n, l]) => [48 + b * 3 + q, n + T, l * .96]), [95, 67 + T, .9]].sort((a, b) => a[0] - b[0]);
const CH = { C: [48, [55, 60, 64]], F: [41, [57, 60, 65]], G: [43, [55, 59, 65]], D: [50, [54, 60, 66]] }, BARS = 'C F C C C D G G C F C C F G C C C C F F G G C C C C F F G G C C'.split(' '), low = [], mid = [];
BARS.forEach((c, i) => { const [a, up] = CH[c], t = i * 3; low.push([t, a + T + (i % 2 && BARS[i - 1] === c ? 7 : 0), 1.6]); mid.push([t + 1, up.map(n => n + T), .5], [t + 2, up.map(n => n + T), .5]); });
export const BONNIE = { bpm: 104, beats: 96, near: 7, parts: [{ voice: 'accordion', k: .62, notes: tune }, { voice: 'accordion', k: .20, notes: mid }, { voice: 'pluck', k: .50, notes: low }] };
export const SOFT = drift({ bpm: 58, root: 55, scale: [0, 2, 4, 7, 9], chords: [[0, 2, 4], [3, 5, 7], [1, 3, 5], [2, 4, 6]], hold: 2, mid: 'piano', top: 'flute', k: .7, busy: .42 });
export const DUSK = drift({ bpm: 54, root: 53, scale: [0, 2, 4, 7, 9], chords: [[0, 2, 4], [4, 6, 8], [3, 5, 7], [1, 3, 5]], hold: 2, mid: 'glass', top: 'accordion', k: .8, busy: .5 });
