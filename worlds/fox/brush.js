// Going through things: bushes that rustle and shed what they wear when you push through them, and in autumn, now and then, one great gold leaf that comes down on its own and wants to be caught in the air.
import { Geo } from '../../engine/gfx/geo.js';
import * as P from './plan.js';
import { store } from './life.js';
const { sin, cos, hypot, max, min, floor, random, PI } = Math, { season, height } = P, rnd = (a, b) => a + (b - a) * random(), CELL = 4, key = (x, z) => floor(x / CELL) * 997 + floor(z / CELL);
const SHED = [{ pick: [[.52, .74, .18], [.98, .82, .86], [.40, .60, .14]], size: .026, life: 1.6, up: 1.0 }, { pick: [[.16, .34, .08], [.26, .46, .10]], size: .028, life: 1.4, up: 1.0 }, { pick: [[.95, .48, .07], [.88, .26, .045], [.98, .72, .16]], size: .036, life: 2.0, up: 1.3 }, { pick: [[.84, .90, 1], [.92, .95, 1]], size: .024, soft: .8, life: 1.0, up: .7 }];
export class Brush {
  constructor(W) {
    this.W = W; this.grid = new Map(); for (const b of W.bushes) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const x = b.x + i * CELL, z = b.z + j * CELL, k = key(x, z); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(b); }
    // the leaf: broad, five fingers, a little light of its own so that you see it come
    const g = new Geo(12), R = [[0, -.62], [.10, -.30], [.42, -.46], [.36, -.16], [.80, .02], [.44, .14], [.52, .52], [.20, .36], [0, .92]]; g.set({ l: 'fabric', c: [1.7, .92, .16], u: 3, g: .5 }); const c = g.v(0, .06, 0, 0, 1, 0, .5, .5), ring = [...R, ...R.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => g.v(x, .16 * Math.abs(x), y, 0, 1, 0, x, y)); for (let i = 0; i < ring.length; i++) g.i.push(c, ring[(i + 1) % ring.length], ring[i]); g.tube([[0, .01, -.55], [.03, .0, -.95]], .02, 4);
    this.p = W.group(); W.add(g, { parent: this.p, actor: true, cast: false, material: W.mat({ side: 2 }) }); this.p.scale.setScalar(.115); this.p.visible = false; this.on = false; this.t = 5; this.n = 0; this.best = store('leaves') || 0;
  }
  update(dt) {
    const W = this.W; for (const m of W.everyone) {
      const near = this.grid.get(key(m.x, m.z)); m.brush = max(0, (m.brush || 0) - dt); if (near && m.speed > .5 && !m.brush) for (const b of near) if (hypot(b.x - m.x, b.z - m.z) < b.r) { const v = min(1, m.speed / 7), s = P.most(b.x, b.z), y = height(b.x, b.z); m.brush = .34 - .18 * v; W.sound.play('rustle', { x: b.x, z: b.z, k: .16 + .5 * v }); if (v > .2) { W.fling.burst(m.x, y + .35 + .3 * v, m.z, 2 + floor(5 * v), .5 + .9 * v, { ...SHED[s], vx: sin(m.ry) * m.speed * .2, vz: cos(m.ry) * m.speed * .2 }); W.as(W.of(m), () => W.input.rumble?.(.02, .14 * v, 40)); } break; }
    }
    this.leaf(dt);
  }
  leaf(dt) {
    const W = this.W, p = this.p.position; this.t -= dt; if (!this.on) { if (this.t > 0 || W.trial?.on || W.year?.end) return; const m = W.everyone[floor(random() * W.everyone.length)]; this.t = 2; if (season(m.x, m.z)[2] < .7 || m.busy) return; const a = m.ry + rnd(-.7, .7), d = 3.4 + m.speed * .9; this.x = m.x + sin(a) * d; this.z = m.z + cos(a) * d; this.y = height(this.x, this.z); this.h = 3.1; this.a = rnd(0, 6); this.on = true; this.p.visible = true; return; }
    this.h -= dt * .52; this.a += dt; const f = min(1, this.h * 1.5), s = sin(this.a * 1.9); p.set(this.x + .55 * s * f, this.y + max(.03, this.h - .10 * cos(this.a * 3.8)), this.z + .4 * cos(this.a * 1.3) * f); this.p.rotation.set(.5 * cos(this.a * 1.9) * f, this.a * .8, -.7 * cos(this.a * 1.9) * f);
    for (const m of W.everyone) { const q = m.mouth; if (this.h > .34 && hypot(q.x - p.x, q.z - p.z) < .52 && Math.abs(q.y - p.y) < .40) { this.n++; this.end(5); W.sound.play('ok', { k: .9 }); W.fling.burst(p.x, p.y, p.z, 10, .9, { pick: [[1, .74, .18], [.95, .50, .08]], size: .022, life: 1.1 }); W.as(W.of(m), () => { W.input.rumble?.(.2, .4, 90); if (this.n > this.best) store('leaves', this.best = this.n); W.ui.say(this.n === 1 ? 'Out of the air! A leaf to carry about for a while.' : `<b>${this.n} leaves</b> before they touched the ground.`, 2.6); W.tell?.('leaf', this.n); }); return; } }
    if (this.h < -2.5) { this.n = 0; this.end(9); } }
  end(t) { this.on = false; this.p.visible = false; this.t = t + rnd(0, 5); }
  row() { return { name: 'Leaves out of the air', help: 'In autumn a great gold leaf comes down now and then. Leap before it lands.', state: this.best ? `Best ${this.best} in a row` : '', go: null }; }
  forget() { store('leaves', null); this.best = this.n = 0; }
}
void PI;
