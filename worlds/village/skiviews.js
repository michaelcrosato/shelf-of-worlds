// Viewpoints of the second chapter, for tools/look.mjs
import * as P from './skiplan.js';
const { PI, atan2, sin, cos } = Math;
const at = f => W => { W.ski.now(); const D = W.ski.day; if (D.eve) D.endEve(true); D.v.step = 5; D.hi = 0; W.input.chip ||= k => k; W.input.move.x = W.input.move.y = 0; return f(W, D); };
// somewhere on a way down, from a free camera
const on = (id, s, d = 0, up = 2.2, ahead = 40, fov = 60) => at(W => { const L = P.WAYS[id], a = L.at(s, d), b = L.at(s + ahead); const x = a.x, z = a.z; W.off(x, z, atan2(b.x - x, b.z - z)); return { eye: [x, P.height(x, z) + up, z], at: [b.x, P.height(b.x, b.z) + 1, b.z], fov, t: .05 }; });
// on skis, s metres down it at v metres a second, leaning, for t seconds
const ride = (id, s, v, t = 1, lean = 0, d = 0, o = {}) => at((W, D) => { D.place(id, s, d, v); W.skis.wait = false; if (o.turn) W.skis.ry += o.turn; W.input.move.x = lean; W.input.move.y = o.y || 0; W.input.held = k => k === 'run' && !!o.tuck; if (o.hop) D.W.skis.hop(); return { t, ...o.view }; });
// some lines already in the snow, as after a few runs
const drawn = (W, D, id, n, from, to) => { const L = P.WAYS[id], l = D.lines[0]; for (let i = 0; i < n; i++) { l.lift(); for (let s = from; s < to; s += 1) { const w = 9 + i, d = (i - n / 2) * 3 + sin(s / (12 + i * 1.7) + i) * w * .55, a = L.at(s, d), b = L.at(s + 1, (i - n / 2) * 3 + sin((s + 1) / (12 + i * 1.7) + i) * w * .55), r = Math.hypot(b.x - a.x, b.z - a.z), deep = P.under(a.x, a.z) === 'powder' ? 1 : 0; l.put(a.x, P.height(a.x, a.z), a.z, (b.x - a.x) / r, (b.z - a.z) / r, .3 + .22 * deep, deep, .5); } } };
export default {
  'ski: sun': on('sun', 120), 'ski: sun2': on('sun', 560), 'ski: firs': on('firs', 300), 'ski: ridge': on('ridge', 420), 'ski: down': on('sun', 1120, 0, 6, 80), 'ski: last': on('sun', 1290, 0, 2, 30),
  'ski: top': at(W => { W.off(8, -1112, 0); return { eye: [14, P.height(14, -1122) + 9, -1124], at: [0, 230, -760], fov: 62, t: .05 }; }),
  'ski: square': at(W => { W.off(1, 12, PI); return { eye: [6, 2.2, 21], at: [-6, 9, -20], fov: 62, t: .05 }; }),
  'ski: up': at(W => { W.off(1, 12, PI); return { eye: [-34, 6, -20], at: [-30, 120, -500], fov: 66, t: .05 }; }),
  'play: ski turn': ride('sun', 300, 15, .9, .9), 'play: ski deep': ride('sun', 700, 13, 1.2, .7, -26), 'play: ski firs': ride('firs', 600, 14, .9, -.5), 'play: ski tuck': ride('ridge', 640, 18, 1.0, 0, 0, { tuck: 1 }), 'play: ski ridge': ride('ridge', 300, 16, .9, .35), 'play: ski home': ride('sun', 1285, 15, .8, 0), 'play: ski bank': ride('sun', 1398, 14, .75, .1), 'play: ski top': ride('sun', 3, 3, .5, 0, 0, { y: -1 }), 'play: ski air': ride('firs', 440, 19, 1.35, 0, 0, { y: -1 }),
  'ski: side': at((W, D) => { D.place('sun', 300, 0, 15); W.skis.wait = false; W.input.move.x = .9; for (let i = 0; i < 26; i++) W.step(1 / 30, true); const s = W.skis, a = s.ry + 2.5; return { eye: [s.x + sin(a) * 3.4, s.y + 1.1, s.z + cos(a) * 3.4], at: [s.x + sin(s.ry) * .7, s.y + .8, s.z + cos(s.ry) * .7], fov: 48, t: .03 }; }),
  'ski: fall': at(W => { const L = P.WAYS.firs, a = L.at(482, 3), b = L.at(462); W.off(L.at(500).x, L.at(500).z, PI); return { eye: [a.x, P.height(a.x, a.z) + 2.4, a.z], at: [b.x, P.height(b.x, b.z) - .5, b.z], fov: 66, t: .05 }; }),
  'ski: cornice': at(W => { const L = P.WAYS.ridge, a = L.at(300, -2), b = L.at(340, -14); W.off(a.x, a.z, PI); return { eye: [a.x, P.height(a.x, a.z) + 2.2, a.z], at: [b.x, P.height(b.x, b.z) + 4, b.z], fov: 66, t: .05 }; }),
  'ski: arch': at(W => { const L = P.WAYS.ridge, a = L.at(682, 1), b = L.at(708); W.off(L.at(660).x, L.at(660).z, 0); return { eye: [a.x, P.height(a.x, a.z) + 2.2, a.z], at: [b.x, P.height(b.x, b.z) + 3, b.z], fov: 62, t: .05 }; }),
  'play: ski lift': at((W, D) => { W.off(D.seat.x, D.seat.z, 0); D.v.step = 3; D.sit(); for (let i = 0; i < 120 && !W.chair.on; i++) W.step(1 / 30, true); return { t: 11 }; }),
  'play: ski start': at((W, D) => { D.v.step = 0; D.v.dug = []; for (const h of D.heaps) h.done = false, h.k = 1; D.lift.want = D.lift.v = 0; W.off(-26.0, -18.2, atan2(-12.5, -12.8)); W.cam.snap(W.me); W.cam.pitch = -.10; return { t: .4 }; }),
  'ski: away': at((W, D) => { D.place('sun', 640, 0, 17); W.skis.wait = false; for (let i = 0; i < 110; i++) { W.input.move.x = Math.sin(i / 17) * .85; W.step(1 / 30, true); } W.input.move.x = -.8; const s = W.skis, a = s.ry; return { eye: [s.x + sin(a - .5) * 9, s.y + 2.6, s.z + cos(a - .5) * 9], at: [s.x - sin(a) * 6, s.y + .8, s.z - cos(a) * 6], fov: 52, t: .3 }; }),
  'ski: lines': at((W, D) => { drawn(W, D, 'sun', 5, 20, 1000); const a = P.WAYS.sun.at(560), b = P.WAYS.sun.at(640); W.off(a.x, a.z, 0); return { eye: [a.x + 30, P.height(a.x, a.z) + 20, a.z - 30], at: [b.x, P.height(b.x, b.z), b.z], fov: 60, t: .05 }; }),
  'play: ski dusk': at((W, D) => { const S = W.ski.skies; S.now = '-'; S.busy = false; S.go('torches', .05); S.finish(); D.dusk(); D.place('sun', 300, 0, 13); W.skis.wait = false; const L = P.WAYS.sun; for (let s = 10; s < 296; s += 1) { const q = L.at(s, Math.sin(s / 13) * 5); D.step_(q.x, q.z); } D.eve.head = D.eve.len - 6; W.input.move.x = .5; return { t: .8 }; }),
  'ski: torches': at((W, D) => { const S = W.ski.skies; S.now = '-'; S.busy = false; S.go('torches', .05); S.finish(); D.dusk(); const L = P.WAYS.sun; for (let s = 10; s < L.len - 2; s += 1) { const q = L.at(s, Math.sin(s / 13) * 5); D.step_(q.x, q.z); } D.eve.head = D.eve.len - 6; W.off(-7, 6, PI); D.eve.end = 1; D.eve.ring = 999; return { eye: [24, 28, 44], at: [-34, 33, -110], fov: 56, t: .2 }; })
};
void cos;
