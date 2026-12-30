// The snow village as a model for the shelf room: a snow globe with lit houses round a great fir, and the northern lights over them.
import { col, land, fir, house, crag, lampPost } from '../shelf/tiny.js';
const { sin, cos, PI, exp, hypot } = Math;
export const model = {
  lamp: [.52, .74, 1], high: .28, over: .70, day: { sun: [.45, .8, .5], col: [.42, .52, .85], up: [.17, .24, .46], down: [.13, .15, .30] }, notes: [83, 79, 78, 76], air: { chords: 'Em | C | Am | D', tune: 'e5q g5q b5q | a5q. g5e e5q | c5q e5q a5q | f#5h.' },
  build(K) {
    const b = K.box, g = K.g, G = K.glass, R = .222, cy = .322, y0 = .178;
   b.set({ l: 'beech', c: [.34, .075, .05], u: 3, r: -.24 }); b.lathe([[.001, 0], [.222, 0], [.232, .014], [.226, .036], [.200, .056], [.192, .084], [.206, .112], [.214, .128], [.208, .146], [.186, .160], [.001, .160]], 32, { keep: 1 }); b.set({ l: 'plastic', c: [1, .70, .30], m: .62, r: -.14 });
      b.push(0, .078, 0).lathe([[.194, 0], [.199, .004], [.199, .018], [.194, .022]], 34, { keep: 1 }).pop(); b.push(0, .152, 0).lathe([[.186, 0], [.193, .006], [.184, .014]], 34, { keep: 1 }).pop();
    b.set({ l: 'plastic', c: [1, .70, .30], m: .8, r: -.1 }); b.push(0, .089, .196, 0, -.02).box(.074, .020, .004, .002).pop(); G.push(0, cy, 0); G.set({ l: 'plastic', c: [.82, .93, 1], r: 0 }); G.sphere(R, 32, 20); G.pop();
    // snow, with a path from door to door
   const H = (x, z) => y0 + .012 * sin(x * 19 + 1) * cos(z * 17) + .046 * exp(-((x + .02) ** 2 + (z + .15) ** 2) / .006) + .012 * exp(-(x * x + z * z) / .004), rr = .176; g.set(col('plaster', [1, 1, 1], { u: 4 }));
      land(g, rr * 2 * .96, rr * 2 * .96, H, (x, z) => { const r = hypot(x, z), k = exp(-(((r - .088) / .014) ** 2)); return [.90 - .26 * k, .96 - .30 * k, 1.10 - .28 * k]; }, { round: 1, n: 11, m: 32, skirt: .150, earth: [.86, .92, 1.1] });
    // mountains behind, and the lights in the sky over them
   for (const [x, z, r, h, s] of [[-.085, -.135, .062, .130, 3], [.010, -.158, .070, .172, 5], [.100, -.128, .056, .112, 8]]) { g.push(x, y0 - .01, z);
      crag(g, r, h, [.60, .70, .92], { n: 9, seed: s, rough: .3, shape: [[1, 0], [.72, .30], [.52, .48], [.30, .74], [.12, .92], [.001, 1]], col: (u, v) => v > .45 + .12 * sin(u * 31) ? [1.0, 1.08, 1.25] : [.30, .36, .52] }); g.pop(); }
   for (const [r, h, y, c, a0, a1, w] of [[.196, .098, .330, [.10, 1.0, .50], .45, 2.55, 0], [.188, .084, .362, [.36, .30, 1.0], .85, 2.75, 2], [.180, .070, .345, [.14, .95, .72], 1.3, 2.3, 4]]) { G.set({ l: 'plastic', c: [1, 1, 1], r: -.35, g: .50 });
      G.surf((u, v) => { const a = a0 + (a1 - a0) * u, q = r * (1 - .10 * sin(u * 13 + w)) * (1 - v * .10); return [cos(a) * q, y + v * h * (.7 + .3 * sin(u * 17 + w)) + .022 * sin(u * 8 + w), -sin(a) * q * .96]; }, 40, 4,
      { both: false, col: (u, v) => { const k = (1 - v) ** 1.7 * (v > 0 ? 1 : .35) * (.45 + .55 * sin(u * 57 + w) ** 2) * sin(u * PI) ** .8; return c.map(q => q * k); } }); }
    // houses with snow on them, a church, the fir with its lights
   [[-.112, .032, .9, .060, .038, .050, [.50, .27, .14]], [.118, .024, -.9, .064, .040, .052, [.42, .20, .10]], [-.062, .114, .5, .052, .032, .044, [.62, .36, .20]], [.074, .112, -.45, .054, .034, .046, [.56, .30, .16]],
      [.132, -.060, -1.5, .050, .034, .042, [.66, .56, .42]]].forEach(([x, z, r, w, h, d, c], i) => { g.push(x, H(x, z) - .004, z, r); house(g, w, h, d, c, { snow: 1, wall: 'wood', u: 9, win: [2, 1], glow: 3.2, back: 1, lit: i % 2 ? [1, .56, .20] : [1, .68, .30] }); g.set(col('plaster', [.36, .22, .18]));
      g.push(w * .22, h + .008, -d * .2).box(.009, .030, .009, .001).pop(); g.set(col('plaster', [1, 1.05, 1.15])); g.push(w * .22, h + .024, -d * .2).box(.012, .004, .012, .001).pop(); g.pop(); });
   g.push(-.118, H(-.118, -.055) - .004, -.055, .7); g.set(col('plaster', [.78, .76, .78])); g.block(.026, .082, .026); g.set({ l: 'plastic', c: [1, .86, .56], g: 2.4 }); g.push(0, .066, .0134).cyl(.0075, .0075, .0006, 12).pop(); g.set(col('plaster', [.85, .92, 1.08]));
      g.push(0, .082, 0, PI / 4).lathe([[.0215, 0], [.013, .012], [.001, .054]], 4, { keep: 1 }).pop(); g.pop();
   g.push(0, H(0, 0) - .004, 0); fir(g, .205, [.07, .20, .13], { n: 6, snow: .62 }); const NEON = [[1, .30, .16], [1, .80, .30], [.30, .80, 1], [.40, 1, .50], [1, .40, .75]];
      for (let i = 0; i < 34; i++) { const t = i / 34, a = i * 2.39, r = .058 * (1 - t * .86), y = .036 + t * .152; g.set({ l: 'plastic', c: NEON[i % 5], g: 7 }); g.push(cos(a) * r, y, sin(a) * r).sphere(.0028, 5, 3).pop(); } g.set({ l: 'plastic', c: [1, .86, .40], g: 9 });
      for (const s of [0, PI / 2]) g.push(0, .209, 0, s, 0, PI / 4).box(.010, .010, .002, 0).pop(); g.pop();
   for (const [x, z, s] of [[-.158, .010, .075], [.160, .050, .080], [-.128, .086, .058], [.052, -.108, .080], [-.066, -.092, .085], [.005, .158, .050]]) { g.push(x, H(x, z) - .003, z); fir(g, s, [.08, .19, .15], { n: 3, snow: .75 }); g.pop();
      } for (const [x, z] of [[-.026, .088], [.036, .080], [.082, -.018]]) { g.push(x, H(x, z), z); lampPost(g, .030); g.pop(); }
    // a sled, pulled round and round
   const p = K.part(1), who = (x, c, h) => { p.push(x, 0, 0); p.set(col('fabric', c)); p.lathe([[.0065, 0], [.0055, .014], [.001, .018]], 7, { keep: 1 }); p.set(col('plastic', [.72, .46, .32])); p.push(0, .021, 0).sphere(.0045, 6, 4).pop(); p.set(col('fabric', h)); p.push(0, .0235, 0).sphere(.0046, 6, 3, .8).pop();
      p.pop(); }; p.push(.088, 0, 0, PI / 2); who(.024, [.75, .10, .08], [.9, .8, .3]); p.set(col('beech', [.70, .36, .14])); p.push(-.006, .004, 0).box(.022, .003, .011, .001).pop(); p.push(0, .004, 0); who(-.006, [.12, .30, .60], [.8, .2, .2]); p.pop(); p.set(col('fabric', [.4, .3, .2]));
      p.tube([[.005, .005, 0], [.022, .010, 0]], .0006, 3); p.pop();
    K.specks({ kind: 'snow', n: 90, at: [0, cy + .015, 0], size: .0030, box: [R * .88, R * .80, R * .88], c: [.95, 1.0, 1.15] });
    return (P, t) => { P[0].set(0, y0 + .006 + .002 * sin(t * 2), 0, t * .32); };
  }
};
