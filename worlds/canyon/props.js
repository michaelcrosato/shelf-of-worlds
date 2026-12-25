// The long wooden trestle, the railway with its freight train, wires on poles, billboards, a wind pump, a lorry that never made it home, and signs.
import { THREE } from '../../engine/world.js';
import { Geo, curve, sag, random } from '../../engine/gfx/geo.js';
import { letters } from '../../engine/kit/build.js';
import { bale } from './stop.js';
import * as P from './plan.js';
const { sin, cos, PI, max, min, abs, hypot, atan2, floor } = Math, { land, at, side, AT, LEN, RAIL, ROAD, onRoad, rock, mix, noise, sm } = P;
const WOOD = { l: 'timber', c: [.56, .40, .29], u: .6 }, OLD = { l: 'timber', c: [.70, .56, .44], u: .7 }, IRON = { l: 'rust', c: [.9, .8, .75], u: .5 }, STEEL = { l: 'plastic', c: [.62, .63, .64], m: .85, r: 0 }, BLK = { l: 'plastic', c: [.04, .04, .045], r: .15 };
const beam = (g, a, b, w, h) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = hypot(dx, dy, dz); g.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, atan2(dx, dz), -Math.asin(dy / L)).box(w, h, L, .012).pop(); };
export function trestle(W, g) {
  const R = random(8), s0 = AT.tres0 - 1.5, s1 = AT.tres1 + 1.5, n = Math.round((s1 - s0) / .30);
    for (let i = 0; i < n; i++) { const s = mix(s0, s1, (i + .5) / n), q = at(s), t = R(.72, 1.15); g.set({ l: 'timber', c: [.80 * t, .60 * t, .45 * t], u: .5, a: 1 }); g.push(q.x, q.y - .055 + R(-.008, .008), q.z, q.ry + R(-.012, .012)).box(q.w * 2 + 1.5 + R(-.12, .16), .11, .275, .012).pop(); }
  const m = Math.ceil((s1 - s0) / 6.2); let prev = null; for (let i = 0; i <= m; i++) { const s = mix(s0 + .4, s1 - .4, i / m), q = at(s), p = (d, y) => [q.x - q.tz * d, y, q.z + q.tx * d], top = q.y - .52; g.set(WOOD); beam(g, p(-q.w - .5, top), p(q.w + .5, top), .34, .34);
    const P4 = [-3.0, -1.1, 1.1, 3.0].map(d => { const lean = d * .16, y0 = land(...[0, 2].map(k => p(d * 1.5, 0)[k])), H = top - y0, e = d + (abs(d) > 2 ? Math.sign(d) * H * .13 : lean * .2); const yb = land(p(e, 0)[0], p(e, 0)[2]) - .5; return [d, e, yb]; });
    for (const [d, e, yb] of P4) { if (top - yb < .7) continue; beam(g, p(e, yb), p(d, top), .30, .30); } // sills and crossed braces, one set for every 4 m of height
    const lo = max(...P4.map(v => v[2])) + .3; for (let y = top; y > lo + 1.6; y -= 4) { const y2 = max(lo, y - 4), k = v => (d => mix(d[1], d[0], (v - d[2]) / (top - d[2]))); g.set({ ...WOOD, c: [.50, .35, .25] });
      for (const z of [-.2, .2]) { const f = (v, j) => { const a = p(k(v)(P4[j]), v); return [a[0] + q.tx * z, a[1], a[2] + q.tz * z]; }; beam(g, z < 0 ? f(y - .2, 0) : f(y - .2, 3), z < 0 ? f(y2, 3) : f(y2, 0), .09, .22); } beam(g, p(k(y2)(P4[0]) - .3, y2), p(k(y2)(P4[3]) + .3, y2), .20, .24); }
    if (prev) { g.set(WOOD); for (const d of [-2.6, -.9, .9, 2.6]) { const a = side(prev.s, d), b = side(s, d); beam(g, [a[0], prev.q.y - .24, a[1]], [b[0], q.y - .24, b[1]], .22, .30); } if (top - lo > 5) { g.set({ ...WOOD, c: [.50, .35, .25] });
      for (const e of [0, 3]) { const a = prev.P4[e], b = P4[e], h = v => (d, yy) => mix(d[1], d[0], (yy - d[2]) / (v - d[2])), y1 = top - 4, A = prev.p(h(prev.top)(a, y1), y1), B = p(h(top)(b, top - .4), top - .4), y3 = max(a[2] + .4, y1); if (y3 < top - 2) beam(g, [A[0], y3, A[2]], B, .10, .22); } } } prev = { s, q, P4, p, top }; }
  // guard timbers and low rails
  for (const d of [-1, 1]) { const N = Math.ceil((s1 - s0) / 2.6); let last = null;
    for (let i = 0; i <= N; i++) { const s = mix(s0, s1, i / N), q = at(s), [x, z] = side(s, d * (q.w + .22)); g.set(OLD); g.push(x, q.y + .42, z, q.ry).box(.16, .98, .16, .015).pop();
    if (last) { beam(g, [last[0], last[1] + .14, last[2]], [x, q.y + .14, z], .24, .24); beam(g, [last[0], last[1] + .80, last[2]], [x, q.y + .80, z], .07, .20); } last = [x, q.y, z]; } }
  for (const s of [AT.tres0 - 1.2, AT.tres1 + 1.2]) { const q = at(s), e = s < AT.tres0 ? 1 : -1; g.set({ ...WOOD, c: [.48, .34, .25] }); for (let k = 0; k < 9; k++) g.push(q.x + q.tx * e * (1.2 + k * .10), q.y - .75 - k * .46, q.z + q.tz * e * (1.2 + k * .10), q.ry).box(q.w * 2 + 5.4, .42, .40, .02).pop(); }
}
// ---- rails on sleepers on a bed of stones, and poles with wires that sag from one to the next
export function railway(W, g, w) {
  const X0 = -372, X1 = 374, y = RAIL.y, pt = x => [x, y, RAIL.z(x)], ry = x => atan2(1, (RAIL.z(x + 1) - RAIL.z(x - 1)) / 2);
    { const n = 190; g.set({ l: 'gravel', c: [.62, .46, .38], u: .35 }); g.surf((u, v) => { const x = mix(X1, X0, u), a = [-2.6, -1.5, 1.5, 2.6][Math.round(v * 3)], h = [-.75, -.06, -.06, -.75][Math.round(v * 3)]; return [x, y + h, RAIL.z(x) + a]; }, n, 3, { both: false, size: [746, 5] });
    } for (let x = X0; x < X1; x += .95) { g.set({ l: 'timber', c: [.40, .30, .24].map(v => v * (.8 + .4 * noise(x, 1))), u: .8 }); g.push(x, y - .02, RAIL.z(x), ry(x)).block(2.5, .10, .26, {}).pop(); }
  for (const e of [-.72, .72]) { g.set(IRON); const L = []; for (let x = X0; x <= X1; x += 6) L.push([x, y + .17, RAIL.z(x) + e]);
    for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; g.push((a[0] + b[0]) / 2, y + .15, (a[2] + b[2]) / 2, atan2(b[0] - a[0], b[2] - a[2])); g.box(.07, .16, 6.05, 0); g.set({ ...STEEL, c: [.9, .82, .72], r: -.2 }); g.push(0, .083, 0).box(.055, .008, 6.05, 0).pop(); g.set(IRON); g.pop(); } }
  // the mouths of the tunnels
  for (const [x, f] of [[-338, 1], [346, -1]]) { const p = pt(x); g.push(p[0], y, p[2], f * PI / 2); g.set({ l: 'timber', c: [.5, .37, .28], u: .6 }); for (const s of [-1, 1]) g.push(s * 2.5, 2.4, .2).box(.5, 5.4, .8, .03).pop(); g.push(0, 5.2, .2).box(6.4, .6, 1.0, .04).pop(); g.push(0, 6.0, .1).box(5.2, 1.0, .5, .03).pop();
    g.set({ l: 'plastic', c: [.004, .003, .003], r: .5, a: 0 }); g.patch([-2.4, -.4, .1], [4.8, 0, 0], [0, 5.5, 0]); g.set({ l: 'strata', c: [.7, .3, .18], u: .12 }); g.push(0, 0, -2).block(13, 9.5, 4, {}).pop(); g.pop(); }
  const S = W.space, wire = []; let last = null; for (let x = -322; x <= 330; x += 36) { const z = RAIL.z(x) - 8.5, h = land(x, z), q = onRoad(x, z); if (q && abs(q.d) < q.w + 2) { last = null; continue; } const lean = .035 * sin(x * 1.7); g.push(x, h, z, PI / 2 + .02 * sin(x), 0, lean);
    g.set({ l: 'timber', c: [.46, .34, .26], u: .7 }); g.push(0, -.5, 0).cyl(.15, .10, 8.6, 8).pop(); for (const [yy, ww] of [[7.5, 2.3], [6.8, 1.9]]) g.push(0, yy, 0).box(.10, .13, ww, .01).pop(); g.set({ l: 'plastic', c: [.30, .55, .50], r: -.2 });
    const pins = [[7.5, -1.0], [7.5, -.45], [7.5, .45], [7.5, 1.0], [6.8, -.8], [6.8, .8]]; const P1 = pins.map(([a, b]) => { g.push(0, a + .15, b).cyl(.05, .035, .13, 6).pop(); const v = new THREE.Vector3(0, a + .24, b).applyMatrix4(g.m); return [v.x, v.y, v.z]; }); g.pop(); S.post(x, z, .2, { y1: h + 7 });
    if (last && x - last.x < 40) P1.forEach((b, i) => wire.push([last.P[i], b])); last = { x, P: P1 }; }
  w.set({ l: 'plastic', c: [.05, .045, .045], r: .3 }); for (const [a, b] of wire) w.tube(sag(a, b, .75, 7), .016, 3, { keep: 1 });
}
// ---- the train: an old slow engine and what it pulls
const FR = new THREE.Frustum(), PM = new THREE.Matrix4(), SP = new THREE.Sphere(new THREE.Vector3(), 8);
export class Train {
  constructor(W) {
    this.W = W; const R = W.R, mat = W.mat({ bump: .8 }), mk = (g, n) => { const m = R.add(new THREE.InstancedMesh(g.geometry(), mat, n), { actor: true, cast: false }); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m; };
      this.kinds = { loco: mk(loco(), 1), box: mk(boxcar([.46, .12, .07], 'BIG SKY'), 3), box2: mk(boxcar([.12, .26, .30], 'SALT AND GRAIN'), 2), hop: mk(hopper(), 4), tank: mk(tankcar(), 2) }; this.list = ['loco', 'box', 'hop', 'hop', 'box2', 'tank', 'box', 'hop', 'hop', 'box2', 'tank', 'box']; this.gap = 13.6; this.x = 40;
      this.v = 15.5; this.m = new THREE.Matrix4(); this.t = 0; this.solid = this.list.map(() => { const s = W.space.mover({ x: 0, z: 0, hw: 1.5, hd: 6.4, c: 1, s: 0, y0: 0, y1: 8, cam: false }); return s; }); this.place();
  }
  update(dt) { const W = this.W, me = W.me; this.t += dt; const near = abs(me.z - RAIL.z(me.x)) < 95 && abs(me.x - this.x) < 160; this.x += this.v * dt; if (this.x - this.list.length * this.gap > 380) this.x = -385;
    if (near && (this.toot = (this.toot ?? 3) - dt) < 0) { this.toot = 17; W.sound.play('train', { x: this.x, z: RAIL.z(this.x), k: 1 }); } this.place(); W.sound.rate('train', 1); const l = W.sound.loops?.get?.('train');
    if (l) { const c = max(this.x - this.list.length * this.gap, min(this.x, me.x)); l.o.x = c; l.o.z = RAIL.z(c); } if (this.smoke === undefined) this.smoke = 0;
    if ((this.smoke += dt * (near || hypot(me.x - this.x, me.z - 240) < 260 ? 5 : 0)) > 1) { this.smoke = 0; W.fx.dust.puff(this.x + 1.5, RAIL.y + 5.0, RAIL.z(this.x), this.v * .5, 2.4, 0, { size: .4, grow: 2.6, life: 3.2, fall: -.5, alpha: .34, c: [.16, .14, .14] }); } }
  // a wagon of any kind is only drawn while one of them is in the picture
  see(c) { FR.setFromProjectionMatrix(PM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); for (const k in this.kinds) this.kinds[k].visible = false; this.list.forEach((k, i) => { const s = this.solid[i], m = this.kinds[k]; if (!m.visible && !s.off) { SP.center.set(s.x, RAIL.y + 2, s.z); m.visible = FR.intersectsSphere(SP); } }); }
  place() { const n = {}; this.list.forEach((k, i) => { const x = this.x - i * this.gap - (i ? 1.2 : 0), hid = abs(x) > 372, m = this.kinds[k], j = n[k] = (n[k] ?? -1) + 1, z = RAIL.z(x), a = atan2(12, RAIL.z(x + 6) - RAIL.z(x - 6)), sway = .006 * sin(this.t * 2.1 + i); this.m.makeRotationFromEuler(new THREE.Euler(0, a, sway, 'YXZ')); if (hid) this.m.makeScale(0, 0, 0); this.m.setPosition(x, RAIL.y + .16, z); this.m.toArray(m.instanceMatrix.array, j * 16); m.instanceMatrix.needsUpdate = true; const s = this.solid[i]; s.x = x; s.z = z; s.c = cos(a); s.s = sin(a); s.off = hid; s.v = [this.v, 0]; });
    }
}
const bogie = (g, z) => { g.set({ ...BLK, c: [.07, .06, .06] }); for (const s of [-1, 1]) { g.push(s * .95, .48, z).box(.14, .30, 2.3, .03).pop(); for (const e of [-.8, .8]) { g.set(IRON); g.push(s * .72 - .06, .44, z + e, 0, 0, -PI / 2).cyl(.44, .44, .13, 14).pop(); g.set({ ...BLK, c: [.07, .06, .06] }); } } };
function loco() { const g = new Geo(3), A = { l: 'panel', c: [.52, .09, .06], u: .3, r: -.05 }, B = { l: 'panel', c: [1.05, .86, .56], u: .3, r: 0 }; for (const z of [-4.2, 4.2]) bogie(g, z); g.set(BLK); g.push(0, 1.05, 0).box(2.9, .34, 13.0, .05).pop(); g.push(0, .72, 0).box(2.0, .6, 3.4, .1).pop(); g.set(A);
  g.push(0, 2.45, -1.6).box(1.9, 2.5, 8.6, .12).pop(); g.push(0, 2.0, 5.3).box(1.9, 1.7, 1.9, .16).pop(); g.set(B); g.push(0, 2.72, 3.5).box(2.8, 3.0, 2.0, .14).pop(); g.push(0, 1.75, -1.6).box(1.94, .34, 8.64, .02).pop(); g.push(0, 1.65, 5.3).box(1.95, .30, 1.95, .02).pop(); g.set(A);
  g.push(0, 4.30, 3.5).box(2.95, .18, 2.3, .08).pop(); g.set({ l: 'plastic', c: [.03, .04, .045], r: -.35 }); g.push(0, 3.35, 4.51).box(2.3, .75, .03, .01).pop();
  for (const s of [-1, 1]) { g.push(s * 1.41, 3.35, 3.5).box(.03, .75, 1.3, .01).pop(); g.set({ ...BLK }); for (let i = 0; i < 7; i++) g.push(s * .96, 2.7, -5.0 + i * 1.05).box(.03, 1.2, .72, .01).pop(); g.set(STEEL); g.tube([[s * 1.38, 1.25, -6.2], [s * 1.38, 2.2, -6.2], [s * 1.38, 2.2, 2.3]], .03, 5);
  for (let i = 0; i < 5; i++) g.tube([[s * 1.38, 1.25, -5 + i * 1.7], [s * 1.38, 2.2, -5 + i * 1.7]], .025, 4); g.push(s * .97, 2.75, -1.6, s * PI / 2); letters(g, 'LONG ROAD', 0, .95, .01, .42, { l: 'plastic', c: [1.1, .9, .6] }, { r: .03 }); g.pop(); g.set({ l: 'plastic', c: [.03, .04, .045], r: -.35 });
  } g.set({ l: 'plastic', c: [1.8, 1.6, 1.2], g: 2.4 }); for (const s of [-.22, .22]) g.push(s, 3.95, 4.54, 0, PI / 2).cyl(.14, .14, .06, 12).pop(); g.set(BLK); g.push(0, 3.95, -2.6).cyl(.22, .26, .5, 10).pop(); g.push(0, .75, 6.6).box(2.6, .8, .18, .04).pop(); g.set({ l: 'plastic', c: [1.0, .55, .06] });
  for (let i = 0; i < 5; i++) g.push(-1.0 + i * .5, .75, 6.70, 0, 0, .7).box(.13, .8, .02, 0).pop(); return g; }
function boxcar(c, name) { const g = new Geo(4); for (const z of [-4.3, 4.3]) bogie(g, z); g.set(BLK); g.push(0, 1.0, 0).box(2.8, .24, 12.2, .03).pop(); g.set({ l: 'panel', c, u: .32, r: .1 }); g.push(0, 2.7, 0).box(2.9, 3.2, 12.0, .06).pop();
  for (const s of [-1, 1]) { for (let i = 0; i < 13; i++) if (abs(i - 6) > 1) g.push(s * 1.47, 2.7, -5.6 + i * .935).box(.06, 3.1, .09, .01).pop(); g.set({ l: 'panel', c: c.map(v => v * .75), u: .32, r: .1 }); g.push(s * 1.48, 2.62, 0).box(.10, 2.8, 2.3, .02).pop(); g.push(s * 1.5, 3.3, -3.3, s * PI / 2);
  letters(g, name.split(' AND ')[0], 0, 0, .02, .55, { l: 'plastic', c: [1.0, .85, .62] }, { r: .04 }); g.pop(); g.set({ l: 'panel', c, u: .32, r: .1 }); } g.set({ l: 'shutter', c: [.62, .56, .52], u: .3 }); g.push(0, 4.36, 0).box(2.7, .14, 12.0, .05).pop(); return g; }
function hopper() { const g = new Geo(5); for (const z of [-4.3, 4.3]) bogie(g, z); const c = { l: 'rust', c: [.95, .82, .74], u: .35 }; g.set(c); g.push(0, 1.0, 0).box(.5, .3, 12.2, .03).pop(); g.loft([[-6, 2.1, 3.9], [-5.9, 2.1, 3.9]].map(([z, a, b]) => [[1.45, a, z], [1.45, b, z], [-1.45, b, z], [-1.45, a, z]]));
  const q = (a, b, d, e) => g.quad(a, b, d, e); for (const s of [-1, 1]) { const x = s * 1.45, T = [[x, 1.6, 5.9], [x, 1.6, -5.9], [x, 3.9, -5.9], [x, 3.9, 5.9]]; s > 0 ? q(...T) : q(T[1], T[0], T[3], T[2]); for (let i = 0; i < 9; i++) g.push(x + s * .05, 2.75, -5.6 + i * 1.4).box(.10, 2.4, .10, .01).pop();
  g.push(s * .72, 1.25, 0, 0, 0, s * .75).box(1.1, .06, 10.6, .01).pop(); } for (const e of [-1, 1]) g.push(0, 2.7, e * 5.9).box(2.9, 2.4, .08, .01).pop(); g.set({ ...STEEL, r: .2 }); for (const s of [-1, 1]) g.push(s * 1.45, 3.94, 0).box(.14, .12, 12, .02).pop(); g.set({ l: 'gravel', c: [.50, .24, .15], u: .5 });
  g.surf((u, v) => [(1 - u * 2) * 1.4 * -1, 3.6 + .55 * sin(u * PI) * (.6 + .4 * abs(sin(v * 9.4))), 5.8 - 11.6 * v], 6, 22, { both: false }); return g; }
function tankcar() { const g = new Geo(6); for (const z of [-4.3, 4.3]) bogie(g, z); g.set(BLK); g.push(0, 1.0, 0).box(1.6, .3, 12.2, .03).pop(); g.set({ l: 'panel', c: [1.0, .84, .60], u: .25, r: -.1 });
  g.push(0, 2.45, 0, 0, PI / 2).lathe([[.001, -5.9], [.7, -5.8], [1.15, -5.5], [1.36, -5.0], [1.38, 5.0], [1.15, 5.5], [.7, 5.8], [.001, 5.9]], 22, { keep: 1 }).pop(); g.set({ l: 'panel', c: [.60, .10, .06], u: .3 });
  g.push(0, 2.45, 0, 0, PI / 2).lathe([[1.385, -.7], [1.395, -.7], [1.395, .7], [1.385, .7]], 22, { keep: 1 }).pop(); g.set(STEEL); g.push(0, 3.75, 0).cyl(.42, .40, .42, 12).pop();
  for (const s of [-1, 1]) { g.push(s * 1.37, 2.5, 3.0, s * PI / 2, 0); letters(g, 'WATER', 0, 0, .05, .7, { l: 'plastic', c: [.10, .20, .30] }, { r: .05 }); g.pop(); } return g; }

// ---- things by the road
export function board(W, g, s, d, turn, lines, cols) { const [x, z, q] = side(s, d), y = land(x, z), ry = q.ry + PI + turn, H = 6.0; g.push(x, y, z, ry); g.set(WOOD);
  for (const e of [-3.6, -1.2, 1.2, 3.6]) { g.push(e, 2.4, -.2).box(.22, 6.4, .22, .02).pop(); beam(g, [e, 0, -2.4], [e, 3.4, -.3], .12, .12); } g.set({ l: 'timber', c: [.66, .50, .38], u: .5 }); g.push(0, 1.65, .2).box(8.6, .10, .8, .01).pop(); g.set({ l: 'plaster', c: cols[0], u: .25, r: .1 });
  g.push(0, 4.1, 0).box(9, 3.9, .16, .02).pop(); g.set({ l: 'timber', c: [.5, .37, .27], u: .8 }); for (const yy of [2.12, 6.08]) g.push(0, yy, .06).box(9.2, .16, .18, .01).pop(); for (const e of [-4.52, 4.52]) g.push(e, 4.1, .06).box(.16, 4.1, .18, .01).pop(); g.set({ l: 'plaster', c: cols[2], u: .25, r: .1 });
  lines.forEach(([t, yy, h, k, xx = 0]) => letters(g, t, xx, yy, .10, h, { l: 'plaster', c: cols[k || 1], r: .1 }, { r: h * .085 })); return [x, y, z, ry, () => g.pop(), H]; }
// white guard stones where the mesa road has a drop beside it. Hand set, so none stands quite like the next, and the paint is worn at the foot
export function guards(g) {
  let n = 0; for (const [sd, a, b] of P.EDGE) for (let s = a + 1; s < b; s += 3.5) { n++; const j = P.noise(s * 1.7, sd * 9), k = P.noise(s * .9, 40 + sd), [x, z, q] = side(s, sd * (at(s).w + P.EDGE_AT + (j - .5) * .16)), y = land(x, z); if (j < .16) continue; const w = .34 + .12 * k, h = .78 + .22 * j;
    g.push(x, y - .12, z, q.ry + (k - .5) * .5, (j - .5) * .16, sd * -(.02 + .12 * k)); g.set({ l: 'plaster', c: [.90 + .06 * k, .84 + .05 * k, .76], u: .8 }); g.push(0, h * .62, 0).box(w, h * .76, w * 1.35, .06).pop(); g.set({ l: 'scree', c: [.95, .62, .46], u: .8 });
    g.push(0, h * .14, 0).box(w + .05, h * .32, w * 1.35 + .05, .04).pop(); g.pop(); } return n;
}
export function props(W, g, spin) {
  guards(g);
  const S = W.space, R = random(12);
  // two billboards
  { let b = board(W, g, 128, 12.5, .22, [['COLD PIE', 5.05, 1.15], ['HOT COFFEE', 3.75, .62, 3], ['YOU JUST PASSED IT', 2.85, .40]], [[1.10, .82, .50], [.66, .10, .05], [.1, .3, .3], [.08, .30, .30]]); // a slice of pie
    g.set({ l: 'plastic', c: [.95, .56, .20], r: .1 }); g.push(3.45, 3.55, .10).extrude([[-.72, -.32], [.72, -.10], [.72, .22], [-.72, 0]], .10).pop(); g.set({ l: 'plastic', c: [.62, .08, .10], r: 0 }); g.push(3.45, 3.68, .10).extrude([[-.66, -.22], [.70, -.02], [.70, .10], [-.66, -.10]], .13).pop();
      g.set({ l: 'plastic', c: [1.3, 1.2, 1.0] }); g.push(3.55, 3.98, .20).sphere(.24, 10, 7, .7).pop(); b[4](); S.box(b[0], b[2], 9, .8, { ry: b[3], y1: b[1] + 6 });
    b = board(W, g, LEN - 118, -12.5, -.25, [['LAST FUEL', 5.05, 1.10], ['FOR A LONG WHILE', 3.75, .58, 3], ['MILE NINE', 2.85, .46]], [[.10, .34, .34], [1.15, .92, .56], [.1, .3, .3], [1.2, .56, .22]]); b[4](); S.box(b[0], b[2], 9, .8, { ry: b[3], y1: b[1] + 6 }); }
  // the wind pump and its trough
  { const [x, z] = side(74, -30), y = land(x, z), H = 9.4; g.push(x, y, z, .4); g.set(IRON); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.tube([[a * 1.25, -.3, b * 1.25], [a * .14, H, b * .14]], .055, 5, { keep: 1 });
    for (let i = 1; i < 6; i++) { const k = mix(1.25, .14, i / 6), k0 = mix(1.25, .14, (i - 1) / 6), u = H * i / 6, u0 = H * (i - 1) / 6;
    for (let e = 0; e < 4; e++) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], a = c[e], b = c[(e + 1) % 4]; g.tube([[a[0] * k, u, a[1] * k], [b[0] * k, u, b[1] * k]], .025, 4, { keep: 1 }); g.tube([[a[0] * k0, u0, a[1] * k0], [b[0] * k, u, b[1] * k]], .016, 3, { keep: 1 }); } } g.set(OLD);
    g.push(0, H - 1.2, 0).box(1.3, .08, 1.3, .01).pop(); g.pop(); S.post(x, z, 1.4, { y1: y + 8 }); const f = new Geo(4); f.set({ l: 'panel', c: [.86, .84, .80], u: 1, m: .3 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; f.push(0, 0, 0, 0, 0, a); f.surf((u, v) => [(u - .5) * (.16 + .26 * v), .42 + 1.05 * v, .10 * (u - .5) * 2 * (.4 + .6 * v)], 2, 2, { size: [.4, 1], thick: .006 }); f.pop(); } f.set(IRON);
    for (const r of [.44, 1.35]) f.tube(Array.from({ length: 25 }, (_, i) => [cos(i / 24 * 2 * PI) * r, sin(i / 24 * 2 * PI) * r, 0]), .014, 4, { keep: 1 }); f.push(0, 0, 0, 0, PI / 2).cyl(.12, .12, .3, 9).pop(); W.pump = W.group(); W.pump.position.set(x, y + H + .1, z); W.pump.rotation.y = -1.9;
    const mesh = W.add(f, { actor: true, parent: W.pump, auto: true, side: THREE.DoubleSide }); mesh.position.z = .5; W.fan = mesh; const t = new Geo(5); t.set({ l: 'panel', c: [.80, .20, .10], u: .8 }); t.surf((u, v) => [.02 * sin(u * 6), (v - .5) * (.5 + .5 * u), -.3 - 1.9 * u], 5, 2, { thick: .01 }); t.set(IRON);
    t.tube([[0, 0, .5], [0, 0, -1.9]], .03, 5); W.add(t, { actor: true, parent: W.pump, auto: true });
    g.push(x + 3.2, land(x + 3.2, z + 1.2), z + 1.2, .3); g.set({ l: 'panel', c: [.62, .60, .56], u: .6 }); g.lathe([[1.5, -.2], [1.52, .62], [1.44, .62], [1.42, .48], [.001, .48]], 22, { keep: 1 }); g.pop(); g.set({ l: 'plastic', c: [.10, .15, .15], r: -.38 });
      g.push(x + 3.2, land(x + 3.2, z + 1.2) + .52, z + 1.2).lathe([[1.42, 0], [.001, 0]].reverse().map(p => p), 20, { keep: 1 }).pop(); S.post(x + 3.2, z + 1.2, 1.5, { y1: land(x + 3.2, z + 1.2) + .7 }); }
  // the lorry that never made it home
  { const [x, z] = side(LEN - 66, 13), y = land(x, z), T = { l: 'rust', c: [.92, .84, .78], u: .6 }, C = { l: 'rust', c: [.55, .95, .95], u: .5 }; g.push(x, y - .28, z, 2.2, .03, .07); g.set(T); g.push(0, .62, -.4).box(.9, .18, 5.6, .03).pop(); g.set(C);
    g.loft([[-.35, .92, 1.0, 1.95], [.1, .95, .95, 2.15], [.95, .94, .95, 2.10], [1.25, .88, .95, 1.62]].map(([zz, w, a, b]) => [[w, a, zz], [w, (a + b) / 2, zz], [w * .88, b, zz], [-w * .88, b, zz], [-w, (a + b) / 2, zz], [-w, a, zz]]));
    g.loft([[1.2, .62, .95, 1.55], [1.9, .56, .92, 1.50], [2.5, .48, .90, 1.36], [2.62, .40, .95, 1.24]].map(([zz, w, a, b]) => [[w, a, zz], [w * 1.04, (a + b) / 2, zz], [w * .74, b, zz], [-w * .74, b, zz], [-w * 1.04, (a + b) / 2, zz], [-w, a, zz]])); g.set({ l: 'plastic', c: [.02, .02, .02], r: .4 });
    g.push(0, 1.78, 1.13, 0, -.22).box(1.4, .42, .04, .02).pop();
    for (const s of [-1, 1]) { g.push(s * .91, 1.78, .45).box(.04, .40, .8, .02).pop(); g.set(T); g.surf((u, v) => { const a = PI * (1.05 - 1.1 * u); return [s * (.55 + .5 * v), .62 + sin(a) * .56, 1.95 + cos(a) * .62]; }, 10, 2, { thick: .02 }); g.set({ l: 'plastic', c: [.9, .85, .7], r: -.2 });
    g.push(s * .72, 1.28, 2.42, 0, PI / 2).cyl(.15, .12, .14, 12).pop(); g.set(T); } g.set({ l: 'timber', c: [.62, .48, .38], u: .7 }); g.push(0, .98, -1.75).box(2.1, .10, 2.7, .01).pop(); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) g.push(s * 1.03, 1.25 + i * .34, -1.75).box(.05, .22, 2.6, .01).pop();
    g.push(0, 1.4, -.42).box(2.0, .6, .05, .01).pop(); for (const [a, b, r] of [[.86, 1.95, .42], [-.86, 1.95, .42], [.88, -2.0, .44]]) { g.set({ l: 'rubber', c: [.10, .085, .075] }); g.push(a, .52, b, 0, 0, PI / 2).lathe([[r * .5, -.11], [r * .95, -.10], [r, 0], [r * .95, .10], [r * .5, .11]], 14, { keep: 1 }).pop(); g.set(T);
    g.push(a, .52, b, 0, 0, PI / 2).lathe([[.001, -.03], [r * .52, -.06], [r * .52, .06], [.001, .03]], 12, { keep: 1 }).pop(); } g.pop(); S.box(x, z, 2.2, 5.4, { ry: 2.2, y1: y + 1.7 }); W.truck = [x, z]; }
  // arrows on the sharp bends, and painted stones
  { const sharp = []; for (let s = 0; s < LEN; s += 2) { const q = at(s); if (abs(q.k) > .036 && !P.inS(s, P.SLOT[0], P.SLOT[1])) sharp.push(q); } let last = -99;
    for (const q of sharp) { if (q.s - last < 7.5) continue; last = q.s; const e = q.k > 0 ? -1 : 1, d = e * (q.w + 2.3), [x, z] = side(q.s, d); if (rock(x, z) < 1) continue; const y = land(x, z); g.push(x, y, z, q.ry + PI + e * .5); g.set(OLD); for (const a of [-.42, .42]) g.push(a, .55, 0).box(.09, 1.5, .09, .008).pop();
    g.set({ l: 'plastic', c: [1.1, .94, .66], r: .2 }); g.push(0, .95, .06).box(1.35, .62, .05, .01).pop(); g.set({ l: 'plastic', c: [.72, .08, .04], r: .2 });
    for (const a of [-.40, 0, .40]) { const m = -e; g.push(a, .95, .09); g.extrude((m > 0 ? [[-.13, .24], [-.13 + .10, 0], [-.13, -.24], [.02, -.24], [.14, 0], [.02, .24]] : [[.13, -.24], [.03, 0], [.13, .24], [-.02, .24], [-.14, 0], [-.02, -.24]]), .012, { back: false }); g.pop(); } g.pop();
    S.box(x, z, 1.2, .2, { ry: q.ry + PI + e * .5, y1: y + 1.2, cam: false }); } }
  // bales on the outside of three bends, with people behind them
  W.stands = []; for (const s of [AT.hair0 + 122, 1896, 262]) { let q = at(s); const e = q.k > 0 ? -1 : 1;
    for (let i = -5; i <= 5; i++) { const u = s + i * 2.1, r = at(u), [x, z] = side(u, e * (r.w + 3.0)); if (rock(x, z) < 1) continue; bale(g, x, land(x, z), z, r.ry + PI / 2 + .1 * sin(i * 3)); S.box(x, z, .62, 1.4, { ry: r.ry, y1: land(x, z) + .6, cam: false }); } W.stands.push({ s, e }); }
  // mile posts
  for (let s = 100; s < LEN; s += 200) { const [x, z, q] = side(s, q0(s) + 1.7); if (rock(x, z) < 1 || P.onTrestle(s)) continue; g.push(x, land(x, z), z, q.ry + PI); g.set({ l: 'timber', c: [1.0, .92, .80], u: 1 }); g.push(0, .4, 0).box(.16, 1.1, .16, .015).pop(); g.set({ l: 'plastic', c: [.72, .10, .05], r: .2 });
    g.push(0, .82, 0).box(.17, .16, .17, .015).pop(); g.pop(); } void R; void floor; void curve; void ROAD; void sm;
}
const q0 = s => at(s).w;
