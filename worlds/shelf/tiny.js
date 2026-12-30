// The models on the shelf: a small kit for building them, their own light, and the specks (rain, snow, sparks) that move in them.
// A model is worlds/<id>/model.js:   export const model = { lamp, day: { sun, col, up, down }, notes, build(K) { ... } }     The set is about .5 m wide, .36 deep and .45 high,
// stands on y = 0 and looks at you along +z. In build:
//   K.g      a Geo for the little world itself: lit by the model's own day       K.box    the box, tin or glass it stands in: lit by the room
//   K.glass  clear glass over it (rough: how milky)                               K.part(n) a Geo for something that moves, n = 1 .. 3
//   K.specks({ kind, n, at, size, box, c })      kind: rain, snow, bubble, fly, lamp, smoke      at: the middle, box: half sizes
//   return (P, t, k) => { P[0].turn(...) }      moves the parts. t: seconds awake, k: how awake
import * as THREE from 'three';
import { Geo, random } from '../../engine/gfx/geo.js';
import { COMMON, GRID } from '../../engine/gfx/glsl.js';
const { sin, cos, PI, max, min, abs, hypot, floor, sqrt } = Math, KINDS = { rain: 0, snow: 1, bubble: 2, fly: 3, lamp: 4, smoke: 5 };

// ---- shapes that many of them need. All take a Geo with its pen where the thing stands
export const col = (l, c, o = {}) => ({ l, c, u: 5, ...o });
// ground with hills: h(x, z) is how high, c(x, z, y) its colour. round: an oval rather than a rectangle
export function land(g, w, d, h, c, o = {}) {
  const n = o.n || 20, m = o.m || Math.round(n * .7), H = (x, z) => h(x, z), P = (u, v) => { if (o.round) { const r = u, a = v * PI * 2, x = cos(a) * r * w / 2, z = -sin(a) * r * d / 2; return [x, H(x, z), z]; } const x = (u - .5) * w, z = (.5 - v) * d; return [x, H(x, z), z]; };
 g.surf(P, o.round ? m : n, o.round ? n : m, { both: false, size: [w, d], col: (u, v) => { const p = P(u, v); return c(p[0], p[2], p[1]); } });
    if (o.skirt !== undefined) { const k = 34, E = i => o.round ? P(1, i / k) : null; if (o.round) for (let i = 0; i < k; i++) { const a = E(i), b = E(i + 1); g.s.c = o.earth || c(a[0], a[2], a[1]).map(v => v * .5); g.quad([a[0], o.skirt, a[2]], [b[0], o.skirt, b[2]], b, a); } } return g;
}
// a round leafy crown on a trunk; and a fir
export function tree(g, s, c, o = {}) {
 const R = o.r || (() => .5); g.set(col('bark', o.wood || [.30, .20, .13])); g.tube([[0, -.01 * s, 0], [.02 * s * (R() - .5), .22 * s, 0], [.05 * s * (R() - .5), .48 * s, .02 * s]], t => s * (.045 - .025 * t), 5, { keep: 1 });
    if (o.bare) { for (let i = 0; i < 7; i++) { const a = i * 2.4, y = .26 + i * .045; g.tube([[0, y * s, 0], [cos(a) * .15 * s, (y + .14) * s, sin(a) * .15 * s], [cos(a + .3) * .25 * s, (y + .30) * s, sin(a + .3) * .25 * s]], t => s * (.016 - .012 * t), 3, { keep: 1 }); } return g; }
 const L = o.blobs || [[0, .66, 0, .30], [.19, .54, .06, .20], [-.18, .57, -.05, .21], [.03, .52, .18, .19], [-.04, .82, .02, .19]];
    L.forEach(([x, y, z, r], i) => { const k = .82 + .30 * R(); g.set(col('hedge', c.map(v => v * k), { u: 9 })); g.push(x * s, y * s, z * s, i * 2).sphere(r * s, 8, 5, .84, (u, v) => [...c.map(q => q * k * (.62 + .62 * v)), .55 + .45 * v]).pop(); }); return g;
}
export function fir(g, s, c, o = {}) {
 const n = o.n || 4; g.set(col('bark', [.26, .18, .13])).cyl(.045 * s, .03 * s, .25 * s, 6, 0);
    for (let i = 0; i < n; i++) { const t = i / n, y = (.14 + .72 * t) * s, r = (.27 * (1 - t * .78)) * s, h = .40 * s * (1 - t * .3); g.set(col('hedge', c, { u: 8 }));
    g.push(0, y, 0, i * 1.3).lathe([[r * .55, .015 * s], [r, -.02 * s], [r * .52, h * .42], [.001, h]], 8, { keep: 1, col: (u, v, a) => { const k = .7 + .3 * (a % 2), w = o.snow && v > .40 ? o.snow : 0; return [...c.map((q, e) => q * k * (1 - w) + w * [.86, .92, 1][e]), .5 + .5 * v]; } }).pop(); } return g;
}
// a house: w wide, h to the eaves, d deep, a pitched roof. o: roof colour, snow on it, lit windows [columns, rows], flat for no pitch
export function house(g, w, h, d, c, o = {}) {
 const r = o.pitch ?? w * .5, e = o.eave ?? .012, W = o.lit || [1, .62, .26], n = o.win || [2, 1], S = o.wall || 'plaster'; g.set(col(S, c, { u: o.u || 3 })); g.block(w, h, d, { t: !!o.flat });
    if (!o.flat) { for (const z of [d / 2, -d / 2]) { g.push(0, h, z, z < 0 ? PI : 0); g.quad([-w / 2, 0, 0], [w / 2, 0, 0], [0, r, 0], [0, r, 0]); g.pop(); } const T = o.snow ? .02 : .008, L = hypot(w / 2 + e, r + e * r / (w / 2)), a = Math.atan2(r, w / 2);
   g.set(col(o.snow ? 'plaster' : 'shingle', o.snow ? [.86, .92, 1.02] : o.roof || [.35, .16, .12], { u: o.snow ? 2 : 6 })); for (const s of [1, -1]) g.push(s * (w / 4 + e / 2), h + r / 2 - e * r / w, 0, 0, 0, -s * a).box(L, T, d + e * 2.4, .003).pop(); } else { g.set(col('plaster', c.map(v => v * .6)));
      g.push(0, h, 0).box(w + .006, .008, d + .006, 0).pop(); }
 for (let f = 0; f < 4; f++) { const wide = f % 2 ? d : w, N = f % 2 ? max(1, Math.round(n[0] * d / w)) : n[0]; if (f === 2 && !o.back) continue; g.push(f === 1 ? w / 2 : f === 3 ? -w / 2 : 0, 0, f === 0 ? d / 2 : f === 2 ? -d / 2 : 0, f * PI / 2);
    for (let i = 0; i < N; i++) for (let j = 0; j < n[1]; j++) { const on = o.dark ? g._r() > o.dark : true, ww = min(wide / N * .5, .05), hh = min(h / n[1] * .55, ww * 1.5), x = (i + .5) / N * wide - wide / 2, y = (j + .52) / n[1] * h; g.set({ l: 'plastic', c: on ? W : [.05, .07, .10], g: on ? o.glow ?? 1.6 : 0, r: -.2 });
    g.patch([x - ww / 2, y - hh / 2, .0018], [ww, 0, 0], [0, hh, 0]); } g.pop(); } return g;
}
// a rock that is no ball
export function crag(g, r, h, c, o = {}) { const R = random(o.seed || 7), P = o.shape || [[1, 0], [.92, .22], [.80, .30], [.74, .62], [.60, .70], [.52, .94], [.001, 1]], n = o.n || 11, k = Array.from({ length: n }, () => 1 - (o.rough ?? .22) * R()); g.set(col(o.l || 'rock', c, { u: o.u || 4 }));
  g.loft(P.map(([q, y], j) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2, e = q * r * (k[i] * (1 - .12 * ((i + j) % 2))); return [cos(a) * e, y * h, -sin(a) * e]; })), { caps: false, size: [r * 5, h], col: o.col }); return g; }
export const lampPost = (g, h, c = [1, .72, .36], glow = 5) => { g.set(col('plastic', [.05, .05, .06])).cyl(.0035, .0025, h, 5, 0); g.set({ l: 'plastic', c, g: glow }); g.push(0, h + .006, 0).sphere(.0075, 7, 5).pop(); return g; };

// the same modelling kit with thrift: rods and balls this small need few sides, and no bevels
class Small extends Geo {
  cyl(r0, r1, h, n = 8, caps = 2) { return this.lathe(caps & 2 ? [[r0, 0], [r1, h], [r1, h], [.0001, h]] : [[r0, 0], [r1, h]], max(3, Math.round(n * .85)), { keep: 1 }); }
  sphere(r, n = 8, m = 5, sy = 1, c) { return super.sphere(r, r < .004 ? 4 : max(5, Math.round(n * .8)), r < .004 ? 3 : max(3, Math.round(m * .8)), sy, c); }
}
// ---- a model while it is being made
class Kit {
  constructor(seed) { this.g = new Small(seed); this.box = new Small(seed + 1); this.glass = new Geo(seed + 2); this.parts = []; this.air = []; this.r = random(seed * 13 + 5); }
  part(n) { return this.parts[n - 1] ||= new Small(n + 40); }
  specks(o) { this.air.push(o); }
  rnd(a = 0, b = 1) { return this.r(a, b); }
}
// Joins what was made into one shape: which part a corner belongs to, how much of its sun reaches it, and whether it is inside. The little shadows are worked out on a coarse grid of
// what is filled, once
function join(K, day) {
 const L = [[K.box, 0, 0], [K.g, 0, 1], ...K.parts.map((g, i) => [g || new Geo(), i + 1, 1])], n = L.reduce((s, q) => s + q[0].p.length / 3, 0), out = new Geo(), T = new Uint8Array(n * 4); let o = 0; for (const k of ['p', 'n', 't', 'c', 'f']) out[k] = [].concat(...L.map(q => q[0][k]));
    for (const [g, part, ins] of L) { const m = g.p.length / 3; for (let i = 0; i < g.i.length; i++) out.i.push(g.i[i] + o); for (let i = o; i < o + m; i++) { T[i * 4] = part; T[i * 4 + 1] = 255; T[i * 4 + 2] = ins * 255; } o += m; }
  const N = 44, H = .7 / N, V = new Uint8Array(N * N * N), at = (x, y, z) => { const i = floor((x + .35) / H), j = floor((y + .06) / H), k = floor((z + .35) / H); return i < 0 || j < 0 || k < 0 || i >= N || j >= N || k >= N ? -1 : (k * N + j) * N + i; }, P = out.p, I = out.i;
 const from = K.box.i.length, to = from + K.g.i.length; for (let t = 0; t < to; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, e = max(hypot(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]), hypot(P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2])), s = min(9, Math.ceil(e / H));
    for (let u = 0; u <= s; u++) for (let v = 0; u + v <= s; v++) { const p = u / s, q = v / s, r = 1 - p - q, i = at(P[a] * r + P[b] * p + P[c] * q, P[a + 1] * r + P[b + 1] * p + P[c + 1] * q, P[a + 2] * r + P[b + 2] * p + P[c + 2] * q); if (i >= 0) V[i] = 1; } }
  const S = day.sun, l = hypot(...S), A = [[0, 1, 0], [.8, .6, 0], [-.8, .6, 0], [0, .6, .8], [0, .6, -.8]], hit = (x, y, z, d, far) => { for (let s = 1.6; s < far; s += .9) { const i = at(x + d[0] * s * H, y + d[1] * s * H, z + d[2] * s * H); if (i < 0) return 0; if (V[i]) return 1; } return 0; }, D = S.map(v => v / l);
 for (let i = 0; i < K.box.p.length / 3 + K.g.p.length / 3; i++) { const x = P[i * 3] + out.n[i * 3] * H * .5, y = P[i * 3 + 1] + out.n[i * 3 + 1] * H * .5, z = P[i * 3 + 2] + out.n[i * 3 + 2] * H * .5; if (T[i * 4 + 2]) T[i * 4 + 1] = hit(x, y, z, D, 26) ? 0 : 255; let q = 0; for (const a of A) q += hit(x, y, z, a, 9);
    out.c[i * 4 + 3] *= 1 - q / A.length * .62; }
  const geo = out.geometry(); geo.setAttribute('aTn', new THREE.BufferAttribute(T, 4, true)); return geo;
}
// the small brass lamp that leans over each of them from the rail on the wall, with a shade of its own colour
function lampOver(K, m) {
 const g = K.box, c = m.lamp || [1, .7, .4], y = m.over || .66, z = -.05; g.set({ l: 'plastic', c: [1, .68, .30], m: .62, r: -.12 }); g.push(0, .55, -.235).sphere(.013, 8, 6).pop();
    g.tube([[0, .55, -.235], [0, y - .03, -.236], [0, y + .035, -.215], [0, y + .052, -.150], [0, y + .036, z - .012], [0, y + .018, z]], .0046, 6, { keep: 1 }); g.push(0, y, z, 0, .16); g.set({ l: 'plastic', c: c.map(v => v * .5), r: -.2, g: .22 });
    g.lathe([[.052, -.030], [.046, -.010], [.022, .012], [.010, .022], [.001, .024]], 16, { keep: 1 }); g.set({ l: 'plastic', c: c.map(v => .35 + v * .65), g: 3.2 }); g.lathe([[.001, -.022], [.047, -.024], [.051, -.030]].reverse(), 16, { keep: 1 }); g.pop(); return K;
}
// ---- the light in a model, put into the engine's own surface: its small sun and sky, how awake it is, and up to three parts that move
const PARTS = 3;
export function dressTiny(m, o) {
  const q = o.tiny, D = q.day; Object.assign(m.uniforms, { uTs: { value: new THREE.Vector3(...D.sun).normalize() }, uTc: { value: new THREE.Vector3(...D.col) }, uTu: { value: new THREE.Vector3(...D.up) }, uTd: { value: new THREE.Vector3(...D.down) }, uWk: q.wake, uPart: q.part });
  const v = m.vertexShader, a = v.lastIndexOf('void main(){'); m.vertexShader = (v.slice(0, a) + `in vec4 aTn; out vec2 vTn; uniform mat4 uPart[${PARTS}];\n` + v.slice(a)).replace('vUv=uv;', 'vUv=uv; vTn=aTn.yz; { int k=int(aTn.x*255.+.5); if(k>0){ mat4 Q=uPart[k-1]; p=(Q*vec4(p,1.)).xyz; n=mat3(Q)*n; } }');
 const f = m.fragmentShader, b = f.lastIndexOf('void main(){'); m.fragmentShader = (f.slice(0, b) + 'in vec2 vTn; uniform vec3 uTs,uTc,uTu,uTd; uniform float uWk;\n' + f.slice(b)).replace('e=volE(vP,Nb);',
    'e=volE(vP,Nb); vec3 tE=(mix(uTd,uTu,.5+.5*Nb.y)+uTc*clamp(dot(Nb,uTsW)*1.1,0.,1.)*vTn.x*.62)*mix(.46,.92,uWk)+e*.22; e=mix(e,tE,vTn.y);')
    .replace('float ll=length(ld); ld/=ll+1e-4;', 'float ll=length(ld); ld/=ll+1e-4; ld=normalize(mix(ld,uTsW,vTn.y));').replace('float nl=length(vN);', 'vec3 uTsW=normalize(uTs); float nl=length(vN);').replace('col+=vCol.rgb*A.rgb*vFx.x;', 'col+=vCol.rgb*A.rgb*vFx.x*mix(vTn.y>.5?.40:1.,vTn.y>.5?.80:1.,uWk);');
}
// turning and moving a part
class Part {
  constructor(m) { this.m = m; }
  set(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) { this.m.compose(PV.set(x, y, z), PQ.setFromEuler(PE.set(rx, ry, rz, 'YXZ')), PS.set(s, s, s)); return this; }
  // round a point, about an axis: 'y' level, 'z' like a wheel seen from the front
  turn(a, axis = 'y', x = 0, y = 0, z = 0) { const m = this.m; m.makeTranslation(x, y, z).multiply(axis === 'y' ? PM.makeRotationY(a) : axis === 'z' ? PM.makeRotationZ(a) : PM.makeRotationX(a)).multiply(PN.makeTranslation(-x, -y, -z)); return this; }
}
const PV = new THREE.Vector3(), PQ = new THREE.Quaternion(), PE = new THREE.Euler(), PS = new THREE.Vector3(), PM = new THREE.Matrix4(), PN = new THREE.Matrix4();

// ---- all of them on the shelf
export class Models {
  constructor(W) { this.W = W; this.L = []; this.glass = new Geo(3); this.air = []; this.wakes = { value: new Float32Array(32) }; }
  // m: what model.js gives. at: its place from plan.js
  make(id, m, at) {
    const W = this.W, n = this.L.length, K = new Kit(n * 7 + 3), move = m.build(K) || null, day = m.day, turn = at.ry, c = cos(turn), s = sin(turn), S = at.s || 1; // the sun of a model is given as seen from its front
   const part = { value: Array.from({ length: PARTS }, () => new THREE.Matrix4()) }, wake = { value: 0 }, sunW = [day.sun[0] * c + day.sun[2] * s, day.sun[1], -day.sun[0] * s + day.sun[2] * c], geo = join(lampOver(K, m), day),
      mat = W.mat({ light: 'grid', tiny: { day: { ...day, sun: sunW }, part, wake, isMaterial: true, id: 'tiny' + id } }), g = W.group(); g.position.set(at.x, at.y, at.z); g.rotation.y = turn; g.scale.setScalar(S);
   const mesh = W.add(geo, { material: mat, actor: true, auto: true, cast: false, parent: g }); this.glass.push(at.x, at.y, at.z, turn, 0, 0, S).add(K.glass).pop();
      for (const a of K.air) this.air.push({ ...a, n, i: a.n, at: [at.x + (a.at[0] * c + a.at[2] * s) * S, at.y + a.at[1] * S, at.z + (-a.at[0] * s + a.at[2] * c) * S], box: [a.box[0] * S, a.box[1] * S, a.box[2] * S], turn });
    const q = { id, i: n, m, at, mesh, group: g, tris: geo.index.count / 3, wake, k: 0, t: n * 3.7, move, P: part.value.map(v => new Part(v)), lamp: m.lamp || [1, .7, .4], hi: m.high || .22 }; move?.(q.P, q.t, 0); this.L.push(q); return q;
  }
  // the glass over all of them in one call, and everything that floats and falls in another
  finish() {
   const W = this.W, R = W.R, U = R.U; if (this.glass.p.length) { const u = {}; for (const k of ['uTime', 'uWind', 'uGain', 'uEnv', 'uEnvOn', 'uBoxA', 'uBoxB', 'uBoxC', 'uWet', 'uRainH', 'uRainB', 'uVolR', 'uVolG', 'uVolB', 'uVolC', 'uVolOrg', 'uVolInv']) u[k] = U[k]; u.uRn = W.rainy ||= { value: 0 };
      u.uSkyC = W.skyC ||= { value: new THREE.Vector3(.3, .4, .7) };
     const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: 'in vec4 aCol,aFx; out vec3 vP,vN; out vec4 vC; out vec2 vF; void main(){ vP=position; vN=normal; vC=vec4(aCol.rgb*aCol.rgb*2.,aCol.a); vF=vec2(aFx.z*2.-1.,aFx.y*aFx.y*16.); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader: COMMON + GRID + /* glsl */`in vec3 vP,vN; in vec4 vC; in vec2 vF; out vec4 o; uniform samplerCube uEnv; uniform float uGain,uEnvOn,uRn; uniform vec3 uSkyC;
       void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP); if(dot(N,V)<0.) N=-N; float nv=dot(N,V),f=.035+.75*pow(1.-nv,4.); vec3 r=reflect(-V,N); vec3 e=textureLod(uEnv,r,1.5).rgb*uEnvOn; vec3 l=volDir(vP+N*.1); float ll=length(l); l/=ll+1e-4; float s=pow(max(0.,dot(N,normalize(l+V))),160.)*(gl_FrontFacing?1.:.12); vec3 lc=volC(vP); float rim=pow(1.-nv,3.);
          if(vF.x<-.2&&vF.x>-.5){ o=vec4(vC.rgb*vF.y*uGain,0.); return; } // light in the air: only added to what is behind it
          float milk=max(0.,vF.x)*.5; vec3 c=e*f*1.1+lc*(s*1.1+rim*.07+milk*.22)*mix(vec3(1.),vC.rgb,.6)+vC.rgb*vF.y; if(vF.x<-.5){ // a window pane: fog in its corners, and drops that gather and run
         vec2 u=vec2(vP.z+vP.x,vP.y); float d=0.; for(int k=0;k<2;k++){ float z=k==0?26.:44.; vec2 q=u*vec2(z,z*.55); q.y+=uTime*(.10+.5*h11(floor(q.x)+3.))*uRn; vec2 i=floor(q),g=fract(q)-.5; vec2 h=h22(i+float(k)*9.); g-=(h-.5)*.5; g.y*=.62; d+=smoothstep(.20,.10,length(g))*step(.55,h.x)*(g.y>0.?.4:1.)*(.6+1.2*max(0.,-g.y*5.)); } d*=uRn; c=c*.42+uSkyC*(d*1.6+.03); o=vec4(c*uGain,clamp(.10+d*.35,0.,.6)); return; }
          o=vec4(c*uGain,clamp(f*.30+rim*.05+milk,0.,.9)); }` }); const g = new THREE.Mesh(this.glass.geometry(), m); g.frustumCulled = false; g.renderOrder = 20; W.R.fx.add(g); this.pane = g; }
   const N = this.air.reduce((s, a) => s + a.i, 0); if (!N) return; const A = new Float32Array(N * 4), B = new Float32Array(N * 4), C = new Float32Array(N * 4), rnd = random(77); let i = 0;
      for (const a of this.air) for (let k = 0; k < a.i; k++, i++) { const p = a.pts?.[k], c = Array.isArray(a.c[0]) ? a.c[k % a.c.length] : a.c;
      if (p) { const co = cos(a.turn), si = sin(a.turn); A.set([a.at[0] + p[0] * co + p[2] * si, a.at[1] + p[1], a.at[2] - p[0] * si + p[2] * co, KINDS[a.kind] + .5], i * 4); } else A.set([...a.at, KINDS[a.kind] + .5], i * 4); B.set([...(abs(sin(a.turn)) > .5 ? [a.box[2], a.box[1], a.box[0]] : a.box), rnd()], i * 4);
      C.set([...c, a.size + 64 * a.n], i * 4); }
   const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4));
      g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4)); g.instanceCount = N;
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, uWind: U.uWind, uGain: U.uGain, uWk: this.wakes },
     vertexShader: COMMON + /* glsl */`in vec4 iA,iB,iC; uniform float uWk[32]; out vec2 vQ; out vec4 vC; flat out int vK; void main(){ int k=int(iA.w); float sd=iB.w,n=floor(iC.w/64.),sz=iC.w-n*64.,w=uWk[int(n+.5)]; vec3 r=h33(vec3(sd*91.7,sd*37.3,sd*13.1)),q=r*2.-1.; float t=uTime*.8+sd*50.,a=1.; vec2 s=vec2(sz); vec3 up=vec3(0.,1.,0.); bool stand=false;
        if(k==0){ float f=fract(r.y+t*(1.7+r.x*.5)); q.y=1.-2.*f; s=vec2(sz*.35,sz*7.); stand=true; a=.55*smoothstep(0.,.1,f)*smoothstep(1.,.9,f); }
        else if(k==1){ float f=fract(r.y+t*(.045+.03*r.x)); q.y=1.-2.*f; q.x+=.18*sin(t*.7+r.z*9.); q.z+=.18*cos(t*.6+r.x*9.); float l=length(q.xz); if(l>.96) q.xz*=.96/l; float e=sqrt(max(0.,1.-q.y*q.y*.92)); q.xz*=e; a=smoothstep(0.,.12,f)*smoothstep(1.,.9,f); }
        else if(k==2){ float f=fract(r.y+t*(.12+.1*r.x)); q.y=2.*f-1.; q.x+=.05*sin(t*3.+r.z*9.); a=smoothstep(0.,.1,f)*smoothstep(1.,.94,f); s*=.5+f*.7; }
        else if(k==3){ q+=.35*vec3(sin(t*.31+r.x*20.),sin(t*.43+r.y*20.),cos(t*.27+r.z*20.)); q=clamp(q,-1.,1.); a=pow(.5+.5*sin(t*(1.1+r.x)+r.y*20.),3.)+.06; }
        else if(k==4){ q=vec3(0.); a=.72+.28*sin(uTime*(2.+3.*r.x)+r.y*30.); }
        else { float f=fract(r.y+t*(.10+.06*r.x)); q.xz*=.3+f; q.y=2.*f-1.; s*=.4+1.5*f; a=.30*smoothstep(0.,.2,f)*(1.-f); }
        vec3 c=iA.xyz+q*iB.xyz; if(n>29.5) a*=w*1.6; vec3 d=normalize(cameraPosition-c),x=normalize(cross(up,d)),y=stand?up:cross(d,x); vC=vec4(iC.rgb*mix(.30,.72,w),a*(k==4?1.:mix(.5,1.,w))); vQ=position.xy; vK=k; gl_Position=projectionMatrix*viewMatrix*vec4(c+x*position.x*s.x+y*position.y*s.y,1.); }`,
     fragmentShader: /* glsl */`precision highp float; in vec2 vQ; in vec4 vC; flat in int vK; uniform float uGain; out vec4 o; void main(){ float r=length(vQ); float a; if(vK==0) a=(1.-abs(vQ.x))*(1.-vQ.y*vQ.y); else if(vK==2) a=smoothstep(1.,.86,r)*(.18+.8*smoothstep(.5,.95,r)+.9*smoothstep(.3,.1,length(vQ-vec2(-.35,.4)))); else if(vK==3||vK==4) a=smoothstep(.36,.12,r)+.30*pow(max(0.,1.-r),2.); else a=smoothstep(1.,.1,r); a*=vC.a; if(a<.004) discard; float s=(vK==1||vK==5)?a*.9:0.; o=vec4(vC.rgb*a*uGain,s); }` });
    const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 18; W.R.fx.add(q); this.specks = q;
  }
  // the ones near somebody are awake: brighter, and they move. near: how awake each should be, 0 to 1
  update(dt, near) { for (const q of this.L) { const w = near(q), d = w - q.k; q.k += d * (1 - Math.exp(-dt * (d > 0 ? 4.5 : 1.8))); q.wake.value = this.wakes.value[q.i] = q.k; if (q.k > .02) { q.t += dt * min(1, q.k * 1.6); q.move?.(q.P, q.t, q.k); } } }
}
void sqrt;
