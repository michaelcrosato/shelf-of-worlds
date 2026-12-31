// What rooms are made of: walls with openings, frames, doors, lamps and the light they give, and the furniture that more than one room has.
import { THREE } from '../../engine/world.js';
import { Geo, curve } from '../../engine/gfx/geo.js';
import { makeLighting, useLighting } from '../../engine/gfx/lightgrid.js';
import { ROOMS } from './plan.js';
const { sin, cos, max, min, abs, hypot, PI, ceil } = Math;
export const paint = (c, o = {}) => ({ l: 'plastic', c, r: .1, u: .5, ...o }), oak = (k = 1, o = {}) => ({ l: 'oak', c: [.52 * k, .33 * k, .20 * k], u: .5, r: -.12, ...o }), dark = (k = 1, o = {}) => ({ l: 'oak', c: [.235 * k, .150 * k, .108 * k], u: .95, r: -.2, ...o }), brass = (o = {}) => ({ l: 'plastic', c: [1.0, .66, .22], m: .92, r: -.16, ...o }), cloth = (c, o = {}) => ({ l: 'fabric', c, u: 1, ...o }), glow = (c, g) => ({ l: 'plastic', c, g });
export const wide = (a, n = 1) => a.map(v => v * n);
// what shows between floorboards
export const under = (g, b, c = [.13, .075, .045]) => { g.set({ l: 'plastic', c, r: .4, u: .3 }); g.patch([b[0], -.003, b[3]], [b[2] - b[0], 0, 0], [0, 0, b[1] - b[3]], 3); };

// ---- one room being built. g: what it is made of; b: things of a second surface; lamps and solids for its light. Everything is given from the middle of the room
export class Room {
  constructor(W, id) { const p = ROOMS[id], [x, z] = p.o, b = p.box; this.W = W; this.id = id; this.p = p; this.x = x; this.z = z; this.group = W.group(); this.r = W.T.room(id, { group: this.group, box: [x + b[0], z + b[1], x + b[2], z + b[3]], top: p.top }); this.lamps = []; this.sol = []; this.geos = []; this.g = this.geo(); this.light = 'grid'; }
  // a fresh shape with its pen in the middle of the room
  geo(seed = 3) { const g = new Geo(seed + this.geos.length); g.push(this.x, 0, this.z); return g; }
  add(g, o = {}) { return this.W.add(g, { parent: this.group, light: this.light, ...o }); }
  box(x, z, w, d, o = {}) { if (o.lit !== false) this.solid(x, z, w, d, o); return this.W.space.box(this.x + x, this.z + z, w, d, o); }
  solid(x, z, w, d, o = {}) { const c = abs(cos(o.ry || 0)), s = abs(sin(o.ry || 0)), hx = (w * c + d * s) / 2, hz = (d * c + w * s) / 2; this.sol.push({ b: [this.x + x - hx, max(-.5, o.y0 ?? -.5), this.z + z - hz, this.x + x + hx, min(this.p.top + .6, o.y1 ?? 3), this.z + z + hz] }); }
  post(x, z, r, o) { return this.W.space.post(this.x + x, this.z + z, r, o); }
  deck(x, z, w, d, top, o) { return this.W.space.deck(this.x + x, this.z + z, w, d, top, o); }
  spot(o) { return this.W.spots.add({ ...o, x: this.x + o.x, z: this.z + o.z }); }
  lamp(x, y, z, c, i, r = .15, o = {}) { this.lamps.push({ p: [this.x + x, y, this.z + z], c, i, r, ...o }); }
  at(x, z) { return [this.x + x, this.z + z]; }
  person(o) { const p = this.W.crowd.person({ ...o, at: { ...o.at, x: this.x + o.at.x, z: this.z + o.at.z } }); p.y = o.at.y || 0; return p; }
  // the lamps of this room, worked out once: a small grid of light of its own. o: { cell, bounce, sky }
  shine(o = {}) {
    const b = this.p.box, c = o.cell || .5, top = min(o.top || this.p.top, 9), n = [ceil((b[2] - b[0]) / c) + 2, ceil(top / c) + 1, ceil((b[3] - b[1]) / c) + 2], org = [this.x + b[0] - c * .5, .12, this.z + b[1] - c * .5], t = 1.2, X = (b[0] + b[2]) / 2, Z = (b[1] + b[3]) / 2, w = b[2] - b[0], d = b[3] - b[1], y1 = top + 1;
    if (o.walls !== false) { for (const [x, z, a, e] of [[X, b[1] - t / 2 - .05, w + 3, t], [X, b[3] + t / 2 + .05, w + 3, t], [b[0] - t / 2 - .05, Z, t, d + 3], [b[2] + t / 2 + .05, Z, t, d + 3]]) this.solid(x, z, a, e, { y0: -1, y1 }); this.sol.push({ b: [this.x + b[0] - 1, this.p.top, this.z + b[1] - 1, this.x + b[2] + 1, this.p.top + 1, this.z + b[3] + 1] }); }
    const li = makeLighting({ lights: this.lamps, solids: this.sol, reach: o.reach || 16, grid: { cell: c, org, n, bounce: o.bounce ?? .55, sky: o.sky || [0, 0, 0], rays: 20 } }), R = this.W.R, r = this.r, U = R.U, had = ['uVolR', 'uVolG', 'uVolB', 'uVolC'].map(k => U[k].value); for (const _ of li.build()) void _; const bright = o.k ?? 1; if (bright !== 1) for (let i = 0; i < li.base.length; i++) { li.base[i] *= bright; if (li.hasFin) li.fin[i] *= bright; } const set = useLighting(R, li);
    r.light = { vol: ['uVolR', 'uVolG', 'uVolB', 'uVolC'].map(k => U[k].value), org: U.uVolOrg.value.clone(), inv: U.uVolInv.value.clone(), set, li, dim(k, f = 0) { set.dim = k; const was = U.uFin.value; set(f); U.uFin.value = was; } }; ['uVolR', 'uVolG', 'uVolB', 'uVolC'].forEach((k, i) => { U[k].value = had[i]; }); return r.light;
  }
  look(l) { return this.W.T.look(this.r, l); }
}

// ---- walls. side: 'n' looks to +z, and so on. The pen is put on the wall, x along it, z out into the room
const WAY = { n: 0, s: PI, w: PI / 2, e: -PI / 2 };
export function onWall(K, side, u) { const b = K.p.box; return side === 'n' ? [u, b[1], 0] : side === 's' ? [u, b[3], PI] : side === 'w' ? [b[0], u, PI / 2] : [b[2], u, -PI / 2]; }
// where the opening of a door on that wall stands: a hand's breadth into the wall. Ready for gate() in gfx/through.js
export function gateAt(K, side, u, y = 0, s = 1, deep = .1) { const [x, z, ry] = onWall(K, side, u); return { room: K.id, x: K.x + x - sin(ry) * deep, y, z: K.z + z - cos(ry) * deep, ry, s }; }
const along = (side, u) => side === 'n' || side === 'e' ? u : -u;
// o: { wall, low (wainscot: { h, c }), rail, cornice, skirt, holes: { n: [{ at, w, h, y, trim, sill, arch }], ... }, floor: g => {}, ceil }
export function shell(K, o) {
  const g = K.g, b = K.p.box, top = K.p.top, W2 = { n: b[2] - b[0], s: b[2] - b[0], w: b[3] - b[1], e: b[3] - b[1] }, mid = { n: (b[0] + b[2]) / 2, s: (b[0] + b[2]) / 2, w: (b[1] + b[3]) / 2, e: (b[1] + b[3]) / 2 };
  for (const side of o.sides || ['n', 's', 'w', 'e']) {
    const [x, z] = onWall(K, side, mid[side]), L = W2[side] / 2, H = (o.holes?.[side] || []).map(h => ({ y: 0, ...h, u: along(side, h.at - mid[side]) })), cols = [...new Set(H.map(h => h.u))].sort((p, q) => p - q).map(u => { const S = H.filter(h => h.u === u).sort((p, q) => p.y - q.y); return { u, w: max(...S.map(h => h.w)), S }; }); g.push(x, 0, z, WAY[side]);
    // stretches of plain wall between the openings, and over and under them
    const parts = []; let from = -L; for (const c of cols) { parts.push([from, c.u - c.w / 2, 0, top]); let y = 0; for (const h of c.S) { if (h.w < c.w) { parts.push([c.u - c.w / 2, h.u - h.w / 2, h.y, h.y + h.h]); parts.push([h.u + h.w / 2, c.u + c.w / 2, h.y, h.y + h.h]); } parts.push([c.u - c.w / 2, c.u + c.w / 2, y, h.y]); y = h.y + h.h; } parts.push([c.u - c.w / 2, c.u + c.w / 2, y, top]); from = c.u + c.w / 2; } parts.push([from, L, 0, top]);
    const low = o.low, lh = low?.h || 0; for (const [p, q, y, e] of parts) { if (q - p < .01 || e - y < .01) continue; const w = q - p; { const s = max(y, lh); if (e > s) { g.set(o.wall); g.patch([p, s, 0], [w, 0, 0], [0, e - s, 0], 2.5, [p * g.s.u, s * g.s.u]); } }
      if (low && y < lh) { const e2 = min(e, lh); g.set(low.look); g.patch([p, y, .012], [w, 0, 0], [0, e2 - y, 0], 2.5, [p * g.s.u, y * g.s.u]); if (low.panels !== false && e2 - y > lh * .8) { const n = max(1, Math.round(w / .62)), a = w / n; for (let i = 0; i < n; i++) { if (a < .3) break; panel(g, p + a * (i + .5), y + .14 + (lh - .3) / 2, .012, a - .16, lh - .36); } } }
      const run = (y0, prof, look) => { if (y0 < y - .01 || y0 > e + .01) return; g.set(look); for (let i = 1; i < prof.length; i++) { const A = prof[i - 1], B = prof[i]; g.quad([p, y0 + A[1], A[0]], [q, y0 + A[1], A[0]], [q, y0 + B[1], B[0]], [p, y0 + B[1], B[0]]); } }; if (o.skirt) run(0, [[.035, 0], [.035, .13], [.026, .15], [.016, .165], [.0, .17]], o.skirt); if (low) run(lh, [[.012, -.03], [.045, -.012], [.045, .012], [.03, .03], [0, .036]], low.rail || low.look); if (o.cornice && e >= top - .01) run(top - .26, [[0, 0], [.03, .01], [.04, .06], [.10, .14], [.16, .17], [.17, .22], [.22, .26]], o.cornice); if (o.rail) run(o.rail.y, [[0, -.02], [.03, -.01], [.03, .015], [0, .025]], o.rail.look);
      K.box(...spin(x, z, WAY[side], (p + q) / 2, -.35), ...(side === 'n' || side === 's' ? [w, .7] : [.7, w]), { y0: y ? y : -1, y1: e >= top - .01 ? top + 2 : e, lit: false }); }
    for (const h of H) frame(g, h); g.pop(); }
  if (o.floor) o.floor(g, b); if (o.ceil) { g.set(o.ceil); g.patch([b[0], top, b[1]], [b[2] - b[0], 0, 0], [0, 0, b[3] - b[1]], 3); }
}
const spin = (x, z, ry, u, d) => [x + cos(ry) * u + sin(ry) * d, z - sin(ry) * u + cos(ry) * d];
// a raised panel with a bevelled edge
export function panel(g, x, y, z, w, h, d = .012, k = .030) { const X = w / 2, Y = h / 2, a = [[-X, -Y], [X, -Y], [X, Y], [-X, Y]], b = [[-X + k, -Y + k], [X - k, -Y + k], [X - k, Y - k], [-X + k, Y - k]]; for (let i = 0; i < 4; i++) { const p = a[i], q = a[(i + 1) % 4], r = b[(i + 1) % 4], s = b[i]; g.quad([x + p[0], y + p[1], z], [x + q[0], y + q[1], z], [x + r[0], y + r[1], z + d], [x + s[0], y + s[1], z + d]); } g.patch([x + b[0][0], y + b[0][1], z + d], [w - 2 * k, 0, 0], [0, h - 2 * k, 0]); }
// the frame round an opening: lining into the wall, and moulded boards about it. arch: rounded at the top
export function frame(g, h) {
  const { u, w, y } = h, H = h.h, T = h.trim || dark(1.2), X = w / 2, d = .11, t = h.t ?? .10; g.set(T); const e = [[-X, 0], [X, 0]]; g.patch([u - X, y, 0], [0, 0, -d], [0, H, 0]); g.patch([u + X, y, -d], [0, 0, d], [0, H, 0]); g.patch([u - X, y + H, -d], [w, 0, 0], [0, 0, d]); if (y || h.sill !== false) { g.set({ ...(h.step || T) }); g.patch([u - X, y + .002, 0], [w, 0, 0], [0, 0, -d - .16]); } void e;
  if (h.bare) return; g.set(T); const P = [[.012, 0], [.05, .012], [.05, t * .55], [.034, t * .62], [.034, t * .9], [0, t]], side = s => { for (let i = 1; i < P.length; i++) { const [z0, a] = P[i - 1], [z1, b] = P[i], q = (x, yy, z) => [u + s * (X + x), yy, z], A = q(a, y - (y ? a : 0), z0), B = q(b, y - (y ? b : 0), z1), C = q(b, y + H + b, z1), D = q(a, y + H + a, z0); s > 0 ? g.quad(A, B, C, D) : g.quad(B, A, D, C); } }; side(1); side(-1);
  for (let i = 1; i < P.length; i++) { const [z0, a] = P[i - 1], [z1, b] = P[i]; g.quad([u - X - a, y + H + a, z0], [u + X + a, y + H + a, z0], [u + X + b, y + H + b, z1], [u - X - b, y + H + b, z1]); if (y) g.quad([u - X - b, y - b, z1], [u + X + b, y - b, z1], [u + X + a, y - a, z0], [u - X - a, y - a, z0]); }
  if (h.crown) { g.push(u, y + H + t + .07, .05).box(w + t * 2 + .10, .11, .13, .02).pop(); g.push(u, y + H + t + .145, .06).box(w + t * 2 + .20, .04, .18, .015).pop(); }
}

// ---- a door leaf, hung on x = 0, both faces the same. o: { c, look, style: 'six'|'four'|'plank'|'glass'|'slat', flip (hung the wrong way up), knob: false }
export function leaf(w, h, o = {}) {
  const g = new Geo(o.seed || 7), L = o.look || paint(o.c || [.4, .1, .08], { r: -.02 }), D = .042, W = w - .02, H = h - .012, y0 = .008; if (o.flip) g.push(w, h, 0, 0, 0, PI);
  const box = (x, y, a, b, d = D) => g.push(x + .01, y0 + y, 0).box(a, b, d, .006).pop(), st = .115; g.set(L);
  if (o.style === 'plank') { for (let i = 0; i < 5; i++) { const a = W / 5; g.set({ ...L, c: L.c.map(v => v * (.88 + .06 * ((i * 7) % 5))) }); box(a * (i + .5), H / 2, a - .006, H); } g.set(L); for (const y of [.28, H - .28]) box(W / 2, y, W - .04, .12, D + .03); g.set(paint([.05, .05, .055], { m: .7, r: .1 })); for (const y of [.28, H - .28]) for (const s of [-1, 1]) g.push(.30, y0 + y, s * .038).box(.56, .045, .008, .003).pop(); }
  else { const rows = o.style === 'four' ? [[.24, .44], [.54, .94]] : o.style === 'glass' ? [[.09, .34]] : [[.10, .36], [.42, .72], [.78, .94]]; box(st / 2, H / 2, st, H); box(W - st / 2, H / 2, st, H); box(W / 2, H / 2, st * .9, H * (o.style === 'glass' ? .36 : 1)); let y = 0; for (const [a, b] of [...rows, [1, 1]]) { const p = y * H, q = (a === 1 ? 1 : a) * H; if (q - p > .02) box(W / 2, (p + q) / 2, W - st * 1.6, q - p); y = b; }
    if (o.style === 'glass') { box(W / 2, H - .06, W - .1, .12); for (let i = 1; i < 3; i++) box(st + (W - 2 * st) * i / 3, H * .64, .022, H * .56, .03); for (let i = 1; i < 4; i++) box(W / 2, H * (.36 + .58 * i / 4), W - st * 1.4, .022, .03); g.set({ ...glow([.42, .72, .62], .5), r: -.3 }); box(W / 2, H * .66, W - st * 1.6, H * .60, .010); }
    for (const [a, b] of rows) for (const s of [-1, 1]) { const px = (W - 2 * st - st * .9) / 2, cx = [st + px / 2, W - st - px / 2]; g.set({ ...L, c: L.c.map(v => v * .90) }); for (const x of cx) { g.push(x + .01, y0 + (a + b) / 2 * H, s * .004, s < 0 ? PI : 0); g.patch([-px / 2, -(b - a) * H / 2, 0], [px, 0, 0], [0, (b - a) * H, 0]); panel(g, 0, 0, 0, px - .02, (b - a) * H - .02, .010, .028); g.pop(); } } }
  // plate and knob, both sides
  for (const s of [-1, 1]) { g.set(brass({ r: .02 })); g.push(W - .055, y0 + H * .46, s * (D / 2 + .004)).box(.055, .19, .008, .004).pop(); if (o.knob !== false) { g.push(W - .055, y0 + H * .47, s * (D / 2 + .004), 0, s * PI / 2).lathe(KNOB.map(([a, b]) => [a, b]), 14).pop(); } g.set(paint([.02, .02, .02])); g.push(W - .055, y0 + H * .425, s * (D / 2 + .0095)).box(.010, .024, .003, 0).pop(); }
  return g.geometry();
}
export const KNOB = [[.0001, 0], [.022, 0], [.022, .006], [.012, .012], [.011, .034], [.020, .042], [.031, .054], [.033, .066], [.027, .080], [.012, .088], [.0001, .089]];

// ---- lamps. Each says where its light is; give that to K.lamp
export function sconce(g, x, y, z, ry, o = {}) { g.push(x, y, z, ry); g.set(brass()); g.push(0, 0, .012, 0, PI / 2).lathe([[.001, -.012], [.055, -.012], [.05, .004], [.018, .014], [.001, .016]], 14).pop(); g.tube(curve([[0, 0, .01], [0, -.05, .07], [0, -.03, .13], [0, .03, .14]], 8), .009, 6, { keep: 1 }); g.push(0, .03, .14).lathe([[.012, 0], [.034, .010], [.030, .020], [.012, .024]], 12).pop(); g.set({ ...glow(o.c || [1.5, .92, .46], o.g ?? 2.6), r: .3 }); g.push(0, .055, .14).lathe([[.026, 0], [.052, .05], [.060, .10], [.050, .16], [.036, .19]], 14, { keep: 1 }).pop(); g.pop(); }
export function lantern(g, o = {}) { const F = brass({ r: 0 }), R = .16; g.set(F); for (let i = 0; i < 6; i++) { const a = i * PI / 3, x = cos(a) * R, z = sin(a) * R; g.tube([[x * .8, -.2, z * .8], [x, .16, z], [x * .35, .30, z * .35]], .009, 5, { keep: 1 }); } g.lathe([[.02, -.24], [R * .8, -.21], [R * .82, -.19], [.03, -.185]], 6, { keep: 1 }); g.push(0, .15, 0).lathe([[R * .98, 0], [R * 1.12, .012], [R * 1.0, .03]], 6, { keep: 1 }).pop(); g.push(0, .29, 0).lathe([[.07, 0], [.05, .03], [.012, .05], [.012, .09]], 10, { keep: 1 }).pop(); if (o.chain) for (let i = 0; i < o.chain / .07; i++) g.push(0, .38 + i * .07, 0, (i & 1) * PI / 2).tube(Array.from({ length: 9 }, (_, q) => [cos(q / 8 * 2 * PI) * .014, sin(q / 8 * 2 * PI) * .034 + .03, 0]), .0045, 3, { keep: 1 }).pop(); g.set({ ...glow(o.c || [1.5, .86, .40], o.g ?? 3.4), r: .3 }); g.lathe([[.001, -.12], [.045, -.10], [.052, 0], [.03, .07], [.001, .09]], 10); }

// ---- furniture
export function table(g, w, d, h, o = {}) { const L = o.look || oak(); g.set(L); g.push(0, h - .02, 0).box(w, .04, d, .012).pop(); g.push(0, h - .085, 0).box(w - .14, .09, d - .14, .006).pop(); for (const x of [-1, 1]) for (const z of [-1, 1]) g.push(x * (w / 2 - .08), 0, z * (d / 2 - .08)).lathe([[.022, 0], [.030, .03], [.020, .08], [.030, h * .42], [.040, h * .55], [.028, h * .62], [.036, h * .70], [.036, h - .06]], 8, { keep: 1 }).pop(); }
export function chair(g, o = {}) { const L = o.look || oak(.9), h = .46; g.set(L); for (const x of [-.18, .18]) { g.tube([[x, 0, .17], [x * .95, h, .15]], .017, 6, { keep: 1 }); g.tube([[x, 0, -.21], [x * .96, h, -.17], [x * .92, 1.0, -.25]], .017, 6, { keep: 1 }); g.tube([[x, .2, .16], [x, .2, -.19]], .010, 5, { keep: 1 }); } g.push(0, h, 0).box(.43, .035, .42, .012).pop(); g.push(0, .97, -.245).box(.42, .09, .024, .01).pop(); for (let i = -1; i < 2; i++) g.tube([[i * .10, h, -.18], [i * .10, .94, -.243]], .009, 5, { keep: 1 }); g.set(o.seat || cloth([.50, .12, .10])); g.push(0, h + .028, 0).box(.37, .035, .36, .016).pop(); }
export function rug(g, w, d, cols, o = {}) { const n = cols.length; for (let i = 0; i < n; i++) { const k = 1 - i / n * .92, y = .006 + i * .0015; g.set({ l: 'fabric', c: cols[i], u: 1.4 }); if (o.round) g.push(0, y, 0).lathe([[w / 2 * k, -.004], [w / 2 * k, 0], [.001, 0]], 40, { keep: 1 }).pop(); else g.patch([-w / 2 + (1 - k) * d / 2, y, d / 2 * k], [w - (1 - k) * d, 0, 0], [0, 0, -d * k], 3); } if (!o.round) { g.set({ l: 'fabric', c: wide(cols[0], 1.2), u: 1 }); for (const s of [-1, 1]) for (let i = 0; i < d / .05; i++) g.push(s * (w / 2 + .025), .005, -d / 2 + .025 + i * .05).box(.05, .004, .012, 0).pop(); } }
// a row of books standing on y = 0 from x = 0 to w. pick: colours
export function books(g, w, h, d, cols, o = {}) { let x = 0; while (x < w - .012) { const t = min(w - x, g.rnd(.014, .040)), H = h * g.rnd(.66, .97), c = g.pick(cols), lean = g.rnd() < (o.lean ?? .05) ? -.16 : 0; if (g.rnd() < (o.gap ?? .02)) { x += .05; continue; } g.set({ l: 'fabric', c: wide(c, g.rnd(.7, 1.15)), u: 2, r: -.2 }); g.push(x + t / 2 + (lean ? .02 : 0), H / 2, 0, 0, 0, lean).box(t - .002, H, d * g.rnd(.82, 1), .003); if (g.rnd() < .5 && t > .02) { g.set(brass({ r: .1, m: .7 })); for (const y of [.32, -.30]) g.patch([-t / 2 + .003, H * y, d / 2 + .001], [t - .006, 0, 0], [0, .006, 0]); } g.pop(); x += t + (lean ? .02 : 0); } }
export function plant(g, o = {}) { const n = o.n || 11, H = o.h || 1.1; g.set(o.pot || paint([.42, .16, .09], { l: 'clay' in o ? 'plastic' : 'plastic', r: .3 })); g.lathe([[.10, 0], [.15, .22], [.17, .24], [.17, .28], [.145, .28], [.13, .25], [.001, .25]], 16, { keep: 1 }); for (let i = 0; i < n; i++) { const a = i * 2.4 + g.rnd(-.2, .2), l = H * g.rnd(.7, 1.1), b = g.rnd(.35, .8), w = o.w || .10; g.set({ l: 'fabric', c: wide(o.c || [.05, .17, .07], g.rnd(.7, 1.5)), r: -.25, u: 3 }); g.push(0, .25, 0, a).surf((u, v) => { const r = b * v * v * .8 + .02, y = l * (v - v * v * .38 * b * 1.6), q = w * sin(PI * min(1, v * .96 + .04)) ** .8; return [(u - .5) * 2 * q, y - abs(u - .5) * q * .5, r]; }, 2, 7, { size: [.2, 1] }).pop(); } }
export function picture(g, x, y, z, ry, w, h, art, o = {}) { g.push(x, y, z, ry); const t = o.t ?? .06; g.set(o.look || brass({ r: .1, m: .75 })); for (const s of [-1, 1]) { g.push(s * (w / 2 + t / 2), 0, .02).box(t, h + t * 2, .045, .014).pop(); g.push(0, s * (h / 2 + t / 2), .02).box(w, t, .045, .014).pop(); } art(g, w, h); g.pop(); }
export const ring = (r, n = 16, y = 0) => Array.from({ length: n + 1 }, (_, i) => [cos(i / n * 2 * PI) * r, y, sin(i / n * 2 * PI) * r]);
export { THREE, Geo, curve, sin, cos, max, min, abs, hypot, PI };
