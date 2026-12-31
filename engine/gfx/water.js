// Still water (ponds, lakes, canals) that mirrors what stands round it, and open sea with rolling waves that boats can ride.
import * as THREE from 'three';
import { COMMON, SUN, GRID } from './glsl.js';
import { GALE, galeUniforms, galeAt, galeSet } from './gale.js';
const SUNK = ['uTime', 'uWind', 'uGain', 'uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK', 'uVis', 'uBounce', 'uGround', 'uMap', 'uCloudSh', 'uRefl', 'uRes', 'uEnv', 'uEnvOn', 'uVolR', 'uVolG', 'uVolB', 'uVolC', 'uVolOrg', 'uVolInv', 'uWet', 'uRainH', 'uRainB'];
// o: { y, geometry, deep, shallow (colours), clear (metres you can see down), ripple, scale, foam }. Call R.mirror({ y }) for the reflection.
export function lake(R, o) {
  const u = {}; for (const k of SUNK) u[k] = R.U[k]; const V = a => ({ value: new THREE.Vector3(...a) }); Object.assign(u, { uDeep: V(o.deep || [.012, .045, .045]), uShal: V(o.shallow || [.10, .16, .09]), uW: { value: new THREE.Vector4(o.clear || .9, o.ripple ?? .5, o.scale || .55, o.foam ?? .5) }, uRings: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) } });
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, defines: o.lamps ? { LAMPS: 1 } : {}, vertexShader: 'out vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }', fragmentShader: COMMON + SUN + GRID + /* glsl */`in vec3 vP; out vec4 o; uniform sampler2D uRefl; uniform vec2 uRes; uniform vec3 uDeep,uShal; uniform vec4 uW,uRings[6]; uniform float uGain;
    vec2 rip(vec2 q){ float e=.05; float t=uTime; vec2 d=vec2(0.); float a=1.; for(int i=0;i<3;i++){ vec2 m=q+vec2(t*.21,-t*.16)*(1.+float(i)*.6); float h=vn(m); d+=a*vec2(vn(m+vec2(e,0.))-h,vn(m+vec2(0.,e))-h)/e; q=mat2(.8,.6,-.6,.8)*q*2.3+5.; a*=.42; } return d; }
    void main(){ vec3 V=normalize(cameraPosition-vP); float dist=length(cameraPosition-vP); vec2 d=rip(vP.xz*uW.z*1.6)*uW.y*(.4+uWind.z); for(int i=0;i<6;i++){ vec4 r=uRings[i]; float age=uTime-r.z; if(age<0.||age>4.) continue; vec2 k=vP.xz-r.xy; float l=length(k); d+=k/(l+.01)*sin((l-age*1.1)*14.)*exp(-abs(l-age*1.1)*3.5)*exp(-age*1.1)*r.w; }
      float fl=1./(1.+dist*.045); vec3 N=normalize(vec3(-d.x*.16*fl,1.,-d.y*.16*fl)); float nv=clamp(dot(V,N),0.,1.); float F=.02+.98*pow(1.-nv,5.); F=mix(F,F*.8+.08,.5);
      vec2 suv=gl_FragCoord.xy/uRes; suv.y=1.-suv.y; vec2 off=N.xz*vec2(.55,.9)*(.35+.65*fl); vec3 ref=textureLod(uRefl,clamp(suv+vec2(off.x,-off.y),.002,.998),clamp(uW.y*1.2+dist*.012,0.,3.)).rgb;
      float g=groundY(vP.xz+d*.05); float dep=max(0.,vP.y-g); float path=dep/max(V.y,.22); float ab=exp(-path/uW.x); float s=sunShadow(vP,vec3(0.,1.,0.)); vec4 vis=skyVis(vP,.3); vec3 sky=skyLight(vec3(0.,1.,0.),vis);
      vec3 bed=textureLod(uBounce,mapUV(vP.xz+d*.10),1.5).rgb*.8; float ca=pow(1.-abs(sin(vn(vP.xz*2.2+uTime*.35)*6.283+uTime*.8)),6.); bed*=1.+s*ca*1.1*ab; vec3 body=(uDeep*(uSunCol*s*.55+sky)+uShal*(uSunCol*s*.6+sky)*exp(-dep*1.3)*.5); vec3 col=mix(body,bed*uShal*4.,ab*ab);
      #ifdef LAMPS
      col+=uShal*volC(vP+vec3(0.,.4,0.))*.3;
      #endif
      vec3 H=normalize(uSunDir+V); float sp=pow(clamp(dot(normalize(vec3(-d.x*.30,1.,-d.y*.30)),H),0.,1.),700.)*26.; col=mix(col,ref,F)+uSunCol*s*sp*(.3+F*3.);
      float ed=smoothstep(.10,0.,dep-.035*vn(vP.xz*5.+uTime*.5)); col=mix(col,(uSunCol*s*.5+sky)*vec3(.75,.80,.72),ed*uW.w*.45); o=vec4(min(col*uGain,vec3(40.)),.2); }` });
  const me = new THREE.Mesh(o.geometry, m); me.position.y = o.y || 0; let ri = 0; me.userData.ring = (x, z, k = 1) => { m.uniforms.uRings.value[ri = (ri + 1) % 6].set(x, z, R.time, k); }; R.add(me, { mirror: false }); return me;
}

// a second map of the bed further out, and waves that grow with the distance from the harbour
const OUTER = o => /* glsl */`
#ifdef GALE
${o.gale ? GALE(o.gale) : ''}
#endif
#ifdef WIDE
uniform vec4 uWide;
#endif
#ifdef SWELL
uniform vec4 uSwell; uniform float uSwellK; float swell(vec2 q){ return mix(1.,uSwellK,smoothstep(uSwell.z,uSwell.w,length(q-uSwell.xy))); }
#else
#define swell(q) 1.
#endif
`;
// ---- open sea. The same waves are worked out in the shader and in Wave.at(), so boats sit in the water you see.
export class Sea {
  // o: { y, height, len, dir, deep, shallow, clear, chop, far, depth(x, z) -> height of the bed, for shelter near land, points: how many lamps can shine on it (see shine), hulls: how many open boats keep the water out (see hull),
  //   shade: how much of a shadow the body of the water takes (1 all of it), gale: { waves, lee, glsl } a storm that can get up in it (gale.js; sea.rough from 0 to 1),
  //   wide: { org, size } a second, larger map of the bed (map.wide, kept beside the first by the renderer), swell: { x, z, r0, r1, k } bigger waves further out }
  constructor(R, o = {}) {
    this.R = R; this.o = o; const H = o.height ?? .35, L = o.len || 17, a0 = o.dir ?? .6; this.sw = o.swell; this.w = [[1, 0, 1], [.62, .55, .55], [.40, -.75, .34], [.23, 1.25, .20], [.14, -.35, .12]].map(([l, a, h], i) => ({ k: 2 * Math.PI / (L * l), a: a0 + a, h: H * h, s: Math.sqrt(9.81 * 2 * Math.PI / (L * l)) * .82, p: i * 1.7 }));
    const u = this.u = {}; for (const k of SUNK) u[k] = R.U[k]; Object.assign(u, R.skyU, { uWave: { value: this.w.map(w => new THREE.Vector4(Math.cos(w.a) * w.k, Math.sin(w.a) * w.k, w.h, w.s)) }, uPh: { value: this.w.map(w => w.p) }, uDeep: { value: new THREE.Vector3(...(o.deep || [.008, .045, .075])) }, uShal: { value: new THREE.Vector3(...(o.shallow || [.05, .30, .28])) }, uAt: { value: new THREE.Vector2() }, uFoam: { value: o.foam ?? 1 }, uSea: { value: new THREE.Vector4(o.y || 0, o.clear || 2.4, o.far || 700, o.chop ?? 1) }, uWake: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uWakeD: { value: Array.from({ length: 12 }, () => new THREE.Vector2()) } }); if (o.points) { u.uPt = { value: Array.from({ length: o.points }, () => new THREE.Vector4(0, -99, 0, 0)) }; u.uPc = { value: Array.from({ length: o.points }, () => new THREE.Vector3()) }; } if (o.wide) u.uWide = { value: new THREE.Vector4(o.wide.org[0], o.wide.org[1], 1 / o.wide.size[0], 1 / o.wide.size[1]) }; if (o.swell) { const s = o.swell; u.uSwell = { value: new THREE.Vector4(s.x, s.z, s.r0, s.r1) }; u.uSwellK = { value: s.k }; } if (o.gale) Object.assign(u, galeUniforms(this, o.gale)); if (o.hulls) { u.uHull = { value: Array.from({ length: o.hulls }, () => new THREE.Vector4(0, -9999, 1, 1)) }; u.uHullD = { value: Array.from({ length: o.hulls }, () => new THREE.Vector2(0, 1)) }; }
    // rings that get wider with distance, moving with the camera
    const rings = 74, seg = 112, P = new Float32Array((rings + 1) * (seg + 1) * 3), I = []; for (let j = 0; j <= rings; j++) { const t = j / rings, r = 1.2 * t * rings * .32 + ((o.far || 700) - 30) * t ** 5; for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * Math.PI, q = (j * (seg + 1) + i) * 3; P[q] = Math.cos(a) * r; P[q + 2] = Math.sin(a) * r; } } for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const q = j * (seg + 1) + i; I.push(q, q + 1, q + seg + 2, q, q + seg + 2, q + seg + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, defines: { ...(o.lamps ? { LAMPS: 1 } : {}), ...(o.mirror ? { MIRROR: 1 } : {}), ...(o.points ? { POINTS: o.points } : {}), ...(o.hulls ? { HULLS: o.hulls } : {}), ...(o.wide ? { WIDE: 1 } : {}), ...(o.swell ? { SWELL: 1 } : {}), ...(o.roof ? { ROOF: 1 } : {}), ...(o.gale ? { GALE: o.gale.waves.length } : {}) }, vertexShader: COMMON + OUTER(o) + `uniform vec4 uWave[5],uSea; uniform float uPh[5]; uniform vec2 uAt; uniform sampler2D uGround; uniform vec4 uMap; out vec3 vP; out vec2 vQ; out float vCrest,vDep;
      #ifdef GALE
      out float vBig;
      #endif
      void main(){ vec2 q=position.xz+uAt; vec2 uv=(q-uMap.xy)*uMap.zw; float in1=step(0.,uv.x)*step(0.,uv.y)*step(uv.x,1.)*step(uv.y,1.); float g=mix(-30.,textureLod(uGround,uv,0.).r,in1);
      #ifdef WIDE
      { vec2 u2=(q-uWide.xy)*uWide.zw; float in2=step(0.,u2.x)*step(0.,u2.y)*step(u2.x,1.)*step(u2.y,1.); if(in1<.5) g=mix(-30.,textureLod(uGround,u2,0.).g,in2); }
      #endif
      vDep=uSea.x-g; float sh=(smoothstep(.1,5.,vDep)*.88+.12)*swell(q); float d=length(position.xz),dk=sh/max(.001,swell(q)),fd=smoothstep(uSea.z*.55,uSea.z*.1,d); sh*=fd; vec3 p=vec3(q.x,uSea.x,q.y); vCrest=0.; for(int i=0;i<5;i++){ vec4 w=uWave[i]; float a=dot(w.xy,q)-w.w*uTime+uPh[i]; float s=sin(a),c=cos(a); p.y+=w.z*s*sh; p.xz-=normalize(w.xy)*w.z*c*sh*.75; vCrest+=w.z*s*sh; }
      #ifdef GALE
      { vec3 b=gale(q)*dk*fd; p.y+=b.x; vBig=b.x; }
      #endif
      vP=p; vQ=q; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: COMMON + SUN + GRID + '#define GALE_FS\n' + OUTER(o) + `uniform vec4 uWave[5],uSea,uWake[12]; uniform vec2 uWakeD[12]; uniform float uPh[5],uGain,uEnvOn,uFoam; uniform vec3 uDeep,uShal,uHor,uZen,uGlow; uniform samplerCube uEnv; uniform sampler2D uRefl; uniform vec2 uRes; in vec3 vP; in vec2 vQ; in float vCrest,vDep; out vec4 o;
      #ifdef GALE
      in float vBig;
      #endif
      #ifdef POINTS
      uniform vec4 uPt[POINTS]; uniform vec3 uPc[POINTS];
      #endif
      vec2 chop(vec2 q){ float e=.04,a=1.; vec2 d=vec2(0.); for(int i=0;i<4;i++){ vec2 m=q+vec2(uTime*.35,uTime*.22)*(1.+float(i)*.5); float h=vn(m); d+=a*vec2(vn(m+vec2(e,0.))-h,vn(m+vec2(0.,e))-h)/e; q=mat2(.8,.6,-.6,.8)*q*2.1+3.7; a*=.52; } return d; }
      #ifdef HULLS
      uniform vec4 uHull[HULLS]; uniform vec2 uHullD[HULLS];
      #endif
      void main(){
      #ifdef HULLS
      for(int i=0;i<HULLS;i++){ vec4 b=uHull[i]; vec2 k=vQ-b.xy,dr=uHullD[i]; k=vec2(dot(k,vec2(dr.y,-dr.x))/b.w,dot(k,dr)/b.z); if(dot(k,k)<1.) discard; }
      #endif
      vec3 V=normalize(cameraPosition-vP); float dist=length(cameraPosition-vP); float sh=(smoothstep(.1,5.,vDep)*.88+.12)*swell(vQ); vec2 s=vec2(0.); for(int i=0;i<5;i++){ vec4 w=uWave[i]; float a=dot(w.xy,vQ)-w.w*uTime+uPh[i]; s+=w.xy*w.z*cos(a)*sh; }
      #ifdef GALE
      vec3 gs=gale(vQ)*sh/max(.001,swell(vQ)); s+=gs.yz;
      #endif
      s/=1.+dist*dist*.00016; float fl=1./(1.+dist*.018); vec2 ch=chop(vQ*.9)*.13*uSea.w*fl; vec3 N=normalize(vec3(-s.x-ch.x,1.,-s.y-ch.y)); float nv=clamp(dot(V,N),0.,1.); float F=.02+.98*pow(1.-nv,5.); vec3 R=reflect(-V,N); /* the back of a wave would mirror what is under the horizon: it is turned up again, but round and not on an edge, or every swell wears a hard rim where the picture of the shore begins */ R.y=sqrt(R.y*R.y+.016)-.010; vec3 ref=textureLod(uEnv,normalize(R),clamp(2.2+dist*.012,1.,4.)).rgb*uEnvOn;
      #ifdef MIRROR
        { vec2 suv=gl_FragCoord.xy/uRes; suv.y=1.-suv.y; vec2 of=N.xz*vec2(.32,.55); vec3 m=textureLod(uRefl,clamp(suv+vec2(of.x,-of.y),.002,.998),1.6).rgb; ref=mix(m,ref,.18); }
      #endif
        float sd=sunShadow(vP,vec3(0.,1.,0.)); vec3 sky=skyLight(vec3(0.,1.,0.),vec4(0.,.5,0.,1.)); float sss=pow(clamp(dot(V,-normalize(uSunDir*vec3(1.,.2,1.)+N*.35)),0.,1.),3.)*clamp(vCrest*1.6+.25,0.,1.); float sb=${o.shade !== undefined ? `mix(${(1 - o.shade).toFixed(2)},1.,sd)` : 'sd'}; vec3 body=uDeep*(uSunCol*sb*.6+sky*1.2)+uShal*uSunCol*sb*sss*.55; float g=groundY(vP.xz); vec3 bed=textureLod(uBounce,mapUV(vP.xz+ch*.7),1.).rgb;
      #ifdef WIDE
      { vec2 u1=mapUV(vP.xz); if(u1.x<0.||u1.y<0.||u1.x>1.||u1.y>1.){ vec2 u2=(vP.xz-uWide.xy)*uWide.zw; g=step(0.,u2.x)*step(0.,u2.y)*step(u2.x,1.)*step(u2.y,1.)>.5?textureLod(uGround,u2,0.).g:-30.; bed=vec3(.62,.50,.34)*(uSunCol*sb*max(uSunDir.y,.1)*1.2+sky*.6)*(.75+.5*vn(vP.xz*.7)); } }
      #endif
      
        #ifdef ROOF
        // o.roof: [[x, z, half width, half depth, glow], ...]: under stone the water has no sky to show
        { float rf=1.; ${(o.roof || []).map(q => `rf=min(rf,smoothstep(.62,1.05,length((vQ-vec2(${q[0].toFixed(2)},${q[1].toFixed(2)}))/vec2(${q[2].toFixed(2)},${q[3].toFixed(2)}))));`).join(' ')} ref=mix(vec3(.012,.075,.062),ref,rf); sky*=mix(vec3(.035,.095,.085),vec3(1.),rf); body*=mix(.55,1.,rf); sd*=rf; sb*=rf; }
        #endif
      float dep=max(0.,vP.y-g); float ab=exp(-dep/uSea.y); body=mix(body,uShal*(uSunCol*sb*.7+sky)*.8,exp(-dep*.28)*.75); body=mix(body,bed*vec3(.46,.62,.56),ab*ab*step(vDep,20.));
        #ifdef LAMPS
        body+=uShal*volC(vP+vec3(0.,.5,0.))*.5; ref+=volC(vP+vec3(R.x,.8,R.z)*2.)*.22;
        #endif
        #ifdef GALE
        body+=galeBody(vQ,vBig,V,N,sky,uShal); ref+=vec3(.62,.74,1.)*uGale.w*(.15+.85*max(R.y,0.));
        #endif
        vec3 col=mix(body,ref,F); vec3 H=normalize(uSunDir+V); vec2 sk=(vec2(vn(vQ*6.3+uTime*1.3),vn(vQ*6.3+31.-uTime*1.1))+.6*vec2(vn(vQ*14.7-uTime*1.7),vn(vQ*14.7+17.+uTime*1.5))-.8)*.19*uSea.w*(.35+.65*fl); vec3 Ns=normalize(vec3(-s.x-ch.x*1.5-sk.x,1.,-s.y-ch.y*1.5-sk.y)); float sp=pow(clamp(dot(Ns,H),0.,1.),420.)*20.+pow(clamp(dot(Ns,H),0.,1.),60.)*.7; col+=uSunCol*sd*sp*(.12+F*2.2);
        #ifdef POINTS
        for(int i=0;i<POINTS;i++){ vec4 q=uPt[i]; if(q.w<=0.) continue; vec3 L=q.xyz-vP; float l2=dot(L,L); L/=sqrt(l2); vec3 h=normalize(L+V); float ns=clamp(dot(normalize(vec3(Ns.x*.8,1.,Ns.z*.8)),h),0.,1.); float g=pow(ns,190.)*3.2+pow(ns,34.)*.16; col+=uPc[i]*q.w*(g*(.25+F*3.)/(1.+l2*.0016)+uDeep*8./(4.+l2)); }
        #endif
        float n=vn(vQ*1.7+uTime*.3)*.6+vn(vQ*4.9-uTime*.4)*.4,fz=vn(vQ*9.7+vec2(uTime*.5,0.))*.6+vn(vQ*21.-uTime*.6)*.4; float foam=smoothstep(.62,.95,vCrest*1.15*uFoam+n*.55)*.55; float ed=dep+(n-.5)*.34+.11*sin(uTime*.9+n*4.); foam=max(foam,max(smoothstep(.17,.02,ed)*.85,smoothstep(.62,.10,ed)*smoothstep(.50,.74,n*.45+fz*.55)*.75)); for(int i=0;i<12;i++){ vec4 w=uWake[i]; float age=uTime-w.z; if(age<0.||age>7.) continue; vec2 k=vQ-w.xy; vec2 dr=uWakeD[i]; float al=dot(k,dr),ac=abs(dot(k,vec2(-dr.y,dr.x))); float wid=.55+age*.55; float a1=exp(-pow(ac-wid,2.)*5.)*.8+exp(-ac*ac*(1.8/(1.+age*.3)))*.7; foam+=a1*smoothstep(1.9,.4,abs(al))*exp(-age*.62)*w.w*smoothstep(.30+age*.05,.62+age*.05,n*.55+fz*.55); } 
        #ifdef GALE
        foam=max(foam,galeFoam(vQ,vBig,n,fz,dist)*smoothstep(0.,.5,sh));
        #endif
        foam=clamp(foam,0.,1.); vec3 fc=(uSunCol*sd*.75+sky)*.78;
        #ifdef LAMPS
        fc+=volC(vP+vec3(0.,.5,0.))*.5;
        #endif
        #ifdef GALE
        fc+=beamOn(vP.xz)*1.6; fc*=1.+(vn(vQ*43.+uTime*.7)*.62+vn(vQ*19.)*.5-.62)*smoothstep(16.,3.,dist)*step(.01,uGale.x); col+=galeGlint(vQ,Ns,V);
        #endif
        col=mix(col,fc,foam); float hz=smoothstep(uSea.z*.35,uSea.z*.95,dist); vec3 hd=normalize(vec3(-V.x,0.02,-V.z)); float az=pow(clamp(dot(normalize(hd.xz),normalize(uSunDir.xz+1e-4))*.5+.5,0.,1.),4.); col=mix(col,uHor+uGlow*az*.6,hz); o=vec4(min(col*uGain,vec3(40.)),.15); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; R.add(this.mesh, { mirror: false, auto: true }); this.wi = 0;
  }
  // height and slope of the water here, now -> [y, sx, sz]
  at(x, z, t = this.R.time) { let y = this.o.y || 0, sx = 0, sz = 0; const dep = y - (this.o.depth ? this.o.depth(x, z) : -30), k = Math.max(0, Math.min(1, (dep - .1) / 4.9)); let sh = k * k * (3 - 2 * k) * .88 + .12; const W = this.sw; if (W) { const e = Math.max(0, Math.min(1, (Math.hypot(x - W.x, z - W.z) - W.r0) / (W.r1 - W.r0))); sh *= 1 + (W.k - 1) * e * e * (3 - 2 * e); } for (const w of this.w) { const cx = Math.cos(w.a) * w.k, cz = Math.sin(w.a) * w.k, a = cx * x + cz * z - w.s * t + w.p; y += w.h * Math.sin(a) * sh; const c = w.h * Math.cos(a) * sh; sx += cx * c; sz += cz * c; } if (this.rough > .001) { const g = galeAt(this, x, z, t), d = k * k * (3 - 2 * k) * .88 + .12; y += g[0] * d; sx += g[1] * d; sz += g[2] * d; } return [y, sx, sz]; }
  wake(x, z, dx, dz, k) { const i = this.wi = (this.wi + 1) % 12; this.u.uWake.value[i].set(x, z, this.R.time, k); this.u.uWakeD.value[i].set(dx, dz); }
  // lamps on the water: list of { x, y, z, c: [r, g, b], k }. The nearest ones to the camera are used
  shine(list, c) { const P = this.u.uPt?.value; if (!P) return; const L = list.filter(l => l.k > .001); for (const l of L) l.d = Math.hypot(l.x - c.x, l.z - c.z) / (.3 + l.k); L.sort((a, b) => a.d - b.d); for (let i = 0; i < P.length; i++) { const l = L[i]; if (!l) { P[i].w = 0; continue; } P[i].set(l.x, l.y, l.z, l.k); this.u.uPc.value[i].set(...l.c); } }
  // no water inside an open boat: i of o.hulls, half its length and width at the waterline
  hull(i, x, z, ry, l, w) { this.u.uHull.value[i].set(x, z, l, w); this.u.uHullD.value[i].set(Math.sin(ry), Math.cos(ry)); }
  // a drop of spray, flying at (vx, vy, vz) until it falls back in
  spray(x, y, z, vx, vy, vz) { const S = this.drops ||= this.makeDrops(), i = S.i = (S.i + 1) % S.n, q = S.q[i]; S.live = 1; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.l = 1; }
  makeDrops() { const n = 160, R = this.R, g = new THREE.BufferGeometry(), S = { n, i: 0, g, q: Array.from({ length: n }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 })), live: 0 }; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(n), 1)); const u = { uRes: R.U.uRes, uSunCol: R.U.uSunCol, uSkyUp: R.U.uSkyUp, uGain: R.U.uGain }; const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: 'in float aL; uniform vec2 uRes; out float l; void main(){ l=aL; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=l>0.?projectionMatrix*v:vec4(2.,2.,2.,1.); gl_PointSize=uRes.y*(.05+.16*(1.-l))/max(.4,-v.z); }', fragmentShader: 'precision highp float; in float l; uniform vec3 uSunCol,uSkyUp; uniform float uGain; out vec4 o; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.15,r)*min(1.,l*1.6)*.55; if(a<.01) discard; o=vec4((uSunCol*.34+uSkyUp*.9)*a*uGain,a); }' }); S.m = new THREE.Points(g, m); S.m.frustumCulled = false; S.m.renderOrder = 17; R.fx.add(S.m); return S; }
  update(c) { if (this.gale) galeSet(this); const s = .8; this.u.uAt.value.set(Math.round(c.x / s) * s, Math.round(c.z / s) * s); const D = this.drops; if (!D || !D.live && !D.m.visible) return; const dt = Math.min(.05, this.R.time - (D.t ?? this.R.time)); D.t = this.R.time; const { position: P, aL: A } = D.g.attributes; let live = 0; D.q.forEach((q, i) => { if (q.l > 0) { live++; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.l -= dt * 1.15; if (q.vy < 0 && q.y < (this.o.y || 0) - .3) q.l = 0; P.setXYZ(i, q.x, q.y, q.z); } A.setX(i, Math.max(0, q.l)); }); P.needsUpdate = A.needsUpdate = true; D.m.visible = live > 0; D.live = live; }
}
