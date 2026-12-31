// Reef dive: a sunlit lagoon, a coral wall, and what lies drowned at the foot of it.
import { spill, stones, dwellers, dwellersStep } from './more.js';
import { THREE } from '../../engine/world.js';
import { Under, Bubbles, plankton } from '../../engine/gfx/under.js';
import { Sea } from '../../engine/gfx/water.js';
import { Geo, LAYER } from '../../engine/gfx/geo.js';
import { paintMap } from '../../engine/gfx/foliage.js';
import { Sparks } from '../../engine/gfx/weather.js';
import { Swim } from '../../engine/play/move.js';
import { MAP, BOUNDS, SHIP, BOAT, CLAM, PLAZA, POSTS, BLOCKS, LUMPS, caveD, height, field, current, bed, n2, sm } from './plan.js';
import { reefRock } from './rock.js';
import { clamGeo } from './coral.js';
import { corals } from './garden.js';
import { ruins, wreck, shore } from './ruins.js';
import { ship } from './ship.js';
import { blue, blueStep } from './blue.js';
import { ride, rideStep } from './ride.js';
import { log, logPage, logCount, LIFE, openLens, forgetLog } from './log.js';
import { life, lifeStep, lifeSee } from './life.js';
import '../../engine/audio/shore.js';
import { dives, deepStep, deepHands, deepOn, deepTrial, deepRow, forgetDeep, aboard, target } from './dives.js';
import { deepLog, deepPage, deepCount, DEEP as BELOW } from './deeplog.js';
import { story, storyStep, reach, sayHello, stored, chest, chestWas, hear, SONG } from './story.js';
import { hide } from '../../engine/play/cat.js';
const { PI, max, min, abs, hypot, sin, cos, exp } = Math;

export const world = {
  schemes: ['swim', 'lens', 'sub', 'mate'], people: 6, bounds: BOUNDS, ground: () => 'sand', start: [3.4, 37.4, 2.62, -3.7], env: [4, 4, 44],
  surfaces: ['sand', 'coral', 'reef', 'rock', 'gravel', 'roman', 'wood', 'fabric', 'plastic', 'rubber', 'panel', 'tile', 'bark', 'scales', 'clapboard', 'timber', 'card'],
  leaves: [['fan', [1, 1, 1]], 'kelp', ['plume', [1, 1, 1]], ['reed', [.30, .46, .16], true], ['fern', [.30, .42, .12]]],
  hero: { body: 'wetsuit', shoe: 'fin', hair: 'short', hat: 'mask', bag: '', gloves: true, top: [.08, .46, .42], trim: [1.0, .45, .20], pants: [.05, .07, .12], accent: [1.05, .55, .10] },
  map: { ...MAP, height, cell: 1.0 },
  look: R => { const sea = new Under(R, { up: [.030, .37, .56], down: [.004, .050, .150], loss: [.046, .0205, .0165], sink: [.030, .0175, .0085], dim: .038, night: [42, 90, .014] }); return { sea, dress: (m, o) => sea.dress(m, o), sky: { zen: [.075, .24, .66], hor: [.46, .68, .92], gnd: [.30, .52, .58], glow: [.55, .46, .32], disk: [70, 64, 52], sun: [.34, .82, -.46], k: [3.2, 8, 5, 9], clouds: { cover: .36, tall: 1.2, thick: 1, lit: [2.7, 2.6, 2.4], dark: [.66, .78, .94], seed: 11.3, drift: .0004 } }, sunCol: [3.1, 2.8, 2.3], fill: [.05, .10, .13], wind: [.7, .4, .34, 0], shadow: { near: 24, far: 92, actors: 20, up: 60, at: [0, 0, -10] }, far: 600, clear: 0x0a3c50, haze: sea.haze({}), grade: { exposure: .72, contrast: .40, saturation: 1.12, bloomMix: .08, bloomAdd: .05, knee: .9, vignette: .5, grain: .012, fringe: .003, lo: [-.004, .002, .010], hi: [.006, .004, -.004] }, ao: .7 }; },
  // two can dive: stones, chest and all. The camera, the turtle and the current are player one's
  two: 'walk', mine: ['puffT', 'swim', 'lift', 'breath', 'puff', 'pt', 'tr', 'ringT', 'seen'], only: /turtle|Let go|Climb into|boat keeper about/, guest: { top: [.90, .42, .10], trim: [.10, .60, .70], pants: [.10, .07, .05], accent: [.15, .75, .85] },
  join(W) { W.swim = W.feet = new Swim(W.me, W, { field, top: (x, z) => W.sea.at(x, z)[0] }); W.lift = 0; W.me.y = W.first.kept.me.y; W.ui.say('<b>Welcome to the reef.</b> Look where you want to go and swim.', 5); if (W.dive.on) { W.board(W.copilot, true); W.ui.say('<b>Welcome aboard Pudding.</b> The lamps follow your eyes, and the arm is yours.', 6); } },
  second(W, dt) { if (aboard(W)) return deepHands(W); eyes(W, dt); reach(W); breathe(W, dt); },
  *build(W) {
    POSTS.length = BLOCKS.length = 0; LUMPS.clear(); const R = W.R, U = W.under = W.look.sea; W.space.height = height; W.current = current;
    W.sea = new Sea(R, { y: 0, height: .085, len: 10, dir: .7, deep: [.010, .10, .13], shallow: [.10, .42, .38], clear: 8, far: 520, chop: .75, foam: .5, depth: height }); U.open(W.sea); yield 'Filling the sea';
    const g = new Geo(1), [x0, zz] = MAP.org, [w, dd] = MAP.size, fine = R.qualityId === 'high' || R.qualityId === 'ultra' || R.qualityId === 'finest'; g.set({ l: 'sand', c: [.92, .90, .85] }); for (const [z0, d, st, low] of [[-76, dd + zz + 76, fine ? .95 : 1.2, 0], [zz, -75 - zz, fine ? 1.6 : 2.0, .06]]) g.surf((u, v) => { const x = x0 + w * u, z = z0 + d * (1 - v); return [x, height(x, z) - low, z]; }, Math.ceil(w / st), Math.ceil(d / st), { both: false, col: (u, v) => { const k = .90 + .22 * n2(u * 40, v * 40); return [k, k * .99, k * .96, 1]; } }); yield; const splat = paintMap(R, W.map, 384, bed); const bedded = W.add(g, { cells: [40, 40], rims: 1, ground: true, dens: 0, terrain: { splat, tile: [.24, .34, .2, .32], lays: [LAYER.sand, LAYER.coral, LAYER.rock, LAYER.gravel] } }); yield 'Raising the reef';
    yield* reefRock(W); stones(W); yield 'Laying the old stones'; yield* ruins(W); yield; W.hold = wreck(W); yield; shore(W); const far = W.farOnes = bedded.filter(m => { m.geometry.computeBoundingSphere(); return m.geometry.boundingSphere.center.z < -88; }), put = W.add; /* what lies out past the ruins is not drawn from the far side of the reef */ W.add = (g, o) => { const m = put.call(W, g, o); for (const q of [].concat(m)) { q.geometry.computeBoundingSphere(); q.userData.lone = !!o?.parent; far.push(q); } return m; }; yield* ship(W); spill(W); W.add = put; yield 'Growing the corals'; yield* corals(W); dwellers(W); yield 'Waking the fish'; life(W); W.add = (g, o) => { const m = put.call(W, g, o); m.geometry.computeBoundingSphere(); far.push(m); return m; }; yield* blue(W); W.add = put;
    W.bubbles = new Bubbles(R, { count: 90, low: .7, top: (x, z) => W.sea.at(x, z)[0] }); plankton(R, U, { count: 420 }); W.motes = plankton(R, U, { count: 520, box: 24, size: .045, glow: 2.6, rise: 1, at: [PLAZA.x, PLAZA.y, PLAZA.z], on: 0 }); W.motes.on(0); W.sparks = new Sparks(R, { count: 110, size: .05, gravity: .5, fade: .8 }); W.drops = new Sparks(R, { count: 90, size: .035, gravity: 9, fade: 1.1 }); W.add(clamGeo(.50).scale(1.75, 1.75, 1.75).rotateY(.7).translate(CLAM[0], height(...CLAM) - .06, CLAM[1]), { bump: 1.2 }); W.caveLamps = [[-22.6, -14.6, -8.0, [.20, .95, .85]], [-24.8, -15.0, -13.5, [.35, .5, 1.3]], [-20.2, -10.8, -11.2, [1.1, .35, .85]]].map(([x, y, z, c]) => ({ x, y, z, r: 9, c, k: 2.6 })); story(W); chest(W); dives(W);
    const S = W.space; S.inside = (x, y, z, r = 0) => field(x, y, z) < r; S.clear = (ax, ay, az, bx, by, bz, r = .24) => { const L = hypot(bx - ax, by - ay, bz - az) || 1e-6; /* as far on each time as there is room */ for (let q = Math.min(.2, L); ;) { const t = q / L, d = field(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t); if (d < r) return max(0, (q - .2) / L); if (q >= L) return 1; q = Math.min(L, q + max(.2, (d - r) * .7)); } }; S.floor = (x, z) => height(x, z);
    // the cat of this place: where it hides, where it waits for you once it knows you, and a hint for the list
    hide(W, 'reef', [{ x: -22.2, y: -13.8, z: -9.5, ry: -2.2 }], { meet: [1.6, 34.0, 0, -4.4], hint: 'Not every cat keeps its feet dry. Something grumbles in the old cave in the wall.' });
    return { before(dt) { const c = R.camera; U.update(dt, c, W.lamps || []); { const q = c.position, k = sm((-62 - q.z) / 14) * sm((-16 - q.y) / 6) * sm((q.y + 52) / 14), u = U.u.uSeaUp.value; u.set(.030 + .012 * k, .37 + .20 * k, .56 + .26 * k); } /* out by the ship the water behind her is lighter, so that she stands clear of it */ const deepIn = c.position.y < -6 && caveD(c.position.x, c.position.y, c.position.z) < -.5; for (const s of W.scatters) { s.lod = R.quality.lod * (deepIn ? .5 : R.qualityId === 'low' ? .9 : 1); s.pick(c.position); } lifeSee(W); const q = c.position; for (const m of W.farOnes) { const b = m.geometry.boundingSphere, u = m.userData.lone ? SHIP : b.center; m.visible = q.y < 1 && hypot(u.x - q.x, u.z - q.z) - b.radius < 80; } } };
  },
  first(W) { W.swim = new Swim(W.me, W, { field, top: (x, z) => W.sea.at(x, z)[0] }); log(W); ride(W); deepTrial(W); deepLog(W); return W.swim; },
  ready(W) { const R = W.R, U = W.under, above = R.U.uEnv.value; U.set(1); const below = R.captureEnv([4, -5, 30], { clear: 0 }); U.envs = [above, below]; U.set(W.R.camera.position.y < 0 ? 1 : 0); U.onSide = on => { if (!W.who.n && W.heard !== on) hear(W, W.heard = on); }; for (const it of W.quest.items) if (it.got && !it.set) it.pos.set(W.me.x, W.me.y + 1, W.me.z); },
  hello(W) { sayHello(W); },
  forget(W) { stored(null); chestWas(null); forgetLog(W); forgetDeep(W); },
  things: W => [{ name: 'Sea log', state: `${logCount(W)} of ${LIFE.length}`, help: `Pictures of everything that lives here. ${W.input.chip('photo') || 'The camera button'} takes the camera out. Choose this to look through your pages.`, book: logPage },
    { name: 'The ship on the second ledge', state: W.chest.open ? 'Chest open' : W.sawShip ? 'Found' : '', help: W.chest.open ? 'She was called Patience. The captain\'s chest is open, and it is still all there.' : W.sawShip ? 'She was called Patience. There is a lantern burning in the captain\'s cabin, at the back of her.' : 'Past the ruins the ground steps down again. Something very big lies there on its side.' },
    { name: 'The old inkpot', state: W.octo?.met ? 'Friends' : '', help: 'An octopus lives on the ship and changes colour with its mood. Come close slowly, then lie still.' },
    deepRow(W), ...(W.dive.ready || W.dive.free || deepCount(W) ? [{ name: 'Deep log', state: `${deepCount(W)} of ${BELOW.length}`, help: `Those who live below the edge. ${W.input.chip('photo') || 'The camera button'} takes the camera out while you are in Pudding.`, book: deepPage }] : [])],
  // how far, and which way when it is under or over you
  far: (d, it, W) => { const y = (it.y ?? 0) - W.me.y - .95; return Math.round(hypot(d, y)) + ' m' + (abs(y) > 3 && abs(y) > d * .6 ? y < 0 ? ', below' : ', above' : ''); },
  lead: W => W.dive.on || W.riding || W.mover !== W.swim || W.quest.got() > 1 ? 0 : 12,
  spot: W => W.dive.on ? target(W) : W.awake || W.quest.items.every(i => i.set || i.fly) ? null : { x: PLAZA.x, y: PLAZA.y, z: PLAZA.z, up: 1.5 },
  // nothing to use here: blow a ring of bubbles
  use(W) { const m = W.swim; if (W.mover !== m || m.out || m.leap || W.t < (W.ringT || 0)) return; W.ringT = W.t + .8; const h = W.crowd.boneAt(W.me, 'head', new THREE.Vector3(), [0, .14, .2]); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; W.bubbles.emit(h.x + cos(a) * .20, h.y + .05, h.z + sin(a) * .20, .030); } W.sound.play('bubble', { k: 1.4 }); },
  update(W, dt) {
    const me = W.me, t = W.t, m = W.swim, sub = aboard(W); if (!sub) eyes(W, dt);
    if (W.mover === m && W.input.pressed('photo') && !m.leap) { W.input.eat('photo'); openLens(W); } if (!W.camSaid && t > 45 && W.mover === m && !(W.ui.sayT > 0) && !W.trial && !m.out) { W.camSaid = 1; if (!logCount(W)) W.ui.say(`There is a camera on your belt. ${W.input.chip('photo') || 'The camera button'} takes it out, and whatever you find goes into your sea log.`, 7); } if (!W.sawShip && !sub && me.z < -78 && !W.lens.on) { W.sawShip = 1; W.ui.say('<b>A ship.</b> She has been lying here so long that the reef has moved in.', 6); }
    lifeStep(W, dt); blueStep(W, dt); dwellersStep(W, dt); rideStep(W, dt); storyStep(W, dt); if (me.z < -60) { L_.length = 0; for (const l of W.shipLamps) L_.push({ ...l, k: l.k * (.85 + .15 * sin(t * 2.3 + l.x)) }); L_.push({ ...W.ventLamp, k: W.ventLamp.k * (.8 + .2 * sin(t * 1.3)) }); if (W.chest.k > .02) L_.push({ x: W.chest.x, y: W.chest.y + .9, z: W.chest.z, r: 6, c: [1.2, .85, .3], k: 2.2 * W.chest.k }); W.lamps.push(...L_); } deepStep(W, dt); if (sub) deepHands(W); W.bubbles.update(dt); W.sparks.update(dt); W.drops.update(dt);
    { const b = W.boat, w = W.sea.at(b.position.x, b.position.z); b.position.y = -.10 + w[0] * .8; b.rotation.set(.03 * sin(t * .9), BOAT.ry, .04 * sin(t * .7 + 1), 'YXZ'); W.keeper.y = .1 + w[0] * .8; }
    if (!sub) breathe(W, dt);
    if (W.awake) W.cam.zoom += (max(W.cam.zoom, 1.25) - W.cam.zoom) * dt * .2 * (W.glowing < 1 ? 1 : 0);
  },
  on(W, what, a) {
    const S = W.sound; if (aboard(W)) return deepOn(W, what, a); if (what === 'splash') { S.play('splash', { k: .5 + .5 * a.k }); W.drops.burst(a.x, .05, a.z, 46, .9 + a.k * .9, [.62, .70, .74]); for (let i = 0; i < 16; i++) W.bubbles.emit(a.x + (Math.random() - .5) * 1.2, -.4 - Math.random() * 1.3, a.z + (Math.random() - .5) * 1.2, .015 + Math.random() * .05); } else if (what === 'surface') { S.play('splash', { k: .35 }); W.drops.burst(W.me.x, .05, W.me.z, 16, .6, [.62, .70, .74]); if (!W.seen) { W.seen = true; if (!W.awake) W.ui.say('<b>Air and sun.</b> Dive to go back under.', 4); } } else if (what === 'dive') { S.play('splash', { k: .3 }); W.puff = 9; } else if (what === 'stroke') S.play('whoosh', { k: .10 + .22 * a.k });
  },
  sounds(W) { W.sound.scene({ key: 4, packs: ['shore'], air: -8, music: 1.5 }); hear(W, W.under.side); W.sound.song(SONG(W)); },
  close(W) { W.sound.under(0); }
};
// what goes on around one swimmer: a lens that stays on one side of the surface, and breath
function eyes(W, dt) {
  const c = W.R.camera, m = W.swim, top = W.sea.at(c.position.x, c.position.z)[0], up = m.out || m.leap;
    // keep the lens on one side of the surface: under while you are under, over when your head is out
    const f = FW; c.getWorldDirection(f); const p = c.position, look = LK.copy(p).addScaledVector(f, W.cam.close + 2.4), y = up ? max(p.y, top + .34) : min(p.y, top - .42), want = y - p.y; W.lift = (W.lift || 0) + (want - (W.lift || 0)) * (1 - exp(-dt * 11)); if (abs(W.lift) > .002) { p.y += W.lift; look.y += W.lift * .35; c.lookAt(look); }
}
function breathe(W, dt) {
  const me = W.me, m = W.swim, up = m.out || m.leap;
    // fins over sand: every kick lifts a little of it, and coming down on it lifts more
    if (!up && W.mover === m && m.v > .5) { const y = height(me.x, me.z), h = me.y + .55 - y; if (h < 1.5 && (W.puffT = (W.puffT || 0) - dt * (.6 + m.v * .5)) < 0) { W.puffT = .13; const s = Math.sin(me.phase * 2) > 0 ? .16 : -.16, k = 1 - h / 1.7; W.silt.puff(me.x - sin(me.ry) * 1.1 + cos(me.ry) * s, y + .08, me.z - cos(me.ry) * 1.1 - sin(me.ry) * s, min(1, k * (.8 + m.v * .16)), .45 * k, .9); } }
    // breath: a handful of bubbles every few seconds, and a trail when you kick hard
    if (!up && !(W.lens.on && !W.who.n)) { W.breath = (W.breath || 0) + dt * (.8 + (W.mover.v || 0) * .16); if (W.breath > 3.4) { W.breath = 0; W.puff = 9; W.sound.play('bubble'); } if (W.puff > 0 && (W.pt = (W.pt || 0) - dt) < 0) { W.pt = .07; W.puff--; const h = W.crowd.boneAt(me, 'head', LK, [0, .14, .13]); W.bubbles.emit(h.x + (Math.random() - .5) * .08, h.y, h.z + (Math.random() - .5) * .08, .012 + Math.random() ** 2 * .045); } if (W.mover === m && m.v > 4 && (W.tr = (W.tr || 0) - dt) < 0) { W.tr = .06; W.bubbles.emit(me.x - sin(me.ry) * .9 + (Math.random() - .5) * .4, me.y + .95 + (Math.random() - .5) * .4, me.z - cos(me.ry) * .9 + (Math.random() - .5) * .4, .008 + Math.random() * .016); } }
}
const L_ = [], FW = new THREE.Vector3(), LK = new THREE.Vector3();
