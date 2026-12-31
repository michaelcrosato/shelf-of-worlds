// House of doors. A tall old house in the rain whose rooms do not add up: every room lies somewhere of its own (plan.js), and the doors between them are true openings (engine/gfx/through.js,
// engine/play/doors.js). Seven knobs, seven small puzzles, and a front door that comes back.
import { THREE } from '../../engine/world.js';
import { Through } from '../../engine/gfx/through.js';
import { Doors, Stride } from '../../engine/play/doors.js';
import * as P from './plan.js';
import { hall } from './hall.js';
import { meadow, land, DAY } from './meadow.js';
import { twins, corridor, library, TWIN } from './rooms1.js';
import { gallery, sea, snow, upside, seaLand, FOUNT } from './rooms2.js';
import { stairs, landing, glasshouse, garden, rise, bowl, TURN } from './rooms3.js';
import { house } from './house.js';
import { shadeRoom, airRoom, mirrorRoom } from './light.js';
import { story, target, say, talk, save, throwIt, drop, spin, knob5, tide, pose, corridor as shy, stairs as round, ending, ends } from './story.js';
import { windows, spills, lightOn, planes, fly, air, piano, run } from './small.js';
import { WALTZ } from './song.js';
import { hide } from '../../engine/play/cat.js';
import { mood } from '../../engine/audio/score.js';
const { sin, cos, max, min, abs, hypot, PI } = Math, NAMES = P.ROOMS;
const LAND = { meadow: land, sea: seaLand, glass: bowl, stairs: rise };
const HALL = { density: [.006, 0, .5, .4], color: [.004, .003, .005], lamps: .6, reach: 20 };
export const world = {
  schemes: ['walk'], people: 9, two: 'free', mine: ['carry', 'holder', 'backs'], medals: [56, 64, 78], bounds: [-60, -60, 460, 260], start: P.START, ground: () => 'stone',
  surfaces: ['oak', 'plaster', 'plastic', 'fabric', 'card', 'concrete', 'brick', 'grass', 'rock', 'bark', 'wood', 'shingle', 'snow', 'setts', 'tile', 'sand', 'clapboard', 'limewash'], leaves: ['broad', 'ivy'],
  hero: { body: 'coat', legs: 'pants', shoe: 'boot', hair: 'short', bag: '', scarf: 'short', top: [.62, .36, .06], trim: [.30, .10, .06], pants: [.09, .10, .15], accent: [.50, .10, .08], glow: [.86, .74, .50], glowPower: 0 }, guest: { top: [.10, .34, .34], accent: [.80, .55, .20] },
  camera: { walk: { dist: 3.3, up: 1.46, side: .26, rest: .10, fov: 58, low: -.5, high: .9 } }, walk: { walk: 1.7, run: 3.9, sprint: 5.8 }, env: [-.8, 1.7, 0],
  look: () => ({ light: 'both', sky: DAY, sunCol: [0, 0, 0], fill: [0, 0, 0], wind: [.7, .3, .35, 0], shadow: { near: 11, far: 20, actors: 7, up: 25, at: [0, 0, 0] }, far: 160, near: .12, clear: 0x000000, env: { size: 64 }, haze: HALL,
    grade: { exposure: 1.06, contrast: .34, saturation: 1.10, bloomMix: .13, bloomAdd: .05, knee: 0, vignette: .75, grain: .014, fringe: .002, lo: [.006, .0, .012], hi: [.012, .004, -.008] }, ao: .7 }),
  *build(W) {
    const R = W.R, T = W.T = new Through(R), S = W.space; W.doors = new Doors(W, T); T.dark = { vol: [R.blank3, R.blank3, R.blank3, R.blank3], org: new THREE.Vector3(), inv: new THREE.Vector3(1, 1, 1) }; W.K = {}; S.height = (x, z) => { const r = W.doors.roomOf(x, z), f = LAND[r.id]; if (!f) return 0; const o = P.ROOMS[r.id].o, y = f(x - o[0], z - o[1]); return r.id === 'stairs' ? y + TURN * Math.round(((W.feet?.D ? W.me.y : 0) - y) / TURN) : y; };
    S.kind = (x, z) => ({ meadow: 'grass', snow: 'snow', sea: 'wood', garden: 'gravel' })[W.doors.roomOf(x, z).id] || 'stone';
    yield 'Lighting the hall'; const H = W.K.hall = hall(W); H.add(H.g, { ground: true }); H.shine({ cell: .55, bounce: .42 }); H.look({ haze: HALL }); yield 'Opening the cupboard';
    for (const [id, f, words] of [['meadow', meadow, 'Making one end small'], ['twins', twins, 'Stretching the corridor'], ['corridor', corridor, 'Shelving a street'], ['library', library, 'Hanging the pictures'], ['gallery', gallery, 'Filling the small sea'], ['sea', sea, 'Letting it snow'], ['snow', snow, 'Turning a room over'], ['upside', upside, 'Winding the stairs'], ['stairs', stairs, 'Looking into the doll\'s house'], ['landing', landing, 'Hanging the moon'], ['glass', glasshouse, 'Waiting for morning'], ['garden', garden, 'Hanging the doors']]) { W.K[id] = f(W); yield words; } house(W);
    windows(W); spills(W); planes(W); piano(W); W.keep = () => save(W); W.lay = () => { if (W.carry === 'plane') drop(W); else if (W.carry) throwIt(W); }; W.inView = id => T.live(id); yield 'Waking the keeper'; story(W); run(W);
    const C = H.hall.clock, cat = hide(W, 'doors', [{ x: C.x + .62, z: C.z + .55, ry: .5, pose: 'loaf' }, { x: H.x + 2.45, z: H.z - 5.9 }, { x: H.x + .6, z: H.z - 2 }], { meet: [H.x - 1.1, H.z + 2.6, .4], hint: 'It likes to lie where something ticks.' }); if (cat) cat.call = 1.5; // the hall is small: it speaks before you are across it
  },
  first(W) { W.doors.crowd(); W.feet = new Stride(W.me, W, W.doors, W.def.walk); W.doors.eyes(W.cam, W.feet); const on = W.onto.bind(W), v = new THREE.Vector3(); W.onto = (x, y, z) => { const g = W.cam.link; if (g) { v.set(x, y, z).applyMatrix4(g.over); return on(v.x, v.y, v.z); } return on(x, y, z); }; return W.feet; },
  join(W) { W.feet = new Stride(W.me, W, W.doors, W.def.walk); W.doors.eyes(W.cam, W.feet); W.feet.k = W.first.kept.feet?.k || 1; W.me.grow = W.feet.k; }, leave(W) { if (W.carry) W.lay(); W.me.grow = 1; const t = W.doors.twins.get(W.me); if (t) t.visible = false; },
  ready(W) {
    const R = W.R, T = W.T, K = W.K, clouds = R.skyU.uClouds.value; for (const r of T.rooms.values()) if (r.words?.sky?.clouds) { r.clouds = clouds; T.look(r, r.words); }
    shadeRoom(W, K.meadow, [0, 0, -2], 27, 2048); shadeRoom(W, K.sea, [0, 0, -6], 14); shadeRoom(W, K.snow, [0, 0, -8], 15); shadeRoom(W, K.garden, [0, 0, 9], 22, 2048); for (const [id, h] of [['meadow', land], ['garden', () => 0]]) for (const _ of airRoom(W, K[id], h)) void _;
    for (const [id, at, o] of [['meadow', [0, 2, 0], { open: true }], ['hall', [-.8, 1.8, .4], { size: 128 }], ['twins', [0, 1.8, 0]], ['library', [0, 2.4, -1]], ['gallery', [0, 1.8, 0]], ['upside', [1.5, 1.7, 2]], ['landing', [0, 1.6, 1]], ['glass', [0, 1.4, 2.4], { size: 128 }], ['snow', [0, 2, -6], { open: true }]]) mirrorRoom(W, K[id], at, o); for (const id of ['corridor', 'stairs']) K[id].r.env = K.gallery.r.env && { ...K.gallery.r.env, box: null }; for (const id of ['sea', 'garden']) K[id].r.env = K.meadow.r.env; T.show(K.hall.r);
  },
  hello(W) { if (!W.bits.met) W.after(1.2, () => { W.keeper.look = 0; say(W, 'Is somebody there? Come in, come in. You may as well. The way out has gone.', 6); }); if (!W.quest.done) W.after(W.bits.met ? 1 : 7.4, () => { W.ping = max(W.ping, 9); }); },
  // ---- moving about. treads: after each step, where the stairs and the corridor have ideas of their own; passed: through an opening
  treads(W, feet, x, y, z) { const id = W.doors.roomOf(W.me.x, W.me.z).id; if (id === 'corridor') shy(W, feet, x, y, z); else if (id === 'stairs') round(W, feet, x, y, z); },
  passed(W, g, feet) {
    const to = g.to.r.id, from = g.r.id, S = W.sound, b = W.carry; if (b && b.r && W.holder === W.me) b.r *= g.grow; if (abs(g.grow - 1) > .1) { S.play(g.grow < 1 ? 'shrink' : 'growl'); if (g.grow < 1) W.tell('small'); W.input.rumble(.3, .3, 160); if (feet.k < .5 && !W.bits.small) { W.bits.small = 1; save(W); W.ui.say('Everything has grown. Or you have not.', 4); } } if (to === from) return;
    // nobody has to go about the house at that size
    if (from === 'twins' && abs(feet.k - 1) > .01) { const k0 = feet.k; let t = 0; S.play('growl'); W.each(dt => { t += dt / .7; const k = min(1, t); feet.k = k0 * (1 / k0) ** (k * k * (3 - 2 * k)); W.me.grow = feet.k; if (b && b.r && t < 1) b.r = min(b.r0, b.r); return t >= 1; }); }
    if (!W.who.n) this.air_(W, to); W.R.shadowDirty = true; const seen = W.bits.seen ||= {}; if (!seen[to]) { seen[to] = 1; save(W); if (to !== 'hall') W.ui.say(`<b>${NAMES[to].name}</b>`, 2.6); W.tell('rooms', Object.keys(seen).length); } if (to === 'corridor' && from === 'hall') { const c = W.corr; c.tame = c.seen = false; } if (to === 'garden') ending(W); if (to === 'landing' && from === 'stairs') W.tell('landing');
  },
  // the air of a room: what answers in it, and which way round the music box runs
  air_(W, id) { W.sound.scene({ room: { hall: 'room', meadow: 'open', corridor: 'cabin', library: 'wide', gallery: 'temple', sea: 'open', snow: 'snow', stairs: 'cave', glass: 'water', garden: 'street' }[id] || 'cabin' }); W.airOf = id; },
  use(W) { if (!W.carry || W.holder !== W.me) return; if (W.carry === 'plane') fly(W); else throwIt(W); },
  update(W, dt) {
    const T = W.T, K = W.K; { const g = W.quest.text(); if (g !== W.goalWas) { W.goalWas = g; W.goal(); } } W.doors.tick(dt); for (const d of W.doors.doors) if (d.till && W.t > d.till) { d.till = 0; d.held = undefined; } if (W.ride_ > 0) { W.ride_ = max(0, W.ride_ - dt / 2.1); if (W.ride_ === 0) { W.G.dial.shut = W.G.dial.to.shut = false; W.sound.play('latch', { x: K.library.x + 5, z: K.library.z - 1 }); } pose(W); } spin(W, dt); tide(W, dt); air(W, dt); lightOn(W);
    // the marble: once it is large, the dish draws it in, and the bell goes up
    { const m = W.marble, dx = K.twins.x + TWIN.dish[0] - m.x, dz = K.twins.z + TWIN.dish[1] - m.z, d = hypot(dx, dz); if (!m.stuck && m.k > 3 && d < .95) { m.vx += dx * 9 * dt; m.vz += dz * 9 * dt; m.vx *= 1 - 3 * dt; m.vz *= 1 - 3 * dt; m.still = false; if (d < .09 && hypot(m.vx, m.vz) < .5) { m.stuck = true; m.x += dx; m.z += dz; m.vx = m.vz = 0; m.still = true; m.rest(); if (!W.bits.dish) { W.bits.dish = 1; save(W); W.sound.play('thud', { x: m.x, z: m.z }); W.sound.play('chain', { x: K.twins.x + 2, z: K.twins.z - 3 }); W.input.rumble(.5, .3, 160); W.after(1, () => say(W, 'I heard that from here. The bell has gone up.', 4)); } } } if (m.stuck) { m.vx = m.vz = 0; m.still = true; } const b = K.twins.bell, y = .98 + (W.bits.dish ? .95 : 0); if (abs(b.position.y - y) > .002) { b.position.y += (y - b.position.y) * (1 - Math.exp(-dt * 1.6)); b.updateMatrixWorld(true); }
      for (const q of [W.ball, W.marble]) if (q.y < -6 || (q === W.ball && !q.held && !W.bits.kennel && W.doors.roomOf(q.x, q.z).id === 'hall')) q.put(...q.home); }
    // ice, and somebody with a lantern beside it
    { const I = K.snow.ice, f = [K.snow.x + FOUNT[0], K.snow.z + FOUNT[1]]; let warm = false; W.all(() => { if (W.carry === 'lantern' && W.holder === W.me && hypot(W.me.x - f[0], W.me.z - f[1]) < 2.3) warm = true; }); if (warm && !W.bits.melt) { W.thaw = min(1, (W.thaw || 0) + dt / 3.4); if (Math.floor(W.thaw * 6) !== Math.floor((W.thaw - dt / 3.4) * 6)) W.sound.play('sizzle', { x: f[0], z: f[1] }); if (W.thaw >= 1) { W.bits.melt = 1; save(W); I.visible = false; W.sound.play('splash', { x: f[0], z: f[1], k: .7 }); W.all(() => { if (W.carry === 'lantern') W.lay(); }); W.hung.visible = true; } } if (I.visible) { const q = 1 - (W.thaw || 0) * .97; I.scale.set(q, q ** 1.4, q); I.updateMatrixWorld(true); } const it = W.quest.items[3]; it.y = W.bits.melt ? .88 : 1.12; it.m.position.y = it.y; it.m.rotation.set(W.bits.melt ? 0 : .5, W.t * .2 * (W.bits.melt ? 0 : 1), 0); }
    { const b = K.sea.boat, t = W.t; b.position.y = -.12 + .04 * sin(t * .9); b.rotation.set(.025 * sin(t * .8 + 1), .12 + .03 * sin(t * .3), .04 * sin(t * 1.1)); b.updateMatrixWorld(true); W.hung.rotation.z = .06 * sin(t * 1.3); W.hung.updateMatrixWorld(true); } knob5(W);
    for (const it of W.quest.items) { if (it.got) continue; const m = it.m; if (it.id !== 'upside' && it.id !== 'gallery') m.position.set(it.x, it.y, it.z); it.m.visible = it.id === 'glass' ? true : true; m.updateMatrixWorld(true); } for (const m of W.set7) m.updateMatrixWorld(true);
    // pictures are paint from across the room, and places from close by
    for (const g of [W.G.sea, W.G.snow]) { const m = W.nearest(g.x, g.z), d = hypot(m.x - g.x, m.z - g.z), want = W.doors.roomOf(m.x, m.z) === g.r ? min(1, max(0, (d - 1.5) / 2.6)) : 0; g.paint += (want - g.paint) * (1 - Math.exp(-dt * 4)); }
    // the keeper looks at whoever is there, and has a word when nobody is getting anywhere
    { const k = W.keeper, m = W.nearest(k.x, k.z), d = hypot(m.x - k.x, m.z - k.z), want = d < 6 ? Math.atan2(m.x - k.x, m.z - k.z) : PI + P.KEEPER[2]; k.ry += Math.atan2(sin(want - k.ry), cos(want - k.ry)) * (1 - Math.exp(-dt * 2.5)); W.idle_ = (W.idle_ || 0) + dt; const R = W.doors.roomOf(W.first === W.who ? W.me.x : W.first.kept.me.x, W.first === W.who ? W.me.z : W.first.kept.me.z).id; if (R !== W.roomWas) { W.roomWas = R; W.idle_ = min(W.idle_, 40); } if (W.idle_ > ((W.now?.told ?? -1) < 2 ? 45 : 120) && !W.quest.done && !W.trial?.on && R !== 'hall') { W.idle_ = 0; talk(W, true); } /* three hints, one after another, and then only now and again */ }
    // the bell: heard from the door to take, when the way is asked for and now and then by itself
    if (W.ping > 0 && !(W.pinged > 0)) { W.pinged = 6.2; const q = target(W); if (q) W.sound.play('bell', { x: q.x, y: q.y, z: q.z, near: 7 }); } W.pinged = max(0, (W.pinged || 0) - dt); K.stairs.moved = 0;
    const S = W.sound, id = W.airOf || W.doors.roomOf(W.me.x, W.me.z).id, v = W.air8 || (W.air8 = {}); for (const [n, on] of [['rain', { hall: .55, landing: .30, twins: .12, gallery: .12, corridor: .10, upside: .10, library: .12, stairs: .15, glass: .25 }[id] * (W.rainy ?? 1) || 0], ['leaves', { meadow: .6, garden: .5 }[id] || 0], ['wash', id === 'sea' ? .8 : 0], ['wind', { snow: .5, library: .12, sea: .2 }[id] || 0]]) { v[n] = (v[n] || 0) + (on - (v[n] || 0)) * min(1, dt * 1.6); S.rate(n, v[n]); }
  },
  sounds(W) { const S = W.sound, H = W.K.hall, U = W.K.upside; S.scene({ room: 'room', key: 9, packs: ['doors'], music: 0, air: -2 }); S.loop('rain', 'rain', { k: .55, v: 0 }); S.loop('leaves', 'leaves', { k: .5, v: 0 }); S.loop('wash', 'wash', { k: .8, v: 0 }); S.loop('wind', 'wind', { k: .4, v: 0 }); S.loop('clock', 'clockwork', { x: H.hall.clock.x, y: 2, z: H.hall.clock.z, k: .30, near: 1.3 }); S.loop('fire', 'fire', { x: U.x + 3.6, y: .5, z: U.z - 1, k: .7, near: 1.6 }); S.loop('drips', 'drips', { x: W.K.glass.x, y: 1, z: W.K.glass.z, k: .5, near: 3.5 }); S.sing({ every: 2.4, kinds: ['robin', 'lark', 'finch'], when: () => ['meadow', 'garden'].includes(W.airOf) });
    const deep = { hall: .5, meadow: .7, library: 1, sea: .8, snow: 1, garden: 1, glass: .8, gallery: .4 }, back = { twins: 1, corridor: 1, snow: 1, upside: 1, landing: 1, glass: 1 }; S.song(WALTZ(mood(W, 5), () => !!back[W.airOf], () => deep[W.airOf] ?? .35)); this.air_(W, W.doors.roomOf(W.me.x, W.me.z).id); },
  // ---- the hour and the weather outside: seen in the windows, heard on the roof
  skies: { rain: { name: 'Rain at dusk', help: 'As it was when you came in.', set: { rain: 1, night: .25, morn: 0 } }, night: { name: 'Clear night', help: 'The rain has gone, and the street is asleep.', set: { rain: 0, night: 1, morn: 0 }, look: { fill: [.003, .005, .012], haze: { color: [.002, .003, .009], lamps: .5 } } }, morning: { name: 'Morning after', help: 'First light in the hall windows.', set: { rain: 0, night: 0, morn: 1 }, look: { fill: [.022, .017, .013], haze: { color: [.012, .009, .007], lamps: .45 } } } },
  // (the hall wears whatever hour it is outside; the other rooms have an hour of their own)
  weather(W, v, dt, S) {
    W.rainy = v.rain; W.pane?.value.set(v.rain, v.night, v.morn); const T = W.T, K = W.K?.hall, c = S?.cur, f = .28 * (1 - v.night) + 2.2 * v.morn; if (!T || !K?.r.light) return; if (abs(f - (K.f_ ?? 9)) > .02) { K.f_ = f; K.r.light.dim(1 - .25 * v.morn, f); }
    if (c) { K.r.u.uFill = c.fill; Object.assign(K.r.h, { uHz: c.hz, uHzCol: c.hzCol, uHzSun: c.hzSun, uHzR: c.hzR, uHzOut: c.hzOut, uHzUp: c.hzUp }); if (W.K.meadow?.r.s.uZen) K.r.s = W.K.meadow.r.s; } T.worn = null; T.wear(K.r);
  },
  things: W => [{ name: 'The seven door knobs', help: W.quest.done ? 'All seven are back, and so is the front door.' : 'Each is behind something that only one room can do. Tumbler, in the hall, has hints.', state: W.quest.done ? 'Done' : `${W.quest.got()} of 7`, go: W => { W.app.pause(false); W.ping = 8; } }, { name: 'Out in the morning', help: 'Through the front door, once there is one.', state: W.bits.home ? 'Done' : '' }, { name: 'Every room', help: 'Thirteen, counting what is in the pictures.', state: `${Object.keys(W.bits.seen || {}).filter(k => k !== 'hall').length + 1} of 13` }, { name: 'Paper planes', help: 'There is good paper on the table in the hall. An open door does not stop one.', state: W.bits.plane ? `Best ${W.bits.plane} m` : '' }],
  forget(W) { W.bits = {}; save(W); try { for (const k of ['quest', 'bits', 'trial:breath']) localStorage.removeItem('pw:doors:' + k); } catch { /* nothing was kept */ } },
  menu: W => [{ name: 'Back to the hall', help: 'At your own size, by the stairs.', go: () => { W.app.pause(false); if (W.carry) W.lay(); W.trial?.stop(true); W.feet.k = 1; W.me.grow = 1; W.me.busy = false; W.off(P.START[0], P.START[1], P.START[2]); W.cam.snap(W.me); W.def.air_(W, 'hall'); } }],
  close(W) { W.T?.close(); }
};
