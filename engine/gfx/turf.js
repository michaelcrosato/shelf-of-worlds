// Lawns up close: soft tufts round your feet and coarser ones further out, both in the ground's own colours (LAWN in glsl.js), so that they thin out
// into the painted ground with no edge. lamps: they are lit by the world's lamps too. Cheap enough for a phone: about 6,000 tufts at Medium. mask: r how thick, g how tall, b how dry, a mown
import * as THREE from 'three';
import { COMMON, SUN, GRID, LAWN } from './glsl.js';
import { random } from './geo.js';
const { sin, cos, PI, round } = Math;
export class Turf {
  constructor(R, o) { this.R = R; const q = R.quality.grass / .42; this.rings = [ring(R, o, { n: round((o.near || 5600) * q), area: 14, blades: 7, tall: 1, wide: .0105, seed: 5 }), ring(R, o, { n: round((o.far || 4300) * Math.min(1.6, q)), area: 40, blades: 7, tall: 1.05, wide: .019, seed: 9, inner: 5.2 })]; }
  update(cam, me) { const f = cam.getWorldDirection(this.f ||= new THREE.Vector3()); f.y = 0; f.normalize(); for (const r of this.rings) { r.u.uAt.value.copy(cam.position).addScaledVector(f, r.area * .36); if (me) r.u.uMe.value.set(me.x, me.y || 0, me.z, 0); } }
}
function ring(R, o, k) {
  const g = new THREE.InstancedBufferGeometry(), P = [], Q = [], I = [], rnd = random(k.seed * 11); for (let b = 0; b < k.blades; b++) { const a = rnd(0, PI), rad = Math.sqrt(rnd()) * (k.inner ? .22 : .10), t0 = rnd(0, 2 * PI), x = cos(t0) * rad, z = sin(t0) * rad, h = rnd(.50, 1.1), ln = rnd(.25, .8), st = P.length / 3, S = k.bend ? [[0, 1], [.55, .75]] : [[0, 1]]; for (const [t, w] of S) for (const s of [-1, 1]) { P.push(cos(a) * s * w, t * h, sin(a) * s * w); Q.push(ln, x, z); } P.push(0, h, 0); Q.push(ln, x, z); if (k.bend) I.push(st, st + 1, st + 3, st, st + 3, st + 2, st + 2, st + 3, st + 4); else I.push(st, st + 1, st + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aLn', new THREE.BufferAttribute(new Float32Array(Q), 3)); g.setIndex(I); const a = new Float32Array(k.n * 4); for (let i = 0; i < a.length; i++) a[i] = rnd(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = k.n;
  const U = R.U, u = {}; for (const n of ['uTime', 'uWind', 'uGain', 'uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK', 'uVis', 'uBounce', 'uGround', 'uMap', 'uCloudSh']) u[n] = U[n]; if (o.lamps) for (const n of ['uVolC', 'uVolR', 'uVolG', 'uVolB', 'uVolOrg', 'uVolInv', 'uWet', 'uRainH', 'uRainB']) u[n] = U[n]; Object.assign(u, { uMask: { value: o.mask }, uArea: { value: new THREE.Vector4(k.area, (o.height || .135) * k.tall, k.wide, k.inner || 0) }, uAt: { value: new THREE.Vector3() }, uMe: { value: new THREE.Vector4(0, -99, 0, 0) } });
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: u, defines: o.lamps ? { SOFT4: 1, LAMPS: 1 } : { SOFT4: 1 }, vertexShader: COMMON + SUN + (o.lamps ? GRID : '') + LAWN + /* glsl */`in vec4 aR; in vec3 aLn; uniform sampler2D uMask; uniform vec4 uArea,uMe; uniform vec3 uAt; out vec3 vC;
    void main(){ float S=uArea.x; vec2 q=mod(aR.xy*S-uAt.xz+S*.5,S)+uAt.xz-S*.5; vec4 k=textureLod(uMask,mapUV(q),0.); float far=length(q-cameraPosition.xz),edge=length(q-uAt.xz); float grow=step(aR.z,k.r*1.02)*smoothstep(S*.50,S*.34,edge)*smoothstep(uArea.w*.5,uArea.w+.01,far+.01); if(grow<.04){ gl_Position=vec4(2.,2.,2.,1.); return; }
      float y=groundY(q),patchy=vn(q*.37+4.); float h=uArea.y*(.50+.80*aR.w)*mix(.62,3.0,k.g*k.g)*(.75+.55*patchy)*(1.-.28*k.a)*mix(.35,1.,grow); float t=min(position.y,1.1),a=aR.w*47.; mat2 rt=mat2(cos(a),sin(a),-sin(a),cos(a)); float wide=uArea.z*(1.+far*.085); vec3 w=vec3(q.x,y-.008,q.y); w.xz+=rt*(position.xz*wide+aLn.yz); w.y+=position.y*h;
      float g=.5+.5*sin(uTime*1.4+q.x*.45+q.y*.31)+.4*sin(uTime*3.3+q.x*1.3); vec2 b=uWind.xy*uWind.z*g*.55+rt[0]*aLn.x*.75; vec2 me=w.xz-uMe.xz; float dm=length(me); b+=me/(dm+.05)*smoothstep(.55,.05,dm)*1.1*step(abs(w.y-uMe.y),1.); w.xz+=b*t*t*h; w.y-=dot(b,b)*t*t*h*.32;
      float s=sunShadow(vec3(q.x,y+.10,q.y),vec3(0.,1.,0.)); vec4 v=skyVis(vec3(q.x,y,q.y),.25); vec3 V=normalize(cameraPosition-w); float th=pow(clamp(dot(-V,uSunDir),0.,1.),3.); vec3 alb=lawn(q,k); alb*=mix(.92,1.50,pow(t,.8))*(.84+.32*aR.z); alb.r*=1.+.12*t; vC=alb*(uSunCol*s*(.36+.38*uSunDir.y+vec3(.9,1.,.3)*th*t*.9)+skyLight(vec3(0.,1.,0.),v)*(1.12+.25*t)+bounce(w,vec3(0.,-1.,0.),.1)*.2);
      #ifdef LAMPS
      vC+=alb*volC(vec3(q.x,y+.35,q.y))*(.55+.45*t);
      #endif
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: 'precision highp float; in vec3 vC; out vec4 o; uniform float uGain; void main(){ o=vec4(vC*uGain,.4); }' });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.userData.noMirror = true; M.userData.tag = 'grass'; (R.root || R.scene).add(M); return { u, area: k.area, mesh: M };
}
