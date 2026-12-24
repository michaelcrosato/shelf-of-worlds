// What is solid in a world, and what can be stood on. Everything is a turned box or a post with a bottom and a top, kept on a grid
// so that asking about one place only looks at what is near it.
//
//   const S = new Space({ height: (x, z) => y, bounds: [x0, z0, x1, z1] });
//   S.box(x, z, w, d, { y0, y1, ry }); S.post(x, z, r, { y0, y1 }); S.deck(x, z, w, d, top, { ry });   top: a number or (x, z) => y
const { sin, cos, max, min, abs, hypot, floor } = Math, CELL = 4;
export class Space {
  constructor(o = {}) { this.height = o.height || (() => 0); this.bounds = o.bounds || [-1e4, -1e4, 1e4, 1e4]; this.grid = new Map(); this.movers = []; this.out = []; this.stamp = 0; this.kind = o.kind || (() => 'stone'); this.count = 0; }
  put(s, r) { const e = r + .8; for (let i = floor((s.x - e) / CELL); i <= floor((s.x + e) / CELL); i++) for (let j = floor((s.z - e) / CELL); j <= floor((s.z + e) / CELL); j++) { const c = abs(s.c ?? 1), k = abs(s.s ?? 0), hx = (s.hw ?? s.r) * c + (s.hd ?? 0) * k + .8, hz = (s.hd ?? s.r) * c + (s.hw ?? 0) * k + .8; if (s.hw && ((i + 1) * CELL < s.x - hx || i * CELL > s.x + hx || (j + 1) * CELL < s.z - hz || j * CELL > s.z + hz)) continue; const q = i + ',' + j; let L = this.grid.get(q); if (!L) this.grid.set(q, L = []); L.push(s); } this.count++; return s; }
  box(x, z, w, d, o = {}) { const g = this.height(x, z); return this.put({ x, z, hw: w / 2, hd: d / 2, c: cos(o.ry || 0), s: sin(o.ry || 0), y0: o.y0 ?? g - 1, y1: o.y1 ?? g + 3, cam: o.cam !== false, thin: o.thin, kind: o.kind }, hypot(w, d) / 2); }
  post(x, z, r, o = {}) { const g = this.height(x, z); return this.put({ x, z, r, y0: o.y0 ?? g - 1, y1: o.y1 ?? g + 3, cam: !!o.cam }, r); }
  wall(x0, z0, x1, z1, t = .3, o = {}) { return this.box((x0 + x1) / 2, (z0 + z1) / 2, hypot(x1 - x0, z1 - z0), t, { ...o, ry: Math.atan2(-(z1 - z0), x1 - x0) }); }
  // a top to stand on. rail: how far in from the edge it stops counting
  deck(x, z, w, d, top, o = {}) { return this.put({ x, z, hw: w / 2, hd: d / 2, c: cos(o.ry || 0), s: sin(o.ry || 0), deck: 1, top: typeof top === 'function' ? top : () => top, kind: o.kind || 'wood', y0: 0, y1: 0 }, hypot(w, d) / 2); }
  near(x, z) { return this.grid.get(floor(x / CELL) + ',' + floor(z / CELL)) || this.out; }
  // the highest thing under your feet that you could step onto from height y
  floor(x, z, y = 1e4, step = .5) { let h = this.height(x, z), k = null; for (const s of this.near(x, z)) { if (!s.deck) continue; const dx = x - s.x, dz = z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c; if (abs(lx) > s.hw || abs(lz) > s.hd) continue; const t = s.top(x, z); if (t > h && t <= y + step) { h = t; k = s.kind; } } this.under = k || this.kind(x, z); return h; }
  // move a round body out of anything solid. p: { x, z }. Returns how much it was pushed, and leaves the way in this.nx, nz
  push(p, r, y = 0, tall = 1.7, step = .42) {
    let hit = 0; this.nx = this.nz = 0; this.what = null; for (let it = 0; it < 3; it++) { let moved = false; const L = this.near(p.x, p.z), M = this.movers; for (let i = 0; i < L.length + M.length; i++) { const s = i < L.length ? L[i] : M[i - L.length]; if (s.deck || s.off || s === p.self || y + step > s.y1 || y + tall < s.y0) continue; let nx, nz, k; const dx = p.x - s.x, dz = p.z - s.z;
      if (s.r) { const d = hypot(dx, dz), R = r + s.r; if (d >= R) continue; nx = d ? dx / d : 1; nz = d ? dz / d : 0; k = R - d; } else { const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c, cx = max(-s.hw, min(s.hw, lx)), cz = max(-s.hd, min(s.hd, lz)); let ex = lx - cx, ez = lz - cz; const d = hypot(ex, ez); if (d >= r) continue; if (d > 1e-5) { ex /= d; ez /= d; k = r - d; } else { const ax = s.hw - abs(lx), az = s.hd - abs(lz); if (ax < az) { ex = lx < 0 ? -1 : 1; ez = 0; k = ax + r; } else { ez = lz < 0 ? -1 : 1; ex = 0; k = az + r; } } nx = ex * s.c + ez * s.s; nz = -ex * s.s + ez * s.c; }
      p.x += nx * k; p.z += nz * k; hit += k; this.nx = nx; this.nz = nz; this.what = s; moved = true; } if (!moved) break; }
    const b = this.bounds; if (p.x < b[0] + r) { hit += b[0] + r - p.x; p.x = b[0] + r; this.nx = 1; this.nz = 0; } if (p.x > b[2] - r) { hit += p.x - b[2] + r; p.x = b[2] - r; this.nx = -1; this.nz = 0; } if (p.z < b[1] + r) { hit += b[1] + r - p.z; p.z = b[1] + r; this.nz = 1; this.nx = 0; } if (p.z > b[3] - r) { hit += p.z - b[3] + r; p.z = b[3] - r; this.nz = -1; this.nx = 0; } return hit;
  }
  inside(x, y, z, r = 0) { for (const s of this.near(x, z)) { if (s.deck) { if (!s.solid) continue; } if (!s.cam || s.deck || y < s.y0 - r || y > s.y1 + r) continue; const dx = x - s.x, dz = z - s.z; if (s.r) { if (dx * dx + dz * dz < (s.r + r) ** 2) return true; } else if (abs(dx * s.c - dz * s.s) < s.hw + r && abs(dx * s.s + dz * s.c) < s.hd + r) return true; } return false; }
  // how far a view from a to b gets before something is in the way: 0..1
  clear(ax, ay, az, bx, by, bz, r = .18) { const L = hypot(bx - ax, by - ay, bz - az), n = Math.ceil(L / .22); for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t; if (y < this.height(x, z) + r || this.inside(x, y, z, r)) return max(0, (i - 1) / n); } return 1; }
  mover(s) { this.movers.push(s); return s; }
}
