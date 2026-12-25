// After dark: paper lanterns along the quay, a tune through the inn's door, and a dance on the square, with the crews of the fleet in it.
import { THREE, wrap } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { Q, TOP } from './plan.js';
const { PI, sin, cos, max, min, abs, hypot, atan2 } = Math, sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
export const RING = { x: 49.3, z: .9, r: 2.65, y: TOP };
const PAPER = [[1.25, .22, .10], [1.3, .62, .12], [1.3, 1.05, .62], [.16, .62, .60], [1.2, .36, .42]];

export function lanterns(W) {
  const g = W.g, { lit, lamps } = W.T; let n = 0; const one = (x, y, z) => { const c = PAPER[n % PAPER.length], tall = n % 3 === 1 ? 1.35 : 1, r = n % 3 === 2 ? .15 : .125; n++; g.set({ l: 'card', c, u: 2, r: .1 }); g.push(x, y, z); g.lathe([[r * .42, .19 * tall], [r * .85, .13 * tall], [r, .02], [r * .85, -.11 * tall], [r * .42, -.17 * tall]], 10, { keep: 1, col: (u, v) => { const k = .82 + .18 * abs(sin(v * 19)); return [c[0] * k, c[1] * k, c[2] * k, 1]; } }); g.set({ l: 'plastic', c: [.06, .05, .05] }); for (const e of [.19, -.17]) g.push(0, e * tall, 0).lathe([[r * .44, -.012], [r * .46, 0], [r * .44, .012]], 8, { keep: 1 }).pop(); g.tube([[0, .19 * tall, 0], [0, .30, 0]], .004, 3); g.tube([[0, -.17 * tall, 0], [0, -.27 * tall, 0]], .012, 4, { keep: 1 }); g.pop();
    const k = c.map(v => min(1.9, v * 1.5 + .10)); lit.s = { ...lit.s, c: k, a: .55 + (n * .37 % 1) * .4 }; lit.push(x, y, z).lathe([[r * .44, .18 * tall], [r * .87, .13 * tall], [r * 1.02, .02], [r * .87, -.11 * tall], [r * .44, -.16 * tall]], 8, { keep: 1 }).pop(); lamps.push({ x, y, z, k: .55, c: [min(1, c[0] * .8), min(1, c[1] * .75 + .08), min(1, c[2] * .7 + .04)], s: .62, a: .55 + (n * .37 % 1) * .4, paper: 1, bulb: n % 3 === 0 }); };
  const string = (a, b, sag, gap = 1.35) => { const L = hypot(b[0] - a[0], b[2] - a[2]), m = max(2, Math.round(L / gap)), at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; g.set({ l: 'rubber', c: [.05, .05, .05] }); g.tube(Array.from({ length: m * 2 + 1 }, (_, i) => at(i / (m * 2))), .008, 3, { keep: 1 }); for (let i = 0; i < m; i++) { const p = at((i + .5) / m); one(p[0], p[1] - .28, p[2]); } };
  const y = Q + 3.32, P = [-23.6, -6.7, 4.7, 21.4]; for (let i = 0; i < 3; i++) string([1.35, y, P[i]], [1.35, y, P[i + 1]], i === 1 ? .34 : .5); string([1.35, y, -6.7], [10.0, Q + 4.9, -4.2], .45, 1.5); string([1.35, y, 4.7], [10.0, Q + 4.9, 7.4], .45, 1.5); for (const [a, b] of [[-7, -19], [-19, -31]]) string([a, y, 24.95], [b, y, 24.95], .42, 1.5); string([46.4, TOP + 3.32, 8.8], [46.4, TOP + 3.32, -6.6], .55, 1.5);
}

// who comes up to dance: the five crews, whoever stood talking on the steps and in the square, and the accordion
export function party(W) {
  const T = W.talk, spare = W.crowd.people.filter(p => !p.o.hero && !p.f && ['talk', 'look', 'lean'].includes(p.act) && p.x > 18 && p.x < 60 && abs(p.z) < 8), L = [...W.crew, ...spare].slice(0, 9), pairs = (L.length >> 1); W.party = { on: false, player: T.player, L: L.map((p, i) => ({ p, i, pair: i >> 1, side: i & 1, alone: i >= pairs * 2 })), pairs, a: 0, dir: 1, t: 0 }; W.party.all = [...W.party.L, { p: T.player, band: 1 }]; for (const d of W.party.all) { d.home = home(d.p); d.up = false; }
}
const home = p => ({ x: p.x, y: p.y, z: p.z, ry: p.ry, act: p.act, hold: p.hold, soft: p.soft, rx: 0, rz: 0 });
// one at a time, and only while you are not looking: nobody should see anybody vanish
function call(d, on) { const p = d.p; d.up = p.dance = on; if (d.band) { Object.assign(p, on ? { x: 53.6, z: -.9, y: TOP, ry: -PI / 2 + .3 } : d.home); return; } if (on) { p.soft = true; p.act = 'dance'; p.visible = true; p.rx = p.rz = 0; p.x = RING.x; p.z = RING.z - 9; p.y = TOP; p.beat = 2; } else Object.assign(p, d.home); }
const F = new THREE.Vector3(), seen = (W, x, z) => { const c = W.R.camera, dx = x - c.position.x, dz = z - c.position.z, d = hypot(dx, dz); c.getWorldDirection(F); return d < 34 && (d < 5 || (dx * F.x + dz * F.z) / d > .1); };
export function eveningStep(W, dt) {
  const P = W.party, me = W.me; if (!P) return; const want = W.n > .30; if (W.swap) { P.force = 14; W.swap = false; } P.force = max(0, (P.force || 0) - dt); let odd = 0; for (const d of P.all) if (d.up !== want) { odd++; const there = want ? RING : d.home; if (P.force > 0 || !seen(W, d.p.x, d.p.z) && !seen(W, there.x, there.z) || P.late > 25 && hypot(me.x - d.p.x, me.z - d.p.z) > 13) call(d, want); } P.late = odd ? (P.late || 0) + dt : 0; P.on = P.all.some(d => d.up); if (!want) stopDance(W); if (!P.on) return; P.t += dt; if (P.t % 24 < dt) P.dir *= -1; P.a += dt * .26 * P.dir;
  const put = (d, p, hero) => { const a = P.a + (hero ? P.pairs : d.pair) / (P.pairs + (W.dancing ? 1 : 0)) * 2 * PI, x = RING.x + cos(a) * RING.r, z = RING.z - sin(a) * RING.r, s = W.t * .95 + (hero ? 0 : d.pair * 1.7), e = hero || !d.side ? 1 : -1, k = min(1, dt * 7), tx = x + cos(s) * .44 * e, tz = z + sin(s) * .44 * e; if (hypot(p.x - tx, p.z - tz) > 6) { p.x = tx; p.z = tz; } p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; p.y = TOP; const to = hero ? a + PI / 2 * P.dir : atan2(x - p.x, z - p.z); p.ry = wrap(p.ry + wrap((hero ? to : to) - p.ry) * min(1, dt * 6)); p.speed = 0; };
  for (const d of P.L) { if (!d.up) continue; if (d.alone) { const p = d.p; p.act = 'clap'; p.x = 45.9; p.z = 4.3; p.y = TOP; p.ry = atan2(RING.x - p.x, RING.z - p.z); continue; } put(d, d.p); } if (W.dancing) { put(null, me, true); me.act = 'dance'; me.beat = 2; me.busy = true; if (W.input.steering || W.input.pressed('jump')) stopDance(W); }
}
export function joinDance(W) { W.dancing = true; W.feet.vx = W.feet.vz = 0; W.cam.set({ ...W.feet.camera, dist: 6.4, up: 1.3, side: 0 }); W.input.rumble(.2, .3, 100); W.ui.say('<b>Round you go.</b> Nobody here knows the steps either.', 5); }
export function stopDance(W) { if (!W.dancing) return; W.dancing = false; const m = W.me; m.busy = false; m.act = ''; W.cam.set(W.feet.camera); }
void Geo; void THREE; void sm;
