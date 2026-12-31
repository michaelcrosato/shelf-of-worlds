// Rooftops at blue hour: the city from above as its windows come on, and you with a bag of parcels and a way over the roofs.
import { THREE } from '../../engine/world.js';
import { Geo, LAYER } from '../../engine/gfx/geo.js';
import { Flow } from '../../engine/play/flow.js';
import * as P from './plan.js';
import { UN, SUN, dress, pour, mirrorSigns, Evening } from './light.js';
import { roofs, beyond, streets, cars, river } from './city.js';
import { props } from './props.js';
import { places, moveTrains, trainAt } from './places.js';
import { air, linen, marks, vanes, moveVanes, catchers, caught, moveCatch, Ribbon, Trail, puff } from './fx.js';
import { folk, moveFolk } from './folk.js';
import { HOURS, weather, stormy } from './hours.js';
import { jobs, skyline, moveJobs, jobStep, drop, things, forget, spot, chainBest, seen, ways, via } from './jobs.js';
import { lay, lanterns, splash, wetFeet, swing, rings, level } from './ground.js';
import { groove, HORN, PARTY, BOX } from './song.js';
import '../../engine/audio/flow.js';
import { hide } from '../../engine/play/cat.js';
const { PI, sin, max, min, abs, hypot } = Math;

export const world = {
  schemes: ['walk'], people: 74, bounds: P.BOUNDS, ground: P.kind, start: [P.START[0], P.START[1], P.START[2], P.START[3], undefined], env: [-20, 9, 96], see: W => W.floor.see(),
  surfaces: ['brick', 'ashlar', 'windows', 'asphalt', 'gravel', 'hexpaver', 'wood', 'concrete', 'panel', 'plastic', 'fabric', 'rubber', 'shutter', 'shingle', 'tile', 'card', 'blister', 'scree'],
  hero: { body: 'hoodie', legs: 'pants', shoe: 'sneaker', hair: 'short', bag: 'backpack', scarf: 'long', top: [.62, .20, .08], trim: [.10, .11, .16], pants: [.07, .08, .13], accent: [.95, .72, .26], shoec: [.80, .78, .74], glow: [1, .50, .22], glowPower: .5 },
  skies: HOURS, weather,
  // a second courier, in blue: rounds of their own, or a parcel passed from one to the other on the run
  two: 'free', mine: ['job', 'ribbon', 'trail', 'catcher', 'did', 'zipT', 'on2', 'seek', 'marked2', 'markT'], guest: { hair: 'curly', hat: 'beanie', scarf: 'short', top: [.08, .26, .62], trim: [.80, .86, .92], accent: [.30, .78, .95], pants: [.09, .09, .11] },
  join(W) { hands(W); const q = W.spare ||= { ribbon: new Ribbon(W), trail: new Trail(W), catcher: { set: W.catcher0.set.map(m => { const c = m.clone(); c.visible = false; c.userData.noRain = true; W.root.add(c); return c; }), i: 1, t: 0, m: null } }; Object.assign(W, q); mineOnly(W); W.sound.loop('rush', 'rush', { k: .6, v: 0 }); W.sound.loop('wire', 'wire', { k: .45, v: 0 }); },
  leave(W) { drop(W, true); W.trail.off(); W.trail.mark(null); W.trail.m.visible = W.trail.beam.visible = false; W.ribbon.cut(); W.ribbon.m.visible = false; for (const m of W.catcher.set) m.visible = false; W.catcher.m = null; W.ui.gauge(null); }, second(W, dt) { person(W, dt); },
  map: { ...P.MAP, height: P.height, cell: 1.75, hres: 512, res: 1024 }, crowd: { light: 'both', reach: 150 },
  look: () => ({ light: 'both', dress, sky: { zen: [.013, .040, .150], hor: [.052, .118, .232], gnd: [.060, .070, .110], glow: [.92, .36, .035], disk: [0, 0, 0], sun: SUN, k: [2.7, 34, 10, 9], stars: .01, ambient: 2.3, clouds: { cover: .43, sharp: 4, tall: .55, streak: .34, scale: .62, thick: .8, seed: 5.7, drift: .0012, lit: [.60, .235, .15], dark: [.045, .070, .150] } },
    sunCol: [.26, .095, .04], fill: [.016, .020, .036], wind: [.7, .4, .30, 0], far: 1500, near: .14, clear: 0x1a2440, haze: { density: [.0010, .0045, .055, 0], color: [.034, .062, .135], sun: [.050, .021, .006, .60], reach: 260, sky: .0, lamps: .20 },
    grade: { exposure: 1.18, contrast: .34, saturation: 1.12, bloomMix: .085, bloomAdd: .075, knee: .95, vignette: .55, grain: .014, fringe: .002, lo: [-.002, .001, .010], hi: [.014, .004, -.008] }, ao: .85, env: { size: 256 } }),
  *build(W) {
    W.lamps = []; W.g = new Geo(7); UN.layer = LAYER.windows; UN.uBrk.value = LAYER.brick; P.solid(W.space); yield 'Turning the lights on';
    yield* roofs(W); yield 'Building the rest of the city'; yield* beyond(W); streets(W); W.cars = cars(W); river(W); yield 'Climbing the stairs'; yield* props(W); yield 'Opening the cinema'; yield* places(W); lanterns(W); marks(W); vanes(W);
    W.add(W.g, { cells: [48, 48], cast: true, dens: .9 }); yield; lay(W); const wet = W.mat({ wet: 1 }); W.floor.dress(wet); W.add(W.floors, { material: wet, cells: [96, 96], cast: false, ground: true }); yield 'Filling the lamps'; W.hotel = W.add(W.hotelG, { cast: false }); W.add(W.glowG, { cells: [96, 96], cast: false }); mirrorSigns(W, W.signs.map(s => ({ ...s, mesh: { geometry: s.mesh.geometry() } }))); yield* pour(W, W.lamps);
    // the cat of this place: where it hides, where it waits for you once it knows you, and a hint for the list
    hide(W, 'roofs', [{ x: -17.7, z: 87.2, ry: 0, pose: 'sit' }, { x: -17.7, z: 89.6, ry: .2 }], { meet: [-29.6, 103.4, .3], hint: 'Black, in the dark, behind a chimney. Two yellow eyes may be all you see.' }); return {};
  },
  first(W) {
    // what you stand on may be a train: it has a height, and it carries you
    const S = W.space, T = P.TRAIN, floor = S.floor.bind(S); S.floor = (x, z, y = 1e4, step = .5) => { const h = floor(x, z, y, step); if (abs(x - 52) < 5 && T.roof > h && T.roof <= y + step && trainAt(W, x, z)) { S.under = 'train'; return T.roof; } return h; };
    W.carry = m => { const t = W.feet.ground && abs(m.y - T.roof) < .2 && trainAt(W, m.x, m.z); return t ? [0, t.v * t.dir] : null; };
    return hands(W);
  },
  ready(W) {
    W.eve = new Evening(W); air(W); linen(W); catchers(W); W.catcher0 = W.catcher; W.ribbon = new Ribbon(W); folk(W); jobs(W); ways(W); mineOnly(W); W.trials = [skyline(W)]; W.crowd.update(.016, W.R.camera); W.tune = ''; W.groove = groove(() => max(W.feet.k, W.trial?.on || W.job ? .34 : 0)); W.horn = HORN({ x: P.PLACES.sax[0], z: P.PLACES.sax[1] });
      W.party = PARTY({ x: W.desk[0], z: W.desk[1] }); W.playing = W.quest.items[5].got ? 1 : 0; if (W.playing) W.folk.sax.act = 'sax';
  },
  hello(W) {
    const I = W.input, t = I.device === 'touch', q = W.quest, first = !q.got() && !seen(); W.ui.say(q.done ? '<b>Good evening, courier.</b> No parcels left. The roofs are all yours.' : q.got() ? `<b>Back on the roofs.</b> ${q.left() === 1 ? 'One parcel is' : q.left() + ' parcels are'} still waiting.` :
          '<b>The night post is open.</b> Take the parcel by the tank and follow the lights.', first ? 5 : 7); if (!q.done) W.after(first ? 5 : 1, () => { W.ping = max(W.ping, 7); });
    // how to run, once there is a moment for it: never over the words that come with a parcel
    const how = () => { if (W.ui.sayT > 0) return W.after(.5, how); if (!W.quest.got()) W.ui.say(t ? '<b>Push the stick to its rim to sprint.</b> Tap jump at an edge. Walls, ducts and wires look after themselves.' : `<b>Hold ${I.chip?.('run')} to sprint, press ${I.chip?.('jump')} at an edge.</b> Walls, ducts and wires look after themselves.`, 6); }; if (first) W.after(5.3, how);
  },
  forget, things, spot, via,
  on(W, what, a) { const f = HEAR[what]; if (f) f(W, a, W.sound, W.input); },
  step(W, a) { const v = W.me.speed; if (a.x !== undefined && splash(W, a.x, a.y, a.z, min(1, v / 9))) return; if (v > 5.5 && a.x !== undefined) puff(W, a.x, a.y, a.z, v > 7.5 ? 2 : 1, .55); },
  update(W, dt) {
    const S = W.sound, me = W.me, t = W.t; W.eve?.update(dt); stormy(W, dt); W.cars(dt); moveTrains(W, dt); moveFolk(W, dt); moveVanes(W, dt); moveJobs(W, dt); swing(W, dt); rings(W, dt); level(W); W.floor.update(dt); person(W, dt); W.dust.update(dt); W.sparks.update(dt); W.swifts.update(dt); W.pigeons.update(dt);
    // the tower clock goes a little quicker than yours, a pendulum, a ball of mirrors, a crane that feels the wind
    const m = 20 + t / 8; for (const [h, n] of W.hands) { n.rotation.z = -m / 60 * 2 * PI; h.rotation.z = -(8 + m / 60) / 12 * 2 * PI; } W.pend.rotation.z = .17 * sin(t * 2.4); W.ball.rotation.y = t * .5; if (W.jib) W.jib.rotation.y = P.CRANE.ry + .10 * sin(t * .06);
    // sounds that go on, and which tune is playing
    S.rate('wind', .30 + .25 * max(0, min(1, me.y / 22))); for (const [i, q] of W.trains.entries()) S.rate('train' + i, .12 + .88 * q.v / P.TRAIN.v); W.box = max(0, (W.box || 0) - dt);
    const near = ([x, z], r) => hypot(x - me.x, z - me.z) < r, run = W.trial?.on, want = run ? 'groove' : W.box && near(P.PLACES.table, 15) ? 'box' : near(P.PLACES.party, W.tune === 'party' ? 18 : 15) && me.y > 0 ? 'party' : W.playing && near(P.PLACES.sax, W.tune === 'horn' ? 34 : 28) ? 'horn' : 'groove';
    if (want !== W.tune) { W.tune = want; S.song({ groove: W.groove, horn: W.horn, party: W.party, box: BOX }[want], { k: { groove: 1, horn: .75, party: .7, box: 1.1 }[want] }); }
  },
  sounds(W) {
    const S = W.sound, at = (n, kind, x, z, o) => S.loop(n, kind, { x, z, ...o }), [bx, bz] = P.PLACES.booth; W.tune = ''; S.scene({ room: 'roofs', key: 5, packs: ['roofs'], air: -3, music: 1.5 }); S.sing({ every: 8, kinds: ['swift', 'dove', 'swift'], k: .7 }); S.loop('wind', 'wind', { k: .55, v: .3 }); S.loop('city', 'city', { k: .5 }); S.loop('shower', 'rain', { k: .9, v: W.rain?.k || 0 }); S.loop('rush', 'rush', { k: .75, v: 0 }); S.loop('wire', 'wire', { k: .55, v: 0 });
      at('party', 'crowd', P.PLACES.party[0], P.PLACES.party[1], { k: .42, near: 6 }); at('hall', 'crowd', 1, 5, { k: .26, near: 7 }); at('reel', 'reel', bx, bz, { k: .75, near: 3 });
    for (const [i, t] of W.trains.entries()) S.loop('train' + i, 'viaduct', { get x() { return t.x; }, get z() { return max(t.s - 20, min(t.s + 20, W.me.z)); }, y: 0, k: .65, near: 7 }); P.ITEMS.filter(q => q.k === 'unit').filter((_, i) => i % 5 === 0).slice(0, 7).forEach((q, i) => at('fan' + i, 'fan', q.x, q.z, { y: q.y, k: .60, near: 3 }));
  },
  close(W) { W.ui.gauge(null); W.ui.clock(null); }
};
// their own feet, and what only they see
const hands = W => W.feet = new Flow(W.me, W, { street: P.STREET, lines: { beams: P.BEAMS, zips: P.ZIPS, poles: P.POLES } }), mineOnly = W => { for (const m of [W.trail.m, W.trail.beam]) m.layers.set(1 + W.who.n); };
// what is about one of the couriers: the parcel, the ribbon behind them, how their camera leans, the chain they are in, and the air in their ears
function person(W, dt) {
    const F = W.feet, S = W.sound, v = F.speed; jobStep(W, dt); wetFeet(W, dt); moveCatch(W, dt); W.ribbon.update(dt); if (W.input.set.shake !== false) W.R.camera.rotateZ(F.tilt || 0);
    if (!W.rode && F.ground && F.under === 'train' && (W.on2 = (W.on2 || 0) + dt) > .8) { W.rode = 1; W.ui.say('<b>You are on the train.</b> Stay low and enjoy it. Step off onto any roof beside the line.', 6); }
    // the chain you are in: what the last move was, and how many
    if (F.chain > 1) W.ui.gauge({ text: `${W.did || ''} <b>${F.chain}</b>`, bar: 'power', k: F.k, hot: F.k > .75 }); else if (W.did) { W.did = ''; W.ui.gauge(null); }
    S.rate('rush', max(0, min(1, (v - 5) / 6)) * (F.mode === 'zip' ? 1 : .75)); S.rate('wire', F.mode === 'zip' ? 1 : 0, min(1, v / 14));
}
// ---- what every move sounds, feels and looks like
const NAME = { vault: 'Vault', climb: 'Climb', slide: 'Slide', leap: 'Leap', roll: 'Roll', wall: 'Wall run', 'wall jump': 'Wall jump', balance: 'Balance', zip: 'Wire', swing: 'Swing', 'swing off': 'Swing off' },
  MOVE = { vault: ['vault', .3, .3, 90], climb: ['grab', .4, .2, 110], leap: ['whoosh', .15, .35, 90], roll: ['tumble', .45, .35, 160], wall: ['grab', .25, .4, 120], 'wall jump': ['vault', .4, .4, 90], zip: ['hook', .4, .5, 120], swing: ['pole', .45, .3, 120], 'swing off': ['whoosh', .2, .4, 90] };
const HEAR = {
  move(W, a, S, I) {
    const m = MOVE[a.name]; if (m) { S.play(m[0], { k: a.name === 'leap' ? .5 : .72 }); I.rumble(m[1], m[2], m[3]); } W.did = NAME[a.name] || a.name; if (a.n > 1) S.play('chainup', { n: a.n, k: a.clean ? 1 : .6 }); if (W.job) { W.job.moves++; if (a.clean) W.job.clean++; }
    if (a.clean && a.name !== 'leap') W.sparks.burst(a.x ?? W.me.x, (a.y ?? W.me.y) + .5, a.z ?? W.me.z, 7, 1.1, [1, .8, .4]); if (a.name === 'roll') puff(W, W.me.x, W.me.y, W.me.z, 9, 1.2); else if (a.name === 'vault' || a.name === 'climb') puff(W, W.me.x, W.me.y + .5, W.me.z, 3, .6);
  },
  chain(W, a, S) { if (chainBest(W, a.n)) { if (!(W.ui.sayT > 0)) W.ui.say(`<b>${a.n} moves without stopping.</b> Your longest chain yet.`, 4); S.play('take'); } },
  land(W, a) { if (a > 3) puff(W, W.me.x, W.me.y, W.me.z, min(10, 2 + a), min(1.4, .5 + a * .07)); },
  slide(W, a, S) { if (a) S.play('scrape'); }, zip(W, a, S) { if (!a) S.play('unhook'); },
  zipping(W, a) { if ((W.zipT = (W.zipT || 0) - a.v * .016) < 0) { W.zipT = .9; W.sparks.burst(a.x, a.y, a.z, 3, 1.6, [1, .7, .25]); } },
  wall(W, a) { void a; void W; }, grab(W, a, S) { if (a?.pole) S.play('pole', { x: a.x, y: a.y, z: a.z, k: .6 }); },
  caught(W, a) { caught(W, a); W.ribbon.cut(); if (W.job) W.job.falls++; if (!W.fell) { W.fell = 1; W.ui.say('<b>Somebody\'s washing has you.</b> It throws you straight back up. Nothing up here lets you fall far.', 5); } },
  flung(W, a, S, I) { S.play('fling'); I.rumble(.5, .7, 160); W.sparks.burst(W.me.x, W.me.y, W.me.z, 14, 2, [1, .85, .6]); }
};
void THREE;
