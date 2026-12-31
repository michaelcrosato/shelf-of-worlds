// Painted valley: a drawing somebody left halfway, and you in it with a brush as tall as you are. What you paint comes alive.
import { Paint, Growth, Drops, PLAIN, RAW } from '../../engine/gfx/paint.js';
import { Quest } from '../../engine/play/life.js';
import { Trial, gatesAt, phantom } from '../../engine/play/trial.js';
import { mood } from '../../engine/audio/score.js';
import { hide, found } from '../../engine/play/cat.js';
import { Geo } from '../../engine/gfx/geo.js';
import '../../engine/audio/paint.js';
import * as P from './plan.js';
import * as L from './land.js';
import * as T from './town.js';
import { Brush } from './brush.js';
import { Folk } from './folk.js';
import { Story, store } from './story.js';
import { Slips, Wood } from './slips.js';
import { SONG } from './song.js';
const { sin, cos, PI, hypot, max, min, random } = Math, { height, C } = P, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const DAY = [-.46, .60, -.66], LOW = [-.80, .30, -.52], MOON = [.52, .50, -.62];
export const world = {
  two: 'free', mine: ['dry'], schemes: ['brush'], people: 13, crowd: { shade: .35 }, /* on pale paper the shade under feet is a light wash */ bounds: P.BOUNDS, ground: P.ground, start: P.START, env: [-90, 14, 0], surfaces: ['fabric', 'plastic', 'wood'], map: { ...P.MAP, height },
  hero: { body: 'vest', legs: 'shorts', shoe: 'boot', hair: 'curly', bag: 'satchel', scarf: 'short', top: [.83, .30, .10], trim: [.93, .82, .60], pants: [.10, .15, .26], accent: [.10, .38, .52], hairc: [.10, .045, .03], skin: [.56, .32, .20] }, guest: { body: 'hoodie', legs: 'pants', hair: 'bob', scarf: undefined, top: [.16, .36, .62], trim: [.95, .80, .40], accent: [.95, .62, .20], hairc: [.40, .20, .08], skin: [.80, .55, .42] },
  look(R) { const paint = this.paint = new Paint(R, { org: P.MAP.org, size: P.MAP.size, cell: .5, height }); return { dress: (m, o) => paint.dress(m, o), sunCol: [1, 1, 1], wind: [.8, .3, .3, 0], clear: 0xffffff, shadow: { near: 30, far: 150, actors: 20, up: 60 }, far: 460, near: .16, haze: PLAIN, grade: RAW, ao: 0, env: { size: 8 } }; },
  // three lights to see it by. The sky takes its own colours from what was painted there; these lie over it
  skies: {
    day: { name: 'Morning wash', help: 'Thin colour, wet paper, the sun behind you.', set: { eve: 0, night: 0 }, look: { sky: { sun: DAY } } },
    evening: { name: 'Red evening', help: 'Long shadows, and the west gone to embers.', set: { eve: 1, night: 0 }, look: { sky: { sun: LOW } } },
    night: { name: 'Ink night', help: 'A dark wash over everything, with the stars left out.', set: { eve: 0, night: 1 }, look: { sky: { sun: MOON } } }
  },
  weather(W, v) { this.light(W, v.eve, v.night); W.eve = v.eve; W.dark = v.night; },
  light(W, e, n) { const f = W.paint.f, u = W.paint.u; if (!f) return; const col = (a, b, c) => mix(mix(a, b, e), c, n), put = (q, c, w) => q.value.set(...c, w); put(f.uSkyA, col([.2, .45, .75], [.70, .36, .42], [.13, .15, .33]), max(e * .80, n * .97)); put(f.uSkyB, col([.97, .86, .66], [.98, .58, .22], [.22, .27, .50]), .35 + .5 * max(e, n)); put(f.uSkyC, col([.80, .83, .92], [.90, .50, .42], [.20, .22, .40]), .56 + .03 * n); put(f.uGlaze, col([1, 1, 1], [1, .86, .72], [.50, .55, .84]), .3 + .7 * e); put(f.uAir, col([.80, .87, .93], [.95, .74, .58], [.20, .24, .44]), 170); u.uTone.value.y = n; u.uTone.value.w = max(e, n) * .9; u.uShade.value.set(...col([.55, .57, .84], [.62, .42, .66], [.40, .44, .78])); },
  *build(W) {
    const paint = W.paint = this.paint, R = W.R; paint.begin(R); R.U.uSunDir.value.set(...DAY).normalize(); yield 'Smoothing the paper'; P.form(); yield; L.ground(W); yield 'Ruling the horizon'; L.water(W); L.beyond(W); yield; L.table(W); yield 'Sharpening the pencils'; L.trees(W); yield; L.great(W); L.bridge(W); yield 'Drawing the houses crooked'; T.town(W); yield; T.mill(W); yield; T.bits(W); yield 'Asking who is still here';
    W.drops = new Drops(R, paint, 340); W.folk = new Folk(W); yield* W.folk.build(); yield 'Filling the pots'; W.story = new Story(W); yield* W.story.build(); W.slips = new Slips(W); yield* W.slips.build(); W.wood = new Wood(W); W.wood.build(); yield;
    // what was painted last time, or the few first washes at this end of the valley
    paint.mask((x, z) => { if (P.bed(x, z) !== null || height(x, z) > 20 || x < -121) return 0; const [a, b] = P.slope(x, z), w = P.way(x, z); return hypot(a, b) > 1 ? 0 : max(0, min(1, (w - .7) / .9)) * P.sm(15, 22, hypot((x + 3) / 1.25, z - 42)); }); yield; if (!paint.load(store('map'))) this.first(W); yield 'Wetting the brush'; W.water.visible = false; if (W.story.done('sailor')) W.level = 1; W.growth = new Growth(R, paint, { count: 2700, area: 27 });
    W.quest = new Quest(W, { items: W.story.items, get words() { return W.story.line(); }, get after() { return W.story.bird ? 'The valley is yours to paint' : 'They are waiting by the great tree'; } }); W.quest.items.forEach(it => { it.got = W.story.done(it.k); }); W.quest.done = W.story.all(); /* where water runs you wade, up to the hips, wherever its bed may be */ const fl = W.space.floor.bind(W.space); W.space.floor = (x, z, y, step) => { const h = fl(x, z, y, step), l = W.level || 0; if (l > .2) { const b = P.bed(x, z); if (b !== null) { const t = b - 1.9 * (1 - P.sm(0, 1, l)) - .74; if (t > h) { W.space.under = 'water'; return t; } } } return h; }; W.touch = (x, z, dt, b) => W.story.touch(x, z, dt, b); W.brushed = (b, t, dt) => W.story.brushed(b, t, dt); W.met = (b, x, z, was, pot) => W.story.met2(b, x, z, was, pot); W.wade = m => { const y = W.story.done('sailor') ? P.bed(m.x, m.z) : null; return y !== null && m.y < y - .15 ? 1 : 0; };
    hide(W, 'paint', [{ x: -72.0, z: -20.4, ry: .9, pose: 'sit' }, { x: -74.4, z: -17.6, ry: .6 }], { meet: [-95.6, -5.4, -1.2], hint: 'It was begun near the start, under a tree, and left at the shoulders.' }); this.trial(W);
    // a big mesh with none of its cells in view makes no call of its own, and the next thing drawn goes missing in its place. An empty call after it sets that right
    const gl = R.renderer.getContext(); R.scene.traverse(m => { if (m.isMesh && m.still !== undefined) m.onAfterRender = () => { if (m.still && !m.shown) gl.drawElements(gl.TRIANGLES, 0, gl.UNSIGNED_SHORT, 0); }; });
  },
  // the painter had got this far: grass at this end, a little sky over it, one wash gone wrong on the hill
  first(W) { const p = W.paint; p.flood({ ...P.ZONES.start, noise: P.noise, tone: P.tone, now: 1, over: 1, wet: 0 }); p.dab(-60, 34, 2.2, C.red, .8, 0); p.dab(-57, 36, 1.3, C.red, .7, 0); p.dab(-20, -20, 2.0, C.yellow, .8, 0); p.dab(P.CHILD.x, P.CHILD.z, 2.4, C.yellow, 1, 0); p.dab(P.SAILOR.x, P.SAILOR.z, 1.3, C.blue, 1, 0); for (const [a, e, r, m] of [[.52, .42, .5, .75], [.60, .30, .35, .65], [.45, .55, .5, .7], [.40, .34, .3, .55], [.68, .5, .4, .5], [.56, .75, .6, .7]]) p.air(a, e, r, C.blue, m); p.settle(); },
  // steps in water throw it up; a step in fresh paint leaves a little of it further on
  step(W, a) { if (a.kind === 'water') W.drops.burst(a.x, a.y + .72, a.z, 5, .7 + a.k, { c: C.blue, s: .05, life: .5, vx: sin(a.ry) * a.k, vz: cos(a.ry) * a.k }); else if (W.paint.at(a.x, a.z).w > .3 && a.k > .5) W.drops.burst(a.x, a.y + .05, a.z, 2, .8, { c: W.paint.at(a.x, a.z).c, s: .03, life: .5 }); },
  hello(W) { const n = W.quest.got(); if (W.story.bird) W.ui.say('Your valley. The colours are where you left them.'); else if (n) W.ui.say(W.story.line() + '.'); else W.ui.say(`Somebody began to paint this valley, and stopped. <b>You have the brush.</b> Down by the shore stands a sailor who could use you.`, 7); if (!W.story.bird) W.after(n ? 1 : 7.2, () => { W.ping = max(W.ping, 9); }); },
  ready(W) { globalThis.document?.documentElement?.classList?.add('paper'); /* white words on white paper: they get a dark label (ui.css) */ W.cam.pitch = .10; W.feet = W.feet instanceof Brush ? W.feet : new Brush(W.me, W); W.board(W.feet, true); W.cam.snap(W.me); },
  join(W) { W.feet = new Brush(W.me, W); if (W.pots.blue) W.feet.pot = 1; W.feet.show0(); W.board(W.feet, true); W.me.live = 1; },
  leave(W) { W.feet.G.visible = false; },
  things: W => [{ name: 'Wash it all clean', help: 'A shower over the whole valley. Everything can be painted again.', state: '', go: () => world.shower(W) }, W.slips.row(), { name: 'Little woods', help: 'Lay blue on yellow, and see what comes up.', state: W.wood.L.length ? `${W.wood.L.length} trees` : '' }, { name: 'Red in the sky', help: 'Look up over the hills, hold the brush, and paint the sky. It takes the hint.', state: '' }],
  spot: W => W.story.bird ? null : { x: P.TREE.x, z: P.TREE.z + 9.5, y: height(P.TREE.x, P.TREE.z + 9.5), up: 2 },
  forget(W) { W.story.forget(); W.slips.forget(); W.trials?.forEach(t => t.forget()); W.gone = true; },
  // rain: thin at first, and then all of it runs off
  shower(W) { if (W.wet > 0) return; W.wet = 9; W.sound.rate('shower', 1); W.ui.say('Rain. Everything that is not drawn runs off the paper.', 4); W.tell?.('wash'); },
  rain(W, dt) { if (!(W.wet > 0)) return; W.wet -= dt; const D = W.drops, c = W.R.camera.position; for (let i = 0; i < 5; i++) { const a = random() * 6.3, r = 2 + random() * 13; D.throw(c.x + cos(a) * r, c.y + 6, c.z + sin(a) * r, .6, -13, 0, { c: [.55, .66, .80], s: .16, life: 1.1, g: 4, long: .12, drag: 0, land: q => { if (random() < .5) D.burst(q.x, q.y + .04, q.z, 2, .8, { c: [.6, .7, .82], s: .03, life: .3 }); } }); D.P[D.i].a = PI / 2; D.P[D.i].va = 0; } W.rT = (W.rT || 0) - dt; if (W.rT < 0 && W.wet < 7.5) { W.rT = .5; W.paint.rain(.62, W.story.bird ? k => { const i = k % 528; return i < 523; } : null); for (let i = 0; i < 4096; i++) { W.paint.sky[i] *= .7; W.paint.S[i] = W.paint.sky[i] * 255; } W.paint.tS.needsUpdate = true; } if (W.wet <= 0) { W.wet = 0; W.sound.rate('shower', 0); store('map', W.paint.save()); } },
  see(W) { for (const s of W.scatters) s.pick(W.R.camera.position); W.growth.update(W.R.camera, W.everyone); },
  update(W, dt) {
    const a = W.crowd.a, w = a.length / W.crowd.max / 4; for (const p of W.crowd.people) { p.live ??= 1; if (p.self) p.live = 1; a[(p.row * w + 63) * 4 + 1] = p.live; } W.story.update(dt); W.folk.update(dt); W.slips.update(dt); W.wood.update(dt); this.rain(W, dt); W.drops.update(dt, height); W.paint.step(dt); W.paint.upload(W.R); if (W.story.done('sailor')) { const l = W.level = min(1, (W.level ?? 0) + dt * .17); if (!W.water.visible || l < 1 || W.water.position.y) { W.water.visible = true; W.water.position.y = -1.9 * (1 - P.sm(0, 1, l)); W.water.updateMatrix(); W.water.updateMatrixWorld(true); } } this.see(W); this.ears(W, dt);
    W.paint.u.uTone.value.z += ((found().includes('paint') ? 1 : .42) - W.paint.u.uTone.value.z) * min(1, dt);
    // red over the hills makes evening, ink makes night, blue or yellow brings the day back
    W.skyT = (W.skyT || 0) + dt; if (W.skied2 && W.skyT > 1) { W.skyT = 0; const q = W.skied2; if (W.skies && !W.skies.busy && q.n > 2.2) { const to = q.id === 'red' ? 'evening' : q.id === 'ink' ? 'night' : 'day'; if (W.skies.now !== to) { W.skies.go(to); W.ui.say(to === 'evening' ? 'Red over the hills, and it is evening.' : to === 'night' ? 'Ink over everything. The stars are only the paper showing through.' : 'Morning again.', 4); } W.tell?.('air', to); if (to === 'evening') W.tell?.('dusk'); W.skied2 = null; } }
    if (W.paint.dirty && !W.paint.floods.length && !W.gone && (W.keepT = (W.keepT || 0) + dt) > 9) { W.keepT = 0; store('map', W.paint.save()); }
  },
  sounds(W) {
    const S = W.sound; S.scene({ room: 'open', key: 5, packs: ['paint'], music: 1 }); S.loop('wind', 'wind', { k: .35, v: .3 }); S.loop('brook', 'stream', { k: .6, v: 0 }); S.loop('fall', 'bigfall', { x: P.FALL.x - 2, y: 8, z: P.FALL.z, near: 6, k: .6, v: 0 }); S.loop('fire', 'fire', { x: P.HOUSES[0].oven[0], z: P.HOUSES[0].oven[2], near: 2, k: .7, v: W.story.done('baker') ? 1 : 0 }); S.loop('shower', 'rain', { k: .8, v: 0 }); S.loop('bristles', 'bristles', { k: 1, v: 0 }); W.skied = (b, az, el) => { const id = P.POTS[b.pot].id, q = W.skied2 && W.skied2.id === id ? W.skied2 : (W.skied2 = { id, n: 0, c: [az, el] }); q.n += 1 / 60; }; W.sings = -1;
    const lv = mood(W, 6); S.song(SONG(() => max(lv(), W.story.lively > 0 ? 1 : 0), k => !!W.pots[k], () => (W.dark || 0) > .5));
  },
  ears(W) { const S = W.sound, m = W.me, on = W.paint.amount(P.RIVER[4][0], P.RIVER[4][1]) > .4 ? 1 : 0, d = min(P.river(m.x, m.z)[0], P.lakeAt(m.x, m.z) < 1.3 ? 4 : 99); S.rate('brook', on * (W.level || 0) * max(0, 1 - max(0, d - 2) / 16)); S.rate('fall', W.story.done('sailor') ? 1 : 0); S.rate('wind', .25 + .6 * max(0, min(1, (m.y - 14) / 14))); const n = (W.dark || 0) > .5 ? 9 : min(5, W.quest.got()); if (n !== W.sings) { W.sings = n; S.sing(n === 9 ? { every: 15, kinds: ['hoot'] } : n ? { every: 11 - n * 1.6, kinds: ['robin', 'finch', 'lark', 'dove', 'tit'].slice(0, n + 1) } : { every: 60, kinds: ['tit'] }); } },
  // before it dries: one long wet line from the pass down to the lake
  trial(W) {
    const pts = [[112, 6], [97, -4], [90.5, -16], [80, -34], [64, -50.5], [46, -45], [27, -46], [9, -33], [3, -16], [12.4, -2.5], [16.2, 14.5], [15.4, 25.5], [26, 34], [41, 46], [26, 51.5], [9, 51.5], [0, 36.5], [-14, 31], [-27, 39.5], [-41, 34], [-50, 35.5]].map(p => [p[0], p[1], height(p[0], p[1])]), G = gatesAt(pts, 2.3); G[9].y = G[10].y = height(12.4, -2.5) + .4; const go = () => { W.off(118.5, 4.5, -PI / 2); W.feet.pot = W.pots.blue ? 1 : 0; W.feet.show0(); W.feet.always = true; W.cam.snap(W.me); W.paint.dab(P.BRIDGE.x, P.BRIDGE.z, 1.4, C.blue, 1, 1); };
    const ghost = () => { const g = new Geo(2); g.push(0, 1.5, 0).sphere(.15, 10, 8).pop(); g.push(0, .9, 0, 0, 0, 0, [.8, 1.7, .5]).sphere(.3, 10, 8).pop(); g.tube([[.1, 1.1, .3], [.1, .1, 1.3]], .05, 6); return phantom(W, g.geometry(), [.35, .55, .95]); };
    const dry = () => W.all(() => { if (W.feet) W.feet.always = false; }); const t = new Trial(W, { id: 'wet', title: 'Before it dries', words: 'One wet line, from the pass down to the lake', look: 'gate', gates: G, medals: [68, 76, 92], foot: true, beside: 1.5, body: () => W.me, ghost, go, end: dry, finish: dry }); W.trials = [t];
  },
  close(W) { globalThis.document?.documentElement?.classList?.remove('paper'); if (W.paint.dirty && !W.gone) store('map', W.paint.save()); W.paint.end(W.R); P.BRIDGE.top = P.BRIDGE.solid = null; }
};
