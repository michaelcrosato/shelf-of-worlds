// A country that goes by. What you ride in stands still, so that walking, lamps and everything solid in it stay simple, and the land comes past: a line with bends and
// hills that never ends, laid out piece by piece ahead of you.
//
// Everything is made STRAIGHT and bent as it is drawn. A piece of country is a strip `len` metres long, along z, with the rails at x 0. The shaders below bend it (and the
// vehicles, each one stiff, about the points where they are coupled) along the line as it runs just now, as seen from the vehicle you are in, which itself stays put. So lamps
// that shine out of the windows, solid things and places in the world are all worked out in the straight, and only the picture is curved.
//
//   look: R => { const P = new Passing(R, { joints, windows, half: 2 }); return { pass: P, dress: (m, o) => P.dress(m, o), ... }; }
//   W.add(g, { pass: 'land' })    a surface out there      'in': inside the train    'shell': its outside    'far': ranges on the skyline (not bent)    'hang': inside, and it swings (uv.y: metres below its hook)
//   P.kind('wood', { group: () => THREE.Group, shade: t => [moon 0..1, trees 0..1] });  P.next = (i, before) => ({ kind, flip });
//   P.go(dt, v);  P.aim(z);  before every picture: z is where along the train you look from
import * as THREE from 'three';
import { COMMON } from './glsl.js';
const { sin, cos, abs, min, max, floor, atan2, hypot, PI, exp } = Math, N = 232, STEP = 8, BACK = 77, V2 = (a, b) => ({ value: new THREE.Vector2(a, b) }), V4 = (...a) => ({ value: new THREE.Vector4(...a) });

// ---- shader pieces. The line is a row of dots, one every 8 m: where it runs and which way it points, then how much moon and wood there is
const BEND = /* glsl */`
uniform highp sampler2D uLine; uniform vec4 uCars[14]; uniform float uCarZ[8]; uniform vec4 uPass; uniform vec4 uRoll; // uPass: metres gone (by the thousand and the rest), speed, lamps. uRoll: outside, hang across, hang along, how lively
out vec3 vB; out vec3 vA;
vec4 lineAt(float z,int r){ float f=clamp(z/${STEP}.+${BACK}.,0.,${N - 2}.99); int i=int(f); return mix(texelFetch(uLine,ivec2(i,r),0),texelFetch(uLine,ivec2(i+1,r),0),f-float(i)); }
vec3 leaning(vec3 p){ float c=cos(uRoll.x),s=sin(uRoll.x); return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z); }
vec3 bentLand(vec3 p, out float a){ vec4 q=lineAt(p.z,0); a=q.w; return leaning(vec3(q.x+cos(a)*p.x,q.y+p.y,q.z-sin(a)*p.x)); }
vec3 bentCar(vec3 p, out float a){ int k=0; for(int i=1;i<7;i++) if(p.z>uCarZ[i]) k=i; vec4 c=uCars[k],e=uCars[k+7]; float d=p.z-uCarZ[k],r=e.y; a=c.w; p.xy=vec2(p.x-p.y*r,p.y+p.x*r); return vec3(c.x+sin(a)*d+cos(a)*p.x,c.y+e.x*d+p.y,c.z+cos(a)*d-sin(a)*p.x); }
`;
// light that the train itself gives and takes: the moon through its windows, its lamps out through them on to the snow. The windows are one long strip of numbers
const LIGHT = /* glsl */`
uniform sampler2D uOpen; uniform vec4 uOpenK,uPass,uFireK,uHeadK; uniform vec3 uLampC; in vec3 vB; in vec3 vA; // uOpenK: first z, 1/length, half width, height of the lamps
vec3 turnBy(vec3 d,float a){ float c=cos(a),s=sin(a); return vec3(d.x*c-d.z*s,d.y,d.x*s+d.z*c); }
float win(float z,float y,float side,float b){ vec4 t=textureLod(uOpen,vec2((z-uOpenK.x)*uOpenK.y,.5),b)*4.; vec2 r=side>0.?t.xy:t.zw; float e=.02+b*.07; return smoothstep(r.x-e,r.x+e,y)*smoothstep(r.y+e,r.y-e,y)*smoothstep(.05,.5,r.y-r.x); }
float woods(vec3 p){ float z=p.z+uPass.x+uPass.y; float n=vn(vec2(z*.22,p.y*.12+3.))*.7+vn(vec2(z*.71,p.y*.4))*.3; return mix(1.,smoothstep(.44,.62,n),vA.z)*vA.y; }
// moonlight that falls into the train. d: towards the moon
float moonIn(vec3 p, vec3 d){ float s=d.x>0.?1.:-1.,t=(s*uOpenK.z-p.x)/(abs(d.x)<.02?.02*s:d.x); vec3 q=p+d*t; float w=t<0.?1.:win(q.z,q.y,s,clamp(t*.7,0.,3.)); return w*woods(q); }
// the shadow of the train on the ground beside it
float trainShade(vec3 p, vec3 d){ if(abs(p.x)<uOpenK.z||p.x*d.x>0.) return 1.; float t=(sign(p.x)*uOpenK.z-p.x)/d.x; vec3 q=p+d*t; float e=.03+t*.02; return 1.-smoothstep(-1.5-e,-1.1,q.y)*smoothstep(3.25+e,3.15-e,q.y)*smoothstep(-.2,.2,q.z)*smoothstep(${'113.4'},${'112.8'},q.z); }
// lamplight that falls out of the train, the glow under its fire, and its headlamp
vec3 lampOut(vec3 p, vec3 n){ vec3 c=vec3(0.); float ax=abs(p.x); if(p.z>-40.&&p.z<150.){ if(ax>uOpenK.z){ float s=sign(p.x),t=(ax-uOpenK.z)/(ax-.3),y=mix(p.y,uOpenK.w,t); vec2 d=vec2(s*.3-p.x,uOpenK.w-p.y); float r=length(d); c+=uLampC*win(p.z,y,s,clamp(log2(ax*.62),0.,6.))*(.35+.65*max(dot(n.xy,d/r),0.))/(1.+r*r*.028)*uPass.w; }
    vec3 f=uFireK.xyz-p; float r2=dot(f,f); c+=vec3(1.,.34,.07)*uFireK.w*max(dot(n,f)/sqrt(r2)*.7+.3,0.)/(1.+r2*.10); }
  vec3 h=p-uHeadK.xyz; if(h.z>0.&&uHeadK.w>0.){ float l=length(h),k=h.z/l; c+=vec3(1.,.86,.62)*uHeadK.w*smoothstep(.72,.99,k)*(.25+.75*max(dot(n,-h/l),0.))/(1.+l*l*.0030); } return c; }
`;
const put = (s, a, b) => { if (!s.includes(a)) throw new Error('passing.js no longer fits glsl.js: ' + a.slice(0, 60)); return s.split(a).join(b); };

export class Passing {
  constructor(R, o) {
    this.R = R; this.o = { len: 240, ahead: 5, behind: 2, ...o }; this.s = o.at || 0; this.v = 0; this.len = this.o.len; this.kinds = {}; this.slots = new Map(); this.order = []; this.z = 0; this.sun = new THREE.Vector3(0, 1, 0); this.head = 0;
    this.roll = 0; this.hang = [0, 0, 0, 0]; this.jolt = 0; this.t = 0; this.lamp = 1;
    this.data = new Float32Array(N * 2 * 4); const t = this.tex = R.own(new THREE.DataTexture(this.data, N, 2, THREE.RGBAFormat, THREE.FloatType)); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false;
    this.P = new Float64Array(N * 4); this.H = o.half || 2; const J = o.joints, L = J[J.length - 1];
    this.u = { uLine: { value: t }, uCars: { value: Array.from({ length: 14 }, () => new THREE.Vector4()) }, uCarZ: { value: J.slice(0, 8) }, uPass: V4(0, 0, 0, 1), uRoll: V4(0, 0, 0, 0), uOpen: { value: this.openings(o.windows, -4, 124) }, uOpenK: V4(-4, 1 / 128, this.H, 2.35), uFireK: V4(0, -.9, 100, 0), uHeadK: V4(0, 2.2, 114, 0), uLampC: { value: new THREE.Vector3(3.6, 2.0, .80) }, uTurn: { value: 0 }, uLand: { value: this.sun }, uFarZ: { value: 0 } }; void L;
  }
  // the windows as a strip of numbers: for every 6 cm of the train the foot and the head of the opening on the left and on the right
  openings(list, z0, z1) {
    const n = 2048, a = new Uint8Array(n * 4), P = [a]; for (let i = 0; i < n; i++) { const z = z0 + (i + .5) / n * (z1 - z0); for (const s of [0, 1]) { const w = list.find(q => (q.s > 0 ? 0 : 1) === s && abs(q.z - z) < q.w / 2); a[i * 4 + s * 2] = (w ? w.y0 : 1.5) / 4 * 255; a[i * 4 + s * 2 + 1] = (w ? w.y1 : 1.5) / 4 * 255; } }
    const t = this.R.own(new THREE.DataTexture(a, n, 1, THREE.RGBAFormat, THREE.UnsignedByteType)); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.wrapS = THREE.ClampToEdgeWrapping; t.needsUpdate = true; void P; return t;
  }
  // ---- how a surface of the engine becomes one of this place
  dress(m, o) {
    const k = o.crowd ? 'in' : o.pass; if (!k) return m; const land = k === 'land', far = k === 'far', car = !land && !far, inn = k === 'in' || k === 'hang'; let v = m.vertexShader, f = m.fragmentShader; Object.assign(m.uniforms, this.u); m.side = o.side ?? THREE.FrontSide;
    v = put(v, 'void main(){', BEND + 'void main(){');
    v = put(v, 'gl_Position=projectionMatrix*viewMatrix*w;', (k === 'hang' ? 'float hd=uv.y,ph=w.z*1.7; w.x+=hd*(uRoll.y+uRoll.w*.035*sin(uTime*2.3+ph)); w.z+=hd*(uRoll.z+uRoll.w*.022*sin(uTime*2.9+ph*2.)); vP=w.xyz; ' : '') + (far ? 'vB=leaning(w.xyz); vA=vec3(0.,1.,0.);' : land ? 'vA=vec3(0.,1.,0.); vB=bentLand(w.xyz,vA.x);' : 'vA=vec3(0.,lineAt(w.z,1).xy); vB=bentCar(w.xyz,vA.x);') + ' gl_Position=projectionMatrix*viewMatrix*vec4(vB,1.);');
    // none of the engine's shadow maps and sky maps are used here: what they would say is worked out from the shape of the train. Left in, they would take up too many pictures for a phone
    v = put(v, 'vRel=vP.y-groundY(vP.xz);', 'vRel=vP.y;'); const cut = (t, from, to, by = '') => { const i = t.indexOf(from), j = t.indexOf(to, i); if (i < 0 || j < 0) throw new Error('passing.js no longer fits glsl.js: ' + from); return t.slice(0, i) + by + t.slice(j); };
    const thin = t => !t.includes('float pcf9(') ? t : cut(cut(t, 'float pcf9(', 'vec2 mapUV('), 'vec4 skyVis(', 'vec3 skyLight(', 'vec4 skyVis(vec3 p,float r){ return vec4(0.); }\n').replace(/vec3 bounce\(vec3 p[^\n]*\n/, '').replace('uniform sampler2DShadow uSh0,uSh1,uSh2;', '').replace('uniform sampler3D uVis; uniform sampler2D uBounce,uGround;', 'uniform sampler2D uGround;').replace('uniform mat4 uShM0,uShM1,uShM2;', '');
    v = thin(v).replace('#ifdef LM\nin vec2 uv1; out vec2 vUv1;\n#endif\n', '').replace('#ifdef VLIT\nin vec3 aLit,aLitF; out vec3 vLit,vLitF;\n#endif\n', ''); f = thin(f); if (f.includes('float rainHt(')) f = cut(f, 'float rainHt(', 'float rainOpen(').replace(/float rainOpen\(vec3 p\)\{[^}]*\}/, 'float rainOpen(vec3 p){ return 0.; }').replace('uniform sampler2D uRainH;', ''); for (const k of ['uSh0', 'uSh1', 'uSh2', 'uShM0', 'uShM1', 'uShM2', 'uVis', 'uBounce', 'uRainH', 'uGround']) delete m.uniforms[k];
    // the light as it falls in the straight: towards the sun or moon, and towards you, turned back by as much as the line has turned
    const at = f.indexOf('void main(){'); let a = f.slice(0, at), b = f.slice(at); b = put(b, 'uSunDir', 'SD'); b = put(b, 'sunShadow(', 'fall('); b = put(b, 'vec3 V=normalize(cameraPosition-vP);', 'vec3 SD=turnBy(uSunDir,vA.x); vec3 V=turnBy(normalize(cameraPosition-vB),vA.x);');
    if (land || far) b = b.replace(/vP\.xz/g, 'gP.xz').replace('void main(){', 'void main(){ vec3 gP=vP+vec3(0.,0.,uPass.x+uPass.y);');
    if (far) b = b.replace('vec3 gP=vP+vec3(0.,0.,uPass.x+uPass.y);', 'vec3 gP=(vP+vec3(0.,0.,uFarZ))*.03;'); if (far) a += 'uniform float uFarZ; ';
    if (land) b = b.replace('(vn(gP.xz*11.)-.5)*.15', '(vn(gP.xz*11.)-.5)*.15*smoothstep(70.,12.,length(cameraPosition-vB))').replace('(vn(gP.xz*3.)-.5)*.35', '(vn(gP.xz*3.)-.5)*.35*smoothstep(160.,30.,length(cameraPosition-vB))+(fbm(mat2(.8,.6,-.6,.8)*gP.xz*.10)-.47)*.55');
    a += LIGHT + `float fall(vec3 p, vec3 n){ vec3 d=turnBy(uSunDir,vA.x); return ${inn ? '2.4*moonIn(p,d)' : land ? 'trainShade(p,d)' : far ? '1.' : 'woods(p)'}; }
      vec4 openAir(vec3 p, vec3 n){ ${inn ? 'float l=win(p.z,1.5,1.,3.5),r=win(p.z,1.5,-1.,3.5); return vec4((l-r)*.10,.02,0.,(l+r)*.14*vA.y+.02);' : 'return vec4(0.,.5,0.,1.)*mix(.25,1.,vA.y)*' + (land ? '(1.-.55*smoothstep(4.2,2.,abs(p.x))*step(-1.,p.z)*step(p.z,113.));' : '1.;')} }`;
    b = put(b, 'vec4 vis=skyVis(vP+N*.35,vRel+N.y*.35);', 'vec4 vis=openAir(vP,N);'); b = put(b, 'bounce(vP,Nb,vRel)', inn ? 'vec3(0.)' : '(uSunCol*.16+uSkyUp*.45)*(.5-.5*Nb.y)*vA.y');
    if (!inn) b = put(b, 'vec3 env=textureLod(', 'col+=dif*lampOut(vP,Nb)*vCol.a; vec3 env=textureLod(');
    // lamplight sways with the lamps, and flickers when they do
    if (inn) { if (b.includes('e=volE(vP,Nb);')) b = put(b, 'e=volE(vP,Nb);', 'e=volE(vP+vec3(uRoll.y*.8*max(2.4-vP.y,0.),0.,uRoll.z*.8*max(2.4-vP.y,0.)),Nb)*uPass.w;'); b = put(b, 'col+=vCol.rgb*A.rgb*vFx.x;', 'col+=vCol.rgb*A.rgb*vFx.x*(vFx.x>.4?.04+.96*uPass.w:1.);'); a = put(a, 'uniform sampler2D uOpen;', 'uniform vec4 uRoll; uniform sampler2D uOpen;'); }
    // out there the picture of the surroundings in shiny things is the sky, not the room it was taken in
    if (!inn) b = put(b, 'vec3 env=textureLod(uEnv,boxed(vP,R),rough*6.5).rgb*uEnvOn;', 'vec3 env=mix(uSkySide,uSkyUp,clamp(R.y,0.,1.))*step(-.2,R.y);');
    // snow close by: drifts and ripples of its own
    if (land) b = put(b, 'vec3 F0=mix(', `{ float dq=length(cameraPosition-vB); if(dq<90.&&N.y>.4){ vec2 e=vec2(.06,0.); vec2 q=gP.xz; float k=smoothstep(90.,12.,dq); vec2 g=vec2(vn(q*1.1+e.xy*4.)-vn(q*1.1),vn(q*1.1+e.yx*4.)-vn(q*1.1))*1.1+vec2(vn(q*7.+e.xy*7.)-vn(q*7.),vn(q*7.+e.yx*7.)-vn(q*7.))*.35*smoothstep(26.,6.,dq); Nb=normalize(Nb-vec3(g.x,0.,g.y)*k*sn); } } vec3 F0=mix(`);
    if (far) b = put(b, 'vec3 F0=mix(', '{ vec2 q=gP.xz*.55+vP.y*vec2(.013,.009),e=vec2(.22,0.); vec2 g=vec2(vn(q+e.xy)-vn(q),vn(q+e.yx)-vn(q))*1.5+vec2(vn(q*3.1+e.xy)-vn(q*3.1),vn(q*3.1+e.yx)-vn(q*3.1))*.8; Nb=normalize(Nb-vec3(g.x,0.,g.y)); alb*=mix(1.,.45,(1.-sn)*.8); } vec3 F0=mix(');
    // snow that lies on the rails is gone behind the nose of the engine
    if (o.mound) b = b.replace('void main(){', 'void main(){ if(vP.z<uHeadK.z-.7&&abs(vP.x)<2.13) discard;');
    // and it lies in soft heaps
    if (o.mound) b = put(b, 'vec3 F0=mix(', '{ vec2 q=gP.xz*.9,e=vec2(.3,0.); vec2 g=vec2(fbm(q+e.xy)-fbm(q),fbm(q+e.yx)-fbm(q)); Nb=normalize(Nb-vec3(g.x,0.,g.y)*1.1); } vec3 F0=mix(');
    if (land && !o.snow) b = b.replace('*k*sn)', '*k*.4)');
    m.vertexShader = v; m.fragmentShader = a + b; m.defines.PASSING = k.length; void car; return m;
  }
  // the sky turns the other way when the line bends
  dome() {
    const m = this.R.dome.material; if (!m.userData.pass) { m.userData.pass = { fs: m.fragmentShader, sun: m.uniforms.uSunDir }; } const s = m.userData.pass; m.uniforms.uSunDir = this.u.uLand; m.uniforms.uTurn = this.u.uTurn; m.uniforms.uRoll = this.u.uRoll;
    m.fragmentShader = put(s.fs, 'void main(){ vec3 d=normalize(vD);', 'uniform float uTurn; uniform vec4 uRoll; void main(){ vec3 d=normalize(vD); { float c=cos(uRoll.x),q=sin(uRoll.x); d=vec3(d.x*c+d.y*q,d.y*c-d.x*q,d.z); c=cos(uTurn); q=sin(uTurn); d=vec3(d.x*c+d.z*q,d.y,d.z*c-d.x*q); }'); m.needsUpdate = true;
  }
  undome() { const m = this.R.dome.material, s = m.userData.pass; if (!s) return; m.fragmentShader = s.fs; m.uniforms.uSunDir = s.sun; delete m.uniforms.uTurn; delete m.uniforms.uRoll; m.userData.pass = null; m.needsUpdate = true; }

  // ---- the line. Which way it points at a place, in radians from its general way, and how steep it is there
  turnAt(s) { return .46 * sin(s / 430) + .27 * sin(s / 196 + 1.7) + .06 * sin(s / 91 + .4); }
  steepAt(s) { const i = s / this.len, k = floor(i), f = i - k, a = this.piece(k), b = this.piece(k + 1); const t = f * f * (3 - 2 * f); return (a.rise || 0) + ((b.rise || 0) - (a.rise || 0)) * t + .0035 * sin(s / 240 + 2); }
  bendAt(s) { return (this.turnAt(s + 6) - this.turnAt(s - 6)) / 12; }
  // which piece of country lies at number i. It is asked of the world once and then stays so
  piece(i) { let p = this.order[i - (this.first ??= i)]; if (p) return p; if (i < this.first) return this.order[0]; while (this.order.length <= i - this.first) { const n = this.first + this.order.length, b = this.order.at(-1); this.order.push({ flip: 1, rise: 0, ...this.next(n, b) }); } if (this.order.length > 40) { const cut = this.order.length - 24; this.order.splice(0, cut); this.first += cut; } return this.order[i - this.first] || this.order[0]; }
  // from piece i on, ask again: the story has changed the way
  relay(i) { this.order.length = max(1, min(this.order.length, i - this.first)); for (const [k, sl] of this.slots) if (k >= i) { sl.g.visible = false; this.slots.delete(k); } }
  kind(id, o) { this.kinds[id] = { id, pool: [], ...o }; }
  // how much moon gets to a place (0 in a tunnel), and how thick the wood is there
  shadeAt(s, out) { const i = floor(s / this.len), p = this.piece(i), k = this.kinds[p.kind]; const q = k?.shade ? k.shade(s - i * this.len, p) : null; out[0] = q ? q[0] : 1; out[1] = q ? q[1] : 0; return out; }

  // ---- a moment later. v: metres a second
  go(dt, v) {
    this.v = v; this.s += v * dt; this.t += dt; const s = this.s, u = this.u, bend = this.bendAt(s + 40), pull = bend * v * v, live = min(1.2, v / 20); this.pull = pull;
    // the body leans out of a bend and rocks a little on its springs
    const rock = .0050 * sin(this.t * 1.13) + .0034 * sin(this.t * 2.71 + 1) + .0020 * sin(this.t * 5.3); this.jolt *= exp(-dt * 1.5); const calm = this.calm ? .25 : 1, want = (-pull * .010 + rock * live + this.jolt * .05 * sin(this.t * 17)) * calm; this.roll += (want - this.roll) * min(1, dt * 5);
    // whatever hangs: a pendulum pushed about by the bends and by speeding up
    const H = this.hang, n = max(1, Math.ceil(dt / .03)), q = dt / n, acc = (v - (this.was ?? v)) / max(dt, 1e-3); this.was = v; for (let i = 0; i < n; i++) { H[2] += (-(H[0] - pull * .055 * calm + this.jolt * .2) * 11 - H[2] * 1.1) * q; H[0] += H[2] * q; H[3] += (-(H[1] + max(-3, min(3, acc)) * .05 * calm) * 13 - H[3] * 1.2) * q; H[1] += H[3] * q; }
    u.uRoll.value.set(this.roll, H[0], H[1], live * calm + this.jolt); const w = floor(s / 1000) * 1000 % 16000; u.uPass.value.set(w, s - floor(s / 1000) * 1000, v, this.lamp); for (const [, sl] of this.slots) sl.g.position.z = sl.i * this.len - s; this.lay();
  }
  // which pieces are near enough to be drawn, each in a place of its own
  lay() {
    const i0 = floor(this.s / this.len); for (const [i, sl] of this.slots) if (i < i0 - this.o.behind || i > i0 + this.o.ahead) { sl.g.visible = false; this.slots.delete(i); }
    for (let i = i0 - this.o.behind; i <= i0 + this.o.ahead; i++) { if (this.slots.has(i)) continue; const p = this.piece(i), k = this.kinds[p.kind]; if (!k) continue; let sl = k.pool.find(q => q.i === undefined || this.slots.get(q.i) !== q); if (!sl) k.pool.push(sl = { g: k.group() }); sl.i = i; sl.p = p; sl.g.scale.x = p.flip; sl.g.position.z = i * this.len - this.s; sl.g.visible = true; this.slots.set(i, sl); k.shown?.(sl, p); }
  }
  // ---- bend everything for somebody who looks from z along the train
  aim(z) {
    const { P, data, s } = this, J = this.o.joints, C = 7, u = this.u; this.z = z; let x = 0, y = 0, q = 0, o = [0, 0]; const h0 = this.turnAt(s), W = this.way ||= { t: new Float64Array(N * 2 + 2), y: new Float64Array(N * 2 + 2) }, TT = W.t, YY = W.y; // run along the line both ways from the middle, in small steps
    // which way it points (turnAt) and how steep it is (steepAt) at every half step, all in one go: asked for one by one, each answer is a number made anew
    let k0 = NaN, r0 = 0, r1 = 0; for (let i = 0; i <= N * 2; i++) { const m = s + (i * .5 - BACK) * STEP; TT[i] = .46 * sin(m / 430) + .27 * sin(m / 196 + 1.7) + .06 * sin(m / 91 + .4) - h0; const v = m / this.len, k = floor(v), f = v - k; if (k !== k0) { k0 = k; r0 = this.piece(k).rise || 0; r1 = this.piece(k + 1).rise || 0; } YY[i] = r0 + (r1 - r0) * f * f * (3 - 2 * f) + .0035 * sin(m / 240 + 2); }
    for (let i = BACK; i < N; i++) { const e = i * 4, h = i * 2 + 1, a = TT[h]; P[e] = x; P[e + 1] = y; P[e + 2] = q; P[e + 3] = TT[i * 2]; x += sin(a) * STEP; q += cos(a) * STEP; y += YY[h] * STEP; } x = y = q = 0; for (let i = BACK - 1; i >= 0; i--) { const e = i * 4, h = i * 2 + 1, a = TT[h]; x -= sin(a) * STEP; q -= cos(a) * STEP; y -= YY[h] * STEP; P[e] = x; P[e + 1] = y; P[e + 2] = q; P[e + 3] = TT[i * 2]; }
    // where the couplings are on the line, and the stiff vehicle between two of them
    const at = (v, e) => { const f = v / STEP + BACK, i = max(0, min(N - 2, floor(f))), t = f - i; return P[i * 4 + e] * (1 - t) + P[i * 4 + 4 + e] * t; }, X = J.map(v => at(v, 0)), Y = J.map(v => at(v, 1)), Z = J.map(v => at(v, 2)), A = [], G = []; for (let k = 0; k < C; k++) { const dx = X[k + 1] - X[k], dz = Z[k + 1] - Z[k]; A.push(atan2(dx, dz)); G.push((Y[k + 1] - Y[k]) / hypot(dx, dz)); }
    // the vehicle you are in is the one that stands still. Stepping over a coupling, one hands over to the next
    let k = 0; while (k < C - 1 && z > J[k + 1]) k++; let a = A[k], g = G[k]; const mid = (k, z) => { const d = z - J[k]; return [X[k] + sin(A[k]) * d, Y[k] + G[k] * d, Z[k] + cos(A[k]) * d]; }; let O = mid(k, z); const n = k > 0 && z - J[k] < .8 ? k - 1 : k < C - 1 && J[k + 1] - z < .8 ? k + 1 : k; if (n !== k) { const d = n < k ? z - J[k] : J[k + 1] - z, w = .5 - d / 1.6, B = mid(n, z); a += (A[n] - a) * w; g += (G[n] - g) * w; O = O.map((v, i) => v + (B[i] - v) * w); }
    const ca = cos(a), sa = sin(a), to = (X, Y, Z) => { const dx = X - O[0], dz = Z - O[2], fz = dx * sa + dz * ca; return [dx * ca - dz * sa, Y - O[1] - g * fz, z + fz]; }; this.head = h0 + a;
    for (let i = 0; i < N; i++) { const r = to(P[i * 4], P[i * 4 + 1], P[i * 4 + 2]); data[i * 4] = r[0]; data[i * 4 + 1] = r[1]; data[i * 4 + 2] = r[2]; data[i * 4 + 3] = P[i * 4 + 3] - a; this.shadeAt(s + (i - BACK) * STEP, o); data[(N + i) * 4] = o[0]; data[(N + i) * 4 + 1] = o[1]; } this.tex.needsUpdate = true;
    for (let i = 0; i < C; i++) { const r = to(X[i], Y[i], Z[i]); u.uCars.value[i].set(r[0], r[1], r[2], A[i] - a); u.uCars.value[i + 7].set(G[i] - g, i === k ? 0 : .004 * sin(this.t * 1.7 + i * 2) * min(1, this.v / 14), 0, 0); }
    // the sun or the moon stays where it is over the country
    const d = this.sun, c1 = cos(-this.head), s1 = sin(-this.head); this.R.U.uSunDir.value.set(d.x * c1 + d.z * s1, d.y, -d.x * s1 + d.z * c1); u.uTurn.value = this.head; this.cull(this.R.camera); const F = this.far; if (F) { const z = (this.s * F.slow) % F.len; u.uFarZ.value = z; F.g.rotation.y = -this.head; F.g.position.y = -(this.high || 0); F.tiles.forEach((t, i) => { t.position.z = (i - 1) * F.len - z; }); }
  }
  // pieces that lie wholly behind the eye are left out
  cull(c) { const e = c.matrixWorld.elements, fx = -e[8], fy = -e[9], fz = -e[10], D = this.data; for (const [i, sl] of this.slots) { let on = false; for (let k = 0; k <= 3 && !on; k++) { const z = i * this.len - this.s + k / 3 * this.len, j = max(0, min(N - 1, Math.round(z / STEP + BACK))), a = D[j * 4 + 3]; for (const x of [-300, 0, 300]) if ((D[j * 4] + cos(a) * x - c.position.x) * fx + (D[j * 4 + 1] - 20 - c.position.y) * fy + (D[j * 4 + 2] - sin(a) * x - c.position.z) * fz > -24) { on = true; break; } } sl.g.visible = on; } }
  // the ranges on the skyline: a strip as long as `len` that comes round again. They pass slowly, and turn as the line does. fill(group): puts one length of them in a group
  ranges(W, len, slow, fill) { const g = W.group(), tiles = [0, 1, 2].map(() => { const t = W.group(g); fill(t); return t; }); this.far = { g, len, slow, tiles }; }
  // how far away along the train something at s is, and where a straight place comes out in the picture
  where(x, y, z) { const D = this.data, f = max(0, min(N - 1.01, z / STEP + BACK)), i = floor(f), t = f - i, L = e => D[i * 4 + e] * (1 - t) + D[i * 4 + 4 + e] * t, a = L(3); return [L(0) + cos(a) * x, L(1) + y, L(2) - sin(a) * x]; }
}

// ---- a material of its own for things of light and air out there: glows, flakes, smoke. vs gives `vec3 p` (in the straight) and may set what it passes on
export function airy(P, vs, fs, o = {}) {
  const R = P.R; return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: o.blending ?? THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: o.dst ?? THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, ...(o.poly ? { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 } : {}),
    uniforms: { uTime: R.U.uTime, uWind: R.U.uWind, uGain: R.U.uGain, uSunCol: R.U.uSunCol, uSunDir: R.U.uSunDir, uSkyUp: R.U.uSkyUp, uSkySide: R.U.uSkySide, ...P.u, ...(o.u || {}) }, vertexShader: COMMON + BEND + 'uniform vec3 uSunCol,uSunDir,uSkyUp,uSkySide; ' + vs, fragmentShader: COMMON + 'uniform float uGain; uniform vec3 uSunCol,uSunDir,uSkyUp,uSkySide; uniform vec4 uPass; ' + fs });
}
const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
export const many = (list, k, name = 'aI', g = quad()) => { g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list.flat()), k)); g.instanceCount = list.length / 1; return g; };
// far lights: windows, lamps, signals. list: [x, y, z, size, r, g, b]
export function glowMat(P, far) {
  return P[far ? 'glowF' : 'glowM'] ||= airy(P, (far ? '\n#define FAROFF\n' : '') + `in vec4 aI; in vec3 aC; out vec2 q; out vec3 c; void main(){ q=position.xy; vec4 w=modelMatrix*vec4(aI.xyz,1.); float a;
#ifdef FAROFF
 vec3 b=leaning(w.xyz);
#else
 vec3 b=bentLand(w.xyz,a);
#endif
 vB=b; vA=vec3(0.); vec4 e=viewMatrix*vec4(b,1.); float s=max(aI.w,-e.z*.0021); c=aC*min(1.,aI.w*aI.w/(s*s)*1.6)*(.90+.10*sin(uTime*3.+aI.z)); e.xy+=position.xy*s; e.z+=.4; gl_Position=projectionMatrix*e; }`,
    `in vec2 q; in vec3 c; out vec4 o; void main(){ float r=length(q); float k=exp(-r*r*5.)*.5+exp(-r*r*60.)*2.5; o=vec4(c*k*smoothstep(1.,.7,r)*uGain,0.); }`, { dst: THREE.OneFactor });
}
export function glows(P, list, far) { const g = many(list.map(l => l.slice(0, 4)), 4); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(4, 7))), 3)); const m = new THREE.Mesh(g, glowMat(P, far)); m.frustumCulled = false; m.renderOrder = 70; return m; }
// the long shadow of a tree on the snow, laid down away from the moon. list: [x, y, z, height, slope across, slope along]
export function shades(P, list) {
  const M = P.shadeM ||= airy(P, `in vec4 aI; in vec2 aS; out vec3 q; void main(){ vec4 w=modelMatrix*vec4(aI.xyz,1.); float a=lineAt(w.z,0).w,c=cos(a),s=sin(a); vec3 d=vec3(uSunDir.x*c-uSunDir.z*s,uSunDir.y,uSunDir.x*s+uSunDir.z*c); float l=length(d.xz),fl=sign(modelMatrix[0][0]); vec2 e=-d.xz/l; float H=min(aI.w*l/max(d.y,.08),24.),t=position.y*.5+.5; vec2 g=e*(t*H-.4)+vec2(-e.y,e.x)*position.x*aI.w*.24; w.x+=g.x; w.z+=g.y; w.y+=g.x*aS.x*fl+g.y*aS.y+.10; q=vec3(position.x,t,smoothstep(0.,.12,d.y)); float r; vB=bentLand(w.xyz,r); vA=vec3(0.); gl_Position=projectionMatrix*viewMatrix*vec4(vB,1.); }`,
    `in vec3 q; out vec4 o; void main(){ float y=q.y,e=.05+y*.25,w=(1.-y)*(.75+.25*abs(fract(y*7.)-.5)*2.); float k=smoothstep(w+e,w-e*.5,abs(q.x))*smoothstep(0.,.05,y)*smoothstep(1.02,.8,y); o=vec4(vec3(1.-k*q.z*vec3(.74,.68,.55)),1.); }`, { poly: true });
  M.blendSrc = THREE.ZeroFactor; M.blendDst = THREE.SrcColorFactor; M.blendSrcAlpha = THREE.ZeroFactor; M.blendDstAlpha = THREE.OneFactor; const g = many(list.map(l => l.slice(0, 4)), 4); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(4, 6))), 2)); const m = new THREE.Mesh(g, M); m.frustumCulled = false; m.renderOrder = 30; return m;
}
// snow in the air. It falls past, streaked by the speed, and never inside the train. u.uSnowing: how much, 0 to 1
export function flakes(P, n = 900) {
  const L = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random(), Math.random()]), S = { value: 1 }, C = { value: new THREE.Vector3() }, m = new THREE.Mesh(many(L, 4), airy(P, `in vec4 aI; uniform float uSnowing; uniform vec3 uEye; out vec3 q; void main(){ vec3 B=vec3(26.,13.,44.); float go=uPass.x+uPass.y; vec3 o=aI.xyz*B; o.x+=sin(uTime*.7+aI.w*40.)*.6+uTime*.5; o.y-=uTime*(1.1+aI.w*.8); o.z-=go*(.93+.07*aI.w); vec3 p=uEye+mod(o-uEye,B)-B*.5; float in_=step(abs(p.x),2.15)*step(p.y,3.4)*step(-.1,p.z)*step(p.z,113.); float r; vec3 b=bentLand(p,r); vB=b; vA=vec3(0.);
      vec4 e=viewMatrix*vec4(b,1.),e2=viewMatrix*vec4(b+vec3(0.,-.02,-uPass.z*.016),1.); vec2 d=e2.xy-e.xy; float l=length(d); vec2 u=l>1e-4?d/l:vec2(0.,1.); float s=(.010+.014*aI.w)*(1.+max(0.,-e.z)*.045); e.xy+=vec2(-u.y,u.x)*position.x*s+u*position.y*(s+l*.5); q=vec3(position.xy,step(aI.w,uSnowing)*(1.-in_)*smoothstep(21.,12.,-e.z)*smoothstep(.3,1.2,-e.z)*min(1.,2.*s/(s+l*.5))); if(q.z<=0.) e=vec4(9.,9.,9.,1.); gl_Position=projectionMatrix*e; }`,
    `in vec3 q; out vec4 o; void main(){ float k=smoothstep(1.,.1,length(q.xy))*q.z; o=vec4((uSunCol*.55+uSkyUp*1.2)*k*uGain,k*.5); }`, { u: { uSnowing: S, uEye: C } })); m.frustumCulled = false; m.renderOrder = 80; P.R.fx.add(m); return { m, amount: S, eye: C.value };
}
// smoke and steam that streams back from the engine. at: [x, y, z]
export function plume(P, at, o = {}) {
  const n = o.n || 54, L = Array.from({ length: n }, (_, i) => [i / n, Math.random(), Math.random(), Math.random()]), K = { value: new THREE.Vector4(1, 1, 0, 0) }, A = { value: new THREE.Vector3(...at) }, m = new THREE.Mesh(many(L, 4), airy(P, `in vec4 aI; uniform vec4 uPuff; uniform vec3 uAt; out vec4 q; out vec3 c; out float sd; void main(){ float life=${(o.life || 5).toFixed(1)},t=fract(uTime/life+aI.x),T=t*life; float back=uPass.z*T*(1.-.16*t); vec3 p=uAt+vec3((aI.y-.5)*T*.55-T*.34,(${(o.up || 2.6).toFixed(1)}*(1.-exp(-T*1.1))+T*.16+(aI.z-.5)*T*.35),-back+(aI.w-.5)*2.); float r; vec3 b=bentLand(p,r); vB=b; vA=vec3(0.); float s=(${(o.size || .55).toFixed(2)}+T*${(o.grow || .95).toFixed(2)})*(.8+.5*aI.y),g=lineAt(p.z,1).x; vec4 e=viewMatrix*vec4(b,1.); float an=aI.z*6.28+T*(aI.y-.5); q=vec4(position.xy,t,uPuff.x*g*smoothstep(0.,.02,t)*(1.-t)*(1.-t)*(.55+.45*aI.w)); vec2 d=mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy; vec3 l=mat3(viewMatrix)*uSunDir; sd=dot(normalize(vec3(position.xy,.8)),l)*.5+.5; c=vec3(1.,.42,.12)*uPuff.y*exp(-T*5.)*1.6; e.xy+=position.xy*s; q.xy=d; gl_Position=projectionMatrix*e; }`,
    `in vec4 q; in vec3 c; in float sd; out vec4 o; void main(){ float r=length(q.xy); if(r>1.) discard; float n=fbm(q.xy*1.6+q.z*3.+7.); float k=smoothstep(1.,.15,r+(n-.5)*.9)*q.w*${(o.dens || .9).toFixed(2)}; vec3 l=uSunCol*(.25+.9*sd*sd)*(.6+.6*n)+uSkyUp*.8+c; o=vec4(l*k*uGain,k); }`, { u: { uPuff: K, uAt: A } })); m.frustumCulled = false; m.renderOrder = 74; P.R.fx.add(m); return { m, k: K.value, at: A.value };
}
void V2; void PI; void abs;
