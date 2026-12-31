// Footprints of something very heavy: a hollow with four toes, a rim pushed up round it, and water that finds its way in after a while and shows the sky.
//   const T = new Treads(R, { max: 90, height: (x, z) => y });   T.put(x, z, r, ry, wet)   r: metres across the middle, wet: 0 dry ground .. 1 marsh   T.update(dt)   T.near(x, z) -> { x, z, r, age } or null
import * as THREE from 'three';
import { COMMON, SUN } from './glsl.js';
const { hypot, min, PI, sin, cos } = Math;
export class Treads {
  constructor(R, o = {}) {
    this.R = R; this.o = o; const N = this.max = o.max || 90, g = this.g = new THREE.InstancedBufferGeometry(), P = [], I = [], n = 7; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(i / n * 2 - 1, 0, j / n * 2 - 1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); this.L = [];
    const a = (k, s) => { const q = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); return q; }; this.a = a('aA', 4); this.b = a('aB', 4); g.instanceCount = 0; this.n = 0; const u = { uNow: this.now = { value: 0 } }; for (const k of ['uTime', 'uWind', 'uGain', 'uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK', 'uVis', 'uBounce', 'uGround', 'uMap', 'uCloudSh']) u[k] = R.U[k];
    // aA: x, z, which way, how large. aB: when, how wet
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12, uniforms: u, defines: { SOFT4: 1 }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: COMMON + SUN + `in vec4 aA,aB; out vec2 vQ; out vec3 vP; flat out vec4 vA; uniform float uNow; void main(){ float s=sin(aA.z),c=cos(aA.z); vec2 q=position.xz*1.55; vQ=q; vec2 w=vec2(q.x*c+q.y*s,-q.x*s+q.y*c)*aA.w+aA.xy; vP=vec3(w.x,groundY(w)+.035,w.y); vA=vec4(aA.z,aA.w,uNow-aB.x,aB.y); vec4 v=viewMatrix*vec4(vP,1.); vP.y+=min(.12,-v.z*.0016); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: COMMON + SUN + `in vec2 vQ; in vec3 vP; flat in vec4 vA; out vec4 o; uniform float uGain;
        // how deep: the pad of the foot and four toes in front of it. Under 0 is hollow, over 0 the rim
        float D(vec2 q){ float n=vn(q*3.+vA.x*7.)*.12+vn(q*9.)*.05; float d=length(q*vec2(1.02,.98))-.82; for(int i=0;i<4;i++){ float a=(float(i)-1.5)*.52; d=min(d,length(q-vec2(sin(a)*.86,cos(a)*.92))-.24); } d+=n-.05; return -smoothstep(.10,-.16,d)+.55*smoothstep(-.02,.10,d)*smoothstep(.42,.12,d); }
        void main(){ float h=D(vQ),e=.05; vec2 g=vec2(D(vQ+vec2(e,0.))-h,D(vQ+vec2(0.,e))-h)/e; float s=sin(vA.x),c=cos(vA.x); g=vec2(g.x*c+g.y*s,-g.x*s+g.y*c); vec3 N=normalize(vec3(-g.x*.42,1.,-g.y*.42)); float age=vA.z,k=smoothstep(0.,.05,age)*smoothstep(170.,130.,age)*smoothstep(.02,.22,abs(h)); float sh=sunShadow(vP,vec3(0.,1.,0.)); vec3 sky=skyLight(N,skyVis(vP,.2)); vec3 soil=mix(vec3(.130,.105,.066),vec3(.090,.074,.048),vA.w)*(.7+.6*vn(vP.xz*7.)); vec3 col=soil*(uSunCol*sh*max(0.,dot(N,uSunDir))+sky*mix(1.,.62,smoothstep(0.,-.8,h))); float a=k*mix(.50,.82,smoothstep(0.,-.5,h));
        // water comes in from below
        float lv=-.92+.62*smoothstep(4.,38.,age)*vA.w,w=smoothstep(.03,-.03,h-lv)*step(.02,vA.w); if(w>.0){ vec3 V=normalize(cameraPosition-vP); vec2 r=vec2(vn(vP.xz*3.+uTime*.5),vn(vP.xz*3.-uTime*.4+9.))-.5; vec3 Nw=normalize(vec3(r.x*.05,1.,r.y*.05)),R=reflect(-V,Nw); float F=.05+.95*pow(1.-clamp(dot(V,Nw),0.,1.),4.); vec3 wc=mix(soil*.35*(uSunCol*sh+sky),skyLight(R,vec4(0.,.5,0.,1.))*1.1,F)+uSunCol*sh*pow(max(0.,dot(R,uSunDir)),420.)*14.; col=mix(col,wc,w); a=mix(a,k,w); } o=vec4(min(col*uGain,vec3(40.))*a,a); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.userData.noRain = this.mesh.userData.noMirror = true; (R.root || R.scene).add(this.mesh);
  }
  put(x, z, r, ry, wet = .6) { const i = this.n++ % this.max, q = this.L[i] ||= {}; Object.assign(q, { x, z, r, ry, wet, t: this.now.value }); this.a.array.set([x, z, ry, r], i * 4); this.b.array.set([q.t, wet, 0, 0], i * 4); this.a.needsUpdate = this.b.needsUpdate = true; this.g.instanceCount = min(this.n, this.max); return q; }
  // prints nearest to a place, for what bends the grass there and what lives in them
  close(x, z, n, out = []) { out.length = 0; for (const q of this.L) { const d = hypot(q.x - x, q.z - z); if (d > 26) continue; q.d = d; let i = out.length; while (i && out[i - 1].d > d) i--; if (i < n) { out.splice(i, 0, q); if (out.length > n) out.pop(); } } return out; }
  update(dt) { this.now.value += dt; }
}
void PI; void sin; void cos;
