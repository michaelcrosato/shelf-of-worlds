// Down the river, the jungle's second chapter: with a controller from the pool to the sea and home again, then steering, falling in, the shell and a painting with keys, and with fingers.
// Run: node tests/worlds/jungle.mjs river [pad|keys|touch|two|all]
import { openPage, ok, end } from '../page.mjs';
const how = process.argv[2] || 'all', { hypot, atan2, sin, cos, PI, abs, max, min } = Math;
if (how === 'all') { const { spawnSync } = await import('child_process'); let bad = 0; for (const h of ['pad', 'keys', 'touch', 'two']) bad |= spawnSync(process.execPath, [process.argv[1], h], { stdio: 'inherit' }).status;
  process.exit(bad ? 1 : 0); }
const touch = how === 'touch', w = touch ? 390 : 480, h = touch ? 844 : 270, P = await openPage({ touch, w, h }), p = how === 'pad' || how === 'two' ? P.pad() : null;
// the temple is awake already
localStorage.setItem('pw:jungle:quest', '[0,1,2,3]'); localStorage.setItem('pw:jungle:awake', '1'); let W = await P.open('jungle'), me = W.me, R = W.ride; if (p) P.tap(p, 1); P.run(.3);
const K = {}, key = (c, on) => { if (!!K[c] === !!on) return; K[c] = on; P.key(c, on); }; let thumb = 0; const big = [w * .25, h * .72];
const stick = (x, y) => { if (p) { p.axes[0] = x; p.axes[1] = y; } else if (touch) { const m = hypot(x, y); if (!m) { if (thumb) P.touch('pointerup', 1, ...big); thumb = 0; return; } if (!thumb) {
  P.touch('pointerdown', 1, ...big); thumb = 1; } P.touch('pointermove', 1, big[0] + x * 56, big[1] + y * 56); } else { key('KeyW', y < -.38); key('KeyS', y > .38); key('KeyA', x < -.38); key('KeyD', x > .38); } };
const press = k => { if (p) P.tap(p, { jump: 0, use: 3, bell: 2 }[k], .03); else if (touch) { const b = P.$({ jump: '.tb.s0', use: '.tb.s1', bell: '.tb.s2' }[k]); P.touch('pointerdown', 7, 10, 10, b); P.run(.04);
  P.touch('pointerup', 7, 10, 10, b); P.run(.04); } else P.press({ jump: 'Space', use: 'KeyE', bell: 'KeyR' }[k], .04); };
const said = t => P.$('#say').textContent.includes(t), label = () => W.near ? W.spots.label(W.near) : '', put = (x, z, ry = PI) => { if (W.mover !== W.feet) W.board(W.feet, true);
  Object.assign(me, { x, z, y: W.space.floor(x, z, 60), ry, busy: false }); W.feet.good = []; W.cam.snap(me, ry + PI); P.run(.25); }, until = (f, t = 30) => { let n = 0; while (!f() && n < t) { P.run(.1); n += .1; } return n; };
// hands on the sweep: hold to a line, q metres left of the middle, until s metres along
const steer = (s, q = () => 0, t = 200) => { let n = 0; const F = W.raft; while (F.s < s && n < t && R.at === 'river') { const want = (typeof q === 'function' ? q(F.s) : q) - F.q; stick(max(-1, min(1, -want * .5)), 0); P.run(.1);
  n += .1; } stick(0, 0); return n; }, line = s => s > 266 && s < 308 ? 5.7 : s > 376 && s < 396 ? 2 : s > 440 && s < 456 ? -.6 : s > 470 && s < 500 ? 1.2 : 0;
// Orla paints what you look at
const paint = i => { until(() => label() === 'Stop here', 6); press('use'); P.run(.6); const F = W.raft, a = F.s; ok(F.fix && label() === 'Paint this view', 'the raft is held for Orla, ' + (i + 1), label()); P.run(1.5);
  ok(abs(F.s - a) < 1.6, 'and stays where it is', F.s - a); press('use'); P.run(.3); ok(R.painting && W.painter.hold, 'she begins to paint'); P.run(8.4);
  ok(R.st.pics.includes(i) && R.body.canvas.u.uPic.value === R.studio.pics[i] && R.studio.pics[i], 'and it is the view you chose'); until(() => !F.fix, 6); ok(!F.fix, 'then you drift on'); };

if (how === 'pad') {
  // the pool
  ok(!R.landed && !W.painterGone && W.quest.o.title !== 'Down the river', 'nothing of it is there while you stand by the camp'); put(-33, 0); P.run(.5); ok(R.landed && W.painterGone, 'once you have gone, Orla is at the pool');
    put(R.next() ? -65.6 : 0, -4.6, -2.4); P.run(.3); ok(label() === 'Talk to Orla', 'she can be talked to there', label() + me.x + ' ' + me.y); press('use'); P.run(.3); ok(said('Orla'), 'and has an idea');
    ok(W.quest.o.title === 'Down the river' && W.quest.got() === 0, 'which is the new goal');
  for (const [x, z, n] of [[-36.6, 1.2, 'rope'], [-46.4, 2.6, 'barrels'], [-57.2, -1.6, 'bamboo']]) { put(x + 1.3, z + .8, -2); ok(/^Take/.test(label()), 'there lies ' + n, label()); press('use'); P.run(.3);
    ok(R.has(n), 'and is taken'); } ok(R.body.canes.visible && R.body.oar.visible, 'the raft lies by the landing'); put(-69.4, -8.5, -2.4); ok(label() === 'Push off', 'one can push off', label()); press('use'); P.run(4);
    ok(R.at === 'pool' && W.raft.x < -73, 'out over the pool', W.raft.x); until(() => R.at === 'river', 30); P.run(1.2);
    ok(R.at === 'river' && W.down.on && W.down.part === 0, 'through the dark under the fall, and into the green'); const D = W.down;
  ok(!D.home.root.visible && D.away.root.visible && W.space.height !== W.def.map.height, 'the first place is put away'); ok(D.built[0] === 2 && D.built[1] === 2 && !D.built[3], 'only this part and the next are built',
    D.built.join()); ok(W.mover === W.raft && me.act === 'angle' && W.input.name === 'raft', 'you stand at the sweep');
  // it goes by itself
  const s0 = W.raft.s; P.run(6); ok(W.raft.s > s0 + 8, 'the river carries you without a hand', W.raft.s - s0); stick(1, 0); P.run(1.6); const q1 = W.raft.q; stick(-1, 0); P.run(3); stick(0, 0);
    ok(W.raft.q > q1 + 1.2, 'the sweep takes you from side to side', [q1, W.raft.q].join()); const f0 = R.st.got.length; steer(94, s => s < 86 ? 2.2 : 3.2);
    ok(R.st.got.length > f0, 'fruit is picked as you pass', R.st.got.length); paint(0);
  steer(150, s => s < 136 ? -1.4 : 0); P.run(2); ok(R.st.pals.includes('sloth'), 'the sloth comes aboard', R.st.pals.join()); steer(228);
    ok(D.part === 1 && D.built[2] === 2 || until(() => D.built[2] === 2, 8) < 8, 'the canyon, and the next part is built on the way', D.built.join()); ok(!D.T[0].G.visible, 'what lies behind is put away'); press('bell');
    P.run(5); ok(R.st.t_echo, 'the faces answer the shell');
  steer(250, line); paint(1); steer(310, line); ok(W.raft.s > 308, 'past the fallen head', W.raft.s); until(() => R.gateNear, 90); P.run(8); ok(W.raft.s < 392 && W.raft.fix, 'the old gate is shut', W.raft.s);
    for (let i = 0; i < 3; i++) { ok(/Turn/.test(label()), 'a wheel to turn, ' + (i + 1), label()); press('use'); P.run(1.6); } P.run(2); ok(R.st.gate && D.gateK > .3 && D.bar.off, 'three turns open it', D.gateK);
    steer(414, line); ok(D.part === 2, 'and the water takes you with it', W.raft.s);
  // white water
  let fast = 0, flex = 0, dips = 0; const on = W.def.on; W.def.on = (a, what, b) => { if (what === 'dip') dips++; return on.call(W.def, a, what, b); };
    for (let i = 0; i < 400 && W.raft.s < 548; i++) { steer(W.raft.s + .6, line, 4); fast = max(fast, W.raft.speed); flex = max(flex, abs(W.raft.flex)); } W.def.on = on; ok(fast > 6, 'it is fast', fast);
    ok(flex > .12, 'the raft bends', flex); ok(W.raft.s > 545 && W.raft.y < 1, 'down the three steps', [W.raft.s, W.raft.y].join()); void dips; paint(2); steer(590); until(() => R.st.pals.includes('capy'), 20);
    ok(R.st.pals.includes('capy'), 'the one on the log is aboard'); steer(630); ok(D.part === 3, 'the drowned city'); paint(3); P.run(3.5); ok(R.st.pals.includes('heron'), 'a heron joins'); stick(0, -1);
    until(() => W.raft.s > 806, 160); stick(0, 0); ok(D.part === 4, 'pushed along, on to the mouth', W.raft.s); steer(826); paint(4); ok(R.st.pics.length === 5, 'five pictures'); steer(900);
    ok(R.lampN > .3, 'lamps come on as you come near', R.lampN); until(() => R.at === 'village', 60);
  ok(R.at === 'village' && W.mover === W.feet && me.y > .8, 'and you step ashore', [R.at, me.y].join()); ok(W.villagers.length === 7 && W.villagers.every(q => q.visible), 'where people have waited'); P.run(1);
    const at = (x, z, ry) => { const q = R.W.ride.next ? null : null; void q; const [X, Z] = V.VIL.at(x, z); put(X, Z, ry); }, V = await import('../../worlds/jungle/riverparts.js'); at(0, 4); stick(0, -1); P.run(1.2);
    stick(0, 0); ok(me.y > .4, 'the boards can be walked on, and the raft', me.y); at(8, 12.2); ok(/^Sit/.test(label()), 'there is a place at the table', label()); press('use'); P.run(1);
    ok(R.st.done && me.act === 'bench', 'and it is yours'); P.run(4); stick(0, 1); P.run(.4); stick(0, 0); P.run(.5); ok(W.mover === W.feet && !me.busy, 'you can get up again'); at(-5.4, 7.6);
    ok(label() === 'Look at the pictures' && R.lineUp.every(c => c.mesh.visible && c.tex), 'all five hang on the line', label()); press('use'); P.run(3); at(18, -2); ok(/Fly home/.test(label()), 'there is a way home', label());
    press('use'); until(() => R.at === 'home', 12); P.run(1.5);
  ok(!W.down.on && W.down.home.root.visible && me.x < -60 && W.space.height === W.def.map.height, 'back at the pool', me.x);
    ok(W.quest.o.title !== 'Down the river' && W.quest.done && W.mover === W.feet, 'with the first story as it was'); ok(W.space.floor(0, -23, 60) > 31, 'and its stair still out'); put(3, 14);
    ok(me.y > 9, 'one can walk about', me.y); P.run(.5);
  // kept, and cleared
  W = await P.open('jungle'); me = W.me; R = W.ride; P.run(.5); ok(R.st.done && R.st.pics.length === 5 && R.st.pals.length > 2, 'all of it is there next time', JSON.stringify(R.st)); const rows = W.def.things(W);
    ok(rows.find(r => r.name === 'Down the river').state === 'Done' && rows.length > 7, 'the menu says so, and offers every part'); rows.find(r => r.name === 'The drowned city').go(); until(() => R.at === 'river', 40);
    ok(W.down.part === 3, 'one of them can be chosen', W.down.part); for (const k of ['night', 'p0']) { W.skies.go(k); P.run(4); ok(W.skies.on() === k, 'an hour of its own: ' + k); } W.def.forget(W);
    ok(!localStorage.getItem('pw:jungle:river'), 'and it can be started again'); W = await P.open('jungle'); ok(!W.ride.st.done && !W.ride.st.pics.length, 'from nothing');
} else if (how === 'two') {
  // two on one raft: the second has the front sweep
  W.def.things(W).find(r => r.name === 'Down the river').go(); until(() => R.at === 'river', 40); P.run(1);
    const b = P.pad({ index: 1, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 0, value: i === 0 ? 1 : 0 })) }); P.run(.2); P.button(b, 0, 0); P.run(.2); P.tap(b, 9); P.run(1.2); const T = W.two;
    ok(T && T.kept.mover?.act === 'bow' && W.mover === W.raft, 'the second steps to the front sweep', T?.kept.mover?.act); const F = W.raft, me2 = T.kept.me;
    ok(hypot(me2.x - F.x, me2.z - F.z) < 3 && me2.y > F.y - .5, 'and stands on the raft', hypot(me2.x - F.x, me2.z - F.z)); const q0 = F.q; b.axes[0] = 1; P.run(2.2); b.axes[0] = 0; const q1 = F.q; b.axes[0] = -1; P.run(3.4);
    b.axes[0] = 0; ok(q1 - q0 !== 0 && abs(F.q - q1) > .7, 'which steers too', [q0, q1, F.q].join()); P.run(.1, true); ok(P.gl.getError() === 0, 'both halves are drawn'); press('jump'); P.run(.5);
    ok(W.mover === F.dip && T.kept.mover?.act === 'bow', 'one may fall in while the other stays'); until(() => W.mover === F, 14); W.def.things(W).find(r => r.name === 'Down the river'); R.dive(905);
    until(() => R.at === 'village', 90); P.run(.5); ok(R.at === 'village' && W.mover === W.feet && T.kept.mover === T.kept.feet, 'both step ashore', [R.at, T.kept.mover?.act].join());
    ok(hypot(W.me.x - me2.x, W.me.z - me2.z) > .5, 'side by side'); R.fly(); until(() => R.at === 'home', 20); P.run(1); ok(!W.down.on && me2.x < -55 && W.me.x < -55 && me2.y < 6, 'and both fly home', [me2.x, me2.y].join());
} else {
  W.def.things(W).find(r => r.name === 'Down the river').go(); until(() => R.at === 'river', 40); P.run(1.2); ok(R.at === 'river' && W.down.part === 0, 'from the list, through the dark, to the river'); const F = W.raft, s0 = F.s;
    P.run(5); ok(F.s > s0 + 6, 'it drifts by itself', F.s - s0); stick(1, 0); P.run(1.8); const q1 = F.q; stick(-1, 0); P.run(3.2); stick(0, 0); ok(F.q > q1 + 1, 'and is steered', [q1, F.q].join()); const v = F.speed;
    stick(0, -1); P.run(2.5); stick(0, 0); ok(F.speed > v + .4, 'pushed on', [v, F.speed].join()); press('jump'); P.run(.4); ok(W.mover === F.dip && said('In you go'), 'jump goes in', W.mover.act); until(() => W.mover === F, 14);
    ok(W.mover === F, 'and you are back aboard by yourself'); press('bell'); P.run(.3); ok(R.blew > W.t, 'the shell is blown'); if (touch) ok(P.$('.tb.s0') && P.$('.tb.s2'), 'with buttons of its own'); steer(94); paint(0);
    if (touch) { W.def.things(W).find(r => r.name === 'The green tunnel').go(); until(() => R.dk === null, 10); ok(F.s < 60, 'and back to the start of it', F.s); }
  for (const t of W.trials) if (t.o.id === 'white') { t.start(); until(() => t.on && !t.hold, 40); ok(t.on && W.down.part === 2, 'the timed run begins at the first step', W.down.part); steer(566, line, 60); P.run(1);
    ok(t.best && t.best.time < 60, 'and can be done', t.best?.time); }
}
P.run(.1, true); ok(P.gl.getError() === 0, 'no graphics errors'); ok(!P.errs.length, 'nothing in the error log', P.errs[0]); end('jungle river ' + how);
