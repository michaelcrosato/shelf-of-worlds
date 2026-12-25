// Small shapes used all over the toy room: books, pencils, rulers, dominoes, blocks, ribbons and lettering.
import { Geo, strokes, round, curve, mix } from '../../engine/gfx/geo.js';
const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math;
export const C = { cream: [.86, .76, .58], white: [.90, .87, .80], red: [.66, .085, .06], coral: [.86, .25, .15], mustard: [.80, .47, .08], yellow: [.95, .66, .12], green: [.14, .36, .17], leaf: [.28, .46, .15], teal: [.05, .33, .34], mint: [.33, .66, .54], blue: [.07, .20, .46], sky: [.26, .50, .74], plum: [.22, .07, .20], rose: [.72, .26, .30],
  brown: [.26, .13, .06], ink: [.035, .032, .05], brass: [.86, .55, .18], beech: [1, .92, .80], steel: [.62, .64, .68] };
export const shade = (c, k) => c.map(v => v * k), pale = (c, t) => mix(c, [1, .95, .86], t);
const paint = (c, o = {}) => ({ l: 'plastic', c, u: .35, r: -.08, ...o }), wood = (c = C.beech, o = {}) => ({ l: 'beech', c, u: .45, ...o });
export { paint, wood };

// a book lying flat, standing on the pen: boards, a round spine along its left side (x low), and pages. w across, d along the spine, h thick
export function book(g, w, h, d, c, o = {}) {
  const t = min(.16, h * .16), e = .10, tag = o.tag || pale(c, .75); g.set({ l: 'fabric', c, u: .55, r: -.25 }); g.push(.02, t / 2, 0).box(w, t, d, .05).pop(); g.push(.02, h - t / 2, 0).box(w, t, d, .05).pop();
  g.set({ l: 'fabric', c: shade(c, .82), u: .55, r: -.25 }); g.surf((u, v) => { const a = -PI / 2 - u * PI, k = .34; return [-w / 2 + .10 + cos(a) * k * min(1, h) * .8, h / 2 + sin(a) * -h / 2, (v - .5) * d]; }, 8, 1, { thick: .05 });
  g.set({ l: 'card', c: [.90, .84, .70], u: 1.6, r: .1 }); g.push(.02 - e / 2, h / 2, 0, PI / 2, 0, PI / 2).box(h - 2 * t + .02, d - 2 * e, w - e - .1, .01).pop(); g.set({ l: 'card', c: [.66, .60, .48], u: .5 }); for (let i = 1; i < 6; i++) { const y = t + (h - 2 * t) * i / 6; g.push(.02 - e / 2, y, 0).box(w - e - .085, .012, d - 2 * e + .015, .001).pop(); }
  if (o.bands !== false) { g.set({ l: 'fabric', c: tag, u: .6, r: -.3 }); for (const s of [-.45, .45]) g.push(-w / 2 - .165 * min(1, h) - .012, h / 2, s * d).box(.05, h * .72, .16, .01).pop(); } if (o.title) { g.set({ l: 'plastic', c: tag, r: -.2 }); g.push(-w / 2 - .165 * min(1, h) - .02, h / 2, 0, -PI / 2).push(0, 0, .02);
    letters(g, o.title, min(h * .42, .55), .035); g.pop().pop(); }
  if (o.face) { g.set({ l: 'plastic', c: tag, r: -.2 }); g.push(.1, h + .01, 0, 0, -PI / 2); letters(g, o.face, o.faceH || .7, .05); g.set({ l: 'plastic', c: tag, r: -.2 }); const a = w / 2 - .45, b = d / 2 - .45; g.tube([[-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0], [-a, -b, 0]], .035, 4, { keep: 1 }); g.pop(); }
  return g;
}
// a pencil along x, its point at +x. r is half its thickness
export function pencil(g, len, c, r = .17) {
  const hex = (x, k) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * PI * 2; return [x, sin(a) * r * k, cos(a) * r * k]; }); g.push(-len / 2, 0, 0); g.set(paint(c, { r: -.2, u: .8 })); const L = len - .95; for (let i = 0; i < 6; i++) { const a = hex(.42, 1), b = hex(L, 1), j = (i + 1) % 6; g.quad(a[i], b[i], b[j], a[j]); }
  g.set(wood([1, .86, .66])); g.push(L, 0, 0, 0, 0, -PI / 2).lathe([[r * .98, -.03], [r * .36, .62]], 12, { keep: 1 }).pop(); g.set({ l: 'plastic', c: shade(c, .7), r: .1 }); g.push(L + .60, 0, 0, 0, 0, -PI / 2).lathe([[r * .37, 0], [.004, .34]], 8, { keep: 1 }).pop();
  g.set({ l: 'plastic', c: C.brass, m: .8, r: -.15 }); g.push(.14, 0, 0, 0, 0, -PI / 2).lathe([[r * 1.02, 0], [r * 1.1, .05], [r * 1.0, .10], [r * 1.1, .15], [r * 1.0, .20], [r * 1.08, .30]], 12, { keep: 1 }).pop(); g.set({ l: 'rubber', c: C.rose });
    g.push(-.10, 0, 0, 0, 0, -PI / 2).lathe([[.001, -.05], [r * .7, -.04], [r * .92, .04], [r * .94, .25]], 12, { keep: 1 }).pop(); g.pop(); return g;
}
// a wooden ruler lying along x, its top at the pen, with ticks and numbers
export function ruler(g, len, w = 1.7, t = .16, c = [1, .80, .46]) {
  g.set(wood(c, { u: .35, r: -.12 })); g.push(0, -t / 2, 0).box(len, t, w, .04).pop(); g.set(paint(C.ink, { r: .2 })); const n = Math.floor(len / .4) - 1; for (let i = 0; i <= n; i++) { const x = -len / 2 + .3 + i * .4, k = i % 5 === 0 ? .55 : .3; g.patch([x - .016, .006, w / 2 - .05], [.032, 0, 0], [0, 0, -k * w * .8]); }
  for (let i = 5; i < n; i += 5) { g.push(-len / 2 + .3 + i * .4, .008, -w * .12, 0, -PI / 2); letters(g, String(i / 5), .34, .022, 1); g.pop(); } return g;
}
// words made of small round strokes, centred on the pen, facing +z
export function letters(g, text, h, r = .04, flat) { const S = strokes(text), x0 = -S.w * h / 2;
  for (const l of S.lines) { const P = round(l, .3).map(([x, y]) => [x0 + x * h, (y - .5) * h, 0]); if (P.length === 1) P.push([P[0][0] + .01, P[0][1], 0]);
  if (flat) { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * r, ny = (b[0] - a[0]) / L * r; g.quad([a[0] - nx, a[1] - ny, 0], [b[0] - nx, b[1] - ny, 0], [b[0] + nx, b[1] + ny, 0], [a[0] + nx, a[1] + ny, 0]); } } else g.tube(P, r, 5, { keep: 1 }); } return g; }
// a flat ribbon along a line, lying at height y
export function ribbon(g, L, w, y, o = {}) { const n = o.n || Math.ceil(L.len / .8), st = g.p.length / 3, k = g.s.u, q = {};
  for (let i = 0; i <= n; i++) { L.at(o.s0 !== undefined ? o.s0 + (o.s1 - o.s0) * i / n : L.len * i / n * (L.closed ? 1 : .9999), q); const nx = cos(q.ry), nz = -sin(q.ry); for (const s of [1, -1]) g.v(q.x + nx * w / 2 * s + nx * (o.off || 0), y + (o.lift ? q.y : 0), q.z + nz * w / 2 * s + nz * (o.off || 0), 0, 1, 0, (s * w / 2) * k, q.s * k);
  if (i) { const a = st + (i - 1) * 2; g.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } return g; }
// a flat round or many-cornered patch
export function disc(g, x, y, z, r, n = 24, sq = 1, turn = 0) { const st = g.p.length / 3, k = g.s.u; g.v(x, y, z, 0, 1, 0, 0, 0);
  for (let i = 0; i <= n; i++) { const a = -i / n * PI * 2 + turn, R = typeof r === 'function' ? r(a) : r; g.v(x + cos(a) * R, y, z + sin(a) * R * sq, 0, 1, 0, cos(a) * R * k, sin(a) * R * k); if (i) g.i.push(st, st + i, st + i + 1); } return g; }
export const starShape = (r, n = 5, k = .46, t = PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const a = t + i / n * PI, q = i % 2 ? r * k : r; return [cos(a) * q, sin(a) * q]; });
export const moonShape = r => [...Array.from({ length: 13 }, (_, i) => { const a = -2.2 + i / 12 * 4.4; return [-cos(a) * r, sin(a) * r]; }), ...Array.from({ length: 9 }, (_, i) => { const a = 1.75 - i / 8 * 3.5; return [-cos(a) * r * .74 + r * .42, sin(a) * r * .78]; }).slice(1, -1)];
// a domino standing at the pen: a painted slab with a groove across the middle and pips
export function domino(o = {}) {
  const g = new Geo(3), w = 1.15, h = 2.3, d = .36; g.set(paint([1, 1, 1], { r: -.14 })); g.box(d, h, w, .06);
    for (const s of [1, -1]) { g.set(paint([.10, .09, .10], { r: .1 })); g.push(s * d / 2, 0, 0).box(.02, .045, w * .82, .004).pop();
    const SP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 1], [0, -1]] };
    for (const [k, y] of [[o.a || 3, .56], [o.b || 5, -.56]]) for (const [a, b] of SP[k]) { { const st = g.p.length / 3, X = s * (d / 2 + .004); g.v(X, y + b * .30, a * .30, s, 0, 0, 0, 0);
    for (let i = 0; i < 9; i++) { const q = i / 9 * PI * 2; g.v(X, y + b * .30 + sin(q) * .088, a * .30 + cos(q) * .088 * -s, s, 0, 0, 0, 0); g.i.push(st, st + 1 + i, st + 1 + (i + 1) % 9); } } } } return g;
}
// a square toy block with a frame, and a letter or a picture on each side
export function block(size, mark, ink) {
  const g = new Geo(5), s = size, h = s / 2; g.set(wood([1, .93, .82], { u: .5 })); g.box(s, s, s, s * .055);
    for (let i = 0; i < 6; i++) { const [ry, rx] = [[0, 0], [PI / 2, 0], [PI, 0], [-PI / 2, 0], [0, -PI / 2], [0, PI / 2]][i]; g.push(0, 0, 0, ry, rx).push(0, 0, h + .004); g.set(paint([1, 1, 1], { r: 0 })); const a = s * .39, b = s * .345;
    for (const [x, y, w, k] of [[0, (a + b) / 2, a * 2, a - b], [0, -(a + b) / 2, a * 2, a - b], [(a + b) / 2, 0, a - b, b * 2], [-(a + b) / 2, 0, a - b, b * 2]]) g.patch([x - w / 2, y - k / 2, 0], [w, 0, 0], [0, k, 0]);
    if (i % 2 === 0) letters(g, mark, s * .46, s * .045, 1); else if (ink === 1) g.extrude(starShape(s * .25), .01, { back: false, sides: false }); else if (ink === 2) disc2(g, s * .20); else g.extrude([[-s * .2, -s * .18], [s * .2, -s * .18], [0, s * .22]], .01, { back: false, sides: false }); g.pop().pop(); } return g;
}
const disc2 = (g, r) => g.extrude(Array.from({ length: 18 }, (_, i) => [cos(i / 18 * PI * 2) * r, sin(i / 18 * PI * 2) * r]), .01, { back: false, sides: false });
// a cotton reel on end: two wooden rims and a waist of thread
export function reel(g, r, h, c) { g.set(wood([1, .86, .66], { u: .8 })); const t = h * .16; for (const s of [-1, 1]) g.push(0, s * (h / 2 - t / 2), 0).lathe([[.12, -t / 2], [r - .05, -t / 2], [r, -t / 2 + .05], [r, t / 2 - .05], [r - .05, t / 2], [.12, t / 2]], 26, { keep: 1 }).pop(); g.set({ l: 'fabric', c, u: 1.4, r: -.1 });
  g.lathe(Array.from({ length: 15 }, (_, i) => { const u = i / 14; return [r * (.80 + .05 * sin(u * PI)) + (i % 2 ? .018 : 0), -h / 2 + t + (h - 2 * t) * u]; }), 24, { keep: 1 }); g.set({ l: 'plastic', c: [.05, .03, .02], r: .4 }); for (const s of [-1, 1]) g.push(0, s * (h / 2 + .003), 0, 0, s > 0 ? 0 : PI).cyl(.15, .15, .006, 12, 2).pop(); return g; }
// soft cloth ball, a button, a paper lantern
export function lantern(g, r, c, glow) { const n = 15, P = []; for (let i = 0; i <= n; i++) { const a = -1.36 + i / n * 2.72; P.push([cos(a) * r * (i % 2 ? .965 : 1), sin(a) * r * .88]); } g.set({ l: 'card', c, g: glow, u: .5 }); g.lathe(P, 20, { keep: 1 }); g.set(wood([.5, .3, .2]));
  for (const s of [-1, 1]) g.push(0, s * r * .87, 0).cyl(r * .23, r * .23, r * .07, 14).pop(); g.set({ l: 'fabric', c: shade(c, .6) }); g.tube([[0, -r * .9, 0], [0, -r * 1.35, 0]], .03, 5, { keep: 1 }); g.push(0, -r * 1.55, 0).lathe([[.03, .22 * r], [.10 * r, .16 * r], [.07 * r, 0], [.12 * r, -.30 * r], [.001, -.31 * r]], 9, { keep: 1 }).pop(); return g; }
// a solid box you can also stand on: for feet, for the camera and for loose things. y0 is its underside
export function stand(W, x, y0, z, w, h, d, o = {}) { const S = W.space; if (o.body !== false) S.box(x, z, w, d, { y0: o.y0 ?? y0, y1: y0 + h - .1, ry: o.ry || 0, cam: o.cam }); if (o.deck !== false) S.deck(x, z, w, d, y0 + h, { ry: o.ry || 0, kind: o.kind || 'wood' });
  if (o.loose !== false) return W.loose.solid({ x, y: y0 + h / 2, z, size: [w, h, d], ry: o.ry || 0, mat: o.mat }); }
// a ramp from one end to the other: a: [x, y, z] low, b: high. Drawn by the caller; this is what you walk on
export function slope(W, a, b, w, o = {}) { const dx = b[0] - a[0], dz = b[2] - a[2], L = hypot(dx, dz), ry = atan2(-dz, dx), k = (b[1] - a[1]) / L, ux = dx / L, uz = dz / L, mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, t = o.t || .16; W.space.deck(mx, mz, L, w, (x, z) => a[1] + ((x - a[0]) * ux + (z - a[2]) * uz) * k, { ry, kind: o.kind || 'wood' });
  const an = atan2(b[1] - a[1], L), len = hypot(L, b[1] - a[1]); if (o.loose !== false) W.loose.solid({ x: mx + sin(an) * ux * t / 2, y: (a[1] + b[1]) / 2 - cos(an) * t / 2, z: mz + sin(an) * uz * t / 2, size: [len, t, w], ry, rz: an, mat: o.mat }); return { x: mx, y: (a[1] + b[1]) / 2, z: mz, ry, rz: an, len }; }
void curve; void max; void abs;
