// What there is to do: the race against three rivals, slides on the dry lake, five old signs to find, and the dials on the screen.
import { THREE, wrap } from '../../engine/world.js';
import { Car, nudge } from '../../engine/play/car.js';
import { Quest } from '../../engine/play/life.js';
import { Geo } from '../../engine/gfx/geo.js';
import { letters } from '../../engine/kit/build.js';
import { pilot, lineAt } from './line.js';
import * as P from './plan.js';
const { sin, cos, PI, hypot, atan2, max, min, abs, floor, round, random } = Math, { LEN, AT, at, side, onRoad, ds, land, lake, rock } = P;
export const KEEP = { race: 'pw:canyon:race', slide: 'pw:canyon:slide' };
export const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { return null; } };
export const PLACE = ['', 'First', 'Second', 'Third', 'Fourth'];

// ---- the dials: speed, gear, and one line for whatever is going on
export class Dials {
  constructor(box) { // box: the half of the screen it belongs to, when two play
    if (typeof document === 'undefined' || !document.getElementById?.('hud')) return; const hud = box?.append ? box : document.getElementById('hud'), e = this.e = document.createElement('div'), l = this.l = document.createElement('div'); if (hud.id === 'hud') { e.id = 'dials'; l.id = 'dialline'; } else { e.className = 'dials'; l.className = 'dialline'; }
    e.style.cssText = 'left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);color:var(--ink,#fff);font-variant-numeric:tabular-nums;line-height:1;white-space:nowrap;transition:opacity .3s;opacity:0;display:flex;align-items:baseline;gap:8px;padding:6px 14px 7px;border-radius:14px;background:rgba(40,14,8,.42)';
    e.innerHTML = '<b class="dg" style="font-size:clamp(16px,2.2vmin + 6px,26px);min-width:1.1em;color:var(--glow,#ff8a3c)"></b><b class="ds" style="font-size:clamp(28px,4.4vmin + 8px,52px);font-weight:800;min-width:1.75em;text-align:right"></b><span style="font-size:clamp(12px,1.4vmin + 5px,18px);opacity:.85">km/h</span><i class="dr" style="display:block;width:clamp(54px,9vmin,110px);height:7px;border-radius:4px;align-self:center;background:linear-gradient(90deg,var(--glow,#ff8a3c) 0 var(--p,0%),rgba(255,255,255,.25) var(--p,0%))"></i>';
    l.style.cssText = 'left:50%;top:calc(env(safe-area-inset-top,0px) + 14px);transform:translateX(-50%);color:var(--mark,#ffd24a);font-weight:750;font-size:clamp(16px,2.4vmin + 7px,30px);font-variant-numeric:tabular-nums;white-space:nowrap;transition:opacity .3s;opacity:0'; hud.append(e, l); const q = k => e.querySelector(k);
      this.s = q('.ds'); this.g = q('.dg'); this.r = q('.dr'); this.t = 0;
  }
  // upright on a phone the thumbs need the bottom, so the dials move up and the line of words goes under the goal
  show(on) { if (!this.e) return; this.e.style.opacity = this.l.style.opacity = on ? 1 : 0; const port = innerHeight > innerWidth && document.documentElement.dataset?.device === 'touch'; this.e.style.bottom = `calc(env(safe-area-inset-bottom,0px) + ${port ? 268 : 14}px)`;
    this.l.style.top = `calc(env(safe-area-inset-top,0px) + ${port ? 58 : 14}px)`; }
  draw(dt, c, line) { if (!this.e || (this.t -= dt) > 0) return; this.t = .07; const v = String(round(c.speed * 3.6)), g = c.gear ? String(c.gear) : 'R', put = (e, x) => { if (e.textContent !== x) e.textContent = x; }; put(this.s, v); put(this.g, g); put(this.l, line);
    this.r.style.setProperty('--p', round(min(1, c.rev) * 100) + '%'); }
  gone() { this.e?.remove(); this.l?.remove(); }
}

// ---- the race: two laps, four cars, the same physics for all
export class Race {
  constructor(W, opts) { this.W = W; this.on = false; this.laps = 2; this.best = +(store(KEEP.race) || 0); this.rivals = [1, 2, 3].map(i => { const c = new Car({}, W, { ...opts(i) }); c.i = i; c.name = ['', 'Blue', 'Cream', 'Amber'][i]; c.parked = true; return c; }); this.park(); this.wait = 0; this.bits = null; }
  // out of the way, by the tent
  park() { [[-55.5, 170.2, 2.2], [-60.2, 169.2, 2.35], [-64.8, 167.6, 2.5]].forEach(([x, z, ry], i) => { const c = this.rivals[i]; if (!c) return; c.put(x, z, ry); c.parked = true; c.go2 = null; }); }
  start() {
    const W = this.W, me = W.car, two = W.two; for (const p of [W.who, two]) W.as(p, () => { W.trial?.stop?.(); if (W.mover !== W.car) W.board(W.car); }); this.on = true; this.over = false; this.places = new Map(); this.go = false; this.t = 0; this.count = 3.6; this.rank = []; const all = this.all = two ? [...this.rivals, two.kept.car, me] : [this.rivals[0], this.rivals[1], this.rivals[2], me];
      [[-9, -1.9, 1.0, .35, .985], [-15.5, 1.9, .93, .5, .97], [-22, -1.9, .85, .6, .95], [-28.5, 1.9]].forEach(([s, d, skill, wob, base], i) => { if (two && i > 1) { s = -22; d = i > 2 ? 1.9 : -1.9; } /* two players start side by side */ const c = all[i], [x, z, q] = side(LEN + s, d); c.put(x, z, q.ry, q.y + 1); c.prog = s; c.last = LEN + s; c.done = 0; c.parked = false; c.pilot = { skill, wob, base, side: 0, t: i * 17 }; c.oops = 6 + i * 4; });
      this.each(() => { W.cam.snap(W.me, W.car.ry + PI); W.car.fresh = true; W.ui.say('<b>Two laps, four cars.</b> Wait for the flag.', 3.4); }); W.sound.play('rev', { k: .6 }); this.nBeep = 3; }
  // for whoever is in it: one player, or both
  each(f) { const W = this.W; f(); if (W.two) W.as(W.who === W.first ? W.two : W.first, f); }
  get ours() { const W = this.W; return W.two ? [W.first.kept.car && W.who !== W.first ? W.first.kept.car : W.car, W.who === W.two ? W.car : W.two.kept.car] : [W.car]; }
  // one of two gets out: the other goes on
  quit(c) { const L = this.ours.filter(o => o !== c); if (!L.length || !this.go || L.every(o => this.gone?.has(o) || o.done)) return this.stop(); (this.gone ||= new Set()).add(c); c.held = false; }
  stop() { this.gone = null; if (!this.on) return; this.on = false; this.go = false; for (const c of this.all || []) c.held = false; this.park(); }
  get hold() { return this.on && !this.go; }
  place(c) { let n = 1; for (const o of this.all) if (o !== c && (o.done ? !c.done || o.done < c.done : !c.done && o.prog > c.prog)) n++; return n; }
  update(dt) {
    const W = this.W, me = W.car, ours = this.ours; if (this.on) {
      if (!this.go) { this.count -= dt; const n = Math.ceil(this.count);
        if (n !== this.nBeep && n > 0 && n < 4) { this.nBeep = n; W.sound.play('beep', { k: .8 }); this.each(() => { W.ui.say(`<b>${n}</b>`, .9); W.input.rumble(.2, .3, 80); }); } if (this.count <= 0) { this.go = true; W.flagT = 2.6; this.each(() => { W.ui.say('<b>Go!</b>', 1.4); W.input.rumble(.6, .6, 200); }); W.sound.play('beep', { k: 1, f: 1320, len: .5 });
        W.sound.play('cheer', { k: 1, x: me.x, z: me.z }); } }
      else this.t += dt; for (const c of this.all) { if (this.gone?.has(c)) continue; const q = onRoad(c.x, c.z, c.q ||= {});
        if (q) { const d = ds(q.s, c.last); if (abs(d) < 60) { c.prog += d; c.last = q.s; } } if (!c.done && c.prog >= LEN * this.laps) { c.done = this.t; this.rank.push(c); if (ours.includes(c)) this.each(() => { if (W.car === c) this.finish(); }); } } if (W.mover !== me && !this.over && !W.two) { this.stop(); W.ui.say('You left the race. Start it again whenever you like.', 4); return; } }
    for (const c of this.rivals) { if (c.parked) { if (hypot(c.x - W.me.x, c.z - W.me.z) < 60 && !c.still) { c.drive(dt, { steer: 0, go: 0, brake: 0, hand: 1 }); if (c.speed < .05 && (c.sat = (c.sat || 0) + dt) > 2) c.still = true; } continue; } c.still = false; c.sat = 0;
      if (this.on && !this.go) { c.held = true; c.drive(dt, { steer: 0, go: .4 + .3 * sin(W.t * 5 + c.i), brake: 1, hand: 1 }); continue; } c.held = false; this.think(c, dt); }
    const L = this.on ? this.all : [...ours, ...this.rivals]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (!L[i].parked || !L[j].parked) nudge(L[i], L[j], (a, b, v, x, z) => { W.sound.play('bang', { x, z, k: min(1, v / 7) }); W.fx.sparks.burst(x, a.y, z, 6 + v * 2 | 0, 1.1); this.each(() => { if (a === W.car || b === W.car) { W.input.rumble(min(.9, v * .12), .5, 130); W.cam.shake = max(W.cam.shake, min(.7, v * .09)); } }); });
    if (this.on && this.over && (this.wait -= dt) < 0) { this.stop(); }
  }
  // a rival at the wheel: the quick line, small mistakes, room for others, and a little patience
  think(c, dt) {
    const me = this.ours.reduce((a, b) => (b.prog || 0) > (a.prog || 0) ? b : a), o = c.pilot; let sd = 0; for (const b of this.all) { if (b === c) continue; const dx = b.x - c.x, dz = b.z - c.z, f = dx * sin(c.ry) + dz * cos(c.ry), l = dx * -cos(c.ry) + dz * sin(c.ry);
      if (f > -2.5 && f < 15 && abs(l) < 2.6) { const k = (1 - max(0, f) / 15) * (f < 6 || c.v > b.v - .5 ? 1 : .3); sd += (l > 0 ? -1 : 1) * 2.4 * k; } } o.side += (sd - o.side) * min(1, dt * 2.2);
    const gap = c.prog - me.prog; o.pace = o.base * (me.done ? .9 : gap > 0 ? 1 - min(.17, max(0, gap - 18) * .0022) : 1 + min(.05, -gap * .0006)); c.oops -= dt; if (c.oops < 0) { if (c.oops < -1.1) c.oops = 7 + random() * 12; o.pace *= 1.13; } const k = pilot(c, o, dt);
      if (c.done) { k.go = min(k.go, .35); if (c.prog > LEN * this.laps + 60 && c.v > 6) { k.go = 0; k.brake = .5; } } const s0 = c.sl || 0; c.sl = c.speed < 1.5 && !c.done ? s0 + dt : 0; if (c.sl > 1.8) { c.sl = 0; if (hypot(c.x - me.x, c.z - me.z) > 14) c.reset(true); else k.brake = 1; } c.drive(dt, k); }
  finish() { const W = this.W, n = this.rank.length; this.places.set(W.car, n); if (this.ours.every(c => c.done || this.gone?.has(c))) this.over = n; this.wait = 9; W.sound.play(n === 1 ? 'done' : 'ok'); W.sound.play('cheer', { x: W.car.x, z: W.car.z, k: 1 }); confetti(W); W.flagT = 5; W.input.rumble(.7, .7, 350); const old = this.best; W.tell?.('race', n);
    if ((!old || n < old) && !W.who.n) { this.best = n; store(KEEP.race, n); } W.ui.say(`<b>${PLACE[n]} place</b> in ${this.t.toFixed(1)} s. ${n === 1 ? 'Nobody saw which way you went.' : n === 2 ? 'So close you could read the number plate.' : 'They will be buying the pie. Go again?'}${old && n < old ? ' Your best yet.' : ''}`, 8); }
  line() { if (!this.on) return ''; const me = this.W.car; if (!this.go) return ''; const lap = min(this.laps, max(1, floor(max(0, me.prog) / LEN) + 1)); return me.done ? `${PLACE[this.places.get(me)] || ''} of 4` : `${PLACE[this.place(me)]} of 4, lap ${lap} of ${this.laps}`; }
}
export function confetti(W) { const c = W.car, C = [[1.6, .25, .10], [1.6, 1.0, .15], [.15, .9, .8], [1.5, 1.4, 1.2]];
  for (let i = 0; i < 90; i++) { const a = random() * 6.3, r = random() * 7, q = C[i % 4];
  W.fx.dust.puff(c.x + sin(a) * r + sin(c.ry) * 6, c.y + 3 + random() * 4, c.z + cos(a) * r + cos(c.ry) * 6, c.vx * .6 + (random() - .5) * 5, 1 + random() * 3, c.vz * .6 + (random() - .5) * 5, { size: .05 + random() * .05, grow: .01, life: 2.4 + random() * 1.6, fall: 1.6, alpha: 1, c: q, wet: 2 }); } }

// ---- slides on the dry lake: points for every metre gone sideways, more the wider it is
export class Slides {
  constructor(W) { this.W = W; this.now = 0; this.rest = 0; this.best = +(store(KEEP.slide) || 0); this.show = 0; }
  update(dt) { const W = this.W, c = W.car; this.show = max(0, this.show - dt); if (W.mover !== c || W.race.on || W.trial?.on || W.trial?.running) { this.now = 0; return; } const v = c.speed, b = abs(c.beta || 0), on = lake(c.x, c.z) < 3 && c.on > 2;
    if (on && b > .20 && v > 5.5 && c.v > 0) { this.now += v * dt * (b * 2.2 + max(0, b - .5) * 2); this.rest = 1.3; this.w = max(this.w || 0, b); if (floor(this.now / 100) > floor((this.now - v * dt * 2) / 100) && this.now > 99) { W.sound.play('ui'); } } else if (this.now > 0) { this.rest -= dt * (on ? 1 : 2.5);
    if (c.hit > 5) this.rest = 0; if (this.rest <= 0) this.bank(); } }
  bank() { const W = this.W, n = round(this.now), old = this.best; this.now = 0; this.w = 0; if (n < 40) return; W.tell?.('slide', n); this.last = n; this.show = 4;
    if (n > old) { this.best = n; store(KEEP.slide, n); W.sound.play('take'); W.ui.say(`<b>${n} points sideways.</b> ${old ? 'Your best slide yet.' : 'That is the one to beat.'}`, 4); } else W.ui.say(`<b>${n} points sideways.</b> Your best is ${old}.`, 3); }
  line() { return this.now > 12 ? `Sliding: ${round(this.now)}` : this.show > 0 ? `Slide: ${this.last}` : ''; }
}

// ---- five old road signs, each with the name somebody gave the place
export function signs(W) {
  const L = [[78, 74, 'LAKE NEVER', 'the dry lake'], [52, -170, 'TALL LEGS', 'the river under the trestle'], [74, -8, 'THE TWO AUNTS', 'the foot of the twin towers'], [-338, -28, 'TOP OF IT ALL', 'the edge of the mesa'], [-72, -112, 'WET FEET', 'the river bank past the ford']], g = new Geo(6), items = L.map(([x, z, name, where]) => { for (let k = 0; k < 40 && rock(x, z) < 4; k++) { x += 3 * Math.sign(x * -.2 + 5); } const y = land(x, z), q = onRoad(x, z), ry = atan2(-x * .4 - 20 - x, 100 - z); void q; g.push(x, y, z, ry, 0, .05); g.set({ l: 'timber', c: [.66, .52, .40], u: .8 }); for (const s of [-1.1, 1.1]) g.push(s, 1.0, 0).box(.13, 2.6, .13, .015).pop(); g.set({ l: 'timber', c: [.86, .70, .52], u: .7 }); g.push(0, 1.95, .06).box(3.1, .56, .07, .012).pop(); g.push(0, 1.36, .06, 0, 0, -.03).box(2.7, .40, .07, .012).pop(); letters(g, name, 0, 1.95, .11, .30, { l: 'plastic', c: [.62, .08, .04], r: .3 }, { r: .026 }); g.set({ l: 'plastic', c: [.62, .08, .04], r: .3 }); g.push(0, 1.36, .10).box(1.4, .07, .02, 0).pop(); g.push(.72, 1.36, .10, 0, 0, PI / 4).box(.20, .20, .02, 0).pop(); g.pop(); W.space.box(x, z, 2.8, .3, { ry, y1: y + 2.2, cam: false }); return { x, z, y, name, where, up: 2.8 }; });
  W.add(g, { cells: [200, 200] }); W.quest = new Quest(W, { items, words: 'Find five old road signs', after: 'All five signs found. The race starts at mile nine', take: it => { const n = W.quest.left(); W.fx.burst(it.x, it.y + 1.4, it.z, 10, { c: [1.2, .9, .4] }); W.sound.play('take'); W.input.rumble(.35, .6, 130); W.ui.say(`<b>${it.name}.</b> ${n ? (n === 1 ? 'One sign' : n + ' signs') + ' still out there.' : 'That is all five. You know this country now. Somebody with a flag at mile nine is looking for a fourth car.'}`, n ? 5 : 8); W.goal(); if (!n) W.ping = 9; } });
  // on foot the way leads to the car, unless a sign is close by
  { const Q = W.quest, near = Q.nearest.bind(Q), text = Q.text.bind(Q), foot = () => W.mover === W.feet; Q.text = () => foot() && !W.driven && !Q.got() ? 'Get in the orange car' : text(); Q.nearest = p => { const n = near(p); return n && foot() && n.d > 45 ? { it: { x: W.car.x, y: W.car.y, z: W.car.z, up: 1.8 }, d: hypot(W.car.x - p.x, W.car.z - p.z) } : n; }; }
  W.lookForSigns = () => { const m = W.mover === W.car ? W.car : W.me, r = W.mover === W.car ? 8.5 : 4; for (const it of items) if (!it.got && hypot(it.x - m.x, it.z - m.z) < r) W.quest.take(it); };
}
void THREE; void wrap; void cos; void AT; void lineAt; void at;
