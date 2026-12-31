// Putting the shelf on a phone's home screen, and playing without a network. main.js brings this in a moment after the first screen, and never in the packed copy.
// The worker itself is sw.js. It is signed up only where this page stands by itself: not inside another page's frame, and not where the site already has a worker of its own.
const NAME = 'sw.js', wait = ms => new Promise(r => setTimeout(r, ms));
export class Keeper {
  constructor(app, w = globalThis.window) { this.app = app; this.w = w; this.state = ''; this.offer = w.homeScreen || null; w.addEventListener?.('beforeinstallprompt', e => { e.preventDefault(); this.offer = e; }); w.addEventListener?.('appinstalled', () => { this.offer = null; this.there = true; }); }
  get home() { const h = this.w.document.baseURI || this.w.location.href; return new URL('./', h.split(/[?#]/)[0]).href; }
  get on() { return this.app.set.keep !== false; }
  // may there be a worker here at all? '' yes, otherwise why not
  why() { const w = this.w; let top = false; try { top = w.top === w.self; } catch { /* a frame of somebody else's */ } if (!top) return 'frame'; if (w.claude) return 'host'; if (!w.isSecureContext || !w.navigator.serviceWorker) return 'browser'; return /^https?:/.test(w.location.protocol) ? '' : 'file'; }
  async begin(ms = 3000) {
    if (this.why()) return this.state = 'no'; const S = this.w.navigator.serviceWorker, mine = this.home + NAME, of = r => (r.active || r.waiting || r.installing)?.scriptURL?.split('?')[0]; await wait(ms); try {
      const L = await S.getRegistrations(), here = L.filter(r => this.home.startsWith(r.scope)); if (here.some(r => of(r) !== mine)) return this.state = 'theirs'; if (!this.on) { await this.drop(here); return this.state = 'off'; }
      const r = await S.register(mine, { scope: this.home, updateViaCache: 'none' }); r.update?.()?.catch?.(() => { }); await S.ready; this.state = 'on'; this.tell(); this.w.addEventListener('52in1:playing', this.more ||= () => setTimeout(() => this.tell(), 4000)); } catch (e) { console.warn('nothing is kept for later:', e?.message || e); this.state = 'no'; } return this.state;
  }
  // everything this page has loaded so far
  tell() { const S = this.w.navigator.serviceWorker, to = S?.controller; if (this.state !== 'on' || !to) return; const L = (this.w.performance?.getEntriesByType?.('resource') || []).map(e => e.name).filter(u => /^https?:/.test(u)); to.postMessage({ keep: [this.home, ...L] }); }
  async drop(L) { const S = this.w.navigator.serviceWorker, mine = this.home + NAME; for (const r of L || await S.getRegistrations()) if ((r.active || r.waiting || r.installing)?.scriptURL?.split('?')[0] === mine) await r.unregister(); for (const k of await this.w.caches.keys()) if (k.startsWith('shelf-of-worlds:')) await this.w.caches.delete(k); }
  async turn(on) { const A = this.app; A.set.keep = on; A.saved(); try { if (on) await this.begin(0); else { await this.drop(); this.state = 'off'; } } catch { /* it stays as it was */ } if (A.ui.mode === 'menu') A.ui.draw(); }
  // ---- two lines for the settings
  rows() {
    const w = this.w, n = w.navigator, m = q => !!w.matchMedia?.(q)?.matches, app = this.there || m('(display-mode:standalone)') || m('(display-mode:fullscreen)') && !w.document.fullscreenElement || n.standalone, L = [], apple = /iPhone|iPad|iPod/.test(n.userAgent || '') || /Mac/.test(n.platform || '') && n.maxTouchPoints > 1;
    if (!app && !this.why()) { const name = 'Put it on your home screen', good = 'It then opens like any other game, on the whole screen.'; if (this.offer) L.push({ name, help: good, go: async () => { const o = this.offer; this.offer = null; try { await o.prompt(); await o.userChoice; } catch { /* not now */ } if (this.app.ui.mode === 'menu') this.app.ui.draw(); } }); else if (apple) L.push({ name, help: 'In Safari, tap the share button, then Add to Home Screen. ' + good }); else if (m('(pointer:coarse)')) L.push({ name, help: 'In the menu of your browser, choose Add to home screen. ' + good }); }
    if (this.state && this.state !== 'no' && this.state !== 'theirs') L.push({ name: 'Play without the internet', help: 'Worlds you have opened stay on this device, and open on a train or a plane.', value: () => this.on ? 'On' : 'Off', move: () => { this.turn(!this.on); } }); return L;
  }
}
