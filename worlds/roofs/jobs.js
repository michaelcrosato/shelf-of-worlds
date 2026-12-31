// What there is to do on the roofs: six parcels, seven weather vanes, the longest chain, the long run, and people to talk to.
import { THREE } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { Quest } from '../../engine/play/life.js';
import { Trial, gatesAt, phantom, clock } from '../../engine/play/trial.js';
import { BEAMS, BRIDGES, CLOCK, PLACES, ROUNDS, RUN, START, TRAIN, ZIPS, roofAt } from './plan.js';
import { Way } from '../../engine/play/way.js';
import { Trail, GLOW } from './fx.js';
const { PI, sin, cos, hypot, atan2, max, min, floor, round, random } = Math;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem('pw:roofs:' + k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { v === null ? localStorage.removeItem('pw:roofs:' + k) : localStorage.setItem('pw:roofs:' + k, JSON.stringify(v)); } catch { } };

// ---- the six. par: what an easy, steady run takes. The words are said when you take it, when you are nearly there, and when you hand it over
const TELL = {
  garden: { par: 11.5, what: 'A box of seeds', who: 'the gardener', to: 'It goes to the garden over the avenue. The wire is quickest.', done: '<b>Gardener:</b> "Plum ones and the striped sort! They were all gone at the market. Here, eat this one while it is still warm from the sun."', where: 'the roof garden' },
  table: { par: 12.5, what: 'A small, light box', who: 'the two at the tiny table', to: 'It ticks a little. It goes to a table for two, past the third water tower.', done: '<b>At the table:</b> "It plays! My gran had this one." It is a music box, and nobody is sitting down any more.', where: 'the table for two' },
  reel: { par: 25, what: 'A tin of film', who: 'the one with the projector', to: 'The last reel, and the picture has started. Over the glass and straight on.', done: '<b>Projectionist:</b> "Four minutes to spare. Do you hear them? They would have had to guess the end."', where: 'the rooftop cinema' },
  ice: { par: 16.5, what: 'A sack of ice', who: 'the party', to: 'It melts, so do not stop to look at the view. Swing from the sign, it is on the way.', done: '<b>Host:</b> "Ice! You are a wonder." The whole floor cheers, and somebody throws paper stars.', where: 'the party' },
  lens: { par: 30, what: 'A lens in cotton wool', who: 'the two with the telescope', to: 'Hold it level. It goes a long way east, over the station roof.', done: '<b>One of the kids:</b> "Now it is sharp! There, a falling star, did you see? You brought it with you."', where: 'the telescope' },
  reed: { par: 25, what: 'A reed for a saxophone', who: 'the player on the west roof', to: 'You can hear that nobody is playing. It is the last roof before the river.', done: '<b>Saxophone player:</b> "Sit a minute. This one is for whoever carries things about at night."', where: 'the west roof' }
};
const LAST = { x: 0, z: 0 };
const home = r => ({ x: r.line[0][0], z: r.line[0][1] }), goal = r => { const [x, z] = r.line[r.line.length - 1]; return { x, z }; };

export function jobs(W) {
  const S = W.space, tips = W.tips = read('tips', {}); W.job = null; W.trail = new Trail(W);
  // a parcel stands where each round begins, with a light over it
  const pg = new Geo(5); pg.set({ l: 'card', c: [.88, .62, .36], u: 2 }); pg.push(0, .19, 0).box(.44, .32, .34, .02).pop(); pg.set({ l: 'fabric', c: [.82, .16, .08], g: .3 }); pg.push(0, .19, 0).box(.445, .07, .345, .01).box(.07, .325, .345, .01).pop();
  pg.push(-.07, .37, 0, 0, 0, .5).box(.14, .02, .07, .008).pop(); pg.push(.07, .37, 0, 0, 0, -.5).box(.14, .02, .07, .008).pop(); const pm = W.mat({}), gm = pg.geometry();
  W.rounds = ROUNDS.map((r, i) => { const h = home(r), y = S.floor(h.x, h.z, 200), g = goal(r), m = W.R.add(new THREE.Mesh(gm, pm), { actor: true, cast: false }); m.position.set(h.x, y, h.z); m.rotation.y = i; return { ...r, i, m, y, h, g: { ...g, y: S.floor(g.x, g.z, 60) }, tell: TELL[r.id] }; });
  // the story the menu and the marker know: where the next one is, or where this one goes
  W.quest = new Quest(W, {
    title: 'Six parcels', words: 'Six parcels to bring round over the roofs', after: 'Every parcel is home. The night is yours.',
    items: W.rounds.map(r => ({ get x() { return W.job ? r.g.x : r.h.x; }, get z() { return W.job ? r.g.z : r.h.z; }, get y() { return W.job ? r.g.y : r.y; }, when: () => W.job ? W.job.r === r : !r.out })),
    take: () => W.goal(), reset: () => { W.job = null; }, finish: () => W.after(9, () => W.ui.say('<b>That was the last of them.</b> Seven weather vanes are stuck fast up here, and the long run to the clock is open. Both are under <b>To do</b> in the menu.', 9))
  });
  for (const r of W.rounds) {
    W.spots.add({ x: r.h.x, z: r.h.z, y: r.y, r: 2.3, when: () => !W.job && !r.out && !W.trial?.on, label: () => W.quest.items[r.i].got ? 'Take this round again' : 'Take the parcel', use: () => take(W, r) });
    W.spots.add({ x: r.g.x, z: r.g.z, y: r.g.y, r: 3.4, tall: 3, when: () => W.job?.r === r, label: 'Hand it over', use: () => give(W, r) });
  }
  // two couriers: a parcel goes from hand to hand, and the clock runs on
  const mate = () => W.two && (W.who === W.two ? W.first : W.two), them = () => mate()?.kept.me; W.spots.add({ get x() { return them()?.x ?? 1e5; }, get z() { return them()?.z ?? 1e5; }, get y() { return them()?.y ?? 0; }, r: 2.4, tall: 2, when: () => !!mate()?.kept.job && !W.job && !W.trial?.on, label: 'Take the parcel from them', use: () => pass(W, mate()) });
  vaneSpots(W); talk(W); W.best = read('chain', 0);
}
const empty = W => { W.job = null; W.trail.off(); W.trail.mark(null); W.me.items = W.me.items.filter(i => i.thing !== 'box'); };
function load(W, j) { const me = W.me; W.job = j; j.r.out = true; W.input.rumble(.3, .4, 120); me.items = me.items.filter(i => i.thing !== 'box'); me.items.push({ thing: 'box', bone: 'chest', at: [0, .06, -.36], turn: [0, 0, 0], size: 1 }); W.trail.set(j.r.line); W.trail.mark(j.r.g, [1, .55, .20]); }
function pass(W, from) { const j = from.kept.job; W.as(from, () => { empty(W); W.ui.clock(null); W.input.rumble(.2, .4, 90); W.ui.say('<b>They have it now.</b> Run ahead and show them the way.', 4); }); load(W, j); W.sound.play('take'); W.ui.say(`<b>Yours now.</b> ${j.r.tell.what} for ${j.r.tell.who}. It goes to ${j.r.tell.where}.`, 5); W.goal(); }
export function take(W, r) {
  load(W, { r, t: 0, falls: 0, moves: 0, clean: 0, there: 0 }); r.m.visible = false; W.sound.play('take'); W.goal(); { const P = W.trail.P, q = P[min(P.length - 1, 22)]; W.cam.glance(W.me, q[0], q[2]); /* the lights begin in front of you, not behind your back */ } const T = r.tell; W.ui.say(`<b>${T.what} for ${T.who}.</b> ${T.to}`, 7);
}
export function drop(W, quiet) { const j = W.job; if (!j) return; j.r.m.visible = true; j.r.out = false; W.job = null; W.trail.off(); W.trail.mark(null); W.ui.clock(null); W.me.items = W.me.items.filter(i => i.thing !== 'box'); if (!quiet) W.ui.say('The parcel is back where you found it.', 3); }
// how good it was, one to five: time first, falls take one each, a clean run gives one back
export const stars = j => max(1, min(5, 5 - Math.ceil(max(0, j.t / j.r.tell.par - 1) / .28) - j.falls + (j.clean >= 4 ? 1 : 0)));
const COIN = ['', 'a kind word and one coin', 'two coins', 'three coins', 'four coins', 'five coins, all they had in their pocket'];
function give(W, r) {
  const j = W.job, n = stars(j), q = W.quest.items[r.i], old = W.tips[r.id]; W.job = null; W.trail.off(); W.trail.mark(null); W.me.items = W.me.items.filter(i => i.thing !== 'box'); W.after(20, () => { if (!r.out) return; r.out = false; r.m.visible = true; });
  W.tell?.('parcel', n); const better = !old || n > old.n || n === old.n && j.t < old.t; if (better) { W.tips[r.id] = { n, t: round(j.t * 10) / 10 }; keep('tips', W.tips); } W.sound.play('tip', { n }); W.after(.35, () => W.sound.play('take')); W.input.rumble(.5, .7, 220);
  W.ui.clock({ time: clock(j.t), big: false, of: `Tip ${n} of 5`, gap: old && better ? 'Best yet' : '', ahead: true, medal: n > 4 ? 0 : n > 3 ? 1 : n > 2 ? 2 : -1, name: '', over: false }); W.after(6, () => { if (!W.job && !W.trial) W.ui.clock(null); });
  W.ui.say(r.tell.done, 8); W.after(8.2, () => { if (!W.job && !W.trial?.on) W.ui.say(`The tip is <b>${COIN[n]}</b>${j.falls ? '. Without a fall it is more' : n < 5 ? '. Quicker and smoother gives more' : ''}.`, 5); if (!W.job && !W.trial?.on) W.ping = max(W.ping, 7); }); W.cam.glance(W.me, r.g.x, r.g.z, .6); scene(W, r.id); if (q.got) W.goal(); else W.quest.take(q);
}
// ---- what happens when it arrives
function scene(W, id) {
  const F = W.folk, S = W.sound, P = W.sparks, me = W.me, cheer = (L, s) => { for (const p of L) p.happy = 1; W.after(s, () => { for (const p of L) p.happy = 0; }); };
  if (id === 'garden') { cheer([F.gardener], 3); for (let i = 0; i < 5; i++) W.after(i * .3, () => P.burst(F.gardener.x + (random() - .5) * 3, F.gardener.y + 1.8, F.gardener.z + (random() - .5) * 3, 9, .8, [[1, .5, .2], [.6, 1, .3]][i % 2])); }
  if (id === 'table') { W.box = 42; const [x, z] = PLACES.table; for (const [p, s] of [[F.one, -1], [F.two, 1]]) { p.act = 'dance'; p.busyT = 1; p.x = x + s * .42 + .2; p.z = z + 2.0 - 3.4; p.beat = 1.2; } W.after(40, () => { for (const [p, s] of [[F.one, -1], [F.two, 1]]) { p.act = 'sit'; p.x = x + s * .85; p.z = z; } }); }
  if (id === 'reel') { cheer([F.reel, ...W.audience], 5); W.after(.4, () => S.play('cheer', { k: .8, x: 5, z: -112 })); for (const p of W.audience) p.act = 'clap'; W.after(7, () => { for (const p of W.audience) p.act = 'bench'; }); }
  if (id === 'ice') { cheer([F.host, ...W.dancers], 5); S.play('cheer', { x: 33, z: 17 }); for (let i = 0; i < 9; i++) W.after(i * .22, () => P.burst(30 + random() * 6, 6.4, 13 + random() * 8, 16, 1.6, [[1, .8, .3], [1, .35, .5], [.35, .8, 1], [.6, 1, .5]][i % 4])); }
  if (id === 'lens') { cheer([F.kid, F.kid2], 4); W.after(1.4, () => star(W)); W.after(5, () => star(W)); }
  if (id === 'reed') { W.playing = 1; F.sax.act = 'sax'; W.heard = 1; }
  me.happy = 1; W.after(1.6, () => { me.happy = 0; });
}
// a falling star: one long thin light across the north sky
export function star(W) {
  const m = W.starM ||= (() => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(-.5, 0, 0), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...GLOW, uniforms: { uGain: W.R.U.uGain, uK: { value: 0 } },
    vertexShader: 'out vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; in vec2 q; out vec4 o; uniform float uGain,uK; void main(){ float e=1.-abs(q.y*2.-1.); o=vec4(vec3(1.,.95,.8)*pow(q.x,3.)*e*e*uK*3.*uGain,0.); }' })); q.frustumCulled = false; W.R.fx.add(q); return q; })();
  let t = 0; m.visible = true; const x0 = W.me.x - 160 + random() * 120, y0 = 230; W.sound.play('chime', { f: 1760, k: .5 }); W.each(dt => { t += dt; const u = t / 1.3; m.position.set(x0 + 330 * u, y0 - 120 * u, W.me.z - 620); m.rotation.z = -.35; m.scale.set(95 * min(1, u * 3), 2.6, 1);
      m.material.uniforms.uK.value = sin(PI * min(1, u)); if (u >= 1) { m.visible = false; return true; } return false; });
}

// ---- the vanes
function vaneSpots(W) {
  const had = read('vanes', []); for (const v of W.vanes) {
    v.got = had.includes(v.shape); if (v.got) v.spin = 1; W.spots.add({ x: v.x, z: v.z, y: v.y, r: 2.3, tall: 3, when: () => !W.job && v.spin < 4, label: () => v.got ? 'Spin it again' : 'Set the vane spinning', use: () => {
      v.spin = 15; W.sound.play('vane', { x: v.x, y: v.y, z: v.z }); W.input.rumble(.3, .6, 260); W.sparks.burst(v.x, v.y + 2.0, v.z, 22, 1.4, [1, .75, .3]); if (v.got) return; v.got = true; const n = count(W); keep('vanes', W.vanes.filter(q => q.got).map(q => q.shape));
      if (n < 7) { W.sound.play('gate', { f: 440 * 2 ** ([0, 2, 4, 7, 9, 12][n - 1] / 12) }); W.ui.say(`<b>The ${v.shape} turns again.</b> ${n} of 7. ${next(W)}`, 6); } else { W.ui.say('<b>The last one turns.</b> Listen.', 3); W.after(2.4, () => finale(W)); }
    } });
  }
}
const count = W => W.vanes.filter(v => v.got).length;
function next(W) { let b = null, d = 1e9; for (const v of W.vanes) if (!v.got) { const e = hypot(v.x - W.me.x, v.z - W.me.z); if (e < d) { d = e; b = v; } } return b ? `The nearest one left is a ${b.shape}, ${b.where}.` : ''; }
// all seven: the clock strikes, and the lights of the whole district go to one colour and back
export function finale(W) { W.eve.ring = 0; W.strike = 8; W.struck = 0; W.ui.say('<b>All seven are turning.</b> The clock strikes eight, and every light in the district answers.', 9); for (const v of W.vanes) v.spin = 14; }

// ---- people and cats to stop for
function talk(W) {
  const F = W.folk, S = W.spots, say = (L, k) => () => { const n = W[k] = (W[k] ?? -1) + 1; W.sound.play('ok'); W.ui.say(L[n % L.length], 5); }, free = () => !W.job && !W.trial?.on;
  S.add({ x: F.painter.x, z: F.painter.z, y: 0, r: 2.4, when: free, label: 'Look at the painting', use: say(['<b>Painter:</b> "I have painted this evening ninety times. It keeps moving."', '<b>Painter:</b> "Is the orange right? Look now, quick. No, now it is blue."', '<b>Painter:</b> "You were in it a moment ago. That small stroke there."'], 'sP') });
  S.add({ x: F.gardener.x, z: F.gardener.z, y: -1.5, r: 2.6, when: () => free() && W.quest.items[0].got, label: 'Ask about the tomatoes', use: say(['<b>Gardener:</b> "They like the warm air from the laundry below. So do I."', '<b>Gardener:</b> "Mind the canes when you come off that wire."'], 'sG') });
  S.add({ x: F.reel.x, z: F.reel.z, y: 1, r: 2.4, when: () => free() && W.quest.items[2].got, label: 'Ask about the film', use: say(['<b>Projectionist:</b> "A boat, a lighthouse, a cat and a whale. I never get tired of the cat."', '<b>Projectionist:</b> "Any chair you like. The one at the end squeaks."'], 'sR') });
  S.add({ x: F.kid.x, z: F.kid.z, y: 9, r: 2.6, when: () => free() && W.quest.items[4].got, label: 'Look through the telescope', use: () => { star(W); W.ui.say('<b>You put your eye to it.</b> The river, a bridge, a window with a lamp in it. Then something falls.', 5); } });
  S.add({ x: F.sax.x, z: F.sax.z, y: 1, r: 2.6, when: () => free() && W.quest.items[5].got, label: 'Ask for another tune', use: () => { W.playing = 1; F.sax.act = 'sax'; W.tune = ''; say(['<b>Saxophone player:</b> "Any more and the neighbours will want tickets."', '<b>Saxophone player:</b> "This is the slow one."'], 'sS')(); } });
  for (const c of W.kitty) S.add({ x: c.x, z: c.z, y: c.y, r: 1.5, when: () => !W.trial?.on && !(c.pat > 0), label: 'Pat the cat', use: () => { c.pat = 5; W.me.act = 'pickup'; W.me.k = .5; W.after(1.0, () => { if (W.me.act === 'pickup') W.me.act = ''; }); W.sound.play('meow', { x: c.x, y: c.y, z: c.z });
      W.after(.8, () => W.sound.play('purr', { x: c.x, y: c.y, z: c.z })); W.input.rumble(.1, .35, 900); W.sparks.burst(c.x, c.y + .5, c.z, 6, .4, [1, .5, .5]); } });
}

// ---- the long run: from the hotel's name to the clock's balcony
const GATES = [2, 4, 7, 8, 11, 13, 15, 17, 21, 24, 27, 29, 32, 35, 37, 39, 41, 44];
export function skyline(W) {
  const S = W.space, at = ([x, z], y = 200) => [x, z, S.floor(x, z, y)], L = GATES.map((i, k) => at(RUN[i], i === 32 ? 6 : i > 40 ? 9 : 200)), end = RUN[RUN.length - 1]; 
  const ghost = () => { const g = new Geo(2); g.push(0, .98, .02, 0, .18).lathe([[.001, 0], [.15, .02], [.13, .16], [.20, .42], [.17, .52], [.06, .56]], 12, { keep: 1 }).pop(); g.push(0, 1.66, .13).sphere(.125, 12, 9).pop();
      for (const [s, k] of [[-1, .5], [1, -.6]]) { g.tube([[s * .10, .98, .02], [s * .11, .58, .02 + k * .5], [s * .11, .12 + max(0, -k) * .3, .02 + k * .45 - max(0, -k) * .25]], .062, 7, { keep: 1 }); g.tube([[s * .20, 1.42, .08], [s * .27, 1.14, .06 - k * .4], [s * .20, 1.08, .30 - k * .35]], .045, 6, { keep: 1 }); } return phantom(W, g.geometry()); };
  return new Trial(W, { id: 'skyline', title: 'Skyline', words: 'From the hotel\'s name to the clock\'s balcony, over the roofs', look: 'gate', foot: true, medals: [63, 72, 88], gates: [...gatesAt(L, 2.4), { x: end[0] - .6, z: end[1], y: CLOCK.y1, ry: PI / 2, r: 1.6 }], ghost, body: () => W.me,
    go: () => { drop(W, true); put(W, RUN[0][0], RUN[0][1], PI, 9); }, begin: () => { W.trail.set(RUN.slice(0, 46)); }, end: () => { W.trail.off(); } });
}
// set down somewhere, facing that way
export function put(W, x, z, ry, y) { W.feet.place(x, z, ry, y ?? W.space.floor(x, z, 200)); W.cam.snap(W.me, ry + PI); W.ribbon?.cut(); }

// ---- the "To do" page
export const things = W => {
  const n = count(W), rows = W.rounds.map(r => { const b = W.tips[r.id]; return { name: r.tell.what, help: `For ${r.tell.who}. Faster and smoother gives a better tip.`, state: b ? `Tip ${b.n} of 5, ${clock(b.t)}` : '', go: () => { drop(W, true); W.trial?.stop(true); const [a, b2] = r.line, ry = atan2(b2[0] - a[0], b2[1] - a[1]);
        put(W, a[0] - sin(ry) * 1.2, a[1] - cos(ry) * 1.2, ry); } }; });
  return [...rows, { name: 'Seven weather vanes', help: n < 7 ? `They are stuck fast. ${next(W)}` : 'All of them turn. Start the wave of light once more.', state: n < 7 ? `${n} of 7` : 'Done', go: () => { if (count(W) < 7) { W.seek = 9; W.ping = 9; W.ui.say(next(W), 5); } else finale(W); } },
    { name: 'The longest chain', help: 'Vault, slide, leap, run along walls and swing without stopping. Every new move counts.', state: W.best ? `${W.best} moves` : '', go: () => W.ui.say('<b>Keep moving.</b> A chain goes on for as long as you do.', 4) },
    { name: 'Ride the train', help: 'It stops at two stations in the avenue. Step onto its roof, and off again where you like.', state: W.rode ? 'Done' : '', go: () => { drop(W, true); W.trial?.stop(true); put(W, 46.2, 66, PI / 2, W.space.floor(46.2, 66, 1.4)); } },
    { name: 'Back to the night post', help: 'Where the evening began.', state: '', go: () => { drop(W, true); W.trial?.stop(true); put(W, START[0], START[1], START[2], START[3]); } }];
};
// where the marker points once every parcel is home: the nearest vane still stuck
// ---- show the way: along the lights while you carry something, and otherwise over the roofs by the ways that can be run. A wire goes one way only
export function ways(W) {
  const S = W.space, L = [], at = ([x, z]) => [x, z, S.floor(x, z, 60)], wire = (a, b) => ZIPS.some(z => { const x = (a[0] + b[0]) / 2, q = (a[1] + b[1]) / 2, dx = z.b[0] - z.a[0], dz = z.b[2] - z.a[2], l = hypot(dx, dz), s = ((x - z.a[0]) * dx + (q - z.a[2]) * dz) / l; return s > 0 && s < l && Math.abs((x - z.a[0]) * dz - (q - z.a[2]) * dx) / l < 1.5; });
  for (const line of [...ROUNDS.map(r => r.line), RUN.slice(0, -9)]) { let now = null; for (let i = 1; i < line.length; i++) { const a = at(line[i - 1]), b = at(line[i]), one = wire(a, b) || b[2] < a[2] - 4 ? 1 : 0; if (!now || now.one !== one) { L.push(now = Object.assign([a], { one })); } now.push(b); } }
  // bridges, beams and wires, and on every roof the way from one of its doors to the next
  const ends = [[START[0], START[1]]], add = (a, b, one) => { L.push(Object.assign([at(a), at(b)], { one })); ends.push(a, b); }; for (const b of BRIDGES) { const x = b.along === 'x'; add([b.x - (x ? b.w / 2 + 1 : 0), b.z - (x ? 0 : b.d / 2 + 1)], [b.x + (x ? b.w / 2 + 1 : 0), b.z + (x ? 0 : b.d / 2 + 1)]); }
  for (const [list, one] of [[BEAMS, 0], [ZIPS, 1]]) for (const { a, b } of list) { const l = hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / l * 1.6, uz = (b[2] - a[2]) / l * 1.6; add([a[0] - ux, a[2] - uz], [b[0] + ux, b[2] + uz], one); } for (const r of ROUNDS) ends.push(r.line[0], r.line.at(-1));
  const id = ends.map(([x, z]) => roofAt(x, z)?.id); for (let i = 0; i < ends.length; i++) for (let j = 0; j < i; j++) if (id[i] && id[i] === id[j] && hypot(ends[i][0] - ends[j][0], ends[i][1] - ends[j][1]) > 1) L.push([at(ends[i]), at(ends[j])]);
  // roofs side by side: over the step or the gap between them, down from any height, up as far as hands reach
  for (let i = 0; i < ends.length; i++) for (let j = 0; j < ends.length; j++) { const p = roofAt(...ends[i]), q = roofAt(...ends[j]); if (!p || !q || p === q || hypot(ends[i][0] - ends[j][0], ends[i][1] - ends[j][1]) > 48) continue; const gap = hypot(max(0, p.x0 - q.x1, q.x0 - p.x1), max(0, p.z0 - q.z1, q.z0 - p.z1)); if (gap < 5.2 && q.y - p.y < 4.2) L.push(Object.assign([at(ends[i]), at(ends[j])], { one: 1 })); }
  W.paths = new Way(W, L, { join: 6, ahead: 11 });
}
export function via(W, it) { const T = W.trail, P = T.P; if (!W.job) return W.paths.to(W.me, it); if (!P) return null; const i = T.near, m = W.me; let k = i; while (k < P.length - 1 && hypot(P[k][0] - m.x, P[k][2] - m.z) < 10) k++; const left = T.L - P[i][3]; return left < 9 ? null : { x: P[k][0], y: P[k][1], z: P[k][2], up: 1.2, left }; }
export const spot = W => { if (W.quest.done || W.seek > 0) { let b = null, d = 1e9; for (const v of W.vanes) if (!v.got) { const e = hypot(v.x - W.me.x, v.z - W.me.z); if (e < d) { d = e; b = v; } } if (b) return { x: b.x, z: b.z, y: b.y, up: 2.6 }; } return null; };
export const forget = W => { for (const k of ['tips', 'vanes', 'chain', 'seen']) keep(k, null); void W; };
export const chainBest = (W, n) => { W.tell?.('moves', n); if (n <= (W.best || 0) || n < 3) return false; W.best = n; keep('chain', n); return true; };
export const seen = v => v === undefined ? read('seen', 0) : keep('seen', v);

// every frame: the clock of a round, being nearly there, the strokes of the tower
// the parcel one of them carries, and the light over the next
export function jobStep(W, dt) {
  const j = W.job, me = W.me; if (j) {
    const d = hypot(j.r.g.x - me.x, j.r.g.z - me.z), there = d < 4.4 && Math.abs(me.y - j.r.g.y) < 2.4; if (there && !j.there) { j.there = 1; W.sound.play('gate', { f: 880 }); W.input.rumble(.3, .4, 100); } if (!j.there) j.t += dt;
    W.ui.clock({ time: clock(j.t), big: false, of: `Tip ${stars(j)} of 5`, gap: '', ahead: true, medal: '', name: '', over: false });
  }
  // with empty hands, a cool light stands over the nearest parcel, and a gold one over the nearest vane once they are all home
  else { const n = W.trial?.on ? null : W.quest.done ? spot(W) : W.quest.nearest(me)?.it, key = n ? n.x + ' ' + n.z : ''; if (key !== W.marked2 && (W.markT = (W.markT || 0) - dt) < 0) { W.marked2 = key; W.markT = 1.5; W.trail.mark(n && { x: n.x, y: n.y, z: n.z }, W.quest.done ? [1, .72, .26] : [.30, .78, 1], .42, W.quest.done ? 18 : 10); } } if (j) W.marked2 = null;
  if (W.seek > 0) W.seek -= dt; W.trail.update(dt);
}
export function moveJobs(W, dt) {
  for (const r of W.rounds) if (r.m.visible) { r.m.position.y = r.y + .05 + .04 * sin(W.t * 2 + r.i); r.m.rotation.y += dt * .5; }
  if (W.strike > 0 && (W.struck -= dt) <= 0) { W.strike--; W.struck = 2.6; W.sound.play('stroke', { k: .6 }); W.input.rumble(.5, .1, 500); }
}
void cos; void LAST; void TRAIN;
