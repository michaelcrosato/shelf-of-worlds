// Toy room: a child's bedroom on a rainy afternoon, seen from the floor by a wooden explorer as tall as a pencil. Everything loose has weight.
import { more, moreStep, moreSpots } from './more.js';
import { THREE, wrap } from '../../engine/world.js';
import { Loose } from '../../engine/play/loose.js';
import { Dust } from '../../engine/gfx/dust.js';
import { Sparks, motes } from '../../engine/gfx/weather.js';
import { Quest } from '../../engine/play/life.js';
import { Geo } from '../../engine/gfx/geo.js';
import '../../engine/audio/toys.js';
import { MAP, BOUNDS, START, PIECES, RULER, RUG, THEATRE, STOPS, BED, HOUSE, WINDOW, DESK, height, onRug } from './plan.js';
import { room } from './room.js';
import { lamps } from './light.js';
import { bed } from './bed.js';
import { desk } from './desk.js';
import { house } from './house.js';
import { theatre, moveShow } from './stage.js';
import { railway } from './rail.js';
import { carve, TWIN } from './hero.js';
import { folk, moveFolk } from './folk.js';
import { Chain } from './chain.js';
import { toys, Hands, shove, tower } from './play.js';
import { carIn, lap, HOME as CARHOME } from './car.js';
import { WALTZ, SHOW } from './song.js';
import { mood } from '../../engine/audio/score.js';
import { C, paint } from './parts.js';
import { hide } from '../../engine/play/cat.js';
import { Night } from './night.js';
import { Way } from '../../engine/play/way.js';
import { dim, LIT } from './nightroom.js';
const { sin, cos, max, min, abs, hypot, PI, exp } = Math, KEY = 'pw:toys:', store = (k, v) => { try { return v === undefined ? localStorage.getItem(KEY + k) : v === null ? localStorage.removeItem(KEY + k) : localStorage.setItem(KEY + k, v); } catch { } };
const PACE = [2.1, 5.0, 7.6];
// how the mark leads across the west of the room: round the parked racer to the blue book, and over the low end of the reel's ramp to the foot of the blanket
const WAYS = [[[2.5, 18], [-3.6, 22.4], [-12.1, 21.2], [-12.1, 18.8]], Object.assign([[-12.1, 21.2], [-20.5, 20], [-25.8, 14.4], [-28, 12.2], [-31.8, 12.2], [-31.8, 16.8], [-35.9, 16.8]], { tight: true }), [[2.5, 18], [-4.5, 9], [-11, 3], [-13.6, -1], [-17.8, -3.4], [-18.2, -14], [-22, -21], [-26.4, -26]]];
// the hours: the rainy afternoon it always was; the night of the second chapter (night.js), which comes and goes with it; and the morning after
const SKIES = {
  day: { name: 'Rainy afternoon', help: 'The lamps are lit, and it drums on the window.', set: { lamps: 1, moon: 0, dawn: 0, rain: 1 }, pick: W => { if (W.night?.on) W.night.end('soft'); } },
  night: { name: 'After bedtime', help: 'The moon comes in, somebody is asleep, and the toys are awake.', set: { lamps: 0, moon: 1, dawn: 0, rain: 0 }, over: 3, pick: W => { if (W.night && !W.night.on) W.night.begin(null, true); },
    look: { sky: { zen: [.012, .020, .052], hor: [.014, .022, .050], gnd: [.008, .009, .016], sun: [-.105, .475, -.875] }, sunCol: [.62, .92, 1.75], fill: [.010, .015, .034], haze: { density: [.0050, .0018, .05, 0], color: [.003, .006, .016], sun: [.115, .185, .42, .50] }, grade: { exposure: 1.34, contrast: .36, saturation: 1.10, lo: [-.003, .001, .016], hi: [-.004, .002, .010], vignette: .82, bloomMix: .11, bloomAdd: .07 } } },
  morning: { name: 'Early morning', help: 'The first sun on the floorboards. Everybody stands where they stood.', set: { lamps: .30, moon: .10, dawn: 1, rain: 0 }, over: 5.5,
    look: { sky: { zen: [.20, .20, .26], hor: [.26, .21, .18], gnd: [.10, .075, .055], sun: [-.26, .40, -.88] }, sunCol: [3.1, 1.85, .92], fill: [.045, .036, .034], haze: { density: [.0046, .0018, .05, 0], color: [.022, .018, .018], sun: [.46, .27, .13, .50] }, grade: { exposure: 1.08, contrast: .30, saturation: 1.12, lo: [.006, .001, .004], hi: [.014, .005, -.010] } } }
};

export const world = {
  schemes: ['walk', 'carry', 'train', 'car', 'build', 'ride'], people: 4, bounds: BOUNDS, ground: (x, z) => onRug(x, z) ? 'grass' : 'wood', start: [...START], env: [4, 5, 0],
  surfaces: ['oak', 'beech', 'pile', 'knit', 'fabric', 'plastic', 'card', 'rubber'],
  walk: { walk: PACE[0], run: PACE[1], sprint: PACE[2], jump: 7.6, g: 17, accel: 10, r: .30 }, camera: { walk: { dist: 5.0, up: 1.42, side: .30, fov: 54, rest: .11, low: -.62, high: 1.2 } },
  map: { ...MAP, height, cell: 1 },
  look: () => ({ light: 'both', sky: { zen: [.10, .13, .17], hor: [.10, .125, .155], gnd: [.05, .05, .05], sun: [-.15, .545, -.825], k: [2, 4, 5, 9], ambient: 1.25 }, sunCol: [.84, 1.02, 1.28], fill: [.026, .024, .030], wind: [.2, .1, .02, 0], shadow: { near: 26, far: 78, actors: 20, up: 140, size: [1024, 1024, 1024] }, far: 260, clear: 0x05060a,
    haze: { density: [.0042, .002, .05, 0], color: [.012, .015, .022], sun: [.17, .215, .285, .45], reach: 90, sky: 0, lamps: .16 }, focus: [1.1, 30, 70, .8], grade: { exposure: 1.16, contrast: .32, saturation: 1.12, bloomMix: .08, bloomAdd: .05, knee: 0, vignette: .7, grain: .012, fringe: .003, lo: [.006, -.001, .010], hi: [.014, .004, -.010] }, ao: .8, dress: dim,
    follow: W => { if (W.chain?.mine) W.R.focus = { x: W.chain.x ?? 0, y: 0, z: W.chain.z ?? 0 }; } }),
  // two can play: a racer and a pair of hands each, one train between them
  two: 'free', mine: ['hands', 'hold', 'seat', 'onBtn', 'car', 'film', 'drove', 'rode', 'builder', 'rider'], guest: TWIN,
  skies: SKIES,
  weather(W, v, dt, S) { W.sky0 = v; W.sun0 = (W.sun0 || new THREE.Vector3()).set(...S.cur.sunCol); W.paneNight.value = v.moon > .5 ? v.moon : 0; W.paneDawn.value = v.dawn; LIT.value = .035 + .965 * v.lamps; const K = W.dusk; K.day = v.lamps; K.night = v.moon; W.duskT = W.duskT || .001; if (!dt) { W.duskT = 0; W.light?.(); } },
  join(W) { const [x, z, ry] = CARHOME, P = W.pair2 ||= {}; P.car ||= carIn(W, [.08, .34, .62], [x + cos(ry) * 2.6, z - sin(ry) * 2.6, ry]); P.hands ||= new Hands(W); W.car = P.car; W.hands = P.hands; W.hold = W.seat = null; P.car.o.body.visible = true; P.car.solid.off = false; W.feet.o.r = .30; W.ui.say('<b>Welcome to the toy room.</b> The blue racer is yours. Pick up anything you can carry.', 6); },
  leave(W) { W.night?.leave(); const P = W.pair2; if (W.hold) W.hands.put(); W.chain.camOut(); if (W.train.who === W.who) W.train.who = null; P.car.o.body.visible = false; P.car.solid.off = true; W.hands.out.m.geometry.instanceCount = 0; },
  second(W, dt) { W.hands.out.m.geometry.instanceCount = 7; shove(W, dt); own(W, dt); },
  see(W) { if (W.string?.pts) W.string.set(); },
  *build(W) {
    W.held = () => { let h = null; W.all(() => { h ||= W.hold; }); return h; }; const S = W.space, f0 = S.floor.bind(S), p0 = S.push.bind(S); W.ground = (x, z, y = 1e4, step = .5) => f0(x, z, y, step); W.push0 = p0; W.pace = PACE; W.show = null;
    W.dust = new Dust(W.R, { count: 220 }); W.sparks = new Sparks(W.R, { count: 160, size: .06 }); W.puff = (x, y, z, size, life, c, alpha = .3, up = .6) => W.dust.puff(x, y, z, (Math.random() - .5) * .8, up, (Math.random() - .5) * .8, { size, life, grow: 1.8, c, alpha, fall: -.2 });
    W.loose = new Loose({ ground: (x, z, y) => f0(x, z, y, .12), kind: (x, z) => onRug(x, z) ? 'rug' : 'wood', hit: (a, b, v, x, y, z) => knocks(W, a, b, v, x, y, z), lost: b => { if (b.piece && !b.fitted) homeward(W, b); else W.loose.place(b, RUG.x0 + 4 + Math.random() * 20, 2, 16); } });
    // underfoot: the room, and whatever loose thing you happen to be standing on
    const had = { x: NaN, z: 0, y: 0, t: 0, on: null }; S.floor = (x, z, y = 1e4, step = .5) => { let h = f0(x, z, y, step); const L = W.loose; let t; if (had.x === x && had.z === z && had.y === y + step && !L.awake && !W.hold) { t = had.t; L.on = had.on; } else { t = L.top(x, z, y + step, W.hold); had.x = L.awake || W.hold ? NaN : x; had.z = z; had.y = y + step; had.t = t; had.on = L.on; } if (t > h) { h = t; S.under = 'wood'; } return h; };
    // the camera comes in front of a big block that would stand between you and it
    { const see = S.clear.bind(S); S.clear = (ax, ay, az, bx, by, bz, ...r) => { let k = see(ax, ay, az, bx, by, bz, ...r); const dx = bx - ax, dy = by - ay, dz = bz - az; for (const b of W.loose.list) { if (b.held || b.off || b.ax < .6 || b.ay < .6 || abs(b.x - ax) > 9 || abs(b.z - az) > 9) continue; let lo = 0, hi = 1; for (let i = 0; i < 3; i++) { const o = i ? i > 1 ? az - b.z : ay - b.y : ax - b.x, d = i ? i > 1 ? dz : dy : dx, h = (i ? i > 1 ? b.az : b.ay : b.ax) + .12; if (abs(d) < 1e-6) { if (abs(o) > h) hi = -1; continue; } const p = (-h - o) / d, q = (h - o) / d; lo = max(lo, min(p, q)); hi = min(hi, max(p, q)); } if (lo < hi && lo > .34 && lo < k) k = lo; } return k; }; }
    yield 'Sawing the floorboards'; yield* room(W); yield 'Making the bed'; bed(W); yield 'Tidying the desk'; desk(W); yield 'Opening the dolls\' house'; house(W); yield 'Painting the scenery'; theatre(W); yield 'Joining up the railway'; railway(W); yield 'Waking the toys'; folk(W);
      W.me = carve(W, { x: START[0], z: START[1], ry: START[2], y: height(START[0], START[1]) }); yield 'Setting up the dominoes'; const ch = W.chain = new Chain(W); ch.build(); yield 'Tipping out the blocks'; toys(W); yield 'Looking into the corners'; more(W); yield 'Lighting the lamps'; yield* lamps(W); W.fin = 0; W.lampOn = 1; W.lampK = 1; marker(W);
      motes(W.R, { count: 420, size: .016, fall: .05, sway: .5, box: 22, color: [1, .94, .84], alpha: .5, wind: 0 });
    // the cat of this place: where it hides, where it waits for you once it knows you, and a hint for the list
    hide(W, 'toys', [{ x: 35, y: .45, z: -2, ry: -1.2, pose: 'sit' }, { x: 34, y: .45, z: -5, ry: -.6 }], { size: 2.1, r: 2.0, meet: [4.6, 13.6, 0], hint: 'Somebody lives in the dolls\' house, and it is not a doll.' }); return {};
  },
  ready(W) {
    const U = W.R.U, ch = W.chain; W.again = again; W.night = new Night(W); W.feet.o.r = .30; W.hands = new Hands(W); carIn(W); { const q = lap(W), go = q.o.go; q.o.go = w => { w.night.end(true); go(w); }; W.trials = [q, W.night.trial()]; } W.sun0 = U.uSunCol.value.clone(); W.best = +(store('tower') || 0); W.runs = +(store('runs') || 0); try { for (const i of JSON.parse(store('halts') || '[]')) W.train.made.add(i); } catch { }
    const q = W.quest = new Quest(W, { title: 'The great chain', items: PIECES.map((p, i) => ({ up: 1.4, get x() { return ch.pieces[i].x; }, get y() { return ch.pieces[i].y; }, get z() { return ch.pieces[i].z; }, piece: p })), words: 'Find the six missing pieces of the great chain', after: '', take: it => { ch.fit(ch.pieces[it.i]); const n = ch.left;
      W.ui.say(n ? `<b>${it.piece.Name} clicks in.</b> ${n === 1 ? 'One more gap' : n + ' more gaps'} to fill.` : '<b>That\'s all six.</b> The great chain is whole again. Go and push the first domino.', 5); if (!n) W.sound.play('done'); W.goal(); }, reset: () => { } });
    q.text = () => { const h = W.hold?.piece, s = ch.state; return s === 'run' ? 'There it goes' : h ? `Carry ${h.name} to its gap` : !q.done ? q.o.words : s === 'done' ? 'The little moon is up' : W.runs ? 'Push the first domino, as often as you like' : 'Push the first domino'; }; const words = q.text; q.text = () => W.hold?.piece || ch.state === 'run' || q.done ? words() : !q.got() ? 'Fetch the red domino from the dolls\' house' : (n => n ? `Find ${n.it.piece.name} ${n.it.piece.where}` : words())(q.nearest(W.me));
    q.nearest = p => { const h = W.hold?.piece; if (h) { const g = ch.gaps[h.i]; return { it: { x: g[0], y: g[1], z: g[2], up: 1.4 }, d: 0 }; } /* the easy ones first: the red domino, a few steps away on the floor, then whatever is near and not too high up */ let b = null, bd = 1e9; for (const it of q.items) { if (it.got) continue; const d = hypot(it.x - p.x, it.z - p.z), e = (q.got() || it.i ? 0 : -1e3) + d + 4 * max(0, it.y - 1); if (e < bd) { bd = e; b = { it, d }; } } /* what lies high up: first to the foot of the way there */ return b && climb(W, p, b); };
    q.items.forEach((it, i) => { if (it.got) ch.fit(ch.pieces[i], true); }); if (ch.pops) { for (const b of ch.pops) b.size = 1; ch.pops = null; } spots(W); W.night.spots();
    W.onPiece = b => W.ui.say(`<b>${b.piece.Name}!</b> ${GAP[b.piece.id]}`, 6); W.stopped = () => store('halts', JSON.stringify([...W.train.made]));
    W.onChain = (what, a) => { W.tell('chain', what === 'done' ? 2 : 1); if (what === 'try') W.ui.say(`<b>And there it stops.</b> ${ch.left === 1 ? 'One piece is' : ch.left + ' pieces are'} still missing. The dominoes will stand up again by themselves.`, 5);
      else if (what === 'start') { W.ui.hush(); W.sound.song(null); W.goal(); W.input.rumble(.3, .5, 160); } else if (what === 'open') { W.sound.song(SHOW, { k: .85 }); W.sound.play('done'); W.ui.say('<b>The Little Moon.</b> A show in one act, with waves.', 6); W.input.rumble(.5, .8, 320);
      for (let i = 0; i < 9; i++) W.after(.6 + i * .5, () => { for (const s of [-1, 1]) W.sparks.burst(THEATRE.x + s * (4 + Math.random() * 3), 9 + Math.random() * 3, THEATRE.z + 5, 14, 1.3, [[1, .5, .3], [.4, .9, 1], [1, .85, .4]][i % 3]); }); } else if (what === 'done') { W.runs++; store('runs', String(W.runs)); W.goal();
      W.ui.say('<b>What a run.</b> Set it all up again by the first domino, or in the menu.', 6); } else if (what === 'up') W.goal(); };
    W.placed = b => { W.towerT = .2; if (!b?.piece) W.built = true; };
  },
  hello(W) { const n = W.chain.left; W.goal(); W.ui.say(n === 6 ? '<b>The great domino chain has six gaps.</b> The red domino is in the dolls\' house. Bring it back to its place in the line.' : n ? `<b>Still raining.</b> ${n === 1 ? 'One piece is' : n + ' pieces are'} left to find.` : '<b>Still raining.</b> The great chain is ready whenever you are.',
    n === 6 ? 9 : 5); W.ping = 9; },
  lead: W => W.night.on ? W.night.lead() : W.chain.state === 'run' || W.mover !== W.feet ? 0 : W.hold?.piece ? 3 : W.quest.got() < 2 ? 12 : 0,
  forget(W) { for (const k of ['tower', 'runs', 'halts']) store(k, null); W.night.forget(); W.quest?.reset(); },
  via: (W, it) => W.night.on ? W.paths?.to(W.me, it) : it.x < -9 && W.me.y < 1 && !W.hold && !(W.climb?.i > 0) ? (W.ways ||= new Way(W, WAYS, { ahead: 4, bend: 2, join: 2 })).to(W.me, it) : null,
  far: (d, it) => (it?.way ? 'Way up, ' : '') + max(1, Math.round(d * 5)) + ' cm',
  spot: W => { const b = W.chain.lines[0][0]; return W.chain.state === 'done' ? { x: THEATRE.x, y: 8, z: THEATRE.z + 4 } : { x: b.home[0], y: b.home[1], z: b.home[2], up: 1.8 }; },
  things: W => [{ name: 'The tallest tower', help: 'Stack blocks on the rug as high as you can. The ruler measures them once they stand still.', state: W.best ? W.best.toFixed(1) + ' high' : '', go: () => put(W, 11.4, 21, PI * .9) },
    { name: 'All three halts', help: 'Drive the train, and stop at every platform on the line.', state: W.train.made.size === 3 ? 'Done' : W.train.made.size + ' of 3', go: () => { const p = W.train.p[0]; put(W, p.x + cos(p.ry) * 2.4, p.z - sin(p.ry) * 2.4, p.ry);
    } }, { name: 'Set off the great chain', help: 'Push the first domino, and see how far it gets.', state: W.runs ? W.runs === 1 ? 'Once' : W.runs + ' times' : '', go: () => { again(W); const b = W.chain.lines[0][0]; put(W, b.home[0] - 2.2, b.home[2] + 1.4, 2.2); } }].map(q => ({ ...q, go: () => { W.night.end(true); q.go(); } })).concat(W.night.things()),
  menu: W => { const L = [{ name: 'Marble runs', big: 1, state: W.night.v.free.filter(c => c && c.length > 1).length ? 'Yours, and three more' : '', help: 'Build with every piece there is, look at three that are ready made, or put in the letters of somebody else\'s.', page: () => W.night.page() }]; if (W.night.on) L.push({ name: 'Let it be day', help: 'Back to the rainy afternoon, with everything where it was.', go: () => { W.app.pause?.(false); W.night.end(); } }); if (W.chain.state === 'done' || W.chain.state === 'run') L.push({ name: 'Set the great chain up again', help: 'Every domino back on its feet.', go: () => { W.app.pause?.(false); again(W); } }); return L; },
  before(W, dt) { W.all(() => W.hands?.before(dt)); },
  update(W, dt) { frame(W, dt); },
  use(W) { const ch = W.chain; if (W.mover === W.train) getDown(W); else if (W.mover === W.car) { const c = W.car;
    if (c.speed > 5) { W.ui.say('Too fast to climb out. Brake first.', 2.5); return; } for (const d of [1.7, -1.7]) { const x = c.x + cos(c.ry) * d, z = c.z - sin(c.ry) * d, p = { x, z };
    if (W.push0(p, .4, c.y - .4) < .2 || d < 0) { c.vx = c.vz = 0; W.off(p.x, p.z, c.ry); W.me.y = W.space.floor(p.x, p.z, c.y + .4); return; } } } else if (ch.state === 'run' && !ch.mine) { ch.watching = true; ch.camIn(); } },
  step(W, a) { if (a.k > .7 && a.kind === 'wood' && a.y < .1) W.puff(a.x, a.y + .06, a.z, .10, .5, [.62, .56, .48], .16, .3); },
  sounds(W) { const S = W.sound; S.scene({ room: 'room', key: 7, packs: ['toys'], music: 1.5 }); S.loop('pane', 'pane', { x: 1, y: 26, z: -46, k: 1.5, near: 22 }); S.loop('rain', 'rain', { k: .22 }); S.loop('rails', 'rails', { get x() { return W.train.p[0].x; }, get z() { return W.train.p[0].z; }, k: .75, near: 5 }); S.rate('rails', 0);
    S.loop('roll', 'roll', { get x() { return W.chain.x ?? 0; }, get z() { return W.chain.z ?? 0; }, k: .8, near: 8 }); S.rate('roll', 0); S.loop('hum', 'hum', { x: 12.6, z: -8.8, k: 1.2, near: 3 }); S.rate('hum', 0); S.song(WALTZ(mood(W, 9))); },
  close(W) { W.night?.close(); W.chain?.camOut(); for (const k of ['rails', 'roll', 'hum', 'clock']) W.sound.drop(k); }
};
const GAP = { red: 'One domino is missing from the line on the rug.', marble: 'It wants to sit at the top of the long wooden run, past the dolls\' house.', plank: 'There is a hole in the marble run, along the wall by the door.', matchbox: 'It would just fill the space between two flat books at the foot of the bed.',
  reel: 'It rolls. There is a ramp at the foot of the bed with nothing on top.', bell: 'The hook beside the theatre is empty.' };
// what lies high up: first to the foot of the way there, then from turn to turn. It starts again from the floor if you fall
function climb(W, p, b) {
  const L = b.it.piece.up, C = W.climb?.L === L ? W.climb : null, off = k => hypot(L[k][0] - p.x, L[k][2] - p.z); if (!L || !C && b.it.y < p.y + 1.2) { W.climb = null; return b; }
  let i = C ? C.i : L.findIndex(w => w[1] > p.y + .4); if (!C && (i < 1 || p.y < .9 || off(i - 1) > 9) || i > 0 && p.y < .7 && off(0) > 3.2) i = 0;
  while (i < L.length && off(i) < .7 && abs(L[i][1] - p.y) < 1.2) i++; if (i >= L.length) { W.climb = null; return b; } W.climb = { L, i }; const w = L[i]; return { it: { x: w[0], y: w[1] + .3, z: w[2], up: 1.5, way: true, piece: b.it.piece }, d: off(i) };
}
const put = (W, x, z, ry) => { if (W.hold) W.hands.put(); W.chain.camOut(); W.off(x, z, ry); W.me.y = W.space.floor(x, z, 3); W.cam.snap(W.me); };
export function again(W) { const ch = W.chain; if (ch.state === 'ready') return; ch.camOut(); W.show.want = 0; ch.opened = false; ch.restore(); W.sound.song(null); W.after(.5, () => W.sound.song(WALTZ(mood(W, 9)))); W.goal(); }
function getDown(W) { const T = W.train, p = T.p[0]; if (abs(T.v) > 3) { W.ui.say('Too fast to get off. Brake first.', 2.5); return; } T.v *= .5;
  for (const d of [2.3, -2.3, 3.2]) { const q = { x: p.x + cos(p.ry) * d, z: p.z - sin(p.ry) * d }; if (p.y > 1.2) { q.x = p.x - sin(p.ry) * 3.2; q.z = p.z - cos(p.ry) * 3.2; } if (W.push0(q, .4, p.y) < .3 || d > 3) { W.off(q.x, q.z, p.ry); W.me.y = W.space.floor(q.x, q.z, p.y + 1.6); return; } } }
// a piece that has gone where nobody can follow comes back to where it was found
function homeward(W, b) { const s = b.start; W.loose.place(b, s[0], s[1] + .3, s[2]); }

// ---- knocks. Small and light things ring high, big ones low; the rug swallows most of it
const NOTE = { wood: 560, paint: 760, glass: 2500, cork: 300, rubber: 170, metal: 1500, card: 240, wool: 120 };
function knocks(W, a, b, v, x, y, z) { const m = a || b, soft = !a && onRug(x, z) || a?.mat === 'wool', t = W.t; if (v < 1.1 || b.kin && a?.kin) return; W.kn = (W.kn || 0) * exp(-(t - (W.knT || 0)) * 9); W.knT = t; if (W.kn > 5) return;
  const q = b.kin || b.fixed ? m : b, g = b.mat === 'glass' && (!a || a.mat === 'glass') || a?.mat === 'glass' && b.mat === 'glass', f = NOTE[q.mat] / max(.7, Math.cbrt(max(.2, q.mass || 1))) * (soft ? .5 : 1), k = min(1.2, v / 7) * (soft ? .45 : 1); W.kn++;
  W.sound.play(q.mat === 'rubber' || q.mat === 'card' ? 'thud' : g ? 'clink' : 'knock', { x, y, z, f, k }); if (v > 4) W.as(W.of(W.nearest(x, z)), () => { if (!W.chain.mine && hypot(x - W.me.x, z - W.me.z) < 3) W.input.rumble(min(.35, v * .03), .1, 40); }); }

// ---- the marker that rides up the ruler to your best tower
function marker(W) { const g = new Geo(121); g.set(paint(C.red, { r: -.1 })); g.push(0, 0, 0).box(2.1, .16, .52, .04).pop(); g.push(1.05, 0, 0).extrude([[0, -.22], [.7, 0], [0, .22]], .06).pop(); W.clip = W.add(g, { actor: true }); W.clip.position.set(RULER.x, RUG.y + .62, RULER.z); }

// ---- what there is to do
function spots(W) {
  const S = W.spots, free = () => W.mover === W.feet && !W.me.busy && !W.hold && !W.night.on && !W.night.busy, ch = W.chain, D = ch.lines[0][0], say = (who, l) => { let i = -1; return () => { i = (i + 1) % l.length; W.ui.say(`${who ? `<b>${who}</b> ` : ''}${l[i]}`, 5); W.sound.play('ui'); }; };
  moreSpots(W, free, say);
  S.add({ x: D.home[0], z: D.home[2], r: 2.1, when: () => free() && ch.state === 'ready' && !ch.pops, label: () => ch.left ? 'Push a domino' : 'Push the first domino', use: () => { W.me.act = 'push'; W.after(.35, () => { if (W.me.act === 'push') W.me.act = ''; }); W.me.ry = D.dir;
    W.after(.12, () => D.knock(sin(D.dir) * 1.9, 0, cos(D.dir) * 1.9, D.x, D.y + 1.0, D.z)); } });
  S.add({ x: D.home[0], z: D.home[2], r: 3.4, when: () => free() && ch.state === 'done', label: 'Set it all up again', use: () => again(W) }); S.add({ x: THEATRE.x, z: THEATRE.z + 7, r: 4, when: () => free() && ch.state === 'done', label: 'Set it all up again', use: () => again(W) });
  S.add({ get x() { const p = W.train.p[0]; return p.x - sin(p.ry) * .8; }, get z() { const p = W.train.p[0]; return p.z - cos(p.ry) * .8; }, get y() { return W.train.p[0].y; }, r: 2.9, tall: 2.6, when: () => free() && ch.state !== 'run' && !W.everyone.some(m => m !== W.me && m.act === 'drive'), label: 'Drive the train', use: () => { W.board(W.train); W.sound.play('ok');
    if (!W.rode) { W.rode = true; const I = W.input; W.ui.say(I.device === 'touch' ? '<b>Push up to go.</b> Put blocks in the wagons and take them along.' : `<b>${I.chip('go')} to go, ${I.chip('brake')} to stop, ${I.chip('bell')} for the whistle.</b> Put blocks in the wagons and take them along.`, 6); } } });
  S.add({ get x() { return W.frog.x; }, get z() { return W.frog.z; }, r: 2.0, when: () => free() && !W.frog.wound, label: 'Wind the frog', use: () => { W.frog.wound = 9; W.frog.hop = .0; W.frog.hx = W.frog.x; W.frog.hz = W.frog.z; W.sound.play('wind', { x: W.frog.x, y: 1, z: W.frog.z }); W.input.rumble(.1, .3, 300); } }); const B = W.box;
    S.add({ x: B.at[0], z: B.at[1], r: 1.9, when: free, label: 'Turn the crank', use: () => { B.t = 14; W.sound.play('wind'); W.sound.song(null); W.after(.8, () => { if (ch.state !== 'run' && ch.state !== 'done') W.sound.song(WALTZ(mood(W, 9, .35)), { k: 1.3 }); });
    W.after(16, () => { if (ch.state !== 'run' && ch.state !== 'done') { const s = W.sound; if (s.cur) s.cur.k = .62; } }); } });
  S.add({ x: W.top.x, z: W.top.z, r: 2.1, when: () => free() && W.top.spin < .3, label: 'Spin the top', use: () => { W.top.spin = 1; W.sound.play('wind', { x: W.top.x, y: 1, z: W.top.z }); W.input.rumble(.2, .4, 200); } });
    const R = [say('Robot:', ['"Beep. Good afternoon. My head only goes this way."', '"Beep. I counted the dominoes. Seventy eight. Or I counted one twice."']), say('Robot:', ['"Beep. The train is never late. There is only one."', '"Beep. I would help, but I am wound for nodding."'])];
    W.robots.forEach((r, i) => S.add({ x: r.x + sin(r.ry) * 1.7, z: r.z + cos(r.ry) * 1.7, r: 1.8, when: free, label: 'Say hello', use: R[i] }));
  S.add({ x: 24.6, z: 30.6, r: 2.6, when: free, label: 'Lean on the elephant', use: say('', ['<b>Very soft.</b> It smells of rain and old jumpers.', '<b>Every patch was something once.</b> That one was a curtain.']) });
    S.add({ x: 35.6, z: -9.8, y: HOUSE.g, r: 1.7, tall: 1.5, when: free, label: 'Sit on the sofa', use: () => sit(W, 37.0, -9.8, HOUSE.g + .95, -PI / 2, '<b>A sponge, really.</b> But a good one. Move to get up.') });
    S.add({ x: -36.2, z: -12, y: BED.top, r: 2.6, tall: 2, when: free, label: 'Look at the drawing', use: say('', ['<b>A boat on three waves.</b> The sun has a face.']) });
    S.add({ x: 1, z: WINDOW.out - 1.6, y: WINDOW.sill, r: 3.0, tall: 1.5, when: free, label: 'Watch the rain', use: say('', ['<b>The garden has gone all soft.</b> Two drops race down the glass. The left one wins.', '<b>Somebody has lit the lamp at the gate.</b> It must be nearly supper.']) });
    S.add({ x: 26.6, z: -30, y: DESK.top, r: 3.2, tall: 1.5, when: free, label: 'Look at the drawings', use: say('', ['<b>A house, a fish, and a sun.</b> All in crayon, all very sure of themselves.', '<b>Pressed so hard</b> that the lines have edges you can walk along.']) });
}
function sit(W, x, z, y, ry, words) { const m = W.me, F = W.feet; F.vx = F.vz = 0; Object.assign(m, { x, z, y, ry, speed: 0, busy: true, act: 'bench', seat: .42 }); W.seat = [x - 1.6, z]; W.sound.play('ui'); W.ui.say(words, 5); }

// ---- every frame
function frame(W, dt) {
  const { t, R } = W, U = R.U, ch = W.chain, T = W.train; if (!W.hands) return; T.tick(dt); shove(W, dt); W.loose.step(dt); ch.update(dt); W.all(() => W.hands.update(dt)); W.loose.draw(); moveShow(W, dt); moveFolk(W, dt); moreStep(W, dt); W.dust.update(dt); W.sparks.update(dt); own(W, dt); W.night.tick(dt); W.night.typing?.step(W.input); room2(W, dt, U, ch, t);
}
// what goes on around one player: a seat, the words over the chain, the button of the lamp
function own(W, dt) {
  const { me, input: I } = W, ch = W.chain;
  if (W.seat && (I.steering || I.pressed('jump'))) { me.busy = false; me.act = ''; me.seat = undefined; const s = W.seat; W.seat = null; W.off(...s); W.me.y = W.space.floor(...s, me.y + .5); }
  if (ch.state === 'run' && !ch.mine && W.mover === W.feet && !W.near && !W.hold) W.ui.prompt('use', 'Watch the chain');
  // the lamp on the desk: jump on its button
  const L = W.lampAt, on = hypot(me.x - L[0], me.z - L[2]) < .95 && me.y > L[1] + .2 && W.mover === W.feet && W.feet.ground; if (on && !W.onBtn) { W.lampOn = 1 - W.lampOn; W.sound.play('click', { k: 1.6 }); W.input.rumble(.4, .3, 80); } W.onBtn = on; if (on) W.pressed = 2;
}
function room2(W, dt, U, ch, t) {
  const L = W.lampAt; W.pressed = max(0, (W.pressed || 0) - 1); W.lampButton.position.y += (L[1] - (W.pressed ? .24 : 0) - W.lampButton.position.y) * min(1, dt * 16);
  // the show brings its own light and the room goes a little darker for it
  const want = ch.state === 'done' || ch.state === 'run' && ch.stage === 8 ? 1 : 0, f0 = W.fin, k0 = W.lampK; W.fin += max(-dt * .7, min(dt * .6, want - W.fin)); W.lampK += max(-dt * 6, min(dt * 6, W.lampOn - W.lampK));
    if (f0 !== W.fin || k0 !== W.lampK) { W.lt = (W.lt || 0) + dt; if (W.lt > .08 || W.fin === want && W.lampK === W.lampOn) { W.lt = 0; W.light(W.fin, W.lampK); } }
  // another hour of the day: the lamps of the room follow, not more than about ten times a second
  const K = W.dusk, g0 = W.night.on ? W.night.fin : 0; if (abs(g0 - K.glow) > .012) { K.glow = g0; W.duskT ||= .1; LIT.value = max(.035 + .965 * W.sky0.lamps, .34 * g0); } if (W.duskT > 0 && (W.duskT -= dt) <= 0) W.light(W.fin, W.lampK);
  // far away, now and then, a flicker and a roll of thunder
  W.storm = (W.storm ?? 26) - dt * W.sky0.rain; if (W.storm < 0) { W.storm = 34 + Math.random() * 42; W.bolt = 1; const far = 1 + Math.random() * .5; W.after(1.6 + Math.random() * 2.4, () => W.sound.play('thunder', { x: 0, y: 30, z: -60, far })); } W.bolt = max(0, (W.bolt || 0) - dt * 1.3);
    const b = W.bolt, fl = b > 0 ? (b > .86 ? 1 : b > .74 ? .1 : b > .62 ? .75 : b * .5) * .55 : 0; W.flash.value = fl - .10 * W.fin; const dim = (1 - .42 * W.fin) * (.95 + .05 * sin(t * .21)) * (1 + fl * 1.5); U.uSunCol.value.copy(W.sun0).multiplyScalar(dim);
  // towers
  if ((W.towerT = (W.towerT ?? 1) - dt) < 0) { W.towerT = .3; const q = tower(W); W.tower = q;
    if (q.n > 1 && abs(q.h - (W.tall || 0)) < .05) W.tell('tower', q.h); W.tall = q.h; if (W.built && q.h > W.best + .08 && q.n > 1) { /* one that you had a hand in */ if (abs(q.h - (W.pend || 0)) < .06) { W.pendT = (W.pendT || 0) + 1;
    if (W.pendT > 2) { W.best = q.h; store('tower', q.h.toFixed(2)); W.pendT = 0; W.sound.play('take'); W.input.rumble(.3, .5, 120); const n = q.n; W.ui.say(`<b>${n} blocks, ${q.h.toFixed(1)} high.</b> ${n < 4 ? 'A tower has to start somewhere.' : n < 7 ? 'Your best yet. Mind your elbows.' : 'That is a proper tower.'}`, 4); } } else { W.pend = q.h;
    W.pendT = 0; } } } W.clip.position.y += (RUG.y + max(.62, W.best) - W.clip.position.y) * min(1, dt * 3);
}
void THREE; void wrap; void STOPS;
