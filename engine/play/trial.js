// Timed runs: gates to pass in order, a clock, medals, your best run kept on this device, and a ghost of it to chase.
//
//   W.trials = [new Trial(W, {
//     id: 'rings', title: 'Morning rings', words: 'Fly through every ring',
//     look: 'ring',                        // 'ring' hangs in the air, 'gate' stands on the ground, 'buoy' rides the water, 'arch' spans a road
//     gates: [{ x, y, z, ry, r }],         // in order. ry is the way through, r half the opening. The last one is the finish
//                                         // a ring may also lean: rx, how far the way through points down (up to about 1)
//     laps: 1, medals: [60, 75, 95],       // seconds for gold, silver and bronze
//     go: W => {},                         // put the player at the start, on what they ride, facing the first gate and still
//     body: W => W.mover,                  // what passes the gates and is recorded: x, y, z, ry, and roll and pitch if it has them
//     ghost: W => object,                  // a see-through copy that replays the best run
//     foot: true,                          // getting off does not end the run
//   })];
//
// While W.trial.hold is true the start has not been given yet. W.trial.on is true from the countdown to the finish.
//
// With two players in a world where both can do everything, both race it: player two runs a copy (twin) with a clock, gates and splits of its own,
// counted down together. go(W) is called once for each of them, as them; `beside` (metres, 1.9 if left out) moves player two over at the start, or is
// a function that puts them there. What is kept on the device is player one's.
import * as THREE from 'three';
import { wrap } from './camera.js';
const { sin, cos, max, min, abs, hypot, PI, floor, round } = Math, RATE = 8, MISS = 3, NAMES = ['Gold', 'Silver', 'Bronze'];
export const clock = s => { const t = round(max(0, s) * 10), m = floor(t / 600), r = (t - m * 600) / 10; return m ? `${m}:${r.toFixed(1).padStart(4, '0')}` : r.toFixed(1); };
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };

export class Trial {
  constructor(W, o) { this.W = W; this.o = o; this.id = `pw:${W.id}:trial:${o.id}`; this.title = o.title; this.on = this.hold = false; this.t = 0; this.best = read(this.id); this.total = o.gates.length * (o.laps || 1); }
  // ---- what the menu shows
  medal(s) { return this.o.medals.findIndex(m => s <= m); }
  state() { const b = this.best; if (!b) return 'No time yet'; const m = this.medal(b.time); return (m < 0 ? '' : NAMES[m] + ' ') + clock(b.time); }
  help() { const M = this.o.medals.map((m, i) => `${NAMES[i].toLowerCase()} ${clock(m)}`).join(', '); return `${this.o.words}. ${M[0].toUpperCase() + M.slice(1)}.`; }
  forget() { this.best = null; write(this.id, null); }
  // ---- a run
  start() {
    if (this.main) return this.main.start(); const W = this.W; this.rival = null; this.begin(); if (!W.two || W.def.two !== 'free' || this.o.alone) return;
    W.as(W.two, () => { const T = this.twin ||= Object.assign(new Trial(W, { ...this.o, ghost: null, finish: null }), { main: this, best: null }); T.rival = this; this.rival = T; T.begin(); const s = this.o.beside ?? 1.9, b = this.o.body ? this.o.body(W) : W.mover; if (typeof s === 'function') s(W); else { b.x += cos(b.ry) * s; b.z -= sin(b.ry) * s; b.rest?.(); b.seat?.(); W.cam.snap(W.me, b.ry + PI); } });
  }
  begin() {
    const W = this.W; W.trial?.on && W.trial.stop(true); W.trial = this; this.on = this.hold = this.moving = true; this.o.go(W); this.moving = false; this.t = 0; this.n = 0; this.count = 3.2; this.said = 4; this.late = 0; this.path = []; this.split = []; this.rec = 0; this.was = null; this.over = 0; this.gap = null; this.last2 = null; W.ping = 0; W.ui.hush(); this.gates ||= new Gates(W, this.o.look || 'gate'); this.gates.lit = 0;
    if (this.best && this.o.ghost) { this.g ||= this.o.ghost(W); if (this.g) this.g.visible = false; } this.o.begin?.(W); this.show();
  }
  stop(quiet) { if (!this.on && !this.over) return; this.on = this.hold = false; this.over = 0; this.gates?.hide(); if (this.g) this.g.visible = false; const W = this.W; W.trial = null; W.ui.clock(null); this.o.end?.(W); if (!quiet) { W.ui.say('The run is over. It is under <b>To do</b> in the menu whenever you want another.', 4); } }
  gate(i) { const G = this.o.gates; return i < this.total ? G[i % G.length] : null; }
  update(dt) {
    const W = this.W, b = this.o.body ? this.o.body(W) : W.mover; if (this.over > 0) { this.over -= dt; if (this.over <= 0) { this.over = 0; if (W.trial === this) W.trial = null; W.ui.clock(null); this.gates.hide(); this.o.end?.(W); } return; } if (!this.on) return;
    if (this.hold) { this.count -= dt; const n = Math.ceil(this.count); if (n < this.said && n > 0 && n < 4) { this.said = n; W.sound.play('beep'); W.input.rumble(.2, .1, 60); } if (this.count <= 0) { this.hold = false; W.sound.play('go'); W.input.rumble(.6, .4, 160); } } else this.t += dt;
    // the ghost runs its own clock from the start
    const g = this.g; if (g && this.best?.path?.length) { const P = this.best.path, f = max(0, this.t) * RATE, i = min(P.length - 1, floor(f)), a = P[i], c = P[min(P.length - 1, i + 1)], k = min(1, f - i); g.visible = !this.hold && i < P.length - 1; g.position.set(...[0, 1, 2].map(e => (a[e] + (c[e] - a[e]) * k) / 100)); const w = (p, q) => (p + wrap((q - p) / 1000) * 1000 * k) / 1000; g.rotation.set(w(a[5], c[5]), w(a[3], c[3]), w(a[4], c[4]), 'YXZ'); }
    if (!this.hold) { this.rec -= dt; if (this.rec <= 0) { this.rec += 1 / RATE; const q = v => round((v || 0) * 1000); this.path.push([round(b.x * 100), round(b.y * 100), round(b.z * 100), q(b.ry), q(b.roll), q(b.pitch)]); } }
    // through the gate, or past it
    const G = this.gate(this.n), lean = G.rx || 0, nx = sin(G.ry), nz = cos(G.ry), dx = b.x - G.x, dz = b.z - G.z, dy = b.y - (G.y ?? b.y), al = dx * nx + dz * nz, s = lean ? al * cos(lean) - dy * sin(lean) : al, side = dx * nz - dz * nx, up = lean ? dy * cos(lean) + al * sin(lean) : dy, r = (G.r || 5) + (this.o.slack ?? 1); if (this.was !== null && this.was < 0 && s >= 0 && !this.hold) { const ring = this.o.look === 'ring', d = ring ? hypot(side, up) : abs(side), fine = d <= r && (ring || up > -4 && up < 14); if (fine || d < r * 5 + 25) this.pass(G, fine); else this.was = s; } else this.was = s;
    const N = this.gate(this.n); if (N) { this.gates.place(this, dt); this.show(); }
  }
  pass(G, fine) {
    const W = this.W; if (!fine) { this.t += MISS; this.late += MISS; W.ui.say(`<b>Missed one.</b> ${MISS} seconds added.`, 2.2); W.sound.play('back'); } else { W.sound.play('gate', { f: 440 * 2 ** ([0, 2, 4, 7, 9][this.n % 5] / 12 + min(1, this.n / this.total)) }); W.input.rumble(.35, .25, 70); this.gates.flash(G); this.o.through?.(W, G, this.n); }
    this.split.push(round(this.t * 100) / 100); this.gap = this.best?.split?.[this.n] !== undefined ? this.t - this.best.split[this.n] : null; const R = this.rival, r = R?.split?.[this.n]; if (R && r !== undefined) { this.gap = this.t - r; R.gap = -this.gap; R.gapT = 2.6; } else if (R) this.gap = null; this.gapT = 2.6; this.n++; this.was = null; if (this.n >= this.total) this.finish();
  }
  finish() {
    if (this.rival) return this.finish2(); const W = this.W, t = this.t, old = this.best, better = !old || t < old.time, m = this.medal(t), was = old ? this.medal(old.time) : -1, next = m < 0 ? this.o.medals.length - 1 : m - 1; this.on = false; this.last = { time: t, medal: m, better }; W.tell?.('run', { id: this.o.id, time: t, late: this.late }); if (better) write(this.id, this.best = { time: round(t * 100) / 100, split: this.split, path: this.path });
    const first = m >= 0 ? `${NAMES[m]}, ${clock(t)}.` : `${clock(t)}.`, words = better && old ? ` That is ${clock(old.time - t)} s better than before.` : !better ? ` Your best is still ${clock(old.time)}.` : ''; W.ui.say(`<b>${first}</b>${words}${next >= 0 ? ` ${NAMES[next]} is ${clock(t - this.o.medals[next])} s away.` : ''}`, 7); W.sound.play(better && (m >= 0 && (was < 0 || m < was)) ? 'done' : 'take'); W.input.rumble(.8, .6, 300); this.over = 9; this.show(); if (this.g) this.g.visible = false; this.o.finish?.(W, this.last);
  }
  // two raced it: who was first, and by how much. A run that beats the best on this device is kept, as ever, for player one
  finish2() {
    const W = this.W, t = this.t, R = this.rival, m = this.medal(t), won = !R.last2 || R.last2 > t; this.on = false; this.last2 = t; this.last = { time: t, medal: m }; W.tell?.('run', { id: this.o.id, time: t, late: this.late }); this.over = 9; if (!this.main && (!this.best || t < this.best.time)) { this.best = { time: round(t * 100) / 100, split: this.split, path: this.path }; write(this.id, this.best); }
    const by = R.last2 !== undefined && R.last2 !== null ? ` by ${clock(abs(t - R.last2))} s` : ''; W.ui.say(!R.on && !by ? `<b>${clock(t)}.</b> ${m >= 0 ? NAMES[m] + '.' : 'Go again?'}` : won && !by ? `<b>First home, in ${clock(t)}.</b> The other one is still out there.` : won ? `<b>You win${by}.</b>` : `<b>Second${by}.</b> ${clock(t)}. Go again?`, 7); W.sound.play(won ? 'done' : 'take'); W.input.rumble(.8, .6, 300); this.show(); if (this.g) this.g.visible = false; this.o.finish?.(W, this.last); if (by) { R.over = 9; const p = this.main ? W.first : W.two; if (p) W.as(p, () => W.ui.say(won ? `<b>Second${by}.</b> Missed gates count.` : `<b>You win${by}.</b>`, 7)); }
  }
  show() { this.gapT = max(0, (this.gapT || 0) - 1 / 60); const c = Math.ceil(this.count); this.W.ui.clock({ time: this.hold ? (c > 0 && c < 4 ? String(c) : '') : clock(this.t), big: this.hold, of: `${this.n} of ${this.total}`, gap: this.gapT > 0 && this.gap !== null ? (this.gap < 0 ? '−' : '+') + clock(abs(this.gap)) : '', ahead: this.gap < 0, medal: this.on ? '' : this.last?.medal ?? '', name: this.title, over: !this.on }); }
}

// gates along a line of points, each facing the way the line goes. r: half the opening, or a list
export const gatesAt = (P, r = 4) => P.map(([x, z, y], i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)]; return { x, z, y, ry: Math.atan2(b[0] - a[0], b[1] - a[1]), r: Array.isArray(r) ? r[i] : r }; });
// a see-through copy of a shape, for the ghost of a best run
export function phantom(W, geo, c = [.55, 1.1, 1.5]) { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uGain: W.R.U.uGain, uC: { value: new THREE.Vector3(...c) } }, vertexShader: 'out vec3 vN,vV; void main(){ vec4 w=modelMatrix*vec4(position,1.); vN=mat3(modelMatrix)*normal; vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'precision highp float; in vec3 vN,vV; uniform float uGain; uniform vec3 uC; out vec4 o; void main(){ float d=length(vV),e=1.-abs(dot(normalize(vN),vV/d)); float k=(.20+.62*e*e)*smoothstep(2.,7.,d); o=vec4(uC*(1.+.8*e)*k*uGain*1.4,k*.6); }' }), q = new THREE.Mesh(geo, m), G = new THREE.Group(); q.renderOrder = 9; q.frustumCulled = false; G.add(q); G.visible = false; W.root.add(G); return G; }
// the gates themselves: light, not matter, so nothing can be bumped into. Three are drawn: the next one bright, two more to aim for
class Gates {
  constructor(W, look) {
    this.W = W; this.look = look; const R = W.R, ring = look === 'ring', P = [], N = [], T = [], I = [], hex = k => new THREE.Color(k); const th = W.def.theme || { mark: '#ffd23f' }, C = hex(th.mark); this.cols = [C, C.clone().lerp(hex('#ffffff'), .25), C.clone().lerp(hex('#ffffff'), .4)];
    const strip = (f, n, m, closed) => { const o = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = f(i / n, j / m); P.push(...a[0]); N.push(...a[1]); T.push(i / n, j / m); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = o + i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); } void closed; };
    const tube = (g, w, n) => strip((u, v) => { const p = g(u), q = g(u + .001), t = [q[0] - p[0], q[1] - p[1]], l = hypot(...t) || 1, a = v * 2 * PI, nx = t[1] / l, ny = -t[0] / l; return [[p[0] + nx * cos(a) * w, p[1] + ny * cos(a) * w, sin(a) * w], [nx * cos(a), ny * cos(a), sin(a)]]; }, n, 6);
    // unit gate: half width 1, scaled when placed. y 0 is the centre of a ring, or the ground
    if (ring) { tube(u => [cos(u * 2 * PI), sin(u * 2 * PI)], .035, 56); tube(u => [cos(u * 2 * PI) * .9, sin(u * 2 * PI) * .9], .012, 48); } else { const H = look === 'arch' ? 1 : .86; for (const s of [-1, 1]) tube(u => [s, -.1 + u * (H + .1)], .022, 2); if (look === 'arch') tube(u => { const a = PI * u; return [-cos(a), H + sin(a) * .28]; }, .022, 20); else { tube(u => [-1 + u * 2, H - sin(PI * u) * .05], .012, 12); strip((u, v) => [[-1 + u * 2, H - sin(PI * u) * .05 - .03 - v * .13, 0], [0, 0, 1]], 14, 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); this.g = g;
    const mat = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uGain: R.U.uGain, uTime: R.U.uTime, uC: { value: new THREE.Color() }, uA: { value: 1 } }, vertexShader: 'out vec3 vN,vV; out vec2 vT; void main(){ vec4 w=modelMatrix*vec4(position,1.); vN=mat3(modelMatrix)*normal; vV=cameraPosition-w.xyz; vT=uv; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'precision highp float; in vec3 vN,vV; in vec2 vT; uniform float uGain,uTime,uA; uniform vec3 uC; out vec4 o; void main(){ float d=length(vV),e=abs(dot(normalize(vN),vV/d)); float k=mix(.55,1.,e)*(.86+.14*sin(vT.x*44.-uTime*5.))*uA*smoothstep(1.,4.,d); o=vec4(uC*(1.3+.9*e)*k*uGain*1.5,k*.72); }' });
    this.m = [0, 1, 2, 3].map(() => { const q = new THREE.Mesh(g, mat()); q.renderOrder = 8; q.frustumCulled = false; q.visible = false; q.layers.set(1 + W.who.n); /* only the one whose gates they are sees them */ W.root.add(q); return q; }); this.f = 0;
  }
  put(q, G, k, a, c) { const r = G.r || 5, y = this.look === 'ring' ? G.y : this.look === 'buoy' ? (this.W.sea?.height?.(G.x, G.z) ?? 0) : G.y ?? this.W.space.height(G.x, G.z); q.visible = a > .01; q.position.set(G.x, y, G.z); q.rotation.set(G.rx || 0, G.ry, 0, 'YXZ'); const s = r * k; if (this.look === 'ring') q.scale.setScalar(s); else q.scale.set(s, max(4.2, min(7.5, r)) * k, max(4.2, min(7.5, r)) * k); q.material.uniforms.uA.value = a; q.material.uniforms.uC.value.copy(c); q.updateMatrixWorld(true); }
  place(t, dt) { this.lit = min(1, this.lit + dt * 2); const T = this.W.t, beat = 1 + .025 * sin(T * 5); for (let i = 0; i < 3; i++) { const G = t.gate(t.n + i); if (!G) this.m[i].visible = false; else this.put(this.m[i], G, i ? 1 : beat, [1, .42, .2][i] * this.lit, this.cols[i]); } if (this.f > 0 && this.old) { this.f -= dt * 2.2; this.put(this.m[3], this.old, 1 + (1 - this.f) * .5, max(0, this.f) * .9, this.cols[2]); } else this.m[3].visible = false; }
  flash(G) { this.old = G; this.f = 1; }
  hide() { for (const q of this.m) q.visible = false; }
}
