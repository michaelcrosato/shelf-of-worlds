// Morning rings: off the ramp, up on the warm air, along a river of wind, round the airship, under a bridge, up again, down the falls and home through the arch.
let Trial = null; try { ({ Trial } = await import('../../engine/play/trial.js')); } catch { /* not there yet */ }
const { atan2 } = Math, AT = [[0, 6, 190], [6, 18, 162], [28, 29, 112], [38, 36, 42], [60, 39, -30], [92, 38, -98], [146, 33, -146], [198, 28, -190], [226, 24, -240], [212, 19, -286], [140, 10, -250], [72, 3, -214], [87, -1, -163], [97, -1, -116], [76, 23, -46], [57, 36, 8], [60, 28, 50], [73, 15, 84], [66, 4, 122], [53, 1, 152], [22, 7, 190], [-13, 20, 138], [-13, 14, 50], [-12, 9.5, -14]];
// each ring faces along the way from the one before to the one after
export const GATES = AT.map(([x, y, z], i) => { const a = AT[Math.max(0, i - 1)], b = AT[Math.min(AT.length - 1, i + 1)]; return { x, y, z, ry: atan2(b[0] - a[0], b[2] - a[2]), r: 6.5 }; }); GATES[0].ry = Math.PI;
// the start: hanging on the wind just off the ramp, facing the first ring
// (two of them hang there a wing's length apart)
export function begin(W) { const w = W.wing; w.start({ x: W.two ? (W.who.n ? 5.6 : -5.6) : 0, y: 7.5, z: 214, ry: Math.PI, v: 14, open: 1, pitch: -.03 }); if (W.mover !== w) W.board(w, true); w.t = .4; w.seat(0); W.cam.snap(W.me); }
export function trials(W, ghost, T = Trial) { if (!T) return []; return [new T(W, { id: 'rings', title: 'Morning rings', words: 'Fly through every ring', look: 'ring', foot: true, gates: GATES, laps: 1, medals: [80, 95, 120], go: begin, body: W => W.mover === W.wing ? W.wing : W.me, ghost: () => ghost, beside: () => { } })]; }
