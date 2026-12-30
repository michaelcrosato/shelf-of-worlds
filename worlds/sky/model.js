// The sky islands as a model for the shelf room: hung on threads in a birdcage, with cotton for clouds and a wing that never lands.
import { col, crag, tree, house } from '../shelf/tiny.js';
const { sin, cos, PI } = Math;
export const model = {
  lamp: [1, .74, .66], high: .25, day: { sun: [-.55, .55, .62], col: [1.70, 1.10, .74], up: [.62, .56, .80], down: [.52, .36, .44] }, notes: [71, 74, 81, 79], air: { chords: 'G | Bm | C | D', tune: 'b4h d5q | f#5h a5q | g5q. e5e c5q | d5h.' },
  build(K) {
    const b = K.box, g = K.g, R = .200, brass = { l: 'plastic', c: [1, .70, .32], m: .62, r: -.14 };
   b.set(brass); b.lathe([[.001, .006], [.150, .006], [.160, 0], [.206, 0], [.216, .010], [.214, .026], [R, .034], [.001, .034]], 34, { keep: 1 }); const N = 16, arc = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI / 2; return [cos(a) * R, .300 + sin(a) * .135]; });
      for (let i = 0; i < N; i++) { const a = i / N * PI * 2, P = [[R, .03], ...arc]; if (i % (N / 2) === Math.floor(N / 4) && 0) continue; b.tube(P.map(([r, y]) => [cos(a) * (r + .0001), y, sin(a) * (r + .0001)]), .0021, 3, { keep: 1 }); }
   for (const [y, r] of [[.044, .0035], [.170, .0024], [.300, .0032]]) b.push(0, y, 0).tube(Array.from({ length: 33 }, (_, i) => [cos(i / 32 * PI * 2) * R, 0, sin(i / 32 * PI * 2) * R]), r, 5, { keep: 1 }).pop();
      b.push(0, .432, 0).lathe([[.022, 0], [.016, .012], [.006, .018], [.010, .026], [.001, .032]], 12, { keep: 1 }).pop(); b.push(0, .488, 0).tube(Array.from({ length: 15 }, (_, i) => [cos(i / 14 * PI * 2) * .024, sin(i / 14 * PI * 2) * .024, 0]), .0034, 5, { keep: 1 }).pop();
    // the islands: turf on top, a root of rock below, each on its thread
   const isle = (x, y, z, r, h, f, seed) => { g.push(x, y, z); g.push(0, 0, 0, seed, PI); crag(g, r, h, [.46, .33, .34], { n: 10, seed, rough: .34, u: 8, shape: [[.98, 0], [1.0, .06], [.80, .24], [.60, .42], [.42, .60], [.20, .84], [.001, 1]], col: (u, v) => [.44 + .22 * v, .31 + .13 * v, .33 + .18 * v] }); g.pop();
      g.set(col('hedge', [.44, .72, .20], { u: 8 })); g.push(0, -.004, 0).sphere(r * 1.02, 13, 5, .20, (u, v) => v < .5 ? [.40, .30, .22] : [.42 + .1 * sin(u * 30), .72, .20]).pop(); f(r); g.set(col('fabric', [.9, .85, .8])); g.pop(); g.tube([[x, y + r * .1, z], [x * .4, .425, z * .4]], .0007, 3); };
   isle(-.018, .232, .018, .092, .118, r => { g.push(-.034, .014, -.010); tree(g, .125, [.52, .72, .16], { r: K.r, blobs: [[0, .62, 0, .34], [.22, .55, .06, .22], [-.20, .58, -.02, .22], [.03, .86, 0, .20]] }); g.pop(); g.push(.030, .015, .016, -.5);
      house(g, .042, .024, .032, [1.0, .90, .76], { roof: [.70, .22, .16], win: [2, 1], glow: 2.6 }); g.pop(); g.set(col('plastic', [1.1, 1.0, .85])); g.push(.004, .018, .062).box(.004, .020, .004, 0).pop(); g.set(col('plastic', [.75, .08, .07])); g.push(.004, .030, .062).box(.011, .007, .007, .001).pop(); void r; }, 3);
   isle(.108, .305, -.062, .050, .074, () => { g.push(0, .008, 0); g.set(col('plaster', [1.05, .98, .9])); g.lathe([[.012, 0], [.009, .036]], 10, { keep: 1 }); g.set(col('shingle', [.24, .34, .52])); g.push(0, .036, 0).lathe([[.013, 0], [.001, .017]], 10, { keep: 1 }).pop(); g.set(col('fabric', [1.3, 1.1, .8]));
      for (let i = 0; i < 4; i++) g.push(0, .028, .012, 0, 0, i * PI / 2 + .4).box(.005, .044, .001, 0).pop(); g.pop(); }, 7); isle(-.112, .345, -.048, .040, .060, () => { g.push(0, .006, 0); tree(g, .070, [1.0, .46, .42], { r: K.r, blobs: [[0, .66, 0, .34], [.2, .56, 0, .22], [-.19, .6, .05, .22]] }); g.pop(); }, 11);
      isle(.100, .175, .070, .034, .046, () => { g.push(0, .005, 0); g.set(col('rock', [.8, .74, .7])); for (const [x, h] of [[-.012, .022], [.0, .030], [.012, .016]]) g.push(x, 0, 0).cyl(.0036, .0032, h, 7).pop(); g.pop(); }, 5);
    // a low sea of cotton, turning slowly
   const c = K.part(2); for (let i = 0; i < 19; i++) { const a = i * 2.4, r = i < 7 ? .070 : .150 - .012 * (i % 3), s = .034 + .012 * ((i * 5) % 4) / 3; c.set({ l: 'plaster', c: [1.12, 1.02, 1.04], u: 6, g: .06 }); c.push(cos(a) * r, .058 + .012 * sin(i * 3), sin(a) * r, i).sphere(s, 9, 6, .66).pop();
      } for (const [x, y, z, s] of [[.135, .255, .06, .017], [.155, .250, .045, .013], [-.150, .238, .062, .016], [-.128, .243, .074, .013]]) { c.set({ l: 'plaster', c: [1.15, 1.05, 1.06], u: 6, g: .08 }); c.push(x, y, z).sphere(s, 8, 5, .7).pop(); }
    // the wing
   const w = K.part(1); for (const k of [1, -1]) w.set(col('fabric', [1, 1, 1], { u: 7, g: .12 })).surf((u, v) => { const a = (u - .5) * 2; return [a * .046, .022 - a * a * .016 + .003 * sin(v * PI) + k * .0004, (.5 - v) * .026 - .012 * a * a]; }, 14, 3,
      { both: false, thick: 0, col: u => [[1.2, .16, .08], [1.3, 1.1, .82], [1.35, .74, .10], [1.3, 1.1, .82], [.12, .40, .62]][Math.min(4, Math.floor(u * 5))] }); w.set(col('fabric', [.12, .42, .40])); w.push(0, .002, 0, 0, 1.2).lathe([[.0036, -.010], [.0045, .0], [.003, .010]], 7, { keep: 1 }).pop();
      w.set(col('plastic', [.7, .45, .3])); w.push(0, .004, .012).sphere(.0038, 6, 4).pop(); w.set(col('plastic', [.2, .2, .2])); for (const s of [-1, 1]) w.tube([[0, .004, .002], [s * .030, .018, .002]], .0005, 3);
    K.specks({ kind: 'fly', n: 16, at: [0, .27, 0], size: .0024, box: [.13, .10, .13], c: [1.2, .9, .8] });
    return (P, t) => { const a = t * .42; P[0].set(cos(a) * .148, .262 + .040 * sin(t * .5), -sin(a) * .148, a + PI, -.10 * cos(t * .5), .42); P[1].turn(t * .06); };
  }
};
