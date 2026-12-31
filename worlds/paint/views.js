// Viewpoints for pictures: node tools/look.mjs paint --shots cover,start
// (the brush stays down for whatever is drawn after these, so they come last)
const brush = (W, x, z, ry, pot, s = 1.2, go = -1, more) => { const I = W.input, b = W.feet, m = W.me; m.x = x; m.z = z; m.ry = ry; m.y = W.space.floor(x, z, 60); W.cam.snap(m); more?.(W); b.pot = pot; b.show0(); I.held = k => k === 'paint'; I.move.y = go; if (!go) b.fixed = ry; for (let i = 0; i < s * 30; i++) W.step(1 / 30, true); return { eye: null, step: 0 }; };
import * as P from './plan.js';
const { FEATHER, C, tone, noise, sm, ZONES } = P, mine = W => { const c = W.R.camera, d = c.getWorldDirection(c.position.clone()); return { eye: c.position.toArray(), at: [c.position.x + d.x * 20, c.position.y + d.y * 20, c.position.z + d.z * 20], fov: c.fov, t: 0 }; };
const { hypot } = Math;
const side = (W, a = .7) => { const m = W.me, r = m.ry + Math.PI + a; W.cam.snap(m); return { eye: [m.x + Math.sin(r) * 3.6, m.y + 2.1, m.z + Math.cos(r) * 3.6], at: [m.x + Math.sin(m.ry) * .9, m.y + .8, m.z + Math.cos(m.ry) * .9], fov: 55 }; };
// everything as it is when the story is over
const done = W => { const S = W.story; for (const k of ['sailor', 'child', 'baker', 'gardener', 'smudge']) { S.fin[k] = S.met[k] = 1; } W.level = 1; S.dress(); for (let i = 0; i < 60; i++) W.step(1 / 30, true); };
const V = {
  // draws nothing itself: every colour goes on first, for the views named after it (--shots painted,village,tree). half: only this end, the village and the great tree
  painted: W => { W.paint.flood({ from: [0, 0], in: () => 1, tone, now: 1, over: 1, wet: 0 }); for (let i = 0; i < 64; i++) for (let j = 0; j < 16; j++) W.paint.air((i + .5) / 64, (j + .5) / 16, .3, C.blue, .5); W.paint.settle(); return null; },
  half: W => { for (const [x, z, r] of [[-98, -3, 34], [-56, 13, 34], [-3, 42, 20], [10, -46, 18]]) W.paint.flood({ from: [x, z], in: (u, v) => sm(0, 3, r - hypot(u - x, v - z) - 5 * (noise(u * .12, v * .12) - .5) - 3 * (noise(u * .4, v * .4) - .5)), tone, now: 1, over: 1, wet: 0 }); W.paint.settle(); return null; },
  start: { play: [-98, -3, 1.6] },
  // the moment the whole thing is about: colour runs out over the drawing, and has got about halfway
  cover: W => {
    const S = W.story; for (const k of ['sailor', 'gardener']) { S.fin[k] = S.met[k] = 1; } W.level = 1; S.dress(); const n = (x, z) => 13 * (noise(x * .06, z * .06 + 9) - .5) + 6 * (noise(x * .21, z * .21) - .5) + 2.5 * (noise(x * .7, z * .7) - .5); W.paint.flood({ from: [-90, 0], in: (x, z) => Math.max(sm(3, -1, z - 24 - (x + 40) * .10 + n(x, z)) * sm(58, 50, x + n(z, x)), hypot(x - 2, z - 47) < 6.5 || hypot(x + 24, z - 34) < 6.5 ? 1 : 0), tone, now: 1, over: 2, wet: 0 }); W.paint.settle();
    for (let i = 0; i < 64; i++) for (let j = 0; j < 16; j++) { const a = (i + .5) / 64; if (a > .30 && a < .505 - .010 * j) W.paint.air(a, (j + .5) / 16, .17, C.blue, .6); } const m = W.me; for (let i = 0; i < 90; i++) W.step(1 / 30, true); brush(W, -90.6, -.3, 1.32, 3, .1, 0); W.input.held = () => false; for (let i = 0; i < 30; i++) W.step(1 / 30, true); m.ry = 1.32; W.step(1 / 60, true); return { eye: [-96.0, 11.0, -2.9], at: [-24, -1.0, 9], fov: 51 }; },
  sailor: { play: [-84.6, 7.4, 1.35] },
  village: { eye: [-22, 10, 18], at: [2, 6, 44], fov: 52 },
  bridge: { eye: [2, 6, 15], at: [18, 4, 2], fov: 52 },
  tree: { eye: [-14, 15, -22], at: [11, 24, -46], fov: 60 },
  mill: { eye: [24, 12, 36], at: [48, 21, 55], fov: 52 },
  back: { play: [-104, -6, -1.57] },
  pass: { eye: [118, 38, 8], at: [0, 6, 6], fov: 56 },
  street: { play: [-1, 35, 0.2] },
  lake: { play: [-84, 2, 1.3] },
  fall: { eye: [66, 11, -8], at: [86, 13, -20], fov: 52 },
  smudge: { play: [111.5, 4.6, 1.5] }, cloud: { play: [98, 6.5, 1.5] }, ivy: { play: [76, -48, 1.5] }, baker: { play: [-12, 29.5, .5] }, child: { play: [22.5, 28, .8] }, orchard: { play: [44, -47, 1.2] },
  finished: W => { done(W); return { eye: [-92, 17, -14], at: [0, 3, 12], fov: 50 }; }, square: { eye: [-24, 11, 16], at: [2, 6, 44], fov: 54 }, hill: { play: [10, -36.5, 3.14] },
  boat: W => { done(W); const m = W.me; m.x = -73; m.z = 11.6; m.y = .6; m.busy = false; W.story.row(1); for (let i = 0; i < 100; i++) W.step(1 / 30, true); return mine(W); },
  aboard: W => { V.boat(W); const b = W.story.b0; return { eye: [b.x + 1.6, 1.7, b.z + 3.4], at: [b.x - .4, .4, b.z], fov: 50, t: 0 }; },
  climbing: W => { W.paint.flood({ ...ZONES.orchard, tone, now: 1, over: 1, wet: 0 }); W.paint.settle(); const m = W.me; m.x = 81.6; m.z = -47.5; m.ry = 1.57; m.y = 13; m.busy = false; W.cam.snap(m); W.story.up(1); for (let i = 0; i < 54; i++) W.step(1 / 30, true); return mine(W); },
  lift: W => { const m = W.me; W.paint.dab(P.CLOUD.x, P.CLOUD.z, 6, C.blue, .9, 0); W.paint.settle(); m.busy = false; m.x = P.CLOUD.x; m.z = P.CLOUD.z; m.y = W.space.floor(m.x, m.z, 24); m.ry = -1.57; W.feet.ground = true; W.cam.snap(m); for (let i = 0; i < 95; i++) W.step(1 / 30, true); return mine(W); },
  finale: W => { done(W); W.paint.flood({ ...ZONES.orchard, tone, now: 1, over: 1, wet: 0 }); W.paint.settle(); const I = W.input, S = W.story, m = W.me; m.busy = false; m.x = 10; m.z = -36; m.y = 17; W.cam.snap(m); S.begin(); I.held = k => k === 'paint'; for (let i = 0; i < 300; i++) W.step(1 / 30, true); return mine(W); },
  flight: W => { const I = W.input; for (let i = 0; i < 330 && !W.story.bird; i++) W.step(1 / 30, true); I.held = () => false; for (let i = 0; i < 200; i++) { W.step(1 / 30, true); } return mine(W); },
  bird: W => { const S = W.story, b = S.p; S.bird = 1; S.birdParts0?.(); for (const [i, q] of FEATHER.entries()) for (let k = 0; k < 3; k++) W.paint.dab(q[0], q[1], .9, [C.blue, C.red, C.yellow, C.green, C.ink][i], 1, 0); W.paint.settle(); S.wing.visible = true; S.tries.visible = false; b.a = 2.6; for (let i = 0; i < 40; i++) W.step(1 / 30, true); const r = b.ry; return { eye: [b.x - Math.sin(r) * 11 - Math.cos(r) * 5, b.y + 5, b.z - Math.cos(r) * 11 + Math.sin(r) * 5], at: [b.x + Math.sin(r) * 6, b.y - 1.5, b.z + Math.cos(r) * 6], fov: 60 }; },
  cat: W => { const c = W.cat.b; W.paint.dab(c.x - 1.6, c.z - .8, 2.2, C.green, .9, 0); W.paint.settle(); W.me.x = c.x + 3; W.me.z = c.z + 1; for (let i = 0; i < 30; i++) W.step(1 / 30, true); return { eye: [c.x + 1.5, c.y + .75, c.z + 1.6], at: [c.x, c.y + .22, c.z], fov: 45 }; },
  tries: { eye: [17, 22, -19], at: [10, 32, -46], fov: 60 },
  stroke: W => { brush(W, -93, 8, 1.9, 1, 2.4); return side(W); }, wash: W => { brush(W, -50, -6, 1.3, 4, 3.6, 0); return side(W, -.9); }, sky: W => { for (let i = 0; i < 5; i++) brush(W, -98, -3, 1.4, 3, .5, 0, w => { w.cam.pitch = -.42; }); return side(W, 0); }
};
export default V;
