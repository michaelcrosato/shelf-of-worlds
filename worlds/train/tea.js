// The tea round: four full cups on a tray, down a train that will not keep still. The tray leans with the bends and with every start, stop and turn of yours. What is still in the cups when you get there is your score.
import { THREE } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { Sparks } from '../../engine/gfx/weather.js';
import { F } from './cars.js';
import * as P from './plan.js';
import { free, read, write } from './story.js';
const { sin, cos, max, min, abs, hypot, round } = Math, { compZ, bayZ } = P, CUPS = [[-.13, -.07], [.13, -.07], [-.13, .085], [.13, .085]];
// three rounds, each further and faster than the one before
export const ROUNDS = [{ to: 'Ilse', x: -.36, z: bayZ(1) - .1, v: 19, bumps: .7 }, { to: 'Mira', x: 1.15, z: 32.7, v: 23, bumps: 1 }, { to: 'the card players', x: .15, z: 8.4, v: 27, bumps: 1.35 }];
const LINES = [['Full to the brim! Did you fly?', 'Hot, and nearly all of it. Lovely.', 'A good half. I only wanted half.', 'Well. It is a very nice cup.']];
export function tea(W) {
  const R = W.R, g = new Geo(3); g.set({ l: 'plastic', c: [.98, .70, .34], m: .7, r: -.16 }); g.lathe([[.001, 0], [.25, 0], [.275, .018], [.268, .022], [.245, .008], [.001, .008]], 26); g.scale(1.12, 1, .78); for (const e of [-1, 1]) g.tube([[e * .29, .015, -.06], [e * .335, .03, -.03], [e * .335, .03, .03], [e * .29, .015, .06]], .009, 6); const cup = []; for (const [x, z] of CUPS) { g.push(x, .008, z).set({ l: 'plastic', c: [.93, .93, .90], r: -.25 }); g.lathe([[.001, .003], [.050, .003], [.066, .013], [.060, .015], [.02, .008]], 12); g.lathe([[.020, .012], [.030, .018], [.044, .05], [.047, .082], [.043, .082], [.036, .045], [.001, .022]], 12); g.push(.055, .05, 0).tube([[0, .018, 0], [.022, .012, 0], [.022, -.010, 0], [-.004, -.016, 0]], .005, 5).pop(); g.pop(); cup.push([x, z]); }
  const tg = new THREE.CircleGeometry(1, 14); tg.rotateX(-Math.PI / 2); const teaG = new Geo(4); teaG.set({ l: 'plastic', c: [.42, .16, .035], r: -.34 }); teaG.lathe([[1, 0], [.0001, .002]], 14); const mat = W.mat({ pass: 'in', light: 'both' }), geo = g.geometry(), tgeo = teaG.geometry(); void tg;
  W.trays = [0, 1].map(() => { const G = W.group(), m = new THREE.Mesh(geo, mat), t = new THREE.InstancedMesh(tgeo, mat, 4); m.frustumCulled = t.frustumCulled = false; R.add(m, { actor: true, parent: G }); R.add(t, { actor: true, parent: G }); G.visible = false; return { G, t }; }); W.drops = new Sparks(R, { count: 60, size: .016, color: [.42, .20, .07] }); W.tea = read('tea') || { best: 0, done: 0 }; W.round = 0;
  W.spots.add({ x: P.URN[0] + .45, z: P.URN[1], r: 1.5, when: () => free(W) && !W.have, label: () => `Take a tray of tea, round ${W.round + 1} of 3`, use: () => take(W) });
  W.spots.add({ x: P.URN[0] + .45, z: P.URN[1], r: 1.4, when: () => !!W.tray && W.tray.t > 2, label: 'Put the tray back', use: () => stop(W) });
  for (let i = 0; i < 3; i++) W.spots.add({ x: ROUNDS[i].x, z: ROUNDS[i].z, r: 1.3, when: () => W.tray?.i === i, label: `Serve ${ROUNDS[i].to}`, use: () => serve(W) });
}
export function take(W) {
  const i = W.round, q = ROUNDS[i], T = W.tray = { i, f: [1, 1, 1, 1], x: 0, z: 0, vx: 0, vz: 0, t: 0, next: 3, px: 0, pz: 0, pace: W.want, m: W.trays[W.who.n] }; W.me.hold = 'tray'; T.o = { ...W.feet.o }; Object.assign(W.feet.o, { walk: 1.35, run: 2.75, sprint: 3.7, accel: 3.4, turn: 6, jump: 0 }); W.want = q.v; W.cam.set({ ...W.feet.camera, ...W.def.camera.walk, dist: 2.45, up: 1.62, side: .52, rest: .30 }); W.cam.pitch = .30; T.m.G.visible = true; W.sound.play('pour'); W.sound.play('chink');
  W.ui.say(i ? `<b>Round ${i + 1}: ${q.to}.</b> Further, and she is running faster.` : `<b>Tea for ${q.to}.</b> Start gently, stop gently, and lean your way into the bends. The long way is towards the back.`, 7);
}
function stop(W) { const T = W.tray; if (!T) return; W.tray = null; T.m.G.visible = false; W.me.hold = ''; Object.assign(W.feet.o, T.o); W.want = T.pace; W.ui.gauge(null); if (W.mover === W.feet) W.cam.set({ ...W.feet.camera, ...W.def.camera.walk }); }
export const dropTray = stop;
function serve(W) {
  const T = W.tray, k = T.f.reduce((a, b) => a + b) / 4, pc = round(k * 100), i = T.i; stop(W); const L = LINES[0][k > .92 ? 0 : k > .72 ? 1 : k > .4 ? 2 : 3]; W.score = i ? [...(W.score || []), pc] : [pc]; W.sound.play(k > .7 ? 'take' : 'chink'); W.input.rumble(.3, .5, 120); W.ui.say(`<b>${pc} in a hundred still in the cups.</b> "${L}"`, 6); W.sparks.burst(W.me.x, 1.2, W.me.z, 14, .5, [1, .8, .4]);
  if (i < 2) { W.round = i + 1; W.after(5.5, () => W.live && !W.tray && W.ui.say(`<b>Back to the urn for round ${i + 2}.</b>`, 4)); return; } W.round = 0; const all = round(W.score.reduce((a, b) => a + b, 0) / W.score.length), best = all > W.tea.best; W.tea = { best: max(all, W.tea.best), done: 1 }; write('tea', W.tea); W.tell?.('tea', all); W.after(5.5, () => { if (!W.live) return; W.sound.play('done'); W.ui.say(`<b>All three rounds: ${all} in a hundred.</b> ${best ? 'Your best yet.' : `Your best is ${W.tea.best}.`} ${all > 85 ? 'Petra is taking notes.' : 'The saucers have never been so well watered.'}`, 8); });
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
// for each player, once a frame
export function carry(W, dt) {
  const T = W.tray; if (!T || dt < 1e-5) return; if (W.mover !== W.feet) return stop(W); const m = W.me, w = W.feet, q = ROUNDS[T.i]; T.t += dt; const ax = (w.vx - T.px) / dt, az = (w.vz - T.pz) / dt; T.px = w.vx; T.pz = w.vz; T.ax = (T.ax || 0) + (max(-14, min(14, ax)) - (T.ax || 0)) * min(1, dt * 12); T.az = (T.az || 0) + (max(-14, min(14, az)) - (T.az || 0)) * min(1, dt * 12);
  // the train gives a lurch now and then, over a set of points: you hear it a moment before you feel it
  T.next -= dt; if (T.next < .45 && !T.warn) { T.warn = 1; T.side = Math.random() < .5 ? -1 : 1; W.sound.play('passby', { k: .5 }); W.input.rumble(.15, .1, 60); } if (T.next <= 0) { T.vx += T.side * .85 * q.bumps; W.pass.jolt = max(W.pass.jolt, .22 * q.bumps); T.next = 4.2 + Math.random() * 3; T.warn = 0; }
  // a tray on two hands is a pendulum held upright: it leans the way it is left behind, and swings back
  const pull = W.pass.pull * 1.15, help = W.input.assist ? .78 : 1, n = Math.ceil(dt / .02), h = dt / n; for (let i = 0; i < n; i++) { T.vx += ((-T.ax * .066 - pull * .075) * help * 52 - T.x * 52 - T.vx * 6.2) * h; T.vz += (-T.az * .060 * help * 52 - T.z * 52 - T.vz * 6.2) * h; T.x += T.vx * h; T.z += T.vz * h; } const l = hypot(T.x, T.z), lim = .135; if (l > .5) { T.x *= .5 / l; T.z *= .5 / l; }
  // over the brim. The cup on the low side goes first
  if (l > lim) { let any = 0; for (let i = 0; i < 4; i++) { const [cx, cz] = CUPS[i], c = cos(m.ry), s = sin(m.ry), wx = cx * c + cz * s, wz = -cx * s + cz * c, low = .7 + (wx * T.x + wz * T.z) / l * 2.6, full = T.f[i], over = max(0, l - lim - (1 - full) * .22); const d = over * low * 2.4 * dt; if (d > 0) { T.f[i] = max(0, full - d); any += d; } } T.wet = (T.wet || 0) + any; if (T.wet > .03) { T.wet = 0; W.sound.play('slop', { k: .5 }); W.input.rumble(.2, .35, 60); const c = cos(m.ry), s = sin(m.ry); W.drops.burst(m.x + s * .42, 1.12, m.z + c * .42, 5, .35, [.40, .18, .06]); } } else if (l > .10 && (T.ch = (T.ch || 0) - dt) < 0) { T.ch = .35; W.sound.play('chink', { k: .22 + l }); }
  const c = cos(m.ry), s = sin(m.ry); m.tilt = [T.x * c - T.z * s, T.x * s + T.z * c]; const G = T.m.G; G.position.set(m.x + s * .42, m.y + 1.06 + .012 * sin(m.phase * 2) * min(1, m.speed), m.z + c * .42); E.set(T.z * .9, 0, -T.x * .9, 'XYZ'); Q.setFromEuler(E); G.quaternion.setFromAxisAngle(V.set(0, 1, 0), m.ry).premultiply(Q);
  CUPS.forEach(([x, z], i) => { const f = T.f[i], r = .024 + .018 * f; M.compose(V.set(x, .032 + .050 * f, z), Q.identity(), S.set(r, 1, r)); if (f < .02) M.makeScale(0, 0, 0); T.m.t.setMatrixAt(i, M); }); T.m.t.instanceMatrix.needsUpdate = true; const k = T.f.reduce((a, b) => a + b) / 4; W.ui.gauge({ text: `Tea for ${q.to}`, far: `${round(abs(m.z - q.z))} m`, bar: 'tea', k, hot: l > lim }); void F;
}
export const teaRow = W => ({ name: 'The tea round', state: W.tea.done ? `Best ${W.tea.best} of 100` : '', help: 'Four cups, three rounds, from the urn in the kitchen. Start and stop gently, and lean into the bends. What is still in the cups is your score.', go: W => { stop(W); if (W.mover !== W.feet) W.board(W.feet); W.off(-.1, P.URN[1] + .2, -Math.PI / 2); W.cam.snap(W.me); } });
