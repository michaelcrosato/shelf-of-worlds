// The night train as a model for the shelf room: round a snowy mountain on a cake stand, through a tunnel and over a viaduct.
import { col, fir, house } from '../shelf/tiny.js';
const { sin, cos, PI, max, exp, abs, sqrt } = Math, RT = .186, YT = .226;
export const model = {
  lamp: [.66, .80, 1], high: .270, over: .70, day: { sun: [.52, .66, .54], col: [.62, .80, 1.20], up: [.16, .23, .46], down: [.17, .21, .34] }, notes: [74, 79, 81, 83, 86], air: { chords: 'G | D/F# | Em | C', tune: 'd5q g5q a5q | b5h a5q | g5q. f#5e e5q | g5h.' },
  build(K) {
    const b = K.box, g = K.g, R = .236;
    // the stand: glazed china with a scalloped edge and a thin gold line
   b.set({ l: 'plastic', c: [.86, .93, 1.02], r: -.30 }); b.lathe([[.001, 0], [.112, 0], [.118, .006], [.104, .018], [.050, .032], [.026, .052], [.022, .078], [.034, .092], [.024, .104], [.040, .126], [.120, .142], [R - .012, .150], [R, .158], [R - .002, .165], [.001, .163]], 30, { keep: 1 });
      for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; b.push(cos(a) * (R - .004), .154, sin(a) * (R - .004)).sphere(.0235, 7, 4, .36).pop(); } b.set({ l: 'plastic', c: [1.1, .76, .30], m: .62, r: -.14 });
      for (const [r, y] of [[.1165, .0075], [.0345, .092]]) b.push(0, y, 0).tube(Array.from({ length: 33 }, (_, i) => [cos(i / 32 * PI * 2) * r, 0, sin(i / 32 * PI * 2) * r]), .0022, 5, { keep: 1 }).pop();
    // snow piled on it like icing, up to the track everywhere but in front, where the line crosses open air
   const gap = a => max(0, 1 - (abs(a - PI / 2) / .92) ** 4), H = (x, z) => { const r = sqrt(x * x + z * z), a = Math.atan2(z, x), v = r > .12 ? gap(a) * Math.min(1, (r - .12) / .035) : 0;
      return .164 + (YT - .172) * (r < .205 ? 1 : max(0, 1 - (r - .205) / .022)) * (1 - v) + .004 * sin(x * 40) * cos(z * 36) + .03 * exp(-r * r / .009); }; g.set(col('plaster', [1, 1, 1], { u: 5 }));
      g.surf((u, v) => { const r = u * .226, a = v * PI * 2, x = cos(a) * r, z = -sin(a) * r; return [x, H(x, z), z]; }, 12, 40, { both: false, size: [1, 1], col: u => u > .9 ? [.80, .88, 1.05] : [.92, .98, 1.12] });
    // a stream under the viaduct
    g.set({ l: 'plastic', c: [.20, .42, .62], r: -.3 }); g.surf((u, v) => { const t = v, x = .012 * sin(t * 6) + (u - .5) * (.018 + .018 * t); return [x, H(x, .100 + t * .118) + .0014 + .010 * (1 - t) ** 6, .100 + t * .118]; }, 3, 12, { both: false });
    // the mountain, with a second peak: ridges run down from the top, bare rock where it is steep
   const P = [[-.012, -.030, .235, .086, 7, .3], [.076, -.004, .150, .060, 6, 1.1], [-.084, .004, .118, .058, 5, 2.0], [.024, .062, .058, .046, 5, .4]], ridge = (a, k) => 1 - abs(((a * k / PI / 2 % 1 + 1) % 1) * 2 - 1),
      M = (x, z) => { let y = 0; for (const [px, pz, h, w, k, o] of P) { const dx = x - px, dz = z - pz, r = sqrt(dx * dx + dz * dz), q = ridge(Math.atan2(dz, dx) + o + r * 9, k), t = r / (w * (.80 + .55 * q)); y = max(y, h * (1 / (1 + t * t * 1.5) - .18 + .16 * exp(-t * 3.4)));
      } return YT - .034 + y + .003 * sin(x * 130) * sin(z * 117); }; g.set(col('rock', [1, 1, 1], { u: 6 }));
      g.surf((u, v) => { const r = u * .150, a = v * PI * 2, x = -.004 + cos(a) * r, z = -.004 - sin(a) * r; return [x, M(x, z), z]; }, 13, 46,
      { both: false, size: [1, 1], col: (u, v) => { const r = u * .150, a = v * PI * 2, x = -.004 + cos(a) * r, z = -.004 - sin(a) * r, p = P.reduce((m, q) => { const k = q[2] / (1 + ((x - q[0]) ** 2 + (z - q[1]) ** 2) / q[3] ** 2); return k > m[0] ? [k, q] : m; }, [0, P[0]])[1], d = sqrt((x - p[0]) ** 2 + (z - p[1]) ** 2),
      q = ridge(Math.atan2(z - p[1], x - p[0]) + p[5] + d * 9, p[4]); return q < .34 && d > .012 && d < p[3] * 1.3 ? [.20, .23, .36] : q < .46 && d > .008 && d < p[3] * 1.4 ? [.56, .62, .80] : [1.0, 1.07, 1.26]; } });
    // the track; the viaduct with its arches
   g.set(col('beech', [.30, .20, .14])); for (let i = 0; i < 48; i++) { const a = i / 48 * PI * 2; g.push(cos(a) * RT, YT + .0002, sin(a) * RT, -a).patch([-.011, 0, .0028], [.022, 0, 0], [0, 0, -.0056]).pop(); } g.set({ l: 'plastic', c: [.70, .72, .78], m: .8, r: -.1 });
      for (const r of [RT - .0065, RT + .0065]) g.push(0, YT + .0016, 0).tube(Array.from({ length: 41 }, (_, i) => [cos(i / 40 * PI * 2) * r, 0, sin(i / 40 * PI * 2) * r]), .0011, 3, { keep: 1 }).pop(); const n = 7, da = 1.66 / n, st = [.62, .58, .60];
      for (let i = 0; i < n; i++) { const a = PI / 2 - .83 + (i + .5) * da, w = 2 * RT * Math.tan(da / 2) * 1.06, h = YT - .004 - .158, q = w * .5 - .0052,
      A = [[-w / 2, 0], [-q, 0], ...Array.from({ length: 9 }, (_, k) => { const t = PI - k / 8 * PI; return [cos(t) * q, h - .012 - q + sin(t) * q]; }), [q, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]; g.push(cos(a) * RT, .158, sin(a) * RT, PI / 2 - a); g.set(col('rock', st, { u: 7 }));
      g.push(0, 0, -.012).extrude(A, .024).pop(); g.set(col('rock', [.74, .70, .72], { u: 7 })); for (const z of [-.0135, .0135]) g.push(0, h + .003, z).box(w, .007, .003, .001).pop(); g.set(col('plaster', [1, 1.06, 1.2])); for (const z of [-.0135, .0135]) g.push(0, h + .0072, z).box(w, .002, .0036, 0).pop(); g.pop(); }
    // the tunnel's two mouths; a halt with a lit window; firs; a signal
   for (const [a, r] of [[-2.35, .1], [-.80, -.1]]) { const x = cos(a) * RT, z = sin(a) * RT; g.push(x, YT - .004, z, -a + r); g.set(col('rock', [.58, .54, .56], { u: 7 })); const o = Array.from({ length: 11 }, (_, k) => { const t = k / 10 * PI; return [cos(t) * .0165, .017 + sin(t) * .0165]; });
      g.push(0, 0, -.006).extrude([[.028, 0], [.028, .040], [.018, .050], [-.018, .050], [-.028, .040], [-.028, 0], [-.0165, 0], ...o.reverse(), [.0165, 0]], .012).pop(); g.pop(); } for (let i = 0; i < 7; i++) { const a = -2.25 + i * .22; g.set(col('plaster', [.95, 1.02, 1.18], { u: 5 }));
      g.push(cos(a) * (RT - .002), YT + .028, sin(a) * (RT - .002), -a).push(0, 0, 0, PI / 2).sphere(.030, 9, 6, .88).pop().pop(); g.set({ l: 'plastic', c: [.01, .01, .02] }); }
   { const a = .06, x = cos(a) * (RT - .036), z = sin(a) * (RT - .036); g.push(x, H(x, z) - .004, z, -a + PI / 2); house(g, .040, .022, .024, [.52, .28, .15], { snow: 1, wall: 'wood', u: 9, win: [2, 1], glow: 3.4 }); g.pop(); } { const a = 2.95, x = cos(a) * (RT - .034), z = sin(a) * (RT - .034);
      g.push(x, H(x, z) - .004, z, -a + PI / 2); house(g, .032, .018, .020, [.60, .36, .20], { snow: 1, wall: 'wood', u: 9, win: [2, 1], glow: 3.4 }); g.pop(); } for (let i = 0; i < 12; i++) { const a = [2.55, 2.75, 3.2, 3.42, .30, -.12, -.30, 2.35, .52, 3.6, -.46, .80, 2.2, 1.0, 2.05, .14, 3.05][i],
      r = i % 3 === 0 ? .208 : i % 3 === 1 ? .150 : .160, x = cos(a) * r, z = sin(a) * r; if (r > .2 && gap(a) > .1) continue; g.push(x, H(x, z) - .003, z); fir(g, .044 + .022 * ((i * 7) % 5) / 4, [.08, .17, .16], { n: 3, snow: .7 }); g.pop(); } { const a = .72, x = cos(a) * .206, z = sin(a) * .206; g.push(x, YT - .012, z);
      g.set(col('plastic', [.10, .10, .12])); g.cyl(.0012, .0010, .036, 5); g.set({ l: 'plastic', c: [.2, 1, .5], g: 7 }); g.push(0, .036, 0).sphere(.0028, 6, 4).pop(); g.pop(); }
    // the train: an engine and four sleeping cars, every window lit, a lamp in front
   const t = K.part(1); for (let i = 0; i < 5; i++) { const a = -i * .166; t.push(cos(a) * RT, YT + .0028, sin(a) * RT, -a);
      if (!i) { t.set({ l: 'plastic', c: [.10, .24, .20], r: -.2 }); t.push(0, .0115, .003, 0, PI / 2).push(0, -.013, 0).cyl(.0058, .0058, .024, 10).pop().pop(); t.push(0, .0125, -.0095).box(.0135, .015, .010, .001).pop(); t.set({ l: 'plastic', c: [.62, .09, .07] }); t.push(0, .0045, 0).box(.0135, .003, .032, .001).pop();
      t.set(col('plastic', [.05, .05, .06])); t.push(0, .0165, .010).cyl(.0018, .0026, .008, 8).pop(); t.set({ l: 'plastic', c: [1.1, .76, .3], m: .8 }); t.push(0, .0168, .001).sphere(.0026, 7, 5).pop(); t.set({ l: 'plastic', c: [1, .92, .70], g: 14 }); t.push(0, .0125, .0166).sphere(.0024, 6, 4).pop();
      t.set({ l: 'plastic', c: [1, .7, .34], g: 3 }); for (const s of [-1, 1]) t.push(s * .0069, .0150, -.0095).box(.0004, .005, .005, 0).pop(); } else { t.set({ l: 'plastic', c: [.09, .13, .32], r: -.2 }); t.push(0, .0110, 0).box(.0135, .0125, .0275, .0015).pop(); t.set({ l: 'plastic', c: [.86, .80, .66] });
      t.push(0, .0182, 0).box(.0125, .0025, .0270, .001).pop(); t.set({ l: 'plastic', c: [1, .72, .36], g: 3.6 }); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) t.push(s * .0070, .0128, -.0106 + k * .0053, s * PI / 2).patch([-.0018, -.0022, 0], [.0036, 0, 0], [0, .0044, 0]).pop();
      t.set({ l: 'plastic', c: [1.1, .76, .3], m: .7 }); for (const s of [-1, 1]) t.push(s * .00690, .0078, 0).box(.0004, .0010, .026, 0).pop(); } t.set(col('rubber', [.05, .05, .05])); for (const z of [-.009, .009]) t.push(0, .0022, z, 0, 0, PI / 2).push(0, -.0062, 0).cyl(.0030, .0030, .0124, 7).pop().pop(); t.pop(); }
    // steam that trails the engine
    const s = K.part(2); for (let i = 0; i < 9; i++) { const a = -i * .072; s.set({ l: 'plaster', c: [1.0, 1.08, 1.25], u: 6, g: .10 }); s.push(cos(a) * (RT - .002 * i), YT + .032 + .0042 * i + .003 * sin(i * 2), sin(a) * (RT - .002 * i), i).sphere(.0048 + .0013 * i, 7, 5, .85).pop(); }
    // the moon, on a wire
   b.set({ l: 'plastic', c: [1.1, .76, .3], m: .62, r: -.14 }); b.tube([[-.214, .165, -.060], [-.236, .330, -.085], [-.205, .470, -.080], [-.140, .505, -.066], [-.120, .486, -.060]], .0017, 5, { keep: 1 }); g.set({ l: 'plaster', c: [1.05, 1.02, .90], g: 1.5, u: 4 });
      g.push(-.120, .456, -.060).sphere(.030, 16, 11, 1, (u, v) => { const k = .86 + .14 * sin(u * 21) * sin(v * 17); return [1.05 * k, 1.02 * k, .90 * k]; }).pop();
    K.specks({ kind: 'snow', n: 62, at: [0, .350, .01], size: .0030, box: [.215, .165, .190], c: [.90, 1.0, 1.2] });
    return (P, t2) => { const a = t2 * .36; P[0].turn(-a - PI / 2 + 0 * exp(0), 'y'); P[1].turn(-a - PI / 2 - .055 * 0, 'y'); };
  }
};
