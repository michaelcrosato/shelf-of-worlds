// Places to stand for a picture (see tools/look.mjs). Each is { eye, at, fov } for a free camera, { play } for the view you have in the game,
// or a flight: where the wing is, which way it goes, and what the stick does for t seconds.
import { callWhale } from './ship.js';
import { spot } from './courses.js';
import { feast } from './supper.js';
const PI = Math.PI;
const down = W => { W.trial?.stop?.(true); W.dining?.leave(true); if (W.mover !== W.feet) W.board(W.feet, true); W.input.move.x = W.input.move.y = 0; W.wingrig.k = 0; W.wingrig.update(0, null); W.trail.clear(); };
const still = v => W => { down(W); return { ...v }; };
const fly = (x, y, z, ry, o = {}) => W => { down(W); W.wing.start({ x, y, z, ry, v: o.v ?? 19, open: 1, pitch: o.pitch ?? -.06 }); W.board(W.wing, true); W.wing.v = o.v ?? 19; W.wing.roll = (o.mx || 0) * 1.0; W.wingrig.k = 1; W.cam.snap({ x, y: y - .95, z, ry }, o.yaw === undefined ? undefined : ry + PI + o.yaw); if (o.cam !== undefined) W.cam.pitch = o.cam; W.input.move.x = o.mx || 0; W.input.move.y = o.my || 0; return { t: o.t ?? 1.0, ...(o.eye ? { eye: o.eye, at: o.at, fov: o.fov } : {}) }; };
const near = (W, id, d, up, a) => { down(W); const r = W.cup.racers.find(q => q.id === id), y = r.gy, k = r.ry + a; for (let i = 0; i < 8; i++) r.update(1 / 30, W.cup); return { t: 0, eye: [r.x + Math.sin(k) * d, y + up, r.z + Math.cos(k) * d], at: [r.x, y + (id === 'nana' || id === 'crumb' ? 2.2 : id === 'goose' ? .5 : 1.2), r.z], fov: 52 }; };
// in the middle of a race: how far along you are, and where the others are against you [who: metres ahead, to the left, higher]
const race = (id, s, off, o = {}) => W => {
  down(W); if (o.sky) { W.skies.go('dusk', 0); W.skies.finish(); } W.cup.start(id); W.cup.sky = null; const T = W.trial, C = T.C, c = W.cup; if (o.sky) Object.assign(W.whale, W.whale.stay); if (o.hold) { T.count = o.hold; for (let i = 0; i < 6; i++) W.step(1 / 30, true); return { t: 0, ...(o.eye ? { eye: o.eye, at: o.at, fov: o.fov } : {}) }; } T.count = 0; for (let i = 0; i < 4; i++) W.step(1 / 60, true); if (o.run) { for (let i = 0; i < o.run * 30; i++) W.step(1 / 30, true); return { t: 0 }; }
  const at = s => { let i = 0; while (i < C.n - 2 && C.S[i + 1] < s) i++; return spot(C, i + (s - C.S[i]) / (C.S[i + 1] - C.S[i]), {}); }, p = at(s), ry = Math.atan2(p.tx, p.tz); W.wing.start({ x: p.x + Math.cos(ry) * (o.a || 0), y: p.y + (o.b || 0), z: p.z - Math.sin(ry) * (o.a || 0), ry, v: 23, open: 1, pitch: Math.asin(p.ty) * .8 }); W.board(W.wing, true); W.wing.v = 23; W.wingrig.k = 1; W.wing.open = 1; T.k = C.S.findIndex(v => v >= s); T.n = Math.max(0, C.gates.findIndex(g => g.s > s)); T.was = null; T.t = s / 21; c.t = T.t;
  for (const q of c.crew) { const [f, a, b] = off[q.id] || [-60, 0, 0]; Object.assign(q, { state: 'air', flying: true, s: s + f, a, b, va: 0, vb: 0, v: 22, u: 0, open: 1, run: 0, side: a, up: b, slipT: 9, gate: C.gates.findIndex(g => g.s > s + f), o: at(s + f), ry: Math.atan2(at(s + f).tx, at(s + f).tz) }); } W.cam.snap({ x: p.x, y: p.y - .95, z: p.z, ry }); W.input.move.x = o.mx || 0; W.input.move.y = 0; for (let i = 0; i < (o.t ?? .5) * 30; i++) W.step(1 / 30, true); if (o.cam) W.cam.pitch = o.cam; if (o.side) { const w = W.wing, S = Math.sin(w.ry), K = Math.cos(w.ry), [a, b, f, d] = o.side; return { t: 0, eye: [w.x + K * a + S * f, w.y + b, w.z - S * a + K * f], at: [w.x + S * d, w.y, w.z + K * d], fov: o.fov || 54 }; } return { t: .04 };
};
const PACK = { vesper: [22, 2, 0], nana: [15, -5, 1.5], goose: [12, 5.5, 2], twins: [28, -9, -1], crumb: [36, 7, 2] };
export default {
  cover: W => { fly(-22, 34, 120, 2.95, { mx: .55, v: 26, t: .1 })(W); for (let i = 0; i < 22; i++) W.step(1 / 30, true); const w = W.wing, s = Math.sin(w.ry), c = Math.cos(w.ry); return { t: 0, eye: [w.x - s * 7.5 - c * 5.2, w.y + 1.0, w.z - c * 7.5 + s * 5.2], at: [w.x + s * 30 + c * 6, w.y - 3.5, w.z + c * 30 - s * 6], fov: 52 }; },
  start: still({ play: [0, 241, PI] }),
  // the end of the round: the whale goes by the ramp, and every lamp in the town and the old tree is lit
  whale: W => { down(W); W.me.x = 0; W.me.z = 222; W.me.y = W.space.floor(0, 222, 9); W.me.ry = PI; W.cam.snap(W.me); callWhale(W); for (let i = 0; i < 22 * 30; i++) W.step(1 / 30, true); return { t: 0, play: [0, 222, PI], pitch: .05 }; },
  whaleside: W => { const B = W.whale; return { t: 0, eye: [W.me.x - 3, W.me.y + 3.5, W.me.z + 8], at: [B.x, B.y, B.z], fov: 60 }; },
  lanterns: W => { down(W); W.lit.tree = W.lit.town = 1; for (let i = 0; i < 90; i++) W.step(1 / 30, true); return { t: 0, eye: [60, 19.5, 164], at: [64.5, 25, 146], fov: 62 }; },
  evening: W => { down(W); return { t: 0, eye: [118, 18.5, -170], at: [130, 19, -196], fov: 64 }; },
  ramp: still({ play: [0, 219, PI] }),
  fly: fly(4, 26, 150, PI, { t: 1.2 }),
  turn: fly(-60, 30, 40, 2.5, { mx: 1, v: 24, t: 1.0 }),
  dive: fly(70, 30, 70, 2.9, { my: -1, v: 28, t: .8 }),
  through: fly(-12, 11, 40, PI, { t: 1.6 }),
  river: fly(33, 34, 90, 2.9, { v: 24, t: 1.0 }),
  land: fly(80, 32.6, 46, PI + .1, { v: 12, my: .3, t: .5 }),
  cloud: fly(-20, -52, 180, -2.4, { v: 24, t: .7 }),
  farmer: still({ play: [-101, 104, -.9] }),
  mill: still({ play: [84, 33, 1.9] }),
  ruins: still({ play: [-10, 9, PI - .2] }),
  square: still({ play: [126, -170, PI + .1] }),
  dome: still({ play: [-114, -126, -2.4] }),
  swing: still({ play: [66, 158, -2.9] }),
  bridge: still({ play: [90, -165, -1.05, 12.2] }),
  wide: still({ eye: [0, 22, 262], at: [-6, 4, 0], fov: 58 }),
  arch: still({ eye: [18, 10, 62], at: [-12, 14, -14], fov: 60 }),
  farm: still({ eye: [-60, 16, 140], at: [-122, -6, 96], fov: 56 }),
  falls: still({ eye: [48, 24, 86], at: [92, 14, 30], fov: 58 }),
  town: still({ eye: [92, 40, -120], at: [140, 14, -196], fov: 58 }),
  ship: still({ eye: [158, 30, -190], at: [203, 27, -243], fov: 60 }),
  peak: still({ eye: [-60, 58, -90], at: [-134, 56, -152], fov: 58 }),
  tree: still({ eye: [30, 22, 182], at: [64, 22, 150], fov: 56 }),
  under: still({ eye: [-60, -52, 60], at: [-10, -10, -14], fov: 66 }),
  sea: still({ eye: [-40, -40, 120], at: [-300, -70, -60], fov: 62 }),
  high: still({ eye: [120, 120, 300], at: [0, -20, -20], fov: 60 }),
  // two players (tools/look.mjs sky --two side): wing by wing, and one of them down on the grass
  two: W => { const put = (x, y, z, ry, mx) => { W.wing.start({ x, y, z, ry, v: 21, open: 1, pitch: -.05 }); W.board(W.wing, true); W.wing.v = 21; W.wingrig.k = 1; W.cam.snap({ x, y: y - .95, z, ry }); W.input.move.x = mx; }; put(-6, 30, 120, 2.95, .35); W.as(W.two, () => put(5, 32, 112, 2.95, .2)); return { t: 1.0 }; },
  apart: W => { down(W); W.off(0, 226, PI); W.cam.snap(W.me); W.as(W.two, () => { W.wing.start({ x: 62, y: 26, z: 112, ry: 2.6, v: 20, open: 1, pitch: -.05 }); W.board(W.wing, true); W.wing.v = 20; W.wingrig.k = 1; W.cam.snap({ x: 62, y: 25, z: 112, ry: 2.6 }); }); return { t: .8 }; },
  // the Cloud Cup
  cupline: race('roots', 0, {}, { hold: .6 }), cupsweep: race('roots', 0, {}, { hold: 2.9 }), cupsweep2: race('roots', 0, {}, { hold: 2.0 }),
  cuprow: race('roots', 0, {}, { hold: 1.6, eye: [-17, 9.2, 204], at: [2, 4.6, 220], fov: 58 }),
  cupleap: race('roots', 0, {}, { run: 2.5 }),
  cuppack: race('roots', 150, PACK),
  cupside: race('roots', 1030, { vesper: [7, 4, 1], nana: [12, -3, 2], goose: [4, 7, 1], twins: [-3, 9, -1], crumb: [15, 5, -2] }, { side: [-13, 3.5, 12, 4] }),
  cuparch: race('roots', 1366, PACK), cuproots: race('roots', 1668, PACK), cupend: race('roots', 2024, PACK),
  cupcloud: race('breath', 545, PACK), cupwhite: race('breath', 330, PACK), cupfalls: race('breath', 800, PACK),
  cupnight: race('lantern', 175, PACK, { sky: 1 }), cupwhale: race('lantern', 326, PACK, { sky: 1 }), cuptown: race('lantern', 1080, PACK, { sky: 1 }),
  company: W => { fly(-30, 30, 110, 2.7, { v: 19, t: .1 })(W); W.company.calm = 6; for (let i = 0; i < 100; i++) { W.wing.y = 30; W.wing.v = 19; W.step(1 / 30, true); } return { t: .05 }; },
  scrap: W => { fly(0, 26, 130, 2.8, { v: 19, t: .1 })(W); const q = W.scraps.L[0], w = W.wing; for (let i = 0; i < 30; i++) W.step(1 / 30, true); Object.assign(q, { x: w.x + w.vx * .55, y: w.y + .4, z: w.z + w.vz * .55, r: 4.4, k: 1, gone: 0 }); for (let i = 0; i < 40 && !(q.gone > .3); i++) { W.wing.y = 26; q.k = 1; W.step(1 / 30, true); } return { t: 0 }; },
  storm: still({ eye: [60, 40, 60], at: [400, 60, -150], fov: 60 }),
  // the board by the ramp, and where the others wait
  board: still({ play: [2.6, 230.5, 2.75] }),
  vesper: W => near(W, 'vesper', 5.5, 2.2, .7), nana: W => near(W, 'nana', 8, 2.6, .5), twins: W => near(W, 'twins', 6, 2.2, -.5), crumb: W => near(W, 'crumb', 9, 2.4, .7), goose: W => near(W, 'goose', 3, 1.1, .5),
  photo: W => { race('roots', 2030, { vesper: [4, 5, 1], nana: [-4, -6, 1], goose: [2, -3, 2], twins: [-9, 8, 0], crumb: [-13, 1, 2] })(W); const G = W.trial.C.gates.at(-1), s = Math.sin(G.ry), k = Math.cos(G.ry), w = W.wing; for (let i = 0; i < 40 && W.trial?.on && (w.x - G.x) * s + (w.z - G.z) * k < -1; i++) W.step(1 / 30, true); return { t: 0, eye: [G.x - k * 21 + s * 13, G.y + 3.5, G.z + s * 21 + k * 13], at: [w.x, w.y + .4, w.z], fov: 46 }; },
  supper: W => { down(W); W.skies.go('dusk', 0); W.skies.finish(); feast(W); W.dining.t = 6; for (let i = 0; i < 40; i++) W.step(1 / 30, true); W.whiteK = 0; for (let i = 0; i < 20; i++) W.step(1 / 30, true); return { t: 0 }; },
  suppertable: W => ({ t: 0, eye: [60.6, 19.4, 153.4], at: [65.0, 17.9, 157.2], fov: 56 })
};
