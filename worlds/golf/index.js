// Little golf: nine holes of miniature golf on a big oak table in the evening, each a handmade model of one of the other worlds, and you a wooden peg who walks beside the ball. The ball is engine/play/roll.js.
import { wrap } from '../../engine/world.js';
import { Dust } from '../../engine/gfx/dust.js';
import { Sparks, motes, steam } from '../../engine/gfx/weather.js';
import { hide } from '../../engine/play/cat.js';
import { PUTTS, DOWN } from './song.js';
import { Streams } from './streams.js';
import { Bulbs, bulbParts } from '../../engine/gfx/bulbs.js';
import { mood } from '../../engine/audio/score.js';
import '../../engine/audio/toys.js';
import './sounds.js';
import { CAT, MAP, BOUNDS, START, HOLES, BOOKS, TABLE } from './plan.js';
import { table, GLOWS } from './table.js';
import { light, shine, SHADE, PANE } from './light.js';
import { carve, putter, Flags, Folk } from './hero.js';
import { Game, story, read, write } from './game.js';
import { Putt, carry, speedOf } from './putt.js';
const { sin, cos, max, min, hypot, exp, PI } = Math;
// ---- other evenings: the lamps, the moon through the window with only the models' own small lights, or a bright morning
const SKIES = {
  evening: { name: 'Lamp light', help: 'Four table lamps and a string of bulbs, as it was when you came.', set: { lamps: 1, small: 1, pane: [1, 1, 1] } },
  moon: { name: 'Moonlight', help: 'The big lamps are out. The moon comes in at the window, and the models have lights of their own.', set: { lamps: 0, small: 1.15, pane: [1.5, 2.2, 3.0] }, look: { sky: { zen: [.030, .048, .098], hor: [.030, .044, .085], gnd: [.016, .018, .030], sun: [-.40, .60, -.69] }, sunCol: [.42, .60, 1.05], fill: [.010, .014, .026], haze: { density: [.0032, .0010, .05, 0], color: [.006, .009, .018], sun: [.06, .09, .17, .5] }, grade: { exposure: 1.42, contrast: .36, saturation: 1.04, lo: [-.002, .002, .016], hi: [-.004, .002, .012] } } },
  morning: { name: 'Sunny morning', help: 'Everybody has gone to bed, and the sun is on the table.', set: { lamps: 0, small: .25, pane: [22, 19, 15] }, look: { sky: { zen: [.30, .36, .46], hor: [.34, .36, .38], gnd: [.20, .16, .12], sun: [-.52, .58, -.63] }, sunCol: [3.3, 2.65, 1.85], fill: [.06, .055, .05], haze: { density: [.0040, .0016, .05, 0], color: [.030, .030, .032], sun: [.30, .25, .18, .55] }, grade: { exposure: .92, contrast: .28, saturation: 1.10, lo: [.004, .003, .002], hi: [.010, .006, -.006] } } }
};
function setLamps(W) { const v = W.lampV; if (!v || !W.lamps) return; W.lampK = v.lamps * 1e3 + v.small; W.lamps(v.lamps, v.small); }

export const world = {
  schemes: ['walk', 'golf'], people: 2, bounds: BOUNDS, ground: () => 'wood', start: START, env: [0, 5, 6], two: 'free', mine: ['g'],
  surfaces: ['oak', 'beech', 'felt', 'plastic', 'fabric', 'card', 'rubber', 'plaster', 'knit'],
  camera: { walk: { dist: 5.4, up: 1.30, side: .30, fov: 54, rest: .20, low: -.40, high: 1.25 } },
  map: { ...MAP, height: () => 0, cell: 1 },
  look: () => ({ light: 'both', sky: { zen: [.030, .040, .062], hor: [.045, .045, .055], gnd: [.045, .032, .022], sun: [-.42, .80, .42], k: [2, 4, 5, 9], ambient: 1.05 }, sunCol: [.62, .43, .26], fill: [.014, .012, .012], wind: [.2, .1, .02, 0], shadow: { near: 22, far: 52, actors: 16, up: 60, size: [1024, 1024, 1024] }, far: 260, clear: 0x060504,
    haze: { density: [.0026, .0008, .05, 0], color: [.012, .011, .010], sun: [.10, .075, .045, .4], reach: 90, sky: 0, lamps: .10 }, focus: [1.0, 26, 60, .8], grade: { exposure: 1.18, contrast: .34, saturation: 1.12, bloomMix: .09, bloomAdd: .06, knee: 0, vignette: .62, grain: .012, fringe: .002, lo: [.004, .002, .008], hi: [.014, .005, -.010] }, ao: .8, dress: shine }),
  skies: SKIES,
  weather(W, v) { SHADE.value = v.lamps; PANE.value.set(...v.pane); const k = v.lamps * 1e3 + v.small; W.lampT = k !== W.lampK ? W.lampT || .01 : 0; W.lampV = v; if (W.lampK === undefined) setLamps(W); if (W.lampsOn) { W.lampsOn.value[0] = v.lamps; W.lampsOn.value[1] = v.small; } },
  *build(W) {
    const S = W.space, G = new Game(W); W.speedOf = speedOf; W.dust = new Dust(W.R, { count: 160 }); W.sparks = new Sparks(W.R, { count: 170, size: .05 }); W.drops = new Sparks(W.R, { count: 60, size: .06, color: [.35, .7, .9], gravity: 7 }); W.puff = (x, y, z, size, life, c, a = .3) => { for (let i = 0; i < 5; i++) W.dust.puff(x, y, z, (Math.random() - .5) * 1.1, .5, (Math.random() - .5) * 1.1, { size, life, grow: 1.8, c, alpha: a, fall: -.2 }); };
    yield 'Clearing the table'; yield* table(W); yield 'Unwrapping the models'; yield* G.build();
    // underfoot: the table, the books, and whatever the ball could roll on
    const f0 = S.floor.bind(S); S.floor = (x, z, y = 1e4, step = .5) => { let h = f0(x, z, y, step); const t = W.roll.under(x, z, y + step); if (t > h) { h = t; const k = W.roll.what?.name; S.under = k === 'felt' ? 'rug' : 'wood'; } return h; };
    yield 'Painting the pegs'; W.flags = new Flags(W, G.boards.flatMap(B => B.goals)); W.folk = new Folk(W, G.boards.flatMap(B => B.folk.map(([x, y, z, ry = 0, s, c]) => { const p = B.P(x, y, z); return [...p, ry + B.ry, s, c]; }))); W.club = () => putter(W); W.me = carve(W, { x: START[0], z: START[1], ry: START[2], y: BOOKS.y });
    const on = W.lampsOn = bulbParts(3); on.value[0] = 1; on.value[1] = 1; const B = new Bulbs(W.R, on, { size: .34 }); GLOWS.forEach((g, i) => B.add(...g, [[1, .66, .30], [1, .50, .26], [1, .78, .46]][i % 3], { part: 0, mode: 0 })); for (const q of G.boards) for (const [x, y, z, c, o] of q.bulbs) B.add(...q.P(x, y, z), c, { part: 1, mode: 0, size: .13, ...o }); B.mesh();
    yield 'Trimming the lamps'; yield* light(W); W.streams = new Streams(W, G.boards); steam(W.R, [[34.5, 3.7, 28.6, 1.5], ...G.boards.flatMap(B => (B.smoke || []).map(q => [...B.P(...q), .5]))]);
    // somebody is asleep on the table, and has been all along
    { const [x, z] = CAT; const it = hide(W, 'golf', [{ x, z, y: .55, ry: .5, pose: 'curl' }], { size: 17, r: 6.6, still: true, hint: 'You have walked past it already. It is not a hill.' }); if (it) it.call = .8; S.post(x, z, 4.5, { y0: 0, y1: 3.0, cam: true }); }
    motes(W.R, { count: 300, size: .012, fall: .03, sway: .4, box: 20, color: [1, .90, .72], alpha: .5, wind: 0 }); return {};
  },
  ready(W) { const G = W.golf, g = W.g = G.mine = G.player(0); g.putt = new Putt(W, W.me); g.card = read('card', []) || []; W.trials = [G.against()]; story(W, G); G.spots(); if (G.quest.done) G.ten?.light(true); },
  hello(W) { const q = W.quest, n = q.got(); W.goal(); W.ui.say(n === 0 ? '<b>Nine small worlds on a table, and a hole in each.</b> Your ball is on the first tee.' + (W.input.device === 'touch' ? '' : ` ${W.input.chip('use')} takes you to it.`) : n < 9 ? `<b>Back at the table.</b> ${9 - n === 1 ? 'One pennant is' : 9 - n + ' pennants are'} still bare wood.` : '<b>The lamps are lit.</b> Play any hole you like, and the tenth is waiting.', 7); },
  join(W) { const G = W.golf, g = W.g = G.guest ||= G.player(1); g.putt ||= new Putt(W, W.me); g.putt.me = W.me; g.card = []; g.state = 'off'; G.stop2(true); W.ui.say('<b>Blue is yours.</b> Step up to any ball stand. The two of you can play at once, and balls knock.', 6); },
  leave(W) { const g = W.g; g.state = 'off'; g.mesh.visible = false; g.ball.live = false; g.putt.line.hide(); g.putt.club.visible = false; W.cam.mind = null; },
  forget(W) { for (const k of ['best', 'ones', 'rounds', 'card', 'ten', 'strokes']) write(k, null); const G = W.golf; G.best = []; G.ones = []; G.rounds = null; W.g.card = []; W.quest.reset(); },
  far: d => max(1, Math.round(d * 5)) + ' cm',
  spot: W => { const B = W.golf.boards[W.golf.due(W.g)], p = B.start; return { x: p[0], y: p[1], z: p[2], up: .8 }; },
  things: W => W.golf.things(), menu: W => W.golf.menu(),
  update(W, dt) { const G = W.golf; if (W.mover === W.feet) W.quest.lead(dt); own(W, dt); G.replay(dt); G.update(dt); if (W.lampT > 0 && (W.lampT -= dt) <= 0) { setLamps(W); W.lampT = 0; } W.streams.update(dt); W.flags.update(dt); W.folk.update(dt); W.dust.update(dt); W.sparks.update(dt); W.drops.update(dt); },
  second(W, dt) { own(W, dt); },
  // away from the ball for a stroll: it stays where it lies
  use(W) { const g = W.g, G = W.golf; if (W.mover === W.feet) { if (g.state === 'aim') { g.putt.path = null; W.board(g.putt); } else G.begin(g, G.due(g)); return; } if (W.mover !== g.putt || g.state === 'roll' || g.state === 'swing' || g.state === 'watch' || W.trial?.on) return; if (g.state === 'in' && g.wait > 0) return; const m = W.me, a = g.putt.a; W.off(m.x - sin(a) * .5, m.z - cos(a) * .5, a); if (g.state === 'in') { g.mesh.visible = false; g.state = 'gone'; } W.sound.play('ok'); },
  step(W, a) { void W; void a; },
  sounds(W) { const S = W.sound; S.scene({ room: 'room', key: 5, packs: ['golf', 'toys'], music: 1 }); S.loop('roll', 'roll', { get x() { return W.first ? (W.golf.mine.ball.x) : 0; }, get z() { return W.golf.mine.ball.z; }, k: .7, near: 5 }); S.rate('roll', 0); const song = PUTTS(mood(W, 7)); S.song(song); W.onTen = on => S.song(on ? DOWN : song, on ? { k: 1.1 } : undefined); },
  close(W) { W.cam.mind = null; for (const k of ['golfcard', 'golfcard2']) document.getElementById?.(k)?.remove(); W.sound.drop('roll'); }
};
// what belongs to one player, every frame
function own(W, dt) { const g = W.g; if (!g?.putt) return; W.golf.step(g, dt); if (W.mover !== g.putt) carry(g.putt.club, W.me); g.putt.club.visible = W.me.visible; }
void wrap; void sin; void cos; void min; void hypot; void exp; void PI; void HOLES; void TABLE;
