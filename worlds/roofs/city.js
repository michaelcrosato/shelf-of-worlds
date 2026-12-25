// The city itself: the walls and floors of the roofs you run on, every other house as far as the horizon, the streets below with their
// moving lights, the river and its bridges. Walls are flat sheets; light.js draws the windows and the rooms behind them.
import { THREE } from '../../engine/world.js';
import { Geo, random, curve } from '../../engine/gfx/geo.js';
import { tints } from '../../engine/gfx/foliage.js';
import { ROOFS, STREET, KERB, KW, HALF, height } from './plan.js';
import { UN } from './light.js';
const { sin, cos, max, min, abs, hypot, floor, round, PI } = Math;
// colour, kind of windows (0 brick with sashes, 1 offices, 2 big grids, 3 plain stone), how many are lit, colour of the coping
export const WALLS = { brick: [[.46, .17, .11], 0, .50], brick2: [[.34, .15, .115], 2, .46], plum: [[.27, .13, .17], 0, .48], stone: [[.42, .37, .33], 3, .42], cream: [[.52, .43, .33], 0, .50], office: [[.20, .23, .28], 1, .62], hotel: [[.50, .30, .20], 0, .72], glass: [[.20, .24, .26], 1, .90], frame: [[.34, .33, .33], 3, .0] };
const FLOOR = { tar: ['asphalt', [.50, .51, .58], .28], gravel: ['gravel', [.40, .40, .43], .5], tile: ['hexpaver', [.62, .50, .42], .42], wood: ['wood', [.52, .34, .22], .55], concrete: ['concrete', [.62, .62, .64], .3], glass: ['panel', [.3, .3, .3], .3] };
const COPE = { l: 'concrete', c: [.92, .86, .80], u: .5 }, SOOT = { l: 'plastic', c: [.05, .052, .06], r: .1 };

// a wall of windows from a to b, y0 to y1. Rows are counted down from the top, so the top floor is always whole
export function facade(g, a, b, y0, y1, W, own, lit) { const len = hypot(b[0] - a[0], b[1] - a[1]), nu = max(1, round(len / 2.7)) / 8, vb = (y0 - y1) / 3.3 / 8, n = [-(b[1] - a[1]) / len, 0, (b[0] - a[0]) / len], s = g.s; g.set({ l: 'windows', c: W[0], u: 1, m: (W[1] + .02) / 8, r: own, g: lit ?? W[2] });
  const i = [[a, y0, 0, vb], [b, y0, nu, vb], [b, y1, nu, 0], [a, y1, 0, 0]].map(([p, y, u, v]) => g.v(p[0], y, p[1], ...n, u, v)); g.tri(i[0], i[1], i[2]); g.tri(i[0], i[2], i[3]); g.s = s; }
// a moulding carried round a rectangle: prof is [[out, up] ...] from the bottom outside, round to the inside
export function rim(g, r, y, prof, skip = {}) { for (let i = 1; i < prof.length; i++) { const [o0, u0] = prof[i - 1], [o1, u1] = prof[i], P = (o, u) => [[r.x0 - o, y + u, r.z1 + o], [r.x1 + o, y + u, r.z1 + o], [r.x1 + o, y + u, r.z0 - o], [r.x0 - o, y + u, r.z0 - o]], A = P(o0, u0), B = P(o1, u1);
    for (let k = 0; k < 4; k++) if (!skip[k]) { const n = (k + 1) % 4; g.quad(A[k], A[n], B[n], B[k]); } } }

export function* roofs(W) {
  const g = new Geo(11), f = new Geo(12), t = new Geo(13), rnd = random(77); W.floors = f; W.trim = t; let n = 0;
  for (const r of ROOFS) {
    const w = WALLS[r.wall], own = -.95 + 1.9 * ((n * .377) % 1), top = r.y; n++; const c = [[r.x0, r.z1], [r.x1, r.z1], [r.x1, r.z0], [r.x0, r.z0]];
    if (r.id !== 'half') for (let i = 0; i < 4; i++) facade(g, c[i], c[(i + 1) % 4], STREET, top + .02, w, own + i * .013);
    // edge: a cornice outside, a pale coping to jump from, a low upstand inside
    const wl = { l: r.wall === 'office' || r.wall === 'glass' ? 'panel' : r.wall === 'stone' || r.wall === 'hotel' || r.wall === 'frame' ? 'ashlar' : 'brick', c: w[0].map(v => v * 1.15 + .02), u: .45 }; t.set(wl);
      if (r.wall === 'office' || r.wall === 'glass' || r.wall === 'frame') rim(t, r, top, [[0, -.7], [.10, -.7], [.10, KERB - .10]]); else { rim(t, r, top, [[0, -1.35], [.10, -1.30], [.10, -1.08], [.03, -1.02], [.03, -.62]]); t.set({ ...COPE, c: [.62, .54, .47] });
        rim(t, r, top, [[.03, -.62], [.13, -.56], [.13, -.46], [.30, -.30], [.33, -.14], [.42, -.10], [.42, .02], [.10, .06], [.10, KERB - .10]]);
        for (let q = 0; q < 2; q++) { const L = q ? r.d : r.w, m = round(L / 1.5); for (let i = 0; i < m; i++) for (const s of [0, 1]) { const o = -L / 2 + (i + .5) * L / m; if (q) t.push(s ? r.x1 + .16 : r.x0 - .16, top - .33, r.z + o); else t.push(r.x + o, top - .33, s ? r.z1 + .16 : r.z0 - .16); t.block(q ? .28 : .20, .26, q ? .20 : .28, { t: false }).pop(); } } }
    t.set({ ...COPE, c: COPE.c.map(v => v * (.86 + .2 * rnd())) }); rim(t, r, top, [[.10, KERB - .10], [.15, KERB - .10], [.15, KERB - .015], [.12, KERB], [-KW, KERB], [-KW - .02, KERB - .02], [-KW - .02, KERB - .10], [-KW + .03, KERB - .10]]); t.set({ ...wl, a: .7, c: wl.c.map(v => v * .8) }); rim(t, r, top, [[-KW + .03, KERB - .10], [-KW + .03, 0]]);
    if (r.id !== 'atr') floorOf(f, r, rnd); if (n % 6 === 0) yield;
  }
  W.add(g, { facade: UN.layer, cells: [72, 72], dens: 1, cast: true }); yield; W.add(t, { cells: [72, 72], cast: false }); yield;
}
// a roof's floor: patches of old and new felt, dirt washed to the edges, seams
function floorOf(f, r, rnd) {
  const [l, c, u] = FLOOR[r.top], N = max(2, round(r.w / 2.6)), M = max(2, round(r.d / 2.6)), st = f.p.length / 3; f.set({ l, c, u, r: r.top === 'tar' ? -.10 : 0 }); const k = (i, j) => { const e = min(i, j, N - i, M - j); return (e === 0 ? .62 : e === 1 ? .88 : 1) * (.80 + .34 * (((i * 73 + j * 151 + r.x0) * .618 % 1 + 1) % 1)); };
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const x = r.x0 + r.w * i / N, z = r.z1 - r.d * j / M, q = k(i, j); f.v(x, r.y, z, 0, 1, 0, x * u, z * u, c.map(v => v * q), i % N && j % M ? 1 : .55); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = st + j * (N + 1) + i; f.i.push(q, q + 1, q + N + 2, q, q + N + 2, q + N + 1); }
  if (r.top === 'tar') { for (let x = r.x0 + 2.2; x < r.x1 - 1; x += 3.1) { f.set({ l: 'rubber', c: [.10, .10, .115], u: .5, r: -.15 }); f.patch([x, r.y + .006, r.z1 - .5], [.16, 0, 0], [0, 0, -(r.d - 1)], 9); }
      for (let i = 0; i < 5; i++) { const w = 1.6 + rnd() * 3.4, d = 1.4 + rnd() * 2.6, x = r.x0 + 1 + rnd() * (r.w - w - 2), z = r.z1 - 1 - rnd() * (r.d - d - 2), v = rnd() < .5 ? .24 : .60; f.set({ l: 'asphalt', c: [v, v, v * 1.12], u: .4, r: -.05 }); f.patch([x, r.y + .010 + i * .001, z], [w, 0, 0], [0, 0, -d], 9); } }
}

// ---- everything beyond: blocks on the same plan as the real ones, low towards the water, tall behind you
export const RIVER = { z0: -318, z1: -196 };
export function* beyond(W) {
  const g = new Geo(21), t = new Geo(22), e = new Geo(23), rnd = random(4242), C = [[.40, .17, .12], [.30, .15, .13], [.26, .14, .18], [.42, .37, .33], [.48, .40, .31], [.20, .23, .29], [.24, .25, .29]]; let n = 0;
  const lot = (x0, z0, x1, z1, y, tall) => {
    const k = n++, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d = hypot(cx, cz), sty = tall ? (rnd() < .65 ? 1 : 3) : [0, 0, 2, 3, 1][k % 5], c = C[tall ? 5 + k % 2 : k % 5].map(v => v * (.8 + .4 * rnd())), own = -.95 + 1.9 * rnd(), lit = tall ? .34 + .4 * rnd() : .28 + .36 * rnd(), box = (a, b, p, q, ya, yb) => {
        const P = [[a, q], [p, q], [p, b], [a, b]]; for (let i = 0; i < 4; i++) { const A = P[i], B = P[(i + 1) % 4], nx = (A[1] - B[1]), nz = (B[0] - A[0]); if (d > 260 && nx * -cx + nz * -cz < 0) continue; facade(g, A, B, ya, yb, [c, sty], own + i * .01, lit); } t.set({ l: 'asphalt', c: [.20, .20, .24], u: .2 }); t.patch([a, yb, q], [p - a, 0, 0], [0, 0, b - q], 99); };
    if (!tall) { box(x0, z0, x1, z1, STREET, y); if (d < 420) { const r = { x0, x1, z0, z1 }; t.set({ l: 'concrete', c: c.map(v => v * .9 + .10), u: .4 }); rim(t, r, y, [[0, -.8], [.3, -.5], [.3, .5], [-.4, .5], [-.4, 0]]);
          for (let i = 0; i < 3; i++) { const w = 2 + rnd() * 3, x = x0 + 3 + rnd() * max(1, x1 - x0 - 8), z = z0 + 3 + rnd() * max(1, z1 - z0 - 8); t.set({ l: i ? 'panel' : 'brick', c: i ? [.4, .42, .46] : c, u: .4 }); t.push(x, y, z).block(w, 1.4 + rnd() * 2, w * .8).pop(); } if (k % 3 === 0) farTank(t, x0 + 5, y, z1 - 5); } return; }
    // a tower: steps back once or twice, a crown of light, a red lamp on the mast
    let a = x0, b = z0, p = x1, q = z1, ya = STREET; const m = 2 + (rnd() < .5 ? 1 : 0); for (let i = 0; i < m; i++) { const yb = i === m - 1 ? y : ya + (y - ya) * (.45 + .2 * rnd()); box(a, b, p, q, ya, yb); if (i < m - 1) { const s = 2 + rnd() * 4; a += s; b += s; p -= s; q -= s; } ya = yb; }
      const w = (p - a) * .28; if (rnd() < .55) { const col = [[1.6, .75, .30], [.35, .9, 1.7], [1.7, .35, .55], [1.5, 1.2, .8]][k % 4]; e.set({ l: 'plastic', c: col, g: 1.5 }); rim(e, { x0: a, x1: p, z0: b, z1: q }, y, [[.2, -1.6], [.2, -.5]]); } t.set({ ...SOOT });
      if (rnd() < .6) { const h = 10 + rnd() * 26; t.push((a + p) / 2, y, (b + q) / 2).lathe([[w * .5, 0], [w * .3, h * .3], [.3, h * .32], [.12, h]], 6, { keep: 1 }).pop(); e.set({ l: 'plastic', c: [2, .10, .06], g: 7 }); e.push((a + p) / 2, y + h, (b + q) / 2).box(1.0, 1.0, 1.0, 0).pop(); }
  };
  for (let i = -7; i <= 7; i++) for (let j = -9; j <= 7; j++) {
    if (abs(i) < 2 && abs(j) < 2) continue; const x0 = -42 + 102 * i, x1 = x0 + 86, z0 = -36 + 84 * j, z1 = z0 + 70; if (z1 > RIVER.z0 - 6 && z0 < RIVER.z1 + 6) continue; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, near = max(abs(i), abs(j)) === 2, north = cz < 0 ? min(1, -cz / 200) : 0, far = hypot(cx, cz), over = cz < RIVER.z0; if (far > 760) continue;
    const nx = far > 420 ? 2 : 3, nz = 2, wx = (x1 - x0) / nx, wz = (z1 - z0) / nz; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const gap = 2 + rnd() * 3, mx = x0 + wx * a + gap / 2, mz = z0 + wz * b + gap / 2, px = x0 + wx * (a + 1) - gap / 2, pz = z0 + wz * (b + 1) - gap / 2;
        let y = over ? -26 + rnd() * 24 : near ? (north > .3 ? -24 + rnd() * 12 : -8 + rnd() * 14) : -14 + rnd() * 26 - north * 16, tall = false; const p = over ? .22 + (hypot(cx + 30, cz + 470) < 210 ? .3 : 0) : north > .4 ? 0 : near ? .05 : .16;
        if (rnd() < p) { tall = true; y = over ? 14 + rnd() * 80 + (hypot(cx + 30, cz + 470) < 170 ? 45 : 0) : 26 + rnd() * (near ? 26 : 78); } const s = tall ? 3 + rnd() * 5 : 0; lot(mx + s, mz + s * .6, px - s, pz - s * .6, y, tall); } if ((i + j) % 4 === 0) yield;
  }
  yield; W.add(g, { facade: UN.layer, cells: [306, 252], cast: false }); W.add(t, { cells: [306, 252], cast: false }); W.beacons = W.add(e, { cast: false }); yield;
}
function farTank(t, x, y, z) { t.set({ ...SOOT }); for (const a of [1, 3, 5, 7]) t.push(x + cos(a * PI / 4) * 1.3, y, z + sin(a * PI / 4) * 1.3).block(.16, 3.2, .16, { t: false }).pop(); t.set({ l: 'wood', c: [.30, .20, .15], u: .5 }); t.push(x, y + 3.2, z).lathe([[1.6, 0], [1.6, 2.9], [1.7, 2.9], [.02, 4.2]], 9, { keep: 1 }).pop(); }

// ---- the streets, all in one flat sheet: lamps' pools, wet asphalt, and lights that move along the lanes too far off for real cars
export function streets(W) {
  const g = new THREE.PlaneGeometry(1700, 1500, 1, 1).rotateX(-PI / 2).translate(0, STREET, -60), U = W.R.U; const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uTime: U.uTime, uGain: U.uGain, uNight: UN.uNight, uSkyUp: U.uSkyUp, uWv: UN.uWv, uWc: UN.uWc },
        vertexShader: 'out vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: /* glsl */`precision highp float; in vec3 p; out vec4 o; uniform float uTime,uGain,uNight; uniform vec3 uSkyUp,uWc; uniform vec4 uWv;
    float h1(float n){ return fract(sin(n*12.9898)*43758.5453); } float h2(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); } float vn(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    // lights along one lane. s: along, w: across from its middle, v: speed, id
    vec3 lane(float s, float w, float v, float id, float px){ float g=23.,q=s-v*uTime+id*7.7,c=floor(q/g),x=(fract(q/g)-.5)*g+(h1(c+id*3.1)-.5)*9.; if(h1(c*1.7+id)<.30) return vec3(0.); float dir=sign(v),a=x*dir; float e=.35+px; vec2 d=vec2(a-2.,abs(w)-.6); vec3 l=vec3(1.,.93,.78)*exp(-dot(d,d)/(e*e))*2.4;
    d=vec2(a+2.1,abs(w)-.6); l+=vec3(1.,.06,.03)*exp(-dot(d,d)/(e*e))*1.6; float b=max(a-2.5,0.); l+=vec3(1.,.90,.72)*.26*step(2.2,a)*exp(-b*.22)*exp(-w*w/(1.0+b*.4)); return l; }
    void main(){ float px=length(fwidth(p.xz))*.7; float ax=mod(p.x+50.+51.,102.)-51.,sz=mod(p.z+43.+42.,84.)-42.; float ia=floor((p.x+101.)/102.),is=floor((p.z+85.)/84.); float ra=smoothstep(5.9+px,5.7-px,abs(ax)),rs=smoothstep(4.7+px,4.5-px,abs(sz)),road=max(ra,rs); float n=vn(p.xz*.35)*.5+vn(p.xz*1.7)*.5; vec3 al=mix(vec3(.13,.125,.13),vec3(.035,.036,.042),road)*(.7+.6*n);
      if(ra>.5&&rs<.5) al=mix(al,vec3(.30,.29,.24),smoothstep(.16+px,.10,abs(abs(ax)-.14))+smoothstep(.10+px,.04,abs(abs(ax)-3.1))*step(.55,fract(p.z/7.))); if(rs>.5&&ra<.5) al=mix(al,vec3(.30,.28,.18),smoothstep(.14+px,.06,abs(sz))*step(.5,fract(p.x/6.))); if((abs(abs(ax)-7.8)<1.6&&rs>.5)||(abs(abs(sz)-6.4)<1.4&&ra>.5)){
    float z=abs(abs(ax)-7.8)<1.6?p.z:p.x; al=mix(al,vec3(.34),step(.5,fract(z/1.2))*.8); }
      vec3 L=uSkyUp*.10; vec2 q=vec2(abs(ax)-6.6,mod(p.z,24.)-12.); L+=vec3(1.,.62,.30)*1.5/(1.+dot(q,q)*.055)*step(abs(ax),13.); q=vec2(mod(p.x+6.,22.)-11.,abs(sz)-5.4); L+=vec3(1.,.66,.34)*1.2/(1.+dot(q,q)*.06)*step(abs(sz),11.); vec3 c=al*L;
      float w=smoothstep(.45,.62,vn(p.xz*.14)); c+=w*road*vec3(1.,.55,.25)*.05*(.4+n); // light from windows and signs lying on the wet road
      if(ra>.4&&rs<.6){ float v=8.+h1(ia)*3.; c+=lane(p.z,ax-4.4,v,ia*4.+1.,px)+lane(p.z,ax-1.6,v*1.25,ia*4.+2.,px)+lane(p.z,ax+1.6,-v*1.2,ia*4.+3.,px)+lane(p.z,ax+4.4,-v,ia*4.+4.,px); } else if(rs>.4){ float v=7.+h1(is+9.)*3.; c+=lane(p.x,sz-2.2,v,is*3.+51.,px)+lane(p.x,sz+2.2,-v,is*3.+52.,px); }
      // people on the pavements: small dark shapes with a glint of a lit screen now and then
      if(road<.5){ vec2 k=p.xz*.55+vec2(uTime*.35*(h1(floor(p.x*.3))-.5),uTime*.4*(h1(floor(p.z*.3))-.5)); vec2 i=floor(k),f=fract(k)-.5; float on=step(.86,h2(i)); c*=1.-on*.7*smoothstep(.22,.12,length(f)); }
      if(uWv.z>0.){ float d=length(p.xz-uWv.xy),kk=smoothstep(uWv.z,uWv.z-14.,d)*(1.-smoothstep(uWv.w,uWv.w-22.,d)); c=mix(c,uWc*dot(c,vec3(.3,.6,.1))*1.7,kk); } o=vec4(c*uGain,.4); }` }); const s = new THREE.Mesh(g, m); W.root.add(s); s.updateMatrixWorld(); return s;
}
// real cars where you can look straight down on them
const LANES = [[-54.4, 1, 1], [-51.6, 1, 1.25], [-48.4, 1, -1.2], [-45.6, 1, -1], [47.6, 1, 1], [56.4, 1, -1], [-45.2, 0, 1], [-40.8, 0, -1], [38.8, 0, 1], [43.2, 0, -1]];
export function cars(W) {
  const g = new Geo(31), n = 64, rnd = random(9); g.set({ l: 'plastic', c: [1, 1, 1], r: -.25 }); g.push(0, .62, 0).box(1.8, .62, 4.3, .12).pop(); g.set({ l: 'plastic', c: [.03, .035, .05], r: -.3 }); g.push(0, 1.12, -.2).box(1.5, .5, 2.2, .14).pop(); g.set({ l: 'plastic', c: [1.6, 1.5, 1.25], g: 7 });
    for (const s of [-.62, .62]) g.push(s, .66, 2.16).box(.34, .16, .04, 0).pop(); g.set({ l: 'plastic', c: [1.8, .06, .04], g: 5 }); for (const s of [-.62, .62]) g.push(s, .72, -2.16).box(.36, .14, .04, 0).pop(); const geo = g.geometry(), PAL = [[.9, .55, .08], [.9, .55, .08], [.05, .06, .08], [.5, .52, .55], [.75, .75, .74], [.25, .04, .04], [.04, .09, .20]];
    geo.setAttribute('iTint', tints(Array.from({ length: n }, (_, i) => PAL[i % PAL.length].map(v => v)).map(c => [...c, .5])));
  const q = new THREE.InstancedMesh(geo, W.mat({ tint: 1 }), n); q.frustumCulled = false; W.R.add(q, { actor: true }); const pg = new THREE.InstancedBufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 2.6, 0, 1, -2.6, 0, 1]), 3));
    pg.setIndex([0, 2, 1, 0, 3, 2]); const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); at.setUsage(THREE.DynamicDrawUsage); pg.setAttribute('aP', at); pg.instanceCount = n;
  const beam = new THREE.Mesh(pg, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uGain: W.R.U.uGain },
        vertexShader: 'in vec4 aP; out vec2 q; void main(){ q=vec2(position.x/mix(1.,2.6,position.z),position.z); vec2 f=aP.w>.5?vec2(0.,aP.z):vec2(aP.z,0.); vec2 r=vec2(f.y,-f.x); vec2 w=aP.xy+f*(2.2+position.z*13.)+r*position.x; gl_Position=projectionMatrix*viewMatrix*vec4(w.x,' + (STREET + .06).toFixed(2) + ',w.y,1.); }',
        fragmentShader: 'precision highp float; in vec2 q; out vec4 o; uniform float uGain; void main(){ float a=(1.-q.y)*(1.-q.y)*smoothstep(1.,.2,abs(q.x))*smoothstep(0.,.06,q.y); o=vec4(vec3(1.,.90,.70)*a*.42*uGain,1.); }' })); beam.frustumCulled = false; beam.renderOrder = 3; W.R.fx.add(beam);
  const L = Array.from({ length: n }, (_, i) => { const l = LANES[i % LANES.length]; return { l, s: -230 + ((i * 97.3) % 460), v: (7.4 + rnd() * 2) * abs(l[2]) }; }), M = new THREE.Matrix4();
    return dt => { for (let i = 0; i < n; i++) { const c = L[i], [k, ax, d] = c.l, dir = Math.sign(d); c.s += c.v * dir * dt; if (c.s > 230) c.s -= 460; if (c.s < -230) c.s += 460; const x = ax ? k : c.s, z = ax ? c.s : k; M.makeRotationY(ax ? (dir > 0 ? 0 : PI) : dir * PI / 2); M.setPosition(x, STREET, z);
        M.toArray(q.instanceMatrix.array, i * 16); at.setXYZW(i, x, z, dir, ax); } q.instanceMatrix.needsUpdate = true; at.needsUpdate = true; };
}

// ---- the river: the last of the sky lies in it, and long shaking columns from the lights on the far bank
export function river(W) {
  const g = new THREE.PlaneGeometry(1700, RIVER.z1 - RIVER.z0).rotateX(-PI / 2).translate(0, STREET + .3, (RIVER.z0 + RIVER.z1) / 2), U = W.R.U, S = W.R.skyU,
      m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uTime: U.uTime, uGain: U.uGain, uZen: S.uZen, uHor: S.uHor, uGlow: S.uGlow, uSunDir: U.uSunDir, uNight: UN.uNight }, vertexShader: 'out vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
        fragmentShader: /* glsl */`precision highp float; in vec3 p; out vec4 o; uniform float uTime,uGain,uNight; uniform vec3 uZen,uHor,uGlow,uSunDir; float h2(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); } float vn(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec3 v=normalize(p-cameraPosition); vec2 q=p.xz*vec2(.16,.42); vec2 n=vec2(vn(q+uTime*.35)+vn(q*2.3-uTime*.5)*.5-.75,vn(q*1.1+9.-uTime*.3)+vn(q*2.7+uTime*.4)*.5-.75); vec3 N=normalize(vec3(n.x*.10,1.,n.y*.16)),r=reflect(v,N); r.y=abs(r.y); float h=r.y; vec3 c=mix(uHor,uZen,1.-exp(-h*3.));
    float az=clamp(dot(normalize(r.xz),normalize(uSunDir.xz))*.5+.5,0.,1.); c+=uGlow*pow(az,4.)*exp(-h*5.)*.6; float F=.03+.97*pow(1.-max(dot(-v,N),0.),5.); c*=F; c+=vec3(.004,.010,.018);
      float x=p.x+n.x*5.*(1.+(p.z+318.)*.02)-v.x/v.z*(p.z+318.); vec2 k=vec2(floor(x/3.1),0.); float l=step(.35,h2(k)),b=h2(k+7.); vec3 w=b<.62?vec3(1.,.60,.26):b<.8?vec3(1.,.25,.30):b<.9?vec3(.30,.85,1.):vec3(1.,.9,.7); float sl=smoothstep(.5,.1,abs(fract(x/3.1)-.5));
    c+=w*l*sl*h2(k+3.)*F*(.75+.35*uNight)*(.35+.65*vn(vec2(x*.2,p.z*.55-uTime*1.4)))*exp(-(p.z+318.)*.010); o=vec4(c*uGain,0.); }` });
        const s = new THREE.Mesh(g, m); W.root.add(s); s.updateMatrixWorld();
  // two bridges, their cables strung with lamps
  const b = new Geo(41), L = new Geo(42), Y = STREET + 17, z0 = RIVER.z1 + 14, z1 = RIVER.z0 - 14, mid = (z0 + z1) / 2; for (const [x, kind] of [[-152, 0], [154, 1], [-458, 1], [460, 0]]) {
    b.set({ l: 'panel', c: [.20, .22, .27], u: .2 }); b.push(x, Y - 1, mid).box(13, 2, z0 - z1, 0).pop(); L.set({ l: 'plastic', c: [1.7, 1.15, .62], g: 5 }); for (let z = z1 + 6; z < z0; z += 13) for (const s of [-6.2, 6.2]) L.push(x + s, Y + 5, z).box(.5, .35, .5, 0).pop(); b.set({ ...SOOT, c: [.12, .13, .17] });
      if (kind === 0) for (const z of [mid - 33, mid + 33]) { for (const s of [-6.4, 6.4]) b.push(x + s, STREET - 2, z).block(2.2, 62, 3.0).pop(); for (const y of [Y + 12, Y + 24, Y + 40]) b.push(x, y, z).box(13, 2.0, 2.2, 0).pop(); } else for (const z of [mid - 34, mid, mid + 34]) b.push(x, STREET - 2, z).block(12, 18, 4).pop();
    for (const s of [-6.4, 6.4]) { const top = Y + 41, P = []; if (kind === 0) { const f = z => { const a = mid - 33, c = mid + 33; return z < a ? Y + 1 + (top - Y - 1) * ((z - z1) / (a - z1)) ** 1.6 : z > c ? Y + 1 + (top - Y - 1) * ((z0 - z) / (z0 - c)) ** 1.6 : top - 32 * (1 - ((z - mid) / 33) ** 2); };
          for (let i = 0; i <= 40; i++) { const z = z1 + (z0 - z1) * i / 40; P.push([x + s, f(z), z]); } } else for (let i = 0; i <= 40; i++) { const u = i / 40, z = z1 + (z0 - z1) * u; P.push([x + s, Y + 1 + 15 * abs(sin(u * PI * 3)), z]); } b.tube(P, .42, 4, { keep: 1 });
          L.set({ l: 'plastic', c: kind ? [.5, 1.2, 1.7] : [1.7, 1.3, .8], g: 4 }); P.forEach((p, i) => { if (i % 2) L.push(...p).box(.62, .62, .62, 0).pop(); }); b.set({ ...SOOT, c: [.12, .13, .17] }); P.forEach((p, i) => { if (i % 2 === 0 && p[1] - Y > 1.5) b.push(p[0], Y, p[2]).block(.16, p[1] - Y, .16, { t: false }).pop(); }); } }
      W.add(b, { cast: false, cells: [306, 0] }); W.add(L, { cast: false, cells: [306, 0] }); void curve;
}
export { SOOT, COPE }; void HALF; void height;
