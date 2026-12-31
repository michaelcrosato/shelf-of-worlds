// The canyon rally from start to finish on the real page. Run: node tests/worlds/canyon.mjs [pad|keys|touch]
import { openPage, ok, end } from '../page.mjs';
const how = process.argv[2] || 'pad', P = await openPage(how === 'touch' ? { touch: true, w: 844, h: 390 } : {}), W = await P.open('canyon'), { app } = P, me = W.me, C = await import('../../worlds/canyon/plan.js'), L = await import('../../worlds/canyon/line.js');
const { hypot, sin, cos, abs, max, min, atan2 } = Math, wrap = a => atan2(sin(a), cos(a)), prompt = () => P.$('#prompt').textContent, said = () => P.$('#say').textContent, go = (x, z, ry) => { me.x = x; me.z = z; me.y = W.space.floor(x, z, 90); if (ry !== undefined) me.ry = ry; W.feet.vx = W.feet.vz = 0; P.run(.2); }, c = W.car;
// follow the road for a while; hold(k) works the controls of the day from what a driver would want
const ride = (s, hold, o = {}) => { const r = { off: 0, prog: 0, t: 0, top: 0, air: 0, slide: 0, resets: 0 }, p = { skill: o.skill ?? .95 }; let last = C.onRoad(c.x, c.z, {})?.s ?? 0;
  while (r.t < s && !(o.until?.(r))) { hold(L.pilot(c, p, 1 / 30)); P.run(1 / 30); r.t += 1 / 30; const q = C.onRoad(c.x, c.z, {}); if (q) { r.prog += C.ds(q.s, last); last = q.s; r.off = max(r.off, abs(q.d) - q.w); } else r.off = 99; r.top = max(r.top, c.speed * 3.6); if (!c.on) r.air += 1 / 30;
  r.slide = max(r.slide, abs(c.beta || 0)); } return r; };
ok(c.speed < .2 && abs(c.y - W.space.floor(c.x, c.z) - .576) < .12, 'the car stands on its springs', c.y - W.space.floor(c.x, c.z)); ok(/orange car/.test(P.$('#goal').textContent), 'the goal is on show', P.$('#goal').textContent);
if (how === 'pad') {
  const p = P.pad(), use = () => P.tap(p, 3), hold = k => { p.axes[0] = k.steer; P.button(p, 7, k.go); P.button(p, 6, k.brake); }, still = () => hold({ steer: 0, go: 0, brake: 0 });
  go(c.x + 1.8, c.z + 1.2); ok(/Get in/.test(prompt()), 'the car offers a seat', prompt()); use(); ok(W.mover === c && app.input.name === 'car', 'triangle gets in'); P.run(.4); ok(/R2/.test(P.$('#say').innerHTML), 'and the pedals are explained', P.$('#say').innerHTML);
    ok(W.driver.visible && me.ghost, 'someone in a helmet is at the wheel');
  c.put(-60, 187, Math.PI / 2); const x0 = c.x; P.button(p, 7, 1); P.run(2); ok(c.x > x0 + 7 && c.speed > 8, 'R2 goes', [c.x - x0, c.speed]); const r = c.ry; p.axes[0] = .6; P.run(.5); p.axes[0] = 0; ok(wrap(c.ry - r) < -.08, 'the stick steers right', c.ry - r); P.button(p, 7, 0); P.button(p, 6, 1); P.run(2.2);
    ok(c.v < .6, 'L2 stops', c.v); P.run(1.5); ok(c.v < -2, 'and then backs up', c.v); P.button(p, 6, 0); P.run(.3);
  c.put(100, 100, 0); P.button(p, 7, 1); P.run(3); P.button(p, 7, 0); p.axes[0] = 1; P.button(p, 0, 1); let b = 0; for (let i = 0; i < 24; i++) { P.run(1 / 30); b = max(b, abs(c.beta)); } P.button(p, 0, 0); p.axes[0] = 0; ok(b > .45, 'cross throws the back out', b); P.button(p, 7, .7); P.run(1.6);
    ok(abs(c.beta) < .3, 'and it gathers itself up again', c.beta); still();
  // slides on the lake are counted and the best is kept
  c.put(112, 122, 2.4); for (let i = 0; i < 9; i++) { hold({ steer: 0, go: 1, brake: 0 }); P.run(1.0); p.axes[0] = 1; P.button(p, 0, 1); P.run(.5); P.button(p, 0, 0); P.run(1.2); if (C.lake(c.x, c.z) > -8) c.put(112, 122, 2.4); } still(); P.run(3.5); ok(W.slides.best > 60, 'slides on the lake score', W.slides.best);
    ok(+localStorage.getItem('pw:canyon:slide') === W.slides.best, 'and the best is kept');
  // out of the car anywhere, back on the road from anywhere
  c.put(60, 120, 1); P.run(.5); P.tap(p, 1); P.run(.7); { const q = C.onRoad(c.x, c.z, {}); ok(q && abs(q.d) < 1.5, 'circle puts the car back on the road', q?.d); } ok(W.R.mOut.uniforms.uFade.value === 1, 'after a fade'); use(); ok(W.mover === W.feet, 'triangle gets out');
    ok(hypot(me.x - c.x, me.z - c.z) < 3.2, 'beside the car'); use(); ok(W.mover === c, 'and in again'); c.roll = 1.4; c.over = 1.95; P.run(.8); ok(abs(c.roll) < .3, 'never left on its roof', c.roll);
  for (const it of W.quest.items) { c.put(it.x + 3, it.z + 3, 0); P.run(.2); ok(it.got, 'sign: ' + it.name); } ok(W.quest.done, 'that makes five');
  // the whole loop, quickly, from where the trial starts, through every one of its gates in turn
  { const T = W.loop, G = T.gates; T.go(W); P.run(.3); ok(W.mover === c && c.speed < .5 && cos(c.ry - G[0].ry) > .3, 'the trial starts at the line, standing still', c.speed); let n = 0, side0 = null;
    const pass = () => { const g = G[n], b = T.body(W); if (!g) return; const f = (b.x - g.x) * sin(g.ry) + (b.z - g.z) * cos(g.ry), l = abs((b.x - g.x) * cos(g.ry) - (b.z - g.z) * sin(g.ry)); if (side0 !== null && side0 < 0 && f >= 0 && l < g.r) { n++; side0 = null; } else side0 = f; };
    const v = ride(170, k => { pass(); hold(k); }, { until: r => n === G.length || r.prog > C.LEN + 60 }); ok(n === G.length, 'through all the gates', [n, G.length]); still(); ok(v.prog > C.LEN - 5 && v.t < 125, 'a lap of the loop', JSON.stringify(v)); ok(v.off < 1.5, 'on the road all the way', v.off);
    ok(v.air > .4, 'with daylight under the wheels', v.air); ok(v.top > 95, 'and quick', v.top); console.log('  lap', v.t.toFixed(1), 's, top', v.top.toFixed(0), 'km/h, air', v.air.toFixed(1), 's'); }
  // the clock
  if (W.trials) { const T = W.trials[0]; ok(/loop/i.test(T.o?.title || T.title || ''), 'the trial is there'); }
  // the race
  P.tap(p, 9); const rows = W.def.things(W); ok(rows.length === 3 && rows[2].state === 'Done', 'three things to do, and the signs are done', JSON.stringify(rows.map(r => r.state))); rows[0].go(); P.run(.4); ok(app.state === 'play' && W.race.on && W.race.hold, 'the race lines up'); const a = c.x; P.button(p, 7, 1); P.run(1.4);
    ok(abs(c.x - a) < .6 && c.rev > .4, 'held until the flag, engine singing', [c.x - a, c.rev]); P.run(2.2); ok(W.race.go, 'and away');
  { const v = ride(330, k => hold(k), { skill: 1, until: () => W.race.over }); still(); ok(W.race.over >= 1 && W.race.over <= 4, 'two laps to a finish', [W.race.over, v.t]); ok(/place/.test(said()), 'the place is read out', said()); ok(+localStorage.getItem('pw:canyon:race') === W.race.over, 'and kept');
    const T = W.race.all.map(q => (q.prog / C.LEN).toFixed(2)); console.log('  race: place', W.race.over, 'in', W.race.t.toFixed(1), 's, laps done', T.join(' ')); ok(W.race.rivals.every(q => q.prog > C.LEN * 1.6), 'the rivals keep up', T); P.run(12); ok(!W.race.on && W.race.rivals.every(q => q.parked), 'then everyone parks'); }
}
if (how === 'keys') {
  const down = new Set(), key = (k, on) => { if (on !== down.has(k)) { P.key(k, on); on ? down.add(k) : down.delete(k); } }, hold = k => { key('KeyA', k.steer < -.22); key('KeyD', k.steer > .22); key('KeyW', k.go > .3); key('KeyS', k.brake > .25); }; go(c.x + 1.8, c.z + 1.2); P.press('KeyE'); ok(W.mover === c, 'E gets in');
    const q = C.at(-12); c.put(q.x, q.z, q.ry, q.y + 1); const v = ride(75, hold, { skill: .75 }); hold({ steer: 0, go: 0, brake: 0 }); ok(v.prog > 1100, 'keys drive the road', JSON.stringify(v)); ok(v.off < 6, 'and stay near it', v.off); console.log('  keys: ', JSON.stringify(v)); P.press('KeyR'); P.run(.8);
    ok(c.speed < 6, 'R starts again from the road'); key('KeyS', true); P.run(1.2); key('KeyS', false); P.press('KeyE'); P.run(1.5); ok(W.mover === W.feet, 'E gets out', c.speed);
}
if (how === 'touch') {
  const w = 844, h = 390, X = w * .2, Y = h * .7; go(c.x + 1.8, c.z + 1.2); { const u = P.$('.tb.ctx'); ok(!u.hidden && /Get in/.test(u.textContent), 'the button says get in', u.textContent); P.touch('pointerdown', 4, 10, 10, u); P.touch('pointerup', 4, 10, 10, u); P.run(.1); } ok(W.mover === c, 'and does'); const q = C.at(-12);
    c.put(q.x, q.z, q.ry, q.y + 1); c.fresh = true; P.run(.1); P.touch('pointerdown', 1, X, Y); let n = 0, ax = 0, ay = -1; // a thumb looks up a few times a second and pushes roughly where the road goes
  const thumb = () => { if (n++ % 6 === 0) { const s = C.onRoad(c.x, c.z, {})?.s ?? 0, t = C.at(s + 9 + c.v * .75), a = atan2(t.x - c.x, t.z - c.z), y0 = W.cam.yaw; ax = sin(a) * cos(y0) - cos(a) * sin(y0); ay = sin(a) * sin(y0) + cos(a) * cos(y0); ax = Math.round(ax * 5) / 5;
    } P.touch('pointermove', 1, X + ax * 50, Y + ay * 50); }; const v = ride(80, thumb); P.touch('pointerup', 1, X, Y); ok(v.prog > 1150, 'a thumb drives the road', JSON.stringify(v)); ok(v.off < 5, 'and stays near it', v.off); console.log('  touch:', JSON.stringify(v)); const b = P.$('.tb.s1');
    P.touch('pointerdown', 5, 0, 0, P.$('.tb.s2')); P.run(2); P.touch('pointerup', 5, 0, 0, P.$('.tb.s2')); P.run(.5); P.touch('pointerdown', 4, 10, 10, b); P.touch('pointerup', 4, 10, 10, b); P.run(.2); ok(W.mover === W.feet, 'the get out button works', c.speed);
}
P.run(.2, true); ok(P.gl.getError() === 0, 'no graphics errors'); ok(!P.errs.length, 'nothing in the error log', P.errs[0]); end('canyon ' + how);
