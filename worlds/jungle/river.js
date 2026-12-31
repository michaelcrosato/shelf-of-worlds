// The second chapter: down the river by raft. This file is the river as a place of its own: when it is built, how one comes to it and goes home, its light, its water, and what there is of it at any moment.
// The ride and its story are in ride.js, the land in riverparts.js, the numbers in riverplan.js, those who come along in riverfolk.js.
import { THREE } from '../../engine/world.js';
import { Place } from '../../engine/gfx/place.js';
import { Skies } from '../../engine/gfx/skies.js';
import { riverWater, Spray } from '../../engine/gfx/river.js';
import { motes, Sparks } from '../../engine/gfx/weather.js';
import { mist, falls } from './water.js';
import { Holds } from '../../engine/play/climb.js';
import { Thicket } from './plants.js';
import { RUN, PARTS, RMAP, GATE, LOW, SEA, partAt, ground, openAt, clamp, smooth, lerp } from './riverplan.js';
import { BUILD, P, yaw } from './riverparts.js';
const { max, min, abs, hypot, sin, cos, exp, PI, round } = Math, nrm = v => { const l = hypot(...v); return v.map(q => q / l); };

// ---- the light on the way down: an afternoon that turns to evening as you go. Each part says only what it does differently from the tunnel
const HAZE = { reach: 170, noise: .5 }, BASE = {
  sky: { zen: [.13, .40, .66], hor: [.86, .88, .78], gnd: [.09, .15, .11], glow: [.80, .56, .28], disk: [70, 56, 34], sun: nrm([-.62, .66, .42]), k: [3.6, 5, 5, 9], ambient: .92,
    clouds: { cover: .34, tall: 1.1, thick: .8, lit: [2.7, 2.3, 1.8], dark: [.84, .86, .90], seed: 3.1, drift: .0004 } },
  sunCol: [5.6, 4.3, 2.6], fill: [.020, .046, .036], wind: [-.9, .1, .28, 0], haze: { ...HAZE, density: [.0040, .0120, .060, 0], color: [.090, .155, .125], sun: [.92, .72, .36, .55], sky: .30 },
    grade: { exposure: .66, contrast: .50, saturation: 1.10, bloomMix: .11, bloomAdd: .05, knee: 1, vignette: .60, grain: .012, fringe: .002, lo: [-.008, .004, .006], hi: [.018, .012, -.012] }, env: { size: 64 },
    shadow: { near: 26, far: 120, actors: 20, up: 80 }, wet: 0 };
const NIGHT = { sky: { zen: [.0075, .022, .060], hor: [.040, .100, .160], gnd: [.012, .032, .040], glow: [.07, .13, .20], disk: [5, 6, 7], sun: nrm([-.72, .42, .30]), k: [2.8, 7, 5, 9], stars: 2.2, moon: 1, ambient: 1.7,
  clouds: { cover: .26, lit: [.26, .39, .56], dark: [.022, .044, .084], seed: 6.3 } }, sunCol: [.44, .72, 1.08], fill: [.008, .024, .038], haze: { ...HAZE, density: [.0036, .0120, .060, 0], color: [.016, .044, .074],
  sun: [.075, .135, .205, .6], sky: .30 }, grade: { exposure: 1.24, contrast: .42, saturation: 1.14, bloomMix: .14, bloomAdd: .08, vignette: .68, lo: [-.004, .003, .018], hi: [-.004, .006, .010] } };
const way = (name, look, set) => ({ name, set: { night: 0, lamps: 0, gold: 0, ...set }, look });
export const LIGHTS = {
  p0: { ...way('The way down', {}), own: true },
  p1: way('', { sky: { sun: nrm([-.80, .52, .26]), zen: [.12, .36, .64], glow: [.86, .58, .28], clouds: { seed: 3.1 } }, sunCol: [5.8, 4.2, 2.3], fill: [.026, .034, .046],
    haze: { density: [.0034, .0080, .060, 0], color: [.115, .145, .165], sun: [.86, .62, .32, .55], sky: .24 }, grade: { exposure: .70 } }),
  p2: way('', { sky: { sun: nrm([-.74, .46, .48]), zen: [.13, .37, .64], glow: [.92, .56, .24], hor: [.92, .86, .70] }, sunCol: [5.9, 3.9, 1.95], haze: { density: [.0032, .0090, .070, 0], color: [.120, .160, .165],
    sun: [.95, .62, .28, .55], sky: .30 }, grade: { exposure: .62 } }),
  p3: way('', { sky: { sun: nrm([-.90, .235, .40]), zen: [.10, .27, .54], hor: [.98, .74, .52], gnd: [.14, .14, .13], glow: [.92, .46, .17], disk: [60, 40, 19], clouds: { cover: .40, lit: [3.1, 1.95, 1.15], dark: [.66, .60, .72],
    seed: 5.2 } }, sunCol: [5.6, 2.95, 1.12], fill: [.030, .034, .044], wind: [-.9, .1, .10, 0], haze: { density: [.0018, .0075, .120, 0], color: [.150, .150, .165], sun: [.78, .40, .17, .60], sky: .20 },
    grade: { exposure: .62, contrast: .56, saturation: 1.10, hi: [.022, .006, -.014] } }, { gold: 1 }),
  p4: way('', { sky: { sun: nrm([-.985, .115, -.055]), zen: [.105, .185, .36], hor: [1.10, .60, .36], gnd: [.13, .11, .12], glow: [1.10, .40, .13], disk: [44, 21, 7], stars: .25,
    clouds: { cover: .46, lit: [3.0, 1.30, .72], dark: [.40, .34, .50], seed: 7.7 } }, sunCol: [4.3, 1.75, .56], fill: [.034, .034, .056], haze: { density: [.0017, .0070, .120, 0], color: [.115, .105, .140],
    sun: [.70, .27, .10, .60], sky: .20 }, grade: { exposure: .72, contrast: .54, saturation: 1.12, hi: [.024, .002, -.012] } }, { lamps: 1, gold: 1 }),
  night: { ...way('Blue night', NIGHT, { night: 1, lamps: 1 }), help: 'The moon on the water, lamps at the mouth, and fireflies all the way.' }
};
// between the high walls little of the moon comes down, so more is given there
LIGHTS.n1 = { ...LIGHTS.night, look: { ...NIGHT, fill: [.030, .066, .096], grade: { ...NIGHT.grade, exposure: 1.42 } } };
// one page of the menu for all of it: the river's own hours, and a night
class RiverSkies extends Skies {
  constructor(W, list, K) { super(W, list); this.K = K; } on() { return this.now[0] === 'n' ? 'night' : 'p0'; }
  list() { return ['p0', 'night'].map(id => ({ id, name: this.L[id].name, help: id === 'night' ? this.L.night.help : 'Afternoon under the leaves, evening over the drowned city, sunset at the sea.', on: id === this.on() })); }
  go(id, s) { if (id === 'p0' && s === undefined) id = 'p' + this.K.part; super.go(id === 'night' && this.K.part === 1 ? 'n1' : id, s ?? (id === 'night' ? 3.4 : undefined)); }
}

// ---- how much sky each place can see: worked out from the shape of the river, once, in a small box of numbers
function* openness(R) {
  const w = 128, d = 64, L = 8, a = new Uint8Array(w * d * L * 4), [x0, z0] = RMAP.org, [W_, D_] = RMAP.size; for (let k = 0; k < L; k++) { const h = (exp(k / (L - 1) * 5.3) - 1) / 4;
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const o = openAt(x0 + (i + .5) / w * W_, z0 + (j + .5) / d * D_, h), q = (((k * d) + j) * w + i) * 4;
    for (let e = 0; e < 3; e++) a[q + e] = clamp(o[e] * .5 + .5) * 255; a[q + 3] = clamp(o[3]) * 255; } yield; }
  const t = new THREE.Data3DTexture(a, w, d, L); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.needsUpdate = true; R.own(t); return t;
}
export class Chapter {
  constructor(W) { this.W = W; this.on = false; this.ready = false; this.part = 0; this.built = [0, 0, 0, 0, 0]; this.plants = []; this.boughs = []; this.heads = []; this.falls = []; this.beams = []; this.job = null; this.T = {};
    this.dark = 0; }
  // ---- made the first time it is wanted, a little at a time: what is common to all of it, then each part
  *begin() {
    const W = this.W, R = W.R; this.home = new Place(W); const map = { ...RMAP, height: ground, hres: 512 }; this.map = map; const tex = yield* RUN.levels(R, map, R.quality.tex > 256 ? 512 : 384); map.ground = R.own(tex);
      this.vis = yield* openness(R); const bounce = new THREE.DataTexture(new Uint8Array([24, 30, 20, 255]), 1, 1); bounce.needsUpdate = true; this.bounce = R.own(bounce);
    this.away = new Place(W, { map, space: { height: ground, bounds: [-1040, -420, 60, 160], kind: () => 'water' }, sh: { at: [-60, 8, 4], far: 122 } }); this.away.u = { uVis: this.vis, uBounce: this.bounce };
      this.away.make(() => { R.setMap = R.setMap; this.water = riverWater(R, { mirror: 1 }); this.water.tone.value.w = 602; this.spray = new Spray(R, R.quality.lod < .7 ? 130 : 240);
      const mk = (count, size, gravity, color, fade) => new Sparks(R, { count, size, gravity, fade, color }), W_ = this.away.w; W_.sparks = mk(90, .05, .6, [1, .85, .35], .8);
      W_.bits = W_.dust = mk(70, .04, 5, [.30, .62, .16], 1.2); W_.drops = mk(110, .038, 9.5, [.62, .74, .74], 1.1); W_.ring = this.water.ring; W_.pads = []; W_.chute = () => null;
      W_.waterAt = (x, z) => { const e = RUN.near(x, z); return e.s > 860 || abs(e.q) < e.w + 1 ? RUN.base(min(960, max(0, e.s))) : null; }; W_.flowAt = () => [0, 0];
      this.motes = [motes(R, { count: 260, size: .007, box: 17, fall: .02, wind: .3, sway: .5, color: [1, .95, .72], alpha: .7, sunK: 1.1 }),
      motes(R, { count: 30, size: .055, box: 26, fall: .7, wind: .6, sway: .9, shape: 'leaf', color: [.70, .58, .16], alpha: 1, sunK: .6 })]; }); yield;
  }
  *make(i) {
    if (this.built[i] > 1) return; this.built[i] = 1; const W = this.W, R = W.R, G = new THREE.Group(); G.matrixAutoUpdate = false; this.T[i] = { G, plants: [] }; let own = null; const was = this.plants;
      const g = this.away.grow((function* (K) { const root = R.root; R.root = W.root = G; root.add(G); K.plants = K.T[i].plants; const it = BUILD[i](W, K); for (;;) { R.root = W.root = G; const r = it.next();
      R.root = W.root = root; if (r.done) break; yield r.value; } yield* K.surface(i, G); })(this)); void own; void was;
    // (what the engine puts off while a world opens is put off here too, and done between the frames)
    for (;;) { const L = [], S = []; const a = R.later, b = R.soon; R.later = L; R.soon = S; let r; try { r = g.next(); } finally { R.later = a; R.soon = b; } for (const j of L) for (const _ of j) { void _; yield;
      } for (let n = 0; S.length && n < 4000; n++) { for (let q = S.length - 1; q >= 0; q--) if (S[q].next().done) S.splice(q, 1); if (S.length) yield 'wait'; } if (r.done) break; yield r.value; }
    this.built[i] = 2; this.grown = null; yield;
  }
  // all the green of the parts there are, in one set of drawing calls
  green() { const L = []; for (const i of [this.part, this.part + 1]) if (this.built[i] === 2) L.push(...this.T[i].plants); const key = this.part + ':' + L.length; if (this.grown === key) return; this.grown = key;
    const f = () => { this.W.riverGreen?.dispose?.(); if (this.thicket) for (const T of this.thicket.sets) { for (const b of T.all) { b.mesh.removeFromParent(); b.mesh.geometry.dispose(); b.mesh.dispose();
    } for (const c of T.casts) { c.mesh.removeFromParent(); c.mesh.dispose(); } } this.thicket = L.length ? new Thicket(this.W, L) : null; }; this.away.there ? f() : this.away.make(f); }
  // the water of one part, in lengths that can be left out when they are behind you
  *surface(i, G) {
    const R = this.W.R, A = PARTS[i], low = R.quality.lod < .7, O = [{ ds: 1.6, cols: 16 }, { ds: 1.5, cols: 18 }, { ds: low ? .85 : .62, cols: low ? 22 : 30 }, { ds: 4, cols: 22 }, { ds: 2.6, cols: 20 }][i],
      n = max(1, round((A.s1 - A.s0) / (i === 2 ? 16 : 46))); const add = (g, o) => { const m = new THREE.Mesh(g, this.water); m.renderOrder = 8; R.add(m, { mirror: false, parent: G, ...o }); return m; };
      for (let k = 0; k < n; k++) { add(RUN.mesh(lerp(A.s0, A.s1, k / n), lerp(A.s0, A.s1, (k + 1) / n), { ...O, deep: ground, out: 1.10 })); yield; }
    if (i === 4) { const S = [965, 985, 1010, 1040, 1080, 1150, 1300, 1600, 2300], Q = [-1500, -500, -220, -120, -70, -40, -18, 0, 18, 40, 70, 120, 220, 500, 1500], V = [], F = [], B = [], T = [], I = [];
      const row = (s, L) => { for (const q of L) { const p = RUN.place(s, -q), e = clamp((s - 965) / 90); V.push(p[0], SEA, p[1]); F.push(.3 - .2 * e, 0, .04, 5); B.push(s, -q, .03 * (1 - e)); T.push(p[2], p[3], 0, 0); } };
      for (const s of S) row(s, Q); for (let r = 0; r < S.length - 1; r++) for (let c = 0; c < Q.length - 1; c++) { const a = r * Q.length + c, b = a + Q.length; I.push(a, a + 1, b + 1, a, b + 1, b); }
      // and round the village, outside the river's own edge
      for (const e of [1, -1]) { const st = V.length / 3, S2 = [905, 920, 935, 950, 965], Q2 = [1.0, 14, 40, 90, 200, 500];
        for (const s of S2) for (const q of Q2) { const w = RUN.width(s) * 1.10, p = RUN.place(s, e * (w + (q === 1 ? 0 : q))); V.push(p[0], SEA, p[1]); F.push(.12, 0, .02, 3); B.push(s, e * (w + q), .02);
        T.push(p[2], p[3], 0, 0); } for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const a = st + r * 6 + c, b = a + 6; if (e < 0) I.push(a, a + 1, b + 1, a, b + 1, b); else I.push(a, b + 1, a + 1, a, b, b + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(F), 4));
        g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(B), 3)); g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(T), 4)); g.setIndex(I); g.computeBoundingSphere(); add(g); }
  }
  // columns of light that fall through the roof: [s, q, how wide]
  beam(h, list) { for (const [s, q, r] of list) { const p = P(s, q); this.beams.push({ s, x: p[0], z: p[1], y: RUN.base(s), h, r }); } }
  // the leaves of the gate: 0 shut, 1 open
  swing() { for (const l of this.doors || []) l.G.rotation.y = l.a + (l.e > 0 ? PI : 0) + l.e * (this.gateK || 0) * 1.42; }
  // work for a few thousandths of a second at a time. all: until it is done
  work(ms) { if (!this.job) return true; const t = performance.now(); do { const r = this.job.next(); if (r.done) { this.job = null; return true; } if (r.value === 'wait' && ms < 1e6) break; } while (performance.now() - t < ms);
    return false; }
  want(i) { const K = this; if (this.job || this.home && this.built[i] === 2 && (i > 3 || this.built[i + 1] === 2)) return;
    this.job = (function* () { if (!K.home) yield* K.begin(); for (const k of [i, i + 1]) if (k < 5 && K.built[k] < 2) yield* K.make(k); })(); }
  finish() { while (!this.work(1e9)); }
  // ---- there and back
  enter(s) {
    const W = this.W, R = W.R, i = partAt(s); this.want(i); this.finish(); if (this.built[i] < 2 || i < 4 && this.built[i + 1] < 2) { this.want(i); this.finish(); } this.part = i; this.on = true;
      this.hour = W.skies.on() === 'night' ? i === 1 ? 'n1' : 'night' : 'p' + i; this.old = W.skies;
    const A = this.away; if (!A.w.holds) { A.w.holds = new Holds(); A.w.paths = null; A.w.quest = this.quest || null;
      const def = Object.assign(Object.create(W.def), { weather: (w, v) => this.weather(v), turned: null, env: null }), me = this,
      RW = Object.create(W, { def: { value: def }, root: { get: () => A.root }, map: { value: this.map }, look: { value: { ...W.look, ...BASE } } }); Object.defineProperty(def, 'env', { get: () => me.envAt() }); this.RW = RW; }
    A.o.sh = this.middle(i); A.go(); this.show(); R.mirror({ y: this.mirrorY(), far: 240, hide: [], when: () => this.mirrored() }); if (!this.skies) this.skies = new RiverSkies(this.RW, LIGHTS, this); W.skies = this.skies;
      this.skies.now = '-'; this.skies.busy = false; this.skies.go(this.hour, .05); this.skies.finish(); this.green(); R.collectMirror();
  }
  leave() { if (!this.on) return; const W = this.W, R = W.R, S = this.old; this.on = false; W.skies = S; R.mirror(null); this.home.go(); S.write(S.cur); const K = R.skyU.uCloudK.value; R.skyU.uClouds.value = S.shown || R.blank;
    K.x = S.shown ? 1 : 0; K.y = S.cur.drift; R.drawShadow(1, R.sh.c, R.sh.far); R.shadowDirty = true; W.def.weather?.(W, S.cur.set, 0, S); R.collectMirror(); }
  middle(i) { const A = PARTS[i], p = P((A.s0 + A.s1) / 2); return { at: [p[0], lerp(RUN.base(A.s0), RUN.base(A.s1), .5) + 4, p[1]], far: [122, 122, 118, 142, 120][i] }; }
  envAt() { const A = PARTS[this.part], s = [150, 262, 470, 690, 900][this.part], p = P(s, this.part === 4 ? -6 : 0); void A; return [p[0], RUN.base(s) + [2.4, 3.2, 3, 3, 3][this.part], p[1]]; }
  mirrorY() { return [9.18, 8.9, 0, LOW, SEA][this.part]; } mirrored() { return this.part !== 2; }
  // only the part you are in and the next are there
  show() { for (const k in this.T) this.T[k].G.visible = +k === this.part || +k === this.part + 1; const C = this.away.there ? this.W.R.castStatic : this.away.r.castStatic; for (const o of C.children) { const m = o.userData.src;
    if (!m?.parent) continue; let q = m; while (q && q.parent !== this.away.root) q = q.parent; o.visible = !q || q.visible; } }
  // into the next part: its light comes in while you go, the one after it is begun
  to(i) { if (i === this.part) return; this.part = i; const W = this.W, R = W.R; this.show(); this.green(); const m = this.middle(i); this.away.shade(m.at, m.far); R.mirrorO.y = this.mirrorY();
    this.skies.go(this.skies.on() === 'night' ? 'night' : 'p' + i, 9); R.collectMirror(); if (i < 4) this.want(i); }
  weather(v) { const W = this.W; this.night = v.night; this.lampK = v.lamps; this.gold = v.gold; W.night = v.night; W.raining = 0; W.ride?.lit?.(); }
  // every frame, for whoever looks
  see() { const c = this.W.R.camera; this.thicket?.update(c, this.W.R.focus || c.position); }
  update(dt) { const W = this.W, R = W.R; W.sparks.update(dt); W.bits.update(dt); W.drops.update(dt); const m = this.water.mir.value; const want = this.mirrored() ? .96 : 0; m.x = R.mirrorO?.y ?? 0;
    m.y += (want - m.y) * min(1, dt * 1.5); this.spray.update(dt); this.work(R.quality.phone ? 3.5 : 6); if (!this.job && this.part < 4 && this.built[this.part + 1] < 2) this.want(this.part);
    if (this.grown === null) { this.show(); this.green(); R.warm(); } }
  close() { if (this.on) this.leave(); this.away?.free(); this.away = this.home = this.job = null; this.T = {}; }
}
void falls; void mist; void smooth; void abs; void sin; void cos; void yaw; void GATE; void max;
