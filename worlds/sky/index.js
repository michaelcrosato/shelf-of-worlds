// Sky islands: sunrise over an endless sea of cloud. You carry the morning post between seven floating islands under a cloth wing.
import { moreStep, moreSpots } from './more.js';
import { THREE } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { Clouds } from '../../engine/gfx/clouds.js';
import { Sparks } from '../../engine/gfx/weather.js';
import { Glide, Edgewalk } from '../../engine/play/glide.js';
import { isles, dress } from './isles.js';
import { build } from './build.js';
import { movers, ghostWing, WingRig } from './ship.js';
import { airs, Trails } from './air.js';
import { folk, landed, swingStep, store, things } from './folk.js';
import { trials } from './rings.js';
import { Cup, Dash, KEY as CUP } from './cup.js';
import { GALLOP } from './song.js';
import { nearby, edges, nearStep } from './near.js';
import './calls.js';
import { AIR, HOME } from './song.js';
import { mood } from '../../engine/audio/score.js';
import { MAP, BOUNDS, SEA, MID, FLOW, height, kind, solid, air, at, isle, sm } from './plan.js';
import { hide } from '../../engine/play/cat.js';
const { PI, sin, cos, max, min, abs, hypot } = Math, DIP = SEA + 16;

export const world = {
  two: 'free', mine: ['wing', 'wingrig', 'trail', 'roll', 'bagItem', 'swinging', 'swT', 'leaning', 'white', 'whiteK', 'looked', 'last', 'touched', 'flown', 'mushed'],
  guest: { hair: 'curly', hat: 'goggles', scarf: 'long', top: [.66, .30, .10], trim: [.94, .88, .74], accent: [.10, .30, .66], pants: [.20, .18, .22] },
  schemes: ['walk', 'glide'], people: 34, bounds: BOUNDS, ground: kind, start: [0, 241, PI], env: [0, 14, 236],
  surfaces: ['grass', 'rock', 'dirt', 'snow', 'wood', 'timber', 'plastic', 'fabric', 'rubber', 'panel', 'bark', 'limewash', 'shingle', 'card', 'ashlar'],
  leaves: [['broad', [.150, .255, .085]], 'willow', 'needle', ['blossom', [1.0, .40, .52]], 'ivy', ['flower', [1, 1, 1]], 'fern', 'reed'],
  hero: { body: 'coat', legs: 'pants', shoe: 'boot', hair: 'short', hat: 'goggles', bag: '', scarf: 'long', glowPower: 0, top: [.16, .30, .46], trim: [.95, .72, .30], glow: [.75, .74, .68], accent: [.95, .36, .16], pants: [.26, .19, .16], hairc: [.16, .08, .05] },
  map: { ...MAP, height, cell: 2.4 },
  look: R => { const C = new Clouds(R, { y: SEA, height: 84, towers: [[-250, -30, -60, 74, 62, 1], [205, -26, 70, 58, 56, 2], [30, -34, -330, 90, 70, 3], [-30, -52, 110, 30, 24, 4], [250, -10, -260, 80, 66, 5]], tlit: [3.3, 2.0, 1.12], tdark: [.42, .43, .72], lit: [2.75, 1.52, .74], glow: [2.5, 1.10, .38], shade: [.30, .36, .68], deep: [.07, .13, .40] }); return { clouds: C, dress, light: 'sun', sky: { zen: [.085, .23, .64], hor: [1.06, .72, .54], gnd: [.60, .48, .56], glow: [1.7, .86, .34], disk: [240, 150, 70], sun: [-.80, .215, -.56], k: [3.0, 5, 4.4, 9], ambient: 1.42, clouds: { cover: .40, tall: .7, thick: .7, scale: .5, streak: .32, lit: [3.3, 2.05, 1.42], dark: [.50, .50, .78], seed: 8.1, drift: .0003 } }, sunCol: [5.0, 2.9, 1.45], fill: [.16, .145, .22], wind: [.8, .3, .5, 0], shadow: { near: 32, far: 330, actors: 26, up: 90 }, far: 8000, near: .2, clear: 0xe0a890, crisp: true, haze: { density: [.00030, .0060, .065, 0], color: [.33, .31, .46], sun: [.60, .33, .17, .64], reach: 520, sky: .06, own: C.haze() }, grade: { exposure: .56, contrast: .40, saturation: 1.17, bloomMix: .09, bloomAdd: .045, knee: 1.3, vignette: .45, grain: .010, fringe: .002, lo: [-.004, .000, .018], hi: [.020, .007, -.014] }, ao: .8 }; },
  // three skies (engine/gfx/skies.js). The sea of cloud has colours of its own, so they stand in `set`
  skies: {
    sunrise: { name: 'Sunrise', help: 'The first warm light, from low over the clouds.', set: { night: 0, tlit: [3.3, 2.0, 1.12], tdark: [.42, .43, .72], lit: [2.75, 1.52, .74], glow: [2.5, 1.10, .38], shade: [.30, .36, .68], deep: [.07, .13, .40] } },
    midday: { name: 'Midday', help: 'High sun, white clouds, and you can see for ever.', set: { tlit: [2.9, 2.75, 2.5], tdark: [.50, .60, .84], lit: [2.35, 2.2, 1.95], glow: [1.15, 1.02, .82], shade: [.42, .56, .86], deep: [.13, .26, .56] }, look: { sky: { zen: [.050, .20, .62], hor: [.48, .68, .92], gnd: [.55, .64, .78], glow: [.62, .54, .38], disk: [240, 215, 170], sun: [-.46, .84, -.30], k: [3.0, 8, 5, 9], ambient: 1.15, clouds: { cover: .38, lit: [2.7, 2.6, 2.45], dark: [.60, .72, .92] } }, sunCol: [4.7, 4.2, 3.45], fill: [.12, .145, .19], haze: { density: [.00026, .0042, .065, 0], color: [.33, .43, .60], sun: [.34, .30, .23, .60] }, grade: { exposure: .465, contrast: .42, saturation: 1.12, lo: [-.004, .001, .012], hi: [.010, .006, -.006] } } },
    moon: { name: 'Moonlight', help: 'Lanterns below, stars above, and silver in between.', set: { night: 1, tlit: [.42, .56, .86], tdark: [.045, .066, .145], lit: [.34, .47, .76], glow: [.16, .24, .42], shade: [.048, .078, .172], deep: [.012, .025, .075] }, look: { sky: { zen: [.0095, .021, .066], hor: [.052, .090, .185], gnd: [.045, .068, .135], glow: [.07, .11, .19], disk: [5.4, 6.0, 7.0], sun: [-.62, .47, -.63], k: [2.8, 8, 5, 9], stars: 2.3, moon: 1, ambient: 1.75, clouds: { cover: .34, lit: [.30, .40, .60], dark: [.030, .046, .098] } }, sunCol: [.40, .56, .94], fill: [.022, .031, .060], haze: { color: [.036, .055, .115], sun: [.10, .14, .24, .58] }, grade: { exposure: 1.02, contrast: .38, saturation: 1.10, bloomMix: .08, bloomAdd: .06, lo: [-.003, .000, .012], hi: [.004, .003, .002] } } },
    dusk: { name: 'Lantern dusk', help: 'The last of the sun along the clouds, and the lamps coming up.', set: { night: .62, dusk: 1, tlit: [2.5, 1.06, .50], tdark: [.10, .135, .32], lit: [1.42, .66, .38], glow: [1.9, .62, .22], shade: [.082, .118, .30], deep: [.022, .045, .15] }, look: { sky: { zen: [.018, .060, .21], hor: [.50, .31, .25], gnd: [.13, .135, .25], glow: [1.7, .60, .16], disk: [90, 38, 12], sun: [-.90, .115, -.42], k: [3.4, 5, 4.2, 9], stars: .7, ambient: 1.5, clouds: { cover: .42, lit: [2.3, .98, .54], dark: [.105, .125, .27] } }, sunCol: [3.3, 1.38, .54], fill: [.060, .075, .15], haze: { density: [.00030, .0060, .065, 0], color: [.095, .105, .19], sun: [.42, .165, .075, .62] }, grade: { exposure: .84, contrast: .40, saturation: 1.14, bloomMix: .09, bloomAdd: .055, lo: [-.004, .000, .016], hi: [.018, .006, -.012] } } }
  },
  weather(W, v) { W.clouds.paint(v); W.dusk = v.dusk || 0; W.night = v.night; }, turned(W) { W.clouds.shade(); },
  *build(W) {
    const S = W.space; W.clouds = W.look.clouds; yield 'Rolling out the clouds'; yield* W.clouds.open(); S.height = height; S.solid = (x, y, z) => solid(x, y, z, S);
    // the view stops at rock, walls and cloth, but looks past thin things
    S.inside = (x, y, z, r = 0) => solid(x, y, z, S, 1) < r; S.clear = (ax, ay, az, bx, by, bz, r = .22) => { const L = hypot(bx - ax, by - ay, bz - az) || 1; for (let t = .35; t < L;) { const k = t / L, d = solid(ax + (bx - ax) * k, ay + (by - ay) * k, az + (bz - az) * k, S, 1); if (d < r) return max(0, (t - .3) / L); t += max(.25, d * .75); } return 1; };
    const g = W.g = new Geo(5); yield* build(W); yield* isles(W); W.cup = new Cup(W); W.add(g, { cells: [110, 110] }); yield* movers(W); yield 'Calling the others in'; yield* W.cup.cast(); yield 'Warming the air'; airs(W); yield* nearby(W); W.sparks = new Sparks(W.R, { count: 120, size: .06, gravity: 2.0, fade: .8 }); { const lively = mood(W, 30), lift = () => max(W.mover === W.feet ? .3 * min(1, W.me.speed / 6) : .5, lively()); W.tunes = { air: AIR(lift), home: HOME(lift), race: GALLOP(() => W.trial?.rank || W.cup.now?.rank || 6, () => W.cup.all?.length || 6) }; }
    // the cat of this place: where it hides, where it waits for you once it knows you, and a hint for the list
    hide(W, 'sky', [{ x: 72.4, z: -151.6, ry: .6, pose: 'sit' }, { x: 70.5, z: -150.2, ry: 0 }], { meet: [1.8, 237.4, .3], hear: 70, hint: 'There is a small island with a hut and no post box, past the town. Nobody goes there. Nobody on foot.' }); return {};
  },
  first(W) {
    W.input.touch.keep = true;
    W.feet = new Edgewalk(W.me, W, W.def.walk); W.wing = new Glide(W.me, W, { solid: W.space.solid, air, sea: DIP, top: 128, home: () => beside(W), range: { ...MID, told: () => W.ui.say('<b>The wind leans on you out here.</b> It wants you home by breakfast.', 4) } });
    W.fly = o => { W.wing.start(o); W.board(W.wing, true); W.on('open', W.wing); }; folk(W); moreSpots(W); edges(W); W.cup.spots(); W.cup.dress(); if (W.bag) W.bagItem.off = false; return W.feet;
  },
  ready(W) { W.glowing = 0; W.trials = trials(W, ghostWing(W)); if (W.away) { W.ship.go(); W.ship.s = 240; W.ship.round = 1; W.ship.v = 6; const p = W.ship.path[24]; W.ship.x = p[0]; W.ship.y = p[1]; W.ship.z = p[2]; } for (const f of W.anim) f(1 / 60, W.t); },
  // player two has a wing of their own, blue and white, and starts beside player one: on foot, or already in the air
  join(W) {
    const a = W.first.kept, w = a.wing, up = a.mover === w && !w.gust; W.kit2 ||= { rig: new WingRig(W, true), trail: new Trails(W) }; W.wingrig = W.kit2.rig; W.trail = W.kit2.trail; W.last = a.last; W.feet = new Edgewalk(W.me, W, W.def.walk); W.wing = new Glide(W.me, W, { ...w.o, home: () => beside(W) }); W.me.items = [W.roll = { ...a.roll, m: null, off: false }, W.bagItem = { ...a.bagItem, m: null, off: !W.bag }];
    W.sound.loop('wind', 'wind', { k: .9, v: 0 }); W.sound.loop('rush', 'rush', { k: .75, v: 0 }); W.sound.loop('cloth', 'cloth', { k: .34, v: 0 }); if (up) { W.wing.start({ x: w.x + cos(w.ry) * 11, y: w.y + 1.5, z: w.z - sin(w.ry) * 11, ry: w.ry, v: w.v, open: 1, pitch: w.pitch }); W.wing.v = w.v; W.board(W.wing, true); W.wing.seat(0); }
  },
  leave(W) { W.kit2.rig.k = 0; W.kit2.rig.update(0, null); W.kit2.rig.G.visible = false; W.kit2.trail.clear(); W.kit2.trail.m.visible = false; if (W.swing.by === W.who) W.swing.by = null; W.swinging = false; W.me.busy = false; },
  second(W, dt) { swingStep(W, dt); airborne(W, dt); inCloud(W, dt); hear(W, dt); },
  see(W) { W.clouds.update(W.R.camera, 0); near(W); },
  hello(W) { W.ui.say(W.home ? W.cup.K.best.roots ? '<b>Good morning, post.</b> No letters today. The wing is rolled and dry.' : '<b>Good morning, post.</b> No letters today, but the Cloud Cup is on. The board is by the ramp.' : W.bag ? '<b>Back to the round.</b> ' + (W.quest.left() === 1 ? 'One letter is' : W.quest.left() + ' letters are') + ' still in the bag.' : '<b>First light, and the post is in.</b> Pick up the bag beside the hut, then run off the end of the ramp.', 8); if (!W.home) W.ping = 9; },
  // a mark on the next place to go: it stays up in the air until you have learned to find your way
  lead: W => W.quest.done || W.swinging ? 0 : !W.bag ? 4 : W.mover === W.wing ? W.quest.got() < 2 || W.rise ? .1 : 14 : 9,
  menu: W => W.cup.menu(),
  forget(W) { for (const k of ['log', 'bag']) store(k, null); W?.cup?.forget(); try { localStorage.removeItem(CUP); } catch { } },
  spot: W => W.home && !W.cup.K.best.roots && W.mover === W.feet ? { x: W.cup.front[0], z: W.cup.front[1], y: W.cup.y, up: 3.4 } : W.home ? { x: W.ship.x, z: W.ship.z, y: W.ship.y, up: 10 } : null,
  things: W => [...things(W), ...W.cup.things()], far: (d, it) => (it?.warm ? 'Warm air, ' : '') + Math.round(d) + ' m',
  camera: { walk: { dist: 5.0, up: 1.45, side: .36 } },
  on(W, what, a) {
    const S = W.sound, I = W.input, w = W.wing; if (what === 'open') { S.play('flap'); I.rumble(.45, .7, 130); W.puffs.burst(w.x, w.y + 1.4, w.z, { n: 7, wide: 3.5, sp: 2, size: .5, a: .22, c: [1.1, 1, .95], life: .6 }); if (!W.flown) { W.flown = 1; const t = I.device === 'touch'; W.ui.say(t ? '<b>The wing is open.</b> The stick steers you: sideways to turn, up to climb, down to dive.' : `<b>The wing is open.</b> Push forward to dive, pull back to climb. ${I.chip?.('run')} tucks in for speed, ${I.chip?.('brake')} slows you to land.`, 9); } }
    else if (what === 'fold') S.play('wings', { k: .6 }); else if (what === 'touch') { landed(W, a); if (!W.touched) W.touched = 1; } else if (what === 'skim') { const f = W.space.floor(w.x, w.z, w.y, .2); W.puffs.burst(w.x, f + .15, w.z, { n: 2, wide: 1.6, sp: 1.2, up: 1.1, size: .16, grow: 1, a: .5, c: at(w.x, w.z)?.id === 'farm' ? [1.3, .70, .78] : at(w.x, w.z)?.id === 'peak' ? [1.1, 1.1, 1.15] : [.62, .74, .36], life: .7, vx: w.vx * .35, vz: w.vz * .35 }); S.play('whoosh', { k: .12 * a }); }
    else if (what === 'stall') { S.play('whoosh', { k: .8 }); if (!W.mushed) { W.mushed = 1; W.ui.say('<b>Too slow.</b> Let the nose drop and the air takes hold again.', 4); } } else if (what === 'river') { S.play('whoosh', { k: 1.2 }); I.rumble(.2, .5, 160); if (W.trial?.on) return; const i = nearFlow(w); if (!W.log.winds.includes(i)) { W.log.winds.push(i); store('log', W.log); W.ui.say(`<b>A river of wind.</b> Stay among the streaks and it carries you. ${W.log.winds.length} of ${FLOW.length}.`, 4); } }
    else if (what === 'gust') { W.tell('gust'); W.whiteK = 1.25; S.play('gust'); I.rumble(.8, .6, 700); W.puffs.burst(w.x, w.y, w.z, { n: 26, wide: 9, tall: 4, sp: 6, up: 9, size: 2.6, a: .75, c: [1.2, 1.1, 1.05], life: 1.5 }); if (!W.log.gust) { W.log.gust = 1; store('log', W.log); W.ui.say('<b>The cloud throws you back.</b> A great soft gust, straight up. Nothing falls out of this sky for long.', 7); } } else if (what === 'thrown') { S.play('flap', { k: .7 }); I.rumble(.3, .4, 120); }
  },
  update(W, dt) { moreStep(W, dt); W.cup.update(dt); nearStep(W, dt);
    const R = W.R, c = R.camera, me = W.me, t = W.t; for (const f of W.anim) f(dt, t); W.bob(t); swingStep(W, dt); W.walkers.update(dt); airborne(W, dt);
    W.puffs.update(dt); W.sparks.update(dt); W.clouds.update(c, dt); inCloud(W, dt); near(W);
    // the crew, the lamps, petals off the orchard
    { const s = W.ship, p = W.talk.crew, a = -13.35 + 0, f = 4.1; p.x = s.x + sin(s.ry) * f; p.z = s.z + cos(s.ry) * f; p.y = s.G.position.y + a; p.ry = s.ry; p.visible = W.afar(p.x, p.z) < 120; if (s.free && hypot(p.x - me.x, p.z - me.z) < 60) { p.act = 'wave'; p.ry = Math.atan2(me.x - p.x, me.z - p.z); } else p.act = 'helm'; }
    const G = W.glow, L = W.haloList ||= []; L.length = 0; const dark = W.night || 0; G.tree += (W.lit.tree - G.tree) * min(1, dt * .35); G.town += (W.lit.town - G.town) * min(1, dt * .35); for (const [i, l] of W.T.lamps.entries()) { if (W.afar(l.x, l.z) > 260) continue; const on = (1 + .7 * dark) * (l.tree ? sm(G.tree * 1.6 - (i % 7) * .08) : l.x > 40 && l.z < -120 ? .35 + .85 * sm(G.town * 1.7 - (i % 9) * .08) : .5); if (l.tree && on < .02) continue; L.push({ x: l.x, y: l.y, z: l.z, s: l.s * (l.tree ? 1.3 : 1), k: on * (.55 + .06 * sin(t * 6 + i)) }); } W.ship.lamps(L, W.home ? 1 : G.town * .5); if (W.more) for (const l of W.more) L.push(l); if (W.table.m?.visible && (dark || W.dining)) W.table.lamps(L); W.halo.draw(L);
    if (W.blow > 0) { W.blow -= dt; if ((W.bt = (W.bt || 0) - dt) < 0) { W.bt = .10; const F = isle.farm, a = Math.random() * 6.28, r = Math.random() * 30; W.puffs.burst(F.x + cos(a) * r, height(F.x + cos(a) * r, F.z + sin(a) * r) + 3, F.z + sin(a) * r, { n: 3, wide: 5, tall: 3, sp: 2, up: 7, size: .7, grow: 3, a: .5, c: [1.5, .78, .86], life: 2.6, vx: 3, vz: 1 }); } }
    hear(W, dt);
  },
  sounds(W) { const S = W.sound, I = isle, F = W.fall; S.scene({ room: 'wide', key: W.home ? 4 : 2, air: -1, music: -1.5 }); S.loop('wind', 'wind', { k: .9 }); S.loop('rush', 'rush', { k: .75, v: 0 }); S.loop('cloth', 'cloth', { k: .34, v: 0 }); S.loop('falls', 'fountain', { x: F.x, z: F.z, k: 1.1, near: 9 }); S.loop('town', 'crowd', { x: I.town.x, z: I.town.z, k: .30, near: 8 }); S.loop('tree', 'leaves', { x: I.tree.x, z: I.tree.z, k: .9, near: 8 }); S.sing({ every: 2.6, kinds: ['lark', 'swift', 'finch', 'lark'], k: .8 }); S.song(W.home ? W.tunes.home : W.tunes.air, { k: .7 }); },
  close(W) { W.shot?.remove(); W.clouds.white(0); W.input.touch.keep = false; }
};
// ---- for each player: how they fly, what the cloud does to their view, what is near enough to be drawn for them, and what they hear
function airborne(W, dt) {
  const c = W.R.camera, me = W.me, w = W.wing, up = W.mover === w, t = W.t; W.roll.off = up || !!W.dining;
    // where to be thrown back to: the last island you stood on
    if (!up && W.feet.ground) { const I = at(me.x, me.z); if (I && I.mat) W.last = I.id; }
    // the view leans into a turn, and shakes a little at speed
    // how to come down, said once, on the first way in to a letter
    if (up && !W.touched && !W.taught && W.bag && !W.quest.done && !W.trial?.on && w.t > 6 && !(W.ui.sayT > .3)) { const it = W.quest.nearest(me).it; if (hypot(it.x - w.x, it.z - w.z) < 62) { W.taught = 1; W.ui.say(`<b>To land,</b> fly in low over the grass. ${W.input.device === 'touch' ? 'The button with two bars' : W.input.chip('brake')} slows you down.`, 6); } }
    if (up && W.rise && !W.warmed && w.t > 9 && !(W.ui.sayT > .3)) { W.warmed = 1; W.ui.say('<b>That one lives high up.</b> Fly to where the petals rise, and circle there. The warm air lifts you.', 7); }
    if (up) { W.leaning = (W.leaning || 0) + (w.roll * .21 - (W.leaning || 0)) * min(1, dt * 5); if (abs(W.leaning) > .001) c.rotateZ(-W.leaning); if (w.v > 27 && W.input.set.shake !== false) { const k = (w.v - 27) * .0016; c.position.x += sin(t * 47) * k; c.position.y += sin(t * 53 + 1) * k; } } else W.leaning = 0;
    W.wingrig.update(dt, up ? w : null); W.trail.update(dt, up ? w : null);
}
function inCloud(W, dt) {
  const c = W.R.camera, me = W.me, up = W.mover === W.wing;
    // when the whale goes by, the view turns with it for as long as you leave the look stick alone
    { const B = W.whale, I = W.input, C = W.cam; if (I.look.x || I.look.y) W.looked = 4; else W.looked = max(0, (W.looked || 0) - dt); if (B.pass && !W.dining && B.pass.t > 7 && B.pass.t < 36 && !W.looked && !up) { const dx = B.x - me.x, dz = B.z - me.z, a = Math.atan2(-dx, -dz) - C.yaw, k = 1 - Math.exp(-dt * .9); C.yaw += Math.atan2(sin(a), cos(a)) * k; const p = -.12; C.pitch += (p - C.pitch) * k * .6; C.idle = 0; } }
    // white, inside the cloud
    W.whiteK = max(0, (W.whiteK || 0) - dt * .85); const deep = sm((SEA + 34 - c.position.y) / 26) * .92, wh = max(min(1, W.whiteK), deep); W.white = (W.white || 0) + (wh - (W.white || 0)) * min(1, dt * 7);
}
function near(W) {
  const c = W.R.camera, me = W.me; if (W.cup.now && W.trial?.k !== undefined) W.cup.streaks.see(W.trial.k); W.clouds.white(W.white || 0);
    for (const s of [W.flowers, W.tufts, W.stones, W.forest]) (s.pick ? s.pick(c.position) : s.update(c.position)); const I = at(c.position.x, c.position.z, 12), low = I && c.position.y < height(c.position.x, c.position.z) + 26 && c.position.y > I.y - 6; W.grass.mesh.visible = !!low; if (low) W.grass.update(c, me);
}
function hear(W, dt) {
  const me = W.me, w = W.wing, up = W.mover === w, S = W.sound;
    // sound and music: wind that rises with speed, cloth, and a tune that opens out when you fly
    const v = up ? w.v : 0; S.rate('wind', up ? .30 + min(1, (v - 8) / 24) * .9 : .22 + min(.3, max(0, me.y - 30) * .01), up ? v / 34 : .2); S.rate('rush', up ? sm((v - 15) / 17) : 0); S.rate('cloth', up && !w.gust ? .18 + .8 * sm((v - 14) / 16) + w.mush * .8 : 0); const q = S.cur; if (q && !W.who.n) q.k += ((W.trial?.on || up ? 1 : me.speed > .5 ? .8 : .66) - q.k) * min(1, dt * .5);
}
// just off the last island, high enough to glide back in over its mat
function beside(W) { const I = isle[W.last || 'hut'], m = W.targets[I.id], dx = m.x - I.x, dz = m.z - I.z, l = hypot(dx, dz) || 1, r = 62; return { x: m.x + dx / l * r, y: m.y + 8.5, z: m.z + dz / l * r, ry: Math.atan2(-dx, -dz) }; }
function nearFlow(w) { let b = 1e9, k = 0; FLOW.forEach((F, i) => { for (const p of F) { const d = hypot(p[0] - w.x, p[1] - w.y, p[2] - w.z); if (d < b) { b = d; k = i; } } }); return k; }
void THREE;
