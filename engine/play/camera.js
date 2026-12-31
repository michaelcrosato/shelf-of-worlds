// The camera that follows you. It sits behind a shoulder, swings with the right stick, mouse or thumb, keeps out of walls,
// drifts back behind you when you move and leave it alone, and widens a little with speed.
import { len3 } from '../fast.js';
const { sin, cos, max, min, abs, PI, exp, hypot } = Math, wrap = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
export class Follow {
  constructor(camera, space, o = {}) { this.c = camera; this.space = space; this.yaw = o.yaw || 0; this.pitch = o.pitch ?? .16; this.set(o); this.d = this.dist; this.zoom = 1; this.idle = 9; this.y = null; this.kick = 0; this.shake = 0; this.t = 0; this.fx = 0; this.half = false; this.to = this.toT = 0; }
  static calm = false; // less movement: no widening with speed (engine/ui/settings.js sets it)
  // o: dist, up (height of what it looks at), side (over a shoulder), low/high (pitch limits), fov, lazy (how firmly it goes back behind you)
  set(o) { this.dist = o.dist ?? 4.6; this.up = o.up ?? 1.45; this.side = o.side ?? .35; this.low = o.low ?? -.55; this.high = o.high ?? 1.15; this.fov = o.fov ?? 52; this.lazy = o.lazy ?? 1; this.rest = o.rest ?? .14; this.free = o.free; this.wide = o.wide ?? 7; this.stiff = o.stiff ?? 12; }
  // t: { x, y, z, ry, speed, fast (0..1) }
  update(dt, t, look, zoom, assist = 1) {
    this.t += dt; const c = this.c, moved = abs(look.x) + abs(look.y) > .0006; this.yaw = wrap(this.yaw - look.x); this.pitch = max(this.low, min(this.high, this.pitch + look.y)); this.idle = moved ? 0 : this.idle + dt; if (zoom) this.zoom = max(.45, min(2.2, this.zoom * (1 + zoom * .12)));
    // a glance (below) turns the view by itself for a moment; any touch of the look stick ends it
    if (this.toT > 0) { if (moved) this.toT = 0; else { this.toT -= dt; this.idle = 0; this.yaw = wrap(this.yaw + wrap(this.to - this.yaw) * (1 - exp(-dt * 4.5))); } }
    // drift back behind the way you go
    if (this.idle > (this.lazy > 1.5 ? .5 : 1.1) && t.speed > .5 && assist > 0) { const want = wrap(t.ry + PI - this.yaw), side = abs(sin(want)), k = min(1, (this.idle - .5) * .7) * assist * this.lazy * (abs(want) > 2.6 && this.lazy <= 1 ? 0 : 1); this.yaw = wrap(this.yaw + (this.lazy > 1 ? want : Math.sign(want) * min(abs(want), side * 1.2)) * (1 - exp(-dt * 1.35 * k * min(1, t.speed / 3)))); this.pitch += (this.rest + (t.slope || 0) - this.pitch) * (1 - exp(-dt * .8 * k)); }
    if (this.y === null || abs(t.y - this.y) > 3) this.y = t.y; this.y += (t.y - this.y) * (1 - exp(-dt * (this.free ? 30 : 9)));
    // narrow: 0 on a wide picture, 1 on a phone held upright, in between on half a screen (half: two players share it)
    const narrow = this.half ? max(0, min(1, (1.3 - c.aspect) / .6)) : c.aspect < 1 ? 1 : 0, D = this.dist * this.zoom * (1 + .12 * narrow), cp = cos(this.pitch), sp = sin(this.pitch), sy = sin(this.yaw), cy = cos(this.yaw), sd = this.side * (1 - .65 * narrow) * min(1, this.zoom), tx = t.x + cy * sd, ty = this.y + this.up, tz = t.z - sy * sd; let ex = tx + sy * cp * D, ey = ty + sp * D, ez = tz + cy * cp * D;
    const k = this.space ? this.space.clear(t.x, ty, t.z, ex, ey, ez) : 1, want = max(.12, k); this.fx += (want - this.fx) * (want < this.fx ? 1 : 1 - exp(-dt * 3.5)); const f = this.fx; ex = t.x + (ex - t.x) * f; ey = ty + (ey - ty) * f; ez = t.z + (ez - t.z) * f; const g = this.space ? this.space.height(ex, ez) + .22 : -1e9; if (ey < g && !this.free) ey = g;
    if (this.shake > 0) { this.shake = max(0, this.shake - dt * 2.4); const a = this.shake * this.shake * .09; ex += sin(this.t * 61) * a; ey += sin(this.t * 73 + 1) * a; }
    c.position.set(ex, ey, ez); const lx = tx - sy * cp * 3, ly = ty - sp * 3 + .1 * narrow, lz = tz - cy * cp * 3; c.up.set(0, 1, 0); c.lookAt(lx, ly, lz); this.close = len3(ex - t.x, ey - ty, ez - t.z);
    this.kick += ((t.fast || 0) - this.kick) * (1 - exp(-dt * 3)); const fov = this.fit(this.fov + 14 * narrow + (Follow.calm ? 0 : this.kick * this.wide), this.fov); if (abs(fov - c.fov) > .02) { c.fov = fov; } this.mind?.(c, dt); /* somebody may lean in for a closer look, and out again */ c.updateProjectionMatrix();
  }
  // half a screen that is very wide and low would see far too much to the sides
  fit(fov, base) { return this.half && this.c.aspect > 1.9 ? min(fov, 2 * Math.atan(1.12 / this.c.aspect) * 180 / PI + (fov - base) * .5) : fov; }
  // turn, smoothly, to what matters now: the view goes to (x, z) as seen from t. off: that much round to one side (the nearer), so that your own back does not hide somebody you talk to
  glance(t, x, z, off = 0, s = 1.1) { const a = Math.atan2(x - t.x, z - t.z) + PI, d = wrap(this.yaw - a); this.to = wrap(a + (d < 0 ? -off : off)); this.toT = s; }
  snap(t, yaw) { this.toT = 0; this.yaw = yaw ?? wrap(t.ry + PI); this.y = t.y; this.fx = 1; this.idle = 9; }
}
export { wrap };
