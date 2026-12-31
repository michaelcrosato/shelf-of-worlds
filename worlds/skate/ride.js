// You and your board: getting on and off, walking about with it under your arm, climbing out of a pool, and what every trick sounds, feels and looks like.
import { THREE } from '../../engine/world.js';
import { Walk } from '../../engine/play/move.js';
import { Board, lay } from '../../engine/play/board.js';
import { Tape } from './tape.js';
import { OPTS } from './lines.js';
import * as P from './plan.js';
import '../../engine/audio/deck.js';
const { sin, cos, max, min, abs, hypot, atan2, PI, exp } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
// on foot in a place full of round walls: slow on a steep one, sliding back down it, and up over the edge when you keep pushing at it
export class Feet extends Walk {
  update(dt, I, cam) {
    const m = this.me, S = this.W.space, o = this.over; if (o) { o.t += dt / .55; const k = min(1, o.t); m.y = o.a[1] + (o.b[1] - o.a[1]) * sm(k / .62); const f = sm((k - .35) / .65); m.x = o.a[0] + (o.b[0] - o.a[0]) * f; m.z = o.a[2] + (o.b[2] - o.a[2]) * f; m.act = 'mantle'; m.k = k; m.air = 0; if (k >= 1) { this.over = null; m.act = ''; this.ground = true; this.vy = 0; m.y = S.floor(m.x, m.z, m.y + .3); } return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: 1, fast: 0, slope: 0 }; }
    const x0 = m.x, z0 = m.z, y0 = m.y, F = super.update(dt, I, cam); if (this.water) return this.swim(dt, F, x0, z0); if (!this.ground) return F; const e = .12, gx = (P.high(m.x + e, m.z) - P.high(m.x - e, m.z)) / (2 * e), gz = (P.high(m.x, m.z + e) - P.high(m.x, m.z - e)) / (2 * e), g = hypot(gx, gz), y = P.high(m.x, m.z); if (g < .85 || abs(m.y - y) > .4 || P.kind(m.x, m.z) === 'step') { this.push_ = 0; return F; }
    const nx = gx / g, nz = gz / g, into = (this.vx * nx + this.vz * nz) / 3; if (into > 0 || y > y0 + .02) { const k = cl((g - .85) / 1.2); m.x -= (m.x - x0) * k; m.z -= (m.z - z0) * k; } m.x -= nx * dt * min(2.2, g); m.z -= nz * dt * min(2.2, g); m.y = P.high(m.x, m.z);
    this.push_ = hypot(I.move.x, I.move.y) > .4 && into > .12 ? (this.push_ || 0) + dt : 0; if (this.push_ > .28) { this.push_ = 0; for (let d = .2; d < 4.4; d += .1) { const x = m.x + nx * d, z = m.z + nz * d, h = P.high(x, z), h2 = P.high(x + nx * .3, z + nz * .3); if (h > m.y + .25 && abs(h2 - h) < .05) { const q = { x: x + nx * .3, z: z + nz * .3 }; if (S.push({ ...q }, .28, h) > .01) break; this.over = { t: 0, a: [m.x, m.y, m.z], b: [q.x, h, q.z] }; m.ry = atan2(nx, nz); this.W.sound.play('rustle', { k: .6 }); break; } } } return F;
  }
  // the morning after: the pools are full, and you float
  swim(dt, F, x0, z0) { const m = this.me, d = P.high(m.x, m.z) < -.55 && P.kind(m.x, m.z) === 'tile' && !this.over, top = -.16; if (d && m.y < top - .9) { const s = !this.wet; this.wet = true; m.y += (top - 1.28 - m.y) * (1 - exp(-dt * 7)); this.vy = 0; this.ground = true; m.air = 0; const sp = hypot(this.vx, this.vz), k = 1 - .45 * min(1, dt * 60 * .5); m.x = x0 + (m.x - x0) * k; m.z = z0 + (m.z - z0) * k; m.act = 'float'; m.speed = 0; if (s) { this.W.sound.play('splash', { k: 1 }); this.W.splash?.(m.x, top, m.z); this.W.tell('swim'); } else if (sp > 1 && (this.pad = (this.pad || 0) - dt) < 0) { this.pad = .7; this.W.sound.play('splash', { k: .2 }); this.W.splash?.(m.x, top, m.z, .3); } } else if (this.wet) { this.wet = false; if (m.act === 'float') m.act = ''; } if (d && P.high(m.x + sin(m.ry) * .8, m.z + cos(m.ry) * .8) > -.2 && hypot(this.vx, this.vz) > .8) { const q = { x: m.x + sin(m.ry) * 1.1, z: m.z + cos(m.ry) * 1.1 }; this.over = { t: 0, a: [m.x, m.y, m.z], b: [q.x, P.high(q.x, q.z), q.z] }; } return { ...F, y: max(m.y, top - 1) }; }
}
// what each player has of their own
export const MINE = ['deck', 'hud', 'tape', 'got', 'wheel', 'edgeS', 'sparkT', 'shown', 'was', 'best2'];
export function hands(W) { W.feet = new Feet(W.me, W, { walk: 1.9, run: 4.3, sprint: 6.2 }); W.deck = new Board(W.me, W, OPTS(W)); W.tape = new Tape(7); W.hud = { t: 0 }; W.got ??= false; if (W.input === W.app.input) W.input.on.swipe = [([x, y]) => { const d = W.who.n ? W.first.kept.deck : W.deck; if (d?.mode === 'air' || d?.hold > 0) d.swipe = [x, y]; }]; return W.feet; }
export const riding = W => W.mover === W.deck;
export function hopOn(W, quiet) { if (riding(W)) return; W.got = true; W.board(W.deck, true); W.cam.dist = 3.6; if (!quiet) { W.sound.play('landhard', { k: .5 }); W.input.rumble(.25, .15, 60); } }
export function stepOff(W) { const d = W.deck, m = W.me; if (d.mode !== 'roll' || d.speed > 4.5) return; const x = d.x, z = d.z; d.end(); W.off(x, z, d.yaw ?? m.ry); m.y = W.space.floor(x, z, d.y + .3); W.sound.play('feetcatch', { k: .6 }); }
// ---- every board that is about, in one drawing call: under feet, under an arm, or waiting on the ground
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), SM = new THREE.Vector3();
export function boards(W) { const B = W.boards, A = B.instanceMatrix.array; let n = 0; const put = m => { if (n >= W.boardMax || !m.visible) return; if (m.act === 'board' && m.sk?.P) lay(m, A, n++ * 16); else if (m.carry) { const c = cos(m.ry), s = sin(m.ry), h = m.size || 1; E.set(0, m.ry + .06, -PI / 2 + .12); Q.setFromEuler(E); M.compose(V.set(m.x - c * .30 * h + s * .02, m.y + .80 * h, m.z + s * .30 * h + c * .02), Q, ONE); M.toArray(A, n++ * 16); } }; for (const m of W.riders) put(m); for (const p of W.two ? [W.first, W.two] : [W.first]) { const m = p === W.who ? W.me : p.kept.me; if (m) put(m); } for (const q of W.loose) if (!q.off) { E.set(q.rx || 0, q.ry, q.rz || 0); Q.setFromEuler(E); M.compose(V.set(q.x, q.y, q.z), Q, q.size ? SM.setScalar(q.size) : ONE); M.toArray(A, n++ * 16); } B.count = n; B.instanceMatrix.needsUpdate = true; }

// ---- once a frame for each player: the wheels, the counter, and the last few seconds kept for the film
const LOOP = { tile: 'wheeltile', step: 'wheeltile', stone: 'wheelstone', concrete: 'wheelstone', street: 'wheeltar', wood: 'wheelwood', ply: 'wheelwood', board: 'wheelwood' };
export function person(W, dt) {
  const d = W.deck, on = riding(W), S = W.sound, m = W.me; m.carry = W.got && !on && m.act !== 'float'; const roll = on && d.mode === 'roll' ? cl(d.speed / 9) : 0, k = LOOP[d.under] || 'wheeltile'; for (const l of ['wheeltile', 'wheelwood', 'wheelstone', 'wheeltar']) S.rate(l, l === k && roll > .02 ? .25 + .75 * roll : 0, roll); const g = on && d.on, v = g ? cl(abs(g.v) / 7) : 0; S.rate('truckbar', g && g.e.kind !== 'coping' && g.e.kind !== 'stone' ? .5 + .5 * v : 0, v); S.rate('truckrim', g && (g.e.kind === 'coping' || g.e.kind === 'stone') ? .5 + .5 * v : 0, v); S.rate('rush', on ? cl((d.speed - 5) / 7) * (d.mode === 'air' ? .9 : .6) : 0);
  if (g && (W.sparkT = (W.sparkT || 0) - dt) < 0) { W.sparkT = .07; if (g.e.kind !== 'wood') W.sparks.burst(d.x, d.y + .02, d.z, 2, .7, [1, .62, .22]); W.input.rumble(.12, .22, 50); } if (on && d.slid && (W.sparkT = (W.sparkT || 0) - dt) < 0) { W.sparkT = .06; puff(W, d.x, d.y, d.z, 1, .5); }
  if (on && !W.who.n) W.tape.rec(dt, m.sk);
  // the counter breathes while you roll: what was last, how many, and what it is worth
  const c = d.chain, H = W.hud; if (on && c && !c.soft) { const x = max(1, c.set.size); H.t = 1.6; W.ui.gauge({ text: `${H.last || ''} <b>${Math.round(c.pts / 5) * 5} × ${x}</b>`, bar: 'power', k: cl(c.rest / 1.6), hot: x > 3 }); } else if (H.t > 0) { H.t -= dt; if (H.say) { W.ui.gauge({ text: H.say, bar: '', k: 0 }); } if (H.t <= 0) { H.say = ''; H.last = ''; if (!W.scene?.bar) W.ui.gauge(null); } } else if (!on && H.on) W.ui.gauge(null); H.on = on;
}
export function puff(W, x, y, z, n, k = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = .3 + Math.random() * .7 * k; W.dust.puff(x + cos(a) * .08, y + .04, z + sin(a) * .08, cos(a) * v, .12 + Math.random() * .3, sin(a) * v, { size: .05 + .05 * k, grow: .45 * k, life: .6 + Math.random() * .5, fall: -.02, alpha: .24, c: [.86, .72, .56] }); } }
// ---- what happened, said to the ears, the hands and the eyes
const soft = k => k === 'wood' || k === 'ply' || k === 'board';
export const HEAR = {
  pop(W, a, S, I) { S.play('tailpop', { k: .7 + .4 * a.k }); I.rumble(.35 + .3 * a.k, .3, 70); }, push(W, a, S) { S.play('shoe', { k: .8 }); }, drop(W, a, S, I) { S.play('clack', { k: .9 }); I.rumble(.35, .3, 80); }, bump2(W, a, S, I) { S.play('clack', { k: .5 }); I.rumble(.2, .2, 40); },
  touch(W, a, S, I) { const k = cl(.35 + a.hit / 7, .2, 1.2); if (a.air < .07) return; S.play(soft(a.kind) ? 'landwood' : 'landhard', { k: a.vert ? .55 : k }); I.rumble(min(.8, .2 + a.hit * .07), .3, 60 + 60 * k); if (a.hit > 2.4 && !a.vert) puff(W, W.deck.x, W.deck.y, W.deck.z, min(7, 2 + a.hit), min(1.3, .5 + a.hit * .08)); if (a.hit > 7) W.cam.shake = min(.6, a.hit * .05); },
  caught2(W, a, S, I) { S.play('feetcatch', { k: .8 }); I.rumble(.15, .3, 40); }, flip(W, a, S) { S.play('whoosh', { k: .35 }); }, grab(W, a, S) { S.play('rustle', { k: .6 }); },
  edge(W, a, S, I) { if (a.on) { S.play(a.kind === 'steel' ? 'catchbar' : 'catchrim', { k: .9 }); I.rumble(.5, .4, 90); W.sparks.burst(W.deck.x, W.deck.y, W.deck.z, 8, 1.1, [1, .66, .25]); } else S.play('clack', { k: .5 }); },
  stall(W, a, S, I) { S.play('catchrim', { k: .7 }); I.rumble(.4, .3, 90); }, revert(W, a, S) { S.play('screech', { k: .6 }); puff(W, W.deck.x, W.deck.y, W.deck.z, 4, .8); },
  knock(W, a, S, I) { S.play('bump', { k: min(1, a / 7) }); I.rumble(min(.7, a * .1), .3, 100); }, tumble(W, a, S, I) { S.play('clatter', { k: 1 }); I.rumble(.8, .6, 220); puff(W, a.x, a.y, a.z, 9, 1.3); W.cam.shake = .5; }, up(W, a, S) { S.play('feetcatch', { k: .6 }); },
  pump(W, a, S, I) { I.rumble(.12, .18, 60); },
  trick(W, a, S, I) { W.hud.last = a.name; W.hud.t = 1.6; if (a.times > 1) S.play('chainup', { n: a.times, k: .7 }); W.swing = 1; },
  line(W, a, S, I) { W.hud.t = 1.9; W.hud.say = `<b>${a.pts.toLocaleString('en')}</b>${a.clean ? ' clean' : ''}`; W.tell('line', a.pts); if (a.n > 3) S.play('take', { k: .6 }); },
  lost(W) { W.hud.say = ''; W.hud.t = 0; W.ui.gauge(null); }
};
