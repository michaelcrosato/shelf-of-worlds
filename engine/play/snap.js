// Taking a picture anywhere: a camera that flies free near the player, what it does to the light, what it keeps sharp, and the shutter.
// It draws nothing on the screen itself; engine/ui/darkroom.js has the buttons, the sheet of choices and the finished picture.
//
//   const s = new Snap(app); s.enter(); each frame: s.fly(dt, input); s.draw(dt); then s.shoot() -> { canvas, w, h }; s.leave()
//
// The picture is drawn at twice the size of the screen and copied in the same breath, because a browser wipes the 3D canvas as soon as it has been shown.
import * as THREE from 'three';
import { teach } from '../audio/motor.js';
const { sin, cos, max, min, abs, exp, hypot, sqrt, atan2, asin, PI, round } = Math, RAD = PI / 180, lim = (v, a, b) => max(a, min(b, v));
teach('snap', { click: (S, C) => { const c = C(.40); S.hiss(c, 0, .020, 1, { f: 2400, q: 1.3, a: .001 }); S.tone(c, 190, 0, .05, .5, { to: 110, type: 'triangle' }); S.hiss(c, .085, .028, .85, { f: 1500, q: 1.5, a: .001 }); S.tone(c, 150, .085, .05, .4, { to: 96, type: 'triangle' }); } });
export const REACH = 12;
// ---- light and colour. Each is a change to whatever the world itself does with its picture. e: brighter by, c: more contrast, s: colour kept, g: grain, m/a: glow over and added, v: darker corners, lo/hi: a tint in the shadows and the lights
export const GRADES = [
  { id: 'plain', name: 'As it is', help: 'The light of the place, left alone.' },
  { id: 'ember', name: 'Last light', help: 'Warm, low and long.', e: 1.05, c: .06, s: 1.06, v: .15, lo: [.014, -.002, -.012], hi: [.068, .018, -.058] },
  { id: 'dew', name: 'First dew', help: 'Cool and clear, like very early.', e: 1.05, s: .88, lo: [-.012, .010, .032], hi: [-.024, .014, .036] },
  { id: 'holiday', name: 'Old holiday', help: 'A print that lay in the sun for years.', e: 1.04, c: -.24, s: .76, g: .012, v: .2, lo: [.060, .046, .066], hi: [.034, .014, -.046] },
  { id: 'ink', name: 'Ink', help: 'Black and white, and plenty of both.', e: 1.06, c: .36, s: 0, g: .016, v: .3 },
  { id: 'tea', name: 'Tea and paper', help: 'Brown and soft, like a page.', e: 1.02, c: .02, s: 0, g: .012, v: .35, lo: [.050, .018, -.016], hi: [.050, .008, -.076] },
  { id: 'arcade', name: 'Arcade', help: 'Every colour turned up.', c: .16, s: 1.34, lo: [-.010, .000, .070], hi: [.050, -.030, .030] },
  { id: 'dream', name: 'Daydream', help: 'Soft, with a glow round the lights.', e: 1.08, c: -.10, s: 1.02, m: .26, a: .10, lo: [.028, .012, .036], hi: [.026, .008, .018] },
  { id: 'reel', name: 'Night reel', help: 'Teal shadows and amber lamps.', c: .20, s: .94, v: .5, lo: [-.028, .018, .034], hi: [.050, .008, -.046] }
];
// ---- what goes round it. The same few lines draw it over the screen while you aim, and on the finished picture
export const FRAMES = [
  { id: '', name: 'None' }, { id: 'edge', name: 'White edge' }, { id: 'card', name: 'Postcard' }, { id: 'stamp', name: 'Stamp' }, { id: 'slide', name: 'Slide' }, { id: 'wide', name: 'Wide' }
];
const PAPER = '#f6f1e6', DARK = '#12100e';
// o: { title, day } are written on a postcard; left out while you aim
export function frame(g, w, h, id, o = {}) {
  if (!id) return; const s = min(w, h), hole = (x, y, a, b, r) => { g.beginPath(); g.rect(0, 0, w, h); g.moveTo(x + r, y); g.arcTo(x, y, x, y + b, r); g.arcTo(x, y + b, x + a, y + b, r); g.arcTo(x + a, y + b, x + a, y, r); g.arcTo(x + a, y, x, y, r); g.closePath(); g.fill('evenodd'); }; g.save();
  if (id === 'edge') { const e = s * .034; g.fillStyle = PAPER; hole(e, e, w - 2 * e, h - 2 * e, .01); }
  else if (id === 'slide') { const e = s * .046; g.fillStyle = DARK; hole(e, e, w - 2 * e, h - 2 * e, s * .05); }
  else if (id === 'wide') { const k = w >= h ? 2.35 : 1, b = max(0, (h - w / k) / 2); g.fillStyle = '#000'; g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); }
  else if (id === 'card') {
    const e = s * .040, f = s * .150; g.fillStyle = PAPER; hole(e, e, w - 2 * e, h - e - f, .01); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = max(1, s * .0016); g.strokeRect(e, e, w - 2 * e, h - e - f);
    if (o.title) { g.fillStyle = '#2b2622'; g.textBaseline = 'middle'; const y = h - f * .5, day = o.day || ''; let z = f * .36; const fit = v => { g.font = `650 ${v}px Archivo, "Helvetica Neue", Arial, sans-serif`; return g.measureText(o.title).width; }, room = (w - 2 * e) * (day ? .66 : 1); while (fit(z) > room && z > 8) z *= .93; g.textAlign = 'left'; g.fillText(o.title, e, y); if (day) { g.font = `500 ${min(z, f * .24)}px Archivo, "Helvetica Neue", Arial, sans-serif`; g.fillStyle = 'rgba(43,38,34,.66)'; g.textAlign = 'right'; g.fillText(day, w - e, y); } }
  } else if (id === 'stamp') {
    // an edge torn along its holes, lying on something dark
    const m = s * .022, e = s * .062, n = max(8, round((w - 2 * m) / (s * .040))), k = max(8, round((h - 2 * m) / (s * .040))), dx = (w - 2 * m) / n, dy = (h - 2 * m) / k, r = min(dx, dy) * .30; g.fillStyle = PAPER; hole(e, e, w - 2 * e, h - 2 * e, .01); g.fillStyle = o.dark || DARK; g.beginPath(); g.rect(0, 0, w, m); g.rect(0, h - m, w, m); g.rect(0, m, m, h - 2 * m); g.rect(w - m, m, m, h - 2 * m); g.fill(); g.beginPath();
    for (let i = 0; i <= n; i++) for (const y of [m, h - m]) { g.moveTo(m + i * dx + r, y); g.arc(m + i * dx, y, r, 0, 7); } for (let i = 1; i < k; i++) for (const x of [m, w - m]) { g.moveTo(x + r, m + i * dy); g.arc(x, m + i * dy, r, 0, 7); } g.fill();
  } g.restore();
}
// ---- what is sharp. One pass round every dot: a neighbour counts when its own blur reaches this far, so sharp things keep their edges (after D. Gustafsson's single pass)
const SOFT = /* glsl */`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT,uZ; uniform vec2 uZk,uPx; uniform vec4 uF; // uF: metres to what is sharp, how soft, the widest it gets in dots, how far apart the looks are
  float zl(vec2 u){ return uZk.x/max(1e-7,uZk.y-texture(uZ,u).r); } float coc(float z){ return clamp(abs(z-uF.x)/z*uF.y,0.,uF.z); }
  void main(){ vec4 c=texture(uT,vUv); float z=zl(vUv),k=coc(z); vec3 s=min(c.rgb,vec3(24.)); float n=1.,r=uF.w,a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*.9; for(int i=0;i<220;i++){ if(r>=uF.z) break; vec2 u=clamp(vUv+vec2(cos(a),sin(a))*uPx*r,.0005,.9995); vec3 q=min(texture(uT,u).rgb,vec3(24.)); float y=zl(u),b=coc(y); if(y>z) b=min(b,k*2.); s+=mix(s/n,q,smoothstep(r-.5,r+.5,b)); n+=1.; a+=2.39996323; r+=uF.w/r; } o=vec4(s/n,c.a); }`;
const FAR = /* glsl */`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uZ; uniform vec2 uZk,uP; void main(){ float z=1e9; for(int i=0;i<9;i++){ vec2 u=uP+vec2(float(i%3)-1.,float(i/3)-1.)*.006; z=min(z,uZk.x/max(1e-7,uZk.y-texture(uZ,u).r)); } float v=clamp(log2(z+1.)/10.,0.,.9999); vec3 e=fract(v*vec3(1.,255.,65025.)); e.xy-=e.yz/255.; o=vec4(e,1.); }`;
export const SOFTS = [0, .055, .135];

export class Snap {
  constructor(app) { this.app = app; this.on = false; this.look = { grade: 0, bright: 0, soft: 0, at: 0, frame: 0, pose: 0, time: 0 }; this.v = { x: 0, y: 0, z: 0 }; this.mine = null; }
  get W() { return this.app.world; }
  // begin where the camera is now
  enter() {
    const A = this.app, W = this.W, R = A.R, c = R.camera, L = this.look, d = c.getWorldDirection(new THREE.Vector3()), m = W.me; this.on = true; this.pair = R.pair || null; if (this.pair) { R.share(null); } this.fit();
    this.x = c.position.x; this.y = c.position.y; this.z = c.position.z; this.yaw = atan2(-d.x, -d.z); this.pitch = asin(lim(d.y, -1, 1)); this.roll = 0; this.fov = c.fov; this.v.x = this.v.y = this.v.z = 0; this.home = { x: m.x, y: m.y + 1.1, z: m.z }; if (hypot(this.x - m.x, this.y - m.y - 1.1, this.z - m.z) > REACH) this.home.free = 1; // looking on from a seat or a wheel: the reach is measured from the camera
    if (this.home.free) Object.assign(this.home, { x: this.x, y: this.y, z: this.z }); L.pose = 0; L.at = 0; L.time = 0; this.kept = this.folk().map(p => ({ p, ...pick(p) })); this.last = 0; W.unseen = false; const cr = W.crowd; this.solid = cr?.o.solid; if (cr) { cr.o.solid = true; for (const p of cr.people) if (p.thin) { p.thin = 0; cr.a[(p.row * (cr.a.length / cr.max / 4) + 63) * 4] = 0; } }
    R.optic = () => this.focus(); this.skin(m);
  }
  leave() {
    if (!this.on) return; const A = this.app, W = this.W, R = A.R; this.on = false; R.optic = null; this.mine?.rt?.dispose(); this.mine?.m.dispose(); this.mine?.far.dispose(); this.mine?.one.dispose(); this.mine = null; if (W) { W.unseen = false; if (W.crowd) W.crowd.o.solid = this.solid; for (const { p, ...k } of this.kept || []) Object.assign(p, k); } this.kept = null; R.camera.up.set(0, 1, 0);
    if (this.pair) { const P = this.pair; this.pair = null; if (A.two && W?.two) { R.share(P); A.size(); } }
  }
  // the whole screen for one camera
  fit() { const c = this.app.R.camera; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); }
  // whoever can be asked to wave: people on their own two feet
  folk() { const W = this.W, L = [], see = () => { if (W.mover === W.feet && W.crowd?.people.includes(W.me) && !W.me.busy && !W.mover.hides) L.push(W.me); }; see(); if (W.two) W.as(W.two, see); return L; }
  skin() { this.poses = this.W.def.photo?.poses || (this.kept.length ? POSES : [POSES[0], POSES[POSES.length - 1]]); }
  // hold a pose, or go back to how you stood. A world whose player is no person may bring its own: def.photo = { poses: [{ name, on(W, p, dt), off(W) }] }
  pose(i) { const L = this.poses, W = this.W, was = L[this.look.pose]; if (was?.off) was.off(W); for (const { p, ...k } of this.kept) Object.assign(p, k); this.look.pose = (i + L.length) % L.length; const q = L[this.look.pose]; W.unseen = !!q.hide; this.last = 1.2; }
  hold(dt) {
    const q = this.poses[this.look.pose], W = this.W; if (this.last > 0) this.last -= dt; if (q.on) q.on(W, W.me, dt);
    for (const { p, ...k } of this.kept) { if (q.act !== undefined) { p.act = q.act; p.happy = q.happy || 0; p.air = q.air || 0; p.vy = q.air ? 2.2 : 0; p.y = k.y + (q.up || 0); p.speed = 0; p.phase = 0; p.turn = 0; p.rx = p.rz = 0; p.lookx = 0; p.look = 0; const want = atan2(this.x - p.x, this.z - p.z); p.ry += atan2(sin(want - p.ry), cos(want - p.ry)) * (1 - exp(-dt * 7)); } if (q.act !== undefined || this.last > 0) { p.wait = (p.wait || 0) + dt; p.ahead = (p.ahead || 0) + dt; } }
  }
  // ---- flying. move: along the picture, up: -1 .. 1, near: -1 .. 1 (zoom), tilt: -1 .. 1
  fly(dt, I) {
    const g = I.held, up = (I.held('up') ? 1 : 0) - (I.held('down') ? 1 : 0), near = I.value('near') - I.value('wide'), tilt = (I.held('right') ? 1 : 0) - (I.held('left') ? 1 : 0), f = this.fov / 58; void g; this.zoom(near * dt * 1.5 - (I.zoom || 0) * .09); I.zoom = 0;
    this.yaw -= I.look.x * f; this.pitch = lim(this.pitch - I.look.y * f, -1.45, 1.45); if (tilt) this.roll = lim(this.roll + tilt * dt * .55, -.8, .8); else if (abs(this.roll) < .03) this.roll *= exp(-dt * 6);
    const sp = 3.4 * lim(f, .25, 1.15), mx = I.move.x * sp, my = -I.move.y * sp, cy = cos(this.yaw), sy = sin(this.yaw), cp = cos(this.pitch), v = this.v, k = 1 - exp(-dt * 9), wx = cy * mx - sy * cp * my, wy = sin(this.pitch) * my + up * sp * .8, wz = -sy * mx - cy * cp * my; v.x += (wx - v.x) * k; v.y += (wy - v.y) * k; v.z += (wz - v.z) * k; this.go(v.x * dt, v.y * dt, v.z * dt);
  }
  zoom(k) { if (k) this.fov = lim(this.fov * exp(-k), 11, 88); }
  // one step, slid along whatever is in the way, never further off than the reach
  go(dx, dy, dz) {
    const W = this.W, S = W.space, H = this.home, r = .16, wet = W.R.mirrorO?.y, over = wet !== undefined && this.y > wet + .1, free = (x, y, z) => y > S.height(x, z) + .14 && !(over && y < wet + .12) && !S.inside(x, y, z, r), stuck = !free(this.x, this.y, this.z);
    for (const [a, b, c] of [[dx, 0, 0], [0, dy, 0], [0, 0, dz]]) { const x = this.x + a, y = this.y + b, z = this.z + c; if (!stuck && !free(x, y, z)) continue; const d = hypot(x - H.x, y - H.y, z - H.z); if (d > REACH && d > hypot(this.x - H.x, this.y - H.y, this.z - H.z)) continue; this.x = x; this.y = y; this.z = z; }
  }
  place() {
    const c = this.app.R.camera, r = this.roll, cy = cos(this.yaw), sy = sin(this.yaw), cp = cos(this.pitch), sp = sin(this.pitch); c.position.set(this.x, this.y, this.z); c.up.set(sy * sp * cos(r) + cy * sin(r), cp * cos(r), cy * sp * cos(r) - sy * sin(r)); c.lookAt(this.x - sy * cp, this.y + sp, this.z - cy * cp); if (abs(c.fov - this.fov) > .001) { c.fov = this.fov; c.updateProjectionMatrix(); }
  }
  // a frame: the world stands still or creeps, whoever poses goes on
  step(dt) { const W = this.W; for (const p of [W.first, W.two]) if (p) W.as(p, () => { W.cam.close = 9; }); this.hold(dt);
    // the hands are on the camera now: nobody in the world is to take them for steps
    const I = this.app.input, was = [I.move, I.look, I.hit, I.down]; I.move = { x: 0, y: 0 }; I.look = { x: 0, y: 0 }; I.hit = {}; I.down = {}; try { W.step(this.look.time ? dt * .14 : 0, false); } finally { [I.move, I.look, I.hit, I.down] = was; } this.place();
  }
  draw(dt) { const R = this.app.R, u = R.mOut.uniforms, was = ['uGr', 'uGr2', 'uTintLo', 'uTintHi', 'uFoc'].map(k => [k, u[k].value.clone()]); this.grade(u); try { R.render(dt); } finally { for (const [k, v] of was) u[k].value.copy(v); } }
  grade(u) { const L = this.look, q = GRADES[L.grade], a = u.uGr.value, b = u.uGr2.value, lo = q.lo || [0, 0, 0], hi = q.hi || [0, 0, 0]; a.x *= (q.e || 1) * 2 ** L.bright; a.y = max(0, a.y + (q.c || 0)); a.z *= q.s ?? 1; a.w += q.g || 0; b.x = min(.6, b.x + (q.m || 0)); b.y += q.a || 0; b.z += q.v || 0; for (const [k, t] of [['uTintLo', lo], ['uTintHi', hi]]) { const v = u[k].value; v.x += t[0]; v.y += t[1]; v.z += t[2]; } if (L.soft) u.uFoc.value.w = 0; }
  // ---- soft focus: how far off what is sharp is. at 0: on you
  dist() { if (this.look.at) return this.look.at; const m = this.W.me; return max(.3, hypot(this.x - m.x, this.y - (m.y + 1.3), this.z - m.z)); }
  tools() {
    if (this.mine) return this.mine; const R = this.app.R, n = v => ({ value: v }), v2 = () => n(new THREE.Vector2()); return this.mine = { m: R.fsMade(SOFT, { uT: n(null), uZ: n(null), uZk: v2(), uPx: v2(), uF: n(new THREE.Vector4()) }), far: R.fsMade(FAR, { uZ: n(null), uZk: v2(), uP: v2() }), one: new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), rt: null };
  }
  depth(u) { const R = this.app.R, c = R.camera; u.uZ.value = R.rtMain.depthTexture; u.uZk.value.set(c.near * c.far / (c.far - c.near), c.far / (c.far - c.near)); }
  // called by the renderer between the picture and its glow: gives back the softened one, or nothing
  focus() {
    const s = SOFTS[this.look.soft]; if (!s) return null; const R = this.app.R, T = this.tools(), W = R.W, H = R.H, f = this.dist(), most = max(2, H * .034 * min(1, W / H * 1.3)), looks = this.fine ? (R.quality.phone ? 110 : 190) : R.quality.phone ? 44 : 84; if (!T.rt || T.rt.width !== W || T.rt.height !== H) { T.rt?.dispose(); T.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false }); }
    // the longer the lens, the softer, as with real glass
    const u = T.m.uniforms, tele = lim(34 / this.fov, .7, 2.2); u.uT.value = R.rtMain.texture; this.depth(u); u.uPx.value.set(1 / W, 1 / H); u.uF.value.set(f, min(most * 1.6, s * tele * H / max(.8, f)), most, max(.5, most * most / (2 * looks))); R.pass(T.m, T.rt); return T.rt.texture;
  }
  // make whatever is at this spot of the screen (0 .. 1, from the top left) the sharp one. Gives back how far off it is, or 0 when that cannot be told
  point(x = .5, y = .5) {
    const R = this.app.R, T = this.tools(), b = new Uint8Array(4); let d = 0; try { this.depth(T.far.uniforms); T.far.uniforms.uP.value.set(x, 1 - y); R.pass(T.far, T.one); R.renderer.readRenderTargetPixels(T.one, 0, 0, 1, 1, b); R.renderer.setRenderTarget(null); d = 2 ** ((b[0] / 255 + b[1] / 65025 + b[2] / 16581375) * 10) - 1; } catch { d = 0; } if (!(d > .15)) return 0;
    this.look.at = min(300, d); return d;
  }
  // ---- the shutter
  // where the finished 3D picture is read from (a test puts something else here)
  source() { return this.app.R.renderer.domElement; }
  // the size: twice the screen, as far as the machine can hold it
  size() { const R = this.app.R, [w, h, d] = R.css, most = min(4096, R.renderer.capabilities.maxTextureSize || 4096), cap = R.quality.phone ? 4.6e6 : 8.8e6; return max(d, min(d * 2, most / max(w, h), sqrt(cap / (w * h)))); }
  shoot(o = {}) {
    const R = this.app.R, [w, h, d] = R.css, was = [R.scale, R.lite, R.quality.samples], g = R.renderer.getContext(); let out = null; for (const k of [this.size(), d]) {
      try { R.scale = 1; R.lite = false; if (w * h * k * k > 4.2e6) R.quality.samples = min(was[2], 2); this.fine = true; R.resize(w, h, k); while (g.getError()); /* whatever was there before */ this.draw(0); const s = this.source(), c = document.createElement('canvas'), bad = g.getError() || g.isContextLost(); if (!bad) { c.width = s.width; c.height = s.height; const q = c.getContext('2d'); q.drawImage(s, 0, 0); frame(q, c.width, c.height, FRAMES[this.look.frame].id, o); out = { canvas: c, w: c.width, h: c.height }; } } catch (e) { console.warn('no picture at this size', e); }
      if (out) break; }
    this.fine = false; [R.scale, R.lite] = was; R.quality.samples = was[2]; R.resize(w, h, d); return out;
  }
}
const pick = p => Object.fromEntries(['act', 'hold', 'air', 'vy', 'happy', 'speed', 'phase', 'turn', 'ry', 'y', 'look', 'lookx', 'rx', 'rz', 'snap'].map(k => [k, p[k]]));
export const POSES = [{ name: 'As you were' }, { name: 'Wave', act: 'wave' }, { name: 'Sit down', act: 'picnic' }, { name: 'Jump', act: '', air: .5, up: .62, happy: .8 }, { name: 'Cheer', act: '', happy: 1 }, { name: 'Dance', act: 'dance' }, { name: 'Out of the picture', hide: 1 }];
