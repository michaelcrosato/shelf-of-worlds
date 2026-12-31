// Trees, hedges, flowers and grass that move in the wind. Trees are grown by a few rules, then many share one shape.
import * as THREE from 'three';
import { Pack, thinner } from './still.js';
import { kept, keep } from './atlas.js';
import { Geo, random, LAYER } from './geo.js';
import { COMMON, SUN, GRID } from './glsl.js';
const { sin, cos, PI, max, min, abs, hypot } = Math;

// kinds: elm, oak, willow, pine, birch, cherry. -> { wood: Geo, cards: [...] }
// o.thin: the same tree with a lighter trunk for further off: 1 without its twigs, 2 with only half its limbs
const KINDS = {
  elm: { h: 13, trunk: .34, fork: .30, limbs: 5, up: .82, crown: [4.6, 4.2, 4.6], cy: 8.6, sheet: 0, n: 330, size: 1.75, col: [1, 1, 1] },
  oak: { h: 11, trunk: .42, fork: .26, limbs: 6, up: .50, crown: [5.4, 3.7, 5.4], cy: 7.2, sheet: 0, n: 340, size: 1.75, col: [.86, .92, .80] },
  birch: { h: 11, trunk: .17, fork: .42, limbs: 6, up: 1.0, crown: [2.5, 4.4, 2.5], cy: 7.4, sheet: 0, n: 210, size: 1.3, col: [1.16, 1.12, .85] },
  cherry: { h: 6.5, trunk: .24, fork: .28, limbs: 6, up: .45, crown: [3.4, 2.1, 3.4], cy: 4.4, sheet: 0, n: 170, size: 1.5, col: [1, 1, 1] },
  willow: { h: 10, trunk: .46, fork: .30, limbs: 7, up: .75, crown: [4.6, 3.0, 4.6], cy: 7.0, sheet: 1, n: 190, size: 2.6, col: [1, 1, 1], hang: 1 },
  small: { h: 7, trunk: .13, fork: .36, limbs: 5, up: .9, crown: [2.1, 2.3, 2.1], cy: 4.9, sheet: 0, n: 150, size: 1.2, col: [1.05, 1.08, .9] },
  pine: { h: 12, trunk: .26, pine: 1, sheet: 2, n: 0, size: 2.2, col: [1, 1, 1] }
};
export function growTree(kind, seed, o = {}) {
  const K = { ...KINDS[kind], ...o }, R = random(seed * 7919 + 13), g = new Geo(seed), cards = [], C = [0, K.cy, 0], tips = [], bark = o.bark || 'bark';
  g.set({ l: bark, c: kind === 'birch' ? [1.5, 1.5, 1.45] : kind === 'cherry' ? [.75, .55, .5] : [.92, .90, .88], r: 0, u: .45 });
  let i0 = 0; const branch = (p, d, len, r0, r1, n, sag, depth) => { // a bent tube; returns its end
    const pts = [p.slice()], q = p.slice(), v = d.slice(); for (let i = 0; i < n; i++) { const k = .16 + .1 * depth; v[0] += R(-k, k); v[1] += R(-k, k) * .6 + sag / n; v[2] += R(-k, k); const l = hypot(...v); for (let e = 0; e < 3; e++) { v[e] /= l; q[e] += v[e] * len / n; } pts.push(q.slice()); } if (!K.thin || depth < 2 && (K.thin < 2 || !depth || i0++ % 2)) g.tube(pts, t => r0 + (r1 - r0) * t, K.thin ? (depth ? 3 : 5) : depth === 0 ? 9 : depth === 1 ? 6 : 4, { ur: max(.3, r0 * 5), keep: 1, col: t => [...g.s.c, depth ? .6 + .4 * min(1, t * 2 + depth * .3) : 1] }); return [q, v]; };
  if (K.pine) {
    const H = K.h * R(.92, 1.08); g.tube([[0, -.2, 0], [0, H * .3, 0], [R(-.1, .1), H * .7, R(-.1, .1)], [0, H, 0]], t => K.trunk * (1 - t * .93), 8, { ur: 1.4, keep: 1 }); const rows = 20; for (let j = 0; j < rows; j++) { const t = j / (rows - 1), y = H * (.13 + .84 * t), L = (H * .30) * (1 - t) ** .85 + .35, n = Math.round(10 - 5 * t); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + j * 1.9 + R(-.2, .2), dr = -.30 + .55 * t; const c = [cos(a), sin(a)]; cards.push({ pine: 1, p: [c[0] * .1, y, c[1] * .1], a, len: L * R(.85, 1.12), w: L * .74 + .25, dr: dr + R(-.08, .08), ao: .55 + .45 * R() }); } } return { g, cards, K, H };
  }
  const H0 = K.h * K.fork, fl = K.trunk; g.lathe([[fl * 1.75, -.25], [fl * 1.28, .10], [fl * 1.06, .45], [fl, .9], [fl * .97, 1.08]], 10, { ur: max(.3, fl * 1.4), keep: 1, col: (u, v) => [...g.s.c, .45 + .55 * v] }); const [fork, dir] = branch([0, .88, 0], [R(-.06, .06), 1, R(-.06, .06)], H0 - .88 + (K.up > .7 ? K.h * .08 : 0), fl, fl * .80, 3, 0, 0);
  const reach = (p, d) => { let t = 0; for (let i = 0; i < 30; i++) { t += .3; const q = [0, 1, 2].map(e => (p[e] + d[e] * t - C[e]) / K.crown[e]); if (q[0] ** 2 + q[1] ** 2 + q[2] ** 2 > .72 && i > 3) break; } return max(1, t); };
  for (let i = 0; i < K.limbs; i++) { const a = i / K.limbs * 2 * PI + R(-.35, .35), d = [cos(a), K.up + R(-.12, .25), sin(a)], l = hypot(...d); d.forEach((_, e) => d[e] /= l); const L = reach(fork, d); const st = fork.map((v, e) => v - dir[e] * R(0, .9) * (i % 2)); const [q, v] = branch(st, d, L, fl * .52, fl * .16, 5, .15, 1); tips.push(q); for (let k = 0; k < 4; k++) { const t = .35 + .2 * k, s = st.map((x, e) => x + (q[e] - x) * t), b = [v[0] + R(-1, 1), v[1] * .4 + R(-.1, .7), v[2] + R(-1, 1)], m = hypot(...b); const [q2] = branch(s, b.map(x => x / m), min(2.6, L * .45), fl * .17, fl * .05, 3, K.hang ? -.5 : .1, 2); tips.push(q2); } }
  if (K.up > .7) { const [q] = branch(fork, dir, K.cy + K.crown[1] * .55 - fork[1], fl * .55, fl * .12, 5, 0, 1); tips.push(q); }
  // leaves: clumps near the branch ends and over the crown's shell, so light finds gaps between them
  const lobes = Array.from({ length: 9 }, () => { const y = R(-.5, 1), r = Math.sqrt(1 - min(1, y * y)), a = R(0, 2 * PI); return [cos(a) * r, y, sin(a) * r]; });
  for (let i = 0; i < K.n; i++) { let p; if (i % 3 === 0) { const t = tips[i % tips.length]; p = t.map((v) => v + R(-1, 1) * .9); } else { const y = R(-.72, 1), r = Math.sqrt(max(0, 1 - y * y)), a = R(0, 2 * PI), d = [cos(a) * r, y, sin(a) * r]; let b = 0; for (const l of lobes) b = max(b, d[0] * l[0] + d[1] * l[1] + d[2] * l[2]); const k = (.66 + .34 * b ** 3) * R(.72, 1); p = d.map((v, e) => C[e] + v * K.crown[e] * k); }
    const n = p.map((v, e) => (v - C[e]) / K.crown[e]), l = hypot(...n) || 1; cards.push({ p, n: n.map(v => v / l), ao: min(1, .34 + .66 * min(1, l) ** 1.6 + (n[1] < -.2 ? -.1 : 0)), s: K.size * R(.8, 1.2), hang: K.hang }); }
  return { g, cards, K, H: K.h };
}
// turn leaf cards into a mesh. keep: share of the cards kept, grow: how much bigger the rest get
export function leafGeo(t, sheet, keep = 1, seed = 5, big = 1) { // big: how much of the lost cover the remaining cards make up for (under 1 leaves gaps for the sun)
  const g = new Geo(seed), R = random(seed + 3), cell = sheet.cell(t.K.sheet), grow = big / Math.sqrt(keep), rough = .1; g.s = { l: 0, c: [1, 1, 1], a: 1, g: 0, r: rough, m: 0, u: 1 };
  const quad = (c, X, Y, N, col, ao) => { const st = g.p.length / 3; for (let q = 0; q < 4; q++) { const u = q === 1 || q === 2 ? 1 : 0, v = q > 1 ? 1 : 0, a = u - .5, b = v - .5; g.v(c[0] + X[0] * a + Y[0] * b, c[1] + X[1] * a + Y[1] * b, c[2] + X[2] * a + Y[2] * b, N[0] + (X[0] * a + Y[0] * b) * .22, N[1] + (X[1] * a + Y[1] * b) * .22, N[2] + (X[2] * a + Y[2] * b) * .22, cell[0] + (cell[2] - cell[0]) * u, cell[1] + (cell[3] - cell[1]) * v, col, ao); } g.i.push(st, st + 1, st + 2, st, st + 2, st + 3); };
  t.cards.forEach((c, i) => { if (keep < 1 && (i * .618 % 1) > keep) return; const v = R(.78, 1.16), col = [t.K.col[0] * v * R(.92, 1.1), t.K.col[1] * v, t.K.col[2] * v * R(.85, 1.1)];
    if (c.pine) { const ca = cos(c.a), sa = sin(c.a), L = c.len, d = [ca * cos(c.dr), sin(c.dr), sa * cos(c.dr)], s = [-sa, 0, ca], up = [-ca * sin(c.dr), cos(c.dr), -sa * sin(c.dr)], w = c.w * (keep < 1 ? 1.25 : 1); for (const tilt of keep < 1 ? [i % 2 ? .72 : -.72] : [-.45, .45]) { const X = s.map((q, e) => (q * cos(tilt) + up[e] * sin(tilt)) * w), Y = d.map(q => q * L), m = c.p.map((q, e) => q + d[e] * L * .5); quad(m, X, Y, up.map((q, e) => q * .8 + d[e] * .55), col, c.ao); } return; }
    const s = c.s * grow; if (c.hang) { const a = R(0, PI), X = [cos(a) * s * .95, 0, sin(a) * s * .95], Y = [0, s * 1.35, 0]; const m = [c.p[0], c.p[1] - s * .45, c.p[2]]; quad(m, X, Y, [c.n[0], c.n[1] * .5 + .3, c.n[2]], col, c.ao); quad(m, [-X[2], 0, X[0]], Y, [c.n[0], c.n[1] * .5 + .3, c.n[2]], col, c.ao); return; }
    for (let k = 0; k < 2; k++) { const a = R(0, 2 * PI), b = R(-.9, .9), X = [cos(a), sin(b) * .4, sin(a)], l = hypot(...X), Y0 = [-sin(a) * sin(b), cos(b), cos(a) * sin(b)]; quad(c.p.map(q => q + R(-.2, .2)), X.map(q => q / l * s), Y0.map(q => q * s), [c.n[0], c.n[1] * .85 + .25, c.n[2]], col, c.ao); } });
  return g.geometry();
}
export const tints = list => { const a = new Uint8Array(list.length * 4); list.forEach((c, i) => { for (let e = 0; e < 3; e++) a[i * 4 + e] = Math.min(255, Math.round(Math.sqrt(c[e] / 2) * 255)); a[i * 4 + 3] = Math.round((c[3] ?? 1) * 127); }); return new THREE.InstancedBufferAttribute(a, 4, true); };

// many copies of one shape. list: [{ x, y, z, ry, s, c:[r,g,b,glow] }]. Copies are grouped on a grid so that those out of sight cost nothing,
// and those far away use a lighter shape. levels: [[geometry, upToMetres], ...]
export class Scatter {
  constructor(R, material, levels, list, o = {}) {
    this.R = R; this.lod = o.lod ?? R.quality.lod; const cell = o.cell || 24, B = new Map(), n = list.length; for (const p of list) { const k = Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell); if (!B.has(k)) B.set(k, []); B.get(k).push(p); }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(), tint = !!material.userData.o?.tint, mats = new Float32Array(n * 16), c = this.table = { n: B.size, at: new Int32Array(B.size), num: new Int32Array(B.size), box: new Float32Array(B.size * 6), mid: new Float32Array(B.size * 3) }; let i = 0, k = 0, r = 0; const all = []; for (const [g] of levels) if (g) { const b = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); r = Math.max(r, b.radius + b.center.length()); }
    for (const L of B.values()) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, cx = 0, cz = 0; c.at[k] = i; c.num[k] = L.length; for (const p of L) { e.set(p.rx || 0, p.ry || 0, p.rz || 0); q.setFromEuler(e); P.set(p.x, p.y || 0, p.z); Array.isArray(p.s) ? S.set(...p.s) : S.setScalar(p.s ?? 1); M.compose(P, q, S).toArray(mats, i++ * 16); all.push(p); const w = r * Math.max(Math.abs(S.x), Math.abs(S.y), Math.abs(S.z)) + (o.sway ? 1 : 0); x0 = min(x0, P.x - w); x1 = max(x1, P.x + w); y0 = min(y0, P.y - w); y1 = max(y1, P.y + w); z0 = min(z0, P.z - w); z1 = max(z1, P.z + w); cx += p.x; cz += p.z; } c.box.set([x0, y0, z0, x1, y1, z1], k * 6); c.mid[k * 3] = cx / L.length; c.mid[k * 3 + 2] = cz / L.length; k++; }
    const T = tint ? tints(all.map(p => p.c || [1, 1, 1])).array : null; this.level = new Int8Array(c.n).fill(-1); const last = levels.length - 1, L0 = this.levels = [], big = list.reduce((m, p) => Math.max(m, Array.isArray(p.s) ? Math.max(...p.s) : p.s ?? 1), 0) || 1, px = (R.H || 900) * .5 * R.camera.projectionMatrix.elements[5] / (R.quality.dots || 1);
    // on a phone each shape also has versions with fewer triangles, for groups so far off that nobody could tell
    levels.forEach(([g, to = 1e9], l) => { const more = []; if (g && R.quality.fine && !material.userData.o?.cut && g.index?.count > 750) for (const f of R.quality.fine) { const h = thinner(g, f / big); if (h && h.index.count < (more.at(-1)?.[0] || g).index.count * .8) more.push([h, f * px]); } L0.push({ g, to: l === last && to === undefined ? 1e9 : to, more, at: 0 }); }); const geos = []; for (const l of L0) { l.at = geos.length; geos.push(l.g, ...l.more.map(m => m[0])); } this.pick(R.camera.position);
    this.packs = geos.map((g, l) => { if (!g) return null; const m = new Pack(tint ? shareGeo(g) : g, material, c, mats, T, this.level, l); R.add(m, { ...o.add, cast: false, dens: o.dens }); return m; }); if (o.cast) { const m = this.packs[L0[o.castAt ?? 0].at]; if (m) R.addCaster(new Pack(tint ? shareGeo(levels[o.castAt ?? 0][0]) : levels[o.castAt ?? 0][0], R.castMaterial(material.userData.o || {}, o.dens ?? 1, material.side, true), c, mats, T, null, 0), m); } this.cells = [{ meshes: this.packs }]; R.packs.push(this);
  }
  // how near each group is, and so which shape stands for it. Which of them are in view is asked just before they are drawn (show)
  pick(p) { const c = this.table, L = this.level, M = c.mid, B = c.box, S = this.levels, x = p.x, y = p.y, z = p.z, lod = this.lod; for (let k = 0; k < c.n; k++) { const mx = M[k * 3] - x, mz = M[k * 3 + 2] - z, d = Math.sqrt(mx * mx + mz * mz) / lod; let q = null; for (let l = 0; l < S.length; l++) if (d < S[l].to) { q = S[l]; break; } if (!q) { L[k] = -1; continue; } let i = 0; if (q.more.length) { const o = k * 6, u = Math.max(B[o] - x, 0, x - B[o + 3]), v = Math.max(B[o + 1] - y, 0, y - B[o + 4]), w = Math.max(B[o + 2] - z, 0, z - B[o + 5]), e = Math.sqrt(u * u + v * v + w * w); while (i < q.more.length && e > q.more[i][1]) i++; } L[k] = q.at + i; } }
  show(V) { for (const m of this.packs) m?.fill(V); }
  set visible(v) { for (const m of this.packs) if (m) { m.on = v; m.visible = v && m.count > 0; } }
}
function shareGeo(g) { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.boundingSphere = g.boundingSphere; return h; }

// a wood: trees = [{ kind, x, y, z, s, seed }]
export class Forest {
  constructor(R, tex, sheet, trees, o = {}) {
    this.parts = []; const cell = R.quality.cell || 24; const B = new Map(); for (const t of trees) { const k = t.kind + (t.seed || 0); if (!B.has(k)) B.set(k, []); B.get(k).push(t); } const wood = R.surface(tex, { snow: o.snow, sway: [.10, 0, 3, .09], bump: 1.2 }), leaf = R.surface(tex, { cut: sheet, leaf: 1, tint: 1, snow: o.snow, sway: [.16, .035, 3, .09], side: THREE.DoubleSide }); this.tris = 0;
    for (const L of B.values()) { const t = growTree(L[0].kind, (L[0].seed || 0) + 1, o.kinds?.[L[0].kind]), w = t.g.geometry(), near = leafGeo(t, sheet, 1), mid = leafGeo(t, sheet, .42), far = leafGeo(t, sheet, .20); L.forEach((p, i) => { p.c ||= [.86 + .24 * ((i * .37 + (p.x * .13)) % 1 + 1) % 1, 1, .9]; }); const lite = R.quality.fine && !o.kinds?.[L[0].kind]?.thin, bare = k => growTree(L[0].kind, (L[0].seed || 0) + 1, { ...o.kinds?.[L[0].kind], thin: k }).g.geometry(); this.parts.push(new Scatter(R, wood, lite ? [[w, 24], [bare(1), 58], [bare(2), 1e9]] : [[w, 1e9]], L, { cast: true, cell }), new Scatter(R, leaf, [[near, 26], [mid, 60], [far, 1e9]], L, { cast: true, dens: .62, cell, sway: 1 })); this.tris += (w.index.count + near.index.count) / 3 * L.length; }
  }
  update(c) { for (const p of this.parts) p.pick(c); }
}

// Grass that is only ever near you: a few thousand tufts wrap round the camera, and each asks the painted map whether anything grows there.
// o.mask: a texture over the world's map, r how thick, g how tall, b how dry
export class Grass {
  constructor(R, o) {
    this.R = R; const n = Math.round((o.count || 15000) * R.quality.grass), area = this.area = o.area || 34, blades = o.blades || 5, g = new THREE.InstancedBufferGeometry(), P = [], Q = [], I = [], rnd = random(77);
    for (let b = 0; b < blades; b++) { const a = b / blades * PI + rnd(0, .8), x = rnd(-.13, .13), z = rnd(-.13, .13), h = rnd(.55, 1.1), ln = rnd(.15, .6), st = P.length / 3; for (const [t, w] of [[0, 1], [.5, .8]]) for (const s of [-1, 1]) { P.push(cos(a) * s * w, t * h, sin(a) * s * w); Q.push(ln, x, z); } P.push(0, h, 0); Q.push(ln, x, z); I.push(st, st + 1, st + 3, st, st + 3, st + 2, st + 2, st + 3, st + 4); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aLn', new THREE.BufferAttribute(new Float32Array(Q), 3)); g.setIndex(I); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = rnd(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const U = R.U, u = {}; for (const k of ['uTime', 'uWind', 'uGain', 'uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK', 'uVis', 'uBounce', 'uGround', 'uMap', 'uCloudSh']) u[k] = U[k]; Object.assign(u, { uMask: { value: o.mask }, uArea: { value: new THREE.Vector4(area, o.height || .26, o.width || .0055, 0) }, uTip: { value: new THREE.Vector3(...(o.tip || [.46, .62, .17])) }, uRoot: { value: new THREE.Vector3(...(o.root || [.10, .19, .05])) }, uDry: { value: new THREE.Vector3(...(o.dry || [.72, .66, .30])) }, uAt: { value: new THREE.Vector3() }, uMe: { value: new THREE.Vector4(0, -99, 0, 0) } }); this.u = u;
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: u, defines: { SOFT4: 1 }, vertexShader: COMMON + SUN + /* glsl */`in vec4 aR; in vec3 aLn; uniform sampler2D uMask; uniform vec4 uArea,uMe; uniform vec3 uTip,uRoot,uDry,uAt; out vec3 vC;
      void main(){ float S=uArea.x; vec2 q=mod(aR.xy*S-uAt.xz+S*.5,S)+uAt.xz-S*.5; vec4 k=textureLod(uMask,mapUV(q),0.); float far=length(q-cameraPosition.xz); float grow=step(aR.z,k.r*1.02)*smoothstep(S*.62,S*.38,length(q-uAt.xz)); if(grow<.02){ gl_Position=vec4(2.,2.,2.,1.); return; } float y=groundY(q); float h=uArea.y*(.55+.75*aR.w)*mix(.45,1.6,k.g)*grow; float t=clamp(position.y,0.,1.1); float a=aR.w*47.; vec2 rt=vec2(cos(a),sin(a)); 
        float wide=uArea.z*(1.+far*.10); vec2 side=vec2(position.x,position.z); vec3 w=vec3(q.x,y,q.y); w.xz+=mat2(rt.x,rt.y,-rt.y,rt.x)*(side*wide+aLn.yz); w.y+=position.y*h; float g=.5+.5*sin(uTime*1.4+q.x*.45+q.y*.31)+.4*sin(uTime*3.3+q.x*1.3); vec2 b=uWind.xy*uWind.z*g*.55+rt*aLn.x*.55; vec2 me=w.xz-uMe.xz; float dm=length(me); b+=me/(dm+.05)*smoothstep(.55,.05,dm)*1.1*step(abs(w.y-uMe.y),1.); w.xz+=b*t*t*h; w.y-=dot(b,b)*t*t*h*.32;
        float s=sunShadow(vec3(q.x,y+.12,q.y),vec3(0.,1.,0.)); vec4 v=skyVis(vec3(q.x,y,q.y),.25); vec3 V=normalize(cameraPosition-w); float th=pow(clamp(dot(-V,uSunDir),0.,1.),3.); vec3 alb=mix(uRoot,mix(uTip,uDry,clamp(k.b+(aR.w-.5)*.35,0.,1.)),pow(t,.8))*(.78+.4*vn(q*.35)+.18*aR.z); vec3 n=normalize(vec3(rt.y,.9,-rt.x)); vC=alb*(uSunCol*s*(.30+.42*clamp(dot(n,uSunDir),0.,1.)+vec3(.9,1.,.3)*th*t)+skyLight(vec3(0.,1.,0.),v)*(.55+.70*t)+bounce(w,vec3(0.,-1.,0.),.1)*.2); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: 'precision highp float; in vec3 vC; out vec4 o; uniform float uGain; void main(){ o=vec4(vC*uGain,.4); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.userData.noMirror = true; (R.root || R.scene).add(this.mesh);
  }
  update(cam, me) { const f = cam.getWorldDirection(new THREE.Vector3()); f.y = 0; f.normalize(); this.u.uAt.value.copy(cam.position).addScaledVector(f, this.area * .40); if (me) this.u.uMe.value.set(me.x, me.y || 0, me.z, 0); }
}
// a picture painted over the world's map: paint(x, z) -> [r, g, b, a] in 0..1. Most of such a picture is smooth, so it is asked for every eighth dot first, and in between only
// where that is not enough: at edges, paths and shores. While a world opens the painting is put on R.later, and World.open does it a slice at a time before anything is drawn with it
export function paintMap(R, map, n, paint) {
  if (R.quality?.tex <= 256 && n > 512) n >>= 1; const a = new Uint8Array(n * n * 4), t = R.own(new THREE.DataTexture(a, n, n)); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = min(4, R.quality?.aniso || 4);
  const job = painting(a, n, map, paint, t, `${R.place}:${R.paints = (R.paints || 0) + 1}:${n}:${map.org}:${map.size}`); if (R.later) R.later.push(job); else for (const _ of job) void _; return t;
}
function* painting(a, n, map, paint, t, key) {
  const [x0, z0] = map.org, [w, d] = map.size, done = new Uint8Array(n * n), B = 8, some = [], at = (i, j) => { const q = j * n + i, o = q * 4; if (done[q]) return o; done[q] = 1; if (some.length < 400 && !(q % 13)) some.push(q); const c = paint(x0 + (i + .5) / n * w, z0 + (j + .5) / n * d); for (let e = 0; e < 4; e++) a[o + e] = max(0, min(255, (c[e] || 0) * 255)); return o; }, L = new Int32Array(9);
  const block = (i, j, s) => { const x = min(n - 1, i + s), z = min(n - 1, j + s); if (x - i < s || z - j < s || s < 2) { for (let q = j; q < min(n, j + s); q++) for (let p = i; p < min(n, i + s); p++) at(p, q); return; } const h = s >> 1; L[0] = at(i, j); L[1] = at(x, j); L[2] = at(i, z); L[3] = at(x, z); L[4] = at(i + h, j + h); L[5] = at(i + h, j); L[6] = at(i, j + h); L[7] = at(x, j + h); L[8] = at(i + h, z); const A = L[0], C = L[1], D = L[2], E = L[3];
    let far = 0; for (let e = 0; e < 4; e++) { const p = a[A + e], q = a[C + e], r = a[D + e], u = a[E + e]; far = max(far, abs((p + q + r + u) / 4 - a[L[4] + e]), abs((p + q) / 2 - a[L[5] + e]), abs((p + r) / 2 - a[L[6] + e]), abs((q + u) / 2 - a[L[7] + e]), abs((r + u) / 2 - a[L[8] + e])); }
    if (far > 5) { block(i, j, h); block(i + h, j, h); block(i, j + h, h); block(i + h, j + h, h); return; } for (let q = 0; q < s; q++) for (let p = 0; p < s; p++) { const k = (j + q) * n + i + p; if (done[k]) continue; const f = p / s, g = q / s, o = k * 4; for (let e = 0; e < 4; e++) a[o + e] = (a[A + e] * (1 - f) + a[C + e] * f) * (1 - g) + (a[D + e] * (1 - f) + a[E + e] * f) * g + .5; } };
  // the same world a second time: as it was, if it is still so
  const old = kept(key, (b, q) => { done[q] = 0; const o = at(q % n, q / n | 0); return a[o] === b[o] && a[o + 1] === b[o + 1] && a[o + 2] === b[o + 2] && a[o + 3] === b[o + 3]; }); if (old) { a.set(old); t.needsUpdate = true; return; } some.length = 0; done.fill(0);
  let t0 = performance.now(); for (let j = 0; j < n; j += B) for (let i = 0; i < n; i += B) { block(i, j, B); if (performance.now() - t0 > 10) { yield; t0 = performance.now(); } } if (some.length) keep(key, a.slice(), n * n, new Int32Array(some)); t.needsUpdate = true;
}
void GRID; void LAYER;
