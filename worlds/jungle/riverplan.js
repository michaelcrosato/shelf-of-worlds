// The river below the temple: where it runs, how it falls, and the land beside it. It has a ground of its own, far from the first chapter's: x falls as you go down, z wanders.
// The sea at its end lies at 0, the cave at 9.4. Five parts: the green tunnel, the canyon of faces, the rapids, the drowned city, the mouth. s is metres along from the cave under the great fall, q metres to the left of the middle
import { River } from '../../engine/gfx/river.js';
import { fbm, noise, clamp, smooth, lerp } from './plan.js';
const { max, min, abs, hypot, sin, cos, exp } = Math;
export { fbm, noise, clamp, smooth, lerp };
export const PARTS = [
  { id: 'tunnel', name: 'The green tunnel', s0: 0, s1: 222, start: 42, hold: [100, 196] },
  { id: 'canyon', name: 'The canyon of faces', s0: 222, s1: 408, start: 228, hold: [245, 377] },
  { id: 'rapids', name: 'The white water', s0: 408, s1: 592, start: 412, hold: [548, 588] },
  { id: 'city', name: 'The drowned city', s0: 592, s1: 800, start: 598, hold: [624, 783] },
  { id: 'mouth', name: 'The mouth', s0: 800, s1: 965, start: 805, hold: [823, 926] }];
export const partAt = s => { for (let i = 4; i > 0; i--) if (s >= PARTS[i].s0) return i; return 0; };
export const RMAP = { org: [-842, -352], size: [884, 440] };
const LINE = [[34, 3, 6], [0, 0, 6], [-34, 10, 7.4], [-70, 14, 8], [-104, 2, 8.2], [-136, -10, 8.6], [-164, -8, 8.4], [-188, -20, 8.2], [-202, -46, 8.8], [-200, -78, 12.4], [-197, -106, 11.4], [-205, -138, 8.8],
  [-213, -170, 7.8], [-221, -198, 8.6], [-240, -221, 9.2], [-272, -234, 10], [-308, -231, 9.4], [-342, -223, 10], [-376, -231, 12], [-408, -243, 22], [-446, -246, 42], [-490, -238, 54], [-536, -233, 50], [-574, -240, 27],
  [-604, -250, 12], [-636, -248, 11.5], [-668, -237, 12.5], [-700, -232, 19], [-732, -234, 36], [-772, -238, 62], [-834, -240, 96]];
// the gate that has been shut so long, and the stones one has to know about
export const GATE = { s: 396, open: 0 }, HEAD = { s: 297, q: .2, r: 3.7 }, CAVE = 44, DOCK = { s: 928, q: 13 };
const STONES = [[82, -5.4, .9], [119, 5.6, 1.1], [154, -5.8, 1.0], [207, 5.8, 1.1], [HEAD.s, HEAD.q, HEAD.r], [HEAD.s + 5.2, HEAD.q + .6, 2.6], [352, -5.6, 1.2],
  [418, 5.4, 1.2], [425, -5.8, 1.4], [441, 2.6, 1.25], [448, -5.4, 1.3], [466, -2.2, 1.5], [472, 5.8, 1.5], [488, 4.2, 1.3], [495, -5.6, 1.6], [509, -.6, 1.55], [518, 6.2, 1.3], [522, -5.8, 1.2], [539, 3.2, 1.3],
    [544, -4.4, 1.2], [560, 6.6, 1.2]];
export const RUN = new River({
  line: LINE,
  level: [[0, 9.4], [222, 9.05], [391, 8.8], [408, 8.3], [566, 5.8], [592, 5.65], [959, 5.6]],
  pace: [[0, 1.7], [58, 2.1], [178, 2.4], [232, 2.3], [356, 2.2], [391, 1.6], [408, 3.4], [444, 3.9], [525, 4.1], [566, 2.6], [598, 1.4], [628, 1.12], [770, 1.12], [809, 1.7], [901, 1.35], [936, .6], [965, .3]],
  chop: [[0, .16], [80, .10], [222, .10], [391, .06], [410, .5], [525, .75], [571, .45], [603, .08], [628, 0], [785, .02], [819, .10], [924, .14], [965, .22]],
  drops: [{ s: 429, h: 1.5, len: 4.6, q: -.6, w: 4.4 }, { s: 477, h: 1.9, len: 5, q: 1.4, w: 4.2 }, { s: 528, h: 2.2, len: 5.2, q: -.6, w: 4.6 }],
  stones: STONES.map(([s, q, r]) => ({ s, q, r, h: r * .8 }))
});
export const LOW = RUN.base(740), SEA = RUN.base(950);
// how deep it is in the middle, how high and how soon the banks rise: read along s
const T = L => s => { if (s <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (s < L[i][0]) return lerp(L[i - 1][1], L[i][1], smooth(L[i - 1][0], L[i][0], s)); return L.at(-1)[1]; };
export const deepAt = T([[0, 1.7], [222, 1.9], [280, 2.6], [391, 2.4], [412, 1.5], [566, 1.7], [598, 3.2], [638, 6.6], [770, 6.4], [807, 2.4], [901, 2.0], [965, 3.4]]);
const edge = T([[0, .7], [211, .8], [228, 2], [404, 2], [416, 1.2], [586, .8], [628, .25], [796, .2], [965, .12]]), rise = T([[0, 14], [46, 13], [58, 2.4], [200, 3.2], [226, 30], [391, 31], [412, 24], [426, 7.5], [566, 5.5],
  [607, 3.4], [796, 2.0], [842, .5], [965, .35]]), over = T([[0, 4], [46, 4], [60, 15], [200, 13], [226, 3.4], [395, 3.4], [414, 5], [428, 7], [571, 11], [628, 20], [796, 14], [842, 9], [965, 8]]),
  beyond = T([[0, 10], [211, 10], [226, 4], [396, 4], [424, 11], [586, 13], [649, 12], [796, 8], [842, 3.2], [912, 2.2], [965, 1.4]]);
// the land. e: what RUN.near gave for this place, if it is known
const E = {};
export function ground(x, z, e) {
  e ||= RUN.near(x, z, E); const s = e.s, d = abs(e.q) - e.w, y0 = RUN.base(clamp(s, 0, 965)), n = fbm(x * .07 + 40, z * .07 + 90, 3), side = e.q > 0 ? 1 : 0;
  if (d < 0) { const k = clamp(-d / (min(e.w * .8, 9))), D = deepAt(s) * (.82 + .5 * n); let y = y0 + edge(s) * .3 - .12 - (D + edge(s) * .3) * (1 - (1 - k) ** 2.1) ;
    if (s > 592 && s < 800) y -= .9 * (noise(x * .11, z * .11) - .5); return y; }
  const r = rise(s) * (.72 + .55 * n), t = clamp(d / over(s)), far = clamp((d - over(s)) / 46), steep = smooth(8, 20, rise(s));
    let y = y0 + edge(s) * .3 - .12 + edge(s) * smooth(0, 1.6, d) * (.6 + .8 * noise(x * .5, z * .5)) + r * (steep > .5 ? smooth(.05, .62, t) : t ** 1.25) + beyond(s) * far ** 1.2 * (.45 + 1.1 * n);
  // the land ends: a spit on the left with the village before it, open water beyond
  if (s > 912) { const k = smooth(912, 958, s); y = lerp(y, y0 - 2.4, k * (1 - .0 * side)); } return y;
}
// where somebody can walk at the mouth: the boards of the village. Everything else is water to the eye of the feet
export const slopeR = (x, z, e = .8) => { const a = (ground(x + e, z) - ground(x - e, z)) / (2 * e), b = (ground(x, z + e) - ground(x, z - e)) / (2 * e); return [hypot(a, b), a, b]; };
// how much open sky there is over a place, h metres above the ground or water: the canyon is a slot, the tunnel a roof of leaves with holes, the cave black. Gives [towards x, up, towards z, how much]
export function openAt(x, z, h) {
  const e = RUN.near(x, z, E), s = e.s, c = e.q / e.w; if (s < CAVE + 14) { const k = smooth(16, CAVE + 14, s); return [-.30 * k, .20 * k, .02, .03 + .55 * k * k]; }
  const tun = smooth(CAVE + 4, CAVE + 26, s) * (1 - smooth(208, 226, s)), can = smooth(214, 232, s) * (1 - smooth(400, 422, s)); let w = 1, y = .5, ax = 0, az = 0;
    const leaf = .40 + .26 * noise(x * .09 + 3, z * .09) + .12 * abs(c) * 0; w = lerp(w, min(.9, leaf + h * .012), tun); y = lerp(y, .30, tun);
  if (can > 0) { const H = 20, up = clamp(h / H), k = .46 + .50 * up + .08 * (1 - c * c), o = -clamp(c, -1.3, 1.3) * .16 * (1 - up); w = lerp(w, k, can); y = lerp(y, .5 * k, can); ax = e.tz * o * can; az = -e.tx * o * can;
    } return [ax, y, az, w];
}
void hypot; void sin; void cos; void exp; void max;
