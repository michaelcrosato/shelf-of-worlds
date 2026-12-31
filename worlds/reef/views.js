// Places to stand for a picture (see tools/look.mjs). Each is { eye, at, fov } for a free camera or { play } for the view you have in the game.
import { world } from './ship.js';
import { diveNow } from './dives.js';
const PI = Math.PI;
// in Pudding: put her somewhere, looking some way, and let a moment pass. o: { y, ry, yaw, pitch, lamps, zoom, n (how far the story is), t, eye, at, fov }
const sub = (x, y, z, o = {}) => W => { diveNow(W, o.n ?? 0); const S = W.sub; S.put(x, y, z, o.ry ?? PI); S.lamps = S.k = o.lamps ?? 1; W.dive.lit = 1; W.dusk = 1 - S.k; W.cam.zoom = o.zoom || 1; W.cam.snap(S, S.ry + PI + (o.yaw || 0)); W.cam.pitch = o.pitch ?? .2; W.dive.veil = 0; W.pud.drip = o.wet || 0; const v = o.go?.(W, S) || {}; return { t: o.t ?? 1.2, eye: o.eye, at: o.at, fov: o.fov, ...v }; };
// the last shell is turned, and then so many seconds later
const finaleAt = s => sub(-12.5, -117, -299.5, { ry: PI - .8, n: 2, lamps: 0, go: (W, S) => { W.dive.st.n = 3; W.finale(W); W.dive.duck = 60; for (let i = 0; i < s * 30; i++) { W.lamps.length = 0; W.step(1 / 30, true); W.under.update(1 / 30, W.R.camera, W.lamps); } return { t: .05 }; } });
export default {
  // two players (--two side): side by side over the reef
  two: W => { for (const [p, x, z, ry] of [[W.first, 4, 34, 3.4], [W.two, 7, 30, 3.0]]) W.as(p, () => { const m = W.me; m.x = x; m.z = z; m.y = -4.6; m.ry = ry; W.swim.vx = W.swim.vy = W.swim.vz = 0; W.input.move.y = -.8; W.cam.snap(m, ry + Math.PI); }); return { t: 1 }; },
  start: { play: [3.4, 37.4, 2.62, -3.7] },
  // the diver and the turtle over the edge of the reef, with the sun coming down through the window in the surface
  // The cover: the diver swims from a coral head to Pudding, who hangs in the open water
  cover: W => { const S = W.sub, m = W.me, s = W.swim; W.dive.free = true; S.put(-6.9, -2.75, 20.3, 1.2); S.lamps = 0; Object.assign(m, { x: -8, y: -4.3, z: 23.6, ry: 2, tread: 0, phase: 2 }); s.out = s.leap = false; s.vx = Math.sin(m.ry) * 2.4; s.vy = .5; s.vz = Math.cos(m.ry) * 2.4; s.pitch = m.rx = 1.35; W.input.move.y = 0;
    return { t: .12, eye: [-5.15, -5.3, 26.9], at: [-12.6, -3.15, 17.5], fov: 62 }; },
  garden: { eye: [9, -3.6, 29], at: [-2, -5, 8], fov: 60 },
  up: { eye: [2, -7, 26], at: [6, 0, 20], fov: 70 },
  crest: { eye: [2.5, -2.6, -13.5], at: [14, -7.5, -5], fov: 64 },
  wall: { eye: [13, -13, -27], at: [-2, -9.5, -8], fov: 62 },
  cave: { eye: [-29, -17, -26], at: [-21, -12, -9], fov: 62 },
  chamber: { eye: [-24.2, -13.4, -13.2], at: [-22.2, -14.0, -8.5], fov: 74 },
  kelp: { eye: [22, -20, -36], at: [36, -13, -44], fov: 62 },
  wreck: { eye: [-26, -18.6, -40], at: [-34, -23, -46], fov: 60 },
  ruins: { eye: [2, -14, -16], at: [0, -22, -44], fov: 62 },
  temple: { eye: [0, -20.4, -46.4], at: [0, -19.7, -62], fov: 62 },
  mosaic: { eye: [5, -14, -36], at: [0, -23, -43], fov: 60 },
  above: { eye: [14, 3.4, 48], at: [-14, -1, 30], fov: 60 },
  // the second ledge: the ship from the edge, from beside, inside her, the springs, the dark
  edge: { play: [2, -72, PI, -27], eye: [1, -23.5, -71], at: [4, -29, -104], fov: 66 },
  ship: { play: [-14, -84, PI, -28], eye: [-15, -28, -86], at: [6, -28, -106], fov: 64 },
  side: { play: [22, -92, PI, -29], eye: [21, -29, -90], at: [4, -29.5, -105], fov: 62 },
  hold: W => { const p = world(1.0, 2.6, 8.8), q = world(-.6, 2.4, -6); W.me.x = q[0]; W.me.y = q[1] - .95; W.me.z = q[2]; return { play: [q[0], q[2], 0, q[1] - .95], eye: p, at: q, fov: 78, t: .3 }; },
  cabin: W => { const p = world(2.3, 6.6, -9.6), q = world(-.8, 5.4, -15.6); W.chest.open = true; return { play: [q[0], q[2] , 0, q[1]], eye: p, at: q, fov: 72, t: 1.4 }; },
  stern: W => { const p = world(6.4, 8.4, -27), q = world(0, 5.2, -15); return { play: [p[0], p[2], 0, p[1] - 3], eye: p, at: q, fov: 58 }; },
  vents: { play: [-24, -96, PI, -33], eye: [-24.5, -30.5, -92.5], at: [-33.5, -32.2, -100.5], fov: 58 },
  lens: W => { const a = W.life.turtle.list[0].p, x = a.x + 2.1, z = a.z - .6, y = a.y - 1.2, yaw = Math.atan2(x - a.x, z - a.z); Object.assign(W.me, { x, y, z }); if (!W.lens.on) W.board(W.lens, true); W.cam.snap(W.me, yaw); W.cam.pitch = 0; return { t: .1 }; },
  run: W => { const T = W.trials[0]; if (W.mover !== W.swim) W.board(W.swim, true); T.start(); for (let i = 0; i < 100; i++) W.step(1 / 30, true); for (let i = 0; i < 30 * 15.6; i++) W.step(1 / 30, true); return { t: .1, play: null }; },
  dive: W => { for (let i = 0; i < 30 * 23.6; i++) W.step(1 / 30, true); return { t: .1 }; },
  vent: { play: [-36, -97, PI, -33], eye: [-29.0, -30.6, -94.5], at: [-33.6, -31.9, -100.5], fov: 56 },
  host: W => { const h = W.host.at; Object.assign(W.me, { x: h.x + 1.2, y: h.y - 1.2, z: h.z + 5.0, ry: PI }); return { eye: [h.x + 2.2, h.y - .6, h.z + 9.5], at: [h.x, h.y + .2, h.z], fov: 66, t: 2.5 }; },
  kites: W => { const a = W.life.kite.list[0].p; return { eye: [a.x + 4.2, a.y + 2.6, a.z + 4.4], at: [a.x, a.y, a.z], fov: 50, t: 0 }; },
  octopus: W => { const O = W.octo.p, q = world(-1.0, 5.3, -5.4), e = world(-2.7, 6.3, -4.4); Object.assign(W.me, { x: q[0], y: q[1] - .5, z: q[2] }); W.octo.calm = 7; W.octo.st = 'watch'; W.octo.t = 2; return { eye: e, at: [O.x, O.y + .4, O.z], fov: 50, t: .5 }; },
  deck: W => { const e = world(-2.6, 8.6, 7.0), q = world(.6, 5.6, -9); return { eye: e, at: q, fov: 66 }; },
  breach: W => { const e = world(12.5, 4.0, 5.5), q = world(0, 2.4, 1.5); return { eye: e, at: q, fov: 60 }; },
  dark: { play: [0, -132, PI, -40], eye: [2, -40, -134], at: [-6, -58, -164], fov: 70 },
  // Pudding over the gardens, with the diver leading the way
  // the diver from close by, low over the sand
  diver: W => { const m = W.me, s = W.swim; Object.assign(m, { x: 3, z: 33, y: W.space.height(3, 33) - .1, ry: PI, tread: 0, phase: 1.2 }); s.out = s.leap = false; s.vz = -3; s.vx = 0; s.vy = 0; s.pitch = m.rx = 1.5; W.input.move.y = -1; W.cam.snap(m); W.cam.pitch = 0; W.input.held = k => k === 'run'; for (let i = 0; i < 26; i++) W.step(1 / 30, true); W.input.held = () => false; W.input.move.y = 0; return { t: .03, eye: [m.x + 1.9, m.y + 1.5, m.z + 1.9], at: [m.x, m.y + .75, m.z + .3], fov: 48 }; },
  // the lamp's ring of light on its way through the ruins
  ring: W => { W.quest.items.forEach(i => { i.flash = 1; }); W.under.sound(0, -20, -30); W.under.ping = 14; return { t: .02, eye: [4, -13, -19], at: [-2, -21, -44], fov: 64 }; },
  // down in Pudding: under the boat, over the edge, the wall, the glass, the springs, the bones, the valley with the lamps out, the hollow
  pudding: W => { W.awake = true; W.dive.free = true; W.boat.position.x = 7.5; return { eye: [3.2, -3.3, 37.2], at: [7.4, -2.5, 34], fov: 56, t: .6 }; },
  launch: sub(2, -14, -129, { yaw: .5, pitch: .1, lamps: 0 }), bluewall: sub(-6, -50, -151, { ry: .5, yaw: .5, pitch: .06, t: 1.5 }), lilies: sub(-13, -62, -152, { ry: .35, yaw: -.5, pitch: .12, t: 1.5 }),
  forest: sub(-3, -78.5, -158, { yaw: -.35, pitch: .10, t: 1.5 }), shell: sub(-5.5, -78.2, -164.5, { ry: -2.6, yaw: .5, pitch: .16, t: 1.5 }), window: sub(1, -79, -160, { zoom: .62, pitch: -.04, wet: .5, t: 1.5 }),
  sonar: sub(4, -80, -168, { ry: 2.7, pitch: .12, lamps: 0, t: .3, go: (W, S) => { W.under.sonar(S.x, S.y, S.z, { speed: 30, fade: .07, k: 1 }); W.under.son = 34; } }),
  springs: sub(-12, -92, -207, { ry: -2.5, yaw: .3, pitch: .10, n: 1, t: 4 }), bones: sub(4, -97.5, -202, { ry: -2.75, yaw: .45, pitch: .22, n: 1, t: 1.5 }), answer: sub(3, -72, -160, { ry: 2.9, pitch: .04, t: 3, go: (W, S) => { const j = W.beings.jelly[2]; S.put(j.x - 2.5, j.y - .6, j.z + 7, PI - .3); W.cam.snap(S); W.cam.pitch = .1; } }),
  valley: sub(12, -109, -258, { ry: PI + .1, yaw: .2, pitch: .10, lamps: 0, n: 2, t: 2.5 }), valley2: sub(-3, -114, -300, { ry: PI, yaw: -.3, pitch: .06, lamps: 0, n: 2, t: 2.5 }), porter: sub(8, -110, -270, { n: 2, lamps: 0, t: 1, go: (W, S) => { const a = W.beings.porter.list[1]; W.beings.porter.update(.01); return { eye: [a.p.x + Math.sin(a.ry) * 4.4 + 1, a.p.y + .3, a.p.z + Math.cos(a.ry) * 4.4], at: [a.p.x, a.p.y + .1, a.p.z], fov: 44, t: .1 }; } }),
  hollow: sub(-8, -117, -303, { ry: PI - .55, yaw: .05, pitch: .16, n: 2, t: 1.6 }), reveal: finaleAt(10.6),
  front: sub(4, -30, -134, { lamps: 0, t: .4, go: (W, S) => ({ eye: [S.x - 1.9, S.y + .5, S.z - 4.6], at: [S.x + .1, S.y, S.z], fov: 46 }) }), side2: sub(-11, -79, -167.5, { ry: -2.2, t: 1.6, go: (W, S) => { W.dive.silt = 0; W.pud.reach = null; const s = W.below.shells[0]; const V = W.pud.tip?.constructor; return { eye: [S.x - 5.5, S.y + 1.4, S.z + 4.4], at: [S.x + 1.4, S.y - .4, S.z - 1], fov: 50 }; } }),
  asleep: sub(-6, -119, -303, { n: 2, lamps: 1, t: .2, go: (W, S) => { W.hill.open = W.hill.want = 0; W.hill.watch = 0; const h = W.hill.head; S.put(h[0] - 9, h[1] + 2, h[2] + 15, PI - .5); S.aim[1] = -.2; return { eye: [h[0] - 9, h[1] + 3, h[2] + 15], at: [h[0] - 1, h[1] - 1, h[2] - 1], fov: 58 }; } }),
  face: sub(-6, -119, -303, { n: 3, lamps: 1, t: .2, go: (W, S) => { W.hill.open = W.hill.want = 1; const h = W.hill.head; S.put(h[0] - 14, h[1] + 1, h[2] + 15, PI - .75); W.lamps.push({ x: h[0] - 8, y: h[1] + 6, z: h[2] + 8, r: 30, c: [1, 1, 1], k: 3 }); return { eye: [h[0] - 9, h[1] + 3, h[2] + 15], at: [h[0] - 1, h[1] - 1, h[2] - 1], fov: 58 }; } }),
  meet: finaleAt(26),
  // last, because it finishes the story
  awake: W => { W.quest.items.forEach(i => { i.got = i.set = true; }); W.awake = true; W.glowing = .98; W.life.whale.near = true; return { t: 3, eye: [9, -15.5, -29], at: [-1, -19.5, -46], fov: 62 }; }
};
