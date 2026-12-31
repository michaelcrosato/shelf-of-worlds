// Code-drawn people. Every body is put together from ready-made parts (figure.js, hair.js, wardrobe.js), posed by math every frame (poses.js),
// and given a face that looks, blinks and talks and clothes that swing (motion.js). Everyone in a world shares a few shapes: their bones and
// colours sit in one small texture, so a street of ninety people is a few draw calls, and each one still has their own build, face and walk.
//
//   const crowd = new Crowd(R, tex, 96);
//   const p = crowd.person({ body: 'tee', legs: 'shorts', hair: 'bob', top: [..], hairc: [..] });   // then each frame:
//   p.x = ..; p.z = ..; p.ry = ..; p.act = 'sit'; p.speed = 1.2; crowd.update(dt, camera)
//
// body: coat, tee, shirt (long sleeves), hoodie, dress, parka, wetsuit, vest. legs: pants, shorts, skirt, leggings. shoe: boot, sneaker, fin, bare
// hair: see HAIRS in hair.js (short, long, curly and pony are varied a little from outfit to outfit; asis: true keeps the word). hat: cap, sun, beanie, band, hood, helmet, racer, goggles, mask. bag: satchel, backpack, tote. scarf: 'short' or 'long'
// also: apron, stripe, gloves, beard, print ('check', 'line', 'yoke', 'dots', 'flowers', 'band', 'chest', 'pocket', 'sun', 'suit' (thick legs, no hood) or '' for plain)
// who they are, if you want to say: age 'child' | 'old', build -1 .. 1, glasses, freckles, smile 0 .. 1, eyes [colour]. Left out, each person gets their own.
// while they are about: p.talking = true moves the mouth (act 'talk' does too), p.singing, p.gape 0 .. 1 opens it, p.happy cheers
import { len2, len3 } from '../fast.js';
import * as THREE from 'three';
import { packLook } from './geo.js';
import { BONES, B, NB, COLS, PART, weld, made, head, neck, hands, chain, on } from './figure.js';
import { hair, HAIRS, FARHAIR } from './hair.js';
import { top, bareArms, legs, shoes, hat, beard, scarf, bag, HATCUT } from './wardrobe.js';
import { form, notice, small, pieces } from './motion.js';
import { poseBody, V } from './poses.js';
import { Contact } from './contact.js';
const PI = Math.PI, { sin, cos, max, min, abs, hypot, sqrt, exp } = Math;
export { BONES, B, PART, HAIRS };

// ---- distance shapes
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const cap = (x, y, z, a, b, r0, r1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = max(0, min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return len3(px - dx * t, py - dy * t, pz - dz * t) - (r0 + (r1 - r0) * t); };
const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2]; return (len3(a, b, d) - 1) * min(r[0], r[1], r[2]); };
const rbox = (x, y, z, c, h, r) => { const a = abs(x - c[0]) - h[0] + r, b = abs(y - c[1]) - h[1] + r, d = abs(z - c[2]) - h[2] + r; return len3(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r; };
export const SHAPES = { smin, cap, ell, rbox };

// mesh a distance field by surface nets. region(x,y,z) names the part, or gives {c, f} for a fixed look
export function meshField(f, lo, hi, h, vert, idx, base = 0) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, D = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1); let q = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[q++] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const at = (i, j, k) => (k * ny + j) * nx + i, v = new Float32Array(8); let n = 0;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0; for (let e = 0; e < 8; e++) { v[e] = D[at(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2))]; if (v[e] < 0) neg++; } if (!neg || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, c = 0; for (let a = 0; a < 8; a++) for (let b = 1; b < 8; b <<= 1) { if (a & b) continue; const e = a | b; if (v[a] < 0 === v[e] < 0) continue; const t = v[a] / (v[a] - v[e]); sx += (a & 1) + (b === 1 ? t : 0); sy += (a >> 1 & 1) + (b === 2 ? t : 0); sz += (a >> 2) + (b === 4 ? t : 0); c++; }
    const x = lo[0] + (i + sx / c) * h, y = lo[1] + (j + sy / c) * h, z = lo[2] + (k + sz / c) * h, e = h * .5; let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e); const l = len3(gx, gy, gz) || 1; vert(x, y, z, gx / l, gy / l, gz / l); id[at(i, j, k)] = base + n++; }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[at(i, j, k)] < 0; if (a !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a);
    if (a !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a); if (a !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a); }
  return n;
}

// ---- a body of your own, made with the modelling kit (a wooden toy, a robot). Hand it to the crowd before you ask for the person:
// crowd.bodies.set(key, { g: body.geometry(1), m: mesh, list: [], tris }), with the key that crowd.body makes. It keeps its own proportions
export class Body {
  constructor() { for (const k of 'pntcfiwbk') this[k] = []; }
  // a shape from the modelling kit, tied to one bone (or shared by a function). part: a clothes colour, or none for the kit's own
  add(g, bone, part) {
    const st = this.p.length / 3, n = g.p.length / 3; for (let i = 0; i < n; i++) { this.p.push(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]); this.n.push(g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]); this.t.push(g.t[i * 2], g.t[i * 2 + 1]); for (let e = 0; e < 4; e++) { this.c.push(g.c[i * 4 + e]); this.f.push(g.f[i * 4 + e]);
      } this.k.push(part ? PART[part] : 0); if (typeof bone === 'function') { const [a, b, t] = bone(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]); this.b.push(B[a], B[b], 0, 0); this.w.push(1 - t, t, 0, 0); } else { this.b.push(B[bone], 0, 0, 0); this.w.push(1, 0, 0, 0); } }
    for (const q of g.i) this.i.push(q + st); return this;
  }
  geometry(max = 1) {
    const g = new THREE.InstancedBufferGeometry(), n = this.p.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); packLook(g, n, this.n, this.t, this.c, this.f); g.setAttribute('aBone', new THREE.BufferAttribute(new Uint8Array(this.b), 4, true));
      g.setAttribute('aWeight', new THREE.BufferAttribute(new Uint8Array(this.w.map(v => Math.round(v * 255))), 4, true)); g.setAttribute('aPart', new THREE.BufferAttribute(new Uint8Array(this.k), 1)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    const r = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); r.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRow', r); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g;
  }
}

// ---- one kind of outfit: its parts, made once for each level of detail (0 the player, 1 near, 2 middle)
function outfit(o, q) {
  const L = [], add = (k, f) => L.push(made(k + '|' + q, f)), H = o.hat || '', st = o.hair || 'short', style = HAIRS.includes(st) ? st : 'short', hides = H === 'racer', body = o.body || 'coat', bald = style === 'bald' || style === 'fringe', cut = HATCUT[H],
    flat = H === 'goggles' || H === 'mask' || H === 'band' ? .017 : H === 'hood' ? .012 : cut ? .0165 : 9, key = [body, o.legs, o.shoe, o.hat === 'hood', o.apron, o.stripe, o.hero, o.print].join();
  const plain = !!o.hero && !o.glasses && !o.freckles && o.age !== 'old'; add('head' + (bald && !hides ? 'bare' : '') + (plain ? 'plain' : ''), g => { head(g, q, bald && !hides, plain); neck(g, q); }); add('hands' + !!o.gloves, g => hands(g, q, o.gloves));
    if (!hides && style !== 'bald') add('hair' + style + (cut || '') + flat, g => hair(g, q, style, { cut, max: flat })); if (o.beard) add('beard', g => beard(g, q)); if (H) add('hat' + H, g => hat(g, q, o));
  let T; const tk = 'top' + [body, o.hat === 'hood', o.apron, o.stripe, !!o.hero, o.print, o.legs === 'skirt', q ? key : ''].join(); add(tk, g => { T = CUTS.get(tk + q) || top(g, q, o, key); CUTS.set(tk + q, T); }); if (body === 'tee' || body === 'vest' || body === 'dress') add('arms', g => bareArms(g, q));
  add('legs' + [body === 'wetsuit' || body === 'dress' || body === 'vest' ? body : '', o.legs, (o.body === 'wetsuit' ? 'fin' : o.shoe || (o.hero ? 'boot' : 'sneaker')) === 'boot', o.stripe && o.legs === 'skirt', o.print === 'suit'].join(), g => legs(g, q, { ...o, shoe: o.shoe || (o.hero ? 'boot' : 'sneaker') }));
    add('shoes' + [body === 'wetsuit', o.shoe, !!o.hero, o.legs === 'shorts' || o.legs === 'skirt' || body === 'dress'].join(), g => shoes(g, q, o));
  if (o.scarf) add('scarf' + (o.scarf === 'short'), g => scarf(g, q, o)); if (o.bag) add('bag' + o.bag + body + !!o.hero, g => bag(g, q, o, CUTS.get(tk + q))); return L;
}
const CUTS = new Map();
// everybody far off shares one shape. Pieces that a person does not wear are folded away to nothing
function distant(g, tiny) {
  const n = tiny ? 4 : 7, k = tiny ? 3 : 4, arm = s => chain('arm' + s, 1.065, .03, 'fore' + s, .85, .02, 'hand' + s), lg = s => chain('thigh' + s, .49, .04, 'shin' + s), tor = chain('chest', 1.13, .06, 'spine', 1.0, .05, 'hips'), f = b => on('f_' + b), skull = on('head');
  g.lathe([0, 0, -.004], tiny ? [[.06, .80], [.142, .87], [.132, 1.05], [.166, 1.27], [.055, 1.42]] : [[.05, .79], [.140, .84], [.144, .92], [.130, 1.04], [.158, 1.20], [.170, 1.29], [.120, 1.35], [.052, 1.42]], n, { sz: .74, bones: tor, styles: [{ part: 'top' }, { part: 'pants' }, { part: 'skin' }], cell: (i, j) => j < (tiny ? 1 : 2) ? 1 : !tiny && j === 6 ? 2 : 0 });
  for (const s of [-1, 1]) { const e = s > 0 ? 'L' : 'R', st = [{ part: 'top' }, { part: 'fore' }, { part: 'skin' }, { part: 'pants' }, { part: 'shin' }, { part: 'shoe' }];
    const A = tiny ? [[.150, 1.31, 0, .055], [.222, 1.065, -.01, .046], [.252, .76, .028, .026]] : [[.140, 1.325, 0, .045], [.178, 1.29, 0, .064], [.222, 1.065, -.012, .050], [.248, .87, .02, .042], [.253, .80, .03, .036], [.250, .70, .03, .014]];
    g.tube(A.map(p => [p[0] * s, p[1], p[2]]), A.map(p => p[3]), tiny ? 3 : 4, { styles: st, bones: arm(e), cell: (i, j) => tiny ? j ? 1 : 0 : j < 2 ? 0 : j < 3 ? 1 : 2 });
    const G = tiny ? [[.080, .87, 0, .075], [.095, .48, .01, .056], [.096, .04, 0, .050]] : [[.076, .885, -.004, .074], [.090, .70, 0, .070], [.095, .49, .013, .057], [.096, .28, -.006, .053], [.096, .10, -.012, .050]];
      g.tube(G.map(p => [p[0] * s, p[1], p[2]]), G.map(p => p[3]), k, { styles: st, bones: lg(e), cell: (i, j) => (tiny ? j : j > 1) ? 4 : 3 }); const F = tiny ? [[s * .096, .045, -.07], [s * .098, .035, .155]] : [[s * .096, .055, -.085], [s * .096, .060, -.02], [s * .098, .045, .09], [s * .098, .030, .160]];
      g.tube(F, tiny ? [[.045, .045], [.042, .030]] : [[.030, .040], [.046, .055], [.050, .040], [.030, .022]], tiny ? 4 : 5, { styles: st, bones: on('foot' + e), cell: () => 5 }); }
  g.ball([0, 1.555, 0], [.106, .130, .120], n, tiny ? 3 : 5, { part: 'skin', bones: skull }); if (!tiny) for (const s of [-1, 1]) g.grid(1, 1, (u, v) => [s * .042 + (u - .5) * .024, 1.555 + (v - .5) * .040, .119 - abs(s * .042 + (u - .5) * .024) * .22], { styles: [{ c: [.03, .025, .025], l: 'plastic' }], bones: skull });
  // hair, open at the face
  const hairy = (H, W, m) => g.grid(n, m, (u, v) => { const a = (u - .5) * PI * 2, lo = abs(a) < .7 ? .34 : abs(a) < 1.7 ? .06 : -.80, e = PI / 2 + (lo - PI / 2) * v; return [sin(a) * cos(e) * W, 1.592 + sin(e) * H, -.016 + cos(a) * cos(e) * (W + .012)]; }, { wrap: true, flip: true, part: 'hair', bones: f('puff') }); hairy(.136, .126, tiny ? 2 : 3);
  g.grid(tiny ? 2 : 5, tiny ? 1 : 2, (u, v) => { const a = PI + (u - .5) * 2.7; return [sin(a) * .122, 1.58 - v * .33, -.014 + cos(a) * (.120 + .014 * v)]; }, { part: 'hair', flip: true, bones: f('long') });
  g.lathe([0, 0, 0], tiny ? [[.24, .50], [.128, 1.0]] : [[.245, .50], [.190, .74], [.126, 1.0]], n, { sz: .84, part: 'gown', bones: f('skirt') }); g.lathe([0, 0, -.004], tiny ? [[.196, .72], [.150, .92]] : [[.200, .72], [.176, .82], [.146, .98]], n, { sz: .80, part: 'top', bones: f('coat') });
  if (!tiny) g.ball([0, 1.695, -.115], .046, 5, 3, { part: 'hair', bones: f('bun') }); g.lathe([0, 1.600, -.014], tiny ? [[.139, 0], [.100, .10], [.001, .135]] : [[.138, -.008], [.140, .030], [.112, .095], [.001, .137]], n, { sz: 1.04, part: 'cap', bones: f('dome') });
    g.lathe([0, 1.598, -.014], [[.128, .008], [.235, -.016]], n, { flip: true, part: 'cap', bones: f('brim') }); if (!tiny) g.ball([0, 1.17, -.20], [.125, .175, .075], 5, 3, { part: 'accent', bones: f('pack') });
}

// ---- the crowd
export class Rig { // one skeleton: angles in, matrices out. ls: how each bone is stretched (a person's own build), which moves the joints after it
  constructor() { this.r = new Float32Array(NB * 3); this.o = new Float32Array(NB * 3); this.s = new Float32Array(NB).fill(1); this.w = new Float32Array(NB * 12); this.ls = new Float32Array(NB * 3).fill(1); }
  set(b, x = 0, y = 0, z = 0) { b *= 3; this.r[b] = x; this.r[b + 1] = y; this.r[b + 2] = z; }
  add(b, x = 0, y = 0, z = 0) { b *= 3; this.r[b] += x; this.r[b + 1] += y; this.r[b + 2] += z; }
  put(b) { b *= 3; const r = this.r; r[b] = V[0]; r[b + 1] = V[1]; r[b + 2] = V[2]; } // the same two, with the numbers laid out in V (poses.js)
  more(b) { b *= 3; const r = this.r; r[b] += V[0]; r[b + 1] += V[1]; r[b + 2] += V[2]; }
  mix(from, k) { for (let i = 0; i < this.r.length; i++) { this.r[i] = from.r[i] + (this.r[i] - from.r[i]) * k; this.o[i] = from.o[i] + (this.o[i] - from.o[i]) * k; } }
  copy(q) { this.r.set(q.r); this.o.set(q.o); this.s.set(q.s); }
  solve(root) {
    const { r, o, s, w, ls } = this; for (let i = 0; i < NB; i++) {
      const b = BONES[i], p = b[1], j = i * 3, m = i * 12, P = p < 0 ? root : w, q = p < 0 ? 0 : p * 12, a = cos(r[j]), e1 = sin(r[j]), c = cos(r[j + 1]), d = sin(r[j + 1]), e = cos(r[j + 2]), f = sin(r[j + 2]), k = s[i];
      const l0 = c * e * k, l1 = -c * f * k, l2 = d * k, l4 = (a * f + e1 * e * d) * k, l5 = (a * e - e1 * f * d) * k, l6 = -e1 * c * k, l8 = (e1 * f - a * e * d) * k, l9 = (e1 * e + a * f * d) * k, l10 = a * c * k; let x = o[j], y = o[j + 1], z = o[j + 2]; if (p >= 0) { const H = BONES[p], h = p * 3; x += (b[2] - H[2]) * ls[h]; y += (b[3] - H[3]) * ls[h + 1]; z += (b[4] - H[4]) * ls[h + 2]; }
      for (let t = 0; t < 12; t += 4) { const A = P[q + t], E = P[q + t + 1], C = P[q + t + 2]; w[m + t] = A * l0 + E * l4 + C * l8; w[m + t + 1] = A * l1 + E * l5 + C * l9; w[m + t + 2] = A * l2 + E * l6 + C * l10; w[m + t + 3] = A * x + E * y + C * z + P[q + t + 3]; }
    }
  }
}
const SKIN = [[.80, .50, .36], [.52, .30, .19], [.90, .62, .47], [.36, .20, .13], [.68, .42, .28], [.24, .13, .085], [.74, .47, .33]];
export const skinTone = i => SKIN[((i % SKIN.length) + SKIN.length) % SKIN.length];
// plain words for hair come out a little different from one outfit to the next (never for the player, or under a hat)
const VARY = { short: ['short', 'side', 'messy', 'crop', 'side'], long: ['long', 'waves', 'plait', 'long'], curly: ['curly', 'afro', 'curly'], pony: ['pony', 'braids', 'pony'] };
const styled = o => { const L = !o.hero && !o.hat && !o.asis && VARY[o.hair]; return L ? { ...o, hair: L[[o.body, o.legs, o.shoe, o.bag, o.scarf, o.apron, o.stripe, o.beard].join('.').split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % L.length] } : o; };
let NEXT = 0;
// whatever is hung on a person later has its place from the start: people who all have the same places are read by the browser's quick way, and a crowd of thirty kinds is not
const none = undefined, SLOTS = { row: 0, thin: 0, t: 0, blend: 1, drop: 0, spin: 0, fm: none, fa: none, lods: none, own: none, worn: none, done: none, far: none, dist: none, seen: none, wait: none, base: none, slope: none, vy: none, squat: none, pivot: none, headSize: none, grow: none, ahead: none, toe: none, tail: none, globe: none, up: none, ex: none, ghost: none, self: none, soft: none, busy: none, snap: none, seat: none, gaze: none, unseen: none, talking: none, singing: none, sing: none, gape: none, sway: none, steer: none, noShade: none, home: none };
export class Person {
  constructor(o) { Object.assign(this, { x: 0, y: 0, z: 0, ry: 0, rx: 0, rz: 0, size: 1, speed: 0, phase: 0, act: '', look: 0, lookx: 0, turn: 0, happy: 0, hold: '', id: NEXT++, visible: true, shadow: true, air: 0, k: 1, items: [], ...SLOTS }, o.at || {}); this.o = o; this.rig = new Rig(); this.last = new Rig(); this.was = ''; this.root = new Float32Array(12); this.wear = wears(o); }
}
// what still shows from far away
function wears(o) { const b = o.body || 'coat', H = o.hat, [long, bun, puff] = FARHAIR[o.hair || 'short'] || FARHAIR.short, hid = H === 'cap' || H === 'sun' || H === 'beanie' || H === 'helmet' || H === 'racer' || H === 'hood';
  return { skirt: b === 'dress' ? 1 : o.legs === 'skirt' ? .92 : 0, skirtLen: b === 'dress' ? 1 : .8, coat: b === 'coat' || b === 'parka' ? 1 : 0, long: long && !(H === 'racer' || H === 'hood') ? long : 0, bun: bun && !hid ? 1 : 0, puff: hid ? min(1, puff) * (H === 'hood' || H === 'racer' ? .2 : .96) : puff,
  dome: hid ? H === 'hood' || H === 'racer' ? 1.12 : 1 : 0, brim: H === 'sun' ? 1 : H === 'cap' ? .74 : 0, brimZ: H === 'cap' ? .1 : 0, pack: o.bag === 'backpack' ? 1 : 0 }; }
export class Crowd {
  constructor(R, tex, max = 64, o = {}) {
    this.R = R; this.tex = tex; this.max = max; this.a = new Float32Array(COLS * max * 4); const t = this.t = R.own(new THREE.DataTexture(this.a, COLS, max, THREE.RGBAFormat, THREE.FloatType)); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; this.u = { value: t };
      this.people = []; this.bodies = new Map(); this.things = new Map(); this.o = o; this.group = new THREE.Group(); (o.parent || R.root || R.scene).add(this.group); this.t0 = 0;
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.v = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
  }
  // detail: the player 0, near 1, middle 2, far 3, very far 4. The last two are one shape for the whole crowd
  body(o, lod) {
    const far = lod > 2, key = far ? 'everybody,' + lod : [o.body, o.legs, o.shoe, o.hair, o.hat, o.bag, o.scarf, o.hero, o.apron, o.stripe, o.gloves, o.beard, lod].join() + (o.print === undefined ? '' : ',' + o.print); let b = this.bodies.get(key); if (b) return b; b = { g: null, m: null, list: [], tris: 0, ours: true }; this.bodies.set(key, b);
    // while a world opens the shape itself is made with the other work put off, one at a time, so that inviting twenty people never holds the page up
    const make = () => { const g = weld(far ? [made(key, s => distant(s, lod === 4))] : outfit(o, lod), this.max), m = new THREE.Mesh(g, this.R.surface(this.tex, { crowd: this.u, people: 1, bump: .5, rim: .28, side: THREE.DoubleSide, light: this.o.light })); m.frustumCulled = false;
      this.R.add(m, { actor: true, cast: this.o.cast !== false, parent: this.group }); m.userData.noRain = true; b.g = g; b.m = m; b.tris = g.index.count / 3; }; if (this.R.later) this.R.later.push((function* () { make(); yield; })()); else make(); return b;
  }
  person(o) {
    if (this.people.length >= this.max) throw new Error('crowd is full'); o = styled(o); const p = new Person(o); p.row = this.people.length; this.people.push(p); if (o.hero) p.lods = [0, 0, 0, 0].map(() => this.body(o, 0)); else p.lods = [1, 2, 3, 4].map(q => this.body(o, q)); p.own = !p.lods[0].ours; this.paint(p, o); return p;
  }
  // set clothes colours: skin, top, trim, pants, hair, shoe, accent, glow
  paint(p, o = p.o) {
    p.worn = o; const skin = o.skin || skinTone(p.id * 3 + 1), t = o.top || [.3, .35, .4], pants = o.pants || [.1, .11, .14], hc = (o.hairc || [.05, .04, .04]).map(v => v * 1.06 + .020), acc = o.accent || [.6, .1, .08], short = o.body === 'tee' || o.body === 'vest' || o.body === 'dress',
      bare = o.body !== 'wetsuit' && (o.legs === 'shorts' || o.legs === 'skirt' || o.body === 'dress'); if (!p.fm || p.fm.of !== p.size || p.fm.id !== p.id) { p.fm = form({ id: p.id, size: p.size, own: p.own, o: { ...o, skin } }); p.fm.of = p.size; p.fm.id = p.id; p.rig.ls = p.fm.ls; }
    const c = { skin, top: t, trim: o.trim || t.map(v => v * .5), pants, hair: hc, shoe: o.shoec || [.16, .09, .06], accent: acc, glow: o.glow || [.35, 1, .85], eye: p.fm.eyes, brow: hc.map((v, i) => v * .55 + .25 * skin[i] * (v > .3 ? .8 : .12)), fore: short ? skin : t, shin: bare ? skin : pants, cap: o.hat === 'hood' ? t : acc, gown: o.body === 'dress' ? t : pants };
    for (const k in PART) { const i = (p.row * COLS + 63 + PART[k]) * 4; this.a.set(c[k], i); this.a[i + 3] = k === 'glow' && o.hero ? (o.glowPower ?? .75) : 0; }
  }
  // a thing people hold: register its shape once, then person.items.push({ thing, bone, at:[x,y,z], turn:[x,y,z], size })
  thing(name, geo, mat, max = this.max) { const m = new THREE.InstancedMesh(geo, mat, max); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.R.add(m, { actor: true, cast: this.o.cast !== false, parent: this.group }); m.userData.noRain = true; this.things.set(name, m); return m; }
  boneAt(p, bone, out = new THREE.Vector3(), off = [0, 0, 0]) { const w = p.rig.w, m = B[bone] * 12; return out.set(w[m] * off[0] + w[m + 1] * off[1] + w[m + 2] * off[2] + w[m + 3], w[m + 4] * off[0] + w[m + 5] * off[1] + w[m + 6] * off[2] + w[m + 7], w[m + 8] * off[0] + w[m + 9] * off[1] + w[m + 10] * off[2] + w[m + 11]); }
  // cam2: a second pair of eyes, when two play. Everybody is made ready for whichever of the two is nearer
  update(dt, cam, lod = 1, cam2 = null) {
    this.t0 += dt; this.frame = (this.frame || 0) + 1; const c = cam.position, a = this.a, { m, q, e, v } = this, f = cam.getWorldDirection(this.fw ||= new THREE.Vector3()); for (const b of this.bodies.values()) { b.list.length = 0; b.list.cast = 0; } for (const t of this.things.values()) t.count = 0; const me = this.me ||= this.people.find(p => p.o.hero), under = this.o.shade === false ? null : this.under ||= new Contact(this.R, 48, { parent: this.group, how: this.o.shade ?? 1 }); under?.begin(c); const c2 = cam2?.position, f2 = cam2?.getWorldDirection(this.fw2 ||= new THREE.Vector3()), too = this.guest;
    for (const p of this.people) {
      if (!p.visible || p.ghost) continue; const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z; let d = len3(dx, dy, dz), behind = d > 9 && dx * f.x + dz * f.z < -4; if (c2) { const ex = p.x - c2.x, ez = p.z - c2.z, e = len3(ex, p.y - c2.y, ez); behind &&= e > 9 && ex * f2.x + ez * f2.z < -4; d = min(d, e); } if (d > (this.o.reach || 130) || behind && d > (this.o.behind ?? 30)) continue; /* reach, behind, casts: how far off people are drawn at all, drawn though they are behind you, and throw shadows */ const n = d < 10 * lod ? 0 : d < 25 * lod ? 1 : d < 60 * lod ? 2 : 3, hero = p.o.hero;
        { const L = p.lods[n].list; if (d < (this.o.casts ?? 27)) { L.unshift(p.row); L.cast = (L.cast || 0) + 1; } else L.push(p.row); } p.dist = d; if (!hero) this.thin(p, me, c, cam2, d, dt); const far = n > 1 && !hero, turned = p.far !== far; p.far = far;
      const every = hero || d < 3.5 ? 1 : !c2 && dx * f.x + dy * f.y + dz * f.z < d * .42 ? 4 : d < 16 ? 1 : d < 40 ? 2 : 4; /* whoever is out of the picture moves in larger steps */ p.wait = (p.wait || 0) + dt; if ((this.frame + p.row) % every && p.done && !turned) { this.holdThings(p); under?.put(p); continue; } const step = p.wait; p.wait = 0; p.done = true; if (p.fm.of !== p.size || p.fm.id !== p.id) this.paint(p, p.worn);
      e.set(p.rx, p.globe ? 0 : p.ry, p.rz); q.setFromEuler(e); if (p.globe) q.premultiply(p.globe); /* somebody on a round world stands whichever way is up there (play/round.js) */ v.setScalar(p.size * p.fm.high * (p.grow || 1)); /* grow: larger or smaller all over, as they are, after a door that makes them so (play/doors.js) */ m.compose(this.pv ||= new THREE.Vector3(), q, v); const E = m.elements; let r = p.root; const py = p.pivot || 0; // turn about the pivot (the hips when swimming)
      r[0] = E[0]; r[1] = E[4]; r[2] = E[8]; r[4] = E[1]; r[5] = E[5]; r[6] = E[9]; r[8] = E[2]; r[9] = E[6]; r[10] = E[10]; r[3] = p.x - E[4] * py; r[7] = p.y + py - E[5] * py; r[11] = p.z - E[6] * py;
      const act = p.act + '|' + p.hold; if (act !== p.was) { const seen = this.frame - (p.seen || -99) < 12; p.last.copy(p.rig); p.blend = seen ? 0 : 1; p.was = act; } p.seen = this.frame; p.t = this.t0 + (p.ahead || 0); /* ahead: time of their own, while the world stands still for a picture */ p.rig.o.fill(0); poseBody(p.rig, p, step); if (p.blend < 1) { p.blend = min(1, p.blend + step * (p.snap ? 12 : 5));
        const k = p.blend; p.rig.mix(p.last, k * k * (3 - 2 * k)); } if (!far) notice(p, too && len2(too.x - p.x, too.z - p.z) < len2(me.x - p.x, me.z - p.z) ? too : me, step); p.rig.solve(r);
      const w = p.rig.w, ls = p.rig.ls, o = p.row * COLS * 4; for (let i = 0; i < NB; i++) { const s = i * 12, h = i * 3, x = BONES[i][2], y = BONES[i][3], z = BONES[i][4], t = o + s, sx = ls[h], sy = ls[h + 1], sz = ls[h + 2]; for (let k = 0; k < 12;
        k += 4) { const A = w[s + k] * sx, Q = w[s + k + 1] * sy, C = w[s + k + 2] * sz; a[t + k] = A; a[t + k + 1] = Q; a[t + k + 2] = C; a[t + k + 3] = w[s + k + 3] - A * x - Q * y - C * z; } }
      if (far) pieces(p, a, o); else small(p, a, o, step, n === 0 || hero); this.holdThings(p); under?.put(p);
    }
    under?.end();
    for (const b of this.bodies.values()) { if (!b.g) continue; const r = b.g.attributes.aRow, L = b.list; for (let i = 0; i < L.length; i++) r.array[i] = L[i]; r.needsUpdate = true; b.g.instanceCount = L.length; b.m.visible = L.length > 0; b.m.userData.casting = L.cast; b.m.userData.total = L.length; }
    for (const t of this.things.values()) { t.instanceMatrix.needsUpdate = true; t.visible = t.count > 0; } this.t.needsUpdate = true;
  }
  // nobody stands in the way of the player: whoever is between the camera and them, or right up against the camera, thins out to a screen of dots
  thin(p, me, c, cam2, d, dt) {
    let want = 0; if (p.globe) { if (d < 9 && !cam2 && me && me.visible && !me.ghost && me.up) { const u = me.up, ax = me.x + u.x * 1.1 - c.x, ay = me.y + u.y * 1.1 - c.y, az = me.z + u.z * 1.1 - c.z, L = len3(ax, ay, az), bx = p.x + p.up.x - c.x, by = p.y + p.up.y - c.y, bz = p.z + p.up.z - c.z, k = (bx * ax + by * ay + bz * az) / (L * L || 1), off = len3(bx - ax * k, by - ay * k, bz - az * k); if (k > -.1 && k * L < L - .45 && off < .8) want = .88; } } else if (d < 9 && !cam2 && me && me.visible && !me.ghost && !this.o.solid && !this.solid) {
      const ax = me.x - c.x, az = me.z - c.z, L = ax * ax + az * az, bx = p.x - c.x, bz = p.z - c.z, k = L > .04 ? (bx * ax + bz * az) / L : 0, off = abs(bx * az - bz * ax) / (sqrt(L) || 1), high = c.y - p.y - 1.8 * p.size;
      if (k > -.1 && k * sqrt(L) < sqrt(L) - .45 && off < .62 && high < .9) want = .88; else if (d < 2.4 && len2(bx, bz) < .75 && high < .3) want = .94;
    }
    const was = p.thin || 0; if (was === want) return; const now = abs(want - was) < .02 ? want : was + (want - was) * (1 - exp(-dt * 9)); p.thin = now; this.a[(p.row * COLS + 63) * 4] = now;
  }
  holdThings(p) { if (p.thin > .5) return; const { m } = this; for (const it of p.items) { const t = this.things.get(it.thing); if (!t || it.off || t.count >= t.instanceMatrix.count) continue; const w = p.rig.w, s = B[it.bone] * 12, E = m.elements; E[0] = w[s]; E[4] = w[s + 1]; E[8] = w[s + 2]; E[12] = w[s + 3]; E[1] = w[s + 4]; E[5] = w[s + 5];
    E[9] = w[s + 6]; E[13] = w[s + 7]; E[2] = w[s + 8]; E[6] = w[s + 9]; E[10] = w[s + 10]; E[14] = w[s + 11]; E[3] = E[7] = E[11] = 0; E[15] = 1; if (!it.m || it.live) it.m = new THREE.Matrix4().compose(new THREE.Vector3(...(it.at || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(it.turn || [0, 0, 0]))),
    new THREE.Vector3().setScalar(it.size || 1)); m.multiply(it.m); m.toArray(t.instanceMatrix.array, t.count++ * 16); } }
}
