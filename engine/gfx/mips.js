// The smaller pictures of a sheet of leaves (textures.js), as plain numbers, so that a second thread can make them (beside.js).
//   leafMips(d0, size, kinds) -> [{ data, width, height }, ...]      d0: the dots of a sheet of 4 x 2 sprays, size across and half as high; kinds: how many of the eight are drawn on
export function leafMips(d0, size, kinds) {
  const all = Array.from({ length: kinds }, (_, i) => i);
  // mips that keep their coverage: each smaller picture is thickened until as much of it shows as in the first. Counting how many dots have each strength once is
  // enough to find by how much, so nothing is counted twice
  const lev = [], n0 = new Uint32Array(256); let w = size, h = size / 2, d = d0; bleed(d, w, h, 6);
  const tally = (d, w, h, i) => { const cw = w / 4, ch = h / 2, X = (i % 4) * cw, Y = Math.floor(i / 4) * ch; n0.fill(0); for (let y = 0; y < ch; y++) for (let o = ((Y + y) * w + X) * 4 + 3, e = o + cw * 4; o < e; o += 4) n0[d[o]]++; return cw * ch; }, over = (k, n) => { let c = 0; for (let v = 0; v < 256; v++) if (Math.round(Math.min(255, v * k)) > 107) c += n0[v]; return c / n; }, want = all.map(i => over(1, tally(d, w, h, i))); lev.push({ data: d, width: w, height: h });
  while (w > 8 && h > 4) { const nw = w >> 1, nh = h >> 1, q = new Uint8ClampedArray(nw * nh * 4), st = w * 4; for (let y = 0; y < nh; y++) for (let e = 0, o = y * 2 * st, t = y * nw * 4; e < nw; e++, o += 8, t += 4) { const k0 = d[o + 3] + 4, k1 = d[o + 7] + 4, k2 = d[o + st + 3] + 4, k3 = d[o + st + 7] + 4, ws = k0 + k1 + k2 + k3; for (let c = 0; c < 3; c++) q[t + c] = (d[o + c] * k0 + d[o + 4 + c] * k1 + d[o + st + c] * k2 + d[o + st + 4 + c] * k3) / ws; q[t + 3] = (ws - 16) / 4; } w = nw; h = nh;
    const out = new Uint8ClampedArray(q); all.forEach(i => { const n = tally(q, w, h, i); let lo = .5, hi = 6, k = 1; for (let it = 0; it < 9; it++) { k = (lo + hi) / 2; if (over(k, n) > want[i]) hi = k; else lo = k; } const cw = w / 4, ch = h / 2, X = (i % 4) * cw, Y = Math.floor(i / 4) * ch; for (let y = 0; y < ch; y++) for (let o = ((Y + y) * w + X) * 4 + 3, e = o + cw * 4; o < e; o += 4) out[o] = Math.min(255, q[o] * k); }); lev.push({ data: out, width: w, height: h }); d = q; }
  while (w > 1 || h > 1) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); const l = lev.at(-1), q = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) for (let e = 0; e < 4; e++) q[i * 4 + e] = l.data[Math.min(l.data.length - 4, i * 8) + e]; lev.push({ data: q, width: w, height: h }); }
  for (const l of lev) { const st = l.width * 4, f = new Uint8Array(l.data.length); for (let y = 0; y < l.height; y++) f.set(l.data.subarray(y * st, (y + 1) * st), (l.height - 1 - y) * st); l.data = f; }
  return lev;
}
// spread leaf colour into the clear parts, so edges never pick up black. Only the rim of what was filled last can spread further
function bleed(d, w, h, n) {
  const N = w * h, C = new Uint32Array(d.buffer, d.byteOffset, N), on = new Uint8Array(N + 1), solid = i => C[i] & 0xffffff; let rim = []; for (let i = 0; i < N; i++) if (solid(i)) on[i] = 1; else if (d[i * 4 + 3] > 8) on[i] = 2;
  const beside = (i, f) => { const x = i % w; if (x < w - 1) f(i + 1); if (x) f(i - 1); if (i + w < N) f(i + w); if (i >= w) f(i - w); }; let r = 0, g = 0, b = 0, c = 0; const add = q => { if (on[q] === 1) { const o = q * 4; r += d[o]; g += d[o + 1]; b += d[o + 2]; c++; } }, ask = q => { if (!on[q]) { on[q] = 3; next.push(q); } }; let next = [];
  for (let i = 0; i < N; i++) if (on[i] === 1) beside(i, ask); for (let k = 0; k < n && next.length; k++) { rim = next; next = []; const v = new Uint8Array(rim.length * 3); rim.forEach((i, j) => { r = g = b = c = 0; beside(i, add); if (c) { v[j * 3] = r / c; v[j * 3 + 1] = g / c; v[j * 3 + 2] = b / c; } }); rim.forEach((i, j) => { const o = i * 4; d[o] = v[j * 3]; d[o + 1] = v[j * 3 + 1]; d[o + 2] = v[j * 3 + 2]; on[i] = solid(i) ? 1 : 2; }); if (k < n - 1) for (const i of rim) if (on[i] === 1) beside(i, ask); }
}
