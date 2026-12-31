// Skating that has been skated before. A Tape keeps how somebody rode, thirty pictures a second; anybody can then ride it again. The friends' own lines are tapes made as the world opens, by a
// pilot who reads a few plain steps and works a real board through them. The film at the end is made of tapes of you.
import { Board, settle, stance } from '../../engine/play/board.js';
const { sin, cos, max, min, abs, hypot, atan2, PI, floor } = Math, RATE = 30, F = ['crouch', 'lean', 'push', 'arms', 'air', 'roll', 'yaw', 'pitch', 'off', 'grab', 'gx', 'gz', 'gf', 'tweak', 'tilt', 'turn', 'plant', 'fall', 'wob', 'drop', 'wave', 'speed'], N = 11 + F.length, wrap = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
export class Tape {
  constructor(sec) { this.max = Math.ceil(sec * RATE); this.a = new Float32Array(this.max * N); this.n = 0; this.t = 0; this.ev = []; }
  get sec() { return min(this.n, this.max) / RATE; }
  // one more picture, when it is time. As a ring: the oldest go when it is full
  rec(dt, s) { if (!s.F) return; this.t += dt; if (this.t < 1 / RATE - 1e-4) return; this.t %= 1 / RATE; const a = this.a, o = (this.n++ % this.max) * N; for (let i = 0; i < 3; i++) { a[o + i] = s.P[i]; a[o + 3 + i] = s.F[i]; a[o + 6 + i] = s.N[i]; } a[o + 9] = s.up; a[o + 10] = s.side; for (let i = 0; i < F.length; i++) a[o + 11 + i] = s[F[i]] || 0; }
  // the last few seconds, as a tape of their own
  cut(sec) { const n = min(this.n, this.max, Math.ceil(sec * RATE)), T = new Tape(n / RATE); for (let i = 0; i < n; i++) { const from = ((this.n - n + i) % this.max) * N; T.a.set(this.a.subarray(from, from + N), i * N); } T.n = n; return T; }
  // ride it: put person m where the tape is at t seconds. off: metres to the side
  play(m, t, off = 0) { const a = this.a, q = max(0, min(min(this.n, this.max) - 1.001, t * RATE)), i = floor(q), k = q - i, o = i * N, p = o + N, s = m.sk ||= stance(), L = e => a[o + e] + (a[p + e] - a[o + e]) * k, vec = e => { const v = [L(e), L(e + 1), L(e + 2)], l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }; for (let e = 0; e < F.length; e++) { const x = a[o + 11 + e], y = a[p + 11 + e]; s[F[e]] = abs(y - x) > 1.6 ? x : x + (y - x) * k; } s.side = a[o + 10]; const f = abs(a[o + 3] * a[p + 3] + a[o + 4] * a[p + 4] + a[o + 5] * a[p + 5]) < .2 ? [a[o + 3], a[o + 4], a[o + 5]] : vec(3), n = vec(6), P = [L(0), L(1), L(2)]; if (off) { const r = [n[1] * f[2] - n[2] * f[1], 0, n[0] * f[1] - n[1] * f[0]]; P[0] += r[0] * off; P[2] += r[2] * off; } settle(m, P, f, n, 0, L(9)); m.act = 'board'; m.speed = 0; m.air = 0; m.snap = true; return m; }
}
// ---- the pilot. A step is one of: { to: [x, z], r } ride there, { s, x, y } hold the stick so for s seconds. With it: pop: crouch that long, and leap at the end of it. Then, in the air:
// airs: what to do each time the wall throws you up. lip: leap out over the edge when it comes
// flip: which way the stick points (0 none, 1 up, clockwise), grab: the same, spin: how hard the stick is over, for the whole of it. brake, run: as they say. out: over the edge rather than back in
const AIM = w => w ? [sin((w - 1) * PI / 4), -cos((w - 1) * PI / 4)] : [0, 0];
export function pilot(b, steps) {
  const h = {}, p = {}; let i = 0, t = 0, pop = null, air = 0, nth = 0; const I = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, set: { assist: true }, device: 'pad', keyed: false, assist: false, held: k => !!h[k], pressed: k => !!p[k], value: k => h[k] ? 1 : 0 };
  return { I, get at() { return i; }, get done() { return i >= steps.length; }, step(dt) {
    for (const k in p) delete p[k]; const q = steps[i], m = I.move; m.x = m.y = 0; if (b.vert && !pop && q?.airs) { pop = q.airs[nth++ % q.airs.length] || {}; air = 0; } h.run = !!q?.run; h.brake = false; h.grab = false; t += dt; if (pop) { air += dt; if (b.mode === 'air') { m.x = pop.spin || 0; if (pop.out && air < .1) m.y = -1; if (pop.flip !== undefined && air > (pop.at || .10) && !pop.did) { pop.did = 1; [m.x, m.y] = AIM(pop.flip); p.flip = true; } if (pop.grab !== undefined && air > .10 && b.left() > .16) { [m.x, m.y] = AIM(pop.grab); if (pop.spin && air > .3) m.x = pop.spin; h.grab = true; } if (pop.edge !== undefined && air > .15) [m.x, m.y] = AIM(pop.edge); return I; } if (air > .3) pop = null; }
    if (!q) { m.y = 0; h.brake = b.speed > .4; return I; } if (q.brake) h.brake = true; if (q.lip) { m.y = -1; const up = b.mode === 'roll' && b.v[1] > .6; if (up && b.n[1] < .85) h.jump = true; if (up && b.n[1] < .42 && b.y > (q.rim ?? 0) - .42 && h.jump) { h.jump = false; pop = { out: 1, ...q }; air = 0; t = 0; i++; return I; } } if (q.aim !== undefined && b.mode !== 'roll') { [m.x, m.y] = AIM(q.aim); } if (q.hold) h.grab = true; const v = b.speed; let end = false;
    if (q.to) { const dx = q.to[0] - b.x, dz = q.to[1] - b.z, d = hypot(dx, dz), a = b.yaw ?? b.me.ry, w = wrap(atan2(dx, dz) - a); if (b.mode === 'roll' || b.mode === 'grind') m.x = b.mode === 'grind' ? 0 : max(-1, min(1, -w * 1.9)); m.y = q.coast ? 0 : -1; const r = q.r || 1.2, fr = q.pop ? r + v * q.pop : 0; if (q.pop && d < fr) h.jump = true; if (d < r && !q.lip || d < 4.5 && abs(w) > 1.75 && !q.lip || t > (q.max || 9) || q.pop && d < fr && abs(w) > 1.6) end = true; if (q.edge !== undefined) { if (b.mode === 'grind') { t = max(t, 0); } } }
    else { m.x = q.x || 0; m.y = q.y ?? -1; if (q.pop && t > q.s - q.pop) h.jump = true; if (t >= q.s) end = true; }
    if (q.flipnow && t < dt * 1.5) { [m.x, m.y] = AIM(q.flipnow - 1); p.flip = true; }
    if (end) { if (q.pop) { h.jump = false; pop = q; air = 0; } t = 0; i++; } return I;
  } };
}
// ride a script once, out of sight, and keep it. space: the world's walls (left out: none)
// A little at a time, so that nobody notices: each next() is a second and a half of riding
export function* filming(o, start, steps, sec, space = null) {
  const ev = [], me = { x: start[0], y: 0, z: start[1], ry: start[2], phase: 0, rig: null }; const T = new Tape(sec); let t = 0; const b = new Board(me, { space, on: (k, a) => { ev.push([t, k, a?.name ?? a?.kind ?? '', a?.high ?? a?.len ?? a?.pts ?? 0, b.x, b.y, b.z]); } }, o); b.place(start[0], start[1], start[2], start[3] || 0); const P = pilot(b, steps), cam = { yaw: 0, pitch: 0, dist: 4, up: 1, rest: 0, idle: 0, toT: 0 }; let still = 0, n = 0;
  for (; t < sec; t += 1 / 60) { if (++n % 90 === 0) yield; const I = P.step(1 / 60); b.update(1 / 60, I, cam); T.rec(1 / 60, me.sk); if (P.done && b.speed < .5 && (still += 1 / 60) > .4) break; } T.ev = ev.filter(e => /pop|touch|edge|trick|tumble|line|drop|push|knock/.test(e[1])); T.end = [b.x, b.z, b.yaw]; T.at = P.at; return T;
}
export const film = (...a) => { const g = filming(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } };
