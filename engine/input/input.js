// One place for a controller, the keyboard and mouse, and touch. Worlds ask for actions, never for keys:
//
//   input.scheme('walk', SCHEMES.walk)      which controls are live now
//   input.move -> {x, y}   input.look -> {x, y}   input.held('run')   input.pressed('jump')   input.value('go') 0..1
//   input.chip('use')      the button to show a player, for whatever they used last: a PlayStation or Xbox button, a key, or nothing by touch
//
// The layout follows the owner's controls standard (docs/CONTROLS.md): a controller first, keys and mouse native, touch on its own terms.
import { touchPad } from './touch.js';

// pad: standard mapping numbers. keys: KeyboardEvent.code. mouse: button numbers. touch: how the action shows on a phone
//   touch.kind: 'press' acts as the finger lands (jump), 'lift' acts as it leaves (use), 'hold' lasts while it is down
export const COMMON_ACTIONS = {
  pause: { keys: ['Escape', 'KeyP'], pad: [9], label: 'Menu' }, view: { keys: ['KeyV'], pad: [11], label: 'Camera distance' }, ping: { keys: ['Tab', 'KeyQ'], pad: [17, 8, 4], label: 'Show the way' }
};
export const SCHEMES = {
  walk: { title: 'On foot', move: 'Walk, push further to run', actions: { run: { keys: ['ShiftLeft', 'ShiftRight'], pad: [10, 7], label: 'Sprint', toggle: [10] }, jump: { keys: ['Space'], pad: [0], label: 'Jump', touch: { kind: 'press', icon: 'jump', slot: 0 } }, use: { keys: ['KeyE', 'KeyF', 'Enter'], mouse: [0], pad: [3, 2], label: 'Use', touch: { kind: 'lift', icon: 'use', slot: 1, context: true } } } },
  bike: { title: 'On the bike', move: 'Steer', actions: { go: { keys: ['KeyW', 'ArrowUp'], pad: [7], label: 'Pedal' }, brake: { keys: ['KeyS', 'ArrowDown'], pad: [6], label: 'Brake', touch: { kind: 'hold', icon: 'brake', slot: 2 } }, run: { keys: ['ShiftLeft', 'ShiftRight'], pad: [0], label: 'Stand and sprint', touch: { kind: 'hold', icon: 'fast', slot: 0 } }, bell: { keys: ['Space'], mouse: [0], pad: [2], label: 'Bell', touch: { kind: 'press', icon: 'bell', slot: 3 } }, use: { keys: ['KeyE', 'KeyF'], pad: [3, 1], label: 'Get off', touch: { kind: 'lift', icon: 'off', slot: 1 } } } },
  boat: { title: 'At the helm', move: 'Steer', actions: { go: { keys: ['KeyW', 'ArrowUp'], pad: [7], label: 'Throttle' }, brake: { keys: ['KeyS', 'ArrowDown'], pad: [6], label: 'Astern', touch: { kind: 'hold', icon: 'brake', slot: 2 } }, run: { keys: ['ShiftLeft', 'ShiftRight'], pad: [0], label: 'Full ahead', touch: { kind: 'hold', icon: 'fast', slot: 0 } }, bell: { keys: ['Space'], mouse: [0], pad: [2], label: 'Horn', touch: { kind: 'press', icon: 'horn', slot: 3 } }, use: { keys: ['KeyE', 'KeyF'], pad: [3], label: 'Use', touch: { kind: 'lift', icon: 'use', slot: 1, context: true } } } },
  sled: { title: 'On the sled', move: 'Lean to steer', actions: { go: { keys: ['KeyW', 'ArrowUp', 'ShiftLeft'], pad: [7], label: 'Tuck for speed', touch: { kind: 'hold', icon: 'fast', slot: 2 } }, brake: { keys: ['KeyS', 'ArrowDown'], pad: [6], label: 'Dig in your heels', touch: { kind: 'hold', icon: 'brake', slot: 3 } }, jump: { keys: ['Space'], mouse: [0], pad: [0], label: 'Hop', touch: { kind: 'press', icon: 'jump', slot: 0 } }, use: { keys: ['KeyE', 'KeyF'], pad: [3, 1], label: 'Get off', touch: { kind: 'lift', icon: 'off', slot: 1 } } } },
  swim: { title: 'In the water', move: 'Swim where you look', actions: { up: { keys: ['Space'], pad: [0, 5], label: 'Rise', touch: { kind: 'hold', icon: 'up', slot: 0 } }, down: { keys: ['KeyC', 'KeyZ'], pad: [1, 6], label: 'Dive', touch: { kind: 'hold', icon: 'down', slot: 2 } }, run: { keys: ['ShiftLeft', 'ShiftRight'], pad: [7, 10], label: 'Kick harder', toggle: [10] }, ping: { keys: ['KeyQ', 'Tab'], pad: [2, 17, 8, 4], label: 'Ring of light', touch: { kind: 'press', icon: 'eye', slot: 3 } }, use: { keys: ['KeyE', 'KeyF', 'Enter'], mouse: [0], pad: [3], label: 'Use', touch: { kind: 'lift', icon: 'use', slot: 1, context: true } } } },
  menu: { title: 'Menus', move: 'Choose', actions: { ok: { keys: ['Enter', 'Space'], pad: [0], label: 'Choose' }, back: { keys: ['Escape', 'Backspace'], pad: [1], label: 'Back' }, tabL: { keys: ['KeyQ', 'BracketLeft'], pad: [4], label: 'Previous tab' }, tabR: { keys: ['KeyE', 'BracketRight'], pad: [5], label: 'Next tab' }, alt: { keys: ['KeyX'], pad: [2], label: 'More' } } }
};
const KEYNAME = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', BracketLeft: '[', BracketRight: ']' };
export const keyName = c => KEYNAME[c] || c.replace(/^(Key|Digit)/, '');
// PlayStation buttons are drawn, so that they look right in any font
const PS = { 0: ['cross', '<path d="M7 7l10 10M17 7L7 17"/>'], 1: ['circle', '<circle cx="12" cy="12" r="5.6"/>'], 2: ['square', '<rect x="6.8" y="6.8" width="10.4" height="10.4" rx=".6"/>'], 3: ['triangle', '<path d="M12 5.8l6.2 10.8H5.8z"/>'] }, PSN = { 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 8: 'Create', 9: 'Options', 10: 'L3', 11: 'R3', 12: '↑', 13: '↓', 14: '←', 15: '→', 16: 'PS', 17: 'Touchpad' }, XB = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'View', 9: 'Menu', 10: 'LS', 11: 'RS', 12: '↑', 13: '↓', 14: '←', 15: '→', 16: 'Xbox', 17: 'View' };
const PSWORD = { 0: 'Cross', 1: 'Circle', 2: 'Square', 3: 'Triangle' };

const dead = (x, y, d = .14) => { const m = Math.hypot(x, y); if (m < d) return [0, 0]; const k = Math.min(1, (m - d) / (1 - d - .04)) / m; return [x * k, y * k]; };
export class Input {
  constructor(canvas, settings) {
    this.canvas = canvas; this.set = settings; this.device = matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys'; this.K = new Set(); this.M = new Set(); this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.zoom = 0; this.down = {}; this.was = {}; this.hit = {}; this.queue = []; this.pads = []; this.padBtn = []; this.padWas = []; this.toggles = {}; this.nav = { x: 0, y: 0 }; this.navT = 0; this.navLast = ''; this.menu = false; this.on = {}; this.locked = false; this.mouseLook = { x: 0, y: 0 }; this.touch = touchPad(this); this.t = 0; this.live = true; this.lastPad = -1; this.scheme('walk'); this.bind();
  }
  // which controls are live. Vehicles call this as you get on and off
  scheme(name, def = SCHEMES[name]) { this.name = name; this.def = def; this.actions = { ...COMMON_ACTIONS, ...def.actions }; this.toggles = {}; this.down = {}; for (const k in this.actions) this.was[k] = true; this.touch.layout(def); this.fire('scheme'); }
  fire(k, v) { for (const f of this.on[k] || []) f(v); }
  when(k, f) { (this.on[k] ||= []).push(f); return this; }
  use(device) { if (this.device === device) return; this.device = device; document.documentElement.dataset.device = device; this.fire('device', device); }
  setMenu(on) { if (this.menu === on) return; this.menu = on; this.K.clear(); this.M.clear(); this.touch.reset(); this.move.x = this.move.y = 0; this.toggles = {}; for (const k in { ...this.actions, ...SCHEMES.menu.actions }) this.was[k] = true; if (on && this.locked) document.exitPointerLock?.(); this.touch.show(!on && this.live); }
  bind() {
    const c = this.canvas, typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || ''), mine = new Set([...Object.values(SCHEMES).flatMap(s => Object.values(s.actions).flatMap(a => a.keys || [])), ...Object.values(COMMON_ACTIONS).flatMap(a => a.keys), 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight']);
    addEventListener('keydown', e => { if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return; if (mine.has(e.code)) e.preventDefault(); this.use('keys'); if (!e.repeat) { this.K.add(e.code); this.queue.push(e.code); } }); addEventListener('keyup', e => this.K.delete(e.code)); addEventListener('blur', () => { this.K.clear(); this.M.clear(); this.touch.reset(); });
    c.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; this.use('keys'); c.focus?.({ preventScroll: true }); if (this.menu) return; if (this.locked) { this.M.add(e.button); this.queue.push('M' + e.button); } else { this.drag = [e.clientX, e.clientY, 0, e.button]; try { c.setPointerCapture(e.pointerId); } catch { } } });
    c.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; if (this.locked) { this.mouseLook.x += e.movementX || 0; this.mouseLook.y += e.movementY || 0; if (e.movementX || e.movementY) this.use('keys'); return; } this.pointer = [e.clientX, e.clientY]; if (this.drag) { const dx = e.clientX - this.drag[0], dy = e.clientY - this.drag[1]; this.drag[2] += Math.hypot(dx, dy); this.drag[0] = e.clientX; this.drag[1] = e.clientY; this.mouseLook.x += dx * 1.4; this.mouseLook.y += dy * 1.4; } });
    const up = e => { if (e.pointerType === 'touch') return; this.M.delete(e.button); if (this.drag) { const still = this.drag[2] < 6; this.drag = null; if (still && !this.menu && e.type === 'pointerup') this.capture(e); } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); if (!this.menu) this.zoom += Math.sign(e.deltaY); }, { passive: false }); c.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === c; if (this.locked && !l && !this.menu && this.live) this.fire('unlocked'); if (l) this.hadLock = true; this.locked = l; document.documentElement.classList.toggle('locked', l); });
    addEventListener('gamepadconnected', e => { this.fire('pad', e.gamepad); }); addEventListener('gamepaddisconnected', e => { if (this.lastPad === e.gamepad.index) { this.lastPad = -1; this.fire('padlost', e.gamepad); } });
  }
  get dragLook() { return this.set.mouse === 'drag' || this.noLock; }
  // take the pointer so that moving the mouse looks round. Where a page may not (some frames), dragging looks instead
  capture() { if (this.dragLook) { this.queue.push('M0'); this.M.add(0); this.clickUp = true; return; } const no = () => { if (!this.hadLock && (this.lockFails = (this.lockFails || 0) + 1) > 1) { this.noLock = true; this.fire('scheme'); } }; try { const p = this.canvas.requestPointerLock?.(); if (!this.canvas.requestPointerLock) no(); p?.catch?.(no); } catch { no(); } }
  readPad() { // the controller touched last is the one in play
    let best = null; const list = navigator.getGamepads?.() || []; for (const p of list) { if (!p || !p.connected || p.mapping !== 'standard' && p.buttons.length < 16) continue; const busy = p.buttons.some(b => b.pressed || b.value > .3) || p.axes.slice(0, 4).some(a => Math.abs(a) > .35); if (busy) { this.lastPad = p.index; this.use('pad'); } if (p.index === this.lastPad || (!best && this.lastPad < 0)) best = p; } return best;
  }
  update(dt) {
    this.t += dt; const S = this.set, pad = this.readPad(), acts = this.menu ? SCHEMES.menu.actions : this.actions, B = this.padBtn; this.padWas = B.slice(); B.length = 0; if (pad) pad.buttons.forEach((b, i) => { B[i] = typeof b === 'object' ? (b.pressed ? Math.max(b.value, .01) : b.value) : b; }); const q = this.queue; this.queue = []; let mx = 0, my = 0, lx = 0, ly = 0;
    // moving
    const K = this.K; mx += (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0); my += (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0) - (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0); const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; } this.keyed = l > 0;
    if (pad) { const [x, y] = dead(pad.axes[0] || 0, pad.axes[1] || 0); if (x || y) { mx = x; my = y; } const [u, v] = dead(pad.axes[2] || 0, pad.axes[3] || 0, .12), m = Math.hypot(u, v), k = m ? m ** .7 * (S.look ?? 1) * 2.9 * dt : 0; lx += u * k; ly += v * k * .72; }
    if (this.touch.stick) { mx = this.touch.x; my = this.touch.y; } this.move.x = mx; this.move.y = my;
    const ms = .0024 * (S.look ?? 1); lx += this.mouseLook.x * ms + this.touch.lx * (S.look ?? 1); ly += this.mouseLook.y * ms + this.touch.ly * (S.look ?? 1); this.mouseLook.x = this.mouseLook.y = this.touch.lx = this.touch.ly = 0; this.look.x = lx; this.look.y = S.invert ? -ly : ly; if (this.touch.zoom) { this.zoom += this.touch.zoom; this.touch.zoom = 0; }
    // buttons
    this.hit = {}; for (const k in acts) { const a = acts[k]; let v = 0; for (const c of a.keys || []) if (K.has(c)) v = 1; for (const b of a.mouse || []) if (this.M.has(b)) v = 1; for (const b of a.pad || []) { if (a.toggle?.includes(b)) { if ((B[b] || 0) > .5 && !(this.padWas[b] > .5)) this.toggles[k] = !this.toggles[k]; continue; } v = Math.max(v, (B[b] || 0) > .06 ? B[b] : 0); } if (this.toggles[k]) { if (Math.hypot(mx, my) < .2) this.toggles[k] = false; else v = 1; } if (this.touch.held[k]) v = 1; const on = v > .35, quick = (a.keys || []).some(c => q.includes(c)) || (a.mouse || []).some(b => q.includes('M' + b)) || this.touch.taps.has(k); if (this.was[k] && !on && !quick) this.was[k] = false; this.hit[k] = (on || quick) && !this.was[k]; this.was[k] = on; this.down[k] = this.hit[k] && !v ? 1 : v; } this.touch.taps.clear(); if (this.clickUp) { this.M.delete(0); this.clickUp = false; }
    // the way a menu reads it, repeating while held
    if (this.menu) { let x = Math.abs(mx) > .5 ? Math.sign(mx) : 0, y = Math.abs(my) > .5 ? Math.sign(my) : 0; if (B[14] > .5) x = -1; if (B[15] > .5) x = 1; if (B[12] > .5) y = -1; if (B[13] > .5) y = 1; if (Math.abs(mx) > Math.abs(my)) { if (!(B[12] > .5 || B[13] > .5)) y = 0; } else if (!(B[14] > .5 || B[15] > .5)) x = 0; const id = x + ',' + y; for (const c of q) { if (c === 'ArrowUp' || c === 'KeyW') y = -1; if (c === 'ArrowDown' || c === 'KeyS') y = 1; if (c === 'ArrowLeft' || c === 'KeyA') x = -1; if (c === 'ArrowRight' || c === 'KeyD') x = 1; } this.nav.x = this.nav.y = 0; if (id !== this.navLast) { this.navLast = id; this.navT = .38; this.nav.x = x; this.nav.y = y; } else if ((x || y) && (this.navT -= dt) < 0) { this.navT = .11; this.nav.x = x; this.nav.y = y; } } else { this.nav.x = this.nav.y = 0; }
    this.pad = pad;
  }
  held(k) { return (this.down[k] || 0) > .35; }
  value(k) { return this.down[k] || 0; }
  pressed(k) { return !!this.hit[k]; }
  eat(k) { this.hit[k] = false; }
  get steering() { return this.move.x || this.move.y; }
  get assist() { return this.device === 'touch' && this.set.assist !== false; }
  // ---- words and pictures for buttons
  code(k) { const a = this.actions[k] || SCHEMES.menu.actions[k]; if (!a) return null; if (this.device === 'pad') return { pad: a.pad?.find(b => !(b === 17 && this.pad && this.pad.buttons.length < 18)) }; if (this.device === 'keys') return a.mouse && this.locked && k !== 'use' && !a.keys ? { mouse: a.mouse[0] } : { key: a.keys?.[0], mouse: a.mouse?.[0] }; return {}; }
  chip(k) { const c = this.code(k); if (!c) return ''; if (c.pad !== undefined) return padChip(c.pad, this.set.glyphs); if (c.key) return `<kbd>${keyName(c.key)}</kbd>`; return ''; }
  word(k) { const c = this.code(k); if (!c) return ''; if (c.pad !== undefined) return this.set.glyphs === 'xbox' ? XB[c.pad] : PSWORD[c.pad] || PSN[c.pad]; if (c.key) return keyName(c.key); return ''; }
  // ---- feel: strong, weak 0..1, milliseconds
  rumble(strong, weak = strong, ms = 90) { if (this.set.rumble === false) return; const v = this.pad?.vibrationActuator; if (this.device === 'pad' && v?.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak), startDelay: 0 }).catch?.(() => { }); else if (this.device === 'touch' && strong > .25) try { navigator.vibrate?.(Math.min(40, ms * strong * .4)); } catch { } }
  // push back in the triggers, where a controller can
  trigger(left, right, ms = 60) { if (this.set.rumble === false) return; const v = this.pad?.vibrationActuator; if (this.device === 'pad' && v?.effects?.includes?.('trigger-rumble')) v.playEffect('trigger-rumble', { duration: ms, leftTrigger: left, rightTrigger: right, strongMagnitude: 0, weakMagnitude: 0, startDelay: 0 }).catch?.(() => { }); }
}
export function padChip(b, glyphs) { if (glyphs === 'xbox') return b < 4 ? `<span class="btn xb xb${b}">${XB[b]}</span>` : `<span class="btn">${XB[b]}</span>`; return PS[b] ? `<span class="btn ps ${PS[b][0]}" role="img" aria-label="${PSWORD[b]}"><svg viewBox="0 0 24 24">${PS[b][1]}</svg></span>` : `<span class="btn">${PSN[b]}</span>`; }
