// What feet and wheels do to dust where there is no wind: marks that stay, pressed in and lit by the sun, and grains that fly in clean arcs and drop.
//   const P = new Prints(R, { height: (x, z) => y, max: 5000, dark: .10 });      dark: how much darker the pressed ground is, so that a track is still seen from far off   P.boot(x, z, ry, left)   P.rut(tag, x, z, half)   P.line(tag, x, z, half, depth)
//   const G = new Grit(R, { count: 900, g: 1.75 });   G.throw(x, y, z, vx, vy, vz, { size, c, soft })   G.update(dt)
import * as THREE from 'three';
const { hypot, atan2, random, max, min, sqrt } = Math, V3 = v => new THREE.Vector3(...v);
const inst = (g, k, n, count) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
export class Prints {
  constructor(R, o) {
    this.R = R; this.o = o; const N = this.max = o.max || 4000, g = this.g = new THREE.InstancedBufferGeometry(); this.n = 0; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]); this.a = inst(g, 'aA', 4, N); this.b = inst(g, 'aB', 4, N); this.c = inst(g, 'aC', 4, N); g.instanceCount = 0;
    // aA: the middle and which way it points. aB: half width, half length, kind (0 boot, 1 rut, 2 groove), along. aC: how the ground leans (x, z), strength, left or right
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uSunDir: R.U.uSunDir },
      vertexShader: `in vec4 aA,aB,aC; out vec2 vQ; out vec4 vB; flat out vec3 vS; out float vF; uniform vec3 uSunDir; void main(){ float s=sin(aA.w),c=cos(aA.w); vec2 q=position.xz*aB.xy; vec2 w=vec2(q.x*c+q.y*s,-q.x*s+q.y*c); vec3 p=vec3(aA.x+w.x,aA.y+w.x*aC.x+w.y*aC.y+.018,aA.z+w.y); vQ=position.xz; vB=vec4(aB.xy,aB.z,aB.w+q.y); vec4 v=viewMatrix*vec4(p,1.); p.y+=min(.05,-v.z*.0012); v=viewMatrix*vec4(p,1.); vS=vec3(uSunDir.x*c-uSunDir.z*s,uSunDir.y,uSunDir.x*s+uSunDir.z*c); vF=aC.z*smoothstep(130.,45.,-v.z); if(aC.w<0.) vQ.x=-vQ.x,vS.x=-vS.x; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; in vec2 vQ; in vec4 vB; flat in vec3 vS; in float vF; out vec4 o;
        float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        // how deep: a boot with ribs across the sole, a wheel's chevrons, or a plain groove, each with a little wall pushed up round it
        float D(vec2 q){ if(vB.z<.5){ vec2 p=q*vec2(1.18,1.12); p.x+=.10*p.y; float w=.60+.16*smoothstep(-.2,.6,p.y)-.10*smoothstep(-.3,-.9,p.y); float d=length(vec2(p.x/w,p.y/.95)); d=max(d,length(vec2(p.x/w,p.y))*.98); float rib=smoothstep(-.35,.35,sin(p.y*22.))*.34*step(d,.92)*smoothstep(.02,.10,abs(p.y+.22)); return -smoothstep(1.0,.86,d)*(1.-rib)+.42*exp(-pow((d-1.10)/.10,2.)); }
          float x=abs(q.x); if(vB.z<1.5){ float c=smoothstep(-.3,.3,sin((vB.w+x*vB.x*1.1)*26.)); return -smoothstep(.95,.58,x)*(.62+.38*c)+.34*exp(-pow((x-.88)/.12,2.))*(.2+1.3*n(vec2(vB.w*7.,q.x*2.))); }
          return -smoothstep(.66,.18,x)+.75*exp(-pow((x-.76)/.15,2.))*(.6+.8*n(vec2(vB.w*9.,q.x*3.))); }
        void main(){ vec2 e=vec2(.03,0.); vec2 s=vB.z<.5?vec2(1.,1.):vec2(1.,0.); float d=D(vQ); vec2 g=vec2(D(vQ+e)-D(vQ-e),vB.z<1.5?D(vQ+e.yx)-D(vQ-e.yx):0.)/(.06*max(vB.xy,vec2(.02)));
          if(vB.z>.5&&vB.z<1.5) g.y=(smoothstep(-.3,.3,sin((vB.w+.012+abs(vQ.x)*vB.x*1.1)*26.))-smoothstep(-.3,.3,sin((vB.w-.012+abs(vQ.x)*vB.x*1.1)*26.)))*-.38/.024*smoothstep(.86,.70,abs(vQ.x)); float k=vB.z<.5?.030:vB.z<1.5?.022:.045; vec3 N=normalize(vec3(-g.x*k,1.,-g.y*k)); float l=max(dot(N,vS),0.)/max(vS.y,.05); l=mix(1.,l,.78)*(1.+${(o.dark ?? .10).toFixed(2)}*d); /* far off a rib is thinner than a dot: what is left of a mark is its shade */ l=mix(l,1.-${((o.dark ?? .10) * .8).toFixed(2)},smoothstep(.22,.75,fwidth(vQ.x)+fwidth(vQ.y))); void(s);
          float ed=smoothstep(1.,.90,max(abs(vQ.x),vB.z<.5?abs(vQ.y):0.)); l=mix(1.,clamp(l,.10,1.85),clamp(vF*ed,0.,1.)); o=vec4(vec3(l*.5),1.); }` });
    m.fragmentShader = m.fragmentShader.replace(' void(s);', ''); this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.userData.noRain = true; (R.root || R.scene).add(this.mesh);
  }
  put(x, z, ry, hw, hl, kind, along, k, side, y) { const i = (this.n % this.max) * 4, h = this.o.height, e = .35, g = y ?? h(x, z), gx = y === undefined ? (h(x + e, z) - h(x - e, z)) / (2 * e) : 0, gz = y === undefined ? (h(x, z + e) - h(x, z - e)) / (2 * e) : 0; this.a.array.set([x, g, z, ry], i);
    this.b.array.set([hw, hl, kind, along % 60], i); this.c.array.set([gx, gz, k, side], i); this.n++; this.g.instanceCount = min(this.n, this.max); this.dirty = true; }
  boot(x, z, ry, left, k = 1) { this.put(x, z, ry, .105, .175, 0, 0, k, left ? -1 : 1); }
  // a wheel or a stick: a piece at a time, each joined to the last. tag: anything that remembers where it was
  line(tag, x, z, hw, kind = 2, k = 1, gap = .42) { const L = tag.rut; if (!L || hypot(L.x - x, L.z - z) > 5) { tag.rut = { x, z, s: L ? L.s : 0 }; return false; } const l = hypot(x - L.x, z - L.z); if (l < gap) return false; this.put((x + L.x) / 2, (z + L.z) / 2, atan2(x - L.x, z - L.z), hw, l * .5 + .012, kind, L.s + l / 2, k, 1); L.s = (L.s + l) % 60; L.x = x; L.z = z; return true; }
  lift(tag) { tag.rut = null; }
  update() { if (this.dirty) { this.dirty = false; this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true; } }
  // the last few, small enough to keep on the device
  save(n = 900) { const out = [], c = min(n, this.n, this.max), A = this.a.array, B = this.b.array, K = this.c.array; for (let q = 0; q < c; q++) { const i = ((this.n - c + q) % this.max) * 4; if (B[i + 2] > .5) continue; out.push(Math.round(A[i] * 50), Math.round(A[i + 2] * 50), Math.round(A[i + 3] * 40), K[i + 3] < 0 ? 1 : 0); } return out; }
  load(L) { for (let i = 0; i + 3 < (L?.length || 0); i += 4) this.boot(L[i] / 50, L[i + 1] / 50, L[i + 2] / 40, L[i + 3]); }
}
// grains: each is written once, when it leaves the ground. No air, so nothing slows or hangs: up, over and down, and gone where it lands
export class Grit {
  constructor(R, o = {}) {
    const n = this.n = o.count || 800, g = this.g = new THREE.InstancedBufferGeometry(); this.R = R; this.i = 0; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = inst(g, 'aP', 4, n); this.b = inst(g, 'aV', 4, n);
      this.c = inst(g, 'aC', 4, n); for (let i = 0; i < n; i++) this.a.array[i * 4 + 3] = -999; g.instanceCount = n; this.now = { value: 0 }; this.fill = { value: V3([.02, .025, .04]) };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { uNow: this.now, uG: { value: o.g ?? 1.75 }, uSunDir: R.U.uSunDir, uSunCol: R.U.uSunCol, uGain: R.U.uGain, uGround: R.U.uGround, uMap: R.U.uMap, uFill: this.fill, uTorP: o.lunar.u.uTorP, uTorD: o.lunar.u.uTorD, uTorC: o.lunar.u.uTorC },
      // aP: where and when it left. aV: how fast, and its size (under 0: a soft sheet of the finest dust). aC: colour and strength
      vertexShader: `precision highp float; in vec4 aP,aV,aC; uniform float uNow,uG; uniform vec4 uMap,uTorP,uTorD,uTorC; uniform sampler2D uGround; uniform vec3 uSunDir,uSunCol,uFill; out vec2 vQ; out vec4 vC; flat out float vK;
        void main(){ float t=uNow-aP.w; vec3 p=aP.xyz+aV.xyz*t; p.y-=.5*uG*t*t; vec4 g=textureLod(uGround,(p.xz-uMap.xy)*uMap.zw,0.); float soft=step(aV.w,0.),sz=abs(aV.w); vec4 v=viewMatrix*vec4(p,1.); float dead=step(p.y,g.r-.03)*step(.12,t)+step(t,-.001)+step(26.,t); sz*=mix(1.,1.+t*1.5,soft); sz=max(sz,-v.z*.0011); if(dead>0.||v.z>-.12){ gl_Position=vec4(2.,2.,2.,1.); vQ=vec2(0.); vC=vec4(0.); vK=0.; return; }
        float lit=smoothstep(-g.b,g.b,p.y-g.g); vec3 V=normalize(cameraPosition-p); float mu=dot(-V,uSunDir); vec3 tl=uTorP.xyz-p; float td=length(tl),tk=smoothstep(uTorD.w,uTorC.w,dot(-tl/td,uTorD.xyz))/(1.+td*td*uTorP.w); vC=vec4(aC.rgb*(uSunCol*lit*(.20+.55*pow(max(mu,0.),4.)+.12*max(-mu,0.))+uFill+uTorC.rgb*tk*.3),aC.a*mix(1.,exp(-t*.8),soft)); vK=soft*(1.+fract(aP.x*7.31+aP.z*3.77+aP.w*1.7)); vQ=position.xy; v.xy+=position.xy*sz; gl_Position=projectionMatrix*v; }`,
      fragmentShader: 'precision highp float; in vec2 vQ; in vec4 vC; flat in float vK; uniform float uGain; out vec4 o; void main(){ float r=length(vQ); float a; if(vK<.5) a=smoothstep(1.,.55,r); else { float q=fract(vK)*37.; vec2 p=mat2(cos(q),sin(q),-sin(q),cos(q))*vQ; float n=sin(p.x*4.3+q)*sin(p.y*3.7+q*1.7)+.55*sin(p.x*8.9-q*2.)*sin(p.y*7.3+q*3.1); a=max(0.,exp(-r*r*4.2)-.018*r-.012)*(.62+.38*n)*.42; } a*=vC.a; if(a<.004) discard; o=vec4(vC.rgb*a*uGain,a); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 18; this.mesh.userData.noRain = true; R.fx.add(this.mesh);
  }
  throw(x, y, z, vx, vy, vz, o = {}) { const i = (this.i = (this.i + 1) % this.n) * 4, c = o.c || [.40, .39, .375]; this.a.array.set([x, y, z, this.now.value], i); this.b.array.set([vx, vy, vz, o.soft ? -o.size : o.size || .018], i); this.c.array.set([c[0], c[1], c[2], o.a ?? 1], i); this.dirty = true; }
  // a ring or a fan of it. o: { n, speed, up, vx, vz, dir (radians), wide, size, soft }
  burst(x, y, z, o = {}) { const n = o.n || 14; for (let i = 0; i < n; i++) { const a = o.dir === undefined ? random() * 6.283 : o.dir + (random() - .5) * (o.wide ?? 1), k = (.35 + .65 * random()) * (o.speed || 1.4), s = i % 5 === 4 && o.soft !== 0;
    this.throw(x + Math.sin(a) * .08, y + .02, z + Math.cos(a) * .08, Math.sin(a) * k + (o.vx || 0), (.3 + .9 * random()) * (o.up || 1), Math.cos(a) * k + (o.vz || 0), { size: s ? (o.soft || .10) * (1 + random()) : (o.size || .016) * (.5 + random() * 1.3), soft: s, a: s ? .30 : .95, c: o.c }); } }
  update(dt) { this.now.value += dt; if (this.dirty) { this.dirty = false; this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true; } }
}
void max; void sqrt;
