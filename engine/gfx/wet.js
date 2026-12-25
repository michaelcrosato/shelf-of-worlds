// Wet streets and holograms.
//   wetGround(R, { alb, nrm, tile, lm, lmf, range })   lit by light maps, or by aLit / aLitF on the corners of the mesh when lm is left out
// It needs R.mirror({ ... }) for the reflections and rainMap() for where the rain gets to.
import * as THREE from 'three';
import { COMMON, GRID } from './glsl.js';
const KEYS = ['uTime', 'uWind', 'uGain', 'uWet', 'uVolR', 'uVolG', 'uVolB', 'uVolC', 'uVolOrg', 'uVolInv', 'uRainH', 'uRainB', 'uFin', 'uRefl', 'uRes', 'uActors'];
export function wetGround(R, o) {
  const u = { uG: { value: o.alb }, uGN: { value: o.nrm }, uTile: { value: o.tile ?? .25 }, uPud: { value: new THREE.Vector4(o.puddles ?? .95, o.dry ?? .12, o.kerb?.[0] ?? 3, o.kerb?.[1] ?? 5.6) } }, d = {}; for (const k of KEYS) u[k] = R.U[k]; if (o.lm) { d.LM = 1; u.uLM = { value: o.lm }; u.uLMF = { value: o.lmf }; u.uLMRange = { value: o.range }; }
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: d, uniforms: u, vertexShader: `out vec3 vP; ${o.lm ? 'in vec2 uv1; out vec2 vUv1;' : 'in vec3 aLit,aLitF; out vec3 vLit,vLitF;'} void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; ${o.lm ? 'vUv1=uv1;' : 'vLit=aLit; vLitF=aLitF;'} gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: COMMON + GRID + /* glsl */`
    in vec3 vP; out vec4 outC; uniform sampler2D uG,uGN,uRefl; uniform float uTile,uFin,uGain; uniform vec2 uRes; uniform vec4 uActors[10],uPud;
    #ifdef LM
    in vec2 vUv1; uniform sampler2D uLM,uLMF; uniform float uLMRange;
    #else
    in vec3 vLit,vLitF;
    #endif
    vec3 ring(vec2 p,float t){ // one rain ring per cell
      vec2 c=floor(p),f=fract(p)-.5; vec2 r=h22(c); float ph=fract(t+r.x); vec2 d=f-(h22(c+floor(t+r.x)*7.3)-.5)*.6; float l=length(d); float w=sin((l-ph*.42)*70.)*smoothstep(.05,0.,abs(l-ph*.42))*(1.-ph)*step(l,.5); return vec3(d/(l+1e-4)*w,0.); }
    void main(){
      vec2 uv=vP.xz*uTile; vec4 A=texture(uG,uv),T=texture(uGN,uv); vec3 V=normalize(cameraPosition-vP); float dist=length(cameraPosition-vP);
      float open=rainOpen(vP+vec3(0.,.02,0.));
      float big=vn(vP.xz*.42+3.7)*.6+vn(vP.xz*1.1)*.28+vn(vP.xz*2.9)*.12; float edge=smoothstep(uPud.z,uPud.w,abs(vP.x))*.10;
      float level=(big+edge)*uPud.x-uPud.y; float pud=smoothstep(-.05,.07,level-A.a*.62)*mix(.35,1.,open);
      vec2 rip=vec2(0.); if(dist<17.){ rip=(ring(vP.xz*2.6,uTime*1.25).xy+ring(vP.xz*3.7+9.1,uTime*1.55+.4).xy)*open*smoothstep(17.,7.,dist)*smoothstep(.55,1.,uWet); }
      vec2 nm=(T.rg*2.-1.)*(1.-pud*.96); vec3 N=normalize(vec3(nm.x*.9,1.,nm.y*.9)); vec2 wob=rip*.10*(.25+pud); vec3 Nw=normalize(N+vec3(wob.x,0.,wob.y));
      #ifdef LM
      vec3 e=texture(uLM,vUv1).rgb; e=e*e*uLMRange; vec3 ef=texture(uLMF,vUv1).rgb; e+=ef*ef*uLMRange*uFin;
      #else
      vec3 e=vLit+vLitF*uFin;
      #endif
      vec3 ld=volDir(vP+vec3(0.,.3,0.)); float ll=length(ld); ld/=ll+1e-4; e*=clamp(1.+(dot(N,ld)-ld.y)*1.2,.2,2.4);
      // soft shadows under people
      float sh=1.; for(int i=0;i<10;i++){ vec4 q=uActors[i]; vec2 d=vP.xz-q.xz; float l=dot(d,d); if(l>4.||q.y<-50.) continue; sh*=1.-.72*q.w*exp(-l*13.);
        vec2 s=-ld.xz/(max(ld.y,.25)); float sl=min(length(s)*1.3,1.7); s=normalize(s+1e-4); float t=clamp(dot(d,s),0.,sl); vec2 k=d-s*t; sh*=1.-.5*q.w*exp(-dot(k,k)*(26./(1.+t*1.6)))*(1.-t/(sl+.1)); }
      e*=sh; vec3 alb=A.rgb*A.rgb*mix(1.,.5,open*.8+pud*.2); alb*=mix(1.,.35,pud); float rough=mix(mix(T.b,T.b*.5,open),.02,pud);
      // the mirror image, smeared down the screen by the rough parts as wet stone does
      vec2 suv=gl_FragCoord.xy/uRes; suv.y=1.-suv.y; vec2 off=vec2(Nw.x,Nw.z)*vec2(.42,.55)/(1.+dist*.12); off.y=-off.y*.6; float lod=rough*5.6;
      vec3 ref=vec3(0.); float ws=0.; float j=h21(gl_FragCoord.xy)-.5; for(int i=-2;i<=2;i++){ float k=(float(i)+j)*rough*.075; float w=exp(-float(i*i)*.22); ref+=textureLod(uRefl,clamp(suv+off+vec2(k*.07,k),.002,.998),lod).rgb*w; ws+=w; } ref/=ws;
      float nv=clamp(dot(V,vec3(0.,1.,0.)),0.,1.); float F=.045+.955*pow(1.-nv,5.); F=mix(F*(1.-rough*.7),F,pud); float k=mix(.62*open+.25,1.,pud);
      vec3 H=normalize(ld+V); float a2=max(rough*rough,.02); a2*=a2; float nh=clamp(dot(Nw,H),0.,1.); float D=min(a2/(3.14*pow(nh*nh*(a2-1.)+1.,2.)+1e-4),6.);
      vec3 col=alb*e+ref*(F*1.35+.06*open)*k*mix(sh,1.,.6)+e*D*F*.10*(1.-pud); col+=max(0.,rip.x+rip.y)*volC(vP+vec3(0.,.3,0.))*.10;
      outC=vec4(clamp(col*uGain,vec3(0.),vec3(40.)),clamp(lum(alb*e)/max(lum(col),1e-3),0.,1.));
    }` });
}
// a glowing body made of light. uOn 0..1 draws it in from the front
export function hologram(R, o = {}) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: R.U.uTime, uOn: { value: 0 }, uPh: { value: 0 } },
    vertexShader: `in vec4 aCol; uniform float uTime,uPh; out vec3 vN,vV; out vec4 vC; out vec3 vL; void main(){ vec3 p=position; float a=sin(uTime*2.1+uPh-p.z*1.5)*.26*clamp((1.3-p.z)*.55,0.05,1.6); p.x+=a*${(o.swim ?? .9).toFixed(2)}; vec4 w=modelMatrix*vec4(p,1.); vL=position; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); vC=vec4(aCol.rgb*aCol.rgb*2.,aCol.a); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; in vec3 vN,vV,vL; in vec4 vC; uniform float uTime,uOn; out vec4 o; float h(float n){return fract(sin(n)*43758.5);} void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.6); float sc=.72+.28*sin(gl_FragCoord.y*1.1-uTime*9.); float gl=step(.985,h(floor(uTime*14.)+floor(vL.y*9.)))*.8; float rev=smoothstep(uOn*4.4-2.3,uOn*4.4-2.7,vL.z); vec3 c=vC.rgb*(.16+f*1.25)*sc+vC.rgb*gl*.4; o=vec4(c*rev*uOn*1.25,1.); }` });
}
