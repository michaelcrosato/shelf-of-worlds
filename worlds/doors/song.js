// "Which way in": a small waltz for a music box. In one room it is played as it was written; in the next it runs backwards, last note first, and it is a tune that way round as well.
// The sounds of the house are here too: hinges, latches, a ratchet, a room full of crockery.
import { teach } from '../../engine/audio/motor.js';
import { LOUD } from '../../engine/audio/hands.js';
import { chance } from '../../engine/audio/forge.js';
const N = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, midi = s => { const m = /^([a-g])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
// bars of three beats. 'e5 1 g5 1 c6 1': a note and how long it lasts; '-' is a rest. chord: root (low), then three notes of it
const BAR = t => { const L = [], q = t.split(' '); let b = 0; for (let i = 0; i < q.length; i += 2) { const l = +q[i + 1]; if (q[i] !== '-') L.push([b, midi(q[i]), l]); b += l; } if (Math.abs(b - 3) > .01) throw new Error('a bar that does not add up: ' + t); return L; };
const CH = { Am: ['a2', 'c4', 'e4', 'a4'], F: ['f2', 'c4', 'f4', 'a4'], C: ['c3', 'c4', 'e4', 'g4'], G: ['g2', 'b3', 'd4', 'g4'], Em: ['e2', 'b3', 'e4', 'g4'], Dm: ['d3', 'a3', 'd4', 'f4'], E: ['e2', 'b3', 'e4', 'g#4'], Fm: ['f2', 'c4', 'f4', 'ab4'].map(s => s.replace('ab4', 'g#4')), D: ['d3', 'a3', 'd4', 'f#4'], Bb: ['a#2', 'a#3', 'd4', 'f4'] };
const TUNE = {
  A: [['Am', 'e5 1.5 a5 .5 c6 1'], ['F', 'b5 1 a5 2'], ['C', 'g5 1.5 e5 .5 g5 1'], ['G', 'd5 3'], ['Am', 'e5 1.5 a5 .5 c6 1'], ['F', 'd6 1 c6 1 a5 1'], ['Dm', 'f5 1 a5 1 d5 1'], ['E', 'e5 3']],
  B: [['C', 'g5 1 e5 1 c6 1'], ['Em', 'b5 2 g5 1'], ['F', 'a5 1 f5 1 c6 1'], ['C', 'g5 3'], ['Dm', 'f5 1 a5 1 d6 1'], ['Fm', 'c6 2 g#5 1'], ['C', 'g5 1.5 e5 .5 d5 1'], ['G', 'd5 2 e5 1']],
  C: [['F', 'a5 3'], ['G', 'b5 2 d6 1'], ['Em', 'g5 3'], ['Am', 'c6 2 e5 1'], ['Dm', 'f5 1 e5 1 d5 1'], ['Bb', 'd5 2 f5 1'], ['E', 'g#5 2 b5 1'], ['Am', 'a5 3']]
}, FORM = 'AABACBA'.split(''), BARS = FORM.flatMap((s, i) => TUNE[s].map(([c, t]) => ({ c: CH[c].map(midi), t: BAR(t), s, i })));
// back(): is it running backwards just now. heat(): how lively it is. deep(): which players may join in here
export const WALTZ = (heat = () => 1, back = () => false, deep = () => .7) => ({ bpm: 92, beats: 3, bars: BARS.length, make(n) {
  const L = BARS.length, r = back(), k = (r ? L - 1 - n % L : n % L), B = BARS[k], h = heat(), d = deep(), late = () => chance() * .035, tune = r ? B.t.map(([b, m, l]) => [Math.max(0, 3 - b - l), m, l]).sort((a, b) => a[0] - b[0]) : B.t, turn = Math.floor(n / L), P = [];
  P.push({ voice: 'musicbox', k: .30, pan: .06, notes: tune.map(([b, m, l], i) => [b + late(), m + (B.i === 6 ? 12 : 0), l * 1.6, i ? .8 : 1]) }); const arp = r ? [[0, 3], [.5, 2], [1, 1], [1.5, 2], [2, 3], [2.5, 1]] : [[0, 1], [.5, 2], [1, 3], [1.5, 2], [2, 3], [2.5, 2]];
  if (B.s !== 'A' || B.i) P.push({ voice: 'musicbox', k: .095, pan: -.15, notes: arp.map(([b, e]) => [b + late(), B.c[e] + 12, .9, b ? .7 : 1]) }); P.push({ voice: 'felt', k: .17, pan: -.05, notes: [[r ? 2 : 0, B.c[0] + 12, 2.6, 1], [r ? 0 : 1, [B.c[1], B.c[2]], .8, .55], [r ? 1 : 2, [B.c[2], B.c[3]], .8, .5]] });
  if (d > .3 && (B.i > 1 || turn)) P.push({ voice: 'strings', k: .045 + .035 * h, pan: .2, notes: [[0, [B.c[1], B.c[2], B.c[3]], 3, .9]] }); if (d > .6 && (B.i % 2 || turn)) P.push({ voice: 'glass', k: .085, pan: .3, notes: [[r ? .5 : 1.5, B.c[3] + 24, 2, 1]] }); if (h > .45) P.push({ voice: 'bass', k: .13, notes: [[0, B.c[0], 1.4, 1], [2, B.c[0] + 7, .8, .7]] }, { voice: 'brush', k: .06, notes: [[1, 60, .2, 1], [2, 60, .2, .8]] }); if (h > .75) P.push({ voice: 'mallet', k: .10, pan: .25, notes: arp.map(([b, e]) => [b, B.c[e] + 12, .4, .8]) });
  return P; } });
// the piano's own four bars, a note at each press
export const TUNE_ = ['a4', 'c5', 'e5', 'a5', 'g5', 'e5', 'c5', 'd5', 'f5', 'a5', 'd5', 'c5', 'b4', 'd5', 'g#5', 'e5'].map(midi);

const rnd = (a, b) => a + (b - a) * chance();
teach('doors', {
  dooropen: (S, C) => { const c = C(.32, 4); S.hiss(c, 0, .03, .7, { f: 1900, q: 1.2 }); S.tone(c, 210, 0, .05, .5, { to: 120, type: 'triangle' }); let t = .06; for (let i = 0; i < 5; i++) { S.tone(c, rnd(240, 330), t, .07, .13, { to: rnd(300, 420), type: 'sawtooth', lp: 1000, a: .02 }); t += rnd(.05, .08); } S.hiss(c, .05, .4, .10, { f: 500, q: .6, a: .12 }); },
  doorshut: (S, C) => { const c = C(.36, 5); S.hiss(c, 0, .28, .10, { f: 480, q: .6, a: .1 }); S.tone(c, 150, .26, .12, .9, { to: 70 }); S.hiss(c, .26, .06, .55, { f: 900, q: .8 }); S.tone(c, 1500, .33, .02, .22, { type: 'square', lp: 2600 }); S.hiss(c, .33, .02, .4, { f: 3200, q: 2 }); },
  latch: (S, C) => { const c = C(.3, 5); S.hiss(c, 0, .015, .8, { f: 3400, q: 2 }); S.tone(c, 1250, .004, .05, .5, { to: 900 }); S.tone(c, 2430, .06, .35, .28, { a: .002 }); S.tone(c, 1620, .06, .5, .22, { a: .002 }); },
  roll1: (S, C) => { const c = C(.22, 3); for (let i = 0; i < 6; i++) S.hiss(c, i * .045, .06, .5 - i * .06, { f: rnd(260, 520), q: 1.4, a: .012 }); S.tone(c, 130, 0, .22, .3, { to: 90 }); },
  ratchet: (S, C) => { const c = C(.3, 6); for (let i = 0; i < 9; i++) { const t = i * .115 + rnd(0, .012); S.hiss(c, t, .018, .8, { f: 2600, q: 2.2 }); S.tone(c, 700 + 25 * i, t, .03, .35, { to: 420, type: 'square', lp: 1800 }); } S.tone(c, 180, 1.06, .2, .8, { to: 95 }); },
  crockery: (S, C) => { const c = C(.3, 8); for (let i = 0; i < 16; i++) { const t = rnd(0, 1.5), f = rnd(1500, 3900); S.tone(c, f, t, rnd(.05, .2), rnd(.12, .4), { a: .001 }); S.tone(c, f * 1.52, t, .06, .12, { a: .001 }); } S.hiss(c, .1, 1.1, .12, { f: 420, q: .7, a: .3 }); },
  chain: (S, C) => { const c = C(.3, 6); for (let i = 0; i < 12; i++) { const t = i * .10 + rnd(0, .03); S.tone(c, rnd(1900, 3300), t, .04, .25, { a: .001 }); S.hiss(c, t, .02, .3, { f: 4200, q: 1.4 }); } S.tone(c, 96, .1, 1.3, .3, { to: 130, a: .4 }); },
  mote: (S, C, o) => { const c = C(.3, 6), f = o.f || 523; S.tone(c, f, 0, 1.1, .8, { a: .003 }); S.tone(c, f * 2.76, 0, .35, .16, { a: .002 }); S.tone(c, f * 2, 0, .7, .2, { a: .003 }); },
  toss: (S, C) => { const c = C(.25, 3); S.hiss(c, 0, .22, .7, { f: 700, to: 1500, q: .9, a: .06 }); }, paper: (S, C) => { const c = C(.25, 3); for (let i = 0; i < 6; i++) S.hiss(c, rnd(0, .35), .05, .5, { f: rnd(2600, 5200), q: 1.1, a: .006 }); },
  scrape: (S, C) => { const c = C(.34, 7); for (let i = 0; i < 26; i++) S.hiss(c, .45 + i * .08, .1, rnd(.25, .5), { f: rnd(180, 420), q: 1.6, a: .03 }); S.tone(c, 74, .45, 2.1, .5, { to: 82, type: 'sawtooth', lp: 260, a: .2 }); },
  shrink: (S, C) => { const c = C(.3, 5); S.tone(c, 330, 0, .5, .5, { to: 1320, a: .02 }); S.tone(c, 495, .05, .5, .3, { to: 1980, a: .02 }); S.hiss(c, 0, .5, .12, { f: 1200, to: 4200, q: 1, a: .1 }); }, growl: (S, C) => { const c = C(.3, 5); S.tone(c, 1320, 0, .55, .4, { to: 330, a: .02 }); S.tone(c, 1980, .03, .5, .22, { to: 495, a: .02 }); S.hiss(c, 0, .5, .14, { f: 3600, to: 700, q: 1, a: .06 }); },
  sizzle: (S, C) => { const c = C(.3, 4); for (let i = 0; i < 14; i++) S.hiss(c, rnd(0, 1.2), .07, rnd(.2, .5), { f: rnd(2200, 5200), q: 1.2, a: .01 }); S.hiss(c, 0, 1.4, .22, { f: 3600, q: .5, a: .3 }); },
  key: (S, C, o) => { const c = C(.34, 7), f = o.f || 440; S.tone(c, f, 0, 1.6, .7, { a: .003, type: 'triangle', lp: 2400 }); S.tone(c, f * 2.003, 0, .9, .25, { a: .002 }); S.tone(c, f * 3.01, 0, .4, .10, { a: .002 }); S.hiss(c, 0, .02, .25, { f: 1400, q: 1 }); }
});
Object.assign(LOUD, { dooropen: -27, doorshut: -25, latch: -23, roll1: -29, ratchet: -25, crockery: -25, chain: -26, mote: -25, toss: -28, paper: -29, scrape: -25, shrink: -24, growl: -24, sizzle: -27, key: -23 });
