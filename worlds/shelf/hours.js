// The light in the room: lamps and fire worked out once into a grid, the two windows in a second one that takes the colour of the hour, and the hour itself. Outside it is as late as it is
// where the player is, by the device's own clock; whether it rains or snows is the luck of the date. The menu has the others.
import * as THREE from 'three';
import { makeLighting, useLighting } from '../../engine/gfx/lightgrid.js';
import { Geo, random } from '../../engine/gfx/geo.js';
import { COMMON } from '../../engine/gfx/glsl.js';
import { ROOM as R, ROUND, DORMER, SHELF, STAND, DESK, STOVE, CABINET, CHAIR, CASE, SEAT, top } from './plan.js';
const { max, min, sin, cos, PI } = Math;
export function* lamps(W, models) {
  const L = [], add = (p, c, i, o = {}) => L.push({ p, c, i, r: .12, ...o }), box = (x0, y0, z0, x1, y1, z1) => ({ b: [x0, y0, z0, x1, y1, z1] });
  for (const q of models) { const n = q.at.ry ? [-.8, -.5, 0] : [0, -.5, .8], e = q.at.ry ? [-.16, 0] : [0, .16]; add([q.at.x + e[0], q.at.y + .36, q.at.z + e[1]], q.lamp, .15, { r: .16 }); void n; }
 add([STAND.x, 1.26, STAND.z], [1, .62, .32], .70, { r: .16 }); add([DESK.x - .52, DESK.y + .25, DESK.z + .08], [1, .74, .44], .42, { n: [.1, -1, -.1] }); add([DESK.x - .52, DESK.y + .40, DESK.z + .06], [.28, 1, .46], .10); add([STOVE.x, .42, STOVE.z - .36], [1, .42, .15], .70, { n: [0, .15, -1], r: .2 });
    add([CABINET.x, CABINET.h - .06, R.z1 - .30], [1, .72, .42], .16, { n: [0, -1, -.4] });
  for (const [x, z] of [[-2.3, -.45], [-.3, -.4], [2.0, -.4]]) add([x, 2.62, z], [1, .66, .38], .26, { r: .5 }); add([3.9, 1.7, 2.3], [1, .62, .34], .12, { r: .3 });
 const S = [box(-5.5, -1, -4, 5.5, .02, 4), box(R.x0 - 1, 0, -4, R.x0, 4, ROUND.z - ROUND.r), box(R.x0 - 1, 0, ROUND.z + ROUND.r, R.x0, 4, 4), box(R.x0 - 1, 0, -1, R.x0, ROUND.y - ROUND.r, 1), box(R.x0 - 1, ROUND.y + ROUND.r, -1, R.x0, 4, 1), box(R.x1, 0, -4, R.x1 + 1, 4, 4), box(-5, 0, -4, 5, 4, R.z0),
    box(-5, 0, R.z1, DORMER.x0 + .1, 4, 4), box(DORMER.x1 - .1, 0, R.z1, 5, 4, 4), box(DORMER.x0, 0, R.z1, DORMER.x1, DORMER.y0, 4), box(DORMER.x0, DORMER.y1, R.z1, DORMER.x1, 4, 4), box(DORMER.x0, DORMER.ceil, 1.9, DORMER.x1, 4, 4),
   box(SHELF.x0, SHELF.y - .06, R.z0, R.x1, SHELF.y - .005, R.z0 + SHELF.d), box(SHELF.x0, 0, R.z0, R.x1, SHELF.y - .06, R.z0 + .42), box(R.x1 - SHELF.d, 0, R.z0, R.x1, SHELF.y - .005, SHELF.z1), box(DESK.x - DESK.w / 2, DESK.y - .05, DESK.z - DESK.d / 2, DESK.x + DESK.w / 2, DESK.y - .01, R.z1),
      box(CASE.x - .2, 0, CASE.z - .85, CASE.x + .15, CASE.h, CASE.z + .85), box(SEAT.x - .4, 0, SEAT.z - 1.1, SEAT.x + .36, .5, SEAT.z + 1.1), box(CHAIR.x - .3, 0, CHAIR.z - .3, CHAIR.x + .34, .34, CHAIR.z + .36), box(STOVE.x - .4, .7, STOVE.z - .26, STOVE.x + .4, 1.3, STOVE.z + .3)];
  for (let z = R.z0; z < R.z1; z += .5) { const y = min(top(z), top(z + .5)) + .16, parts = z + .25 > DORMER.z ? [[-5, DORMER.x0], [DORMER.x1, 5]] : [[-5, 5]]; for (const [a, b] of parts) S.push(box(a, y, z, b, y + 1, z + .5)); }
 const cell = .30, grid = { cell, org: [-4.80, .10, -3.30], n: [33, 13, 23], bounce: .48, rays: 12, sky: [0, 0, 0] }, win = []; for (const [a, b] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) win.push({ p: [R.x0 - .02, ROUND.y + b, ROUND.z + a], c: [1, 1, 1], i: .62, r: .3, n: [1, -.12, 0] });
    for (const a of [-.45, 0, .45]) win.push({ p: [2.2 + a, 1.52, R.z1 - .02], c: [1, 1, 1], i: .40, r: .3, n: [0, -.15, -1] });
  const li = makeLighting({ lights: L, solids: S, reach: 14, grid }), lw = makeLighting({ lights: win, solids: S, reach: 14, grid: { ...grid, rays: 8 } }); for (const q of [li, lw]) for (const f of q.build()) { void f; yield; }
  // no lamp light beyond the walls: what lies outside the grid reads its outermost cells, and the haze over the roofs would shine
  { const [a, b, c] = grid.n; for (const q of [li, lw]) for (let k = 0, o = 0; k < c; k++) for (let j = 0; j < b; j++) for (let i = 0; i < a; i++, o += 12) if (!i || !k || i === a - 1 || k === c - 1 || j === b - 1) q.base.fill(0, o, o + 12); }
  useLighting(W.R, li); const vol = ['uVolR', 'uVolG', 'uVolB', 'uVolC'].map(k => W.R.U[k].value), H = THREE.DataUtils.toHalfFloat, n = grid.n[0] * grid.n[1] * grid.n[2]; W.lit = '';
  // k: how bright the lamps are; w: the colour of the light that comes in
 W.light = (k, w) => { const id = [k, ...w].map(v => v.toFixed(3)).join(); if (id === W.lit) return; W.lit = id; const a = vol.map(t => t.image.data);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const o = i * 12 + c * 4; for (let e = 0; e < 4; e++) { const h = H(li.base[o + e] * k + lw.base[o + e] * w[c]); a[c][i * 4 + e] = h; if (!e) a[3][i * 4 + c] = h; } } for (const t of vol) t.needsUpdate = true; };
}
// ---- the hours. win: the light through the panes. house: how many windows are lit outside
const HOUR = {
 dawn: { name: 'First light', help: 'The sky just going pink behind the chimneys.', set: { win: [1.05, .72, .74], lamp: .92, rain: 0, snow: 0, house: .5 },
    look: { haze: { sun: [.17, .085, .05, .5] }, sunCol: [1.9, .95, .55], sky: { zen: [.20, .26, .46], hor: [1.0, .56, .42], gnd: [.10, .09, .12], glow: [1.0, .45, .22], disk: [30, 18, 9], sun: [-.86, .40, .20], k: [4.4, 7, 5, 9], moon: 0, stars: 0,
    clouds: { cover: .44, tall: .5, thick: .7, lit: [1.5, .86, .66], dark: [.36, .30, .42], seed: 5, drift: .0003 } } } },
 day: { name: 'Broad day', help: 'Light on the floorboards, and dust in it.', set: { win: [1.5, 1.75, 2.0], lamp: .82, rain: 0, snow: 0, house: 0 },
    look: { haze: { sun: [.15, .13, .10, .5] }, sunCol: [2.9, 2.5, 1.9], sky: { zen: [.16, .32, .68], hor: [.60, .74, .92], gnd: [.24, .25, .26], glow: [.4, .36, .26], disk: [50, 46, 38], sun: [-.80, .58, .12], k: [3.4, 8, 5, 9], moon: 0, stars: 0,
    clouds: { cover: .48, tall: .8, thick: .9, lit: [2.0, 1.95, 1.9], dark: [.55, .62, .76], seed: 3, drift: .0004 } } } },
 dusk: { name: 'Blue hour', help: 'One bright strip left in the west, and the windows coming on.', set: { win: [.26, .42, 1.05], lamp: 1, rain: 0, snow: 0, house: 1 },
    look: { haze: { sun: [.026, .016, .020, .5] }, sunCol: [.42, .22, .20], sky: { zen: [.016, .044, .175], hor: [.085, .125, .34], gnd: [.02, .025, .05], glow: [.40, .17, .06], disk: [0, 0, 0], sun: [-.93, .34, .10], k: [5.4, 5, 7, 9], moon: 0, stars: .25,
    clouds: { cover: .42, tall: .4, thick: .6, lit: [.17, .15, .27], dark: [.030, .046, .13], seed: 8, drift: .0003 } } } },
 night: { name: 'Night', help: 'The moon in the round window.', set: { win: [.13, .20, .46], lamp: 1.04, rain: 0, snow: 0, house: .8 },
    look: { haze: { sun: [.012, .018, .030, .5] }, sunCol: [.17, .24, .40], sky: { zen: [.007, .014, .046], hor: [.030, .050, .110], gnd: [.008, .01, .02], glow: [.05, .07, .12], disk: [5, 5.4, 6], diskSize: .9993, sun: [-.86, .50, .08], k: [4, 60, 6, 9], moon: 1, stars: 1,
    clouds: { cover: .30, tall: .4, thick: .5, lit: [.10, .13, .22], dark: [.02, .026, .05], seed: 6, drift: .0003 } } } }
};
const wet = (h, snow) => ({ ...HOUR[h], set: { ...HOUR[h].set, rain: snow ? 0 : 1, snow: snow ? 1 : 0, win: HOUR[h].set.win.map((v, i) => v * [.62, .72, .86][i]) },
  look: { haze: { sun: [...HOUR[h].look.sunCol.map(v => v * .012), .3] }, sunCol: HOUR[h].look.sunCol.map(v => v * .06),
  sky: { ...HOUR[h].look.sky, disk: [0, 0, 0], stars: 0, glow: HOUR[h].look.sky.glow.map(v => v * .12), zen: HOUR[h].look.sky.zen.map((v, i) => v * [.95, .85, .62][i] + .01), hor: HOUR[h].look.sky.hor.map((v, i) => v * [.42, .56, .70][i] + .01),
  clouds: { ...HOUR[h].look.sky.clouds, cover: .72, lit: HOUR[h].look.sky.clouds.lit.map(v => v * .42) } } } });
// which hour and which weather it is now
export function outside(d = globalThis.shelfClock || new Date()) { const h = d.getHours() + d.getMinutes() / 60, m = d.getMonth(), id = h < 5.5 || h >= 21 ? 'night' : h < 8 ? 'dawn' : h < 16.75 ? 'day' : 'dusk', r = random(d.getFullYear() * 372 + m * 31 + d.getDate())(), cold = m === 11 || m < 2;
  return { id, sky: r < .22 ? cold ? 'snow' : 'rain' : '' }; }
export const LOOK = { density: [.012, .01, .10, 0], color: [.006, .006, .010], sun: [.16, .16, .16, .55], reach: 12, sky: 0, lamps: .26 };
export function skies() { const n = outside(), own = n.sky ? wet(n.id, n.sky === 'snow') : HOUR[n.id];
  return { now: { ...own, name: 'As it is outside', help: 'The hour your own clock says.' }, ...HOUR, rain: { ...wet('dusk'), name: 'Rain on the roof', help: 'A good evening to stay in.' }, snow: { ...wet('night', true), name: 'Snow', help: 'Quiet, and the roofs going white.' } }; }

// ---- what the windows look out on: a small town's roofs, their chimneys and lit windows, and hills with a few lights
export function town(W) {
  const g = new Geo(11), lit = new Geo(12), rnd = random(21), roof = (x, y, z, w, d, h, ry, face) => {
   const c = rnd.pick([[.34, .20, .15], [.26, .19, .19], [.38, .25, .17], [.20, .21, .26]]).map(v => v * rnd(.8, 1.15)), b = rnd.pick([[.46, .40, .34], [.40, .32, .26], [.34, .36, .38], [.52, .42, .30]]), r = w * rnd(.42, .62); g.push(x, y, z, ry); g.set({ l: 'plaster', c: b, u: .5 });
      g.push(0, -h, 0).block(w, h, d, { t: false }).pop(); for (const s of [1, -1]) { g.push(0, 0, s * d / 2, s < 0 ? PI : 0); g.quad([-w / 2, 0, 0], [w / 2, 0, 0], [0, r, 0], [0, r, 0]); g.pop(); }
   g.set({ l: 'shingle', c, u: .55 }); const L = Math.hypot(w / 2 + .25, r + .1), a = Math.atan2(r, w / 2); for (const s of [1, -1]) g.push(s * (w / 4 + .06), r / 2, 0, 0, 0, -s * a).box(L, .16, d + .5, 0).pop(); g.set({ l: 'plaster', c: [.34, .17, .12], u: 1 }); const k = rnd(-.3, .3) * d;
      g.push(w * .20, r * .5, k).block(.7, r * .5 + .9, .6).pop(); for (const e of [-.16, .16]) { g.set({ l: 'plaster', c: [.40, .20, .13] }); g.push(w * .20 + e, r + .9, k).cyl(.10, .08, .32, 7).pop(); }
    // windows on the side that faces us, and one or two in the roof
   if (face) { for (let i = 0; i < 2; i++) if (rnd() < .62) { lit.push(x, y, z, ry).push(w / 4 + .06, r / 2, rnd(-.34, .34) * d, 0, 0, -a); lit.set({ l: 'plastic', c: rnd.pick([[1, .64, .28], [1, .76, .46]]), g: rnd(1.2, 2.4) }); lit.push(0, .11, 0).box(.9, .06, .62, 0).pop(); lit.pop().pop();
      } } else if (rnd() < .75) { lit.push(x, y, z, ry); lit.set({ l: 'plastic', c: [1, .66, .30], g: rnd(1.2, 2.4) }); lit.push(0, r * .30, d / 2 + .03).patch([-.30, -.40, 0], [.60, 0, 0], [0, .80, 0]).pop(); lit.pop(); }
   const T = lit; T.push(x, y, z, ry); const side = face ? d : w, m = max(2, Math.round(side / 1.7)); T.push(0, 0, 0, face * PI / 2).push(0, 0, (face ? w : d) / 2 + .03);
      for (let i = 0; i < m; i++) for (let j = 0; j < 3; j++) { const px = (i + .5) / m * side - side / 2, py = -1.15 - j * 1.9, on = rnd() < .62; if (py < -h) continue; const q = on ? T : g;
      if (!on) { g.push(x, y, z, ry).push(0, 0, 0, face * PI / 2).push(0, 0, (face ? w : d) / 2 + .03); } q.set(on ? { l: 'plastic', c: rnd.pick([[1, .62, .26], [1, .74, .42], [1, .52, .20]]), g: rnd(.9, 2.2) } : { l: 'plastic', c: [.05, .07, .10], r: -.2 }); q.patch([px - .32, py - .5, 0], [.64, 0, 0], [0, 1.0, 0]);
      if (!on) g.pop().pop().pop(); } T.pop().pop().pop(); g.pop(); };
 for (let i = 0; i < 5; i++) for (let j = -3; j <= 3; j++) { const w = rnd(4.2, 6), d = rnd(5, 7.4); roof(-13 - i * 8.6 - rnd(0, 2), -3.4 - i * .35 + rnd(-.8, 1.1), j * 7.4 + rnd(-1, 1) + .1, w, d, 9, ...(rnd() < .5 ? [0, 1] : [PI / 2 + rnd(-.1, .1), 0])); } for (let i = 0; i < 3; i++) for (let j = -2; j <= 2;
    j++) roof(2.2 + j * 7.6 + rnd(-1, 1), -3.2 - i * .5 + rnd(-.8, .8), 13 + i * 8.4 + rnd(0, 2), rnd(4.4, 6), rnd(5, 7), 9, PI, 0);
  // a clock tower, and hills
 g.push(-40, -8, 7.4); g.set({ l: 'plaster', c: [.44, .40, .36], u: .4 }); g.block(3.4, 14, 3.4); g.set({ l: 'shingle', c: [.18, .26, .26], u: .5 }); g.push(0, 14, 0, PI / 4).lathe([[2.7, 0], [2.0, .8], [.5, 5.2], [.06, 8.4]], 4, { keep: 1 }).pop(); g.pop(); lit.push(-40 + 1.74, 3.6, 7.4, PI / 2);
    lit.set({ l: 'plastic', c: [1, .86, .60], g: 1.7 }).cyl(1.0, 1.0, .001, 20, 0); lit.lathe([[.001, 0], [.95, 0]].reverse(), 24, { keep: 1 }); lit.pop();
 g.set({ l: 'rock', c: [.12, .15, .17], u: .02 }); g.surf((u, v) => { const a = PI * .5 + u * PI * 1.15, r = 105 + v * 40, h = (6 + 7 * sin(u * 9) + 5 * sin(u * 21 + 2) + 3 * sin(u * 47)) * v; return [sin(-a) * r, -12 + h + v * 6, -cos(a) * r]; }, 60, 2, { size: [200, 40] });
    for (let i = 0; i < 46; i++) { const a = PI * .55 + rnd(0, PI), r = rnd(80, 104); lit.set({ l: 'plastic', c: [1, .72, .40], g: rnd(1.5, 4) }); lit.push(sin(-a) * r, rnd(-9, -4), -cos(a) * r).sphere(.16, 4, 3).pop(); }
  g.set({ l: 'plaster', c: [.10, .11, .12], u: .1 }); g.push(-60, -13, 0).box(110, .2, 160, 0, 40).pop(); g.push(20, -13, 60).box(60, .2, 90, 0, 40).pop();
  const o = { cast: false, material: W.mat({ light: 'sun' }) }; W.town = W.add(g, o); W.townLit = W.add(lit, o);
}
// the fire in the stove: a few tongues that never stand still
export function flames(W) {
 const [x, y, z] = W.fireAt, g = new THREE.BufferGeometry(), P = [], Q = []; for (let i = 0; i < 4; i++) { const a = x + (i - 1.5) * .07, w = .085, d = z - (i % 2) * .03;
    for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(a + u * w, y - .10 + v * (.23 + .05 * (i % 3)), d); Q.push(u, v, i); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array(Q), 3));
 const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uTime: W.R.U.uTime, uWind: W.R.U.uWind, uGain: W.R.U.uGain, uHi: W.fireHi = { value: 1 } }, vertexShader: 'in vec3 aQ; out vec3 vQ; void main(){ vQ=aQ; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
   fragmentShader: COMMON + 'in vec3 vQ; out vec4 o; uniform float uGain,uHi; void main(){ vec2 p=vQ.xy; float t=uTime*1.5+vQ.z*7.3; p.x+=(vn(vec2(p.y*2.6-t*1.5,vQ.z*5.+t*.3))-.5)*.95*p.y; float w=.62*(1.-p.y)*smoothstep(-.05,.18,p.y+.06)*(.75+.5*vn(vec2(t,vQ.z))); float a=smoothstep(w,w*.25,abs(p.x))*smoothstep(1.,.3,p.y+.35*vn(vec2(p.x*3.,p.y*3.-t*2.4))); vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.62,.16),a*a)*a*3.4*uHi; o=vec4(c*uGain,0.); }' });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 12; W.R.fx.add(q); return q;
}
void cos;
