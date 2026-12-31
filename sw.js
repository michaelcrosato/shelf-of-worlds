// Keeps what was opened, so that the shelf starts and the worlds you know open without a network. It can never hold an old version up for ever:
//   the page's own files always come from the network when there is one, and the kept copy is only for when there is not. Files of three.js carry their version in their address and never change, so those come from the store first
//   a new sw.js takes over at once, and throws away every store of its own that is not of its VERSION. Other people's stores on the same address are left alone
//   copies that nobody has fetched afresh for sixty days go. If this file is ever taken off the server, the browser drops the worker by itself
// engine/keep.js signs it up, and only where the page stands by itself. Raise VERSION when the way things are kept changes; new worlds and new code need nothing.
const VERSION = '1', MINE = 'shelf-of-worlds:', STORE = MINE + VERSION, OLD = 60 * 864e5, scope = self.registration.scope;
// a page that began without a network stays with the kept copies to its end, so that old and new code are never mixed
const alone = new Set(); let silent = 0;

self.addEventListener('install', e => { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith(MINE) && k !== STORE) await caches.delete(k); await self.clients.claim(); await tidy(); })()));

// whose file is it? 'ours', 'fixed' (never changes), 'letters' (the style sheet of the lettering), or '' for whatever is none of our business
function kind(r) {
  if (r.method !== 'GET' || r.headers.has('range')) return ''; const u = new URL(r.url); if (u.origin === self.location.origin) return u.href.startsWith(scope) && !u.pathname.endsWith('/sw.js') ? 'ours' : '';
  if (u.origin === 'https://cdn.jsdelivr.net' && /^\/npm\/three@\d+\.\d+\.\d+\//.test(u.pathname) || u.origin === 'https://fonts.gstatic.com') return 'fixed'; return u.origin === 'https://fonts.googleapis.com' ? 'letters' : '';
}
const good = a => !!a && a.status === 200 && (a.type === 'basic' || a.type === 'cors'), within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('no answer')), ms))]);
const kept = async (r, page) => { const S = await caches.open(STORE); return await S.match(r, { ignoreSearch: !!page, ignoreVary: true }) || page && (await S.match(scope, { ignoreVary: true }) || await S.match(scope + 'index.html', { ignoreVary: true })) || undefined; };
const keep = async (r, a) => { try { await (await caches.open(STORE)).put(typeof r === 'string' ? r : r.url.split('#')[0], a); } catch { /* the device is full: then this one is not kept */ } };

self.addEventListener('fetch', e => { const k = kind(e.request); if (k) e.respondWith(k === 'ours' ? ours(e) : k === 'fixed' ? fixed(e) : letters(e)); });
async function ours(e) {
  const r = e.request, page = r.mode === 'navigate', id = page ? e.resultingClientId : e.clientId; if (!page && (alone.has(id) || Date.now() < silent)) { const a = await kept(r); if (a) return a; }
  try { const net = fetch(page ? new Request(r, { cache: 'no-cache' }) : r); let a; try { a = await within(net, page ? 6000 : 12000); } catch (x) { const b = await kept(r, page); if (b) throw x; a = await net; } silent = 0; if (page) alone.delete(id); if (good(a) && !a.redirected) { const b = a.clone(); e.waitUntil(keep(page ? scope : r, b)); if (page) e.waitUntil(tidy()); } return a; }
  catch (x) { const a = await kept(r, page); if (page && id) alone.add(id); if (a) { silent = Date.now() + 15000; return a; } throw x; }
}
async function fixed(e) { const a = await kept(e.request); if (a) return a; const b = await fetch(e.request); if (good(b)) e.waitUntil(keep(e.request, b.clone())); return b; }
async function letters(e) { const a = await kept(e.request), net = fetch(e.request).then(async b => { if (good(b)) await keep(e.request, b.clone()); return b; }); if (!a) return net; e.waitUntil(net.catch(() => { })); return a; }
// copies of ours that have not come afresh from the network for sixty days
let tidied = 0;
async function tidy() { if (Date.now() - tidied < 36e5) return; tidied = Date.now(); try { const S = await caches.open(STORE); for (const r of await S.keys()) { if (!r.url.startsWith(scope)) continue; const d = Date.parse((await S.match(r))?.headers.get('date') || ''); if (d && Date.now() - d > OLD) await S.delete(r); } } catch { /* another time */ } }

// what the page had fetched before this worker was there is fetched once more, mostly out of the browser's own store
self.addEventListener('message', e => {
  const m = e.data || {}; if (m.keep) e.waitUntil((async () => { const L = [...new Set(m.keep)].filter(u => { try { return kind(new Request(u)); } catch { return false; } }), one = async () => { let u; while ((u = L.shift())) try { if (u.split('#')[0] !== scope && await kept(u)) continue; const a = await fetch(u, { mode: 'cors', credentials: 'same-origin' }); if (good(a)) await keep(u.split('#')[0], a); } catch { /* it comes along another time */ } }; await Promise.all([one(), one(), one(), one()]); e.source?.postMessage?.({ kept: true }); })());
});
