// A light, open tune that writes itself. It is always there; the world turns it up when you fly and thins it out when you stand still.
import { drift } from '../../engine/audio/sound.js';
export const AIR = drift({ bpm: 76, root: 62, scale: [0, 2, 4, 7, 9], chords: [[0, 2, 4], [3, 5, 7], [1, 3, 5], [2, 4, 6]], hold: 2, low: 'bass', mid: 'pluck', top: 'flute', k: .8, busy: .62, pat: [0, 2, 1, 3, 2, 4, 3, 1] });
export const HOME = drift({ bpm: 84, root: 62, scale: [0, 2, 4, 5, 7, 9, 11], chords: [[0, 2, 4], [4, 6, 8], [5, 7, 9], [3, 5, 7]], hold: 1, low: 'bass', mid: 'bell', top: 'glass', k: .95, busy: .8, pat: [0, 1, 2, 3, 4, 3, 2, 1] });
