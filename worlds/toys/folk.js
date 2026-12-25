// Everybody else who lives here: a patchwork elephant, two tin robots who nod, a frog that hops when it is wound, a music box with a dancer,
// a humming top, a jar of marbles, a box of shapes and a tall shelf of books.
import * as THREE from 'three';
import { Geo, curve, random } from '../../engine/gfx/geo.js';
import { SHELF, RUG } from './plan.js';
import { C, paint, wood, shade, pale, book, stand, disc, starShape, letters } from './parts.js';
const { sin, cos, PI, max, min, abs, hypot, exp, atan2 } = Math;
export const NIGHT = [[-17.6, 42.6], [19.2, 40.6]];
export function folk(W) { night(W); elephant(W); shelf(W); robots(W); frog(W); musicBox(W); top(W); bits(W); }

// ---- the elephant: soft shapes sewn together from old cloth, sitting against the wall with its legs out
function elephant(W) {
  const g = new Geo(71), CL = [[.42, .50, .58], [.50, .57, .62], [.62, .36, .32], [.74, .60, .34], [.36, .50, .46], [.56, .46, .54]], bag = (x, y, z, rx, ry, rz, o = {}) => { // twenty patches, each a little puffed, sewn edge to edge
    g.push(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0); const n = o.sq || 1, M = 6;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const c = CL[(i * 3 + j * 5 + (o.k || 0) + (i * j) % 3 + 6) % 6]; g.set({ l: 'fabric', c, u: .55 });
      g.surf((u, v) => { const a = -(i + u) / 6 * PI * 2, b = ((j + v) / 4 - .5) * PI, p = 1 + .045 * (sin(u * PI) * sin(v * PI)) ** .5 - .012, cb = Math.sign(cos(b)) * abs(cos(b)) ** n; return [cos(a) * cb * rx * p, sin(b) * ry * p, sin(a) * cb * rz * p];
      }, M, M, { both: false, size: [rx, ry * .8], col: (u, v) => { const e = min(u, 1 - u, v, 1 - v) * M < .5 ? .62 : 1; return [c[0] * e, c[1] * e, c[2] * e, 1]; } }); } g.pop(); };
  g.push(27.4, 0, 33.2, -2.32); bag(0, 4.6, -.6, 3.9, 4.6, 3.5, { sq: .8 }); bag(0, 10.4, .5, 2.9, 2.7, 2.6, { k: 2 });
    for (const s of [-1, 1]) { bag(s * 2.6, 1.35, 3.2, 1.35, 1.35, 3.1, { k: s + 2, sq: .7, ry: s * .28 }); bag(s * 3.5, 4.9, 1.5, 1.05, 2.5, 1.05, { k: s + 4, rz: s * .35, rx: -.75 }); g.set({ l: 'fabric', c: [.80, .68, .58], u: .7 }); g.push(s * 3.42, 1.35, 6.05, s * .28).push(0, 0, 0, 0, PI / 2).cyl(1.02, .92, .16, 20).pop().pop();
    g.push(s * 2.3, 10.9, .2, s * -.35, 0, s * -.14); g.set({ l: 'fabric', c: CL[s > 0 ? 0 : 4], u: .55 }); g.surf((u, v) => { const a = (u - .5) * 2.7, r = v * 3.5 * (1 + .12 * cos(a * 2)); return [s * (cos(a) * r * .92), sin(a) * r * 1.02, -.5 * v * v + .22 * sin(a * 5) * v]; }, 18, 8, { thick: .28, size: [7, 3.5] });
    g.set({ l: 'fabric', c: [.84, .60, .56], u: .7 }); g.surf((u, v) => { const a = (u - .5) * 2.3, r = .4 + v * 2.4; return [s * (cos(a) * r * .92), sin(a) * r * 1.02, -.5 * (r / 3.5) ** 2 + .05 + .16 * sin(a * 5) * v]; }, 14, 5, { both: false });
    g.surf((u, v) => { const a = (.5 - u) * 2.3, r = .4 + v * 2.4; return [s * (cos(a) * r * .92), sin(a) * r * 1.02, -.5 * (r / 3.5) ** 2 + .05 + .16 * sin(a * 5) * v]; }, 14, 5, { both: false }); g.pop(); }
  g.set({ l: 'fabric', c: CL[1], u: .5 }); g.tube(curve([[0, 9.9, 2.6], [0, 9.0, 4.3], [0, 7.4, 5.0], [.2, 5.8, 4.9], [.7, 4.8, 5.6], [1.0, 4.9, 6.5]], 24), t => .98 - .52 * t, 16, { keep: 1, ur: 3 }); g.set({ l: 'fabric', c: [.24, .22, .28], u: 1 });
    for (let i = 1; i < 9; i++) { const t = i / 9.5; void t; } for (const s of [-1, 1]) { g.set(paint(C.ink, { r: -.3 })); g.push(s * 1.25, 11.0, 2.78, s * .42, PI / 2 - .15).cyl(.40, .36, .14, 18).pop(); g.set(paint([1, 1, 1])); g.push(s * 1.25 + .12, 11.14, 2.93).sphere(.07, 7, 5).pop(); g.set({ l: 'fabric', c: [.16, .14, .18], u: 1 });
    g.tube(curve([[s * .8, 11.75, 2.62], [s * 1.3, 11.95, 2.55], [s * 1.75, 11.75, 2.35]], 8), .06, 5, { keep: 1 }); g.set({ l: 'fabric', c: [.86, .84, .76], u: .8 }); g.push(s * 1.05, 9.2, 2.7, s * .2, 1.1).lathe([[.26, 0], [.24, .5], [.10, 1.0], [.001, 1.08]], 12, { keep: 1 }).pop(); }
  g.set({ l: 'knit', c: [.70, .16, .10], u: .8 }); g.tube(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * PI * 2; return [sin(a) * 2.5, 8.2 + .2 * sin(a * 2), cos(a) * 2.2 + .1]; }), .5, 9, { keep: 1 }); g.pop(); W.add(g, { cells: [0, 0], bump: 1.3 }); const S = W.space; S.post(27.4, 33.2, 3.8, { y0: 0, y1: 11, cam: true });
    for (const s of [-1, 1]) { const a = -2.32, x = 27.4 + cos(a) * s * 3.0 + sin(a) * 4, z = 33.2 - sin(a) * s * 3.0 + cos(a) * 4; S.post(x, z, 1.5, { y0: 0, y1: 2.3 }); S.deck(x, z, 2.2, 3.6, 2.5, { ry: a, kind: 'grass' }); W.loose.solid({ x, y: 1.25, z, size: [2.4, 2.5, 5], ry: a, mat: 'wool' });
    } W.loose.solid({ x: 27.4, y: 4.5, z: 33.2, size: [6.6, 9, 6], ry: -2.32, mat: 'wool' });
}
// ---- two mushroom night lights that keep the south wall company
function night(W) { const g = new Geo(70); NIGHT.forEach(([x, z], i) => { const c = [[1, .50, .30], [1, .74, .40]][i]; g.push(x, 0, z, i * 2); g.set({ l: 'plastic', c: [.92, .86, .74], g: .35, r: -.05 }); g.lathe([[1.25, 0], [1.3, .12], [.85, .35], [.62, 1.1], [.70, 2.2]], 22, { keep: 1 }); g.set({ l: 'plastic', c, g: 1.5, r: -.2 });
  g.push(0, 2.0, 0).lathe([[.5, .0], [1.7, -.18], [2.05, .1], [1.95, .75], [1.40, 1.45], [.6, 1.85], [.001, 1.92]], 28, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [1, .92, .78], g: 1.2, r: -.2 });
  for (let k = 0; k < 9; k++) { const a = k * 2.4, b = .35 + (k % 3) * .38, r = 1.98; g.push(sin(a) * cos(b) * r * .98, 2.35 + sin(b) * 1.52, cos(a) * cos(b) * r * .98, a, PI / 2 - b * .9).push(0, 0, 0, 0, 0, 0, [1, .25, 1]).sphere(.30 - .05 * (k % 3), 10, 6).pop().pop(); } g.pop(); W.space.post(x, z, 1.5, { y0: 0, y1: 3.8 });
  W.loose.solid({ x, y: 1.6, z, size: [2.2, 3.2, 2.2] }); }); W.add(g, { cells: [20, 0] }); }
// ---- the shelf: a tall case along the west wall with too many books in it
function shelf(W) {
  const H = SHELF, g = new Geo(72), rn = random(19), d = H.z1 - H.z0, w = H.x1 - H.x0, cx = (H.x0 + H.x1) / 2, cz = (H.z0 + H.z1) / 2, oak = wood([.70, .46, .28], { u: .16, r: -.10 }), Y = [.8, 10.6, 19.4, 27.4, 34]; g.set(oak); for (const z of [H.z0 + .4, cz, H.z1 - .4]) g.push(cx, 17, z).box(w, 34, .8, .1, 40).pop();
    Y.forEach((y, i) => g.push(cx, y - .35, cz).box(w + (i === 4 ? .8 : .1), .7, d + (i === 4 ? .8 : 0), .12, 40).pop()); g.set(paint([.20, .28, .30])); g.push(H.x0 + .15, 17, cz).box(.2, 34, d - .4, .02, 40).pop(); g.set(oak); g.push(H.x1 - .3, .25, cz).box(.6, .9, d, .1, 40).pop();
  const COL = [C.red, C.teal, C.mustard, C.blue, C.coral, C.green, C.plum, C.rose, C.sky, C.brown, C.mint, C.cream];
    for (let s = 0; s < 4; s++) for (const [a, b] of [[H.z0 + .9, cz - .5], [cz + .5, H.z1 - .9]]) { if (s === 0) continue; const hh = Y[s + 1] - Y[s] - .8; let z = a;
    while (z < b - .9) { const t = rn(.7, 1.5), h = hh * rn(.68, .95), dep = rn(4.0, 5.2), c = COL[Math.floor(rn(0, 12))]; if (z + t > b) break; if (rn() < .06) { z += rn(1, 2.4); continue; } const lean = rn() < .08 ? .12 : 0; g.set({ l: 'fabric', c: shade(c, rn(.8, 1.1)), u: .5, r: -.22 });
    g.push(H.x1 - .5 - dep / 2, Y[s] + h / 2, z + t / 2 + lean * 2, 0, lean).box(dep, h, t - .06, .10, 40).pop(); g.set({ l: 'fabric', c: pale(c, .72), u: .6, r: -.3 }); if (!lean) for (const q of [.16, .84]) g.push(H.x1 - .5, Y[s] + h * q, z + t / 2).box(.03, .16, t - .10, .005).pop(); z += t; } }
  // the open bottom: a jar of marbles, a cork, a tin
  g.push(H.x1 - 2.6, Y[0], H.z0 + 4.6); g.set({ l: 'plastic', c: [.50, .62, .64], r: -.37, a: .85 }); g.lathe([[.001, .05], [2.1, .05], [2.3, .3], [2.3, 1.0]], 28, { keep: 1 }); g.lathe([[2.2, 4.9], [1.7, 5.5], [1.7, 6.0], [1.82, 6.05], [1.82, 6.3], [1.6, 6.3], [1.6, 5.5], [2.0, 4.8]], 28, { keep: 1 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; g.push(0, 0, 0, a).box(.0001, .0001, .0001).pop(); } const M = [C.sky, C.coral, C.mint, C.yellow, C.rose, C.teal, C.blue, C.red];
    for (let l = 0; l < 6; l++) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + l * .7, r = i < 6 ? 1.72 : .7; const c = M[(i * 3 + l * 5) % 8]; g.set({ l: 'plastic', c: pale(c, .1), r: -.36, g: .02 }); g.push(sin(a) * r, .55 + l * .66, cos(a) * r).sphere(.44, 10, 7).pop(); } g.pop();
    W.space.post(H.x1 - 2.6, H.z0 + 4.6, 2.3, { y0: 0, y1: 7, cam: true });
  g.push(H.x1 - 2.6, Y[0], H.z0 + 9.4, .3); g.set(paint(C.coral, { r: -.1 })); g.cyl(1.7, 1.7, 4.2, 26); g.set(paint(C.cream)); g.push(0, 1.2, 0).cyl(1.72, 1.72, 1.8, 26, 0).pop(); g.set(paint(C.ink)); g.push(0, 2.1, 1.74); letters(g, 'BUTTONS', .56, .05); g.pop(); g.pop();
    for (let i = 0; i < 5; i++) { g.push(H.x1 - 2.8, Y[0] + i * 1.22, cz + 5.2 + (i % 2) * .2, PI / 2 + (i % 3 - 1) * .06); book(g, 5.0 - i * .3, 1.2, 6.6 - i * .35, COL[(i * 5 + 1) % 12], {}); g.pop(); } W.add(g, { cells: [0, 14] }); const S = W.space; S.box(cx, cz, w, d, { y0: 0, y1: 34 }); W.loose.solid({ x: cx, y: 17, z: cz, size: [w, 34, d] });
}
// ---- robots of printed tin. Their heads are separate, to nod when you come by
function robots(W) {
  W.robots = [[18.6, -13.8, -.3, C.sky, C.coral], [22.4, 13.6, -1.9, C.mint, C.mustard]].map(([x, z, ry, c, d]) => {
    const g = new Geo(73), tin = (c, o = {}) => ({ l: 'plastic', c, u: .6, r: -.16, m: .28, ...o }); g.push(x, 0, z, ry); g.set(tin(shade(c, .7))); for (const s of [-1, 1]) { g.push(s * .55, .28, .12).box(.78, .56, 1.2, .1).pop(); g.push(s * .55, .55, 0).cyl(.24, .24, .9, 12).pop(); } g.set(tin(c)); g.push(0, 2.3, 0).box(2.2, 1.9, 1.4, .16).pop();
      g.set(tin(d)); g.push(0, 2.45, .71).box(1.4, 1.0, .06, .03).pop(); g.set({ l: 'plastic', c: C.brass, m: .8, r: -.2 }); g.push(0, 2.5, .76, 0, PI / 2).cyl(.34, .34, .05, 18).pop();
      for (let i = 0; i < 3; i++) { g.set({ l: 'plastic', c: [C.red, C.yellow, C.mint][i], g: .25, r: -.3 }); g.push(-.42 + i * .42, 2.0, .76).sphere(.10, 9, 7).pop(); } for (const s of [-1, 1]) { g.set({ l: 'plastic', c: C.steel, m: .8 }); g.push(s * 1.2, 2.9, 0).sphere(.24, 12, 9).pop(); g.set(tin(shade(c, .8)));
      g.tube([[s * 1.24, 2.8, 0], [s * 1.42, 2.1, .2], [s * 1.42, 1.6, .7]], .16, 9, { keep: 1 }); g.set(tin(d)); for (const k of [-.14, .14]) g.push(s * 1.42 + k, 1.55, .9, 0, .3).box(.10, .22, .42, .03).pop(); } g.set({ l: 'plastic', c: C.brass, m: .8 }); g.push(0, 2.4, -.72, 0, -PI / 2).cyl(.10, .10, .5, 8).pop();
      for (const s of [-1, 1]) g.push(s * .28, 2.4, -1.26, PI / 2).tube(Array.from({ length: 13 }, (_, i) => [0, sin(i / 12 * PI * 2) * .24, cos(i / 12 * PI * 2) * .24]), .06, 5, { keep: 1 }).pop(); g.pop(); W.add(g);
    const h = new Geo(74); h.set(tin(c)); h.push(0, .62, 0).box(1.5, 1.15, 1.15, .14).pop(); h.set({ l: 'plastic', c: C.steel, m: .8 }); h.push(0, -.10, 0).cyl(.3, .3, .2, 12).pop(); h.set(tin(d)); h.push(0, .26, .58).box(.9, .22, .05, .02).pop(); h.set(paint(C.ink)); for (let i = 0; i < 4; i++) h.push(-.3 + i * .2, .26, .615).box(.03, .2, .02, .004).pop();
      for (const s of [-1, 1]) { h.set({ l: 'plastic', c: C.brass, m: .8 }); h.push(s * .34, .76, .56, 0, PI / 2).cyl(.23, .23, .08, 16).pop(); h.set({ l: 'plastic', c: [1, .86, .5], g: 1.8 }); h.push(s * .34, .76, .62, 0, PI / 2).cyl(.16, .15, .04, 14).pop(); h.set(tin(d)); h.push(s * .80, .62, 0, 0, 0, PI / 2).cyl(.2, .2, .14, 12).pop();
      } h.set({ l: 'plastic', c: C.steel, m: .8 }); h.push(0, 1.18, 0).cyl(.04, .03, .5, 7).pop(); h.set({ l: 'plastic', c: C.red, g: .5, r: -.3 }); h.push(0, 1.72, 0).sphere(.12, 10, 8).pop(); const m = W.add(h, { actor: true }); m.position.set(x, 3.32, z); m.rotation.y = ry; W.space.box(x, z, 2.6, 1.8, { ry, y0: 0, y1: 4.6 });
      W.loose.solid({ x, y: 2, z, size: [2.4, 4, 1.5], ry }); return { m, x, z, ry, t: 0 }; });
}
// ---- the frog: tin, green, with a key
function frog(W) {
  const g = new Geo(75), gr = { l: 'plastic', c: [.20, .52, .16], u: .8, r: -.18, m: .15 }; g.set(gr); g.push(0, .55, 0, 0, -.22).push(0, 0, 0, 0, 0, 0, [.86, .62, 1.15]).sphere(.95, 22, 16).pop().pop(); g.set({ ...gr, c: [.84, .82, .50] }); g.push(0, .40, .10, 0, -.22).push(0, 0, 0, 0, 0, 0, [.80, .46, 1.10]).sphere(.95, 20, 12).pop().pop();
    for (const s of [-1, 1]) { g.set(gr); g.push(s * .42, 1.12, .62).sphere(.27, 14, 10).pop(); g.set(paint([1, .94, .60], { r: -.25 })); g.push(s * .48, 1.18, .78).sphere(.18, 12, 9).pop(); g.set(paint(C.ink)); g.push(s * .50, 1.19, .92).sphere(.085, 9, 7).pop(); g.set(gr);
    g.tube(curve([[s * .7, .45, -.5], [s * 1.15, .50, -.15], [s * .95, .14, -.75], [s * 1.2, .08, -.2]], 14), .17, 8, { keep: 1 }); g.push(s * 1.2, .07, .05).box(.42, .1, .7, .05).pop(); g.tube([[s * .55, .4, .6], [s * .75, .1, .95]], .13, 8, { keep: 1 }); g.push(s * .78, .06, 1.05).box(.34, .1, .4, .04).pop(); g.set(paint(C.yellow));
    g.push(s * .3, 1.02, -.3).sphere(.14, 9, 6, .3).pop(); } g.set(paint([.40, .10, .08])); g.tube(curve([[-.52, .66, .82], [0, .56, 1.08], [.52, .66, .82]], 10), .03, 5, { keep: 1 }); const m = W.add(g, { actor: true }), k = new Geo(76); k.set({ l: 'plastic', c: C.brass, m: .8, r: -.2 }); k.push(0, 0, 0, 0, -PI / 2).cyl(.06, .06, .55, 8).pop();
    for (const s of [-1, 1]) k.push(s * .21, 0, -.60).tube(Array.from({ length: 13 }, (_, i) => [sin(i / 12 * PI * 2) * .19, cos(i / 12 * PI * 2) * .19, 0]), .055, 5, { keep: 1 }).pop(); const key = W.add(k, { actor: true, parent: m }); key.position.set(0, .80, -.92);
    const f = W.frog = { m, key, x: 16.8, z: -8.4, ry: 2.4, y: RUG.y, wound: 0, hop: 0, hx: 16.8, hz: -8.4, home: [16.8, -8.4], h: 0 }; f.solid = W.space.mover({ get x() { return f.x; }, get z() { return f.z; }, r: .95, get y0() { return f.y - .1; }, get y1() { return f.y + 1.2; } });
    f.body = W.loose.mover({ x: f.x, y: f.y + .6, z: f.z, size: [1.7, 1.2, 1.9], mat: 'paint' }); f.body.ghost = true;
}
// ---- the music box: a lidded chest with a mirror, a brass drum and a dancer on a spring
function musicBox(W) {
  const x = 9.8, z = 21.9, ry = 2.9, y = RUG.y, g = new Geo(77); g.push(x, y, z, ry); g.set(paint(C.plum, { r: -.16 })); g.push(0, .9, 0).box(4.4, 1.8, 3.2, .14).pop(); g.set({ l: 'plastic', c: C.brass, m: .7, r: -.15 }); for (const s of [-1, 1]) for (const k of [-1, 1]) g.push(s * 2.1, .9, k * 1.5).box(.34, 1.84, .34, .06).pop();
    for (let i = 0; i < 5; i++) g.push(-1.4 + i * .7, .95, 1.62).extrude(starShape(.22), .03, { back: false }).pop(); g.set({ l: 'fabric', c: C.rose, u: .8 }); g.push(0, 1.80, 0).box(4.0, .06, 2.8, .02).pop(); g.set({ l: 'plastic', c: C.brass, m: .8, r: -.2 }); g.push(0, 1.8, .2).lathe([[.001, .06], [.9, .06], [.9, 0]].reverse(), 24, { keep: 1 }).pop();
    g.push(0, 1.8, -1.5, 0, -.42); g.set(paint(C.plum, { r: -.16 })); g.push(0, 1.5, -.1).box(4.4, 3.0, .24, .1).pop(); g.set({ l: 'plastic', c: [.70, .76, .80], m: .9, r: -.36 }); g.push(0, 1.5, .03).box(3.7, 2.4, .03, .01).pop(); g.pop(); g.pop(); W.add(g); stand(W, x, y, z, 4.4, 1.8, 3.2, { ry });
  const d = new Geo(78); d.set(paint([.92, .88, .82], { r: -.1 })); d.lathe([[.001, .5], [.62, .42], [.70, .46], [.30, .72], [.17, .95], [.22, 1.25], [.10, 1.36], [.001, 1.38]], 22, { keep: 1 }); d.set({ l: 'plastic', c: C.brass, m: .7 }); d.cyl(.05, .05, .5, 8); d.set(paint(C.coral, { r: -.1 }));
    d.lathe([[.63, .425], [.72, .45], [.70, .48]], 22, { keep: 1 }); d.set(wood([1, .84, .68], { u: .8 })); d.push(0, 1.58, 0).sphere(.20, 14, 10).pop(); d.set(paint([.18, .08, .05])); d.push(0, 1.62, -.03).sphere(.205, 14, 9, .95).pop(); d.push(0, 1.84, -.04).sphere(.09, 9, 7).pop(); d.set(wood([1, .84, .68], { u: .8 }));
    for (const s of [-1, 1]) d.tube(curve([[s * .20, 1.22, 0], [s * .46, 1.42, .08], [s * .34, 1.82, .04], [s * .08, 2.06, 0]], 12), .045, 6, { keep: 1 }); const m = W.add(d, { actor: true }); m.position.set(x + sin(ry) * .2, y + 1.86, z + cos(ry) * .2); const c = new Geo(79); c.set({ l: 'plastic', c: C.brass, m: .8 });
    c.push(0, 0, 0, 0, 0, -PI / 2).cyl(.08, .08, .5, 8).pop(); c.push(.5, 0, 0).box(.10, .9, .16, .03).pop(); c.push(.6, -.38, 0, 0, 0, -PI / 2).cyl(.12, .12, .4, 10).pop(); const crank = W.add(c, { actor: true }); crank.position.set(x + cos(ry) * 2.2, y + .95, z - sin(ry) * 2.2); crank.rotation.y = ry;
    W.box = { m, crank, x, z, y, t: 0, at: [x + cos(ry) * 3.2, z - sin(ry) * 3.2] };
}
// ---- a humming top, painted in rings. Press it and it stands up and sings
function top(W) {
  const g = new Geo(80); g.set(paint([1, 1, 1], { r: -.2 })); g.lathe([[.001, 0], [.06, .06], [.10, .22], [.75, .70], [1.25, 1.10], [1.32, 1.28], [1.22, 1.46], [.60, 1.80], [.16, 1.95], [.10, 2.6], [.16, 2.66], [.16, 2.80], [.001, 2.86]], 32,
    { keep: 1, col: (u, v, i, j) => j < 3 ? [...C.brass, 1] : j < 5 ? [...(i % 8 < 4 ? C.coral : C.cream), 1] : j < 7 ? [...C.teal, 1] : j < 9 ? [...(i % 8 < 4 ? C.mustard : C.cream), 1] : [...C.red, 1] }); const m = W.add(g, { actor: true }); W.top = { m, x: 12.6, z: -8.8, y: RUG.y, spin: 0, a: 0, th: 1.12 };
    W.space.post(12.6, -8.8, 1.1, { y0: 0, y1: 1.6 });
}
// ---- a box of shapes, crayons, a dropped sock clip and draughts
function bits(W) {
  const g = new Geo(81), y = RUG.y; g.push(9.8, y, -6.2, .35); g.set(wood([1, .82, .58], { u: .35 })); for (const [a, b, w, d] of [[0, 1.6, 3.6, .22], [0, -1.6, 3.6, .22], [1.7, 0, .22, 3.0], [-1.7, 0, .22, 3.0]]) g.push(a, 1.3, b).box(w, 2.6, d, .06).pop(); g.set(paint(C.sky, { r: -.05 })); g.push(0, 2.68, 0).box(3.8, .2, 3.6, .06).pop();
    g.set({ l: 'plastic', c: [.03, .03, .04], r: .5 }); disc(g, -.9, 2.786, -.8, .52, 20); g.push(.85, 2.786, -.8).box(.95, .002, .95, 0).pop(); g.push(-.85, 2.79, .8, 0, -PI / 2).extrude(starShape(.62), .001, { back: false, sides: false }).pop();
    g.push(.85, 2.79, .8, 0, -PI / 2).extrude([[-.55, -.45], [.55, -.45], [0, .5]], .001, { back: false, sides: false }).pop(); g.set(paint(C.coral)); for (const s of [-1, 1]) g.push(0, 1.3, s * 1.72, s > 0 ? 0 : PI).extrude(starShape(.55), .04, { back: false }).pop(); g.pop(); stand(W, 9.8, y, -6.2, 3.8, 2.8, 3.6, { ry: .35 });
  // crayons spilled by the pond, too short to be worth carrying
  [[-2.6, 7.8, .4, C.red], [-1.9, 6.6, 1.3, C.yellow], [-3.6, 6.2, 2.4, C.sky]].forEach(([x, z, r, c]) => { g.push(x, y + .17, z, r, 0, PI / 2); g.set({ l: 'card', c, u: .8 }); g.push(0, -.9, 0).cyl(.18, .18, 1.8, 12).pop(); g.set({ l: 'plastic', c: shade(c, .8), r: .2 });
    g.push(0, .9, 0).lathe([[.16, 0], [.15, .1], [.05, .42], [.001, .43]], 12, { keep: 1 }).pop(); g.set({ l: 'card', c: C.cream, u: .8 }); for (const q of [-.6, .55]) g.push(0, q, 0).cyl(.186, .186, .08, 12, 0).pop(); g.pop(); }); W.add(g);
}

// ---- every frame
export function moveFolk(W, dt) {
  const t = W.t, near = (x, z) => { const me = W.nearest(x, z); return hypot(x - me.x, z - me.z); }; for (const r of W.robots) { const me = W.nearest(r.x, r.z), d = near(r.x, r.z); r.t += ((d < 7 ? 1 : 0) - r.t) * min(1, dt * 2); const to = atan2(me.x - r.x, me.z - r.z) - r.ry, w = atan2(sin(to), cos(to)); r.m.rotation.set(.14 * max(0, sin(t * 3.1 + r.x)) * r.t, r.ry + max(-.9, min(.9, w)) * r.t, 0, 'YXZ');
    if (r.t > .5 && !r.hi) { r.hi = true; W.sound.play('tick', { x: r.x, y: 3, z: r.z }); W.sound.play('beep', { x: r.x, y: 3, z: r.z, f: 520, k: .4 }); } if (d > 12) r.hi = false; }
  // the frog works its spring down, one hop at a time
  const f = W.frog; if (f.wound > 0) { f.hop += dt * 1.55; f.key.rotation.z -= dt * 5;
    if (f.hop >= 1) { f.hop = 0; f.wound--; f.hx = f.x; f.hz = f.z; if (f.wound > 0) { const out = hypot(f.x - f.home[0], f.z - f.home[1]); f.ry = out > 3.5 ? atan2(f.home[0] - f.x, f.home[1] - f.z) + (Math.random() - .5) : f.ry + (Math.random() - .5) * 1.5; W.sound.play('boing', { x: f.x, y: 1, z: f.z, k: .8 });
    } else W.sound.play('tick', { x: f.x, y: 1, z: f.z }); } } const h = f.wound > 0 ? f.hop : 0, up = h < .12 ? 0 : min(1, (h - .12) / .55), arc = up > 0 && up < 1 ? sin(up * PI) : 0;
    if (f.wound > 0) { const nx = f.hx + sin(f.ry) * 2.1 * up, nz = f.hz + cos(f.ry) * 2.1 * up; f.x = nx; f.z = nz; if (up >= 1 && f.was < 1) { W.sound.play('knock', { x: f.x, y: .5, z: f.z, f: 900, k: .5 }); W.puff(f.x, f.y + .1, f.z, .2, .5, [.5, .45, .4], .2, .5); } } f.was = up; f.y = W.ground(f.x, f.z) + arc * 1.5;
    const sq = h > 0 && h < .12 ? 1 - .28 * sin(h / .12 * PI) : up > .92 && h < .75 ? .90 : 1; f.m.position.set(f.x, f.y, f.z); f.m.rotation.set(arc * -.45 * cos(up * PI), f.ry, 0, 'YXZ'); f.m.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); const b = f.body; b.x = f.x; b.y = f.y + .6; b.z = f.z;
    if (f.wound > 0) { b.turn(0, f.ry, 0); b.vx = sin(f.ry) * (arc > 0 ? 5.9 : 0); b.vz = cos(f.ry) * (arc > 0 ? 5.9 : 0); b.asleep = false; } else { b.vx = b.vz = 0; b.asleep = true; }
  // the dancer turns when somebody is there, or the crank was turned
  const m = W.box; m.t = max(0, m.t - dt); const go = m.t > 0 ? 1 : near(m.x, m.z) < 6 ? .45 : 0; m.v = (m.v || 0) + (go - (m.v || 0)) * min(1, dt * 1.5); m.m.rotation.y += dt * 2.4 * m.v; if (m.t > 0) m.crank.rotation.set(-t * 3, 2.9, 0, 'YXZ');
  // the top: up, humming, then round and round lower until it lies down
  const p = W.top; if (p.spin > 0) { p.spin = max(0, p.spin - dt * .085); } const s = p.spin, th = s > .35 ? .05 + .03 * sin(t * 2) : s > 0 ? .05 + (1 - s / .35) ** 2 * 1.07 : 1.12; p.th += (th - p.th) * min(1, dt * (s > 0 ? 6 : 10)); p.a += dt * (s > 0 ? 1.2 + 5 * (1 - s) : 0); p.r = (p.r || 0) + dt * 26 * min(1, s * 2); p.m.rotation.set(0, 0, 0);
    p.m.quaternion.setFromEuler(E1.set(p.th, p.a, 0, 'YXZ')).multiply(Q1.setFromAxisAngle(UP, p.r)); p.m.position.set(p.x, p.y + (p.th > .5 ? .10 + .55 * sin(p.th) * (p.th - .5) : 0), p.z); W.sound.rate('hum', min(1, s * 1.6) * .8, s);
}
const E1 = new THREE.Euler(), Q1 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0); void exp; void abs;
