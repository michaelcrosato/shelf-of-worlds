// The lamps of the yard: three poles with strings of bulbs between them, the tower and the bath house, lamps on the wall, and the tall windows with somebody still at work behind them.
import { Geo } from '../../engine/gfx/geo.js';
import { Bulbs, bulbParts } from '../../engine/gfx/bulbs.js';
import * as P from './plan.js';
const { PI, sin, hypot, round } = Math, IRON = { l: 'plastic', c: [.10, .16, .16], r: .05 }, WARM = [1, .68, .34];
// a string between two places hangs a little: that far down in the middle
const hang = (a, b, d, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - d * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; });
export function lights(W) {
  const g = new Geo(61), y = P.TERR.h, top = z => [z[0], 5.15, z[1]], [A, B, C] = P.POLES, T = [-27.6, 5.75, -5], G = s => [-13 + s * 3.2, y + 8.9, -29.3];
  for (const [x, z] of P.POLES) { g.set(IRON); g.push(x, 0, z).lathe([[.17, 0], [.17, .05], [.09, .10], [.075, .55], [.055, .62], [.045, 5.0], [.02, 5.3]], 10); g.push(0, 4.55, 0); for (const s of [-1, 1]) g.tube([[0, .1, 0], [s * .28, .30, 0], [s * .50, .16, 0], [s * .50, .02, 0]], .016, 5, { keep: 1 }); g.pop(); g.set({ l: 'plastic', c: [.80, .74, .60], g: .15 }); for (const s of [-1, 1]) g.push(s * .5, 4.40, 0).lathe([[.02, .20], [.16, .06], [.17, 0], [.12, -.02], [.02, -.03]], 12).pop(); g.pop(); W.posts.push({ x, y: 4.42, z, c: WARM, s: 1.0, r: 6.2, g: 0 }); }
  // on the wall, between the tall windows
  for (const i of [-4, -3, -2, -1, 1, 2, 3, 4]) { const x = -13 + (i - Math.sign(i) * .5) * 4.5, h = y + 4.3, z = -29.86; if (Math.abs(x + 13) < 3.6) continue; g.set(IRON); g.push(x, h, z).box(.16, .34, .06, .01).pop(); g.tube([[x, h - .06, z], [x, h - .10, z + .26], [x, h + .02, z + .38]], .018, 5, { keep: 1 }); g.set({ l: 'plastic', c: [1.1, .96, .72], g: .15 }); g.push(x, h + .14, z + .38).sphere(.12, 10, 7).pop(); W.posts.push({ x, y: h + .14, z: z + .42, c: WARM, s: .8, r: 3.4, g: y }); }
  for (const z of [-16, -8, 8, 18]) { const x = -43.4; W.posts.push({ x: x + .3, y: 3.4, z, c: WARM, s: .7, r: 3.4, g: 0 }); g.set(IRON); g.push(x, 3.3, z, PI / 2).box(.14, .3, .05, .01).pop(); g.set({ l: 'plastic', c: [1.1, .96, .72], g: .15 }); g.push(x + .2, 3.4, z).sphere(.11, 9, 6).pop(); }
  // the strings
  const lines = [[G(-1), T, 1.5], [G(1), top(A), 1.6], [T, top(B), 2.0], [top(A), top(B), 1.0], [top(A), [18, 2.9, -27.4], .9], [top(B), top(C), 1.1], [top(C), [46.4, 4.3, 8.6], 1.1], [[14.6, 2.52, -27.40], [40.6, 2.52, -27.40], .06]].map(([a, b, d]) => hang(a, b, d)); g.set({ l: 'plastic', c: [.05, .05, .055] }); for (const l of lines) g.tube(l, .009, 3, { keep: 1 }); W.add(g, { cells: [24, 24] });
  const on = W.bulbsOn = bulbParts(2), S = new Bulbs(W.R, on, { size: .085 }), col = i => [[1, .70, .34], [1, .70, .34], [1, .46, .24], [1, .78, .42], [.46, .86, .74]][i % 5].map(v => v * .85); let k = 0; lines.forEach((l, j) => { let left = .3; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let t = left; for (; t < L; t += .62) { const q = t / L; S.add(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - .06, a[2] + (b[2] - a[2]) * q, col(k), { part: 0, mode: 0, k: k++ }); } left = t - L; } void j; }); S.mesh(null, { mirror: false });
  // light behind the windows of the bath house: warm low down, going out towards the arch
  const w = new Geo(62); for (let i = -4; i <= 4; i++) { if (!i) continue; const x = -13 + i * 4.5, k = [.5, 1, .8, .3, 0, .9, .4, 1, .7][i + 4]; w.set({ l: 'plastic', c: [1, .56, .24], g: .62 * k }); w.surf((u, v) => [x + (u - .5) * 2.6 * (v > .7 ? Math.sqrt(Math.max(0, 1 - ((v - .7) / .3) ** 2)) : 1), y + 1.55 + 4.6 * v, -30.27], 6, 12, { both: false, col: (u, v) => { const q = k * (1.15 - .75 * v) * (.75 + .25 * sin(u * PI)); return [q, .56 * q, .24 * q]; } }); }
  W.panes = W.add(w, { cast: false, actor: true }); W.panes.visible = false; void round;
}
export function lamps(W, k) { W.glows?.set(k); if (W.bulbsOn) W.bulbsOn.value[0] = k; if (W.panes) W.panes.visible = k > .3; }
