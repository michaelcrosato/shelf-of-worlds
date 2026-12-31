// Viewpoints for tools/look.mjs and for the pictures the first screen shows
import * as P from './plan.js';
import { SHEET as S } from './yard.js';
const { PI, sin, cos, atan2 } = Math;
// on the board: put down at x, z, going the way ry at v, driven by f(t, hands, board) for s seconds. cam: null looks through the player's own camera, or [out, side, up, fov] round the rider as they go
export const ride = (x, z, ry, v, s, f, cam, y) => W => {
  const I = W.input, own = { held: I.held, value: I.value, pressed: I.pressed, move: I.move }, h = {}, p = {}; W.mover !== W.deck && W.board(W.deck, true); W.deck.place(x, z, ry, v, y); W.cam.snap(W.me, ry + PI); W.cam.dist = 3.9; W.deck.big = 0; I.move = { x: 0, y: 0 }; I.held = k => !!h[k]; I.value = k => h[k] ? 1 : 0; I.pressed = k => !!p[k]; for (let t = 0; t < s; t += 1 / 60) { for (const k in p) delete p[k]; f?.(t, { h, p, m: I.move }, W.deck); W.step(1 / 60, true); } Object.assign(I, own); I.move.x = I.move.y = 0;
  if (!cam) return { t: 0 }; const m = W.me, a = W.deck.yaw + cam[1], up = cam[2]; return { eye: [m.x + sin(a) * cam[0], m.y + up, m.z + cos(a) * cam[0]], at: [m.x, m.y + (cam[4] ?? .75), m.z], fov: cam[3] || 46, t: 0 };
};
const tap = (k, a, b) => (t, q) => { q.h.jump = t < a; if (Math.abs(t - a - b) < .009) q.p[k] = true; };
// a grab over the north rim of the deep pool, late in the day, and some who came to see it. e, a: the camera and what it looks at, from the rider; its height from the ground
const cover = (W, e, a, fov) => { const r = ride(-14.6, -5, PI, 9, 1.40, (t, q) => { q.h.grab = t > .84; q.m.x = t > .9 ? -.7 : 0; q.m.y = t > .9 ? -.4 : 0; })(W), m = W.me; [[-3.4, -.9, 1.9], [-4.3, -.7, 2.1], [4.2, -1.3, -2.1], [5.1, -1.0, -2.3]].forEach(([x, z, ry], i) => { const p = W.others.filter(q => !q.act)[i]; if (p) { p.x = m.x + x; p.z = -14.6 + z; p.y = 0; p.ry = ry; p.cheer = i % 2 ? 0 : 3; } }); return { ...r, eye: [m.x + e[0], e[1], m.z + e[2]], at: [m.x + a[0], m.y + a[1], m.z + a[2]], fov }; };
// the long line, some seconds after it set off, seen from beside the middle of it
const crowd = (W, sec, e) => { W.finaleView(sec); const L = W.friends.filter(p => p.act === 'board'), n = L.length || 1, x = L.reduce((q, p) => q + p.x, 0) / n, z = L.reduce((q, p) => q + p.z, 0) / n, y = L.reduce((q, p) => q + p.y, 0) / n, X = x + e[0], Z = z + e[2]; return { eye: [X, Math.max(P.high(X, Z), y) + e[1], Z], at: [x, y + .5, z], fov: 64, t: 0 }; };
export default {
  start: { play: [...P.START] },
  above: { eye: [38, 30, 40], at: [-6, -2, -6], fov: 62 },
  deep: { eye: [6, 3.2, 4.6], at: [-20, -1.6, -7], fov: 60 },
  west: { eye: [18, 2.6, 8.5], at: [-30, 1.5, -4], fov: 58 },
  north: { eye: [2, 2.4, 6], at: [-14, 2.5, -30], fov: 64 },
  tower: { eye: [-15, -1.4, -2.4], at: [-28, 2.2, -5.4], fov: 62 },
  kidney: { eye: [22.5, 2.6, 24], at: [9, -.8, 15], fov: 60 },
  shallow: { eye: [9.6, 2.2, 1.6], at: [27, -.4, -14], fov: 62 },
  half: { eye: [-21, 2.8, 24.5], at: [-33, 1.0, 16], fov: 62 },
  street: { eye: [50, 1.3, 14], at: [50, -3, 44], fov: 62 },
  street2: { eye: [30, -3.6, 41], at: [-20, -7, 42], fov: 62 },
  boiler: { eye: [31, 1.7, -17.6], at: [44, 1.4, -18], fov: 60 },
  // riding
  push: ride(-6, 9, -PI / 2, 1, .42, (t, q) => { q.m.y = -1; }, [2.6, 1.2, .8, 46]),
  roll: ride(-6, 9, -PI / 2, 5, .3, (t, q) => { q.m.x = .8; }, [2.6, .9, .7, 46]),
  crouch: ride(-4, -16, -PI / 2, 5, .4, (t, q) => { q.h.jump = true; }, [2.6, 1.0, .7, 46]),
  ollie: ride(-4, -16, -PI / 2, 5, .62, (t, q) => { q.h.jump = t < .4; }, [2.8, .9, .3, 46]),
  flip: ride(-4, -16, -PI / 2, 5, .68, tap('flip', .4, .12), [2.8, .9, .3, 46]),
  indy: ride(-4, -16, -PI / 2, 5, .80, (t, q) => { q.h.jump = t < .4; q.h.grab = t > .46; }, [2.8, .9, .1, 46]),
  method: ride(-14, -5, PI, 9, 1.55, (t, q) => { q.h.grab = t > .9; q.m.x = t > .9 ? -.8 : 0; q.m.y = t > .9 ? -.8 : 0; }, [3.4, 2.4, .1, 50]),
  grind: ride(-10.5, 5.2, PI / 2, 5, 1.1, (t, q) => { q.h.jump = t < .33; }, [2.6, .8, .5, 46]),
  slide: ride(-10.5, 5.2, PI / 2, 5, 1.1, (t, q) => { q.h.jump = t < .33; q.m.x = t > .36 ? .9 : 0; }, [2.6, .8, .5, 46]),
  manual: ride(-4, -16, -PI / 2, 5, .8, (t, q) => { q.h.grab = true; }, [2.6, 1.3, .6, 46]),
  plant: ride(-12, -5, 0, 7.2, 2.0, (t, q) => { q.h.grab = t > .3; q.m.y = t > .5 ? 1 : 0; }, [3.0, .7, .5, 50]),
  fall: ride(-4, -16, -PI / 2, 5, .8, (t, q, b) => { if (Math.abs(t - .3) < .009) b.tumble_(); }, [2.8, .9, .7, 46]),
  // the first screen: over the rim, with everybody looking
  cover: W => cover(W, [2.5, -.75, 3.0], [.75, -.30, 0], 54), cover2: W => cover(W, [-2.2, -1.2, 4.2], [.8, -.2, 0], 56), cover3: W => cover(W, [4.2, .55, 1.6], [.2, -.1, .1], 52),
  cat: W => { const c = W.cat, B = W.pivot; c.known = true; const r = ride(-9, 10.4, PI / 2, 3, .1)(W); B.told = 1; Object.assign(B, { s: 'ride', t: 40, x: -11.6, z: 10.6, ry: PI / 2, v: 3 }); c.s = 'board'; c.strike('sit', true); Object.assign(c.b, { x: B.x, z: B.z, y: .1, ry: PI / 2 }); W.input.move = { x: .1, y: -.6 }; for (let i = 0; i < 50; i++) W.step(1 / 60, true); W.input.move = { x: 0, y: 0 }; const b = c.b; return { ...r, eye: [b.x + 2.2, .55, b.z + 1.9], at: [b.x + .5, .5, b.z - .1], fov: 48 }; },
  cabins: { eye: [22, 1.6, -21.5], at: [34, 1.3, -28], fov: 60 },
  bench: { eye: [27, 1.2, -23.6], at: [30, .3, -26.8], fov: 56 }, ramp: { eye: [19, 1.6, -21], at: [9, .4, -27], fov: 60 }, southwest: { eye: [-20, 1.7, 14], at: [-34, 1.0, 24], fov: 62 }, south: { eye: [12, 1.7, 21], at: [6, .4, 29], fov: 64 }, gate: { eye: [36, 1.7, 9.5], at: [47, 1.2, 3], fov: 62 },
  others: { eye: [4, 1.7, 16], at: [-10, .6, 10.5], fov: 58 },
  steps: { eye: [-7.5, 1.5, -19.5], at: [-15, 1.0, -27], fov: 60 },
  film1: W => { ride(-14, -5, PI, 9, 1.75, (t, q) => { q.h.grab = t > .8; q.m.y = t > .9 ? -.6 : 0; })(W); W.filmView(5.0); return { t: 0 }; }, film2: W => { W.show = ''; ride(-4, -16, -PI / 2, 5, 1.0, tap('flip', .4, .12))(W); W.filmView(1.5); return { t: 0 }; },
  line: W => crowd(W, 8.5, [5.6, .9, 5.0]), line2: W => crowd(W, 14.5, [-4.5, 1.3, -6.0]), line3: W => crowd(W, 23.5, [4.4, 1.0, 4.6]),
  film: W => { W.filmView?.(.7); return { eye: [S.x + .9, 1.75, -16.9], at: [S.x, S.y, S.z], fov: 44, t: 0 }; },
  // through the player's own eyes
  gdrop: ride(-13, -13.4, 0, 3.2, .75, (t, q) => { q.m.y = -1; }),
  gwall: ride(-13, -13.4, 0, 3.6, 2.2, (t, q) => { q.m.y = -1; q.m.x = t > 1.4 ? .5 : 0; }),
  gair: ride(-14, -5, PI, 9, 1.5, (t, q) => { q.m.y = -1; }),
  gkid: ride(9, 11, 0, 3, 3.2, (t, q) => { q.m.y = -1; q.m.x = t > .8 ? .45 : 0; }),
  gflat: ride(-34, -17, PI / 2, 5, 1.6, (t, q) => { q.m.y = -1; }),
  ghalf: ride(-32, 17.6, PI / 2, 5.5, 1.3, (t, q) => { q.m.y = -1; }),
};
void atan2; void sin; void cos;
