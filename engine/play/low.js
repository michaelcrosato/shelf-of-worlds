// On foot where things weigh little: long slow leaps, a loping bound when you run, and a small jet on the back while the jump button stays down.
//
//   W.feet = new Low(me, W, { g: 1.75, jump: 2.7, jet: 1.15, inside: () => false })
//
// Indoors (inside() is true) it walks almost like anywhere else, a little floaty. Worlds hear: 'jump', 'land' (how hard), 'step', 'jet' (1 on, 0 off).
import { Walk } from './move.js';
import { wrap } from './camera.js';
const { sin, cos, max, min, hypot, atan2, exp, PI, floor, abs } = Math, ease = (dt, k) => 1 - exp(-dt * k);
export class Low extends Walk {
  constructor(me, W, o = {}) { super(me, W, { walk: 1.7, run: 4.4, sprint: 6.9, turn: 9, accel: 8, jump: 2.7, g: 1.75, jet: 1.15, push: 4.5, r: .30, ...o }); this.fuel = 1; this.leap = false; this.bound = false; this.lead = 1; this.dip = 0; this.airT = 0; this.jetting = 0; }
  enter() { super.enter(); this.leap = this.bound = false; this.jetting = 0; this.me.squat = 0; }
  leave() { if (this.jetting) this.W.on?.('jet', 0); this.jetting = 0; this.me.lope = 0; if (this.me.act === 'lope') this.me.act = ''; }
  update(dt, I, cam) {
    const m = this.me, o = this.o, S = this.W.space, y0 = cam.yaw, mv = I.move, mag = min(1, hypot(mv.x, mv.y)), wx = mv.x * cos(y0) + mv.y * sin(y0), wz = -mv.x * sin(y0) + mv.y * cos(y0), run = I.held('run') && mag > .1, inn = !!o.inside?.(), free = !m.busy;
    let top = run ? o.sprint : I.keyed ? o.run * .85 : mag < .55 ? o.walk * mag / .55 : o.walk + (o.run - o.walk) * (mag - .55) / .45; if (inn) top *= .72; top *= this.W.slow || 1;
    // steep ground slows a walk, so a climb is better done in leaps
    if (this.ground && mag > .05) { const e = .7, ux = wx / mag, uz = wz / mag, sl = (S.floor(m.x + ux * e, m.z + uz * e, m.y + .4) - m.y) / e; if (sl > .32) top /= 1 + (sl - .32) * 2.1; }
    const g = inn ? 4.6 : o.g, tx = mag > .05 && free ? wx / mag * top : 0, tz = mag > .05 && free ? wz / mag * top : 0, loose = this.leap && !this.ground, a = this.ground ? o.accel : loose ? (mag > .05 ? 1.15 : .05) : mag > .05 ? 5 : 9;
    this.vx += (tx - this.vx) * ease(dt, a); this.vz += (tz - this.vz) * ease(dt, a); let sp = hypot(this.vx, this.vz); if (sp < .05 && !mag) this.vx = this.vz = sp = 0;
    const ox = m.x, oz = m.z; m.x += this.vx * dt; m.z += this.vz * dt; const step = this.ground ? S.floor(m.x, m.z, m.y) - m.y : 0; if (step > .5 + sp * dt * 2.6) { m.x = ox; m.z = oz; } if (S.push(m, o.r, m.y) > 0) { const vn = this.vx * S.nx + this.vz * S.nz; if (vn < 0) { this.vx -= vn * S.nx; this.vz -= vn * S.nz; } this.hit = S.what; } else this.hit = null;
    if (sp > .25 && free) { const t = atan2(this.vx, this.vz), d = wrap(t - m.ry); m.ry = wrap(m.ry + d * ease(dt, o.turn * min(1, .35 + sp / 3) * (loose ? .35 : 1))); m.turn += (max(-1, min(1, d * 1.2)) * min(1, sp / 4) * .28 - m.turn) * ease(dt, 6); } else m.turn += -m.turn * ease(dt, 6);
    // up and down
    const f = S.floor(m.x, m.z, m.y); this.under = S.under; this.want = I.pressed('jump') ? .16 : max(0, this.want - dt); this.coyote = this.ground || this.bound ? .14 : max(0, this.coyote - dt); let land = 0;
    if (this.want > 0 && this.coyote > 0 && free) { this.vy = max(this.vy, 0) * .3 + (inn ? 2.5 : o.jump); this.ground = this.bound = false; this.leap = true; this.airT = 0; this.want = this.coyote = 0; this.from = [m.x, m.z, m.y]; m.snap = true; this.W.on?.('jump', this); }
    const jet = !inn && free && this.leap && !this.ground && this.airT > .24 && I.held('jump') && this.fuel > 0; if (jet !== !!this.jetting) { this.jetting = jet ? 1 : 0; this.W.on?.('jet', this.jetting); }
    if (this.ground) { this.fuel = min(1, this.fuel + dt * .9); const drop = m.y - f; if (drop > .55) { this.ground = false; this.leap = true; this.vy = 0; this.airT = .3; this.from = [m.x, m.z, m.y]; } else { const y = m.y; m.y += (f - m.y) * ease(dt, f > m.y ? 18 : 14); this.slope = (m.y - y) / max(.01, sp * dt); } }
    else { this.airT += dt; if (jet) { this.fuel = max(0, this.fuel - dt / o.jet); this.vy += o.push * dt * (this.vy < 0 ? 1.6 : 1); const k = 2.2 * dt; if (mag > .05 && sp < o.sprint * 1.25) { this.vx += wx / mag * k; this.vz += wz / mag * k; } } else if (!this.leap || inn) this.fuel = min(1, this.fuel + dt * .5);
      this.vy -= (this.bound && mag < .05 ? g * 4 : g) * dt; m.y += this.vy * dt; if (m.y <= f && this.vy <= 0) { land = -this.vy; m.y = f; this.vy = 0; this.ground = true; m.snap = false; const far = this.leap && this.from ? hypot(m.x - this.from[0], m.z - this.from[1]) : 0; this.dip = min(1, land / 4);
        if (this.leap) this.W.on?.('land', land); this.last = far; if (this.leap && far > 3) this.W.on?.('leapt', far); this.leap = this.bound = false; } }
    const real = hypot(m.x - ox, m.z - oz) / max(dt, 1e-4); m.speed += (min(sp, real + .4) - m.speed) * ease(dt, 14); this.dip += -this.dip * ease(dt, 6); m.squat = this.dip;
    // the bound: each stride pushes off a little, floats, and comes down on the other foot
    const lope = !inn && m.speed > 2.5 && free && !this.leap; m.lope = (m.lope || 0) + ((lope ? 1 : 0) - (m.lope || 0)) * ease(dt, 7);
    if (lope && this.ground && (this.rest = (this.rest || 0) - dt) <= 0) { this.lead = -this.lead; const k = min(1, m.speed / 7); this.vy = .42 + .42 * k + max(0, min(.6, (this.slope || 0))) * m.speed * .5; this.T = 2 * this.vy / g; this.airT = 0; this.ground = false; this.bound = true; this.rest = .085;
      this.W.on?.('step', { kind: this.under, k: .35 + .5 * k, x: m.x, y: m.y, z: m.z, foot: this.lead > 0 ? 1 : 0, ry: m.ry, lope: true }); }
    m.lead = this.lead; m.lopeT = this.bound ? min(1, this.airT / (this.T || .6)) : 0; if (this.jetting) m.jet = min(1, (m.jet || 0) + dt * 6); else m.jet = max(0, (m.jet || 0) - dt * 4);
    m.air += ((this.leap && !this.ground ? 1 : 0) - m.air) * ease(dt, this.ground ? 9 : 7); m.vy = this.vy * 1.5; m.slope = this.ground ? max(-.5, min(.5, this.slope || 0)) * min(1, m.speed) : 0; if (m.act === '' || m.act === 'lope') m.act = m.lope > .5 ? 'lope' : '';
    const ph = m.phase; m.phase += dt * (m.speed < 2.2 ? 1.5 + m.speed * 2.15 : 4.4 + m.speed * 1.12) * min(1, m.speed * 1.6) * (this.leap ? .15 : 1); if (this.ground && !lope && m.speed > .35 && floor(ph / PI + .5) !== floor(m.phase / PI + .5)) this.W.on?.('step', { kind: this.under, k: min(1, m.speed / 5), x: m.x, y: m.y, z: m.z, foot: floor(m.phase / PI + .5) & 1, ry: m.ry });
    this.slope *= .9; return { x: m.x, y: m.y + (this.bound ? 0 : 0), z: m.z, ry: m.ry, speed: m.speed, fast: max(0, min(1, (m.speed - 5) / 3)), slope: 0 };
  }
}
void abs; void sin;
