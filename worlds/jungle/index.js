// Jungle temple: a green gorge at dawn, and a stepped temple that has been asleep a very long time.
import { THREE } from '../../engine/world.js';
import { Holds, Foot, Ropes } from '../../engine/play/climb.js';
import { Trial, gatesAt, phantom } from '../../engine/play/trial.js';
import { Turf } from '../../engine/gfx/turf.js';
import { paintMap } from '../../engine/gfx/foliage.js';
import { motes, Sparks } from '../../engine/gfx/weather.js';
import { Geo } from '../../engine/gfx/geo.js';
import '../../engine/audio/shore.js';
import '../../engine/audio/wild.js';
import { MAP, BOUNDS, PATHS, VINES, RIVER, FALL, WELL, LOG, NEST, BOUGH, TB, TC, TD, ROPE, SLIDE, BRIDGE, LEDGE, T, HALL, height, kind, path, river, built, field, fbm, smooth, bridgeY } from './plan.js';
import { look } from './light.js';
import { land, loose } from './land.js';
import { waters } from './water.js';
import { temple } from './temple.js';
import { ways } from './ways.js';
import { trees, undergrowth, Flowers, LEAVES } from './plants.js';
import { life, lifeStep, store } from './life.js';
import { courts, courtStep, forgetCourts } from './courts.js';
import { wake, wakeStep } from './wake.js';
import { HOURS, weather, tinted } from './hours.js';
import { TUNE, phraseNote } from './song.js';
import { hide } from '../../engine/play/cat.js';
import { Way } from '../../engine/play/way.js';
import { Chapter } from './river.js';
import { Ride, whiteWater } from './ride.js';
const { PI, min, max, abs, hypot, sin, cos, floor } = Math, LEAF = [.30, .62, .16], DROP = [.62, .74, .74], EARTH = [.42, .36, .24];

export const world = {
  schemes: ['walk', 'climb', 'swing', 'mirror', 'raft'], people: 13, bounds: BOUNDS, ground: kind, start: [6, 104, PI], env: [6, 15, 60],
  surfaces: ['litter', 'moss', 'cliff', 'trod', 'temple', 'glyph', 'bark', 'frond', 'hedge', 'timber', 'fabric', 'plastic', 'rubber', 'foil', 'card'], leaves: LEAVES,
  skies: HOURS, weather,
  // two can do everything here: each their own hands, vine and mirror, and what they carry
  two: 'free', mine: ['turner', 'fruit', 'fruitThrown', 'sitting', 'sitT', 'rise', 'cd', 'cu', 'slip', 'sp', 'rt', 'still'], guest: { hair: 'curly', top: [.10, .40, .50], trim: [.96, .86, .52], pants: [.30, .25, .18], accent: [.62, .26, .12] },
  join(W) { W.feet = new Foot(W.me, W); W.ride.joins(); }, leave(W) { W.holdFruit?.(false); W.me.busy = false; }, second(W, dt) { if (W.down.on) return; person(W, dt); if (W.show && W.R.pair) { const a = W.R.pair.eyes[0].camera, c = W.R.camera; c.position.copy(a.position); c.quaternion.copy(a.quaternion); c.fov = a.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); } }, see: W => W.see(),
  hero: { body: 'shirt', legs: 'shorts', shoe: 'boot', hair: 'pony', bag: 'backpack', top: [.72, .30, .12], trim: [.95, .78, .42], pants: [.24, .22, .16], accent: [.12, .34, .30] },
  map: { ...MAP, height, cell: 1.3, hres: 320 }, look,
  *build(W) {
    const R = W.R; W.down = new Chapter(W); W.ride = new Ride(W); W.beams = W.look.beams; tinted(W); W.holds = new Holds(); W.pads = []; W.onceSaid = {}; for (const v of VINES) W.holds.vine({ ...v }); W.waterAt = (x, z) => abs(x - WELL.x) < WELL.w && abs(z - WELL.z) < WELL.w ? null : height(x, z) < -.05 ? 0 : null; W.flowAt = (x, z) => { const r = river(x, z), l = hypot(r[4], r[5]) || 1, k = r[0] < 0 ? .55 : 0; return [r[4] / l * k, r[5] / l * k]; };
    yield* land(W); waters(W); yield 'Waking the river'; yield* temple(W); loose(W); yield; yield* ways(W); yield* trees(W); yield* undergrowth(W); W.flowers = new Flowers(W); W.ropes = new Ropes(W); W.grass = new Turf(R, { mask: turfMask(W), height: .20, near: 4400, far: 3500 }); yield;
    W.sparks = new Sparks(R, { count: 130, size: .05, gravity: .6, fade: .8 }); W.bits = new Sparks(R, { count: 90, size: .040, gravity: 5, fade: 1.2, color: LEAF }); W.drops = new Sparks(R, { count: 150, size: .038, gravity: 9.5, fade: 1.1, color: DROP }); W.dust = W.bits; motes(R, { count: 320, size: .006, box: 17, fall: .03, wind: .25, sway: .5, color: [1, .95, .72], alpha: .7, sunK: 1.1 }); motes(R, { count: 26, size: .05, box: 26, fall: .75, wind: .6, sway: .9, shape: 'leaf', color: [.62, .55, .16], alpha: 1, sunK: .5 }); yield 'Waking the birds'; yield* life(W); yield* courts(W); wake(W); topSeat(W); W.onFlower = p => { W.sound.play('flower', { x: p.x, y: p.y, z: p.z, f: phraseNote(p.note + 3) }); W.sparks.burst(p.x, p.y + .5, p.z, 9, .45, [1, .85, .35]); };
    // the cat of this place: where it hides, where it waits for you once it knows you, and a hint for the list
    hide(W, 'jungle', [{ x: -7.6, y: 17.6, z: -11.9, ry: .5, pose: 'sit', tight: true }], { meet: [7.4, 100.6, .3], hint: 'It sits by the great stair of the temple, as if the stone round it had been carved for that.' }); return {};
  },
  first(W) { W.feet = new Foot(W.me, W); W.input.touch && (W.input.touch.keep = true); return W.feet; },
  ready(W) { const R = W.R; W.forest = { update: () => W.see() }; W.see = () => { if (W.down.on) return W.down.see(); const c = R.camera, f = R.focus || c.position, k = R.quality.lod; W.inside.visible = seesIn(c.position); { const p = c.position; W.flies.visible = W.night > .3 || p.y < 21.5 && p.x > -24 && p.x < 24 && p.z > -50 && p.z < 2; } W.grove.update(c, f); W.thicket.update(c, f); W.grass.update(c, W.me); void k; }; W.see(); W.trials = [treetop(W), whiteWater(W)]; W.ride.setup(); W.paths = new Way(W, LINES()); }, via: (W, it) => W.down.on ? null : W.paths.to(W.me, it),
  hello(W) { const n = W.court.count(); W.after(1.2, () => { if (!W.show && !W.trial) W.ui.say(W.awake ? '<b>Morning again.</b> The temple is awake, and the way to its top is open.' : n ? `<b>Morning.</b> ${['', 'One stone face has', 'Two stone faces have', 'Three stone faces have', 'All four faces have'][n]} the sun already.` : '<b>First light.</b> A very old temple is asleep over there. Somebody is drawing it, just on your left.', 6); }); if (n < 4) W.after(8.2, () => { if (!W.trial) W.ping = max(W.ping, 9); }); /* and the way there shows by itself, once */ if (n === 4 && !W.awake) W.after(6, () => W.wakeUp()); },
  forget(W) { W.ride.forget(); forgetCourts(); store('pw:jungle:sat', null); W.trials?.forEach(t => t.forget()); },
  things: W => [{ name: 'Nine songs', state: W.songs.count() === 9 ? 'Done' : `${W.songs.count()} of 9`, help: W.songs.count() === 9 ? 'You know every bird here, and the tune they make between them.' : 'Nine kinds of small bird each know one bar of a tune. Stand still near one and it sings. Choose this to be shown the nearest one you have not heard.', go: () => { W.birdPing = 9; W.ping = 9; } },
    { name: 'Sit at the very top', state: W.sat ? 'Done' : '', help: W.awake ? 'The stair is out. Go up, and sit with your feet over the edge.' : 'There is no way up there yet.' }, ...W.ride.rows()],
  spot(W) { if (W.down.on) return W.ride.next(); if (W.birdPing > 0) { let b = null, d = 1e9; W.songs.birds.forEach((q, i) => { const e = hypot(q.at[0] - W.me.x, q.at[2] - W.me.z); if (!W.songs.got[i] && e < d) { d = e; b = q; } }); if (b) return { x: b.at[0], y: b.at[1], z: b.at[2], up: .6 }; } return W.awake && !W.sat ? { x: 0, y: 35.5, z: T.z + 5, up: 1.4 } : W.ride.mark(); },
  bell(W) { if (W.down.on && W.mover.scheme === 'raft') W.ride.bell(); else W.sound.play('bell'); },
  update(W, dt) {
    W.ride.update(dt); if (W.down.on) { if (W.mover === W.raft && W.input.pressed('jump')) W.ride.jump(); W.down.see(); return W.down.update(dt); }
    const me = W.me, R = W.R, S = W.sound; W.birdPing = max(0, (W.birdPing || 0) - dt); W.flowers.update(dt); W.ropes.update(dt); lifeStep(W, dt); W.beams.begin(); courtStep(W, dt); wakeStep(W, dt); W.beams.end(R.camera); W.sparks.update(dt); W.bits.update(dt); W.drops.update(dt); W.see();
    // the nearest unheard bird takes the way mark while it is asked for
    if (W.quest && !W.quest.was) { W.quest.was = W.quest.nearest; W.quest.nearest = p => W.birdPing > 0 && W.def.spot(W) ? { it: W.def.spot(W), d: 0 } : W.quest.was.call(W.quest, p); }
    person(W, dt);
    // what you hear depends on where you stand
    const inn = me.y < 16 && me.x > -21.5 && me.x < 20.6 && me.z > -47.5 && me.z < -8 && !(me.x > -16 && me.z > -21) ? 1 : 0; W.inn = (W.inn || 0) + (inn - (W.inn || 0)) * min(1, dt * 2); S.rate('insects', (.55 + .35 * (W.night || 0)) * (1 - .8 * (W.raining || 0)) * (1 - W.inn * .9)); S.rate('leaves', .8 * (1 - W.inn)); S.rate('shower', (W.raining || 0) * (1 - W.inn * .7)); S.rate('fall', 1 + .5 * (W.raining || 0)); S.rate('drips', W.inn); if (W.inn > .5 !== !!W.inRoom && !W.who.n) { W.inRoom = W.inn > .5; S.scene({ room: W.inRoom ? 'temple' : 'trees' }); } let rd = 99; for (let i = 0; i < RIVER.length; i += 2) rd = min(rd, hypot(RIVER[i][0] - me.x, RIVER[i][1] - me.z)); S.rate('river', max(0, 1 - rd / 42) * (1 - W.inn)); S.rate('court', max(0, 1 - hypot(me.x + 47, me.z + 18) / 22) * (.35 + .65 * (W.court.flow[1] + W.court.flow[3]) / 2)); S.rate('spray', W.mover === W.feet.slider ? W.slip || 0 : 0, W.slip || 0);
  },
  on(W, what, a) {
    if (W.down.on && W.mover !== W.feet || what === 'aboard') return W.ride.on(what, a); const S = W.sound, me = W.me; if (what === 'grab') { S.play('rustle', { k: .35 + .65 * a.k }); if (a.k > .5 || Math.random() < .5) W.bits.burst(a.x, a.y, a.z, a.k > .5 ? 10 : 3, .45, LEAF); if (a.k < 1) W.input.rumble(.06, .12, 26); if (a.k === 1) { W.cam.glance(me, me.x + sin(me.ry), me.z + cos(me.ry), .12); /* you look at what you hold */ } if (a.k === 1) once(W, 'climb', `<b>You have hold.</b> Push to climb. ${W.input.chip('jump') || 'Jump'} leaps, ${W.input.chip('use') || 'Use'} lets go.`); }
    else if (what === 'catch') { S.play('creak'); S.play('rustle', { k: .8 }); W.bits.burst(a.x, a.y, a.z, 14, .6, LEAF); once(W, 'swing', `<b>Hold on.</b> Keep pushing the way you want to go to swing higher, then ${W.input.chip('jump') || 'jump'} at the top of it.`); }
    else if (what === 'release') { S.play('rush', { k: .5 + .5 * a.k }); S.play('jump', { k: .7 }); } else if (what === 'rush') S.play('rush', { k: .22 + .5 * a.k }); else if (what === 'mantle') { S.play('heave', { k: .8 }); W.bits.burst(a.x, a.y + .05, a.z, 7, .4, EARTH); }
    else if (what === 'splash') { S.play('splash', { k: .35 + a.k }); W.drops.burst(a.x, a.y + .08, a.z, floor(18 + 60 * a.k), .8 + a.k * 1.5, DROP); W.ring(a.x, a.z, .6 + a.k); if (a.k > .5) once(W, 'swim', '<b>Cold, and very clear.</b> Look for roots down the banks, or the shallow shore, to get out.'); } else if (what === 'stroke') { S.play('splash', { k: .10 + .12 * a.k }); W.ring(a.x, a.z, .5); } else if (what === 'surface') S.play('splash', { k: .2 });
    else if (what === 'slip') { if (a.on) { S.play('whoosh', { k: .7 }); W.input.rumble(.3, .3, 120); } else W.slip = 0; } else if (what === 'slide') { W.slip = a.k; if ((W.sp = (W.sp || 0) + a.dt * (10 + a.k * 50)) > 1) { const n = floor(W.sp); W.sp -= n; W.drops.burst(a.x, a.y + .12, a.z, n, .5 + a.k * .9, DROP); } if ((W.rt = (W.rt || 0) - a.dt) < 0) { W.rt = .09; W.input.rumble(.10 + .16 * a.k, .08, 60); } }
    else if (what === 'rescue') { S.play('creak'); S.play('rush', { k: .8 }); S.play('rustle'); W.bits.burst(me.x, me.y + 1.6, me.z, 26, .9, LEAF); once(W, 'rescue', '<b>Caught.</b> A vine swings you back to where you last stood.'); } else if (what === 'land' && a > 5) { W.bits.burst(me.x, me.y + .06, me.z, floor(4 + a), .35 + a * .03, W.space.under === 'stone' ? EARTH : LEAF); } else if (what === 'bump') { W.bits.burst(me.x, me.y + 1, me.z, 6, .5, LEAF); }
  },
  step(W, a) { if (a.kind === 'water') { W.ring(a.x, a.z, .35); W.drops.burst(a.x, a.y + .1, a.z, 4, .4, DROP); } else if (a.k > .8 && a.kind !== 'stone' && a.kind !== 'wood' && Math.random() < .6) W.bits.burst(a.x, a.y + .04, a.z, 2, .30, a.kind === 'grass' ? LEAF : EARTH); },
  sounds(W) { const S = W.sound; S.scene({ room: 'trees', key: 0, packs: ['wild'], music: 4 }); S.loop('insects', 'insects', { k: .55, v: .5 }); S.loop('leaves', 'leaves', { k: .7 }); S.loop('shower', 'rain', { k: .95, v: W.raining || 0 }); S.loop('fall', 'bigfall', { x: FALL.x + 3, y: 4, z: FALL.z, near: 15, k: 1.0 }); S.loop('fall2', 'bigfall', { x: 31, y: 10, z: -88, near: 8, k: .6 }); S.loop('fall3', 'bigfall', { x: -34, y: 10, z: -88, near: 7, k: .5 }); S.loop('river', 'stream', { k: .55, v: 0 }); S.loop('court', 'stream', { k: .8, v: 0 }); S.loop('drips', 'drips', { k: .5, v: 0 }); S.loop('spray', 'spray', { k: .6, v: 0 }); S.sing({ every: 5, kinds: ['whip', 'wren', 'dove', 'thrush'], when: () => W.inn < .4 }); S.song(TUNE(W)); },
  close(W) { W.ride.close(); W.down.close(); if (W.input.touch) W.input.touch.keep = false; }
};
// what is about one person: how far back their camera stands, what they are told, and sitting at the top
function person(W, dt) {
    const me = W.me; W.fruitThrown = max(0, (W.fruitThrown || 0) - dt);
    // the camera stands back a little for climbing, swinging and sliding, without a jump
    const m = W.mover, want = m === W.feet ? W.feet.afloat ? [4.8, 1.1] : [4.6, 1.42] : [m.camera.dist, m.camera.up], c = W.cam; W.cd = (W.cd ?? want[0]) + (want[0] - (W.cd ?? want[0])) * (1 - Math.exp(-dt * 4)); W.cu = (W.cu ?? want[1]) + (want[1] - (W.cu ?? want[1])) * (1 - Math.exp(-dt * 4)); c.dist = W.cd; c.up = W.cu;
    hints(W); if (!W.sat && W.awake && !W.show && me.y > 34.5 && !W.topSaid) { W.topSaid = 1; W.ui.say('<b>Above the leaves.</b> You can see the mist lying in every valley from here.', 6); }
    // (the push that gets you up is not also a step over the edge: let go first, or keep pushing for a while)
    if (W.rise > 0) { W.rise -= dt; if (!W.input.steering || W.rise <= 0) { W.rise = 0; me.busy = false; } }
    if (W.sitting) { me.act = 'bench'; me.speed = 0; Object.assign(me, SEAT, { x: SEAT.x - W.who.n * .95 }); W.sitT = (W.sitT || 0) + dt; if (W.sitT > .6 && (W.input.steering || W.input.pressed('jump'))) { W.sitting = false; W.rise = .9; me.act = ''; me.z -= 1.5; me.y = 35; W.input.eat?.('jump'); } }
}
// every way on foot and by hand: the trodden paths, the long run through the trees (its slide goes one way), into the hall, round both courts, and up the back stair
const LINES = () => { const slide = Object.assign([[27.6, 62.6, TD.y], [19.2, 60.2, 18.6], [8.6, 54.3, 12]], { one: 1 }), n = RUN.findIndex(p => p[0] === 27.6), e = RUN.findIndex(p => p[0] === -69.7); return [...PATHS, [[8, 98.6], [21, 99], ...RUN.slice(0, n + 1)].map(floorY), slide, [[8.6, 54.3, 12], ...RUN.slice(n + 3, e + 1).flatMap(p => p[0] === -5.4 ? [[0, -12.8, 16.5], [0, -14.8, 23], p] : [p]) /* the roots are climbed in the middle */].map(floorY), Object.assign(RUN.slice(e).map(floorY), { one: 1 }), [[-6, 10.6], [-14, 2, 10], [-19, -3.5, 10], [-19, -14, 10], [-19, -29, 10], [-16, -31, 10], [-10, -31, 10], [-3, -33.6, 10], [4, -36, 10], [9.6, -40.1, 10]], [[-3, -33.6, 10], [-8.9, -42.6, 10]], [[-46.4, 1.4], [-57, -.6], [-62, -3], [-66, -5.6], [-70, -9.2]] /* to the raft's landing */, [[-33, -20], [-36.4, -17.6], [-41, -18, 7.05], [-41.2, -23.9, 7.05]], [[-41, -18, 7.05], [-44.4, -14.4, 7.05], [-50.4, -14.4, 7.05], [-50.6, -23.9, 7.05]], [[44, -4], [49, -12], [53, -13]]]; };
const floorY = p => [p[0], p[1], p[2] ?? (abs(p[0] - BRIDGE.x) < 1.5 && p[1] < BRIDGE.z0 + 28 && p[1] > BRIDGE.z0 ? bridgeY(p[1]) : height(p[0], p[1]))];
const once = (W, k, t) => { if (W.onceSaid[k] || W.trial || W.show) return; W.onceSaid[k] = 1; if (store('pw:jungle:told:' + k)) return; store('pw:jungle:told:' + k, '1'); W.ui.say(t, 6); };
// a few words the first time you come to a place
function hints(W) {
  const m = W.me, at = (x, z, r, y) => hypot(m.x - x, m.z - z) < r && (y === undefined || abs(m.y - y) < 3), D = W.court.done; if (W.trial || W.show || W.ui.sayT > 0) return;
  if (at(-19, -4, 5)) once(W, 'door', '<b>The beast\'s mouth.</b> It is dark in there, but not quite dark.'); else if (at(MIDHALL[0], MIDHALL[1], 11, 10) && !D[0]) once(W, 'hall', '<b>The sun comes in through the roof</b> and falls on a bronze mirror. There are two more, and a stone face by the way in with its eyes shut.'); else if (at(-42, -18, 8, 7) && !D[1]) once(W, 'court', '<b>A dry court.</b> Two sluices under the stone face, a drain on the far side, and a mirror at the bottom of the shaft.'); else if (at(-21, -52, 5, 23) && !D[3]) once(W, 'garden', '<b>The hanging garden.</b> Run, jump, and catch the vine. There is another mirror on the ledge by the great fall.'); else if (at(NEST.x, NEST.z, 8, NEST.y) && W.court.stone.state === 'nest') once(W, 'nest', '<b>They have something round and gold up there.</b> And they do whatever you do. Try it: jump, or run about.'); else if (at(0, -10, 6, 16.5)) once(W, 'roots', '<b>The next stair has fallen.</b> The roots over it look strong.');
}
const MIDHALL = [3, -34];
// can the hall be seen from here: from in it, through the beast's mouth, or down through the hole in its roof
const seesIn = p => p.y < 22.5 && p.x > -34 && p.x < 21.5 && p.z > -48 && p.z < -4 || p.z > -8 && p.z < 50 && p.y < 19 && abs(p.x + 19) < 5 + (p.z + 8) * .9 || hypot(p.x - 19.2, p.z + 24.6) < 9;
// where low green grows: thin on the litter, thick on moss and along the paths
const PIX = 416, NONE = [0, 0, 0, 0];
function turfMask(W) { return paintMap(W.R, MAP, PIX, (x, z) => { const p = path(x, z), b = built(x, z); if (p < .9 || b < .1) return NONE; const [s, r] = field(MAP, PIX, x, z); if (r < .7 || s > 1) return NONE; const n = fbm(x * .13 + 5, z * .13, 3); const e = smooth(.9, 1.6, p) * (1 - smooth(3, 7, p)), k = min(1, .20 + .75 * e + smooth(.40, .62, n) * .8); return [k * smooth(.1, .8, b), .12 + .40 * n * (1 - .4 * e), .25 * (1 - n), 0]; }); }

// the seat at the very top, with your feet over the edge
const SEAT = { x: 2.9, y: 34.93, z: -25.08, ry: 0 };
function topSeat(W) { W.sat = !!store('pw:jungle:sat'); W.spots.add({ x: SEAT.x, z: SEAT.z - 1.15, y: 35, r: 1.7, when: () => W.awake && !W.show && !W.sitting && W.mover === W.feet, label: 'Sit on the edge', use: () => { const f = W.feet; f.vx = f.vz = 0; W.sitting = true; W.sitT = 0; W.me.busy = true; W.sound.play('ok'); W.cam.snap(W.me, PI * .12); W.cam.pitch = .18; if (!W.sat) { W.sat = true; store('pw:jungle:sat', '1'); W.ui.say('<b>Nobody has sat here for a very long time.</b> Down there the birds are at it again, and this time the stones hum along.', 8); } } }); }

// ---- the timed run: up the fallen giant, through the treetops, down the slide, over the bridge, up the temple, across the hanging garden and down to the pool
export const RUN = [[27, 96.6], [36.6, 92.8, 15.2], [48.6, 88.2, 18.8], [57.6, 77.2, NEST.y], [60.0, 64.0, 20.6], [57.6, 58.0, TB.y], [44.6, 58.2, TC.y], [36.0, 59.9, TC.y], [27.6, 62.6, TD.y], [19.2, 60.2, 18.6], [8.6, 54.3, 12.0], [4, 48.5], [4, 36.4], [4, 21.8], [1.0, 6.5], [0, -2.0, 13.5], [0, -9.6, 16.5], [-5.4, -15.8, 23], [-15.5, -17.2, 23], [-19.4, -26, 23], [-19.6, -43, 23], [-21.6, -51.9, 23], [-36.4, -53.4, 22.2], [-50.6, -55.8, 21.6], [-64.8, -56, 22], [-69.7, -52.4, 22], [-73.7, -31.2, 3.6]];
function treetop(W) {
  const S = W.space, go = () => { const m = W.me; m.busy = false; W.sitting = false; if (W.mover !== W.feet) W.board(W.feet, true); W.feet.script = null; W.feet.enter(); Object.assign(m, { x: 21.6, z: 98.7, ry: 1.95, speed: 0, act: '', pivot: 0, rx: 0, rz: 0 }); m.y = S.floor(m.x, m.z, height(m.x, m.z) + .5); W.feet.good = []; W.cam.snap(m, m.ry + PI); };
  const ghost = () => { const g = new Geo(2); g.push(0, 1.62, 0).sphere(.125, 12, 9).pop(); g.push(0, 1.18, 0).box(.40, .56, .22, .09).pop(); g.push(0, .80, 0).box(.32, .22, .20, .07).pop(); for (const s of [-1, 1]) { g.tube([[s * .10, .78, 0], [s * .11, .42, s * .14], [s * .11, .04, s * -.10]], .068, 7, { keep: 1 }); g.tube([[s * .22, 1.40, 0], [s * .29, 1.14, s * -.12], [s * .26, .98, s * .10]], .048, 6, { keep: 1 }); } return phantom(W, g.geometry()); };
  return new Trial(W, { id: 'treetop', title: 'Treetop run', words: 'Through the treetops, over the bridge, up the temple, and across the hanging garden to the pool', look: 'gate', gates: gatesAt(RUN.map(([x, z, y]) => [x, z, y ?? (z < 50 && z > 23.5 ? bridgeY(z) : S.floor(x, z, 40))]), [1.6, 1.3, 1.5, 1.5, 1.6, 1.8, 1.9, 1.3, 1.4, 1.5, 1.7, 1.3, 1.2, 1.3, 3.2, 3.2, 3.2, 2.2, 2.0, 2.2, 2.2, 1.7, 2.1, 2.1, 2.2, 1.6, 2.0]), medals: [48, 54, 66], go, body: () => W.me, ghost, foot: true, slack: .8 });
}
void THREE; void LOG; void BOUGH; void TC; void ROPE; void SLIDE; void BRIDGE; void LEDGE; void HALL; void sin; void cos;
