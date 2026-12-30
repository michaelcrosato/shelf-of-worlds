// More than one sand. The loop crosses seven kinds of ground, each with a colour of its own on the land, on the road and in the dust: orange sand at the stop, the pale dry lake, red clay by the
// trestle, green scrub in the wash, black lava gravel up the hairpins, white gypsum on top of the mesa, and a yellow dune on the way down.
import { onRoad, lake, river, noise, sm, mix, sdf, MESA, STOP, AT, rock, yard, onTrestle, land, tar } from './plan.js';
const { max, min, abs, hypot } = Math;
// colours in light, before the surface's own light and dark: the open ground, a second shade it wanders to, and the road through it
const TONE = {
  basalt: [[.165, .143, .144], [.100, .090, .097], [.47, .385, .355]], gypsum: [[.98, .93, .88], [.78, .70, .63], [1.04, .97, .90]], dune: [[1.06, .715, .385], [.90, .555, .275], [1.04, .78, .50]],
  clay: [[.460, .125, .075], [.300, .078, .052], [.58, .235, .150]], wash: [[.400, .325, .205], [.205, .220, .110], [.62, .49, .35]]
}, NAMES = Object.keys(TONE), DUST = { basalt: [.34, .30, .285], gypsum: [.95, .91, .85], dune: [.95, .70, .38], clay: [.66, .27, .16], wash: [.66, .54, .38] };
const S = { w: [0, 0, 0, 0, 0], name: 'sand', k: 0 };
// how much of each lies at a place (they add up to at most 1; the rest is orange sand), and the name of the most
export function soil(x, z, o = S) {
  const a = noise(x * .034 + 9, z * .034), b = noise(x * .15, z * .15 + 6), n = (a - .5) * 1.5 + (b - .5) * .55, w = o.w; let left = 1; const e = (cx, cz, rx, rz) => hypot((x - cx) / rx, (z - cz) / rz), give = (i, k) => { k = max(0, min(1, k)) * left; w[i] = k; left -= k; };
  const r = river(x, z); give(4, r && x < 118 ? 1 - sm((r.d - 20 + n * 15) / 8) : 0); const m = left > .01 && x < -240 && z < 110 ? sdf(MESA, x, z) : 99; give(1, m < 20 ? 1 - sm((m + 4 + n * 12) / 8) : 0);
  give(0, 1 - sm((e(-192, -26, 78, 74) - 1 + n * .26) / .12)); give(2, 1 - sm((e(-256, 158, 92, 88) - 1 + n * .22) / .10)); give(3, z < -20 && x > -80 ? 1 - sm((e(112, -190, 168, 78) - 1 + n * .22) / .10) : 0);
  let q = 0; for (let i = 1; i < 5; i++) if (w[i] > w[q]) q = i; o.k = w[q]; o.name = w[q] > .5 ? NAMES[q] : 'sand'; o.n = b; return o;
}
// lay the kinds over a colour c. road: 0..1 how much of it is road
export function tone(c, o, road = 0) { for (let i = 0; i < 5; i++) { const k = o.w[i]; if (k < .01) continue; const [A, B, R] = TONE[NAMES[i]], t = sm((o.n - .30) / .4), h = i === 4 ? t : t * .75; for (let e = 0; e < 3; e++) { const g = mix(A[e], B[e], h), v = g + (R[e] * (.88 + .2 * o.n) - g) * road; c[e] += (v - c[e]) * k; } } return c; }
// what wheels throw up at a place
const D = [0, 0, 0]; export function dustAt(x, z, base) { const o = soil(x, z); for (let e = 0; e < 3; e++) { D[e] = base[e]; for (let i = 0; i < 5; i++) D[e] += (DUST[NAMES[i]][e] - D[e]) * o.w[i]; } return D; }
export const KINDS = ['sand', 'hard', 'basalt', 'gypsum', 'dune', 'clay', 'wash', 'gravel', 'track'];
// what lies on the ground at a place, for engine/gfx/floor.js. seen(x, z, q): the height of the ground as it is drawn. earth(x, z, q): its colour
export const lies = (seen, earth) => { const q = {}, o1 = { w: [0, 0, 0, 0, 0], name: '', k: 0, n: 0 }; return (x, z, o) => {
  const r = onRoad(x, z, q), a = r ? abs(r.d) : 99, d = rock(x, z); if (d < .3 || r && onTrestle(r.s) && a < r.w + 1) return; const v = river(x, z); if (v && v.d < -.4) return; o.y = seen(x, z, r); const l = lake(x, z), s = soil(x, z, o1); o.c = earth(x, z, r, s); let kind = l < 1 ? 'hard' : s.name, keep = 1, nook = d < 4 ? 1 - d / 4 : 0;
  if (r && a < r.w + 2.6) { const t = tar(r.s) && a < 3.4; keep = a < r.w - .4 ? (t ? .10 : a < 1.7 && a > .5 ? .30 : .6) : a < r.w + 1.4 ? 1.25 : 1; nook = max(nook, 1 - abs(a - r.w - .5) / 1.2); if (a < r.w - .1 && !t) kind = s.name === 'clay' || s.name === 'basalt' ? s.name : 'track'; else if (t) kind = 'gravel'; }
  if (yard(x, z) > .3) { keep = .35; kind = 'gravel'; } if (max(abs(x - STOP.x) - 42, abs(z - STOP.z) - 15) < 0 && kind === 'sand') { kind = 'gravel'; keep = .5; } if (v && v.d < 2.5) { kind = 'wash'; keep = min(keep, 1); } o.kind = kind; o.keep = keep; o.nook = nook; }; };
void AT; void land;
