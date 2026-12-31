// The page: it opens and closes worlds, keeps the clock, holds the frame rate and remembers settings.
import './fast.js';
import { Renderer } from './gfx/renderer.js';
import { Input, isPad, padChip } from './input/input.js';
import { UI, Hud } from './ui/ui.js';
import { Sound } from './audio/sound.js';
import { World, HERO } from './world.js';
import { threads } from './beside.js';
import { sew } from './gfx/outfit.js';
import { ahead } from './gfx/beast.js';
import { CAT } from './play/cat.js';
import { Darkroom } from './ui/darkroom.js';
import { Passport, memory } from './ui/passport.js';
import { Daily } from './play/day.js';
import { Gauge } from './ui/gauge.js';
import { apply, Captions, FIRST } from './ui/settings.js';
import { CHAPTERS } from '../worlds/shelves.js';
const $ = id => document.getElementById(id), KEY = 'playable-worlds:settings', tick = (ms = 0) => new Promise(r => setTimeout(r, ms));
const WAY = [[0, 0], [.18, .05], [.6, .17], [.75, .34], [.82, .52], [.86, .74], [.9, .93], [1, 1]];
const LEVELS = [1, .87, .76, .66, .56], CARDS = 'playable-worlds:cards', same = (a, b) => !!a && !!b && (a.keys ? !!b.keys : a.pad === b.pad);
// how strong a phone's graphics are, by name: 0 weak, 1 middling, 2 strong. Browsers may keep the name to themselves, and then memory and cores have to do
export function strength(name = '', nav = globalThis.navigator || {}) {
  const n = String(name), a = +(/Adreno[^0-9]*(\d{3})/i.exec(n)?.[1] || 0), g = +(/Mali-G(\d{2,3})/i.exec(n)?.[1] || 0), cores = +(/Mali-G\d+ M[CP]?(\d+)/i.exec(n)?.[1] || 0), mem = nav.deviceMemory || 4, cpu = nav.hardwareConcurrency || 8; let s = 1;
  if (/SwiftShader|llvmpipe|softpipe|Software|Mali-[4T]|PowerVR.*(GE8|SGX|G6|Rogue)|Vivante|Videocore/i.test(n)) s = 0; else if (a) s = a < 616 ? 0 : a >= 660 && a !== 680 ? 2 : 1; else if (g) s = g < 57 && g !== 52 || g === 52 && cores < 4 ? 0 : g >= 78 && g < 100 || g >= 615 ? 2 : 1; else if (/Immortalis|Xclipse|Apple (A1[5-9]|M\d)/i.test(n)) s = 2; else if (/Apple/.test(n)) s = 1;
  if (mem <= 2 || cpu <= 4) s = 0; else if (mem <= 3) s = Math.min(s, 1); return s;
}
export class App {
  constructor(worlds) { this.worlds = worlds; this.set = { ...FIRST }; globalThis.AIHubSettings?.addEventListener?.('change', () => this.sound?.mix()); try { Object.assign(this.set, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { } this.canvas = $('view'); this.world = null; this.level = 0; this.hist = []; this.up = 0; this.state = 'pick'; this.job = 0; this.cards = {}; try { Object.assign(this.cards, JSON.parse(localStorage.getItem(CARDS) || '{}')); } catch { } }
  saved() { try { localStorage.setItem(KEY, JSON.stringify(this.set)); } catch { } }
  applied() { apply(this); }
  // less movement: as somebody has set it here, or else as they have told their phone or computer
  get calm() { return this.set.calm ?? !!matchMedia('(prefers-reduced-motion:reduce)').matches; }
  // which setting to open a world with. On a phone: by what its graphics are called, how much memory it has, and how the last world went
  tier() { const q = this.set.quality, slow = this.set.slow; this.phone = this.handheld(); if (q && q !== 'auto') return q; if (!matchMedia('(pointer:coarse)').matches) return slow ? 'medium' : 'high'; return slow || this.power === 0 ? 'low' : 'medium'; }
  handheld() { return matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 620; }
  // read the name of the graphics card once
  gauge() { let name = ''; try { const g = this.R.renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); name = g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''; } catch { } this.card = name; this.power = strength(name); }
  start(kept) {
    this.input = new Input(this.canvas, this.set); document.documentElement.dataset.device = this.input.device; this.sound = new Sound(this.set); this.words = new Captions(this); { const play = this.sound.play; this.sound.play = function (n, o) { words.hear(n, o); return play.call(this, n, o); }; const words = this.words; } this.day = new Daily(this); this.meter = new Gauge(this); this.ui = new UI(this); this.dark = new Darkroom(this); this.book = new Passport(this); this.gold = !!memory().all; this.applied(); try { this.R = new Renderer(this.canvas, { quality: this.tier(), ...(this.gl || {}) }); this.gauge(); this.R.setQuality(this.tier(), this.phone); this.level = this.set.quality && this.set.quality !== 'auto' ? 0 : Math.min(3, this.set.level ?? (this.phone && this.power < 2 ? 1 : 0)); /* a phone starts a little soft and sharpens when it can: better than a first minute that stutters */ } catch (e) { console.error(e); this.ui.loading(this.worlds[0]); this.ui.wrong('This browser has 3D graphics turned off, so the worlds cannot be drawn here. Another browser, or turning on hardware acceleration, will do it.'); return; }
    this.size(); addEventListener('resize', () => { this.resized = true; }); this.watch(this.canvas);
    const wake = () => this.sound.wake(); for (const n of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(n, wake, { passive: true }); this.input.when('pad', p => { wake(); this.found(p); }).when('second', () => this.notice()).when('join', i => { this.asked = i; }).when('pairlost', who => this.missing(who)).when('padlost', () => { if (this.state === 'photo') this.photo(false); if (this.state === 'play') this.pause(true); }).when('unlocked', () => { if (this.state === 'photo') this.photo(false); else if (this.state === 'play') this.pause(true); }).when('tap', p => { if (this.state === 'photo') this.dark.tap(p); else if (this.state === 'play' && p[1] < 90 && p[0] < innerWidth * .6) { this.world.ping = 6; this.world.goal(); } }); $('goal').addEventListener('click', () => { if (this.world) { this.world.ping = 6; this.world.goal(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.sound.quiet(true); this.keep(); if (this.state === 'play') this.pause(true); } else { this.sound.quiet(false); this.resized = true; } this.last = performance.now(); this.warm = 30; }); addEventListener('pagehide', () => this.keep());
    const hot = globalThis.claude?.hot; hot?.snapshot?.(() => ({ id: this.world?.id, at: this.world && [this.world.me.x, this.world.me.z, this.world.me.ry] })); this.kept = kept || null; const [want, part] = (location.hash.slice(1) || this.kept?.id || '').split('/'); addEventListener('hashchange', () => { const [h, c] = location.hash.slice(1).split('/'); if (h && (h !== this.world?.id || c) && this.worlds.some(w => w.id === h)) this.open(h, false, c); else if (!h && this.world) this.leave(); });
    this.last = performance.now(); requestAnimationFrame(t => this.frame(t)); if (this.worlds.some(w => w.id === want)) return this.open(want, false, part); this.pick(); return Promise.resolve();
  }
  hash(h) { try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch { } }
  // while you read about a world on the first screen, the second thread makes what nearly every world needs, and the clothes you wear in this one (def)
  early(def) { if (this.state !== 'pick' || !threads()) return; if (!this.begun) { this.begun = true; ahead(CAT); for (const q of [3, 4]) sew({}, q); for (const n of ['take', 'done', 'jump', 'land']) this.sound.early(n, 1); } if (def?.hero) sew({ hero: 1, ...HERO, ...def.hero }, 0); }
  // the first screen (ui/first.js). id: the world you come out of
  pick(id) { this.state = 'pick'; this.input.setMenu(true); this.ui.hud(false); this.ui.pick(this.worlds, id); }
  latest() { let b = null; for (const w of this.worlds) { const c = this.cards[w.id]; if (!w.home && c?.at && c.t > (this.cards[b?.id]?.t || 0)) b = w; } return b; }
  // what has been done in a world, in a few numbers for the first screen, and where you stood when you left it
  keep(fresh) {
    const W = this.world; if (!W || this.state === 'load' || this.meter.touring) return; const c = { t: Date.now(), n: 0, of: 0, m: [0, 0, 0] }; try { for (const r of this.ui.todo()) { if (r.look) continue; const s = String(r.state || ''), q = /^(\d+) of (\d+)/.exec(s); c.of++; if (q ? q[1] === q[2] && +q[2] > 0 : s && !/^(No |Not |0)/.test(s)) c.n++; } for (const t of W.trials || []) { const k = t.best ? t.medal(t.best.time) : -1; if (k >= 0) c.m[k]++; } } catch { }
    const m = W.first?.kept.me || W.me; if (!fresh && m && [m.x, m.y, m.z, m.ry].every(Number.isFinite)) { const L = this.cards[W.id]?.at; c.at = W.mover === W.feet && !W.two ? [m.x, m.z, m.ry, m.y].map(v => Math.round(v * 100) / 100) : L || W.def.start.slice(0, 3); } if (fresh) c.n = 0, c.m = [0, 0, 0]; this.cards[W.id] = c; try { localStorage.setItem(CARDS, JSON.stringify(this.cards)); } catch { }
  }
  // the phone may take the graphics card away while you are in another app. A line says so, and a button makes the world again, with you where you were
  watch(c) { c.addEventListener('webglcontextlost', e => { e.preventDefault(); if (this.lost) return; const W = this.world, id = (W || this.now)?.id; this.mid = this.within(); try { this.keep(); } catch { } this.lost = true; this.dark.off(); this.input.setMenu(true); this.ui.hud(false); $('menu').hidden = true; this.ui.mode = null; if (!id) return this.found3(); this.ui.loading(this.worlds.find(w => w.id === id)); this.ui.wrong('Your phone needed its graphics for something else, so the picture is gone. Everything you did is kept.', 'Open it again', () => this.found3(id)); }); }
  async found3(id) {
    const old = this.R, gl = old?.renderer.getContext(), at = this.cards[id]?.at; this.ui.wrong(''); this.ui.progress(0, 'Getting the picture back'); for (let i = 0; i < 20 && gl?.isContextLost(); i++) await new Promise(r => setTimeout(r, 100)); this.solo(); try { this.world?.close(); } catch { } this.world = null;
    // still gone: a new canvas gets a new picture
    if (gl?.isContextLost()) { const c = this.canvas.cloneNode(false); this.canvas.replaceWith(c); this.canvas = c; this.input.onto(c); this.watch(c); }
    try { old?.renderer.dispose(); } catch { } try { this.R = new Renderer(this.canvas, { quality: this.tier(), ...(gl && !gl.isContextLost() ? { context: gl } : {}), ...(this.gl || {}) }); } catch (e) { console.error(e); this.ui.wrong('The picture did not come back. Reload the page to go on. What you found is kept.', 'Reload', () => location.reload()); return; }
    this.R.setQuality(this.tier(), this.phone); this.lost = false; this.trips = 0; this.state = 'none'; this.size(); if (!id) return this.pick(); const part = this.mid; this.mid = undefined; this.kept = at && !part ? { id, at } : null; return this.open(id, false, part);
  }
  // the loading line. It goes by the clock (how long this world took here the last time, or else the last world) and by the steps that are done, of which the first are quick and the last slow
  // (WAY: a step's own number, and how much of the time has mostly gone by then). So it moves evenly, and only when something has been done
  line(id, t0) {
    const S = this.set.took ||= {}, T = S[id] || S.last || (this.phone ? 6000 : 2500), known = !!S[id]; let w = 0; return (step, done) => { const t = performance.now() - t0, x = t / T; if (done) { S[id] = S.last = Math.round(t); this.saved(); return 1; }
      while (w < WAY.length - 2 && step > WAY[w + 1][0]) w++; const [a, p] = WAY[w], [b, q] = WAY[w + 1], g = p + (q - p) * Math.max(0, Math.min(1, (step - a) / (b - a))), c = x < .9 ? x : .9 + .09 * (1 - Math.exp((.9 - x) * 2.5)); return known ? Math.max(c, g - .12) : (g + c) / 2; };
  }
  // go: carry on from where you left it. part: the second chapter, by its name in worlds/shelves.js, and straight into it
  async open(id, go, part) {
    const w = this.worlds.find(q => q.id === id); if (!w || this.state === 'load' && this.now === w) return; if (go && this.cards[id]?.at) this.kept = { id, at: this.cards[id].at }; const job = ++this.job; this.dark.off(); this.book.shut(); this.now = w; this.state = 'load'; this.input.setMenu(true); this.ui.hud(false); this.ui.closePick(); $('menu').hidden = true; this.ui.mode = null; this.ui.theme(w.theme); const ch = part && CHAPTERS[id]?.id === part ? CHAPTERS[id] : null; this.ui.loading(ch ? { ...w, title: ch.title } : w); const both = this.two || this.again, T0 = performance.now(); this.solo(); this.again = both; this.world?.close(); this.world = null; this.hash(id); this.hist.length = 0;
    try { const mod = await w.load(); if (job !== this.job) return; const files = await mod.world.fetch?.(this, f => { if (job === this.job) this.ui.progress(f * .3, 'Fetching the models'); }); if (job !== this.job) return; this.R.setQuality(this.tier(), this.phone); this.size(); await tick(); const W = new World(this, { ...mod.world, ...w, theme: this.ui.themed(w.theme), build: mod.world.build }), g = W.open(); W.files = files; let t = performance.now(), r; const from = files ? .3 : 0, line = this.line(id, t); while (!(r = g.next()).done) { this.ui.progress(from + (1 - from) * line(r.value[0]), r.value[1]); const wait = r.value[2]; if (wait || performance.now() - t > 28) { await tick(wait ? 12 : 0); if (job !== this.job) { W.close(); return; } if (this.lost) return; t = performance.now(); } }
      if (this.kept?.id === id && this.kept.at?.every(Number.isFinite) && W.mover === W.feet) { const [x, z, ry, y] = this.kept.at; W.me.x = x; W.me.z = z; W.me.ry = ry; W.me.y = W.feet.scheme === 'swim' && y !== undefined ? y : W.space.floor(x, z, y === undefined ? 1e4 : y + .6); W.cam.snap(W.me); } this.kept = null; this.world = W; W.step(1 / 60, true); this.R.world = W.state; this.R.render(1 / 60); await tick(); if (job !== this.job) return; this.ui.progress(1); if (!ch) this.ui.loading(null); this.ui.hud(true); this.state = 'play'; this.input.setMenu(false); window.dispatchEvent?.(new Event('52in1:playing')); /* the site it stands on may time how long that took */ this.input.device === 'touch' || this.canvas.focus?.({ preventScroll: true }); this.ui.hints(); if (!this.begin(W, part)) W.def.hello?.(W); if (ch) this.lift(W, ch); this.took = { id, ms: performance.now() - T0 }; line(1, true); this.day.begin(W); if (this.input.device === 'touch' && !this.set.met) this.ui.teach(); this.warm = 45; this.keep(); this.input.pairing = !!W.def.two; if (both && this.again) { this.again = null; if (W.def.two) this.join(both.own[1], both.own[0]); else this.ui.note('This world is for one. Player two can rest their thumbs.'); } this.last = performance.now();
    } catch (e) { this.fault = e; this.state = 'none'; this.now = null; if (navigator.onLine === false) { console.warn(e); return this.ui.wrong(`${w.title} is not on this device yet, and there is no network just now. The worlds you have opened before still work.`, 'Back to the shelf', () => { this.fault = null; this.ui.loading(null); this.pick(id); }); } console.error(e); this.ui.wrong(`${w.title} did not finish opening.`, 'Try again', () => { if ((this.tries = (this.tries || 0) + 1) > 1) location.reload(); else { this.fault = null; this.open(id); } }); }
  }
  // straight into the second chapter. Where that cannot be done, the world simply opens
  begin(W, part) { const c = part && CHAPTERS[W.id]; if (!c || c.id !== part) return false; try { const was = $('say').textContent; if (!c.enter(W)) return false; if (this.world !== W) return true; W.after(.8, () => { if (this.world === W && !(this.ui.sayT > 0) && $('say').textContent === was) this.ui.say(`<b>${c.title}.</b> ${c.line}`, 6); }); return true; } catch (e) { console.warn('the second chapter of ' + W.id, e); return false; } }
  // the second chapter you are in the middle of, by its name. Whatever opens this world again takes you back there, and not to where the first one begins
  within(W = this.world) { const c = W && CHAPTERS[W.id]; try { return c?.on?.(W) ? c.id : undefined; } catch { return undefined; } }
  // a chapter gets itself ready behind the picture (there: is it?), so that nobody sees another place and another goal first. After six seconds it opens whatever happens
  lift(W, ch) { let t = 0; const up = () => { if (this.world === W) this.ui.loading(null); }; if (!ch.there) return up(); W.each(dt => { t += dt; let is = true; try { is = ch.there(W); } catch { /* then it is shown as it is */ } if (!(t > .12 && is) && t < 6) return false; up(); return true; }); }
  leave() { this.dark.off(); const id = this.world?.id; this.keep(); this.again = this.two || this.again; this.solo(); this.world?.close(); this.world = null; this.R.begin({}); /* gives back all it held */ this.hash(''); $('menu').hidden = true; this.pick(id); this.stamped(id); }
  // back from a world whose story is done now: there is a stamp to be put in
  async stamped(id) { const w = this.worlds.find(q => q.id === id); try { if (w && await this.book.fresh(w) && this.state === 'pick' && !this.book.on) this.ui.note(`<b>A new stamp is waiting.</b> It is for ${w.title}, in your passport.`, 7); } catch { /* another time */ } }
  restart() { const id = this.world.id; this.again = this.two; this.solo(); this.world.quest?.reset(); this.world.def.forget?.(this.world); this.keep(true); this.world.close(); this.world = null; this.state = 'none'; this.open(id); }
  // ---- two players. own: { pad: number } or { keys: true }
  devices() { const L = [...(navigator.getGamepads?.() || [])].filter(isPad).map((p, i) => ({ own: { pad: p.index }, name: `Controller ${i + 1}` })); if (!matchMedia('(pointer:coarse)').matches || this.input.device === 'keys') L.push({ own: { keys: true }, name: 'Keyboard and mouse' }); return L; }
  named(own) { return this.devices().find(d => same(d.own, own))?.name || (own?.keys ? 'Keyboard and mouse' : 'No controller'); }
  // whatever player one has in their hands now
  holding() { const I = this.input; if (I.own) return I.own; const p = navigator.getGamepads?.()?.[I.lastPad]; return isPad(p) && I.device !== 'keys' ? { pad: I.lastPad } : I.device === 'touch' ? this.devices()[0]?.own : { keys: true }; }
  join(own, first = this.holding()) {
    const W = this.world, I = this.input; if (!W?.def.two || this.two || !own || !first || same(own, first)) return false; const J = new Input(this.canvas, this.set, I); J.menu = I.menu; I.mate = J; I.take(first); J.take(own); this.two = { own: [first, own], input: J }; const ui = this.two.ui = new Hud(this, J, true); W.welcome(J, ui, () => this.split()); this.size(); this.ui.hud(this.state === 'play'); this.ui.hints(); ui.hints(); this.warm = 40; this.hist.length = 0;
    this.sound.play('done'); ui.say(`<b>Welcome, player two.</b> ${W.def.two === 'free' ? 'Everything here is yours to use as well.' : 'Have a look round. What you find counts for both of you.'} ${J.chip('pause')} opens the menu.`, 6); J.rumble(.4, .6, 200); return true;
  }
  solo() { const T = this.two; if (!T) return; this.lost2 = undefined; this.world?.part(); this.two = null; this.input.mate = null; this.input.take(null); T.ui.box.classList.add('hide'); this.size(); this.warm = 40; this.hist.length = 0; }
  trade() { const T = this.two; T.own.reverse(); this.input.take(T.own[0]); T.input.take(T.own[1]); this.ui.hints(); T.ui.hints(); }
  // side by side on a wide screen, one above the other when that fits better, or as the menu says
  split() { const s = this.set.split; return s === 'side' || s === 'stack' ? s : innerWidth > innerHeight * 1.25 ? 'side' : 'stack'; }
  // a second controller has turned up
  notice() { if (this.state === 'play' && this.world?.def.two && !this.two) this.ui.note(`<b>Second controller found.</b> Press ${padChip(0, this.set.glyphs)} on it to play together.`, 9); }
  found(p) { const T = this.two; if (!T || this.lost2 === undefined || !p || T.own.some((o, i) => i !== this.lost2 && o.pad === p.index)) return; const who = this.lost2; this.lost2 = undefined; T.own[who] = { pad: p.index }; (who ? T.input : this.input).own = T.own[who]; if (!this.input.menu) (who ? T.input : this.input).settle(); this.ui.note(`<b>Player ${who ? 'two' : 'one'} is back.</b>`, 4); if (this.ui.mode === 'menu') this.ui.draw(); }
  missing(who) { this.lost2 = who; if (this.state === 'play') this.pause(true); this.ui.open2(); this.ui.note(`<b>Player ${who ? 'two' : 'one'}'s controller went away.</b> Turn it back on and it carries on where it was.`, 12); }
  pause(on) { if (!this.world || (on ? this.state !== 'play' : this.state !== 'pause')) return; this.state = on ? 'pause' : 'play'; if (on) this.keep(); this.input.setMenu(on); this.ui.hud(!on); if (on) { this.ui.menu('Game'); this.sound.duck = true; } else { this.ui.closeMenu(); this.sound.duck = false; this.canvas.focus?.({ preventScroll: true }); } this.sound.volumes(); }
  // the camera: time stands still and it flies about (ui/darkroom.js). Afterwards you simply play on
  photo(on = true) { if (on) { if (this.state === 'play') this.pause(true); if (this.state !== 'pause') return; this.ui.closeMenu(); this.ui.hud(false); this.state = 'photo'; try { this.dark.enter(); } catch (e) { console.error(e); this.photo(false); } } else if (this.state === 'photo') { this.dark.off(); this.state = 'pause'; this.pause(false); } }
  // is the button for it free here? In some places it does something else
  snappy(I) { const a = I.actions, n = I.device === 'pad' ? ['pad', 12] : ['keys', 'KeyT']; return I.pressed('snap') && !Object.keys(a).some(k => k !== 'snap' && a[k][n[0]]?.includes(n[1])); }
  // open the same world again without losing your place
  reopen() { const W = this.world; if (!W) return; const id = W.id, part = this.within(W); this.again = this.two; this.solo(); this.kept = part ? null : { id, at: [W.me.x, W.me.z, W.me.ry, W.me.y] }; W.close(); this.world = null; this.state = 'none'; $('menu').hidden = true; this.open(id, false, part); }
  requality() { const t = this.tier(); this.level = 0; this.half = false; this.wait = 0; this.hist.length = 0; if (!this.world) { this.R.setQuality(t, this.phone); this.size(); } else if (t !== this.R.qualityId) this.reopen(); }
  size() { const w = innerWidth, h = innerHeight, half = this.two ? this.split() : '', cl = document.documentElement.classList, cap = this.R.quality.cap * (this.phone && this.power === 2 ? 1.35 : 1); this.resized = false; let d = Math.min(globalThis.devicePixelRatio || 1, 2); if (w * h * d * d > cap) d = Math.sqrt(cap / (w * h)); this.R.scale = LEVELS[this.level]; this.R.lite = this.level === LEVELS.length - 1; cl.toggle('two-side', half === 'side'); cl.toggle('two-stack', half === 'stack'); this.R.resize(w, h, d); this.ui?.fit(); if (this.state === 'pick') requestAnimationFrame(() => this.ui.one.see(this.ui.panes[this.ui.pane])); if (this.dark?.on) return this.dark.resized(); if (this.two) return; this.R.camera.aspect = w / h; this.R.camera.updateProjectionMatrix(); }
  frame(now) {
    requestAnimationFrame(t => this.frame(t)); if (document.hidden || this.lost) { this.last = now; return; } if (now - this.last < this.beat() && now >= this.last) return; const raw = Math.max(0, (now - this.last) / 1000), dt = Math.min(.05, raw); this.last = now;
    // one bad frame is skipped and noted. Only when nothing works any more does the page say so
    try { if (this.resized) this.size(); this.advance(dt, raw); this.trips = 0; } catch (e) { if ((this.trips = (this.trips || 0) + 1) < 4) console.error(e); if (this.trips === 90) { this.lost = true; this.ui.loading(this.now || this.worlds[0]); this.ui.wrong('Something went wrong in this world. Reload the page to go on. What you found is kept.'); } }
  }
  advance(dt, raw = dt) {
    const I = this.input, W = this.world; I.update(dt); const J = this.two?.input; J?.update(dt); if (this.asked !== undefined) { if (this.state === 'play') this.join({ pad: this.asked }); this.asked = undefined; } if (this.state === 'pick' || this.state === 'pause') this.ui.steer(); else if (this.state === 'play' && (I.pressed('pause') || J?.pressed('pause'))) { this.sound.play('ok'); this.pause(true); } else if (this.state === 'play' && this.snappy(I)) { this.sound.play('ok'); this.photo(true); }
    this.meter.tick(raw); if (this.world !== W) return; /* the tour of the worlds has gone on to the next */ this.ui.tick(dt); this.words.tick(dt); if (this.book.on) this.book.tick(dt); this.two?.ui.tick(dt); if (!W || this.state === 'load' || this.state === 'none') return; if (this.state === 'photo') return this.dark.frame(dt, raw); W.skies?.update(Math.min(raw, .1)); W.step(this.state === 'pause' ? 0 : dt, this.state === 'play'); this.R.render(this.state === 'pause' ? 0 : dt); if (this.state === 'play') { this.day.tick(dt, W); this.pace(raw); }
  }
  // the shortest time between two frames, in ms. A phone whose screen runs at 120 a second is drawn for at 60, which halves its work and its heat; one that cannot keep that up
  // is drawn for at an even 30, which looks calmer than anything between
  beat() { return this.half ? 26.5 : matchMedia('(pointer:coarse)').matches ? 10.3 : 0; }
  // keep it smooth: draw a little softer when frames take too long, sharper again when there is room. A step that turns out too much is taken back, and the next try waits twice as
  // long, so a hot phone settles instead of going up and down. One long frame (something loading, a message) counts for nothing: the middle of each half second does
  pace(dt) {
    if (this.world?.skies?.busy) { this.acc = this.n = 0; return; } const F = this.times ||= new Float32Array(90); if (this.warm-- > 0) { this.acc = this.n = 0; return; } F[(this.n = this.n || 0) % 90] = dt; this.n++; this.acc = (this.acc || 0) + dt; if (this.acc < .5) return;
    const n = Math.min(90, this.n), S = F.subarray(0, n).sort(), e = n >> 3; let s = 0; for (let i = e; i < n - e; i++) s += S[i]; const fps = (n - 2 * e) / s; this.ui.fps(Math.round(this.n / this.acc)); this.acc = this.n = 0; this.fps = fps; if (this.fixed) return; const H = this.hist; H.push(fps); if (H.length < 4) return; let a = 0; for (const v of H) a += v; a /= H.length; H.shift();
    const goal = this.half ? 30 : 60, last = LEVELS.length - 1, to = l => { this.level = l; this.resized = true; H.length = 0; this.up = 0; this.warm = 12; }; this.held = (this.held || 0) + .5; this.room = a > goal * .94 ? (this.room || 0) + .5 : 0;
    if (a < goal * .74) { // too slow. If the last step was one up, it was one too many
      if (this.tried && this.held < 20) this.wait = Math.min(240, (this.wait || 8) * 3); this.tried = false; this.held = 0;
      if (this.level < last) return to(this.level + 1); if (!this.half && this.phone && this.auto()) { this.half = true; return to(2); }
      // still slow at the softest: open the next world a level lower, and say so once
      if (a < goal * .55 && !this.set.slow && this.auto() && (this.crawl = (this.crawl || 0) + 1) > 4) { this.set.slow = true; this.saved(); this.ui.say('This device is working hard, so the next world will open with a little less detail. The settings can change that.', 7); }
    } else if (this.level > 0 && this.room > (this.wait || 8)) { this.tried = true; this.held = 0; this.room = 0; to(this.level - 1); }
    if (this.held > 25) { this.tried = false; if (this.auto() && this.set.level !== this.level) { this.set.level = this.level; this.saved(); } }
  }
  auto() { return (this.set.quality || 'auto') === 'auto'; }
}
