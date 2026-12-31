// The Cloud Cup, flown from the line to the last gate by somebody who only looks where the way goes and is not very good at it. Part of tests/worlds/sky.mjs:
//   node tests/worlds/sky.mjs cup [keys|touch|two]
import { openPage, ok, end } from '../page.mjs'; import { createCanvas } from '../../tools/soft.mjs';
const { hypot, atan2, max, min, abs, sin, cos, round, PI } = Math, wrap = a => atan2(sin(a), cos(a));
export async function cup(kind) {
  kind ||= 'pad';
  const touch = kind === 'touch', P = await openPage(touch ? { touch: true, w: 390, h: 844 } : {}), { app } = P; let W = await P.open('sky');
    const say = () => P.$('#say').textContent, text = s => P.$(s)?.textContent || '', kept = () => JSON.parse(P.win.localStorage.getItem('pw:sky:cup') || '{}'), p = touch || kind === 'keys' ? null : P.pad(); if (p) P.tap(p, 1); if (kind === 'keys') P.press('KeyQ'); P.run(.2);
  const T0 = [P.w * .2, P.h * .75]; let down = false; const on = {}, key = (k, v) => { if (!!on[k] !== v) P.key(k, on[k] = v); }, stick = (x, y, q = p) => { if (q) { q.axes[0] = x; q.axes[1] = y; } else if (touch) { if (!down) { P.touch('pointerdown', 1, ...T0); down = true;
    } P.touch('pointermove', 1, T0[0] + x * 60, T0[1] + y * 60); } else { key('KeyA', x < -.3); key('KeyD', x > .3); key('KeyW', y < -.3); key('KeyS', y > .3); } }, rest = () => { if (touch && down) { P.touch('pointerup', 1, ...T0); down = false; } else stick(0, 0); };
  // a careful pilot, a little late with everything (touch: one thumb, in half steps, and off by some metres)
  const pilot = (W, skill, slow) => { let t = 0, tick = 0, n = [0, 0]; const L = []; return dt => { const w = W.wing, R = W.trial, C = R?.C; if (!C || W.mover !== w) return [0, 0]; t += dt; if ((tick -= dt) <= 0) { tick = slow ? .22 : .06;
    const k = R.k, g = C.P[min(C.n - 1, k + round(6 + w.v * .22))], q = [0, 1, 2].map(i => g[i] + (1 - skill) * 7 * sin(t * (.7 + i * .31) + i * 2)), a = wrap(atan2(q[0] - w.x, q[2] - w.z) - w.ry), up = max(-1, min(1, atan2(q[1] - w.y, hypot(q[0] - w.x, q[2] - w.z)) * 1.6));
    n = [max(-1, min(1, -a * 1.9)), slow ? -up : up]; if (slow) n = n.map(v => round(v * 2) / 2); } L.push(n); if (L.length > round((1.3 - skill) * 14)) L.shift(); return L[0]; }; };
  const fly = (skill, most = 170) => { const R = W.trial, f = pilot(W, skill, touch); let t = 0; while (W.trial === R && R.on && t < most) { stick(...f(1 / 30)); P.run(1 / 30); t += 1 / 30; } rest(); return R; };
  // carried along the way instead of flown, for the parts that are not about flying
  const carry = (R, v = 70) => { const C = R.C, w = W.wing; while (R.hold || W.mover !== w && R.on) P.run(.1); let s = R.e.s; for (let i = 0; i < 1500 && R.on; i++) { s = min(C.len + 6, s + v / 30); let k = 0; while (k < C.n - 2 && C.S[k + 1] < s) k++;
    const a = C.P[k], b = C.P[k + 1], f = min(1.6, (s - C.S[k]) / (C.S[k + 1] - C.S[k])); w.x = a[0] + (b[0] - a[0]) * f; w.y = a[1] + (b[1] - a[1]) * f; w.z = a[2] + (b[2] - a[2]) * f; w.ry = atan2(b[0] - a[0], b[2] - a[2]); w.v = 20; w.vx = w.vy = w.vz = w.wx = w.wy = w.wz = 0; P.run(1 / 30);
    } P.run(.1); };
  const cup = W.cup, me = () => W.me; cup.source = () => createCanvas(P.w, P.h); // (jsdom's own canvas cannot be drawn from)
  ok(cup.racers.length === 5 && cup.racers.every(r => r.state === 'rest'), 'five others wait on islands of their own'); ok(!cup.now && !cup.hoops.day.visible, 'and no gate hangs in the air');
  if (kind === 'two') {
    let b = P.pad({ index: 1, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 0, value: i === 0 ? 1 : 0 })) }); P.run(.1); b.buttons[0] = { pressed: false, value: 0 }; P.run(.1); P.tap(b, 9); P.run(.3); ok(W.two, 'a second player joins'); cup.start('roots'); P.run(.3);
      const R = cup.now, T = R.twin; ok(R.on && T?.on && cup.all.length === 7, 'both are at the line, with the five', cup.all?.length); const K = W.two.kept; ok(hypot(W.me.x - K.me.x, W.me.z - K.me.z) > 2, 'side by side'); const f = pilot(W, .9), W2 = { get wing() { return W.two.kept.wing;
      }, get mover() { return W.two.kept.mover; }, get trial() { return W.two.kept.trial; } }, g = pilot(W2, .5); let t = 0; while ((R.on || T.on) && t < 190) { stick(...f(1 / 30)); stick(...g(1 / 30), b); P.run(1 / 30); t += 1 / 30; } ok(R.e.done && T.e.done, 'both fly it to the end', [R.t, T.t]);
      ok(R.e.place !== T.e.place && R.e.place > 0 && T.e.place > 0, 'each with a place of their own', [R.e.place, T.e.place]); ok(kept().best.roots === R.e.place, 'player one\'s is kept', kept().best); ok(W.two.kept.wing.o.air !== W.wing.o.air, 'and each had their own wind');
      for (let i = 0; i < 200 && cup.now; i++) P.run(.1); ok(!cup.now && !W.trial && !W.two.kept.trial, 'then it is over for both'); app.solo(); P.run(.3); ok(!W.two, 'and one may leave');
  } else {
    // ---- from the board to the line
    const at = cup.front; if (W.mover !== W.feet) W.board(W.feet, true); Object.assign(me(), { x: at[0], z: at[1], y: W.space.floor(at[0], at[1], 90), ry: 2.7 }); P.run(.3); const asks = touch ? text('.tb.ctx') : text('#prompt'); ok(/Race/.test(asks), 'the board by the ramp asks', asks);
      if (touch) { const u = P.$('.tb.ctx'); P.touch('pointerdown', 4, 10, 10, u); P.run(.05); P.touch('pointerup', 4, 10, 10, u); } else if (p) P.tap(p, 3); else P.press('KeyE'); P.run(.2); const R = cup.now; ok(R?.on && R.hold && R.C.id === 'roots', 'and puts you at the line of the first course');
      ok(/Cloud Cup|Root and branch/.test(say()), 'which is named', say()); ok(cup.crew.every(r => r.state === 'line') && cup.crew.every(r => abs(r.gy - me().y) < 1), 'with everybody else, on the grass beside you');
      ok(cup.hoops.day.count >= 3 && cup.hoops.day.count < 7, 'the next few gates hang there, and no more', cup.hoops.day.count); const z = me().z; stick(0, -1); P.run(1); ok(abs(me().z - z) < .01, 'nobody runs before the horn'); for (let i = 0; i < 40 && R.hold; i++) P.run(.1); P.run(.6);
      ok(cup.crew.filter(r => r.state === 'run').length >= 4, 'then everybody runs'); P.run(2.6); ok(W.mover === W.wing && cup.crew.every(r => r.air), 'and the ground stops, and every wing opens', cup.crew.map(r => r.state));
      ok(/of 6/.test(text('#clock')), 'the clock says where you lie', text('#clock')); ok(P.$('#way') && !P.$('#way').hidden && / m$/.test(text('#way').trim()), 'and the mark hangs on the next gate', text('#way')); rest();
    // ---- flown, not carried
    const log = [], was = cup.call.bind(cup); cup.call = (...a) => { log.push(a[1]); return was(...a); }; const F = fly(touch ? .3 : kind === 'keys' ? .7 : .8); ok(F.e.done, 'a middling pilot gets round', [F.n, F.t]); ok(F.t > 75 && F.t < 130, 'in about a minute and a half', F.t);
      if (touch) ok(F.e.place <= 4, 'one thumb is enough for the middle of the field', F.e.place); ok(touch || P.$('.cupshot') && kept().shot?.roots, 'and a photo at the line'); ok(F.mid > 2, 'some of it through the middle', F.mid);
      ok(new RegExp(F.e.place === 1 ? 'First' : 'of 6').test(say()), 'the place is told', say()); ok(kind !== 'pad' || log.length > 1, 'the others had something to say on the way', log);
      ok(kept().best.roots === F.e.place && kept().time.roots > 60 && kept().won.includes('leaf'), 'kept, with new cloth', JSON.stringify(kept())); ok(W.wingrig.art && kept().wear, 'which is on the wing already'); const own = Object.keys(P.win.localStorage).filter(k => /cup/.test(k));
      ok(own.length === 1 && own[0] === 'pw:sky:cup', 'all under one name', own); for (let i = 0; i < 90 && !/cloth/.test(say()); i++) P.run(.1); ok(/New cloth/.test(say()), 'and it says so', say());
    for (let i = 0; i < 200 && cup.now; i++) P.run(.1); ok(!cup.now && !cup.hoops.day.visible && W.wing.o.air !== undefined && !W.wing.o.aloft, 'afterwards the sky is as it was'); for (let i = 0; i < 80; i++) P.run(.5);
      ok(cup.racers.every(r => r.state === 'rest'), 'and they have gone home', cup.racers.map(r => r.state));
    if (kind === 'pad') {
      // ---- the gallop: one more of the band for each place gained
      { const { GALLOP } = await import('../../worlds/sky/song.js'), { BAND } = await import('../../engine/audio/band.js'), had = []; let odd = 0; for (let n = 6; n > 0; n--) { const s = GALLOP(() => n), V = new Set(); for (let b = 0; b < s.bars; b++) for (const q of s.make(b)) { V.add(q.voice);
        if (!BAND[q.voice] || !(q.k > 0 && q.k < .5) || q.notes.some(([a, m, l, v = 1]) => !(a >= 0 && a < 3.3 && l > 0 && v > 0 && v <= 1.6) || [].concat(m).some(x => !(x > 27 && x < 109)))) odd++; } had.push(V.size);
        } ok(!odd && had.every((v, i) => !i || v >= had[i - 1]) && had.at(-1) >= had[0] + 3, 'the band grows with every place', [odd, had]); }
      // ---- what helps, and what does not
      cup.start('roots'); let Q = cup.now; while (Q.hold) P.run(.1); P.run(3); const w = W.wing, C = Q.C, put = (s, v = 20) => { let k = 0; while (k < C.n - 2 && C.S[k + 1] < s) k++; const a = C.P[k];
        Object.assign(w, { x: a[0], y: a[1], z: a[2], v, ry: atan2(C.T[k * 3], C.T[k * 3 + 2]), pitch: 0, roll: 0 }); Q.k = k; Q.n = C.gates.findIndex(g => g.s > s); Q.was = null; Q.kick = 0; P.run(1 / 60); }; const G = C.gates[3]; put(G.s - 12); P.run(.8);
        ok(Q.mid === 1 && w.v > 20, 'the middle of a gate pushes', [Q.mid, w.v]); put(G.s - 6); w.x += cos(G.ry) * (G.r + 9); w.z -= sin(G.ry) * (G.r + 9); const m = Q.missed; P.run(.6); ok(Q.missed === m + 1 && /Wide/.test(say()), 'going wide of one costs a little wind', say());
        const r = cup.crew.find(q => q.id === 'nana'); put(700, 20); Object.assign(r, { s: Q.e.s + 9, a: 0, b: 0, va: 0, vb: 0, state: 'air', v: 20 }); r.startle = k => { r.shook = k; }; let tw = 0; for (let i = 0; i < 20; i++) { P.run(.05); tw = max(tw, Q.tw || 0);
        } ok(tw > .2, 'close behind somebody the air is still', tw); r.brush = 0; r.x = 0; for (let i = 0; i < 40 && !r.shook; i++) { Object.assign(w, { x: r.x + 1.5, y: r.y, z: r.z + 1.5 }); P.run(.05); } ok(r.shook, 'and they feel you go by');
      put(C.gates[3].s + 10); w.y = -95; P.run(.2); ok(w.gust, 'fall into the cloud and it throws you up'); for (let i = 0; i < 60 && w.gust; i++) P.run(.1); const N = Q.gate(Q.n); ok(!w.gust && hypot(w.x - N.x, w.z - N.z) < 110, 'to a place in front of the next gate', hypot(w.x - N.x, w.z - N.z));
        Q.stop(); P.run(.1); ok(!cup.now && W.trial === null, 'it can be given up from the menu');
      // ---- the other two, and supper
      cup.start('breath'); Q = cup.now; carry(Q); ok(Q.e.done && Q.e.place === 1 && kept().won.includes('first') && kept().won.includes('cloud'), 'the second course, won', JSON.stringify(kept().won)); P.run(1); ok(cup.next().id === 'lantern', 'the board has the last one next', cup.next().id);
        cup.start('lantern'); Q = cup.now; P.run(2); ok(W.skies.now === 'dusk' && cup.hoops.night.visible && W.whale.stay, 'dusk, lanterns, and the whale is asked to wait'); carry(Q, 60); ok(hypot(W.whale.x + 1, W.whale.z - 98) < 40 && W.whale.y > 10, 'it did', [W.whale.x, W.whale.y, W.whale.z]);
        ok(Q.e.done && Object.keys(kept().best).length === 3, 'all three are flown'); for (let i = 0; i < 250 && !W.dining; i++) P.run(.1); ok(W.dining && W.table.m.visible, 'then there is supper'); P.run(2); ok(/Supper/.test(say()), 'under the lanterns', say());
        const S = W.crowd.people.filter(q => abs(q.x - W.table.x) < 3.4 && abs(q.z - W.table.z) < 1.2); ok(S.length >= 13, 'with everybody at the table', S.length); ok(new Set(S.map(q => q.x.toFixed(1) + q.z.toFixed(1))).size === S.length, 'each on a place of their own'); P.run(27);
        ok(kept().supper && kept().won.includes('dawn') && /Cloud Cup/.test(say()), 'the cup is handed over', say()); P.tap(p, 0); P.run(.5); ok(!W.dining && W.mover === W.feet && !me().busy, 'and you get up when you like'); P.run(6); ok(W.skies.now === 'sunrise', 'the morning comes back', W.skies.now);
        ok(W.talk.arch.act === 'kite' || abs(W.talk.arch.x - W.table.x) > 20, 'and everyone is where they were');
      // ---- the shelf, the menu, the goose
      const { passport } = await import('../../worlds/sky/passport.js'), { reader } = await import('../../engine/ui/passport.js'), L = passport(reader('sky')).lines;
        ok(L.length === 6 && L.filter(l => l.medal >= 0).length >= 3 && L.at(-1).state, 'cups for the cabinet, and lines for the passport', L.map(l => l.name + ' ' + l.state).join(', ')); const row = W.def.menu(W)[0];
        ok(row.page().length === 7 && row.page().filter(q => q.state !== 'Not yet').length >= 5, 'the cloths to choose from', row.page().map(q => q.name + ' ' + q.state)); row.page()[0].go(); ok(kept().wear === 'morning' && !W.wingrig.art, 'and the old stripes come back');
        const T = W.def.things(W).map(t => t.name); ok(T.filter(n => /Cloud Cup/.test(n)).length === 3 && T.some(n => /goose/.test(n)), 'they are on the list', T); const goose = cup.racers.find(q => q.id === 'goose');
        Object.assign(me(), { x: goose.x + .8, z: goose.z + .8, y: W.space.floor(goose.x + .8, goose.z + .8, 90) }); P.run(.3); ok(/goose/.test(text('#prompt')), 'the goose waits behind the hut', text('#prompt')); P.tap(p, 3); P.run(.2);
        ok(cup.now?.C.id === 'goose' && cup.all.length === 2, 'and races you, for no reason'); carry(cup.now); ok(kept().goose && kept().won.includes('goose'), 'first home gives a sixth cloth', JSON.stringify(kept().won)); ok(kept().won.length === 6, 'which makes six', kept().won.length);
      app.leave(); W = await P.open('sky'); ok(W.cup.K.supper && W.table.m?.visible && W.wingrig.art, 'all of it is there next time'); app.restart(); for (let i = 0; i < 400 && app.state !== 'play'; i++) await new Promise(r => setTimeout(r, 50));
        ok(!app.world.cup.K.best.roots && !app.world.wingrig.art, 'and a fresh start is fresh');
    }
  }
  P.run(.1, true); ok(P.gl.getError() === 0, 'no graphics errors'); ok(!P.errs.length, 'nothing in the error log', P.errs[0]); end('sky cup ' + kind); void PI;
}
