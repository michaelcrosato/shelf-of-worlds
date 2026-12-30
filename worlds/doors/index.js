// The smallest world that works: a sunny field, a wall to walk round, somebody to talk to and three things to find.
// Copy this folder, give it a name of its own, add a line to worlds/list.js and start changing things. docs/NEW-WORLD.md explains each part.
import { Geo } from '../../engine/gfx/geo.js';
import { Quest } from '../../engine/play/life.js';
const height = (x, z) => .5 * Math.sin(x * .09) * Math.cos(z * .07);
export const world = {
  schemes: ['walk'], people: 4, bounds: [-40, -40, 40, 40], ground: () => 'grass', start: [0, 12, Math.PI],
  surfaces: ['grass', 'brick', 'wood', 'plastic', 'fabric', 'rubber'],
  map: { org: [-48, -48], size: [96, 96], height, cell: 1.5 },
  look: () => ({ sky: { zen: [.09, .24, .66], hor: [.5, .68, .9], gnd: [.4, .42, .38], glow: [.5, .45, .3], disk: [60, 55, 44], sun: [.5, .7, .4], k: [3.4, 8, 5, 9], clouds: { cover: .4, tall: 1.2, thick: 1, lit: [2.6, 2.5, 2.4], dark: [.62, .72, .88], seed: 3, drift: .0004 } }, sunCol: [3, 2.7, 2.1], fill: [.12, .12, .1], shadow: { near: 26, far: 60, actors: 20, up: 40 }, far: 400, grade: { exposure: .56, saturation: 1.12, vignette: .4 } }),
  *build(W) {
    const g = new Geo(1); g.set({ l: 'grass', c: [.9, 1, .8], u: .35 }); g.surf((u, v) => { const x = -48 + 96 * u, z = 48 - 96 * v; return [x, height(x, z), z]; }, 60, 60, { both: false, size: [96, 96] }); W.add(g, { ground: true, cast: false }); yield 'Building a wall';
    const w = new Geo(2); w.set({ l: 'brick', c: [.8, .45, .35], u: .5 }); w.push(0, height(0, 0), 0).block(8, 2.2, .4).pop(); W.add(w); W.space.box(0, 0, 8, .4, { y1: height(0, 0) + 2.2 }); yield;
    const p = W.crowd.person({ body: 'shirt', hat: 'sun', top: [.9, .7, .2], at: { x: 5.5, z: 3, ry: 0 } }); p.y = height(p.x, p.z); W.spots.add({ x: p.x, z: p.z + 1, r: 1.8, label: 'Say hello', use: () => W.ui.say('<b>Gardener:</b> "Three red balls. Mind the wall."') });
    const b = new Geo(3); b.set({ l: 'plastic', c: [1.6, .2, .12], r: -.2 }); b.sphere(.22, 16, 12); const ball = b.geometry(), items = [[-9, -6], [10, -12], [-14, 14]].map(([x, z]) => { const m = W.add(ball, { actor: true, material: W.mat({}), parent: W.group() }); m.parent.position.set(x, height(x, z) + .22, z); return { x, z, y: height(x, z), m }; });
    W.quest = new Quest(W, { items, words: 'Three balls are out on the field', after: 'That is all three', take: it => { it.m.parent.visible = false; W.sound.play('take'); W.goal(); } }); items.forEach(it => { it.m.parent.visible = !it.got; });
  },
  update(W) { for (const it of W.quest.items) if (!it.got && Math.hypot(it.x - W.me.x, it.z - W.me.z) < 1) W.quest.take(it); }
};
