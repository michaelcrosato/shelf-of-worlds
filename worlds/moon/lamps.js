// The light inside: four sets of lamps worked out once (the dim red ones, the main ones, the greenhouse, the radio desk) and mixed as the base wakes up.
import { THREE } from '../../engine/world.js';
import { makeLighting, useLighting } from '../../engine/gfx/lightgrid.js';
import * as P from './plan.js';
const { max, min, hypot, abs, floor } = Math, { HUB, BUNK, GREEN, LOCK, GARAGE } = P;
// is this spot indoors? pad: how much wider to count
export const indoors = (x, z, pad = 0) => hypot(x - HUB.x, z - HUB.z) < HUB.r - .15 + pad || hypot(x - BUNK.x,
  z - BUNK.z) < BUNK.r - .1 + pad || abs(x) < LOCK.w + pad && z > -1 && z < LOCK.z1 + pad || x > 6 && x < GREEN.x1 + pad && abs(z - GREEN.z) < (x > GREEN.x0 - pad ? GREEN.r : 1.25) + pad || x > BUNK.x && x < 0 && abs(z - (BUNK.z + (x - BUNK.x) / (HUB.x - BUNK.x) * (HUB.z - BUNK.z))) < 1.25 + pad;
export function* lamps(W) {
  const cell = .8, org = [-27.2, .3, -17.2], n = [72, 7, 36], grid = { cell, org, n, bounce: .42, rays: 14, sky: [0, 0, 0] }, S = [{ b: [-60, -2, -60, 60, .12, 60] }], q = .8;
  // everything that is not a room counts as wall, one strip after another
  for (let i = 0; i < n[0]; i++) { const x = org[0] + i * cell; if (x < -19 || x > 29.5) continue; let a = null; for (let k = 0; k <= n[2]; k++) { const z = org[2] + k * cell, wall = k < n[2] && z < 4.4 && !indoors(x, z, .25); if (wall && a === null) a = z; if (!wall && a !== null) { S.push({ b: [x - q / 2, 0, a - q / 2, x + q / 2, 6, z - q / 2] }); a = null; } } }
  const sets = []; for (const k of [0, 1, 2, 3]) { const L = W.lampList.filter(l => l.k === k).map(l => ({ p: l.p, c: l.c, i: l.i, r: l.r ?? .25, n: l.n })), li = makeLighting({ lights: L, solids: S, reach: 12, grid }); for (const f of li.build()) { void f; yield; } sets.push(li.base); if (k === 0) { useLighting(W.R, li); } }
  // fade to nothing at the edge of the grid and out of doors, so that no lamp reaches through a wall
  const N = n[0] * n[1] * n[2], fade = new Float32Array(N); for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { const x = org[0] + i * cell, z = org[2] + k * cell, e = min(i, n[0] - 1 - i, k, n[2] - 1 - k), yard = hypot(x - GARAGE.x, z - GARAGE.z) < 5.2 ? 1 : 0;
    fade[(k * n[1] + j) * n[0] + i] = e < 1 ? 0 : max(yard, indoors(x, z, .1) ? 1 : indoors(x, z, .95) ? .45 : z > 3 && abs(x) < 4 ? .5 * max(0, 1 - (z - 3) / 5) : 0); }
  const U = W.R.U, vol = [U.uVolR, U.uVolG, U.uVolB, U.uVolC].map(u => u.value), H = THREE.DataUtils.toHalfFloat, was = [-1, -1, -1, -1];
  // how strong each set is now: [emergency, main, green, radio]. Does nothing when nothing has changed
  W.mixLamps = w => { if (w.every((v, i) => abs(v - was[i]) < .012)) return; w.forEach((v, i) => { was[i] = v; }); const a = vol.map(t => t.image.data);
    for (let i = 0; i < N; i++) { const f = fade[i]; for (let c = 0; c < 3; c++) { const o = i * 12 + c * 4; for (let e = 0; e < 4; e++) { const v = f ? f * (w[0] * sets[0][o + e] + w[1] * sets[1][o + e] + w[2] * sets[2][o + e] + w[3] * sets[3][o + e]) : 0, h = H(v); a[c][i * 4 + e] = h; if (!e) a[3][i * 4 + c] = h; } } } for (const t of vol) t.needsUpdate = true; };
}
void floor;
