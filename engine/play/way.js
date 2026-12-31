// The way there, not only the direction: a world draws the lines people can really walk, and "show the way" then goes along them, a few steps ahead of you, round
// walls, over the bridge and up the right stair.   W.paths = new Way(W, lines), and in the world's def: via: (W, it) => W.paths?.to(W.me, it)
// lines: [[x, z, y?], ...]. y only where the ground is not what you walk on (a deck, a roof). A line with one = true goes one way only (a slide, a wire).
// tight = true: a passage, whose every corner has to be walked to.
// Lines join by themselves wherever they come within `join` metres of each other.
const { hypot, abs, max, ceil, atan2, sin, cos } = Math;
export class Way {
  constructor(W, lines, o = {}) { this.W = W; this.lines = lines; this.join = o.join || 2.8; this.ahead = o.ahead || 9; this.bend = o.bend || 4; /* indoors a turn counts from closer by */ this.N = null; this.t = -9; }
  // the net, made when it is first asked for: a point every 3 m, every metre indoors
  net() {
    const N = this.N = [], S = this.W.space, y = (p, q, t) => p[2] !== undefined && q[2] !== undefined ? p[2] + (q[2] - p[2]) * t : null, add = (x, z, h, l) => { N.push({ x, z, y: h ?? S.height(x, z), l, tight: this.bend < 1 || this.lines[l].tight, to: [] }); return N.length - 1; };
    this.lines.forEach((L, l) => { let a = add(L[0][0], L[0][1], L[0][2], l); const edge = b => { const p = N[a], q = N[b], d = hypot(p.x - q.x, p.z - q.z, (p.y - q.y) * 1.5); p.to.push([b, d]); if (!L.one) q.to.push([a, d]); a = b; }; for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], n = max(1, ceil(hypot(q[0] - p[0], q[1] - p[1]) / (this.bend < 1 ? 1 : 3))); for (let k = 1; k <= n; k++) { const last = i === L.length - 1 && k === n; edge(add(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n, y(p, q, k / n), l)); N[N.length - 1].mid = !!L.one && !last; /* a wire is taken at its beginning and left at its end */ } } });
    for (let i = 0; i < N.length; i++) for (let j = 0; j < i; j++) { const p = N[i], q = N[j]; if (p.l === q.l || p.mid || q.mid || abs(p.x - q.x) > this.join || abs(p.z - q.z) > this.join || abs(p.y - q.y) > 1.6) continue; const d = max(.05, hypot(p.x - q.x, p.z - q.z)); if (d < this.join) { p.to.push([j, d]); q.to.push([i, d]); } }
    return N;
  }
  // the point of the net nearest to a place. A floor above or below counts as far
  near(x, y, z) { let b = 0, d = 1e9; for (let i = 0; i < this.N.length; i++) { const p = this.N[i], e = hypot(p.x - x, p.z - z) + max(0, abs(p.y - y) - 1) * 4; if (e < d) { d = e; b = i; } } return [b, d]; }
  // where to join the lines: the nearest point, or out of doors one a little further that saves going back for it
  join1(m, F) { const [a, d] = this.near(m.x, m.y, m.z), N = this.N; let b = a, q = d, f = d + F[a]; if (!N[a].tight) for (let i = 0; i < N.length; i++) { const p = N[i], e = hypot(p.x - m.x, p.z - m.z); if (e < d + 3.5 && e < 7 && e + F[i] < f - .2 && !p.tight && (!p.mid || e < d + 1.2 /* two one-way lines may lie on each other */) && abs(p.y - N[a].y) < .8) { f = e + F[i]; b = i; q = e; } } return [b, q]; }
  // how far from every point to one of them, along the lines
  field(to) { if (this.at === to) return this.F; const N = this.N, F = this.F = new Float64Array(N.length).fill(1e9), back = this.back ||= (() => { const B = N.map(() => []); N.forEach((p, i) => p.to.forEach(([j, d]) => B[j].push([i, d]))); return B; })(), Q = [to]; this.at = to; F[to] = 0; for (let k = 0; k < Q.length; k++) for (const [j, d] of back[Q[k]]) if (F[Q[k]] + d < F[j] - .01) { F[j] = F[Q[k]] + d; Q.push(j); } return F; }
  // how long the walk is
  far(m, it) { if (!this.N) this.net(); const y = it.y ?? this.W.space.height(it.x, it.z), [a, d] = this.near(m.x, m.y, m.z), [b, e] = this.near(it.x, y, it.z), F = this.field(b); return F[a] > 1e8 ? 1e9 : d + F[a] + e; }
  // what to point at now on the way from m to it: { x, y, z, up, left } or null when it is best to go straight
  to(m, it) {
    if (!this.N) this.net(); const N = this.N, y = it.y ?? this.W.space.height(it.x, it.z), s = hypot(it.x - m.x, it.z - m.z), [b, e] = this.near(it.x, y, it.z), F = this.field(b), [a, d] = this.join1(m, F), left = d + F[a] + e; if (F[a] > 1e8 || abs(y - m.y) < 2.5 && (this.bend < 1 ? s < 1 || s < 3.5 && left < s + .5 : s < 5 || s < d + e)) return null;
    // follow the falling numbers until some way ahead, or until just round the first sharp turn
    if (this.bend < 1 && d > .7) { const p = N[a]; return { x: p.x, y: p.y, z: p.z, up: 1.3, left }; } /* indoors: back to the aisle first */
    let i = a, g = 0, dir = null; for (let hop = 0; i !== b && hop < 300; hop++) { const p = N[i]; let n = -1, f = 1e9; for (const [j, w] of p.to) if (F[j] + w < f) { f = F[j] + w; n = j; } if (n < 0) break; const q = N[n], r = hypot(q.x - m.x, q.z - m.z), t = atan2(q.x - p.x, q.z - p.z), turn = dir === null ? 0 : abs(atan2(sin(t - dir), cos(t - dir))); const near = hypot(p.x - m.x, p.z - m.z); if (near > (p.tight ? .55 : this.bend) && turn > (p.tight ? .5 : .9)) break; if (q.y > m.y + .9 && q.y > p.y + .5) { /* to the foot of a climb first, then straight up it */ if (near > 1.8) break; if (q.y > p.y + 2) { i = n; break; } } if (hypot(q.x - p.x, q.z - p.z) > .5) dir = t; i = n; if (r > this.ahead && ++g) break; }
    if (i === b && e < 6) return left < 8 ? null : { x: it.x, y: it.y, z: it.z, up: it.up, left }; const p = N[i]; return { x: p.x, y: p.y, z: p.z, up: 1.3, left };
  }
}
