// Everything of one surface that never moves, drawn in one call. The shape is sorted into small cells of the ground; each frame only the cells in view are asked for, nearest first,
// and on a phone a cell further off is drawn from a shorter list of the same corners, in which what is smaller than a dot or two of the picture has been drawn together.
//   new Still(geometry, material, { cells: [x, z], fine: [.04, .12, .36] })      cells: no cell may be larger than this; fine: sizes in metres that are drawn together, one list for each
// A Still is a Mesh like any other for everything else: visible, renderOrder, material, a parent.
import * as THREE from 'three';
import { sorted, coarser, rest } from './cells.js';
let NOW = null, crew = null, ID = 0; const JOBS = new Map(), shapeOf = g => { const N = g.attributes.normal; return { P: g.attributes.position.array, N: N?.array, ns: N?.itemSize || 3, I: g.index.array, C: g.attributes.aCol?.array }; };
const put = (g, r) => { if (g.userData.early) g.dispose(); g.setIndex(new THREE.BufferAttribute(r.index, 1)); g.userData.sorted = r.table; };
function* here(g, o) { const r = yield* sorted(shapeOf(g), o); put(g, r); }
// a second thread for it, if the browser gives one. Some frames refuse a thread from a file but allow one from a line of text that asks for the same file, so that is tried next. If neither
// will start, or one stops, what it had is done here
let way = 0, proved = false; function hire() {
  proved = false; const at = new URL('./cells-worker.js', import.meta.url).href; try { crew = new Worker(way ? URL.createObjectURL(new Blob([`import ${JSON.stringify(at)};`], { type: 'text/javascript' })) : at, { type: 'module' }); } catch { return lost(); }
  const w = crew; w.onmessage = e => { proved = true; const j = JOBS.get(e.data.id); if (!j) return; JOBS.delete(e.data.id); if (e.data.bad) j.bad = true; else j.got = e.data; }; w.onerror = e => { e.preventDefault?.(); if (w === crew) lost(); }; w.onmessageerror = w.onerror; for (const [id, j] of JOBS) send(id, j); return crew;
}
function lost() { try { crew?.terminate?.(); } catch { } crew = false; if (!proved && !way++) return hire(); for (const j of JOBS.values()) j.bad = true; JOBS.clear(); return crew; }
const send = (id, j) => { j.t = performance.now(); crew.postMessage({ id, shape: shapeOf(j.g), o: j.o }); };
const hands = () => crew !== null ? crew : typeof Worker !== 'function' || (globalThis.navigator?.hardwareConcurrency || 4) < 3 ? crew = false : hire();
// sort a shape. While a world opens it goes to the other thread, or is done a slice at a time with the other work that was put off; at any other time it is done at once
export function sort(R, g, o) {
  if (R.soon && hands()) { const j = { g, o, t: 0 }, id = ++ID; JOBS.set(id, j); send(id, j); R.soon.push((function* () { while (!j.got && !j.bad) { if (performance.now() - j.t > (proved ? 9000 : 2500)) { lost(); if (!j.bad && !crew) break; } yield 'wait'; } if (j.got) put(g, j.got); else yield* here(g, o); })()); return; }
  const job = here(g, o); if (R.later) R.later.push(job); else for (const _ of job) void _;
}
export { rest };
// the same shape with fewer triangles: corners closer than size are drawn together. Shares its corners with the first; null when it would not be worth it
export function thinner(g, size) {
  const q = shapeOf(g), I = q.I, job = coarser(q.P, q.N, q.ns, I, [size], q.C); let r; while (!(r = job.next()).done); const [[L], S, [Z]] = r.value; let n = 0, a = 0, b = 0; for (let t = 0; t < I.length / 3; t++) { a += S[t]; if (Z[t] > 0) { n += 3; b += Z[t]; } } if (n > I.length * .72 || b < a * .8) return null;
  const out = new I.constructor(n); let w = 0; for (let i = 0; i < I.length; i++) if (Z[i / 3 | 0] > 0) out[w++] = L[i]; const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(out, 1)); h.boundingSphere = g.boundingSphere; return h;
}
// a still mesh of many copies draws its shorter lists when even its nearest copy is far enough off
// roams: the copies move about, so how near the nearest is has to be looked at each time
export function relist(mesh, fine, roams) {
  const g = mesh.geometry; if (!g.userData.lists) { const I = g.index.array, L = [[0, I.length]], all = [I]; let n = I.length, now = g; for (const c of fine) { const h = thinner(g, c); if (h && h.index.count < now.index.count * .8) { L.push([n, h.index.count]); all.push(h.index.array); n += h.index.count; now = h; } else L.push(L.at(-1)); } if (n === I.length) return g.userData.lists = null; const out = new I.constructor(n); let w = 0; for (const a of all) { out.set(a, w); w += a.length; } g.setIndex(new THREE.BufferAttribute(out, 1)); g.userData.lists = { L, fine }; g.drawRange.count = I.length; }
  if (roams) mesh.userData.roams = true; mesh.onBeforeRender = short; return g.userData.lists;
}
const C0 = new THREE.Vector3(); function short(r, scene, cam, g) {
  const q = g.userData.lists, S = this.userData.roams ? null : this.boundingSphere, H = (r.getRenderTarget()?.height || r.domElement.height) * .5 * cam.projectionMatrix.elements[5], flat = cam.isOrthographicCamera; let k = 0; if (S) { const px = flat ? H : H / Math.max(.5, C0.copy(S.center).applyMatrix4(this.matrixWorld).distanceTo(E.setFromMatrixPosition(cam.matrixWorld)) - S.radius * this.matrixWorld.getMaxScaleOnAxis()), big = this.userData.big ||= largest(this); frame = -1; while (k < q.fine.length && q.fine[k] * big * px < (flat ? 1.1 : Still.dots)) k++; } else if (this.userData.roams && !flat) { const A = this.instanceMatrix.array, e = E.setFromMatrixPosition(cam.matrixWorld), o = this.matrixWorld.elements; let near = 1e9, big = 0; for (let i = 0; i < this.count * 16; i += 16) { const w = A[i] * A[i] + A[i + 1] * A[i + 1] + A[i + 2] * A[i + 2]; if (!w) continue; if (w > big) big = w; const d = (A[i + 12] + o[12] - e.x) ** 2 + (A[i + 13] + o[13] - e.y) ** 2 + (A[i + 14] + o[14] - e.z) ** 2; if (d < near) near = d; } const px = H / Math.max(.5, Math.sqrt(near) - (g.boundingSphere?.radius || 1)) * Math.sqrt(big); while (k < q.fine.length && q.fine[k] * px < Still.dots) k++; } else if (flat) while (k < q.fine.length && q.fine[k] * H < .7) k++;
  g.drawRange.start = q.L[k][0]; g.drawRange.count = q.L[k][1];
}
const largest = m => { const a = m.instanceMatrix.array; let s = 0; for (let i = 0; i < m.count * 16; i += 16) s = Math.max(s, Math.hypot(a[i], a[i + 1], a[i + 2])); return s || 1; };
// ---- what is in view: six planes, worked out once for each time the scene is drawn
const PL = new Float64Array(24), EYES = new WeakMap(), M = new THREE.Matrix4(), W = new THREE.Matrix4(), E = new THREE.Vector3(); let frame = -1, eye = null, plain = false;
const planes = (m, PL_ = PL) => { const e = m.elements; for (let i = 0; i < 6; i++) { const r = i >> 1, s = i & 1 ? -1 : 1, x = e[3] + s * e[r], y = e[7] + s * e[4 + r], z = e[11] + s * e[8 + r], w = e[15] + s * e[12 + r], l = 1 / Math.sqrt(x * x + y * y + z * z); PL_[i * 4] = x * l; PL_[i * 4 + 1] = y * l; PL_[i * 4 + 2] = z * l; PL_[i * 4 + 3] = w * l; } };
const seen = (PL, B, o) => { for (let i = 0; i < 24; i += 4) { const x = PL[i], y = PL[i + 1], z = PL[i + 2]; if (x * B[x > 0 ? o + 3 : o] + y * B[y > 0 ? o + 4 : o + 1] + z * B[z > 0 ? o + 5 : o + 2] + PL[i + 3] < 0) return false; } return true; };
const isOne = e => e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[12] && !e[13] && !e[14] && !e[1] && !e[4];
export class Still extends THREE.Mesh {
  constructor(g, m) { super(g, m); this.still = null; this.shown = 0; this.only = null; this.reach = 0; /* metres beyond which a cell is not drawn at all; 0: no end */ this.coarse = 1; /* over 1: the shorter lists are taken from nearer by */ }
  // the table is ready a little after the shape is
  arm() { const c = this.still = this.geometry.userData.sorted || null; if (!c) return false; this.starts = new Int32Array(c.n); this.counts = new Int32Array(c.n); this.far = new Float32Array(c.n); return true; }
  // cells inside the view of a camera and how long each is, for a shadow that is drawn a part at a time
  inView(PV) { M.copy(PV); frame = -1; if (!isOne(this.matrixWorld.elements)) M.multiply(this.matrixWorld); planes(M); const c = this.still, L = []; for (let i = 0; i < c.n; i++) if (seen(PL, c.box, i * 6)) L.push([i, c.num[i * c.K]]); return L; }
  onBeforeRender(r, scene, cam) {
    if (!this.still && !this.arm()) { this.geometry.userData.early = true; return; } const c = this.still, id = r.info.render.frame, one = isOne(this.matrixWorld.elements), g = this.geometry; if (frame !== id || eye !== cam || !one || !plain) { M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); E.setFromMatrixPosition(cam.matrixWorld); if (!one) { M.multiply(this.matrixWorld); E.applyMatrix4(W.copy(this.matrixWorld).invert()); } planes(M); frame = id; eye = cam; plain = one; }
    const F = this.far, B = c.box, K = c.K, flat = cam.isOrthographicCamera, H = (r.getRenderTarget()?.height || r.domElement.height) * .5 * cam.projectionMatrix.elements[5], need = flat ? 1.5 : Still.dots * this.coarse, x = E.x, y = E.y, z = E.z, far = flat ? 0 : this.reach * this.reach, S = this.starts, N = this.counts, only = this.only; let n = 0, sum = 0, end = -1, last = 9;
    for (let i = 0; i < c.n; i++) {
      const o = i * 6; if (only ? !only.includes(i) : !seen(PL, B, o)) { end = -1; continue; } let k = 0, d = 1; if (flat) { while (k < K - 1 && c.fine[k] * H < need) k++; } else { const u = Math.max(B[o] - x, 0, x - B[o + 3]), v = Math.max(B[o + 1] - y, 0, y - B[o + 4]), w = Math.max(B[o + 2] - z, 0, z - B[o + 5]); d = u * u + v * v + w * w; if (far && d > far) { end = -1; continue; } const px = H / Math.sqrt(d + .01); while (k < K - 1 && c.fine[k] * px < need) k++; }
      const m = c.num[i * K + k], at = c.at[i * K + k]; if (!m) continue; sum += m; if (at === end && (k > 1 || last > 1 || flat)) { N[n - 1] += m; if (d < F[n - 1]) F[n - 1] = d; } else { S[n] = at * c.bytes; N[n] = m; F[n++] = d; } end = at + m; last = k; }
    // nearest first, so that what is behind is not painted for nothing
    if (!flat) for (let q = 1; q < n; q++) { const f = F[q], a = S[q], m = N[q]; let p = q - 1; if (F[p] <= f) continue; while (p >= 0 && F[p] > f) { F[p + 1] = F[p]; S[p + 1] = S[p]; N[p + 1] = N[p]; p--; } F[p + 1] = f; S[p + 1] = a; N[p + 1] = m; }
    this.shown = n; g.drawRange.start = n ? 0 : g.index.count + 3; g.drawRange.count = n ? Math.min(sum, g.index.count) : 0; NOW = n ? this : null; /* (nothing in view: a stretch past the end, so that no call is made at all, and nothing is left waiting for the next thing drawn) */
  }
}
Still.dots = 1;
// what a camera sees, as Pack asks for it
export function aimed(cam) { let v = EYES.get(cam); if (!v) EYES.set(cam, v = { PL: new Float64Array(24), over: null }); planes(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), v.PL); return v; }
// ---- many copies of one shape, in one call: the copies in cells that are in view are moved to the front of the list, and the list is sent again only when other cells come into view.
//   cells: { n, at, num, box } as above, counted in copies; mats: all the matrices in that order; tint: four bytes for each; level: Int8Array with the level each cell is drawn at, mine: this one's
const TOP = new Float32Array(6);
export class Pack extends THREE.InstancedMesh {
  constructor(g, m, cells, mats, tint, level, mine) { super(g, m, 0); const n = mats.length / 16; this.cells = cells; this.mats = mats; this.level = level; this.mine = mine; this.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(mats.length), 16); this.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.tint = tint; if (tint) { this.tints = new THREE.InstancedBufferAttribute(new Uint8Array(n * 4), 4, true); this.tints.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iTint', this.tints); } this.was = new Uint8Array(cells.n); this.frustumCulled = false; this.on = true; this.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.fill(null); }
  // V: what may be seen, one for each camera (over: mirrored in water at half this height); null: everything
  fill(V) {
    const c = this.cells, B = c.box, was = this.was, L = this.level; let same = true, n = 0; for (let i = 0; i < c.n; i++) { let v = !L || L[i] === this.mine ? 1 : 0; if (v && V) { v = 0; for (let q = 0; q < V.length && !v; q++) { const e = V[q], o = i * 6; if (e.over === null) v = seen(e.PL, B, o) ? 1 : 0; else { TOP[0] = B[o]; TOP[1] = e.over - B[o + 4]; TOP[2] = B[o + 2]; TOP[3] = B[o + 3]; TOP[4] = e.over - B[o + 1]; TOP[5] = B[o + 5]; v = seen(e.PL, TOP, 0) ? 1 : 0; } } } if (was[i] !== v) { was[i] = v; same = false; } if (v) n += c.num[i]; }
    this.visible = this.on && n > 0; if (same) return; const A = this.instanceMatrix.array, M = this.mats, T = this.tint, U = this.tints?.array; let w = 0; for (let i = 0; i < c.n; i++) { if (!was[i]) continue; const a = c.at[i], b = a + c.num[i]; for (let q = a * 16; q < b * 16; q++) A[w++] = M[q]; if (T) for (let q = a * 4, e = w / 4 - (b - a) * 4; q < b * 4; q++) U[e++] = T[q]; }
    this.count = n; const up = (a, k) => { a.clearUpdateRanges(); a.addUpdateRange(0, k); a.needsUpdate = true; }; if (n) { up(this.instanceMatrix, n * 16); if (T) up(this.tints, n * 4); }
  }
}
// the picture card draws many stretches of one list in a single call where it can; where it cannot, one after another
export function listen(gl) {
  if (gl.stillOn) return; gl.stillOn = true; const draw = gl.drawElements, x = gl.getExtension('WEBGL_multi_draw'); gl.drawElements = function (mode, n, type, at) { const s = NOW; if (!s) return draw.call(gl, mode, n, type, at); NOW = null; if (!s.shown) return; if (x) x.multiDrawElementsWEBGL(mode, s.counts, 0, type, s.starts, 0, s.shown); else for (let i = 0; i < s.shown; i++) draw.call(gl, mode, s.counts[i], type, s.starts[i]); };
}
// the two together: a mesh for a shape that never moves
export const still = (R, g, m, fine) => { if (!(g.index?.count > 1200)) return new THREE.Mesh(g, m); sort(R, g, { fine: m.userData.o?.cut || !R.quality.fine ? null : fine || R.quality.fine }); return new Still(g, m); };
