// Sunbeams as things in the world: shafts of light with dust and moths in them, the bright place where one lands, and the light it throws round about.
//
//   const B = new Beams(R, { max: 24 });              look: { ..., dress: m => B.dress(m) } lets every surface be lit by B's glows
//   each frame:  B.begin(); B.shaft([x, y, z], [x, y, z], { r, r1, c: [r, g, b], k }); B.patch([x, y, z], [nx, ny, nz], { r, c, k }); B.glow(x, y, z, reach, [r, g, b]); B.end(camera)
//
// Cheap: a shaft is one flat strip that turns to face you and is shaded as if it were round. Everything is three drawing calls.
//
// Light: follows a ray through a world of mirrors, crystals, stone and things that wake:
//   const L = new Light(W, { beams: B, parts: [{ kind: 'mirror' | 'crystal' | 'eye' | 'stop', x, y, z, r, yaw, c, on }] }); L.trace(from, dir, colour) -> [{ a, b, c, hit }]
import * as THREE from 'three';
import { COMMON } from './glsl.js';
const { max, min, abs, hypot, sin, cos, sqrt } = Math, GLOWS = 6;
const V4s = n => Array.from({ length: n }, () => new THREE.Vector4(0, -99, 0, 0));
const add = (R, g, u, vs, fs, order) => { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: R.U.uTime, uWind: R.U.uWind, uGain: R.U.uGain, ...u }, vertexShader: COMMON + vs, fragmentShader: COMMON + 'uniform float uGain;' + fs }), q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; R.fx.add(q); return q; };
const quad = (y0 = -1) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, y0, 0, 1, y0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const inst = (g, k, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };

export class Beams {
  constructor(R, o = {}) {
    this.R = R; const n = this.max = o.max || 24, g = this.g = quad(0); this.A = inst(g, 'iA', n); this.B = inst(g, 'iB', n); this.C = inst(g, 'iC', n); g.instanceCount = 0; this.gl = { uBmP: { value: V4s(GLOWS) }, uBmC: { value: V4s(GLOWS) } }; this.list = [];
    this.n = this.m = 0; // the shaft: brightest through its middle, streaked along its length, with slow smoke in it
    this.mesh = add(R, g, {}, /* glsl */`in vec4 iA,iB,iC; out vec2 vQ; out vec3 vW; out vec4 vC; flat out vec3 vD; void main(){ vec3 a=iA.xyz,b=iB.xyz,D=normalize(b-a); float y=position.y; vec3 p=mix(a,b,y); vec3 V=normalize(cameraPosition-p),S=cross(D,V); float sl=length(S); S/=max(sl,1e-3); float r=mix(iA.w,iB.w,y); p+=S*position.x*r; vQ=vec2(position.x,y); vW=p; vD=D; float L=length(b-a),d=length(cameraPosition-p); vC=vec4(iC.rgb,iC.a/max(sl,.42)*smoothstep(.25,2.6,d)*smoothstep(0.,1.2,y*L+.25)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      /* glsl */`in vec2 vQ; in vec3 vW; in vec4 vC; flat in vec3 vD; out vec4 o; void main(){ float x=vQ.x,ch=max(0.,1.-x*x); vec3 q=vW-vD*dot(vW,vD); float st=vn(vec2(q.x*5.+q.z*3.,q.y*5.+q.z*2.)),sm=vn3(vW*.9+vec3(uTime*.12,-uTime*.05,uTime*.07)),fi=vn3(vW*3.1-vec3(0.,uTime*.10,0.)); float a=ch*sqrt(ch)*(.55+.55*st)*(.45+.75*sm+.25*fi)+.35*pow(ch,7.); o=vec4(vC.rgb*a*vC.a*uGain,1.); }`, 23);
    // dust that drifts through it, and a moth here and there
    const per = o.dust ?? 46, N = Math.round(n * per * (R.quality.grass * .45 + .5)), h = quad(-1), r = new Float32Array(N * 4); for (let i = 0; i < r.length; i++) r[i] = Math.random(); h.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); h.instanceCount = N; this.dustN = N; this.dg = h; this.su = { uA: { value: V4s(n) }, uB: { value: V4s(n) }, uC: { value: V4s(n) }, uN: { value: 0 } };
    this.dust = add(R, h, this.su, /* glsl */`#define MX ${n}
      in vec4 aR; uniform vec4 uA[MX],uB[MX],uC[MX]; uniform float uN; out vec2 vQ; out vec4 vC; void main(){ int i=int(fract(float(gl_InstanceID)*.6180339)*uN); vec4 A=uA[i],B=uB[i],K=uC[i]; vec3 D=B.xyz-A.xyz; float L=length(D); D/=max(L,1e-3); if(uN<.5||fract(aR.w*7.31)>L/22.+.12){ gl_Position=vec4(2.,2.,2.,1.); return; } vec3 X=normalize(cross(D,vec3(.21,.05,.97))),Y=cross(D,X); bool moth=aR.w>.955; float t=fract(aR.x+uTime*.006*(aR.y-.5)),rd=sqrt(aR.y)*mix(A.w,B.w,t)*.94,an=aR.z*6.283+uTime*(moth?1.4:.09)*(aR.x>.5?1.:-1.); if(moth) rd=mix(A.w,B.w,t)*(.5+.6*sin(uTime*.9+aR.x*30.)); vec3 p=mix(A.xyz,B.xyz,t)+(X*cos(an)+Y*sin(an))*rd+vec3(sin(uTime*.4+aR.y*40.),cos(uTime*.33+aR.x*40.),sin(uTime*.29+aR.z*40.))*(moth?.22:.05);
        float d=length(cameraPosition-p),s=moth?.045:max(.0055+.006*aR.w,d*.0011); vec3 R0=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec2 q=position.xy; if(moth) q.x*=.35+.75*abs(sin(uTime*19.+aR.x*40.)); vQ=vec2(position.x,moth?position.y+9.:position.y); float tw=.35+.65*pow(.5+.5*sin(uTime*(.8+aR.z*1.7)+aR.y*50.),3.); vC=vec4(K.rgb,K.a*(moth?1.7:3.4*tw)*smoothstep(.3,1.1,d)*smoothstep(34.,16.,d)); gl_Position=projectionMatrix*viewMatrix*vec4(p+(R0*q.x+U*q.y)*s,1.); }`,
      /* glsl */`in vec2 vQ; in vec4 vC; out vec4 o; void main(){ float a; if(vQ.y>5.){ vec2 q=vec2(abs(vQ.x),vQ.y-9.); a=smoothstep(.10,.0,length((q-vec2(.45,.12))*vec2(.9,1.1))-.42)+smoothstep(.1,.0,length((q-vec2(.36,-.42))*vec2(1.,1.2))-.30); } else a=smoothstep(1.,.1,length(vQ)); if(a<.01) discard; o=vec4(vC.rgb*a*vC.a*uGain,1.); }`, 24);
    // where it lands
    const e = this.pg = quad(-1); this.P = inst(e, 'iP', n); this.Q = inst(e, 'iN', n); this.S = inst(e, 'iC', n); e.instanceCount = 0; this.land = add(R, e, {}, /* glsl */`in vec4 iP,iN,iC; out vec2 vQ; out vec4 vC; void main(){ vec3 n=iN.xyz,X=normalize(cross(n,abs(n.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),Y=cross(n,X); vec3 p=iP.xyz+(X*position.x+Y*position.y)*iP.w*3.2+n*.035; vQ=position.xy*3.2; vC=iC; vec4 v=viewMatrix*vec4(p,1.); v.z*=.9985; gl_Position=projectionMatrix*v; }`,
      /* glsl */`in vec2 vQ; in vec4 vC; out vec4 o; void main(){ float r=length(vQ),n=vn(vQ*2.3+uTime*.25)*.6+vn(vQ*5.1-uTime*.3)*.4; float core=smoothstep(1.12,.72,r+.12*(n-.5))*(.7+.6*n),halo=exp(-r*1.7)*.42*smoothstep(3.2,1.6,r); o=vec4(vC.rgb*(core+halo)*vC.a*uGain,1.); }`, 16);
  }
  begin() { this.n = this.m = 0; this.list.length = 0; if (!this.mesh.parent) this.R.fx.add(this.mesh, this.dust, this.land); } // (made with the look, before the stage is cleared for a new world)
  shaft(a, b, o = {}) { if (this.n >= this.max || (o.k ?? 1) <= .004) return; const i = this.n++, r = o.r ?? .5, c = o.c || [1, .8, .5]; this.A.setXYZW(i, ...a, r); this.B.setXYZW(i, ...b, o.r1 ?? r); this.C.setXYZW(i, ...c, o.k ?? 1); this.su.uA.value[i].set(...a, r); this.su.uB.value[i].set(...b, o.r1 ?? r); this.su.uC.value[i].set(...c, o.k ?? 1); }
  patch(p, n, o = {}) { if (this.m >= this.max || (o.k ?? 1) <= .004) return; const i = this.m++; this.P.setXYZW(i, ...p, o.r ?? .5); this.Q.setXYZW(i, ...n, 0); this.S.setXYZW(i, ...(o.c || [1, .8, .5]), o.k ?? 1); }
  glow(x, y, z, r, c, k = 1) { this.list.push([x, y, z, r, c[0] * k, c[1] * k, c[2] * k]); }
  end(cam) {
    const p = cam.position; for (const a of [this.A, this.B, this.C, this.P, this.Q, this.S]) a.needsUpdate = true; this.g.instanceCount = this.n; this.pg.instanceCount = this.m; this.mesh.visible = this.dust.visible = this.n > 0; this.land.visible = this.m > 0; this.su.uN.value = this.n; this.dg.instanceCount = Math.ceil(this.dustN * min(1, this.n / this.max * 1.6 + .1));
    const L = this.list.map(l => [max(0, hypot(l[0] - p.x, l[1] - p.y, l[2] - p.z) - l[3]) - (l[4] + l[5] + l[6]) * .4, l]).sort((a, b) => a[0] - b[0]); for (let i = 0; i < GLOWS; i++) { const l = L[i]?.[1]; if (l && L[i][0] < 70) { this.gl.uBmP.value[i].set(l[0], l[1], l[2], l[3]); this.gl.uBmC.value[i].set(l[4], l[5], l[6], 0); } else this.gl.uBmP.value[i].w = 0; }
  }
  // teach a surface to be lit by the glows
  dress(m) { if (!m.defines.SUN || !m.fragmentShader.includes('outC=vec4(clamp(col*uGain,')) return; const f = m.fragmentShader, at = f.lastIndexOf('void main(){'); m.fragmentShader = f.slice(0, at) + `uniform vec4 uBmP[${GLOWS}],uBmC[${GLOWS}];\n` + f.slice(at).replace('outC=vec4(clamp(col*uGain,', `for(int i=0;i<${GLOWS};i++){ vec4 l=uBmP[i]; if(l.w<=0.) continue; vec3 r=l.xyz-vP; float d2=dot(r,r); if(d2>l.w*l.w) continue; float d=sqrt(d2),k=1.-d2/(l.w*l.w); col+=uBmC[i].rgb*(alb*(.22+.78*clamp(dot(Nb,r/(d+.01)),0.,1.))*vCol.a)*k*k/(.6+d2*.22); }
      outC=vec4(clamp(col*uGain,`); Object.assign(m.uniforms, this.gl); }
}

// ---- a ray on its way
export class Light {
  constructor(W, o) { this.W = W; this.parts = o.parts; this.reach = o.reach || 60; this.width = o.width || .42; }
  // how far until stone, from a, going d
  far(a, d, L) { const S = this.W.space; for (let t = .5; t < L; t += .22) { const x = a[0] + d[0] * t, y = a[1] + d[1] * t, z = a[2] + d[2] * t; if (y < S.height(x, z) || S.inside(x, y, z, .02)) return t; } return L; }
  // a mirror sends light out the way its handle points (yaw), tipped by its own pitch. Returns the pieces of the way, and what they reached
  trace(from, dir, c = [1, .78, .45]) {
    const out = [], seen = new Set(); let a = from.slice(), d = dir.slice(); for (let n = 0; n < 9; n++) {
      let L = this.reach, hit = null; for (const p of this.parts) { if (seen.has(p) || p.off) continue; const x = p.x - a[0], y = p.y - a[1], z = p.z - a[2], t = x * d[0] + y * d[1] + z * d[2]; if (t < .4 || t > L) continue; const e = hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t); if (e < (p.r || .6)) { L = t; hit = p; } }
      const s = this.far(a, d, L); if (s < L - .7) { L = s; hit = null; } const b = hit ? [hit.x, hit.y, hit.z] : [a[0] + d[0] * L, a[1] + d[1] * L, a[2] + d[2] * L]; out.push({ a, b, d: d.slice(), c, hit, stone: !hit && L < this.reach }); if (!hit) break; seen.add(hit); if (hit.kind === 'mirror') { const o = [sin(hit.yaw) * cos(hit.pitch || 0), sin(hit.pitch || 0), cos(hit.yaw) * cos(hit.pitch || 0)]; d = o; } else if (hit.kind === 'crystal') c = hit.c; else break; a = b; }
    return out;
  }
}
// the way a mirror must face to turn light coming along d into light going along o
export const facing = (d, o) => { const n = [o[0] - d[0], o[1] - d[1], o[2] - d[2]], l = hypot(...n) || 1; return n.map(v => v / l); };
void abs; void sqrt;
