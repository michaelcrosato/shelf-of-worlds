// Down the river: help Orla build a raft at the pool, push off under the great fall, and travel through five places to the sea. What you do on the way, who comes along, and what waits at the end.
// Everything done is kept under pw:jungle:river. Nothing here touches the first chapter: it begins when the temple is awake, or from the To do page whenever you like.
import { THREE } from '../../engine/world.js';
import { Raft } from '../../engine/play/raft.js';
import { Trial, gatesAt, phantom } from '../../engine/play/trial.js';
import { Glows } from '../../engine/gfx/lampglow.js';
import { Geo } from '../../engine/gfx/geo.js';
import { store } from './life.js';
import { height } from './plan.js';
import { flies } from './hours.js';
import { TUNE } from './song.js';
import { RIVERTUNE } from './riversong.js';
import { Body, Beasts, Studio, Canvas, villagers, mango } from './riverfolk.js';
import { P, VIL, yaw } from './riverparts.js';
import { RUN, PARTS, GATE, LOW, SEA, DOCK, CAVE, partAt, ground, clamp, smooth, lerp } from './riverplan.js';
import { hut } from './riverhome.js';
const { max, min, abs, hypot, sin, cos, atan2, PI, floor, exp } = Math, KEY = 'pw:jungle:river', wrap = a => atan2(sin(a), cos(a));
// [s, q, how high over the water]. Low ones float, high ones hang from the leaves
export const FRUIT = [[68, -1.5, 1.9], [84, 2.4, 1.9], [92, 3.4, 1.9], [118, -2.6, 1.9], [127, -3.6, 1.9], [146, 1.8, 1.9], [172, 3, 1.9], [186, -2.8, 1.9], [200, 0, 1.9], [243, 1.8, 0], [262, -2.6, 0], [271, 3.6, 0],
  [311, 3.6, 0], [320, -2, 0], [338, 2.6, 0], [361, -2, 0], [373, 1.4, 0], [422, -.6, 0], [446, -.5, 0], [470, 1.8, 0], [491, .8, 0], [521, -1.2, 0], [549, 0, 0], [617, 3, 0], [634, -5, 0], [667, 3.5, 0], [686, 7, 0],
  [712, -6, 0], [752, -3, 0], [818, 3, 0], [834, -4, 0], [851, 2.4, 0], [868, -3, 0], [886, 4, 0]];
// the three things a raft is made of, and where they lie, on the way from the temple to the pool
const THINGS = [{ id: 'rope', name: 'the rope', x: -36.6, z: 1.2, words: 'Good rope, and dry. Orla has been keeping it for something.' }, { id: 'barrels', name: 'six old barrels', x: -46.4, z: 2.6,
  words: 'Six barrels, and not one of them leaks. They roll down to the pool almost by themselves.' }, { id: 'bamboo', name: 'the bamboo', x: -57.2, z: -1.6, words: 'Bamboo, light as air and stronger than it looks.' }],
  LAND = { x: -66.8, z: -6.0, y: 1.15 }, MOOR = { x: -72.4, z: -11.6, ry: atan2(-6, -13) };
const PALS = ['sloth', 'capy', 'heron', 'pelican'];

export class Ride {
  constructor(W) { this.W = W; let s = {}; try { s = JSON.parse(store(KEY) || '{}') || {}; } catch { } this.st = { far: 0, got: [], pals: [], pics: [], have: [], ...s }; this.at = 'home'; this.said = {}; this.dk = null;
    this.hold = 0; this.lampN = 0; this.t = 0; }
  save() { store(KEY, JSON.stringify(this.st)); }
  say(t, s) { this.W.ui.say(t, s ?? max(4.5, t.length * .055)); } orla(t) { const p = this.W.painter; p.talking = true; this.W.after(4.5, () => { p.talking = false; }); this.say(`<b>Orla:</b> "${t}"`); } once(k, f) {
    if (this.said[k]) return false; this.said[k] = 1; f(); return true; } ever(k, f) { if (this.st['t_' + k]) return false; this.st['t_' + k] = 1; this.save(); f(); return true; }
  chip(k, w) { return this.W.input.chip(k) || w; }
  // ---- at the pool. None of it is there until the temple is awake
  get open() { return this.W.awake; }
  setup() {
    if (this.ready) return; this.ready = true; const W = this.W; W.spots.add({ x: LAND.x, z: LAND.z, y: LAND.y, r: 2.7, tall: 3, pull: .4, when: () => this.at === 'home' && this.open && W.mover === W.feet && W.painterGone,
      label: 'Talk to Orla', use: () => this.meet() });
    for (const q of THINGS) W.spots.add({ x: q.x, z: q.z, y: height(q.x, q.z), r: 2.6, when: () => this.open && this.st.met && !this.has(q.id) && W.mover === W.feet, label: `Take ${q.name}`, use: () => this.take(q) });
    W.spots.add({ x: LAND.x - 3.4, z: LAND.z - 3.4, y: .6, r: 3.0, tall: 3, pull: .6, when: () => this.open && this.st.have.length === 3 && W.mover === W.feet && this.at === 'home', label: 'Push off', use: () => this.push() });
  }
  has(id) { return this.st.have.includes(id); }
  // the landing: a few boards out into the pool, what lies about, the raft as far as it is made, and Orla with her easel under her arm
  landing() {
    if (this.landed) return; this.landed = true; const W = this.W, S = W.space, g = new Geo(171); W.painterGone = true; const p = W.painter, a = [-65.6, -4.9], b = [-70.4, -9.4], L = hypot(b[0] - a[0], b[1] - a[1]),
      ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, y = t => lerp(1.7, .55, smooth(0, .55, t)), n = 15; for (let i = 0; i < n; i++) { const t = (i + .5) / n, k = g.rnd(.7, 1.1);
      g.set({ l: 'timber', c: [.62 * k, .50 * k, .36 * k], u: .6 }); g.push(a[0] + ux * L * t, y(t) - .05, a[1] + uz * L * t, atan2(ux, uz) + g.rnd(-.04, .04), Math.atan(1.15 / (L * .55)) * (t < .55 ? 1 : 0)).box(1.7 + g.rnd(-.1,
      .1), .08, .40, 0).pop(); } for (const t of [.3, .62, .97]) for (const e of [-.75, .75]) { const x = a[0] + ux * L * t - uz * e, z = a[1] + uz * L * t + ux * e; g.set({ l: 'bark', c: [.56, .48, .38], u: .8 });
      g.push(x, min(height(x, z), -.3) - .4, z).cyl(.09, .075, y(t) + .75 - min(height(x, z), -.3), 7).pop(); }
    S.deck((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, 1.8, (x, z) => y(clamp(((x - a[0]) * ux + (z - a[1]) * uz) / L)), { ry: atan2(-uz, ux), kind: 'wood' }); W.add(g, { cast: true, mossy: .2 }); this.body ||= new Body(W);
      this.things(); Object.assign(p, { x: LAND.x, z: LAND.z, y: S.floor(LAND.x, LAND.z, 3), ry: 1.0, act: 'look' }); this.studio ||= new Studio(W); this.raft(); if (this.st.met && !this.st.left) this.goal();
  }
  things() {
    const W = this.W; this.lie = {}; for (const q of THINGS) { if (this.has(q.id)) continue; const g = new Geo(181), y = height(q.x, q.z), col = (u, v) => { const k = .74 + .3 * sin(v * 40) * .2 + .2 * sin(u * 6);
      return [.88 * k, .72 * k, .38 * k, .8]; }; g.push(q.x, y, q.z, .7);
      if (q.id === 'rope') { g.set({ l: 'fabric', c: [.80, .60, .32], u: 5 }); for (let i = 0; i < 4; i++) g.push(.02 * (i % 2), .05 + i * .085, 0).lathe([[.20, -.045], [.33, -.045], [.36, 0], [.33, .045], [.20, .045], [.17, 0],
        [.20, -.045]], 18, { keep: 1 }).pop(); g.tube([[.33, .06, 0], [.6, .05, .3], [.5, .04, .8], [.9, .04, 1.1]], .035, 5, { keep: 1 }); } else if (q.id === 'bamboo') {
        for (let i = 0; i < 15; i++) { const r = i < 6 ? 0 : i < 11 ? 1 : 2, x = (i - [2.5, 8, 12.5][r]) * .17; g.set({ l: 'plastic', c: [.88, .72, .38], r: .28 });
        g.push(x, .08 + r * .145, g.rnd(-.15, .15), g.rnd(-.02, .02), PI / 2); g.lathe(Array.from({ length: 15 }, (_, j) => [j % 2 ? .088 : .076, -1.7 + j * .243]), 7, { keep: 1, col }).pop();
        } } else for (const [x, z, up] of [[0, 0, 1], [.8, .1, 1], [.4, .75, 1], [-.9, .4, 0], [1.6, .6, 0], [.4, .35, 2]]) { g.push(x, up === 2 ? 1.6 : up ? .53 : .36, z, .4 * x, 0, up ? 0 : PI / 2);
        g.set({ l: 'timber', c: [.52, .34, .20], u: .8 }); g.lathe([[.001, -.52], [.29, -.52], [.35, -.26], [.375, 0], [.35, .26], [.29, .52], [.001, .52]], 13, { keep: 1 });
        for (const e of [-.36, -.14, .14, .36]) { const r = .30 + .076 * (1 - (e / .52) ** 2); g.set({ l: 'plastic', c: [.30, .27, .24], m: .7 }); g.lathe([[r, e - .03], [r + .012, e], [r, e + .03]], 13, { keep: 1 }); } g.pop();
        } g.pop(); this.lie[q.id] = W.add(g, { cast: true, actor: true }); }
  }
  // what of the raft there is, on the water by the landing
  raft() { const W = this.W, B = this.body, k = B.k; for (const id of ['bamboo', 'barrels', 'rope']) k[id] = this.has(id) ? 1 : 0; const all = this.st.have.length === 3; this.mk(); const F = W.raft;
    Object.assign(F, { x: MOOR.x, z: MOOR.z, y: .34, ry: MOOR.ry, pitch: 0, roll: 0, flex: 0, twist: 0, sweep: 0 }); B.show(this.st.have.length > 0); B.gear.visible = B.oar.visible = B.canvas.mesh.visible = all; }
  mk() { const W = this.W; if (W.raft) return; W.raft = new Raft(W.me, W, { river: RUN }); this.beasts = new Beasts(W, this.body); this.fruits(); }
  meet() { const W = this.W, st = this.st, n = st.have.length; W.cam.glance(W.me, LAND.x, LAND.z, .5); if (!st.met) { st.met = 1; this.save(); this.goal();
    this.orla('You let the water through the temple, and now the river is full again. It used to go all the way to the sea. I am too old to walk there. Shall we build a raft?');
    W.after(8, () => { if (this.at === 'home') { W.ping = 8; this.say('<b>Rope, barrels, bamboo.</b> All three lie by the path back to the temple.', 6); } });
    } else this.orla(n === 3 ? 'She floats. I have packed the paints. Push off whenever you like.' : ['Rope, barrels, and bamboo. They are all by the path, on the way back to the temple.', 'Two more, and she will hold us both.',
    'One more, and we are a boat.'][n]); }
  take(q) { const W = this.W, st = this.st; if (this.has(q.id)) return; st.have.push(q.id); this.save(); const m = this.lie?.[q.id]; if (m) m.visible = false; W.sound.play('take', { k: .9 });
    W.sound.play(q.id === 'barrels' ? 'bonk' : 'heave'); W.input.rumble(.3, .4, 140); W.dust.burst(q.x, height(q.x, q.z) + .4, q.z, 16, .6); W.me.happy = 1; this.raft(); this.goal(); const n = st.have.length;
    this.say(`<b>${n} of 3.</b> ${q.words}` + (n === 3 ? ' That is all of it. Back to the pool.' : ''), 5.5); if (n === 3) W.after(1.5, () => { W.ping = 9; W.sound.play('done', { k: .6 }); }); }
  // the raft's own goal takes the place of the first story's while it is on
  goal() { const W = this.W, me = this; this.err ||= { o: { title: 'Down the river' }, items: [], got: () => me.at === 'home' ? me.st.have.length : me.st.pics.length, text: () => me.words(), nearest: p => { const it = me.next();
    return it ? { it, d: hypot(it.x - p.x, it.z - p.z) } : null; }, get done() { return me.at !== 'home' && me.st.done && me.st.pics.length === 5; }, reset() { me.forget(); }, left: () => 0 };
    this.err.items = Array.from({ length: this.at === 'home' ? 3 : 5 }, (_, i) => ({ i })); if (this.at === 'home' && (this.st.met && !this.st.left)) { this.was ||= W.quest; W.quest = this.err; } W.goal(); }
  words() { const st = this.st, I = this.W.input; if (this.at === 'home') return st.have.length === 3 ? 'The raft is ready. Go to the pool under the great fall and push off.' : 'Bring rope, barrels and bamboo to the pool.';
    const i = this.W.down.part; if (this.at === 'village') return st.done ? 'You are at the mouth of the river. Stay as long as you like.' : 'Go to the long table. Everybody is waiting.';
    if (i === 1 && !st.gate && this.gateNear) return 'Turn the old wheel on the left, and the gate opens.'; return st.pics.includes(i) || i === 2 ? ['Drift on. The rock opens ahead.', 'Drift on to the water gate.',
    'Steer for the smooth green tongue in each step.', 'Drift on, towards the light.', 'Drift on to the lamps.'][i] : `Stop where it is most beautiful, and Orla paints what you see.`; void I; }
  next() { const st = this.st, W = this.W; if (this.at === 'home') { if (st.have.length === 3) return { x: LAND.x - 3.6, z: LAND.z - 3.6, y: .6, up: 1.8 }; let b = null, d = 1e9;
    for (const q of THINGS) { const e = hypot(q.x - W.me.x, q.z - W.me.z); if (!this.has(q.id) && e < d) { d = e; b = q; } } return b && { x: b.x, z: b.z, y: height(b.x, b.z), up: 1.7 }; } if (this.at === 'village') {
    const p = VIL.at(st.done ? -5 : 10, st.done ? 9 : 11.4); return { x: p[0], y: VIL.y, z: p[1], up: 1.6 }; } const s = W.raft.s, p = P(min(DOCK.s, s + 34)); return { x: p[0], y: RUN.base(s + 34), z: p[1], up: 2.4 }; }
  mark() { return this.open && !this.st.left && (this.st.met || this.W.sat) ? (this.st.met ? this.next() : { x: LAND.x, z: LAND.z, y: LAND.y, up: 1.9 }) : null; }
  // ---- pushing off: out over the pool and in behind the fall
  push() { const W = this.W, F = W.raft; if (this.at !== 'home') return; this.at = 'pool'; this.raft(); W.down.want(this.start(this.st.far)); this.st.left = 1; this.save(); W.sound.play('sweep');
    W.board(this.out = new Out(this)); this.orla('Off we go. Mind the water. All of it.'); void F; }
  start(i) { return min(4, max(0, i)); }
  // through the dark, from anywhere to anywhere on the river. then: what happens once one is there
  dive(s, then) { if (this.dk) return; const W = this.W, i = partAt(s); this.did?.clear(); this.dk = { s, t: 0, then }; W.down.want(i); W.ui.hush(); }
  darkness(dt) {
    const D = this.dk, W = this.W, u = W.R.mOut.uniforms.uFade; if (!D) return; D.t += dt; if (!D.there) { u.value = max(0, 1 - D.t / .5); W.sound.rate('fall', 1.4, 1); if (D.t < .55) return;
      const K = W.down, done = K.work(W.R.quality.phone ? 60 : 34); if (!done && D.s !== null) { if (D.t > 2.2 && !D.told) { D.told = 1; W.ui.say('<b>Under the fall.</b> It is dark in here, and very loud.', 5); } return;
      } if (D.s !== null) { const i = partAt(D.s); if (K.built[i] < 2 || i < 4 && K.built[i + 1] < 2) { K.want(i); return; } } D.there = 1; D.t = 0; if (D.s === null) this.home2(); else this.arrive(D.s); D.then?.(); return;
      } u.value = min(1, D.t / .9); if (D.t > .9) { u.value = 1; this.dk = null; }
  }
  // ---- on the river
  arrive(s) {
    const W = this.W, K = W.down; this.landing0(); if (!K.on && W.trial?.on) W.trial.stop(true); const fresh = !K.on; this.at = 'river'; K.enter(s); this.mk(); const F = W.raft, B = this.body;
      B.k = { bamboo: 1, barrels: 1, rope: 1 }; B.show(true); this.set(); F.o.river = F.R = RUN; F.me = W.first.kept.me && W.who !== W.first ? W.first.kept.me : W.me; F.fix = null; this.framing = this.painting = false;
      this.mooring = 0; W.ui.gauge?.(null); F.to(s); this.gateK(); W.all(() => { W.me.act = ''; if (W.who.n) W.board(this.bow ||= new Bow(this), true); else W.board(F, true); W.cam.snap(W.me, F.ry + PI); });
      if (fresh) { this.beasts.settle(); this.sounds(); W.painter.visible = true; } this.st.far = max(this.st.far, K.part); this.save(); this.goalOn(); this.lit(K.lampK || 0); this.spots(); this.said = {}; this.idle = 0;
  }
  landing0() { const W = this.W; this.body ||= new Body(W); this.studio ||= new Studio(W); this.studio.load(); }
  goalOn() { const W = this.W; this.goal(); this.was ||= W.quest === this.err ? this.was : W.quest; W.quest = this.err; W.goal(); }
  // who is aboard, and what else belongs to this place
  set() { const on = this.beasts.on; for (const k of PALS) on[k] = this.st.pals.includes(k) ? 1 : 0; this.beasts.at = on.sloth ? null : this.slothAt(); this.beasts.drifter = on.capy ? null : this.log();
    for (const k of ['heron', 'pelican']) this.beasts.hop[k] = null; this.body.nb = min(24, this.st.got.length); }
  slothAt() { const p = P(133, -1.6); return { x: p[0], y: RUN.base(133) + 2.55, z: p[1], ry: yaw(133) + PI, k: 0 }; } log() { const p = P(438, -1.6);
    return { x: p[0], y: RUN.base(438), z: p[1], ry: yaw(438), vx: 0, vz: 0, s: 438, k: 0, wait: 1 }; }
  fruits() { const W = this.W, m = this.fr = new THREE.InstancedMesh(mango().geometry(), W.mat({}), FRUIT.length * 2); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    W.R.add(m, { actor: true, cast: true, parent: W.crowd.group }); m.visible = false; const g = new Geo(3); g.set({ l: 'bark', c: [.42, .50, .26] });
    g.tube([[0, 0, 0], [.03, 1.6, .02], [-.02, 3.4, 0], [0, 5.4, .02]], .014, 4, { keep: 1 }); this.vines = new THREE.InstancedMesh(g.geometry(), W.mat({}), 12); this.vines.frustumCulled = false;
    W.R.add(this.vines, { actor: true, parent: W.crowd.group }); this.vines.visible = false;
    this.fl = FRUIT.map(([s, q, h], i) => { const p = P(s, q); return { i, s, q, h, x: p[0], z: p[1], y: RUN.flow(s, q).y + h, fly: 0 }; }); }
  spots() {
    if (this.sp) return; this.sp = true; const W = this.W, me = this, F = () => W.raft, on = () => W.mover === F() && me.at === 'river' && !W.trial?.on && !me.dk, here = { get x() { return W.me.x; }, get z() { return W.me.z; },
      get y() { return W.me.y; } }, add = o => W.spots.add(Object.defineProperties({ r: 9, tall: 9, ...o }, Object.fromEntries(['x', 'y', 'z'].map(k => [k, { get: () => here[k] }]))));
    add({ when: () => on() && !F().fix && me.canHold() && !me.gateNear, label: () => 'Stop here', use: () => me.stop() }); add({ when: () => on() && F().fix && me.framing, label: 'Paint this view', use: () => me.paint() });
      add({ when: () => on() && F().fix && !me.framing && !me.painting && !me.turning, label: 'Drift on', use: () => me.loose() });
      add({ when: () => on() && me.gateNear && !me.st.gate, label: () => me.turns ? 'Turn it again' : 'Turn the wheel', use: () => me.turn() });
    const V = (x, z, o) => { const p = VIL.at(x, z); W.spots.add({ x: p[0], z: p[1], y: VIL.y, r: 2.6, ...o, when: () => me.at === 'village' && W.mover === W.feet && (o.when?.() ?? true) }); };
      V(8.7, 14, { r: 2.8, label: () => me.st.done ? 'Sit at the table' : 'Sit down with everybody', use: () => me.feast() });
      V(-5.6, 8.9, { r: 3.4, when: () => me.st.done || me.st.pics.length, label: 'Look at the pictures', use: () => me.look() }); V(0, 1.2, { r: 2.4, when: () => me.st.done, label: 'Down the river once more', use: () => me.again() }); /* (not before the table: whoever pressed what was lit was back at the start of the river) */
      V(18, -2.6, { r: 2.4, label: 'Fly home to the temple', use: () => me.fly() });
  }
  canHold() { const s = this.W.raft.s, i = this.W.down.part, h = PARTS[i].hold; return s > h[0] && s < h[1] && !(this.did ||= new Set()).has(i); }
  // Orla wants to paint: the raft is held, you look about, and what you look at is what she paints
  stop() { const W = this.W, F = W.raft; F.fix = { s: F.s, q: F.q, ry: F.ry }; this.framing = true; W.sound.play('sweep'); W.sound.play('plop');
    this.orla(['Hold her there. Now look where it is most beautiful, and I shall paint that.', 'Here? Good. Turn your head until it is just right.', 'In the middle of all this? If you say so. Which way?',
    'Yes. Stop here. Which way shall I look?', 'The last sheet. You choose.'][W.down.part]); W.ui.prompt('use', ''); }
  loose() { const F = this.W.raft; F.fix = null; this.framing = this.painting = false; this.W.sound.play('sweep'); this.W.cam.free = false; }
  paint() { const W = this.W, F = W.raft, i = W.down.part, e = F.deck(0, 2.4, 1.75, {}); this.framing = false; const t = this.studio.take(i, e, W.cam.yaw, clamp(-W.cam.pitch * .5 + .10, -.05, .22)); this.body.canvas.show(t, 0);
    this.painting = { t: 0, i, tex: t }; W.sound.play('shutter', { k: .4 }); W.painter.hold = 'balloon'; W.ui.prompt('use', ''); const x = this.body.canvas.mesh.position; W.cam.glance(W.me, x.x, x.z, .22, 6.5); }
  painted(p) { const W = this.W, st = this.st; this.painting = false; this.did.add(p.i); W.painter.hold = ''; if (!st.pics.includes(p.i)) { st.pics.push(p.i); st.pics.sort(); } this.save(); W.sound.play('done', { k: .8 });
    W.input.rumble(.3, .5, 180); W.tell('riverpic', p.i); W.goal(); const n = st.pics.length;
    this.orla(n === 5 ? 'That is the last of them, and the best. Look at that light.' : ['So that is what green looks like from the inside.', 'They will be glad somebody drew them again.', 'Wet, crooked and wonderful.',
    'I hardly dared to breathe. There.', 'There. The river, all of it.'][p.i]); W.after(3.2, () => { if (this.at === 'river' && !this.framing && !this.painting) this.loose(); });
    if (p.i === 3) this.beasts.come('heron', this.beasts.H[0] || { x: W.me.x + 20, y: 5, z: W.me.z }); if (p.i === 3) W.after(3, () => this.join('heron', 'A heron has stepped aboard, as if it had paid.')); }
  join(k, words) { const st = this.st; if (st.pals.includes(k)) return; st.pals.push(k); this.save(); const W = this.W; W.sound.play('take', { k: 1 }); W.me.happy = 1; W.input.rumble(.3, .5, 160);
    W.tell('riverpal', st.pals.length); this.say(`<b>${{ sloth: 'The sloth', capy: 'The capybara', heron: 'A heron', pelican: 'A pelican' }[k]} comes along.</b> ${words}`, 6); }
  // the old gate: three pushes at the wheel
  gateK() { const K = this.W.down; K.gateK = this.st.gate ? 1 : 0; K.swing(); if (K.bar) K.bar.off = !!this.st.gate; this.turns = this.st.gate ? 3 : 0; this.turning = 0; }
  turn() { const W = this.W, K = W.down, F = W.raft; if (this.turning) return; this.turns = (this.turns || 0) + 1; this.turning = 1.1; F.fix = { s: GATE.s - 7.2, q: 2.2, ry: yaw(GATE.s - 7) };
    W.sound.play('wheel', { x: K.wheel.x, y: K.wheel.y, z: K.wheel.z }); W.input.rumble(.5, .5, 500); W.cam.glance(W.me, K.wheel.x, K.wheel.z, 0, .9);
    if (this.turns >= 3) W.after(1.0, () => { this.st.gate = 1; this.save(); if (K.bar) K.bar.off = true; W.sound.play('thud', { x: K.wheel.x, y: K.wheel.y, z: K.wheel.z }); W.sound.play('rumble', { k: .5 }); W.cam.shake = .5;
    const p = P(GATE.s - .5); for (const q of [-2.6, 0, 2.6]) { const e = P(GATE.s, q); K.spray.burst(e[0], RUN.base(GATE.s) + .3, e[1], { n: 12, up: 3.2, wide: 1.6, size: 1.1 }); } W.cam.glance(W.me, p[0], p[1], 0, 1.6);
    this.say('<b>The gate gives way.</b> The water has been waiting for that a long time. Hold on.', 5); W.tell('rivergate'); W.goal(); W.after(1.4, () => { F.fix = null; this.turning = 0; }); });
    else this.say(['', '<b>It moves.</b> A little more.', '<b>Nearly.</b> Once more, with everybody.'][this.turns], 2.6); }
  // ---- what goes on while you drift
  update(dt) {
    this.t += dt; this.darkness(dt); const W = this.W, K = W.down, F = W.raft, me = W.me; if (this.at === 'home') { if (this.open && !W.show && !this.landed && (hypot(me.x + 2.75, me.z - 97.5) > 34)) this.landing();
      if (this.landed && this.st.have.length && hypot(me.x - MOOR.x, me.z - MOOR.z) < 60) { const F = W.raft; F.y = .34 + .05 * sin(this.t * 1.1); F.roll = .02 * sin(this.t * .9); F.pitch = .015 * sin(this.t * .7);
      F.flex = .03 * sin(this.t * 1.6); this.body.update(F); } return; }
    if (this.at === 'pool') { this.body.update(F); return; } this.body.lit = K.night > .3 || K.part === 4; const w = this.body.canvas.u.uLamp; w.value += ((K.night > .3 || K.part === 4 ? .35 : 0) - w.value) * min(1, dt);
      if (!K.on) return; const s = F.s, i = K.part, st = this.st;
    if (this.at === 'river') { // from part to part
      const n = partAt(s + 5); if (n > i && !this.dk) { K.to(n); this.room(n); st.far = max(st.far, n); this.save(); W.goal(); this.said['p' + n] = 0; } this.gateNear = i === 1 && s > GATE.s - 15 && s < GATE.s + 2 && !st.gate;
        if (this.gateNear && !F.fix && s > GATE.s - 9) F.fix = { s: GATE.s - 7.2, q: 2.2, ry: yaw(GATE.s - 7) }; if (!this.gateNear) this.once('gx', () => { }); if (!W.trial?.on) this.story(i, s, dt); this.pick(dt, F);
        if (s > DOCK.s - 17 && !this.dk && !W.trial?.on && !this.mooring) this.moor(); }
    if (this.turning) { this.turning = max(this.turns >= 3 ? .01 : 0, this.turning - dt); const a = (this.turns - this.turning / 1.1) * 1.05; if (K.wheel) K.wheel.G.rotation.z = a; }
    const want = st.gate ? 1 : clamp(((this.turns || 0) - (this.turning > .02 ? this.turning : 0)) * .09); if (abs(K.gateK - want) > .001) { K.gateK += (want - K.gateK) * min(1, dt * (st.gate ? 1.6 : 2.4)); K.swing(); }
    if (this.painting) { const p = this.painting; p.t += dt; const k = clamp(p.t / 7.4); this.body.canvas.u.uK.value = k; W.ui.gauge?.({ text: 'Orla paints', bar: 'line', k });
      if ((p.n = (p.n || 0) - dt) < 0) { p.n = .5 + Math.random() * .5; W.sound.play('stroke2', { k: .8 }); } if (k >= 1) { W.ui.gauge?.(null); this.painted(p); } }
    // over the city you look down into the water by yourself
    if (W.mover === F && !F.fix) { const r = i === 3 && s > 612 && s < 786 ? .40 : F.camera.rest; W.cam.rest += (r - W.cam.rest) * min(1, dt * .8); }
    this.body.second = W.two && !W.two.gone ? this.bow : null; this.body.update(F); this.crew(dt); this.beasts.update(dt, F, i); this.lights(dt); this.noise(dt, F); this.people(dt);
  }
  // words and small events, each at its place
  story(i, s, dt) {
    const W = this.W, st = this.st, B = this.beasts, F = W.raft, q = W.ui.sayT > .3;
      if (!q && i === 0 && s > 40) { if (this.ever('steer', () => this.say(`<b>The river does the work.</b> Lean the stick to steer${W.input.device === 'touch' ? '' : ', forward to push on, back to hold'}.`, 6))) return;
      } if (!q && s > 58 && i === 0 && this.once('t1', () => { if (!st.pics.includes(0)) this.orla('Thirty years I have painted that temple, and I never once asked where its water goes.'); })) return;
      if (!q && s > PARTS[0].hold[0] + 2 && !st.pics.includes(0) && i === 0 && this.once('t2',
      () => this.say(`<b>Orla has five sheets left,</b> one for each place. ${this.chip('use', 'The button')} stops the raft where you like the view.`, 6.5))) return;
    if (i === 0 && s > 104 && !q && this.once('t3', () => this.say(`<b>There is a big shell on the crate.</b> ${this.chip('bell', 'The horn')} blows it.`, 5))) return;
      if (B.at && i === 0 && s > 119) { const d = hypot(B.at.x - F.x, B.at.z - F.z); if (B.at.go || d < 5.2 || s > 137 && s < 150) { B.at.go = 1; B.at.k = min(1, (B.at.k || 0) + dt / 2.6);
      if (B.at.k >= 1) { B.at = null; B.on.sloth = 1; W.sound.play('yawn'); this.join('sloth', 'It let go of its branch as you went by, quite slowly, and has decided on the mast.'); } } }
    if (!q && i === 1 && s > 232 && this.once('c1', () => this.orla(st.pics.includes(1) ? 'Hello again, all of you.' : 'All of them with the same face. Somebody must have loved somebody very much.'))) return;
      if (!q && i === 1 && s > 272 && s < 290 && this.once('c2', () => this.say('<b>One has fallen.</b> There is room on either side. Left is narrow and full of flowers, right is in the sun.', 5.5))) return;
      if (this.gateNear && !q && this.once('c3', () => { this.orla('Shut, and for longer than these trees have stood. But look, there is a wheel.'); W.ping = 5; })) return;
    if (!q && i === 2 && s > 414 && this.once('r1', () => this.say(`<b>White water.</b> Where it is smooth and green, it is deep. Hold back to brace yourself.`, 5))) return; const L = B.drifter; if (L) this.adrift(L, dt, F, s, i);
    if (!q && i === 2 && s > 553 && this.once('r2', () => this.orla('Again! No. Never again. Well. Perhaps once more.'))) return; if (!q && i === 3 && s > 604 && this.once('l1', () => this.orla('Hush. Look down.'))) return;
      if (!q && i === 3 && s > 662 && this.once('l2', () => this.say('<b>Streets, stairs and roofs,</b> and nobody in them but fish. The water came up slowly, and they all had time to leave.', 7))) return;
    if (i === 4 && s > 838 && !st.pals.includes('pelican') && this.once('m1', () => { B.come('pelican', B.X[2] || { x: F.x - 20, y: 6, z: F.z });
      W.after(2.8, () => this.join('pelican', 'It has seen a basket of fruit from half a mile away.')); })) return;
      if (!q && i === 4 && s > 876 && this.once('m2', () => this.orla('Lamps. There are lamps. Somebody still lives here.'))) return;
  }
  // a capybara on a log. It runs ahead of you down the rapids, and waits in the quiet below if you miss it
  adrift(L, dt, F, s, i) {
    const W = this.W, B = this.beasts; if (i < 1 || i > 3) return; if (L.wait && s > 424) L.wait = 0; if (L.k > 0) { L.k = min(1, L.k + dt * 1.3); if (L.k >= 1) { B.drifter = null; B.on.capy = 1; W.sound.play('snuffle');
      this.join('capy', 'It was not worried for a moment. It has brought no luggage.'); } return; } if (!L.wait) { const f = RUN.at(L.x, L.z, W.R.time, this.lf ||= {}), slow = f.s > 578 ? 0 : clamp(1.05 - (f.s - s - 12) * .06,
      .25, 1.15), px = f.vx * slow - f.tz * f.q * .12, pz = f.vz * slow + f.tx * f.q * .12; L.vx += (px - L.vx) * min(1, dt * 1.6); L.vz += (pz - L.vz) * min(1, dt * 1.6); L.x += L.vx * dt; L.z += L.vz * dt;
      const p = { x: L.x, z: L.z }; W.space.push(p, .5, f.y, 1, 0); L.x = p.x; L.z = p.z; L.y = f.y; L.ry += wrap(atan2(f.vx, f.vz) + .6 - L.ry) * min(1, dt * .8);
      if (s > 432) { if (!(W.ui.sayT > .3)) this.once('r0', () => this.say('<b>Somebody is adrift ahead,</b> on a log, and looks perfectly calm about it. Come alongside.', 5)); } }
    if (hypot(L.x - F.x, L.z - F.z) < 3.4 && !L.wait) { L.k = .01; W.sound.play('jump'); }
  }
  // fruit: whatever passes within reach of the raft is picked
  pick(dt, F) {
    const W = this.W, st = this.st, m = this.fr, M = this.M ||= new THREE.Matrix4(), t = this.t; m.visible = this.vines.visible = true; let v = 0; const b = F.deck(-.95, -.42, .5, this.bp ||= {});
      for (const f of this.fl) { const got = st.got.includes(f.i), near = abs(f.s - F.s) < 90; if (got && !f.fly || !near) { M.makeScale(0, 0, 0); m.setMatrixAt(f.i, M); continue; } if (!f.fly) {
      const dx = f.x - F.x, dz = f.z - F.z, c = cos(F.ry), s = sin(F.ry), lx = c * dx - s * dz, lz = s * dx + c * dz; if (abs(lx) < 2.7 && abs(lz) < 3.4) { f.fly = .001; st.got.push(f.i); this.save();
      W.sound.play('take', { k: .55 }); W.input.rumble(.1, .3, 60); if (f.h < .5) W.ring(f.x, f.z, 1); else W.sound.play('rustle'); const n = st.got.length; W.tell('fruit', n);
      if (n === 1) W.after(.8, () => this.say('<b>A mango.</b> Everybody aboard has noticed. Steer for more of them.', 4));
      else if (n === FRUIT.length) W.after(.8, () => { this.say('<b>Every last one.</b> The basket is full, and so is everybody else.', 5); W.sound.play('done'); });
      else if (n % 8 === 0) this.say(`<b>${n} of ${FRUIT.length}.</b> ${this.beasts.on.capy ? 'The capybara eats without looking up.' : 'The basket is filling.'}`, 3.4); } }
      let x = f.x, y = f.h > .5 ? f.y + .05 * sin(t + f.i) : RUN.flow(f.s, f.q, W.R.time).y + .02, z = f.z, k = 1.5; if (f.h > .5) { x += .10 * sin(t * .9 + f.i * 2); z += .08 * cos(t * .8 + f.i); } if (f.fly) {
        f.fly += dt * 1.7; const u = min(1, f.fly); x = lerp(x, b.x, u); z = lerp(z, b.z, u); y = lerp(y, b.y, u) + 1.3 * sin(PI * u); k = 1.5 - .5 * u; if (u >= 1) { f.fly = 0; this.body.nb = min(24, st.got.length);
        W.sound.play('plop', { k: .3 }); } } M.makeRotationFromEuler(this.E ||= new THREE.Euler()); this.E.set(f.h > .5 ? 0 : 1.2, t * .3 + f.i, f.fly * 5); M.makeRotationFromEuler(this.E); const e = M.elements;
        for (let q = 0; q < 11; q++) e[q] *= k; e[12] = x; e[13] = y; e[14] = z; m.setMatrixAt(f.i, M); if (f.h > .5 && !f.fly && v < 12) { M.makeTranslation(x, y + .22, z); this.vines.setMatrixAt(v++, M); } } for (; v < 12;
        v++) { M.makeScale(0, 0, 0); this.vines.setMatrixAt(v, M); } m.instanceMatrix.needsUpdate = this.vines.instanceMatrix.needsUpdate = true;
  }
  // Orla on her stool
  crew() { const W = this.W, F = W.raft, p = W.painter; if (this.at === 'village') return; const q = F.deck(1.0, .52, .16, this.op ||= {}); p.x = q.x; p.y = q.y; p.z = q.z;
    p.ry = F.ry + (this.painting ? 0 : .12 * sin(this.t * .2)); p.rx = -F.pitch * .6; p.rz = F.roll * .6; p.act = 'sit'; p.seat = .42; p.speed = 0; p.visible = true; }
  sounds() { const S = this.W.sound; for (const k of ['fall', 'fall2', 'fall3', 'river', 'court', 'drips', 'spray']) S.drop(k); S.loop('stream', 'stream', { k: .55, v: .6 }); S.loop('white', 'bigfall', { k: .8, v: 0 });
    const l = this.W.down.lips || [-210, -130]; S.loop('lips', 'bigfall', { x: l[0], y: 11, z: l[1], near: 5, k: .45 }); S.song(RIVERTUNE(this.W)); this.room(this.W.down.part); }
  room(i) { this.W.sound.scene({ room: ['trees', 'valley', 'valley', 'water', 'open'][i] }); }
  noise(dt, F) { const S = this.W.sound, w = F.w, k = this.at === 'village' ? 0 : clamp((w.foam || 0) * .5 + (F.speed - 2.6) * .16), i = this.W.down.part; this.wh = (this.wh || 0) + (k - (this.wh || 0)) * min(1, dt * 3);
    S.rate('white', this.wh, .8 + this.wh * .5); S.rate('stream', [.6, .55, .4, .12, .28][i] * (1 - this.wh * .5)); S.rate('insects', [.5, .15, .25, .10 + .3 * (this.W.down.night || 0), .32][i]);
    S.rate('leaves', [.7, .2, .5, .16, .3][i]); if (abs(F.sweep) > .5 && (this.ow = (this.ow || 0) - dt) < 0) { this.ow = 1.1; S.play('sweep', { k: .7 }); } if (this.wh > .25 && (this.fo = (this.fo || 0) - dt * F.speed) < 0) {
    this.fo = 1.5; const e = Math.random() < .5 ? 1.8 : -1.8, p = F.deck(e, 1.2 + Math.random() * 1.6, -.1, this.np ||= {});
    this.W.down.spray.burst(p.x, p.y, p.z, { n: 4, up: 1.6 + this.wh * 1.6, wide: .8, size: .5, vx: F.vx * .6, vz: F.vz * .6 }); } this.pours(dt); }
  // steps and stones near you throw spray all the time
  pours(dt) { if ((this.po = (this.po || 0) - dt) > 0) return; this.po = .12; const F = this.W.raft, Y = this.W.down.spray, i = this.W.down.part; if (i !== 2 && i !== 1) return;
    const d = RUN.drops.find(d => abs(d.s + d.len - F.s) < 34); if (d) { const p = P(d.s + d.len + 1 + Math.random() * 3, (Math.random() - .5) * 13);
    Y.burst(p[0], RUN.base(d.s + d.len + 1) + .1, p[1], { n: 3, up: 1.7, wide: 1.2, size: .8 }); } const S = RUN.stones.find(q => abs(q.s - F.s - 6) < 14 && Math.random() < .4);
    if (S && S.r < 3 && i === 2) Y.burst(S.x - .0, RUN.base(S.s) + .1, S.z, { n: 2, up: 1.4, wide: .9, size: .5 }); }
  // lamps at the mouth: they come on one after another as you come nearer
  lights(dt) { const K = this.W.down; if (!this.glows || K.part < 3) return; const near = this.at === 'village' ? 1 : clamp((this.W.raft.s - 842) / 66), want = max(K.night > .5 ? 1 : 0, K.part === 4 ? near : 0);
    this.lampN += (want - this.lampN) * min(1, dt * .9); this.glows.set(this.lampN); const n = floor(this.lampN * 8); if (n > (this.ln || 0)) this.W.sound.play('light', { k: .5 }); this.ln = n; }
  lit() { const W = this.W, K = W.down; if (!this.flies) K.away.make(() => { this.flies = flies(W, 'textureLod(uGround,mapUV(q),0.).g'); }); this.flies.K.value = (K.night || 0) + (K.part === 4 ? .5 : 0);
    this.flies.q.visible = this.flies.K.value > .02;
    if (!this.glows && K.built[4] === 2 && VIL.lamps.length) K.away.make(() => { this.glows = new Glows(W.R, VIL.lamps.map(([x, y, z]) => ({ x, y, z, c: [.85, .46, .18], s: .95, r: 3.4, g: VIL.y + .04 })));
    this.glows.set(0); }); }
  people(dt) { const W = this.W, K = W.down; for (const m of W.everyone) if (m.happy > 0) m.happy = max(0, m.happy - dt * .55); /* two seconds of joy, and the hands are back on the sweep */ if (K.part === 4 && K.built[4] === 2 && !W.villagers) villagers(W); if (!W.villagers) return; const on = K.part === 4, F = W.raft;
    for (const q of W.villagers) { q.visible = on; if (!on) continue; const m = this.at === 'village' ? W.nearest(q.x, q.z) : F, d = hypot(m.x - q.x, m.z - q.z), a = atan2(m.x - q.x, m.z - q.z); if (q.act === 'bench') continue;
    if (d < 60) q.ry += wrap(a - q.ry) * min(1, dt * 2); q.act = this.at === 'village' ? (this.happy > 0 ? 'clap' : d < 4 ? 'talk' : 'look') : d < 70 ? q.does : 'look'; } this.happy = max(0, (this.happy || 0) - dt); }
  // ---- things that happen to the raft
  on(what, a) {
    const W = this.W, S = W.sound, K = W.down, F = W.raft; if (what === 'bonk') { S.play('bonk', { k: .4 + a.k * .7, x: a.x, y: F.y, z: a.z }); W.input.rumble(min(1, .3 + a.k * .5), .4, 130);
      W.cam.shake = max(W.cam.shake, min(.8, a.k * .7)); K.spray.burst(a.x, F.y, a.z, { n: 8, up: 2 + a.k * 2, wide: 1, size: .6 }); W.painter.happy = 0;
      if (a.k > .92 && !F.brace && !W.trial?.on && W.mover === F && F.speed > 2.6 && (this.fell || 0) < W.t) { this.fell = W.t + 25; F.throw(0, 0); } } else if (what === 'grind') { S.play('scrape', { k: .3 + a.k * .6 });
      K.spray.burst(a.x, F.y, a.z, { n: 3, up: 1.4, wide: .7, size: .4 }); }
    else if (what === 'dip') { S.play('douse', { k: .4 + a.k * .8 }); W.input.rumble(.3 + .5 * a.k, .5 * a.k, 200); W.cam.shake = max(W.cam.shake, .3 * a.k + .15);
      for (const e of [-1.2, 0, 1.2]) { const p = F.deck(e, 2.6, .2, {}); K.spray.burst(p.x, p.y, p.z, { n: floor(7 + 9 * a.k), up: 2.6 + 2.6 * a.k, wide: 1.3, size: .9, vx: F.vx * .25, vz: F.vz * .25 });
      } if (a.k > .5) this.ever('wet', () => this.say('<b>Cold, and over everybody.</b> Lean back before a step, and the bow stays up.', 5)); } else if (what === 'overboard') { S.play('douse', { k: 1 }); W.ring(a.x, a.z, 2);
      K.spray.burst(a.x, F.y, a.z, { n: 18, up: 3.4, wide: 1.2, size: .8 }); W.input.rumble(.7, .5, 240); this.fix0 = F.fix; if (this.painting) { this.painting = false; W.ui.gauge?.(null);
      } this.say('<b>In you go.</b> The raft waits for you. Swim to it, or just float.', 4); } else if (what === 'climb') { S.play('heave'); S.play('splash', { k: .4 }); } else if (what === 'aboard') { S.play('land', { k: .5 });
      W.input.rumble(.3, .2, 90); W.cam.snap(W.me, F.head + PI); } else if (what === 'stroke') { S.play('splash', { k: .12 }); W.ring(a.x, a.z, .5); }
  }
  bell() { const W = this.W, S = W.sound; if ((this.blew || 0) > W.t) return; this.blew = W.t + 2.2; S.play('conch', { k: 1 }); W.input.rumble(.2, .4, 500); const i = W.down.part;
    for (const [t, k] of i === 1 ? [[1.1, 1], [2.3, .6], [3.4, .35]] : [[1.4, .4]]) W.after(t, () => S.play('answer', { k }));
    if (i === 1) { this.ever('echo', () => W.after(3.6, () => this.say('<b>The faces answer,</b> one after another, all the way down.', 4))); W.tell('riverecho');
    for (const h of W.down.heads) W.dust?.burst(h.x, h.y + h.size * .4, h.z, 5, .5); } if (i === 4 && W.raft.s > 850) { this.happy = 5; W.after(1.6, () => S.play('conch', { k: .5 })); } }
  jump() { const W = this.W, F = W.raft; if (F.fix && !this.framing) return; F.throw((F.w.tz || 0) * 0, 0); }
  // ---- the mouth of the river
  moor() {
    const W = this.W, F = W.raft; this.mooring = 1; this.framing = false; const b = P(DOCK.s - 1, DOCK.q - 3.2); void b; F.fix = { s: DOCK.s - .6, q: DOCK.q - 3.4, ry: VIL.a }; W.ui.hush(); let t = 0;
      W.each(dt => { if (this.at !== 'river') { this.mooring = 0; return true; } t += dt; if (W.mover !== F && W.mover !== W.raft.dip) return false;
      if (t > 14 || t > 2 && hypot(F.x - P(DOCK.s - .6, DOCK.q - 3.4)[0], F.z - P(DOCK.s - .6, DOCK.q - 3.4)[1]) < 1.0) { if (W.mover === F.dip) return false; this.ashore(); this.mooring = 0; return true; } return false; });
  }
  ashore() { const W = this.W, st = this.st, F = W.raft; this.at = 'village'; F.fix = { s: DOCK.s - .6, q: DOCK.q - 3.4, ry: VIL.a }; const q = VIL.at(0, 2.2);
    W.all(() => { W.off(q[0] + W.who.n * .9, q[1], VIL.a + PI / 2); W.me.y = VIL.y; W.cam.snap(W.me); }); const o = VIL.at(1.6, 4.6);
    Object.assign(W.painter, { x: o[0], z: o[1], y: VIL.y, ry: VIL.a - PI / 2, act: 'look', rx: 0, rz: 0, seat: undefined }); this.happy = 6; W.sound.play('handclaps'); this.hang(); W.goal(); W.ping = 6;
    this.say(st.done ? '<b>The mouth of the river.</b> They have kept your places at the table.' : '<b>They all come running.</b> "The river is back! We heard it, days ago. We have been lighting the lamps every evening since."',
    7); W.tell('mouth'); }
  // the pictures, on a line over the water, in the order of the river
  hang() { const W = this.W, H = this.lineUp ||= [], X = [-10.6, -7.9, -5.2, -2.5, .1]; this.studio.onload = (i, t) => { if (H[i] && this.st.pics.includes(i)) H[i].show(t, 1); };
    this.W.down.away.make(() => { for (let i = 0; i < 5; i++) { const c = H[i] ||= new Canvas(W, 1.92, 1.28), p = VIL.at(X[i], 9.62); if (!c.placed) { c.placed = 1; W.R.add(c.mesh, { actor: true, cast: false });
    } c.mesh.position.set(p[0], VIL.y + 1.52, p[1]); c.mesh.rotation.set(0, VIL.a + PI / 2 + PI + .03 * (i % 2 ? 1 : -1), 0); c.mesh.visible = this.st.pics.includes(i); c.show(this.studio.pics[i], 1); c.u.uLamp.value = .55;
    } hut(this); }); }
  feast() { const W = this.W, st = this.st, me = W.me, first = !st.done, seat = VIL.at(9.3, 13.85), sit = new Sit(this, seat, VIL.a + PI / 2, first); W.board(sit, true); if (!first) return; st.done = 1; this.save();
    W.tell('riverdone'); this.happy = 9; const T = [[10.7, 13.85], [8.3, 16.15], [9.9, 16.15], [11.5, 16.15], [12.1, 13.85]];
    W.villagers.slice(0, 5).forEach((q, i) => { const p = VIL.at(...T[i]); Object.assign(q, { x: p[0], z: p[1], y: VIL.y, act: 'bench', seat: .43, ry: VIL.a + (T[i][1] > 15 ? -PI / 2 : PI / 2) }); }); W.sound.play('done');
    W.goal(); this.say('<b>Rice, fish, mangoes,</b> and every story twice. The temple wakes up, and the river comes home. They ask you to tell that part again.', 9);
    W.after(9.5, () => { if (this.at === 'village') this.orla('Five pictures on a line, and people to look at them. I believe I shall stay a while.'); }); void me; }
  look() { const W = this.W, a = VIL.at(-5.2, 5.4), b = VIL.at(-5.2, 9.7);
    import('../../engine/play/show.js').then(m => { if (W.live) m.show(W, { eye: [a[0], VIL.y + 1.75, a[1]], at: [b[0], VIL.y + 1.5, b[1]], fov: 74, s: 7, drift: 1.4 }); }); const n = this.st.pics.length;
    this.say(n === 5 ? '<b>All five.</b> The way the river looked to you, on one long evening.' : `<b>${n} of 5.</b> There is room on the line for ${5 - n} more. Take the raft down again whenever you like.`, 7);
    W.tell('riverline', n); }
  again() { this.dive(PARTS[0].start + 4); } fly() { const W = this.W; W.sound.play('wings'); this.say('<b>The old stork</b> has done this before. You only have to hold on.', 4); this.dive(null); }
  // home again, at the landing by the pool. s === null in dive()
  home2() { const W = this.W; this.back(); W.all(() => { W.off(LAND.x + 1.2 + W.who.n, LAND.z + 1.2, 2.2); W.me.y = W.space.floor(W.me.x, W.me.z, 4); W.cam.snap(W.me); });
    W.after(1.2, () => this.say('<b>Back at the pool.</b> The raft is here again too. Nobody will say how.', 5)); }
  back() { const W = this.W, K = W.down, S = W.sound; if (!K.on) return; W.trial?.on && W.trial.stop(true); this.at = 'home'; this.framing = this.painting = false; this.mooring = 0; W.raft.fix = null; W.ui.gauge?.(null);
    this.beasts.hide(); this.fr.visible = this.vines.visible = false; for (const q of W.villagers || []) q.visible = false; K.leave(); if (this.was) { W.quest = this.was; } for (const k of ['stream', 'white', 'lips']) S.drop(k);
    W.def.sounds(W); this.landed ? this.raft() : this.landing();
    if (this.landed) { const p = W.painter; Object.assign(p, { x: LAND.x, z: LAND.z, y: W.space.floor(LAND.x, LAND.z, 3), ry: 1, act: 'look', rx: 0, rz: 0, seat: undefined, hold: '' });
    } this.st.have = ['rope', 'barrels', 'bamboo']; this.st.met = 1; this.save(); this.raft(); for (const k in this.lie || {}) this.lie[k].visible = false; W.goal(); }
  // ---- for the menu
  go(s) { const W = this.W; if (W.show) return; if (!this.W.awake && !this.st.met) this.st.early = 1; this.st.left = 1; if (this.at === 'river' || this.at === 'village' || this.at === 'home' || this.at === 'pool') this.dive(s); }
  rows() { const st = this.st, me = this, R = [];
    R.push({ name: 'Down the river', state: st.done ? 'Done' : st.left ? `${st.pics.length} of 5 pictures` : '',
    help: st.done ? 'From the cave to the sea, and five pictures on the line. Choose this to go again.' : 'The way home, by raft: five places nobody has seen for a very long time, and the sea at the end. Choose this to go now.',
    go: () => me.go(PARTS[st.done ? 0 : me.start(st.far)].start + 4) }, { name: 'Fruit for the crew', state: st.got.length === FRUIT.length ? 'Done' : `${st.got.length} of ${FRUIT.length}`,
    help: `It hangs and floats along the whole river. Along so far: ${st.pals.length ? st.pals.map(k => ({ sloth: 'a sloth', capy: 'a capybara', heron: 'a heron', pelican: 'a pelican' })[k]).join(', ') : 'only Orla'}.` });
    PARTS.forEach((p, i) => { if (i && !(st.done || st.far >= i)) return;
    R.push({ name: p.name, state: st.pics.includes(i) ? 'Painted' : '', help: ['Leaning trees, and light in coins on the water.', 'Great stone heads, and a narrow bright slot of sky.', 'Three steps, short and wild.',
    'Roofs and stairs under still water.', 'Mangroves, and a village on stilts by the sea.'][i], go: () => me.go(p.start + (i ? 2 : 4)) }); }); return R; }
  forget() { store(KEY, null); this.studio ||= new Studio(this.W); this.studio.forget(); this.st = { far: 0, got: [], pals: [], pics: [], have: [] }; if (this.was) { this.W.quest = this.was; this.was = null; } }
  // player two steps in while the raft is on its way
  joins() { const W = this.W; if (this.at === 'river' || this.at === 'pool') W.after(.01, () => W.as(W.two, () => W.board(this.bow ||= new Bow(this), true))); else if (this.at === 'village') W.me.y = VIL.y; }
  close() { const W = this.W; if (W.down.on) { this.beasts?.hide(); } W.R.mOut.uniforms.uFade.value = 1; }
}
// ---- out from the landing and in under the great fall
class Out { scheme = 'raft'; act = 'out'; camera = { dist: 7.4, up: 1.7, side: 0, lazy: 1.4, rest: .16, fov: 56 };
  constructor(R) { this.R = R; this.t = 0; this.Q = [[MOOR.x, MOOR.z], [-75.4, -17.5], [-79.5, -25.5], [-83.5, -32], [-90, -37.2]]; } enter() { this.t = 0; const F = this.R.W.raft; F.me = this.R.W.me; F.enter();
    this.R.W.all(() => { const W = this.R.W; if (W.who.n) W.board(this.R.bow ||= new Bow(this.R), true); }); } leave() { this.R.W.raft.leave(); }
  update(dt) { const R = this.R, W = R.W, F = W.raft, Q = this.Q; this.t += dt; const k = clamp(this.t / 8.6), e = (k * k * .55 + k * .45) * (Q.length - 1), i = min(Q.length - 2, floor(e)), f = e - i, g = (a, j) => {
    const p = Q[max(0, i - 1)][j], q = Q[i][j], r = Q[i + 1][j], s = Q[min(Q.length - 1, i + 2)][j]; return .5 * (2 * q + (r - p) * a + (2 * p - 5 * q + 4 * r - s) * a * a + (3 * q - p - 3 * r + s) * a * a * a); }, x = g(f, 0),
    z = g(f, 1), nx = g(min(1, f + .05), 0), nz = g(min(1, f + .05), 1); if (hypot(nx - x, nz - z) > 1e-4) F.ry += wrap(atan2(nx - x, nz - z) - F.ry) * (1 - exp(-dt * 2.4)); F.x = x; F.z = z;
    const near = clamp(1 - hypot(x + 87, z + 36) / 11); F.y = .34 + .06 * sin(this.t * 1.7) + near * .10 * sin(this.t * 5); F.pitch = .02 * sin(this.t * 1.3) + near * .06 * sin(this.t * 4.4);
    F.roll = .03 * sin(this.t * 1.1) + near * .05 * sin(this.t * 3.7); F.flex = .05 * sin(this.t * 2.1); F.sweep = .5 * sin(this.t * 1.2); F.seat(); R.crew(dt); W.sound.rate('fall', 1 + near * .6);
    if (near > .55 && (this.sp = (this.sp || 0) - dt) < 0) { this.sp = .08; W.drops.burst(F.x + (Math.random() - .5) * 4, 1.2, F.z + (Math.random() - .5) * 4, 14, 1.2); W.input.rumble(.3 * near, .4 * near, 90);
    } if (near > .75) { W.cam.shake = max(W.cam.shake, .35); R.once('dousing', () => W.sound.play('douse', { k: 1.1 })); } if (k > .86 && !R.dk) R.dive(PARTS[R.st.far && R.st.done ? 0 : R.start(0)].start);
    return { x: F.x, y: F.y + .2, z: F.z, ry: F.ry, speed: 2.4, fast: 0 }; } }
// ---- the second pair of hands, at the front sweep
class Bow { scheme = 'raft'; act = 'bow'; camera = { dist: 8.2, up: 1.8, side: 0, lazy: 1.15, rest: .2, fov: 54, wide: 8, low: -.12 }; constructor(R) { this.R = R; this.sw = 0; } enter() { const m = this.R.W.me; m.busy = true;
  m.act = 'angle'; m.k = .25; m.speed = 0; } leave() { const m = this.R.W.me; m.busy = false; m.act = ''; m.rx = m.rz = 0; m.rodR = m.rodL = undefined; m.k = 1; }
  update(dt, I) { const F = this.R.W.raft, m = this.R.W.me; this.sw += (I.move.x - this.sw) * min(1, dt * 5); F.helm = this.sw * .7; if (I.pressed('bell')) this.R.bell(); const p = F.deck(-.32, 1.55, 0, this.p ||= {}); m.x = p.x;
    m.z = p.z; m.y = p.y + .16; m.ry = F.ry; m.rx = -F.pitch * .5; m.rz = F.roll * .5; m.speed = 0; m.steer = -this.sw * .8; const h = .32 - .3 * this.sw; m.rodR = [h - .1, 1.02, .34]; m.rodL = [h + .06, .98, .40];
    return { x: F.x, y: F.y + .15, z: F.z, ry: F.head, speed: max(.6, F.speed), fast: clamp((F.speed - 4) / 4) }; } }
// ---- at the long table
class Sit { scheme = 'walk'; act = 'table'; camera = { dist: 5.2, up: 1.2, side: .3, lazy: 0, rest: .2, fov: 56 }; constructor(R, at, ry, first) { this.R = R; this.at = at; this.ry = ry; this.t = 0; this.first = first;
  } enter() { const m = this.R.W.me; m.busy = true; m.act = 'bench'; m.seat = .43; Object.assign(m, { x: this.at[0], z: this.at[1], y: VIL.y, ry: this.ry, speed: 0 }); } leave() { const m = this.R.W.me; m.busy = false;
  m.act = ''; m.seat = undefined; }
  update(dt, I) { const W = this.R.W, m = W.me; this.t += dt; if (this.t > (this.first ? 3 : .8) && (hypot(I.move.x, I.move.y) > .4 || I.pressed('jump') || I.pressed('use'))) { I.eat?.('jump'); I.eat?.('use');
    const q = VIL.at(9.3, 13); W.off(q[0], q[1], VIL.a - PI / 2); m.y = VIL.y; } return { x: m.x, y: m.y, z: m.z, ry: m.ry, speed: 0, fast: 0 }; } }
// ---- "White water": from the open gate down the three steps, through every arch
export function whiteWater(W) {
  const g = [[421, -.2], [433, -.6], [453, -.4], [474, 1.0], [487, .6], [503, 3.0], [526, -.8], [541, .2], [563, .4]].map(([s, q]) => { const p = P(s, q), a = yaw(s);
    return { x: p[0], y: RUN.base(s) - .1, z: p[1], ry: a, r: 3.3 }; }), T = new Trial(W, { id: 'white', far: true, title: 'White water', words: 'Down the three steps, through every gate', look: 'gate', gates: g,
    medals: [25.9, 29, 35], beside: () => { }, body: () => W.raft, go: () => { const R = W.ride; R.at === 'river' || R.arrive(414); R.beasts.drifter = null; W.raft.fix = null; W.raft.to(412.5, 0); W.raft.vx = W.raft.vz = 0;
    W.board(W.raft, true); W.cam.snap(W.me, W.raft.ry + PI); },
    ghost: w => { const q = new Geo(3); q.push(0, .1, 0).box(3.4, .16, 5.4, .04).pop(); for (const x of [-.86, .86]) for (const z of [-1.95, 0, 1.95]) q.push(x, -.35, z, 0, 0, PI / 2).cyl(.35, .35, 1.0, 10).pop();
      return phantom(w, q.geometry()); } });
  // from anywhere else one has to get there first
  const start = T.start.bind(T); T.start = () => { const R = W.ride; if (W.down.on && W.down.part === 2 && R.at === 'river') return start(); R.st.left = 1; if (W.trial?.on) W.trial.stop(true);
    R.dive(414, () => start()); }; return T;
}
void gatesAt; void LOW; void SEA; void CAVE; void ground; void TUNE; void clamp;
