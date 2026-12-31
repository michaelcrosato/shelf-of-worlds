// The toy room from start to finish on the real page: every piece found and fitted, the whole chain run, a tower built, the train and the racer driven.
// Run: node tests/worlds/toys.mjs [pad|keys|touch], and for the night: node tests/worlds/toys.mjs night [keys|touch|two|pieces]
if (process.argv[2] === 'night') { await import('./toys-night.mjs'); await new Promise(() => { }); }
import { openPage, ok, end } from '../page.mjs';
import { along, COURSE } from '../../worlds/toys/car.js';
import { STOPS, TRACK } from '../../worlds/toys/plan.js';
const how = process.argv[2] || 'pad', P = await openPage(how === 'touch' ? { touch: true, w: 844, h: 390 } : {}), W = await P.open('toys'), { app } = P, me = W.me, ch = W.chain, L = W.loose, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), prompt = () => P.$('#prompt').textContent, said = () => P.$('#say').textContent,
  near = (a, b, e = .1) => Math.abs(a - b) < e;
// set the player down somewhere, looking at something
const go = (x, z, y = 3, at) => { me.x = x; me.z = z; me.y = W.space.floor(x, z, y); W.feet.vx = W.feet.vz = 0; W.feet.ground = true; if (at) me.ry = Math.atan2(at[0] - x, at[1] - z); W.cam.snap(me); P.run(.15); };
const by = (b, d = 1.6) => { for (const a of [0, 1.6, 3.1, 4.7, .8, 2.4, 3.9, 5.5]) { const x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d; if (Math.abs(W.ground(x, z, b.y + .4) - (b.y - b.ay)) < .8 && W.push0({ x, z }, .3, b.y - b.ay) < .01) { go(x, z, b.y + .4, [b.x, b.z]); return; } } go(b.x, b.z + d, b.y + .4, [b.x, b.z]); };
// steer the racer round the course as a player would
const steer = () => { const c = W.car, q = along(W, c), a = COURSE.at(q.s + 3 + c.v * .30, {}), b = COURSE.at(q.s + 3 + c.v * .8, {}), h = COURSE.at(q.s, {}); return { st: Math.max(-1, Math.min(1, -wrap(Math.atan2(a.x - c.x, a.z - c.z) - c.ry) * 2.2)), want: Math.max(6.5, 17 - Math.abs(wrap(b.ry - h.ry)) * 9), v: c.v }; };
if (how === 'pad') {
  const p = P.pad(), use = (s = .05) => P.tap(p, 3, s); P.tap(p, 0); P.run(1.5); ok(!L.awake, 'the room is at rest when you arrive', L.awake); ok(/red domino/.test(P.$('#goal').textContent), 'the goal is on show', P.$('#goal').textContent); const D = ch.lines[0];
  // a push before it is mended: it stops at the gap, and stands up again by itself
  go(D[0].x - 1.5, D[0].z + 1.0, 3, [D[0].x, D[0].z]); ok(/Push a domino/.test(prompt()), 'the first domino can be pushed', prompt()); use(); P.run(4); const n = D.filter(b => !b.off && ch.fell(b)).length; ok(n === 9, 'the line falls as far as the gap', n); ok(/stops/.test(said()), 'and says so', said()); go(2, 17); P.run(9);
    ok(ch.state === 'ready' && !D.some(b => !b.off && ch.fell(b)), 'then the dominoes stand up again', ch.state); ok(D.every(b => b.off || near(b.x, b.home[0]) && b.up > .99), 'each where it was');
  // the six pieces, each picked up where it lies and carried to its gap
  for (const b of ch.pieces) { by(b); ok(prompt().includes('Pick up ' + b.piece.name), 'found ' + b.piece.name, prompt() + ' ' + [me.x, me.y, me.z, b.x, b.y, b.z].map(v => v.toFixed(1))); use(); P.run(.3); ok(W.hold === b && app.input.name === 'carry', 'picked it up', app.input.name); const g = ch.gaps[b.piece.i];
    ok(near(W.quest.nearest(me).it.x, g[0]), 'the way now points to its gap'); let at = [g[0] + 2, g[2] + 2]; for (const a of [0, 1.6, 3.1, 4.7]) { const q = { x: g[0] + Math.sin(a) * 2.4, z: g[2] + Math.cos(a) * 2.4 }; if (W.push0(q, .4, .1) < .05) { at = [q.x, q.z]; break; } } go(at[0], at[1], 3, [g[0], g[2]]); P.run(.1);
    ok(/Fit/.test(prompt()), 'the prompt offers to fit it', prompt()); use(); P.run(.2); ok(b.fitted && !W.hold, 'and it clicks in', b.piece.id); } ok(W.quest.done && ch.left === 0, 'that makes six'); ok(JSON.parse(localStorage.getItem('pw:toys:quest')).length === 6, 'and it is remembered'); go(2, 17); P.run(4);
    ok(ch.state === 'ready', 'nothing has fallen over', ch.state);
  // the great chain
  go(D[0].x - 1.5, D[0].z + 1.0, 3, [D[0].x, D[0].z]); ok(/first domino/.test(prompt()), 'now it is the first domino', prompt()); use(); P.run(1.2); ok(ch.state === 'run' && ch.mine, 'the chain runs and the camera goes with it', ch.state); P.run(3); const c0 = P.app.R.camera.position.clone(); p.axes[1] = -1; P.run(.4); p.axes[1] = 0;
    ok(!ch.mine, 'moving takes the view back'); ok(c0.distanceTo(P.app.R.camera.position) > 1, 'back behind you'); P.run(.5); go(2, 17); P.run(.2); ok(/Watch/.test(prompt()), 'and it can be watched again', prompt()); use(); P.run(.2); ok(ch.mine, 'use follows it once more'); const seen = new Set(); let t = 0;
    while (ch.state === 'run' && t < 100) { P.run(.25); t += .25; seen.add(ch.stage); } ok([1, 2, 3, 4, 5, 6, 7, 8].every(s => seen.has(s)), 'marble, bridge, reel, seesaw, bell, train and curtain, each in turn', [...seen].join()); ok(t < 80, 'in good time', t); ok(ch.nudges < 14, 'with little help', ch.nudges);
    ok(W.show.open > .9 && W.fin > .9, 'the curtains open and the lights come up', [W.show.open, W.fin]); ok(ch.state === 'done' && !ch.mine, 'and the view comes home'); ok(localStorage.getItem('pw:toys:runs') === '1', 'the run is counted');
  go(D[0].home[0] - 2, D[0].home[2] + 1.6, 3, [D[0].home[0], D[0].home[2]]); ok(/Set it all up/.test(prompt()), 'it can be set up again', prompt()); use(); P.run(6); ok(ch.state === 'ready' && ch.lines.flat().every(b => near(b.x, b.home[0]) && b.up > .99), 'every domino is back on its feet', ch.state); ok(W.show.open < .1, 'and the curtain is down');
  // a tower
  const T = W.blocks.filter(b => b.size === 1.5 && b.y < 1.2).slice(0, 4), X = 4, Z = 17.5;
    for (let i = 0; i < 4; i++) { by(T[i], 1.5); if (W.hands.can && W.hands.can !== T[i]) W.hands.take(T[i]); else use(); P.run(.3); ok(W.hold === T[i], 'a block in the arms', prompt()); go(X - 2.1, Z, 3, [X, Z]); if (i < 3) use(); else { W.hands.free(); L.place(T[3], T[2].x, T[2].y + 1.51, T[2].z, 0); } P.run(1.2); } P.run(1.5);
    ok(W.tower.n === 4 && near(W.tower.h, 6, .15), 'four blocks stand still, six high', JSON.stringify(W.tower)); ok(near(W.best, 6, .15) && +localStorage.getItem('pw:toys:tower') > 5.8, 'and the ruler remembers', W.best); const y0 = T.map(b => b.x); P.run(4); ok(T.every((b, i) => near(b.x, y0[i], .01)) && T.every(b => b.asleep), 'without a tremble');
  // throwing
  by(W.marbles[3], 1.2); use(); P.run(.3); ok(W.hold, 'a marble in the hand', prompt()); const m = W.hold; go(2, 17, 3, [2, 6]); P.button(p, 3, 1); P.run(.9); ok(/Let go/.test(prompt()), 'holding the button winds up', prompt()); P.button(p, 3, 0); P.run(.1); ok(!W.hold && m.speed > 7, 'letting go throws it', m.speed); P.run(1.2);
    ok(m.z < 12, 'a good way off', m.z);
  // the train
  { const t = W.train, q = t.p[0]; t.s = STOPS[0].s; t.v = 0; P.run(.1); go(q.x, q.z - 2.4, 3, [q.x, q.z]); ok(/train/.test(prompt()), 'the train takes a driver', prompt()); const c = T[3]; L.place(c, t.p[1].x, t.p[1].y + 1.9, t.p[1].z, 0); P.run(1); ok(t.over(c.x, c.z) === 1, 'a block sits in the wagon'); use(); ok(W.mover === t, 'triangle climbs in');
    P.button(p, 7, 1); P.run(4); ok(t.v > 6, 'R2 is the throttle', t.v); P.button(p, 7, 0); ok(t.over(c.x, c.z) === 1 && c.y > .6, 'the block rides along', [c.x, c.y, c.z, t.p[1].x, t.p[1].z]); let k = 0; const to = STOPS[1].s; P.button(p, 7, .7); while (((to - t.s) % TRACK.len + TRACK.len) % TRACK.len > 5.5 && k++ < 400) P.run(.1); P.button(p, 7, 0);
    P.button(p, 6, 1); while (t.v > .02 && k++ < 700) P.run(.05); P.button(p, 6, 0); P.run(.3); ok(t.made.has(1), 'stopping at a platform counts', [t.s, to, t.v]); ok(/halt/i.test(said()), 'and is called out', said()); P.tap(p, 2); use(); ok(W.mover === W.feet, 'triangle gets off'); }
  // the racer
  P.tap(p, 9); const i = P.all('.tab').length; void i; P.tap(p, 5); const r = P.all('.row').findIndex(q => /Round the rug/.test(q.textContent)); ok(r > 0, 'the run is on the to do page', P.all('.row').length); ok(P.all('.row').some(q => /tallest tower/i.test(q.textContent)), 'with the tower beside it'); P.all('.row')[r].click(); P.run(.2);
    ok(W.mover === W.car && W.trial?.on, 'and starts from there'); ok(near(W.train.s, STOPS[0].s) && W.train.over(T[3].x, T[3].z) === 1, 'the train waits at its halt, load and all', [W.train.s, T[3].x, T[3].z]); let k = 0;
    while (W.trial?.on && k++ < 3000) { const s = steer(); p.axes[0] = s.st; P.button(p, 7, s.v < s.want ? 1 : 0); P.button(p, 6, s.v > s.want + 1.5 ? .8 : 0); P.run(1 / 30); } p.axes[0] = 0; P.button(p, 7, 0); P.button(p, 6, 1); const T0 = W.trials[0]; ok(T0.last?.time < 61, 'two laps for a medal', T0.last?.time); P.run(3); P.button(p, 6, 0); use();
    ok(W.mover === W.feet, 'and out again');
  // the small things
  go(W.frog.x + 1.6, W.frog.z, 3, [W.frog.x, W.frog.z]); ok(/frog/.test(prompt()), 'the frog wants winding', prompt()); const fx = [W.frog.x, W.frog.z]; use(); P.run(3); ok(Math.hypot(W.frog.x - fx[0], W.frog.z - fx[1]) > .8, 'it hops'); const a = W.lampOn; go(W.lampAt[0], W.lampAt[2], 17); P.run(1);
    ok(W.lampOn !== a && W.lampK === W.lampOn, 'the lamp has a button to stand on'); go(35.4, -9.9, 1.2, [37, -9.8]); ok(/sofa/.test(prompt()), 'the sofa', prompt()); use(); ok(me.busy, 'sits'); p.axes[1] = 1; P.run(.4); p.axes[1] = 0; ok(!me.busy && me.y < 1, 'and gets up', me.y); W.bolt = 0; W.storm = .1; P.run(.3);
    ok(W.flash.value > .2, 'a flicker at the window', W.flash.value);
}
if (how === 'keys') {
  const down = new Set(), key = (c, on) => { if (on !== down.has(c)) { P.key(c, on); on ? down.add(c) : down.delete(c); } }, b = W.blocks.find(q => q.size === 1.2); P.run(1); by(b, 1.5); ok(/Pick up/.test(prompt()), 'a block to pick up', prompt()); P.press('KeyE'); P.run(.3); ok(W.hold, 'E picks it up'); const h = W.hold, r = W.hands.turns; P.press('KeyR');
    ok(W.hands.turns === r + 1, 'R turns it'); go(3, 18, 3, [3, 10]); P.press('KeyE'); P.run(1); ok(!W.hold && h.asleep && h.up > .99, 'E puts it down level', h.up); const x = h.z; go(h.x, h.z + 1.6, 3, [h.x, h.z]); W.cam.snap(me); key('KeyW', true); P.run(1.6); key('KeyW', false); ok(h.z < x - .8, 'walking pushes it along', x - h.z);
  for (const it of W.quest.items) W.quest.take(it); go(-20, 20); P.run(3); const D = ch.lines[0][0]; go(D.x - 1.5, D.z + 1, 3, [D.x, D.z]); P.press('KeyE'); P.run(1.2); ok(ch.state === 'run', 'E sets off the chain', ch.state); P.key('KeyS'); P.run(.6); P.key('KeyS', false); ok(!ch.mine, 'S takes the view back'); W.def.menu(W).at(-1).go(); P.run(5);
    ok(ch.state === 'ready', 'the menu sets it up again');
  W.trials[0].start(); P.run(3.4); ok(W.mover === W.car, 'in the racer'); let far = 0, k = 0; while (k++ < 420) { const s = steer(); key('KeyA', s.st < -.3); key('KeyD', s.st > .3); key('KeyW', s.v < s.want); key('KeyS', s.v > s.want + 2); P.run(1 / 30); far = Math.max(far, W.trial?.n || 0); } for (const c of [...down]) key(c, false);
    ok(far >= 6, 'half a lap by keys', far); W.trial?.stop(true);
  // coming back another day, and starting over
  const V = await P.open('toys'); P.run(2); ok(V !== W && V.quest.done && V.chain.left === 0 && V.chain.pieces.every(b => b.fitted), 'the chain is still mended when you come back', V.chain.left); ok(V.chain.state === 'ready' && !V.loose.awake, 'and standing', V.chain.state); V.def.forget(V);
    ok(!JSON.parse(localStorage.getItem('pw:toys:quest') || '[]').length && !localStorage.getItem('pw:toys:tower'), 'forgetting clears it all');
}
if (how === 'touch') {
  const w = 844, h = 390, X = w * .2, Y = h * .7, tap = (b, s = .06) => { P.touch('pointerdown', 4, 10, 10, b); P.run(s); P.touch('pointerup', 4, 10, 10, b); P.run(.1); }; P.run(1); by(W.blocks.find(q => q.size === 1.2), 1.5); const u = P.$('.tb.s1'); ok(u && !u.hidden && /Pick up/.test(u.textContent), 'the button says what it picks up', u?.textContent);
    tap(u); ok(W.hold, 'and does'); P.run(.3); const d = P.$('.tb.s1'); ok(!d.hidden && /Put/.test(d.textContent), 'then it puts down', d.textContent); const t = P.$('.tb.s2'); tap(t); ok(W.hands.turns === 1, 'another turns it'); go(3, 18, 3, [3, 8]); const m = W.hold; tap(P.$('.tb.s1'), .8); ok(!W.hold && m.speed > 3, 'a long press throws', m.speed);
    P.run(2);
  { const q = W.train.p[0]; go(q.x, q.z - 2.4, 3, [q.x, q.z]); tap(P.$('.tb.s1')); ok(W.mover === W.train, 'on the train'); P.touch('pointerdown', 1, X, Y); P.touch('pointermove', 1, X, Y - 52); P.run(3); ok(W.train.v > 4, 'pushing up drives it', W.train.v); P.touch('pointermove', 1, X, Y + 52); P.run(2.5); P.touch('pointerup', 1, X, Y);
    ok(W.train.v < 1, 'pulling back stops it', W.train.v); W.train.v = 0; P.run(.1); tap(P.$('.tb.s1')); ok(W.mover === W.feet, 'and off'); }
  W.trials[0].start(); P.run(3.4); let k = 0, far = 0; P.touch('pointerdown', 1, X, Y);
    while (k++ < 600) { const c = W.car, q = along(W, c), a = COURSE.at(q.s + 4 + c.v * .3, {}), g = Math.atan2(a.x - c.x, a.z - c.z), y = W.cam.yaw, x = Math.sin(g) * Math.cos(y) - Math.cos(g) * Math.sin(y), z = Math.sin(g) * Math.sin(y) + Math.cos(g) * Math.cos(y); P.touch('pointermove', 1, X + x * 50, Y + z * 50); P.run(1 / 30);
    far = Math.max(far, W.trial?.n || 0); } P.touch('pointerup', 1, X, Y); ok(far >= 8, 'the racer under one thumb', far); W.trial?.stop(true);
}
P.run(.2, true); ok(P.gl.getError() === 0, 'no graphics errors'); ok(!P.errs.length, 'nothing in the error log', P.errs[0]); end('toys ' + how);
