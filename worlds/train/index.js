// Night train: a sleeper crossing snowy mountains under a full moon. You are the night steward on your first run: find out whose things are whose, carry the tea, and drive the last climb.
import { THREE } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { makeLighting, useLighting } from '../../engine/gfx/lightgrid.js';
import { Passing, flakes, plume } from '../../engine/gfx/passing.js';
import * as P from './plan.js';
import { folk, moveFolk, capped, FOLK } from './folk.js';
import { story, moveStory, forgetStory, jolt, free, say, read, write } from './story.js';
import '../../engine/audio/rails.js';
import { tea, carry, dropTray, teaRow } from './tea.js';
import { mail, moveMail, mailRow } from './post.js';
import { climb, driveClimb, film, climbRow } from './climb.js';
import { small, moveSmall, smallRows } from './small.js';
import { NIGHT, MORNING } from './song.js';
import { Sparks } from '../../engine/gfx/weather.js';
import { hide } from '../../engine/play/cat.js';
import { country, skyline } from './country.js';
import { shell, lounge, parts } from './cars.js';
import { sleeper, dining, kitchen, van, tender } from './rooms.js';
import { doors, panes, moveDoors } from './doors.js';
import { outside, tenderShell, cab, works, CHIMNEY, HEAD } from './engine.js';
const { max, min, abs, PI } = Math, ease = (dt, k) => 1 - Math.exp(-dt * k);
// the order in which the country comes: a set way out of the station, then whatever the hills have, never the same twice running
const FIRST = ['halt', 'wood', 'tunnel', 'lake', 'gorge', 'open', 'wood', 'farm', 'cut', 'river', 'open', 'wood2'], AFTER = ['wood', 'open', 'gorge', 'wood2', 'lake', 'river', 'farm', 'cut', 'wood', 'halt', 'tunnel', 'open', 'wood2', 'lake'];

export const world = {
  schemes: ['walk', 'stoke', 'mail', 'rest'], people: 28, bounds: P.BOUNDS, ground: P.kind, start: P.START, env: [0, 1.6, 10],
  surfaces: ['snow', 'rock', 'ice', 'ashlar', 'timber', 'wood', 'oak', 'plastic', 'pile', 'fabric', 'knit', 'card', 'panel', 'brick', 'bark', 'hedge', 'tile', 'rubber'],
  hero: { body: 'coat', legs: 'pants', shoe: 'boot', hair: 'side', hat: '', bag: '', top: [.07, .17, .34], trim: [.95, .70, .28], pants: [.07, .10, .19], accent: [.07, .17, .34], hairc: [.17, .085, .045], glow: [.9, .6, .2], glowPower: 0, skin: [.62, .38, .26] },
  crowd: { light: 'both', cast: false }, walk: { walk: 1.7, run: 3.7, sprint: 5.6 }, camera: { walk: { dist: 2.7, up: 1.50, side: .22, rest: .06, fov: 62, low: -.45, high: .55 } },
  look: R => { const pass = new Passing(R, { joints: P.JOINT, windows: P.WIN, half: P.OUT, at: 546, ahead: R.quality.cap < 1e6 ? 3 : 4, behind: 2 }); pass.sun.set(...P.MOON).normalize(); return { pass, dress: (m, o) => pass.dress(m, o), light: 'both', snow: 1,
    sky: { zen: [.006, .014, .050], hor: [.030, .056, .130], gnd: [.03, .05, .10], glow: [.07, .11, .20], disk: [1.5, 1.46, 1.30], sun: P.MOON, k: [2.6, 9, 5, 9], stars: 1.7, moon: 1.6, ambient: 1.35, clouds: { cover: .32, tall: 1.0, thick: .8, lit: [.24, .30, .44], dark: [.025, .04, .085], seed: 8, drift: .0003 } },
    sunCol: [.30, .44, .84], fill: [.010, .014, .028], wind: [.6, -.4, .2, 0], far: 9500, near: .10, haze: { density: [.00036, .0013, .05, 0], color: [.026, .046, .100], sun: [.03, .045, .08, .55], reach: 420, sky: .15 },
    grade: { exposure: 1.12, contrast: .40, saturation: 1.10, bloomMix: .08, bloomAdd: .07, knee: 1.1, vignette: .7, grain: .014, fringe: .002, lo: [-.002, .001, .014], hi: [.012, .004, -.008] }, ao: .8 }; },
  two: 'free', mine: ['have', 'tray', 'film', 'seat'], guest: { top: [.40, .07, .09], trim: [.95, .70, .28], accent: [.40, .07, .09], hair: 'curly', hat: '' },
  // the hours to choose from in your bunk: the moon, thick snow, and, once you have driven into it, the morning
  skies: {
    moon: { name: 'Full moon', help: 'Clear, cold, and bright enough to read by.', set: { snow: .22, day: 0 } },
    snow: { name: 'Thick snow', help: 'The mountains have gone. Only what the lamps can reach.', set: { snow: 1, day: .06 }, look: { sunCol: [.10, .14, .26], sky: { zen: [.016, .022, .050], hor: [.040, .056, .100], gnd: [.03, .045, .08], glow: [.02, .03, .05], disk: [.10, .11, .13], stars: 0, ambient: 1.7, clouds: { cover: .9, tall: .7, thick: 1.4, lit: [.10, .13, .20], dark: [.03, .04, .075], seed: 4, drift: .0008 } }, haze: { density: [.0042, .010, .05, 0], color: [.045, .062, .110], sun: [.01, .014, .02, .5], sky: .6 } } },
    dawn: { name: 'First light', help: 'You drove into it. It is yours now.', set: { snow: .05, day: 1 }, look: { sunCol: [2.7, 1.15, .52], fill: [.03, .03, .05], sky: { zen: [.045, .110, .400], hor: [.60, .34, .38], gnd: [.26, .22, .34], glow: [1.45, .62, .26], disk: [46, 25, 10], sun: P.DAWN, k: [2.4, 6, 4, 9], stars: .12, moon: 0, diskSize: .9994, ambient: 1.05, clouds: { cover: .34, tall: .8, thick: .8, lit: [2.6, 1.15, .72], dark: [.26, .20, .36], seed: 8, drift: .0003 } }, haze: { density: [.00030, .0011, .035, 0], color: [.20, .15, .27], sun: [.26, .11, .045, .62], sky: .12 }, grade: { exposure: .72, contrast: .48, saturation: 1.12, bloomMix: .09, bloomAdd: .06, knee: 1.4, lo: [.004, -.001, .014], hi: [.012, .004, -.006] } } }
  },
  weather(W, v, dt, S) { const p = W.pass || W.look.pass; p.sun.set(...S.cur.sun).normalize(); W.day = v.day; if (W.flakes) W.flakes.amount.value = v.snow; p.u.uLampC.value.set(3.6, 2.0, .80).multiplyScalar(1 - .6 * v.day); },
  *build(W) {
    const R = W.R, pass = W.pass = W.look.pass; W.speed = W.want = 0; W.outside = false; W.fixed = null; pass.dome(); pass.next = (i, b) => way(W, i, b); yield 'Raising the mountains'; yield* country(W, pass); yield; skyline(W, pass); yield; pass.go(0, 0); pass.aim(P.START[1]); yield 'Coupling the carriages';
    // ---- the train
    const S = W.space, K = P.CARS.map((c, i) => ({ g: new Geo(i + 3), h: new Geo(i + 30), L: [] })), shells = W.shells = []; for (let i = 0; i < 7; i++) { const g = new Geo(i + 60); if (i < 5) shell(g, P.CARS[i], i); else if (i === 5) tenderShell(g); else outside(g); shells.push(W.add(g, { light: 'sun', pass: 'shell', rooms: 1, snow: 1, cast: false, auto: true })); yield; }
    const fit = [lounge, sleeper, dining, kitchen, van, tender, cab]; W.rooms = []; for (let i = 0; i < 7; i++) { fit[i](K[i], S); const G = W.group(), o = { light: 'both', cast: false, auto: true, bump: .6, parent: G }; W.add(K[i].g, { ...o, pass: 'in' }); if (K[i].h.p.length) W.add(K[i].h, { ...o, pass: 'hang' }); W.rooms.push(G); yield i === 2 ? 'Polishing the brass' : undefined; }
    // the walls between carriages, with their doors
    for (const c of P.CARS.slice(0, 5)) for (const z of [c.id === 'lounge' ? 2.6 : c.z0, c.z1]) for (const s of [1, -1]) S.box(s * (P.DOORW / 2 + .75), z, 1.5, .16, { y1: 3 }); for (let i = 1; i < 6; i++) for (const s of [1, -1]) S.box(s * 1.36, P.CARS[i].z0 - .6, 1.0, 1.2, { y1: 3 }); for (const s of [1, -1]) S.box(s * 1.93, 57, .12, 115, { y1: 3 });
    // ---- lamplight, worked out once in a grid that runs the length of the train
    yield 'Lighting the lamps'; const G = { cell: .56, org: [-2.24, .1, -.8], n: [9, 6, 188], bounce: .5, sky: [0, 0, 0], rays: 14 }, sol = []; for (let i = 0; i < 7; i++) { const c = P.CARS[i]; sol.push([-2.2, -.1, c.z0 - .06, 2.2, 3.4, c.z0 + .06], [-2.2, -.1, c.z1 - .06, 2.2, 3.4, c.z1 + .06]); } sol.push([-2.2, -.1, 2.52, 2.2, 3.4, 2.62]); for (let i = 0; i <= 8; i++) { const z = P.COMP.z0 + i * P.COMP.d; sol.push([-2, 0, z - .03, P.COMP.wall, 3, z + .03]); if (i < 8) { const d = P.compZ(i) + .52; sol.push([P.COMP.wall - .04, 0, P.compZ(i) - 1.25, P.COMP.wall + .04, 3, d - .49], [P.COMP.wall - .04, 0, d + .49, P.COMP.wall + .04, 3, P.compZ(i) + 1.25]); } }
    const li = makeLighting({ lights: K.flatMap(k => k.L).map(l => ({ ...l, n: null, t: '' })), solids: sol.map(b => ({ b })), grid: G, reach: 5 }); for (const f of li.build()) { void f; yield; } W.light = useLighting(R, li); W.fin = 0;
    W.works = works(W, W.mat({ light: 'sun', pass: 'shell' })); doors(W); panes(W); W.wheel = 0; W.flakes = flakes(pass, R.quality.cap < 1e6 ? 500 : 900); W.plume = plume(pass, [0, CHIMNEY[1] - .1, CHIMNEY[2]], { life: 6, n: 72 }); pass.u.uHeadK.value.set(HEAD[0], HEAD[1], HEAD[2] + .2, 5); pass.u.uFireK.value.set(0, -1.0, 101.4, 2.2); yield 'Punching the tickets'; W.sparks = new Sparks(R, { count: 90, size: .02, color: [1, .7, .3] }); W.pass.hole = (2 + FIRST.indexOf('tunnel')) * 240 + 34; folk(W); yield; story(W); tea(W); mail(W); yield; climb(W); small(W); hide(W, 'train', [{ x: -1.34, y: P.PILE[1], z: P.PILE[0] + .16, ry: 1.2, pose: 'loaf', tight: true }], { meet: [1.22, 24.4, 0], hear: 26, hint: 'It rides with the luggage, where it is warm and nobody asks for a ticket.' }); W.lively = () => min(1, .25 + (W.mood || 0) * .4 + (W.trials[0].on ? .6 : 0) + (W.climb ? .5 : 0)); return { before: () => aim(W) };
  },
  update(W, dt) {
    const p = W.pass; p.calm = W.app.input.set?.shake === false; W.speed += (W.want - W.speed) * ease(dt, .25); W.wheel += W.speed * dt / .92; p.go(dt, W.speed); W.works.turn(W.wheel); W.flakes.eye.copy(W.R.camera.position); moveDoors(W, dt); show(W); moveFolk(W, dt); moveStory(W, dt); driveClimb(W, dt); moveMail(W, dt); moveSmall(W, dt); carry(W, dt); W.sparks.update(dt); W.drops.update(dt); lamps(W, dt); hear(W); W.mood = max(0, (W.mood || 0) - dt / 30); fades(W, dt); film(W, dt);
  },
  second(W, dt) { carry(W, dt); },
  leave(W) { dropTray(W); if (W.have) { W.have.held = null; W.have = null; } },
  join(W) { capped(W.me); W.ui.say('<b>Two stewards tonight.</b> Everything can be done by either. In the cab, one fires and the other drives.', 6); },
  things: W => [climbRow(W), teaRow(W), mailRow(W), ...smallRows(W)],
  ready(W) { capped(W.me); W.fadeTo = f => { if (W.fadeQ?.f) return; W.fadeQ = { t: 0, f, who: W.who }; }; W.cam.pitch = .04; if (W.jolted) { W.speed = W.want = 21; W.pass.s = W.pass.hole + 300; } },
  hello(W) { const q = W.quest; if (q.done) return W.ui.say('<b>Good evening, steward.</b> All is well on the Nightjar. The cab, the tea and the mail are yours.', 7); if (W.jolted) return W.ui.say(`<b>Back on duty.</b> ${q.left()} lost things are still about.`, 6); W.ui.say('<b>The Nightjar, five past two in the morning.</b> Your first night as steward. The whole train is asleep, or ought to be.', 8); W.after(3, () => { if (W.live) { W.sound.play('steamwhistle'); W.want = 21; } }); W.after(8.2, () => { W.ping = max(W.ping, 9); }); W.after(8.2, () => W.live && !W.jolted && say(W, 'Petra, on the speaking tube', 'Is that the new steward? Welcome aboard. Walk through to the lounge, and say good evening to people. It will be a quiet night.', 8)); },
  forget(W) { forgetStory(W); for (const k of ['tea', 'mail', 'comet']) write(k, null); },
  sounds(W) {
    const S = W.sound; S.scene({ room: 'cabin', key: 2, packs: ['rails', 'toys'], music: 1 }); S.loop('in', 'wheels', { k: 1 }); S.loop('out', 'wheelsout', { k: .9 }); S.loop('tunnel', 'tunnel', { k: .9 }); S.loop('steam', 'steam', { x: 0, z: 108, k: 1, near: 14 }); S.loop('wind', 'wind', { k: .5 }); S.loop('fork', 'forkhum', { x: W.items[3].x, z: W.items[3].z, k: 1, near: 1.6 }); S.loop('snore', 'snore', { x: -1, z: 28.5, k: 1, near: 1.4 }); S.loop('stove', 'fire', { x: 1.3, z: 88.9, k: .5, near: 1.4 }); S.loop('range', 'boil', { x: -1.3, z: 69.3, k: .4, near: 1.6 }); S.loop('plough', 'ploughing', { k: 1 }); S.rate('plough', 0); W.skies.list = (f => () => f().filter(q => q.id !== 'dawn' || W.earned))(W.skies.list.bind(W.skies)); S.loop('talk', 'crowd', { x: -1, z: 8.4, k: .3, near: 2.5 }); W.tune = () => S.song(W.dawn ? MORNING(W) : NIGHT(W)); W.tune(); hear(W);
  },
  via: (W, it) => W.outside ? null : W.paths.to(W.me, it),
  spot: W => W.quest.done && !W.earned ? { x: 0, z: P.CABZ, up: 1.6 } : null,
  close(W) { W.pass.undome(); W.R.mOut.uniforms.uFade.value = 1; for (const f of FOLK) f.p = f.spot = null; /* the list outlives this world, so it may not hold on to it */ }
};
// bend it all for whoever looks. Which part of the train stands still is up to where they are
function aim(W) { W.pass.aim(W.fixed ?? W.me.z); W.flakes.eye.copy(W.R.camera.position); }
// lamps flicker in a jolt, and dip a little going into a tunnel
function lamps(W, dt) { const p = W.pass, d = W.dark || 0, t = W.t, k = d > 0 ? d > 1.6 ? (Math.sin(t * 47) > .2 ? .5 : .02) : .55 + .45 * Math.sin(t * 31) * Math.sin(t * 7) : 1; p.lamp += (k - p.lamp) * ease(dt, d > 0 ? 40 : 6); }
// what you hear of the wheels depends on where you stand and on what the line goes through
const OA = [1, 0];
function hear(W) { const S = W.sound, p = W.pass, m = W.me, v = min(1, W.speed / 24), z = m ? m.z : 30, c = P.carAt(z), C = P.CARS[c], gap = z < 2.6 || z > C.z1 - .2 || z < C.z0 + .2 && c > 0 || z > 90, out = W.outside ? 1 : gap ? .8 : .10 + (W.hatch || 0) * .5 + (W.open || 0) * .45 * (abs(z - (W.openZ || 0)) < 7 ? 1 : 0); p.shadeAt(p.s + z, OA); const hole = 1 - OA[0]; S.rate('in', W.speed > .3 ? (1 - out * .7) * min(1, .3 + v) : 0, v); S.rate('out', W.speed > .3 ? out * min(1, .25 + v) : 0, v); S.rate('tunnel', hole * v * (.55 + .45 * out), v); S.rate('steam', W.speed > .2 ? .35 + .65 * (W.work ?? .4) : .12, W.speed / 24); S.rate('wind', out * (.3 + .7 * v)); S.rate('snore', W.who_?.bruno.p.act === 'asleep' ? 1 : 0); }
// only the room you are in is furnished in the picture, and the next one while you are near its door
function show(W) {
  const out = W.outside, E = W.two ? W.everyone : [W.me]; for (let i = 0; i < 7; i++) { const c = P.CARS[i], near = out ? i === 0 && (W.fixed ?? 99) < 30 || i > 4 && (W.fixed ?? 0) > 90 : E.some(m => m.z > c.z0 - 3.2 && m.z < c.z1 + 3.2); W.rooms[i].visible = near; W.shells[i].visible = out || i === 4 && W.hatch > .02 || !(E.length === 1 && P.carAt(E[0].z) === i && i < 5) || i === 0 && E[0].z < 3.4; }
}
// out like a lamp and up again, with f done in the dark
function fades(W, dt) { const q = W.fadeQ, u = W.R.mOut.uniforms.uFade; if (!q) return; q.t += dt; u.value = q.t < .45 ? 1 - q.t / .45 : min(1, (q.t - .55) / .7); if (q.f && q.t >= .45) { const f = q.f; q.f = null; W.as(q.who, f); } if (q.t > 1.3) { u.value = 1; W.fadeQ = null; } }
function way(W, i, b) { const sc = W.pass.script; if (sc && i >= sc.from - 3) { const q = sc.way[i - sc.from]; if (i < sc.from) return { kind: i % 2 ? 'wood' : 'wood2', flip: 1, rise: 0 }; if (q) return { kind: q[0], flip: 1, rise: q[1] }; } const k = i - 2; let kind = k < 0 ? 'wood' : k < FIRST.length ? FIRST[k] : AFTER[(k * 7 + ((k * k) % 5)) % AFTER.length]; if (kind === b?.kind) kind = kind === 'wood' ? 'open' : 'wood'; return { kind, flip: b ? b.kind === 'tunnel' ? -b.flip : b.flip : FIRST.slice(0, max(0, k)).filter(q => q === 'tunnel').length % 2 ? -1 : 1, rise: 0 }; }
void THREE; void jolt; void free; void read; void write; void PI; void max; void min; void abs; void parts;
