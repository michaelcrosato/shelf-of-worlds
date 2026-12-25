// Time and weather: other skies for a world, changed while people play in it, in about three seconds and without building anything again.
//
//   skies: {
//     day:  { name: 'Hot afternoon', help: 'As it was when you came.', set: { lamps: 0, rain: 0 } },          // the first one is the world's own look
//     rain: { name: 'Summer shower', help: 'Ten warm minutes of it.', set: { rain: 1 }, look: { ... } },      // the others say only what is different
//   },
//   weather(W, v, dt, S) { ... }     called while it changes (and once at the start) with every number in `set`, on its way from one to the other
//
// look takes the same words as def.look: sky (with clouds, or clouds: null for none), sunCol, fill, wind, wet, snow, cloudShade, haze, grade, gain.
// set is the world's own: how bright its lamps are, how hard it rains. Numbers and lists of numbers. What is left out stays as in the first one.
// The lamps of a light grid are dimmed with set.dim on what useLighting gives back. Everything is mixed from the look as it is this moment, so one may
// change one's mind halfway. A sky with a moon in place of a sun, or a sun somewhere quite different, goes through a dim moment in the middle.
import * as THREE from 'three';
import { bakeClouds, tones } from './sky.js';
import { bounceShot } from './skyvis.js';
const { min, max, hypot } = Math, sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => typeof a === 'number' ? a + (b - a) * t : a.map((v, i) => v + (b[i] - v) * t);
const GRADE = { exposure: 1.12, contrast: .38, saturation: 1.1, grain: .02, bloomMix: .16, bloomAdd: .055, vignette: 1.05, fringe: .006, lo: [-.003, .004, .012], hi: [0, 0, 0], under: 0, knee: 0 };
const join = (a, b = {}) => ({ ...a, ...b, sky: { ...a.sky, ...b.sky, clouds: b.sky?.clouds === null || !a.sky?.clouds && !b.sky?.clouds ? null : { ...a.sky?.clouds, ...b.sky?.clouds } }, haze: { ...a.haze, ...b.haze }, grade: { ...GRADE, ...a.grade, ...b.grade } });
// a look as plain numbers, ready to be mixed with another
function flat(l) {
  const s = l.sky || {}, h = l.haze || {}, l3 = hypot(...(s.sun || [0, 1, 0])), sun = (s.sun || [0, 1, 0]).map(v => v / l3), t = s.zen ? tones(s, { x: sun[0], y: sun[1], z: sun[2] }) : [[0, 0, 0], [0, 0, 0], [0, 0, 0]], c = s.clouds?.lit || s.clouds?.cover ? s.clouds : null;
  return { sun, moon: s.moon ? 1 : 0, zen: s.zen || [0, 0, 0], hor: s.hor || [0, 0, 0], gnd: s.gnd || s.hor || [0, 0, 0], glow: s.glow || [0, 0, 0], disk: s.disk || [0, 0, 0], k: s.k || [3.2, 6, 5, 9], stars: s.stars || 0, size: s.diskSize || .9998, aurora: s.aurora || 0, auroraAt: s.auroraAt || [0, 0], drift: c?.drift ?? .0006, fade: c?.fade ?? 1,
    up: t[0], side: t[1], back: t[2], sunCol: l.sunCol || [0, 0, 0], fill: l.fill || [0, 0, 0], wind: l.wind || [1, 0, .25, 0], wet: l.wet || 0, snow: l.snow || 0, shade: l.cloudShade || [0, 0, 0, 0], gain: l.gain ?? 1, hz: h.density || [0, 0, .5, .4], hzCol: h.color || [0, 0, 0], hzSun: h.sun || [0, 0, 0, .6], hzR: [h.reach || 120, h.sky ?? 0, h.lamps ?? 0, h.noise ?? 0], hzOut: h.beyond || [0, 0, 0], hzUp: h.beyondLow || [0, 0, 0], grade: l.grade };
}
export class Skies {
  constructor(W, list) {
    this.W = W; this.R = W.R; this.L = list; this.ids = Object.keys(list); this.now = this.ids[0]; const own = list[this.now], base = join(W.look, own.look), set0 = own.set || {}; this.flat = {}; for (const id of this.ids) { const q = list[id], look = id === this.now ? base : join(base, q.look); this.flat[id] = { ...flat(look), set: { ...set0, ...q.set }, sky: look.sky }; }
    this.cur = structuredClone(this.flat[this.now]); this.k = 1; this.busy = false; this.pics = new Map([[this.now, W.look.sky?.clouds ? this.R.skyU.uClouds.value : null]]); this.shown = this.pics.get(this.now); W.def.weather?.(W, this.cur.set, 0, this);
  }
  // (a sky with is(W) says itself whether it is the one, for a world whose story also changes the hour)
  on() { return this.ids.find(id => this.L[id].is?.(this.W)) || this.now; }
  name() { return this.L[this.on()].name; }
  list() { return this.ids.map(id => ({ id, name: this.L[id].name, help: this.L[id].help || '', on: id === this.on() })); }
  // start on the way to another one
  go(id, seconds) {
    const q = this.L[id]; if (!q) return; q.pick?.(this.W); if (id === this.now && !this.busy) return; const R = this.R, to = this.flat[id], a = this.cur, b = to; this.now = id; this.from = structuredClone(a); this.to = to; this.k = 0; this.over = max(.05, seconds ?? q.over ?? 3.2); this.busy = true; const dot = a.sun[0] * b.sun[0] + a.sun[1] * b.sun[1] + a.sun[2] * b.sun[2]; this.flip = a.moon !== b.moon || dot < .42; this.turned = false; this.drawn = 0; this.shots = 0; this.job = null;
    // the clouds of the new sky are painted a strip a frame, then faded in over the old ones
    const has = b.sky?.clouds && b.sky.zen && (b.sky.clouds.lit || b.sky.clouds.cover); this.bake = null; this.next = has ? this.pics.get(id) : this.clear(); this.at0 = 0; if (has && !this.next) this.bake = bakeClouds(R, b.sky, b); this.was = this.shown || this.clear(); if (this.was === this.next) this.next = null, this.same = true; else this.same = false;
  }
  clear() { if (!this.none) { this.none = this.R.own(new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)); this.none.needsUpdate = true; } return this.none; }
  update(dt) {
    if (!this.busy) return; const R = this.R, W = this.W, a = this.from, b = this.to, c = this.cur; if (this.bake) { const r = this.bake.next(); if (r.done) { this.next = r.value; this.pics.set(this.now, r.value); this.bake = null; this.at0 = min(.6, this.k); } }
    this.k = min(this.bake ? .8 : 1, this.k + dt / this.over); const e = sm(this.k); for (const q in b) if (q !== 'sky' && q !== 'set' && q !== 'grade' && q !== 'moon') c[q] = mix(a[q], b[q], e); for (const q in b.grade) if (b.grade[q] !== undefined) c.grade[q] = mix(a.grade[q] ?? GRADE[q] ?? 0, b.grade[q], e); for (const q in b.set) c.set[q] = mix(a.set[q] ?? b.set[q], b.set[q], e);
    // the sun walks over the sky; or, if it has to be somewhere else altogether, it goes out and comes back
    let lit = 1; if (this.flip) { lit = e < .5 ? sm(1 - e * 2) : sm(e * 2 - 1); c.sun = e < .5 ? a.sun : b.sun; c.moon = e < .5 ? a.moon : b.moon; const f = e < .5 ? a : b; for (const q of ['sunCol', 'disk', 'glow']) c[q] = f[q].map(v => v * lit); c.hzSun = [...mix(a.hzSun, b.hzSun, e).slice(0, 3).map(v => v * (.3 + .7 * lit)), mix(a.hzSun[3], b.hzSun[3], e)]; } else { const l = hypot(...c.sun) || 1; c.sun = c.sun.map(v => v / l); c.moon = b.moon; }
    this.write(c); this.cloud(e); W.def.weather?.(W, c.set, dt, this); this.follow(dt, e);
    if (this.k >= 1 && !this.bake && !this.job) { this.busy = false; this.cur = { ...structuredClone({ ...b, sky: null }), sky: b.sky }; }
  }
  write(c) {
    const R = this.R, U = R.U, S = R.skyU, z = R.mHaze.uniforms, put = (u, v) => u.value.set(...v); put(S.uZen, c.zen); put(S.uHor, c.hor); put(S.uGnd, c.gnd); put(S.uGlow, c.glow); put(S.uDisk, c.disk); put(S.uSkyK, c.k); S.uStar.value.set(c.stars, c.size, c.moon, S.uStar.value.w); S.uAur.value.set(c.aurora, S.uAur.value.y, ...c.auroraAt); put(U.uSunDir, c.sun); put(U.uSunCol, c.sunCol); put(U.uSkyUp, c.up); put(U.uSkySide, c.side); put(U.uSkyBack, c.back); put(U.uFill, c.fill); put(U.uWind, c.wind); U.uWet.value = c.wet; U.uSnow.value = c.snow; put(U.uCloudSh, c.shade); U.uGain.value = c.gain; put(z.uHz, c.hz); put(z.uHzCol, c.hzCol); put(z.uHzSun, c.hzSun); put(z.uHzR, c.hzR); put(z.uHzOut, c.hzOut); put(z.uHzUp, c.hzUp); R.setGrade(c.grade);
  }
  // old clouds and new ones, mixed into a picture of their own; when it is over the new ones are used as they are
  cloud(e) {
    const R = this.R, S = R.skyU, K = S.uCloudK.value, on = !!(this.shown || this.next && this.next !== this.none); K.y = this.cur.drift; K.z = this.cur.fade; if (this.same || !this.next) return; if (e >= 1) { this.shown = this.next === this.none ? null : this.next; S.uClouds.value = this.shown || R.blank; K.x = this.shown ? 1 : 0; return; } K.x = on ? 1 : 0; if (!on) return;
    const w = R.quality.clouds, mk = () => R.own(new THREE.WebGLRenderTarget(w, w >> 2, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping })); this.pair ||= [mk(), mk()]; const T = this.pair.find(t => t.texture !== this.was); this.mm ||= R.fsMaterial('precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uA,uB; uniform float uK; void main(){ o=mix(textureLod(uA,vUv,0.),textureLod(uB,vUv,0.),uK); }', { uA: { value: null }, uB: { value: null }, uK: { value: 0 } });
    const u = this.mm.uniforms; u.uA.value = this.was; u.uB.value = this.next; u.uK.value = sm((this.k - this.at0) / (1 - this.at0)); R.pass(this.mm, T); S.uClouds.value = this.shown = T.texture;
  }
  // what is slow to follow: shadows of what stands still, light thrown back by the ground, and what shows in glass and water, one side of it a frame
  follow(dt, e) {
    const R = this.R, W = this.W, s = R.sh, c = this.cur, d = this.dir || [9, 9, 9], moved = Math.abs(d[0] - c.sun[0]) + Math.abs(d[1] - c.sun[1]) + Math.abs(d[2] - c.sun[2]), end = this.k >= 1; this.drawn += dt; if (s && moved > 1e-4 && (end || this.drawn > .13 || this.flip)) { this.dir = [...c.sun]; this.drawn = 0; R.drawShadow(1, s.c, s.far); R.shadowDirty = true; }
    const want = end ? 3 : e > .62 ? 2 : e > .25 ? 1 : 0; if (want > this.shots) { this.shots = want; if (W.map?.shot && W.map.bounceT) bounceShot(R, { root: W.root, map: W.map }); W.def.turned?.(W, this); if (R.env && !W.def.keepEnv && (!this.job || end)) this.job = R.envSides(W.def.env, W.look.env); } if (this.job && this.job.next().done) this.job = null;
  }
  // all of it at once, for pictures and tests
  finish() { let n = 0; while (this.busy && n++ < 400) this.update(1 / 20); }
}
