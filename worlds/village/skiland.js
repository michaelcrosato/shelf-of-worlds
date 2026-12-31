// What stands on the mountain: firs by the thousand, rock and range, the lift, the cornice, the frozen fall, and the seven things to find. The snow itself is engine/gfx/slope.js, the numbers are in skiplan.js.
import { THREE } from '../../engine/world.js';
import { Geo, random } from '../../engine/gfx/geo.js';
import { Scatter } from '../../engine/gfx/foliage.js';
import * as P from './skiplan.js';
const { PI, sin, cos, max, min, abs, hypot, atan2, floor, sqrt } = Math, { sm, clamp, vn, SKI, CELL, HOME, WAYS, LIFT, LEN, LU, height } = P;

// ---- where a fir may stand, and how thick the wood is there
const cellOf = (x, z) => clamp(Math.round((z - SKI.org[1]) / CELL), 0, SKI.size[1] / CELL) * (SKI.size[0] / CELL + 1) + clamp(Math.round((x - SKI.org[0]) / CELL), 0, SKI.size[0] / CELL);
export const edge = (x, z) => P.net().deep[cellOf(x, z)];                 // metres off the nearest groomed way, under 0 on it
export const steep = (x, z) => hypot(height(x + 2, z) - height(x - 2, z), height(x, z + 2) - height(x, z - 2)) / 4;
function wood(x, z) {
  const D = P.net(), k = cellOf(x, z), d = D.deep[k], home = z > HOME[1] - 6; if (home && x > HOME[0] - 3 && x < HOME[2] + 3 && z < HOME[3] + 3) return 0; if (d < 2.6 || P.offLift(x, z) < 8.5) return 0; if (z < -470 && x > P.crest(z) - 30 && z > -1070) return 0;
  const n = vn(x / 62 + 20, z / 54), low = sm((z + 460) / 120), line = sm((z + 985 + 60 * (n - .5)) / 90), mid = sm((x + 84) / 26) * sm((128 - x) / 26); let w = max(mid * (.50 + .5 * sm((n - .36) / .2)), .74 * sm((n - .50 + .16 * low) / .13)); if (home) w = .72 * sm((n - .22) / .2); if (D.who[k] === 2 && d < 15) w = max(w, .84); if (D.who[k] === 1 && d < 26) w *= .30 + .5 * low; if (D.who[k] === 3 && d < 12) w *= .55; return w * line * sm((1.05 - steep(x, z)) / .3);
}
export function* plant(W) {
  const T = [], R = random(77), G = 7.2, bad = (x, z) => { const q = P.ending(x, z); return abs(q.d) < 7.5 && z < -14 || P.offLift(x, z) < 6; }, tint = () => [.40 + R(0, .16), .52 + R(0, .14), .46 + R(0, .14)];
  // those of the village come first, less the few that stand in the way down and under the lift
  const kept = W.trees.filter(t => !bad(t.x, t.z)); for (const t of kept) T.push(t); const row = z => { for (let x = SKI.org[0] + 8; x < SKI.org[0] + SKI.size[0] - 8; x += G) { const X = x + R(-3, 3), Z = z + R(-3, 3); if (R() > wood(X, Z)) continue; const s = R(.62, 1.02) * (1 + .35 * sm((Z + 700) / 400)); T.push({ x: X, z: Z, y: height(X, Z) - .25, s, ry: R(0, 6), seed: floor(R(0, 3)), c: tint(), own: 1 }); } };
  let n = 0; for (let z = -1010; z < 232; z += G) { row(z); if (++n % 12 === 0) yield; } return T;
}
// a fir from far off: three skirts of boughs, white on top and dark underneath
export function farFir(seed) {
  const g = new Geo(seed), R = random(seed * 31 + 7), n = 7, H = 11.4; for (let t = 0; t < 4; t++) { const y0 = [.9, 3.6, 6.2, 8.5][t], y1 = [5.4, 7.6, 9.8, H][t], r = [2.9, 2.25, 1.55, .85][t], st = g.p.length / 3; g.set({ l: 'snow', c: [1, 1, 1], u: .3 }); for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI + t * .5, k = i === n ? 0 : i, q = r * [1, .82, 1.1, .9, 1.06, .8, 1.0][(k + t * 2) % 7], x = cos(a) * q, z = sin(a) * q; g.v(x, y0 - .5 * ((k + t) % 2), z, cos(a) * .8, .6, sin(a) * .8, i, 0, [.075, .125, .105], .7); } for (let i = 0; i < n; i++) { const a = (i + .5) / n * 2 * PI + t * .5; g.v(cos(a) * r * .34, y0 + (y1 - y0) * .52, sin(a) * r * .34, cos(a) * .55, .83, sin(a) * .55, i, .6, (i + t) % 3 ? [1.1, 1.2, 1.3] : [.20, .29, .26], .95); } g.v(0, y1, 0, 0, 1, 0, 0, 1, [1.25, 1.35, 1.45], 1); const top = st + n + 1 + n; for (let i = 0; i < n; i++) { const m = st + n + 1 + i, m2 = st + n + 1 + (i + 1) % n; g.i.push(st + i, m, st + i + 1, m, m2, st + i + 1, m, top, m2); /* (their upper side out) */ } } void R; return g.geometry();
}
// and from further still: three cones
function specks(seed, n = 5) { const g = new Geo(seed); for (let t = 0; t < 3; t++) { const y0 = [.8, 4.0, 7.4][t], y1 = [6.4, 9.0, 11.4][t], r = [2.75, 1.95, 1.1][t], st = g.p.length / 3; g.set({ l: 'snow', c: [1, 1, 1], u: .3 }); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + t * .7 + seed; g.v(cos(a) * r, y0, sin(a) * r, cos(a) * .8, .6, sin(a) * .8, i, 0, [.20, .27, .26], .8); } g.v(0, y1, 0, 0, 1, 0, 0, 1, [1.25, 1.35, 1.45], 1); for (let i = 0; i < n; i++) g.i.push(st + i, st + n, st + (i + 1) % n); } return g.geometry(); }
export class Wood {
  // the village's own firs lend their shapes; from far off all of them are a few leaves of snow
  constructor(W, trees) {
    const R = W.R, F = W.forest.sets, cell = 40, near = 92, kinds = [0, 1, 2]; this.sets = []; const own = F.slice(0, F.length - 3), by = m => own.filter(s => s.packs[0]?.material === m || s.packs.some(p => p?.material === m)); void by;
    // (the sets come in the order they were made: trunk, needles and snow of each shape that stands in the village, then needles and snow of those outside it)
    let at = 0; for (const i of kinds) { if (!W.trees.some(t => (t.seed || 0) % 3 === i)) continue; const [w, l, s] = own.slice(at, at + 3), L = trees.filter(t => (t.seed || 0) % 3 === i), mat = q => q.packs.find(Boolean).material, lv = q => q.levels.map(e => e.g); at += 5; const [w0] = lv(w), [l0, l1, l2] = lv(l), [s0, s1, s2] = lv(s), low = R.quality.lod < .7;
      this.sets.push(new Scatter(R, mat(w), [[w0, 44], [null, 1e9]], L, { cast: true, cell }), new Scatter(R, mat(l), low ? [[l1, 24], [l2, near], [null, 1e9]] : [[l0, 20], [l1, 48], [l2, near], [null, 1e9]], L, { cast: true, dens: .7, cell, sway: 1, castAt: low ? 1 : 1 }), new Scatter(R, mat(s), low ? [[s1, 34], [s2, near], [null, 1e9]] : [[s0, 20], [s1, 52], [s2, near], [null, 1e9]], L, { cell, sway: 1 }), new Scatter(R, W.mat({ tint: 1, spark: 0 }), [[null, near], [farFir(i + 1), 185], [specks(i + 1, low ? 4 : 5), 1e9]], L.map(t => ({ ...t, c: [t.c[0] * 2.0, t.c[1] * 1.62, t.c[2] * 1.75] })), { cell: 40 })); }
  }
  update(c) { for (const s of this.sets) s.pick(c); }
}

// ---- the range all round, further than anything: drawn as part of the sky, the outermost first. Its feet stand in a sea of morning mist
export function range(R) {
  const V = [], N = [], C = [], I = [], n = R.quality.lod < .7 ? 170 : 260, ring = (seed, r0, r1, tall, foot, deep, soft) => { const m = 11, st = V.length / 3, hi = (a, t) => { const x = cos(a) * (3 + t), z = sin(a) * (3 + t); let v = 0, k = .5, q = 1; for (let o = 0; o < (soft ? 2 : 3); o++) { const e = 1 - abs(2 * vn(x * q * 1.15 + z * .35 * q + seed * 7, z * q * 1.15 - x * .35 * q + o * 9 + 40) - 1); v += (soft ? vn(x * q * .8 + z * .5 * q + o * 5, z * q * .8 - x * .5 * q + 11 * o) * (o ? .5 : 1.1) : o ? e : e * e * 1.1) * k; k *= o ? .20 : .40; q *= o ? 1.6 : 1.9; } const big = .45 + .75 * vn(cos(a) * 2 + seed * 5 + 9, sin(a) * 2 + 9); return tall * v * big; };
    const h = (i, j) => { const a = i / n * 2 * PI, t = j / (m - 1), k = sin(PI * clamp(t * .92 + .04, 0, 1)); return foot + hi(a, t * .8) * (t < .5 ? sm(t * 2) : k * .6 + .4 * sm(2 - t * 2)); }, rad = j => r0 + (r1 - r0) * j / (m - 1); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, r = rad(j); V.push(sin(a) * r, h(i, j), cos(a) * r); const da = (h((i + 1) % n, j) - h((i + n - 1) % n, j)) / (4 * PI / n * r), dr = (h(i, min(m - 1, j + 1)) - h(i, max(0, j - 1))) / (rad(min(m - 1, j + 1)) - rad(max(0, j - 1))), l = sqrt(1 + da * da + dr * dr); N.push((-dr * sin(a) - da * cos(a)) / l, 1 / l, (-dr * cos(a) + da * sin(a)) / l); C.push(deep); }
    for (let j = m - 2; j >= 0; j--) for (let i = 0; i < n; i++) { const a = st + j * n + i, b = st + j * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); } };
  ring(1, 4600, 6400, 2100, -160, 1); ring(2, 2700, 3900, 1150, -220, .62); ring(3, 1500, 2300, 560, -260, .34, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(C), 1)); g.setIndex(I); const U = R.U, S = R.skyU, u = {}; for (const k of ['uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uGain']) u[k] = U[k]; u.uHor = S.uHor; u.uGlow = S.uGlow; u.uMist = { value: new THREE.Vector4(.82, .88, .98, 1) };
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: u, vertexShader: 'in float aD; out vec3 vN,vP; out float vD; void main(){ vN=normal; vP=position; vD=aD; vec3 p=position; p.x+=cameraPosition.x*(1.-.10/aD*.4); p.z+=cameraPosition.z*(1.-.10/aD*.4); vec4 v=projectionMatrix*viewMatrix*vec4(p,1.); gl_Position=vec4(v.xy,v.w*(.999998-(6400.-length(position.xz))*7e-9),v.w); }',
    fragmentShader: `precision highp float; in vec3 vN,vP; in float vD; out vec4 o; uniform vec3 uSunDir,uSunCol,uSkyUp,uSkySide,uSkyBack,uHor,uGlow; uniform float uGain; uniform vec4 uMist; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 N=normalize(vN); vec3 q=vP*.0022; mat2 r1=mat2(.8,-.6,.6,.8),r2=mat2(.28,-.96,.96,.28); vec2 w=vec2(n(q.xz*5.+q.y),n(q.zx*5.-q.y))*.35; float a=n(r1*q.xz*3.+q.y*1.7+w)+.5*n(r2*q.xz*7.3+q.y*2.9+w)+.25*n(r1*q.xz*19.+q.y*7.),b=n(r2*q.xz*4.-q.y*3.1+w)+.5*n(r1*q.xz*11.+q.y*9.); N=normalize(N+vec3(a-.87,.0,b-.75)*.80); float sl=normalize(vN).y+.30*(a-.87)+.14*(b-.75); float rock=smoothstep(.70,.52,sl)*smoothstep(-200.,60.,vP.y); vec3 alb=mix(vec3(.80,.86,.95),vec3(.20,.21,.26),rock*.85); float nl=max(dot(N,uSunDir),0.)*smoothstep(-.15,.25,dot(normalize(vN),uSunDir)); vec3 d=normalize(vP-vec3(0.,120.,0.)); float s=dot(normalize(d.xz),normalize(uSunDir.xz)); vec3 sky=mix(mix(uSkyBack,uSkySide,.5+.5*s),uSkyUp,.55); vec3 c=alb*(uSunCol*nl+sky*.85);
        vec3 air=mix(uHor,uHor+uGlow*.5,smoothstep(.2,1.,s)); c=mix(c,air,.16+.50*vD); float m=smoothstep(60.,-150.,vP.y-90.*(n(d.xz*9.+vP.y*.004)-.5)); c=mix(c,(uSunCol*.20+sky*.9)*uMist.rgb,m*uMist.w); o=vec4(c*uGain,1.); }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = -5; M.userData.noMirror = true; M.mist = u.uMist; return M;
}
void LIFT; void LEN; void LU; void atan2;
