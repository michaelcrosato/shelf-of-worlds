// The shelf room: home. A loft on a quiet evening in which every world stands on a long shelf as a small lit model of itself. Walk along it, lean in, and go in.
// The models are made in worlds/<id>/model.js and gathered in worlds/models.js; a world without one gets a box with its picture on the front.
import { THREE } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { Sparks, motes } from '../../engine/gfx/weather.js';
import { mood } from '../../engine/audio/score.js';
import { album } from '../../engine/ui/album.js';
import { MODELS } from '../models.js';
import { WORLDS } from '../list.js';
import { bays, chapter } from '../shelves.js';
import { reader } from '../../engine/ui/passport.js';
import { SCHEMES } from '../../engine/input/input.js';
import { ROOM, ROUND, DORMER, START, SNUG, SHELF, CABINET, DESK, NAPS, RUG, places, top } from './plan.js';
import { Models, dressTiny } from './tiny.js';
import { room, C, wood, brass } from './room.js';
import { lamps, skies, town, flames, LOOK, outside } from './hours.js';
import { Paper, HOT, hotLights, plate, tag, over, print, calendar, card, slip, cover, plan, front } from './paper.js';
import { own, steer, spots, use, poke, comeOut, walkTo, via, chime } from './play.js';
import { ROOMTUNE } from './song.js';
const { sin, cos, max, min, abs, hypot, PI, exp } = Math, wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);
// walking, with two buttons more: to the model on the left and on the right
SCHEMES.shelf ||= { title: 'In the shelf room', move: 'Walk, push further to go faster', actions: { ...SCHEMES.walk.actions, use: { ...SCHEMES.walk.actions.use, pad: [3] }, prev: { keys: ['KeyZ', 'BracketLeft'], pad: [4, 14], label: 'To the model on the left', touch: { kind: 'press', icon: 'left', slot: 3 } },
  next: { keys: ['KeyX', 'BracketRight'], pad: [5, 15], label: 'To the model on the right', touch: { kind: 'press', icon: 'right', slot: 2 } }, ping: { keys: ['Tab', 'KeyQ'], pad: [17, 8], label: 'Show the way' },
  more: { keys: ['KeyC', 'KeyR'], pad: [2], label: 'Straight into its second chapter', touch: { kind: 'lift', icon: 'page', slot: 6, context: true } } } };
// (without a browser, for the pictures made by tools/, a file is read as it is)
const image = src => !src ? null : globalThis.nodeIO ? globalThis.nodeIO.image(src).catch(() => null) : wait(new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }), 1200), shelfWorlds = app => bays(app.worlds || WORLDS).flatMap(b => b.worlds) /* they stand here as they stand on the first screen */, fired = [1.0, .36, .10];
// held upright the first picture stands the figure to the left, a little from above, so that the shelf is what is looked at and not the back of a head
const UPRIGHT = { side: 1.7, pitch: .27, yaw: .85 };
let HOTS = null;

export const world = {
 home: true, schemes: ['shelf'], people: 2, bounds: [-4.3, -2.6, 4.3, 2.75], ground: (x, z) => hypot((x - RUG.x) / RUG.rx, (z - RUG.z) / RUG.rz) < 1 ? 'rug' : 'wood', start: [...START], env: [.1, 1.55, -.2], two: 'free',
    mine: ['auto', 'sink', 'sat', 'ride', 'leaned', 'lastLean', 'lastSeat', 'shot', 'shotK', 'peer', 'still', 'idleLook', 'nearest_', 'goingTo', 'toldNow'],
  surfaces: ['oak', 'beech', 'wood', 'plaster', 'fabric', 'knit', 'plastic', 'card', 'rubber', 'bark', 'hedge', 'rock', 'shingle', 'strata', 'pile', 'tile'],
  hero: { apron: [.52, .24, .10], bag: '', shoe: 'boot', glow: [.80, .42, .12], glowPower: 0 }, guest: { apron: [.12, .26, .30], glow: [.74, .62, .40] },
  walk: { walk: 1.25, run: 2.35, sprint: 3.3, jump: 3.0, g: 11, accel: 10, r: .24 }, camera: { shelf: { dist: 2.30, up: 1.36, side: .46, fov: 58, rest: .16, low: -.42, high: .72, lazy: .8 } },
  map: { org: [-6, -5], size: [12, 10], height: () => 0, cell: .5 },
  get skies() { return skies(); },
  look() {
   const S = skies().now, hot = HOTS = hotLights(); return { light: 'both', ...S.look, fill: [.0, .0, .0], wind: [.3, .1, .05, 0], shadow: { near: 5.5, far: 9, actors: 5, up: 10, at: [0, 1, 0], size: [1024, 512, 1024] }, far: 220, near: .045, clear: 0x05060a, haze: { ...LOOK, ...S.look.haze },
      grade: { exposure: 1.12, contrast: .34, saturation: 1.10, bloomMix: .11, bloomAdd: .05, knee: 0, vignette: .85, grain: .012, fringe: .002, lo: [.004, .0, .010], hi: [.014, .004, -.010] }, ao: .6,
      // every surface reads the three small lights that come and go; the models have a light of their own as well
     dress(m, o) { if (!m.defines.GRID) return; Object.assign(m.uniforms, hot); if (o.tiny) dressTiny(m, o); const f = m.fragmentShader, a = f.lastIndexOf('void main(){');
        m.fragmentShader = f.slice(0, a) + HOT + f.slice(a).replace('e*=vCol.a; vec3 H=normalize(ld+V);', `e+=hot(vP,Nb)${o.tiny ? '*(1.-vTn.y*.8)' : ''}; e*=vCol.a; vec3 H=normalize(ld+V);`); } };
  },
  // everything that takes a moment and is not ours to wait long for: the player's pictures, stamps, the card of the day, the cats
  async fetch(app) {
   const F = { read: [], pics: [], day: null, cat: null }, L = shelfWorlds(app); const [day, cat] = await Promise.all([import('../../engine/play/day.js').catch(() => null), import('../../engine/play/cat.js').catch(() => null)]);
      try { F.day = await wait(Promise.resolve(day?.today?.()), 400); } catch { /* no card today */ } F.cat = cat; try { F.read = await wait(Promise.all(L.map(w => app.book.read(w))), 1500) || []; } catch { /* the cabinet stays empty */ }
   try { const P = album.list().slice(0, 9); F.many = album.list().length; F.pics = (await Promise.all(P.map(q => image(album.src(q))))).filter(Boolean); } catch { /* then blank paper */ } F.front = {};
      await Promise.all(L.filter(w => !MODELS[w.id]).map(async w => { F.front[w.id] = await image(w.picture?.replace('picture.jpg', 'small.jpg')); })); return F;
  },
  *build(W) {
    W.files ||= {}; W.hot = HOTS; W.rainy = { value: 0 }; W.skyC = { value: new THREE.Vector3(.3, .4, .7) }; W.worlds = shelfWorlds(W.app); W.day = W.files.day; W.paper = new Paper(W); roofed(W.space); yield 'Sawing the boards'; yield* room(W); town(W); flames(W); yield 'Winding up the little worlds';
   const M = W.models = new Models(W), P = W.paper, spot = places(W.worlds.length); for (let i = 0; i < W.worlds.length; i++) { const w = W.worlds[i]; let q; try { q = M.make(w.id, MODELS[w.id] || box(w), spot[i]); } catch (e) { console.error('the model of ' + w.id, e); q = M.make(w.id, box(w), spot[i]); } q.world = w;
      q.air = q.m.air; q.notes = q.m.notes; q.ch = chapter(w, reader(w.id)); sign(W, q); yield; } groups(W); weather(M); M.finish(); yield 'Pegging up your pictures'; papers(W); P.finish(); yield 'Lighting the lamps'; yield* lamps(W, M.L); cats(W);
    W.sparks = new Sparks(W.R, { count: 60, size: .012 }); motes(W.R, { count: 150, size: .0035, fall: .012, sway: .10, box: 5, color: [1, .92, .8], alpha: .5, wind: 0 }); return {};
  },
  ready(W) {
   W.feet.scheme = 'shelf'; W.board(W.feet, true); W.cam.snap(W.me, W.R.camera.aspect < 1 ? UPRIGHT.yaw : START[4]); W.goal = () => { for (const u of W.two ? [W.app.ui, W.two.ui] : [W.ui]) u.goal(0, 0, been(W) ? `${been(W)} of ${W.worlds.length} worlds visited` : 'Step up to a model, and go in'); }; W.feet.o.r = .24; spots(W);
      try { W.last = via() || localStorage.getItem('pw:shelf:last') || ''; } catch { W.last = ''; } const id = via(); via(''); W.back = id && comeOut(W, id) ? id : ''; W.snug = null; if (!W.back) { const up = W.R.camera.aspect < 1, k = W.cam.zoom = up ? .90 : SNUG; W.snug = { k, up, x: W.me.x, z: W.me.z }; if (up) { W.cam.side = UPRIGHT.side; W.cam.pitch = UPRIGHT.pitch; } }
    W.taps = p => W.as(W.first, () => poke(W, p)); W.app.input?.when?.('tap', W.taps)?.when?.('poke', W.taps); W.app.sinking = false;
  },
  hello(W) {
   const n = been(W); W.goal(); const f = W.back && W.files.read?.find(r => r.w.id === W.back), key = 'pw:shelf:seen'; let seen = []; try { seen = JSON.parse(localStorage.getItem(key) || '[]'); } catch { /* as if it were the first time */ } const done = (W.files.read || []).filter(r => r.done).map(r => r.w.id),
      fresh = done.filter(id => !seen.includes(id)); try { localStorage.setItem(key, JSON.stringify(done)); } catch { /* then it is said again */ }
   if (f?.done && fresh.includes(W.back)) { W.sound.play('done'); W.ui.say(`<b>${f.w.title} is done.</b> Its card is pinned up in the cabinet, and there is a new stamp in your passport.`, 7);
      } else if (!n) W.ui.say('<b>The shelf room.</b> Every model on this shelf is a real place, made small.', 6);
  },
  spot: W => { const L = W.models.L, m = W.me; if (W.leaned || W.sink) return null; let b = null, d = 1e9; for (const q of L) { if (W.app.cards?.[q.world.id]) continue; const e = hypot(m.x - q.at.sx, m.z - q.at.sz); if (e < d) { d = e; b = q; } } b ||= L[0]; return b && { x: b.at.x, y: b.at.y + .5, z: b.at.z, up: .1 }; },
 things: W => { const L = W.models.L, n = been(W), cat = W.files.cat, c = cat?.found?.().length || 0, k = cat?.CATS?.length || 0, next = L.find(q => !W.app.cards?.[q.world.id]);
    return [{ name: 'Worlds visited', help: next ? `Walk to one you have not been to: ${next.world.title}.` : 'You have been to every one of them.', state: `${n} of ${L.length}`, go: () => walkTo(W, (next || L[0]).i) },
    ...(k ? [{ name: 'Cats found', help: 'One lives in every world, and hides. Once you have stroked it, it comes to live here as well.', state: `${c} of ${k}` }] : []),
    { name: 'Pictures pegged up', help: 'The last ones you took hang on the string over the shelf.', state: W.files.many ? String(min(9, W.files.many)) : 'None yet' }]; },
  menu: W => [...(W.worlds.length ? [{ name: 'Walk to a world', help: 'Pick one, and you walk up to it.', page: () => W.models.L.map(q => ({ name: q.world.title, help: q.world.line, state: W.app.cards?.[q.world.id] ? 'Been there' : '', go: () => { W.app.pause(false); walkTo(W, q.i); } })) }] : [])],
  before(W, dt) { W.all(() => steer(W, dt)); },
 update(W, dt) { common(W, dt); seen(W); own(W, dt); if (W.snug) snug(W, dt); }, second(W, dt) { own(W, dt); }, use, weather(W, v) { W.sky = v; W.light?.(v.lamp * (W.lampK ?? 1), v.win); W.rainy.value = v.rain; W.models.wakes.value[31] = v.rain; W.models.wakes.value[30] = v.snow; W.skyC?.value.set(...v.win.map(x => x * .5));
    if (W.townLit) W.townLit.visible = v.house > .05; W.sound?.rate?.('roof', v.rain); W.sound?.rate?.('panes', v.rain); },
 sounds(W) { const S = W.sound, [x, y, z] = W.fireAt; S.scene({ room: 'cabin', key: 7, packs: ['shelf'], music: 1 }); S.loop('fire', 'fire', { x, y, z, k: .8, near: 1.6 }); S.loop('roof', 'rain', { k: .30 }); S.loop('panes', 'pane', { x: -4.4, y: 1.5, z: 0, k: .7, near: 2 }); S.rate('roof', W.sky?.rain || 0);
    S.rate('panes', W.sky?.rain || 0); S.loop('clock', 'clockwork', { x: CABINET.x, y: 1.6, z: 2.8, k: .22, near: .9 }); S.song(ROOMTUNE(mood(W, 3))); },
  forget(W) { for (const k of ['last', 'seen']) try { localStorage.removeItem('pw:shelf:' + k); } catch { /* nothing was kept */ } void W; },
  join(W) { W.feet.scheme = 'shelf'; W.feet.o.r = .24; }, leave(W) { W.sat = W.ride = W.sink = W.leaned = W.auto = null; },
  close(W) { const on = W.app.input?.on; if (on) for (const k of ['tap', 'poke']) on[k] = (on[k] || []).filter(f => f !== W.taps); W.app.sinking = false; }
};
export const been = W => W.worlds.filter(w => W.app.cards?.[w.id]).length;
// the camera must not go through the roof
function roofed(S) { const f = S.inside.bind(S); S.inside = (x, y, z, r = 0) => y > top(z) - .10 - r || f(x, y, z, r); }
// ---- what the whole room does in a frame
let HP = null;
// the camera begins close in and draws back as you walk off, unless somebody has set it as they like it
function snug(W, dt) { const s = W.snug, c = W.cam; if (abs(c.zoom - s.k) > 1e-4) { W.snug = null; return; } if (!s.off && !s.told && W.t > 6 && !been(W)) { s.told = true; W.ping = 7; } /* somebody who stands and wonders is shown the nearest model */ if (s.off ||= hypot(W.me.x - s.x, W.me.z - s.z) > .6 || W.shotK > .5) { s.k = c.zoom = min(1, c.zoom + dt * .30); if (s.up) c.side += (.46 - c.side) * min(1, dt * 1.6); if (s.k >= 1 && c.side < .5) { c.side = .46; W.snug = null; } } }
// a cat that no camera can see, and nobody stands next to, is not drawn: there may be many, and each has a coat of fur
const EYE = new THREE.Frustum(), LOOKS = new THREE.Matrix4(), BALL = new THREE.Sphere(new THREE.Vector3(), .95);
function seen(W) {
  const E = W.R.pair?.eyes || [{ camera: W.R.camera }], L = W.catsHere; if (!L?.length) return; for (const c of L) if (c.b) c.gone = !W.allCats && !W.everyone.some(p => hypot(p.x - c.b.x, p.z - c.b.z) < 1.5);
  if (!W.allCats) for (const { camera: c } of E) { EYE.setFromProjectionMatrix(LOOKS.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); for (const q of L) if (q.gone && q.b) { BALL.center.set(q.b.x, q.b.y + .15, q.b.z); if (EYE.intersectsSphere(BALL)) q.gone = false; } }
}
function common(W, dt) {
  const M = W.models, H = W.hot, P = W.everyone, t = W.t; HP ||= [0, 0]; M.update(dt, q => { let w = 0; for (const p of P) w = max(w, 1 - (hypot(p.x - q.at.sx, p.z - q.at.sz) - .45) / 1.15); if (W.first.kept?.sink?.q === q || W.sink?.q === q) w = 1.5; return max(0, min(1.5, w)); });
  // a model that has just woken plays its own few notes, one at a time and not over again at once
  W.chimeT = (W.chimeT || 0) - dt; let top1 = null; for (const q of M.L) if (q.k > .72 && (!top1 || q.k > top1.k)) top1 = q; if (top1 && top1 !== W.rang && W.chimeT <= 0 && !W.sink && !W.boxOn && t > 1.5) { W.rang = top1; W.chimeT = 2.4; chime(W, top1); }
  // the small lights: the fire, and the model before each player
 W.logs = max(0, (W.logs || 0) - dt / 9); const hi = 1 + .9 * min(1, W.logs * 2); W.fireHi.value += (hi - W.fireHi.value) * (1 - exp(-dt * 3)); const fl = (.80 + .13 * sin(t * 9.1) * sin(t * 5.3 + 1) + .10 * sin(t * 23) * sin(t * 3.1)) * W.fireHi.value, [fx, fy, fz] = W.fireAt;
    H.uHotP.value[0].set(fx, fy + .06, fz - .42, 3.4); H.uHotC.value[0].set(fired[0] * fl * .55, fired[1] * fl * .55, fired[2] * fl * .55, 0);
 P.forEach((p, i) => { let b = null, d = 1.5; for (const q of M.L) { const e = hypot(p.x - q.at.sx, p.z - q.at.sz); if (e < d) { d = e; b = q; } } const h = H.uHotP.value[i + 1], c = H.uHotC.value[i + 1]; if (!b) { h.w = 0; return; } const x = sin(b.at.ry), z = cos(b.at.ry), k = .085 * min(1.4, b.k);
    h.set(b.at.x + x * .26, b.at.y + .40, b.at.z + z * .26, 1.9); c.set(b.lamp[0] * k, b.lamp[1] * k, b.lamp[2] * k, 0); }); if (P.length < 2) H.uHotP.value[2].w = 0;
  // the lamps go up and down softly; ten times a second is enough
  const want = W.dim ? .30 : 1; W.lampK ??= 1; if (abs(want - W.lampK) > .004) { W.lampK += (want - W.lampK) * (1 - exp(-dt * 3.2)); W.dimT = (W.dimT || 0) - dt; if (W.dimT <= 0) { W.dimT = .1; W.light(W.sky.lamp * W.lampK, W.sky.win); } if (abs(want - W.lampK) <= .004) W.light(W.sky.lamp * (W.lampK = want), W.sky.win); }
  if (W.key) { W.boxT = W.boxOn ? (W.boxT || 0) + dt : W.boxT || 0; W.key.rotation.x = -W.boxT * (W.boxT < 1.1 ? -9 : 1.2); }
}
// rain and snow outside the two windows, in with the specks of the models
function weather(M) {
  // and the panes themselves
  const g = M.glass; g.set({ l: 'plastic', c: [1, 1, 1], r: -1 }); g.push(ROOM.x0 - .150, ROUND.y, ROUND.z, 0, 0, -PI / 2).lathe([[.001, 0], [ROUND.r - .02, 0]].reverse(), 32, { keep: 1 }).pop(); g.patch([DORMER.x1 - .1, DORMER.y0, ROOM.z1 + .045], [DORMER.x0 - DORMER.x1 + .2, 0, 0], [0, DORMER.y1 - DORMER.y0, 0]);
  for (const [kind, i, size, c] of [['rain', 31, .010, [.35, .45, .65]], ['snow', 30, .018, [.55, .60, .72]]]) for (const [at, box, n] of [[[-6.6, 1.4, .1], [1.7, 2.4, 2.4], 90], [[2.2, 1.6, 4.7], [2.2, 2.2, 1.3], 70]]) M.air.push({ kind, at, box, i: n, n: i, size, c, turn: 0 }); }
// a brass plate on the edge of the shelf before a model, and a small paper one hung under it where there is a second chapter
function sign(W, q) { const r = W.paper.put(378, 54, plate(q.world.title)), a = q.at, [x, z] = [sin(a.ry), cos(a.ry)], g = W.paper.geo, f = SHELF.d - .265 + .006; g.push(a.x + x * f, a.y - .024, a.z + z * f, a.ry); W.paper.hang(r, .30 * min(1, a.s + .1), .043, { kind: 1 }); g.pop(); if (!q.ch) return; const t = W.paper.put(268, 46, tag(q.ch.title, q.ch.state)); g.push(a.x + x * (f + .002), a.y - .066, a.z + z * (f + .002), a.ry, .05); W.paper.hang(t, .205 * min(1, a.s + .1), .035, { bend: .003, n: 2 }); g.pop(); }
// over every bay a card on the wall says what stands there, large enough to be read from the rug
function groups(W) { const P = W.paper, g = P.geo, peg = new Geo(5); peg.set(brass()); for (const b of bays(W.worlds)) { const L = W.models.L.filter(q => b.worlds.includes(q.world)), n = L.filter(q => !q.at.ry).length >= L.length / 2, M = L.filter(q => !q.at.ry === n), m = k => M.reduce((s, q) => s + q.at[k], 0) / M.length, x = n ? m('x') : ROOM.x1 - .012, z = n ? ROOM.z0 + .012 : m('z'), ry = n ? 0 : -PI / 2, y = 1.765, r = P.put(330, 66, over(b.title));
  g.push(x, y, z, ry, 0, sin(x * 3 + z) * .016); P.hang(r, .56, .112, { bend: .008, n: 2 }); g.pop(); for (const s of [-1, 1]) peg.push(x + (n ? s * .245 : 0), y + .040, z + (n ? 0 : s * .245)).sphere(.007, 7, 5).pop(); } W.add(peg, { cast: false }); }
// a world with no model of its own: a plain wooden box, its picture on the front, a lid with a loop of string
function box(w) { return { lamp: [1, .72, .42], notes: [67, 74, 71], day: { sun: [.3, .8, .5], col: [.8, .7, .6], up: [.3, .3, .32], down: [.1, .1, .1] }, build(K) { const g = K.box; g.set(wood([.62, .40, .22], { u: 2 })); g.push(0, .17, 0).box(.46, .34, .30, .010).pop(); g.set(wood([.50, .30, .16], { u: 2 }));
  g.push(0, .352, 0).box(.49, .034, .33, .010).pop(); for (const s of [-1, 1]) g.push(s * .222, .17, .152).box(.026, .335, .01, .003).pop(); for (const y of [.013, .327]) g.push(0, y, .152).box(.42, .026, .01, .003).pop(); g.set(brass()); g.push(0, .33, .163).box(.05, .05, .01, .004).pop();
  g.set({ l: 'fabric', c: [.7, .6, .4], u: 6 }); g.tube([[-.05, .37, 0], [-.03, .43, 0], [.03, .43, 0], [.05, .37, 0]], .005, 5); K.boxed = true; }, front: w }; }
// ---- everything of paper
function papers(W) {
 const P = W.paper, g = P.geo, F = W.files, R = ROOM, peg = new Geo(5); for (const q of W.models.L) if (q.m.front) { const r = P.put(232, 164, front(F.front?.[q.id], q.world)), a = q.at, c = cos(a.ry), s = sin(a.ry); g.push(a.x + s * .154 * a.s, a.y + .170 * a.s, a.z + c * .154 * a.s, a.ry);
    P.hang(r, .40 * a.s, .285 * a.s); g.pop(); }
  // your last nine pictures on a string over the long shelf
 const A = [-3.30, 2.17], B = [3.10, 2.17], sagd = .10, at = u => [A[0] + (B[0] - A[0]) * u, A[1] - sagd * 4 * u * (1 - u), R.z0 + .10]; peg.set({ l: 'fabric', c: [.62, .54, .40], u: 6 }); peg.tube(Array.from({ length: 25 }, (_, i) => at(i / 24)), .003, 4, { keep: 1 }); const n = 9;
    for (let i = 0; i < n; i++) { const u = (i + .75) / (n + .5), [x, y, z] = at(u), t = sin(i * 5.1) * .05, img = F.pics?.[i], r = P.put(214, 158, print(img, i === (n >> 1) - 1 && !F.pics?.length ? 'yours' : '', i)), w = .30, h = .222; g.push(x, y - h / 2 + .012, z + .012, sin(i * 3.3) * .08, .06, t);
    P.hang(r, w, h, { bend: .022, curl: .006, n: 3 }); g.pop(); peg.set(wood([.80, .58, .34], { u: 6 })); for (const e of [-.09, .09]) peg.push(x + e, y + .004 + e * t, z + .016, 0, 0, t).box(.011, .046, .016, .002).pop(); }
  // the calendar by the hatch, the passport on the desk, plans on the walls
  const w = W.day && W.worlds.find(q => q.id === W.day.world), cal = P.put(236, 316, calendar(W.day, w?.title)); g.push(R.x1 - .012, 1.30, 2.10, -PI / 2, 0, .012); P.hang(cal, .29, .388, { bend: .012, n: 3 }); g.pop(); peg.set(brass()).push(R.x1 - .012, 1.50, 2.10).sphere(.010, 8, 6).pop();
 { const r = P.put(150, 210, cover), x = DESK.x - .27, z = DESK.z - .20, y = DESK.y; peg.set({ l: 'card', c: [.90, .84, .68], u: 6 }); peg.push(x, y + .009, z, .22).box(.122, .014, .172, 0).pop(); peg.set({ l: 'fabric', c: [.16, .035, .04], u: 4 }); peg.push(x, y + .002, z, .22).box(.128, .003, .178, 0).pop();
    g.push(x, y + .0175, z, .22 + PI, -PI / 2); P.hang(r, .128, .178); g.pop(); }
 for (const [i, x, y, z, ry, s] of [[0, R.x1 - .01, 2.10, -1.55, -PI / 2, 1.25], [1, R.x1 - .01, 2.16, -.55, -PI / 2, 1.1], [1, R.x0 + .01, 2.60, -.30, PI / 2, .8]]) { const r = i || !W.p0 ? P.put(300, 212, plan(i)) : W.p0; W.p0 = r; g.push(x, y, z, ry, 0, sin(x + z) * .03);
    P.hang(r, .42 * s, .297 * s, { bend: .02, n: 3 }); g.pop(); peg.set(brass()); for (const e of [-1, 1]) peg.push(x, y + .135 * s, z + e * .19 * s).sphere(.007, 7, 5).pop(); }
  // the cabinet: a cup for every medal, a card for every story done, and at the start a slip that says whose it is
 const Q = CABINET, read = F.read || [], cups = [], done = read.filter(r => r.done); for (const r of read) for (const l of r.lines) if (l.medal >= 0) cups.push(l.medal); W.cups = cups.length; W.cards = done.length; cups.sort(); const rows = [1.10, .79, .48], per = 7, m = cups.length > 21 ? .8 : 1;
    cups.slice(0, 42).forEach((k, i) => { const back = i >= 21, j = i % 21, x = Q.x - .36 + (j % per) * .12 + (back ? .06 : 0), y = rows[j / per | 0] + .006; peg.push(x, y, R.z1 - (back ? .10 : .22), i * .7, 0, 0, m); cup(peg, k); peg.pop(); });
    if (!cups.length) { peg.push(Q.x + .12, rows[1] + .006, R.z1 - .20, .5); cup(peg, 3); peg.pop(); const r = P.put(230, 104, slip('Room for', 'your first cup')); g.push(Q.x - .10, rows[1] + .058, R.z1 - .17, PI - .15, -.16); P.hang(r, .20, .09); g.pop(); }
 done.slice(0, 18).forEach((r, i) => { const s = P.put(118, 118, card(r)), door = i % 2 ? 1 : -1, j = i >> 1; g.push(Q.x - door * (Q.w / 4 + .012) - (j % 3 - 1) * .128, .375 - (j / 3 | 0) * .118, R.z1 - Q.d - .0225 - (i % 3) * .0006, PI, 0, sin(i * 7) * .07); P.hang(s, .120, .120); g.pop(); });
    // finished worlds: their cards are pinned to its doors
  W.add(peg, { cast: false }); musicbox(W); void C;
}
function cup(g, k) { const c = [[1.5, .92, .16], [1.15, 1.2, 1.28], [1.15, .52, .22], [.50, .44, .38]][k]; g.set({ l: 'plastic', c, m: k > 2 ? .1 : .34, r: k > 2 ? .2 : -.24, u: 4 });
  g.lathe([[.001, 0], [.026, 0], [.026, .012], [.010, .020], [.007, .042], [.020, .056], [.032, .084], [.034, .112], [.031, .112], [.026, .080], [.001, .062]], 16, { keep: 1 });
  for (const s of [-1, 1]) g.tube(Array.from({ length: 8 }, (_, i) => { const a = -1.3 + i / 7 * 2.7; return [s * (.030 + cos(a) * .017), .088 + sin(a) * .018, 0]; }), .003, 5, { keep: 1 }); }
// the music box: a small chest with an open lid, a comb and a drum, and a key in its side that turns
function musicbox(W) {
 const [x, y, z] = W.boxAt, g = new Geo(6), k = new Geo(7), w = .20, d = .14; g.push(x, y, z, -2.5); g.set(wood([.36, .12, .07], { u: 3, r: -.2 })); for (const [a, b, p, q] of [[0, d / 2, w, .012], [0, -d / 2, w, .012]]) g.push(a, .035, b).box(p, .07, q, .003).pop();
    for (const s of [-1, 1]) g.push(s * w / 2, .035, 0).box(.012, .07, d, .003).pop(); g.push(0, .006, 0).box(w, .012, d, 0).pop(); g.push(0, .07 + d * .44, -d / 2 - .012, 0, -.32).box(w + .01, d, .012, .004).pop(); g.set({ l: 'fabric', c: [.10, .24, .28], u: 5 });
    g.push(0, .07 + d * .44, -d / 2 - .004, 0, -.32).box(w - .02, d - .02, .004, 0).pop(); g.push(0, .020, 0).box(w - .02, .01, d - .02, 0).pop();
 g.set(brass()); g.push(-.01, .042, -.018, 0, 0, PI / 2).push(0, -.055, 0).cyl(.017, .017, .11, 14).pop().pop(); for (let i = 0; i < 11; i++) g.push(-.055 + i * .0092, .056, .018, 0, .1).box(.0066, .002, .05 - i * .0016, 0).pop(); g.push(0, .052, .045).box(.115, .008, .012, .002).pop(); g.pop();
    W.add(g, { cast: false }); k.set(brass()); k.push(.01, 0, 0, 0, 0, -PI / 2).cyl(.004, .004, .03, 7).pop(); for (const s of [-1, 1]) k.push(.045, 0, s * .012, PI / 2).tube(Array.from({ length: 11 }, (_, i) => [cos(i / 10 * PI * 2) * .012, sin(i / 10 * PI * 2) * .010, 0]), .003, 5, { keep: 1 }).pop();
  const h = W.group(), c = cos(-2.5), s = sin(-2.5), a = w / 2 + .006; h.position.set(x + c * a, y + .038, z - s * a); h.rotation.order = 'YXZ'; h.rotation.y = -2.5; const m = W.add(k, { actor: true, cast: false, parent: h }); void m; W.key = h;
}
// the cats you have found lie about, each in a place of its own
function cats(W) { const K = W.files.cat; if (!K?.found) return; W.catsHere = []; const P = ['loaf', 'curl', 'curl', 'sit', 'loaf', 'curl', 'loaf', 'lie', 'sit', 'loaf', 'stretch', 'sit', 'curl', 'curl', 'loaf'];
  const L = K.found(), most = { low: 7, medium: 9 }[W.R.qualityId] || NAPS.length, day = Math.floor(Date.now() / 864e5) % max(1, L.length); (L.length > most ? [...L.slice(day), ...L.slice(0, day)] : L).slice(0, most).forEach((id, i) => { // where there is less room for them they take turns
     const [x, y, z, ry] = NAPS[i]; try { W.catsHere.push(K.makeCat(W, id, { x, y, z, ry, pose: P[i], still: i === 5 })); } catch (e) { console.warn('the cat of ' + id, e); } });
  for (const k in W.clowders) W.clowders[k].near = 4.2; } // further off than this the lighter body does
export default world; void THREE; void outside;
