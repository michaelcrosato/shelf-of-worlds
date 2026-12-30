// Things in the air and things that answer you: dust under your feet, sparks on the wire, a ribbon of light behind a good run, steam, washing,
// the seven vanes, and what catches you when a jump falls short.
import { THREE } from '../../engine/world.js';
import { Geo, curve, sag } from '../../engine/gfx/geo.js';
import { tints } from '../../engine/gfx/foliage.js';
import { steam, Sparks, motes, Flock } from '../../engine/gfx/weather.js';
import { Dust } from '../../engine/gfx/dust.js';
import { birdGeo, Pigeons } from '../../engine/kit/critters.js';
import { ITEMS, STREET, VANES, ROUNDS, RUN, roofAt } from './plan.js';
import { STEEL, IRON, WOOD } from './props.js';
const { sin, cos, max, min, abs, hypot, PI, atan2, random, exp, floor } = Math, rnd = (a, b) => a + (b - a) * random(), sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };

// light laid over a picture that carries no alpha
export const GLOW = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export function air(W) {
  const R = W.R, S = []; ITEMS.forEach((q, i) => { if (q.k === 'vent' && i % 2) S.push([q.x, q.y + 1.0, q.z, .9]); if (q.k === 'chimney' && i % 3 === 0) S.push([q.x, q.y + q.h + .5, q.z, 1.5]); if (q.k === 'unit' && i % 4 === 0) S.push([q.x, q.y + q.h + .1, q.z, 1.1]); });
    steam(R, S, { sun: 1, per: 8, rise: .8, dens: .30, drift: 1.7, color: [.95, .95, 1] }); const D = []; for (const [x, z] of [[-50, 60], [-50, -10], [-46, -80], [52, 20], [0, -43], [-90, 41], [80, -43], [30, 41]]) D.push([x, STREET + .2, z, 7]); steam(R, D, { sun: 1, per: 8, rise: .6, dens: .34, drift: .6, color: [1.5, 1.0, .7] });
  W.dust = new Dust(R, { count: 160 }); W.sparks = new Sparks(R, { count: 120, size: .035, gravity: 6, fade: 1.6 }); motes(R, { count: 160, size: .007, box: 18, fall: .02, wind: .5, sway: .4, color: [1, .9, .8], alpha: .5, sunK: 0, lamps: .8 });
    W.swifts = new Flock(R, birdGeo('swift'), W.mat({ wag: [.5, 30, 0, 0], side: 2 }), { count: 16, home: [-40, 26, -10], range: [150, 14, 150], speed: 13, near: 2.4, turn: 1.6, roam: .10, size: 1.5 });
    W.pigeons = new Pigeons(W, [[-75, 113.4, 1.6], [-34, 103, 1.4], [-6, 113, 1.4], [10, 40 - 8, 1.2], [-24, -20, 1.4], [70, 100, 1.4], [-138, 20, 1.6], [-108, -56, 1.4], [6, -106, 1.6], [-30, -66 + 12, 1.3], ...(W.roosts || []).slice(0, 7)], 44 + 4 * min(7, (W.roosts || []).length), { reach: 80 });
}
// paint on the roofs, left by whoever ran here before you: arrows where the way goes over an edge
export function marks(W) {
  const g = W.g, S = W.space, had = []; for (const L of [RUN.slice(0, 44), ...ROUNDS.map(r => r.line)]) for (let i = 1; i < L.length; i++) {
    const [ax, az] = L[i - 1], [bx, bz] = L[i], D = hypot(bx - ax, bz - az), ux = (bx - ax) / D, uz = (bz - az) / D; let was = roofAt(ax, az); for (let s = .2; s < D; s += .2) {
      const x = ax + ux * s, z = az + uz * s, now = roofAt(x, z); if (was && !now) { const X = x - ux * 1.9, Z = z - uz * 1.9, y = S.floor(X, Z, was.y + .5); if (y < was.y + .3 && y > was.y - .1 && !had.some(q => hypot(q[0] - X, q[1] - Z) < 2.6)) {
        had.push([X, Z]); const c = had.length % 3 === 0 ? [.30, .78, .80] : had.length % 3 === 1 ? [.98, .58, .16] : [.92, .86, .72]; g.set({ l: 'concrete', c, u: .5, g: .10, r: .1 }); g.push(X, y + .014, Z, atan2(ux, uz));
        for (let k = 0; k < 3; k++) { const f = -1.3 + k * .85; for (const q of [1, -1]) { const A = [0, 0, f + .62], B = [q * 1.15, 0, f - .12], w = .34; q < 0 ? g.quad([A[0], 0, A[2] - w], [B[0], 0, B[2] - w], B, A) : g.quad(A, B, [B[0], 0, B[2] - w], [A[0], 0, A[2] - w]); } } g.pop();
      } } was = now; } }
  W.marked = had.length;
}
// a puff or two where a foot or a body meets the roof
export function puff(W, x, y, z, n, k = 1) { for (let i = 0; i < n; i++) { const a = random() * 6.3, v = rnd(.4, 1.5) * k; W.dust.puff(x + cos(a) * .15, y + .06, z + sin(a) * .15, cos(a) * v, rnd(.15, .6) * k, sin(a) * v, { size: rnd(.08, .16), grow: rnd(.35, .7) * k, life: rnd(.6, 1.2), fall: -.05, alpha: .42, c: [.62, .60, .64] }); } }

// ---- a ribbon of light that hangs in the air behind a run with flow in it
export class Ribbon {
  constructor(W) { this.W = W; const n = this.n = 34, g = this.g = new THREE.BufferGeometry(); this.p = []; this.a = new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3); this.k = new THREE.BufferAttribute(new Float32Array(n * 2 * 2), 2); this.a.setUsage(THREE.DynamicDrawUsage);
      this.k.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.a); g.setAttribute('aK', this.k); const I = []; for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I); this.c = { value: new THREE.Vector3(1, .5, .2) };
    const m = this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...GLOW, uniforms: { uGain: W.R.U.uGain, uC: this.c },
          vertexShader: 'in vec2 aK; out vec2 k; void main(){ k=aK; vec4 v=viewMatrix*vec4(position,1.); k.x*=smoothstep(1.6,5.,-v.z); gl_Position=projectionMatrix*v; }', fragmentShader: 'precision highp float; in vec2 k; out vec4 o; uniform float uGain; uniform vec3 uC; void main(){ float e=1.-abs(k.y*2.-1.); o=vec4(uC*(k.x*k.x*(e*e*1.2+.25*e))*uGain,0.); }' }));
      m.frustumCulled = false; m.renderOrder = 23; W.R.fx.add(m); this.on = 0; }
  update(dt) { const W = this.W, F = W.feet, m = W.me, want = F.mode === 'caught' ? 0 : max(0, (F.k - .22) / .78) * min(1, max(0, F.speed - 4) / 3); this.on += (want - this.on) * (1 - exp(-dt * 3)); this.oy = (this.oy ?? 1.1) + ((F.mode === 'slide' || F.roll ? .45 : 1.12) - (this.oy ?? 1.1)) * (1 - exp(-dt * 9)); const y = m.y + this.oy;
      this.p.unshift([m.x, y, m.z, this.on]); if (this.p.length > this.n) this.p.pop(); this.m.visible = this.p.some(q => q[3] > .03); if (!this.m.visible) return; const k = F.k; this.c.value.set(1.1 - .75 * k, .42 + .55 * k, .16 + 1.15 * k).multiplyScalar(1.1);
      for (let i = 0; i < this.n; i++) { const q = this.p[min(i, this.p.length - 1)], w = .055 * (1 - i / this.n) + .012, t = 1 - i / (this.n - 1); this.a.setXYZ(i * 2, q[0], q[1] - w, q[2]); this.a.setXYZ(i * 2 + 1, q[0], q[1] + w, q[2]); this.k.setXY(i * 2, q[3] * t * sm(i / 4), 0); this.k.setXY(i * 2 + 1, q[3] * t * sm(i / 4), 1); } this.a.needsUpdate = this.k.needsUpdate = true; }
  cut() { this.p.length = 0; this.on = 0; }
}

// ---- washing on its lines, all moving in one wind
export function linen(W) {
  const mk = sd => { const g = new Geo(sd), C = [[.86, .82, .74], [.72, .20, .12], [.16, .36, .42], [.90, .66, .24], [.62, .66, .72], [.80, .46, .42]]; let x = -2.0, i = sd; g.set({ l: 'rubber', c: [.7, .68, .62] }); g.tube(sag([-2.3, .02, 0], [2.3, .02, 0], .06, 8), .010, 3, { keep: 1 });
      while (x < 1.8) { const c = C[i % 6], k = i % 4, w = k === 0 ? 1.15 : k === 1 ? .62 : k === 2 ? .50 : .34, h = k === 0 ? 1.25 : k === 1 ? .72 : k === 2 ? .92 : .42; g.set({ l: 'fabric', c, u: 1.2 });
        if (k === 1) { cloth(g, x + .12, w - .24, h); for (const s of [0, 1]) cloth(g, x + (s ? w - .14 : -.04), .18, .34); } else if (k === 2) { for (const s of [0, 1]) cloth(g, x + s * w * .52, w * .46, h); cloth(g, x, w, h * .3); } else cloth(g, x, w, h); x += w + .10; i++; } return g; };
  const cloth = (g, x, w, h) => { const st = g.p.length / 3, few = W.R.quality.grass < .3, nx = few ? 4 : 5, ny = few ? 4 : 6; for (const f of [1, -1]) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = j / ny; g.v(x + w * i / nx, -h * v, .012 * f + .02 * sin(i * 2.1 + x * 5) * v, 0, 0, f, w * i / nx * 1.2, h * v * 1.2, g.s.c, v); }
      const n = (nx + 1) * (ny + 1); for (const f of [0, 1]) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = st + f * n + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; f ? g.i.push(a, b, c, b, d, c) : g.i.push(a, c, b, b, c, d); } }; W.cloth = cloth;
  const mat = W.mat({ sway: [1.5, .035, 0, -.8], tint: 1 }), M = new THREE.Matrix4(); for (const k of [0, 1]) { const L = W.linen.filter((_, i) => i % 2 === k), geo = mk(k * 3 + 2).geometry(); if (!L.length) continue; geo.setAttribute('iTint', tints(L.map(() => [1, 1, 1, .5])));
      const q = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((l, i) => { M.makeRotationY(-atan2(l.b[1] - l.a[1], l.b[0] - l.a[0])); M.setPosition((l.a[0] + l.b[0]) / 2, l.y, (l.a[1] + l.b[1]) / 2); q.setMatrixAt(i, M); Object.assign(l, { of: q, i, x: (l.a[0] + l.b[0]) / 2, z: (l.a[1] + l.b[1]) / 2, t: 0, v: 0 }); }); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; W.R.add(q, {}); }
}

// ---- the vanes: gilt pictures on a rod, stiff with rust until you set them going
const SHAPE = {
  cockerel: [[-.10, -.34], [.08, -.34], [.22, -.12], [.40, .12], [.46, .34], [.62, .30], [.52, .44], [.56, .58], [.46, .56], [.42, .66], [.34, .58], [.28, .62], [.26, .46], [.14, .20], [-.12, .16], [-.30, .40], [-.56, .58], [-.70, .46], [-.60, .20], [-.72, .08], [-.50, -.02], [-.30, -.16]], whale: [[.62,
    -.02], [.56, .20], [.30, .34], [0, .34], [-.30, .22], [-.52, .10], [-.62, .30], [-.84, .42], [-.76, .16], [-.80, -.04], [-.56, -.02], [-.30, -.14], [.05, -.24], [.10, -.36], [.24, -.24], [.46, -.18]], snail: [[-.70, -.24], [.40, -.24], [.62, -.10], [.62, .16], [.72, .36], [.64, .38], [.54, .20],
    [.50, .38], [.42, .36], [.44, .10], [.34, -.04], [.24, .16], [.10, .36], [-.12, .42], [-.34, .32], [-.44, .12], [-.40, -.08], [-.54, -.14]],
  cat: [[-.44, -.34], [-.32, -.34], [-.28, -.10], [.14, -.10], [.18, -.34], [.30, -.34], [.34, .06], [.44, .14], [.60, .14], [.64, .28], [.56, .40], [.56, .54], [.46, .44], [.38, .44], [.30, .54], [.28, .34], [.12, .14], [-.34, .14], [-.46, .24], [-.54, .56], [-.64, .54], [-.58, .20], [-.48, .02]],
    ship: [[-.60, .0], [-.46, -.26], [.42, -.26], [.64, .04], [.10, .0], [.10, .10], [.46, .12], [.10, .62], [.04, .62], [.04, .54], [-.40, .12], [.02, .10], [.02, .0]], fox: [[-.40, -.34], [-.30, -.34], [-.22, -.10], [.16, -.08], [.26, -.34], [.36, -.34], [.36, .02], [.50, .14], [.76, .12], [.62, .26],
    [.54, .44], [.46, .32], [.36, .40], [.32, .20], [.10, .14], [-.26, .14], [-.44, .10], [-.66, .30], [-.90, .22], [-.72, .02], [-.44, -.04]], moon: [[.10, -.44], [.34, -.32], [.48, -.06], [.44, .24], [.26, .44], [.02, .50], [.18, .30], [.24, .06], [.16, -.16], [-.04, -.30], [-.24, -.32], [-.10, -.42]]
};
export function vanes(W) {
  W.vanes = VANES.map((v, i) => { const y = W.space.floor(v.x, v.z, v.y + .6), b = W.g; b.set(IRON); b.push(v.x, y, v.z).lathe([[.22, 0], [.20, .06], [.05, .12], [.035, 1.55]], 9, { keep: 1 }).pop(); b.push(v.x, y + 1.0, v.z);
      for (const [a, c] of [[0, 'N'], [PI / 2, 'W'], [PI, 'S'], [-PI / 2, 'E']]) { b.push(0, 0, 0, a); b.push(0, 0, -.30).box(.02, .02, .6, 0).pop(); b.push(0, 0, -.68, 0, 0, 0).box(.10, .12, .02, 0).pop(); b.pop(); void c; } b.pop(); const g = new Geo(i + 1), G = { l: 'plastic', c: [1.05, .66, .22], m: .85, r: -.08, g: .10 };
      g.set(G); g.push(0, .52, -.02).extrude(SHAPE[v.shape], .04).pop(); g.push(0, .10, 0).box(1.7, .035, .035, 0).pop(); g.push(.95, .10, 0, 0, 0, -PI / 2).lathe([[.09, -.12], [.001, .14]], 4, { keep: 1 }).pop(); g.push(-.86, .10, 0).box(.18, .22, .02, 0).pop(); const m = W.add(g, { actor: true, cast: false });
      m.position.set(v.x, y + 1.5, v.z); m.rotation.y = i * 1.7; W.space.post(v.x, v.z, .12, { y0: y, y1: y + 1.6 }).slick = 1; W.lamps.push({ p: [v.x, y + 2.4, v.z], c: [1, .74, .36], i: 2.4, reach: 6 }); return { ...v, y, i, m, spin: 0, a: i * 1.7, got: false }; });
}
export function moveVanes(W, dt) { for (const v of W.vanes) { v.spin += ((v.got ? 1.3 + .7 * sin(W.t * .23 + v.i) : 0) - v.spin) * (1 - exp(-dt * (v.spin > 3 ? .5 : .8))); v.a += dt * v.spin + (v.got ? 0 : .03 * sin(W.t * .7 + v.i * 2) * dt); v.m.rotation.y = v.a; v.m.visible = W.afar(v.x, v.z) < 170; } }

// ---- what catches you: a line of sheets, a shop's awning, a window cleaner's cradle. Each is put where it is needed, a moment before you are
export function catchers(W) {
  const a = new Geo(3), b = new Geo(4), c = new Geo(5); a.set({ l: 'rubber', c: [.75, .72, .66] }); for (const z of [-.55, .55]) a.tube(sag([-8, 1.2, z], [8, 1.2, z], 1.2, 20), .018, 4, { keep: 1 }); const K = [[.88, .84, .76], [.74, .22, .13], [.18, .40, .46], [.92, .68, .26]];
    for (let i = 0; i < 6; i++) { a.set({ l: 'fabric', c: K[i % 4], u: 1 }); const x = -3.3 + i * 1.12; a.push(x, 0, 0).surf((u, v) => [(u - .5) * 1.1 * -1, .05 * sin(u * 9 + i) - .20 * sin(v * PI), (v - .5) * 1.5], 5, 8, { both: true }).pop(); a.push(x, -.02, .62).surf((u, v) => [(u - .5) * 1.0, -v * .7, .06 * sin(u * 8 + v * 4)], 5, 4, { both: true }).pop(); }
  for (let i = 0; i < 9; i++) { b.set({ l: 'fabric', c: i % 2 ? [.88, .80, .68] : [.74, .22, .12], u: 1 }); b.push(-2.4 + i * .6, 0, 0).surf((u, v) => [(.5 - u) * .6, .30 - .75 * v - .12 * sin(v * PI), -1.1 + v * 2.4], 2, 7, { both: true }).pop(); b.push(-2.4 + i * .6, -.45, 1.3).surf((u, v) => [(u - .5) * .6, -v * .28, 0], 1, 1, { both: true }).pop(); }
    b.set(STEEL); for (const x of [-2.7, 2.7]) { b.tube([[x, -.45, 1.3], [x, -.45, -1.1]], .03, 5, { keep: 1 }); b.tube([[x, -.45, 1.3], [x, .30, -1.1]], .03, 5, { keep: 1 }); }
  c.set({ ...STEEL }); c.push(0, -.35, 0).box(4.4, .10, 1.2, .02).pop(); for (const y of [.15, .65]) for (const z of [-.6, .6]) c.push(0, y, z).box(4.4, .05, .05, 0).pop(); for (const x of [-2.2, 0, 2.2]) for (const z of [-.6, .6]) c.push(x, -.35, z).block(.05, 1.0, .05).pop();
    for (const x of [-1.9, 1.9]) { c.set(IRON); c.tube([[x, -.3, 0], [x, 26, 0]], .02, 4, { keep: 1 }); c.set({ ...STEEL }); c.push(x, .5, 0).box(.2, 1.4, .12, .02).pop(); } c.set({ l: 'fabric', c: [.20, .42, .50], u: 1 }); for (let i = 0; i < 4; i++) c.push(-1.5 + i, -.18, 0).box(.95, .24, 1.0, .08).pop();
    c.set({ l: 'plastic', c: [.9, .62, .12] }); c.push(1.6, -.1, .3).lathe([[.12, 0], [.16, .28]], 9, { keep: 1 }).pop(); void WOOD; void curve;
  const mat = W.mat({ tint: 1 }), set = [a, b, c].map(g => { const m = new THREE.Mesh(g.geometry(), W.mat({ side: THREE.DoubleSide })); W.root.add(m); m.visible = false; m.userData.noRain = true; return m; }); void mat; W.catcher = { set, i: 0, t: 0, m: null };
}
export function caught(W, a) {
  const C = W.catcher, kind = C.i++ % 3, m = C.set[kind]; for (const q of C.set) q.visible = false; let ry = a.ry, d = 0;
    if (kind !== 0) { let best = 99; for (let i = 0; i < 16; i++) { const t = i / 16 * 2 * PI; for (d = .4; d < 12; d += .4) { const r = roofAt(a.x + sin(t) * d, a.z + cos(t) * d); if (r && r.y > a.y) break; } if (d < best) { best = d; ry = t + PI; } } } else ry += PI / 2; m.position.set(a.x, a.y, a.z);
    m.rotation.set(0, ry, 0); m.visible = true; Object.assign(C, { t: 0, m, y: a.y, kind, up: 0 }); W.sound.play('catch', { x: a.x, y: a.y, z: a.z }); W.input.rumble(.8, .5, 220);
}
export function moveCatch(W, dt) { const C = W.catcher, m = C.m; if (!m) return; C.t += dt; const t = C.t, F = W.feet; if (F.mode === 'caught' && !C.up) { m.position.y = W.me.y - .02; m.scale.y = 1 + .25 * sin(min(1, t / .42) * PI); if (t > .43) C.up = t; } else { const q = t - (C.up || (C.up = t));
    m.position.y = C.y + sin(q * 15) * exp(-q * 3.2) * .55; m.scale.y = 1; if (q > 1.7) { const k = max(0, 1 - (q - 1.7) * 2.5); m.scale.setScalar(max(.001, k)); if (k <= 0) { m.visible = false; m.scale.setScalar(1); C.m = null; } } } m.updateMatrixWorld(); }

// ---- a line of thought: soft lights along the way to where a parcel goes
export class Trail {
  constructor(W, max_ = 240) { this.W = W; this.max = max_; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      this.a = new THREE.InstancedBufferAttribute(new Float32Array(max_ * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.a); g.instanceCount = 0; this.at = { value: 0 }; this.on = { value: 0 }; this.end = { value: 1 };
    const m = this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, ...GLOW, uniforms: { uGain: W.R.U.uGain, uTime: W.R.U.uTime, uAt: this.at, uOn: this.on, uEnd: this.end },
          vertexShader: 'in vec4 aP; out vec2 q; out vec3 c; uniform float uTime,uAt,uOn,uEnd; '
      + 'void main(){ q=position.xy; float s=aP.w,run=fract(s*.035-uTime*.62),pu=pow(1.-run,6.); vec4 v=viewMatrix*vec4(aP.xyz+vec3(0.,.05*sin(uTime*2.+s),0.),1.); float d=-v.z,a=smoothstep(uAt-1.5,uAt+1.5,s)*uOn*smoothstep(3.6,8.5,d)*(1.-smoothstep(60.,130.,d));'
      + ' float r=(.075+.065*pu)*(1.+d*.014); v.xy+=position.xy*r*2.2; c=mix(vec3(1.,.50,.16),vec3(.35,.95,1.),pu)*(.75+1.6*pu)*a; gl_Position=a>.004?projectionMatrix*v:vec4(2.,2.,2.,1.); }',
          fragmentShader: 'precision highp float; in vec2 q; in vec3 c; out vec4 o; uniform float uGain; void main(){ float r=length(q); if(r>1.) discard; float k=pow(1.-r,2.)*.55+smoothstep(.42,.25,r); o=vec4(c*k*uGain,0.); }' })); m.frustumCulled = false; m.renderOrder = 21; W.R.fx.add(m);
    const b = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, .5, 0); this.beam = new THREE.Mesh(b, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...GLOW, uniforms: { uGain: W.R.U.uGain, uTime: W.R.U.uTime, uOn: { value: 0 },
          uC: { value: new THREE.Vector3(1, .55, .2) } }, vertexShader: 'out vec3 n,v; out float h,far; void main(){ vec4 w=modelMatrix*vec4(position,1.); n=normalize(mat3(modelMatrix)*normal); v=normalize(cameraPosition-w.xyz); h=position.y; far=mix(.22,1.,smoothstep(5.,34.,distance(cameraPosition,w.xyz))); gl_Position=projectionMatrix*viewMatrix*w; }',
          fragmentShader: 'precision highp float; in vec3 n,v; in float h,far; out vec4 o; uniform float uGain,uOn,uTime; uniform vec3 uC; void main(){ float e=abs(dot(normalize(vec3(n.x,0.,n.z)),normalize(vec3(v.x,0.,v.z)))); o=vec4(uC*e*e*pow(1.-h,1.7)*(.42+.06*sin(uTime*3.-h*20.))*far*uOn*uGain,0.); }' }));
      this.beam.frustumCulled = false; this.beam.renderOrder = 20; this.beam.visible = false; W.R.fx.add(this.beam); this.want = 0; }
  // line: [[x, z] ...]. Points hang at waist height over the roofs, and arch over the gaps
  set(line) { const S = this.W.space, P = []; let s = 0, y = null; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], L = hypot(bx - ax, bz - az), n = max(1, floor(L / .5));
        for (let k = 0; k < n; k++) { const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, r = roofAt(x, z), f = S.floor(x, z, (r?.y ?? y ?? 0) + 1.6); P.push([x, f < STREET + 3 ? null : f, z, s]); if (f > STREET + 3) y = f; s += L / n; } }
      for (let i = 0; i < P.length; i++) if (P[i][1] === null) { let a = i - 1, b = i; while (b < P.length && P[b][1] === null) b++; const y0 = P[max(0, a)][1] ?? 0, y1 = P[min(P.length - 1, b)][1] ?? y0; for (let k = i; k < b; k++) { const t = (k - a) / (b - a); P[k][1] = y0 + (y1 - y0) * t + sin(t * PI) * min(1.5, (b - a) * .12); } i = b; }
      let n = 0; this.L = s; this.P = P; let last = -9; for (const p of P) { if (p[3] - last < 1.05 || n >= this.max) continue; last = p[3]; this.a.setXYZW(n++, p[0], p[1] + .95, p[2], p[3]); } this.g.instanceCount = n; this.a.needsUpdate = true; this.at.value = -3; this.near = 0; this.want = 1; this.end.value = s; }
  off() { this.want = 0; }
  mark(at, c = [1, .55, .2], r = .55, h = 13) { this.to = at; if (at) { this.beam.position.set(at.x, at.y, at.z); this.beam.scale.set(r, h, r); this.beam.material.uniforms.uC.value.set(...c); this.beam.updateMatrixWorld(); } }
  // how far along you are: the nearest point a little ahead of the last
  update(dt) { this.on.value += (this.want - this.on.value) * (1 - exp(-dt * 3)); this.m.visible = this.on.value > .01; const u = this.beam.material.uniforms.uOn; u.value += ((this.to ? 1 : 0) - u.value) * (1 - exp(-dt * 3)); this.beam.visible = u.value > .02; if (!this.want || !this.P) return;
      const m = this.W.me; let b = this.near, bd = 1e9; for (let i = max(0, this.near - 6); i < min(this.P.length, this.near + 50); i++) { const p = this.P[i], d = hypot(p[0] - m.x, p[2] - m.z) + abs(p[1] - m.y) * .3; if (d < bd) { bd = d; b = i; } } if (bd < 7) this.near = b; this.at.value += (this.P[this.near][3] - this.at.value) * (1 - exp(-dt * 6)); }
}
