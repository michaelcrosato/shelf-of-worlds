// Someone who knows the way: follows a line of places over the roofs with a stick, a sprint button and a jump, as a player would. Used by the tests and by tune.
const { hypot, atan2, sin, cos, PI, min } = Math, wrap = a => atan2(sin(a), cos(a));
export class Bot {
  // o: skill 0..1 (how late it jumps), device
  constructor(W, line, o = {}) { this.W = W; this.line = line; this.i = 0; this.o = o; this.t = 0; this.stuck = 0; this.best = 1e9; this.caught = 0; this.log = []; }
  get done() { return this.i >= this.line.length; }
  // returns { yaw, y: how hard the stick is pushed, run, jump }
  think(dt) {
    const m = this.W.me, F = this.W.feet, S = this.W.space, L = this.line; this.t += dt; if (F.mode === 'caught') { this.back = 1; return { yaw: m.ry + PI, x: 0, y: 0, run: false, jump: false }; }
      if (this.back) { this.back = 0; this.caught++; this.log.push(['caught', this.i, m.x.toFixed(1), m.z.toFixed(1)]); let b = 0, bd = 1e9; for (let k = 0; k <= this.i; k++) { const d = hypot(L[k][0] - m.x, L[k][1] - m.z) + Math.abs(S.floor(L[k][0], L[k][1], m.y + 2) - m.y) * 2; if (d < bd) { bd = d; b = k; } } this.i = b; this.best = 1e9; }
    let g = L[this.i], dx = g[0] - m.x, dz = g[1] - m.z, d = hypot(dx, dz); const p = L[this.i - 1] || [m.x, m.z], al = (g[0] - p[0]) * dx + (g[1] - p[1]) * dz;
      if (d < (g[2] || (F.ground ? .9 : 1.3)) || (al < 0 && d < 3.2)) { this.i++; this.best = 1e9; this.stuck = 0; if (this.done) return { yaw: m.ry + PI, x: 0, y: 0, run: false, jump: false }; g = L[this.i]; dx = g[0] - m.x; dz = g[1] - m.z; d = hypot(dx, dz); }
    if (d < this.best - .25) { this.best = d; this.stuck = 0; } else this.stuck += dt; const yaw = atan2(dx, dz) + PI, sp = F.speed, ux = sp > 1 ? F.vx / sp : dx / d, uz = sp > 1 ? F.vz / sp : dz / d; let jump = false, act = false;
    if (F.ground && !F.mode && sp > 2) { const e = .30 + sp * (this.o.early ?? .035), low = q => m.y - S.floor(m.x + ux * q, m.z + uz * q, m.y); if (low(e) > 1.2) { let near = 9; for (let q = e; q < e + 1.1; q += .3) near = min(near, low(q)); if (near > 2.6 || d > 4 && low(3) > 3) jump = true; } }
    if (F.mode === 'wall' && F.t > 1.0 || F.mode === 'hang' && F.t > .08) jump = true; if (F.mode === 'swing' && F.t > .45) jump = this.o.clean !== false; if (this.stuck > 1.2 && F.ground) { jump = (this.t * 2 | 0) & 1; }
    if (this.o.pause) act = this.o.pause(this); return { yaw, x: 0, y: -1, run: !g[3], jump, act };
  }
}
void wrap;
