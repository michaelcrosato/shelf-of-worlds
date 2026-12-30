// The lantern fair as a model for the shelf room: packed in a striped biscuit tin, the big wheel turning over its edge.
import { col, land } from '../shelf/tiny.js';
const { sin, cos, PI, hypot, floor } = Math, BULB = [[1, .62, .22], [1, .30, .22], [.30, .82, 1], [1, .84, .40], [.82, .42, 1]];
export const model = {
  lamp: [.94, .56, 1], high: .225, lift: .26, day: { sun: [.30, .75, .60], col: [.62, .44, .78], up: [.25, .17, .42], down: [.44, .23, .13] }, notes: [74, 71, 67, 71, 74], air: { chords: 'G | C | Am7 | D7', tune: 'd5q b4q g4q | c5q e5q g5q | f#5e e5e d5q c5q | a4h.' },
  build(K) {
    const b = K.box, g = K.g, R = .236, h = .096;
    // the tin, its rolled rims, and the lid leaning behind it with a star on it
   b.set({ l: 'plastic', c: [1, 1, 1], r: -.22, m: .15 }); b.lathe([[R - .010, 0], [R, .004], [R, h - .006]], 48, { keep: 1, col: u => floor(u * 24) % 2 ? [.72, .07, .07] : [1.05, .92, .68] }); b.set({ l: 'plastic', c: [1, .72, .34], m: .62, r: -.14 });
      for (const [y, r] of [[h - .004, .0055], [.006, .0045]]) b.push(0, y, 0).tube(Array.from({ length: 41 }, (_, i) => [cos(i / 40 * PI * 2) * (R + .001), 0, sin(i / 40 * PI * 2) * (R + .001)]), r, 6, { keep: 1 }).pop(); b.push(.085, .022, -.200, -.16, -.12); b.push(0, .205, 0, 0, PI / 2);
      b.set({ l: 'plastic', c: [1, 1, 1], r: -.2, m: .15 }); b.lathe([[.206, -.014], [.204, .002], [.196, .008], [.165, .010], [.165, .010], [.066, .010], [.066, .010], [.001, .010]], 40,
      { keep: 1, col: (u, v, i, j) => j > 5 ? [1.0, .30, .12] : j > 3 ? (floor(u * 20) % 2 ? [.07, .14, .34] : [.11, .24, .46]) : [.72, .07, .07] }); b.lathe([[.001, .004], [.200, .002], [.204, -.014]], 30, { keep: 1, col: () => [.62, .56, .46] }); b.pop(); b.set({ l: 'plastic', c: [1.15, .98, .60], r: -.1 });
      b.push(0, .205, .0115); b.extrude(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, r = i % 2 ? .020 : .050; return [cos(a) * r, sin(a) * r]; }), .002); b.pop().pop();
    // trodden ground, a lit path
   const y0 = .066; g.set(col('rock', [1, 1, 1], { u: 5 })); land(g, (R - .004) * 2, (R - .004) * 2, (x, z) => y0 + .003 * sin(x * 30) * cos(z * 28), (x, z) => { const p = Math.abs(x + .01 * sin(z * 30)) < .030 || Math.abs(hypot(x, z - .01) - .085) < .016; return p ? [.78, .50, .30] : [.20, .34, .15]; },
      { round: 1, n: 12, m: 34 });
    // the big wheel
   g.push(-.040, y0, -.105); g.set({ l: 'plastic', c: [1.0, .94, .84], r: -.1 }); for (const z of [-.020, .020]) for (const s of [-1, 1]) g.tube([[s * .062, 0, z], [0, .176, z * .8]], .0032, 5, { keep: 1 }); g.push(0, .176, -.022, 0, PI / 2).cyl(.0055, .0055, .044, 9).pop(); g.pop(); const w = K.part(1), W = .148;
      w.push(-.040, y0 + .176, -.105); for (const z of [-.013, .013]) { w.set({ l: 'plastic', c: [.86, .20, .16], r: -.1 }); w.tube(Array.from({ length: 33 }, (_, i) => [cos(i / 32 * PI * 2) * W, sin(i / 32 * PI * 2) * W, z]), .0024, 3, { keep: 1 });
      w.tube(Array.from({ length: 21 }, (_, i) => [cos(i / 20 * PI * 2) * W * .55, sin(i / 20 * PI * 2) * W * .55, z]), .0014, 3, { keep: 1 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; w.tube([[0, 0, z], [cos(a) * W, sin(a) * W, z]], .0013, 3, { keep: 1 }); } for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2;
      if (z > 0) { w.set({ l: 'plastic', c: BULB[i % 5], g: 6 }); w.push(cos(a) * W, sin(a) * W, z + .003).sphere(.0034, 5, 4).pop(); } } for (let i = 0; i < 10; i++) for (const q of [.36, .74]) if (z > 0) { const a = i / 10 * PI * 2; w.set({ l: 'plastic', c: [1, .78, .40], g: 5 });
      w.push(cos(a) * W * q, sin(a) * W * q, z + .002).sphere(.0022, 5, 3).pop(); } } w.pop();
    // its ten cars hang straight whatever it does: they are the third part, and only slide round. Each is drawn at the hub's height
    const TC = [[1.1, .20, .14], [1.2, .78, .16], [.16, .56, .62], [.44, .24, .70], [1.1, .96, .80]]; void TC;
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; w.push(-.040 + cos(a) * W, y0 + .176 + sin(a) * W, -.105); w.set({ l: 'plastic', c: TC[i % 5], r: -.1 }); w.sphere(.0125, 7, 5, .9); w.set({ l: 'plastic', c: [1, .74, .38], g: 2.2 }); w.lathe([[.0127, -.002], [.0127, .003]], 6, { keep: 1 }); w.pop(); }
    // the roundabout
   const c = K.part(2), cx = .108, cz = .010, gold = { l: 'plastic', c: [1.1, .74, .28], m: .5, r: -.1 }; g.push(cx, y0, cz); g.set({ l: 'plastic', c: [.72, .10, .10] }); g.cyl(.064, .064, .008, 26); g.pop(); c.push(cx, y0 + .008, cz); c.set(gold); c.cyl(.0065, .0065, .066, 10);
      c.set({ l: 'plastic', c: [1, .74, .38], g: 1.5 }); c.cyl(.018, .018, .054, 12, 0); c.set({ l: 'fabric', c: [1, 1, 1], u: 5, g: .22 }); c.push(0, .058, 0).lathe([[.068, -.008], [.066, 0], [.034, .018], [.006, .036], [.001, .042]], 24, { keep: 1, col: u => floor(u * 12) % 2 ? [1.0, .14, .12] : [1.2, 1.08, .84] }).pop();
      for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; c.set({ l: 'plastic', c: BULB[i % 5], g: 6 }); c.push(cos(a) * .068, .052, sin(a) * .068).sphere(.0026, 5, 3).pop(); } for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, y = .020 + .007 * sin(i * 2.4); c.set(gold);
      c.push(cos(a) * .047, 0, sin(a) * .047).cyl(.0010, .0010, .058, 4).pop(); c.push(cos(a) * .047, y, sin(a) * .047, -a); c.set({ l: 'plastic', c: [[1.2, 1.1, .95], [.20, .16, .16], [1.0, .56, .22], [.36, .56, .85]][i % 4], r: -.1 }); c.push(0, 0, 0, 0, 0, 0, [.6, .8, 1.5]).sphere(.0085, 7, 5).pop();
      c.push(0, .0085, .0125, 0, .7).box(.0045, .013, .006, .001).pop(); c.push(0, .0145, .0175, 0, .3).box(.0042, .005, .010, .001).pop(); for (const s of [-.007, .007]) c.push(0, -.009, s, 0, s * 50).box(.0030, .011, .003, 0).pop(); c.pop(); } c.pop();
    // striped tents, stalls, a string of lights over the lot
   const tent = (x, z, r, q, a) => { g.push(x, y0, z); g.set({ l: 'fabric', c: [1, 1, 1], u: 5, g: .15 }); g.lathe([[r, 0], [r, q * .42], [r * 1.12, q * .40], [r * .5, q * .72], [.002, q * 1.05]], 20, { keep: 1, col: u => floor(u * 10) % 2 ? a : [1.15, 1.04, .82] }); g.set({ l: 'plastic', c: [1, .72, .36], g: 2.6 });
      g.push(0, q * .16, r * .97).box(r * .5, q * .30, .004, 0).pop(); g.set(gold); g.push(0, q * 1.03, 0).cyl(.0010, .0010, .018, 4).pop(); g.set({ l: 'fabric', c: a.map(v => v * 1.3), g: .3 }); g.push(.007, q * 1.05 + .012, 0).box(.013, .007, .0008, 0).pop(); g.pop(); }; tent(-.140, .035, .042, .074, [.12, .42, .52]);
      tent(-.082, .132, .032, .056, [.86, .16, .14]); tent(.150, -.098, .040, .080, [.86, .46, .10]); tent(-.182, -.052, .030, .056, [.44, .18, .56]);
   for (const [x, z, r, a] of [[.060, .150, -.35, [1.0, .20, .30]], [.150, .102, -.95, [.16, .56, .46]], [-.010, .176, 0, [1.1, .72, .14]]]) { g.push(x, y0, z, r); g.set(col('beech', [.55, .28, .13])); g.push(0, .009, 0).box(.036, .018, .016, .001).pop(); g.set({ l: 'plastic', c: [1, .78, .44], g: 2.2 });
      g.push(0, .026, -.005).box(.034, .015, .002, 0).pop(); for (let k = 0; k < 5; k++) { g.set({ l: 'fabric', c: k % 2 ? [1.15, 1.05, .85] : a, g: .15 }); g.push(-.0156 + k * .0078, .039, .003, 0, .5).box(.0078, .0014, .024, 0).pop(); } g.pop(); } const pt = [];
      for (const [p, q, n] of [[[-.140, .150, .035], [.108, .142, .010], 11], [[-.082, .130, .132], [.150, .156, -.098], 11], [[-.182, .130, -.052], [-.082, .130, .132], 8]]) {
      const P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - .028 * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]; }); g.set({ l: 'plastic', c: [.05, .04, .05] }); g.tube(P, .0006, 3);
      for (let i = 1; i < n; i++) pt.push([P[i][0], P[i][1] - .004, P[i][2]]); }
   for (const [x, z, k] of [[-.030, .100, 0], [.034, .092, 1], [.012, .050, 2], [-.060, .060, 3], [.050, -.055, 4], [-.024, .128, 1]]) { g.push(x, y0, z); g.set(col('fabric', TC[k])); g.lathe([[.0065, 0], [.0055, .013], [.001, .017]], 7, { keep: 1 }); g.set(col('plastic', [.70, .45, .32]));
      g.push(0, .020, 0).sphere(.0042, 6, 4).pop(); g.pop(); }
    K.specks({ kind: 'lamp', n: pt.length, pts: pt, at: [0, 0, 0], size: .011, box: [0, 0, 0], c: [[1.5, .95, .36], [1.5, .42, .28], [.5, 1.1, 1.4], [1.3, .6, 1.4]] }); K.specks({ kind: 'fly', n: 12, at: [0, .24, .02], size: .0026, box: [.18, .07, .14], c: [1.3, .8, .4] });
    return (P, t) => { P[0].turn(-t * .32, 'z', -.040, y0 + .176, -.105); P[1].turn(t * .8, 'y', cx, 0, cz); };
  }
};
