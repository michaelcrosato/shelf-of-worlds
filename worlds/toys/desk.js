// The desk: up a stair of open drawers with rulers for ramps. On top a lamp with a switch to jump on, pencils in a jar, an exercise book full of
// drawings and a globe; and from its corner you can step onto the window sill, where a cactus looks out at the rain.
import { Geo, curve, random } from '../../engine/gfx/geo.js';
import { DESK, DRAWERS, WINDOW } from './plan.js';
import { C, paint, wood, shade, pale, pencil, ruler, book, letters, stand, slope, disc, starShape } from './parts.js';
import { DESKLAMP } from './light.js';
const { sin, cos, PI, max, min, hypot, atan2 } = Math;
export function desk(W) {
  const D = DESK, S = W.space, g = new Geo(31), cx = (D.x0 + D.x1) / 2, cz = (D.z0 + D.z1) / 2, w = D.x1 - D.x0, d = D.z1 - D.z0, oak = wood([.86, .58, .36], { u: .16, r: -.16 }), q = DRAWERS;
  g.set(oak); g.push(cx, D.top - .45, cz).box(w, .9, d, .22, 40).pop(); stand(W, cx, D.top - .9, cz, w, .9, d, { y0: D.top - .9 }); g.push(D.x0 + 7.2, D.top - 1.8, D.z1 - 1.2).box(14, 1.9, .5, .1, 40).pop(); g.push(D.x0 + 1.2, D.top - 1.8, cz, PI / 2).box(d - 2, 1.9, .5, .1, 40).pop();
  for (const [x, z] of [[D.x0 + 1.4, D.z1 - 1.1], [D.x0 + 1.4, D.z0 + 1.4]]) { g.push(x, 0, z).lathe([[.62, 0], [.85, .3], [.70, 1.2], [.94, 2.2], [.80, 5], [1.18, 11.4], [1.18, D.top - .9]], 18).pop(); S.post(x, z, 1.0, { y0: 0, y1: D.top, cam: true }); W.loose.solid({ x, y: 7, z, size: [1.8, 14, 1.8] }); }
  // the chest, its four drawers open like a stair
  const x0 = q[0].x0, x1 = q[0].x1, dx = (x0 + x1) / 2, dw = x1 - x0; g.set(oak); for (const x of [x0 - .45, x1 + .3]) g.push(x, (D.top - .9) / 2, cz, PI / 2).box(d - .4, D.top - .9, .6, .08, 40).pop(); g.push(dx, .25, cz).box(dw + .8, .5, d - .4, .06, 40).pop(); S.box(dx, cz, dw + 1.4, d - .6, { y0: 0, y1: D.top - 1 });
    W.loose.solid({ x: dx, y: 7, z: cz, size: [dw + 1.4, 14, d - .6] });
  const FILL = [[.26, .44, .46], [.74, .42, .30], [.80, .72, .54], [.4, .4, .5]];
    q.forEach((o, i) => { const y0 = o.y - 3.25, L = o.z1 - D.z1 + 1.6, zc = o.z1 - L / 2; g.set(wood([.94, .70, .46], { u: .16, r: -.14 })); g.push(dx, o.y - 1.62, o.z1 - .16).box(dw - .1, 3.25, .5, .14, 40).pop();
    if (i === 3) { g.set({ l: 'plastic', c: C.brass, m: .8, r: -.15 }); g.push(dx, o.y - 1.6, o.z1 + .3).sphere(.42, 14, 10).pop(); return; } g.set(wood([1, .82, .58], { u: .2 })); for (const x of [x0 + .3, x1 - .3]) g.push(x, o.y - 1.7, zc, PI / 2).box(L, 2.9, .34, .06, 40).pop(); g.push(dx, y0 + .2, zc).box(dw - .4, .24, L, .03, 40).pop();
    // folded cloth and papers up to just under the rim
    g.set({ l: i === 2 ? 'card' : 'knit', c: FILL[i], u: i === 2 ? .3 : .42 }); g.surf((u, v) => { const x = x0 + .5 + (dw - 1) * u, z = o.z1 - .4 - L * v; return [x, o.y - .34 + (i === 2 ? 0 : .10 * sin(x * 1.1 + z * .7) + .05 * sin(x * 2.4)) - .5 * max(0, max(Math.abs(u - .5) * 2, 1 - v * 6) - .9) * 5, z]; }, 18, 10, { both: false, size: [dw, L] });
      g.set({ l: 'plastic', c: C.brass, m: .8, r: -.15 }); g.push(dx, o.y - 1.6, o.z1 + .42).sphere(.42, 14, 10).pop(); g.push(dx, o.y - 1.6, o.z1 + .1).cyl(.3, .3, .3, 10).pop();
    stand(W, dx, y0, zc, dw, 3.0, L, { kind: i === 2 ? 'wood' : 'grass' }); S.box(dx, o.z1 - .1, dw, .4, { y0, y1: o.y - .12, cam: false }); });
  // rulers from floor to drawer to drawer to desk
  const R = [[[28.1, 0, q[0].z1 + 1.15], [37.0, q[0].y + .05, q[0].z1 + 1.15]], [[37.9, q[0].y - .26, q[1].z1 + 1.1], [30.2, q[1].y + .05, q[1].z1 + 1.1]], [[30.4, q[1].y - .26, q[2].z1 + 1.1], [38.0, q[2].y + .05, q[2].z1 + 1.1]], [[37.9, q[2].y - .26, q[3].z1 + 1.1], [30.0, D.top + .05, q[3].z1 + 1.1]]];
    R.forEach(([a, b], i) => { const p = slope(W, a, b, 1.95); g.push(p.x, p.y, p.z, p.ry, 0, p.rz); ruler(g, p.len + .5, 1.95, .16, [[1, .80, .46], [.95, .62, .40], [1, .86, .58], [.72, .86, .62]][i]); g.pop(); });
  W.add(g, { cells: [14, 0] }); top(W); sill(W);
}
function top(W) {
  const y = DESK.top, S = W.space, g = new Geo(32), rn = random(3);
  // lamp: round foot with a big button, two arms, a wide shade
  const B = DESKLAMP.base, H = DESKLAMP.head; g.push(B[0], y, B[2]); g.set(paint(C.teal, { r: -.2 })); g.lathe([[.001, 0], [2.7, 0], [2.85, .2], [2.7, .7], [1.4, .95], [.5, 1.1], [.5, 1.6]], 30, { keep: 1 }); g.pop(); S.post(B[0], B[2], 2.6, { y0: y - .5, y1: y + .55 });
    S.deck(B[0], B[2], 4.4, 4.4, (x, z) => { const r = hypot(x - B[0], z - B[2]); return r < 2.7 ? y + .7 + .2 * max(0, 1 - r / 2.7) : y; }); S.post(B[0], B[2], .5, { y0: y, y1: y + 9 });
  const E = [B[0] + 1.6, y + 9.8, B[2] - .6], N = [H[0] + .9, H[1] + 3.0, H[2] - .8]; g.set(paint(C.teal, { r: -.2 })); g.tube([[B[0], y + 1.2, B[2]], E], .26, 10); g.tube([E, N], .24, 10); g.set({ l: 'plastic', c: C.brass, m: .8, r: -.2 }); for (const p of [E, N, [B[0], y + 1.3, B[2]]]) g.push(...p).sphere(.48, 14, 10).pop();
    for (const s of [-.3, .3]) g.tube([[B[0] + s, y + 2, B[2] + .3], [E[0] + s, E[1] - .8, E[2] + .3]], .06, 5, { keep: 1 });
  g.push(H[0], H[1], H[2], .5, -.16, -.20); g.set(paint(C.teal, { r: -.2 })); g.lathe([[2.9, -.5], [2.95, -.4], [2.2, 1.2], [1.0, 2.2], [.8, 3.1], [.001, 3.3]], 30, { keep: 1 }); g.set({ l: 'plastic', c: [1, .90, .72], r: -.1, g: 1.4 }); g.lathe([[2.85, -.48], [2.1, 1.1], [.9, 2.1], [.001, 2.2]].reverse(), 30, { keep: 1 });
    g.set({ l: 'plastic', c: [1, .80, .48], g: 9 }); g.push(0, .5, 0).sphere(.72, 16, 12).pop(); g.pop();
  // pencils in a jar
  { const x = 20, z = -43; g.push(x, y, z); g.set(paint(C.cream, { r: -.1 })); g.lathe([[.001, 0], [1.8, 0], [1.95, .15], [1.95, 4.6], [1.85, 4.75], [1.72, 4.6], [1.72, .4], [.001, .35]], 28, { keep: 1 }); g.set(paint(C.blue)); for (const h of [.9, 3.9]) g.lathe([[1.955, h], [1.965, h + .05], [1.965, h + .3], [1.955, h + .35]], 28, { keep: 1 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; g.push(sin(a) * 1.95, 2.55, cos(a) * 1.95, a).extrude(starShape(.42), .03, { back: false }).pop(); } const P = [C.red, C.yellow, C.green, C.sky, C.plum, C.coral, C.teal, C.mustard];
    for (let i = 0; i < 8; i++) { const a = i * 2.4, t = .16 + .05 * (i % 3), r = .9; g.push(sin(a) * r * .4, 3.6 + (i % 3) * .5, cos(a) * r * .4, a, t).push(0, 0, 0, 0, 0, PI / 2); pencil(g, 7 + (i % 4) * .5, P[i], .21); g.pop().pop(); } g.pop(); S.post(x, z, 2.0, { y0: y - .5, y1: y + 4.7, cam: true });
    W.loose.solid({ x, y: y + 2.3, z, size: [3.4, 4.6, 3.4] }); }
  // the exercise book, open, with crayon drawings; a pencil and an eraser beside it
  { const x = 26.6, z = -31.4; g.push(x, y, z, .12); g.set({ l: 'fabric', c: C.blue, u: .5, r: -.2 }); g.push(0, .04, 0).box(11.4, .08, 7.6, .03, 40).pop();
    for (const s of [-1, 1]) { g.set({ l: 'card', c: [.90, .87, .78], u: .3 }); g.surf((u, v) => { const X = s > 0 ? u : 1 - u; return [s * X * 5.55, .10 + .34 * Math.exp(-(((X - .12) / .20) ** 2)) * (1 - Math.exp(-X * 18)) + .02, 3.7 - v * 7.4]; }, 16, 1, { both: false, size: [5.5, 7.4] }); g.set({ l: 'plastic', c: [.45, .58, .74], r: .3 });
    for (let i = 0; i < 9; i++) g.patch([s > 0 ? 1.7 : -5.3, .135, 2.9 - i * .72], [3.6, 0, 0], [0, 0, -.025]); }
    const cr = (c, P, r = .06) => { g.set({ l: 'card', c, u: 1.4 }); g.tube((P.length > 2 ? curve(P.map(p => [p[0], .14, -p[1]]), P.length * 4) : P.map(p => [p[0], .14, -p[1]])), r, 4, { keep: 1 }); }; cr(C.red, [[2.2, -.6], [2.2, 1], [3.5, 2], [4.8, 1], [4.8, -.6], [2.2, -.6]]); cr(C.brown, [[3.2, -.6], [3.2, .3], [3.8, .3], [3.8, -.6]]);
      cr(C.leaf, [[1.6, -.8], [3, -.7], [5.2, -.9]], .09); cr(C.yellow, [[5, 2.6], [5.3, 2.9], [5.0, 3.2], [4.7, 2.9], [5, 2.6]], .08); cr(C.blue, [[-4.6, -1], [-3.4, -.6], [-2.6, -1.2], [-1.6, -.8]], .08); cr(C.coral, [[-4, 0], [-3, .9], [-2, .1], [-3, -.3], [-4, 0]]); cr(C.coral, [[-4, 0], [-4.7, .5], [-4.7, -.4], [-4, 0]]);
      cr(C.plum, [[-4.8, 2], [-4.4, 2.6], [-4, 2], [-3.6, 2.6], [-3.2, 2]]); g.pop(); S.deck(x, z, 11.2, 7.4, y + .16, { ry: .12 }); }
  g.push(33.4, y + .21, -29.4, .5); pencil(g, 8, C.yellow, .21); g.pop(); g.push(20.6, y, -29.6, -.4); g.set({ l: 'rubber', c: [.86, .84, .80] }); g.push(0, .5, 0).box(2.6, 1.0, 1.4, .2).pop(); g.set({ l: 'card', c: C.blue, u: .7 }); g.push(.5, .5, 0).box(1.7, 1.06, 1.46, .1).pop(); g.pop();
    stand(W, 20.6, y, -29.6, 2.6, 1.0, 1.4, { ry: -.4, mat: 'rubber' });
  // the globe on its stand
  { const x = 37, z = -33.6, r = 2.9; g.push(x, y, z, -.6); g.set(wood([.45, .24, .12], { r: -.2 })); g.lathe([[.001, 0], [2.0, 0], [2.1, .2], [1.8, .5], [.6, .8], [.4, 1.3], [.4, 1.6]], 24, { keep: 1 }); g.set({ l: 'plastic', c: C.brass, m: .85, r: -.2 });
    g.tube(Array.from({ length: 21 }, (_, i) => { const a = -PI / 2 + i / 20 * PI; return [cos(a) * (r + .35), 4.7 + sin(a) * (r + .35), 0]; }), .14, 6, { keep: 1 }); g.push(0, 4.7, 0, .7, 0, .40); const land = (a, b) => sin(a * 2.1 + 1) * cos(b * 2.7) + .6 * sin(a * 4.3 - b * 3.1 + 2) + .45 * sin(a * 7.7 + b * 6.1); g.set(paint([1, 1, 1], { r: -.2 }));
    g.sphere(r, 44, 26, 1, (u, v) => { const a = u * PI * 2, b = (v - .5) * PI, h = land(a, b); return Math.abs(b) > 1.28 ? [.86, .88, .90, 1] : h > .42 ? h > 1.0 ? [.62, .44, .18, 1] : [.30, .44, .16, 1] : [.09, .30, .50, 1]; }); g.pop().pop(); S.post(x, z, 2.5, { y0: y - .5, y1: y + 7.6, cam: true });
    W.loose.solid({ x, y: y + 3.4, z, size: [4.4, 6.8, 4.4] }); }
  // a small stack of books, paints
  { let Y = y; for (const [bw, bh, bd, c, r] of [[6.4, 1.0, 8, C.coral, .05], [5.8, .9, 7.4, C.mustard, -.12], [5.2, .8, 6.8, C.teal, .10]]) { g.push(27.0, Y, -42.2, r); book(g, bw, bh, bd, c); g.pop(); stand(W, 27.0, Y, -42.2, bw, bh, bd, { ry: r }); Y += bh; } } g.push(16.9, y, -36.4, 1.3); g.set({ l: 'plastic', c: [.16, .16, .18], m: .3 });
    g.push(0, .12, 0).box(6.4, .24, 2.5, .08).pop(); [C.red, C.coral, C.yellow, C.leaf, C.teal, C.sky, C.blue, C.plum].forEach((c, i) => { g.set(paint(c, { r: -.25 })); g.push(-2.6 + (i % 4) * 1.35, .25, i < 4 ? -.6 : .6).cyl(.5, .5, .06, 14).pop(); }); g.pop(); S.deck(16.9, -36.4, 6.4, 2.5, y + .25, { ry: 1.3 }); void rn; W.add(g, { cells: [13, 0] });
  // the button is its own thing: it goes down when you stand on it
  const b = new Geo(33); b.set(paint(C.red, { r: -.2 })); b.lathe([[.001, 0], [.95, 0], [.95, .28], [.80, .42], [.001, .46]], 24, { keep: 1 }); W.lampButton = W.add(b, { actor: true }); W.lampAt = [B[0] - 1.35, y + .78, B[2] + 1.35]; W.lampButton.position.set(...W.lampAt); S.deck(W.lampAt[0], W.lampAt[2], 1.6, 1.6, W.lampAt[1] + .4);
  void pale; void shade; void letters; void disc; void atan2; void min;
}
// ---- on the sill: a cactus in a striped pot, a paper boat, shells
function sill(W) {
  const y = WINDOW.sill, S = W.space, g = new Geo(34), x = 7.4, z = -44.2; g.push(x, y, z); g.set({ l: 'plastic', c: [.62, .26, .13], u: .3, r: .25 }); g.lathe([[.001, 0], [1.35, 0], [1.75, 2.0], [2.0, 2.05], [2.05, 2.7], [1.8, 2.75], [1.7, 2.4], [.001, 2.35]], 26, { keep: 1 }); g.set(paint(C.cream));
    for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; g.push(sin(a) * 1.64, 1.2, cos(a) * 1.64, a, -.19).extrude([[-.34, -.3], [.34, -.3], [0, .35]], .03, { back: false }).pop(); }
  const ribs = 13, spike = (R, h, n) => { for (let i = 0; i < ribs; i++) for (let j = 1; j < n; j++) { const a = (i + .0) / ribs * PI * 2, t = j / n, r = R * Math.sqrt(max(0, 1 - (t * 1.02) ** 4)) * 1.07, p = [sin(a) * r, t * h, cos(a) * r];
    for (let e = -1; e < 2; e++) g.tube([p, [p[0] + sin(a + e * .8) * .30, p[1] + .10 + e * .06, p[2] + cos(a + e * .8) * .30]], t => .022 * (1.1 - t), 3, { keep: 1 }); } }, body = (R, h) => { g.set({ l: 'fabric', c: [.12, .33, .16], u: .7, r: -.15 });
    g.surf((u, v) => { const a = u * PI * 2, r = R * Math.sqrt(max(0, 1 - (v * 1.0) ** 4)) * (1 + .09 * cos(a * ribs)); return [sin(a) * r, v * h, cos(a) * r]; }, ribs * 6, 14, { wrap: true, both: false, col: u => { const k = .72 + .34 * (cos(u * PI * 2 * ribs) * .5 + .5); return [.13 * k, .36 * k, .17 * k, 1]; } });
    g.set({ l: 'plastic', c: [.92, .84, .58] }); spike(R, h, 8); }; g.push(0, 2.3, 0); body(1.35, 4.4); g.push(1.1, 1.3, .3, 0, 0, -.55); body(.62, 1.7); g.pop(); g.set({ l: 'fabric', c: C.rose, u: 1 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.push(sin(a) * .22, 4.35, cos(a) * .22, a, .75).surf((u, v) => [(u - .5) * .30 * sin(v * PI * .9 + .2), v * .75, -.12 * v * v], 3, 4, { thick: .01 }).pop(); } g.set({ l: 'plastic', c: C.yellow }); g.push(0, 4.48, 0).sphere(.15, 9, 7).pop(); g.pop(); g.pop();
    S.post(x, z, 1.9, { y0: y - .5, y1: y + 6.6, cam: false }); W.loose.solid({ x, y: y + 1.4, z, size: [3.4, 2.8, 3.4] });
  // a paper boat, a snail shell and a jam jar of feathers, further along
  g.push(-2.4, y, -43.6, .5); g.set({ l: 'card', c: [.86, .84, .78], u: .5 }); const p = (a, b, c) => { g.quad(a, b, c, c); g.quad(c, c, b, a); };
    for (const s of [-1, 1]) { g.quad([-2.0, 1.2, 0], [-1.2, 0, s * .1], [1.2, 0, s * .1], [2.0, 1.2, 0]); g.quad([2.0, 1.2, 0], [1.2, 0, s * .1], [-1.2, 0, s * .1], [-2.0, 1.2, 0]); g.quad([-1.7, 1.15, 0], [-1.0, .3, s * .75], [1.0, .3, s * .75], [1.7, 1.15, 0]); g.quad([1.7, 1.15, 0], [1.0, .3, s * .75], [-1.0, .3, s * .75], [-1.7, 1.15, 0]);
    p([-1.0, .3, s * .35], [1.0, .3, s * .35], [0, 2.4, 0]); } g.pop(); S.box(-2.4, -43.6, 3.4, 1.4, { y0: y - .2, y1: y + 1.0, ry: .5, cam: false });
  g.push(-8.8, y, -44); g.set({ l: 'plastic', c: [.42, .56, .58], r: -.36, a: .8 }); g.lathe([[.001, .02], [1.5, .02], [1.6, .2], [1.6, 2.6], [1.3, 3.0], [1.35, 3.3], [1.25, 3.3], [1.2, 3.0], [1.45, 2.5], [1.45, .25], [.001, .2]], 24, { keep: 1 });
    for (let i = 0; i < 4; i++) { const a = i * 1.7, c = [[.32, .44, .58], [.62, .52, .40], [.20, .22, .26], [.72, .66, .56]][i]; g.set({ l: 'fabric', c, u: .8 }); g.push(sin(a) * .5, .3, cos(a) * .5, a + 1, .10 + .08 * i);
    g.surf((u, v) => { const wd = .75 * sin(min(1, max(0, v - .25) / .75 * 1.02) * PI) ** .7; return [(u - .5) * wd, v * 6.4, .5 * v * v + .12 * Math.abs(u - .5)]; }, 6, 14, { thick: .02 }); g.set({ l: 'plastic', c: C.cream }); g.tube(curve([[0, 0, 0], [0, 3.2, .12], [0, 6.3, .5]], 8), .035, 4, { keep: 1 }); g.pop(); } g.pop();
    S.post(-8.8, -44, 1.6, { y0: y - .5, y1: y + 3.2 }); W.add(g, { cells: [12, 0] });
}
