// What you do and what answers: steps on every ground, jumps and landings, things picked up, doors, water, animals, birds, and the small tunes that say "found" and "done".
// Each is written as a take: a hit, a body and a tail. It is worked out in a few different versions and the machine never plays the same one twice running.
// CORE[name](t, o): t is a Take, o is what play() was given. LOUD says how loud each should be to the ear (signals -18, what you do -20 to -24, small things under that).
import { Take, chance, bit, noise, filter, SOFT, RATE, company, gentle, level } from './forge.js';
const { max, min, PI, sin, floor, exp } = Math, rnd = (a, b) => a + (b - a) * chance();
const grit = (t, n, at, len, lo, hi, k = .5, s = [.003, .009], how = 1) => t.scatter(n, at, len, w => t.hiss(w, rnd(...s), k * rnd(.35, 1), { f: rnd(lo, hi), q: rnd(1.4, 2.6), a: .0018 }), how);
const drop = (t, at, lo, hi, k) => { const f = rnd(lo, hi); t.tone(f, at, rnd(.025, .06), k, { to: f * rnd(1.4, 2), a: .002 }); };
// a bar of glass and wood for the small tunes: warm at the bottom, clear on top, and nothing shrill
const note = (t, f, at, k = 1, s = 1) => t.ring(at, [[f, .50 * k, 1.3 * s], [f * 2.003, .16 * k, .8 * s], [f * 3.98, .10 * k, .22 * s], [f * .5, .16 * k, .7 * s]], 1, .002).hiss(at, .012, .05 * k, { f: min(5200, f * 3.2), q: 1.2, a: .001 });
export const STEPS = {
  stone: t => { const v = rnd(.86, 1.14), at = rnd(.045, .07); t.ring(0, [[172 * v, .5, .09], [405 * v, .32, .065], [930 * v, .14, .04]], 1, .0015).hiss(0, .030, .42, { f: 1500 * v, q: .9, a: .0015 }); t.hiss(at, .036, .30, { f: 1250 * v, q: .9, a: .003 }).ring(at, [[240 * v, .20, .05]]); grit(t, 6, .01, .12, 1900, 3800, .13); },
  wet: t => { STEPS.stone(t); t.hiss(.005, .09, .55, { f: 1250 * rnd(.85, 1.15), to: 700, q: .7, a: .006 }).hiss(.03, .10, .16, { f: 3300, q: .8, a: .01 }); for (let i = 0; i < 4; i++) drop(t, rnd(.03, .16), 600, 1500, rnd(.06, .18)); },
  grass: t => { const v = rnd(.85, 1.15); t.tone(118 * v, 0, .07, .5, { to: 74 }).hiss(0, .085, .42, { src: 'pink', f: 720 * v, q: .7, a: .008 }); grit(t, 17, .005, .13, 1200, 3300, .30, [.006, .018]); t.hiss(.06, .09, .12, { f: 2200 * v, q: .7, a: .02 }); },
  leaf: t => { STEPS.grass(t); grit(t, 16, .01, .16, 1700, 4200, .4, [.003, .010]); },
  gravel: t => { const v = rnd(.88, 1.12); t.tone(150 * v, 0, .06, .4, { to: 90 }).hiss(0, .06, .4, { src: 'pink', f: 800 * v, q: .8, a: .004 }); grit(t, 30, 0, .16, 850, 2900, .8, [.004, .012], 1.5); for (let i = 0; i < 5; i++) t.ring(rnd(.01, .14), [[rnd(900, 2300), .10, .02]]); },
  wood: t => { const v = rnd(.84, 1.18), at = rnd(.05, .075); t.ring(0, [[148 * v, .7, .11], [312 * v, .42, .075], [566 * v, .26, .05], [1180 * v, .10, .022]], 1, .0012).hiss(0, .010, .4, { f: 1700, q: 1, a: .0008 }); t.ring(at, [[163 * v, .26, .08], [338 * v, .16, .05]]).hiss(at, .014, .16, { f: 1500, q: 1, a: .001 }); if (chance() < .25) t.tone(420 * v, .02, .10, .03, { to: 520 * v, type: 'sawtooth', lp: 1400, a: .03 }); },
  snow: t => { const v = rnd(.9, 1.1); t.hiss(0, .15, .34, { src: 'pink', f: 520 * v, to: 420, q: .7, a: .03 }); for (let i = 0; i < 46; i++) { const u = i / 46, w = u * .17 + rnd(0, .008); t.hiss(w, rnd(.004, .010), (.20 + .5 * sin(PI * u)) * rnd(.4, 1), { f: rnd(1100, 2500) * v, q: 2, a: .002 }); } t.hiss(.03, .11, .10, { f: 1250 * v, to: 1600 * v, q: 14, a: .04 }); },
  sand: t => { const v = rnd(.88, 1.12); t.hiss(0, .14, .5, { src: 'pink', f: 980 * v, to: 640, q: .7, a: .018 }).tone(105 * v, 0, .06, .32, { to: 66 }).hiss(.02, .13, .07, { f: 2500, q: .6, a: .03 }); },
  metal: t => { const v = rnd(.93, 1.07); t.ring(0, [[196 * v, .34, .12], [418 * v, .30, .20], [702 * v, .22, .17], [1236 * v, .13, .12], [2110 * v, .06, .08]], 1, .001).hiss(0, .010, .45, { f: 2100, q: 1, a: .0008 }); t.ring(rnd(.05, .07), [[430 * v, .10, .10], [980 * v, .05, .07]]); },
  ice: t => { const v = rnd(.9, 1.1); t.ring(0, [[540 * v, .25, .06], [1330 * v, .15, .05], [2300 * v, .05, .03]]).hiss(0, .02, .3, { f: 1900, q: 1.2, a: .001 }).hiss(.03, .09, .10, { f: 2900 * v, to: 2100, q: 1.6, a: .02 }); },
  water: t => { const v = rnd(.86, 1.14); t.hiss(0, .20, .6, { f: 620 * v, to: 1250, q: .7, a: .02 }).hiss(.05, .20, .16, { f: 2600, q: .6, a: .04 }).tone(130 * v, 0, .08, .4, { to: 80 }); for (let i = 0; i < 7; i++) drop(t, rnd(.04, .26), 420, 1200, rnd(.08, .24)); },
  wall: t => { const v = rnd(.9, 1.1); t.hiss(0, .07, .6, { f: 1200 * v, to: 760, q: .8, a: .004 }).ring(0, [[230 * v, .4, .035], [520 * v, .2, .02]]); grit(t, 6, .01, .08, 1500, 3000, .2); }
};
STEPS.rock = STEPS.stone; STEPS.tarmac = STEPS.stone; STEPS.dust = STEPS.sand; STEPS.rug = t => { t.tone(100 * rnd(.9, 1.1), 0, .08, .6, { to: 62 }).hiss(0, .09, .4, { src: 'pink', f: 560, q: .7, a: .012 }); grit(t, 6, 0, .10, 1500, 3200, .10, [.006, .014]); };
export const CORE = {
  // ---- your own body
  jump: t => { t.hiss(0, .17, .6, { f: 620, to: 1300, q: .8, a: .03 }).tone(150, 0, .07, .45, { to: 88 }).hiss(0, .03, .4, { f: 1500, q: .9, a: .001 }); },
  land: t => { t.tone(128, 0, .15, .8, { to: 52, a: .002 }).tone(236, 0, .07, .45, { to: 120, a: .001 }).hiss(0, .07, .5, { src: 'pink', f: 700, q: .6, a: .002 }).hiss(.03, .14, .14, { f: 2100, q: .7, a: .02 }); },
  bump: t => { t.tone(170, 0, .16, .8, { to: 60, type: 'triangle', a: .001 }).ring(0, [[330, .3, .06], [710, .16, .04]]).hiss(0, .06, .5, { f: 900, q: .6, a: .001 }).hiss(.05, .12, .12, { f: 1900, q: 1 }); },
  step: t => STEPS.wood(t), whoosh: t => { t.hiss(0, .5, .8, { src: 'pink', f: 380, to: 1250, q: .8, a: .16 }).hiss(.06, .42, .22, { f: 1500, to: 2900, q: .8, a: .16 }); },
  flap: t => { t.hiss(0, .10, .5, { f: 460, to: 1500, q: .8, a: .05 }).hiss(.09, .16, 1, { f: 1200, to: 360, q: .6, a: .003 }).tone(128, .09, .15, .7, { to: 58 }).tone(255, .09, .07, .35, { to: 130 }).hiss(.24, .10, .35, { f: 950, to: 560, q: .7 }).hiss(.36, .09, .2, { f: 800, q: .7 }).hiss(.47, .08, .1, { f: 700, q: .7 }); },
  gust: t => { t.hiss(0, 2.8, 1, { f: 180, to: 760, q: .5, a: .8, src: 'pink' }).hiss(.3, 2.6, .28, { f: 560, to: 1900, q: .7, a: 1 }).hiss(.6, 1.9, .10, { src: 'pink', f: 900, to: 1250, q: 7, a: .8 }); },
  // ---- hands on things
  click: t => { t.ring(0, [[520, .4, .03], [1420, .22, .03], [2600, .08, .014]]).hiss(0, .012, .4, { f: 2100, q: 1.2, a: .0006 }); }, horn: t => { for (const [f, k] of [[349, .5], [440, .45], [174.5, .2]]) t.tone(f, 0, .34, k, { type: 'sawtooth', lp: 1500, hold: 1, a: .018, r: .06 }); },
  bell: t => { for (const [w, k] of [[0, 1], [.13, .8]]) t.ring(w, [[1568, .34, .8], [1575, .2, .7], [3090, .16, .5], [4630, .06, .25], [784, .10, .4]], k).hiss(w, .006, .2 * k, { f: 3600, q: 1, a: .0006 }); },
  // a bell with a deep voice under it. o.f: its note
  chime: (t, o) => { const f = o.f || 660; t.ring(0, [[f, .55, 2.2], [f * 1.002, .2, 1.8], [f * 2.0, .16, 1.4], [f * 2.76, .13, .9], [f * 5.4, .035, .35], [f * .5, .16, 1.5]], 1, .0015).hiss(0, .008, .10, { f: min(5000, f * 4), q: 1, a: .0008 }); },
  gong: (t, o) => { const f = o.f || 196; t.ring(0, [[f, .5, 4.4], [f * 1.006, .25, 3.8], [f * 2.0, .32, 3], [f * 2.76, .22, 2.2], [f * 4.1, .12, 1.4], [f * 5.4, .07, .9]], 1, .012).hiss(0, .9, .10, { f: f * 6, to: f * 9, q: .7, a: .12 }); },
  ship: t => { for (const [f, k] of [[98, .4], [147, .4], [196.5, .35], [294.6, .16]]) t.tone(f, 0, 1.8, k, { type: 'sawtooth', lp: 620, hold: 1, a: .13, r: .5 }); t.hiss(0, 1.6, .06, { f: 700, q: .7, a: .2 }); },
  light: t => { t.hiss(0, .7, .16, { f: 700, to: 2300, q: .8, a: .2 }); [392, 587.3, 784, 1175].forEach((f, i) => note(t, f, .05 + i * .085, .8 - i * .13, 1.4)); }, fizz: t => t.hiss(0, 1.2, .8, { f: 3900, to: 2600, q: .5, a: .03 }).hiss(0, .3, .4, { f: 1200, q: .7, a: .01 }),
  // ---- water
  splash: t => { t.hiss(0, .5, .9, { f: 1150, to: 380, q: .5, a: .006 }).tone(150, 0, .14, .5, { to: 64 }).hiss(.07, .75, .26, { f: 2700, to: 1800, q: .5, a: .05 }).hiss(.25, .8, .12, { src: 'pink', f: 700, q: .7, a: .2 }); for (let i = 0; i < 13; i++) drop(t, rnd(.12, .9), 420, 1700, rnd(.05, .2)); },
  bubble: t => { let w = 0; for (let i = 0; i < 6; i++) { const f = rnd(230, 560) * (1 + i * .05); t.tone(f, w, .10, .8 - i * .08, { to: f * rnd(1.5, 2), a: .006 }).tone(f * 2, w, .05, .12, { to: f * 3, a: .004 }); w += rnd(.035, .10); } },
  // ---- animals
  wings: t => { for (let i = 0; i < 11; i++) { const w = i * .062 + rnd(0, .018), k = 1 - i * .08; t.hiss(w, .05, k, { f: rnd(620, 1050), q: 1.1, a: .008 }).hiss(w + .012, .02, k * .3, { f: 2700, q: 1, a: .002 }).tone(150, w, .03, k * .3, { to: 100 }); } },
  bark: t => { const f = rnd(.9, 1.12); for (const [w, k] of [[0, 1], [rnd(.20, .27), .85]]) t.tone(330 * f, w, .13, k, { type: 'sawtooth', to: 210 * f, slide: .11, lp: 1350, q: 5, a: .008, vib: [41, .06] }).tone(660 * f, w, .07, k * .3, { to: 430 * f, type: 'triangle' }).hiss(w, .07, k * .35, { f: 1150, q: 1.4, a: .004 }); },
  whale: t => { const f = rnd(120, 165); t.tone(f, 0, 3.0, .6, { to: f * 1.9, slide: 1.7, a: .6, vib: [4.6, .02], type: 'triangle', lp: 1100 }).tone(f * 2, .7, 2.4, .3, { to: f * 1.35, slide: 2, a: .6, vib: [5.2, .015] }).tone(f * 3.98, 1.1, 1.6, .08, { to: f * 3, a: .5 }); },
  gull: t => { const n = 3 + floor(chance() * 3), f = rnd(1180, 1420); for (let i = 0; i < n; i++) t.tone(f * (1 - i * .03), i * .27, .24, .8 - i * .08, { to: f * .74, slide: .22, type: 'sawtooth', lp: 3300, q: 3, a: .03, vib: [24, .025] }).tone(f * 2, i * .27, .16, .12, { to: f * 1.6, a: .03 }); },
  // a duck, with something to say
  quack: t => { const n = 1 + floor(chance() * 3), p = rnd(.9, 1.2); for (let i = 0; i < n; i++) t.tone(236 * p, i * .20, .15, .9 - i * .15, { type: 'sawtooth', to: 190 * p, lp: 1700, q: 7, a: .012, hold: 1, r: .06, vib: [52, .10] }).hiss(i * .20, .12, .25, { f: 1250, q: 2.4, a: .01 }); },
  // ---- the menu and the small tunes. They are written in C and moved to the key of the world's own music
  ui: t => { t.ring(0, [[784, .5, .09], [1568, .16, .05], [392, .2, .06]], 1, .001).hiss(0, .006, .12, { f: 2600, q: 1, a: .0008 }); }, ok: t => { note(t, 523.25, 0, .8, .35); note(t, 784, .07, .9, .5); }, back: t => { note(t, 659.26, 0, .8, .3); note(t, 440, .07, .8, .45); },
  beep: (t, o) => { const f = o.f || 523.25; t.ring(0, [[f, .6, o.len ? o.len * 2.4 : .30], [f * 2, .2, .15], [f * .5, .2, .2]], 1, .003); }, go: t => { for (const [f, k] of [[523.25, .6], [784, .6], [1046.5, .7], [1318.5, .3]]) note(t, f, 0, k, 1); },
  gate: (t, o) => { const f = o.f || 660; note(t, f, 0, .9, .7); note(t, f * 1.5, .055, .55, .7); },
  take: t => { [523.25, 659.26, 784, 1046.5, 1318.5].forEach((f, i) => note(t, f, i * .068, .95 - i * .09, 1)); t.hiss(.1, .7, .035, { f: 4200, q: .7, a: .2 }); },
  done: t => { [[261.6, 0], [392, .02], [523.25, .11], [659.26, .22], [784, .33], [1046.5, .46], [1318.5, .60], [1568, .62]].forEach(([f, w], i) => note(t, f, w, i > 6 ? .45 : .8, 1.7)); for (const f of [261.6, 392, 523.25, 659.26]) t.tone(f, .46, 2.0, .07, { type: 'triangle', a: .35 }); t.hiss(.4, 1.5, .03, { f: 4000, q: .7, a: .5 }); },
  // a heart, felt more than heard
  heart: t => { for (const [w, k] of [[0, 1], [.19, .7]]) t.tone(88, w, .13, k, { to: 48, a: .008 }).tone(176, w, .07, k * .4, { to: 96, a: .006 }); },
  // somebody saying a few words, too soft to make out. o.f moves the voice up or down
  murmur: (t, o) => { const f = (o.f || 1) * 150, n = 3 + floor(chance() * 4); let w = 0; for (let i = 0; i < n; i++) { const l = rnd(.10, .20), f0 = f * rnd(.92, 1.14) * (1 - .10 * i / n), x = bit(t.r, q => q.tone(f0, 0, l, .5, { to: f0 * rnd(.88, 1.1), type: 'sawtooth', a: .025, hold: 1, r: l * .5 })), y = x.slice(); filter(x, t.r, 'band', rnd(340, 700), 3, rnd(400, 640)); filter(y, t.r, 'band', rnd(1000, 1900), 5); const i0 = floor(w * t.r); t.need(i0 + x.length); for (let j = 0; j < x.length; j++) t.d[i0 + j] += x[j] + y[j] * .35; w += l * rnd(.9, 1.25); } }
};
// a siren far away, brakes, a man who plays the buckets: heard along the avenue
CORE.siren = t => { for (let i = 0; i < 7; i++) t.tone(560, i * 1.1, .60, .6, { to: 960, a: .08, type: 'triangle', lp: 1500 }).tone(960, i * 1.1 + .53, .60, .6, { to: 560, a: .05, type: 'triangle', lp: 1500 }); };
CORE.squeal = t => t.hiss(0, .5, 1, { f: 2500, to: 2000, q: 14, a: .05 }).hiss(0, .5, .2, { f: 900, q: 1, a: .05 });
CORE.pail = (t, o) => (o.n === 1 ? t.tone(320, 0, .07, .5, { type: 'triangle', to: 270 }).ring(0, [[640, .3, .06], [1130, .2, .05]]).hiss(0, .10, .7, { f: 1900, q: .7, a: .001 }) : t.tone(o.n === 2 ? 172 : 128, 0, .15, .9, { to: 78, a: .001 }).tone(o.n === 2 ? 344 : 256, 0, .06, .4, { to: 190, a: .001 }).hiss(0, .012, .4, { f: 1500, q: 1, a: .0008 }));
// ---- birds. Each kind has a song of its own and keeps to it. (t): one phrase
const slur = (t, w, f, to, l, k = .7, o) => t.tone(f, w, l, k, { to, slide: l * .8, a: min(.012, l * .2), hold: 1, r: l * .4, ...o });
export const BIRDS = {
  robin: t => { let w = 0; for (let i = 0; i < 3 + chance() * 3; i++) { const f = rnd(2000, 2900), up = chance() < .5; slur(t, w, f, f * (up ? 1.22 : .80), .13); slur(t, w + .14, f * (up ? 1.12 : .9), f * (up ? .92 : 1.1), .11, .6); w += rnd(.30, .42); } },
  sparrow: t => { for (let i = 0; i < 3 + chance() * 5; i++) slur(t, i * rnd(.15, .19), rnd(2900, 3300), rnd(2300, 2600), .06, .6, { a: .005 }); },
  finch: t => { const f = rnd(2700, 3300); for (let i = 0; i < 11; i++) slur(t, i * (.095 - i * .003), f * (1 - i * .018), f * (.8 - i * .012), .055, .5 + i * .02); slur(t, 1.0, f * .62, f * .9, .16, .8); },
  dove: t => { const f = rnd(420, 470); for (const [w, l, g] of [[0, .22, 1], [.30, .55, 1.12], [.98, .26, 1], [1.30, .24, .97]]) t.tone(f * g, w, l, .8, { to: f * g * .97, a: .06, hold: 1, r: .1, vib: [22, .012] }).tone(f * 2 * g, w, l, .10, { a: .06, hold: 1, r: .1 }); },
  lark: t => { let w = 0; const f = rnd(2500, 3000); for (let i = 0; i < 26; i++) { const a = f * [1, 1.12, 1.26, .94, 1.5][floor(chance() * 5)]; slur(t, w, a, a * rnd(.85, 1.18), .045, rnd(.3, .7), { a: .004 }); w += rnd(.052, .09); } },
  thrush: t => { const f = 2093 * rnd(.94, 1.06), M = [[1, 1.19], [1.33, 1], [1.5, 1.33], [.89, 1]], a = M[floor(chance() * 4)], b = M[floor(chance() * 4)]; for (let r = 0; r < 2; r++) { slur(t, r * .52, f * a[0], f * a[1], .16); slur(t, r * .52 + .19, f * b[0], f * b[1], .14, .6); } for (let i = 0; i < 6; i++) slur(t, 1.12 + i * .05, f * 1.6, f * 1.45, .04, .3); },
  wren: t => { const f = rnd(3000, 3400); let w = 0; for (let i = 0; i < 13; i++) { slur(t, w, f * .945 ** i, f * .945 ** i * .82, .10, .7 - i * .02); w += .105 + i * .009; } },
  tit: t => { const f = rnd(3200, 3700); for (let i = 0; i < 3; i++) { slur(t, i * .34, f, f * .98, .11); slur(t, i * .34 + .15, f * .79, f * .78, .13); } },
  swift: t => { const f = rnd(3300, 3900); t.tone(f, 0, .55, .5, { to: f * .84, a: .09, vib: [38, .025], hold: 1, r: .25 }); },
  whip: t => { const f = rnd(1250, 1500); t.tone(f, 0, .8, .5, { a: .25, hold: 1, r: .05 }).tone(f * .9, .80, .09, .9, { to: f * 2.4, a: .004 }).tone(f * 1.9, .98, .10, .5, { to: f * 1.5 }).tone(f * 1.9, 1.14, .10, .4, { to: f * 1.5 }); },
  hoot: t => { const f = rnd(330, 372); for (const [w, l] of [[0, .20], [.34, .12], [.52, .12], [.72, .46]]) t.tone(f, w, l, .8, { to: f * .94, a: .05, hold: 1, r: .08 }).tone(f * 2, w, l, .06, { a: .05 }).hiss(w, l, .03, { f: 700, q: 2, a: .04 }); }
};
// how loud each is meant to be, as the ear weighs it. What is not named is one of the things you do: -23
export const LOUD = { tine: -25, nightbell: -23, toydrum: -22, clack: -25, slumber: -36, hush: -30, ui: -27, ok: -24, back: -26, take: -18.5, done: -18, light: -20, gate: -20, go: -19, beep: -23, chime: -22, tip: -20, card: -21, gong: -21, wake: -19, power: -20, ding: -21, order: -21, chainup: -24, dab: -25, chip: -26, chipup: -24, chipdown: -24, tick: -31, tick2: -28, click: -27, click2: -27, click3: -28, jump: -26, land: -23, whoosh: -25, step: -28, rustle: -27, servo: -30, radio: -28, over: -32, boot: -27, heart: -30, murmur: -33, flutter: -27, fizz: -28, purr: -27, yawn: -28, twig: -24, thunder: -23, gust: -23, cheer: -23, bang: -19, stroke: -21, rumble: -20, train: -22, ship: -21, hawk: -28, wind: -28, siren: -40, squeal: -34, pail: -27, crack: -22, scrape: -25, bird: -24, frog: -29, squawk: -26, monkey: -25, chatter: -26, giggle: -26, horn: -23, bell: -23, bark: -24, gull: -26, wings: -25, insects: -30 };
// how near you have to be to hear it at its full strength, in metres (2.5 for what is not named). Behind that it fades
export const NEAR = { flap: 6, gust: 12, gong: 26, bell: 6, chime: 8, horn: 7, ship: 14, splash: 4, wings: 4, bark: 5, light: 6, whale: 22, gull: 14, quack: 4, siren: 26, squeal: 5, pail: 4, murmur: 6 };
// these belong to the music: C for most, and moved with the world's key. The number is the note they are written round (0 is C)
export const KEYED = { ok: 0, take: 0, done: 0, go: 0, beep: 0, chime: 0, light: 7, gate: 9, chainup: 7 };
export const SIGNAL = new Set(['take', 'done', 'light', 'wake', 'power', 'go', 'tip', 'card', 'gong', 'ship', 'stroke']);
// long dark ones are worked out at a lower rate
export const LONG = new Set(['gust', 'gong', 'ship', 'whale', 'siren', 'rumble', 'wake', 'stroke', 'thunder', 'train', 'curtain', 'cheer', 'power', 'cycle', 'vent', 'fire', 'grind', 'done']);
// small bright things that are meant to be bright
export const BRIGHT = new Set(['dolphin', 'coins', 'clink', 'tick', 'tip', 'bird', 'insects', 'over', 'chirp', 'hook', 'chime', 'bell', 'take', 'done', 'order']);
void Take; void noise; void SOFT; void RATE; void exp; void max;
// ---- one version of a sound, made from nothing: here, or on the second thread. a: how it is asked for; r: how fine; db: how loud
export const struck = (name, set, a, r, db) => { const t = new Take(r); (set === 'bird' ? BIRDS[name] : set === 'step' ? STEPS[name] : CORE[name])(t, a); return brought(t.done(), name, set, r, db); };
// brought to its loudness, with the overtones a phone needs and without what tires the ear
export const brought = (x, name, set, r, db) => { if (set !== 'bird') { x = company(x, r); if (!BRIGHT.has(name)) x = gentle(x, r); } return { x: level(x, r, db, { win: .15, roof: set === 'step' ? -13 : db > -21 ? -8 : -11 }), r }; };
