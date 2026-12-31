// Water where no daylight comes, for worlds that use gfx/under.js: silt that is stirred up and hangs, slow snow that only shows in a lamp, the lamp's own cone,
// and lights that belong to somebody. All of it knows the two lamps of sea.beam() and the depth at which the day ends (night in Under).
//
//   const silt = new Silt(R, sea, { count: 120, color: [.62, .56, .48] });  silt.puff(x, y, z, how much, up)   silt.update(dt)
//   const snow = new Snow(R, sea, { count: 520 });                          snow.set(0..1)
//   const cone = new Cone(R, sea);                                          cone.aim(i, x, y, z, dx, dy, dz, length, half angle, [r, g, b])
//   const dots = new Dots(R, sea, 300);  dots.put(i, x, y, z, [r, g, b], size)   dots.done()   dots.k = 0..1 for all of them together
import * as THREE from 'three';
import { COMMON } from './glsl.js';
const V = a => new THREE.Vector3(...a), n = v => ({ value: v }), { sin, cos, max, min, exp, random, PI } = Math;
// how bright it is at a place: what is left of the day, and the lamps
export const LIT = /* glsl */`uniform vec3 uSeaK,uSeaUp; uniform vec4 uNite,uBeamP[2],uBeamD[2]; uniform vec3 uBeamC[2];
float nite(float y){ return mix(1.,uNite.z,smoothstep(uNite.x,uNite.y,-y)); }
vec3 beams(vec3 p){ vec3 s=vec3(0.); for(int i=0;i<2;i++){ vec4 l=uBeamP[i]; if(l.w<=0.) continue; vec3 r=p-l.xyz; float d=length(r)+.001,c=dot(r/d,uBeamD[i].xyz),o=uBeamD[i].w; s+=uBeamC[i]*smoothstep(o,mix(o,1.,.55),c)*max(0.,1.-d/l.w)*exp(-uSeaK*d*.6)/(1.+d*d*.012); } return s; }`;
const PICK = sea => { const u = sea.u; return { uSeaK: u.uSeaK, uSeaUp: u.uSeaUp, uNite: u.uNite, uBeamP: u.uBeamP, uBeamD: u.uBeamD, uBeamC: u.uBeamC }; };
const quads = c => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = c; return g; };

export class Silt {
  constructor(R, sea, o = {}) {
    const c = this.n = Math.round((o.count || 120) * (R.quality.grass * .4 + .7)), g = this.g = quads(c); this.q = Array.from({ length: c }, () => ({ l: 0 })); this.i = 0; this.A = new THREE.InstancedBufferAttribute(new Float32Array(c * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(c * 2), 2); for (const a of [this.A, this.B]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.A); g.setAttribute('aL', this.B);
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, uniforms: { ...PICK(sea), uC: n(V(o.color || [.62, .56, .48])), uTime: R.U.uTime, uGain: R.U.uGain }, vertexShader: COMMON + LIT + 'in vec4 aP; in vec2 aL; uniform vec3 uC; out vec2 q; out vec4 c; void main(){ q=position.xy; float a=aL.y,s=sin(a),k=cos(a); vec2 e=mat2(k,s,-s,k)*position.xy*aP.w; vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 w=aP.xyz+r*e.x+u*e.y; float d=length(aP.xyz-cameraPosition); vec3 l=(uSeaUp*1.5+.16)*exp(min(aP.y,0.)*.018)*nite(aP.y)+beams(aP.xyz)*.34+.004; c=vec4(uC*l*exp(-uSeaK*d*.6),aL.x*smoothstep(.5,2.6,d)); gl_Position=aL.x>.003?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.); }',
      fragmentShader: COMMON + 'uniform float uGain; in vec2 q; in vec4 c; out vec4 o; void main(){ float r=length(q); float f=vn(q*2.6+c.rg*40.)*.55+vn(q*5.7+7.)*.45; float a=smoothstep(1.,.15,r+.35*(f-.5))*(.35+.75*f)*c.a; if(a<.004) discard; o=vec4(c.rgb*(.75+.5*f)*uGain,a); }' });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 24; this.m.visible = false; R.fx.add(this.m);
  }
  // k: how much, up: how it goes at first
  puff(x, y, z, k = 1, up = .25, wide = .6) { const q = this.q[this.i = (this.i + 1) % this.n], a = random() * 6.3, v = random() * wide; Object.assign(q, { x: x + cos(a) * .2 * wide, y, z: z + sin(a) * .2 * wide, vx: cos(a) * v, vy: up * (.6 + .8 * random()), vz: sin(a) * v, s: .22 + .30 * random(), g: .30 + .5 * random(), l: 1, k: min(1, k) * (.7 + .3 * random()), a, w: (random() - .5) * .5, f: .20 + .16 * random() }); }
  update(dt) { let on = false; const A = this.A.array, B = this.B.array; this.q.forEach((q, i) => { if (q.l > 0) { on = true; q.l -= dt * q.f; const e = exp(-dt * 1.4); q.vx *= e; q.vy *= e; q.vz *= e; q.x += q.vx * dt; q.y += (q.vy - .03) * dt; q.z += q.vz * dt; q.s += q.g * dt * (.35 + q.l); q.a += q.w * dt; } const j = i * 4; A[j] = q.x || 0; A[j + 1] = q.y || 0; A[j + 2] = q.z || 0; A[j + 3] = q.s || 0; B[i * 2] = q.l > 0 ? min(1, (1 - q.l) * 7) * q.l * .62 * q.k : 0; B[i * 2 + 1] = q.a || 0; }); this.A.needsUpdate = this.B.needsUpdate = true; this.m.visible = on; }
}

export class Snow {
  constructor(R, sea, o = {}) {
    const c = Math.round((o.count || 520) * (R.quality.grass * .4 + .7)), g = quads(c), a = new Float32Array(c * 4), S = (o.box || 20).toFixed(1); for (let i = 0; i < a.length; i++) a[i] = random(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); this.k = n(0);
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...PICK(sea), uTime: R.U.uTime, uK: this.k }, vertexShader: COMMON + LIT + `in vec4 aR; uniform float uK; out vec2 q; out vec3 c; void main(){ q=position.xy; float S=${S}; vec3 p=aR.xyz*S+vec3(sin(uTime*.17+aR.y*40.)*.5,-uTime*(.05+.09*aR.w),cos(uTime*.15+aR.x*50.)*.5),o=cameraPosition-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])*S*.42; vec3 w=mod(p-o+S*.5,S)+o-S*.5; float d=length(w-cameraPosition),s=max(.009*(.4+aR.w*aR.w*1.6),d*.0009); vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); c=(beams(w)*.8+vec3(.004,.010,.016))*uK*smoothstep(.35,1.4,d)*smoothstep(S*.5,S*.36,d)*exp(-uSeaK*d); gl_Position=uK>.01?projectionMatrix*viewMatrix*vec4(w+(r*position.x+u*position.y)*s,1.):vec4(2.,2.,2.,1.); }`, fragmentShader: 'precision highp float; in vec2 q; in vec3 c; out vec4 o; void main(){ float r=length(q); o=vec4(c*(smoothstep(1.,0.,r)*.7+smoothstep(.4,0.,r)*.9),1.); }' });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 22; this.m.visible = false; R.fx.add(this.m);
  }
  set(k) { this.k.value = k; this.m.visible = k > .01; }
}

export class Cone {
  constructor(R, sea) {
    const N = 28, L = 7, P = [], T = [], I = []; for (let j = 0; j <= L; j++) for (let i = 0; i <= N; i++) { const a = i / N * 2 * PI, t = (j / L) ** 1.4; P.push(cos(a), sin(a), t); T.push(i / N, t); } for (let j = 0; j < L; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i; I.push(q, q + 1, q + N + 2, q, q + N + 2, q + N + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I);
    this.list = [0, 1].map(() => { const u = { ...PICK(sea), uTime: R.U.uTime, uA: n(V([0, 0, 0])), uD: n(V([0, 0, 1])), uS: n(new THREE.Vector3(1, 1, .12)), uC: n(V([0, 0, 0])) }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u,
      vertexShader: 'uniform vec3 uA,uD,uS,uSeaK; out vec3 w,nn; out float t; void main(){ t=position.z; vec3 s=normalize(cross(uD,vec3(.02,1.,.01))),v=cross(s,uD); vec3 e=s*position.x+v*position.y; w=uA+uD*t*uS.x+e*(uS.z+t*uS.x*uS.y); nn=normalize(e-uD*uS.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: COMMON + 'uniform vec3 uC,uSeaK; in vec3 w,nn; in float t; out vec4 o; void main(){ vec3 v=w-cameraPosition; float d=length(v); float f=abs(dot(normalize(nn),v/d)); float a=pow(f,1.15)*pow(1.-t,1.7)*smoothstep(0.,.02,t)*(.72+.5*vn(w.xz*.7+w.y*.5+uTime*.12)); o=vec4(uC*a*exp(-uSeaK*d*.8)*smoothstep(.3,1.6,d),1.); }' })); m.frustumCulled = false; m.renderOrder = 23; m.visible = false; R.fx.add(m); return { m, u }; });
  }
  aim(i, x, y, z, dx, dy, dz, len, half, c) { const { m, u } = this.list[i]; m.visible = c[0] + c[1] + c[2] > .004; u.uA.value.set(x, y, z); u.uD.value.set(dx, dy, dz); u.uS.value.set(len, Math.tan(half), .12); u.uC.value.set(...c); }
  hide() { for (const c of this.list) c.m.visible = false; }
}

export class Dots {
  constructor(R, sea, c, o = {}) {
    this.n = c; const g = this.g = new THREE.BufferGeometry(); this.P = new Float32Array(c * 3); this.C = new Float32Array(c * 4); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.C, 4)); this.u = { uRes: R.U.uRes, uTime: R.U.uTime, uSeaK: sea.u.uSeaK, uK: n(1) };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u, vertexShader: 'in vec4 aC; uniform vec2 uRes; uniform vec3 uSeaK; uniform float uTime,uK; out vec3 c; void main(){ vec4 v=viewMatrix*vec4(position,1.); float d=length(v.xyz); float s=uRes.y*aC.w*3.2/max(.6,-v.z); c=aC.rgb*uK*exp(-uSeaK*d*.42)*(.78+.22*sin(uTime*1.6+position.x*3.+position.z))*min(1.,s*.5+.25); gl_Position=aC.w>0.&&v.z<0.?projectionMatrix*v:vec4(2.,2.,2.,1.); gl_PointSize=clamp(s,2.,90.); }', fragmentShader: 'precision highp float; in vec3 c; out vec4 o; void main(){ float r=length(gl_PointCoord-.5)*2.; o=vec4(c*(exp(-r*r*7.)*1.5+pow(max(0.,1.-r),2.)*.35),1.); }' });
    this.m = new THREE.Points(g, m); this.m.frustumCulled = false; this.m.renderOrder = 23; this.m.visible = o.on ?? true; R.fx.add(this.m);
  }
  set k(v) { this.u.uK.value = v; } get k() { return this.u.uK.value; }
  put(i, x, y, z, c, s) { const p = i * 3, q = i * 4; this.P[p] = x; this.P[p + 1] = y; this.P[p + 2] = z; if (c) { this.C[q] = c[0]; this.C[q + 1] = c[1]; this.C[q + 2] = c[2]; } if (s !== undefined) this.C[q + 3] = s; }
  done(col) { this.g.attributes.position.needsUpdate = true; if (col) this.g.attributes.aC.needsUpdate = true; }
}
void max;
