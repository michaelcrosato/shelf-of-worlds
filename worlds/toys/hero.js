// You: a wooden explorer the height of a pencil. Turned beech with ball joints at every bend, a painted coat with brass buttons, a round hat,
// a rolled blanket on your back, and one soft thing, a knitted scarf that swings behind you. The bones and the poses are the crowd's own.
import { Geo, curve } from '../../engine/gfx/geo.js';
import { Body } from '../../engine/gfx/people.js';
import * as THREE from 'three';
const { sin, cos, PI, max, min } = Math;
// the second player's figure: the same carving, painted by somebody else. apron: 0 only gives it a body of its own
export const LOOK = { body: 'coat', legs: 'pants', shoe: 'boot', hair: 'short', hero: 1, scarf: 'long', toy: 'explorer', skin: [.86, .58, .36], accent: [.86, .30, .10], glow: [.9, .6, .2], glowPower: 0 };
export const TWIN = { ...LOOK, apron: 0, hat: undefined, bag: undefined, top: [.86, .34, .10], trim: [.12, .30, .52], pants: [.52, .30, .12], accent: [.95, .72, .12], hairc: [.42, .17, .05], skin: [.62, .36, .20] };
export function explorer() {
  const b = new Body(), part = (bone, f) => { const g = new Geo(7); f(g); b.add(g, bone);
    }, beech = { l: 'beech', c: [1, .84, .62], u: 1.6, r: -.10 }, coat = { l: 'plastic', c: [.045, .33, .35], u: 1.2, r: -.14 }, dark = { l: 'plastic', c: [.10, .085, .14], u: 1.2, r: -.10 }, boot = { l: 'plastic', c: [.40, .16, .06], u: 1.2, r: -.16 }, brass = { l: 'plastic', c: [.95, .62, .20], m: .75, r: -.2 },
    cream = { l: 'plastic', c: [.90, .82, .64], r: -.1 };
  const rod = (g, a, c, r0, r1, n = 14) => { const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], L = Math.hypot(...d); g.st.push(g.m); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize());
    g.m = g.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...a), q, new THREE.Vector3(1, 1, 1))); g.nm.getNormalMatrix(g.m); g.lathe([[r0 * .82, .01], [r0, L * .14], [(r0 + r1) / 2 * 1.04, L * .5], [r1, L * .86], [r1 * .80, L - .01]], n, { keep: 1 }); g.pop(); }, ball = (g, p, r, n = 14) => g.push(...p).sphere(r, n, 10).pop();
  // hips and body: a turned barrel with a flared coat, buttons, a belt, stitched cuffs of lighter paint
  part('hips', g => { g.set(coat); g.lathe([[.001, .80], [.165, .80], [.178, .815], [.170, .90], [.150, 1.0], [.10, 1.03], [.001, 1.035]], 26, { keep: 1 }); g.set(cream); g.lathe([[.172, .803], [.182, .812], [.178, .835], [.170, .838]], 26, { keep: 1 }); });
  part('spine', g => { g.set(beech); g.push(0, 1.02, 0).sphere(.105, 18, 12).pop(); });
    part('chest', g => { g.set(coat); g.lathe([[.001, 1.045], [.118, 1.05], [.148, 1.09], [.172, 1.20], [.168, 1.29], [.128, 1.355], [.06, 1.372], [.001, 1.373]], 28, { keep: 1 }); g.set({ l: 'plastic', c: [.24, .10, .05], r: -.05 }); g.lathe([[.128, 1.052], [.152, 1.060], [.158, 1.090], [.150, 1.100]], 28, { keep: 1 }); g.set(brass);
    g.push(0, 1.077, .152).box(.055, .045, .02, .006).pop(); for (const y of [1.14, 1.205, 1.27]) { const r = y < 1.2 ? .158 : y < 1.25 ? .170 : .168; g.push(0, y, r - .002, 0, PI / 2).cyl(.018, .015, .016, 12).pop(); } g.set(cream);
    for (const s of [-1, 1]) g.surf((u, v) => { const a = s * (.10 + u * .55), y = 1.352 - v * (.13 - .10 * u), r = .172 - .05 * max(0, (y - 1.29) / .08); return [sin(a) * r, y, cos(a) * r + .004]; }, 6, 3, { thick: .008 });
    // the blanket roll across the back, tied with cord
    g.set({ l: 'knit', c: [.86, .52, .12], u: 2.4 }); g.push(-.20, 1.185, -.215, 0, 0, -PI / 2); g.lathe([[.001, 0], [.058, .004], [.066, .02], [.066, .38], [.058, .396], [.001, .40]], 18, { keep: 1 }); g.pop(); g.set({ l: 'fabric', c: [.62, .16, .10], u: 3 });
      for (const s of [-.11, .11]) { g.tube(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * PI * 2; return [s, 1.185 + sin(a) * .071, -.215 + cos(a) * .071]; }), .010, 5, { keep: 1 }); g.tube(curve([[s, 1.25, -.21], [s * 1.05, 1.36, -.09], [s * 1.05, 1.33, .09], [s * 1.05, 1.20, .163], [s * 1.0, 1.10, .13]], 14), .012, 5, { keep: 1 }); } });
  // neck and head: a big beech ball with a peg nose, painted eyes, brows and cheeks
  part('neck', g => { g.set(beech); g.push(0, 1.35, 0).cyl(.05, .05, .10, 14, 0).pop(); }); part('head', g => {
    g.set(beech); g.push(0, 1.555, 0).sphere(.150, 32, 22, 1.02).pop(); g.set({ ...beech, c: [1, .72, .50] }); g.push(0, 1.535, .145, 0, PI / 2).lathe([[.024, 0], [.030, .02], [.024, .048], [.001, .056]], 12, { keep: 1 }).pop(); const on = (x, y, r = .151) => { const Y = (y - 1.555) / 1.02, z = Math.sqrt(max(0, r * r - x * x - Y * Y)); return [x, y, z]; };
    for (const s of [-1, 1]) { const e = on(s * .054, 1.572); g.set({ l: 'plastic', c: [.93, .92, .88], r: -.2 }); g.push(...e, s * .36, -.10).sphere(.0290, 14, 10, 1.28).pop(); const k = on(s * .051, 1.570, .1735); g.set({ l: 'plastic', c: [.02, .02, .03], r: -.3 }); g.push(...k, s * .3, -.08).sphere(.0145, 11, 8, 1.35).pop();
      const w = on(s * .046, 1.580, .1865); g.set({ l: 'plastic', c: [1, 1, 1], g: .25 }); g.push(...w).sphere(.0046, 6, 5).pop(); g.set({ l: 'plastic', c: [.92, .36, .24], r: .15 }); const c = on(s * .088, 1.518, .1505); g.push(...c, s * .62, .24).lathe([[.021, 0], [.015, .003], [.001, .004]], 12, { keep: 1 }).pop();
      g.push(...on(s * .088, 1.518, .149), s * .62, .24 + PI / 2).cyl(.021, .019, .005, 12, 2).pop(); g.set({ l: 'plastic', c: [.22, .10, .05], r: .1 }); g.tube([.026, .046, .070, .088].map((x, i) => on(s * x, 1.624 + [0, .010, .008, -.006][i], .154)), .0062, 5, { keep: 1 }); } g.set({ l: 'plastic', c: [.46, .10, .07], r: .1 });
      g.tube([-.040, -.020, 0, .020, .040].map(x => on(x, 1.492 + 7 * x * x, .153)), .0052, 5, { keep: 1 }); for (const s of [-1, 1]) { g.set(beech); g.push(s * .148, 1.552, -.004, 0, 0, s * -PI / 2).lathe([[.036, 0], [.040, .012], [.026, .024], [.001, .026]], 14, { keep: 1 }).pop(); }
    // painted hair under a round-topped hat with a band and a brass star
    g.set({ l: 'plastic', c: [.26, .11, .045], r: -.05 }); g.push(0, 1.558, -.004).lathe(Array.from({ length: 9 }, (_, i) => { const a = -.35 + i / 8 * (PI / 2 + .35); return [max(.001, cos(a) * .1535), sin(a) * .157]; }), 30, { keep: 1, a0: -.30, a1: PI + .30 }).pop(); g.set({ l: 'plastic', c: [.86, .60, .24], u: 1.4, r: -.06 });
      g.push(0, 1.640, -.006, 0, -.07); g.lathe([[.252, -.022], [.258, -.014], [.236, .002], [.160, .014], [.154, .024], [.150, .075], [.118, .122], [.062, .144], [.001, .150]], 32, { keep: 1 }); g.lathe([[.252, -.022], [.16, -.006], [.12, -.004]].reverse(), 32, { keep: 1 }); g.set({ l: 'plastic', c: [.62, .10, .06], r: -.1 });
      g.lathe([[.153, .020], [.1575, .024], [.1560, .052], [.1510, .056]], 32, { keep: 1 }); g.set(brass); g.push(0, .040, .155).extrude(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i / 5 * PI, r = i % 2 ? .013 : .028; return [cos(a) * r, sin(a) * r]; }), .008).pop(); g.push(0, .152, 0).sphere(.014, 10, 7).pop(); g.pop(); });
  // arms and legs: tapered rods between ball joints
  for (const s of [-1, 1]) { const q = s > 0 ? 'L' : 'R', X = v => [v[0] * s, v[1], v[2]]; part('arm' + q, g => { g.set(beech); ball(g, X([.182, 1.305, 0]), .052); g.set(coat); rod(g, X([.188, 1.285, 0]), X([.221, 1.085, -.010]), .050, .042); g.set(cream); rod(g, X([.217, 1.108, -.010]), X([.222, 1.080, -.011]), .046, .046); });
    part('fore' + q, g => { g.set(beech); ball(g, X([.222, 1.062, -.012]), .041); rod(g, X([.224, 1.05, -.010]), X([.248, .868, .018]), .036, .029); });
    part('hand' + q, g => { g.set(beech); ball(g, X([.250, .848, .022]), .032); g.push(...X([.254, .795, .034]), 0, -.16).sphere(.040, 14, 10, 1.32).pop(); g.push(...X([.242, .806, .070]), 0, -.4, s * .2).sphere(.017, 10, 8, 1.7).pop(); });
    part('thigh' + q, g => { g.set(dark); ball(g, X([.085, .865, 0]), .068); rod(g, X([.086, .84, 0]), X([.094, .515, .010]), .066, .050); });
      part('shin' + q, g => { g.set(beech); ball(g, X([.095, .490, .013]), .049); g.set(dark); rod(g, X([.095, .465, .012]), X([.095, .235, -.010]), .046, .040); g.set(boot); g.push(...X([.095, 0, -.012])).lathe([[.050, .245], [.060, .250], [.064, .235], [.058, .20], [.056, .12]].reverse(), 18, { keep: 1 }).pop(); g.set(cream);
      g.push(...X([.095, 0, -.012])).lathe([[.061, .228], [.067, .232], [.067, .250], [.060, .254]], 18, { keep: 1 }).pop(); });
    part('foot' + q, g => { g.set(boot); g.push(...X([.095, .078, -.014])).sphere(.058, 14, 10).pop(); g.push(...X([.098, .052, .045])).push(0, 0, 0, 0, 0, 0, [1, .84, 1.95]).sphere(.060, 16, 12).pop().pop(); g.set({ l: 'plastic', c: [.12, .06, .03] });
      g.push(...X([.098, .012, .030])).push(0, 0, 0, 0, 0, 0, [1, 1, 1.95]).cyl(.060, .060, .020, 18).pop().pop(); }); }
  // the scarf: two soft rings and two tails that hang on the tail bones
  const cl = { l: 'knit', c: [1, 1, 1], u: 3.2 }, sc = new Geo(5), stripe = t => Math.floor(t * 11) % 2 ? [.92, .80, .54, 1] : [.80, .17, .08, 1]; sc.set(cl);
    for (const [y, r, t] of [[1.372, .098, .037], [1.408, .088, .030]]) sc.tube(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * PI * 2; return [sin(a) * r * 1.08, y + .012 * cos(a) - .010 * sin(a * 3), cos(a) * r - .010]; }), t, 9, { keep: 1, col: u => stripe(u * 1.4) }); b.add(sc, 'chest'); const q = new Geo(6);
    for (const [ox, tw, k] of [[.03, 0, 1], [-.035, .5, .84]]) { q.set(cl); q.surf((u, v) => { const t = 1 - v, y = 1.385 - t * .46 * k; return [ox + (u - .5) * (.090 + .045 * t) + .02 * t * tw, y, -.112 - .13 * sin(t * 1.5) + .012 * sin(u * 7 + t * 5) * t]; }, 6, 14, { size: [.12, .46], thick: .010, col: (u, v) => stripe(1 - v + .1) });
    } b.add(q, (x, y) => y > 1.30 ? ['chest', 'tail1', min(1, (1.385 - y) / .085)] : y > 1.14 ? ['tail1', 'tail2', (1.30 - y) / .16] : ['tail2', 'tail3', min(1, (1.14 - y) / .14)]); return b;
}
// hand the wooden body to the crowd under the name it will look for, then ask for the person
// the figure put where the crowd looks for bodies, once for each player so that each can be hidden on their own (see TWIN)
function figure(W, o, g) {
  const C = W.crowd, key = [o.body, o.legs, o.shoe, o.hair, o.hat, o.bag, o.scarf, o.hero, o.apron, o.stripe, o.gloves, o.beard, 0].join(), m = new THREE.Mesh(g, W.R.surface(W.tex, { crowd: C.u, bump: .7, rim: .35, side: THREE.DoubleSide })); m.frustumCulled = false;
    W.R.add(m, { actor: true, cast: true, parent: C.group }); m.userData.noRain = true; C.bodies.set(key, { g, m, list: [], tris: g.index.count / 3 }); return g;
}
export function carve(W, at) { const C = W.crowd, o = LOOK; figure(W, o, explorer().geometry(1)); figure(W, TWIN, explorer().geometry(1)); return C.person({ ...o, at }); }
