// The rooftops as a model for the shelf room: a book that opens into a city of card at blue hour, with somebody running over it.
import { col } from '../shelf/tiny.js';
import { strokes, round } from '../../engine/gfx/geo.js';
const { sin, cos, PI, abs, max, min } = Math;
const ROOFS = [[-.205, -.050, .070, .060, .150], [-.128, -.030, .072, .066, .118], [-.048, -.050, .074, .064, .172], [.036, -.034, .078, .066, .132], [.122, -.052, .076, .062, .188], [.202, -.034, .066, .062, .112], [-.168, .034, .076, .052, .074], [-.074, .040, .084, .050, .092], [.020, .036, .078, .054, .066],
  [.108, .040, .074, .050, .098], [.186, .036, .066, .052, .070]];
export const model = {
  lamp: [1, .60, .42], high: .235, day: { sun: [-.55, .50, .62], col: [.70, .48, .58], up: [.26, .33, .68], down: [.40, .21, .28] }, notes: [83, 81, 79, 76], air: { chords: 'Em7 | Cmaj7 | Am7 | Bm7', tune: 'b5q. a5e g5q | e5h g5q | a5q. g5e e5q | f#5h.' },
  build(K) {
    const b = K.box, g = K.g, G = K.glass, paper = [.94, .87, .70]; void G;
    // the book: two boards, two thick wings of pages that rise and fall, a ribbon
   b.set({ l: 'fabric', c: [.11, .15, .34], u: 4, r: -.05 }); for (const s of [-1, 1]) b.push(s * .148, .010, .010, 0, 0, s * .035).box(.300, .008, .385, .002).pop(); b.push(0, .006, .010).box(.024, .006, .385, .001).pop(); const top = u => .020 + .030 * sin(min(1, abs(u) * 1.25 + .10) * PI * .62) * (1 - .25 * abs(u));
      b.set({ l: 'card', c: paper, u: 5 }); b.surf((u, v) => { const x = (u - .5) * 2; return [x * .286, top(x), .194 - v * .368]; }, 26, 2, { both: false, size: [.6, .4] });
      for (const z of [.194, -.174]) b.surf((u, v) => { const x = (z > 0 ? u - .5 : .5 - u) * 2; return [x * .286, .013 + v * (top(x) - .013), z]; }, 26, 1, { both: false, col: (u, v) => v < .5 ? [.80, .72, .54] : [.95, .88, .70] });
      for (const s of [-1, 1]) { b.set({ l: 'card', c: [.80, .72, .54], u: 9 }); b.push(s * .286, .0135, .010, s * PI / 2).patch([-.184, 0, 0], [.368, 0, 0], [0, top(1) - .0135, 0]).pop(); } b.set({ l: 'fabric', c: [.80, .12, .10], u: 6 });
      b.surf((u, v) => [.018 + u * .012 + .02 * v * v, .036 + .004 - .034 * v, .186 + .040 * v], 1, 8, { thick: .0008 });
    // lines of print, a first letter
   for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * .150, z = .108 + i * .0155, w = i === 4 ? .10 : .20; b.set({ l: 'card', c: [.20, .16, .15], u: 9 }); const n = 11;
      for (let k = 0; k < n; k++) { const a = x - w / 2 + k * w / n, q = a / .286, e = (a + w / n * (.62 + .3 * ((k * 7 + i * 3) % 5) / 5)) / .286; b.quad([a, top(q) + .0008, z + .0022], [e * .286, top(e) + .0008, z + .0022], [e * .286, top(e) + .0008, z - .0022], [a, top(q) + .0008, z - .0022]);
      } } b.set({ l: 'card', c: [.75, .16, .10], u: 9 }); b.quad([-.250, top(-.87) + .0012, .118], [-.232, top(-.81) + .0012, .118], [-.232, top(-.81) + .0012, .096], [-.250, top(-.87) + .0012, .096]);
    // the sky: a half round of card, dusk at its foot, cut out clouds, a moon and stars
   g.push(0, .034, -.120, 0, -.07); g.set({ l: 'card', c: [1, 1, 1], u: 3, g: .30 }); g.surf((u, v) => { const a = PI * u, r = v; return [-cos(a) * .272 * r, sin(a) * .345 * r + .0, 0]; }, 34, 9,
      { both: true, thick: .003, col: (u, v) => { const y = sin(u * PI) * v; return y < .30 ? [1.0 - 1.9 * y, .40 - .45 * y, .36 + .20 * y] : [.13 - .10 * y, .19 - .13 * y, .52 - .26 * y]; } }); g.set({ l: 'card', c: [1.2, 1.05, .76], u: 5, g: 1.0 }); g.push(-.115, .246, .004, 0, PI / 2).cyl(.022, .022, .002, 22).pop();
      for (let i = 0; i < 26; i++) { const a = K.rnd(.15, .85) * PI, r = K.rnd(.60, .94), s = K.rnd(.0012, .0026); g.set({ l: 'plastic', c: [1.1, 1.05, .9], g: 2.4 }); g.push(-cos(a) * .272 * r, sin(a) * .345 * r, .0042, 0, 0, PI / 4).box(s, s, .0006, 0).pop();
      } for (const [x, y, s] of [[.070, .270, 1], [-.02, .222, .8], [.160, .190, .9]]) { g.set({ l: 'card', c: [.52, .34, .52], u: 5, g: .12 }); for (const [e, f, r] of [[-.026, 0, .010], [0, .004, .016], [.024, 0, .011]]) g.push(x + e * s, y + f * s, .007, 0, PI / 2).cyl(r * s, r * s, .0016, 12).pop();
      g.push(x, y - .006 * s, .0078).box(.066 * s, .008 * s, .0016, .001).pop(); } g.pop();
    // houses of card, cut and folded, their windows coming on
   const C = [[.11, .15, .34], [.15, .13, .32], [.09, .18, .36], [.20, .14, .30], [.12, .20, .32]];
      ROOFS.forEach(([x, z, w, d, h], i) => { const y = .034; g.push(x, y, z); g.set({ l: 'card', c: C[i % 5].map(v => v * (z > 0 ? 1.35 : 1.0)), u: 5 }); g.block(w, h, d); g.set({ l: 'card', c: [.32, .24, .40], u: 5 }); g.push(0, h, 0).box(w + .005, .005, d + .005, .001).pop(); g.set({ l: 'card', c: [.40, .22, .30], u: 5 });
      if (i % 3 === 0) g.push(w * .22, h + .002, -d * .15).block(.010, .020, .010).pop(); if (i % 4 === 1) { g.push(-w * .15, h + .004, 0).block(.020, .012, .022).pop(); } const n = Math.round(w / .017), m = Math.max(2, Math.round(h / .024));
      for (let a = 0; a < n; a++) for (let c = 0; c < m; c++) { const on = K.rnd() < .56; g.set({ l: 'plastic', c: on ? K.r.pick([[1, .68, .30], [1, .56, .24], [1, .80, .50]]) : [.05, .07, .18], g: on ? K.rnd(1.6, 3) : 0 });
      g.patch([-w / 2 + (a + .5) * w / n - .0036, .008 + c * (h - .010) / m, d / 2 + .0008], [.0072, 0, 0], [0, .0115, 0]); } for (const s of [-1, 1]) for (let c = 0; c < m; c++) { if (K.rnd() < .5) continue; g.set({ l: 'plastic', c: [1, .64, .30], g: 2 }); const Y = .010 + c * (h - .010) / m, X = s * (w / 2 + .0008);
      if (s > 0) g.patch([X, Y, .004], [0, 0, -.007], [0, .0115, 0]); else g.patch([X, Y, -.004], [0, 0, .007], [0, .0115, 0]); } g.pop(); });
    // the big sign, a water tower, washing on a line, an aerial or two
   g.push(-.048, .206, -.050); g.set({ l: 'plastic', c: [.16, .09, .10] }); for (const x of [-.052, -.018, .018, .052]) { g.push(x, .031, -.004).box(.0022, .062, .0022, 0).pop(); g.push(x, .018, -.010, 0, .5).box(.0016, .040, .0016, 0).pop();
      } for (const y of [.012, .034, .058]) g.push(0, y, -.004).box(.108, .0018, .0018, 0).pop();
      const word = (t, y, h, w) => { const S = strokes(t), k = Math.min(h, w / S.w); for (const L of S.lines) { const P = round(L).map(([a, c]) => [(a - S.w / 2) * k, y + c * k, .001]); g.set({ l: 'plastic', c: [1, .44, .10], g: 7 }); g.tube(P, .0017, 5, { keep: 1 }); } }; word('ZEFIRA', .020, .030, .102); g.pop();
   g.push(.122, .222, -.056); g.set({ l: 'card', c: [.50, .28, .18], u: 6 }); for (const [x, z] of [[-.009, -.009], [.009, -.009], [-.009, .009], [.009, .009]]) g.push(x, 0, z).cyl(.0012, .0012, .018, 4).pop(); g.push(0, .018, 0).cyl(.0145, .0145, .024, 14).pop(); g.set({ l: 'card', c: [.26, .17, .22] });
      g.push(0, .042, 0).lathe([[.017, 0], [.001, .012]], 14, { keep: 1 }).pop(); g.pop(); g.set({ l: 'plastic', c: [.10, .08, .12] }); const y1 = .128, line = Array.from({ length: 9 }, (_, i) => [-.112 + i * .0095, y1 + .018 - .004 * sin(i / 8 * PI), .046]); g.tube(line, .0005, 3);
      for (const x of [-.112, -.036]) g.push(x, y1 - .004, .046).box(.0016, .024, .0016, 0).pop(); for (let i = 1; i < 8; i++) { g.set({ l: 'fabric', c: [[1.2, .3, .2], [1.2, 1.1, .9], [.3, .6, .9], [1.2, .8, .2]][i % 4], u: 9 }); g.push(line[i][0], line[i][1] - .006, .046).box(.0066, .012, .0006, 0).pop();
      } for (const [x, h] of [[-.205, .186], [.205, .148]]) { g.set({ l: 'plastic', c: [.10, .08, .12] }); g.push(x, h, -.04).cyl(.0007, .0007, .026, 3).pop(); g.push(x, h + .020, -.04).box(.012, .0008, .0008, 0).pop(); }
   const r = K.part(1); r.set(col('fabric', [1.3, .34, .12], { g: .35 })); r.push(0, .013, 0, 0, 0, -.22).box(.0062, .010, .0045, .001).pop(); r.set(col('plastic', [.75, .48, .34])); r.push(.002, .0212, 0).sphere(.0034, 7, 5).pop(); r.set(col('plastic', [.10, .06, .06]));
      r.push(.0014, .0225, 0).sphere(.0034, 6, 4, .8).pop(); r.set(col('fabric', [.10, .12, .22])); r.push(.0036, .006, 0, 0, 0, .7).box(.0024, .010, .003, 0).pop(); r.push(-.0040, .006, 0, 0, 0, -.7).box(.0024, .010, .003, 0).pop(); r.set(col('fabric', [1.3, .34, .12], { g: .35 }));
      r.push(.005, .0145, .002, 0, 0, 1.0).box(.0018, .008, .002, 0).pop(); r.push(-.005, .0145, -.002, 0, 0, -.9).box(.0018, .008, .002, 0).pop();
    K.specks({ kind: 'fly', n: 10, at: [0, .27, .03], size: .0022, box: [.20, .05, .07], c: [1.1, .8, .9] });
    // over the front row and back over the one behind, jumping the gaps
   const P1 = [6, 7, 8, 9, 10], P2 = [5, 4, 3, 2, 1, 0], leg = (L, u) => { const n = L.length, X = ROOFS[L[0]][0] + (ROOFS[L[n - 1]][0] - ROOFS[L[0]][0]) * u; let i = 0; for (let k = 1; k < n; k++) if (abs(ROOFS[L[k]][0] - X) < abs(ROOFS[L[i]][0] - X)) i = k;
      const R = ROOFS[L[i]], e = (X - R[0]) / (R[2] / 2), dir = Math.sign(ROOFS[L[n - 1]][0] - ROOFS[L[0]][0]), k = max(-1, min(1, e * dir)), next = ROOFS[L[min(n - 1, i + 1)]], prev = ROOFS[L[max(0, i - 1)]], h = R[4],
      a = k > .5 ? h + (next[4] - h) * (k - .5) + .020 * sin((k - .5) * PI) : k < -.5 ? h + (prev[4] - h) * (-.5 - k) + .020 * sin((-.5 - k) * PI) : h; return [X, .040 + max(a, abs(k) > .5 ? a : h), R[1], dir]; };
    return (P, t) => { const u = (t * .075) % 2, [x, y, z, d] = u < 1 ? leg(P1, u) : leg(P2, u - 1); P[0].set(x, y + .0012 * abs(sin(t * 11)), z + .012, d > 0 ? 0 : PI, 0, .06 * sin(t * 11)); }; void cos;
  }
};
