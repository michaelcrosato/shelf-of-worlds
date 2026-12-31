// Canyon rally: one dusty road through red rock country in the last hot hour of the day, and a small loud car.
import { THREE, wrap } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { Car } from '../../engine/play/car.js';
import { RallySet, ghostCar } from '../../engine/kit/rally.js';
import { ground, cliffs, beyond, water, shafts, mirage } from './land.js';
import { harden, ROCK, RAILS } from './solid.js';
import { Beams } from '../../engine/gfx/lampglow.js';
import { shower } from '../../engine/gfx/weather.js';
import { stop, neonMat, PLACES, lampsOn, spill } from './stop.js';
import { trestle, railway, props, Train } from './props.js';
import { plants, rollWeeds } from './plants.js';
import { folk, moveFolk } from './folk.js';
import { Dials, Race, Slides, signs, confetti, store, KEEP, PLACE } from './game.js';
import { TUNE } from './song.js';
import { Fx } from './fx.js';
import { pace, help } from './line.js';
import { more, moreSpots, moreStep } from './more.js';
import { roadside, setOut, roadStep } from './roadside.js';
import * as P from './plan.js';
import { hide } from '../../engine/play/cat.js';
const Trial = await import('../../engine/play/trial.js').then(m => m.Trial, () => null);
const { PI, sin, cos, hypot, atan2, max, min, abs, random } = Math, { LEN, AT, at, side, onRoad, land, rock, lake } = P;
const STEP = { gravel: 'gravel', sand: 'sand', lake: 'gravel', tarmac: 'stone', wood: 'wood', rock: 'stone' };

export const world = {
  two: 'free', mine: ['car', 'driver', 'dials', 'slides', 'heat', 'pop', 'load', 'was', 'stopping', 'inWater', 'ringT', 'boarded', 'q'], guest: { hair: 'curly', hat: 'sun', top: [.10, .34, .42], trim: [.92, .78, .30], pants: [.34, .24, .16], accent: [.92, .70, .24] },
  schemes: ['walk', 'car'], people: 64, bounds: P.BOUNDS, ground: (x, z) => STEP[P.under(x, z).name] || 'sand', start: [-22, 177.4, 3.12], env: [40, 14, 150],
  surfaces: ['desert', 'hardpack', 'playa', 'scree', 'strata', 'slick', 'dirt', 'asphalt', 'plastic', 'fabric', 'rubber', 'wood', 'panel', 'rust', 'shutter', 'plaster', 'concrete', 'timber', 'gravel', 'ripple', 'crust'],
  hero: { body: 'shirt', legs: 'pants', shoe: 'boot', hair: 'short', hat: 'cap', top: [.86, .82, .70], trim: [.80, .16, .05], pants: [.13, .15, .22], accent: [.80, .16, .05] },
  camera: { walk: { dist: 4.6, up: 1.46, side: .34, rest: .06, fov: 55 } }, map: { ...P.MAP, height: P.land, hres: 640, cell: 4.4, res: 1024 }, crowd: { reach: 150 },
  look: () => ({ sky: { zen: [.045, .17, .58], hor: [.98, .74, .44], gnd: [.36, .27, .24], glow: [1.35, .74, .26], disk: [70, 48, 24], sun: [-.80, .345, .43], k: [3.0, 5, 5.5, 9], ambient: 1.5, clouds: { cover: .36, tall: .55, thick: .42, scale: .34, streak: .30, lit: [3.2, 2.2, 1.35], dark: [.55, .48, .58], seed: 4.4, drift: .0004 } }, sunCol: [4.6, 3.05, 1.78], fill: [.085, .10, .20], wind: [.8, .35, .30, 0], shadow: { near: 42, far: 520, actors: 34, up: 120 }, far: 2200, near: .15, clear: 0xe0a070, haze: { density: [.00060, .0009, .05, 0], color: [.34, .27, .25], sun: [.62, .38, .18, .62], reach: 420, sky: .06 }, grade: { exposure: .52, contrast: .40, saturation: 1.05, bloomMix: .07, bloomAdd: .04, knee: 1.2, vignette: .5, grain: .012, fringe: .002, lo: [-.004, .001, .022], hi: [.012, .006, -.006] }, ao: .85 }),
  // three skies (engine/gfx/skies.js): headlights in the second, sand in the air in the third
  skies: {
    late: { name: 'Late sun', help: 'The last hot hour of the day.', set: { lamps: 0, sand: 0 } },
    dusk: { name: 'Dusk', help: 'The sun is down, the rock is still warm, and the headlights are on.', set: { lamps: 1 }, look: { sky: { zen: [.042, .115, .370], hor: [.58, .35, .42], gnd: [.060, .092, .200], glow: [1.15, .44, .14], disk: [0, 0, 0], sun: [-.86, .128, .46], k: [3.3, 5, 4.4, 9], stars: .55, ambient: 1.02, clouds: { cover: .34, lit: [1.9, .62, .36], dark: [.13, .12, .24] } }, sunCol: [.46, .23, .16], fill: [.022, .048, .128], haze: { density: [.0010, .0014, .05, 0], color: [.080, .092, .170], sun: [.44, .19, .11, .62] }, grade: { exposure: .98, contrast: .42, saturation: .92, bloomMix: .09, bloomAdd: .055, lo: [-.010, .001, .030], hi: [.012, .004, -.004] } } },
    storm: { name: 'Dust storm', help: 'The wind picks up the dry lake and carries it off down the road.', set: { sand: 1, lamps: .8 }, look: { sky: { zen: [.46, .31, .18], hor: [.74, .48, .27], gnd: [.42, .27, .17], glow: [.70, .46, .21], disk: [2.6, 1.9, 1.1], k: [2.0, 5, 4, 9], ambient: 1.0, clouds: { cover: .62, tall: 1.2, thick: 1.1, scale: .5, streak: .5, lit: [1.15, .76, .43], dark: [.44, .29, .18], seed: 7.7 } }, sunCol: [1.55, 1.0, .54], fill: [.13, .09, .06], haze: { density: [.0062, .0105, .045, 0], color: [.42, .275, .155], sun: [.62, .40, .19, .60], reach: 260, sky: .72 }, grade: { exposure: .62, contrast: .42, saturation: .98, lo: [.004, .000, .004], hi: [.010, .004, -.010] } } }
  },
  weather(W, v) { W.beams ||= new Beams(W.R, 5, { ground: [.62, .36, .20] }); W.sand ||= shower(W.R, { lean: '-.93,-.045,.36', speed: 19, long: 3.2, thick: 1.7, color: [1.9, 1.15, .62], splashes: 0, count: 1500 }); W.dark = v.lamps; if (W.spill) { W.spill.visible = v.lamps > .02; W.spill.material.uniforms.uK.value = v.lamps; } W.sand.set(v.sand); W.sound.rate('storm', v.sand); },
  *build(W) {
    harden(W.space); yield 'Laying down the rock'; yield* ground(W); yield 'Raising the walls'; yield* cliffs(W); yield* beyond(W); water(W); yield 'Opening the diner'; yield* furnish(W); yield 'Planting the cactus'; yield* plants(W); signs(W); shafts(W); mirage(W);
    yield 'Warming the engines'; W.fx = new Fx(W); W.fx.before(); W.rally = new RallySet(W, [0, 1, 2, 3]); yield; W.driver = W.crowd.person({ body: 'shirt', legs: 'pants', shoe: 'boot', hair: 'bald', hat: 'racer', gloves: true, top: [.86, .82, .70], trim: [.80, .16, .05], pants: [.13, .15, .22], accent: [.92, .30, .06], at: { x: 0, z: 0 } });
      W.driver.visible = false; folk(W); setOut(W); yield* more(W); W.ghostCar = ghostCar(W, 0);
    // the cat of this place: where it hides, where it waits for you once it knows you, and a hint for the list
    hide(W, 'canyon', [{ x: -9.5, y: 2.58, z: 152.75, ry: 2.6, pose: 'loaf' }], { meet: [-20.4, 173.8, 0], hint: 'In the heat of the day it keeps to the shade, behind the diner.' }); return {};
  },
  ready(W) {
    const c = W.car = new Car(W.me, W, { ...opts(W, 0), x: STALL[0], z: STALL[1], ry: STALL[2], enter: () => { const I = W.input; W.sound.play('rev', { k: .7 }); W.dials.show(true); W.boarded = (W.boarded || 0) + 1; if (W.boarded === 1) W.after(.1, () => W.ui.say(I.device === 'touch' ? '<b>Push the way you want to go.</b> The car does the pedals. Hold the big round button to slide.' : `<b>${chip(W, 'go')} to go, ${chip(W, 'brake')} to stop, ${chip(W, 'slide')} to slide.</b> The road is a loop. Any way round is fine.`, 7)); }, leave: () => W.dials.show(false) });
      c.i = 0; W.race = new Race(W, i => opts(W, i)); W.cars = [c, ...W.race.rivals]; W.slides = new Slides(W); W.dials = new Dials(); W.heat = 0; W.pop = 0;
    for (const q of W.cars) { solidCar(W, q); 
      W.rally.place(q.i, q); }
    W.loop = { id: 'loop', title: 'The canyon loop', words: 'One lap against the clock', look: 'gate', gates: GATES(), laps: 1, medals: [110, 120, 140], go: () => line(W), body: () => W.car, ghost: () => W.ghostCar, beside: () => { } }; if (Trial) W.trials = [new Trial(W, W.loop)]; spots(W);
  },
  see(W) { W.floor.see(); const c = W.R.camera; for (const s of W.scatters) s.pick(c.position); W.train.see(c); W.camp.visible = c.position.y > 30 || hypot(c.position.x + 299, c.position.z + 26) < 170; },
  // player two drives the amber car, so two rivals are left. It waits near the other one, or on the road beside it when player one is driving
  join(W) {
    const a = W.first.kept, lead = a.car, on = a.mover === lead, r = W.race; r.stop(); r.spare = r.rivals.pop(); r.spare.parked = true; let at = null; if (on) { const q = onRoad(lead.x, lead.z, {}), [x, z, k] = q && abs(q.d) < 30 ? side(q.s - 5, q.d > 0 ? -1.7 : 1.7) : [lead.x + 3, lead.z + 3, lead]; at = [x, z, k.ry]; }
    else for (const [e, f] of [[3.4, 0], [-3.4, 0], [3.4, -3], [-3.4, -3], [0, -5.6], [5, 2], [-5, 2], [0, 6]]) { const q = { x: lead.x + cos(lead.ry) * e + sin(lead.ry) * f, z: lead.z - sin(lead.ry) * e + cos(lead.ry) * f }; if (!(W.space.push({ ...q }, 1.7, lead.y - .2) > 0) && rock(q.x, q.z) > 2 && abs(land(q.x, q.z) - land(lead.x, lead.z)) < .8) { at = [q.x, q.z, lead.ry]; break; } }
    const c = W.car = new Car(W.me, W, { ...opts(W, 3), x: at?.[0] ?? lead.x + 4, z: at?.[1] ?? lead.z, ry: at?.[2] ?? lead.ry, enter: () => { W.sound.play('rev', { k: .7 }); W.dials.show(true); }, leave: () => W.dials.show(false) }); c.i = 3; solidCar(W, c); W.cars = [lead, c, ...r.rivals]; W.driver = W.drivers[2]; W.slides = new Slides(W); W.dials = new Dials(W.ui.box); W.heat = W.pop = W.stopping = 0;
    for (const [id, k] of [['motor', .42], ['stones', .6], ['skid', .55]]) W.sound.loop(id, id, { k }); W.sound.loop('rush', 'rush', { k: .8 }); quiet(W); if (on) { W.board(c, true); c.vx = lead.vx; c.vz = lead.vz; c.fresh = true; }
  },
  leave(W) { const c = W.car, r = W.race; r.stop(); W.dials.gone(); W.driver.visible = false; W.me.ghost = false; W.space.movers = W.space.movers.filter(s => s !== c.solid); if (r.spare) { r.rivals.push(r.spare); r.spare = null; } W.cars = [W.first.kept.car, ...r.rivals]; r.park(); for (const k of r.rivals) W.rally.place(k.i, k); },
  second(W, dt) { const c = W.car, q = onRoad(c.x, c.z, W.q ||= {}); if (q && abs(q.d) < q.w + 2) c.lastS = q.s; early(W, dt); late(W, dt); },
  hello(W) { W.ui.say('<b>Mile nine.</b> That orange car is yours. Get in, and see how sideways it goes.', 7); W.ping = 9; },
  // the way to the car first; at the wheel, a sign to drive to now and then until two are found
  lead: W => W.mover === W.feet ? W.driven ? 0 : 5 : W.race.on || W.quest.got() > 1 ? 0 : 9,
  forget() { store(KEEP.race, null); store(KEEP.slide, null); },
  spot: W => W.quest.done && !W.race.best && !W.race.on ? { x: W.flagger.x, z: W.flagger.z, y: W.flagger.y, up: 2.4 } : W.mover === W.feet ? { x: W.car.x, z: W.car.z, y: W.car.y, up: 1.8 } : null,
  // what the menu offers under "Things to do"
  things: W => { W.listed = true; return [
    { name: 'Race three rivals', help: 'Two laps of the loop. They drive the same kind of car and make the same kind of mistakes.', state: W.race.best ? PLACE[W.race.best] : '', go: () => race(W) },
    { name: 'Slide on the dry lake', help: 'Points for every metre you go sideways, and more the wider you slide.', state: W.slides.best ? W.slides.best + ' points' : '', go: () => toLake(W) },
    { name: 'Five old road signs', help: 'Each one has the name somebody gave the place. Drive up to them.', state: W.quest.done ? 'Done' : `${W.quest.got()} of ${W.quest.items.length}`, go: () => { W.app.pause?.(false); W.ping = 9; } }
  ]; },
  // (while the menu has no "Things to do" of its own, the two that start something stand here)
  menu: W => [...(W.listed ? [] : [{ name: 'Race three rivals', help: 'Two laps of the loop.', go: () => race(W) }, { name: 'Slide on the dry lake', help: 'Points for going sideways.', go: () => toLake(W) }]), { name: 'Put me back at mile nine', go: () => { W.app.pause?.(false); home(W); }, help: 'You and your car, by the diner.' }],
  use(W) { if (W.mover === W.car) getOut(W); }, bell(W) { W.sound.play('honk', { k: 1 }); for (const f of W.folk.fans) if (hypot(f.x - W.car.x, f.z - W.car.z) < 34) f.joy = max(f.joy, 1.3); },
  before(W, dt) { settle(W, dt); if (W.two) W.as(W.two, () => settle(W, dt)); },
  update(W, dt) { W.floor.update(dt); frame(W, dt); moreStep(W, dt); roadStep(W, dt); },
  sounds(W) { const S = W.sound; S.scene({ room: 'valley', key: 7, packs: ['motor'], air: -1.5 }); S.sing({ every: 9, kinds: ['wren', 'dove'], when: () => W.mover === W.feet || W.car.speed < 3 }); S.loop('wind', 'wind', { k: .5 }); S.loop('storm', 'wind', { k: 1.5 }); S.rate('storm', 0); for (const [id, k] of [['motor', .42], ['stones', .6], ['skid', .55]]) { S.loop(id, id, { k }); S.rate(id, 0, id === 'stones' ? 0 : id === 'motor' ? { rev: 0, load: 0 } : { k: 0, hard: 0 }); } S.loop('rush', 'rush', { k: .8 }); S.rate('rush', 0);
    S.loop('motor2', 'motor', { x: 0, z: 0, k: .75, near: 7 }); S.rate('motor2', 0, { rev: 0, load: 0 }); S.loop('train', 'train', { x: 0, z: 240, k: .95, near: 16 }); S.loop('fry', 'grill', { x: PLACES.diner[0], z: PLACES.diner[1] + 2, k: .7, near: 3 });
    S.loop('hum', 'hum', { x: PLACES.sign[0], z: PLACES.sign[1], k: .5, near: 3 }); S.song(TUNE(() => W.heat || 0)); },
  close(W) { W.dials.gone(); for (const id of ['motor', 'motor2', 'stones', 'skid', 'rush', 'train']) W.sound.drop(id); }
};
const chip = (W, k) => W.input.chip?.(k) || '';
const STALL = [-23.8, 167.0, .72];
function* furnish(W) {
  const g = new Geo(21), rm = new Geo(22), fl = new Geo(23), n = new Geo(24), w = new Geo(25), c = { cells: [90, 90] }; stop(W, g, rm, fl, n); yield; trestle(W, g); yield; railway(W, g, w); yield; props(W, g); roadside(W, g); yield;
  W.add(g, { ...c, bump: 1 }); yield; W.add(rm, { material: lampsOn(W), cast: false }); W.spill = spill(W); W.add(fl, { ...c, sway: [.0, .055, 0, 1], side: THREE.DoubleSide }); W.add(w, { cells: [180, 0], cast: false }); const m = new THREE.Mesh(n.geometry(), neonMat(W.R)); m.userData.noRain = true; W.root.add(m); W.neon = m; W.train = new Train(W);
    W.propTris = g.tris; tarmac(W); yield;
}
// the old piece of tarmac through the stop: broken at the edges, patched, with what is left of a line
function tarmac(W) {
  const g = new Geo(9), S0 = -84, S1 = 90, n = Math.round((S1 - S0) / 1.5), U = [-4.2, -3.0, -1.6, -.17, -.11, .11, .17, 1.6, 3.0, 4.2], st = []; g.set({ l: 'asphalt', c: [1, 1, 1], u: .3 });
    for (let i = 0; i <= n; i++) { const s = S0 + (S1 - S0) * i / n, end = min(1, min(s - S0, S1 - s) / 7); st.push(g.p.length / 3);
    for (const u of U) { const d = u, [x, z] = side(s, d), dust = P.noise(s * .16, d * .5), k = .80 + .30 * P.noise(s * .5, d), line = abs(u) < .12 && (s % 9 + 9) % 9 < 4 && P.noise(s * .7, 3) > .35;
    const old = min(1, .10 + .55 * dust * dust + (abs(u) > 3.2 ? .75 : abs(u) > 2.4 ? .3 : 0) + .8 * (1 - min(1, end * 1.4))), c = line ? [1.25, .84, .26] : [.70, .57, .50].map((v, q) => v * k * (1 - old) + [2.0, 1.38, 1.0][q] * old); // sand lies on it, thickest at the edges and the ends
      g.v(x, land(x, z) + .022, z, 0, 1, 0, d, end * 7, c, 1); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < U.length - 1; j++) { const a = st[i] + j, b = st[i + 1] + j; g.i.push(a, a + 1, b + 1, a, b + 1, b); } const mat = W.R.surface(W.tex, { bump: .6 });
  // its place on the road comes in as texture coordinates, so the crumbled edge can be worked out at every point; the grain itself is laid on by where it is
  { const f = mat.fragmentShader, m = f.indexOf('void main(){', f.indexOf('vec3 boxed(')); mat.fragmentShader = f.slice(0, m) + '#define tUv (vP.xz*.3)\nvoid main(){ { float n=vn(vP.xz*.9)*.45+vn(vP.xz*2.7)*.35+vn(vP.xz*8.1)*.2; if(abs(vUv.x)>2.75+1.35*n||vUv.y<n*5.) discard; }' + f.slice(m + 12).replaceAll('vUv', 'tUv'); } mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -4;
    for (const q of W.add(g, { cast: false, cells: [90, 0], material: mat })) q.renderOrder = 1;
}
const GATES = () => [150, 268, SL(-34), SL(120), AT.tres0 - 24, AT.arch, AT.ford + 40, AT.hair0 + 58, 1300, AT.top - 40, AT.down - 60, 1905, LEN - 90, 0].map(s => { const q = at(s); return { x: q.x, y: q.y, z: q.z, ry: q.ry, r: q.w + .9 }; }), SL = d => P.SLOT[0] + d;
function opts(W, i) {
  return { body: W.rally.frames[i], under: P.under, wet: P.wet, help, pace, bonnet: [0, .56, .74], hold: c => (c === W.car || c === W.two?.kept.car) && (W.race?.hold || W.stopping > 0), fade: i ? null : f => fade(W, f),
    home: c => { const q = onRoad(c.x, c.z, {}), s = q && abs(q.d) < 40 ? q.s : c.lastS ?? 0;
      for (let k = 0; k < 8; k++) { const [x, z, a] = side(s + k * 4, i ? (i - 2) * 1.2 : 0); if (!W.cars.some(o => o !== c && !o.parked && hypot(o.x - x, o.z - z) < 4)) return { x, z, y: a.y + 1, ry: W.race?.on || W.trial ? a.ry : abs(wrap(c.ry - a.ry)) > PI / 2 ? a.ry + PI : a.ry }; } const a = at(s);
      return { x: a.x, z: a.z, y: a.y + 1, ry: a.ry }; },
    on: (c, what, a, b) => event(W, c, what, a, b) };
}
// the picture goes dark, something happens, and it comes back
function fade(W, f) { const u = W.R.mOut.uniforms.uFade; let t = 0, done = false; W.each(dt => { t += dt; if (t < .2) u.value = 1 - t / .2; else { if (!done) { done = true; f(); } u.value = min(1, (t - .2) / .3); } return t > .5 ? (u.value = 1, true) : false; }); }
function event(W, c, what, a, b) {
  const mine = c === W.car, S = W.sound, I = W.input, at0 = { x: c.x, y: c.y, z: c.z }; if (what === 'gear') { if (mine && W.mover === c) { S.play('shift', { k: .8 }); if (c.c.go > .5 && a > 1) S.play('flutter', { k: .7 }); } return; }
  if (what === 'stuck') { if (!mine) return; if (I.assist) c.reset(true); else W.ui.say(`Wedged? ${chip(W, 'reset')} puts you back on the road.`, 3.5); return; }
  if (what === 'land') { const k = min(1, a / 9); if (k > .12) { S.play('thump', { ...at0, k: .4 + k }); W.fx.burst(c.x, c.y - .5, c.z, 6 + 16 * k, { speed: 2 + 4 * k, vx: c.vx * .4, vz: c.vz * .4 });
    if (mine) { if (k > .3) S.play('rattle', { k }); I.rumble(min(1, .3 + k), .4, 140); W.cam.shake = max(W.cam.shake, .3 + k * .6); if (b > .75) W.ui.say(`<b>${b.toFixed(1)} s in the air.</b>`, 2.4); } } return; }
  if (what === 'hit') { const k = min(1, a / 11); S.play('bang', { x: b.x, z: b.z, k: .25 + k }); if (k > .25) S.play('rattle', { x: b.x, z: b.z, k }); if (b.what === ROCK || b.what === RAILS) W.fx.sparks.burst(b.x, c.y, b.z, 6 + 20 * k | 0, 1 + k); W.fx.burst(b.x, c.y - .3, b.z, 3 + 8 * k, { speed: 2 });
    if (mine) { I.rumble(min(1, .25 + k), .6, 120 + 120 * k); W.cam.shake = max(W.cam.shake, .25 + k * .7); } return; }
  if (what === 'scrape') { S.play('bump', { ...at0, k: min(1, a / 8) }); W.fx.sparks.burst(c.x, c.y - .4, c.z, 8, 1); return; } if (what === 'reset' && mine) { W.cam.shake = 0; c.fresh = true; S.play('ok'); }
}
// ---- getting about
const free = W => W.mover === W.feet && !W.me.busy;
function getOut(W) { const c = W.car; if (c.speed > 1.6) { if (c.speed > 14) W.ui.say('Slow down first, then get out.', 2.2); else W.stopping = 2.6; return; } W.stopping = 0;
  if (W.race.on) { W.race.quit(c); } for (const [e, f] of [[1.55, .1], [-1.55, .1], [0, -2.7], [0, 2.8]]) { const x = c.x + cos(c.ry) * e + sin(c.ry) * f, z = c.z - sin(c.ry) * e + cos(c.ry) * f, y = W.space.floor(x, z, c.y);
  if (rock(x, z) > .5 && abs(y - c.y + .57) < 1.0) { c.vx = c.vz = 0; W.off(x, z, c.ry); W.sound.play('click'); W.goal(); return; } } W.ui.say('There is no room to get out here.', 2.2); }
function parkAll(W) { W.race.stop(); W.race.park(); }
function takeSeat(W, x, z, ry, y) { const c = W.car; W.me.busy = false; if (W.mover !== c) W.board(c); c.put(x, z, ry, y); c.fresh = true; W.cam.snap(W.me, ry + PI); }
function line(W) { if (!W.who.n) parkAll(W); const [x, z, q] = side(LEN - 15, W.two ? (W.who.n ? 1.8 : -1.8) : 0); takeSeat(W, x, z, q.ry, q.y + 1); }
function race(W) { W.app.pause?.(false); W.as(W.first, () => W.race.start()); }
function toLake(W) { W.app.pause?.(false); W.trial?.stop?.(); parkAll(W); takeSeat(W, 122, 126, 2.4); W.as(W.two, () => { if (W.who.n) { W.trial?.stop?.(); takeSeat(W, 126, 129, 2.4); } }); W.ui.say(`<b>Nothing to hit for a long way.</b> Get up some speed, turn in, and use ${chip(W, 'slide') || 'the slide button'} to let the back go.`, 6); }
function home(W) { W.trial?.stop?.(); parkAll(W); const c = W.car; if (W.mover === c) { c.vx = c.vz = 0; W.board(W.feet, true); } c.put(...STALL); const s = W.def.start; W.off(s[0], s[1], s[2]); W.cam.snap(W.me); }
function spots(W) {
  const S = W.spots, say = (who, l) => { let i = -1; return () => { i = (i + 1) % l.length; W.ui.say(`<b>${who}:</b> "${l[i]}"`, 6.5); W.sound.play('ui'); }; }, by = (p, r = 1.9) => ({ at: p, r }), f = () => free(W);
  S.add({ get at() { return W.car; }, r: 2.7, tall: 3, label: 'Get in', when: f, use: () => { W.sound.play('click'); W.board(W.car); W.driven = true; W.goal(); W.ping = 8; } }); S.add({ ...by(W.flagger, 2.2), label: 'Start the race', when: f, use: () => race(W) });
  S.add({ ...by(W.cook), when: f, label: 'Talk to the cook', use: say('Cook', ['Pie is on the house if you bring the car back in one piece. Nobody has had free pie yet.', 'Somebody named every rock out there and put up signs. I know of five. The wind has most of them leaning.', 'If you see a train, wave. The driver gets lonely.']) });
  S.add({ ...by(W.mech), when: f, label: 'Talk to the mechanic', use: say('Mechanic', ['Turn in early, pull the handbrake, then catch it. The car wants to help you, so let it.', 'I found that left wing in a ditch. It is a better wing than the one it had.', 'Lift off before the slot. It is wider than it looks, but not by much.', 'Take the ford slowly or take it very fast. In between you just get wet.']) });
  let pats = 0; S.add({ x: W.dogAt[0], z: W.dogAt[1], r: 1.7, when: f, label: 'Pat the dog', use: () => { pats++; W.sound.play(pats % 4 === 3 ? 'bark' : 'ui', { k: .4 }); W.ui.say(['One ear moves. The rest of the dog does not.', 'The tail goes twice. That is a lot, in this heat.', 'The dog sighs like a very old engine.', '"Woof," says the dog, without opening an eye.'][(pats - 1) % 4], 4); } });
  moreSpots(W, say, by, f);
}
// a car left standing keeps its springs and brakes until it is still
function settle(W, dt) { const c = W.car; if (W.mover !== c && !(c.idle2 > 1.5)) { c.held = false; c.drive(dt, { steer: 0, go: 0, brake: 0, hand: 1 }); c.idle2 = c.speed < .05 ? (c.idle2 || 0) + dt : 0; } else if (W.mover === c) c.idle2 = 0; }
// something to bump into for whoever is on foot
function solidCar(W, q) { q.solid = W.space.mover(Object.defineProperties({ hw: .9, hd: 1.95, y0: 0, y1: 0, cam: false }, { x: { get: () => q.x }, z: { get: () => q.z }, c: { get: () => cos(q.ry) }, s: { get: () => sin(q.ry) }, y0: { get: () => q.y - .6 }, y1: { get: () => q.y + .9 }, v: { get: () => [q.vx, q.vz] }, off: { get: () => W.mover !== W.feet } })); }
const quiet = W => { for (const id of ['motor', 'stones', 'skid', 'rush']) W.sound.rate(id, 0, id === 'motor' ? { rev: 0, load: 0 } : id === 'skid' ? { k: 0, hard: 0 } : 0); };
// is a player at this wheel?
const driven = (W, k) => k === W.car ? W.mover === k : k === W.two?.kept.car && W.two.kept.mover === k;
// ---- every frame
function frame(W, dt) {
  const c = W.car, S = W.sound, driving = W.mover === c, q = onRoad(c.x, c.z, W.q ||= {}); if (q && abs(q.d) < q.w + 2) c.lastS = q.s; W.race.update(dt); early(W, dt);
  for (const k of W.cars) { const seen = !k.parked || hypot(k.x - W.me.x, k.z - W.me.z) < 110; const mine = k === c || k === W.two?.kept.car; if (!k.parked && (!mine || driven(W, k))) W.fx.car(k, dt, mine); if (seen || !k.was) { W.rally.place(k.i, k, k.c.brake > .1 && k.gear > 0 && !k.parked ? 1 : 0); k.was = true; } }
  W.race.rivals.forEach((r, i) => { const p = W.drivers[i]; p.visible = !r.parked && hypot(r.x - W.me.x, r.z - W.me.z) < 80; if (p.visible) W.rally.seat(r.i, p, r); });
  late(W, dt); W.fx.update(dt); W.train.update(dt); rollWeeds(W, dt); moveFolk(W, dt); W.fan.rotation.z += dt * 1.7; const cam = W.R.camera.position; for (const s of W.scatters) s.pick(cam); W.rally.trim(); if (W.beams) { W.beams.begin(W.dark || 0); if (W.dark > .004) for (const k of W.cars) if (!k.parked || k === W.car || k === W.two?.kept.car) W.beams.add(k); W.beams.end(); }
}
// for each driver: before the cars are put in place, and after
function early(W, dt) {
  const c = W.car, driving = W.mover === c; W.slides.update(dt);
    if (W.stopping > 0) { W.stopping -= dt; if (!driving) W.stopping = 0; else if (c.speed < 1.4) getOut(W); } // asked to get out while rolling: the brakes go on first
  W.lookForSigns();
}
function late(W, dt) {
  const c = W.car, S = W.sound, driving = W.mover === c;
  if (driving) { W.me.ghost = true; W.driver.visible = !(W.cam.zoom < .8) || !!W.two; W.rally.seat(c.i, W.driver, c); } else { W.me.ghost = false; W.driver.visible = false; }
  // through the ford: rings on the water and a splash as you go in
  if (c.wetness > .05 && c.speed > 2) { if ((W.ringT = (W.ringT || 0) - dt) < 0) { W.ringT = .16; W.ring(c.x, c.z, min(1, c.speed / 14)); } if (!W.inWater) { W.inWater = true; S.play('splash', { k: min(1.4, .4 + c.speed / 18) }); W.input.rumble(.4, .7, 220);
    W.fx.splash(c.x + sin(c.ry) * 1.6, c.y - .4, c.z + cos(c.ry) * 1.6, 12 + c.speed, min(1.3, .5 + c.speed / 22)); } } else W.inWater = false;
  sound(W, dt, driving); if (driving) W.dials.draw(dt, c, W.race.line() || W.slides.line());
}
function sound(W, dt, on) {
  const S = W.sound, c = W.car, v = c.speed; W.heat += ((on ? min(1, v / 31 + (W.race.on ? .2 : 0)) : .10) - W.heat) * min(1, dt * .8);
    if (on) { const load = c.lift > 0 ? 0 : c.gear ? c.c.go : c.c.brake; W.load = (W.load || 0) + (load - (W.load || 0)) * min(1, dt * 14); S.rate('motor', .34 + .50 * W.load + .16 * c.rev, { rev: c.rev, load: W.load }); if (load < .05 && c.rev > .52 && W.was > .4) W.pop = .9;
    W.was = load > .05 ? load : max(0, (W.was || 0) - dt * 3); if (W.pop > 0) { W.pop -= dt;
    if (random() < dt * 9 * c.rev) { S.play('pop', { k: .5 + .5 * c.rev }); const M = c.body.matrixWorld.elements; W.fx.sparks.burst(M[0] * -.46 + M[4] * -.30 + M[8] * -2.0 + M[12], M[1] * -.46 + M[5] * -.30 + M[9] * -2.0 + M[13], M[2] * -.46 + M[6] * -.30 + M[10] * -2.0 + M[14], 3, .5);
    } } } else S.rate('motor', 0, { rev: 0, load: 0 });
  const u = c.w[2].u.name, loose = u === 'tarmac' ? .22 : u === 'wood' ? .6 : u === 'lake' ? .6 : 1, g = on && c.on ? min(1, v / 24) : 0; S.rate('stones', g * loose, g); const sl = on && c.on ? min(1, max(0, c.slip - .12) * 1.5) * min(1, (v + c.w[2].spin) / 5) : 0;
    S.rate('skid', sl, { k: min(1, v / 25), hard: u === 'tarmac' ? 1 : u === 'wood' ? .4 : 0 }); S.rate('rush', on ? min(1, (v / 36) ** 2) : 0);
  if (W.who.n) return; if ((W.hawkT = (W.hawkT ?? 14) - dt) < 0) { W.hawkT = 22 + random() * 40; if (v < 14) S.play('hawk', { k: .5 }); } // now and then something calls, high up
  let r = null, d = 70; for (const k of W.race.rivals) if (!k.parked) { const e = hypot(k.x - W.me.x, k.z - W.me.z); if (e < d) { d = e; r = k; } } const l = S.loops?.get?.('motor2');
    if (r && l) { l.o.x = r.x; l.o.y = r.y; l.o.z = r.z; S.rate('motor2', .5 + .5 * r.c.go, { rev: r.rev, load: r.c.go }); } else S.rate('motor2', 0, { rev: 0, load: 0 });
}
void atan2; void lake; void confetti; void AT; void land;
