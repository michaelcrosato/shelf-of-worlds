// The base: domes joined by tubes, an airlock, a greenhouse, a bunk room and an open garage. Walls are two skins, so there is an outside and an inside.
import { bunkMore, outMore } from './more.js';
import { THREE } from '../../engine/world.js';
import { Geo, curve, sag } from '../../engine/gfx/geo.js';
import { wall, letters } from '../../engine/kit/build.js';
import { litter } from './ground.js';
import * as P from './plan.js';
const { sin, cos, max, min, abs, hypot, PI, round } = Math, { HUB, LOCK, GREEN, BUNK, GARAGE, FLOOR, land, sm, mix, noise } = P;
export const WHITE = { l: 'hull', c: [.80, .80, .785], u: .35 }, GREY = { l: 'plastic', c: [.34, .35, .37], r: .1 }, DARK = { l: 'plastic', c: [.07, .075, .085], r: .05 }, AMBER = { l: 'plastic', c: [.92, .40, .055], r: .05 }, STEEL = { l: 'plastic', c: [.60, .61, .63], m: .85, r: -.08 },
  CREAM = { l: 'plastic', c: [.72, .66, .56], r: .25 }, TEAL = { l: 'plastic', c: [.05, .30, .34], r: .1 }, WOOD = { l: 'wood', c: [.95, .72, .50], u: .7 }, SOFT = { l: 'fabric', c: [.62, .30, .12], u: 1.2 };
const RAD = PI / 180, to = a => [sin(a), -cos(a)]; // bearings: 0 north, 90 east
const prof = (R, H, t) => { const f = t * PI / 2; return [R * cos(f) ** .62, H * sin(f)]; }, ROWS = [0, .1, .2, .3, .42, .55, .7, .85, .97];

// one dome. open: [{ a0, a1 (degrees), r0, r1 (rows), glass }]. g outside, gi inside, gl glass
function dome(g, gi, gl, o) {
  const { x, z, r: R, h: H } = o, n = 24, skip = (i, j) => o.open.find(q => { const a = ((i + .5) * 15 - q.a0 + 720) % 360; return a < q.a1 - q.a0 && j >= q.r0 && j < q.r1; }), at = (a, t, k = 1) => { const [r, y] = prof(R, H, t), d = to(a); return [x + d[0] * r * k, y * (k < 1 ? .985 : 1), z + d[1] * r * k]; };
  for (let j = 0; j < ROWS.length - 1; j++) for (let i = 0; i < n; i++) { const a0 = i * 15 * RAD, a1 = a0 + 15 * RAD, t0 = ROWS[j], t1 = ROWS[j + 1], q = skip(i, j), band = j === 3 && o.band;
    if (!q) { g.set({ ...WHITE, ...(band ? { c: o.band, l: 'plastic', r: .05 } : { c: WHITE.c.map(v => v * (.93 + .10 * noise(i * 3.1, j * 2.3))) }) }); g.surf((u, v) => at(mix(a1, a0, u), mix(t0, t1, v)), 2, 2, { both: false, size: [1.9, 1.2] }); }
    if (!q && !o.noinner) { gi.set({ l: j < 2 ? 'plastic' : 'hull', c: j < 2 ? o.low || [.60, .46, .32] : o.in || [.74, .71, .65], u: .4, r: .2, a: j > 5 ? .8 : 1 }); gi.surf((u, v) => at(mix(a0, a1, u), mix(t0, t1, v), .965), 2, 2, { both: false, size: [1.9, 1.2] }); }
    if (q?.glass) { gl.set({ l: 'plastic', c: [.3, .5, .6] }); gl.surf((u, v) => at(mix(a1, a0, u), mix(t0, t1, v), .985), 2, 2, { both: false }); } }
  // ribs outside, hoops, and a cap with an aerial
  g.set({ ...GREY, c: [.55, .56, .57] }); for (let i = 0; i < n; i += 2) { const a = i * 15 * RAD, L = ROWS.map((t, j) => [t, j]).filter(([, j]) => !skip((i + n - 1) % n, min(j, 7)) || !skip(i, min(j, 7)));
    for (let k = 1; k < L.length; k++) if (L[k][1] === L[k - 1][1] + 1) g.tube([at(a, L[k - 1][0], 1.004), at(a, (L[k - 1][0] + L[k][0]) / 2, 1.006), at(a, L[k][0], 1.004)], .035, 4, { keep: 1 }); }
  g.push(x, H * .985, z); g.lathe([[R * .14, 0], [R * .14, .22], [R * .11, .30], [.0001, .33]], 16); g.set(STEEL); g.tube([[0, .3, 0], [0, 1.7, 0]], .022, 5, { keep: 1 }); g.set(AMBER); g.push(0, 1.72, 0).sphere(.06, 8, 6).pop(); g.pop();
  // windows get thick frames
  for (const q of o.open) if (q.glass) { const F = (T, a) => at(a, T, 1.0), t0 = ROWS[q.r0], t1 = ROWS[q.r1]; g.set({ ...GREY, c: [.42, .43, .45] }); for (const t of [t0, t1]) g.tube(Array.from({ length: 13 }, (_, i) => F(t, mix(q.a0, q.a1, i / 12) * RAD)), .085, 6);
    for (let a = q.a0; a <= q.a1; a += 15) g.tube([0, .25, .5, .75, 1].map(v => F(mix(t0, t1, v), a * RAD)), a === q.a0 || a === q.a1 ? .085 : .045, 6, { keep: 1 }); }
  // the bank of dust pushed up round its foot
  o.bank.push({ x, z, r: R, gaps: o.open.filter(q => !q.glass).map(q => [q.a0, q.a1]) });
}
// a flat wall with a doorway where a tube meets a dome; w, h: the size of the doorway
function bulkhead(g, gi, x, z, a, D, half, top, o = {}) { const w = .92, h = 2.12, ry = PI - a; for (const [q, k, c] of [[g, 0, WHITE.c], [gi, PI, o.in || [.70, .66, .60]]]) { q.set({ ...WHITE, c, r: .1 }); q.push(x + to(a)[0] * D, 0, z + to(a)[1] * D, ry); q.push(0, 0, 0, k);
  wall(q, -half, half, 0, top, [[-w, w]], [[FLOOR, h]], .06); q.pop(); q.set({ ...AMBER, c: k ? [.95, .62, .22] : AMBER.c }); q.push(0, 0, 0, k); q.tube([[-w, FLOOR, .10], [-w, h - .28, .10], [-w + .28, h, .10], [w - .28, h, .10], [w, h - .28, .10], [w, FLOOR, .10]], .05, 5); q.pop(); q.pop(); } }
// what fills the space between the curved skin and that flat wall: both sides of the opening and its top, for each skin
function jamb(g, gi, o, a, t1) { const D = o.r * cos(15 * RAD), n = to(a); for (const [q, k, c] of [[g, 1, WHITE.c], [gi, .965, o.in || [.74, .71, .65]]]) { const at = (b, t, out) => { const [r, y] = prof(o.r, o.h, t), s = r * k * cos(b), w = r * k * -sin(b), l = mix(s - .05, max(s, D + (k === 1 ? .03 : -.02)), out);
  return [o.x + n[0] * l + n[1] * w, y * (k < 1 ? .985 : 1), o.z + n[1] * l - n[0] * w]; }; q.set({ ...WHITE, c, r: .1 }); for (const s of [-1, 1]) q.surf((u, v) => at(s * 15 * RAD, v * t1, u), 1, 6, { size: [.5, 2.4] }); q.surf((u, v) => at(mix(-15, 15, u) * RAD, t1, v), 6, 1, { size: [3, .8] }); } }
// a tube you can walk through, from D to D + L along bearing a
function passage(g, gi, x, z, a, D, L, lamps) {
  const ry = PI - a, arc = (r, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const q = PI * (i / n); return [cos(q) * r, .62 + sin(q) * r * 1.12]; }); g.push(x + to(a)[0] * D, 0, z + to(a)[1] * D, ry); const ring = max(2, round(L / .55));
  g.set({ l: 'fabric', c: [.74, .74, .72], u: .8 }); g.surf((u, v) => { const [X, Y] = arc(1.55 + .055 * abs(sin(v * ring * PI)), 14)[round(u * 14)]; return [X, u === 0 || u === 1 ? 0 : Y, v * L]; }, 14, ring * 4, { both: false, size: [5, L] }); g.set({ ...GREY, c: [.5, .5, .5] });
    for (const q of [.06, L - .06]) g.tube([[1.62, 0, q], ...arc(1.62).map(p => [p[0], p[1], q]), [-1.62, 0, q]], .07, 5); g.pop();
  gi.push(x + to(a)[0] * D, 0, z + to(a)[1] * D, ry); gi.set({ l: 'fabric', c: [.62, .56, .48], u: .8 }); gi.surf((u, v) => { const [X, Y] = arc(1.38, 14)[14 - round(u * 14)]; return [X, u === 0 || u === 1 ? 0 : Y, v * L]; }, 14, 3, { both: false, size: [5, L] }); gi.set({ l: 'rubber', c: [.24, .25, .27], u: 1 });
    gi.push(0, FLOOR, L / 2).patch([-1.38, 0, L / 2], [2.76, 0, 0], [0, 0, -L]).pop(); gi.pop();
  const S = SP, c = to(a), m = D + L / 2; for (const s of [-1, 1]) S.box(x + c[0] * m - c[1] * 1.45 * s, z + c[1] * m + c[0] * 1.45 * s, .34, L + .5, { ry, y0: -1, y1: 3 }); lamps.push({ p: [x + c[0] * m, 2.0, z + c[1] * m], c: [1, .78, .52], i: 1.5, k: 1 });
}
const ring = (S, x, z, R, open, tall = 4) => { for (let i = 0; i < 24; i++) { const a = (i + .5) * 15; if (open.some(q => (a - q.a0 + 720) % 360 < q.a1 - q.a0)) continue; const d = to(a * RAD); S.box(x + d[0] * (R - .02), z + d[1] * (R - .02), R * .275, .5, { ry: PI - a * RAD, y0: -1, y1: tall }); } };

let SP = null; // the solid things of this world, for the helpers above
export function* base(W) {
  const S = SP = W.space, g = new Geo(41), gi = new Geo(42), gl = new Geo(43), E = {}, em = n => E[n] ||= new Geo(44), L = W.lampList = [], bank = [], hubOpen = [{ a0: -45, a1: 45, r0: 1, r1: 4, glass: 1 }, { a0: 75, a1: 105, r0: 0, r1: 3 }, { a0: 165, a1: 195, r0: 0, r1: 3 }, { a0: 270, a1: 300, r0: 0, r1: 3 }],
    bunkOpen = [{ a0: 90, a1: 120, r0: 0, r1: 3 }, { a0: 300, a1: 345, r0: 1, r1: 3, glass: 1 }], D = R => R * cos(15 * RAD);
  dome(g, gi, gl, { ...HUB, h: 5.7, open: hubOpen, bank, band: AMBER.c }); dome(g, gi, gl, { ...BUNK, h: 4.3, open: bunkOpen, bank, low: [.10, .26, .30], in: [.66, .62, .56] }); yield;
  for (const a of [90, 180, 285]) bulkhead(g, gi, HUB.x, HUB.z, a * RAD, D(HUB.r), HUB.r * sin(15 * RAD) + .02, 2.62); bulkhead(g, gi, BUNK.x, BUNK.z, 105 * RAD, D(BUNK.r), BUNK.r * sin(15 * RAD) + .02, 1.98 + .15); for (const a of [90, 180, 285]) jamb(g, gi, { ...HUB, h: 5.7 }, a * RAD, .3); jamb(g, gi, { ...BUNK, h: 4.3, in: [.66, .62, .56] }, 105 * RAD, .3);
  ring(S, HUB.x, HUB.z, HUB.r, hubOpen.filter(q => !q.glass)); ring(S, BUNK.x, BUNK.z, BUNK.r, bunkOpen.filter(q => !q.glass));
    for (const [x, z, R, a] of [[HUB.x, HUB.z, HUB.r, 90], [HUB.x, HUB.z, HUB.r, 180], [HUB.x, HUB.z, HUB.r, 285], [BUNK.x, BUNK.z, BUNK.r, 105]]) for (const s of [-1, 1]) { const c = to(a * RAD), hw = R * sin(15 * RAD), m = (hw + .92) / 2; S.box(x + c[0] * D(R) - c[1] * m * s, z + c[1] * D(R) + c[0] * m * s, hw - .92, .4, { ry: PI - a * RAD, y0: -1, y1: 4 }); }
  passage(g, gi, HUB.x, HUB.z, 90 * RAD, D(HUB.r), GREEN.x0 - D(HUB.r) - HUB.x, L); passage(g, gi, HUB.x, HUB.z, 285 * RAD, D(HUB.r), hypot(BUNK.x - HUB.x, BUNK.z - HUB.z) - D(HUB.r) - D(BUNK.r), L);
  // floors
  for (const [q, r, c] of [[HUB, 7.2, [.40, .37, .34]], [BUNK, 4.6, [.22, .27, .29]]]) { gi.set({ l: 'rubber', c, u: .5 }); gi.push(q.x, FLOOR, q.z).lathe([[r, 0], [r * .5, 0], [.001, 0]], 32).pop(); S.deck(q.x, q.z, r * 2, r * 2, FLOOR, { kind: 'wood' }); }
  S.deck(GREEN.x0 - 2, GREEN.z, 5.4, 2.9, FLOOR, { kind: 'metal' }); S.deck(-8.6, -9.3, 4.4, 3.4, FLOOR, { kind: 'metal' }); S.deck((GREEN.x0 + GREEN.x1) / 2, GREEN.z, GREEN.x1 - GREEN.x0, 7.6, FLOOR, { kind: 'metal' }); S.deck(0, 2, 3.0, 4.6, FLOOR, { kind: 'metal' }); yield;
  lock(W, g, gi, gl, em, L); hub(W, gi, em, L); yield; bunk(W, gi, em, L); bunkMore(W, gi, em, gl); outMore(W, g); green(W, g, gi, gl, em, L); yield; garage(W, g, em, L); outside(W, g, em, bank); yield;
  const both = { light: 'both' }; W.shell = W.add(g, { ...both, bump: .7, cells: [24, 24], cast: true }); W.inner = W.add(gi, { ...both, bump: .7, cast: false, cells: [0, 0] }); const q = W.add(gl, { light: 'both', material: glass(W.R), cast: false }); q.renderOrder = 12; W.panes = q; W.glowing = {};
    for (const n in E) W.glowing[n] = W.add(E[n], { light: 'both', lamp: n, cast: false, cells: [40, 40] }); yield; SP = null;
}
// thin clear glass: a little of the sky on it, brighter at a slant
const glass = R => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uEnv: R.U.uEnv, uGain: R.U.uGain },
  vertexShader: 'out vec3 vP,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: 'precision highp float; in vec3 vP,vN; uniform samplerCube uEnv; uniform float uGain; out vec4 o; void main(){ vec3 V=normalize(cameraPosition-vP),N=normalize(vN); float n=abs(dot(N,V)); N*=sign(dot(N,V)); float f=.05+.95*pow(1.-n,5.); vec3 e=textureLod(uEnv,reflect(-V,N),1.5).rgb; o=vec4((e*f+vec3(.004,.007,.010))*uGain,f*.7+.05); }' });

// ---- the airlock: two doors that are never open together
function lock(W, g, gi, gl, em, L) {
  const { x, z0, z1 } = LOCK, S = W.space, w = 1.62, len = z1 - z0, arc = (r, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const q = PI * i / n; return [cos(q) * r, 1.1 + sin(q) * r * .92]; });
  g.push(x, 0, z0); g.set(WHITE); g.surf((u, v) => { const [X, Y] = arc(w + .10)[round(u * 12)]; return [X, u === 0 || u === 1 ? 0 : Y, v * len]; }, 12, 4, { both: false, size: [6, len] }); g.set({ ...GREY, c: [.5, .5, .5] }); for (const q of [.1, len / 2, len - .1]) g.tube([[w + .14, 0, q], ...arc(w + .14).map(p => [p[0], p[1], q]), [-w - .14, 0, q]], .07, 5);
  g.pop(); gi.push(x, 0, z0); gi.set({ l: 'hull', c: [.64, .65, .66], u: .5 }); gi.surf((u, v) => { const [X, Y] = arc(w - .10)[12 - round(u * 12)]; return [X, u === 0 || u === 1 ? 0 : Y, v * len]; }, 12, 4, { both: false, size: [6, len] }); gi.set({ l: 'rubber', c: [.20, .21, .23], u: 1.2 }); gi.push(0, FLOOR, len / 2).patch([-w, 0, len / 2], [2 * w, 0, 0], [0, 0, -len]).pop();
  // hooks, spare helmets on a shelf, yellow lines
  gi.set(AMBER); for (const s of [-1, 1]) gi.push(s * .98, FLOOR + .006, len / 2).patch([-.05, 0, len / 2 - .2], [.1, 0, 0], [0, 0, -len + .4]).pop(); gi.set({ l: 'plastic', c: [.70, .72, .74], r: .1 }); for (const [q, c] of [[1.0, [.82, .82, .80]], [1.55, [.82, .82, .80]], [2.1, [.85, .40, .08]]]) { gi.set(STEEL);
    gi.push(-w + .22, 1.42, q).box(.30, .03, .5, .01).pop(); gi.set({ l: 'plastic', c, r: -.1 }); gi.push(-w + .30, 1.60, q).sphere(.155, 12, 8).pop(); gi.set({ l: 'plastic', c: [1.2, .70, .20], m: 1, r: -.3 }); gi.push(-w + .355, 1.60, q).sphere(.135, 10, 8).pop(); } gi.pop();
  for (const s of [-1, 1]) S.box(x + s * (w - .05), (z0 + z1) / 2, .36, len + .5, { y0: -1, y1: 3.4 });
  // the outer frame, a step, a sign, and a lamp over the door
  g.push(x, 0, z1); g.set({ ...WHITE, c: [.80, .80, .79] }); wall(g, -w - .1, w + .1, 0, 2.66, [[-.92, .92]], [[FLOOR, 2.12]], .06); g.push(0, 0, 0, PI); wall(g, -w - .1, w + .1, 0, 2.66, [[-.92, .92]], [[FLOOR, 2.12]], .06); g.pop(); g.set(AMBER);
    g.tube([[-.95, FLOOR, .10], [-.95, 1.85, .10], [-.68, 2.12, .10], [.68, 2.12, .10], [.95, 1.85, .10], [.95, FLOOR, .10]], .065, 6); g.set({ ...STEEL, c: [.4, .4, .42] }); g.push(0, .05, .75).box(2.4, .14, 1.4, .03).pop(); g.set({ l: 'rubber', c: [.16, .16, .17], u: 2 }); g.push(0, .125, .75).box(2.1, .02, 1.2, .005).pop();
    letters(g, 'WIDE BOWL', 0, 2.40, .09, .20, { ...DARK }, { r: .018 });
  g.set({ ...GREY }); g.push(1.36, 1.35, .10).box(.26, .40, .08, .02).pop(); g.pop(); S.deck(x, z1 + .75, 2.4, 1.4, .13, { kind: 'metal' }); for (const s of [-1, 1]) S.box(x + s * 1.34, z1, .8, .3, { y0: -1, y1: 3 });
  const e = em('emer'); e.set({ l: 'plastic', c: [1, .36, .10], g: 5 }); e.push(x, 2.42, z0 + .35).box(.5, .05, .1, .01).pop(); e.push(x, 2.42, z1 - .35).box(.5, .05, .1, .01).pop(); e.push(x, 2.74, z1 + .16).sphere(.075, 10, 7).pop();
    L.push({ p: [x, 2.2, (z0 + z1) / 2], c: [1, .42, .14], i: 1.5, k: 0 }, { p: [x, 2.35, (z0 + z1) / 2], c: [.80, .92, 1], i: 3.4, k: 1 }); const m = em('main'); m.set({ l: 'plastic', c: [.85, .94, 1], g: 5 }); for (const s of [-1, 1]) m.push(x + s * .75, 2.3, (z0 + z1) / 2, 0, 0, -s * .6).box(.12, .03, 2.4, .01).pop();
  // the doors themselves: two leaves each
  W.doors = [[z1 - .02, 'out'], [z0 + .06, 'in']].map(([z, id]) => { const leaves = [-1, 1].map(s => { const d = new Geo(5); d.set({ l: 'hull', c: [.62, .64, .67], u: .8 }); d.push(-s * .0, 0, 0).box(.94, 1.98, .09, .03).pop(); d.set(AMBER); d.push(-s * .34, 0, .05).box(.10, 1.9, .02, .004).pop();
    d.push(-s * .34, 0, -.05).box(.10, 1.9, .02, .004).pop(); d.set({ l: 'plastic', c: [.02, .03, .04], r: -.35 }); for (const e2 of [1, -1]) d.push(s * .10, .42, .048 * e2).box(.34, .46, .012, .05).pop(); d.set(STEEL); for (const e2 of [1, -1]) d.push(-s * .20, -.12, .07 * e2).box(.05, .42, .04, .015).pop();
    const q = W.group(); q.position.set(x + s * .47, FLOOR + .99, z); W.add(d, { light: 'both', actor: true, parent: q, cast: true }); return { q, s }; }), box = S.box(x, z, 1.9, .24, { y0: -1, y1: 2.6 }); return { id, z, leaves, box, open: 0, want: 0 }; });
  W.lockLamp = (() => { const d = new Geo(6); d.set({ l: 'plastic', c: [1, 1, 1], g: 4 }); d.push(0, 0, 0).box(.9, .06, .06, .02).pop(); const m1 = W.add(d, { light: 'both', lamp: 'lock', actor: true, cast: false, parent: W.group() }); m1.parent.position.set(x, 2.28, z0 + .24); return m1; })();
}
// ---- the common room: table, galley, a long seat under the big window, the radio desk
function hub(W, g, em, L) {
  const S = W.space, X = HUB.x, Z = HUB.z, e = em('emer'), m = em('main'), sc = em('radio'), on = (a, r) => [X + sin(a * RAD) * r, Z - cos(a * RAD) * r]; let c;
  // the table is a map of the crater
  g.push(X - .2, FLOOR, Z + .3); g.set(STEEL); g.lathe([[.62, 0], [.62, .04], [.12, .10], [.10, .66], [.55, .70]], 18); g.set({ l: 'wood', c: [.98, .74, .50], u: .7 }); g.lathe([[.0001, .70], [1.12, .70], [1.16, .735], [1.12, .77], [.80, .77]], 30, { keep: 1 }); g.set({ l: 'plastic', c: [.10, .13, .17], r: .1 });
    g.lathe([[.80, .77], [.78, .755], [.0001, .755]], 30, { keep: 1 }); g.set({ l: 'regolith', c: [.55, .56, .60], u: .8 }); g.surf((u, v) => { const a = u * 2 * PI, r = v * .76, h = land(cos(a) * r * 330, sin(a) * r * 330); return [cos(a) * r, .765 + h * .0042, sin(a) * r]; }, 40, 14, { both: false, wrap: true }); g.pop();
    S.post(X - .2, Z + .3, 1.05, { y0: -1, y1: 1.0 }); sc.set({ l: 'plastic', c: [1, .62, .18], g: 4 }); sc.push(X - .2, FLOOR + .79, Z + .3).sphere(.022, 6, 4).pop(); for (const q of [P.RELAY, P.HEAT, P.CAVE.a, P.AERIAL]) { const u = Array.isArray(q) ? q : [q.x, q.z], k = 1 / 330;
    if (hypot(...u) * k < .76) { sc.set({ l: 'plastic', c: [.25, .85, 1], g: 4 }); sc.push(X - .2 + u[0] * k, FLOOR + .765 + land(...u) * .0042 + .015, Z + .3 + u[1] * k).sphere(.016, 6, 4).pop(); } }
  W.stools = []; for (const a of [35, 125, 215, 305]) { const [x, z] = [X - .2 + sin(a * RAD) * 1.72, Z + .3 - cos(a * RAD) * 1.72]; W.stools.push([x, z, PI - a * RAD + PI]); g.push(x, FLOOR, z); g.set(STEEL); g.lathe([[.22, 0], [.22, .03], [.04, .06], [.035, .40]], 12); g.set({ l: 'fabric', c: [.62, .24, .07], u: 2 });
    g.lathe([[.0001, .40], [.20, .40], [.235, .44], [.22, .50], [.10, .515], [.0001, .515]], 16, { keep: 1 }); g.pop(); }
  // the galley along the west side
  for (let a = 208; a <= 252; a += 11) { const [x, z] = on(a, 6.05); g.push(x, FLOOR, z, PI - a * RAD + PI); g.set({ l: 'plastic', c: [.12, .30, .33], r: .1 }); g.push(0, .44, 0).box(1.18, .86, .66, .02).pop(); g.set(STEEL); g.push(.0, .70, .34).box(.5, .025, .03, .006).pop(); g.set({ l: 'wood', c: [1.0, .78, .55], u: .9 });
    g.push(0, .90, .02).box(1.24, .05, .74, .015).pop(); if (a < 250) { g.set({ ...CREAM, c: [.66, .60, .50] }); g.push(0, 1.92, -.14, 0, -.12).box(1.16, .60, .36, .03).pop(); g.set(STEEL); g.push(0, 1.70, .07).box(.4, .02, .02, .005).pop(); } S.box(x, z, 1.24, .74, { ry: PI - a * RAD, y0: -1, y1: 1.2, cam: false }); g.pop(); }
  c = on(208, 5.95); W.kettle = on(208, 5.2); g.push(c[0], FLOOR + .925, c[1], -.4); g.set({ l: 'plastic', c: [.70, .16, .07], r: -.1 }); g.push(0, .20, 0).box(.30, .40, .30, .05).pop(); g.set(DARK); g.push(0, .20, .155).box(.20, .16, .02, .01).pop(); g.set({ l: 'plastic', c: [.85, .82, .74], r: -.1 });
    g.push(.30, .05, .05).cyl(.045, .05, .10, 10).pop(); g.push(.42, .05, -.05).cyl(.045, .05, .10, 10).pop(); g.pop();
  c = on(230, 5.9); g.push(c[0], FLOOR + .925, c[1], -.85); for (let i = 0; i < 6; i++) { g.set({ l: 'plastic', c: [[.80, .55, .14], [.20, .42, .16], [.62, .18, .10], [.55, .42, .28]][i % 4], r: -.2 }); g.push(-.42 + i * .13, 0, -.18).cyl(.05, .05, .17, 10).pop(); } g.set({ l: 'plastic', c: [.48, .50, .52], m: .6 });
    g.push(.35, .0, .05).lathe([[.0001, .02], [.13, .02], [.16, .10], [.17, .11], [.17, .13]], 14).pop(); for (let i = 0; i < 4; i++) { g.set({ l: 'plastic', c: [.85, .30, .07], r: .1 }); g.push(.33 + (i & 1) * .09, .12 + (i > 1 ? .05 : 0), .02 + (i >> 1) * .07).sphere(.05, 8, 6).pop(); } g.pop();
  // the long seat under the window, cushions, a blanket
  for (let a = -36; a <= 36; a += 12) { const [x, z] = on(a, 6.15); g.push(x, FLOOR, z, PI - a * RAD + PI); g.set({ ...CREAM, c: [.56, .42, .28], l: 'wood' }); g.push(0, .20, 0).box(1.32, .40, .72, .02).pop(); g.set({ l: 'fabric', c: a % 24 ? [.10, .28, .33] : [.12, .33, .38], u: 1.4 });
    g.push(0, .47, .02).box(1.28, .16, .74, .06).pop(); g.pop(); S.box(x, z, 1.34, .74, { ry: PI - a * RAD, y0: -1, y1: .5, cam: false }); S.deck(x, z, 1.3, .7, FLOOR + .55, { ry: PI - a * RAD, kind: 'grass' }); }
  [[-30, [.85, .42, .08]], [-14, [.72, .66, .55]], [22, [.78, .22, .12]], [33, [.80, .55, .16]]].forEach(([a, k], i) => { const [x, z] = on(a, 6.32); g.push(x, FLOOR + .74, z, PI - a * RAD + PI + .3 * sin(i), -.35); g.set({ l: 'fabric', c: k, u: 2 }); g.sphere(.24, 12, 8, .95).pop(); }); W.seatAt = [...on(-4, 5.75), PI - 4 * RAD];
  // the radio desk with its screens
  for (const a of [48, 62]) { const [x, z] = on(a, 5.85); g.push(x, FLOOR, z, PI - a * RAD + PI); g.set({ l: 'plastic', c: [.22, .24, .27], r: .1 }); g.push(0, .72, 0).box(1.5, .07, .80, .02).pop(); for (const s of [-.6, .6]) g.push(s, .35, 0).box(.08, .70, .6, .02).pop(); g.set(DARK);
    g.push(0, 1.22, -.16, 0, -.10).box(1.2, .66, .07, .03).pop(); g.push(0, .80, .20, 0, .1).box(.8, .035, .26, .01).pop(); g.set(STEEL); g.push(0, .84, -.14).box(.1, .24, .06, .01).pop(); sc.push(x, FLOOR, z, PI - a * RAD + PI); screen(sc, a === 48 ? 0 : 1); sc.pop(); g.pop();
    S.box(x, z, 1.5, .8, { ry: PI - a * RAD, y0: -1, y1: 1.1, cam: false }); } W.desk = on(55, 4.75); { const [x, z] = on(55, 4.6); g.push(x, FLOOR, z, PI - 55 * RAD); g.set(STEEL); g.lathe([[.28, .02], [.26, .05], [.04, .09], [.04, .42]], 12); g.set({ l: 'fabric', c: [.16, .17, .20], u: 2 });
    g.push(0, .47, 0).box(.50, .10, .48, .04).pop(); g.push(0, .86, -.24, 0, -.12).box(.46, .62, .09, .04).pop(); g.pop(); }
  // rug, speaker, shelves with books, trailing pots, a string of small lamps, and a kite of planets that hangs over the table
  g.set({ l: 'fabric', c: [.50, .17, .06], u: 1.6 }); g.push(X - .2, FLOOR + .012, Z + .3).lathe([[2.55, 0], [2.3, .004], [.001, .004]], 36, { keep: 1 }).pop(); g.set({ l: 'fabric', c: [.86, .66, .38], u: 1.6 }); g.push(X - .2, FLOOR + .018, Z + .3).lathe([[2.32, 0], [2.18, .001]], 36, { keep: 1 }).pop(); c = on(262, 6.2);
    g.push(c[0], FLOOR, c[1], PI - 262 * RAD + PI); g.set({ l: 'wood', c: [.62, .40, .24], u: 1 }); g.push(0, .55, 0).box(.52, 1.1, .42, .02).pop(); g.set(DARK);
    for (const [y, r] of [[.34, .17], [.74, .13], [.98, .05]]) g.push(0, y, .212, 0, PI / 2).lathe([[r, 0], [r * .8, .012], [r * .3, -.02], [.001, .004]], 18, { keep: 1 }).pop(); g.pop(); S.post(c[0], c[1], .34, { y0: -1, y1: 1.4 }); W.speaker = { x: c[0], z: c[1], y: 1 };
  c = on(133, 6.25); g.push(c[0], FLOOR, c[1], PI - 133 * RAD + PI); g.set(WOOD); for (const y of [.35, .85, 1.35, 1.85]) g.push(0, y, 0).box(1.9, .035, .32, .008).pop(); for (const s of [-.95, .95]) g.push(s, .98, 0).box(.035, 1.96, .34, .008).pop();
    for (let k = 0; k < 3; k++) { let q = -.88; while (q < .80) { const w = g.rnd(.025, .06), h = g.rnd(.20, .32); if (g.rnd() < .86) { g.set({ l: 'card', c: g.pick([[.62, .16, .08], [.10, .28, .34], [.80, .62, .30], [.20, .34, .18], [.72, .70, .62], [.30, .16, .28]]), r: 0 });
    g.push(q, .37 + k * .5 + h / 2, .02, 0, 0, g.rnd() < .12 ? .14 : 0).box(w, h, .20, .004).pop(); } q += w + .006; } } g.set({ l: 'plastic', c: [.70, .42, .24], r: .2 }); g.push(.5, 1.87, 0).cyl(.10, .13, .20, 12).pop(); g.pop(); S.box(c[0], c[1], 1.9, .4, { ry: PI - 133 * RAD, y0: -1, y1: 2.2, cam: false });
    W.pots = [[c[0] + .3, FLOOR + 2.0, c[1] + .3], [...on(222, 5.8)].flatMap((v, i) => i ? [FLOOR + .95, v] : [v])];
  g.set(STEEL); g.tube([[X - .2, 4.9, Z + .3], [X - .2, 3.35, Z + .3]], .008, 4, { keep: 1 }); W.mobile = W.group(); W.mobile.position.set(X - .2, 3.35, Z + .3);
    { const q = new Geo(8); q.set(STEEL); for (let i = 0; i < 3; i++) { const a = i * 2.1, r = .55 + i * .28; q.tube([[0, 0, 0], [cos(a) * r, .03, sin(a) * r]], .007, 4, { keep: 1 }); q.tube([[cos(a) * r, .03, sin(a) * r], [cos(a) * r, -.32 - i * .06, sin(a) * r]], .003, 3, { keep: 1 });
    q.set({ l: 'plastic', c: [[.80, .34, .08], [.10, .34, .62], [.75, .62, .40]][i], r: 0 }); q.push(cos(a) * r, -.40 - i * .06, sin(a) * r).sphere(.10 + .03 * (2 - i), 12, 8).pop(); if (i === 2) { q.push(cos(a) * r, -.52, sin(a) * r, 0, .4).lathe([[.15, 0], [.21, .004], [.15, .008]], 20, { keep: 1 }).pop(); } q.set(STEEL); } W.add(q, { light: 'both', actor: true, parent: W.mobile }); }
  // lamps: a dim red set that is always there, and the warm ones that come back with the power
  e.set({ l: 'plastic', c: [1, .30, .08], g: 5 }); for (const a of [60, 150, 210, 300]) { const [x, z] = on(a, 6.55); e.push(x, 2.45, z, PI - a * RAD).box(.36, .07, .08, .02).pop(); L.push({ p: [...on(a, 6.0)].flatMap((v, i) => i ? [2.35, v] : [v]), c: [1, .40, .13], i: 1.15, k: 0 });
    } m.set({ l: 'plastic', c: [1, .80, .55], g: 6 }); for (let a = 0; a < 360; a += 30) { const p0 = prof(HUB.r * .955, 5.6, .56), p1 = [sin(a * RAD), -cos(a * RAD)]; m.push(X + p1[0] * p0[0], p0[1], Z + p1[1] * p0[0], PI - a * RAD + PI, .75).box(1.1, .09, .05, .02).pop(); if (a % 60 === 0) L.push({ p: [X + p1[0] * 4.6, 3.95, Z + p1[1] * 4.6], c: [1, .76, .47], i: 5.2, k: 1 }); }
  L.push({ p: [X - .2, 2.7, Z + .3], c: [1, .72, .42], i: 5.5, k: 1 }, { p: [...on(230, 5.5)].flatMap((v, i) => i ? [1.72, v] : [v]), c: [1, .84, .60], i: 2.2, k: 1 }, { p: [...on(55, 5.0)].flatMap((v, i) => i ? [1.35, v] : [v]), c: [.30, .75, 1], i: 1.6, k: 3 }); m.set({ l: 'plastic', c: [1, .74, .42], g: 7 });
    for (let i = 0; i <= 16; i++) { const a = 110 + i * 9.6, [x, z] = on(a, 6.45); m.push(x, 2.82 - .14 * abs(sin(i * .78)), z).sphere(.035, 6, 5).pop(); } m.set({ l: 'fabric', c: [1, .66, .36], g: 2.6 }); m.push(X - .2, 2.92, Z + .3).lathe([[.36, 0], [.30, .16], [.10, .22]], 18).pop();
}
// what the screens show: simple lit shapes, no pictures
function screen(s, k) { const z = -.118; s.push(0, 1.22, -.16, 0, -.10); s.set({ l: 'plastic', c: [.02, .10, .14], g: 1.4 }); s.patch([-.55, -.29, .040], [1.1, 0, 0], [0, .58, 0]); s.set({ l: 'plastic', c: [.25, .85, 1], g: 3 }); void z; const w = .006, ln = P2 => s.tube(P2.map(p => [p[0], p[1], .046]), w, 3, { keep: 1 });
  if (k) { ln(Array.from({ length: 34 }, (_, i) => [-.5 + i * .0303, .10 + .10 * sin(i * .55) * sin(i * .17)])); s.set({ l: 'plastic', c: [1, .62, .18], g: 3 }); ln(Array.from({ length: 34 }, (_, i) => [-.5 + i * .0303, -.12 + .06 * sin(i * .9 + 1)]));
  for (let i = 0; i < 9; i++) s.push(-.46 + i * .075, -.24, .046).box(.05, .03 + .06 * abs(sin(i * 2.2)), .004, 0).pop(); } else { for (const r of [.24, .16, .08]) ln(Array.from({ length: 25 }, (_, i) => [-.22 + cos(i / 24 * 2 * PI) * r, sin(i / 24 * 2 * PI) * r])); s.set({ l: 'plastic', c: [1, .62, .18], g: 4 });
  ln([[-.22, 0], [-.04, .16]]); for (let i = 0; i < 7; i++) { s.set({ l: 'plastic', c: i % 3 ? [.25, .85, 1] : [.4, 1, .5], g: 2.6 }); s.push(.30, .22 - i * .07, .046).box(.34 - .10 * abs(sin(i * 1.7)), .022, .004, 0).pop(); } } s.pop(); }
// ---- four bunks, lockers, a round window
function bunk(W, g, em, L) {
  const S = W.space, X = BUNK.x, Z = BUNK.z, on = (a, r) => [X + sin(a * RAD) * r, Z - cos(a * RAD) * r], C = [[.70, .24, .10], [.14, .36, .42], [.72, .55, .20], [.34, .22, .40]];
    [[262, 0], [205, 2]].forEach(([a, k]) => { const [x, z] = on(a, 3.25); g.push(x, FLOOR, z, PI - a * RAD + PI); for (const y of [.35, 1.45]) { g.set(WOOD); g.push(0, y, 0).box(2.1, .10, .92, .02).pop(); g.push(0, y + .16, .44).box(2.1, .20, .04, .01).pop(); g.set({ l: 'fabric', c: [.80, .77, .70], u: 1.2 });
    g.push(0, y + .14, 0).box(2.0, .16, .84, .06).pop(); g.set({ l: 'fabric', c: C[k + (y > 1 ? 1 : 0)], u: 1.4 }); g.push(.28, y + .20, .01).box(1.42, .12, .88, .05).pop(); g.set({ l: 'fabric', c: [.86, .84, .80], u: 2 }); g.push(-.76, y + .27, 0).sphere(.22, 10, 7, .42).pop(); } g.set(STEEL);
    for (const s of [-1.02, 1.02]) g.push(s, .95, .40).box(.05, 1.9, .05, .01).pop(); for (let i = 0; i < 5; i++) g.tube([[.72, .25 + i * .30, .50], [1.0, .25 + i * .30, .50]], .016, 5, { keep: 1 }); g.pop(); S.box(x, z, 2.1, 1.0, { ry: PI - a * RAD, y0: -1, y1: 2.2, cam: false }); });
  for (let i = 0; i < 3; i++) { const a = 30 + i * 15, [x, z] = on(a, 3.95); g.push(x, FLOOR, z, PI - a * RAD + PI); g.set({ l: 'plastic', c: C[i], r: .1 }); g.push(0, .95, 0).box(.86, 1.9, .5, .02).pop(); g.set(DARK); for (let q = 0; q < 4; q++) g.push(0, 1.62 - q * .05, .255).box(.4, .015, .01, 0).pop(); g.set(STEEL);
    g.push(.32, 1.0, .27).box(.03, .16, .03, .008).pop(); g.pop(); S.box(x, z, .86, .5, { ry: PI - a * RAD, y0: -1, y1: 2, cam: false }); }
  g.set({ l: 'fabric', c: [.16, .40, .46], u: 1.5 }); g.push(X, FLOOR + .012, Z).lathe([[1.7, 0], [1.6, .004], [.001, .004]], 28, { keep: 1 }).pop(); const m = em('main'), e = em('emer'); m.set({ l: 'plastic', c: [1, .72, .42], g: 6 }); m.push(X, 3.92, Z).lathe([[.001, 0], [.4, .02], [.42, .08]], 18, { keep: 1 }).pop();
    L.push({ p: [X, 3.2, Z], c: [1, .70, .40], i: 8.5, k: 1 }); e.set({ l: 'plastic', c: [1, .30, .08], g: 5 }); { const [x, z] = on(150, 4.2); e.push(x, 2.2, z, PI - 150 * RAD).box(.3, .06, .08, .02).pop(); L.push({ p: [X, 2.4, Z + .6], c: [1, .40, .13], i: 1.0, k: 0 }); } W.bed = [...on(205, 2.35), PI - 205 * RAD];
}
// ---- the greenhouse: hoops and panes over three rows of beds
function green(W, g, gi, gl, em, L) {
  const S = W.space, { x0, x1, z: Z, r: R } = GREEN, n = 8, dx = (x1 - x0) / n, arc = (k, r = R) => { const a = PI * k; return [cos(a) * r * (1 + .10 * sin(a) ** 2), .55 + sin(a) * r * .98]; }, m = 12, e = em('green'), wt = { ...GREY, c: [.26, .27, .29] };
  for (let i = 0; i <= n; i++) { const x = x0 + i * dx, big = i % 2 === 0; g.set(i === 0 || i === n ? { ...AMBER } : wt); g.tube([[x, 0, Z + R], ...Array.from({ length: 15 }, (_, k) => { const [d, y] = arc(k / 14); return [x, y, Z + d]; }), [x, 0, Z - R]], big ? .085 : .05, 6, { keep: 1 }); } g.set(wt);
    for (let k = 0; k <= m; k += 2) { const [d, y] = arc(k / m); g.tube([[x0, y, Z + d], [x1, y, Z + d]], .035, 5, { keep: 1 }); }
  gl.set({ l: 'plastic', c: [1, 1, 1] }); gl.surf((u, v) => { const [d, y] = arc(v, R * .99); return [mix(x0, x1, u), y, Z + d]; }, 1, 24, { both: false }); g.set({ ...WHITE, c: [.50, .50, .49] }); for (const s of [-1, 1]) { g.push((x0 + x1) / 2, .30, Z + s * (R + .02)).box(x1 - x0, .62, .18, .03).pop(); S.box((x0 + x1) / 2, Z + s * (R - .1), x1 - x0, .5, { y0: -1, y1: 4 }); }
  // end walls: a door to the tube at one end, a round pane at the other
  for (const [x, q] of [[x0, 0], [x1, 1]]) { const F = (G2, sg, c) => { G2.set({ ...WHITE, c }); G2.push(x, 0, Z, sg * PI / 2); const pts = Array.from({ length: 19 }, (_, k) => { const [d, y] = arc(k / 18); return [d, y]; }), hole = q ? Array.from({ length: 16 }, (_, k) => { const a = -k / 16 * 2 * PI;
    return [cos(a) * 1.35, 2.1 + sin(a) * 1.35]; }) : [[-.92, .02], [-.92, 2.12], [.92, 2.12], [.92, .02]]; G2.extrude([[R, 0], ...pts, [-R, 0]], .06, { holes: [hole], back: false }); G2.pop(); }; F(g, q ? 1 : -1, WHITE.c); F(gi, q ? -1 : 1, [.34, .40, .36]);
    if (q) { gl.push(x, 2.1, Z, PI / 2); gl.set({ l: 'plastic', c: [1, 1, 1] }); gl.lathe([[.0001, 0], [.0001, 0]], 3); gl.patch([-1.3, -1.3, 0], [2.6, 0, 0], [0, 2.6, 0]); gl.pop(); g.push(x, 2.1, Z, PI / 2, 0); g.set(AMBER); g.tube(Array.from({ length: 25 }, (_, k) => [cos(k / 24 * 2 * PI) * 1.38, sin(k / 24 * 2 * PI) * 1.38, .05]), .07, 6); g.pop(); } }
  S.box(x1, Z, .4, 8, { y0: -1, y1: 4 }); for (const s of [-1, 1]) S.box(x0, Z + s * 2.5, .4, 3.1, { y0: -1, y1: 4 }); gi.set({ l: 'rubber', c: [.20, .23, .22], u: .6 }); gi.push((x0 + x1) / 2, FLOOR, Z).patch([-(x1 - x0) / 2, 0, R], [x1 - x0, 0, 0], [0, 0, -2 * R]).pop();
  // beds: [x, z, long, wide, height]. Two tall racks at the sides, one low bed in the middle
  const B = W.beds = []; for (const s of [-1, 1]) for (const y of [.52, 1.62]) for (let i = 0; i < 4; i++) B.push([x0 + 2.9 + i * 3.7, Z + s * (y > 1 ? 3.0 : 2.85), 3.4, y > 1 ? .62 : .86, y]); for (let i = 0; i < 2; i++) B.push([x0 + 5.2 + i * 6.3, Z, 4.6, 1.25, .46]);
  for (const [x, z, l, w, y] of B) { gi.set({ l: 'plastic', c: [.62, .66, .66], r: .1 }); gi.push(x, FLOOR + y - .13, z).box(l, .26, w, .04).pop(); gi.set({ l: 'dirt', c: [.26, .18, .12], u: 1.6 }); gi.push(x, FLOOR + y + .003, z).patch([-l / 2 + .05, 0, w / 2 - .05], [l - .1, 0, 0], [0, 0, -w + .1]).pop();
    if (y < 1) S.box(x, z, l, w, { y0: -1, y1: FLOOR + (w > 1 ? .55 : 2.0), cam: false }); gi.set(STEEL); for (const s of [-1, 1]) gi.push(x + s * (l / 2 - .1), FLOOR + y / 2, z).box(.05, y, w * .8, .01).pop(); }
  // grow lamps: long tubes, pink with a few white and green ones
  for (const s of [-1, 1]) for (const [y, d, k] of [[2.62, 2.95, 1], [1.42, 2.95, 0]]) for (let i = 0; i < 4; i++) { const x = x0 + 2.9 + i * 3.7, c = (i + (s > 0 ? 1 : 0)) % 3 === 2 ? [.55, 1, .42] : [1, .20, .62]; gi.set(GREY); gi.push(x, FLOOR + y + .05, Z + s * d).box(3.2, .05, .16, .02).pop();
    e.set({ l: 'plastic', c, g: 2.6 }); e.push(x, FLOOR + y, Z + s * d).box(3.1, .045, .07, .02).pop(); L.push({ p: [x, FLOOR + y - .12, Z + s * (d - .25)], c: c.map(v => .30 + v * .55), i: k ? 1.05 : .62, k: 2, r: .5 }); } for (let i = 0; i < 3; i++) { const x = x0 + 3 + i * 5.5; e.set({ l: 'plastic', c: [1, .78, .60], g: 2.2 });
    e.push(x, 3.95, Z).box(1.5, .06, .10, .02).pop(); L.push({ p: [x, 3.7, Z], c: [1, .80, .62], i: 1.7, k: 2 }); }
  // the tank that wants ice
  gi.push(x1 - 1.25, FLOOR, Z + 1.7); gi.set({ l: 'plastic', c: [.20, .46, .56], r: -.15 }); gi.cyl(.55, .55, 1.5, 20); gi.set(STEEL); for (const y of [.2, 1.3]) gi.push(0, y, 0).lathe([[.57, 0], [.585, .03], [.57, .06]], 20).pop(); gi.push(0, 1.5, 0).cyl(.2, .26, .16, 14).pop();
    gi.tube([[-.5, .3, 0], [-1.2, .3, .3], [-1.4, .5, 1.0]], .05, 6); gi.pop(); S.post(x1 - 1.25, Z + 1.7, .62, { y0: -1, y1: 2 }); W.tank = { x: x1 - 1.25, z: Z + 1.7 };
}
// ---- the garage: half a barrel, open in front
function garage(W, g, em, L) {
  const S = W.space, { x, z, ry } = GARAGE, w = 3.7, len = 8, arc = (k, r) => { const a = PI * k; return [cos(a) * r, .8 + sin(a) * r * .98]; }; g.push(x, 0, z, ry); g.set(WHITE);
    g.surf((u, v) => { const [X, Y] = arc(u, w + .12); return [X, u === 0 || u === 1 ? 0 : Y, (v - .5) * len]; }, 18, 6, { both: false, size: [12, len] }); g.set({ l: 'hull', c: [.42, .43, .45], u: .4 }); g.surf((u, v) => { const [X, Y] = arc(1 - u, w); return [X, u === 0 || u === 1 ? 0 : Y, (v - .5) * len]; }, 18, 4, { both: false, size: [12, len] });
  const E2 = r => [[r, 0], ...Array.from({ length: 19 }, (_, k) => arc(k / 18, r)), [-r, 0]]; g.set({ ...WHITE, c: [.52, .53, .54] }); g.push(0, 0, -len / 2).extrude(E2(w), .08).pop(); g.set(AMBER); g.tube(E2(w + .06).map(p => [p[0], p[1], len / 2]), .11, 6); g.set({ ...GREY, c: [.5, .5, .5] }); for (const q of [-.28, 0, .28]) g.tube(E2(w + .15).map(p => [p[0], p[1], q * len]), .06, 5);
  g.set({ ...STEEL, c: [.32, .33, .35] }); g.push(0, .03, .2).box(w * 1.9, .06, len, .01).pop(); g.set(WOOD); g.push(-2.6, .92, -1.2).box(.8, .06, 3.4, .01).pop(); g.set(GREY); for (const q of [-2.7, .3]) g.push(-2.6, .45, q).box(.7, .9, .08, .01).pop(); for (let i = 0; i < 9; i++) { g.set(g.pick([STEEL, AMBER, TEAL, DARK]));
    g.push(-2.75 + g.rnd(-.15, .25), 1.02, -2.6 + i * .33, g.rnd(0, 3)).box(g.rnd(.10, .3), g.rnd(.06, .22), g.rnd(.08, .2), .01).pop(); } for (let i = 0; i < 4; i++) { g.set(i % 2 ? { l: 'plastic', c: [.72, .72, .70] } : { ...AMBER, c: [.75, .34, .06] }); g.push(2.5, .45 + (i > 1 ? .82 : 0), -2.6 + (i % 2) * 1.05, i * .08).box(.9, .78, .9, .04).pop(); }
  g.set({ l: 'rubber', c: [.10, .10, .11], u: 1 }); for (let i = 0; i < 2; i++) g.push(2.6, .52 + i * .06, .5 + i * .3, PI / 2, 0, 0).push(0, 0, 0, 0, 0, PI / 2 - .2).lathe([[.30, -.16], [.48, -.16], [.52, 0], [.48, .16], [.30, .16]], 18).pop().pop(); letters(g, 'WHEELS', 0, 4.18, len / 2 + .10, .34, { ...DARK }, { r: .03 });
    g.pop(); const c = cos(ry), s = sin(ry), at = (a, b) => [x + a * c + b * s, z - a * s + b * c]; for (const q of [-1, 1]) S.box(...at(q * (w + .02), 0), .5, len, { ry, y0: -1, y1: 3.2 }); S.box(...at(0, -len / 2), w * 2, .4, { ry, y0: -1, y1: 4 }); S.box(...at(-2.6, -1.2), .9, 3.5, { ry, y0: -1, y1: 1.2, cam: false });
    S.box(...at(2.5, -2.1), 1, 2.2, { ry, y0: -1, y1: 1.7, cam: false }); S.deck(x, z, w * 2, len + .4, .06, { ry, kind: 'metal' });
  const m = em('main'), e = em('emer'); for (const [G2, q, k, c2, i2] of [[m, [0, 4.1, -1], 1, [.85, .93, 1], 5.5], [m, [0, 4.1, 2], 1, [1, .80, .55], 4.5], [e, [0, 3.2, -3.7], 0, [1, .40, .13], 1.4]]) { const [X, Z2] = at(q[0], q[2]); G2.set({ l: 'plastic', c: c2, g: 6 });
    G2.push(X, q[1], Z2, ry).box(k ? 1.8 : .5, .06, k ? .16 : .06, .02).pop(); L.push({ p: [X, q[1] - .3, Z2], c: c2, i: i2, k }); }
}
// ---- round the base: banks of dust against the walls, tanks, radiators, crates, cables, a mast with a flag
function outside(W, g, em, bank) {
  const S = W.space, b = new Geo(12); b.set({ l: 'regolith', c: [.31, .305, .295], u: .4 });
    for (const q of bank) { const n = 72; b.surf((u, v) => { const a = 360 - u * 360, k = q.gaps.reduce((m, [p0, p1]) => { const d = max((p0 - a + 540) % 360 - 180, (a - p1 + 540) % 360 - 180); return min(m, sm((d - 1) / 9)); }, 1), e = to(a * RAD), h = (1.15 + .5 * noise(a * .06, q.r)) * k,
    r = q.r * .985 + v * (1.9 + .9 * noise(a * .05 + 7, q.r)) * (.25 + .75 * k), y = h * (1 - v) ** 1.5 * (1 + .12 * (noise(a * .4, v * 5) - .5)) - .04 * v - (1 - k) * .1; return [q.x + e[0] * r, y, q.z + e[1] * r]; }, n, 7, { both: false, wrap: true, size: [40, 3] }); }
  for (const s of [-1, 1]) b.surf((u, v) => { const x = mix(GREEN.x0 + 1, GREEN.x1 + .6, s > 0 ? u : 1 - u), k = sm(u * 8) * sm((1 - u) * 8); return [x, (.55 + .3 * noise(x * .5, s)) * (1 - v) ** 1.4 * k - .04 * v, GREEN.z + s * (4.08 + v * 1.5)]; }, 40, 5, { both: false, size: [18, 2] });
    b.push(GARAGE.x, 0, GARAGE.z, GARAGE.ry); for (const s of [-1, 1]) b.surf((u, v) => { const z = mix(-4.6, 3.7, s > 0 ? 1 - u : u), k = sm(u * 7) * sm((1 - u) * 7); return [s * (3.8 + v * 2.2), (1.25 + .5 * noise(z * .5, s + 4)) * (1 - v) ** 1.5 * k - .04 * v, z]; }, 26, 6, { both: false, size: [9, 2.5] }); b.pop(); W.add(b, { rego: 1, bump: 1.2, cast: true });
  // tanks on a cradle
  g.push(10.5, 0, -17.5, .3); for (let i = 0; i < 3; i++) { const x = i * 2.5; g.set({ ...WHITE, c: i === 1 ? [.86, .42, .08] : WHITE.c, l: 'plastic', r: -.05 }); g.push(x, 1.55, 0).sphere(1.08, 22, 14).pop(); g.set(STEEL); g.push(x, 1.55, 0).lathe([[1.09, -.05], [1.115, 0], [1.09, .05]], 22, { keep: 1 }).pop();
    for (const a of [.8, 2.4, 4, 5.5]) g.tube([[x + cos(a) * .95, 1.3, sin(a) * .95], [x + cos(a) * 1.15, 0, sin(a) * 1.15]], .045, 5, { keep: 1 }); S.post(10.5 + x * cos(.3), -17.5 - x * sin(.3), 1.15, { y0: -1, y1: 2.8, cam: true }); } g.set(STEEL); g.tube([[0, 2.62, 0], [0, 2.9, 0], [5, 2.9, 0], [5, 2.62, 0]], .05, 6);
    g.tube([[2.5, 2.9, 0], [2.5, 3.1, .6], [-1.2, 1.4, 2.6], [-2.2, .2, 4]], .05, 6); g.pop();
  // radiators: tall white fins on struts, west of the bunks
  for (let i = 0; i < 3; i++) { const x = -21 - i * 2.9, z = -14 - i * .7; g.push(x, 0, z, .5); g.set(STEEL); for (const s of [-.9, .9]) g.tube([[s, 0, 0], [s, 1.1, 0]], .05, 5, { keep: 1 }); for (let k = 0; k < 4; k++) { g.set({ l: 'plastic', c: [.82, .83, .84], r: 0 });
    g.push(0, 1.35 + k * .72, 0, 0, 0, 0).box(2.5, .64, .06, .02).pop(); g.set(GREY); g.tube([[-1.2, 1.35 + k * .72, .05], [1.2, 1.35 + k * .72, .05]], .022, 5, { keep: 1 }); } g.pop(); S.box(x, z, 2.6, .3, { ry: .5, y0: -1, y1: 4, cam: false }); }
  // crates and a sled by the lock, cables along the ground from the wall to the field
  for (const [x, z, r, c] of [[4.2, 5.2, .2, [.86, .42, .08]], [5.3, 5.7, -.1, [.74, .74, .72]], [4.6, 6.3, .7, [.10, .36, .42]], [-5.2, 6.1, .4, [.74, .74, .72]]]) { g.set({ l: 'plastic', c, r: .1 }); g.push(x, .42, z, r).box(.95, .82, .8, .05).pop(); g.set(DARK);
    for (const s of [-1, 1]) g.push(x, .42, z, r).push(s * .3, 0, 0).box(.07, .86, .84, .01).pop().pop(); S.box(x, z, .98, .84, { ry: r, y0: -1, y1: .85, cam: false }); S.deck(x, z, .98, .84, .84, { ry: r, kind: 'metal' }); }
  g.set({ l: 'rubber', c: [.12, .12, .13], u: 1 }); const run = (P2, r = .045) => g.tube(curve(P2.map(([x, z]) => [x, land(x, z) + r * .8, z]), P2.length * 8), r, 5, { keep: 1 }); run([[-18.2, -12.5], [-24, -5], [-30, 8], [-36, 22], [-41, 31]]); run([[-18.6, -11.5], [-25.4, -4], [-31, 9.5], [-37, 23], [-42.5, 32]], .035);
    run([[8, -13], [12, -21], [19, -27], [23, -29]]); run([[6, 2], [16, 13], [28, 21], [37, 26]]); run([[13, -19], [15, -24], [20.5, -28.5]], .03);
  // the mast: a stiff bar along the top, because nothing here will blow a flag
  const [mx, mz] = P.MAST; g.push(mx, 0, mz); g.set(STEEL); g.lathe([[.28, 0], [.28, .05], [.07, .12], [.05, 5.4], [.035, 7.6]], 10); g.tube([[0, 7.3, 0], [2.35, 7.34, 0]], .022, 5, { keep: 1 }); g.set({ ...AMBER }); g.push(0, 7.64, 0).sphere(.08, 10, 7).pop();
    for (const a of [0, 2.1, 4.2]) { g.set(DARK); g.tube([[0, 4.6, 0], [cos(a) * 2.2, .05, sin(a) * 2.2]], .010, 3, { keep: 1 }); } g.pop(); S.post(mx, mz, .12, { y0: -1, y1: 7 });
  const f = new Geo(3), cr = (u, v) => .045 * sin(u * 23 + v * 5) * sin(v * 3 + .5) + .05 * sin(u * 9 + 1) + .03 * sin(v * 17 + u * 8) + .02 * noise(u * 9, v * 9); f.set({ l: 'fabric', c: [1, 1, 1], u: .8 });
    f.surf((u, v) => [mx + .06 + u * 2.2, 7.30 - (1 - v) * 1.42, mz + cr(u, v)], 38, 24, { size: [2.2, 1.42], thick: .004, col: (u, v) => { const x = (u - .36) * 2.2, y = (v - .5) * 1.42, r = hypot(x, y), d = hypot(x - .43, y - .30), k = .93 + 1.4 * cr(u, v); let c = [.030, .075, .16]; if (y < -.36) c = [.62, .62, .60];
    if (r < .46 && y > -.36) c = [.80, .80, .77]; if (r < .34 && y > -.36) c = [.030, .075, .16]; if (d < .115) c = [.95, .40, .05]; return c.map(q => q * k); } }); W.flag = W.add(f, { light: 'sun', side: THREE.DoubleSide, bump: .4, cast: true });
  // floodlights on poles, lit with the power
  for (const [x, z, a] of [[8.4, 6.8, 2.6], [-8.6, 7.4, -2.6], [30, 1.5, .8]]) { g.push(x, 0, z, a); g.set(STEEL); g.lathe([[.22, 0], [.22, .05], [.05, .1], [.04, 4.4]], 8); g.set(DARK); g.push(0, 4.45, .1, 0, .5).box(.9, .30, .16, .03).pop(); g.pop(); const m = em('main'); m.push(x, 0, z, a);
    m.set({ l: 'plastic', c: [1, .90, .74], g: 9 }); m.push(0, 4.45, .1, 0, .5).push(0, 0, .085).box(.8, .22, .01, 0).pop().pop(); m.pop(); S.post(x, z, .15, { y0: -1, y1: 4.5 }); }
  litter(W, g); void sag;
}
