// A world made of pencil, paper and wet colour. What nobody has painted yet is a pencil drawing on rough paper, hatched in the shade. Where colour is put down it spreads, runs downhill,
// mingles with what is there, and dries with a dark edge; then what stands there comes alive: trees fill out, windows light, water runs.
//
//   look: R => ({ ..., paint: new Paint(R, { org, size, cell, height }), dress: (m, o) => paint.dress(m, o), haze: PLAIN, grade: RAW, ao: 0 })
//   paint.begin(R)                                       in the world's build: takes over the end of the picture (paint.end(R) in close)
//   paint.dab(x, z, r, [r,g,b], much, wet)               a touch of the brush.  paint.wash(x, z, r, wet) takes colour away
//   paint.at(x, z) -> { a, c, w }                        how much there is (0..1), which colour, how wet
//   paint.flood({ from: [x, z], in: (x, z) => 0..1, tone: (x, z) => [r,g,b], speed })     colour that runs out over a whole place by itself
//   paint.step(dt)  paint.save()  paint.load(text)
//   pin(g, from, x, z)       the corners of a Geo from number `from` on belong to one thing that stands at x, z: it takes its colour from what is painted there, rising from its foot
//
// Shapes made for this look carry a kind in place of a surface: g.set({ l: K.roof, c: [display colour 0..1], a: own shade, g: light, r: grow, m: pull })
//   r > 0: swells by so many times four metres as it comes alive (crowns)   r < 0: is not there at all before (flowers)   m: how far the painted colour outdoes its own
// Colours here are those of the finished picture, not light. How it works: one map from above, two pictures of about half a metre a dot (colour and amount; wetness and growth), made sharp again
// by the grain of the paper in the shader. There is no light pass: paint is thick in the shade and thin in the sun. The last pass draws the lines round things, from depth and from which way they face.
import * as THREE from 'three';
import { COMMON, SUN } from './glsl.js';
const { floor, max, min, abs, hypot, sin, cos, exp, log, sqrt, random } = Math, V4 = (...a) => new THREE.Vector4(...a), V3 = (...a) => new THREE.Vector3(...a);
export const K = { plain: 40, leaf: 41, ground: 42, water: 43, roof: 44, plank: 45, stone: 46, snow: 47, window: 48, bark: 49, fire: 50, line: 51, bare: 52, bold: 53 };
export const PLAIN = { density: [0, 0, .5, .4], own: { uniforms: {}, glsl: () => 'precision highp float; out vec4 o; void main(){ o=vec4(0.,0.,0.,1.); }' } };
export const RAW = { exposure: 1, contrast: 0, saturation: 1, grain: .006, bloomMix: .03, bloomAdd: 0, vignette: 0, fringe: 0, lo: [0, 0, 0], hi: [0, 0, 0], knee: 0 };
export const pin = (g, from, x, z) => { for (let i = from * 2; i < g.t.length; i += 2) { g.t[i] = x; g.t[i + 1] = z; } return g; }, corners = g => g.p.length / 3;

// ---- the grain of the paper: r fine tooth, g blotches where a wash has crept back, b the streaks of a brush, a something in between. It joins up with itself
function grain(n = 256) {
  const a = new Uint8Array(n * n * 4), R = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })(), lay = (fx, fy) => { const g = Float32Array.from({ length: fx * fy }, R); return (x, y) => { const u = x / n * fx, v = y / n * fy, i = floor(u), j = floor(v), f = u - i, h = v - j, p = f * f * (3 - 2 * f), q = h * h * (3 - 2 * h), at = (i, j) => g[(j % fy) * fx + i % fx]; return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q; }; };
  const L = [lay(128, 128), lay(64, 64), lay(32, 32), lay(6, 6), lay(13, 13), lay(27, 27), lay(5, 90), lay(9, 160), lay(20, 20), lay(44, 44)], F = new Float32Array(n * n * 4); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const q = L.map(f => f(x, y)); F[i] = q[0] * .45 + q[1] * .35 + q[2] * .2; const w = q[3] * .5 + q[4] * .3 + q[5] * .2; F[i + 1] = w; F[i + 2] = q[6] * .55 + q[7] * .45; F[i + 3] = q[8] * .6 + q[9] * .4; }
  for (let e = 0; e < 4; e++) { const s = Float32Array.from({ length: 4096 }, (_, k) => F[(k * 61 % (n * n)) * 4 + e]).sort(), lo = s[80], hi = s[4015]; for (let i = e; i < F.length; i += 4) a[i] = max(0, min(255, (F[i] - lo) / (hi - lo) * 255)); }
  const t = new THREE.DataTexture(a, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}

// ---- shader words shared by everything that takes paint
export const PAINT = /* glsl */`
uniform sampler2D uPnt,uPwt,uNse; uniform vec4 uPm; uniform vec4 uTone; uniform vec3 uShade; // uPm: corner and 1/size of the map. uTone: all alive, night, cloud line, wash of the whole
vec2 pUV(vec2 p){ return (p-uPm.xy)*uPm.zw; }
vec3 pw(vec3 c, float d){ return exp(log(max(c,vec3(.015)))*d); }
`;
const VERT_GROW = /* glsl */`vUv=uv;
  #ifdef CROWD
  vAn=vec4(0.,0.,0.,-1.);
  #else
  { bool ours=aFx.x*255.>39.5; vec2 an=uv; vAn=vec4(0.,0.,0.,-1.);
    #ifdef USE_INSTANCING
    an=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz;
    #else
    if(!ours) an=modelMatrix[3].xz;
    #endif
    if(!ours||an.x>-900.){ float al=texture(uPwt,pUV(an)).g; float ga=smoothstep(0.,1.,al)+sin(min(al*1.25,1.)*3.1416)*.16; float gy=groundY(an); vAn=vec4(an,gy,1.); if(ours){ float rr=aFx.z*2.-1.; if(rr>.01) p-=n*rr*4.*(1.-(.70+.30*ga)); else if(rr<-.01) p+=n*rr*4.*(1.-ga); } } }
  #endif`;
const FRAG = /* glsl */`
in vec3 vP,vN; in vec2 vUv; in vec4 vCol,vAn; flat in float vLayer; in vec3 vFx; in float vRel; out vec4 outC;
#ifdef CROWD
flat in float vThin;
#define vLive vAn.x
#endif
uniform vec3 uTint; uniform float uFin;
float ln(float x, float w){ float f=abs(fract(x+.5)-.5),e=fwidth(x); return (1.-smoothstep(w,w+e*1.2,f))*smoothstep(.55,.18,e); }
void main(){
  #ifdef CROWD
  if(vThin>.01){ ivec2 q=ivec2(gl_FragCoord.xy)&3; int k=((q.x^q.y)&1)*8+(q.y&1)*4+(((q.x^q.y)>>1)&1)*2+((q.y>>1)&1); if((float(k)+.5)/16.<vThin) discard; }
  #endif
  #ifdef CROWD
  if(vLive<0.&&texture(uNse,vP.xy*.55+vP.z*.3).a*.7+texture(uNse,vP.zy*1.3).r*.3<-vLive*.56) discard; // somebody who was rubbed out
  #endif
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; int kd=vLayer>39.5?int(vLayer+.5):0; bool ground=kd==${K.ground},water=kd==${K.water},leaf=kd==${K.leaf},snow=kd==${K.snow};
  vec3 own=kd==0?pow(max(vCol.rgb*uTint,0.),vec3(1./2.2)):vCol.rgb*uTint; float dist=length(cameraPosition-vP);
  // a flat place to lay the grain on: the wall itself, or the ground
  vec2 q=abs(N.y)>.68?vP.xz:abs(N.x)>abs(N.z)?vec2(vP.z*sign(N.x),vP.y):vec2(-vP.x*sign(N.z),vP.y);
  float oc=log2(max(dist,1.)*.55),o0=exp2(-floor(oc)),of=fract(oc); vec2 qg=q*.55; vec4 g1=texture(uNse,qg*o0),g2=texture(uNse,qg*o0*.5),gr=mix(g1,g2,of); vec4 big=texture(uNse,(vP.xz+vP.y*.7)*.031);
  // how much paint: a thing takes it up from its foot
  vec2 pu=vAn.w>0.?vAn.xy+clamp((vP.xz-vAn.xy)*.12,-1.2,1.2)*step(uPm.x+.3,vAn.x)*step(vAn.x,uPm.x+1./uPm.z-3.):vP.xz; vec4 pm=texture(uPnt,pUV(pu)),wt=texture(uPwt,pUV(pu)); float am=pm.a; if(vAn.w>0.){ float hh=clamp((vP.y-vAn.z)*.11,0.,1.); am=am*1.42-hh*.42; }
  float pull=ground||water?1.:kd==0?.12:clamp(vFx.z,0.,1.);
  #ifdef CROWD
  am=vLive; pull=0.; wt=vec4(0.);
  #endif
  am=max(am,uTone.x); float n0=(texture(uNse,q*.115).a-.5)*.34+(texture(uNse,q*.41).r-.5)*.26*smoothstep(70.,10.,dist); float e=am+n0*(am>.985?0.:1.),so=mix(.045,.24,wt.r)+min(dist*.0012,.12); float m=smoothstep(.42-so,.42+so,e); float rim=smoothstep(.36,.45,e)*smoothstep(.70,.47,e)*(1.-wt.r*.75);
  // light: three washes, one over the other, each with an edge of its own
  float nd=dot(N,uSunDir),sh=sunShadow(vP+N*.02,N); if(leaf) nd=nd*.72+.20+N.y*.10; float ao=1.-vCol.a; if(ground) ao=0.; float S=1.-clamp(nd*1.08+.12,0.,1.)*mix(.18,1.,sh)+ao*.62+(gr.g-.5)*.20+(gr.r-.5)*.12; if(kd==${K.fire}||kd==${K.window}) S=.2+ao*.4; if(water) S=.36+(1.-sh)*.42; if(kd==${K.bare}) S=.30; if(kd==${K.bold}) S=.18+S*.55;
  float w1=smoothstep(.45,.55,S),w2=smoothstep(.79,.89,S);
  // lines that belong to the thing itself: rows of tiles, planks, courses of stone, scribbled leaves
  float li=0.; if(kd==${K.roof}){ float r=floor(vP.y*2.1); li=max(ln(vP.y*2.1+(gr.a-.5)*.25,.05),ln(q.x*1.5+r*.5,.03)*.8)*step(.32,gr.g); } else if(kd==${K.plank}) li=ln((abs(N.y)>.68?dot(vP.xz,vec2(.8,.6)):q.x)*3.2+(gr.a-.5)*.12,.04)*step(.25,gr.g); else if(kd==${K.stone}){ float r=floor(q.y*1.9); li=max(ln(q.y*1.9+(gr.a-.5)*.35,.05),ln(q.x*1.15+r*.47+(gr.a-.5)*.3,.035))*step(.42,gr.g); } else if(leaf) li=(1.-smoothstep(.02,.075,abs(fract(gr.a*2.2+gr.g*.6)-.5)))*step(.40,gr.b)*.62; else if(water) li=ln(vP.z*1.1+gr.a*.9,.035)*step(.60,gr.b)*.8; else if(kd==${K.bark}) li=ln(q.x*7.+gr.a*1.5,.06)*step(.5,gr.b);
  float path=ground?vCol.r:0.,rock=ground?vCol.g:0.;
  // ---- as a drawing
  float hf=26./max(dist,1.5),hl=log2(hf),h0=exp2(floor(hl)),hm=fract(hl); float a=dot(q,vec2(.71,.70))+(gr.a-.5)*.10/h0,b=dot(q,vec2(.94,-.34))+(gr.a-.5)*.1/h0; float t1=smoothstep(.42,.62,S),t2=smoothstep(.76,.9,S); float ha=mix(ln(a*h0,.07+.05*t2),ln(a*h0*2.,.07+.05*t2),hm)*t1,hb=mix(ln(b*h0,.07),ln(b*h0*2.,.07),hm)*t2; float tick=0.; if(ground){ ha*=.75; tick=ln(vP.x*.9+(big.a-.5)*3.,.03)*0.; li=max(li,rock*step(.55,gr.b)*ln(vP.y*1.3+gr.a*.9,.05)*.8); }
  float pen=max(max(ha*.60,hb*(ground?.26:.50)),li*.72)*(.40+.75*gr.r)*mix(1.,.5,smoothstep(40.,170.,dist)); if(kd==${K.line}) pen=.95; vec3 paper=vec3(.982,.968,.938); vec3 cw=mix(paper,vec3(.35,.345,.39),clamp(pen,0.,1.)); cw*=1.-.035*w1-.03*w2;
  // ---- in colour. Pigment sinks into the paper: twice as thick is twice as dark
  vec3 pg=pm.rgb/max(pm.a,.02); vec3 pig=mix(own,pg,pull); if(ground){ pig=mix(pig,pow(pig,vec3(.42))*vec3(1.,.93,.78),path*.80); pig=mix(pig,mix(pig,vec3(.58,.54,.60),.62),rock); pig=mix(pig,mix(pig*pig,vec3(.62,.66,.82),.72),vCol.b); } pig*=mix(vec3(1.),mix(vec3(1.13,1.03,.76),vec3(.82,.97,1.12),smoothstep(.22,.78,big.g*.7+big.a*.3)),ground?1.:.35); pig=clamp(pig,vec3(.02),vec3(.975));
  float st=texture(uNse,mat2(.94,.34,-.34,.94)*q*vec2(.050,.034)+(ground?(big.ra-.5)*.16:vec2(big.a*.05))).b; float D=.40+.40*w1+.46*w2+(gr.r-.5)*.30+(gr.g-.5)*.26+(st-.5)*(ground?.24:.16)+rim*.62+wt.r*.22+(ground?(big.g-.5)*.34-.03:0.)-smoothstep(.04,.0,abs(big.g-.52))*.09+li*.75;
  if(snow){ D*=.55; } if(kd==${K.bold}) D+=.36; if(kd==0) D+=.20; if(leaf) D+=.10-.30*smoothstep(.2,.9,N.y)+(gr.a-.5)*.45; if(ground) D-=.16*path+(1.-smoothstep(.0,.35,pm.a))*.2; D=max(D,.05);
  float gap=smoothstep(.80,.93,mix(st,gr.g,.45)+(gr.r-.5)*.25)*(1.-w1)*(1.-wt.r)*(leaf||ground?.75:.35);
  if(water){ // painted water: bands that drift, with the paper left bare where it glitters
    vec2 wq=vP.xz; float tt=uTime*.35; bool fl=abs(N.y)<.6; if(fl) wq=vec2(q.y*.45+uTime*2.6,q.x*2.2); float b1=texture(uNse,vec2(wq.x*.018+tt*.012,wq.y*.085-tt*.006)).a,b2=texture(uNse,vec2(wq.x*.05-tt*.018+.3,wq.y*.21)).a,sp=b1*.6+b2*.4; D=.52+.62*smoothstep(.40,.66,sp)+.30*w1+rim*.4+(gr.r-.5)*.16+wt.r*.2-.18*smoothstep(8.,60.,dist); gap=smoothstep(.27,.20,sp+(gr.r-.5)*.10)*.95; float edge=1.-smoothstep(.02,.34,vCol.a); D+=edge*.35; gap*=1.-edge; }
  vec3 cc=pw(pig,D)*pw(uShade,.42*w1+.72*w2); cc=mix(cc,paper,gap); cc*=paper;
  float glow=vFx.x*m; if(kd==${K.fire}||kd==${K.window}){ cc=mix(cc,own*paper,.6); }
  vec3 c=mix(cw,cc,m); if(wt.r>.02&&!water){ vec3 H=normalize(normalize(cameraPosition-vP)+uSunDir); c=mix(c,paper*1.02,smoothstep(.90,.985,dot(normalize(N+vec3(gr.a-.5,0.,gr.r-.5)*.35),H))*wt.r*m*.75); }
  if(glow>0.) c*=1.+min(glow,4.)*mix(.25,1.,uTone.y);
  // the fourth number tells the last pass where to draw a line: it jumps where two faces meet
  float code=ground||water?.04:leaf?.985:snow?.93:clamp(.14+.36*(.5+.5*dot(N,vec3(.62,.66,.42)))+.34*dot(own,vec3(.35,.5,.15)),.1,.9); outC=vec4(c,code);
}`;
// other shapes of the engine (cats, animals with fur) keep their own shader, and only the end of it is turned into paint
const WRAP = /* glsl */`
  { float L=dot(outC.rgb,vec3(.3,.59,.11)); vec3 hue=outC.rgb/max(L,1e-3); vec4 g=texture(uNse,vP.xy*1.7+vP.z); float t=smoothstep(.0,.75,sqrt(L)); vec3 col=pow(clamp(vCol.rgb*.0+outC.rgb*1.15,vec3(.012),vec3(.93)),vec3(1./2.2)); col=mix(col,vec3(.985,.97,.94)*col*1.06,.5)*(.94+.12*g.r); float hx=abs(fract(dot(vP,vec3(17.,21.,9.)))-.5); vec3 pen=mix(vec3(.982,.968,.938),vec3(.38,.37,.42),smoothstep(.17,.05,hx)*smoothstep(.62,.30,t)*.8); float live=uTone.z; float k=smoothstep(-.02,.03,vHair.z-mix(.105,-1.2,smoothstep(.42,1.,live))+(g.a-.5)*.14); outC=vec4(mix(pen,col,k),.55+.2*normalize(vN).y); }
}`;

// ---- the last pass: lines, edges where pigment gathers, air, sky, paper
const END = /* glsl */`
in vec2 vUv; out vec4 o; uniform sampler2D uT,uZ,uSkyM; uniform vec4 uPx; uniform vec4 uZk; uniform mat4 uIVP; uniform vec3 uCam,uSunD; uniform vec4 uSkyA,uSkyB,uSkyC,uGlaze,uAir; uniform float uAsp;
float I(vec2 u){ return uZk.x-textureLod(uZ,u,0.).r; }
vec3 tmInv(vec3 y){ y=pow(clamp(y,vec3(.0),vec3(.987)),vec3(2.2)); vec3 a=2.51-2.43*y,b=.03-.59*y,c=-.14*y; return (-b+sqrt(max(b*b-4.*a*c,0.)))/(2.*a); }
// the sky is a wash of its own, painted with a brush too: uSkyM has colour and amount by the way you look (round, and up)
vec3 sky(vec3 d, vec4 n){ float el=asin(clamp(d.y,-1.,1.))/1.5708; float az=atan(d.z,d.x)/6.28318+.5; vec2 s=vec2(az,clamp(el,.0,1.)); vec4 m=textureLod(uSkyM,vec2(s.x,s.y*.92+.04),0.); m.a=max(m.a,uTone.w); if(m.a>m.r+m.g+m.b+.01&&uTone.w>.02) m.rgb=mix(m.rgb,vec3(.30,.56,.82)*m.a,uTone.w); vec2 cq=d.xz/max(d.y+.22,.12); vec4 k1=textureLod(uNse,cq*.055+vec2(uTime*.0006,0.),0.),k2=textureLod(uNse,cq*.17+vec2(uTime*.0011,.3),0.),k3=textureLod(uNse,cq*.5,0.); float cl=k1.g*.62+k2.g*.28+k3.a*.10;
  float cloud=smoothstep(uSkyC.w,uSkyC.w+.10,cl)*smoothstep(-.02,.10,el); float under=smoothstep(uSkyC.w+.10,uSkyC.w+.42,cl-(k2.a-.5)*.25);
  float up=smoothstep(.0,.62,el+(k1.a-.5)*.16); float D=.26+.80*up+(k3.r-.5)*.22+(k2.g-.5)*.34; vec3 pg=m.rgb/max(m.a,.02); vec3 pa=vec3(.982,.968,.938); vec3 c=pw(mix(pg,uSkyA.rgb,uSkyA.a),D); vec3 lo=mix(pg,uSkyB.rgb,max(uSkyB.a,.0)); c=mix(c*1.,pw(lo,.62),(1.-smoothstep(-.02,.26,el+(k2.a-.5)*.10))*uSkyB.a); float sd=max(dot(d,uSunD),0.); vec3 cs=pw(uSkyC.rgb,.35+.75*under); c=mix(c,cs,cloud); c=mix(c,mix(c,uSkyB.rgb*.3+vec3(.70),.5),pow(sd,14.)*uGlaze.w);
  float e=m.a+(k3.r-.5)*.16+(k2.a-.5)*.36,am=smoothstep(.40,.47,e),rm=smoothstep(.36,.43,e)*smoothstep(.60,.46,e); c=pw(c,1.+rm*.8); float li=(1.-smoothstep(.010,.024,abs(cl-uSkyC.w-.03)))*step(.38,k3.b)*.45*smoothstep(.02,.12,el); vec3 pen=mix(vec3(1.),vec3(.52,.51,.56),li*.75*(.4+k3.r)); vec3 r=mix(pen,c,am)*pa;
  if(uTone.y>.01){ vec2 q=vec2(az*120.,el*44.),i=floor(q); vec2 h=h22(i); float st=step(.80,h.x)*(1.-smoothstep(.05+.10*h.y,.11+.13*h.y,length((fract(q)-.3-.4*h.yx)*vec2(1.25,1.))*(1.15+.5*k3.r)))*(1.-cloud)*smoothstep(.04,.2,el); r=mix(r,vec3(1.55),st*uTone.y*am); vec3 mn=normalize(vec3(.52,.50,-.62)); float md=dot(d,mn)+(k3.a-.5)*.0012; r=mix(r,vec3(1.5,1.46,1.32),smoothstep(.9982,.9986,md)*uTone.y); r*=1.+.35*pow(max(md,0.),90.)*uTone.y; } return r; }
void main(){
  vec2 as=vec2(uAsp,1.),px=uPx.xy; float R=uPx.z,st=floor(uTime*3.5); vec4 nl=texture(uNse,vUv*as*1.5+vec2(st*.373,st*.717)),np=texture(uNse,vUv*as*uPx.w),nb=texture(uNse,vUv*as*.55);
  vec2 U=vUv+(nl.ga-.5)*px*R*1.9,rx=vec2(px.x*R,0.),ry=vec2(0.,px.y*R); float z=I(U),zl=I(U-rx),zr=I(U+rx),zd=I(U-ry),zu=I(U+ry); vec2 lp=vec2(2.*z-zl-zr,2.*z-zd-zu); float mz=max(z,max(max(zl,zr),max(zd,zu)))+1e-7; float ez=max(lp.x,lp.y)/max(z,1e-7),ef=max(-lp.x,-lp.y)/mz;
  float line=smoothstep(.045,.17,ez)+smoothstep(.35,.75,ef)*.55*step(.45,nl.r); vec4 A=vec4(texture(uT,U-rx).a,texture(uT,U+rx).a,texture(uT,U-ry).a,texture(uT,U+ry).a); float ea=max(abs(A.x-A.y),abs(A.z-A.w)); line=max(line,smoothstep(.055,.17,ea)*.80); if(texture(uT,U).a<.025) line*=.22;
  // the wash does not quite meet the line
  vec2 V=clamp(vUv+(nb.rg-.5)*px*R*3.4,vec2(.001),vec2(.999)); vec4 s=texture(uT,V); float z1=I(V); vec4 dw=vec4(V*2.-1.,(uZk.x-z1)*2.-1.,1.),w4=uIVP*dw; vec3 wp=w4.xyz/w4.w-uCam; float far=length(wp); vec3 dir=wp/far; vec3 c; float fog=0.; bool open=z1<=uZk.z;
  if(open){ c=sky(dir,np); fog=1.; } else { c=s.rgb; vec2 k=px*R*2.1; vec3 a4=(texture(uT,V+k).rgb+texture(uT,V-k).rgb+texture(uT,V+vec2(k.x,-k.y)).rgb+texture(uT,V+vec2(-k.x,k.y)).rgb)*.25; float gl=max(c.r,max(c.g,c.b)); float ed=clamp((dot(a4,vec3(.33))-dot(c,vec3(.33)))*1.5,0.,.42); if(gl<1.02) c=pow(max(c,vec3(.01)),vec3(1.+ed*1.3));
    float pt=smoothstep(.03,.16,.94-min(c.r,min(c.g,c.b))); fog=(1.-exp(-max(far-uAir.w*.12,0.)/uAir.w)); vec3 ar=mix(vec3(.975,.965,.945),uAir.rgb,mix(.08,1.,pt)); if(gl<1.02) c=mix(c,ar,fog*.78); }
  float dk=smoothstep(.03,.22,.93-min(c.r,min(c.g,c.b))); vec3 ink=mix(vec3(.36,.355,.40),pow(max(min(c,1.),0.),vec3(2.1))*.52+vec3(.035,.03,.075),dk); float ls=mix(1.,.42,smoothstep(.0,.85,fog))*mix(.62+.55*np.r,.95,dk)*(.50+.80*nl.b); c=mix(c,ink,clamp(line*ls,0.,.93));
  // night and evening lie over the whole sheet, except on what was left out for light
  float lit=max(c.r,max(c.g,c.b)); vec3 gz=c*mix(vec3(1.),uGlaze.rgb,1.); c=mix(gz,c/max(lit,1.),smoothstep(1.02,1.30,lit));
  // paper
  float tooth=np.r-.5; c=pow(max(c,vec3(.004)),vec3(1.+tooth*.22)); c*=1.+tooth*.045; vec2 b=min(vUv,1.-vUv)*as; float bd=min(b.x,b.y)-uAir.w*0.+(nb.a-.5)*.020+(np.r-.5)*.006; float be=smoothstep(uSkyB.w*0.+.0115,.0150,bd); vec3 pap=vec3(.975,.962,.932)*(1.+tooth*.05); c=pow(max(c,vec3(.004)),vec3(1.+.55*smoothstep(.030,.013,bd)*(1.-.0))); c=mix(pap*mix(vec3(1.),uGlaze.rgb,.35),c,be);
  o=vec4(tmInv(c),1.);
}`;

export class Paint {
  constructor(R, o) {
    this.o = o; this.cell = o.cell || .5; const n = this.n = Math.round(o.size[0] / this.cell), m = this.m = Math.round(o.size[1] / this.cell), N = n * m; this.N = N; const tx = a => { const t = new THREE.DataTexture(a, n, m); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    // for each cell: how much of each colour (times amount), the amount, how wet, how grown. byte copies go to the card
    this.r = new Float32Array(N); this.g = new Float32Array(N); this.b = new Float32Array(N); this.a = new Float32Array(N); this.w = new Float32Array(N); this.v = new Float32Array(N); this.H = null; this.list = new Int32Array(N); this.len = 0; this.on = new Uint8Array(N); this.rough = Float32Array.from({ length: N }, () => .35 + 1.3 * random() ** 1.5);
    this.A = new Uint8Array(N * 4); this.B = new Uint8Array(N * 4); this.tA = tx(this.A); this.tB = tx(this.B); this.box = null; this.sky = new Float32Array(64 * 16 * 4); this.S = new Uint8Array(64 * 16 * 4); this.tS = new THREE.DataTexture(this.S, 64, 16); this.tS.wrapS = THREE.RepeatWrapping; this.tS.minFilter = this.tS.magFilter = THREE.LinearFilter; this.tS.needsUpdate = true; for (const t of [this.A, this.B]) t.fill(255, 0, 4); this.floods = []; this.runs = []; this.acc = 0; this.dirty = false; this.heard = [];
    const v = x => ({ value: x }); this.u = { uPnt: v(this.tA), uPwt: v(this.tB), uNse: v(grain()), uPm: v(V4(o.org[0], o.org[1], 1 / o.size[0], 1 / o.size[1])), uTone: v(V4(0, 0, 0, 0)), uShade: v(V3(.55, .57, .84)) };
  }
  // ---- how it is drawn
  dress(m, o) {
    const u = m.uniforms, d = m.defines; Object.assign(u, this.u); if (o.crowd && o.bump === 0 || o.rooms || o.cut) { const f = m.fragmentShader, i = f.lastIndexOf('}'); m.fragmentShader = f.slice(0, i).replace('void main(){', () => PAINT + 'void main(){') + WRAP; return; }
    for (const k of ['uAlb', 'uNrm', 'uEnv', 'uVis', 'uBounce', 'uVolR', 'uVolG', 'uVolB', 'uVolC', 'uRainH']) delete u[k]; let s = m.vertexShader; s = s.replace('void main(){', () => PAINT + 'out vec4 vAn;\nvoid main(){').replace('vUv=uv;', () => VERT_GROW).replace('vThin=texelFetch(uPose,ivec2(63,row),0).x;', 'vec2 tl=texelFetch(uPose,ivec2(63,row),0).xy; vThin=tl.x; vAn.x=tl.y;'); m.vertexShader = s; m.fragmentShader = COMMON + SUN + PAINT + FRAG; void d;
  }
  begin(R) {
    this.R = R; const v = x => ({ value: x }); this.f = { ...this.u, uTime: R.U.uTime, uWind: R.U.uWind, uT: v(null), uZ: v(null), uSkyM: v(this.tS), uPx: v(V4()), uZk: v(V4()), uIVP: v(new THREE.Matrix4()), uCam: v(V3()), uSunD: R.U.uSunDir, uAsp: v(1), uSkyA: v(V4(.2, .45, .75, 0)), uSkyB: v(V4(.96, .86, .66, .35)), uSkyC: v(V4(.80, .83, .92, .56)), uGlaze: v(V4(1, 1, 1, .3)), uAir: v(V4(.80, .87, .93, 170)) };
    this.mat = R.fsMaterial(COMMON + PAINT + END, this.f); R.ending = r => this.finish(r);
  }
  end(R = this.R) { if (!R) return; R.ending = null; this.rt?.dispose(); this.rt = null; for (const t of [this.tA, this.tB, this.tS, this.mat]) t?.dispose(); this.R = null; }
  finish(R) {
    const W = R.W, H = R.H, c = R.camera, f = this.f; if (!this.rt || this.rt.width !== W || this.rt.height !== H) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
    const k = c.far / (c.far - c.near); f.uT.value = R.rtMain.texture; f.uZ.value = R.rtMain.depthTexture; f.uPx.value.set(1 / W, 1 / H, max(.85, H / 560), min(9, max(2.2, H / 250))); f.uZk.value.set(k, k * c.near, k - 1 + 2e-6, 0); f.uIVP.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); f.uCam.value.copy(c.position); f.uAsp.value = W / H; R.pass(this.mat, this.rt); if (!R.optic) return this.rt.texture;
    // a photograph is being taken: its soft focus works on the finished picture
    const was = R.rtMain; R.rtMain = { texture: this.rt.texture, depthTexture: was.depthTexture, width: W, height: H }; let out; try { out = R.optic(R); } finally { R.rtMain = was; } return out || this.rt.texture;
  }
  // ---- painting
  idx(x, z) { const i = floor((x - this.o.org[0]) / this.cell), j = floor((z - this.o.org[1]) / this.cell); return i < 1 || j < 1 || i >= this.n - 1 || j >= this.m - 1 ? -1 : j * this.n + i; }
  wake(k) { if (!this.on[k]) { this.on[k] = 1; this.list[this.len++] = k; } }
  lift(k) { const i = k % this.n, j = (k - i) / this.n; this.H ||= this.heights(); return this.H[k]; void i; void j; }
  heights() { const { n, m, cell, o } = this, H = new Float32Array(n * m); for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) H[k] = o.height(o.org[0] + (i + .5) * cell, o.org[1] + (j + .5) * cell); return H; }
  at(x, z) { const k = this.idx(x, z); if (k < 0) return { a: 0, c: [1, 1, 1], w: 0 }; const a = this.a[k], q = a > .01 ? 1 / a : 0; return { a, c: q ? [this.r[k] * q, this.g[k] * q, this.b[k] * q] : [1, 1, 1], w: this.w[k] }; }
  amount(x, z) { const k = this.idx(x, z); return k < 0 ? 0 : this.a[k]; }
  // put so much of a colour on one cell. Two colours on wet paper mingle as inks do: what each of them swallows is swallowed
  put(k, c, d, wet) {
    const a = this.a[k], q = a > .004 ? 1 / a : 0; let r = c[0], g = c[1], b = c[2]; if (q) { const f = d * (.20 + .80 * (1 - a) * (1 - a)), t = f / (a + f), e = 1 - t; r = exp(log(max(.02, this.r[k] * q)) * e + log(max(.02, r)) * t); g = exp(log(max(.02, this.g[k] * q)) * e + log(max(.02, g)) * t); b = exp(log(max(.02, this.b[k] * q)) * e + log(max(.02, b)) * t); }
    const A = min(1, a + d); this.r[k] = r * A; this.g[k] = g * A; this.b[k] = b * A; this.a[k] = A; this.w[k] = min(1, max(this.w[k], wet)); this.wake(k); this.dirty = true;
  }
  dab(x, z, r, c, much = 1, wet = 1) { const { cell, n } = this, k0 = this.idx(x, z); if (k0 < 0) return 0; const R = Math.ceil(r / cell), X = this.o.org[0], Z = this.o.org[1], i0 = k0 % n, j0 = (k0 - i0) / n; let got = 0; for (let j = max(1, j0 - R); j <= min(this.m - 2, j0 + R); j++) for (let i = max(1, i0 - R); i <= min(n - 2, i0 + R); i++) { const d = hypot(X + (i + .5) * cell - x, Z + (j + .5) * cell - z) / r; if (d > 1.05) continue; const k = j * n + i, f = d < .6 ? 1 : max(0, 1 - (d - .6) / .45), p = much * f; if (p > .003) { got += max(0, min(p, 1 - this.a[k])); this.put(k, c, p, wet * f); } } return got; }
  // clean water: lifts colour off the paper again
  wash(x, z, r, much = 1) { const { cell, n } = this, k0 = this.idx(x, z); if (k0 < 0) return; const R = Math.ceil(r / cell), i0 = k0 % n, j0 = (k0 - i0) / n; for (let j = max(1, j0 - R); j <= min(this.m - 2, j0 + R); j++) for (let i = max(1, i0 - R); i <= min(n - 2, i0 + R); i++) { const d = hypot(i - i0, j - j0) * cell / r; if (d > 1) continue; const k = j * n + i, f = 1 - much * (1 - d * d); this.r[k] *= f; this.g[k] *= f; this.b[k] *= f; this.a[k] *= f; this.w[k] = max(this.w[k], .5 * (1 - d)); this.wake(k); } this.dirty = true; }
  // rain over everything (or where `f` says): all of it runs off
  rain(k, f) { const { n, m } = this; for (let j = 1; j < m - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i; if (this.a[q] < .002 || f && !f(q)) continue; this.r[q] *= k; this.g[q] *= k; this.b[q] *= k; this.a[q] *= k; if (this.a[q] < .02) this.r[q] = this.g[q] = this.b[q] = this.a[q] = 0; this.wake(q); } this.dirty = true; }
  // the cells are put in order by how far off they are, in steps of a quarter of a metre
  flood(o) {
    const { n, m, cell, N } = this, [x, z] = o.from, X = this.o.org[0], Z = this.o.org[1], d = this.fd ||= new Uint16Array(N), v = new Float32Array(N), num = new Int32Array(4097); let c = 0, last = 0; const b = o.box || [X, Z, X + n * cell, Z + m * cell], i0 = max(1, floor((b[0] - X) / cell)), i1 = min(n - 2, floor((b[2] - X) / cell)), j0 = max(1, floor((b[1] - Z) / cell)), j1 = min(m - 2, floor((b[3] - Z) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const wx = X + (i + .5) * cell, wz = Z + (j + .5) * cell, w = o.in ? o.in(wx, wz) : 1, k = j * n + i; if (w <= 0) { v[k] = 0; continue; } v[k] = w; const e = min(4095, hypot(wx - x, wz - z) * 4 * (o.noise ? .78 + .44 * o.noise(wx * .10, wz * .10) : 1)) | 0; d[k] = e; num[e + 1]++; if (e > last) last = e; c++; } for (let i = 1; i <= 4096; i++) num[i] += num[i - 1]; const L = new Int32Array(c), at = num.slice(); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * n + i; if (v[k] > 0) L[at[d[k]]++] = k; }
    const f = { L, v, num, last, i: 0, d: 0, speed: o.speed || 14, tone: o.tone, wet: o.wet ?? .9, o, over: o.over }; if (o.now) { this.pour(f, 1e9); return f; } this.floods.push(f); return f;
  }
  pour(f, dt) { f.d += f.speed * dt; const { n, cell } = this, X = this.o.org[0], Z = this.o.org[1], to = f.num[min(4096, floor(f.d * 4) + 1)]; for (; f.i < to; f.i++) { const k = f.L[f.i], v = f.v[k], i = k % n, j = (k - i) / n; if (f.over || this.a[k] < .5 * v) { const c = f.tone(X + (i + .5) * cell, Z + (j + .5) * cell); if (c) { this.put(k, c, v * 1.02, f.wet); if (f.over > 1) { const A = this.a[k]; this.r[k] = c[0] * A; this.g[k] = c[1] * A; this.b[k] = c[2] * A; } } } } if (f.i >= f.L.length && !f.told) { f.told = true; f.o.done?.(); } return f.i >= f.L.length; }
  // ---- the paint moves by itself: spreads, runs downhill, dries. dt in seconds; costs only as much as there is wet
  step(dt) {
    this.floods = this.floods.filter(f => !this.pour(f, dt)); this.acc += dt; if (this.acc < 1 / 22) return; const t = min(.12, this.acc); this.acc = 0; this.H ||= this.heights(); const { n, a, w, v, r, g, b, list, on, H, rough } = this, dry = t * .19; let live = 0, i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1; const N0 = this.len;
    for (let q = 0; q < N0; q++) {
      const k = list[q]; let W = w[k]; if (W > .14 && a[k] > .02) for (let e = 0; e < 4; e++) { const o = e === 0 ? k + 1 : e === 1 ? k - 1 : e === 2 ? k + n : k - n, i = o % n; if (i < 1 || i > n - 2 || o < n || o >= this.N - n) continue; const fall = max(-.5, min(2.2, (H[k] - H[o]) * 2.6)), da = a[k] * W - a[o] * .72 * max(.35, w[o]), f = da * (.62 + fall) * rough[o] * W * t * 1.55; if (f <= .0012) continue; const p = min(f, a[k] * .11), s = p / a[k], ao = a[o], na = min(1, ao + p), kk = ao + p > 1 ? na / (ao + p) : 1; r[o] = (r[o] + r[k] * s) * kk; g[o] = (g[o] + g[k] * s) * kk; b[o] = (b[o] + b[k] * s) * kk; a[o] = na; const e2 = 1 - s * .35; r[k] *= e2; g[k] *= e2; b[k] *= e2; a[k] *= e2; w[o] = max(w[o], min(W * .93, w[o] + p * 3)); if (!on[o]) { on[o] = 1; list[this.len++] = o; } }
      w[k] = W = max(0, W - dry * (W > .5 ? 1 : .75)); const want = a[k] > .36 ? 1 : 0; v[k] += max(-t * .8, min(t * .62, want - v[k])); const i = k % n, j = (k - i) / n; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j;
    }
    for (let q = 0; q < this.len; q++) { const k = list[q]; if (q >= N0) { const i = k % n, j = (k - i) / n; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; } this.bytes(k); if (w[k] > .004 || abs((a[k] > .36 ? 1 : 0) - v[k]) > .004) list[live++] = k; else { on[k] = 0; } } this.len = live; if (i1 >= 0) this.send(i0, j0, i1, j1);
  }
  bytes(k) { if (!k) return; const o = k * 4, A = this.A, B = this.B; A[o] = this.r[k] * 255 + .5; A[o + 1] = this.g[k] * 255 + .5; A[o + 2] = this.b[k] * 255 + .5; A[o + 3] = this.a[k] * 255 + .5; B[o] = this.w[k] * 255; B[o + 1] = this.v[k] * 255 + .5; B[o + 3] = 255; }
  // only the part that has changed goes to the card
  send(i0, j0, i1, j1) { const b = this.box; if (!b) this.box = [i0, j0, i1, j1]; else { b[0] = min(b[0], i0); b[1] = min(b[1], j0); b[2] = max(b[2], i1); b[3] = max(b[3], j1); } }
  upload(R) {
    const b = this.box; if (!b) return; this.box = null; const P = R.renderer.properties; for (const t of [this.tA, this.tB]) { if (!P.get(t).__webglTexture || (b[2] - b[0]) * (b[3] - b[1]) > this.N * .5) { t.needsUpdate = true; continue; } const src = t.userData.src ||= Object.assign(new THREE.DataTexture(t.image.data, this.n, this.m), { flipY: false }), B = this.bx ||= new THREE.Box2(), at = this.pt ||= new THREE.Vector2(); B.min.set(b[0], b[1]); B.max.set(b[2] + 1, b[3] + 1); at.set(b[0], b[1]); R.renderer.copyTextureToTexture(src, t, B, at); }
  }
  // where plants may come up: 0 for stone, water, ways and floors
  mask(f) { const { n, m, cell, o } = this; for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) this.B[k * 4 + 2] = max(0, min(255, f(o.org[0] + (i + .5) * cell, o.org[1] + (j + .5) * cell) * 255)); this.tB.needsUpdate = true; }
  settle(R) { for (let k = 0; k < this.N; k++) { this.v[k] = this.a[k] > .36 ? 1 : 0; this.w[k] = 0; this.on[k] = 0; this.bytes(k); } this.len = 0; this.tA.needsUpdate = this.tB.needsUpdate = true; void R; }
  // ---- the sky takes paint too. az: 0..1 round, el: 0..1 up
  air(az, el, r, c, much) { const S = this.sky, B = this.S, i0 = az * 64, j0 = el * 16; for (let j = 0; j < 16; j++) for (let i = floor(i0 - r * 12) - 1; i <= i0 + r * 12 + 1; i++) { const d = hypot((i + .5 - i0) / 12 * (1 - .6 * el), (j + .5 - j0) / 8) / r; if (d > 1.1) continue; const k = (((i % 64) + 64) % 64 + j * 64) * 4, p = much * (d < .5 ? 1 : max(0, 1 - (d - .5) / .6)); if (p < .003) continue; const a = S[k + 3], A = min(1, a + p), t = p / (a * .8 + p); for (let e = 0; e < 3; e++) { const was = a > .004 ? S[k + e] / a : c[e]; S[k + e] = exp(log(max(.02, was)) * (1 - t) + log(max(.02, c[e])) * t) * A; } S[k + 3] = A; for (let e = 0; e < 4; e++) B[k + e] = S[k + e] * 255 + .5; } this.tS.needsUpdate = true; this.dirty = true; }
  airOut(az, el, r, much) { const S = this.sky; for (let j = 0; j < 16; j++) for (let i = 0; i < 64; i++) { let q = abs(i + .5 - az * 64); q = min(q, 64 - q); if (hypot(q / 12 * (1 - .6 * el), (j + .5 - el * 16) / 8) > r) continue; const k = (i + j * 64) * 4; for (let e = 0; e < 4; e++) { S[k + e] *= 1 - min(1, much); this.S[k + e] = S[k + e] * 255 + .5; } } this.tS.needsUpdate = true; this.dirty = true; }
  skyAt(az, el) { const k = (floor(az * 64) % 64 + min(15, floor(el * 16)) * 64) * 4, a = this.sky[k + 3]; return { a, c: a > .02 ? [0, 1, 2].map(e => this.sky[k + e] / a) : [1, 1, 1] }; }
  // ---- kept on the device: a letter or two for each stretch of like cells, a metre each. Colours in steps of a sixth
  save() {
    const { n, m } = this, S = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', out = []; let last = -1, run = 0; const code = (a, r, g, b) => { if (a < .12) return 0; const q = 1 / a, l = min(3, 1 + floor(a * 2.99)), t = v => max(0, min(9, Math.round(v * q * 9))); return ((l - 1) * 1000 + t(r) * 100 + t(g) * 10 + t(b)) + 1; }, flush = () => { if (!run) return; let s = S[last >> 6] + S[last & 63]; while (run > 1) { const c = min(run - 1, 63); s += '.' + S[c]; run -= c; } out.push(s); run = 0; }, add = c => { if (c !== last || !run) { flush(); last = c; run = 1; } else run++; };
    for (let j = 0; j < m; j += 2) for (let i = 0; i < n; i += 2) { const k = j * n + i; add(code((this.a[k] + this.a[k + 1] + this.a[k + n] + this.a[k + n + 1]) / 4, (this.r[k] + this.r[k + 1] + this.r[k + n] + this.r[k + n + 1]) / 4, (this.g[k] + this.g[k + 1] + this.g[k + n] + this.g[k + n + 1]) / 4, (this.b[k] + this.b[k + 1] + this.b[k + n] + this.b[k + n + 1]) / 4)); } for (let k = 0; k < 1024 * 4; k += 4) add(code(this.sky[k + 3], this.sky[k], this.sky[k + 1], this.sky[k + 2])); flush(); this.dirty = false; return out.join('');
  }
  load(s) {
    if (!s) return false; const S = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', V = []; const rd = c => S.indexOf(c); for (let i = 0; i < s.length;) { if (s[i] === '.') { const c = rd(s[i + 1]), v = V[V.length - 1]; for (let q = 0; q < c; q++) V.push(v); i += 2; } else { V.push(rd(s[i]) * 64 + rd(s[i + 1])); i += 2; } } const { n, m } = this; if (V.length !== (n / 2) * (m / 2) + 1024) return false; let p = 0; const un = c => { if (!c) return [0, 0, 0, 0]; c--; const a = [.42, .70, 1][floor(c / 1000)]; return [floor(c / 100) % 10 / 9 * a, floor(c / 10) % 10 / 9 * a, c % 10 / 9 * a, a]; };
    for (let j = 0; j < m; j += 2) for (let i = 0; i < n; i += 2) { const [r, g, b, a] = un(V[p++]); for (const k of [j * n + i, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1]) { this.r[k] = r; this.g[k] = g; this.b[k] = b; this.a[k] = a; } } for (let k = 0; k < 1024 * 4; k += 4) { const q = un(V[p++]); for (let e = 0; e < 4; e++) { this.sky[k + e] = q[e]; this.S[k + e] = q[e] * 255 + .5; } } this.tS.needsUpdate = true; this.settle(); this.dirty = false; return true;
  }
}

// ---- what grows where colour lies: grass where it is green, corn in the yellow, poppies in the red, bells in the blue, thistles in the ink; on bare paper only a few ticks of the pencil. Near you only, one call.
//   const g = new Growth(R, paint, { count, area }); g.update(camera, people)      paint.mask((x, z) => 0..1) says where nothing can
export class Growth {
  constructor(R, paint, o = {}) {
    const n = Math.round((o.count || 2600) * (.45 + .55 * min(1, R.quality.grass / .42))), P = [], Q = [], I = []; let s = 5; const rn = () => (s = s * 16807 % 2147483647) / 2147483647, v = (x, y, z, id, part, h) => { P.push(x, y, z); Q.push(id, part, h); return P.length / 3 - 1; };
    for (let i = 0; i < 7; i++) { const a = rn() * 6.28, r = .03 + .20 * rn(), x = cos(a) * r, z = sin(a) * r, b = rn() * 6.28, w = .013 + .010 * rn(), l = .7 + .5 * rn(), k = .10 + .22 * rn(); const p = v(x - cos(b) * w, 0, z - sin(b) * w, i, 0, 0), q = v(x + cos(b) * w, 0, z + sin(b) * w, i, 0, 0), t = v(x + cos(a) * k, l, z + sin(a) * k, i, 0, 1); I.push(p, q, t, q, p, t); }
    for (let i = 0; i < 2; i++) { const a = i * 2.6 + .8, x = cos(a) * .07, z = sin(a) * .07, tx = x * 2.0, tz = z * 2.0, h = 1.15 - i * .3; const p = v(x - .008, 0, z, 7 + i, 1, 0), q = v(x + .008, 0, z, 7 + i, 1, 0), t = v(tx, h, tz, 7 + i, 1, 1); I.push(p, q, t, q, p, t); const N = 6, b = P.length / 3; for (let k = 0; k < N; k++) { const e = k / N * 6.28; v(tx + cos(e) * .5, h + .10, tz + sin(e) * .5, 7 + i, 2, h); } const c = v(tx, h + .42, tz, 7 + i, 3, h), d = v(tx, h - .40, tz, 7 + i, 3, h); for (let k = 0; k < N; k++) { const e = b + k, f = b + (k + 1) % N; I.push(e, c, f, e, f, d); } }
    const g = this.g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = rn(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(Q), 3)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.setIndex(I); g.instanceCount = n; const S = (o.area || 27).toFixed(1); this.area = o.area || 27;
    const U = R.U, u = this.u = { ...paint.u, uTime: U.uTime, uWind: U.uWind, uAt: { value: V3() }, uMe: { value: [V4(0, -99, 0, 0), V4(0, -99, 0, 0)] } }; for (const k of ['uSunDir', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK', 'uGround', 'uMap', 'uCloudSh', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill']) u[k] = U[k];
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: u, defines: { SOFT4: 1 }, vertexShader: COMMON + SUN + PAINT + /* glsl */`in vec4 aR; in vec3 aK; uniform vec3 uAt; uniform vec4 uMe[2]; out vec3 vC; out float vKn;
      void main(){ float S=${S}; vec2 q=mod(aR.xy*S-uAt.xz+S*.5,S)+uAt.xz-S*.5; vec4 pm=texture(uPnt,pUV(q)),wt=texture(uPwt,pUV(q)); float dd=length(q-uAt.xz),edge=smoothstep(S*.5,S*.40,dd); float gr=wt.b*edge; vec3 c=pm.rgb/max(pm.a,.02); float al=max(smoothstep(.15,1.,wt.g),uTone.x); bool dry=al<.02; if(gr<.3||fract(aR.w*7.3)>gr||(dry&&aR.z>.30)){ gl_Position=vec4(2.,2.,2.,1.); return; }
      int ty=max(c.r,max(c.g,c.b))<.40?4:c.r>.78&&c.g>.52?1:c.r>c.g*1.55&&c.r>c.b*1.25?2:c.b>c.g*1.12?3:0; if(dry) ty=5; float part=aK.y,id=aK.x; float k=fract(aR.w*31.7+id*.37); float pop=al+sin(al*3.14)*.25; float h=ty==1?.92+.4*k:ty==2?.40+.22*k:ty==3?.34+.2*k:ty==4?.65+.5*k:.16+.22*aR.w; float keep=1.; if(part<.5) keep=(ty==1?step(id,1.5):ty==2||ty==3?step(id,3.5):ty==4?step(id,2.5):ty==5?step(id,2.5):1.); else keep=ty==0?step(fract(aR.z*13.),.16)*step(id,7.5):ty==5?0.:1.;
      float lh=part<.5?(ty==1?.75:ty==2?.55:1.)*h:h*(ty==0?.75:1.); vec3 p=vec3(position.x,position.y*lh,position.z); if(part>1.5){ vec3 ce=vec3(position.x,aK.z*lh,position.z); vec2 cc=vec2(cos((id-7.)*2.6+.8),sin((id-7.)*2.6+.8))*.14; float r=ty==1?.024:ty==2?.085:ty==3?.055:ty==4?.05:.032; float vy=(position.y-aK.z)*(ty==1?.34:ty==2?.12:ty==3?.16:ty==4?.12:.035); p=vec3(cc.x,aK.z*lh,cc.y)+vec3((position.x-cc.x)*2.*r,vy,(position.z-cc.y)*2.*r); }
      p*=keep*pop*sqrt(edge)*smoothstep(.9,2.6,length(vec3(q.x,groundY(q)+.3,q.y)-cameraPosition)); float ro=aR.z*6.28; p.xz=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*p.xz; vec3 w=vec3(q.x,groundY(q)-.02,q.y)+p*(.85+.4*aR.w); float up=p.y; float gu=.5+.5*sin(uTime*1.3+q.x*.35+q.y*.2)+.3*sin(uTime*2.9+q.x*.9); w.xz+=uWind.xy*uWind.z*gu*up*up*.45; for(int i=0;i<2;i++){ vec2 e=w.xz-uMe[i].xz; float l=length(e),f=smoothstep(.75,.15,l)*step(abs(w.y-uMe[i].y),1.2); w.xz+=e/(l+.01)*f*up*.75; w.y-=f*up*.55; }
      float sh=sunShadow(vec3(q.x,w.y+.1,q.y),vec3(0.,1.,0.)); float d=.50+.50*(1.-position.y)+.5*(1.-sh)+(k-.5)*.45; vec3 gc=vec3(.35,.57,.20); vec3 b=ty==0?c:ty==1?mix(c,vec3(.72,.62,.24),.45):ty==4?mix(c,vec3(.36,.36,.44),.4):mix(c,gc,.80); if(part>1.5) b=ty==0?(k>.5?vec3(.99,.93,.72):vec3(.97,.95,.96)):ty==1?vec3(.93,.70,.20):ty==4?vec3(.52,.34,.62):c; if(part>1.5) d=ty==0?.35:.62+.6*(1.-sh); vC=dry?vec3(.62,.61,.64):pw(b,d)*pw(uShade,(1.-sh)*.6)*vec3(.982,.968,.938); vKn=.015; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: 'precision highp float; in vec3 vC; in float vKn; out vec4 o; void main(){ o=vec4(vC,vKn); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; (R.root || R.scene).add(this.mesh);
  }
  update(cam, people = []) { const f = cam.getWorldDirection(this.f ||= V3()); f.y = 0; f.normalize(); this.u.uAt.value.copy(cam.position).addScaledVector(f, this.area * .36); for (let i = 0; i < 2; i++) { const p = people[i]; this.u.uMe.value[i].set(p ? p.x : 0, p ? p.y : -99, p ? p.z : 0, 0); } }
}
// ---- drops, dabs and puffs in the air: flat blots with a ragged edge that always face you. land(p) is called where one comes down
//   throw(x, y, z, vx, vy, vz, { c, s: size, life, g, puff: 0..1 soft and growing, land, dabs })
export class Drops {
  constructor(R, paint, n = 300) {
    const g = this.g = new THREE.InstancedBufferGeometry(), at = k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; this.A = at('aA'); this.B = at('aB'); this.C = at('aC'); this.P = Array.from({ length: n }, () => ({ l: 0 })); this.i = 0;
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...paint.u, uTime: R.U.uTime, uWind: R.U.uWind }, vertexShader: COMMON + `in vec4 aA,aB,aC; out vec2 vQ; out vec4 vC; flat out vec3 vK; void main(){ vQ=position.xy; vC=aC; vK=vec3(aB.y,aB.z,aB.w); vec4 v=viewMatrix*vec4(aA.xyz,1.); float c=cos(aB.x),s=sin(aB.x); v.xy+=mat2(c,s,-s,c)*(position.xy*vec2(1.,aB.w))*aA.w; gl_Position=projectionMatrix*v; }`,
      fragmentShader: COMMON + PAINT + `in vec2 vQ; in vec4 vC; flat in vec3 vK; out vec4 o; void main(){ vec4 n=texture(uNse,vQ*.11+vK.x*7.3); float r=length(vQ)+(n.a-.5)*.55*mix(.6,1.,vK.y)+(n.r-.5)*.18; float k=smoothstep(.86,.74,r); if(vK.y>.01){ float cut=(1.-vC.a)*1.05+(n.g-.5)*.5*(1.-vC.a); if(r+cut*.9>.80) discard; } else if(k<.5) discard; float rim=smoothstep(.45,.80,r); vec3 c=pw(vC.rgb,mix(.62+.55*rim,.42+.35*rim+(n.r-.5)*.2,vK.y)); if(vK.y>.01) c=mix(vec3(1.),c,.35+.65*smoothstep(.1,.75,r)); o=vec4(c*vec3(.982,.968,.938),vK.y>.01?.012:.5); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2; (R.root || R.scene).add(this.mesh);
  }
  throw(x, y, z, vx, vy, vz, o = {}) { const p = this.P[this.i = (this.i + 1) % this.P.length]; const c = o.c || [.3, .4, .7]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.l = p.L = o.life || 1.6; p.r = c[0]; p.gr = c[1]; p.b = c[2]; p.s = o.s || .05; p.g = o.g ?? 9; p.puff = o.puff || 0; p.a = random() * 6.3; p.va = o.spin ?? 0; p.q = random(); p.land = o.land || null; p.long = o.long || 1; p.drag = o.drag ?? (p.puff ? 1.1 : .15); return p; }
  burst(x, y, z, n, v, o = {}) { for (let i = 0; i < n; i++) { const a = random() * 6.28, u = v * (.4 + .8 * random()); this.throw(x, y, z, cos(a) * u + (o.vx || 0), (.4 + random()) * v * (o.up ?? 1.3), sin(a) * u + (o.vz || 0), { ...o, c: o.pick ? o.pick[floor(random() * o.pick.length)] : o.c, s: (o.s || .05) * (.5 + random()), life: (o.life || 1.3) * (.7 + .6 * random()) }); } }
  update(dt, height) {
    let n = 0; const { A, B, C } = this, a = A.array, b = B.array, c = C.array; for (const p of this.P) { if (p.l <= 0) continue; p.l -= dt; const k = exp(-dt * p.drag); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.va * dt; if (!p.puff && p.vy < 0 && height && p.y < height(p.x, p.z) + .03) { p.l = 0; p.land?.(p); continue; } const u = max(0, p.l / p.L), s = p.puff ? p.s * (.45 + 1.1 * (1 - u) ** .7) : p.s * min(1, u * 6), i = n * 4; a[i] = p.x; a[i + 1] = p.y; a[i + 2] = p.z; a[i + 3] = s; b[i] = p.a; b[i + 1] = p.q; b[i + 2] = p.puff; b[i + 3] = p.long; c[i] = p.r; c[i + 1] = p.gr; c[i + 2] = p.b; c[i + 3] = p.puff ? min(1, u * 1.6) * min(1, (1 - u) * 8) * p.puff : 1; n++; }
    A.needsUpdate = B.needsUpdate = C.needsUpdate = true; this.g.instanceCount = n; this.mesh.visible = n > 0;
  }
}
