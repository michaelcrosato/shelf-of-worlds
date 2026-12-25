// Riding along: a second seat in what player one drives, for the other player.
//   W.along = new Along(W, { on: () => W.boat, group: () => W.boat.body, seat: [.5, .6, -1.4], act: 'bench', h: .42, out: () => W.landing, wait: 'Not yet. She has to be alongside first.' })
//   along(W)     adds the prompt beside it, offered only while player one sits at the wheel. In def.join, with 'along' in def.mine
//   use(W)       if (W.mover === W.along) return W.along.hop();
// out() is where one can get off just now: { x, z, ry }, or nothing. When the driver gets off, so does whoever rode along.
import * as THREE from 'three';
const { hypot, sin, cos, abs } = Math, V = new THREE.Vector3();
export class Along {
  scheme = 'walk'; act = 'along';
  constructor(W, o) { this.W = W; this.o = o; this.camera = { dist: 6.4, up: 1.6, side: 0, lazy: 1.4, rest: .15, wide: 6, ...o.camera }; }
  driven() { const W = this.W; return W.as(W.first, () => W.mover === this.o.on()); }
  enter() { const m = this.W.me, o = this.o; m.busy = true; m.act = o.act || 'bench'; m.seat = o.h ?? .42; m.speed = 0; m.pivot = 0; this.W.ui.say(o.words || `<b>Hold on.</b> ${this.W.input.chip('use')} to get off again.`, 5); }
  leave() { const m = this.W.me; m.busy = false; m.act = ''; m.seat = undefined; m.rx = m.rz = 0; }
  update(dt) {
    const W = this.W, b = this.o.on(), m = W.me, s = this.o.seat; if (!this.driven()) { const d = W.first.kept.me || W.me; this.off({ x: d.x + cos(d.ry) * .9, z: d.z - sin(d.ry) * .9, ry: d.ry }); return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: 0, fast: 0 }; }
    V.set(...s).applyMatrix4(this.o.group().matrixWorld); m.x = V.x; m.y = V.y - (this.o.h ?? .42); m.z = V.z; m.ry = b.ry + (this.o.turn || 0); m.rx = b.pitch || 0; m.rz = b.roll || 0; m.speed = 0; m.air = 0; void dt; return { x: b.x, y: b.y, z: b.z, ry: b.ry, speed: hypot(b.vx || 0, b.vz || 0) || abs(b.v || 0), fast: 0 };
  }
  off(p) { const W = this.W; W.off(p.x, p.z, p.ry); W.space.push(W.me, .28, W.me.y); W.cam.snap(W.me); W.sound.play('step'); }
  hop() { const W = this.W, p = this.o.out(); if (p) this.off({ ...p, x: p.x + cos(p.ry) * .8, z: p.z - sin(p.ry) * .8 }); else W.ui.say(this.o.wait || 'Not while it is moving.', 2.6); }
}
export function along(W, r = 4.2) { W.ride2 = W.along; if (W.rideSpot) return; const b = () => W.ride2.o.on(); W.rideSpot = W.spots.add({ get x() { return b().x; }, get z() { return b().z; }, get y() { return W.me.y; }, r, tall: 5, when: () => W.who.n > 0 && W.mover === W.feet && !W.me.busy && W.ride2.driven(), label: 'Ride along', use: () => W.board(W.ride2) }); }
