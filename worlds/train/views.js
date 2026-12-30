// Viewpoints for tools/look.mjs and for the pictures the first screen shows
import * as P from './plan.js';
import { begin } from './climb.js';
import { take } from './tea.js';
import { MailDoor } from './post.js';
// eye and at are places in the straight; s: how far along the line, v: how fast
const calm = W => { W.film = 0; W.shot = null; W.fadeQ = null; W.climb = null; const p = W.pass; p.script = null; p.order = []; p.first = undefined; p.slots.forEach(q => { q.g.visible = false; }); p.slots.clear(); W.tasks.length = 0; if (W.tray) { W.trays[0].G.visible = false; W.tray = null; W.me.hold = ''; } for (const b of W.snowbanks) b.G.visible = false; W.spray.value.x = 0; if (W.mover !== W.feet) W.board(W.feet, true); W.trial?.stop(true); W.R.mOut.uniforms.uFade.value = 1; if (W.skies.now !== 'moon' || W.dawn) { W.skies.go('moon', .1); W.skies.finish(); } W.dawn = 0; p.high = 0; };
const out = o => W => { calm(W); W.outside = true; W.pass.s = o.s ?? 3000; W.pass.slots.forEach(q => { q.g.visible = false; }); W.pass.slots.clear(); W.me.x = 1.2; W.me.z = o.z ?? 40; W.fixed = o.z ?? o.at[2]; W.speed = W.want = o.v ?? 22; const e = o.eye; return { t: .5, fov: 50, ...o, eye: e }; };
const inn = (x, z, ry, y, o = {}) => W => { calm(W); W.jolted = true; W.outside = false; W.fixed = null; if (o.s) { W.pass.s = o.s; } W.speed = W.want = o.v ?? 22; return { play: [x, z, ry, 0, y], t: o.t ?? .5 }; };
// every lost thing back with whoever misses it
const all = W => { for (const it of W.items) if (!it.got) { it.got = true; W.settled(it); } };
// a while later, with somebody at the controls who knows how
const later = (W, s, f) => { for (let i = 0; i < s * 30; i++) { f?.(W); W.step(1 / 30, true); } };
const upHill = (at, o = {}) => W => { calm(W); for (const it of W.items) it.got = true; W.quest.done = true; begin(W); later(W, .7); const C = W.climb; W.pass.s = C.s0 - 113.6 + at; C.v = o.v ?? 11; C.F = .8; C.S = .8; C.at = at; C.said.sky = at > 900 ? 1 : 0; W.pass.high = 60 + 1090 * Math.min(1, at / 1600); W.skies.go(at > 900 ? 'dawn' : 'moon', .1); W.skies.finish(); later(W, .9, w => { C.go = 1; w.speed = C.v = o.v ?? 11; }); if (o.yaw !== undefined) W.cam.yaw = o.yaw; later(W, .1); return { t: 0, ...o }; };
const dawn = f => W => { const r = f(W); W.skies.go('dawn', .1); W.skies.finish(); W.dawn = 1; W.pass.high = 450; return r; }, night = (id, f) => W => { const r = f(W); W.skies.go(id, .1); W.skies.finish(); W.dawn = 0; W.pass.high = 0; return r; };
export default {
  cover: W => { W.skies.go('moon', .1); W.skies.finish(); W.pass.high = 0; return out({ s: 1490, eye: [28.5, -4, 21], at: [-2, 4.5, 65], z: 70, fov: 51 })(W); },
  start: W => { calm(W); W.outside = false; W.fixed = null; return { play: P.START }; },
  side: out({ s: 770, eye: [-26, 4, 60], at: [0, .8, 48], z: 55, fov: 60 }),
  gorge: out({ s: 1490, eye: [60, -9, 16], at: [0, 2, 80], z: 70, fov: 58 }),
  lake: out({ s: 1000, eye: [-34, 5, 116], at: [10, 4, 60], z: 80, fov: 58 }), hole: out({ s: 1306, eye: [8.5, 2.6, 142], at: [0, 3, 112], z: 112, fov: 58, v: 24 }),
  halt: out({ s: 546, eye: [-9, 1.4, 44], at: [-2, .8, 80], z: 60, fov: 62, v: 0 }), farm: out({ s: 2210, eye: [-15, 2.4, 40], at: [-6, 2.6, 90], z: 60, fov: 60 }),
  rear: out({ s: 2170, eye: [2.6, 3.0, -9], at: [0, 1.2, 10], z: 0, fov: 52 }),
  back: inn(.25, .95, Math.PI, 0, { s: 1500 }), pile: W => ({ ...inn(-.62, 81.0, -2.2)(W), t: 1.2, eye: [.15, 1.30, 79.5], at: [-1.15, .78, 80.5], fov: 52 }),
  cards: inn(.3, 6.4, -.5), piano: inn(-.5, 11.2, .9), child: inn(.2, P.compZ(1) + .55, -2.5), baker: inn(.2, P.compZ(2) + .55, -2.5), diner: inn(-.1, 48.2, -.5), cook: inn(.5, 68.4, -.7), guard: inn(-.2, 84.8, .5),
  climb: upHill(760, { v: 12 }), drift: upHill(1185), wave: upHill(1195, { eye: [-9, 1.6, 129], at: [0, .4, 108], fov: 56 }), top: W => { const r = upHill(1660)(W); W.shot = { t: 17, len: 27 }; W.film = 1; later(W, .2); return { t: 0, ...r }; }, crest: W => { const r = upHill(1660)(W); W.shot = { t: 3, len: 27 }; W.film = 1; later(W, .2); return { t: 0 }; },
  trayfront: W => { calm(W); W.jolted = true; W.outside = false; W.fixed = null; W.me.x = .1; W.me.z = 57; W.me.ry = 0; W.me.y = 0; take(W); later(W, .4); return { t: 0, eye: [.5, 1.7, 58.9], at: [.1, 1.05, 57.1], fov: 48 }; }, end: W => { const r = upHill(1660)(W); W.shot = { t: 24, len: 27 }; W.film = 1; later(W, .3); return { t: 0, ...r }; },
  tray: W => { calm(W); W.jolted = true; inn(-.1, 61, Math.PI)(W); W.me.x = -.1; W.me.z = 61; W.me.ry = Math.PI; take(W); later(W, .6); W.me.z = 60; W.cam.snap(W.me); return { t: .1 }; },
  mail: W => { calm(W); W.outside = false; W.fixed = null; W.pass.s = 2200; W.tray = null; W.me.hold = ''; W.trays[0].G.visible = false; W.speed = 16; W.board(new MailDoor(W.me, W), true); later(W, 3.4); return { t: 0 }; },
  given: W => { const r = inn(.35, P.compZ(1) + .75, -2.3)(W); all(W); return r; }, letters: W => { const r = inn(1.25, 24, 0)(W); all(W); return r; }, candles: W => { const r = inn(.2, 48, 0)(W); all(W); return r; }, dance: W => { const r = inn(-.2, 10.2, 0)(W); all(W); return r; }, scope: W => { const r = inn(.4, 2.2, Math.PI * .9)(W); all(W); return r; }, comet: W => { inn(.4, 2.2, Math.PI, 0, { s: 4300 })(W); all(W); W.spots.list.find(q => q.label === 'Look through the telescope').use(); W.cam.yaw = Math.atan2(-W.comet.uAtC.value.x, -W.comet.uAtC.value.z); W.cam.pitch = -Math.asin(W.comet.uAtC.value.y); later(W, .05); W.cam.yaw = Math.atan2(-W.comet.uAtC.value.x, -W.comet.uAtC.value.z); later(W, .05); return { t: 0 }; }, sat: W => { inn(1.0, 4.2, -1.5)(W); W.spots.list.find(q => q.x === 1.32 && q.z === 4).use(); later(W, .3); return { t: 0 }; }, hands: inn(.2, 100.2, .3),
  bore: inn(.1, 7, 0, 0, { s: 1270 }), race: W => { inn(.2, 48, 0)(W); W.trials[0].start(); later(W, 3.6); W.trials[0].n = 7; W.me.x = .1; W.me.z = 48; W.me.ry = 0; W.cam.snap(W.me); later(W, .3); return { t: 0 }; }, first: upHill(655, { v: 10 }), bridge: inn(.3, 60.4, 2.6, 0, { s: 1500 }),
  storm: night('snow', inn(.25, .95, Math.PI, 0, { s: 4000 })), snowed: night('snow', out({ s: 770, eye: [-26, 4, 60], at: [0, .8, 48], z: 55, fov: 60 })),
  morning: dawn(inn(.25, .95, Math.PI, 0, { s: 4000 })), sunroom: dawn(inn(.1, 7, 0, 0, { s: 4000 })),
  lounge: inn(.1, 5, 0), corridor: inn(1.25, 26.6, 0), berth: inn(.2, P.compZ(0) + .4, -Math.PI / 2), dining: inn(.2, 48, 0), kitchen: inn(.4, 67.6, 0), van: inn(0, 79, 0), cab: inn(-.2, 99.95, 0)
};
