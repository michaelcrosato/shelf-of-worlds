// The harbour as a model for the shelf room: a ship in a bottle, with its lighthouse, at the end of a golden day.
import { col, crag, house } from '../shelf/tiny.js';
const { sin, cos, PI, sqrt, max } = Math;
export const model = {
  lamp: [1, .68, .34], high: .205, day: { sun: [-.62, .42, .60], col: [2.0, 1.12, .52], up: [.46, .42, .46], down: [.26, .17, .14] }, notes: [71, 72, 74, 79, 74], air: { chords: 'G | Em | C | D', tune: 'b4q. c5e d5q | g5h d5q | e5q. f#5e g5q | d5h.' },
  build(K) {
    const b = K.box, g = K.g, G = K.glass, R = .172, cy = .222, sea = .165;
    // the cradle, with a rope round the neck
   b.set({ l: 'beech', c: [.36, .16, .07], u: 3, r: -.14 }); b.push(0, .014, 0).box(.52, .028, .20, .008).pop();
      for (const x of [-.19, .12]) { b.push(x, .028, 0); b.extrude([[-.10, 0], [.10, 0], [.115, .075], ...Array.from({ length: 11 }, (_, i) => { const a = -.62 - i / 10 * (PI - 1.24); return [cos(a) * (R + .004), cy - .028 + sin(a) * (R + .004)]; }), [-.115, .075]], .022, {}); b.pop();
      } b.set({ l: 'plastic', c: [1, .68, .3], m: .62, r: -.14 }); b.push(-.03, .016, .1015).box(.13, .018, .003, .001).pop();
    // the bottle, lying on its side, and its cork
   G.push(0, cy, 0, 0, 0, -PI / 2); G.set({ l: 'plastic', c: [.80, 1, .92], r: 0 }); G.lathe([[.001, -.262], [.05, -.258], [.13, -.272], [.160, -.266], [R, -.245], [R, .110], [.160, .152], [.115, .190], [.062, .216], [.044, .240], [.041, .292], [.050, .296], [.050, .312], [.041, .314]], 30, { keep: 1 }); G.pop();
      b.set({ l: 'bark', c: [1.2, .82, .48], u: 5 }); b.push(.288, cy, 0, 0, 0, -PI / 2).cyl(.038, .043, .062, 14).pop(); b.set({ l: 'fabric', c: [.70, .56, .36], u: 10 });
      for (let i = 0; i < 4; i++) b.push(.243 + i * .0075, cy, 0, 0, 0, PI / 2).tube(Array.from({ length: 17 }, (_, k) => [cos(k / 16 * PI * 2) * .0455, 0, sin(k / 16 * PI * 2) * .0455]), .0042, 5, { keep: 1 }).pop();
    // the sea, cut to the round of the glass
   const half = sqrt(R * R - (cy - sea) ** 2) - .006, end = x => max(.05, x < -.215 ? half * sqrt(max(.05, 1 - ((x + .215) / .044) ** 2)) : x > .10 ? half * sqrt(max(.03, 1 - ((x - .10) / .088) ** 2)) : half), wave = (x, z) => .0036 * sin(x * 62 + z * 16) + .0028 * sin(z * 70 - x * 30) + .002 * sin(x * 120 + 2);
      g.set({ l: 'plastic', c: [1, 1, 1], r: -.26, u: 4 }); g.surf((u, v) => { const x = -.255 + u * .432, z = (.5 - v) * 2 * end(x); return [x, sea + wave(x, z), z]; }, 34, 14,
      { both: false, col: (u, v) => { const x = -.255 + u * .432, z = (.5 - v) * 2 * end(x), w = wave(x, z) / .008; return [.05 + .10 * max(0, w), .25 + .22 * max(0, w), .27 + .20 * max(0, w)]; } }); g.set({ l: 'plastic', c: [.03, .15, .17], r: -.2 });
      g.surf((u, v) => { const x = -.255 + u * .432, a = -PI / 2 + (v - .5) * 2 * (PI / 2 - Math.asin((cy - sea) / R)) * 1.0, k = end(x) / half; return [x, v === 0 || v === 1 ? sea : cy + sin(a) * (R - .006) * (.35 + .65 * k), -cos(a) * (R - .006) * k]; }, 16, 12, { both: false });
    // the headland with the lighthouse, a cottage with a lit window, a pier
   g.push(-.150, sea - .012, -.020); crag(g, .078, .052, [.52, .36, .26], { n: 13, seed: 5, shape: [[1.05, 0], [.98, .3], [.84, .62], [.72, .9]] }); g.set(col('hedge', [.40, .52, .16], { u: 7 })); g.push(0, .048, 0).sphere(.057, 12, 4, .16).pop(); g.push(-.012, .053, -.004);
      g.lathe([[.021, 0], [.0195, .020], [.0180, .020], [.0165, .044], [.0160, .044], [.0145, .068], [.0140, .068], [.0130, .086]], 14, { keep: 1, col: (u, v, i, j) => (j >> 1) % 2 ? [1.0, .10, .06] : [1.25, 1.18, 1.05] }); g.set(col('plastic', [.08, .08, .09])); g.push(0, .086, 0).cyl(.0175, .0175, .003, 12).pop();
      g.set({ l: 'plastic', c: [1, .80, .42], g: 9 }); g.push(0, .090, 0).cyl(.0085, .0085, .013, 9).pop(); g.set(col('plastic', [.80, .08, .05])); g.push(0, .103, 0).lathe([[.0125, 0], [.006, .008], [.001, .013]], 10, { keep: 1 }).pop(); g.pop(); g.push(.032, .050, .018, .5);
      house(g, .028, .015, .022, [1.0, .94, .84], { roof: [.60, .20, .12], win: [2, 1], glow: 3 }); g.pop(); g.pop();
   g.set(col('wood', [.52, .33, .18], { u: 10 })); g.push(-.062, sea + .014, .038, -.35).box(.110, .004, .018, .001); for (const x of [-.05, -.017, .017, .05]) for (const z of [-.008, .008]) g.push(x, -.012, z).cyl(.0018, .0018, .024, 5).pop(); g.pop(); g.set(col('plastic', [.8, .2, .1]));
      g.push(-.020, sea + .022, .052).box(.008, .008, .008, .001).pop();
    // the ship, and gulls
   const s = K.part(1), hull = (q, L, W, H, c) => { q.surf((u, v) => { const t = v * 2 - 1, w = W * (1 - max(0, t) ** 2.4) * (1 - .25 * max(0, -t) ** 3), a = u * PI; return [t * L / 2, H * (1 + .35 * t * t) - sin(a) * H * 1.5, cos(a) * w / 2]; }, 10, 12,
      { thick: .001, col: (u) => sin(u * PI) > .72 ? [.55, .10, .06] : c }); }; s.set(col('plastic', [1, 1, 1], { r: -.1 })); hull(s, .116, .036, .016, [.10, .32, .40]); s.set(col('wood', [.70, .46, .26], { u: 10 })); s.push(-.002, .014, 0).box(.092, .002, .026, 0).pop(); s.set(col('plastic', [1.15, 1.05, .9]));
      s.push(-.020, .024, 0).box(.026, .018, .018, .002).pop(); s.set(col('plastic', [.9, .4, .12])); s.push(-.020, .035, 0).box(.031, .003, .022, .001).pop(); s.set({ l: 'plastic', c: [1, .74, .36], g: 3 }); s.push(-.0065, .025, 0).box(.001, .007, .013, 0).pop();
   s.set(col('beech', [.45, .26, .12])); s.push(.014, .014, 0).cyl(.0018, .0012, .098, 6).pop(); s.push(-.040, .014, 0).cyl(.0014, .001, .066, 5).pop(); s.set(col('fabric', [1.20, 1.02, .74], { u: 8 }));
      const sail = (a, c, d) => { for (const k of [1, -1]) s.surf((u, v) => { const p = [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u], q = [p[0] + (d[0] - p[0]) * v, p[1] + (d[1] - p[1]) * v]; return [q[0], q[1], .010 * sin(u * PI) * sin(v * PI) + .001 * k]; }, 5, 5, { both: false }); };
      sail([.010, .032], [-.032, .034], [.012, .108]); sail([.018, .030], [.054, .026], [.016, .102]); s.set(col('plastic', [.1, .08, .06])); s.tube([[.014, .110, 0], [.056, .024, 0]], .0006, 3); s.tube([[.014, .110, 0], [-.055, .024, 0]], .0006, 3);
   const u = K.part(2); for (let i = 0; i < 5; i++) { const a = i * 1.26, r = .05 + .012 * (i % 3), y = .012 * sin(i * 4); u.set(col('plastic', [1.3, 1.25, 1.2])); u.push(cos(a) * r * 1.3, y, sin(a) * r, -a);
      for (const k of [-1, 1]) { u.quad([0, 0, .003], [0, 0, -.003], [k * .011, .004, -.004], [k * .011, .004, -.002]); u.quad([k * .011, .004, -.002], [k * .011, .004, -.004], [0, 0, -.003], [0, 0, .003]); } u.pop(); }
    K.specks({ kind: 'lamp', n: 1, at: [-.162, sea + .137, -.024], size: .040, box: [0, 0, 0], c: [1.6, 1.0, .46] }); K.specks({ kind: 'fly', n: 10, at: [0, .20, .03], size: .0024, box: [.15, .02, .06], c: [1.3, .9, .5] });
    return (P, t) => { const x = .070 + .030 * sin(t * .16); P[0].set(x, sea - .002 + .0026 * sin(t * 1.5), .022 + .014 * cos(t * .16), -.12 + .10 * sin(t * .2), 0, .045 * sin(t * 1.25)); P[1].set(-.05, .325, 0, t * .35); };
  }
};
