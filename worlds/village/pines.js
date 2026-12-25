// Mountain firs with snow lying on their boughs: a trunk, sprays of needles that hang under the weight, and pads of snow on top of them.
import { THREE } from '../../engine/world.js';
import { Geo, random } from '../../engine/gfx/geo.js';
import { leafGeo, Scatter } from '../../engine/gfx/foliage.js';
const { PI, sin, cos, max, min, round } = Math;
// one shape. H height, wide: reach of the lowest boughs, rows of boughs, n boughs in the lowest row
function grow(seed, H, wide, rows, n, trunk) {
  const R = random(seed * 811 + 5), g = new Geo(seed), cards = [], lean = R(-.10, .10); g.set({ l: 'bark', c: [.62, .52, .46], u: .45 }); g.tube([[0, -.5, 0], [0, H * .3, 0], [lean, H * .72, R(-.1, .1)], [lean, H, 0]], t => trunk * (1 - t * .95) + .01, 7, { ur: 1.2, keep: 1 });
  for (let j = 0; j < rows; j++) { const t = j / (rows - 1), y = H * (.10 + .875 * t ** .94), L = wide * (1 - t) ** .82 + .10 * wide * (1 - t) + .16, m = max(4, round(n * (1 - .62 * t))); for (let i = 0; i < m; i++) { const a = i / m * 2 * PI + j * 2.13 + R(-.22, .22), dr = -.52 + .92 * t ** 1.5 + R(-.09, .09), k = R(.82, 1.13); cards.push({ pine: 1, p: [cos(a) * .06 + lean * t, y + R(-.05, .05), sin(a) * .06], a, len: L * k, w: L * k * .80 + .16, dr, ao: .34 + .30 * R(), t }); } }
  return { g, cards, K: { sheet: 0, col: [1, 1, 1] }, H };
}
// the snow on it: low domes that follow each bough. keep: share of the boughs that carry some; nu, nv: how finely they are cut
function pads(t, seed, keep, nu, nv, fat = 1) {
  const g = new Geo(seed + 40), R = random(seed * 97 + 3), one = [1, 1, 1]; g.set({ l: 'snow', c: one, u: .7 }); const dome = (c, D, S, U, l, w, h, a) => { const st = g.p.length / 3, wob = Array.from({ length: nu }, () => R(.74, 1.12)); for (let j = 0; j <= nv; j++) for (let i = 0; i < (j ? nu : 1); i++) { const v = j / nv, q = v * PI * .56, b = i / nu * 2 * PI + .3, r = sin(q) * (j ? 1 + (wob[i] - 1) * v : 0), e = cos(b) * r, f = sin(b) * r, y = cos(q), p = [0, 1, 2].map(k => c[k] + D[k] * e * l + S[k] * f * w + U[k] * y * h), n = [0, 1, 2].map(k => D[k] * e / l * .5 + S[k] * f / w * .5 + U[k] * (y + .16) / h * .45), m = Math.hypot(...n); g.v(...p, n[0] / m, n[1] / m, n[2] / m, p[0] * .7, p[2] * .7, one, a * (1 - .35 * v)); } for (let i = 0; i < nu; i++) { const k = (i + 1) % nu; g.i.push(st, st + 1 + k, st + 1 + i); for (let j = 1; j < nv; j++) { const a0 = st + 1 + (j - 1) * nu, b0 = a0 + nu; g.i.push(a0 + i, a0 + k, b0 + i, a0 + k, b0 + k, b0 + i); } } };
  t.cards.forEach((c, i) => { if ((i * .618 + .2) % 1 > keep) return; const big = 1 + (1 - keep) * .45, L = c.len, ca = cos(c.a), sa = sin(c.a), cd = cos(c.dr), sd = sin(c.dr), D = [ca * cd, sd, sa * cd], S = [-sa, 0, ca], U = [-ca * sd, cd, -sa * sd], k = R(.50, .70), C = [0, 1, 2].map(e => c.p[e] + D[e] * L * k + U[e] * .01); dome(C, D, S, U, L * R(.30, .42) * big, L * R(.13, .20) * big + .03, L * R(.07, .115) * fat + .02, .74 + .26 * R()); if (nv > 2 && L > 1.2) for (const q of [-1, 1]) if (R() < .6) { const u = R(.62, .84), o = L * R(.17, .26) * q; dome([0, 1, 2].map(e => c.p[e] + D[e] * L * u + S[e] * o + U[e] * -.02), D, S, U, L * R(.13, .19), L * R(.07, .10) + .02, L * .06 * fat + .02, .72 + .2 * R()); } });
  const top = t.cards.at(-1).p; dome([top[0], t.H * .97, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0], .13, .13, .20, 1); return g.geometry();
}
export class Pines {
  // trees: [{ x, y, z, s, ry, seed, c }]; far: trees beyond the edge of the map, never close and never casting a shadow
  constructor(W, trees, far, big) {
    const R = W.R, sheet = W.sheet, sway = [.10, 0, 3, .09], wood = W.mat({ snow: 1, sway, bump: 1.2 }), leaf = W.mat({ cut: sheet, leaf: 1, tint: 1, snow: 1, sway: [.13, .03, 3, .09], side: THREE.DoubleSide }), snow = W.mat({ sway: [.13, 0, 3, .09], spark: 1, bump: .7 }); this.sets = []; const shapes = [[1, 11.5, 3.0, 15, 9, .22], [2, 13, 2.9, 17, 9, .24], [3, 9.5, 2.9, 13, 9, .20]].map(a => grow(...a)), cell = 40;
    shapes.forEach((t, i) => { const L = trees.filter(q => (q.seed || 0) % 3 === i), F = far.filter(q => (q.seed || 0) % 3 === i), w = t.g.geometry(), a = leafGeo(t, sheet, 1), b = leafGeo(t, sheet, .5), c = leafGeo(t, sheet, .26), lite = R.qualityId === 'low', p = lite ? pads(t, i, .86, 6, 2, 1.05) : pads(t, i, .94, 8, 3), q = lite ? pads(t, i, .5, 5, 1, 1.3) : pads(t, i, .62, 6, 2, 1.2), far0 = lite ? pads(t, i, .24, 4, 1, 2) : pads(t, i, .34, 5, 1, 1.7); if (L.length) this.sets.push(new Scatter(R, wood, [[w, 60], [null, 1e9]], L, { cast: true, cell }), new Scatter(R, leaf, [[a, 24], [b, 56], [c, 1e9]], L, { cast: true, dens: .7, cell, sway: 1 }), new Scatter(R, snow, [[p, 22], [q, 60], [far0, 1e9]], L, { cell, sway: 1 })); if (F.length) this.sets.push(new Scatter(R, leaf, [[c, 1e9]], F, { cell: 170, sway: 1 }), new Scatter(R, snow, [[far0, 1e9]], F, { cell: 170, sway: 1 })); });
    if (big) { const t = grow(9, big.H, big.wide, 31, 17, .34), at = [{ x: big.x, y: big.y, z: big.z, s: 1, ry: .3, c: [.44, .60, .48] }]; this.big = t; this.sets.push(new Scatter(R, wood, [[t.g.geometry(), 1e9]], at, { cast: true }), new Scatter(R, leaf, [[leafGeo(t, sheet, 1), 1e9]], at, { cast: true, dens: .8, sway: 1 }), new Scatter(R, snow, [[R.qualityId === 'low' ? pads(t, 9, .56, 6, 2, .9) : pads(t, 9, .60, 9, 3, .85), 1e9]], at, { sway: 1 })); }
  }
  update(c) { for (const s of this.sets) s.pick(c); }
}
// how far out the boughs of the great fir reach at height y, and how high their ends hang
export const bough = (H, wide, y) => { const t = max(0, min(1, (y / H - .10) / .875)) ** (1 / .94), l = wide * (1 - t) ** .82 + .10 * wide * (1 - t) + .16, d = -.52 + .92 * t ** 1.5; return [l * cos(d) * .92, y + sin(d) * l * .92]; };
void sin;
