// The second chapter: the morning after. This file is the mountain as a place of its own: when it is built, how one comes to it and goes home, its light, and what there is of it at any moment.
// The numbers are in skiplan.js, what stands there in skiland.js, what happens in skiday.js. Skis are engine/play/ski.js, the snow engine/gfx/slope.js.
import { THREE } from '../../engine/world.js';
import { Place } from '../../engine/gfx/place.js';
import { Skies } from '../../engine/gfx/skies.js';
import { Slope } from '../../engine/gfx/slope.js';
import * as P from './skiplan.js';
import { plant, Wood, range } from './skiland.js';
import { Day } from './skiday.js';
const { max, min, abs, hypot, exp } = Math, { sm, SUN, HOME, height } = P;

// ---- the light: a clear morning, and the same evening with a moon where the sun was
const MORNING = { light: 'both', snow: 1, sky: { zen: [.075, .235, .62], hor: [.60, .76, .98], gnd: [.50, .58, .74], glow: [.95, .70, .42], disk: [90, 74, 52], sun: SUN, k: [3.0, 6, 5, 9], stars: 0, moon: 0, aurora: 0, ambient: 1.0, clouds: { cover: .20, tall: .5, thick: .4, scale: .42, streak: .5, lit: [2.0, 1.85, 1.70], dark: [.70, .80, 1.0], seed: 4.4, drift: .0002 } },
  sunCol: [4.30, 3.32, 2.30], fill: [.05, .07, .11], wind: [.7, .3, .10, 0], haze: { density: [.00034, .0018, .020, 0], color: [.42, .60, .92], sun: [.62, .46, .28, .7], reach: 900, sky: 0, lamps: 0 }, grade: { exposure: .262, contrast: .38, saturation: 1.16, bloomMix: .05, bloomAdd: .03, knee: 1, vignette: .35, grain: .010, fringe: .001, lo: [-.004, .000, .010], hi: [.012, .006, -.008] } };
const EVENING = { sky: { zen: [.0085, .0190, .058], hor: [.034, .066, .135], gnd: [.030, .046, .090], glow: [.030, .046, .070], disk: [.95, 1.0, 1.08], sun: SUN, k: [2.6, 10, 5, 9], stars: 2.6, moon: 1, aurora: 1.2, auroraAt: [4.6, .6], ambient: 2.0, clouds: null }, sunCol: [.23, .335, .58], fill: [.012, .018, .036],
  haze: { density: [.0006, .0014, .03, 0], color: [.026, .046, .092], sun: [.05, .07, .11, .6], reach: 400, sky: 0, lamps: .10 }, grade: { exposure: .98, contrast: .34, saturation: 1.12, bloomMix: .09, bloomAdd: .07, knee: 1.1, vignette: .5, grain: .012, lo: [-.002, .000, .010], hi: [.014, .004, -.006] } };
export const SKIES = {
  morning: { name: 'This morning', help: 'Blue sky, low sun, and new snow on everything.', set: { lamps: .10, fall: 0, glow: 0, night: 0 } },
  torches: { name: 'The torch evening', help: 'The moon on the snow, and a light for everybody who comes down.', set: { lamps: 1, fall: 0, glow: 1, night: 1 }, look: EVENING }
};
const VEIL = 'position:fixed;inset:0;background:#dfe9f8;opacity:0;pointer-events:none;display:grid;place-items:center;color:#2a4468;font-size:1.5rem;font-weight:600;text-align:center;z-index:4';

export class Mountain {
  constructor(W) { this.W = W; this.on = this.busy = false; this.made = false; this.job = null; this.night = 0; this.day = new Day(this); }
  // ---- built the first time it is wanted, a little at a time
  *make() {
    const W = this.W, R = W.R; this.home = new Place(W); yield; for (const _ of P.shape()) { void _; yield; } const N = P.net(), w = P.NX + 1, h = P.NZ + 1;
    // the heights once more, coarse, for whatever asks how high it is over the ground; an open sky; and what the snow throws back
    const gw = 170, gh = 360, G = new Uint16Array(gw * gh * 4), F = THREE.DataUtils.toHalfFloat; const coarse = () => { for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) G[(j * gw + i) * 4] = F(N.H[min(h - 1, Math.round((j + .5) / gh * P.NZ)) * w + min(w - 1, Math.round((i + .5) / gw * P.NX))]); }; coarse(); yield;
    const mk = (a, x, y) => { const t = R.own(new THREE.DataTexture(a, x, y, THREE.RGBAFormat, THREE.HalfFloatType)); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; const ground = mk(G, gw, gh); this.back = mk(new Uint16Array(4), 1, 1);
    const map = this.map = { ...P.SKI, height, ground }; this.away = new Place(W, { map, space: { height, bounds: [P.SKI.org[0] + 8, P.SKI.org[1] + 30, P.SKI.org[0] + P.SKI.size[0] - 8, 47], kind: (x, z) => P.under(x, z) === 'ice' ? 'ice' : 'snow' }, sh: { at: [0, 8, -52], far: 118 } }); const A = this.away; A.u = { uVis: R.openVis, uBounce: this.back };
    // the village's walls are solid here too
    yield; const trees = yield* plant(W); this.trees = trees; { /* all but the firs that made room for the way down */ const kept = new Set(trees.map(t => t.x + ',' + t.z)), gone = new Set(W.trees.filter(t => !kept.has(t.x + ',' + t.z)).map(t => t.x + ',' + t.z)); A.s.grid = new Map(); for (const [k, L] of W.space.grid) A.s.grid.set(k, L.filter(o => !(o.r > 0 && gone.has(o.x + ',' + o.z)) && !(o.hw && hypot(o.x - P.BANK[0], o.z - P.BANK[1]) < 2.6))); } yield; A.make(() => { this.slope = new Slope(W, { ...P.SKI, cell: P.CELL, high: N.H, data: N, sun: SUN, hole: HOME, reach: 1300, look: (x, z, k) => { const a = N.deep[k], i = P.glaze(x, z, N.who[k], a); return [sm(.5 - a / 2.4) * (N.who[k] === 2 ? .75 : 1) * (1 - i), i]; } }); }); yield* this.slope.bake(trees); yield;
    A.make(() => { this.wood = new Wood(W, trees); }); yield; A.make(() => { this.range = range(R); R.add(this.range, { cast: false, mirror: false }); for (const t of trees) if (t.own) W.space.post(t.x, t.z, .30 * t.s, { y0: t.y - 1, y1: t.y + 4, cam: false }); }); yield; yield* this.day.make(A); this.made = true;
  }
  // everything an opening world puts off is put off here too, and done between the frames
  *grow() { const R = this.W.R, g = this.make(); for (;;) { const L = [], S = [], a = R.later, b = R.soon; R.later = L; R.soon = S; let r; try { r = g.next(); } finally { R.later = a; R.soon = b; } for (const j of L) for (const _ of j) { void _; yield; } for (let n = 0; S.length && n < 4000; n++) { for (let q = S.length - 1; q >= 0; q--) if (S[q].next().done) S.splice(q, 1); if (S.length) yield 'wait'; } R.warm?.(); if (r.done) return; yield; } }
  work(ms) { if (this.made && !this.job) return true; this.job ||= this.grow(); const t = performance.now(); do { const r = this.job.next(); if (r.done) { this.job = null; return true; } if (r.value === 'wait' && ms < 1e6) break; } while (performance.now() - t < ms); return false; }

  // ---- there and back. f: what to do as soon as one is there
  veil(on, words = '', s = .6, night = this.night > .5) { if (typeof document === 'undefined' || !document.body?.append) return; let v = document.getElementById('skiveil'); if (!v) { v = document.createElement('div'); v.id = 'skiveil'; v.style.cssText = VEIL; const h = document.getElementById('hud'); if (h?.before) h.before(v); else document.body.append(v); void v.offsetWidth; } v.style.background = night ? '#0a1226' : '#dfe9f8'; v.style.color = night ? '#c5d5f3' : '#2a4468'; v.style.transition = `opacity ${s}s`; v.textContent = words; v.style.opacity = on ? 1 : 0; }
  cut(words, f, s = .55) { const W = this.W; if (this.busy) return; this.busy = true; this.veil(true, words, s - .1); let t = 0; W.each(dt => { t += dt; if (!W.live) return true; if (t < s || !this.work(14)) return false; this.busy = false; f(); this.veil(false, '', .9); return true; }); }
  go(words, f) { if (this.on) f(); else this.cut(words, () => { this.enter(); f(); }, .6); }
  now(f) { while (!this.work(1e9)); this.enter(); f?.(); }
  enter() {
    if (this.on) return; const W = this.W, R = W.R, A = this.away, me = this; this.on = true; W.trial?.stop(true); W.all(() => { if (W.seat) W.seat = null; W.skates = false; if (W.mover !== W.feet) W.board(W.feet, true); W.me.busy = false; W.me.act = ''; W.me.hold = ''; W.me.items = []; });
    this.old = W.skies; this.wasFin = W.fin; this.tune = W.tuneIs; A.go(); R.camera.far = 1500; W.all(() => { R.camera.far = 1500; }); this.hide = [W.forest.sets.slice(0, -3), W.outer].flat().filter(Boolean); for (const o of this.hide) o.visible = false;
    // the village stays where it is and is drawn while one is near
    const H = this.home; this.casts = [...H.r.castStatic.children].filter(c => !this.hide.some(s => s.packs?.includes(c.userData.src))); for (const c of this.casts) A.r.castStatic.add(c); A.r.packs.push(...H.r.packs.filter(p => !this.hide.includes(p))); this.near = null; this.show(); W.root.updateMatrixWorld; this.bits = []; H.root.traverse(o => { if (o.userData.tag === 'floor' && o.visible) this.bits.push(o); }); for (const o of this.bits) o.visible = false; /* (twigs and grit lie under the new snow) */
    const def = Object.assign(Object.create(W.def), { weather: (w, v, dt, S) => this.weather(v, dt, S), turned: null }); Object.defineProperty(def, 'env', { get: () => { const m = W.me; return [m.x, m.y + 3, m.z]; } }); this.RW ||= Object.create(W, { def: { value: def }, root: { get: () => A.root }, map: { value: this.map }, look: { value: { ...W.look, ...MORNING, shadow: W.look.shadow, far: 1500 } } });
    this.skies ||= new Skies(this.RW, SKIES); const S = W.skies = this.skies; S.now = '-'; S.busy = false; S.go(this.want || 'morning', .05); S.finish(); R.warm(); if (W.fin < 1) { W.fin = 1; } W.light.dim = S.cur.set.lamps; W.light(1); this.wasLit = W.lit; W.lit = true; this.day.start(); R.collectMirror(); this.see();
  }
  leave() {
    if (!this.on) return; const W = this.W, R = W.R, S = this.old, H = this.home; this.day.stop(); this.on = false; for (const c of this.casts) H.r.castStatic.add(c); const A = this.away; A.r.packs = R.packs = R.packs.filter(p => !H.r.packs.includes(p)); for (const o of this.hide) o.visible = true; for (const o of this.bits) o.visible = true; W.lit = this.wasLit; W.fin = this.wasFin; W.skies = S; H.root.visible = false; this.root(false); H.go(); R.camera.far = W.look.far || 900; W.all(() => { R.camera.far = W.look.far || 900; });
    S.write(S.cur); const K = R.skyU.uCloudK.value; R.skyU.uClouds.value = S.shown || R.blank; K.x = S.shown ? 1 : 0; K.y = S.cur.drift; R.drawShadow(1, R.sh.c, R.sh.far); R.shadowDirty = true; W.light.dim = S.cur.set.lamps; W.light(W.fin); W.def.weather?.(W, S.cur.set, 0, S); R.collectMirror(); W.tuneIs = this.tune; W.goal();
  }
  // the village, or only the mountain: what is far away is left out
  root(on) { const H = this.home, R = this.W.R; H.root.visible = on; if (on) R.scene.add(H.r.fx); else R.scene.remove(H.r.fx); }
  show() { const W = this.W, d = max(0, HOME[1] - W.R.camera.position.z), on = this.near ? d < 460 : d < 430; if (on !== this.near) { this.near = on; this.root(on); this.slope.hole(on); } const U = W.R.U, m = d < 60 ? this.home : this.away; if (m !== this.lit) { this.lit = m; const q = m === this.home ? W.place === this.away ? this.home.map : null : this.map; if (q) { U.uMap.value.set(q.org[0], q.org[1], 1 / q.size[0], 1 / q.size[1]); U.uGround.value = q.ground; U.uVis.value = m === this.home ? this.home.U.uVis : W.R.openVis; } } }
  weather(v, dt, S) {
    const W = this.W, c = S.cur, F = THREE.DataUtils.toHalfFloat; this.night = v.night; W.up0.fromArray(c.up); W.side0.fromArray(c.side); W.back0.fromArray(c.back); W.aur0 = c.aurora; W.glow0 = v.glow; if (W.flakes) W.flakes.visible = false; const L = W.light; if (abs(v.lamps - L.dim) > .03 || S.k >= 1 && v.lamps !== L.dim) { L.dim = v.lamps; L(1); }
    // sunlit snow lights everything from below
    const b = this.back.image.data, k = [0, 1, 2].map(i => (c.sunCol[i] * .20 + c.up[i] * .75) * [.74, .86, 1.0][i]); for (let i = 0; i < 3; i++) b[i] = F(k[i]); b[3] = F(1); this.back.needsUpdate = true; if (this.slope) { this.slope.u.uSnowK.value.set(.10, v.night > .5 ? 9 : 15, 0, 0); } if (this.range) this.range.mist.value.w = 1 - .35 * v.night; W.R.U.uSnow.value = c.snow; this.day.weather?.(v);
  }
  // ---- every frame
  see() { const c = this.W.R.camera; this.wood.update(c.position); }
  update(dt) { this.show(); this.see(); this.day.update(dt); }
  close() { if (this.on) { this.on = false; for (const c of this.casts || []) this.home.r.castStatic.add(c); } this.day.close(); this.veil(false); if (typeof document !== 'undefined') document.getElementById?.('skiveil')?.remove?.(); this.away?.free(); this.away = this.home = this.job = this.RW = this.skies = null; }
}
void hypot; void exp;
