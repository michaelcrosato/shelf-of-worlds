// Code-drawn people. A body is blended from simple shapes (a distance field), meshed on the spot, and posed by math every frame.
// Everyone in a world is drawn from a few body shapes: their bones and clothes colours sit in one small texture, so a street of
// ninety people is about ten draw calls, and each one still moves on their own.
//
//   const crowd = new Crowd(R, tex, 96);
//   const p = crowd.person({ body: 'tee', legs: 'shorts', top: [..], hair: [..] });   // then each frame:
//   p.x = ..; p.z = ..; p.ry = ..; p.act = 'sit'; p.speed = 1.2; crowd.update(dt, camera)
import * as THREE from 'three';
import { Geo, curve, LAYER, packLook } from './geo.js';
import { poseBody } from './poses.js';
const PI = Math.PI, { sin, cos, max, min, abs, hypot, atan2 } = Math;

// name, parent, resting place
export const BONES = [['root', -1, 0, 0, 0], ['hips', 0, 0, .90, 0], ['spine', 1, 0, 1.02, 0], ['chest', 2, 0, 1.18, 0], ['neck', 3, 0, 1.36, -.005], ['head', 4, 0, 1.43, 0], ['armL', 3, .172, 1.31, 0], ['foreL', 6, .222, 1.065, -.012], ['handL', 7, .250, .84, .025], ['armR', 3, -.172, 1.31, 0], ['foreR', 9, -.222, 1.065, -.012], ['handR', 10, -.250, .84, .025], ['thighL', 1, .085, .88, 0], ['shinL', 12, .095, .49, .015], ['footL', 13, .095, .09, -.015], ['thighR', 1, -.085, .88, 0], ['shinR', 15, -.095, .49, .015], ['footR', 16, -.095, .09, -.015], ['tail1', 3, .03, 1.37, -.10], ['tail2', 18, .035, 1.20, -.165], ['tail3', 19, .04, 1.02, -.19]];
export const B = Object.fromEntries(BONES.map((b, i) => [b[0], i])), NB = BONES.length;
const ENDS = { hips: [0, .98, 0], spine: [0, 1.15, 0], chest: [0, 1.33, 0], neck: [0, 1.43, 0], head: [0, 1.68, 0], armL: 'foreL', foreL: 'handL', handL: [.262, .75, .04], armR: 'foreR', foreR: 'handR', handR: [-.262, .75, .04], thighL: 'shinL', shinL: 'footL', footL: [.10, .04, .13], thighR: 'shinR', shinR: 'footR', footR: [-.10, .04, .13] };
const pos = n => BONES[B[n]].slice(2), end = n => typeof ENDS[n] === 'string' ? pos(ENDS[n]) : ENDS[n];
// clothes colours by number, so that people can share a body
export const PART = { skin: 1, top: 2, trim: 3, pants: 4, hair: 5, shoe: 6, accent: 7, glow: 8 };
// surface, glow, roughness, metal of each part
const PLOOK = { skin: ['plastic', 0, .12, 0], top: ['fabric', 0, -.05, 0], trim: ['fabric', 0, -.05, 0], pants: ['fabric', 0, 0, 0], hair: ['plastic', 0, .05, 0], shoe: ['plastic', 0, -.05, 0], accent: ['fabric', 0, 0, 0], glow: ['plastic', 0, 0, 0] };

// ---- distance shapes
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const cap = (x, y, z, a, b, r0, r1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = max(0, min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return hypot(px - dx * t, py - dy * t, pz - dz * t) - (r0 + (r1 - r0) * t); };
const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2]; return (hypot(a, b, d) - 1) * min(r[0], r[1], r[2]); };
const rbox = (x, y, z, c, h, r) => { const a = abs(x - c[0]) - h[0] + r, b = abs(y - c[1]) - h[1] + r, d = abs(z - c[2]) - h[2] + r; return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r; };
export const SHAPES = { smin, cap, ell, rbox };

// mesh a distance field by surface nets. region(x,y,z) names the part, or gives {c, f} for a fixed look
export function meshField(f, lo, hi, h, vert, idx, base = 0) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, D = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1); let q = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[q++] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const at = (i, j, k) => (k * ny + j) * nx + i, v = new Float32Array(8); let n = 0;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0; for (let e = 0; e < 8; e++) { v[e] = D[at(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2))]; if (v[e] < 0) neg++; } if (!neg || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, c = 0; for (let a = 0; a < 8; a++) for (let b = 1; b < 8; b <<= 1) { if (a & b) continue; const e = a | b; if (v[a] < 0 === v[e] < 0) continue; const t = v[a] / (v[a] - v[e]); sx += (a & 1) + (b === 1 ? t : 0); sy += (a >> 1 & 1) + (b === 2 ? t : 0); sz += (a >> 2) + (b === 4 ? t : 0); c++; }
    const x = lo[0] + (i + sx / c) * h, y = lo[1] + (j + sy / c) * h, z = lo[2] + (k + sz / c) * h, e = h * .5; let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e); const l = hypot(gx, gy, gz) || 1; vert(x, y, z, gx / l, gy / l, gz / l); id[at(i, j, k)] = base + n++; }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[at(i, j, k)] < 0; if (a !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a); if (a !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a); if (a !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a); }
  return n;
}
export class Body {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.f = []; this.i = []; this.w = []; this.b = []; this.k = []; }
  look(reg) { // -> [colour, look, part]
    if (typeof reg !== 'string') return [reg.c, reg.f, 0]; const [name, sh] = reg.split(':'), L = PLOOK[name], k = sh ? sh.split(',').map(Number) : [1, 1, 1]; return [k.length === 1 ? [k[0], k[0], k[0]] : k, [LAYER[L[0]] ?? 0, L[1], L[2], L[3]], PART[name]];
  }
  vert(x, y, z, a, b, c, bones, reg, k) {
    const [C, F, P] = this.look(reg); this.p.push(x, y, z); this.n.push(a, b, c); this.t.push((x + z * .7) * k, y * k); this.c.push(C[0], C[1], C[2], 1); this.f.push(...F); this.k.push(P);
    const W = bones.map(n => { const A = pos(n), E = end(n) || A, dx = E[0] - A[0], dy = E[1] - A[1], dz = E[2] - A[2], t = max(0, min(1, ((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz + 1e-9))), d = hypot(x - A[0] - dx * t, y - A[1] - dy * t, z - A[2] - dz * t); return [B[n], 1 / (d * d * d * d + 2e-6)]; }).sort((a, b) => b[1] - a[1]).slice(0, 4);
    while (W.length < 4) W.push([0, 0]); const s = W.reduce((a, b) => a + b[1], 0); for (const [n, v] of W) { this.b.push(n); this.w.push(v / s); }
  }
  field(f, lo, hi, h, bones, region, uvs = 1.4) { meshField(f, lo, hi, h, (x, y, z, a, b, c) => this.vert(x, y, z, a, b, c, bones, typeof region === 'function' ? region(x, y, z) : region, uvs), this.i, this.p.length / 3); }
  // rigid extras made with the modelling kit, tied to one bone (or shared by a function). part: a clothes colour, or none for the kit's own
  add(g, bone, part) {
    const st = this.p.length / 3, n = g.p.length / 3; for (let i = 0; i < n; i++) { this.p.push(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]); this.n.push(g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]); this.t.push(g.t[i * 2], g.t[i * 2 + 1]); for (let e = 0; e < 4; e++) { this.c.push(g.c[i * 4 + e]); this.f.push(g.f[i * 4 + e]); } this.k.push(part ? PART[part] : 0); if (typeof bone === 'function') { const [a, b, t] = bone(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]); this.b.push(B[a], B[b], 0, 0); this.w.push(1 - t, t, 0, 0); } else { this.b.push(B[bone], 0, 0, 0); this.w.push(1, 0, 0, 0); } }
    for (const q of g.i) this.i.push(q + st); return this;
  }
  geometry(max = 1) {
    const g = new THREE.InstancedBufferGeometry(), n = this.p.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); packLook(g, n, this.n, this.t, this.c, this.f); g.setAttribute('aBone', new THREE.BufferAttribute(new Uint8Array(this.b), 4, true)); g.setAttribute('aWeight', new THREE.BufferAttribute(new Uint8Array(this.w.map(v => Math.round(v * 255))), 4, true)); g.setAttribute('aPart', new THREE.BufferAttribute(new Uint8Array(this.k), 1)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    const r = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); r.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRow', r); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g;
  }
}

// ---- the wardrobe
// o.body: coat, tee, shirt (long sleeves), hoodie, dress, parka, wetsuit, vest. o.legs: pants, shorts, skirt, leggings. o.shoe: boot, sneaker, fin, bare
export function makeBody(h, o = {}) {
  const b = new Body(), body = o.body || 'coat', legs = body === 'wetsuit' ? 'leggings' : o.legs || 'pants', hero = o.hero, wet = body === 'wetsuit', big = body === 'parka' ? .022 : 0;
  // legs
  const thin = legs === 'leggings' || body === 'dress' ? .012 : 0, cutY = legs === 'shorts' ? .55 : legs === 'skirt' || body === 'dress' ? .62 : .15, loose = legs === 'shorts' ? .016 : 0;
  const leg = (x, y, z, r) => { const X = abs(x); let l = cap(X, y, z, [.082, .86, 0], [.092, .50, .012], .082 + r, .060 + r * .9); return smin(l, cap(X, y, z, [.092, .50, .012], [.094, .17, -.012], .060 + r * .9, .054 + r * .9), .03); };
  const LB = ['hips', 'thighL', 'shinL', 'thighR', 'shinR'];
  if (cutY > .2) b.field((x, y, z) => max(leg(x, y, z, -.013), .15 - y, y - cutY - .06), [-.20, .12, -.15], [.20, cutY + .09, .15], h, LB, 'skin');
  if (legs === 'skirt' && body !== 'dress') b.field((x, y, z) => { const fl = max(0, .98 - y), X = x / (1 + fl * .55), Z = z * 1.22 / (1 + fl * .5); return max(hypot(X, Z) - .132 - fl * .10 + .010 * sin(atan2(z, x) * 11) * min(1, fl * 4), y - 1.02, .58 - y); }, [-.30, .55, -.27], [.30, 1.06, .27], h, ['hips', 'thighL', 'thighR'], 'pants');
  else if (body !== 'dress') b.field((x, y, z) => { let d = ell(x, y, z, [0, .90, -.005], [.130, .11, .100]); d = smin(d, leg(x, y, z, loose - thin), .05); return max(d, (cutY > .2 ? cutY : .15) - y) + (thin ? 0 : .0035 * sin(y * 62 + abs(x) * 30) * max(0, 1 - abs(y - .20) * 7)); }, [-.24, (cutY > .2 ? cutY : .12) - .03, -.17], [.24, 1.04, .17], h, LB, wet ? (x, y) => abs(y - .62) < .02 ? 'trim' : 'pants' : 'pants');
  // shoes
  const FB = ['shinL', 'footL', 'shinR', 'footR'], shoe = wet ? 'fin' : o.shoe || (hero ? 'boot' : 'sneaker'), topY = shoe === 'boot' ? .275 : shoe === 'fin' ? .16 : .125;
  const sole = { c: shoe === 'sneaker' ? [.86, .86, .84] : [.03, .03, .03], f: [LAYER.rubber ?? LAYER.plastic ?? 0, 0, 0, 0] };
  if (shoe !== 'boot' && cutY <= .2 && !wet) b.field((x, y, z) => cap(abs(x), y, z, [.095, .10, -.014], [.095, .19, -.013], .040, .043), [-.16, .06, -.08], [.16, .24, .06], h * .9, FB, 'skin');
  if (cutY > .2 && shoe === 'sneaker') b.field((x, y, z) => cap(abs(x), y, z, [.095, .08, -.014], [.095, .215, -.013], .043, .046), [-.17, .04, -.09], [.17, .275, .07], h * .9, FB, 'trim:1.6');
  b.field((x, y, z) => { const X = abs(x) - .096; let d = cap(X, y, z, [0, .11, -.018], [0, .27, -.014], .062, .068); d = smin(d, ell(X, y, z, [.004, .052, .045], [.056, .055, .122]), .035); d = smin(d, ell(X, y, z, [0, .055, -.035], [.05, .055, .058]), .03); const so = rbox(X, y, z, [.003, .014, .036], [.058, .016, .128], .014); return max(min(d, so), y - topY, .001 - y); }, [-.20, -.02, -.14], [.20, topY + .04, .20], h * .85, FB, (x, y) => y < .03 ? sole : shoe === 'boot' && y > .245 ? 'accent' : 'shoe', 2);
  // one fin at a time, each on its own foot, so that they part when the legs do
  if (shoe === 'fin') for (const q of [-1, 1]) b.field((x, y, z) => { const X = x * q - .105, k = max(0, z - .08); return max(abs(y - .035 + k * .12) - .012 + k * .012, abs(X) - .045 - k * .125, .06 - z, z - .52 + X * X * 5); }, [q < 0 ? -.23 : 0, -.10, .03], [q < 0 ? 0 : .23, .10, .55], h, [q > 0 ? 'footL' : 'footR'], (x, y, z) => abs(abs(x * q - .105) - .03 - max(0, z - .08) * .07) < .012 ? 'trim' : 'accent', 2);
  // body
  const hem = body === 'dress' ? .52 : body === 'parka' ? .70 : body === 'coat' ? (hero ? .76 : .80) : body === 'hoodie' || body === 'shirt' ? .86 : .87, tb = wet || body === 'tee' || body === 'vest' || body === 'dress' || body === 'shirt' ? -.010 : 0;
  const glowBand = hero ? 'glow' : 'trim', band = hero ? 1.115 : 1.12;
  b.field((x, y, z) => {
    const X = abs(x); let d = ell(x, y, z, [0, 1.225, -.006], [.168 + tb + big, .15, .118 + tb + big]); d = smin(d, ell(x, y, z, [0, 1.05, .0], [.142 + tb + big, .16, .108 + tb + big]), .07); const fl = max(0, 1.03 - y), wid = body === 'dress' ? 1.25 : body === 'tee' || body === 'vest' || body === 'shirt' ? .25 : wet ? 0 : .75;
    if (!wet) { const sk = hypot(x / (1 + fl * wid), (z + .002) * 1.28 / (1 + fl * wid * .7)) - .142 - tb - big - fl * .050 + (body === 'dress' ? .012 : .006) * sin(atan2(z, x) * 9 + 1) * min(1, fl * 5); d = smin(d, max(sk, y - 1.06, hem - y), .05); } d = max(d, hem - y); d = smin(d, ell(X, y, z, [.128, 1.295, -.004], [.070 + big * .6, .058 + big * .5, .072 + big * .5]), .05); d = smin(d, cap(x, y, z, [0, 1.31, -.01], [0, body === 'tee' || body === 'vest' || body === 'dress' ? 1.35 : 1.385, -.012], .085, .070 + big * .4), .04);
    if (hero && body === 'coat' || body === 'hoodie' || body === 'parka') d = smin(d, ell(x, y, z, [0, 1.335, -.105], [.115 + big, .075 + big, .062 + big]), .045); if (body === 'parka') d += .006 * abs(sin((y - .02) * 34)); return d; },
    [-.27 - big, hem - .03, -.24 - big], [.27 + big, 1.46, .21 + big], h, ['hips', 'spine', 'chest', ...(body === 'dress' ? ['thighL', 'thighR'] : [])], (x, y, z) => {
      const X = abs(x); if (wet) return X > .10 && y > .95 && y < 1.26 || abs(x) < .012 && z > .05 ? 'trim' : 'top'; if (hero) { if (y < hem + .035 && X < .22) return 'glow'; if (abs(x) < .010 && z > .05 && body !== 'tee') return 'accent'; if (abs(y - band) < .017 && X < .19) return 'glow'; return 'top'; }
      if (o.apron && z > .045 && X < .115 && y < 1.24) return 'accent'; if (body === 'tee' && o.stripe && sin(y * 95) > .1 && y < 1.24) return 'trim'; if (body === 'vest' && X < .05 && z > .04) return 'trim'; if ((body === 'coat' || body === 'shirt') && X < .010 && z > .05) return 'trim'; if (body === 'parka' && y < hem + .04) return 'trim'; return 'top'; });
  // arms: sleeves to the wrist, to the elbow, or none
  const sl = { tee: 1.135, dress: 1.17, vest: 1.30 }[body] || .858, bare = sl > .9, AB = ['armL', 'foreL', 'armR', 'foreR', 'chest'];
  const arm = (x, y, z, r) => { const X = abs(x); let a = cap(X, y, z, [.146, 1.300, 0], [.218, 1.07, -.012], .072 + r, .057 + r); return smin(a, cap(X, y, z, [.218, 1.07, -.012], [.247, .865, .022], .057 + r, .052 + r * .8), .03); };
  if (bare) b.field((x, y, z) => max(arm(x, y, z, -.017), .85 - y, y - sl - .05), [-.33, .82, -.11], [.33, min(1.40, sl + .08), .11], h, AB, 'skin');
  if (sl < 1.29) b.field((x, y, z) => max(arm(x, y, z, bare ? .004 : wet ? -.012 : big * .8) + (bare || wet ? 0 : .004 * sin(y * 70 + abs(x) * 40) * (y < 1.2 ? 1 : 0)) + (body === 'parka' ? .005 * abs(sin(y * 40)) : 0), sl - y), [-.36 - big, sl - .03, -.14 - big], [.36 + big, 1.41, .14 + big], h, AB, (x, y) => y < (bare ? sl + .02 : .895) ? (hero && bare ? 'glow' : 'trim') : hero && !bare && abs(y - 1.115) < .016 ? glowBand : wet && y < 1.1 ? 'pants' : 'top');
  // hands, head, face
  b.field((x, y, z) => { const X = abs(x); let d = ell(X, y, z, [.254, .795, .034], [.030, .052, .036]); d = smin(d, cap(X, y, z, [.246, .81, .055], [.236, .765, .082], .014, .011), .014); d = smin(d, ell(X, y, z, [.258, .752, .044], [.024, .036, .030]), .02); return smin(d, cap(X, y, z, [.249, .87, .022], [.252, .82, .03], .030, .028), .02) - (o.gloves ? .006 : 0); }, [-.32, .68, -.03], [.32, .90, .12], h * .72, ['handL', 'handR', 'foreL', 'foreR'], o.gloves ? 'accent' : 'skin', 1);
  b.field((x, y, z) => { const X = abs(x); let d = ell(x, y, z, [0, 1.565, -.008], [.104, .120, .116]); d = smin(d, ell(x, y, z, [0, 1.500, .030], [.074, .072, .076]), .05); d = smin(d, ell(x, y, z, [0, 1.532, .108], [.013, .017, .020]), .016); d = smin(d, ell(X, y, z, [.103, 1.540, -.004], [.013, .028, .018]), .01); d = smin(d, cap(x, y, z, [0, 1.36, -.012], [0, 1.47, -.006], .050, .047), .03); const e = hypot(X - .042, (y - 1.555) * 1.1, z - .118) - .026; d = max(d, -e); return smin(d, ell(x, y, z, [0, 1.492, .100], [.024, .010, .012]), .012); }, [-.15, 1.32, -.15], [.15, 1.72, .16], h * .72, ['neck', 'head'], (x, y, z) => { const X = abs(x); if (z > .085 && abs(y - 1.492) < .006 && X < .024) return 'skin:.72,.45,.45'; if (z > .05 && hypot(X - .058, y - 1.518) < .022) return 'skin:1.06,.78,.76'; return 'skin'; }, 1);
  const E = new Geo(), fine = h < .025, pl = LAYER.plastic !== undefined ? 'plastic' : 0; for (const s of [-1, 1]) { E.set({ l: pl, c: [.92, .92, .90], r: -.3 }); E.push(s * .042, 1.553, .0985).sphere(.0172, fine ? 10 : 6, fine ? 7 : 4).pop(); E.set({ l: pl, c: o.eye || [.05, .12, .13], r: -.36 }); E.push(s * .041, 1.552, .1075).sphere(.0118, fine ? 8 : 6, fine ? 6 : 4).pop(); }
  b.add(E, 'head'); const L = new Geo(); for (const s of [-1, 1]) { L.set({ l: pl, c: [.80, .72, .72] }); L.push(s * .042, 1.5605, .0972).sphere(.0186, fine ? 10 : 6, fine ? 6 : 4, .82).pop(); } b.add(L, 'head', 'skin'); const Br = new Geo(); Br.set({ l: pl, c: [.7, .7, .7] }); for (const s of [-1, 1]) Br.tube(curve([[s * .020, 1.590, .112], [s * .042, 1.598, .110], [s * .066, 1.590, .098]], 6), .0052, 4); b.add(Br, 'head', 'hair');
  hair(b, h * .85, o); extras(b, h, o); return b;
}
// short, bob, long, bun, curly, bald
function hair(b, h, o) {
  const st = o.hair || 'short', f = st === 'bob' || st === 'long', G = h > .02 ? .010 : 0; if (st === 'bald' || o.hat === 'hood') return; const cur = st === 'curly' ? .016 : 0;
  b.field((x, y, z) => { let d = ell(x, y, z, [0, 1.600, -.020], [.121 + G + cur, .118 + G + cur, .130 + G + cur]); if (f) { d = smin(d, ell(x, y, z, [0, 1.52, -.062], [.120, .115, .085]), .05); d = smin(d, ell(abs(x), y, z, [.106, 1.535, .012], [.026, .075, .046]), .03); } if (st === 'long') d = smin(d, cap(x, y, z, [0, 1.50, -.085], [0, 1.20, -.125], .085, .055), .06); if (st === 'bun') d = smin(d, ell(x, y, z, [0, 1.70, -.095], [.052, .048, .052]), .02); d += .004 * sin(atan2(x, z + .02) * 11 + y * 22) + .003 * sin(y * 90 + x * 40) + (cur ? .012 * sin(x * 75) * sin(y * 75) * sin(z * 75) : 0); return max(d, z > .035 ? (1.598 + .016 * sin(x * 75 + 1) - y) * .8 : z > -.01 ? (1.50 - y + (abs(x) < .098 ? .1 : 0)) : (st === 'long' ? 1.14 : f ? 1.40 : 1.455) - y); }, [-.23, st === 'long' ? 1.10 : 1.33, -.27], [.23, 1.82, .20], h, st === 'long' ? ['head', 'chest'] : ['head'], (x, y, z) => { const k = .82 + .3 * (sin(atan2(x, z + .02) * 23 + y * 8) * .5 + .5); return 'hair:' + k.toFixed(2); }, 3);
}
const ring = (y, rx, rz, z0, r, n = 21) => Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * PI * 2; return [sin(a) * rx, y + .012 * cos(a), cos(a) * rz + z0]; });
function extras(b, h, o) {
  const g = new Geo(), cl = 'fabric';
  if (o.hat === 'cap') { g.set({ l: cl, u: 3 }); g.push(0, 1.605, -.022).lathe([[.129, 0], [.130, .035], [.112, .088], [.06, .118], [.001, .125]], 16).pop(); g.surf((u, v) => { const a = (u - .5) * 2.2; return [sin(a) * .128, 1.612 - .02 * (1 - v) - .012 * a * a, -.022 + cos(a) * .128 + (1 - v) * .085 * cos(a)]; }, 8, 2, { thick: .008 }); b.add(g, 'head', 'accent'); }
  else if (o.hat === 'sun') { g.set({ l: cl, c: [1, 1, 1], u: 3 }); g.push(0, 1.60, -.02, 0, -.06).lathe([[.255, -.022], [.20, .0], [.135, .012], [.128, .03], [.118, .10], [.07, .128], [.001, .132]], 20).pop(); b.add(g, 'head', 'accent'); const r = new Geo(); r.set({ l: cl, u: 3 }); r.tube(ring(1.632, .131, .134, -.02), .012, 5); b.add(r, 'head', 'trim'); }
  else if (o.hat === 'beanie') { g.set({ l: cl, u: 4 }); g.push(0, 1.60, -.022).lathe([[.134, -.005], [.142, .008], [.140, .04], [.134, .045], [.128, .085], [.09, .128], [.04, .146], [.001, .148]], 16).pop(); b.add(g, 'head', 'accent'); const p = new Geo(); p.set({ l: cl, u: 5 }); p.push(0, 1.765, -.022).sphere(.036, 9, 7).pop(); b.add(p, 'head', 'trim'); }
  else if (o.hat === 'band') { g.set({ l: cl, u: 3 }); g.tube(ring(1.618, .127, .134, -.02), .016, 6); g.push(.03, 1.60, -.158, 0, 0, .5).box(.03, .09, .01, .003).pop(); g.push(-.03, 1.59, -.158, 0, 0, -.4).box(.03, .08, .01, .003).pop(); b.add(g, 'head', 'accent'); }
  else if (o.hat === 'hood') { b.field((x, y, z) => { let d = ell(x, y, z, [0, 1.585, -.03], [.150, .165, .155]); d = smin(d, cap(x, y, z, [0, 1.46, -.05], [0, 1.36, -.05], .125, .12), .05); const hole = ell(x, y, z, [0, 1.545, .13], [.098, .118, .12]); return max(d, -hole, -ell(x, y, z, [0, 1.565, -.008], [.118, .128, .126])); }, [-.20, 1.28, -.23], [.20, 1.80, .17], h, ['head', 'neck', 'chest'], (x, y, z) => hypot(x / .098, (y - 1.545) / .118) < 1.18 && z > .02 ? 'trim' : 'top', 2); }
  else if (o.hat === 'helmet') { g.set({ l: 'plastic', r: -.2 }); g.push(0, 1.60, -.012).lathe([[.137, -.01], [.142, .01], [.140, .05], [.118, .105], [.07, .138], [.001, .148]], 18).pop(); b.add(g, 'head', 'accent'); const s = new Geo(); s.set({ l: 'plastic', c: [.05, .05, .05] }); for (const a of [-.06, 0, .06]) s.push(a, 1.735 - a * a * 6, -.02, 0, -.1).box(.022, .012, .17, .005).pop(); b.add(s, 'head'); }
  // a full racing helmet: painted shell, dark visor, a small peak
  else if (o.hat === 'racer') { g.set({ l: 'plastic', r: -.25 }); g.push(0, 1.555, .002, 0, 0, 0, [1, 1, 1.10]).lathe([[.082, -.165], [.118, -.150], [.142, -.10], [.156, -.03], [.158, .03], [.146, .085], [.112, .132], [.06, .158], [.001, .166]], 20, { keep: 1 }).pop(); g.surf((u, v) => { const a = (u - .5) * 1.9; return [sin(a) * .160, 1.648 + .012 * cos(a) + .012 * (1 - v), cos(a) * .176 + .075 * (1 - v) * cos(a)]; }, 8, 2, { thick: .010 }); b.add(g, 'head', 'accent'); const v = new Geo(); v.set({ l: 'plastic', c: [.02, .022, .028], r: -.38 }); v.surf((u, w) => { const a = (u - .5) * 2.5, y = 1.520 + w * .100, r = .1625 - .010 * abs(w - .5); return [sin(a) * r, y, cos(a) * r * 1.10 + .003]; }, 12, 3, { both: false }); b.add(v, 'head'); const s = new Geo(); s.set({ l: 'plastic', r: -.2 }); for (const e of [-.034, .034]) s.tube(Array.from({ length: 13 }, (_, i) => { const a = -.35 + i / 12 * 2.6; return [e, 1.560 + sin(a + .55) * .160, cos(a + .55) * .172]; }), .0085, 4, { keep: 1 }); b.add(s, 'head', 'trim'); }
  else if (o.hat === 'goggles') { g.set({ l: 'rubber', c: [.06, .06, .07] }); g.tube(ring(1.635, .127, .134, -.02), .012, 6); for (const s of [-1, 1]) { g.set({ l: 'panel', c: [.6, .45, .2], r: -.2 }); g.push(s * .042, 1.638, .105, 0, PI / 2 - .1).cyl(.036, .034, .032, 12).pop(); g.set({ l: 'plastic', c: [.2, .9, 1], g: .8, r: -.36 }); g.push(s * .042, 1.636, .134, 0, PI / 2 - .1).cyl(.026, .026, .008, 12).pop(); } b.add(g, 'head'); }
  else if (o.hat === 'mask') { g.set({ l: 'rubber', c: [.05, .05, .06] }); g.tube(ring(1.565, .122, .128, -.012), .011, 5); g.push(0, 1.552, .118).box(.150, .078, .045, .02).pop(); g.set({ l: 'plastic', c: [.35, .75, .85], g: .25, r: -.38 }); g.push(0, 1.554, .134).box(.126, .056, .026, .012).pop(); b.add(g, 'head'); const s = new Geo(); s.set({ l: 'plastic', c: [1, 1, 1] }); s.tube(curve([[.02, 1.49, .135], [.085, 1.485, .13], [.135, 1.52, .06], [.135, 1.66, -.02], [.130, 1.76, -.05]], 12), .011, 6); b.add(s, 'head', 'accent'); }
  if (o.beard) b.field((x, y, z) => max(ell(x, y, z, [0, 1.485, .030], [.085, .075, .092]), y - 1.505 - .6 * max(0, abs(x) - .03), .02 - z), [-.12, 1.38, 0], [.12, 1.56, .15], h * .8, ['head'], 'hair', 3);
  if (o.scarf) { // a scarf with a tail that trails (tail1..3)
    const s = new Geo(); s.set({ l: cl, u: 3 }); for (const [y, r, t] of [[1.375, .092, .034], [1.405, .084, .028]]) s.tube(Array.from({ length: 21 }, (_, i) => { const a = i / 20 * PI * 2; return [sin(a) * r * 1.08, y + .012 * cos(a) - .010 * sin(a * 3), cos(a) * r - .012]; }), t, 7); b.add(s, 'chest', 'accent');
    if (o.scarf !== 'short') { const q = new Geo(); for (const [ox, tw] of [[.02, 0], [-.035, .5]]) { q.set({ l: cl, c: ox > 0 ? [1, 1, 1] : [.8, .7, .8], u: 3 }); q.surf((u, v) => { const y = 1.385 - (1 - v) * .44 * (ox > 0 ? 1 : .82), t = 1 - v; return [ox + (u - .5) * (.085 + .055 * t) + .02 * t * tw, y, -.100 - .10 * sin(t * 1.5) + .012 * sin(u * 7 + t * 5) * t]; }, 4, 9, { size: [.12, .44], thick: .006 }); } b.add(q, (x, y) => y > 1.30 ? ['chest', 'tail1', min(1, (1.385 - y) / .085)] : y > 1.14 ? ['tail1', 'tail2', (1.30 - y) / .16] : ['tail2', 'tail3', min(1, (1.14 - y) / .14)], 'accent'); } }
  if (o.bag === 'satchel') { const q = new Geo(); q.set({ l: cl, c: [.36, .22, .12], r: -.1, u: 2 }); q.push(-.205, .90, .01, PI / 2 + .1, 0, 0).box(.22, .17, .075, .022).pop(); q.set({ l: cl, c: [.28, .16, .09], r: -.1, u: 2 }); q.push(-.246, .935, .01, PI / 2 + .1).box(.225, .10, .012, .006).pop(); q.set({ l: 'plastic', c: [.85, .6, .25], r: -.2, m: .6 }); q.push(-.256, .895, .01, PI / 2 + .1).box(.03, .035, .008, .002).pop(); b.add(q, 'hips'); const st = new Geo(); st.set({ l: cl, c: [.24, .14, .08], u: 3 }); for (const zz of [1, -1]) st.surf((u, v) => { const t = v, x = -.20 + .315 * t, y = .97 + .37 * t, d = zz * (.075 + .062 * sin(t * PI * .85)) + (zz < 0 ? -.012 : .008); return [x + (u - .5) * .022, y + (u - .5) * -.02, d * (t < .06 ? .6 : 1)]; }, 1, 9, { thick: .004 }); b.add(st, (x, y) => ['hips', 'chest', max(0, min(1, (y - .97) / .25))]); }
  else if (o.bag === 'backpack') { const q = new Geo(); q.set({ l: cl, u: 2 }); q.push(0, 1.17, -.185).box(.24, .33, .13, .045).pop(); q.set({ l: cl, c: [.8, .8, .8], u: 2 }); q.push(0, 1.10, -.262).box(.18, .15, .045, .02).pop(); for (const s of [-1, 1]) q.tube(curve([[s * .085, 1.33, -.13], [s * .095, 1.375, -.02], [s * .10, 1.28, .115], [s * .115, 1.12, .10], [s * .12, 1.02, -.08]], 12), .014, 5); b.add(q, 'chest', 'accent'); }
  else if (o.bag === 'tote') { const q = new Geo(); q.set({ l: cl, u: 2 }); q.push(-.27, .80, .0, PI / 2).box(.32, .30, .07, .02).pop(); for (const z of [-.05, .05]) q.tube(curve([[-.25, .94, z], [-.215, 1.20, z * 1.4], [-.16, 1.345, 0]], 10), .008, 4); b.add(q, 'chest', 'accent'); }
}

// ---- the crowd
const COLS = 72, I34 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
export class Rig { // one skeleton: angles in, matrices out
  constructor() { this.r = new Float32Array(NB * 3); this.o = new Float32Array(NB * 3); this.s = new Float32Array(NB).fill(1); this.w = new Float32Array(NB * 12); }
  set(b, x = 0, y = 0, z = 0) { b *= 3; this.r[b] = x; this.r[b + 1] = y; this.r[b + 2] = z; }
  add(b, x = 0, y = 0, z = 0) { b *= 3; this.r[b] += x; this.r[b + 1] += y; this.r[b + 2] += z; }
  mix(from, k) { for (let i = 0; i < this.r.length; i++) { this.r[i] = from.r[i] + (this.r[i] - from.r[i]) * k; this.o[i] = from.o[i] + (this.o[i] - from.o[i]) * k; } }
  copy(q) { this.r.set(q.r); this.o.set(q.o); this.s.set(q.s); }
  solve(root) {
    const { r, o, s, w } = this; for (let i = 0; i < NB; i++) {
      const p = BONES[i][1], j = i * 3, m = i * 12, P = p < 0 ? root : w, q = p < 0 ? 0 : p * 12, a = cos(r[j]), b = sin(r[j]), c = cos(r[j + 1]), d = sin(r[j + 1]), e = cos(r[j + 2]), f = sin(r[j + 2]), k = s[i];
      const l0 = c * e * k, l1 = -c * f * k, l2 = d * k, l4 = (a * f + b * e * d) * k, l5 = (a * e - b * f * d) * k, l6 = -b * c * k, l8 = (b * f - a * e * d) * k, l9 = (b * e + a * f * d) * k, l10 = a * c * k, H = p < 0 ? [0, 0, 0] : BONES[p], x = p < 0 ? o[j] : BONES[i][2] - H[2] + o[j], y = p < 0 ? o[j + 1] : BONES[i][3] - H[3] + o[j + 1], z = p < 0 ? o[j + 2] : BONES[i][4] - H[4] + o[j + 2];
      for (let t = 0; t < 12; t += 4) { const A = P[q + t], E = P[q + t + 1], C = P[q + t + 2]; w[m + t] = A * l0 + E * l4 + C * l8; w[m + t + 1] = A * l1 + E * l5 + C * l9; w[m + t + 2] = A * l2 + E * l6 + C * l10; w[m + t + 3] = A * x + E * y + C * z + P[q + t + 3]; }
    }
  }
}
const SKIN = [[.80, .50, .36], [.52, .30, .19], [.90, .62, .47], [.36, .20, .13], [.68, .42, .28], [.24, .13, .085], [.74, .47, .33]];
export const skinTone = i => SKIN[((i % SKIN.length) + SKIN.length) % SKIN.length];
let NEXT = 0;
export class Person {
  constructor(o) { Object.assign(this, { x: 0, y: 0, z: 0, ry: 0, rx: 0, rz: 0, size: 1, speed: 0, phase: 0, act: '', look: 0, lookx: 0, turn: 0, happy: 0, hold: '', id: NEXT++, visible: true, shadow: true, air: 0, k: 1, items: [] }, o.at || {}); this.o = o; this.rig = new Rig(); this.last = new Rig(); this.was = ''; this.root = new Float32Array(12); }
}
export class Crowd {
  constructor(R, tex, max = 64, o = {}) {
    this.R = R; this.tex = tex; this.max = max; this.a = new Float32Array(COLS * max * 4); const t = this.t = R.own(new THREE.DataTexture(this.a, COLS, max, THREE.RGBAFormat, THREE.FloatType)); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; this.u = { value: t }; this.people = []; this.bodies = new Map(); this.things = new Map(); this.o = o; this.group = new THREE.Group(); (o.parent || R.root || R.scene).add(this.group); this.t0 = 0;
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.v = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
  }
  // detail: hero 0, near 1, far 2
  body(o, lod) {
    const key = [o.body, o.legs, o.shoe, o.hair, o.hat, o.bag, o.scarf, o.hero, o.apron, o.stripe, o.gloves, o.beard, lod].join(); let b = this.bodies.get(key); if (b) return b;
    const h = [.0195, .034, .052][lod], g = makeBody(h, o).geometry(this.max), m = new THREE.Mesh(g, this.R.surface(this.tex, { crowd: this.u, bump: .5, rim: .28, side: THREE.DoubleSide, light: this.o.light })); m.frustumCulled = false; this.R.add(m, { actor: true, cast: this.o.cast !== false, parent: this.group }); m.userData.noRain = true; b = { g, m, list: [], tris: g.index.count / 3 }; this.bodies.set(key, b); return b;
  }
  person(o) {
    if (this.people.length >= this.max) throw new Error('crowd is full'); const p = new Person(o); p.row = this.people.length; this.people.push(p); if (o.hero) p.near = p.far = this.body(o, 0); else { p.near = this.body(o, 1); p.far = this.body(o, 2); } this.paint(p, o); return p;
  }
  // set clothes colours: skin, top, trim, pants, hair, shoe, accent, glow
  paint(p, o = p.o) { const c = { skin: o.skin || skinTone(p.id * 3 + 1), top: o.top || [.3, .35, .4], trim: o.trim || (o.top || [.3, .35, .4]).map(v => v * .5), pants: o.pants || [.1, .11, .14], hair: o.hairc || [.05, .04, .04], shoe: o.shoec || [.16, .09, .06], accent: o.accent || [.6, .1, .08], glow: o.glow || [.35, 1, .85] }; for (const k in PART) { const i = (p.row * COLS + 63 + PART[k]) * 4; this.a.set(c[k], i); this.a[i + 3] = k === 'glow' && o.hero ? (o.glowPower ?? .75) : 0; } }
  // a thing people hold: register its shape once, then person.items.push({ thing, bone, at:[x,y,z], turn:[x,y,z], size })
  thing(name, geo, mat, max = this.max) { const m = new THREE.InstancedMesh(geo, mat, max); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.R.add(m, { actor: true, cast: this.o.cast !== false, parent: this.group }); m.userData.noRain = true; this.things.set(name, m); return m; }
  boneAt(p, bone, out = new THREE.Vector3(), off = [0, 0, 0]) { const w = p.rig.w, m = B[bone] * 12; return out.set(w[m] * off[0] + w[m + 1] * off[1] + w[m + 2] * off[2] + w[m + 3], w[m + 4] * off[0] + w[m + 5] * off[1] + w[m + 6] * off[2] + w[m + 7], w[m + 8] * off[0] + w[m + 9] * off[1] + w[m + 10] * off[2] + w[m + 11]); }
  update(dt, cam, lod = 1) {
    this.t0 += dt; this.frame = (this.frame || 0) + 1; const c = cam.position, a = this.a, { m, q, e, v } = this, f = cam.getWorldDirection(this.fw ||= new THREE.Vector3()); for (const b of this.bodies.values()) { b.list.length = 0; b.list.cast = 0; } for (const t of this.things.values()) t.count = 0;
    for (const p of this.people) {
      if (!p.visible || p.ghost) continue; const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, d = hypot(dx, dy, dz), behind = d > 9 && dx * f.x + dz * f.z < -4; if (d > (this.o.reach || 130) || behind && d > 30) continue; { const L = (d < 13 * lod ? p.near : p.far).list; if (d < 27) { L.unshift(p.row); L.cast = (L.cast || 0) + 1; } else L.push(p.row); } p.dist = d;
      const every = p.o.hero || d < 16 ? 1 : d < 40 ? 2 : 4; p.wait = (p.wait || 0) + dt; if ((this.frame + p.row) % every && p.done) { this.holdThings(p); continue; } const step = p.wait; p.wait = 0; p.done = true;
      e.set(p.rx, p.ry, p.rz); q.setFromEuler(e); v.set(p.size, p.size, p.size); m.compose(this.pv ||= new THREE.Vector3(), q, v); const E = m.elements; let r = p.root; const py = p.pivot || 0; // turn about the pivot (the hips when swimming)
      r[0] = E[0]; r[1] = E[4]; r[2] = E[8]; r[4] = E[1]; r[5] = E[5]; r[6] = E[9]; r[8] = E[2]; r[9] = E[6]; r[10] = E[10]; r[3] = p.x - E[4] * py; r[7] = p.y + py - E[5] * py; r[11] = p.z - E[6] * py;
      const act = p.act + '|' + p.hold; if (act !== p.was) { const seen = this.frame - (p.seen || -99) < 12; p.last.copy(p.rig); p.blend = seen ? 0 : 1; p.was = act; } p.seen = this.frame; p.t = this.t0; p.rig.o.fill(0); poseBody(p.rig, p, step); if (p.blend < 1) { p.blend = min(1, p.blend + step * (p.snap ? 12 : 5)); const k = p.blend; p.rig.mix(p.last, k * k * (3 - 2 * k)); } p.rig.solve(r);
      const w = p.rig.w, o = p.row * COLS * 4; for (let i = 0; i < NB; i++) { const s = i * 12, x = BONES[i][2], y = BONES[i][3], z = BONES[i][4], t = o + s; for (let k = 0; k < 12; k += 4) { const A = w[s + k], Q = w[s + k + 1], C = w[s + k + 2]; a[t + k] = A; a[t + k + 1] = Q; a[t + k + 2] = C; a[t + k + 3] = w[s + k + 3] - A * x - Q * y - C * z; } }
      this.holdThings(p);
    }
    for (const b of this.bodies.values()) { const r = b.g.attributes.aRow, L = b.list; for (let i = 0; i < L.length; i++) r.array[i] = L[i]; r.needsUpdate = true; b.g.instanceCount = L.length; b.m.visible = L.length > 0; b.m.userData.casting = L.cast; b.m.userData.total = L.length; }
    for (const t of this.things.values()) { t.instanceMatrix.needsUpdate = true; t.visible = t.count > 0; } this.t.needsUpdate = true;
  }
  holdThings(p) { const { m } = this; for (const it of p.items) { const t = this.things.get(it.thing); if (!t || it.off || t.count >= t.instanceMatrix.count) continue; const w = p.rig.w, s = B[it.bone] * 12, E = m.elements; E[0] = w[s]; E[4] = w[s + 1]; E[8] = w[s + 2]; E[12] = w[s + 3]; E[1] = w[s + 4]; E[5] = w[s + 5]; E[9] = w[s + 6]; E[13] = w[s + 7]; E[2] = w[s + 8]; E[6] = w[s + 9]; E[10] = w[s + 10]; E[14] = w[s + 11]; E[3] = E[7] = E[11] = 0; E[15] = 1; if (!it.m || it.live) it.m = new THREE.Matrix4().compose(new THREE.Vector3(...(it.at || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(it.turn || [0, 0, 0]))), new THREE.Vector3().setScalar(it.size || 1)); m.multiply(it.m); m.toArray(t.instanceMatrix.array, t.count++ * 16); } }
}
void I34;
