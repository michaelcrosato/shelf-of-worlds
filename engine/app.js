// The page: it opens and closes worlds, keeps the clock, holds the frame rate and remembers settings.
import { Renderer } from './gfx/renderer.js';
import { Input } from './input/input.js';
import { UI } from './ui/ui.js';
import { Sound } from './audio/sound.js';
import { World } from './world.js';
const $ = id => document.getElementById(id), KEY = 'playable-worlds:settings', tick = () => new Promise(r => setTimeout(r, 0));
const LEVELS = [1, .87, .76, .66, .56];
export class App {
  constructor(worlds) { this.worlds = worlds; this.set = { mouse: 'hold', glyphs: 'ps', quality: 'auto' }; try { Object.assign(this.set, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { } this.canvas = $('view'); this.world = null; this.level = 0; this.hist = []; this.up = 0; this.state = 'pick'; this.job = 0; }
  saved() { try { localStorage.setItem(KEY, JSON.stringify(this.set)); } catch { } }
  applied() { const r = document.documentElement; r.classList.toggle('big', this.set.text === 'big'); r.classList.toggle('lefty', !!this.set.lefty); document.querySelector('.pad')?.style.setProperty('--s', this.set.touchSize || 1); }
  tier() { const q = this.set.quality, slow = this.set.slow; if (q && q !== 'auto') return q; return matchMedia('(pointer:coarse)').matches ? slow ? 'low' : 'medium' : slow ? 'medium' : 'high'; }
  start(kept) {
    this.input = new Input(this.canvas, this.set); document.documentElement.dataset.device = this.input.device; this.sound = new Sound(this.set); this.ui = new UI(this); this.applied(); try { this.R = new Renderer(this.canvas, { quality: this.tier(), ...(this.gl || {}) }); } catch (e) { console.error(e); this.ui.loading(this.worlds[0]); this.ui.wrong('This browser has 3D graphics turned off, so the worlds cannot be drawn here. Another browser, or turning on hardware acceleration, will do it.'); return; }
    this.size(); addEventListener('resize', () => this.size()); this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.ui.loading(this.now || this.worlds[0]); this.ui.wrong('This device ran out of graphics memory. Reload the page to start again; a lower Detail setting helps.'); });
    const wake = () => this.sound.wake(); for (const n of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(n, wake, { passive: true }); this.input.when('pad', () => wake()).when('padlost', () => { if (this.state === 'play') this.pause(true); }).when('unlocked', () => { if (this.state === 'play') this.pause(true); }).when('tap', p => { if (this.state === 'photo') this.photo(false); else if (this.state === 'play' && p[1] < 90 && p[0] < innerWidth * .6) { this.world.ping = 6; this.world.goal(); } }); $('goal').addEventListener('click', () => { if (this.world) { this.world.ping = 6; this.world.goal(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.sound.quiet(true); if (this.state === 'play') this.pause(true); } else this.sound.quiet(false); this.last = performance.now(); });
    const hot = globalThis.claude?.hot; hot?.snapshot?.(() => ({ id: this.world?.id, at: this.world && [this.world.me.x, this.world.me.z, this.world.me.ry] })); this.kept = kept || null; const want = location.hash.slice(1) || this.kept?.id; addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== this.world?.id && this.worlds.some(w => w.id === h)) this.open(h); else if (!h && this.world) this.leave(); });
    this.last = performance.now(); requestAnimationFrame(t => this.frame(t)); if (this.worlds.some(w => w.id === want)) return this.open(want); this.pick(); return Promise.resolve();
  }
  hash(h) { try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch { } }
  pick(id) { this.state = 'pick'; this.input.setMenu(true); this.ui.hud(false); this.ui.pick(this.worlds, Math.max(0, this.worlds.findIndex(w => w.id === id))); }
  async open(id) {
    const w = this.worlds.find(q => q.id === id); if (!w || this.state === 'load' && this.now === w) return; const job = ++this.job; this.now = w; this.state = 'load'; this.input.setMenu(true); this.ui.hud(false); this.ui.closePick(); $('menu').hidden = true; this.ui.mode = null; this.ui.theme(w.theme); this.ui.loading(w); this.world?.close(); this.world = null; this.hash(id); this.hist.length = 0;
    try { const mod = await w.load(); if (job !== this.job) return; const files = await mod.world.fetch?.(this, f => { if (job === this.job) this.ui.progress(f * .3, 'Fetching the models'); }); if (job !== this.job) return; this.R.setQuality(this.tier()); this.size(); await tick(); const W = new World(this, { ...mod.world, ...w, build: mod.world.build }), g = W.open(); W.files = files; let t = performance.now(), r; const from = files ? .3 : 0; while (!(r = g.next()).done) { this.ui.progress(from + (1 - from) * r.value[0], r.value[1]); if (performance.now() - t > 40) { await tick(); if (job !== this.job) { W.close(); return; } t = performance.now(); } }
      if (this.kept?.id === id && this.kept.at?.every(Number.isFinite) && W.mover === W.feet) { [W.me.x, W.me.z, W.me.ry] = this.kept.at; W.me.y = W.space.floor(W.me.x, W.me.z); W.cam.snap(W.me); } this.kept = null; this.world = W; W.step(1 / 60, true); this.R.world = W.state; this.R.render(1 / 60); await tick(); if (job !== this.job) return; this.ui.progress(1); this.ui.loading(null); this.ui.hud(true); this.state = 'play'; this.input.setMenu(false); this.input.device === 'touch' || this.canvas.focus?.({ preventScroll: true }); this.ui.hints(); W.def.hello?.(W); this.warm = 45; this.last = performance.now();
    } catch (e) { console.error(e); this.fault = e; this.ui.wrong(`${w.title} did not finish opening. Reload the page to try again.`); }
  }
  leave() { const id = this.world?.id; this.world?.close(); this.world = null; this.hash(''); $('menu').hidden = true; this.pick(id); }
  restart() { const id = this.world.id; this.world.quest?.reset(); this.world.def.forget?.(this.world); this.world.close(); this.world = null; this.state = 'none'; this.open(id); }
  pause(on) { if (!this.world || (on ? this.state !== 'play' : this.state !== 'pause')) return; this.state = on ? 'pause' : 'play'; this.input.setMenu(on); this.ui.hud(!on); if (on) { this.ui.menu('Game'); this.sound.duck = true; } else { this.ui.closeMenu(); this.sound.duck = false; this.canvas.focus?.({ preventScroll: true }); } this.sound.volumes(); }
  photo(on) { this.state = on ? 'photo' : 'pause'; if (on) { this.ui.closeMenu(); this.ui.hud(false); this.input.setMenu(false); this.input.touch.show(false); } else { this.input.setMenu(true); this.ui.menu('Game'); } }
  // open the same world again without losing your place
  reopen() { const W = this.world; if (!W) return; const id = W.id; this.kept = { id, at: [W.me.x, W.me.z, W.me.ry] }; W.close(); this.world = null; this.state = 'none'; $('menu').hidden = true; this.open(id); }
  requality() { const t = this.tier(); this.level = 0; this.hist.length = 0; if (!this.world) this.R.setQuality(t); else if (t !== this.R.qualityId) this.reopen(); }
  size() { const w = innerWidth, h = innerHeight, cap = this.R.quality.cap; let d = Math.min(globalThis.devicePixelRatio || 1, 2); if (w * h * d * d > cap) d = Math.sqrt(cap / (w * h)); this.R.scale = LEVELS[this.level]; this.R.lite = this.level === LEVELS.length - 1; this.R.resize(w, h, d); this.R.camera.aspect = w / h; this.R.camera.updateProjectionMatrix(); }
  frame(now) {
    requestAnimationFrame(t => this.frame(t)); if (document.hidden || this.lost) { this.last = now; return; } const raw = Math.max(0, (now - this.last) / 1000), dt = Math.min(.05, raw); this.last = now;
    // one bad frame is skipped and noted. Only when nothing works any more does the page say so
    try { this.advance(dt, raw); this.trips = 0; } catch (e) { if ((this.trips = (this.trips || 0) + 1) < 4) console.error(e); if (this.trips === 90) { this.lost = true; this.ui.loading(this.now || this.worlds[0]); this.ui.wrong('Something went wrong in this world. Reload the page to go on. What you found is kept.'); } }
  }
  advance(dt, raw = dt) {
    const I = this.input, W = this.world; I.update(dt); if (this.state === 'pick' || this.state === 'pause') this.ui.steer(); else if (this.state === 'play' && I.pressed('pause')) { this.sound.play('ok'); this.pause(true); } else if (this.state === 'photo') { if (I.pressed('pause') || I.pressed('use') || I.pressed('jump')) this.photo(false); else { W.cam.update(dt, { ...W.F, speed: 0 }, I.look, I.zoom + (I.move.y || 0) * dt * 8, 0); I.zoom = 0; } }
    this.ui.tick(dt); if (!W || this.state === 'load' || this.state === 'none') return; W.step(this.state === 'pause' ? 0 : dt, this.state === 'play'); this.R.render(this.state === 'pause' ? 0 : dt); if (this.state === 'play') this.pace(raw);
  }
  // keep it smooth: draw a little softer when frames take too long, sharper again when there is room
  pace(dt) { this.acc = (this.acc || 0) + dt; this.n = (this.n || 0) + 1; if (this.warm-- > 0) { this.acc = this.n = 0; return; } if (this.acc < .5) return; const fps = Math.round(this.n / this.acc); this.acc = this.n = 0; this.fps = fps; this.ui.fps(fps); if (this.fixed) return; const H = this.hist; H.push(fps); if (H.length < 4) return; const a = H.reduce((s, v) => s + v) / H.length; if (a < 42 && this.level < LEVELS.length - 1) { this.level++; this.size(); H.length = 0; this.up = 0; } else if (a > 56 && this.level > 0 && ++this.up > 4) { this.level--; this.size(); H.length = 0; this.up = -8; } else H.shift();
    // still slow at the softest: open the next world a level lower, and say so once
    if (a < 30 && this.level === LEVELS.length - 1 && !this.set.slow && (this.set.quality || 'auto') === 'auto' && (this.crawl = (this.crawl || 0) + 1) > 4) { this.set.slow = true; this.saved(); this.ui.say('This device is working hard, so the next world will open with a little less detail. The menu\'s Picture page can change that.', 7); }
  }
}
