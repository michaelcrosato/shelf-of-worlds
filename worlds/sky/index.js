// Sky islands: sunrise over an endless sea of cloud. You carry the morning post between seven floating islands under a cloth wing.
import { THREE } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { Clouds } from '../../engine/gfx/clouds.js';
import { Sparks } from '../../engine/gfx/weather.js';
import { Glide, Edgewalk } from '../../engine/play/glide.js';
import { isles, dress } from './isles.js';
import { build } from './build.js';
import { movers, ghostWing } from './ship.js';
import { airs } from './air.js';
import { folk, landed, swingStep, store, things } from './folk.js';
import { trials } from './rings.js';
import { AIR, HOME } from './song.js';
import { MAP, BOUNDS, SEA, MID, FLOW, height, kind, solid, air, at, isle, sm } from './plan.js';
const { PI, sin, cos, max, min, abs, hypot } = Math, DIP = SEA + 16;

export const world = {
  schemes: ['walk', 'glide'], people: 16, bounds: BOUNDS, ground: kind, start: [0, 241, PI], env: [0, 14, 236],
  surfaces: ['grass', 'rock', 'dirt', 'snow', 'wood', 'timber', 'plastic', 'fabric', 'rubber', 'panel', 'bark', 'limewash', 'shingle', 'card', 'ashlar'],
  leaves: [['broad', [.150, .255, .085]], 'willow', 'needle', ['blossom', [1.0, .40, .52]], 'ivy', ['flower', [1, 1, 1]], 'fern', 'reed'],
  hero: { body: 'coat', legs: 'pants', shoe: 'boot', hair: 'short', hat: 'goggles', bag: '', scarf: 'long', glowPower: 0, top: [.16, .30, .46], trim: [.95, .72, .30], glow: [.75, .74, .68], accent: [.95, .36, .16], pants: [.26, .19, .16], hairc: [.16, .08, .05] },
  map: { ...MAP, height, cell: 2.4 },
  look: R => { const C = new Clouds(R, { y: SEA, height: 84, towers: [[-250, -30, -60, 74, 62, 1], [205, -26, 70, 58, 56, 2], [30, -34, -330, 90, 70, 3], [-30, -52, 110, 30, 24, 4], [250, -10, -260, 80, 66, 5]], tlit: [3.3, 2.0, 1.12], tdark: [.42, .43, .72], lit: [2.75, 1.52, .74], glow: [2.5, 1.10, .38], shade: [.30, .36, .68], deep: [.07, .13, .40] }); return { clouds: C, dress, light: 'sun', sky: { zen: [.085, .23, .64], hor: [1.06, .72, .54], gnd: [.60, .48, .56], glow: [1.7, .86, .34], disk: [240, 150, 70], sun: [-.80, .215, -.56], k: [3.0, 5, 4.4, 9], ambient: 1.42, clouds: { cover: .40, tall: .7, thick: .7, scale: .5, streak: .32, lit: [3.3, 2.05, 1.42], dark: [.50, .50, .78], seed: 8.1, drift: .0003 } }, sunCol: [5.0, 2.9, 1.45], fill: [.16, .145, .22], wind: [.8, .3, .5, 0], shadow: { near: 32, far: 330, actors: 26, up: 90 }, far: 8000, near: .2, clear: 0xe0a890, crisp: true, haze: { density: [.00030, .0060, .065, 0], color: [.33, .31, .46], sun: [.60, .33, .17, .64], reach: 520, sky: .06, own: C.haze() }, grade: { exposure: .56, contrast: .40, saturation: 1.17, bloomMix: .09, bloomAdd: .045, knee: 1.3, vignette: .45, grain: .010, fringe: .002, lo: [-.004, .000, .018], hi: [.020, .007, -.014] }, ao: .8 }; },
  *build(W) {
    const S = W.space; W.clouds = W.look.clouds; yield 'Rolling out the clouds'; yield* W.clouds.open(); S.height = height; S.solid = (x, y, z) => solid(x, y, z, S);
    // the view stops at rock, walls and cloth, but looks past thin things
    S.inside = (x, y, z, r = 0) => solid(x, y, z, S, 1) < r; S.clear = (ax, ay, az, bx, by, bz, r = .22) => { const L = hypot(bx - ax, by - ay, bz - az) || 1; for (let t = .35; t < L;) { const k = t / L, d = solid(ax + (bx - ax) * k, ay + (by - ay) * k, az + (bz - az) * k, S, 1); if (d < r) return max(0, (t - .3) / L); t += max(.25, d * .75); } return 1; };
    const g = W.g = new Geo(5); yield* build(W); yield* isles(W); W.add(g, { cells: [110, 110] }); yield* movers(W); yield 'Warming the air'; airs(W); W.sparks = new Sparks(W.R, { count: 120, size: .06, gravity: 2.0, fade: .8 }); W.tunes = { air: AIR, home: HOME }; return {};
  },
  first(W) {
    W.input.touch.keep = true;
    W.feet = new Edgewalk(W.me, W, W.def.walk); W.wing = new Glide(W.me, W, { solid: W.space.solid, air, sea: DIP, top: 128, home: () => beside(W), range: { ...MID, told: () => W.ui.say('<b>The wind leans on you out here.</b> It wants you home by breakfast.', 4) } });
    W.fly = o => { W.wing.start(o); W.board(W.wing, true); W.on('open', W.wing); }; folk(W); if (W.bag) W.bagItem.off = false; return W.feet;
  },
  ready(W) { W.glowing = 0; W.trials = trials(W, ghostWing(W)); if (W.away) { W.ship.go(); W.ship.s = 240; W.ship.round = 1; W.ship.v = 6; const p = W.ship.path[24]; W.ship.x = p[0]; W.ship.y = p[1]; W.ship.z = p[2]; } for (const f of W.anim) f(1 / 60, W.t); },
  hello(W) { W.ui.say(W.home ? '<b>Good morning, post.</b> No letters today. The wing is rolled and dry.' : W.bag ? '<b>Back to the round.</b> ' + (W.quest.left() === 1 ? 'One letter is' : W.quest.left() + ' letters are') + ' still in the bag.' : '<b>First light, and the post is in.</b> Pick up the bag beside the hut, then run off the end of the ramp.', 9); },
  forget() { for (const k of ['log', 'bag']) store(k, null); },
  spot: W => W.home ? { x: W.ship.x, z: W.ship.z, y: W.ship.y, up: 10 } : null,
  things, far: d => Math.round(d) + ' m',
  camera: { walk: { dist: 5.0, up: 1.45, side: .36 } },
  on(W, what, a) {
    const S = W.sound, I = W.input, w = W.wing; if (what === 'open') { S.play('flap'); I.rumble(.45, .7, 130); W.puffs.burst(w.x, w.y + 1.4, w.z, { n: 7, wide: 3.5, sp: 2, size: .5, a: .22, c: [1.1, 1, .95], life: .6 }); if (!W.flown) { W.flown = 1; const t = I.device === 'touch'; W.ui.say(t ? '<b>The wing is open.</b> The stick steers you: sideways to turn, up to climb, down to dive.' : `<b>The wing is open.</b> Push forward to dive, pull back to climb. ${I.chip?.('run')} tucks in for speed, ${I.chip?.('brake')} slows you to land.`, 9); } }
    else if (what === 'fold') S.play('wings', { k: .6 }); else if (what === 'touch') { landed(W, a); if (!W.touched) W.touched = 1; } else if (what === 'skim') { const f = W.space.floor(w.x, w.z, w.y, .2); W.puffs.burst(w.x, f + .15, w.z, { n: 2, wide: 1.6, sp: 1.2, up: 1.1, size: .16, grow: 1, a: .5, c: at(w.x, w.z)?.id === 'farm' ? [1.3, .70, .78] : at(w.x, w.z)?.id === 'peak' ? [1.1, 1.1, 1.15] : [.62, .74, .36], life: .7, vx: w.vx * .35, vz: w.vz * .35 }); S.play('whoosh', { k: .12 * a }); }
    else if (what === 'stall') { S.play('whoosh', { k: .8 }); if (!W.mushed) { W.mushed = 1; W.ui.say('<b>Too slow.</b> Let the nose drop and the air takes hold again.', 4); } } else if (what === 'river') { S.play('whoosh', { k: 1.2 }); I.rumble(.2, .5, 160); const i = nearFlow(w); if (!W.log.winds.includes(i)) { W.log.winds.push(i); store('log', W.log); W.ui.say(`<b>A river of wind.</b> Stay among the streaks and it carries you. ${W.log.winds.length} of ${FLOW.length}.`, 4); } }
    else if (what === 'gust') { W.whiteK = 1.25; S.play('gust'); I.rumble(.8, .6, 700); W.puffs.burst(w.x, w.y, w.z, { n: 26, wide: 9, tall: 4, sp: 6, up: 9, size: 2.6, a: .75, c: [1.2, 1.1, 1.05], life: 1.5 }); if (!W.log.gust) { W.log.gust = 1; store('log', W.log); W.ui.say('<b>The cloud throws you back.</b> A great soft gust, straight up. Nothing falls out of this sky for long.', 7); } } else if (what === 'thrown') { S.play('flap', { k: .7 }); I.rumble(.3, .4, 120); }
  },
  update(W, dt) {
    const R = W.R, c = R.camera, me = W.me, w = W.wing, up = W.mover === w, t = W.t, S = W.sound; for (const f of W.anim) f(dt, t); W.bob(t); swingStep(W, dt); W.walkers.update(dt); W.roll.off = up;
    // where to be thrown back to: the last island you stood on
    if (!up && W.feet.ground) { const I = at(me.x, me.z); if (I && I.mat) W.last = I.id; }
    // the view leans into a turn, and shakes a little at speed
    if (up) { W.leaning = (W.leaning || 0) + (w.roll * .21 - (W.leaning || 0)) * min(1, dt * 5); if (abs(W.leaning) > .001) c.rotateZ(-W.leaning); if (w.v > 27 && W.input.set.shake !== false) { const k = (w.v - 27) * .0016; c.position.x += sin(t * 47) * k; c.position.y += sin(t * 53 + 1) * k; } } else W.leaning = 0;
    W.wingrig.update(dt, up ? w : null); W.trail.update(dt, up ? w : null); W.puffs.update(dt); W.sparks.update(dt); W.clouds.update(c, dt);
    // when the whale goes by, the view turns with it for as long as you leave the look stick alone
    { const B = W.whale, I = W.input, C = W.cam; if (I.look.x || I.look.y) W.looked = 4; else W.looked = max(0, (W.looked || 0) - dt); if (B.pass && B.pass.t > 7 && B.pass.t < 36 && !W.looked && !up) { const dx = B.x - me.x, dz = B.z - me.z, a = Math.atan2(-dx, -dz) - C.yaw, k = 1 - Math.exp(-dt * .9); C.yaw += Math.atan2(sin(a), cos(a)) * k; const p = -.12; C.pitch += (p - C.pitch) * k * .6; C.idle = 0; } }
    // white, inside the cloud
    W.whiteK = max(0, (W.whiteK || 0) - dt * .85); const deep = sm((SEA + 34 - c.position.y) / 26) * .92, wh = max(min(1, W.whiteK), deep); W.white = (W.white || 0) + (wh - (W.white || 0)) * min(1, dt * 7); W.clouds.white(W.white);
    for (const s of [W.flowers, W.stones, W.forest]) (s.pick ? s.pick(c.position) : s.update(c.position)); const I = at(c.position.x, c.position.z, 12), low = I && c.position.y < height(c.position.x, c.position.z) + 26 && c.position.y > I.y - 6; W.grass.mesh.visible = !!low; if (low) W.grass.update(c, me);
    // the crew, the lamps, petals off the orchard
    { const s = W.ship, p = W.talk.crew, a = -13.35 + 0, f = 4.1; p.x = s.x + sin(s.ry) * f; p.z = s.z + cos(s.ry) * f; p.y = s.G.position.y + a; p.ry = s.ry; p.visible = hypot(p.x - c.position.x, p.z - c.position.z) < 120; if (s.free && hypot(p.x - me.x, p.z - me.z) < 60) { p.act = 'wave'; p.ry = Math.atan2(me.x - p.x, me.z - p.z); } else p.act = 'helm'; }
    const G = W.glow, L = W.haloList ||= []; L.length = 0; G.tree += (W.lit.tree - G.tree) * min(1, dt * .35); G.town += (W.lit.town - G.town) * min(1, dt * .35); for (const [i, l] of W.T.lamps.entries()) { const d = hypot(l.x - c.position.x, l.z - c.position.z); if (d > 260) continue; const on = l.tree ? sm(G.tree * 1.6 - (i % 7) * .08) : l.x > 40 && l.z < -120 ? .35 + .85 * sm(G.town * 1.7 - (i % 9) * .08) : .5; if (l.tree && on < .02) continue; L.push({ x: l.x, y: l.y, z: l.z, s: l.s * (l.tree ? 1.3 : 1), k: on * (.55 + .06 * sin(t * 6 + i)) }); } W.ship.lamps(L, W.home ? 1 : G.town * .5); W.halo.draw(L);
    if (W.blow > 0) { W.blow -= dt; if ((W.bt = (W.bt || 0) - dt) < 0) { W.bt = .10; const F = isle.farm, a = Math.random() * 6.28, r = Math.random() * 30; W.puffs.burst(F.x + cos(a) * r, height(F.x + cos(a) * r, F.z + sin(a) * r) + 3, F.z + sin(a) * r, { n: 3, wide: 5, tall: 3, sp: 2, up: 7, size: .7, grow: 3, a: .5, c: [1.5, .78, .86], life: 2.6, vx: 3, vz: 1 }); } }
    // sound and music: wind that rises with speed, cloth, and a tune that opens out when you fly
    const v = up ? w.v : 0; S.rate('wind', up ? .30 + min(1, (v - 8) / 24) * .9 : .22 + min(.3, max(0, me.y - 30) * .01), up ? v / 34 : .2); S.rate('rush', up ? sm((v - 15) / 17) : 0); S.rate('cloth', up && !w.gust ? .18 + .8 * sm((v - 14) / 16) + w.mush * .8 : 0); const q = S.cur; if (q) q.k += ((W.trial?.on ? .62 : up ? .60 : me.speed > .5 ? .34 : .22) - q.k) * min(1, dt * .5);
  },
  sounds(W) { const S = W.sound, I = isle, F = W.fall; S.loop('wind', 'wind', { k: .9 }); S.loop('rush', 'leaves', { k: 1.6, v: 0 }); S.loop('cloth', 'cloth', { k: .34, v: 0 }); S.loop('falls', 'fountain', { x: F.x, z: F.z, k: 1.1, near: 9 }); S.loop('town', 'crowd', { x: I.town.x, z: I.town.z, k: .30, near: 8 }); S.loop('tree', 'leaves', { x: I.tree.x, z: I.tree.z, k: .9, near: 8 }); S.sing({ every: 1.6 }); S.song(W.home ? HOME : AIR, { k: .3 }); },
  close(W) { W.clouds.white(0); W.input.touch.keep = false; }
};
// just off the last island, high enough to glide back in over its mat
function beside(W) { const I = isle[W.last || 'hut'], m = W.targets[I.id], dx = m.x - I.x, dz = m.z - I.z, l = hypot(dx, dz) || 1, r = 62; return { x: m.x + dx / l * r, y: m.y + 8.5, z: m.z + dz / l * r, ry: Math.atan2(-dx, -dz) }; }
function nearFlow(w) { let b = 1e9, k = 0; FLOW.forEach((F, i) => { for (const p of F) { const d = hypot(p[0] - w.x, p[1] - w.y, p[2] - w.z); if (d < b) { b = d; k = i; } } }); return k; }
void THREE;
