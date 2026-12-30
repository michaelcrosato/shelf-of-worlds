// The ground at your feet (engine/gfx/floor.js) and what answers there: node tests/floor.mjs [roofs|canyon]
import { openPage, ok, end } from './page.mjs';
import { KINDS } from '../engine/gfx/floor.js';
import { SURFACES } from '../engine/gfx/textures.js';
const { abs, hypot, floor, PI } = Math, which = process.argv[2] ? [process.argv[2]] : ['roofs', 'canyon'];
for (const [n, k] of Object.entries(KINDS)) { const F = ['grit', 'stone', 'plate', 'tuft'].flatMap(f => k[f] || []); ok(F.length > 1 && F.every(v => v.n >= 0 && v.n <= 1 && v.r > 0 && v.r < .5 && v.a?.length === 3), 'kind ' + n + ' is whole'); ok(!k.under || SURFACES[k.under.l], n + ' has its surface', k.under?.l); }
for (const id of which) {
  const P = await openPage(), W = await P.open(id), me = W.me, F = W.floor, go = (x, z, ry = 0, y = 90) => { me.x = x; me.z = z; me.ry = ry; me.y = W.space.floor(x, z, y); W.cam.snap(me); }; let tris = 0; for (const m of F.meshes) tris += m.geometry.index.count / 3 * m.geometry.instanceCount;
    ok(F.meshes.length <= 4 && tris > 6000 && tris < 25500, id + ': four calls and few triangles at Low', Math.round(tris)); P.run(.3);
  const cell = (x, z) => { const w = F.wins[0], N = F.N, i = floor(x / F.cell), j = floor(z / F.cell), k = ((j % N) + N) % N * N + ((i % N) + N) % N; return w.I[k] === i && w.J[k] === j ? [...w.a.slice(k * 4, k * 4 + 4)] : null; }, name = c => c && (F.names[floor(c[1]) - 1] || '');
  // walk about: every cell round you is known, right, and the same when you come back
  const x0 = me.x, z0 = me.z, was = cell(x0 + 1, z0 - 3); ok(was, id + ': the ground round you is known'); go(x0 + (id === 'roofs' ? 3 : 60), z0 - (id === 'roofs' ? 60 : 40)); P.run(.5); ok(!cell(x0 + 1, z0 + 6) || id === 'roofs', id + ': what is left behind is forgotten'); go(x0, z0); P.run(.5); const now = cell(x0 + 1, z0 - 3);
    ok(now && now.every((v, i) => abs(v - was[i]) < 1e-3), id + ': and is the same on coming back');
  if (id === 'roofs') {
    const { puddle } = await import('../worlds/roofs/ground.js'), { ROOFS } = await import('../worlds/roofs/plan.js'), top = { tar: 'felt', gravel: 'gravel', wood: 'boards', tile: 'setts', concrete: 'concrete' }; let good = 0, all = 0; for (const r of ROOFS.filter((_, i) => i % 5 === 0)) { if (r.id === 'atr') continue;
      go(r.x, r.z, 0, r.y + 1); F.again(); P.run(.1); const c = cell(r.x - 2, r.z + 2); all++; if (name(c) === top[r.top] && abs(c[0] - r.y) < .01) good++; } ok(good === all, 'every roof has its own ground', [good, all]);
    // a puddle on the first roof: steps splash in it and a slide keeps its speed across it
    let at = null; for (let z = 88; z < 124 && !at; z += .5) for (let x = -40; x < -19 && !at; x += .5) if (puddle(x, z) > .56 && puddle(x + 1.6, z) > .54 && puddle(x - 1.6, z) > .54 && !(W.space.push({ x, z }, .5, 0) > 0)) at = [x, z]; ok(at, 'there is a puddle by the post'); const G = await import('../worlds/roofs/ground.js');
      go(...at); ok(G.splash(W, me.x, me.y, me.z, 1), 'a foot in it splashes'); ok(!G.splash(W, me.x, me.y + 2, me.z, 1), 'and not from above'); const q = W.feet.q, mode = W.feet.mode; W.feet.mode = 'slide'; W.feet.q = { v: 7 }; G.wetFeet(W, .1); ok(W.feet.q.v > 7.2, 'a slide carries on over water', W.feet.q.v); W.feet.q = q;
      W.feet.mode = mode; go(x0, z0); P.run(.2);
    ok(W.lanterns > 50, 'lanterns stand by the ways', W.lanterns); const l = W.linen.find(l => l.of); go(l.x, l.z, 0, l.y); const ux = (l.b[0] - l.a[0]) / l.L, uz = (l.b[1] - l.a[1]) / l.L; for (let i = 0; i < 12; i++) { const e = -1.2 + i * .2; me.x = l.x - uz * e; me.z = l.z + ux * e; me.y = l.y - 2; G.swing(W, 1 / 30);
      } ok(abs(l.t) > .15, 'washing swings as you go through', l.t); for (let i = 0; i < 400; i++) { me.x = l.x + 9; G.swing(W, 1 / 30); } ok(abs(l.t) < .02, 'and hangs still again', l.t);
  } else {
    const C = await import('../worlds/canyon/plan.js'), { soil } = await import('../worlds/canyon/soil.js'), seen = new Set(); let off = 0; for (let s = 0; s < C.LEN; s += 45) { const [x, z] = C.side(s, 8); if (C.onTrestle(s) || C.rock(x, z) < 1) continue; go(x, z); F.again(); P.run(.05); const c = cell(x, z);
      if (c && c[1]) { seen.add(name(c)); off = Math.max(off, abs(c[0] - C.land(x, z))); } } ok(seen.size >= 6, 'at least six kinds of ground beside the loop', [...seen]); ok(off < 1.2, 'things lie on the ground you see', off); void soil;
    // the crossing: its arm is down while the train goes by and up when it has gone
    const t = W.train, { CROSS } = C; go(CROSS.x + 8, CROSS.z - 20); t.x = CROSS.x - 40; P.run(4); ok(W.arm.k === 1, 'the arm is down for the train', W.arm.k); t.x = CROSS.x + t.list.length * t.gap + 60; P.run(4); ok(W.arm.k === 0, 'and up again after it', W.arm.k);
    const B = W.ravens.L.slice(0, 3), T = W.trees[0]; go(T.x + 40, T.z); for (const b of W.ravens.L) b.fly = 0; P.run(1); ok(B.every(b => !b.fly), 'birds sit in their tree'); go(T.x + 4, T.z); P.run(2.5); ok(B.every(b => b.fly > 0) && B.some(b => hypot(b.x - b.h.x, b.z - b.h.z) > 2), 'and take off when you come');
      go(T.x + 60, T.z - 30); P.run(28); ok(B.every(b => !b.fly), 'and come back'); P.run(12); ok(W.devils.L.some(d => d.life > 0), 'a dust devil gets up'); void PI;
  }
}
end('the ground at your feet');
