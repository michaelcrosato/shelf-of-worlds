// A world while it is open: its picture, its people, its solid things, and you.
// A world file (worlds/<name>/index.js) gives a "def"; docs/NEW-WORLD.md goes through what can be in one.
import { len2 } from './fast.js';
import './fast.js';
import * as THREE from 'three';
import { Still, sort, rest } from './gfx/still.js';
import { Geo, useSurfaces, chunk } from './gfx/geo.js';
import { surfaceTextures, leafSheet } from './gfx/textures.js';
import { makeSky } from './gfx/sky.js';
import { Skies } from './gfx/skies.js';
import { bakeSkyVis } from './gfx/skyvis.js';
import { Crowd } from './gfx/people.js';
import { lend } from './beside.js';
import { Space } from './play/space.js';
import { Follow, wrap } from './play/camera.js';
import { Walk } from './play/move.js';
import { Spots } from './play/life.js';
const { sin, cos, abs, hypot, min } = Math;
// surface options as a word, so that the same ones share a material. Pictures go by their number: JSON would write out every dot of them
const keyOf = v => v === null || typeof v !== 'object' ? String(v) : v.isTexture || v.isMaterial ? '#' + v.id : v.value?.isTexture ? 'v' : Array.isArray(v) ? '[' + v.map(keyOf).join() + ']' : '{' + Object.keys(v).filter(k => v[k] !== undefined).map(k => k + ':' + keyOf(v[k])).join() + '}';

// Two players: everything in MINE (and what the world adds in def.mine) belongs to whoever is playing. W.as(player, f) hands those over for as long as f runs, so that
// W.me, W.input, W.cam, W.mover, W.ui and the rest always mean the one it is about, and code written for one player works for either. W.two is player two, or null;
// W.who is whose turn it is, and W.who.n is 0 or 1. See "Two players" in docs/NEW-WORLD.md
const MINE = ['me', 'input', 'ui', 'sound', 'cam', 'feet', 'mover', 'near', 'F', 'ping', 'trial', 'onBoard'];
export class World {
  constructor(app, def) { this.who = this.first = { n: 0, kept: {}, spot: null }; this.two = null; this.mine = [...MINE, ...(def.mine || [])]; this.app = app; this.def = def; this.id = def.id; this.R = app.R; this.input = app.input; this.ui = app.ui; this.sound = app.sound; this.t = 0; this.tasks = []; this.live = true; this.ping = 0; this.mats = new Map(); }
  // build everything, a slice at a time. Yields [how far, words]
  *open() {
    const { R, def } = this, look = def.look(R); this.look = look; R.begin(look); R.place = this.id; R.later = []; R.soon = []; R.mirror(null); const root = this.root = R.root = new THREE.Group(); root.matrixAutoUpdate = false; R.scene.add(root); yield [.03, 'Mixing the colours'];
    useSurfaces(def.surfaces); this.tex = surfaceTextures(R, R.quality.tex); yield [.10]; if (def.leaves) this.sheet = leafSheet(R, def.leaves, R.quality.tex > 256 ? 1024 : 512); yield [.14]; if (look.sky) { const g = makeSky(R, look.sky); if (!g.next().done) R.soon.push(g); yield [.16, 'Painting the sky']; }
    this.map = def.map || null; this.space = new Space({ height: this.map?.height, bounds: def.bounds, kind: def.ground }); this.spots = new Spots(this); this.crowd = new Crowd(R, this.tex, (def.people || 8) + (def.two ? 1 : 0), def.crowd || {}); const g = def.build(this); let r, f = .18; while (!(r = g.next()).done) { f += (.86 - f) * .10; yield [f, r.value]; yield* this.owed(f); } this.state = r.value || {}; yield* this.owed(f);
    this.hero ||= {}; const at = def.start; if (!this.me) this.me = this.crowd.person({ hero: 1, ...HERO, ...def.hero, ...(this.app.gold ? GOLD : {}), at: { x: at[0], z: at[1], ry: at[2] || 0, y: at[3] ?? this.space.floor(at[0], at[1]) } }); this.me.self = true; this.feet ||= new Walk(this.me, this, def.walk); this.cam = new Follow(R.camera, this.space, {}); this.board(def.first?.(this) || this.feet, true); this.cam.snap(this.me, at[4]);
    yield [.86, 'Letting the light in']; yield* this.settle(.88); const W = { root, map: this.map }; for (const _ of R.measure(W)) { void _; yield [.88]; } if (this.map) R.setMap(W); yield [.89]; R.makeShadows(W); yield [.90]; this.crowd.update(.016, R.camera); R.collectMirror(); const env = def.env || [at[0], 3, at[1]]; yield [.92]; if (this.map && look.sky) for (const w of bakeSkyVis(R, W)) yield [.94, , w]; for (const _ of R.envSteps(env, look.env)) { void _; yield [.95]; } def.ready?.(this); yield* this.owed(.96); yield* this.settle(.97); R.later = R.soon = null; rest(); if (def.skies) this.skies = new Skies(this, def.skies); yield [.98, 'Opening the gate'];
    this.sound.clear(); const airs = this.sound.gently?.(() => def.sounds?.(this)); if (airs?.next) for (const _ of airs) { void _; yield [.985]; } else def.sounds?.(this); for (const _ of this.sound.prime?.(this.feet.scheme === 'swim' ? '' : this.space.under || this.space.kind?.(this.me.x, this.me.z)) || []) { void _; yield [.99]; } this.goal();
  }
  // what was put off while the world was being built: pictures worked out here (paintMap), done now, and pictures drawn on the card (surfaces, clouds), a piece each time round while the
  // shaders go on compiling behind it all. A third value in what is yielded means there is nothing to do but wait a moment
  *owed(f) { const R = this.R; R.warm(); this.turnOver(); while (R.later.length) for (const _ of R.later.shift()) { void _; yield [f]; } }
  // (no more than some milliseconds of it at a time: a dozen answers of the second thread may lie there at once)
  turnOver() { const R = this.R, t = performance.now(); let wait = true; R.soon = R.soon.filter(g => { if (performance.now() - t > 12) { wait = false; return true; } const r = g.next(); if (r.value !== 'wait') wait = false; return !r.done; }); return wait; }
  *settle(f) { const R = this.R; R.warmAll(); while (R.soon.length) { const wait = this.turnOver(); R.warm(); /* while there is only waiting left, the page takes some of the second thread's work back */ yield [f, , wait && !(R.soon.length && lend())]; } for (const w of R.ready()) yield [f, , w]; R.proof(); }
  // ---- building helpers
  mat(o = {}) { const k = keyOf(o); let m = this.mats.get(k); if (!m) this.mats.set(k, m = this.R.surface(this.tex, o)); return m; }
  // put a Geo in the world. o: surface options, plus cast, dens, ground, actor, cells: [w, d] to split a big one so that parts out of sight cost nothing, rims: 1 for ground whose cells must meet without a crack
  add(g, o = {}) { const { cast = true, dens, ground, actor, cells, mirror, parent, auto, rims, ...s } = o, m = s.material || this.mat(s), geo = g instanceof Geo ? g.geometry() : g, still = !auto && !m.transparent && geo.index && (actor ? geo.index.count > 4500 && !s.wag && !s.skin && !s.crowd : cells || geo.index.count > 1200); if (still) sort(this.R, geo, { cells, rims, fine: s.cut ? null : this.R.quality.fine }); const out = this.R.add(still ? new Still(geo, m) : new THREE.Mesh(geo, m), { cast, dens, ground, actor, mirror, parent, auto }); return cells ? [out] : out; }
  group(parent) { const g = new THREE.Group(); (parent || this.root).add(g); return g; }
  // ---- getting about
  board(mover, quiet) { const old = this.mover; old?.leave?.(); this.mover = mover; mover.enter?.(); if (this.trial?.on && !this.trial.moving && !this.trial.o.foot && mover === this.feet) this.trial.stop(); this.cam.set({ ...mover.camera, ...(this.def.camera?.[mover.scheme] || {}) }); if (this.input.name !== mover.scheme) { this.ui.prompt('use', ''); /* or "Get in" would stay up all the way */ this.input.scheme(mover.scheme); } if (!quiet) this.sound.play('whoosh', { k: .5 }); this.onBoard?.(mover, old); }
  off(x, z, ry) { const m = this.me; m.x = x; m.z = z; m.y = this.space.floor(x, z, m.y + .6); if (ry !== undefined) m.ry = ry; m.pivot = 0; m.lean = 0; this.board(this.feet); }
  // after s seconds, or every frame until f returns true
  after(s, f) { this.tasks.push({ t: s, f, who: this.who }); }
  each(f) { this.tasks.push({ t: 0, f, on: true, who: this.who }); }
  // things that happen while moving
  on(what, a) {
    const S = this.sound, I = this.input; if (what === 'step') { S.step(a.kind, a.k); this.def.step?.(this, a); } else if (what === 'jump') S.play('jump'); else if (what === 'land') { if (a > 2.5) { S.play('land', { k: Math.min(1.2, a / 6) }); I.rumble(Math.min(.7, a * .06), .2, 70); if (a > 7) this.cam.shake = Math.min(.7, a * .05); } } else if (what === 'bump') { S.play('bump', { k: Math.min(1, a / 8) }); } else if (what === 'horn') S.play('horn', a); this.def.on?.(this, what, a);
  }
  // something was just done or scored here: whoever keeps the card of the day hears of it (play/day.js)
  tell(what, v = 1) { this.app.day?.heard(what, v, this); }
  goal() { const q = this.quest; if (q) for (const u of this.two ? [this.app.ui, this.two.ui] : [this.ui]) u.goal(q.got(), q.items.length, q.text()); }
  // ---- two players
  as(p, f) { const c = this.who; if (!p || p.gone || p === c) return f(); this.hand(p); try { return f(); } finally { this.hand(c); } }
  hand(p) { const c = this.who, R = this.R, E = R.pair?.eyes; if (p === c) return; for (const k of this.mine) { c.kept[k] = this[k]; this[k] = p.kept[k]; } c.spot = this.spots.now; this.spots.now = p.spot; if (E) { E[c.n].focus = R.focus; R.focus = E[p.n].focus; R.camera = E[p.n].camera; } this.who = p; this.app.sound.side = this.lean ? (p.n ? .32 : -.32) : 0; }
  get everyone() { const p = this.two; return !p ? [this.me] : p === this.who ? [this.first.kept.me, this.me] : [this.me, p.kept.me]; }
  // the player whose person this is, if it is one of them; and something done once as each of those playing
  of(m) { const p = this.two; return !p ? (m === this.me ? this.first : null) : m === (this.who === p ? this.me : p.kept.me) ? p : m === (this.who === p ? this.first.kept.me : this.me) ? this.first : null; }
  all(f) { const p = this.two; this.as(this.first, f); if (p) this.as(p, f); }
  // whoever is nearer: what walkers, animals and traffic look out for
  nearest(x, z) { if (!this.two) return this.me; const [a, b] = this.everyone; return len2(a.x - x, a.z - z) <= len2(b.x - x, b.z - z) ? a : b; }
  // how far a place is from whoever is looking, whichever of the two that is
  afar(x, z) { const E = this.R.pair?.eyes || [{ camera: this.R.camera }]; let d = 1e9; for (const e of E) d = min(d, len2(x - e.camera.position.x, z - e.camera.position.z)); return d; }
  dims() { return this.R.pair ? this.R.pair.css : [innerWidth, innerHeight]; }
  // a second person steps in beside the first, with their own controls and their own half of the screen
  welcome(input, ui, split) {
    const { R, def } = this, a = this.me, c = R.camera.clone(), S = this.app.sound, sound = Object.assign(Object.create(S), { rate: (id, ...v) => S.rate(id + '#2', ...v), loop: (id, ...v) => S.loop(id + '#2', ...v), drop: id => S.drop(id + '#2'), song: (...v) => S.song(...v), sing: o => S.sing(o) }); c.layers.mask = 5; let x = a.x, z = a.z; const y = a.y;
    for (const [e, f] of [[1.3, 0], [-1.3, 0], [0, -1.5], [1.6, -1.2], [-1.6, -1.2], [0, 1.6]]) { const q = { x: a.x + cos(a.ry) * e + sin(a.ry) * f, z: a.z - sin(a.ry) * e + cos(a.ry) * f }; if (abs(this.space.floor(q.x, q.z, y + .4) - y) < .7 && !(this.space.push(q, .3, y) > 0)) { x = q.x; z = q.z; break; } }
    const g = this.guest ||= this.crowd.person({ hero: 1, ...HERO, ...def.hero, ...GUEST, ...def.guest, at: { x, z, ry: a.ry, y } }); g.self = true; Object.assign(g, { x, z, ry: a.ry, y: this.space.floor(x, z, y + .5), rx: 0, rz: 0, act: '', busy: false, hold: '', items: [], visible: true, ghost: false, pivot: 0 }); const eyes = [{ camera: R.camera, focus: R.focus }, { camera: c, focus: { x, y, z } }];
    const p = this.two = { n: 1, input, ui, spot: null, kept: { me: g, input, ui, sound, cam: new Follow(c, this.space, {}), feet: new Walk(g, this, def.walk), F: { x, y, z, ry: g.ry, speed: 0, fast: 0 }, ping: 0, near: null, trial: null, mover: null } }; for (const q of def.mine || []) p.kept[q] = undefined; this.crowd.guest = g;
    // they do not walk through each other on foot
    this.bump ||= this.everyone.map((m, i) => this.space.mover({ r: .22, get x() { return m.x; }, get z() { return m.z; }, get y0() { return m.y; }, get y1() { return m.y + 1.5; }, W: this, get off() { const W = this.W; return !W.two || W.who.n === i || (W.who === W.first ? W.two.kept : W.first.kept).mover?.scheme !== 'walk' || W.mover?.scheme !== 'walk'; } }));
    const pair = { eyes, i: 0, line: 0x05070a, css: [1, 1], box: [], size: (w, h, d) => { const side = split() === 'side', W = Math.round(w * d), H = Math.round(h * d), gap = Math.max(2, Math.round(2 * d)), vw = side ? (W - gap) >> 1 : W, vh = side ? H : (H - gap) >> 1; pair.side = side; this.lean = side; pair.box = side ? [[0, 0, vw, vh], [W - vw, 0, vw, vh]] : [[0, H - vh, vw, vh], [0, 0, vw, vh]]; pair.css = [vw / d, vh / d]; for (const e of eyes) { e.camera.aspect = vw / vh; e.camera.updateProjectionMatrix(); } return pair.css; }, turn: (i, end) => { this.hand(i ? this.two : this.first); if (i && !end) def.see?.(this); } };
    this.cam.half = p.kept.cam.half = true; R.share(pair); this.as(p, () => { input.scheme('walk'); def.join?.(this); if (!this.mover) this.board(this.feet, true); this.cam.snap(this.me, this.cam.yaw || undefined); }); R.collectMirror(); this.goal();
  }
  // player two goes: everything of theirs is put away
  part() {
    const p = this.two; if (!p) return; this.hand(this.first); for (const t of this.trials || []) t.rival = null; this.as(p, () => { this.trial?.stop(true); this.mover?.leave?.(); this.def.leave?.(this); this.ui.prompt('use', ''); this.ui.hush(); this.ui.way(null); this.ui.other(null); this.ui.clock(null); this.ui.gauge(null); this.ui.lens(null); this.ui.hear?.(null); }); for (const id of [...(this.app.sound.loops?.keys?.() || [])]) if (String(id).endsWith('#2')) this.app.sound.drop(id); p.kept.me.visible = false; p.gone = true; for (const m of this.everyone) m.lods?.[0].m.layers.set(0); this.tasks = this.tasks.filter(k => !(k.on && k.who === p)); this.two = this.crowd.guest = null; this.cam.half = this.lean = false; this.app.sound.side = 0; this.app.ui.other?.(null); this.R.share(null); this.goal();
  }
  // ---- a frame
  step(dt, playing) {
    this.t += dt; const R = this.R; for (let i = this.tasks.length - 1; i >= 0; i--) { const k = this.tasks[i]; if (k.on ? this.as(k.who, () => k.f(dt)) : (k.t -= dt) <= 0) { this.tasks.splice(i, 1); if (!k.on) this.as(k.who, k.f); } }
    this.def.before?.(this, dt); this.turn(dt, playing); const two = this.two; if (two) this.as(two, () => this.turn(dt, playing)); this.def.update?.(this, dt); if (two) { this.as(two, () => this.def.second?.(this, dt)); return this.both(dt, playing); }
    const { me, cam } = this; R.focus = { x: me.x, y: me.y, z: me.z }; me.visible = !this.unseen && !(cam.close < .75 && this.mover === this.feet) && !this.mover.hides; this.crowd.update(dt, R.camera, R.quality.lod); this.look.follow?.(this, dt); this.ui.way(this.waymark(dt, playing)); this.listen(dt);
  }
  listen(dt, b) { const ear = c => ({ x: c.c.position.x, y: c.c.position.y, z: c.c.position.z, yaw: c.yaw }), S = this.app.sound; try { S.update(dt, ear(this.cam), b && ear(b)); } catch (e) { S.fault(e); } }
  // the end of a frame for two: each looks out of their own eyes, and the crowd is made ready for both
  both(dt, playing) {
    const two = this.two, R = this.R; for (const p of [this.first, two]) this.as(p, () => { const { me, cam } = this; R.focus = { x: me.x, y: me.y, z: me.z }; me.visible = !this.unseen && !this.mover.hides; me.lods[0].m.layers.set(cam.close < .75 && this.mover === this.feet ? 2 - p.n : 0); this.look.follow?.(this, dt); this.ui.way(this.waymark(dt, playing)); this.ui.other(playing ? this.mate() : null); });
    this.crowd.update(dt, R.camera, R.quality.lod, R.pair?.eyes[1].camera); this.listen(dt, two.kept.cam);
  }
  // one player's turn: their controls, how they move, their camera, what is in reach of them
  turn(dt, playing) {
    const { input: I, me, cam } = this; if (playing) { if (this.trial && I.pressed('ping')) { I.eat('ping'); this.trial.start(); } const F = this.F = this.mover.update(this.trial?.hold && !this.mover.holds ? 1e-5 : dt, I, cam); this.trial?.update(dt); if (I.pressed('view')) cam.zoom = cam.zoom < .8 ? 1 : cam.zoom < 1.25 ? 1.6 : .62; if (I.set.shake === false) cam.shake = 0; cam.update(dt, F, I.look, I.zoom, I.device === 'keys' ? .5 : I.device === 'touch' ? (I.set.assist !== false ? 1.25 : 0) : 1); I.zoom = 0; const s = this.spots.update(me, this.mover === this.feet || this.mover.scheme === 'swim' ? me.ry : F.ry, this.who.n ? this.def.only : null), solo = I.actions.use?.touch?.context === undefined; this.near = s; if (!solo) this.ui.prompt('use', s ? this.spots.label(s) : this.def.alone?.(this) || ''); /* alone: a word for the button when nothing is in reach (get on, step off) */ if (I.pressed('use')) { if (s) { I.eat('use'); s.use(s, this); this.spots.now = null; } else this.def.use?.(this); } if (I.pressed('ping')) { this.ping = 6; this.sound.play('ui'); if (this.quest?.done) this.goal(); else this.goal(); } if (this.def.lead) this.lead(dt); if (I.pressed('bell')) this.def.bell ? this.def.bell(this) : this.sound.play('bell'); } else if (this.idle && !this.who.n) this.idle(dt);
  }
  // somebody new should not have to know the button for it: the mark comes by itself. A world asks for that in one of two ways, and both end up here:
  //   def.lead: W => seconds                          that long after the last mark went (0: not now)
  //   W.quest.lead(dt, s) in every frame it fits in   once at the start, and again when nothing has been found for s seconds
  lead(dt, s = this.def.lead(this), q = null) {
    if (q) { const was = q.led, n = q.got(), all = q.items.length; if (was !== n) { q.led = n; q.leadT = n === all ? 6 : was === undefined ? n ? 6 : 2.5 : s; } if (this.ping > 0 || this.trial?.on || n === all && !this.def.spot?.(this)) return; if ((q.leadT -= dt) <= 0) { q.leadT = s; this.ping = 9; this.goal(); } return; }
    if (!s || this.trial?.on || this.me.busy || this.ping > 0) { this.lone = 0; return; } if ((this.lone = (this.lone || 0) + dt) >= s) { this.lone = 0; this.ping = 5; this.goal(); } }
  // a mark over the nearest thing still to find, for a few seconds after asking
  waymark(dt, playing) { const run = this.trial?.on && this.trial.gate(this.trial.n); if (this.ping <= 0 && !run || !playing) return null; this.ping -= dt; const q = this.quest, n = run ? { x: run.x, y: run.y, z: run.z, up: this.trial.o.look === 'ring' ? 0 : 2.6 } : q && !q.done ? q.nearest(this.me) : this.def.spot?.(this); if (!n) return null; let it = n.it || n, d = Math.hypot(it.x - this.me.x, it.z - this.me.z); /* a world that knows its paths points along them (play/way.js) */ const via = run ? null : this.def.via?.(this, it); if (via) { it = via; d = via.left; } const at = this.onto(it.x, (it.y ?? this.space.height(it.x, it.z)) + (it.up ?? 1.5), it.z); if (this.input.device === 'touch') { /* never under the round buttons */ const [w, h] = this.dims(), X = this.input.set.lefty ? at.x : w - at.x, top = h > w ? 290 : 190; if (X < 190 && at.y > h - top) at.y = h - top; } const text = this.def.far ? this.def.far(d, it, this) : Math.round(d) + ' m', half = Math.min(150, text.length * 4.6), W0 = this.dims()[0]; /* nor its words over the edge */ at.x = Math.max(half, Math.min(W0 - half, at.x)); return { ...at, text }; }
  // where a place falls on this player's picture, held inside its edges
  onto(px, py, pz) { const v = (this.wv ||= new THREE.Vector3()).set(px, py, pz), c = this.R.camera, [w, h] = this.dims(); v.applyMatrix4(c.matrixWorldInverse); const back = v.z > -.1; if (back) { v.z = -.1 - Math.abs(v.z) * .02; } v.applyMatrix4(c.projectionMatrix); let x = v.x, y = v.y; if (back) { x = Math.sign(x || 1) * 2; y = Math.max(-.4, Math.min(.4, y)); } /* what is behind you is marked at the side, not over your head */ const m = .86, k = Math.max(1, Math.abs(x) / m, Math.abs(y) / .78); x /= k; y /= k; return { x: (x * .5 + .5) * w, y: (.5 - y * .5) * h, out: k > 1 }; }
  // a small number over the other player, once they are some way off
  mate() { const o = (this.who === this.first ? this.two : this.first), m = o.kept.me || this.me, d = Math.hypot(m.x - this.me.x, m.y - this.me.y, m.z - this.me.z); if (d < 9) return null; const q = this.onto(m.x, m.y + 2.1, m.z); return { ...q, text: `${o.n + 1}${d > 30 ? '  ' + Math.round(d) + ' m' : ''}` }; }
  close() { this.part(); this.live = false; this.ui.clock(null); this.def.close?.(this); this.sound.clear(); this.ui.prompt('use', ''); this.ui.hush(); this.ui.way(null); this.ui.hear?.(null); }
}
export const HERO = { body: 'hoodie', legs: 'pants', shoe: 'sneaker', hair: 'short', bag: 'satchel', top: [.08, .46, .42], trim: [.9, .55, .15], pants: [.13, .12, .20], hairc: [.10, .055, .06], skin: [.62, .38, .26] };
// a thread of gold on your clothes, once every stamp is in the passport
const GOLD = { trim: [1, .70, .16] };
// what makes the second player somebody else at a glance. A world can say more with def.guest
const GUEST = { hair: 'curly', top: [.92, .46, .12], trim: [.12, .30, .52], accent: [.16, .42, .74], hairc: [.05, .035, .03], skin: [.36, .20, .13] };
export { wrap, THREE };
