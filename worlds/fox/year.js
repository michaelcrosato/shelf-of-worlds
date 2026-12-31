// The year turns. When all four cubs are home you sit with them on the old stone, and the seasons go once round the wood like the hand of a clock. From then on you can sing the year on by a quarter whenever
// you like, and four small things in the wood, each shut until its season comes to it, open: eggs in a hollow tree, something in the ice behind the fall, an apple tree, somebody asleep in a bank.
import { Geo } from '../../engine/gfx/geo.js';
import { THREE, wrap } from '../../engine/world.js';
import { amble } from '../../engine/play/paws.js';
import * as P from './plan.js';
import { store } from './life.js';
import { GIANTS, HOLES } from './wood.js';
const { sin, cos, PI, max, min, abs, hypot, atan2, exp, floor, random } = Math, { sm, mix, season, height, FALL } = P, ease = (dt, k) => 1 - exp(-dt * k), rnd = (a, b) => a + (b - a) * random();
const { STONE, APPLE } = P; export const QUARTER = 9, ROUND = 40;
const at = (o, a, b) => [o.x + cos(o.ry) * a + sin(o.ry) * b, o.z - sin(o.ry) * a + cos(o.ry) * b];
// name and help are for the list; wait is what you are told too early, open what happens in its season
const FINDS = [
  { key: 'eggs', season: 0, name: 'Eggs in the hollow tree', help: 'In the great tree near the barn. They are cold, and wait for spring.', done: 'Hatched', label: 'Look into the nest', wait: 'Three blue eggs, quite cold. They need <b>spring</b>, and here it is always somewhere else.', open: '<b>A crack, and then a beak.</b> Three of them, all mouth. They seem to think that you have brought breakfast.' },
  { key: 'ice', season: 3, name: 'Behind the little fall', help: 'Something shines behind the water. If only the water stood still.', done: 'Found', label: 'Look behind the fall', wait: 'Something shines behind the water. If the water stood still for once, in <b>winter</b>, you could go and look.', open: '<b>The fall has stopped in the middle of falling.</b> Behind it a flower of frost has grown, with every petal ribbed like a feather.' },
  { key: 'apple', season: 2, name: 'The wild apple tree', help: 'It stands by itself in the glade where the deer is. All blossom, and no fruit before autumn.', done: 'Shared', label: 'Lean on the tree', wait: 'Blossom, and bees asleep in it. Come back when it is <b>autumn</b> here.', open: '<b>Thump. Thump, thump.</b> You take the red one. The others are for whoever comes by.' },
  { key: 'badger', season: 0, name: 'The old one in the bank', help: 'Snores under the roots by the meadow. It gets up when spring comes.', done: 'Awake', label: 'Listen at the burrow', wait: 'Somebody is snoring in there, very slowly. It will not wake before <b>spring</b>.', open: '<b>The snoring stops.</b> Out comes a broad grey back, then the rest. It blinks at the light, and at you, and decides that both will do.' }];

// ---- what belongs to it and never moves: the old stone, the nest. Into the world's still shape
export function furnish(W, w, rnd, low) {
  const S = STONE, y = height(S.x, S.z), N = low ? 14 : 20; w.set({ l: 'rock', c: [.86, .85, .80], u: .5 }); w.push(S.x, y - .22, S.z, S.ry, .035, -.02); w.surf((u, v) => { const a = u * 2 * PI, c = cos(a), s = sin(a), k = 1 / max(abs(c), abs(s)) ** .72, e = [1.06, 1.05, 1.0, .92, .50, .002][Math.round(v * 5)], h = [0, .30, .56, .665, .69, .69][Math.round(v * 5)], q = 1 + .04 * sin(a * 3 + 1) + .025 * sin(a * 7); return [c * k * 1.36 * e * q, h + .012 * sin(a * 4 + v * 5) * e, -s * k * .82 * e * q]; }, N, 5, { both: false, wrap: true, size: [6, 1.6] }); w.pop();
  W.space.box(S.x, S.z, 2.7, 1.6, { ry: S.ry, y0: y - 1, y1: y + .40, cam: false }); W.space.deck(S.x, S.z, 2.75, 1.65, y + S.top, { ry: S.ry, kind: 'stone' }); S.y = y + S.top;
  const G = GIANTS[3], a = G.to + .5, r = G.R * .66, n = NEST; Object.assign(n, { x: G.x + sin(a) * r, z: G.z + cos(a) * r, a, y: G.y + .10, out: [G.x + sin(a) * (G.R + .75), G.z + cos(a) * (G.R + .75)] }); w.set({ l: 'bark', c: [.66, .52, .38], u: 1.4 }); for (let i = 0; i < (low ? 16 : 26); i++) { const b = rnd(0, 6.3), q = rnd(.15, .205), h = rnd(.01, .11); w.tube([0, .5, 1].map(t => [n.x + sin(b + t * 1.3) * q, n.y + h + .03 * sin(t * 3), n.z + cos(b + t * 1.3) * q]), .010, 3, { keep: 1 }); } w.set({ l: 'moss', c: [.7, .7, .42], u: 2 }); w.push(n.x, n.y, n.z).lathe([[.19, -.02], [.17, .05], [.10, .03], [.001, .02]], 10, { keep: 1 }).pop();
}
const NEST = {}, STILL = new THREE.Vector3(), FWD = new THREE.Vector3(), AIM = new THREE.Vector3();

export class Year {
  constructor(W, life) { this.W = W; this.L = life; this.k = { on: 0, t: 0, f: {}, ...(store('year') || {}) }; this.k.f ||= {}; this.go = null; this.end = null; this.lit = 0; this.t = 0; this.stale = 0; }
  *build() {
    const W = this.W, g0 = W.group(), up = (g, x, y, z, o) => { const p = W.group(g0); p.position.set(x, y, z); const m = W.add(g, { parent: p, cast: false, actor: true, ...o }); p.updateMatrixWorld(true); return m; };
    // three eggs, and three open beaks on thin necks
    { const g = new Geo(3), h = new Geo(4); g.set({ l: 'plastic', c: [.34, .66, .72], r: -.15 }); for (const [x, z, a] of [[-.05, .02, .3], [.045, .03, 1.2], [0, -.055, 2.2]]) g.push(x, .055, z, a, .5).sphere(.036, 10, 8, 1.28).pop(); for (const [x, z, a] of [[-.05, .02, -.2], [.045, .03, .3], [0, -.055, 0]]) { h.push(x, .02, z, a); h.set({ l: 'fabric', c: [.42, .32, .24], u: 6, r: .2 }); h.push(0, .02, 0).sphere(.036, 9, 7).pop(); h.tube([[0, .03, 0], [0, .075, .006], [0, .11, .012]], .012, 6, { keep: 1 }); h.push(0, .118, .014).sphere(.022, 9, 7).pop(); h.set({ l: 'plastic', c: [1.5, .80, .16], r: -.1 }); for (const s of [-1, 1]) h.push(0, .128, .024, 0, s * .62 - .5).cyl(.017, .001, .036, 5).pop(); h.set({ l: 'plastic', c: [1.3, .30, .20] }); h.push(0, .134, .022).sphere(.011, 6, 5).pop(); h.pop(); } this.eggs = up(g, NEST.x, NEST.y, NEST.z); this.chicks = up(h, NEST.x, NEST.y, NEST.z); }
    // the fall when it stands still, and what grows behind it: only there in winter (sea, in leaf.js)
    { const g = new Geo(6), top = FALL.y1 + .16, y0 = FALL.y0; g.set({ l: 'ice', c: [.80, .95, 1.10], u: .5, r: -.2 }); for (let i = 0; i < 34; i++) { const x = -1.8 + i * .109 + .06 * sin(i * 7), q = abs(sin(i * 1.13 + .5)) * abs(sin(i * .37 + 1)), far = .10 * sin(i * 2.7) + .10, l = .22 + .85 * q, r = .035 + .11 * q; g.push(x, top - y0 - .10 + .03 * sin(i * 5), -.60 + far, 0, .05 * sin(i), .04 * sin(i * 3)).lathe([[.001, -l], [r * .30, -l * .78], [r * .62, -l * .5], [r * .82, -l * .36], [r * 1.1, -l * .12], [r * 1.7, .0], [r * .9, .05]], 7, { keep: 1 }).pop(); } g.surf((u, v) => [(u - .5) * 3.7, (top - y0) * (1 - v) + .05, -.75 + .95 * v ** 2.2 + .07 * sin(u * 23 + v * 3)], 18, 6, { both: false }); up(g, FALL.x, y0, FALL.z, { sea: [0, 0, 0, 1] });
      const h = new Geo(7); for (let i = 0; i < 27; i++) { const j = floor(i / 9), a = i * .698 + j * .35, l = [.30, .22, .13][j]; h.set({ l: 'ice', c: [[.62, .86, 1.2], [.86, 1.05, 1.3], [1.2, 1.3, 1.4]][j], g: [.20, .30, .45][j], r: -.2 }); h.push(0, 0, j * .03, 0, 0, a).surf((u, v) => [(u - .5) * .085 * sin(PI * min(1, v * .88 + .12)) * (1 + .22 * sin(v * 40)), v * l, .16 * v * v * (1 - j * .1) + .05 * abs(u - .5)], 4, 9, { both: true, thick: .003 }).pop(); } this.frost = up(h, FALL.x + .9, y0 + .46, FALL.z + .62, { sea: [0, 0, 0, 1] }); }
    // apples, among the leaves and, once shaken, in the grass
    { const y = height(APPLE.x, APPLE.z), g = new Geo(8), one = (g, x, y, z, s) => { g.set({ l: 'plastic', c: [.92, .10, .05], r: -.2 }); g.push(x, y, z, x * 9, .2 * sin(z * 5)).lathe([[.004, -.052 * s], [.034 * s, -.056 * s], [.062 * s, -.02 * s], [.064 * s, .016 * s], [.038 * s, .050 * s], [.006, .036 * s]], 9, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [.20, .13, .07] }); g.push(x, y + .04 * s, z).cyl(.004, .003, .035, 4).pop(); }; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.0 + 2.2 * ((i * .618) % 1), h = 3.0 + 1.5 * ((i * .377) % 1); one(g, sin(a) * r, h * APPLE.s, cos(a) * r, 1.25); } up(g, APPLE.x, y, APPLE.z, { sea: [0, 0, 1, 0] }); this.fruit = Array.from({ length: 5 }, (_, i) => { const f = new Geo(9 + i); one(f, 0, .055, 0, 1.05); const m = up(f, 0, 0, 0); m.parent.visible = false; return { p: m.parent, y: 0, vy: 0, on: 0 }; }); }
    yield;
    // the old badger, further in its hole than the one who grubs about in the leaves
    { const b = this.badger = this.L.friends[0].pack.add({ size: 1.16, x: 0, z: 0, ry: 0, far: 40, back: [.60, .60, .64] }), h = this.hole = HOLES[1]; Object.assign(b, { x: h.x - sin(h.ry) * .15, z: h.z - cos(h.ry) * .15, y: h.y - .05, ry: h.ry, s: 'asleep', t: 0 }); b.want.lie = 1; }
    this.spots(); this.settle(this.k.t); this.show(); yield;
  }
  spots() {
    const W = this.W, add = o => W.spots.add(o), ok = () => !W.me.busy && !W.trial?.on && !this.go && !this.end;
    add({ x: STONE.x, z: STONE.z, r: 2.1, tall: 1.4, when: () => ok() && W.quest.done && !this.L.due && !(this.L.fin?.t < 6), label: () => this.k.on ? 'Sing the year on' : 'Sit with them', use: () => this.k.on ? this.sing() : this.last() });
    const [ax, az] = [NEST.out[0], NEST.out[1]], H = HOLES[1], place = { eggs: [ax, az, 1.5], ice: [FALL.x, FALL.z + 2.4, 2.3], apple: [APPLE.x, APPLE.z, 1.9], badger: [H.out[0], H.out[1], 1.8] }; for (const f of FINDS) { const [x, z, r] = place[f.key]; f.x = x; f.z = z; add({ x, z, r, tall: 1.8, when: () => ok() && !this.k.f[f.key], label: f.label, use: () => this.look(f) }); }
  }
  // is it the season that a find waits for, where it stands?
  ripe(f) { return this.k.on && season(f.x, f.z)[f.season] > .6; }
  look(f) { const W = this.W, m = W.me; m.ry = atan2((f.key === 'eggs' ? NEST.x : f.key === 'ice' ? FALL.x : f.key === 'badger' ? this.hole.x : f.x) - m.x, (f.key === 'eggs' ? NEST.z : f.key === 'ice' ? FALL.z : f.key === 'badger' ? this.hole.z : f.z) - m.z); if (!this.ripe(f)) { W.sound.play(f.key === 'badger' ? 'snore' : 'sniffs', { k: .7 }); W.ui.say(f.wait, 5); return; } this.found(f); }
  found(f) {
    const W = this.W, m = W.me, S = W.sound; this.k.f[f.key] = 1; this.save(); const n = Object.keys(this.k.f).length; m.busy = true; W.after(1.6, () => { m.busy = false; m.want.up = 0; }); W.input.rumble(.15, .45, 180); W.ui.say(f.open, 7); W.tell?.('find', n); this.show(true);
    if (f.key === 'eggs') { S.play('crack', { k: .7 }); for (let i = 0; i < 3; i++) W.after(.5 + i * .5, () => S.play('cheep', { x: NEST.x, z: NEST.z })); W.fling.burst(NEST.x, NEST.y + .12, NEST.z, 14, .8, { c: [.42, .72, .78], size: .012, life: .9 }); }
    else if (f.key === 'ice') { m.want.up = 1; S.play('crack', { k: .9 }); W.after(.6, () => S.play('take')); W.fling.burst(FALL.x + .9, FALL.y0 + .5, FALL.z + .7, 22, .9, { c: [.86, .94, 1], size: .014, soft: .5, life: 1.2, g: 1.2 }); }
    else if (f.key === 'apple') { S.play('bump', { k: .5 }); S.play('rustle', { k: 1 }); const y = height(f.x, f.z); W.fling.burst(f.x, y + 2.6, f.z, 34, 1.6, { pick: [[1.0, .30, .06], [.95, .52, .10], [.70, .18, .05]], size: .040, life: 2.6 }); this.fruit.forEach((a, i) => { const b = m.ry + PI + (i - 2) * .62, r = i ? 1.2 + .25 * (i % 3) : .75, x = f.x + sin(b) * r, z = f.z + cos(b) * r; W.after(.25 + i * .22, () => { a.p.visible = true; a.p.position.set(x, y + 2.9, z); a.y = height(x, z); a.vy = 0; a.on = 1; }); }); const d = this.L.friends[1]; if (d.s === 'idle') { d.gx = f.x + 2.6; d.gz = f.z + 1.2; d.t = 14; } W.after(1.2, () => S.play('take')); }
    else { S.play('snore', { k: .6 }); W.after(1.0, () => { const b = this.badger; b.s = 'up'; b.t = 0; b.want.lie = 0; S.play('chuff', { x: b.x, z: b.z }); }); W.after(2.4, () => S.play('take')); }
    if (n === FINDS.length) W.after(8, () => { S.play('done'); W.ui.say('<b>Everything has had its season.</b> There will be another one. There always is.', 7); });
  }
  save() { store('year', { on: this.k.on, t: this.k.t, f: this.k.f }); }
  // what a find looks like now that it has been found, or not
  show(now) { const f = this.k.f; this.eggs.parent.visible = !f.eggs; this.chicks.parent.visible = !!f.eggs; const b = this.badger; if (b && f.badger && b.s === 'asleep' && !now) { b.s = 'up'; b.t = 9; b.want.lie = 0; [b.x, b.z] = this.hole.out; b.y = height(b.x, b.z); } if (b && !f.badger && b.s !== 'asleep') { const h = this.hole; Object.assign(b, { s: 'asleep', x: h.x - sin(h.ry) * .15, z: h.z - cos(h.ry) * .15, y: h.y - .05, ry: h.ry, speed: 0, was: null }); b.want.lie = 1; } if (!f.apple) for (const a of this.fruit) a.p.visible = false; }
  // ---- the year itself
  // put it somewhere at once, with everything that follows from it: shadows of leaves, what lies on the ground
  settle(t, soft) { const W = this.W, R = W.R; P.turn(((t % 4) + 4) % 4); if (soft) W.floor?.renew(); else W.floor?.again(); if (R.sh && W.grove) { W.grove.every(() => R.drawShadow(1, R.sh.c, R.sh.far)); R.shadowDirty = true; } }
  forward(by, over, o = {}) { this.go = { from: P.YEAR.t, by, over, t: 0, ...o }; this.half = 0; }
  sing() {
    const W = this.W, m = W.me; m.busy = true; m.want.sit = 1; m.want.up = 0; W.sound.play('song'); W.input.rumble(.08, .2, 500); let t = 0; W.each(dt => { t += dt; m.gape = t > .15 && t < 2.3 ? .55 + .35 * sin(t * 9) : 0; m.nod = -.55 * sm(t / .4) * (1 - sm((t - 2.1) / .5)); if (t < 2.7) return false; m.busy = false; m.want.sit = 0; m.gape = m.nod = 0; return true; });
    for (const b of this.L.cubs) if (b.s === 'home') W.after(.9 + b.i * .22, () => { W.sound.play('yip', { x: b.x, z: b.z, k: .35 }); b.wag = .8; }); W.after(1.1, () => { this.forward(1, QUARTER, { sung: 1 }); W.ui.say('The wood listens. Then, all along the edges, the seasons begin to walk.', 5); }); W.tell?.('turn', 1);
  }
  // the end of the first story: with the cubs on the old stone, once round the whole year
  last() {
    const W = this.W, m = W.me; this.end = { t: 0, who: W.who, me: m, rate: 1, cam: W.cam }; m.busy = true; W.feet.vx = W.feet.vz = W.feet.sp = 0; Object.assign(m, { x: STONE.x + .1, z: STONE.z, y: STONE.y, ry: PI + .12, speed: 0, was: null }); m.want.sit = 1; this.L.cubs.forEach((b, i) => { const [x, z] = at(STONE, [-.80, .86, -1.75, 2.15][i], [.05, .10, .75, -.15][i]); if (hypot(b.x - x, b.z - z) > 9) { b.x = STONE.x + [-3, 3, -4, 4][i]; b.z = STONE.z + 3; b.y = height(b.x, b.z); b.was = null; } for (const k in b.want) b.want[k] = 0; b.s = 'home'; b.go = [x, z]; }); W.sound.play('nuzzle'); W.ui.say('You sit down among them. Nobody has to go anywhere now.', 5); if (W.skies.now === 'night') { W.skies.go('day', 9); if (this.L.fin) this.L.fin.t = -1e9; }
    W.cam.mind = (c, dt) => this.watch(c, dt);
  }
  // where the picture is taken from while you sit: close behind their ears first, then slowly back and up between the stones, and round a little
  watch(c) {
    const e = this.end; if (!e) return; const t = e.t, k = sm(t / 3.5) * (1 - sm((t - e.out) / 3 || 0)), u = max(0, min(1, (t - 2) / (ROUND + 4))), a = .10 - .62 * sm(u) + .30, d = mix(2.7, 6.4, sm(u)), h = mix(.62, 2.5, sm(u)), y = STONE.y; STILL.set(STONE.x + sin(a) * d, max(y + h, height(STONE.x + sin(a) * d, STONE.z + cos(a) * d) + .5), STONE.z + cos(a) * d); c.getWorldDirection(FWD); AIM.copy(c.position).addScaledVector(FWD, 7); AIM.lerp(FWD.set(STONE.x - sin(a) * 4, y + mix(.75, 1.5, u), STONE.z - cos(a) * 4), k); c.position.lerp(STILL, k); c.lookAt(AIM); c.fov = mix(c.fov, 52, k);
  }
  update(dt) {
    const W = this.W, R = W.R, g = this.go, e = this.end; this.t += dt; if (e) this.sitting(e, dt); else if (this.L.fin?.t > 14 && !this.k.on && !this.hinted) { this.hinted = 1; W.ui.say('Everybody has come up the hill. <b>The old stone</b> is still warm from the day. Go and sit with them.', 7); W.goal(); }
    if (g) {
      g.t += dt * (e?.rate || 1); const u = min(1, g.t / g.over), f = mix(u, sm(u), g.by > 1 ? .3 : 1); P.turn(g.from + g.by * f); W.turning = 1;
      // shadows and what lies about follow a little behind, a part at a time
      this.stale -= dt; if (this.stale < 0) { this.stale = .6; const s = R.sh; if (s && s.at && !s.next && !W.two) s.at.x += s.near * .3; else R.shadowDirty = true; } const q = floor(g.by * f * 2 + .5); if (q !== this.half) { this.half = q; W.floor.renew(); }
      if (u >= 1) { this.go = null; W.turning = 0; this.settle(g.from + g.by, true); this.k.t = Math.round(P.YEAR.t) % 4; this.save(); if (g.sung) { W.sound.play('ok'); const m = W.me; W.ui.say(`The year has moved on. Where you stand it is <b>${P.SEASONS[P.most(m.x, m.z)]}</b> now.`, 5); } }
    }
    const lit = g ? 1 : 0; this.lit += (lit - this.lit) * ease(dt, 1.5); this.things(dt);
  }
  sitting(e, dt) {
    const W = this.W, m = e.me, I = (e.who === W.who ? W : e.who.kept).input; e.t += dt; e.out ??= 1e9; if (e.t > 2.6 && !e.began) { e.began = 1; this.forward(4, ROUND, { story: 1 }); W.all4 = true; } if (e.t > 5 && e.rate === 1 && (I.pressed('jump') || I.pressed('use'))) { I.eat?.('jump'); I.eat?.('use'); e.rate = 7; } m.busy = true; m.want.sit = 1; m.look = .35 * sin(e.t * .16); m.nod = -.10; for (const b of this.L.cubs) if (!b.go) { b.want.sit = 1; b.want.lie = 0; b.ry = wrap(b.ry + wrap(PI + (b.i % 2 ? -.12 : .22) - b.ry) * ease(dt, 3)); b.look = .7 * sin(e.t * .27 + b.i * 1.4); }
    if (e.began && !this.go && e.out > 1e8) { e.out = e.t + .6; W.sound.play('done'); W.input.rumble?.(.2, .4, 200); this.k.on = 1; this.k.t = 0; this.save(); W.goal(); W.ui.say('<b>Once round, and here you all are.</b> The old stone is yours now. Sing on it, and the year moves on by one season.', 9); }
    if (e.t > e.out + 3.2) { m.busy = false; m.want.sit = 0; m.nod = m.look = 0; e.cam.mind = null; this.end = null; W.all4 = false; this.L.fin = null; for (const b of this.L.cubs) if (b.s === 'home') b.go = this.L.home(b.i); }
  }
  // apples that fall, chicks that beg, a badger that is up at last
  things(dt) {
    const W = this.W; for (const a of this.fruit) if (a.on) { a.vy -= 11 * dt; const p = a.p.position; p.y += a.vy * dt; a.p.rotation.x += dt * 4 * (abs(a.vy) > .3 ? 1 : 0); if (p.y < a.y) { p.y = a.y; if (abs(a.vy) > 1.2) { W.sound.play('land', { x: p.x, z: p.z, k: .3 }); a.vy *= -.28; } else a.on = 0; } }
    if (this.chicks.parent.visible) { const c = this.chicks.parent, near = W.afar(NEST.x, NEST.z) < 26; c.scale.y = 1 + (near ? .10 * abs(sin(this.t * 7)) : 0); c.position.y = NEST.y; if (near && (this.beg = (this.beg || 2) - dt) < 0) { this.beg = rnd(2.5, 6); W.sound.play('cheep', { x: NEST.x, z: NEST.z, k: .4 }); } }
    const b = this.badger, h = this.hole, far = W.afar(b.x, b.z); if (far > 60) return; b.t += dt; const m = W.nearest(b.x, b.z), d = hypot(m.x - b.x, m.z - b.z); if (b.s === 'asleep') { b.speed = 0; b.want.lie = 1; if (d < 9 && (this.zz = (this.zz ?? 1) - dt) < 0) { this.zz = 4.2; W.sound.play('snore', { x: b.x, z: b.z, k: .5 }); } return; }
    const a = this.t * .10, [tx, tz] = b.t < 5 ? h.out : [h.out[0] + sin(a) * 2.6 * sin(h.ry + 1.2) + sin(h.ry) * 1.5, h.out[1] + cos(a) * 2.4 + cos(h.ry) * 1.5]; if (d < 2.4 && b.t > 5) { b.speed += -b.speed * ease(dt, 6); b.ry = wrap(b.ry + wrap(atan2(m.x - b.x, m.z - b.z) - b.ry) * ease(dt, 3)); b.want.sniff = 0; b.want.up = m.speed < .3 ? 1 : 0; } else { b.want.up = 0; if (amble(b, tx, tz, .7, dt, W, { stop: .5 }) < .6) b.speed *= .9; b.want.sniff = b.t > 5 && sin(this.t * .7) > -.3 ? 1 : 0; }
    b.y += (W.space.floor(b.x, b.z, b.y + .3) - b.y) * ease(dt, 10);
  }
  // where to go when there is nothing left to bring home
  next() { if (!this.W.quest.done) return null; if (!this.k.on) return { x: STONE.x, z: STONE.z, up: 1.6 }; const f = FINDS.find(f => !this.k.f[f.key] && this.ripe(f)); return f ? { x: f.x, z: f.z, up: 1.6 } : { x: STONE.x, z: STONE.z, up: 1.6 }; }
  rows() { const k = this.k, W = this.W; if (!W.quest.done && !k.on) return []; return [{ name: 'Turn the year', help: k.on ? 'Sing on the old stone, and every season moves on by one place.' : 'Sit with the cubs on the old stone.', state: k.on ? `${P.SEASONS[P.most(0, -60)][0].toUpperCase() + P.SEASONS[P.most(0, -60)].slice(1)} in the north` : '', go: () => { W.off(STONE.x - .4, STONE.z + 2.0, PI); W.cam.snap(W.me); } }, ...(k.on ? FINDS.map(f => ({ name: f.name, help: f.help, state: k.f[f.key] ? f.done : this.ripe(f) ? 'Now' : '', go: null })) : [])]; }
  forget() { store('year', null); this.k = { on: 0, t: 0, f: {} }; if (this.end) { this.end.me.busy = false; this.end.me.want.sit = 0; this.end.cam.mind = null; this.end = null; W0(this.W); } this.go = null; this.settle(0); this.show(); }
}
const W0 = W => { W.all4 = false; W.turning = 0; };
