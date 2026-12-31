// What the river sounds like: a shell that is blown and answered, wood on stone, a brush on canvas. And its music: the temple's tune let out into the open, wood and plucked strings under a slow
// song. In the drowned city nearly all of it stops.
import { teach } from '../../engine/audio/motor.js';
import { chance as random } from '../../engine/audio/forge.js';
import { LOUD, NEAR } from '../../engine/audio/hands.js';
const rnd = (a, b) => a + (b - a) * random();
teach('raft', {
  // a big shell: a breath, then a round note that opens and falls a little at its end
  conch: (S, C) => { const c = C(.34, 30); S.hiss(c, 0, .30, .5, { f: 700, to: 420, q: .8, a: .05, src: 'pink' }); for (const [m, k, lp] of [[1, 1, 700], [2, .45, 1100], [3.01, .22, 1500], [4.02, .08, 1900]]) S.tone(c, 165 * m,
    .06, 1.75, k, { to: 174.6 * m, type: 'triangle', lp, a: .22, hold: 1, r: .5, vib: [4.6, .008] }); },
  // the same, given back by the rock
  answer: (S, C) => { const c = C(.20, 60); for (const [m, k] of [[1, 1], [2, .28], [3, .07]]) S.tone(c, 174.6 * m, 0, 1.5, k, { to: 171 * m, type: 'triangle', lp: 620, a: .4, hold: 1, r: .7 }); },
  bonk: (S, C) => { const c = C(.42, 8); S.tone(c, rnd(118, 140), 0, .24, 1, { to: 74, a: .002 }); S.tone(c, rnd(310, 360), 0, .09, .5, { to: 210, type: 'triangle', a: .001 }); S.hiss(c, 0, .05, .7, { f: 1200, q: .7, a: .001 });
    for (let i = 0; i < 3; i++) S.tone(c, rnd(420, 700), .05 + i * .05, .05, .22, { to: 300, a: .001 }); },
  scrape: (S, C) => { const c = C(.26, 6); S.hiss(c, 0, .26, 1, { f: 620, to: 460, q: 1.1, a: .03, src: 'pink' }); S.hiss(c, 0, .22, .3, { f: 1900, q: 1.4, a: .03 });
    S.tone(c, 96, 0, .2, .5, { to: 82, a: .02, vib: [27, .10] }); },
  douse: (S, C) => { const c = C(.44, 10); S.hiss(c, 0, .8, 1, { f: 900, to: 340, q: .5, a: .01 }); S.hiss(c, .10, 1.1, .4, { f: 2600, to: 1500, q: .5, a: .06 }); S.tone(c, 92, 0, .28, .7, { to: 46 });
    for (let i = 0; i < 9; i++) S.tone(c, rnd(500, 1500), .35 + i * .07, .05, .16, { to: rnd(900, 2200), a: .002 }); },
  sweep: (S, C) => { const c = C(.20, 5); S.hiss(c, 0, .42, .8, { f: 420, to: 760, q: .8, a: .14, src: 'pink' }); S.tone(c, 180, .12, .12, .35, { to: 320, a: .02 }); },
  stroke2: (S, C) => { const c = C(.16, 3), n = 2 + (random() * 3 | 0); let t = 0; for (let i = 0; i < n; i++) { const l = rnd(.09, .2); S.hiss(c, t, l, .8, { f: rnd(2300, 3600), to: rnd(1700, 2600), q: 1.3, a: l * .4 });
    t += l + rnd(.04, .1); } },
  wheel: (S, C) => { const c = C(.40, 12); S.tone(c, 74, 0, .9, .8, { to: 98, type: 'sawtooth', lp: 420, a: .1, vib: [8, .07] }); S.hiss(c, 0, .9, .8, { f: 300, to: 420, q: .8, a: .1, src: 'brown' });
    for (let i = 0; i < 5; i++) S.hiss(c, .1 + i * .16, .03, .5, { f: 1500, q: 2, a: .001 }); },
  snuffle: (S, C) => { const c = C(.22, 5); for (let i = 0; i < 3; i++) S.hiss(c, i * .16, .09, .8, { f: 900, to: 600, q: 1.8, a: .02 }); S.tone(c, 310, .5, .22, .5, { to: 420, type: 'triangle', lp: 1200, a: .05 }); },
  gulp: (S, C) => { const c = C(.3, 6); S.tone(c, 210, 0, .18, 1, { to: 520, a: .01 }); S.tone(c, 160, .22, .14, .7, { to: 380, a: .01 }); }
});
Object.assign(LOUD, { conch: -20, answer: -26, bonk: -21, scrape: -26, douse: -20, sweep: -29, stroke2: -29, wheel: -22, snuffle: -26, gulp: -24 });
  Object.assign(NEAR, { conch: 30, answer: 60, bonk: 8, scrape: 6, douse: 10, wheel: 12 });

// ---- the music. Forty eight bars before it repeats; each part of the river has its own players
const N = [62, 64, 65, 67, 69, 72, 74, 76, 77, 79, 81], hz = m => m; void hz;
const CH = [[38, [57, 62, 65]], [36, [55, 60, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]], [45, [57, 60, 64]], [41, [57, 60, 65]], [36, [55, 60, 64]], [38, [57, 62, 65]]],
  SKY = [[41, [60, 65, 69]], [36, [55, 60, 64]], [43, [59, 62, 67]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]], [38, [57, 62, 65]], [38, [57, 62, 65]]];
// the slow song, two bars to a breath: [beat, step in the scale, length]
const SONG = [[[0, 4, 3], [3, 5, 1]], [[0, 6, 4]], [[0, 7, 2], [2, 6, 2]], [[0, 5, 3.6]], [[0, 4, 2], [2, 6, 2]], [[0, 8, 3], [3, 7, 1]], [[0, 6, 2], [2, 5, 2]], [[0, 4, 3.8]]],
  HIGH = [[[0, 8, 3], [3, 7, 1]], [[0, 7, 2], [2, 6, 2]], [[0, 9, 3], [3, 8, 1]], [[0, 7, 3.6]], [[0, 6, 2], [2, 8, 2]], [[0, 7, 2], [2, 5, 2]], [[0, 4, 2], [2, 3, 2]], [[0, 4, 3.8]]];
export const RIVERTUNE = W => ({ bpm: 72, beats: 4, bars: 48, make(bar) {
  const K = W.down, i = K?.part ?? 0, q = bar % 48, at = q % 8, sec = q >> 3, high = sec === 2 || sec === 5, [lo, ch] = (high ? SKY : CH)[at], S = (high ? HIGH : SONG)[at], P = [],
    V = (voice, k, notes, pan) => notes.length && P.push({ voice, k, notes, pan }), run = W.trial?.on ? 1 : Math.min(1, (W.raft?.speed || 0) / 5), night = K?.night > .5, home = W.ride?.st.done && i === 4;
  if (i === 3) { // the city: a bell now and then, one long note, and a pipe far off every fourth breath
    if (at % 2 === 0) V('pad', .035, [[0, [ch[0], ch[2]], 7.6]]); if (at % 4 === 1) V('bell', .055, [[1, ch[2] + 12, 3]]); if (at % 4 === 3) V('harp', .09, [[0, ch[0], 3], [1.5, ch[1], 3], [3, ch[2] + 12, 3]]);
      if (sec % 2 && at > 3) V('clay', .15, S.map(([b, n, l]) => [b, N[n], l])); return P; }
  if (i === 2) { // white water: skins and wood, and the song only in pieces
    V('claydrum', .20, [[0, 38, 1], [.75, 50, .5, .5], [1.5, 45, 1, .8], [2, 38, 1, .9], [2.75, 50, .5, .5], [3.5, 43, 1, .9]]); V('seeds', .11, [0, 1, 2, 3].flatMap(b => [[b, 60, .2, .6], [b + .5, 60, .2, 1]]));
      V('bass', .18, [[0, lo, .9], [1.5, lo, .6, .8], [2.5, lo + 7, .9, .9]]); V('marimba', .19, [0, 1, 2, 1, 2, 0, 2, 1].map((n, j) => [j * .5, ch[n] + (j % 4 === 2 ? 12 : 0), .5, j % 2 ? .75 : 1]));
      V('pluck', .12, [2, 1, 0, 2].map((n, j) => [j + .25, ch[n] + 12, .6])); if (at > 3 || run < .4) V('clay', .22, S.map(([b, n, l]) => [b, N[n], l * .8])); return P; }
  V('nylon', .17, [0, 1, 2, 1, 2, 1].map((n, j) => [j * .66 + (j > 2 ? .02 : 0), j ? ch[n] : lo + 12, 1.4, j ? .75 : 1]).filter((_, j) => (at + j) % 5 !== 4)); V('bass', .13, [[0, lo, 2.6], [3, lo + (at % 2 ? 7 : 0), .9, .7]]);
    if (at % 2 === 0) V('pad', .045, [[0, ch, 7.8]]);
  if (i === 1) { V('hum', .09, [[0, ch[at % 3], 3.8]]); if (at % 2) V('kalimba', .13, [[1, ch[2] + 12, 1], [2.5, ch[1] + 12, 1]]);
    } else V('marimba', .11, [2, 0, 1, 2].map((n, j) => [j + .5, ch[n], .8, j % 2 ? .7 : 1]).filter((_, j) => (bar * 3 + j) % 4 < 2 + run * 2));
  if (i === 0 && run > .2) V('claydrum', .10, [[0, 38, 1], [2.5, 45, 1, .6]]); if (i === 4 && !night) { V('claydrum', home ? .16 : .09, [[0, 38, 1], [1.5, 45, 1, .6], [2.5, 38, 1, .8], ...(home ? [[3.5, 50, .5, .7]] : [])]);
    if (home) { V('seeds', .10, [0, 1, 2, 3].flatMap(b => [[b, 60, .2, .5], [b + .5, 60, .2]])); V('accordion', .07, [[0, ch, 3.6]]); } }
  // the song goes round between a pipe, a flute and, at the mouth, everybody
  if (sec !== 0 || at > 3) V(high ? 'flute' : 'clay', high ? .20 : .24, S.map(([b, n, l]) => [b, N[n] + (i === 1 ? -12 : 0), l])); if (i === 4 || sec > 3) V('strings', .08, S.map(([b, n, l]) => [b, N[Math.max(0, n - 2)], l]));
    if (home && sec % 2) V('hum', .11, S.map(([b, n, l]) => [b, N[n] - 12, l])); return P; } });
