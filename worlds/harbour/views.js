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
// ---- the storm, and the morning after it
const rough = (v, sky = 'storm') => W => { W.skies.go(sky, 0); W.skies.finish(); if (W.mover !== W.feet) W.off(12.5, 1, -PI / 2); W.me.busy = false; W.me.act = ''; return typeof v === 'function' ? v(W) : v; };
const helm = (x, z, ry, v, o = {}) => W => { W.board(W.boat, true); Object.assign(W.boat, { x, z, ry, v, thr: v / 8 }); W.boat.rest(); W.cam.snap(W.me, ry + PI + (o.turn || 0)); const go = W.input.value; W.input.value = k => k === 'go' ? .8 : go(k); W.after((o.t || 1.5) + 1, () => { W.input.value = go; }); return { t: o.t || 1.5, ...o.v }; };
// a part of the story, with the launch somewhere in it
const part = (step, f, v) => W => { W.skies.go('storm', 0); W.skies.finish(); W.input.held = () => false; W.storm.start(step); W.tasks.length = 0; f?.(W, W.boat, W.storm.tow.b); return typeof v === 'function' ? v(W) : v; };
const put = (b, x, z, ry, v = 0) => { Object.assign(b, { x, z, ry, v, thr: v / 8 }); b.rest?.(); }, drive = (W, k = .8) => { const go = W.input.value; W.input.value = q => q === 'go' ? k : go(q); W.after(9, () => { W.input.value = go; }); };
const S = {
  smake: part('ready', W => { const m = W.storm.moor[1]; m.n = 1; W.me.x = m.stand[0]; W.me.z = m.stand[1]; W.me.ry = PI / 2 + PI; W.cam.snap(W.me, .7); }, { t: 1.2 }), slan: part('ready', null, { eye: [4.4, 2.9, 1.2], at: [1.2, 3.1, 6.6], fov: 54, t: 1.3 }), spost: part('ready', W => { for (const h of W.storm.hang) W.storm.bring(h); }, { eye: [3.6, 2.9, 14.4], at: [1.1, 2.1, 11.6], fov: 50 }),
  sdark: part('lamp', W => { W.storm.lamp = 0; W.storm.spin = 0; }, { eye: [-12, 4.2, 4], at: [-52, 9, -21], fov: 54 }), stop: part('lamp', W => { W.storm.at = 2; W.storm.kindle = 1; W.storm.lamp = 1; W.storm.spin = 0; W.storm.turn = -1.9; Object.assign(W.me, { x: LIGHT.x - 2.6, z: LIGHT.z + .4, y: LIGHT.y + LIGHT.top + .06, ry: -PI / 2 }); W.cam.snap(W.me); W.storm.signal(); W.storm.flare = 2.6; }, { t: .4 }),
  snear: part('out', (W, b) => { W.board(b, true); put(b, -158, 31, -PI / 2 + .25, 2); W.cam.snap(W.me, b.ry + PI + .35); }, { t: 1.6 }), sthrow: part('out', (W, b, o) => { W.board(b, true); put(b, o.x + 9, o.z - 1.5, -PI / 2 - .5); W.storm.at = 1; W.each(() => (W.storm.within() < 15 && W.spots.list.find(q => q.label === 'Throw the line').use(), true)); const h = W.input.held; W.input.held = q => q === 'swing' || h(q); W.after(9, () => { W.input.held = h; }); }, { t: 1.5 }),
  stow: part('tow', (W, b) => { drive(W); W.cam.snap(W.me, b.ry + PI + 2.5); }, { t: 2.6 }), stow2: part('tow', (W, b, o) => { put(b, -118, 36, PI / 2, 4); Object.assign(o, { x: -129.5, z: 37, ry: PI / 2, vx: 4 }); drive(W); }, { t: 2.2, eye: [-121, 3.4, 25], at: [-122, .8, 37], fov: 56 }),
  smouth: part('tow', (W, b, o) => { put(b, -70, 9, PI / 2, 5); Object.assign(o, { x: -81, z: 10, ry: PI / 2, vx: 5 }); W.storm.line.p[0].y = -60; W.storm.fast(); drive(W); W.storm.mouth = 1; W.storm.mt = 9; W.cam.snap(W.me, b.ry + PI + .2); }, { t: 3.4 }), smouth2: part('tow', (W, b, o) => { put(b, -70, 9, PI / 2, 5); Object.assign(o, { x: -81, z: 10, ry: PI / 2, vx: 5 }); W.storm.line.p[0].y = -60; W.storm.fast(); drive(W); W.storm.mouth = 1; W.storm.mt = 9; }, { t: 3.6, eye: [-37, 4.6, 24.6], at: [-54, 1.6, 7], fov: 54 }),
  spuffin: part('out', (W, b, o) => { W.board(b, true); put(b, o.x + 7, o.z - 3, -PI / 2 - .4); }, W => { const o = W.storm.tow.b, y = W.sea.at(o.x, o.z)[0]; return { t: .5, eye: [o.x - 4.6, W.sea.at(o.x - 4.6, o.z + 3.4)[0] + 2.0, o.z + 3.4], at: [o.x, y + .7, o.z], fov: 50 }; }),
  sbreak: rough(W => { for (const x of [-10, -20, -31]) { W.squall.burst(x, 1, 31.2, 1, 9, -1.6, 9, 1.6, 2.4); W.squall.burst(x + 2, 1, 31.2, 1, 7, -1.6, 7, 1.3, 2.2); } return { t: .55, eye: [-2.4, 3.1, 25.6], at: [-30, 4.2, 27.6], fov: 60 }; }),
  cmorning: W => { rough({}, 'storm')(W); W.storm.start('home'); W.skies.go('clear', 0); W.skies.finish(); W.storm.over(); W.tasks.length = 0; W.storm.placed = 0; W.me.x = 2; W.me.z = 14; return { t: .6, eye: [-3.4, 3.0, 13.6], at: [-11, 1.5, 8.6], fov: 54 }; },
  sflash: part('out', (W, b) => { W.board(b, true); put(b, -158, 31, -PI / 2 + .25, 2); W.cam.snap(W.me, b.ry + PI + 1.2); W.storm.Q.strike({ yaw: -PI / 2 - .1, seconds: 3 }); W.storm.Q.flashT = -1.5; }, { t: 1.55 }),
  ssoup: part('home', W => { W.storm.soup(); }, { t: 1.2 }), swatch: rough(W => { W.me.y = LIGHT.y + LIGHT.top + .1; W.storm.watch(); W.storm.Q.strike({ yaw: -PI / 2 - .25, seconds: 3 }); W.storm.Q.flashT = -.55; return { t: .6 }; }),
  sstart: rough({ play: [12.5, 1, -PI / 2 - .14] }), squay: rough({ eye: [2.9, 2.8, -6.2], at: [6.0, 3.2, 14], fov: 58 }), smole: rough({ eye: [-24, 3.6, 25.6], at: [-60, 4.5, 20], fov: 62 }), ssea: rough({ eye: [-70, 3.4, 20], at: [-110, 1.0, 26], fov: 60 }), shome: rough({ eye: [-88, 3.6, 22], at: [-50, 5, 2], fov: 58 }), sout: rough(helm(-80, 16, -PI / 2, 5)), sback: rough(helm(-96, 14, PI / 2, 5, { t: 2.4 })), scover: rough({ eye: [.7, 3.9, 12.6], at: [-26, 4.9, -5.2], fov: 47 }), sisle: rough({ eye: [-150, 4, 38], at: [-196, 3, 12], fov: 56 }),
  cstart: rough({ play: [12.5, 1, -PI / 2 - .14] }, 'clear'), ccover: rough({ eye: [.7, 3.9, 12.6], at: [-26, 4.9, -5.2], fov: 47 }, 'clear'), csea: rough({ eye: [-62, 3.4, 40], at: [-20, 5, -4], fov: 58 }, 'clear')
};
// somewhere with a rod in hand: what the fish is doing
const angling = (at, st, o = {}) => W => { if (o.dark) night({})(W); W.me.busy = false; if (o.boat) { W.board(W.boat, true); Object.assign(W.boat, { x: at[0], z: at[1], ry: at[2], v: 0, thr: 0 }); W.boat.rest(); W.boat.seat(); } else Object.assign(W.me, { x: at[0], z: at[1], y: W.space.floor(at[0], at[1], 3), ry: at[2] }); W.cam.snap(W.me, at[2] + PI); W.rod.start(o.boat ? W.boat : null); const R = W.rod, m = W.me, k = R.o.kinds.find(q => q.id === (o.fish || 'stripe')); m.ry = at[2]; W.cam.yaw = at[2] + PI + (o.turn || 0); W.cam.pitch = .2; R.pow = .5; R.E.set(m.x + Math.sin(at[2]) * 8, 0, m.z + Math.cos(at[2]) * 8); R.fish = { k, cm: Math.round((k.cm[0] + k.cm[1]) / 2), kg: 1, u: .6, first: 1 }; if (st === 'wait') { R.go('wait'); R.wait = .9; R.nib = 1; R.from2 = 1; } if (st === 'play') { R.hook(W.input); R.d = 8; R.mode = o.jump ? 'jump' : 'run'; R.j = 0; R.mt = 9; R.T = .7; const v = W.input.value; W.input.value = q => q === 'reel' ? 1 : v(q); W.after(1, () => { W.input.value = v; }); } if (st === 'land') { R.d = 2; R.land(W.input); } return { t: o.t ?? .5 }; };
// the fleet on its way in, s metres along
const coming = (v, s) => W => { dusk(v, .75, false)(W); W.fleet.forEach(f => { f.done = false; f.away = true; f.route = null; f.b.visible = false; }); for (let i = 0; i < s; i++) W.fleet.forEach((f, k) => homeward(W, f, k, .1)); return v; };
export default { ...V, ...S, home: coming({ eye: [-41.2, 4.2, 29.6], at: [-70, 1.6, 10], fov: 50 }, 175), gallery: { play: [LIGHT.x + 2.4, LIGHT.z + .6, PI / 2 - .3, LIGHT.y + LIGHT.top + .06] }, path: { eye: [-14, 6.2, -33.6], at: [-48, 9, -24], fov: 52 }, beach: { eye: [-6, 2.2, -24.2], at: [-32, 1.4, -17], fov: 56 }, boat: W => { W.board(W.boat, true); Object.assign(W.boat, { x: -48, z: 12, ry: -1.0, v: 6 }); W.boat.rest(); return { play: [-48, 12, -1.0] }; },
  evecover: dusk(V.cover), evening: dusk(V.start), eveback: dusk(V.back), evequay: dusk(V.quay), evestreet: dusk(V.street), evehead: dusk(V.head), evepier: dusk(V.nets), evemole: dusk(V.mole),
  nightquay: night(V.quay), nightstart: night(V.start), nightsquare: night({ eye: [44.6, 9.6, 3.6], at: [51, 8.6, -.4], fov: 62 }), nightback: night(V.back), nightisle: W => { W.fire.on = true; W.fire.k = 1; return night({ eye: [-158, 4.6, -14], at: [-206, 6, -26], fov: 50 })(W); }, nightcover: night(V.cover),
  cast: angling([-13.0, 9, -PI / 2], 'wait'), jump: angling([-13.0, 9, -PI / 2], 'play', { fish: 'needle', jump: 1, t: .45 }), caught: angling([-13.0, 9, -PI / 2], 'land', { fish: 'bream', t: 1.6 }), boatfish: angling([-140, 40, -1.2], 'play', { boat: 1, fish: 'rib', t: .4 }), nightfish: angling([-21, -9.2, -PI / 2], 'land', { fish: 'moon', dark: 1, t: 1.6 }) };