// Everything that stands about: suits, the rover, dishes, wings, landers, the old probe, the drill, the little robot. Shapes only; what they do is in jobs.js.
import { heatMore } from './more.js';
import { THREE } from '../../engine/world.js';
import { Geo, curve } from '../../engine/gfx/geo.js';
import { letters } from '../../engine/kit/build.js';
import { WHITE, GREY, DARK, AMBER, STEEL, WOOD } from './base.js';
import * as P from './plan.js';
const { sin, cos, max, min, abs, hypot, PI, atan2 } = Math, { land, height } = P, FOIL = { l: 'foil', c: [1.15, .66, .22], u: .6 }, SILV = { l: 'foil', c: [.78, .80, .84], u: .6 }, GLASSY = { l: 'plastic', c: [.02, .03, .045], r: -.38 };
const both = { light: 'both' };
// a small jointed thing: its own group, one mesh to a material
const part = (W, g, parent, o = {}) => W.add(g, { ...both, actor: true, parent, ...o });

// ---- suits: a helmet with a gold visor on the head, a pack and a chest box on the back and front
export function suits(W) {
  const C = W.crowd, h = new Geo(1), y = .150; h.set({ l: 'plastic', c: [.88, .88, .86], r: -.12 }); h.push(0, y, -.012); h.surf((u, v) => { const a = (u - .5) * 2 * PI, e = mix(-.95, 1.5708, v), f = max(0, cos(a)) ** 1.5 * (e > -.55 && e < .80 ? 1 : 0), r = .182 - .012 * f;
    return [sin(a) * cos(e) * r, sin(e) * r * 1.02, -cos(a) * cos(e) * r * -1.04]; }, 30, 18, { both: false, wrap: true, size: [1, .6] });
  h.set({ l: 'plastic', c: [1.45, .84, .24], m: 1, r: -.36 }); h.surf((u, v) => { const a = (u - .5) * 2.5, e = -.48 + v * 1.18, r = .187; return [sin(a) * cos(e) * r, sin(e) * r, cos(a) * cos(e) * r * 1.05]; }, 20, 12, { both: false, size: [1, 1] }); h.set({ l: 'plastic', c: [.30, .31, .33], r: .05 });
    const rim = Array.from({ length: 33 }, (_, i) => { const t = i / 32 * 2 * PI, a = 1.27 * sq(cos(t), .5), e = .11 + .61 * sq(sin(t), .5), r = .190; return [sin(a) * cos(e) * r, sin(e) * r, cos(a) * cos(e) * r * 1.05]; }); h.tube(rim, .0095, 6, { keep: 1 });
  h.set({ l: 'plastic', c: [.95, .40, .05], r: .05 }); h.surf((u, v) => { const e = .82 + v * 2.0, x = (u - .5) * .055, r = .1875; return [x, sin(e) * r, cos(e) * r * 1.04]; }, 2, 14, { both: false, size: [.1, .4] }); h.set(GREY);
    for (const s of [-1, 1]) { h.push(s * .182, .02, -.01, 0, 0, PI / 2).lathe([[.045, -.018], [.045, .014], [.03, .022], [.001, .022]], 14).pop(); h.push(s * .150, .125, .055, s * .2).box(.045, .04, .07, .01).pop(); } h.set({ l: 'plastic', c: [1, .95, .82], g: 1.2 });
    for (const s of [-1, 1]) h.push(s * .157, .125, .092, s * .2).box(.034, .028, .006, .004).pop(); h.set(STEEL); h.push(0, -.150, 0).lathe([[.128, -.022], [.146, -.014], [.146, .012], [.130, .024]], 22, { keep: 1 }).pop(); h.pop();
  C.thing('helmet', h.geometry(), W.mat({ ...both, bump: .3 }), 6); const b = new Geo(2), box = (x, y2, z, w, H, d, c, bv = .03) => { b.set(c); b.push(x, y2, z).box(w, H, d, bv).pop(); }, w = { l: 'plastic', c: [.84, .84, .82], r: .1 }; box(0, .03, -.245, .40, .56, .17, w, .05);
    box(0, .36, -.235, .34, .13, .14, { ...w, c: [.90, .39, .055] }, .03); box(0, -.20, -.345, .30, .16, .05, GREY, .015); box(0, .06, .185, .25, .17, .09, w, .02); box(0, .07, .233, .20, .10, .012, DARK, .003);
  b.set({ l: 'plastic', c: [.25, .9, 1], g: 1.6 }); b.push(-.05, .085, .241).box(.06, .03, .004, .001).pop(); b.set({ l: 'plastic', c: [1, .5, .1], g: 1.8 }); b.push(.05, .085, .241).box(.03, .03, .004, .001).pop(); b.set({ l: 'rubber', c: [.30, .31, .33], u: 2 });
    for (const s of [-1, 1]) b.tube(curve([[s * .12, .22, -.20], [s * .235, .20, -.08], [s * .20, .12, .12], [s * .11, .07, .19]], 14), .018, 7, { keep: 1 }); b.set(STEEL); for (const s of [-1, 1]) { b.push(s * .13, -.27, -.25).lathe([[.028, .02], [.034, -.03], [.045, -.075]], 10, { keep: 1 }).pop();
    } b.tube([[.15, .42, -.24], [.17, .74, -.25]], .005, 4, { keep: 1 }); C.thing('pack', b.geometry(), W.mat({ ...both, bump: .4 }), 6);
}
const mix = (a, b, t) => a + (b - a) * t, sq = (v, n) => Math.sign(v) * abs(v) ** n;
export const SUIT = { body: 'parka', legs: 'pants', shoe: 'boot', gloves: true, print: 'suit', bag: '', shoec: [.20, .20, .21] }, WHITES = { top: [.80, .80, .775], pants: [.76, .76, .735], accent: [.56, .57, .58] };
export function wearSuit(p, on = true) { p.items = p.items.filter(i => i.thing !== 'helmet' && i.thing !== 'pack'); p.helmet = { thing: 'helmet', bone: 'head', at: [0, 0, 0], size: 1 / 1.05, off: !on }; p.pack = { thing: 'pack', bone: 'chest', at: [0, 0, 0], off: !on }; p.items.push(p.helmet, p.pack); }

// ---- the rover: six soft wheels of woven wire, two seats, a rack behind
export const RV = { r: .43, w: .34, axles: [1.42, 0, -1.42], x: 1.02 };
export function roverGeo() {
  const g = new Geo(7), T = (P2, r, c = GREY) => { g.set(c); g.tube(P2, r, 7, { keep: 1 }); }; for (const s of [-1, 1]) { T(curve([[s * .62, -.02, -1.75], [s * .66, -.04, -.6], [s * .66, -.04, .7], [s * .52, .02, 1.7]], 20), .055, WHITE);
    T(curve([[s * .56, .02, .55], [s * .58, .78, .42], [s * .52, 1.20, -.42], [s * .55, .82, -.72], [s * .58, .02, -.80]], 24), .038, AMBER); } for (const z of [-1.7, -.72, .55, 1.62]) T([[-.6, -.02, z], [.6, -.02, z]], .045, WHITE); T([[-.51, 1.20, -.42], [.51, 1.20, -.42]], .038, AMBER); T([[-.58, .80, .42], [.58, .80, .42]], .030, AMBER);
  g.set({ l: 'hull', c: [.34, .35, .37], u: .8 }); g.push(0, .015, -.05).box(1.2, .05, 3.1, .015).pop(); // nose, dash, lamps
  g.set(WHITE); g.loft([[-.60, .10, 1.05], [-.52, .10, 1.72]].map(([x, y, z], i) => { const w = -x, h = i ? .24 : .52; return [[w, y - .1, z], [w, y + h * .7, z], [w * .75, y + h, z], [-w * .75, y + h, z], [-w, y + h * .7, z], [-w, y - .1, z]]; }), {}); g.set({ ...AMBER });
    g.push(0, .39, 1.44, 0, .40).box(.34, .02, .70, .005).pop(); g.set(DARK); g.push(0, .66, .92, 0, -.5).box(.86, .22, .06, .02).pop(); g.set({ l: 'plastic', c: [.25, .9, 1], g: 1.8 }); g.push(-.18, .67, .885, PI, .5).box(.30, .12, .004, .001).pop(); g.set({ l: 'plastic', c: [1, .55, .12], g: 1.8 }); g.push(.2, .67, .885, PI, .5).box(.12, .05, .004, .001).pop();
  g.set(DARK); g.push(-.30, .60, .66, 0, -1.0).push(0, 0, 0).lathe([[.13, -.012], [.155, 0], [.13, .012]], 16, { keep: 1 }).pop().pop(); T([[-.30, .60, .66], [-.30, .52, .84]], .02, GREY); // seats
  for (const x of [-.30, .30]) { g.set({ l: 'fabric', c: [.16, .17, .19], u: 2 }); g.push(x, .20, -.06).box(.46, .13, .50, .05).pop(); g.push(x, .54, -.34, 0, -.16).box(.44, .62, .12, .05).pop(); g.set({ l: 'fabric', c: [.80, .33, .05], u: 2 }); g.push(x, .60, -.27, 0, -.16).box(.10, .50, .012, .004).pop(); g.set(GREY); g.push(x, .09, -.06).box(.3, .12, .4, .01).pop(); }
  // mudguards over every wheel
  g.set({ ...AMBER, c: [.88, .37, .05] }); for (const s of [-1, 1]) for (const z of RV.axles) g.surf((u, v) => { const a = -.25 + u * 2.35, r = .56; return [s * (RV.x + (v - .5) * .40), -.33 + sin(a) * r, z + cos(a) * r * (s > 0 ? 1 : 1)]; }, 12, 1, { size: [1.2, .4], thick: .015 }); g.set(GREY);
    for (const s of [-1, 1]) for (const z of RV.axles) g.tube([[s * .62, -.02, z], [s * .74, .16, z], [s * RV.x, .20, z]], .025, 5, { keep: 1 });
  // rack behind with rails and straps; three cradles for fuel cells
  g.set(STEEL); g.push(0, .10, -1.28).box(1.22, .035, .98, .01).pop(); for (const [x, z] of [[-.58, -.84], [.58, -.84], [-.58, -1.74], [.58, -1.74]]) g.tube([[x, .1, z], [x, .40, z]], .018, 5, { keep: 1 }); g.tube([[-.58, .40, -.84], [-.58, .40, -1.74], [.58, .40, -1.74], [.58, .40, -.84]], .018, 5, { keep: 1 });
    g.set({ l: 'rubber', c: [.10, .10, .11] }); for (const x of [-.36, 0, .36]) g.push(x, .13, -1.28).box(.27, .04, .5, .01).pop();
  // lamps on a bar, a small dish, a whip with a pennant
  g.set(DARK); for (const x of [-.40, -.14, .14, .40]) g.push(x, .30, 1.76, 0, PI / 2).lathe([[.001, -.07], [.055, -.06], [.075, .03], [.068, .035]], 12, { keep: 1 }).pop(); T([[-.5, .30, 1.70], [.5, .30, 1.70]], .02, GREY); T([[.50, 1.20, -.42], [.50, 1.55, -.42]], .014, STEEL);
    g.set({ l: 'plastic', c: [.86, .86, .84], r: .05 }); g.push(.50, 1.62, -.36, 2.6, -.75).lathe([[.001, 0], [.12, .012], [.22, .05], [.27, .09], [.262, .092], [.21, .06], [.001, .012]], 20, { keep: 1 }).pop(); T([[-.56, .8, -.74], [-.60, 2.35, -.90]], .007, STEEL); g.set({ ...AMBER, l: 'fabric' });
    g.surf((u, v) => [-.60 - .0 * u, 2.33 - v * .20 * (1 - u) - .10 * u, -.90 - u * .42 + .02 * sin(u * 9)], 8, 2, { size: [.4, .2], thick: .004 });
  g.set({ l: 'plastic', c: [1, .08, .03], g: 2.4 }); for (const x of [-.44, .44]) g.push(x, .24, -1.77).box(.12, .05, .02, .005).pop(); return g;
}
export function wheelGeo() { const g = new Geo(3), { r, w } = RV, n = 26; g.push(0, 0, 0, 0, 0, -PI / 2); g.set({ ...GREY, c: [.42, .43, .45] }); g.lathe([[.001, -.07], [.13, -.08], [.17, -.05], [.17, .05], [.13, .08], [.001, .07]], 14); g.pop(); g.set({ ...STEEL, c: [.50, .51, .53], m: .6 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; for (const s of [-1, 1]) g.tube([[s * .05, sin(a) * .15, cos(a) * .15], [s * .10, sin(a + .22) * r * .62, cos(a + .22) * r * .62], [s * w * .36, sin(a + .1) * r * .93, cos(a + .1) * r * .93]], .014, 4, { keep: 1 }); }
  g.set({ l: 'fabric', c: [.36, .36, .37], u: 3, m: .2 }); g.surf((u, v) => { const a = -u * 2 * PI, x = (v - .5) * 2, q = r * (1 - .10 * x * x * x * x - .02 * x * x); return [x * w * .5, sin(a) * q, cos(a) * q]; }, n, 6, { size: [2.7, .4], thick: .03 }); g.set({ ...STEEL, c: [.66, .66, .67], m: .5 });
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; for (const s of [-1, 1]) g.push(s * w * .22, sin(a) * (r + .004), cos(a) * (r + .004), 0, -a, 0).push(0, 0, 0, s * .5).box(w * .42, .035, .016, .004).pop().pop(); } return g; }
export class Rover {
  constructor(W) {
    this.W = W; const R = W.R; this.body = W.group(); this.mesh = part(W, roverGeo(), this.body, { bump: .5, cast: true }); this.wheels = new THREE.InstancedMesh(wheelGeo().geometry(), W.mat({ ...both, bump: .6 }), 6); this.wheels.frustumCulled = false; R.add(this.wheels, { actor: true, cast: true });
      this.m = new THREE.Matrix4(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
    const l = new Geo(4); l.set({ l: 'plastic', c: [1, .94, .82], g: 12 }); for (const x of [-.40, -.14, .14, .40]) l.push(x, .30, 1.798).lathe([[.001, 0], [.001, 0]], 3).box(.10, .10, .006, .003).pop(); this.lamps = part(W, l, this.body, { lamp: 'rover', cast: false });
  }
  place(c) { const M = this.body.matrixWorld, H = i => c.w[i].hang ?? .3; for (let i = 0; i < 6; i++) { const s = i & 1 ? 1 : -1, a = i >> 1, h = a === 0 ? H(i) : a === 2 ? H(i - 2) : (H(i & 1) + H((i & 1) + 2)) / 2; this.e.set((a === 2 ? c.w[i - 2].roll : c.w[i & 1].roll) || 0, a === 0 ? c.w[i].turn : 0, 0);
    this.q.setFromEuler(this.e); this.m.compose(this.v.set(s * RV.x, -h, RV.axles[a]), this.q, this.one); this.m.premultiply(M).toArray(this.wheels.instanceMatrix.array, i * 16); } this.wheels.instanceMatrix.needsUpdate = true; }
}
// one fuel cell: a striped drum with a handle and a window that shows it is charged
export function cellGeo() { const g = new Geo(2); g.set({ l: 'plastic', c: [.88, .88, .86], r: 0 }); g.lathe([[.0001, 0], [.13, 0], [.145, .015], [.145, .40], [.13, .42], [.0001, .42]], 18); g.set(AMBER); for (const y of [.05, .33]) g.push(0, y, 0).lathe([[.1455, 0], [.150, .005], [.150, .035], [.1455, .04]], 18).pop();
  g.set(STEEL); g.tube([[-.08, .42, 0], [-.07, .50, 0], [.07, .50, 0], [.08, .42, 0]], .013, 6, { keep: 1 }); g.set({ l: 'plastic', c: [.25, .9, 1], g: 2.6 }); for (const a of [0, PI]) g.push(sin(a) * .146, .20, cos(a) * .146, a).box(.07, .14, .006, .002).pop(); return g; }

// ---- a dish that turns: a bowl with ribs, three legs to its horn, a yoke. Its bowl looks along +z
export function dishGeo(R, det = 1) { const g = new Geo(6), n = det ? 36 : 20, d = R * .24, pr = r => d * (r / R) ** 2; g.set({ l: 'hull', c: [.84, .84, .82], u: .5 }); g.push(0, 0, 0, 0, PI / 2); const L = Array.from({ length: det ? 7 : 4 }, (_, i) => i / (det ? 6 : 3) * R).map((r, i) => [max(r, .001), pr(r) - i * 0]);
  g.lathe(L.slice().reverse(), n, { keep: 1 }); g.set({ l: 'plastic', c: [.60, .61, .62], r: .1 }); g.lathe(L.map(([r, y]) => [r, y - R * .022]), n, { keep: 1 }); g.set(GREY); g.lathe([[R, d - R * .025], [R * 1.015, d - R * .01], [R, d + .01]], n, { keep: 1 });
  if (det) { for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; g.tube(L.filter((_, q) => q > 0).map(([r, y]) => [cos(a) * r, y - R * .045, sin(a) * r]), R * .012, 4, { keep: 1 }); } g.lathe([[R * .55, pr(R * .55) - R * .06], [R * .58, pr(R * .58) - R * .05]], n, { keep: 1 });
    } for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + .5; g.tube([[cos(a) * R * .72, pr(R * .72), sin(a) * R * .72], [0, R * .70, 0]], R * .010, 4, { keep: 1 }); } g.set(AMBER); g.push(0, R * .62, 0).lathe([[R * .035, 0], [R * .065, .02], [R * .065, R * .10], [.001, R * .13]], 12, { keep: 1 }).pop(); g.pop(); g.set(GREY);
    g.push(0, 0, -R * .10).box(R * .22, R * .22, R * .20, .02).pop(); return g; }

// ---- landers: legs with round feet, foil round the tanks, a cabin on top
const leg = (g, a, r0, y0, r1, k = 1) => { const c = cos(a), s = sin(a); g.set(STEEL); g.tube([[c * r0, y0, s * r0], [c * r1, .16 * k, s * r1]], .065 * k, 7, { keep: 1 });
  for (const q of [-.32, .32]) g.tube([[cos(a + q) * r0 * 1.02, y0 * .55, sin(a + q) * r0 * 1.02], [mix(c * r0, c * r1, .72), mix(y0, .16, .72), mix(s * r0, s * r1, .72)]], .032 * k, 5, { keep: 1 }); g.set(FOIL);
  g.tube([[c * r0, y0, s * r0], [mix(c * r0, c * r1, .45), mix(y0, .16, .45), mix(s * r0, s * r1, .45)]], .095 * k, 7, { keep: 1 }); g.set({ ...GREY, c: [.5, .5, .5] }); g.push(c * r1, 0, s * r1).lathe([[.001, .02], [.40 * k, .02], [.46 * k, .10], [.40 * k, .09], [.10 * k, .13], [.001, .17]], 16, { keep: 1 }).pop(); };
export function landerGeo() {
  const g = new Geo(11), oct = (r, y, o = 0) => Array.from({ length: 8 }, (_, i) => { const a = -(i + .5) / 8 * 2 * PI + o; return [cos(a) * r, y, sin(a) * r]; }); for (let i = 0; i < 4; i++) leg(g, PI / 4 + i * PI / 2, 1.75, 1.75, 3.25); g.set(FOIL);
    g.loft([oct(1.70, .95), oct(1.92, 1.08), oct(1.92, 1.98), oct(1.70, 2.12)], { size: [12, 1.2] }); g.set({ l: 'hull', c: [.46, .47, .49], u: .6 }); g.push(0, 2.12, 0).lathe([[2.05, 0], [2.05, .07], [.001, .07]], 8, { keep: 1 }).pop();
  g.set(DARK); g.push(0, .30, 0).lathe([[.62, 0], [.50, .25], [.28, .55], [.20, .70]], 20, { keep: 1 }).pop(); g.set(SILV); for (let i = 0; i < 4; i++) { const a = i * PI / 2; g.push(cos(a) * 1.55, 1.52, sin(a) * 1.55).sphere(.52, 14, 10).pop(); }
  // the cabin, with a round nose and two slanted windows; the ladder side is +z
  g.push(0, 2.19, -.35); g.set(WHITE); g.loft([[1.18, 0], [1.28, .25], [1.28, 1.25], [.95, 1.75], [.5, 1.95]].map(([r, y]) => Array.from({ length: 12 }, (_, i) => { const a = -i / 12 * 2 * PI; return [cos(a) * r, y, sin(a) * r * .95]; })), { size: [7, 2] }); g.set({ ...AMBER });
    g.push(0, .25, 0).lathe([[1.30, 0], [1.31, .10], [1.30, .12]], 24, { keep: 1 }).pop(); g.set(GLASSY); for (const s of [-1, 1]) g.push(s * .48, 1.08, 1.13, s * .35, -.30).box(.52, .46, .05, .02).pop(); g.set(GREY); g.push(0, .55, 1.22).box(.80, .95, .06, .03).pop(); g.set(SILV); g.push(-1.25, .7, -.2).sphere(.42, 12, 8).pop();
    g.push(1.25, .7, -.2).sphere(.42, 12, 8).pop(); g.set(STEEL); g.push(.5, 1.75, -.4).lathe([[.05, 0], [.04, .5]], 8).pop(); g.push(.5, 2.3, -.4, .4, -.6).lathe([[.001, 0], [.22, .03], [.40, .12], [.39, .13], [.2, .05], [.001, .02]], 18, { keep: 1 }).pop(); g.tube([[-.4, 1.8, -.3], [-.55, 3.1, -.4]], .012, 4, { keep: 1 }); g.pop();
  // porch, rails, ladder down to the dust, and a bell on a bracket
  g.set({ l: 'hull', c: [.50, .51, .53], u: 1 }); g.push(0, 2.16, 1.75).box(1.5, .07, 1.3, .02).pop(); g.set(STEEL); for (const s of [-.70, .70]) { g.tube([[s, 2.18, 1.2], [s, 3.05, 1.2], [s, 3.05, 2.32], [s, 2.18, 2.32]], .022, 6, { keep: 1 }); g.tube([[s * .52, 2.2, 2.42], [s * .52, .15, 3.05]], .026, 6, { keep: 1 });
    } for (let i = 0; i < 8; i++) { const t = i / 7.4; g.tube([[-.36, mix(2.1, .25, t), mix(2.45, 3.02, t)], [.36, mix(2.1, .25, t), mix(2.45, 3.02, t)]], .018, 5, { keep: 1 }); } letters(g, 'TERN 2', 0, 1.52, 1.80, .34, { ...DARK }, { r: .028 }); return g;
}
export function bellGeo() { const g = new Geo(5); g.set({ l: 'plastic', c: [1.0, .66, .22], m: 1, r: -.2 }); g.lathe([[.115, -.17], [.10, -.13], [.075, -.06], [.055, -.02], [.02, 0], [.001, .004]], 18, { keep: 1 }); g.lathe([[.105, -.168], [.085, -.10], [.05, -.03]], 18, { keep: 1 }); g.set(STEEL);
  g.tube([[0, -.03, 0], [0, -.16, 0]], .008, 4, { keep: 1 }); g.push(0, -.175, 0).sphere(.022, 8, 6).pop(); return g; }
// the crew's ship: bigger, whiter, with a ring of round windows
export function shuttleGeo() {
  const g = new Geo(13), e = new Geo(14); for (let i = 0; i < 4; i++) leg(g, PI / 4 + i * PI / 2, 2.3, 2.5, 4.4, 1.3); g.set({ ...WHITE, c: [.86, .86, .845] }); g.push(0, 1.7, 0).lathe([[1.5, 0], [2.35, .25], [2.55, .9], [2.55, 2.6], [2.35, 3.7], [1.85, 4.8], [1.05, 5.55], [.001, 5.8]], 30, { keep: 1 }).pop();
    g.set({ ...AMBER }); g.push(0, 2.75, 0).lathe([[2.56, 0], [2.585, .04], [2.585, .34], [2.56, .38]], 30, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [.05, .28, .34], r: .05 }); g.push(0, 5.95, 0).lathe([[2.12, 0], [2.08, .12]], 30, { keep: 1 }).pop(); g.set(FOIL); g.push(0, 1.35, 0).lathe([[1.3, 0], [1.6, .4]], 24, { keep: 1 }).pop();
  g.set(DARK); for (const [x, z] of [[.75, .75], [-.75, .75], [.75, -.75], [-.75, -.75]]) g.push(x, .72, z).lathe([[.52, 0], [.42, .3], [.24, .7], [.16, .95]], 18, { keep: 1 }).pop(); g.set(GREY); g.push(0, 3.1, 2.50).box(1.15, 2.0, .16, .05).pop(); g.set({ l: 'hull', c: [.45, .46, .48], u: 1 });
    g.push(0, 1.98, 3.05).box(1.5, .08, 1.2, .02).pop(); g.set(STEEL); for (const s of [-.45, .45]) g.tube([[s, 2.0, 3.6], [s, .1, 4.5]], .035, 6, { keep: 1 }); for (let i = 0; i < 8; i++) { const t = i / 7.4; g.tube([[-.45, mix(1.95, .2, t), mix(3.62, 4.46, t)], [.45, mix(1.95, .2, t), mix(3.62, 4.46, t)]], .02, 5, { keep: 1 });
    } for (const s of [-1, 1]) { g.tube([[s * 2.6, 4.2, 0], [s * 3.4, 4.35, 0]], .06, 6, { keep: 1 }); g.set(WHITE); g.push(s * 3.5, 4.35, 0).box(.34, .34, .8, .08).pop(); g.set(STEEL); }
  e.set({ l: 'plastic', c: [1, .62, .26], g: 2.6 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI + .26; if (abs(sin(a / 2 + PI / 4)) > .96) continue; g.set(GREY); g.push(cos(a) * 2.50, 4.55, sin(a) * 2.50, PI / 2 - a, PI / 2).lathe([[.20, -.02], [.27, .02], [.27, .06], [.20, .08]], 14, { keep: 1 }).pop();
    e.push(cos(a) * 2.52, 4.55, sin(a) * 2.52, PI / 2 - a, PI / 2).lathe([[.21, .02], [.001, .03]], 14, { keep: 1 }).pop(); } e.set({ l: 'plastic', c: [.95, .96, 1], g: 12 }); for (const a of [.6, 2.2, 3.7, 5.3]) e.push(cos(a) * 2.2, 1.86, sin(a) * 2.2).sphere(.10, 8, 6).pop(); return [g, e];
}
// ---- the first thing that ever landed here: a round body on petals, half swallowed by dust
export function probeGeo() { const g = new Geo(17), OLD = { l: 'hull', c: [.50, .42, .33], u: .8, r: .2 }; g.push(0, .35, 0, .3, .22, -.16); g.set(OLD); g.push(0, .55, 0).sphere(.72, 22, 14, .92).pop(); g.set({ ...STEEL, c: [.46, .40, .32], m: .5, r: .2 });
  g.push(0, .55, 0).lathe([[.72, -.05], [.79, -.03], [.79, .03], [.72, .05]], 24, { keep: 1 }).pop(); for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI + .4; g.set({ ...OLD, c: [.56, .47, .36] }); g.push(cos(a) * .62, .22, sin(a) * .62, -a + PI / 2, .22 + .08 * sin(i * 2.2));
  g.surf((u, v) => { const w = .52 * sin(PI * (.18 + .72 * v)) ** .7; return [(u - .5) * 2 * w, .16 * (1 - (2 * u - 1) ** 2) * (1 - v), v * 1.35]; }, 8, 8, { size: [1, 1.4], thick: .02 }); g.pop(); }
  g.set({ ...STEEL, c: [.55, .50, .42], m: .6, r: .15 }); for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI + 1.2; g.tube(curve([[cos(a) * .2, 1.12, sin(a) * .2], [cos(a) * .7, 1.75, sin(a) * .7], [cos(a) * 1.25, 1.95 - i * .18, sin(a) * 1.25]], 10), .013, 5, { keep: 1 }); } g.push(0, 1.18, 0).cyl(.16, .12, .24, 12).pop();
    g.set({ l: 'plastic', c: [.02, .02, .025], r: -.3 }); g.push(.30, .74, .58).sphere(.10, 10, 7).pop(); g.pop(); return g; }

// ---- set everything down. Moving parts are groups kept on W
export function* furnish(W) {
  const S = W.space, g = new Geo(51), em = n => (W.extraGlow ||= {})[n] ||= new Geo(52); const put = (x, z, ry = 0, dy = 0) => g.push(x, height(x, z) + dy, z, ry);
  // the big dish on its tower
  { const { x, z } = P.DISH, y = height(x, z); g.push(x, y, z); g.set({ l: 'concrete', c: [.36, .36, .36], u: .3 }); g.lathe([[2.3, -.4], [2.2, .28], [1.9, .36], [.001, .36]], 8, { keep: 1 }); g.set(WHITE); g.lathe([[1.5, .36], [1.15, 1.2], [.85, 4.6], [1.0, 5.0], [1.0, 5.25], [.001, 5.25]], 16, { keep: 1 }); g.set(AMBER);
    g.push(0, 4.5, 0).lathe([[.87, 0], [.92, .03], [.92, .24], [.88, .27]], 18).pop(); g.set(GREY); g.push(1.0, 1.3, .8, .7).box(.7, 1.5, .4, .04).pop(); g.pop(); S.post(x, z, 1.7, { y0: -2, y1: y + 6 }); const a = W.dish = W.group(); a.position.set(x, y + 5.25, z); const yk = new Geo(5); yk.set(GREY); yk.cyl(.75, .75, .3, 16);
    for (const s of [-1, 1]) yk.push(s * .85, .85, 0).box(.24, 1.5, .7, .06).pop(); part(W, yk, a, { cast: true }); const b = W.dishBowl = W.group(a); b.position.set(0, 1.25, 0); part(W, dishGeo(4.2), b, { cast: true, bump: .5, side: THREE.DoubleSide }); W.dishAim = [2.3, -.22]; } yield;
  // three solar wings on posts, a box of cranks, and a column of lamps that shows how much light they catch
  W.wings = [-1, 0, 1].map(i => { const x = P.SOLAR.x + i * 1.6 - 1, z = P.SOLAR.z + i * 8.6 - 1, y = height(x, z); g.push(x, y, z); g.set({ l: 'concrete', c: [.36, .36, .36], u: .4 }); g.lathe([[.62, -.3], [.60, .16], [.001, .18]], 10, { keep: 1 }); g.set(STEEL); g.lathe([[.11, .1], [.09, 3.0]], 10); g.pop();
    S.post(x, z, .5, { y0: -1, y1: y + 3 }); const a = W.group(), b = W.group(a); a.position.set(x, y + 3.05, z); const q = new Geo(9); q.set(GREY); q.push(0, 0, 0).box(7.4, .14, .14, .02).pop(); for (let k = -3; k <= 3; k++) q.push(k * 1.15, 0, .02).box(.05, 3.3, .05, .01).pop(); q.set({ ...STEEL, c: [.70, .70, .72] });
    for (const s of [-1.66, 1.66]) q.push(0, s, .05).box(7.5, .07, .07, .015).pop(); for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) { q.set({ l: 'tile', c: [.020 + .008 * ((k + j) % 2), .035, .13 + .03 * ((k * 3 + j) % 3)], r: -.12, m: .35, u: .42 });
    q.push((k - 2.5) * 1.22, (j - 1) * 1.08, .075).box(1.17, 1.03, .03, .008).pop(); } part(W, q, b, { cast: true, bump: .4 }); /* half turned away: a lamp or two is lit already, so that every push shows at once whether it was the right way */ a.rotation.y = -2.45 + i * .10; b.rotation.x = .15; return { a, b, x, y, z }; });
  { const x = P.SOLAR.x + 6.2, z = P.SOLAR.z + 2.4, y = height(x, z); W.crank = { x, z, y, ry: -2.0 }; g.push(x, y, z, -2.0); g.set(WHITE); g.push(0, .52, 0).box(.9, 1.05, .45, .05).pop(); g.set(DARK); g.push(0, .98, .12, 0, -.5).box(.74, .06, .34, .02).pop(); g.set(STEEL); g.push(.40, 1.75, -.1).box(.12, 2.4, .10, .02).pop();
    g.pop(); S.box(x, z, .95, .5, { ry: -2.0, y0: -1, y1: y + 1.2, cam: false }); W.bars = Array.from({ length: 8 }, (_, i) => { const b = new Geo(3); b.set({ l: 'plastic', c: i < 5 ? [1, .50, .10] : [.20, 1, .42], g: 2.6 }); b.box(.16, .19, .12, .02); const q = W.group();
    q.position.set(x + .40 * cos(-2) - .1 * sin(-2) * 1, y + .85 + i * .26, z - .40 * sin(-2) - .1 * cos(-2)); q.rotation.y = -2; const m = part(W, b, q, { lamp: 'bar' + i, cast: false }); void m; return q; }); const wh = new Geo(4); wh.set(AMBER); wh.push(0, 0, 0, 0, PI / 2);
    wh.lathe([[.19, -.015], [.215, 0], [.19, .015]], 20, { keep: 1 }); wh.pop(); wh.set(STEEL); for (let i = 0; i < 3; i++) { const a = i * 2.09; wh.tube([[0, 0, 0], [cos(a) * .19, sin(a) * .19, 0]], .012, 5, { keep: 1 }); } W.wheel = W.group(); W.wheel.position.set(x + sin(-2) * .30, y + 1.12, z + cos(-2) * .30);
    W.wheel.rotation.set(-.4, -2, 0, 'YXZ'); part(W, wh, W.wheel, { cast: true }); } yield;
  // the pad: a round slab with a painted ring, lamps round its edge
  { const { x, z, r } = P.PAD, y = height(x, z), n = 48; g.push(x, y, z); g.set({ l: 'concrete', c: [.40, .40, .395], u: .22 }); g.lathe([[r + .5, -.35], [r, .10], [r - .15, .13], [r * .5, .135], [.001, .135]], n, { keep: 1 }); g.set({ ...AMBER, u: .5 });
    g.push(0, .142, 0).lathe([[r * .80, 0], [r * .74, .001]], n, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [.78, .78, .76] }); for (const a of [0, 1, 2, 3]) g.push(0, .146, 0, a * PI / 2).patch([-.35, 0, 4.6], [.7, 0, 0], [0, 0, -2.4]).pop(); g.pop();
    S.deck(x, z, r * 2, r * 2, (X, Z) => hypot(X - x, Z - z) < r ? y + .13 : -99, { kind: 'stone' }); const e = em('pad'); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI + .13, X = x + cos(a) * (r + .1), Z = z + sin(a) * (r + .1); g.set(GREY); g.push(X, y - .05, Z).cyl(.13, .10, .26, 10).pop();
    e.set({ l: 'plastic', c: i % 3 ? [.16, .66, 1] : [1, .42, .08], g: 4 }); e.push(X, y + .25, Z).sphere(.095, 8, 6).pop(); } }
  // the lander, its bell, and what lies under it
  { const { x, z, ry } = P.LANDER, y = height(x, z), q = landerGeo(); W.landerY = y; g.push(x, y, z, ry).add(q).pop(); const c = cos(ry), s = sin(ry), at = (a, b) => [x + a * c + b * s, z - a * s + b * c]; W.landerAt = at;
    for (const a of [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4]) S.post(...at(cos(a) * 3.1, sin(a) * 3.1), .4, { y0: -1, y1: y + 1.2 }); S.box(x, z, 3.4, 3.4, { ry, y0: y + .9, y1: y + 2.18 }); S.deck(x, z, 3.9, 3.9, y + 2.19, { ry, kind: 'metal' }); S.deck(...at(0, 1.75), 1.5, 1.3, y + 2.2, { ry, kind: 'metal' });
    S.box(...at(0, -.35), 2.3, 2.2, { ry, y0: y + 2.2, y1: y + 4.1 }); S.deck(...at(0, -.35), 1.7, 1.6, y + 4.05, { ry, kind: 'metal' }); for (let i = 0; i < 6; i++) S.deck(...at(0, 3.05 - i * .13), .9, .22, y + .3 + i * .36, { ry, kind: 'metal' }); W.bell = W.group();
    W.bell.position.set(...at(.78, 2.36).flatMap((v, i) => i ? [y + 2.95, v] : [v])); W.bell.rotation.y = ry; part(W, bellGeo(), W.bell, { cast: true }); } yield;
  // the old probe inside a ring of posts and cord
  { const { x, z, ry } = P.PROBE, y = height(x, z); g.push(x, y, z, ry).add(probeGeo()).pop(); g.push(x, 0, z); g.set({ l: 'regolith', c: [.30, .295, .285], u: .5 }); g.pop(); S.post(x, z, 1.0, { y0: -1, y1: y + 1.5 }); W.ropeR = 5.2; const n = 14;
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, X = x + cos(a) * 5.2, Z = z + sin(a) * 5.2, Y = height(X, Z), b = (i + 1) / n * 2 * PI, X2 = x + cos(b) * 5.2, Z2 = z + sin(b) * 5.2, Y2 = height(X2, Z2); g.set(STEEL); g.push(X, Y, Z).lathe([[.03, -.2], [.02, .62], [.035, .64], [.001, .67]], 7, { keep: 1 }).pop();
    if (i === 3) continue; g.set({ l: 'plastic', c: [.95, .40, .06] }); g.tube(Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [mix(X, X2, t), mix(Y, Y2, t) + .58 - .30 * t * (1 - t), mix(Z, Z2, t)]; }), .009, 4, { keep: 1 }); } g.push(x + 5.9 * cos(.67), height(x + 4.6, z + 3.7), z + 5.9 * sin(.67), PI / 2 - .67);
    g.set(STEEL); g.push(0, .4, 0).box(.05, .9, .05, .01).pop(); g.set({ ...WHITE, l: 'plastic' }); g.push(0, .92, .03, 0, -.5).box(.86, .5, .04, .02).pop(); letters(g, 'FIRST', 0, 1.02, .02, .13, { ...DARK }, { r: .011 }); g.pop(); }
  // the bench on the rim, two boards on two crates; and a flask somebody left
  { const { x, z } = P.BENCH, y = height(x, z), ry = PI - .10; W.bench = [x, z, ry]; g.push(x, y, z, ry); g.set(WOOD); g.push(0, .46, .02).box(1.9, .05, .20, .01).pop(); g.push(0, .46, -.22).box(1.9, .05, .20, .01).pop(); g.push(0, .84, -.38, 0, -.2).box(1.9, .18, .04, .01).pop(); g.set(STEEL);
    for (const s of [-.75, .75]) { g.tube([[s, 0, .1], [s, .43, .05], [s, .43, -.32], [s, 0, -.36]], .03, 6, { keep: 1 }); g.tube([[s, .43, -.32], [s, .92, -.42]], .025, 6, { keep: 1 }); } g.set({ l: 'plastic', c: [.10, .42, .46], r: -.1 }); g.push(.72, .485, -.08).cyl(.045, .045, .26, 10).pop(); g.set(STEEL);
    g.push(.72, .745, -.08).cyl(.04, .035, .06, 10).pop(); g.pop(); S.box(x, z - .0, 1.9, .5, { ry, y0: y - 1, y1: y + .5, cam: false }); } yield;
  // the relay mast across the plain, guyed, with a drum on top
  { const { x, z } = P.RELAY, y = height(x, z); g.push(x, y, z); g.set({ l: 'concrete', c: [.36, .36, .36], u: .4 }); g.lathe([[.9, -.3], [.86, .2], [.001, .22]], 10, { keep: 1 }); g.set(STEEL); for (const a of [0, 2.094, 4.189]) g.tube([[cos(a) * .35, .1, sin(a) * .35], [cos(a) * .16, 9, sin(a) * .16]], .035, 5, { keep: 1 });
    for (let i = 0; i < 12; i++) { const h = .6 + i * .7, r = mix(.35, .16, h / 9); for (let k = 0; k < 3; k++) { const a = k * 2.094, b = a + 2.094; g.tube([[cos(a) * r, h, sin(a) * r], [cos(b) * r * .98, h + .6, sin(b) * r * .98]], .016, 4, { keep: 1 }); } } g.set(AMBER);
    g.push(0, 9, 0).lathe([[.30, 0], [.34, .05], [.34, .9], [.30, .95], [.001, 1.0]], 16, { keep: 1 }).pop(); g.set(DARK); for (const a of [.6, 2.7, 4.8]) g.tube([[0, 7.8, 0], [cos(a) * 5, height(x + cos(a) * 5, z + sin(a) * 5) - y, sin(a) * 5]], .010, 3, { keep: 1 }); g.set(WHITE);
    g.push(.9, .55, .6, .7).box(.7, .9, .4, .04).pop(); g.pop(); S.post(x, z, .55, { y0: -1, y1: y + 9 }); em('relay').set({ l: 'plastic', c: [1, .12, .05], g: 9 }).push(x, y + 10.2, z).sphere(.10, 8, 6).pop(); }
  // the aerial under the boulder: it lies flat until it is free
  { const { x, z } = P.AERIAL, y = height(x, z); g.push(x, y, z); g.set({ l: 'concrete', c: [.36, .36, .36], u: .4 }); g.push(1.6, 0, .4).lathe([[.55, -.3], [.52, .16], [.001, .18]], 10, { keep: 1 }).pop(); g.pop(); const a = W.aerial = W.group(); a.position.set(x + 1.6, y + .18, z + .4); a.rotation.set(0, .25, 1.40, 'YXZ');
    const q = new Geo(8); q.set(STEEL); q.tube([[0, 0, 0], [0, 4.6, 0]], .035, 7, { keep: 1 }); for (let i = 0; i < 7; i++) q.tube([[-.75 + i * .06, 1.9 + i * .40, 0], [.75 - i * .06, 1.9 + i * .40, 0]], .014, 5, { keep: 1 }); q.set(AMBER); q.push(0, 4.62, 0).sphere(.07, 10, 7).pop(); q.set(GREY);
    q.push(0, .35, 0).box(.28, .5, .22, .03).pop(); part(W, q, a, { cast: true }); em('aerial').set({ l: 'plastic', c: [.35, 1, .55], g: 8 }); }
  // the plug-in station by the small dishes: three empty sockets and a big tank with fins
  { const { x, z } = P.HEAT, y = height(x, z), ry = -2.1; g.push(x, y, z, ry); W.heat = { x, z, y, ry }; g.set({ l: 'concrete', c: [.36, .36, .36], u: .3 }); g.push(0, .05, 0).box(5, .3, 3, .06).pop(); g.set(WHITE);
    g.push(-1.1, 1.35, -.5, 0, 0, PI / 2).lathe([[.001, -1.2], [.55, -1.15], [.80, -.9], [.80, .9], [.55, 1.15], [.001, 1.2]], 20, { keep: 1 }).pop(); g.set(AMBER); for (const s of [-.7, .7]) g.push(-1.1 + s, 1.35, -.5, 0, 0, PI / 2).lathe([[.81, 0], [.83, .02], [.83, .12], [.81, .14]], 20, { keep: 1 }).pop(); g.set(GREY);
    for (let i = 0; i < 5; i++) g.push(1.45, .9 + i * .28, -.6).box(1.4, .04, .9, .01).pop(); g.push(1.45, 1.2, -.6).box(.3, 2.0, .3, .02).pop(); g.set(WHITE); g.push(0, .75, .85).box(2.1, 1.1, .7, .05).pop(); g.set(DARK);
    W.sockets = [-.62, 0, .62].map(s => { g.push(s, 1.30, .85).lathe([[.19, 0], [.20, .04], [.155, .05], [.155, .01], [.001, .005]], 16, { keep: 1 }).pop(); const c = cos(ry), n = sin(ry); return [x + s * c + .85 * n, y + 1.24, z - s * n + .85 * c]; }); letters(g, 'HEAT', 0, .92, 1.21, .24, { ...DARK }, { r: .022 }); heatMore(W, g); g.pop();
    S.box(x, z, 4.8, 2.6, { ry, y0: y - 1, y1: y + 2 }); const e = em('heat'); e.push(x, y, z, ry); e.set({ l: 'plastic', c: [1, .42, .08], g: 3 }); for (const s of [-.62, 0, .62]) e.push(s, .98, 1.205).box(.16, .05, .02, .005).pop(); e.push(-1.1, 1.35, .32).box(1.5, .05, .02, .005).pop(); e.pop(); }
  yield;
  // small dishes in rows, all looking the same way; they are copies of one shape
  { const q = new Geo(15), a = atan2(P.EARTH[0], P.EARTH[2]); q.set({ l: 'concrete', c: [.36, .36, .36], u: .4 }); q.lathe([[.75, -.3], [.72, .14], [.001, .15]], 8, { keep: 1 }); q.set(WHITE); q.lathe([[.16, .1], [.12, 1.9]], 8); q.set(DARK); q.push(.35, .4, 0).box(.3, .5, .24, .03).pop();
    q.push(0, 2.15, 0, a, -Math.asin(P.EARTH[1])).add(dishGeo(1.55, 0)).pop(); const geo = q.geometry(), L = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = P.ARRAY.x - 36 + i * 14, z = P.ARRAY.z - 26 + j * 17; if (hypot(x - P.HEAT.x, z - P.HEAT.z) < 9) continue; L.push([x, z]);
    S.post(x, z, .42, { y0: -1, y1: height(x, z) + 2 }); } const m = new THREE.InstancedMesh(geo, W.mat({ side: THREE.DoubleSide }), L.length); L.forEach(([x, z], i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, height(x, z), z))); m.computeBoundingSphere(); W.R.add(m, { cast: true });
    g.set({ l: 'rubber', c: [.12, .12, .13], u: 1 }); for (let i = 0; i < 6; i++) { const x = P.ARRAY.x - 36 + i * 14 + .9; g.tube(Array.from({ length: 22 }, (_, k) => { const z = P.ARRAY.z - 27 + k * 2.5; return [x + .25 * sin(k * 1.3), height(x, z) + .04, z]; }), .04, 4, { keep: 1 }); } }
  // the drill in the ice, its lamps, and lamps along the tube
  { const [x, z] = P.CAVE.at(45, .4), y = P.CAVE.f(45), ry = atan2(-P.CAVE.ux, -P.CAVE.uz); W.drill = { x, z, y, ry }; g.push(x, y, z, ry); g.set(AMBER); for (const a of [.5, 2.6, 4.7]) { g.tube([[cos(a) * .28, 2.25, sin(a) * .28], [cos(a) * 1.15, .02, sin(a) * 1.15]], .045, 6, { keep: 1 }); g.set(GREY);
    g.push(cos(a) * 1.15, 0, sin(a) * 1.15).cyl(.16, .13, .05, 10).pop(); g.set(AMBER); } g.push(0, 2.25, 0).lathe([[.34, 0], [.36, .04], [.34, .10], [.16, .10]], 16, { keep: 1 }).pop(); g.set(STEEL); for (const s of [-.14, .14]) g.push(s, 1.9, 0).box(.05, 3.0, .07, .01).pop(); g.set(DARK);
    g.push(1.4, .5, .2, .4).box(.6, .9, .4, .04).pop(); g.pop(); S.post(x, z, .75, { y0: -1, y1: y + 2.4 }); const a = W.drillHead = W.group(); a.position.set(x, y + 1.9, z); a.rotation.y = ry; const q = new Geo(6); q.set(WHITE); q.push(0, .15, 0).box(.34, .5, .34, .05).pop(); q.set(AMBER);
    q.push(0, .15, .18).box(.2, .1, .02, .01).pop(); q.set(DARK); for (const s of [-1, 1]) q.tube([[s * .17, .15, .1], [s * .40, .15, .30]], .022, 6, { keep: 1 }); part(W, q, a, { cast: true }); const b = W.bit = W.group(a), r = new Geo(7); r.set({ ...STEEL, c: [.7, .72, .75] });
    r.tube([[0, -1.85, 0], [0, -.1, 0]], .035, 8, { keep: 1 }); r.surf((u, v) => { const k = u * 14 * PI * 2 / 2.2, d = .045 + v * .06; return [cos(k) * d, -1.85 + u * 1.5, sin(k) * d]; }, 90, 1, { size: [3, .1], thick: .006 }); part(W, r, b, { cast: true }); }
  { const lamp = (b, l) => { const [x, z] = b.at(l.s, l.d), y = b.f(l.s) + l.y; g.set(GREY); g.tube([[x, b.f(l.s), z], [x, y, z]], .03, 5, { keep: 1 }); for (const q of [0, 2.1, 4.2]) g.tube([[x, b.f(l.s) + .6, z], [x + cos(q) * .45, b.f(l.s), z + sin(q) * .45]], .018, 4, { keep: 1 }); const e = em('field');
    e.set({ l: 'plastic', c: l.c, g: 10 }); e.push(x, y, z, atan2(-l.d * -b.uz, -l.d * b.ux)).box(.34, .22, .10, .03).pop(); }; for (const l of W.tubeLamps) lamp(P.TUBE, l); for (const l of W.caveLamps) lamp(P.CAVE, l); } yield;
  W.props = W.add(g, { ...both, bump: .7, cells: [80, 80], cast: true }); W.propTris = g.tris; for (const n in W.extraGlow) if (W.extraGlow[n].i.length) W.add(W.extraGlow[n], { ...both, lamp: n, cast: false, cells: [90, 90] });
}
// the robot that looks after the plants: a round body on two wheels, an eye, a can on an arm
export function robot(W) { const a = W.group(), g = new Geo(21); g.set({ l: 'plastic', c: [.88, .88, .86], r: -.1 }); g.push(0, .44, 0).sphere(.26, 20, 13, .92).pop(); g.set(AMBER); g.push(0, .44, 0).lathe([[.262, -.03], [.272, 0], [.262, .03]], 22, { keep: 1 }).pop(); g.set(DARK);
  g.push(0, .52, .20, 0, -.1).box(.28, .15, .10, .05).pop(); g.set(GREY); for (const s of [-1, 1]) g.push(s * .25, .17, 0, 0, 0, PI / 2).lathe([[.001, -.04], [.15, -.04], [.17, -.02], [.17, .02], [.15, .04], [.001, .04]], 16, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [.25, .55, .20], r: 0 });
  g.push(0, .72, -.02).lathe([[.03, 0], [.03, .10], [.001, .11]], 8).pop(); for (const q of [-1, 1]) g.push(q * .06, .85, -.02, 0, 0, -q * .9).sphere(.055, 8, 5, .4).pop(); part(W, g, a, { cast: true }); const e = new Geo(3); e.set({ l: 'plastic', c: [.30, .95, 1], g: 5 });
  for (const s of [-1, 1]) e.push(s * .06, .53, .252).sphere(.024, 8, 6).pop(); part(W, e, a, { cast: false, lamp: 'eyes' }); const arm = W.group(a); arm.position.set(.24, .50, .02); const r = new Geo(4); r.set(STEEL); r.tube([[0, 0, 0], [.04, .22, .16], [.02, .30, .36]], .018, 6, { keep: 1 });
  r.set({ l: 'plastic', c: [.10, .42, .48], r: 0 }); r.push(.02, .30, .42).cyl(.07, .08, .15, 12).pop(); r.tube([[.02, .34, .48], [.02, .40, .64]], .014, 6, { keep: 1 }); r.push(.02, .41, .66, 0, .9).lathe([[.001, 0], [.045, .02], [.04, .03]], 10, { keep: 1 }).pop(); part(W, r, arm, { cast: true }); return { a, arm, x: P.GREEN.x0 + 3, z: P.GREEN.z - 1.6, ry: 1.57, i: 0, wait: 0 }; }
void min;
