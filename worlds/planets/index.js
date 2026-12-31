// Small planets: eight tiny worlds close together in an evening sky, and one that has gone dark. Down is wherever the nearest one is (engine/play/round.js, engine/gfx/round.js).
import '../../engine/audio/orbit.js';
import { mood } from '../../engine/audio/score.js';
import { Orbs } from '../../engine/gfx/round.js';
import { Field, RoundWalk, RoundCam, RoundSpots, FlatEnough, Ways3, vec, along } from '../../engine/play/round.js';
import * as P from './plan.js';
import { useSheet } from './kit.js';
import { home, small } from './home.js';
import { sea, wood, block, desert, winter, hollow, dark } from './far.js';
import { fill, step, each, NAMES } from './play.js';
import { store } from './story.js';
import { CANON } from './song.js';
import { hide } from '../../engine/play/cat.js';
const { max, min, hypot, exp } = Math;
export const world = {
  two: 'free', mine: ['carry', 'slow'], schemes: ['walk'], people: 20, bounds: [-90, -90, 90, 90], start: [0, 0, Math.PI, 9.0], crowd: { reach: 62, behind: 1e3, casts: 9 }, env: [0, 15, -5],
  surfaces: ['grass', 'dirt', 'brick', 'wood', 'plastic', 'fabric', 'sand', 'snow', 'rock', 'bark', 'plaster', 'pantile', 'shingle', 'gravel', 'litter', 'moss', 'desert', 'setts', 'strata', 'ice', 'ashlar'], leaves: ['broad', 'willow', 'needle', ['blossom', [1.0, .62, .72]]],
  hero: { body: 'hoodie', legs: 'pants', shoe: 'sneaker', hair: 'messy', bag: '', scarf: 'long', top: [.80, .34, .16], trim: [1.0, .82, .46], accent: [.16, .46, .60], pants: [.16, .20, .32], hairc: [.12, .065, .05], glowPower: 0 }, guest: { hair: 'pony', top: [.18, .46, .52], trim: [1, .9, .7], accent: [1.0, .60, .24], pants: [.30, .20, .28], hairc: [.42, .20, .08], skin: [.86, .58, .44] },
  look(R) { const F = new Field(P.BALLS), orbs = new Orbs(R, F, { suns: P.SUNS, hours: P.HOURS, warm: [.22, -.28, -.93] }); return { orbs, field: F, dress: (m, o) => orbs.dress(m, o), haze: orbs.haze(), sunCol: [3, 2.6, 2], far: 260, near: .12, ao: .7, wind: [1, 0, .3, 0], grade: { exposure: .62, saturation: 1.12, contrast: .36, vignette: .5, bloomMix: .13, knee: .5 } }; },
  // three hours. The sky, and the light it gives, are painted in gfx/round.js
  skies: {
    rose: { name: 'Rose evening', help: 'The sky as it was when you came: warm on one side, stars on the other.', set: { hour: 0 }, look: {} },
    night: { name: 'Deep night', help: 'Blue, and full of stars. Every small sun looks larger.', set: { hour: 1 }, look: { sunCol: [2.1, 2.0, 2.3], grade: { exposure: .74, saturation: 1.2, contrast: .40, vignette: .56 } } },
    gold: { name: 'Gold morning', help: 'Pale and warm, with hardly a star.', set: { hour: 2 }, look: { sunCol: [3.9, 3.4, 2.5], grade: { exposure: .56, saturation: 1.04, contrast: .30, vignette: .34 } } }
  },
  weather(W, v) { const O = W.orbs, H = ['rose', 'night', 'gold'], S = W.skies || {}, to = S.to && S.busy ? H.indexOf(S.now) : Math.round(v.hour), from = S.busy && S.from ? Math.round(S.from.set.hour) : to, k = from === to ? 1 : max(0, min(1, (v.hour - from) / (to - from))); O.hour(H[from] || 'rose', H[to], k); const dim = [1, .82, 1.1]; O.bright = dim[from] + (dim[to] - dim[from]) * k; },
  *build(W) {
    const F = W.field = W.look.field, O = W.orbs = W.look.orbs; W.space = new FlatEnough(F, F.of.home); W.spots = new RoundSpots(W); W.ways = new Ways3(F); useSheet(W.sheet); W.nearest3 = p => W.everyone.reduce((a, m) => hypot(m.x - p.x, m.y - p.y, m.z - p.z) < hypot(a.x - p.x, a.y - p.y, a.z - p.z) ? m : a); W.near3 = W.nearest3; yield 'Hanging up the sky'; O.dome(W, 'rose'); O.hour('rose', 'rose', 1); O.shadows(W.R);
    yield 'Planting the garden'; yield* home(W); yield* small(W); yield 'Filling the sea'; yield* sea(W); yield 'Growing one tree'; yield* wood(W); yield 'Stacking the houses'; yield* block(W); yield 'Winding up the train'; yield* desert(W); yield* winter(W); yield 'Hollowing one out'; yield* hollow(W); yield* dark(W); yield 'Calling the neighbours'; yield* fill(W);
    // the cat lives on the top half of home, where the ground is nearly flat
    { const q = (u, r, o) => { const p = F.of.home.at(P.dir(u, r)); return { x: p.x, z: p.z, ry: Math.atan2(-p.x, -p.z), ...o }; }; const cat = hide(W, 'planets', [q(45, 142, { pose: 'loaf' }), q(66, 100), q(70, 50, { pose: 'sit' })], { meet: [1.5, -1.7, .4], hint: 'It keeps to the warm side of a wall, and lets the world go round.' }); if (cat) { cat.call = 2; cat.o.wait = () => !(W.story?.q.got() > 1) || W.ui.sayT > .3; } /* not before the first jump has been made */ }
    return { before(dt, R) { O.before(R, R.pair ? R.pair.i : 0); } };
  },
  first(W) { this.stand(W); W.me.carry = null; return W.feet; },
  // a hand under your elbow: the path home leans on your walk until you have been round once, and near a gap you are meant to cross a jump always carries
  hands(W) { W.feet.lean = f => lean(W, f); W.feet.help = (f, b, p) => leap(W, b, p); },
  stand(W) { W.feet = new RoundWalk(W.me, W, W.field); W.cam = new RoundCam(W.R.camera, W.field); W.feet.put(W.field.of.home, P.dir(90, 0), Math.PI); this.hands(W); },
  ready(W) { const S = W.story; if (S.lit) { const b = W.field.of.dark; b.lamps = b.day = b.sky = 1; S.open = 1; } W.orbs.sync(); if (S.got('small')) S.update(0); if (S.got('winter')) W.field.of.winter.s = 1.10; W.orbs.sync(); W.orbs.still(W.R); step(W, 1 / 60); W.goal(); },
  // the second player stands beside the first, whichever way up that is
  join(W) { const a = W.first.kept, f = a.feet, c = W.R.pair ? W.R.pair.eyes[1].camera : W.R.camera, b = f.ball; W.feet = new RoundWalk(W.me, W, W.field); W.cam = new RoundCam(c, W.field); W.cam.half = true; W.me.carry = null; this.hands(W); const e = vec().crossVectors(f.up, f.face); W.feet.put(b, b.go(b.to(f.p), e, 1.3), f.face.clone()); W.carry = null; },
  leave(W) { const q = W.me; if (q.carry) { const s = W.story; if (q.carry === 'flag') { s.step.sea = 1; W.flagBy = null; } if (q.carry === 'sign') s.step.garden = 1; if (q.carry === 'head') s.step.winter = 1; q.carry = null; } if (W.aims[1]) W.aims[1].m.visible = false; },
  before(W, dt) { W.orbs.sync(); void dt; },
  second(W, dt) { each(W, dt); wade(W); },
  update(W, dt) {
    step(W, dt); each(W, dt); wade(W); W.dots.update(dt); W.orbs.sync(); const T = W.orbs.feet?.value; if (T) W.everyone.forEach((m, i) => T[i].set(m.x, m.y, m.z, min(1, .4 + m.speed * .3))); if (T && !W.two) T[1].w = 0; W.lively = max(0, (W.lively || 0) - dt / 12); hear(W, dt);
    // a word about jumping, the first time there is something to jump to
    if (!W.jumped && W.story.got('home') && W.aims[0]?.over && W.aims[0].k > .7 && !(W.ui.sayT > .3)) { W.jumped = 1; W.ui.say(`<b>See the ring up there?</b> That is where you will land. ${W.input.device === 'touch' ? 'Tap' : 'Press'} ${W.input.chip('jump')}.`, 6); W.input.touch?.pulse?.('jump'); }
  },
  on(W, what, a) {
    const S = W.sound, D = W.dots, f = W.feet; if (what === 'jump') D?.burst(f.p, { n: 5, wide: .12, sp: 1.1, up: f.up.clone(), g: 2, size: .12, grow: 1.4, life: .5, c: dust(f), solid: .35 }); else if (what === 'land') { if (a > 1.5) D?.burst(f.p, { n: 9, wide: .18, sp: 1.9, up: f.up.clone(), g: 2, size: .14, grow: 1.8, life: .6, c: dust(f), solid: .4 }); } else if (what === 'step' && f.under === 'water') D?.burst(f.p.clone().addScaledVector(f.up, .5), { n: 3, wide: .15, sp: 1, up: f.up.clone(), g: 5, size: .07, life: .5, c: [.9, 1.1, 1.2] });
    else if (what === 'cross') S.play('over', { k: .8 }); else if (what === 'across') { W.tell('across'); const id = a.to.id; if (W.seenBalls?.[id] || !NAMES[id] || W.trial?.on) return; (W.seenBalls ||= {})[id] = 1; if (id !== 'home' && !(W.ui.sayT > 2)) W.ui.say(`<b>${NAMES[id]}.</b> ${HELLO[id] || ''}`, 4); }
  },
  use(W) { if (W.mover === W.feet && W.input.device !== 'touch' && !W.me.busy && !W.me.carry && !W.toss.on) W.toys.throw(); },
  hello(W) { const S = W.story; W.ui.say(S.lit ? '<b>Welcome back.</b> All of them are lit, and turning.' : S.got('home') ? '<b>There you are again.</b> The lights still follow you.' : '<b>Good evening.</b> This is your house, and that is all of your planet. Go out for a walk. Straight on will do.', 7); W.ping = 9; },
  lead: W => W.story.ending || W.mover !== W.feet ? 0 : W.story.lit ? 0 : W.story.got('home') ? 16 : 1.5,
  via(W, it) { return way(W, it); }, far: (d, it) => it.jump ? it.jump : it.drop ? 'Down here' : Math.round(d) + ' m', spot: W => { const n = W.story.next(); return n && n.id === 'dark' ? n : null; },
  things: W => W.toys.things(), forget(W) { W.story?.forget?.(); for (const k of ['lit', 'seen', 'vines', 'seeds', 'laps', 'toys']) store(k, null); },
  sounds(W) {
    const S = W.sound; S.scene({ room: 'wide', key: 7, air: -2, music: -1, packs: ['orbit'] }); for (const [id, k, q] of AIRS) S.loop(id, k, { k: q, v: 0 }); const lively = mood(W, 7), h = () => max(.25 + .3 * min(1, W.me.speed / 6), W.lively || 0, W.trial?.on ? 1 : 0, lively()); W.song = () => S.song(CANON(h, () => W.story ? W.story.q.got() + (W.story.lit ? 1 : 0) : 0), { k: .8 }); W.song();
  }
};
const HELLO = { sea: 'Mind your shoes. It is only waist deep.', tree: 'One tree, and it holds the whole place together.', block: 'Every side is the front.', desert: 'It looks as if the train is waiting for something.', winter: 'It is snow all the way through.', hollow: 'There is light coming out of the ground.', garden: 'The whole garden is on the inside.', small: 'There is hardly room to turn round.', dark: 'Shutters, all of them closed.' };
const dust = f => f.under === 'snow' ? [1.1, 1.15, 1.3] : f.under === 'sand' ? [1.0, .72, .46] : f.under === 'water' ? [.8, 1, 1.1] : [.62, .56, .44];
// what is heard, and from how far
const AIRS = [['wind', 'wind', .30], ['waves', 'sea', .9], ['leaves', 'leaves', .9], ['chirp', 'insects', .5], ['brook', 'stream', .8], ['rails', 'rails', .7], ['town', 'crowd', .25]];
function hear(W, dt) { if ((W.earT = (W.earT || 0) - dt) > 0) return; W.earT = .12; const c = W.R.camera.position, F = W.field.of, S = W.sound, n = (p, r) => max(0, 1 - c.distanceTo(p) / r) ** 1.5, inn = W.me.ball?.inner, air = !W.feet?.ground; S.rate('wind', inn ? .1 : .5 + (air ? .5 : 0), air ? .8 : .3); S.rate('waves', n(F.sea.c, 24)); S.rate('leaves', max(n(F.tree.c, 22), n(F.home.c, 17) * .4, inn ? .35 : 0)); S.rate('chirp', max(n(F.home.c, 15), inn ? .5 : 0, n(F.hollow.c, 18) * .5)); S.rate('brook', inn ? .7 : 0); const T = W.train; S.rate('rails', T ? min(1, T.v / 2) * n(F.desert.c, 24) : 0, T ? T.v / 2.4 : 0); S.rate('town', n(F.block.c, 16)); const room = inn ? 'temple' : 'wide'; if (W.roomNow !== room) { W.roomNow = room; S.scene({ room }); } }
// wading is slow, and so is walking with something on your shoulder
function wade(W) { const f = W.feet; W.slow = f?.ground && f.under === 'water' ? .66 : W.me.carry ? .9 : 1; W.me.squat = 0; }
// while you go round home for the first time: the way along the path, a few steps on
function lean(W, f) { const S = W.story, b = f.ball; if (!S || S.got('home') || b.id !== 'home' || W.trial?.on) return null; if ((f.leanT = (f.leanT || 0) - 1) > 0) return f.leanD; f.leanT = 6; const p = f.p, L = W.ways.lead(b, p, S.at('home'), 3); return f.leanD = b.at(L.d).sub(p); }
// the ball a jump from here is meant for. Under a letter or the small white moon it is the one you stand on
function leap(W, b, p) {
  const S = W.story; if (!S || W.trial?.on || W.me.busy || b.inner || b.core || b.id === 'comet' || !S.got('home')) return b.core && S?.got('home') && !W.trial?.on ? over(W, b) : null;
  if (b.id === 'block' && !S.got('block') && S.letters.some(l => !l.got && l.p.distanceTo(p) < 4.6)) return b; if (b.id === 'winter' && S.step.winter === 1 && S.headAt?.distanceTo(p) < 5) return b; return over(W, b); }
function over(W, b) { const S = W.story, n = S.next(); if (!n?.b || n.b === b || n.b.shell === b) return null; const q = W.field.of[S.toward(b.id, n.b.id)]; return q && q !== b && !q.inner ? q : null; }
// the way to a mark: over the ground of the ball you are on, and, if it is on another, to the place from which to jump
function way(W, it) {
  const F = W.field, m = W.me, S = W.story, A = m.ball || F.of.home, p = vec(m.x, m.y, m.z), t = vec(it.x, it.y, it.z), B = it.b || F.find(t, null), u = m.up; if (W.mover !== W.feet || !it) return null; if (A === B) { const d = p.distanceTo(t), L = W.ways.lead(A, p, t, 5.5); if (d < 6.5) return { x: t.x, y: t.y, z: t.z, up: 0, left: d }; const q = A.at(L.d, 1.7); return { x: q.x, y: q.y, z: q.z, up: 0, left: L.left }; }
  const next = F.of[S.toward(/comet/.test(A.id) ? 'home' : A.id, B.id)] || B; if (next.inner || A.inner) { const w = F.of.hollow.holes[0].d, q = A.at(w, A.inner ? 1.0 : 1.3), d = A.way(A.to(p), w); if (d < 6) return { x: q.x, y: q.y, z: q.z, up: 0, left: d, drop: 1 }; const L = W.ways.lead(A, p, q, 5.5), r = A.at(L.d, 1.7); return { x: r.x, y: r.y, z: r.z, up: 0, left: d }; }
  const n = next.c.clone().sub(A.c).normalize(), d = A.way(A.to(p), n), at = next.c.clone().addScaledVector(n, -(next.r * next.s + .3)); if (d < 7.5) return { x: at.x, y: at.y, z: at.z, up: 0, left: d, jump: d < 5.2 ? 'Jump' : 'Jump from there' }; const L = W.ways.lead(A, p, A.at(n), 5.5), q = A.at(L.d, 1.7); void u; void along; void exp; return { x: q.x, y: q.y, z: q.z, up: 0, left: d };
}
export default world;
