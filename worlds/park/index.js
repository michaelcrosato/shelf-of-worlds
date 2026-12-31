// Summer park and avenue: a hot, clear day in a big city park and on the busy street along it.
import { more, moreStep, moreSpots } from './more.js';
import { wrap } from '../../engine/world.js';
import { Bike } from '../../engine/play/move.js';
import { Quest } from '../../engine/play/life.js';
import { Glows, lampLit } from '../../engine/gfx/lampglow.js';
import { Trial, gatesAt, phantom } from '../../engine/play/trial.js';
import { Geo } from '../../engine/gfx/geo.js';
import { sculpted } from '../../engine/kit/dogs.js';
import { motes, shower, Sparks, Flock } from '../../engine/gfx/weather.js';
import { birdGeo } from '../../engine/kit/critters.js';
import { bikeParts, BIKE } from '../../engine/kit/bikes.js';
import { mood } from '../../engine/audio/score.js';
import { streets } from './avenue.js';
import { green } from './green.js';
import { folk, moveFolk } from './folk.js';
import { streetSounds, among } from './street.js';
import { rows, forget } from './fun.js';
import { RAG, SOFT } from './song.js';
import { MAP, BOUNDS, WATER, BRIDGE, ROCK, DOCK, FOUNTAIN, shore, height, kind, bridgeY, path } from './plan.js';
import { hide } from '../../engine/play/cat.js';
import { show, onward } from '../../engine/play/show.js';
const { sin, cos, hypot, PI, atan2 } = Math, SAVE = 'pw:park:band';
const saved = v => { try { return v === undefined ? localStorage.getItem(SAVE) : v === null ? localStorage.removeItem(SAVE) : localStorage.setItem(SAVE, v); } catch { } };

export const world = {
  two: 'free', mine: ['bike', 'seat', 'fed', 'wetT', 'cooled', 'sorry'], guest: { hair: 'curly', bag: 'backpack', top: [.94, .62, .12], pants: [.10, .22, .34], accent: [.14, .34, .60] },
  schemes: ['walk', 'bike'], people: 150, bounds: BOUNDS, ground: kind, start: [6.3, 51, PI], env: [2, 5, 30],
  surfaces: ['grass', 'asphalt', 'hexpaver', 'dirt', 'sidewalk', 'brick', 'ashlar', 'plaster', 'windows', 'plastic', 'wood', 'fabric', 'concrete', 'panel', 'tile', 'shingle', 'bark', 'rock', 'rubber', 'card', 'shutter', 'clapboard'],
  leaves: ['broad', 'willow', 'needle', ['flower', [1, 1, 1]], 'reed', 'ivy'],
  hero: { body: 'tee', legs: 'shorts', shoe: 'sneaker', hair: 'short', bag: 'satchel', top: [.08, .46, .42], pants: [.16, .15, .22], glowPower: 0, glow: [.9, .55, .15] },
  map: { ...MAP, height, cell: 1.1 },
  // a warm, slightly hazy afternoon: the sun is a third of the way up in the south east, so that the house fronts glow and the park throws long, broken shade
  look: () => ({ dress: m => lampLit(m), sky: { zen: [.095, .285, .56], hor: [.66, .74, .80], gnd: [.42, .42, .36], glow: [.95, .70, .42], disk: [60, 52, 38], sun: [.60, .66, .46], k: [3.0, 7, 5, 9], clouds: { cover: .42, tall: 1.5, thick: 1.1, lit: [2.9, 2.6, 2.2], dark: [.66, .70, .80], seed: 7.1, drift: .0004 } }, sunCol: [3.75, 2.95, 1.98], fill: [.15, .13, .095], wind: [.8, .6, .42, 0], cloudShade: [0, 0, 0, 0], shadow: { near: 30, far: 128, actors: 26, up: 90 }, far: 700, clear: 0x9fc4ec, haze: { density: [.0021, .0024, .05, 0], color: [.34, .39, .42], sun: [.62, .48, .30, .62], reach: 130, sky: .30 }, grade: { exposure: .575, contrast: .40, saturation: 1.12, bloomMix: .075, bloomAdd: .035, knee: 1.1, vignette: .42, grain: .012, fringe: .002, lo: [-.002, .004, .010], hi: [.020, .007, -.014] }, ao: .85 }),
  // three skies. The first is the look above; the others say what is different (engine/gfx/skies.js)
  skies: {
    day: { name: 'Hot afternoon', help: 'The sun still high, and everybody out on the grass.', set: { lamps: 0, rain: 0 } },
    evening: { name: 'Golden evening', help: 'The sun low behind the trees, and the lamps coming on one after another.', set: { lamps: 1 }, look: { sky: { zen: [.095, .165, .40], hor: [1.02, .56, .28], gnd: [.30, .22, .19], glow: [1.7, .82, .26], disk: [66, 34, 13], sun: [.90, .205, .30], k: [2.6, 5, 4.2, 9], ambient: .98, clouds: { cover: .44, tall: 1.2, thick: .9, scale: .44, streak: .6, lit: [3.3, 1.60, .80], dark: [.42, .35, .52], seed: 5.3 } }, sunCol: [4.3, 2.0, .74], fill: [.13, .10, .115], haze: { density: [.0024, .0036, .07, 0], color: [.33, .24, .22], sun: [1.0, .52, .21, .68], sky: .16 }, grade: { exposure: .64, saturation: 1.10, bloomMix: .09, bloomAdd: .045, lo: [-.002, -.001, .014], hi: [.022, .005, -.016] } } },
    shower: { name: 'Summer shower', help: 'Warm rain, wet paths, and nobody goes home.', set: { rain: 1 }, look: { wet: 1, sky: { zen: [.20, .27, .35], hor: [.70, .76, .76], gnd: [.34, .37, .35], glow: [.40, .36, .24], disk: [0, 0, 0], k: [2.2, 5, 4, 9], ambient: 1.05, clouds: { cover: .70, tall: 1.8, thick: 1.3, scale: .50, lit: [1.55, 1.55, 1.5], dark: [.40, .45, .51], seed: 3.1 } }, sunCol: [.95, .90, .78], fill: [.15, .16, .16], haze: { density: [.0050, .0062, .05, 0], color: [.42, .47, .49], sun: [.30, .28, .21, .6], sky: .45 }, grade: { exposure: .68, contrast: .44, saturation: 1.08, lo: [-.002, .002, .012], hi: [.006, .004, -.004] } } }
  },
  weather(W, v) { W.glows ||= new Glows(W.R, W.posts); W.rain ||= shower(W.R); W.glows.set(v.lamps); W.rain.set(v.rain); W.raining = v.rain; W.sound.rate('shower', v.rain); W.sound.sc.wet = v.rain; },
  *build(W) {
    W.rough = (x, z) => x < 9 || z > 74 ? 1 : path(x, z, 2)[0] < .25 ? 1 : .62; yield* streets(W); yield* green(W); yield 'Inviting everyone'; yield* sculpted(); folk(W); yield* more(W);
    for (const b of W.boats) if (b.row) b.who = W.crowd.person({ body: 'shirt', legs: 'pants', hair: 'short', hat: 'sun', top: [.92, .92, .88], pants: [.14, .22, .36], accent: [.8, .7, .5], at: { x: b.x, z: b.z } }); yield;
    // the bicycle you can borrow
    const m = W.mat({}), own = rig(W, [.86, .20, .08]); W.later = me => { W.bike = new Bike(me, W, { x: 7.45, z: 43.2, ry: PI + .12, ...own }); }; W.bikeBody = own.body;
    // the six pages
    const pg = new Geo(3); pg.set({ l: 'card', c: [1.75, 1.7, 1.5], g: .10 }); pg.surf((u, v) => [(u - .5) * .30, (v - .5) * .42, .035 * sin(u * 3.1) + .02 * sin(v * 5)], 8, 6, { both: true, thick: .003 }); pg.set({ l: 'plastic', c: [.05, .05, .08] }); for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) pg.push(0, .15 - i * .075 - k * .011, .036).box(.23, .0022, .002, 0).pop(); for (let i = 0; i < 22; i++) pg.push(-.10 + (i * .37 % 1) * .20, .14 - (i % 5) * .075 - (i % 3) * .011, .042).sphere(.0075, 5, 4).pop(); const geo = pg.geometry(); const f = W.shops.flowers;
    const items = [[-12.3, f + .1, 'by the flower shop'], [5.5, 29.6, 'by the hot dog cart'], [BRIDGE.x, -58, 'on top of the bridge'], [ROCK[0], ROCK[1], 'on the big rock'], [DOCK[0], DOCK[1] - 4.6, 'at the end of the landing stage'], [35.6, -3.5, 'on the lawn']].map(([x, z, where]) => { const y = x === BRIDGE.x ? bridgeY(z) : W.space.floor(x, z, 9), g = W.group(); W.add(geo, { parent: g, actor: 1, material: m }); g.position.set(x, y + 1.15, z); return { x, z, y, where, g, up: 1.2 }; });
    W.quest = new Quest(W, { items, words: 'Find the band\'s six pages of music', after: saved() ? 'The band is playing' : 'Take the pages to the bandstand', take: it => { it.g.visible = false; W.sparks.burst(it.x, it.y + 1.1, it.z, 26, .9, [1, .75, .25]); W.sound.play('take'); W.input.rumble(.35, .6, 130); const n = W.quest.left(); W.ui.say(n ? `<b>A page of music</b> ${it.where}. ${n === 5 && W.mover === W.feet ? 'Five more, all over the park. The red bike is quicker.' : `${n === 1 ? 'One more is' : n + ' more are'} still out there.`}` : '<b>That\'s all six.</b> The band is waiting in the bandstand, at the end of the long walk of elms.'); W.goal(); } }); items.forEach(it => { it.g.visible = !it.got; }); W.played = !!saved();
    W.sparks = new Sparks(W.R, { count: 90, size: .035, gravity: 2.2, fade: .9 }); motes(W.R, { count: 260, size: .006, box: 16, fall: .05, wind: .35, sway: .5, color: [1, .97, .80], alpha: .55, sunK: .7 }); const birds = birdGeo('swift'); W.swifts = new Flock(W.R, birds, W.mat({ wag: [.5, 30, 0, 0], side: 2 }), { count: 14, home: [40, 30, -20], range: [90, 14, 90], speed: 11, near: 2.4, turn: 1.6, roam: .12, size: 1.5 }); W.flock = new Flock(W.R, birdGeo('pigeon'), W.mat({ wag: [.62, 26, 0, 0], side: 2 }), { count: 16, home: [-4, 24, 10], range: [50, 8, 90], speed: 8.5, near: 1.1, turn: 2, roam: .2, size: 1.2 });
    spots(W); moreSpots(W, () => W.mover === W.feet && !W.seat);
    // the cat of this place: where it hides, where it waits for you once it knows you, and a hint for the list
    hide(W, 'park', [{ x: 85.5, y: height(85.5, 17) + .03, z: 17, ry: 2.4, pose: 'loaf' }, { x: 84.2, y: height(84.2, 18.6) + .02, z: 18.6, ry: 1 }], { meet: [8.0, 47.6, .5], hint: 'It likes warm stone. There is a big grey rock across the lawn.' }); return {};
  },
  ready(W) {
    // what the camera sees, sorted once a frame: trees, cars, and which people are near enough to be people
    const R = W.R; W.forest = { update: () => W.see() }; W.see = () => { const c = R.camera, f = R.focus || c.position; W.glows?.near(c); W.grove.update(c, f); W.floor.see(); W.traffic.draw(c, f); W.extras.begin(c); W.swappable ||= W.crowd.people.filter(p => !p.o.hero && !p.owner && p.kind === undefined && !W.band.includes(p) && !W.boats.some(b => b.who === p) && !/lie|drum|kite|bike|row/.test(p.act) && !p.pivot && p !== W.disc.a && p !== W.disc.b); W.extras.swap(W.swappable); W.throng.update(); W.extras.end(); for (const s of W.scatters ||= []) s.pick(c.position); for (const m of W.propsNear) m.reach = 72; W.grass.update(c, W.me); };
    W.later(W.me); W.trials = [lap(W)]; },
  see: W => W.see(),
  // a second bike, in blue, for player two. It waits beside them, or they are already on it when player one is riding
  join(W) { const b = W.first.kept.bike, on = W.first.kept.mover === b, me = W.me, s = W.space; W.rig2 ||= rig(W, [.10, .34, .80]); W.rig2.body.visible = true; const at = on ? { x: b.x + cos(b.ry) * 1.7, z: b.z - sin(b.ry) * 1.7, ry: b.ry } : { x: me.x + cos(me.ry) * 1.3, z: me.z - sin(me.ry) * 1.3, ry: me.ry }; s.push(at, .5, me.y); W.bike = new Bike(me, W, { ...at, y: s.floor(at.x, at.z, me.y + .5), ...W.rig2 }); if (on) { W.board(W.bike, true); W.bike.v = b.v; W.bike.seat(); } },
  leave(W) { W.rig2.body.visible = false; const F = W.fetch, D = W.ducks; if (F.who === W.who) { if (F.state === 'held') F.state = 'none'; F.who = null; } if (D.who === W.who) D.who = null; },
  second(W, dt) { pages(W); if (W.seat) rest(W); among(W, dt); },
  hello(W) { if (!W.played && !W.quest.done) W.ui.say('<b>The wind took the band\'s music.</b> Six pages came down around the park, the first of them by the hot dog cart.', 7); },
  forget() { saved(null); forget(); }, things: rows,
  spot: W => W.played ? null : { x: W.stand.x, z: W.stand.z, y: W.stand.y, up: 2.6 },
  update(W, dt) {
    const t = W.t, me = W.me, R = W.R; if (!W.seat && !(W.fetch.state === 'held')) W.quest.lead(dt); W.signals.corner.update(dt); W.signals.mid.update(dt); W.lights(); W.traffic.update(dt); moveFolk(W, dt); moreStep(W, dt); W.see(); W.sparks.update(dt); W.swifts.update(dt); W.flock.update(dt); if (W.pour?.(dt)) W.pour = null;
    for (const it of W.quest.items) if (!it.got) { it.g.position.y = it.y + 1.15 + .10 * sin(t * 1.8 + it.x); it.g.rotation.set(.12 * sin(t * 1.3), t * .9 + it.z, .10 * sin(t * 1.7));  } pages(W);
    // the band
    const on = W.played, d = hypot(me.x - W.stand.x, me.z - W.stand.z); for (const p of W.band) { p.act = on ? p.play : p.play === 'drum' ? 'sit' : 'talk'; p.seat = p.play === 'drum' ? .54 : undefined; p.beat = 1.35; } for (const p of W.fans) { p.act = on ? p.later : 'talk'; p.beat = 1.35; } const near = on && Math.min(d, W.two ? hypot(W.two.kept.me.x - W.stand.x, W.two.kept.me.z - W.stand.z) : d) < (W.tune === 'rag' ? 52 : 44); if (near !== (W.tune === 'rag')) { W.tune = near ? 'rag' : 'soft'; W.sound.song(near ? { ...RAG, at: W.stand } : SOFT(mood(W, 8)), { k: near ? .9 : 1 }); }
    // sitting down
    if (W.seat) rest(W);
  },
  bell(W) { W.sound.play('bell'); W.pigeons.L.forEach(b => { if (!b.fly && hypot(b.x - W.me.x, b.z - W.me.z) < 9) b.scare = true; }); },
  use(W) { if (W.mover === W.bike) { const b = W.bike, s = -1.0; b.v = 0; W.off(b.x + cos(b.ry) * s, b.z - sin(b.ry) * s, b.ry); W.space.push(W.me, .28, W.me.y); } },
  sounds(W) { W.sound.scene({ room: 'open', key: 7, packs: ['motor'], air: -6.5 }); W.sound.loop('shower', 'rain', { k: .8 }); W.sound.rate('shower', 0);
    const S = W.sound, at = S.at; const avenue = { x: -3, k: .85, near: 9 }; Object.defineProperty(avenue, 'z', { get: () => Math.max(-100, Math.min(90, S.at.z)) }); S.loop('city', 'city', avenue); S.loop('wind', 'leaves', { k: 1 }); S.loop('fount', 'fountain', { x: FOUNTAIN[0], z: FOUNTAIN[1], k: 1.1, near: 6 }); S.loop('cafe', 'crowd', { x: -12.5, z: W.shops.cafe, k: .7, near: 3 }); S.loop('grill', 'grill', { x: 7.6, z: 33.5, k: .8, near: 1.6 }); S.loop('lake', 'wash', { x: 70, z: -45, k: .10, near: 16 }); streetSounds(W); S.sing({ every: 1.9, kinds: ['robin', 'sparrow', 'finch', 'thrush', 'dove', 'sparrow'] }); W.tune = 'soft'; S.song(SOFT(mood(W, 8))); void at;
  },
  on(W, what, a) { if (what === 'step' && a.kind === 'water') W.water.userData.ring(a.x, a.z, .8); }
};
// picking up a page by walking or riding over it, and getting up from a bench: the same for either player
function pages(W) { const me = W.me, y = W.mover === W.bike ? W.bike.y : me.y; for (const it of W.quest.items) if (!it.got && hypot(it.x - me.x, it.z - me.z) < 1.15 && Math.abs(it.y - y) < 1.4) W.quest.take(it); }
function rest(W) { const me = W.me; me.act = W.seat.act; me.seat = W.seat.h; me.speed = 0; me.busy = true; if (W.input.steering || W.input.pressed('jump')) { me.busy = false; me.act = ''; W.seat = null; W.cam.set(W.feet.camera); } }
// a bicycle in some colour: its moving parts, and what turns them
function rig(W, paint) {
  const p = bikeParts(paint), body = W.group(), fork = W.group(body), m = W.mat({}); fork.position.set(0, .84, .385); const w0 = W.group(body), w1 = W.group(fork), cr = W.group(body); w0.position.set(...BIKE.rear); w1.position.set(0, .34 - .84, .56 - .385); cr.position.set(...BIKE.crank);
  W.add(p.frame, { actor: 1, parent: body }); W.add(p.fork, { actor: 1, parent: fork }); const wg = p.wheel.geometry(); W.add(wg, { actor: 1, parent: w0, material: m }); W.add(wg, { actor: 1, parent: w1, material: m }); W.add(p.crank, { actor: 1, parent: cr });
  return { body, pose: b => { fork.rotation.y = -b.st * .55 / (1 + Math.abs(b.v) * .12); w0.rotation.x = w1.rotation.x = b.wheel; cr.rotation.x = b.crank; } };
}
// once round the park by bike: past the lawn and the fountain, over the bridge, round the lake and back up the long walk of elms
const LAP = [[18, 39], [28, 32], [38, 20], [48, 4], [55, -8], [50.4, -34], [52, -46], [52, -69], [53, -81], [70, -86], [88, -84], [102.5, -74], [105, -42], [102, -18], [98.2, 8], [94, 44], [82, 56], [62, 71], [40, 61.5], [22.4, 62], [19.5, 44]];
function lap(W) {
  const go = () => { const b = W.bike; W.seat = null; W.me.busy = false; Object.assign(b, { x: 11.5, z: 39.8, ry: PI / 2 + .05, v: 0, st: 0, roll: 0, pitch: 0, y: W.space.floor(11.5, 39.8, 3) }); b.rest(); if (W.mover !== b) W.board(b); b.v = 0; b.seat(); W.cam.snap(W.me, b.ry + PI); }, B = bikeParts([1, 1, 1]);
  const ghost = () => { const g = new Geo(2); g.add?.(B.frame); g.push(...BIKE.rear, 0).add?.(B.wheel); g.pop(); g.push(0, .34, .56).add?.(B.wheel); g.pop(); g.push(0, 1.22, -.02, 0, .55).box(.34, .56, .2, .08).pop(); g.push(0, 1.66, .22).sphere(.13, 12, 9).pop(); return phantom(W, g.geometry()); };
  return new Trial(W, { id: 'lap', title: 'Once round the park', words: 'By bike, over the bridge and round the lake', look: 'gate', gates: gatesAt(LAP.map(([x, z]) => [x, z, W.space.floor(x, z, 9)]), 2.6), medals: [62, 70, 86], go, body: () => W.bike, ghost });
}
function spots(W) {
  const S = W.spots, st = () => ({ x: W.bike.x, z: W.bike.z }); S.add({ get x() { return W.bike?.x ?? 1e4; }, get z() { return W.bike?.z ?? 1e4; }, get y() { return W.bike?.y ?? 0; }, r: 1.7, when: () => W.mover === W.feet && !W.seat, label: 'Ride the bike', use: () => { W.board(W.bike); } }); void st;
  for (const [x, y, z, ry] of W.seats) if (!W.crowd.people.some(p => p.act === 'bench' && hypot(p.x - x, p.z - z) < 1)) S.add({ x: x + sin(ry) * .5, z: z + cos(ry) * .5, y, r: 1.25, when: () => W.mover === W.feet && !W.seat, label: 'Sit down', use: () => sit(W, x + sin(ry) * .02, y, z + cos(ry) * .02, ry) }); for (const q of [-78, -66, -42, -14, -4, 18, 52]) S.add({ x: 7.6, z: q, y: .14, r: 1.2, when: () => W.mover === W.feet && !W.seat, label: 'Sit down', use: () => sit(W, 8.18, .14, q, -PI / 2) });
  S.add({ x: 6.7, z: 33.0, y: .14, r: 1.7, when: () => W.mover === W.feet && !W.fed, label: 'Ask for a hot dog', use: () => { W.fed = true; const me = W.me; me.items.push({ thing: 'bread', bone: 'handR', at: [0, -.04, .06], turn: [0, 1.2, 0] }); me.hold = 'cup'; W.sound.play('ok'); W.ui.say('<b>Vendor:</b> "Mustard, like everybody. Careful of the pigeons, they know what you\'ve got."'); W.after(40, () => { me.items = me.items.filter(i => i.thing !== 'bread'); me.hold = ''; W.fed = false; }); } });
  S.add({ x: FOUNTAIN[0], z: FOUNTAIN[1] + 6.6, y: 1, r: 2.2, tall: 3, when: () => W.mover === W.feet, label: 'Toss in a coin', use: () => { const f = W.fount; W.sound.play('chime', { x: f.x, z: f.z + 4, f: 1320, k: .5 }); W.after(.5, () => { W.sound.play('splash', { x: f.x, z: f.z + 4, k: .35 }); W.sparks.burst(f.x, f.y + .7, f.z + 4.4, 12, .6, [.9, .95, 1]); }); W.ui.say(WISH[(W.wish = (W.wish ?? -1) + 1) % WISH.length], 4); } });
  S.add({ get x() { return W.stray.x; }, get z() { return W.stray.z; }, get y() { return W.stray.y; }, r: 1.8, when: () => W.mover === W.feet && !(W.stray.pet > 0) && !(W.stray.friend > 0 && W.fetch.state !== 'none'), label: () => W.stray.friend > 0 ? 'Pat the dog again' : 'Pat the dog', use: () => { W.fetch.who = W.who; W.stray.pet = 2.4; W.stray.friend = 45; W.me.act = 'pickup'; W.me.k = .5; W.after(1.1, () => { if (W.me.act === 'pickup') W.me.act = ''; }); W.sound.play('bark', { x: W.stray.x, z: W.stray.z }); W.input.rumble(.2, .3, 90); W.sparks.burst(W.stray.x, W.stray.y + .8, W.stray.z, 8, .5, [1, .4, .5]); if (!W.friend) { W.friend = 1; W.ui.say('<b>You have a friend.</b> The dog will keep you company for a while.', 4); } } });
  S.add({ x: W.stand.x, z: W.stand.z + 3.2, y: W.stand.y, r: 3.0, when: () => W.mover === W.feet && !W.played, label: () => W.quest.done ? 'Hand over the pages' : 'Talk to the band', use: () => { if (!W.quest.done) { W.ui.say(`<b>Trumpeter:</b> "We had music until the wind had it. ${W.quest.left() === 6 ? 'Six pages, all over the place.' : `That's ${W.quest.got()} of six you've found.`}"`); return; } W.played = true; saved('1'); W.quest.o.after = 'The band is playing'; W.sound.play('done'); W.input.rumble(.5, .8, 260); W.goal(); W.me.happy = 1; for (let i = 0; i < 4; i++) W.after(i * .5, () => W.sparks.burst(W.stand.x + (i - 1.5) * 1.6, W.stand.y + 2.4, W.stand.z + 2.6, 22, 1.2, [[1, .8, .2], [1, .3, .2], [.3, .8, 1], [.4, 1, .5]][i])); W.ui.say('<b>Trumpeter:</b> "All six! Stay for this one. It\'s an old rag, and it\'s for you."', 7); onward(W, 'A dog that wants its ball thrown, ducks that want bread, and a race round the park.', 22); W.after(3, () => { W.me.happy = 0; }); } });
}
const WISH = ['<b>A coin for a wish.</b> It lands heads up.', '<b>Another wish.</b> Someone at the rail smiles.', '<b>That one skipped.</b> It must count twice.'];
function sit(W, x, y, z, ry) { const m = W.me; W.feet.vx = W.feet.vz = 0; m.x = x; m.z = z; m.y = y; m.ry = ry; W.seat = { act: 'bench', h: .45 }; m.busy = true; m.act = 'bench'; W.cam.set({ ...W.feet.camera, dist: 3.8, up: 1.0, side: .7 }); W.sound.play('ui'); }
void atan2; void wrap; void shore; void WATER;
