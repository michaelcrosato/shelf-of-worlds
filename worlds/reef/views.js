// Places to stand for a picture (see tools/look.mjs). Each is { eye, at, fov } for a free camera or { play } for the view you have in the game.
const PI = Math.PI;
export default {
  start: { play: [3.4, 37.4, PI, -3.7] },
  // the diver and the turtle over the edge of the reef, with the sun coming down through the window in the surface
  cover: W => { const m = W.me, s = W.swim, a = W.life.turtle.list[0], e = [6, -5.35, 29], D = [.594, -.804], at = (f, r, y) => [e[0] + D[0] * f - D[1] * r, y, e[2] + D[1] * f + D[0] * r], q = at(3.0, -.45, -3.45), t = at(4.2, 1.15, -1.45), v = at(7.5, -1.2, -1.1), u = at(1.6, 2.9, -2.1); W.input.move.y = 0; Object.assign(m, { x: q[0], z: q[2], y: q[1] - .95, ry: Math.atan2(D[0], D[1]) + .55, tread: 0, phase: 2.2 }); s.out = s.leap = false; s.vx = Math.sin(m.ry) * 2.2; s.vy = 1.0; s.vz = Math.cos(m.ry) * 2.2; s.pitch = m.rx = 1.12; W.life.turtle.path(a, [u, t, v, at(9, 5, -3), at(3, 6, -3)], .125); return { t: .02, eye: e, at: at(4, 0, -2.9), fov: 68 }; },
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
  // the lamp's ring of light on its way through the ruins
  ring: W => { W.quest.items.forEach(i => { i.flash = 1; }); W.under.sound(0, -20, -30); W.under.ping = 14; return { t: .02, eye: [4, -13, -19], at: [-2, -21, -44], fov: 64 }; },
  // last, because it finishes the story
  awake: W => { W.quest.items.forEach(i => { i.got = i.set = true; }); W.awake = true; W.glowing = .98; W.life.whale.near = true; return { t: 3, eye: [9, -15.5, -29], at: [-1, -19.5, -46], fov: 62 }; }
};
