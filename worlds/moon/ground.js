// The ground of the Moon close to: small stones with hard black shadows, pits, beads of glass that glint as you go by (engine/gfx/floor.js, here taught the light of a place with no air), what a crew leaves
// lying round its own front door, ice that carries light, and dust that hangs in the beam of your lamp.
import { THREE } from '../../engine/world.js';
import { LAYER, curve } from '../../engine/gfx/geo.js';
import { Floor } from '../../engine/gfx/floor.js';
import * as P from './plan.js';
const { PI, sin, cos, max, min, abs, hypot } = Math, { land, noise, sm, TUBE, CAVE, LOCK } = P;

// ---- what lies where: dust with a few stones, more of them round fresh craters, under the west wall and in the lava tube, chips of ice in the deep cave
export function lay(W) {
  const B = [...P.BIG, ...P.SCAR.filter(s => s[2] > 3)], F = W.floor = new Floor(W, { kinds: ['dust', 'slag', 'frost'], cell: .5, ragged: .8, low: .38, share: { tuft: .02, plate: .02 }, tweak: { dust: { grit: [{ n: .62, r: .013, a: [.20, .195, .19], b: [.11, .108, .105], dust: .5 }, { n: .16, r: .0085, a: [.34, .17, .04], b: [.10, .20, .15], dust: .02, shine: 1 }],
    under: { l: 'regolith', tile: .62, bump: 1.35, tint: .45, deep: .045, mean: .60 } } }, at: (x, z, o) => {
    const q = P.under(x, z); if (q === 'pad') return; o.y = P.height(x, z); if (max(abs(P.height(x + .5, z) - o.y), abs(P.height(x, z + .5) - o.y), abs(P.height(x - .5, z) - o.y), abs(P.height(x, z - .5) - o.y)) > .34) return; /* nothing lies on a cliff, or half in a wall */ if (q === 'rock') { const b = P.inBurrow(x, z); if (!b) return; const s = b.find(x, z).s;
      o.kind = b === CAVE ? s > 19 + 5 * noise(x * .4, z * .4) ? 'frost' : 'slag' : 'slag'; o.keep = .55 + .45 * noise(x * .3, z * .3); return; }
    if (hypot(x - P.HUB.x, z - P.HUB.z) < P.HUB.r + .6 || hypot(x - P.BUNK.x, z - P.BUNK.z) < P.BUNK.r + .5 || abs(x) < LOCK.w + .5 && z > -1 && z < LOCK.z1 + .6 || x > 6 && x < P.GREEN.x1 + .6 && abs(z - P.GREEN.z) < P.GREEN.r + .5 || hypot(x - P.GARAGE.x, z - P.GARAGE.z) < 4.6) return;
    let k = hypot(x + 126, z + 92) < 58 ? 1 : 0; for (let i = 0; i < B.length; i++) { const b = B[i], r = b[2], dx = x - b[0], dz = z - b[1], R = r * 1.9; if (dx > R || dx < -R || dz > R || dz < -R) continue; const e = Math.sqrt(dx * dx + dz * dz) / r; if (e > .8 && e < 1.9) k = max(k, 1 - abs(e - 1.15) / .75); } const n = noise(x * .21 + 3, z * .21); o.kind = k > .35 + .5 * n ? 'slag' : 'dust'; o.keep = .30 + .70 * sm((n - .25) / .5); } });
  airless(W, F); W.floorZone = '';
}
// the same small shapes in hard light: the land's own shadow lies on them, no sky lights them under a roof, your lamp does, and their shadows have an edge
function airless(W, F) {
  const t = W.lunar.o.tube, n = v => v.toFixed(4), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('moon/ground.js: floor.js has changed: ' + a.slice(0, 50)); return s.replace(a, () => b); };
  for (const m of F.meshes) { const q = m.material, u = W.lunar.u; Object.assign(q.uniforms, { uTorP: u.uTorP, uTorD: u.uTorD, uTorC: u.uTorC }); let v = swap(q.vertexShader, 'uniform highp sampler2D uFlK;', 'uniform vec4 uTorP,uTorD,uTorC; uniform highp sampler2D uFlK;');
    v = swap(v, 'float s=sunShadow(p+vec3(0.,.05,0.),UP);', `float s=sunShadow(p+vec3(0.,.05,0.),UP); vec4 hg=textureLod(uGround,mapUV(p.xz),0.); float roof=step(2.,hg.a-hg.r)*step(p.y,hg.a-.6); s*=smoothstep(-hg.b,hg.b,p.y+.05-hg.g);
      if(roof>.5){ vec2 tp=p.xz-vec2(${t.a.map(n)}),tu=vec2(${t.u.map(n)}),r=tp+uSunDir.xz*(hg.a-p.y)/uSunDir.y; float al=dot(tp,tu); s*=al>${n(t.from)}&&al<${n(t.to)}?smoothstep(1.16,.84,length(vec2((dot(r,tu)-${n(t.hole[0])})/${n(t.hole[1])},(-r.x*tu.y+r.y*tu.x)/${n(t.hole[2])}))):1.; }`);
    v = swap(v, 'a=lum(sun)*max(uSunDir.y,.06)*1.3;', 'if(roof>.5){ up=uFill*.9; sd=uFill*.6; } a=lum(sun)*max(uSunDir.y,.06)*1.3;');
    v = swap(v, 'float all=', 'if(uTorC.r>0.){ vec3 tl=uTorP.xyz-p-vec3(0.,.04,0.); float td=length(tl); tl/=td; float tk=smoothstep(uTorD.w,uTorC.w,dot(-tl,uTorD.xyz)); tk=tk*tk*(.35+.65*tk)/(1.+td*td*uTorP.w); if(tk>.002){ lamp+=uTorC.rgb*tk*.62; ld=tl; b=lum(lamp)*.8; } } float all='); q.vertexShader = v;
    const f = q.fragmentShader, i = f.indexOf('float shadeOf('), j = f.indexOf('}', i); q.fragmentShader = f.slice(0, i) + 'float shadeOf(vec3 q,float c){ float t=q.y,x=abs(q.x)/(1.0-.35*t*t); return max(smoothstep(.94,.78,x)*smoothstep(c*.62,c*.85,t)*smoothstep(.97,.80,t)*min(.97,q.z*1.9),0.); ' + f.slice(j); }
}
// each frame. Going in under a roof or out from it, the ground you stand on is another one
export function moveGround(W, dt) { const z = W.zone === 'cave' || W.zone === 'tube' ? 'in' : 'out'; if (z !== W.floorZone) { W.floorZone = z; W.floor.again(); } W.floor.update(dt); W.beam?.update(W); }

// ---- ice: light goes into it and comes out somewhere else. Veins and bubbles hang at a depth of their own, behind the face, and slide against it as you walk
export function icy(W) {
  const m = W.mat({ rego: 0, bump: 1.21, spark: 1 }), a = 'vec3 F0=mix(vec3(.04),alb,metal);', b = 'col+=vCol.rgb*A.rgb*vFx.x;', gl = LAYER.glacier.toFixed(1); for (const s of [a, b]) if (!m.fragmentShader.includes(s)) throw new Error('moon/ground.js: the surface shader has changed');
  m.fragmentShader = m.fragmentShader.replace(a, `
    vec3 deepC=vec3(0.); float isIce=step(abs(vLayer-${gl}),.5)*smoothstep(.12,.42,vCol.b-vCol.r); if(isIce>.01){ vec3 q=vP-V*.55,q2=vP-V*1.3; float c1=texture(uAlb,vec3(vUv*.55+(V.xz-V.y)*.10,vLayer)).a,w=vn(q.xy*.9+q.z*.7)*.6+vn(q.zy*2.1+q.x)*.4,w2=vn(q2.zy*.5+q2.x*.6),vein=pow(1.-abs(w*2.-1.),7.),fog=smoothstep(.25,.8,w2); vec3 h=floor(q*7.);
      float bub=step(.972,h33(h).x)*smoothstep(.34,.10,length(fract(q*7.)-.5));
      deepC=mix(vec3(.004,.030,.10),vec3(.07,.40,.50),fog*fog*.75+.22*c1)+vec3(.24,.60,.66)*vein*.8+vec3(.5,.8,.9)*bub*.6; deepC*=isIce; alb=mix(alb,alb*vec3(.55,.80,1.02),isIce*.6); rough=mix(rough,rough*.55,isIce); }
    ` + a).replace(b, b + ` if(isIce>.01){ float ax=length(cross(vP-uTorP.xyz,uTorD.xyz)),al=dot(vP-uTorP.xyz,uTorD.xyz); col+=deepC*(.05+vFx.x*vFx.x*.34+vFx.x*.16+uTorC.r*.045*exp(-ax*.42)*smoothstep(-2.5,2.,al)/(1.+al*al*.012)); col+=vec3(.10,.30,.42)*pow(1.-nv,4.)*isIce*(.08+vFx.x*.3); }`); m.needsUpdate = true; return m;
}
// ---- dust in the beam, and the beam itself, very faint: only where the lamp is on and you are under a roof or in the shade
export class Beam {
  constructor(W) {
    const R = W.R, n = Math.round(240 * min(1, .5 + R.quality.grass)), g = new THREE.InstancedBufferGeometry(), a = new Float32Array((n + 1) * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); a[3] = -1; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n + 1; const u = W.lunar.u;
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uTime: R.U.uTime, uGain: R.U.uGain, uTorP: u.uTorP, uTorD: u.uTorD, uTorC: u.uTorC, uK: this.k = { value: 0 },
      uSize: { value: R.qualityId === 'low' ? .011 : .008 } }, side: THREE.DoubleSide,
      vertexShader: `in vec4 aR; uniform float uTime,uSize,uK; uniform vec4 uTorP,uTorD,uTorC; out vec2 vQ; out vec3 vC; flat out float vB;
        void main(){ vQ=position.xy; vB=0.; if(aR.w<0.){ vB=1.; float t=position.y*.5+.5; vec3 p=uTorP.xyz+uTorD.xyz*(.3+t*8.),s=normalize(cross(uTorD.xyz,p-cameraPosition)); p+=s*position.x*(.10+t*3.4); vC=uTorC.rgb*uK*.010*(1.-t)*(1.-t); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); return; }
        vec3 B=vec3(9.,4.6,9.),o=uTorP.xyz+uTorD.xyz*3.2,p=mod(aR.xyz*B+vec3(.05*sin(uTime*.31+aR.w*40.)+uTime*.012,.04*sin(uTime*.23+aR.x*30.)-uTime*.010*(.4+aR.w),.05*cos(uTime*.27+aR.y*30.))-o+B*.5,B)+o-B*.5; vec3 d=p-uTorP.xyz; float l=length(d),k=smoothstep(uTorD.w,uTorC.w,dot(d/l,uTorD.xyz)); k=k*k/(1.+l*l*.10)*smoothstep(.5,1.4,l)*(.35+.65*sin(uTime*(.6+aR.w)+aR.x*50.)*.5+.5);
        vC=uTorC.rgb*k*uK*.16; vec4 v=viewMatrix*vec4(p,1.); v.xy+=position.xy*uSize*(.5+aR.w)*(1.+max(-v.z,0.)*.12); gl_Position=k*uK<.01?vec4(2.,2.,2.,1.):projectionMatrix*v; }`,
      fragmentShader: `precision highp float; in vec2 vQ; in vec3 vC; flat in float vB; uniform float uGain; out vec4 o; void main(){ float a=vB>.5?pow(max(0.,1.-abs(vQ.x)),1.6)*smoothstep(-1.,-.8,vQ.y):smoothstep(1.,.1,length(vQ)); o=vec4(vC*a*uGain,1.); }` });
    const M = this.m = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 18; M.userData.noRain = M.userData.noMirror = true; (R.root || R.scene).add(M);
  }
  update(W) { const on = (W.zone === 'cave' || W.zone === 'tube' || W.zone === 'out') && W.mover === W.feet ? W.tor || 0 : 0; this.k.value = on * (W.zone === 'out' ? .35 : 1); this.m.visible = on > .02; }
}

// ================= what a crew leaves by its own front door
export function litter(W, g) {
  const S = W.space, DARK = { l: 'plastic', c: [.075, .078, .085], r: .05 }, STEEL = { l: 'plastic', c: [.52, .53, .55], m: .7, r: .05 }, AMBER = { l: 'plastic', c: [.88, .44, .07], r: .05 }, PALE = { l: 'plastic', c: [.76, .76, .73], r: .1 }, TEAL = { l: 'plastic', c: [.10, .38, .44], r: .05 }, RUB = { l: 'rubber', c: [.13, .13, .14], u: 1 }, on = (x, z, dy = 0) => [x, land(x, z) + dy,
    z], put = (x, z, ry = 0, f) => { g.push(...on(x, z), ry); f(); g.pop(); };
  // cables that nobody has buried: from the wall by the door out to the lights and the pad, with joints lying in the dust, and one spare, coiled
  const run = (L, r, look) => { g.set(look); g.tube(curve(L.map(([x, z], i) => on(x, z, r * (i % 3 === 1 ? .2 : .8))), L.length * 5), r, 4, { keep: 1 }); }, joint = (x, z, ry) => put(x, z, ry, () => { g.set(AMBER); g.push(0, .07, 0).box(.34, .14, .20, .03).pop(); g.set(DARK); for (const e of [-1, 1]) g.push(e * .19, .07, 0, 0, 0, PI / 2).cyl(.045, .04, .08, 6).pop(); });
  run([[1.7, 3.4], [2.6, 5.2], [2.2, 7.2], [3.9, 8.4], [6.6, 7.9], [8.3, 6.9]], .026, RUB); run([[-1.7, 3.3], [-2.4, 5.6], [-4.4, 7.7], [-6.6, 7.2], [-8.5, 7.4]], .026, RUB); run([[1.75, 3.1], [3.3, 7.0], [2.6, 10.6], [5.2, 13.6], [9.2, 13.0], [12.8, 15.8], [19.4, 19.4], [27, 24.4], [36.6, 26.6]], .022, { ...RUB, c: [.34, .15, .04] });
    run([[-1.75, 3.0], [-3.6, 6.4], [-6.2, 9.4], [-10.6, 9.6], [-14.6, 8.4], [-18.4, 7.2]], .030, RUB); joint(3.9, 8.4, .5); joint(9.2, 13.0, .3); joint(-6.2, 9.4, -.4);
  put(-2.9, 5.0, .4, () => { g.set({ ...RUB, c: [.46, .22, .05] }); const L = []; for (let i = 0; i <= 44; i++) { const a = i / 44 * 2 * PI * 4.2, r = .36 + .05 * sin(i * 1.9); L.push([cos(a) * r, .04 + i / 44 * .15, sin(a) * r]); } L.push([.62, .05, .30], [.95, .04, .10], [1.25, .035, .28]); g.tube(L, .028, 4, { keep: 1 }); });
  // small flags on wire, all the way to the pad and to the garage, so that nobody walks over what is being measured
  const flag = (x, z, c, a) => { const [, y] = on(x, z), l = .10 * sin(x * 7); g.set(STEEL); g.tube([[x, y - .05, z], [x + l * .3, y + .4, z], [x + l, y + .74, z]], .006, 3, { keep: 1 }); g.set({ l: 'fabric', c, u: 2 }); const p = [x + l, y + .74, z], q = [x + l + cos(a) * .22, y + .67 + .03 * sin(z * 5), z + sin(a) * .22], r = [x + l * .8, y + .58, z];
    g.tri(...[p, r, q].map(v => g.v(...v, -sin(a), .2, cos(a), v[0], v[1]))); g.tri(...[p, q, r].map(v => g.v(...v, sin(a), .2, -cos(a), v[0], v[1]))); };
  for (let i = 0; i < 9; i++) { const t = i / 8; flag(4.4 + 30 * t + sin(i * 2.4) * .5, 10.8 + 15.6 * t + 1.7 * sin(t * PI), i % 3 ? AMBER.c : [.92, .92, .90], .4 + i); } for (let i = 0; i < 6; i++) flag(-4.4 - i * 2.4, 11.4 + .7 * sin(i * 1.9), i % 2 ? [.12, .52, .60] : AMBER.c, 2 + i * .8); for (let i = 0; i < 4; i++) flag(6.1 + (i % 2) * 2.6, 9.6 + (i >> 1) * 2.4, [.92, .92, .90], i);
  // what they measure: a tray of stones from each trip, numbered, and a pole with a scale of black and white
  put(7.3, 10.7, .3, () => { g.set(PALE); g.push(0, .11, 0).box(1.15, .05, .62, .015).pop(); for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(a * .5, .04, b * .25).box(.05, .10, .05, .008).pop(); for (let i = 0; i < 8; i++) { const x = -.42 + (i % 4) * .28, z = i > 3 ? .14 : -.14; g.set({ l: 'regolith', c: [.44, .43, .42], u: .8 });
    g.push(x, .17, z, i * 1.3, .2, .1, [1, .75, .85]).sphere(.075 + .02 * sin(i * 3), 5, 4).pop(); g.set(i % 3 ? TEAL : AMBER); g.push(x + .09, .15, z + .09).box(.05, .03, .035, 0).pop(); } }); put(8.5, 11.6, 0, () => { for (let i = 0; i < 6; i++) { g.set(i % 2 ? DARK : PALE); g.push(0, .15 + i * .22, 0, 0, 0, .04).box(.05, .22, .05, 0).pop(); } });
  // a rack of tools by the door: shovel, rake, tongs, and one boot brush on a string
  put(2.55, 4.35, -.25, () => { g.set(STEEL); for (const e of [-.62, .62]) { g.tube([[e, 0, .16], [e, 1.15, 0], [e, 0, -.16]], .022, 5, { keep: 1 }); } g.tube([[-.66, 1.12, 0], [.66, 1.12, 0]], .02, 5, { keep: 1 }); g.set(AMBER); g.push(0, .98, .02).box(1.24, .07, .04, .01).pop(); [[-.42, .06], [-.14, -.04], [.14, .05], [.40, -.05]].forEach(([x, t], i) => { g.push(x, 0, .10, 0, .10, t);
    g.set({ l: 'plastic', c: i % 2 ? [.80, .80, .78] : [.88, .44, .07] }); g.push(0, .16, 0).cyl(.014, .014, 1.16, 5).pop(); g.set(STEEL); if (i === 0) g.push(0, .12, .02).box(.20, .28, .02, .01).pop(); else if (i === 1) { g.push(0, .10, .03).box(.30, .03, .03, 0).pop(); for (let k = 0; k < 5; k++) g.push(-.12 + k * .06, .05, .05).box(.012, .10, .012, 0).pop();
    } else if (i === 2) for (const e of [-1, 1]) g.tube([[0, .30, 0], [e * .07, .18, 0], [e * .02, .04, 0]], .010, 4); else { g.set(TEAL); g.push(0, .10, .02).box(.09, .22, .05, .01).pop(); } g.pop(); }); }); S.box(2.55, 4.35, 1.3, .35, { ry: -.25, y0: -1, y1: 1.1, cam: false });
  // bottles of air in a cradle, some full and some not, and a box that has been opened and not put away
  put(-7.3, 4.0, .55, () => { g.set(DARK); for (const y of [.18, .92]) g.push(0, y, 0).box(1.9, .06, .10, .01).pop(); for (const e of [-.9, .9]) g.push(e, .5, 0).box(.06, 1.0, .10, .01).pop(); for (let i = 0; i < 5; i++) { if (i === 3) continue; const x = -.70 + i * .35; g.set(i % 2 ? { ...PALE } : { ...TEAL });
    g.push(x, .04, .13, 0, i === 4 ? .10 : 0).lathe([[.001, 0], [.13, .03], [.145, .10], [.145, .98], [.10, 1.12], [.04, 1.16], [.04, 1.25], [.001, 1.25]], 9, { keep: 1 }).pop(); g.set(AMBER); g.push(x, .74, .13).lathe([[.149, 0], [.149, .07]], 9, { keep: 1 }).pop(); } }); S.box(-7.3, 4.0, 1.9, .5, { ry: .55, y0: -1, y1: 1.2, cam: false });
  put(3.5, 7.35, -.5, () => { const w = .92, d = .66, h = .46, t = .04; g.set(PALE); g.push(0, .03, 0).box(w, .05, d, .01).pop(); for (const e of [-1, 1]) { g.push(e * (w / 2 - t / 2), h / 2, 0).box(t, h, d, .008).pop(); g.push(0, h / 2, e * (d / 2 - t / 2)).box(w, h, t, .008).pop(); } g.set({ l: 'plastic', c: [.95, .66, .24], m: .9, r: -.1 });
    g.push(0, .30, 0).surf((u, v) => [(u - .5) * (w - .1), .05 * sin(u * 19 + v * 7) + .04 * sin(v * 23), (v - .5) * (d - .1)], 7, 5, { both: false }).pop(); g.set(PALE); g.push(.72, .28, .16, .2, 0, 1.12).box(w * .66, .04, d, .01).pop(); g.set(DARK); g.push(-.1, .42, .02, .7).box(.34, .15, .20, .03).pop(); }); S.box(3.5, 7.35, .95, .7, { ry: -.5, y0: -1, y1: .5, cam: false });
  // a wheel off the old rover, leaning on the crates
  g.push(6.05, land(6.05, 6.1) + .40, 6.1, -.4, 0, 0); g.push(0, 0, 0, 0, -.24, PI / 2); g.set(STEEL); g.lathe([[.40, -.12], [.43, -.04], [.43, .04], [.40, .12], [.37, .10], [.37, -.10], [.40, -.12]], 14, { keep: 1 }); g.set(DARK); g.lathe([[.10, -.05], [.12, 0], [.10, .05], [.001, .05]], 8, { keep: 1 }); for (let k = 0; k < 6; k++) { const a = k * PI / 3;
    g.tube([[cos(a) * .10, 0, sin(a) * .10], [cos(a) * .38, .02 * (k % 2 ? 1 : -1), sin(a) * .38]], .014, 4); } g.pop(); g.pop();
}
void TUBE; void max;
