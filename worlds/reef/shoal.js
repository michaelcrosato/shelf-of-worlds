// A shoal: many fish and one shape. Each has its own place in a long soft body that swims a slow round, opens and closes as it breathes, and turns all at once,
// from the head to the tail, so that the sides flash one after the other. Whoever swims in is given room, and it closes again behind them.
// It takes the same settings as a Flock (gfx/weather.js) and has the same p, v, n, o, mesh and goal, so the log and the rock know it.
import { len2, len3 } from '../../engine/fast.js';
import * as THREE from 'three';
const { sin, cos, max, min, hypot, atan2, PI, sqrt, exp } = Math;
export class Shoal {
  constructor(R, geo, mat, o) {
    const n = this.n = o.count, h = o.home, r = o.near * Math.cbrt(n) * (o.loose || .72); this.o = { speed: 3, near: .8, turn: 2.2, flee: 3, size: 1, ...o }; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.t = Math.random() * 9; this.goal = h.slice(); this.at = h.slice(); this.vel = [0, 0, 0]; this.ry = this.sh = Math.random() * 6; this.w = 0;
    // places in the body: denser towards the middle, longer than it is wide
    this.s = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = i * 2.39996, z = 1 - 2 * (i + .5) / n, q = Math.cbrt((i * .618034) % 1) * (.86 + .28 * Math.random()), c = sqrt(1 - z * z); this.s.set([cos(a) * c * q * r * .86, sin(a) * c * q * r * .56, z * q * r * 1.7, Math.random()], i * 4); }
    this.place(0); for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) this.p[i * 3 + e] = this.at[e] + this.s[i * 4 + e]; this.mesh = new THREE.InstancedMesh(geo, mat, n); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); R.add(this.mesh, { actor: true, cast: o.cast });
  }
  // where the middle of it goes
  place(dt) {
    const h = this.o.home, r = this.o.range, a = this.t * (this.o.roam ?? .16), g = this.goal, x = h[0] + sin(a) * r[0] * .36, y = h[1] + sin(a * 1.7) * r[1] * .26, z = h[2] + cos(a * .83) * r[2] * .36; g[0] = x; g[1] = y; g[2] = z; if (this.o.floor) g[1] = max(g[1], this.o.floor(x, z) + .5); if (this.o.roof !== undefined) g[1] = min(g[1], this.o.roof - .8);
    const c = this.at, v = this.vel; for (let e = 0; e < 3; e++) { const d = g[e] - c[e], w = max(-this.o.speed, min(this.o.speed, d * .8)); v[e] += (w - v[e]) * (1 - exp(-dt * 1.2)); c[e] += v[e] * dt; }
  }
  update(dt, scare) {
    this.t += dt; dt = min(dt, .05); const { p, v, s, n, o } = this, E = this.mesh.instanceMatrix.array, c = this.at, V = this.vel; this.place(dt);
    // the whole shape comes round slowly after the fish have turned
    if (len2(V[0], V[2]) > .08) { const want = atan2(V[0], V[2]), d = atan2(sin(want - this.sh), cos(want - this.sh)); this.sh += d * (1 - exp(-dt * .55)); } const S = sin(this.sh), C = cos(this.sh), t = this.t, br = 1 + .14 * sin(t * .4), k = 3.4, dmp = 1 - exp(-dt * 3.0), fl = o.flee, sp = hypot(...V);
    for (let i = 0; i < n; i++) {
      const q = i * 3, j = i * 4, ph = s[j + 3] * 6.283, a = s[j] * br * (1 + .12 * sin(t * .7 + s[j + 2])), b = s[j + 1] / br + .10 * sin(t * 1.3 + ph) * o.near, e = s[j + 2], tx = c[0] + C * a + S * e + .16 * o.near * sin(t * .9 + ph), ty = c[1] + b, tz = c[2] - S * a + C * e;
      let ax = (tx - p[q]) * k, ay = (ty - p[q + 1]) * k, az = (tz - p[q + 2]) * k; const l0 = len3(ax, ay, az), cap = 16; if (l0 > cap) { ax *= cap / l0; ay *= cap / l0; az *= cap / l0; }
      if (scare) { const dx = p[q] - scare.x, dy = p[q + 1] - scare.y, dz = p[q + 2] - scare.z, d = len3(dx, dy, dz) + .01; if (d < fl) { const f = (1 - d / fl) * 40 / d; ax += dx * f; ay += dy * f * .5; az += dz * f; } }
      if (o.floor && p[q + 1] < o.floor(p[q], p[q + 2])) ay += 14; if (o.roof !== undefined && p[q + 1] > o.roof) ay -= 14;
      v[q] += ax * dt; v[q + 1] += ay * dt; v[q + 2] += az * dt; v[q] += (V[0] - v[q]) * dmp; v[q + 1] += (V[1] - v[q + 1]) * dmp; v[q + 2] += (V[2] - v[q + 2]) * dmp; p[q] += v[q] * dt; p[q + 1] += v[q + 1] * dt; p[q + 2] += v[q + 2] * dt;
      // which way it looks: with the shoal, unless it has somewhere to be in a hurry. The turn runs through them from front to back
      const own = min(1, max(0, len2(v[q] - V[0], v[q + 2] - V[2]) - .5) * 1.2), lag = 1 - own, wx = V[0] * lag + v[q] * (1 - lag) + S * .06, wy = (V[1] * lag + v[q + 1] * (1 - lag)) * .8, wz = V[2] * lag + v[q + 2] * (1 - lag) + C * .06, m = i * 16, hx = E[m + 8], hy = E[m + 9], hz = E[m + 10], z0 = o.size * (.8 + .4 * ((i * .37) % 1)), u = 1 - exp(-dt * (3.4 - 1.6 * (e / (o.near * 9)))), wl = len3(wx, wy, wz) || 1; let fx = hx / z0 + (wx / wl - hx / z0) * u, fy = hy / z0 + (wy / wl - hy / z0) * u, fz = hz / z0 + (wz / wl - hz / z0) * u; if (!(hx || hy || hz)) { fx = wx / wl; fy = wy / wl; fz = wz / wl; } const l = len3(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l; const hl = len2(fx, fz) || 1, rx = fz / hl, rz = -fx / hl;
      E[m] = rx * z0; E[m + 1] = 0; E[m + 2] = rz * z0; E[m + 3] = 0; E[m + 4] = -fy * fx / hl * z0; E[m + 5] = hl * z0; E[m + 6] = -fy * fz / hl * z0; E[m + 7] = 0; E[m + 8] = fx * z0; E[m + 9] = fy * z0; E[m + 10] = fz * z0; E[m + 11] = 0; E[m + 12] = p[q]; E[m + 13] = p[q + 1]; E[m + 14] = p[q + 2]; E[m + 15] = 1;
    } this.mesh.instanceMatrix.needsUpdate = true; void sp; void PI;
  }
}
