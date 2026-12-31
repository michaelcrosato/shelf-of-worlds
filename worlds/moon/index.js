// Moon base: a long early morning on the Moon. A base that a storm on the sun has put to sleep, a rover, a torch, and the Earth over the hills.
import { moreStep, moreSpots } from './more.js';
import { THREE, wrap } from '../../engine/world.js';
import { Lunar, heavens } from '../../engine/gfx/lunar.js';
import { LAYER } from '../../engine/gfx/geo.js';
import { Sparks } from '../../engine/gfx/weather.js';
import { Geo } from '../../engine/gfx/geo.js';
import { Low } from '../../engine/play/low.js';
import { Car } from '../../engine/play/car.js';
import { Trial, gatesAt, phantom } from '../../engine/play/trial.js';
import '../../engine/audio/suit.js';
import '../../engine/audio/toys.js';
import { Ground, pictures, beyond, tunnels, rocks, rockGeo } from './land.js';
import { lay, moveGround, Beam } from './ground.js';
import { harden } from './solid.js';
import { base } from './base.js';
import { suits, furnish, robot, Rover, roverGeo, wearSuit, SUIT, WHITES } from './kit.js';
import { lamps, indoors } from './lamps.js';
import { Fx, plants, Meters } from './fx.js';
import { Jobs, say, read, write, HOME } from './jobs.js';
import { WIDE, CABIN } from './song.js';
import { Along, along } from '../../engine/play/along.js';
import * as P from './plan.js';
import { hide } from '../../engine/play/cat.js';
import { far } from './pad.js';
import { Launch } from './launch.js';
const { sin, cos, max, min, abs, hypot, atan2, PI, random, round } = Math, ease = (dt, k) => 1 - Math.exp(-dt * k), { TUBE, CAVE, LOCK, HUB, FLOOR, height, land, sm, mix, KICK } = P;
const chip = (W, k) => W.input.chip?.(k) || '', LEAPT = 'pw:moon:leap', PRINTS = 'pw:moon:prints', INDOOR = { dist: 3.1, up: 1.40, side: .36, rest: .12, fov: 60, high: .75 }, SEAT = [-.30, .28, -.10];
const SPEC = { axle: [1.42, -1.42], track: 1.02, r: .43, rest: .40, travel: .33, spring: 7.4, damp: 2.2, bump: 55, mass: [1.9, 1.0, 2.2], cg: .42, roll: .42, push: 4.4, power: 54, air: .0045, tyres: .10, brake: 5.6, back: 5, gears: [40], shift: 0, lock: .56, peak: .20, tail: .74, rear: .52, loose: .5, swing: 2.4 };
// how each kind of ground holds a wheel
const GRIP = { dust: { grip: 2.55, drag: .22, rough: .34, name: 'dust' }, rock: { grip: 2.75, drag: .16, rough: .26, name: 'rock' }, pad: { grip: 3.1, drag: .02, rough: .05, name: 'pad' } };

export const world = {
  schemes: ['walk', 'car', 'seat', 'float', 'hover'], people: 8, bounds: P.BOUNDS, ground: (x, z) => indoors(x, z) ? 'metal' : 'sand', start: P.START, env: [2, 6, 24],
  surfaces: ['regolith', 'breccia', 'glacier', 'hull', 'foil', 'plastic', 'fabric', 'rubber', 'wood', 'concrete', 'card', 'dirt', 'tile', 'panel'], hero: { ...SUIT, ...WHITES, trim: [.85, .36, .07], hair: 'short', bag: '' }, crowd: { light: 'both' }, camera: { walk: { dist: 4.6, up: 1.42, side: .30, rest: .05, fov: 55 },
    car: { dist: 6.2, up: 1.25, side: 0, rest: .15, low: -.10, high: 1.1, fov: 57, wide: 11 } }, map: { ...P.MAP, height: P.height, cell: 4.4, res: 1024 }, theme: { mark: '#ffb347' },
  look: R => { const L = new Lunar(R, { tube: { a: P.TUBE.a, u: [P.TUBE.ux, P.TUBE.uz], from: 52, to: 172, hole: [P.TUBE.light.s, P.TUBE.light.l, P.TUBE.light.w] } }); return { lunar: L, dress: (m, o) => L.dress(m, o), light: 'sun', sky: { zen: [.0006, .0008, .0014], hor: [.0006, .0008, .0014], sun: P.SUNDIR, ambient: 1 }, sunCol: [7.4, 7.15, 6.8], fill: [.004, .005, .009], shadow: { near: 40, far: 330, actors: 30, up: 120, frame: 1 }, far: 3200, near: .15,
    clear: 0, haze: { density: [0, 0, .5, 0], own: { uniforms: {}, glsl: () => 'precision highp float; in vec2 vUv; out vec4 o; void main(){ o=vec4(0.,0.,0.,1.); }' } }, grade: { exposure: .62, contrast: .55, saturation: 1.08, bloomMix: .05, bloomAdd: .035, knee: 1.6, vignette: .5, grain: .014, fringe: .001, lo: [0, .001, .006], hi: [.004, .001, -.004] }, ao: .8 }; },
  // two can play: the second one walks, jumps and rides along in the rover. The jobs are player one's
  two: 'walk', mine: ['zone', 'inLock', 'side', 'flip', 'fillV', 'tor', 'aimY', 'dark', 'flash', 'along', 'seat', 'floats'], only: /rover|wings|loose end|cable|cell|sockets|drill|ice|tank|radio|dish|stick|tea|side|Let go|^Sit|Join|Plug|hose|seedlings|Set them|hatch|aboard|Step out|Plover|lift|^Go up|^Go down/, guest: { ...SUIT, ...WHITES, top: [.93, .47, .13], pants: [.93, .47, .13], trim: [.95, .95, .92], accent: [.10, .38, .80], hair: 'curly', bag: '' },
  join(W) { wearSuit(W.me); W.feet = new Low(W.me, W, { push: 2.8, jet: 1.1, inside: () => W.zone === 'base' }); W.zone = W.as(W.first, () => W.zone); W.flash = W.tor = 0; W.side = W.as(W.first, () => W.side); W.cam.set({ ...W.feet.camera, ...W.def.camera.walk }); zone(W, 0, true); W.along = new Along(W, { on: () => W.rover, group: () => W.rover.body, seat: [.30, .28, -.10], act: 'bench', h: .41, camera: { dist: 6.2, up: 1.25 }, out: () => W.rover.speed < 5 ? { x: W.rover.x + cos(W.rover.ry) * 1.5, z: W.rover.z - sin(W.rover.ry) * 1.5, ry: W.rover.ry } : null, wait: 'Not at this speed.' }); along(W, 3.4); W.ui.say(`<b>Welcome to the moon.</b> ${chip(W, 'jump')} to jump. Hold it, and the pack on your back gives a push.`, 7); W.launch?.joined(W); },
  second(W, dt) { if (W.launch.holds) return; zone(W, dt); torch(W, dt); if (W.feet.jetting) W.fx.jet(dt); },
  see(W) { if (W.launch.away) return; nearby(W); W.floor.see(); if (W.fillV) W.R.U.uFill.value.copy(W.fillV); if (!W.launch.holds) torch(W, 0); },
  *build(W) {
    yield 'Raising the crater wall'; yield* P.raise(); W.tune = () => tune(W); W.lunar = W.look.lunar; W.rubber = LAYER.rubber; W.scatters = []; W.zone = 'out'; W.air = 0; W.film = null; W.lit = { emer: 1, main: 0, green: .3, radio: 0 }; W.want = { main: 0, radio: 0, relay: 0, aerial: 0, heat: 0, pad: 0, green: 0, dish: 0 }; const U = W.R.U, L = n => W.lunar.lamp(n);
      U.uSkyUp.value.set(.030, .042, .075); U.uSkySide.value.set(.020, .024, .034); U.uSkyBack.value.set(.040, .062, .115); L('field').value = L('eyes').value = 1; L('emer').value = 1;
    harden(W.space); yield 'Smoothing the dust'; yield* pictures(W); yield; lay(W); W.ground = new Ground(W); yield* W.ground.build(); beyond(W); yield 'Digging the tunnels'; yield* tunnels(W); yield* rocks(W); yield 'Airing the rooms'; yield* base(W); yield 'Parking the rover'; yield* furnish(W); W.rockShape = rockGeo; far(W); yield; plants(W); yield;
      suits(W); W.beam = new Beam(W); W.bot = robot(W); W.fx = new Fx(W); W.sparks = new Sparks(W.R, { count: 90, size: .03 }); yield 'Changing the bulbs'; yield* lamps(W); yield 'Hanging the Earth'; W.heaven = heavens(W.R, { earth: P.EARTH, size: .142, stars: 1 });
    // the cat of this place: where it hides, where it waits for you once it knows you, and a hint for the list
    hide(W, 'moon', [{ x: -24.72, y: .95, z: 4.12, ry: 1.2, pose: 'sit', tight: true }], { meet: [9.6, 33.4, .3], hint: 'It came up with the spare parts and never left them. Look in the workshop.' });
  },
  ready(W) {
    wearSuit(W.me); W.feet = new Low(W.me, W, { push: 2.8, jet: 1.1, inside: () => W.zone === 'base' }); W.mover = W.feet; W.cam.set({ ...W.feet.camera, ...W.def.camera.walk }); W.cam.pitch = .02; W.cam.snap(W.me); W.view = o => view(W, o); W.meters = new Meters(); drive(W); trial(W); W.jobs = new Jobs(W); extras(W); W.launch = new Launch(W); W.jobs.solar(0); zone(W, 0, true); glow(W, 9);
  },
  hello(W) { const q = W.quest, touch = W.input.device === 'touch'; if (W.jobs.home) return W.ui.say('<b>The base is awake and the kettle is on.</b> Go anywhere you like.', 6); if (q.got()) return W.ui.say(q.done ? '<b>Everything runs again.</b> The radio desk is waiting for you.' : '<b>Welcome back.</b> The next job is marked.', 5);
    W.after(1.2, () => { if (W.live) say(W, 'Ines, far side', 'Hello, Wide Bowl? A storm on the sun has put your lights out. Five things to put right, and only you to do it. Start with the solar wings.', 9); });
      W.after(11, () => { if (W.live && !q.got() && !W.jumped) W.ui.say(touch ? '<b>Jump, and hold the button.</b> The pack on your back gives a push.' : `<b>${chip(W, 'jump')} to jump. Hold it,</b> and the pack on your back gives a push.`, 7); }); W.ping = 9; },
  forget(W) { if (W) W.fresh = true; for (const k of [HOME, LEAPT, PRINTS]) write(k, null); W?.launch?.forget(); if (!W) write('pw:moon:launch', null); },
  before(W, dt) { const c = W.rover, d = hypot(c.x - W.me.x, c.z - W.me.z); if (W.mover !== c && (c.speed > .02 || c.air > 0 || d < 12)) c.drive(dt, { steer: 0, go: 0, brake: 0, hand: 1 }); W.slow = W.jobs?.hand === 'cable' ? .62 : W.jobs?.hand === 'cell' ? .72 : W.jobs?.push ? .45 : 1; W.launch?.before(dt); },
  step(W, a) { if (W.zone !== 'base') { W.sound.play('boot', { k: .5 + .6 * a.k }); W.fx.step(a); } W.roped?.(a); },
  on(W, what, a) { const m = W.me, S = W.sound; W.launch?.heard(what, a); if (what === 'jump') W.jumped = true; else if (what === 'land') { if (W.zone !== 'base') { W.fx.land(m.x, m.y, m.z, a); S.play('touchdown', { k: min(1, a / 3) }); } } else if (what === 'jet') { S.rate('jet', a); if (a) W.input.rumble(.12, .3, 120); } else if (what === 'leapt') leapt(W, a); },
  use(W) { if (W.launch.use()) return; if (W.along && W.mover === W.along) return W.along.hop(); if (W.who.n) return; if (W.film) return; if (W.mover === W.rover) return alight(W); if (W.seat) return stand(W); if (W.jobs.hand === 'cell' || W.jobs.hand === 'ice') { if (W.jobs.hand === 'cell') W.jobs.drop(); } else if (W.jobs.hand === 'cable' || W.jobs.hand === 'stick') W.jobs.drop(); },
  bell(W) { if (W.mover === W.rover) { W.flash = 1.2; W.input.rumble(.1, .4, 120); W.sound.play('click'); if (!W.honked) { W.honked = 1; W.ui.say('<b>No air, no horn.</b> The lamps blink instead.', 3.5); } } },
  far: (d, it) => (it.tag && d > 3 ? it.tag + ', ' : '') + Math.round(d) + ' m',
  via: (W, it) => W.launch.on ? W.launch.via(it) : null,
  lead: W => W.launch.on ? W.launch.lead() : W.jobs.home || W.jobs.work || W.film || W.quest.got() > 1 ? 0 : 14,
  spot: W => W.launch.on ? W.launch.where() : W.jobs.home ? null : W.quest.done ? W.jobs.route({ x: W.desk[0], z: W.desk[1], y: FLOOR, up: 1.9 }) : W.quest.nearest(W.me).it,
  update(W, dt) {
    if (W.launch.away) { W.launch.update(dt); return bars(W); } // up there, nothing down here is asked for
    moveGround(W, dt);
    const { me: m, R } = W, c = W.rover; if (W.mover === c) sit(W); zone(W, dt); W.as(W.of(W.nearest(LOCK.x, LOCK.z0)), () => locks(W, dt)); W.jobs.update(dt); W.rig.place(c); W.fx.rover(c, dt, hypot(c.x - m.x, c.z - m.z) < 90); if (W.feet.jetting) W.fx.jet(dt); W.fx.update(dt); W.sparks.update(dt); moveExtras(W, dt); moreStep(W, dt); if (W.film) W.jobs.reel(dt); glow(W, dt); if (!W.launch.holds) { torch(W, dt); voices(W, dt); } W.launch.update(dt); bars(W);
    nearby(W); void R;
    if (W.seat && (hypot(W.input.move.x, W.input.move.y) > .5 || W.input.pressed('jump'))) stand(W);
  },
  sounds(W) { const S = W.sound; S.scene({ room: 'wide', key: 2, packs: ['suit'], voices: false, music: 1.3 }); S.loop('breath', 'breath', { k: .30 }); S.loop('suit', 'suit', { k: .20 }); S.loop('jet', 'jet', { k: .30 }); S.rate('jet', 0); S.loop('hubs', 'hubs', { k: .20 }); S.rate('hubs', 0, { v: 0, load: 0 }); S.loop('drill', 'drill', { k: .22 }); S.rate('drill', 0, { press: 0, heat: 0 }); S.loop('air', 'air', { k: .35 }); W.song = null; W.tune(); },
  menu: W => [['Jobs done', `${W.quest.got()} of 5`], ['Longest leap', W.leap ? `${W.leap.toFixed(1)} m` : 'Not yet']],
  things: W => [...W.launch.things(), { name: 'Turn the big dish', help: 'From the radio desk, once the whole base is awake. Somebody is waiting to hear from you', state: W.jobs.home ? 'Done' : W.quest.done ? 'Ready' : 'Not yet', go: W.quest.done && !W.jobs.home ? () => { W.ping = 9; W.goal();
    } : null }, { name: 'Longest leap', help: 'Run, jump and hold on. The posts south of the base are a good place to try', state: W.leap ? `${W.leap.toFixed(1)} m` : 'Not yet', go: () => { goto(W, P.LEAP.x, P.LEAP.z, atan2(P.LEAP.dx, P.LEAP.dz));
    } }, { name: 'Call the rover', help: 'It rolls up beside you, wherever you both are', state: W.mover === W.rover ? 'You are in it' : `${round(hypot(W.rover.x - W.me.x, W.rover.z - W.me.z))} m away`, go: W.mover === W.rover ? null : () => call(W) }, { name: 'The bench on the rim', help: 'A long climb, and a place to sit when you get there', state: W.sat ? 'Been there' : 'Not yet' }],
  close(W) { W.launch?.close(); if (!W.fresh) W.fx?.keep(); W.meters?.gone(); }
};

function nearby(W) { const p = W.R.camera.position; W.ground.pick(p); for (const s of W.scatters) s.pick(p); const near = hypot(p.x - 6, p.z + 7) < 75; for (const q of W.inner) q.visible = near; W.plantGroup.visible = near; }

// ---- where you are: indoors, in a tunnel, or out in the open. It changes the camera, the sound, and what your own eyes can see in the shade
function goto(W, x, z, ry) { if (W.mover !== W.feet) W.board(W.feet, true); W.jobs.stop(); if (W.seat) stand(W); W.off(x, z, ry); W.cam.snap(W.me); }
function zone(W, dt, first) {
  const m = W.me, U = W.R.U, inn = m.y < 3.5 && indoors(m.x, m.z), lock = inn && m.z > LOCK.z0 + .1 && abs(m.x) < LOCK.w + .2, b = !inn && P.inBurrow(m.x, m.z), z = inn && (!lock || W.air > .5) ? 'base' : b ? b.id : 'out'; W.inLock = lock; if (z !== W.zone || first) { const was = W.zone; W.zone = z; const h = z === 'base';
    for (const q of [m.helmet, m.pack]) if (q) q.off = h; if (W.mover === W.feet && !W.jobs?.work) view(W); if (!first) { if (h) W.sound.play('snap'); if (!W.who.n) W.tune(); if (z === 'tube' && !W.seen?.tube) { (W.seen ||= {}).tube = 1; W.ui.say('<b>A river of lava ran through here once.</b> It left the pipe behind.', 5);
    } if (z === 'cave' && !W.seen?.cave) { (W.seen ||= {}).cave = 1; W.ui.say('<b>No sunlight has ever been in here.</b>', 4); } } void was; }
  const F = z === 'cave' ? [.175, .215, .265] : z === 'tube' ? [.250, .243, .250] : z === 'base' ? [.012, .010, .010] : [.004, .005, .009], k = ease(dt, 1.6), own = (W.tor || 0) * (z === 'cave' || z === 'tube' ? .20 : z === 'out' ? .12 : 0), v = W.fillV ||= U.uFill.value.clone(); if (first) v.set(...F); else { v.x += (F[0] + own - v.x) * k; v.y += (F[1] + own * .97 - v.y) * k; v.z += (F[2] + own * .92 - v.z) * k; } /* own: what your lamp throws back at you from the walls */ if (!W.who.n) U.uFill.value.copy(v);
}
const view = (W, o) => W.cam.set({ ...W.feet.camera, ...(W.zone === 'base' ? INDOOR : W.zone === 'cave' ? { ...W.def.camera.walk, dist: 3.6, side: .4 } : W.def.camera.walk), ...o });

// ---- the airlock: two pairs of doors, never both open. It runs by itself as you walk through, and comes to meet you like a lift
function locks(W, dt) {
  const m = W.me, S = W.sound, foot = W.mover === W.feet, z = m.z, d = hypot(m.x - LOCK.x, z - 2), inside = foot && W.inLock && z > LOCK.z0 + .42 && z < LOCK.z1 - .42; if (!W.inLock) W.side = indoors(m.x, m.z) && m.y < 3.5 ? 'in' : 'out'; W.side ||= 'out'; const want = inside ? W.flip ?? (W.side === 'out' ? 1 : 0) : W.side === 'in' ? 1 : 0; if (!W.inLock) W.flip = undefined;
  const shut = W.doors.every(q => q.open < .02), at = W.doors.find(q => q.id === (want ? 'in' : 'out')), ready = W.air === want, [out, inn] = W.doors[0].id === 'out' ? W.doors : [W.doors[1], W.doors[0]], threshold = foot && W.inLock && !inside; void at;
  out.want = ready && !want && (inside || foot && d < 4.4 && m.y < 2) || threshold && z > 2 && out.open > .3 ? 1 : 0; inn.want = ready && want && (inside || foot && hypot(m.x, z - LOCK.z0) < 2.7) || threshold && z < 2 && inn.open > .3 ? 1 : 0; if (d > 60) out.want = inn.want = 0;
  if (!ready && shut && (d < 9 || W.air > 0 && W.air < 1)) { if (!W.cycling) { W.cycling = true; if (d < 6) S.play(want ? 'cycle' : 'vent', { k: inside ? 1 : .35 }); if (inside) { W.input.rumble(.1, .25, 900); if (want) W.sound.play('hatch'); } } W.air = max(0, min(1, W.air + (want ? 1 : -1) * dt / (inside ? 1.7 : .7)));
    } else if (ready && W.cycling) { W.cycling = false; if (inside) S.play('ok'); }
  for (const q of W.doors) { const was = q.open; q.open += max(-dt * 2.2, min(dt * 2.2, q.want - q.open)); if (q.want && was < .02 && q.open >= was + .001 && !q.going && d < 8) { q.going = true; S.play('slide', { k: W.zone === 'base' || q.id === 'in' ? 1 : .3 }); } if (q.open === 0 || q.open === 1) q.going = false;
    if (was > .02 && q.open <= .02 && d < 8) S.play('hatch', { k: .7 }); for (const l of q.leaves) l.q.position.x = LOCK.x + l.s * (.47 + .90 * sm(q.open)); q.box.off = q.open > .7; }
  const l = W.lunar.lamp('lock'); l.value = W.cycling ? .5 + .5 * (sin(W.t * 9) > 0 ? 1 : 0) : 1;
}
// ---- lamps come up slowly when their part of the base wakes
function glow(W, dt) {
  const L = n => W.lunar.lamp(n), T = W.want, g = W.lit, to = (n, v, k = 1.1) => { const o = g[n] ?? 0; g[n] = o + (v - o) * ease(dt, k); return g[n]; }, wake = T.main && g.main < .85 && dt < 1 ? (sin(W.t * 31) * sin(W.t * 47) > .1 ? .35 : 1) : 1; L('main').value = to('main', T.main) * wake;
    L('emer').value = to('emer', T.main ? .0 : .62 + .38 * sin(W.t * 1.6), T.main ? 1 : 6); L('green').value = to('green', T.green ? 1 : .30); L('radio').value = to('radio', T.radio); const blink = (W.t % 2.4) < .22 ? 1 : .06; L('relay').value = T.relay ? blink : 0;
    L('aerial').value = T.aerial ? .4 + .6 * ((W.t * 1.3 % 1) < .5) : 0; L('heat').value = to('heat', T.heat); const r = to('pad', T.pad, .8); L('pad').value = r * (W.film || W.party > 0 ? .55 + .45 * sin(W.t * 5) : 1); L('jetlight').value ||= 0;
  W.party = max(0, (W.party || 0) - dt); W.mixLamps([round(g.emer * 12) / 12, g.main * wake, g.green, g.radio]);
}
// ---- the torch: comes on by itself where the sun is not. On the rover it is a pair of headlights
const HV = new THREE.Vector3();
function torch(W, dt) {
  const m = W.me, driving = W.mover === W.rover, c = W.rover, o = driving ? c : m, x = o.x, z = o.z, b = P.inBurrow(x, z), dark = W.zone === 'base' || W.film ? 0 : b && !(b.sky(b.find(x, z).s, b.find(x, z).d)) ? 1 : P.sunAt(x, z, o.y + 1.1) < .35 ? 1 : 0; W.dark = dark; W.flash = max(0, (W.flash || 0) - dt);
    const blink = driving && W.flash > 0, on = blink ? sin(W.flash * 26) > 0 ? 1 : 0 : dark, was = W.tor || 0; W.tor = was + (on - was) * ease(dt, blink ? 30 : on ? 7 : 4); if (on && was < .06 && W.tor >= .06 && W.zone !== 'base') W.sound.play('click');
    if (!W.who.n) W.lunar.lamp('rover').value += ((on && driving ? 1 : .05) - W.lunar.lamp('rover').value) * ease(dt, 8); const k = W.tor; if (k < .01 && !(W.film && W.jobs.flame > .02)) { W.lunar.torch(m, HV.set(0, 0, 1), [1, 1, 1], 0); return; }
  if (W.film && W.jobs.flame > .02) { const p = W.jobs.ship.position; return W.lunar.torch({ x: p.x, y: p.y + .5, z: p.z }, HV.set(0, -1, 0), [1, .86, .62], 9 * W.jobs.flame, .80, .25, .0025); }
  if (driving) { const M = c.body.matrixWorld.elements, s = sin(c.ry + c.steer * .5), q = cos(c.ry + c.steer * .5); W.lunar.torch({ x: M[8] * 1.9 + M[4] * .4 + M[12], y: M[9] * 1.9 + M[5] * .4 + M[13], z: M[10] * 1.9 + M[6] * .4 + M[14] }, HV.set(s, -.05 - sin(c.pitch) * .9, q).normalize(), [1, .95, .84], 9.5 * k, .90, .66, .0042); return; }
  const y = W.cam.yaw + PI, d = max(-1.1, min(1.1, wrap(y - m.ry))), want = m.ry + d; W.aimY = W.aimY === undefined ? want : wrap(W.aimY + wrap(want - W.aimY) * ease(dt, 9)); const pt = max(-.6, min(.5, -W.cam.pitch * .8 + .02));
    W.lunar.torch({ x: m.x + sin(m.ry) * .25, y: m.y + 1.62, z: m.z + cos(m.ry) * .25 }, HV.set(sin(W.aimY) * cos(pt), sin(pt), cos(W.aimY) * cos(pt)), [1, .96, .88], 5.6 * k, .94, .36, .010);
}

// ---- the rover: six soft wheels, no doors, no roof
function drive(W) {
  W.rig = new Rover(W); const home = c => { const [x, z] = [c.x, c.z]; return { x, z, ry: c.ry, y: height(x, z) + 1 }; };
  const c = W.rover = new Car(W.me, W, { x: P.ROVER0[0], z: P.ROVER0[1], ry: P.ROVER0[2], g: 2.45, spec: SPEC, body: W.rig.body, under: (x, z) => GRIP[P.under(x, z)], home, bonnet: [0, .78, .5], pace: c => pace(c), on: (c, what, a, b) => { const S = W.sound, I = W.input;
    if (what === 'land') { const k = min(1, a / 5); if (c.vy < 0) c.vy *= .55; S.play('touchdown', { k: .5 + .5 * k }); I.rumble(.3 + .5 * k, .3, 160); W.cam.shake = min(.6, .15 + k * .5);
    for (const w of c.w) W.fx.grit.burst(w.wx, w.y, w.wz, { n: round(16 * W.fx.k), speed: 1 + a * .7, up: .6 + a * .25, vx: c.vx * .5, vz: c.vz * .5, soft: .14 }); if (b > 1.5 && W.mover === c && !W.trial) W.ui.say(`<b>${b.toFixed(1)} seconds in the air.</b>`, 2.4); } else if (what === 'hit') { S.play('bump', { k: min(1, a / 6) });
    S.play('touchdown', { k: min(.8, a / 8) }); I.rumble(min(.8, a * .1), .3, 120); } else if (what === 'stuck' && W.mover === c) W.ui.say(W.input.device === 'touch' ? 'Stuck? Pull the stick towards you to back up.' : `Stuck? Back up, or press ${chip(W, 'reset')} to be set straight.`, 3); },
    frame: (c, dt) => { const k = !c.on && c.air > .12 ? c.c.brake : 0; if (k > .1) { c.vy -= 3.6 * k * dt; W.hush = (W.hush || 0) + dt * 40 * W.fx.k; while (W.hush > 1) { W.hush--; const s = random() < .5 ? -.7 : .7, x = c.x + cos(c.ry) * s, z = c.z - sin(c.ry) * s;
      W.fx.grit.throw(x, c.y + .35, z, c.vx + (random() - .5), c.vy + 3 + random() * 2, c.vz + (random() - .5), { size: .03 + .03 * random(), c: [1.1, 1.25, 1.5], soft: true, a: .5 }); } } W.sound.rate('jet', k > .1 ? .6 : 0); if (!c.on && c.air > .7 && !W.toldAir && !W.trial) { W.toldAir = 1;
      W.ui.say(W.input.device === 'touch' ? '<b>Off the ground.</b> Hold the brake up here, and the gas jets push you down.' : `<b>Off the ground.</b> Hold ${chip(W, 'brake')} up here, and the gas jets push you down.`, 5); } },
    enter: () => { const n = W.rode = (W.rode || 0) + 1; W.sound.play('snap'); if (n === 1) W.after(.1,
      () => W.ui.say(W.input.device === 'touch' ? '<b>Push the way you want to go.</b> Hold the round button to slide.' : `<b>${chip(W, 'go')} to go, ${chip(W, 'brake')} to stop.</b> It is light and the dust is soft, so turn early.`, 6)); }, leave: () => { const m = W.me; m.act = ''; m.size = 1; m.steer = 0; W.sound.play('snap');
      W.sound.rate('hubs', 0, { v: 0, load: 0 }); W.sound.rate('jet', 0); } });
  c.act = 'rally'; c.solid = W.space.mover(Object.defineProperties({ hw: 1.05, hd: 1.85, cam: false }, { x: { get: () => c.x }, z: { get: () => c.z }, c: { get: () => cos(c.ry) }, s: { get: () => sin(c.ry) }, y0: { get: () => c.y - 1 }, y1: { get: () => c.y + .5 } })); W.me.self = true;
  W.spots.add({ at: c, r: 2.7, tall: 4, label: 'Drive the rover', when: () => !(W.launch?.on && (W.launch.v.n === 3 || W.launch.case.at === 'hand')) && W.mover === W.feet && !W.me.busy && W.jobs && W.jobs.hand !== 'cable' && W.jobs.hand !== 'cell' && W.zone !== 'base' && !(W.jobs.rack.includes(null) && W.jobs.loose.some(o => hypot(o.x - W.me.x, o.z - W.me.z) < 1.7)) /* a fuel cell at your feet goes first */, use: () => { if (W.jobs.hand === 'stick') W.jobs.drop(true); W.board(c, true); W.cam.snap({ ...W.me, x: c.x, y: c.y, z: c.z }, wrap(c.ry + PI)); c.fresh = true; } });
}
// it comes when it is called: to the nearest clear, fairly level place, never indoors or into a wall
function call(W) { const c = W.rover, m = W.me; if (W.zone === 'base') return W.ui.say('<b>It does not fit through the door.</b> Go outside and call it there.', 4);
  for (let d = 4; d < 16; d += 2) for (let i = 0; i < 12; i++) { const a = m.ry + .9 + i * .524, x = m.x + sin(a) * d, z = m.z + cos(a) * d, p = { x, z, self: c.solid }, y = W.space.floor(x, z, m.y + 1), e = 1.6, k = max(abs(W.space.floor(x + e, z, m.y + 1) - y), abs(W.space.floor(x, z + e, m.y + 1) - y));
  if (abs(y - m.y) > 2.5 || k > 1 || indoors(x, z, 3) || W.space.push(p, 2.1, y, 1.6, .3) > 0) continue; c.put(x, z, wrap(a + PI / 2), y + 1); c.vy = 0; W.sound.play('ok'); W.fx.grit.burst(x, y, z, { n: 26, speed: 1.6 }); return; } W.ui.say('There is no room for it here. Try somewhere more open.', 3); }
// a thumb drives easier when it eases off before the walls of the tube
const pace = c => { const b = TUBE.near(c.x, c.z) && TUBE.find(c.x, c.z); return b && b.s > -20 && b.s < TUBE.len + 10 ? 13 : 17; };
function sit(W) { const m = W.me, M = W.rover.body.matrixWorld.elements, s = SEAT, c = W.rover; m.x = M[0] * s[0] + M[4] * s[1] + M[8] * s[2] + M[12]; m.y = M[1] * s[0] + M[5] * s[1] + M[9] * s[2] + M[13] - .41; m.z = M[2] * s[0] + M[6] * s[1] + M[10] * s[2] + M[14]; m.ry = c.ry; m.rx = c.pitch; m.rz = c.roll;
  m.steer = c.c.steer; m.act = 'rally'; m.speed = 0; m.air = 0; m.size = .93; W.sound.rate('hubs', .25 + min(1, c.speed / 12) * .75, { v: min(1, abs(c.v) / 17), load: c.c.go * (c.on ? 1 : .3) }); }
function alight(W) { const c = W.rover, m = W.me; if (c.speed > 5) { c.c.go = 0; } for (const s of [-1, 1, -1.3, 1.3]) { const p = { x: c.x + cos(c.ry) * s * 1.75, z: c.z - sin(c.ry) * s * 1.75 }, x = p.x, z = p.z; W.space.push(p, .32, c.y - .4); if (hypot(p.x - x, p.z - z) < .4 || abs(s) > 1.2) { m.size = 1;
  W.off(p.x, p.z, c.ry); W.feet.vx = c.vx * .4; W.feet.vz = c.vz * .4; W.cam.y = m.y; return; } } }

// ---- the timed run: through the lava tube, out by the low pass, and home over two jumps
function trial(W) {
  const T = P.TRACK, a = Math.atan2(T[1][0] - T[0][0], T[1][1] - T[0][1]), pts = T.slice(1), mid = [TUBE.at(24), TUBE.at(70), TUBE.at(120), TUBE.at(166)], L = [...pts.slice(0, 3), ...mid, ...pts.slice(5)].map(([x, z]) => [x, z, height(x, z)]); W.gates = gatesAt(L, L.map((_, i) => i > 2 && i < 7 ? 5 : i === 7 ? 9 : 7)); const F = W.gates.at(-1); F.ry = a;
  W.trials = [new Trial(W, { id: 'round', title: 'Round the crater', words: 'By rover through the lava tube, out by the low pass and home over two big jumps', look: 'gate', gates: W.gates, medals: [77, 86, 104], body: () => W.rover, ghost: () => phantom(W, roverGeo().geometry()), go: () => { W.jobs.stop(); if (W.seat) stand(W);
    if (W.jobs.hand && W.jobs.hand !== 'ice') W.jobs.drop(); const c = W.rover, s = 7; if (W.mover !== c) W.board(c, true); c.put(T[0][0] - sin(a) * s, T[0][1] - cos(a) * s, a); c.fresh = true; W.cam.snap({ ...W.me, x: c.x, y: c.y, z: c.z }, wrap(a + PI)); }, begin: () => { W.fx.prints.lift(W.rover.w[2]); W.fx.prints.lift(W.rover.w[3]); } })];
}

// ---- small things: a bell, a ball, a stick, seats, a robot, and how far you can leap
function leapt(W, d) { if (W.zone === 'base') return; W.tell('leap', d); const best = W.leap || 0; if (d > best) { W.leap = round(d * 10) / 10; write(LEAPT, W.leap); if (d > 9 && best) { W.ui.say(`<b>${d.toFixed(1)} metres.</b> Your longest leap yet.`, 3); W.sound.play('take'); } } const L = P.LEAP;
  if (hypot(W.me.x - L.x, W.me.z - L.z) < 45 && d > 6 && d <= best) W.ui.say(`<b>${d.toFixed(1)} metres.</b> Your best is ${best.toFixed(1)}.`, 2.6); }
function stand(W) { const m = W.me, s = W.seat; if (!s) return; W.seat = null; m.busy = false; m.act = ''; m.seat = undefined; m.x = s.out[0]; m.z = s.out[1]; m.y = W.space.floor(m.x, m.z, m.y + .6); view(W); }
function extras(W) {
  const S = W.spots, m = W.me, foot = () => W.mover === W.feet && !m.busy; W.leap = read(LEAPT) || 0; const sitOn = (x, z, ry, seat, words, cam, done) => S.add({ x, z, r: 1.5, label: words, when: () => foot() && !W.jobs.hand, use: () => { W.seat = { out: [x + sin(ry) * .75, z + cos(ry) * .75] }; m.x = x; m.z = z;
    m.y = W.space.floor(W.seat.out[0], W.seat.out[1], m.y + .5); m.ry = ry; m.busy = true; m.act = 'sit'; m.seat = seat; W.feet.vx = W.feet.vz = 0; view(W, cam); done?.(); } });
  sitOn(W.bench[0], W.bench[1], W.bench[2], .50, 'Sit down', { dist: 5.2, up: 1.5, side: .9, rest: .06 }, () => { if (!W.sat) { W.sat = 1; W.after(1.5, () => W.ui.say('<b>All the way up here, and nobody has moved the bench.</b> Everyone you have ever met is on that blue ball.', 7)); } });
    sitOn(W.seatAt[0], W.seatAt[1], W.seatAt[2], .50, 'Sit by the window', { dist: 3.4, up: 1.3, side: .7, rest: .06 }); W.stools.forEach(([x, z, ry], i) => { if (i === 0 || i === 2) sitOn(x, z, ry, .53, 'Sit down', { ...INDOOR }); });
  // the bell on the small lander: a bell with no air round it
  { const p = W.bell.position; W.ring = 0; S.add({ x: p.x, z: p.z, r: 1.9, tall: 5, label: 'Ring the bell', when: foot, use: () => { W.ring = 1; W.sound.play('boot', { k: .5 }); W.input.rumble(.2, .5, 80); W.bells = (W.bells || 0) + 1;
    W.ui.say(W.bells === 1 ? '<b>It swings, and there is no sound at all.</b> You feel it a little, through your glove.' : ['<b>Still nothing.</b> It is very sure of itself, though.', '<b>Somewhere, a bell is not ringing.</b>'][W.bells % 2], 4.5); } }); }
  // a stick to write with
  const g = W.stickAt = { x: 11.5, z: 33 }; { W.crowd.thing('stick', toGeo(W, .016, 1.15), W.mat({ light: 'both' }), 2); W.stick = W.add(toGeo(W, .016, 1.15), { light: 'both', actor: true }); W.stick.position.set(g.x, land(g.x, g.z) - .12, g.z); W.stick.rotation.set(.18, 0, .12); }
  S.add({ at: g, r: 1.7, label: 'Take the stick', when: () => foot() && !W.jobs.hand, use: () => { W.jobs.hand = 'stick'; W.stick.visible = false; m.items.push({ thing: 'stick', bone: 'handR', at: [0, -.95, .28], turn: [.30, 0, 0] }); W.sound.play('take'); W.pen = {}; W.ui.say(`<b>Walk, and it draws behind you.</b> There is no wind here. Whatever you write stays.`, 6); } });
  moreSpots(W, foot);
  // a slow ball in the hub
  { const b = W.ball = { x: 1.9, y: FLOOR + .2, z: -10, vx: 0, vy: 0, vz: 0, r: .19 }; b.m = W.add(ballGeo(b.r), { light: 'both', actor: true, cast: true }); }
  S.add({ x: W.kettle?.[0] ?? 2.8, z: W.kettle?.[1] ?? -12.6, r: 1.6, label: 'Make tea', when: foot, use: () => { m.busy = true; m.act = 'work'; W.sound.play('water');
    W.after(1.4, () => { m.act = ''; m.busy = false; W.sound.play('ok'); W.ui.say(['<b>Hot and only slightly dusty.</b>', '<b>It pours in slow motion,</b> and lands in the cup anyway.', '<b>Mint, from the greenhouse.</b>'][(W.teas = (W.teas || 0) + 1) % 3], 4); }); } });
  S.add({ at: W.bot, r: 1.4, label: 'Pat the robot', when: foot, use: () => { W.bot.wait = 2.6; W.bot.spin = 1; W.sound.play('chirp', { x: W.bot.x, z: W.bot.z }); W.input.rumble(.1, .3, 90); if (!W.patted) { W.patted = 1; W.ui.say('<b>It hums, waters your boot, and rolls on.</b>', 4); } } });
  S.add({ x: LOCK.x, z: 2, r: 1.0, label: () => W.side === 'out' ? 'Go back outside' : 'Go back inside', when: () => foot() && W.inLock && W.air === (W.side === 'out' ? 1 : 0) && W.flip === undefined, use: () => { W.flip = W.side === 'out' ? 0 : 1; } });
  // two feet inside the rope round the old probe earns a kind word, once in a while
  W.roped = a => { const p = P.PROBE, d = hypot(a.x - p.x, a.z - p.z); if (d < W.ropeR - .2 && !(W.t - (W.ropeT ?? -99) < 40)) { W.ropeT = W.t; say(W, 'Ines, far side', 'Careful by the old probe. Those are the first footprints anybody ever left here. Stay outside the rope if you can.', 7); } };
  const L = P.LEAP; posts(W, L);
}
const toGeo = (W, r, h) => { const g = new Geo(2); g.set({ l: 'wood', c: [.62, .46, .28], u: 1 }); g.tube([[0, 0, 0], [.02, h * .5, .01], [0, h, 0]], r, 6, { keep: 1 }); return g.geometry(); }, ballGeo = r => { const g = new Geo(3);
  for (let i = 0; i < 6; i++) { g.set({ l: 'plastic', c: i & 1 ? [.95, .93, .88] : [.92, .34, .08], r: .1 }); g.surf((u, v) => { const a = (i + u) / 6 * 2 * PI, b = PI * v; return [sin(b) * cos(a) * r, cos(b) * r, -sin(b) * sin(a) * r]; }, 4, 12, { size: [.5, 1] }); } return g; };
function posts(W, L) { const g = new Geo(3); for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) { const d = i * 5, x = L.x + L.dx * d + L.dz * s * 2.6, z = L.z + L.dz * d - L.dx * s * 2.6, y = land(x, z); g.push(x, y, z); g.set({ l: 'plastic', c: i ? [.82, .82, .80] : [.90, .42, .06] });
  g.lathe([[.03, -.2], [.028, .55 + .06 * i], [.001, .57 + .06 * i]], 7, { keep: 1 }); g.set({ l: 'plastic', c: [.90, .42, .06] }); for (let k = 0; k < i; k++) g.push(0, .16 + k * .08, 0).lathe([[.0301, 0], [.034, .005], [.034, .035], [.0301, .04]], 7, { keep: 1 }).pop(); g.pop(); } W.add(g, { light: 'both', cells: [60, 60] }); }
function moveExtras(W, dt) {
  const m = W.me, b = W.ball, t = W.t; W.mobile.rotation.y = t * .16; W.ring *= Math.exp(-dt * .55); W.bell.rotation.x = sin(t * 5.2) * .55 * W.ring; if (W.jobs.hand === 'stick') { const x = m.x + sin(m.ry) * .62 + cos(m.ry) * -.2, z = m.z + cos(m.ry) * .62 - sin(m.ry) * -.2;
    if (m.y - W.space.height(m.x, m.z) < .3 && W.zone === 'out') W.fx.prints.line(W.pen, x, z, .055, 2, 1, .16); else W.fx.prints.lift(W.pen); } if (W.jobs.hand !== 'stick' && !W.stick.visible) { W.stick.visible = true; W.stickAt.x = m.x + sin(m.ry) * .7; W.stickAt.z = m.z + cos(m.ry) * .7;
    W.stick.position.set(W.stickAt.x, W.space.floor(W.stickAt.x, W.stickAt.z, m.y + .5) - .12, W.stickAt.z); }
  // the ball: falls slowly, bounces high, and you can walk into it
  if (hypot(b.x - m.x, b.z - m.z) < 30) { b.vy -= 1.7 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const dx = b.x - m.x, dz = b.z - m.z, d = hypot(dx, dz); if (d < b.r + .3 && b.y < m.y + 1.7 && b.y > m.y - .2 && W.mover === W.feet && !m.busy) { const k = max(.6, m.speed); b.vx = dx / d * k * 1.25;
    b.vz = dz / d * k * 1.25; b.vy = max(b.vy, 1.2 + k * .4); b.x = m.x + dx / d * (b.r + .31); b.z = m.z + dz / d * (b.r + .31); W.sound.play('boing', { x: b.x, z: b.z }); W.input.rumble(.05, .2, 50); } const f = FLOOR + b.r;
    if (b.y < f) { b.y = f; if (b.vy < -.25) { if (b.vy < -.7) W.sound.play('boing', { x: b.x, z: b.z, k: min(1, -b.vy / 3) }); b.vy *= -.80; b.vx *= .96; b.vz *= .96; } else b.vy = 0; } const roll = Math.exp(-dt * (b.y < f + .01 ? .8 : .05)); b.vx *= roll; b.vz *= roll; const q = b.q ||= { x: 0, z: 0 }; q.x = b.x; q.z = b.z;
    if (W.space.push(q, b.r, b.y - .2, .4, .1) > 0) { const S = W.space, vn = b.vx * S.nx + b.vz * S.nz; if (vn < 0) { b.vx -= 1.8 * vn * S.nx; b.vz -= 1.8 * vn * S.nz; } b.x = q.x; b.z = q.z; } if (hypot(b.x - HUB.x, b.z - HUB.z) > 7) { b.x += (HUB.x - b.x) * dt; b.z += (HUB.z - b.z) * dt; b.vx *= -.5; b.vz *= -.5;
    } b.m.position.set(b.x, b.y, b.z); b.m.rotation.z -= b.vx * dt / b.r * .6; b.m.rotation.x += b.vz * dt / b.r * .6; }
  // the robot rolls up and down between the beds with its can
  const r = W.bot, busy = W.want.green, A = r.stops ||= [[13, -7], [17.5, -7], [22, -7], [25.4, -7]]; r.wait = max(0, r.wait - dt); if (r.spin > 0) { r.spin -= dt * .8; r.ry += dt * 7.8; } else if (busy && r.wait <= 0) { const [x, z] = A[r.i], dx = x - r.x, dz = z - r.z, d = hypot(dx, dz);
    if (hypot(m.x - r.x, m.z - r.z) < .8) r.wait = .4; else if (d < .1) { r.i = (r.i + 1 + (random() * 2 | 0)) % A.length; r.wait = 3.4; r.pour = random() < .5 ? 1 : -1; if (hypot(m.x - r.x, m.z - r.z) < 14) W.sound.play('water', { x: r.x, z: r.z, k: .6 }); } else { r.ry += wrap(atan2(dx, dz) - r.ry) * ease(dt, 5);
    if (abs(wrap(atan2(dx, dz) - r.ry)) < .4) { r.x += dx / d * min(d, dt * .8); r.z += dz / d * min(d, dt * .8); } } } else if (r.wait > 0 && r.pour && busy) r.ry += wrap((r.pour > 0 ? 0 : PI) - r.ry) * ease(dt, 4); r.a.position.set(r.x, FLOOR + .01 * abs(sin(t * 6)), r.z); r.a.rotation.y = r.ry; r.arm.rotation.x = busy ? .1 + (r.wait > .4 && r.pour ? .5 : 0) : .35;
}
// ---- what you hear: breath that quickens when you run, and music that knows where you are
function voices(W, dt) { const S = W.sound, m = W.me, base2 = W.zone === 'base'; W.puffed = max(0, min(1, (W.puffed || 0) + (W.mover === W.feet && m.speed > 3.5 ? dt * .10 : -dt * .07))); S.rate('breath', base2 ? 0 : .55 + .45 * W.puffed, { rate: .20 + .24 * W.puffed, k: .55 + .45 * W.puffed }); S.rate('suit', base2 ? 0 : 1);
  S.rate('air', base2 ? .5 + .5 * W.lit.main : 0); if (!base2 && W.puffed > .55 && (W.beat = (W.beat || 0) - dt) < 0) { W.beat = 1 / (1.2 + W.puffed); S.play('heart', { k: .25 + .45 * W.puffed }); } }
const tune = W => { if (W.launch?.on && W.launch.mode) return; const on = W.zone === 'base' && W.want.aerial ? 'cabin' : W.zone === 'base' ? 'hush' : 'wide'; if (W.songOn === on) return; W.songOn = on; if (on === 'cabin') { W.sound.scene({ room: 'cabin', steps: 1 }); W.sound.song(CABIN(W.speaker), { k: .65 }); } else { W.sound.scene({ room: 'wide', steps: 0 }); W.sound.song(WIDE(() => Math.max(W.trial?.on ? .8 : 0, W.quest ? W.quest.got() / 5 : 0, W.sound.heat(14) * .7)), { k: on === 'hush' ? .4 : 1 }); } };
// ---- bars low on the screen, only while they mean something
function bars(W) { const J = W.jobs, F = W.feet, r = []; if (W.launch.bars(r)) return W.meters.show(r); if (J.work === 'sun') r.push(['Sunlight', J.light, J.light > .8 ? '#7dffaa' : '#ffb347']); else if (J.work === 'ice') r.push(['Heat', J.hot, J.hot > .8 ? '#ff5a3c' : '#ffb347', [.38, .80]], ['Depth', J.depth, '#7fd4ff']);
  else if (W.mover === W.rover && J.rack.some(o => o)) r.push(['Tilt', J.load, J.load > .7 ? '#ff5a3c' : '#7dffaa']); else if (W.mover === F && !W.film && W.zone !== 'base' && (F.jetting || F.leap && F.fuel < .99 && !F.ground)) r.push(['Jet', F.fuel, '#7fd4ff']); W.meters.show(r); }
void mix; void KICK; void CAVE;
