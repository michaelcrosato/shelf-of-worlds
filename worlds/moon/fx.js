// Dust, prints and tracks: what boots, wheels and the jet do to the ground. Also the plants, the slack cable, and the small bars on the screen.
import { THREE } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { Scatter } from '../../engine/gfx/foliage.js';
import { Prints, Grit } from '../../engine/gfx/prints.js';
import * as P from './plan.js';
const { sin, cos, max, min, abs, hypot, PI, random, sqrt } = Math, { land, height } = P, R1 = (a, b) => a + (b - a) * random(), KEEP = 'pw:moon:prints';
export class Fx {
  constructor(W) { this.W = W; const q = W.R.quality.lod; this.k = q < .6 ? .5 : q < .9 ? .8 : 1; this.prints = new Prints(W.R, { height, max: q < .6 ? 2600 : 5200 }); this.old = new Prints(W.R, { height: land, max: 700 }); this.grit = new Grit(W.R, { count: Math.round(1100 * this.k), g: 1.75, lunar: W.lunar }); this.acc = 0; this.t = 0; this.history(); }
  // marks that were here before you: a stone that rolled down the wall, the first visitors round the probe, the crew's coming and going
  history() {
    const o = this.old, R = P.dice(31), tag = {}; for (let i = 0; i <= 74; i++) { const t = i / 74, x = P.BOULDER.x - 2.4 - t * 78 + 5 * sin(t * 7), z = P.BOULDER.z - 1 - t * 36 + 4 * sin(t * 5 + 1); o.line(tag, x, z, 1.15 * (.75 + .25 * abs(sin(i * .8))), 2, .95, .9); }
    const { x, z } = P.PROBE; let a = .67; for (let i = 0; i < 46; i++) { const r = 5.8 - 3.9 * P.sm(i / 12) + .5 * sin(i * .6), k = a + i * .105; o.boot(x + cos(k) * r + R(-.05, .05), z + sin(k) * r, -k - (i < 12 ? .9 : 0) + PI, i & 1, .8); }
    const walk = (x0, z0, x1, z1, wob = .8) => { const l = hypot(x1 - x0, z1 - z0), n = Math.round(l / .74), ry = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) { const t = i / n, s = i & 1 ? .14 : -.14, w = wob * sin(t * 9 + x0);
      o.boot(x0 + (x1 - x0) * t + cos(ry) * (s + w), z0 + (z1 - z0) * t - sin(ry) * (s + w), ry + R(-.12, .12), i & 1, .75); } }; walk(-.4, 6.5, -14, 17); walk(-12.5, 18.5, .8, 6.6); walk(1.2, 7, 8.5, 11); walk(2, 8, 38, 27, 1.6); walk(3, 26, .5, 7); walk(-16, 20, -38, 36, 1.4);
      for (const s of [-1, 1]) { const g = {}; for (let i = 0; i < 46; i++) { const t = i / 45, X = -13.5 - 34 * t + sin(t * 3) * 6, Z = 21 + 34 * t * t; o.line(g, X + s * .95, Z + s * .5, .17, 1, .8, .5); } }
    try { this.prints.load(JSON.parse(localStorage.getItem(KEEP) || '[]')); } catch { /* start clean */ }
  }
  keep() { try { localStorage.setItem(KEEP, JSON.stringify(this.prints.save(700))); } catch { /* nowhere to keep them */ } }
  dusty(x, z) { return P.under(x, z) === 'dust' && this.W.zone !== 'base'; }
  step(a) { const W = this.W, s = (a.foot ? 1 : -1) * .115; if (!this.dusty(a.x, a.z)) return; const x = a.x + cos(a.ry) * s, z = a.z - sin(a.ry) * s; this.prints.boot(x, z, a.ry, !!a.foot); if (a.k > .3) this.grit.burst(x, a.y, z, { n: Math.round((5 + 13 * a.k) * this.k), dir: a.ry, wide: 1.5, speed: .5 + a.k * 1.6, up: .55 + a.k * .5, vx: W.feet.vx * .30, vz: W.feet.vz * .30, soft: .07 }); }
  land(x, y, z, v) { if (!this.dusty(x, z)) return; for (const s of [-1, 1]) this.prints.boot(x + cos(this.W.me.ry) * .13 * s, z - sin(this.W.me.ry) * .13 * s, this.W.me.ry + .15 * s, s > 0); this.grit.burst(x, y, z, { n: Math.round(min(60, 10 + v * 12) * this.k), speed: .5 + v * .55, up: .35 + v * .22, soft: .12, vx: this.W.feet.vx * .25, vz: this.W.feet.vz * .25 }); }
  // cold gas from the pack: bright specks below you, and a ring of dust where it reaches the ground
  jet(dt) { const m = this.W.me, g = this.grit; this.acc += dt * 60 * this.k; const h = m.y - this.W.space.floor(m.x, m.z, m.y); while (this.acc > 1) { this.acc--; for (const s of [-1, 1]) { const x = m.x - sin(m.ry) * .26 + cos(m.ry) * s * .13, z = m.z - cos(m.ry) * .26 - sin(m.ry) * s * .13;
    g.throw(x, m.y + .84, z, this.W.feet.vx + R1(-.5, .5), this.W.feet.vy - R1(3, 5), this.W.feet.vz + R1(-.5, .5), { size: R1(.02, .05), c: [1.1, 1.25, 1.5], soft: true, a: .55 }); } if (h < 3.4 && this.dusty(m.x, m.z)) { const a = R1(0, 6.28), k = 1 - h / 3.4;
    g.throw(m.x + sin(a) * .5, m.y - h + .03, m.z + cos(a) * .5, sin(a) * R1(1.5, 4) * (.4 + k), R1(.3, 1.1), cos(a) * R1(1.5, 4) * (.4 + k), { size: random() < .3 ? R1(.08, .18) : R1(.008, .02), soft: random() < .3, a: .5 }); } } }
  // one rover, every frame
  rover(c, dt, mine) {
    const v = c.speed, g = this.grit, bx = -sin(c.ry), bz = -cos(c.ry); for (const w of c.w) { const dust = w.on && w.name === 'dust'; if (!dust) { this.prints.lift(w); continue; } if (w.i > 1) this.prints.line(w, w.wx, w.wz, .17, 1, 1, .5); if (v < .8 && w.spin < 1 || !mine) continue;
      w.acc = (w.acc || 0) + dt * (min(1, v / 13) * 34 + w.slip * 30) * this.k * (w.i > 1 ? 1 : .55); let n = 5; while (w.acc > 1 && n-- > 0) { w.acc--; const soft = random() < .22, up = R1(.5, 1) * (.8 + v * .16 + w.slip), k = R1(.05, .42);
        g.throw(w.wx + bx * .3 + R1(-.12, .12), w.y + .06, w.wz + bz * .3 + R1(-.12, .12), c.vx * (.45 - k) + bx * R1(0, 1.2) + R1(-.5, .5), up, c.vz * (.45 - k) + bz * R1(0, 1.2) + R1(-.5, .5), { size: soft ? R1(.10, .24) : R1(.007, .024), soft, a: soft ? .24 : .95 }); } if (w.acc > 3) w.acc = 0; } }
  update(dt) { this.prints.update(); this.old.update(); this.grit.update(dt); if ((this.t += dt) > 20) { this.t = 0; this.keep(); } }
}
// ---- a slack cable: points joined by links, laid on the ground, one end held
export class Rope {
  constructor(W, ax, az, bx, bz, n = 16, len = 9) { this.W = W; this.n = n; this.l = len / (n - 1); this.p = Array.from({ length: n }, (_, i) => { const t = i / (n - 1), x = ax + (bx - ax) * t + sin(t * 9) * .9 * sin(t * PI), z = az + (bz - az) * t + cos(t * 7) * .7 * sin(t * PI), y = height(x, z) + .05;
    return [x, y, z, x, y, z]; }); this.hold = null; const g = this.g = new THREE.BufferGeometry(), m = 6, N = (n * 3 - 2) * (m + 1); this.m = m; for (const [k, s, T] of [['position', 3, Float32Array], ['normal', 3, Float32Array], ['uv', 2, Float32Array]]) g.setAttribute(k, new THREE.BufferAttribute(new T(N * s), s));
    const c = new Uint8Array(N * 4).fill(255), f = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const o = i % (m + 1) < 2; c.set(o ? [200, 120, 40, 255] : [62, 62, 66, 255], i * 4); f.set([W.rubber, 0, 128, 0], i * 4); } g.setAttribute('aCol', new THREE.BufferAttribute(c, 4, true));
    g.setAttribute('aFx', new THREE.BufferAttribute(f, 4, true)); const I = []; for (let j = 0; j < n * 3 - 3; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i; I.push(a, a + m + 2, a + 1, a, a + m + 1, a + m + 2); } g.setIndex(I); this.mesh = W.add(g, { actor: true, cast: true, material: W.mat({ bump: .3 }) }); this.mesh.frustumCulled = false; this.live = 3; this.draw(); }
  update(dt) { if (this.hold) this.live = 2.5; if ((this.live -= dt) < 0) return; const p = this.p, h = min(dt, .033), n = this.n; for (let i = 1; i < n; i++) { const a = p[i], vx = (a[0] - a[3]) * .96, vy = (a[1] - a[4]) * .98, vz = (a[2] - a[5]) * .96; a[3] = a[0]; a[4] = a[1]; a[5] = a[2]; a[0] += vx; a[1] += vy - 2.2 * h * h; a[2] += vz; }
    for (let k = 0; k < 14; k++) { for (let i = 1; i < n; i++) { const a = p[i - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, e = (d - this.l) / d, wa = i === 1 ? 0 : .5, wb = i === n - 1 && this.hold ? 0 : 1 - wa; if (e < 0) continue; const s = wa ? 1 : 1;
      a[0] += dx * e * wa * s; a[1] += dy * e * wa; a[2] += dz * e * wa; b[0] -= dx * e * wb; b[1] -= dy * e * wb; b[2] -= dz * e * wb; } if (this.hold) p[n - 1].splice(0, 3, ...this.hold); } for (let i = 1; i < n; i++) { const g = height(p[i][0], p[i][2]) + .05; if (p[i][1] < g) { p[i][1] = g; p[i][3] += (p[i][0] - p[i][3]) * .5; p[i][5] += (p[i][2] - p[i][5]) * .5; } } this.draw(); }
  end() { return this.p[this.n - 1]; }
  draw() { const { p, n, m } = this, A = this.g.attributes, at = t => { const i = min(n - 2, Math.floor(t)), f = t - i, a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(n - 1, i + 2)];
    return [0, 1, 2].map(e => b[e] + .5 * f * (c[e] - a[e] + f * (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e] + f * (3 * (b[e] - c[e]) + d[e] - a[e])))); }; const N = n * 3 - 2; for (let j = 0; j < N; j++) { const t = j / (N - 1) * (n - 1), c = at(t), q = at(min(n - 1.001, t + .1)), r = at(max(0, t - .1));
    let T = [q[0] - r[0], q[1] - r[1], q[2] - r[2]]; const l = hypot(...T) || 1; T = T.map(v => v / l); let S = [T[2], 0, -T[0]]; const s = hypot(...S) || 1; S = S.map(v => v / s); const U = [S[1] * T[2] - S[2] * T[1], S[2] * T[0] - S[0] * T[2], S[0] * T[1] - S[1] * T[0]];
    for (let i = 0; i <= m; i++) { const a = i / m * 2 * PI, x = cos(a), y = sin(a), k = j * (m + 1) + i, d = [0, 1, 2].map(e => S[e] * x + U[e] * y); A.position.setXYZ(k, c[0] + d[0] * .05, c[1] + d[1] * .05, c[2] + d[2] * .05); A.normal.setXYZ(k, ...d); A.uv.setXY(k, i / m, t); } } A.position.needsUpdate = A.normal.needsUpdate = true; }
}
// ---- what grows: five kinds, copied along the beds. They droop until the water runs
export function plants(W) {
  const R = P.dice(505), leafy = (n, r, h, c, w = .4) => { const g = new Geo(3); for (let i = 0; i < n; i++) { const a = i * 2.4, k = .5 + .5 * (i / n), lift = 1 - i / n; g.set({ l: 'plastic', c: c.map(v => v * (.8 + .35 * ((i * 7) % 5) / 5)), r: .2 }); g.push(0, .02, 0, a);
    g.surf((u, v) => { const x = (u - .5) * 2, s = sin(PI * min(1, v * .94 + .03)) ** .7; return [x * s * r * w * k, h * k * (v * (.5 + lift) - v * v * .55 * (1 - lift * .5)) + .12 * h * x * x * s, v * r * k]; }, 2, 4, { size: [1, 1], thick: .003 }); g.pop(); } return g; };
  const vine = c2 => { const g = new Geo(4); g.set({ l: 'plastic', c: [.16, .34, .08], r: .3 }); g.tube([[0, 0, 0], [.03, .3, .02], [-.02, .62, -.01], [.02, .86, .02]], .011, 5, { keep: 1 }); for (let i = 0; i < 15; i++) { const y = .10 + i * .052, a = i * 2.4;
    g.set({ l: 'plastic', c: [.10 + .03 * (i % 3), .33 + .05 * (i % 2), .07], r: .25 }); g.push(0, y, 0, a, -.35); g.surf((u, v) => { const x = (u - .5) * 2, s = sin(PI * (v * .92 + .04)) ** .7; return [x * s * .055, .05 * v - .09 * v * v, .02 + v * .22]; }, 2, 3, { size: [1, 1], thick: .003 }); g.pop();
    if (c2 && i % 3 === 1) { g.set({ l: 'plastic', c: c2, r: -.2 }); g.push(sin(a + 1) * .08, y - .02, cos(a + 1) * .08).sphere(.034, 8, 6).pop(); } } return g; };
  const tall = () => { const g = new Geo(5); g.set({ l: 'plastic', c: [.20, .42, .10], r: .3 }); g.tube([[0, 0, 0], [0, .9, 0], [.03, 1.35, .02]], .016, 5, { keep: 1 }); for (let i = 0; i < 9; i++) { g.set({ l: 'plastic', c: [.15, .40 - .02 * (i % 3), .08], r: .3 }); g.push(0, .18 + i * .12, 0, i * 2.4);
    g.surf((u, v) => [(u - .5) * .075 * (1 - v * .8), .30 * v - .42 * v * v, v * .52], 1, 5, { size: [1, 1], thick: .003 }); g.pop(); } g.set({ l: 'plastic', c: [.98, .66, .06], r: .1 }); g.push(.03, 1.38, .02, .4, .9);
    for (let i = 0; i < 12; i++) g.push(0, 0, 0, i / 12 * 2 * PI).push(0, .01, .11).box(.045, .01, .12, .004).pop().pop(); g.set({ l: 'dirt', c: [.35, .18, .07] }); g.push(0, 0, 0).sphere(.085, 10, 6, .4).pop(); g.pop(); return g; };
  const kinds = [leafy(13, .24, .17, [.22, .50, .10]), leafy(11, .22, .15, [.42, .12, .20], .5), vine([1.0, .13, .05]), vine([1.1, .62, .08]), tall(), leafy(16, .15, .30, [.12, .40, .16], .28)], far = [leafy(4, .26, .18, [.22, .50, .10], .7), leafy(4, .24, .16, [.42, .12, .20], .8), leafy(6, .20, .80, [.10, .34, .07], .5),
    leafy(6, .20, .80, [.14, .35, .07], .5), leafy(5, .30, 1.2, [.22, .40, .08], .4), leafy(5, .17, .32, [.12, .40, .16], .5)], M = W.mat({ light: 'both', tint: 1, side: THREE.DoubleSide, bump: .2 }), sets = kinds.map(() => []), G = W.plantGroup = W.group();
  W.beds.forEach(([x, z, l, w, y], b) => { const top = y > 1, k = w > 1 ? [4, 2, 3, 4][b % 4] : top ? [0, 5, 1, 5][b % 4] : [2, 0, 3, 1][b % 4], nx = Math.round(l / (k > 1 && k < 5 ? .36 : .29)), nz = w > 1 ? 3 : w > .7 ? 2 : 2;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = w > 1 && j !== 1 && k === 4 ? 0 : k, c = R(.8, 1.2); sets[q].push({ x: x - l / 2 + (i + .5) / nx * l + R(-.04, .04), z: z - w / 2 + (j + .5) / nz * w + R(-.04, .04), y: P.FLOOR + y, ry: R(0, 6.28), s: R(.8, 1.15) * (top ? .85 : 1), c: [c, c, c] }); } });
  for (const [x, y, z] of W.pots) { sets[5].push({ x, y, z, ry: 1, s: 1.2, c: [1, 1, 1] }); } sets.forEach((L, i) => { if (L.length) W.scatters.push(new Scatter(W.R, M, [[kinds[i].geometry(), W.R.qualityId === 'low' ? 10 : 24], [far[i].geometry(), 95], [null, 1e9]], L, { cell: 4, add: { parent: G } })); });
}
// ---- small bars low on the screen: the jet, the light on the wings, the drill, the load on the rack
export class Meters {
  constructor() { if (typeof document === 'undefined' || !document.getElementById?.('hud')) return; const e = this.e = document.createElement('div'); e.id = 'meters';
    e.style.cssText = 'left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);transform:translateX(-50%);color:var(--ink,#fff);font-variant-numeric:tabular-nums;font-size:clamp(13px,1.6vmin + 6px,20px);line-height:1.1;transition:opacity .25s;opacity:0;display:flex;gap:16px;align-items:center;padding:8px 16px;border-radius:14px;background:rgba(10,16,28,.55);white-space:nowrap';
    document.getElementById('hud').append(e); this.was = ''; }
  // rows: [[words, 0..1 or null, colour, [good from, good to]], ...]
  show(rows) { if (!this.e) return; const on = !!rows?.length; this.e.style.opacity = on ? 1 : 0; if (!on) return; const port = innerHeight > innerWidth && document.documentElement.dataset?.device === 'touch'; this.e.style.bottom = `calc(env(safe-area-inset-bottom,0px) + ${port ? 268 : 16}px)`;
    const id = rows.map(r => r[0] + (r[1] === null ? '' : Math.round(r[1] * 60))).join(); if (id === this.was) return; this.was = id;
    this.e.innerHTML = rows.map(([w, v, c, band]) => `<span style="display:flex;align-items:center;gap:8px"><b style="font-weight:700">${w}</b>${v === null ? '' : `<i style="position:relative;display:block;width:clamp(70px,12vmin,150px);height:9px;border-radius:5px;background:rgba(255,255,255,.18);overflow:hidden">${band ? `<u style="position:absolute;top:0;bottom:0;left:${band[0] * 100}%;width:${(band[1] - band[0]) * 100}%;background:rgba(127,255,170,.45)"></u>` : ''}<u style="position:absolute;top:0;bottom:0;left:0;width:${Math.round(max(0, min(1, v)) * 100)}%;border-radius:5px;background:${c || 'var(--mark,#7fd4ff)'};opacity:.92"></u></i>`}</span>`).join(''); }
  gone() { this.e?.remove(); }
}
