// Lamp light for the toy room: worked out once into a grid (engine/gfx/lightgrid.js). The window is in it too, as a big soft light, because
// a rainy sky lights a room from every pane at once; the slanting daylight with real shadows comes on top of that from the sun lamp in "look".
import * as THREE from 'three';
import { makeLighting, useLighting } from '../../engine/gfx/lightgrid.js';
import { ROOM, WINDOW, BED, DESK, HOUSE, THEATRE, SHELF, DRAWERS } from './plan.js';
import { LAMPS } from './room.js';
import { LAMP, TASKS } from './nightplan.js';
export const DESKLAMP = { base: [33.6, DESK.top, -42.4], head: [28.2, DESK.top + 9.4, -37.4] }, TORCH = { x: -36, y: .95, z: -38.5, ry: .62 };
const { sin, cos, max } = Math;
export function* lamps(W) {
  const L = [], add = (p, c, i, o = {}) => L.push({ p, c, i, r: .4, ...o }), Q = WINDOW, w = Q.x1 - Q.x0, h = Q.y1 - Q.y0;
  for (const a of [.2, .5, .8]) for (const b of [.25, .72]) add([Q.x0 + w * a, Q.y0 + h * b, ROOM.z0 + 1.2], [.52, .70, .98], 30, { n: [0, -.35, 1], r: 6 });
  const desk = [{ p: [DESKLAMP.head[0], DESKLAMP.head[1] - .8, DESKLAMP.head[2]], c: [1, .60, .27], i: 105, n: [-.18, -1, .10], r: .8 }, { p: [DESKLAMP.head[0] - .6, DESKLAMP.head[1] + 3, DESKLAMP.head[2]], c: [1, .62, .30], i: 16, r: 1 }];
  for (const l of LAMPS) add([l.p[0], l.p[1], l.p[2]], l.c, 34 * l.r / 2.2, { r: l.r }); for (const [x, y, z, c, i] of [[34.6, 4.7, -9.4, [1, .66, .32], 9], [34.6, 4.7, -1.4, [1, .74, .42], 9], [34.6, 10.4, -9.4, [1, .56, .40], 7], [34.6, 10.4, -1.4, [.96, .78, .48], 7]]) add([x, y, z], c, i, { r: .3 });
  // the torch: a string of small lights along its beam
  const s = sin(TORCH.ry), c = cos(TORCH.ry); for (let i = 0; i < 9; i++) { const d = 3 + i * 4.2; add([TORCH.x + s * d, 1.1 + i * .06, TORCH.z + c * d], [1, .86, .58], 3.2 + i * 1.0, { r: 1 }); }
  add([8, 1.2, 45.4], [1, .56, .24], 7, { r: 4, n: [0, .1, -1] }); // the hall light under the door
  add([4, 30, 30], [1, .66, .40], 110, { r: 3 }); add([-17.6, 3.0, 42.6], [1, .50, .28], 34, { r: 1.2 }); add([19.2, 3.0, 40.6], [1, .70, .38], 30, { r: 1.2 }); add([-31.5, 15, 31], [1, .66, .36], 40, { r: 2 }); // warmth from the house beyond, so that the south end is never cold
  // the show
  const T = THEATRE; for (const x of [-5, -1.7, 1.7, 5]) add([T.x + x, T.y + 1.0, T.z + T.d / 2 - .3], [1, .58, .26], 8, { t: 'finale', r: .5 }); add([T.x - 4, T.y + T.h - 2, T.z + 2.4], [1, .42, .62], 22, { t: 'finale', n: [.3, -1, -.3], r: .5 }); add([T.x + 4, T.y + T.h - 2, T.z + 2.4], [.42, .66, 1], 22, { t: 'finale', n: [-.3, -1, -.3], r: .5 });
    add([T.x, 8, T.z + 12], [1, .66, .34], 26, { t: 'finale', r: 1 });
  const B = BED, D = DESK, H = HOUSE, box = (x0, y0, z0, x1, y1, z1) => ({ b: [x0, y0, z0, x1, y1, z1] }),
    S = [box(-60, -4, -60, 60, 0, 60), box(B.x0, B.under, B.z0, B.x1, B.top, B.z1), box(D.x0, D.top - 1, D.z0, D.x1, D.top, D.z1), box(DRAWERS[0].x0, 0, D.z0, D.x1, D.top - 1, D.z1), ...DRAWERS.map(q => box(q.x0, q.y - 3.2, q.z0, q.x1, q.y, q.z1)), box(H.x0, H.g, H.z0, H.x1, H.g + .1, H.z1), box(H.x0, H.f1 - .5, H.z0, H.x1, H.f1, H.z1),
    box(H.x0, H.f2 - .4, H.z0, H.x1, H.f2 + 3, H.z1), box(H.x0 + 9.6, 0, H.z0, H.x1, 14, H.z1), box(H.x0, 0, H.z0 - .4, H.x1, 14, H.z0 + .2), box(H.x0, 0, H.z1 - .2, H.x1, 14, H.z1 + .4), box(H.x0, 0, (H.z0 + H.z1) / 2 - .2, H.x1, 11.4, (H.z0 + H.z1) / 2 + .2),
    box(T.x - T.w / 2, 0, T.z - T.d / 2, T.x + T.w / 2, T.y, T.z + T.d / 2), box(T.x - T.w / 2, T.y, T.z - T.d / 2, T.x + T.w / 2, T.y + T.h, T.z - T.d / 2 + .8), box(SHELF.x0, 0, SHELF.z0, SHELF.x1, 34, SHELF.z1), box(WINDOW.x0 - 3, 13.4, ROOM.z0, WINDOW.x1 + 1, WINDOW.sill, WINDOW.out), box(-10, 0, ROOM.z0, 12, 11.4, ROOM.z0 + 3)];
  const cell = 2, grid = { cell, org: [-40.5, .55, -46.6], n: [42, 17, 48], bounce: .42, rays: 20, sky: [0, 0, 0] }, li = makeLighting({ lights: L, solids: S, reach: 90, grid }), ld = makeLighting({ lights: desk, solids: S, reach: 60, grid: { ...grid, rays: 14 } }); for (const q of [li, ld]) for (const f of q.build()) { void f; yield; }
  // three sets of light in one grid: what is always on, the show (f), and the desk lamp (d)
  useLighting(W.R, li); const vol = ['uVolR', 'uVolG', 'uVolB', 'uVolC'].map(k => W.R.U[k].value), H2 = THREE.DataUtils.toHalfFloat, n = grid.n[0] * grid.n[1] * grid.n[2]; W.lit = [0, 1];
    W.lightRoom = { S, grid }; W.dusk = { day: 1, night: 0, glow: 0 };
    W.light = (f = W.lit[0], d = W.lit[1]) => { W.lit = [f, d]; const { base, fin } = li, db = ld.base, a = vol.map(t => t.image.data), K = W.dusk, N = W.nightGrid, y = K.day, q = N ? K.night : 0, g = N ? K.glow : 0; f *= max(y, .35); d *= y;
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const o = i * 12 + c * 4; for (let e = 0; e < 4; e++) { const v = y * base[o + e] + f * fin[o + e] + d * db[o + e] + (q ? q * N.base[o + e] : 0) + (g ? g * N.fin[o + e] : 0), h = H2(v); a[c][i * 4 + e] = h; if (!e) a[3][i * 4 + c] = h; } } for (const t of vol) t.needsUpdate = true; }; W.light(0, 1);
}

// after bedtime: the moon at the panes, one night lamp, embers in the dolls' house and at the five places; and (glow) the small lights of the great run, all over the room
export function* nightLight(W) {
  if (W.nightGrid) return; const { S, grid } = W.lightRoom, Q = WINDOW, L = [], add = (p, c, i, o = {}) => L.push({ p, c, i, r: .5, ...o }); for (const a of [.2, .5, .8]) for (const b of [.3, .75]) add([Q.x0 + (Q.x1 - Q.x0) * a, Q.y0 + (Q.y1 - Q.y0) * b, ROOM.z0 + 1.2], [.30, .48, 1], 11, { n: [0, -.35, 1], r: 6 });
  add([LAMP.x, 2.4, LAMP.z], [1, .58, .26], 15, { r: 1.2 }); add([LAMP.x, 7.4, LAMP.z], [1, .62, .32], 26, { r: 1.5 }); for (const [x, y, z, i] of [[34.6, 4.7, -9.4, 4.4], [34.6, 4.7, -1.4, 3.4], [34.6, 10.4, -9.4, 3.4], [34.6, 10.4, -1.4, 4]]) add([x, y, z], [1, .55, .24], i, { r: .3 }); for (const t of TASKS) add([t.foot[0] + cos(t.foot[2]) * 1.5, 1.6, t.foot[1] - sin(t.foot[2]) * 1.5], [1, .54, .22], 5.5, { r: .5 }); for (const [x, z] of [[-17.6, 42.6], [19.2, 40.6]]) add([x, 3, z], [1, .5, .26], 7, { r: 1 }); add([8, 1.2, 45.4], [1, .56, .24], 9, { r: 4, n: [0, .1, -1] }); add([-20.5, 21.5, -31], [.66, .66, 1], 22, { r: 2 }); add([-31, 10, 38.5], [1, .70, .42], 6, { r: .6 }); add([4.6, 19.5, -40.6], [1, .62, .34], 5, { r: .8 }); add([-18.6, 15.5, 2.5], [1, .62, .34], 5, { r: .8 }); const s = sin(TORCH.ry), c = cos(TORCH.ry); for (let i = 0; i < 6; i++) { const d = 3 + i * 6.2; add([TORCH.x + s * d, 1.2, TORCH.z + c * d], [1, .80, .50], 1.8, { r: 1 }); }
  for (const l of LAMPS) add([l.p[0], l.p[1], l.p[2]], l.c, 26 * l.r / 2.2, { t: 'finale', r: l.r }); for (let i = 0; i < 9; i++) add([-26 + i * 7, 22 - i * 1.7, [-20, -32, -34, -30, -14, 0, 14, 25, 18][i]], [1, .66, .36], 15, { t: 'finale', r: 1 }); const li = makeLighting({ lights: L, solids: S, reach: 80, grid: { ...grid, rays: 12 } }); for (const f of li.build()) { void f; yield; } W.nightGrid = li;
}
