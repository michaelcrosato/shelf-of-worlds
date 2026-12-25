// A place with no air: hard sun, ink for shade, ground that is brightest with the sun behind you, one torch, and a black sky with the Earth in it.
//
//   const moon = new Lunar(R, { sun, relief, layer });
//   look: { ..., dress: (m, o) => moon.dress(m, o) }     goes over every surface the world makes
//   R.surface(tex, { land: 1 })   the ground itself, drawn from a relief picture     R.surface(tex, { rego: 1 })   rock lit the same way
//   o.tube: { a: [x, z], u: [x, z], from, to, hole: [middle, half length, half width] }   a long tunnel with one hole in its roof, measured along u from a
//   moon.torch(pos, dir, colour, strength, inner, outer, falloff)     one spot light that everything can feel
import * as THREE from 'three';
import { COMMON } from './glsl.js';
const V4 = (...a) => new THREE.Vector4(...a), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('lunar.js: the shader has changed: ' + a.slice(0, 60)); return s.replace(a, () => b); };
const SHADOW = 'return s*cloudShade(p); }', TEX = 'vec4 A=texture(uAlb,vec3(vUv,vLayer)),T=texture(uNrm,vec3(vUv,vLayer));', BUMP = 'vec2 nm=(T.rg*2.-1.)*uBump; Nb=normalize(TT*im*nm.x+BB*im*nm.y+N);', SUNLIT = 'col+=uSunCol*s*max(ndl,0.)*(dif+Fs*min(D*G,40.));', ENV = 'vec3 env=textureLod(uEnv';
export class Lunar {
  constructor(R, o) { this.R = R; this.o = o; this.u = { uTorP: { value: V4(0, -99, 0, .02) }, uTorD: { value: V4(0, 0, 1, .8) }, uTorC: { value: V4(0, 0, 0, .95) }, uRelief: { value: null } }; }
  dress(m, o) {
    const fl = v => v.toFixed(4), t = this.o.tube, T = t && { a: t.a.map(fl).join(), u: t.u.map(fl).join(), from: fl(t.from), to: fl(t.to), hole: t.hole.map(fl) }; const d = m.defines; if (!d.SUN) return; Object.assign(m.uniforms, { uTorP: this.u.uTorP, uTorD: this.u.uTorD, uTorC: this.u.uTorC }); let f = m.fragmentShader; if (o.land || o.rego) d.REGO = 1; if (o.land) { d.LAND = 1; m.uniforms.uRelief = this.u.uRelief; }
    // uGround also carries the height below which the land's own shadow lies (g), how soft its edge is there (b), and the ground above a tunnel (a)
    f = swap(f, SHADOW, `
    #ifndef LAND
    { vec2 hu=(p.xz-uMap.xy)*uMap.zw; if(hu.x>0.&&hu.y>0.&&hu.x<1.&&hu.y<1.){ vec4 hg=textureLod(uGround,hu,0.); s*=smoothstep(-hg.b,hg.b,p.y-hg.g);${T ? `
      // inside the long tunnel the sun comes in by the hole in its roof and nowhere else: follow the light up to the ground and see whether it leaves there
      { vec2 tp=p.xz-vec2(${T.a}),tu=vec2(${T.u}); float al=dot(tp,tu),ac=-tp.x*tu.y+tp.y*tu.x; if(al>${T.from}&&al<${T.to}&&abs(ac)<14.&&hg.a-hg.r>2.&&p.y<hg.a-.4){ vec2 q=tp+uSunDir.xz*(hg.a-p.y)/uSunDir.y; float e=length(vec2((dot(q,tu)-${T.hole[0]})/${T.hole[1]},(-q.x*tu.y+q.y*tu.x)/${T.hole[2]})); s*=mix(1.,smoothstep(1.16,.84,e),smoothstep(2.,3.4,hg.a-hg.r)*smoothstep(-.4,-1.4,p.y-hg.a)); } }` : ''} } }
    #endif
    return s; }`);
    f = swap(f, 'void main(){', `uniform vec4 uTorP,uTorD,uTorC;
    #ifdef LAND
    uniform sampler2D uRelief;
    #endif
    void main(){ float landLit=1.;`);
    f = swap(f, TEX, `
    #ifdef LAND
      float dd=length(cameraPosition-vP); vec2 mu=mapUV(vP.xz); vec4 rl=texture(uRelief,mu); vec2 rn=rl.rg*2.-1.; float inm=step(max(abs(mu.x-.5),abs(mu.y-.5)),.4995); N=normalize(mix(N,vec3(rn.x,sqrt(max(.02,1.-dot(rn,rn))),rn.y),inm)); landLit=mix(vCol.a,rl.a,inm);
      const mat2 rt=mat2(.803,.596,-.596,.803); vec2 p=vP.xz,p2=rt*p; vec2 wv=vec2(sin(p.y*.043+.8*sin(p.x*.031)),sin(p.x*.057+1.1*sin(p.y*.037))); /* the small pits lie thick in some places and thin in others, and their picture is bent, so that no row of it shows */ float pit=smoothstep(-.45,.75,sin(p.x*.071+1.7*wv.x)*sin(p.y*.083+1.9*wv.y)+.35*wv.x*wv.y); p2=p2*.187+wv.yx*.42; vec4 A1=texture(uAlb,vec3(p*.0437,vLayer)),T1=texture(uNrm,vec3(p*.0437,vLayer)),A2=texture(uAlb,vec3(p2,vLayer)),T2=texture(uNrm,vec3(p2,vLayer)); A2.rgb=mix(vec3(.86),A2.rgb,.35+.65*pit); float nr=smoothstep(26.,5.,dd); vec4 A3=vec4(.5),T3=vec4(.5);
      if(nr>0.){ A3=texture(uAlb,vec3(p*.93,vLayer)); T3=texture(uNrm,vec3(p*.93,vLayer)); }
      float far=smoothstep(90.,420.,dd); vec4 A=vec4(sqrt(A1.rgb*A2.rgb)*mix(vec3(1.),A3.rgb*1.16,nr*.7),A1.a),T=vec4(.5,.5,.9,0.); vec2 nmL=(T1.rg*2.-1.)*.62*(1.-far*.6)+((T2.rg*2.-1.)*rt)*(.16+.54*pit)+(T3.rg*2.-1.)*.62*nr; A.rgb*=sqrt(rl.b*2.*inm+vCol.r*(1.-inm)*1.);
    #else
      ${TEX}
    #endif`);
    // under a roof of rock (a: the ground above, r: the floor below it) neither the sky nor the bright ground outside reaches
    f = swap(f, 'vec3 e=skyLight(Nb,vis)+bounce(vP,Nb,vRel)+uFill*(1.-vis.w)*(.7+.3*Nb.y);', `vec4 gg=textureLod(uGround,mapUV(vP.xz),0.); float cv=step(2.,gg.a-gg.r),rf=cv*step(vP.y,gg.a-.6); vec3 e=(skyLight(Nb,vis)+bounce(vP,Nb,mix(vRel,vP.y-gg.a,cv)))*(1.-rf)+uFill*mix(1.-vis.w,1.,rf)*(.7+.3*Nb.y);`);
    f = swap(f, BUMP, `
    #ifdef LAND
      Nb=normalize(N+vec3(nmL.x,0.,nmL.y)*uBump);
    #else
      ${BUMP}
    #endif`);
    if (o.land) f = swap(f, 'alb=A.rgb*A.rgb*vCol.rgb*uTint;', 'alb=A.rgb*A.rgb*uTint*.20;');
    if (o.rego) f = swap(f, 'alb=A.rgb*A.rgb*vCol.rgb*uTint;', 'alb=A.rgb*A.rgb*vCol.rgb*uTint*.74;');
    // light on dust: no darkening towards the edge, and a glow opposite the sun where every grain hides its own shadow
    f = swap(f, SUNLIT, `
    #ifdef REGO
      { float mu0=max(ndl,0.),mv=max(nv,.06),pg=acos(clamp(dot(V,uSunDir),-1.,1.)); float ls=mu0/(mu0+mv*.55+.10)*1.12*smoothstep(0.,.10,mu0); ls=mix(mu0,ls,.72); col+=uSunCol*s*landLit*dif*ls*(.80+.62*exp(-pg*3.2)+.42*exp(-pg*17.)); }
    #else
      ${SUNLIT}
    #endif`);
    f = swap(f, ENV, `if(uTorC.r>0.){ vec3 tl=uTorP.xyz-vP; float td=length(tl); tl/=td; float tk=smoothstep(uTorD.w,uTorC.w,dot(-tl,uTorD.xyz)); tk=tk*tk*(.35+.65*tk)/(1.+td*td*uTorP.w)*smoothstep(150.,60.,td); if(tk>0.){ float tn=max(dot(Nb,tl),0.);
      #ifdef REGO
      tn=mix(tn,tn/(tn+max(nv,.06)*.7+.1)*1.2,.6);
      #endif
      vec3 th=normalize(tl+V); float ta=max(rough*rough,.03); ta*=ta; float tq=pow(clamp(dot(Nb,th),0.,1.),2.)*(ta-1.)+1.; col+=uTorC.rgb*tk*(dif*tn+F*min(ta/(3.14*tq*tq),14.)*.25*step(0.,dot(N,tl))); } }
    ${ENV}`); // { lamp: 'name' }: what glows here can be turned up and down with moon.lamp('name').value
    if (o.lamp) { m.uniforms.uLamp = this.lamp(o.lamp); f = swap(swap(f, 'uniform vec4 uTorP,', 'uniform float uLamp; uniform vec4 uTorP,'), 'col+=vCol.rgb*A.rgb*vFx.x;', 'col+=vCol.rgb*A.rgb*vFx.x*uLamp;'); }
    m.fragmentShader = f;
  }
  lamp(n) { return (this.lamps ||= {})[n] ||= { value: 0 }; }
  torch(p, d, c, k, inner = .95, outer = .80, fall = .02) { const u = this.u; u.uTorP.value.set(p.x, p.y, p.z, fall); u.uTorD.value.set(d.x, d.y, d.z, outer); u.uTorC.value.set(c[0] * k, c[1] * k, c[2] * k, inner); }
}

// ---- the sky: stars that do not twinkle, a pale band of far ones, the sun as a small fierce disk, and the Earth, turning, with clouds that drift over it.
// o: { sun, earth: [x, y, z], size: radius in radians, stars, disk: [r, g, b] }. The Earth's face is painted once, when the world opens
export function heavens(R, o) {
  const N = R.quality.clouds >= 1024 ? 1024 : 512, rt = R.own(new THREE.WebGLRenderTarget(N, N >> 1, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping }));
  const paint = R.fsMaterial(COMMON + /* glsl */`in vec2 vUv; out vec4 o; float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=0.; for(int k=0;k<2;k++){ vec2 q=i.xy+vec2(37.,17.)*(i.z+float(k)); float v=mix(mix(h21(q),h21(q+vec2(1,0)),f.x),mix(h21(q+vec2(0,1)),h21(q+vec2(1,1)),f.x),f.y); a+=v*(k==0?1.-f.z:f.z); } return a; }
    float fb(vec3 p,int n){ float v=0.,a=.5; for(int i=0;i<7;i++){ if(i>=n) break; v+=a*n3(p); p=p*2.03+vec3(5.1,1.3,7.7); a*=.5; } return v; }
    void main(){ float lo=vUv.x*6.2831853,la=(vUv.y-.5)*3.14159265; vec3 p=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo)); float al=abs(p.y);
      vec3 w=p+.35*(vec3(fb(p*2.3+3.,4),fb(p*2.3+9.,4),fb(p*2.3+15.,4))-.5); float c=fb(w*1.28+vec3(2.7,4.2,1.6),7)+.12*(fb(p*7.,4)-.5); float land=smoothstep(.500,.516,c); float dry=fb(p*3.1+21.,4),hi=smoothstep(.56,.70,c);
      vec3 sea=mix(vec3(.010,.050,.145),vec3(.020,.130,.190),smoothstep(.44,.51,c)); vec3 grn=mix(vec3(.045,.120,.035),vec3(.10,.15,.05),dry),snd=mix(vec3(.34,.235,.115),vec3(.46,.33,.18),fb(p*13.,3)); float belt=smoothstep(.16,.34,al)*smoothstep(.72,.48,al);
      vec3 g=mix(grn,snd,clamp(belt*smoothstep(.40,.56,dry)*1.3,0.,1.)); g=mix(g,vec3(.20,.17,.13),hi*.6); g=mix(g,vec3(.10,.13,.09),smoothstep(.70,.86,al)); float ice=smoothstep(.86,.91,al+.10*(fb(p*6.,4)-.5)); vec3 col=mix(mix(sea,g,land),vec3(.80,.85,.90),ice);
      vec3 q=vec3(p.x*.9-p.z*.35*p.y,p.y*2.1,p.z*.9+p.x*.35*p.y); vec3 s=q*2.2+.9*(vec3(fb(q*1.6+7.,4),fb(q*1.6+2.,4),fb(q*1.6+12.,4))-.5); float cl=fb(s+31.,7); float band=.05*cos(p.y*17.)+.05*smoothstep(.5,.9,al); float wisp=fb(vec3(p.x*9.+s.x*4.,p.y*21.,p.z*9.+s.z*4.),5); float k=smoothstep(.50,.69,cl+band+.18*(wisp-.5)+.15*(fb(p*23.,5)-.5)); k=pow(k,.85)*(.55+.62*wisp); o=vec4(sqrt(col),clamp(k,0.,1.)); }`, {});
  R.pass(paint, rt); paint.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const V3 = a => new THREE.Vector3(...a), E = V3(o.earth).normalize();
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthWrite: false, depthFunc: THREE.LessEqualDepth, uniforms: { uGain: R.U.uGain, uTime: R.U.uTime, uSunDir: R.U.uSunDir, uFace: { value: rt.texture }, uE: { value: new THREE.Vector4(E.x, E.y, E.z, o.size || .12) }, uK: { value: V4(o.stars ?? 1, o.spin ?? .004, 0, 0) }, uDisk: { value: V3(o.disk || [60, 58, 54]) } },
    vertexShader: 'out vec3 vD; void main(){ vec3 r=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.); vD=r*mat3(viewMatrix); gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: COMMON + /* glsl */`in vec3 vD; out vec4 o; uniform float uGain; uniform vec3 uSunDir,uDisk; uniform vec4 uE,uK; uniform sampler2D uFace;
      vec3 stars(vec3 d,float S,float th,float px){ vec3 a=abs(d); vec2 q=a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z; float f=a.y>a.x&&a.y>a.z?(d.y>0.?1.:2.):a.x>a.z?(d.x>0.?3.:4.):(d.z>0.?5.:6.); q*=S; vec2 i=floor(q); vec2 r=h22(i+f*71.); float m=h21(i+f*13.+7.); if(m<th) return vec3(0.); m=(m-th)/(1.-th); float l=length(fract(q)-.2-.6*r)/S; float t=h21(i+3.+f); return mix(vec3(1.,.80,.62),vec3(.70,.82,1.),t)*(.10+1.9*pow(m,7.))*smoothstep(px*(1.05+m*m*.7),px*.25,l); }
      void main(){ vec3 d=normalize(vD); float px=length(fwidth(d))*.62; vec3 c=vec3(0.); float w=uE.w; float ce=dot(d,uE.xyz); vec3 gn=normalize(vec3(.42,.30,.86)); float gb=exp(-pow(dot(d,gn)*3.6,2.)); 
        float veil=gb*(.35+.9*vn(d.xy*7.+d.z*3.)*vn(d.zx*4.+9.)); veil*=1.-.75*smoothstep(.45,.75,vn(d.xz*5.+d.y*6.))*exp(-pow(dot(d,gn)*9.,2.)); c+=vec3(.010,.0105,.014)*veil*uK.x; c+=(stars(d,38.,.86,px)*1.5+stars(d,120.,mix(.965,.80,gb),px*.85)*.42)*uK.x;
        float ang=acos(clamp(ce,-1.,1.)); if(ang<w*1.5){ vec3 r=normalize(cross(vec3(0.,1.,0.),uE.xyz)),u=cross(uE.xyz,r); vec2 q=vec2(dot(d,r),dot(d,u))/sin(w); float l=length(q); float e=max(fwidth(l),1e-4);
          vec3 n=normalize(r*q.x+u*q.y-uE.xyz*sqrt(max(0.,1.-min(l*l,1.)))); float nl=dot(n,uSunDir); float cov=smoothstep(1.+e,1.-e,l); if(l<1.02){ vec3 ax=normalize(vec3(.32,.92,.14)),ex=normalize(cross(ax,vec3(0.,0.,1.))),ez=cross(ex,ax); vec3 k=vec3(dot(n,ex),dot(n,ax),dot(n,ez)); vec2 uv=vec2(atan(k.z,k.x)/6.2831853+uTime*uK.y,asin(clamp(k.y,-1.,1.))/3.14159265+.5); vec2 gx=dFdx(uv),gy=dFdy(uv); gx.x-=floor(gx.x+.5); gy.x-=floor(gy.x+.5); vec4 f=textureGrad(uFace,uv,gx,gy); float cl=textureGrad(uFace,uv+vec2(uTime*uK.y*.35+.004,.0),gx,gy).a,cs=textureGrad(uFace,uv+vec2(uTime*uK.y*.35+.004,.0)+vec2(dot(uSunDir,ex),-dot(uSunDir,ez))*.006,gx,gy).a;
              vec3 g=f.rgb*f.rgb; float sea=smoothstep(.10,.03,g.r)*smoothstep(.02,.06,g.b); float day=smoothstep(-.10,.28,nl)*max(nl*.92+.10,0.); vec3 H=normalize(uSunDir-d); float sp=pow(max(dot(n,H),0.),60.)*sea*(1.-cl); vec3 s=mix(g*(1.-.45*cs),vec3(.86,.89,.92),cl*.93)*day*2.3+vec3(1.5,1.25,.9)*sp*day; float rim=pow(1.-max(dot(n,-uE.xyz),0.),2.6); s=mix(s,vec3(.16,.38,.92)*day*1.5,clamp(rim*.85,0.,1.)); s+=vec3(.9,.34,.12)*.10*smoothstep(-.16,.02,nl)*smoothstep(.20,.02,nl);
              float ct=step(.80,vn(uv*vec2(520.,260.)))*smoothstep(.45,.75,vn(uv*vec2(60.,30.)))*(1.-sea)*(1.-cl); s+=vec3(1.1,.62,.22)*ct*.16*smoothstep(-.02,-.14,nl); s+=vec3(.004,.007,.014); c=mix(c,s,cov); }
          vec3 nn=normalize(r*q.x+u*q.y); float hl=exp(-max(l-1.,0.)*26.)*smoothstep(.985,1.,l)*smoothstep(-.35,.5,dot(nn,uSunDir)*.96); c+=vec3(.10,.30,.95)*hl*1.0; }
        float m=dot(d,uSunDir); float sa=acos(clamp(m,-1.,1.)); c+=uDisk*smoothstep(.0135,.0115,sa)+vec3(1.,.95,.86)*(.55*exp(-sa*30.)+.10*exp(-sa*7.)); o=vec4(min(c*uGain,vec3(40.)),0.); }` });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 60; q.userData.sky = q.userData.noRain = true; q.matrixAutoUpdate = false; (R.root || R.scene).add(q); R.dome.visible = false; return q;
}
