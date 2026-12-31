// The toy theatre under the window, where the chain ends: striped towers, a painted arch, red curtains, and behind them a small show with a moon,
// paper waves, a boat, falling stars and three peg dolls who have been waiting for their music.
import * as THREE from 'three';
import { Geo, curve } from '../../engine/gfx/geo.js';
import { tints } from '../../engine/gfx/foliage.js';
import { THEATRE, BELL, SIGNAL } from './plan.js';
import { C, paint, wood, shade, pale, stand, starShape, moonShape, letters, disc } from './parts.js';
const { sin, cos, PI, max, min, abs, exp } = Math;
export function theatre(W) {
  const T = THEATRE, g = new Geo(51), hw = T.w / 2, zf = T.d / 2, red = [.62, .075, .055], cream = [.90, .80, .60], gold = { l: 'plastic', c: [.92, .60, .20], m: .55, r: -.12, u: .5 }, ow = 5.3, oh = 7.4; g.push(T.x, 0, T.z);
  // plinth with steps at the front corner, and a strip of footlights
  g.set(paint(shade(C.teal, .75), { r: -.1 })); g.push(0, T.y / 2, 0).box(T.w + .8, T.y, T.d + .8, .12, 40).pop(); g.set(gold); for (const y of [.12, T.y - .1]) g.push(0, y, 0).box(T.w + 1.1, .2, T.d + 1.1, .07, 40).pop(); g.set({ l: 'oak', c: [.72, .54, .42], u: .3 });
    for (let i = 0; i < 9; i++) g.push(-ow - .6 + (i + .5) * (2 * ow + 1.2) / 9, T.y + .03, 0, PI / 2).box(T.d - .4, .08, (2 * ow + 1.2) / 9 - .03, .02, 40).pop();
  for (const [i, k] of [[0, .66], [1, .33]]) { g.set(paint(shade(C.teal, .9))); g.push(hw - 1.6, T.y * k / 2, zf + .95 + i * .7).box(2.6, T.y * k, .8, .06).pop(); W.space.deck(T.x + hw - 1.6, T.z + zf + .95 + i * .7, 2.6, .8, T.y * k); }
  // two striped towers with little roofs
  for (const s of [-1, 1]) { g.push(s * (hw - .95), T.y, zf - .9); const n = 10; for (let i = 0; i < n; i++) { g.set(paint(i % 2 ? cream : red, { r: -.08 })); const a0 = i / n * PI * 2; g.lathe([[1.0, 0], [1.0, T.h - 1.6]], 3, { a0, a1: a0 + PI * 2 / n, keep: 1 }); } g.set(gold);
    for (const y of [0, T.h - 1.9]) g.push(0, y, 0).lathe([[1.0, 0], [1.24, .08], [1.24, .32], [1.0, .42]], 24, { keep: 1 }).pop(); g.set(paint(shade(C.teal, .9), { r: -.1 })); g.push(0, T.h - 1.5, 0).lathe([[1.3, 0], [1.1, .5], [.55, 1.9], [.10, 3.2], [.001, 3.3]], 24, { keep: 1 }).pop(); g.set(gold); g.push(0, T.h + 2.0, 0).sphere(.24, 12, 9).pop();
    g.pop(); }
  // the arch, cut from a board and painted, with a star, and the name
  const top = []; for (let i = 0; i <= 28; i++) { const u = i / 28 * 2 - 1, x = u * (hw - .6); top.push([-x, T.h - 1.0 + 2.6 * (1 - abs(u)) ** .9 + .34 * abs(sin(u * PI * 3.5))]); } const hole = []; for (let i = 0; i <= 20; i++) { const u = i / 20 * 2 - 1; hole.push([u * ow, oh - 1.0 + Math.sqrt(max(0, 1 - u * u)) * 1.2]); } hole.push([ow, 0], [-ow, 0]);
  g.set(paint(red, { r: -.06 })); g.push(0, T.y, zf - .55).extrude([[-hw + .6, 0], [-ow, 0], ...hole.slice(0, 21), [ow, 0], [hw - .6, 0], ...top], .42, {}).pop(); g.set(gold); g.push(0, T.y, zf - .08); g.tube([[-ow, 0, 0], ...hole.slice(0, 21).map(p => [p[0], p[1], 0]), [ow, 0, 0]], .16, 7); g.tube(top.map(p => [p[0], p[1], 0]), .14, 6);
    g.push(0, T.h + .20, .10).extrude(starShape(.85), .16).pop(); for (const s of [-1, 1]) for (const k of [0, 1]) g.push(s * (2.1 + k * 1.7), T.h - .7 - k * .7, .08).extrude(starShape(.34), .1).pop(); g.set(paint(cream)); g.push(0, oh + 1.12, .06); letters(g, 'THE LITTLE MOON', .52, .055); g.pop().pop();
  // sides, back cloth: night hills. Everything inside is painted
  g.set(paint([.10, .14, .26], { r: .2 })); g.push(0, T.y + 4.6, -zf + .3).box(T.w - 1.6, 9.2, .3, .05, 40).pop(); for (const s of [-1, 1]) g.push(s * (hw - .7), T.y + 4.4, -.4).box(.3, 8.8, T.d - 1.6, .05, 40).pop(); g.push(0, T.y + 8.9, -.4).box(T.w - 1.4, .3, T.d - 1.2, .05, 40).pop();
    const hill = (z, y, a, c, k) => { g.set(paint(c, { r: .2 })); const P = [[-6.2, 0]];
    for (let i = 24; i >= 0; i--) { const x = 6.2 - i / 24 * 12.4; void x; } for (let i = 0; i <= 24; i++) { const x = 6.2 - i / 24 * 12.4; P.push([x, y + a * sin(x * .7 + k) + a * .4 * sin(x * 1.7 + k * 2)]); } g.push(0, T.y, z).extrude([[-6.2, 0], [6.2, 0], ...P.slice(1)], .08, { back: false }).pop(); }; hill(-zf + .7, 3.0, .7, [.10, .20, .30], 1);
    hill(-zf + 1.1, 2.0, .5, [.08, .26, .28], 3.4); for (let i = 0; i < 16; i++) { g.set({ l: 'plastic', c: [1, .86, .55], g: .5 }); g.push(-5.4 + (i * 4.17) % 10.8, T.y + 4.6 + (i * 1.73) % 3.8, -zf + .48).extrude(starShape(.14 + .05 * (i % 3)), .02, { back: false, sides: false }).pop(); }
  // the lever at the left foot: the last domino leans on it
  g.set(gold); g.push(-hw + .55, 0, zf + 1.0).box(.9, .5, .9, .08).pop(); g.pop(); W.add(g, { cells: [0, 0] }); const S = W.space; stand(W, T.x, 0, T.z, T.w + .8, T.y, T.d + .8); for (const s of [-1, 1]) S.box(T.x + s * (hw - 1.1), T.z, 2.0, T.d, { y0: 0, y1: T.y + T.h }); S.box(T.x, T.z - zf + .3, T.w, .6, { y0: 0, y1: T.y + T.h });
    W.stageDoor = S.box(T.x, T.z + zf - .6, ow * 2, .5, { y0: 0, y1: T.y + 8 }); W.loose.solid({ x: T.x, y: 5, z: T.z - .2, size: [T.w, 10, T.d - 1] });
  // curtains: two halves that gather to the sides
  const mk = () => { const c = new Geo(52); c.set({ l: 'fabric', c: [.66, .05, .05], u: .5, r: -.12 }); c.surf((u, v) => { const a = u * PI * 2 * 6.5; return [u * (ow + .3), v * (oh + .5) + .04 * sin(a * .5), .24 * sin(a) * (1 - .25 * v) + .10 * sin(a * .37 + 1)]; }, 66, 6, { thick: .06, size: [ow, oh] }); c.set({ l: 'plastic', c: [.92, .62, .22], m: .5 });
    c.surf((u, v) => { const a = u * PI * 2 * 6.5; return [u * (ow + .3), .10 + v * .5, .24 * sin(a) + .10 * sin(a * .37 + 1) + .05]; }, 66, 1, { both: false }); return c.geometry();
    }, M = W.mat({ side: THREE.DoubleSide }), cs = [-1, 1].map(s => { const m = new THREE.Mesh(mk(), M); m.position.set(T.x + s * (ow + .25), T.y + .06, T.z + zf - 1.1); m.scale.set(-s, 1, 1); W.R.add(m, { actor: true, cast: true, parent: W.root }); return m; });
  // bulbs round the arch, their light a row that can run
  const bg = new Geo(53); bg.set({ l: 'plastic', c: [1, .74, .38], g: 6, r: -.2 }); bg.sphere(.15, 9, 7); const at = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24, L = 2 * oh + 2 * ow, d = u * L; let x, y;
    if (d < oh - 1) { x = -ow - .42; y = d; } else if (d > L - oh + 1) { x = ow + .42; y = L - d; } else { const a = PI * (1 - (d - oh + 1) / (L - 2 * oh + 2)); x = cos(a) * (ow + .42); y = oh - 1.0 + sin(a) * 1.65; } at.push([T.x + x, T.y + max(.35, y), T.z + zf + .02]); } const bm = new THREE.InstancedMesh(bg.geometry(), W.mat({ tint: 1 }), at.length);
    bm.geometry.setAttribute('iTint', tints(at.map(() => [1, 1, 1, 6]))); at.forEach((p, i) => bm.setMatrixAt(i, new THREE.Matrix4().makeTranslation(...p))); bm.frustumCulled = false; W.R.add(bm, { actor: true, parent: W.root });
  // the players: a moon, three rows of waves, a boat, hanging stars, three peg dolls
  const part = (f, x, y, z) => { const q = new Geo(54); f(q); const m = W.add(q, { actor: true, side: THREE.DoubleSide }); m.position.set(T.x + x, T.y + y, T.z + z); m.userData.home = [T.x + x, T.y + y, T.z + z]; return m; }, wave = (c, k) => q => { q.set(paint(c, { r: .05 })); const P = [];
    for (let i = 0; i <= 56; i++) { const x = 6.4 - i / 56 * 12.8, a = ((x + k) * 1.35) % 1; P.push([x, 1.0 + .42 * abs(((a + 1) % 1) * 2 - 1) ** .7]); } q.extrude([[-6.4, 0], [6.4, 0], ...P], .07, {}); }, doll = (c, d, hat) => q => { q.set(paint(c, { r: -.1 }));
    q.lathe([[.001, 0], [.62, 0], [.66, .12], [.40, 1.1], [.30, 1.5], [.001, 1.55]], 18, { keep: 1 }); q.set(paint(d)); q.lathe([[.665, .16], [.60, .36]], 18, { keep: 1 }); q.set(wood([1, .84, .66], { u: .6 })); q.push(0, 1.86, 0).sphere(.42, 14, 11).pop(); q.set(paint(C.ink)); for (const s of [-1, 1]) q.push(s * .14, 1.90, .385).sphere(.05, 7, 5).pop();
    q.set(paint(C.rose)); for (const s of [-1, 1]) q.push(s * .24, 1.76, .34).sphere(.055, 7, 5).pop(); q.set(paint(d)); if (hat === 1) q.push(0, 2.12, 0).lathe([[.40, 0], [.22, .5], [.001, .95]], 14, { keep: 1 }).pop();
    else if (hat === 2) { q.push(0, 2.12, 0).lathe([[.62, 0], [.62, .06], [.34, .08], [.32, .52], [.001, .54]], 16, { keep: 1 }).pop(); } else q.push(0, 1.95, -.05).sphere(.47, 14, 9, .85).pop();
    for (const s of [-1, 1]) { q.set(paint(c)); q.tube(curve([[s * .34, 1.32, 0], [s * .70, 1.35, .1], [s * .85, 1.75, .15]], 6), .09, 6, { keep: 1 }); q.set(wood([1, .84, .66])); q.push(s * .87, 1.84, .16).sphere(.12, 8, 6).pop(); } };
  const show = W.show = { on: 0, open: 0, want: 0, cs, bm, at, moon: part(q => { q.set({ l: 'plastic', c: [1, .86, .52], g: 1.0, r: .1 }); q.extrude(moonShape(1.15), .16); q.set(paint(C.ink)); q.push(-.62, .22, .17).sphere(.09, 8, 6).pop(); q.tube(curve([[-.86, -.30, .17], [-.66, -.42, .18], [-.46, -.36, .17]], 6), .04, 5, { keep: 1 });
    q.set({ l: 'fabric', c: C.cream }); q.tube([[0, .9, .05], [0, 9, .05]], .025, 4, { keep: 1 }); }, 2.6, -1.4, -2.3), waves: [part(wave([.10, .36, .48], 0), 0, 0, -1.7), part(wave([.13, .46, .56], .3), 0, -.25, -.9), part(wave([.22, .58, .62], .62), 0, -.55, -.1)],
    boat: part(q => { q.set({ l: 'card', c: [.90, .84, .70], u: .5 }); q.extrude([[-1.4, .7], [-.85, 0], [.85, 0], [1.4, .7]], .5); q.set(wood([.8, .56, .36])); q.push(0, .6, .25).cyl(.05, .04, 2.6, 7).pop(); q.set(paint(C.coral)); q.push(0, 0, .22).extrude([[.1, .95], [1.3, 1.05], [.1, 3.0]], .04).pop();
    q.push(0, 0, .22).extrude([[-.1, 1.05], [-.1, 2.7], [-.95, 1.1]], .04).pop(); }, -2.4, .8, -1.35), dolls: [part(doll(C.mustard, C.plum, 1), -2.9, 0, 1.3), part(doll(C.coral, C.teal, 2), 0, 0, 1.75), part(doll(C.mint, C.red, 0), 2.9, 0, 1.3)],
    stars: Array.from({ length: 5 }, (_, i) => part(q => { q.set({ l: 'plastic', c: [1, .82, .45], g: 1.3, r: -.1 }); q.extrude(starShape(.36), .08); q.set({ l: 'fabric', c: C.cream }); q.tube([[0, .3, .04], [0, 7, .04]], .018, 4, { keep: 1 }); }, -4 + i * 2, 9.5, -.5 + (i % 2) * .9)) };
  posts(W); void pale; void disc; show.set = f => { bulbs(show, W.t, f); }; pose(W, 0); show.set(0); return show;
}
// the gallows for the bell, and the signal that lets the train go. Both move, so they are drawn on their own
function posts(W) {
  const g = new Geo(55), b = BELL; g.set(wood([.86, .60, .38], { u: .5 })); g.push(b.x - 1.5, 0, b.z).box(.42, .1, .42, .02).pop(); g.push(b.x - 1.5, 4.7, b.z).box(.36, 9.4, .36, .06).pop(); g.push(b.x - .55, 9.2, b.z).box(2.4, .34, .34, .06).pop(); g.tube([[b.x - 1.4, 7.8, b.z], [b.x - .2, 9.1, b.z]], .12, 6);
    g.push(b.x - 1.5, .15, b.z).box(1.5, .3, 1.5, .08).pop(); g.set({ l: 'plastic', c: C.brass, m: .8 }); g.tube(curve([[b.x, 9.05, b.z], [b.x, 8.75, b.z], [b.x + .18, 8.6, b.z], [b.x, 8.42, b.z], [b.x - .16, 8.55, b.z]], 12), .05, 5, { keep: 1 }); W.space.box(b.x - 1.5, b.z, 1.2, 1.2, { y0: 0, y1: 9.4, cam: false });
    W.loose.solid({ x: b.x - 1.5, y: 4.7, z: b.z, size: [.4, 9.4, .4] }); // a wheel for the string
  const s = SIGNAL; g.set(paint(C.cream)); g.push(s.x, 3.4, s.z).box(.34, 6.8, .34, .06).pop(); g.set(paint(C.ink)); g.push(s.x, .2, s.z).box(1.3, .4, 1.3, .08).pop(); g.set(paint(C.red)); for (const y of [1.6, 3.2, 4.8]) g.push(s.x, y, s.z).box(.38, .5, .38, .04).pop(); W.add(g); W.space.box(s.x, s.z, .8, .8, { y0: 0, y1: 6.8, cam: false });
    W.loose.solid({ x: s.x, y: 3.4, z: s.z, size: [.5, 6.8, .5] });
  const a = new Geo(56); a.set(paint(C.red, { r: -.1 })); a.push(1.0, 0, 0).box(2.1, .62, .12, .04).pop(); a.set(paint(C.cream)); a.push(1.55, 0, 0).box(.22, .64, .14, .02).pop(); W.arm = W.add(a, { actor: true }); W.arm.position.set(s.x, 6.2, s.z + .28); const l = new Geo(57); l.set({ l: 'plastic', c: [1, 1, 1], g: 7, r: -.2 }); l.sphere(.24, 12, 9);
    W.eye = new THREE.InstancedMesh(l.geometry(), W.mat({ tint: 1 }), 1); W.eye.geometry.setAttribute('iTint', tints([[1.4, .12, .06, 1]])); W.eye.setMatrixAt(0, new THREE.Matrix4().makeTranslation(s.x - .32, 6.2, s.z + .28)); W.eye.frustumCulled = false; W.R.add(W.eye, { actor: true, parent: W.root });
  // the string, redrawn as it moves
  const n = 40, q = new THREE.BufferGeometry(), P = new Float32Array(n * 2 * 3), U = [], I = []; for (let i = 0; i < n; i++) { U.push(0, i, 1, i); if (i < n - 1) { const e = i * 2; I.push(e, e + 1, e + 2, e + 2, e + 1, e + 3); } } q.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); q.setIndex(I);
    const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uGain: W.R.U.uGain }, vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: 'precision highp float; uniform float uGain; out vec4 o; void main(){ o=vec4(vec3(.46,.34,.20)*uGain,1.); }' })); m.frustumCulled = false; W.R.add(m, { cast: false, parent: W.root, auto: true });
    W.string = { m, n, P, at: [0, 0, 0, null], set(pts = this.pts) { this.pts = pts; const c = W.R.camera.position, L = pts.length, A = this.at; if (A[0] === c.x && A[1] === c.y && A[2] === c.z && A[3] === pts) return; /* nothing has moved */ A[0] = c.x; A[1] = c.y; A[2] = c.z; A[3] = pts; for (let i = 0; i < n; i++) { const t = i / (n - 1) * (L - 1), k = min(L - 2, Math.floor(t)), f = t - k, a = pts[k], b = pts[k + 1], x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, z = a[2] + (b[2] - a[2]) * f, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2],
    vx = c.x - x, vy = c.y - y, vz = c.z - z; let sx = dy * vz - dz * vy, sy = dz * vx - dx * vz, sz = dx * vy - dy * vx; const l = Math.hypot(sx, sy, sz) || 1; sx *= .045 / l; sy *= .045 / l; sz *= .045 / l; const o = i * 6; P[o] = x - sx; P[o + 1] = y - sy; P[o + 2] = z - sz; P[o + 3] = x + sx; P[o + 4] = y + sy; P[o + 5] = z + sz; } q.attributes.position.needsUpdate = true; } };
}
function bulbs(s, t, f) { const a = s.bm.geometry.attributes.iTint; for (let i = 0; i < s.at.length; i++) { const run = f > .01 ? .35 + .65 * (((i - t * 7) % 3 + 3) % 3 < 1 ? 1 : .25) : .06; a.array[i * 4 + 3] = .5 * (.03 + f * run); } a.needsUpdate = true; }
// where everybody on the stage is. k: 0 closed and still, 1 in full swing
function pose(W, k) {
  const s = W.show, t = W.t, e = s.open, o = 1 - .80 * (e * e * (3 - 2 * e)); s.cs[0].scale.x = o; s.cs[1].scale.x = -o; const at = (m, x, y, z, rz = 0, ry = 0) => { const h = m.userData.home; m.position.set(h[0] + x, h[1] + y, h[2] + z); m.rotation.set(0, ry, rz); }; const up = max(0, min(1, k));
    at(s.moon, .1 * sin(t * .7), 7.4 * up * up * (3 - 2 * up), 0, .08 * sin(t * .9)); s.waves.forEach((w, i) => at(w, .34 * sin(t * 1.5 + i * 2.1) * k, .10 * sin(t * 2.1 + i) * k, 0)); at(s.boat, -1.5 + 3.4 * sin(t * .28), .24 + .16 * sin(t * 1.9), 0, .10 * sin(t * 1.6 + 1) * (.3 + k));
    s.stars.forEach((q, i) => at(q, 0, -(3.4 + (i % 3) * .6) * max(0, min(1, k * 1.6 - i * .12)), 0, .2 * sin(t * 1.3 + i), .5 * sin(t * .8 + i))); s.dolls.forEach((d, i) => { const b = t * 2.75 + i * .4; at(d, .5 * sin(b * .5) * k, .26 * abs(sin(b)) * k, 0, .13 * sin(b) * k, (i % 2 ? 1 : -1) * (t * 1.5) * k); });
}
export function moveShow(W, dt) { const s = W.show; s.open += (s.want - s.open) * (1 - exp(-dt * 1.3)); s.on += ((s.want && s.open > .35 ? 1 : 0) - s.on) * (1 - exp(-dt * .8)); if (abs(s.open - s.want) < .002) s.open = s.want; W.stageDoor.off = s.open > .5; pose(W, s.on); s.set(s.on); }
