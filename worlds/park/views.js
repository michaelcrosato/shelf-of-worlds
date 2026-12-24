// Viewpoints for tools/look.mjs and for the pictures the first screen shows
export default {
  cover: { eye: [70.4, 2.2, -28], at: [49.6, 5.2, -63], fov: 50 },
  start: { play: [6.3, 51, Math.PI] },
  avenue: { eye: [-3, 2.0, 56], at: [-7, 3.4, 10] },
  corner: { eye: [12.5, 5.5, 94], at: [-6, 4, 40] },
  bridge: { eye: [66, 1.6, -41], at: [50, 0.8, -60] },
  terrace: { eye: [72, 3.6, -9], at: [57, 1.6, -30] },
  mall: { eye: [62, 2.2, 49], at: [62, 2.4, 0] },
  stand: W => { W.played = true; return { eye: [65, 2.6, 69], at: [61.6, 2.0, 57], t: 1 }; },
  lawn: { eye: [22, 2.4, 20], at: [38, 1.2, 2] },
  hero: { eye: [7.6, 1.5, 48.6], at: [6.3, 1.0, 51], fov: 40 },
  street: { eye: [-1, 1.7, 30], at: [-8, 3.0, 0] },
  bike: W => { W.board(W.bike, true); Object.assign(W.bike, { x: 15, z: 39.4, ry: 1.7, v: 5, y: .3 }); W.input.value = k => k === 'go' ? 1 : 0; W.cam.snap(W.me, 1.7 + 2.5); return { t: .7 }; },
  cafe: { eye: [-9.7, 1.9, 38.2], at: [-13.2, 1.0, 34], fov: 60 },
  cart: { eye: [4.6, 1.8, 31], at: [7.8, 1.0, 34], fov: 50 },
  picnic: { eye: [31.2, 1.5, 4.8], at: [33, .5, 1.6], fov: 45 },
  row: W => { const b = W.boats.find(b => b.row); return { eye: [b.x + 3.6, .6, b.z + 3.2], at: [b.x, -.1, b.z], fov: 45, t: .1 }; },
  dog: W => { const s = W.stray; return { eye: [s.x + 1.8, 1.4, s.z + 1.8], at: [s.x, .7, s.z], fov: 45, t: .05 }; },
  walkers: W => { const w = W.walkers.list.find(q => q.p.hold === 'leash').p; return { eye: [w.x + Math.sin(w.ry) * 3.4 + .8, w.y + 1.5, w.z + Math.cos(w.ry) * 3.4], at: [w.x, w.y + .8, w.z], fov: 45, t: .05 }; },
  above: { eye: [40, 60, 110], at: [40, 0, 0], fov: 60 }
};
