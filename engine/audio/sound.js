// The sound machine. Every sound is worked out as numbers in the forge (forge.js), once, and played back from then on: steps and actions (hands.js), things that go on
// (airs.js), instruments (band.js), and what single worlds bring along (motor.js, shore.js, suit.js, toys.js, wild.js, flow.js). No recordings. docs/SOUND.md tells how to use it.
// Browsers only allow sound after a press, so nothing starts until wake() is called from one. Until then loops and tunes are only noted down.
import { LOOPS, PLAYS } from './motor.js';
import { Take, chance, level, company, gentle, dbk, RATE, SOFT, noise, filter } from './forge.js';
import { AIRS, air, ring, has, given, tidy as tidyAirs } from './airs.js';
import { ask, threads, stir, drop } from '../beside.js';
import { BAND, note, ready, keyed, given as givenNote, speed, tidy as tidyBand } from './band.js';
import { CORE, STEPS, BIRDS, LOUD, NEAR, KEYED, SIGNAL, LONG, BRIGHT, struck, brought } from './hands.js';
const COMING = new Map(), NOTES = new Set(), SLOW = []; // loops that are being made on the second thread, and who waits for them; what the thread could not do, to be made here one at a time
export { drift } from './score.js';
const { sin, cos, max, min, hypot, atan2, abs, round, PI } = Math, rnd = (a, b) => a + (b - a) * chance(), fin = Number.isFinite;
// ---- rooms: what answers. One echo for each world, made from noise. len: seconds, early: [[milliseconds, how loud]], tail: how loud the rest is, dark: from, to (it loses its highs as it goes on), slow: how long it takes to gather
// fx, mus: how much of what you do and of the music goes into it
const ROOMS = {
  open: { len: .8, early: [[23, .5], [41, .4]], tail: .25, dark: [3400, 1200], fx: .10, mus: .20 }, street: { len: 1.0, early: [[9, .8], [17, .7], [29, .55], [44, .4], [67, .3]], tail: .34, dark: [4200, 1300], fx: .30, mus: .20 },
  snow: { len: 1.5, early: [], tail: .3, dark: [1800, 700], fx: .035, mus: .26, slow: .03 }, valley: { len: 2.3, early: [[330, .9], [352, .5], [690, .5], [733, .3], [1180, .28]], tail: .12, dark: [2400, 700], fx: .22, mus: .10 },
  trees: { len: 2.1, early: [[31, .3], [58, .3]], tail: .5, dark: [2800, 800], fx: .20, mus: .26, slow: .06 }, temple: { len: 3.4, early: [[27, .5], [49, .5], [83, .4]], tail: .7, dark: [3600, 700], fx: .42, mus: .34, slow: .02 },
  water: { len: 1.9, early: [[37, .3]], tail: .5, dark: [1100, 400], fx: .34, mus: .32, slow: .05 }, cave: { len: 2.6, early: [[43, .7], [97, .6], [151, .4]], tail: .5, dark: [3000, 800], fx: .40, mus: .2 },
  roofs: { len: 1.5, early: [[118, .6], [131, .4], [247, .35]], tail: .2, dark: [3000, 900], fx: .16, mus: .24 }, cabin: { len: .45, early: [[5, .8], [9, .7], [13, .6], [21, .4]], tail: .5, dark: [5000, 2000], fx: .26, mus: .14 },
  room: { len: .6, early: [[7, .6], [13, .5], [19, .5], [31, .3]], tail: .35, dark: [4000, 1500], fx: .20, mus: .16 }, wide: { len: 2.8, early: [], tail: .5, dark: [3200, 1000], fx: .10, mus: .34, slow: .09 }
};
function echo(c, R) { const r = c.sampleRate, n = round(R.len * r), b = c.createBuffer(2, n, r); for (let e = 0; e < 2; e++) { const d = b.getChannelData(e), w = noise('white'), at = 7919 + 40961 * e; for (let i = 0; i < n; i++) d[i] = w[(at + i) & 131071] * R.tail * (1 - i / n) ** 3.4 * (R.slow ? min(1, i / (R.slow * r)) : 1); for (const [ms, k] of R.early) { const i0 = round((ms + (e ? ms * .07 : 0)) / 1000 * r), m = round(.006 * r); for (let i = 0; i < m && i0 + i < n; i++) d[i0 + i] += w[(at + 3 * i) & 131071] * k * (1 - i / m) * 1.4; } filter(d, r, 'low', R.dark[0], .7, R.dark[1]); filter(d, r, 'high', 140, .7); let s = 0; for (let i = 0; i < n; i++) s += d[i] * d[i]; s = .36 / Math.sqrt(s || 1); for (let i = 0; i < n; i++) d[i] *= s; } return b; }
const SCENE = { room: 'open', key: 0, air: 0, fx: 0, music: 0, packs: [], wet: 0, voices: true, steps: 1 }, PAN = { bass: 0, tuba: -.1, kick: 0, snare: .06, brush: .12, sweep: .12, hat: .28, ride: .3, shaker: -.3, seeds: -.28, rim: .2, claydrum: -.1, marimba: -.3, kalimba: .28, harp: -.3, nylon: -.24, pluck: -.22, felt: -.12, piano: -.12, keys: -.16, mallet: .24, bell: .3, glass: .2, musicbox: .1, twang: -.18, accordion: .08, flute: .16, clarinet: .16 };
// recipes written with S.tone and S.hiss are worked out on this bench
const BENCH = { tone(c, f, t, l, k, o) { c.t.k = c.k; c.t.tone(f, t, l, k, o); }, hiss(c, t, l, k, o) { c.t.k = c.k; c.t.hiss(t, l, k, o); } }, MADE = new Map(), RINGS = new Set(['bell', 'glass', 'musicbox', 'mallet', 'harp', 'kalimba', 'marimba']);
// where something is, written over again each time so that nothing piles up
const DOWN = (a, b) => b - a, E1 = [1, 0, 0], E2 = [1, 0, 0], HERE = [1, 0, 0]; let worlds = 0;
export class Sound {
  constructor(set) { this.set = set; this.loops = new Map(); this.at = { x: 0, y: 0, z: 0, yaw: 0 }; this.ready = false; this.queue = []; this.birds = null; this.sc = { ...SCENE }; this.st = { foot: 1, ground: 'stone', when: new Map(), busy: [], duck: 0, lift: -1, pace: 0, still: 0, closed: true, slow: .08 }; }
  get on() { return this.ready && this.c.state === 'running'; }
  wake() {
    if (this.ready) { if (this.c.state !== 'running' && !this.hush) this.c.resume?.()?.catch?.(() => { }); return; } const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; let c; try { c = this.c = new A({ latencyHint: 'interactive' }); } catch { return; } this.ready = true; this.echoes = this.conv = null; this.few = !!globalThis.matchMedia?.('(pointer:coarse)')?.matches; // a phone plays fewer things at once
     const g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    // everything meets in out; a limiter that is only there for the loudest moments, and behind it a soft ceiling just under -3 dB that nothing gets past
    this.out = g(0); const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .18; const clip = c.createWaveShaper(), n = 1025, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * MAKEUP, u = abs(x); a[i] = Math.sign(x) * (u < .45 ? u : .45 + .24 * Math.tanh((u - .45) / .24)); } clip.curve = a; this.out.connect(lim).connect(clip).connect(c.destination);
    this.muffle = c.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = this.deep ? 900 : 20000; this.muffle.connect(this.out); this.air = g(0); this.fx = g(0); this.hit = g(1); this.mus = g(0); this.sys = g(1); this.air.connect(this.muffle); this.fx.connect(this.muffle); this.hit.connect(this.fx); this.mus.connect(this.out); this.sys.connect(this.out); this.sendF = g(0); this.sendM = g(0); this.hit.connect(this.sendF); this.mus.connect(this.sendM); this.room();
    this.mix(); for (const l of this.loops.values()) if (!l.wait) this.raise(l); const Q = this.queue; this.queue = []; for (const f of Q) f();
  }
  // ---- the world's own balance. { room, key (0 C .. 11 B: the found and done tunes move there), air, fx, music (decibels up or down), packs: whose sounds go first, wet: 0..1 rain on the ground, voices: false for no mumbling, steps: 0..1 how much steps are heard }
  scene(o) { const was = this.sc.room; Object.assign(this.sc, o); if (this.ready) { if (this.sc.room !== was) this.room(); this.mix(.3); } }
  room() { const c = this.c, R = ROOMS[this.sc.room] || ROOMS.open, old = this.conv, v = this.conv = c.createConvolver(); (this.echoes ||= new Map()); let b = this.echoes.get(R); if (!b) this.echoes.set(R, b = echo(c, R)); v.normalize = false; v.buffer = b; this.sendF.connect(v); this.sendM.connect(v); v.connect(this.out); if (old) { this.sendF.disconnect(old); this.sendM.disconnect(old); setTimeout(() => old.disconnect(), 4000); } } // the old room rings out first
  // the sliders. While the menu is open the world falls silent and the music sinks; touching a slider lets it all be heard for a moment
  volumes() { const st = this.st; if (this.duck && st.paused && this.ready) st.hear = this.c.currentTime + 2.4; st.paused = !!this.duck; this.mix(); }
  mix(slow = .1) {
    if (!this.ready) return; const S = this.set, st = this.st, sc = this.sc, t = this.c.currentTime, v = (n, k) => n.gain.setTargetAtTime(k, t, slow), curve = (x, d) => (max(0, fin(x) ? x : d) / d) ** 1.6, held = st.paused && !(st.hear > t), shut = st.closed ? 0 : 1, R = ROOMS[sc.room] || ROOMS.open, f = curve(S.fx, .9), fx = f * dbk(sc.fx) * (held ? 0 : 1) * shut, m = curve(S.music, .7) * dbk(sc.music) * shut * (held ? .28 : 1);
    const hub = globalThis.AIHubSettings, hf = hub?.effects ?? 1, hm = hub?.music ?? 1; /* on a site that has its own sound settings, both count */ v(this.out, S.mute || this.hush ? 0 : curve(S.volume, .8)); v(this.air, curve(S.air, .8) * dbk(sc.air) * (held ? 0 : 1) * shut * hf); v(this.fx, fx * hf); v(this.sys, f * hf); v(this.mus, m * hm); v(this.sendF, R.fx * fx * hf); v(this.sendM, R.mus);
  }
  // a broken note must never stop the picture: say so once, and go on without the tune
  fault(e) { if (this.strict) throw e; if (!this.said) { this.said = true; console.error(e); } this.cur = null; }
  // the page is hidden: fade, then let the machine sleep
  quiet(on) { this.hush = on; this.mix(); if (!this.ready) return; if (on) setTimeout(() => { if (this.hush) this.c.suspend?.()?.catch?.(() => { }); }, 500); else this.c.resume?.()?.catch?.(() => { }); }
  under(on) { this.deep = !!on; if (this.ready) this.muffle.frequency.setTargetAtTime(on ? 900 : 20000, this.c.currentTime, .15); }
  later(f) { this.ready ? f() : this.queue.push(f); }
  // ---- where a sound is: how loud, how far to the side, and how far off
  // with two players (at2) the nearer of them hears it, and side leans whatever has no place of its own towards the half it belongs to
  place(o, near = 2.5) { if (!o || !fin(o.x) || !fin(o.z)) { E1[0] = 1; E1[1] = this.side || 0; E1[2] = 0; return E1; } const e = this.hear(o, near, this.at, E1); if (!this.at2) return e; const f = this.hear(o, near, this.at2, E2); return e[0] >= f[0] ? e : f; }
  hear(o, near, at, out = E1) { const dx = o.x - at.x, dz = o.z - at.z, d = hypot(dx, dz, (fin(o.y) ? o.y : at.y) - at.y), far = max(70, near * 3.5), a = atan2(dx, dz) - at.yaw; out[0] = near / (near + max(0, d - near)) * max(0, min(1, (far - d) / (far * .15))); out[1] = -sin(a + PI) * min(1, d / 3) * .8; out[2] = d; return out; }
  // numbers as something the browser can play. wide: the same turn half way round on the other side, which sounds broad and costs nothing to make
  tape(q, wide) { const k = wide ? 'w' : 'm'; if (q.c !== this.c) { q.c = this.c; q.w = q.m = null; } if (q[k]) return q[k]; const n = q.x.length, more = q.ring ? 8 : 0, b = this.c.createBuffer(wide ? 2 : 1, n + more, q.r), a = b.getChannelData(0); a.set(q.x); a.set(q.x.subarray(0, more), n); if (wide) { const d = b.getChannelData(1), h = n >> 1; d.set(q.x.subarray(h), 0); d.set(q.x.subarray(0, h), n - h); d.set(q.x.subarray(h, h + more), n); } return q[k] = b; }
  // ---- things that happen once
  // the made versions of a sound: a few, so that it is never quite the same twice
  kindOf(name, o, set) {
    let sp = 1, f, key = name; const pk = set || this.sc.packs.find(p => PLAYS[p + ':' + name]); if (pk) key += '@' + pk; if (fin(o.f) && o.f > 0) { const m = 12 * Math.log2(o.f / 440), q = round(m / 3) * 3; f = 440 * 2 ** (q / 12); sp = o.f / f; key += '|' + q; } let more; for (const k of ['n', 'len', 'l', 'how', 'to', 'far']) if (fin(o[k])) { const v = round(o[k] * 20) / 20; (more ||= {})[k] = v; key += k + v; }
    let q = MADE.get(key); if (q === undefined) { const pack = pk && pk !== 'bird' && PLAYS[pk + ':' + name], core = set === 'bird' ? BIRDS[name] : set === 'step' ? STEPS[name] : !pack && CORE[name], old = pack || !core && PLAYS[name]; q = core || old ? { core, old, a: { ...more, f }, v: [], most: SIGNAL.has(name) || name in KEYED ? 1 : set === 'step' ? 6 : LONG.has(name) ? 2 : 3, db: set === 'bird' ? -29 : set === 'step' ? -28 : LOUD[name] ?? -23, r: LONG.has(name) || set === 'bird' && name === 'dove' ? SOFT : RATE } : null; MADE.set(key, q); } if (!q) return null; q.used = worlds; this.sp = sp; return q;
  }
  made(name, o, set) {
    const q = this.kindOf(name, o, set); if (!q) return null; let i = q.last ??= 0; /* the second thread may have brought every version before the first was asked for */ if (q.v.length < q.most) { let m; if (q.core) m = struck(name, set, q.a, q.r, q.db); else { const t = new Take(q.r); q.old(BENCH, (v = 1, near) => { q.near ??= near; return { t, k: v }; }, q.a); m = brought(t.done(), name, set, q.r, q.db); } i = q.v.push(m) - 1; } else if (q.v.length > 1) i = (q.last + 1 + (chance() * (q.v.length - 1) | 0)) % q.v.length; q.last = i; return q;
  }
  // the few that every world needs in its first minute are made while it opens, one at a time: made at first use, each held the picture up. kind: what is under the feet
  *prime(kind) {
    if (threads()) { for (const n of ['take', 'done', 'jump', 'land']) this.early(n, 1); if (kind) this.early(this.under_(kind), 6, 'step'); return; }
    const have = (n, set) => { const q = this.made(n, {}, set); return !q || q.v.length >= (set ? q.most : 1); }; for (const n of ['take', 'done', 'jump', 'land']) { have(n); yield; } if (!kind) return; const z = this.under_(kind); for (let i = 0; i < 6 && !have(z, 'step'); i++) yield; }
  // so many versions of a sound, from the second thread. False: this one can only be made here
  early(name, n, set) { const q = this.kindOf(name, {}, set); if (!q) return true; if (!q.core || !threads()) return false; for (let i = q.v.length + (q.due || 0); i < min(n, q.most); i++) { q.due = (q.due || 0) + 1; ask('hit', { name, set, a: q.a, r: q.r, db: q.db }, null, { late: 1, then: m => { q.due--; if (m && q.v.length < q.most) q.v.push(m); } }); } return true; }
  under_(kind) { return this.sc.wet > .3 && (kind === 'stone' || kind === 'wood' || kind === 'metal') ? 'wet' : STEPS[kind] ? kind : 'stone'; }
  play(name, o = {}) {
    const st = this.st; if (!this.on) return; if (name === 'horn') o = { x: o.x, y: o.y, z: o.z }; const now = this.c.currentTime, w = st.when.get(name); if (w !== undefined && now - w < .018 && now >= w && !o.f) return; st.when.set(name, now); const q = this.made(name, o); if (!q) return; let sp = this.sp, k = min(2.5, max(0, fin(o.k) ? o.k : 1)); const sig = SIGNAL.has(name), menu = name === 'ui' || name === 'back' || name === 'ok';
    if (name in KEYED) sp *= 2 ** (((this.sc.key - KEYED[name] + 30) % 12 - 6) / 12); else if (!sig && !menu) { sp *= rnd(.96, 1.04); k *= rnd(.88, 1.12); } const T = this.put(q, k, sp, o, menu ? this.sys : this.hit, o.near || q.near || NEAR[name]); if (T && sig) { st.duck = max(st.duck, now + min(2.2, T * .7)); if (name === 'done' || name === 'wake') st.lift = now + 26; } if (name === 'land' && o.x === undefined) this.step(st.ground, 1, now + .012);
  }
  // one player, one fader, a place. Far things lose their highs
  put(q, k, sp, o, bus, near) { const [v, p, d] = this.place(o, near); return this.fire(q.v[q.last], v * k, sp, p, d, bus, o.at0); }
  fire(m, k, sp, pan, d, bus, when) {
    const c = this.c, st = this.st, now = c.currentTime, T = m.x.length / m.r / sp, B = st.busy; if (k < .006) return 0; for (let i = B.length - 1; i >= 0; i--) if (B[i] < now) B.splice(i, 1); if (B.length > (this.few ? 9 : 15) && k < .9) return 0; const t = max(now, when || now); B.push(t + T); const s = c.createBufferSource(), g = c.createGain(), P = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = this.tape(m); s.playbackRate.value = sp; g.gain.value = k; let n = s.connect(g);
    if (d > 9) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = max(1100, 19000 / (1 + (d / 16) ** 1.35)); n = n.connect(f); } if (P) { P.pan.value = max(-1, min(1, pan)); n = n.connect(P); } n.connect(bus); s.start(t); s.stop(t + T + .02); return T;
  }
  // a step. k: how hard, .3 at a stroll to 1 at a run
  step(kind, k = .6, when) { if (!this.on) return; const st = this.st, z = this.sc.wet > .3 && (kind === 'stone' || kind === 'wood' || kind === 'metal') ? 'wet' : STEPS[kind] ? kind : 'stone'; st.ground = kind; const q = this.made(z, {}, 'step'), h = max(.1, min(1.2, fin(k) ? k : .6)); st.foot = -st.foot; this.fire(q.v[q.last], this.sc.steps * dbk(9 * (h - .6) + rnd(-1.3, 1.3)), (.93 + .10 * h) * rnd(.96, 1.05), (this.side || 0) + st.foot * .10, 0, this.hit, when); }
  // somebody speaks in a bubble: the music makes room, and you hear a voice without its words
  spoken(html) { if (!this.on) return; const st = this.st, n = String(html).replace(/<[^>]+>/g, '').length; st.duck = max(st.duck, this.c.currentTime + min(4, .8 + n * .035)); const m = /<b>([^<]{2,40}):<\/b>\s*["“]/.exec(html); if (!m || this.sc.voices === false) return; let h = 7; const v = (max(0, fin(this.set.voice) ? this.set.voice : .8) / .8) ** 1.6; if (v < .02) return; for (const ch of m[1]) h = h * 31 + ch.charCodeAt(0) & 1023; this.play('murmur', { f: [.78, .92, 1.08, 1.26, 1.46][h % 5], k: v }); }
  // a taste of one slider, for the settings: 'all', 'music', 'fx', 'voice' or 'air'. It has a fader of its own, so that it can be heard on the first screen as well, where no world is open
  taste(kind) {
    if (!this.on) return; const S = this.set, c = this.c, now = c.currentTime, lv = (x, d) => (max(0, fin(x) ? x : d) / d) ** 1.6, g = c.createGain(), K = { all: 1, music: lv(S.music, .7), fx: lv(S.fx, .9), voice: lv(S.fx, .9) * lv(S.voice, .8), air: lv(S.air, .8) }; if (this.tasteOut) { const o = this.tasteOut; o.gain.setTargetAtTime(0, now, .03); setTimeout(() => o.disconnect(), 400); } this.tasteOut = g; g.gain.value = K[kind] ?? 1; g.connect(this.out);
    const hit = (name, o, t, set) => { const q = this.made(name, o, set); if (q) this.fire(q.v[q.last], 1, this.sp, 0, 0, g, now + t); }, tune = L => L.forEach(([n, t]) => hit('mote', { f: 440 * 2 ** ((n - 69) / 12) }, t)); if (kind === 'fx') { hit('stone', {}, 0, 'step'); hit('stone', {}, .34, 'step'); hit('take', {}, .72); } else if (kind === 'voice') { hit('murmur', { f: .92 }, 0); hit('murmur', { f: 1.26 }, .9); } else if (kind === 'air') { hit('gust', {}, 0); hit('gull', {}, .5); } else tune(kind === 'music' ? [[67, 0], [71, .24], [74, .48], [79, .72], [76, 1.08], [74, 1.32]] : [[60, 0], [67, .12], [72, .24], [76, .36]]);
  }
  // ---- sounds that go on. o: { x, z, y, near, k, v }. rate(id, v, tune): v 0..1 how much of it, tune what its pitch and brightness follow
  loop(id, kind, o = {}) {
    if (this.loops.has(id)) return; const A = AIRS[kind], late = this.late; if (!A && !LOOPS[kind]) return; const l = { id, kind, o, k: fin(o.k) ? o.k : 1, v: fin(o.v) ? o.v : 1, tune: undefined, nodes: [], g: null, was: -1, idle: 0, wait: false }, up = () => { l.wait = false; if (this.ready && this.loops.get(id) === l && !l.g) this.raise(l); };
    if (A && this.elsewhere(kind, A, up)) { l.wait = true; this.loops.set(id, l); return; } if (A && !late) A.layers ? A.layers.forEach((_, i) => air(kind, i)) : air(kind); this.loops.set(id, l);
    if (late) { if (A?.layers) A.layers.forEach((_, i) => late.push(() => air(kind, i))); late.push(() => { if (A && !A.layers) air(kind); up(); }); } else if (this.ready) this.raise(l);
  }
  // a loop that is not there yet is made on the second thread, if there is one, and is heard as soon as it comes. The opening does not wait for it
  elsewhere(kind, A, f) {
    const L = (A.layers ? A.layers.map((_, i) => i) : [-1]).filter(i => !has(kind, i)); if (!L.length || !threads()) return false; let n = L.length; const one = () => { if (!--n) f(); };
    for (const i of L) { const k = kind + i, w = COMING.get(k); if (w) { w.push(one); continue; } const who = [one]; COMING.set(k, who); const there = q => { COMING.delete(k); given(kind, i, q); for (const g of who) g(); }; ask('air', { kind, i }, null, { late: 1, then: q => q ? there(q) : SLOW.push(() => there(ring(kind, i))) }); } return true;
  }
  // while a world opens: what goes on for ever is worked out one at a time, between two pictures of the loading line, and not all in one go. f: whatever starts it
  *gently(f) { const L = this.late = []; try { f(); } finally { this.late = null; } for (const g of L) { g(); yield; } while (SLOW.length) { SLOW.shift()(); yield; } }
  raise(l) {
    const c = this.c, A = AIRS[l.kind], { nodes, o } = l, g = l.g = c.createGain(), there = 'x' in o; g.gain.value = 0; const mine = o.bus === 'fx' || !o.bus && MINE.has(l.kind) && !there; l.bus = mine ? this.fx : this.air;
    if (A) {
      let to = g; if (A.live || there && (o.near ?? 4) >= 6) { const f = l.f = c.createBiquadFilter(); f.type = A.live?.kind || 'lowpass'; f.frequency.value = A.live ? A.live.f(l.tune ?? (A.layers ? {} : 1)) : 16000; f.connect(g); to = f; } l.parts = (A.layers || [A]).map((L, i) => { const s = c.createBufferSource(), q = air(l.kind, A.layers ? i : -1); s.buffer = this.tape(q, !there && !A.layers); s.loop = true; s.loopEnd = q.x.length / q.r; const a = L.gain ? c.createGain() : null; if (a) { a.gain.value = 0; s.connect(a).connect(to); } else s.connect(to); s.start(0, chance() * (q.x.length / q.r - .01)); nodes.push(s); return { s, a, L }; }); if (l.tune === undefined && !A.layers) l.tune = 1;
    } else { const src = (b, f, type, q, k, lfo) => { const n = c.createBufferSource(), fl = c.createBiquadFilter(), a = c.createGain(); n.buffer = this.tape(NOISES[b] ||= { x: noise(b), r: RATE }); n.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; a.gain.value = k; n.connect(fl).connect(a).connect(g); n.start(0, chance() * 3); nodes.push(n); if (lfo) { const w = c.createOscillator(), lg = c.createGain(); w.frequency.value = lfo[0]; lg.gain.value = k * lfo[1]; w.connect(lg).connect(a.gain); w.start(); nodes.push(w); } return { n, fl, a }; }, osc = (type, f, k, lp) => { const n = c.createOscillator(), a = c.createGain(), fl = c.createBiquadFilter(); n.type = type; n.frequency.value = f; a.gain.value = k; fl.type = 'lowpass'; fl.frequency.value = lp || 8000; n.connect(fl).connect(a).connect(g); n.start(); nodes.push(n); return { n, a, fl }; }; this.pink = this.tape(NOISES.pink ||= { x: noise('pink'), r: RATE }); LOOPS[l.kind].call(this, c, g, nodes, src, osc); }
    l.p = c.createStereoPanner && there ? c.createStereoPanner() : null; if (l.p) g.connect(l.p); l.end = l.p || g; l.end.connect(l.bus); l.awake = true; if (l.tune !== undefined) this.follow(l, l.tune, true);
  }
  // pitch, brightness and layers follow what the thing is doing
  follow(l, v, now) { l.tune = v; if (!l.g) return; if (!l.parts) { l.nodes.tune?.(v); return; } const h = typeof v === 'number' ? v : (v.rev || 0) + (v.load || 0) * .37 + (v.k || 0) + (v.hard || 0) * 1.7; if (!now && abs(h - l.h) < .006) return; l.h = h; const A = AIRS[l.kind], t = this.c.currentTime, set = (p, x, k = .05) => fin(x) && p.setTargetAtTime(x, t, k); for (const { s, a, L } of l.parts) { const sp = L.speed || A.speed; if (sp) set(s.playbackRate, max(.05, sp(v))); if (a) set(a.gain, L.gain(v), .06); } if (A.live) set(l.f.frequency, A.live.f(v), .06); }
  rate(id, v, tune = v) { const l = this.loops.get(id); if (l) { l.v = fin(v) ? v : 0; if (l.v > .001 || l.was > .001 || l.tune === undefined) this.follow(l, tune); } }
  drop(id) { const l = this.loops.get(id); if (!l) return; this.loops.delete(id); if (!l.g) return; const t = this.c.currentTime; l.g.gain.setTargetAtTime(0, t, .2); for (const n of l.nodes) n.stop(t + 1.3); }
  clear() { for (const id of [...this.loops.keys()]) this.drop(id); this.song(null); this.birds = this.sense = null; this.queue = []; this.under(false); this.sc = { ...SCENE }; const st = this.st; st.closed = true; this.todo = null; st.lift = -1; st.duck = 0; st.pace = 0; st.last = null; this.mix(.18); worlds++; tidyAirs(); tidyBand(); for (const [k, q] of MADE) if (q && q.used < worlds - 2) MADE.delete(k); }
  // ---- birds near and far, now and then, and sometimes another answers. o: { every: seconds, kinds: ['robin', ...], k, when: () => true }
  sing(o) { this.birds = o ? { t: 1, kinds: ['robin', 'sparrow', 'finch', 'thrush'], ...o } : null; }
  chirp(b, kind, back) { const a = rnd(0, 6.28), d = back ? rnd(16, 40) : rnd(5, 24), k = kind || b.kinds[chance() * b.kinds.length | 0], q = BIRDS[k] && this.made(k, {}, 'bird'); if (!q) return; const at = { x: this.at.x + cos(a) * d, z: this.at.z + sin(a) * d }, [v, p] = this.hear(at, 9, this.at); this.fire(q.v[q.last], v * (b.k ?? 1) * rnd(.6, 1.1), rnd(.95, 1.05), p, d, this.air); if (!back && chance() < .45) b.back = { t: rnd(1.1, 2.6), k }; }
  // ---- a moment. dt is 0 while the menu is open
  update(dt, at, at2 = null) {
    const st = this.st; if (COMING.size || NOTES.size) stir(); if (SLOW.length && dt > 0) SLOW.shift()(); if (dt > 0) { const L = st.last; if (L) { const v = this.sense ? this.sense() : hypot(at.x - L.x, at.z - L.z, at.y - L.y) / dt; if (v < 90) st.pace += (v - st.pace) * min(1, dt * 1.6); L.x = at.x; L.y = at.y; L.z = at.z; } else st.last = { x: at.x, y: at.y, z: at.z }; st.still = st.pace < .4 ? st.still + dt : 0; } this.at = at; this.at2 = at2; if (!this.on) return; const t = this.c.currentTime;
    if (st.closed && dt > 0) { st.closed = false; this.mix(.9); } if (st.hear && t > st.hear) { st.hear = 0; this.mix(.3); }
    const KS = this.ks ||= [], cut = this.cut || 0; KS.length = 0;
    for (const l of this.loops.values()) if (l.g) {
      const there = 'x' in l.o, [v, p, d] = there ? this.place(l.o, l.o.near ?? 4) : HERE, k0 = v * l.k * l.v; let k = k0; if (there) { KS.push(k0); if (k0 < cut * (l.awake ? .85 : 1.15)) k = 0; }
      // what cannot be heard costs nothing: it is unplugged, and plugged in again when you come near
      if (k < .012) { if ((l.idle += dt || .016) > 1.2 && l.awake) { l.awake = false; l.end.disconnect(); } } else { l.idle = 0; if (!l.awake) { l.awake = true; l.end.connect(l.bus); } } if (abs(k - l.was) > .015 * max(k, l.was) + 1e-5) { l.was = k; l.g.gain.setTargetAtTime(k < .012 ? 0 : k, t, .10); } if (l.p && abs(p - (l.pan ?? 9)) > .02) { l.pan = p; l.p.pan.setTargetAtTime(p, t, .1); } if (there && !AIRS[l.kind]?.live && l.f && abs(d - (l.d ?? -9)) > 1.5) { l.d = d; l.f.frequency.setTargetAtTime(max(900, 16000 / (1 + (d / 18) ** 1.3)), t, .15); }
    }
    // of the things that have a place only the six loudest are heard (four on a phone): the rest would only be mud under them
    KS.sort(DOWN); this.cut = KS[this.few ? 4 : 6] || 0; const b = this.birds; if (b && dt > 0 && (!b.when || b.when())) { if ((b.t -= dt) < 0) { b.t = rnd(.3, 1.7) * b.every; this.chirp(b); } if (b.back && (b.back.t -= dt) < 0) { const k = b.back.k; b.back = null; this.chirp(b, k, true); } } if (dt > 0) this.ahead(); this.sequence();
  }
  // how lively it is just now, 0..1: for tunes that follow play. brisk: the speed (metres a second) at which everybody joins in
  heat(brisk = 5) { const st = this.st; return max(st.lift > (this.ready ? this.c.currentTime : 0) ? .85 : 0, min(1, st.pace / brisk)); }

  // ---- music. A song: { bpm, beats, swing, at: {x, z} or none, parts } or { ..., make(bar) } that gives the parts bar by bar. parts: [{ voice, k, pan, notes: [[beat, midi or [midi...], length, how hard], ...] }]
  song(s, o = {}) { this.cur = s ? { s, bar: 0, t: null, list: null, k: o.k ?? 1, ...o } : null; this.prepare(s); if (this.songOut) { const g = this.songOut; g.gain.setTargetAtTime(0, this.c.currentTime, .35); this.songOut = null; } }
  // the notes of the first half minute and the sounds that are always wanted, made ready one at a time while you look about, so that none of them costs a frame when it is needed
  prepare(s) { const seen = new Set(), L = this.todo = []; if (!s) { drop(2); NOTES.clear(); this.first = null; return; } for (let b = 0; b < (s.make ? min(16, s.bars || 8) : 1); b++) for (const p of s.make ? s.make(b) : s.parts) for (const [, n] of p.notes) for (const m of Array.isArray(n) ? n : [n]) { const k = p.voice + m; if (!seen.has(k)) { seen.add(k); L.push([p.voice, m]); } } this.first = null; if (threads()) this.order(); for (const k of ['jump', 'land', 'take', 'done', 'gate', 'whoosh', 'splash']) L.push([k]); }
  // the same from the second thread, if there is one. The tune begins when its first dozen notes are there
  order() { drop(2); NOTES.clear(); const L = this.todo.splice(0), first = this.first = new Set(); for (const [v, m] of L) { if (!BAND[v] || ready(v, m)) continue; const k = keyed(v, m); if (NOTES.has(k)) continue; NOTES.add(k); if (first.size < 12) first.add(k); const there = q => { NOTES.delete(k); first.delete(k); if (q) givenNote(v, m, q); else SLOW.push(() => note(v, m)); }; if (!ask('note', { v, m }, null, { late: 2, then: there })) there(); } }
  ahead() { const L = this.todo; while (L && L.length) { const [v, m] = L.shift(); if (m === undefined) { if (!MADE.has(v) && !this.early(v, 1)) { this.made(v, {}); return; } } else if (BAND[v] && !ready(v, m)) { note(v, m); return; } } }
  sequence() {
    const q = this.cur; if (!q || this.first?.size) return; const c = this.c, s = q.s, now = c.currentTime, st = this.st, beat = 60 / s.bpm, LOOK = .28; if (!this.songOut) { const g = this.songOut = c.createGain(); g.gain.value = 0; this.songPan = s.at && c.createStereoPanner ? c.createStereoPanner() : null; if (this.songPan) g.connect(this.songPan).connect(this.mus); else g.connect(this.mus); this.strips = new Map(); q.t = now + .3; q.was = -1; q.list = null; }
    const [v, p] = s.at ? this.place(s.at, s.near || 9) : HERE, k = v * q.k * (st.duck > now ? .52 : 1); if (abs(k - q.was) > .012 * max(k, q.was) + 1e-5) { this.songOut.gain.setTargetAtTime(k, now, k < q.was ? .12 : .5); q.was = k; } if (this.songPan && abs(p - (q.pan ?? 9)) > .02) { q.pan = p; this.songPan.pan.setTargetAtTime(p, now, .3); } if (q.t < now - 1) { q.t = now + .1; q.list = null; }
    for (let turns = 0; turns < 4; turns++) {
      if (!q.list) { if (q.t > now + LOOK) break; const L = q.list = [], P = s.make ? s.make(q.bar) : s.parts; for (const p of P) for (const [b, n, len, hard = 1] of p.notes) { const sw = s.swing && abs(b % 1 - .5) < .01 ? s.swing * beat : 0; for (const m of Array.isArray(n) ? n : [n]) L.push({ t: q.t + b * beat + sw, v: p.voice, m, l: len * beat, k: (p.k ?? .3) * hard, p: p.pan }); } L.sort((a, b) => a.t - b.t); q.i = 0; q.t0 = q.t; q.t += s.beats * beat; q.bar++; }
      let made = 0; while (q.i < q.list.length && q.list[q.i].t < now + LOOK) { const n = q.list[q.i]; if (BAND[n.v] && !ready(n.v, n.m) && ++made > 2 && n.t > now + .06) break; q.i++; this.strike(n); } if (q.i < q.list.length) break; if (q.t > now + LOOK) break; q.list = null;
    } q.beat = max(0, (now - q.t0) / beat);
  }
  // one note. Drums share a fader for each kind; everybody else gets one for each note
  strike(n) {
    const c = this.c, now = c.currentTime; if (!BAND[n.v] || n.t < now - .08 || !(n.k > 0) || this.cur.was < .004) return; const q = note(n.v, n.m), sp = speed(q, n.m), N = this.st.notes ||= []; for (let i = N.length - 1; i >= 0; i--) if (N[i] < now) N.splice(i, 1); if (N.length > (this.few ? 8 : 13) && n.k < .16 && !q.one) return; // (a full band leaves out its quietest notes)
    const s = c.createBufferSource(), t = max(now, n.t + rnd(-.004, .006)), T = q.x.length / q.r / sp, k = n.k * rnd(.93, 1.05) * BANDSTAND, pan = this.songPan ? 0 : n.p ?? PAN[n.v] ?? 0; s.buffer = this.tape(q); s.playbackRate.value = sp;
    let to = this.strips.get(pan); if (!to) { to = this.songOut; if (pan && c.createStereoPanner) { to = c.createStereoPanner(); to.pan.value = pan; to.connect(this.songOut); } this.strips.set(pan, to); }
    if (q.one) { let g = this.strips.get(n.v); if (!g) { this.strips.set(n.v, g = c.createGain()); g.connect(to); } g.gain.setValueAtTime(k, t); s.connect(g); s.start(t); s.stop(t + T + .01); return; }
    const g = c.createGain(); g.gain.setValueAtTime(k, t); s.connect(g).connect(to); s.start(t);
    if (q.b) { s.loop = true; s.loopStart = q.a; s.loopEnd = q.b; const e = t + max(.09, n.l - .02); g.gain.setTargetAtTime(0, e, q.rel * .5); s.stop(e + q.rel * 2.8); N.push(e + q.rel * 2); } else { const e = min(q.ear / sp, RINGS.has(q.voice) ? 9 : max(.16, n.l * 1.2)); N.push(t + min(e, T)); if (e + .3 < T) { g.gain.setTargetAtTime(0, t + e, .06); s.stop(t + e + .3); } else s.stop(t + T + .01); }
  }
}
// a compressor lifts everything by a little on its own; MAKEUP takes that back
// BANDSTAND: how loud the players are as a whole
const NOISES = {}, BANDSTAND = 1.5, MAKEUP = .642, MINE = new Set(['cloth', 'rush', 'slide', 'freewheel', 'engine', 'motor', 'stones', 'skid', 'wire', 'drag', 'jet', 'hubs', 'drill', 'spray', 'bronze', 'clockwork', 'roll', 'breath']);
