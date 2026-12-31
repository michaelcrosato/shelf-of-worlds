// Small round worlds, and walking on them. Down is wherever the nearest one is: a Field holds the balls, what is solid on them and what can be stood on; RoundWalk walks, runs and jumps on them and
// falls from one to the next; RoundCam keeps your up and never turns faster than the eye likes; RoundSpots are things to use that stand on them.
//
//   const F = new Field([{ id: 'home', c: [0, 0, 0], r: 9 }, { id: 'cave', c: [0, 30, 0], r: 8, inner: 'shell' }]);
//   W.feet = new RoundWalk(me, W, F);  W.cam = new RoundCam(R.camera, F);  W.spots = new RoundSpots(W);        (in def.first, and again in def.join for a second player)
//   const b = F.of.home;  b.post(dir(40, 10), .4);  b.box(b.frame(dir(60, 0), .3), 0, 0, 3, 2, { y1: 2.4 });    solid things; top: 1 can be stood on
//   const p = b.at(dir(60, 0), 1.2);      a place: 1.2 m over the ground there. Things that belong to a ball are told by direction and height, so that they go with it when it moves (b.c) or grows (b.s)
//
// A ball with `inner` is a hollow seen from inside: its ground is the inside of the sphere and its light and its up are in the middle. People on balls carry `globe`, a quaternion, in place of ry
// (gfx/people.js). me.up and me.face say which way they stand.
import * as THREE from 'three';
import { Spots } from './life.js';
import { Follow } from './camera.js';
const { sin, cos, max, min, abs, hypot, atan2, acos, sqrt, exp, PI, floor, sign } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = (dt, k) => 1 - exp(-dt * k), clamp = (v, a, b) => max(a, min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wrap = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; }, RAD = PI / 180;
// a direction from the middle of a ball: how far up, and which way round, in degrees
export const dir = (lat, lon) => V(cos(lat * RAD) * sin(lon * RAD), sin(lat * RAD), cos(lat * RAD) * cos(lon * RAD));
const T1 = V(), T2 = V(), T3 = V(), T4 = V(), T5 = V(), Q1 = new THREE.Quaternion(), M1 = new THREE.Matrix4();
// any direction along the ground at up u, near to v
export const flat = (v, u, out = V()) => { out.copy(v).addScaledVector(u, -v.dot(u)); if (out.lengthSq() < 1e-8) out.set(abs(u.x) < .9 ? 1 : 0, 0, abs(u.x) < .9 ? 0 : 1).addScaledVector(u, -(abs(u.x) < .9 ? u.x : u.z)); return out.normalize(); };
// how somebody stands: facing f, with u over their head
export const stance = (f, u, q = new THREE.Quaternion()) => { const z = flat(f, u, T1), x = T2.crossVectors(u, z); return q.setFromRotationMatrix(M1.makeBasis(x, u, z)); };

export class Ball {
  constructor(o) { this.o = o; this.id = o.id; this.c = V(...o.c); this.home = this.c.clone(); this.r = o.r; this.s = 1; this.g = o.g ?? 9; this.inner = !!o.inner; this.h = o.h || (() => 0); this.kind = o.kind || (() => 'grass'); this.solids = []; this.movers = []; this.holes = []; this.near = []; this.v = V(); this.view = o.view || null; this.reach = o.reach ?? 0; }
  // up at a place in the world, and how high over the smooth ball it is
  up(p, out = V()) { out.subVectors(p, this.c); const l = out.length() || 1; out.multiplyScalar((this.inner ? -1 : 1) / l); return out; }
  alt(p) { const l = p.distanceTo(this.c) / this.s; return this.inner ? this.r - l : l - this.r; }
  // direction from the middle, for what is told by place
  to(p, out = V()) { return out.subVectors(p, this.c).normalize(); }
  at(d, y = 0, out = V()) { const k = this.r + (this.inner ? -1 : 1) * (this.h(d) + y); return out.copy(d).multiplyScalar(k * this.s).add(this.c); }
  // the ground's own frame at a direction: o the place, U up, F the way it faces (turn, from north to east), E to its left as it looks. All from the middle of the ball, at its first size
  frame(d, turn = 0, y = 0) { const U = d.clone().multiplyScalar(this.inner ? -1 : 1), n = flat(abs(d.y) > .995 ? V(0, 0, 1) : V(0, 1, 0), U), e = V().crossVectors(U, n), F = n.multiplyScalar(cos(turn)).addScaledVector(e, sin(turn)).normalize(), E = V().crossVectors(U, F), o = d.clone().multiplyScalar(this.r + (this.inner ? -1 : 1) * (this.h(d) + y)); return { o, U, F, E, d: d.clone(), ball: this, y }; }
  // so far along from a direction, going a way (turn, or a vector along the ground)
  go(d, way, m) { const t = typeof way === 'number' ? this.frame(d, way).F : flat(way, d); const a = m / this.r; return d.clone().multiplyScalar(cos(a)).addScaledVector(t, sin(a)).normalize(); }
  // ground from one direction to another, in metres
  way(a, b) { return acos(clamp(a.dot(b), -1, 1)) * this.r * this.s; }
  // ---- solid things. y0, y1 over the ground; top: can be stood on; cam: false lets the camera through
  post(d, r, o = {}) { const s = { d: d.clone(), r, y0: (o.y0 ?? -1) + (o.raw ? 0 : this.h(d)), y1: (o.y1 ?? 3) + (o.raw ? 0 : this.h(d)), top: o.top, cam: !!o.cam, kind: o.kind || 'stone', off: false }; this.solids.push(s); return s; }
  box(f, x, z, w, d, o = {}) { const s = { f, x, z, hw: w / 2, hd: d / 2, y0: o.y0 ?? -1, y1: o.y1 ?? 3, top: o.top, cam: o.cam !== false, kind: o.kind || 'wood', rad: hypot(w, d, 1) / 2 + max(abs(o.y0 ?? -1), abs(o.y1 ?? 3)), off: false }; s.m = f.o.clone().addScaledVector(f.E, x).addScaledVector(f.F, z); this.solids.push(s); return s; }
  // a round opening right through the ground: r wide
  hole(d, r) { const h = { d: d.clone(), r }; this.holes.push(h); return h; }
}
export class Field {
  constructor(list) { this.list = list.map(o => new Ball(o)); this.of = {}; for (const b of this.list) this.of[b.id] = b; for (const b of this.list) if (b.inner) { b.shell = this.of[b.o.inner]; b.shell.core = b; } this.stones = []; }
  add(o) { const b = new Ball(o); this.list.push(b); this.of[b.id] = b; return b; }
  // whose ground is nearest. now: the one it was, which is kept until another is clearly nearer
  find(p, now) {
    let best = null, bd = 1e9; for (const b of this.list) { if (b.off || b.inner) continue; const l = p.distanceTo(b.c); if (b.core && l < (b.r + b.core.r) / 2 * b.s) return b.core; const d = l - b.r * b.s - b.reach - (b === now || b.core && b.core === now ? .7 : 0); if (d < bd) { bd = d; best = b; } } return best; }
  // the highest thing under a foot that could be stepped onto. p: a place in the world. Gives the height over the smooth ball; this.under is what it is made of
  floor(b, p, step = .5) {
    const q = T1.subVectors(p, b.c).divideScalar(b.s), l = q.length() || 1, d = T2.copy(q).divideScalar(l), a = b.inner ? b.r - l : l - b.r; let h = b.h(d), k = null; for (const o of b.holes) if (d.dot(o.d) > .5 && T3.copy(q).addScaledVector(o.d, -q.dot(o.d)).length() < o.r) h = -50; const ux = b.inner ? -1 : 1;
    for (const s of b.solids) { if (!s.top || s.off) continue; if (s.r) { if (d.dot(s.d) < .3) continue; const t = T3.copy(q).addScaledVector(s.d, -q.dot(s.d)).length(); if (t < s.r && s.y1 > h && s.y1 <= a + step) { h = s.y1; k = s.kind; } continue; }
      if (q.distanceToSquared(s.m) > (s.rad + 1.5) ** 2) continue; const f = s.f, r = T3.subVectors(q, f.o), uy = d.dot(f.U) * ux; if (uy < .3) continue; const t = (s.y1 - r.dot(f.U)) / uy, X = r.dot(f.E) + t * d.dot(f.E) * ux - s.x, Z = r.dot(f.F) + t * d.dot(f.F) * ux - s.z; if (abs(X) > s.hw || abs(Z) > s.hd) continue; if (t <= step && a + t > h) { h = a + t; k = s.kind; } }
    this.under = k || b.kind(d); return h; }
  // move a body out of what is solid, along the ground. p is changed. Gives how far, and leaves the way in this.n
  push(b, p, r = .28, tall = 1.6, step = .42, self) {
    let hit = 0; const n = this.n ||= V(), u = b.up(p, T4); n.set(0, 0, 0); this.what = null; const k = 1 / b.s;
    for (let it = 0; it < 3; it++) { let moved = false; const q = T1.subVectors(p, b.c).multiplyScalar(k), l = q.length(), a = b.inner ? b.r - l : l - b.r, d = T2.copy(q).divideScalar(l || 1);
      const out = (w, m) => { const e = T5.copy(w).addScaledVector(u, -w.dot(u)); if (e.lengthSq() < 1e-6) return; e.normalize(); p.addScaledVector(e, m * b.s); q.addScaledVector(e, m); hit += m; n.copy(e); moved = true; };
      for (const s of b.solids) { if (s.off) continue;
        if (s.r) { if (a + step > s.y1 || a + tall < s.y0 || d.dot(s.d) < .2) continue; const w = T3.copy(q).addScaledVector(s.d, -q.dot(s.d)), t = w.length(); if (t < s.r + r) { this.what = s; out(w, s.r + r - t); } continue; }
        if (q.distanceToSquared(s.m) > (s.rad + tall) ** 2) continue; const f = s.f; for (const e of [.5, 1.2]) { const c = T3.copy(q).addScaledVector(u, e).sub(f.o), y = c.dot(f.U); if (y - e + step > s.y1 && s.y1 < s.y0 + 9 || y - .2 > s.y1 || y + .3 < s.y0) continue; const x = c.dot(f.E) - s.x, z = c.dot(f.F) - s.z, cx = clamp(x, -s.hw, s.hw), cz = clamp(z, -s.hd, s.hd); let ex = x - cx, ez = z - cz, m; const t = hypot(ex, ez); if (t >= r) continue; if (t > 1e-5) { ex /= t; ez /= t; m = r - t; } else { const ax = s.hw - abs(x), az = s.hd - abs(z); if (ax < az) { ex = sign(x) || 1; ez = 0; m = ax + r; } else { ez = sign(z) || 1; ex = 0; m = az + r; } } this.what = s; out(T3.copy(f.E).multiplyScalar(ex).addScaledVector(f.F, ez), m); } }
      for (const m of b.movers) { if (m === self || m.off || m.p === self) continue; const w = T3.set(m.x, m.y, m.z).sub(p).negate(), y = -w.dot(u); if (y > tall || y < -(m.tall || 1.6)) continue; w.addScaledVector(u, -w.dot(u)); const t = w.length(), R = r + (m.r || .28); if (t < R) { this.what = m; out(w, R - t); } }
      if (!moved) break; }
    return hit; }
  // how far a view gets from a to e before the ground or a wall is in the way: 0 .. 1
  clear(a, e, r = .2) {
    const L = a.distanceTo(e), n = Math.ceil(L / .24), P = T5; const near = this.list.filter(b => !b.off && !b.inner && a.distanceTo(b.c) < b.r * b.s + L + 1); for (let i = 1; i <= n; i++) { P.lerpVectors(a, e, i / n); for (const b of near) { const l = P.distanceTo(b.c) / b.s, C = b.core; if (C && l < (b.r + C.r) / 2) { if (l > C.r - r || this.inside(C, P, r)) return max(0, (i - 1) / n); continue; } if (l < b.r + r + .1) { if (b.holes.length && b.holes.some(o => T1.subVectors(P, b.c).addScaledVector(o.d, -T1.dot(o.d)).length() < o.r - r)) continue; return max(0, (i - 1) / n); } if (l < b.r + 9 && this.inside(b, P, r)) return max(0, (i - 1) / n); } } return 1; }
  inside(b, p, r = 0) { const q = T1.subVectors(p, b.c).divideScalar(b.s), l = q.length(), a = b.inner ? b.r - l : l - b.r; for (const s of b.solids) { if (!s.cam || s.off) continue; if (s.r) { if (a > s.y1 + r || a < s.y0 || q.dot(s.d) < 0) continue; if (T3.copy(q).addScaledVector(s.d, -q.dot(s.d)).length() < s.r + r) return true; continue; } if (q.distanceToSquared(s.m) > (s.rad + 1) ** 2) continue; const c = T3.subVectors(q, s.f.o), y = c.dot(s.f.U); if (y > s.y1 + r || y < s.y0 - r) continue; if (abs(c.dot(s.f.E) - s.x) < s.hw + r && abs(c.dot(s.f.F) - s.z) < s.hd + r) return true; } return false; }
  // what pulls at a place, on somebody who belongs to b: weaker further up, and next to nothing half way to another ball, so that a good jump goes over
  pull(b, p, out = V(), stay) { const a = max(0, b.alt(p)) * b.s; b.up(p, out); let k = b.inner ? 1 : (b.r / (b.r + a)) ** 1.15; if (a > 1.2 && !b.inner && stay !== b) { let o = 1e9; for (const e of this.list) if (e !== b && !e.inner && !e.off) o = min(o, p.distanceTo(e.c) - e.r * e.s); if (o < 14) k *= 1 - .86 * smooth(.27, .48, a / (a + max(.01, o))); } return out.multiplyScalar(-b.g * k); }
  // put somebody (or something with x, y, z and globe) on a ball, facing a place or a way
  stand(m, b, d, face, y = 0) { const p = b.at(d, y, T3); m.x = p.x; m.y = p.y; m.z = p.z; m.ball = b; (m.up ||= V()).copy(d).multiplyScalar(b.inner ? -1 : 1); const f = typeof face === 'number' ? b.frame(d, face).F : face ? flat(face, m.up) : m.face || flat(V(0, 0, 1), m.up); (m.face ||= V()).copy(f); m.globe = stance(m.face, m.up, m.globe); m.ry = atan2(m.face.x, m.face.z); return m; }
  // the way to a place over the ground of one ball: a point some metres on along it, and how far it is
  lead(b, p, t, ahead = 5, y = 1.7) { const a = b.to(p, V()), e = b.to(t, V()), w = b.way(a, e); if (w < ahead) return { d: e, left: w }; const g = flat(e, a); return { d: b.go(a, g, ahead / b.s), left: w }; }
}

// ---- on foot, on whatever is nearest
const TURN = 3.9, SLOW = 2.3, /* the second is for whoever asked for less movement */ gravity = V(), acc = V(), wish = V(), was = V(), upT = V(), right = V(), back = V();
export class RoundWalk {
  scheme = 'walk'; camera = { dist: 5.3, up: 1.30, side: .28, rest: .36, low: -1.15, high: 1.25 };
  constructor(me, W, F, o = {}) { this.me = me; this.W = W; this.F = F; this.o = { walk: 1.9, run: 4.4, sprint: 6.6, turn: 11, accel: 9, jump: 4.9, leap: .42, r: .28, ...o }; this.v = V(); this.p = V(me.x, me.y, me.z); this.up = V(0, 1, 0); this.face = V(0, 0, 1); this.dq = new THREE.Quaternion(); this.ball = null; this.ground = true; this.coyote = this.want = 0; this.w = 0; this.long = null; this.slope = 0; this.airT = 0; me.up = this.up; me.face = this.face; me.globe = new THREE.Quaternion(); me.solid3 = true; }
  enter() { const m = this.me; this.v.set(0, 0, 0); this.ground = true; m.act = ''; m.turn = 0; this.at(); }
  // somebody put us down somewhere: stand there, at once
  at(face) { const m = this.me; this.p.set(m.x, m.y, m.z); this.ball = this.F.find(this.p, null); this.ball.up(this.p, this.up); flat(face || this.face, this.up, this.face); this.long = null; this.w = 0; this.v.set(0, 0, 0); this.ground = true; this.wrote(); }
  put(b, d, face, y = 0) { this.F.stand(this.me, b, d, face, y); this.p.set(this.me.x, this.me.y, this.me.z); this.ball = b; this.up.copy(this.me.up); this.face.copy(this.me.face); this.long = null; this.w = 0; this.v.set(0, 0, 0); this.ground = true; this.wrote(); }
  wrote() { const m = this.me; m.x = this.p.x; m.y = this.p.y; m.z = this.p.z; m.ry = this.ry0 = atan2(this.face.x, this.face.z); m.up = this.up; m.face = this.face; m.ball = this.ball; stance(this.face, this.up, m.globe); /* the same as three turns, for a ghost of a run */ const f = this.face, u = this.up, c = cos(m.ry), q = sin(m.ry), cp = sqrt(max(0, 1 - f.y * f.y)); m.pitch = -Math.asin(clamp(f.y, -1, 1)); m.roll = atan2(-(u.x * c - u.z * q), -u.x * q * f.y + u.y * cp - u.z * c * f.y); }
  update(dt, I, cam) {
    const m = this.me, o = this.o, F = this.F, p = this.p; this.dq.identity(); if (hypot(m.x - p.x, m.y - p.y, m.z - p.z) > .02 || abs(wrap(m.ry - this.ry0)) > .02) { this.at(T3.set(sin(m.ry), 0, cos(m.ry)).clone()); cam.snap(m); }
    let b = this.ball; if (b.v.lengthSq()) p.addScaledVector(b.v, dt); const u = b.up(p, upT); // the ground may be on its way somewhere: go with it
    // where the hands want to go, as the camera sees it
    cam.sides(u, right, back); const mv = I.move, mag = min(1, hypot(mv.x, mv.y)), run = I.held('run') && mag > .1, top = (run ? o.sprint : I.keyed ? o.run * .85 : mag < .55 ? o.walk * mag / .55 : o.walk + (o.run - o.walk) * (mag - .55) / .45) * (this.W.slow || 1); wish.copy(right).multiplyScalar(mv.x).addScaledVector(back, mv.y); if (mag > .05 && !m.busy) wish.multiplyScalar(top / mag); else wish.set(0, 0, 0);
    // a path may lean on the way you walk, but only when you already go about that way.  lean: walk => a direction, or null
    if (this.lean && mag > .05 && this.ground && !m.busy) { const l = this.lean(this), s = wish.length(); if (l && s > .01) { flat(l, u, T3); if (wish.dot(T3) > .55 * s) wish.multiplyScalar(.12 / s).addScaledVector(T3, .88).setLength(s); } }
    this.want = I.pressed('jump') ? .16 : max(0, this.want - dt); this.coyote = this.ground ? .12 : max(0, this.coyote - dt); let land = 0, spin = 0; const old = was.copy(p); this.under = this.under || 'grass';
    if (this.ground) {
      const v = this.v; v.addScaledVector(u, -v.dot(u)); v.lerp(wish, ease(dt, o.accel)); let sp = v.length(); if (sp < .04 && mag < .05) { v.set(0, 0, 0); sp = 0; } p.addScaledVector(v, dt); const a0 = b.alt(old); let h = F.floor(b, p); if (h - a0 > .5 + sp * dt * 1.5) { p.copy(old); h = F.floor(b, p); } if (F.push(b, p, o.r, 1.6, .42, m) > 0) { const n = F.n, k = v.dot(n); if (k < 0) v.addScaledVector(n, -k); this.hit = F.what; h = F.floor(b, p); } else this.hit = null; this.under = F.under;
      if (this.want > 0 && this.coyote > 0 && !m.busy) { b.up(p, u); this.vy = this.launch(b, p, v, u); this.ground = false; this.want = this.coyote = 0; v.addScaledVector(u, this.vy); this.airT = 0; m.snap = true; this.from = b; this.W.on?.('jump', this); }
      else { const a = b.alt(p); if (a - h > .55) { this.ground = false; this.airT = .2; this.vy = 0; } else { const na = a + (h - a) * ease(dt, h > a ? 18 : 14); this.slope = (na - a0) / max(.01, sp * dt); b.up(p, u); p.addScaledVector(u, (na - a) * b.s); } }
    } else {
      this.airT += dt; F.pull(b, p, gravity, this.stay); const v = this.v; v.addScaledVector(gravity, dt); acc.copy(wish).addScaledVector(v, -1); acc.addScaledVector(u, -acc.dot(u)); if (mag > .05) v.addScaledVector(acc, ease(dt, 1.5)); const l = v.length(); if (l > 15) v.multiplyScalar(15 / l); p.addScaledVector(v, dt);
      const n = F.find(p, b); if (n && n !== b) { const q = b; b = this.ball = n; b.up(p, u); this.cross(q, b, cam); }
      if (F.push(b, p, o.r, 1.6, .42, m) > 0) { const k = v.dot(F.n); if (k < 0) v.addScaledVector(F.n, -k); } b.up(p, u); this.vy = v.dot(u); const a = b.alt(p), h = F.floor(b, p, max(.5, -this.vy * dt * 1.5)); this.under = F.under; if (a <= h && this.vy <= 0) { land = -this.vy; p.addScaledVector(u, (h - a) * b.s); v.addScaledVector(u, -this.vy); this.vy = 0; this.ground = true; m.snap = false; }
    }
    // stand up straight, whichever way that is now. On the way to another ball the turn begins as soon as it is clear where you will come down, and is over when you do. A half turn goes over backwards,
    // so that you see the place. The camera is turned with you, but never faster than TURN
    { b.up(p, u); let T = 0; if (!this.ground) { if ((this.look = (this.look || 0) - dt) <= 0) { this.look = .08; const g = this.foresee(false); this.goal = g && g.over ? { u: g.b.at(g.d, 0, V()).sub(g.b.c).normalize().multiplyScalar(g.b.inner ? -1 : 1), t: g.t } : null; } if (this.goal) { this.goal.t -= dt; T = max(.12, this.goal.t); u.copy(this.goal.u); if (!this.long && this.w < .1 && this.up.dot(u) < -.17 && cam.ahead(T2).dot(u) > 0) this.long = V().crossVectors(this.up, u).normalize().negate(); } } else { this.goal = null; this.look = .1; }
      let t = acos(clamp(this.up.dot(u), -1, 1)); this.dq.identity(); if (t > 1e-5) { const x = T1.crossVectors(this.up, u); if (x.lengthSq() < 1e-6) x.copy(right).multiplyScalar(-1); x.normalize(); if (this.long) { if (x.dot(this.long) < 0) { x.negate(); t = 2 * PI - t; } else if (t < 2.4) this.long = null; } const near = t < .30 && !this.long; this.w += ((this.ground ? max(10 * t, 2) : T ? min(5.2, 1.25 * t / T) : min(3.4, .4 + t * 3)) - this.w) * ease(dt, this.ground ? 14 : 6); const k = near && this.ground ? t : min(t, max(this.w * dt, near ? t * ease(dt, 6) : 0)); Q1.setFromAxisAngle(x, k); this.up.applyQuaternion(Q1).normalize(); this.face.applyQuaternion(Q1); this.dq.setFromAxisAngle(x, min(k, (Follow.calm ? SLOW : TURN) * dt)); } else this.w = 0; flat(this.face, this.up, this.face); }
    // face the way you go
    const vt = T2.copy(this.v).addScaledVector(this.up, -this.v.dot(this.up)), sp = vt.length(); if (sp > .25 && !m.busy) { const y = atan2(T1.crossVectors(this.face, vt).dot(this.up), this.face.dot(vt)), k = y * ease(dt, o.turn * min(1, .35 + sp / 3) * (this.ground ? 1 : .22)); this.face.applyAxisAngle(this.up, k); spin = k / max(dt, 1e-4); m.turn += (clamp(y * 1.2, -1, 1) * min(1, sp / 4) * .28 - m.turn) * ease(dt, 7); } else m.turn += -m.turn * ease(dt, 7);
    if (this.ground) this.stay = null; if (land) { this.W.on?.('land', land); if (this.from && this.from !== b) this.W.on?.('across', { from: this.from, to: b }); this.from = b; }
    const real = p.distanceTo(old) / max(dt, 1e-4), gs = this.ground ? min(sp, real + .4) : sp; m.speed += (gs - m.speed) * ease(dt, 14); m.air += ((this.ground ? 0 : 1) - m.air) * ease(dt, this.ground ? 12 : 14); m.vy = this.vy || 0; m.slope = this.ground ? clamp(this.slope || 0, -.5, .5) * min(1, m.speed) : 0; m.spin = spin; this.slope *= .9;
    const ph = m.phase; m.phase += dt * (m.speed < 2.2 ? 1.5 + m.speed * 2.15 : 4.4 + m.speed * 1.12) * min(1, m.speed * 1.6); if (this.ground && m.speed > .4 && floor(ph / PI + .5) !== floor(m.phase / PI + .5)) this.W.on?.('step', { kind: this.under, k: min(1, m.speed / 5), x: p.x, y: p.y, z: p.z, foot: floor(m.phase / PI + .5) & 1, ry: m.ry });
    this.wrote(); return { x: p.x, y: p.y, z: p.z, ry: m.ry, speed: m.speed, fast: max(0, min(1, (m.speed - 4.8) / 2)), slope: 0, p, up: this.up, face: this.face, dq: this.dq, ball: b, air: !this.ground };
  }
  // over to another ball
  cross(from, to, cam) { const u = to.up(this.p, T1), d = this.up.dot(u); if (from.core === to || to.core === from) { /* through the ground: out the other side with a hop */ this.v.addScaledVector(u, -this.v.dot(u)).setLength(1.6); if (this.v.lengthSq() < 1) this.v.copy(this.face); this.v.addScaledVector(u, 6.6); this.p.addScaledVector(u, .2); } if (d < -.17 && !this.long && this.w < .3 && cam.ahead(T2).dot(u) > 0) this.long = V().crossVectors(this.up, u).normalize().negate(); this.W.on?.('cross', { from, to }); }
  // how hard you jump. help: (walk, ball, place) => the ball the story wants you on, which then takes no run-up from near the gap; or the ball you stand on, when you jump for something here and mean to stay
  launch(b, p, v, u) {
    const o = this.o, y = o.jump + o.leap * max(0, v.length() - 1.5), B = this.help?.(this, b, p); this.stay = B === b ? b : null; if (!B || B === b) return y;
    const n = V().subVectors(B.c, b.c), gap = n.length() - b.r * b.s - B.r * B.s; n.normalize(); const d = b.way(b.to(p, T3), n); if (d > 5.2 || gap > 8) { if (b.r * b.s < 3 && gap < 8) { this.stay = b; return min(y, 5.4); } /* round the back of a very small one: down again where you were */ return y; } const t = flat(n, u, T4), k = v.dot(t); if (k < -1.2 && d > 1.2) return y; /* running away from it: then you do not mean it */
    v.copy(t).multiplyScalar(min(5.6, d * 1.05)); return max(y, 7.7 * sqrt(gap / 6.4)); }
  // where you would come down: from here, or, on the ground and running, if you jumped now. null: on the same ball
  foresee(jump = this.ground) { const F = this.F, p = V().copy(this.p), v = V().copy(this.v), dt = 1 / 24; let b = this.ball; const b0 = b, u = V(), g = V(); b.up(p, u); const st = this.stay; if (jump) v.addScaledVector(u, this.launch(b, p, v, u)); const stay = this.stay; this.stay = st; for (let i = 0; i < 90; i++) { F.pull(b, p, g, stay); v.addScaledVector(g, dt); p.addScaledVector(v, dt); b = F.find(p, b); b.up(p, u); if (b.core && b.alt(p) < -.5) return null; const h = b.h(b.to(p, T3)); if (b.alt(p) <= h && v.dot(u) < 0) return { b, d: b.to(p), t: i * dt, over: b !== b0 }; } return null; }
}

// ---- the camera. It has no up of its own: it is carried round with you, and turned over with you, at the speed you turn
// a ball may say view: { dist: how much further off, look: how much higher it looks }
export class RoundCam {
  constructor(camera, F, o = {}) { this.c = camera; this.F = F; this.u = V(0, 1, 0); this.b = V(0, 0, 1); this.a = V(); this.pitch = .36; this.zoom = 1; this.idle = 9; this.kick = this.shake = this.t = 0; this.fx = 1; this.half = false; this.toT = 0; this.close = 9; this.grow = 1; this.lift = 0; this.set(o); }
  set(o) { this.dist = o.dist ?? 5.3; this.up = o.up ?? 1.3; this.side = o.side ?? .28; this.low = o.low ?? -1.15; this.high = o.high ?? 1.25; this.fov = o.fov ?? 54; this.lazy = o.lazy ?? 1; this.rest = o.rest ?? .36; this.free = o.free; this.wide = o.wide ?? 8; }
  // the sides of the picture along the ground at up u; and the way it looks along the ground
  sides(u, right, back) { flat(this.b, u, back); right.crossVectors(u, back); }
  ahead(out = V()) { return out.copy(this.b).negate(); }
  // for the ears, and for whatever reads or sets which way it looks on flat ground (at the top of a ball)
  get yaw() { const r = T1.crossVectors(this.u, this.b), y = this.y0 ?? 0; return this.y0 = y + wrap(atan2(-r.z, r.x) - y); }
  set yaw(a) { this.y0 = a; flat(T1.set(sin(a), 0, cos(a)).clone(), this.u, this.b); }
  update(dt, t, look, zoom, assist = 1) {
    this.t += dt; const c = this.c, moved = abs(look.x) + abs(look.y) > .0006, u = this.u, b = this.b; if (!t.up) t = { ...t, p: T5.set(t.x, t.y, t.z).clone(), up: this.u, face: T4.set(sin(t.ry), 0, cos(t.ry)).clone() };
    if (t.dq) { u.applyQuaternion(t.dq); b.applyQuaternion(t.dq); } const e = u.angleTo(t.up); if (e > 1e-4) { Q1.setFromUnitVectors(u, t.up); const k = min(1, max(e < .06 ? ease(dt, 9) : 0, min(Follow.calm ? SLOW : TURN, .4 + e * 5) * dt / e)); if (k < 1) Q1.slerp(T0Q, 1 - k); u.applyQuaternion(Q1).normalize(); b.applyQuaternion(Q1); } flat(b, u, b);
    if (moved) b.applyAxisAngle(u, -look.x); this.pitch = clamp(this.pitch + look.y, this.low, this.high); this.idle = moved ? 0 : this.idle + dt; if (zoom) this.zoom = clamp(this.zoom * (1 + zoom * .12), .45, 2.4);
    if (this.toT > 0) { if (moved) this.toT = 0; else { this.toT -= dt; this.idle = 0; const d = this.turnTo(this.to); b.applyAxisAngle(u, d * ease(dt, 4.5)); } }
    if (this.idle > (this.lazy > 1.5 ? .5 : 1.1) && t.speed > .5 && assist > 0) { const w = this.turnTo(T3.copy(t.face).negate()), side = abs(sin(w)), k = min(1, (this.idle - .5) * .7) * assist * this.lazy * (abs(w) > 2.6 && this.lazy <= 1 ? 0 : 1); b.applyAxisAngle(u, (this.lazy > 1 ? w : sign(w) * min(abs(w), side * 1.2)) * ease(dt, 1.35 * k * min(1, t.speed / 3))); if (!t.air) this.pitch += (this.rest - this.pitch) * ease(dt, .8 * k); }
    // steps and small bumps are smoothed out along your up; everything else is followed at once
    const a = this.a, d = T1.subVectors(t.p, a), r = d.dot(u); if (abs(r) > 3 || d.lengthSq() > 25) a.copy(t.p); else a.copy(t.p).addScaledVector(u, -r * exp(-dt * (t.air ? 24 : 10)));
    const small = t.ball?.view, narrow = this.half ? clamp((1.3 - c.aspect) / .6, 0, 1) : c.aspect < 1 ? 1 : 0; this.grow += ((small?.dist || 1) - this.grow) * ease(dt, 1.6); const D = this.dist * this.zoom * this.grow * (1 + .16 * narrow), cp = cos(this.pitch), sp = sin(this.pitch), R = T2.crossVectors(u, b), sd = this.side * (1 - .65 * narrow) * min(1, this.zoom), at = (this.at ||= V()).copy(a).addScaledVector(u, this.up).addScaledVector(R, sd), head = (this.hd ||= V()).copy(a).addScaledVector(u, this.up), eye = (this.ey ||= V()).copy(at).addScaledVector(b, cp * D).addScaledVector(u, sp * D);
    if (!this.free) { const k = max(.12, this.F.clear(head, eye)); this.fx += (k - this.fx) * (k < this.fx ? 1 : ease(dt, 3.5)); eye.sub(head).multiplyScalar(this.fx).add(head); }
    if (this.shake > 0) { this.shake = max(0, this.shake - dt * 2.4); const s = this.shake * this.shake * .09; eye.addScaledVector(R, sin(this.t * 61) * s).addScaledVector(u, sin(this.t * 73 + 1) * s); }
    c.position.copy(eye); c.up.copy(u); const l = T3.copy(at).addScaledVector(b, -cp * 3).addScaledVector(u, -sp * 3 + .1 * narrow + (this.lift += ((small?.look || 0) - this.lift) * ease(dt, 1.6))); c.lookAt(l); this.close = eye.distanceTo(head); this.kick += ((t.fast || 0) - this.kick) * ease(dt, 3); const f = this.fov + 14 * narrow + (Follow.calm ? 0 : this.kick * this.wide), fov = this.half && c.aspect > 1.9 ? min(f, 2 * Math.atan(1.12 / c.aspect) * 180 / PI + this.kick * this.wide * .5) : f; c.fov = fov; this.mind?.(c, dt); c.updateProjectionMatrix();
  }
  // how far round (to the left) from where it is now to a way
  turnTo(b) { return atan2(T1.crossVectors(this.b, b).dot(this.u), this.b.dot(b)); }
  // a look at a place, from beside your own shoulder
  look3(t, p, off = 0, s = 1.1) { const v = V().subVectors(p, V(t.x, t.y, t.z)).negate(); flat(v, this.u, v); const d = atan2(T1.crossVectors(this.b, v).dot(this.u), this.b.dot(v)); v.applyAxisAngle(this.u, d > 0 ? -off : off); this.to = v; this.toT = s; }
  glance(t, x, z, off = 0, s = 1.1) { this.look3(t, V(x, t.y, z), off, s); }
  snap(t, yaw) { this.toT = 0; if (t.up) this.u.copy(t.up); if (yaw !== undefined && yaw !== null) this.yaw = yaw; else flat(T4.copy(t.face || T4.set(sin(t.ry), 0, cos(t.ry))).negate().clone(), this.u, this.b); this.a.set(t.x, t.y, t.z); this.fx = 1; this.idle = 9; }
}
const T0Q = new THREE.Quaternion();

// ---- things to use, wherever they stand
export class RoundSpots extends Spots {
  // o: { on: ball, d: direction, y, r, label, use, when, pull }   or with x, y, z of its own (something that moves)
  add(o) { if (o.on) { const b = o.on, d = o.d, y = o.y ?? .6, g = () => b.at(d, y, o.w ||= V()); Object.defineProperties(o, { x: { get: () => g().x }, y: { get: () => g().y }, z: { get: () => g().z } }); } return super.add(o); }
  update(at, ry, but) { let best = null, bd = 1e9; const u = at.up || V(0, 1, 0), f = at.face; for (const s of this.list) { const dx = s.x - at.x, dy = s.y - at.y, dz = s.z - at.z, y = dx * u.x + dy * u.y + dz * u.z, d = sqrt(max(0, dx * dx + dy * dy + dz * dz - y * y)); if (d > (s.r || 1.6) || y < -(s.tall || 2) || y > (s.tall || 2.4) || (s.when && !s.when()) || but && but.test(this.label(s))) continue; const k = d < .7 || !f ? .3 : (dx * f.x + dy * f.y + dz * f.z) / d, q = d * (1.4 - k * .6) - (s === this.now ? .25 : 0) - (s.pull || 0); if (q < bd) { bd = q; best = s; } } this.now = best; return best; }
}
// ---- somebody who walks round a ball, along a ring of directions, and steps aside for whoever plays
export class Rounder {
  constructor(W, F, p, ball, way, o = {}) { this.W = W; this.F = F; this.p = p; this.b = ball; this.way = way; this.i = 0; this.pace = o.pace || 1.1; this.stop = false; this.o = o; this.v = 0; F.stand(p, ball, way[0], V().subVectors(way[1 % way.length], way[0])); ball.movers.push(Object.defineProperties({ r: .26, tall: 1.6, p }, { x: { get: () => p.x }, y: { get: () => p.y }, z: { get: () => p.z }, off: { get: () => !p.visible } })); }
  update(dt) {
    const { p, b, F } = this, d = b.to(T5.set(p.x, p.y, p.z).clone()), go = this.way[(this.i + 1) % this.way.length], left = b.way(d, go), me = this.W.near3 ? this.W.near3(p) : this.W.me, md = hypot(me.x - p.x, me.y - p.y, me.z - p.z); let want = this.stop || md < .9 ? 0 : this.pace; if (left < .35) { if (this.i + 2 >= this.way.length && this.o.end) { this.o.end(this); want = 0; } else this.i = (this.i + 1) % this.way.length; }
    this.v += (want - this.v) * ease(dt, 5); p.speed = this.v; p.phase += dt * (p.speed < 2.2 ? 1.5 + p.speed * 2.15 : 4.4 + p.speed * 1.12) * min(1, p.speed * 1.6); const u = d.clone().multiplyScalar(b.inner ? -1 : 1), t = flat(T4.copy(go).sub(d).clone(), u); if (this.v > .03) { const y = atan2(V().crossVectors(p.face, t).dot(u), p.face.dot(t)), k = y * ease(dt, 6); p.face.applyAxisAngle(u, k); p.spin = k / max(dt, 1e-4); } const n = this.v > .001 ? b.go(d, p.face, this.v * dt / b.s) : d; F.stand(p, b, n, p.face);
  }
}
// ---- ways round what is solid: a net of places over each ball, made when it is first asked for. lead(ball, from, to) gives a direction some metres on along the way, and how far it is in all
export class Ways3 {
  constructor(F) { this.F = F; this.nets = new Map(); }
  // room to walk at a direction
  open(b, d, r = .34) { for (const h of b.holes) if (b.way(d, h.d) < h.r + .3) return false; const h = b.h(d), P = T4.copy(d).multiplyScalar(b.r + (b.inner ? -1 : 1) * h); for (const s of b.solids) { if (s.off || s.y1 < h + .46 || s.y0 > h + 1.4) continue; if (s.r) { if (d.dot(s.d) > 0 && T3.copy(P).addScaledVector(s.d, -P.dot(s.d)).lengthSq() < (s.r + r) ** 2) return false; continue; } if (P.distanceToSquared(s.m) > (s.rad + 1) ** 2) continue; const q = T3.subVectors(P, s.f.o); if (abs(q.dot(s.f.E) - s.x) < s.hw + r && abs(q.dot(s.f.F) - s.z) < s.hd + r) return false; } return true; }
  // nothing in the way between two directions
  line(b, a, e, skip = 0) { const w = a.angleTo(e) * b.r, n = Math.ceil(w / .4), d = T5; for (let i = 1; i < n; i++) { if ((n - i) * .4 < skip) break; d.lerpVectors(a, e, i / n).normalize(); if (!this.open(b, d)) return false; } return true; }
  net(b) { let N = this.nets.get(b); if (N) return N; const n = Math.round(clamp(b.r * b.r * 5.2, 40, 560)), P = [], gap = sqrt(4 * PI / n) * b.r * 1.75; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, q = sqrt(1 - y * y), a = i * 2.39996323, d = V(cos(a) * q, y, sin(a) * q); if (this.open(b, d)) P.push(d); } const L = P.map(() => []); for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { if (P[i].dot(P[j]) < cos(gap / b.r)) continue; const w = b.way(P[i], P[j]) / b.s; if (this.line(b, P[i], P[j])) { L[i].push([j, w]); L[j].push([i, w]); } } this.nets.set(b, N = { P, L, gap, D: null, to: null }); return N; }
  lead(b, p, t, ahead = 5, y = 1.7) {
    const a = b.to(p, V()), e = b.to(t, V()), w = b.way(a, e); void y; if (this.line(b, a, e, 1.3)) return w < ahead ? { d: e, left: w } : { d: b.go(a, flat(e, a), ahead / b.s), left: w }; const N = this.net(b), n = N.P.length;
    if (!N.to || N.to.angleTo(e) * b.r > .8) { N.to = e.clone(); const D = N.D = new Float32Array(n).fill(1e9), Q = []; let q = 0, k = -1, kd = 9; for (let i = 0; i < n; i++) { const l = N.P[i].angleTo(e); if (l < kd) { kd = l; k = i; } if (l * b.r < 2.2) { D[i] = l * b.r; Q.push(i); } } if (!Q.length && k >= 0) { D[k] = kd * b.r; Q.push(k); } while (q < Q.length) { const i = Q[q++]; for (const [j, l] of N.L[i]) if (D[i] + l < D[j] - 1e-3) { D[j] = D[i] + l; Q.push(j); } } }
    const D = N.D; let i = -1, bd = 1e9; for (let j = 0; j < n; j++) { const l = N.P[j].angleTo(a) * b.r; if (l > N.gap * 1.6 || D[j] > 1e8 || l + D[j] >= bd || !this.line(b, a, N.P[j])) continue; bd = l + D[j]; i = j; } if (i < 0) return this.F.lead(b, p, t, ahead); let far = i, sum = N.P[i].angleTo(a) * b.r, k = 0; while (sum < ahead && k++ < 60) { let m = -1; for (const [j] of N.L[far]) if (D[j] < D[far] - 1e-3 && (m < 0 || D[j] < D[m])) m = j; if (m < 0) break; if (!this.line(b, a, N.P[m])) break; sum += N.P[m].angleTo(N.P[far]) * b.r; far = m; } return { d: N.P[far], left: bd * b.s };
  }
}
// turn somebody to a place, smoothly
export function facing(p, t, dt, k = 5) { const u = p.up, v = flat(T5.set(t.x - p.x, t.y - p.y, t.z - p.z).clone(), u), y = atan2(V().crossVectors(p.face, v).dot(u), p.face.dot(v)); p.face.applyAxisAngle(u, y * ease(dt, k)); stance(p.face, u, p.globe); return abs(y); }

// what the flat parts of the engine still ask for: answers that leave you where you are
export class FlatEnough {
  constructor(F, first) { this.F = F; this.b = first; this.bounds = [-1e4, -1e4, 1e4, 1e4]; this.movers = []; this.nx = this.nz = 0; this.under = 'grass'; this.count = 0; this.what = null; }
  // the top half of the first ball, as ground: enough for a cat to live on
  height(x, z) { const b = this.b, dx = x - b.c.x, dz = z - b.c.z, r = b.r * b.s, q = r * r - dx * dx - dz * dz; if (q <= 0) return b.c.y; const y = sqrt(q); return b.c.y + y + b.h(T4.set(dx, y, dz).divideScalar(r)) * y / r; }
  floor(x, z, y) { if (y === undefined || y > 1e3) return this.height(x, z); const h = this.height(x, z); return abs(y - h) < 2.6 ? h : y; }
  over(x, y, z) { const b = this.b, l = hypot(x - b.c.x, y - b.c.y, z - b.c.z) - b.r * b.s; return l > -1.5 && l < 4; }
  push(q, r = .28, y, tall = 1.6) { const h = this.height(q.x, q.z); if (y !== undefined && abs(y - h) > 2.6 || !this.over(q.x, h, q.z)) return 0; const p = V(q.x, h, q.z), n = this.F.push(this.b, p, r, tall); if (n > 0) { q.x = p.x; q.z = p.z; } return n || 0; }
  clear(x, y, z, x1, y1, z1, r) { return this.over(x, y, z) ? this.F.clear(V(x, y, z), V(x1, y1, z1), r) : 1; }
  near() { return []; } inside() { return false; } mover(s) { this.movers.push(s); return s; } box() { } post() { } wall() { } deck() { }
}
export { V as vec, flat as along, smooth, clamp, ease };
void T3;
