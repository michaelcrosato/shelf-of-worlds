// Ghosts: sheets that somebody might be under, seen through, with folds that move and a face that has manners. All of them are one shape, drawn in two calls however many there are.
//
//   const G = new Ghosts(W, stage, 40, { parent });   const g = G.add({ x, y, z, ry, size: 1, tint: [.6, .85, 1], seed: 3 });
//   each frame change what they do, then G.draw(dt)
//   show 0 .. 1 how much of them is there;  bow 0 .. 1;  arms 0 (hanging) .. 1 (out) .. 2 (up);  fwd 0 (to the sides) .. 1 (in front);  mood: 0 a small smile, 1 oh, 2 laughing, 3 a yawn, 4 shy (eyes shut);  lit 0 .. 1.4 their own light
//   vx, vz: how they drift, in metres a second (the hem trails behind);  look: which way the face is turned;  solid 0 .. 1 how much of a plain sheet it is;  float: how high they hang over y
import * as THREE from 'three';
const { sin, cos, max, min, exp, PI } = Math, M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), I3 = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
const VERT = /* glsl */`precision highp float; precision highp int; in vec4 aA,aB,aC,aD; uniform float uTime; out vec3 vP,vN,vL; out vec4 vA; out vec3 vT; flat out float vS; out float vV;
// a: round it, v: from the crown to the hem. aA: bow, arms, show, mood. aB: tint, seed. aC: drift sideways and back, face turned, arms forward. aD: own light, solid, blink, -
vec3 sheet(float a,float v){ float s=sin(a),c=cos(a),y,r; if(v<.26){ float q=v/.26*1.75; y=1.50+.165*cos(q); r=.158*sin(min(q,1.5708))+.004*q; } else { float q=(v-.26)/.74; y=mix(1.468,.10,q); r=.162+.115*smoothstep(.015,.15,q)+.215*smoothstep(.12,1.,q); }
  float q=clamp((v-.20)/.80,0.,1.),h=q*q,t=uTime,sd=aB.w,wide=mix(1.,1.26,smoothstep(.27,.36,v)),deep=mix(1.,.80,smoothstep(.30,.45,v)*(1.-.5*q));
  float up=aA.y,arm=smoothstep(0.,.5,up),ay=mix(.94,1.10,min(up,1.))+.29*max(up-1.,0.),side=1.5708-aC.w*1.05*step(.01,up),da=min(abs(atan(sin(a-side),cos(a-side))),abs(atan(sin(a+side),cos(a+side)))),dy=y-ay; float k=exp(-da*da*(8.+6.*up))*(dy>0.?exp(-dy*dy*mix(52.,120.,max(up-1.,0.))):exp(-dy*dy*(5.5-2.*min(up,1.))))*arm; r+=k*(.29+.13*up);
  float fold=sin(a*7.+sd*5.+1.3*sin(a*2.+sd)+t*.5)*.55+sin(a*12.-sd*3.+t*.8+q*3.)*.30+sin(a*4.+t*.7+sd*2.)*.35; r*=1.+fold*h*.20+fold*smoothstep(.1,.4,q)*.05; vec3 p=vec3(s*r*wide,y,c*r*deep); p.y+=k*arm*.05+h*.05*sin(a*5.+sd*3.+t*1.1)+h*.03*sin(a*9.-t*1.7); p.x+=h*(.07*sin(t*1.3+sd*4.+q*2.6)-aC.x*.42); p.z+=h*(.06*cos(t*1.05+sd*2.+q*3.)-aC.y*.42);
  // bend at the waist, with the head leading
  float b=aA.x*1.12*smoothstep(.62,1.34,y),yy=p.y-.72; if(yy>0.){ float cb=cos(b),sb=sin(b); p.yz=vec2(.72+yy*cb-p.z*sb,yy*sb+p.z*cb); } return p; }
void main(){ float a=position.x,v=position.y,e=.035; vec3 p=sheet(a,v),pa=sheet(a+e,v),pv=sheet(a,v+(v>.96?-e:e)); vec3 n=cross(pv-p,pa-p)*(v>.96?-1.:1.); if(v<.02) n=vec3(0.,1.,.0); vL=vec3(sin(a-aC.z)*1.,v,cos(a-aC.z)); mat4 K=modelMatrix*instanceMatrix; vec4 w=K*vec4(p,1.); vN=normalize(mat3(K)*n); vP=w.xyz; vA=aA; vT=aB.rgb; vS=aB.w; vV=v; vL=vec3(a,v,0.); vL.x=atan(sin(a-aC.z),cos(a-aC.z)); vL.z=aD.x; vA.y=aD.y; vA.x=aD.z; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = S => /* glsl */`precision highp float; precision highp int; in vec3 vP,vN,vL; in vec4 vA; in vec3 vT; flat in float vS; in float vV; uniform float uTime,uGain,uPass; out vec4 o; ${S}
float ell(vec2 p,vec2 c,vec2 r){ vec2 q=(p-c)/r; return length(q)-1.; }
void main(){ float show=vA.z,solid=vA.y; float hem=1.-smoothstep(.62,1.,vV)*(1.-solid); if(show*hem<.06) discard; if(uPass<.5){ o=vec4(0.); return; }
  vec3 N=normalize(vN),V=normalize(cameraPosition-vP); if(dot(N,V)<0.) N=-N; float nv=clamp(dot(N,V),0.,1.),fr=pow(1.-nv,2.2); vec3 T=mix(vT,vec3(.93,.90,.84),solid*.8),c=T*(uStA.rgb*(.5+.5*N.y)+uStG.rgb*.6);
  for(int i=0;i<LAMPS;i++){ if(float(i)>=uStA.w) break; vec3 l,q=stLamp(i,vP,l); c+=T*q*(clamp(dot(N,l)*.62+.38,0.,1.)*.62+.16*pow(clamp(dot(-V,l),0.,1.),3.)*(1.-solid)); }
  c+=vT*(.10+.62*fr+.06*sin(vV*9.-uTime*1.4+vS))*vL.z*(1.-solid*.9);
  c/=1.+.22*dot(c,vec3(.33));
  // the face, drawn on the cloth: eyes that blink, a mouth that says what it thinks, a little pink
  float hy=vV<.26?1.50+.165*cos(vV/.26*1.75):mix(1.468,.10,(vV-.26)/.74); vec2 f=vec2(vL.x*.160,hy-1.512); float m=vA.w,bl=vA.x,w=.006+fwidth(f.y); if(hy>1.32&&abs(vL.x)<1.3){ float ey=mix(1.,.10,bl),e=min(ell(f,vec2(-.056,.0),vec2(.022,.038*ey+.002)),ell(f,vec2(.056,.0),vec2(.022,.038*ey+.002))); float d; vec2 q=f-vec2(0.,-.074);
      if(m<.5) d=max(abs(length(q-vec2(0.,.030))-.040)-.0052,q.y+.004); else if(m<1.5) d=ell(q,vec2(0.,-.006),vec2(.017,.023))*.02; else if(m<2.5) d=max(ell(q,vec2(0.,.012),vec2(.044,.046))*.03,q.y-.012); else if(m<3.5) d=ell(q,vec2(0.,-.010),vec2(.026,.040))*.03; else d=max(abs(length(q-vec2(0.,-.020))-.022)-.0045,-q.y-.012);
      float k=max(smoothstep(w,-w*.4,e*.022),smoothstep(w,-w*.4,d)); float pk=exp(-dot((abs(f.x)-.092)*vec2(1.),(abs(f.x)-.092)*vec2(1.))*1400.-pow((f.y+.040)*30.,2.)); c=mix(c,c*vec3(1.25,.72,.78),pk*.55); c=mix(c,vec3(.012,.014,.030),k*.94); fr=max(fr,k); }
  float al=show*hem*mix(mix(.50,.96,fr),1.,solid)*mix(1.,.86,(1.-solid)*smoothstep(.3,1.,vV)); o=vec4(c*uGain,al); }`;
export class Ghosts {
  constructor(W, stage, n = 40, o = {}) {
    this.W = W; this.n = n; this.L = []; const R = W.R, low = R.quality.lod < .7, A = o.round || (low ? 26 : 40), D = o.down || (low ? 20 : 30), g = this.g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let j = 0; j <= D; j++) for (let i = 0; i <= A; i++) P.push(i / A * 2 * PI - PI, (j / D) ** 1.08, 0); for (let j = 0; j < D; j++) for (let i = 0; i < A; i++) { const q = j * (A + 1) + i; I.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); this.a = ['aA', 'aB', 'aC', 'aD'].map(k => { const a = I3(n, 4); g.setAttribute(k, a); return a; }); const mk = pass => { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uTime: R.U.uTime, uGain: R.U.uGain, uPass: { value: pass }, ...stage.u }, vertexShader: VERT, fragmentShader: FRAG(stage.glsl).replace('LAMPS', stage.n), side: THREE.DoubleSide, colorWrite: !!pass, depthWrite: !pass, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: !!pass, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), q = new THREE.InstancedMesh(g, m, n); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.renderOrder = 22 + pass; q.userData.noMirror = true; q.count = 0; (o.parent || W.root).add(q); return q; };
    this.m = [mk(0), mk(1)]; this.m[1].instanceMatrix = this.m[0].instanceMatrix;
  }
  add(o = {}) { const g = { x: 0, y: 0, z: 0, ry: 0, rx: 0, rz: 0, size: 1, show: 1, bow: 0, arms: 0, fwd: 0, mood: 0, lit: .8, solid: 0, vx: 0, vz: 0, look: 0, tint: [.55, .80, 1], seed: this.L.length * 1.7 % 9, float: .06, sway: 1, ...o }; this.L.push(g); return g; }
  // where the head of one of them is, for hats and for what they look at. dy: up from the crown
  head(g, dy = 0, M0 = M, dz = 0) { const b = g.bow * 1.12, y = 1.50 + .165 + dy - .72, s = g.size; E.set(g.rx, g.ry, g.rz); M0.makeRotationFromEuler(E).setPosition(g.x, g.Y ?? g.y, g.z); V.set(0, .72 + y * cos(b) - dz * sin(b), y * sin(b) + dz * cos(b)).multiplyScalar(s).applyMatrix4(M0); E.set(g.rx + b, g.ry + g.look * .8, g.rz); return M0.makeRotationFromEuler(E).scale(V2.set(s, s, s)).setPosition(V); }
  draw() {
    const t = this.W.t, [A, B, C, D] = this.a.map(a => a.array), X = this.m[0].instanceMatrix.array; let n = 0; for (const g of this.L) { if (g.off || g.show < .03 || n >= this.n) continue; const sw = g.sway, y = g.Y = g.y + g.float + .045 * sin(t * 1.4 + g.seed * 3) * sw; E.set(g.rx + .02 * sin(t * .9 + g.seed) * sw, g.ry, g.rz + .035 * sin(t * 1.1 + g.seed * 2) * sw); M.makeRotationFromEuler(E).scale(V.set(g.size, g.size, g.size)).setPosition(g.x, y, g.z).toArray(X, n * 16);
      const o = n * 4, c = cos(g.ry), s = sin(g.ry), b = (t * .43 + g.seed * 2.3) % 2.6, wink = g.mood === 4 ? 1 : max(g.shut || 0, b < .13 ? sin(b / .13 * PI) : 0); A[o] = g.bow; A[o + 1] = g.arms; A[o + 2] = min(1, g.show); A[o + 3] = g.mood; B[o] = g.tint[0]; B[o + 1] = g.tint[1]; B[o + 2] = g.tint[2]; B[o + 3] = g.seed; C[o] = (g.vx * c - g.vz * s) * .6; C[o + 1] = (g.vx * s + g.vz * c) * .6; C[o + 2] = g.look; C[o + 3] = g.fwd; D[o] = g.lit; D[o + 1] = g.solid; D[o + 2] = wink; n++; }
    for (const m of this.m) { m.count = n; m.visible = n > 0; } this.m[0].instanceMatrix.needsUpdate = true; for (const a of this.a) a.needsUpdate = true;
  }
}
const V2 = new THREE.Vector3(); void max; void exp;
