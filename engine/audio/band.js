// The players: every instrument of every world, made in the forge note by note as a tune asks for it, then kept. A note is one player and one fader.
// Each voice: { step: a made note for every so many half tones, sec, make(f, r) => { x, a, b, f } }. a and b: where a held note goes round (seconds). rel: how fast it lets go.
// Low notes carry their first overtones on purpose: a phone cannot play 80 Hz, but the ear hears the note from what lies above it.
import { Take, turn, read, wave, noise, filter, chance, level, SOFT, RATE, dbk } from './forge.js';
const { exp, max, min, abs, PI, round, floor, ceil, sqrt, sin } = Math, rnd = (a, b) => a + (b - a) * chance(), TAU = 2 * PI;
// ---- how things are built
// a few numbers past the end of a turn are its beginning again: a browser that looks one ahead then finds what it should
const GUARD = 8;
// a held note: several wave turns a little apart, that all come back to where they began after `lap` seconds, so that the note can go on for ever
function held(f, r, { lap = 1.6, lead = .28, a, vo = [[1, 1]], vib, attack = .05, breath, bloom, scoop = 0, top }) {
  const L = round(lap * r), n0 = round(lead * r), n = n0 + L, x = new Float32Array(n + GUARD), m0 = round(f * L / r), F = m0 * r / L, t = turn(F, r, a, top), t2 = bloom && turn(F, r, bloom, top), nv = vib ? max(1, round(vib[0] * L / r)) : 0;
  for (const [de, g] of vo) { const m = round(f * de * L / r), p0 = chance(), w = m / L, vp = chance(); let bend = 0; for (let i = 0; i < n; i++) { const j = i - n0, vv = vib ? vib[1] * (F * de / nv * lap) / TAU * wave(nv * j / L + (vib[2] ? vp : 0)) * min(1, i / n0) : 0; if (scoop && i < n0) bend -= w * scoop * (1 - i / n0) ** 3; const p = p0 + (((j % L) + L) % L) * w + (j < 0 ? floor(j / L) * m : 0) + bend + vv; let v = read(t, p); if (t2) { const k = min(1, i / n0); v = read(t2, p) * (1 - k) + v * k; } x[i] += v * g; } }
  if (breath) { const [k, bf, q] = breath, X = round(.15 * r), y = new Float32Array(L + X), s = noise('white'), at = floor(chance() * 9e4); for (let i = 0; i < L + X; i++) y[i] = s[(at + i) & 131071]; filter(y, r, 'band', bf, q); for (let i = 0; i < X; i++) { const w = i / X; y[i] = y[i] * sqrt(w) + y[L + i] * sqrt(1 - w); } for (let i = 0; i < n; i++) x[i] += y[(i - n0 + L * 4) % L] * k * (i < n0 ? 1 + 1.4 * (1 - i / n0) : 1); }
  const na = attack * r; for (let i = 0; i < na; i++) x[i] *= .5 - .5 * Math.cos(PI * i / na); for (let i = 0; i < GUARD; i++) x[n + i] = x[n0 + i]; return { x, a: n0 / r, b: n / r, f: F };
}
// a string that is plucked or struck: overtones that die at their own pace. at: where along it, bright: how the overtones fall, die: seconds for the lowest
function string(f, r, { sec, at = .18, bright = 1, die, damp = 1, stiff = .00012, wide = .7, click, body = [], cap = 26 }) {
  const t = new Take(r, .05), P = [], N = min(cap, floor(r * .42 / f)); for (let n = 1; n <= N; n++) { const hz = n * f * sqrt(1 + stiff * n * n), g = abs(sin(PI * n * at)) / n ** bright, d = die / (1 + damp * (n - 1) * .22 * sqrt(f / 220)); P.push([hz, g, min(sec, d)]); if (wide && n < 9) P.push([hz * (1 + .00035 * wide * (n % 2 ? 1 : -1)), g * .5, min(sec, d * .8)]); } t.ring(0, P, 1, .0012); if (click) t.hiss(0, click[1], click[0], { f: click[2], q: .9, a: .001 }); for (const [hz, g, s] of body) t.ring(0, [[hz, g, s]]); return { x: t.done(.02), f };
}
const bars = (f, r, parts, o = {}) => { const t = new Take(r, .05); t.ring(0, parts.map(([m, g, s]) => [f * m, g, s]), 1, o.soft || .001); if (o.tick) t.hiss(0, o.tick[1], o.tick[0], { f: o.tick[2], q: 1.2, a: .001 }); const x = t.done(.02); if (o.beat) for (let i = 0; i < x.length; i++) x[i] *= 1 - o.beat[1] + o.beat[1] * wave(i / r * o.beat[0] + .25); return { x, f }; };
// how strong an overtone at hz is behind an open mouth or a wooden body: [[hz, width, how much], ...]
const formant = (hz, F) => { let s = .02; for (const [c, w, g] of F) s += g / (1 + ((hz - c) / w) ** 2); return s; };
// low notes need company above 300 Hz
const low = (f, a) => (n, hz) => a(n, hz) * (hz < 300 ? 1 : 1 + .5 * max(0, 1 - f / 130));
export const BAND = {
  // ---- keys and strings
  felt: { step: 3, die: 1, make: (f, r) => string(f, r, { sec: 3.2, at: .12, bright: 1.55, die: min(3.4, 1.0 + 360 / f), damp: 1.5, stiff: .0003, click: [.10, .03, 420], body: [[92, .10, .10], [148, .06, .09]], cap: 16 }) },
  piano: { step: 3, die: 1, make: (f, r) => string(f, r, { sec: 3, at: .12, bright: 1.15, die: min(3.2, 1.0 + 330 / f), damp: 1.2, stiff: .00035, click: [.12, .02, 900], cap: 22 }) },
  keys: { step: 4, die: 1, rel: .12, make: (f, r) => { const n = round(2.6 * r), x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / r, m = 1.5 * exp(-t * 3.2) + .45 * exp(-t * .8), k = .5 * exp(-t * 16), e = exp(-t * (1.1 + f / 900)) * min(1, i / (r * .003)); x[i] = (sin(TAU * f * t + m * sin(TAU * f * t)) + .10 * k * sin(TAU * f * 14 * t)) * e * (1 - .14 * sin(TAU * 4.6 * t)); } return { x, f }; } },
  nylon: { step: 3, die: 1, make: (f, r) => string(f, r, { sec: 2.4, at: .22, bright: 1.25, die: min(2.4, .8 + 200 / f), damp: 1.7, click: [.10, .012, 1500], body: [[104, .10, .12], [212, .07, .08]], cap: 20 }) },
  pluck: { step: 3, die: 1, make: (f, r) => string(f, r, { sec: 2.2, at: .16, bright: 1.05, die: min(2.2, .7 + 190 / f), damp: 1.5, click: [.12, .010, 2200], body: [[118, .08, .1]], cap: 22 }) },
  harp: { step: 3, die: 1, make: (f, r) => string(f, r, { sec: 3, at: .36, bright: 1.4, die: min(3, 1 + 300 / f), damp: 1.1, wide: 1, click: [.05, .010, 1300], cap: 18 }) },
  twang: { step: 3, die: 1, rate: RATE, make: (f, r) => { const s = string(f, r, { sec: 2.2, at: .085, bright: .78, die: min(2.3, .9 + 170 / f), damp: .8, wide: 1.3, click: [.12, .012, 3200], cap: 30 }), x = s.x, p = 1 / Math.tanh(1.5); let m = 0; for (const v of x) m = max(m, abs(v)); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] / m * 1.5) * p * (1 - .10 * sin(TAU * 5.1 * i / r)); filter(x, r, 'low', 4200, .8); return s; } },
  bass: { step: 3, die: 1, rel: .07, make: (f, r) => { const s = string(f, r, { sec: 1.9, at: .20, bright: .92, die: 1.7, damp: .85, stiff: .00006, wide: .4, click: [.10, .02, 700], body: [[96, .14, .12]], cap: 14 }); filter(s.x, r, 'low', 1500, .7); return s; } },
  // ---- struck wood, metal and glass
  mallet: { step: 4, die: 1, make: (f, r) => bars(f, r, [[1, .8, min(3, .9 + 420 / f)], [4, .16, .5], [10.1, .03, .1]], { beat: [5.2, .12], soft: .003, tick: [.03, .012, 900] }) },
  marimba: { step: 4, die: 1, make: (f, r) => bars(f, r, [[1, .8, min(1.3, .35 + 160 / f)], [3.93, .22, .16], [9.4, .05, .05], [2.01, .05 + (f < 200 ? .12 : 0), .4]], { soft: .0015, tick: [.14, .016, min(4000, f * 4)] }) },
  musicbox: { step: 4, die: 1, rate: RATE, make: (f, r) => bars(f, r, [[1, .6, 2.1], [1.003, .2, 1.7], [2.02, .16, 1], [5.41, .10, .25], [9.2, .03, .08]], { tick: [.10, .010, 5200] }) },
  bell: { step: 4, die: 1, make: (f, r) => bars(f, r, [[.5, .20, 3], [1, .5, 2.8], [1.19, .10, 1.9], [2, .20, 1.7], [2.74, .12, 1.1], [5.4, .05, .4]], { soft: .002 }) },
  glass: { step: 4, die: 1, rel: .5, make: (f, r) => bars(f, r, [[1, .7, 3], [1.0015, .3, 2.6], [2.76, .10, 1.2], [5.2, .025, .5]], { soft: .05, beat: [3.1, .06] }) },
  kalimba: { step: 4, die: 1, make: (f, r) => bars(f, r, [[1, .7, min(1.8, .6 + 260 / f)], [2, .10, .6], [6.27, .10, .16], [3, .05, .4]], { tick: [.16, .012, 1800] }) },
  // ---- blown, bowed and sung
  flute: { rel: .07, make: (f, r) => held(f, r, { a: n => [0, 1, .36, .14, .05, .02][n] || 0, bloom: n => [0, 1, .16, .04][n] || 0, vib: [5, .0035], attack: .06, breath: [.05, min(5000, f * 2.2), 1.2], lead: .3 }) },
  clarinet: { rel: .06, make: (f, r) => held(f, r, { a: (n, hz) => (n % 2 ? 1 / n ** 1.15 : .10 / n) * formant(hz, [[500, 700, .8], [1500, 700, .7]]), bloom: n => n === 1 ? .8 : n === 3 ? .12 : 0, vib: [4.6, .0016], attack: .045, breath: [.012, 2400, .8] }) },
  clay: { rel: .09, make: (f, r) => held(f, r, { a: n => [0, 1, .10, .05][n] || 0, vib: [4.4, .005], attack: .07, breath: [.08, min(4000, f * 1.5), 1.6], scoop: .014 }) },
  brass: { rel: .05, make: (f, r) => held(f, r, { a: (n, hz) => 1 / n ** .72 * formant(hz, [[900, 900, 1], [1900, 900, .5]]) * (hz > 4500 ? .3 : 1), bloom: n => 1 / n ** 2.2, vib: [5.2, .0025], attack: .03, lead: .20 }) },
  horn: { rel: .10, make: (f, r) => held(f, r, { a: (n, hz) => 1 / n ** 1.25 * formant(hz, [[420, 420, 1], [900, 500, .3]]), bloom: n => 1 / n ** 2.6, attack: .08, lead: .3 }) },
  sax: { rel: .07, make: (f, r) => held(f, r, { a: (n, hz) => 1 / n ** .85 * formant(hz, [[560, 330, 1], [1250, 420, .8], [2500, 700, .3]]), bloom: n => 1 / n ** 2, vib: [4.8, .005], attack: .045, breath: [.05, 2600, .7], scoop: .012 }) },
  tuba: { rel: .05, make: (f, r) => held(f, r, { a: low(f, (n, hz) => 1 / n ** 1.05 * formant(hz, [[230, 200, 1], [520, 300, .7]])), bloom: n => 1 / n ** 2, attack: .03, lead: .16, lap: 1.2 }) },
  reed: { rel: .06, make: (f, r) => held(f, r, { a: (n, hz) => (n % 2 ? 1 : .7) / n ** .85 * formant(hz, [[700, 700, 1], [1700, 900, .6], [3000, 900, .15]]), vo: [[1, .55], [1.0042, .45]], attack: .035, lead: .14, lap: 1.8 }) },
  accordion: { rel: .06, make: (f, r) => held(f, r, { a: (n, hz) => (n % 2 ? 1 : .75) / n ** .8 * formant(hz, [[650, 650, 1], [1500, 900, .7], [3000, 900, .15]]), vo: [[1, .5], [1.0055, .4], [2.002, .16]], attack: .04, lead: .16, lap: 1.8 }) },
  harmonica: { rel: .07, make: (f, r) => held(f, r, { a: (n, hz) => 1 / n ** .7 * formant(hz, [[900, 500, 1], [2000, 700, .7]]), bloom: n => 1 / n ** 1.8, vib: [5.6, .006], attack: .05, breath: [.03, 3000, .8], scoop: .02 }) },
  strings: { rel: .35, make: (f, r) => held(f, r, { a: (n, hz) => 1 / n ** 1.1 * formant(hz, [[450, 500, 1], [1200, 900, .5]]), vo: [[1, .3], [1.004, .25], [.9965, .25], [1.0015, .2]], vib: [5, .0022, 1], attack: .22, lead: .5, lap: 2.4 }) },
  pad: { rel: .5, make: (f, r) => held(f, r, { a: low(f, (n, hz) => 1 / n ** 1.5 * (hz > 1500 ? .3 : 1)), vo: [[1, .4], [1.005, .3], [.9955, .3]], attack: .45, lead: .7, lap: 2.8 }) },
  choir: { rel: .22, step: 3, make: (f, r) => held(f, r, { a: (n, hz) => 1 / n ** .75 * formant(hz, [[520, 130, 1], [900, 170, .5], [2500, 350, .12]]), vo: [[1, .3], [1.005, .26], [.9952, .26], [1.0022, .2]], vib: [5.1, .0045, 1], attack: .13, lead: .34, lap: 2.4, breath: [.012, 2600, .7] }) },
  hum: { rel: .2, step: 3, make: (f, r) => held(f, r, { a: (n, hz) => 1 / n ** 1.2 * formant(hz, [[300, 160, 1], [1000, 200, .12]]), vo: [[1, .4], [1.004, .3], [.996, .3]], vib: [4.8, .004, 1], attack: .14, lead: .34, lap: 2.4 }) },
  // a bent saw with a bow drawn over its back: nearly one pure note that leans into the next and shivers
  saw: { rel: .22, step: 3, make: (f, r) => held(f, r, { a: n => [0, 1, .10, .035, .012][n] || 0, bloom: n => n === 1 ? .3 : 0, vib: [5.6, .011, 1], attack: .13, lead: .4, lap: 1.8, breath: [.012, 3200, .8], scoop: .034 }) },
  // ---- drums. The note they are given does not matter, except for the toms
  kick: { one: 1, die: 1, make: (f, r) => ({ x: new Take(r).tone(130, 0, .22, .9, { to: 48, slide: .07, a: .002 }).tone(210, 0, .07, .35, { to: 120, a: .001 }).hiss(0, .012, .25, { f: 1800, q: .7, a: .001 }).done() }) },
  snare: { one: 1, die: 1, rate: RATE, make: (f, r) => ({ x: new Take(r).tone(195, 0, .10, .4, { to: 170, a: .001 }).tone(331, 0, .06, .2, { a: .001 }).hiss(0, .15, .5, { f: 2600, q: .4, a: .001 }).hiss(0, .03, .3, { f: 5200, q: .6, a: .001 }).done() }) },
  brush: { one: 1, die: 1, rate: RATE, make: (f, r) => ({ x: new Take(r).hiss(0, .19, .5, { f: 3400, to: 2600, q: .45, a: .028 }).hiss(.01, .05, .25, { f: 5600, q: .7, a: .006 }).tone(210, .01, .05, .06).done() }) },
  sweep: { one: 1, die: 1, rate: RATE, make: (f, r) => ({ x: new Take(r).hiss(0, .42, .5, { f: 2400, to: 4200, q: .6, a: .16 }).done() }) },
  hat: { one: 1, die: 1, rate: RATE, make: (f, r) => ({ x: new Take(r).hiss(0, .06, .5, { f: 7600, type: 'highpass', a: .001 }).ring(0, [[6120, .05, .05], [7830, .05, .04], [9240, .04, .05]]).done() }) },
  ride: { one: 1, die: 1, rate: RATE, make: (f, r) => ({ x: new Take(r).ring(0, [[3120, .05, .9], [4470, .06, .8], [5830, .06, .7], [7410, .05, .5], [9100, .03, .4]]).hiss(0, .30, .12, { f: 7000, q: .5, a: .001 }).done() }) },
  shaker: { one: 1, die: 1, rate: RATE, make: (f, r) => ({ x: new Take(r).hiss(0, .07, .5, { f: 5400, q: .8, a: .022 }).hiss(.05, .03, .2, { f: 6800, q: 1, a: .004 }).done() }) },
  seeds: { one: 1, die: 1, rate: RATE, make: (f, r) => { const t = new Take(r); t.scatter(16, 0, .07, w => t.hiss(w, .012, rnd(.2, .5), { f: rnd(3800, 6200), q: 3, a: .001 })); return { x: t.done() }; } },
  rim: { one: 1, die: 1, rate: RATE, make: (f, r) => ({ x: new Take(r).ring(0, [[810, .4, .05], [1720, .3, .04], [2650, .12, .025]]).hiss(0, .008, .3, { f: 3000, q: 1, a: .001 }).done() }) },
  bones: { one: 1, die: 1, rate: RATE, make: (f, r) => ({ x: new Take(r).ring(0, [[1180, .42, .045], [2240, .28, .03], [3510, .12, .018]]).ring(.034, [[1290, .30, .04], [2390, .20, .026]]).hiss(0, .006, .3, { f: 2600, q: 1, a: .001 }).done() }) },
  clap: { one: 1, die: 1, rate: RATE, make: (f, r) => { const t = new Take(r); for (const w of [0, .011, .021]) t.hiss(w, .02, .5, { f: 1400, q: 1, a: .001 }); t.hiss(.03, .12, .35, { f: 1500, q: .8, a: .001 }); return { x: t.done() }; } },
  tom: { step: 5, die: 1, make: (f, r) => ({ x: new Take(r).tone(f * 1.5, 0, .30, .8, { to: f, slide: .06, a: .002 }).tone(f * 2.4, 0, .10, .25, { a: .001 }).hiss(0, .03, .2, { f: 1100, q: .8, a: .001 }).done(), f }) },
  claydrum: { step: 5, die: 1, make: (f, r) => ({ x: new Take(r).tone(f * 1.7, 0, .30, .7, { to: f, slide: .05, a: .002 }).tone(f * 3.1, 0, .09, .25, { to: f * 2.7, a: .001 }).hiss(0, .025, .25, { f: 900, q: .8, a: .001 }).done(), f }) }
};
// voices are matched by ear weighting, so that the same k is the same loudness for all of them. Drums are measured over a shorter while
const TRIM = { bass: 1, tuba: 0, hat: -7, shaker: -7, seeds: -6, ride: -8, brush: -5, sweep: -7, rim: -5, bones: -5, kick: 0, snare: -3, musicbox: -1, pad: -2 };
const KEPT = new Map();
// the made note nearest to a wanted one: { x: numbers, r: their rate, f, a, b, ear: how long it can really be heard }. speed() says how fast to play it
const near = (V, midi) => V.one ? 60 : round(midi / (V.step || 4)) * (V.step || 4);
export const ready = (voice, midi) => KEPT.has(voice + near(BAND[voice] || BAND.felt, midi));
export function note(voice, midi) {
  const key = keyed(voice, midi); let q = KEPT.get(key); if (!q) KEPT.set(key, q = played(voice, midi)); q.used = STAMP.n; return q;
}
export const keyed = (voice, midi) => voice + near(BAND[voice] || BAND.felt, midi), given = (voice, midi, q) => { if (!ready(voice, midi)) KEPT.set(keyed(voice, midi), { ...q, used: STAMP.n }); }; // a note that was made on another thread
// one note, made from nothing
export function played(voice, midi) {
  const V = BAND[voice] || BAND.felt, root = near(V, midi), r = V.rate || SOFT, f = 440 * 2 ** ((root - 69) / 12), m = V.make(f, r); level(m.x, r, -20 + (TRIM[voice] || 0), { win: V.die ? (V.one ? .12 : .3) : 1, roof: -5 }); const q = { x: m.x, r, f: m.f || f, a: m.a, b: m.b, one: V.one, die: V.die, rel: V.rel ?? .16, voice }; if (V.die) { const n = round(.02 * r), B = []; for (let i = 0; i < m.x.length; i += n) { let s = 0; for (let j = i; j < min(m.x.length, i + n); j++) s += m.x[j] * m.x[j]; B.push(s); } let j = B.length - 1; const p = max(...B) * 6e-4; while (j > 0 && B[j] < p) j--; q.ear = (j + 1) * .02; } return q;
}
export const STAMP = { n: 0 }, speed = (q, midi) => q.one ? 1 : 440 * 2 ** ((midi - 69) / 12) / q.f;
// forget the notes of a world that was left two worlds ago
export const tidy = () => { STAMP.n++; for (const [k, q] of KEPT) if (q.used < STAMP.n - 1) KEPT.delete(k); };
void max; void ceil; void dbk; void TAU;
