// Many copies of one shape whose list changes all the time: only those in view are sent to the graphics card, near ones whole and far ones light.
// Shadows keep a list of their own, because what is behind you still throws one.
import { len2 } from '../fast.js';
import * as THREE from 'three';
import { Still, sort } from './still.js';
const { hypot, sqrt, max, min, round } = Math;
export const share = g => { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.boundingSphere = g.boundingSphere; return h; };
export const byte = c => max(0, min(255, round(sqrt(max(0, c) / 2) * 255)));
// one drawing call. o: { tint, mirror }
export class Batch {
  constructor(R, geo, mat, cap, o = {}) { const m = this.mesh = new THREE.InstancedMesh(o.tint ? share(geo) : geo, mat, cap); m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (o.tint) { this.tint = new THREE.InstancedBufferAttribute(new Uint8Array(cap * 4), 4, true); this.tint.setUsage(THREE.DynamicDrawUsage); m.geometry.setAttribute('iTint', this.tint); } R.add(m, { actor: true, mirror: o.mirror }); if (o.tag) m.userData.tag = o.tag; this.n = 0; this.was = -1; this.sum = 0; }
  begin() { this.n = 0; this.sum = 7; }
  // M: all matrices, C: all tints (bytes), i: which one
  put(M, i, C) { if (this.n >= this.mesh.instanceMatrix.count) return; const a = this.mesh.instanceMatrix.array, o = this.n * 16, q = i * 16; for (let k = 0; k < 16; k++) a[o + k] = M[q + k]; if (this.tint) { const t = this.tint.array, e = this.n * 4, c = i * 4; t[e] = C[c]; t[e + 1] = C[c + 1]; t[e + 2] = C[c + 2]; t[e + 3] = C[c + 3]; } this.n++; this.sum = (this.sum * 31 + i + 1) % 1000003; }
  end(moving) { const m = this.mesh; m.count = this.n; m.visible = this.n > 0; if (moving || this.sum !== this.was) { m.instanceMatrix.needsUpdate = true; if (this.tint) this.tint.needsUpdate = true; } this.was = this.sum; }
}
// the shadow of such a shape. o: { actor: redrawn every frame, dens: how solid it is to sky light, look: surface options (sway, cut) }
export class Caster {
  constructor(R, geo, cap, o = {}) { const T = this.mesh = new THREE.InstancedMesh(geo, R.castMaterial(o.look || {}, o.dens ?? 1, o.side ?? THREE.FrontSide), cap); T.frustumCulled = false; T.matrixAutoUpdate = false; this.src = { count: 0, visible: true, parent: null, userData: {}, matrixWorld: new THREE.Matrix4(), updateWorldMatrix() { } }; T.userData.src = this.src; if (o.actor) { R.castActors.add(T); R.actorPairs.push([this.src, T]); } else R.castStatic.add(T); this.n = 0; this.actor = o.actor; }
  begin() { this.n = 0; }
  put(M, i) { if (this.n >= this.mesh.instanceMatrix.count) return; const a = this.mesh.instanceMatrix.array, o = this.n++ * 16, q = i * 16; for (let k = 0; k < 16; k++) a[o + k] = M[q + k]; }
  end() { this.src.count = this.mesh.count = this.n; this.src.visible = this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; }
}
// a shape that only throws shadows: plain blocks in place of a house with all its mouldings
export function castOnly(R, geo) { const big = geo.index?.count > 1200; if (big) sort(R, geo, { fine: R.quality.fine }); const T = new (big ? Still : THREE.Mesh)(geo, R.castMaterial({}, 1, THREE.FrontSide, false)); T.matrixAutoUpdate = false; T.userData.src = { userData: {}, visible: true }; T.userData.tag = 'blocks'; R.castStatic.add(T); return T; }
// what the camera can see, sideways only, so that the same answer holds for its picture in the water
const SIDES = [0, 1, 5];
export class Sight {
  constructor() { this.f = new THREE.Frustum(); this.m = new THREE.Matrix4(); }
  look(c) { this.x = c.position.x; this.y = c.position.y; this.z = c.position.z; c.updateMatrixWorld(); this.f.setFromProjectionMatrix(this.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const L = this.L ||= new Float64Array(12); for (let i = 0; i < 3; i++) { const p = this.f.planes[SIDES[i]]; L[i * 4] = p.normal.x; L[i * 4 + 1] = p.normal.y; L[i * 4 + 2] = p.normal.z; L[i * 4 + 3] = p.constant; } return this; }
  // the same for a whole list at once, without making a number for each. X: x, y, z and how large, one after another; D: how far each is, or -1
  sift(X, D) { const L = this.L, a = L[0], b = L[1], c = L[2], d = L[3], e = L[4], f = L[5], g = L[6], h = L[7], i = L[8], j = L[9], k = L[10], l = L[11], u = this.x, v = this.z; for (let n = 0, o = 0; o < X.length; n++, o += 4) { const x = X[o], y = X[o + 1], z = X[o + 2], r = -X[o + 3]; D[n] = a * x + b * y + c * z + d < r || e * x + f * y + g * z + h < r || i * x + j * y + k * z + l < r ? -1 : sqrt((x - u) * (x - u) + (z - v) * (z - v)); } return D; }
  // how far away, or -1 when out of view
  far(x, y, z, r) { const P = this.f.planes; for (const i of [0, 1, 5]) { const p = P[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return -1; } return len2(x - this.x, z - this.z); }
}
