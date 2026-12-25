// The roadside stop at mile nine: a diner with a filling station under one roof, a workshop tent, a gate over the road, and everything people leave lying about.
import { THREE } from '../../engine/world.js';
import { Geo, curve, sag, random } from '../../engine/gfx/geo.js';
import { letters, wall, window_ } from '../../engine/kit/build.js';
import { pane } from '../../engine/gfx/rooms.js';
import { cafeTable, cafeChair, parasol, bin } from '../../engine/kit/street.js';
import { land, at, side, AT, sm, mix, noise } from './plan.js';
const { sin, cos, PI, max, min, abs, atan2, hypot } = Math;
const CREAM = { l: 'plaster', c: [1.02, .86, .64], u: .35 }, TEAL = { l: 'panel', c: [.10, .40, .38], u: .5, r: -.1 }, RUST = { l: 'rust', c: [1, .92, .85], u: .6 }, STEEL = { l: 'plastic', c: [.66, .67, .68], m: .85, r: -.05 }, POST = { l: 'timber', c: [.62, .46, .34], u: .8 }, BLK = { l: 'plastic', c: [.04, .04, .045], r: .1 }, TYRE = { l: 'rubber', c: [.06, .058, .056] }, RED = { l: 'plastic', c: [.80, .10, .04], r: -.1 };
export const PLACES = { diner: [-6, 156.5], pumps: [-9, 169.5], tent: [-47, 161], sign: [12.5, 172], stall: [-30, 173.2, 1.98] };
// neon that breathes and chases along its length. uv.y runs along the tube
export function neonMat(R) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uTime: R.U.uTime, uGain: R.U.uGain, uPow: { value: 1 } }, vertexShader: 'in vec4 aCol,aFx; out vec3 vC,vN,vV; out vec2 vU; out float vK; void main(){ vC=aCol.rgb*aCol.rgb*2.; vU=uv; vK=aFx.y; vec4 w=modelMatrix*vec4(position,1.); vN=mat3(modelMatrix)*normal; vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'precision highp float; in vec3 vC,vN,vV; in vec2 vU; in float vK; uniform float uTime,uGain,uPow; out vec4 o; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); float run=vK>.3?.55+.75*smoothstep(.35,.9,fract(vU.y*.55-uTime*.9)):1.; float fl=1.-.5*step(.985,fract(sin(floor(uTime*11.)*12.9)*437.5))*step(vK,.3); vec3 c=vC*(.75+1.7*f*f)*run*fl; c+=vec3(1.,.8,.6)*pow(f,8.)*.28*run; o=vec4(c*uPow*uGain,0.); }' });
  }
const tyre = (g, x, y, z, s = 1, tint) => { g.set(tint ? { l: 'plastic', c: tint, r: .1 } : TYRE); g.push(x, y, z, 0, 0, 0, s).lathe([[.19, .01], [.28, 0], [.33, .04], [.335, .10], [.33, .16], [.28, .20], [.19, .19], [.18, .10], [.19, .01]], 16, { keep: 1 }).pop(); };
export const tyres = (g, x, z, n, o = {}) => { const y = land(x, z), R = random(((x * 7 + z * 13) | 0) + 99); for (let i = 0; i < n; i++) tyre(g, x + R(-.04, .04), y + i * .20, z + R(-.04, .04), 1, o.paint && i % 2 ? [1.2, 1.15, 1.05] : o.paint ? [.75, .08, .04] : null); };
const drum = (g, x, z, c, y = land(x, z)) => { g.set({ l: 'panel', c, u: .8, r: .05 }); g.push(x, y, z).lathe([[.001, 0], [.28, 0], [.29, .02], [.285, .28], [.295, .30], [.285, .32], [.285, .56], [.295, .58], [.285, .60], [.29, .86], [.27, .88], [.26, .86], [.001, .86]], 16).pop(); };
export const crate = (g, x, z, ry, w = .8, h = .5, d = .6, y = land(x, z)) => { g.push(x, y, z, ry); g.set({ l: 'timber', c: [.78, .58, .38], u: 1 });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { g.push(0, h * (i + .5) / 3, s * d / 2).box(w, h / 3 - .015, .025, .004).pop(); g.push(s * w / 2, h * (i + .5) / 3, 0).box(.025, h / 3 - .015, d, .004).pop(); } g.push(0, h - .01, 0).box(w, .025, d, .004).pop(); g.pop(); };

// rm: panes with a room behind them (gfx/rooms.js)
export function stop(W, g, rm, fl, neon) {
  const S = W.space, Y = 2.37, R = random(5);
  // ---- the diner: a long low room with a round end, glass all along the front, a roof that floats out over it
  { const [x, z] = PLACES.diner; g.push(x, Y, z); const w = 15, d = 7.2, h = 3.3, X = w / 2; g.set({ l: 'concrete', c: [.86, .74, .62], u: .3 }); g.push(0, .06, .3).box(w + 1.6, .30, d + 1.8, .03).pop(); g.push(0, .2, 0); g.set(CREAM);
    const xs = [[-6.7, -4.5], [-4.2, -2.0], [-1.7, .5], [2.6, 4.7], [5.0, 7.0]], ys = [[.95, 2.55]]; g.push(0, 0, d / 2); wall(g, -X, .75, 0, h, xs.slice(0, 3), ys); wall(g, 2.25, X, 0, h, xs.slice(3), ys); g.patch([.75, 2.6, 0], [1.5, 0, 0], [0, h - 2.6, 0]);
    { const no = new Geo(1), RW = 13.8, room = (a, b, y0, y1, z) => pane(rm, [[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], { w: RW, h: 3.1, kind: 'cafe', seed: .43, lit: .95, uv: [[a, y0], [b, y0], [b, y1], [a, y1]].map(([u, v]) => [u + RW / 2, v + .02]) }); rm.m = g.m; rm.nm = g.nm; // one long lit room behind all the glass, the same one from every window
      for (const [a, b] of xs) { window_(g, no, a, b, .95, 2.55, { d: .18, kind: 'shop', frame: { l: 'plastic', c: [.80, .12, .05], r: -.1 }, sill: false, blind: false }); room(a, b, .95, 2.55, -.168); } room(.85, 2.15, .1, 2.5, -.08); }
    g.set({ l: 'plastic', c: [.80, .12, .05], r: -.15 }); for (const e of [.80, 2.2]) g.push(e, 1.3, -.05).box(.10, 2.6, .10, .01).pop(); g.push(1.5, 2.55, -.05).box(1.5, .10, .10, .01).pop();
      g.set(STEEL); g.push(1.95, 1.1, .02).box(.03, .5, .04, .008).pop();
    g.set(TEAL); g.push(0, .47, .025).box(w + .04, .86, .05, .01).pop(); g.set({ ...STEEL }); for (const y of [.90, .80, .70]) g.push(0, y, .056).box(w + .06, .035, .02, .004).pop(); g.pop(); // sides, back
    g.set(CREAM); g.patch([X, 0, d / 2], [0, 0, -d], [0, h, 0], 4); g.patch([-X, 0, -d / 2], [0, 0, d], [0, h, 0], 4); g.patch([X, 0, -d / 2], [-w, 0, 0], [0, h, 0], 4); g.set(TEAL); for (const s of [-1, 1]) g.push(s * (X + .02), .47, 0).box(.05, .86, d + .04, .01).pop();
    // the roof: a thick slab with rounded nose, a red edge, and vents
    const roof = (ex, ez, y, th, c, z0 = 0) => { const n = 26, P = [], r = 1.1; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, cx = cos(a), sz = sin(a); P.push([Math.sign(cx) * (ex - r) + cx * r, 0, Math.sign(sz) * (ez - r) + sz * r + z0]); } g.set(c);
      g.loft([P.map(p => [p[0], y, p[2]]), P.map(p => [p[0] * 1.005, y + th * .3, p[2] * 1.01]), P.map(p => [p[0] * 1.005, y + th * .7, p[2] * 1.01]), P.map(p => [p[0], y + th, p[2]])].reverse()); }; roof(X + 1.1, d / 2 + 1.35, h, .34, { l: 'plaster', c: [1.12, 1.02, .86], u: .3 }, .35);
      roof(X + 1.16, d / 2 + 1.42, h + .10, .12, { l: 'plastic', c: [.80, .12, .05], r: -.1 }, .35); g.set(STEEL); g.push(-3.6, h + .34, -1.2).cyl(.26, .24, .9, 12).pop(); g.push(-3.6, h + 1.2, -1.2).cyl(.40, .10, .24, 12).pop(); g.set({ l: 'panel', c: [.70, .70, .66], u: .6 });
      g.push(3.8, h + .75, -1.0).box(1.8, .85, 1.3, .03).pop(); g.set(BLK); g.push(3.8, h + 1.19, -1.0).cyl(.42, .42, .04, 14).pop();
    // its name on the roof edge, in lights
    g.set(BLK); for (let i = 0; i < 6; i++) g.push(-5.4 + i * 1.5, h + .34, d / 2 + 1.1).box(.05, .95, .05, 0).pop(); neon.m = g.m; neon.nm = g.nm; neon.set({ l: 0, c: [1.6, .32, .10], g: .1 }); letters(neon, 'THE DUSTY SPOON', -1.6, h + .95, d / 2 + 1.12, .82, { l: 0, c: [1.6, .30, .10], g: .1 }, { r: .040 }); g.pop();
      // step, bench, ice box, milk crates, a chalk board
    g.set({ l: 'concrete', c: [.86, .74, .62], u: .4 }); g.push(1.5, .02, d / 2 + 1.35).box(2.2, .22, .6, .03).pop(); g.set({ l: 'panel', c: [.92, .94, .96], u: .5, r: -.1 }); g.push(-6.2, .80, d / 2 + .55).box(1.5, 1.15, .75, .05).pop(); g.push(-6.2, .92, d / 2 + .93);
      letters(g, 'ICE', 0, 0, .01, .42, { l: 'plastic', c: [.10, .35, .75], g: .1 }, { r: .035 }); g.pop(); g.pop(); S.box(x, z, w + .1, d + .2, { y1: Y + 5 }); S.box(x - 6.2, z + d / 2 + .55, 1.5, .8, { y1: Y + 1.4 }); }
  // ---- the canopy over the pumps, on two leaning legs
  { const [x, z] = PLACES.pumps; g.push(x, Y, z); g.set({ l: 'concrete', c: [.84, .72, .60], u: .3 }); g.push(0, .07, 0).box(6.4, .18, 1.5, .05).pop(); g.set({ l: 'plaster', c: [1.12, 1.02, .86], u: .3 });
    const n = 16, prof = (u, v) => { const a = (u * 2 - 1), k = 1 - abs(v * 2 - 1) ** 4; return [a * 5.6, 4.35 + .55 * abs(a) ** 1.6 + .18 * k, (v * 2 - 1) * -2.9]; }; g.surf(prof, n, 8, { both: false, size: [11, 6] });
    g.surf((u, v) => { const p = prof(1 - u, v); p[1] = 4.20 + .55 * abs(u * 2 - 1) ** 1.6; return p; }, n, 4, { both: false, size: [11, 6] }); g.set({ l: 'plastic', c: [.80, .12, .05], r: -.1 });
    for (const s of [-1, 1]) { g.tube(Array.from({ length: 17 }, (_, i) => { const a = i / 8 - 1; return [a * 5.6, 4.29 + .55 * abs(a) ** 1.6, s * 2.9]; }), .10, 6); g.tube([[s * 5.6, 4.84, -2.9], [s * 5.6, 4.84, 2.9]], .10, 6); }
    neon.m = g.m; neon.nm = g.nm; neon.set({ l: 0, c: [.10, 1.0, .85], g: .1 }); neon.tube(Array.from({ length: 17 }, (_, i) => { const a = i / 8 - 1; return [a * 5.5, 4.10 + .55 * abs(a) ** 1.6, 2.92]; }), .028, 5, { keep: 1 }); g.set(TEAL);
      for (const s of [-1, 1]) g.push(s * 2.55, 2.2, 0, 0, 0, s * -.17).box(.26, 4.5, .55, .05).pop(); g.pop();
    for (const s of [-1, 1]) { g.push(x + s * 1.1, Y + .16, z); g.set({ l: 'plastic', c: s > 0 ? [.82, .12, .05] : [1.05, .92, .70], r: -.15 });
      g.loft([[0, .29, .20], [1.05, .27, .19], [1.35, .24, .17], [1.48, .12, .09]].map(([y, a, b]) => Array.from({ length: 16 }, (_, i) => { const t = -i / 16 * 2 * PI, c = cos(t), q = sin(t); return [Math.sign(c) * abs(c) ** .5 * a, y, Math.sign(q) * abs(q) ** .5 * b]; }))); g.set({ l: 'plastic', c: [1.4, 1.35, 1.2], g: .25 });
      for (const f of [0, PI]) { g.push(0, 1.02, 0, f).push(0, 0, .193).box(.34, .24, .012, .01).pop().pop(); } g.set({ l: 'plastic', c: [1.7, 1.5, 1.1], g: .9 }); g.push(0, 1.70, 0, 0, PI / 2).lathe([[.001, -.06], [.20, -.05], [.22, 0], [.20, .05], [.001, .06]], 16, { keep: 1 }).pop(); g.set(TYRE);
      g.tube(curve([[.28, .95, 0], [.46, .70, .04], [.44, .28, .06], [.34, .35, .10], [.30, .78, .12]], 14), .022, 5, { keep: 1 }); g.pop(); S.box(x + s * 1.1, z, .7, .5, { y1: Y + 1.7 }); } for (const s of [-1, 1]) S.post(x + s * 2.6, z, .3, { y1: Y + 4 }); drum(g, x - 2.9, z + .1, [.8, .66, .16], Y + .15); }
  // ---- the tall sign with the arrow
  { const [x, z] = PLACES.sign, y = land(x, z); g.push(x, y, z, -.5); g.set({ l: 'panel', c: [.92, .84, .70], u: .4 }); for (const s of [-.5, .5]) g.push(s, 4.2, 0).box(.22, 8.6, .22, .03).pop(); g.set({ l: 'plastic', c: [.80, .12, .05], r: -.1 }); g.push(0, 8.5, 0).box(3.9, 1.5, .34, .12).pop();
    g.set({ l: 'plastic', c: [1.1, .98, .76], r: 0 }); g.push(0, 6.9, 0).box(2.5, 1.2, .28, .08).pop(); g.set({ l: 'plastic', c: [.08, .32, .30], r: 0 }); g.push(0, 5.65, 0).box(2.0, .9, .24, .06).pop();
    for (const f of [0, PI]) { g.push(0, 0, 0, f); neon.m = g.m; neon.nm = g.nm; letters(neon, 'MILE NINE', 0, 8.52, .20, .66, { l: 0, c: [1.7, 1.25, .55], g: .1 }, { r: .034 }); letters(g, 'EAT', 0, 6.92, .16, .80, { l: 'plastic', c: [.72, .09, .04], r: 0 }, { r: .075 });
    letters(g, 'FUEL', 0, 5.66, .14, .56, { l: 'plastic', c: [1.3, 1.1, .75], r: 0 }, { r: .048 }); g.pop(); }
    // the arrow swoops over the top and points at the door
    g.set({ l: 'plastic', c: [.96, .60, .08], r: -.1 }); const A = curve([[2.3, 7.4, 0], [2.7, 9.0, 0], [1.6, 10.3, 0], [-.4, 10.6, 0], [-2.4, 9.8, 0], [-3.2, 8.0, 0], [-3.25, 6.4, 0]], 40);
      for (const e of [-1, 1]) g.surf((u, v) => { const p = A[Math.round(v * 40)], q = A[min(40, Math.round(v * 40) + 1)], o = A[max(0, Math.round(v * 40) - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = hypot(dx, dy) || 1, k = (u - .5) * (.42 + .22 * v) * e; return [p[0] - dy / l * k, p[1] + dx / l * k, e * .13]; }, 2, 40, { both: true });
      g.push(-3.25, 5.6, -.13).extrude([[-.95, .95], [0, -.55], [.95, .95], [.0, .6]], .26).pop(); neon.m = g.m; neon.nm = g.nm;
      for (const e of [-1, 1]) { neon.set({ l: 0, c: [1.75, .92, .14], g: 1 }); neon.s.u = 1; neon.tube(A.map(p => [p[0], p[1], e * .19]), .050, 6, { keep: 1 }); for (const s of [-1, 1]) neon.tube([[-3.25 + s * .72, 6.30, e * .19], [-3.25, 5.28, e * .19]], .045, 6, { keep: 1 }); } g.pop(); S.post(x, z, .8, { y1: y + 9 }); }
  // ---- the workshop tent
  { const [x, z] = PLACES.tent, y = land(x, z), w = 9, d = 6; g.push(x, y, z, .10); g.set(STEEL);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { g.push(a * w / 2, 0, b * d / 2).cyl(.05, .045, 2.9, 7).pop(); fl.set({ l: 'fabric', c: [.9, .85, .7], u: 1 }); g.set(POST); g.tube([[a * w / 2, 2.85, b * d / 2], [a * (w / 2 + 1.2), 0, b * (d / 2 + 1)]], .014, 4); g.set(STEEL);
    } const cols = [[.86, .13, .05], [1.15, 1.02, .80]]; for (let i = 0; i < 9; i++) { g.set({ l: 'fabric', c: cols[i % 2], u: .8 });
    const u0 = i / 9, u1 = (i + 1) / 9, f = (u, v) => { const X = (u - .5) * w * 1.03, Z = (v - .5) * d * 1.04, t = 1 - abs(v * 2 - 1), s = sin(u * PI) * .14; return [X, 2.88 + 1.25 * t ** 1.1 - s * (1 - t) - .10 * sin(t * PI), Z]; }; g.surf((u, v) => f(mix(u0, u1, u), 1 - v), 2, 10, { size: [1, 6], thick: .012 });
    for (const b of [0, 1]) g.surf((u, v) => { const p = f(mix(u0, u1, u), b); return [p[0], p[1] - v * (.34 + .07 * sin(u * PI)), p[2] + (b ? .01 : -.01)]; }, 4, 1, { thick: .008 }); }
    // a workbench, tool chest, jacks, a door that has seen better days, an engine on a stand
    g.set({ l: 'timber', c: [.66, .50, .36], u: 1 }); g.push(-2.6, .86, -2.2).box(3.0, .08, .75, .01).pop(); for (const a of [-4.0, -1.2]) for (const b of [-2.5, -1.9]) g.push(a, .42, b).box(.08, .84, .08, .01).pop(); g.set(RED); g.push(1.4, .55, -2.3).box(1.0, 1.05, .55, .03).pop(); g.set(STEEL);
      for (let i = 0; i < 5; i++) g.push(1.4, .22 + i * .19, -2.015).box(.86, .02, .03, .006).pop(); g.set(BLK); for (const a of [1.0, 1.8]) g.push(a, .05, -2.1, 0, 0, PI / 2).cyl(.05, .05, .06, 8).pop(); g.set({ l: 'panel', c: [.30, .34, .40], u: 1, m: .4 }); g.push(3.3, .75, -2.0).box(.62, .5, .5, .06).pop(); g.set(STEEL);
      for (let i = 0; i < 4; i++) g.push(3.1 + i * .13, 1.03, -2.0).cyl(.04, .04, .12, 7).pop(); g.set({ l: 'panel', c: [.8, .6, .12], u: 1 }); g.tube([[3.3, .5, -2.0], [3.3, .08, -2.0]], .05, 6); g.push(3.3, .06, -2.0).box(.9, .08, .7, .01).pop(); g.set({ l: 'panel', c: [.045, .23, .50], u: .5 });
      g.push(-4.2, .52, 1.4, 1.35, -.24).box(1.15, 1.0, .06, .03).pop(); g.set({ l: 'plastic', c: [.05, .05, .05] }); g.push(-2.9, 1.02, -2.25, .3).box(.55, .28, .30, .03).pop(); g.set({ l: 'plastic', c: [.95, .62, .06], r: -.1 }); g.push(-1.7, 1.0, -2.2, -.2).box(.40, .24, .28, .03).pop();
      for (const [a, c] of [[3.9, [.10, .30, .55]], [4.25, [.55, .10, .06]]]) { g.set({ l: 'panel', c, u: .8 }); g.push(a, 0, -2.7).lathe([[.001, 0], [.13, 0], [.13, 1.25], [.09, 1.38], [.03, 1.42], [.03, 1.55]], 10).pop(); } g.pop();
      for (const a of [-1, 1]) for (const b of [-1, 1]) S.post(x + a * w / 2 * .995 + b * d / 2 * .10, z + b * d / 2 - a * w / 2 * .10, .1, { y1: y + 3 }); S.box(x - 2.8, z - 1.9, 3.1, .8, { y1: y + 1, ry: .1, cam: false }); S.box(x + 1.2, z - 2.4, 1.1, .6, { y1: y + 1.1, ry: .1, cam: false });
      S.box(x + 3.1, z - 2.3, .9, .7, { y1: y + 1.1, ry: .1, cam: false });
    for (const [a, b, n] of [[-53.4, 157.6, 5], [-54.0, 158.6, 4], [-53.2, 159.4, 3], [-41.0, 157.2, 4], [-40.4, 158.1, 2]]) { tyres(g, a, b, n); S.post(a, b, .36, { y1: land(a, b) + n * .2, cam: false }); } drum(g, -54.6, 162.2, [.10, .36, .50]); drum(g, -54.9, 163.0, [.75, .30, .08]);
      S.post(-54.7, 162.6, .5, { y1: y + .9, cam: false }); }
  // ---- the gate over the road
  { const s = AT.start, q = at(s), ry = atan2(q.tx, q.tz) + PI, y = q.y; g.push(q.x, y, q.z, ry); g.set(STEEL); const X = 6.6, H = 5.6;
    for (const e of [-1, 1]) { for (const [a, b] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) g.tube([[e * X + a, -.4, b], [e * X + a, H, b]], .035, 5);
    for (let i = 0; i < 9; i++) { const u = i * H / 9, v = (i + 1) * H / 9, k = i % 2 ? 1 : -1; for (const b of [-.22, .22]) g.tube([[e * X - .22 * k, u, b], [e * X + .22 * k, v, b]], .016, 4); for (const a of [-.22, .22]) g.tube([[e * X + a, u, -.22 * k], [e * X + a, v, .22 * k]], .016, 4);
    } } for (const [a, b] of [[0, -.22], [0, .22], [.42, 0]]) g.tube([[-X - .3, H + a, b], [X + .3, H + a, b]], .035, 5); for (let i = 0; i < 22; i++) { const u = mix(-X, X, i / 22), v = mix(-X, X, (i + 1) / 22); g.tube([[u, H, i % 2 ? .22 : -.22], [(u + v) / 2, H + .42, 0], [v, H, i % 2 ? -.22 : .22]], .013, 4); }
    g.set({ l: 'fabric', c: [.86, .13, .05], u: .6 }); g.surf((u, v) => [(u - .5) * 11.4, H - .12 - (1 - v) * 1.15, .26 + .05 * sin(u * 15) * (1 - v)], 22, 3, { size: [11.4, 1.15], thick: .02 });
      for (const f of [0, 1]) { g.push(0, 0, 0, f * PI); letters(g, 'RED MILE RALLY', 0, H - .68, f ? -.20 : .34, .66, { l: 'plastic', c: [1.25, 1.12, .88], r: 0 }, { r: .052 }); g.pop(); } g.pop(); for (const e of [-1, 1]) { const [a, b] = side(s, e * X); S.box(a, b, .7, .7, { y1: y + 5.6, cam: false }); }
    // black and white squares where the clock starts
    for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) { const p = side(s + (j - 1) * .62, -4.3 + i * .62), r = side(s + (j - 1) * .62, -4.3 + (i + 1) * .62), t = side(s + j * .62, -4.3 + (i + 1) * .62), u = side(s + j * .62, -4.3 + i * .62), v = k => [k[0], land(k[0], k[1]) + .035, k[1]];
      g.set({ l: 'plastic', c: (i + j) % 2 ? [1.05, .95, .82] : [.06, .05, .05], r: .3 }); g.quad(v(p), v(r), v(t), v(u)); } }
  // ---- tables outside, flags, tyre walls, odds and ends
  const y = (x, z) => land(x, z); for (const [a, b, c] of [[4.6, 164.4, [[.86, .13, .05], [1.15, 1.02, .8]]], [9.0, 162.6, [[.10, .40, .38], [1.15, 1.02, .8]]]]) { g.push(a, y(a, b), b); cafeTable(g, { top: [.95, .86, .7] }); parasol(g, c, 1.5, 2.5);
    for (let i = 0; i < 3; i++) { const t = i * 2.1 + a; g.push(cos(t) * .95, 0, sin(t) * .95, atan2(-cos(t), -sin(t))); cafeChair(g, i % 2 ? [.10, .40, .38] : [.80, .12, .05]); g.pop(); } g.pop(); S.post(a, b, .55, { y1: y(a, b) + 1.1, cam: false }); W.tables = (W.tables || []).concat([[a, b]]); }
  g.push(3.6, y(3.6, 160.6) + .2, 160.8); bin(g); g.pop(); for (const [a, b, r] of [[-14.6, 161.4, .3], [-13.6, 161.2, -.2], [-36.6, 160.0, .5], [-37.4, 160.9, 1.2]]) { crate(g, a, b, r); } S.box(-14.1, 161.3, 1.9, .7, { y1: Y + .6, cam: false }); crate(g, -14.2, 161.3, .1, .7, .4, .5, Y + .5);
  // feather flags along the road and a string of bunting from the gate to the sign
  W.flagAt = []; for (const [s, d, c] of [[-34, -7.6, [.86, .13, .05]], [-22, -7.8, [1.1, .72, .10]], [-10, -8.2, [.10, .44, .42]], [22, -7.8, [.86, .13, .05]], [34, -7.6, [1.1, .72, .10]], [-28, 7.4, [.10, .44, .42]], [-14, 7.4, [.86, .13, .05]], [16, 7.4, [1.1, .72, .10]], [30, 7.4, [.10, .44, .42]]]) { const [a, b] = side(s, d), h = y(a, b);
    g.set(STEEL); g.tube(curve([[a, h - .2, b], [a, h + 2.6, b], [a - .10, h + 3.6, b], [a - .55, h + 4.1, b]], 12), t => .028 - .016 * t, 5, { keep: 1 }); fl.set({ l: 'fabric', c, u: .8 }); const st = fl.p.length / 3; fl.push(a, h, b, PI + .25);
    fl.surf((u, v) => { const yy = .9 + 3.0 * v, back = v > .8 ? .55 * ((v - .8) / .2) ** 1.5 : 0, w = .72 * (1 - .45 * v) * (v > .92 ? 1 - (v - .92) * 7 : 1); return [back + .02 + u * w, yy + .10 * sin(u * 2), .05 * sin(u * 5 + v * 4)]; }, 4, 10, { size: [.7, 3], thick: .008, col: u => [c[0], c[1], c[2], u] }); fl.pop(); void st;
    S.post(a, b, .08, { y1: h + 3, cam: false }); W.flagAt.push([a, b]); }
  { const pen = [[-1, .05], [1, .05]], tri = (a, b, s, n) => { const L = sag(a, b, s, n); g.set({ l: 'plastic', c: [.5, .45, .4] }); g.tube(L, .008, 3);
    for (let i = 0; i < n; i++) { const p = L[i].map((v, k) => (v + L[i + 1][k]) / 2), dx = b[0] - a[0], dz = b[2] - a[2], l = hypot(dx, dz); const c = [[.86, .13, .05], [1.15, 1.02, .80], [.10, .44, .42], [1.1, .72, .10]][i % 4]; fl.set({ l: 'fabric', c, u: 1 }); const st = fl.p.length / 3, ux = dx / l * .15, uz = dz / l * .15;
    for (const [q, w] of [[-1, 0], [1, 0], [0, 1]]) fl.v(p[0] + ux * q, p[1] - .34 * w, p[2] + uz * q, -dz / l, 0, dx / l, q, w, [c[0], c[1], c[2], w], w); fl.i.push(st, st + 2, st + 1); } }; void pen; const q = side(0, -6.6); tri([q[0], q[2].y + 5.5, q[1]], [PLACES.sign[0], land(...PLACES.sign) + 7.4, PLACES.sign[1]], 1.3, 40);
    tri([q[0], q[2].y + 5.5, q[1]], [PLACES.tent[0] + 4.2, land(...PLACES.tent) + 3.0, PLACES.tent[1] + 3.4], .7, 18); }
  for (const [s, d, n] of [[40, -8.2, 2], [42.0, -8.4, 3], [44.2, -8.4, 2], [-44, 7.0, 3], [-46, 7.2, 2], [44, 7.2, 3], [46, 7.0, 2]]) { const [a, b] = side(s, d); tyres(g, a, b, n, { paint: 1 }); S.post(a, b, .36, { y1: land(a, b) + n * .2, cam: false }); }
  // straw bales with tape between, to stand behind
  for (const [s0, s1, d] of [[-30, -8, -6.6], [16, 34, -6.9], [-26, 26, 6.7]]) for (let s = s0; s <= s1; s += 2.7) { const [a, b, q] = side(s, d); bale(g, a, land(a, b), b, atan2(q.tx, q.tz) + PI / 2 + .12 * sin(s)); S.box(a, b, .62, 1.4, { ry: atan2(q.tx, q.tz), y1: land(a, b) + .6, cam: false }); }
}
// a straw bale: rounded, a little out of true, stalks sticking out of it, and its two strings
export function bale(g, x, y, z, ry) {
  const k = .86 + .24 * ((x * .73 + z * .41) % 1 + 1) % 1, e = x * 3.1 + z; g.push(x, y + .27, z, ry); g.set({ l: 'timber', c: [1.32 * k, .98 * k, .50 * k], u: 1.7, r: .25 });
  g.surf((u, v) => { const a = u * 2 * PI, q = (v - .5) * PI, sq = (c, p) => Math.sign(c) * Math.abs(c) ** p, r = 1 + .035 * sin(a * 5 + e) + .03 * sin(q * 7 + a * 3 + e); return [sq(cos(a), .32) * sq(cos(q), .30) * .69 * r, sq(sin(q), .34) * .285 * r, -sq(sin(a), .32) * sq(cos(q), .30) * .30 * r]; }, 14, 5, { both: false, size: [3.6, 1.1], col: (u, v) => [...g.s.c, .55 + .45 * v] });
  g.set({ l: 'fabric', c: [.80, .25, .10], u: 2 }); for (const q of [-.34, .34]) g.tube([[q, -.27, .30], [q, .27, .305], [q, .292, 0], [q, .27, -.305], [q, -.27, -.30]], .012, 3); g.set({ l: 'plastic', c: [1.25 * k, .92 * k, .46 * k], r: .3 }); for (let i = 0; i < 6; i++) { const a = i * 2.4 + e, px = .60 * sin(a * 1.7), up = i % 3 ? .27 : -.24, s = i % 2 ? 1 : -1; g.tube([[px, up, s * (up > 0 ? .16 : .28)], [px + .10 * cos(a), up + (up > 0 ? .07 : .01), s * (.30 + .10 * sin(a) ** 2)]], .006, 3); } g.pop(); }
void noise; void sm;
// the diner's room with its lamps turned up, so that it reads as lit against a bright desert and glows at dusk
export function lampsOn(W) { const m = W.mat({ rooms: 1 }), a = 'col=mix(in_*(1.-fr)*.94+'; if (!m.fragmentShader.includes(a)) throw new Error('the surface shader changed: stop.js needs a look'); m.fragmentShader = m.fragmentShader.replace(a, 'in_*=vec3(5.6,2.9,1.15); in_/=1.+in_*.55; ' + a); return m; }
// and what falls out of its windows after dark: a warm patch on the sand before each of them
export function spill(W) {
  const [x, z] = PLACES.diner, rows = [0, .8, 1.32, 1.36, 2.2, 3.4, 5, 7.2, 10], P = [], I = [], N = 20; rows.forEach((d, j) => { for (let i = 0; i <= N; i++) { const a = x - 11 + 22 * i / N, b = z + 3.62 + d; P.push(a, j < 3 ? 2.60 : max(land(a, b), 0) + .05, b); if (j && i) { const k = j * (N + 1) + i; I.push(k, k - N - 1, k - 1, k - 1, k - N - 1, k - N - 2); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uGain: W.R.U.uGain, uK: { value: 0 } }, vertexShader: `out vec2 q; void main(){ q=position.xz-vec2(${x.toFixed(2)},${(z + 3.62).toFixed(2)}); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: 'precision highp float; in vec2 q; uniform float uK,uGain; out vec4 o; void main(){ float a=0.,w=.85+q.y*.30; float X[6]=float[6](-5.6,-3.1,-.6,1.5,3.65,6.0); for(int i=0;i<6;i++){ float e=(q.x-X[i])/w; a+=exp(-e*e*e*e)*(i==3?.8:1.); } a*=exp(-q.y*.27)*smoothstep(10.,5.,q.y)*smoothstep(11.,8.5,abs(q.x))/(.8+.2*w); o=vec4(vec3(.60,.27,.095)*a*uK*1.9*uGain,0.); }' })); m.renderOrder = 4; m.visible = false; m.userData.noRain = m.userData.noMirror = true; W.root.add(m); return m;
}
