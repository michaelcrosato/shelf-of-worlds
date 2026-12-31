// The second chapter: the evening after. The glass falls, the lamps swing, and a small boat with two people in it has not come home. You make the harbour fast, climb the
// lighthouse with a new mantle when the lamp fails, take the launch out with the beam behind you, put a line aboard, and bring them in through the mouth on the back of the sea.
//   W.storm.gale, wash: how much of the storm, or of the clean morning after it, there is just now (the sky brings them, see skies in index.js)
//   W.storm.start(step): the story, from one of STEPS. W.storm.park(): put it away again. What has been reached is kept under pw:harbour:storm
import { THREE, wrap } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { Squall } from '../../engine/gfx/squall.js';
import { Glows } from '../../engine/gfx/lampglow.js';
import { Rope, Tow } from '../../engine/play/heavy.js';
import { bodies } from '../../engine/play/life.js';
import { Way } from '../../engine/play/way.js';
import { mood } from '../../engine/audio/score.js';
import '../../engine/audio/gale.js';
import { Heave } from './heave.js';
import { hull } from './boats.js';
import { letters } from '../../engine/kit/build.js';
import { GALE, WASHED, DUSK } from './song.js';
import { Q, LIGHT, WIND, MOUTH, PIERS, BUOYS, height } from './plan.js';
import { SHED } from './props.js';
import { IRON, OAK } from './land.js';
const { PI, sin, cos, max, min, abs, hypot, atan2, random, floor } = Math, sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, rnd = (a, b) => a + (b - a) * random();
const KEY = 'pw:harbour:storm', store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } };
export const STEPS = ['ready', 'lamp', 'out', 'tow', 'home'];
// the barometer and the radio on their post; the small boat, and which way she lies; the fire in the market
export const GLASS = { x: 1.15, z: 12.35 }, PUFFIN = { x: -171, z: 35, ry: -PI / 2 - .25 }, FIRE = { x: 4.7, z: -11.2 }, BERTH = { x: -11.6, z: 12.3, ry: PI / 2 };
// three moorings: which boat of W.floats, the post, and where on the boat the new line goes [side, up, forward]
const MOOR = [{ f: 0, post: [-1.9, -8.82], at: [-.95, 1.15, -3.3], stand: [-1.9, -9.5], sway: .42 }, { f: 1, post: [.55, 13.75], at: [-1.0, 1.55, 3.0], stand: [1.2, 14.0], sway: .16 }, { f: 2, post: [-16.6, 24.75], at: [-.95, 1.55, 3.0], stand: [-16.6, 25.4], sway: .42 }];
const HANG = [[1.75, -6.7], [1.75, 4.7], [1.75, 21.4]], COIL = [6.9, -9.9];
// where a sea breaks on something hard: x, z, and which way the spray goes
const HARD = [[-6, 31.4, 0, 1], [-14, 31.4, 0, 1], [-22, 31.4, 0, 1], [-30, 31.6, 0, 1], [-38, 31.8, -.3, 1], [-42.6, 28, -1, .2], [-66.5, -24, -1, 0], [-63.5, -13, -1, .5], [-56, -7.4, -.3, 1], [-178.5, 6, 1, -.3],
  [-187, 25.5, .2, 1], [-228, 12, -1, 0], [-232, -30, -1, 0], [-175, 68, -.6, -.4]];

export class Storm {
  constructor(W) { this.W = W; this.gale = 0; this.wash = 0; this.lamp = 1; this.spin = 1; this.turn = 0; this.step = ''; this.t = 0; this.mouth = 0; this.hid = null; this.lit = 0; this.flare = 0; this.count = +store(KEY + ':count') || 0; }
  get on() { return this.gale > .5 || this.wash > .5; }
  get done() { return !!store(KEY + ':done'); }

  // ---- what there is of it in the world, all of it out of sight until it is wanted
  *build() {
    const W = this.W, g = W.g, cr = W.crowd; yield 'Reading the glass';
    this.dryAt = { value: new THREE.Vector4(FIRE.x, FIRE.z, -1, -1) }; this.Q = W.squall = new Squall(W.R, { dim: W.lamps ? 1 : .58, dry: this.dryAt, wind: WIND, sea: W.sea, beam: { y: W.lamp.y, r: 1.3 } });
      this.Q.heard = s => this.thunder(s); this.Q.bright = s => this.bright(s); this.Q.pick = () => { const i = this.nth = (this.nth || 0) + 1; return 4.7 + 2.9 * sin(i * .8) + rnd(-.3, .3); };
    // the post on the quay: a brass barometer under a little roof, and the radio in its box. It is there in every weather
    { const { x, z } = GLASS; g.push(x, Q, z, PI / 2); g.set({ ...OAK, c: [.46, .35, .26] }); g.push(0, .85, 0).box(.13, 1.7, .13, .015).pop(); g.push(0, 1.50, .05).box(.52, .78, .07, .012).pop();
      for (const s of [-1, 1]) g.push(s * .16, 1.98, .06, 0, 0, -s * .5).box(.42, .035, .30, .008).pop(); g.set({ l: 'plastic', c: [1.0, .72, .30], m: 1, r: -.3 });
      g.push(0, 1.66, .09, 0, PI / 2).lathe([[.001, 0], [.135, 0], [.15, .02], [.15, .05], [.125, .06], [.122, .03], [.001, .03]], 20, { keep: 1 }).pop(); g.set({ l: 'card', c: [1.3, 1.25, 1.1] });
      g.push(0, 1.66, .125, 0, PI / 2).lathe([[.122, 0], [.001, 0]], 18, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [.05, .05, .06] }); g.push(0, 1.66, .13, 0, 0, .9).box(.008, .19, .004, 0).pop();
      for (let i = 0; i < 9; i++) { const a = -2.3 + i * .575; g.push(sin(a) * .098, 1.66 + cos(a) * .098, .128, 0, 0, -a).box(.006, .022, .003, 0).pop(); } g.set({ l: 'panel', c: [.16, .30, .30], u: .4, r: -.1 });
      g.push(0, 1.28, .13).box(.36, .26, .14, .02).pop(); g.set({ l: 'plastic', c: [.85, .80, .66] }); g.push(-.06, 1.28, .205).box(.17, .17, .01, .004).pop(); g.set({ l: 'plastic', c: [1.0, .72, .30], m: 1, r: -.2 });
      for (const y of [1.33, 1.23]) g.push(.11, y, .20, 0, PI / 2).cyl(.024, .024, .03, 10).pop(); g.pop(); W.space.post(x, z, .16, { y0: Q, y1: Q + 1.9 }); W.T.lit.m = g.m; }
    // three small bollards for the second lines
    g.set({ ...IRON }); for (const m of MOOR) g.push(m.post[0], Q - .06, m.post[1]).lathe([[.13, 0], [.12, .05], [.075, .09], [.07, .27], [.115, .31], [.10, .37], [.001, .39]], 12, { keep: 1 }).pop(); yield;
    this.moor = MOOR.map(m => ({ ...m, boat: W.floats[m.f], rope: new Rope(W, { n: 7, r: .024 }), n: 0 }));
    // storm lanterns that swing on brackets along the quay, brought in before they break
    const lan = new Geo(3), li = new Geo(3), pane = { l: 'plastic', c: [1.0, .86, .60], r: -.3 }; lan.set(IRON); lan.push(0, -.62, 0).lathe([[.001, 0], [.13, 0], [.14, .03], [.10, .05]], 10, { keep: 1 }).pop();
      lan.push(0, -.24, 0).lathe([[.12, 0], [.14, .02], [.05, .12], [.03, .17], [.001, .17]], 10, { keep: 1 }).pop(); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4;
      lan.push(cos(a) * .105, -.42, sin(a) * .105).cyl(.007, .007, .36, 4).pop(); } lan.tube([[0, -.07, 0], [0, 0, 0]], .008, 4); lan.set(pane);
      lan.push(0, -.57, 0).lathe([[.055, 0], [.085, .12], [.075, .26], [.045, .33]], 9, { keep: 1 }).pop(); li.set({ l: 0, c: [1.9, 1.35, .72], a: .05 });
      li.push(0, -.52, 0).lathe([[.03, 0], [.06, .10], [.045, .20], [.001, .26]], 8, { keep: 1 }).pop(); const lg = lan.geometry();
    g.set(IRON); this.hang = HANG.map(([x, z], i) => { g.tube([[1.40, Q + 2.55, z], [x + .02, Q + 2.60, z]], .014, 4); g.tube([[1.40, Q + 2.35, z], [x - .1, Q + 2.58, z]], .010, 4); const b = W.group();
      W.add(lg, { parent: b, actor: 1 }); W.light.mesh(li, b); b.position.set(x, Q + 2.58, z); b.visible = false; return { b, x, z, i, in: false, lamp: { x, y: Q + 2.1, z, c: [1, .70, .34], k: 0, s: 1.2 } }; }); yield;
    // the coil for the launch: on the stones by the market, over your shoulder, and then in the boat
    const coil = new Geo(4); coil.set({ l: 'fabric', c: [.95, .82, .52], u: 5 });
      for (let i = 0; i < 5; i++) coil.tube(Array.from({ length: 17 }, (_, k) => { const a = k / 16 * 2 * PI, r = .27 - .012 * (i % 3) + .012 * sin(a * 3 + i); return [cos(a) * r, .03 + i * .045, sin(a) * r]; }), .026, 5, { keep: 1 });
      const cg = coil.geometry(); cr.thing('coil', cg, W.mat({}), 3); this.coil = W.group(); W.add(cg, { parent: this.coil, actor: 1 }); this.coil.visible = false;
    // the small boat: clinker built, a little shelter forward, a stump of a mast with a lamp, and no rudder to speak of
    { const b = new Geo(5), H = hull(b, { L: 4.9, B: .98, free: .72, well: .44, side: [1.0, .94, .80], stripe: [.78, .16, .10], bottom: [.12, .26, .34], inside: [.80, .72, .56] }), y = H.dk(.4),
      WD = { l: 'timber', c: [.62, .40, .22], r: -.2, u: 1 }, l2 = new Geo(5); b.set({ l: 'panel', c: [.80, .18, .11], u: .5, r: -.1 }); b.push(0, y + .42, 1.05, 0, -.12).box(1.16, .74, .95, .06).pop();
      b.set({ l: 'plastic', c: [1.1, 1.05, .92] }); b.push(0, y + .81, 1.03, 0, -.12).box(1.28, .06, 1.10, .03).pop(); b.set({ l: 'plastic', c: [.10, .13, .16], r: -.4 });
      for (const s of [-1, 1]) b.push(s * .588, y + .48, 1.02, s * PI / 2).box(.5, .26, .02, .01).pop(); b.set(WD); b.push(0, y + .8, .50).cyl(.045, .035, 1.55, 7).pop();
      for (const z of [-.45, -1.55]) b.push(0, y + .24, z).box(1.5, .06, .28, .012).pop(); b.push(.30, y + .52, -2.42, .3, 0, .5).box(.05, .9, .28, .012).pop(); b.set({ l: 'fabric', c: [.80, .66, .42], u: 2 });
      b.push(-.35, y + .12, -1.05, .4).box(.5, .22, .42, .08).pop(); b.push(0, .50, -2.34, PI); letters(b, 'PUFFIN', 0, 0, .012, .13, { l: 'plastic', c: [.12, .24, .34] }); b.pop(); b.set({ l: 'plastic', c: [1.0, .9, .7], r: -.3 });
      b.push(0, y + 2.38, .50).lathe([[.05, -.08], [.075, .10], [.02, .16]], 8, { keep: 1 }).pop(); l2.set({ l: 0, c: [1.9, 1.2, .55], a: .05 }); l2.push(0, y + 2.38, .50).lathe([[.055, -.07], [.08, .09]], 8, { keep: 1 }).pop();
      const G = this.boat = W.group(); W.add(b, { parent: G, actor: 1, material: W.mat({ side: THREE.DoubleSide }) }); W.light.mesh(l2, G); G.visible = false;
      this.pl = { off: [0, y + 2.38, .50], c: [1, .62, .28], k: 0, s: 1.0, x: 0, y: -99, z: 0 }; this.py = y; } yield;
    this.line = new Rope(W, { n: 16, r: .026, len: 12 }); this.tow = new Tow(W, { boat: null, rope: this.line, from: [0, .92, -3.0], to: [0, .95, 2.05], other: { ...PUFFIN, len: 4.9, beam: 1.9 }, anchor: [PUFFIN.x, PUFFIN.z],
      face: PUFFIN.ry, depth: (x, z) => -height(x, z), gap: 3.5 }); const b = this.tow.b; b.self = W.space.mover({ r: 1.15, y0: -4, y1: 1.2, cam: false, get x() { return b.x; }, get z() { return b.z; }, off: true });
    // a fire in the market, with a pot on it
    { const f = new Geo(6), l3 = new Geo(6); f.set(IRON); f.lathe([[.001, .02], [.36, .02], [.40, .10], [.44, .42], [.42, .44], [.37, .12], [.001, .12]], 14, { keep: 1 }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + .4;
      f.tube([[cos(a) * .52, 0, sin(a) * .52], [cos(a) * .36, .5, sin(a) * .36], [0, 1.52, 0]], .016, 5); } f.tube([[0, 1.5, 0], [0, 1.02, 0]], .008, 4);
      f.lathe([[.001, .66], [.16, .67], [.22, .76], [.23, .94], [.25, .97], [.21, .96], [.20, .80], [.001, .80]], 14, { keep: 1 }); f.set({ l: 'fabric', c: [.86, .46, .16], u: 2 });
      f.push(0, .90, 0).lathe([[.001, 0], [.205, 0]], 12, { keep: 1 }).pop(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .05 + .028 * i; l3.set({ l: 0, c: [1.25, .30 + .16 * (i % 2), .07], a: .05 });
      l3.push(cos(a) * r, .24 + .03 * (i % 3), sin(a) * r, a, i, i * 2).box(.12, .08, .10, .02).pop(); }
      // an old brown sail, slung over the lot from the corner of the market to two boathooks
      const at = (u, v) => [-2.5 + 5.0 * u, 2.62 - .42 * v - .42 * sin(PI * u) * (.35 + .65 * v) + .5 * (1 - v) * (1 - v), -2.3 + 4.3 * v]; f.set({ l: 'fabric', c: [.62, .30, .17], u: 1.2, r: .05 });
        f.surf(at, 14, 10, { both: true, thick: .015, size: [5, 4.3], col: (u, v) => { const k = abs((u * 5) % 1 - .5) > .46 ? .72 : .94 + .06 * sin(v * 9); return [.62 * k, .30 * k, .17 * k, 1]; } });
        for (const u of [0, 1]) { const [x, y, z] = at(u, 1); f.set({ ...OAK, c: [.58, .44, .30] }); f.tube([[x * 1.02, 0, z + .1], [x, y + .16, z]], .034, 6, { keep: 1 }); f.set({ l: 'fabric', c: [.9, .78, .5], u: 4 });
        f.tube([[x, y + .05, z], [x * 1.22, .02, z + 1.0]], .012, 4); const [a, b, c] = at(u, 0); f.tube([[a, b, c], [a * .9, b + .35, c - .9]], .012, 4); } f.set({ l: 'wood', c: [.60, .46, .32], u: 1 });
        for (const [x, z, r] of [[-1.35, .25, .1], [1.35, .35, -.15], [-.75, -1.15, .5]]) { f.push(x, .22, z, r).box(.52, .44, .40, .015).pop(); } const B = this.fire = W.group(); B.position.set(FIRE.x, Q, FIRE.z);
        W.add(f, { parent: B, actor: 1 }); W.light.mesh(l3, B); B.visible = false; this.fireLamp = { x: FIRE.x, y: Q + .5, z: FIRE.z, c: [1, .52, .18], k: 0, s: 1.6 }; }
    // hands for the night, in oilskins, and the two from the small boat with a blanket each for when they are home
    const oil = (o, at) => { const p = cr.person({ body: 'coat', legs: 'pants', shoe: 'boot', hair: 'short', hat: 'sun', top: [.98, .70, .10], pants: [.09, .10, .13], accent: [.98, .72, .12], ...o, at: { ...at, y: Q } });
      p.visible = false; return p; }; this.crew = [oil({ skin: [.36, .21, .13] }, { x: 3.1, z: 17.2, ry: -PI / 2 - .3 }), oil({ skin: [.70, .47, .35], beard: 1, hairc: [.62, .58, .54] }, { x: 1.7, z: -5.2, ry: -PI / 2 }),
      oil({ top: [.86, .30, .10], accent: [.86, .32, .10], skin: [.55, .35, .22] }, { x: -31, z: 25.5, ry: -PI / 2 + .3, size: .96 }), oil({ hair: 'bob', skin: [.62, .42, .30] }, { x: -36.4, z: 25.9, ry: -PI / 2 - .2 })];
    this.two = [oil({ top: [.22, .44, .52], accent: [.22, .46, .54], beard: 1, hairc: [.78, .75, .70], skin: [.66, .44, .33] }, { x: 0, z: 0, size: 1 }),
      oil({ top: [.94, .72, .16], accent: [.80, .22, .12], hair: 'pony', skin: [.42, .26, .17] }, { x: 0, z: 0, size: .74 })]; for (const p of this.crew) p.home0 = { x: p.x, z: p.z, ry: p.ry };
    const sh = new Geo(2); sh.set({ l: 'fabric', c: [.62, .17, .12], u: 2.5 }); sh.surf((u, v) => { const a = (u - .5) * 5.0, r = .17 + .16 * v + .015 * sin(a * 6) * v;
      return [sin(a) * r * 1.18, .16 - .52 * v - .03 * cos(a * 5) * v, -cos(a) * r + .02]; }, 22, 7, { both: true, thick: .012, col: (u, v) => abs(v - .82) < .07 || abs(v - .62) < .03 ? [1.0, .84, .52, 1] : [.62, .17, .12, 1] });
      cr.thing('shawl', sh.geometry(), W.mat({ side: THREE.DoubleSide }), 3); bodies(W, [...this.crew, ...this.two]);
      for (const [x, z, r] of [[0, 0, .5], [-2.55, 2.1, .08], [2.55, 2.1, .08], [-1.35, .25, .3], [1.35, .35, .3], [-.75, -1.15, .3]]) { const o = W.space.post(FIRE.x + x, FIRE.z + z, r, { y0: Q, y1: Q + (r < .1 ? 2.2 : .6) }),
      F = this.fire; Object.defineProperty(o, 'off', { get: () => !F.visible }); } this.stay = new Set([...this.crew, ...this.two, W.talk.master, W.talk.keeper, W.talk.monger, W.talk.monger2]); this.glows();
  }

  // at Smoothest there is no grid of lamps: there the nearest six light up whoever stands by them, as in the worlds lit by the sun alone, and the fixed ones lay a pool on the ground
  glows() { const W = this.W; if (W.lamps) return; const deep = o => Object.assign(o, { r: 7, g: -60 });
    this.glow = new Glows(W.R, [...W.T.lamps.filter(l => l.post && l.x < 20).map(l => ({ x: l.x, y: l.y, z: l.z, c: [.62, .42, .21], r: 7, g: undefined, a: 0 })), deep(W.boatLamp), deep(this.pl), deep(this.fireLamp),
    ...this.hang.map(h => deep(h.lamp))], { ground: .13 }); this.glow.u.uK.value = 0; }

  // ---- the sky brings it (weather in index.js) and takes it away again
  weather(v) { const W = this.W, was = this.on; if (this.glow) { this.glow.set(v.gale > .3 ? v.gale : 0); this.glow.halo.visible = false; if (!(v.gale > .3)) this.glow.near(W.R.camera); } this.gale = v.gale; this.wash = v.wash;
    W.sea.rough = v.gale; W.sea.gale.u.uGale.value.z = W.lamps ? 1 : 1.9; W.sea.u.uSea.value.w = 1.05 + .5 * v.gale; this.Q.set(sm((v.gale - .3) / .7)); if (v.gale > .5 && !this.hid) this.hide();
    if (v.gale < .5 && this.hid && W.skies?.now !== 'storm') this.show(); if (was !== this.on) W.tune = ''; }
  // everybody without oilskins goes indoors, the boats that were out are in, the buoys burn
  hide() { const W = this.W; this.hid = new Map(); for (const p of W.crowd.people) if (!p.self && !this.stay.has(p)) { this.hid.set(p, p.visible); p.visible = false;
    } this.fleet = W.fleet.map(f => [f, { x: f.x, z: f.z, ry: f.ry, away: f.away, done: f.done, v: f.v, vis: f.b.visible }]); for (const f of W.fleet) { const q = f.home; Object.assign(f, { x: q.x, z: q.z, ry: q.ry, v: 0 });
    f.b.visible = true; } this.buoys = W.buoys.map(b => b.on); for (const b of W.buoys) b.on = true; W.flock.mesh && (W.flock.mesh.visible = false); for (const h of this.hang) h.b.visible = true;
    for (const p of this.crew) { p.visible = true; Object.assign(p, p.home0, { y: Q, act: 'look' }); } this.loose(); this.pets(false); }
  show() { const W = this.W; for (const [p, v] of this.hid) if (!p.self) p.visible = v; this.hid = null; for (const [f, o] of this.fleet) { if (o.done || W.lit) { f.done = true; f.away = false;
    } else { Object.assign(f, { x: o.x, z: o.z, ry: o.ry, away: o.away, done: o.done, v: o.v }); f.b.visible = o.vis; } } W.buoys.forEach((b, i) => { b.on = W.quest0.items[i].got || W.lit; });
    W.flock.mesh && (W.flock.mesh.visible = true); this.pets(true); for (const h of this.hang) h.b.visible = false; if (this.step !== 'home') for (const p of this.crew) p.visible = false; W.sea.great.h = 0; W.sea.flash = 0;
    W.sea.lamp.c = [0, 0, 0]; this.lamp = this.spin = 1; for (const m of this.moor) m.rope.m.visible = false; for (const f of W.floats) f.sway = undefined; if (this.step && this.step !== 'home') this.park(); }
  // the dog and the cats have more sense than to be out in it
  pets(on) { for (const B of [this.W.dogs, ...this.W.catsets]) for (const q of Object.values(B.m)) q.visible = on; }
  loose() { for (const m of this.moor) { m.n = 0; m.boat.sway = m.sway; } for (const h of this.hang) { h.in = false; h.b.position.set(h.x, Q + 2.58, h.z); } }

  // ---- the story. A list of things to do for each part of it, shown as the goal while it runs
  tasks(step) {
    const n = k => Array.from({ length: k }, () => ({ got: false }));
    return { ready: { items: n(7), text: () => { const a = this.moor.filter(m => m.n < 3).length, b = this.hang.filter(h => !h.in).length, c = this.coiled;
      const L = [a && (a === 1 ? 'tie down one more boat' : `tie down ${a} boats`), b && (b === 1 ? 'bring in one lantern' : `bring in ${b} lanterns`), c < 2 && (c ? 'put the rope in the launch' : 'fetch the rope')].filter(Boolean).join(', ');
      return L ? L[0].toUpperCase() + L.slice(1) : 'Everything is fast'; } }, lamp: { items: n(3), text: () => ['The light is out. Run to its keeper', 'Up the winding steps, and light the lamp again', 'Push the wheel, so that it turns'][this.at] || '' },
      out: { items: n(2), text: () => this.at ? 'Get a line across' : 'Take the launch out, past the buoys, to the rocks' }, tow: { items: n(2), text: () => this.at ? 'Bring them in to the pier' : 'Home, with the tow behind you' },
      home: { items: n(1), text: () => 'There is soup in the market' } }[step] || { items: [], text: () => '' };
  }
  start(step = 'ready') {
    const W = this.W, me = W.me; if (this.step) this.park(); this.step = step; this.at = 0; this.t = 0; this.mouth = 0; this.coiled = STEPS.indexOf(step) > 0 ? 2 : 0; if (W.mover !== W.feet) { W.off(1.6, 9.6, PI);
      } if (W.seat) { me.busy = false; me.act = ''; W.seat = null; W.cam.set(W.feet.camera); }
    const T = this.tasks(step), S = this; W.quest = { o: { title: 'The storm' }, items: T.items, done: false, got: () => T.items.filter(i => i.got).length, left: () => T.items.filter(i => !i.got).length, text: () => T.text(),
      nearest: p => S.near(p), take() { } }; W.skies.go('storm'); if (!this.hid) this.hide(); else this.loose(); store(KEY, step); this.lamp = this.spin = step === 'ready' ? 1 : step === 'lamp' ? 0 : 1;
      this.lost(step === 'out' || step === 'tow' || step === 'ready' || step === 'lamp');
    const i = STEPS.indexOf(step), at = (x, z, ry) => { me.x = x; me.z = z; me.y = W.space.floor(x, z, 3); me.ry = ry; W.feet.vx = W.feet.vz = 0; W.cam.snap(me); }; if (i > 0) { for (const m of this.moor) { m.n = 3;
      m.boat.sway = .06; } for (const h of this.hang) this.bring(h); } this.coil.visible = true; this.stow(); W.sailed = 1; const b = W.boat;
    if (step === 'ready') { at(3.5, 10.2, -.55); W.ping = 9; /* the first boat to be tied down is before you, a few steps away */ Object.assign(b, { x: -8, z: 6.4, ry: -PI / 2, v: 0, thr: 0 });
      W.after(.6, () => W.ui.say('<b>Harbour master:</b> "It is coming in fast. Tie the boats down twice, get those lanterns in, and put the long rope in the launch. You never know."', 9)); }
    if (step === 'lamp') { at(1.9, 9.6, PI); W.after(.5, () => this.fails()); } if (step === 'out') { this.round(); at(PIERS[2].x, -17.5, 0);
      W.after(.6, () => W.ui.say('<b>They are by the rocks, past the last buoy.</b> Take the launch, and keep the light behind you.', 7)); } if (step === 'tow') { Object.assign(b, { x: -150, z: 30, ry: PI / 2 - .1, v: 2, thr: .4 });
      Object.assign(this.tow.b, { x: -162, z: 31, ry: PI / 2, vx: 2, vz: 0 }); W.board(b, true); W.cam.snap(me, b.ry + PI); this.fast(); } if (step === 'home') { this.landed(); at(2.0, 8.8, PI); } b.rest(); W.goal();
  }
  // what is still to be reached this evening: the last part begun, or the first
  resume() { const s = store(KEY); this.start(STEPS.includes(s) ? s : 'ready'); }
  park(keep) { const W = this.W; this.step = ''; W.quest = W.quest0; this.lost(false); this.tow.made = false; this.line.m.visible = false; this.coil.visible = false; this.burn(!!keep); W.sea.great.h = 0;
    for (const p of W.everyone) this.drop(p, 'coil'); this.flare = 0; if (!keep) for (const p of this.two) { p.visible = false; this.drop(p, 'shawl'); this.drop(p, 'mug');
    } W.all(() => { if (W.mover?.heave) W.board(W.who.n ? W.along : W.boat, true); }); W.goal(); }
  drop(p, what) { if (p.items) p.items = p.items.filter(i => i.thing !== what); if (what === 'coil' && p.hold === 'box') p.hold = ''; }
  lost(yes) { this.boat.visible = !!yes; this.tow.b.self.off = !yes; const b = this.tow.b; if (yes) Object.assign(b, { ...PUFFIN, vx: 0, vz: 0, w: 0 }); for (const p of this.two) { p.visible = !!yes; p.soft = true; } }
  tick(i) { const q = this.W.quest; if (!this.step || !q.items[i] || q.items[i].got) return; q.items[i].got = true; this.at = q.got(); this.W.goal(); }
  // the next place to be, for the mark over it
  near(p) { const near = L => L.map(q => ({ it: q, d: hypot(q.x - p.x, q.z - p.z) })).sort((a, b) => a.d - b.d)[0] || null, W = this.W, B = W.boat, up = 1.6, b = this.tow.b;
    if (this.step === 'ready') return near([...this.moor.filter(m => m.n < 3).map(m => ({ x: m.stand[0], z: m.stand[1], y: Q, up })), ...this.hang.filter(h => !h.in).map(h => ({ x: h.x, z: h.z, y: Q, up: 2.9 })),
    ...(this.coiled === 0 ? [{ x: COIL[0], z: COIL[1], y: Q, up: 1 }] : this.coiled === 1 ? [{ x: B.x, z: B.z, y: B.y, up: 2 }] : [])]); if (this.step === 'lamp') { const k = W.talk.keeper;
    return near([this.at === 0 ? { x: k.x, z: k.z, y: k.y, up: 2.3 } : { x: W.lamp.x, z: W.lamp.z, y: W.lamp.y, up: 1.4 }]);
    } if (this.step === 'out') return near([W.mover === B || W.mover === W.along || W.mover.heave ? { x: b.x, z: b.z, y: b.y, up: 3.4 } : { x: B.x, z: B.z, y: B.y, up: 2.4 }]);
    if (this.step === 'tow') return near([this.at ? { x: -7, z: PIERS[1].z - 2, y: Q, up: 1.5 } : W.boat.x < -64 ? { x: -58, z: 3.5, y: 0, up: 3 } : { x: MOUTH.x + 15, z: MOUTH.z - 4, y: 0, up: 3 }]);
    return near([{ x: FIRE.x, z: FIRE.z, y: Q, up: 2.2 }]); }

  // on foot the mark goes along the quay, the piers and the path to the light, and not straight through pots, tables and water
  via(it) {
    const W = this.W, m = W.me, L = LIGHT; if (!this.step || W.mover !== W.feet) return null; const up = m.y > L.y + .3 && hypot(m.x - L.x, m.z - L.z) < 5, high = it.y > L.y + 5;
    if (up || high && hypot(m.x - L.x, m.z - L.z) < 9) { const o = W.winding(m, high); return { x: o.x, y: o.y, z: o.z, up: o.up, left: hypot(it.x - m.x, it.z - m.z) + abs(it.y - m.y) }; }
    this.ways ||= new Way(W, [[[3.3, 10.5], [3.9, -5], [4, -13.5], [1, -17], [1, -23], [-1, -25.5], [-37, -25.5], [-38, -26], [-41, -26], [-42.5, -24.5], [-45.5, -21.5], [-47, -18.5]], [[-29, -25.5], [-29.5, -15.5, 1.1]], [[4, -7], [7, -10]], [[3.3, 10.5], [-1, 10.1, 1.1], [-6, 9.8, 1.1], [-8, 8, 1.1]],
      [[3.9, -1], [1.5, -3], [1, -7.5], [-2, -9.5, 1.1]], [[3.4, 11], [1, 14]], [[3.4, 11], [3.5, 17], [2.2, 19]], Object.assign([[2.2, 19], [2.2, 24.6], [1.4, 26.4], [-4.5, 26.4, 1.3], [-16.5, 25.8, 1.3]], { tight: true })], { ahead: 7, bend: 3 }); return this.ways.to(m, it);
  }
  // ---- part one: making ready
  haul(m) { const W = this.W, r = m.rope, a = m.rope.a, b = m.rope.b, d = hypot(a.x - b.x, a.y - b.y, a.z - b.z), slack = r.len - d; W.me.act = 'pickup'; W.me.k = .7; W.after(.5, () => { if (W.me.act === 'pickup') W.me.act = '';
    }); if (m.wait > 0) return; m.wait = .45; if (slack > .10 || m.easy > 3) { m.n++; m.easy = 0; W.sound.play('taut', { x: a.x, z: a.z, k: .8 }); W.input.rumble(.35 + .15 * m.n, .3, 130); if (m.n >= 3) { m.boat.sway = .06;
    W.sound.play('ok'); W.after(.2, () => W.sound.play('take')); W.ui.say(DOUBLED[(this.dm = (this.dm ?? -1) + 1) % 3], 3.5); W.tell('moor', (this.dm % 3) + 1); this.got(); } } else { m.easy = (m.easy || 0) + 1;
    W.sound.play('taut', { x: a.x, z: a.z, k: .35 }); W.input.rumble(.15, .4, 80); W.ui.say('<b>She is pulling.</b> Wait until she swings back and the line goes slack.', 3); } }
  bring(h) { h.in = true; h.b.rotation.set(0, h.i, 0); h.b.position.set(2.05 + h.i * .42, Q + .62, 12.6 + .14 * (h.i % 2)); h.lamp.x = h.b.position.x; h.lamp.y = Q + .15; h.lamp.z = h.b.position.z; h.b.updateMatrixWorld(true); }
  got() { const n = this.moor.filter(m => m.n >= 3).length + this.hang.filter(h => h.in).length + (this.coiled === 2 ? 1 : 0), q = this.W.quest; if (this.step !== 'ready') return; q.items.forEach((it, i) => { it.got = i < n; });
    this.at = n; this.W.goal(); if (n < 7) this.W.after(.9, () => { if (this.step === 'ready') { const m = this.W.me, q = this.near(m)?.it; this.W.ping = 8; if (q) this.W.cam.glance(m, q.x, q.z, .2); } }); if (n >= 7) { this.step = 'wait'; this.W.after(2.2, () => { if (this.step === 'wait') this.start2('lamp'); }); } }
  // from one part to the next, without going anywhere
  start2(step) { const W = this.W, T = this.tasks(step); this.step = step; this.at = 0; this.t = 0; W.quest.items = T.items; W.quest.text = T.text; W.quest.got = () => T.items.filter(i => i.got).length;
    W.quest.left = () => T.items.filter(i => !i.got).length; store(KEY, step); if (step === 'lamp') this.fails(); W.goal(); W.ping = 7; }
  stow() { if (this.coiled === 0) { this.coil.position.set(COIL[0], Q + .02, COIL[1]); this.coil.rotation.set(0, 0, 0); } this.coil.visible = this.coiled !== 1 && !this.tow.made; }

  // ---- part two: the light goes out
  fails() { const W = this.W; W.sound.play('static', { x: GLASS.x, z: GLASS.z, k: 1.2 }); W.ui.say('<b>The radio:</b> "...the Puffin. Two of us. Our rudder has gone, we are by the rocks..."', 6.5); this.spin = 1;
    W.after(3.2, () => { if (this.step !== 'lamp') return; this.failing = 1.6; W.sound.play('shut', { x: LIGHT.x, z: LIGHT.z, k: .6 }); });
    W.after(6.8, () => { if (this.step === 'lamp' && this.at === 0) W.ui.say('<b>Harbour master:</b> "The light! They will never find the mouth without it. Run up to the keeper, there is a spare mantle."', 8); }); }
  relight() { const W = this.W, l = W.lamp; W.sound.play('mantle', { k: 1.2 }); W.input.rumble(.3, .6, 300); this.kindle = .01;
    for (let i = 0; i < 3; i++) W.after(.3 + i * .3, () => W.sparks.burst(l.x, l.y, l.z, 20, 1.0, [1, .8, .4])); W.ui.say('<b>It catches.</b> Now the clockwork: give the wheel three good pushes.', 5); this.pushes = 0; this.tick(1); }
  push() { const W = this.W; this.pushes = (this.pushes || 0) + 1; W.sound.play('taut', { k: .7 }); W.input.rumble(.5, .4, 160); W.me.act = 'toss'; W.me.k = 0; let k = 0; W.each(dt => { k += dt * 2.2; W.me.k = min(1, k);
    if (k >= 1) { if (W.me.act === 'toss') W.me.act = ''; return true; } }); this.spinTo = this.pushes / 3; if (this.pushes >= 3) { this.tick(2); W.sound.play('done'); W.after(2.4, () => { if (this.step === 'lamp') { this.signal();
    W.ui.say('<b>There. Low down, by the rocks, a red light.</b> They have seen you.', 6); } }); W.after(8.2, () => { if (this.step === 'lamp') { this.round(); this.start2('out');
    W.ui.say('<b>The harbour master has brought the launch round.</b> She is at the small pier under the lighthouse, with the coil in her.', 8); } }); } }
  // a red light goes up from the small boat
  signal() { const W = this.W, c = W.cam; this.flare = .001; if (W.mover === W.feet && W.me.y > LIGHT.y + 5) { c.set({ ...W.feet.camera, dist: 3.4, up: 1.75, side: 1.25 });
    c.yaw = atan2(LIGHT.x - PUFFIN.x, LIGHT.z - PUFFIN.z) - .12; c.pitch = .02; W.after(7, () => { if (W.mover === W.feet && !W.watch) c.set(W.feet.camera); }); } W.sound.play('whoosh', { x: PUFFIN.x, z: PUFFIN.z, k: .8 }); }
  round() { const b = this.W.boat; if (this.W.mover !== b) { Object.assign(b, { x: PIERS[2].x + 2.5, z: -17.2, ry: 0, v: 0, thr: 0, slide: 0 }); b.rest(); } }

  // ---- part three and four: the line, and home
  within() { const B = this.W.boat, b = this.tow.b; return hypot(B.x - b.x, B.z - b.z); }
  fast() { const W = this.W, T = this.tow; T.boat = W.boat; T.made = true; T.rope.len = 12; this.line.m.visible = true; T.point(T.boat, T.o.from, this.line.a); T.point(T.b, T.o.to, this.line.b);
    if (this.line.p[0].y < -50) this.line.lay(); this.coil.visible = false; this.two[0].act = 'wave'; if (this.step === 'out') { this.tick(1); W.sound.play('done'); W.input.rumble(.5, .8, 260);
    W.after(1.6, () => { if (this.step !== 'out') return; this.start2('tow'); W.ui.say('<b>Made fast.</b> Take it up gently, and bring them home. The seas will be behind you now.', 7); }); } }
  // the mouth of the harbour: the music stops, and one great sea comes up behind and carries the two boats through
  passage(dt) {
    const W = this.W, B = W.boat, g = W.sea.great, S = W.sound, [wx, wz] = [.985, .17]; if (this.mouth === 0 && B.x > -90 && B.x < -50 && abs(B.z - 14) < 40) { this.mouth = 1; this.mt = 0; W.tune = 'none'; S.song(null); W.ui.say('<b>The mouth.</b> Keep her straight.', 4); }
    if (this.mouth === 1) { this.mt += dt; if (B.x > -73 || this.mt > 5) { this.mouth = 2; this.mt = 0; g.x = wx; g.z = wz; g.s = B.x * wx + B.z * wz - 19; g.h = 0; this.caught = false; S.play('breaker', { x: B.x - 20, z: B.z, k: .7 }); } }
    if (this.mouth === 2) { this.mt += dt; const at = B.x * wx + B.z * wz, gap = at - g.s, want = gap > 5 ? max(5, B.v) + 3.6 : gap > -2 && B.x < -31 ? max(5.5, abs(B.v)) + .55 : 12; g.s += want * dt;
      const top = B.x > -31 || gap < -14 ? 0 : 2.5; g.h += (top - g.h) * min(1, dt * (top ? 1.1 : .7)); if (gap < 7 && !this.caught) { this.caught = true; S.play('breaker', { k: 1.3 }); S.play('gust', { k: 1 });
      W.input.rumble(.9, .8, 700); W.ui.say('<b>Here it comes. Go with it!</b>', 3.5); B.push = 1.2; } if (this.caught && gap < 9 && gap > -4) { B.push = (B.push || 0) + (B.v > 1 ? 2.6 * dt : 0);
      if (random() < dt * 14) this.Q.burst(B.x - sin(B.ry) * 4 + rnd(-6, 6), B.y + 1, B.z + rnd(-7, 7), 6, 2.4, 1, 3, .8, 1.2); } if (B.x > -29) this.through(); else if (this.mt > 26 && g.h < .2) { this.mouth = 0; g.h = 0; } }
  }
  through() { const W = this.W; if (this.mouth === 3) return; this.mouth = 3; this.tick(0); W.tune = ''; W.sound.play('ship', { x: -7, z: -7, k: 1 }); W.after(1.2, () => W.sound.play('ship', { x: -22, z: 22, k: .8 }));
    W.after(.8, () => W.sound.play('done')); W.after(2.2, () => W.sound.play('cheer', { x: -30, z: 26, k: .8 })); W.ui.say('<b>You are in.</b> Every lamp in the harbour is lit for you. Bring them to the pier.', 7); W.tell('home', 1);
    for (const p of this.crew) p.happy = 1; W.after(6, () => { for (const p of this.crew) p.happy = 0; }); }
  landed(slow) { const W = this.W; this.step = 'home'; this.tow.made = false; this.line.m.visible = false; const at = { x: this.tow.b.x, z: this.tow.b.z, ry: this.tow.b.ry }; this.lost(false); this.boat.visible = true;
    this.tow.b.self.off = false; Object.assign(this.tow.b, slow ? at : BERTH, { vx: 0, vz: 0, w: 0 }); this.tow.o.anchor = [BERTH.x, BERTH.z]; this.tow.o.face = BERTH.ry; this.burn(true); this.gather(); this.at = 0; }
  burn(on) { this.fire.visible = on; this.dryAt.value.z = on ? 2.5 : -1; this.dryAt.value.w = on ? 2.2 : -1; }
  // the two of them by the fire, in blankets, with something hot
  gather() { const F = FIRE; [[-1.35, .25, PI / 2 + .1, .46], [-.75, -1.15, .55, .46]].forEach(([x, z, ry, h], i) => { const p = this.two[i];
    Object.assign(p, { x: F.x + x, z: F.z + z, y: Q, ry, rx: 0, rz: 0, act: 'sit', seat: h, visible: true, soft: false, hold: 'cup' }); this.drop(p, 'shawl'); this.drop(p, 'mug');
    p.items = [...(p.items || []), { thing: 'shawl', bone: 'chest', at: [0, .06, 0] }, { thing: 'mug', bone: 'handR', at: [0, -.04, .04] }]; }); const c = this.crew;
    Object.assign(c[0], { x: F.x + 1.1, z: F.z - 1.45, ry: -.6, act: 'talk' }); Object.assign(c[1], { x: F.x - 2.0, z: F.z + 1.9, ry: 2.6, act: 'look' }); }
  // soup, and the storm blowing itself out over it
  soup() {
    const W = this.W, me = W.me, x = FIRE.x + 1.35, z = FIRE.z + .35; W.feet.vx = W.feet.vz = 0; Object.assign(me, { x, z, y: Q, ry: -PI / 2 - .15, busy: true, act: 'bench', hold: 'cup' });
      W.seat = { act: 'bench', h: .46, cup: 1 }; me.items = [...(me.items || []), { thing: 'mug', bone: 'handR', at: [0, -.04, .04] }]; W.cam.set({ ...W.feet.camera, dist: 3.9, up: 1.05, side: .7 }); W.cam.yaw = .75; W.cam.pitch = .10;
      W.sound.play('take'); W.ui.say('<b>Soup.</b> Mostly potato. The best there has ever been.', 6); if (this.supping) return; this.supping = true; this.tick(0);
    W.after(6.5, () => W.ui.say('<b>The young one:</b> "We saw the light go out. Then we saw it come back."', 6)); W.after(8, () => { W.skies.go('clear', 15); });
      W.after(13.5, () => W.ui.say('<b>The old one:</b> "I have been out in worse. I have never been so glad of a rope."', 6)); W.after(21, () => this.over());
  }
  over() { const W = this.W; this.supping = false; store(KEY, null); store(KEY + ':done', '1'); W.hour = 'clear'; this.park(true); for (const p of this.crew) p.visible = false; this.placed = 0; this.boat.visible = true;
    this.tow.b.self.off = false; W.sound.play('done'); W.ui.say('<b>It has blown itself out.</b> Everything is washed and shining, and nobody is missing.', 8); W.tell('puffin', 1); }

  // what she feels, heard: the hull coming down, water over the bow, the line snatching, a knock against the other boat
  felt(what, a) { const W = this.W, S = W.sound; if (what === 'slam' || what === 'green') S.play(what, { k: .45 + .6 * a }); else if (what === 'jerk') { S.play('taut', { k: .5 + .5 * a }); W.input.rumble(.3 + .4 * a, .3, 140);
    if (a > .75 && !this.eased) { this.eased = 1; W.ui.say('<b>The line snatches.</b> Ease off when it goes tight, and go on when it hangs.', 4.5);
    } } else if (what === 'bump' && this.boat.visible && this.within() < 4.6 && this.t - (this.sorry ?? -9) > 6) { this.sorry = this.t; W.ui.say('<b>Gently.</b> She has had knocks enough for one night.', 3.5); } }

  // ---- storm watching: something hot, the rail, and how long until the thunder
  watch() { const W = this.W, me = W.me; W.feet.vx = W.feet.vz = 0; Object.assign(me, { x: LIGHT.x - 2.72, z: LIGHT.z + .5, ry: -PI / 2, busy: true, act: 'rail', hold: 'cup' });
    me.y = W.space.floor(me.x, me.z, LIGHT.y + LIGHT.top + .3); me.items = [...(me.items || []), { thing: 'mug', bone: 'handR', at: [0, -.04, .04] }]; W.watch = { run: 0, live: null };
    W.cam.set({ ...W.feet.camera, dist: 4.4, up: 1.5, side: 1.1, high: .6, low: -.5 }); W.cam.yaw = PI / 2 + .25; W.cam.pitch = .06; this.Q.wait = min(this.Q.wait, 2.5);
    W.ui.say(`<b>A warm mug, and the best seat there is.</b> When it flashes, count. Press ${W.input.chip('use')} when you think the thunder will come.`, 9); }
  unwatch() { const W = this.W, me = W.me; if (!W.watch) return; W.watch = null; me.busy = false; me.act = ''; me.hold = ''; this.drop(me, 'mug'); W.ui.gauge(null); W.cam.set(W.feet.camera); }
  bright(s) { const W = this.W; W.all(() => { if (W.watch) W.watch.live = { t: 0, sec: s.seconds, called: null }; }); }
  thunder(sec) { const W = this.W, near = sec < 4; W.sound.play(near ? 'bolt' : 'peal', { k: near ? 1.1 - sec * .08 : 1 - (sec - 4) * .07 }); W.input.rumble(max(.1, .7 - sec * .08), max(.05, .4 - sec * .05), near ? 700 : 900);
    W.all(() => { const w = W.watch; if (!w?.live) return; const e = w.live.called === null ? null : w.live.called - w.live.sec, n = Math.round(w.live.sec), km = (w.live.sec * .343).toFixed(1); w.live = null; w.rest = 2.5;
    if (e === null) W.ui.say(`<b>${n} seconds.</b> That one was ${km} kilometres off.`, 4); else if (abs(e) < 1) { w.run++; W.sound.play('chime');
    W.ui.say(`<b>${abs(e) < .35 ? 'On the very second.' : 'Well counted.'}</b> ${n} seconds, ${km} kilometres.${w.run > 1 ? ` That is ${w.run} in a row.` : ''}`, 4.5); if (w.run > this.count) { this.count = w.run;
    store(KEY + ':count', String(w.run)); } W.tell('thunder', w.run); } else { w.run = 0; W.ui.say(`<b>${e < 0 ? 'Too soon' : 'Too late'}.</b> It took ${n} seconds. ${n > 5 ? 'A long way off.' : 'Close.'}`, 4); } }); }
  // the use button when nothing near wanted it
  use() { const W = this.W, w = W.watch; if (!w) return false; if (w.live && w.live.called === null) { w.live.called = w.live.t; W.sound.play('tick2'); W.input.rumble(.1, .3, 50); } return true; }

  // ---- what one can do. Everything here is quiet unless there is a storm
  spots() {
    const W = this.W, S = W.spots, foot = () => W.mover === W.feet && !W.seat && !W.watch, on = s => foot() && this.gale > .5 && this.step === s, say = (p, name, lines) => S.add({ get x() { return p.x; }, get z() { return p.z;
      }, get y() { return p.y; }, r: 1.9, when: () => foot() && p.visible && (this.gale > .5 || this.two.includes(p)) && !(this.step === 'ready' && this.t < 16), label: `Talk to the ${name}`, use: () => { const L = lines(), i = p.said2 = (p.said2 ?? -1) + 1;
      W.ui.say(`<b>${name[0].toUpperCase() + name.slice(1)}:</b> "${L[i % L.length]}"`, 6); W.sound.play('ui'); } });
    S.add({ x: GLASS.x + .3, z: GLASS.z, y: Q, r: 1.5, when: foot, label: () => this.gale > .5 || !W.lit ? 'Look at the glass' : 'Tap the glass', use: () => { W.sound.play('tick2');
      if (this.gale > .5) W.ui.say(this.step ? '<b>As low as it goes.</b> The needle is lying down.' : '<b>As low as it goes.</b> Somebody is out in this. It says so on the board, and under To do in the menu.', 5);
      else if (!W.lit) W.ui.say('<b>Fair, and falling a little.</b> Tomorrow evening may be another matter.', 5); else if (this.wash > .5) W.ui.say('<b>Set fair.</b> You would never think it.', 4);
      else { W.ui.say('<b>The needle drops as you watch.</b>', 4); W.sound.play('gust'); W.after(1.6, () => this.resume()); } } });
    for (const m of this.moor) S.add({ x: m.stand[0], z: m.stand[1], y: Q, r: 1.9, pull: 1.6, when: () => on('ready') && m.n < 3, label: () => m.n ? `Haul (${m.n} of 3)` : 'Tie the boat down', use: () => this.haul(m) });
      for (const h of this.hang) S.add({ x: h.x, z: h.z, y: Q, r: 2.0, pull: 1.6, when: () => on('ready') && !h.in, label: 'Bring in the lantern', use: () => { this.bring(h); W.sound.play('take'); W.input.rumble(.2, .3, 90); W.me.act = 'pickup';
      W.me.k = .1; W.after(.6, () => { if (W.me.act === 'pickup') W.me.act = ''; }); const n = this.hang.filter(q => !q.in).length;
      W.ui.say(n ? `<b>One less to break.</b> ${n === 1 ? 'One more' : 'Two more'} along the quay.` : '<b>That is all the lanterns.</b>', 3); this.got(); } });
    S.add({ x: COIL[0], z: COIL[1], y: Q, r: 1.9, pull: 1.6, when: () => on('ready') && this.coiled === 0, label: 'Pick up the rope', use: () => { this.coiled = 1; this.coil.visible = false; const m = W.me; m.hold = 'box';
      m.items = [...(m.items || []), { thing: 'coil', bone: 'chest', at: [0, -.30, .36] }]; this.bearer = m; W.sound.play('take'); W.goal(); } }); S.add({ get x() { return W.boat.x; }, get z() { return W.boat.z;
      }, get y() { return W.boat.y; }, r: 3.3, tall: 3, when: () => on('ready') && this.coiled === 1 && this.bearer === W.me, label: 'Put the rope in the launch', use: () => { this.coiled = 2; this.drop(W.me, 'coil'); this.stow();
      W.sound.play('ok'); W.sound.play('splash', { k: .2 }); this.got(); } });
    const K = W.talk.keeper; S.add({ get x() { return K.x; }, get z() { return K.z; }, get y() { return K.y; }, r: 2.3, when: () => on('lamp') && this.at === 0, label: 'Take the new mantle', use: () => { W.sound.play('take');
      W.ui.say('<b>Keeper:</b> "Mind it, it is only ash and good intentions. Up you go. My knees would never get there in time."', 7); this.tick(0); } });
    const top = LIGHT.y + LIGHT.top + .06; S.add({ x: LIGHT.x, z: LIGHT.z, y: top, r: 3.4, tall: 1.6, when: () => on('lamp') && this.at === 1, label: 'Fit the mantle', use: () => this.relight() });
      S.add({ x: LIGHT.x, z: LIGHT.z, y: top, r: 3.4, tall: 1.6, when: () => on('lamp') && this.at === 2 && !(this.kindle < 1), label: () => `Push the clockwork (${this.pushes || 0} of 3)`, use: () => { if (this.pushes < 3) this.push();
      } });
    S.add({ x: LIGHT.x - 2.6, z: LIGHT.z + .5, y: top, r: 2.2, tall: 1.4, when: () => foot() && this.gale > .9 && this.step !== 'lamp', label: 'Watch the storm', use: () => this.watch() });
    S.add({ get x() { return W.me.x; }, get z() { return W.me.z; }, get y() { return W.me.y;
      }, r: 3, when: () => this.step === 'out' && !this.tow.made && (W.mover === W.boat || W.along && W.mover === W.along) && this.within() < 15.5 && this.within() > 4 && abs(W.boat.v) < 4.2, label: 'Throw the line',
      use: () => { const L = (this.lines ||= [])[W.who.n] ||= new Heave(W, this); W.board(L, true); } });
    S.add({ x: FIRE.x + 1.35, z: FIRE.z + .35, y: Q, r: 2.6, when: () => foot() && this.step === 'home' && !this.supping, label: 'Have some soup', use: () => this.soup() });
    say(W.talk.master, 'harbour master', () => ({ ready: ['Moorings, lanterns, and the coil. In any order you like, as long as it is now.', 'Haul when she swings in. You will never beat her when she is pulling.'],
      lamp: ['The keeper has a spare mantle. Along by the beach, and up.', 'Without that light they are guessing.'],
      out: ['I have put her at the small pier under the light.', 'Take the seas on her shoulder. Not flat on, and never on the beam.'],
      home: ['Two out, two in. Go and get warm.'] }[this.step] || ['There is nothing out there tonight but weather. I have counted twice.', 'If you must go out in it, keep the light where you can see it.']));
      say(this.crew[0], 'deck hand', () => this.step === 'home' ? ['Three seconds I took my eyes off you, and you were through.', 'Sit down before you fall down.'] : ['The inn has gone very quiet. Everyone is counting heads.',
      'My hat has gone to the island. It will like it there.']); say(this.crew[1], 'rope maker', () => ['That line will hold a church. I made it myself.', 'When she snatches, ease off. When she lies quiet, go on.']);
      say(this.crew[2], 'mate', () => ['Mind your feet out here. The mole is taking them green.', 'Watch the third one. It is always the third one.']);
      say(this.crew[3], 'lookout', () => this.step === 'out' ? ['There. Red, low down. Past the last buoy, by the rocks.'] : ['You can count them coming in. One, two, then a big one.',
      'As long as that light goes round, they know where home is.']);
    say(this.two[0], 'old sailor', () => ['She has a new rudder coming. This one will be bolted on.', 'Sixty years, and I still learn something every time I am wrong.']);
      say(this.two[1], 'young sailor', () => ['I threw the red light! I held on to my hat with the other hand.', 'Can we go out again tomorrow?']);
  }
  // every spot of the first chapter keeps quiet while there is a storm, except those that a storm needs too
  still() { for (const s of this.W.spots.list) { const w = s.when, keep = /^(Take the boat out|Step ashore|Sit down|Ride along)$/.test(typeof s.label === 'string' ? s.label : '');
    if (!keep) s.when = () => !(this.gale > .5 || this.step) && (!w || w()); else if (s.label === 'Sit down') s.when = () => (!w || w()) && !(this.gale > .5 && this.step && this.step !== 'home'); /* nobody rests now */ else if (s.label === 'Take the boat out') s.when = () => (!w || w()) && !(this.gale > .5 && /ready|wait|lamp|home/.test(this.step)); } }

  // ---- every frame
  update(dt) {
    const W = this.W, k = this.gale, Q1 = this.Q, S = W.sound; this.t += dt; if (this.step && k > .5 && !W.watch && (W.mover === W.feet || W.mover === W.boat)) W.lead(dt, 14); if (k > .02 || Q1.k > 0) { this.wet = 1; Q1.update(dt, W.R.camera, { busy: W.skies?.busy, quiet: W.input.set?.shake === false, dry: this.under() }); } else if (this.wet) { this.wet = 0; Q1.clear(); }
    S.rate('gale', k * (this.under() ? .5 : 1), k * (.55 + .3 * sin(W.t * .21) + .15 * sin(W.t * .53))); S.rate('downpour', k * (this.under() ? .8 : .7)); S.rate('breakers', k * .9);
      if (k < .02) { if (!this.told && W.lit && W.e === 1 && !this.done && W.mover === W.feet && hypot(W.me.x - GLASS.x, W.me.z - GLASS.z) < 4.5) { this.told = 1;
      W.ui.say('<b>The glass on the post has dropped.</b> Give it a tap, and see.', 5); } this.second(dt); if (this.boat.visible) this.small(dt); if (this.wash > .5) this.morning(dt); return; }
    W.sea.rough = k * (W.input.set?.shake === false ? .7 : 1); // calmer pictures, calmer sea
    // the light: it fails, it catches, it turns
    if (this.failing > 0) { this.failing -= dt; this.lamp = this.failing > 0 ? max(0, this.failing / 1.6) * (random() < .5 ? .3 : 1) : 0; } if (this.kindle && this.kindle < 1) { this.kindle = min(1, this.kindle + dt * .7);
      this.lamp = this.kindle; } if (this.step === 'lamp' && this.at < 2) this.spin += ((this.lamp > .1 && !this.kindle ? 1 : 0) - this.spin) * min(1, dt * .8);
      else if (this.step === 'lamp') this.spin += ((this.spinTo || 0) - this.spin) * min(1, dt * 1.4); else this.spin = 1; this.turn += dt * .52 * this.spin; const l = W.sea.lamp, b = k * this.lamp * .9; l.x = LIGHT.x; l.z = LIGHT.z;
      l.a = this.turn; l.c[0] = b; l.c[1] = .84 * b; l.c[2] = .56 * b;
    if (W.pod) W.pod.next = max(W.pod.next || 0, 5); // dolphins have more sense
    // lanterns in the wind; the moorings; the red light
    for (const h of this.hang) { if (h.in) continue; const w = W.t * 2.6 + h.i * 2; h.b.rotation.set(.16 * sin(w * .7), 0, .38 + .30 * sin(w) + .1 * sin(w * 2.7)); h.b.updateMatrixWorld(true);
      h.lamp.x = h.x + sin(h.b.rotation.z) * .42; h.lamp.y = Q + 2.58 - .42 * cos(h.b.rotation.z); h.lamp.z = h.z; }
    for (const m of this.moor) { m.wait = max(0, (m.wait || 0) - dt); const r = m.rope, near = m.n > 0 && W.afar(m.post[0], m.post[1]) < 45; r.m.visible = near; const M = m.boat.b.matrixWorld.elements, [a, y, c] = m.at;
      r.b.x = M[0] * a + M[4] * y + M[8] * c + M[12]; r.b.y = M[1] * a + M[5] * y + M[9] * c + M[13]; r.b.z = M[2] * a + M[6] * y + M[10] * c + M[14]; r.a.x = m.post[0]; r.a.y = Q + .2; r.a.z = m.post[1];
      const d = hypot(r.a.x - r.b.x, r.a.y - r.b.y, r.a.z - r.b.z); m.mean = (m.mean ?? d) + (d - (m.mean ?? d)) * min(1, dt * .25); r.len = m.mean * [1.13, 1.10, 1.06, 1.005][m.n]; if (r.p[0].y < -50) r.lay(); if (near) r.update(dt); }
    if (this.flare > 0) { this.flare += dt; if (this.flare > 11) this.flare = 0; }
    if (this.glow) this.glow.near(W.R.camera);
    this.seas(dt); this.people(dt); if (this.boat.visible) this.small(dt);
    if (this.coil.visible && this.coiled === 2) { const M = W.boat.body; this.coil.position.set(0, W.boat.o.seat[1] + .02, -1.0).applyMatrix4(M.matrixWorld); this.coil.rotation.copy(M.rotation); } if (this.coil.visible) this.coil.updateMatrixWorld(true);
    // one part leads to the next
    if (this.step === 'out' && !this.at && this.within() < 34 && (W.mover === W.boat)) { this.tick(0); W.ui.say('<b>There they are.</b> Come in close, not too close, and stop. Then throw them the line.', 7);
      this.two[0].act = 'wave'; } if (this.step === 'tow') { this.passage(dt); if (this.at && W.boat.x > -17 && abs(W.boat.v) < 3.4 && abs(W.boat.z) < 20) { this.tick(1);
      W.ui.say('<b>Hands reach down.</b> They have them. They have both of them. Step ashore, there is a fire in the market.', 7); this.landed(true); this.start2('home'); W.sound.play('done'); } }
    this.second(dt);
  }
  watching(dt) { const W = this.W, w = W.watch, me = W.me; me.speed = 0; me.busy = true; me.act = 'rail'; w.rest = max(0, (w.rest || 0) - dt); if (w.live) { w.live.t += dt;
    W.ui.gauge(w.live.called === null ? { text: `${W.input.chip('use')} Now?`, far: `${floor(w.live.t)}` } : { text: 'Listen', far: `${floor(w.live.t)}` });
    } else W.ui.gauge(w.rest > 0 ? null : { text: 'Wait for the flash', far: this.count ? `Best ${this.count} in a row` : '' }); if (W.input.steering || W.input.pressed('jump')) this.unwatch(); }
  under() { const c = this.W.R.camera.position; return c.y < Q + 4 && (abs(c.x - SHED.x) < SHED.w / 2 + .3 && abs(c.z - SHED.z) < SHED.d / 2 + .3 || this.fire.visible && abs(c.x - FIRE.x) < 2.6 && abs(c.z - FIRE.z) < 2.6); }
  // where a big one meets stone, near enough to see
  seas(dt) { const W = this.W, c = W.R.camera.position; if (dt <= 0) return; HARD.forEach(([x, z, nx, nz], i) => { const d = hypot(c.x - x, c.z - z); if (d > 130) return;
    const y = W.sea.at(x + nx * 3.5, z + nz * 3.5)[0], q = this.hard ||= [], w = q[i] ||= { y: 0, t: 0 }; w.t -= dt; if (y > 1.15 && w.y <= 1.15 && w.t < 0) { w.t = 2.2;
    const k = min(1.5, (y - .2) * .8) * rnd(.8, 1.2), n = d < 60 ? 7 : 4; for (const e of [-1, 0, 1]) this.Q.burst(x - nx * .6 + nz * e * 2.0, 1.0, z - nz * .6 - nx * e * 2.0, -nx * 2.2 + WIND[0] * 1.5, 7.5 * k * (e ? .8 : 1.15),
    -nz * 2.2 + WIND[1], n, .9 + .5 * k, 1.9); for (let j = 0; j < 14; j++) W.sea.spray(x + rnd(-2, 2), 1.4, z + rnd(-1, 1), rnd(-1, 3), rnd(4, 9) * k, -nz * 3 + rnd(-1, 1));
    if (d < 90) W.sound.play('breaker', { x, z, k: .5 + .5 * k }); if (d < 9) { this.Q.splash(9, 1.4); W.input.rumble(.4, .3, 200); } } w.y = y; });
    if ((this.kt = (this.kt ?? 3) - dt) < 0) { this.kt = rnd(2.2, 4.5); const [x, z] = BUOYS.reduce((a, b) => hypot(b[0] - c.x, b[1] - c.z) < hypot(a[0] - c.x, a[1] - c.z) ? b : a); W.sound.play('knell', { x, z, k: 1 });
      } if ((this.st = (this.st ?? 5) - dt) < 0) { this.st = rnd(3, 9); if (c.x > -12) W.sound.play('shut', { x: 10.5, z: rnd(-8, 20), k: rnd(.4, .9) }); if (random() < .4) W.sound.play('gust', { k: .7 }); } }
  people(dt) {
    const W = this.W, t = W.t, me = W.me, T = W.talk; for (const [p] of this.hid || []) if (!p.self) p.visible = false; for (const p of [T.master, T.keeper, T.monger, T.monger2]) p.visible = true;
      for (const p of [T.master, T.keeper, ...this.crew]) { const d = hypot(me.x - p.x, me.z - p.z), r = p.ry1 ??= p.ry,
      a = d < 4 && abs(me.y - p.y) < 2 ? atan2(me.x - p.x, me.z - p.z) : p.home0 && this.step !== 'home' ? p.home0.ry : p.ry0 ?? r; p.ry += wrap(a - p.ry) * min(1, dt * 3); p.rx = p.self ? 0 : .05 + .03 * sin(t * 1.3 + p.x); }
    if (this.step === 'tow') { const B = W.boat, d = hypot(B.x + 38, B.z - 22); for (const i of [2, 3]) this.crew[i].act = d < 90 ? 'wave' : 'look'; } else if (this.step !== 'home') for (const i of [2, 3]) this.crew[i].act = 'look';
  }
  // the small boat, and the two in her
  small(dt) { const W = this.W, T = this.tow, b = T.b; T.boat ||= W.boat; T.update(dt); const G = this.boat; G.position.set(b.x, b.y, b.z); G.rotation.set(b.pitch, b.ry, b.roll, 'YXZ'); G.updateMatrixWorld(true);
    const M = G.matrixWorld.elements, at = (p, a) => { p.x = M[0] * a[0] + M[4] * a[1] + M[8] * a[2] + M[12]; p.y = M[1] * a[0] + M[5] * a[1] + M[9] * a[2] + M[13]; p.z = M[2] * a[0] + M[6] * a[1] + M[10] * a[2] + M[14]; };
    at(this.pl, this.pl.off); if (this.step && this.step !== 'home') { const [p, q] = this.two, d = this.within(); at(p, [.18, this.py + .02, .02]); p.ry = d < 40 ? atan2(W.boat.x - p.x, W.boat.z - p.z) : b.ry; p.rx = b.pitch * .6;
    p.rz = b.roll * .6; p.act = T.made ? 'lamp' : d < 60 ? 'wave' : 'look'; at(q, [-.1, this.py + .27 - .42, -1.45]); q.ry = b.ry; q.rx = b.pitch; q.rz = b.roll; q.act = 'bench'; q.seat = .42;
    } if (T.made || this.flying) { this.line.m.visible = true; this.line.update(dt); } }
  // the morning after: the two of them on the pier beside her, already arguing about bolts
  morning() { if (!this.boat.visible || this.step || this.placed) return; const [p, q] = this.two; if (hypot(this.W.me.x - p.x, this.W.me.z - p.z) < 13) return; this.placed = 1; this.burn(false);
    for (const o of this.two) { o.hold = ''; this.drop(o, 'mug'); o.visible = true; } Object.assign(p, { x: -8.4, z: PIERS[1].z + .75, y: Q - .1, ry: 0, act: 'point' });
    Object.assign(q, { x: -9.5, z: PIERS[1].z + .7, y: Q - .1, ry: .3, act: 'look' }); for (const o of this.two) { o.y = this.W.space.floor(o.x, o.z, Q + .4); o.soft = false; } }
  // what shines
  lamps(add, L, seen) { const k = this.gale, W = this.W; if (k > .02) for (const h of this.hang) { add(L, h.lamp, k * (h.in ? .34 : .62) * (.92 + .08 * sin(W.t * 9 + h.i))); if (h.x < 3 && !h.in) add(seen, h.lamp, k * .5);
    } if (this.boat.visible) { add(L, this.pl, .5); add(seen, this.pl, .6); } if (this.fire.visible) add(L, this.fireLamp, .85 + .12 * sin(W.t * 11) * sin(W.t * 7.3));
    if (this.flare > 0) { const t = this.flare, f = this.fl ||= { x: 0, y: 0, z: 0, c: [1, .10, .05], k: 0, s: 5 }; f.x = PUFFIN.x + t * 1.2; f.y = t < 2.2 ? 2 + 44 * sm(t / 2.2) : 46 - (t - 2.2) * 2.1; f.z = PUFFIN.z;
    const g = min(1, t * 3) * sm((11 - t) / 2.5) * (.85 + .15 * sin(t * 31)); add(L, f, 2.8 * g, 6.5); add(seen, f, 5 * g); } }
  // the music of it
  tune() { const W = this.W, S = W.sound, want = this.mouth === 1 || this.mouth === 2 ? 'none' : this.wash > .5 || this.gale < .5 ? 'washed' : this.step === 'home' || this.mouth === 3 ? 'in' : 'gale'; if (want === W.tune) return;
    W.tune = want; S.scene({ key: want === 'gale' ? 7 : want === 'in' ? 5 : 7 }); if (want === 'none') S.song(null);
    else S.song(want === 'washed' ? WASHED : want === 'in' ? DUSK(mood(W, 9)) : GALE(mood(W, 7, W.mover === W.boat ? .45 : .2)), { k: want === 'gale' ? 1 : .8 }); }
  // the lines for the page of things to do
  second(dt) { const W = this.W; if (W.watch) this.watching(dt); if (W.me.hold === 'cup' && !W.seat && !W.watch) { W.me.hold = ''; this.drop(W.me, 'mug'); } }
  things() { const s = store(KEY), i = STEPS.indexOf(s); return [{ name: 'The storm', state: this.done ? 'Done' : i > 0 ? `${i} of ${STEPS.length}` : '',
    help: this.done && i < 0 ? 'The Puffin is home. Go again from the beginning, if you like the weather.' : i > 0 ? 'Go on from where you were: ' + ['', 'the lighthouse has gone dark', 'a red light by the rocks',
    'the tow behind you', 'soup in the market'][i] + '.' : 'The evening after. The glass is falling, and a small boat has not come home.', go: () => this.resume() },
    { name: 'Storm watching', state: this.count ? `${this.count} in a row` : '', help: 'A warm mug at the rail of the lighthouse. Count from the flash to the thunder.', go: W => { this.park(); W.skies.go('storm');
    if (W.mover !== W.feet) W.off(LIGHT.x, LIGHT.z + 8, 0); W.me.y = LIGHT.y + LIGHT.top + .1; W.after(.1, () => this.watch()); } }]; }
  forget() { for (const k of ['', ':done', ':count']) store(KEY + k, null); this.count = 0; }
}
const DOUBLED = ['<b>Doubled up.</b> She can pull all she likes.', '<b>That will hold.</b>', '<b>Fast, and fast again.</b> That is all three.'];
