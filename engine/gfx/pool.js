// Dark water between walls, at night. Three pieces that belong together:
//   1. what a surface needs near such water (W.mat({ pool: 1 }), in worlds lit by a lamp grid): the wet foot of every wall, nets of light that the water throws up under bridges and on walls,
//      a lamp that turns with your eyes, a line of light that passes (a train), and current that can fail street by street: whatever glows asks the fourth channel of the lamp grid whether it has power.
//      What burns by itself (candles, coals) is set with a: 0 and goes on burning
//   2. Ripples: real waves in a square of water round the player, worked out on the card. They spread from the hull, run into walls and come back
//   3. blackWater: the water itself. What stands over it hangs in it, drawn out and trembling
//   poolOf(R) gives the uniforms: P.lamp(pos, dir, colour, strength), P.ray(a, b, colour, strength), P.set({ y, nets, foot })
import * as THREE from 'three';
import { COMMON, GRID } from './glsl.js';
const V4 = () => ({ value: new THREE.Vector4() }), V3 = () => ({ value: new THREE.Vector3() });
const NAMES = ['uPool', 'uLampP', 'uLampD', 'uLampC', 'uRayA', 'uRayB', 'uRayC'];
export function poolOf(R) {
  const U = R.U; if (U.uPool) return U.pool; U.uPool = V4(); U.uLampP = V4(); U.uLampD = V4(); U.uLampC = V3(); U.uRayA = V4(); U.uRayB = V4(); U.uRayC = V3();
  return U.pool = {
    // y: where the water stands, nets: how strong the light from below, foot: how high the wet goes, sure: 1 where there is always power (the grid says nothing about it)
    set(y, nets, foot, sure = 0) { U.uPool.value.set(y, nets, foot, sure); },
    // tight: the cosine at the edge of the beam
    lamp(p, d, c, k, tight = .72) { U.uLampP.value.set(p.x, p.y, p.z, k); U.uLampD.value.set(d.x, d.y, d.z, tight); U.uLampC.value.set(c[0], c[1], c[2]); },
    ray(a, b, c, k) { U.uRayA.value.set(a[0], a[1], a[2], k); U.uRayB.value.set(b[0], b[1], b[2], 0); U.uRayC.value.set(c[0], c[1], c[2]); },
    off() { U.uLampP.value.w = U.uRayA.value.w = 0; }
  };
}
export const poolUse = (R, d, u) => { poolOf(R); d.POOL = 1; for (const k of NAMES) u[k] = R.U[k]; };
// light of the lamp and of the train at a place. way: where most of it comes from
export const POOL = /* glsl */`
uniform vec4 uPool,uLampP,uLampD,uRayA,uRayB; uniform vec3 uLampC,uRayC;
float powerAt(vec3 p){ return max(uPool.w,texture(uVolC,volUV(p)).a); }
vec3 poolLight(vec3 p, vec3 n, inout vec3 way){ vec3 e=vec3(0.);
  if(uLampP.w>0.){ vec3 d=uLampP.xyz-p; float l2=dot(d,d),l=sqrt(l2); d/=l+1e-4; float c=dot(-d,uLampD.xyz),b=smoothstep(uLampD.w,mix(uLampD.w,1.,.55),c)+.13+.10*smoothstep(-.3,1.,c); float k=uLampP.w*b/(l2*.55+1.3)*(1.-smoothstep(16.,30.,l))*clamp((dot(n,d)+.22)/1.22,0.,1.); e+=uLampC*k; way+=d*k*2.; }
  if(uRayA.w>0.){ vec3 a=uRayA.xyz,q=uRayB.xyz-a; float t=clamp(dot(p-a,q)/dot(q,q),0.,1.); vec3 d=a+q*t-p; float l=length(d); d/=l+1e-4; float k=uRayA.w/(l*l*.06+l*.35+1.)*(1.-smoothstep(26.,48.,l))*clamp((dot(n,d)+.35)/1.35,0.,1.); e+=uRayC*k; way+=d*k; }
  return e; }
// bright threads that wander: where two folded waves nearly meet
float nets(vec2 q){ q*=1.7; float t=uTime*.8; vec2 a=q+vec2(sin(q.y*1.7+t),cos(q.x*1.5-t*.9))*.42; float u=sin(a.x*2.3+t*1.3)+sin(a.y*2.1-t)+sin((a.x+a.y)*1.6+t*.7); vec2 b=q*1.6+vec2(cos(q.y*2.1-t*1.2),sin(q.x*1.9+t))*.36; float w=sin(b.x*2.-t)+sin(b.y*2.4+t*1.1)+sin((b.x-b.y)*1.7-t*.8); return pow(max(0.,1.-abs(u)*.62),4.)*.42+pow(max(0.,1.-abs(w)*.62),4.)*.30; }
`;
// ---- waves round the player: height, speed and slope in one picture that wanders with the boat
//   const W = new Ripples(R, { size: 46, water: texture (how far from the wall, over 0 on water), box: [x0, z0, w, d] }); W.push(x, z, r, k); in each frame that is drawn: W.step(time, x, z)
export class Ripples {
  constructor(R, o) {
    this.R = R; this.size = o.size || 46; const n = this.n = o.n || (R.quality.phone ? 192 : 256), mk = () => { const t = R.own(new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false })); return t; };
    this.a = mk(); this.b = mk(); this.at = new THREE.Vector4(1e6, 1e6, 1 / this.size, 0); this.drops = Array.from({ length: 10 }, () => new THREE.Vector4()); this.k = 0; this.t = -1; this.u = { value: this.a.texture }; this.uAt = { value: this.at };
    this.m = R.fsMaterial(/* glsl */`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uS,uW; uniform vec2 uGo; uniform vec4 uBox,uIn,uD[10]; uniform float uPx,uC;
      float wall(vec2 q){ return texture(uW,((uIn.xy+(q-.5)*uIn.z)-uBox.xy)*uBox.zw).r; }
      void main(){ vec2 q=vUv,s=q+uGo; if(wall(q)<.5){ o=vec4(0.); return; } vec4 c=texture(uS,s); vec2 e=vec2(uPx,0.); float inn=step(max(abs(s.x-.5),abs(s.y-.5)),.5); c*=inn;
        float l=wall(q-e.xy)<.5?c.r:texture(uS,s-e.xy).r,r=wall(q+e.xy)<.5?c.r:texture(uS,s+e.xy).r,d=wall(q-e.yx)<.5?c.r:texture(uS,s-e.yx).r,u=wall(q+e.yx)<.5?c.r:texture(uS,s+e.yx).r;
        float v=c.g+uC*(l+r+d+u-4.*c.r); vec2 p=uIn.xy+(q-.5)*uIn.z; for(int i=0;i<10;i++){ vec4 k=uD[i]; if(k.w==0.) continue; float g=length(p-k.xy)/k.z; v+=k.w*exp(-g*g*2.); }
        float h=(c.r+v)*.9975; v*=.991; float edge=smoothstep(.5,.40,max(abs(q.x-.5),abs(q.y-.5))); h*=mix(.9,1.,edge); o=vec4(clamp(h,-1.,1.),clamp(v,-.5,.5),(r-l),(u-d)); }`,
      { uS: { value: null }, uW: { value: o.water }, uGo: { value: new THREE.Vector2() }, uBox: { value: new THREE.Vector4(o.box[0], o.box[1], 1 / o.box[2], 1 / o.box[3]) }, uIn: { value: new THREE.Vector4(0, 0, this.size, 0) }, uD: { value: this.drops }, uPx: { value: 1 / n }, uC: { value: .055 } });
  }
  // something moves the water at (x, z): r how wide, k how hard (over 0 lifts it)
  push(x, z, r, k) { if (this.k < 10) this.drops[this.k++].set(x, z, r, k); }
  step(t, x, z) {
    if (t === this.t) return; let n = this.t < 0 ? 1 : Math.min(3, Math.max(1, Math.round((t - this.t) * 60))); if (t - this.t > 1) this.at.x = 1e6; this.t = t; const px = this.size / this.n, gx = Math.round(x / px) * px, gz = Math.round(z / px) * px, u = this.m.uniforms, R = this.R;
    for (; n > 0; n--) { u.uS.value = this.a.texture; u.uGo.value.set((gx - this.at.x) / this.size, (gz - this.at.y) / this.size); u.uIn.value.set(gx, gz, this.size, 0); this.at.x = gx; this.at.y = gz; R.pass(this.m, this.b); const s = this.a; this.a = this.b; this.b = s; for (const d of this.drops) d.w *= .5; } for (const d of this.drops) d.w = 0; this.k = 0; this.u.value = this.a.texture;
  }
}
// ---- the water. o: ripples, murk [r, g, b]
export function blackWater(R, o) {
  const u = { uRip: o.ripples.u, uRipAt: o.ripples.uAt, uMurk: { value: new THREE.Vector3(...(o.murk || [.006, .020, .022])) }, uCalm: { value: 1 } }; poolOf(R); for (const k of ['uTime', 'uWind', 'uGain', 'uWet', 'uVolR', 'uVolG', 'uVolB', 'uVolC', 'uVolOrg', 'uVolInv', 'uRainH', 'uRainB', 'uRefl', 'uRes', ...NAMES]) u[k] = R.U[k];
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: 'out vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }', fragmentShader: COMMON + GRID + POOL + /* glsl */`in vec3 vP; out vec4 o; uniform sampler2D uRefl,uRip; uniform vec2 uRes; uniform float uGain,uCalm; uniform vec4 uRipAt; uniform vec3 uMurk;
    vec2 ring(vec2 p,float t){ vec2 c=floor(p),f=fract(p)-.5,r=h22(c); float ph=fract(t+r.x); vec2 d=f-(h22(c+floor(t+r.x)*7.3)-.5)*.6; float l=length(d); return d/(l+1e-4)*sin((l-ph*.45)*60.)*smoothstep(.06,0.,abs(l-ph*.45))*(1.-ph)*step(l,.5); }
    void main(){ vec3 V=normalize(cameraPosition-vP); float dist=length(cameraPosition-vP),fl=1./(1.+dist*.045); vec2 d=vec2(0.),q=vP.xz*vec2(.62,.5); float a=1.; for(int i=0;i<3;i++){ vec2 m=q+vec2(uTime*.13,uTime*.17)*(1.+float(i)*.5); float h=vn(m); d+=a*vec2(vn(m+vec2(.06,0.))-h,vn(m+vec2(0.,.06))-h)/.06; q=mat2(.8,.6,-.6,.8)*q*2.2+3.; a*=.46; } d*=.24*uCalm;
      float open=rainOpen(vP+vec3(0.,.4,0.))*uWet; if(dist<24.&&open>.02) d+=(ring(vP.xz*2.2,uTime*1.1)+ring(vP.xz*3.1+7.7,uTime*1.4+.3))*open*1.4*smoothstep(24.,8.,dist);
      vec2 ru=(vP.xz-uRipAt.xy)*uRipAt.z+.5; vec4 rp=max(abs(ru.x-.5),abs(ru.y-.5))<.5?texture(uRip,ru):vec4(0.); d+=rp.ba*17.;
      vec3 N=normalize(vec3(-d.x*.105*fl,1.,-d.y*.105*fl)); float nv=clamp(dot(V,N),0.,1.); float F=.035+.965*pow(1.-nv,4.2);
      // the picture that hangs in it: five looks, spread the long way, further the further off
      vec2 suv=gl_FragCoord.xy/uRes; suv.y=1.-suv.y; vec2 off=vec2(N.x*.72,-N.z*1.3)*(.35+.65*fl); float jit=ign(gl_FragCoord.xy)-.5; vec3 ref=vec3(0.); float ws=0.; for(int i=-2;i<=2;i++){ float f=float(i)+jit*.7,w=1.-abs(f)*.26; ref+=w*textureLod(uRefl,clamp(suv+off*(1.+f*.30)+vec2(0.,f*(.003+.011*fl)),.002,.998),.8+dist*.012).rgb; ws+=w; } ref/=ws;
      vec3 way=volDir(vP+vec3(0.,.4,0.))*.4,e=volC(vP+vec3(0.,.9,0.)); vec3 pl=poolLight(vP,N,way); vec3 col=uMurk*(.22+e*1.3+pl*3.2)+ref*(F*1.28+.17);
      // crests catch the lamps
      vec3 L=normalize(way+1e-4),H=normalize(L+V); col+=(e*.35+pl)*pow(clamp(dot(N,H),0.,1.),90.)*.9; col+=max(0.,d.x*L.x+d.y*L.z)*(e+pl)*.012; float fo=smoothstep(.22,.75,abs(rp.r)*1.6+length(rp.ba)*3.),fn=vn(vP.xz*19.+vec2(uTime*.7,-uTime*.5))*vn(vP.xz*43.-uTime*.4); col+=fo*smoothstep(.36,.80,fn)*(e*.10+pl*.08+.002);
      o=vec4(min(col*uGain,vec3(40.)),.1); }` });
}
