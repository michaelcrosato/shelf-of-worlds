// Rooftops at blue hour from start to finish on the real page: the six parcels, the long run, the seven vanes. Run: node tests/worlds/roofs.mjs [pad|keys|touch]
import { openPage, ok, end } from '../page.mjs';
import { Bot } from './roofs-bot.mjs';
import { ROUNDS, RUN, ZIPS, TRAIN } from '../../worlds/roofs/plan.js';
const how = process.argv[2] || 'pad', P = await openPage(how === 'touch' ? { touch: true, w: 844, h: 390 } : {}), W = await P.open('roofs'), { app } = P, me = W.me, F = W.feet, prompt = () => P.$('#prompt').textContent, said = () => P.$('#say').textContent, step = 1 / 30;
const go = (x, z, y, ry = me.ry) => { F.place(x, z, ry, y ?? W.space.floor(x, z, 200)); P.run(.15); }, row = re => W.def.things(W).find(q => re.test(q.name));
// the three ways of holding the world: hold(how hard forward, run, jump), use()
const make = {
  pad() { const p = P.pad(); return { hold(y, run, jump) { p.axes[1] = y; P.button(p, 7, run ? 1 : 0); P.button(p, 0, jump ? 1 : 0); }, use: () => P.tap(p, 3), p }; },
  keys() { const on = {}, key = (c, v) => { if (!!on[c] !== !!v) { on[c] = v; P.key(c, !!v); } }; return { hold(y, run, jump) { key('KeyW', y < -.2); key('ShiftLeft', run); key('Space', jump); }, use: () => P.press('KeyE') }; },
  touch() { const X = 844 * .2, Y = 390 * .68, jb = P.$('.tb.s0'), ub = P.$('.tb.s1'); let on = 0, up = 0; return { hold(y, run, jump) {
    if (y < -.2) { if (!on) { P.touch('pointerdown', 1, X, Y); on = 1; } P.touch('pointermove', 1, X, Y - (run ? 78 : 40)); } else if (on) { P.touch('pointerup', 1, X, Y); on = 0; }
    if (!!jump !== !!up) { up = jump; P.touch(jump ? 'pointerdown' : 'pointerup', 3, 0, 0, jb); } }, use() { P.touch('pointerdown', 4, 0, 0, ub); P.run(.05); P.touch('pointerup', 4, 0, 0, ub); P.run(.05); } }; }
};
const H = make[how](), drive = (line, max = 60, o = {}) => { const b = new Bot(W, line, o); let t = 0; const seen = new Set(), top = { v: 0, k: 0, n: 0 };
  while (!b.done && t < max) { const q = b.think(step); W.cam.yaw = q.yaw; W.cam.idle = 0; H.hold(q.y, q.run, q.jump); P.run(step); t += step; seen.add(F.mode); top.v = Math.max(top.v, F.speed); top.k = Math.max(top.k, F.k); top.n = Math.max(top.n, F.chain); } H.hold(0, false, false); P.run(.3); return { t, done: b.done, caught: b.caught, seen: [...seen], ...top, log: b.log }; };
globalThis.DBG = { W, P, drive, go, H };

const face = r => { const [a, b] = r.line, ry = Math.atan2(b[0] - a[0], b[1] - a[1]); go(a[0] - Math.sin(ry), a[1] - Math.cos(ry), undefined, ry); };
// one parcel, from the roof it waits on to the hand it is for
const round = r => {
  face(r); ok(/Take/.test(prompt()), `${r.id}: a parcel waits`, prompt()); H.use(); ok(W.job?.r === r && me.items.some(i => i.thing === 'box'), `${r.id}: it goes on your back`); ok(W.trail.want === 1 && W.trail.g.instanceCount > 20, `${r.id}: a line of lights leads the way`, W.trail.g.instanceCount); const q = drive(r.line, 70);
  ok(q.done && q.caught < 3, `${r.id}: the way can be run`, JSON.stringify(q)); ok(/Hand/.test(prompt()), `${r.id}: there is someone to give it to`, [prompt(), me.x, me.z, me.y]); H.use(); P.run(.4); ok(!W.job && W.quest.items[r.i].got, `${r.id}: handed over`); ok(said().length > 30, `${r.id}: they say something`, said());
    ok(W.tips[r.id]?.n >= 3, `${r.id}: a good tip`, JSON.stringify(W.tips[r.id])); return q;
};
P.run(1); ok(/night post/.test(said()), 'the night post says hello', said()); ok(W.quest.items.length === 6 && !W.quest.got(), 'six parcels are waiting'); ok(/parcel/i.test(P.$('#goal').textContent), 'the goal is on show', P.$('#goal').textContent);
if (how === 'pad' && !globalThis.PLAY) {
  const all = new Set(), ran = W.rounds.map(r => { const q = round(r); q.seen.forEach(m => all.add(m)); P.run(r.id === 'reel' ? 9 : 4); return q; }); ok(ran.every(q => q.v > 7.5), 'a run builds up speed', ran.map(q => q.v.toFixed(1))); ok(ran.some(q => q.k > .9), 'and flow', ran.map(q => q.k.toFixed(2)));
  for (const m of ['over', 'slide', 'zip', 'swing', 'beam', 'mantle']) ok(all.has(m), 'the way asks for: ' + m, [...all]); ok(W.quest.done, 'every parcel is home'); P.run(10); ok(/vanes/.test(said()), 'and the evening goes on', said()); ok(W.best >= 6, 'the longest chain is kept', W.best);
  // walls to run along, and between
  go(100, -22); const w = drive([[100, -22], [112, -22], [117.6, -22, 1], [126, -22, 1.6], [131, -24]], 20); ok(w.seen.includes('wall') && w.done && !w.caught, 'a hoarding carries you over the gap', JSON.stringify(w)); { const q = drive([[21, 108], [21.4, 103.4, .6], [19.5, 99.4, .5], [21.6, 98.6, .5], [24, 100.2], [39, 100.2]], 1); void q; }
  // falling short is not failing
  { go(-36, 90, 0, -Math.PI / 2); let t = 0, was = 0, hit = -1, back = -1; while (t < 8 && back < 0) { W.cam.yaw = Math.PI / 2; H.hold(-1, true, false); if (hit >= 0) H.hold(0, false, false); P.run(step); t += step; if (F.mode === 'caught' && hit < 0) { hit = t; was = me.y; } if (hit >= 0 && F.mode !== 'caught' && F.ground) back = t; }
      H.hold(0, false, false); ok(hit > 0 && W.catcher.m, 'a missed jump lands in the washing', [hit, was]); ok(back > 0 && back - hit < 2.4, 'which puts you back within two seconds', back - hit); ok(Math.abs(me.y) < 1.2 && me.x > -42, 'on the roof you left', [me.x, me.y, me.z]);
      for (let i = 0; i < 2; i++) { W.on('caught', { x: -46, y: -6, z: 90, ry: 1, back: { x: -40, y: 0, z: 90 } }); P.run(2.6); } ok(!W.catcher.m, 'and folds itself away'); }
  // the seven vanes and the wave
  let n = 0; for (const v of W.vanes) { go(v.x + (v.shape === 'moon' ? .3 : .6), v.z + (v.shape === 'whale' ? 0 : .3), v.y); ok(/vane/.test(prompt()), v.shape + ' can be reached', [prompt(), me.y, v.y]); H.use(); n++; P.run(.3); ok(v.got && v.spin > 5, v.shape + ' turns', v.spin); } P.run(4);
    ok(W.eve.ring > 0, 'with seven the wave goes out', W.eve.ring); ok(row(/vanes/).state === 'Done', 'and they are ticked off'); P.run(31); ok(!(W.eve.ring > 0) && !(W.strike > 0), 'the colours come back', [W.eve.ring, W.strike]);
  // the long run by a good runner, then the ghost of it
  const T = W.trials[0]; T.start(); P.run(3.4); ok(T.on && !T.hold, 'the long run starts'); const q = drive(RUN, 95); ok(T.last && T.last.medal === 0 && !T.late, 'gold for a clean run', JSON.stringify([T.last, T.late, q])); P.run(10); T.start(); P.run(5); ok(T.g?.visible && T.g.position.length() > 1, 'and a ghost of it to chase'); T.stop(true); ok(!W.trial, 'it can be left');
  // riding the train
  { row(/train/).go(); P.run(.2); const t = W.trains.find(q => q.x < 52); let k = 0; while (k++ < 160 && !(t.wait > 4 && Math.abs(t.s - TRAIN.stops[0]) < 3)) P.run(.5); go(t.x, t.s, TRAIN.roof); const z = me.z; k = 0; while (k++ < 30 && Math.abs(me.z - z) < 25) P.run(.5);
      ok(Math.abs(me.z - z) >= 25 && Math.abs(me.y - TRAIN.roof) < .3 && W.rode, 'the train carries you along', [me.z - z, me.y, F.under]); }
  // people and cats
  for (const [f, re] of [['painter', /painting/], ['gardener', /tomatoes/], ['reel', /film/], ['kid', /telescope/], ['sax', /tune/]]) { const p = W.folk[f]; go(p.x + Math.sin(p.ry) * 1.6, p.z + Math.cos(p.ry) * 1.6); me.ry = p.ry + Math.PI; P.run(.1); ok(re.test(prompt()), f + ' has something to say', prompt()); H.use(); P.run(1.5); }
    { const c = W.kitty[0]; go(c.x + .9, c.z); me.ry = -Math.PI / 2; P.run(.1); ok(/cat/.test(prompt()), 'a cat to pat', prompt()); H.use(); P.run(1.5); ok(c.pat > 0, 'which likes it'); }
  // every tune, thick and thin, and every sound there is
  { const { PLAYS } = await import('../../engine/audio/motor.js'), S = W.sound; void PLAYS; for (const n of ['vault', 'scrape', 'tumble', 'grab', 'pole', 'hook', 'unhook', 'catch', 'fling', 'vane', 'stroke', 'meow', 'purr']) { S.play(n, { x: me.x, z: me.z }); P.run(.05); } for (let i = 1; i < 14; i++) { S.play('chainup', { n: i }); S.play('tip', { n: Math.min(5, i) }); }
    for (const [x, z, y] of [[33, 14, 3], [-146, -2, 1], [0, 70, 1.2]]) { go(x, z, y); P.run(9); } const f = F.update; for (const k of [.05, .35, .65, 1]) { F.update = function (...a) { const r = f.apply(this, a); this.k = k; return r; }; P.run(8); } F.update = f; W.box = 9; go(-5, 32.4, 2.2);
      P.run(6); ok(['groove', 'party', 'horn', 'box'].includes(W.tune), 'music everywhere', W.tune); }
  // once more from the start: the menu forgets
  for (const r of W.def.things(W)) if (r.go) { r.go(); P.run(.15); ok(me.y > -5, 'the list goes somewhere solid: ' + r.name, me.y); } W.quest.reset(); W.def.forget(W); ok(!localStorage.getItem('pw:roofs:tips') && W.quest.got() === 0, 'everything can be forgotten');
}
if (how !== 'pad') { const all = new Set(); for (const r of W.rounds.slice(0, how === 'touch' ? 4 : 3)) { round(r).seen.forEach(m => all.add(m)); P.run(4); } ok(all.has('zip') && all.has('slide') && all.has('swing'), 'wires, ducts and poles by ' + how, [...all]); const T = W.trials[0]; T.start();
  P.run(3.4); const q = drive(RUN, 95); ok(T.last?.medal >= 0, 'the long run gets a medal by ' + how, JSON.stringify([T.last, T.late, q])); }
if (!globalThis.PLAY) { P.run(.1, true); ok(ROUNDS.length === 6 && ZIPS.length > 4, 'the plan is whole'); ok(P.gl.getError() === 0, 'no graphics errors'); ok(!P.errs.length, 'nothing in the error log', P.errs[0]); void app; end('roofs ' + how); }
