// The soft shade under somebody's feet: what a lamp, a bright sky or a white room leaves out below you, where no sun throws a shadow. Without it people seem to float.
// One call for everybody near, two dark ovals for the feet and a wide faint one for the body, laid over the ground they stand on. It costs a phone next to nothing, so every step of quality has it.
//   const c = new Contact(R);   each frame: c.begin(camera position); c.put(person) for whoever is posed; c.end();
import { len3 } from '../fast.js';
import * as THREE from 'three';
import { COMMON } from './glsl.js';
import { B } from './figure.js';
const { min, max, hypot } = Math, L = B.footL * 12, Q = B.footR * 12, H = B.hips * 12, NEAR = 20;
export class Contact {
  constructor(R, cap = 48, o = {}) {
    const n = 3, g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(i / n * 2 - 1, 0, j / n * 2 - 1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); this.a = ['iP', 'iU', 'iF', 'iL', 'iR'].map(k => { const t = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, t); return t; }); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    // iP: the place and how large they are | iU: which way is up, and how much of it there is | iF: which way they face, and how high the hips are | iL, iR: each foot from the place, and how far it is off the ground
    const m = this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uGround: R.U.uGround, uMap: R.U.uMap, uHow: { value: o.how ?? 1 } },
      vertexShader: COMMON.replace('uniform float uTime; uniform vec4 uWind;', '') + /* glsl */`in vec4 iP,iU,iF,iL,iR; uniform sampler2D uGround; uniform vec4 uMap; out vec3 vQ; flat out vec3 vX,vZ; flat out vec4 vL,vR; flat out vec2 vH;
      float gy(vec2 q){ return textureLod(uGround,(q-uMap.xy)*uMap.zw,0.).r; }
      void main(){ vec3 U=iU.xyz,Z=normalize(iF.xyz-U*dot(U,iF.xyz)),X=cross(U,Z),p=(X*position.x+Z*position.z)*.66*iP.w,w=iP.xyz+p; float g0=gy(iP.xz); // the ground may slope: it is laid over the land where that is what they stand on
        if(U.y>.99&&abs(g0-iP.y)<.16&&uMap.z<1.) w.y+=clamp(gy(w.xz)-g0,-.5,.5); vec3 e=cameraPosition-w; float d=length(e); w+=e/d*min(.05+.012*d,d*.2); vQ=p; vX=X; vZ=Z; vL=iL; vR=iR; vH=vec2(iF.w,iU.w*smoothstep(${NEAR}.,${NEAR - 8}.,d)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: /* glsl */`precision highp float; in vec3 vQ; flat in vec3 vX,vZ; flat in vec4 vL,vR; flat in vec2 vH; out vec4 o; uniform float uHow;
      float foot(vec4 f){ vec3 d=vQ-f.xyz-vZ*.045; float x=dot(d,vX),z=dot(d,vZ),h=max(f.w,0.),r=.15+h*.55; return .90*exp(-(x*x+z*z*.36)/(r*r))/(1.+h*h*46.); }
      void main(){ vec3 m=(vL.xyz+vR.xyz)*.5; float h=vH.x,r=.20+.20*h,b=.56/(1.+h*.55)*exp(-dot(vQ-m*.6,vQ-m*.6)/(r*r)); float k=1.-(1.-foot(vL))*(1.-foot(vR))*(1.-b); float e=max(abs(dot(vQ,vX)),abs(dot(vQ,vZ))); k*=vH.y*uHow*smoothstep(.66,.44,e); o=vec4(mix(vec3(1.),vec3(.10,.085,.10),clamp(k,0.,1.)),1.); }` });
    const q = this.mesh = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = -5; q.visible = false; q.userData.noRain = true; q.userData.tag = 'contact'; this.g = g; this.cap = cap; this.n = 0; R.add(q, { actor: true, mirror: false, parent: o.parent });
  }
  begin(eye) { this.n = 0; this.x = eye.x; this.y = eye.y; this.z = eye.z; }
  // somebody whose bones have just been worked out. In the air, base is the ground below them
  put(p) {
    const full = this.n >= this.cap, i = full ? 0 : this.n * 4; if (full && !p.self || p.pivot || p.noShade || len3(p.x - this.x, p.y - this.y, p.z - this.z) > NEAR) return; const [P, U, F, A, C] = this.a, w = p.rig.w, r = p.root, s = len3(r[1], r[5], r[9]) || 1, high = p.air > .02 && p.base !== undefined && !p.globe ? max(0, p.y - p.base) : 0; if (high > 2.4) return; const ux = r[1] / s, uy = r[5] / s, uz = r[9] / s, y = p.y - high, fade = p.air > .02 && p.base === undefined ? max(0, 1 - p.air) : 1;
    const flat = uy > .8 && !p.globe; P.array[i] = p.x; P.array[i + 1] = y; P.array[i + 2] = p.z; P.array[i + 3] = p.size; U.array[i] = flat ? 0 : ux; U.array[i + 1] = flat ? 1 : uy; U.array[i + 2] = flat ? 0 : uz; U.array[i + 3] = (1 - min(1, (p.thin || 0) * 1.2)) * fade; F.array[i] = r[2]; F.array[i + 1] = r[6]; F.array[i + 2] = r[10];
    const X = flat ? 0 : ux, Y = flat ? 1 : uy, Z = flat ? 0 : uz; F.array[i + 3] = max(0, (w[H + 3] - p.x) * X + (w[H + 7] - y) * Y + (w[H + 11] - p.z) * Z);
    for (let k = 0; k < 2; k++) { const a = (k ? C : A).array, m = k ? Q : L, fx = w[m + 3] - p.x, fy = w[m + 7] - y, fz = w[m + 11] - p.z, up = fx * X + fy * Y + fz * Z; a[i] = fx - X * up; a[i + 1] = fy - Y * up; a[i + 2] = fz - Z * up; a[i + 3] = max(0, up - .10 * p.size); } if (!full) this.n++;
  }
  end() { const m = this.mesh; m.visible = this.n > 0; this.g.instanceCount = this.n; if (this.n) for (const t of this.a) { t.clearUpdateRanges(); t.addUpdateRange(0, this.n * 4); t.needsUpdate = true; } }
}
