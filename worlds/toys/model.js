// The toy room as a model for the shelf room: everything in one drawer, with the great domino chain curling through it.
import { col } from '../shelf/tiny.js';
const { sin, cos, PI, abs, atan2, max } = Math, C = [[.95, .13, .09], [1.15, .66, .07], [.12, .46, .24], [.10, .30, .72], [.90, .34, .10]];
export const model = {
  lamp: [1, .80, .48], high: .125, lift: .46, day: { sun: [.52, .80, .42], col: [1.7, 1.28, .82], up: [.36, .40, .50], down: [.24, .18, .14] }, notes: [74, 71, 67, 69, 71], air: { chords: 'G | D/F# | C/E | G', tune: 'd5q b4q g4q | a4h b4q | c5q e5q d5q | b4h.' },
  build(K) {
    const b = K.box, g = K.g, W = .56, D = .37, h = .120, wood = (c, o) => ({ l: 'beech', c, u: 3, r: -.06, ...o });
    // the drawer: dovetailed, with a painted front and a china knob
   b.set(wood([.70, .46, .26])); for (const [x, z, w, d] of [[0, -D / 2, W, .014], [-W / 2, 0, .014, D], [W / 2, 0, .014, D]]) b.push(x, h / 2 + .004, z).box(w + .014, h, d, .003).pop(); b.push(0, .006, 0).box(W, .010, D, 0).pop(); b.set(wood([.50, .72, .70], { l: 'plastic', r: .05 }));
      b.push(0, h * .37, D / 2 + .004).box(W + .036, h * .74, .020, .005).pop(); b.set(wood([.86, .84, .74], { l: 'plastic', r: .05 })); b.push(0, h * .37, D / 2 + .0145).box(W - .05, h * .46, .004, .003).pop(); b.set({ l: 'plastic', c: [1.15, 1.1, 1.0], r: -.3 });
      for (const x of [-.14, .14]) { b.push(x, h * .37, D / 2 + .030).sphere(.0165, 13, 9).pop(); b.push(x, h * .37, D / 2 + .016, 0, PI / 2).cyl(.007, .007, .012, 9).pop(); } b.set({ l: 'plastic', c: [1, .16, .10], r: -.2 }); for (const x of [-.14, .14]) b.push(x, h * .37, D / 2 + .046).sphere(.004, 7, 5).pop();
    b.set(wood([.86, .66, .42])); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.push(s * (W / 2 + .0072), .020 + i * .028, -D / 2 + .002).box(.001, .014, .018, 0).pop();
    // striped paper on its floor and walls
   const y = .022; g.set({ l: 'card', c: [.30, .56, .54], u: 4 }); g.patch([-W / 2 + .007, y, D / 2 - .006], [W - .014, 0, 0], [0, 0, -D + .012], .05);
      for (let i = 0; i < 14; i++) { g.set({ l: 'card', c: [.86, .84, .72], u: 4 }); g.patch([-W / 2 + .018 + i * .039, y + .0006, D / 2 - .007], [.008, 0, 0], [0, 0, -D + .014], .06); } g.set({ l: 'card', c: [.80, .62, .34], u: 4 }); g.patch([-W / 2 + .008, y, -D / 2 + .0078], [W - .016, 0, 0], [0, h - .020, 0], .05);
      g.patch([-W / 2 + .0078, y, D / 2 - .007], [0, 0, -D + .014], [0, h - .020, 0], .05); g.patch([W / 2 - .0078, y, -D / 2 + .007], [0, 0, D - .014], [0, h - .020, 0], .05);
    // the rug, and the chain of dominoes over it. The last ones have begun to lean
   g.set({ l: 'pile', c: [1, 1, 1], u: 7 }); g.push(-.03, y + .0014, .035).surf((u, v) => [cos(v * PI * 2) * u * .125, .001, -sin(v * PI * 2) * u * .080], 8, 28, { both: false, col: u => u > .86 ? [.95, .9, .75] : u > .70 ? [.12, .40, .68] : u > .50 ? [.95, .9, .75] : [.14, .48, .78] }).pop();
      const N = 21, path = t => [-.215 + t * .36 + .0 * t, .055 + .085 * sin(t * 5.6 + .4)]; for (let i = 0; i < N; i++) { const t = i / (N - 1), [x, z] = path(t), [p, q] = path(t + .01), a = atan2(p - x, q - z), f = i > N - 5 ? (i - N + 5) * .20 : 0; g.push(x, y + .002, z, a, f);
      g.set({ l: 'plastic', c: C[i % 5], r: -.16 }); g.push(0, .026, 0).box(.027, .052, .0078, .002).pop(); g.set(col('plastic', [1.2, 1.15, 1.05])); g.push(0, .026, .0042).box(.021, .0014, .0005, 0).pop();
      for (const [e, k] of [[-.006, .038], [.006, .038], [0, .013], [-.006, .013], [.006, .013]].slice(0, 2 + i % 4)) g.patch([e - .0019, k - .0019, .0043], [.0038, 0, 0], [0, .0038, 0]); g.pop(); }
    // a tower of blocks, a ball, a bed with a striped cover, a dolls' house at the back
   for (const [x, z, yy, r, i, s] of [[.205, .085, 0, .3, 0, .044], [.240, .040, 0, -.2, 3, .044], [.216, .066, .044, .15, 1, .042], [.222, .062, .086, .6, 2, .036]]) { g.set({ l: 'beech', c: C[i].map(v => v * .9), u: 5 }); g.push(x, y + yy + s / 2, z, r).box(s, s, s, .004); g.set(col('plastic', [1.2, 1.1, .9]));
      for (const f of [0, PI / 2]) g.push(0, 0, 0, f).push(0, 0, s / 2 + .0004); g.box(s * .60, s * .60, .0006, 0); g.set({ l: 'plastic', c: C[(i + 2) % 5] }); g.push(0, 0, .0006).box(s * .16, s * .42, .0005, 0).pop(); g.pop().pop().pop().pop(); g.pop(); } g.set({ l: 'plastic', c: [1, 1, 1], r: -.2 });
      g.push(-.215, y + .030, .125, .4, .5).sphere(.028, 16, 10, 1, u => Math.floor(u * 8) % 2 ? [1.2, .14, .09] : [1.2, 1.12, .95]).pop();
   g.push(-.175, y, -.105, .06); g.set(wood([.62, .32, .15])); for (const [x, hh] of [[-.075, .062], [.075, .044]]) g.push(x, hh / 2, 0).box(.006, hh, .082, .003).pop(); g.push(0, .018, 0).box(.150, .010, .076, .001).pop(); g.set({ l: 'fabric', c: [1.15, 1.08, .95], u: 7 });
      g.push(-.052, .034, 0).sphere(.022, 10, 6, .4).pop(); g.set({ l: 'knit', c: [1, 1, 1], u: 10 });
      g.surf((u, v) => { const a = (v - .5) * 2, k = abs(a) ** 5; return [-.030 + u * .106, .035 + .002 * sin(u * 21) - k * .024, -a * (.036 + .006 * k)]; }, 16, 10, { both: false, col: u => C[Math.floor(u * 7.9) % 5].map(v => v * .85) }); g.pop();
   g.push(.085, y, -.130, -.05); g.set({ l: 'plastic', c: [.95, .80, .70] }); g.push(0, .042, 0).box(.110, .084, .050, .002).pop(); g.set({ l: 'shingle', c: [.62, .20, .14], u: 8 }); for (const s of [-1, 1]) g.push(s * .030, .104, 0, 0, 0, -s * .72).box(.088, .004, .060, .001).pop();
      g.set({ l: 'plastic', c: [.95, .80, .70] }); g.push(0, .084, .025).quad([-.055, 0, 0], [.055, 0, 0], [0, .048, 0], [0, .048, 0]).pop();
      for (const [x, yy] of [[-.032, .060], [.032, .060], [-.032, .022], [.032, .022], [0, .060]]) { g.set({ l: 'plastic', c: [1.2, 1.15, 1.05] }); g.push(x, yy, .0252).box(.021, .025, .001, 0).pop(); g.set({ l: 'plastic', c: [1, .70, .34], g: 2.0 }); g.push(x, yy, .0259).box(.016, .020, .0006, 0).pop();
      } g.set({ l: 'plastic', c: [.12, .42, .38] }); g.push(0, .016, .0256).box(.018, .032, .001, 0).pop(); g.pop();
    // a tin train on its oval, and a spinning top
   g.set(col('plastic', [.55, .55, .58], { m: .8 })); for (const k of [.93, 1.07]) g.push(.125, y + .0026, .098).tube(Array.from({ length: 25 }, (_, i) => [cos(i / 24 * PI * 2) * .062 * k, 0, sin(i / 24 * PI * 2) * .050 * k]), .0012, 4, { keep: 1 }).pop(); const t = K.part(1);
      for (let i = 0; i < 3; i++) { const a = i * .44; t.push(cos(a) * .062, 0, -sin(a) * .050, a); t.set({ l: 'plastic', c: C[[0, 3, 1][i]], r: -.2 });
      if (!i) { t.push(0, .012, .003, 0, PI / 2).push(0, -.010, 0).cyl(.0065, .0065, .020, 9).pop().pop(); t.push(0, .0145, -.009).box(.015, .017, .010, .001).pop(); t.set(col('plastic', [.05, .05, .06])); t.push(0, .018, .009).cyl(.0024, .0032, .009, 7).pop(); } else t.push(0, .0115, 0).box(.014, .011, .022, .002).pop();
      t.set(col('rubber', [.04, .04, .04])); for (const z of [-.007, .007]) t.push(0, .0042, z, 0, 0, PI / 2).push(0, -.0072, 0).cyl(.0042, .0042, .0144, 8).pop().pop(); t.pop(); }
    const s = K.part(2); s.set({ l: 'plastic', c: [1, 1, 1], r: -.24 }); s.lathe([[.001, 0], [.004, .006], [.022, .020], [.020, .027], [.006, .032], [.003, .034], [.003, .048], [.005, .050], [.001, .053]], 16, { keep: 1, col: (u, v) => v > .5 ? [1.2, .8, .2] : C[Math.floor(u * 8) % 4] });
    K.specks({ kind: 'fly', n: 12, at: [0, .16, .03], size: .0024, box: [.20, .06, .12], c: [1.2, 1.0, .7] });
    return (P, q) => { P[0].set(.125, y + .002, .098, q * .95); P[1].set(-.030 + .012 * cos(q * .8), y + .002, .118 + .010 * sin(q * .9), q * 11, .10 * sin(q * 2.2), .10 * cos(q * 2.2)); }; void max;
  }
};
