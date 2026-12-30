// The summer park as a model for the shelf room: packed in a picnic hamper, with the avenue along its back edge.
import { col, land, tree, house } from '../shelf/tiny.js';
const { sin, cos, PI, hypot, abs, exp, max } = Math;
export const model = {
  lamp: [1, .86, .48], high: .20, lift: .28, day: { sun: [-.45, .8, .5], col: [1.75, 1.5, 1.0], up: [.40, .55, .72], down: [.20, .26, .10] }, notes: [71, 74, 79, 78, 76], air: { chords: 'G | C | Am7 | D7', tune: 'b4q d5q g5q | e5h c5q | a4q. b4e c5q | d5h.' },
  build(K) {
    const b = K.box, g = K.g, w = .54, d = .36, sq = (a, W, D) => { const q = v => Math.sign(v) * abs(v) ** .5; return [q(cos(a)) * W / 2, -q(sin(a)) * D / 2]; }, ring = (y, k) => Array.from({ length: 28 }, (_, i) => { const [x, z] = sq(i / 28 * PI * 2, w * k, d * k); return [x, y, z]; });
    // the hamper: woven sides, thick plaited rims, a lid propped open, two straps
    b.set({ l: 'knit', c: [.74, .46, .22], u: 7 }); b.loft([ring(0, .90), ring(.06, .95), ring(.128, 1)], { caps: false, size: [1.6, .13] }); b.set({ l: 'knit', c: [.60, .34, .15], u: 12 }); for (const [y, k, r] of [[.132, 1, .0115], [.008, .905, .009]]) b.tube([...ring(y, k), ring(y, k)[0]], r, 6, { keep: 1, closed: false });
   b.push(0, .137, -d / 2 - .004, 0, -.20); b.set({ l: 'knit', c: [.74, .46, .22], u: 7 }); const lid = z => Array.from({ length: 28 }, (_, i) => { const [x, y] = sq(i / 28 * PI * 2, w, .30); return [x, .152 - y, z]; }); b.loft([lid(.012), lid(-.012)], { size: [1.6, .03] });
      b.set({ l: 'knit', c: [.60, .34, .15], u: 12 }); b.tube([...lid(0), lid(0)[0]], .011, 6, { keep: 1 }); b.pop(); b.set({ l: 'fabric', c: [.34, .13, .06], u: 5, r: -.2 });
      for (const x of [-.14, .14]) { b.push(x, .07, d / 2 - .002, 0, .06).box(.024, .13, .006, .002).pop(); b.set({ l: 'plastic', c: [1, .7, .3], m: .62, r: -.14 }); b.push(x, .085, d / 2 + .006).box(.030, .022, .004, .002).pop(); b.set({ l: 'fabric', c: [.34, .13, .06], u: 5, r: -.2 }); }
    // a checked cloth hanging over the front
   const chk = (i, j) => i % 2 && j % 2 ? [.62, .05, .05] : i % 2 || j % 2 ? [.80, .36, .34] : [.95, .91, .84];
      for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { b.set({ l: 'fabric', c: chk(i, j), u: 6 }); const P = (u, v) => { const x = -.105 + u * .021 + .03, t = v * .021, q = max(0, t - .030), z = d / 2 - .02 + Math.min(t, .030) + .010 * sin(u * 1.4) * q * 9; return [x + .0, .146 - q * .95 - .0 * u + .002 * sin(u), z];
      }; b.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)); }
    // lawns, a path, a pond, and the avenue behind
    const H = (x, z) => .128 + .030 * exp(-((x + .15) ** 2 + (z - .02) ** 2) / .010) + .014 * exp(-((x - .16) ** 2 + (z + .02) ** 2) / .006) - .016 * exp(-((x - .075) ** 2 * .7 + (z - .085) ** 2) / .0016), path = (x, z) => abs(z - .030 - .035 * sin(x * 11)), road = z => z < -.070 && z > -.118;
   g.push(0, 0, 0); g.set(col('hedge', [1, 1, 1], { u: 3 })); land(g, .515, .335, (x, z) => road(z) || z <= -.118 ? .128 : H(x, z),
      (x, z) => road(z) ? abs(z + .094) < .003 && Math.floor(x * 40) % 2 ? [1.2, 1.1, .8] : [.20, .20, .22] : z <= -.118 ? [.8, .76, .7] : path(x, z) < .011 ? [1.1, .86, .56] : [.36 + .1 * sin(x * 40), .72 + .12 * sin(x * 60 + z * 30), .16], { n: 32, m: 22 }); g.set({ l: 'plastic', c: [.10, .38, .50], r: -.36, u: 2 });
      g.push(.075, .1235, .085).surf((u, v) => [cos(v * PI * 2) * u * .058, 0, -sin(v * PI * 2) * u * .040], 2, 18, { both: false }).pop();
   [[-.17, .075, [.62, .26, .18], [3, 4]], [-.085, .088, [.86, .80, .70], [3, 5]], [.005, .070, [.55, .24, .15], [3, 4]], [.09, .100, [.72, .60, .42], [3, 6]], [.178, .078, [.60, .22, .16], [3, 4]]].forEach(([x, h, c, n], i) => { g.push(x, .128, -.140);
      house(g, .080, h, .036, c, { flat: 1, win: n, lit: [.50, .66, .80], glow: .15, wall: 'plaster', u: 6 }); g.set(col('fabric', i % 2 ? [.95, .9, .8] : [.75, .10, .08])); g.push(0, .026, .026, 0, .5).box(.066, .002, .020, 0).pop(); g.pop(); });
   for (const [x, z, s, c] of [[-.175, .055, .20, [.22, .56, .10]], [-.075, -.030, .16, [.36, .70, .14]], [.185, .030, .17, [.26, .60, .12]], [.215, .115, .11, [.42, .74, .16]], [-.215, .125, .12, [.34, .64, .12]], [.09, -.035, .13, [.24, .54, .12]]]) { g.push(x, H(x, z) - .004, z);
      tree(g, s, c, { r: K.r, blobs: [[0, .66, 0, .30], [.20, .54, .05, .20], [-.18, .58, -.04, .21], [.02, .84, .02, .18]] }); g.pop(); }
    // a striped umbrella over a cart, a bench, a lamp or two
   g.push(-.02, H(-.02, .09), .09); g.set(col('plastic', [.9, .88, .8])); g.push(0, .014, 0).box(.034, .018, .020, .003).pop(); g.cyl(.0012, .0012, .055, 4, 0); g.push(0, .050, 0).lathe([[.034, 0], [.020, .012], [.001, .018]], 12, { keep: 1, col: u => Math.floor(u * 6) % 2 ? [1.3, .85, .08] : [1.1, .12, .06] });
      g.pop().pop(); for (const [x, z] of [[-.12, .115], [.13, .03]]) { g.set(col('beech', [.5, .28, .12])); g.push(x, H(x, z) + .010, z, .3).box(.036, .003, .012, 0); g.push(0, .009, -.006).box(.036, .010, .002, 0).pop(); g.pop(); }
    // a yellow cab, and a kite
   const c = K.part(1); c.set({ l: 'plastic', c: [1.5, .92, .06], r: -.2 }); c.push(0, .011, 0).box(.046, .010, .019, .003).pop(); c.push(-.002, .019, 0).box(.024, .010, .016, .003).pop(); c.set({ l: 'plastic', c: [.05, .07, .10], r: -.3 }); c.push(-.002, .0195, 0).box(.0245, .006, .0164, 0).pop();
      c.set(col('rubber', [.03, .03, .03])); for (const x of [-.014, .014]) c.push(x, .006, -.0098, 0, PI / 2).cyl(.0055, .0055, .0196, 8).pop(); const k = K.part(2); k.set(col('fabric', [1.4, .20, .10], { g: .2 })); k.quad([0, .020, 0], [-.013, .004, 0], [0, -.016, .004], [.013, .004, 0]);
      k.quad([.013, .004, 0], [0, -.016, .004], [-.013, .004, 0], [0, .020, 0]); k.set(col('fabric', [1.2, .9, .2])); k.tube([[0, -.016, .004], [.004, -.03, 0], [-.004, -.044, .003], [.003, -.058, 0]], .0016, 3, { keep: 1 });
    K.specks({ kind: 'fly', n: 14, at: [0, .24, .02], size: .0028, box: [.22, .07, .13], c: [1.1, 1.0, .6] });
    return (P, t) => { const u = (t * .10) % 1, x = -.30 + u * .60; P[0].set(x, .1285 - (abs(x) > .235 ? .05 : 0), -.083, 0, 0, 0, abs(x) > .235 ? .001 : 1); P[1].set(.10 + .035 * sin(t * .7), .335 + .018 * sin(t * 1.1), .02 + .03 * cos(t * .6), .3 * sin(t * .5), -.25, .35 * sin(t * .9)); }; void hypot;
  }
};
