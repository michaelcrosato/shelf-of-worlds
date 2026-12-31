// The cat of this place can ride. Once it knows you, and you roll past, it steps onto a small board of its own and comes along for as long as it feels like it.
import { amble } from '../../engine/play/paws.js';
import * as P from './plan.js';
const { sin, cos, atan2, hypot, min, max, abs, exp } = Math, wrap = a => atan2(sin(a), cos(a)), flat = (x, z) => abs(P.high(x, z)) < .06;
export function catBoard(W, home, meet) { W.pivot = { x: home[0], y: 0, z: home[1], ry: home[2], size: .80, home, meet, s: 'wait', v: 0, t: 0, turn: 0 }; W.loose.push(W.pivot); }
export function stepCat(W, dt) {
  const B = W.pivot, cat = W.catlist?.find(c => c.id === 'skate'), b = cat?.b; if (!b || dt <= 0) return; if (B.s === 'wait' && cat.known && !B.told) { B.told = 1; if (hypot(b.x - B.x, b.z - B.z) > 8) [B.x, B.z, B.ry] = B.meet; }
  if (!cat.known) return; let me = null, d = 1e9; for (const m of W.everyone) { if (m.act !== 'board') continue; const e = hypot(m.x - b.x, m.z - b.z); if (e < d) { d = e; me = m; } } const quick = me?.sk?.speed || 0;
  if (B.s === 'wait') { B.t -= dt; if (B.t < 0 && me && d < 9 && quick > 1 && !(cat.pet > 0) && !W.show && hypot(B.x - b.x, B.z - b.z) < 9 && /rest|greet|stay|meet/.test(cat.s)) { B.s = 'go'; B.t = 7; cat.s = 'board'; b.perch = undefined; cat.strike('stand'); } return; }
  if (cat.pet > 0) { B.v = 0; return; }
  if (B.s === 'go') { B.t -= dt; const e = amble(b, B.x, B.z, 2.6, dt, W, { stop: .12, r: .11 }); if (e < .30) { B.s = 'ride'; B.t = 45; B.v = .4; cat.strike('sit'); W.sound.play('clack', { x: B.x, y: .1, z: B.z, k: .6 }); if (!B.said) { B.said = 1; W.ui.say('<b>Pivot is coming with you.</b> It did not ask.', 4); } } else if (B.t < 0) off(W, B, cat); return; }
  // riding: it leans after you, keeps a few steps back, and stops at every edge, being nobody's fool
  B.t -= dt; const gx = me ? me.x - sin(me.ry) * 1.8 : B.x, gz = me ? me.z - cos(me.ry) * 1.8 : B.z, far = hypot(gx - B.x, gz - B.z), to = wrap(atan2(gx - B.x, gz - B.z) - B.ry), want = me && d < 26 ? min(4.6, max(0, far - 1.3) * 1.3) : 0, r = max(-2.4, min(2.4, to * 2.2)) * min(1, B.v / 1.2 + .15);
  B.turn += (r - B.turn) * (1 - exp(-dt * 6)); B.ry += B.turn * dt; const ahead = .5 + B.v * .32, fx = sin(B.ry), fz = cos(B.ry); let go = want; if (!flat(B.x + fx * ahead, B.z + fz * ahead)) { go = 0; if (B.v < .3 && want > .3) B.ry += (to > 0 ? 1.6 : -1.6) * dt; } B.v += (go - B.v) * (1 - exp(-dt * (go < B.v ? 5 : 1.6)));
  const q = { x: B.x + fx * B.v * dt, z: B.z + fz * B.v * dt }; if (W.space.push(q, .2, .05, .4, .3) > .004) B.v *= .9; if (flat(q.x, q.z)) { B.x = q.x; B.z = q.z; } else B.v = 0; B.y = max(0, P.high(B.x, B.z)); B.rz = -B.turn * .10; b.x = B.x; b.z = B.z; b.y = B.y + .100; b.perch = b.y; b.ry = B.ry; b.tilt = -B.turn * .12; b.speed = 0; b.want.creep = B.v > 3 ? .35 : 0;
  if (B.v < .2) B.idle = (B.idle || 0) + dt; else B.idle = 0; if (B.t < 0 && B.v < 2.5 || B.idle > 9 || W.show || W.afar(B.x, B.z) > 34) off(W, B, cat);
}
function off(W, B, cat) { const b = cat.b; B.s = 'wait'; B.t = 14; B.v = B.turn = B.rz = 0; B.idle = 0; b.perch = undefined; b.tilt = 0; b.y = P.high(b.x, b.z); cat.strike('sit'); if (W.afar(b.x, b.z) > 30) { cat.back(); [B.x, B.z, B.ry] = B.home; B.y = 0; } else { cat.s = 'stay'; cat.t = 12; } }
