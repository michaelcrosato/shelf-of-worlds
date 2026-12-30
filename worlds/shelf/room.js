// The room itself: boards, rafters, the two windows, the long shelf and what is kept under it, the stove, the armchair, the desk and all the small things of somebody who makes worlds.
import { Geo, curve, sag, random } from '../../engine/gfx/geo.js';
import { ROOM as R, SHELF, ROUND, DORMER, SEAT, CASE, LADDER, STOVE, CHAIR, TABLE, STAND, CABINET, DESK, STOOL, HATCH, RUG, top } from './plan.js';
const { sin, cos, PI, max, min, hypot, abs, atan2 } = Math;
export const C = { wall: [.105, .185, .195], roof: [.44, .29, .185], beam: [.24, .145, .085], floor: [.74, .50, .33], shelf: [.70, .42, .22], dark: [.26, .13, .07], brass: [1.0, .66, .26], cream: [.92, .84, .68], red: [.55, .10, .07], green: [.10, .26, .16], blue: [.09, .18, .32], mustard: [.80, .48, .10],
  leather: [.40, .17, .08] };
export const wood = (c, o = {}) => ({ l: 'beech', c, u: 1.1, r: -.08, ...o }), brass = (o = {}) => ({ l: 'plastic', c: C.brass, m: .74, r: -.14, u: 2, ...o }), paint = (c, o = {}) => ({ l: 'plastic', c, u: 2, ...o }), cloth = (c, o = {}) => ({ l: 'fabric', c, u: 2.2, ...o });
const BOOKS = [[.42, .09, .06], [.10, .20, .30], [.12, .26, .17], [.62, .42, .14], [.30, .12, .20], [.70, .62, .48], [.20, .13, .09], [.52, .23, .09], [.13, .28, .30], [.44, .38, .30]];
// a row of books standing on y, w long to the right, backs towards +z of the pen. Some lean, some lie
export function books(g, w, h, d, rnd) {
 let x = 0; while (x < w - .02) { if (rnd() < .07 && x < w - .24) { let y = 0; for (let i = 0, n = 2 + (rnd() * 3 | 0); i < n; i++) { const t = rnd(.022, .045); g.set({ l: 'fabric', c: rnd.pick(BOOKS), u: 3 }); g.push(x + .11, y + t / 2, -d * .5, rnd(-.08, .08)).box(.21, t, d * .86, .004).pop(); y += t; } x += .235;
    continue; } if (rnd() < .06) { x += rnd(.03, .07); continue; }
   const t = rnd(.016, .044), k = h * rnd(.66, .94), q = d * rnd(.72, .96), lean = rnd() < .10 ? rnd(.10, .20) : 0, c = rnd.pick(BOOKS).map(v => v * rnd(.8, 1.2)); if (x + t > w) break; g.push(x + t / 2 + lean * k * .5, k / 2, -d + q / 2, 0, 0, -lean); g.set({ l: 'fabric', c, u: 3 }).box(t, k, q, .004);
      g.set({ l: 'card', c: [.86, .78, .60], u: 6 }).box(t * .82, k * .985, q * .96 + .004, 0); g.set({ l: 'fabric', c, u: 3 }); g.push(0, 0, q / 2 - .012).box(t, k, .024, .006).pop();
      if (rnd() < .6) { g.set(brass({ r: .1 })); for (const e of [.30, -.30]) g.push(0, k * e, q / 2 + .001).box(t * .94, .004, .003, 0).pop(); } g.pop(); x += t + .002 + lean * k; }
}
// a jar or a pot; a turned thing from a list of rings
const jar = (g, r, h, c, lid) => { g.set({ l: 'plastic', c, r: -.32, u: 3 }); g.lathe([[.001, 0], [r * .92, 0], [r, .01], [r, h * .74], [r * .72, h * .86], [r * .74, h * .92]], 12, { keep: 1 }); if (lid) { g.set(brass()); g.push(0, h * .90, 0).cyl(r * .80, r * .80, h * .10, 12).pop(); } };
export const cushion = (g, w, h, d, c, o = {}) => { g.set({ l: o.l || 'fabric', c, u: o.u || 2.6 });
  g.surf((u, v) => { const a = u * PI * 2, e = v * PI - PI / 2, q = (t, p) => Math.sign(t) * abs(t) ** p; return [q(cos(a), .42) * q(cos(e), .42) * w / 2, h / 2 + sin(e) * h / 2 * (1 - .18 * (cos(a * 2) + 1) * abs(cos(e))), -q(sin(a), .42) * q(cos(e), .42) * d / 2]; }, 20, 8,
  { both: false, size: [w * 2, d], col: o.col }); };
const plant = (g, n, len, c, rnd, o = {}) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + rnd(-.3, .3), L = len * rnd(.7, 1.15), w = (o.w || .03) * rnd(.8, 1.2), dn = o.fall ?? .5; g.set({ l: 'hedge', c: c.map(v => v * rnd(.7, 1.25)), u: 5 });
  g.surf((u, v) => { const t = v, r = L * (t * .75 + .1), y = L * (t * 1.1 - t * t * (1.0 + dn)), e = w * sin(PI * min(1, t * .94 + .06)) * (u - .5) * 2; return [cos(a) * r - sin(a) * e, y - abs(u - .5) * w * .5, sin(a) * r + cos(a) * e]; }, 2, 6, { thick: .001 }); } };

export function* room(W) {
  const S = W.space, rnd = random(5);
  // ---- the floor: wide old boards along the room, worn pale where people walk
 { const g = new Geo(2); let z = R.z0; while (z < R.z1) { const w = rnd(.15, .22); let x = R.x0 - rnd(0, 1.6); while (x < R.x1) { const L = rnd(1.5, 2.8), k = rnd(.72, 1.04), a = max(R.x0, x), b = min(R.x1, x + L); g.set({ l: 'oak', c: C.floor.map((v, i) => v * k * (1 + (i - 1) * rnd(-.05, .05))), u: .8, r: -.10 });
    g.push((a + b) / 2, -.02, z + w / 2).box(b - a - .004, .04, w - .005, .004).pop(); if (b - a > .3) { g.set(paint([.06, .05, .05], { m: .5 })); for (const e of [a + .05, b - .05]) for (const s of [.25, .75]) g.push(e, .0005, z + w * s).cyl(.006, .006, .002, 6, 2).pop(); } x += L; } z += w; }
    g.set(paint([.02, .015, .01])).push(0, -.05, 0).block(9.2, .01, 6.2).pop(); W.add(g, { ground: true, cast: false, cells: [3, 3] }); } yield 'Sweeping up the shavings';
  // ---- walls and roof. Boards on the walls, painted long ago; bare boards under the roof
  const g = new Geo(3), wall = { l: 'wood', c: C.wall, u: .78, r: .04 }, H = z => top(z);
  { g.set(wall); // north, with upright boards
    for (let x = R.x0; x < R.x1; x += .15) { const k = rnd(.76, 1.14); g.set({ l: 'beech', c: C.wall.map(v => v * k), u: .9, r: .12 }); g.quad([x, 0, R.z0], [x + .15, 0, R.z0], [x + .15, R.n + .05, R.z0], [x, R.n + .05, R.z0]); }
    // the gables. West has a round hole in it
    const prof = f => [[R.z0, 0], [R.z1, 0], [R.z1, R.s], [R.rz, R.ridge], [R.z0, R.n]].map(([z, y]) => [f * z, y]), ring = Array.from({ length: 40 }, (_, i) => { const a = i / 40 * PI * 2; return [-ROUND.z + cos(a) * ROUND.r, ROUND.y + sin(a) * ROUND.r]; });
    g.set(wall).push(R.x0, 0, 0, PI / 2).extrude(prof(-1).reverse(), .001, { back: false, sides: false, holes: [ring] }).pop(); g.push(R.x1, 0, 0, -PI / 2).extrude(prof(1), .001, { back: false, sides: false }).pop();
    // south, low, with the opening of the dormer
    const D = DORMER, low = (x0, x1, y0, y1) => g.quad([x1, y0, R.z1], [x0, y0, R.z1], [x0, y1, R.z1], [x1, y1, R.z1]); g.set(wall); low(R.x0, D.x0, 0, R.s); low(D.x1, R.x1, 0, R.s); low(D.x0, D.x1, 0, D.y0); low(D.x0, D.x0 + .12, D.y0, D.ceil); low(D.x1 - .12, D.x1, D.y0, D.ceil); low(D.x0, D.x1, D.y1, D.ceil);
    // the two slopes, boards running along the room
   const slope = (x0, x1, za, zb) => { const n = Math.max(1, Math.round(hypot(zb - za, H(zb) - H(za)) / .16)); for (let i = 0; i < n; i++) { const a = za + (zb - za) * i / n, b = za + (zb - za) * (i + 1) / n, k = rnd(.66, 1.12); g.set({ l: 'beech', c: C.roof.map(v => v * k), u: .8, r: .10 });
      const A = [x0, H(a), a], B = [x1, H(a), a], Q = [x1, H(b), b], P = [x0, H(b), b]; if (zb > za) g.quad(A, B, Q, P); else g.quad(B, A, P, Q); } }; slope(R.x0, R.x1, R.rz, R.z0); slope(R.x0, D.x0, R.rz, R.z1); slope(D.x1, R.x1, R.rz, R.z1); slope(D.x0, D.x1, R.rz, D.z);
   g.set({ l: 'oak', c: C.roof, u: .7, r: .1 }); g.quad([D.x1, D.ceil, R.z1], [D.x0, D.ceil, R.z1], [D.x0, D.ceil, D.z], [D.x1, D.ceil, D.z]); g.set({ l: 'oak', c: C.roof.map(v => v * .9), u: .7 });
      for (const [x, s] of [[D.x0, 1], [D.x1, -1]]) { const P = [[x, D.ceil, D.z], [x, D.ceil, R.z1], [x, R.s, R.z1]]; const st = g.p.length / 3; for (const p of P) g.v(p[0], p[1], p[2], s, 0, 0, p[2] * .7, p[1] * .7); if (s > 0) g.tri(st, st + 1, st + 2); else g.tri(st, st + 2, st + 1); }
    W.add(g, { cells: [3, 3], dens: 1 }); } yield 'Laying the rafters';
  // what keeps the daylight out. It is never drawn itself: thick slabs with the two windows left open
 { const b = new Geo(4), slab = (x, y, z, w, h, d, rx = 0) => b.push(x, y, z, 0, rx).box(w, h, d, 0).pop(); b.set(paint([1, 1, 1])); slab(0, 1.3, R.z0 - .2, 9.6, 3.2, .3); slab(R.x1 + .2, 2, 0, .3, 4.4, 6.6);
    for (const [z, y, h, d] of [[-2.0, 1.9, 4.2, 2.8], [2.05, 1.9, 4.2, 2.6], [ROUND.z, .2, 1.24, 1.5], [ROUND.z, 3.15, 1.9, 1.5]]) slab(R.x0 - .18, y, z, .3, h, d);
    for (const [a, c] of [[R.rz, R.z0 - .3], [R.rz, R.z1 + .3]]) { const L = hypot(c - a, H(c) - H(a)), x = atan2(-(H(c) - H(a)), c - a); if (c < a) slab(0, (H(a) + H(c)) / 2 + .16, (a + c) / 2, 9.8, .22, L, x + PI);
    else for (const [x0, x1] of [[R.x0 - .3, DORMER.x0], [DORMER.x1, R.x1 + .3]]) slab((x0 + x1) / 2, (H(a) + H(c)) / 2 + .16, (a + c) / 2, x1 - x0, .22, L, x); }
    slab((DORMER.x0 + DORMER.x1) / 2, 2.9, 1.2, 1.9, .3, 3.6, .05); slab(-1.7, .8, R.z1 + .2, 6.0, 1.9, .3); slab(3.9, .8, R.z1 + .2, 1.6, 1.9, .3); slab(2.2, .4, R.z1 + .2, 1.9, 1.1, .3); const m = W.add(b); m.visible = false; }
  const s = new Geo(5); yield* beams(s); windows(s, W); shelf(s, rnd); yield 'Putting up the long shelf'; under(s, rnd); W.add(s, { cells: [3, 3] }); yield 'Filling the drawers';
  const f = new Geo(6); bookcase(f, rnd); stove(f, W); yield 'Lighting the stove'; chair(f); table(f, W); cabinet(f); desk(f, rnd); yield 'Tidying the desk'; hatch(f); corners(f, rnd); W.add(f, { cells: [3, 3] }); yield 'Watering the plants'; rug(W); solid(S); W.C = C;
}
function* beams(g) {
 g.set({ l: 'oak', c: C.beam, u: 1, r: .06 }); for (const x of [-4.42, -3.4, -2.4, -1.4, -.4, .6, 1.24, 3.18, 4.42]) for (const [a, b] of [[R.rz, R.z0], [R.rz, R.z1]]) { const L = hypot(b - a, top(b) - top(a)), rx = atan2(-(top(b) - top(a)), b - a);
    g.push(x, (top(a) + top(b)) / 2 - .045, (a + b) / 2, 0, rx).box(.085, .11, L, .012).pop(); }
  for (const x of [2.2]) { const a = R.rz, b = DORMER.z, L = hypot(b - a, top(b) - top(a)); g.push(x, (top(a) + top(b)) / 2 - .045, (a + b) / 2, 0, atan2(-(top(b) - top(a)), b - a)).box(.085, .11, L, .012).pop(); }
  g.push(0, R.ridge - .10, R.rz).box(9, .20, .11, .016).pop(); for (const x of [-3.4, -1.4, .6, 3.18]) { const y = 2.86, a = R.z0 + (y - R.n) / (R.ridge - R.n) * (R.rz - R.z0), b = R.rz + (R.ridge - y) / (R.ridge - R.s) * (R.z1 - R.rz); g.push(x + .085, y, (a + b) / 2).box(.07, .13, b - a, .014).pop(); }
 for (const z of [R.z0 + .035]) g.push(0, R.n - .03, z).box(9, .10, .07, .012).pop(); g.push(-1.57, R.s - .04, R.z1 - .035).box(5.86, .10, .07, .012).pop(); g.push(3.78, R.s - .04, R.z1 - .035).box(1.44, .10, .07, .012).pop(); g.set(wood(C.dark, { r: -.02 })); g.push(0, .055, R.z0 + .012).box(9, .11, .024, .008).pop();
    g.push(R.x1 - .012, .055, 0, PI / 2).box(6, .11, .024, .008).pop(); g.push(R.x0 + .012, .055, 0, PI / 2).box(6, .11, .024, .008).pop(); g.push(0, .055, R.z1 - .012).box(9, .11, .024, .008).pop(); yield;
}
// the round window with its deep seat, and the dormer over the desk
function windows(g, W) {
 const Q = ROUND, D = DORMER, n = 40, ring = (r0, r1, x0, x1, c) => { g.set(c); g.push(0, Q.y, Q.z).surf((u, v) => { const a = u * PI * 2, P = [[x0, r0], [x1, r0], [x1, r1], [x0, r1], [x0, r0]][Math.round(v * 4)]; return [Q.x + P[0], sin(a) * P[1], cos(a) * P[1]]; }, n, 4, { size: [4, .5] }).pop(); };
    ring(Q.r - .015, Q.r + .075, -.02, .045, wood(C.shelf)); ring(Q.r - .03, Q.r + .01, -.26, .0, wood(C.cream.map(v => v * .8))); ring(Q.r - .06, Q.r - .01, -.17, -.12, wood(C.dark));
  g.set(wood(C.dark)); for (const a of [0, PI / 2]) g.push(Q.x - .145, Q.y, Q.z, 0, a).box(.034, Q.r * 2, .032, .006).pop(); ring(.20, .232, -.16, -.13, wood(C.dark)); g.set(brass()).push(Q.x - .11, Q.y, Q.z).sphere(.022, 10, 7).pop();
  // the seat: a chest with panels, a long cushion and some loose ones
 const w = SEAT.w, x = SEAT.x; g.set(wood(C.shelf)); g.push(x, .21, SEAT.z).box(.76, .40, w, .012).pop(); g.push(x + .01, .425, SEAT.z).box(.80, .035, w + .04, .012).pop(); g.set(wood(C.dark));
    for (const e of [-.76, 0, .76]) { g.push(x + .381, .215, SEAT.z + e).box(.012, .28, .62, .006).pop(); g.set(brass()).push(x + .395, .30, SEAT.z + e).sphere(.016, 9, 6).pop(); g.set(wood(C.dark)); }
 g.push(x, .435, SEAT.z); cushion(g, .74, .125, w - .06, [.50, .13, .09], { u: 1.6 }); g.pop(); for (const [a, b, c, r, t, k] of [[-.16, -.92, [.80, .52, .16], .5, .32, 1], [-.20, .92, [.12, .27, .28], -.35, .36, 1], [-.03, .62, [.78, .66, .50], -.8, .28, 0]]) { g.push(x + a, .60, SEAT.z + b, PI / 2 + r, 1.16, 0);
    g.push(0, -.10, -.16); cushion(g, t + .06, .12, t, c, { l: k ? 'knit' : 'fabric', u: 2.4 }); g.pop().pop(); }
  // a blanket over one end
  g.set({ l: 'knit', c: [.72, .66, .56], u: 1.8 }); g.surf((u, v) => { const t = v * 1.05, a = SEAT.z - .56 + u * .46; return t < .56 ? [x - .22 + t, .573 + .012 * sin(u * 9 + v * 5), a] : [x + .36 + .035 + .012 * sin(u * 14), .565 - (t - .56) + .0, a + .02 * sin(v * 9)]; }, 12, 14, { thick: .014, size: [.5, 1] });
  // the dormer: a frame of six panes, a deep sill with small pots
 const cx = (D.x0 + D.x1) / 2, cy = (D.y0 + D.y1) / 2, ww = D.x1 - D.x0 - .24, h = D.y1 - D.y0; g.set(wood(C.cream.map(v => v * .8))); for (const [a, b, p, q] of [[cx, D.y1, ww + .12, .06], [D.x0 + .12, cy, .06, h], [D.x1 - .12, cy, .06, h]]) g.push(a, b, R.z1 - .01).box(p, q, .09, .01).pop();
    g.push(cx, D.y0 - .01, R.z1 - .07).box(ww + .26, .035, .26, .01).pop(); g.set(wood(C.dark)); for (const e of [-1, 0, 1]) g.push(cx + e * ww / 3 * (e ? .5 : 0) + 0, cy, R.z1 + .05).box(e ? .026 : .001, h, .03, .004).pop(); for (const e of [-ww / 6, ww / 6]) g.push(cx + e, cy, R.z1 + .05).box(.028, h, .034, .005).pop();
    g.push(cx, cy + .04, R.z1 + .05).box(ww, .028, .034, .005).pop();
 const c = new Geo(8); for (const [z0, z1, dir] of [[Q.z - Q.r - .34, Q.z - Q.r - .02, 1], [Q.z + Q.r + .02, Q.z + Q.r + .34, -1]]) { c.set(cloth([.46, .11, .08], { u: 1.4 }));
    c.surf((u, v) => { const y = 2.36 - v * 1.80, tie = Math.exp(-(((y - 1.16) / .26) ** 2)), k = 1 - .45 * tie, a = u * PI * 2 * 4, z = dir > 0 ? z0 + (z1 - z0) * u * k : z1 - (z1 - z0) * (1 - u) * k; return [R.x0 + .075 + .026 * sin(a) * (.6 + v * .5) + .02 * v, y, z]; }, 40, 12, { thick: .006, size: [1, 2] });
    c.set(cloth(C.mustard)); const e = dir > 0 ? z0 : z1; c.tube(curve(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI * 2; return [R.x0 + .08 + cos(a) * .05, 1.16, e + dir * .09 + sin(a) * .10]; }), 16), .010, 5); } c.set(brass());
    c.push(R.x0 + .08, 2.38, Q.z, 0, PI / 2, 0).push(0, -1.12, 0).cyl(.013, .013, 2.24, 8).pop().pop(); for (const e of [-1.13, 1.13]) c.push(R.x0 + .08, 2.38, Q.z + e).sphere(.03, 10, 7).pop(); W.add(c, { side: 2, cast: false });
}
// the shelf: one thick board along two walls on turned brackets, with a rail of brass
function shelf(g, rnd) {
 const y = SHELF.y, d = SHELF.d, z = R.z0 + d / 2, L = R.x1 - SHELF.x0; g.set(wood(C.shelf, { u: .9, r: -.14 })); g.push(SHELF.x0 + L / 2, y - .025, z).box(L, .05, d, .012).pop(); const L2 = SHELF.z1 - (R.z0 + d); g.push(R.x1 - d / 2, y - .025, R.z0 + d + L2 / 2 - .004, PI / 2).box(L2, .05, d, .012).pop();
    g.set(wood(C.dark)); g.push(SHELF.x0 + L / 2 - d / 2, y - .066, R.z0 + d - .03).box(L - d, .032, .03, .006).pop(); g.push(R.x1 - d + .03, y - .066, R.z0 + d + L2 / 2, PI / 2).box(L2, .032, .03, .006).pop();
  // a rail for the little lamps along the wall
  g.set(brass()); g.tube([[SHELF.x0 + .04, y + .55, R.z0 + .03], [R.x1 - .03, y + .55, R.z0 + .03], [R.x1 - .03, y + .55, SHELF.z1 - .04]], .0065, 6); void rnd;
}
// below it: cupboards, drawers, and open bays with books, boxes, rolled plans and tins
function under(g, rnd) {
  const bay = (x, z, ry, w, kind) => {
   const h = SHELF.y - .05, d = .46; g.push(x, 0, z, ry); g.set(wood(C.shelf, { u: .9 })); for (const e of [-1, 1]) g.push(e * (w / 2 - .012), h / 2, d / 2).box(.024, h, d, .004).pop(); g.push(0, .05, d / 2 - .01).box(w - .03, .10, d - .04, .004).pop(); g.set(wood(C.dark.map(v => v * 1.2)));
      g.push(0, h / 2, .012).box(w - .03, h, .012, 0).pop();
   if (kind === 'door') { for (const e of [-1, 1]) { const q = w / 2 - .02; g.set(wood([.62, .36, .19])); g.push(e * (q / 2 + .004), h / 2 + .04, d - .012).box(q - .006, h - .12, .024, .006).pop(); g.set(wood([.50, .28, .14])); g.push(e * (q / 2 + .004), h / 2 + .04, d + .002).box(q - .10, h - .23, .012, .008).pop();
      g.set(brass()); g.push(e * .035, h / 2 + .10, d + .018).sphere(.013, 9, 6).pop(); } }
   else if (kind === 'drawers') { const n = 4; for (let i = 0; i < n; i++) { const q = (h - .12) / n, y = .11 + q * (i + .5), out = i === 2 ? .07 : 0; g.set(wood([.64, .38, .20].map(v => v * rnd(.92, 1.08)))); g.push(0, y, d - .012 + out).box(w - .06, q - .012, .024, .006).pop();
      if (out) { g.push(0, y - .02, d - .04 + out / 2).box(w - .08, q * .6, .09, 0).pop(); } g.set(brass()); for (const e of w > .6 ? [-.22, .22] : [0]) g.push(e, y, d + .010 + out).sphere(.012, 8, 6).pop(); g.set({ l: 'card', c: [.86, .80, .64], u: 4 }); g.push(0, y + .02, d + .002 + out).box(.075, .032, .003, 0).pop(); } }
   else { g.set(wood(C.shelf, { u: .9 })); g.push(0, .50, d / 2).box(w - .04, .02, d - .02, .004).pop();
      const row = (y, tall) => { const k = rnd(); g.push(-w / 2 + .035, y, d - .06); if (kind === 'books' || k < .6) books(g, w - .07, tall, .27, rnd);
      else { let e = .02; while (e < w - .16) { const a = rnd(.10, .24), b = rnd(.10, tall * .8), t = rnd(); g.push(e + a / 2, 0, -.13); if (t < .4) { g.set({ l: 'card', c: rnd.pick([[.66, .50, .32], [.40, .50, .46], [.62, .26, .18]]), u: 3 }); g.push(0, b / 2, 0, rnd(-.1, .1)).box(min(a, w - .1 - e), b, .20, .006).pop();
      } else if (t < .75) jar(g, min(a, .13) * .5, b, rnd.pick([[.50, .62, .58], [.70, .42, .18], [.30, .42, .56], [.72, .66, .50]]), 1);
      else for (let i = 0; i < 5; i++) { g.set({ l: 'card', c: [.86, .80, .66], u: 3 }); g.push((i % 3 - 1) * .05, .03 + (i / 3 | 0) * .048, .02, PI / 2 + rnd(-.06, .06), PI / 2).push(0, -.12, 0).cyl(.024, .024, .24, 9).pop().pop(); } g.pop(); e += a + .02; } } g.pop(); }; row(.11, .34); row(.52, .36); }
    g.pop(); };
 const K = ['books', 'drawers', 'things', 'door', 'books', 'things', 'drawers', 'books', 'door', 'things', 'books'], n = 10, w = (R.x1 - .5 - SHELF.x0) / n; for (let i = 0; i < n; i++) bay(SHELF.x0 + w * (i + .5), R.z0, 0, w, K[i]); const m = 6, w2 = (SHELF.z1 - R.z0 - .5) / m;
    for (let i = 0; i < m; i++) bay(R.x1, R.z0 + .5 + w2 * (i + .5), -PI / 2, w2, K[(i * 3 + 2) % 11]);
}
function bookcase(g, rnd) {
 const Q = CASE, d = Q.d, n = 6; g.push(R.x0, 0, Q.z, PI / 2); g.set(wood(C.dark.map(v => v * 1.5), { u: .9 })); for (const e of [-1, 1]) g.push(e * (Q.w / 2 - .015), Q.h / 2, d / 2).box(.03, Q.h, d, .006).pop(); g.push(0, Q.h / 2, .01).box(Q.w, Q.h, .014, 0).pop();
    for (let i = 0; i <= n; i++) g.push(0, .06 + i * (Q.h - .08) / n, d / 2).box(Q.w - .03, .024, d, .005).pop(); g.push(0, Q.h, d / 2 + .01).box(Q.w + .05, .04, d + .05, .012).pop(); g.push(0, .03, d / 2).box(Q.w - .02, .06, d - .03, .004).pop();
 for (let i = 0; i < n; i++) { const y = .075 + i * (Q.h - .08) / n; g.push(-Q.w / 2 + .04, y, d - .05); if (i === 3) { books(g, .8, .30, .27, rnd); g.push(1.0, 0, -.12); globe(g, .115); g.pop(); g.push(1.32, 0, -.12); jar(g, .06, .19, [.62, .30, .20], 1); g.pop(); g.push(1.52, 0, -.10);
    jar(g, .05, .15, [.30, .46, .44], 1); g.pop(); } else books(g, Q.w - .08, .31, .27, rnd); g.pop(); }
  // boxes on top, up to the roof
 for (const [x, w, h, c, r] of [[-.60, .44, .20, [.60, .30, .20], .1], [-.02, .50, .15, [.30, .42, .40], -.06], [.03, .34, .13, [.74, .60, .36], .2]]) { const y = Q.h + .02 + (h < .14 ? .15 : 0); g.set({ l: 'card', c, u: 2 }); g.push(x, y + h / 2, .20, r).box(w, h, .28, .008).pop();
    g.push(x, y + h, .20, r).box(w + .015, .035, .295, .006).pop(); } g.pop();
  // the ladder on its rail
 g.set(brass()); g.push(LADDER.x1 + .02, LADDER.y, 0).push(0, 0, Q.z - Q.w / 2, 0, PI / 2).cyl(.012, .012, Q.w, 8).pop().pop(); const a = [LADDER.x0, 0], b = [LADDER.x1, LADDER.y + .16], L = hypot(b[0] - a[0], b[1] - a[1]), t = atan2(b[0] - a[0], b[1] - a[1]); g.push(LADDER.x0, 0, LADDER.z, 0, 0, -t);
    g.set(wood([.62, .40, .22])); for (const e of [-.21, .21]) g.push(0, L / 2, e).box(.055, L, .028, .008).pop(); for (let i = 1; i < 8; i++) g.push(0, i * L / 8.2, 0, 0, 0, t).box(.075, .024, .40, .006).pop(); g.set(brass());
    for (const e of [-.21, .21]) g.push(.0, L - .10, e, 0, 0, PI / 2).tube([[.0, .04, 0], [.03, .04, 0], [.05, .0, 0], [.03, -.04, 0]], .009, 6).pop(); g.pop();
}
function globe(g, r) { g.set(wood(C.dark)); g.lathe([[.001, 0], [r * .7, 0], [r * .72, .012], [r * .3, .02], [r * .12, .04], [r * .12, r * .35]], 14); g.set({ l: 'plastic', c: [.14, .34, .42], r: -.2 }); g.push(0, r * 1.45, 0, .5, .2, .38);
  g.sphere(r, 20, 12, 1, (u, v) => { const n = sin(u * 13 + v * 4) * sin(v * 9 + u * 6) + .5 * sin(u * 25 + 2) * sin(v * 19); return n > .28 ? [.56, .46, .20] : [.12, .30, .38]; }); g.set(brass());
  g.tube(Array.from({ length: 17 }, (_, i) => { const a = -PI / 2 + i / 16 * PI; return [cos(a) * r * 1.13, sin(a) * r * 1.13, 0]; }), .006, 5); g.pop(); }
// green tiles, a small iron door with the fire behind it, a kettle, a pipe up through the roof
function stove(g, W) {
 const Q = STOVE; g.push(Q.x, 0, Q.z, PI); const T = { l: 'tile', c: [.10, .30, .24], u: 1.05, r: -.12 }, w = Q.w, d = Q.d; g.set({ l: 'tile', c: [.42, .22, .14], u: .9, r: .1 }); g.push(0, .02, .16).box(w + .34, .04, d + .62, .01).pop(); g.set({ l: 'plaster', c: [.30, .27, .24], u: 1 });
    g.push(0, .11, 0).box(w + .04, .16, d + .04, .012).pop();
 g.set(T); for (const [y, h, a] of [[.185, .62, 0], [.86, .30, .10]]) { g.push(0, y + h / 2, a ? -.02 : 0); const ww = w - a, dd = d - a, o = .30;
    if (!a) { for (const e of [-1, 1]) g.push(e * (ww / 2 - (ww - o * 1.3) / 4), 0, 0).box((ww - o * 1.3) / 2, h, dd, .02).pop(); g.push(0, h / 2 - .09, 0).box(o * 1.34, .18, dd, .01).pop(); g.push(0, -h / 2 + .055, 0).box(o * 1.34, .11, dd, .01).pop(); } else g.box(ww, h, dd, .025); g.pop();
    } g.set({ l: 'tile', c: [.13, .36, .29], u: 1.05, r: -.12 }); for (const [y, a] of [[.825, .05], [1.175, -.04]]) g.push(0, y, a < 0 ? -.02 : 0).box(w + a, .05, d + a, .018).pop();
  // the fire: glowing bed, logs, and the open door
 g.set({ l: 'rock', c: [.03, .02, .02], u: 4 }); g.push(0, .46, -.10).box(.40, .36, .34, 0).pop(); g.set({ l: 'rock', c: [1, .20, .03], g: 3.6, u: 6 }); g.push(0, .325, .14).box(.34, .05, .26, .01).pop();
    for (const [x, y, r] of [[-.05, .37, .2], [.07, .37, -.25], [0, .42, .05]]) { g.set({ l: 'bark', c: [.42, .16, .07], g: .5, u: 4 }); g.push(x, y, .17, r, 0, PI / 2).push(0, -.13, 0).cyl(.032, .028, .26, 8).pop().pop(); }
 const iron = { l: 'plastic', c: [.035, .035, .04], r: .12, m: .4 }; g.set(iron); for (const [x, y, a, b] of [[-.205, .48, .035, .38], [.205, .48, .035, .38], [0, .655, .44, .035], [0, .30, .44, .035]]) g.push(x, y, d / 2 + .005).box(a, b, .03, .006).pop();
    g.push(.225, .48, d / 2 + .02, -1.95).push(.19, 0, 0).box(.38, .34, .018, .006); g.set(brass()); g.push(.15, 0, .02).sphere(.014, 8, 6).pop().pop().pop(); g.set(iron); g.push(-.20, 1.20, -.06).cyl(.075, .075, top(Q.z) - 1.10, 14).pop(); g.push(-.20, 1.20, -.06).cyl(.09, .09, .03, 14).pop();
    g.push(-.20, 1.42, -.06).cyl(.084, .084, .02, 14).pop();
 g.push(.16, 1.20, .06); g.set({ l: 'plastic', c: [.50, .08, .05], r: -.26 }); g.lathe([[.001, 0], [.085, 0], [.095, .012], [.088, .06], [.055, .105], [.03, .115], [.001, .12]], 16); g.push(0, .125, 0).sphere(.013, 8, 6).pop(); g.tube([[.07, .045, 0], [.12, .07, 0], [.145, .115, 0]], t => .017 - .008 * t, 7);
    g.tube(Array.from({ length: 9 }, (_, i) => { const a = PI * i / 8; return [cos(a) * .07, .08 + sin(a) * .095, 0]; }), .006, 5); g.pop(); g.pop(); W.fireAt = [Q.x, .42, Q.z - .16];
}
// big, soft and worn, with a throw over one arm and a book left open
function chair(g) {
 const K = C.leather, D = K.map(v => v * .74), leather = (c, u = 1.2) => ({ l: 'rubber', c, u, r: -.34 }), worn = (a, b) => (u, v) => { const k = .5 + .5 * sin(u * 23) * sin(v * 17 + u * 5), e = max(0, sin(u * PI)) * v; return a.map((q, i) => q * (.86 + .2 * k) + (b[i] - q) * .30 * e); };
    g.push(CHAIR.x, 0, CHAIR.z, CHAIR.ry + 0);
 g.set(wood(C.dark)); for (const [x, z] of [[-.34, .32], [.34, .32], [-.32, -.30], [.32, -.30]]) g.push(x, 0, z).lathe([[.001, 0], [.02, 0], [.026, .03], [.018, .05], [.032, .11]], 9).pop();
    const P = (w, h, d, x, y, z, rx = 0, rz = 0, ry = 0, c = K) => { g.push(x, y, z, ry, rx, rz); cushion(g, w, h, d, c, { l: 'rubber', u: 1.2, col: worn(c, [.72, .44, .26]) }); g.pop(); };
 P(.84, .24, .80, 0, .10, 0, 0, 0, 0, D); P(.62, .19, .66, 0, .29, .06); for (const e of [-1, 1]) { P(.20, .44, .82, e * .38, .12, .02, 0, e * -.05); P(.235, .17, .80, e * .39, .47, .03); } P(.80, .90, .24, 0, .13, -.40, -.17); P(.60, .56, .19, 0, .43, -.27, -.20);
    for (const e of [-1, 1]) P(.17, .46, .25, e * .36, .52, -.26, -.16, e * -.08); for (let i = 0; i < 6; i++) { g.set(brass()); g.push(-.31 + (i % 3) * .31 * 1, .78 - (i / 3 | 0) * .19, -.19 - (i / 3 | 0) * -.035).sphere(.011, 7, 5).pop(); }
 g.set({ l: 'knit', c: [.70, .40, .12], u: 1.7 }); g.surf((u, v) => { const t = v * 1.2, a = -.30 + u * .52, w = .012 * sin(u * 13 + v * 4); if (t < .42) return [.39 + .137 + w, .24 + t, a];
    if (t < .68) { const q = (t - .42) / .26 * PI; return [.39 + cos(q) * .13 + 0, .655 + sin(q) * .025, a]; } return [.39 - .13 - w, .66 - (t - .68), a + .03 * v]; }, 12, 22, { thick: .012, size: [.5, 1.2] }); g.pop();
}
function table(g, W) {
 const Q = TABLE; g.push(Q.x, 0, Q.z); g.set(wood(C.dark.map(v => v * 1.4))); g.lathe([[.001, 0], [.02, 0], [.022, .16], [.034, .2], [.018, .3], [.03, .48], [.05, Q.y - .025]], 12);
    for (let i = 0; i < 3; i++) g.push(0, 0, 0, i * 2.09 + .4).tube(curve([[.0, .16, 0], [.10, .10, 0], [.18, .012, 0], [.21, .012, 0]], 8), .014, 6).pop(); g.push(0, Q.y - .025, 0).cyl(Q.r, Q.r, .028, 26).pop(); g.pop(); W.boxAt = [Q.x + .02, Q.y + .003, Q.z - .05];
  // a cup, and the tall lamp behind the chair
  g.push(Q.x - .16, Q.y + .003, Q.z - .09); g.set({ l: 'plastic', c: [.86, .80, .68], r: -.24 }); g.lathe([[.001, .004], [.03, .004], [.034, .012], [.037, .07], [.034, .07], [.031, .02], [.001, .018]], 14, { keep: 1 }); g.set(paint([.16, .07, .03], { r: -.3 })); g.push(0, .058, 0).cyl(.032, .032, .002, 12).pop(); g.pop();
 const L = STAND; g.push(L.x, 0, L.z); g.set(brass()); g.lathe([[.001, 0], [.14, 0], [.14, .014], [.05, .03], [.013, .05], [.011, 1.20]], 16); g.set({ l: 'fabric', c: [1, .74, .44], g: 1.15, u: 3 }); g.push(0, 1.10, 0).lathe([[.185, 0], [.10, .24]], 20).pop();
    g.push(0, 1.10, 0).lathe([[.098, .24], [.183, 0]], 20).pop(); g.set(cloth(C.red)); for (const [r, y] of [[.187, 1.10], [.102, 1.34]]) g.push(0, y, 0).tube(Array.from({ length: 25 }, (_, i) => [cos(i / 24 * PI * 2) * r, 0, sin(i / 24 * PI * 2) * r]), .006, 5).pop(); g.pop();
}
// where the cups are kept: a small cabinet with open shelves and a light of its own
function cabinet(g) {
 const Q = CABINET; g.push(Q.x, 0, R.z1, PI); g.set(wood([.40, .20, .10])); for (const e of [-1, 1]) g.push(e * (Q.w / 2 - .015), Q.h / 2, Q.d / 2).box(.03, Q.h, Q.d, .006).pop(); g.set({ l: 'fabric', c: [.10, .20, .18], u: 2 }); g.push(0, Q.h / 2, .012).box(Q.w - .03, Q.h, .012, 0).pop(); g.set(wood([.46, .24, .12]));
    for (const y of [.03, .47, .78, 1.09, Q.h]) g.push(0, y, Q.d / 2 + (y === Q.h ? .012 : 0)).box(Q.w + (y === Q.h ? .05 : -.03), y === .03 ? .06 : .024, Q.d + (y === Q.h ? .05 : 0), .008).pop();
    for (const e of [-1, 1]) { g.push(e * Q.w / 4, .26, Q.d - .01).box(Q.w / 2 - .025, .39, .022, .006).pop(); g.set(brass()).push(e * .03, .29, Q.d + .010).sphere(.012, 8, 6).pop(); g.set(wood([.46, .24, .12])); }
  g.set(brass()); g.push(0, Q.h - .02, Q.d - .02).box(Q.w - .12, .018, .024, .004).pop(); g.set({ l: 'plastic', c: [1, .78, .46], g: 3 }); g.push(0, Q.h - .032, Q.d - .02).box(Q.w - .16, .006, .014, 0).pop(); g.pop();
}
// the desk under the dormer: a green lamp, a world half made, pots of paint, brushes, shavings, a ruler
function desk(g, rnd) {
 const Q = DESK, y = Q.y; g.push(Q.x, 0, Q.z, PI); g.set(wood([.54, .31, .16], { u: .9, r: -.06 })); g.push(0, y - .02, 0).box(Q.w, .04, Q.d, .010).pop();
    for (const e of [-1, 1]) { g.push(e * (Q.w / 2 - .22), y / 2 - .02, -.02).box(.40, y - .06, Q.d - .10, .008).pop();
    for (let i = 0; i < 3; i++) { g.set(wood([.62, .37, .20])); g.push(e * (Q.w / 2 - .22), .14 + i * .22, Q.d / 2 - .065).box(.36, .20, .02, .006).pop(); g.set(brass()); g.push(e * (Q.w / 2 - .22), .15 + i * .22, Q.d / 2 - .045).sphere(.012, 8, 6).pop(); } g.set(wood([.54, .31, .16], { u: .9 })); }
  // a cutting mat and on it the next one: an island of card and wire, its hill still white, one tree on it
 g.set({ l: 'card', c: [.10, .28, .22], u: 2 }); g.push(.06, y + .003, .02, .08).box(.62, .005, .42, .002).pop(); g.push(.02, y + .006, -.02, .3); g.set(wood([.72, .52, .32])); g.cyl(.17, .165, .022, 24); g.set({ l: 'plaster', c: [.88, .85, .78], u: 5 });
    g.push(0, .022, 0).surf((u, v) => { const r = u * .15, a = v * PI * 2, x = cos(a) * r, z = -sin(a) * r; return [x, .10 * Math.exp(-((x + .04) ** 2 + z * z) / .003) + .05 * Math.exp(-((x - .06) ** 2 + (z - .03) ** 2) / .002) * (r < .15 ? 1 : 0), z]; }, 9, 22, { both: false, size: [.3, .3] }).pop();
    g.set(paint([.10, .10, .11], { m: .8 })); for (let i = 0; i < 6; i++) { const a = i * 1.05; g.tube([[cos(a) * .15, .025, sin(a) * .15], [-.04 + cos(a) * .05, .10, sin(a) * .05], [-.04, .128, 0]], .0012, 3); } g.set({ l: 'hedge', c: [.20, .42, .14], u: 8 }); g.push(.08, .075, .03).sphere(.028, 9, 7).pop();
    g.set({ l: 'bark', c: [.3, .2, .13], u: 8 }); g.push(.08, .03, .03).cyl(.006, .004, .04, 5).pop(); g.pop();
  // paint pots, brushes in a jar, a lamp with a green glass shade
 [[-.36, .10, C.red], [-.42, .02, C.mustard], [-.35, -.05, C.blue], [-.28, .03, C.cream], [-.44, -.10, C.green]].forEach(([a, b, c], i) => { g.push(a, y, b); g.set(paint([.80, .78, .72], { m: .5, r: -.1 })).cyl(.026, .026, .042, 12); g.set(paint(c, { r: -.3 })); g.push(0, .038, 0).cyl(.0235, .0235, .006, 12).pop();
    if (i < 2) { g.push(.05, .004, .04, i).cyl(.027, .027, .006, 12).pop(); } g.pop(); });
 g.push(-.58, y, -.16); jar(g, .042, .11, [.50, .60, .58]); for (let i = 0; i < 8; i++) { const a = i * 2.4, k = rnd(.02, .032); g.set(wood([rnd(.4, .7), .32, .16])); g.tube([[0, .02, 0], [cos(a) * k, .16, sin(a) * k], [cos(a) * k * 1.5, .22, sin(a) * k * 1.5]], .0035, 5);
    g.set({ l: 'fabric', c: rnd.pick([C.cream, C.dark, C.red]), u: 5 }); g.push(cos(a) * k * 1.5, .22, sin(a) * k * 1.5).lathe([[.004, 0], [.006, .012], [.001, .032]], 6).pop(); } g.pop();
 g.push(.52, y, -.14); g.set(brass()); g.lathe([[.001, 0], [.085, 0], [.085, .012], [.03, .024], [.010, .04], [.009, .30], [.014, .31]], 18); g.tube([[0, .30, 0], [0, .345, .02], [-.02, .355, .05]], .007, 6); g.set({ l: 'plastic', c: [.05, .42, .20], g: .9, r: -.3 });
    g.push(-.02, .30, .05, 0, 0, 0, [1.5, 1, .8]).lathe([[.092, 0], [.088, .03], [.06, .066], [.02, .078], [.001, .08]], 20).pop(); g.set({ l: 'plastic', c: [1, .86, .56], g: 4 }); g.push(-.02, .308, .05, 0, 0, 0, [1.4, 1, .7]).lathe([[.001, 0], [.07, 0]].reverse(), 16).pop(); g.pop();
  // shavings, a plane, a ruler, a pencil, rolled plans
 for (let i = 0; i < 22; i++) { const a = rnd(0, 6.3), q = rnd(.012, .022), x = rnd(-.2, .44), z = rnd(.10, .30); g.set(wood([.88, .66, .42]));
    g.push(x, y + .004, z, a).surf((u, v) => { const t = u * 5.2; return [cos(t) * q * (1 - u * .4), q + sin(t) * q * (1 - u * .4), (v - .5) * .014 + u * .012]; }, 9, 1, { thick: .0008 }).pop(); } for (let i = 0; i < 26; i++) { const a = rnd(0, 6.3), q = rnd(.012, .024); g.set(wood([.84, .62, .40]));
    g.push(rnd(-.7, .6), .003, rnd(.40, .74), a).surf((u, v) => { const t = u * 5.2; return [cos(t) * q * (1 - u * .4), q + sin(t) * q * (1 - u * .4), (v - .5) * .016 + u * .014]; }, 8, 1, { thick: .0008 }).pop(); }
 g.push(.30, y, .20, .5); g.set(wood([.50, .27, .13])); g.push(0, .02, 0).box(.17, .034, .045, .008).pop(); g.push(-.05, .05, 0, 0, 0, .3).box(.03, .05, .03, .008).pop(); g.set(paint([.5, .5, .52], { m: .9, r: -.1 })); g.push(.02, .05, 0, 0, 0, -.6).box(.006, .07, .034, 0).pop(); g.pop(); g.set(wood([.86, .70, .36]));
    g.push(.12, y + .010, -.22, .12).box(.40, .004, .032, 0).pop(); g.set(paint(C.mustard)); g.push(-.10, y + .009, .17, .7, 0, PI / 2).push(0, -.09, 0).cyl(.004, .004, .17, 6).pop().pop();
  for (let i = 0; i < 4; i++) { g.set({ l: 'card', c: [.84, .80, .68], u: 3 }); g.push(.80, .02, -.18 + i * .05, 0, .06, -.05 - i * .03).cyl(.026, .026, rnd(.62, .86), 10).pop(); } g.pop();
  // the stool, and tools on the dormer's cheek
 g.push(STOOL.x, 0, STOOL.z); g.set(wood([.60, .36, .19])); g.push(0, .44, 0).cyl(.17, .165, .035, 22).pop();
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; g.tube([[cos(a) * .20, 0, sin(a) * .20], [cos(a) * .11, .445, sin(a) * .11]], .016, 7); } for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, b = a + PI / 2; g.tube([[cos(a) * .165, .17, sin(a) * .165], [cos(b) * .165, .17, sin(b) * .165]], .010, 5);
    } g.pop();
}
function hatch(g) {
 const Q = HATCH; g.set(wood([.56, .34, .18], { u: 1 })); for (let i = 0; i < 5; i++) g.push(Q.x - Q.w / 2 + (i + .5) * Q.w / 5, .010, Q.z).box(Q.w / 5 - .006, .028, Q.d, .005).pop(); g.set(paint([.05, .05, .055], { m: .6 })); for (const e of [-.26, .26]) g.push(Q.x, .027, Q.z + e).box(Q.w - .05, .006, .05, .002).pop();
    g.push(Q.x - .26, .03, Q.z).tube(Array.from({ length: 13 }, (_, i) => [cos(i / 12 * PI * 2) * .055, .004, sin(i / 12 * PI * 2) * .055]), .007, 6).pop();
}
// what stands about in the corners: a basket of wood, plants, a broom, a trunk
function corners(g, rnd) {
 g.push(-3.45, 0, 2.42); g.set({ l: 'knit', c: [.62, .40, .20], u: 3 }); g.lathe([[.001, .01], [.20, .01], [.25, .28], [.235, .28], [.19, .03]], 18, { keep: 1 });
    for (let i = 0; i < 7; i++) { g.set({ l: 'bark', c: [.55, .38, .25], u: 3 }); g.push(rnd(-.10, .10), .12, rnd(-.10, .10), rnd(0, 3), rnd(-.3, .3), rnd(-.3, .3)).cyl(.04, .036, rnd(.28, .40), 8).pop(); } g.pop();
  g.push(-4.12, 0, 1.78); g.set({ l: 'plaster', c: [.62, .28, .16], u: 3 }); g.lathe([[.001, 0], [.12, 0], [.17, .26], [.18, .27], [.18, .30], [.16, .30], [.15, .25], [.001, .25]], 18, { keep: 1 }); g.push(0, .25, 0); plant(g, 15, .55, [.14, .34, .12], rnd, { w: .055, fall: .2 }); g.pop().pop();
  // hanging plants from the ties, and small pots on the dormer's sill
 for (const [x, z, y, l] of [[-3.30, 1.02, 2.02, .42], [1.05, .72, 2.12, .40]]) { g.push(x, y, z); g.set({ l: 'plaster', c: [.74, .66, .54], u: 4 }); g.lathe([[.001, 0], [.07, 0], [.11, .10], [.112, .12], [.10, .12], [.001, .10]], 14, { keep: 1 }); g.push(0, .10, 0);
    plant(g, 16, l, [.16, .38, .16], rnd, { w: .032, fall: 1.1 }); g.pop(); g.set(cloth([.6, .5, .36])); for (let i = 0; i < 3; i++) { const a = i * 2.09; g.tube([[cos(a) * .105, .11, sin(a) * .105], [0, 2.84 - y, 0]], .003, 3); } g.pop(); }
 for (const [x, r, l] of [[1.62, .045, .13], [1.80, .035, .09], [2.80, .05, .15]]) { g.push(x, DORMER.y0 + .008, R.z1 - .10); g.set({ l: 'plaster', c: [.64, .30, .18].map(v => v * rnd(.8, 1.1)), u: 6 }); g.lathe([[.001, 0], [r * .7, 0], [r, r * 1.5], [r * .86, r * 1.5], [.001, r * 1.3]], 12, { keep: 1 });
    g.push(0, r * 1.35, 0); plant(g, 9, l, [.18, .42, .16], rnd, { w: .018, fall: .1 }); g.pop().pop(); }
  g.push(3.28, 0, 2.86, 0, .13); g.set(wood([.66, .44, .24])).cyl(.011, .011, 1.15, 7); g.set({ l: 'knit', c: [.74, .56, .26], u: 3 }); g.lathe([[.10, 0], [.085, .12], [.03, .26], [.018, .30]], 12); g.pop();
  // the string with the small bulbs from tie to tie
 { g.set(paint([.04, .05, .04])); for (const [a, b] of [[[-3.31, 2.80, -1.2], [-1.31, 2.80, .35]], [[-1.31, 2.80, .35], [.69, 2.80, -1.1]], [[.69, 2.80, -1.1], [3.27, 2.80, .3]]]) { const P = sag(a, b, .24, 16); g.tube(P, .004, 3);
    for (let i = 1; i < 16; i += 2) { g.push(P[i][0], P[i][1] - .024, P[i][2]); g.set({ l: 'plastic', c: [1, .70, .34], g: 3.4 }); g.sphere(.015, 7, 5, 1.3); g.set(paint([.05, .05, .04])); g.push(0, .016, 0).cyl(.008, .006, .014, 5).pop().pop(); } } }
}
// a round rug plaited from old cloth
function rug(W) {
 const Q = RUG, g = new Geo(9), T = [[.42, .10, .08], [.70, .60, .44], [.11, .22, .26], [.72, .42, .12], [.42, .10, .08], [.74, .66, .50], [.10, .20, .24]], n = 13; g.set({ l: 'pile', c: [1, 1, 1], u: 2.4 });
    g.surf((u, v) => { const r = u, a = v * PI * 2, k = (u * n) % 1; return [Q.x + cos(a) * r * Q.rx, .008 + .013 * Math.sqrt(max(0, sin(k * PI))) * (u < .999 ? 1 : 0), Q.z - sin(a) * r * Q.rz]; }, n * 4, 72,
    { both: false, size: [2, 9], col: (u, v) => { const i = min(n - 1, u * n | 0), k = .86 + .14 * sin(v * 420 + i * 2) + .06 * sin(v * 37 + i * 5); return T[i % T.length].map(q => q * k); } }); W.add(g, { cast: false, cells: [3, 3] });
}
// what stops you, and what can be stood on
function solid(S) {
 const cam = { cam: false }, box = (x, z, w, d, h, o) => S.box(x, z, w, d, { y0: 0, y1: h, ...cam, ...o }); for (const [x, z, w, d] of [[0, R.z0 - .5, 10, 1], [0, R.z1 + .5, 10, 1], [R.x0 - .5, 0, 1, 8], [R.x1 + .5, 0, 1, 8]]) S.box(x, z, w, d, { y0: -1, y1: 5 }); const d = SHELF.d - .04;
    box((SHELF.x0 + R.x1) / 2, R.z0 + d / 2, R.x1 - SHELF.x0, d, 1.5); box(R.x1 - d / 2, (R.z0 + SHELF.z1) / 2, d, SHELF.z1 - R.z0, 1.5);
 box(CASE.x, CASE.z, CASE.d + .1, CASE.w, 2.2); box(SEAT.x - .02, SEAT.z, .78, SEAT.w, .5); box(STOVE.x, STOVE.z, STOVE.w, STOVE.d, 1.4); box(CHAIR.x, CHAIR.z, .86, .84, .62, { ry: CHAIR.ry }); S.post(TABLE.x, TABLE.z, .22, { y0: 0, y1: .7 }); S.post(STAND.x, STAND.z, .12, { y0: 0, y1: 1.4 });
    box(CABINET.x, CABINET.z, CABINET.w, CABINET.d, 1.45); box(DESK.x, DESK.z, DESK.w, DESK.d, .85); S.post(STOOL.x, STOOL.z, .17, { y0: 0, y1: .5 }); S.post(-3.45, 2.42, .25, { y0: 0, y1: .4 }); S.post(-4.12, 1.78, .22, { y0: 0, y1: .8 }); box(3.28, 2.86, .2, .2, 1.2);
}
