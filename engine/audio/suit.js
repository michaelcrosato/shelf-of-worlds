// What you hear inside a space suit, where nothing outside makes a sound: breath, a heart that runs after you do, thumps that come up through the boots,
// a radio, a pack of cold gas on your back, and airlocks. Import this file and the names below work in W.sound like any other.
import { LOOPS, PLAYS } from './motor.js';
const { random } = Math, rnd = (a, b) => a + (b - a) * random();
Object.assign(LOOPS, {
  // tune: { rate: breaths a second, k: how deep }. In and out are two noises that take turns
  breath(c, out, nodes) { const mk = (f, q) => { const n = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); n.buffer = this.pink; n.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; a.gain.value = 0; n.connect(b).connect(a).connect(out); n.start(0, random() * 3); nodes.push(n);
    return [b, a]; }, A = mk(1500, 1.1), B = mk(760, .9); let ph = 0, last = c.currentTime;
    nodes.tune = v => { const t = c.currentTime, d = Math.min(.2, t - last); last = t; ph = (ph + d * v.rate) % 1; const i = ph < .40 ? Math.sin(ph / .40 * Math.PI) : 0, o = ph > .48 && ph < .95 ? Math.sin((ph - .48) / .47 * Math.PI) : 0; A[1].gain.setTargetAtTime(.34 * i * v.k, t, .05); B[1].gain.setTargetAtTime(.60 * o * v.k, t, .05); A[0].frequency.setTargetAtTime(1200 + 700 * i, t, .05); }; },
  // the fan and pump of the suit
  suit(c, out, nodes, src, osc) { osc('sine', 118, .16); osc('triangle', 236.5, .035, 500); src('pink', 900, 'bandpass', .7, .10, [.21, .25]); },
  jet(c, out, nodes, src) { src('white', 1150, 'bandpass', .7, .5, [17, .15]); src('brown', 190, 'lowpass', .5, .9); },
  // six electric motors, felt through the seat. tune: { v: 0..1, load: 0..1 }
  hubs(c, out, nodes, src, osc) { const a = osc('sawtooth', 60, .16, 420), b = osc('triangle', 121, .22, 900), d = src('brown', 160, 'lowpass', .5, .9); nodes.tune = v => { const t = c.currentTime; a.n.frequency.setTargetAtTime(42 + v.v * 150 + v.load * 14, t, .09);
    b.n.frequency.setTargetAtTime(84 + v.v * 302 + v.load * 30, t, .09); a.fl.frequency.setTargetAtTime(240 + v.load * 520 + v.v * 300, t, .1); d.a.gain.setTargetAtTime(.25 + v.v * 1.1, t, .1); }; },
  drill(c, out, nodes, src, osc) { const a = osc('sawtooth', 58, .34, 520), b = osc('square', 29, .16, 260), d = src('white', 1700, 'bandpass', 1.1, .12); nodes.tune = v => { const t = c.currentTime; a.n.frequency.setTargetAtTime(70 - 26 * v.press + 10 * v.heat, t, .08); b.n.frequency.setTargetAtTime(35 - 12 * v.press, t, .08);
    d.a.gain.setTargetAtTime(.04 + .5 * v.heat, t, .08); d.fl.frequency.setTargetAtTime(1300 + 1700 * v.heat, t, .1); }; },
  air(c, out, nodes, src, osc) { src('pink', 420, 'lowpass', .4, .5); osc('sine', 59, .10); osc('sine', 177.5, .025); }
});
Object.assign(PLAYS, {
  boot: (S, C, o) => { const c = C(.62 * (o.k ?? 1)), v = rnd(.88, 1.12); S.tone(c, 74 * v, 0, .11, 1, { to: 40 }); S.hiss(c, 0, .07, .30, { f: 260 * v, q: .7, src: 'brown' }); S.hiss(c, .02, .06, .10, { f: 1500, q: .8 }); },
  touchdown: (S, C) => { const c = C(.55); S.tone(c, 66, 0, .24, 1, { to: 31 }); S.hiss(c, 0, .16, .5, { f: 210, q: .6, src: 'brown' }); S.hiss(c, .05, .12, .12, { f: 1900, q: 2 }); },
  hatch: (S, C) => { const c = C(.62, 4); S.tone(c, 88, 0, .16, .8, { to: 52, type: 'triangle' }); S.hiss(c, 0, .05, .6, { f: 1300, q: 1.4 }); S.tone(c, 410, .02, .10, .16, { type: 'square', lp: 1300 }); }, slide: (S, C) => { const c = C(.22, 4); S.hiss(c, 0, .55, 1, { f: 500, to: 900, q: 1.4, a: .08 }); S.tone(c, 96, 0, .5, .35, { type: 'sawtooth', lp: 300, hold: 1, a: .06, r: .1 }); },
  cycle: (S, C) => { const c = C(.22, 5); S.hiss(c, 0, 1.7, 1, { f: 900, to: 4200, q: .5, a: .5 }); S.hiss(c, .1, 1.6, .5, { f: 300, to: 1100, q: .6, a: .7, src: 'pink' }); S.tone(c, 60, 0, 1.6, .25, { a: .4 }); }, vent: (S, C) => { const c = C(.30, 5); S.hiss(c, 0, 1.3, 1, { f: 4200, to: 500, q: .5, a: .04 }); S.hiss(c, .1, 1.3, .4, { f: 1200, to: 180, q: .6, src: 'pink', a: .1 }); },
  radio: (S, C) => { const c = C(.10); S.hiss(c, 0, .16, 1, { f: 2100, q: 1.2, a: .01 }); S.tone(c, 1180, .15, .07, .8, { type: 'square', lp: 2600 }); }, over: (S, C) => { const c = C(.08); S.tone(c, 2525, 0, .22, 1, { hold: 1, a: .006, r: .02 }); }, power: (S, C) => { const c = C(.24);
    S.tone(c, 55, 0, 1.9, .8, { to: 110, slide: 1.4, type: 'sawtooth', lp: 700, a: .2 }); [196, 294, 392, 587].forEach((f, i) => S.tone(c, f, .5 + i * .16, 1.8, .30, { a: .03 })); },
  servo: (S, C, o) => S.tone(C(.10), o.f || 220, 0, .13, 1, { to: (o.f || 220) * 1.12, type: 'sawtooth', lp: 900, hold: 1, a: .02, r: .04 }), snap: (S, C) => { const c = C(.34); S.hiss(c, 0, .02, 1, { f: 1900, q: 1.5 }); S.tone(c, 150, 0, .10, .9, { to: 70, type: 'triangle' }); S.tone(c, 880, .06, .22, .25);
    }, zap: (S, C) => { const c = C(.26); for (let i = 0; i < 5; i++) S.hiss(c, i * rnd(.03, .06), .03, rnd(.5, 1), { f: rnd(2400, 5200), q: 1.5 }); S.tone(c, 100, 0, .3, .5, { type: 'square', lp: 700 }); },
  crack: (S, C) => { const c = C(.40); for (let i = 0; i < 4; i++) S.hiss(c, i * rnd(.01, .04), .05, rnd(.5, 1), { f: rnd(700, 2600), q: 2 }); S.tone(c, 1900, .04, .5, .20); S.tone(c, 2790, .06, .4, .12); }, ding: (S, C) => { const c = C(.22, 6); S.tone(c, 1318, 0, 2.4, .9); S.tone(c, 1318 * 2.41, 0, 1.1, .28);
    S.tone(c, 1318 * 4.3, 0, .4, .10); }, boing: (S, C) => { const c = C(.20, 4), f = rnd(170, 230); S.tone(c, f, 0, .22, 1, { to: f * .6 }); S.tone(c, f * 2.1, 0, .06, .3); },
  chirp: (S, C) => { const c = C(.10, 4), f = rnd(900, 1400); for (let i = 0; i < 3; i++) S.tone(c, f * (1 + .25 * random()), i * .09, .07, 1, { to: f * rnd(.9, 1.5), type: 'triangle' }); }, water: (S, C) => { const c = C(.14, 3); S.hiss(c, 0, .9, 1, { f: 1700, to: 2300, q: .7, a: .1 }); for (let i = 0; i < 5; i++) S.tone(c, rnd(500, 1100), i * .16, .07, .3, { to: rnd(900, 1600) }); },
  tee: (S, C) => { const c = C(.36); S.tone(c, 210, 0, .10, 1, { to: 90, type: 'triangle' }); S.hiss(c, 0, .03, .7, { f: 2400, q: 1 }); }
});
