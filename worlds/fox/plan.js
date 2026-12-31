// Fox wood on paper. North is -z. A hill with an old oak and a ring of stones, four valleys round it: autumn in the north, winter in the east, spring in the south, summer in the west.
// A brook runs three quarters of the way round, from the ice in the east by the misty north and the meadow in the west into the frog pond in the south.
const { sin, cos, max, min, abs, PI, hypot, atan2, exp, sqrt, floor } = Math; export const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, wrap = a => atan2(sin(a), cos(a));
export const MAP = { org: [-140, -140], size: [280, 280] }, BOUNDS = [-128, -128, 128, 128], RING = 121, SUN = [-.34, .31, -.89];
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
// ---- where each season is: from this bearing to that (0 north, clockwise). The border wanders a little and is a few metres deep, so that you can stand in it
const D = PI / 180, EDGE = 3.6, wob = (x, z) => .075 * sin(x * .061 + z * .033 + 1.3) + .045 * sin(z * .13 - x * .11 + .7) + .02 * sin(x * .37 + z * .29);
// The year can turn (year.js). YEAR.t: how many quarters it has gone on; each season then stands where the one before it stood, so that at any place winter is followed by spring. mid and half: the
// middle of each season's piece of the circle and half its width, for this file and, as uniforms, for every shader that asks season() where it is
const BEGIN = [128, 232, 320, 393], begin = i => { const at = n => BEGIN[((n % 4) + 4) % 4] + 360 * floor(n / 4), k = floor(i); return mix(at(k), at(k + 1), i - k); };
export const YEAR = { t: 0, mid: [0, 0, 0, 0], half: [0, 0, 0, 0] }, YEAR_U = { uYrM: { value: YEAR.mid }, uYrH: { value: YEAR.half } };
export function turn(t) { YEAR.t = t; for (let s = 0; s < 4; s++) { const a = begin(s - t), b = begin(s + 1 - t); YEAR.mid[s] = wrap((a + b) / 2 * D); YEAR.half[s] = (b - a) / 2 * D; } } turn(0);
export function season(x, z) { const r = max(.6, hypot(x, z)), a = atan2(x, -z) + wob(x, z) * min(1, r / 14), o = [0, 0, 0, 0]; let s = 0; for (let i = 0; i < 4; i++) { o[i] = sm(.5 + (YEAR.half[i] - abs(wrap(a - YEAR.mid[i]))) * r / (2 * EDGE)); s += o[i]; } for (let i = 0; i < 4; i++) o[i] /= s || 1; return o; }
export const SEASON_GLSL = `uniform vec4 uYrM,uYrH; vec4 season(vec2 p){ float r=max(.6,length(p)),a=atan(p.x,-p.y)+(.075*sin(p.x*.061+p.y*.033+1.3)+.045*sin(p.y*.13-p.x*.11+.7)+.02*sin(p.x*.37+p.y*.29))*min(1.,r/14.); vec4 d=a-uYrM; d=abs(d-6.2831853*floor(d/6.2831853+.5)); vec4 w=smoothstep(0.,1.,.5+(uYrH-d)*r/${(2 * EDGE).toFixed(2)}); return w/max(1e-3,dot(w,vec4(1.))); }`;
export const most = (x, z) => { const s = season(x, z); return s.indexOf(max(...s)); };
// ---- the brook: x, z and how high the water stands
export const BROOK = [[104, 42, 2.35], [95, 22, 2.25], [90, 0, 2.15], [86, -24, 2.05], [74, -48, 1.9], [56, -70, 1.7], [34, -82, 1.55], [12, -88, 1.42], [-14, -88, 1.34], [-40, -80, 1.25], [-62, -65, 1.15], [-79, -44, 1.05], [-88, -20, .98], [-90, 2, .92], [-88.6, 9, .88], [-88, 11.6, -.05], [-85, 22, -.12], [-74, 46, -.22], [-54, 68, -.3], [-34, 80, -.36], [-20, 85, -.4]];
export const POND = { x: -4, z: 89, rx: 21, rz: 12.5, y: -.4 }, ISLE = { x: 3, z: 91.5, r: 3.1 };
// smoother than its corners: a curve through the points, every metre or so
const spline = (P, close, step = 1.6) => { const o = [], n = P.length, at = i => close ? P[(i + n) % n] : P[max(0, min(n - 1, i))]; for (let i = 0; i < (close ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = max(1, Math.round(hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let j = 0; j < k; j++) { const t = j / k; o.push(b.map((_, e) => e === 2 ? mix(b[2], c[2], t) : .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } } if (!close) o.push(P[n - 1]); return o; };
export const WATER = spline(BROOK, false), FALL = { x: -88.3, z: 10.3, y0: -.05, y1: .88 };
// ---- the ways: a round through all four, and one from the hill down into each
export const ROUND = spline(Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 2 * PI, r = 66 + 5 * sin(a * 3 + 1) + 3.2 * sin(a * 5 + 2.2); return [sin(a) * r, -cos(a) * r]; }), true, 2), SPOKES = [[[0, -9], [-1, -20], [2, -32], [-2, -46], [1, -58], [2, -72], [0, -84]], [[9, 1], [20, 4], [34, 0], [48, 3], [62, 0], [78, -2]], [[0, 9], [-3, 22], [2, 36], [-1, 50], [-3, 64], [-7, 75]], [[-9, 0], [-20, -3], [-34, 2], [-48, 0], [-66, 2], [-80, 6]]].map(p => spline(p, false, 2));
const CELL = 2, near = lines => { const g = new Map(); lines.forEach((L, l) => { for (let i = 0; i + 1 < L.length + (l === 0 && L === ROUND ? 1 : 0); i++) { const a = L[i], b = L[(i + 1) % L.length], s = { a, b }; const x0 = min(a[0], b[0]) - 9, x1 = max(a[0], b[0]) + 9, z0 = min(a[1], b[1]) - 9, z1 = max(a[1], b[1]) + 9; for (let x = floor(x0 / CELL); x <= floor(x1 / CELL); x++) for (let z = floor(z0 / CELL); z <= floor(z1 / CELL); z++) { const k = x * 1000 + z; let q = g.get(k); if (!q) g.set(k, q = []); q.push(s); } } }); return (x, z) => { let d = 9, y = 0; for (const { a, b } of g.get(floor(x / CELL) * 1000 + floor(z / CELL)) || []) { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), e = hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (e < d) { d = e; y = mix(a[2] || 0, b[2] || 0, t); } } return [d, y]; }; };
const toWay = near([ROUND, ...SPOKES]), toBrook = near([WATER]);
export const way = (x, z) => toWay(x, z)[0]; // metres to the middle of the nearest path, 9 at most
export const wide = (x, z) => 1.55 + .45 * sin(x * .09 + z * .07) + (z < -60 ? .25 : 0); // half the brook
export const pond = (x, z) => (hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) - 1) * 12 + .8 * sin(x * .5) * sin(z * .43 + 1); // metres from its shore, under 0 in it
export const isle = (x, z) => hypot(x - ISLE.x, z - ISLE.z) - ISLE.r;
// how high the water would stand on this bearing: the floor of the valleys follows it
const LEV = [[-180, -.38], [-158, -.36], [-128, -.25], [-104, -.12], [-98, .1], [-94, .75], [-82, .95], [-50, 1.15], [0, 1.4], [40, 1.7], [90, 2.15], [114, 2.35], [140, 1.6], [165, .1], [180, -.38]];
const level = a => { a /= D; for (let i = 1; i < LEV.length; i++) if (a <= LEV[i][0]) { const p = LEV[i - 1], q = LEV[i]; return mix(p[1], q[1], (a - p[0]) / (q[0] - p[0])); } return -.38; };
const SPURS = [33, 128, -128, -40].map(a => [sin(a * D), -cos(a * D)]);
// the old stone, fallen flat between two that stand, and the apple tree that is by itself (year.js)
export const STONE = { x: 3.44, z: -11.7, ry: 2.86, top: .46 }, APPLE = { x: -19, z: 33.5, s: 1.12 };
export const BARN = { x: 101, z: -13, ry: -1.35 }, DEN = { x: 0, z: -3.0 }, EARTH = { x: -21, z: -101 }, SNOWBED = { x: 107.5, z: 3 }, HAY = { x: -77, z: 21 }, LOG = { x: 1, z: -88.2 }, MEADOW = { x: -62, z: 1, rx: 24, rz: 30 }, TRACK = -62;
const flatAt = (x, z, p, r) => sm((r - hypot(x - p.x, z - p.z)) / (r * .45));
export function height(x, z) {
  const r = hypot(x, z), a = atan2(x, -z), far = sm((r - 16) / 30); let h = mix(1.2, level(a), far) + .62, k = 1; const w = way(x, z), calm = .35 + .65 * sm((w - .7) / 2.2), top = sm((r - 8) / 8);
  h += 10.2 * sm((45 - r) / 34); { const t = max(0, r - 99); const lo = wrap(a + .37) / .62; h += mix(15, 3.6, exp(-lo * lo * lo * lo)) * sm(t / 34) + .035 * t; }
  for (const [sx, sz] of SPURS) { const al = x * sx + z * sz, pe = x * sz - z * sx; if (al > 26) h += 2.9 * exp(-pe * pe / 190) * sm((al - 28) / 22) * sm((116 - al) / 18) * (1 - .72 * exp(-((al - 67) ** 2) / 90)); }
  h += (.75 * sin(x * .052 + 1) * sin(z * .047 + 2) + .34 * sin(x * .13 + z * .07) * sin(z * .15 - x * .05)) * mix(.15, 1, top) * (.45 + .55 * calm) + (.115 * sin(x * .55 + 1.3) * sin(z * .61) + .020 * sin(x * 1.7 + z * .6) * sin(z * 1.9 - x * .4)) * calm * mix(.3, 1, top) - .07 * sm((1.1 - w) / 1.1);
  const barn = flatAt(x, z, BARN, 10); if (barn) h = mix(h, 3.05, barn); const e = flatAt(x, z, EARTH, 6); if (e) h = mix(h, 2.6, e);
  const [d, y] = toBrook(x, z), W = wide(x, z), p = pond(x, z); if (d < W + 4 && p > -1) { const t = sm((d - W * .45) / (W * .55 + 2.0)); h = mix(y - .62, max(h, y + .12), t); if (d > W && h < y + .10) h = y + .10; } void k;
  if (p < 4) { const t = sm((p + 3.4) / 6.2); h = mix(POND.y - 1.25, max(h, POND.y + .18), t); const i = isle(x, z); if (i < 2) h = max(h, mix(POND.y + .55 + .1 * sin(x * 2) * sin(z * 2), POND.y - 1.25, sm((i + 1.2) / 3))); }
  return h;
}
// ---- water: how high it stands here and how deep it is. null: none. Ice in the winter part, which carries you
export function water(x, z) { const p = pond(x, z); if (p < .8) { const h = height(x, z); return h < POND.y ? { y: POND.y, d: POND.y - h } : null; } const [d, y] = toBrook(x, z); if (d > wide(x, z) + .7) return null; const h = height(x, z); return h < y ? { y, d: y - h } : null; }
export const wet = (x, z) => pond(x, z) < 1 || toBrook(x, z)[0] < wide(x, z) + .5, ice = (x, z) => season(x, z)[3] > .55;
export const brook = (x, z) => toBrook(x, z)[0] - wide(x, z);
// tall grass: only here can a fox lie unseen
export const tall = (x, z) => { const q = hypot((x - MEADOW.x) / MEADOW.rx, (z - MEADOW.z) / MEADOW.rz); return sm((1.05 - q) * 5) * sm((abs(x - TRACK - 1.5 * sin(z * .12)) - 2.4) / 1.2) * sm((way(x, z) - .8) / .8) * sm((brook(x, z) - 1) / 1.5); };
export const ground = (x, z) => { const s = season(x, z); if (s[3] > .5) return ice(x, z) && wet(x, z) ? 'ice' : 'snow'; return way(x, z) < 1 ? 'sand' : s[2] > .45 ? 'leaf' : 'grass'; };
// stones to hop across the pond, from the shore to the isle
export const STONES = [[-5.6, 76.0], [-5.4, 77.6], [-6.4, 79.2], [-5.2, 80.7], [-3.4, 81.7], [-3.6, 83.6], [-1.8, 84.7], [-.4, 86.2], [1.2, 87.6]].map(([x, z], i) => ({ x, z, r: .52 + .1 * ((i * 7) % 3) / 2, y: POND.y + .17 + .04 * (i % 2) }));
// the ring of old stones on the hill
export const RINGSTONES = Array.from({ length: 11 }, (_, i) => { const a = (i + .5) / 11 * 2 * PI + .285, r = 8.4 + .5 * sin(i * 2.4); return { x: sin(a) * r, z: -cos(a) * r, h: 1.5 + .75 * abs(sin(i * 1.9 + .5)), ry: PI - a + .2 * sin(i * 3), w: .75 + .2 * sin(i * 5) }; });
void sqrt;
