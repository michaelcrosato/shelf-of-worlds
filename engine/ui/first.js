// The first screen: one large picture (the stage) with a name, one line and a button, and below it a long shelf on which every world stands as a small print.
// What you are on is on the stage, on every kind of screen. A phone held upright has the shelf in rows, everything else has one long board that slides.
// The first bay, "Today", holds what matters now: where you left off (or where to start), the card of the day, something you have not seen, and the shelf room.
// Moving: left and right along the shelf, up to the buttons and further up to the passport and the settings, down again. A finger or a mouse puts a print on the stage, and the same print again goes in.
import { padChip } from '../input/input.js';
import { reader } from './passport.js';
import { bays, about, chapter, START } from '../../worlds/shelves.js';
const { max, min, abs, floor } = Math, $ = id => document.getElementById(id), KEY = 'pw:first', el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), small = w => w.picture.replace('picture.jpg', 'small.jpg'), save = () => !!globalThis.navigator?.connection?.saveData;
const TICK = '<svg class="tick" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><path d="M14.5 25.5l7 7.5L34 16.5"/></svg>', ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
// how big each print in a bay is, by how many there are: no two bays look alike, and none is a row of equal cards
const SHAPE = [[], ['wide'], ['half', 'half'], ['big', 'little', 'little'], ['big', 'little', 'little', 'wide'], ['big', 'little', 'little', 'half', 'half'], ['big', 'little', 'little', 'little', 'little', 'little']], shape = (n, i) => (SHAPE[n] || SHAPE[6])[i] || 'little';

export class First {
  constructor(ui) { this.ui = ui; this.app = ui.app; this.items = []; this.panes = []; this.at = 0; this.zone = 'shelf'; this.act = 0; this.top = 0; }
  get I() { return this.ui.I; }
  get box() { return $('pick'); }
  get upright() { return innerHeight > innerWidth; }
  get been() { return Object.keys(this.app.cards || {}).filter(id => this.worlds.some(w => w.id === id && !w.home)).length; }
  // ---- what stands here
  // what has been put up since you were last here. Nobody is told that everything is new on their first day
  news() {
    if (this.fresh) return this.fresh; const all = this.worlds.flatMap(w => { const c = chapter(w, reader(w.id)); return c ? [w.id, w.id + '/' + c.id] : [w.id]; }); let K = null; try { K = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* then nothing is new */ }
    this.fresh = new Set(this.been && Array.isArray(K?.known) ? all.filter(i => !K.known.includes(i)) : []); try { localStorage.setItem(KEY, JSON.stringify({ known: [...new Set([...(K?.known || []), ...all])] })); } catch { /* it is worked out again next time */ } return this.fresh;
  }
  // one thing to try next: what is new, then the second chapter of a world you know, then a world you have not been to. Another one each day
  next(last) {
    if (!this.been) return null; const N = this.news(), C = this.app.cards, day = floor(Date.now() / 864e5), L = this.worlds.filter(w => !w.home && w !== last), ch = w => { const c = chapter(w, reader(w.id)); return c && { w, ch: c }; }, of = q => q.length ? q[day % q.length] : null, chapters = L.map(ch).filter(Boolean);
    return of(L.filter(w => N.has(w.id) && !C[w.id]).map(w => ({ w }))) || of(chapters.filter(q => N.has(q.w.id + '/' + q.ch.id) && q.ch.state === 'new')) || (day % 2 && of(chapters.filter(q => C[q.w.id]?.n > 0 && q.ch.state === 'new'))) || of(L.filter(w => !C[w.id]).map(w => ({ w }))) || of(chapters.filter(q => q.ch.state === 'new'));
  }
  open(worlds, id) {
    this.worlds = worlds; this.last = this.app.latest?.() || null; this.news(); const D = this.app.day, home = worlds.find(w => w.home), now = this.last || worlds.find(w => w.id === START) || worlds.find(w => !w.home) || worlds[0], next = this.next(this.last), card = D?.card && worlds.find(w => w.id === D.card.world);
    const today = [{ k: 'go', w: now, size: 'first' }, ...(card ? [{ k: 'day', w: card, size: 'day' }] : []), ...(next ? [{ k: 'next', ...next, size: 'half' }] : []), ...(home ? [{ k: 'home', w: home, size: next ? 'half' : 'wide' }] : [])], B = [{ id: 'today', title: 'Today', items: today }, ...bays(worlds).map(b => ({ ...b, items: b.worlds.map((w, i) => ({ k: 'world', w, size: shape(b.worlds.length, i) })) }))];
    const p = this.box; p.classList.remove('hide'); p.textContent = ''; this.items = []; this.panes = []; this.shown = ''; this.big = null; this.front = 0; this.zone = 'shelf'; this.act = 0;
    // the stage
    const s = this.stage = el('section', 'stage'); this.pics = el('div', 'pics'); this.pics.setAttribute('aria-hidden', 'true'); this.layers = [el('img'), el('img')]; for (const m of this.layers) { m.alt = ''; m.draggable = false; this.pics.append(m); } const head = el('header', 'pickhead'); head.append(el('h1', '', 'A shelf of worlds'), el('div', 'pickfoot')); this.words = el('div', 'words'); this.words.setAttribute('aria-live', 'polite');
    this.acts = el('div', 'acts'); const text = el('div', 'text'); text.append(this.words, this.acts); s.append(this.pics, head, text); s.addEventListener('click', e => { if (e.target.closest?.('button') || this.swept()) return; this.enter(); });
    let from = null; s.addEventListener('pointerdown', e => { from = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; }); s.addEventListener('pointerup', e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; from = null; if (abs(x) > 44 && abs(x) > abs(y) * 1.3) { this.sweepT = performance.now(); this.step(x < 0 ? 1 : -1); } }); s.addEventListener('pointercancel', () => { from = null; });
    // the shelf
    const h = this.shelf = el('div', 'shelf'); h.addEventListener('wheel', e => { if (this.upright || abs(e.deltaX) > abs(e.deltaY)) return; h.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 24 : 1); e.preventDefault(); }, { passive: false });
    for (const b of B) { const y = el('section', 'bay'), r = el('div', 'prints'); y.setAttribute('aria-label', b.title); y.dataset.bay = b.id; for (const it of b.items) { it.bay = b.id; const i = this.items.push(it) - 1, q = it.k === 'day' ? this.dayCard(it) : this.print(it, i); q.addEventListener('click', () => this.touch(i)); this.panes.push(q); r.append(q); } y.append(r, el('div', 'board', `<span>${esc(b.title)}</span>`)); h.append(y); }
    p.append(s, h); const i = id ? this.items.findIndex(q => q.w.id === id && q.k !== 'day' && q.k !== 'next') : 0; this.foot(); this.pick(max(0, i), true); if (this.at) requestAnimationFrame(() => this.see(this.panes[this.at]));
  }
  swept() { return performance.now() - (this.sweepT || -1e4) < 400; }
  // how far a world is: { n, of, k, full, m } or nothing when you have never been there
  had(w) { const c = this.app.cards?.[w.id]; return c ? { n: c.n || 0, of: c.of || 0, k: c.of ? c.n / c.of : 0, full: !!c.of && c.n >= c.of, m: c.m || [0, 0, 0], at: c.at } : null; }
  // one print: the picture, a strip of paper with its name, how far you are, and a second sheet behind it when there is a second chapter
  print(it, i) {
    const w = it.w, A = about(w), c = it.ch || chapter(w, reader(w.id)), H = this.had(w), N = this.news(), b = el('button', `pane print ${it.size}${c && !it.ch ? ' two' : ''}`), T = w.theme || {}, unseen = this.been && !H && !w.home; b.style.setProperty('--pg', T.glow || '#ffb066'); b.style.setProperty('--pd', T.deep || '#20140c'); b.style.setProperty('--x', A.at[0] + '%'); b.style.setProperty('--y', A.at[1] + '%'); b.style.setProperty('--t', ((i * 37 % 11) - 5) * .12 + 'deg');
    const under = it.k === 'go' ? this.last ? 'Where you were' : 'Start here' : it.k === 'next' ? it.ch ? A.name : 'Not seen yet' : it.k === 'home' ? 'All in one room' : c ? c.title : '', tag = N.has(w.id) || c && N.has(w.id + '/' + c.id) ? '<em class="tag">New</em>' : '';
    b.innerHTML = `<span class="pp"><span class="ph"><img alt="" src="${small(w)}" decoding="async" ${i > 5 ? 'loading="lazy"' : ''} draggable="false">${H?.of && !H.full && !it.ch ? `<i class="bar"><i style="width:${Math.round(H.k * 100)}%"></i></i>` : ''}</span><span class="cp">${unseen && it.k !== 'next' ? '<i class="dot"></i>' : ''}<b>${esc(it.ch ? it.ch.title : A.name)}</b>${H?.full && !it.ch ? TICK : ''}${under ? `<small>${esc(under)}</small>` : ''}</span></span>${tag}`;
    b.setAttribute('aria-label', `${it.ch ? it.ch.title + ', ' : ''}${w.title}. ${it.k === 'go' ? under + '. ' : ''}${it.ch ? it.ch.line : A.line}${H?.of ? ` ${H.n} of ${H.of} done.` : unseen ? ' Not seen yet.' : ''}${c && !it.ch ? ` Second chapter: ${c.title}.` : ''}`); return b;
  }
  // ---- the card of the day: a leaf from a calendar, and what to do
  dayCard(it) { const b = this.day = el('button', `pane print daycard ${it.size}`); b.id = 'daycard'; this.dayOld = ''; this.dayDraw(); return b; }
  dayDraw() {
    const D = this.app.day, b = this.day; if (!D || !b) return; const c = D.card, w = this.app.worlds.find(q => q.id === c.world), now = c.date + c.done; b.hidden = !w; if (!w || now === this.dayOld) return; this.dayOld = now; const it = this.items.find(q => q.k === 'day'); if (it) it.w = w; const [y, m, d] = c.date.split('-').map(Number); let mon = ''; try { mon = new Date(y, m - 1, d).toLocaleDateString('en', { month: 'short' }); } catch { mon = ''; }
    b.style.setProperty('--dg', w.theme.glow); b.style.setProperty('--dd', w.theme.deep); b.classList.toggle('done', c.done); b.setAttribute('aria-label', `The card of the day. ${w.title}. ${c.title}. ${c.words}${c.done ? ' Done.' : ''}`);
    b.innerHTML = `<span class="pp"><span class="leaf"><i>${mon}</i><b>${d}</b></span><span class="dt"><small>${c.done ? 'Done today' : 'Today: ' + esc(about(w).name)}</small><strong>${esc(c.title)}</strong><span>${esc(c.words)}</span></span>${c.done ? `<span class="dk">${TICK}</span>` : ''}</span>`; if (this.items[this.at]?.k === 'day') this.draw();
  }
  takeCard() { this.ui.sound('ok'); this.app.day.go(); }
  // ---- choosing. quiet: no sound, and nothing slides
  pick(i, quiet) {
    const n = this.items.length; if (!n) return; i = max(0, min(n - 1, i)); if (this.at !== i && !quiet) this.ui.sound('ui'); this.at = i; this.panes.forEach((b, k) => { b.classList.toggle('on', k === i); if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); this.act = 0; const w = this.items[i].w; this.ui.theme(w.theme); this.draw(); this.paint(w); if (!quiet) this.see(this.panes[i]); this.ahead(w);
  }
  step(d) { if (this.at + d < 0 || this.at + d >= this.items.length) return; this.zone = 'shelf'; this.pick(this.at + d); }
  // a finger or a click on a print
  touch(i) { if (this.app.state !== 'pick') return; const same = this.at === i; this.zone = 'shelf'; if (same) return this.enter(); this.pick(i); }
  // the words and the buttons on the stage
  draw() {
    const it = this.items[this.at], w = it.w, A = about(w), H = this.had(w), D = this.app.day?.card, c = it.k === 'day' || it.ch ? null : chapter(w, reader(w.id)), N = this.news(), on = w === this.last && !!H?.at, day = it.k === 'day', k = []; this.second = c;
    k.push(day ? `${D.done ? 'Done today' : 'Card of the day'}, ${esc(A.name)}` : it.ch ? `${esc(A.name)}, second chapter` : on ? 'Where you left off' : it.k === 'go' ? 'Start here' : N.has(w.id) ? 'New on the shelf' : this.been && !H && !w.home ? 'Not seen yet' : ''); if (H?.of && !day && !it.ch && !w.home) k.push(H.full ? 'Everything done' : `${H.n} of ${H.of} done`); if (A.two && !H && !day && !it.ch) k.push('Best with two');
    const m = H && !day && !it.ch ? ['gold', 'silver', 'bronze'].map((q, i) => `<i class="${q}" role="img" aria-label="${q}"></i>`.repeat(min(3, H.m[i] || 0))).join('') : '', title = day ? D.title : it.ch ? it.ch.title : w.title, line = day ? D.words : it.ch ? it.ch.line : A.line, html = `<div class="kick">${k.filter(Boolean).map(t => `<span>${t}</span>`).join('')}${m}</div><h2>${esc(title)}</h2><p>${esc(line)}</p>`; if (this.words.innerHTML !== html) this.words.innerHTML = html;
    const pad = this.I.device === 'pad', keys = this.I.device === 'keys', chip = (p, q) => pad ? padChip(p, this.I.set.glyphs) : keys ? `<kbd>${q}</kbd>` : '', main = day ? D.done ? 'Go there' : 'Do it now' : it.ch ? it.ch.state === 'begun' ? 'Go on' : 'Begin' : on ? 'Go on' : it.k === 'go' ? 'Start' : 'Go in', L = [['go', `${chip(0, 'Enter')}<b>${main}</b>`, () => this.enter()], ...(c ? [['ch ' + c.state, `${chip(3, 'C')}${c.state === 'new' ? '<i class="dot"></i>' : ''}<b>${esc(c.title)}</b>${c.state === 'done' ? TICK : ''}`, () => this.chapter()]] : [])];
    if (this.acts.children.length !== L.length) { this.acts.textContent = ''; for (const _ of L) { void _; this.acts.append(el('button')); } } L.forEach(([cls, h, f], i) => { const b = this.acts.children[i], at = this.zone === 'acts' && this.act === i; b.className = cls + (at ? ' at' : ''); if (b.innerHTML !== h) b.innerHTML = h; b.onclick = f; if (cls !== 'go') b.setAttribute('aria-label', `Second chapter: ${c.title}. ${c.line}`); }); this.mark();
  }
  // which of the three has the light: the shelf, the buttons on the stage, or the two at the top
  mark() { this.box.dataset.zone = this.zone; [...this.acts.children].forEach((b, i) => b.classList.toggle('at', this.zone === 'acts' && this.act === i)); this.box.querySelectorAll('.pickfoot button').forEach((b, i) => b.classList.toggle('at', this.zone === 'top' && this.top === i)); }
  // the passport and the settings
  foot() {
    const f = this.box.querySelector('.pickfoot'); if (!f) return; const d = this.I.device, g = this.I.set.glyphs, chip = (p, q) => d === 'pad' ? padChip(p, g) : d === 'keys' ? `<kbd>${q}</kbd>` : ''; f.textContent = ''; for (const [html, go] of [[`${chip(2, 'X')}<span>Passport</span>`, () => this.passport()], [`${chip(9, 'Esc')}<span>Settings</span>`, () => this.ui.menu('Settings')]]) { const b = el('button', '', html); b.onclick = go; f.append(b); } this.dayDraw(); if (this.items.length) this.draw();
  }
  passport() { this.ui.passport('pick'); }
  // ---- the picture on the stage: the small one at once, the large one when you stay. The one before stays until the next is there, so nothing blinks
  paint(w) { const job = this.shown = w.id; this.lay(small(w), w, job); clearTimeout(this.bigT); if (!save()) this.bigT = setTimeout(() => { if (this.shown === job && this.app.state === 'pick') this.lay(w.picture, w, job); }, 320); }
  lay(src, w, job) {
    if (this.big === src) return; const m = this.layers[1 - this.front], A = about(w), go = () => { if (this.shown !== job || !m.isConnected) return; this.layers[this.front].classList.remove('on'); m.classList.add('on'); this.front = 1 - this.front; this.big = src; }; m.style.objectPosition = `${A.at[0]}% ${A.at[1]}%`; m.src = src; if (!m.decode) return go(); m.decode().then(go, () => { if (src === small(w)) go(); });
  }
  // the code of a world comes over while you look at its picture
  ahead(w) { clearTimeout(this.sendT); if (save() || (this.sent ||= new Set()).has(w.id)) return; this.sendT = setTimeout(() => { if (this.app.state !== 'pick') return; this.sent.add(w.id); w.load?.().then?.(m => this.app.early?.(m?.world)).catch?.(() => { this.sent.delete(w.id); }); }, 700); }
  // slide just far enough that what you are on has something on both sides of it
  see(b) {
    const S = this.shelf; /* none yet where the page goes straight into a world */ if (!S) return; const r = b?.getBoundingClientRect?.(), q = S.getBoundingClientRect?.(); if (!r?.width || !q?.width || !S.scrollTo) return; const behavior = this.app.calm ? 'auto' : 'smooth'; if (this.upright) { const m = min(q.height * .22, (q.height - r.height) / 2), y = r.top < q.top + m ? r.top - q.top - m : r.bottom > q.bottom - m ? r.bottom - q.bottom + m : 0; if (abs(y) > 2) S.scrollTo({ top: S.scrollTop + y, behavior }); return; }
    const m = min(q.width * .24, (q.width - r.width) / 2), x = r.left < q.left + m ? r.left - q.left - m : r.right > q.right - m ? r.right - q.right + m : 0; if (abs(x) > 2) S.scrollTo({ left: S.scrollLeft + x, behavior });
  }
  // ---- going in
  enter() { if (this.app.state !== 'pick') return; const it = this.items[this.at]; if (it.k === 'day') return this.takeCard(); this.ui.sound('ok'); if (it.ch) return void this.app.open(it.w.id, false, it.ch.id); this.app.open(it.w.id, it.w === this.last); }
  chapter() { const c = this.second; if (!c || this.app.state !== 'pick') return; this.ui.sound('ok'); this.app.open(c.world, false, c.id); }
  // the print beside this one, as they lie on the page. In one long row that is simply the next
  beside(x, y) {
    const n = this.items.length, i = this.at; if (!this.upright) return y ? -1 : i + x < n ? i + x : -1; const L = this.panes.map(b => b.getBoundingClientRect?.() || {}), a = L[i]; if (!a.width) return x || y ? i + (x || y) < n ? i + (x || y) : -1 : -1; let best = -1, bd = 1e9; const cx = r => (r.left + r.right) / 2, cy = r => (r.top + r.bottom) / 2;
    L.forEach((r, k) => { if (k === i || !r.width) return; const along = x > 0 ? r.left - a.right : x < 0 ? a.left - r.right : y > 0 ? r.top - a.bottom : a.top - r.bottom; if (along < -9) return; const over = x ? max(0, r.top - a.bottom, a.top - r.bottom) : max(0, r.left - a.right, a.left - r.right); if (x && over > -1 && over !== 0) return; const d = max(0, along) + over * 2 + (x ? abs(cy(r) - cy(a)) : abs(cx(r) - cx(a))) * .3; if (d < bd) { bd = d; best = k; } });
    if (best >= 0 || !x) return best; // the end of a row: on to the beginning of the one below, or back to the end of the one above
    const o = L.map((r, k) => [r, k]).filter(([r]) => r.width && (x > 0 ? r.top >= a.bottom - 9 : r.bottom <= a.top + 9)); if (!o.length) return -1; const edge = x > 0 ? min(...o.map(([r]) => r.top)) : max(...o.map(([r]) => r.bottom)); return o.filter(([r]) => abs((x > 0 ? r.top : r.bottom) - edge) < 24).sort((p, q) => x * (p[0].left - q[0].left))[0][1];
  }
  move(x, y) {
    const say = () => this.ui.sound('ui'); if (this.zone === 'top') { if (x) { const t = max(0, min(1, this.top + x)); if (t !== this.top) say(); this.top = t; } else if (y > 0) { this.zone = 'acts'; say(); } return this.mark(); }
    if (this.zone === 'acts') { if (x) { const t = max(0, min(this.acts.children.length - 1, this.act + x)); if (t !== this.act) say(); this.act = t; } else if (y < 0) { this.zone = 'top'; say(); } else { this.zone = 'shelf'; this.act = 0; say(); this.see(this.panes[this.at]); } return this.mark(); }
    const k = this.beside(x, y); if (k >= 0) return this.pick(k); if (y < 0) { this.zone = 'acts'; this.act = 0; say(); this.mark(); }
  }
  // from bay to bay
  hop(d) { const b = this.items[this.at].bay, L = [...new Set(this.items.map(q => q.bay))], i = L.indexOf(b), first = this.items.findIndex(q => q.bay === b), to = d < 0 && this.at > first ? i : i + d; if (to < 0 || to >= L.length) return; this.zone = 'shelf'; this.pick(this.items.findIndex(q => q.bay === L[to])); this.mark(); }
  // controller and keys, once a frame
  steer(I) {
    if ((this.n = (this.n || 0) + 1) % 60 === 0) this.dayDraw(); /* midnight may come while you choose */ const n = I.nav; if (n.x || n.y) this.move(n.x, n.x ? 0 : n.y); if (I.pressed('alt')) return this.passport(); if (I.pressed('more')) return this.chapter(); if (I.pressed('tabL')) return this.hop(-1); if (I.pressed('tabR')) return this.hop(1);
    if (I.pressed('ok')) { if (this.zone === 'top') return this.top ? this.ui.menu('Settings') : this.passport(); return this.zone === 'acts' && this.act ? this.chapter() : this.enter(); } if (I.device === 'keys' && I.pressed('back') || I.pad && I.padBtn[9] > .5 && !(I.padWas[9] > .5)) { this.ui.sound('ok'); this.ui.menu('Settings'); }
  }
}
