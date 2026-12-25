// What stops you: rock faces, the trestle's planks to stand on, and the timbers along its sides.
import { ROAD, AT, EDGE_AT, guarded, onRoad, onTrestle, roadY, rock, whichRock, solid } from './plan.js';
const { hypot, abs, atan2, max } = Math;
export const deckY = (x, z) => { const q = onRoad(x, z, {}); return q ? roadY(q) : -99; };
export function harden(S) {
  S.height = solid; for (const p of ROAD.P) if (p.s > AT.tres0 - 3 && p.s < AT.tres1 + 3) S.deck(p.x, p.z, p.w * 2 + 1.2, ROAD.step + .9, deckY, { ry: atan2(p.tx, p.tz), kind: 'wood' });
  const old = S.push.bind(S), q = {}; S.push = (p, r, y = 0, tall = 1.7, step = .42) => {
    let hit = old(p, r, y, tall, step), n = 0; for (let k = 0; k < 2; k++) { const d = rock(p.x, p.z); if (d >= r) break; const R = whichRock(p.x, p.z); if (!R || y > R.top - 1.2) break; const e = 1.2; let gx = rock(p.x + e, p.z) - rock(p.x - e, p.z), gz = rock(p.x, p.z + e) - rock(p.x, p.z - e); const l = hypot(gx, gz) || 1;
      gx /= l; gz /= l; const m = r - d; p.x += gx * m; p.z += gz * m; hit += m; n++; S.nx = gx; S.nz = gz; S.what = ROCK; }
    if (r > .7 && onRoad(p.x, p.z, q) && abs(y - .4 - q.y) < 1.6) { const s = q.d > 0 ? 1 : -1, over = abs(q.d) - (q.w + EDGE_AT - .28 - r); if (over > 0 && over < 1.6 && guarded(q.s, s)) { p.x += q.tz * over * s; p.z -= q.tx * over * s; hit += over; S.nx = q.tz * s; S.nz = -q.tx * s; S.what = ROCK; } }
    if (onRoad(p.x, p.z, q) && onTrestle(q.s) && abs(y - q.y) < 2.2) { const lim = max(.3, q.w - .12 - r), over = abs(q.d) - lim; if (over > 0) { const s = q.d > 0 ? 1 : -1; p.x += q.tz * over * s; p.z -= q.tx * over * s; hit += over; S.nx = q.tz * s; S.nz = -q.tx * s; S.what = RAILS; } } void n; return hit; };
  return S;
}
export const ROCK = { rock: 1 }, RAILS = { rails: 1 };
