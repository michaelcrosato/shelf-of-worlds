// "Late for the last ride": once round the whole fair on foot, past the polite ghosts and home, against the clock.
import { Trial, gatesAt } from '../../engine/play/trial.js';
import * as P from './plan.js';
export const WAY = [[0, 34], [0, 20], [0, 6], [5.6, -5.4], [15.6, 3], [22, 12], [29.6, 15.6], [30.2, 24.4], [37.6, 28.4], [41.8, 20.6], [40.4, 10.6], [38.4, 2], [31, 6.4], [20, 4.4], [9.4, -5.6], [7.4, -17], [8, -29], [10, -40], [-3, -46], [-12.4, -40.4], [-20.6, -36.0], [-29.4, -31.2], [-35.4, -20.6], [-32.6, -6.6], [-22.4, -6.4], [-13.6, -2], [-12.8, 9], [-12.8, 20], [-13.2, 30], [-8.8, 36.6], [0, 37.4]];
export const MEDALS = [58.5, 65.5, 79];
// (a best time from when the way was shorter is no best time any more)
export const trial = W => { const t = new Trial(W, { id: 'late', title: 'Late for the last ride', words: 'Once round the fair on foot, through every gate', look: 'gate', gates: gatesAt(WAY, 2.3), foot: true, medals: MEDALS, beside: 1.4, go: W => { const m = W.me; if (W.mover !== W.feet) W.board(W.feet); m.busy = false; W.off(P.START[0], 43.6, Math.PI); W.feet.vx = W.feet.vz = 0; W.cam.snap(m, 0); }, body: W => W.me }); if (t.best && t.best.split?.length !== t.total) t.forget(); return t; };
