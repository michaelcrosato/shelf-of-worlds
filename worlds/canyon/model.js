// The canyon rally as a model for the shelf room: red rock country in an old suitcase, with the evening sky in its lid.
import { col, land, crag } from '../shelf/tiny.js';
const { sin, cos, PI, abs, exp, hypot, atan2, max } = Math;
// the road: an uneven loop
const RX = .185, RZ = .095, on = a => { const k = 1 + .14 * sin(a * 3 + .6); return [cos(a) * RX * k, sin(a) * RZ * k + .012]; };
export const model = {
  lamp: [1, .56, .30], high: .215, lift: .30, day: { sun: [-.58, .62, .55], col: [2.25, 1.40, .78], up: [.40, .42, .62], down: [.42, .20, .11] }, notes: [71, 69, 67, 64, 67], air: { chords: 'Em | G | A | Bm', tune: 'b4q a4q g4q | b4q. d5e g5q | e5q. d5e c#5q | b4h.' },
  build(K) {
    const b = K.box, g = K.g, W = .56, D = .36, h = .125, hide = { l: 'fabric', c: [.36, .15, .06], u: 3, r: -.18 }, brass = { l: 'plastic', c: [1, .70, .32], m: .62, r: -.14 }, strap = { l: 'fabric', c: [.62, .34, .14], u: 6, r: -.2 };
    // the case, its corners, straps, handle and the labels of places it has been; the lid leans back on two stays
   b.set(hide); for (const [x, z, w, d] of [[0, D / 2, W, .012], [0, -D / 2, W, .012], [-W / 2, 0, .012, D], [W / 2, 0, .012, D]]) b.push(x, h / 2, z).box(w + .012, h, d, .005).pop(); b.push(0, .006, 0).box(W, .012, D, 0).pop(); b.set(brass);
      for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [.012, h - .010]) b.push(x * W / 2, y, z * D / 2).sphere(.0165, 9, 6).pop(); b.set(strap);
      for (const x of [-.17, .17]) { b.push(x, h / 2, D / 2 + .008).box(.026, h + .004, .005, .002).pop(); b.set(brass); b.push(x, h * .62, D / 2 + .012).box(.034, .024, .004, .002).pop(); b.set(strap);
      } b.tube([[-.055, h * .62, D / 2 + .008], [-.050, h * .60, D / 2 + .034], [.050, h * .60, D / 2 + .034], [.055, h * .62, D / 2 + .008]], .0075, 7, { keep: 1 });
   [[-.095, .055, .2, [.80, .66, .30], [.62, .12, .08]], [.100, .060, -.12, [.20, .42, .46], [.9, .82, .6]], [.225, .066, .1, [.86, .80, .66], [.10, .22, .42]], [-.225, .070, -.2, [.70, .20, .12], [.95, .85, .6]]].forEach(([x, y, r, c, d]) => { b.set({ l: 'card', c, u: 5 }); b.push(x, y, D / 2 + .0072, 0, 0, r);
      b.box(.050, .034, .001, 0); b.set({ l: 'card', c: d, u: 5 }); b.push(0, .002, .0008).box(.030, .010, .0006, 0).pop(); b.pop(); });
   b.push(0, h, -D / 2 - .004, 0, -.13); b.set(hide); b.push(0, .165, -.022).box(W + .012, .335, .012, .006).pop(); for (const x of [-1, 1]) b.push(x * W / 2, .165, 0).box(.012, .335, .045, .005).pop(); b.push(0, .328, 0).box(W, .012, .045, .005).pop(); b.set(brass);
      for (const x of [-1, 1]) b.push(x * W / 2, .326, .0).sphere(.017, 9, 6).pop(); b.pop();
    // the sky in the lid: deep blue down to a burning edge, a sun, a line of far rocks
   g.push(0, h, -D / 2 - .004, 0, -.13); const zz = -.0150; g.set({ l: 'fabric', c: [1, 1, 1], g: .62, u: 4 }); g.surf((u, v) => [(u - .5) * (W - .014), .004 + v * .318, zz], 10, 12, { both: false, col: (u, v) => { const k = max(0, 1 - v * 1.5); return [.05 + 1.0 * k ** 1.3, .09 + .46 * k ** 1.6, .26 + .05 * k]; } });
      g.set({ l: 'plastic', c: [1.3, .86, .36], g: 1.6 }); g.push(.120, .100, zz + .001, 0, PI / 2).cyl(.024, .024, .001, 20).pop(); g.set({ l: 'strata', c: [.52, .17, .13], u: 5 });
      g.push(0, 0, zz + .002).extrude([[-.27, 0], [.27, 0], [.27, .060], [.21, .064], [.20, .050], [.14, .052], [.13, .036], [.06, .040], [.05, .078], [-.01, .080], [-.02, .046], [-.09, .044], [-.10, .104], [-.17, .108], [-.18, .050], [-.27, .054]], .003).pop(); g.pop();
    // the desert, its road, its rocks
   const near = (x, z) => { const a = atan2((z - .012) / RZ, x / RX), [p, q] = on(a); return hypot(x - p, (z - q) * 1.1); }, H = (x, z) => .098 + .010 * sin(x * 16 + 2) * cos(z * 19) * (near(x, z) > .03 ? 1 : .3) + .016 * exp(-((x + .20) ** 2 + (z + .11) ** 2) / .006); g.set({ l: 'rock', c: [1, 1, 1], u: 3, r: .1 });
      land(g, W - .014, D - .014, H, (x, z) => { const r = near(x, z); return r < .017 ? [1.32, .96, .64] : r < .023 ? [.86, .42, .22] : [1.10 + .12 * sin(x * 50 + z * 31), .56, .30]; }, { n: 32, m: 22 });
   const T = { l: 'strata', u: 5, col: (u, v) => { const k = .82 + .26 * sin(v * 31 + sin(u * 9)); return [.98 * k, .40 * k, .22 * k]; } }, butte = [[1.5, 0], [1.22, .12], [1.0, .22], [.92, .52], [.88, .55], [.80, .84], [.84, .88], [.76, .98], [.001, 1]];
      for (const [x, z, r, q, s] of [[-.195, -.110, .052, .175, 3], [-.062, -.130, .036, .118, 9], [.192, -.118, .062, .100, 4], [.012, .008, .040, .088, 6], [.082, .020, .022, .056, 12], [-.070, .018, .018, .040, 15]]) { g.push(x, H(x, z) - .010, z, s);
      crag(g, r, q, [.95, .40, .22], { n: 11, seed: s, shape: butte, rough: .28, ...T }); g.pop(); }
   g.set({ l: 'strata', c: [1.0, .42, .24], u: 6 }); g.push(.085, .096, -.125, .3); g.tube([[-.032, 0, 0], [-.030, .040, 0], [-.014, .066, 0], [.010, .066, .002], [.026, .040, .002], [.030, 0, .002]], t => .0125 - .004 * sin(t * PI), 7, { keep: 1 }); g.pop(); g.set(col('hedge', [.22, .42, .20], { u: 12 }));
      for (const [x, z, s] of [[-.245, .120, 1.2], [.240, .055, 1], [-.030, .150, .9], [-.250, -.020, .8], [.150, .150, 1.1]]) { g.push(x, H(x, z), z, x * 9, 0, 0, s); g.tube([[0, 0, 0], [0, .034, 0]], .0042, 6, { keep: 1 }); g.push(0, .034, 0).sphere(.0042, 6, 4).pop();
      g.tube([[0, .014, 0], [.010, .015, 0], [.011, .026, 0]], .003, 5, { keep: 1 }); g.tube([[0, .018, 0], [-.009, .019, 0], [-.010, .028, 0]], .0028, 5, { keep: 1 }); g.pop(); }
    // flags over the start, and the car
    { const [x, z] = on(PI / 2); g.set(col('beech', [.8, .7, .5])); for (const s of [-1, 1]) g.push(x, .098, z + s * .026).cyl(.0016, .0016, .040, 5).pop(); for (let i = 0; i < 6; i++) { g.set(col('fabric', i % 2 ? [.06, .06, .07] : [1.3, 1.25, 1.15])); g.push(x, .131, z - .0217 + i * .0087).box(.002, .012, .0087, 0).pop(); } }
   const c = K.part(1), S = 1.15; c.push(0, 0, 0, 0, 0, 0, S); c.set({ l: 'plastic', c: [1.45, .36, .05], r: -.24 }); c.push(0, .0095, 0).box(.020, .009, .042, .003).pop(); c.push(0, .0165, -.003).box(.0165, .0085, .021, .003).pop(); c.push(0, .0165, -.020).box(.018, .0015, .005, 0).pop();
      c.set({ l: 'plastic', c: [.04, .05, .07], r: -.3 }); c.push(0, .0170, -.003).box(.0171, .005, .0185, 0).pop(); c.push(0, .0165, -.003).box(.0140, .0055, .0216, 0).pop(); c.set(col('plastic', [1.4, 1.3, 1.1])); c.push(0, .0142, .012).box(.008, .0004, .014, 0).pop(); c.set({ l: 'plastic', c: [1, .9, .6], g: 6 });
      for (const x of [-.0062, -.0021, .0021, .0062]) c.push(x, .0115, .0214).sphere(.0016, 5, 3).pop(); c.set(col('rubber', [.03, .03, .03])); for (const x of [-.0098, .0098]) for (const z of [-.0125, .013]) c.push(x, .0052, z, 0, 0, PI / 2).push(0, -.0025, 0).cyl(.0054, .0054, .005, 9).pop().pop(); c.pop();
    const d = K.part(2); for (let i = 0; i < 7; i++) { d.set({ l: 'plaster', c: [1.15, .74, .46], u: 8 }); d.push(.004 * sin(i * 3), .005 + i * .0022, -.024 - i * .0085, i).sphere(.0040 + i * .0014, 6, 4, .7).pop(); }
    K.specks({ kind: 'smoke', n: 16, at: [0, .118, .012], size: .016, box: [.20, .016, .10], c: [.85, .52, .32] });
    return (P, t) => { const a = -t * .85, [x, z] = on(a), [x2, z2] = on(a - .06), r = atan2(x2 - x, z2 - z); P[0].set(x, .0995 + .001 * abs(sin(t * 19)), z, r + .22, 0, .03 * sin(t * 13)); P[1].set(x, .099, z, r + .05, 0, 0, .85 + .3 * abs(sin(t * 7))); };
  }
};
