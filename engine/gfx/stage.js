// Stage lights: a handful of small lamps that come on, turn, change colour and go out again, for a place without a sun. A dark ride, a theatre, a cellar seen by lantern.
//
//   const stage = new Stage(R, { lamps: 6, shades: 6 });          in look(R), before anything is made
//   look: { stage, dress: (m, o) => stage.dress(m, o), haze: { ..., own: stage.haze } }
//   W.add(geo, { light: 'grid', stage: 1, cast: false, parent })  a surface these lamps fall on. People feel them too. breathe: 1 lets it swell and sink like a chest
//   each frame: stage.lamp(x, y, z, [r, g, b], strength, reach, { to: [x, y, z], wide, soft, shade: 1, first: 1 })   to: a cone that points there, wide: its half angle. shade: things in its way throw shadows
//               stage.shadow(x, y, z, r)  a round thing in the way;   stage.under([r, g, b], [r, g, b], floor)  what little light there is without lamps: from above, from below;   stage.show(eye)
//
//   new Apart(R, { out, into, holds: (x, y, z) => is it in there, haze })      two places in one scene that never see each other, each with a light of its own. The renderer asks before each picture
import * as THREE from 'three';
const { cos, hypot, max, min } = Math, V4 = () => new THREE.Vector4(), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('stage.js: the shader has changed: ' + a.slice(0, 50)); return s.replace(a, () => b); };
export const STAGE = (n, k) => /* glsl */`
uniform vec4 uStL[${n * 3}],uStO[${k}],uStA,uStG; // each lamp: place and reach | colour and where its cone is full | way and where its cone ends. Round things in the way. Light from above and how many lamps, from below and how many of them throw shadows
vec3 stLamp(int i,vec3 p,out vec3 l){ vec4 a=uStL[i*3],c=uStL[i*3+1],d=uStL[i*3+2]; vec3 q=a.xyz-p; float r2=dot(q,q),e=r2/(a.w*a.w),f=max(0.,1.-e*e); l=q*inversesqrt(max(r2,1e-4)); f=f*f/(r2+1.1); if(d.w>-1.5) f*=smoothstep(d.w,c.w,dot(-l,d.xyz)); return c.rgb*f; }
float stShade(vec3 p,vec3 q){ float s=1.,L=dot(q,q),sl=sqrt(L); for(int i=0;i<${k};i++){ vec4 o=uStO[i]; if(o.w<=0.) break; vec3 e=o.xyz-p; float t=dot(e,q)/L; if(t<=0.||t>=1.) continue; s*=mix(1.,smoothstep(.62,1.20,length(e-q*t)/o.w),smoothstep(0.,.6,t*sl/o.w-.95)); } return s; }
`;
export class Stage {
  constructor(R, o = {}) {
    this.R = R; const n = this.n = o.lamps || 6, k = this.k = o.shades || 6, A = m => ({ value: Array.from({ length: m }, V4) }); this.u = { uStL: A(n * 3), uStO: A(k), uStA: { value: V4() }, uStG: { value: V4() } }; this.f = { value: 0 }; this.L = []; this.O = []; this.live = 0; this.lit = 0; this.up = [0, 0, 0]; this.down = [0, 0, 0]; this.pool = [];
    const S = STAGE(n, k); this.glsl = S;
    this.haze = { uniforms: { ...this.u, uStF: this.f }, glsl: f => { f = swap(f, 'uniform sampler2D uDepth;', 'uniform sampler2D uDepth; uniform float uStF; ' + S.replace('precision', '') + ' '); f = swap(f, 'exp(-max(q.y,0.)*uHz.z)', 'exp(-max(q.y-uStF,0.)*uHz.z)'); return swap(f, 'float e=exp(-dn*dt);', `for(int k=0;k<${n};k++){ if(float(k)>=uStA.w) break; vec3 l; c+=stLamp(k,q,l)*.26*(1.+1.6*pow(max(0.,dot(-l,-r)),4.)); }\n          float e=exp(-dn*dt);`); } };
  }
  dress(m, o) {
    if (!o.stage && !o.crowd) return; Object.assign(m.uniforms, this.u); let f = m.fragmentShader; f = swap(f, 'void main(){', this.glsl + 'void main(){');
    f = swap(f, 'vec3 env=textureLod(', `if(uStA.w>0.){ vec3 e=mix(uStG.rgb,uStA.rgb,Nb.y*.5+.5)*vCol.a; float a2=rough*rough; a2=max(a2*a2,4e-3); for(int i=0;i<${this.n};i++){ if(float(i)>=uStA.w) break; vec3 l,c=stLamp(i,vP,l); if(c.r+c.g+c.b<2e-4) continue; if(float(i)<uStG.w) c*=stShade(vP,uStL[i*3].xyz-vP); float nl=dot(Nb,l); vec3 H=normalize(l+V); float nh=clamp(dot(Nb,H),0.,1.),D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.));
      e+=c*clamp(nl*.88+.12,0.,1.)*(.35+.65*vCol.a); col+=c*F*min(D,24.)*.20*clamp(nl*4.,0.,1.); } col+=dif*e; }
  vec3 env=textureLod(`); m.fragmentShader = f;
    if (o.breathe) { m.defines.BREATHE = 1; m.uniforms.uBreath = this.breath ||= { value: V4() }; m.vertexShader = swap(swap(m.vertexShader, 'void main(){', 'uniform vec4 uBreath; void main(){'), 'vUv=uv;', 'vUv=uv; { float b=sin(uBreath.x-dot(position.xz,uBreath.yz)),h=sin(clamp((position.y-uBreath.w)/3.4,0.,1.)*3.1416); p+=n*(.5+.5*b)*h*aCol.a*.30; } '); }
  }
  // ---- once a frame: begin() by itself after show()
  lamp(x, y, z, c, k, reach = 9, o = {}) { if (k <= .004) return; const q = this.pool[this.L.length] ||= { p: [0, 0, 0], c: [0, 0, 0], d: [0, 0, 0] }; q.p[0] = x; q.p[1] = y; q.p[2] = z; q.c[0] = c[0] * k; q.c[1] = c[1] * k; q.c[2] = c[2] * k; q.r = reach; q.k = k; q.shade = o.shade ? 1 : 0; q.first = o.first ? 1 : 0; if (o.to || o.way) { let a, b, e; if (o.to) { a = o.to[0] - x; b = o.to[1] - y; e = o.to[2] - z; } else [a, b, e] = o.way; const l = hypot(a, b, e) || 1; q.d[0] = a / l; q.d[1] = b / l; q.d[2] = e / l; const w = o.wide ?? .5; q.i = cos(w * (1 - (o.soft ?? .5))); q.o = cos(w); } else { q.d[0] = q.d[2] = 0; q.d[1] = -1; q.i = 1; q.o = -2; } this.L.push(q); }
  shadow(x, y, z, r) { this.O.push([x, y, z, r]); }
  under(up, down, floor = 0) { this.up = up; this.down = down; this.f.value = floor; }
  show(eye) {
    const { n, k, u, L, O } = this, far = q => q.k * 40 / (4 + (q.p[0] - eye.x) ** 2 + (q.p[1] - eye.y) ** 2 + (q.p[2] - eye.z) ** 2) + (q.first ? 1e6 : 0); if (L.length > n) L.sort((a, b) => far(b) - far(a)); L.length = min(n, L.length); L.sort((a, b) => b.shade - a.shade); let s = 0; L.forEach((q, i) => { u.uStL.value[i * 3].set(...q.p, q.r); u.uStL.value[i * 3 + 1].set(...q.c, q.i); u.uStL.value[i * 3 + 2].set(...q.d, q.o); s += q.shade; });
    const near = o => (o[0] - eye.x) ** 2 + (o[1] - eye.y) ** 2 + (o[2] - eye.z) ** 2; if (O.length > k) O.sort((a, b) => near(a) - near(b)); for (let i = 0; i < k; i++) O[i] ? u.uStO.value[i].set(...O[i]) : u.uStO.value[i].set(0, -99, 0, 0); this.live = max(.5, L.length); this.shades = s; this.pool = [...L, ...this.pool.filter(q => !L.includes(q))]; this.L = []; this.O = []; this.on(this.lit);
  }
  // are these lamps what is seen by just now (one player may be in there while the other is not)
  on(yes) { this.lit = yes; this.u.uStA.value.set(...this.up, yes ? this.live : 0); this.u.uStG.value.set(...this.down, this.shades || 0); }
}
export class Apart {
  constructor(R, o) { this.R = R; Object.assign(this, o); this.in = null; R.through = this; }
  shade(R, c) { const q = !!this.holds(c.position.x, c.position.y, c.position.z); if (q !== this.in) this.go(q); return !q; }
  draw() { } close() { this.R.through = null; }
  go(q) {
    const R = this.R, U = R.U, H = R.mHaze.uniforms, h = this.haze || {}, first = this.in === null; this.in = q; this.out.visible = !q; this.into.visible = q; for (const m of this.hide || []) m.visible = !q; R.dome.visible = !q && !!R.look.sky; this.stage?.on(q); if (first && !q) return;
    const K = ['uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill'], G = ['uVolR', 'uVolG', 'uVolB', 'uVolC'], Z = ['uHz', 'uHzCol', 'uHzSun', 'uHzR', 'uHzOut', 'uHzUp'];
    if (q) { const s = this.kept = { wet: U.uWet.value, env: U.uEnvOn.value, k: K.map(k => U[k].value.clone()), g: G.map(k => U[k].value), z: Z.map(k => H[k].value.clone()) }; void s; for (const k of K) U[k].value.set(0, 0, 0); for (const k of G) U[k].value = R.blank3; U.uWet.value = 0; U.uEnvOn.value = 0; H.uHz.value.set(...(h.density || [.01, .1, 1.4, 0])); H.uHzCol.value.set(...(h.color || [0, 0, 0])); H.uHzSun.value.set(0, 0, 0, .3); H.uHzR.value.set(h.reach || 30, 0, 0, h.noise ?? .6); H.uHzOut.value.set(0, 0, 0); H.uHzUp.value.set(0, 0, 0); }
    else { const s = this.kept; K.forEach((k, i) => U[k].value.copy(s.k[i])); G.forEach((k, i) => { U[k].value = s.g[i]; }); U.uWet.value = s.wet; U.uEnvOn.value = s.env; Z.forEach((k, i) => H[k].value.copy(s.z[i])); }
  }
}
