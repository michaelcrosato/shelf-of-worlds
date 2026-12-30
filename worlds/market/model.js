// The night market as a model for the shelf room: a wet neon street inside an old television. See worlds/shelf/tiny.js for how a model is made.
import { col } from '../shelf/tiny.js';
const NEON = [[1, .16, .50], [.10, 1, .80], [1, .72, .16], [.40, .42, 1], [1, .34, .20]];
export const model = {
  lamp: [1, .42, .66], high: .25, over: .72, day: { sun: [.15, .8, .6], col: [.62, .42, .80], up: [.34, .28, .62], down: [.60, .18, .44] }, notes: [69, 72, 76, 74, 71], air: { chords: 'Am | C | Am7 | D7', tune: 'a4q c5q e5q | d5h b4q | c5q. a4e g4q | a4h.' },
  build(K) {
    const b = K.box, g = K.g, G = K.glass, x0 = -.052, wood = o => ({ l: 'beech', c: [.40, .17, .07], u: 3, r: -.22, ...o });
    // the set: a rounded case with a deep frame, a cloth over the speaker, two knobs, splayed legs and a pair of aerials
   b.set(wood()); for (const [x, y, w, h] of [[-.258, .25, .046, .36], [.222, .25, .116, .36], [x0 + .01, .409, .40, .042], [x0 + .01, .093, .40, .048]]) b.push(x, y, .135).box(w, h, .05, .014).pop();
      for (const [x, y, w, h] of [[-.272, .25, .018, .36], [.272, .25, .018, .36], [0, .423, .54, .018], [0, .077, .54, .018]]) b.push(x, y, -.02).box(w, h, .30, .008).pop(); b.push(0, .25, -.165).box(.53, .35, .012, .004).pop();
   b.set({ l: 'fabric', c: [.62, .46, .26], u: 9 }); b.push(.222, .19, .161).box(.082, .17, .004, 0).pop(); for (const y of [.375, .315]) { b.set({ l: 'plastic', c: [.90, .78, .52], r: -.2, m: .3 }); b.push(.222, y, .160, 0, Math.PI / 2).cyl(.024, .021, .022, 14).pop(); b.set(col('plastic', [.12, .06, .04]));
      b.push(.222, y + .012, .184).box(.004, .016, .002, 0).pop(); }
   b.set({ l: 'plastic', c: [1, .72, .34], m: .62, r: -.14 }); for (const s of [-1, 1]) { b.tube([[s * .012, .432, -.05], [s * .14, .60, -.07]], .0028, 5, { keep: 1 }); b.push(s * .14, .602, -.07).sphere(.007, 7, 5).pop(); } b.push(0, .432, -.05).cyl(.030, .022, .014, 12).pop(); b.set(wood());
      for (const x of [-.2, .2]) for (const z of [-.1, .1]) b.tube([[x, .072, z], [x * 1.16, 0, z * 1.2]], t => .012 - .005 * t, 7, { keep: 1 });
    // the street
   const y = .118; g.set({ l: 'tile', c: [.070, .062, .100], u: 5, r: -.30 }); g.patch([-.24, y, .11], [.40, 0, 0], [0, 0, -.26], .04); g.set(col('plaster', [.05, .05, .12])); g.patch([-.25, y, -.150], [.42, 0, 0], [0, .29, 0], .1); g.set(col('plaster', [.04, .03, .08]));
      g.patch([-.25, .398, -.15], [.42, 0, 0], [0, 0, .26], .1);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
     const z = -.128 + i * .062, w = .058, h = .24 + .03 * ((i * 7 + s) % 3), x = x0 + s * (.165 - i * .006), c = NEON[(i * 2 + (s > 0 ? 1 : 0)) % 5], d = NEON[(i * 3 + (s > 0 ? 2 : 1)) % 5]; g.set(col('plaster', [[.34, .16, .34], [.14, .26, .36], [.40, .18, .14]][i % 3])); g.push(x, y, z).block(.085, h, w).pop();
        const f = x - s * .0435;
     for (let j = 0; j < 4; j++) { const on = K.rnd() < .7; g.set({ l: 'plastic', c: on ? [1, .66, .30] : [.10, .16, .26], g: on ? 1.5 : .1 });
        for (const e of [-.013, .013]) { const yy = y + .098 + j * .036; if (s < 0) g.quad([f + .001, yy, z + e + .008], [f + .001, yy, z + e - .008], [f + .001, yy + .020, z + e - .008], [f + .001, yy + .020, z + e + .008]);
        else g.quad([f - .001, yy, z + e - .008], [f - .001, yy, z + e + .008], [f - .001, yy + .020, z + e + .008], [f - .001, yy + .020, z + e - .008]); } }
      // the first house on each side shows us its face
     if (i === 3) for (let j = 0; j < 5; j++) for (let e = 0; e < 2; e++) { const on = K.rnd() < .75; g.set({ l: 'plastic', c: on ? [[1, .66, .30], [1, .40, .60], [.40, .90, 1]][(j + e) % 3] : [.10, .10, .24], g: on ? 1.1 : .1 });
        g.patch([x - .034 + e * .038, y + .052 + j * .036, z + w / 2 + .001], [.026, 0, 0], [0, .021, 0]); }
      // a stall: a lit counter, an awning in stripes, and a tall sign
     g.set({ l: 'plastic', c: [1, .74, .42], g: 1.5 }); g.push(f - s * .002, y + .040, z).box(.004, .030, w - .012, 0).pop(); g.set(col('beech', [.36, .16, .08])); g.push(f - s * .012, y + .012, z).box(.022, .026, w - .008, .002).pop();
        for (let k = 0; k < 4; k++) { g.set(col('fabric', k % 2 ? [.86, .80, .70] : c.map(v => v * .8), { g: .18 })); const a = z - w / 2 + .003 + k * (w - .006) / 4, e = a + (w - .006) / 4, P = [[f, y + .088, a], [f, y + .088, e], [f - s * .046, y + .060, e], [f - s * .046, y + .060, a]]; g.quad(...(s < 0 ? P : P.reverse()));
        g.quad(...(s < 0 ? P.reverse() : P.reverse())); }
     g.set(col('plastic', [.03, .03, .05])); g.push(f - s * .020, y + .155, z + .02).box(.034, .088, .006, .001).pop();
        for (let k = 0; k < 3; k++) { g.set({ l: 'plastic', c: d, g: 6 }); g.push(f - s * .020, y + .180 - k * .026, z + .0242).box(.020, .0036, .001, 0).pop(); g.push(f - s * .020 + (k % 2 ? .008 : -.008), y + .173 - k * .026, z + .0242).box(.0036, .014, .001, 0).pop(); } g.set({ l: 'plastic', c: c, g: .22 });
        g.push(x0 + s * .062, y + .0012, z + .01).box(.055, .0004, .040, 0).pop();
    }
    // the big sign at the end, a ship of the air over it, strings of lanterns
   g.set({ l: 'plastic', c: [1, .20, .55], g: 5 }); for (const [x, w, yy, h] of [[0, .13, .30, .004], [0, .13, .262, .004], [-.064, .004, .281, .040], [.064, .004, .281, .040], [-.03, .034, .281, .0036], [.03, .034, .274, .0036], [.03, .034, .288, .0036]]) g.push(x0 + x, yy, -.146).box(w, h, .003, 0).pop();
      g.set({ l: 'plastic', c: [.16, 1, .85], g: 3 }); g.push(x0, .232, -.146).box(.10, .012, .002, 0).pop();
      for (const [z, yy] of [[-.06, .285], [.01, .312], [.07, .336]]) { g.set(col('plastic', [.02, .02, .03])); const P = Array.from({ length: 9 }, (_, i) => [x0 - .122 + i * .0305, yy - .020 * Math.sin(i / 8 * Math.PI), z]); g.tube(P, .0008, 3);
      for (let i = 1; i < 8; i += 2) { g.set({ l: 'plastic', c: i % 4 === 1 ? [1, .62, .20] : [1, .26, .14], g: 3.4 }); g.push(P[i][0], P[i][1] - .010, z).sphere(.0085, 7, 5, .9).pop(); } }
    // people: two that stand, one that walks up and down under an umbrella; a cart
   const body = (q, x, z, c, u) => { q.set(col('fabric', c)); q.push(x, y, z); q.lathe([[.0095, .0], [.0085, .02], [.006, .034], [.001, .036]], 8, { keep: 1 }); q.set(col('plastic', [.70, .42, .28])); q.push(0, .041, 0).sphere(.0062, 7, 5).pop(); q.set(col('plastic', [.08, .05, .05]));
      q.push(0, .0435, -.001).sphere(.0062, 7, 4, .8).pop(); if (u) { q.set(col('fabric', u, { g: .25 })); q.push(0, .054, 0).lathe([[.024, 0], [.016, .008], [.001, .012]], 9, { keep: 1 }).pop(); } q.pop(); }; body(g, x0 - .055, .055, [.10, .50, .40]); body(g, x0 + .066, .0, [.50, .16, .12]);
      body(g, x0 + .055, -.07, [.6, .5, .2]); body(K.part(1), x0 + .012, .02, [.62, .14, .16], [1, .24, .34]);
   g.set(col('beech', [.6, .16, .08])); g.push(x0 - .040, y + .018, -.045).box(.036, .020, .026, .002).pop(); g.set({ l: 'plastic', c: [1, .7, .3], g: 2.4 }); g.push(x0 - .040, y + .032, -.045).box(.030, .006, .020, 0).pop(); g.set(col('fabric', [.9, .3, .1], { g: .3 }));
      g.push(x0 - .040, y + .058, -.045).lathe([[.030, 0], [.001, .014]], 8, { keep: 1 }).pop();
    K.specks({ kind: 'rain', n: 74, at: [x0, .255, .02], size: .0016, box: [.17, .14, .11], c: [.55, .72, 1.1] }); K.specks({ kind: 'smoke', n: 5, at: [x0 - .04, .19, -.03], size: .018, box: [.012, .035, .01], c: [.40, .30, .34] });
    G.set({ l: 'plastic', c: [.8, .9, 1], r: 0 }); G.surf((u, v) => { const a = (u - .5) * 2, c = (v - .5) * 2; return [x0 + .005 + a * .192, .250 + c * .140, .134 + .024 * (1 - a * a) * (1 - c * c)]; }, 10, 8, { both: false });
    return (P, t) => { const u = (t * .045) % 1, z = u < .5 ? -.09 + u * .30 : .06 - (u - .5) * .30; P[0].set(0, Math.abs(Math.sin(t * 6)) * .0014, z - .02); };
  }
};
