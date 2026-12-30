// The roofs underfoot, after the rain: what lies on felt, gravel, boards and concrete near you (engine/gfx/floor.js), puddles that ring and splash and carry a slide, small lanterns somebody has set
// out along the ways people run, and washing that swings when you brush through it.
import { THREE } from '../../engine/world.js';
import { Floor } from '../../engine/gfx/floor.js';
import { ITEMS, ROUNDS, RUN, KERB, KW, STREET, HALF, roofAt } from './plan.js';
import { bulb } from './props.js';
import { UN } from './light.js';
const { abs, min, max, hypot, floor, sin, cos, atan2, random, PI } = Math, fr = v => v - floor(v), KIND = { tar: 'felt', gravel: 'gravel', tile: 'setts', wood: 'boards', concrete: 'concrete' }, TONE = { tar: [.36, .37, .42], gravel: [.40, .39, .40], tile: [.44, .36, .30], wood: [.34, .22, .15], concrete: [.42, .42, .43] };
// the same soft noise the shader uses, so that a puddle you see is a puddle you step in
const h21 = (x, y) => { let a = fr(x * .1031), b = fr(y * .1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); }, vn = (x, y) => { const i = floor(x), j = floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return (h21(i, j) * (1 - f) + h21(i + 1, j) * f) * (1 - g) + (h21(i, j + 1) * (1 - f) + h21(i + 1, j + 1) * f) * g; };
export const puddle = (x, z) => vn(x * .21 + 7, z * .21 + 7) * .62 + vn(x * .63, z * .63) * .26 + vn(x * 2.1, z * 2.1) * .12;

// how far a place is from the side of a thing that stands on the roof (under 0 is beneath it)
const BY = new Map(); for (const q of ITEMS) if (q.roof && q.y !== STREET) { if (!BY.has(q.roof)) BY.set(q.roof, []); BY.get(q.roof).push(q); }
const off = (q, x, z) => { if (!q.w) return hypot(x - q.x, z - q.z) - (q.k === 'tank' ? 1.5 * (q.s || 1) : q.r || .3); const c = cos(q.ry), s = sin(q.ry), u = x - q.x, v = z - q.z; return max(abs(u * c - v * s) - q.w / 2, abs(u * s + v * c) - (q.d || .5) / 2); };
// the unfinished tower has three floors: things lie on the one you are on
const storey = W => { let y = HALF.f[0]; if (W.me) for (const f of HALF.f) if (f < W.me.y + .6) y = f; return y; };
export function level(W) { const y = storey(W); if (W.storey === undefined) W.storey = y; else if (W.storey !== y && !W.two) { W.storey = y; W.floor.again(); } }
export function lay(W) {
  const S = W.space; W.floor = new Floor(W, { kinds: ['felt', 'gravel', 'setts', 'boards', 'concrete'], cell: .5, ragged: .5, dim: 1, low: .75, at: (x, z, o) => {
    const r = roofAt(x, z); if (!r || r.id === 'atr') return; const e = min(x - r.x0, r.x1 - x, z - r.z0, r.z1 - z) - KW; o.y = r.y; if (r.id === 'half') { o.y = storey(W); if (abs(S.floor(x, z, o.y + .3, .1) - o.y) > .05) return; } o.kind = KIND[r.top] || ''; o.c = TONE[r.top]; if (e < .12) { o.keep = 0; return;
      } let n = 1 - e / 1.1; for (const q of BY.get(r.id) || []) { if (abs(q.x - x) > 7 || abs(q.z - z) > 7) continue; const d = off(q, x, z); if (d < .1 && !(q.lo > .3)) { o.keep = 0; return; } n = max(n, (q.lo > .3 ? .7 : 1) - max(d, 0) / 1.0); }
    if (S.floor(x, z, o.y + 2.2, .1) > o.y + .06) o.keep = 0; o.nook = max(0, n); } });
}
// small lanterns by the ways people run: one every few strides, first on this side and then on that, wherever it is dark
export function lanterns(W) {
  const g = W.g, t0 = g.tris, had = [], lit = (x, y, z) => W.lamps.some(l => abs(l.p[1] - y - 1) < 2.6 && hypot(l.p[0] - x, l.p[2] - z) < 4.6 && l.i > 2); let n = 0, side = 1;
  for (const L of [RUN.slice(0, 44), ...ROUNDS.map(r => r.line)]) { let left = 3; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], D = hypot(bx - ax, bz - az), ux = (bx - ax) / D, uz = (bz - az) / D; for (let s = 0; s < D; s += .5) { if ((left -= .5) > 0) continue;
    for (const k of [side, -side]) { const x = ax + ux * s - uz * k * 1.75, z = az + uz * s + ux * k * 1.75, r = roofAt(x, z); if (!r || r.id === 'atr' || min(x - r.x0, r.x1 - x, z - r.z0, r.z1 - z) < 1) continue;
      if ((BY.get(r.id) || []).some(q => off(q, x, z) < .5) || had.some(q => hypot(q[0] - x, q[1] - z) < 6.5) || lit(x, r.y, z)) continue; if (W.space.floor(x, z, r.y + 2.2, .1) > r.y + .06) continue;
      had.push([x, z]); side = -side; left = 8.5; lantern(W, g, x, r.y, z, n++); break; } } } } for (const [x, z] of [[-75.5, -9.5], [-66.5, -2], [-78, 5]]) lantern(W, g, x, 4, z, n++); W.lanterns = n; W.lanternTris = g.tris - t0;
}
const GLOWS = [[1, .60, .26], [1, .70, .38], [1, .52, .20]];
function lantern(W, g, x, y, z, n) {
  const c = GLOWS[n % 3], t = n % 3; g.push(x, y, z, n * 1.3); if (t < 2) { g.set({ l: 'plastic', c: t ? [.10, .22, .24] : [.40, .12, .07], r: -.05 }); g.lathe([[.085, 0], [.095, .02], [.095, .06], [.06, .075]], 7, { keep: 1 }); g.push(0, .21, 0).lathe([[.06, 0], [.10, .03], [.03, .10], [.001, .11]], 7, { keep: 1 }).pop();
    for (const s of [-1, 1]) g.push(s * .062, .07, 0).block(.012, .15, .012).pop(); g.tube([[-.07, .22, 0], [-.05, .36, 0], [.05, .36, 0], [.07, .22, 0]], .006, 3, { keep: 1 }); bulb(g, 0, .14, 0, .045, [2, 1.1, .42], 5); }
  else { g.set({ l: 'plastic', c: [.48, .52, .50], r: -.2 }); g.lathe([[.06, 0], [.065, .03], [.065, .13], [.05, .15], [.055, .17], [.05, .17]], 7, { keep: 1 }); bulb(g, 0, .085, 0, .04, [2, .95, .30], 5); } g.pop(); W.lamps.push({ p: [x, y + .75, z], c, i: 7.5, reach: 8.5 });
}

// ---- puddles that answer: a ring where a foot comes down, a splash at a run, and no friction for anybody who slides across one
const DRIP = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)); UN.uDrip = { value: DRIP }; let at = 0;
export const drip = (W, x, z, k) => { DRIP[at = (at + 1) % 6].set(x, z, W.R.time, k); };
export function splash(W, x, y, z, k) {
  const m = W.me, v = m.speed || 0; if (puddle(x, z) < .53 || abs((roofAt(x, z)?.y ?? 99) - y) > .15) return false; drip(W, x, z, .5 + k); W.sound.play('splash', { k: .16 + .3 * k, x, z }); W.input.rumble(.04, .16 * k, 40);
  for (let i = 0; i < 3 + 7 * k; i++) { const a = random() * 6.3, s = (.5 + random()) * (.6 + 1.5 * k); W.dust.puff(x + cos(a) * .08, y + .04, z + sin(a) * .08, cos(a) * s + sin(m.ry) * v * .25, 1.0 + random() * (1 + 1.7 * k), sin(a) * s + cos(m.ry) * v * .25, { size: .022 + random() * .035, grow: .06, life: .45, fall: 9.8, alpha: .8, c: [.42, .44, .58], wet: 1 }); } return true;
}
// rain rings the puddles round you too
let rain = 0; export function rings(W, dt) { if (!(W.storm > .3) || (rain -= dt) > 0) return; rain = .16; const m = W.me, a = random() * 6.3, r = 1 + random() * 5; drip(W, m.x + cos(a) * r, m.z + sin(a) * r, .35); }
export function wetFeet(W, dt) { const F = W.feet, m = W.me; if (F.mode !== 'slide' || !F.q) return; if (puddle(m.x, m.z) > .52 && m.y > -20) { F.q.v = min(11, F.q.v + dt * 2.6); if ((F.spray = (F.spray || 0) - dt) < 0) { F.spray = .07; splash(W, m.x, m.y, m.z, .8); } } }

// ---- washing that you run through: it swings away from you and comes back
const M = new THREE.Matrix4(), X = new THREE.Matrix4();
export function swing(W, dt) {
  for (const l of W.linen || []) { if (!l.of) continue; const m = W.nearest(l.x, l.z), d = hypot(m.x - l.x, m.z - l.z); if (d < 4 && m.y > l.y - 2.4 && m.y < l.y + .3) { const ux = (l.b[0] - l.a[0]) / l.L, uz = (l.b[1] - l.a[1]) / l.L, s = (m.x - l.x) * ux + (m.z - l.z) * uz, e = (m.x - l.x) * -uz + (m.z - l.z) * ux;
    if (abs(s) < l.L / 2 && abs(e) < .55) { const v = (l.was !== undefined && abs(e - l.was) < 1 ? (e - l.was) / max(dt, .004) : 0); if (abs(v) > .4) { l.v += (max(-7, min(7, v)) * .9 - l.v) * min(1, dt * 14); if (!l.hush) { l.hush = 1; W.sound.play('whoosh', { k: .22, x: l.x, z: l.z }); } } } l.was = e; } else { l.was = undefined;
    if (d > 3) l.hush = 0; }
    if (l.v === 0 && l.t === 0) continue; l.v += (-l.t * 21 - l.v * 1.7) * dt; l.t = max(-1.25, min(1.25, l.t + l.v * dt)); if (abs(l.v) < .01 && abs(l.t) < .003) l.v = l.t = 0; M.makeRotationY(-atan2(l.b[1] - l.a[1], l.b[0] - l.a[0])).multiply(X.makeRotationX(-l.t)); M.setPosition(l.x, l.y, l.z); l.of.setMatrixAt(l.i, M); l.of.instanceMatrix.needsUpdate = true; }
}
void KERB;
