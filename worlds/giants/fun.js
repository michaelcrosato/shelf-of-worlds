// The swing in the pear tree, and "Down the line": from back to back along the whole herd while it walks its evening ring.
import { Geo } from '../../engine/gfx/geo.js';
import { Trial, phantom } from '../../engine/play/trial.js';
import { HOOK, SEAT } from './kin.js';
import { LINE } from './walk.js';
import * as P from './plan.js';
const { sin, cos, PI, hypot, max, min, abs, atan2, exp } = Math, wrap = a => atan2(sin(a), cos(a)), RR = 27, C = [P.HIGH.x, P.HIGH.z];
// ---- the swing: a real pendulum, hung from a branch that walks. The stick pumps it
export class Swing {
  scheme = 'walk'; get camera() { return { dist: 5.6, up: 1.0, side: .3, high: 1.1, low: -.8, wide: 9, fov: 56 }; }
  constructor(W) { this.W = W; this.a = 0; this.v = 0; this.b = null; this.p = {}; const g = new Geo(2), l = HOOK[1] - SEAT[1]; for (const e of [-1, 1]) { g.set({ l: 'fabric', c: [.80, .66, .42], u: 3 }); g.tube([[0, 0, e * .24], [0, -l, e * .27]], .018, 5, { keep: 1 }); } g.set({ l: 'wood', c: [.95, .28, .18], u: 1.2 }); g.push(0, -l, 0).box(.26, .05, .66, .012).pop(); this.G = W.group(); W.add(g, { actor: true, parent: this.G }); this.l = l; this.G.rotation.order = 'YXZ'; }
  on(b) { const W = this.W; this.b = b; this.me = W.me; this.v = .4; this.base = null; W.board(this); W.sound.play('creak', { k: .5 }); }
  enter() { this.me.act = 'bench'; this.me.speed = 0; } leave() { this.me.act = ''; this.me.rx = this.me.rz = 0; this.b = null; this.me.seat = 0; }
  hang(dt) { const b = this.W.life.k.perry; b.at(2, HOOK[0], HOOK[1], HOOK[2], this.p); const s = b.size, l = this.l * s; if (this.last) { const ax = (this.p.x - this.last.x) / max(dt, .004), k = ax * cos(b.ry); void k; } this.v += (-9.8 / l * sin(this.a) - this.v * .10 - (b.wx || 0) * 0) * min(dt, .05); this.a += this.v * min(dt, .05); this.G.position.set(this.p.x, this.p.y, this.p.z); this.G.scale.setScalar(s); this.G.rotation.set(0, b.ry, this.a); this.G.visible = b.visible; }
  update(dt, I, cam) {
    const W = this.W, b = this.b, m = this.me, s = b.size, l = this.l * s, y = -I.move.y, go = this.v >= 0 ? 1 : -1; if (abs(I.move.y) > .25 || abs(I.move.x) > .5) this.v += go * .85 * dt * (abs(this.a) < .95 ? 1 : 0); void y; const was = this.sg; this.sg = go; if (was && was !== go && abs(this.a) > .35) { W.sound.play('creak', { k: .25 + .3 * abs(this.a) }); W.input.rumble(.1, .12, 60); if (abs(this.a) > .85 && !this.high) { this.high = 1; W.tell('swing'); W.ui.say('From up here you can see <b>over the hill,</b> which is walking.', 5); } }
    const o = l - .02, dx = sin(this.a) * o, c = cos(b.ry), q = sin(b.ry); m.x = this.p.x + c * dx; m.y = this.p.y - cos(this.a) * o - .52; m.z = this.p.z - q * dx; m.ry = wrap(b.ry + PI / 2); m.rx = this.a * .8; m.act = 'bench'; m.seat = .54; if (this.base !== null && dt > .001) cam.yaw = wrap(cam.yaw + wrap(b.ry - this.base)); this.base = b.ry;
    if (I.pressed('use') || I.pressed('jump')) { I.eat?.('use'); I.eat?.('jump'); this.high = 0; W.rider.mount(b, 1.0, .7, { quiet: true }); } return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: 0, fast: 0 };
  }
}
// ---- the ring, and the run along it
export class Line {
  constructor(W, life) {
    this.W = W; this.L = life; this.on = false; this.q = {}; const k = life.k, ids = [...LINE].reverse(), G = this.gates = ids.flatMap((id, i) => [{ id, u: 0, v: id === 'barrow' ? 5.9 : .4, x: 0, y: 0, z: 0, ry: 0, r: 1.5 * k[id].size }]); void G; this.off = [0]; for (let i = 1; i < LINE.length; i++) { const a = k[LINE[i - 1]], b = k[LINE[i]]; this.off.push(this.off[i - 1] + 5.8 * a.size * a.shape.long + 9.2 * b.size * (.4 + .6 * b.shape.neck) + 1.5); }
    const ghost = () => { const g = new Geo(2); g.push(0, 1.0, 0, 0, 0, 0, [.8, 1.3, .6]).sphere(.24, 12, 9).pop(); g.push(0, 1.55, 0).sphere(.13, 10, 8).pop(); for (const s of [-1, 1]) g.push(s * .09, .42, 0).cyl(.05, .07, .8, 6).pop(); return phantom(W, g.geometry(), [1.4, 1.1, .5]); };
    W.trials = [this.T = new Trial(W, { id: 'line', title: 'Down the line', words: 'From the last back to the first, over seven of them, while they walk', look: 'gate', gates: G, medals: [23, 26, 32], foot: true, slack: 1.6, body: () => W.me, ghost, beside: W => W.rider.mount(k.nod, .8, -3.4, { quiet: true }), go: W => { if (!W.who.n) this.form(); W.rider.mount(k.nod, 0, -3.4, { quiet: true }); W.me.ry = k.nod.ry; W.cam.snap(W.me, k.nod.ry + PI); }, end: () => { if (!W.who.n) this.part(); } })];
  }
  // everybody onto the ring, one behind the other
  form() { const W = this.W, k = this.L.k; W.walk.stop(); this.on = true; this.th = 2.6; LINE.forEach((id, i) => { const b = k[id], t = this.th - this.off[i] / RR; b.x = C[0] + sin(t) * RR; b.z = C[1] + cos(t) * RR; b.ry = atan2(cos(t), -sin(t)); b.want.lie = b.want.sleep = b.want.bow = 0; b.lift = -1; b.look = b.reach = null; b.m.led = true; b.yv = 0; b.place(); b.speed = 0; }); const p = k.pebble; p.x = C[0]; p.z = C[1]; p.want.lie = p.want.sleep = 0; p.m.led = true; p.place(); this.mark(); }
  mark() { for (const g of this.gates) { const b = this.L.k[g.id], a = b.top(g.u, g.v, this.q); g.x = a.x; g.y = a.y - .1; g.z = a.z; g.ry = b.ry; } }
  part() { const W = this.W; if (!this.on) return; this.on = false; const L = this.L, away = () => { L.settle(); }; if (W.mover === W.rider) W.all(() => { if (W.mover === W.rider) { const m = W.me; W.off(m.x, m.z); } }); away(); }
  update(dt) {
    if (!this.on) return; const W = this.W, k = this.L.k, D = this.L.D; if (W.trial?.hold) { for (const id of LINE) D.halt(k[id], dt); this.mark(); return; } if (!W.trial?.hold) this.th += dt * 1.25 / RR; LINE.forEach((id, i) => { const b = k[id], t = this.th - this.off[i] / RR, now = atan2(b.x - C[0], b.z - C[1]), gap = wrap(t - now) * RR, h = now + 5.5 / RR, tx = C[0] + sin(h) * RR, tz = C[1] + cos(h) * RR; D.turn(b, atan2(tx - b.x, tz - b.z), dt, 1.4); D.pace(b, max(0, min(2.4, 1.25 * (W.trial?.hold ? 0 : 1) + gap * .6)), dt); b.look = null; b.raise = -.12; }); this.mark(); const p = k.pebble; D.go(p, C[0] + sin(this.th * 2) * 9, C[1] + cos(this.th * 2) * 9, 2.4, dt);
    // whoever comes off is put back by a tail
    W.all(() => { if (W.trial?.on && W.mover === W.feet && !this.back) { const m = W.me, L = LINE.map(id => k[id]).sort((a, b) => hypot(a.x - m.x, a.z - m.z) - hypot(b.x - m.x, b.z - m.z)), b = L[0]; this.back = true; W.after(1.1, () => { this.back = false; if (!W.trial?.on || W.mover !== W.feet) return; W.rider.mount(b, 0, -3.2, { quiet: true }); W.me.ry = b.ry; W.air.puff(W.me.x, W.me.y, W.me.z, 8); W.sound.play('whoosh'); W.ui.say(`<b>${b.name}</b> puts you back with its tail.`, 2.4); }); } });
  }
}
void exp;
