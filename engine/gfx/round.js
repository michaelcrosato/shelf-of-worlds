// Light and shape for small round worlds (play/round.js walks on them). Each ball has a sun of its own; shadows run round behind it, the night side is lit by its lamps, and a thin bright air lies round it.
//
//   const orbs = new Orbs(R, F, { suns: { home: { dir: [x, y, z], c: [3, 2.6, 2], back: [.1, .1, .05], air: [.6, .4, .3] } }, hours });
//   look: { ..., dress: (m, o) => orbs.dress(m, o), haze: orbs.haze() }          goes over every surface the world makes
//   orbs.bright  how strong every small sun is (the hour sets it);  orbs.sync()  each frame;  orbs.before(R)  just before a picture is drawn;  orbs.still(R)  once, when everything is in: the shadows of what never moves
//   on(dst, src, ball.frame(dir, turn), { bend: 1 })      a shape made on flat ground (y = 0 the ground, +z ahead) set down on a ball: stiff, or bent round with the ground
//   ground(dst, ball, { n, paint(d) -> [r, g, b, own shade] })        the ground itself;  glowBy(geo, lamps)  lamplight worked into still shapes
//
// Every ball is one of twelve at most. kind 1 is a hollow seen from inside, lit from its middle. Still things of a ball are hung in its group (hang), told from its middle, so that it can move and grow.
import * as THREE from 'three';
import { COMMON, SUN } from './glsl.js';
import { Geo } from './geo.js';
import { flat } from '../play/round.js';
const { sin, cos, max, min, abs, hypot, sqrt, exp, PI, tan, ceil } = Math, N = 12, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), V4 = (a = 0, b = 0, c = 0, d = 0) => new THREE.Vector4(a, b, c, d), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('gfx/round.js: the shader has changed: ' + a.slice(0, 60)); return s.replace(a, () => b); };
const HEAD = /* glsl */`
#define ORBS ${N}
uniform vec4 uOrb[ORBS],uOrbK[ORBS]; // the ball: middle and radius | kind, half the width of its shadow picture, how bright its lamps are, which picture (-1: none)
`;
const FIND = /* glsl */`int orbOf(vec3 p){ float b=1e9; int k=0; for(int i=0;i<ORBS;i++){ float r=uOrb[i].w; if(r<=0.) continue; float l=length(p-uOrb[i].xyz),d=uOrbK[i].x>.5?(l<r+.9?-99.:1e9):l-r; if(d<b){ b=d; k=i; } } return k; }`;
// waves on a round sea. The same sum in code: swell() below
const WAVES = [[1.7, .9, .4, 1.1, .055], [-.8, 1.9, 1.1, 1.4, .040], [.6, -1.2, 2.1, 1.9, .028], [2.6, 1.4, -1.7, 2.3, .017]];
export const swell = (p, t) => WAVES.reduce((s, [a, b, c, w, k]) => s + k * sin(p.x * a + p.y * b + p.z * c + t * w), 0);
const LIGHT = SUN.slice(0, SUN.indexOf('float cloudShade')) + /* glsl */`
uniform vec4 uOrbS[ORBS],uOrbC[ORBS]; uniform vec3 uOrbG[ORBS]; uniform vec4 uMine,uWarm,uKite,uKiteC,uTrail[3]; uniform vec3 uWarmC,uCoolC; flat in int vOrb; vec3 gSun,gSunC,gUp;
float sunShadow(vec3 p, vec3 n){ vec4 K=uOrbK[vOrb]; if(K.x>.5) return 1.; float s=1.;
  if(K.w>-.5){ float g=1.-clamp(dot(n,gSun),0.,1.),S=K.y; vec3 q=p+n*(.02+.09*g)-uOrb[vOrb].xyz,a=normalize(cross(abs(gSun.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.),gSun)),b=cross(gSun,a); vec2 uv=vec2(dot(q,a),dot(q,b))/(2.*S); float z=.5-dot(q,gSun)/(2.*S)-.0010; vec2 e=abs(uv);
    if(max(e.x,e.y)<.490&&z<1.&&z>0.){ vec2 t=vec2(mod(K.w,3.),floor(K.w/3.)); vec3 c=vec3((t+.5+uv)/3.,z);
    #ifdef SOFT4
      s=pcf4(uSh0,c,uShK.x);
    #else
      s=pcf9(uSh0,c,uShK.x);
    #endif
    } }
  if(uMine.x==float(vOrb)||uMine.y==float(vOrb)){ vec3 c=(uShM2*vec4(p+n*.02,1.)).xyz; float e=edge(c.xy)*step(c.z,1.)*step(0.,c.z); if(e>0.) s*=mix(1.,pcf4(uSh2,c,uShK.z),e); }
  return s; }
vec2 mapUV(vec2 q){ return (q-uMap.xy)*uMap.zw; }
vec4 skyVis(vec3 p, float rel){ return vec4(gUp*.5,1.); }
vec3 skyTone(vec3 d){ return mix(uCoolC,uWarmC,smoothstep(-.75,.95,dot(d,uWarm.xyz))); }
vec3 skyLight(vec3 n, vec4 v){ return mix(skyTone(normalize(n+gUp*.4)),uCoolC*vec3(1.0,1.25,1.45),.85*(1.-clamp(uOrbC[vOrb].w,0.,1.)))*(.42+.58*dot(n,gUp)*.98+.02)*uOrbS[vOrb].w; }
vec3 bounce(vec3 p, vec3 n, float rel){ return uOrbG[vOrb]*(.55-.45*dot(n,gUp))*(uOrbK[vOrb].x>.5?1.:smoothstep(-.35,.7,dot(gUp,gSun)))*exp(-max(rel,0.)*.16); }
`;
// is a box (from B, at o) wholly behind one of the balls in H, seen from here?
const LARGE = (a, b) => b.size - a.size, BOX = new Float64Array(6), lost = (H, B, o, X, Y, Z, s) => { for (let n = 0; n < H.length; n++) { const q = H[n]; let all = true; for (let i = 0; i < 8 && all; i++) { const x = X + s * B[o + (i & 1 ? 3 : 0)], y = Y + s * B[o + (i & 2 ? 4 : 1)], z = Z + s * B[o + (i & 4 ? 5 : 2)], t = x * q.x + y * q.y + z * q.z; if (t < q.h || t * t < q.h * (x * x + y * y + z * z)) all = false; } if (all) return true; } return false; };
export class Orbs {
  constructor(R, F, o = {}) {
    this.R = R; this.F = F; this.o = o; const u = v => ({ value: v }), arr = f => u(Array.from({ length: N }, f)); this.suns = o.suns || {}; this.index = {}; this.meshes = []; this.t = 0; this.list = F.list.slice(0, N); // balls added later (stepping stones, a comet) borrow the light of whichever of these is nearest
    this.u = { uOrb: arr(() => V4(0, 0, 0, 0)), uOrbK: arr(() => V4(0, 1, 1, -1)), uOrbS: arr(() => V4(0, 1, 0, 1)), uOrbC: arr(() => V4()), uOrbG: arr(() => V()), uMine: u(V4(-1, -1, 0, 0)), uWarm: u(V4(...(o.warm || [-.7, -.2, .68]), 0)), uWarmC: u(V(.9, .5, .42)), uCoolC: u(V(.16, .15, .42)), uKite: u(V4(0, -999, 0, .3)), uKiteC: u(V4()), uTrail: u([V4(0, -999, 0, 0), V4(0, -999, 0, 0), V4(0, -999, 0, 0)]), uNight: u(0) };
    { const w = this.u.uWarm.value, l = hypot(w.x, w.y, w.z); w.x /= l; w.y /= l; w.z /= l; } let tile = 0; F.list.forEach((b, i) => { this.index[b.id] = i; b.i = i; const s = this.suns[b.id] || {}, d = V(...(s.dir || [.4, .8, .4])).normalize(); b.sun = d; b.tile = b.inner || s.shade === false ? -1 : tile++; b.span = b.r + (s.span ?? 6); b.lamps = s.lamps ?? 1; b.day = s.day ?? 1; b.sky = s.sky ?? 1; this.u.uOrbS.value[i].set(d.x, d.y, d.z, b.sky); this.u.uOrbC.value[i].set(...(s.c || [3, 2.6, 2]), 0); this.u.uOrbG.value[i].set(...(s.back || [.10, .12, .06])); }); this.air = Array.from({ length: N }, () => V4()); F.list.forEach((b, i) => { this.air[i].set(...((this.suns[b.id] || {}).air || [.5, .4, .5]), b.inner ? 0 : (this.suns[b.id] || {}).thick ?? 1); }); this.sync();
  }
  // where every ball is, how large, and how brightly it is lit now
  sync() { const u = this.u, D = this.bright ?? 1; this.list.forEach((b, i) => { const s = this.suns[b.id] || {}, c = (s.c || [3, 2.6, 2]).map(v => v * D); u.uOrb.value[i].set(b.c.x, b.c.y, b.c.z, b.off ? -1 : b.r * b.s); u.uOrbK.value[i].set(b.inner ? 1 : 0, b.span * b.s, b.lamps, b.tile); u.uOrbS.value[i].w = b.sky; u.uOrbC.value[i].set(c[0] * b.day, c[1] * b.day, c[2] * b.day, b.day); const g = s.back || [.10, .12, .06]; u.uOrbG.value[i].set(g[0] * b.day, g[1] * b.day, g[2] * b.day); if (b.group) { b.group.position.copy(b.c); b.group.scale.setScalar(b.s); } }); }
  dress(m, o) {
    const d = m.defines; if (!d.SUN) return; const u = this.u, U = m.uniforms; for (const k in u) U[k] = u[k]; let v = m.vertexShader, f = m.fragmentShader;
    v = swap(v, SUN, HEAD + FIND + 'flat out int vOrb;\n'); v = swap(v, 'vP=w.xyz; vRel=vP.y;\n  #ifdef SUN\n    vRel=vP.y-groundY(vP.xz);\n  #endif', `int orb=orbOf(w.xyz); vOrb=orb;
    #ifdef BLOW
    { vec3 U=normalize(w.xyz-uOrb[orb].xyz); if(uOrbK[orb].x>.5) U=-U; vec3 a=normalize(cross(U,vec3(.3,.8,.5))),b=cross(U,a); float h=vUv.y*vUv.y,t=uTime; w.xyz+=(a*(sin(t*1.7+dot(w.xyz,vec3(.7,.5,.9)))*.5+sin(t*3.9+w.x*2.3+w.y*1.7)*.18)+b*sin(t*1.3+dot(w.xyz,vec3(.4,.9,.3)))*.4)*h*BLOW; for(int i=0;i<2;i++){ vec4 T=uTrailV[i]; vec3 q=w.xyz-T.xyz; q-=U*dot(q,U); float l=length(q); w.xyz+=(q/(l+.05)-U*.45)*h*.34*smoothstep(.75,.1,l)*T.w; } }
    #endif
    #ifdef SEA
    { vec3 U=normalize(w.xyz-uOrb[orb].xyz),q=w.xyz-uOrb[orb].xyz; float t=uTime,s=0.; ${WAVES.map(([a, b, c, w, k]) => `s+=${k.toFixed(3)}*sin(dot(q,vec3(${a.toFixed(2)},${b.toFixed(2)},${c.toFixed(2)}))+t*${w.toFixed(2)});`).join(' ')} w.xyz+=U*s*vCol.a; }
    #endif
    vP=w.xyz; vRel=(length(vP-uOrb[orb].xyz)-uOrb[orb].w)*(uOrbK[orb].x>.5?-1.:1.);`); if (o.blow) { d.BLOW = (typeof o.blow === 'number' ? o.blow : .12).toFixed(3); v = swap(v, 'flat out int vOrb;', 'flat out int vOrb; uniform vec4 uTrailV[2];'); U.uTrailV = this.feet ||= { value: [V4(0, -999, 0, 0), V4(0, -999, 0, 0)] }; } if (o.sea) d.SEA = 1; v = swap(v, 'out vec3 vFx; out float vRel;', 'out vec3 vFx; float vRel;'); m.vertexShader = v; // one thing less to hand on to each dot: how high it lies is worked out there
    if (o.blow && !o.leaf) f = swap(f, 'if(!gl_FrontFacing) N=-N;', 'if(dot(N,normalize(vP-uOrb[vOrb].xyz))*(uOrbK[vOrb].x>.5?-1.:1.)<0.) N=-N;'); // a blade of grass is lit like the ground it stands on, whichever side is seen
    f = swap(f, SUN, HEAD + LIGHT); const at = f.indexOf('vec3 gSun,gSunC,gUp;'), body = f.slice(at).replace(/uSunDir/g, 'gSun').replace(/uSunCol/g, 'gSunC').replace(/clamp\(N\.y,0\.,1\.\)/g, 'clamp(dot(N,gUp),0.,1.)').replace('smoothstep(.42,.72,N.y+', 'smoothstep(.42,.72,dot(N,gUp)+').replace('smoothstep(.2,.7,N.y)', 'smoothstep(.2,.7,dot(N,gUp))').replace('vec2 q=vP.xz/g;', 'vec2 q=(vP.xy+vP.zx*.73)/g;').replace(/vFx\.x;/g, 'vFx.x*uOrbK[vOrb].z;'); f = f.slice(0, at) + body;
    f = swap(f, 'float nl=length(vN);', `gUp=normalize(vP-uOrb[vOrb].xyz)*(uOrbK[vOrb].x>.5?-1.:1.); gSun=uOrbK[vOrb].x>.5?gUp:uOrbS[vOrb].xyz; gSunC=uOrbC[vOrb].rgb; float nl=length(vN);`);
    // the lights you carry: they hang behind you like a kite, and everything close by feels them
    f = swap(f, 'vec3 env=textureLod(uEnv', `{ vec4 L[4]; L[0]=vec4(uKite.xyz,uKiteC.a); for(int i=0;i<3;i++) L[i+1]=uTrail[i]; for(int i=0;i<4;i++){ if(L[i].w<=0.) continue; vec3 l=L[i].xyz-vP; float q=dot(l,l); if(q>64.) continue; float k=L[i].w*max(0.,.25+.75*dot(Nb,l)/sqrt(q+.01))/(1.+q*uKite.w)*smoothstep(64.,30.,q); col+=dif*uKiteC.rgb*k; } }
  vec3 env=textureLod(uEnv`); f = swap(f, 'rough*6.5).rgb*uEnvOn;', 'rough*6.5).rgb*uEnvOn*mix(vec3(.24,.32,.55),vec3(1.),clamp(uOrbC[vOrb].w,0.,1.));'); // where no sun is up, nothing gleams as if there were
    if (o.sea) f = swap(f, 'vec3 F0=mix(vec3(.04),alb,metal);', `{ vec3 q=vP-uOrb[vOrb].xyz,g=vec3(0.); float t=uTime,dd=length(cameraPosition-vP); ${WAVES.map(([a, b, c, w, k]) => `g+=vec3(${a.toFixed(2)},${b.toFixed(2)},${c.toFixed(2)})*${(k * .9).toFixed(3)}*cos(dot(q,vec3(${a.toFixed(2)},${b.toFixed(2)},${c.toFixed(2)}))+t*${w.toFixed(2)});`).join(' ')}
      vec2 e=vec2(dot(q,vec3(.8,.2,.55)),dot(q,vec3(-.3,.9,.2))); float fd=smoothstep(26.,4.,dd); for(int i=0;i<3;i++){ float k=2.6*exp2(float(i)); vec2 p=e*k+vec2(t*.5,-t*.35)*(1.+float(i)*.3)+float(i)*7.; float a=vn(p),b=vn(p+vec2(.35,0.)),c=vn(p+vec2(0.,.35)); g+=(vec3(.8,.2,.55)*(b-a)+vec3(-.3,.9,.2)*(c-a))*.55*fd/(1.+float(i)*.6); } g-=gUp*dot(g,gUp); Nb=normalize(N-g*mix(.35,1.,fd)*vCol.a); N=normalize(mix(N,Nb,.3)); float fo=1.-vCol.a; float ln=smoothstep(.45,.8,sin(fo*16.-t*1.4+vn(e*2.3)*5.)*.5+.5)*smoothstep(.10,.55,fo)*smoothstep(.25,.6,vn(e*6.+t*.4)); alb=mix(alb,vec3(.92),clamp(ln*.8+smoothstep(.80,1.,fo)*.8*vn(e*9.-t*.5),0.,1.)); rough=mix(.09,.6,clamp(ln,0.,1.)); }
  vec3 F0=mix(vec3(.04),alb,metal);`);
    f = swap(f, 'in vec3 vFx; in float vRel;', 'in vec3 vFx; float vRel;'); f = swap(f, 'gUp=normalize(vP-uOrb[vOrb].xyz)', 'vRel=(length(vP-uOrb[vOrb].xyz)-uOrb[vOrb].w)*(uOrbK[vOrb].x>.5?-1.:1.); gUp=normalize(vP-uOrb[vOrb].xyz)');
    m.fragmentShader = f;
  }
  // a thin air round each ball: bright where its sun shines, and a breath of it between you and what is far
  haze(o = {}) { const n = this.R.quality.cap < 1e6 ? 1 : 1; void n; return { density: [0, 0, 0, 0], own: { uniforms: { ...this.u, uAir: { value: this.air }, uDeep: { value: V4(...(o.deep || [.10, .06, .16]), o.far ?? .004) } }, glsl: () => COMMON + HEAD + /* glsl */`uniform vec4 uOrbS[ORBS],uAir[ORBS],uDeep; uniform sampler2D uDepth; uniform mat4 uIPV; uniform vec3 uCam; in vec2 vUv; out vec4 o;
      void main(){ float d=texture(uDepth,vUv).r; vec4 w=uIPV*vec4(vUv*2.-1.,d*2.-1.,1.); vec3 p=w.xyz/w.w,r=p-uCam; float far=length(r); r/=far; bool sky=d>=.99999; if(sky) far=1e4; vec3 s=vec3(0.); float T=1.;
        for(int i=0;i<ORBS;i++){ float R=uOrb[i].w; if(R<=0.) continue; if(uOrbK[i].x>.5){ vec3 q=uOrb[i].xyz-uCam; if(dot(q,q)>(R+.3)*(R+.3)) continue; float b=clamp(dot(q,r),0.,far),h=length(q-r*b),e=exp(-far*.030); s+=T*uAir[i].rgb*((1.-e)*.36+.16/(.5+h*h*.55)*(1.-exp(-b*.3))); T*=e; continue; } if(uAir[i].a<=0.) continue; vec3 q=uOrb[i].xyz-uCam; float A=R+1.2+R*.22,b=dot(q,r),h=dot(q,q)-b*b; if(h>A*A) continue; float hc=sqrt(A*A-h),t0=max(0.,b-hc),t1=min(far,b+hc); if(t1<=t0) continue; float tm=clamp(b,t0,t1),L=t1-t0; vec3 m=uCam+r*tm-uOrb[i].xyz; float al=clamp((length(m)-R)/(A-R),0.,1.),ins=smoothstep(A*1.02,A*1.5,length(q)); vec3 mm=uCam+r*mix(t0,t1,.5)-uOrb[i].xyz; float day=smoothstep(-.45,.75,dot(normalize(mm),uOrbS[i].xyz)); float k=(1.-exp(-L*pow(1.-al,1.8)*.075*uAir[i].a))*mix(.16,1.,ins); s+=T*k*uAir[i].rgb*(.10+1.15*day); T*=1.-k*.55; }
        if(!sky){ float e=exp(-max(0.,far-9.)*uDeep.w); s+=T*(1.-e)*uDeep.rgb; T*=e; } o=vec4(s,T); }` } }; }
  // ---- things that belong to a ball
  hang(W, b, g, o = {}) { if (!b.group) { b.group = new THREE.Group(); b.group.position.copy(b.c); W.root.add(b.group); b.group.updateMatrixWorld(true); } const { reach, ...q } = o, L = [].concat(W.add(g, { parent: b.group, ...q })); for (const m of L) { m.userData.ball = b; if (m.userData.caster) m.userData.caster.userData.ball = b; if (reach) m.reach = reach; this.meshes.push(m); } return L[0]; }
  lit(p) { let b = null, d = 1e9; for (const e of this.list) { if (e.off) continue; const l = p.distanceTo(e.c), k = e.inner ? l < (e.r + .9) * e.s ? -99 : 1e9 : l - e.r * e.s; if (k < d) { d = k; b = e; } } return b; }
  // ---- shadows. Still things: one picture for each ball, side by side, drawn once
  shadows(R) {
    const n = min(3072, ceil(R.quality.shadow[0] * (R.quality.phone ? 1.5 : 1.5))), a = R.quality.shadow[2], mk = w => { const rt = R.own(new THREE.WebGLRenderTarget(w, w, { depthBuffer: true, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false })), t = new THREE.DepthTexture(w, w, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; rt.depthTexture = t; return rt; };
    this.rt = mk(n); this.act = [mk(a), null]; this.mk = () => mk(a); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.U = R.U; R.U.uSh0.value = this.rt.depthTexture; R.U.uSh2.value = this.act[0].depthTexture; R.U.uShK.value.set(n, n, a, .02); for (const t of [this.rt, this.act[0]]) { R.renderer.setRenderTarget(t); R.renderer.setClearColor(0xffffff, 1); R.renderer.clear(); } R.renderer.setRenderTarget(null);
  }
  aim(c, sun, S) { const k = this.cam, a = V().crossVectors(abs(sun.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), sun).normalize(), b = V().crossVectors(sun, a); k.left = k.bottom = -S; k.right = k.top = S; k.near = 0; k.far = 2 * S; k.position.copy(c).addScaledVector(sun, S); k.matrixAutoUpdate = false; k.matrix.makeBasis(a, b, sun).setPosition(k.position); k.matrixWorld.copy(k.matrix); k.matrixWorldInverse.copy(k.matrix).invert(); k.updateProjectionMatrix(); return k; }
  still(R, only) {
    if (!this.rt) this.shadows(R); const r = R.renderer, n = this.rt.width, t = n / 3, L = R.castStatic; L.updateMatrixWorld(); R.polyOffset(); for (const m of this.meshes) m.only = null; r.setRenderTarget(this.rt); r.setClearColor(0xffffff, 1); if (!only) { this.rt.scissorTest = false; this.rt.viewport.set(0, 0, n, n); r.setRenderTarget(this.rt); r.clear(); }
    for (const b of this.list) { if (b.tile < 0 || only && b !== only) continue; for (const q of L.children) q.visible = q.userData.ball === b; const x = b.tile % 3 * t, y = (b.tile / 3 | 0) * t; this.rt.viewport.set(x, y, t, t); this.rt.scissor.set(x, y, t, t); this.rt.scissorTest = true; r.setRenderTarget(this.rt); if (only) r.clear(); r.render(L, this.aim(b.c, b.sun, b.span * b.s)); } for (const q of L.children) q.visible = true; this.rt.scissorTest = false; r.setRenderTarget(null);
  }
  // who moves: a picture round whoever is looking, lit by the sun of the ball they are on
  before(R, i = 0) {
    this.cull(R.camera); if (!this.rt) return; const p = R.focus || R.camera.position, at = V(p.x, p.y, p.z), b = this.lit(at), S = 7.5, T = this.act[i] ||= this.mk(), m = this.u.uMine.value; R.U.uSh2.value = T.depthTexture; m.set(b.i, -1, 0, 0); if (b.inner) { m.x = -1; return; } R.poseCasters(); R.castActors.matrixWorldAutoUpdate = false; const k = this.aim(at, b.sun, S), r = R.renderer; r.setRenderTarget(T); r.setClearColor(0xffffff, 1); r.clear(); const L = R.castActors; for (const o of L.children) { const q = o.userData.src; if (o.isInstancedMesh) o.count = q.count; if (q.userData.casting !== undefined) o.geometry.instanceCount = q.userData.casting; } R.polyOffset(); r.render(L, k); for (const o of L.children) { const q = o.userData.src; if (q.userData.casting !== undefined) o.geometry.instanceCount = q.userData.total; }
    R.U.uShM2.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .4996, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
  }
  // what is behind a ball, seen from here, is not drawn: half of everything
  cull(cam) {
    PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PV); const E = cam.position, pool = this.pool ||= [], solid = this.solid ||= [], H = this.hides ||= [], F = this.planes ||= new Float64Array(24); solid.length = 0; for (let i = 0; i < 6; i++) { const p = FR.planes[i]; F[i * 4] = p.normal.x; F[i * 4 + 1] = p.normal.y; F[i * 4 + 2] = p.normal.z; F[i * 4 + 3] = p.constant; } let n = 0;
    for (const b of this.F.list) { if (b.off || b.inner) continue; const x = b.c.x - E.x, y = b.c.y - E.y, z = b.c.z - E.z, D = x * x + y * y + z * z, r = b.core ? b.r * b.s - .1 : b.r * b.s * .965; if (D > r * r) { const q = pool[n] ||= { b: null, x: .5, y: .5, z: .5, D: .5, h: .5, size: .5 }; n++; q.b = b; q.x = x; q.y = y; q.z = z; q.D = D; q.h = D - r * r; q.size = r * r / D; solid.push(q); } } solid.sort(LARGE);
    for (const m of this.meshes) { const b = m.userData.ball, c = m.still || m.arm?.() && m.still; if (!b) continue; const s = b.s, X = b.c.x - E.x, Y = b.c.y - E.y, Z = b.c.z - E.z; H.length = 0; for (let i = 0; i < solid.length; i++) if (solid[i].b === (b.shell || b)) H.push(solid[i]); for (let i = 0; i < 3 && i < solid.length; i++) if (solid[i] !== H[0]) H.push(solid[i]);
      if (!c) { const g = m.geometry.boundingSphere; if (!g || m.userData.roams) continue; const r = g.radius, k = g.center; if (m.userData.shut === undefined) m.userData.shut = false; BOX[0] = k.x - r; BOX[1] = k.y - r; BOX[2] = k.z - r; BOX[3] = k.x + r; BOX[4] = k.y + r; BOX[5] = k.z + r; const hid = lost(H, BOX, 0, X, Y, Z, s); if (hid !== m.userData.shut) { m.userData.shut = hid; m.layers.mask = hid ? 0 : 1; } continue; }
      const L = m.only ||= [], B = c.box, x = X + E.x, y = Y + E.y, z = Z + E.z; L.length = 0; for (let i = 0; i < c.n; i++) { const o = i * 6; let out = false; for (let k = 0; k < 24 && !out; k += 4) { const a = F[k], d = F[k + 1], e = F[k + 2]; out = a * (x + s * B[a > 0 ? o + 3 : o]) + d * (y + s * B[d > 0 ? o + 4 : o + 1]) + e * (z + s * B[e > 0 ? o + 5 : o + 2]) + F[k + 3] < 0; } if (!out && !lost(H, B, o, X, Y, Z, s)) L.push(i); } }
  }
  // ---- the sky: deep space with a warm side and a cool side, painted once for each hour; stars, and three far worlds that nobody can reach
  // hours: { rose: { warm, mid, cool, deep, cloud, band }, ... }: colours along the way from the warm side to the cool one, thin cloud, and the band of far stars
  paintHour(h) { const R = this.R, q = this.o.hours[h]; if (q.pic) return q.pic; const w = min(2048, max(768, R.quality.clouds)), rt = R.own(new THREE.WebGLRenderTarget(w, w >> 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, generateMipmaps: false })), a = this.u.uWarm.value; const m = this.mSky ||= R.fsMaterial(COMMON + /* glsl */`in vec2 vUv; out vec4 o; uniform vec3 uW,uA,uB,uC,uD,uE; uniform vec4 uK;
      float f3(vec3 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*vn3(p); p=p.yzx*2.07+vec3(3.1,7.7,1.9); a*=.5; } return v; }
      void main(){ float la=(vUv.y-.5)*3.14159265,lo=(vUv.x-.5)*6.2831853; vec3 d=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo)); float t=dot(d,uW)*.5+.5; vec3 q=d*2.1+vec3(f3(d*1.7+3.),f3(d*1.7+11.),f3(d*1.7+23.))*1.3; float n=f3(q),n2=f3(q*2.3+5.); t=clamp(t+(n-.47)*.22,0.,1.);
        vec3 c=mix(uD,uC,smoothstep(.0,.36,t)); c=mix(c,uB,smoothstep(.30,.72,t)); c=mix(c,uA,smoothstep(.68,1.,t));
        float st=dot(d,normalize(vec3(uW.z,1.7,-uW.x)))*5.+n*3.4; float veil=smoothstep(.50,.80,f3(vec3(st*1.15,dot(d,uW)*2.2+n2*.7,3.)))*smoothstep(.10,.55,t)*smoothstep(1.05,.80,t); c=mix(c,uE*(.35+1.1*t*t),veil*uK.x*.75);
        vec3 M=normalize(vec3(.35,.62,.55)+uW*.35); float h=dot(d,M)+(n-.47)*.20; float band=exp(-h*h*26.),dust=smoothstep(.42,.66,f3(d*5.2+n*1.5+9.))*exp(-h*h*90.); c+=band*(vec3(.30,.33,.62)*n2+vec3(.42,.26,.38)*smoothstep(.45,.75,n))*uK.y*(1.-.85*dust)*(1.-smoothstep(.45,.9,t)*.8);
        float g=pow(h21(floor(vUv*vec2(${w}.,${w >> 1}.))),42.); c+=g*(.08+band*.9)*uK.z*(1.-smoothstep(.4,.8,t)); o=vec4(c,1.); }`, Object.fromEntries(['uW', 'uA', 'uB', 'uC', 'uD', 'uE'].map(k => [k, { value: V() }]).concat([['uK', { value: V4() }]]))); const U = m.uniforms; U.uW.value.set(a.x, a.y, a.z); U.uA.value.set(...q.warm); U.uB.value.set(...q.mid); U.uC.value.set(...q.cool); U.uD.value.set(...q.deep); U.uE.value.set(...q.cloud); U.uK.value.set(q.veil ?? 1, q.band ?? 0, q.dots ?? 1, 0); R.pass(m, rt); R.renderer.setRenderTarget(null); return q.pic = rt.texture; }
  dome(W, first) {
    const R = this.R, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const t = this.paintHour(first), u = this.sky = { uA: { value: t }, uB: { value: t }, uK: { value: V4(0, 1, 1, 0) }, uTime: R.U.uTime, uWind: R.U.uWind, uGain: R.U.uGain, uWarm: this.u.uWarm };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthWrite: false, depthFunc: THREE.LessEqualDepth, uniforms: u, vertexShader: 'out vec3 vD; void main(){ vec3 r=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.); vD=r*mat3(viewMatrix); gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: COMMON + /* glsl */`in vec3 vD; out vec4 o; uniform sampler2D uA,uB; uniform vec4 uK,uWarm; uniform float uGain;
      float star(vec3 d,float S){ vec3 a=abs(d); vec2 q=a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z; q=q*S; vec2 i=floor(q); vec2 r=h22(i+(a.x>a.z?31.:0.)+(a.y>a.x&&a.y>a.z?77.:0.)); float l=length(fract(q)-.2-.6*r); float m=pow(h21(i+7.),11.); return m*smoothstep(.13,.0,l)*(.72+.28*sin(uTime*(1.2+3.*r.x)+r.y*40.)); }
      vec4 far(vec3 d,vec3 c,float R,vec3 A,vec3 B,vec3 ax,float ring){ float m=dot(d,c); if(m<.8) return vec4(0.); vec3 u=normalize(cross(c,vec3(.2,1.,.1))),v=cross(u,c); vec2 q=vec2(dot(d,u),dot(d,v))/m/R; float l=length(q),w=fwidth(l)*1.2; vec4 k=vec4(0.); if(l<1.05){ vec3 n=vec3(q,sqrt(max(0.,1.-l*l))); vec3 L=normalize(vec3(dot(uWarm.xyz,u),dot(uWarm.xyz,v),-dot(uWarm.xyz,c)+.25)); float s=clamp(dot(n,L)*1.15+.08,0.,1.); float y=dot(n,ax); vec3 a=mix(A,B,smoothstep(.35,.65,vn(vec2(y*7.+vn(n.xy*3.)*.9,1.)))); k=vec4(a*(.05+s*1.1),smoothstep(1.+w,1.-w,l)); }
        if(ring>0.){ vec2 e=vec2(dot(q,normalize(ax.yx*vec2(1.,-1.))),dot(q,normalize(ax.xy))/.26); float r=length(e); float on=smoothstep(1.35,1.42,r)*smoothstep(2.15,2.05,r)*(.55+.45*smoothstep(.3,.6,vn(vec2(r*13.,2.)))); if(e.y<0.||l>1.) k=mix(k,vec4(B*1.1,1.),on*.8); } return k; }
      void main(){ vec3 d=normalize(vD); vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5); vec3 c=mix(textureLod(uA,uv,0.).rgb,textureLod(uB,uv,0.).rgb,uK.x); float t=dot(d,uWarm.xyz)*.5+.5,k=smoothstep(.80,.30,t); c+=(star(d,34.)*vec3(1.4,1.35,1.6)*1.6+star(d.yzx,70.)*.8)*uK.y*k;
        vec4 f=far(d,normalize(vec3(.55,.42,-.72)),.115,vec3(.62,.30,.30),vec3(1.05,.66,.48),normalize(vec3(.35,.9,.2)),1.); c=mix(c,f.rgb*uK.z,f.a*.92); f=far(d,normalize(vec3(-.80,-.12,-.58)),.055,vec3(.22,.34,.50),vec3(.42,.60,.70),normalize(vec3(-.3,.9,.2)),0.); c=mix(c,f.rgb*uK.z,f.a*.9); f=far(d,normalize(vec3(-.28,.33,.90)),.075,vec3(.40,.28,.50),vec3(.66,.52,.72),normalize(vec3(.6,.7,.2)),0.); c=mix(c,f.rgb*uK.z,f.a*.9);
        o=vec4(min(c*uGain,vec3(40.)),0.); }` }), me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 60; me.userData.sky = true; W.root.add(me); this.dm = me; return me;
  }
  // from one hour to another: k from 0 to 1
  hour(a, b, k) { const H = this.o.hours, A = H[a], B = H[b], u = this.sky, m = (p, q) => p.map((v, i) => v + (q[i] - v) * k); u.uA.value = this.paintHour(a); u.uB.value = this.paintHour(b); u.uK.value.set(k, (A.stars ?? 1) + ((B.stars ?? 1) - (A.stars ?? 1)) * k, (A.worlds ?? 1) + ((B.worlds ?? 1) - (A.worlds ?? 1)) * k, 0); this.u.uWarmC.value.set(...m(A.light[0], B.light[0])); this.u.uCoolC.value.set(...m(A.light[1], B.light[1])); }
}
const PV = new THREE.Matrix4(), FR = new THREE.Frustum(), BX = new THREE.Box3();

// ---- shapes on balls
// set a shape made on flat ground down on a ball. f: ball.frame(dir, turn). bend: it follows the ground round; else it stands stiff. low: how dark it is where it meets the ground (1: not at all)
export function on(dst, src, f, o = {}) {
  const b = f.ball, r = b.r, k = b.inner ? -1 : 1, st = dst.p.length / 3, n = src.p.length / 3, P = src.p, NN = src.n, { U, F: Z, E: X } = f, y0 = o.y || 0, low = o.low ?? .5, tall = o.tall ?? .55, d = V(), t = V(), q = V(), w = V(), tint = o.tint; const S = o.s ?? 1;
  for (let i = 0; i < n; i++) { const x = P[i * 3] * S, y = P[i * 3 + 1] * S + y0, z = P[i * 3 + 2] * S, nx = NN[i * 3], ny = NN[i * 3 + 1], nz = NN[i * 3 + 2]; let ax, ay, az, bx, by, bz;
    if (o.bend) { const l = hypot(x, z), a = l / r; if (l > 1e-6) { t.set((X.x * x + Z.x * z) / l, (X.y * x + Z.y * z) / l, (X.z * x + Z.z * z) / l); } else t.copy(Z); const c = cos(a), s = sin(a) * k; d.copy(f.d).multiplyScalar(c).addScaledVector(t, abs(s)); const h = o.hug === 0 ? f.y || 0 : b.h(d), R = r + k * (h + y); ax = d.x * R; ay = d.y * R; az = d.z * R; // the normal goes round with it
      const nt = nx * (l ? x / l : 0) + nz * (l ? z / l : 1), ns = l ? nx * z / l - nz * x / l : nx, u2 = w.copy(d).multiplyScalar(k), t2 = q.copy(t).multiplyScalar(c).addScaledVector(U, -sin(a) * k), sx = l ? (X.x * z - Z.x * x) / l : X.x, sy = l ? (X.y * z - Z.y * x) / l : X.y, sz = l ? (X.z * z - Z.z * x) / l : X.z; bx = u2.x * ny + t2.x * nt + sx * ns; by = u2.y * ny + t2.y * nt + sy * ns; bz = u2.z * ny + t2.z * nt + sz * ns; }
    else { ax = f.o.x + X.x * x + U.x * y + Z.x * z; ay = f.o.y + X.y * x + U.y * y + Z.y * z; az = f.o.z + X.z * x + U.z * y + Z.z * z; bx = X.x * nx + U.x * ny + Z.x * nz; by = X.y * nx + U.y * ny + Z.y * nz; bz = X.z * nx + U.z * ny + Z.z * nz; }
    dst.p.push(ax, ay, az); dst.n.push(bx, by, bz); dst.t.push(src.t[i * 2], src.t[i * 2 + 1]); const g = low < 1 ? low + (1 - low) * min(1, max(0, y / tall)) : 1; for (let e = 0; e < 4; e++) { dst.c.push(src.c[i * 4 + e] * (e === 3 ? g : tint ? tint[e] : 1)); dst.f.push(src.f[i * 4 + e]); } }
  for (const i of src.i) dst.i.push(i + st); return dst;
}
// the ground of a ball: six faces of n by n, colours from paint(d, frame of three directions), darker where something stands on it
// grounds() does it a side at a time, for a build that must not hold up the picture; ground() does all of it at once
export const ground = (...a) => { const g = grounds(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } };
export function* grounds(dst, b, o) {
  const n = o.n, r = b.r, k = b.inner ? -1 : 1, s = dst.s, A = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], e = .02, d = V(), t = V(), q = V(), p = V(), a1 = V(), a2 = V(), nn = V(), off = o.lift || 0, h = o.h || (x => b.h(x)), S = o.shade === false ? [] : b.solids.filter(q => !q.noShade);
  for (const f of A) { const w = V(...f), u = V(f[1], f[2], f[0]), v = V().crossVectors(w, u), st = dst.p.length / 3;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = tan((i / n * 2 - 1) * PI / 4), y = tan((j / n * 2 - 1) * PI / 4); d.copy(w).addScaledVector(u, x).addScaledVector(v, y).normalize(); const h0 = h(d), R = r + k * (h0 + off); p.copy(d).multiplyScalar(R); flat(u, d, a1); a2.crossVectors(d, a1); const h1 = h(t.copy(d).addScaledVector(a1, e).normalize()), h2 = h(q.copy(d).addScaledVector(a2, e).normalize()); nn.copy(d).multiplyScalar(e * r).addScaledVector(a1, -(h1 - h0) * k).addScaledVector(a2, -(h2 - h0) * k).normalize().multiplyScalar(k); const c = o.paint(d, h0); let ao = c[3] ?? 1;
      for (const m of S) { if (m.y0 > h0 + 1.2 || m.y1 < h0 + .12) continue; let l; if (m.r) { if (d.dot(m.d) < .5) continue; l = t.copy(p).addScaledVector(m.d, -p.dot(m.d)).length() - m.r; } else { if (p.distanceToSquared(m.m) > (m.rad + 2) ** 2) continue; t.subVectors(p, m.f.o); l = hypot(max(0, abs(t.dot(m.f.E) - m.x) - m.hw), max(0, abs(t.dot(m.f.F) - m.z) - m.hd)); } if (l < .9) ao *= .42 + .58 * sqrt(max(0, l) / .9); }
      dst.p.push(p.x, p.y, p.z); dst.n.push(nn.x, nn.y, nn.z); dst.t.push(x * r * s.u, y * r * s.u); dst.c.push(c[0], c[1], c[2], ao); dst.f.push(s.l, s.g, s.r, s.m); }
    const cut = o.cut; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q0 = st + j * (n + 1) + i, L = k > 0 ? [q0, q0 + 1, q0 + n + 2, q0, q0 + n + 2, q0 + n + 1] : [q0, q0 + n + 2, q0 + 1, q0, q0 + n + 1, q0 + n + 2]; for (let z = 0; z < 6; z += 3) { if (cut) { const P = dst.p; t.set(0, 0, 0); for (let m = 0; m < 3; m++) { const g = L[z + m] * 3; t.x += P[g]; t.y += P[g + 1]; t.z += P[g + 2]; } if (cut(t.normalize())) continue; } dst.i.push(L[z], L[z + 1], L[z + 2]); } } yield; }
  return dst;
}
// lamplight on still things: how much of it each corner gets is given off by the corner itself, so that any number of lamps costs nothing. lamps: [{ p: from the middle, k, c: [r, g, b], reach }]
export const glowBy = (...a) => { const g = glows(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } };
export function* glows(g, lamps, solid = 0) {
  if (!lamps.length) return g; const P = g.p, L = lamps.map(l => ({ x: l.p.x, y: l.p.y, z: l.p.z, k: l.k ?? 1.6, c: l.c || [1.25, .92, .55], R2: (l.reach || 6) ** 2 }));
  for (let i = 0, n = P.length / 3; i < n; i++) { if (i % 5000 === 4999) yield; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (g.f[i * 4 + 1] > 1) continue; let e = 0, r = 0, u = 0, b = 0; for (const l of L) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, q = dx * dx + dy * dy + dz * dz; if (q > l.R2) continue; const d = sqrt(q) + .01, w = max(0, .22 + .78 * (g.n[i * 3] * dx + g.n[i * 3 + 1] * dy + g.n[i * 3 + 2] * dz) / d), f = (1 - q / l.R2) ** 2, k = l.k * w * f / (.35 + q * .55); if (solid && blocked(x, y, z, dx, dy, dz, solid)) continue; e += k; r += k * l.c[0]; u += k * l.c[1]; b += k * l.c[2]; } if (e < .004) continue; g.f[i * 4 + 1] += min(6, e); const m = min(1, e * 1.4), c = i * 4; g.c[c] = min(2, g.c[c] * (1 + (r / e - 1) * m)); g.c[c + 1] *= 1 + (u / e - 1) * m; g.c[c + 2] *= 1 + (b / e - 1) * m; } return g;
}
// is the ball itself in the way of a lamp
const blocked = (x, y, z, dx, dy, dz, r) => { const a = dx * dx + dy * dy + dz * dz, t = -(x * dx + y * dy + z * dz) / a; if (t <= .02 || t >= 1) return false; return hypot(x + dx * t, y + dy * t, z + dz * t) < r; };
export { V as vec3, Geo };
