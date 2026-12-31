import { startShift } from './bar.js';
import { along, whereabouts } from './canal/plan.js';
// the canal quarter is built only when somebody comes near it: here all at once
const canal = (W, f) => { while (!W.canal.work(1e9)) { /* until it stands */ } if (W.mover !== W.feet) W.board(W.feet, true); return f(W, W.canal); };
// at: metres along the round, or [x, z, facing]. sec: how long she has been going
const boat = (at, sec = 1.6) => W => canal(W, (_, Q) => { const a = at === null ? null : Array.isArray(at) ? { x: at[0], z: at[1], ry: at[2] } : along(at); Q.punt && (Q.punt.hands = null); if (W.mover === Q.punt) W.off(-17, 9); Q.begin(a || undefined); Q.story.mode = 'round'; Q.gateK = 0; if (Q.dark) { Q.black(false, true); Q.flow(.1); Q.hush = 0; } const b = Q.punt; if (a) { b.vx = Math.sin(a.ry) * 4.2; b.vz = Math.cos(a.ry) * 4.2; b.thr = .9; b.hands = () => { if (Array.isArray(at)) return [.9, 0]; const p = along(whereabouts(b.x, b.z).s + 7), d = Math.atan2(p.x - b.x, p.z - b.z) - b.ry, e = Math.atan2(Math.sin(d), Math.cos(d)); return [.9, -e * 1.5]; }; } W.cam.snap(W.me); W.cam.pitch = .14; for (let i = 0; i < 12; i++) W.step(1 / 60, true); for (let i = 0; i < sec * 45; i++) { W.step(1 / 45, true); if (i > sec * 45 - 40) { W.R.time += 1 / 45; Q.wave(); } } return { t: .05 }; });
const door = id => W => canal(W, (_, Q) => { const d = Q.story.items.find(q => q.id === id), l = d.lot || { x: d.x, z: d.z, ry: d.ry || 0 }, k = id === 'pump' ? 7.2 : d.lot ? 4.6 : 5.5, up = id === 'pump' ? 2.4 : .9, q = along(whereabouts(d.x, d.z).s - 5.5); Q.begin(q); Q.story.mode = 'round'; Q.punt.hands = () => [0, 0]; for (let i = 0; i < 40; i++) { W.step(1 / 30, true); Q.wave(); } return { eye: [l.x + Math.sin(l.ry) * k + Math.cos(l.ry) * 1.4, .75, l.z + Math.cos(l.ry) * k - Math.sin(l.ry) * 1.4], at: [l.x, up, l.z], fov: 58, t: .6 }; });
const ring = (s, up = 1.5, back = 5, side = 0, look = 6, fov = 58, down = 0) => W => canal(W, () => { const a = along(s - back), b = along(s + look); return { eye: [a.x + Math.cos(a.ry) * side, up - 1.05, a.z - Math.sin(a.ry) * side], at: [b.x, up - 1.05 - down, b.z], fov, t: .6 }; });
const PI = Math.PI;
export default {
  // two players (--two side): in the street, and by the canal
  two: W => { W.off(0, 7, Math.PI); W.cam.snap(W.me); W.as(W.two, () => { W.off(-14.4, 1.2, -Math.PI / 2 - .5); W.cam.snap(W.me); }); return { t: .5 }; },
  cover: W => { if (W.mover !== W.feet) W.off(0, 6, PI); W.lit = true; W.fin = 1; W.light(1); W.off(-.15, 6.2, PI); return { eye: [.75, 1.35, 11.2], at: [-.45, 2.75, -4], fov: 50, t: 1 }; },
  start: { play: [0, 11.2, PI] },
  stalls: { eye: [1.6, 1.7, 3.6], at: [-3.6, 1.6, -3.2], fov: 56 },
  down: { eye: [0.4, 1.8, 8.5], at: [-0.4, 2.6, -14], fov: 56 },
  tanks: { eye: [0.6, 1.6, -0.6], at: [4.4, 1.2, -0.9], fov: 55 },
  hero: { eye: [1.3, 1.5, 8.9], at: [0, 1.0, 11.2], fov: 42 },
  alley: { eye: [-1.2, 1.7, 1.9], at: [-6, 1.5, 1.1], fov: 60 },
  counter: { eye: [-1.0, 1.9, -3.0], at: [-4.6, 1.1, -3.0], fov: 62 },
  passage: { play: [-7.6, 1.25, -PI / 2] },
  heron: { play: [-12.6, 1.6, -PI / 2] },
  quay: { eye: [-12.4, 1.75, 13.6], at: [-18.5, 1.6, -8], fov: 62 },
  north: { eye: [-15.2, 1.7, 5.5], at: [-21.5, 2.4, -16], fov: 60 },
  south: { eye: [-20.4, 2.5, -9.6], at: [-19.5, 1.0, 12], fov: 62 },
  shrine: { play: [-26.6, -10, -PI / 2] },
  raft: { play: [-18.3, 3.4, -1.9] },
  machines: { eye: [-15.6, 1.6, .9], at: [-11.6, 1.2, 1.0], fov: 70 },
  cat: W => { const c = W.cats.list[0]; W.off(c.x + 2.6, c.z - 1.2, -1.6); W.cam.snap(W.me); for (let i = 0; i < 30; i++) W.step(1 / 30, true); return { eye: [c.x + 1.3, .62, c.z - .5], at: [c.x, .16, c.z], fov: 32, t: .4 }; },
  fortune: { eye: [-13.6, 1.62, -2.2], at: [-11.9, 1.35, -2.6], fov: 46 },
  back: { play: [-14.4, 1.2, PI / 2] },
  shift: W => { startShift(W); W.input.move.x = 0; const B = W.bar; B.t = 40; for (let i = 0; i < 3; i++) B.come(); for (const g of B.people) if (g.state === 'in') { g.state = 'wait'; g.left = g.pat * (.9 - .3 * g.seat); Object.assign(g.p, { x: -2.62, z: [-4.4, -3, -1.5][g.seat], ry: -1.5, act: 'sit', speed: 0 }); } B.pots[0].s = 'ready'; B.pots[0].t = 7; B.pots[1].s = 'boil'; B.pots[1].t = 2; B.hold = new Set(['noodle', B.people[0].order?.[1] || 'amber']); W.me.z = -2.36; return { t: .4 }; },
  tower: W => { if (W.mover === W.bar) W.bar.stop(1); W.board(W.arcade, true); W.arcade.L = [0, 1, -2, 1, 0, 2, -1, 1]; return { t: .5 }; },
  lit: W => { if (W.mover !== W.feet) W.off(0, 6, PI); W.lit = true; W.fin = 1; W.light(1); return { eye: [2.2, 1.7, 4.4], at: [-3.2, 3.4, -5], fov: 60, t: 1 }; },
  // ---- the canal quarter
  // in the boat, under way, with her wake behind her
  b_landing: boat(null, 0), b_culvert: boat([-23.2, 27.5, -.25], 1.2), b_basin: boat([-34.6, 45.6, -.55], 1.6), b_market: boat([-44, 57, -1.2], 1), b_laundry: boat(38), b_pump: boat(57), b_low: boat(78, 1.1), b_dens: boat(92), b_kitchen: boat(129), b_gate: boat(147), b_stilts: boat(193), b_tree: boat(213), b_home: boat(247), b_quiet: boat([-72.6, 104.5, 2.5], 1.2),
  // the people who are waiting
  ...Object.fromEntries(['barber', 'laundry', 'pump', 'den', 'kitchen', 'stilts', 'ferry'].map(id => ['d_' + id, door(id)])),
  b_dark: W => { const r = boat(200)(W), Q = W.canal; Q.black(true, true); Q.flow(.1); Q.hush = 1; Q.story.mode = 'dark'; Q.story.string = []; for (let i = 0; i < 30; i++) { W.step(1 / 30, true); Q.wave(); } return r; },
  b_train: W => { const r = boat([-40, 50, -.15], .8)(W), Q = W.canal; Q.t = Math.ceil((Q.t + 24) / 46) * 46 - 24 + 7.6; W.step(1 / 60, true); return r; },
  c_culvert: W => canal(W, () => ({ eye: [-22.6, .5, 23], at: [-26, .3, 36], fov: 62, t: .6 })),
  c_basin: W => canal(W, () => ({ eye: [-34.8, 1.1, 48.6], at: [-46, 1.0, 66], fov: 64, t: .6 })),
  c_laundry: ring(30), c_pump: ring(62), c_dens: ring(84), c_dens2: ring(100), c_kitchens: ring(124), c_gate: ring(152), c_stilts: ring(188), c_blossom: ring(222), c_home: ring(250),
  c_quiet: W => canal(W, () => ({ eye: [-73, .6, 104], at: [-60, .4, 90], fov: 60, t: .6 })),
};
