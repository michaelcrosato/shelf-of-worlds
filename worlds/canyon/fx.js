// What the wheels throw up, and the marks they leave.
import { Dust, Marks } from '../../engine/gfx/dust.js';
import { Sparks } from '../../engine/gfx/weather.js';
import { curve } from '../../engine/gfx/geo.js';
import { land, wet, YARD } from './plan.js';
import { dustAt } from './soil.js';
const { sin, cos, max, min, abs, random, hypot } = Math, R1 = (a, b) => a + (b - a) * random();
const EARTH = { gravel: [.80, .50, .33], sand: [.84, .46, .29], lake: [.92, .74, .55], tarmac: [.55, .42, .35], wood: [.62, .46, .34], rock: [.72, .42, .28] };
export class Fx {
  constructor(W) { this.W = W; const q = W.R.quality.grass, n = q < .3 ? 260 : q < .6 ? 420 : 640; this.dust = new Dust(W.R, { count: n }); this.k = q < .3 ? .55 : q < .6 ? .8 : 1; this.marks = new Marks(W.R, land, q < .3 ? 1400 : 2800);
    this.sparks = new Sparks(W.R, { count: 90, size: .05, color: [1.4, .75, .22], gravity: 9, fade: 2.0 }); }
  // one car, every frame. mine: the player's own, which gets the most
  car(c, dt, mine) {
    const { dust, marks } = this, v = c.speed, far = this.W.afar(c.x, c.z), k = this.k * (mine ? 1 : .8) * (far > 260 ? 0 : far > 120 ? .5 : 1); c.acc ??= [0, 0, 0, 0]; const back = [-sin(c.ry), -cos(c.ry)];
    for (const w of c.w) {
      const rear = w.i > 1, u = w.u, ground = u.name; if (!w.on || v < .6 && w.spin < 1) { marks.lift(w); continue; } const slip = min(1.4, w.slip), wood = ground === 'wood';
      if (w.wet > .03) { marks.lift(w); c.drip = 5; const amt = min(1, v / 14) * min(1, w.wet * 4) * (rear ? .7 : 1.1); c.acc[w.i] += dt * v * 2.6 * k * amt;
        while (c.acc[w.i] > 1) { c.acc[w.i]--; const s = w.x > 0 ? 1 : -1, sx = cos(c.ry) * s, sz = -sin(c.ry) * s, up = R1(1.6, 4.6) * min(1.25, v / 13), out = R1(.8, 3.6) * min(1.2, v / 13);
        dust.puff(w.wx + sx * .2, w.y + w.wet + .05, w.wz + sz * .2, c.vx * R1(.35, .75) + sx * out, up, c.vz * R1(.35, .75) + sz * out, { size: R1(.10, .30), grow: R1(.35, 1.1), life: R1(.45, .95), fall: 9.8, alpha: R1(.5, .85), c: [.86, .86, .84], wet: 1 }); } continue; }
      if (!wood) { const lk = ground === 'lake' ? .30 : ground === 'tarmac' ? (slip > .5 ? .55 : 0) : .26, dark = min(1, lk + slip * .75); if (dark > .1 && (rear || slip > .3 || mine)) marks.line(w, w.wx, w.y, w.wz, .115 + .05 * min(1, slip), dark); else marks.lift(w); } else marks.lift(w);
      // dust: a haze from rolling, thick clouds from sliding
      const loose = ground === 'tarmac' ? .10 : wood ? .22 : 1, roll = rear ? min(1, max(0, v - 4) / 22) * .85 : .10 * min(1, v / 20), rate = (roll * 11 + slip * (rear ? 26 : 10) * min(1, (v + w.spin) / 7)) * loose * k; c.acc[w.i] += dt * rate; let guard = 4;
        while (c.acc[w.i] > 1 && guard-- > 0) { c.acc[w.i]--; const e = wood || ground === 'tarmac' ? EARTH[ground] : dustAt(w.wx, w.wz, EARTH[ground] || EARTH.gravel), big = min(1, slip + v / 60);
        dust.puff(w.wx + back[0] * R1(0, .5) + R1(-.15, .15), w.y + .12, w.wz + back[1] * R1(0, .5) + R1(-.15, .15), c.vx * R1(.10, .38) + R1(-1, 1) * (1 + slip) + back[0] * w.spin * .25, R1(.5, 1.5) * (.7 + slip * .7), c.vz * R1(.10, .38) + R1(-1, 1) * (1 + slip) + back[1] * w.spin * .25, { size: R1(.25, .5), grow: R1(1.5, 2.9) * (.6 + .8 * big), life: R1(1.8, 3.9) * (.7 + .5 * big), fall: -.10, alpha: (ground === 'lake' ? .42 : .46) * (.45 + .55 * big), c: e });
        } if (c.acc[w.i] > 3) c.acc[w.i] = 0;
      // grit thrown back
      if (rear && !wood && ground !== 'tarmac' && random() < dt * (v * .5 + slip * 26) * k * .8) dust.puff(w.wx, w.y + .15, w.wz, c.vx * .5 + back[0] * R1(1, 5) + R1(-1.5, 1.5), R1(1.5, 4.5), c.vz * .5 + back[1] * R1(1, 5) + R1(-1.5, 1.5), { size: R1(.03, .07), grow: .02, life: .8, fall: 9.8, alpha: .95, c: dustAt(w.wx, w.wz, [.80, .48, .32]).map(q => q * .5), wet: 2 });
    }
    if (c.drip > 0) { c.drip -= dt; if (random() < dt * 22 * k && v > 1 && !(c.wetness > .03)) dust.puff(c.x + R1(-.7, .7), c.y - .3, c.z + R1(-.7, .7), c.vx * .8, -.4, c.vz * .8, { size: R1(.03, .06), grow: .05, life: .5, fall: 9.8, alpha: .8, c: [.8, .82, .84], wet: 1 }); }
  }
  burst(x, y, z, n, o = {}) { for (let i = 0; i < n * this.k; i++) { const a = R1(0, 6.3), s = R1(.4, 1) * (o.speed || 3);
    this.dust.puff(x + cos(a) * .4, y + .15, z + sin(a) * .4, cos(a) * s + (o.vx || 0), R1(.4, 1.6) * (o.up || 1), sin(a) * s + (o.vz || 0), { size: R1(.25, .5), grow: R1(1.2, 2.6) * (o.grow || 1), life: R1(1.4, 3), fall: -.08, alpha: o.alpha || .55, c: o.c || dustAt(x, z, EARTH.gravel) }); } }
  splash(x, y, z, n, k = 1) { for (let i = 0; i < n * this.k; i++) { const a = R1(0, 6.3), s = R1(.6, 4) * k; this.dust.puff(x, y, z, cos(a) * s, R1(2, 6) * k, sin(a) * s, { size: R1(.12, .3), grow: R1(.4, 1.3), life: R1(.6, 1.1), fall: 9.8, alpha: .8, c: [.86, .86, .84], wet: 1 }); } }
  // who was here before you: in to the pumps and out again, away from the stall, and somebody who could not help going round twice
  before() {
    const T = [[YARD, .46], [YARD.map(([x, z], i) => [x + 1.5 * sin(i * 1.7), z - 1.1 + .9 * cos(i * 2.3)]), .34], [[[-24.4, 166.3], [-21, 170.2], [-14, 175.6], [-3, 180.2], [8, 185], [15, 188.6]], .46], [Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 3.7 * Math.PI + 2.2, r = 3.5 + .5 * sin(i * .45); return [-18.6 + r * cos(a), 172.2 + r * sin(a)]; }), .62]];
    for (const [P, k] of T) { const L = curve(P.map(([x, z]) => [x, 0, z]), P.length * 9), W = [{}, {}]; for (let i = 0; i < L.length; i++) { const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], u = b[0] - a[0], v = b[2] - a[2], l = hypot(u, v) || 1, e = min(1, i / 6, (L.length - 1 - i) / 6); W.forEach((w, j) => { const s = j ? .74 : -.74, x = L[i][0] + v / l * s, z = L[i][2] - u / l * s; this.marks.line(w, x, land(x, z), z, .125, k * e); }); } }
  }
  update(dt) { this.dust.update(dt); this.sparks.update(dt); }
}
void abs; void wet;
