// Viewpoints for tools/look.mjs and for the pictures the first screen shows
import * as P from './plan.js'; import { confetti } from './game.js'; import { pilot, lineAt } from './line.js';
const { at, AT, side } = P, { sin, cos, PI } = Math;
const from = (s, d, up, s2, up2, fov = 58) => { const [x, z, q] = side(s, d), a = at(s2); return { eye: [x, q.y + up, z], at: [a.x, a.y + up2, a.z], fov }; };
// at the wheel: s metres round the loop, driven by itself for k seconds. o: extra controls once there
const drive = (s, k = 2.2, o = {}) => W => { const c = W.car, L = lineAt(s), [x, z, q] = side(s, L.off); W.mover !== c && W.board(c, true); c.put(x, z, q.ry, q.y + 1); c.vx = q.tx * L.v; c.vz = q.tz * L.v; c.gear = 3; W.cam.snap({ ...W.me, x, y: q.y, z }, q.ry + PI); W.cam.zoom = o.zoom || 1; const old = c.read;
  const p = { skill: 1 }; let t = 0; c.read = dt => { t += dt; Object.assign(c.c, pilot(c, p, dt), t > (o.from ?? 99) ? o.c : {}); }; const n = Math.round(k * 30); for (let i = 0; i < n; i++) W.step(1 / 30, true); c.read = old; return { t: .01 }; };
const spot = (s, d, up, up2, fov, k, o) => W => { drive(s, k, o)(W); const c = W.car, a = c.ry + d[0], e = d[1]; return { eye: [c.x + sin(a) * e, c.y + up, c.z + cos(a) * e], at: [c.x, c.y + up2, c.z], fov, t: .01 }; };
// a slide out on the dry lake: run up, throw the back out, hold it on the power. The camera stands so that (bx, bz) is behind the car, turn to one side
const lakeSlide = (x, z, ry, bx, bz, o = {}) => W => { const c = W.car; W.mover !== c && W.board(c, true); const sd = o.sd || 1; c.put(x, z, ry); c.vx = sin(ry) * 21; c.vz = cos(ry) * 21; c.gear = 3; W.cam.snap({ ...W.me, x, y: c.y, z }, ry + PI); const old = c.read; let t = 0; const T = o.k || 2.2;
  c.read = dt => { t += dt; Object.assign(c.c, t < .5 ? { steer: 0, go: 1, brake: 0, hand: 0 } : t < .85 ? { steer: sd, go: 0, brake: 0, hand: 1 } : { steer: sd * (o.hold ?? .55), go: 1, brake: 0, hand: 0, aid: .5, save: .8 }); }; for (let i = 0; i < T * 60; i++) W.step(1 / 60, true); c.read = old;
  const a = Math.atan2(c.x - bx, c.z - bz) + (o.turn || 0), e = o.e || 6.2; return { eye: [c.x + sin(a) * e, c.y + (o.up ?? .25), c.z + cos(a) * e], at: [c.x + cos(a) * (o.side || 0), c.y + (o.look ?? .7), c.z - sin(a) * (o.side || 0)], fov: o.fov || 50, t: .01 }; };
// on foot, looking the way ry points
const walk = (x, z, ry) => W => { if (W.mover !== W.feet) W.board(W.feet, true); W.dials?.show(false); return { play: [x, z, ry] }; };
export default {
  cover: lakeSlide(126, 122, 2.5, 6, 4, { sd: 1, k: 2.8, e: 6, up: .3, look: 1.8, side: 1.25, fov: 56, turn: -.13 }),
  driver: W => { drive(200, 1.2)(W); const c = W.car; return { eye: [c.x + sin(c.ry + .55) * 3.4, c.y + 1.0, c.z + cos(c.ry + .55) * 3.4], at: [c.x, c.y + .45, c.z], fov: 40, t: .01 }; },
  ghost: W => { drive(236, 1.6)(W); const c = W.car, g = W.ghostCar; g.visible = true; g.position.set(c.x + sin(c.ry) * 9 + cos(c.ry) * 1.6, c.y, c.z + cos(c.ry) * 9 - sin(c.ry) * 1.6); g.rotation.set(0, c.ry + .25, 0); W.after(.3, () => { g.visible = false; }); return { t: .01 }; },
  finish: W => { drive(2110, 1.6)(W); confetti(W); W.flagT = 5; return { t: .5 }; },
  heat: walk(98, 128, 2.0), heat2: { eye: [84, 1.6, 118], at: [150, 1.9, 84], fov: 40 }, guard: drive(1722, 2.0), guard2: from(1712, 0, 1.6, 1752, 1.2), topview: walk(-338, -20, 1.2), bank: walk(-66, -108, 2.4), workshop: walk(-44, 169, -2.5), underneath: walk(58, -160, .9), slotwalk: from(480, .5, 1.6, 500, 3.6, 64), slotlight: from(494, 1.4, 1.2, 512, 4.6, 62), lakewalk: walk(84, 86, -2.4),
  rival: W => { W.race.start(); W.race.count = .02; const c = W.car, old = c.read, p = { skill: .97, wob: .3 }; c.read = dt => { Object.assign(c.c, pilot(c, p, dt)); }; for (let i = 0; i < 30 * 8; i++) W.step(1 / 30, true); c.read = old; const r = W.race.rivals[2];
    return { eye: [r.x + sin(r.ry - .5) * 6, r.y + .5, r.z + Math.cos(r.ry - .5) * 6], at: [r.x - sin(r.ry) * 1, r.y + .2, r.z - Math.cos(r.ry) * 1], fov: 50, t: .01 }; }, inside: W => { drive(230, 1.4)(W); const c = W.car, a = c.ry - 1.0;
    return { eye: [c.x + sin(a) * 2.6, c.y + .75, c.z + Math.cos(a) * 2.6], at: [c.x, c.y + .35, c.z], fov: 46, t: .01 }; },
  start: W => { if (W.mover !== W.feet) W.board(W.feet, true); W.car.put(-23.8, 167, .72); return walk(-22, 177.4, 2.83)(W); }, stop: { eye: [-34, 3.8 + 2, 193], at: [-6, 5.4, 160], fov: 60 }, stop2: { eye: [22, 4.2, 180], at: [-20, 4.4, 160], fov: 58 }, tent: { eye: [-38, 4, 172], at: [-49, 3.6, 159], fov: 56 }, train: { eye: [40, 4.6, 205], at: [70, 5, 246], fov: 56 }, gorge: { eye: [70, 4.6, -188], at: [100, 10, -226], fov: 64 }, pump: { eye: [92, 3.4, 176], at: [70, 7, 150], fov: 56 }, lorry: { eye: [-120, 6, 178], at: [-104, 4.4, 186], fov: 50 }, board: (() => { const a = side(100, 0), b = side(128, 12.5); return { eye: [a[0], a[2].y + 1.5, a[1]], at: [b[0], b[2].y + 3.6, b[1]], fov: 54 }; })(),
  carfront: W => { const c = W.car; return { eye: [c.x + sin(c.ry + .6) * 4.6, c.y + .6, c.z + cos(c.ry + .6) * 4.6], at: [c.x, c.y + .1, c.z], fov: 44 }; },
  carback: W => { const c = W.car; return { eye: [c.x + sin(c.ry + 2.5) * 4.4, c.y + 1.0, c.z + cos(c.ry + 2.5) * 4.4], at: [c.x, c.y + .1, c.z], fov: 44 }; },
  drivelake: drive(200, 2.6), driveslot: drive(440, 2), drivetrestle: drive(690, 1.6), driveford: drive(905, 2.1), hairpin: drive(1100, 2.6, { from: 1.4, c: { hand: 1, steer: 1 } }), bonnet: drive(60, 1.5, { zoom: .62 }),
  slide: spot(230, [.9, 7.5], .5, .2, 46, 1.8, { from: .9, c: { hand: 1, steer: 1 } }),
  race: W => { W.race.start(); W.race.count = .02; const c = W.car, old = c.read, p = { skill: .97, wob: .3 }; c.read = dt => { Object.assign(c.c, pilot(c, p, dt)); }; for (let i = 0; i < 30 * 9.5; i++) W.step(1 / 30, true); c.read = old; return { t: .01 }; }, fans: W => { drive(AT.hair0 + 96, 1.6)(W); const c = W.car;
    return { eye: [c.x + 3, c.y + 1.2, c.z + 5], at: [c.x - 4, c.y + .4, c.z + 14], fov: 56, t: .01 };
    }, diner: walk(-3, 172, 3.0), lake: from(180, -8, 3, 300, 10), slot: from(395, 1, 1.5, 440, 6, 66), trestle: from(660, 5, 4, 800, 4), arch: from(790, 0, 1.6, 850, 9), ford: from(930, -5, 2, 985, 1), hair: from(1040, 0, 1.6, 1090, 5), top: from(1600, 3, 2, 1690, 4), down: from(1770, -4, 2.4, 1860, 0),
  high: { eye: [-180, 150, 330], at: [60, 10, -40], fov: 60 }, high2: { eye: [330, 120, 250], at: [120, 10, -40], fov: 60 }
};
void AT; void cos;
