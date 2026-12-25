// Fairground bulbs: thousands of small round lamps in one draw, that chase, blink and twinkle by themselves.
//
//   const lit = bulbParts(8);                      how awake each part of a fair is: lit.value[i] 0 (asleep: dim, still, every other one) .. 1 (all of them, chasing)
//   const B = new Bulbs(R, lit);                   B.add(x, y, z, [r, g, b], { part, k: place in the chain, size, mode })
//   B.line(points, gap, colour or i => colour, { part, mode })    a string of them along a line
//   B.mesh(parent)                                 one draw, which moves with its parent (a wheel, a carousel)
// mode: 0 still with a little life of its own, 1 a wave that runs along the chain, 2 by turns, 3 slow swells
import * as THREE from 'three';
const { max, min, hypot, floor } = Math;
export const bulbParts = n => ({ value: new Float32Array(n).fill(0) });
export class Bulbs {
  constructor(R, parts, o = {}) { this.R = R; this.parts = parts; this.o = o; this.P = []; this.C = []; this.M = []; this.k = 0; }
  get n() { return this.P.length / 4; }
  add(x, y, z, c, o = {}) { this.P.push(x, y, z, o.size ?? this.o.size ?? .15); this.C.push(c[0], c[1], c[2]); this.M.push(o.part ?? this.o.part ?? 0, o.mode ?? this.o.mode ?? 1, o.k ?? this.k++); return this; }
  line(pts, gap, c, o = {}) { let left = 0, i = 0; for (let s = 1; s < pts.length; s++) { const a = pts[s - 1], b = pts[s], L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let t = left; while (t < L) { const q = t / L; this.add(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q, typeof c === 'function' ? c(i) : c, o); i++; t += gap; } left = t - L; } return this; }
  mesh(parent, o = {}) {
    const R = this.R, g = new THREE.InstancedBufferGeometry(), I = (a, n) => new THREE.InstancedBufferAttribute(new Float32Array(a), n); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', I(this.P, 4)); g.setAttribute('aC', I(this.C, 3)); g.setAttribute('aM', I(this.M, 3)); g.instanceCount = this.n;
    let r = 0, cx = 0, cy = 0, cz = 0; const n = this.n; for (let i = 0; i < n; i++) { cx += this.P[i * 4] / n; cy += this.P[i * 4 + 1] / n; cz += this.P[i * 4 + 2] / n; } for (let i = 0; i < n; i++) r = max(r, hypot(this.P[i * 4] - cx, this.P[i * 4 + 1] - cy, this.P[i * 4 + 2] - cz)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), r + 1);
    const m = Bulbs.mat(R, this.parts, this.parts.value.length), q = new THREE.Mesh(g, m); q.renderOrder = 18; q.userData.noRain = true; (parent || R.root).add(q); if (!parent) { q.updateMatrixWorld(); q.matrixAutoUpdate = false; } if (o.mirror === false) q.userData.noMirror = true; return q;
  }
  static mat(R, parts, n) {
    const had = R.bulbMat; if (had?.uniforms.uOn === parts) return had; const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uGain: R.U.uGain, uTime: R.U.uTime, uOn: parts },
      vertexShader: `in vec4 aP; in vec3 aC,aM; uniform float uTime; uniform float uOn[${n}]; out vec2 vQ; out vec3 vC; out float vK; void main(){ float on=uOn[int(aM.x+.5)],h=fract(sin(aM.z*12.98+aP.x*3.1+aP.y*7.7)*4375.85),k=aM.z,w; int m=int(aM.y+.5);
        if(m==1) w=.42+.95*pow(.5+.5*sin(k*.785-uTime*5.2),3.); else if(m==2) w=mix(.22,1.25,smoothstep(-.25,.25,sin(uTime*3.1+mod(k,2.)*3.1416))); else if(m==3) w=.62+.5*sin(k*.09-uTime*1.3); else w=.92+.12*sin(uTime*(1.+2.*h)+h*40.);
        float sleep=.42*step(.5,mod(k,2.))*(.75+.25*sin(uTime*(.5+h)+h*30.)); float a=mix(sleep,w,smoothstep(h*.7,h*.7+.3,on)); vC=aC*a; vQ=position.xy; vec4 v=modelViewMatrix*vec4(aP.xyz,1.); float d=length(v.xyz); float s=aP.w*(1.+.35*a)+d*.0021; vK=aP.w/s; v.xyz*=1.-min(.12,.10/max(d,.4)); v.xy+=position.xy*s; gl_Position=projectionMatrix*v; if(a<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: 'precision highp float; in vec2 vQ; in vec3 vC; in float vK; uniform float uGain; out vec4 o; void main(){ float r=length(vQ); if(r>1.) discard; float e=1.-r; vec3 c=vC*(pow(e,2.6)*.62)+(vC*.75+.25*dot(vC,vec3(.33)))*smoothstep(.40,.20,r)*2.6; o=vec4(c*uGain*mix(1.,vK,.35),0.); }' }); return R.bulbMat = m;
  }
}
void min; void floor;
