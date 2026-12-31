// What the player does here: walk from model to model, lean in, go in. Sit down, climb the ladder, wind the music box, dim the lamps, put a log on, open the passport.
import { THREE, wrap } from '../../engine/world.js';
import { SHELF, ROOM, ROUND, SEAT, LADDER, STOVE, CHAIR, TABLE, STAND, CABINET, DESK, STOOL, HATCH, DORMER } from './plan.js';
import { ROOMTUNE, BOX } from './song.js';
import { mood } from '../../engine/audio/score.js';
const { sin, cos, max, min, abs, hypot, PI, exp, atan2 } = Math, sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), VIA = 'pw:shelf:via';
export const via = v => { try { if (v === undefined) return window.sessionStorage.getItem(VIA) || ''; if (v) window.sessionStorage.setItem(VIA, v); else window.sessionStorage.removeItem(VIA); } catch { /* then we begin in the middle of the room */ } return ''; };
const out = at => [sin(at.ry), cos(at.ry)];

// ---- where the camera would rather be: a place to look from, and a place to look at. k eases it in over the camera that follows
const Q0 = new THREE.Quaternion(), M0 = new THREE.Matrix4(), UP = V(0, 1, 0), A = V(), B = V();
// leaning in to a model. The look stick peers round it
function lean(W, q, o) {
 const c = W.R.camera, a = q.at, [x, z] = out(a), tall = c.aspect < 1, fov = tall ? 56 : 40, t = Math.tan(fov * PI / 360), s = a.s || 1, d = max(max(.34 * s / (t * min(c.aspect, 1.9)), .330 * s / t) + .20, ((q.hi - .012) * s + (q.ch ? .108 : .052)) / (t * .93) + SHELF.d - .265) /* the brass plate stays in the picture */, yaw = (o.yaw || 0) + .035 * sin(W.t * .33), lift = (q.m.lift || .20) + (o.up || 0), cy = cos(yaw), sy = sin(yaw),
    ox = x * cy + z * sy, oz = z * cy - x * sy, h = a.y + (q.hi - .012) * s;
  return { eye: [a.x + ox * d * cos(lift), h + d * sin(lift), a.z + oz * d * cos(lift)], at: [a.x, h - (tall ? .02 : .012), a.z], fov };
}
// through somebody's own eyes, from a seat
const eyes = (W, s, o) => { const y = s.look[0] + (o.yaw || 0), p = s.look[1] + (o.up || 0); return { eye: s.eye, at: [s.eye[0] + sin(y) * cos(p), s.eye[1] + sin(p), s.eye[2] + cos(y) * cos(p)], fov: W.R.camera.aspect < 1 ? s.fov + 12 : s.fov }; };
export function frame(W, shot, k) {
  const c = W.R.camera; if (!shot || k <= .001) return; A.set(...shot.eye); B.set(...shot.at); M0.lookAt(A, B, UP); Q0.setFromRotationMatrix(M0); c.position.lerp(A, k); c.quaternion.slerp(Q0, k); c.fov += (shot.fov - c.fov) * k; c.updateProjectionMatrix(); c.updateMatrixWorld();
}

// ---- walking to a model by itself: the shoulder buttons, a tap on it, a line in the menu
export function walkTo(W, i, then) { const n = W.models.L.length; if (!n) return; i = (i + n) % n; rise(W); W.auto = { i, then, t: 0, stuck: 0, x: W.me.x, z: W.me.z }; W.goingTo = i; W.sound.play('ui', { k: .6 }); }
export function steer(W, dt) {
  const a = W.auto; if (!a || !(dt > 0)) return; const m = W.me, I = W.input, p = W.models.L[a.i].at; if (hypot(I.move.x, I.move.y) > .3) { W.auto = null; return; } a.t += dt; let tx = p.sx, tz = p.sz; if (p.ry && m.z < -1.2 && m.x < 2.9) tz = max(tz, -1.5); const dx = tx - m.x, dz = tz - m.z, d = hypot(dx, dz);
  if (d < .07) { W.feet.vx = W.feet.vz = 0; const w = wrap(p.sry - m.ry); m.ry = wrap(m.ry + w * (1 - exp(-dt * 9))); if (abs(w) < .12) { W.auto = null; W.still = 9; W.idleLook = 9; a.then?.(); } return; }
  const v = min(2.5, d * 3.2 + .35) * 1.16; W.feet.vx = dx / d * v; W.feet.vz = dz / d * v; a.stuck = hypot(m.x - a.x, m.z - a.z) < .004 ? a.stuck + dt : 0; a.x = m.x; a.z = m.z; if (a.stuck > .7 || a.t > 9) { put(W, p.sx, p.sz, p.sry); W.auto = null; W.still = 9; W.idleLook = 9; a.then?.(); }
}
export const put = (W, x, z, ry) => { rise(W); W.off(x, z, ry); W.me.y = 0; W.cam.snap(W.me); };

// ---- one player's part of a frame
export function own(W, dt) {
  if (dt < .002) return; const I = W.input, m = W.me, L = W.models.L, moved = hypot(I.look.x, I.look.y) > .0012, pushing = hypot(I.move.x, I.move.y) > .12; W.idleLook = moved ? 0 : (W.idleLook ?? 9) + dt; W.still = pushing || m.speed > .2 || m.air > .1 ? 0 : (W.still ?? 0) + dt; const o = W.peer ||= { yaw: 0, up: 0 };
  let near = null, bd = .80; if (!W.sat && !W.ride) for (const q of L) { const d = hypot(m.x - q.at.sx, m.z - q.at.sz) + .16 * (1 - cos(m.ry - q.at.sry)); if (d < bd) { bd = d; near = q; } } W.nearest_ = near; W.spots2 = near;
  // the second chapter of the world you stand before has a button of its own
  { const c = near?.ch && !W.auto && !W.sink && !W.app.sinking ? near.ch : null; W.ui.also?.('more', c ? c.title : ''); if (c && I.pressed('more')) { I.eat('more'); goIn(W, near, c.id); } }
  if (!W.sink && !W.sat && !W.ride) { if (I.pressed('next')) walkTo(W, (W.auto ? W.auto.i : near ? near.i : closest(W)) + (near || W.auto ? 1 : 0)); else if (I.pressed('prev')) walkTo(W, (W.auto ? W.auto.i : near ? near.i : closest(W)) - (near || W.auto ? 1 : 0)); }
  // leaning in: when you stand still before one, facing it
  const facing = near && cos(m.ry - near.at.sry) > .35, want = near && facing && !W.auto && W.still > .42 && (W.leaned || W.idleLook > .8); if (want && !W.leaned) { W.leaned = near; o.yaw = o.up = 0; greet(W, near); } else if (!want && W.leaned) { W.leaned = null; if (W.toldNow) { W.ui.hush(); W.toldNow = false; } W.cam.yaw = wrap(near ? near.at.ry : W.cam.yaw); }
 if (W.sat) sitting(W, dt); if (W.ride) riding(W, dt); if (W.sink) return sinking(W, dt); const shot = W.leaned || W.sat || (W.ride && W.ride.shot);
    if (shot && moved) { const r = W.leaned ? [.75, .42] : W.sat?.r || [1.3, .7]; o.yaw = max(-r[0], min(r[0], o.yaw - I.look.x)); o.up = max(-r[1] * .55, min(r[1], o.up + (W.leaned ? I.look.y : -I.look.y))); } else if (W.leaned && W.idleLook > 2.5) { o.yaw *= exp(-dt * .9); o.up *= exp(-dt * .9); }
  const to = shot ? 1 : 0; W.shotK = (W.shotK || 0) + (to - (W.shotK || 0)) * (1 - exp(-dt * (to ? 3.6 : 5.5))); if (W.shotK < .002) W.shotK = 0; if (shot) W.shot = W.leaned ? () => lean(W, W.lastLean, o) : () => eyes(W, W.lastSeat, o); if (W.leaned) W.lastLean = W.leaned; if (W.sat || W.ride) W.lastSeat = W.sat || W.ride;
  if (W.shotK && W.shot) { frame(W, W.shot(), sm(W.shotK)); if (W.shotK > .28) W.cam.close = .3; }
}
const closest = W => { let b = 0, d = 1e9; for (const q of W.models.L) { const e = hypot(W.me.x - q.at.sx, W.me.z - q.at.sz); if (e < d) { d = e; b = q.i; } } return b; };
// a few notes of its own as you come to one, and, before you have been there, a line about it
function greet(W, q) { const w = q.world; W.input.rumble(.08, .16, 40); if (!(W.told ||= new Set()).has(w.id)) { W.told.add(w.id); if (!W.app.cards?.[w.id]) { W.ui.say(`<b>${w.title}.</b> ${w.line}`, 30); W.toldNow = true; } } /* it stays while you lean there, and goes as you turn away */ }
export function chime(W, q) { const N = q.notes || [67, 71, 74]; N.forEach((n, i) => W.after(.05 + i * .27, () => W.sound.play('mote', { f: 440 * 2 ** ((n - 69) / 12), x: q.at.x, y: q.at.y + .2, z: q.at.z, k: .8 - i * .06 }))); }

// ---- going in: the camera sinks into the model until there is nothing else, and that world opens
export function goIn(W, q, part) { if (W.sink || W.app.sinking) return; rise(W); W.app.sinking = true; const c = W.R.camera; W.sink = { q, part, t: 0, p: c.position.clone(), r: c.quaternion.clone(), f: c.fov }; W.me.busy = true; W.auto = null; W.last = q.world.id;
  try { localStorage.setItem('pw:shelf:last', q.world.id); } catch { /* the box plays its own tune then */ } W.sound.play('sink'); W.input.rumble(.2, .5, 260); W.ui.hush(); W.ui.also?.('more', ''); W.ui.prompt('use', ''); chime(W, q); W.sound.song(null); }
const DEEP = 1.25;
function sinking(W, dt) {
 const s = W.sink, c = W.R.camera; s.t += dt * (s.back ? -.9 : 1); const u = max(0, min(1, s.t / DEEP)), e = u * u * (3 - 2 * u) * .55 + u ** 3 * .45, a = s.q.at, [x, z] = out(a), h = a.y + s.q.hi * (a.s || 1) * .92;
    if (s.back && s.t <= 0) { W.sink = null; W.me.busy = false; W.shotK = 1; W.leaned = W.lastLean = s.q; W.still = 9; W.shot = () => lean(W, s.q, W.peer ||= { yaw: 0, up: 0 }); return; }
 if (s.back) { const L = lean(W, s.q, { yaw: 0, up: 0 }); s.p.set(...L.eye); M0.lookAt(s.p, B.set(...L.at), UP); s.r.setFromRotationMatrix(M0); s.f = L.fov; } A.set(a.x + x * .10, h, a.z + z * .10); c.position.lerpVectors(s.p, A, e); B.set(a.x - x * .4, h - .03, a.z - z * .4); M0.lookAt(A, B, UP);
    Q0.setFromRotationMatrix(M0); c.quaternion.copy(s.r).slerp(Q0, sm(u * 1.3)); c.fov = s.f + (34 - s.f) * e; c.updateProjectionMatrix(); c.updateMatrixWorld(); W.cam.close = .3;
  if (!s.back && u >= 1 && !s.gone) { s.gone = true; via(s.q.world.id); const app = W.app; app.keep?.(); app.sinking = false; app.open(s.q.world.id, !s.part && latest(app) === s.q.world.id, s.part); }
}
// the world played last is gone on with where you were, as on the first screen
const latest = app => { let b = '', t = 0; for (const w of app.worlds || []) { const c = app.cards?.[w.id]; if (!w.home && c?.at && c.t > t) { t = c.t; b = w.id; } } return b; };
// coming back out of one
export function comeOut(W, id) { const q = W.models.L.find(m => m.world.id === id); if (!q) return false; const p = q.at; W.off(p.sx, p.sz, p.sry); W.me.y = 0; W.cam.snap(W.me, p.ry); W.sink = { q, t: DEEP, back: true, p: V(), r: new THREE.Quaternion(), f: 40 }; W.me.busy = true; q.k = 1; W.last = id; return true; }

// ---- sitting down, and getting up again
const SEATS = {
  chair: { x: CHAIR.x, z: CHAIR.z, y: 0, ry: CHAIR.ry, seat: .50, out: [-1.62, .98], eye: [CHAIR.x - .10, 1.24, CHAIR.z - .08], look: [CHAIR.ry - .10, -.03], fov: 60, r: [1.5, .7] },
  window: { x: SEAT.x + .06, z: SEAT.z - .40, y: 0, ry: PI / 2, seat: .60, out: [-3.42, .06], eye: [-4.12, 1.46, .02], look: [-PI / 2 - .02, -.05], fov: 62, r: [2.4, .8] },
  stool: { x: STOOL.x, z: STOOL.z, y: 0, ry: 0, seat: .47, out: [2.2, 1.40], eye: [STOOL.x, 1.34, STOOL.z + .02], look: [0, -.34], fov: 60, r: [1.2, .8] }
};
export function sit(W, id) { const s = SEATS[id], m = W.me; if (W.sat) return; W.auto = null; W.sat = { ...s, id, t: 0 }; W.peer = { yaw: 0, up: 0 }; Object.assign(m, { x: s.x, z: s.z, y: s.y, ry: s.ry, act: 'sit', seat: s.seat, busy: true, speed: 0 }); W.feet.vx = W.feet.vz = 0;
  W.sound.play('settle', { x: s.x, z: s.z }); W.input.rumble(.12, .2, 60); }
function sitting(W, dt) { const s = W.sat, m = W.me; s.t += dt; Object.assign(m, { x: s.x, z: s.z, y: s.y, ry: s.ry, act: 'sit', seat: s.seat, busy: true, speed: 0 }); if (s.t > .45 && (hypot(W.input.move.x, W.input.move.y) > .4 || W.input.pressed('jump'))) rise(W); }
export function rise(W) { const s = W.sat || W.ride; if (!s) return; const m = W.me; W.sat = W.ride = null; m.act = ''; m.busy = false; m.x = s.out[0]; m.z = s.out[1]; m.y = 0; W.feet.vx = W.feet.vz = 0; W.feet.ground = true; W.input.eat?.('jump'); W.cam.snap(m, s.back); W.still = 0; }
// up the ladder, rung by rung, to look at all of it from above
export function climb(W) { if (W.ride) return; W.auto = null; W.peer = { yaw: 0, up: 0 }; W.ride = { t: 0, rung: 0, out: [-3.20, -1.55], back: -PI / 2, eye: [-3.72, 2.58, -1.40], look: [PI / 2 + .22, -.42], fov: 66, r: [1.2, .7] }; W.me.busy = true; W.feet.vx = W.feet.vz = 0; }
function riding(W, dt) {
  const r = W.ride, m = W.me, H = 1.18, n = 6; r.t += dt; const u = min(1, r.t / 2.1), y = u * H, f = y / (LADDER.y + .16), g = Math.floor(u * n); if (g > r.rung) { r.rung = g; W.sound.play('rung', { x: m.x, y: m.y, z: m.z, k: .6 + g * .05 }); W.input.rumble(.1, .05, 30); }
 if (u < 1) Object.assign(m, { act: 'climb', x: LADDER.x0 + .27 + (LADDER.x1 - LADDER.x0) * f, z: LADDER.z, y, ry: -PI / 2, busy: true, speed: 0, phase: r.t * 5.6 }); else Object.assign(m, { act: 'sit', seat: .5, x: LADDER.x0 + .10 + (LADDER.x1 - LADDER.x0) * f, y: H + .05, ry: PI / 2 }); if (u > .55) r.shot = r;
    if (r.t > 1.2 && (hypot(W.input.move.x, W.input.move.y) > .4 || W.input.pressed('jump'))) rise(W);
}

// ---- things to use
export function spots(W) {
  const S = W.spots, free = () => !W.sat && !W.ride && !W.sink; for (const q of W.models.L) S.add({ x: q.at.sx, z: q.at.sz, r: .82, label: () => `Go in: ${q.world.title}`, use: () => goIn(W, q), when: () => free() && W.nearest_ === q });
 const seat = (id, x, z, r, label) => S.add({ x, z, r, label, use: () => sit(W, id), when: free }); seat('chair', CHAIR.x - .42, CHAIR.z - .52, .72, 'Sit by the fire'); seat('window', -3.55, SEAT.z, .72, 'Sit in the window');
    S.add({ x: LADDER.x0 + .30, z: LADDER.z + .1, r: .46, label: 'Climb the ladder', use: () => climb(W), when: () => free() && (!W.nearest_ || cos(W.me.ry + PI / 2) > .5) });
 S.add({ x: -2.80, z: 1.56, r: .66, label: 'Put a log on', use: () => log(W), when: () => free() && W.fireHi.value < 1.3 }); S.add({ x: TABLE.x + .10, z: TABLE.z - .52, r: .58, label: () => W.boxOn ? 'Let the music box rest' : 'Wind the music box', use: () => wind(W), when: free });
    S.add({ x: -.28, z: 2.72, r: .50, label: () => W.dim ? 'Lamps up' : 'Lamps down', use: () => lamps(W), when: free });
 S.add({ x: CABINET.x + .06, z: CABINET.z - .62, r: .60, label: 'Look in the cabinet', use: () => cabinet(W), when: free }); S.add({ x: DESK.x - .36, z: DESK.z - .72, r: .62, label: 'Open the passport', use: () => passport(W), when: free });
    S.add({ x: DESK.x + .28, z: DESK.z - .84, r: .52, label: 'Sit at the desk', use: () => sit(W, 'stool'), when: free });
 if (W.day) { const w = W.worlds.find(q => q.id === W.day.world); if (w) S.add({ x: 3.78, z: 1.98, r: .52, label: 'Today\'s card', use: () => { W.sound.play('leaf2'); W.ui.say(`<b>${w.title}: ${W.day.title}.</b> ${W.day.done ? 'Done for today.' : W.day.words || ''}`, 6);
    walkTo(W, W.models.L.findIndex(q => q.world.id === w.id)); }, when: free }); }
  S.add({ get x() { return W.me.x; }, get z() { return W.me.z; }, r: 1, label: () => W.ride ? 'Climb down' : 'Get up', use: () => use(W), when: () => !!(W.sat || W.ride && W.ride.t > 2) && !W.sink });
  S.add({ x: HATCH.x - .30, z: HATCH.z - .06, r: .44, label: 'Climb down: all worlds', use: () => W.app.leave(), when: free });
}
// sitting or up a ladder, the use button gets you down again
export function use(W) { if (W.sat || W.ride) { rise(W); W.sound.play('settle', { k: .5 }); } }
function log(W) { W.logs = 1; W.sound.play('log', { x: STOVE.x, y: .4, z: STOVE.z - .3 }); W.input.rumble(.3, .2, 120); const [x, y, z] = W.fireAt; W.after(.25, () => { for (let i = 0; i < 3; i++) W.sparks.burst(x + (i - 1) * .08, y + .05, z - .06, 9, .8, [1, .5, .16]); }); }
export function lamps(W) { W.dim = !W.dim; W.sound.play('latch'); W.input.rumble(.1, .1, 30); }
function wind(W) { W.boxOn = !W.boxOn; if (!W.boxOn) { W.sound.play('lid', { x: TABLE.x, z: TABLE.z }); W.sound.song(ROOMTUNE(mood(W, 3))); return; } W.sound.song(null); W.sound.play('windup', { x: TABLE.x, z: TABLE.z }); W.input.rumble(.1, .3, 700); const q = W.models.L.find(m => m.world.id === W.last && m.air);
  W.boxT = 0; W.after(1.15, () => { if (W.boxOn) { W.sound.song(BOX(q?.air)); W.ui.say(q ? `The box plays a tune from <b>${q.world.title}</b>.` : 'The box plays a tune of its own. Come back from a world, and it knows that one.', 4.5); } }); }
export function passport(W) { const A = W.app; if (!A.pause || !A.book) return; W.sound.play('leaf2'); A.pause(true); A.ui.passport('world'); A.book.after = () => A.pause(false); }
function cabinet(W) { const [m, s] = [W.cups || 0, W.cards || 0]; W.sound.play('latch', { k: .6 });
  W.ui.say(m || s ? `<b>The cabinet.</b> ${m ? m === 1 ? 'One cup' : m + ' cups' : ''}${m && s ? ' and ' : ''}${s ? s === 1 ? 'one stamped card' : s + ' stamped cards' : ''}. ${m + s > 20 ? 'It is getting full.' : 'There is room for more.'}` : '<b>The cabinet.</b> Win a medal in a timed run and its cup stands here. See a story through, and its card is pinned up.', 6); }

// ---- by touch: a tap on a model walks you to it; a tap on the one you lean over takes you in
export function poke(W, p) { if (W.app.state !== 'play' || W.sink) return; let best = null, bd = 1e9; const c = W.R.camera;
  for (const q of W.models.L) { const a = q.at, y = a.y + .2, s = W.onto(a.x, y, a.z), d3 = hypot(a.x - c.position.x, a.z - c.position.z); if (s.out) continue; const e = W.onto(a.x, y + .3, a.z), r = max(26, abs(e.y - s.y)), d = hypot(s.x - p[0], s.y - p[1]) / r + d3 * .02;
  if (d < 1.05 && d < bd) { bd = d; best = q; } } if (!best) return; if (W.leaned === best && W.shotK > .7) goIn(W, best); else walkTo(W, best.i); }
void ROOM; void ROUND; void DORMER; void STAND; void atan2;
