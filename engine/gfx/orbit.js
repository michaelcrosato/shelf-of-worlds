// A small world seen from high above it: a hard bright edge that bends, craters that slide by underneath, the line where night begins, and a sun that comes up over it all at once,
// for there is no air to glow. Drawn on one triangle behind everything else, after the sky. Its face is worked out on the card, once.
//
//   const o = new Orbit(R, { parent, tex: 1024 })
//   o.h: how high, counted in half widths of the world (.02 low, .3 far up)     o.turn: how far round you are (radians)     o.mesh.visible     o.dip(): how far below level the edge lies
//   o.shine(sun): 0 while that sun (a direction) is behind the edge, 1 once it is clear of it
// up is +y, and the ground goes by along z.
import * as THREE from 'three';
import { COMMON } from './glsl.js';
export class Orbit {
  constructor(R, o = {}) {
    this.R = R; const N = o.tex || (R.quality.tex > 256 ? 1024 : 512), rt = R.own(new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 }));
    // one square of craters of every size that joins up with itself: which way the ground leans (rg), how bright it is (b), how deep (a)
    const paint = R.fsMaterial(COMMON + /* glsl */`in vec2 vUv; out vec4 o; vec2 w2(vec2 p,float s){ p=mod(p,s); return h22(p*1.37+s*3.1); } float w1(vec2 p,float s){ p=mod(p,s); return h21(p*1.91+s*7.7); }
      float vnt(vec2 x,float s){ vec2 p=x*s,i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(w1(i,s),w1(i+vec2(1,0),s),f.x),mix(w1(i+vec2(0,1),s),w1(i+vec2(1,1),s),f.x),f.y); }
      void main(){ vec2 G=vec2(0.); float al=0.,dp=0.; float s=4.,amp=1.; for(int k=0;k<5;k++){ vec2 q=vUv*s+float(k)*.37,i=floor(q); for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++){ vec2 c=i+vec2(float(a),float(b)); float e=w1(c+11.,s); if(e<.30) continue; vec2 m=c+.2+.6*w2(c,s); float r=mix(.10,.44,pow(w1(c+5.,s),2.2)); vec2 d=q-m; float l=length(d)/r; if(l>2.4) continue; vec2 u=d/(length(d)+1e-4);
          float fr=w1(c+31.,s),dep=.34+.22*fr,sl=0.; if(l<1.){ float fl=smoothstep(.30,.55,l); sl=dep*3.2*l*fl; dp+=(1.-l*l)*amp*.5; if(r>.30&&l<.16) sl-=1.2*l/.16*(1.-l/.16); } float t=(l-1.)/.26; sl+=-.62*2.*t*exp(-t*t)*(.6+.5*fr); G+=u*sl*amp; 
          float ray=.55+.45*sin(atan(d.y,d.x)*(7.+floor(fr*9.))+fr*20.); al+=step(.86,fr)*(smoothstep(1.4,.3,l)*.5+exp(-max(l-1.,0.)*1.6)*ray*.45)*amp; } s*=2.35; s=floor(s); amp*=.74; }
        float sea=smoothstep(.50,.72,vnt(vUv+.13,3.)*.6+vnt(vUv,7.)*.4); float g=.5*vnt(vUv,23.)+.3*vnt(vUv,61.)+.2*vnt(vUv,127.); o=vec4(clamp(G*(1.-.45*sea)*.20+.5,0.,1.),clamp((.46+.30*al)*(1.-.42*sea)*(.80+.4*g),0.,1.),clamp(dp*.4,0.,1.)); }`, {}); R.pass(paint, rt); paint.dispose();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.u = { uGain: R.U.uGain, uSunDir: R.U.uSunDir, uK: { value: new THREE.Vector4(.05, 0, 1, 0) }, uCol: { value: new THREE.Vector3(7.4, 7.15, 6.8) }, uFace: { value: rt.texture }, uGlow: { value: new THREE.Vector3(.004, .007, .014) } };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: this.u, vertexShader: 'out vec3 vD; void main(){ vec3 r=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.); vD=r*mat3(viewMatrix); gl_Position=vec4(position.xy,1.,1.); }',
      fragmentShader: `precision highp float; in vec3 vD; out vec4 o; uniform float uGain; uniform vec3 uSunDir,uCol,uGlow; uniform vec4 uK; uniform sampler2D uFace;
        void main(){ vec3 d=normalize(vD); float h=uK.x,b=(1.+h)*d.y,c=h*(2.+h),q=b*b-c; float w=fwidth(d.y)*2.*sqrt(c)*1.4+1e-6; float cov=b<0.?smoothstep(-w,w,q):0.; if(cov<.003) discard; float t=-b-sqrt(max(q,0.)); vec3 n=normalize(vec3(0.,1.+h,0.)+d*t);
          float la=atan(n.z,n.y)+uK.y,cl=atan(n.x,length(n.yz)); vec2 p=vec2(la,cl); vec3 T=normalize(vec3(0.,-n.z,n.y)),B=cross(T,n); float near=t/h;
          vec4 a=texture(uFace,p*.42+.21),e=texture(uFace,p.yx*vec2(1.73,-1.73)+.4),f=texture(uFace,p*7.9+.13),z=texture(uFace,p.yx*37.); float k1=smoothstep(1.6,.25,t),k2=smoothstep(.42,.04,t);
          vec2 G=(a.rg-.5)*.9+(e.rg-.5)*1.25+(f.rg-.5)*1.3*k1+(z.rg-.5)*1.1*k2; float al=a.b*1.1*mix(.75,1.25,e.b)*mix(1.,f.b*2.,.55*k1)*mix(1.,z.b*2.,.4*k2);
          float m0=dot(n,uSunDir),ex=1.+1.4*smoothstep(.45,.0,m0); vec3 N=normalize(n-(T*G.x+B*G.y)*ex*1.5); float mu=max(dot(N,uSunDir),0.)*smoothstep(-.035,.05,m0),v=max(dot(n,-d),.05); float ls=mu/(mu+v*.55+.10)*1.12; ls=mix(mu,ls,.7); float pg=acos(clamp(dot(-d,uSunDir),-1.,1.)); ls*=.80+.55*exp(-pg*3.);
          float deep=1.-.6*(e.a*.6+f.a*.5*k1)*smoothstep(.55,.1,m0); vec3 col=uCol*al*.118*vec3(1.,.985,.96)*ls*deep*uK.z+uGlow*al*(.6+.4*N.y); void near; o=vec4(col*cov*uGain,cov); }`.replace('void near;', '') });
    const q = this.mesh = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 61; q.userData.sky = q.userData.noRain = q.userData.noMirror = true; q.matrixAutoUpdate = false; q.visible = false; (o.parent || R.root || R.scene).add(q); R.fresh?.push(q);
  }
  set h(v) { this.u.uK.value.x = v; } get h() { return this.u.uK.value.x; }
  set turn(v) { this.u.uK.value.y = v; } get turn() { return this.u.uK.value.y; }
  dip() { return Math.acos(1 / (1 + this.h)); }
  shine(s) { const a = Math.asin(Math.max(-1, Math.min(1, s.y))) + this.dip(), t = Math.max(0, Math.min(1, (a + .010) / .022)); return t * t * (3 - 2 * t); }
}
