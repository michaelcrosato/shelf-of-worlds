// Shader pieces that every world shares. Three lights can fall on a surface, each switched on by a define:
//   SUN   sun or moon with soft shadows, sky light with real occlusion, and light bounced off the ground
//   GRID  a 3D grid of coloured lamp light, worked out when the world loads (lightgrid.js)
//   LM / VLIT  light baked in Blender, in maps or on the corners of the mesh
import { ROOM_VERT, ROOM_FRAG, FACADE_FRAG, FACADE_MAIN } from './rooms.js';
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DArray; precision highp sampler2DShadow;
uniform float uTime; uniform vec4 uWind; // wind: direction x z, strength, gust
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float vn3(vec3 p){ float k=floor(p.y); vec2 o=vec2(37.,17.); return mix(vn(p.xz+o*k),vn(p.xz+o*(k+1.)),smoothstep(0.,1.,p.y-k)); }
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*vn(p); p=p*2.03+7.1; a*=.5; } return v; }
float lum(vec3 c){ return dot(c,vec3(.25,.6,.15)); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`;

// lamp light stored in a 3D grid: colour and the way it comes from
export const GRID = /* glsl */`
uniform sampler3D uVolR,uVolG,uVolB,uVolC; uniform vec3 uVolOrg,uVolInv; uniform float uWet; uniform sampler2D uRainH; uniform vec4 uRainB;
vec3 volUV(vec3 p){ return (p-uVolOrg)*uVolInv; }
vec3 volC(vec3 p){ return texture(uVolC,volUV(p)).rgb; }
vec3 volE(vec3 p, vec3 n){ vec3 u=volUV(p+n*.33); vec4 r=texture(uVolR,u),g=texture(uVolG,u),b=texture(uVolB,u);
  vec3 h=max(vec3(0),.5+.5*vec3(dot(n,r.yzw)/(r.x+1e-5),dot(n,g.yzw)/(g.x+1e-5),dot(n,b.yzw)/(b.x+1e-5)));
  return vec3(r.x,g.x,b.x)*h*h; }
vec3 volDir(vec3 p){ vec3 u=volUV(p); return texture(uVolR,u).yzw+texture(uVolG,u).yzw+texture(uVolB,u).yzw; }
float rainHt(vec2 q){ vec2 u=(q-uRainB.xy)/uRainB.zw; return textureLod(uRainH,vec2(u.x,1.-u.y),0.).r; }
float rainOpen(vec3 p){ float h=rainHt(p.xz); return smoothstep(h-.35,h-.08,p.y); }
`;

// sun, sky and bounce. uMap turns a place on the ground into 0..1 on the world's maps.
export const SUN = /* glsl */`
uniform vec3 uSunDir,uSunCol,uSkyUp,uSkySide,uSkyBack,uFill; uniform mat4 uShM0,uShM1,uShM2; uniform sampler2DShadow uSh0,uSh1,uSh2; uniform vec4 uShK;
uniform sampler3D uVis; uniform sampler2D uBounce,uGround; uniform vec4 uMap; uniform vec4 uCloudSh;
float pcf9(sampler2DShadow m, vec3 c, float size){ // a soft 5 by 5 filter in nine reads
  vec2 uv=c.xy*size,b=floor(uv+.5); float s=uv.x+.5-b.x,t=uv.y+.5-b.y; b=(b-.5)/size; float px=1./size;
  float uw0=4.-3.*s,uw2=1.+3.*s; vec3 u=vec3((3.-2.*s)/uw0-2.,(3.+s)/7.,s/uw2+2.)*px,uw=vec3(uw0,7.,uw2);
  float vw0=4.-3.*t,vw2=1.+3.*t; vec3 v=vec3((3.-2.*t)/vw0-2.,(3.+t)/7.,t/vw2+2.)*px,vw=vec3(vw0,7.,vw2); float r=0.;
  for(int j=0;j<3;j++) for(int i=0;i<3;i++) r+=uw[i]*vw[j]*texture(m,vec3(b+vec2(u[i],v[j]),c.z)); return r/144.; }
float pcf4(sampler2DShadow m, vec3 c, float size){ vec2 uv=c.xy*size,b=floor(uv+.5); float s=uv.x+.5-b.x,t=uv.y+.5-b.y; b=(b-.5)/size; float px=1./size;
  float uw0=3.-2.*s,uw1=1.+2.*s,vw0=3.-2.*t,vw1=1.+2.*t; vec2 u=vec2((2.-s)/uw0-1.,s/uw1+1.)*px,v=vec2((2.-t)/vw0-1.,t/vw1+1.)*px;
  return (uw0*vw0*texture(m,vec3(b+vec2(u.x,v.x),c.z))+uw1*vw0*texture(m,vec3(b+vec2(u.y,v.x),c.z))+uw0*vw1*texture(m,vec3(b+vec2(u.x,v.y),c.z))+uw1*vw1*texture(m,vec3(b+vec2(u.y,v.y),c.z)))/16.; }
#if defined(SOFTSUN)&&!defined(VERT)
// a shadow that is sharp where it starts and soft far from what throws it, as the real sun makes them. First: how far off is what stands in the light? Asked at a few places and, for each, at one distance:
// anything further off than d counts for d. Then that much blur, in SOFTSUN reads. o: the slope of the ground in the picture, so that a wide blur does not find the ground itself
uniform vec4 uShS; // dots of the map for a metre, depth for a metre, how soft a metre away, the widest (m)
float softSun(sampler2DShadow m, vec3 c, vec3 n, float size){
  float um=uShS.x; vec2 sl=clamp(-n.xy/min(n.z,-.12*uShS.y)*uShS.y*uShS.y/(um*um),-40.,40.); float far=0.,was=0.,b=1.4/size,mid=0.; if(n.z==0.) sl=vec2(0.);
  for(int i=0;i<9;i++){ float k=(float(i)+.5)/9.,d=.03*pow(700.,k),a=float(i)*2.39996,q=min(d*uShS.z,uShS.w)*um*sqrt(fract(float(i)*.618+.4)); vec2 u=vec2(cos(a),sin(a))*max(q,b); float t=texture(m,vec3(c.xy+u,c.z-d*uShS.y+min(0.,dot(sl,u)))); if(i==0) mid=t; far+=(1.-t)*(d-was); was=d; }
  // every dot reads the same pattern, so nothing speckles; it is never wider than its reads can fill without a gap. The outermost come first: when they and the middle are all in the sun, so is the rest
  float n0=float(SOFTSUN),w=clamp(far*uShS.z*um,1.9/size,min(uShS.w*um,1.6*sqrt(n0)/size)),r=0.; for(int i=0;i<SOFTSUN;i++){ float a=float(i)*2.39996; vec2 u=vec2(cos(a),sin(a))*w*sqrt((n0-float(i)-.5)/n0); r+=texture(m,vec3(c.xy+u,c.z+clamp(dot(sl,u),-.02,.02)-.00006)); if(i==5&&r>5.98&&mid>.98&&far<.02) return 1.; } return r/n0; }
#endif
float edge(vec2 p){ vec2 e=abs(p-.5); return smoothstep(.5,.44,max(e.x,e.y)); }
float cloudShade(vec3 p){ if(uCloudSh.w<=0.) return 1.; vec2 q=(p.xz-uSunDir.xz/max(uSunDir.y,.2)*p.y)*uCloudSh.z+uCloudSh.xy*uTime; return 1.-uCloudSh.w*smoothstep(.46,.66,fbm(q)); }
float sunShadow(vec3 p, vec3 n){
  float g=1.-clamp(dot(n,uSunDir),0.,1.); vec3 a=(uShM0*vec4(p+n*uShK.w*(.4+g)*.6,1.)).xyz; float k=edge(a.xy)*step(a.z,1.); float s=1.;
  if(k<1.){ vec3 b=(uShM1*vec4(p+n*uShK.w*(.5+g)*2.2,1.)).xyz; s=mix(1.,pcf4(uSh1,b,uShK.y),edge(b.xy)*step(b.z,1.)); }
  if(k>0.) s=mix(s,
  #ifdef SOFT4
    pcf4(uSh0,a,uShK.x)
  #elif defined(SOFTSUN)&&!defined(VERT)
    softSun(uSh0,a,mat3(uShM0)*n,uShK.x)
  #else
    pcf9(uSh0,a,uShK.x)
  #endif
  ,k);
  vec3 c=(uShM2*vec4(p+n*.02,1.)).xyz; float e=edge(c.xy)*step(c.z,1.); if(e>0.) s*=mix(1.,pcf4(uSh2,c,uShK.z),e);
  return s*cloudShade(p); }
vec2 mapUV(vec2 q){ return (q-uMap.xy)*uMap.zw; }
float groundY(vec2 q){ return textureLod(uGround,mapUV(q),0.).r; }
// how much sky is open from here, and which way: xyz the open side, w how much
vec4 skyVis(vec3 p, float rel){ vec4 v=textureLod(uVis,vec3(mapUV(p.xz),log(1.+max(rel,0.)*4.)/5.3),0.); return vec4(v.xyz*2.-1.,v.w); }
vec3 skyLight(vec3 n, vec4 v){ float f=max(0.,.5*v.w+dot(n,v.xyz)); vec3 d=normalize(n+v.xyz*1.6+vec3(0.,.2,0.)); float s=dot(normalize(d.xz+1e-4),normalize(uSunDir.xz+1e-4))*length(d.xz);
  vec3 c=mix(mix(uSkyBack,uSkySide,.5+.5*s),uSkyUp,clamp(d.y,0.,1.)); return c*f; }
vec3 bounce(vec3 p, vec3 n, float rel){ float l=2.2+clamp(log2(1.+max(rel,0.)),0.,4.); return textureLod(uBounce,mapUV(p.xz+n.xz*min(1.+rel,8.)),l).rgb*(.5-.5*n.y*.9); }
`;

// undo the packing in geo.js
export const DECODE = 'vCol=vec4(aCol.rgb*aCol.rgb*2.,aCol.a); vLayer=floor(aFx.x*255.+.5); vFx=vec3(aFx.y*aFx.y*16.,aFx.z*2.-1.,aFx.w);';

// ---- grass that is never one green: broad patches, dry ground, clover, mown stripes, and daisies near you. k is the painted map: r thick, g tall, b dry, a mown
export const LAWN = /* glsl */`
vec3 lawn(vec2 p, vec4 k){ float a=vn(p*.085+3.),b=vn(p*.41),c=vn(p*2.3+9.); vec3 g=mix(vec3(.042,.106,.030),vec3(.084,.158,.050),clamp(a*.75+b*.45-.10,0.,1.)); g=mix(g,vec3(.170,.155,.068),clamp(k.b*1.25+(b-.5)*.30,0.,.85)); g=mix(g,vec3(.036,.096,.034),smoothstep(.60,.70,vn(p*.21+17.)*.72+c*.30)*.75*(1.-k.a)); g*=.86+.28*c; g*=mix(1.,.80+.46*smoothstep(-.10,.10,sin(dot(p,vec2(.829,.559))*1.75)),k.a); return g; }
vec3 daisies(vec2 p, vec3 g, vec4 k, float d, vec3 n){ if(d>26.||k.r<.3) return g; float pt=smoothstep(.54,.66,vn(p*.33+31.)); if(pt<=0.) return g; vec2 q=p*5.2,i=floor(q); vec2 h=h22(i); float on=step(h.y*.99,.30*pt)*(1.-k.a*.8); vec2 f=fract(q)-.25-.5*h22(i+7.3); float r=length(f)*(1.05+.25*sin(atan(f.y,f.x)*7.)); float e=.02+d*.006; float kf=on*smoothstep(26.,10.,d); g=mix(g,vec3(.86,.85,.78),smoothstep(.115+e,.115-e,r)*kf); return mix(g,vec3(.75,.50,.06),smoothstep(.040+e,.040-e,r)*kf); }
`;
// ---- the surface shader
// defines: SUN GRID LM VLIT | CROWD (people posed from a texture) SKIN | SWAY (wind) | CUT (cut-out leaves) LEAF (light through) | GLASS
//          ROOMS (windows with rooms behind, rooms.js) FACADE (far walls with rows of windows) LAWN (grass that varies, foliage.js) FLEET (cars: paint, brake lights and driver for each) FOLK (far people)
//          TINT (each copy its own colour) SNOW (settles on top faces) SPARK (snow that glints) TERRAIN (blends four surfaces by a painted map)
export const SURF_VERT = /* glsl */`
in vec4 aCol,aFx; out vec3 vP,vN; out vec2 vUv; out vec4 vCol; flat out float vLayer; out vec3 vFx; out float vRel;
#ifdef SKIN
#include <common>
#include <skinning_pars_vertex>
#endif
#ifdef LM
in vec2 uv1; out vec2 vUv1;
#endif
#ifdef VLIT
in vec3 aLit,aLitF; out vec3 vLit,vLitF;
#endif
#ifdef CROWD
in vec4 aBone,aWeight; in float aRow; uniform highp sampler2D uPose; in float aPart; flat out float vThin;
#endif
#if defined(TINT)
in vec4 iTint;
#endif
#ifdef ROOMS
flat out vec4 vRm,vRn;
#endif
#ifdef FLEET
in vec4 iTint;
#endif
#if defined(POOL)&&defined(ROOMS)
uniform sampler3D uVolC; uniform vec3 uVolOrg,uVolInv; uniform vec4 uPool;
#endif
#ifdef FOLK
in vec4 iA,iB,iC; // top and step of the walk | legs and stride, over a half: bare shins | hair and skin
#endif
#ifdef SWAY
uniform vec4 uSway; // bend of the whole, flutter, height it starts at, 1/height
vec3 sway(vec3 w, vec3 o, float k, float fl){ float t=uTime; float g=.55+.45*sin(t*.7+o.x*.13+o.z*.11)+.35*sin(t*1.9+o.x*.31-o.z*.17); vec2 d=uWind.xy*uWind.z*g; w.xz+=d*k*uSway.x; w.y-=dot(d,d)*k*k*uSway.x*.3; w+=vec3(sin(t*5.1+w.x*3.7+w.y*2.),.6*sin(t*6.3+w.z*4.1),cos(t*4.7+w.z*3.1+w.y))*uSway.y*fl*(.35+uWind.z*g); return w; }
#endif
#ifdef WAG
uniform vec4 uWag; // wing beat height, beats a second x 6.28, tail swing, waves along the body
#endif
void main(){
  vec3 p=position,n=normal; ${DECODE} vUv=uv;
  #ifdef ROOMS
  ${ROOM_VERT}
  #endif
  #ifdef FLEET
  { float s=floor(iTint.a*255.+.5),b=step(128.,s); s-=b*128.; int k=int(aFx.w*255.+.5); if(k==5) vCol.rgb*=iTint.rgb*iTint.rgb*2.; else if(k==10) vFx.x*=mix(.05,1.,b); if(vLayer>199.) vRm.w=s/127.; }
  #endif
  #ifdef FOLK
  { int part=int(aCol.r*255./25.+.5); float g=aCol.g*4.,st=iB.a*2.,bare=step(1.,st); st-=bare; float a=iA.a*6.2832,sw=sin(a)*st; vec3 sk=mix(vec3(.80,.50,.36),vec3(.24,.13,.085),iC.a); vCol.rgb=part==0?sk:part==1?iA.rgb*iA.rgb*2.:part==2?iB.rgb*iB.rgb*2.:part==3?iC.rgb*iC.rgb*2.:part==5?(bare>.5?sk:iB.rgb*iB.rgb*2.):vec3(.10,.08,.07);
    if(g>.6&&g<2.4){ float q=.90-p.y,r=(g<1.5?1.:-1.)*sw*.62; p.z+=q*sin(r); p.y+=q*(1.-cos(r)); } else if(g>2.4){ float q=1.32-p.y,r=(g<3.5?-1.:1.)*sw*.55; p.z+=q*sin(r); p.y+=q*(1.-cos(r)); } p.y+=abs(cos(a))*.03*st; }
  #endif
  #if defined(WAG)&&defined(USE_INSTANCING)
  { float ph=fract(sin(dot(vec2(float(gl_InstanceID),7.1),vec2(12.989,78.23)))*43758.5)*6.28; float a=uTime*uWag.y*(.85+.3*fract(ph))+ph; p.y+=abs(p.x)*uWag.x*sin(a-abs(p.x)*1.2); p.x+=uWag.z*sin(a+p.z*uWag.w)*smoothstep(.15,-1.,p.z); }
  #endif
  #ifdef SKIN
    vec3 transformed=p,objectNormal=n;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    p=transformed; n=objectNormal;
  #endif
  #ifdef CROWD
    int row=int(aRow+.5); mat4 B=mat4(0.); vec4 wt=aWeight/max(dot(aWeight,vec4(1.)),1e-3); for(int i=0;i<4;i++){ float w=wt[i]; if(w<=0.) continue; int x=int(aBone[i]*255.+.5)*3; vec4 a=texelFetch(uPose,ivec2(x,row),0),b=texelFetch(uPose,ivec2(x+1,row),0),c=texelFetch(uPose,ivec2(x+2,row),0); B+=w*mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }
    p=(B*vec4(p,1.)).xyz; n=mat3(B)*n; if(aPart>.5){ vec4 q=texelFetch(uPose,ivec2(63+int(aPart+.5),row),0); vCol.rgb*=q.rgb; vFx.x+=q.a; }
    vec4 w=vec4(p,1.); vN=n; vThin=texelFetch(uPose,ivec2(63,row),0).x;
  #else
    mat4 M=modelMatrix;
    #ifdef USE_INSTANCING
      M=modelMatrix*instanceMatrix;
    #endif
    vec4 w=M*vec4(p,1.); vN=mat3(M)*n;
    #ifdef SWAY
      w.xyz=sway(w.xyz,M[3].xyz,max(0.,(p.y-uSway.z)*uSway.w),aCol.a);
    #endif
  #endif
  #ifdef TINT
    vCol.rgb*=iTint.rgb*iTint.rgb*2.; vFx.x*=iTint.a*2.;
  #endif
  #if defined(FINE)&&defined(PEOPLE)
  if(abs(vFx.z)<.03){ int k=int(aPart+.5); vFx.z=k==1?-.25:k==5?-.40:k==6||k==8||k==9||k==10?0.:-.12; } // what it is made of, for the light: skin, hair, cloth
  #endif
  vP=w.xyz; vRel=vP.y;
  #ifdef SUN
    vRel=vP.y-groundY(vP.xz);
  #endif
  #if defined(POOL)&&defined(ROOMS)
  vRn.x*=max(uPool.w,texture(uVolC,(vP+normalize(vN+1e-5)*.6-uVolOrg)*uVolInv).a);
  #endif
  #ifdef LM
  vUv1=uv1;
  #endif
  #ifdef VLIT
  vLit=aLit; vLitF=aLitF;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

export const SURF_FRAG = /* glsl */`
in vec3 vP,vN; in vec2 vUv; in vec4 vCol; flat in float vLayer; in vec3 vFx; in float vRel; out vec4 outC;
#ifdef CROWD
flat in float vThin; // somebody who stands between you and the camera is drawn as a fine screen of dots
#endif
uniform sampler2DArray uAlb,uNrm; uniform samplerCube uEnv; uniform float uEnvOn,uGain,uBump,uRim,uFin; uniform vec3 uTint; uniform vec4 uBoxA,uBoxB; uniform vec3 uBoxC;
#ifdef CUT
uniform sampler2D uLeaf;
#endif
#ifdef LM
in vec2 vUv1; uniform sampler2D uLM,uLMF; uniform float uLMRange;
#endif
#ifdef VLIT
in vec3 vLit,vLitF;
#endif
#ifdef TERRAIN
uniform sampler2D uSplat; uniform vec4 uTile; uniform vec4 uLays;
#ifdef SPLATON
uniform vec4 uSplatOn; // a painted map of its own, for ground beyond the world's map
#endif
#endif
#ifdef SNOW
uniform float uSnow;
#endif
#ifndef GRID
uniform float uWet;
#endif
#ifdef LAWN
uniform sampler2D uMask; ${LAWN}
#endif
#ifdef ROOMS
${ROOM_FRAG}
#endif
#ifdef FACADE
${FACADE_FRAG}
#endif
#if defined(FINE)&&defined(PEOPLE)
// what light does on people beyond a plain surface. Cloth has a nap that catches it at the edges. Skin lets it in: the line between light and shade is soft and red. Hair shines in a band across its strands, once clear and once in its own colour
// k: which of them, l: where the light comes from, c: how much of it falls here, t: the same where the surface has just turned away, e: the soft light around
vec3 madeOf(float k, vec3 alb, vec3 n, vec3 v, vec3 l, vec3 c, vec3 t, vec3 e){ float nl=dot(n,l),g=1.-clamp(dot(n,v),0.,1.);
  if(k>-.18) return (mix(vec3(lum(alb)),alb,.75)*.9+.034)*g*g*g*(e*1.25+c*clamp(nl*.5+.5,0.,1.)*.35);
  if(k>-.33){ float w=clamp((nl+.42)/1.42,0.,1.),b=max(w*w-max(nl,0.)*.72,0.); return alb*(t*b*vec3(.80,.20,.09)+c*pow(clamp(dot(-v,l),0.,1.),3.)*g*vec3(.55,.12,.05)+e*g*g*vec3(.30,.14,.10)); }
  float q=(h21(vec2(floor(vUv.x*31.),3.))-.5)*.20; vec3 T=normalize(vec3(0.,1.,0.)-n*n.y+vec3(1e-3)),h=normalize(l+v),u=normalize(v+vec3(0.,1.4,0.)); float a=dot(normalize(T+n*(q-.10)),h),b=dot(normalize(T+n*(q+.16)),h),d=dot(normalize(T+n*q),u);
  return (c*clamp(nl*.6+.4,0.,1.)*(vec3(.10)*pow(max(1.-a*a,0.),70.)+(alb*.9+.01)*pow(max(1.-b*b,0.),18.))+e*(alb*.8+.012)*pow(max(1.-d*d,0.),14.)); }
#endif
vec3 boxed(vec3 p, vec3 r){ if(uBoxA.w<.5) return r; r+=vec3(lessThan(abs(r),vec3(1e-3)))*2e-3; vec3 a=(uBoxA.xyz-p)/r,b=(uBoxB.xyz-p)/r; vec3 m=max(a,b); float t=min(min(m.x,m.y),m.z); return p+r*max(t,.01)-uBoxC; }
void main(){
  #ifdef CROWD
  if(vThin>.01){ ivec2 q=ivec2(gl_FragCoord.xy)&3; int k=((q.x^q.y)&1)*8+(q.y&1)*4+(((q.x^q.y)>>1)&1)*2+((q.y>>1)&1); if((float(k)+.5)/16.<vThin) discard; }
  #endif
  float nl=length(vN); vec3 N=nl>1e-4?vN/nl:vec3(0.,1.,0.);
  #ifndef LEAF
  if(!gl_FrontFacing) N=-N;
  #endif
  vec3 V=normalize(cameraPosition-vP); vec3 alb; float rough,metal,cover=1.; vec3 Nb=N;
  #if defined(ROOMS)||defined(FACADE)
  vec2 fwQ=fwidth(vUv);
  #endif
  #ifdef CUT
    vec4 lf=texture(uLeaf,vUv); cover=lf.a; 
    #ifdef MSAA
    cover=clamp((cover-.42)/max(fwidth(cover),1e-3)+.5,0.,1.); if(cover<.02) discard;
    #else
    if(cover<.42) discard; cover=1.;
    #endif
    alb=lf.rgb*lf.rgb*vCol.rgb*uTint; rough=clamp(.62+vFx.y,.05,1.); metal=0.;
  #else
  #ifdef TERRAIN
    #ifdef SPLATON
    vec4 sp=texture(uSplat,(vP.xz-uSplatOn.xy)*uSplatOn.zw);
    #else
    vec4 sp=texture(uSplat,mapUV(vP.xz));
    #endif
    sp/=max(1e-3,dot(sp,vec4(1.))); vec4 A=vec4(0.),T=vec4(0.); float mx=0.; vec4 hh; vec4 Aa[4],Ta[4];
    for(int i=0;i<4;i++){ if(sp[i]<.004){ hh[i]=-1.; continue; } vec2 q=vP.xz*uTile[i]; Aa[i]=texture(uAlb,vec3(q,uLays[i])); Ta[i]=texture(uNrm,vec3(q,uLays[i]));
    #ifdef STEEP
      if(i==STEEP){ float sd=smoothstep(.88,.70,N.y); if(sd>0.){ vec2 w=pow(abs(N.xz)+1e-3,vec2(5.)); w/=w.x+w.y; vec2 k=vec2(1.,.8)*uTile[i]; vec4 a=vec4(0.),t=vec4(0.); if(w.x>.04){ a+=texture(uAlb,vec3(vP.zy*k,uLays[i]))*w.x; t+=texture(uNrm,vec3(vP.zy*k,uLays[i]))*w.x; } if(w.y>.04){ a+=texture(uAlb,vec3(vP.xy*k,uLays[i]))*w.y; t+=texture(uNrm,vec3(vP.xy*k,uLays[i]))*w.y; } Aa[i]=mix(Aa[i],a/dot(w,step(.04,w)),sd); Ta[i]=mix(Ta[i],t/dot(w,step(.04,w)),sd); } }
    #endif
      hh[i]=sp[i]+Aa[i].a*.45; mx=max(mx,hh[i]); }
    #ifdef LAWN
    { vec4 lk=texture(uMask,mapUV(vP.xz)); float dt=length(cameraPosition-vP); vec3 g=lawn(vP.xz,lk)*(.80+3.2*Aa[0].g*Aa[0].g); g*=mix(.78,1.,smoothstep(4.,16.,dt)); g=daisies(vP.xz,g,lk,dt,N); Aa[0].rgb=sqrt(max(g,0.)); }
    #endif
    float ws=0.; for(int i=0;i<4;i++){ float w=max(0.,hh[i]-mx+.18); if(w<=0.) continue; A+=Aa[i]*w; T+=Ta[i]*w; ws+=w; } A/=ws; T/=ws;
    float mac=vn(vP.xz*.09)*.6+vn(vP.xz*.37+5.)*.4; A.rgb*=.86+.28*mac;
  #else
    vec4 A=texture(uAlb,vec3(vUv,vLayer)),T=texture(uNrm,vec3(vUv,vLayer));
  #endif
    alb=A.rgb*A.rgb*vCol.rgb*uTint; rough=clamp(T.b+vFx.y,.05,1.); metal=clamp(T.a*step(.004,T.a)+vFx.z,0.,1.);
    #ifdef TIDE
    { // stone beside the sea: beds that show on its sides, a pale band of barnacles, weed under it, and all of it wet
      #ifdef TERRAIN
      float rk=smoothstep(.25,.6,sp.y);
      #else
      float rk=step(abs(vLayer-TIDE),.5);
      #endif
      if(rk>0.){ float n1=vn(vP.xz*.8+vP.y*.3),n2=vn(vP.xz*5.+vP.y*7.),y=vP.y+.7*(n1-.5),side=smoothstep(.92,.55,abs(N.y)); float bd=vn(vec2(y*2.3+3.,dot(vP.xz,vec2(.05,.04)))),b2=vn(vec2(y*7.7,dot(vP.xz,vec2(.11,-.09)))); alb*=mix(1.,.62+.62*bd+.22*b2,side*rk); float wt=smoothstep(1.05,.45,y)*rk,wd=smoothstep(.62,.18,y+.35*(n2-.5))*rk,br=smoothstep(.40,.60,y)*smoothstep(1.15,.80,y)*smoothstep(.50,.68,vn(vP.xz*17.+vP.y*23.)*.7+n1*.4)*rk; alb*=1.-.42*wt; alb=mix(alb,vec3(.70,.67,.58)*.62,br*.75); alb=mix(alb,mix(vec3(.050,.062,.016),vec3(.12,.115,.030),n2),wd*.88); rough=mix(rough,.30+.2*n2,max(wt*.7,wd)); } }
    #endif
    #ifdef POOL
    { float h=vP.y-uPool.x+.22*(vn(vec2(vP.x+vP.z,vP.y)*1.3)-.5),w=smoothstep(uPool.z,uPool.z*.35,h),g=smoothstep(uPool.z*.55,.02,h)*step(-.4,h); alb*=1.-.55*w; alb=mix(alb,vec3(.020,.034,.012)*(.6+.8*vn(vP.xz*9.+vP.y*13.)),g*.8*(1.-metal)); rough=mix(rough,.24,w*.8); }
    #endif
    // bumps, without tangents stored in the mesh
    vec2 q0=vUv; 
  #ifdef TERRAIN
    vec2 nm=(T.rg*2.-1.)*uBump;
    #ifdef LAWN
    nm*=1.-.55*sp.x;
    #endif
    Nb=normalize(N+vec3(nm.x,0.,nm.y)-N*0.);
  #else
    vec3 dpx=dFdx(vP),dpy=dFdy(vP); vec2 dux=dFdx(vUv),duy=dFdy(vUv); vec3 c2=cross(dpy,N),c1=cross(N,dpx); vec3 TT=c2*dux.x+c1*duy.x,BB=c2*dux.y+c1*duy.y; float im=1./sqrt(max(max(dot(TT,TT),dot(BB,BB)),1e-12));
    vec2 nm=(T.rg*2.-1.)*uBump; Nb=normalize(TT*im*nm.x+BB*im*nm.y+N);
  #endif
  #endif
  #ifdef FACADE
  ${FACADE_MAIN}
  #endif
  #ifdef ROOMS
    bool pane=vLayer>199.; if(pane){ alb=vec3(.5); rough=.05; metal=0.; Nb=normalize(N+(h33(vec3(vRm.w*91.,vRm.w*57.,vRm.x))-.5)*.030); }
  #endif
  #ifdef SNOW
    float sn=uSnow*smoothstep(.42,.72,N.y+(vn(vP.xz*3.)-.5)*.35+(vn(vP.xz*11.)-.5)*.15)*vCol.a; alb=mix(alb,vec3(.80,.86,.95),sn); rough=mix(rough,.75,sn); metal*=1.-sn; Nb=normalize(mix(Nb,N,sn*.7));
  #endif
  #if defined(GRID)||defined(SUN)
    float open=0.; if(uWet>0.){
    #ifdef SUN
    open=smoothstep(.16,.48,skyVis(vP+N*.2,vRel+.2).w)*uWet;
    #else
    open=rainOpen(vP+N*.12)*uWet;
    #endif
    float up=clamp(N.y,0.,1.); float wet=open*mix(.55+.45*vn(vec2(vP.x+vP.z,vP.y*.35)*vec2(5.,1.)),1.,up); alb*=mix(1.,.62,wet*(1.-metal)); rough=mix(rough,rough*.42,wet); Nb=normalize(mix(Nb,N,wet*.45*up));
    // under an open sky the water also stands in shallow puddles on what is flat and hard
    #if defined(SUN)&&!defined(LEAF)&&!defined(CROWD)
    float pd=smoothstep(.50,.62,vn(vP.xz*.38+3.7)*.62+vn(vP.xz*1.4)*.38)*smoothstep(.955,.992,N.y)*open;
    #ifdef TERRAIN
    pd*=clamp(1.-sp.x*1.6,0.,1.);
    #endif
    alb*=1.-.45*pd; rough=mix(rough,.04,pd); Nb=normalize(mix(Nb,N,pd*.94));
    #endif
    }
  #endif
  #ifdef SPARK
  float spS=0.;
  #endif
  #ifdef FINE
  // where the surface turns within one dot its shine is spread out, or it would flicker as you move
  { vec3 dx=dFdx(Nb),dy=dFdy(Nb); float a=rough*rough; rough=max(rough,pow(min(a*a+min((dot(dx,dx)+dot(dy,dy))*.45,.20),1.),.25)); }
  #endif
  vec3 F0=mix(vec3(.04),alb,metal); float nv=clamp(dot(Nb,V),0.,1.); vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.); vec3 dif=alb*(1.-metal),col=vec3(0.); float occ=1.,amb=0.; vec3 R=reflect(-V,Nb);
  #ifdef SUN
  {
    vec4 vis=skyVis(vP+N*.35,vRel+N.y*.35);
    float ndl=dot(Nb,uSunDir); float s=0.;
    #ifdef LEAF
      s=sunShadow(vP,vec3(0.)); float wrap=clamp(ndl*.6+.4,0.,1.); float thru=pow(clamp(dot(-V,uSunDir),0.,1.),3.); vec3 tr=alb*vec3(1.25,1.35,.35); col+=uSunCol*s*(dif*wrap*.75+tr*(.22*clamp(.5-ndl*.5,0.,1.)+.95*thru)*vCol.a); 
    #else
      if(ndl>0.||vFx.z<-.5) s=sunShadow(vP,N)*smoothstep(-.02,.12,dot(N,uSunDir)); vec3 H=normalize(uSunDir+V); float a2=rough*rough; a2=max(a2*a2,2e-3); float nh=clamp(dot(Nb,H),0.,1.); float D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.)); float vh=clamp(dot(V,H),0.,1.); vec3 Fs=F0+(1.-F0)*pow(1.-vh,5.); float k=rough*.5+.1; float G=1./((nv*(1.-k)+k)*(max(ndl,0.)*(1.-k)+k)*4.);
      col+=uSunCol*s*max(ndl,0.)*(dif+Fs*min(D*G,40.));
    #endif
    #if defined(SPARK)&&!defined(LEAF)
    spS=s;
    #endif
    vec3 e=skyLight(Nb,vis)+bounce(vP,Nb,vRel)+uFill*(1.-vis.w)*(.7+.3*Nb.y); e*=vCol.a; col+=dif*e; amb=lum(dif*e);
    #ifdef LEAF
    col+=dif*skyLight(-Nb,vis)*.35*vCol.a;
    #endif
    #if defined(FINE)&&defined(PEOPLE)
    if(vFx.z<-.05&&vFx.z>-.5) col+=madeOf(vFx.z,alb,Nb,V,uSunDir,uSunCol*s,ndl<.02&&vFx.z<-.18&&vFx.z>-.33&&ndl>-.5?uSunCol*sunShadow(vP+uSunDir*.05,vec3(0.)):uSunCol*s,e);
    #endif
    float so=clamp(.5*vis.w+dot(R,vis.xyz)+.12,0.,1.); occ=so*vCol.a;
  }
  #endif
  #if defined(GRID)||defined(LM)||defined(VLIT)
  {
    vec3 e;
    #ifdef LM
      e=texture(uLM,vUv1).rgb; e=e*e*uLMRange; vec3 ef=texture(uLMF,vUv1).rgb; e+=ef*ef*uLMRange*uFin;
    #elif defined(VLIT)
      e=vLit+vLitF*uFin;
    #else
      e=volE(vP,Nb);
    #endif
    vec3 ld=volDir(vP+N*.33); float ll=length(ld); ld/=ll+1e-4;
    #if defined(LM)||defined(VLIT)
      e*=clamp(1.+(dot(Nb,ld)-dot(N,ld))*1.1,.25,2.2); // let the bumps catch light that the map stores flat
    #endif
    #ifdef POOL
    { vec3 wy=ld*lum(e); vec3 more=poolLight(vP,Nb,wy); float h=vP.y-uPool.x; if(uPool.y>0.&&h>0.&&h<4.2){ float up=clamp(.75-N.y,0.,1.)*(1.-h/4.2); more+=(volC(vec3(vP.x,uPool.x+.5,vP.z)+vec3(N.x,0.,N.z)*.9)+poolLight(vec3(vP.x+N.x,uPool.x,vP.z+N.z),vec3(0.,1.,0.),wy)*.5)*nets(vP.xz*.9+N.xz*h*.8+vP.y*vec2(.5,.37))*up*uPool.y; } e+=more; ld=wy/(length(wy)+1e-4); }
    #endif
    e*=vCol.a; vec3 H=normalize(ld+V); float a2=rough*rough; a2*=a2; float nh=clamp(dot(Nb,H),0.,1.); float D=a2/(3.14*pow(nh*nh*(a2-1.)+1.,2.)+1e-4);
    col+=dif*e+F*e*min(D,12.)*.16*clamp(dot(Nb,ld)*2.,0.,1.); 
    #ifndef SUN
    occ=clamp(lum(e)*2.2,.06,1.)*vCol.a;
    #else
    occ=max(occ,clamp(lum(e),0.,1.)*vCol.a*.5);
    #endif
    col+=pow(1.-nv,3.)*uRim*volC(vP+vec3(0.,.3,0.))*(.25+alb); amb+=lum(dif*e);
    #if defined(FINE)&&defined(PEOPLE)
    if(vFx.z<-.05&&vFx.z>-.5) col+=madeOf(vFx.z,alb,Nb,V,ld,e*1.2,e*1.2,volC(vP+N*.45)*vCol.a*1.5/(1.+2.5*lum(volC(vP+N*.45))));
    #endif
  }
  #endif
  // SPARK: crystals in snow that wink as you move. The cells grow with distance, so a glint stays about a pixel wide
  #ifdef SPARK
  { float dd=length(cameraPosition-vP),g=exp2(floor(log2(max(dd,1.6)*.0065))); vec2 q=vP.xz/g; vec3 r=h33(vec3(floor(q),g*97.)); float pt=smoothstep(.42,.10,length(fract(q)-.3-.4*r.xy)); vec3 rn=normalize(r*2.-1.+vec3(0.,.8,0.)); float k=smoothstep(.2,.7,N.y)*smoothstep(60.,14.,dd);
    #ifdef TERRAIN
    k*=clamp(sp.x+sp.y*.45,0.,1.);
    #elif defined(SNOW)
    k*=sn;
    #endif
    vec3 gl=vec3(0.);
    #ifdef SUN
    gl+=uSunCol*spS*pow(max(0.,dot(rn,normalize(uSunDir+V))),260.)*22.;
    #endif
    #ifdef GRID
    { vec3 l=volDir(vP+N*.33); gl+=volC(vP+N*.2)*pow(max(0.,dot(rn,normalize(l/(length(l)+1e-4)+V))),260.)*9.; }
    #endif
    col+=gl*pt*k; }
  #endif
  vec3 env=textureLod(uEnv,boxed(vP,R),rough*6.5).rgb*uEnvOn;
  #ifdef GLASS
    float fr=.05+.95*pow(1.-nv,5.); vec3 inn=vCol.rgb*.02; col=col*.12+env*max(fr,.16)*occ*1.1;
  #elif defined(ROOMS)
    if(pane){ vec3 Nh=normalize(vec3(N.x,1e-4,N.z)),T=normalize(cross(vec3(0.,1.,0.),Nh)),d=-V,fc; float fb,fr=.045+.955*pow(1.-nv,5.); vec3 dl=vec3(dot(d,T),d.y,max(-dot(d,Nh),.03)); vec3 in_=roomIn(vUv-dl.xy/dl.z*vUv.y*max(N.y,0.)/max(length(N.xz),.2),dl,amb*2.,col*2.,d,fwQ,fc,fb); col=mix(in_*(1.-fr)*.94+env*fr*max(occ,.35),fc,fb); }
    else col+=F*env*occ*1.15;
  #else
    #ifdef FACADE
    F=max(F,vec3(.13*facW));
    #endif
    col+=F*env*occ*1.15;
  #endif
  #ifdef CUT
  col+=alb*vFx.x;
  #else
  #ifdef POOL
  col+=vCol.rgb*A.rgb*vFx.x*(vCol.a>.02?powerAt(vP+N*.5):1.); // what glows, while there is power. a: 0 burns by itself
  #else
  col+=vCol.rgb*A.rgb*vFx.x;
  #endif
  #endif
  // alpha carries how much of the light here is soft, so the corner shading in post darkens only that
  outC=vec4(clamp(col*uGain,vec3(0.),vec3(40.)),
  #ifdef MSAA
  cover
  #else
  clamp(amb/max(lum(col),1e-3),0.,1.)
  #endif
  );
}`;

// what throws shadows: the same shapes with nothing but depth
export const DEPTH_FRAG = /* glsl */`precision highp float; in vec2 vUv; out vec4 o;
#ifdef CUT
uniform sampler2D uLeaf;
#endif
void main(){
#ifdef CUT
if(texture(uLeaf,vUv).a<.35) discard;
#endif
o=vec4(1.); }`;
