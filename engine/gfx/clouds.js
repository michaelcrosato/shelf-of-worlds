// Clouds you can stand above, skim and fly through. Two parts, and only a world that asks for them pays for them:
//   the sea     a wide sheet of cloud to the horizon. Its shape and the shadows its own hills throw are worked out once, when the world
//               opens, into one repeating picture; after that it is a mesh that slides along under the camera and costs a few reads a point
//   the towers  a few tall clouds marched through inside the haze pass, so they soften what is behind them and swallow you whole
//
//   const C = new Clouds(R, { y: -80, height: 44, lit, shade, deep, towers: [[x, y, z, radius, height, seed], ...] });   // in look(R), before anything is built
//   look: { haze: { ..., own: C.haze() }, crisp: true }     then C.open() while building, C.update(camera) each frame
import * as THREE from 'three';
import { COMMON, SUN } from './glsl.js';
import { SKY } from './sky.js';
const V3 = a => new THREE.Vector3(...a), TOW = 6;

// round heaps on heaps: distance to scattered points on a lattice that repeats
const HEAPS = /* glsl */`
vec2 hp(vec2 i,float n){ i=mod(i,n); return .5+.42*sin(6.2831*h22(i+n*1.7)+0.); }
float heap(vec2 u,float n){ vec2 p=u*n,i=floor(p),f=p-i; float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),q=g+hp(i+g,n)-f; float d=dot(q,q); if(d<a){ b=a; a=d; } else b=min(b,d); } return sqrt(max(0.,1.-a*1.12))*.88+.12*clamp((b-a)*1.6,0.,1.); }
float pn(vec2 u,float n){ vec2 p=u*n,i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(h21(mod(i,n)+n),h21(mod(i+vec2(1,0),n)+n),f.x),mix(h21(mod(i+vec2(0,1),n)+n),h21(mod(i+vec2(1,1),n)+n),f.x),f.y); }
float hills(vec2 u){ vec2 w=vec2(pn(u,7.),pn(u+.37,7.))-.5; u+=w*.016; float big=pn(u+.13,3.)*.6+pn(u+.71,6.)*.4; float a=heap(u,7.),b=heap(u+.21,15.),c=heap(u+.47,31.),d=heap(u+.83,67.),e=heap(u+.11,139.); float h=(a*a*.6+a*.4)*.40+b*.25*(.35+.75*a)+c*.19*(.45+.65*b)+d*.105*(.4+.7*c)+e*.05; return clamp(h*(.50+.70*smoothstep(.22,.78,big)),0.,1.); }`;

export class Clouds {
  constructor(R, o = {}) {
    this.R = R; const L = this.o = { y: -80, height: 84, tile: 1500, fine: 233, curve: 1.1e-6, reach: 7000, drift: [3.2, 1.4], lit: [2.9, 1.80, 1.08], glow: [2.3, 1.10, .46], shade: [.40, .39, .64], deep: [.12, .14, .34], far: 2600, puff: .0105, towers: [], ...o }; const v = V => ({ value: V });
    this.u = { uSea: v(new THREE.Vector4(L.y, L.height, 1 / L.tile, 1 / L.fine)), uSeaK: v(new THREE.Vector4(L.curve, L.far, L.reach, 0)), uDrift: v(new THREE.Vector2()), uHeap: v(R.black), uLit: v(V3(L.lit)), uGlw: v(V3(L.glow)), uShd: v(V3(L.shade)), uDeep: v(V3(L.deep)), uAt: v(new THREE.Vector3()), uPn: v(R.blank3), uTow: v(Array.from({ length: TOW * 2 }, () => new THREE.Vector4(0, -9e3, 0, 1))), uTowK: v(new THREE.Vector4(L.puff, 0, 0, L.thick ?? .10)), uTLit: v(V3(L.tlit || L.lit)), uTDark: v(V3(L.tdark || L.shade)) };
    L.towers.slice(0, TOW).forEach((t, i) => this.tower(i, ...t));
  }
  // a tall cloud: middle, how wide, how tall (half), and a number that gives it its own shape
  tower(i, x, y, z, r, h, seed = i, dens = 1) { const t = this.u.uTow.value; t[i * 2].set(x, y, z, r); t[i * 2 + 1].set(h, seed, dens, 0); }
  // ---- work the shapes out, once
  *open() {
    const R = this.R, L = this.o, N = R.quality.tex > 256 ? 1024 : 512, mk = (n, mip) => R.own(new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: !!mip }));
    const a = mk(N), b = mk(N, 1); b.texture.anisotropy = Math.min(4, R.renderer.capabilities.getMaxAnisotropy()); const m1 = R.fsMaterial(COMMON + HEAPS + 'in vec2 vUv; out vec4 o; void main(){ o=vec4(hills(vUv),0.,0.,1.); }'); R.pass(m1, a); m1.dispose(); yield;
    this.hill = a; this.lee = b; this.shade(); yield;
    this.u.uPn.value = lumps(R); yield;
    if (!this.mesh) this.sheet();
  }
  // again after the sun has moved (skies.js)
  shade() {
    const R = this.R, L = this.o, a = this.hill, b = this.lee, N = a.width;
    // slope of the hills, and how much sun gets past the ones in front: r height, g b slope (in heights a tile), a sun
    const s = R.U.uSunDir.value, l = Math.hypot(s.x, s.z) || 1; const m2 = R.fsMaterial(COMMON + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec4 uS; uniform float uPx; float h(vec2 u){ return textureLod(uT,u,0.).r; }
      void main(){ float y=h(vUv),e=uPx; vec2 g=vec2(h(vUv+vec2(e,0.))-h(vUv-vec2(e,0.)),h(vUv+vec2(0.,e))-h(vUv-vec2(0.,e)))/(2.*e); float v=1.; float j=.6+.4*h21(vUv*931.); for(int i=1;i<=30;i++){ float t=(float(i)-1.+j)/30.; t=t*t*uS.w+uPx*1.5; float q=h(vUv+uS.xy*t); v=min(v,1.-(q-(y+t*uS.z))/(.045+t*.40)); } o=vec4(y,g,clamp(v,0.,1.)); }`, { uT: { value: a.texture }, uPx: { value: 1 / N }, uS: { value: new THREE.Vector4(s.x / l, s.z / l, s.y / l * L.tile / L.height, .20) } }); R.pass(m2, b); m2.dispose(); this.u.uHeap.value = b.texture;
  }
  paint(v) { const u = this.u; for (const [k, q] of [['lit', 'uLit'], ['glow', 'uGlw'], ['shade', 'uShd'], ['deep', 'uDeep'], ['tlit', 'uTLit'], ['tdark', 'uTDark']]) if (v[k]) u[q].value.set(...v[k]); }
  // the sheet: rings round the camera, the far ones first, so that soft edges lie over what is behind them
  sheet() {
    const R = this.R, L = this.o, S = R.quality.lod < .7 ? 112 : R.quality.lod < .9 ? 152 : 208, k = 1 + 2 * Math.PI / S * 1.25, r = [0, 5]; while (r.at(-1) < L.reach) r.push(r.at(-1) * k + 1.2); const M = r.length, P = new Float32Array(M * S * 3), I = []; for (let j = 0; j < M; j++) for (let i = 0; i < S; i++) { const a = (i + (j % 2) * .5) / S * 2 * Math.PI, q = (j * S + i) * 3; P[q] = Math.cos(a) * r[j]; P[q + 1] = Math.max(6, r[j] * 2 * Math.PI / S); P[q + 2] = Math.sin(a) * r[j]; }
    for (let j = M - 2; j >= 0; j--) for (let i = 0; i < S; i++) { const n = (i + 1) % S, a = j * S + i, b = j * S + n, c = a + S, d = b + S; if (j % 2) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); if (j === 0) { /* the middle: a fan that has no width on one side */ } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); const U = R.U, u = { ...this.u, ...R.skyU }; for (const q of ['uTime', 'uWind', 'uGain', 'uSkyGain', 'uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK', 'uVis', 'uBounce', 'uGround', 'uMap', 'uCloudSh']) u[q] = U[q];
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: COMMON + /* glsl */`uniform vec4 uSea,uSeaK; uniform vec2 uDrift; uniform sampler2D uHeap; uniform vec3 uAt; out vec3 vP; out float vH;
        void main(){ vec2 w=position.xz+uAt.xz; float r=length(position.xz),px=float(textureSize(uHeap,0).x); vec2 q=w+uDrift; float a=textureLod(uHeap,q*uSea.z,max(0.,log2(position.y*uSea.z*px))).r,f=1.-smoothstep(60.,520.,r); float h=a; if(f>0.) h+=(textureLod(uHeap,(q.yx*vec2(1.,-1.)+uDrift*.4)*uSea.w,max(0.,log2(position.y*uSea.w*px))).r-.42)*.20*f; vH=h; vP=vec3(w.x,uSea.x+(h-.5)*uSea.y-r*r*uSeaK.x,w.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: COMMON + SUN + SKY.replace('uniform vec3 uSunDir,', 'uniform vec3 ') + /* glsl */`uniform vec4 uSea,uSeaK; uniform vec2 uDrift; uniform sampler2D uHeap; uniform vec3 uLit,uGlw,uShd,uDeep; uniform float uGain,uSkyGain; in vec3 vP; in float vH; out vec4 o; float textureQueryLod_(vec2 u){ vec2 s=vec2(textureSize(uHeap,0)); vec2 a=dFdx(u)*s,b=dFdy(u)*s; return .5*log2(max(max(dot(a,a),dot(b,b)),1e-6)); }
        void main(){ vec3 V=cameraPosition-vP; float D=length(V); V/=D; vec2 q=vP.xz+uDrift; vec4 a=texture(uHeap,q*uSea.z),b=texture(uHeap,(q.yx*vec2(1.,-1.)+uDrift*.4)*uSea.w); float f=1.-smoothstep(120.,900.,D); vec2 gb=vec2(-b.z,b.y); // the fine heaps are the same picture, turned and shrunk
          vec2 sl=a.yz*uSea.y*uSea.z+gb*uSea.y*.20*uSea.w*f*.85; vec3 n=normalize(vec3(-sl.x,1.,-sl.y)); float h=clamp(a.r+(b.r-.42)*.2*f,0.,1.),nl=dot(n,uSunDir),mu=clamp(dot(-V,uSunDir),0.,1.),nv=clamp(dot(n,V),0.,1.);
          // the shadow of an island is soft, since cloud has no hard side
          vec3 c4=(uShM1*vec4(vP,1.)).xyz; float isl=0.; for(int i=0;i<5;i++){ float an=float(i)*2.4+.4; isl+=texture(uSh1,vec3(c4.xy+vec2(cos(an),sin(an))*.0045*float(i),c4.z)); } isl=mix(1.,.30+.70*isl*.2,edge(c4.xy)*step(c4.z,1.)); float sun=a.a*mix(1.,.45+.55*b.a,f)*isl;
          float cav=a.r-textureLod(uHeap,q*uSea.z,max(3.5,textureQueryLod_(q*uSea.z)+2.)).r; float cr=smoothstep(-.085,.075,cav)*.75+.25*mix(.6,smoothstep(.15,.65,b.r),f); float w=clamp((nl+.22)/1.22,0.,1.); float thin=pow(1.-nv,2.5); float fwd=pow(mu,6.); 
          vec3 c=mix(uDeep,uShd,smoothstep(.12,.72,h))*(.72+.5*n.y*n.y)*(.50+.66*cr); c+=uShd*.30*max(0.,dot(n.xz,-uSunDir.xz)); 
          c+=uLit*sun*w*sqrt(w)*(.62+.45*cr)*(.85+.9*fwd)+uGlw*(sun*.55+.10+.25*isl)*(thin*(.35+2.2*fwd)+smoothstep(.30,.9,h)*.20)*(.35+.65*h);
          // mist lies in the hollows and has no shape of its own, so the heaps stand up out of it
          float mist=smoothstep(.44,.06,h+(b.r-.42)*.10*f)*.86; vec3 ms=uShd*(.74+.22*a.r)+uLit*(.10+.13*isl*smoothstep(0.,1.,a.a)+.55*fwd*isl)+uGlw*(.10+.34*fwd)*isl; c=mix(c,ms,mist);
          vec3 r=-V; r.y=max(r.y,.012); vec3 sky=skyBase(normalize(r))*uSkyGain; float hz=1.-exp(-pow(D/uSeaK.y,1.6)); c=mix(c*uGain,sky*uGain,hz); hz=smoothstep(uSeaK.z*.55,uSeaK.z*.96,D);
          vec3 g=normalize(cross(dFdx(vP),dFdy(vP))); float e=abs(dot(g,V)); float k=smoothstep(.02,.30+.10*min(1.,D/900.),e+(b.r-.45)*.42*f+.05*(a.r-.5)); k=mix(k,1.,smoothstep(1400.,3000.,D))*(1.-hz)*smoothstep(3.,34.,D+b.r*9.); o=vec4(min(c,vec3(30.)),k); }` });
    const me = this.mesh = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = -5; R.fx.add(me);
  }
  // how high the sheet stands, near enough for playing with (the real hills roll about this)
  top() { return this.o.y + this.o.height * .1; }
  update(cam, dt = 0) { const D = this.u.uDrift.value; D.x += this.o.drift[0] * dt; D.y += this.o.drift[1] * dt; const p = cam.position, g = 6; this.u.uAt.value.set(Math.round(p.x / g) * g, 0, Math.round(p.z / g) * g); }
  // 0..1: fill the view with white, for a moment inside the sheet
  white(k) { this.u.uTowK.value.y = k; }
  // ---- the haze pass for a world with these clouds: the usual haze with height measured from the sheet, and the towers inside it
  haze() {
    return { uniforms: this.u, glsl: (src, N) => { const head = src.slice(0, src.indexOf('void main(){')); return head + /* glsl */`
      uniform sampler3D uPn; uniform vec4 uTow[${TOW * 2}],uTowK,uSea; uniform vec3 uTLit,uTDark;
      float tow(vec3 p,vec4 a,vec4 b,float lo){ vec3 q=(p-a.xyz)/vec3(a.w,b.x,a.w); q.y*=q.y<0.?1.75:1.; float l=dot(q,q); if(l>1.5) return 0.; l=sqrt(l); vec3 u=p*uTowK.x*vec3(1.,.9,1.)+b.y*vec3(.37,.11,.71); u.y-=uTime*.0035; float n=texture(uPn,u).r; float d=1.02-l-(1.-n)*.80; if(lo<.5&&d>-.2) d-=(1.-texture(uPn,u*3.7+.3).r)*.24; return clamp(d*4.2,0.,1.)*b.z; }
      // the nearest two towers along the way you look: wide steps until the cloud is met, then half steps through its skin, so that no dots show
      void towers(vec3 ro,vec3 rd,float far,float mu,float j,out vec3 S,out float T,out float at){ S=vec3(0.); T=1.; at=1e9; float from=-1e9; float ph=.62+1.5*pow(mu,5.)+3.6*pow(mu,40.);
        for(int pass=0;pass<2;pass++){ float bt=1e9,b1=0.; int bi=-1; for(int i=0;i<${TOW};i++){ vec4 a=uTow[i*2],b=uTow[i*2+1]; if(a.y<-8e3) continue; vec3 sc=1./vec3(a.w,b.x,a.w)/1.2; vec3 o2=(ro-a.xyz)*sc,d2=rd*sc; float A=dot(d2,d2),B=dot(o2,d2),C=dot(o2,o2)-1.,q=B*B-A*C; if(q<=0.) continue; q=sqrt(q); float t0=max(0.,(-B-q)/A),t1=min(far,(-B+q)/A); if(t1<=t0||t0<=from) continue; if(t0<bt){ bt=t0; b1=t1; bi=i; } }
          if(bi<0||T<.04) break; from=bt; vec4 a=uTow[bi*2],b=uTow[bi*2+1]; float dt=(b1-bt)/float(${Math.max(8, Math.round(N * 1.1))}),t=bt+j*dt,sd=dt; bool hit=false; for(int i=0;i<${Math.max(8, Math.round(N * 1.1)) + 5};i++){ if(t>b1) break; vec3 p=ro+rd*t; float d=tow(p,a,b,0.); if(d<=.004){ t+=sd; continue; } if(!hit){ hit=true; sd=dt*.5; t=max(bt,t-sd); continue; } at=min(at,t); float l=tow(p+uSunDir*a.w*.30,a,b,1.)*1.9; float sh=exp(-l*2.6)*.86+exp(-l*.5)*.14; float hh=clamp((p.y-a.y)/b.x*.5+.5,0.,1.); vec3 c=uTLit*sh*ph*(.55+.45*(1.-exp(-d*5.)))+uTDark*(.45+.75*hh); float e=exp(-d*sd*uTowK.w); S+=T*(1.-e)*c; T*=e; if(T<.02) break; if(T<.3) sd=dt; t+=sd; } } }
      void main(){ float d=texture(uDepth,vUv+1e-4).r; vec4 w=uIPV*vec4(vUv*2.-1.,d*2.-1.,1.); vec3 p=w.xyz/w.w; vec3 r=p-uCam; float far=length(r); r/=far; bool sky=d>=.99999; float j=ign(gl_FragCoord.xy),mu=clamp(dot(r,uSunDir),0.,1.),g=uHzSun.w; float ph=(1.-g*g)/pow(max(1.+g*g-2.*g*mu,1e-3),1.5);
        vec3 cs; float cT,ct; vec2 gp=floor(gl_FragCoord.xy); towers(uCam,r,sky?1e5:far,mu,mod(gp.x+2.*mod(gp.y,2.),4.)*.11+.335,cs,cT,ct); bool met=false; float L=min(far,uHzR.x); vec3 s=vec3(0.); float T=1.,prev=0.; const int N=${N};
        for(int i=0;i<N;i++){ float f=(float(i)+j)/float(N); f=f*f*.6+f*.4; float t=f*L,dt=t-prev; prev=t; if(!met&&t>ct){ s+=T*cs; T*=cT; met=true; } vec3 q=uCam+r*t; float dn=uHz.x+uHz.y*exp(-max(q.y-uSea.x,0.)*uHz.z); vec3 b=(uShM1*vec4(q,1.)).xyz; float sh=mix(1.,texture(uSh1,vec3(b.xy,b.z)),edge(b.xy)*step(b.z,1.)); vec3 c=uHzCol+uHzSun.rgb*sh*ph; float e=exp(-dn*dt); s+=T*(1.-e)*c; T*=e; }
        if(!met&&ct<L){ s+=T*cs; T*=cT; met=true; }
        float low=exp(-max(r.y,0.)*16.); float F=sky?uHzR.x+(5200.-uHzR.x)*low:far; if(sky){ float k=mix(uHzR.y,1.,low); s*=k; T=mix(1.,T,k); } if(F>L){ float e=exp(-uHz.x*(F-L)*(sky?low:1.)); if(!met){ float b=min(1.,(ct-L)/max(1.,F-L)); float e1=exp(-uHz.x*(F-L)*b*(sky?low:1.)); vec3 hc=uHzCol+uHzSun.rgb*ph*.6; s+=T*(1.-e1)*hc; T*=e1; if(ct<1e8){ s+=T*cs; T*=cT; } e/=max(e1,1e-4); } s+=T*(1.-e)*(uHzCol+uHzSun.rgb*ph*.6); T*=e; } else if(!met&&ct<1e8){ s+=T*cs; T*=cT; }
        vec3 wh=uTDark*1.25+uTLit*(.22+.5*pow(mu,3.)); s=mix(s,wh,uTowK.y); T*=1.-uTowK.y; o=vec4(s,T); }`; } };
  }
}
// a small block of lumpy noise that repeats, for the towers
function lumps(R) {
  const n = 32, a = new Uint8Array(n * n * n), oct = (f, sd) => { const P = new Float32Array(f * f * f * 3); let s = sd; for (let i = 0; i < P.length; i++) { s = s * 16807 % 2147483647; P[i] = s / 2147483647; } return (x, y, z) => { x *= f; y *= f; z *= f; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let m = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const I = i + e, J = j + b, K = k + c, q = (((K + f) % f) * f + (J + f) % f) * f + (I + f) % f, dx = I + P[q * 3] - x, dy = J + P[q * 3 + 1] - y, dz = K + P[q * 3 + 2] - z; m = Math.min(m, dx * dx + dy * dy + dz * dz); } return Math.max(0, 1 - m * 1.1); }; };
  const A = oct(3, 91), B = oct(6, 577), C = oct(11, 1313); for (let k = 0, q = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { const x = i / n, y = j / n, z = k / n; a[q] = Math.min(255, 255 * (A(x, y, z) * .56 + B(x, y, z) * .29 + C(x, y, z) * .17)); }
  const t = R.own(new THREE.Data3DTexture(a, n, n, n)); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
