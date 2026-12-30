// The evening's light, worked out once into a grid: four table lamps, the string between them, and every small lamp of the nine models.
import * as THREE from 'three';
import { makeLighting, useLighting } from '../../engine/gfx/lightgrid.js';
import { LAMPS, GLOWS } from './table.js';
import { TABLE, BOOKS } from './plan.js';
// what glows on the big lamps and behind the window panes follows the hour; every other small light keeps its own
export const SHADE = { value: 1 }, PANE = { value: new THREE.Vector3(1, 1, 1) };
export function shine(m, o) { if (!o.shade && !o.pane) return; m.uniforms.uShade = o.pane ? PANE : SHADE; m.fragmentShader = m.fragmentShader.replace('void main(){', `uniform ${o.pane ? 'vec3' : 'float'} uShade;\nvoid main(){`).replaceAll('*vFx.x;', '*vFx.x*uShade;'); }
export function* light(W) {
  const L = [], S = [{ b: [TABLE.x0, -3, TABLE.z0, TABLE.x1, 0, TABLE.z1] }, { b: [BOOKS.x - BOOKS.w / 2, 0, BOOKS.z - BOOKS.d / 2, BOOKS.x + BOOKS.w / 2, BOOKS.y, BOOKS.z + BOOKS.d / 2] }];
  for (const q of LAMPS) { L.push({ p: [q.x, q.h - 1, q.z], c: q.c, i: q.i, r: 1.2, n: q.kind === 'paper' ? null : [0, -1, 0] }); if (q.kind !== 'paper') L.push({ p: [q.x, q.h + 2.6, q.z], c: q.c, i: q.i * .5, r: 1, n: [0, 1, 0] }); S.push({ b: [q.x - 1.2, 0, q.z - 1.2, q.x + 1.2, 2.6, q.z + 1.2] }); }
  GLOWS.forEach((g, i) => { if (i % 3 === 1) L.push({ p: [g[0], g[1] - .3, g[2]], c: [1, .62, .30], i: 1.3, r: .5 }); });
  L.push({ p: [58, 40, -76], c: [1, .56, .26], i: 260, r: 4 }, { p: [84, 6, -20], c: [1, .5, .24], i: 200, r: 4 }, { p: [-34, 26, -80], c: [.30, .50, 1], i: 620, r: 6, t: 'finale' }); for (const B of W.boards) { for (const l of B.lamps) L.push({ ...l, i: l.i * .62, t: 'finale' }); for (const b of B.solids) S.push({ b }); }
  const li = makeLighting({ lights: L, solids: S, reach: 70, grid: { cell: 1.8, org: [-42, .5, -36], n: [48, 9, 41], bounce: .40, rays: 18, sky: [.004, .006, .010] } }); for (const f of li.build()) { void f; yield; } const set = useLighting(W.R, li); W.lamps = (big, small) => { const q = Math.max(.03, big); set.dim = q; set(small / q); }; W.lamps(1, 1);
}
