// The jungle temple as a model for the shelf room: grown shut in a big jar, with a waterfall and a red bird.
import { col, land } from '../shelf/tiny.js';
const { sin, cos, PI, hypot, max, exp, abs } = Math;
export const model = {
  lamp: [.72, 1, .52], high: .22, day: { sun: [.35, .85, .45], col: [1.70, 1.52, .86], up: [.36, .54, .36], down: [.12, .19, .07] }, notes: [74, 76, 79, 76, 71], air: { chords: 'Em7 | G | Am7 | Bm7', tune: 'd5q e5q g5q | e5h b4q | c5q. e5e a5q | f#5h.' },
  build(K) {
    const b = K.box, g = K.g, G = K.glass, R = .205, y0 = .078;
    // the jar with its cork, a paper label on string; stones, sand and earth in layers under the moss
   G.set({ l: 'plastic', c: [.86, 1, .90], r: 0 }); G.lathe([[.001, .004], [.17, .004], [R, .016], [R + .004, .05], [R + .004, .300], [R - .012, .345], [.150, .374], [.138, .386], [.138, .408], [.146, .412], [.146, .420], [.138, .422]], 34, { keep: 1 }); b.set({ l: 'bark', c: [1.25, .84, .50], u: 3 });
      b.push(0, .400, 0).lathe([[.001, 0], [.128, 0], [.134, .026], [.150, .028], [.153, .036], [.150, .052], [.001, .054]], 28, { keep: 1 }).pop(); b.set({ l: 'fabric', c: [.74, .60, .38], u: 9 });
      b.push(0, .392, 0).tube(Array.from({ length: 29 }, (_, i) => [cos(i / 28 * PI * 2) * .142, .003 * sin(i), sin(i / 28 * PI * 2) * .142]), .0034, 5, { keep: 1 }).pop(); b.tube([[.030, .392, .140], [.040, .372, .164], [.048, .352, .188]], .0018, 4, { keep: 1 }); b.set({ l: 'card', c: [.95, .86, .64], u: 4 });
      b.push(.052, .328, .200, .25, -.05, -.10).box(.036, .050, .0014, .0005).pop(); b.set({ l: 'card', c: [.20, .36, .20], u: 4 }); for (const y of [.338, .330, .322]) b.push(.0524, y, .2012, .25, -.05, -.10).box(.022, .002, .0006, 0).pop();
    const lay = [[.014, .034, [.52, .46, .40], 'rock'], [.034, .046, [1.0, .82, .52], 'plaster'], [.046, .078, [.20, .12, .07], 'bark']]; for (const [a, c, k, l] of lay) { g.set({ l, c: k, u: 6 }); g.lathe([[R - .006, a], [R - .003, c]], 34, { keep: 1 }); }
   const H = (x, z) => y0 + .010 * sin(x * 21) * cos(z * 23) + .034 * exp(-(x * x + (z + .035) ** 2) / .012) - .024 * exp(-((x - .118) ** 2 + (z - .062) ** 2) / .0016), rr = R - .004; g.set(col('hedge', [1, 1, 1], { u: 5 }));
      land(g, rr * 2, rr * 2, H, (x, z) => { const p = abs(x + .012 * sin(z * 40)) < .013 && z > .03; return p ? [.74, .56, .34] : [.22 + .08 * sin(x * 60), .50 + .12 * sin(z * 50 + x * 20), .10]; }, { round: 1, n: 12, m: 34 });
    // the temple: steps of old stone, a dark door with a glow far in, moss along every ledge
   const st = { l: 'rock', c: [.80, .72, .54], u: 5 }; g.push(0, .100, -.042); const T = [[.200, .036, .150], [.160, .034, .118], [.120, .032, .088], [.082, .030, .062]]; let y = 0;
      T.forEach(([w, h, d], i) => { g.set({ ...st, c: st.c.map(v => v * (.90 + .06 * i)) }); g.push(0, y + h / 2, 0).box(w, h, d, .004).pop(); g.set(col('hedge', [.30, .58, .14], { u: 9 }));
      for (let k = 0; k < 6; k++) { const u = K.rnd(-.5, .5), s = K.rnd(.006, .013); g.push(u * w, y + h, d / 2 - .004, k).sphere(s, 6, 4, .55).pop(); } y += h; });
   g.set({ ...st, c: [.92, .84, .64] }); g.push(0, y + .017, 0).box(.054, .034, .042, .003).pop(); g.push(0, y + .038, 0).box(.066, .010, .052, .003).pop(); g.set({ l: 'plastic', c: [1, .66, .20], g: 2.4 }); g.push(0, y + .014, .0214).box(.014, .022, .001, 0).pop(); g.set({ ...st, c: [.96, .86, .66] });
      for (let i = 0; i < 11; i++) g.push(0, .006 + i * .0118, .080 - i * .0054).box(.038, .012, .014, .001).pop();
      for (const s of [-1, 1]) { g.push(s * .024, .066, .056, 0, -1.145).box(.008, .152, .012, .001).pop(); g.push(s * .060, .024, .086).box(.016, .050, .016, .003).pop(); g.push(s * .060, .054, .086).sphere(.011, 8, 6).pop(); } g.set({ l: 'plastic', c: [.02, .03, .02] });
      for (const s of [-1, 1]) g.push(s * .068, .016, .0752).box(.020, .024, .001, 0).pop(); g.pop();
    // a waterfall down the right shoulder into a pool
   g.set({ l: 'plastic', c: [.75, 1.05, 1.0], g: .30, r: -.2 }); g.surf((u, v) => { const q = v, k = .009 + .004 * sin(v * 9); return [.112 + (u - .5) * 2 * k + .008 * q, .206 - q * .128 + .012 * sin(q * PI) * .3, -.012 + .050 * q ** .7 + .006 * cos((u - .5) * 3)]; }, 4, 9,
      { both: true, thick: .001, col: (u, v) => { const s = .7 + .5 * abs(sin(u * 17 + v * 3)); return [.62 * s, .98 * s, .96 * s]; } }); g.set({ l: 'rock', c: [.44, .42, .32], u: 7 });
      for (const [x, yy, z, s] of [[.112, .180, -.044, .040], [.135, .138, -.026, .032], [.088, .150, -.022, .022], [.138, .098, .010, .024], [.090, .092, .030, .014]]) g.push(x, yy, z, x * 40).sphere(s, 8, 5, .82).pop(); g.set({ l: 'plastic', c: [.12, .46, .42], r: -.32 });
      g.push(.118, .0735, .064).surf((u, v) => [cos(v * PI * 2) * u * .042, 0, -sin(v * PI * 2) * u * .034], 2, 18, { both: false }).pop();
    // palms, broad leaves, vines from the neck of the jar
   const palm = (x, z, h, r) => { g.push(x, H(x, z) - .004, z, r); g.set(col('bark', [.50, .36, .22])); g.tube([[0, 0, 0], [h * .10, h * .5, 0], [h * .26, h, 0]], t => .0052 - .002 * t, 6, { keep: 1 });
      for (let i = 0; i < 7; i++) { const a = i * .898 + .2, L = .058; g.set(col('hedge', [.24 + .08 * (i % 2), .62, .16], { u: 9 }));
      g.surf((u, v) => { const t = v * L, w = .0095 * sin(PI * (.12 + .88 * v)) * (u - .5) * 2, y = h + .018 * sin(v * 2.4) - .034 * v * v; return [h * .26 + cos(a) * t - sin(a) * w, y - abs(u - .5) * .008, sin(a) * t + cos(a) * w]; }, 2, 4, { thick: .0005 }); } g.pop(); }; palm(-.128, .050, .150, .4);
      palm(.060, .112, .085, 2.6); palm(-.150, -.030, .185, -.4); palm(.152, -.040, .165, 3.4);
   for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .100 + .080 * ((i * 7) % 10) / 10, x = cos(a) * r, z = sin(a) * r; if (hypot(x - .118, z - .06) < .05 || abs(x) < .03 && z > 0 || hypot(x, z + .04) < .09) continue; g.push(x, H(x, z), z, a);
      for (let k = 0; k < 4; k++) { const e = k * PI / 2; g.set(col('hedge', k % 2 ? [.18, .52, .20] : [.40, .70, .16], { u: 9 }));
      g.surf((u, v) => { const t = v * .036, w = .012 * sin(PI * (.06 + .94 * v)) * (u - .5) * 2; return [cos(e) * t - sin(e) * w, .030 * sin(v * 2.0), sin(e) * t + cos(e) * w]; }, 2, 3, { thick: .0005 }); } g.pop(); }
   for (let i = 0; i < 9; i++) { const a = i * .70 + .4, r = .120 + .04 * (i % 3) / 2, L = .06 + .05 * ((i * 5) % 7) / 6; g.set(col('hedge', [.22, .50, .14], { u: 9 })); const x = cos(a) * r, z = sin(a) * r * .9 - .02; g.tube([[x, .385, z], [x + .008, .385 - L * .5, z], [x - .004, .385 - L, z]], .0015, 4, { keep: 1 });
      for (let k = 1; k < 6; k++) g.push(x + .004 * sin(k * 2), .385 - L * k / 5.4, z, k * 1.7, 0, .5).sphere(.0062, 5, 3, .4).pop(); }
   const p = K.part(1); p.set(col('fabric', [1.4, .16, .06], { g: .15 })); p.push(0, 0, 0, 0, PI / 2).lathe([[.001, -.014], [.004, -.004], [.0036, .006], [.001, .011]], 7, { keep: 1 }).pop(); p.push(0, 0, -.020).box(.004, .001, .020, 0).pop(); p.set(col('fabric', [.1, .40, .95], { g: .15 }));
      for (const s of [-1, 1]) { p.push(s * .009, .003, 0, 0, 0, s * .35).box(.018, .0012, .010, 0).pop(); } p.set(col('plastic', [1.2, .8, .2])); p.push(0, 0, .013).sphere(.002, 5, 3).pop();
    K.specks({ kind: 'fly', n: 22, at: [0, .20, .03], size: .0040, box: [.15, .09, .11], c: [1.0, 1.35, .40] }); K.specks({ kind: 'smoke', n: 9, at: [.115, .095, .055], size: .018, box: [.026, .016, .020], c: [.70, .85, .78] });
    return (P, t) => { const a = t * .55; P[0].set(cos(a) * .115, .285 + .018 * sin(t * .9), sin(a) * .105, -a, 0, -.35 + .25 * sin(t * 9) * (sin(t * .6) > 0 ? 1 : .1)); }; void max;
  }
};
