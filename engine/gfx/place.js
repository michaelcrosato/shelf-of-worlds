// Somewhere else in the same world. A world that has a second chapter far from the first keeps both as places: each has its own things, shadows, solid shapes, prompts, ground and light, and only
// one of them is there at a time. What is away costs nothing: it is not drawn, throws no shadow and is not asked. People belong to the world and come along.
//
//   const home = new Place(W), away = new Place(W, { map, space, sh: { at: [x, y, z], far: 110 } });
//   away.make(() => { ... W.add(...) ... });      // whatever is added inside belongs to the other place, though it is not there yet
//   away.go();                                    // the other one goes, this one comes
//   away.free();                                  // everything of it is given back (go home first)
//
// place.w holds what else of W belongs to it (quest, paths, holds ...): put it there before going. place.u: values for R.U while one is there (uVis, uBounce)
import * as THREE from 'three';
const OF_R = ['fx', 'castStatic', 'castActors', 'actorPairs', 'packs'];
export class Place {
  constructor(W, o) {
    const R = W.R; this.W = W; this.o = o || {}; this.w = {}; this.u = {}; this.r = {}; const S = W.space;
    if (!o) { this.root = W.root; for (const k of OF_R) this.r[k] = R[k]; this.s = pick(S); this.spots = W.spots.list; this.map = W.map; this.there = true; W.place = this; const C = W.crowd.group;
      if (C.parent !== R.scene) R.scene.add(C); /* people belong to no place */ return; }
    this.root = new THREE.Group(); this.root.matrixAutoUpdate = false; this.root.visible = false; R.scene.add(this.root); const flat = () => { const s = new THREE.Scene(); s.matrixAutoUpdate = false; return s; };
      this.r = { fx: new THREE.Group(), castStatic: flat(), castActors: flat(), actorPairs: [], packs: [] }; this.map = o.map; this.spots = []; const q = o.space;
      this.s = { height: q.height, bounds: q.bounds, kind: q.kind || (() => 'stone'), grid: new Map(), movers: S.movers.filter(m => m.W), out: [], count: 0 }; this.there = false;
  }
  // build something of it while the other place is on
  make(f) { return this.with(() => f()); }
  with(f) { if (this.there) return f(); const R = this.W.R, W = this.W, was = W.place, k = { root: W.root, r: R.root }; was.hold(); this.lay(); W.root = R.root = this.root; try { return f(); } finally { this.hold(); was.lay();
    W.root = k.root; R.root = k.r; } }
  // a generator, run a piece at a time in the same way
  *grow(g) { let r; while (!(r = this.with(() => g.next())).done) yield r.value; return r.value; }
  hold() { const R = this.W.R, W = this.W; for (const k of OF_R) this.r[k] = R[k]; this.s = pick(W.space); this.spots = W.spots.list; }
  lay() { const R = this.W.R, W = this.W; for (const k of OF_R) R[k] = this.r[k]; Object.assign(W.space, this.s); W.spots.list = this.spots; }
  go() {
    const W = this.W, R = W.R, was = W.place; if (was === this) return; was.hold(); was.there = false; was.root.visible = false; R.scene.remove(was.r.fx); for (const k in this.w) { was.w[k] = W[k]; } was.U = {};
      for (const k of ['uVis', 'uBounce', 'uGround', 'uEnv', 'uEnvOn']) was.U[k] = R.U[k].value; was.env = R.env;
    // people, and the shadows they throw, come along
    const C = W.crowd.group, mine = was.r.actorPairs.filter(p => p[0].parent === C); was.r.actorPairs = was.r.actorPairs.filter(p => p[0].parent !== C); for (const p of mine) { this.r.castActors.add(p[1]);
      this.r.actorPairs.push(p); }
    this.lay(); W.place = this; this.there = true; W.root = R.root = this.root; this.root.visible = true; R.scene.add(this.r.fx); for (const k in this.w) W[k] = this.w[k]; W.map = this.map; const U = R.U, m = this.map;
      if (m) U.uMap.value.set(m.org[0], m.org[1], 1 / m.size[0], 1 / m.size[1]); for (const k in this.u) U[k].value = this.u[k]; if (this.U) for (const k in this.U) if (!(k in this.u)) U[k].value = this.U[k];
      if (m?.ground) U.uGround.value = m.ground; R.env = this.env || { none: 1 }; /* (the picture of the surroundings that is up now belongs to the other place: it is not to be thrown away) */
    W.spots.now = null; this.shade(...(this.o.sh ? [this.o.sh.at, this.o.sh.far] : [])); R.collectMirror(); W.goal();
  }
  // the picture of all still shadows, over another middle
  shade(at, far) { const s = this.W.R.sh; if (!s) return; this.sh ||= {}; if (at) { this.sh = { at, far }; } else if (!this.sh.at) this.sh = this.first ||= HOME.get(s) || { at: [s.c.x, s.c.y, s.c.z], far: s.far };
    if (!HOME.has(s)) HOME.set(s, { at: [s.c.x, s.c.y, s.c.z], far: s.far }); s.c.set(...this.sh.at); s.far = this.sh.far; this.W.R.drawShadow(1, s.c, s.far); this.W.R.shadowDirty = true; }
  free() {
    if (this.there) return; const R = this.W.R, kill = o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (m.userData?.own) m.dispose(); o.dispose?.(); };
      this.root.traverse(o => { if (o !== this.root) kill(o); }); this.r.fx.traverse(o => { if (o !== this.r.fx) { o.geometry?.dispose(); if (o.material) o.material.dispose(); } });
      for (const c of [this.r.castStatic, this.r.castActors]) { c.traverse(o => { if (o !== c) kill(o); }); c.clear(); } this.root.removeFromParent(); this.root.clear(); this.r.fx.clear();
      this.r.actorPairs.length = this.r.packs.length = 0; void R;
  }
}
const HOME = new WeakMap(), pick = S => ({ height: S.height, bounds: S.bounds, kind: S.kind, grid: S.grid, movers: S.movers, out: S.out, count: S.count });
