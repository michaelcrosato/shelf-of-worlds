// The moon base as a model for the shelf room: under a glass bell, with the Earth on a wire and stars on dark velvet behind.
import { col, land } from '../shelf/tiny.js';
const { sin, cos, PI, hypot, max, min, sqrt } = Math, PITS = [[.085, .072, .030], [-.120, .040, .026], [-.020, .128, .020], [.135, -.030, .018], [.030, .030, .013], [-.070, .105, .012], [.118, .110, .014]];
export const model = {
  lamp: [.80, .90, 1], high: .225, lift: .26, day: { sun: [.72, .50, .50], col: [1.75, 1.68, 1.6], up: [.045, .06, .10], down: [.13, .13, .14] }, notes: [86, 83, 81, 83], air: { chords: 'G | Em | Cmaj7 | D', tune: 'd5h b5q | g5h e5q | b4q e5q g5q | f#5h.' },
  build(K) {
    const b = K.box, g = K.g, G = K.glass, R = .196, y0 = .068;
   b.set({ l: 'beech', c: [.10, .055, .045], u: 3, r: -.28 }); b.lathe([[.001, 0], [.218, 0], [.226, .010], [.220, .026], [.206, .034], [.204, .046], [.212, .056], [.208, .064], [.001, .064]], 36, { keep: 1 }); b.set({ l: 'plastic', c: [1, .72, .34], m: .62, r: -.14 });
      b.push(0, .060, 0).lathe([[R + .001, 0], [R + .010, .001], [R + .010, .008], [R + .001, .010]], 36, { keep: 1 }).pop(); b.push(0, .456, 0).lathe([[.006, 0], [.013, .006], [.016, .016], [.010, .027], [.001, .031]], 12, { keep: 1 }).pop();
    G.set({ l: 'plastic', c: [.90, .96, 1], r: 0 }); G.lathe([[R, .068], [R, .285], ...Array.from({ length: 9 }, (_, i) => { const a = (i + 1) / 9 * PI / 2; return [max(.001, cos(a) * R), .285 + sin(a) * .172]; })], 34, { keep: 1 });
    // the ground: old bowls inside bowls
   const H = (x, z) => { let y = y0 + .006 + .007 * sin(x * 17 + 1) * cos(z * 14); for (const [a, c, r] of PITS) { const d = hypot(x - a, z - c) / r; if (d < 1.6) y += d < 1 ? -r * .42 * (1 - d * d) + r * .15 * d ** 4 : r * .15 * max(0, 1 - (d - 1) / .6); } return y; }; g.set(col('plaster', [1, 1, 1], { u: 6, r: .1 }));
      land(g, R * 1.97, R * 1.97, H, (x, z, y) => { const k = .52 + 6 * (y - y0) + .05 * sin(x * 90) * sin(z * 80); return [k * .96, k * .96, k]; }, { round: 1, n: 15, m: 38 });
    // velvet with stars, half way round
   g.set({ l: 'fabric', c: [.010, .012, .026], u: 6 }); g.surf((u, v) => { const a = PI - .22 - u * (PI - .44), t = v, r = (R - .008) * (t < .66 ? 1 : sqrt(max(.02, 1 - ((t - .66) / .40) ** 2))); return [cos(a) * r, y0 + t * .345, -sin(a) * r]; }, 22, 10, { both: false });
      for (let i = 0; i < 80; i++) { const a = .30 + K.rnd() * (PI - .60), t = K.rnd(.10, .92), r = (R - .011) * (t < .66 ? 1 : sqrt(max(.02, 1 - ((t - .66) / .40) ** 2))), s = K.rnd(.0007, .0017), x = cos(a) * r, z = -sin(a) * r, y = y0 + t * .345; g.set({ l: 'plastic', c: i % 5 ? [1, 1, 1] : [1, .8, .5], g: K.rnd(2, 6) });
      g.push(x, y, z, PI / 2 + a).quad([-s, 0, 0], [0, -s, 0], [s, 0, 0], [0, s, 0]).pop(); g.push(x, y, z, a - PI / 2).quad([-s, 0, 0], [0, -s, 0], [s, 0, 0], [0, s, 0]).pop(); }
    // the base: a big dome, two small ones, tubes between them, a glass house with green in it, a dish and a mast
   const white = { l: 'plastic', c: [.82, .81, .80], r: .05, u: 5 }, dome = (x, z, r, on) => { const y = H(x, z) - .004; g.push(x, y, z); g.set(white);
      g.lathe([[r, 0], [r, r * .30], ...Array.from({ length: 6 }, (_, i) => { const a = (i + 1) / 6 * PI / 2; return [max(.001, cos(a) * r), r * .30 + sin(a) * r * .84]; })], 18, { keep: 1 }); g.set({ l: 'plastic', c: [1.1, .42, .06], r: -.1 });
      g.push(0, r * .16, 0).lathe([[r + .0006, 0], [r + .0016, .001], [r + .0016, r * .10], [r + .0006, r * .11]], 18, { keep: 1 }).pop();
      if (on) for (let i = -2; i < 3; i++) { const a = i * .40; g.set({ l: 'plastic', c: [1, .74, .36], g: 4 }); g.push(sin(a) * (r * .965), r * .52, cos(a) * (r * .965), a, -.26).box(r * .24, r * .17, .002, 0).pop(); } g.pop(); };
   dome(-.036, -.066, .070, 1); dome(.070, -.090, .042, 1); dome(-.136, -.038, .036, 1); g.set(white); const Y = H(0, -.06) + .012; g.push(.012, Y, -.068, 0, 0, PI / 2 + .02).push(0, -.03, 0).cyl(.0115, .0115, .060, 10).pop().pop();
      g.push(-.090, Y - .002, -.042, 0, 0, PI / 2).push(0, -.03, 0).cyl(.0105, .0105, .060, 10).pop().pop(); g.push(-.040, H(-.04, 0) + .010, .008).box(.024, .028, .020, .003).pop(); g.set({ l: 'plastic', c: [1, .70, .34], g: 2.6 }); g.push(-.040, H(-.04, 0) + .009, .0184).box(.013, .018, .001, 0).pop();
   g.push(.098, H(.098, .005) + .001, .008, -.5); g.set({ l: 'plastic', c: [.20, .90, .34], g: .9, u: 4 }); g.push(0, .009, 0).box(.060, .012, .014, .002).pop(); g.set({ l: 'plastic', c: [1.0, .42, .85], g: 1.2 }); g.push(0, .0235, 0).box(.058, .002, .003, 0).pop(); g.set(white);
      for (let i = 0; i < 6; i++) g.push(-.030 + i * .012, 0, 0, PI / 2).tube(Array.from({ length: 9 }, (_, k) => [cos(k / 8 * PI) * .016, sin(k / 8 * PI) * .026, 0]), .0012, 4, { keep: 1 }).pop(); g.pop();
   g.push(-.098, H(-.098, -.095), -.098); g.set(white); g.cyl(.002, .0014, .070, 5); g.push(0, .066, .004, .5, -.9).lathe([[.001, 0], [.012, .003], [.021, .011], [.0215, .012], [.012, .005], [.001, .002]], 14, { keep: 1 }); g.set({ l: 'plastic', c: [1, .2, .1], g: 7 }); g.push(0, .016, 0).sphere(.0022, 6, 4).pop();
      g.pop(); g.pop(); g.push(.020, H(.02, .085), .085); g.set(white); g.cyl(.0009, .0009, .048, 4); g.set(col('fabric', [1.3, .50, .08], { g: .2 })); g.push(.0005, .034, 0);
      for (const k of [0, 1]) g.quad(...(k ? [[0, 0, 0], [0, .013, 0], [.022, .012, .002], [.022, .001, .002]] : [[0, 0, 0], [.022, .001, .002], [.022, .012, .002], [0, .013, 0]])); g.pop().pop();
    // the rover, and the Earth on its wire
   const r = K.part(1); r.set({ l: 'plastic', c: [1.0, .98, .94], r: -.1 }); r.push(0, .0135, 0).box(.022, .005, .036, .002).pop(); r.set({ l: 'plastic', c: [1.3, .62, .06] }); r.push(0, .021, -.004).box(.016, .010, .014, .002).pop();
      r.tube([[-.008, .016, .010], [-.008, .032, .002], [.008, .032, .002], [.008, .016, .010]], .001, 4, { keep: 1 }); r.set({ l: 'plastic', c: [1, .9, .65], g: 7 }); for (const x of [-.006, .006]) r.push(x, .0155, .0186).sphere(.002, 5, 4).pop(); r.set(col('plastic', [.30, .30, .33], { m: .5 }));
      for (const x of [-.0145, .0145]) for (const z of [-.012, 0, .012]) r.push(x, .0065, z, 0, 0, PI / 2).push(0, -.003, 0).cyl(.0066, .0066, .006, 10).pop().pop(); r.set(col('plastic', [.8, .8, .8])); r.tube([[.009, .016, -.015], [.009, .050, -.017]], .0006, 3); r.set(col('fabric', [1.4, .8, .1], { g: .2 }));
      r.push(.009, .046, -.021).box(.0006, .007, .010, 0).pop();
   g.set({ l: 'plastic', c: [.8, .7, .5], m: .8 }); g.tube([[.066, .446, -.036], [.080, .352, -.040]], .0007, 3); const e = K.part(2); e.set({ l: 'plastic', c: [1, 1, 1], r: -.24, g: .16, u: 1 });
      e.sphere(.040, 26, 16, 1, (u, v) => { const n = sin(u * 12.57 + v * 5) * sin(v * 9 + sin(u * 12.57) * 1.5) + .5 * sin(u * 25.1 + 1) * sin(v * 17 + 1), w = sin(u * 18.8 + v * 26) * sin(v * 21 + 2 * sin(u * 6.28)) + .35 * sin(u * 44 + v * 9);
      return v < .09 || v > .92 || w > .62 ? [1.25, 1.3, 1.4] : n > .34 ? [.26, .46, .16] : [.03, .22, .72]; });
   return (P, t) => { const a = -t * .20, x = cos(a) * .070 - .020, z = sin(a) * .046 + .070, X = cos(a - .05) * .070 - .020, Z = sin(a - .05) * .046 + .070, q = Math.atan2(X - x, Z - z), f = H(x + sin(q) * .012, z + cos(q) * .012), k = H(x - sin(q) * .012, z - cos(q) * .012);
      P[0].set(x, (f + k) / 2 - .001, z, q, -Math.atan2(f - k, .024)); P[1].set(.080, .318, -.040, t * .22, .2, .3); }; void min;
  }
};
