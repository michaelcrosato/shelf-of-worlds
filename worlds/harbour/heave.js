// Throwing a line from one boat to another, with one button: hold to swing it, let go to throw. The dots show where it would come down just now.
import { THREE } from '../../engine/world.js';
import { WIND } from './plan.js';
const { PI, sin, cos, max, min, abs, hypot, atan2 } = Math, DOTS = 12, REACH = [3.5, 13.5];
// nobody at the wheel: she lies as the sea lets her
const IDLE = { move: { x: 0, y: 0 }, held: () => false, value: () => 0, pressed: () => false, rumble() { }, trigger() { }, assist: false, device: 'none', keyed: false };
export class Heave {
  scheme = 'line'; heave = true; camera = { dist: 6.6, up: 2.3, side: 1.0, lazy: .4, rest: .20, free: true, wide: 3, high: 1.1, low: -.15 };
  constructor(W, S) { this.W = W; this.S = S; const g = new THREE.SphereGeometry(.09, 8, 6),
    m = this.dots = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: .9, depthTest: false, toneMapped: false }), DOTS + 1); m.frustumCulled = false; m.renderOrder = 40;
    m.visible = false; m.layers.set(1 + W.who.n); m.castShadow = false; W.R.fx.add(m); this.M = new THREE.Matrix4(); }
  // who threw it goes back to what they were doing
  back() { const W = this.W; W.board(this.helm ? W.boat : W.along, true); if (this.helm) W.cam.snap(W.me, W.boat.ry + PI + .4); }
  enter() { const W = this.W, m = W.me; this.helm = W.who.n === 0; this.k = 0; this.off = 0; this.state = 'ready'; this.t = 0; m.busy = true; m.act = ''; m.hold = ''; this.tries = 0; if (this.helm) W.boat.thr = 0;
    const b = this.S.tow.b; W.cam.yaw = atan2(m.x - b.x, m.z - b.z) - .25; W.cam.pitch = .2; this.S.line.lay(); }
  leave() { const W = this.W, m = W.me; m.busy = false; m.act = ''; m.rx = m.rz = 0; m.seat = undefined; this.dots.visible = false; W.ui.gauge(null); this.S.flying = false; if (!this.S.tow.made) this.S.line.m.visible = false; }
  update(dt, I, cam) {
    const W = this.W, S = this.S, B = W.boat, m = W.me, T = S.tow, b = T.b, L = S.line; let F = { x: B.x, y: B.eye || 0, z: B.z, ry: B.ry, speed: 0, fast: 0 };
    if (this.helm) { F = B.update(dt, IDLE, cam); B.v *= 1 - min(1, dt * .8); const d = hypot(b.x - B.x, b.z - B.z) || 1; if (d > 11.5) { B.x += (b.x - B.x) / d * dt * .9; B.z += (b.z - B.z) / d * dt * .9; } }
    // standing in the stern sheets, turned to them
    const E = B.body.matrixWorld.elements, a = [.42, B.o.seat[1], -1.95]; m.x = E[0] * a[0] + E[4] * a[1] + E[8] * a[2] + E[12]; m.y = E[1] * a[0] + E[5] * a[1] + E[9] * a[2] + E[13];
      m.z = E[2] * a[0] + E[6] * a[1] + E[10] * a[2] + E[14]; m.rx = B.pitch * .5; m.rz = B.roll * .5; m.speed = 0; m.busy = true; const dx = b.x - m.x, dz = b.z - m.z, D = hypot(dx, dz), to = atan2(dx, dz);
      this.off = max(-.5, min(.5, this.off - I.move.x * dt * .7)); this.off *= 1 - min(1, dt * .5); const aim = to + this.off; m.ry = aim; this.t += dt;
    const hand = this.hand ||= {}; hand.x = m.x + sin(aim) * .3; hand.y = m.y + 1.5; hand.z = m.z + cos(aim) * .3; const held = I.held('swing');
    if (this.state === 'ready') {
      if (held) { this.k += dt * .85; this.held = true; m.act = 'toss'; m.k = .5 * abs(sin(this.k * 4)); if ((this.whirr = (this.whirr || 0) - dt) < 0) { this.whirr = .42; W.sound.play('heave', { k: .3 + .3 * this.pow() });
        I.rumble(.05, .15 + .2 * this.pow(), 60); } } else { m.act = ''; if (this.held) { this.held = false; this.throw(aim, D, I); } }
      const p = this.pow(), R = REACH[0] + (REACH[1] - REACH[0]) * p, good = abs(R - D) < this.kind(I) && abs(this.off) < .22;
        if (this.state === 'ready') { W.ui.gauge({ text: held ? 'Let go to throw' : `${I.chip('swing')} Hold to swing the line`, bar: 'power', k: held ? p : 0, hot: held && good, far: D > 14.5 ? 'Too far off' : '' });
        this.show(held, hand, aim, R, good); } if (D > 17.5) { W.ui.say('<b>Too far.</b> Bring her in a little.', 3); this.back(); return F; }
      if (I.pressed('use')) { I.eat?.('use'); this.back(); return F; }
    } else {
      // the line in the air, in the water, and coming back
      this.dots.visible = false; W.ui.gauge(null); L.m.visible = true; S.flying = true; Object.assign(L.a, hand); const u = min(1, this.t / this.T), e = L.b; if (this.state === 'fly') { m.act = 'toss';
        m.k = min(1, .5 + this.t * 1.4); e.x = this.p0.x + (this.p1.x - this.p0.x) * u; e.z = this.p0.z + (this.p1.z - this.p0.z) * u; e.y = this.p0.y + (this.p1.y - this.p0.y) * u + 4 * this.top * u * (1 - u);
        L.len = hypot(e.x - hand.x, e.y - hand.y, e.z - hand.z) * 1.08 + .4; if (u >= 1) { this.t = 0; if (this.hit) { this.state = 'caught'; W.sound.play('taut', { k: .9 }); I.rumble(.5, .5, 160); S.two[0].happy = 1;
        W.after(3, () => { S.two[0].happy = 0; }); W.ui.say('<b>They have it!</b>', 3); } else { this.state = 'miss'; W.sound.play('plop', { k: 1 });
        for (let i = 0; i < 10; i++) W.sea.spray(e.x, e.y + .2, e.z, (Math.random() - .5) * 2, 1 + Math.random() * 2, (Math.random() - .5) * 2); W.ui.say(MISS[this.why][this.tries++ % 2], 3.4); } } }
      if (this.state === 'caught') { T.point(b, T.o.to, L.b); L.len += (12 - L.len) * min(1, dt * 2); if (this.t > .9) { S.fast(); this.back(); return F;
        } } if (this.state === 'miss') { e.y += (W.sea.at(e.x, e.z)[0] - e.y) * min(1, dt * 6); if (this.t > .7) { const q = min(1, (this.t - .7) / .9); e.x += (hand.x - e.x) * q * .2; e.z += (hand.z - e.z) * q * .2;
        L.len = max(1, hypot(e.x - hand.x, e.z - hand.z) * 1.05 + .4); if (q >= 1) { this.state = 'ready'; this.k = 0; L.m.visible = false; S.flying = false; } } } if (S.flying && !S.boat.visible) L.update(dt);
    }
    return F;
  }
  // up, and down again, for as long as it is held
  pow() { const v = this.k % 2; return v < 1 ? v : 2 - v; }
  kind(I) { return I.assist ? 2.7 : 2.0; }
  throw(aim, D, I) { const W = this.W, R = REACH[0] + (REACH[1] - REACH[0]) * this.pow(), h = this.hand, b = this.S.tow.b; this.hit = abs(R - D) < this.kind(I) && abs(this.off) < .24; this.why = R < D ? 'short' : 'long';
    this.p0 = { ...h }; const x = h.x + sin(aim) * R + (this.hit ? 0 : WIND[0] * .6), z = h.z + cos(aim) * R + (this.hit ? 0 : WIND[1] * .6); this.p1 = this.hit ? { x: b.x, y: b.y + 1.3, z: b.z } : { x, y: W.sea.at(x, z)[0], z };
    this.T = .55 + R * .045; this.top = 1.1 + R * .13; this.t = 0; this.state = 'fly'; Object.assign(this.S.line.a, h); Object.assign(this.S.line.b, h); this.S.line.len = 1; this.S.line.lay(); W.sound.play('heave', { k: 1 });
    I.rumble(.4, .5, 120); }
  // the dots: a path through the air, and a bigger one where it ends
  show(on, h, aim, R, good) { const m = this.dots; m.visible = on; if (!on) return; const top = 1.1 + R * .13, y1 = .5; for (let i = 0; i <= DOTS; i++) { const u = (i + 1) / (DOTS + 1), s = i === DOTS ? 2.6 : 1;
    this.M.makeScale(s, s, s).setPosition(h.x + sin(aim) * R * u, h.y + (y1 - h.y) * u + 4 * top * u * (1 - u), h.z + cos(aim) * R * u); m.setMatrixAt(i, this.M); } m.instanceMatrix.needsUpdate = true;
    m.material.color.setHex(good ? 0xa8ff9a : 0xffd890); }
}
const MISS = { short: ['<b>Short.</b> Haul it in and give it more.', '<b>The wind had that one.</b> Again.'], long: ['<b>Right over them.</b> A little less.', '<b>Too much arm.</b> Again.'] };
