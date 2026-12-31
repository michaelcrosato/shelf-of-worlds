// A river that runs: a line with width, fall, pace and roughness. The same few numbers give the shape of its surface (smooth tongues over a step, waves that stand still below it, the cushion
// before a stone and the hole behind it, a tilt in every bend), the way it flows at each place, and how white it is. The picture is made from them, and so is whatever floats.
//
//   const V = new River({
//     line: [[x, z, half width], ...],              // from the source down
//     level: [[s, y], ...],                         // how high it lies, by metres along it. In between it is smooth
//     pace: [[s, metres a second], ...], chop: [[s, 0..1], ...],
//     drops: [{ s, h, len, q, w }],                 // a step: how much lower, over how many metres, where the smooth tongue is (q metres to the left of the middle) and how wide
//     stones: [{ s, q, r, h }]                      // what stands in it, r metres round, h above the water
//   });
//   V.near(x, z)          { s, q, w, x, z, tx, tz, bend }: how far along, how far left of the middle, half width there, the middle itself, the way it goes
//   V.flow(s, q, t)       { y, u, v, foam, amp }: the surface there, metres a second along and to the left, 0..1.3 white. t: with the small waves of this moment
//   V.at(x, z, t)         the same from a place, with vx, vz (the flow in the world) and nx, nz (which way the surface leans)
//   V.mesh(s0, s1, { ds, cols, out })             the surface of one stretch
//   riverWater(R, { ... })                        what it is drawn with. See there
//   V.levels(map, n)      a picture of the ground's height and the water's, for R.U.uGround: green is the water. UNDER then makes everything below the water look so
import * as THREE from 'three';
import { COMMON, SUN } from './glsl.js';
const { sin, cos, max, min, abs, hypot, exp, PI, floor, sqrt, sign } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), sm = t => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t,
  G = v => exp(-v * v);
// a table [[s, value], ...] read smoothly
const table = L => { let k = 0; return s => { if (s <= L[0][0]) return L[0][1]; const n = L.length; if (s >= L[n - 1][0]) return L[n - 1][1]; while (k > 0 && L[k][0] > s) k--; while (k < n - 2 && L[k + 1][0] <= s) k++;
  const a = L[k], b = L[k + 1]; return lerp(a[1], b[1], sm((s - a[0]) / (b[0] - a[0]))); }; };

export class River {
  constructor(o) {
    this.o = o; const P = o.line, L = []; const fine = 14;
    for (let i = 0; i < P.length - 1; i++) { const p = P[max(0, i - 1)], a = P[i], b = P[i + 1], q = P[min(P.length - 1, i + 2)]; for (let k = 0; k < fine; k++) { const t = k / fine, u = t * t, w = u * t;
      L.push([0, 1, 2].map(e => .5 * (2 * a[e] + (b[e] - p[e]) * t + (2 * p[e] - 5 * a[e] + 4 * b[e] - q[e]) * u + (3 * a[e] - p[e] - 3 * b[e] + q[e]) * w))); } } L.push(P.at(-1).slice(0, 3));
    // one point a metre: X, Z, half width, direction, how much it bends (1 / metres, to the left of the way it goes is over 0)
    const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const n = this.n = floor(D.at(-1)) + 1; this.len = n - 1; const F = () => new Float32Array(n);
      this.X = F(); this.Z = F(); this.W = F(); this.TX = F(); this.TZ = F(); this.K = F(); let j = 0;
    for (let i = 0; i < n; i++) { while (j < D.length - 2 && D[j + 1] < i) j++; const t = (i - D[j]) / (D[j + 1] - D[j] || 1); this.X[i] = lerp(L[j][0], L[j + 1][0], t); this.Z[i] = lerp(L[j][1], L[j + 1][1], t);
      this.W[i] = lerp(L[j][2], L[j + 1][2], t); }
    for (let i = 0; i < n; i++) { const a = max(0, i - 2), b = min(n - 1, i + 2), dx = this.X[b] - this.X[a], dz = this.Z[b] - this.Z[a], l = hypot(dx, dz); this.TX[i] = dx / l; this.TZ[i] = dz / l; } const K = F();
      for (let i = 0; i < n; i++) { const a = max(0, i - 4), b = min(n - 1, i + 4); K[i] = (this.TX[b] * this.TZ[a] - this.TZ[b] * this.TX[a]) / max(1, b - a); } for (let i = 0; i < n; i++) { let s = 0, c = 0;
      for (let k = -7; k <= 7; k++) { const e = K[i + k]; if (e !== undefined) { s += e; c++; } } this.K[i] = s / c; }
    this.level = table(o.level); this.pace = table(o.pace); this.chop = table(o.chop || [[0, 0]]); this.drops = o.drops || []; this.cells = new Map(); this.C = 12; this.e = {}; this.f = {};
    this.stones = []; for (const q of o.stones || []) this.stone(q);
  }
  // what stands in the water is kept by every 8 metres of its length
  stone(q) { if (q.s === undefined) { const e = this.near(q.x, q.z); q.s = e.s; q.q = e.q; } if (q.x === undefined) { const p = this.place(q.s, q.q); q.x = p[0]; q.z = p[1]; } this.stones.push(q); this.by ||= [];
    for (let k = max(0, floor((q.s - 5 * q.r - 4) / 8)); k <= floor((q.s + 14 * q.r + 6) / 8); k++) (this.by[k] ||= []).push(q); return q; }
  // a place in the world from metres along and metres to the left
  place(s, q = 0) { const f = clamp(s, 0, this.len), i = min(this.n - 2, floor(f)), t = f - i, tx = lerp(this.TX[i], this.TX[i + 1], t), tz = lerp(this.TZ[i], this.TZ[i + 1], t), l = hypot(tx, tz) || 1, over = s - f;
    return [lerp(this.X[i], this.X[i + 1], t) + tz / l * q + tx / l * over, lerp(this.Z[i], this.Z[i + 1], t) - tx / l * q + tz / l * over, tx / l, tz / l]; }
  width(s) { const f = clamp(s, 0, this.len), i = min(this.n - 2, floor(f)); return lerp(this.W[i], this.W[i + 1], f - i); }
  bend(s) { const f = clamp(s, 0, this.len), i = min(this.n - 2, floor(f)); return lerp(this.K[i], this.K[i + 1], f - i); }
  // the nearest reach is looked for among those that can be the nearest to this square of the ground. far: only as far off as this matters
  near(x, z, out = {}) {
    const C = this.C, a = floor(x / C), b = floor(z / C), key = a * 8192 + b; let L = this.cells.get(key); if (!L) { const cx = (a + .5) * C, cz = (b + .5) * C, D = []; let m = 1e9;
      for (let i = 0; i < this.n; i += 4) { const d = hypot(this.X[i] - cx, this.Z[i] - cz); D.push(d); if (d < m) m = d; } L = []; for (let k = 0; k < D.length; k++) if (D[k] < m + C * 1.5 + 4) L.push(k * 4);
      this.cells.set(key, L); }
    let bi = L[0], bd = 1e18; for (let k = 0; k < L.length; k++) { const i = L[k], dx = this.X[i] - x, dz = this.Z[i] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } } for (let i = max(0, bi - 3),
      e = min(this.n - 1, bi + 3); i <= e; i++) { const dx = this.X[i] - x, dz = this.Z[i] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } }
    const i = min(this.n - 1, bi), tx = this.TX[i], tz = this.TZ[i], dx = x - this.X[i], dz = z - this.Z[i], al = dx * tx + dz * tz, s = i + clamp(al, i ? -.5 : -1e4, i < this.n - 1 ? .5 : 1e4), q = dx * tz - dz * tx; out.s = s;
      out.q = q; out.w = this.width(s); out.x = this.X[i]; out.z = this.Z[i]; out.tx = tx; out.tz = tz; out.bend = this.K[i]; return out;
  }
  // how high the water lies in the middle, steps included
  base(s) { let y = this.level(s); for (const d of this.drops) y -= d.h * sm((s - d.s) / d.len); return y; }
  flow(s, q, t, o = this.f) {
    const w = this.width(s), k = this.bend(s), U = this.pace(s), chop = this.chop(s), c = q / w, lean = clamp(k * w * 1.7, -.5, .5), cc = c + lean * (1 - c * c), prof = abs(cc) < 1 ? 1 - abs(cc) ** 3 : 0;
      let u = U * (.22 + .95 * prof) * (abs(c) > 1.02 ? .5 : 1), v = -lean * U * .22 * prof, y = this.base(s) - k * u * u * .10 * q, foam = chop * .34 + .22 * chop * sm((abs(c) - .74) / .2),
      amp = (.025 + .16 * chop) * (1 - .6 * sm((abs(c) - .8) / .2));
    // steps: a smooth tongue that narrows to a point, folds along its edges, then waves that stand still
    for (const d of this.drops) { const a = s - d.s, L = d.len; if (a < -7 || a > L + 46) continue; const qd = q - (d.q || 0), W = d.w || w * .6, on = sm((a + 7) / 7), T = clamp((a + 3) / (L + 5)), wt = W * (1.12 - 1.0 * T);
      u += on * (1.5 + d.h * .95) * exp(-max(0, a - L) / 13) * (.35 + .65 * prof); const e = abs(qd) - wt; if (a < L + 5) { y += .20 * d.h * on * G(e / .62) * (1 - .3 * T);
      foam += on * (sm(e / .9 + .35) * .95 * sm((a + 3) / 3.5) + .5 * G(e / .4)) - .5 * on * sm(-e / .9); if (e < 0) amp *= .35; v -= sign(qd) * on * .9 * G((e - .4) / 1.2); }
      if (a > L - 1) { const b = a - L - .5, A = d.h * .40 * min(1, (b + 1.5) / 1.5) * exp(-b / 11), wl = 4.6 + d.h * .7, ph = 2 * PI * b / wl, r = .5 - .5 * cos(ph), wide = G(qd / (W * 1.15 + b * .08));
        y += A * wide * (1.7 * r ** 1.6 - .62); foam += exp(-b / 15) * (.42 + .62 * sm((r - .45) / .5)) * (.45 + .55 * wide); amp += .10 * exp(-b / 16) * d.h; } }
    // stones: the water parts before them, stands up, falls into a hole behind them and trails away in two white seams
    const N = this.by?.[floor(s / 8)]; if (N) for (let i = 0; i < N.length; i++) { const S = N[i], r = S.r, a = s - S.s, b = q - S.q, R2 = a * a + b * b; if (a < -5 * r - 2 || a > 13 * r + 5 || abs(b) > 6 * r + 2) continue;
      const Q = min(5, max(u, U * .7)), P = r * r / max(R2, r * r * .8), side = b / r, d = a / r;
      if (R2 < 25 * r * r) { const e = P / max(R2, r * r * .8), z = d > 0 ? .55 : 1; v -= Q * e * 2 * a * b * (d > 0 ? .5 : 1) * .9; u -= Q * e * (a * a - b * b) * z * .9; }
      y += min(.6, .036 * Q * Q) * G((d + 1.12) / .55) * G(side / 1.05) - min(.75, .046 * Q * Q) * sqrt(min(1.4, r)) * G((d - 1.42) / .62) * G(side / .82) + min(.4, .022 * Q * Q) * G((d - 2.9) / .8) * G(side / .8);
        const f = min(1, Q / 3.4) ** 1.5, long = exp(-max(0, a) / (r * 3.2 + Q * .9));
      if (d > .2) { const wk = .72 + .10 * d; foam += f * long * (.85 * G(side / wk) * sm((d - .4) / .8) + .75 * G((abs(side) - wk * 1.12) / .26)); u *= 1 - 1.12 * G((d - 1.5) / 1.5) * G(side / .85);
        amp += .05 * f * long * G(side / 1.2); } else foam += .7 * f * G((d + .75) / .5) * G(side / 1.0); }
    // the small waves of this moment run on down
    if (t !== undefined) y += amp * (.52 * sin(1.35 * s - 2.9 * t + .7 * q) + .34 * sin(2.25 * s + 1.15 * q - 3.7 * t) + .24 * sin(.62 * s - 1.55 * q - 2.1 * t));
    o.y = y; o.u = u; o.v = v; o.foam = clamp(foam, 0, 1.35); o.amp = amp; o.c = c; o.w = w; return o;
  }
  at(x, z, t, o = {}) { const e = this.near(x, z, this.e), s = e.s, q = e.q, f = this.flow(s, q, t, o), h = .45, tx = e.tx, tz = e.tz, y = o.y, u = o.u, v = o.v, foam = o.foam, amp = o.amp,
    a = (this.flow(s + h, q, t, this.f).y - y) / h, b = (this.flow(s, q + h, t, this.f).y - y) / h; o.y = y; o.u = u; o.v = v; o.foam = foam; o.amp = amp; o.s = s; o.q = q; o.w = e.w; o.tx = tx; o.tz = tz; o.bend = e.bend;
    o.vx = tx * u + tz * v; o.vz = tz * u - tx * v; o.nx = -(tx * a + tz * b); o.nz = -(tz * a - tx * b); void f; return o; }
  // the surface from s0 to s1: ds metres between rows, cols across. out: how far over the edge it goes on under the bank. deep(x, z): the ground under it, for its colour at the edges
  mesh(s0, s1, o = {}) {
    const ds = o.ds || 1, m = o.cols || 20, out = o.out ?? 1.08, n = Math.ceil((s1 - s0) / ds), V = (n + 1) * (m + 1), P = new Float32Array(V * 3), F = new Float32Array(V * 4), S = new Float32Array(V * 3),
      T = new Float32Array(V * 4), I = [], f = {}, g = this.f; let k = 0;
    for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, w = this.width(s) * out + (o.over || 0); for (let j = 0; j <= m; j++, k++) { const c = 2 * j / m - 1, q = -(c * (.80 + .20 * abs(c))) * w, p = this.place(s, q);
      this.flow(s, q, undefined, f); const y = f.y, h = .5, a = (this.flow(s + h, q, undefined, g).y - this.flow(s - h, q, undefined, g).y) / (2 * h),
      b = (this.flow(s, q + h, undefined, g).y - this.flow(s, q - h, undefined, g).y) / (2 * h), gy = o.deep ? o.deep(p[0], p[1]) : -9; P[k * 3] = p[0]; P[k * 3 + 1] = y; P[k * 3 + 2] = p[1]; F[k * 4] = f.u; F[k * 4 + 1] = f.v;
      F[k * 4 + 2] = f.foam; F[k * 4 + 3] = max(0, y - gy); S[k * 3] = s; S[k * 3 + 1] = q; S[k * 3 + 2] = f.amp; T[k * 4] = p[2]; T[k * 4 + 1] = p[3]; T[k * 4 + 2] = a; T[k * 4 + 3] = b; } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
    const G_ = new THREE.BufferGeometry(); G_.setAttribute('position', new THREE.BufferAttribute(P, 3)); G_.setAttribute('aF', new THREE.BufferAttribute(F, 4)); G_.setAttribute('aS', new THREE.BufferAttribute(S, 3));
      G_.setAttribute('aT', new THREE.BufferAttribute(T, 4)); G_.setIndex(I); G_.computeBoundingSphere(); return G_;
  }
  // the ground's height (red) and the water's (green) over a map, for uGround. In rows, so that it can be made a little at a time
  *levels(R, map, n, dry = -60) { const H = THREE.DataUtils.toHalfFloat, h = new Uint16Array(n * n * 4), [x0, z0] = map.org, [w, d] = map.size, e = {};
    for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const x = x0 + (i + .5) / n * w, z = z0 + (j + .5) / n * d, k = (j * n + i) * 4; this.near(x, z, e); h[k] = H(map.height(x, z, e));
    h[k + 1] = H(abs(e.q) < e.w + 14 ? this.base(e.s) : dry); } if (j % 6 === 5) yield; } const t = new THREE.DataTexture(h, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true; return t; }
}

// ---- everything under the water takes its colour from how much of it lies between. Put UNDER into the shader of a surface just before its colour is written (see dress in a world's look), with
// uGround from levels(). It works with vP, col, uGain and the light of SUN. body: the colour of deep water
export const UNDER = /* glsl */`{ float wl=textureLod(uGround,mapUV(vP.xz),0.).g-vP.y; if(wl>0.){ vec3 vw=normalize(cameraPosition-vP); float wp=wl*(.55+.95/max(.30,abs(vw.y))); vec3 wk=exp(-wp*vec3(.34,.135,.170));
  float cz=vn(vP.xz*.9+vec2(uTime*.23,uTime*.17)),ca=pow(1.-abs(sin(cz*9.4+uTime*.6)),4.)*exp(-wl*.35); col*=1.+1.25*ca*clamp(uSunDir.y*2.2,0.,1.); vec3 wb=WATERBODY*(uSunCol*(.30+.5*uSunDir.y)+uSkyUp*1.5+uFill*4.);
  col=mix(wb,col*vec3(.86,.97,.94),wk); } }`;

const KEYS = ['uTime', 'uWind', 'uGain', 'uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK', 'uVis', 'uBounce', 'uGround', 'uMap', 'uCloudSh', 'uEnv',
  'uEnvOn', 'uRefl', 'uRes'];
// what the surface is drawn with. o: { mirror: 1 when R.mirror is on in this world, body: 'vec3(...)' the same as WATERBODY }. m.mir.value: [height of the mirror, how much of it, 0, 0]. m.ring(x, z, k): a ring where something fell in
export function riverWater(R, o = {}) {
  const u = {}; for (const k of KEYS) u[k] = R.U[k]; u.uMir = { value: new THREE.Vector4(0, 0, 0, 0) }; u.uRings = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)) };
    u.uTone = { value: new THREE.Vector4(1, 1, 1, 1e6) };
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, defines: R.quality.soft4 ? { SOFT4: 1 } : {}, transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: COMMON + /* glsl */`in vec4 aF,aT; in vec3 aS; out vec3 vP; out vec4 vF,vS,vT; void main(){ vec3 p=position; float s=aS.x,q=aS.y,t=uTime;
      p.y+=aS.z*(.52*sin(1.35*s-2.9*t+.7*q)+.34*sin(2.25*s+1.15*q-3.7*t)+.24*sin(.62*s-1.55*q-2.1*t)); vP=p; vF=aF; vS=vec4(aS,0.); vT=aT; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: COMMON + SUN + /* glsl */`in vec3 vP; in vec4 vF,vS,vT; out vec4 o; uniform samplerCube uEnv; uniform sampler2D uRefl; uniform vec2 uRes; uniform float uGain,uEnvOn; uniform vec4 uMir,uRings[8],uTone;
    float hh(vec2 q){ return vn(q)*.62+vn(q*2.7+4.3)*.27; } float ff(vec2 q){ return vn(q)*.5+vn(q*2.3+7.1)*.32+vn(q*vec2(5.1,4.6)+2.7)*.22; }
    void main(){ vec3 V=cameraPosition-vP; float dist=length(V); V/=dist; vec2 fl=vF.xy; float sp=length(fl);
      // carried along by the flow in two layers that take turns, so that nothing is ever drawn out too far
      float p0=fract(uTime*.42),p1=fract(p0+.5),bl=abs(p0*2.-1.); 
      // past uTone.w the water is wide and slow: its ripples lie on plain ground there, since the river's own lines crowd together inside a bend
      bool wd=vS.x>uTone.w; vec2 p=wd?vP.xz:vS.xy; if(wd) fl=vec2(vT.x*fl.x+vT.y*fl.y,vT.y*fl.x-vT.x*fl.y); vec2 a=p-fl*(p0-.5)*2.38,b=p-fl*(p1-.5)*2.38+vec2(17.3,5.1); vec2 sc=wd?vec2(.92):vec2(.74,1.02);
        /* the scale must stay the same all over: these numbers are hundreds of metres, and the least change would drag them out into lines */
      float e=.09,far=smoothstep(14.,90.,dist); vec2 A=a*sc,B=b*sc; float h0=mix(hh(A),hh(B),bl); vec2 g=vec2(mix(hh(A+vec2(e,0.)),hh(B+vec2(e,0.)),bl)-h0,mix(hh(A+vec2(0.,e)),hh(B+vec2(0.,e)),bl)-h0)/e*sc;
        if(wd) g=vec2(vT.x*g.x+vT.y*g.y,vT.y*g.x-vT.x*g.y); g*=smoothstep(0.,5.,abs(vS.x-uTone.w));
        /* what is smaller than a dot of the picture is left out: how much of the water one dot covers, seen this flat */ float fp=dist*.0017/max(V.y,.012),keep=1./(1.+fp*fp*14.);
        float ch=(.085+.060*min(sp,4.)+.30*clamp(vF.z,0.,1.))*uTone.x*keep;
        { float wv=vn(vP.xz*.083)*6.+vn(vP.xz*.21+7.)*2.2,s=vS.x+wv,q=vS.y-wv*.7,t=uTime,c1=.52*cos(1.35*s-2.9*t+.7*q),c2=.34*cos(2.25*s+1.15*q-3.7*t),c3=.24*cos(.62*s-1.55*q-2.1*t);
        g=g*ch+vT.zw+vec2(1.35*c1+2.25*c2+.62*c3,.7*c1+1.15*c2-1.55*c3)*vS.z*(.15+.95*vn(p*.23+vec2(-t*.3,t*.07)))/(1.+fp*fp*9.); }
      vec2 gw=vec2(vT.x*g.x+vT.y*g.y,vT.y*g.x-vT.x*g.y); // from along and across into the world
      for(int i=0;i<8;i++){ vec4 r=uRings[i]; float age=uTime-r.z; if(age<0.||age>3.2) continue; vec2 k=vP.xz-r.xy; float l=length(k); gw+=k/(l+.01)*sin((l-age*1.35)*11.)*exp(-abs(l-age*1.35)*2.8)*exp(-age*1.2)*r.w*.34; }
      vec3 N=normalize(vec3(-gw.x,1.,-gw.y)); float nv=clamp(dot(N,V),0.,1.),F=.022+.978*pow(1.-nv,5.); F=mix(F,min(F,.72),.35);
      float s=sunShadow(vP,vec3(0.,1.,0.)); vec4 vis=skyVis(vP,.3); vec3 sky=skyLight(vec3(0.,1.,0.),vis);
      vec3 r=reflect(-V,N); r.y=abs(r.y)+.02; vec3 env=mix(sky*.45,textureLod(uEnv,normalize(r),1.2+min(fp,1.)*1.5).rgb*uEnvOn,clamp(vis.w*1.5,0.,1.)*uEnvOn);
      #ifdef MIRROR
      float mk=uMir.y*smoothstep(.55,.12,abs(vP.y-uMir.x)); if(mk>.01){ vec2 su=gl_FragCoord.xy/uRes; su.y=1.-su.y; vec2 of=(viewMatrix*vec4(gw.x,0.,gw.y,0.)).xz*(.10+.32/(1.+dist*.10));
        vec2 q=clamp(su+vec2(-of.x*.8,of.y),.002,.998); vec4 rf=textureLod(uRefl,q,clamp(.4+min(fp,1.5)*1.3+length(gw)*2.,0.,3.)); env=mix(env,rf.rgb,mk); }
      #endif
      // white: thin lace where there is little of it, torn sheets where there is a lot
      vec2 fs=wd?vec2(1.1):vec2(.62,1.7); float n=mix(ff(a*fs),ff(b*fs),bl),k=vF.z; k+=.30*smoothstep(.34,.02,vF.w)*smoothstep(.3,1.2,sp);
        float fo=smoothstep(1.06-k*.92,1.30-k*.62,n+.10)*smoothstep(.02,.16,k),lace=smoothstep(.055,.0,abs(n-.52+.10*k))*smoothstep(.05,.45,k)*keep; fo=clamp(fo+lace*.55*(1.-fo),0.,1.);
      vec3 H=normalize(uSunDir+V); vec3 Ng=normalize(vec3(-gw.x*1.25,1.,-gw.y*1.25)); float gl=pow(clamp(dot(Ng,H),0.,1.),mix(700.,130.,1.-keep))*mix(8.,3.6,1.-keep);
      vec3 li=uSunCol*s*(.26+.42*clamp(dot(N,uSunDir),0.,1.))+sky*.92+uFill; vec3 white=li*mix(vec3(.46,.62,.62),vec3(.95,.97,.95),smoothstep(.36,.80,n+k*.12));
      // fast water is full of air: a green glow of its own
      float air=clamp(vF.z*.55+(sp-2.2)*.05,0.,.62)*uTone.y; vec3 milk=(uSunCol*s*.42+sky*.9)*vec3(.17,.36,.31); float body=air*(1.-F);
      float al=clamp(F+body*(1.-F),0.,1.); vec3 col=env*F+milk*body; col=mix(col,white,fo*.94); al=mix(al,1.,fo*.94); col+=uSunCol*s*gl*(.35+F)*(1.-fo*.8); float sh=smoothstep(0.,.07,vF.w); al*=sh; col*=sh;
        o=vec4(min(col*uGain,vec3(40.)),al); }` });
  if (o.mirror) m.defines.MIRROR = 1; let i = 0; m.mir = u.uMir; m.tone = u.uTone; m.ring = (x, z, k = 1) => { u.uRings.value[i = (i + 1) % 8].set(x, z, R.time, k); }; return m;
}

// ---- spray: soft white puffs that tear apart, and drops. burst: thrown up at once. pour: a place that throws all the time, more the closer you are
//   const Y = new Spray(R, 220); Y.burst(x, y, z, { n: 12, up: 3, wide: 1.2, vx, vz, size: .5 }); Y.update(dt, camera)
export class Spray {
  constructor(R, n = 200) {
    this.n = n; this.R = R; this.P = new Float32Array(n * 4); this.Q = new Float32Array(n * 2); this.v = new Float32Array(n * 5); this.i = 0; this.live = 0; const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(this.P, 4);
      this.b = new THREE.InstancedBufferAttribute(this.Q, 2); g.setAttribute('iP', this.a); g.setAttribute('iQ', this.b); g.instanceCount = n;
    const u = {}; for (const k of KEYS) u[k] = R.U[k]; const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, defines: { SOFT4: 1 },
      vertexShader: COMMON + SUN + 'in vec4 iP; in vec2 iQ; out vec2 vQ; out vec3 vC; out vec3 vK; void main(){ float l=iQ.x; vec4 v=viewMatrix*vec4(iP.xyz,1.); float s=iP.w*(iQ.y<.5?.55+1.1*(1.-l):.10+.06*l); v.xy+=position.xy*s; vQ=position.xy; float k=sunShadow(iP.xyz,vec3(0.)); vec3 V=normalize(cameraPosition-iP.xyz); float th=pow(clamp(dot(-V,uSunDir)*.5+.5,0.,1.),4.); vC=uSunCol*k*(.26+.9*th)+uSkyUp*1.0+uFill; vK=vec3(l,iQ.y,iP.x+iP.z); gl_Position=l>0.?projectionMatrix*v:vec4(2.,2.,2.,1.); }',
      fragmentShader: COMMON + 'in vec2 vQ; in vec3 vC,vK; out vec4 o; uniform float uGain; void main(){ float r=length(vQ),a; if(vK.y<.5){ float n=vn(vQ*2.6+vK.z*9.)*.6+vn(vQ*6.+vK.z*5.)*.4; a=smoothstep(1.,.2,r)*smoothstep(.34+.30*(1.-vK.x),.80,n+.22*(1.-r))*vK.x*.85; } else a=smoothstep(1.,.3,r)*min(1.,vK.x*2.); if(a<.01) discard; o=vec4(vC*a*uGain,a); }' });
    const q = this.mesh = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 16; q.userData.noMirror = true; R.fx.add(q);
  }
  burst(x, y, z, o = {}) { const n = o.n || 10, w = o.wide ?? 1, up = o.up ?? 2.4; for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.n, a = Math.random() * 6.283, r = Math.random(), drop = k % 5 > 1;
    this.P.set([x + cos(a) * r * w * .4, y, z + sin(a) * r * w * .4, (o.size || .5) * (.7 + .7 * Math.random())], i * 4); this.Q[i * 2] = 1; this.Q[i * 2 + 1] = drop ? 1 : 0;
    this.v.set([cos(a) * r * w * 1.7 + (o.vx || 0), up * (.45 + .75 * Math.random()) * (drop ? 1.25 : .8), sin(a) * r * w * 1.7 + (o.vz || 0), drop ? 9.2 : 4.2, drop ? 1.05 : 1.35], i * 5); } this.live = 1.6; }
  update(dt) { this.mesh.visible = this.live > 0; if (this.live <= 0) return; this.live -= dt; const { P, Q, v } = this; for (let i = 0; i < this.n; i++) { if (Q[i * 2] <= 0) continue; const o = i * 5, p = i * 4;
    Q[i * 2] = max(0, Q[i * 2] - dt * v[o + 4]); v[o + 1] -= v[o + 3] * dt; P[p] += v[o] * dt; P[p + 1] += v[o + 1] * dt; P[p + 2] += v[o + 2] * dt; } this.a.needsUpdate = this.b.needsUpdate = true; }
}
