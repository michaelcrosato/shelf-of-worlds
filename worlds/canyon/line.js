// The fast way round: a smooth line inside the road, and how quick each metre of it can be driven. Rivals follow it, and it holds a hand under a thumb on glass.
import { ROAD, LEN, at, onRoad, onTrestle, wrapS, clamp, mix, SLOT, inS, tar, JUMPS, ds } from './plan.js';
const { max, min, abs, sqrt, hypot, atan2, sin, cos, PI } = Math, N = ROAD.N, D = ROAD.step;
export const LINE = (() => {
  const P = ROAD.P, off = new Float64Array(N), room = P.map(p => max(.3, p.w - (onTrestle(p.s) ? 1.7 : inS(p.s, SLOT[0], SLOT[1]) ? 1.35 : 1.25))), i = k => (k + N) % N;
  for (let it = 0; it < 500; it++) { const w = it < 320 ? 5 : 2;
    for (let k = 0; k < N; k++) { const a = P[i(k - w)], b = P[i(k + w)], p = P[k], oa = off[i(k - w)], ob = off[i(k + w)], mx = (a.x - a.tz * oa + b.x - b.tz * ob) / 2, mz = (a.z + a.tx * oa + b.z + b.tx * ob) / 2, t = (mx - p.x) * -p.tz + (mz - p.z) * p.tx; off[k] = clamp(off[k] + (t - off[k]) * .5, -room[k], room[k]); } }
  const X = P.map((p, k) => [p.x - p.tz * off[k], p.z + p.tx * off[k]]), K = P.map((p, k) => { const a = X[i(k - 3)], b = X[k], c = X[i(k + 3)], h1 = atan2(b[0] - a[0], b[1] - a[1]), h2 = atan2(c[0] - b[0], c[1] - b[1]); let d = h2 - h1; d = atan2(sin(d), cos(d)); return abs(d) / (hypot(c[0] - a[0], c[1] - a[1]) / 2); });
  const V = P.map((p, k) => { let c = 0; for (let e = -2; e <= 2; e++) c = max(c, K[i(k + e)]); let v = min(37, sqrt((tar(p.s) ? 9.0 : 8.1) / max(c, .003))); if (onTrestle(p.s)) v = min(v, 31); if (inS(p.s, SLOT[0], SLOT[1])) v = min(v, 27); return v; });
  for (let r = 0; r < 2; r++) { for (let k = N * 2; k > 0; k--) { const a = i(k), b = i(k - 1), gr = (P[a].y - P[b].y) / D; V[b] = min(V[b], sqrt(V[a] ** 2 + 2 * max(2.5, 6.2 + 9 * gr) * D)); } for (let k = 0; k < N * 2; k++) { const a = i(k), b = i(k + 1);
    V[b] = min(V[b], sqrt(V[a] ** 2 + 2 * max(1.2, min(6.2, 104 / max(8, V[a]) - V[a] ** 2 * .0019)) * D)); } } return { off, V };
})();
export function lineAt(s) { const u = wrapS(s) / D, a = Math.floor(u) % N, b = (a + 1) % N, t = u - Math.floor(u); return { off: mix(LINE.off[a], LINE.off[b], t), v: mix(LINE.V[a], LINE.V[b], t) }; }
export const lapTime = (() => { let t = 0; for (const v of LINE.V) t += D / v; return t; })();
const wrap = a => atan2(sin(a), cos(a));
// drive a car along the line. o: { skill 0..1, side: metres off the line, wob: how much it wanders, pace: x speed }
export function pilot(car, o, dt) {
  const q = onRoad(car.x, car.z, o.q ||= {}); if (!q) return { steer: 0, go: .4, brake: 0, hand: 0 }; const v = max(0, car.v), look = 5.5 + v * .42, L = lineAt(q.s + look), p = at(q.s + look), w = p.w - 1.1; o.t = (o.t || Math.random() * 99) + dt; const wob = (o.wob || 0) * (sin(o.t * .63) + .6 * sin(o.t * 1.41 + 2));
    const off = clamp(L.off + (o.side || 0) + wob, -w, w), tx = p.x - p.tz * off, tz = p.z + p.tx * off, want = atan2(tx - car.x, tz - car.z), slip = v > 4 ? atan2(car.vs, max(1, car.v)) : 0; let e = wrap(want - car.ry - slip * .55); const steer = clamp(-e * (2.6 + v * .035) + car.wy * .10, -1, 1);
  const V = min(lineAt(q.s + v * .10).v, lineAt(q.s + v * .32 + 2).v + 1.6) * (.86 + .14 * (o.skill ?? 1)) * (o.pace ?? 1), dv = V - car.v; let go = clamp(dv * .55 + .30, 0, 1), brake = dv < -1.2 ? clamp(-dv * .28, 0, 1) : 0; if (abs(e) > .55) go = min(go, .5); if (abs(slip) > .45) go = min(go, .55); if (brake > 0) go = 0;
    return { steer, go, brake, hand: 0, aid: .7, save: .6, q };
}
export function pace(car) { const q = onRoad(car.x, car.z, {}); if (!q || abs(q.d) > q.w + 6) return 99; const v = max(0, car.v), dir = sin(car.ry) * q.tx + cos(car.ry) * q.tz; if (dir < .2) return 99; let m = 99; for (const a of [0, .35, .8, 1.3]) m = min(m, lineAt(q.s + v * a).v + a * 4.2);
  return m * (.93 - .10 * min(1, max(0, abs(q.d) - q.w + 1) / 2)); } // a little under the quick line's speed, less again off the edge
// a light hand on the wheel for thumbs: towards the way the road goes
export function help(car) { const q = onRoad(car.x, car.z, {}); if (!q || abs(q.d) > q.w + 3 || car.v < 5) return 0; const p = at(q.s + 6 + car.v * .5), dir = sin(car.ry) * q.tx + cos(car.ry) * q.tz; if (dir < .3) return 0;
  const off = clamp(q.d * .45, -p.w + 1.4, p.w - 1.4), e = wrap(atan2(p.x - p.tz * off - car.x, p.z + p.tx * off - car.z) - car.ry); return clamp(-e * 1.8, -.8, .8); }
void JUMPS; void ds; void PI; void LEN;
