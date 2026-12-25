// The dolls' house: four lit rooms with the front open, a stair up the back, and somebody's furniture made of whatever was lying about.
import { Geo, curve } from '../../engine/gfx/geo.js';
import { HOUSE } from './plan.js';
import { C, paint, wood, shade, pale, stand, slope, starShape, disc, letters } from './parts.js';
const { sin, cos, PI, max, min, abs } = Math;
export function house(W) {
  const H = HOUSE, S = W.space, g = new Geo(41), xb = 38.7, cx = (H.x0 + xb) / 2, dx = xb - H.x0, cz = (H.z0 + H.z1) / 2, dz = H.z1 - H.z0, out = [.86, .62, .50], trim = [.90, .85, .74], T = .36;
  // floors and walls. Rooms: north and south of a middle wall
  const floor = (y, x0, x1, z0, z1, c) => { g.set({ l: 'oak', c, u: .32 }); const n = Math.round((x1 - x0) / .8); for (let i = 0; i < n; i++) { const w = (x1 - x0) / n; g.push(x0 + w * (i + .5), y - .10, (z0 + z1) / 2, PI / 2).box(z1 - z0, .2, w - .02, .02, 40).pop(); } g.set(paint(trim));
    g.push((x0 + x1) / 2, y - .32, (z0 + z1) / 2).box(x1 - x0, .26, z1 - z0, .02, 40).pop(); };
  floor(H.g, H.x0, xb, H.z0, H.z1, [.86, .66, .5]); floor(H.f1, H.x0, 36.3, cz, H.z1, [.9, .74, .58]); floor(H.f1, H.x0, xb, H.z0, cz, [.9, .74, .58]); g.set(paint(trim)); g.push(cx, H.f2 - .2, cz).box(dx, .4, dz, .05, 40).pop(); g.push(H.x0 - .15, H.g / 2, cz).box(.5, H.g + .06, dz + .8, .06, 40).pop();
  stand(W, cx, 0, cz, dx, H.g, dz, { body: false }); S.deck((H.x0 + 36.3) / 2, (cz + H.z1) / 2, 36.3 - H.x0, H.z1 - cz, H.f1); S.deck(cx, (H.z0 + cz) / 2, dx, cz - H.z0, H.f1); S.deck(cx, cz, dx, dz, H.f2); W.loose.solid({ x: cx, y: H.f1 - .25, z: (H.z0 + cz) / 2, size: [dx, .5, cz - H.z0] });
    W.loose.solid({ x: (H.x0 + 36.3) / 2, y: H.f1 - .25, z: (cz + H.z1) / 2, size: [36.3 - H.x0, .5, H.z1 - cz] });
  S.box(cx, (H.z0 + cz) / 2, dx, cz - H.z0, { y0: H.f1 - .5, y1: H.f1 - .15 }); S.box((H.x0 + 36.3) / 2, (cz + H.z1) / 2, 36.3 - H.x0, H.z1 - cz, { y0: H.f1 - .5, y1: H.f1 - .15 }); S.box(cx, cz, dx, dz, { y0: H.f2 - .4, y1: H.f2 + 2 });
  const wall = (z, y0, y1, holes, cs) => { let x = H.x0; const seg = (a, b, c, d) => { if (b - a < .05) return; g.set(paint(out, { u: .3, r: .06 })); g.push((a + b) / 2, (c + d) / 2, z).box(b - a, d - c, T, .03, 40).pop(); }; for (const [a, b, c, d] of [...holes, [xb, xb, y0, y1]]) { seg(x, a, y0, y1); seg(a, b, y0, c); seg(a, b, d, y1); x = b; } void cs; };
  const win = [[32.2, 35.6]], W4 = (y) => win.map(([a, b]) => [a, b, y + 1.6, y + 3.8]);
    for (const z of [H.z0 + T / 2, H.z1 - T / 2]) { wall(z, H.g, H.f1, W4(H.g)); wall(z, H.f1, H.f2, W4(H.f1)); S.box(cx, z, dx, T, { y0: 0, y1: H.f2 }); W.loose.solid({ x: cx, y: H.f2 / 2, z, size: [dx, H.f2, T] });
    for (const y of [H.g, H.f1]) { g.set(paint(trim)); const a = 32.2, b = 35.6, c = y + 1.6, d = y + 3.8, zz = z;
    for (const [x, yy, w, h] of [[(a + b) / 2, c - .1, b - a + .7, .3], [(a + b) / 2, d + .1, b - a + .7, .3], [a, (c + d) / 2, .3, d - c + .3], [b, (c + d) / 2, .3, d - c + .3], [(a + b) / 2, (c + d) / 2, .14, d - c], [(a + b) / 2, (c + d) / 2, b - a, .14]]) g.push(x, yy, zz).box(w, h, T + .16, .04).pop(); } }
  wall(cz, H.g, H.f1, [[31.4, 34.2, H.g, H.g + 3.6]]); wall(cz, H.f1, H.f2, [[31.4, 34.2, H.f1, H.f1 + 3.6]]); for (const [a, b] of [[H.x0, 31.4], [34.2, xb]]) { S.box((a + b) / 2, cz, b - a, T, { y0: 0, y1: H.f2 }); W.loose.solid({ x: (a + b) / 2, y: H.f2 / 2, z: cz, size: [b - a, H.f2, T] }); }
  g.set(paint(out, { u: .3, r: .06 })); g.push(xb + .15, H.f2 / 2, cz).box(T, H.f2, dz, .04, 40).pop(); S.box(xb + .3, cz, .6, dz, { y0: 0, y1: 18 });
  // papered insides
  const paper = (z0, z1, y0, y1, c, d) => { const x = xb - .04; g.set({ l: 'card', c, u: .4 }); g.patch([x, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0]); g.patch([H.x0 + .3, y0, z0 + .001], [xb - H.x0 - .3, 0, 0], [0, 0, 0]);
    for (let z = z0 + .5; z < z1; z += .9) { g.set({ l: 'card', c: d, u: .4 }); g.patch([x - .012, y0, z - .12], [0, 0, .24], [0, y1 - y0, 0]); } g.set(paint(trim)); g.push(x - .06, y0 + .25, (z0 + z1) / 2).box(.12, .5, z1 - z0, .02).pop(); }; const zn = [H.z0 + T, cz - T / 2], zs = [cz + T / 2, H.z1 - T];
    paper(...zn, H.g, H.f1 - .45, [.62, .26, .22], [.74, .40, .30]); paper(...zs, H.g, H.f1 - .45, [.72, .62, .34], [.84, .76, .50]); paper(...zn, H.f1, H.f2 - .4, [.24, .34, .52], [.36, .46, .62]); paper(...zs, H.f1, H.f2 - .4, [.34, .56, .50], [.48, .68, .60]);
  // roof: rows of round tiles, a chimney, a gable with a star at each end
  const ry0 = H.f2 + .1, rh = H.roof - ry0, hw = dx / 2 + .9; for (const s of [-1, 1]) for (let r = 0; r < 9; r++) { const t = r / 9, a = Math.atan2(rh, hw), n = 15;
    for (let i = 0; i < n; i++) { const z = H.z0 - .6 + (dz + 1.2) * (i + .5 + (r % 2 ? .0 : .5) * .999) / n; if (z > H.z1 + .7) continue; const k = .82 + .25 * abs(sin(i * 7.3 + r * 3.1)); g.set(paint([.20 * k, .30 * k, .36 * k], { r: .05 })); g.push(cx + s * hw * (1 - t), ry0 + rh * t, z, s > 0 ? PI / 2 : -PI / 2, -(PI / 2 - a) - .06);
    g.extrude([[-.56, .1], [-.42, -.28], [0, -.46], [.42, -.28], [.56, .1], [.56, 1.05], [-.56, 1.05]], .10, { back: false }); g.pop(); } }
  g.set(paint(trim)); g.push(cx, H.roof + .02, cz).box(.7, .4, dz + 1.6, .16, 40).pop();
    for (const z of [H.z0 + .1, H.z1 - .3]) { g.set(paint(out, { u: .3, r: .06 })); g.push(cx, H.f2, z).extrude([[-dx / 2, 0], [dx / 2, 0], [0, rh - .5]], .25).pop(); g.set(paint(C.mustard)); g.push(cx, H.f2 + 2.2, z + (z > 0 ? .28 : -.05)).extrude(starShape(.9), .06).pop(); } g.set(paint([.62, .24, .16], { r: .1 }));
    g.push(cx + 2.6, H.roof - 1.6, cz + 3.6).box(1.7, 4.4, 1.7, .08).pop(); g.set(paint(trim)); g.push(cx + 2.6, H.roof + .7, cz + 3.6).box(2.1, .4, 2.1, .08).pop();
  // front edges, and a little sign
  g.set(paint(trim)); for (const z of [H.z0, cz, H.z1]) g.push(H.x0 - .05, (H.g + H.f2) / 2, z).box(.4, H.f2 - H.g, .5, .06, 40).pop(); for (const y of [H.f1 - .2, H.f2 - .1]) g.push(H.x0 - .05, y, cz).box(.45, .55, dz + .5, .08, 40).pop(); g.set(paint(C.teal)); g.push(H.x0 - .30, H.f2 + 1.3, cz, -PI / 2); g.box(7.4, 1.5, .24, .1); g.set(paint(trim));
    g.push(0, 0, .14); letters(g, 'NUMBER 4', .72, .06); g.pop().pop();
  // the stair up the back of the south side
  const A = [37.45, H.g, 1.5], B = [37.45, H.f1, -4.7]; slope(W, A, B, 2.0, { t: .3 }); for (let i = 0; i < 12; i++) { const t = (i + .5) / 12; g.set(wood([.86, .60, .40], { u: .6 })); g.push(A[0], A[1] + (B[1] - A[1]) * t - .12, A[2] + (B[2] - A[2]) * t).box(2.1, .22, .60, .03).pop(); } g.set(paint(trim));
    g.tube([[36.35, H.g + 1.1, 1.5], [36.35, H.f1 + 1.1, -4.7]], .08, 6); for (let i = 0; i < 7; i++) { const t = i / 6; g.tube([[36.35, H.g + 5.55 * t, 1.5 - 6.2 * t], [36.35, H.g + 1.1 + 5.55 * t, 1.5 - 6.2 * t]], .05, 5); }
  rooms(W, g, cz); W.add(g, { cells: [0, 8.1], side: 2 }); void shade; void pale; void max; void min; void disc; void curve; void cos;
}
function rooms(W, g, cz) {
  const H = HOUSE, S = W.space, bulb = (x, y, z) => { g.set(paint(C.brass, { m: .7 })); g.tube([[x, y + .8, z], [x, y + .3, z]], .03, 4, { keep: 1 }); g.set({ l: 'card', c: [1, .78, .46], g: 1.6 }); g.push(x, y - .1, z).lathe([[.62, -.35], [.50, .1], [.22, .42], [.001, .44]], 14, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [1, .82, .5], g: 7 });
    g.push(x, y - .28, z).sphere(.2, 10, 8).pop(); }; for (const y of [4.7, 10.4]) for (const z of [-9.4, -1.4]) bulb(34.6, y, z);
  const rugAt = (x, y, z, r, a, b) => { g.set({ l: 'knit', c: a, u: .7 }); disc(g, x, y + .02, z, r, 28); g.set({ l: 'knit', c: b, u: .7 }); disc(g, x, y + .03, z, r * .7, 28); g.set({ l: 'knit', c: a, u: .7 }); disc(g, x, y + .04, z, r * .4, 28); };
  // parlour: a rug, a sofa made of a sponge, a fireplace, pictures (stamps)
  rugAt(34, H.g, -9.8, 2.3, C.cream, C.teal); g.set({ l: 'pile', c: [.86, .60, .24], u: .5 }); g.push(37.4, H.g, -9.8); g.push(0, .55, 0).box(2.0, .8, 4.4, .24).pop(); g.push(.75, 1.4, 0).box(.7, 1.6, 4.4, .24).pop(); for (const s of [-1, 1]) g.push(-.1, 1.05, s * 2.0).box(1.9, .9, .6, .2).pop(); g.pop(); S.box(37.5, -9.8, 2.1, 4.6, { y0: 0, y1: H.g + 2 });
    S.deck(37.0, -9.8, 1.4, 3.6, H.g + .95);
  for (const [x, z, c] of [[32.4, -8.0, [.62, .10, .08]], [32.6, -11.6, [.10, .24, .44]]]) { g.set({ l: 'plastic', c, r: -.1, m: .2 }); g.push(x, H.g, z).lathe([[.001, .62], [.62, .62], [.66, .54], [.66, .1], [.70, 0]].reverse(), 20, { keep: 1 }).pop();
    for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; g.push(x + sin(a) * .69, H.g + .27, z + cos(a) * .69, a).box(.07, .5, .05, .01).pop(); } stand(W, x, H.g, z, 1.0, .62, 1.0); }
  stand(W, 34.8, H.g, -9.6, .8, .60, .8, { deck: false, mat: 'cork' }); g.set({ l: 'beech', c: [.80, .54, .32], u: 1.5, r: .3 }); g.push(34.8, H.g, -9.6).cyl(.52, .46, .60, 16).pop();
    const stamp = (x, y, z, w, h, c, d) => { g.set({ l: 'card', c: [.90, .86, .76], u: .8 }); g.push(x, y, z).box(.06, h, w, .01).pop(); g.set({ l: 'card', c, u: .8 }); g.push(x - .04, y, z).box(.02, h * .78, w * .78, .004).pop(); g.set({ l: 'card', c: d, u: .8 });
    g.push(x - .06, y - h * .1, z, -PI / 2).extrude(starShape(h * .24), .01, { back: false, sides: false }).pop(); }; stamp(38.55, H.g + 3.4, -8.6, 1.3, 1.6, C.teal, C.cream); stamp(38.55, H.g + 3.5, -10.9, 1.6, 1.3, C.mustard, C.red); stamp(38.55, H.f1 + 3.2, -3.0, 1.2, 1.5, C.coral, C.cream);
  // kitchen: a stove from a tin, a dresser with button plates, a thimble bucket
  g.set(paint([.30, .52, .48], { r: -.1 })); g.push(30.4, H.g, 1.1); g.push(0, .95, 0).box(1.9, 1.9, 1.5, .1).pop(); g.set(paint([.08, .08, .09])); g.push(0, 1.92, 0).box(1.8, .06, 1.4, .02).pop(); for (const s of [-.45, .45]) g.push(s, 1.96, 0).cyl(.32, .32, .04, 14).pop(); g.push(0, .85, -.77).box(1.3, .9, .04, .02).pop();
    g.set({ l: 'plastic', c: [1, .5, .18], g: 3 }); g.push(0, .85, -.80).box(.9, .45, .03, .01).pop(); g.pop(); stand(W, 30.4, H.g, 1.1, 1.9, 1.95, 1.5);
  g.set(paint(C.cream)); g.push(33.8, H.g, 1.6); g.push(0, 1.0, 0).box(3.4, 2.0, 1.0, .06).pop(); g.push(0, 3.1, .30).box(3.4, 2.2, .4, .05).pop(); for (const y of [2.7, 3.5]) g.push(0, y, .0).box(3.3, .1, .7, .02).pop();
    [C.coral, C.sky, C.yellow, C.mint, C.rose, C.teal].forEach((c, i) => { g.set(paint(c, { r: -.3 })); g.push(-1.2 + (i % 3) * 1.2, 2.98 + (i > 2 ? .8 : 0), .02, PI, PI / 2 - .2).cyl(.30, .34, .07, 16).pop(); }); g.set({ l: 'plastic', c: C.brass, m: .7 }); for (const s of [-.8, .8]) g.push(s, 1.1, -.52).sphere(.09, 8, 6).pop(); g.pop();
    S.box(33.8, 1.7, 3.4, 1.0, { y0: 0, y1: 5 });
  g.set({ l: 'plastic', c: C.steel, m: .9, r: -.1 }); g.push(30.6, H.g, -3.8).lathe([[.001, .06], [.50, .06], [.62, 1.0], [.70, 1.02], [.66, 0], [.001, 0]].slice(0, 4), 18, { keep: 1 }).pop(); g.push(30.6, H.g, -3.8).lathe([[.62, 0], [.70, 1.04]], 18, { keep: 1 }).pop(); g.set(wood([.8, .6, .4], { u: .5 }));
    g.push(33.4, H.g + 1.15, -2.2).cyl(1.25, 1.25, .16, 24).pop(); g.push(33.4, H.g, -2.2).cyl(.4, .3, 1.15, 12).pop(); stand(W, 33.4, H.g, -2.2, 1.9, 1.3, 1.9);
    for (const [a, c] of [[.6, C.coral], [3.6, C.mint]]) { g.set({ l: 'plastic', c, r: -.2 }); g.push(33.4 + sin(a) * .7, H.g + 1.31, -2.2 + cos(a) * .7).lathe([[.001, .02], [.14, .02], [.20, .26]], 12, { keep: 1 }).pop(); }
  // bedroom: a matchbox bed with a patchwork quilt, a wardrobe
  g.push(36.4, H.f1, -11.2); g.set({ l: 'card', c: [.16, .30, .48], u: .6 }); g.push(0, .45, 0).box(4.2, .9, 2.4, .05).pop(); g.set({ l: 'fabric', c: [.9, .88, .82], u: 1 }); g.push(1.4, 1.0, 0).box(1.0, .4, 1.8, .18).pop();
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.set({ l: 'fabric', c: [C.coral, C.cream, C.mustard, C.mint, C.rose, C.sky][(i * 2 + j * 3 + i * j) % 6], u: 1.1 }); g.push(-1.75 + i * .72, .98 + .03 * sin(i * 2 + j), -.78 + j * .78).box(.72, .2, .78, .06).pop(); } g.pop(); stand(W, 36.4, H.f1, -11.2, 4.2, 1.05, 2.4, { kind: 'grass' });
    g.set(wood([.62, .36, .22], { u: .4 })); g.push(37.6, H.f1 + 2.0, -7.2).box(1.6, 4.0, 2.4, .08).pop(); g.set({ l: 'plastic', c: C.brass, m: .7 }); for (const s of [-.15, .15]) g.push(36.76, H.f1 + 2.0, -7.2 + s).sphere(.08, 8, 6).pop(); S.box(37.6, -7.2, 1.7, 2.5, { y0: H.f1 - .4, y1: H.f1 + 4 }); rugAt(32.4, H.f1, -10.2, 1.7, C.rose, C.cream);
  // bath: half a walnut shell in a wire cradle, a mirror
  g.push(32.6, H.f1, -2.0, .4); g.set({ l: 'beech', c: [.62, .36, .18], u: .8, r: .1 }); g.surf((u, v) => { const a = -u * PI * 2, r = sin(v * PI / 2), b = .05 * sin(a * 9 + v * 8) * r; return [cos(a) * (1.9 + b) * r, 1.5 - 1.25 * cos(v * PI / 2), sin(a) * (1.3 + b) * r]; }, 36, 10, { wrap: true, thick: .1 });
    g.set({ l: 'plastic', c: [.70, .86, .90], r: -.38 }); disc(g, 0, 1.25, 0, 1.78, 28, .68); for (let i = 0; i < 9; i++) { g.set({ l: 'plastic', c: [.95, .97, 1], r: -.3 }); g.push(-.9 + (i % 4) * .4, 1.33, -.4 + (i % 3) * .4).sphere(.20 + .06 * (i % 3), 9, 7).pop(); } g.pop(); S.box(32.6, -2.0, 3.2, 2.0, { y0: H.f1 - .4, y1: H.f1 + 1.5, ry: .4 });
    g.set({ l: 'plastic', c: C.brass, m: .8 }); g.push(38.5, H.f1 + 2.6, -.6, -PI / 2).cyl(.001, .001, .001, 3).pop(); g.push(30.0, H.f1, 1.4).cyl(.55, .65, .7, 18).pop(); void cz;
}
