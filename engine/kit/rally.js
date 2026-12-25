// A small, loud, much repaired rally hatch of no particular make, and a set of them drawn together: painted shells of their own, one set of glass,
// wheels and lamps for all. Shells face +z and stand on y = 0. You can see in: seats, a cage, a dashboard, and whoever drives.
import * as THREE from 'three';
import { Geo, LAYER } from '../gfx/geo.js';
import { letters } from './build.js';
const { PI, sin, cos, max, min, abs } = Math, BLACK = { l: 'plastic', c: [.030, .032, .035], r: .15 }, DARK = { l: 'plastic', c: [.055, .056, .06], r: .3 }, RUB = { l: 'rubber', c: [.055, .053, .052] }, STEEL = { l: 'plastic', c: [.62, .64, .66], m: .9, r: 0 }, DUST = [.62, .36, .22];
export const PAINT = [ // paint, second colour, number, wheels, cage, names on the doors and the bonnet
  { a: [.86, .13, .05], b: [1.25, 1.18, 1.02], n: '27', rim: [1.05, 1.0, .92], cage: [1.0, .92, .74], words: ['SUNDOG', 'KETTLE AND SON'], patch: [.42, .43, .45], hat: [.92, .30, .06] },
  { a: [.045, .23, .50], b: [1.2, .74, .10], n: '8', rim: [1.0, .66, .16], cage: [.9, .9, .9], words: ['LONG ROAD', 'BLUE MULE'], hat: [.95, .62, .08] },
  { a: [1.02, .90, .68], b: [.07, .30, .17], n: '41', rim: [.75, .77, .80], cage: [.12, .30, .18], words: ['PRICKLY', 'GREEN JAR'], hat: [.08, .34, .20] },
  { a: [.98, .55, .05], b: [.10, .08, .12], n: '63', rim: [.12, .12, .13], cage: [.92, .88, .80], words: ['HOT BISCUIT', 'TWO CROWS'], hat: [.14, .10, .16] }
];
const W0 = .80, BELT = .90, ROOF = 1.375, AX = [1.22, -1.20], R = .33;
const glassA = { shield: [[.735, BELT + .015, .775], [.60, ROOF - .045, .235]], back: [[.66, .955, -1.70], [.575, ROOF - .05, -1.315]], side: [[.755, BELT + .01, .70], [.755, BELT + .01, -1.50], [.605, ROOF - .05, -1.16], [.605, ROOF - .05, .17]] };
// o.lite: the same car without its small parts, for when it is far away
export function shell(P, o = {}) {
  const g = new Geo(11), L = !o.lite, A = { l: 'plastic', c: P.a, r: -.20, u: .3 }, B = { l: 'plastic', c: P.b, r: -.16, u: .3 }, arc = (z, r, n = 14, a0 = PI, a1 = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [z + cos(a) * r, R + sin(a) * r]; });
  // ---- the sides, with real holes for the wheels
  const ar = .425, y0 = .27, cut = Math.asin((y0 - R) / ar), side = [[-1.84, .40], [-1.80, .33], ...arc(AX[1], ar, 14, PI - cut, cut), ...arc(AX[0], ar, 14, PI - cut, cut), [1.76, .33], [1.86, .42], [1.865, .60], [1.80, .735], [1.20, .835], [.78, BELT], [-1.74, BELT], [-1.86, .84], [-1.875, .60]];
  for (const s of [-1, 1]) { g.set(A); g.push(s * (W0 - .035), 0, 0, s * PI / 2).extrude(s > 0 ? side.map(([z, y]) => [-z, y]).reverse() : side, .035, { back: false }).pop();
    // flares over the wheels, bolted on
    for (const [z, j] of [[AX[0], 0], [AX[1], 1]]) { g.set(!j && s < 0 && P.patch ? { ...A, c: P.patch, r: .35 } : A); g.surf((u, v) => { const a = -.10 + (PI + .20) * u, e = .425 + .085 * v ** .8, out = W0 + .115 * (1 - v ** 1.7) + .012; return [s * out, R + sin(a) * e, z + cos(a) * e * s]; }, 18, 4, { both: false });
      g.surf((u, v) => { const a = -.10 + (PI + .20) * u; return [s * (W0 + .127 - .10 * v), R + sin(a) * (.425 - .012 * v), z - cos(a) * (.425 - .012 * v) * s]; }, 18, 1, { both: false }); g.set({ ...DARK, a: .3 });
      g.surf((u, v) => { const a = PI * u; return [s * (W0 - .01 - .32 * v), R + sin(a) * .42, z - cos(a) * .42 * s]; }, 12, 1, { both: false }); g.push(s * (W0 - .33), R + .16, z).box(.02, .62, .84, 0).pop(); g.set(STEEL);
      if (L) for (let i = 0; i < 6; i++) { const a = .25 + i * .53; g.push(s * (W0 + .040), R + sin(a) * .488, z + cos(a) * .488).sphere(.010, 5, 3).pop(); } }
    // a sill, the crease, a rubbing strip, the door and its handle
    g.set({ ...BLACK }); g.push(s * (W0 + .005), .265, 0).box(.06, .085, 1.55, .015).pop(); g.set(A); g.push(s * (W0 + .012), .735, .0).box(.022, .026, 3.45, .010).pop(); g.set(B); g.push(s * (W0 + .016), .545, -.02).box(.010, .13, 1.55, .003).pop();
      for (const z of [.72, -.46]) { g.set({ ...BLACK, a: .4 }); g.push(s * (W0 + .017), .60, z).box(.004, .60, .010, 0).pop(); } g.set(BLACK); g.push(s * (W0 + .030), .80, -.34).box(.028, .030, .13, .008).pop();
    // number board and a name along the wing
    g.set({ l: 'plastic', c: [1.35, 1.32, 1.24], r: .05 }); g.push(s * (W0 + .021), .615, .12).box(.008, .34, .42, .002).pop();
      if (L) { const ink = { l: 'plastic', c: [.02, .02, .022], r: .1 }; g.push(s * (W0 + .026), .615, .12, s * PI / 2); letters(g, P.n, 0, 0, 0, .23, ink, { r: .018 }); g.pop(); g.push(s * (W0 + .022), .845, .10, s * PI / 2); letters(g, P.words[0], 0, 0, 0, .068, { ...B }, { r: .0058 }); g.pop();
      g.push(s * (W0 + .022), .545, -.44, s * PI / 2); letters(g, P.words[1], 0, 0, .002, .050, { l: 'plastic', c: P.a, r: 0 }, { r: .0045 }); g.pop(); }
    // mirrors
    g.set(P.patch && s > 0 ? B : A); g.push(s * (W0 + .09), BELT + .085, .60).box(.13, .10, .08, .025).pop(); g.set(BLACK); g.push(s * (W0 + .02), BELT + .05, .62, 0, 0, -s * .5).box(.09, .02, .03, 0).pop(); g.set({ ...STEEL, m: 1, r: -.3 }); g.push(s * (W0 + .09), BELT + .085, .558).box(.105, .075, .004, 0).pop(); }
  // ---- bonnet with vents, wings, nose, tail and roof
  g.set(A); g.surf((u, v) => { const x = (1 - u * 2) * (W0 + .012), z = .77 + 1.05 * v, k = 1 - (u * 2 - 1) ** 2; return [x, mix(BELT, .738, v ** 1.15) + .030 * k ** .5 + (abs(x) < .42 ? .012 : 0), z]; }, 16, 6, { both: false });
    g.surf((u, v) => { const x = (1 - u * 2) * (W0 + .012), k = 1 - (u * 2 - 1) ** 4; return [x, mix(.738, .47, v) + (1 - v) * .012, 1.82 + .045 * sin(v * 1.6) + .02 * k]; }, 10, 3, { both: false });
    g.surf((u, v) => { const x = (u * 2 - 1) * (W0 + .012); return [x, mix(BELT, .40, v), -1.74 - .13 * sin(min(1, v * 1.8) * PI / 2)]; }, 10, 4, { both: false });
  g.set({ ...BLACK, a: .5 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.push(s * .32, .862 - i * .010, 1.14 + i * .07, 0, .5).box(.22, .012, .036, 0).pop(); g.set(BLACK); g.push(0, .60, 1.872, 0, -.06).box(1.02, .17, .03, .01).pop(); g.set(STEEL);
    for (let i = 0; i < 4; i++) g.push(0, .545 + i * .036, 1.892).box(.98, .008, .008, 0).pop();
  g.set(DARK); g.push(0, .40, 1.86).box(1.66, .17, .17, .04).pop(); g.push(0, .37, -1.86).box(1.62, .16, .13, .035).pop(); g.set(STEEL); g.push(0, .235, 1.70, 0, -.55).box(1.15, .015, .42, .004).pop(); g.set({ l: 'plastic', c: [.9, .12, .05] }); g.push(.52, .33, 1.95).box(.035, .10, .05, .01).pop();
    g.push(-.52, .33, -1.93).box(.035, .10, .05, .01).pop();
  // the back, which is what you look at all day: lamp surrounds, a dark band with the plate, the tailgate's seams and handle, two pipes, mud flaps
  if (L) { const back = y => -1.742 - .13 * sin(min(1, (BELT - y) / (BELT - .40) * 1.8) * PI / 2); g.set(BLACK); for (const s of [-1, 1]) g.push(s * .635, .755, back(.755) + .002).box(.29, .165, .016, .006).pop(); g.push(0, .735, back(.735) + .002).box(.84, .13, .012, .004).pop(); g.push(0, .848, back(.848) - .002, 0, .5).box(1.30, .008, .008, 0).pop(); g.push(0, .50, back(.50) - .001).box(1.30, .007, .006, 0).pop(); for (const s of [-1, 1]) g.push(s * .65, .585, back(.585) - .001).box(.007, .17, .006, 0).pop();
    g.set({ l: 'plastic', c: [1.0, .42, .04], r: -.2 }); for (const s of [-1, 1]) g.push(s * .755, .755, back(.755) - .009).box(.040, .11, .008, 0).pop(); g.set({ l: 'plastic', c: [1.0, .96, .84] }); g.push(0, .735, back(.735) - .007).box(.36, .095, .008, .003).pop(); g.set({ l: 'plastic', c: [.05, .10, .24] }); for (const [x, w] of [[-.115, .030], [-.065, .030], [.0, .045], [.065, .030], [.115, .030]]) g.push(x, .735, back(.735) - .012).box(w, .052, .003, 0).pop();
    g.set(STEEL); g.push(0, .655, back(.655) - .008).box(.17, .022, .018, .005).pop(); for (const x of [-.40, -.31]) { g.push(x, .275, -1.985, 0, PI / 2).lathe([[.026, 0], [.036, 0], [.036, .16], [.026, .16]].reverse(), 9, { keep: 1 }).pop(); g.set(BLACK); g.push(x, .275, -1.93, 0, PI / 2).lathe([[.028, 0], [.001, 0]], 8, { keep: 1 }).pop(); g.set(STEEL); } g.set({ l: 'plastic', c: [.62, .07, .04], r: .15 }); for (const s of [-1, 1]) g.push(s * .66, .235, -1.70, 0, .10).box(.23, .27, .012, .003).pop(); }
  const lamp = (x, y, z, r, k) => { g.push(x, y, z, 0, PI / 2 - .04); g.set(BLACK); g.lathe([[r * .55, -.09], [r * .95, -.03], [r * 1.10, .0], [r * 1.08, .012], [r * .96, .014]], 14, { keep: 1 }); // a chrome bowl, a bright bulb in the middle, and a thin guard across
    g.set({ l: 'plastic', c: [1.0, .88, .66], g: k * .10, m: .75, r: -.30 }); g.lathe([[r * .98, .010], [r * .74, -.012], [r * .46, -.026]], 14, { keep: 1 }); g.set({ l: 'plastic', c: [1.9, 1.55, 1.0], g: k, r: -.3 }); g.lathe([[r * .48, -.024], [r * .30, -.004], [.001, .004]], 10, { keep: 1 }); g.set(BLACK);
      g.push(0, .014, 0).box(.010, .008, r * 1.96, 0).pop(); g.push(0, .014, 0).box(r * 1.96, .008, .010, 0).pop(); g.pop(); };
  for (const s of [-1, 1]) { g.set(BLACK); g.push(s * .665, .60, 1.862, 0, -.06).box(.27, .185, .05, .012).pop(); g.set({ l: 'plastic', c: [1.05, .98, .84], g: .10, m: .6, r: -.32 }); g.push(s * .675, .605, 1.888, 0, -.06).box(.215, .140, .02, .008).pop(); g.set({ l: 'plastic', c: [1.7, 1.45, 1.0], g: .9, r: -.3 });
    g.push(s * .665, .605, 1.900, 0, -.06).box(.105, .092, .012, .02).pop(); g.set({ l: 'plastic', c: [.55, .52, .46], r: -.2 }); for (let i = 0; i < 5; i++) g.push(s * .675 - .084 + i * .042, .605, 1.9005, 0, -.06).box(.005, .134, .008, 0).pop(); g.set({ l: 'plastic', c: [1.5, .55, .06], g: .15, r: -.25 });
    g.push(s * (W0 - .03), .60, 1.862, 0, -.06).box(.05, .14, .06, .01).pop(); }
  if (o.lamps !== false) { g.set(BLACK); g.push(0, .735, 1.90).box(1.16, .10, .06, .02).pop(); for (const x of [-.45, -.15, .15, .45]) lamp(x, .795, 1.93, .122, 1.9); }
  g.set(A); g.surf((u, v) => { const x = u * 2 - 1, k = 1 - x * x, z = .245 - 1.60 * v; return [x * .625, ROOF - .045 + .058 * k ** .6 * (.72 + .28 * sin(PI * min(1, v * 1.1 + .06))) , z]; }, 12, 8, { both: false }); g.set(B);
    g.surf((u, v) => { const x = (u - .5) * .42; return [x, ROOF + .016 - x * x * .12 - .01 * v, .05 - 1.20 * v]; }, 3, 5, { both: false });
  g.set(BLACK); g.loft([[.0, .30, .004], [-.16, .30, .095], [-.40, .26, .02]].map(([z, w, h]) => [[-w / 2, 0], [w / 2, 0], [w / 2 * .9, h], [-w / 2 * .9, h]].map(([x, y]) => [x, ROOF + .012 + y, -.06 + z]))); g.set(A); g.push(0, ROOF - .010, -1.44, 0, .20).box(1.18, .028, .26, .010).pop();
    for (const s of [-1, 1]) g.push(s * .56, ROOF - .05, -1.42).box(.025, .10, .20, .006).pop();
  // ---- pillars
  for (const s of [-1, 1]) { const S = glassA.side.map(([x, y, z]) => [s * x, y, z]), t = (a, b, r, n = 5) => g.tube([a, b], r, n, { keep: 1 }); g.set(A); t([s * .745, BELT, .755], [s * .612, ROOF - .045, .215], .034); t(S[3].map((v, i) => i === 1 ? v + .02 : v), [s * .612, ROOF - .03, -1.24], .034); g.set(A);
    const q = [[s * .775, BELT, -1.42], [s * .775, BELT, -1.76], [s * .612, ROOF - .035, -1.34], [s * .612, ROOF - .035, -1.06]]; g.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]])); g.set(BLACK); t([s * .755, BELT, -.47], [s * .612, ROOF - .05, -.40], .030); g.push(s * .772, BELT + .008, -.45).box(.03, .022, 2.35, .006).pop(); }
  // ---- inside: floor, seats, dashboard, wheel, cage
  if (!L) { g.set({ ...DARK, a: .7 }); g.push(0, .60, -.20).box(1.46, .52, 2.4, 0).pop(); return g; }
  g.set({ ...DARK, a: .7 }); g.push(0, .30, -.15).box(1.52, .05, 3.2, 0).pop(); g.push(0, .56, .74).box(1.5, .56, .03, 0).pop(); g.push(0, .60, -1.20).box(1.44, .54, .03, 0).pop(); g.set({ l: 'fabric', c: [.06, .055, .055], u: 2 }); g.push(0, .83, .60, 0, .22).box(1.46, .16, .30, .05).pop();
    for (const x of [.35, -.35]) { g.set({ l: 'fabric', c: x > 0 ? [.55, .07, .04] : [.09, .09, .10], u: 2.2 }); g.push(x, .40, -.12, 0, -.12).box(.44, .13, .46, .05).pop(); g.push(x, .74, -.40, 0, -.22).box(.44, .66, .13, .05).pop();
    for (const e of [-.21, .21]) { g.push(x + e, .66, -.31, 0, -.22).box(.06, .36, .18, .02).pop(); g.push(x + e, .43, -.10).box(.05, .14, .40, .02).pop(); } g.push(x, 1.10, -.48, 0, -.22).box(.24, .17, .09, .03).pop(); } g.set(STEEL); g.push(0, .47, .28, 0, -.35).cyl(.010, .010, .26, 5).pop();
    g.set({ l: 'plastic', c: [.8, .1, .05] }); g.push(0, .72, .19).sphere(.030, 7, 5).pop(); g.set({ l: 'plastic', c: [.8, .06, .03], r: 0 }); g.push(-.62, .46, -.62, 0, PI / 2).cyl(.07, .07, .34, 9).pop();
  g.set({ l: 'plastic', c: P.cage, r: -.05 }); { const c = .022, t = (...p) => g.tube(p, c, 6, { keep: 1 }), H = ROOF - .085;
    for (const s of [-1, 1]) { t([s * .68, .32, .62], [s * .68, .86, .60], [s * .565, H, .17]); t([s * .66, .32, -.55], [s * .66, .90, -.55], [s * .565, H, -.55]); t([s * .565, H, .17], [s * .565, H, -.55]); t([s * .565, H, -.55], [s * .60, .60, -1.38]); t([s * .67, .42, .58], [s * .67, .72, -.55]);
    } t([-.565, H, .17], [.565, H, .17]); t([-.565, H, -.55], [.565, H, -.55]); t([-.565, H, -.55], [.66, .36, -.55]); t([.565, H, -.55], [-.58, .62, -1.36]); }
  // ---- flaps, pipe, mud thrown up the sides, old tape
  for (const s of [-1, 1]) for (const z of AX) { g.set({ l: 'rubber', c: P.flap || [.16, .15, .15] }); g.push(s * (W0 - .07), .245, z - .475, 0, .10).box(.27, .32, .012, 0).pop(); } g.set({ ...STEEL, r: .1 }); g.push(-.46, .27, -1.84, 0, PI / 2).lathe([[.048, .13], [.050, 0], [.038, 0], [.036, .10]], 10, { keep: 1 }).pop();
  for (const s of [-1, 1]) for (const [a, b, h, sd] of [[-1.84, -1.58, .30, 1], [-.79, .80, .26, 2], [1.62, 1.84, .16, 3]]) { const n = Math.ceil((b - a) / .07), st = g.p.length / 3; g.set({ l: 'dirt', c: DUST.map(v => v * 1.0), r: .1, u: 1.2 });
    for (let i = 0; i <= n; i++) { const z = mix(a, b, i / n), t = a < -.8 && a > -1 ? i / n : .5, y = .31 + h * (.25 + .55 * abs(sin(i * 1.7 + sd)) * abs(cos(i * .63 + sd * 2)) + .45 * (1 - t) ** 2 + .25 * t ** 3), x = s * (W0 + .0185); g.v(x, .275, z, s, 0, 0, z, .27, null, 1);
    g.v(x, y, z, s, 0, 0, z, y, DUST.map(v => v * .8), 1); } for (let i = 0; i < n; i++) { const q = st + i * 2; if (s > 0) g.i.push(q + 2, q, q + 1, q + 2, q + 1, q + 3); else g.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } }
  if (P.patch) { g.set({ l: 'fabric', c: [.75, .76, .74], u: 3 }); g.push(.30, .868, 1.42, .5, .16).box(.34, .006, .055, 0).pop(); g.push(.33, .868, 1.40, -.7, .16).box(.30, .007, .055, 0).pop(); }
  void LAYER; void max; return g;
}
const mix = (a, b, t) => a + (b - a) * t;
function glassGeo() { const g = new Geo(2), q = (a, b, c, d) => { g.set({ l: 0, c: [1, 1, 1] }); g.quad(a, b, c, d); }, m = p => [-p[0], p[1], p[2]], { shield: [a, b], back: [c, d], side: S } = glassA; q(m(a), a, b, m(b)); q(c, m(c), m(d), d); q(S[0], S[1], S[2], S[3]); q(m(S[1]), m(S[0]), m(S[3]), m(S[2])); return g.geometry();
  }
function lampGeo() { const g = new Geo(2); g.set({ l: 'plastic', c: [1.5, .05, .02], g: 2 }); for (const s of [-1, 1]) { g.push(s * .62, .755, -1.878, PI).patch([-.10, -.055, 0], [.20, 0, 0], [0, .11, 0]).pop(); } g.push(0, ROOF - .045, -1.575, PI, -.1).patch([-.20, -.012, 0], [.40, 0, 0], [0, .024, 0]).pop();
  return g.geometry(); }
export function wheelGeo() { const g = new Geo(3), r = R, w = .205; g.push(0, 0, 0, 0, 0, -PI / 2); g.set(RUB); g.push(0, -w / 2, 0).lathe([[r * .62, .012], [r * .86, 0], [r * .955, w * .10], [r * .955, w * .90], [r * .86, w], [r * .62, w - .012]], 24, { keep: 1, ur: r }).pop();
  for (let i = 0; i < 16; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0 : .5)) / 16 * 2 * PI; g.push(cos(a) * r * .972, s * w * .25, sin(a) * r * .972, -a, 0, 0).box(.030, w * .42, .062, 0).pop(); }
  g.set({ l: 'plastic', c: [1, 1, 1], r: -.08, m: .15 }); g.push(0, w / 2 - .055, 0).lathe([[r * .66, .045], [r * .62, .040], [r * .58, -.03], [r * .54, -.05]], 22, { keep: 1 }).pop();
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; g.push(cos(a) * r * .34, w / 2 - .035, sin(a) * r * .34, -a, 0, .16).box(r * .52, .028, .050, .006).pop(); } g.push(0, w / 2 - .05, 0).lathe([[r * .20, 0], [r * .19, .045], [r * .09, .055], [.001, .055]], 12, { keep: 1 }).pop(); g.set({ ...DARK, a: .4 });
    g.push(0, w / 2 - .11, 0).lathe([[r * .60, 0], [.001, 0]], 16, { keep: 1 }).pop(); g.set(STEEL); g.push(0, w / 2 - .10, 0).lathe([[r * .47, 0], [r * .47, .012], [.001, .012]], 16, { keep: 1 }).pop(); g.push(0, -w / 2 + .02, 0); g.set({ ...DARK, a: .4 }); g.lathe([[.001, 0], [r * .62, 0]], 12, { keep: 1 }).pop(); g.pop();
    return g; }
function steerGeo() { const g = new Geo(2); g.set({ l: 'rubber', c: [.05, .05, .05] }); g.tube(Array.from({ length: 21 }, (_, i) => [cos(i / 20 * 2 * PI) * .165, sin(i / 20 * 2 * PI) * .165, 0]), .014, 6, { keep: 1 }); g.set(STEEL);
  for (let i = 0; i < 3; i++) g.push(0, 0, 0, 0, 0, i * 2 * PI / 3 + PI / 2).box(.30, .022, .008, 0).pop(); return g.geometry(); }
// clear glass: what is behind shows through, the sky lies on top of it
export function clearGlass(R, o = {}) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uEnv: R.U.uEnv, uGain: R.U.uGain, uSunDir: R.U.uSunDir, uSunCol: R.U.uSunCol, uTintG: { value: new THREE.Vector4(...(o.tint || [.05, .06, .06, .20])) } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'out vec3 vP,vN; void main(){ mat4 M=modelMatrix;\n#ifdef USE_INSTANCING\n M=modelMatrix*instanceMatrix;\n#endif\n vec4 w=M*vec4(position,1.); vP=w.xyz; vN=mat3(M)*normal; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'precision highp float; in vec3 vP,vN; out vec4 o; uniform samplerCube uEnv; uniform float uGain; uniform vec3 uSunDir,uSunCol; uniform vec4 uTintG; void main(){ vec3 V=normalize(cameraPosition-vP),N=normalize(vN); if(dot(N,V)<0.) N=-N; float nv=clamp(dot(N,V),0.,1.),F=.05+.95*pow(1.-nv,5.); vec3 r=reflect(-V,N); vec3 e=textureLod(uEnv,r,1.).rgb; vec3 H=normalize(uSunDir+V); float s=pow(max(0.,dot(N,H)),700.)*14.; float a=clamp(uTintG.a+F,0.,.92); o=vec4((e*(F+.03)+uTintG.rgb*uTintG.a+uSunCol*s*.35)*uGain,a); }' });
  }

const LIFT = .576; // how high the middle of the car rides over the ground
export class RallySet {
  // list: paint numbers. Each car's frame is a THREE.Group: give it to a Car as its body
  constructor(W, list, o = {}) {
    this.W = W; this.n = list.length; const R = W.R, n = this.n, mk = (g, m, k, add) => { const q = new THREE.InstancedMesh(g, m, k); q.frustumCulled = false; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); R.add(q, { actor: true, ...add }); return q; }; void o;
    this.paint = list.map(i => PAINT[i]); this.frames = []; this.shells = this.paint.map((P, i) => { const f = W.group(); this.frames.push(f); const s = shell(P); this.tris = s.tris; const M = [s, shell(P, { lite: 1 })].map(q => { const m = W.add(q, { actor: true, cast: true, parent: f, auto: true, bump: .6 }); m.position.y = -LIFT; m.frustumCulled = false; return m; }); M[1].visible = false; void i; return M; });
    const tint = W.mat({ tint: 1, bump: .8 }), one = k => new THREE.InstancedBufferAttribute(new Uint8Array(k * 4).fill(180), 4, true), wg = wheelGeo().geometry(); const wt = one(n * 4);
      this.paint.forEach((P, i) => { for (let k = 0; k < 4; k++) for (let e = 0; e < 3; e++) wt.array[(i * 4 + k) * 4 + e] = Math.round(Math.sqrt(min(2, P.rim[e]) / 2) * 255); }); for (let i = 3; i < wt.array.length; i += 4) wt.array[i] = 127; wg.setAttribute('iTint', wt); this.wheels = mk(wg, tint, n * 4, { cast: true });
    const lg = lampGeo(); this.lt = one(n); lg.setAttribute('iTint', this.lt); this.lamps = mk(lg, tint, n, {}); this.glass = mk(glassGeo(), clearGlass(R), n, { mirror: false }); this.glass.renderOrder = 8; const sg = steerGeo(); const st = one(n); st.array.fill(180); sg.setAttribute('iTint', st);
      this.hand = mk(sg, tint, n, {}); this.m = new THREE.Matrix4(); this.a = new THREE.Matrix4(); this.b = new THREE.Matrix4(); this.on = Array(n).fill(true); for (let i = 0; i < n; i++) this.place(i, null);
  }
  show(i, on) { this.on[i] = on; }
  // once a frame: wheels, lamps, glass and steering wheels are not drawn for cars too far off to see them on (the list is cut after the last near one)
  trim() { let n = 0; for (let i = 0; i < this.n; i++) if (this.off(i) < 130) n = i + 1; this.wheels.count = n * 4; this.lamps.count = this.glass.count = this.hand.count = n; }
  // how far a car is from whoever is looking (the nearer one, when two play)
  off(i) { const p = this.frames[i].position, E = this.W.R.pair?.eyes || [{ camera: this.W.R.camera }]; let d = 1e9; for (const e of E) { const c = e.camera.position; d = Math.min(d, Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z)); } return d; }
  // c: a Car (or null: standing on its springs)
  place(i, c, brake = 0) {
    const f = this.frames[i], { m, a, b } = this, near = this.off(i) < (c?.parked ? 20 : 30); f.updateMatrixWorld(true); this.shells[i][0].visible = this.on[i] && near; this.shells[i][1].visible = this.on[i] && !near;
      const M = f.matrixWorld, off = !this.on[i], Z = a.makeScale(0, 0, 0), put = (q, k, x) => { (off ? Z : x).toArray(q.instanceMatrix.array, k * 16); q.instanceMatrix.needsUpdate = true; };
    for (let k = 0; k < 4; k++) { const w = c?.w[k], x = (k & 1 ? 1 : -1) * .765, z = AX[k >> 1], y = -(w ? w.hang : .246); m.makeRotationX(w?.roll || 0); if (x < 0) m.multiply(HALF); b.makeRotationY(w?.turn || 0); m.premultiply(b); m.setPosition(x, y, z); m.premultiply(M); put(this.wheels, i * 4 + k, m); }
    m.makeTranslation(0, -LIFT, 0).premultiply(M); put(this.lamps, i, m); put(this.glass, i, m); this.lt.array[i * 4 + 3] = 10 + brake * 235; this.lt.needsUpdate = true; b.makeRotationZ((c?.c.steer || 0) * 1.9); m.makeRotationX(PI + .42).multiply(b); m.setPosition(.35, .885 - LIFT, .335); m.premultiply(M); put(this.hand, i, m);
  }
  // where the driver sits, for a Person
  seat(i, p, c) { const M = this.frames[i].matrixWorld.elements, s = [.35, -.60, -.24]; p.x = M[0] * s[0] + M[4] * s[1] + M[8] * s[2] + M[12]; p.y = M[1] * s[0] + M[5] * s[1] + M[9] * s[2] + M[13]; p.z = M[2] * s[0] + M[6] * s[1] + M[10] * s[2] + M[14];
    if (c) { p.ry = c.ry; p.rx = c.pitch; p.rz = c.roll; p.steer = c.c.steer; } p.act = 'rally'; p.speed = 0; p.air = 0; p.size = .93; }
}
const HALF = new THREE.Matrix4().makeRotationY(PI);
// a see-through copy for the ghost of a best run
export function ghostCar(W, i = 0) { const R = W.R, G = W.group(), m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uGain: R.U.uGain, uTime: R.U.uTime }, vertexShader: 'out vec3 vP,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'precision highp float; in vec3 vP,vN; out vec4 o; uniform float uGain,uTime; void main(){ vec3 V=cameraPosition-vP; float d=length(V); float f=1.-abs(dot(normalize(vN),V/d)); float a=(.24+.60*f*f)*(.88+.12*sin(vP.y*40.-uTime*6.))*smoothstep(2.,8.,d); o=vec4(mix(vec3(.30,.62,.95),vec3(1.1,1.35,1.5),f)*a*uGain,a); }' }), b = shell(PAINT[i]).geometry(), q = new THREE.Mesh(b, m);
  q.position.y = -LIFT; q.renderOrder = 9; q.frustumCulled = false; G.add(q); G.visible = false; return G; }
