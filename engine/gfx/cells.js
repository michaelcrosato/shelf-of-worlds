// Sorting the triangles of a big still shape by place, and making shorter lists of them for further off (still.js draws them). Plain numbers in, plain numbers out: cells-worker.js does
// this beside the page where the browser lets it.
const G0 = []; let TAB = new Int32Array(0);
const table = n => { let c = 64; while (c < n * 2) c <<= 1; if (TAB.length < c) TAB = new Int32Array(c); TAB.fill(-1, 0, c); return c - 1; };
const POOL = {}, take = (k, T, n) => { let a = POOL[k]; if (!a || a.length < n) a = POOL[k] = new T(n + (n >> 2)); return a; }, F32 = Float32Array, I32 = Int32Array; export const rest = () => { for (const k in POOL) delete POOL[k]; TAB = new Int32Array(0); };
// ---- the cells: halved along their longest side until few enough triangles are in each
function cut(P, I, cells) {
  const T = I.length / 3, X = take('XC', F32, T * 3); for (let t = 0, i = 0; t < T; t++, i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; for (let e = 0; e < 3; e++) X[i + e] = (P[a + e] + P[b + e] + P[c + e]) / 3; }
  const O = take('O', Uint32Array, T), B = take('OB', Uint32Array, T); for (let t = 0; t < T; t++) O[t] = t; const out = [], big = [cells?.[0] || 1e9, 60, cells?.[1] || 1e9], go = (a, b, deep) => {
    let x0 = 1 / 0, y0 = 1 / 0, z0 = 1 / 0, x1 = -1 / 0, y1 = -1 / 0, z1 = -1 / 0; for (let q = a; q < b; q++) { const i = O[q] * 3, x = X[i], y = X[i + 1], z = X[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, n = b - a, L = Math.max(w, h, d), e = L === w ? 0 : L === d ? 2 : 1; if (n < 500 || deep > 14 || L < 3 || n < 2200 && L < 16 && w <= big[0] && d <= big[2]) { out.push(a, b); return; }
    const m = e === 0 ? (x0 + x1) / 2 : e === 1 ? (y0 + y1) / 2 : (z0 + z1) / 2; let l = a, r = 0; for (let q = a; q < b; q++) { const t = O[q]; if (X[t * 3 + e] < m) O[l++] = t; else B[r++] = t; } for (let q = 0; q < r; q++) O[l + q] = B[q]; if (l === a || l === b) { out.push(a, b); return; } go(a, l, deep + 1); go(l, b, deep + 1); };
  go(0, T, 0); return [O, out];
}
// ---- the shorter lists. Corners at one place count as one, corners joined by triangles are one piece, and only corners of one piece are drawn together, so a flower never takes
// the colour of its pot. A thin long piece (a rail, a rope) stays as it was. In the middle of something smooth and flat far more is drawn together than at its edges.
// Gives for each size the three corners of every triangle and its area (0: gone). The working space is kept from one shape to the next, and let go when the world is open (rest)
// (the work is done in plain functions and the generator only stops between them: loops inside a generator are never made fast by the browser)
export function* coarser(P, N, ns, I, fine, C, cells) { const q = { C, held: null }; weld(P, N, ns, I, q); yield; join(q); yield; sizes(q); if (cells) rims(q, cells); yield; for (const c of fine) { closer(q, c); yield; lists(q, c); yield; } return [q.out, q.S, q.skins]; }
function weld(P, N, ns, I, s) {
  const n = P.length / 3, U = new Int32Array(P.buffer, P.byteOffset, P.length), id = take('id', I32, n), next = take('next', I32, n), at = take('at', I32, n), T = I.length / 3; next.fill(-1, 0, n); let u = 0;
  { const k = table(n); for (let i = 0, o = 0; i < n; i++, o += 3) { const x = U[o], y = U[o + 1], z = U[o + 2]; let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ h >>> 15) & k; for (; ;) { const j = TAB[h]; if (j < 0) { TAB[h] = i; at[u] = i; id[i] = u++; break; } const q = j * 3; if (U[q] === x && U[q + 1] === y && U[q + 2] === z) { id[i] = id[j]; next[i] = next[j]; next[j] = i; break; } h = h + 1 & k; } } } Object.assign(s, { P, I, N, ns, T, u, id, next, at, out: [], skins: [] });
}
function join(s) {
  const { P, I, T, u, id, at } = s;
  // from here on corners go by number: 0 to u. at: the first real corner of each, next: its twins
  const X = take('X', F32, u * 3), J = take('J', I32, T * 3), up = take('up', I32, u), S = take('S', F32, T); for (let i = 0, o = 0; i < u; i++, o += 3) { const q = at[i] * 3; X[o] = P[q]; X[o + 1] = P[q + 1]; X[o + 2] = P[q + 2]; up[i] = i; }
  const nx = take('nx', F32, u * 3).fill(0, 0, u * 3), rim = take('rim', F32, u * 3).fill(0, 0, u * 3), sum = take('sum', F32, u).fill(0, 0, u), soft = take('soft', Uint8Array, u).fill(0, 0, u); for (let i = 0, t = 0; t < T; i += 3, t++) {
    const p = J[i] = id[I[i]], q = J[i + 1] = id[I[i + 1]], r = J[i + 2] = id[I[i + 2]]; let e = p, f = q, h = r; while (up[e] !== e) e = up[e] = up[up[e]]; while (up[f] !== f) f = up[f] = up[up[f]]; if (e !== f) up[f] = e; while (up[h] !== h) h = up[h] = up[up[h]]; if (h !== e) up[h] = e;
    const a = p * 3, b = q * 3, c = r * 3, x = X[a], y = X[a + 1], z = X[a + 2], ux = X[b] - x, uy = X[b + 1] - y, uz = X[b + 2] - z, wx = X[c] - x, wy = X[c + 1] - y, wz = X[c + 2] - z, A = uy * wz - uz * wy, B = uz * wx - ux * wz, C = ux * wy - uy * wx, s = S[t] = Math.sqrt(A * A + B * B + C * C); nx[a] += A; nx[a + 1] += B; nx[a + 2] += C; nx[b] += A; nx[b + 1] += B; nx[b + 2] += C; nx[c] += A; nx[c + 1] += B; nx[c + 2] += C; sum[p] += s; sum[q] += s; sum[r] += s;
    rim[a] += wx - ux; rim[a + 1] += wy - uy; rim[a + 2] += wz - uz; rim[b] -= wx; rim[b + 1] -= wy; rim[b + 2] -= wz; rim[c] += ux; rim[c + 1] += uy; rim[c + 2] += uz; } Object.assign(s, { X, J, up, S, nx, rim, sum, soft });
}
function sizes(s) {
  const { X, J, up, S, nx, rim, sum, soft, u, T } = s;
  const part = up, lo = take('lo', F32, u * 3).fill(1e9, 0, u * 3), hi = take('hi', F32, u * 3).fill(-1e9, 0, u * 3), long = take('long', F32, u).fill(0, 0, u), full = take('full', F32, u).fill(0, 0, u); let any = 0;
  for (let i = 0, o = 0; i < u; i++, o += 3) { let p = i; while (up[p] !== p) p = up[p] = up[up[p]]; part[i] = p; const a = p * 3; for (let e = 0; e < 3; e++) { const v = X[o + e]; if (v < lo[a + e]) lo[a + e] = v; if (v > hi[a + e]) hi[a + e] = v; } const l = Math.sqrt(nx[o] ** 2 + nx[o + 1] ** 2 + nx[o + 2] ** 2); if (l > 0 && l > sum[i] * .93 && Math.abs(rim[o]) + Math.abs(rim[o + 1]) + Math.abs(rim[o + 2]) < .001) { soft[i] = 1; any++; nx[o] /= l; nx[o + 1] /= l; nx[o + 2] /= l; } }
  for (let i = 0; i < u; i++) if (part[i] === i) { const a = i * 3; long[i] = Math.sqrt((hi[a] - lo[a]) ** 2 + (hi[a + 1] - lo[a + 1]) ** 2 + (hi[a + 2] - lo[a + 2]) ** 2); } for (let t = 0; t < T; t++) full[part[J[t * 3]]] += S[t]; const A = take('A', I32, u), to = take('to', I32, u); for (let i = 0; i < u; i++) A[i] = to[i] = i; Object.assign(s, { part, long, full, any, A, m: u, to, L0: null, S0: S, live: null, alive: T }); s.rim = s.sum = null;
}
// rims: corners where two cells meet stay where they are in every list, so that a near cell and a far one still meet without a crack (for the ground)
function rims(s, [O, C]) { const { J, u } = s, of = take('of', I32, u).fill(-1, 0, u), held = s.held = take('held', Uint8Array, u).fill(0, 0, u); for (let c = 0; c < C.length / 2; c++) for (let q = C[c * 2]; q < C[c * 2 + 1]; q++) for (let e = 0; e < 3; e++) { const i = J[O[q] * 3 + e]; if (of[i] < 0) of[i] = c; else if (of[i] !== c) held[i] = 1; } }
// corners of list A (m of them) into boxes of one size: each gets the number of its box in G, the first corner in each box in H. How many boxes
// (the two faces of a thin wall look opposite ways and stay apart, or its outside would be lit like its inside)
function boxes(s, A, m, size) { const { X, part, u, nx } = s, G = take('G', I32, u), H = take('H', I32, u), k = table(m), f = 1 / size; let c = 0; for (let q = 0; q < m; q++) { const i = A[q], o = i * 3, x = Math.floor(X[o] * f), y = Math.floor(X[o + 1] * f), z = Math.floor(X[o + 2] * f), p = part[i]; let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(p, 1540483477); h = (h ^ h >>> 13) & k; for (; ;) { const j = TAB[h]; if (j < 0) { TAB[h] = i; H[c] = i; G[i] = c++; break; } const w = j * 3; if (part[j] === p && Math.floor(X[w] * f) === x && Math.floor(X[w + 1] * f) === y && Math.floor(X[w + 2] * f) === z) { const a = nx[o], b = nx[o + 1], c = nx[o + 2], d = nx[w], e = nx[w + 1], g = nx[w + 2], q = a * d + b * e + c * g; if (q > 0 || q * q <= .06 * (a * a + b * b + c * c) * (d * d + e * e + g * g)) { G[i] = G[j]; break; } } h = h + 1 & k; } } return c; }
function closer(s, c) {
  const { X, nx, soft, any, u, A, to, C, at } = s, G = take('G', I32, u), H = take('H', I32, u), now = take('now', I32, u); let m = s.m; for (let q = 0; q < m; q++) now[A[q]] = s.held?.[A[q]] ? A[q] : -1;
    if (any > 60 && c > .2) { let B = take('B', I32, u), b = 0; for (let q = 0; q < m; q++) if (soft[A[q]] && now[A[q]] < 0) B[b++] = A[q]; for (let size = c * 16; size > c * 1.5 && b > 8; size /= 2) { // flat stretches, the largest first
        const w = boxes(s, B, b, size), acc = take('acc', F32, w * 6), hue = take('hue', F32, w * 3), num = take('num', I32, w), bad = take('bad', F32, w), best = take('best', F32, w), pick = take('pick', I32, w); acc.fill(0, 0, w * 6); hue.fill(0, 0, w * 3); num.fill(0, 0, w); bad.fill(0, 0, w); best.fill(1e9, 0, w); for (let q = 0; q < b; q++) { const i = B[q], o = i * 3, a = G[i] * 6; num[G[i]]++; acc[a] += X[o]; acc[a + 1] += X[o + 1]; acc[a + 2] += X[o + 2]; acc[a + 3] += nx[o]; acc[a + 4] += nx[o + 1]; acc[a + 5] += nx[o + 2]; if (C) { const h = G[i] * 3, v = at[i] * 4; hue[h] += C[v]; hue[h + 1] += C[v + 1]; hue[h + 2] += C[v + 2]; } }
        for (let j = 0, a = 0; j < w; j++, a += 6) { const k = num[j], l = Math.sqrt(acc[a + 3] ** 2 + acc[a + 4] ** 2 + acc[a + 5] ** 2); if (k < 2 || l < k * .99) { bad[j] = 1e9; continue; } acc[a] /= k; acc[a + 1] /= k; acc[a + 2] /= k; acc[a + 3] /= l; acc[a + 4] /= l; acc[a + 5] /= l; }
        for (let q = 0; q < b; q++) { const i = B[q], o = i * 3, j = G[i], a = j * 6; if (bad[j] > c) continue; const x = X[o] - acc[a], y = X[o + 1] - acc[a + 1], z = X[o + 2] - acc[a + 2], d = Math.abs(x * acc[a + 3] + y * acc[a + 4] + z * acc[a + 5]), k = x * x + y * y + z * z; if (d > bad[j]) bad[j] = d; if (C) { const h = j * 3, v = at[i] * 4, n = num[j]; if (Math.abs(C[v] - hue[h] / n) + Math.abs(C[v + 1] - hue[h + 1] / n) + Math.abs(C[v + 2] - hue[h + 2] / n) > 42) bad[j] = 1e9; } if (k < best[j]) { best[j] = k; pick[j] = i; } }
        let k = 0; for (let q = 0; q < b; q++) { const i = B[q], j = G[i]; if (bad[j] < c * .6) now[i] = pick[j]; else B[k++] = i; } b = k; } }
    { const B = take('B', I32, u); let b = 0; for (let q = 0; q < m; q++) if (now[A[q]] < 0) B[b++] = A[q]; boxes(s, B, b, c); for (let q = 0; q < b; q++) now[B[q]] = H[G[B[q]]]; } let k = 0; for (let q = 0; q < m; q++) { const i = A[q]; if (now[i] === i) A[k++] = i; } s.m = k; for (let i = 0; i < u; i++) to[i] = now[to[i]];
}
function lists(s, c) {
  const { X, J, I, N, ns, T, u, at, next, part, long, full, to, L0, S0, live } = s, left = take('left', F32, u).fill(0, 0, u), L = take('L' + s.out.length, I32, T * 3), Sk = take('Z' + s.out.length, F32, T).fill(0, 0, T); let alive = s.alive;
    // what is left of each piece decides whether it may be drawn that way
    for (let q = 0; q < alive; q++) { const t = live ? live[q] : q, i = t * 3, a = to[J[i]], b = to[J[i + 1]], d = to[J[i + 2]]; if (a === b || b === d || d === a) continue; const o = a * 3, e = b * 3, f = d * 3, x = X[o], y = X[o + 1], z = X[o + 2], ux = X[e] - x, uy = X[e + 1] - y, uz = X[e + 2] - z, wx = X[f] - x, wy = X[f + 1] - y, wz = X[f + 2] - z, p = uy * wz - uz * wy, r = uz * wx - ux * wz, v = ux * wy - uy * wx; Sk[t] = Math.sqrt(p * p + r * r + v * v);
      // what now faces another way than it did counts as lost
      const oa = J[i] * 3, ob = J[i + 1] * 3, oc = J[i + 2] * 3, x1 = X[oa], y1 = X[oa + 1], z1 = X[oa + 2], a1 = X[ob] - x1, a2 = X[ob + 1] - y1, a3 = X[ob + 2] - z1, b1 = X[oc] - x1, b2 = X[oc + 1] - y1, b3 = X[oc + 2] - z1, n1 = a2 * b3 - a3 * b2, n2 = a3 * b1 - a1 * b3, n3 = a1 * b2 - a2 * b1; left[part[a]] += (p * n1 + r * n2 + v * n3) / (Math.sqrt(n1 * n1 + n2 * n2 + n3 * n3) || 1); }
    const F = L0 || I; let w = 0; const more = live || take('live', I32, T); for (let q = 0; q < alive; q++) { const t = live ? live[q] : q, i = t * 3, p = part[J[i]], big = long[p]; let gone = big < c * 1.3; if (!gone && left[p] < full[p] * .74 && big > c * 2.2) { L[i] = F[i]; L[i + 1] = F[i + 1]; L[i + 2] = F[i + 2]; Sk[t] = S0[t]; more[w++] = t; continue; } if (gone || !(Sk[t] > 0)) { Sk[t] = 0; continue; }
      more[w++] = t; for (let e = 0; e < 3; e++) { const v = I[i + e]; let r = at[to[J[i + e]]], b = r; if (N && next[r] >= 0) { const a = v * ns, x = N[a], y = N[a + 1], z = N[a + 2]; let hi = -1e9; for (; r >= 0; r = next[r]) { const o = r * ns, d = N[o] * x + N[o + 1] * y + N[o + 2] * z; if (d > hi) { hi = d; b = r; } } } L[i + e] = b; } }
    s.live = more; s.alive = w; s.out.push(L); s.skins.push(Sk); s.L0 = L; s.S0 = Sk;
}
// the index of a shape, sorted by cell, with a shorter list for each size after it. The table says where each cell's part starts, how long it is and the box it fills
export function* sorted({ P, N, ns, I, C }, o = {}) {
  const q = { P, I }; [q.O, q.C] = cut(P, I, o.cells); yield; q.fine = I.length > 900 ? o.fine || G0 : G0; if (q.fine.length) [q.lists, q.S, q.skins] = yield* coarser(P, N, ns, I, q.fine, C, o.rims ? [q.O, q.C] : null); worth(q); if (q.fine.length) yield; const index = written(q); return { index, table: q.table };
}
function worth(Q) {
  const { I, O, C, S, skins, fine } = Q, T = I.length / 3, n = C.length / 2, K = fine.length + 1, box = new Float32Array(n * 6), at = new Int32Array(n * K), num = new Int32Array(n * K); let total = T * 3; const parts = []; // which cells have a shorter list worth having: a fifth fewer triangles, and nearly all of the skin still there
  for (let c = 0; c < n; c++) { const a = C[c * 2], b = C[c * 2 + 1]; let was = b - a; at[c * K] = a * 3; num[c * K] = was * 3; let skin = 0; if (S) for (let q = a; q < b; q++) skin += S[O[q]]; for (let k = 1; k < K; k++) { const L = skins[k - 1]; let m = 0, s = 0; for (let q = a; q < b; q++) { const v = L[O[q]]; if (v > 0) { m++; s += v; } } if (m > was * .8 || s < skin * .84) { at[c * K + k] = -1; continue; } num[c * K + k] = m * 3; was = m; } }
  // neighbours lie side by side in each list, so that a whole far hillside can be asked for in one stretch
  for (let k = 1; k < K; k++) for (let c = 0; c < n; c++) { const o = c * K + k; if (at[o] < 0) { at[o] = at[o - 1]; num[o] = num[o - 1]; continue; } at[o] = total; total += num[o]; parts.push(c, k); } Object.assign(Q, { n, K, box, at, num, parts, total });
}
function written(Q) {
  const { P, I, O, C, lists, skins, fine, n, K, box, at, num, parts, total } = Q;
  const big = P.length / 3 > 65535, out = big ? new Uint32Array(total) : new Uint16Array(total); let w = 0; for (let c = 0; c < n; c++) { let x0 = 1 / 0, y0 = 1 / 0, z0 = 1 / 0, x1 = -1 / 0, y1 = -1 / 0, z1 = -1 / 0; for (let q = C[c * 2]; q < C[c * 2 + 1]; q++) { const i = O[q] * 3; for (let e = 0; e < 3; e++) { const v = out[w++] = I[i + e], x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } } box.set([x0, y0, z0, x1, y1, z1], c * 6); }
  for (let p = 0; p < parts.length; p += 2) { const c = parts[p], L = lists[parts[p + 1] - 1], Z = skins[parts[p + 1] - 1]; let e = at[c * K + parts[p + 1]]; for (let q = C[c * 2]; q < C[c * 2 + 1]; q++) { const i = O[q] * 3; if (!(Z[O[q]] > 0)) continue; out[e++] = L[i]; out[e++] = L[i + 1]; out[e++] = L[i + 2]; } }
  Q.table = { n, K, box, at, num, fine, whole: I.length, bytes: big ? 4 : 2 }; return out;
}
// the same shape with fewer triangles, once for each size, all behind each other in one list: { index, L: [[from, how many], ...] }; null when none is worth it. q: { P, N, ns, I, C } as above
export function thinned(q, fine) {
  const I = q.I, L = [[0, I.length]], all = [I]; let n = I.length, now = I; for (const c of fine) { const h = fewer(q, I, c); if (h && h.length < now.length * .8) { L.push([n, h.length]); all.push(h); n += h.length; now = h; } else L.push(L.at(-1)); } if (n === I.length) return null;
  const out = new I.constructor(n); let w = 0; for (const a of all) { out.set(a, w); w += a.length; } return { index: out, L };
}
// corners closer than size are drawn together
export function fewer(q, I, size) {
  const job = coarser(q.P, q.N, q.ns, I, [size], q.C); let r; while (!(r = job.next()).done); const [[L], S, [Z]] = r.value; let n = 0, a = 0, b = 0; for (let t = 0; t < I.length / 3; t++) { a += S[t]; if (Z[t] > 0) { n += 3; b += Z[t]; } } if (n > I.length * .72 || b < a * .8) return null;
  const out = new I.constructor(n); let w = 0; for (let i = 0; i < I.length; i++) if (Z[i / 3 | 0] > 0) out[w++] = L[i]; return out;
}
