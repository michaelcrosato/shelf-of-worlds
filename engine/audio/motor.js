// More sounds made in code, for worlds with engines in them: a small tuned engine that follows its revs, tyres on gravel, skids, a freight train,
// crackles, a crowd that cheers. sound.js looks here when a name is not one of its own.
const { random, max, min, PI, sin } = Math, rnd = (a, b) => a + (b - a) * random();
// a bent curve that adds grit
const grit = (c, k) => { const n = 512, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; a[i] = (1 + k) * x / (1 + k * Math.abs(x)); } const s = c.createWaveShaper(); s.curve = a; return s; };
// loops: (c, out, nodes, src, osc, S). nodes.tune(v) is called with whatever rate() was given
export const LOOPS = {
  // tune: { rev: 0..1, load: 0..1 }. Four cylinders: two bangs a turn, a rough half-order under them, and air that roars as it opens up
  motor(c, out, nodes) {
    const mix = c.createGain(), sh = grit(c, 6), lp = c.createBiquadFilter(), pk = c.createBiquadFilter(), hp = c.createBiquadFilter(); mix.gain.value = .5; lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 1.2; pk.type = 'peaking'; pk.frequency.value = 420; pk.gain.value = 9; pk.Q.value = 1.1; hp.type = 'highpass';
      hp.frequency.value = 45; mix.connect(sh).connect(pk).connect(lp).connect(hp).connect(out);
    const re = new Float32Array(18), im = new Float32Array(18); [0, .35, 1, .30, .62, .16, .40, .10, .30, .08, .22, .05, .16, .04, .12, .03, .08, .02].forEach((v, i) => { im[i] = v * (i % 3 ? 1 : -1); re[i] = v * .3; });
      const w = c.createPeriodicWave(re, im), o = [[1, .62], [1.006, .34], [.5, .30]].map(([k, g]) => { const n = c.createOscillator(), a = c.createGain(); n.setPeriodicWave(w); n.frequency.value = 20 * k; a.gain.value = g; n.connect(a).connect(mix); n.start(); nodes.push(n); return [n, k]; });
    const nz = c.createBufferSource(), nf = c.createBiquadFilter(), na = c.createGain(), am = c.createOscillator(), ag = c.createGain(); nz.buffer = this.pink; nz.loop = true; nf.type = 'bandpass'; nf.frequency.value = 1400; nf.Q.value = .6; na.gain.value = .1; am.type = 'sawtooth'; am.frequency.value = 40; ag.gain.value = .12;
      nz.connect(nf).connect(na).connect(out); am.connect(ag).connect(na.gain); nz.start(0, random() * 3); am.start(); nodes.push(nz, am); const wh = c.createOscillator(), wg = c.createGain(); wh.type = 'sine'; wh.frequency.value = 1500; wg.gain.value = 0; wh.connect(wg).connect(out); wh.start(); nodes.push(wh);
    nodes.tune = v => { const r = v.rev ?? 0, l = v.load ?? 0, t = c.currentTime, f = 14 + r * 104, set = (p, x, k = .035) => p.setTargetAtTime(x, t, k); for (const [n, k] of o) set(n.frequency, f * k); set(am.frequency, f * 2); set(lp.frequency, 380 + r * 1500 + l * 2100, .05); set(pk.frequency, 260 + r * 520);
      set(mix.gain, .30 + .42 * l + .10 * r, .05); set(na.gain, .03 + l * .20 * (.3 + r), .05); set(nf.frequency, 700 + r * 2200); set(wh.frequency, 900 + r * 5200, .12); set(wg.gain, .012 * r * r * l, .1); };
  },
  // stones under the tyres. tune: 0..1 how fast
  stones(c, out, nodes, src) { const a = src('white', 1500, 'bandpass', .5, .34), b = src('pink', 300, 'lowpass', .5, .8), d = src('white', 4200, 'bandpass', 1.4, .10, [13, .8]);
    nodes.tune = v => { const t = c.currentTime; a.fl.frequency.setTargetAtTime(700 + v * 2100, t, .08); a.n.playbackRate.setTargetAtTime(.55 + v * .8, t, .08); b.fl.frequency.setTargetAtTime(170 + v * 330, t, .08); d.a.gain.setTargetAtTime(.04 + v * .12, t, .1); }; },
  // a long slide. tune: { hard: 0 loose ground .. 1 tarmac, k }
  skid(c, out, nodes, src, osc) { const a = src('white', 900, 'bandpass', .6, .5), b = src('pink', 2400, 'bandpass', .9, .30), q = osc('sawtooth', 640, .0, 1900), r = osc('sawtooth', 655, .0, 1900);
    nodes.tune = v => { const t = c.currentTime, h = v.hard || 0; a.a.gain.setTargetAtTime(.55 * (1 - h) + .10, t, .06); a.fl.frequency.setTargetAtTime(560 + 700 * v.k, t, .08); b.a.gain.setTargetAtTime(.34 * (1 - h * .6), t, .06);
    for (const [o, f] of [[q, 1], [r, 1.021]]) { o.a.gain.setTargetAtTime(.10 * h, t, .06); o.n.frequency.setTargetAtTime((560 + 170 * v.k + 18 * sin(t * 31)) * f, t, .04); } }; },
  // wheels on joints, and a big slow diesel
  train(c, out, nodes, src, osc) { osc('sawtooth', 31, .28, 190); osc('square', 46.5, .10, 150); src('brown', 210, 'lowpass', .5, 1.1, [2.3, .35]); src('pink', 1300, 'bandpass', 1.6, .16, [4.6, .9]); src('white', 3300, 'bandpass', 5, .05, [2.3, 1]); }
};
// one-offs: (S, C, o). C(volume, near) gives a place to play into
export const PLAYS = {
  beep: (S, C, o) => S.tone(C(.16), o.f || 660, 0, o.len || .16, 1, { type: 'square', lp: 2600, hold: 1 }), click2: (S, C) => S.hiss(C(.3), 0, .04, 1, { f: 1800, q: 1 }),
  pop: (S, C) => { const c = C(.34, 5), n = 1 + (random() * 3 | 0); for (let i = 0; i < n; i++) { const t = i * rnd(.035, .09); S.hiss(c, t, .05, rnd(.6, 1), { f: rnd(700, 1500), q: .7, a: .001 }); S.tone(c, rnd(120, 190), t, .06, .8, { to: 60, type: 'square', lp: 900 }); } },
  flutter: (S, C) => { const c = C(.16, 4); for (let i = 0; i < 6; i++) S.hiss(c, i * .034, .032, 1 - i * .13, { f: 2700 - i * 190, q: 1.6 }); }, shift: (S, C) => { const c = C(.20, 4); S.hiss(c, 0, .03, 1, { f: 1500, q: 1.4 }); S.tone(c, 150, .01, .06, .7, { to: 70, type: 'triangle' }); },
  rev: (S, C) => { const c = C(.30, 5); for (const [t, l] of [[0, .5], [.55, .7]]) { S.tone(c, 60, t, l, .8, { to: 150, type: 'sawtooth', lp: 1100, slide: l * .6, hold: 1, a: .05, r: .25 }); S.tone(c, 30, t, l, .5, { to: 75, type: 'square', lp: 500, slide: l * .6, hold: 1, a: .05, r: .25 }); } },
  bang: (S, C) => { const c = C(.62, 5); S.tone(c, 150, 0, .16, 1, { to: 48, type: 'triangle' }); S.hiss(c, 0, .12, .8, { f: 1100, q: .4 }); for (let i = 0; i < 3; i++) S.tone(c, rnd(500, 1500), .01 + i * .02, rnd(.08, .22), .16, { type: 'square', lp: 3200 }); }, rattle: (S, C) => { const c = C(.30, 5);
    for (let i = 0; i < 6; i++) S.hiss(c, i * rnd(.025, .05), .03, rnd(.4, 1), { f: rnd(1300, 3600), q: 5 }); }, thump: (S, C) => { const c = C(.6, 5); S.tone(c, 92, 0, .22, 1, { to: 36 }); S.hiss(c, 0, .16, .5, { f: 420, q: .5 }); S.hiss(c, .02, .20, .25, { f: 2100, q: .7 }); },
  honk: (S, C) => { const c = C(.17, 9); for (const [f, t] of [[415, 0], [523, 0], [415, .20], [523, .20]]) S.tone(c, f, t, t ? .42 : .13, .6, { type: 'sawtooth', lp: 1700, hold: 1, a: .012, r: .05 }); }, train: (S, C) => { const c = C(.50, 34);
    for (const [t, l] of [[0, 1.5], [1.9, 1.4], [3.7, .5], [4.5, 2.6]]) for (const f of [277, 330, 415, 494]) S.tone(c, f, t, l, .28, { type: 'sawtooth', lp: 1500, hold: 1, a: .09, r: .35, to: f * .985 }); },
  cheer: (S, C) => { const c = C(.30, 9); for (let i = 0; i < 7; i++) { const f = rnd(330, 760), t = rnd(0, .35), l = rnd(.5, 1.1); S.tone(c, f, t, l, .16, { to: f * rnd(1.1, 1.5), slide: l * .4, type: 'sawtooth', lp: 1500, q: 2, a: .08, vib: [rnd(5, 8), .02] }); } S.hiss(c, 0, 1.3, .35, { f: 1500, q: .7, src: 'pink', a: .15 });
    for (let i = 0; i < 14; i++) S.hiss(c, rnd(.1, 1.3), .02, .5, { f: rnd(1600, 2600), q: 2 }); }, hawk: (S, C) => { const c = C(.09, 40); S.tone(c, 2500, 0, 1.0, .8, { to: 1650, slide: .9, type: 'sawtooth', lp: 4200, a: .06, vib: [31, .012] }); }
};
void PI; void max; void min;
