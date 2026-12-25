// Hair. A style is a cap of combed clumps, each running from where it starts (a crown, a parting, a knot) to where it ends, plus whatever hangs or sticks out.
// Styles: short, crop, messy, side, bob, long, waves, pony, bun, topknot, braids, plait, afro, locs, curly, fringe (a ring round a bald head), wrap (a tied scarf), bald
import { B, SK, SR, hairline, hash, wave, sm, clamp, mix, bell, lin, on, outside } from './figure.js';
const PI = Math.PI, { sin, cos, max, min, abs, hypot, atan2, sqrt, acos } = Math;
export const HAIRS = ['short', 'crop', 'messy', 'side', 'bob', 'long', 'waves', 'pony', 'bun', 'topknot', 'braids', 'plait', 'afro', 'locs', 'curly', 'fringe', 'wrap', 'bald'];
// styles that hide the ears, and how each looks to people far off: [back hair, knot, size of the head of hair]
export const FARHAIR = { short: [0, 0, 1], crop: [0, 0, .94], messy: [0, 0, 1.06], side: [0, 0, 1.01], bob: [.9, 0, 1.03], long: [1, 0, 1.02], waves: [1.1, 0, 1.04], pony: [.5, 0, .98], bun: [0, 1, .98], topknot: [0, 1, .95], braids: [.7, 0, .98], plait: [.55, 0, .98], afro: [0, 0, 1.42], locs: [1, 0, 1.05], curly: [0, 0, 1.16], fringe: [0, 0, .93], wrap: [0, 1, 1.03], bald: [0, 0, .90] };
const turnOf = a => a - Math.round(a / (PI * 2)) * PI * 2;
const dir = (a, e) => [sin(a) * cos(e), sin(e), cos(a) * cos(e)], norm = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const slerp = (a, b, t) => { const d = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1), w = acos(d); if (w < 1e-3) return a; const s = sin(w), p = sin((1 - t) * w) / s, q = sin(t * w) / s; return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q]; };
const onSkull = (d, h) => { const p = [SK[0] + d[0] * (SR[0] + h), SK[1] + d[1] * (SR[1] + h), SK[2] + d[2] * (SR[2] + h)]; return d[1] < .30 && h < .03 ? outside(p, h * .85) : p; };
const loose = (top, a, b) => (x, y) => { const k = sm(top - y, 0, a), m = sm(top - y, a * .9, a * .9 + b); return [[B.skull, 1 - k], [B.hair1, k * (1 - m)], [B.hair2, k * m]].filter(q => q[1] > .01); };

// the combed cap. from(a): where the clump at bearing a starts; end(a): how low it goes; T(a, t): how thick; K clumps of m strips; deep: how deep the grooves are
// drop(a): the height the hair falls to past the end, or 0; ends turn in by `curl`; cut: nothing above this height (for hats)
function cap(g, q, s, o) {
  const K = max(5, round2(s.K * [1, .8, .55][q])), m = q === 2 ? 2 : [4, 3][q], n = K * m, rows = (s.rows || [7, 5, 3])[q], falls = s.few ? 1 : s.drop ? [7, 4, 2][q] : 0, z0 = s.seed || 1, len = i => hash((i % K) * 7.7 + z0), us = lin(n), last = rows + falls;
  const place = (i, j) => { i %= n; let c = Math.floor(i / m) % K, f = (i % m) / m, u = i / n, a = u * PI * 2 - PI; if (s.pack) a = PI * (a / PI - s.pack * sin(a) / PI); const k0 = 1 - abs(f * 2 - 1) ** 1.6, t = min(1, j / rows); a += (s.swirl || 0) * t * (1 - .3 * t);
    const zig = (s.zig ?? .10) * (k0 * .8 + (len(c) - .5) * .9), e1 = (s.end ? s.end(a) : hairline(a)) - zig * (s.ends?.(a) ?? 1), d0 = s.from(a), d1 = dir(a, e1), tt = s.ease ? s.ease(t) : t, d = slerp(d0, d1, tt), th = s.T(a, tt), gr = (s.deep ?? .30) * sm(t, .0, .45) * (1 - k0) * th, over = sm(tt, .82, 1), h = min(o.max ?? 9,
      max(.0022, (th - gr) * (1 - (s.thin ?? .72) * over * over) + (len(c) - .5) * .0045 * sm(t, .1, .6))); let p = onSkull(d, h);
    if (s.lift) { const l = s.lift(a, tt, d); p = [p[0] + l[0], p[1] + l[1], p[2] + l[2]]; }
    if (j > rows) { const y1 = s.drop(a); if (y1) { const v = (j - rows) / falls, y = mix(p[1], y1 + (len(c) - .5) * (s.ragged ?? .035), v), out = s.out || 0, ac = atan2(p[0], p[2] - SK[2]), r = hypot(p[0], p[2] - SK[2]),
      w = r + out * sin(v * PI * .5) - (s.curl || 0) * v * v * v - (1 - k0) * .010 * v + (s.wavy ? s.wavy * sin(v * 9 + c * 1.3) * sm(v, 0, .3) : 0); p = [sin(ac) * w * (1 - .10 * v * (s.slim || 0)), y, SK[2] + cos(ac) * w - .010 * v * (s.back || 0)]; } }
    return { p, k0, c, a, t: tt }; };
  const memo = []; const at = (i, j) => memo[j * (n + 1) + i] ||= place(i, j), cut = o.cut || 9;
  g.grid(us, [...lin(last, 0, last), last + 1], (u, v, i, j) => { if (j <= last) return at(i, j).p; const e = at(i, last), p = e.p, y1 = s.drop?.(e.a); return y1 ? [p[0] * .86, p[1] + .012, SK[2] + (p[2] - SK[2]) * .88] : [mix(p[0], SK[0], .10), p[1] - .002, mix(p[2], SK[2], .10)];
    }, { wrap: true, part: s.part || 'hair', uv: [4, .35], styles: [{ part: s.part || 'hair', r: s.r || 0 }], bones: s.drop ? loose(s.hang || 1.50, .12, .16) : on('skull'),
    cell: (i, j) => { const a = at(i, min(j, last)), b = at(min(n, i + 1), min(last, j + 1)); if (a.p[1] > cut && b.p[1] > cut) return -1; if (s.skip?.(a.a, a.t, b.a, b.t)) return -1; return 0; },
    tint: (x, y, z, u, v, i, j) => { const e = at(i, min(j, last)); if (s.wool) return s.wool(e.a, e.t) * mix(.9, 1.1, j / last); return (.70 + .36 * e.k0) * (.86 + .28 * len(e.c + 50)) * (j > last ? .62 : mix(.90, 1.14, j / last)); }, ao: (x, y, z, u, v, i, j) => { const e = at(i, min(j, last)); return (s.wool ? 1 : .72 + .28 * e.k0) * (j > last ? .7 : 1); } });
}
// the short hair under a longer layer: from el degrees down to the neck
const under = (g, q, from, T = .0075) => cap(g, q, { K: 20, seed: 11, from: a => dir(a, from), T: (a, t) => T, end: a => max(-.80, hairline(a)), drop: a => abs(a) < 1.9 ? 0 : mix(1.485, 1.452, sm(abs(a), 1.9, 3.0)), few: 1, hang: 1.0, slim: 2.4, ragged: .010, deep: .25, zig: .03, thin: .55, skip: (a, t, b) => abs(a) < 1.02 || abs(b) < 1.02 }, {});
const round2 = v => Math.round(v / 2) * 2;
// one lock: a flat leaf from p that goes along d, bends down by g, ends in a point
function lock(g, q, p, d, l, w, bend = .5, shade = 1, bones = on('skull')) { const P = [], R = [], n = q ? 3 : 4; let v = d.slice(), x = p.slice(); for (let i = 0; i <= n; i++) { P.push(x.slice()); const t = i / n; R.push(i === n ? [w * .10, w * .06] : [w * (.75 + 1.3 * t * (1 - t)) * (1 - t * t * .4), w * .62 * (1 - .55 * t)]);
  v = norm([v[0], v[1] - bend * (.5 + t) / n * 1.6, v[2]]); x = [x[0] + v[0] * l / n, x[1] + v[1] * l / n, x[2] + v[2] * l / n]; } const side = norm([d[2], 0, -d[0] + 1e-4]); g.tube(P, R, q ? 3 : 4, { part: 'hair', side, bones, tint: (a, b, c, u, t) => shade * (.72 + .38 * t / n) }); }
// a lock that lies the way it was combed, away from the crown, and lifts at the tip
function tuft(g, q, d, side, l, w, up, shade) { const c = dir(PI, 1.18), k = d[0] * c[0] + d[1] * c[1] + d[2] * c[2], t = norm([d[0] * k - c[0], d[1] * k - c[1], d[2] * k - c[2]]), s = [t[1] * d[2] - t[2] * d[1], t[2] * d[0] - t[0] * d[2], t[0] * d[1] - t[1] * d[0]], p = onSkull(d, .013);
  lock(g, q, [p[0] - t[0] * l * .25, p[1] - t[1] * l * .25, p[2] - t[2] * l * .25], norm([t[0] + d[0] * up + s[0] * side, t[1] + d[1] * up + s[1] * side, t[2] + d[2] * up + s[2] * side]), l * 1.25, w, -.12, shade); }
// hair gathered into one: ropes, tails and plaits hanging along pts
function rope(g, q, pts, rad, o = {}) { const n = [9, 7, 5][q], m = pts.length - 1; g.tube(pts, rad, n, { part: 'hair', uv: [3, .4], bones: o.bones || loose(1.56, .10, .20), bump: (u, v, j) => o.plait ? 1 + .20 * abs(sin(PI * (j * .5 + (cos(u * PI * 2) > 0 ? 0 : .5)))) - .10 : 1 + .16 * cos(u * PI * 2 * 3 + j * .6), tint: (x, y,
  z, u, v, i, j) => o.plait ? .62 + .54 * abs(sin(PI * (j * .5 + (cos(u * PI * 2) > 0 ? 0 : .5)))) : .84 + .22 * cos(u * PI * 2 * 3 + j * .6) + .1 * v, ...o.set }); }
const tie = (g, q, p, r, part = 'accent', bones = on('skull')) => g.ball(p, [r, r * .62, r], q === 2 ? 5 : 8, q === 2 ? 2 : 4, { part, bones });
const down = (n, a, b, bow) => lin(n).map(t => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) - bow * sin(PI * min(1, t * 1.1)) * (1 - t * .4)]);

export function hair(g, q, st, o = {}) {
  if (st === 'bald') return; const crown = dir(PI, 1.18), hat = o.cut, back = a => sm(abs(a), .9, 2.0), front = a => bell(a, .75);
  const pulled = (a, e, T = .012) => ({ K: 18, from: () => dir(PI, a), T: (b, t) => T + .012 * sin(PI * min(1, t * 1.1)) + .004 * front(b), deep: .42, zig: .015, thin: .8, end: hairline, ease: t => t ** .9, ...e });
  if (st === 'short' || st === 'side') { // close at the neck, longer on top: the upper part is a layer of its own that ends in points and stands off the lower
    const p = st === 'side' ? .66 : .30, from = a => { const f = max(0, cos(a)); return dir(mix(PI, p, sm(f, -.1, .7)), mix(1.18, .86, sm(f, 0, .8))); }, ear = a => bell(abs(a) - 1.45, .35);
    under(g, q, .30); cap(g, q, { K: st === 'side' ? 17 : 15, seed: st === 'side' ? 4 : 2, from, T: (a, t) => .014 + .019 * sin(PI * min(1, t * .85 + .12)) * (1 - .25 * ear(a)) + .012 * front(a + .25) * t, swirl: st === 'side' ? .14 : .30, deep: .50, zig: st === 'side' ? .20 : .32, ends: a => mix(.48, 1.15,
      back(a)) * (1 - .5 * ear(a)), thin: .20, end: a => mix(hairline(a), mix(-.02, -.22, sm(abs(a), 1.6, 2.6)), sm(abs(a), 1.3, 1.7)), lift: (a, t) => { const f = front(a) * t * t; return [-.010 * f, .010 * f, .006 * f]; } }, o);
    if (!hat && !(o.max < 1) && q < 2) for (const [a, e, sd, l] of [[PI + .75, 1.00, .55, .074], [PI - .20, 1.04, -.20, .082], [PI - 1.3, .98, -.40, .066]]) tuft(g, q, dir(a, e), sd, l, .027, .27, 1.03); }
  else if (st === 'crop') cap(g, q, { K: 22, from: () => crown, T: (a, t) => .0072 - .003 * sm(t, .7, 1), deep: .12, zig: .03, thin: .85 }, o);
  else if (st === 'messy') { under(g, q, .30); cap(g, q, { K: 13, seed: 9, from: () => crown, T: (a, t) => .018 + .016 * sin(PI * min(1, t + .1)), swirl: -.35, zig: .40, thin: .25, deep: .46, end: a => mix(hairline(a), mix(-.02, -.30, sm(abs(a), 1.6, 2.6)), sm(abs(a), 1.3, 1.7)) }, o); const n = [26, 17, 8][q]; for (let i = 0;
    i < n; i++) { const a = turnOf(i * 2.39996 + hash(i) * .5), e = mix(1.10, max(-.12, hairline(a) + .30), hash(i + 20) ** .6), d = dir(a, e); if (onSkull(d, .03)[1] > (o.cut || 9) - .02) continue; tuft(g, q, d, (hash(i + 7) - .5) * 1.7, .052 + .024 * hash(i + 60), .029 + .008 * hash(i + 3), .16 + .26 * hash(i + 31), .88 + .24 * hash(i + 5)); } }
  else if (st === 'bob' || st === 'long' || st === 'waves' || st === 'locs') { // from a parting down both sides; a fringe on the bob
    const bob = st === 'bob', loc = st === 'locs', wv = st === 'waves', p = bob ? 0 : wv ? -.35 : .12, from = a => { const f = cos(a); return bob ? dir(PI, 1.25) : dir(mix(PI, p, sm(f, -.55, .25)), mix(1.12, .70, sm(f, -.2, .62))); }, open = bob ? .72 : .80;
    cap(g, q, { K: bob ? 18 : loc ? 14 : 16, seed: bob ? 3 : 6, from, hang: 1.55, T: (a, t) => (wv ? .022 : .017) + .012 * sin(PI * min(1, t)), deep: loc ? .55 : .34, zig: bob ? .05 : .03, thin: bob ? .35 : .15, end: a => abs(a) < open ? hairline(a) + (bob ? -.10 : .06) : mix(hairline(a), -.05, sm(abs(a), open, open + .25)),
      drop: a => { const c = abs(a); if (c < open) return 0; return bob ? 1.452 + .020 * sm(c, 1, 2.4) : loc ? 1.44 : (wv ? 1.285 : 1.215) - .035 * sm(c, 1.2, 2.6) + .05 * (1 - sm(c, open, 1.3)); }, out: bob ? .020 : wv ? .032 : .008, curl: bob ? .034 : wv ? .010 : .018, wavy: wv ? .012 : 0, slim: bob ? 0 : .8, back: bob ? 0 : 2.4, ragged: bob ? .012 : .05 }, o);
    if (loc) { const n = [26, 18, 8][q]; for (let i = 0; i < n; i++) { const a = PI + (i / (n - 1) - .5) * 4.05, e = .16 + .22 * hash(i), s = onSkull(dir(a, e), .004), l = 1.24 + .10 * hash(i + 4) + .06 * (1 - sm(abs(abs(a - PI) - 1.6), 0, .9)), x = s[0] * 1.04, z = s[2] - SK[2] < 0 ? s[2] - .020 : s[2] + .004;
      rope(g, q ? 2 : 1, [[s[0], s[1], s[2]], [x, mix(s[1], l, .33), z], [x * 1.02, mix(s[1], l, .7), z - .012], [x * .98, l, z - .014]], [.0040, .0135, .0130, .0075], { bones: loose(1.52, .11, .14), set: { bump: (u, v) => 1 + .10 * sin(v * 7 + i), tint: () => .72 + .4 * hash(i + 11) } }); } } }
  else if (st === 'pony') { cap(g, q, pulled(hat ? .05 : .42, { seed: 5 }), o); const dn = hat ? .055 : 0, t = [0, 1.632 - dn, -.150]; tie(g, q, t, .022);
    const P = [t, [0, 1.648 - dn, -.185], [0, 1.612 - dn, -.222], [.004, 1.520, -.232], [.006, 1.420, -.220], [.004, 1.330, -.206], [0, 1.285, -.198]], R = [.018, .030, .042, .046, .038, .024, .002]; rope(g, q, q === 2 ? [0, 2, 3, 5, 6].map(i => P[i]) : P, q === 2 ? [0, 2, 3, 5, 6].map(i => R[i]) : R, { bones: loose(1.62, .09, .18) }); }
  else if (st === 'bun') { cap(g, q, pulled(hat ? -.05 : .62, { seed: 7 }), o); if (hat) { g.ball([0, 1.535, -.142], [.046, .042, .040], [16, 10, 6][q], [7, 5, 4][q], { part: 'hair', bones: on('skull'), tint: (x, y, z, u, v) => .74 + .40 * abs(sin(u * PI * 5 + v * 5)) }); return;
    } g.ball([0, 1.682, -.128], [.052, .046, .050], [18, 12, 7][q], [8, 5, 4][q], { part: 'hair', bones: on('skull'), tint: (x, y, z, u, v, i) => .72 + .42 * abs(sin(u * PI * 5 + v * 5)) }); if (q < 2) tie(g, q, [0, 1.655, -.108], .036); }
  else if (st === 'topknot' && hat) under(g, q, .4, .006); else if (st === 'topknot') { cap(g, q, { K: 24, from: () => crown, T: () => .0042, deep: .1, zig: .01, thin: .9, skip: (a, t) => t < .34 }, o);
    cap(g, q, { K: 14, seed: 3, from: () => dir(PI, 1.30), T: (a, t) => .012 + .008 * sin(PI * t), deep: .45, zig: .02, end: a => mix(.52, .28, sm(abs(a), 1.2, 2.6)), thin: .85 }, o); tie(g, q, [0, 1.716, -.050], .024);
    g.ball([0, 1.742, -.056], [.041, .037, .041], [14, 9, 6][q], [7, 5, 3][q], { part: 'hair', bones: on('skull'), tint: (x, y, z, u, v) => .74 + .4 * abs(sin(u * PI * 4 + v * 6)) }); }
  else if (st === 'braids' || st === 'plait') { // two from a middle parting, or one down the back
    const two = st === 'braids', part2 = a => { const f = cos(a); return f > 0 ? dir(0, mix(1.45, .52, sm(f, 0, .9))) : dir(PI, mix(1.45, .10, sm(-f, 0, .95))); };
    cap(g, q, two ? { K: 22, seed: 8, from: part2, T: (a, t) => .008 + .017 * sin(PI * min(1, t * .95)), deep: .42, zig: .01, thin: .7 } : pulled(.10, { seed: 8 }), o);
    for (const s of two ? [-1, 1] : [0]) { const a = two ? [s * .104, 1.530, -.055] : [0, 1.560, -.142], P = down([14, 10, 5][q], a, two ? [s * .122, 1.225, .020] : [0, 1.150, -.165], two ? .040 : .05), n = P.length - 1;
      rope(g, q, P, P.map((_, i) => i === n ? .008 : i ? mix(.030, .019, i / n) * (two ? 1 : 1.25) : .020), { plait: 1, bones: loose(a[1], .11, .18) }); tie(g, q, [P[n][0], P[n][1] + .005, P[n][2]], .017, 'accent', on('hair2')); if (q < 2) lock(g, q, P[n], [0, -1, 0], .055, .020, 0, 1.05, on('hair2')); } }
  else if (st === 'afro') { const kn = (a, t) => hash(Math.round(a * 97) + Math.round(t * 89) * 13) - .5; cap(g, q, { K: 15, seed: 5, rows: [14, 10, 5], wool: (a, t) => .74 + .42 * (kn(a, t) + .5), from: () => crown, T: (a, t) => .076 * (1 - .55 * front(a) * sm(t, .5, 1)) * sqrt(max(0, 1 - max(0,
    t * 1.03 - .36) ** 2.4)) * (1 + .05 * wave(a * 3, t * 7, 1)) + (t > .02 && t < .97 ? .020 * kn(a, t) : 0) + .004, deep: 0, zig: 0, thin: .40, r: .12 }, o); } // a round woolly cloud
  else if (st === 'curly') { cap(g, q, { K: 13, seed: 5, from: () => crown, T: (a, t) => .030 * (1 + .22 * wave(a * 5, t * 13, 1)), deep: .06, zig: .03, thin: .3, r: .10 }, o); const n = [66, 40, 14][q]; for (let i = 0; i < n; i++) { const a = turnOf(i * 2.39996), e = Math.asin(clamp(1 - 1.62 * (i + .5) / n, -.99, 1));
    if (e < hairline(a) + .03) continue; const d = dir(a, e), r = .0285 + .010 * hash(i), p = onSkull(d, .030 - r * .30 + .008 * hash(i + 5)); if (p[1] > (o.cut || 9) - r) continue; g.ball(p, [r * (.86 + .3 * hash(i + 7)), r * (.80 + .3 * hash(i + 9)), r], q ? 5 : 6, q ? 3 : 4, { bones: on('skull'), tint: (x, y, z, u, v) => { const out = ((x - p[0]) * d[0] + (y - p[1]) * d[1] + (z - p[2]) * d[2]) / r; return (.42 + .62 * sm(out, -.5, .8)) * (.86 + .30 * hash(i + 3)); }, styles: [{ part: 'hair', r: .1 }] }); } }
  else if (st === 'fringe') cap(g, q, { K: 18, from: a => dir(a, mix(.10, .32, sm(abs(a), 1.2, 2.4))), T: (a, t) => .010 + .012 * sin(PI * min(1, t + .15)), deep: .36, zig: .05, thin: .6, end: a => abs(a) < 1.02 ? .10 : hairline(max(1.1, abs(a))), skip: (a, t, b) => abs(a) < 1.06 || abs(b) < 1.06 }, o);
  else if (st === 'wrap') { cap(g, q, { K: 16, seed: 4, part: 'accent', from: () => dir(PI, .10), T: (a, t) => .013 + .008 * sin(PI * t), deep: .35, zig: 0, thin: .5, end: a => abs(a) < 1.05 ? .40 : abs(a) < 1.7 ? .06 : -.62 }, o);
    g.ball([0, 1.590, -.152], [.030, .024, .020], q ? 7 : 10, q ? 4 : 5, { part: 'accent', bones: on('skull'), tint: (x, y, z, u) => .8 + .2 * sin(u * 25) });
    for (const s of [-1, 1]) g.tube([[s * .012, 1.585, -.158], [s * .034, 1.530, -.176], [s * .040, 1.455, -.168], [s * .052, 1.400, -.176]], [[.010, .006], [.024, .005], [.028, .004], [.032, .002]], q === 2 ? 3 : 6, { part: 'accent', bones: loose(1.57, .09, .12) });
    if (q < 2) cap(g, q, { K: 16, seed: 6, from: a => dir(a, .52), T: () => .009, end: hairline, zig: .05, deep: .4, thin: .7, skip: (a, t, b) => abs(a) > .95 || abs(b) > .95 }, o); }
  else cap(g, q, { K: 15, from: () => crown, T: (a, t) => .015 + .013 * sin(PI * t) }, o);
}
