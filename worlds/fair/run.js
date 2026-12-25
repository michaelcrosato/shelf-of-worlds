// "Late for the last ride": once round the whole fair on foot, against the clock.
import { Trial, gatesAt } from '../../engine/play/trial.js';
import * as P from './plan.js';
export const WAY = [[0, 34], [0, 20], [0, 6], [5.6, -5.4], [15.6, 3], [22, 12], [38.6, 12.4], [38.4, 2], [31, 6.4], [20, 4.4], [9.4, -5.6], [7.4, -17], [8, -29], [10, -40], [-3, -46], [-9.8, -40], [-8.4, -26], [-10.4, -11], [-12.8, 5], [-12.8, 20], [-13.2, 30]];
export const trial = W => new Trial(W, { id: 'late', title: 'Late for the last ride', words: 'Once round the fair on foot, through every gate', look: 'gate', gates: gatesAt(WAY, 2.3), foot: true, medals: [44.5, 50, 60], beside: 1.4, go: W => { const m = W.me; if (W.mover !== W.feet) W.board(W.feet); m.busy = false; W.off(P.START[0], 43.6, Math.PI); W.feet.vx = W.feet.vz = 0; W.cam.snap(m, 0); }, body: W => W.me });
