// Valley of giants: a long green valley, and a herd of animals as big as houses. You keep the count: find all seven pages, then walk with them to the high meadow.
import * as P from './plan.js';
import { grown } from '../../engine/gfx/giant.js';
import { land, pick, bends, PASS } from './land.js';
import { Life, store } from './life.js';
import { Air } from './air.js';
import { Walk } from './walk.js';
import { Swing, Line } from './fun.js';
import { Way } from '../../engine/play/way.js';
import { SONG } from './song.js';
import '../../engine/audio/herd.js';
import { mood } from '../../engine/audio/score.js';
import { hide } from '../../engine/play/cat.js';
const { sin, cos, PI, hypot, max, min, abs } = Math, { height } = P;
const SKY = { zen: [.15, .29, .54], hor: [.92, .80, .64], gnd: [.36, .38, .30], glow: [1.15, .74, .38], disk: [60, 44, 24], sun: [.62, .34, -.36], k: [2.7, 6, 4.4, 9], ambient: 1.12, clouds: { cover: .42, tall: 1.1, thick: .9, scale: .5, streak: .4, lit: [2.9, 2.1, 1.4], dark: [.52, .58, .70], seed: 5.1, drift: .0003 } };
export const world = {
  two: 'free', mine: ['rider', 'creeper'], guest: { body: 'parka', top: [.90, .48, .14], trim: [.2, .3, .42] }, schemes: ['walk'], people: 3, bounds: P.BOUNDS, ground: P.ground, start: [1, 109.5, PI, undefined, .14], env: [0, 9, 60],
  hero: { body: 'parka', legs: 'pants', shoe: 'boot', hat: 'sun', bag: 'satchel', top: [.86, .60, .14], trim: [.22, .30, .20], pants: [.20, .17, .14], scarf: 'short', accent: [.70, .20, .12] },
  surfaces: ['grass', 'trod', 'cliff', 'gravel', 'hide', 'moss', 'bark', 'rock', 'temple', 'wood', 'litter', 'plastic', 'fabric', 'rubber', 'knit'],
  leaves: ['broad', 'willow', 'needle', 'flower', 'fern', 'drape', ['reed', [.36, .44, .18]], 'ivy'],
  map: { ...P.MAP, height, cell: 2, hres: 512 },
  look: () => ({ dress: m => bends(m), near: .1, sky: SKY, sunCol: [3.1, 2.2, 1.35], fill: [.12, .125, .115], wind: [.6, .5, .30, 0], cloudShade: [0, 0, 0, 0], shadow: { near: 34, far: 190, actors: 40, up: 70 }, far: 620, haze: { density: [.0020, .020, .26, 0], color: [.36, .44, .52], sun: [.62, .45, .28, .60], reach: 150, sky: .24 }, grade: { exposure: .72, contrast: .40, saturation: 1.04, bloomMix: .10, bloomAdd: .05, knee: 1, vignette: .42, grain: .012, fringe: .002, lo: [-.002, .001, .007], hi: [.008, .003, -.006] }, ao: .8 }),
  skies: {
    day: { name: 'Misty morning', help: 'The mist is still on the lake.', set: { night: 0, rain: 0, cool: 1 } },
    gold: { name: 'Gold evening', help: 'Low sun up the whole valley.', set: { night: 0, rain: 0, cool: .1 }, look: { sky: { zen: [.13, .22, .46], hor: [1.25, .70, .34], glow: [1.9, .86, .28], disk: [80, 44, 14], sun: [-.66, .22, -.30], clouds: { cover: .46, lit: [3.6, 1.75, .8], dark: [.50, .40, .52] } }, sunCol: [3.9, 2.05, .85], fill: [.13, .11, .095], haze: { density: [.0010, .0034, .10, 0], color: [.40, .31, .29], sun: [.86, .47, .20, .60] }, grade: { exposure: .72, saturation: 1.10, contrast: .46 } } },
    night: { name: 'Night, with stars', help: 'They sleep, and small lights come out on them.', set: { night: 1, rain: 0, cool: .6 }, look: { sky: { zen: [.010, .022, .066], hor: [.050, .082, .150], gnd: [.030, .045, .070], glow: [.07, .10, .17], disk: [5.2, 5.8, 6.8], sun: [.34, .56, .46], k: [2.8, 8, 5, 9], stars: 2.4, moon: 1, ambient: 1.7, clouds: { cover: .22, lit: [.30, .40, .58], dark: [.030, .044, .092] } }, sunCol: [.44, .58, .92], fill: [.024, .032, .056], haze: { color: [.040, .060, .110], sun: [.10, .14, .22, .55], density: [.0030, .014, .26, 0] }, grade: { exposure: 1.05, saturation: 1.04, bloomMix: .12, bloomAdd: .08, lo: [-.003, 0, .012], hi: [.004, .003, .002] } } },
    rain: { name: 'Soft rain', help: 'It drums on leaves and on backs.', set: { night: 0, rain: .8, cool: .8 }, look: { wet: .9, sunCol: [.66, .72, .74], fill: [.17, .19, .20], sky: { zen: [.30, .36, .42], hor: [.52, .58, .60], glow: [.12, .13, .14], disk: [2, 2, 2], clouds: { cover: .92, tall: .8, thick: 1.3, lit: [1.0, 1.05, 1.1], dark: [.42, .47, .52] } }, haze: { density: [.0052, .020, .20, 0], color: [.36, .41, .43], sun: [.10, .11, .11, .5] }, grade: { exposure: .88, saturation: .92 } } }
  },
  *build(W) {
    yield 'Waking the hills'; yield* grown(); yield* land(W); yield 'Hanging up the moss'; W.air = new Air(W); yield; W.life = new Life(W); yield* W.life.build(); yield 'Laying the tree across'; W.walk = new Walk(W, W.life); yield* W.walk.build(); W.swing = new Swing(W); W.line = new Line(W, W.life); W.paths = new Way(W, [P.PATH.filter((_, i) => i % 3 === 0 || i === P.PATH.length - 1), ...SIDE.map(L => L.map(p => [...p]))]);
    // the cat: behind the big stone in the west meadow. Once it knows you it goes back to where it lives, which is on somebody
    hide(W, 'giants', [{ x: 25.3, z: 86.7, ry: .7, pose: 'loaf', tight: true }], { meet: [2.6, 104.5, .3], walk: false, hint: 'It sleeps where the bark is warm. Try behind the old oak by the river.' });
  },
  ready(W) { W.life.riders(); W.cam.pitch = .14; this.bodies(W); },
  // the camera of somebody on foot keeps out of their bodies: it comes closer in front of a big one, and looks over the small one
  bodies(W) { const S = W.space, was = S.clear.bind(S); S.clear = (ax, ay, az, bx, by, bz, r) => { let k = was(ax, ay, az, bx, by, bz, r); if (W.mover !== W.feet || W.cam.mind) return k; for (const b of W.life.herd.list) { const s = b.size; if (!b.visible || hypot(b.x - ax, b.z - az) > 9 * s + 5) continue; for (let i = 1; i <= 6; i++) { const t = i / 6; if (t > k) break; const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t, u = b.under(x, 0, z), leg = !b.calf && y < b.y && b.L.some(g => hypot(g.ax - x, g.az - z) < .85 * s * b.shape.thick); if (!leg && (!u || y > u.y + .2 || y < max(u.y - 3.3 * s, 2 * b.y - u.y) - .2)) continue; k = max(b.calf ? .5 : .3, t - .2); if (b.calf) W.lookOver = .5; break; } } return k; }; }, weather(W, v) { W.night = v.night; W.cool = v.cool; W.life.herd.glow.value = v.night * 1.1; W.air?.rain.set(v.rain); W.sound.rate('shower', v.rain); W.sound.rate('crickets', v.night); this.birds(W); },
  hello(W) { const q = W.quest; if (q.done) W.ui.say(store('walked') ? 'They are all here. <b>The flute</b> brings you whoever is nearest.' : 'The book is full. <b>Old Barrow</b> is waiting by the lake.', 6); else if (q.got()) W.ui.say('Some pages are still empty.', 4); else W.ui.say('The mist is still down. You are here to count them. <b>Start with that hill.</b>', 7); W.ping = 8; },
  lead: W => W.walk.sleeping || W.hums || W.me.waits || W.walk.on && !['ford', 'tree', 'nest', 'over'].includes(W.walk.at) ? 0 : !W.life.got('barrow') ? 8 : W.quest.done && !W.walk.on ? 0 : 16,
  spot: W => W.walk.spot(), via: (W, it) => W.mover === W.feet && hypot(it.x - W.me.x, it.z - W.me.z) > (W.quest.got() === 1 ? 14 : 7) ? W.paths.to(W.me, it) : null, /* close by, and to the calf, straight at it: it stands in its own way */
  bell: W => W.life.pipe(),
  things(W) { const L = W.life, p = store('seek') || 0; return [{ name: 'The walk to the high meadow', help: 'With the whole herd, from the lake to the last of the light.', state: store('walked') ? 'Done' : W.quest.done ? 'Ready' : 'Fill the book first', go: W => { if (W.quest.done) { if (!W.walk.on) W.walk.night(); } else W.ui.say('The book comes first. They only leave when everybody has been counted.', 4); } }, { name: 'Hide and seek with Pebble', help: 'It hides badly and giggles.', state: p >= 3 ? 'Done' : p ? `${p} of 3` : '', go: W => { if (!L.got('pebble')) W.ui.say('Make friends with Pebble first.', 3); else if (W.mover === W.feet && !W.walk.on) L.play(); } }, { name: 'The flute', help: `${W.input.chip('bell')} plays it. Whoever knows you answers, and the nearest comes to give you a lift.`, state: store('lift') ? 'Done' : '' }]; },
  forget(W) { for (const k of ['walked', 'seek', 'lift']) store(k, null); W.walk.stop(); W.quest.reset(); W.trials.forEach(t => t.forget()); },
  sounds(W) {
    const S = W.sound; S.scene({ room: 'valley', key: 2, packs: ['herd', 'wild', 'wood'], music: 1.5 }); S.loop('leaves', 'leaves', { k: .5, v: .5 }); S.loop('wind', 'wind', { k: .45, v: .2 }); S.loop('river', 'stream', { k: .6, v: 0 }); S.loop('fall', 'bigfall', { x: W.fall.x, y: W.fall.y + 4, z: W.fall.z, near: 7, k: .5 }); S.loop('crickets', 'insects', { k: .4, v: 0 }); S.loop('shower', 'rain', { k: .6, v: 0 }); this.sang = null; this.birds(W); S.song(SONG(mood(W, 9), () => W.quest.got(), () => W.fin ? 2 : W.walk.on ? 1 : 0, () => W.night || 0));
  },
  birds(W) { const n = (W.night || 0) > .5 ? 1 : 0; if (n === this.sang) return; this.sang = n; W.sound.sing(n ? { every: 13, kinds: ['hoot'] } : { every: 2.6, kinds: ['lark', 'thrush', 'finch', 'wren', 'dove'] }); },
  join(W) { const L = W.life, a = W.me; W.rider = new (W.first.kept.rider || W.rider).constructor(a, W, { herd: L.herd }); W.creeper = new (W.first.kept.creeper).constructor(a, W, { rider: W.rider }); }, leave(W) { W.me.carries = W.me.hold = ''; W.me.waits = W.me.aloft = false; W.me.busy = false; if (W.hums) W.life.unhum(); },
  on(W, what, a) {
    const S = W.sound, me = W.me; if (what === 'hop') { S.play('land', { k: .5 + .5 * a.k }); S.play('rustle', { k: .5 }); W.air.puff(a.x, a.y, a.z, 7); if (a.b.m) { a.b.look = null; } if (a.b.id === 'nod' && !W.life.got('nod') && a.from === a.b) this.stamp(W, a.b); else if (a.from && a.from !== a.b) W.tell('hop'); } else if (what === 'edge') { S.play('rustle'); W.air.puff(a.x, a.y - .5, a.z, 8); } else if (what === 'slid') W.air.puff(a.x, a.y, a.z, 9, [.60, .62, .40]); else if (what === 'grab') S.play('rustle', { k: .3 }); else if (what === 'atop') S.play('rustle', { k: .6 }); void me;
  },
  // somebody stands still, and one of them goes by overhead
  passing(W) { W.all(() => { const m = W.me; if (W.mover !== W.feet || m.speed > .3) return; for (const b of W.life.herd.list) { if (b.calf || !b.visible || b.speed < .4) { b.o = 0; continue; } const x = m.x - b.x, z = m.z - b.z, al = x * sin(b.ry) + z * cos(b.ry), sd = x * cos(b.ry) - z * sin(b.ry); if (abs(sd) < 1.5 * b.size && al > 0 && al < 2 * b.size) b.o = 1; else if (b.o && al < 0) { b.o = 0; W.tell('under'); } } }); },
  // three good jumps on somebody who sleeps like a hill
  stamp(W, b) { const n = b.m.n = (b.m.n || 0) + 1; b.vy -= .7; W.air.cheer(b); if (n < 3) { W.ui.say(n === 1 ? '<b>The hill breathes in.</b> Again.' : '<b>An ear went up.</b> Once more, with both feet.', 4); W.sound.play('snort', { x: b.nose.x, z: b.nose.z }); W.input.rumble(.3, .1, 300); return; } b.want.sleep = 0; W.sound.play('call', { x: b.nose.x, y: b.nose.y, z: b.nose.z, near: 20, f: 84 }); W.input.rumble(.7, .2, 1400); W.cam.shake = .35; W.ui.say('<b>Hold on.</b>', 2.4); W.after(.8, () => { b.want.lie = 0; b.m.lie = false; }); W.after(4.2, () => W.quest.take(W.quest.items[6])); },
  step(W, a) { if (a.kind === 'water') W.water.userData.ring(a.x, a.z, .25 + .2 * a.k); },
  // the mist lies thick until the first hill has got up, then it lifts
  mist(W, dt) { const u = W.R.mHaze.uniforms.uHz.value, S = W.skies?.cur?.haze?.density?.[1] ?? .020, on = W.life.got('barrow') ? 0 : W.life.k.barrow.m.woke ? .8 : 1; W.fog = (W.fog ?? on) + (on - (W.fog ?? on)) * (1 - Math.exp(-dt * .35)); if (W.fog > .002 || W.fogged) { W.fogged = W.fog > .002; u.y = S * (1 + 1.5 * W.fog); } },
  // they move first, so that whoever stands on one stands where it is now
  before(W, dt) { W.line.update(dt); W.life.update(dt); W.walk.update(dt); W.walk.roam(dt); W.life.herd.update(dt); W.swing.hang(dt); this.up(W); this.passing(W); },
  // the cat on Old Barrow: only while nobody is near enough on foot to stroke it
  up(W) { const c = W.cat, b = c?.b; if (!b || !c.known || c.pet > 0) return; const B = W.life.k.barrow, p = W.nearest(b.x, b.z), away = c.s === 'rest' && !(c.word) && (W.me.aloft || hypot(B.x - W.me.x, B.z - W.me.z) > 11 || c.on); if (c.s === 'home') { c.s = 'rest'; } void p; if (!away) { c.on = false; return; } const t = B.top(-.62, 1.5, this.ct ||= {}); c.on = true; b.x = t.x; b.y = t.y; b.z = t.z; b.perch = t.y; b.ry = B.ry + .5; b.was = null; },
  update(W, dt) {
    const S = W.sound, me = W.me, r = max(0, min(P.river(me.x, me.z), P.lake(me.x, me.z) + 1)); W.air.update(dt); W.floor.update(dt); this.mist(W, dt); if (W.lookOver > 0) { W.lookOver -= dt; const C = W.cam, p = W.life.k.pebble; if (C.idle > .2) C.pitch += (.66 - C.pitch) * (1 - Math.exp(-dt * 5)); if (me.speed < 1.2 && C.idle > .5 && !(C.toT > 0)) C.glance(me, p.x, p.z, .5, 1); /* standing beside it: from behind you, with it in front */ } this.see(W); W.grove.casts(me); S.rate('river', max(0, 1 - r / 9) * .9); S.rate('wind', .15 + .4 * min(1, max(0, me.y - height(me.x, me.z)) / 8) + .3 * max(0, (-90 - me.z) / 60)); S.rate('leaves', me.z < 54 && me.z > 2 ? .9 : .3);
    // nobody swims here: the lake pushes back, and the river can be waded anywhere
    W.all(() => { const m = W.me; if (W.mover !== W.feet) return; const d = P.lake(m.x, m.z); if (d < -3.2) { const e = .5, gx = P.lake(m.x + e, m.z) - P.lake(m.x - e, m.z), gz = P.lake(m.x, m.z + e) - P.lake(m.x, m.z - e), l = hypot(gx, gz) || 1, k = min(3.2, (-3.2 - d) * 4) * dt; m.x += gx / l * k * 2; m.z += gz / l * k * 2; } });
    // birches lean out of the way of the four nearest that walk among them
    const L = W.life.herd.list, U = PASS.uPass.value; let n = 0; for (const b of L) if (n < 4 && b.visible && !b.calf && b.d < 90 && b.z < 62 && b.z > -6) { U[n++].set(b.x + sin(b.ry) * 1.5 * b.size, b.z + cos(b.ry) * 1.5 * b.size, 2.5 * b.size, min(1, .35 + b.speed)); } for (; n < 4; n++) U[n].w = 0;
  },
  see(W) { const c = W.R.camera; W.life.herd.see(); W.grove.sort(c); W.grass.update(c, W.me); W.floor.see(); pick(W, c.position); },
  close(W) { W.life?.close(); for (const u of PASS.uPass.value) u.w = 0; }
};
// side paths to where each of them is
const SIDE = [[[3, 96], [4, 95]], [[2.6, 66], [-6, 60], [-11, 56.5]], [[2, 54], [-2, 50]], [[4, 38], [-8, 34], [-16, 31]], [[3, 28], [8, 20], [9.4, 12]], [[-9, -14], [-7, -12.5]], [[-2, -90], [-7, -94], [-10, -96]]];
export default world; void abs; void cos;
