// The forge: a sound is worked out here once, as plain numbers, and after that only played back. That is cheap on a phone (one player and one fader for each
// sound, however rich it is), it is the same in every browser and in the tests, and it can be measured: whatever leaves the forge is brought to the loudness it is meant to have.
const { sin, cos, tan, exp, max, min, abs, PI, round, floor, ceil, sqrt } = Math, TAU = PI * 2;
// chance of its own, so that a sound never changes the luck of the world it plays in
let seed = 20451; export const chance = () => { seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x297a2d39 | 0; return ((seed ^ seed >>> 12) >>> 0) / 4294967296; }, rnd = (a, b) => a + (b - a) * chance(), pick = L => L[floor(chance() * L.length)], reseed = n => { seed = n | 0; };
export const RATE = 32000, SOFT = 22050, dbk = d => 10 ** (d / 20);
// ---- three kinds of noise, made once and read from anywhere
const MASK = (1 << 17) - 1; let NOISE = null;
export function noise(kind) {
  if (!NOISE) { const N = MASK + 1, w = new Float32Array(N), p = new Float32Array(N), b = new Float32Array(N); let s = 9187, a0 = 0, a1 = 0, a2 = 0, l = 0; for (let i = -4000; i < N; i++) { s = Math.imul(s, 1664525) + 1013904223 | 0; const v = s / 2147483648; a0 = .99765 * a0 + v * .0990460; a1 = .96300 * a1 + v * .2965164; a2 = .57000 * a2 + v * 1.0526913; l = (l + .02 * v) / 1.02; if (i >= 0) { w[i] = v; p[i] = (a0 + a1 + a2 + v * .1848) * .16; b[i] = l * 3.5; } }
    for (const d of [p, b]) for (let i = 0; i < 3000; i++) { const k = i / 3000; d[N - 3000 + i] = d[N - 3000 + i] * (1 - k) + d[i] * k; } NOISE = { white: w, pink: p, brown: b }; }
  return NOISE[kind] || NOISE.white;
}
const SINE = new Float32Array(4097); for (let i = 0; i <= 4096; i++) SINE[i] = sin(TAU * i / 4096); export const wave = p => { p = (p - floor(p)) * 4096; const i = p | 0; return SINE[i] + (SINE[i + 1] - SINE[i]) * (p - i); };
// ---- a filter that can move while it works. kind: low, high, band, peak. f, f1: from, to; q: how narrow
export function filter(x, r, kind, f, q = .7, f1 = f, from = 0, to = x.length) {
  let a = 0, b = 0; const n = to - from, glide = f1 !== f ? (f1 / f) ** (32 / max(1, n)) : 1, k = 1 / q, top = r * .46; let g = 0, a1 = 0, a2 = 0, a3 = 0, c = min(f, top);
  for (let i = 0; i < n; i++) { if (!(i & 31) && (i === 0 || glide !== 1)) { g = tan(PI * min(c, top) / r); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; c *= glide; } const v0 = x[from + i], v3 = v0 - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; x[from + i] = kind === 'low' ? v2 : kind === 'band' ? v1 * k : kind === 'high' ? v0 - k * v1 - v2 : v0 + v1 * k; }
  return x;
}
const blep = (p, w) => p < w ? (p /= w, p + p - p * p - 1) : p > 1 - w ? (p = (p - 1) / w, p * p + p + p + 1) : 0;
const KIND = { lowpass: 'low', highpass: 'high', bandpass: 'band' };
// one turn of a wave with the overtones you ask for: a(n, hz) is how strong the nth is
export function turn(f, r, a, top = 9500) { const N = 2048, t = new Float32Array(N + 1), n1 = max(1, min(80, floor(min(top, r * .45) / f))); for (let n = 1; n <= n1; n++) { const k = a(n, n * f); if (abs(k) < 1e-4) continue; const ph = n * n * .37; for (let i = 0; i < N; i++) t[i] += k * SINE[(i * n * 2 + ph * 651 | 0) & 4095]; } t[N] = t[0]; return t; }
export const read = (t, p) => { p = (p - floor(p)) * 2048; const i = p | 0; return t[i] + (t[i + 1] - t[i]) * (p - i); };
// ---- how loud something is to an ear: the loudest stretch of it, weighted as broadcasters do. win: seconds
export function loudness(x, r, win = .15) {
  let f0 = 1681.97, Q = .7072, K = tan(PI * f0 / r), V = 1.5849, Vb = 1.2587, a0 = 1 + K / Q + K * K; const b0 = (V + Vb * K / Q + K * K) / a0, b1 = 2 * (K * K - V) / a0, b2 = (V - Vb * K / Q + K * K) / a0, a1 = 2 * (K * K - 1) / a0, a2 = (1 - K / Q + K * K) / a0; f0 = 38.135; Q = .5003; K = tan(PI * f0 / r); a0 = 1 + K / Q + K * K; const c1 = 2 * (K * K - 1) / a0, c2 = (1 - K / Q + K * K) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0, sum = 0, best = 0; const n = max(8, round(r * min(win, 30))), H = 64, blk = new Float64Array(ceil(x.length / H) + 1), m = max(1, round(n / H)); for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; const z = y - 2 * y1 + y2 - c1 * z1 - c2 * z2; x2 = x1; x1 = v; y2 = y1; y1 = y; z2 = z1; z1 = z; blk[i / H | 0] += z * z; }
  for (let i = 0; i < blk.length; i++) { sum += blk[i]; if (i >= m) sum -= blk[i - m]; if (sum > best) best = sum; } return -.691 + 10 * Math.log10(best * 2 / (m * H) + 1e-12);
}
export const top = x => { let p = 0; for (let i = 0; i < x.length; i++) { const v = abs(x[i]); if (v > p) p = v; } return p; };
// bring it to so many decibels. What would stick out over the ceiling is rounded off, softly, which also gives a knock some warmth; much more than that and the whole is turned down
export function level(x, r, db, { win = .15, roof = -8 } = {}) { let k = dbk(db - loudness(x, r, win)); const m = dbk(roof), over = top(x) * k / m; if (!Number.isFinite(k)) k = 0; if (over > 1.6) k *= 1.6 / over; if (over > .8) for (let i = 0; i < x.length; i++) x[i] = m * Math.tanh(x[i] * k / m); else for (let i = 0; i < x.length; i++) x[i] *= k; return x; }

// a phone plays nothing under 300 Hz. If a sound would be lost there, its deep part is bent until it throws overtones, and those are laid on top: the ear hears the deep note through them
export function company(x, r, loss = 5, win = .15) {
  const L = loudness(x, r, win), small = filter(x.slice(), r, 'high', 300, .71), P = loudness(small, r, win); if (P > L - loss) return x; const y = filter(x.slice(), r, 'low', 210, .7), m = 2.6 / (top(y) || 1); for (let i = 0; i < y.length; i++) { const v = Math.tanh(y[i] * m); y[i] = v * v * v + .7 * v * abs(v); }
  filter(y, r, 'high', 300, .71); filter(y, r, 'low', 1100, .7); const k = min(.8 * top(x) / (top(y) || 1), dbk(L - loss + 1 - loudness(y, r, win))); for (let i = 0; i < x.length; i++) x[i] += y[i] * k; return x;
}
// what is mostly hiss between 2.5 and 6 kHz tires the ear: take its edge off
export function gentle(x, r) { let a = 0, b = 0; const y = filter(x.slice(), r, 'high', 2500, .71); for (let i = 0; i < x.length; i++) { a += x[i] * x[i]; b += y[i] * y[i]; } return b > a * .42 ? filter(x, r, 'low', b > a * .7 ? 2700 : 3400, .62) : x; }

// ---- a take: an empty stretch of time to put sounds into. It grows as it needs to
export class Take {
  constructor(rate = RATE, sec = 0) { this.r = rate; this.d = new Float32Array(max(1024, ceil(sec * rate))); this.end = ceil(sec * rate); this.k = 1; }
  need(n) { if (n > this.end) this.end = n; if (n > this.d.length) { const d = new Float32Array(max(n, this.d.length * 2)); d.set(this.d); this.d = d; } }
  // a tone. o: type, to and slide (where it bends to, and how fast), a (attack), hold and r (organ like, with a release), lp, lpTo, q, vib [rate, depth]
  tone(f, t0, len, k, o = {}) {
    const r = this.r, i0 = round(max(0, t0) * r), n = ceil((len + .03) * r); this.need(i0 + n); const d = this.d, ty = o.type || 'sine', a = max(o.a ?? .005, .001), bend = o.to ? Math.log(o.to / f) / ((o.slide || len) * r) : 0, bn = o.to ? (o.slide || len) * r : 0, sus = o.hold ? max(a, len - (o.r || .08)) : a, dk = Math.log(.0004 / max(k * this.k, .0005)) / ((len - sus) * r || 1), na = a * r, ns = sus * r, nl = len * r, K = k * this.k, vb = o.vib; let ph = 0, hz = f, vp = 0, bnow = 1;
    let g = 0, a1 = 0, a2 = 0, a3 = 0, s1 = 0, s2 = 0, c = o.lp || 0; const kq = c ? 1 / (dbk(o.q || .7) * .7071) : 0, cg = c && o.lpTo ? (o.lpTo / o.lp) ** (32 / nl) : 1, bs = exp(bend * 32);
    for (let i = 0; i < n; i++) {
      if (!(i & 31)) { if (bend && i) bnow = i < bn ? bnow * bs : o.to / f; hz = f * bnow; if (vb) { hz *= 1 + vb[1] * wave(vp); vp += vb[0] * 32 / r; } if (c) { if (i === 0 || cg !== 1) { g = tan(PI * min(c, r * .45) / r); a1 = 1 / (1 + g * (g + kq)); a2 = g * a1; a3 = g * a2; } c *= cg; } }
      const w = hz / r; ph += w; if (ph >= 1) ph -= 1; let v; if (ty === 'sine') { const p = ph * 4096, q = p | 0; v = SINE[q] + (SINE[q + 1] - SINE[q]) * (p - q); } else if (ty === 'triangle') v = ph < .25 ? 4 * ph : ph < .75 ? 2 - 4 * ph : 4 * ph - 4;
      else v = ty === 'square' ? (ph < .5 ? 1 : -1) + blep(ph, w) - blep(ph < .5 ? ph + .5 : ph - .5, w) : 2 * ph - 1 - blep(ph, w); // corners rounded off, so that nothing folds back
      if (c) { const v3 = v - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; v = v2; } const e = i < na ? K * i / na : i < ns ? K : i < nl ? K * exp(dk * (i - ns)) : .0004 * max(0, 1 - (i - nl) / (n - nl)); d[i0 + i] += v * e; } return this;
  }
  // air. o: src (white, pink, brown), type, f, to, q, a
  hiss(t0, len, k, o = {}) {
    const r = this.r, i0 = round(max(0, t0) * r), n = ceil((len + .02) * r); this.need(i0 + n); const src = noise(o.src || 'white'), at = floor(chance() * MASK), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = src[(at + i) & MASK]; const f = o.f || 1000; filter(x, r, KIND[o.type || 'bandpass'], f, o.type && o.type !== 'bandpass' ? .7071 * dbk(o.q ?? .8) : max(.05, o.q ?? .8), o.to || f);
    const d = this.d, a = max(1, (o.a ?? .004) * r), nl = len * r, K = k * this.k, dk = Math.log(.0004 / max(K, .0005)) / max(1, nl - a); for (let i = 0; i < n; i++) d[i0 + i] += x[i] * (i < a ? K * i / a : i < nl ? K * exp(dk * (i - a)) : 0); return this;
  }
  // a struck thing: parts [[hz, how loud, seconds to die to a thousandth], ...]. Cheap, however many
  ring(t0, parts, k = 1, soft = .0008) {
    const r = this.r, i0 = round(t0 * r); for (const [f, g, s] of parts) { if (f > r * .46 || f < 12) continue; const n = ceil(min(s * 1.1, 9) * r); this.need(i0 + n); const d = this.d, q = exp(-6.9 / (s * r)), w = TAU * f / r, c = 2 * q * cos(w), q2 = q * q, na = max(1, soft * r); let y1 = 0, y2 = -sin(w) / q * g * k * this.k, y; for (let i = 0; i < n; i++) { y = c * y1 - q2 * y2; y2 = y1; y1 = y; d[i0 + i] += i < na ? y * i / na : y; } } return this;
  }
  // many small hits: f(i, take, when) does one
  scatter(n, t0, len, f, how = 1) { for (let i = 0; i < n; i++) f(t0 + len * chance() ** how, i / n); return this; }
  // push what is there against a soft wall: grit and overtones
  drive(k) { const d = this.d, m = 1 / Math.tanh(k); for (let i = 0; i < this.end; i++) d[i] = Math.tanh(d[i] * k) * m; return this; }
  // everything so far through a filter
  through(kind, f, q = .7, f1) { filter(this.d, this.r, kind, f, q, f1, 0, this.end); return this; }
  // the take as numbers: trimmed, its silence cut, its ends at nothing
  done(tail = .004) { let n = this.end; const d = this.d, p = top(d) * 6e-4; while (n > 64 && abs(d[n - 1]) < p) n--; const x = d.slice(0, min(this.end, n + 32)), m = min(x.length, ceil(tail * this.r)); for (let i = 0; i < m; i++) x[x.length - 1 - i] *= i / m; return x; }
}

// ---- a sound that goes round and round with no seam. sec: how long one turn is
export class Ring {
  constructor(sec, rate = SOFT) { this.r = rate; this.n = round(sec * rate); this.sec = this.n / rate; this.d = new Float32Array(this.n); }
  // slow changes that fit the turn: about hz a second, 0..1
  sway(hz, ph = chance()) { const m = max(1, round(hz * this.sec)); return i => .5 + .5 * wave(m * i / this.n + ph); }
  // a bed of filtered noise, with swells. sways: [[hz, depth], ...]
  bed(src, f, kind, q, k, ...sways) { const { n, r } = this, x = ceil(.35 * r), y = new Float32Array(n + x), s = noise(src), at = floor(chance() * MASK); for (let i = 0; i < n + x; i++) y[i] = s[(at + i) & MASK]; filter(y, r, kind, f, q); const S = sways.filter(Boolean).map(([hz, depth]) => [this.sway(hz), depth]); for (let i = 0; i < x; i++) { const w = i / x; y[i] = y[i] * sqrt(w) + y[n + i] * sqrt(1 - w); } this.along(S, y, k); return this; }
  // slow changes are looked up every 64 numbers and drawn straight between
  along(S, y, k) { const { n, d } = this, at = i => { let g = 1; for (const [f, a] of S) g *= 1 - a + a * 2 * f(i); return g; }; let g0 = at(0); for (let i = 0; i < n; i += 64) { const m = min(64, n - i), g1 = S.length ? at(i + m) : 1, s = (g1 - g0) / m; let g = g0; if (y) for (let j = i; j < i + m; j++) { d[j] += y[j] * k * g; g += s; } else for (let j = i; j < i + m; j++) { d[j] *= g; g += s; } g0 = g1; } }
  // a steady note made to fit the turn, with the overtones a(n). wob: [hz, depth of its loudness]
  hum(f, k, a = n => n === 1 ? 1 : 0, wob) { const { n } = this, m = round(f * this.sec), t = turn(f, this.r, a), w = wob && this.sway(wob[0]), d = this.d, st = m / n; let p = chance(), g = k; for (let i = 0; i < n; i++) { if (w && !(i & 31)) g = k * (1 - wob[1] + wob[1] * 2 * w(i)); const q = p * 2048, j = q | 0; d[i] += (t[j] + (t[j + 1] - t[j]) * (q - j)) * g; p += st; if (p >= 1) p -= 1; } return this; }
  // something small put down at a moment; what runs over the end comes round to the start
  put(t, x, k = 1) { const { n, d } = this; let i = round(t * this.r) % n; for (let j = 0; j < x.length; j++) { d[i] += x[j] * k; if (++i >= n) i = 0; } return this; }
  drops(count, make, k = [.4, 1]) { const L = []; for (let i = 0; i < count; i++) { if (i < 30) L.push(make(i)); this.put(chance() * this.sec, L[i < 30 ? i : chance() * 30 | 0], rnd(...k)); } return this; }
  // swell the whole thing with slow sways
  swell(...sways) { this.along(sways.map(([hz, a]) => [this.sway(hz), a])); return this; }
  // everything so far through a filter, run in with the end of the turn so that it still joins up
  through(kind, f, q = .7) { const m = Math.min(this.n, 6000), y = new Float32Array(this.n + m); y.set(this.d.subarray(this.n - m)); y.set(this.d, m); filter(y, this.r, kind, f, q); this.d.set(y.subarray(m)); return this; }
  done() { return this.d; }
}
// a short take as numbers, for drops, crackles and grains
export const bit = (rate, f) => { const t = new Take(rate); f(t); return t.done(.002); };
