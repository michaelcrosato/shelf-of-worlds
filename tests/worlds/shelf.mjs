// The shelf room on the real page: walking to three models by pad, keys or touch, going in and coming back to the same place, the passport, pictures, medals and cards, sitting down,
// and that every world on the list stands there. Run: node tests/worlds/shelf.mjs [pad|keys|touch]
import { openPage, ok, end } from '../page.mjs';
import { easel, createCanvas } from '../easel.mjs';
import { MODELS } from '../../worlds/models.js';
import { bays } from '../../worlds/shelves.js';
import { places, CHAIR, TABLE, STOVE, DESK, LADDER } from '../../worlds/shelf/plan.js';
const how = process.argv[2] || 'pad', P = await openPage(how === 'touch' ? { touch: true, w: 844, h: 390 } : {}), { app } = (easel(P), P), prompt = () => P.$('#prompt').textContent, said = () => P.$('#say').textContent, worlds = bays(app.worlds).flatMap(b => b.worlds),
  later = async (f, n = 400) => { for (let i = 0; i < n && !f(); i++) await new Promise(r => setTimeout(r, 25)); return f(); };
// what a player who has been about would have: a medal, a finished story, two pictures, two cats
const M = {}; localStorage.setItem('pw:toys:trial:rug', JSON.stringify({ time: 40 })); localStorage.setItem('pw:toys:quest', '[0,1,2,3,4,5]'); localStorage.setItem('pw:toys:runs', '1'); localStorage.setItem('pw:cats', '["park","moon"]'); app.cards.toys = { t: 5, n: 1, of: 3, m: [1, 0, 0], at: [2, 3, 0, 0] };
{ const { album } = await import('../../engine/ui/album.js'); for (let i = 0; i < 2; i++) { const c = createCanvas(320, 180), g = c.getContext('2d'); g.fillStyle = i ? '#48c' : '#c84'; g.fillRect(0, 0, 320, 180); album.add({ world: 'park', title: 'Park', canvas: c, t: 1000 + i }); } M.pics = album.list().length; }
let W = await P.open('shelf'), me = W.me, L = W.models.L; const go = (x, z, ry) => { me.x = x; me.z = z; me.y = 0; if (ry !== undefined) me.ry = ry; W.feet.vx = W.feet.vz = 0; P.run(.25); };
ok(app.state === 'play' && W.def.home, 'the room opens'); ok(L.length === worlds.length, 'every world on the list stands on the shelf', [L.length, worlds.length]); ok(L.every((q, i) => q.world === worlds[i]), 'in the order of the first screen');
  ok(L.every(q => q.m === MODELS[q.id] || q.m.front), 'with a model of its own, or in a plain box'); console.log('  without a model: ' + (worlds.filter(w => !MODELS[w.id]).map(w => w.id).join(' ') || 'none'));
ok(L.every(q => q.tris < 10500), 'none of them is too heavy', L.map(q => q.id + ' ' + q.tris).join(', ')); for (const n of [1, 5, 14, 15, 22, 30]) { const p = places(n); let d = 9; for (let i = 1; i < n; i++) d = Math.min(d, Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z) - .60 * Math.min(p[i].s, p[i - 1].s));
  ok(p.length === n && d > -.06, `there is room for ${n}`, d); }
P.run(.5); ok(/14|15|\d+ of/.test(P.$('#goal').textContent), 'the line says how many you have been to', P.$('#goal').textContent); ok(W.cups === 1 && W.cards === 1, 'one cup and one card in the cabinet', [W.cups, W.cards]);
  ok(W.files.pics.length === M.pics && M.pics === 2, 'and two pictures on the string', [W.files.pics.length, M.pics]); ok(W.catsHere?.length === 2, 'two cats lie about', W.catsHere?.length);
// a world with nothing of its own gets its box
{ const q = { ...MODELS }; const { world } = await import('../../worlds/shelf/index.js'); void world; void q; delete MODELS.fox; app.leave(); W = await P.open('shelf'); me = W.me; L = W.models.L; const f = L.find(m => m.id === 'fox');
  ok(f && f.m.front && f.tris > 20, 'a world without a model stands there in a box with its picture on it', f?.tris); MODELS.fox = q.fox; app.leave(); W = await P.open('shelf'); me = W.me; L = W.models.L; }
let pad = null; if (how === 'pad') pad = P.pad(); const use = () => how === 'pad' ? P.tap(pad, 3) : how === 'keys' ? P.press('KeyE') : (() => { const b = P.$('.tb.s1'); P.touch('pointerdown', 9, 0, 0, b); P.run(.05); P.touch('pointerup', 9, 0, 0, b); P.run(.1); })(),
  next = d => how === 'pad' ? P.tap(pad, d > 0 ? 5 : 4) : how === 'keys' ? P.press(d > 0 ? 'KeyX' : 'KeyZ') : (() => { const b = P.$(d > 0 ? '.tb.s2' : '.tb.s3'); P.touch('pointerdown', 9, 0, 0, b); P.run(.05); P.touch('pointerup', 9, 0, 0, b); P.run(.05); })(), off = q => Math.hypot(me.x - q.at.sx, me.z - q.at.sz),
  tapOn = q => { const s = W.onto(q.at.x, q.at.y + .2, q.at.z); P.touch('pointerdown', 5, s.x, s.y); P.touch('pointerup', 5, s.x, s.y); };
P.run(.2); const stick = (x, z) => { const y = W.cam.yaw, a = x * Math.cos(y) - z * Math.sin(y), b = x * Math.sin(y) + z * Math.cos(y), m = Math.hypot(a, b) || 1;
  if (how === 'pad') { pad.axes[0] = a / m * .8; pad.axes[1] = b / m * .8; } else if (how === 'keys') { P.key('KeyA', a / m < -.4); P.key('KeyD', a / m > .4); P.key('KeyW', b / m < -.4); P.key('KeyS', b / m > .4); } else P.touch('pointermove', 1, 170 + a / m * 45, 260 + b / m * 45); },
  halt = () => { if (how === 'pad') pad.axes[0] = pad.axes[1] = 0; else if (how === 'keys') for (const k of 'ADWS') P.key('Key' + k, false); else P.touch('pointerup', 1, 170, 260); };
// by hand to the third one
{ const q = L[2]; go(q.at.sx + 1.2, -.2, Math.PI); if (how === 'touch') P.touch('pointerdown', 1, 170, 260); let k = 0; while (off(q) > .16 && k++ < 240) { stick(q.at.sx - me.x, q.at.sz - me.z); P.run(1 / 30); } halt(); P.run(.1); ok(off(q) < .45, 'you can walk up to one', off(q)); me.ry = Math.PI; P.run(1.4);
  ok(prompt().includes(q.world.title), 'it says which one it is', prompt()); ok(W.leaned === q && W.shotK > .5, 'and you lean in', [W.leaned?.id, W.shotK]); ok(q.k > .7, 'it wakes', q.k); ok(L[12].k < .1, 'the far ones sleep', L[12].k); }
// step by step to the next ones
{ next(1); P.run(2.2); ok(off(L[3]) < .12 && W.leaned === L[3], 'one press, and you stand before the next', [off(L[3]), W.leaned?.id]); next(-1); P.run(2.2); ok(off(L[2]) < .12, 'and back', off(L[2])); for (let i = 0; i < 8; i++) { next(1); P.run(1.9); } ok(off(L[10]) < .12, 'round the corner too', [off(L[10]), me.x, me.z]); }
if (how === 'touch') { go(L[4].at.sx, .4, Math.PI); W.cam.snap(me); P.run(.3); tapOn(L[5]); P.run(2.6); ok(off(L[5]) < .12, 'a tap on a model walks you to it', off(L[5])); }
// the seats, the ladder, the lamps, the fire, the box, the passport
const spot = (x, z, re) => { const s = W.spots.list.find(q => re.test(W.spots.label(q))); ok(!!s, 'there is a place to ' + re); go(s ? s.x : x, s ? s.z : z); me.ry = Math.atan2(x - me.x, z - me.z); P.run(.1); return ok(re.test(prompt()), 'offered there: ' + re, prompt()); };
spot(CHAIR.x, CHAIR.z, /Sit by the fire/); use(); P.run(1); ok(me.busy && W.sat?.id === 'chair', 'the armchair is good to sit in'); if (how === 'touch') P.touch('pointerdown', 1, 170, 260); stick(0, -1); P.run(.6); halt(); ok(!me.busy && !W.sat, 'and to get up from'); spot(-4.1, .08, /window/); use(); P.run(1);
  ok(W.sat?.id === 'window', 'so is the window'); use(); P.run(.2); ok(!W.sat, 'the same button gets you up');
spot(LADDER.x0, LADDER.z, /ladder/); use(); P.run(3); ok(W.ride && me.y > 1, 'the ladder can be climbed', me.y); if (how === 'touch') P.touch('pointerdown', 1, 170, 260); stick(1, 0); P.run(.5); halt(); ok(!W.ride && me.y < .1, 'and climbed down', me.y); spot(STOVE.x, STOVE.z, /log/); use(); P.run(1);
  ok(W.fireHi.value > 1.3, 'a log makes the fire jump', W.fireHi.value); spot(-.6, 2.5, /Lamps down/); use(); P.run(2); ok(W.dim && W.lampK < .4, 'the lamps go down', W.lampK); use(); P.run(2); ok(!W.dim && W.lampK > .9, 'and up', W.lampK);
spot(TABLE.x, TABLE.z, /music box/); use(); P.run(3); ok(W.boxOn && /tune/.test(said()), 'the music box plays', said()); P.run(12); use(); P.run(.3); ok(!W.boxOn, 'until it rests');
spot(DESK.x, DESK.z, /passport/); use(); await later(() => app.book.P); ok(app.book.on && app.book.P?.length === worlds.length, 'the passport opens, with a page for each world and none for the room', app.book.P?.length); app.book.shut(); P.run(.2); ok(app.state === 'play', 'and closes back into the room', app.state);
// what the room offers in the menu
{ const T = W.def.things(W); ok(T.length === 3 && /of/.test(T[0].state) && /^2/.test(T[2].state) && /^2 of/.test(T[1].state), 'three rows of things', JSON.stringify(T.map(t => t.state))); app.pause(true);
  ok(P.all('.row').some(r => /All worlds/.test(r.textContent)) && !P.all('.row').some(r => /Back to the shelf/.test(r.textContent)), 'the menu leads to all worlds'); app.pause(false); }
// in, and out again
{ const i = how === 'pad' ? worlds.findIndex(w => w.id === 'toys') : how === 'keys' ? worlds.findIndex(w => w.id === 'park') : worlds.findIndex(w => w.id === 'moon'), q = L[i], id = q.id; go(q.at.sx, q.at.sz, q.at.sry); P.run(1.2); ok(W.leaned === q, 'before ' + id); if (how === 'touch') tapOn(q); else use();
  ok(!!W.sink, 'the camera sinks in'); P.run(1.5); ok(app.state === 'load' && app.now.id === id, 'and that world opens', [app.state, app.now?.id]); await later(() => app.state === 'play' && app.world?.id === id, 1500); ok(app.world?.id === id, 'you are there', app.fault?.message); P.run(.3);
 app.pause(true); const row = P.all('.row').find(r => /Back to the shelf/.test(r.textContent)); ok(!!row && P.all('.row').some(r => /All worlds/.test(r.textContent)), 'its menu leads back to the shelf'); row?.click(); await later(() => app.state === 'play' && app.world?.id === 'shelf', 1500); W = app.world; me = W.me;
    L = W.models.L; ok(W.id === 'shelf' && Math.hypot(me.x - L[i].at.sx, me.z - L[i].at.sz) < .1, 'and you stand before the same model', [me.x, me.z]); ok(W.sink?.back, 'coming out of it'); P.run(2); ok(!W.sink && !me.busy && W.leaned?.i === i, 'and then you are free', [W.leaned?.id, me.busy]);
    ok(app.cards[id], 'it counts as visited');
  app.pause(true); app.leave(); ok(app.state === 'pick', 'all worlds is the first screen'); const W2 = await P.open(id); app.pause(true); ok(!P.all('.row').some(r => /Back to the shelf/.test(r.textContent)), 'from there the way back is not the shelf'); void W2; }
// straight into a second chapter, by the button of its own
{ W = await P.open('shelf'); me = W.me; L = W.models.L; const q = L.find(m => m.id === 'reef'); ok(q.ch?.title === 'Into the deep' && !L.find(m => m.id === 'golf').ch, 'the model knows of its second chapter'); go(q.at.sx, q.at.sz, q.at.sry); P.run(1.2); if (how === 'touch') { const b = P.$('.tb.s6'); ok(b && !b.hidden && /Into the deep/.test(b.textContent), 'a button with its name comes up', b?.textContent); P.touch('pointerdown', 9, 0, 0, b); P.run(.05); P.touch('pointerup', 9, 0, 0, b); P.run(.1); } else { ok(/Go in/.test(prompt()) && /Into the deep/.test(prompt()), 'both are offered', prompt()); how === 'pad' ? P.tap(pad, 2) : P.press('KeyC'); }
  ok(W.sink?.part === 'deep', 'in through the glass'); P.run(1.5); await later(() => app.state === 'play' && app.world?.id === 'reef', 1500); P.run(3); ok(app.world?.dive?.on, 'and you are in the submarine', app.world?.mover?.scheme); app.leave(); }
P.run(.2, true); ok(P.gl.getError() === 0, 'no graphics errors'); ok(!P.errs.length, 'nothing in the error log', P.errs[0]); end('shelf ' + how);
