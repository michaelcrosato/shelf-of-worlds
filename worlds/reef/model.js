// The reef as a model for the shelf room: a small brass-edged tank with coral, a wreck, a shoal and a turtle.
import { col, land } from '../shelf/tiny.js';
const { sin, cos, PI, exp } = Math;
export const model = {
  lamp: [.36, .82, 1], high: .21, day: { sun: [.2, 1, .35], col: [.85, 1.25, 1.25], up: [.16, .46, .62], down: [.05, .16, .26] }, notes: [83, 81, 79, 74], air: { chords: 'Em7 | C | G | D', tune: 'b5h a5q | g5h e5q | d5q g5q b5q | a5h.' },
  build(K) {
    const b = K.box, g = K.g, G = K.glass, X = .265, Z = .160, y0 = .035, y1 = .395, brass = { l: 'plastic', c: [1, .66, .28], m: .62, r: -.14 };
   b.set({ l: 'beech', c: [.30, .15, .08], u: 3, r: -.1 }); b.push(0, .015, 0).box(.58, .030, .37, .008).pop(); b.set(brass); for (const x of [-X, X]) for (const z of [-Z, Z]) b.push(x, (y0 + y1) / 2, z).box(.012, y1 - y0, .012, .003).pop();
      for (const y of [y0, y1]) { for (const z of [-Z, Z]) b.push(0, y, z).box(X * 2 + .012, .012, .012, .003).pop(); for (const x of [-X, X]) b.push(x, y, 0).box(.012, .012, Z * 2, .003).pop(); }
   G.set({ l: 'plastic', c: [.7, .95, 1], r: 0 }); G.patch([-X, y0, Z], [X * 2, 0, 0], [0, y1 - y0, 0]); for (const s of [-1, 1]) G.patch([s * X, y0, Z], [0, 0, -Z * 2], [0, y1 - y0, 0]); G.set({ l: 'plastic', c: [.5, .95, 1], r: .10, g: .10 });
      G.surf((u, v) => [(u - .5) * X * 2, .365 + .003 * sin(u * 17 + v * 5) + .003 * sin(v * 13), (.5 - v) * Z * 2], 14, 8, { both: false });
    // the blue at the back, brighter towards the top; sand; rocks
   g.set({ l: 'plastic', c: [1, 1, 1], g: .62, u: 2 }); g.surf((u, v) => [(u - .5) * X * 2, y0 + v * (.365 - y0), -Z + .004], 8, 8, { both: false, col: (u, v) => [.01 + .05 * v * v, .12 + .42 * v * v, .24 + .62 * v] });
      const H = (x, z) => y0 + .020 + .012 * sin(x * 14 + 1) + .008 * sin(z * 22 + x * 9) + .050 * exp(-((x - .15) ** 2 + (z + .07) ** 2) / .008) + .034 * exp(-((x + .17) ** 2 + (z + .05) ** 2) / .006); g.set(col('plaster', [1, 1, 1], { u: 5 }));
      land(g, X * 2 - .012, Z * 2 - .012, H, (x, z, y) => y > .085 ? [.46, .34, .42] : [1.02, .90, .66], { n: 26, m: 16 });
    const put = (x, z, f, s = 1, r = 0) => { g.push(x, H(x, z) - .004, z, r, 0, 0, s); f(); g.pop(); };
    // branching coral, fans, tables, tubes, brains
   const branch = c => { const go = (p, a, l, r, n) => { const q = [p[0] + sin(a[0]) * cos(a[1]) * l, p[1] + cos(a[0]) * l, p[2] + sin(a[0]) * sin(a[1]) * l]; g.set(col('rock', c.map(v => v * (.8 + .16 * (3 - n))), { u: 9 })); g.tube([p, q], t => r * (1 - .35 * t), 5, { keep: 1 });
      if (n > 0) for (let i = 0; i < (n > 1 ? 3 : 2); i++) go(q, [a[0] * .6 + .45 + K.rnd(-.1, .1), a[1] + i * 2.1 + K.rnd(-.4, .4)], l * .78, r * .66, n - 1); else { g.set(col('rock', [1.3, 1.1, 1.0])); g.push(...q).sphere(r * .8, 5, 4).pop(); } }; go([0, 0, 0], [.05, 0], .036, .0085, 2); };
   const table = c => { g.set(col('rock', c, { u: 9 })); g.lathe([[.012, 0], [.008, .02], [.02, .034], [.056, .042], [.060, .047], [.03, .046], [.001, .042]], 15, { keep: 1, col: (u, v) => c.map(q => q * (.75 + .35 * v + .12 * sin(u * 50))) }); },
      brain = c => { g.set(col('knit', c, { u: 14 })); g.push(0, .012, 0).sphere(.030, 12, 7, .78).pop(); },
      tubes = c => { for (let i = 0; i < 5; i++) { const a = i * 1.3, h = .034 + .012 * (i % 3); g.set(col('rock', c, { u: 9 })); g.push(cos(a) * .013, 0, sin(a) * .013, 0, sin(a) * .2, -cos(a) * .2).lathe([[.006, 0], [.0085, h], [.0055, h + .001], [.004, h - .012]], 8, { keep: 1 }).pop(); } },
      fan = c => { g.set(col('hedge', c, { u: 12 })); for (const s of [1, -1]) g.surf((u, v) => { const a = (u - .5) * 2.2, r = .012 + v * .062 * (1 - .12 * sin(u * 19) ** 2); return [sin(a) * r * s, cos(a) * r, .005 * sin(a * 3)]; }, 12, 3, { both: false }); };
   put(-.17, -.045, () => branch([1.4, .26, .40]), 1.25); put(.115, .020, () => branch([1.4, .62, .10]), .95, 1); put(.175, -.065, () => table([.30, .95, .62]), 1.15); put(.215, .045, () => brain([.95, .74, .24]), 1); put(-.215, .070, () => brain([.74, .30, .80]), 1.1);
      put(-.09, .100, () => tubes([.62, .30, 1.0]), 1.1); put(.165, .105, () => tubes([1.4, .36, .30]), .9); put(-.115, -.085, () => fan([.90, .20, .62]), 1.5, .3); put(.05, -.110, () => fan([1.2, .50, .12]), 1.3, -.3); put(-.225, -.010, () => fan([.24, .72, .80]), 1.1, .5);
    // the bow of a sunken ship, a chest
   g.push(-.015, .062, -.035, .5, .16, .34); g.set(col('wood', [.40, .27, .17], { u: 9 })); g.surf((u, v) => { const a = (u - .5) * PI * .95, t = v, r = .046 * (1 - t * t * .82); return [sin(a) * r, .040 - cos(a) * r * 1.05 + t * t * .034, -.055 + t * .135]; }, 12, 8, { thick: .003, size: [.1, .12] });
      g.set(col('beech', [.32, .20, .12])); g.push(0, .040, -.02).box(.078, .004, .07, 0).pop(); g.push(0, .038, -.01).cyl(.0035, .0025, .115, 6).pop(); g.push(0, .115, -.01, 0, 0, PI / 2).push(0, -.032, 0).cyl(.002, .002, .064, 5).pop().pop(); g.pop();
      put(.045, .100, () => { g.set(col('beech', [.45, .22, .08])); g.push(0, .010, 0, -.5).box(.030, .016, .020, .002).pop(); g.set({ l: 'plastic', c: [1.4, .95, .25], g: .5, m: .4 }); g.push(0, .020, 0).sphere(.010, 7, 4, .5).pop(); });
    // a shoal, and a turtle
   const f = K.part(1); for (let i = 0; i < 8; i++) { const a = i * .20, r = .105 + .018 * sin(i * 2.4), y = .012 * sin(i * 3.1); f.push(cos(a) * r * 1.6, y, -sin(a) * r, a + PI / 2); f.set(col('plastic', i % 3 ? [1.5, .92, .10] : [.20, .74, 1.5], { r: -.2, g: .25 }));
      f.push(0, 0, 0, 0, 0, 0, [.42, 1, 1.5]).sphere(.0085, 7, 5).pop(); f.quad([0, .007, -.022], [0, -.007, -.022], [0, 0, -.010], [0, 0, -.010]); f.quad([0, -.007, -.022], [0, .007, -.022], [0, 0, -.010], [0, 0, -.010]); f.pop(); }
   const t = K.part(2); t.set(col('knit', [.46, .62, .24], { u: 16 })); t.push(0, 0, 0, 0, 0, 0, [1, .5, 1.2]).sphere(.026, 11, 7).pop(); t.set(col('plastic', [.80, .82, .46])); t.push(0, -.003, 0, 0, 0, 0, [1.02, .3, 1.2]).sphere(.025, 10, 5).pop(); t.push(0, .002, .038).sphere(.0095, 7, 5).pop();
      for (const s of [-1, 1]) { t.push(s * .032, -.002, .014, s * .7, 0, s * -.25).box(.036, .004, .014, .001).pop(); t.push(s * .020, -.002, -.026, s * -.6).box(.016, .003, .009, 0).pop(); }
   K.specks({ kind: 'bubble', n: 26, at: [.16, .22, .04], size: .0042, box: [.030, .14, .03], c: [.75, 1.05, 1.15] }); K.specks({ kind: 'bubble', n: 12, at: [-.10, .21, -.02], size: .0030, box: [.02, .13, .02], c: [.75, 1.05, 1.15] });
      K.specks({ kind: 'fly', n: 16, at: [0, .24, 0], size: .0022, box: [.23, .10, .12], c: [.6, .95, 1.0] });
    return (P, s) => { P[0].set(0, .235 + .012 * sin(s * .8), .0, s * .5); const a = -s * .27; P[1].set(cos(a) * .16, .295 + .014 * sin(s * .7), -sin(a) * .075 + .01, a, -.12 * sin(s * 1.4), .22); };
  }
};
