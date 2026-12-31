// Openings that show somewhere else. A house of rooms that lie far apart in the scene, each with its own sun, sky, lamps and haze, and doorways between them that are looked and walked through
// as if they were holes in one wall. What stands beyond is drawn by a second camera, carried through the opening, into a picture of its own; the opening then shows that picture from exactly
// where it was taken, so one that is a few frames old still sits right as you move. That is how a phone gets by with one picture a frame however many doors are in view.
//
//   const T = new Through(R);                                             // R.through: the renderer asks it before each picture
//   T.room('hall', { group, sun: [x, y, z], sunCol, sky, light, vis, ... })     what is worn while that room is drawn
//   const a = T.gate({ room: 'hall', x, y, z, ry, w, h, s: 1 }), b = T.gate({ room: 'meadow', ... }); T.pair(a, b)
//
// ry: which way the opening looks out into its own room (0 is +z). s: how large this side is. An opening of 2.1 m joined to one of .42 m (s: .2) makes whoever goes through five times smaller.
// open: 0 shut (nothing is drawn beyond) to 1. camera.room_ says which room a camera stands in. play/doors.js looks after who walks through.
import * as THREE from 'three';
import { tones } from './sky.js';
const { max, min, abs, hypot, ceil, floor } = Math, TURN = new THREE.Matrix4().makeRotationY(Math.PI), M4 = () => new THREE.Matrix4(), V = () => new THREE.Vector3(), HF = THREE.HalfFloatType, DEEP = .26;
const A = M4(), P = new THREE.Vector4(), Q = new THREE.Vector4(), v = V(), NOWHERE = M4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1), HAD = new WeakMap();
// what a sky gives to a surface facing up, towards the sun and away from it, worked out once for each sky
const skyTones3 = (s, d) => { let t = HAD.get(s); if (!t) HAD.set(s, t = tones(s, { x: d[0], y: d[1], z: d[2] })); return t; };

export class Gate {
  constructor(o) { Object.assign(this, { x: 0, y: 0, z: 0, ry: 0, s: 1, w: 1, h: 2.1, open: 1, id: '', deep: DEEP, tone: [.05, .045, .06] }, o); this.m = M4(); this.im = M4(); this.set(); }
  set() { this.m.compose(v.set(this.x, this.y, this.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, this.ry, 0)), V().setScalar(this.s)); this.im.copy(this.m).invert(); this.moved = true; return this; }
  // a place in this room as seen from the opening: x along it, y up, z in front of it (behind it when under 0), in this side's own measure
  local(p, out = V()) { return out.set(p.x, p.y, p.z).applyMatrix4(this.im); }
  // the way from this room into the other
  get over() { const t = this.to; if (this.moved || t.moved || !this.M) { (this.M ||= M4()).copy(t.m).multiply(TURN).multiply(this.im); (t.M ||= M4()).copy(this.m).multiply(TURN).multiply(t.im); this.moved = t.moved = false; } return this.M; }
  // how much larger things are after going through, and how far round they have turned
  get grow() { return this.to.s / this.s; } get turn() { return this.to.ry - this.ry + Math.PI; }
}
export class Through {
  constructor(R) { this.R = R; R.through = this; this.rooms = new Map(); this.gates = []; this.slots = []; this.jobs = new Map(); this.first = null; this.t = 0; this.shown = null; this.stats = { drawn: 0, seen: 0 }; this.always = []; }
  // ---- rooms. env: { sun, sunCol, sky (as in look.sky), fill, wet, snow, cloudShade, haze, gain }, and what is worked out for each: light (a light grid), map, shadow
  room(id, o = {}) { const r = { id, group: o.group, box: o.box, gates: [], u: {}, s: {}, h: {}, sunny: false, ...o }; this.rooms.set(id, r); this.first ||= r; return r; }
  // what a room wears, from words like those of a look. Called again when its hour changes
  look(r, l) {
    const s = l.sky, u = r.u, sun = s ? s.sun : [0, 1, 0], n = hypot(...sun), d = sun.map(q => q / n); r.words = l; r.sunny = !!(l.sunCol && l.sunCol.some(q => q > 0)); u.uSunDir = d; u.uSunCol = l.sunCol || [0, 0, 0]; const t = s ? skyTones3(s, d) : [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; u.uSkyUp = t[0]; u.uSkySide = t[1]; u.uSkyBack = t[2]; u.uFill = l.fill || [0, 0, 0];
    u.uWet = l.wet || 0; u.uSnow = l.snow || 0; u.uCloudSh = l.cloudShade || [0, 0, 0, 0]; r.dome = !!s; if (s) Object.assign(r.s, { uZen: s.zen, uHor: s.hor, uGnd: s.gnd || s.hor, uGlow: s.glow || [0, 0, 0], uDisk: s.disk || [0, 0, 0], uSkyK: s.k || [3.2, 6, 5, 9], uStar: [s.stars || 0, s.diskSize || .9998, s.moon || 0, 12], uAur: [s.aurora || 0, 0, 0, 0], uCloudK: [r.clouds ? 1 : 0, s.clouds?.drift ?? .0006, s.clouds?.fade ?? 1, 0] });
    const h = l.haze || {}; r.h = { uHz: h.density || [0, 0, .5, .4], uHzCol: h.color || [0, 0, 0], uHzSun: h.sun || [0, 0, 0, .6], uHzR: [h.reach || 40, h.sky ?? 0, h.lamps ?? 0, h.noise ?? 0], uHzOut: h.beyond || [0, 0, 0], uHzUp: h.beyondLow || [0, 0, 0] }; if (this.worn === r) this.worn = null; return r;
  }
  // put a room's light on. near: the shadow pictures that follow the player belong to this room
  wear(r, near = r === this.shade_) {
    const R = this.R, U = R.U; if (this.worn === r && this.wornNear === near) return; this.worn = r; this.wornNear = near; const put = (u, q) => { if (typeof q === 'number') u.value = q; else if (Array.isArray(q)) u.value.set(...q); else if (q?.isMatrix4 || q?.isVector3 || q?.isVector4) u.value.copy(q); else u.value = q; };
    for (const k in r.u) put(U[k], r.u[k]); for (const k in r.s) put(R.skyU[k], r.s[k]); for (const k in r.h) put(R.mHaze.uniforms[k], r.h[k]);
    const g = r.light || this.dark; if (g) { U.uVolR.value = g.vol[0]; U.uVolG.value = g.vol[1]; U.uVolB.value = g.vol[2]; U.uVolC.value = g.vol[3]; U.uVolOrg.value.copy(g.org); U.uVolInv.value.copy(g.inv); }
    U.uVis.value = r.vis || R.openVis; U.uBounce.value = r.bounce || R.black; U.uGround.value = r.ground || R.black; const m = r.map; if (m) U.uMap.value.set(m.org[0], m.org[1], 1 / m.size[0], 1 / m.size[1]); else U.uMap.value.set(0, 0, 1, 1); R.skyU.uClouds.value = r.clouds || R.blank; const e = r.env; if (e) { U.uEnv.value = e.tex; U.uEnvOn.value = 1; if (e.box) { U.uBoxA.value.set(...e.box[1], 1); U.uBoxB.value.set(...e.box[0], 1); U.uBoxC.value.set(...e.at); } else U.uBoxA.value.set(0, 0, 0, 0); } else U.uEnvOn.value = 0;
    const s = R.sh; if (s) { const no = R.noShadow.depthTexture; U.uSh1.value = r.shadow?.tex || no; U.uShM1.value.copy(r.shadow?.m || NOWHERE); if (near && r.sunny) { this.nearIn(); } else { if (!this.out) this.nearOut(); U.uSh0.value = U.uSh2.value = no; U.uShM0.value.copy(NOWHERE); U.uShM2.value.copy(NOWHERE); } }
  }
  // (the pictures that follow the player are put by while another room is drawn, and taken up again)
  nearOut() { const U = this.R.U; this.out = { a: U.uSh0.value, c: U.uSh2.value, A: U.uShM0.value.clone(), C: U.uShM2.value.clone() }; } nearIn() { const o = this.out, U = this.R.U; if (!o) return; U.uSh0.value = o.a; U.uSh2.value = o.c; U.uShM0.value.copy(o.A); U.uShM2.value.copy(o.C); this.out = null; }
  show(r) { if (this.shown === r) return; this.shown = r; for (const q of this.rooms.values()) if (q.group) q.group.visible = q === r; this.R.dome.visible = !!r.dome; }
  // has this room been looked at, or lived in, just now
  live(id) { const r = this.rooms.get(id); return this.t - (r?.at ?? -99) < 40 || this.shade_ === r; }
  // ---- openings
  gate(o) {
    const g = new Gate(o), r = g.r = this.rooms.get(g.room), R = this.R; this.gates.push(g); r.gates.push(g); const b = new THREE.BoxGeometry(g.w / g.s, g.h / g.s, g.deep); b.translate(0, g.h / g.s / 2, -g.deep / 2); const I = [...b.index.array]; I.splice(24, 6); b.setIndex(I); /* open towards you */
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, uniforms: { uT: { value: R.black }, uVP: { value: M4() }, uOn: { value: 0 }, uTone: { value: V().set(...g.tone) }, uPaint: { value: 0 }, uGain: R.U.uGain }, vertexShader: 'uniform mat4 uVP; out vec4 vS; out vec3 vL; void main(){ vec4 w=modelMatrix*vec4(position,1.); vL=position; vS=uVP*w; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: /* glsl */`precision highp float; in vec4 vS; in vec3 vL; uniform sampler2D uT; uniform float uOn,uGain,uPaint; uniform vec3 uTone; out vec4 o; vec3 h3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
      // paint: 1 is brush strokes, 0 is the place itself. Each stroke takes the colour of the place in its middle
      void main(){ vec3 t=uTone*uGain; if(uOn<=0.){ o=vec4(t,0.); return; } vec2 u=clamp(vS.xy/max(vS.w,1e-4)*.5+.5,vec2(.0015),vec2(.9985)); if(uPaint>.004){ vec2 p=vL.xy,px=dFdx(p),py=dFdy(p),ux=dFdx(u),uy=dFdy(u); float D=px.x*py.y-px.y*py.x; mat2 J=abs(D)>1e-9?mat2(ux,uy)*(mat2(py.y,-px.y,-py.x,px.x)/D):mat2(0.); vec2 bs=vec2(0.); float bk=-1.; vec3 br=vec3(.5); for(int L=0;L<2;L++){ vec2 G=L==0?vec2(9.,17.):vec2(19.,31.); vec2 i0=floor(p*G); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 i=i0+vec2(x,y); vec3 h=h3(i+float(L)*37.); vec2 c0=(i+.2+.6*h.xy)/G,d=(p-c0)*G; float a=(h.z-.5)*1.5+sin(c0.x*3.+c0.y*2.)*.7; d=mat2(cos(a),sin(a),-sin(a),cos(a))*d; float e=1.-max(abs(d.x)*.62,abs(d.y)*1.05); float k=e>0.?h.x+float(L)*(h.y>.45?1.2:-2.):-1.; if(k>bk){ bk=k; bs=c0-p; br=vec3(h.y,d.y,h.z); } } } vec2 mv=J*bs*uPaint; u=clamp(u+clamp(mv,vec2(-.08),vec2(.08)),vec2(.002),vec2(.998)); vec4 c=texture(uT,u); float imp=.90+.16*br.x+.12*sin(br.y*13.); c.rgb*=mix(1.,imp,uPaint); c.rgb=mix(c.rgb,c.rgb*vec3(1.05,1.,.92),uPaint*.6); o=vec4(mix(t,c.rgb,uOn),c.a); return; } vec4 c=texture(uT,u); o=vec4(mix(t,c.rgb,uOn),c.a); }` });
    const q = g.mesh = new THREE.Mesh(b, m); q.matrixAutoUpdate = false; q.userData.noMirror = true; q.renderOrder = 40; (r.group || R.root).add(q); q.onBeforeRender = () => { }; this.place(g); return g;
  }
  place(g) { g.mesh.matrix.copy(g.m).multiply(A.makeScale(1, 1, g.depth ?? 1)); /* deep only while a camera is so close that it could see past a shallow one */ g.mesh.updateMatrixWorld(true); }
  pair(a, b) { a.to = b; b.to = a; return a; }
  // ---- before the shadows: the room the player is in puts its light on. Says whether it has a sun to throw any
  // only what stands in a room throws shadows in it (other rooms may lie between it and its sun)
  casters(r) { if (this.cast === r) return; this.cast = r; const L = this.R.castStatic.children; for (const q of L) { if (q.room === undefined) { q.room = null; for (let o = q.userData.src; o; o = o.parent) for (const k of this.rooms.values()) if (k.group === o) q.room = k; } q.visible = !q.room || q.room === r; } }
  shade(R, c) { this.shade_ = c.home_ || this.first; this.casters(this.shade_); this.wear(this.shade_, true); return this.shade_.sunny; }
  // where an opening falls on the picture of a camera: a box from -1 to 1, or null when it is out of sight or seen from behind
  rect(g, cam, PV, clip) {
    if (g.open <= .003 || !g.to) return null; const e = g.local(v.setFromMatrixPosition(cam.matrixWorld)); if (e.z < -.02) return null; if (e.z > (g.far || 60)) return null; const w = g.w / g.s / 2, h = g.h / g.s; if (e.z < .4 && abs(e.x) < w + .3 && e.y > -.3 && e.y < h + .3) return clip || [-1, -1, 1, 1]; let x0 = 9, y0 = 9, x1 = -9, y1 = -9, behind = 0; A.multiplyMatrices(PV, g.m);
    for (const d of [0, -g.deep]) for (let i = 0; i < 4; i++) { P.set(i & 1 ? w : -w, i & 2 ? h : 0, d, 1).applyMatrix4(A); if (P.w < .02) { behind++; continue; } const X = P.x / P.w, Y = P.y / P.w; x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y); }
    if (behind === 8) return null; if (behind) { x0 = min(x0, -1); x1 = max(x1, 1); y0 = min(y0, -1); y1 = max(y1, 1); } const C = clip || [-1, -1, 1, 1]; x0 = max(x0, C[0]); y0 = max(y0, C[1]); x1 = min(x1, C[2]); y1 = min(y1, C[3]); return x1 - x0 < .004 || y1 - y0 < .004 ? null : [x0, y0, x1, y1];
  }
  // ---- before the picture: what is beyond every opening in view. Everything worth drawing is a job; the ones that matter most are done, the others go on showing what they have
  draw(R, c) {
    this.t++; const q = R.quality, low = q.cap < 1.0e6 || R.lite, eye = R.pair ? R.pair.i : 0, home = this.from || c.room_ || this.first, budget = this.budget ?? (R.pair ? 1 : low ? 1 : q.cap < 2e6 ? 2 : 3), deep = low || R.pair ? 1 : 2; const L = []; this.stats.seen = 0; home.at = this.t; (c.home_ || home).at = this.t;
    const look = (r, cam, clip, from, path, depth, weight) => { const PV = M4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); for (const g of r.gates) { if (g === from) continue; const b = this.rect(g, cam, PV, clip); if (!b) continue; const area = (b[2] - b[0]) * (b[3] - b[1]) / 4; if (depth && area < .0025) continue; const key = path + '>' + g.id; let j = this.jobs.get(key); if (!j) this.jobs.set(key, j = { key, g, cam: new THREE.PerspectiveCamera(), slot: null, at: -99, eye: V(), dir: new THREE.Quaternion() });
      j.b = b; j.t = this.t; j.depth = depth; j.area = area; j.parent = path; const k = j.cam, e = v.setFromMatrixPosition(cam.matrixWorld), z = g.local(e).z * g.s; k.matrixAutoUpdate = k.matrixWorldAutoUpdate = false; k.layers.mask = cam.layers.mask; k.near = cam.near; k.far = cam.far; k.fov = cam.fov; k.aspect = cam.aspect; k.matrixWorld.multiplyMatrices(g.over, cam.matrixWorld); k.matrixWorldInverse.copy(k.matrixWorld).invert(); k.projectionMatrix.copy(c.projectionMatrix); k.projectionMatrixInverse.copy(c.projectionMatrixInverse); j.PV = PV.clone();
      // how far what it shows has slipped since it was taken, and how long ago that was
      const f = j.slot?.key === key ? hypot(j.eye.x - e.x, j.eye.y - e.y, j.eye.z - e.z) / max(.25 * g.s, z) * 2.2 + (1 - abs(j.dir.dot(c.quaternion))) * 6 + (this.t - j.at) * .045 : 50; j.z = z; j.need = f * Math.sqrt(area) * weight * (z < 1.3 * g.s ? 3 : 1); L.push(j); this.stats.seen++; if (depth + 1 < deep + 1) look(g.to.r, k, b, g.to, key, depth + 1, weight * .45); } };
    look(home, c, null, null, 'e' + eye, 0, 1); L.sort((a, b) => b.need - a.need); for (const j of L.slice(0, budget)) j.go = true;
    // whatever is right in front of you is always fresh, and nobody is shown an opening with nothing in it if it can be helped
    for (const j of L) if (!j.depth && (j.z < .9 * j.g.s || j.slot?.key !== j.key && j.area > .01)) j.go = true; let n = 0; for (const j of L.filter(q => q.go).sort((a, b) => b.depth - a.depth)) { j.go = false; if (this.render(j, L)) n++; } this.stats.drawn = n;
    this.dress(home, L, 'e' + eye, null); this.wear(home); this.show(home); if (n) R.pack(c, R.mirrorO); if (this.t % 240 === 0) for (const [k, j] of this.jobs) if (this.t - j.t > 240) { if (j.slot) j.slot.key = ''; this.jobs.delete(k); }
  }
  // give each opening of a room the picture that belongs to it from here
  dress(r, L, path, from) { for (const g of r.gates) { const u = g.mesh.material.uniforms, j = L.find(q => q.g === g && q.parent === path); g.mesh.visible = g !== from && g.open > .003; const s = j?.slot?.key === j?.key ? j?.slot : null; u.uOn.value = s ? 1 : 0; u.uT.value = s ? s.rt.texture : this.R.black; if (s) u.uVP.value.copy(j.shot); u.uPaint.value = g.paint || 0; const d = !j || j.z > .55 * g.s ? .14 : 1; if (g.depth !== d) { g.depth = d; this.place(g); } } }
  slot(j) {
    if (j.slot?.key === j.key) return this.fit(j.slot, j); let s = this.slots.find(q => !q.key) || (this.slots.length < (this.R.quality.cap < 1e6 ? 4 : 7) ? this.slots[this.slots.push({ key: '', rt: null }) - 1] : null); if (!s) { let b = null; for (const q of this.slots) { const o = this.jobs.get(q.key); if (!o) { b = q; break; } if (o.t < this.t && (!b || o.t < b.at)) { b = q; b.at = o.t; } } s = b; } if (!s) return null; s.key = j.key; j.slot = s; return this.fit(s, j);
  }
  fit(s, j) { const R = this.R, low = R.quality.cap < 1.0e6, k = j.depth ? low ? .5 : .6 : low ? .8 : 1, w = max(16, ceil(R.W * k)), h = max(16, ceil(R.H * k)), q = s.rt; if (q && abs(q.width / w - 1) < .22 && abs(q.width / q.height / (w / h) - 1) < .02) return s; if (q) { R.owned.delete(q); q.dispose(); } s.rt = R.own(new THREE.WebGLRenderTarget(w, h, { type: HF, format: THREE.RGBAFormat, depthBuffer: true, samples: j.depth ? 0 : min(4, R.samples), minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false })); return s; }
  // draw one
  render(j, L) {
    const R = this.R, r = R.renderer, g = j.g, t = g.to, k = j.cam, s = this.slot(j); if (!s) return false; const rt = s.rt, W = rt.width, H = rt.height, b = j.b, mg = 10, x0 = max(0, floor((b[0] * .5 + .5) * W) - mg), y0 = max(0, floor((b[1] * .5 + .5) * H) - mg), x1 = min(W, ceil((b[2] * .5 + .5) * W) + mg), y1 = min(H, ceil((b[3] * .5 + .5) * H) + mg); if (x1 - x0 < 2 || y1 - y0 < 2) return false;
    // nothing on this side of the far opening may show: the near plane is slid onto it. (Close to the camera the plain one does)
    if (j.z > .10 * g.s) { const nx = Math.sin(t.ry), nz = Math.cos(t.ry), d = -(nx * t.x + nz * t.z) + .004 * t.s; P.set(nx, 0, nz, d).applyMatrix4(A.copy(k.matrixWorld).transpose()); const e = k.projectionMatrix.elements; Q.set((Math.sign(P.x) + e[8]) / e[0], (Math.sign(P.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); P.multiplyScalar(2 / P.dot(Q)); e[2] = P.x; e[6] = P.y; e[10] = P.z + 1; e[14] = P.w; }
    t.r.at = this.t; this.dress(t.r, L, j.key, t); this.wear(t.r); this.show(t.r); R.pack(k); const fx = R.fx.visible; R.fx.visible = !!t.r.fx; rt.scissorTest = true; rt.scissor.set(x0, y0, x1 - x0, y1 - y0); r.setRenderTarget(rt); r.setClearColor(R.look.clear ?? 0, 1); r.clear(); r.render(R.scene, k); R.fx.visible = fx; (j.shot ||= M4()).copy(j.PV); j.at = this.t; j.eye.setFromMatrixPosition(A.copy(g.to.over).multiply(k.matrixWorld)); j.dir.copy(R.camera.quaternion); return true;
  }
  close() { this.slots = []; this.jobs.clear(); this.R.through = null; const c = this.R.camera; c.home_ = c.room_ = null; /* the camera outlives the world */ }
}
