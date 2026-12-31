// Streets and paths with people and traffic that look after themselves.
import { len2 } from '../fast.js';
import * as THREE from 'three';
import { tints } from '../gfx/foliage.js';
import { wrap } from './camera.js';
const { sin, cos, max, min, abs, hypot, atan2, exp, sqrt, PI } = Math;

// traffic lights: a repeating list of [seconds, name]
export class Signals { constructor(plan, at = 0) { this.plan = plan; this.t = at; this.len = plan.reduce((s, p) => s + p[0], 0); } update(dt) { this.t = (this.t + dt) % this.len; let t = this.t; for (const [s, n] of this.plan) { if (t < s) { this.now = n; this.left = s - t; return; } t -= s; } } }

// people walking along a net of paths. nodes: { a: [x, z], ... }; links: [['a', 'b', { wide, cross: () => may they go }], ...]
export class Walkers {
  constructor(W, nodes, links, o = {}) { this.W = W; this.N = nodes; this.L = {}; for (const [a, b, q = {}] of links) { (this.L[a] ||= []).push([b, q]); (this.L[b] ||= []).push([a, q]); } this.list = []; this.o = o; }
  // p: a Person from the crowd
  add(p, at, o = {}) { const n = this.N[at], w = { p, from: at, to: null, pace: o.pace || .95 + Math.random() * .55, side: (Math.random() - .5), pause: 0, dodge: 0, ...o }; p.x = n[0]; p.z = n[1]; p.ry = Math.random() * 6; this.next(w); const b = this.N[w.to], t = Math.random() * .9; p.x += (b[0] - p.x) * t; p.z += (b[1] - p.z) * t; this.list.push(w); return w; }
  next(w) { const L = (this.L[w.to || w.from] || []).filter(l => l[0] !== w.from || (this.L[w.to || w.from] || []).length < 2), c = L[Math.floor(Math.random() * L.length)]; if (w.to) w.from = w.to; w.to = c[0]; w.q = c[1]; w.fresh = true; }
  update(dt) {
    const S = this.W.space, two = this.W.two, step = dt, eye = this.W.me; this.turn = (this.turn || 0) + 1; for (let n = 0; n < this.list.length; n++) { const w = this.list[n], p = w.p, me = two ? this.W.nearest(p.x, p.z) : eye; dt = step; if (!two) { const fx = p.x - eye.x, fz = p.z - eye.z, D = fx * fx + fz * fz; /* far off they go in larger steps */ w.held = (w.held || 0) + dt; if (D > 2500 && (this.turn + n) % (D > 6400 ? 4 : 2)) continue; dt = min(.12, w.held); w.held = 0; } if (w.stop) { p.speed += -p.speed * min(1, dt * 6); continue; } const a = this.N[w.from], b = this.N[w.to], L = sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, wide = (w.q.wide ?? 1.6) * w.side, gx = b[0] - uz * wide, gz = b[1] + ux * wide; let dx = gx - p.x, dz = gz - p.z; const d = sqrt(dx * dx + dz * dz); if (d < .7) { this.next(w); continue; }
      let go = 1; if (w.fresh) { if (w.q.cross && !w.q.cross()) go = 0; else w.fresh = false; } dx /= d; dz /= d; // step round the player and each other
      const ox = me.x - p.x, oz = me.z - p.z, od = sqrt(ox * ox + oz * oz); if (od < 1.7 && abs(me.y - p.y) < 1.5) { const ahead = ox * dx + oz * dz; if (ahead > -.2) { const s = (ox * -dz + oz * dx) > 0 ? -1 : 1, k = (1.7 - od) * 1.3; const ax = -dz * s * k, az = dx * s * k; dx += ax; dz += az; if (od < .75) go *= .25; } if (w.greet && od < 1.4) p.look = wrap(atan2(ox, oz) - p.ry); }
      p.look *= 1 - min(1, dt); const v = w.pace * go, k = 1 - exp(-dt * 5), l = sqrt(dx * dx + dz * dz) || 1; p.speed += (v - p.speed) * k; if (p.speed > .05) { const t = atan2(dx / l, dz / l); p.ry = wrap(p.ry + wrap(t - p.ry) * (1 - exp(-dt * 6))); } p.x += sin(p.ry) * p.speed * dt; p.z += cos(p.ry) * p.speed * dt; const y = S.floor(p.x, p.z, p.y + .1); p.y += (y - p.y) * min(1, dt * 12); p.phase += dt * (p.speed < 2.2 ? 1.5 + p.speed * 2.15 : 4.4 + p.speed * 1.12) * min(1, p.speed * 1.6); }
  }
}
// solid people: hand their places to the collision world as posts
export function bodies(W, list, r = .26) { for (const p of list) { const s = { r, y0: 0, y1: 0, of: p }; Object.defineProperties(s, { x: { get: () => p.x }, z: { get: () => p.z }, y0: { get: () => p.y - .2 }, y1: { get: () => p.y + 1.6 }, off: { get: () => !p.visible || p.self || p.soft } }); W.space.mover(s); } }

// cars that follow each other along lanes, stop at lights and brake for whoever is in the road
// kinds: { cab: { geo, wheel, len, wide, wheels: [[x, y, z]...], r } }; lanes: [{ pts: [[x, z]...], speed, stops: [{ s, go: () => bool }], loop }]
export class Traffic {
  constructor(W, kinds, lanes, mat, o = {}) {
    this.W = W; this.K = kinds; this.o = o; this.cars = []; this.mat = mat; this.lanes = lanes.map(l => { const s = [0]; for (let i = 1; i < l.pts.length; i++) s.push(s[i - 1] + len2(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1])); return { ...l, s, len: s.at(-1), cars: [] }; }); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.v = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
  }
  add(kind, lane, s, c) { const L = this.lanes[lane], car = { kind, lane: L, s, v: L.speed * .8, c: c || [1, 1, 1], roll: 0, spin: 0, x: 0, z: 0, ry: 0, y: 0, brake: 0, pace: .88 + Math.random() * .24 }; L.cars.push(car); this.cars.push(car); const k = this.K[kind], o = { hw: k.wide / 2, hd: k.len / 2, y0: 0, y1: k.tall || 1.5, cam: false, who: car }; car.solid = this.W.space.mover(Object.defineProperties(o, { x: { get: () => car.x }, z: { get: () => car.z }, c: { get: () => cos(car.ry) }, s: { get: () => sin(car.ry) }, v: { get: () => [sin(car.ry) * car.v, cos(car.ry) * car.v] } })); return car; }
  build() { const R = this.W.R; this.sets = {}; for (const k in this.K) { const L = this.cars.filter(c => c.kind === k); if (!L.length) continue; const K = this.K[k], g = K.geo; g.setAttribute('iTint', tints(L.map(c => c.c))); const b = new THREE.InstancedMesh(g, this.mat, L.length); b.frustumCulled = false; R.add(b, { actor: true, cast: true }); let w = null; if (K.wheel) { w = new THREE.InstancedMesh(K.wheel, this.o.wheelMat || this.mat, L.length * K.wheels.length); if (!this.o.wheelMat) K.wheel.setAttribute('iTint', tints(Array(L.length * K.wheels.length).fill([1, 1, 1]))); w.frustumCulled = false; R.add(w, { actor: true, cast: true }); } let l = null; if (K.lights) { l = new THREE.InstancedMesh(K.lights, this.mat, L.length); K.lights.setAttribute('iTint', tints(L.map(() => [1, 1, 1, 1]))); l.frustumCulled = false; R.add(l, { actor: true }); } this.sets[k] = { L, b, w, l }; } this.place(); }
  at(L, s) { let i = 1; while (i < L.s.length - 1 && L.s[i] < s) i++; const t = (s - L.s[i - 1]) / (L.s[i] - L.s[i - 1]), a = L.pts[i - 1], b = L.pts[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  update(dt) {
    const me = this.W.me; for (const L of this.lanes) { L.cars.sort((a, b) => b.s - a.s); L.cars.forEach((c, i) => {
      const k = this.K[c.kind]; let gap = 1e3; const f = i ? L.cars[i - 1] : L.cars.at(-1); if (f !== c) { let d = f.s - c.s; if (d <= 0) d += L.len; gap = d - (this.K[f.kind].len + k.len) / 2 - 1.6; } for (const st of L.stops || []) { const d = st.s - c.s - k.len / 2; if (d > -1 && d < 40 && !st.go() && d > c.v * c.v / 16 - 1.5) gap = min(gap, d); } // is someone in the way?
      const fx = sin(c.ry), fz = cos(c.ry); for (const p of this.o.watch ? this.o.watch() : this.W.everyone) { const dx = p.x - c.x, dz = p.z - c.z, a = dx * fx + dz * fz, b = abs(dx * fz - dz * fx); if (a > 0 && a < 16 && b < k.wide / 2 + .55 && p.y < 1) { gap = min(gap, a - k.len / 2 - 1.3); if ((p === me || p.self) && c.v < 2.5 && !c.honk) { c.honk = 5; this.W.on?.('horn', c); } } } if (c.honk) c.honk = max(0, c.honk - dt);
      const top = L.speed * c.pace, want = gap <= 0 ? 0 : min(top, Math.sqrt(2 * 4.2 * gap) * .8), a = max(-9, min(2.4, (want - c.v) * 3)); c.v = max(0, c.v + a * dt); c.brake += ((a < -.6 || c.v < .3 ? 1 : 0) - c.brake) * min(1, dt * 12); c.nod = (c.nod || 0) + (max(-1, min(1, -a * .12)) * .035 - (c.nod || 0)) * min(1, dt * 6); c.s += c.v * dt; if (c.s >= L.len) c.s -= L.len; c.spin += c.v * dt / k.r; });
    } this.place();
  }
  place() { const { m, q, e, v, one } = this, w = new THREE.Matrix4(); for (const k in this.sets) { const S = this.sets[k], K = this.K[k]; let wi = 0; S.L.forEach((c, i) => { const p = this.at(c.lane, c.s), f = this.at(c.lane, min(c.lane.len, c.s + K.len * .32)), b = this.at(c.lane, max(0, c.s - K.len * .32)); c.x = p[0]; c.z = p[1]; const t = atan2(f[0] - b[0], f[1] - b[1]); if (f[0] !== b[0] || f[1] !== b[1]) c.ry = t; e.set(c.nod || 0, c.ry, 0); q.setFromEuler(e); m.compose(v.set(c.x, c.y, c.z), q, one); m.toArray(S.b.instanceMatrix.array, i * 16); if (S.l) { m.toArray(S.l.instanceMatrix.array, i * 16); const a = S.l.geometry.attributes.iTint; a.array[i * 4 + 3] = 20 + c.brake * 210; a.needsUpdate = true; } if (S.w) { e.set(0, c.ry, 0); q.setFromEuler(e); m.compose(v.set(c.x, c.y, c.z), q, one); for (const [x, y, z] of K.wheels) { w.makeRotationX(c.spin); w.setPosition(x, y, z); if (x < 0) { w.multiply(HALF); } w.premultiply(m).toArray(S.w.instanceMatrix.array, wi++ * 16); } } }); S.b.instanceMatrix.needsUpdate = true; if (S.w) S.w.instanceMatrix.needsUpdate = true; if (S.l) S.l.instanceMatrix.needsUpdate = true; } }
}
const HALF = new THREE.Matrix4().makeRotationY(PI);

// things you can use when you stand by them. The nearest one in front of you gets the prompt
export class Spots {
  constructor(W) { this.W = W; this.list = []; this.now = null; }
  // o: { x, z, y, r, label: string or () => string, use(spot), when(): bool }
  // pull: metres by which it counts as nearer than it is, so that what the story is about comes before a window or a stool beside it
  add(o) { this.list.push(o); return o; }
  remove(o) { this.list = this.list.filter(s => s !== o); if (this.now === o) this.now = null; }
  // but: a pattern of labels to pass over, for a second player who only walks along
  update(at, ry, but) { let best = null, bd = 1e9; for (const s of this.list) { const x = s.x ?? s.at?.x, z = s.z ?? s.at?.z, dx = x - at.x, dz = z - at.z, d = len2(dx, dz); if (d > (s.r || 1.6) || abs((s.y ?? at.y) - at.y) > (s.tall || 2) || (s.when && !s.when()) || but && but.test(this.label(s))) continue; const f = d < .7 ? .3 : (dx * sin(ry) + dz * cos(ry)) / d, q = d * (1.4 - f * .6) - (s === this.now ? .25 : 0) - (s.pull || 0); if (q < bd) { bd = q; best = s; } } this.now = best; return best; }
  label(s = this.now) { return s ? typeof s.label === 'function' ? s.label() : s.label : ''; }
}
// finding things: a count, a line of words, and where the nearest one is
export class Quest {
  constructor(W, o) { this.W = W; this.o = o; this.id = 'pw:' + W.id + ':quest'; this.items = o.items; let had = []; try { had = JSON.parse(localStorage.getItem(this.id) || '[]'); } catch { } this.items.forEach((it, i) => { it.i = i; it.got = had.includes(i); }); this.done = this.left() === 0; }
  left() { return this.items.filter(i => !i.got).length; }
  got() { return this.items.length - this.left(); }
  take(it) { if (it.got) return; it.got = true; this.save(); this.o.take?.(it, this); if (!this.left() && !this.done) { this.done = true; this.o.finish?.(this); } }
  save() { try { localStorage.setItem(this.id, JSON.stringify(this.items.filter(i => i.got).map(i => i.i))); } catch { } }
  // somebody new is shown the way: once at the start, and again when nothing has been found for a while (s seconds). A world that wants this calls it every frame in which it fits (World.lead does it)
  lead(dt, s = 50) { this.W.lead(dt, s, this); }
  reset() { this.items.forEach(i => { i.got = false; }); this.done = false; this.led = undefined; this.save(); this.o.reset?.(this); }
  text() { return this.done ? this.o.after : this.o.words; }
  nearest(p) { let b = null, d = 1e9; for (const it of this.items) { if (it.got || (it.when && !it.when())) continue; const e = len2(it.x - p.x, it.z - p.z); if (e < d) { d = e; b = it; } } return b ? { it: b, d } : null; }
}
