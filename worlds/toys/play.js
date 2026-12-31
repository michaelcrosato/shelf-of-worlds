// Your hands: walk into things to push them, pick one up, turn it, set it down level where the outline shows, or throw it. And the loose toys themselves.
import * as THREE from 'three';
import { Geo, random } from '../../engine/gfx/geo.js';
import { RUG, TOWER, RULER, onRug, SHELF } from './plan.js';
import { C, paint, wood, pale, block, reel, pencil, starShape } from './parts.js';
const { sin, cos, PI, max, min, abs, hypot, exp, atan2, round } = Math, clamp = (v, a, b) => max(a, min(b, v)), REACH = 1.5;
// ---- what lies about: blocks to build with, balls, marbles, reels, pencils that roll, draughts
export function toys(W) {
  const L = W.loose, T = W.mat({ tint: 1 }), rn = random(29), B = W.blocks = [], y0 = RUG.y, MARK = ['A', 'B', 'C', 'S', 'T'], COL = [C.red, C.blue, C.green, C.mustard, C.teal, C.coral, C.plum, C.sky], sets = MARK.map(() => []),
    put = (x, y, z, s, ry, i) => { const b = L.box({ x, y: y + s / 2, z, size: [s, s, s], ry, mat: 'wood', mass: s ** 3 * .8, tint: pale(COL[i % 8], .06), name: 'the block' }); b.size = s; b.block = true; b.asleep = true; B.push(b); sets[i % 5].push(b); return b; };
  // a small pyramid beside the ruler, a wall half finished, and more scattered over the rug
  const X = TOWER.x, Z = TOWER.z; let n = 0; for (let i = 0; i < 3; i++) put(X - 5.4 + i * 1.62, y0, Z + 3.4, 1.5, 0, n++); for (let i = 0; i < 2; i++) put(X - 4.6 + i * 1.62, y0 + 1.5, Z + 3.4, 1.5, 0, n++); put(X - 3.8, y0 + 3.0, Z + 3.4, 1.5, .3, n++);
    for (const [x, z, s, r] of [[X - .2, Z - 3.2, 1.5, .4], [X - 2.6, Z - 1.6, 1.5, 1.1], [8.4, 9.6, 1.5, .2], [6.6, 11.6, 1.2, .8], [-1.6, 11.8, 1.5, 1.2], [-4.4, 15.6, 1.2, .3], [-4.8, 11.2, 1.5, .9], [-5.0, 1.0, 1.5, .5], [-2.4, -.6, 1.2, 1.3], [7.2, -.4, 1.5, .1], [12.6, 1.4, 1.2, .7], [15.2, 6.8, 1.5, 1.0], [10.8, 12.2, 1.2, .2], [-3.0, -7.6, 1.5, .6],
    [3.8, -8.8, 1.2, 1.1], [18.6, 1.2, 1.5, .4], [-5.2, 4.0, 1.2, .9]]) put(x, y0, z, s, r, n++);
  W.around = [[23.2, 9.6], [22.8, 8.0]]; put(23.0, 0, 8.6, 1.5, .5, n++); put(-13.0, 0, -15.4, 1.5, .8, n++); sets.forEach((l, i) => l.length && L.show(W.R, T, geoOf(q => q.add(unit(MARK[i], i))), l, { parent: W.root }));
  // balls
  const ball = (x, y, z, r, mat, tint, name) => { const b = L.ball({ x, y: y + r, z, r, mat, tint, name }); b.ghost = true; b.asleep = true; return b; }, big = ball(-1.2, y0, 3.2, 1.25, 'rubber', [1, 1, 1], 'the ball'); big.mass;
    L.show(W.R, T, geoOf(q => { q.set({ l: 'rubber', c: [1, 1, 1], u: .5, r: -.45 }); q.sphere(1.25, 34, 22, 1, (u, v) => { const k = Math.floor(u * 6 + .001) % 3, e = abs(v - .5) > .42; return e ? [.92, .84, .66, 1] : [[.80, .12, .08, 1], [.92, .84, .66, 1], [.08, .34, .50, 1]][k]; }); }), [big], { parent: W.root }); const M = [];
    [[14.6, -4.2, C.sky], [13.9, -5.0, C.coral], [15.6, -5.2, C.mint], [-5.2, 9.0, C.yellow], [7.6, 14.4, C.rose], [-32.6 + 3, 24, C.teal], [22.9, -8.8, C.mint], [-22.4, 9.6, C.sky]].forEach(([x, z, c]) => M.push(ball(x, onRug(x, z) ? y0 : 0, z, .36, 'glass', pale(c, .15), 'the marble')));
    L.show(W.R, T, geoOf(q => { q.set({ l: 'plastic', c: [1, 1, 1], r: -.38 }); q.sphere(.36, 20, 14, 1, (u, v) => { const k = sin(u * PI * 4 + v * 6) * sin(v * PI); return k > .3 ? [1.6, 1.6, 1.6, 1] : [.62, .62, .62, 1]; }); }), M, { parent: W.root }); W.marbles = M;
  // reels of thread, draughts, two pencils
  const reels = [[-3.8, 20.4, C.teal], [19.0, -3.4, C.mustard], [20.8, -39.0, C.sky]].map(([x, z, c]) => { const b = L.post({ x, y: (z < -30 ? 15 : y0) + .55, z, r: .62, h: 1.1, mat: 'wood', tint: c, name: 'the reel' }); b.asleep = true; return b; });
    L.show(W.R, T, geoOf(q => { q.set({ l: 'fabric', c: [1, 1, 1], u: 1.4 }); q.push(0, -.40, 0).cyl(.52, .52, .80, 22, 0).pop(); q.set(wood([.62, .52, .40], { u: .8 })); for (const s of [-1, 1]) q.push(0, s * .47 - .08, 0).cyl(.62, .62, .16, 24).pop(); }), reels, { parent: W.root });
    const DR = [[-4.4, -4.6], [-4.4, -4.6], [-4.3, -4.7], [-6.6, -5.8], [-5.6, -7.4], [17.6, 11.4]].map(([x, z], i) => { const b = L.post({ x, y: y0 + .14 + (i < 3 ? i * .28 : 0), z, r: .56, h: .28, mat: 'paint', tint: i % 2 ? [.9, .8, .6] : [.55, .08, .05], name: 'the draught' }); b.asleep = true; return b; });
    L.show(W.R, T, geoOf(q => { q.set(paint([1, 1, 1])); q.push(0, -.14, 0).lathe([[.001, .02], [.50, 0], [.56, .05], [.56, .23], [.50, .28], [.40, .25], [.34, .28], [.001, .28]], 26, { keep: 1 }).pop(); q.push(0, .142, 0, 0, -PI / 2).extrude(starShape(.24), .004, { back: false, sides: false }).pop(); }), DR, { parent: W.root });
    const PC = [[17.4, 14.6, 1.2, C.yellow], [-19.0, -12.0, .3, C.red]].map(([x, z, r, c]) => { const b = L.post({ x, y: (onRug(x, z) ? y0 : 0) + .2, z, r: .2, h: 6.2, ry: r, rz: PI / 2, mass: 1.1, mat: 'wood', roll: .5, tint: c, name: 'the pencil' }); b.asleep = true; return b; });
    PC.forEach((b, i) => L.show(W.R, T, geoOf(q => { q.push(0, 0, 0, 0, 0, PI / 2); pencil(q, 6.2, [C.yellow, C.red][i], .2); q.pop(); }), [Object.assign(b, { tint: [1, 1, 1] })], { parent: W.root })); void reel; void rn; void SHELF; void atan2;
}
const geoOf = f => { const q = new Geo(101); f(q); return q.geometry(); }, unit = (mark, i) => { const g = block(1, mark, 1 + i % 3); return g; };

// ---- the hands
export class Hands {
  constructor(W) { this.W = W; this.b = null; this.turns = 0; this.t = 0; this.press = false; this.cool = 0; this.out = this.outline(); this.out.m.layers.set(1 + W.who.n); this.spot = W.spots.add({ x: 0, z: 0, y: 0, r: 3, tall: 3, when: () => W.hands === this && !!this.can && W.mover === W.feet, label: () => 'Pick up ' + (this.can?.piece?.name || this.can?.name || 'it'), use: () => this.take(this.can) }); }
  // soft lines round where things go: seven boxes, one for each gap in the chain and one for what you hold
  outline() { const n = this.n = 7, g = new THREE.InstancedBufferGeometry(), b = new THREE.BoxGeometry(1, 1, 1); g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); g.setIndex(b.index);
    const P = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), S = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); P.setUsage(THREE.DynamicDrawUsage); S.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', P); g.setAttribute('aS', S); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uGain: this.W.R.U.uGain, uTime: this.W.R.U.uTime },
    vertexShader: 'in vec4 aP,aS; out vec3 vQ,vN,vS; out float vA; void main(){ vec3 p=position*aS.xyz; float c=cos(aP.w),s=sin(aP.w); vec3 w=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+aP.xyz; vQ=p; vN=abs(normal); vS=aS.xyz; vA=aS.w; gl_Position=aS.w>.01?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.); }',
    fragmentShader: 'precision highp float; in vec3 vQ,vN,vS; in float vA; uniform float uGain,uTime; out vec4 o; void main(){ vec3 e=vS*.5-abs(vQ); e+=vN*9.; float d=min(e.x,min(e.y,e.z)); float l=smoothstep(.075,.02,d); float dash=.55+.45*step(.5,fract((vQ.x+vQ.y+vQ.z)*1.6-uTime*.5)); float a=(l*dash*1.1+.07)*vA; o=vec4(vec3(.55,1.,.82)*a*uGain*1.3,1.); }' }));
    m.frustumCulled = false; m.renderOrder = 17; this.W.R.fx.add(m); return { P, S, m }; }
  mark(i, x, y, z, ry, w, h, d, a) { const { P, S } = this.out; P.setXYZW(i, x, y, z, ry); S.setXYZW(i, w + .06, h + .06, d + .06, a); P.needsUpdate = S.needsUpdate = true; }
  ok(b) { return b.im > 0 && !b.held && !b.off && !b.kin && !b.fixed && (!b.chain) && b.mass < 9; }
  // the nearest thing worth picking up
  look() {
    const W = this.W, me = W.me, L = W.loose; let best = null, bd = 1e9; if (this.b || this.cool > 0 || W.mover !== W.feet || me.busy) { this.can = null; return; } const fx = sin(me.ry), fz = cos(me.ry);
      for (const b of L.list) { if (!this.ok(b) || abs(b.x - me.x) > 3.4 || abs(b.z - me.z) > 3.4 || b.y > me.y + 3.4 || b.y + b.ay < me.y - .6) continue; const g = L.gap(b, me.x, me.z, me.y, me.y + 2.2), dx = b.x - me.x, dz = b.z - me.z, d = hypot(dx, dz) || .01, f = (dx * fx + dz * fz) / d;
      if (hypot(L.near[0] - me.x, L.near[2] - me.z) > REACH || g > 8 && b.y > me.y + 3) continue; if (W.feet.ground && L.top(me.x, me.z, me.y + .1) > me.y - .3 && L.on === b) continue; const q = d * (1.5 - f * .7) - (b.piece ? 1.2 : 0) + abs(b.y - me.y - .8) * .35 - (b === this.can ? .3 : 0); if (q < bd) { bd = q; best = b; } } this.can = best;
      if (best) { /* a piece of the chain wins over a sofa beside it */ const p = best.piece ? .02 : 1; this.spot.x = me.x + (best.x - me.x) * p; this.spot.z = me.z + (best.z - me.z) * p; this.spot.y = clamp(best.y, me.y - 2, me.y + 2); }
  }
  take(b) {
    const W = this.W; if (!b || this.b) return; W.loose.stir(b.x, b.y, b.z, b.rad * .3 + .5, b); this.b = W.hold = b; b.wake(); b.held = true; b.stop(); W.loose.forget(b); this.turns = 0; this.t = 0; this.press = true; this.lift = 0; this.from = [b.x, b.y, b.z]; W.me.hold = 'box'; W.feet.scheme = 'carry'; W.input.scheme('carry');
      W.input.touch.context?.('use', 'Put it down'); W.sound.play('ok'); W.input.rumble(.2, .3, 60); const k = clamp(1 - b.mass / 16, .55, 1); W.feet.o.sprint = this.W.pace[2] * k; W.feet.o.run = this.W.pace[1] * k; if (b.piece && !this.told?.has(b.piece.id)) { (this.told ||= new Set()).add(b.piece.id); W.onPiece?.(b); } W.goal(); }
  free() { const W = this.W, b = this.b; this.b = W.hold = null; W.me.hold = ''; W.feet.scheme = 'walk'; if (W.mover === W.feet) W.input.scheme('walk'); W.feet.o.sprint = W.pace[2]; W.feet.o.run = W.pace[1]; this.cool = .25; W.ui.prompt('use', ''); if (b) { b.held = false; b.keep(); } W.goal(); return b; }
  // how the thing is held: which way round it stands
  pose(b) { return b.kind === 2 && b.piece ? [0, PI / 2] : b.piece?.id === 'red' ? [0, 0] : [0, 0]; }
  size(b) { return b.kind === 2 ? b.piece ? [b.hy * 2, b.r * 2, b.r * 2] : [b.r * 2, b.hy * 2, b.r * 2] : [b.hx * 2, b.hy * 2, b.hz * 2]; }
  // where it would land: level, turned to match its neighbours, and square on top of a block if it is nearly there
  target() {
    const W = this.W, b = this.b, me = W.me, [w, h, d] = this.size(b), S = W.space, L = W.loose; let ry = me.ry + this.turns * PI / 4; const far = .62 + max(w, d) * .5 + .28, p = { x: me.x + sin(me.ry) * far, z: me.z + cos(me.ry) * far }; let near = null, nd = 1.15;
      for (const o of W.blocks) { if (o === b || o.held || o.up < .95 && abs(o.R[3]) < .95 && abs(o.R[5]) < .95) continue; const e = hypot(o.x - p.x, o.z - p.z); if (e < nd && o.y + o.ay < me.y + 3.4) { const y = o.y + o.ay + (near ? 0 : 0); if (!near || y > near.y + near.ay) { near = o; } } }
    const yaw = o => { const R = o.R; let a = atan2(R[2], R[0]); return abs(R[0]) + abs(R[6]) < .2 ? atan2(-R[7], R[1]) : atan2(-R[6], R[0]); }; let y;
      if (near && b.block) { p.x = near.x; p.z = near.z; const base = yaw(near) + this.turns * PI / 4; ry = base; y = near.y + near.ay; } else { const q = PI / 4; ry = round(ry / q) * q; W.push0(p, max(w, d) * .5, me.y + .1, h, .3); y = -9; const c = cos(ry), s = sin(ry);
      for (const [a, e] of [[0, 0], [.42, .42], [-.42, .42], [.42, -.42], [-.42, -.42]]) { const x = p.x + c * a * w + s * e * d, z = p.z - s * a * w + c * e * d; y = max(y, W.ground(x, z, me.y + 2.4), L.top(x, z, me.y + 2.9, b)); } } return { x: p.x, y: y + h / 2 + .005, z: p.z, ry, w, h, d, on: near };
  }
  put() { const b = this.b, t = this.target(), W = this.W, [, rz] = this.pose(b); this.free(); W.loose.place(b, t.x, t.y, t.z, t.ry, false, 0, rz); b.wake(); W.sound.play(b.mat === 'glass' ? 'clink' : 'knock', { x: t.x, y: t.y, z: t.z, f: 760 - b.mass * 60, k: .7 }); W.input.rumble(.2, .15, 50); W.placed?.(b, t); }
  throw(k) { const b = this.b, W = this.W, me = W.me, s = sin(me.ry), c = cos(me.ry); const x = b.x, y = b.y + .25, z = b.z; this.free(); b.wake(); b.x = x; b.y = y; b.z = z; const v = (6.5 + 9 * k) * clamp(1.15 - b.mass * .06, .6, 1.1); b.vx = s * v + W.feet.vx * .5; b.vz = c * v + W.feet.vz * .5; b.vy = 4 + 3.6 * k; b.wx = c * 5 * k; b.wz = -s * 5 * k;
    b.flown = W.t; W.sound.play('jump', { k: 1.2 }); W.input.rumble(.4, .2, 80); me.act = 'point'; W.after(.22, () => { if (me.act === 'point') me.act = ''; }); }
  before(dt) {
    const W = this.W, I = W.input; this.cool = max(0, this.cool - dt); if (!this.b) { this.look(); return; } if (W.mover !== W.feet) { this.put(); return; } if (I.pressed('turn')) { this.turns++; W.sound.play('tick'); I.eat('turn'); } const down = I.held('use');
      if (I.pressed('use')) { I.eat('use'); this.press = false; this.t = .0001; this.tap = !down; } if (this.t > 0) { if (down) this.t += dt; else { const t = this.t; this.t = 0; if (t > .34) this.throw(clamp((t - .34) / .7, 0, 1)); else { const g = this.fits(); if (g) this.fitIt(); else this.put(); } } } }
  // a chain knocked over on the way there is no reason to wait: it stands up again as the piece goes in
  fits() { const b = this.b, W = this.W; return b?.piece && W.chain.state !== 'run' && W.chain.gapNear(b, W.me.x, W.me.z, W.me.y + 1); }
  fitIt() { const b = this.free(); b.held = false; if (this.W.chain.state === 'mess') this.W.chain.restore(); this.W.quest.take(this.W.quest.items[b.piece.i]); }
  // after everything has moved: the thing in your arms, the outlines, the words on the button
  update(dt) {
    const W = this.W, me = W.me, b = this.b, G = W.chain.gaps; for (let i = 0; i < 6; i++) { const p = W.chain.pieces[i], g = G[i], mine = b === p, d = hypot(g[0] - me.x, g[2] - me.z), a = p.fitted ? 0 : mine ? 1 : clamp((22 - d) / 10, 0, .55); this.mark(i, g[0], g[1], g[2], g[3], g[4], g[5], g[6], a * (.8 + .2 * sin(W.t * 3 + i)));
      } if (!b) { this.mark(6, 0, -9, 0, 0, 1, 1, 1, 0); return; }
    const t = this.target(), k = 1 - exp(-dt * 14); this.lift = min(1, (this.lift || 0) + dt * 5);
      const [w, h, d] = this.size(b), [, rz] = this.pose(b), out = .30 + max(w, d) * .32 + (h > 2 ? .05 : 0), hy = me.y + 1.06 + (h < 1.2 ? 0 : (h - 1.2) * .32) + .03 * sin(me.phase * 2) * min(1, me.speed), x = me.x + sin(me.ry) * out, z = me.z + cos(me.ry) * out, e = this.lift; const wide = w > 3 || d > 3; b.x = this.from[0] + (x - this.from[0]) * e;
      b.y = this.from[1] + (hy - this.from[1]) * e; b.z = this.from[2] + (z - this.from[2]) * e; b.turn(0, me.ry + (this.sw ?? 0), rz); this.sw = (this.sw ?? 0) + (this.turns * PI / 4 - (this.sw ?? 0)) * k; b.dirty = true; void wide; const fit = this.fits(), hold = this.t > .34; this.mark(6, t.x, t.y, t.z, t.ry, t.w, t.h, t.d, fit || hold ? 0 : .75);
      W.ui.prompt('use', fit ? 'Fit ' + b.piece.name : hold ? 'Let go to throw' : 'Put it down, hold to throw'); }
}
// ---- walking into things
export function shove(W, dt) {
  const L = W.loose, me = W.me, F = W.feet; if (W.mover !== F) return; const y = me.y, r = .40, vx = F.vx, vz = F.vz; if (F.shX === me.x && F.shZ === me.z && F.shY === y && !vx && !vz && !L.awake) return; F.shX = me.x; F.shZ = me.z; F.shY = y; /* nobody moves: nothing to push */
    for (const b of L.list) { if (b.held || b.off || b.kin || b.fixed || b === W.hold) continue; if (abs(b.x - me.x) > b.ax + r || abs(b.z - me.z) > b.az + r || b.y - b.ay > y + 1.7 || b.y + b.ay < y + .10) continue; if (b.hinge) continue; if (b.flown && W.t - b.flown < .4) continue; const low = b.y + b.ay < y + .46 && b.kind !== 1;
    if (low && b.rad > .5) continue; const d = L.gap(b, me.x, me.z, y + .12, y + 1.6); if (d >= r) continue; const N = L.near; let nx = me.x - N[0], nz = me.z - N[2], l = hypot(nx, nz); if (l < 1e-4) { nx = me.x - b.x; nz = me.z - b.z; l = hypot(nx, nz) || 1; } nx /= l; nz /= l;
    const over = r - d, m = b.mass, into = -(vx * nx + vz * nz), share = 1 / (1 + m / 4.5);
    if (into > 0) { const vb = -(b.vx * nx + b.vz * nz), want = into * share * (b.kind === 1 ? 1.35 : 1.05), j = clamp((want - vb) * m * .7, 0, 2.6);
    if (j > .001) { const hy = b.chain ? b.y + b.ay * .55 : b.y; b.knock(-nx * j, 0, -nz * j, N[0], hy, N[2]); if (j > .5 && W.t - (W.pushT || 0) > .3) { W.pushT = W.t; W.input.rumble(.08, .16, 60); } } } const p = { x: me.x + nx * over, z: me.z + nz * over }; W.push0(p, r * .7, y); me.x = p.x; me.z = p.z;
    if (into > 0) { const cut = into * (1 - share) * .55; F.vx += nx * cut; F.vz += nz * cut; } }
  // riding on something that moves, and standing on something that tips
  if (F.ground) { const h = L.top(me.x, me.z, me.y + .2), b = L.on; if (b && h > me.y - .25) { if (b.kin && !b.asleep) { me.x += b.vx * dt; me.z += b.vz * dt; me.ry += b.wy * dt; } else if (!b.asleep && b.im) b.knock(0, -1.2 * dt * 8, 0, me.x, h, me.z); } }
}
// ---- the tower: how high the blocks stand, against the ruler
export function tower(W) {
  let best = 0, n = 0; for (const b of W.blocks) { if (b.held || !b.asleep && b.still < .25 || !onRug(b.x, b.z)) continue; let c = b, k = 1, guard = 0;
    while (guard++ < 24) { if (c.y - c.ay < RUG.y + .12) break; let u = null; for (const o of W.blocks) if (o !== c && !o.held && abs(o.y + o.ay - (c.y - c.ay)) < .14 && abs(o.x - c.x) < o.ax + c.ax && abs(o.z - c.z) < o.az + c.az && (!u || o.y > u.y)) u = o; if (!u) { k = 0; break; } c = u; k++;
    } if (k > 1 && b.y + b.ay - RUG.y > best) { best = b.y + b.ay - RUG.y; n = k; } } return { h: best, n };
}
void RULER; void TOWER;
