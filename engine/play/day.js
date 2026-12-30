// The card of the day: one small task a day, the same for everybody, worked out from the date where you are and nothing else. A day that is missed is a blank, and nobody counts.
//   today() -> { world, title, words, done, id, kind, date }     day(date) -> the same for any date     marks() -> { '2026-12-30': 'toys:tower', ... }
//   new Daily(app) looks after today's: app.day.go() takes you there, W.tell(what, value) and the shutter are listened to, and app.day.line() is the line in the goal of that world.
// The cards themselves are in cards.js.
import { CARDS, ORDER } from './cards.js';
import { teach } from '../audio/motor.js';
import { LOUD, SIGNAL, KEYED } from '../audio/hands.js';
const KEY = 'pw:days', { floor, hypot, abs, round } = Math;
teach('day', { daily: (S, C) => { const c = C(.24, 9); S.hiss(c, 0, .05, .8, { f: 620, q: .8, a: .001 }); S.tone(c, 128, 0, .12, .9, { to: 78, a: .001 }); [[523.25, .14], [659.25, .24], [783.99, .34], [1046.5, .50], [1318.5, .50]].forEach(([f, t], i) => { S.tone(c, f, t, 1.3 - i * .1, .42 - i * .05, { a: .003 }); S.tone(c, f * 2.76, t, .30, .10, { a: .001 }); }); } }); Object.assign(LOUD, { daily: -18.5 }); SIGNAL.add('daily'); KEYED.daily = 0;

export const stamp = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const number = d => round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), luck = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function shuffled(L, seed) { const R = luck(seed), a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// every fourteen days each world comes once, in an order of its own, and never the same one two days running; in each world every card comes once before any comes again
const round14 = b => { const L = shuffled(ORDER, b * 7919 + 11); if (L[0] === shuffled(ORDER, (b - 1) * 7919 + 11).at(-1)) [L[0], L[1]] = [L[1], L[0]]; return L; };
export const marks = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
const mark = (date, id) => { const M = marks(); M[date] = id; try { localStorage.setItem(KEY, JSON.stringify(M)); } catch { /* done all the same */ } };
export function day(d = new Date()) {
  const n = number(d), b = floor(n / ORDER.length), world = round14(b)[n - b * ORDER.length], L = CARDS.filter(c => c.world === world), k = floor(b / L.length), c = shuffled(L, k * 131 + ORDER.indexOf(world))[b - k * L.length], date = stamp(d);
  return { ...c, date, done: !!marks()[date] };
}
export const today = () => day(new Date());

// is this in the picture? near enough to the middle, not too far off, and with nothing big in front of it
export function framed(W, p, from = 60) {
  const c = W.R.camera, e = c.projectionMatrix.elements, v = c.matrixWorldInverse.elements, x = v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12], y = v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13], z = v[2] * p[0] + v[6] * p[1] + v[10] * p[2] + v[14]; if (z > -.3) return false; const d = hypot(x, y, z); if (d > from || abs(x * e[0] / z) > .86 || abs(y * e[5] / z) > .86) return false;
  const q = c.position, S = W.space, t = W.root && S?.clear ? S.clear(q.x, q.y, q.z, p[0], p[1], p[2], .02) : 1; return t > .55 || (1 - t) * d < 9;
}
export class Daily {
  constructor(app, now = () => new Date()) { this.app = app; this.now = now; this.t = 0; }
  // today's card. The one you set out for stays yours until you have left its world, even past midnight
  get card() { const d = this.now(), s = stamp(d); if (this.seen !== s) { this.seen = s; this.c = day(d); } this.c.done = !!marks()[s]; return this.c; }
  // straight there from the first screen
  go() { const c = this.card; this.came = c.done ? null : c.id; this.app.open(c.world); }
  // a world has opened: is it the one?
  begin(W) { const c = this.card; this.held = !this.off && !this.app.meter?.touring && c.world === W.id && !c.done ? { ...c } : null; const came = this.held && this.came === c.id; this.came = null; if (this.held) W.goal(); if (!came) return; this.t = 0; W.after(1.2, () => { const h = this.held; if (!h) return; const r = this.row(W, h); if (h.kind !== 'run' || !r) W.ui.say(`<b>${c.title}.</b> ${c.words}${r ? ` It is under <b>To do</b> in the menu.` : h.sky && W.skies ? ' The menu has a page for time and weather.' : ''}`, 7); if (h.kind === 'run' && r) r.go(); }); }
  // the line of the To do page that belongs to it
  row(W, c) { if (c.kind === 'run') { const t = (W.trials || []).find(t => t.o.id === c.trial); return t && { go: () => t.start() }; } return c.row ? (W.def.things?.(W) || []).find(r => c.row.test(r.name)) : null; }
  // the line in the goal
  line() { const c = this.held; return c && (this.app.world || this.app.now)?.id === c.world ? c.words : ''; }
  // ---- what the worlds say
  heard(what, v, W) { const c = this.held; if (!c || c.world !== W.id) return; if (c.kind === 'run' ? what === 'run' && v.id === c.trial && (c.clean ? !v.late : v.time <= c.under + 1e-6) : c.kind === 'cat' ? what === 'cat' : c.kind === 'tell' && what === c.what) { const n = c.of && typeof v === 'object' ? v[c.of] : v; if (c.kind !== 'tell' || (c.least === undefined || n >= c.least) && (c.most === undefined || n <= c.most)) this.finish(W); } }
  // the shutter of the camera
  shot(W) { const c = this.held; if (!c || c.kind !== 'photo' || c.world !== W?.id) return; const b = c.of === 'cat' ? W.cat?.b : null, p = b ? [b.x, b.y + .3, b.z] : c.of; if (Array.isArray(p) && framed(W, p, c.from)) this.finish(W, 1); }
  // places: somebody is there, for a moment, and the weather is right
  tick(dt, W) { const c = this.held; if (!c || c.kind !== 'place' || c.world !== W.id || (this.t += dt) < .25) return; this.t = 0; const [x, z, r, y] = c.at, there = (!c.sky || W.skies?.on() === c.sky && !W.skies.busy) && W.everyone.some(m => hypot(m.x - x, m.z - z) < r && (y === undefined || abs(m.y - y) < 5)); this.at = there ? (this.at || 0) + .25 : 0; if (this.at >= 1.5) { this.at = 0; this.finish(W); } }
  finish(W, quiet) {
    const c = this.held; if (!c) return; this.held = null; mark(c.date, c.id); if (this.c?.date === c.date) this.c.done = true; const A = this.app, show = () => { A.sound.play('daily'); W.input.rumble(.5, .3, 90); A.ui.marked?.(c); W.goal(); W.ui.say('<b>That is today\'s card.</b> There is a mark for it in your passport.', 5); }; if (quiet) A.ui.marked?.(c), A.sound.play('daily'), W.goal(); else W.after(c.kind === 'place' ? .1 : 3.4, () => { if (A.world === W) show(); });
  }
}
