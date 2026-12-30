// The fox wood as a model for the shelf room: four seasons on one old stump, and a fox asleep under a tree the size of a fern.
import { col, land, tree, fir } from '../shelf/tiny.js';
const { sin, cos, PI, hypot, max, min, exp, atan2, abs } = Math;
export const model = {
  lamp: [1, .72, .40], high: .225, lift: .30, day: { sun: [-.52, .62, .56], col: [1.90, 1.32, .76], up: [.44, .50, .62], down: [.26, .20, .13] }, notes: [67, 71, 74, 81], air: { chords: 'G | Em7 | Cmaj7 | Dsus4', tune: 'g4h b4q | d5h b4q | e5q. d5e b4q | a4h.' },
  build(K) {
    const b = K.box, g = K.g, Y = .115, N = 44, rim = a => .222 * (1 + .05 * sin(a * 3 + 1) + .035 * sin(a * 7) + .02 * sin(a * 13)), lip = a => .135 - .024 * max(0, sin(a)) + .012 * sin(a * 5) + .010 * sin(a * 11);
    // the stump: bark with roots that spread, a broken lip, moss where it is damp, a small shelf of fungus
   b.set({ l: 'bark', c: [.74, .54, .36], u: 3 }); b.surf((u, v) => { const a = u * PI * 2, k = max(0, sin(a * 5 + .4)) ** 2, r = rim(a) * (1 + (1 - v) ** 3 * (.10 + .24 * k)) + .006 * sin(a * 31); return [cos(a) * r, v * lip(a), -sin(a) * r]; }, 60, 7,
      { both: false, size: [1.4, .14], col: (u, v) => { const a = u * PI * 2, m = max(0, sin(a * 2 + 4)) * v; return [.74 - .40 * m, .54 + .02 * m, .36 - .20 * m]; } }); b.set({ l: 'beech', c: [.86, .62, .38], u: 3 });
      b.surf((u, v) => { const a = u * PI * 2, r = rim(a) * (1 - .10 * v); return [cos(a) * r, lip(a) - .012 * v, -sin(a) * r]; }, N, 1, { both: false });
      for (const [a, y, s] of [[4.95, .060, 1], [5.12, .042, .8], [4.80, .040, .7]]) { b.set(col('plaster', [1.0, .70, .40])); b.push(cos(a) * (rim(a) + .004), y, -sin(a) * (rim(a) + .004), a, 0, 0, s).push(0, 0, 0, PI / 2).sphere(.024, 12, 5, .34).pop().pop(); }
    // the ground in four quarters, one running into the next: spring, summer, autumn, winter
   const S = [[.50, .76, .22], [.20, .50, .12], [.86, .40, .10], [.98, 1.04, 1.18]], season = (x, z) => { const a = ((atan2(-z, x) / PI / 2 + 1.0) % 1) * 4, i = Math.floor(a), f = a - i, k = f < .16 ? .5 - f / .32 : f > .84 ? (f - .84) / .32 : 0, j = f < .5 ? (i + 3) % 4 : (i + 1) % 4; return [i, j, k]; },
      H = (x, z) => Y + .006 * sin(x * 26) * cos(z * 22) + .032 * exp(-((x + .005) ** 2 + (z + .045) ** 2) / .007), pick = [3, 2, 1, 0]; g.set(col('hedge', [1, 1, 1], { u: 5 }));
      land(g, .404, .404, H, (x, z) => { const [i, j, k] = season(x, z), A = S[pick[i]], B = S[pick[j]], n = 1 + .12 * sin(x * 90 + z * 40); return A.map((v, e) => (v * (1 - k) + B[e] * k) * n); }, { round: 1, n: 12, m: 40 });
    // the great tree: leaves on the left, bare and white on the right
   g.push(.0, H(0, -.05) - .006, -.052); g.set(col('bark', [.42, .30, .21])); g.tube([[0, 0, 0], [-.006, .060, .004], [.004, .120, 0], [-.004, .170, .002]], t => .021 - .010 * t, 9, { keep: 1 });
      for (const [x, y, z] of [[-.044, .006, .020], [.040, .004, .018], [.020, .004, -.040], [-.026, .004, -.036]]) g.tube([[0, .020, 0], [x * .5, .012, z * .5], [x, y - .010, z]], t => .012 - .009 * t, 5, { keep: 1 }); const limb = (P, r) => g.tube(P, t => r * (1 - .7 * t), 5, { keep: 1 });
      limb([[0, .110, 0], [-.050, .165, .010], [-.090, .205, .016]], .010); limb([[0, .150, 0], [-.024, .205, -.010], [-.030, .245, -.010]], .008); limb([[0, .118, 0], [.050, .170, .006], [.100, .200, .012]], .010); limb([[0, .155, 0], [.026, .210, .004], [.040, .262, .004]], .008);
      limb([[.050, .170, .006], [.066, .206, .024], [.072, .240, .034]], .005); limb([[.050, .170, .006], [.084, .178, -.012], [.122, .176, -.020]], .005); limb([[.026, .210, .004], [.060, .236, -.012], [.082, .264, -.016]], .004); limb([[.076, .186, .010], [.108, .212, .030], [.118, .238, .036]], .004);
      limb([[.032, .232, .004], [.014, .262, .018], [.010, .286, .020]], .003);
   g.set(col('plaster', [1.05, 1.12, 1.3])); for (const [x, y, z, s] of [[.050, .177, .006, .012], [.090, .203, .012, .011], [.076, .188, .010, .010], [.110, .183, -.018, .010], [.036, .240, .004, .009], [.068, .220, .030, .008], [.074, .262, -.014, .008]]) g.push(x, y, z, 0, 0, .3).sphere(s, 7, 4, .42).pop();
      [[-.092, .216, .016, .046], [-.054, .232, .036, .042], [-.034, .262, -.006, .050], [-.076, .196, -.026, .040], [-.120, .190, .012, .034], [-.020, .222, .034, .034], [-.066, .270, .010, .034],
      [.004, .250, -.014, .030]].forEach(([x, y, z, r], i) => { const c = [[1.15, .50, .08], [1.2, .70, .12], [.95, .28, .07], [.60, .66, .16]][(i * 3) % 4]; g.set(col('hedge', c, { u: 9 })); g.push(x, y, z, i).sphere(r, 9, 6, .82, (u, v) => [...c.map(q => q * (.62 + .6 * v)), .6 + .4 * v]).pop(); }); g.pop();
   for (const [x, z, s] of [[.142, .018, .110], [.166, -.040, .085], [.118, -.100, .120], [.156, .066, .062]]) { g.push(x, H(x, z) - .004, z); fir(g, s, [.12, .22, .20], { n: 4, snow: .85 }); g.pop(); } g.push(-.160, H(-.16, -.045) - .003, -.045);
      tree(g, .110, [.24, .56, .12], { r: K.r, blobs: [[0, .62, 0, .32], [.2, .54, .05, .2], [-.18, .58, 0, .2]] }); g.pop(); g.push(-.150, H(-.15, .070) - .003, .070); tree(g, .080, [1.05, .60, .68], { r: K.r, blobs: [[0, .66, 0, .32], [.2, .56, .02, .22], [-.19, .6, .04, .2]] }); g.pop();
    // small things: ferns, toadstools, stones, flowers
   for (const [x, z, s] of [[-.052, .150, 1], [-.030, .162, .7], [-.070, .140, .8]]) { g.push(x, H(x, z), z, 0, 0, 0, s); g.set(col('plaster', [1.1, 1.0, .85])); g.cyl(.0035, .0030, .013, 6, 0); g.set(col('plastic', [1.0, .10, .06], { r: -.1 }));
      g.push(0, .012, 0).lathe([[.0105, 0], [.008, .006], [.001, .009]], 10, { keep: 1 }).pop(); g.pop(); } g.set(col('rock', [.56, .54, .52])); for (const [x, z, s] of [[.082, .128, .013], [.098, .118, .009], [-.180, .020, .012]]) g.push(x, H(x, z), z, x * 50).sphere(s, 7, 5, .7).pop();
      for (let i = 0; i < 26; i++) { const a = 2.0 + K.rnd(0, 1.5), r = K.rnd(.11, .185), x = cos(a) * r, z = sin(a) * r; g.set(col('hedge', [.40, .74, .20], { u: 9 })); g.push(x, H(x, z), z, i, .2).box(.0012, .012, .0012, 0).pop();
      if (i % 2) { g.set(col('plastic', i % 4 === 1 ? [1.3, .9, .2] : [1.2, 1.1, 1.3])); g.push(x, H(x, z) + .013, z).sphere(.0028, 5, 3).pop(); } }
    // asleep: curled round, nose under the brush. It breathes
   const f = K.part(1), O = { l: 'hedge', c: [1.35, .42, .08], u: 14, r: .1 }, body = (q, s) => {
      const arc = (a0, a1, r, w, c0, c1) => q.set({ ...O, c: [1, 1, 1] }).surf((u, v) => { const a = a0 + (a1 - a0) * v, e = u * PI * 2, W = w(v); return [cos(a) * (r + cos(e) * W), .0 + W * .72 + sin(e) * W * .78, sin(a) * (r + cos(e) * W)]; }, s > .9 ? 8 : 6, s > .9 ? 10 : 7,
      { both: false, wrap: false, col: (u, v) => { const t = sin(u * PI * 2) < -.2 ? .35 : 0; return (v > .80 ? c1 : c0).map((k, i) => k + ([1.1, .95, .8][i] - k) * t); } }); arc(.2, 3.6, .0175, v => .0125 * sin(PI * (.10 + .80 * v)) ** .6 + .0005, [1.35, .42, .08], [1.35, .42, .08]);
      arc(3.3, 6.0, .0225, v => .0088 * sin(PI * (.06 + .94 * v)) ** .7 + .0004, [1.30, .40, .08], [1.3, 1.2, 1.1]); q.set(O); q.push(cos(.05) * .019, .0125, sin(.05) * .019, -1.0); q.sphere(.0098, 9, 6, .82); q.set({ ...O, c: [1.3, 1.15, .95] });
      q.push(0, -.002, .0095, 0, 1.45).lathe([[.0052, 0], [.0020, .0085], [.001, .0095]], 7, { keep: 1 }).pop(); q.set(col('plastic', [.04, .03, .03])); q.push(0, -.0022, .0195).sphere(.0016, 5, 4).pop();
      for (const e of [-1, 1]) { q.set(O); q.push(e * .0055, .0065, -.002, 0, -.3, e * -.25).lathe([[.0040, 0], [.001, .0095]], 5, { keep: 1 }).pop(); q.set(col('plastic', [.08, .04, .03])); q.push(e * .0050, .0015, .0082, 0, 0, e * .3).box(.0036, .0008, .0008, 0).pop(); } q.pop(); void s; };
      f.push(.018, 0, .072, .5, 0, 0, 1.55); body(f, 1); f.pop(); for (const [x, z, r] of [[-.030, .088, 2.2], [-.012, .112, -.6]]) { f.push(x, H(x, z) - H(.018, .072), z, r, 0, 0, .78); body(f, .6); f.pop(); }
   K.specks({ kind: 'snow', n: 26, at: [.110, .215, 0], size: .0032, box: [.070, .110, .110], c: [.95, 1.0, 1.15] }); K.specks({ kind: 'snow', n: 16, at: [-.090, .200, .02], size: .0050, box: [.080, .090, .110], c: [[1.2, .50, .10], [1.2, .75, .15], [.95, .28, .08]] });
      K.specks({ kind: 'fly', n: 9, at: [-.08, .17, .06], size: .0028, box: [.09, .04, .08], c: [1.3, 1.0, .5] });
    const fy = H(.018, .072); return (P, t) => { const k = 1 + .020 * sin(t * 1.5); P[0].m.makeScale(1, k, 1).setPosition(0, fy, 0); }; void hypot; void min; void abs;
  }
};
