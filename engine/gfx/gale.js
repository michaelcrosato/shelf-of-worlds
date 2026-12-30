// A sea that gets up: long steep waves with sharp crests and wide troughs, foam that breaks and is left behind in lace and streaks, light through the tops
// of the waves, and the beam of a lighthouse going over the water. One number, sea.rough, takes it from nothing to a full gale while people play.
//
//   new Sea(R, { ..., gale: {
//     waves: [[length, height, angle], ...],      // metres, metres, and the way they run in radians (0 is along x); the longest first
//     lee: (x, z) => 0..1.4,                      // how much of the storm gets in here: 1 in the open, little behind a mole, more where waves pile up
//     glsl: 'float lee(vec2 q){ ... }',           // the same thing again for the graphics card
//     wind: [x, z],                               // the way the wind goes: streaks of foam lie along it
//   } })
//   sea.rough = .8;                               // how rough, 0 .. 1
//   sea.great = { x, z, s, h }                    // one great wave: the way it runs, how far along it has come, how high. See greatWave
//   sea.lamp = { x, z, a, c: [r, g, b] }          // a beam that turns: where from, which way it points now, how bright on the water
//   sea.flash = 0 .. 1                            // lightning, seen in the water
//
// The same waves are worked out in the shader and in Sea.at(), so what floats sits in the water you see.
import * as THREE from 'three';
const { sin, cos, exp, sqrt, PI, hypot } = Math, SHARP = 1.5, MEAN = .3674, WARP = 5, STEP = 2.1;

export const GALE = o => /* glsl */`
uniform vec4 uGale,uGW[GALE],uGreat,uBm; uniform vec3 uBmC; uniform vec2 uGwind;
${o.glsl || 'float lee(vec2 q){ return 1.; }'}
// height and slope of the storm's waves. Each one is bent by the one before, so that no two crests are alike, and they come in groups
vec3 gale(vec2 q){ float l=uGale.x; if(l<.002) return vec3(0.); l*=lee(q); vec2 p=q; vec3 r=vec3(0.); for(int i=0;i<GALE;i++){ vec4 w=uGW[i]; float n=float(i),a=dot(w.xy,p)-w.w*uTime+n*${STEP.toFixed(2)},e=exp(${SHARP.toFixed(2)}*(sin(a)-1.)),d=${SHARP.toFixed(2)}*e*cos(a); float h=w.z*1.5*(1.+.35*sin(dot(w.xy,q)*.17-w.w*uTime*.085+n*1.3)); r+=vec3(e-${MEAN},w.xy*d)*h; p-=w.xy*(d*w.z*${WARP.toFixed(1)}); }
  if(uGreat.w>.01){ float u=dot(uGreat.xy,q)-uGreat.z,w=u>0.?6.:13.,e=uGreat.w*exp(-u*u/(w*w)); r+=vec3(e,uGreat.xy*(-2.*u/(w*w)*e)); } return r*l; }
vec3 beamOn(vec2 q){ vec2 r=q-uBm.xy; float al=abs(dot(r,uBm.zw)),ac=r.x*uBm.w-r.y*uBm.z,w=1.4+al*.055; return uBmC*exp(-ac*ac/(w*w)-al*.007)*smoothstep(3.,34.,al); }
#ifdef GALE_FS
// what shines through the top of a wave
vec3 galeBody(vec2 q,float crest,vec3 V,vec3 N,vec3 sky,vec3 shal){ vec3 b=beamOn(q); if(uGale.x<.002) return shal*b*.4; float t=smoothstep(.15,2.0,crest)*uGale.x,g=1.-clamp(V.y*2.2,0.,1.); return shal*((sky*1.5+vec3(.5,.62,.8)*uGale.w)*t*(.30+1.15*g)*uGale.z+b*(.30+t)); }
// foam: where a crest has broken it is white, and then it lies on the back of the wave as lace that gets thinner; and thin streaks down the wind
float galeFoam(vec2 q,float crest,float n,float fz,float dist){ float k=uGale.x*uGale.y; if(k<.01) return 0.; float le=lee(q); vec2 s=vec2(dot(q,uGwind),q.y*uGwind.x-q.x*uGwind.y); float lace=n*.42+fz*.58,f=0.;
  for(int i=0;i<2;i++){ vec4 w=uGW[i]; float T=6.2832/w.w,a=dot(w.xy,q)-w.w*uTime+float(i)*${STEP.toFixed(2)},ago=mod(1.5708-a,6.2832)/w.w; float br=smoothstep(.55,.74,vn(s*vec2(.055,.034)+vec2(float(i)*17.3,(uTime-ago)*.06)))*smoothstep(.35,1.1,le); float th=.30+ago*.115; f=max(f,br*exp(-ago*.30)*smoothstep(th,th+.24,lace)); float pre=T-ago; f=max(f,br*smoothstep(.55,.0,pre)*smoothstep(.36,.58,lace)); }
  float st=vn(vec2(s.x*.09-uTime*.25,s.y*1.15))*.62+vn(vec2(s.x*.21,s.y*2.9))*.38; f=max(f,smoothstep(.60,.82,st)*(.10+.6*fz)*.45*smoothstep(120.,25.,dist)*min(1.,le)); f+=smoothstep(.62,.98,crest*.13+lace*.80)*.42*min(1.,le); return min(1.,f*min(1.,k*1.25))*(.46+.68*lace); }
vec3 galeGlint(vec2 q,vec3 N,vec3 V){ vec3 b=beamOn(q); vec2 r=normalize(uBm.xy-q); vec3 h=normalize(normalize(vec3(r.x,.10,r.y))+V); return b*(pow(clamp(dot(N,h),0.,1.),60.)*2.2+pow(clamp(dot(N,h),0.,1.),9.)*.10); }
#endif
`;

export function galeUniforms(sea, o) {
  sea.gale = { lee: o.lee || (() => 1), w: o.waves.map(([l, h, a], i) => { const k = 2 * PI / l; return { k, x: cos(a) * k, z: sin(a) * k, h, w: sqrt(9.81 * k), i }; }) }; sea.rough = 0; sea.flash = 0;
    sea.great = { x: 1, z: 0, s: 0, h: 0 }; sea.lamp = { x: 0, z: 0, a: 0, c: [0, 0, 0] }; const l = hypot(...(o.wind || [1, 0])), w = (o.wind || [1, 0]).map(v => v / l), g = sea.gale; g.wind = w;
  return g.u = { uGale: { value: new THREE.Vector4(0, 1, 1, 0) }, uGW: { value: g.w.map(q => new THREE.Vector4(q.x, q.z, q.h, q.w)) }, uGreat: { value: new THREE.Vector4(1, 0, 0, 0) },
    uBm: { value: new THREE.Vector4(0, 0, 1, 0) }, uBmC: { value: new THREE.Vector3() }, uGwind: { value: new THREE.Vector2(...w) } };
}
// the numbers of this moment, on their way to the card (Sea.update calls it)
export function galeSet(sea) { const u = sea.gale.u, g = sea.great, l = sea.lamp; u.uGale.value.x = sea.rough; u.uGale.value.w = sea.flash; u.uGreat.value.set(g.x, g.z, g.s, g.h); u.uBm.value.set(l.x, l.z, sin(l.a), cos(l.a)); u.uBmC.value.set(...l.c); }
const OUT = [0, 0, 0];
export function galeAt(sea, x, z, t) {
  const G = sea.gale, L = G.lee(x, z) * sea.rough; let px = x, pz = z, y = 0, sx = 0, sz = 0;
    for (const w of G.w) { const a = w.x * px + w.z * pz - w.w * t + w.i * STEP, e = exp(SHARP * (sin(a) - 1)), d = SHARP * e * cos(a), h = w.h * 1.5 * (1 + .35 * sin((w.x * x + w.z * z) * .17 - w.w * t * .085 + w.i * 1.3));
    y += (e - MEAN) * h; sx += w.x * d * h; sz += w.z * d * h; const q = d * w.h * WARP; px -= w.x * q; pz -= w.z * q; }
  const g = sea.great; if (g.h > .01) { const u = g.x * x + g.z * z - g.s, w = u > 0 ? 6 : 13, e = g.h * exp(-u * u / (w * w)), s = -2 * u / (w * w) * e; y += e; sx += g.x * s; sz += g.z * s; } OUT[0] = y * L; OUT[1] = sx * L; OUT[2] = sz * L; return OUT;
}
// how fast the water itself moves at the surface here, and which way: forward on a crest, back in a trough
export function drift(sea, x, z, t = sea.R.time) { const G = sea.gale; if (!G || !(sea.rough > .001)) return [0, 0]; const L = G.lee(x, z) * sea.rough, w = G.w[0], k = sin(w.x * x + w.z * z - w.w * t) * w.h * w.w * .55 * L; return [w.x / w.k * k, w.z / w.k * k]; }
