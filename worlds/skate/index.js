// Skate yard: an old swimming bath without a roof, dry for thirty years, on the last warm evening of summer.
import { THREE } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { tints } from '../../engine/gfx/foliage.js';
import { Sparks, motes, steam } from '../../engine/gfx/weather.js';
import { Dust } from '../../engine/gfx/dust.js';
import { Glows, lampLit } from '../../engine/gfx/lampglow.js';
import { sculpted } from '../../engine/kit/dogs.js';
import { hide } from '../../engine/play/cat.js';
import * as P from './plan.js';
import { pools } from './pools.js';
import { yard, boardShape, RADIO, SHEET } from './yard.js';
import { bath } from './bath.js';
import { town, moveTrain } from './town.js';
import { lights } from './lights.js';
import { hands, MINE, HEAR, person, boards, riding, hopOn, stepOff } from './ride.js';
import { folk, moveFolk, FRIENDS } from './folk.js';
import { story, begin, stepStory, judge, keep, taught } from './story.js';
import { signs, stepSigns, stepTwo, counted, trials, things } from './game.js';
import { catBoard, stepCat } from './cat.js';
import { write, learnt } from './book.js';
import { HOURS, weather, water } from './hours.js';
import { TUNE, FAREWELL, MORNING } from './song.js';
const { PI, sin, max, min, hypot } = Math;
export const world = {
  schemes: ['walk', 'board'], people: 42, bounds: P.BOUNDS, ground: (x, z) => P.FOOT[P.kind(x, z)] || 'stone', start: P.START, env: [-6, 2.4, 6],
  surfaces: ['tile', 'concrete', 'litter', 'dirt', 'brick', 'ashlar', 'plaster', 'asphalt', 'sidewalk', 'wood', 'plastic', 'fabric', 'rubber', 'rust', 'pantile', 'bark', 'grass', 'panel', 'shutter'], leaves: ['broad'],
  hero: { body: 'tee', legs: 'pants', shoe: 'sneaker', hair: 'messy', top: [.92, .44, .16], trim: [.95, .88, .70], pants: [.12, .20, .26], accent: [.50, .88, .78] },
  two: 'free', mine: MINE, guest: { hair: 'curly', top: [.14, .50, .56], trim: [1.0, .86, .50], pants: [.36, .24, .16], accent: [1.0, .6, .24] },
  map: { ...P.MAP, height: P.high, hres: 512, cell: 1.6 }, crowd: { reach: 90 }, skies: HOURS, weather,
  look: () => ({ dress: m => lampLit(m), sky: { zen: [.060, .175, .50], hor: [.92, .60, .42], gnd: [.34, .27, .25], glow: [1.7, .80, .26], disk: [80, 46, 18], sun: [-.86, .285, .42], k: [2.7, 5, 4.4, 9], ambient: 1.18, clouds: { cover: .42, tall: .8, thick: .7, scale: .40, streak: .5, lit: [3.4, 1.95, 1.05], dark: [.50, .40, .54], seed: 5.3, drift: .0005 } }, sunCol: [5.0, 2.85, 1.22], fill: [.13, .10, .12], wind: [.7, .3, .22, 0], shadow: { near: 26, far: 110, actors: 22, up: 60 }, far: 900, near: .1, clear: 0xe8b080, haze: { density: [.0014, .0024, .07, 0], color: [.27, .23, .26], sun: [.80, .43, .19, .66], reach: 150, sky: .08 }, grade: { exposure: .53, contrast: .44, saturation: 1.12, bloomMix: .085, bloomAdd: .045, knee: 1.1, vignette: .48, grain: .012, fringe: .002, lo: [-.002, .001, .016], hi: [.018, .006, -.012] }, ao: .85 }),
  *build(W) {
    P.solid(W.space); yield 'Letting the water out'; yield* pools(W); yield 'Nailing doors together'; yield* yard(W); yield 'Sweeping the terrace'; yield* bath(W); yield* town(W); lights(W); yield; signs(W); water(W); yield 'Inviting everyone'; yield* sculpted(); folk(W); yield; story(W);
    // every board in one drawing call, each with a colour of its own
    const g = new Geo(51); boardShape(g, [1.3, 1.3, 1.3]); W.boardMax = 24; const geo = g.geometry(); geo.setAttribute('iTint', tints(Array.from({ length: 24 }, (_, i) => [[1.0, .42, .16], [.22, .70, .66], [1.0, .74, .22], [.86, .26, .30], [.42, .46, .80], [.50, .72, .36]][i % 6].concat(0)))); W.boards = new THREE.InstancedMesh(geo, W.mat({ tint: 1 }), 24); W.boards.frustumCulled = false; W.boards.count = 0; W.R.add(W.boards, { actor: true, cast: true });
    { const b = new Geo(52), S = SHEET; b.set({ l: 'plastic', c: [1.6, 1.45, 1.1], g: 1.5 }); b.push(S.x, S.y, S.z + .2).patch([-S.w / 2 + .2, -S.h / 2 + .3, 0], [S.w - .4, 0, 0], [0, S.h - .6, 0]).pop(); W.beam = W.add(b, { actor: true, cast: false }); W.beam.visible = false; }
    W.sparks = new Sparks(W.R, { count: 110, size: .022, gravity: 5, fade: 1.8 }); W.dust = new Dust(W.R, { count: 220 }); motes(W.R, { count: 240, size: .007, box: 18, fall: .04, wind: .3, sway: .5, color: [1.3, .95, .55], alpha: .5, sunK: .9 }); motes(W.R, { count: 26, size: .05, box: 22, fall: .32, wind: .5, sway: 1.4, shape: 'leaf', color: [.95, .62, .20], alpha: 1, sunK: .8 });
    // the cat of this place: it can ride, and will not be asked twice
    hide(W, 'skate', [{ x: 30.0, z: -25.2, y: 0, ry: .6, pose: 'loaf' }, { x: 27.4, z: -25.4, ry: -.4 }], { meet: [-5.6, 6.2, .4], hint: 'It likes to be looked for among the changing cabins, behind the long bench.' }); catBoard(W, [31.1, -24.6, .5], [-5.0, 6.9, .4]); return {};
  },
  first(W) { return hands(W); },
  ready(W) { W.trials = trials(W); { const L = learnt(), T = W.app.input.touch; T.keep = true; /* you step onto the board under your own thumb: the stick must not let go */ T.quiet = new Set(L.length ? W.quest.got() > 1 ? [] : ['grab'] : ['flip', 'grab']); } W.glows = new Glows(W.R, W.posts); W.liveK = 0; W.tune = ''; const lively = () => min(1, max(W.trial?.on || W.two2 ? .5 : .08, W.liveK || 0)); W.songs = { tune: TUNE(lively), farewell: FAREWELL(lively), morning: MORNING(() => .5) }; if (keep('film')) W.quest.o.after = 'The film is in the can'; },
  hello(W) { if (W.quest.done) W.ui.say(keep('film') ? '<b>One more evening.</b> The yard is yours, and the film can always use another take.' : '<b>Mara:</b> "Everybody is waiting at the top of the big steps."', 6); else begin(W); W.ping = 9; },
  join(W) { hands(W); W.got = true; for (const l of ['wheeltile', 'wheelwood', 'wheelstone', 'wheeltar', 'truckbar', 'truckrim', 'rush']) W.sound.loop(l, l, { k: .7, v: 0 }); if (riding(W)) return; W.me.y = W.space.floor(W.me.x, W.me.z, 2); hopOn(W, true); W.deck.place(W.me.x, W.me.z, W.me.ry, 0); }, leave(W) { W.match = null; W.deck?.end?.(true); }, second(W, dt) { person(W, dt); stepSigns(W, dt); },
  lead: W => W.show || W.trial?.on || W.two2 || W.quest.done && keep('film') ? 0 : !W.got ? 5 : W.scene && riding(W) ? 24 : 9,
  spot(W) { const m = W.markAt; if (m && !m.got) return m; if (W.quest.done && !keep('film')) return { x: -14.6, z: -27.8, y: P.TERR.h, up: 2 }; return null; },
  via: (W, it) => W.scene && riding(W) && hypot(it.x - W.me.x, it.z - W.me.z) < 15 ? null : W.paths?.to(W.me, it), /* what a scene is about lies in the open: straight at it */
  things, forget(W) { for (const k of ['board', 'film', 'signs', 'two', 'chain', 'kids', 'tricks']) keep(k, null); void W; },
  // by touch the button for getting on and off has to be there to be found
  alone(W) { if (W.input.device !== 'touch' || W.show || W.me.busy || !W.got) return ''; if (riding(W)) return W.deck.mode === 'roll' && W.deck.speed < 1.4 && W.quest.got() ? 'Step off' : ''; return W.me.act !== 'float' && W.feet.ground ? 'Ride' : ''; },
  use(W) { if (W.show || W.me.busy) return; if (riding(W)) stepOff(W); else if (W.got && W.me.act !== 'float' && W.feet.ground) hopOn(W); },
  on(W, what, a) { HEAR[what]?.(W, a, W.sound, W.input); if (W.lesson) taught(W, what, a); if (what === 'line') counted(W, a); if (what === 'trick') write(W, [a.name]); if (what === 'line' || what === 'trick') W.liveK = min(1, (W.liveK || 0) + (what === 'trick' ? .13 : .1)); if (what === 'edge' || what === 'touch' || what === 'trick' || what === 'drop') judge(W, [what, a]); },
  update(W, dt) {
    moveTrain(W, dt); moveFolk(W, dt); W.grove.update(W.R.camera, W.me); W.liveK = max(0, (W.liveK || 0) - dt * .055); person(W, dt); stepStory(W, dt); stepSigns(W, dt); stepTwo(W, dt); stepCat(W, dt); W.match?.step(W, dt); boards(W); W.sparks.update(dt); W.dust.update(dt); W.glows?.near?.(W.R.camera); W.pool?.(dt);
    // a mark that was asked for goes once you are there
    { const m = W.markAt; if (m && (m.got || hypot(m.x - W.me.x, m.z - W.me.z) < 2.6)) W.markAt = null; }
    const want = W.show ? 'farewell' : W.skies?.now === 'morning' ? 'morning' : 'tune'; if (want !== W.tune) { W.tune = want; W.sound.song(W.songs[want], { k: 1 }); } W.sound.rate('train', (W.trainV || 0) * .8);
  },
  see(W) { W.grove.update(W.R.camera, W.me); W.glows?.near?.(W.R.camera); },
  sounds(W) {
    const S = W.sound; W.tune = ''; S.scene({ room: 'street', key: 7, packs: ['deck'], air: -3, music: 1.5 }); S.sing({ every: 7, kinds: ['swift', 'dove', 'swift', 'robin'], k: .7 }); S.loop('leaves', 'leaves', { k: .5, v: .5 }); S.loop('city', 'city', { k: .4 }); S.loop('people', 'crowd', { x: -4, z: 13, k: .32, near: 6 }); S.loop('train', 'viaduct', { x: -80, z: 0, y: 8, k: .8, near: 20, v: 0 });
    for (const l of ['wheeltile', 'wheelwood', 'wheelstone', 'wheeltar']) S.loop(l, l, { k: .8, v: 0 }); S.loop('truckbar', 'truckbar', { k: .8, v: 0 }); S.loop('truckrim', 'truckrim', { k: .85, v: 0 }); S.loop('rush', 'rush', { k: .6, v: 0 }); void RADIO;
  },
  close(W) { W.ui.gauge(null); W.ui.clock(null); W.cam.mind = null; W.sound.drop('reel'); W.app.input.on.swipe = []; W.app.input.on.fling = []; W.app.input.touch.quiet = null; W.app.input.touch.keep = false; for (const f of FRIENDS) f.p = f.make = f.tape = null; }
};
void steam; void sin; void PI;
