// A world while it is open: its picture, its people, its solid things, and you.
// A world file (worlds/<name>/index.js) gives a "def"; docs/NEW-WORLD.md goes through what can be in one.
import * as THREE from 'three';
import { Geo, useSurfaces, chunk } from './gfx/geo.js';
import { surfaceTextures, leafSheet } from './gfx/textures.js';
import { makeSky } from './gfx/sky.js';
import { bakeSkyVis } from './gfx/skyvis.js';
import { Crowd } from './gfx/people.js';
import { Space } from './play/space.js';
import { Follow, wrap } from './play/camera.js';
import { Walk } from './play/move.js';
import { Spots } from './play/life.js';

export class World {
  constructor(app, def) { this.app = app; this.def = def; this.id = def.id; this.R = app.R; this.input = app.input; this.ui = app.ui; this.sound = app.sound; this.t = 0; this.tasks = []; this.live = true; this.ping = 0; this.mats = new Map(); }
  // build everything, a slice at a time. Yields [how far, words]
  *open() {
    const { R, def } = this, look = def.look(R); this.look = look; R.begin(look); R.mirror(null); const root = this.root = R.root = new THREE.Group(); R.scene.add(root); yield [.03, 'Mixing the colours'];
    useSurfaces(def.surfaces); this.tex = surfaceTextures(R, R.quality.tex); yield [.10]; if (def.leaves) this.sheet = leafSheet(R, def.leaves, R.quality.tex > 256 ? 1024 : 512); yield [.14]; if (look.sky) for (const _ of makeSky(R, look.sky)) { void _; yield [.16, 'Painting the sky']; }
    this.map = def.map || null; this.space = new Space({ height: this.map?.height, bounds: def.bounds, kind: def.ground }); this.spots = new Spots(this); this.crowd = new Crowd(R, this.tex, def.people || 8, def.crowd || {}); const g = def.build(this); let r, f = .18; while (!(r = g.next()).done) { f += (.86 - f) * .10; yield [f, r.value]; } this.state = r.value || {};
    this.hero ||= {}; const at = def.start; if (!this.me) this.me = this.crowd.person({ hero: 1, ...HERO, ...def.hero, at: { x: at[0], z: at[1], ry: at[2] || 0, y: at[3] ?? this.space.floor(at[0], at[1]) } }); this.me.self = true; this.feet ||= new Walk(this.me, this, def.walk); this.cam = new Follow(R.camera, this.space, {}); this.board(def.first?.(this) || this.feet, true); this.cam.snap(this.me, at[4]);
    yield [.88, 'Letting the light in']; const W = { root, map: this.map }; if (this.map) R.setMap(W); R.makeShadows(W); this.crowd.update(.016, R.camera); R.collectMirror(); const env = def.env || [at[0], 3, at[1]]; R.captureEnv(env, look.env); yield [.92]; if (this.map && look.sky) { for (const _ of bakeSkyVis(R, W)) { void _; yield [.95]; } R.captureEnv(env, look.env); } def.ready?.(this); yield [.98, 'Opening the gate'];
    this.sound.clear(); def.sounds?.(this); this.goal();
  }
  // ---- building helpers
  mat(o = {}) { const k = JSON.stringify(o, (n, v) => v?.isTexture || v?.isMaterial ? v.uuid || v.id : v?.value?.isTexture ? 'v' : v); let m = this.mats.get(k); if (!m) this.mats.set(k, m = this.R.surface(this.tex, o)); return m; }
  // put a Geo in the world. o: surface options, plus cast, dens, ground, actor, cells: [w, d] to split a big one so that parts out of sight cost nothing
  add(g, o = {}) { const { cast = true, dens, ground, actor, cells, mirror, parent, auto, ...s } = o, m = s.material || this.mat(s), geo = g instanceof Geo ? g.geometry() : g, L = cells ? chunk(geo, cells) : [geo], out = L.map(q => this.R.add(new THREE.Mesh(q, m), { cast, dens, ground, actor, mirror, parent, auto })); return cells ? out : out[0]; }
  group(parent) { const g = new THREE.Group(); (parent || this.root).add(g); return g; }
  // ---- getting about
  board(mover, quiet) { const old = this.mover; old?.leave?.(); this.mover = mover; mover.enter?.(); if (this.trial?.on && !this.trial.moving && !this.trial.o.foot && mover === this.feet) this.trial.stop(); this.cam.set({ ...mover.camera, ...(this.def.camera?.[mover.scheme] || {}) }); if (this.input.name !== mover.scheme) this.input.scheme(mover.scheme); if (!quiet) this.sound.play('whoosh', { k: .5 }); this.onBoard?.(mover, old); }
  off(x, z, ry) { const m = this.me; m.x = x; m.z = z; m.y = this.space.floor(x, z, m.y + .6); if (ry !== undefined) m.ry = ry; m.pivot = 0; m.lean = 0; this.board(this.feet); }
  // after s seconds, or every frame until f returns true
  after(s, f) { this.tasks.push({ t: s, f }); }
  each(f) { this.tasks.push({ t: 0, f, on: true }); }
  // things that happen while moving
  on(what, a) {
    const S = this.sound, I = this.input; if (what === 'step') { S.step(a.kind, a.k); this.def.step?.(this, a); } else if (what === 'jump') S.play('jump'); else if (what === 'land') { if (a > 2.5) { S.play('land', { k: Math.min(1.2, a / 6) }); I.rumble(Math.min(.7, a * .06), .2, 70); if (a > 7) this.cam.shake = Math.min(.7, a * .05); } } else if (what === 'bump') { S.play('bump', { k: Math.min(1, a / 8) }); } else if (what === 'horn') S.play('horn', a); this.def.on?.(this, what, a);
  }
  goal() { const q = this.quest; if (q) this.ui.goal(q.got(), q.items.length, q.text()); }
  // ---- a frame
  step(dt, playing) {
    this.t += dt; const { R, input: I, me, cam } = this; for (let i = this.tasks.length - 1; i >= 0; i--) { const k = this.tasks[i]; if (k.on ? k.f(dt) : (k.t -= dt) <= 0) { this.tasks.splice(i, 1); if (!k.on) k.f(); } }
    this.def.before?.(this, dt); if (playing) { if (this.trial && I.pressed('ping')) { I.eat('ping'); this.trial.start(); } const F = this.F = this.mover.update(this.trial?.hold && !this.mover.holds ? 1e-5 : dt, I, cam); this.trial?.update(dt); if (I.pressed('view')) cam.zoom = cam.zoom < .8 ? 1 : cam.zoom < 1.25 ? 1.6 : .62; if (I.set.shake === false) cam.shake = 0; cam.update(dt, F, I.look, I.zoom, I.device === 'keys' ? .5 : I.device === 'touch' ? (I.set.assist !== false ? 1.25 : 0) : 1); I.zoom = 0; const s = this.spots.update(me, this.mover === this.feet || this.mover.scheme === 'swim' ? me.ry : F.ry), solo = I.actions.use?.touch?.context === undefined; this.near = s; if (!solo) this.ui.prompt('use', s ? this.spots.label(s) : ''); if (I.pressed('use')) { if (s) { I.eat('use'); s.use(s, this); this.spots.now = null; } else this.def.use?.(this); } if (I.pressed('ping')) { this.ping = 6; this.sound.play('ui'); if (this.quest?.done) this.goal(); else this.goal(); } if (I.pressed('bell')) this.def.bell ? this.def.bell(this) : this.sound.play('bell'); } else if (this.idle) this.idle(dt);
    this.def.update?.(this, dt); R.focus = { x: me.x, y: me.y, z: me.z }; me.visible = !(cam.close < .75 && this.mover === this.feet) && !this.mover.hides; this.crowd.update(dt, R.camera, R.quality.lod); this.look.follow?.(this, dt); this.ui.way(this.waymark(dt, playing)); try { this.sound.update(dt, { x: R.camera.position.x, y: R.camera.position.y, z: R.camera.position.z, yaw: cam.yaw }); } catch (e) { this.sound.fault(e); }
  }
  // a mark over the nearest thing still to find, for a few seconds after asking
  waymark(dt, playing) { const run = this.trial?.on && this.trial.gate(this.trial.n); if (this.ping <= 0 && !run || !playing) return null; this.ping -= dt; const q = this.quest, n = run ? { x: run.x, y: run.y, z: run.z, up: this.trial.o.look === 'ring' ? 0 : 2.6 } : q && !q.done ? q.nearest(this.me) : this.def.spot?.(this); if (!n) return null; const it = n.it || n, v = (this.wv ||= new THREE.Vector3()).set(it.x, (it.y ?? this.space.height(it.x, it.z)) + (it.up ?? 1.5), it.z), c = this.R.camera, w = innerWidth, h = innerHeight; v.applyMatrix4(c.matrixWorldInverse); const back = v.z > -.1; if (back) { v.z = -.1 - Math.abs(v.z) * .02; } v.applyMatrix4(c.projectionMatrix); let x = v.x, y = v.y; if (back) { x = Math.sign(x || 1) * 2; } const m = .86, k = Math.max(1, Math.abs(x) / m, Math.abs(y) / .78); x /= k; y /= k; const d = Math.hypot(it.x - this.me.x, it.z - this.me.z); return { x: (x * .5 + .5) * w, y: (.5 - y * .5) * h, text: this.def.far ? this.def.far(d) : Math.round(d) + ' m' }; }
  close() { this.live = false; this.ui.clock(null); this.def.close?.(this); this.sound.clear(); this.ui.prompt('use', ''); this.ui.hush(); this.ui.way(null); }
}
export const HERO = { body: 'hoodie', legs: 'pants', shoe: 'sneaker', hair: 'short', bag: 'satchel', top: [.08, .46, .42], trim: [.9, .55, .15], pants: [.13, .12, .20], hairc: [.10, .055, .06], skin: [.62, .38, .26] };
export { wrap, THREE };
