// Harbour at golden hour: a small fishing port an hour before sunset. Take the launch out, light the four channel buoys, then climb to the
// lighthouse and light the lamp, and the evening comes down and the fleet comes home.
import { THREE } from '../../engine/world.js';
import { makeLighting, useLighting } from '../../engine/gfx/lightgrid.js';
import { motes, Sparks } from '../../engine/gfx/weather.js';
import { Quest } from '../../engine/play/life.js';
import { Trial, gatesAt, phantom } from '../../engine/play/trial.js';
import { Geo } from '../../engine/gfx/geo.js';
import { land } from './land.js';
import { town } from './town.js';
import { props, BENCH, SHED } from './props.js';
import { boats, homeward, dock } from './boats.js';
import { folk, moveFolk } from './folk.js';
import { Light } from './light.js';
import { BONNIE, SOFT, DUSK } from './song.js';
import { MAP, BOUNDS, Q, TOP, STREET, SQUARE, LIGHT, PIERS, QUAY, MOLE, height, kind } from './plan.js';
const { PI, sin, cos, hypot, max, min, abs } = Math, SAVE = 'pw:harbour:lit';
const saved = v => { try { return v === undefined ? localStorage.getItem(SAVE) : v === null ? localStorage.removeItem(SAVE) : localStorage.setItem(SAVE, v); } catch { } };
const WHERE = ['The first buoy is lit', 'Another one lit', 'The outer reef is marked', 'The far buoy is lit'];
// where you can climb out of a boat: the edges of the piers and the quay, [ax, az, bx, bz, which way is dry land: nx, nz, height]
const EDGES = [...PIERS.slice(0, 2).flatMap(p => [[p.x0, p.z - p.w / 2, 0, p.z - p.w / 2, 0, 1], [p.x0, p.z + p.w / 2, 0, p.z + p.w / 2, 0, -1], [p.x0, p.z - p.w / 2, p.x0, p.z + p.w / 2, 1, 0]]), ...(p => [[p.x - p.w / 2, p.z0 + 3, p.x - p.w / 2, p.z1, 1, 0], [p.x + p.w / 2, p.z0 + 3, p.x + p.w / 2, p.z1, -1, 0], [p.x - p.w / 2, p.z1, p.x + p.w / 2, p.z1, 0, -1]])(PIERS[2]), [0, QUAY[1] + 1, 0, MOLE.z0 - 1, 1, 0], [MOLE.x0, MOLE.z0, 0, MOLE.z0, 0, 1]];
function ashore(x, z) { let b = null, d = 3.6; for (const [ax, az, bx, bz, nx, nz] of EDGES) { const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), px = ax + dx * t, pz = az + dz * t, e = hypot(px - x, pz - z); if (e < d) { d = e; b = { x: px + nx * .8, z: pz + nz * .8, ry: Math.atan2(nx, nz) }; } } return b; }

export const world = {
  schemes: ['walk', 'boat'], people: 56, bounds: BOUNDS, ground: kind, start: [12.5, 1, -PI / 2 - .14], env: [-8, 4, 2],
  surfaces: ['grass', 'rock', 'sand', 'gravel', 'setts', 'ashlar', 'limewash', 'pantile', 'shingle', 'wood', 'timber', 'clapboard', 'plastic', 'fabric', 'rubber', 'card', 'panel', 'bark', 'dirt', 'brick', 'tile', 'shutter', 'concrete'],
  leaves: ['broad', 'willow', 'needle', ['flower', [1, 1, 1]], 'reed', 'ivy'],
  hero: { body: 'coat', legs: 'pants', shoe: 'boot', hair: 'short', hat: 'beanie', bag: 'satchel', glowPower: 0, top: [.93, .62, .10], glow: [.75, .74, .68], accent: [.10, .16, .30], pants: [.10, .13, .22] },
  map: { ...MAP, height, cell: 1.2 },
  look: R => ({ light: R.quality.name === 'Low' ? 'sun' : 'both', sky: { zen: [.10, .20, .44], hor: [.86, .60, .42], gnd: [.30, .24, .22], glow: [1.5, .78, .26], disk: [70, 46, 22], sun: [-.80, .235, .48], k: [2.6, 5, 4.2, 9], ambient: 1.45, clouds: { cover: .42, tall: 1.2, thick: .9, scale: .42, streak: .55, lit: [3.3, 1.75, .95], dark: [.42, .36, .48], seed: 4.4, drift: .0004 } }, sunCol: [4.6, 2.55, 1.10], fill: [.13, .10, .09], wind: [.8, .5, .42, 0], shadow: { near: 30, far: 104, actors: 26, up: 60 }, far: 700, clear: 0xe0a070, haze: { density: [.0018, .0030, .16, 0], color: [.30, .22, .19], sun: [.95, .55, .24, .70], reach: 140, sky: .1 }, grade: { exposure: .60, contrast: .42, saturation: 1.10, bloomMix: .08, bloomAdd: .04, knee: 1.2, vignette: .5, grain: .012, fringe: .002, lo: [.000, -.002, .012], hi: [.020, .006, -.014] }, ao: .85 }),
  camera: { boat: { dist: 9.6, up: 2.1 } },
  *build(W) {
    const R = W.R; W.lamps = R.quality.name !== 'Low'; W.light = new Light(W); yield* land(W); yield* town(W); yield* props(W); yield* boats(W); yield 'Calling everyone down'; folk(W); W.add(W.g, { cells: [28, 28] }); W.add(W.T.gl, { glass: 1, cast: false, cells: [28, 28] }); W.light.mesh(W.T.lit); W.light.halos(150); W.light.beam(W.lamp); yield;
    if (W.lamps) { yield 'Trimming the lamps'; W.grid = grid(W); for (const f of W.grid.li.build()) { void f; yield; } W.grid.set = useLighting(R, W.grid.li); }
    W.sparks = new Sparks(R, { count: 90, size: .04, gravity: 2.4, fade: .8 }); motes(R, { count: 220, size: .006, box: 15, fall: .02, wind: .4, sway: .5, color: [1, .86, .60], alpha: .4, sunK: .6, near: 1.4 });
    W.lit = !!saved(); W.quest = new Quest(W, { items: W.buoys.map((b, i) => ({ x: b.x, z: b.z, y: 0, up: 4.2, where: WHERE[i], b })), words: 'Four channel buoys are dark', after: W.lit ? 'The fleet is home' : 'Climb the lighthouse and light the lamp', take: it => take(W, it) }); W.quest.items.forEach(it => { it.b.on = it.got; it.b.k = it.got ? 1 : 0; }); if (W.lit && !W.quest.done) { W.quest.items.forEach(it => { it.got = true; it.b.on = true; it.b.k = 1; }); W.quest.done = true; W.quest.save(); }
    // on foot the mark shows the way to the boat, in the boat to the nearest dark buoy
    const near = W.quest.nearest.bind(W.quest); W.quest.nearest = p => W.mover === W.boat || !W.boat ? near(p) : { it: { x: W.boat.x, z: W.boat.z, y: W.boat.y, up: 2.4 }, d: 0 }; spots(W); return {};
  },
  ready(W) { W.makeBoat(W.me); W.trials = [channel(W)]; W.light.keep(); W.e = W.lit ? 1 : 0; if (W.lit) { for (const f of W.fleet) dock(f); W.light.evening(1, W, true); } else { W.light.sk = W.light.ek = 0; W.light.evening(0, W); } },
  hello(W) { if (!W.lit && !W.quest.done) W.ui.say('<b>The fleet is due back, and the lights are out.</b> Take the launch from the south pier, light the four buoys, then the lighthouse.', 9); },
  forget() { saved(null); },
  spot: W => W.lit ? null : W.mover === W.boat ? { x: PIERS[2].x, z: PIERS[2].z1, y: Q, up: 1.4 } : { x: LIGHT.x, z: LIGHT.z, y: LIGHT.y + LIGHT.top, up: 2.4 },
  update(W, dt) {
    const R = W.R, me = W.me, cam = R.camera.position, t = W.t; W.sail(dt); moveFolk(W, dt); W.forest.update(cam); for (const s of W.scatters) s.pick(cam); W.grass.mesh.visible = cam.z < -12 || cam.x > 38 || cam.z > 18 && cam.x > -12; if (W.grass.mesh.visible) W.grass.update(R.camera, me); W.sparks.update(dt); W.hoot = max(0, (W.hoot || 0) - dt);
    // the evening comes down over a quarter of a minute once the lamp is lit
    if (W.lit && W.e < 1) { W.e = min(1, W.e + dt / 15); W.light.evening(W.e, W, W.e === 1); } if (W.lit && W.fleet.some(f => f.away || !f.done)) fleet(W, dt);
    lamps(W, dt, t); W.sea.update(cam); sitting(W); wet(W, dt);
    const B = W.boat, out = W.mover === B, S = W.sound; W.landing = out ? ashore(B.x, B.z) : null; S.rate('engine', out ? .38 + min(1, abs(B.v) / 8) * .62 : 0, out ? max(abs(B.thr) * .7, abs(B.v) / 10) : 0); const T = W.talk.player, d = hypot(me.x - T.x, me.z - T.z), want = d < 26 && !out ? 'bonnie' : W.lit ? 'dusk' : 'soft'; if (want !== W.tune) { W.tune = want; S.song(want === 'bonnie' ? { ...BONNIE, at: T } : want === 'dusk' ? DUSK : SOFT, { k: want === 'bonnie' ? 1 : .5 }); }
  },
  bell(W) { if (W.mover === W.boat) { W.sound.play('ship', { k: .9 }); W.hoot = 1.6; W.gulls.scare(W.boat.x, W.boat.z, 45); W.input.rumble(.3, .1, 260); for (const p of W.crowd.people) if (p.visible && !p.act && hypot(p.x - W.boat.x, p.z - W.boat.z) < 40 && Math.random() < .6) { p.act = 'wave'; W.after(2.4, () => { if (p.act === 'wave') p.act = ''; }); } } else { W.sound.play('bell'); W.gulls.scare(W.me.x, W.me.z, 14); } },
  use(W) { if (W.mover === W.boat) W.ui.say('Bring her in beside a pier or the quay to step ashore.', 3); },
  sounds(W) {
    const S = W.sound, at = o => o, shoreZ = () => max(-22, min(24, S.at.z)); S.loop('sea', 'sea', { k: .55 }); S.loop('wash', 'wash', Object.defineProperty({ x: -.5, k: .9, near: 5 }, 'z', { get: shoreZ })); S.loop('wind', 'wind', { k: .16 }); S.loop('inn', 'crowd', { x: 8, z: 14.3, k: .55, near: 3 }); S.loop('market', 'crowd', { x: SHED.x, z: SHED.z, k: .22, near: 3 }); S.loop('engine', 'engine', Object.defineProperties({ k: .62, near: 7 }, { x: { get: () => W.boat?.x ?? 0 }, z: { get: () => W.boat?.z ?? 0 } })); S.rate('engine', 0, 0); W.tune = ''; void at;
    const cry = () => { if (!W.live) return; if (W.flock) { const i = Math.floor(Math.random() * W.flock.n) * 3, p = W.flock.p; S.play('gull', { x: p[i], z: p[i + 2], k: .8 }); } W.after(4 + Math.random() * 7, cry); }; W.after(3, cry);
  },
  on(W, what, a) { if (what === 'bump' && W.mover === W.boat) W.gulls.scare(W.boat.x, W.boat.z, 9); void a; }
};
// ---- the lights
function grid(W) {
  const L = [], solids = [], cell = 1.25, org = [-4, 1.4, -26]; for (const l of W.T.lamps) { if (l.x < org[0] - 4 || l.x > 66 || l.y > 13.5 || l.bulb === false) continue; const i = (l.post ? 7.5 : l.bulb !== undefined ? 1.1 : 3.4) * (l.k || 1); L.push({ p: [l.x, l.y, l.z], c: l.c, i, r: .25, t: 'finale' }); }
  for (const [x, y, z, w, h, d] of W.homes || []) { solids.push({ b: [x - w / 2, y - 3, z - d / 2, x + w / 2, y + h + 1.5, z + d / 2] }); if (x < 20) L.push({ p: [x - w / 2 - .5, y + 1.6, z], c: [1, .56, .22], i: 1.5, r: .6, n: [-1, -.15, 0], t: 'finale' }); }
  for (let i = 0; i < STREET.n; i++) { const x = STREET.x0 + i * STREET.cyc; solids.push({ b: [x + STREET.run, -3, STREET.z0 - 1, x + STREET.cyc + 3, Q + (i + 1) * STREET.rise - .1, STREET.z1 + 1] }); } solids.push({ b: [SQUARE[0], -3, SQUARE[1], SQUARE[2], TOP - .1, SQUARE[3]] }, { b: [SHED.x - SHED.w / 2, Q + 2.9, SHED.z - SHED.d / 2, SHED.x + SHED.w / 2, Q + 3.6, SHED.z + SHED.d / 2] });
  return { li: makeLighting({ lights: L, solids, reach: 13, grid: { cell, org, n: [56, 10, 46], bounce: .34, rays: 18, sky: [0, 0, 0] } }) };
}
function lamps(W, dt, t) {
  const g = W.light.on.value, L = W.haloList ||= [], G = max(0, (g - .16) / .84), me = W.boat; L.length = 0; const seen = W.shineList ||= []; seen.length = 0;
  if (!W.glowAt) { W.glowAt = 1; W.glow = v => { if (!W.grid?.set) return; if (abs(v - (W.gv ?? 0)) > .045 || v === 1 && W.gv !== 1) { W.gv = v; W.grid.set(v); } }; if (W.e) W.glow(1); }
  for (const l of W.T.lamps) { const k = l.k * (.06 + .94 * sm((G - (l.a ??= (l.x * .37 + l.z * .61) % 1 + 1) % 1 * .55) / .25)) * (.94 + .06 * sin(t * 7 + l.x * 3)) * .42; L.push({ x: l.x, y: l.y, z: l.z, c: l.c, k, s: l.s ?? .75 }); if (l.post && l.x < 3) seen.push({ x: l.x, y: l.y, z: l.z, c: l.c, k: k * .9 }); if (l.s === 1.7) seen.push({ x: l.x, y: l.y, z: l.z, c: l.c, k: k * 1.2 }); }
  for (const b of W.buoys) { b.k += ((b.on ? 1 : 0) - b.k) * min(1, dt * 2.5); if (b.k > .01) { const f = .55 + .45 * max(0, sin(t * 1.9 + b.i * 1.4)), k = b.k * f; L.push({ ...b.lamp, k: k * 1.5, s: 2.2 }); seen.push({ ...b.lamp, k: k * (1.0 + .8 * G) }); } }
  for (const f of W.floats) if (f.lamps && f.b.visible) { const k = f.away || f.done ? .3 + .7 * G : G; if (k > .01) for (const [i, l] of f.lamps.entries()) { L.push({ x: l.x, y: l.y, z: l.z, c: l.c, k: k * l.s * .9, s: i < 2 ? 1.5 : .6 }); if (i < 2) seen.push({ x: l.x, y: l.y, z: l.z, c: WARM, k: k * .36 }); } }
  if (me) { const l = W.boatLamp; L.push({ x: l.x, y: l.y, z: l.z, c: l.c, k: .28 + .5 * G, s: 1.0 }); seen.push({ x: l.x, y: l.y, z: l.z, c: l.c, k: .35 + .5 * G }); }
  const K = W.keeperLamp; void K; const b = W.light, on = W.lit ? sm((W.e - .02) / .25) : 0; b.bg.visible = on > .01; if (on > .01) { b.bg.rotation.y = t * .42; b.bu.uK.value = on * (.35 + .65 * G); L.push({ ...W.lamp, c: [1, .86, .58], k: on * 2.2, s: 4.2 }); seen.push({ ...W.lamp, c: [1, .66, .30], k: on * 2.6 }); } b.draw(L); W.sea.shine(seen, W.R.camera.position);
}
const WARM = [1, .60, .24], sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
function take(W, it) {
  it.b.on = true; W.sound.play('light', { x: it.x, z: it.z }); W.after(.25, () => W.sound.play('take')); W.input.rumble(.35, .6, 160); W.sparks.burst(it.b.lamp.x, it.b.lamp.y, it.b.lamp.z, 26, .9, it.b.lamp.c); const n = W.quest.left(); W.ui.say(n ? `<b>${it.where}.</b> ${n === 1 ? 'One buoy is' : n + ' buoys are'} still dark.` : '<b>All four are burning.</b> Now the big lamp. Land at the small pier under the lighthouse, or walk round from the quay.', n ? 5 : 8); W.goal();
}
function light(W) {
  W.lit = true; saved('1'); W.quest.o.after = 'The fleet is home'; const at = W.lamp; W.sound.play('light'); W.after(.5, () => W.sound.play('done')); W.input.rumble(.6, .9, 420); W.goal(); W.ui.say('<b>The lamp is lit.</b> Look out to the south west.', 7); for (let i = 0; i < 3; i++) W.after(.2 + i * .35, () => W.sparks.burst(at.x, at.y + .4, at.z, 26, 1.3, [1, .75, .3])); W.after(4.5, () => W.sound.play('ship', { x: -120, z: 60, k: 1.4 }));
}
function fleet(W, dt) {
  W.fleet.forEach((f, i) => { if (f.done) return; const was = f.b.visible; homeward(W, f, i, dt); if (!was && f.b.visible) f.p = f.r = 0; if (!f.hoot && f.v < 5 && f.v > 0 && f.s > 60) { f.hoot = 1; W.sound.play('ship', { x: f.x, z: f.z, k: .8 }); W.gulls.scare(f.x, f.z, 16); } }); if (W.fleet.every(f => f.done)) { W.sound.play('chime'); W.ui.say('<b>Five boats out, five boats in.</b> The harbour is yours for the evening.', 7); }
}
// ---- getting wet: back to the last dry stone
function wet(W, dt) {
  const m = W.me, F = W.feet; if (W.mover !== F) return; if (F.ground && m.y > .35 && (W.dt = (W.dt || 0) + dt) > .35) { W.dt = 0; const S = W.space; if ([[.7, 0], [-.7, 0], [0, .7], [0, -.7]].every(([a, b]) => S.floor(m.x + a, m.z + b, m.y + .2) > m.y - .6)) W.dry = [m.x, m.z, m.y]; }
  const y = W.sea.at(m.x, m.z)[0]; if (m.y < y - .62 && height(m.x, m.z) < -.55 || m.y < -1.1) { for (let i = 0; i < 34; i++) { const a = Math.random() * 6.3, k = 1 + Math.random() * 2; W.sea.spray(m.x + cos(a) * .3, y + .1, m.z + sin(a) * .3, cos(a) * k, 2 + Math.random() * 3, sin(a) * k); } W.sound.play('splash', { k: 1 }); W.input.rumble(.7, .4, 200); const d = W.dry || [12.5, 1, Q]; m.x = d[0]; m.z = d[1]; m.y = d[2]; F.vx = F.vy = F.vz = 0; F.ground = true; W.cam.shake = .5; W.ui.say(SPLASH[(W.dips = (W.dips ?? -1) + 1) % SPLASH.length], 4); }
}
const SPLASH = ['<b>Cold!</b> Someone hauls you out by the collar.', '<b>In again?</b> The gulls are enjoying this.', '<b>Out you come.</b> Mind the edge, it is slippery.'];
// ---- sitting down
function sit(W, x, y, z, ry, h = .45) { const m = W.me; W.feet.vx = W.feet.vz = 0; m.x = x; m.z = z; m.y = y; m.ry = ry; W.seat = { act: 'bench', h }; m.busy = true; m.act = 'bench'; W.cam.set({ ...W.feet.camera, dist: 3.8, up: 1.0, side: .7 }); W.sound.play('ui'); }
function sitting(W) { const s = W.seat, me = W.me; if (!s) return; me.act = s.act; me.seat = s.h; me.speed = 0; me.busy = true; if (W.input.steering || W.input.pressed('jump')) { me.busy = false; me.act = ''; W.seat = null; W.cam.set(W.feet.camera); } }
// ---- what you can do, and who has something to say
function spots(W) {
  const S = W.spots, T = W.talk, foot = () => W.mover === W.feet && !W.seat, Sp = W.space, say = (p, name, lines, o = {}) => S.add({ get x() { return p.x; }, get z() { return p.z; }, get y() { return p.y; }, r: 1.9, when: foot, label: o.label || `Talk to the ${name}`, use: () => { const L = typeof lines === 'function' ? lines() : lines, i = p.said = (p.said ?? -1) + 1; W.ui.say(`<b>${name[0].toUpperCase() + name.slice(1)}:</b> "${L[i % L.length]}"`, 6); W.sound.play('ui'); } });
  S.add({ get x() { return W.boat?.x ?? 1e4; }, get z() { return W.boat?.z ?? 1e4; }, get y() { return W.boat?.y ?? 0; }, r: 2.9, tall: 3, when: foot, label: 'Take the boat out', use: () => { W.board(W.boat); W.cam.yaw = W.boat.ry + PI; W.sound.play('splash', { k: .4 }); if (!W.sailed) { W.sailed = 1; W.ui.say(W.quest.done ? '<b>She\'s warm and ready.</b>' : '<b>Mind the moored boats.</b> The buoys are out past the end of the mole. Come close to one and light it.', 6); } } });
  S.add({ get x() { return W.landing?.x ?? 1e4; }, get z() { return W.landing?.z ?? 1e4; }, get y() { return W.me.y; }, r: 5.6, when: () => W.mover === W.boat && abs(W.boat.v) < 4.4, label: 'Step ashore', use: () => { const p = { ...W.landing }; W.boat.v = W.boat.thr = 0; W.off(p.x, p.z, p.ry); W.me.y = Sp.floor(p.x, p.z, Q + .4); Sp.push(W.me, .28, W.me.y); W.feet.ground = true; W.sound.play('step'); if (W.quest.done && !W.lit && !W.hint) { W.hint = 1; W.ui.say('The path to the lighthouse starts behind the beach.', 5); } } });
  for (const it of W.quest.items) S.add({ x: it.x, z: it.z, get y() { return W.me.y; }, r: 6.2, when: () => W.mover === W.boat && !it.got, label: 'Light the buoy', use: () => W.quest.take(it) });
  const top = LIGHT.y + LIGHT.top + .06; S.add({ x: LIGHT.x, z: LIGHT.z, y: top, r: 3.4, tall: 1.6, when: () => foot() && !W.lit, label: () => W.quest.done ? 'Light the lamp' : 'Look at the lamp', use: () => { if (W.quest.done) light(W); else W.ui.say(`<b>The lamp is trimmed and ready.</b> But the buoys come first, or the boats will find the light and miss the channel. ${W.quest.left()} still to light.`, 6); } });
  say(T.master, 'harbour master', () => W.lit ? ['Every one of them home before dark. I\'ll sleep tonight.', 'Keep the launch as long as you like.', 'Hear that? That\'s five engines cooling down. Best sound there is.'] : W.quest.done ? ['Four lit! I can see them from here. Now the lighthouse, quick as you can.', 'Round by the beach, up the path, up the steps. Mind the last few.'] : ['Storm took the lights out last night, and the fleet\'s due in within the hour. Take the launch, she\'s at the pier behind you.', 'Red, green, red, green. Four buoys, out past the end of the mole.', 'Hold her straight and she\'ll look after you.']);
  say(T.keeper, 'lamp keeper', () => W.lit ? ['Look at that. You can read a book by it in the next village.', 'Seventy years that glass has been turning.'] : W.quest.done ? ['There, all four. Up you go, the lamp\'s yours to light.'] : ['My knees don\'t do those steps twice in a day. Light the buoys first, then come up and do the honours.', 'Fifty eight steps. I\'ve counted them more than once.']);
  say(T.mender, 'net mender', ['Every hole in this has a story. Mostly the story is a rock.', 'Over, under, pull it snug. My gran could do it asleep. She often did.', 'Hold a net up to the sun and it tells you where it\'s tired.']); say(T.mender2, 'net mender', ['I like it out here on the mole. The gulls do all the talking.', 'That cat has had three fish today. Paid for none of them.']); say(T.angler, 'old angler', ['Shh. There\'s one down there who knows me by name.', 'Thirty years on this pier. Caught him twice, let him go twice.', 'Best hour of the day, this. Fish think so too.']);
  say(T.monger, 'fishmonger', ['Mackerel, came in this morning. Crab came in on its own.', 'Come back after the fleet\'s in. That\'s when it gets loud.']); say(T.painter, 'painter', () => W.lit ? ['Now it\'s all changed colour again. I\'ll need another canvas.'] : ['Don\'t move the sun, I\'ve nearly got it.', 'I keep painting the water and it keeps being somewhere else.', 'You\'re in it now. That little yellow dab there.']);
  say(T.kid, 'crab catcher', ['We\'ve got eleven! One\'s called Gerald.', 'Gerald got out. Watch your toes.', 'You use bacon. They can\'t say no to bacon.']); S.add({ get x() { return T.player.x; }, get z() { return T.player.z; }, y: Q, r: 2.0, when: foot, label: 'Listen a while', use: () => { W.me.happy = 1; W.ui.say('<b>An old song.</b> Half the tables at the inn are humming it.', 4); W.after(4, () => { W.me.happy = 0; }); } });
  // seats: a bench on the quay with the best view, the step along the mole, a bollard
  for (const [x, z, ry, up] of BENCH) { const taken = W.crowd.people.some(p => p.act === 'bench' && hypot(p.x - x, p.z - z) < .9), at = up ? [x + 1.4, Q, z] : [x, Q, z]; if (!taken || up) S.add({ x: at[0] + sin(ry) * .4, z: at[2] + cos(ry) * .4, y: Q, r: 1.35, when: foot, label: 'Sit down', use: () => sit(W, at[0] + sin(ry) * .02, Q, at[2] + cos(ry) * .02, ry, up || .45) }); } for (const x of [-9.6, -21, -32]) S.add({ x, z: 28.4, y: Q, r: 1.3, when: foot, label: 'Sit down', use: () => sit(W, x, Q, 28.95, PI, .40) }); for (const [x, z, ry] of [[45.6, -4.4, PI / 2], [45.6, 7.0, PI / 2]]) S.add({ x: x + sin(ry) * .5, z, y: TOP, r: 1.35, when: foot, label: 'Sit down', use: () => sit(W, x + sin(ry) * .02, TOP, z, ry) });
  // cats, the dog, the chapel bell
  for (const b of W.cats) S.add({ get x() { return b.x; }, get z() { return b.z; }, get y() { return b.y; }, r: 1.5, when: () => foot() && !(b.pet > 0) && !(b.run > 0), label: 'Stroke the cat', use: () => { b.pet = 2.6; pat(W, b); W.ui.say(PURR[(W.purr = (W.purr ?? -1) + 1) % PURR.length], 3); } }); const g = W.dog; S.add({ get x() { return g.x; }, get z() { return g.z; }, get y() { return g.y; }, r: 1.7, when: () => foot() && !(g.pet > 0), label: () => g.friend > 0 ? 'Pat the dog again' : 'Pat the dog', use: () => { g.pet = 2.2; g.friend = 60; pat(W, g); W.sound.play('bark', { x: g.x, z: g.z }); if (!W.friend) { W.friend = 1; W.ui.say('<b>The harbour master\'s dog likes you.</b> You have company for a while.', 4); } } });
  if (W.bellAt) S.add({ x: W.bellAt[0], z: W.bellAt[2], y: TOP, r: 2.0, tall: 2, when: foot, label: 'Ring the chapel bell', use: () => { for (let i = 0; i < 3; i++) W.after(i * .9, () => { W.sound.play('bell', { x: W.bellAt[0], z: W.bellAt[2], k: 1.2 }); }); W.gulls.scare(10, -19, 40); W.input.rumble(.2, .3, 120); } });
}
const PURR = ['<b>Purring.</b> Mostly at your boots, which smell of fish.', '<b>A head bump.</b> High praise.', '<b>One slow blink.</b> You may go now.'];
function pat(W, b) { const m = W.me; m.act = 'pickup'; m.k = .5; W.after(1.1, () => { if (m.act === 'pickup') m.act = ''; }); W.input.rumble(.2, .3, 90); W.sparks.burst(b.x, b.y + .6, b.z, 8, .5, [1, .45, .4]); }
void THREE;
// out through the channel buoys and home again, weaving between them
const RUN = [[-24, 3], [-43, 6], [-60, 4.5], [-79, 42], [-101, 14], [-119, 48], [-107, 64], [-80, 55], [-60, 27], [-44, 9], [-25, 3]];
function channel(W) {
  const go = () => { const b = W.boat; Object.assign(b, { x: -14, z: 5.4, ry: -PI / 2, v: 0, thr: 0, st: 0, slide: 0 }); W.me.busy = false; if (W.mover !== b) W.board(b); b.rest(); W.cam.snap(W.me, b.ry + PI); };
  const ghost = () => { const g = new Geo(2), H = (u, v) => { const z = -3.1 + u * 6.2, w = 1.1 * (u > .55 ? Math.sqrt(max(0, 1 - ((u - .55) / .46) ** 2)) : 1), a = (v - .5) * PI; return [sin(a) * w, .75 - cos(a) * .85 + (u > .6 ? (u - .6) * .8 : 0), z]; }; g.surf(H, 18, 10, { both: true }); g.push(0, 1.35, -.2).box(1.3, 1.1, 1.5, .1).pop(); return phantom(W, g.geometry(), [1.4, .95, .5]); };
  return new Trial(W, { id: 'channel', title: 'The channel run', words: 'In the launch, out through the buoys and home', look: 'buoy', gates: gatesAt(RUN, 4.5), medals: [30, 35, 45], go, body: () => W.boat, ghost });
}
