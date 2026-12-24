// The story of the reef: six glowing stones to find, a mosaic to set them in, a turtle to hold on to, and what wakes at the end.
import * as THREE from 'three';
import { Geo } from '../../engine/gfx/geo.js';
import { Quest } from '../../engine/play/life.js';
import { drift } from '../../engine/audio/sound.js';
import { tints } from '../../engine/gfx/foliage.js';
import { GEM, socket } from './ruins.js';
import { PLAZA, BOAT, CLAM, WRECK, STONES } from './plan.js';
const { sin, cos, PI, max, min, hypot, atan2, exp } = Math, ease = (dt, k) => 1 - exp(-dt * k), wrap = a => atan2(sin(a), cos(a));
const KEY = 'pw:reef:set'; export const stored = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem(KEY) || '[]'); if (v === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(v)); } catch { } return []; };
export const WHERE = ['under the boat\'s anchor', 'in the lap of the giant clam', 'on a ledge beneath the overhang', 'on the floor of the glowing cave', 'in the hold of the old wreck', 'in the middle of the kelp wood'];
const NAME = ['red', 'amber', 'green', 'blue', 'violet', 'pink'], TELL = ['One rolled right under my anchor. I heard it knock.', 'The big clam in the shallows has been holding on to something since spring.', 'Follow the wall east from the gap. There\'s a dry-looking shelf under the overhang, half way down.', 'There\'s a hole in the top of the reef, west side. Swim down it. It isn\'t dark in there, you\'ll see.', 'An old sailing boat lies west of the ruins. Look between her ribs.', 'East of the ruins the kelp grows to the light. Something pink glows in the middle of it.'];

// a stone: a smooth dome with a star cut into it, in a ring of worn brass
function stoneGeo() { const g = new Geo(3); g.set({ l: 'plastic', c: [1, 1, 1], g: 1.5, r: -.45 }); g.surf((u, v) => { const a = u * 2 * PI, r = .245 * v, star = max(0, cos(a * 6)) ** 6 * .020 * sin(PI * v); return [cos(a) * r, .15 * (1 - v * v) ** .8 - star, -sin(a) * r]; }, 36, 7, { both: false, col: (u, v) => { const k = .55 + .8 * max(0, cos(u * 12 * PI)) ** 6 * (1 - v) + .35 * (1 - v); return [k, k, k, 1]; } }); g.surf((u, v) => { const a = -u * 2 * PI, r = .245 * v; return [cos(a) * r, -.045, -sin(a) * r]; }, 18, 1, { both: false }); g.set({ l: 'panel', c: [.8, .8, .8], g: .12, r: -.2, m: .3 }); g.lathe([[.235, -.05], [.285, -.045], [.295, .005], [.275, .04], [.24, .045]], 26, { keep: 1 }); return g.geometry(); }
// a soft column of light over a stone, seen when the lamp's ring has passed it
function beams(R, sea, n) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const P = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('aP', P); g.setAttribute('aC', C); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSeaK: sea.u.uSeaK, uTime: R.U.uTime }, vertexShader: 'in vec4 aP; in vec3 aC; uniform vec3 uSeaK; out vec3 c; out vec2 q; void main(){ q=position.xy; vec3 d=aP.xyz-cameraPosition; float l=length(d); vec3 s=normalize(vec3(-d.z,0.,d.x)); float w=.16+l*.010; c=aC*aP.w*exp(-uSeaK*l*.5); gl_Position=aP.w>.004?projectionMatrix*viewMatrix*vec4(aP.xyz+s*position.x*w+vec3(0.,position.y*(5.+l*.16),0.),1.):vec4(2.,2.,2.,1.); }', fragmentShader: 'precision highp float; in vec3 c; in vec2 q; out vec4 o; uniform float uTime; void main(){ float a=exp(-q.x*q.x*5.)*(1.-abs(q.x))*pow(1.-q.y,1.3)*(.8+.2*sin(q.y*30.-uTime*5.)); o=vec4(c*a*1.3,1.); }' }); const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 24; R.fx.add(me); return { set(i, x, y, z, k, c) { P.setXYZW(i, x, y, z, k); C.setXYZ(i, ...c); }, done() { P.needsUpdate = C.needsUpdate = true; let on = false; for (let i = 0; i < n; i++) on ||= P.getW(i) > .004; me.visible = on; } };
}
export function story(W) {
  const R = W.R, set = new Set(stored()), geo = stoneGeo(); geo.setAttribute('iTint', tints(GEM.map(c => [...c, .5]))); W.stones = new THREE.InstancedMesh(geo, W.mat({ tint: 1 }), 6); W.stones.frustumCulled = false; W.stones.instanceMatrix.setUsage(THREE.DynamicDrawUsage); R.add(W.stones, { actor: true, cast: true }); W.beams = beams(R, W.under, 6);
  const at = STONES.map((p, i) => i === 4 ? [W.hold.x, W.hold.y, W.hold.z] : p); const q = W.quest = new Quest(W, { items: at.map(([x, y, z], i) => ({ x, y, z, up: .5, where: WHERE[i] })), words: 'Six stones are missing from the mosaic', after: 'Set the stones in the mosaic', take: it => { W.sound.play('take'); W.sparks.burst(it.x, it.y, it.z, 26, .8, GEM[it.i]); W.input.rumble(.35, .6, 130); const n = q.left(); W.ui.say(n ? `<b>The ${NAME[it.i]} stone,</b> ${it.where}. ${n === 1 ? 'One more to find' : n + ' more to find'}.` : '<b>That\'s all six.</b> Take them down to the round floor in the ruins.', n ? 0 : 8); W.goal(); } });
  q.items.forEach((it, i) => { it.set = it.got && set.has(i); it.flash = 0; it.pos = new THREE.Vector3(...(it.set ? socket(i) : it.got ? [W.me?.x ?? 4, -3, W.me?.z ?? 42] : [it.x, it.y, it.z])); }); W.awake = q.done && q.items.every(i => i.set); W.glowing = W.awake ? 1 : 0; if (W.awake) q.o.after = 'The mosaic is awake'; spots(W);
}
const held = W => W.quest.items.filter(i => i.got && !i.set && !i.fly);
function setIn(W) { const L = held(W); L.forEach((it, k) => { it.fly = -.35 * k - .01; it.from = null; }); W.sound.play('ok'); W.input.rumble(.2, .4, 90); }
function wake(W) { W.awake = true; W.quest.o.after = 'The mosaic is awake'; W.goal(); W.sound.play('done'); W.sound.play('light'); W.input.rumble(.6, .9, 500); W.under.sound(PLAZA.x, PLAZA.y, PLAZA.z); W.after(.6, () => W.ui.say('<b>The mosaic wakes.</b> Light runs out through the old stones.', 6)); W.after(8, () => { W.life.whale.near = true; W.sound.play('whale', { k: 1 }); W.ui.say('<b>Listen.</b> Somebody very big has come to look.', 7); }); }
export function sayHello(W) { if (W.awake) { W.life.whale.near = true; return; } const n = held(W).length; W.ui.say(n === 6 ? '<b>You have all six stones.</b> The round floor in the ruins is waiting for them.' : '<b>Six stones are missing</b> from an old mosaic at the foot of the reef. They still glow. Send out a ring of light and they answer it.', 10); }

export function storyStep(W, dt) {
  const t = W.t, me = W.me, Q = W.quest, c = { x: me.x, y: me.y + .95, z: me.z }, L = W.lamps ||= [], H = held(W), m = M, S = W.stones, tint = S.geometry.attributes.iTint; L.length = 0;
  if (W.ping === 6) { W.under.sound(c.x, c.y, c.z); W.sound.play('chime', { f: 294 }); W.input.rumble(.1, .3, 60); for (const it of Q.items) if (!it.got) it.ring = hypot(it.x - c.x, it.y - c.y, it.z - c.z) / 17; }
  Q.items.forEach((it, i) => {
    const p = it.pos; let rx = 0, ry = t * .6 + i, k = .5 + .12 * sin(t * 2.2 + i), s = 1, lamp = it.y > -8 ? .7 : 1.5, r = 7; if (it.ring > 0 && (it.ring -= dt) <= 0) { it.flash = 1; W.sound.play('chime', { x: it.x, z: it.z, f: [523, 587, 659, 784, 880, 988][i], k: 1.5 }); } it.flash = max(0, it.flash - dt * .16);
    if (!it.got) { p.set(it.x, it.y + .07 * sin(t * 1.4 + i), it.z); rx = .5 + .15 * sin(t + i); s = 1.15; k += it.flash; lamp += it.flash * 5; r += it.flash * 3; if (hypot(p.x - c.x, p.y - c.y, p.z - c.z) < 1.75) { Q.take(it); } }
    else if (it.set) { const [x, y, z] = socket(i); p.set(x, y + .055, z); ry = i; k = .42 + .5 * W.glowing; s = 1; lamp = .5 + W.glowing * 1.6; r = 5; }
    else if (it.fly) { it.fly += dt; const [x, y, z] = socket(i); if (it.fly > 0) { it.from ||= p.clone(); const u = min(1, it.fly / 1.5), e = u * u * (3 - 2 * u); p.lerpVectors(it.from, TMP.set(x, y + .055, z), e); p.y += sin(u * PI) * 1.3; ry += u * 8; if (u === 1) { it.set = true; it.fly = 0; stored(Q.items.filter(q => q.set).map(q => q.i)); W.sound.play('chime', { f: [523, 587, 659, 784, 880, 1047][i], k: 1.6 }); W.sparks.burst(x, y + .1, z, 16, .6, GEM[i]); W.input.rumble(.3, .5, 90); const n = Q.items.filter(q => q.set).length; if (n === 6) wake(W); else if (!held(W).length && !Q.items.some(q => q.fly)) W.ui.say(`<b>${n === 1 ? 'The first stone is' : n + ' stones are'} home.</b> ${6 - n} to go.`, 5); } } }
    else { const n = H.length, j = H.indexOf(it), a = t * .7 + j / n * 2 * PI, R0 = .95 + .05 * sin(t + j); TMP.set(c.x + cos(a) * R0, c.y + .25 + .28 * sin(a * 2 + j), c.z + sin(a) * R0); const d = p.distanceTo(TMP); if (d > 9) p.copy(TMP); else p.lerp(TMP, ease(dt, 4.5)); rx = 1.1; s = .62; lamp = .42; r = 6.5; k = .42; }
    E.set(rx, ry, 0); m.compose(p, QT.setFromEuler(E), SC.setScalar(s)); m.toArray(S.instanceMatrix.array, i * 16); tint.array[i * 4 + 3] = Math.round(min(1, k) * 127); W.beams.set(i, p.x, p.y, p.z, it.got ? 0 : min(1, it.flash * 1.6), GEM[i]); L.push({ x: p.x, y: p.y + .25, z: p.z, r, c: GEM[i], k: lamp });
  }); S.instanceMatrix.needsUpdate = tint.needsUpdate = true; W.beams.done();
  // the plaza wakes a little at a time
  if (W.awake) W.glowing = min(1, W.glowing + dt / 11); W.wake.value.w = W.glowing; const g = W.glowing; if (g > 0) { const y = PLAZA.y + 2.6; for (const [x, z, k] of [[0, 0, 5], [-7, 3, 3], [7, 3, 3], [0, -14, 3]]) L.push({ x: PLAZA.x + x, y, z: PLAZA.z + z, r: 13, c: [.25, .95, .85], k: k * g }); } W.motes.on(g); for (const l of W.caveLamps) L.push({ ...l, k: l.k * (.8 + .2 * sin(t * .7 + l.x)) });
}
const M = new THREE.Matrix4(), QT = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), SC = new THREE.Vector3(), TMP = new THREE.Vector3();

// holding on to a turtle: it knows where it is going, and you look around
export class Ride {
  scheme = 'swim'; camera = { dist: 5.2, up: .35, side: .2, lazy: .8, rest: .16, low: -1.2, high: 1.2, wide: 6, free: true, fov: 62 };
  constructor(W, a) { this.W = W; this.a = a; this.t = 0; }
  enter() { const m = this.W.me; this.t = 0; m.act = 'dive'; m.pivot = .95; this.k = 0; this.from = [m.x, m.y, m.z, m.ry, m.rx]; this.a.speed = 3.1; this.W.riding = this; }
  leave() { const m = this.W.me, s = this.W.swim, a = this.a; a.speed = this.slow || .95; m.tow = 0; this.W.riding = null; s.out = s.leap = false; this.W.after(0, () => { s.vx = sin(m.ry) * 1.6; s.vz = cos(m.ry) * 1.6; s.vy = .3; }); }
  update(dt, I) {
    const m = this.W.me, a = this.a, p = a.p, s = a.size, k = this.k = min(1, this.k + dt * 1.4), e = k * k * (3 - 2 * k), up = .47, back = -.48, sy = sin(a.ry), cy = cos(a.ry), pitch = a.rx, y = (a.y ?? p.y), x1 = p.x + sy * back * cos(pitch), y1 = y + up - sin(pitch) * back, z1 = p.z + cy * back * cos(pitch), F = this.from; m.x = F[0] + (x1 - F[0]) * e; m.y = F[1] + (y1 - .95 - F[1]) * e; m.z = F[2] + (z1 - F[2]) * e; m.ry = wrap(F[3] + wrap(a.ry - F[3]) * e); m.rx = F[4] + (PI / 2 - .10 + pitch - F[4]) * e; m.rz = a.bank * .8 * e; m.act = 'dive'; m.tow = e; m.tread = 0; m.pivot = .95; m.speed = .6; m.phase += dt * 2.4; this.t += dt; this.v = a.v;
    if (this.t > .8 && (I.pressed('up') || I.pressed('down'))) letGo(this.W); return { x: m.x, y: m.y + .95, z: m.z, ry: a.ry, speed: a.v, fast: .25, slope: pitch * .4 };
  }
}
function letGo(W) { if (!W.riding) return; W.board(W.swim, true); W.sound.play('bubble'); W.ui.say('<b>Off it goes,</b> in no hurry at all.', 4); }
function spots(W) {
  const S = W.spots, free = () => W.mover === W.swim, T = W.life.turtle.list[0]; W.ride = new Ride(W, T);
  S.add({ x: PLAZA.x, z: PLAZA.z, y: PLAZA.y, r: 5.2, tall: 5, label: () => held(W).length > 1 ? 'Set the stones in' : 'Set the stone in', when: () => free() && held(W).length > 0, use: () => setIn(W) });
  S.add({ get x() { return T.p.x; }, get z() { return T.p.z; }, get y() { return T.p.y - .95; }, r: 2.7, tall: 2.4, label: 'Hold on to the turtle', when: free, use: () => { W.board(W.ride); W.ui.say('<b>Hold tight.</b> It goes down past the wall to the ruins, and back.', 6); } });
  S.add({ get x() { return W.me.x; }, get z() { return W.me.z; }, r: 2, label: 'Let go', when: () => W.riding && W.riding.t > .8, use: () => letGo(W) });
  let i = -1; S.add({ x: BOAT.x, z: BOAT.z, y: -1.1, r: 3.6, tall: 1.1, label: 'Talk to the boat keeper', when: free, use: () => { const Q = W.quest, L = Q.items.filter(q => !q.got); W.keeper.happy = 1.6; W.sound.play('ui'); const s = W.awake ? ['Whole sea lit up last night. I didn\'t sleep. I didn\'t mind.', 'She\'s still down there, you know. Going round and round.'][++i % 2] : L.length ? TELL[L[++i % L.length].i] : 'All six? Then what are you doing up here?'; W.ui.say(`<b>Boat keeper:</b> "${s}"`, 7); } });
  S.add({ x: -13.2, z: -29.6, y: -23.5, r: 2.6, tall: 3, label: 'Look at the stone face', when: free, use: () => { W.sound.play('ui'); W.ui.say(W.awake ? 'You could swear the smile is wider than before.' : 'Somebody carved it smiling. It has been smiling at fish for a very long time.', 6); } }); void CLAM; void WRECK;
}
export const SONG = drift({ bpm: 52, root: 53, scale: [0, 2, 4, 7, 9], chords: [[0, 2, 4], [3, 5, 7], [1, 3, 5], [2, 4, 6]], hold: 2, low: 'bass', mid: 'bell', top: 'glass', k: .75, busy: .36 });
export function hear(W, on) { const S = W.sound; S.under(on); if (on) { S.drop('sea'); S.drop('wind'); S.loop('deep', 'deep', { k: .8 }); } else { S.drop('deep'); S.loop('sea', 'sea', { k: .7 }); S.loop('wind', 'wind', { k: .35 }); } }
