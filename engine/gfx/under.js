// Being under water. The sea takes the red out of the light first, gives its own blue back with distance, bends the sun into dancing
// lines on everything below, and lets shafts of it down through the haze. From below, the surface is a bright round window on the sky.
//
//   look: R => { const sea = new Under(R, { ... }); return { ..., sea, dress: m => sea.dress(m), haze: sea.haze({ ... }) }; }
//   in build(): sea.open(seaMesh)     each frame: sea.update(dt, camera, list of glowing lamps)
//
// dress() goes over every surface the world makes (people, fish, stone), so nothing in the water misses out.
//   night: [from, to, left]   far down the last of the daylight goes, between those two depths. Left out: never
//   sea.beam(i, x, y, z, dx, dy, dz, reach, half angle, [r, g, b])   two lamps that throw a cone of light on whatever it falls on (reach 0: off)
//   sea.sonar(x, y, z)        a ping that runs out and draws the shape of what it meets in lines of light, for a few seconds, however dark it is
import * as THREE from 'three';
import { COMMON } from './glsl.js';
import { SKY } from './sky.js';
const V3 = a => new THREE.Vector3(...a), n = v => ({ value: v }), LAMPS = 6;

// what light does on its way through water. side: 1 while the camera is below
const WATER = /* glsl */`
uniform vec4 uWat,uPing; uniform vec3 uSeaK,uSeaUp,uSeaDn; uniform sampler2D uCau; uniform vec4 uLampP[${LAMPS}]; uniform vec3 uLampC[${LAMPS}]; uniform vec4 uNite,uSon,uSonK,uBeamP[2],uBeamD[2]; uniform vec3 uBeamC[2];
float night(float y){ return mix(1.,uNite.z,smoothstep(uNite.x,uNite.y,-y)); }
vec3 seaCol(vec3 d, float y){ float k=exp(min(y,0.)*uWat.z); vec3 c=mix(uSeaDn,uSeaUp,k); float u=d.y*.5+.5; c*=mix(.30,1.15,smoothstep(.12,.95,u)); float m=clamp(dot(d,uSunDir),0.,1.); return (c+(uSeaUp*.9+.05)*(pow(m,3.)*.45+pow(m,16.)*.9)*k)*night(y); }
float caustic(vec3 p){ float dp=max(0.,-p.y); vec2 q=p.xz-uSunDir.xz/uSunDir.y*p.y; float l=clamp(dp*.09,0.,2.6); vec2 e=vec2(textureLod(uCau,q*.145,l).r,textureLod(uCau,q.yx*.093+.37,l+.4).r)*6.; float c=.30+.42*e.x*(.35+.65*e.y)+.22*e.y; return mix(1.,c,uWat.y*(.38+.62*exp(-dp*.06))); }
vec3 seaFog(vec3 col, vec3 p){ if(uWat.x<.5) return col; vec3 r=p-cameraPosition; float d=length(r); r/=d; vec3 t=exp(-uSeaK*d); return col*t+seaCol(r,cameraPosition.y+(p.y-cameraPosition.y)*.4*exp(-d*.035))*(1.-t); }
`;
export class Under {
  constructor(R, o = {}) {
    this.R = R; this.o = o; this.side = 0; this.ping = -1; const U = R.U;
    this.u = { uWat: n(new THREE.Vector4(0, o.caustics ?? 1, o.dim ?? .055, 0)), uSeaK: n(V3(o.loss || [.115, .036, .031])), uSeaUp: n(V3(o.up || [.03, .34, .46])), uSeaDn: n(V3(o.down || [.004, .05, .13])), uCau: n(R.white), uPing: n(new THREE.Vector4(0, 0, 0, -1)), uLampP: n(Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -999, 0, 0))), uLampC: n(Array.from({ length: LAMPS }, () => new THREE.Vector3())),
      uNite: n(new THREE.Vector4(...(o.night || [1e4, 2e4, 1]), 0)), uSon: n(new THREE.Vector4(0, 0, 0, 0)), uSonK: n(new THREE.Vector4(0, 0, 0, 0)), uBeamP: n([new THREE.Vector4(), new THREE.Vector4()]), uBeamD: n([new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, 1)]), uBeamC: n([new THREE.Vector3(), new THREE.Vector3()]) };
    // light bent by the waves: nine ripples that tile, followed back from the sea bed to where each ray came in; where rays crowd together it is bright
    this.mCau = R.fsMaterial(`precision highp float; in vec2 vUv; out vec4 o; uniform float uT; void main(){ vec2 q=vUv*6.2831853,x=q; vec4 H=vec4(0.); for(int it=0;it<4;it++){ vec2 g=vec2(0.); H=vec4(0.); for(int i=0;i<9;i++){ float f=float(i); vec2 k=i<3?vec2(1.+f,2.-f*2.):i<6?vec2(f-1.,5.-f*.0-(f-3.)*3.):vec2(4.-(f-6.)*4.,3.+(f-6.)*1.); k=floor(k+.5); float l=length(k); float a=dot(k,x)+uT*(.55+.38*sqrt(l))*(mod(f,2.)<.5?1.:-1.)+f*2.1; float h=.42/(l*l)*(1.+.25*sin(f*5.)); g+=k*cos(a)*h; float s=-sin(a)*h; H+=vec4(k.x*k.x,k.x*k.y,k.x*k.y,k.y*k.y)*s; } x=q-g*.95; } float det=(1.+H.x*.95)*(1.+H.w*.95)-H.y*H.z*.9025; float b=1./(abs(det)+.10); o=vec4(clamp(b*.62,0.,6.)/6.,0.,0.,1.); }`, { uT: n(0) });
    void U;
  }
  // the haze pass turns into shafts of light
  haze(h = {}) { return { density: [h.thick ?? .011, 0, .5, .8], color: [0, 0, 0], sun: h.sun || [.10, .42, .50, .55], reach: h.reach || 32, sky: 1, shafts: { uniforms: { uCau: this.u.uCau, uWat: this.u.uWat }, glsl: 'uniform sampler2D uCau; uniform vec4 uWat; float shaft(vec3 q){ if(q.y>0.||uWat.x<.5) return 0.; vec2 p=q.xz-uSunDir.xz/uSunDir.y*q.y; float a=textureLod(uCau,p*.030+uTime*.002,2.5).r*6.,b=textureLod(uCau,p.yx*.013-.2,3.).r*6.; return smoothstep(.55,2.1,a*b)*1.9*exp(q.y*.040)+.10*exp(q.y*.06); }' } }; }
  // teach a surface about water
  dress(m, o) {
    if (o?.alive) m.defines.ALIVE = 1; // what lives answers a ping in a warmer colour than rock
    let f = m.fragmentShader; const at = f.lastIndexOf('void main(){'); if (at < 0 || !f.includes('outC=vec4(clamp(col*uGain,') || !m.defines.SUN) return m; let head = f.slice(0, at), body = f.slice(at);
    body = body.replaceAll('uSunCol', '(uSunCol*seaS)').replaceAll('skyLight(', 'seaA*skyLight(').replaceAll('bounce(', 'seaA*bounce(').replace('void main(){', `vec3 seaS=vec3(1.),seaA=vec3(1.);
      void main(){ { float dp=max(0.,-vP.y); vec3 ab=exp(-dp*vec3(${(this.o.sink || [.052, .0145, .010]).map(v => v.toFixed(5)).join()})); ab*=(.38+.62*exp(-dp*.052))*night(vP.y); seaA=ab; seaS=vP.y<.05?ab*caustic(vP):vec3(1.); }`)
      .replace('outC=vec4(clamp(col*uGain,', `for(int i=0;i<${LAMPS};i++){ vec4 l=uLampP[i]; if(l.w<=0.) continue; vec3 r=l.xyz-vP; float d2=dot(r,r); if(d2>l.w*l.w) continue; float d=sqrt(d2); float k=1.-d2/(l.w*l.w); col+=uLampC[i]*(alb*(.30+.70*clamp(dot(Nb,r/(d+.01)),0.,1.))+.02)*k*k/(.35+d2*.35); }
      if(uPing.w>0.){ float r=length(vP-uPing.xyz); float a=uPing.w; col+=vec3(.25,1.,.85)*(smoothstep(.55+a*.03,0.,abs(r-a))*2.6+smoothstep(9.,0.,a-r)*step(r,a)*.34)*exp(-a*.036)*(.30+lum(alb)); }
      { float dk=smoothstep(-20.,-27.,vP.y)*step(.5,uWat.x); col+=alb*uSunCol*seaA*vec3(.165,.172,.170)*(.62-.38*Nb.y)*dk; } // far down, pale sand throws light back up onto whatever stands on it
      for(int i=0;i<2;i++){ vec4 l=uBeamP[i]; if(l.w<=0.) continue; vec3 r=vP-l.xyz; float d=length(r)+.001; r/=d; float co=uBeamD[i].w,k=smoothstep(co,mix(co,1.,.55),dot(r,uBeamD[i].xyz))*max(0.,1.-d/l.w); col+=uBeamC[i]*(alb*(.10+.90*clamp(dot(Nb,-r),0.,1.))+.015)*k*exp(-uSeaK*d*.6)/(1.+d*d*.0055); }
      col=seaFog(col,vP);
      if(uSonK.x>0.){ vec3 r=vP-uSon.xyz; float d=length(r),a=uSon.w-d,h=vP.y*(uSonK.z),w=fwidth(h)*1.3+.02,l=1.-smoothstep(w*.5,w*1.6,abs(fract(h)-.5)),e=length(vP-cameraPosition),rm=pow(1.-abs(dot(Nb,(vP-cameraPosition)/e)),2.2); l*=smoothstep(.55,.2,w); vec3 sc=mix(vec3(.16,1.,.78),vec3(.34,.42,1.5),smoothstep(8.,62.,d));
        #ifdef ALIVE
        sc=mix(vec3(1.5,.86,.30),vec3(1.5,.42,.62),smoothstep(10.,66.,d))*1.15;
        #endif
        /* (what the ring has not reached yet: a is far below nothing there, and exp of that would be endless, which turns the rock black) */ float a1=max(a,0.); col+=sc*(l*.62+rm*.55+.035+exp(-a1*1.1)*.8)*exp(-a1*uSonK.y)*step(0.,a)*uSonK.x*exp(-e*.011); }
      outC=vec4(clamp(col*uGain,`);
    m.fragmentShader = head + WATER.replace('uniform vec4 uWat,uPing;', 'uniform vec4 uWat,uPing;') + body; Object.assign(m.uniforms, this.u); if (!m.uniforms.uSunDir) m.uniforms.uSunDir = this.R.U.uSunDir; m.needsUpdate = true; return m;
  }
  // sea: a Sea from water.js. Its waves are drawn from above; the same waves are drawn from below here
  open(sea) {
    const R = this.R; this.sea = sea; const rt = this.rt = R.own(new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping })); this.u.uCau.value = rt.texture; this.mCau.uniforms.uT.value = 3; R.pass(this.mCau, rt);
    const s = sea.mesh.material, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, uniforms: { ...s.uniforms, ...R.skyU, ...this.u }, vertexShader: s.vertexShader, fragmentShader: COMMON + SKY + WATER.replace('uniform vec3 uSunDir;', '') + /* glsl */`uniform vec4 uWave[5]; uniform float uPh[5],uGain; in vec3 vP; in vec2 vQ; in float vCrest,vDep; out vec4 o;
      vec2 chop(vec2 q){ float e=.04,a=1.; vec2 d=vec2(0.); for(int i=0;i<3;i++){ vec2 m=q+vec2(uTime*.35,uTime*.22)*(1.+float(i)*.5); float h=vn(m); d+=a*vec2(vn(m+vec2(e,0.))-h,vn(m+vec2(0.,e))-h)/e; q=mat2(.8,.6,-.6,.8)*q*2.1+3.7; a*=.5; } return d; }
      void main(){ vec3 V=vP-cameraPosition; float dist=length(V); V/=dist; vec2 s=vec2(0.); for(int i=0;i<5;i++){ vec4 w=uWave[i]; s+=w.xy*w.z*cos(dot(w.xy,vQ)-w.w*uTime+uPh[i]); } float fl=1./(1.+dist*.03); vec2 ch=chop(vQ*.8)*.17*fl; vec3 N=normalize(vec3(-s.x-ch.x,1.,-s.y-ch.y)); float ci=clamp(dot(V,N),0.,1.);
        vec3 T=refract(V,-N,1.333); vec3 rf=reflect(V,-N); rf.y=-abs(rf.y); vec3 under=seaCol(rf,-3.5)*1.12+uSeaUp*(pow(1.-ci,2.)*.10); vec3 c=under; float se=ci-.661; // the edge of the window
        if(dot(T,T)>.1){ float cr=clamp(T.y,0.,1.); float F=.02+.98*pow(1.-cr,5.); vec3 k=skyBase(T); if(uCloudK.x>0.){ float az=atan(T.z,T.x)/6.2831853+uTime*uCloudK.y*.16; vec4 q=textureLod(uClouds,vec2(az,sqrt(max(T.y,0.))),1.); k=k*q.a+q.rgb; } float sd=clamp(dot(T,uSunDir),0.,1.); k+=uDisk*(pow(sd,1400.)*.9+pow(sd,120.)*.05+pow(sd,18.)*.012); k*=vec3(.62,.95,1.); c=mix(k,under,F); }
        float gl=pow(clamp(1.-abs(se)*9.,0.,1.),2.); c+=uSeaUp*gl*.5; o=vec4(min(seaFog(c,vP)*uGain,vec3(40.)),0.); }` });
    m.uniforms.uSunDir = R.U.uSunDir; this.top = sea.mesh; this.below = new THREE.Mesh(sea.mesh.geometry, m); this.below.frustumCulled = false; this.below.renderOrder = 5; R.add(this.below, { mirror: false, auto: true });
    // open water behind everything
    const g = R.dome.geometry.clone(), b = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthWrite: false, depthFunc: THREE.LessEqualDepth, uniforms: { ...this.u, uSunDir: R.U.uSunDir, uTime: R.U.uTime, uWind: R.U.uWind, uGain: R.U.uGain }, vertexShader: R.dome.material.vertexShader, fragmentShader: COMMON + 'uniform vec3 uSunDir;' + WATER + 'in vec3 vD; out vec4 o; uniform float uGain; void main(){ vec3 d=normalize(vD); o=vec4(seaCol(d,cameraPosition.y)*uGain,0.); }' });
    this.back = new THREE.Mesh(g, b); this.back.frustumCulled = false; this.back.renderOrder = 60; R.add(this.back, { mirror: false, auto: true }); this.set(0);
  }
  // which side of the surface we are looking from
  set(on) { this.side = on; this.u.uWat.value.x = on; if (this.below) { this.below.visible = this.back.visible = !!on; this.top.visible = !on; this.R.dome.visible = !on; if (this.envs) this.R.U.uEnv.value = this.envs[on]; } this.R.mOut.uniforms.uUnder.value.x = on ? this.o.wobble ?? .0011 : 0; this.R.mHaze.uniforms.uHz.value.x = on ? this.thick ??= this.R.mHaze.uniforms.uHz.value.x : 0; }
  // the lamps of something that dives, and its ping
  beam(i, x, y, z, dx, dy, dz, reach, half, c) { const u = this.u; u.uBeamP.value[i].set(x, y, z, reach); u.uBeamD.value[i].set(dx, dy, dz, Math.cos(half)); u.uBeamC.value[i].set(...c); }
  sonar(x, y, z, o = {}) { this.son = .01; this.u.uSon.value.set(x, y, z, .01); this.sonO = { speed: 26, fade: .085, k: 1, line: 1, far: 110, ...o }; }
  // send out a ring of light that shows what it passes
  sound(x, y, z) { this.ping = .1; this.u.uPing.value.set(x, y, z, .1); }
  update(dt, cam, lamps = []) {
    const R = this.R, c = cam.position, on = c.y < this.sea.at(c.x, c.z)[0] ? 1 : 0; if (on !== this.side) { this.set(on); this.onSide?.(on); } this.mCau.uniforms.uT.value = R.time + 3; if (on || !this.odd) R.pass(this.mCau, this.rt); this.odd = !this.odd; this.sea.update(c); this.below.position.copy(this.top.position);
    if (this.ping > 0) { this.ping += dt * 17; if (this.ping > 70) this.ping = -1; this.u.uPing.value.w = this.ping; }
    if (this.son > 0) { const o = this.sonO, K = this.u.uSonK.value; this.son += dt * o.speed; this.u.uSon.value.w = this.son; const left = Math.max(0, 1 - Math.max(0, this.son - o.far) / (o.far * .5)); K.set(o.k * left, o.fade, o.line, 0); if (left <= 0) { this.son = 0; K.x = 0; } }
    const L = lamps.filter(l => l.k > .01).map(l => [Math.hypot(l.x - c.x, l.y - c.y, l.z - c.z) - l.r * 1.5, l]).sort((a, b) => a[0] - b[0]), P = this.u.uLampP.value, C = this.u.uLampC.value; for (let i = 0; i < LAMPS; i++) { const l = L[i]?.[1]; if (l) { P[i].set(l.x, l.y, l.z, l.r); C[i].set(...l.c).multiplyScalar(l.k); } else P[i].w = 0; }
  }
}
// points of light or bubbles moved by the processor: emit(x, y, z, size, speed)
export class Bubbles {
  constructor(R, o = {}) {
    const c = this.n = o.count || 90, g = new THREE.BufferGeometry(); this.b = Array.from({ length: c }, () => ({ l: 0 })); this.top = o.top || (() => 0); this.low = o.low ?? 1e4; /* no wave comes down as far as this: below it nobody asks how high the water is */ g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(c * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(c), 1));
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uRes: R.U.uRes, uC: n(V3(o.color || [.55, .95, 1])) }, vertexShader: 'in float aS; uniform vec2 uRes; out float s; void main(){ s=aS; vec4 v=viewMatrix*vec4(position,1.); gl_Position=aS>0.?projectionMatrix*v:vec4(2.,2.,2.,1.); gl_PointSize=clamp(uRes.y*1.1*aS/max(.25,-v.z),1.5,120.); }', fragmentShader: 'precision highp float; in float s; uniform vec3 uC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.) discard; float rim=smoothstep(.55,.95,r)*smoothstep(1.,.93,r); float hi=smoothstep(.34,.0,length(q-vec2(-.35,-.42))); float lo=smoothstep(.5,.0,length(q-vec2(.25,.45)))*.25; o=vec4(uC*(rim*.50+hi*1.2+lo+.05),1.); }' }); this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 23; R.fx.add(this.mesh); this.i = 0; this.t = 0;
  }
  emit(x, y, z, s = .03, v = 1) { const b = this.b[this.i = (this.i + 1) % this.n]; Object.assign(b, { x, y, z, s, v, l: 14, p: Math.random() * 6.3 }); }
  update(dt) { this.t += dt; const a = this.mesh.geometry.attributes; let live = 0; this.b.forEach((b, i) => { if (b.l > 0) { b.l -= dt; const u = (.55 + 4.2 * Math.sqrt(b.s)) * b.v; b.y += u * dt; b.x += Math.sin(this.t * 6 + b.p) * .18 * dt; b.z += Math.cos(this.t * 5 + b.p) * .18 * dt; b.s *= 1 + dt * .05; if (b.y > -this.low && b.y > this.top(b.x, b.z) - .02) b.l = 0; live++; } a.position.setXYZ(i, b.x || 0, b.y || 0, b.z || 0); a.aS.setX(i, b.l > 0 ? b.s : 0); }); a.position.needsUpdate = a.aS.needsUpdate = true; this.mesh.visible = live > 0; }
}
// drifting specks in the water round the camera, and glowing ones that wake. uOn 0..1 how awake
export function plankton(R, sea, o = {}) {
  const c = Math.round((o.count || 420) * (R.quality.grass * .4 + .7)), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(c * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = c; const S = (o.box || 16).toFixed(1), at = o.at;
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...sea.u, uTime: R.U.uTime, uWind: R.U.uWind, uSunDir: R.U.uSunDir, uOn: n(o.on ?? 1), uAt: n(V3(at || [0, 0, 0])) }, vertexShader: COMMON + 'uniform vec3 uSunDir,uAt;' + WATER + `in vec4 aR; uniform float uOn; out vec2 q; out vec3 vC; void main(){ q=position.xy; float S=${S}; vec3 p=aR.xyz*S; p+=vec3(sin(uTime*.21+aR.y*40.)*.5,${o.rise ? `uTime*(.25+.45*aR.w)` : 'sin(uTime*.17+aR.x*30.)*.4'},cos(uTime*.19+aR.x*50.)*.5); ${at ? `vec3 o=uAt; p=mod(p,S)-S*.5; p.y+=S*.5; vec3 w=o+p*vec3(1.,.8,1.);` : 'vec3 o=cameraPosition-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])*S*.40; vec3 w=mod(p-o+S*.5,S)+o-S*.5;'} float d=length(w-cameraPosition); float s=${(o.size || .010).toFixed(4)}*(.5+aR.w); s=max(s,d*.0011); vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); float al=smoothstep(.4,1.4,d)*step(w.y,-.05)*uWat.x*step(aR.w,uOn); ${o.glow ? `float tw=.55+.45*sin(uTime*(1.+2.*aR.x)+aR.y*30.); vec3 c=mix(vec3(.10,1.,.75),vec3(.35,.45,1.),step(.6,aR.z))*${(+o.glow).toFixed(2)}*tw;` : 'vec3 c=(uSeaUp*.8+.05)*exp(w.y*.03)*(.35+.65*caustic(w));'} vC=c*al*exp(-uSeaK*d)${at ? '*smoothstep(0.,2.,w.y-o.y)*smoothstep(S*.8,S*.45,w.y-o.y)' : '*smoothstep(S*.5,S*.36,d)'}; gl_Position=al>0.?projectionMatrix*viewMatrix*vec4(w+(r*position.x+u*position.y)*s,1.):vec4(2.,2.,2.,1.); }`, fragmentShader: 'precision highp float; in vec2 q; in vec3 vC; out vec4 o; void main(){ float r=length(q); o=vec4(vC*(smoothstep(1.,.0,r)*.6+smoothstep(.4,0.,r)*1.2),1.); }' });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 22; R.fx.add(me); me.on = v => { m.uniforms.uOn.value = v; me.visible = v > 0; }; return me;
}
