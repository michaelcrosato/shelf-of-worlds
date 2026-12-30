// The weather of a storm: driving rain, curtains of it that cross the water, spray torn off the waves, drops on the glass, and lightning with thunder after it.
//
//   const Q = new Squall(R, { wind: [x, z], sea, beam: { y, r } });      // built with the world, costs nothing until it is wanted
//   Q.set(k)                                                       // how much of a storm, 0 .. 1
//   Q.update(dt, camera, { quiet, busy })                          // quiet: no flicker and no shaking, for whoever asked for calmer pictures. busy: the sky is changing, no lightning now
//   Q.burst(x, y, z, vx, vy, vz, n, size)                          // a cloud of spray thrown up. Small drops are sea.spray
//   Q.splash(n)                                                    // water on the glass
//   Q.strike({ yaw, seconds })                                     // lightning, over there. Q.heard(seconds, strike) is called when its thunder arrives
import * as THREE from 'three';
import { COMMON } from './glsl.js';
import { shower } from './weather.js';
const { sin, cos, max, min, hypot, exp, PI, random } = Math, TAU = PI * 2, rnd = (a, b) => a + (b - a) * random();
const quad = (v = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const PRE = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, ADD = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const LIT = ['uTime', 'uGain', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack'], HEAD = 'uniform vec3 uSunCol,uSkyUp,uSkySide,uSkyBack; uniform float uGain;';

export class Squall {
  constructor(R, o = {}) {
    this.R = R; this.o = o; this.k = 0; this.dim = (o.dim ?? 1).toFixed(2); /* dim: how much of the light of the sky the rain and the spray take */ const w = o.wind || [1, 0], l = hypot(...w); this.w = [w[0] / l, w[1] / l];
      this.sea = o.sea; const low = R.quality.name === 'Low', f = v => v.toFixed(3); this.flashK = 0; this.flashT = 9; this.wait = 6; this.due = []; this.puffs = 0; this.hit = 0;
    this.rain = shower(R, { count: 2300, lean: `${f(this.w[0] * .62)},-1.,${f(this.w[1] * .62)}`, speed: 13, long: 1.7, thick: 1.15, color: [.86, .95, 1.1].map(v => v * (o.dim ?? 1)), splashes: 420, dry: o.dry });
    this.sheets = this.curtains(low ? 7 : 12); this.spume(low ? 84 : 150); this.glass(low ? 18 : 28); this.bolt(); this.set(0);
  }
  mat(vs, fs, o = {}) { const u = {}; for (const k of LIT) u[k] = this.R.U[k];
    return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...(o.add ? ADD : PRE), depthTest: o.depthTest !== false, uniforms: { ...u, ...(o.u || {}) },
    vertexShader: COMMON + HEAD + vs, fragmentShader: COMMON + HEAD + fs }); }
  put(g, m, order) { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; q.visible = false; this.R.fx.add(q); return q; }
  set(k) { this.k = k; this.rain.set(k); this.sheets.visible = k > .05; this.uAmt.value = k; }
  // ---- curtains of rain that go by with the wind. A lighthouse beam (sea.lamp) shows in them
  curtains(n) {
    const g = quad([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = random(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const G = this.sea?.gale?.u, B = this.o.beam || { y: 16, r: 2 };
    this.uAmt = { value: 0 }; const m = this.mat(`in vec4 aR; out vec3 vP; out vec3 vQ; void main(){ float S=132.; vec2 w=vec2(${this.w.map(v => v.toFixed(3)).join()});
      vec2 b=aR.xy*S+w*uTime*(8.+5.*aR.z)+vec2(-w.y,w.x)*sin(uTime*.2+aR.w*6.)*3.; vec2 c=cameraPosition.xz; b=mod(b-c+S*.5,S)+c-S*.5; vec2 t=c-b; float d=length(t); vec2 sd=vec2(-t.y,t.x)/max(d,.01); float W=9.+8.*aR.z,H=19.+9.*aR.w;
      vec3 p=vec3(b.x,-1.5,b.y); p.xz+=sd*position.x*W+w*(-position.y*H*.34); p.y+=position.y*H; vP=p; vQ=vec3(position.xy,smoothstep(9.,24.,d)*smoothstep(66.,44.,d));
      gl_Position=vQ.z>.01?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.); }`,
      `in vec3 vP; in vec3 vQ; out vec4 o; uniform float uAmt; ${G ? 'uniform vec4 uBm; uniform vec3 uBmC;' : ''} void main(){ float x=vQ.x*7.+vQ.y*2.;
        float n=vn(vec2(x*7.,vQ.y*3.+uTime*3.1))*.6+vn(vec2(x*19.,vQ.y*5.+uTime*5.3))*.4; float e=(1.-vQ.x*vQ.x)*smoothstep(0.,.10,vQ.y)*smoothstep(1.,.62,vQ.y)*(.35+.65*vn(vec2(vQ.x*2.+vP.x*.02,vQ.y*1.4-uTime*.4)));
        vec3 c=(uSkySide*.62+uSkyUp*.5)*.34*${this.dim}; ${G ? `vec2 r=vP.xz-uBm.xy; float al=abs(dot(r,uBm.zw)),ac=r.x*uBm.w-r.y*uBm.z,h=vP.y-${B.y.toFixed(1)}; float bw=${B.r.toFixed(1)}+al*.05;
        c+=uBmC*exp(-(ac*ac+h*h)/(bw*bw)-al*.006)*.5;` : ''} float a=e*smoothstep(.36,.86,n)*vQ.z*uAmt; o=vec4(c*a*uGain,0.); }`, { add: 1, u: { uAmt: this.uAmt, ...(G ? { uBm: G.uBm, uBmC: G.uBmC } : {}) } }); return this.put(g, m, 19);
  }
  // ---- spray in clouds: soft, torn at the edges, blown away down the wind
  spume(n) { const g = quad(); this.P = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.L = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    for (const a of [this.P, this.L]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.P); g.setAttribute('aL', this.L); g.instanceCount = 0; this.q = Array.from({ length: n }, () => ({ l: 0 })); this.qi = 0; this.sg = g;
    this.sm = this.put(g, this.mat(`in vec4 aP; in vec3 aL; out vec2 vQ; out vec3 vF; out float vY; void main(){ vec4 v=viewMatrix*vec4(aP.xyz,1.); float a=aL.y*6.283,c=cos(a),s=sin(a); vec2 p=mat2(c,s,-s,c)*position.xy;
      v.xy+=p*aP.w; vY=aP.y-aL.z+(viewMatrix[1][0]*p.x+viewMatrix[1][1]*p.y)*aP.w; vQ=position.xy; vF=vec3(aL.x,aL.y,smoothstep(1.6,6.5,-v.z)); gl_Position=projectionMatrix*v; }`, `in vec2 vQ; in vec3 vF; in float vY; out vec4 o;
      void main(){ float r=length(vQ); if(r>1.) discard; float n=vn(vQ*2.3+vF.y*37.)*.55+vn(vQ*6.1+vF.y*71.-uTime*.6)*.45;
      float a=smoothstep(1.,.12,r)*smoothstep(.74-.62*vF.x,1.02-.44*vF.x,n+.18*(1.-r))*min(1.,vF.x*2.2)*vF.z*.72*smoothstep(-.05,.75,vY); if(a<.006) discard; vec3 c=(uSkyUp*1.05+uSkySide*.55+uSunCol*.35)*${this.dim};
      o=vec4(c*a*uGain,a*.92); }`), 18); }
  burst(x, y, z, vx, vy, vz, n = 6, size = .6, life = 1.3) { for (let i = 0; i < n; i++) { const q = this.q[this.qi = (this.qi + 1) % this.q.length], a = random() * TAU, e = random(); q.x = x + cos(a) * e * size * .8;
    q.y = y + random() * size * .4; q.z = z + sin(a) * e * size * .8; q.vx = vx * rnd(.5, 1.2) + cos(a) * 1.3; q.vy = vy * rnd(.45, 1.15); q.vz = vz * rnd(.5, 1.2) + sin(a) * 1.3; q.s = size * rnd(.5, 1.1); q.l = 1;
    q.t = life * rnd(.7, 1.3); q.r = random(); q.c = 0; q.lv = y - .4; } }
  // ---- drops on the glass: each shows the world upside down, small, and runs away
  glass(n) { const g = quad(); this.D = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.D.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aD', this.D); g.instanceCount = 0;
    this.d = Array.from({ length: n }, () => ({ l: 0 })); this.di = 0; this.dg = g; const U = this.R.U;
    this.dm = this.put(g, this.mat(`in vec4 aD; out vec2 vQ; out float vL; uniform vec2 uRes; void main(){ vQ=position.xy; vL=aD.w; float a=uRes.x/uRes.y,k=fract(aD.x*7.31+aD.z*91.);
      gl_Position=vec4(aD.xy+position.xy*aD.z*vec2(1.-.25*k,1.15+.9*k*k)*vec2(1./max(a,1.),min(a,1.)),0.,1.); }`, `in vec2 vQ; in float vL; out vec4 o; uniform samplerCube uEnv; uniform float uEnvOn; void main(){ vec2 q=vQ;
      q.x*=1.+.22*q.y; float r=length(q); if(r>1.) discard; vec3 d=normalize(vec3(-q.x*1.25,-q.y*1.1+.12,-.75)); d=transpose(mat3(viewMatrix))*d; vec3 c=mix(uSkySide,textureLod(uEnv,d,2.5).rgb,uEnvOn)*1.15;
      c+=(uSkyUp*1.6+uSkySide*.8)*(smoothstep(.30,.0,length(q-vec2(-.30,.44)))+.75*smoothstep(.55,.95,r)*smoothstep(.1,-.8,q.y)); float a=(smoothstep(1.,.86,r)*(.16+.50*r*r*r))*min(1.,vL*2.); o=vec4(c*a*uGain,a);
      }`, { depthTest: false, u: { uEnv: U.uEnv, uEnvOn: U.uEnvOn, uRes: U.uRes } }), 60); }
  splash(n = 5, big = 1) { for (let i = 0; i < n; i++) { const d = this.d[this.di = (this.di + 1) % this.d.length]; d.x = rnd(-1, 1); d.y = rnd(-.75, 1); d.s = (.006 + .030 * random() ** 2.4) * big; d.l = 1; d.t = rnd(.9, 2.6); d.v = random() < .5 ? rnd(.15, .7) : 0; } }
  // ---- lightning. A ribbon that forks, drawn anew for each strike
  bolt() { const n = this.bn = 150, g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3));
    g.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(n * 8), 2)); for (let i = 0; i < n; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); g.setIndex(I); this.bg = g; this.uBolt = { value: 0 };
    this.bm = this.put(g, this.mat('in vec2 aE; out vec2 vE; void main(){ vE=aE; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    'in vec2 vE; out vec4 o; uniform float uBolt; void main(){ float a=1.-abs(vE.x); a=pow(a,2.6)*1.4+smoothstep(.55,1.,a)*5.; o=vec4(vec3(.62,.74,1.)*a*vE.y*uBolt*uGain,0.); }', { add: 1, u: { uBolt: this.uBolt } }), 3); }
  // seconds: until the thunder is here. yaw: which way it lies
  strike({ yaw = 0, seconds = 5, cam } = {}) {
    const c = (cam || this.R.camera).position, D = 330, far = min(1, seconds / 9), x0 = c.x + sin(yaw) * D, z0 = c.z + cos(yaw) * D, top = 128 - 46 * far, pos = this.bg.attributes.position, e = this.bg.attributes.aE,
      sx = cos(yaw), sz = -sin(yaw), w0 = 2.4 - 1.3 * far; let n = 0; const seg = (a, b, w, k) => { if (n >= this.bn) return; const q = n * 4; pos.setXYZ(q, a[0] - sx * w, a[1], a[2] - sz * w);
      pos.setXYZ(q + 1, a[0] + sx * w, a[1], a[2] + sz * w); pos.setXYZ(q + 2, b[0] + sx * w, b[1], b[2] + sz * w); pos.setXYZ(q + 3, b[0] - sx * w, b[1], b[2] - sz * w); e.setXY(q, -1, k); e.setXY(q + 1, 1, k); e.setXY(q + 2, 1, k);
      e.setXY(q + 3, -1, k); n++; };
    const run = (x, y, dir, w, k, end, deep) => { let p = [x0 + sx * x, y, z0 + sz * x], u = x; const step = 6.2 - 2 * far; while (y > end) { y -= step * rnd(.6, 1.3); u += rnd(-1, 1) * step * .72 + dir * step * .5;
      const q = [x0 + sx * u, max(end, y), z0 + sz * u]; seg(p, q, w, k); p = q; if (deep < 2 && random() < .16) run(u, y, (random() < .5 ? -1 : 1) * rnd(.7, 1.5), w * .55, k * .42, max(end, y - rnd(18, 48)), deep + 1); w *= .985; } };
      run(0, top, rnd(-.3, .3), w0, 1, -2, 0); this.bg.setDrawRange(0, n * 6); pos.needsUpdate = e.needsUpdate = true;
    this.flashT = 0; this.seconds = seconds; this.power = (1.05 - .62 * far) * this.k; this.beat = [0, .11 + random() * .06, .30 + random() * .14]; const s = { t: seconds, seconds, yaw }; this.due.push(s); this.last = s; this.wait = seconds + rnd(3.5, 8); this.bright?.(s); return s;
  }
  // the sky, the haze and everything under them lit for a moment, on top of what they are
  shine(f) { const U = this.R.U, H = this.R.mHaze.uniforms, L = [[U.uSkyUp.value, .46, .56, .78], [U.uSkySide.value, .34, .42, .60], [U.uSkyBack.value, .26, .32, .48], [H.uHzCol.value, .16, .20, .28]];
    if (f > .004 && !this.base) this.base = { v: L.map(([v]) => v.toArray()), g: U.uSkyGain.value }; const b = this.base; if (!b) return; L.forEach(([v, x, y, z], i) => v.set(b.v[i][0] + x * f, b.v[i][1] + y * f, b.v[i][2] + z * f));
    U.uSkyGain.value = b.g * (1 + f * 3.4); if (f <= .004) { L.forEach(([v], i) => v.set(...b.v[i])); U.uSkyGain.value = b.g; this.base = null; } if (this.sea) this.sea.flash = f; }
  update(dt, cam, o = {}) {
    const k = this.k; if (k <= .02 && !this.base && !this.busy2) { if (this.sm.visible || this.dm.visible || this.bm.visible) { for (const d of this.d) d.l = 0; this.sm.visible = this.dm.visible = this.bm.visible = false; for (const q of this.q) q.l = 0; } return; } this.busy2 = k > .02;
    // lightning
    this.flashT += dt; const T = this.flashT; let f = 0; if (T < 1.6) { if (o.quiet) f = .30 * min(1, T * 4) * exp(-T * 2.4);
      else for (const [i, b] of this.beat.entries()) if (T > b) f = max(f, [1, .66, .40][i] * exp(-(T - b) * (i === 2 ? 5 : 10))); f *= this.power; } if (o.busy) f = 0; this.flashK = f; this.shine(f);
      this.uBolt.value = o.quiet ? min(1, T * 8) * exp(-T * 3) * .5 : f * 1.5; this.bm.visible = this.uBolt.value > .01 && T < 1.6; for (let i = this.due.length - 1; i >= 0; i--) { const s = this.due[i];
      if ((s.t -= dt) <= 0) { this.due.splice(i, 1); this.heard?.(s.seconds, s); } }
    this.wait -= dt; if (this.wait < 0 && k > .55 && !o.busy && !o.hold) { const e = new THREE.Vector3(); cam.getWorldDirection(e); this.strike({ yaw: Math.atan2(e.x, e.z) + rnd(-.75, .75), seconds: this.pick?.() ?? rnd(2, 9), cam }); }
    // spray torn off the crests near you, and thrown up where the sea meets something hard
    const S = this.sea, c = cam.position; if (S?.gale && k > .1 && dt > 0) for (let i = 0; i < 3; i++) { const a = random() * TAU, r = 6 + random() * 34, x = c.x + cos(a) * r, z = c.z + sin(a) * r, y = S.at(x, z)[0];
      if (y > 1.05 && random() < (y - .9) * .9) this.burst(x, y, z, this.w[0] * 7, 1.1, this.w[1] * 7, 2, rnd(.5, 1.3), 1.0); }
    // move what is in the air
    let n = 0; const W = 7.5 * k, wx = this.w[0] * W, wz = this.w[1] * W; for (const q of this.q) { if (q.l <= 0) continue; q.l -= dt / q.t; if (q.l <= 0) continue; const e = 1 - exp(-dt * 1.7); q.vx += (wx - q.vx) * e;
      q.vz += (wz - q.vz) * e; q.vy -= 7.5 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.s += dt * .75; if ((q.c -= dt) < 0 && S) { q.c = .16; q.lv = S.at(q.x, q.z)[0]; } this.P.setXYZW(n, q.x, q.y, q.z, q.s);
      this.L.setXYZ(n, q.l, q.r, q.lv); n++; } this.sg.instanceCount = n; this.sm.visible = n > 0; if (n) this.P.needsUpdate = this.L.needsUpdate = true;
    // the glass
    if (dt > 0 && k > .3 && (this.hit -= dt) < 0) { this.hit = rnd(.35, 1.1) / k; this.splash(1, .8); } let m = 0; for (const d of this.d) { if (d.l <= 0) continue; d.l -= dt / d.t; if (d.l <= 0) continue;
      d.y -= d.v * dt * (1.2 - d.l); this.D.setXYZW(m++, d.x, d.y, d.s, d.l); } this.dg.instanceCount = m; this.dm.visible = m > 0 && !o.dry; if (m) this.D.needsUpdate = true;
  }
  // back to how it was, at once
  clear() { this.shine(0); this.busy2 = false; this.due = []; this.flashT = 9; for (const q of this.q) q.l = 0; for (const d of this.d) d.l = 0; this.sm.visible = this.dm.visible = this.bm.visible = false; }
}
