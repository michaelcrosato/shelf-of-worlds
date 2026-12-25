// What stops you: tunnel walls, the rims of holes in the ground, and the roofs you can walk over.
import { BURROWS, TUBE, CAVE, land, inBurrow } from './plan.js';
const { hypot, abs, atan2, max, min } = Math, Q = { s: 0, d: 0 };
export const ROCK = { rock: 1 };
export function harden(S) {
  // the ground over a tunnel is a deck; it is not there over the open mouth or the hole in the roof
  for (const b of BURROWS) for (let s = 4; s < b.len; s += 7) { const w = b.w(s) + 3, [x, z] = b.at(s + 3.5), top = (X, Z) => { const g = land(X, Z), k = b.kind(X, Z, g); return k === 2 ? g : -99; }; if (w > 1) S.deck(x, z, w * 2 + 5, 11, top, { ry: atan2(b.ux, b.uz), kind: 'dust' }); }
  const push = S.push.bind(S), inside = S.inside.bind(S);
  S.push = (p, r, y = 0, tall = 1.7, step = .42) => { let hit = push(p, r, y, tall, step);
    for (const b of BURROWS) if (b.near(p.x, p.z)) { const q = b.find(p.x, p.z, Q); if (q.s < 0 || q.s > b.len + 2) continue; const w = b.w(q.s), f = b.f(q.s); if (y > f + b.c(q.s) + 1 || abs(q.d) > w + 1.2) continue; const g = land(p.x, p.z), [ex, ez] = b.at(q.s, (w + .6) * (q.d < 0 ? -1 : 1)); void g;
      if (land(ex, ez) < f + 1.6 && b.kind(p.x, p.z, land(p.x, p.z)) < 2) continue; // out in the open, before the walls begin
      const lim = max(.25, w * .93 - r), over = abs(q.d) - lim; if (over > 0) { const e = q.d > 0 ? -1 : 1, nx = -b.uz * e, nz = b.ux * e; p.x += nx * over; p.z += nz * over; S.nx = nx; S.nz = nz; S.what = ROCK; hit += over; }
      if (b === CAVE && q.s > 55.5 - r) { const o = q.s - 55.5 + r; p.x -= b.ux * o; p.z -= b.uz * o; S.nx = -b.ux; S.nz = -b.uz; S.what = ROCK; hit += o; } }
    return hit; };
  S.inside = (x, y, z, r = 0) => { for (const b of BURROWS) if (b.near(x, z)) { const g = land(x, z); if (y > g + r) break; const k = b.kind(x, z, g); if (k === 1 || k === 2) { const q = b.find(x, z, Q); if (y > b.f(q.s) + b.arch(q.s, q.d) * .96 - r) return y < g + r && k === 2 || y < g - .4; if (b === CAVE && q.s > 55) return true; } } return inside(x, y, z, r); };
  return S;
}
void TUBE; void inBurrow; void min;
export const overSpace = S => (x, z) => S.floor(x, z, 1e3);
