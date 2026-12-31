// The ground at your feet. Two things, for any world, from one list of what its ground is made of:
//   1. Real small things lying round whoever plays, out to about 14 m: grit, stones, leaves, straw, dry tufts. Thick near you and thinning out as they shrink, so nothing pops.
//      Each has its own shape and shade, the light and shadow of its place, a soft shadow of its own that turns with the sun or the nearest lamp, and dust on it in the colour of the ground.
//      Leaves stir under feet and wheels and in the wind. What lies at a place is worked out from the place itself, so it is the same whenever you come back.
//   2. Relief in the ground itself for the nearest 16 m: ripples, cracks, blisters and pebbles from a surface of textures.js, looked at down into its hollows (parallax), with its own bumps. Where two
//      kinds meet the edge is ragged, and the small things keep to their own side of it.
//
//   const F = W.floor = new Floor(W, { kinds: ['sand', 'hard'], at: (x, z, o) => { o.kind = 'sand'; o.y = height; }, cell: .75 })      early in build, before the ground's material is made
//   F.dress(material, { road: 1 })       the ground's own material (a W.mat({...})): gives it the relief. road: its uv holds metres across a road (x, 99 where there is none) and along it (y), and wheels have
//                                        been there: ruts with a lip and the print of the tyre, as deep as `under.rut` of the kind
//   F.update(dt)                         once a frame, from update(W, dt)
//   F.see()                              from see(W), only needed where two can play: each half of the screen has its own ground
//   at(x, z, o) fills in, for one place:   o.kind  a name from the table below, or '' for nothing    o.y  how high the ground you SEE is    o.keep  0..1 how much may lie here (0 under things)
//                                          o.nook  0..1 how much of a corner it is (leaves gather)     o.c  [r, g, b] the ground's colour, for the dust on things (dim: what its surface makes of it, .5; left out: the colour of its grit)
//   Leave `at` out and it asks the world: its solid things for the height, and def.ground for the kind (see FROM).
//   share: { tuft: .2 } keeps only that much of one family, where a world has little use for it.   low: .8 lays that much less on a phone's Low.   tweak: { sand: { stone: [{ ... }] } } changes a kind for one world.
//
// Kinds are the table KINDS at the end: for each family (grit, stone, plate, tuft) up to two sorts. n: how much of what there is to give (0..1), r: size in metres, a and b: its colours,
// flat: height for its width, dust: how much of the ground's colour lies on it, nook: 1 only in corners, shine. A plate is a leaf at wide 1, a straw or a wire at wide .06; loose: how easily it stirs.
// under: { l: surface, tile: a metre is this much of it, bump, tint: how much of its light and dark, deep: metres, patch: 1 where it comes and goes, rut: how deep wheels go, track: 1 where small animals have run }. That surface must be in the world's `surfaces`.
//
// What it costs: four drawing calls. Triangles at Low 24,000, at Medium 59,000, whatever the kind. One small picture (64 x 64) holds what is round you; walking on fills in only its new cells,
// so a frame costs the script under .1 ms on foot. Keep `at` cheap: a car at full speed asks it about 5,000 times a second. The ground's material gains one sampler and, near you only, three reads.
import * as THREE from 'three';
import { COMMON, SUN, GRID } from './glsl.js';
import { LAYER, random } from './geo.js';
const { floor, min, max, round, hypot, sin, cos, PI } = Math, V4 = (...a) => new THREE.Vector4(...a), FAM = ['grit', 'stone', 'plate', 'tuft'], WIDE = FAM.length * 2 * 3;
const LIT = ['uTime', 'uWind', 'uGain'], SUNU = ['uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK', 'uVis', 'uBounce', 'uGround', 'uMap', 'uCloudSh'], GRIDU = ['uVolC', 'uVolR', 'uVolG', 'uVolB', 'uVolOrg', 'uVolInv', 'uWet', 'uRainH', 'uRainB'];

// ---- what is round you: x how high, y the kind and how much may lie there, z the ground's colour in one number, w how much of a corner it is
const WINDOW = /* glsl */`
uniform highp sampler2D uFlW; uniform vec4 uFlB; // cells across, metres a cell, 1 / that, how ragged the edges are
uniform vec2 uFlC; vec4 flCell(vec2 p){ vec2 c=floor(p*uFlB.z),d=abs(c-uFlC); if(max(d.x,d.y)>uFlB.x*.5-1.) return vec4(0.); return texelFetch(uFlW,ivec2(mod(c,uFlB.x)),0); }
vec2 flJag(vec2 p){ return p+(vec2(vn(p*1.7+3.),vn(p*1.7+41.))+.45*vec2(vn(p*5.3),vn(p*5.3+17.))-.72)*uFlB.w; }
`;
const PLACE = WINDOW + /* glsl */`
uniform highp sampler2D uFlK; uniform vec4 uFlAt,uFlMe[2]; in vec4 aR; in vec2 aS; // the eye on the ground and which way it looks; feet or wheels and how fast; chance; how far apart copies are, size
vec4 flK(int k,int i){ return texelFetch(uFlK,ivec2(i,k),0); }
float flY(vec2 p,out vec2 g){ vec2 u=p*uFlB.z-.5,i=floor(u),f=u-i,c=(i+.5)*uFlB.y; float e=uFlB.y,a=flCell(c).x,b=flCell(c+vec2(e,0.)).x,d=flCell(c+vec2(0.,e)).x,h=flCell(c+vec2(e)).x; if(max(max(a,b),max(d,h))-min(min(a,b),min(d,h))>e*1.3){ g=vec2(0.); return flCell(p).x; } g=vec2(mix(b-a,h-d,f.y),mix(d-a,h-b,f.x))*uFlB.z; return mix(mix(a,b,f.x),mix(d,h,f.x),f.y); }
vec3 flCol(float z){ return vec3(mod(z,256.),mod(floor(z/256.),256.),floor(z/65536.))/255.*1.5; }
struct Lie{ vec2 p,g,h; float y,grow,far; vec4 a,b,c; vec3 gc; };
// where this copy lies and whether anything of its sort lies there
bool lie(int fam, float drift, out Lie o){ float S=aS.x; vec2 at=uFlAt.xy+uFlAt.zw*S*.42,q=aR.xy*S+uWind.xy*drift,c=floor((at-q)/S+.5); q+=c*S; float d=length(q-at)/S,edge=smoothstep(.5,.27,d); if(edge<=0.) return false; vec4 w0=flCell(q),w=flCell(flJag(q)); float keep=fract(w0.y)*1.02; int k=int(w.y); if(k==0||int(w0.y)==0||keep<.03) return false;
  vec2 h=h22(c*3.71+aR.zw*61.7); float rank=fract(aR.z+h.x); o.h=vec2(fract(aR.w+h.y),fract(aR.x*17.3+h.x*5.)); int i=(fam*2+(fract(o.h.x*7.31)<.5?0:1))*3; o.a=flK(k,i); float dens=o.a.x*keep*mix(1.,min(1.,fract(w0.w)*2.),o.a.w); dens*=smoothstep(.16,.66,vn(q*.8+float(fam)*7.)*.62+vn(q*2.6+float(fam)*3.)*.38)*1.45;
  o.grow=clamp((dens*edge-rank)*8.,0.,1.); if(o.grow<.04) return false; o.b=flK(k,i+1); o.c=flK(k,i+2); o.p=q; o.y=flY(q,o.g); o.far=length(q-uFlAt.xy); o.gc=flCol(w0.z); return true; }
// the light of a place: from the sun, from the sky above and beside, from lamps, and which way the strongest of them casts a shadow (xz, how long for its height, how dark)
#ifdef SUN
const vec3 UP=vec3(0.,1.,0.);
#endif
void lightAt(vec3 p,out vec3 sun,out vec3 up,out vec3 sd,out vec3 lamp,out vec3 ld,out vec4 sh){ sun=up=sd=lamp=vec3(0.); ld=vec3(0.,1.,0.); sh=vec4(1.,0.,1.,0.); float a=0.,b=0.;
  #ifdef SUN
  float s=sunShadow(p+vec3(0.,.05,0.),UP); vec4 v=skyVis(p,.12); sun=uSunCol*s; up=skyLight(UP,v); vec3 e=cameraPosition-p; e.y=.12*length(e.xz); e=normalize(e); sd=skyLight(e,v)+bounce(p,vec3(0.),.1)*.6+uFill*(1.-v.w)*.7; a=lum(sun)*max(uSunDir.y,.06)*1.3;
  #endif
  #ifdef GRID
  lamp=volC(p+vec3(0.,.3,0.)); vec3 l=volDir(p+vec3(0.,.3,0.)); ld=l/(length(l)+1e-4); b=lum(lamp)*.8*length(ld.xz);
  #endif
  float all=lum(up)+lum(lamp)*.8+a+1e-4;
  #ifdef SUN
  if(a>=b) sh=vec4(-normalize(uSunDir.xz+1e-5),min(length(uSunDir.xz)/max(uSunDir.y,.05),4.5),a/all);
  #endif
  if(b>a) sh=vec4(-normalize(ld.xz+1e-5),min(length(ld.xz)/max(ld.y,.2),3.5),b/all); }
// the corner q of a thing's own shadow: x -1..1 across, y 0..1 along. w: 1 + how far along the thing itself stands
vec4 shade(vec2 q,Lie o,vec4 sh,float r,float tall){ float e=r*.7+tall*sh.z; vec2 w=o.p+vec2(-sh.y,sh.x)*q.x*r*1.12+sh.xy*mix(-1.15*r,e,q.y); vec2 g; return vec4(w.x,flY(w,g)+.006+o.far*.0010,w.y,1.+1.15*r/(1.15*r+e)); }
`;
// a shadow's soft shape, laid over the ground without a colour of its own
const SHADE = `float shadeOf(vec3 q,float c){ float t=q.y,x=abs(q.x)/(1.04-.42*t*t),e=(t-c)/c*1.15; return max(smoothstep(1.,.62-.25*t,x)*smoothstep(c*.45,c*1.05,t)*smoothstep(1.,.45,t)*min(.86,q.z*1.6),(1.-smoothstep(.62,1.12,length(vec2(q.x*1.12,e))))*.34); }`;
const OUT = 'precision highp float; uniform float uGain; out vec4 o;';

export class Floor {
  constructor(W, o = {}) {
    const R = this.R = W.R, Q = R.quality.grass, k = (Q < .3 ? o.low ?? 1 : 1) * (Q < .3 ? .95 : Q < .7 ? 2.3 : Q < 1.2 ? 4.2 : 6); this.W = W; this.o = o; this.N = o.n || 64; this.cell = o.cell || .5; this.names = o.kinds; this.id = new Map(o.kinds.map((n, i) => [n, i + 1])); this.at = o.at || plain(W); this.wins = [];
    const K = o.kinds.map(n => { if (!KINDS[n]) throw new Error('floor.js: no such ground: ' + n); return { ...KINDS[n], ...(o.tweak?.[n] || {}) }; }), T = new Float32Array((K.length + 1) * WIDE * 4), put = (r, i, v) => T.set(v, (r * WIDE + i) * 4); this.own = [null, ...K.map(d => (d.grit || d.plate || d.tuft)[0].a)];
      K.forEach((d, r) => FAM.forEach((f, q) => (d[f] || []).forEach((v, e) => { const i = (q * 2 + e) * 3; put(r + 1, i, [v.n, v.r, v.flat ?? v.wide ?? 1, v.nook || 0]); put(r + 1, i + 1, [...v.a, v.dust ?? v.loose ?? v.lean ?? 0]); put(r + 1, i + 2, [...(v.b || v.a), v.shine ?? v.curl ?? v.stiff ?? 0]); })));
    const tex = (a, w, h) => { const t = R.own(new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType)); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }; this.tex = tex; const n = K.length + 1, A = [], D = [];
    for (let i = 0; i < 12; i++) { const u = K[i - 1]?.under, l = u ? LAYER[u.l] : undefined; A.push(V4(l ?? 0, u?.tile || 1, l === undefined ? 0 : u.bump ?? 1, l === undefined ? 0 : u.tint ?? .7)); D.push(V4(u?.deep || 0, u?.mean || .34, u?.patch || 0, l === undefined ? 0 : 1 + (u.rut || 0) + (u.track ? 10 : 0))); }
    this.u = { uFlW: { value: null }, uFlK: { value: tex(T, WIDE, n) }, uFlB: { value: V4(this.N, this.cell, 1 / this.cell, o.ragged ?? 1.1) }, uFlC: { value: new THREE.Vector2(1e6, 0) }, uFlAt: { value: V4(0, 0, 0, 1) }, uFlMe: { value: [V4(0, -99, 0, 0), V4(0, -99, 0, 0)] }, uFlR: { value: A }, uFlD: { value: D } }; this.win(0);
    const mk = (kind, rings, seed) => piece(R, kind, rings.map(([S, c, s]) => [S, round(c * k * (o.share?.[kind] ?? 1)), s]), seed, this.u); this.meshes = [mk('grit', [[8, 700, 1.2], [15, 300, 2.0]], 3), mk('stone', [[12, 200, 1.05], [26, 150, 2.5]], 11), mk('plate', [[9, 480, 1.05], [19, 240, 1.45]], 7), mk('tuft', [[11, 390, 1], [27, 320, 1.4]], 5)]; // a camera that goes off by itself (photo mode, a scene) takes its ground along
    this.meshes[0].onBeforeRender = (r, sc, cam) => { if (cam === R.camera && this.wins[W.who.n] && !W.two) this.see(); };
  }
  set visible(v) { for (const m of this.meshes) m.visible = v; }
  win(i) { if (this.wins[i]) return this.wins[i]; const n = this.N * this.N, a = new Float32Array(n * 4), w = this.wins[i] = { a, t: this.tex(a, this.N, this.N), I: new Int32Array(n).fill(1e8), J: new Int32Array(n).fill(1e8), todo: new Int32Array(n), n: 0, k: 0, ci: 1e8, cj: 1e8, fresh: true }; if (!i) this.u.uFlW.value = w.t; return w; }
  // what is round a place: cells left behind are forgotten and the new ones asked for, a few each frame
  fill(w, x, z) {
    const { N, cell } = this, H = N >> 1, ci = floor(x / cell), cj = floor(z / cell), { a, I, J, todo } = w; if (ci !== w.ci || cj !== w.cj) { w.ci = ci; w.cj = cj; w.n = w.k = 0; for (let j = cj - H; j < cj + H; j++) { const jj = ((j % N) + N) % N * N; for (let i = ci - H; i < ci + H; i++) { const k = jj + ((i % N) + N) % N;
      if (I[k] === i && J[k] === j) continue; I[k] = i; J[k] = j + 1e7; a[k * 4 + 1] = 0; } }
      for (let k = 0; k < N * N; k++) if (J[k] > 5e6) todo[w.n++] = k; w.t.needsUpdate = true; }
    const end = w.fresh ? w.n : min(w.n, w.k + 220); w.fresh = false; if (w.k >= end) return; const dim = this.o.dim ?? .5, o = this.q ||= { kind: '', y: 0, keep: 1, nook: 0, c: null, x: 0, z: 0 };
    for (; w.k < end; w.k++) { const k = todo[w.k], i = I[k], j = J[k] - 1e7, e = k * 4; J[k] = j; o.keep = 1; o.nook = 0; o.c = null; o.kind = ''; o.y = 0; this.at((i + .5) * cell, (j + .5) * cell, o); const id = this.id.get(o.kind) || 0, c = o.c || this.own[id], di = o.c ? dim : 1; a[e] = o.y;
      a[e + 1] = id ? id + max(0, min(.97, o.keep * .97)) : 0; a[e + 2] = c ? B(c[0] * di) + B(c[1] * di) * 256 + B(c[2] * di) * 65536 : 0; a[e + 3] = max(0, min(.99, o.nook)); } w.t.needsUpdate = true;
  }
  // forget all that is known, after something has moved or a jump to another place
  // renew: the same a few cells a frame, while what lay there stays until its turn comes (a season that moves on)
  renew() { for (const w of this.wins) if (w) { let n = 0; for (let k = 0; k < w.J.length; k++) if (w.I[k] < 1e7) { if (w.J[k] < 5e6) w.J[k] += 1e7; w.todo[n++] = k; } w.n = n; w.k = 0; } }
  again() { for (const w of this.wins) if (w) { w.I.fill(1e8); w.ci = 1e8; w.fresh = true; } }
  update() { const { W } = this; if (!W.two) this.see(); }
  see() {
    const { W, R } = this, w = this.win(W.who.n), c = R.camera, f = c.getWorldDirection(this.f ||= new THREE.Vector3()), l = hypot(f.x, f.z) || 1, x = c.position.x, z = c.position.z, fx = f.x / l, fz = f.z / l, s = this.N * this.cell * .24;
      if (hypot(x + fx * s - (w.x ?? 1e9), z + fz * s - (w.z ?? 1e9)) > this.N * this.cell * .5) w.fresh = true; w.x = x + fx * s; w.z = z + fz * s; this.fill(w, w.x, w.z);
    this.u.uFlW.value = w.t; this.u.uFlC.value.set(w.ci, w.cj); this.u.uFlAt.value.set(x, z, fx, fz); const [a, b] = W.everyone, M = this.u.uFlMe.value, F = W.F; M[0].set(a.x, a.y, a.z, a === W.me ? F?.speed || 0 : a.speed || 0); if (b) M[1].set(b.x, b.y, b.z, b === W.me ? F?.speed || 0 : b.speed || 0); else M[1].y = -99;
  }
  // ---- the ground's own relief, put into its material
  dress(m, o = {}) {
    let f = m.fragmentShader; const at = f.includes('float pud=0.;') ? 'float pud=0.;' : 'vec3 F0=mix(vec3(.04),alb,metal);', head = 'void main(){'; if (!f.includes(at)) throw new Error('floor.js: the surface shader has changed'); Object.assign(m.uniforms, { uFlW: this.u.uFlW, uFlC: this.u.uFlC, uFlB: this.u.uFlB, uFlR: this.u.uFlR, uFlD: this.u.uFlD });
    f = f.replace(at, () => `
    { float fd=length(cameraPosition-vP); vec2 fx=dFdx(vP.xz),fy=dFdy(vP.xz); float fk=smoothstep(17.,9.,fd)*smoothstep(.55,.8,N.y); if(fk>0.){ vec2 jp=flJag(vP.xz); vec4 cw=flCell(jp); int k=int(cw.y),k0=int(flCell(vP.xz).y); if(k0==0) k=0; vec4 L=uFlR[k],D=uFlD[k];
      if(D.w>.5&&k<12){ fk*=1.-D.z*(1.-smoothstep(.36,.60,vn(vP.xz*.13+7.)*.72+vn(vP.xz*.55)*.28)); vec2 q=vP.xz*L.y; fx*=L.y; fy*=L.y; vec2 vs=V.xz/max(V.y,.22)*D.x*L.y;
      float h=textureGrad(uAlb,vec3(q,L.x),fx,fy).a; q-=vs*(1.-h)*fk; if(D.x>.02){ h=.5*h+.5*textureGrad(uAlb,vec3(q,L.x),fx,fy).a; q=vP.xz*L.y-vs*(1.-h)*fk; } vec4 a=textureGrad(uAlb,vec3(q,L.x),fx,fy),t=textureGrad(uNrm,vec3(q,L.x),fx,fy);
      alb*=mix(vec3(1.),a.rgb*a.rgb/D.y,L.w*fk); vec2 bn=(t.rg*2.-1.)*L.z*fk; Nb=normalize(Nb+vec3(bn.x,0.,bn.y)); ${o.road ? RUTS : ''}${TRACKS} } } }
    ` + at); f = f.replace(head, () => WINDOW + 'uniform vec4 uFlR[12],uFlD[12];\n' + (o.road ? RUT : '') + TRACK + head); m.fragmentShader = f; m.needsUpdate = true; return m;
  }
}
// wheel ruts: three cars' worth, wandering, some with the tyre still printed in them. d: metres across, s: along
const RUT = /* glsl */`float rutH(float d,float s,float w){ float h=0.; for(int i=0;i<3;i++){ float f=float(i),c=(f-1.)*.62+1.5*(vn(vec2(s*.040+f*31.,f*5.))-.5),on=smoothstep(.30,.55,vn(vec2(s*.06+f*17.,f*9.+2.))); if(i==1) on=1.; for(int e=0;e<2;e++){ float x=abs(d-c+(e==0?.72:-.72)),wd=.115+.02*f;
  float g=smoothstep(wd+.05,wd-.03,x),lip=exp(-pow((x-wd-.075)/.045,2.))*(.4+1.1*vn(vec2(s*5.,d*4.+f))); float tr=i==1?smoothstep(-.4,.4,sin(s*52.+x*60.))*.22*w:0.; h+=on*(lip*.55-g*(.8-tr)); } } return h; }
`, RUTS = /* glsl */`
      float rw=mod(D.w-1.,10.),rd=vUv.x; if(rw>.01&&abs(rd)<4.5){ vec3 px=dFdx(vP),py=dFdy(vP),c2=cross(py,N),c1=cross(N,px); float dt=dot(px,c2); vec3 gd=(c2*dFdx(vUv.x)+c1*dFdy(vUv.x))/dt,gs=(c2*dFdx(vUv.y)+c1*dFdy(vUv.y))/dt; float w=smoothstep(9.,4.,fd),rs=vUv.y; float h0=rutH(rd,rs,w);
        vec2 v2=vec2(dot(V,gd),dot(V,gs))/max(V.y,.25)*.07*rw; rd-=v2.x*clamp(.5-h0,0.,1.5)*.6; rs-=v2.y*clamp(.5-h0,0.,1.5)*.6; h0=rutH(rd,rs,w); float ex=.012,hx=(rutH(rd+ex,rs,w)-h0)/ex,hy=(rutH(rd,rs+ex,w)-h0)/ex; Nb=normalize(Nb-(gd*clamp(hx,-14.,14.)+gs*clamp(hy,-9.,9.))*.055*rw*fk); alb*=1.+clamp(h0,-1.2,.8)*.26*rw*fk; }`;
// and small feet: here and there a line of prints wanders across the sand or the snow, a pad and three toes, left and right
const TRACK = /* glsl */`float pawH(vec2 f){ float d=smoothstep(.034,.016,length(f*vec2(1.,.85))); for(int j=-1;j<2;j++) d=max(d,smoothstep(.017,.007,length(f-vec2(.042-.007*abs(float(j)),float(j)*.026)))); return d; }
`, TRACKS = /* glsl */`
      if(D.w>9.5&&fd<13.){ const mat2 tm=mat2(.82,.57,-.57,.82); vec2 tq=tm*vP.xz; float ln=floor(tq.y/9.),ph=h11(ln*7.3+2.); float ty=tq.y-ln*9.-4.5-2.1*sin(tq.x*.21+ph*40.)-.6*sin(tq.x*.57+ph*9.); if(ph>.30&&abs(ty)<.2){ float n=floor(tq.x/.30),sd=mod(n,2.)*2.-1.;
        vec2 pf=vec2((fract(tq.x/.30)-.5)*.30,ty-sd*.062-.02*(h11(n)-.5)); float h0=pawH(pf),hx=pawH(pf+vec2(.004,0.))-h0,hy=pawH(pf+vec2(0.,.004))-h0; vec2 gr=vec2(hx,hy)*tm; float tk=smoothstep(13.,7.,fd); Nb=normalize(Nb+vec3(gr.x,0.,gr.y)*4.*tk); alb*=1.-.26*h0*tk; } }`;
const B = v => max(0, min(255, round(v / 1.5 * 255)));
// the plain way to know the ground: the world's own solid things and its own word for what they are
const FROM = { gravel: 'gravel', sand: 'sand', grass: 'grass', snow: 'snow', leaves: 'leaves', leaf: 'leaves', dirt: 'earth', earth: 'earth', dust: 'dust', stone: 'setts' };
const plain = W => (x, z, o) => { const y0 = W.me ? W.me.y + .8 : 1e4; o.y = W.space.floor(x, z, y0); o.kind = FROM[typeof W.def.ground === 'function' ? W.def.ground(x, z) : W.def.ground] || ''; };

// ---- the four shapes. Each is one drawing call: many copies on a ring that goes with you
function piece(R, kind, rings, seed, own) {
  const g = new THREE.InstancedBufferGeometry(), P = [], I = [], rnd = random(seed * 131), v = (...p) => { P.push(...p); return P.length / 3 - 1; }, quad = () => { const a = v(-1, -9, 0); v(1, -9, 0); v(1, -9, 1); v(-1, -9, 1); I.push(a, a + 1, a + 2, a, a + 2, a + 3); };
  if (kind === 'grit') { const a = v(-1, -.35, -.8); v(.9, -.35, -1); v(1, -.35, .75); v(-.8, -.35, 1); v(-.35, .8, -.1); v(.4, .7, .15); I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5, a + 1, a + 5, a + 2, a + 2, a + 5, a + 3, a + 3, a + 5, a + 4, a + 3, a + 4, a); }
  else if (kind === 'stone') { quad(); const n = 5, lo = P.length / 3; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; v(cos(a), -.4, sin(a)); } for (let i = 0; i < n; i++) { const a = (i + .45) / n * 2 * PI; v(cos(a) * .82, .52, sin(a) * .82); } const t = v(.08, .95, -.06); for (let i = 0; i < n;
    i++) { const j = (i + 1) % n; I.push(lo + i, lo + n + i, lo + j, lo + j, lo + n + i, lo + n + j, lo + n + i, t, lo + n + j); } }
  else if (kind === 'plate') { quad(); const a = v(0, 0, -1); v(-.52, .16, -.1); v(.52, .16, -.1); v(0, -.03, .1); v(0, .06, 1); v(-.34, .10, .5); v(.34, .10, .5); for (const i of [0, 1, 3, 0, 3, 2, 1, 5, 3, 3, 6, 2, 5, 4, 3, 3, 4, 6]) I.push(a + i); }
  else { quad(); for (let b = 0; b < 9; b++) { const a = rnd(0, 2 * PI), l = rnd(.15, 1), h = rnd(.45, 1.05), w = a + PI / 2, x = cos(a) * .10 * rnd(0, 1), z = sin(a) * .10 * rnd(0, 1), i = v(x - cos(w) * .035, 0, z - sin(w) * .035); v(x + cos(w) * .035, 0, z + sin(w) * .035); v(x + cos(a) * l * .62, h, z + sin(a) * l * .62); I.push(i, i + 1, i + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); const n = rings.reduce((s, r) => s + r[1], 0), a = new Float32Array(n * 4), s = new Float32Array(n * 2); for (let i = 0; i < a.length; i++) a[i] = rnd(); let i = 0; for (const [S, c, m] of rings) for (let q = 0; q < c;
    q++, i++) s.set([S, m], i * 2); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 2)); g.instanceCount = n;
  const light = R.look?.light || 'sun', d = { SOFT4: 1, FAMILY: FAM.indexOf(kind) }, u = {}; for (const k of LIT) u[k] = R.U[k]; if (light !== 'grid') { d.SUN = 1; for (const k of SUNU) u[k] = R.U[k]; } if (light !== 'sun') { d.GRID = 1; for (const k of GRIDU) u[k] = R.U[k]; } for (const k of ['uFlW', 'uFlC', 'uFlK', 'uFlB', 'uFlAt', 'uFlMe']) u[k] = own[k];
  const solid = kind === 'grit' || kind === 'stone', head = COMMON + (d.SUN ? SUN : '') + (d.GRID ? GRID : '') + PLACE, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, defines: d, uniforms: u, transparent: kind !== 'grit', depthWrite: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, blending: kind === 'grit' ? THREE.NoBlending : THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: head + (solid ? STONE_V : kind === 'plate' ? PLATE_V : TUFT_V), fragmentShader: solid ? STONE_F : SOFT_F });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 1; M.userData.noMirror = M.userData.noRain = true; M.userData.tag = 'floor'; (R.root || R.scene).add(M); return M;
}
const GONE = 'gl_Position=vec4(2.,2.,2.,1.); return;';
// stones and grit: every one knocked into a shape of its own, lit facet by facet
const STONE_V = /* glsl */`out vec3 vL,vA,vG,vV,vSun,vUp,vSd,vLa,vLd; out vec4 vQ; // vQ: how far up it (for the dark at its foot), dust, shine | for its shadow: where in it, how dark, 1
void main(){ Lie o; if(!lie(FAMILY,0.,o)){ ${GONE} } float r=o.a.y*aS.y*(.45+1.25*o.h.x*o.h.x*o.h.x+.35*o.h.y)*o.grow*(1.+o.far*.022),fl=o.a.z*(.75+.5*o.h.y); vec4 sh; lightAt(vec3(o.p.x,o.y,o.p.y),vSun,vUp,vSd,vLa,vLd,sh); vG=o.gc; vV=vL=vec3(0.,1.,0.);
  #if FAMILY==1
  if(position.y<-8.){ vec4 w=shade(position.xz,o,sh,r,r*fl*1.35); vA=vec3(0.); vQ=vec4(position.x,position.z,sh.w,w.w); gl_Position=projectionMatrix*viewMatrix*vec4(w.xyz,1.); return; }
  #endif
  float a=o.h.x*51.,k=float(gl_VertexID); vec3 p=position; p.xz*=.72+.56*h11(o.h.y*91.+k*7.31); p.y*=.78+.5*h11(o.h.x*57.+k*3.17); p.xz*=vec2(1.,.62+.38*o.h.y); p*=r*vec3(1.,fl,1.); p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz; p.y+=dot(o.g,p.xz)-r*fl*.10;
  vL=p; vA=mix(mix(o.b.rgb,o.c.rgb,fract(o.h.y*3.7+o.h.x))*(.72+.56*fract(o.h.x*13.7)),o.gc,o.b.a*.35); vQ=vec4(clamp(position.y*.9+.45,0.,1.),o.b.a,o.c.a,0.); vec3 w=vec3(o.p.x,o.y,o.p.y)+p; vV=cameraPosition-w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const STONE_F = OUT + SHADE + /* glsl */`in vec3 vL,vA,vSun,vUp,vSd,vLa,vLd,vG,vV; in vec4 vQ; uniform vec3 uSunDir;
void main(){ if(vQ.w>.5){ o=vec4(0.,0.,0.,shadeOf(vQ.xyz,vQ.w-1.)); return; } vec3 N=normalize(cross(dFdx(vL),dFdy(vL))),V=normalize(vV); if(dot(N,V)<0.) N=-N; vec3 c=mix(vA,vG,vQ.y*smoothstep(.35,.95,N.y)*.75); float l=.5+.5*dot(N,vLd),ao=mix(.42,1.,vQ.x);
  vec3 e=(vSun*max(dot(N,uSunDir),0.)+mix(vSd,vUp,clamp(.5+.5*N.y,0.,1.))*ao+vLa*l*l*ao); vec3 H=normalize(uSunDir+V),H2=normalize(vLd+V); e=c*e+vQ.z*(vSun*pow(max(dot(N,H),0.),30.)*.8+vLa*pow(max(dot(N,H2),0.),24.)*.5+vUp*pow(1.-max(dot(N,V),0.),4.)*.5); o=vec4(e*uGain,1.); }`;
// leaves, straws, flakes of clay, bits of wire: a folded plate, curled as much as its kind says. Feet, wheels and wind get under the loose ones
const PLATE_V = /* glsl */`out vec3 vC; out vec4 vQ;
void main(){ Lie o; float go=step(.94,aR.w)*(uTime*.42+1.5*sin(uTime*.31+aR.z*40.)); if(!lie(2,0.,o)){ ${GONE} } float loose=o.b.a; if(go!=0.&&loose>.6&&!lie(2,go*uWind.z,o)){ ${GONE} } loose=o.b.a; float r=o.a.y*aS.y*(.6+.7*o.h.y)*sqrt(o.grow)*(1.+o.far*.018),wide=o.a.z,curl=o.c.a; float a=o.h.x*43.,b=(fract(o.h.x*17.3)-.5)*1.1*curl,c=(fract(o.h.y*23.7)-.5)*1.0*curl,lift=0.;
  for(int i=0;i<2;i++){ vec4 M=uFlMe[i]; float d=length(o.p-M.xz),R=.30+M.w*.05; lift+=smoothstep(R,.05,d)*clamp(M.w*.2,0.,1.2)*step(abs(M.y-o.y),.8); } lift*=loose; float gs=.5+.5*sin(uTime*2.1+o.p.x*.8+o.p.y*.5+o.h.x*9.); float hop=go!=0.&&loose>.6?abs(sin(uTime*3.1+aR.x*30.))*.05*uWind.z*gs:0.;
    a+=(lift*uTime*8.+(hop>0.?uTime*1.7:0.))*(o.h.y-.5); b+=lift*sin(uTime*13.+o.h.x*50.)*1.3+hop*9.; c+=uWind.z*gs*.22*loose*step(.7,o.h.x);
  vec3 sun,up,sd,la,ld; vec4 sh; lightAt(vec3(o.p.x,o.y,o.p.y),sun,up,sd,la,ld,sh); vQ=vec4(0.); vC=vec3(0.); float y=o.y+r*(.05+.20*curl*fract(o.h.y*31.))+lift*(.04+.20*fract(o.h.x*3.3))+hop;
  if(position.y<-8.){ float rr=r*mix(.35,.55,min(wide,1.)); vec2 ax=vec2(sin(a),cos(a)); vec4 w=vec4(1.35); if(wide<.4){ vec2 s=sh.xy*min(sh.z,2.5)*r*(.10+.12*curl),p=o.p+ax*r*(position.z*2.-1.)+vec2(ax.y,-ax.x)*position.x*r*max(wide*.8,.05)+s; vec2 g; w.xyz=vec3(p.x,flY(p,g)+.004+o.far*.001,p.y);
    } else w=shade(position.xz,o,sh,rr,r*(.16+.35*curl)); vQ=vec4(position.x,wide<.4?.42:position.z,sh.w*(1.-min(lift*2.+hop*6.,.8)),w.w); gl_Position=projectionMatrix*viewMatrix*vec4(w.xyz,1.); return; }
  vec3 p=position; p.x*=wide; p.y=(p.y-.06)*(.25+1.1*curl)+.06; if(wide<.4){ p.x+=.10*sin(p.z*2.2+a)*curl; p.y=wide*.9*(position.y>.12?1.:.0)+.16*curl*(1.-p.z*p.z); } p*=r; vec3 n=normalize(vec3(-position.x*.55*curl,1.,.12*curl));
    mat3 rx=mat3(1.,0.,0.,0.,cos(b),-sin(b),0.,sin(b),cos(b)),rz=mat3(cos(c),-sin(c),0.,sin(c),cos(c),0.,0.,0.,1.),ry=mat3(cos(a),0.,sin(a),0.,1.,0.,-sin(a),0.,cos(a)); mat3 m=ry*rx*rz; if(wide<.4) m=ry; p=m*p; n=m*n; p.y+=dot(o.g,p.xz); vec3 w=vec3(o.p.x,y,o.p.y)+p; w.y=max(w.y,o.y+dot(o.g,p.xz)+.003);
  vec3 alb=mix(o.b.rgb,o.c.rgb,fract(o.h.y*5.3+o.h.x))*(.62+.62*fract(o.h.x*5.1))*(.70+.30*smoothstep(-1.,.4,position.z)); vec3 V=normalize(cameraPosition-w); if(dot(n,V)<0.) n=-n; float l=.5+.5*dot(n,ld); vec3 e=mix(sd,up,.5+.5*n.y)+la*l*l;
  #ifdef SUN
  float nd=dot(n,uSunDir),th=wide>.4?max(0.,-nd)*.7+pow(clamp(dot(-V,uSunDir),0.,1.),4.)*.7:0.; e+=sun*(max(nd,0.)+th*vec3(1.1,.85,.4)); vC=sun*pow(max(0.,dot(reflect(-V,n),uSunDir)),18.)*.08;
  #endif
  vC+=alb*e; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
// tufts: nine blades from one root, dark below and pale at the tips
const TUFT_V = /* glsl */`out vec3 vC; out vec4 vQ;
void main(){ Lie o; if(!lie(3,0.,o)){ ${GONE} } float H=o.a.y*aS.y*(.55+.75*o.h.y)*o.grow; vec3 sun,up,sd,la,ld; vec4 sh; lightAt(vec3(o.p.x,o.y,o.p.y),sun,up,sd,la,ld,sh); vQ=vec4(0.); vC=vec3(0.); if(position.y<-8.){ vec4 w=shade(position.xz,o,sh,H*(.12+.20*o.b.a),H*.7); vQ=vec4(position.x,position.z,sh.w*.34,w.w); gl_Position=projectionMatrix*viewMatrix*vec4(w.xyz,1.); return; }
  float a=o.h.x*47.,t=min(position.y,1.05); mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a)); vec2 q=position.xz; float root=step(position.y,.001); q*=root>.5?H*o.a.z*(1.+o.far*.07):H*(.35+1.3*o.b.a); q=m*q; vec3 w=vec3(o.p.x,o.y-.01,o.p.y)+vec3(q.x,position.y*H*(.8+.4*h11(float(gl_VertexID)+o.h.x*31.)),q.y);
    float g=.5+.5*sin(uTime*1.5+w.x*.5+w.z*.35)+.4*sin(uTime*3.7+o.h.x*40.); vec2 b=uWind.xy*uWind.z*g*.45*(1.-o.c.a);
  for(int i=0;i<2;i++){ vec4 M=uFlMe[i]; vec2 me=w.xz-M.xz; float dm=length(me); b+=me/(dm+.05)*smoothstep(.55+M.w*.03,.08,dm)*1.1*step(abs(w.y-M.y),1.2); } w.xz+=b*t*t*H; w.y-=min(dot(b,b),.8)*t*t*H*.5; w.y+=dot(o.g,q)*root;
  vec3 V=normalize(cameraPosition-w),alb=mix(o.b.rgb*.55,o.c.rgb,pow(t,.8))*(.75+.5*fract(o.h.y*9.1)); vec3 e=mix(sd,up,.6)*(.55+.55*t)+la*(.4+.4*t);
  #ifdef SUN
  e+=sun*(.34+.38*uSunDir.y+vec3(1.,.95,.6)*pow(clamp(dot(-V,uSunDir),0.,1.),3.)*t*.8)*(.5+.5*t);
  #endif
  vC=alb*e; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const SOFT_F = OUT + SHADE + 'in vec3 vC; in vec4 vQ; void main(){ o=vQ.w>.5?vec4(0.,0.,0.,shadeOf(vQ.xyz,vQ.w-1.)):vec4(vC*uGain,1.); }';

// ---- what each kind of ground is made of
// how high ground laid as one grid is as you SEE it: on its own triangles, not on the smooth height they were taken from. For Geo.surf((u, v) => [x0 + w * u, height, z0 + d - d * v], nx, nz)
export const meshed = (height, [x0, z0], [w, d], nx, nz) => (x, z) => { const a = w / nx, b = d / nz, u = max(0, min(nx - .001, (x - x0) / a)), v = max(0, min(nz - .001, (z0 + d - z) / b)), i = floor(u), j = floor(v), f = u - i, g = v - j, y = (p, q) => height(x0 + (i + p) * a, z0 + d - (j + q) * b), A = y(0, 0), C = y(1, 1); return f > g ? A + (y(1, 0) - A) * (f - g) + (C - A) * g : A + (y(0, 1) - A) * (g - f) + (C - A) * f; };
const s = (n, r, a, b, o = {}) => ({ n, r, a, b, ...o }), LEAFY = [[.42, .13, .03], [.62, .34, .06], [.30, .20, .05], [.50, .07, .03]];
export const KINDS = {
  // roofing felt: mineral grit washed off it, leaves and moss in the corners, bits of wire, bottle caps
  felt: { grit: [s(.34, .011, [.16, .16, .19], [.34, .32, .32], { dust: .2 }), s(.10, .013, [.42, .38, .33], [.55, .50, .42], { nook: .6 })], stone: [s(.10, .028, [.44, .41, .38], [.30, .30, .33], { flat: .7 }), s(.07, .015, [.70, .52, .14], [.60, .12, .08], { flat: .28, shine: .8 })],
    plate: [s(1, .056, LEAFY[0], LEAFY[1], { wide: 1, loose: 1, curl: .8, nook: .55 }), s(.16, .10, [.05, .05, .06], [.30, .17, .08], { wide: .05, curl: .5 })], tuft: [s(.75, .035, [.05, .085, .02], [.13, .19, .045], { wide: 2.2, lean: .9, nook: .9, stiff: .8 }), s(.10, .11, [.07, .10, .03], [.20, .24, .08], { wide: .8, lean: .4, nook: 1 })], under: { l: 'blister', tile: .34, bump: .85, tint: .75, deep: .02, mean: .36 } },
  sand: { grit: [s(.42, .012, [.52, .34, .22], [.34, .20, .14], { dust: .5 }), s(.22, .016, [.62, .46, .34], [.24, .15, .12], { dust: .4 })], stone: [s(.42, .040, [.50, .27, .17], [.36, .20, .15], { flat: .8, dust: .5 }), s(.26, .058, [.60, .38, .26], [.28, .17, .14], { flat: .7, dust: .6 })],
    plate: [s(.10, .10, [.30, .20, .12], [.50, .38, .24], { wide: .05, curl: .9 }), s(.05, .030, [.46, .32, .16], [.32, .20, .10], { wide: .7, loose: .8, curl: 1 })], tuft: [s(.12, .20, [.34, .24, .11], [.74, .56, .26], { wide: .7, lean: .45, stiff: .4 }), s(.06, .12, [.22, .20, .10], [.46, .42, .20], { wide: .8, lean: .8, stiff: .6 })], under: { l: 'ripple', tile: .30, bump: 1.1, tint: .55, deep: .035, mean: .56, patch: .85, rut: .7, track: 1 } },
  // wind-blown dune: almost nothing lies on it, and the ripples are what you see
  dune: { grit: [s(.10, .010, [.62, .44, .24], [.42, .28, .15], { dust: .7 }), s(.03, .014, [.30, .20, .13], [.22, .15, .11], {})], stone: [s(.03, .034, [.42, .27, .17], [.30, .19, .13], { dust: .6 }), s(.012, .055, [.52, .36, .22], [.34, .22, .15], { dust: .7 })], plate: [s(.05, .13, [.40, .28, .15], [.62, .48, .28], { wide: .04, curl: 1 }), s(.02, .05, [.60, .46, .24], [.42, .30, .15], { wide: .3, loose: .7, curl: 1 })], tuft: [s(.08, .34, [.44, .32, .13], [.88, .70, .32], { wide: .5, lean: .5, stiff: .1 }), s(.03, .22, [.36, .30, .12], [.70, .60, .26], { wide: .5, lean: .7, stiff: .2 })], under: { l: 'ripple', tile: .24, bump: 1.5, tint: .75, deep: .05, mean: .56, patch: .5, rut: 1.1, track: 1 } },
  // clay baked hard: plates with curled edges, flakes come loose, dust in the cracks
  hard: { grit: [s(.30, .010, [.62, .44, .32], [.42, .28, .20], { dust: .6 }), s(.10, .013, [.34, .22, .16], [.26, .17, .13], {})], stone: [s(.10, .030, [.52, .33, .23], [.38, .24, .18], { flat: .6, dust: .6 }), s(.05, .050, [.40, .24, .17], [.30, .19, .15], { flat: .6, dust: .5 })], plate: [s(.34, .034, [.66, .46, .34], [.50, .33, .24], { wide: 1.2, curl: 1 }), s(.05, .08, [.36, .25, .15], [.52, .40, .26], { wide: .05, curl: .8 })], tuft: [s(.05, .10, [.30, .24, .10], [.60, .50, .24], { wide: .8, lean: .8, stiff: .5 }), s(.03, .16, [.32, .22, .10], [.66, .50, .24], { wide: .7, lean: .5, stiff: .4 })], under: { l: 'playa', tile: .30, bump: 1.4, tint: .9, deep: .05, mean: .45 } },
  gravel: { grit: [s(1, .015, [.42, .39, .35], [.22, .21, .20], { dust: .2 }), s(.9, .021, [.52, .47, .40], [.30, .27, .25], { dust: .2 })], stone: [s(.65, .034, [.44, .40, .36], [.26, .25, .25], { flat: .8, dust: .2 }), s(.30, .048, [.36, .31, .28], [.50, .46, .41], { flat: .7, dust: .3 })], plate: [s(.6, .054, LEAFY[0], LEAFY[1], { wide: 1, loose: 1, curl: .8, nook: .5 }), s(.06, .09, [.26, .19, .11], [.42, .32, .20], { wide: .05, curl: .7 })], tuft: [s(.12, .10, [.08, .11, .03], [.24, .28, .10], { wide: .8, lean: .6, nook: .4 }), s(.30, .03, [.05, .08, .02], [.12, .17, .05], { wide: 2, lean: .9, nook: .9, stiff: .8 })], under: { l: 'scree', tile: .72, bump: 1.3, tint: .7, deep: .03, mean: .46, rut: .7 } },
  // a dirt road: loose bits in the ground's own colour, and what wheels have done to it
  track: { grit: [s(.70, .014, [.52, .42, .34], [.34, .26, .21], { dust: 1 }), s(.50, .020, [.44, .33, .26], [.30, .22, .18], { dust: .9 })], stone: [s(.42, .040, [.48, .36, .28], [.32, .24, .20], { flat: .7, dust: .9 }), s(.14, .058, [.40, .28, .22], [.52, .42, .34], { flat: .65, dust: .9 })], plate: [s(.06, .09, [.36, .26, .15], [.54, .42, .26], { wide: .05, curl: .7 })], tuft: [s(.05, .14, [.32, .24, .11], [.72, .58, .28], { wide: .7, lean: .6, stiff: .4, nook: 1 })], under: { l: 'scree', tile: .62, bump: .9, tint: .5, deep: .03, mean: .46, rut: 1.15 } },
  // broken black lava: sharp, dark, with a dull shine
  basalt: { grit: [s(1, .017, [.075, .068, .070], [.040, .038, .042], { dust: .12 }), s(.9, .024, [.11, .090, .085], [.055, .050, .052], { dust: .15 })], stone: [s(.70, .046, [.070, .064, .068], [.038, .036, .040], { flat: .95, dust: .22, shine: .10 }), s(.42, .082, [.090, .076, .074], [.046, .042, .046], { flat: .85, dust: .3, shine: .10 })], plate: [s(.08, .09, [.40, .30, .18], [.58, .46, .28], { wide: .05, curl: .9 }), s(0, .03, [.3, .2, .1], [.3, .2, .1])], tuft: [s(.14, .22, [.36, .28, .12], [.82, .68, .34], { wide: .6, lean: .5, stiff: .3 }), s(.08, .11, [.26, .24, .12], [.56, .54, .28], { wide: .8, lean: .8, stiff: .5 })], under: { l: 'scree', tile: .46, bump: 1.7, tint: .8, deep: .05, mean: .46, rut: .55 } },
  // white gypsum: a brittle crust, broken into plates, soft drifts between
  gypsum: { grit: [s(.46, .012, [.90, .88, .84], [.66, .62, .58], { dust: .5 }), s(.20, .018, [.80, .72, .64], [.52, .44, .38], { dust: .4 })], stone: [s(.22, .040, [.90, .87, .83], [.66, .60, .55], { flat: .55, dust: .5, shine: .12 }), s(.12, .070, [.78, .70, .62], [.92, .90, .87], { flat: .5, dust: .5, shine: .12 })], plate: [s(.26, .040, [.94, .92, .88], [.78, .73, .68], { wide: 1.3, curl: .7 }), s(.04, .10, [.42, .33, .22], [.60, .50, .36], { wide: .05, curl: .9 })], tuft: [s(.10, .17, [.40, .36, .20], [.84, .78, .50], { wide: .6, lean: .55, stiff: .3 }), s(.04, .10, [.30, .32, .18], [.58, .60, .36], { wide: .8, lean: .9, stiff: .6 })], under: { l: 'crust', tile: .56, bump: 1.35, tint: .95, deep: .03, mean: .62, rut: .8, track: 1 } },
  // the river's own ground: damp sand, washed stones, green coming up through it
  wash: { grit: [s(.55, .015, [.34, .25, .18], [.52, .42, .32], { dust: .3 }), s(.35, .022, [.42, .37, .32], [.24, .20, .18], { dust: .2 })], stone: [s(.42, .050, [.46, .40, .34], [.30, .25, .22], { flat: .6, dust: .15, shine: .06 }), s(.26, .078, [.38, .29, .24], [.54, .48, .41], { flat: .55, dust: .2, shine: .06 })], plate: [s(.16, .13, [.34, .27, .18], [.54, .46, .34], { wide: .06, curl: .8 }), s(.18, .034, [.40, .34, .12], [.26, .22, .08], { wide: .6, loose: .8, curl: .9 })], tuft: [s(.9, .26, [.085, .12, .035], [.40, .44, .15], { wide: .8, lean: .45, stiff: .2 }), s(.8, .14, [.075, .11, .035], [.26, .34, .10], { wide: 1.1, lean: .8, stiff: .4 })], under: { l: 'scree', tile: .42, bump: 1.2, tint: .7, deep: .03, mean: .46, rut: 1 } },
  // red clay: heavy, lumpy, pressed by wheels
  clay: { grit: [s(.55, .016, [.36, .10, .055], [.22, .065, .040], { dust: .5 }), s(.35, .024, [.42, .14, .075], [.26, .080, .050], { dust: .4 })], stone: [s(.34, .044, [.34, .10, .060], [.24, .070, .045], { flat: .75, dust: .5 }), s(.12, .070, [.40, .16, .10], [.22, .10, .075], { flat: .65, dust: .5 })], plate: [s(.30, .036, [.42, .13, .070], [.30, .090, .050], { wide: 1.2, curl: .9 }), s(.06, .10, [.38, .26, .15], [.54, .42, .26], { wide: .05, curl: .8 })], tuft: [s(.16, .17, [.28, .20, .08], [.70, .54, .24], { wide: .7, lean: .5, stiff: .3 }), s(.08, .09, [.16, .15, .06], [.38, .36, .15], { wide: .9, lean: .9, stiff: .6 })], under: { l: 'playa', tile: .42, bump: 1.4, tint: .9, deep: .06, mean: .45, rut: 1.6 } },
  leaves: { grit: [s(.12, .010, [.14, .10, .07], [.24, .18, .12], { dust: .3 }), s(0, .01, [.1, .1, .1])], stone: [s(.05, .040, [.30, .29, .27], [.20, .20, .19], { flat: .7, dust: .2 }), s(0, .01, [.1, .1, .1])], plate: [s(1, .046, LEAFY[0], LEAFY[1], { wide: 1, loose: 1, curl: .9 }), s(.8, .040, LEAFY[2], LEAFY[3], { wide: .9, loose: 1, curl: .9 })], tuft: [s(.10, .09, [.05, .09, .02], [.16, .24, .06], { wide: .9, lean: .6 }), s(0, .01, [.1, .1, .1])] },
  // under old trees where no leaves are falling: last year's leaves gone to brown lace, twigs, cones and acorns, cushions of moss
  duff: { grit: [s(.16, .011, [.13, .10, .065], [.24, .19, .12], { dust: .3 }), s(.10, .016, [.30, .20, .11], [.20, .13, .07])], stone: [s(.10, .046, [.30, .30, .28], [.20, .21, .20], { flat: .7, dust: .3 }), s(.09, .024, [.34, .22, .10], [.22, .15, .06], { flat: 1.1, shine: .1 })], plate: [s(.42, .042, [.26, .16, .08], [.40, .27, .13], { wide: .9, loose: .9, curl: .9 }), s(.34, .125, [.17, .12, .08], [.30, .22, .15], { wide: .045, curl: .7, loose: .25 })], tuft: [s(.62, .042, [.06, .11, .020], [.20, .31, .055], { wide: 2.1, lean: .9, stiff: .8 }), s(.10, .12, [.07, .12, .03], [.22, .34, .10], { wide: .8, lean: .55 })] },
  // snow: crusted lumps kicked up, twigs, needles
  snow: { grit: [s(.40, .014, [.78, .84, .94], [.88, .92, .98], { dust: .6 }), s(.10, .010, [.24, .17, .12], [.14, .10, .08])], stone: [s(.16, .046, [.80, .86, .95], [.90, .93, .98], { flat: .55, dust: .7 }), s(.03, .050, [.30, .30, .33], [.20, .20, .23], { flat: .7, dust: .8 })], plate: [s(.14, .11, [.16, .10, .06], [.26, .17, .10], { wide: .05, curl: .9 }), s(.16, .030, [.10, .14, .05], [.22, .14, .06], { wide: .10, curl: .5 })], tuft: [s(.04, .13, [.40, .34, .20], [.72, .62, .38], { wide: .6, lean: .5, stiff: .3 }), s(0, .01, [.1, .1, .1])], under: { l: 'crust', tile: .30, bump: .8, tint: .35, deep: .03, mean: .62, track: 1 } },
  // snow that feet have packed: frozen crumbs, grit thrown down against the ice, a straw or two carried on boots
  packed: { grit: [s(.62, .012, [.74, .79, .87], [.86, .90, .96], { dust: .4 }), s(.13, .009, [.30, .25, .21], [.46, .40, .34], { dust: .4 })], stone: [s(.15, .036, [.82, .87, .95], [.90, .94, .99], { flat: .5, dust: .6, shine: .08 }), s(.05, .018, [.30, .26, .23], [.42, .37, .32], { flat: .7, dust: .6 })], plate: [s(.10, .085, [.60, .46, .20], [.78, .62, .30], { wide: .05, curl: .5, loose: .2 }), s(.05, .10, [.16, .10, .06], [.28, .18, .11], { wide: .05, curl: .8 })], under: { l: 'packed', tile: .52, bump: 1.25, tint: .85, deep: .05, mean: .62 } },
  // straw thrown down on it where people stand
  straw: { grit: [s(.30, .011, [.72, .77, .85], [.84, .88, .94], { dust: .4 }), s(.35, .010, [.44, .33, .16], [.60, .47, .24], { dust: .1 })], stone: [s(.10, .034, [.76, .82, .92], [.86, .91, .97], { flat: .5, dust: .5 }), s(0, .01, [.1, .1, .1])], plate: [s(1, .13, [.62, .45, .17], [.86, .68, .32], { wide: .045, curl: .45, loose: .25 }), s(1, .095, [.50, .36, .15], [.74, .58, .28], { wide: .05, curl: .6, loose: .3 })], tuft: [s(.30, .05, [.52, .38, .16], [.82, .66, .32], { wide: 1.6, lean: 1, stiff: .6 }), s(0, .01, [.1, .1, .1])], under: { l: 'packed', tile: .52, bump: 1.1, tint: .85, deep: .04, mean: .62 } },
  // a lawn in a town: clover in patches, fine short grass between, a fallen leaf or two
  lawn: { grit: [s(.06, .012, [.24, .18, .11], [.16, .12, .07], { dust: .3 }), s(0, .01, [.1, .1, .1])], stone: [s(.012, .030, [.42, .39, .35], [.30, .28, .25], { flat: .7, dust: .4 }), s(0, .01, [.1, .1, .1])], plate: [s(1, .021, [.070, .165, .050], [.115, .230, .080], { wide: 1.05, curl: .22 }), s(.10, .038, [.46, .44, .10], [.60, .40, .10], { wide: .9, curl: .9, loose: .9 })], tuft: [s(1, .055, [.05, .115, .025], [.17, .30, .075], { wide: 1.5, lean: .9, stiff: .4 }), s(.45, .095, [.055, .12, .028], [.26, .36, .10], { wide: .9, lean: .55 })], under: { l: 'grass', tile: 1.15, bump: 1.1, tint: .30, deep: .035, mean: .27 } },
  // under trees: thin grass, last year's leaves, twigs, acorns, and long grass round whatever stands there
  shade: { grit: [s(.40, .012, [.20, .14, .085], [.13, .09, .055], { dust: .3 }), s(.12, .010, [.34, .24, .14], [.24, .17, .10])], stone: [s(.26, .0145, [.36, .24, .10], [.46, .34, .14], { flat: 1, shine: .2, nook: .7 }), s(.05, .034, [.36, .33, .30], [.26, .24, .21], { flat: .7, dust: .4 })], plate: [s(.85, .042, [.34, .20, .08], [.52, .38, .14], { wide: .9, curl: 1, loose: .9 }), s(.35, .11, [.17, .115, .07], [.30, .21, .13], { wide: .05, curl: .8 })], tuft: [s(.7, .085, [.045, .10, .025], [.16, .27, .075], { wide: 1.1, lean: .8, stiff: .3 }), s(1, .22, [.05, .11, .028], [.25, .36, .11], { wide: .8, lean: .5, nook: 1 })] },
  // a play yard: pale trodden dust with grit, a few leaves blown in
  yard: { grit: [s(.55, .011, [.56, .46, .34], [.40, .32, .23], { dust: .6 }), s(.30, .015, [.62, .58, .52], [.42, .38, .33], { dust: .3 })], stone: [s(.14, .026, [.52, .47, .41], [.38, .34, .29], { flat: .7, dust: .5 }), s(0, .01, [.1, .1, .1])], plate: [s(.16, .040, [.40, .36, .10], [.56, .38, .12], { wide: .9, curl: .9, loose: .9, nook: .3 }), s(.06, .09, [.26, .19, .12], [.40, .30, .20], { wide: .05, curl: .8 })], tuft: [s(.10, .07, [.06, .11, .03], [.24, .30, .10], { wide: 1.2, lean: .9, nook: .8 }), s(0, .01, [.1, .1, .1])], under: { l: 'dirt', tile: .75, bump: .9, tint: .5, deep: .025, mean: .22, track: 1 } },
  // a fairground: earth trodden hard, wood chips and straw thrown down on it, and what people drop: tickets, wrappers, corks
  fair: { grit: [s(.50, .013, [.30, .20, .13], [.20, .13, .085], { dust: .5 }), s(.42, .017, [.62, .44, .25], [.46, .31, .17], { dust: .2 })], stone: [s(.16, .034, [.38, .32, .27], [.26, .22, .19], { flat: .65, dust: .5 }), s(.10, .016, [.66, .46, .26], [.72, .52, .16], { flat: .8, shine: .3 })], plate: [s(.85, .105, [.62, .45, .17], [.84, .66, .30], { wide: .045, curl: .5, loose: .3 }), s(.34, .036, [.88, .20, .12], [.92, .86, .66], { wide: .55, curl: .35, loose: .75, nook: .4 })], tuft: [s(.30, .07, [.05, .085, .03], [.17, .22, .07], { wide: 1.3, lean: .95, stiff: .5, nook: .85 }), s(.06, .05, [.52, .38, .16], [.82, .66, .32], { wide: 1.6, lean: 1, stiff: .6 })], under: { l: 'trod', tile: .62, bump: 1.15, tint: .42, deep: .035, mean: .16, rut: .75 } },
  // the edge of it and the meadow beyond: long grass gone to seed, trampled where people cut across, the first leaves down
  meadow: { grit: [s(.10, .012, [.24, .17, .11], [.16, .11, .07], { dust: .4 }), s(0, .01, [.1, .1, .1])], stone: [s(.03, .040, [.34, .31, .28], [.24, .22, .20], { flat: .7, dust: .4 }), s(0, .01, [.1, .1, .1])], plate: [s(.42, .044, LEAFY[1], LEAFY[0], { wide: .9, curl: .9, loose: .8 }), s(.16, .10, [.50, .38, .16], [.72, .56, .28], { wide: .045, curl: .6, loose: .3 })], tuft: [s(1, .15, [.055, .105, .038], [.20, .28, .10], { wide: 1.1, lean: .8, stiff: .2 }), s(.75, .30, [.06, .10, .04], [.40, .40, .20], { wide: .7, lean: .4, stiff: 0 })] },
  // a little snow blown over ice
  rime: { grit: [s(.55, .010, [.78, .86, .96], [.90, .94, .99], { dust: .3 }), s(.18, .014, [.70, .82, .95], [.86, .92, .99], { shine: .3 })], stone: [s(.05, .030, [.72, .84, .96], [.86, .92, .98], { flat: .5, shine: .25 }), s(0, .01, [.1, .1, .1])], plate: [s(.03, .10, [.16, .10, .06], [.28, .18, .11], { wide: .05, curl: .8 }), s(0, .01, [.1, .1, .1])] },
  earth: { grit: [s(.42, .013, [.20, .14, .09], [.32, .24, .16], { dust: .4 }), s(.20, .018, [.36, .31, .25], [.24, .20, .16], { dust: .3 })], stone: [s(.14, .036, [.34, .30, .26], [.24, .20, .17], { flat: .7, dust: .4 }), s(.05, .055, [.40, .37, .33], [.28, .25, .23], { flat: .6, dust: .4 })], plate: [s(.45, .075, [.58, .44, .18], [.74, .60, .28], { wide: .045, curl: .6, loose: .3 }), s(.14, .040, LEAFY[2], LEAFY[0], { wide: 1, loose: 1, curl: .9 })], tuft: [s(.12, .08, [.05, .09, .02], [.18, .26, .07], { wide: .9, lean: .6 }), s(.06, .05, [.05, .08, .02], [.13, .19, .05], { wide: 1.4, lean: .9 })], under: { l: 'playa', tile: .36, bump: .7, tint: .4, deep: .02, mean: .45 } },
  // the moon: no wind, so every stone sits sharp where it fell
  dust: { grit: [s(.70, .013, [.17, .165, .16], [.10, .098, .095], { dust: .5 }), s(.35, .020, [.20, .195, .19], [.085, .083, .082], { dust: .3 })], stone: [s(.36, .046, [.17, .165, .16], [.095, .092, .09], { flat: .8, dust: .45 }), s(.18, .080, [.20, .195, .185], [.10, .098, .095], { flat: .75, dust: .5 })] },
  // broken rock with no weather to round it: rims of young craters, the floor of a lava tube
  slag: { grit: [s(.90, .016, [.19, .185, .18], [.095, .092, .09], { dust: .35 }), s(.60, .024, [.22, .215, .205], [.11, .108, .104], { dust: .3 })], stone: [s(.70, .055, [.19, .185, .175], [.10, .097, .094], { flat: .85, dust: .35 }), s(.34, .105, [.22, .212, .20], [.12, .117, .112], { flat: .8, dust: .4 })] },
  // chips off a wall of ice, and frost between them
  frost: { grit: [s(.80, .013, [.42, .62, .74], [.66, .82, .90], { dust: .2, shine: .5 }), s(.40, .019, [.30, .52, .68], [.55, .75, .86], { dust: .1, shine: .8 })], stone: [s(.42, .044, [.30, .52, .66], [.58, .78, .88], { flat: .8, dust: .1, shine: .8 }), s(.20, .085, [.24, .46, .62], [.50, .72, .84], { flat: .75, dust: .15, shine: .8 })] },
  setts: { grit: [s(.10, .009, [.24, .23, .23], [.40, .37, .33], { dust: .3 }), s(.04, .012, [.50, .46, .40], [.30, .28, .26])], stone: [s(.010, .016, [.70, .52, .14], [.60, .12, .08], { flat: .28, shine: .8 }), s(0, .01, [.1, .1, .1])], plate: [s(.6, .052, LEAFY[0], LEAFY[1], { wide: 1, loose: 1, curl: .8, nook: .6 }), s(.04, .035, [.66, .62, .54], [.48, .44, .38], { wide: 1.3, loose: 1, curl: .4, nook: .5 })], tuft: [s(.40, .035, [.05, .085, .02], [.14, .20, .05], { wide: 1.6, lean: .9, nook: .9 }), s(0, .01, [.1, .1, .1])] },
  grass: { grit: [s(.03, .012, [.30, .27, .22], [.20, .17, .13]), s(0, .01, [.1, .1, .1])], plate: [s(.10, .040, LEAFY[1], LEAFY[2], { wide: 1, loose: .8, curl: .9 }), s(.05, .10, [.22, .15, .09], [.34, .25, .15], { wide: .05, curl: .8 })], tuft: [s(.8, .09, [.035, .085, .02], [.12, .24, .06], { wide: 1, lean: .6 }), s(.35, .12, [.05, .10, .025], [.22, .30, .09], { wide: .8, lean: .5 })] },
  // bare hard floors: next to nothing but what the wind brought
  boards: { grit: [s(.06, .009, [.30, .26, .22], [.46, .40, .32]), s(0, .01, [.1, .1, .1])], stone: [s(.012, .016, [.70, .52, .14], [.14, .34, .42], { flat: .28, shine: .8 }), s(0, .01, [.1, .1, .1])], plate: [s(.7, .052, LEAFY[0], LEAFY[1], { wide: 1, loose: 1, curl: .8, nook: .7 }), s(.05, .05, [.05, .05, .06], [.62, .58, .50], { wide: .06, curl: .4 })] },
  concrete: { grit: [s(.70, .014, [.46, .45, .43], [.30, .29, .28], { dust: .4 }), s(.40, .020, [.50, .48, .44], [.35, .33, .31], { nook: .4 })], stone: [s(.24, .036, [.46, .44, .41], [.33, .32, .30], { flat: .75, dust: .3 }), s(.10, .05, [.56, .22, .13], [.42, .17, .12], { flat: .7, dust: .2 })], plate: [s(.24, .13, [.24, .13, .07], [.36, .20, .10], { wide: .05, curl: .3 }), s(.10, .038, [.62, .48, .30], [.50, .38, .22], { wide: .7, loose: .8, curl: .7, nook: .4 })], under: { l: 'blister', tile: .22, bump: .8, tint: .8, deep: .01, mean: .36, patch: .3 } }
};
