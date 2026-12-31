// The sky close to you: small birds that come along for a while, scraps of cloud that part as you fly through and leave you wet, seeds on the wind, a storm a long way off that never gets here,
// and people at the edges of the islands who wave as you go by.
import * as THREE from 'three';
import { birdGeo } from '../../engine/kit/critters.js';
import { fx, quad } from './air.js';
import { ISLES, isle, rim, height, SEA, sm } from './plan.js';
const { sin, cos, max, min, abs, hypot, atan2, PI, exp, random: luck } = Math, ease = (dt, k) => 1 - exp(-dt * k), wrap = a => atan2(sin(a), cos(a));
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3();

// ---- birds: seven of them, from nowhere in particular. They like steady flying, and scatter if you dive or bump into something
class Company {
  constructor(W) { this.W = W; const m = W.R.surface(W.tex, { wag: [.62, 15, 0, 0], bump: .5, rim: 0 }), n = this.n = 7, q = this.q = new THREE.InstancedMesh(birdGeo('gull'), m, n); q.frustumCulled = false; q.visible = false; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    W.R.add(q, { actor: true, cast: false }); this.L = Array.from({ length: n }, (_, i) => ({ i, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ry: 0, r: 0 })); this.calm = 0; this.on = false; this.t = 0; }
  update(dt) {
    const W = this.W, w = W.wing, up = W.mover === w && !w.gust && w.y > SEA + 40, t = this.t += dt; if (up && w.v < 27 && abs(w.roll) < .95 && !(w.hurt > 0)) this.calm += dt; else if (w.hurt > 0 || !up) this.calm = 0; else this.calm = max(0, this.calm - dt * 2); const s = sin(w.ry), c = cos(w.ry);
    if (!this.on && this.calm > 5) { this.on = true; this.stay = 0; for (const b of this.L) { const e = b.i % 2 ? 1 : -1; b.x = w.x - s * (24 + b.i * 2) + c * e * (16 + b.i); b.y = w.y - 14 + b.i; b.z = w.z - c * (24 + b.i * 2) - s * e * (16 + b.i); b.vx = w.vx; b.vy = 4; b.vz = w.vz;
      } W.sound.play('gull', { x: this.L[0].x, z: this.L[0].z, k: .5 }); } if (!this.on) { this.q.visible = false; return; }
    this.stay += dt; if (this.stay > 3 && this.calm > 5 && !this.told && !W.trial?.on) { this.told = 1; W.tell('birds'); } const off = !up || this.stay > 26 || this.calm <= 0; if (off && !this.away) { this.away = 1; this.gone = 0; } if (this.away) { this.gone += dt;
      if (this.gone > 5) { this.on = false; this.away = 0; this.calm = -9; return; } }
    // each keeps a place of its own in a loose line off one wing tip or the other, slides about in it, and looks where it is going
    const a = this.q.instanceMatrix.array; for (const b of this.L) { const i = b.i, e = i % 2 ? 1 : -1, k = (i + 1) >> 1; let tx, ty, tz; if (this.away) { const q = i * 1.3 + 1; tx = b.x + cos(q) * 30 + s * 12; ty = b.y + 6 + i; tz = b.z + sin(q) * 30 + c * 12;
      } else { const l = e * (6.6 + k * 1.5) + 1.2 * sin(t * .7 + i * 2), f = 3.4 - k * 2.2 + 1.6 * sin(t * .43 + i), h = .5 + .9 * sin(t * .9 + i * 1.7); tx = w.x + c * l + s * f; ty = w.y + h; tz = w.z - s * l + c * f;
      } const g = this.away ? .8 : 3.2, vx = (this.away ? 0 : w.vx + w.wx) + (tx - b.x) * g, vy = (this.away ? 0 : w.vy + w.wy) + (ty - b.y) * g, vz = (this.away ? 0 : w.vz + w.wz) + (tz - b.z) * g, p = ease(dt, 3.5); b.vx += (max(-46, min(46, vx)) - b.vx) * p; b.vy += (max(-20, min(20, vy)) - b.vy) * p;
      b.vz += (max(-46, min(46, vz)) - b.vz) * p; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const ry = atan2(b.vx, b.vz), d = wrap(ry - b.ry); b.ry = wrap(b.ry + d * ease(dt, 7)); b.r += (max(-.9, min(.9, -d * 6)) - b.r) * ease(dt, 4); E.set(-atan2(b.vy, hypot(b.vx, b.vz)) * .7, b.ry, b.r);
      M.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(E), S.setScalar(1.35)); M.toArray(a, i * 16); } this.q.instanceMatrix.needsUpdate = true; this.q.visible = true; }
}
// ---- scraps of cloud, five soft lumps each. In the cloud itself there are more of them, and closer
class Scraps {
  constructor(W) {
    this.W = W; const few = W.R.quality.lod < .7, n = this.n = few ? 9 : 15, m = this.m = 5, g = quad(); this.L = Array.from({ length: n }, (_, i) => ({ i, x: 0, y: -999, z: 0, r: 4, k: 0, gone: 0, at: 9 })); this.p = new THREE.InstancedBufferAttribute(new Float32Array(n * m * 4), 4);
      this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * m * 2), 2); g.setAttribute('aP', this.p); g.setAttribute('aC', this.c); g.instanceCount = n * m;
      this.J = Array.from({ length: n * m }, (_, i) => { const a = i * 2.4, q = (i % m) / m; return [cos(a) * q * 1.2, (luck() - .5) * .4, sin(a) * q * 1.2, .55 + .5 * luck()]; });
    this.mesh = fx(W.R, g, {}, 'in vec4 aP; in vec2 aC; out vec2 vQ; out vec3 vC; void main(){ vec4 v=viewMatrix*vec4(aP.xyz,1.); float d=-v.z; v.xy+=position.xy*aP.w*vec2(1.25,.8); vQ=position.xy; vC=vec3(aC.x*smoothstep(1.5,9.,d)*smoothstep(260.,150.,d),aC.y,aP.w); gl_Position=vC.x>.003?projectionMatrix*v:vec4(2.,2.,2.,1.); }', 'in vec2 vQ; in vec3 vC; out vec4 o; void main(){ float r=length(vQ); if(r>1.) discard; float n=fbm(vQ*1.7+vC.y*17.)*.7+vn(vQ*5.2+vC.y*9.)*.3; float a=smoothstep(1.,.15,r)*smoothstep(.22,.72,n)*vC.x; float up=.5+.5*vQ.y; o=vec4((uSunCol*(.16+.22*up)+uSkyUp*(.45+.35*up)+uSkySide*.25)*a*uGain,a); }', 19);
      this.t = 0; this.wet = 0; }
  // a new place for one: ahead of you, off to a side, and never inside an island
  place(q, w, near) { const deep = w.y < SEA + 44, W = this.W; for (let i = 0; i < 6; i++) { const f = near ? 30 + luck() * 150 : 120 + luck() * 60, l = (luck() - .5) * (deep ? 60 : 110), c = cos(w.ry), s = sin(w.ry), y = w.y + (luck() - .5) * (deep ? 14 : 34); q.x = w.x + s * f + c * l;
    q.z = w.z + c * f - s * l; q.y = max(SEA + 12, y); if (W.space.solid(q.x, q.y, q.z) > 9) break; q.y = -999; } q.r = 3 + luck() * (deep ? 5 : 3.6); q.gone = 0; q.k = 0; }
  update(dt) {
    const W = this.W, w = W.wing, up = W.mover === w, me = up ? w : W.R.camera.position; this.wet = max(0, this.wet - dt); if (!up && this.L.every(q => q.k < .02)) { this.mesh.visible = false; return; } this.mesh.visible = true;
      const P = this.p.array, A = this.c.array, m = this.m, deep = me.y < SEA + 44 ? 1 : .62;
    for (const q of this.L) { const dx = q.x - w.x, dy = q.y - w.y, dz = q.z - w.z, d = hypot(dx, dy, dz), back = dx * sin(w.ry) + dz * cos(w.ry) < -24; if (up && (q.y < -900 || d > 230 || back || q.gone > 1.3)) this.place(q, w, W.t < 3 || q.at === 9); q.at = 0;
      q.k += ((up ? 1 : 0) - q.k) * ease(dt, .9); q.x += W.R.U.uWind.value.x * dt * .6; if (up && !q.gone && d < q.r + 1.8) { q.gone = .001; this.wet = 1.8; W.sound.play('whoosh', { k: .35 }); W.input.rumble(.08, .22, 90); q.vx = w.vx * .22; q.vz = w.vz * .22; W.tell('scrap'); } if (q.gone) q.gone += dt;
      const g = min(1, q.gone / 1.3), o = 1 + g * 1.7; for (let j = 0; j < m; j++) { const i = q.i * m + j, J = this.J[i], h = i * 4; P[h] = q.x + J[0] * q.r * o + (q.vx || 0) * q.gone; P[h + 1] = q.y + J[1] * q.r * o; P[h + 2] = q.z + J[2] * q.r * o + (q.vz || 0) * q.gone;
      P[h + 3] = q.r * J[3] * (1 + g * .5); A[i * 2] = q.k * (1 - g) ** 1.5 * deep * .8; A[i * 2 + 1] = (i * .37) % 1; } }
    // drops off the back edge of the wing for a moment afterwards
    if (this.wet > 0 && up && (this.dr = (this.dr || 0) - dt) < 0) { this.dr = .035; const l = (luck() - .5) * 8.6, c = cos(w.ry), s = sin(w.ry);
      W.puffs.burst(w.x + c * l - s * 1.2, w.y + 1.3 - abs(l) * .05 + l * -sin(w.roll) * .9, w.z - s * l - c * 1.2, { n: 1, wide: .1, tall: .05, sp: .3, up: -2.4, size: .035, grow: .1, a: 1, c: [1.7, 1.8, 2.0], life: .55, vx: w.vx * .72, vz: w.vz * .72 }); }
    this.p.needsUpdate = this.c.needsUpdate = true; }
}
// ---- seeds: each a tuft of down with its seed below, in a box that goes along with you
function seeds(W) { const n = W.R.quality.lod < .7 ? 34 : 60, g = quad(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = luck(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  return fx(W.R, g, {}, /* glsl */`in vec4 aR; out vec2 vQ; out float vA; void main(){ vec3 B=vec3(56.,34.,56.),w=vec3(1.6,.28*sin(uTime*.5+aR.w*6.3)-.10,.6)*uTime*(.7+.6*aR.w),c=cameraPosition; vec3 p=c+mod(aR.xyz*B*7.+w-c,B)-B*.5; p.x+=sin(uTime*.8+aR.w*20.)*.6; float d=length(p-c),s=max(.10+.05*aR.w,d*.0020); vec4 v=viewMatrix*vec4(p,1.); float t=.35*sin(uTime*1.3+aR.x*30.); vec2 q=position.xy*s; v.xy+=mat2(cos(t),sin(t),-sin(t),cos(t))*q; vQ=position.xy; vA=smoothstep(2.,4.5,d)*smoothstep(27.,17.,d); gl_Position=projectionMatrix*v; }`, 'in vec2 vQ; in float vA; out vec4 o; void main(){ vec2 q=vQ-vec2(0.,.35); float r=length(q),a=atan(q.x,q.y); float ray=pow(abs(cos(a*6.5)),10.)*smoothstep(.62,.55,r)*smoothstep(.05,.12,r)*step(-.35,q.y)*(.4+.6*r/.6); float tip=smoothstep(.10,.0,abs(r-.56))*.5*step(-.1,q.y); float st=smoothstep(.035,.0,abs(vQ.x))*step(vQ.y,.35)*step(-.75,vQ.y); float sd=smoothstep(.13,.08,length((vQ-vec2(0.,-.80))*vec2(1.,.6))); float k=(ray*.8+tip+st*.6)*vA; vec3 col=(uSunCol*.42+uSkyUp*.8); o=vec4(col*k*uGain+vec3(.10,.06,.03)*sd*vA*uGain,max(k*.6,sd*vA)); }', 21);
    }
// ---- a storm at the end of the world: one great dark cloud with lightning walking about inside it. You see it, and some time later you hear it
class Storm {
  constructor(W) { this.W = W; this.u = { uF: { value: new THREE.Vector4(0, 0, 0, 0) }, uK: { value: 1 } }; const g = quad(); g.instanceCount = 1; this.at = [1900, 60, -1150]; const [x, y, z] = this.at, l = hypot(x, z);
    this.mesh = fx(W.R, g, this.u, `out vec2 vQ; void main(){ vec3 c=vec3(${x}.,${y}.,${z}.); vec3 X=vec3(${(-z / l).toFixed(4)},0.,${(x / l).toFixed(4)}); vec3 p=c+X*position.x*980.+vec3(0.,1.,0.)*(position.y*400.+150.); vQ=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, /* glsl */`in vec2 vQ; uniform vec4 uF; uniform float uK; out vec4 o; void main(){ vec2 q=vQ; float h=q.y*.5+.5; float w=mix(.50,.96,smoothstep(.55,.92,h))*(1.-.35*smoothstep(.0,.30,h)*smoothstep(.62,.40,h)); float n=fbm(q*vec2(3.2,3.)+3.)*.65+fbm(q*vec2(8.,7.)+9.)*.35; float e=w-abs(q.x)+(n-.5)*.62; float top=.93-h+(n-.5)*.34*(1.-abs(q.x)*.5),a=smoothstep(.02,.16,e)*smoothstep(.0,.09,top)*smoothstep(.02,.24,h); if(a<.01) discard;
      vec3 dk=uSkySide*.13+uSkyUp*.17,lt=uSunCol*.13+uSkySide*.16; float lit=smoothstep(.35,.75,n+.25*q.x*-1.+.35*h); vec3 col=mix(dk*vec3(.62,.66,.84),dk+lt*.5,lit*.8); float r=length((q-uF.xy)*vec2(1.6,1.)); col+=vec3(1.25,1.15,1.7)*uF.z*(exp(-r*r*9.)*1.6+exp(-r*3.)*.25)*(.4+n)*uK;
        o=vec4(col*uGain*a*.92,a*.92); }`, 2); this.next = 4; this.heard = []; }
  update(dt) { const W = this.W, f = this.u.uF.value, dusk = W.dusk || W.night || 0; this.u.uK.value = .7 + 1.1 * dusk; this.next -= dt; if (this.next < 0) { this.next = (W.cup.now?.D ? 3.5 : 9) + luck() * 9; f.x = (luck() - .5) * 1.1; f.y = -.35 + luck() * .7; this.b = 1;
    this.n = 2 + (luck() * 3 | 0); this.heard.push(4 + luck() * 2); } if (this.b > 0) { this.b -= dt * 2.2; f.z = max(0, this.b) ** 2 * (.55 + .45 * sin(this.b * 21 * this.n)); } else f.z = 0; for (let i = this.heard.length - 1; i >= 0; i--) if ((this.heard[i] -= dt) < 0) { this.heard.splice(i, 1);
    W.sound.play('thunder', { x: W.me.x + 60, z: W.me.z - 40, k: .22 + .2 * dusk }); } }
}
// ---- islanders who happened to be standing at the edge. They wave, and during a race they jump up and down
const EDGE = [['falls', -2.5, 0], ['falls', 1.0, 1], ['arch', .4, 2], ['arch', 2.7, 3], ['farm', -.35, 0], ['town', 1.9, 1], ['town', 3.6, 2], ['hut', -1.15, 3], ['hut', -2.1, 1]];
const WEAR = [{ body: 'dress', hair: 'pony', top: [.08, .34, .38], accent: [.86, .54, .14], apron: 1 }, { body: 'tee', legs: 'pants', hair: 'short', stripe: 1, top: [.92, .84, .70], trim: [.08, .12, .26], pants: [.15, .22, .36] }, { body: 'hoodie', legs: 'pants', hair: 'short', top: [.26, .36, .18], trim: [.92, .84, .70], pants: [.08, .12, .26], hat: 'beanie', accent: [.66, .14, .09] }, { body: 'shirt', legs: 'pants', hair: 'curly', top: [.62, .26, .12], pants: [.70, .56, .38], bag: 'backpack', accent: [.08, .34, .38] }];
class Edges {
  constructor(W) { this.W = W;
    this.L = EDGE.map(([id, a, k]) => { const I = isle[id]; let r = rim(I, I.x + cos(a), I.z + sin(a)) - 1.7, x, z; for (let i = 0; i < 9; i++, r -= .7) { x = I.x + cos(a) * r; z = I.z + sin(a) * r; if (W.space.solid(x, height(x, z) + 1.1, z) > .5) break; } const p = W.crowd.person({ ...WEAR[k], at: { x, z, y: W.space.floor(x, z, 90), ry: PI / 2 - a, size: .95 + luck() * .1 } }); p.home = p.ry; p.w = 0; return p; });
    for (const k in W.talk) W.talk[k].w ??= 0; }
  update(dt) { const W = this.W, w = W.wing, up = W.mover === w, race = W.cup.now && W.cup.going, T = this.all ||= [...this.L, ...['farm', 'falls', 'arch', 'town', 'peak', 'tree', 'master'].map(k => W.talk[k])]; if (W.dining) return; for (const p of T) { p.w -= dt;
    const d = up ? hypot(p.x - w.x, p.y - w.y, p.z - w.z) : 999, own = this.L.includes(p); if (d < 80 && p.w < 0 && !p.act) { p.act = 'wave'; p.w = 14; p.till = 2.6 + luck(); if (d < 45) { W.sound.play('cheer', { x: p.x, z: p.z, k: .22 }); if (!W.trial?.on) W.tell('waved'); } if (!own) p.back = p.ry;
    } if (p.till > 0) { p.till -= dt; if (up) p.ry += wrap(atan2(w.x - p.x, w.z - p.z) - p.ry) * ease(dt, 4); if (p.till <= 0) { if (p.act === 'wave') p.act = ''; if (!own) p.ry = p.back; } } else if (own) p.ry += wrap(p.home - p.ry) * ease(dt, 1.5); if (own) p.happy = race && d < 160 ? 1 : 0; } }
}
export function* nearby(W) { W.company = new Company(W); W.scraps = new Scraps(W); seeds(W); yield; W.storm = new Storm(W); }
export function edges(W) { W.edges = new Edges(W); }
export function nearStep(W, dt) { W.company.update(dt); W.scraps.update(dt); W.storm.update(dt); W.edges.update(dt); }
void ISLES; void sm;
