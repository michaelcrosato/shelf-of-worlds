// What you notice at speed: a leaning fence that runs beside you for a while, a dead tree with three black birds in it that take off as you pass, a dirt track to a railway crossing whose lamps blink
// and whose arm comes down for the goods train, and dust devils that wander over the flats.
import { THREE } from '../../engine/world.js';
import { Geo, random } from '../../engine/gfx/geo.js';
import { COMMON } from '../../engine/gfx/glsl.js';
import { dead } from './plants.js';
import { dustAt } from './soil.js';
import * as P from './plan.js';
const { sin, cos, PI, max, min, abs, hypot, atan2 } = Math, { side, land, RAIL, rock, river } = P, WOOD = { l: 'timber', c: [.60, .47, .38], u: .8 };
export const SPUR = P.CROSS;
// [from, to, metres beside the road, how many wires are left]
const FENCES = [[104, 158, 9.5, 2], [1556, 1618, 10, 2], [1932, 2036, -9.5, 3], [1812, 1846, -10, 1], [812, 838, 9.5, 2]], TREES = [[1948, 13, .9], [330, -12, .8], [1008, -12, .85]];
export function roadside(W, g) {
  for (const [s0, s1, d, wires] of FENCES) { const R = random(s0), n = Math.round((s1 - s0) / 4.4), top = []; for (let i = 0; i <= n;
    i++) { const [x, z, q] = side(s0 + (s1 - s0) * i / n, d + .5 * sin(i * 1.3)), y = land(x, z), down = R() < .10 && i && i < n, rx = R(-.10, .10) + (down ? 1.1 : 0), rz = R(-.12, .12), h = R(1.05, 1.3); g.set({ ...WOOD, c: WOOD.c.map(v => v * R(.7, 1.15)) }); g.push(x, y - .12, z, q.ry + R(-.2, .2), rx, rz);
    g.block(.11, h + .12, .10, { t: true }); top.push([1, .72, .44].map(k => { const v = new THREE.Vector3(0, h * k + .06, 0).applyMatrix4(g.m); return [v.x, v.y, v.z]; })); g.pop(); }
    g.set({ l: 'plastic', c: [.20, .15, .12], r: .1, m: .4 }); for (let i = 1; i < top.length; i++) for (let k = 0; k < wires; k++) { if (R() < .12) continue; const a = top[i - 1][k], b = top[i][k]; g.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .05 - .12 * R(), (a[2] + b[2]) / 2], b], .009, 3, { keep: 1 }); } }
  W.trees = TREES.map(([s, d, k], i) => { const [x, z, q] = side(s, d), y = land(x, z); g.push(x, y, z, i * 2.1 + .4, 0, 0, k * 1.5); const D = dead(3), tips = [];
    /* the ends of its highest branches are where birds sit */ { const V = Array.from({ length: D.p.length / 3 }, (_, e) => [D.p[e * 3], D.p[e * 3 + 1], D.p[e * 3 + 2]]).sort((a, b) => b[1] - a[1]); for (const v of V) if (tips.length < 3 && tips.every(t => hypot(t[0] - v[0], t[1] - v[1], t[2] - v[2]) > .55)) tips.push(v);
    } const at = tips.map(v => { const q = new THREE.Vector3(...v).applyMatrix4(g.m); return [q.x, q.y + .10, q.z]; }); g.add(D, [.46, .38, .33]).pop(); W.space.post(x, z, .28, { y1: y + 3 }); return { x, y, z, k, ry: q.ry, at }; });
  crossing(W, g);
}
// where the track meets the rails: boards to drive over, a crossed sign and an arm on each side
function crossing(W, g) {
  const { x, z } = SPUR, ry = atan2(1, (RAIL.z(x + 1) - RAIL.z(x - 1)) / 2), y = RAIL.y; g.push(x, y, z, ry); for (let i = 0; i < 9; i++) { const a = -1.9 + i * .46; if (abs(abs(a) - .72) < .12) continue; g.set({ ...WOOD, c: [.52, .41, .33].map(v => v * (.85 + .3 * ((i * .37) % 1))) }); g.push(a, .06, 0, PI / 2).box(5.2, .10, .40, .012).pop(); } g.pop();
  W.arms = [-1, 1].map(e => { const px = x + e * 3.9, pz = RAIL.z(px) + e * 4.2, h = land(px, pz); g.set({ l: 'plastic', c: [.86, .84, .78], r: .1 }); g.push(px, h - .2, pz).block(.13, 3.2, .13).pop(); g.set({ ...WOOD, c: [.9, .88, .82] });
    for (const r of [.72, -.72]) { g.push(px, h + 2.75, pz + e * .10, 0, 0, r).box(1.35, .20, .035, .01).pop(); } g.set({ l: 'plastic', c: [.04, .04, .045] }); g.push(px, h + 2.05, pz + e * .06).box(.92, .26, .08, .02).pop(); g.push(px, h + .55, pz).box(.34, .6, .34, .03).pop(); W.space.post(px, pz, .22, { y1: h + 3 });
    return { x: px, y: h + 1.0, z: pz, e }; });
  // the arms and the lamps move, so they are made apart
  const a = new Geo(3); for (let i = 0; i < 7; i++) { a.set({ l: 'plastic', c: i % 2 ? [.80, .12, .06] : [.88, .86, .80], r: .1 }); a.push(-.55 - i * .9, 0, 0).box(.9, .11, .05, 0).pop(); } a.set({ l: 'plastic', c: [.10, .10, .11] }); a.push(.5, 0, 0).box(.8, .30, .16, .02).pop();
    W.armM = W.R.add(new THREE.InstancedMesh(a.geometry(), W.mat({ bump: .3 }), 2), { actor: true, cast: true }); W.armM.frustumCulled = false; W.armM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const l = new Geo(4); l.set({ l: 'plastic', c: [1.6, .16, .06], g: 7 }); for (const f of [1, -1]) l.push(0, 0, f * .055).sphere(.095, 8, 6).pop(); const lg = l.geometry(); lg.setAttribute('iTint', new THREE.InstancedBufferAttribute(new Uint8Array(16).fill(180), 4, true));
    W.blink = W.R.add(new THREE.InstancedMesh(lg, W.mat({ tint: 1 }), 4), { cast: false }); W.blink.frustumCulled = false; const M = new THREE.Matrix4(); W.arms.forEach((p, i) => [-1, 1].forEach((s, k) => W.blink.setMatrixAt(i * 2 + k, M.makeTranslation(p.x + s * .32, p.y + 1.05, p.z + p.e * .10)))); W.arm = { k: 0, bell: 0 };
}
// ---- birds: they sit until something comes close and fast, go round once or twice high up, and come back
function birds(W) {
  const b = new Geo(5), w = new Geo(6), C = [.035, .030, .036], one = (g, P) => { g.surf((u, v) => P(u, v), 6, 5, { both: false }); }; b.set({ l: 'fabric', c: C, u: 2 }); one(b, (u, v) => { const a = v * 2 * PI, t = u, r = .11 * Math.sqrt(max(0, sin(PI * min(1, t * .94 + .03)))) * (t > .72 ? .62 : 1), z = -.28 + t * .56;
    return [cos(a) * r, sin(a) * r * .9 + (t > .72 ? .035 : 0), z]; }); b.push(0, .0, -.36, 0, -.05).box(.13, .015, .24, 0).pop(); b.set({ l: 'plastic', c: [.62, .20, .14] }); b.push(0, .045, .27).sphere(.042, 6, 5).pop(); b.set({ l: 'plastic', c: [.75, .68, .55] }); b.push(0, .035, .325, 0, .3).box(.02, .025, .06, 0).pop();
  w.set({ l: 'fabric', c: C, u: 2 }); for (const f of [1, -1]) for (let i = 0; i < 4; i++) { const x0 = i * .17, x1 = x0 + .19, c0 = .30 - i * .03, c1 = i === 3 ? .12 : .27 - i * .03, q = [[x0, .002 * f, .12 - i * .01], [x1, .002 * f, .11 - i * .02], [x1, .002 * f, .11 - c1], [x0, .002 * f, .12 - c0]]; f > 0 ? w.quad(q[3], q[2], q[1], q[0]) : w.quad(q[0], q[1], q[2], q[3]); }
  const mat = W.mat({ bump: .3 }), mk = (g, n) => { const m = W.R.add(new THREE.InstancedMesh(g.geometry(), mat, n), { actor: true, cast: true }); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m; }; const L = [];
    W.trees.forEach((t, i) => { t.at.forEach(([x, y, z], j) => L.push({ x, y, z, h: { x, y, z }, a: i * 2.1 + j * 3.7, fly: 0, t: j * .3, j, tree: t, bank: 0 })); }); W.ravens = { body: mk(b, L.length), wing: mk(w, L.length * 2), L };
}
// ---- dust devils: a turning funnel of dust, drawn as three walls of moving grain
function devils(W) {
  const R = W.R, N = R.quality.grass < .3 ? 2 : 3, nu = 14, nv = 7, p = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(i / nu, j / nv, 0); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
    } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(idx); g.instanceCount = N;
  const A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', A); g.setAttribute('aB', B);
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uTime: R.U.uTime, uWind: R.U.uWind, uGain: R.U.uGain, uSunCol: R.U.uSunCol, uSkyUp: R.U.uSkyUp, uSunDir: R.U.uSunDir },
    vertexShader: COMMON + `in vec4 aA,aB; out vec3 vN,vC; out vec2 vQ; out float vK,vD; void main(){ float a=position.x*6.2832,h=position.y,H=aB.w; float r=(.62+.9*h*h+.9*pow(h,3.))*(H/10.)*(1.+.25*sin(a*2.+uTime*3.+h*7.)); float lean=h*h*H*.18;
      vec3 w=vec3(aA.x+cos(a)*r+lean*sin(uTime*.7+aA.w)+.5*sin(h*5.-uTime*2.3+aA.w)*h,aA.y-.15+h*H,aA.z+sin(a)*r+lean*cos(uTime*.5+aA.w)+.5*cos(h*4.-uTime*2.1)*h); vN=vec3(cos(a),0.,sin(a)); vQ=vec2(position.x,h); vC=aB.rgb; vK=aA.w; vD=length(cameraPosition-w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: COMMON + `in vec3 vN,vC; in vec2 vQ; in float vK,vD; out vec4 o; uniform float uGain; uniform vec3 uSunCol,uSkyUp,uSunDir; void main(){ float u=vQ.x*7.,s=uTime*2.6; vec2 q=vec2(mod(u-s-vQ.y*3.5,7.),vQ.y*4.-uTime*.8);
      float e=vn(vec2(q.x,q.y)+vK)*.6+vn(vec2(q.x*3.,q.y*2.3)+vK*2.)*.4,seam=smoothstep(0.,.5,min(q.x,7.-q.x)); float a=smoothstep(.34,.80,e)*seam*smoothstep(1.,.55,vQ.y)*smoothstep(-.02,.10,vQ.y); a=max(a,smoothstep(.16,.02,vQ.y)*.5*e); a*=.85*smoothstep(3.,14.,vD)*smoothstep(330.,220.,vD);
      vec3 c=vC*(uSunCol*(.35+.4*max(0.,dot(vN,uSunDir)))+uSkyUp*1.0); o=vec4(c*uGain,a); }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 16; M.userData.noRain = M.userData.noMirror = true; R.fx.add(M); W.devils = { A, B, L: Array.from({ length: N }, (_, i) => ({ x: 0, z: 0, t: 1e3, life: 0, i, h: 13 + i * 3.5 })) };
}
export function setOut(W) { birds(W); devils(W); }
const M = new THREE.Matrix4(), Q = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3();
export function roadStep(W, dt) {
  const T = W.t, S = W.sound;
  // nothing of this is drawn while it is a long way off
  { const n = W.trees.some(t => W.afar(t.x, t.z) < 190), c = W.afar(SPUR.x, SPUR.z) < 230; W.ravens.body.visible = W.ravens.wing.visible = n; W.armM.visible = W.blink.visible = c; }
  // birds
  { const { L, body, wing } = W.ravens; L.forEach((b, i) => { const c = W.nearest(b.tree.x, b.tree.z), d = hypot(c.x - b.tree.x, c.z - b.tree.z), v = W.F?.speed || 0; b.t += dt; if (!b.fly && (d < 9 || d < 24 && v > 7)) { b.fly = .001; b.t = -b.j * .22; b.side = b.j & 1 ? 1 : -1; if (!b.j) S.play('wings', { x: b.x, z: b.z, k: .8 }); } let flap = 0, open = 0;
      if (b.fly) { if (b.t > 0) b.fly = min(1, b.t / 26); const u = b.fly, r = 26 * sin(PI * min(1, u * 1.02)) ** .7, a = b.a + u * PI * 4 * b.side, x = b.h.x + sin(a) * r - sin(b.a) * r * .3, z = b.h.z + cos(a) * r - cos(b.a) * r * .3, y = b.h.y + 15 * sin(PI * u) ** .8; if (b.t > 0) { const dx = x - b.x, dz = z - b.z;
        if (hypot(dx, dz) > .002) b.ry = atan2(dx, dz); b.x = x; b.y = y; b.z = z; } open = min(1, max(0, b.t) * 4, (1 - u) * 26); flap = (u < .25 || u > .8 ? 1 : .22 + .3 * max(0, sin(b.t * 1.1 + b.j))) * sin(b.t * 13 + b.j) * .75 * open; b.bank = -.35 * b.side * sin(PI * u); if (u >= 1 && d > 20) { b.fly = 0; b.t = 0;
        } } else { b.ry = b.a + .5 * sin(T * .3 + b.j * 2); b.bank = 0; }
      const k = 1.5; M.makeRotationFromEuler(E.set(b.fly ? 0 : -.55, b.ry || 0, b.fly ? b.bank : 0)); M.setPosition(b.x, b.y, b.z); M.scale(V.set(k, k, k)); body.setMatrixAt(i, M); for (const s of [0, 1]) { const e = s ? -1 : 1; Q.makeRotationFromEuler(E.set(0, s ? PI : 0, flap)); Q.setPosition(e * .05, .05, 0);
        if (s) { Q.makeScale(-1, 1, 1); const r = new THREE.Matrix4().makeRotationZ(-flap); Q.premultiply(r); Q.setPosition(-.05, .05, 0); } Q.scale(V.set(max(.001, open), max(.001, open), max(.001, open))); wing.setMatrixAt(i * 2 + s, Q.premultiply(M)); } }); body.instanceMatrix.needsUpdate = wing.instanceMatrix.needsUpdate = true; }
  // the crossing: the arm is down while any of the train is near it
  { const a = W.arm, t = W.train, x = SPUR.x, len = t.list.length * t.gap, on = x > t.x - len - 14 && x < t.x + 95; a.k = max(0, min(1, a.k + (on ? dt : -dt) / 3)); const e = a.k * a.k * (3 - 2 * a.k), b = on ? (T * 2.2 | 0) % 2 : -1, near = hypot(W.me.x - x, W.me.z - SPUR.z) < 90; if (b !== a.was) { a.was = b;
    const c = W.blink.geometry.attributes.iTint; for (let i = 0; i < 4; i++) c.array[i * 4 + 3] = (i & 1) === b ? 255 : 4; c.needsUpdate = true; if (on && near && b >= 0) S.play('bell', { x, z: SPUR.z, k: .30 }); }
    if (a.k !== a.at) { a.at = a.k; W.arms.forEach((p, i) => { M.makeRotationFromEuler(E.set(0, i ? PI : 0, 0)); Q.makeRotationZ(-(1 - e) * 1.36); M.multiply(Q); M.setPosition(p.x - p.e * .0, p.y, p.z - p.e * .16); W.armM.setMatrixAt(i, M); }); W.armM.instanceMatrix.needsUpdate = true; } }
  // dust devils: each lives half a minute somewhere ahead of whoever is nearest, and then another gets up elsewhere
  { const { A, B, L } = W.devils; for (const d of L) { d.t += dt; if (d.t > d.life) { if ((d.wait = (d.wait ?? d.i * 6 + 2) - dt) > 0) { B.array[d.i * 4 + 3] = 0; continue; } d.wait = 5 + 7 * Math.random();
    const q = P.onRoad(W.me.x, W.me.z, {}), s = (q ? q.s : 0) + 60 + 90 * Math.random(), [x, z] = side(s, (Math.random() < .5 ? -1 : 1) * (24 + 40 * Math.random())), r = river(x, z); if (rock(x, z) < 9 || r && r.d < 8) { d.wait = .5; continue; } d.x = x; d.z = z; d.t = 0; d.life = 22 + 14 * Math.random(); d.vx = 1.2 + Math.random();
    d.vz = Math.random() - .5; }
      const nx = d.x + (d.vx + 1.3 * sin(T * .4 + d.i * 3)) * dt, nz = d.z + (d.vz + 1.3 * cos(T * .33 + d.i)) * dt; if (rock(nx, nz) > 5) { d.x = nx; d.z = nz; } const k = min(1, d.t / 4, (d.life - d.t) / 4), c = dustAt(d.x, d.z, [.84, .46, .29]); A.array.set([d.x, land(d.x, d.z), d.z, d.i * 7.3], d.i * 4);
        B.array.set([c[0], c[1], c[2], d.h * k], d.i * 4); } A.needsUpdate = B.needsUpdate = true; }
}

