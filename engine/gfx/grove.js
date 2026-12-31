// A wood in few drawing calls. Every tree is on one list; each frame those in view are sorted into near (all their leaves), middle and far,
// and trees of one kind share a call. Same looks as Forest in foliage.js: trees = [{ kind, x, y, z, s, ry, seed, c }]
import { len2 } from '../fast.js';
import * as THREE from 'three';
import { growTree, leafGeo, tints } from './foliage.js';
import { Batch, Caster, Sight } from './batch.js';
const { hypot } = Math;
export class Grove {
  constructor(R, tex, sheet, trees, o = {}) {
    this.R = R; this.T = trees; const n = trees.length, M = this.M = new Float32Array(n * 16), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); trees.forEach((t, i) => { q.setFromEuler(e.set(t.rx || 0, t.ry || 0, 0, 'YXZ')); m.compose(p.set(t.x, t.y, t.z), q, s.setScalar(t.s)).toArray(M, i * 16); }); this.C = tints(trees.map(t => t.c || [1, 1, 1])).array;
    const SW = [.10, 0, 3, .09], SL = [.16, .035, 3, .09], wood = R.surface(tex, { sway: SW, bump: 1.2 }), leaf = R.surface(tex, { cut: sheet, leaf: 1, tint: 1, sway: SL, side: THREE.DoubleSide }), V = new Map(), K = new Map(), cap = o.near ?? 24;
    trees.forEach((t, i) => { const k = t.kind + (t.seed || 0); if (!V.has(k)) V.set(k, { kind: t.kind, seed: t.seed || 0, L: [] }); V.get(k).L.push(i); K.set(t.kind, (K.get(t.kind) || 0) + 1); });
    this.kinds = new Map(); for (const [k, c] of K) { const t = growTree(k, 1, { ...o.kinds?.[k], thin: 2 }); this.kinds.set(k, { wood: new Batch(R, t.g.geometry(), wood, c, { tag: 'trunk far' }), leaf: new Batch(R, leafGeo(t, sheet, o.far ?? .16), leaf, c, { tint: 1, tag: 'leaf far' }) }); }
    this.V = [...V.values()].map(v => { const g = growTree(v.kind, v.seed + 1, o.kinds?.[v.kind]), t = growTree(v.kind, v.seed + 1, { ...o.kinds?.[v.kind], thin: 1 }), c = v.L.length, w1 = t.g.geometry(), mid = leafGeo(g, sheet, o.mid ?? .40), shade = leafGeo(g, sheet, .34, 9, o.gaps ?? .74); return { ...v, far: this.kinds.get(v.kind), nw: new Batch(R, g.g.geometry(), wood, Math.min(c, cap), { tag: 'trunk near' }), nl: new Batch(R, leafGeo(g, sheet, 1), leaf, Math.min(c, cap), { tint: 1, tag: 'leaf near' }), mw: new Batch(R, w1, wood, c, { tag: 'trunk mid' }), ml: new Batch(R, mid, leaf, c, { tint: 1, tag: 'leaf mid' }), cw: new Caster(R, w1, c, { look: { sway: SW } }), cl: new Caster(R, shade, c, { look: { cut: sheet, sway: SL }, dens: .62, side: THREE.DoubleSide }) }; });
    for (const v of this.V) for (const c of [v.cw, v.cl]) { c.begin(); for (const i of v.L) c.put(this.M, i); c.end(); } this.all = [...this.V.flatMap(v => [v.nw, v.nl, v.mw, v.ml]), ...[...this.kinds.values()].flatMap(k => [k.wood, k.leaf])]; this.S = new Sight(); this.at = null; this.d = o.at || [24, 58]; this.sort(R.camera);
  }
  sort(cam) { const T = this.T, l = this.R.quality.lod, a = this.d[0] * l, b = this.d[1] * l; if (!this.X) { this.X = new Float32Array(T.length * 4); this.D = new Float32Array(T.length); for (let i = 0; i < T.length; i++) { const t = T[i]; this.X.set([t.x, t.y + 6 * t.s, t.z, 7.5 * t.s], i * 4); } } const D = this.S.look(cam).sift(this.X, this.D); for (const x of this.all) x.begin(); for (const v of this.V) for (const i of v.L) { const d = D[i]; if (d < 0) continue; if (d < a) { v.nw.put(this.M, i); v.nl.put(this.M, i, this.C); } else if (d < b) { v.mw.put(this.M, i); v.ml.put(this.M, i, this.C); } else { v.far.wood.put(this.M, i); v.far.leaf.put(this.M, i, this.C); } } for (const x of this.all) x.end(); }
  // the near shadow picture only needs the trees round you
  casts(p, reach = 46) { if (this.at && len2(p.x - this.at[0], p.z - this.at[1]) < 2.5) return; this.at = [p.x, p.z]; for (const v of this.V) for (const c of [v.cw, v.cl]) { c.begin(); for (const i of v.L) if (len2(this.T[i].x - p.x, this.T[i].z - p.z) < reach) c.put(this.M, i); c.end(); } }
  update(cam, focus) { this.sort(cam); this.casts(focus || cam.position); }
}
