// Taking a picture, as the player sees it: nothing on the screen while you aim, a sheet of choices when you ask for it, and then the picture, large, to keep.
// The camera and what it does to the light are in engine/play/snap.js. The app hands over whole frames while its state is 'photo'.
import { Snap, GRADES, FRAMES, SOFTS, frame } from '../play/snap.js';
import { album, handing, blobOf as blobFrom } from './album.js';
const $ = id => document.getElementById(id), el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }, put = (id, tag = 'div', cls = '') => { let e = $(id); if (!e) { e = el(tag, cls); e.id = id; e.hidden = true; document.body.append(e); } return e; };
const today = () => { try { return new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; } }, touch = I => I.device === 'touch';
const HAND = [['photo', 'Take it'], ['set', 'Light, colour, frame'], ['near', 'Closer'], ['wide', 'Wider'], ['up', 'Up'], ['down', 'Down'], ['left', 'Tilt'], ['focus', 'Sharp here'], ['next', 'Other light'], ['leave', 'Stop']];

export class Darkroom {
  constructor(app) { this.app = app; this.snap = new Snap(app); this.mode = ''; this.view = new Shot(app); }
  get on() { return this.snap.on; }
  enter() {
    const A = this.app, I = A.input; this.was = [I.name, I.def]; this.snap.enter(); if (A.world.crowd) A.world.crowd.solid = true; /* nobody thins out for a photographer */ this.name = A.world.def.title || A.world.def.name || ''; I.setMenu(false); I.scheme('snap'); I.touch.show(true); this.mode = 'aim'; this.edge(); document.documentElement.classList.add('aiming');
    // the first few times a list of the buttons, until you begin
    const n = A.set.snaps || 0; if (!touch(I) && n < 3) { A.set.snaps = n + 1; A.saved(); this.keys(7); }
  }
  // put everything back as it was, from wherever it had got to
  off() {
    if (!this.on) return; const I = this.app.input; this.mode = ''; this.keys(0); for (const id of ['dark', 'framed', 'ring']) if ($(id)) $(id).hidden = true; this.view.shut(); document.documentElement.classList.remove('aiming'); this.snap.leave(); if (this.app.world?.crowd) this.app.world.crowd.solid = false; I.touch.show(false); I.scheme(...this.was); this.app.warm = 40;
  }
  // ---- a frame
  frame(dt, raw) {
    const A = this.app, I = A.input, S = this.snap; if (this.mode === 'look') { this.view.steer(I); return; } if (this.mode === 'sheet') { this.steer(I); if (this.mode !== 'sheet') return; if (I.pad) { I.look.y *= 1; S.yaw -= I.look.x * S.fov / 58; S.pitch = Math.max(-1.45, Math.min(1.45, S.pitch - I.look.y * S.fov / 58)); } } else if (this.aim(dt, I)) return;
    A.world.skies?.update(Math.min(raw, .1)); S.step(dt); S.draw(S.look.time ? dt * .14 : 0); if (this.ringT > 0 && (this.ringT -= dt) <= 0) $('ring').hidden = true; if (this.keysT > 0) { this.keysT -= dt; if (this.keysT < 4 && (I.steering || I.look.x || I.look.y)) this.keysT = Math.min(this.keysT, .8); if (this.keysT <= 0) this.keys(0); }
  }
  // true when the frame ends here
  aim(dt, I) {
    const S = this.snap, L = S.look; if (I.pressed('leave') || I.pressed('pause')) { this.app.sound.play('back'); this.app.photo(false); return true; } if (I.pressed('set')) { this.app.sound.play('ok'); this.sheet(true); return false; }
    if (I.pressed('focus')) this.focusAt(innerWidth / 2, innerHeight / 2); if (I.pressed('next')) { L.grade = (L.grade + 1) % GRADES.length; this.app.sound.play('ui'); } if (I.pressed('prev')) { L.grade = (L.grade + GRADES.length - 1) % GRADES.length; this.app.sound.play('ui'); }
    if (I.pressed('photo')) { this.shoot(); return true; } S.fly(dt, I); return false;
  }
  // a tap on the picture says what should be sharp
  tap(p) { if (this.mode === 'aim') this.focusAt(p[0], p[1]); }
  focusAt(x, y) { const S = this.snap, d = S.point(x / innerWidth, y / innerHeight); if (!d) return; if (!S.look.soft) S.look.soft = 1; const r = put('ring'); r.hidden = false; r.classList.remove('go'); void r.offsetWidth; r.classList.add('go'); r.style.transform = `translate(${x}px,${y}px)`; this.ringT = 1.1; this.app.sound.play('ui'); }
  shoot() {
    const A = this.app, I = A.input; A.sound.play('click'); I.rumble(.2, .7, 70); const r = this.snap.shoot({ title: this.name, day: today() }); if (!r) { A.ui.note('That picture did not come out. Try again in a moment.', 4); return; } A.day?.shot(A.world); this.sheet(false, true); this.mode = 'look'; this.keys(0); I.setMenu(true); const f = put('flash'); f.hidden = false; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); setTimeout(() => { f.hidden = true; }, 500);
    this.view.open(r.canvas, { world: A.world.id, title: this.name, done: () => { if (this.mode !== 'look') return; this.mode = 'aim'; I.setMenu(false); I.touch.show(true); } });
  }
  // ---- what goes round the picture, drawn over the screen
  edge() { const id = FRAMES[this.snap.look.frame].id, c = $('framed') || (() => { const q = el('canvas'); q.id = 'framed'; $('hud').before(q); return q; })(); c.hidden = !id; if (!id) return; const d = Math.min(2, globalThis.devicePixelRatio || 1); c.width = Math.round(innerWidth * d); c.height = Math.round(innerHeight * d); const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); frame(g, c.width, c.height, id); }
  resized() { if (!this.on) return; this.snap.fit(); this.edge(); }
  // ---- the list of buttons
  keys(s) { const k = put('snapkeys'), I = this.app.input; this.keysT = s; k.hidden = !s; if (!s) return; const pad = I.device === 'pad', b = v => `<span class="btn">${v}</span>`; k.innerHTML = `<div><span class="c">${pad ? b('L') : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>'}</span>Fly</div><div><span class="c">${pad ? b('R') : '<kbd>Mouse</kbd>'}</span>Look</div>` + HAND.map(([a, t]) => `<div><span class="c">${a === 'left' ? I.chip('left') + I.chip('right') : a === 'leave' && !pad ? '<kbd>Esc</kbd>' : I.chip(a)}</span>${t}</div>`).join(''); }
  // ---- the sheet of choices, with the picture still in view beside it
  rows() {
    const S = this.snap, L = S.look, list = (name, key, L2, help) => ({ name, value: () => L2[L[key]].name, help: help || L2[L[key]].help || '', move: d => { L[key] = (L[key] + d + L2.length) % L2.length; } }), folk = S.kept?.length, deg = Math.round(S.roll * 57.3);
    return [{ name: 'Take the picture', big: 1, go: () => this.shoot() }, list('Light and colour', 'grade', GRADES), { name: 'Brightness', meter: () => (L.bright + 1) / 2, help: 'Darker or lighter.', move: d => { L.bright = Math.round(Math.max(-1, Math.min(1, L.bright + d * .125)) * 1000) / 1000; } }, { name: 'Soft focus', value: () => ['Off', 'A little', 'A lot'][L.soft], help: 'Lets everything nearer and further off go soft.', move: d => { L.soft = (L.soft + d + SOFTS.length) % SOFTS.length; } },
      { name: 'Sharp at', value: () => L.at ? (L.at < 9.95 ? L.at.toFixed(1) : Math.round(L.at)) + ' m' : 'You', help: touch(this.app.input) ? 'Or close this and tap whatever should be sharp.' : 'Or aim at something and ask for it there.', move: d => { const v = S.dist() * 1.16 ** d; L.at = v < .5 ? 0 : Math.min(200, v); if (!L.soft) L.soft = 1; } }, { ...list('Frame', 'frame', FRAMES, 'What goes round the picture.'), after: () => this.edge() },
      { name: folk > 1 ? 'The two of you' : 'You', value: () => S.poses[L.pose].name, help: folk ? 'You turn to the camera and hold it.' : 'In the picture, or out of it.', move: d => S.pose(L.pose + d) }, { name: 'Tilt', value: () => deg ? `${Math.abs(deg)}° ${deg > 0 ? 'right' : 'left'}` : 'Level', help: 'Leans the camera over.', move: d => { S.roll = Math.max(-.8, Math.min(.8, (Math.round(S.roll * 57.3 / 3) + d) * 3 / 57.3)); } }, { name: 'Zoom', meter: () => 1 - Math.log(S.fov / 11) / Math.log(8), help: 'Closer or wider.', move: d => S.zoom(d * .14) },
      { name: 'Time', value: () => L.time ? 'Creeps along' : 'Stands still', help: 'Whether the world waits for you.', move: () => { L.time = L.time ? 0 : 1; } }, { name: 'Put the camera away', big: 1, go: () => this.app.photo(false) }];
  }
  sheet(on, quiet) { const I = this.app.input, d = put('dark', 'section'); if (!on) { d.hidden = true; if (this.mode === 'sheet' && !quiet) { this.mode = 'aim'; I.setMenu(false); I.touch.show(true); } return; } this.keys(0); this.mode = 'sheet'; this.at = this.at || 0; I.setMenu(true); I.touch.show(false); d.hidden = false; d.setAttribute('aria-label', 'Light, colour and frame'); this.draw(); }
  draw() {
    const d = $('dark'), top = d.querySelector('.rows')?.scrollTop || 0, I = this.app.input, R = this.list = this.rows(), box = el('div', 'rows'); d.textContent = ''; const x = el('button', 'x', touch(I) ? 'Done' : ''); x.type = 'button'; x.onclick = () => { this.app.sound.play('back'); this.sheet(false); }; if (touch(I)) d.append(x);
    R.forEach((r, i) => { const b = el('div', 'row' + (r.big ? ' big' : '')); b.setAttribute('role', 'button'); b.append(el('span', '', r.name)); if (r.move) { const v = el('span', 'v'), less = el('button', '', '‹'), more = el('button', '', '›'); for (const [q, k] of [[less, -1], [more, 1]]) { q.type = 'button'; q.setAttribute('aria-label', (k < 0 ? 'Less: ' : 'More: ') + r.name); q.onclick = e => { e.stopPropagation(); this.at = i; this.nudge(k); }; } v.append(less, r.meter ? el('span', 'meter', `<i style="width:${Math.round(Math.max(0, Math.min(1, r.meter())) * 100)}%"></i>`) : el('span', '', r.value()), more); b.append(v); } b.onclick = () => { this.at = i; this.act(); }; b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { this.at = i; this.mark(); } }); r.el = b; box.append(b); });
    d.append(box, el('div', 'help')); if (!touch(I)) d.append(el('div', 'foot', `<span>${this.app.ui.okChip()} Choose</span><span>${I.device === 'pad' ? I.chip('alt') : '<kbd>X</kbd>'} Take it</span><span>${I.device === 'pad' ? I.chip('back') : '<kbd>Esc</kbd>'} Aim</span>`)); box.scrollTop = top; this.mark();
  }
  mark(far) { this.list.forEach((r, i) => r.el.classList.toggle('on', i === this.at)); const r = this.list[this.at], h = $('dark').querySelector('.help'); if (h) h.textContent = r.help || ''; if (far) r.el.scrollIntoView?.({ block: 'nearest' }); }
  nudge(d) { const r = this.list[this.at]; if (!r.move) return; r.move(d); r.after?.(); this.app.sound.play('ui'); this.draw(); }
  act() { const r = this.list[this.at]; if (r.go) r.go(); else if (!r.meter) this.nudge(1); else this.mark(); }
  steer(I) { const n = I.nav; if (I.pressed('back') || I.pad && [3, 9].some(b => I.padBtn[b] > .5 && !(I.padWas[b] > .5))) { this.app.sound.play('back'); return this.sheet(false); } if (I.pressed('alt')) return this.shoot(); if (n.y) { this.at = (this.at + n.y + this.list.length) % this.list.length; this.app.sound.play('ui'); this.mark(true); } if (n.x) this.nudge(n.x); if (I.pressed('ok')) this.act(); }
}

// ---- one picture, large. A new one can be kept; one from the passport can be taken out
export class Shot {
  constructor(app) { this.app = app; this.up = false; }
  // from: a canvas, or the address of a kept picture. o: { world, title, done, id (already kept), drop }
  open(from, o) {
    this.up = true; this.o = o; this.kept = !!o.id; this.at = 0; this.blob = null; const s = put('shot', 'section'); s.hidden = false; s.textContent = ''; s.setAttribute('aria-label', 'Your picture'); this.box = el('div', 'pic'); this.tip = el('p', 'tip'); this.tip.setAttribute('role', 'status'); this.bar = el('div', 'bar'); s.append(this.box, this.tip, this.bar); const c = this.canvas = typeof from === 'string' ? null : from; if (c) { c.className = 'big'; this.box.append(c); }
    const show = (src, then) => { const i = el('img', 'big keepable'); i.alt = `A picture from ${o.title || 'here'}`; i.draggable = false; i.onload = () => { if (this.up && this.o === o) { this.box.textContent = ''; this.box.append(i); } }; i.onerror = then || null; i.src = src; };
    if (!c) { show(from); try { this.blob = blobFrom(from); } catch { /* still there to look at */ } this.buttons(); return; }
    // as a real picture, so that a long press or a right click can save it. A page that allows no addresses of this kind gets the picture written out, and failing that the canvas stays
    const plain = () => { try { show(c.toDataURL('image/jpeg', .9)); } catch { /* the canvas stays */ } }; try { c.toBlob(b => { if (this.o !== o || !this.up) return; if (!b) return plain(); this.blob = b; this.url = URL.createObjectURL(b); show(this.url, plain); this.buttons(); }, 'image/jpeg', .93); } catch { plain(); } this.buttons();
  }
  words(t) { const I = this.app.input; this.tip.textContent = t || (touch(I) ? 'Hold a finger on the picture to save it on this phone.' : I.device === 'keys' ? 'A right click on the picture saves it as well.' : ''); }
  buttons(quiet) {
    const o = this.o, h = handing(this.blob, `${(o.title || 'picture').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`), L = this.list = [...(o.id ? [] : [{ label: this.kept ? 'Kept' : 'Keep', dim: this.kept, go: () => this.keep() }]), ...(h ? [{ label: h.label, go: h.go }] : []), ...(o.drop ? [{ label: this.sure ? 'Yes, take it out' : 'Take it out', go: () => { if (!this.sure) { this.sure = true; this.words('Take this picture out of the passport for good?'); this.buttons(true); return; } o.drop(); this.shut(); } }] : []), { label: o.id ? 'Back' : 'Another one', go: () => this.shut() }]; if (!quiet && !this.kept) this.words(); else if (!quiet && o.id) this.words();
    this.at = Math.min(this.at, L.length - 1); this.bar.textContent = ''; L.forEach((b, i) => { const q = b.el = el('button', b.dim ? 'dim' : '', b.label); q.type = 'button'; q.onclick = () => { this.at = i; this.mark(); this.app.sound.play('ok'); b.go(); }; this.bar.append(q); }); this.mark();
  }
  mark() { this.list.forEach((b, i) => b.el.classList.toggle('on', i === this.at)); }
  keep() { if (this.kept) return; const o = this.o, r = album.add({ world: o.world, title: o.title, canvas: this.canvas }); this.kept = !!r; this.at = this.list.length - 1; this.buttons(true); if (r) this.app.sound.play('take'); this.words(r === 'kept' ? 'Kept. It is in your passport now, on the page for this place.' : r ? 'It is in your passport until you close this page: the browser would not let it stay for longer.' : 'This browser would not let the picture be kept. Hold or right click it to save it instead.'); }
  steer(I) { if (!this.up) return; if (I.pressed('back') || I.pad && I.padBtn[9] > .5 && !(I.padWas[9] > .5)) { this.app.sound.play('back'); return this.shut(); } const d = I.nav.x || I.nav.y; if (d) { this.at = (this.at + d + this.list.length) % this.list.length; this.app.sound.play('ui'); this.mark(); } if (I.pressed('ok')) this.list[this.at].el.click(); }
  shut() { if (!this.up) return; this.up = false; this.sure = false; $('shot').hidden = true; $('shot').textContent = ''; if (this.url) URL.revokeObjectURL(this.url); this.url = this.blob = this.canvas = null; const o = this.o; this.o = null; o.done?.(); }
}

