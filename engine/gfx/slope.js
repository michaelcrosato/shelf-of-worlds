// A whole mountain under snow, in one drawing call and with nothing built beforehand. The heights lie in a picture; a net of rings, fine at your feet and twice as wide with each ring further out,
// goes along with the camera and reads them. What the snow looks like is worked out for every dot from two more pictures, so it does not change when the net does.
//
//   const S = new Slope(W, { org, size, cell, high: Float32Array, data: { side, who, deep }, look: (x, z, i) => [groomed 0..1, ice 0..1], sun: [x, y, z], hole: [x0, z0, x1, z1] });
//   for (const _ of S.bake(trees)) ...       the light on it, some rows at a time. trees: [{ x, z, y, s }], for the long shadows they throw where no shadow map reaches
//   S.hole(true)                             leave out that rectangle: something else is the ground there
//   S.u.uLamp, uLampN                        up to six torches near by that light the snow: (x, y, z, how strong)
//
// Heights are read with soft joints (three by three points), exactly like high() in the world's own plan, so skis and snow agree. Lines in the snow are in gfx/lines.js.
import * as THREE from 'three';
import { COMMON, SUN, GRID } from './glsl.js';
import { LAYER } from './geo.js';
const { max, min, abs, floor, sqrt, hypot, sin, cos } = Math, half = THREE.DataUtils.toHalfFloat, V4 = a => new THREE.Vector4(...a), cl = (v, a = 0, b = 1) => max(a, min(b, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); };

// the net: one square inside another, each twice as wide (what the finer one covers is sunk out of sight, since they are not about one middle). Each corner: its place in the ring (x, z) and which ring (y)
function rings(n, levels) {
  const P = [], I = []; for (let l = 0; l < levels; l++) { const st = P.length / 3, w = 2 * n + 1; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) P.push(i, l, j); for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) { const a = st + (j + n) * w + i + n; if ((i + j) & 1) I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); else I.push(a, a + w, a + w + 1, a, a + w + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g;
}
const VERT = n => /* glsl */`
uniform highp sampler2D uHigh; uniform vec4 uNet; uniform vec3 uAt; uniform vec2 uFwd; uniform vec4 uStep; out vec3 vP;
float tex(ivec2 p){ return texelFetch(uHigh,clamp(p,ivec2(0),ivec2(uNet.zw)),0).r; }
float highAt(vec2 q){ vec2 u=clamp((q-uNet.xy)*uStep.y,vec2(1.),uNet.zw-1.),b=floor(u+.5),f=u-b; ivec2 i=ivec2(b); vec2 a0=.5*(.5-f)*(.5-f),a1=.75-f*f,a2=.5*(.5+f)*(.5+f); float r=0.; for(int k=-1;k<=1;k++){ float w=k<0?a0.y:k==0?a1.y:a2.y; r+=w*(a0.x*tex(i+ivec2(-1,k))+a1.x*tex(i+ivec2(0,k))+a2.x*tex(i+ivec2(1,k))); } return r; }
void main(){
  float l=position.y,s=uStep.x*exp2(l),N=${n.toFixed(1)}; vec2 c=floor((uAt.xz+uFwd*N*s*.40)/(2.*s)+.5)*2.*s; vec2 g=position.xz,p=g*s+c;
  // towards the edge of a ring its corners slide onto those of the next one, so that the two always meet
  float m=smoothstep(.70,.96,max(abs(g.x),abs(g.y))/N); if(l<uStep.z-.5) p-=mod(g,2.)*s*m;
  float y=highAt(p); // (what a finer ring already covers sinks out of sight)
  if(l>.5){ float s1=s*.5; vec2 c1=floor((uAt.xz+uFwd*N*s1*.40)/(2.*s1)+.5)*2.*s1; vec2 e=N*s1-abs(p-c1); float in_=min(e.x,e.y); if(in_>s*1.01) y-=s*1.2+.4; }
  // past the edge of the picture the land falls away
  vec2 o=max(uNet.xy-p,p-uNet.xy-uNet.zw/uStep.y); y-=max(0.,max(o.x,o.y))*.8;
  vP=vec3(p.x,y,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const FRAG = () => /* glsl */`
in vec3 vP; out vec4 outC; uniform sampler2D uD0,uD1; uniform vec4 uNet,uStep,uHole; uniform float uGain,uHoleOn; uniform sampler2DArray uAlb,uNrm; uniform vec4 uSnowK; uniform vec3 uGlowC; uniform vec4 uLamp[6]; uniform float uLampN; uniform vec3 uLampC;
void main(){
  float dist=length(cameraPosition-vP); if(uHoleOn>.5){ float e=.55+dist*.004; if(vP.x>uHole.x+e&&vP.z>uHole.y+e&&vP.x<uHole.z-e&&vP.z<uHole.w-e) discard; }
  vec2 uv=((vP.xz-uNet.xy)*uStep.y+.5)/(uNet.zw+1.); vec4 A=texture(uD0,uv),B=texture(uD1,uv); vec3 N=normalize(vec3(A.x,sqrt(max(.03,1.-dot(A.xy,A.xy))),A.y)),V=(cameraPosition-vP)/dist; float gro=B.y,ice=B.z,deep=1.-max(gro,ice);
  // the wind has drawn the deep snow into long low waves, and those into small ones. Far off only the long ones are left
  const mat2 wm=mat2(.86,-.51,.51,.86); vec2 q=wm*vP.xz; float f0=smoothstep(260.,60.,dist),f1=smoothstep(64.,12.,dist),f2=smoothstep(13.,3.,dist); vec2 g=vec2(0.); float al=0.;
  { vec4 a=texture(uNrm,vec3(q*vec2(.021,.055),${LAYER.snow.toFixed(1)})); g+=(a.rg*2.-1.)*vec2(.6,1.5)*.95*f0; vec4 b=texture(uAlb,vec3(q*vec2(.021,.055),${LAYER.snow.toFixed(1)})); al+=(b.a-.5)*f0; }
  if(f1>0.){ vec4 a=texture(uNrm,vec3(q*vec2(.105,.27)+.31,${LAYER.snow.toFixed(1)})); g+=(a.rg*2.-1.)*vec2(.7,1.3)*.58*f1; }
  g=g*wm; if(f2>0.) g+=(texture(uNrm,vec3(vP.xz*.83,${LAYER.snow.toFixed(1)})).rg*2.-1.)*.30*f2; g*=mix(.30,1.,deep)*(1.-.75*ice);
  // a groomed way: fine ribs along it, laid by the machine in lanes. Each fades before it could flicker
  if(gro>.05&&dist<46.){ float d=B.x,w=fwidth(d*9.); vec2 e=vec2(.5,0.); vec2 ac=vec2(texture(uD1,uv+e*uStep.y/(uNet.z+1.)).x-texture(uD1,uv-e*uStep.y/(uNet.z+1.)).x,texture(uD1,uv+e.yx*uStep.y/(uNet.w+1.)).x-texture(uD1,uv-e.yx*uStep.y/(uNet.w+1.)).x); float la=length(ac); ac=la>.5&&la<1.6?ac/la:vec2(0.); float on=gro*smoothstep(.46,.10,w); g+=ac*cos(d*9.*6.2832)*.24*on; float ln=abs(fract(d/4.6)-.5)*4.6; g+=ac*sign(fract(d/4.6)-.5)*.30*smoothstep(.16,.05,ln)*gro*smoothstep(46.,20.,dist); }
  vec3 Nb=normalize(N+vec3(g.x,0.,g.y)); float nv=max(dot(Nb,V),0.);
  // rock where it is too steep for snow to lie
  float rk=smoothstep(.66,.54,N.y+(vn(vP.xz*.22+vP.y*.31)-.5)*.20+(vn(vP.xz*.9+vP.y)-.5)*.12); vec3 alb=mix(vec3(.80,.865,.95),vec3(.83,.87,.92),gro); alb*=1.+al*.34*deep; alb=mix(alb,vec3(.34,.56,.70)*(.8+.5*vn(vP.xz*1.7)),ice*.80); float rough=mix(mix(.75,.55,gro),.16,ice);
  if(rk>.01){ vec2 u=abs(N.x)>abs(N.z)?vP.zy:vP.xy; vec4 r=texture(uAlb,vec3(u*.11,${LAYER.rock.toFixed(1)})); vec2 rn=texture(uNrm,vec3(u*.11,${LAYER.rock.toFixed(1)})).rg*2.-1.; float ledge=smoothstep(.50,.72,vn(vec2(vP.y*.55+vn(u*.13)*2.,dot(u,vec2(.05)))))*.8; rk*=1.-ledge*.75; alb=mix(alb,r.rgb*r.rgb*vec3(.62,.64,.72),rk); Nb=normalize(mix(Nb,normalize(N+vec3(rn.x,rn.y*.7,rn.x)*.7),rk)); rough=mix(rough,.8,rk); }
  // near you the true shadows, further off those worked out once: the mountain's own always, the trees' where no picture of them is made
  vec3 a0=(uShM0*vec4(vP,1.)).xyz; float k0=edge(a0.xy)*step(a0.z,1.); vec3 a1=(uShM1*vec4(vP,1.)).xyz; k0=max(k0,edge(a1.xy)*step(a1.z,1.)); float s=sunShadow(vP,N)*A.z*mix(A.w,1.,k0);
  float ndl=dot(Nb,uSunDir),nl=max(0.,(ndl+.10*(1.-rk))/(1.+.10*(1.-rk)))*smoothstep(-.06,.10,dot(N,uSunDir)); vec3 sky=skyLight(Nb,vec4(N*.18+vec3(0.,.40,0.),1.)); vec3 soft=sky+uSunCol*uSnowK.x*(.5-.5*Nb.y+.12)*(.4+.6*A.z); vec3 col=alb*(uSunCol*s*nl+soft);
  // light that has gone a little way through the snow comes out against the sun, and what is smooth throws it back
  float back=pow(max(dot(-V,uSunDir),0.),4.); col+=uSunCol*s*alb*back*(1.-nv)*.22*(1.-rk); vec3 H=normalize(uSunDir+V); float a2=rough*rough; a2*=a2; float nh=max(dot(Nb,H),0.),D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.)+1e-4); float fr=.035+.965*pow(1.-max(dot(V,H),0.),5.); col+=uSunCol*s*min(D,30.)*fr*mix(.30,.9,ice)*smoothstep(0.,.1,ndl)*.25*(1.-rk); col+=skyLight(reflect(-V,Nb),vec4(0.,.4,0.,1.))*(.03+.5*pow(1.-nv,5.))*mix(.15,1.,ice)*(1.-rk);
  #ifdef GRID
  { vec3 e=volE(vP,Nb); col+=alb*e; }
  #endif
  // torches near by
  if(uLampN>.5) for(int i=0;i<6;i++){ vec4 q=uLamp[i]; if(q.w<=0.) continue; vec3 l=q.xyz-vP; float d2=dot(l,l); if(d2>420.) continue; l/=sqrt(d2+1e-3); col+=alb*uLampC*q.w*(.12+.88*clamp(dot(Nb,l)*1.2+.12,0.,1.))/(1.+d2*.16)*smoothstep(420.,160.,d2); }
  // crystals that wink as you go by
  { float g0=exp2(floor(log2(max(dist,1.6)*.0065))); vec2 p=vP.xz/g0; vec3 r=h33(vec3(floor(p),g0*97.)); float pt=smoothstep(.42,.10,length(fract(p)-.3-.4*r.xy)); vec3 rn=normalize(r*2.-1.+vec3(0.,.8,0.)); col+=uSunCol*s*pow(max(0.,dot(rn,H)),220.)*uSnowK.y*pt*smoothstep(75.,16.,dist)*(1.-rk)*(1.-.6*gro); }
  col+=uGlowC*alb; float amb=lum(alb*soft); outC=vec4(clamp(col*uGain,vec3(0.),vec3(40.)),clamp(amb/max(lum(col),1e-3),0.,1.)*.8); }`;
const NEED = ['uTime', 'uWind', 'uGain', 'uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK', 'uShS', 'uVis', 'uBounce', 'uGround', 'uMap', 'uCloudSh', 'uVolR', 'uVolG', 'uVolB', 'uVolC', 'uVolOrg', 'uVolInv', 'uWet', 'uRainH', 'uRainB'];

export class Slope {
  constructor(W, o) {
    const R = W.R, U = R.U, low = R.quality.lod < .7; this.W = W; this.o = o; this.nx = Math.round(o.size[0] / o.cell); this.nz = Math.round(o.size[1] / o.cell); const w = this.nx + 1, h = this.nz + 1, n = low ? 18 : R.quality.lod < .9 ? 24 : 34, first = low ? 1 : .8; let levels = 1; while (n * first * 2 ** (levels - 1) < o.reach) levels++;
    const tex = (a, format, type, filter) => { const t = new THREE.DataTexture(a, w, h, format, type); t.minFilter = t.magFilter = filter; t.needsUpdate = true; return R.own(t); }; this.A = new Uint16Array(w * h * 4); this.B = new Uint16Array(w * h * 4); this.high = tex(o.high, THREE.RedFormat, THREE.FloatType, THREE.NearestFilter); this.high.internalFormat = 'R32F'; this.t0 = tex(this.A, THREE.RGBAFormat, THREE.HalfFloatType, THREE.LinearFilter); this.t1 = tex(this.B, THREE.RGBAFormat, THREE.HalfFloatType, THREE.LinearFilter);
    const u = this.u = {}; for (const k of NEED) if (U[k]) u[k] = U[k]; Object.assign(u, { uHigh: { value: this.high }, uD0: { value: this.t0 }, uD1: { value: this.t1 }, uNet: { value: V4([...o.org, this.nx, this.nz]) }, uStep: { value: V4([first, 1 / o.cell, levels - 1, 0]) }, uAt: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector2() }, uHole: { value: V4(o.hole || [0, 0, 0, 0]) }, uHoleOn: { value: 0 }, uAlb: { value: W.tex.alb }, uNrm: { value: W.tex.nrm }, uSnowK: { value: V4([.30, 26, 0, 0]) }, uGlowC: { value: new THREE.Vector3() }, uLamp: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uLampN: { value: 0 }, uLampC: { value: new THREE.Vector3(1.25, .56, .17) } });
    const d = {}; if (R.quality.soft4 || !R.quality.sun) d.SOFT4 = 1; else d.SOFTSUN = R.quality.sun; if (W.look.light !== 'sun') d.GRID = 1;
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: d, uniforms: u, vertexShader: 'precision highp float; precision highp int;' + VERT(n), fragmentShader: COMMON + SUN + (d.GRID ? GRID : '') + FRAG() }); m.userData.o = {}; this.mesh = new THREE.Mesh(rings(n, levels), m); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.userData.noMirror = true; R.add(this.mesh, { cast: false }); this.f = new THREE.Vector3(); this.mesh.onBeforeRender = (r, s, c) => { this.see(c); m.uniformsNeedUpdate = true; };
  }
  hole(on) { this.u.uHoleOn.value = on ? 1 : 0; }
  see(c) { const f = c.getWorldDirection(this.f), l = hypot(f.x, f.z) || 1; this.u.uAt.value.copy(c.position); this.u.uFwd.value.set(f.x / l, f.z / l); }
  // ---- the light on it: which way each place faces, what the mountain itself keeps in shade (looking towards the sun, step by step), and where the trees throw theirs
  *bake(trees) {
    const { org, cell, sun, high: H, data: D, look } = this.o, w = this.nx + 1, h = this.nz + 1, A = this.A, B = this.B, L = hypot(sun[0], sun[2]), sx = sun[0] / L, sz = sun[2] / L, up = sun[1] / L, T = new Float32Array(w * h).fill(1), S = new Float32Array(w * h), at = (x, z) => { const i = x | 0, j = z | 0, f = x - i, g = z - j, k = j * w + i; return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + w] * (1 - f) + H[k + w + 1] * f) * g; };
    // a shadow is a long soft tongue, wide at the foot and thin at the end
    const tree = t => { const len = t.s * 11 / up / cell, wide = t.s * 2.5 / cell, x0 = (t.x - org[0]) / cell, z0 = (t.z - org[1]) / cell, y0 = t.y; for (let r = 0; r < len; r += .7) { const x = x0 - sx * r, z = z0 - sz * r; if (x < 2 || z < 2 || x > w - 3 || z > h - 3) return; const drop = at(x, z) - y0, tall = t.s * 11 - r * cell * up - drop; if (tall < 0) return; const k = wide * min(1, tall / (t.s * 9)) + .5, i0 = Math.ceil(x - k), i1 = floor(x + k); for (let j = Math.ceil(z - k); j <= z + k; j++) for (let i = i0; i <= i1; i++) { const q = 1 - sm((hypot(i - x, j - z) - k * .35) / (k * .8)), n = j * w + i; T[n] = min(T[n], 1 - .74 * q); } } };
    for (let i = 0; i < trees.length; i++) { tree(trees[i]); if (i % 160 === 159) yield; }
    const row = j => { for (let i = 0; i < w; i++) { let lit = 1; const y = H[j * w + i] + .5; for (let r = 1.6, n = 0; n < 34; n++, r += .9 + r * .13) { const x = i + sx * r, z = j + sz * r; if (x < 0 || z < 0 || x >= w - 1.01 || z >= h - 1.01) break; const over = (y + r * cell * up - at(x, z)) / (1.2 + r * cell * .035); if (over < 1) { lit = min(lit, over); if (lit <= -1) break; } } S[j * w + i] = sm(lit * .5 + .5); } };
    for (let j = 0; j < h; j++) { row(j); if (j % 14 === 13) yield; }
    const fill = j => { for (let i = 0; i < w; i++) { const k = j * w + i, a = i > 0 ? k - 1 : k, b = i < w - 1 ? k + 1 : k, c = j > 0 ? k - w : k, e = j < h - 1 ? k + w : k, gx = (H[b] - H[a]) / ((b - a) * cell || 1), gz = (H[e] - H[c]) / ((e - c) / w * cell || 1), l = sqrt(1 + gx * gx + gz * gz), q = k * 4; A[q] = half(-gx / l); A[q + 1] = half(-gz / l); A[q + 2] = half((S[a] + S[b] + S[c] + S[e] + S[k] * 2) / 6); A[q + 3] = half(T[k]); const m = look(org[0] + i * cell, org[1] + j * cell, k); B[q] = half(cl(D.side[k], -60, 60)); B[q + 1] = half(m[0]); B[q + 2] = half(m[1]); B[q + 3] = half(cl(D.deep[k], -60, 60)); } }; for (let j = 0; j < h; j++) { fill(j); if (j % 40 === 39) yield; } this.t0.needsUpdate = this.t1.needsUpdate = true;
  }
}
void abs; void sin; void cos;
