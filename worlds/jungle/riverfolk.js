// Those who come along, and what they come along on: the raft itself, bent by the water; Orla's easel, on which a picture really is painted; a sloth, a capybara, herons, a pelican; and the
// people at the mouth. Everything here hangs on the people's own group, so that it goes with them from one place to the other.
import { THREE } from '../../engine/world.js';
import { Geo, random } from '../../engine/gfx/geo.js';
import { ball, limb, smin } from '../../engine/gfx/sculpt.js';
import { COMMON, SUN } from '../../engine/gfx/glsl.js';
import { Flock } from '../../engine/gfx/weather.js';
import { birdGeo } from '../../engine/kit/critters.js';
import { flesh, dots, slothShapes } from './life.js';
import { RUN, LOW, SEA, noise, clamp, smooth, lerp } from './riverplan.js';
import { P, cityTops, VIL } from './riverparts.js';
const { max, min, abs, hypot, sin, cos, PI, atan2, exp } = Math, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
const many = (W, g, m, n, o = {}) => { const q = new THREE.InstancedMesh(g.geometry ? g.geometry() : g, m, n); q.frustumCulled = false; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  W.R.add(q, { actor: true, cast: true, parent: o.parent || W.crowd.group, ...o }); return q; };
const set = (q, i, x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => q.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S1.setScalar(s)));

// ---- the raft: bamboo laid across two long beams, over six barrels. LEN and BEAM as in ride.js
const N = 23, LEN = 5.4, BEAM = 3.4;
export class Body {
  constructor(W) {
    this.W = W; const m = W.mat({ river: 1 }), R = random(77); this.k = { bamboo: 1, barrels: 1, rope: 1 };
    // one cane with its knots, and where it is lashed
    const cane = new Geo(5); { const P0 = [], n = 7; for (let i = 0; i <= n; i++) { const x = lerp(-BEAM / 2, BEAM / 2, i / n); if (i) P0.push([.074, x - .022], [.087, x - .008], [.087, x + .008]);
      P0.push([.074, x + .022], [.079, x + BEAM / n * .5]); } P0[0] = [.02, -BEAM / 2]; P0.length = P0.length - 1; P0.push([.02, BEAM / 2]); cane.set({ l: 'plastic', c: [.86, .70, .36], r: .28, u: 1 });
      cane.push(0, 0, 0, 0, 0, PI / 2).lathe(P0, 7, { keep: 1, col: (u, v) => { const k = .74 + .32 * noise(u * 3, v * 9) + .1 * sin(u * 6.28 + 1); return [.88 * k, .72 * k, .38 * k, .55 + .45 * clamp(.5 + .5 * sin(u * 6.28))];
      } }).pop(); for (const x of [-1.12, 1.12]) { cane.set({ l: 'fabric', c: [.62, .46, .26], u: 4 }); cane.push(x, 0, 0, 0, 0, PI / 2).lathe([[.080, -.07], [.098, -.05], [.098, .05], [.080, .07]], 7, { keep: 1 }).pop(); } }
    this.canes = many(W, cane, m, N); this.c = Array.from({ length: N }, () => [R(-.05, .05), R(-.012, .012), R(-.025, .025), R(.92, 1.1)]);
    const beam = new Geo(6); beam.set({ l: 'plastic', c: [.62, .50, .26], r: .3, u: 1 }); beam.push(0, 0, 0, 0, PI / 2).lathe([[.085, -.64], [.10, -.62], [.085, -.58], [.09, .0], [.085, .58], [.10, .62], [.085, .64]], 7,
      { keep: 1 }).pop(); this.beams = many(W, beam, m, 10);
    const tub = new Geo(7); { const col = (u, v) => { const k = .8 + .3 * noise(u * 26, v * 2); return [.50 * k, .32 * k, .18 * k, .7]; }; tub.set({ l: 'timber', c: [.5, .32, .18], u: .8 }); tub.push(0, 0, 0, 0, 0, PI / 2);
      tub.lathe([[.001, -.52], [.27, -.52], [.29, -.52], [.35, -.26], [.375, 0], [.35, .26], [.29, .52], [.27, .52], [.001, .52]], 14, { keep: 1, col });
      for (const y of [-.40, -.16, .16, .40]) { const r = .30 + .076 * (1 - (y / .52) ** 2); tub.set({ l: 'plastic', c: [.30, .27, .24], m: .7, r: .1 });
      tub.lathe([[r, y - .03], [r + .012, y - .028], [r + .012, y + .028], [r, y + .03]], 14, { keep: 1 }); } tub.pop(); } this.tubs = many(W, tub, m, 6);
    // what stands on it: an easel that looks back at you, a stool, a mast with a lantern and a perch, a basket, a rolled cloth
    const g = new Geo(8), wd = { l: 'timber', c: [.80, .60, .40], u: 1 }; g.push(1.02, .16, 1.62, PI + .16);
      for (const [a, b] of [[[-.40, 0, .16], [-.06, 1.62, 0]], [[.40, 0, .16], [.06, 1.62, 0]], [[0, 0, -.5], [0, 1.45, -.02]]]) { g.set(wd); g.tube([a, b], .021, 5, { keep: 1 });
      } g.push(0, .66, .12).box(.95, .045, .09, .01).pop(); g.pop(); g.push(1.0, .16, .52); g.set(wd); g.push(0, .40, 0).cyl(.19, .19, .05, 12).pop();
      for (let i = 0; i < 3; i++) { const a = i * 2.09; g.tube([[cos(a) * .1, .4, sin(a) * .1], [cos(a) * .22, 0, sin(a) * .22]], .018, 5, { keep: 1 }); } g.pop();
    g.set({ l: 'bark', c: [.62, .52, .40], u: 1 }); g.tube([[-1.22, .1, 1.95], [-1.21, 1.2, 1.96], [-1.23, 2.5, 1.95]], t => .055 - .015 * t, 7, { keep: 1 });
      g.tube([[-1.62, 2.12, 1.95], [-.80, 2.16, 1.95]], .026, 6, { keep: 1 }); g.set({ l: 'fabric', c: [.6, .46, .28], u: 4 }); g.push(-1.22, 2.09, 1.95).cyl(.062, .062, .12, 8).pop();
      g.tube([[-.84, 2.14, 1.95], [-.84, 1.98, 1.95]], .008, 4, { keep: 1 });
    g.push(-.84, 1.68, 1.95); g.set({ l: 'plastic', c: [.72, .50, .18], m: .8, r: -.1 }); g.lathe([[.001, .30], [.05, .28], [.10, .22], [.10, .20]], 10, { keep: 1 });
      g.lathe([[.001, -.01], [.10, 0], [.10, .03], [.085, .04]], 10, { keep: 1 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4;
      g.tube([[cos(a) * .088, .03, sin(a) * .088], [cos(a) * .088, .21, sin(a) * .088]], .007, 3, { keep: 1 }); } g.pop();
    g.push(-.95, .16, -.42); g.set({ l: 'fabric', c: [.72, .52, .28], u: 3 }); g.lathe([[.001, 0], [.26, 0], [.34, .13], [.36, .27], [.33, .28], [.30, .14], [.001, .10]], 14, { keep: 1 }); g.pop();
      g.push(1.15, .30, -.5, .1, 0, PI / 2); g.set({ l: 'fabric', c: [.20, .42, .40], u: 1.5 }); g.cyl(.13, .13, .9, 11).pop(); g.set({ l: 'fabric', c: [.62, .46, .26], u: 5 });
      g.push(1.2, .20, 2.2).lathe([[.12, -.03], [.20, -.03], [.22, .02], [.20, .07], [.12, .07], [.10, .02], [.12, -.03]], 14, { keep: 1 }).pop(); this.gear = W.add(g, { river: 1, actor: true, cast: true, parent: W.crowd.group });
    const fl = new Geo(9); fl.set({ l: 'plastic', c: [1.0, .62, .22], g: 5 }); fl.sphere(.055, 8, 6, 1.4); this.flame = W.add(fl, { actor: true, cast: false, parent: W.crowd.group });
    const oar = () => { const o = new Geo(10); o.set({ l: 'timber', c: [.72, .54, .34], u: .8 }); o.tube([[0, 0, 1.28], [0, 0, 0], [0, 0, -1.9]], t => .032 + .006 * t, 6, { keep: 1 });
      o.push(0, 0, -2.3, 0, 0, 0, [1, 1, 1]).box(.05, .30, .95, .02).pop(); return W.add(o, { river: 1, actor: true, cast: true, parent: W.crowd.group }); }; this.oar = oar(); this.oar2 = oar();
    this.basket = many(W, mango(), W.mat({}), 24); this.nb = 0; this.canvas = new Canvas(W, .96, .64); this.canvas.mesh.visible = true; W.R.add(this.canvas.mesh, { actor: true, parent: W.crowd.group });
      this.all = [this.canes, this.beams, this.tubs, this.gear, this.flame, this.oar, this.oar2, this.basket, this.canvas.mesh]; this.show(false);
  }
  show(on) { this.on = on; for (const m of this.all) m.visible = on; this.oar2.visible = false; }
  // where things on it are: a place on its deck, turned as it is turned
  put(m, F, lx, lz, ly, ry = 0, rx = 0, rz = 0) { const p = F.deck(lx, lz, ly, this.p ||= {}); m.position.set(p.x, p.y, p.z); m.rotation.set(-F.pitch + rx, F.ry + ry, F.roll + rz, 'YXZ'); }
  update(F) {
    if (!this.on) return; const k = this.k, p = this.q ||= {}; for (let i = 0; i < N; i++) { const [a, b, c, s] = this.c[i], z = lerp(-LEN / 2 + .1, LEN / 2 - .1, i / (N - 1)), up = z / (LEN / 2),
      tw = F.roll + F.twist * up / (BEAM / 2) * 1.0; F.deck(0, z, .08 + b, p); if (k.bamboo) set(this.canes, i, p.x, p.y, p.z, F.ry + c, -F.pitch, tw, 1); else set(this.canes, i, 0, -99, 0, 0, 0, 0, 0); void a; void s;
      } this.canes.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 10; i++) { const side = i < 5 ? 1.12 : -1.12, z = ((i % 5) - 2) * LEN / 5, u = z / (LEN / 2); F.deck(side, z, -.07, p);
      set(this.beams, i, p.x, p.y, p.z, F.ry, -F.pitch - Math.atan(F.flex * 2 * u / (LEN / 2)), F.roll, k.rope ? 1 : 0); } this.beams.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 6; i++) { const x = i % 2 ? .86 : -.86, z = ((i >> 1) - 1) * 1.95; F.deck(x, z, -.40, p); set(this.tubs, i, p.x, p.y, p.z, F.ry, -F.pitch, F.roll, k.barrels ? 1 : 0);
      } this.tubs.instanceMatrix.needsUpdate = true;
    this.put(this.gear, F, 0, 0, 0); this.gear.rotation.x -= F.flex * .06; this.put(this.canvas.mesh, F, 1.02 + .13 * -.16, 1.62 - .13, 1.16, PI + .16, -.09); this.put(this.flame, F, -.84, 1.95, 1.80);
      this.flame.scale.setScalar(this.lit ? .9 + .1 * sin(this.W.t * 9) : .001); const sw = F.sweep * .52 + (this.stroke || 0); this.put(this.oar, F, 0, -2.55, .62, sw, .30); this.oar2.visible = !!this.second && this.on;
      if (this.second) this.put(this.oar2, F, 0, 2.62, .62, PI + (this.second.sw || 0) * .5, .30);
    for (let i = 0; i < 24; i++) { if (i < this.nb) { const a = i * 2.4, r = .06 + .20 * Math.sqrt((i % 9) / 9), l = (i / 9 | 0) * .11; F.deck(-.95 + cos(a) * r, -.42 + sin(a) * r, .32 + l, p);
      set(this.basket, i, p.x, p.y, p.z, a, 1.2, a, .9); } else set(this.basket, i, 0, -99, 0, 0, 0, 0, 0); } this.basket.instanceMatrix.needsUpdate = true;
  }
}
export function mango() { const g = new Geo(4); g.set({ l: 'plastic', c: [1.35, .62, .10], r: -.12 }); g.lathe([[.001, -.13], [.05, -.12], [.088, -.05], [.092, .01], [.07, .075], [.03, .108], [.001, .112]], 10,
  { keep: 1, col: (u, v) => { const k = clamp(.5 + .6 * sin(u * 6.28)); return [lerp(1.45, 1.2, k), lerp(.30, .86, k), lerp(.06, .16, k), .7 + .3 * v]; } }); g.set({ l: 'bark', c: [.5, .42, .28] });
  g.tube([[0, .10, 0], [.01, .17, 0]], .010, 4, { keep: 1 }); g.set({ l: 'frond', c: [.20, .46, .12] }); g.push(0, .15, 0, .4, .5).box(.07, .006, .20, 0).pop(); return g; }

// ---- a picture on canvas. What it shows is taken from the world as it is at that moment (Studio), and comes up stroke by stroke. k: how much of it is there
export class Canvas {
  constructor(W, w, h) { const R = W.R, U = R.U, u = {}; for (const n of ['uTime', 'uWind', 'uGain', 'uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK',
    'uVis', 'uBounce', 'uGround', 'uMap', 'uCloudSh']) u[n] = U[n]; this.u = Object.assign(u, { uPic: { value: R.white }, uK: { value: 0 }, uLamp: { value: 0 } }); const g = new THREE.PlaneGeometry(w, h);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: u, defines: { SOFT4: 1 },
      vertexShader: 'out vec2 vU; out vec3 vP,vN; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: COMMON + SUN + 'in vec2 vU; in vec3 vP,vN; out vec4 o; uniform sampler2D uPic; uniform float uK,uGain,uLamp; void main(){ vec3 N=normalize(vN); bool back=!gl_FrontFacing; if(back) N=-N; vec3 c=vec3(.80,.75,.64)*(.94+.06*vn(vU*vec2(260.,170.))); if(!back){ vec2 e=abs(vU-.5)*2.; float ed=.93+.05*vn(vU*23.); float n=vn(vU*vec2(9.,6.))*.55+vn(vU*vec2(31.,12.)+3.)*.3+(1.-vU.y)*.0+.15*vn(vU*70.); float on=smoothstep(n+.06,n-.02,uK*1.12)<.5?1.:0.; on*=step(max(e.x,e.y),ed); vec3 p=texture(uPic,vU).rgb; c=mix(c,p*p*1.12,on); } vec3 li=uSunCol*sunShadow(vP,N)*(.18+.50*max(0.,dot(N,uSunDir)))+skyLight(N,skyVis(vP,1.))*1.15+uFill+vec3(1.6,.9,.42)*uLamp; o=vec4(c*li*uGain,.5); }' }));
      this.mesh.visible = false; }
  show(tex, k = 1) { this.u.uPic.value = tex || this.W?.R.white; this.u.uK.value = tex ? k : 0; this.tex = tex; }
}
// takes what a camera sees and paints it: broad strokes first, small ones where there is much to see. Kept as a small picture on this device
export class Studio {
  constructor(W) { this.W = W; this.pics = []; }
  key(i) { return 'pw:jungle:river:pic' + i; }
  // from: { x, y, z }, yaw, pitch
  take(i, from, yaw, pitch = .02) {
    const W = this.W, R = W.R, w = 480, h = 320, o = { type: THREE.UnsignedByteType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; if (R.pair) return null;
      this.a ||= R.own(new THREE.WebGLRenderTarget(w, h, o)); const b = R.own(new THREE.WebGLRenderTarget(w, h, { ...o, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })), c = R.camera,
      was = [c.position.clone(), c.quaternion.clone(), c.fov, c.aspect], C = W.crowd.group, fx = C.visible;
    // everybody steps aside for the blink of an eye
    C.visible = false; c.position.set(from.x, from.y, from.z); c.up.set(0, 1, 0); c.lookAt(from.x - sin(yaw) * cos(pitch), from.y + sin(pitch), from.z - cos(yaw) * cos(pitch)); c.fov = 50; c.aspect = 1.5;
      c.updateProjectionMatrix(); c.updateMatrixWorld(); W.down.see(); try { const m = R.mirrorO?.y; R.render(0); void m; const g = R.mOut.uniforms.uGr2?.value, v = g?.z; if (g) g.z = 0; R.pass(R.mOut, this.a); if (g) g.z = v;
      } finally { C.visible = fx; c.position.copy(was[0]); c.quaternion.copy(was[1]); c.fov = was[2]; c.aspect = was[3]; c.updateProjectionMatrix(); c.updateMatrixWorld(); W.down.see(); }
    this.brush ||= R.fsMaterial(COMMON + `in vec2 vUv; out vec4 o; uniform sampler2D uT; float lu(vec2 u){ vec3 c=texture(uT,u).rgb; return dot(c,vec3(.3,.6,.1)); }
      void main(){ vec2 px=vec2(1./480.,1./320.); vec2 p=vUv*vec2(1.5,1.); vec3 c=vec3(0.); float best=-1.; vec3 br=vec3(.5); for(int L=0;L<3;L++){ float G=L==0?17.:L==1?34.:66.; vec2 i0=floor(p*G); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 i=i0+vec2(x,y); vec3 h=h33(vec3(i,float(L)*7.)); vec2 q=(i+.15+.7*h.xy)/G,u=q/vec2(1.5,1.); u=clamp(u,.004,.996); vec2 g=vec2(lu(u+vec2(4.*px.x,0.))-lu(u-vec2(4.*px.x,0.)),lu(u+vec2(0.,4.*px.y))-lu(u-vec2(0.,4.*px.y))); float gl=length(g); if(L==2&&gl<.055) continue; if(L==1&&h.z<.12) continue; float a=gl>.03?atan(g.x,-g.y):sin(q.x*5.+q.y*3.)*.6; a+=(h.z-.5)*.7; vec2 d=(p-q)*G; d=mat2(cos(a),-sin(a),sin(a),cos(a))*d; float e=1.-max(abs(d.x)*.52,abs(d.y)*1.15); if(e<=0.) continue; float k=float(L)*2.+h.x; if(k>best){ best=k; c=texture(uT,u).rgb; br=vec3(h.y,d.y,e); } } }
        float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.16); c*=.92+.16*br.x; c*=1.+.10*sin(br.y*17.)*smoothstep(0.,.3,br.z); c=mix(c,c*vec3(1.05,1.,.93),.6); c*=.96+.06*vn(vUv*vec2(260.,170.)); o=vec4(clamp(c,0.,1.),1.); }`,
          { uT: { value: null } }); this.brush.uniforms.uT.value = this.a.texture; R.pass(this.brush, b); R.renderer.setRenderTarget(null); this.pics[i]?.dispose?.(); this.pics[i] = b.texture; this.keep(i, b, w, h);
          return b.texture;
  }
  keep(i, rt, w, h) { try { const a = new Uint8Array(w * h * 4); this.W.R.renderer.readRenderTargetPixels(rt, 0, 0, w, h, a); this.W.R.renderer.setRenderTarget(null); const c = document.createElement('canvas'); c.width = w;
    c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(a.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(d, 0, 0);
    const s = c.toDataURL('image/jpeg', .82); if (s.length > 200) localStorage.setItem(this.key(i), s); } catch { /* then it lasts until the page is closed */ } }
  load() { for (let i = 0; i < 5; i++) if (!this.pics[i]) { let s = null; try { s = localStorage.getItem(this.key(i)); } catch { } if (!s || typeof Image === 'undefined') continue;
    try { const m = new Image(); m.onload = () => { if (this.pics[i] || !this.W.live) return; const t = this.W.R.own(new THREE.Texture(m)); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true; this.pics[i] = t; this.onload?.(i, t); }; m.src = s; } catch { } } }
  forget() { for (let i = 0; i < 5; i++) try { localStorage.removeItem(this.key(i)); } catch { } this.pics.length = 0; }
}

// ---- animals. A capybara, as calm as a sofa
function capyGeo() {
  const f = (x, y, z) => { const X = abs(x); let d = ball(x, y, z, [0, .36, -.10], [.215, .225, .36]); d = smin(d, ball(x, y, z, [0, .38, .16], [.175, .195, .24]), .12);
    d = smin(d, limb(x, y, z, [0, .47, .30], [0, .56, .46], .135, .125), .10); d = smin(d, limb(x, y, z, [0, .57, .46], [0, .525, .66], .118, .105), .06);
    d = smin(d, limb(X, y, z, [.13, .22, .20], [.135, .02, .24], .062, .048), .06); d = smin(d, limb(X, y, z, [.13, .24, -.30], [.145, .02, -.30], .085, .052), .07);
    d = smin(d, limb(X, y, z, [.075, .665, .44], [.095, .715, .42], .030, .020), .025); return d; };
  const g = flesh(f, [-.30, -.05, -.52], [.30, .78, .82], .036, (x, y, z) => { const n = .74 + .4 * noise(x * 26 + z * 9, y * 14 + z * 30), dk = z > .66 ? .5 : 1, b = y < .2 ? .75 : 1;
    return [.56 * n * dk * b, .36 * n * dk * b, .20 * n * dk * b]; }); dots(g, [[-.102, .615, .545, .016], [.102, .615, .545, .016]], [.02, .015, .01]);
    dots(g, [[-.032, .565, .762, .010], [.032, .565, .762, .010]], [.03, .02, .02]); return g;
}
// a heron, all legs and patience
function heronGeo() {
  const w = [1.15, 1.16, 1.18], gy = [.50, .56, .66]; const f = (x, y, z) => { let d = ball(x, y, z, [0, .80, -.06], [.105, .115, .25]); d = smin(d, limb(x, y, z, [0, .80, -.22], [0, .72, -.44], .055, .018), .06);
    d = smin(d, limb(x, y, z, [0, .86, .12], [0, 1.02, .24], .062, .036), .06); d = smin(d, limb(x, y, z, [0, 1.02, .24], [0, 1.18, .15], .036, .030), .03);
    d = smin(d, limb(x, y, z, [0, 1.18, .15], [0, 1.36, .19], .030, .028), .03); d = smin(d, ball(x, y, z, [0, 1.395, .235], [.040, .040, .070]), .03);
    d = smin(d, limb(x, y, z, [0, 1.42, .20], [0, 1.40, .02], .012, .004), .012); return d; };
  const g = flesh(f, [-.16, .62, -.50], [.16, 1.48, .34], .027, (x, y, z) => y < .92 && y > .74 && abs(x) > .045 || z < -.24 ? gy : z < .15 && y > 1.39 ? [.10, .11, .14] : w); g.set({ l: 'plastic', c: [1.25, .82, .22], r: -.1 });
    g.push(0, 1.392, .30, 0, PI / 2 + .06).lathe([[.017, 0], [.012, .07], [.001, .20]], 6, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [.42, .34, .20] });
    for (const s of [-1, 1]) g.tube([[s * .035, .72, -.04], [s * .035, .38, s > 0 ? .02 : -.02], [s * .036, 0, -.02]], .0095, 4, { keep: 1 });
    for (const s of [-1, 1]) for (const a of [-.5, 0, .5]) g.tube([[s * .036, .006, -.02], [s * .036 + sin(a) * .09, .004, -.02 + cos(a) * .09]], .006, 3, { keep: 1 });
    dots(g, [[-.034, 1.405, .262, .008], [.034, 1.405, .262, .008]], [1.2, .9, .1]); return g;
}
function pelicanGeo() {
  const w = [1.2, 1.14, 1.04], gy = [.42, .40, .40]; const f = (x, y, z) => { let d = ball(x, y, z, [0, .36, -.04], [.155, .150, .27]); d = smin(d, limb(x, y, z, [0, .36, -.24], [0, .33, -.42], .07, .03), .06);
    d = smin(d, limb(x, y, z, [0, .42, .14], [0, .60, .20], .075, .046), .07); d = smin(d, limb(x, y, z, [0, .60, .20], [0, .74, .13], .046, .040), .03); d = smin(d, ball(x, y, z, [0, .785, .165], [.056, .055, .080]), .03);
    return d; }; const g = flesh(f, [-.22, .16, -.48], [.22, .87, .30], .030, (x, y, z) => y < .46 && y > .34 && abs(x) > .07 || z < -.30 ? gy : w); g.set({ l: 'plastic', c: [1.3, .72, .22], r: -.05 });
    g.push(0, .775, .22, 0, PI / 2 + .42, 0, [1, 1, .55]).lathe([[.034, 0], [.036, .10], [.028, .24], [.010, .33], [.001, .345]], 8, { keep: 1 }).pop(); g.set({ l: 'fabric', c: [1.35, .60, .16], u: 2 });
    g.push(0, .715, .30, 0, PI / 2 + .42, 0, [.62, 1, 1]).lathe([[.001, -.08], [.045, -.04], [.056, .06], [.030, .17], [.001, .22]], 8, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [1.0, .55, .18] });
    for (const s of [-1, 1]) { g.tube([[s * .06, .24, -.02], [s * .06, .02, .0]], .014, 5, { keep: 1 }); g.push(s * .06, .012, .05).box(.09, .012, .13, .003).pop(); } dots(g, [[-.045, .80, .205, .009], [.045, .80, .205, .009]],
    [.03, .03, .03]); return g;
}
export class Beasts {
  constructor(W, body) {
    this.W = W; this.body = body; const C = W.crowd.group, m = W.mat({}), [sb, sh] = slothShapes(); this.sloth = [W.add(sb, { parent: C, actor: true, cast: true }), W.add(sh, { parent: C, actor: true, cast: true })];
      this.capy = W.add(capyGeo(), { parent: C, actor: true, cast: true }); const log = new Geo(12); log.set({ l: 'bark', c: [.72, .60, .46], u: .5 });
      log.push(0, .02, 0, 0, PI / 2).lathe([[.001, -1.3], [.22, -1.3], [.25, -1.1], [.23, 0], [.26, 1.0], [.20, 1.25], [.001, 1.25]], 9, { keep: 1 }).pop(); this.log = W.add(log, { parent: C, actor: true, cast: true, river: 1 });
      // small fish of the lake: a shoal that keeps company with the raft for a while, and now and then one that jumps
      { const g = new Geo(23); g.set({ l: 'plastic', c: [.62, .50, .20], r: -.25, g: .10 }); g.push(0, 0, 0, 0, PI / 2, 0, [.42, 1, 1]).lathe([[.001, -.20], [.035, -.13], [.062, 0], [.050, .10], [.001, .19]], 7, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [.95, .42, .10], g: .12 }); for (const e of [1, -1]) g.push(0, .045 * e, -.23, 0, .7 * e).box(.008, .10, .10, 0).pop(); this.fish = many(W, g, W.mat({ river: 1 }), 30); this.leap = { t: 4, k: -1, x: 0, y: 0, z: 0, a: 0 }; }
      this.herons = many(W, heronGeo(), m, 9); this.pels = many(W, pelicanGeo(), m, 6);
    this.H = []; this.X = []; this.flock = null; this.t = 0; this.on = {}; this.hop = {}; this.all = [...this.sloth, this.capy, this.log, this.herons, this.pels, this.fish]; for (const q of this.all) q.visible = false;
  }
  // where they stand of their own accord
  settle() { const T = cityTops(); this.H = T.filter(t => t.y > LOW - .4 && t.y < LOW + 6).slice(0, 7).map((t, i) => ({ x: t.x + (i % 3 - 1) * t.w * .28, y: t.y, z: t.z + (i % 2 ? 1 : -1) * t.d * .22, ry: i * 1.9, t: i * 2.3 }));
    this.X = [[-13.6, 6.3], [19.7, -3.6], [16.3, -3.6], [2, .4], [-14.2, 16]].map(([x, z], i) => { const p = VIL.at ? VIL.at(x, z) : [0, 0]; return { x: p[0], y: SEA + 3.42, z: p[1], ry: i * 2 + 1, t: i }; });
    if (!this.flock) this.W.down.away.make(() => { const p = P(690, 0); this.flock = new Flock(this.W.R, birdGeo('gull'), this.W.mat({ wag: [.40, 7, 0, 0], side: 2 }),
      { count: 16, home: [p[0], LOW + 7, p[1]], range: [120, 7, 60], speed: 5.2, near: 2.6, turn: 1.1, roam: .10, size: 1.2, floor: () => LOW + 1.2 }); this.flock.mesh.visible = false; }); }
  update(dt, F, part) {
    const W = this.W, on = this.on, p = this.p ||= {}; this.t += dt; const t = this.t, S = this.sloth; // the sloth: on its bough, coming down, or with both arms round the mast
    const s = this.at || null; S[0].visible = S[1].visible = !!(on.sloth || s); if (S[0].visible) { let x, y, z, ry, tilt = 0; F.deck(-1.22, 1.62, 1.05, p); const k = on.sloth ? 1 : s.k || 0, e = k * k * (3 - 2 * k);
      if (e < 1) { x = lerp(s.x, p.x, e); y = lerp(s.y, p.y, e) + .5 * sin(PI * e); z = lerp(s.z, p.z, e); ry = s.ry; tilt = (1 - e) * .3; } else { x = p.x; y = p.y; z = p.z; ry = F.ry; } S[0].position.set(x, y, z);
      S[0].rotation.set(on.sloth ? -F.pitch : tilt, ry, on.sloth ? F.roll : .04 * sin(t), 'YXZ'); const c = cos(ry), n = sin(ry); S[1].position.set(x - n * .04 + .0 * c, y + .42, z - c * .04);
      S[1].rotation.set(.06 * sin(t * .4), ry + (this.gaze ?? 0) + PI * .9 * sin(t * .07) * (on.sloth ? .55 : 0), .10 * sin(t * .23), 'YXZ'); }
    // the capybara: on its log, or lying where the sun is
    const q = this.drifter; this.capy.visible = !!(on.capy || q); this.log.visible = !!q; if (this.capy.visible) { if (on.capy) { F.deck(-.45, .72, .16, p); this.capy.position.set(p.x, p.y - .03, p.z);
      this.capy.rotation.set(-F.pitch, F.ry + .5 + .05 * sin(t * .3), F.roll, 'YXZ'); } else { const j = q.k || 0; F.deck(-.45, .72, .16, p);
      this.capy.position.set(lerp(q.x, p.x, j), lerp(q.y + .16, p.y, j) + 1.1 * sin(PI * j), lerp(q.z, p.z, j)); this.capy.rotation.set(.05 * sin(t * 2), q.ry, .06 * sin(t * 1.7), 'YXZ');
      this.log.position.set(q.x, q.y - .05, q.z); this.log.rotation.set(.05 * sin(t * 2), q.ry, .06 * sin(t * 1.7), 'YXZ'); } }
    // herons on the roofs, one of them perhaps on the raft; pelicans on the posts
    this.shoal(F, part, dt); const H = this.herons, here = part === 3 || part === 2; H.visible = here || on.heron || !!this.hop.heron;
      if (H.visible) { for (let i = 0; i < 8; i++) { const h = this.H[i]; if (!h || !here || i === 0 && (on.heron || this.hop.heron)) set(H, i, 0, -99, 0, 0, 0, 0, 0);
      else set(H, i, h.x, h.y, h.z, h.ry + .5 * sin(Math.floor(t * .13 + h.t) * 2.1), .04 * sin(t * .5 + h.t), 0, 1.25); } this.fly('heron', H, 8, F, -1.28, -1.5, 1.05, dt); H.instanceMatrix.needsUpdate = true; }
    const X = this.pels; X.visible = part === 4 || on.pelican || !!this.hop.pelican; if (X.visible) { for (let i = 0; i < 5; i++) { const h = this.X[i]; if (!h || part !== 4) set(X, i, 0, -99, 0, 0, 0, 0, 0);
      else set(X, i, h.x, h.y, h.z, h.ry + .6 * sin(Math.floor(t * .2 + h.t) * 1.7), 0, 0, 1.35); } this.fly('pelican', X, 5, F, .55, 2.45, 1.25, dt); X.instanceMatrix.needsUpdate = true; } if (this.flock) {
      this.flock.mesh.visible = part === 3 || part === 4; if (this.flock.mesh.visible) this.flock.update(dt); }
  }
  // three shoals go in slow loops beside and before the raft, close under the light; each fish a little behind the one before it
  shoal(F, part, dt) {
    const q = this.fish, t = this.t, J = this.leap, W = this.W; q.visible = part === 3; if (!q.visible) return; const c = cos(F.head), s = sin(F.head);
    for (let i = 0; i < 29; i++) { const g = i % 3, j = (i / 3 | 0), u = t * (.34 + .05 * g) + g * 2.2 - j * .085, r = 2.1 + .5 * g + .35 * sin(j * 2.4), ox = [3.0, -3.4, .4][g] + r * cos(u) + .22 * sin(j * 1.7 + t), oz = [3.6, 4.6, 9.0][g] + r * 1.35 * sin(u) + .22 * cos(j * 2.9), vx = -r * sin(u), vz = r * 1.35 * cos(u); set(q, i, F.x + c * ox + s * oz, F.y - .42 - .30 * ((j * .37) % 1) + .06 * sin(t * 1.3 + i), F.z - s * ox + c * oz, atan2(c * vx + s * vz, -s * vx + c * vz) + .16 * sin(t * 9 + i * 2), 0, 0, 1.1 + .5 * ((i * .618) % 1)); }
    J.t -= dt; if (J.k < 0 && J.t < 0) { const e = Math.random() * 1.5 - .75, d = 5.5 + Math.random() * 4; J.k = 0; J.t = 3.2 + Math.random() * 3.5; J.a = Math.random() * 6.3; J.x = F.x + sin(F.head + e) * d; J.z = F.z + cos(F.head + e) * d; J.y = F.y; W.ring(J.x, J.z, .7); W.sound.play('plop', { x: J.x, z: J.z, k: .7 }); }
    if (J.k >= 0) { J.k += dt / .75; const k = min(1, J.k); set(q, 29, J.x + sin(J.a) * k * 1.3, J.y - .1 + 3.0 * k * (1 - k), J.z + cos(J.a) * k * 1.3, J.a, -1.1 + 2.2 * k, 0, 2.0); if (k >= 1) { J.k = -1; W.ring(J.x + sin(J.a) * 1.3, J.z + cos(J.a) * 1.3, 1); W.sound.play('plop', { x: J.x, z: J.z }); } } else set(q, 29, 0, -99, 0); q.instanceMatrix.needsUpdate = true;
  }
  // a bird that comes over to the raft: a long glide, then it stands there
  fly(k, m, i, F, lx, lz, s, dt) { const p = this.f ||= {}, h = this.hop[k]; F.deck(lx, lz, .16, p); if (h) { h.k += dt / 2.6; if (h.k >= 1) { this.hop[k] = null; this.on[k] = 1; } const e = min(1, h.k), u = e * e * (3 - 2 * e),
    a = atan2(p.x - h.x, p.z - h.z); set(m, i, lerp(h.x, p.x, u), lerp(h.y, p.y, u) + 2.6 * sin(PI * u), lerp(h.z, p.z, u), a, .9 * sin(PI * u), .25 * sin(this.t * 11) * sin(PI * u), s); } else if (this.on[k]) set(m, i, p.x, p.y,
    p.z, F.ry + .4 * sin(this.t * .21) + (k === 'heron' ? .3 : 0), -F.pitch, F.roll, s); else set(m, i, 0, -99, 0, 0, 0, 0, 0); }
  come(k, from) { if (!this.on[k] && !this.hop[k]) this.hop[k] = { k: 0, ...from }; }
  hide() { for (const q of this.all) q.visible = false; if (this.flock) this.flock.mesh.visible = false; }
}

// ---- the people at the mouth. They have kept the lamps ready for a very long time
const FOLK = [[2.6, 7.4, 'wave', { body: 'dress', hair: 'bun', age: 'old', top: [.62, .20, .30], trim: [.95, .75, .35], hairc: [.75, .73, .70], skin: [.34, .20, .13] }],
  [-3.4, 7.2, 'wave', { body: 'tee', legs: 'shorts', hair: 'curly', age: 'child', top: [.95, .66, .15], pants: [.16, .36, .42], skin: [.46, .27, .17], at: { size: .72 } }],
  [-1.8, 6.6, 'clap', { body: 'tee', legs: 'shorts', hair: 'braids', age: 'child', top: [.20, .56, .52], pants: [.62, .24, .20], skin: [.30, .17, .11], at: { size: .66 } }],
  [17.6, -2.6, 'wave', { body: 'shirt', legs: 'pants', hair: 'short', hat: 'sun', top: [.85, .82, .70], pants: [.24, .28, .36], beard: true, skin: [.52, .32, .21] }],
  [8.6, 12.2, 'talk', { body: 'dress', hair: 'long', top: [.18, .36, .56], trim: [.9, .6, .3], skin: [.42, .25, .16] }],
  [12.0, 18.4, 'look', { body: 'vest', legs: 'pants', hair: 'pony', top: [.74, .40, .20], pants: [.20, .18, .16], skin: [.26, .15, .10] }],
  [6.0, 8.6, 'clap', { body: 'shirt', legs: 'skirt', hair: 'afro', top: [.80, .34, .16], pants: [.88, .74, .46], skin: [.24, .13, .09] }]];
export function villagers(W) { W.villagers = FOLK.map(([x, z, act, o]) => { const p = VIL.at(x, z), q = W.crowd.person({ shoe: 'bare', bag: '', ...o, at: { x: p[0], z: p[1], y: VIL.y, ry: VIL.a - PI / 2, ...(o.at || {}) } });
  q.does = act; q.act = ''; q.hx = p[0]; q.hz = p[1]; q.visible = false; return q; }); return W.villagers; }
void hypot; void exp; void max; void smooth; void RUN;
