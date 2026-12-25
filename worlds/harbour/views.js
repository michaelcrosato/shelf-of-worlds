// Viewpoints for tools/look.mjs and for the pictures the first screen shows
import { dock, homeward } from './boats.js';
import { LIGHT } from './plan.js';
const PI = Math.PI;
// the same place once the lamp is lit: k how far the evening has come, home: whether the boats are in
const dusk = (v, k = 1, home = true) => W => { W.lit = true; W.still = true; W.gold = false; W.n = 0; W.quest.items.forEach(i => { i.got = true; i.b.on = true; i.b.k = 1; }); W.quest.done = true; if (home) W.fleet.forEach(dock); W.e = k; W.light.evening(k, W, true); W.glow?.(k); return v; };
const V = {
  // two players (--two side): one at the wheel of the launch, the other on the bench behind
  two: W => { W.board(W.boat, true); Object.assign(W.boat, { x: -46, z: 34, ry: -2.2, v: 5 }); W.boat.rest?.(); W.cam.snap(W.me, W.boat.ry + PI); W.as(W.two, () => { W.board(W.along); W.cam.snap(W.me, W.boat.ry + PI - .7); }); return { t: .6 }; },
  cover: { eye: [.7, 3.9, 12.6], at: [-26, 4.9, -5.2], fov: 47 },
  start: { play: [12.5, 1, -PI / 2 - .14] },
  back: { eye: [-24, 3.2, -4], at: [14, 5, 1], fov: 56 },
  quay: { eye: [2.9, 2.8, -6.2], at: [6.0, 3.2, 14], fov: 58 },
  market: { eye: [4.6, 2.75, -9.8], at: [4.0, 2.7, -18.6], fov: 56 },
  nets: { eye: [6.4, 2.7, 17.6], at: [-6, 1.9, 24.4], fov: 54 },
  street: { eye: [15.4, 3.4, 1.1], at: [44, 8.2, .8], fov: 62 },
  down: { eye: [38.6, 9.0, .5], at: [10, 2.6, 1.0], fov: 50 },
  mole: { eye: [-39.5, 3.0, 27.6], at: [2, 3.6, 8], fov: 52 },
  head: { eye: [-24, 4, 6], at: [-52, 8, -21], fov: 50 },
  tower: { eye: [-40, 9, -8], at: [-52, 11, -21], fov: 60 },
  square: { eye: [44.9, 9.7, -.6], at: [55, 9.7, .6], fov: 62 },
  pier: { eye: [1.6, 3.1, 10.6], at: [-14, 1.0, 6.4], fov: 56 },
  sea: { eye: [-20, 1.9, 14], at: [-60, 0, 38], fov: 60 },
  isle: { eye: [-158, 2.6, -14], at: [-206, 4.5, -24], fov: 56 },
  cave: { eye: [-170, 2.3, 3], at: [-204, 2.6, 8], fov: 54 },
  incave: { eye: [-190, 2.6, 5.2], at: [-216, 3.2, 12], fov: 72 },
  bank: W => { W.board(W.boat, true); Object.assign(W.boat, { x: -143, z: -50, ry: -2.4, v: 0, thr: 0 }); W.boat.rest(); W.cam.snap(W.me, W.boat.ry + PI + .1); return { t: .3, eye: [-147.5, 2.0, -55.5], at: [-158, .6, -67.5], fov: 48 }; },
  ribs: { eye: [-157, 2.4, 60], at: [-172, 1.6, 71], fov: 56 },
  watch: { eye: [-198, 11.5, -24], at: [-215, 11, -38], fov: 60 },
  lookout: { play: [-214.2, -35.2, PI / 2 - .3, 12.25] },
  goat: { play: [-206, -31, -2.4], eye: [-204.6, 9.6, -29.8], at: [-211, 9.2, -34.5], fov: 46 },
  dolphins: W => { W.board(W.boat, true); Object.assign(W.boat, { x: -128, z: 30, ry: -1.7, v: 7, thr: 1 }); W.boat.rest(); W.input.value = k => k === 'go' ? 1 : 0; W.pod.next = 0; W.cam.snap(W.me, W.boat.ry + PI + .75); return { t: 7 }; },
  offshore: { eye: [-214, 15, -58], at: [-120, 0, -5], fov: 58 },
  aerial: { eye: [30, 46, 62], at: [-14, 0, -6], fov: 60 }
};
// and after dark, with the lanterns up and the crews on the square
const night = v => W => { dusk(v)(W); W.still = false; W.n = 1; W.swap = true; W.light.evening(1, W, true); W.glow?.(1); return v; };
// somewhere with a rod in hand: what the fish is doing
const angling = (at, st, o = {}) => W => { if (o.dark) night({})(W); W.me.busy = false; if (o.boat) { W.board(W.boat, true); Object.assign(W.boat, { x: at[0], z: at[1], ry: at[2], v: 0, thr: 0 }); W.boat.rest(); W.boat.seat(); } else Object.assign(W.me, { x: at[0], z: at[1], y: W.space.floor(at[0], at[1], 3), ry: at[2] }); W.cam.snap(W.me, at[2] + PI); W.rod.start(o.boat ? W.boat : null); const R = W.rod, m = W.me, k = R.o.kinds.find(q => q.id === (o.fish || 'stripe')); m.ry = at[2]; W.cam.yaw = at[2] + PI + (o.turn || 0); W.cam.pitch = .2; R.pow = .5; R.E.set(m.x + Math.sin(at[2]) * 8, 0, m.z + Math.cos(at[2]) * 8); R.fish = { k, cm: Math.round((k.cm[0] + k.cm[1]) / 2), kg: 1, u: .6, first: 1 }; if (st === 'wait') { R.go('wait'); R.wait = .9; R.nib = 1; R.from2 = 1; } if (st === 'play') { R.hook(W.input); R.d = 8; R.mode = o.jump ? 'jump' : 'run'; R.j = 0; R.mt = 9; R.T = .7; const v = W.input.value; W.input.value = q => q === 'reel' ? 1 : v(q); W.after(1, () => { W.input.value = v; }); } if (st === 'land') { R.d = 2; R.land(W.input); } return { t: o.t ?? .5 }; };
// the fleet on its way in, s metres along
const coming = (v, s) => W => { dusk(v, .75, false)(W); W.fleet.forEach(f => { f.done = false; f.away = true; f.route = null; f.b.visible = false; }); for (let i = 0; i < s; i++) W.fleet.forEach((f, k) => homeward(W, f, k, .1)); return v; };
export default { ...V, home: coming({ eye: [-41.2, 4.2, 29.6], at: [-70, 1.6, 10], fov: 50 }, 175), gallery: { play: [LIGHT.x + 2.4, LIGHT.z + .6, PI / 2 - .3, LIGHT.y + LIGHT.top + .06] }, path: { eye: [-14, 6.2, -33.6], at: [-48, 9, -24], fov: 52 }, beach: { eye: [-6, 2.2, -24.2], at: [-32, 1.4, -17], fov: 56 }, boat: W => { W.board(W.boat, true); Object.assign(W.boat, { x: -48, z: 12, ry: -1.0, v: 6 }); W.boat.rest(); return { play: [-48, 12, -1.0] }; },
  evecover: dusk(V.cover), evening: dusk(V.start), eveback: dusk(V.back), evequay: dusk(V.quay), evestreet: dusk(V.street), evehead: dusk(V.head), evepier: dusk(V.nets), evemole: dusk(V.mole),
  nightquay: night(V.quay), nightstart: night(V.start), nightsquare: night({ eye: [44.6, 9.6, 3.6], at: [51, 8.6, -.4], fov: 62 }), nightback: night(V.back), nightisle: W => { W.fire.on = true; W.fire.k = 1; return night({ eye: [-158, 4.6, -14], at: [-206, 6, -26], fov: 50 })(W); }, nightcover: night(V.cover),
  cast: angling([-13.0, 9, -PI / 2], 'wait'), jump: angling([-13.0, 9, -PI / 2], 'play', { fish: 'needle', jump: 1, t: .45 }), caught: angling([-13.0, 9, -PI / 2], 'land', { fish: 'bream', t: 1.6 }), boatfish: angling([-140, 40, -1.2], 'play', { boat: 1, fish: 'rib', t: .4 }), nightfish: angling([-21, -9.2, -PI / 2], 'land', { fish: 'moon', dark: 1, t: 1.6 }) };
