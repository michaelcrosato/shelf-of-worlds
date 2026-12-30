// The ground, the road, the river, and the country out to the horizon.
import { THREE } from '../../engine/world.js';
import { Geo, LAYER } from '../../engine/gfx/geo.js';
import { paintMap } from '../../engine/gfx/foliage.js';
import { COMMON, SUN } from '../../engine/gfx/glsl.js';
import { walls, cliff, bedColour } from './rock.js';
import { soil, tone, lies, KINDS } from './soil.js';
import { Floor } from '../../engine/gfx/floor.js';
import * as P from './plan.js';
const { sin, cos, max, min, abs, hypot, PI, floor, atan2 } = Math, { MAP, ROAD, LEN, AT, land, rock, whichRock, onRoad, side, at, noise, fbm, sm, mix, clamp, lake, river, RIVER, RAIL, onTrestle, tar, washboard, yard } = P;

const RED = [.66, .305, .185], PALE = [.80, .43, .275], DUSK = [.52, .22, .135], ROADC = [.92, .665, .515], MUD = [.98, .82, .66];
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
// the colour the ground takes at a place
export function earth(x, z, q = onRoad(x, z), kinds = soil(x, z)) {
  const n = fbm(x * .018, z * .018, 3), m = noise(x * .11 + 5, z * .11); let c = mixc(RED, n > .5 ? PALE : DUSK, abs(n - .5) * 2.2); const v = .86 + .28 * m; c = tone(c.map(a => a * v), kinds); const l = lake(x, z); if (l < 9) c = mixc(MUD, c, sm((l + 3) / 12));
  const d = rock(x, z); if (d < 14) c = mixc(c, [.70, .27, .14], .5 * (1 - sm(d / 14)) * (1 - .8 * kinds.k)); const r = river(x, z); if (r && r.d < 7) c = mixc([.42, .24, .15], c, sm((r.d - .3) / 5));
  { const w = max(yard(x, z), P.spur(x, z) * .9); if (w > 0) c = mixc(c, ROADC.map(k => k * (.80 + .20 * m)), w * .72); }
  if (q) { const a = abs(q.d), e = q.w; if (a < e + 5) { const rut = Math.exp(-(((a - 1.05) / .5) ** 2)), k = 1 - sm((a - e + .4) / 2.4); let rc = ROADC.map(w => w * (.84 + .22 * noise(q.s * .06, q.d * .25) + .16 * rut - .10 * Math.exp(-((a / .55) ** 2)) - .12 * sm((a - 2) / 1.2) * noise(q.s * .13, q.d)));
    if (washboard(q.s) > .3) rc = rc.map(w => w * (1 + .07 * sin(q.s * 7))); if (r && r.d < 2) rc = mixc([.46, .28, .18], rc, sm(r.d / 2)); const sl = P.inS(q.s, P.SLOT[0] - 6, P.SLOT[1] + 6) ? sm(min(P.ds(q.s, P.SLOT[0] - 6), P.ds(P.SLOT[1] + 6, q.s)) / 26) : 0;
    if (kinds.k > .01) { const h = rc[0] / ROADC[0]; rc = tone(rc, kinds, 1).map(w => w * (.55 + .45 * h)); } if (sl) rc = [rc[0] * (1 + .22 * sl), rc[1] * (1 - .08 * sl), rc[2] * (1 - .32 * sl)]; c = mixc(c, rc, k); } } return c;
}
// what the painted map holds: sand, road gravel, lake mud, stony dirt
// (how steep it is comes from a 2 m grid worked out once: asking the land four times for every dot is slow)
const slopes = () => { const G = 2, w = Math.ceil(MAP.size[0] / G) + 2, d = Math.ceil(MAP.size[1] / G) + 2, H = new Float32Array(w * d), S = new Float32Array(w * d); for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) H[j * w + i] = land(MAP.org[0] + i * G, MAP.org[1] + j * G);
  for (let j = 1; j < d - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; S[k] = hypot(H[k + 1] - H[k - 1], H[k + w] - H[k - w]) / (2 * G); }
  return (x, z) => { const u = clamp((x - MAP.org[0]) / G, 0, w - 1.01), v = clamp((z - MAP.org[1]) / G, 0, d - 1.01), i = floor(u), j = floor(v), k = j * w + i; return mix(mix(S[k], S[k + 1], u - i), mix(S[k + w], S[k + w + 1], u - i), v - j); }; };
export const splat = (R, steep = slopes()) => paintMap(R, MAP, 1024, (x, z) => { const q = onRoad(x, z), l = lake(x, z), n = noise(x * .09, z * .09), m = noise(x * .4, z * .4), r = river(x, z); let g = 0; if (q) g = 1 - sm((abs(q.d) - q.w - .2 + (m - .5) * 1.6) / 1.4); g = max(g, yard(x + (m - .5) * 1.4, z + (n - .5) * 2) * .9, P.spur(x + (m - .5), z) * .85); const lk = (1 - sm((l + 2 + (n - .5) * 9) / 5)) * (1 - g); const sl = steep(x, z), d = rock(x, z); let st = max(sm((sl - .30 + (n - .5) * .3) / .22), (1 - sm((d - 2) / 9)) * .9, r ? 1 - sm((r.d - 1) / 5) : 0, sm((n * .7 + m * .3 - .56) / .30) * .8) * (1 - g) * (1 - lk); const o = soil(x, z).w, free = (1 - g) * (1 - lk), ston = max(o[0] * .95, o[4] * .55), plate = o[1] * .34 + o[3] * .40, soft = o[2]; st = mix(st, free, ston) * (1 - soft * .9); const pl = lk + plate * free * .8; st *= 1 - plate * .8; return [max(0, 1 - g - pl - st), g, pl, st]; });

export function* ground(W) {
  const R = W.R, t = new Geo(1), map = splat(R); yield; t.set({ l: 'desert', c: [1, 1, 1] });
  const vert = (x, y, z, c, ao = 1, d = 99, s = 0) => t.v(x, y, z, 0, 1, 0, d, s, c, ao); // across the road and along it, for the ruts
  // ---- a strip that follows the road, fine across and along, and dips under the rest at its edges
  const N = ROAD.N, off = w => [-w - 11, -w - 8, -w - 5.4, -w - 3.6, -w - 2.3, -w - 1.5, -w - 1.0, -w - .5, -w - .05, -w + .6, -2.2, -1.45, -1.05, -.6, 0, .6, 1.05, 1.45, 2.2, w - .6, w + .05, w + .5, w + 1.0, w + 1.5, w + 2.3, w + 3.6, w + 5.4, w + 8, w + 11];
  const lim = (p, sg) => { let m = p.w + 11; for (let k = -6; k <= 6; k++) { const q = ROAD.P[(p.i + k + N) % N]; if (q.k * sg > .004) m = min(m, .80 / abs(q.k)); } return m; }; ROAD.P.forEach((p, i) => { p.i = i; }); ROAD.P.forEach(p => { p.eR = lim(p, 1); p.eL = lim(p, -1); });
  const gap = s => s > AT.tres0 + 1 && s < AT.tres1 - 1; let prev = -1; const nO = off(4).length; const edge = (n, a) => a > 0 ? ROAD.P[n % N].eR : ROAD.P[n % N].eL;
  for (let i = 0; i <= N; i++) { const p = ROAD.P[i % N]; if (gap(p.s)) { prev = -1; continue; } const st = t.p.length / 3;
    off(p.w).forEach((o, j) => { const e = edge(i, o), d = clamp(o, -e, e), x = p.x - p.tz * d, z = p.z + p.tx * d, out = j === 0 || j === nO - 1; const y = land(x, z), q = onRoad(x, z); vert(x, y - (out ? .55 : 0), z, earth(x, z, q), 1, d, i * ROAD.step); });
    if (prev >= 0) for (let j = 0; j < nO - 1; j++) { const a = prev + j, b = st + j; t.i.push(a, a + 1, b + 1, a, b + 1, b); } prev = st; } yield;
  // ---- the rest on a plain grid, with a hole where the strip lies
  const C = 4, nx = Math.round(MAP.size[0] / C), nz = Math.round(MAP.size[1] / C), id = new Int32Array((nx + 1) * (nz + 1)), dep = new Float32Array((nx + 1) * (nz + 1)), GY = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = MAP.org[0] + i * C, z = MAP.org[1] + j * C, q = onRoad(x, z), k = j * (nx + 1) + i; let e = -1; if (q && !gap(q.s)) { e = edge(q.i, q.d) - abs(q.d); } dep[k] = e; let y = land(x, z); const d = rock(x, z), r = d < 0 ? whichRock(x, z) : null;
    if (r && (r.kind === 'slot' || r.kind === 'rim') && d < -6.2) y = r.top - .9; if (e > 0) y -= min(1.1, .22 + e * .12); GY[k] = y; id[k] = vert(x, y, z, r && y > r.foot + 8 ? bedColour(r.top - .5).map(v => v * .62) : earth(x, z, q)); if (j % 40 === 0 && i === 0) yield; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (min(dep[a], dep[b], dep[c], dep[d]) > .6) continue; if ((i + j) & 1) t.i.push(id[a], id[c], id[b], id[b], id[c], id[d]); else t.i.push(id[a], id[c], id[d], id[a], id[d], id[b]); }
  // slopes, from the shape itself
  for (let i = 0; i < t.p.length; i += 3) { const x = t.p[i], z = t.p[i + 2], e = .7, gx = (land(x + e, z) - land(x - e, z)) / (2 * e), gz = (land(x, z + e) - land(x, z - e)) / (2 * e), l = hypot(gx, 1, gz); const d = rock(x, z);
    if (d < -4) { t.n[i] = 0; t.n[i + 1] = 1; t.n[i + 2] = 0; } else { t.n[i] = -gx / l; t.n[i + 1] = 1 / l; t.n[i + 2] = -gz / l; } } yield;
  // the ground as it is drawn: the strip by the road as it is, the rest straight between the corners of the grid
  W.seen = (x, z, q) => { if (q && !gap(q.s) && abs(q.d) < edge(q.i, q.d) - .5) return land(x, z); const u = clamp((x - MAP.org[0]) / C, 0, nx - .001), v = clamp((z - MAP.org[1]) / C, 0, nz - .001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * (nx + 1) + i, a = GY[k], b = GY[k + 1], c = GY[k + nx + 1], d = GY[k + nx + 2]; if (dep[k] > 0 || dep[k + 1] > 0 || dep[k + nx + 1] > 0 || dep[k + nx + 2] > 0) return land(x, z);
    return (i + j) & 1 ? (f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g)) : (g > f ? a + (d - c) * f + (c - a) * g : a + (b - a) * f + (d - b) * g); };
  W.floor = new Floor(W, { kinds: KINDS, at: lies(W.seen, earth), cell: .75, n: 48, low: .78, ragged: 1.6 }); const mat = W.mat({ terrain: { splat: map, tile: [.13, .19, .075, .17], lays: [LAYER.desert, LAYER.hardpack, LAYER.playa, LAYER.scree] }, bump: 1.1 }); W.floor.dress(mat, { road: 1 });
  W.ground = W.add(t, { material: mat, cells: [108, 108], ground: true, cast: true, dens: 0 }); W.groundTris = t.tris; yield;
}
export function* cliffs(W) { let tr = 0; for (const _ of walls((g, r) => { tr += g.tris; W.add(g, { cells: r.kind === 'slot' || r.kind === 'rim' ? [90, 90] : 0, cast: true, bump: 1.5, dens: 1 }); })) { void _; yield; } W.rockTris = tr; }

// ---- past the edge of the map: rolling desert to the horizon with buttes standing on it. Nothing here throws shadows
export function* beyond(W) {
  const [x0, z0] = MAP.org, [w, d] = MAP.size, per = 2 * (w + d), g = new Geo(2), nU = 150, D = [0, 14, 36, 70, 120, 190, 290, 420, 600, 840, 1150, 1500], rim = u => { let s = u * per; if (s < w) return [x0 + s, z0 + d]; s -= w; if (s < d) return [x0 + w, z0 + d - s]; s -= d; if (s < w) return [x0 + w - s, z0]; s -= w;
    return [x0, z0 + s]; }, cx = x0 + w / 2, cz = z0 + d / 2, st = 0;
  const top = (x, z, r, b) => mix(b, 4 + 16 * (fbm(x * .004 + 2, z * .004, 3) - .42) + 10 * sm((r - 500) / 900), sm(r / 90)); void st;
  g.set({ l: 'desert', c: [1, 1, 1], u: .05 }); const col = (x, z) => { const n = fbm(x * .006, z * .006, 3), c = mixc(RED, n > .5 ? PALE : DUSK, abs(n - .5) * 2); return c.map(v => v * 1.12); };
  for (let j = 0; j < D.length; j++) for (let i = 0; i <= nU; i++) { const [X, Z] = rim(i === nU ? 0 : i / nU), ax = X - cx, az = Z - cz, l = hypot(ax, az), x = X + ax / l * D[j] * 1.1, z = Z + az / l * D[j] * 1.1, b = land(clamp(X, x0 + 1, x0 + w - 1), clamp(Z, z0 + 1, z0 + d - 1)), y = j ? top(x, z, D[j], b) : b - .1, e = 8, h = (a, c) => top(a, c, D[j], b), gx = j ? (h(x + e, z) - h(x - e, z)) / (2 * e) : 0, gz = j ? (h(x, z + e) - h(x, z - e)) / (2 * e) : 0;
    g.v(x, y, z, -gx, 1, -gz, x * .045, z * .045, col(x, z)); }
  for (let j = 0; j < D.length - 1; j++) for (let i = 0; i < nU; i++) { const q = j * (nU + 1) + i; g.i.push(q, q + nU + 2, q + 1, q, q + nU + 1, q + nU + 2); }
  const G = [[-560, -420, 70, 118, .6], [-700, -140, 95, 96, .7], [-640, 190, 40, 132, .8], [-560, 330, 60, 74, .5], [-820, 420, 150, 88, .5], [-180, -620, 120, 84, .42], [130, -560, 44, 122, .7], [330, -640, 90, 102, .6], [560, -380, 62, 128, .62], [700, -160, 130, 90, .5], [620, 60, 34, 140, .8], [560, 260, 76, 92, .55], [820, 330, 120, 120, .5], [320, 520, 84, 80, .5], [40, 600, 52, 118, .7], [-260, 560, 110, 76, .42], [-920, -330, 120, 130, .5], [980, 60, 170, 110, .5], [420, 900, 160, 120, .5], [-60, -980, 200, 128, .5]];
  const s = new Geo(5); s.set({ l: 'strata', c: [1, 1, 1] });
    for (const [x, z, r, t, sq] of G) { const e = r * 1.4, y = 4;
    cliff(s, P.blob(x, z, r, { seed: r + x * .01, sq, ry: x * .01, n: 30, lobes: 3 + (r % 3) }), { closed: true, flip: false, foot: () => y + t * .26, top: t, seed: r + t, cap: 'centre', sp: 12, rowh: 40, lumps: 1, rough: 3.4, batter: 8, tall: 7, dome: 4, block: [11, 34], wave: 4, beds: 1.8, steps: [[.5, r * .16], [.82, r * .08]] });
    yield;
    // its skirt of scree
    const n = 26, q = g.p.length / 3; for (let j = 0; j <= 4; j++) for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, k = j / 4, c = cos(x * .01), si = sin(x * .01), R = mix(r * .92, r + e, k) * (1 + .10 * sin(a * 3 + x)), u = cos(a) * R, v = sin(a) * mix(r * sq * .92, r * sq + e, k), y1 = y - 6 + (t * .38) * (1 - k) ** 1.6 * (1 + .25 * sin(a * 7 + r));
      g.v(x + u * c - v * si, y1, z + u * si + v * c, cos(a) * .55 * c, 1, sin(a) * .55, u * .05, v * .05, [.66, .32, .20].map(m => m * (1 - .12 * sin(a * 9)))); } for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const a = q + j * (n + 1) + i; g.i.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } }
  const m = W.add(g, { cast: false, bump: .5 }); m.userData.ground = true; W.add(s, { cast: false, cells: [700, 700], bump: 1.2 }); yield;
}

// ---- the river: shallow, brown-green, quick, with the sky in it
export function water(W) {
  const R = W.R, g = new Geo(3), L = RIVER, st = [], M = 8; g.set({ l: 0, c: [1, 1, 1] }); let u = 0;
    for (let i = 0; i < L.length; i++) { const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, p = L[i]; if (i) u += hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); st.push(g.p.length / 3);
    for (let j = 0; j <= M; j++) { const v = j / M * 2 - 1, d = v * (p[3] + 2.6); g.v(p[0] - tz * d, p[2], p[1] + tx * d, tx, 0, tz, u, d, [1, 1, 1]); } }
  for (let i = 1; i < L.length; i++) for (let j = 0; j < M; j++) { const a = st[i - 1] + j, b = st[i] + j; g.i.push(a, a + 1, b + 1, a, b + 1, b); }
  const U = R.U, S = {}; for (const k of ['uTime', 'uWind', 'uGain', 'uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK', 'uVis', 'uBounce', 'uGround', 'uMap', 'uCloudSh', 'uEnv']) S[k] = U[k];
    Object.assign(S, { uSplash: W.splashU = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) } });
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, side: THREE.DoubleSide, uniforms: S, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'out vec3 vP,vT; out vec2 vQ; void main(){ vP=position; vT=normal; vQ=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: COMMON + SUN + /* glsl */`in vec3 vP,vT; in vec2 vQ; out vec4 o; uniform samplerCube uEnv; uniform float uGain; uniform vec4 uSplash[6];
    float hh(vec2 q){ return vn(q)*.6+vn(q*2.3+4.)*.3+vn(q*5.1)*.15; }
    void main(){ vec3 V=normalize(cameraPosition-vP); float dist=length(cameraPosition-vP); vec2 q=vec2(vQ.x-uTime*1.7,vQ.y*1.35+.5*sin(vQ.x*.3))*vec2(.55,1.15); float e=.08,h=hh(q); vec2 d=vec2(hh(q+vec2(e,0.))-h,hh(q+vec2(0.,e))-h)/e; for(int i=0;i<6;i++){ vec4 r=uSplash[i]; float age=uTime-r.z; if(age<0.||age>3.) continue; vec2 k=vP.xz-r.xy; float l=length(k); d+=k/(l+.01)*sin((l-age*2.2)*7.)*exp(-abs(l-age*2.2)*1.6)*exp(-age*1.4)*r.w; }
      vec3 T=normalize(vT),B=vec3(-T.z,0.,T.x); float fl=1./(1.+dist*.02); vec3 N=normalize(vec3(0.,1.,0.)-(T*d.x+B*d.y)*.34*fl); float nv=clamp(dot(V,N),0.,1.),F=.03+.97*pow(1.-nv,5.); float dep=max(0.,vP.y-groundY(vP.xz)); float s=sunShadow(vP,vec3(0.,1.,0.)); vec4 vis=skyVis(vP,.3); vec3 sky=skyLight(vec3(0.,1.,0.),vis); vec3 r=reflect(-V,N); r.y=abs(r.y)+.02; vec3 env=textureLod(uEnv,r,1.6).rgb; env=mix(sky*.8,env,clamp(vis.w*1.3,0.,1.));
      vec3 body=vec3(.105,.082,.042)*(uSunCol*s*.55+sky); vec3 H=normalize(uSunDir+V); float sp=pow(clamp(dot(normalize(N+vec3(d.x,0.,d.y)*.12),H),0.,1.),260.)*9.; vec3 col=mix(body,env,F)+uSunCol*s*sp*(.25+F*2.); float fo=smoothstep(.16,.0,dep-.05*h)*.55+smoothstep(.78,.98,h+.12*sin(vQ.x*.7))*.28; col=mix(col,(uSunCol*s*.5+sky)*vec3(.72,.66,.56),fo*.7); float a=clamp(.42+dep*1.5+F*.6+fo*.4,0.,.96)*smoothstep(-.02,.05,dep); o=vec4(min(col*uGain,vec3(30.)),a); }` });
  const me = new THREE.Mesh(g.geometry(), m); me.renderOrder = 2; me.userData.noRain = true; W.root.add(me); let k = 0; W.ring = (x, z, p = 1) => { W.splashU.value[k = (k + 1) % 6].set(x, z, R.time, p); }; return me;
}
// light falling into the slot from the gap above: each shaft is three crossed sheets, with a warm pool where it lands
export function shafts(W) {
  const R = W.R, S = R.look.sky.sun, l = hypot(...S), d = S.map(v => v / l), p = [], uv = [], k0 = [], idx = [], quad = (P, U, pool) => { const st = p.length / 3; P.forEach((q, i) => { p.push(...q); uv.push(...U[i]); k0.push(pool); }); idx.push(st, st + 1, st + 2, st, st + 2, st + 3); };
  for (const [s, w, o] of [[446, 1.5, 1.4], [451, .8, .2], [476, 1.9, -.7], [508, 1.6, 1.0], [513, .9, -.6], [541, 2.0, -1.0], [568, 1.7, .6], [574, .8, 1.6], [598, 1.8, .8]]) {
    const [x, z, q] = side(s, o), y0 = land(x, z), H = 27, top = v => [d[0] * H * v * .22, d[2] * H * v * .22];
      for (let a = 0; a < 3; a++) { const t = atan2(q.tx, q.tz) + PI / 2 + a * PI / 3, cx = Math.sin(t), cz = Math.cos(t);
      quad([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => { const [ex, ez] = top(v), r = w * (1.15 - .45 * v); return [x + cx * u * r + ex, y0 - .2 + v * H, z + cz * u * r + ez]; }), [[-1, 0], [1, 0], [1, 1], [-1, 1]], 0); }
    const r = w * 2.3, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let e = 0; e < 4; e++) { const [a, b] = c[e], X = x + a * r, Z = z + b * r; c[e] = [X, land(X, Z) + .10, Z]; } quad(c, [[-1, -1], [1, -1], [1, 1], [-1, 1]], 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('pool', new THREE.BufferAttribute(new Float32Array(k0), 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uGain: R.U.uGain, uTime: R.U.uTime, uWind: R.U.uWind },
    vertexShader: 'in float pool; out vec2 vQ; out vec3 vP; out float vK; void main(){ vQ=uv; vK=pool; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: COMMON + `in vec2 vQ; in vec3 vP; in float vK; out vec4 o; uniform float uGain; void main(){ float d=length(cameraPosition-vP),a; if(vK>.5){ a=smoothstep(1.,.15,length(vQ)); a*=a*(.7+.6*vn(vQ*3.+7.))*1.5; }
      else { a=smoothstep(1.,.0,abs(vQ.x)); a*=a*smoothstep(0.,.06,vQ.y)*(.45+.55*vQ.y)*smoothstep(1.,.78,vQ.y); a*=.55+.6*vn(vec2(vQ.x*3.+uTime*.05,vQ.y*3.-uTime*.04))+.35*vn(vec2(vQ.x*9.,vQ.y*7.+uTime*.1)); a*=.62*smoothstep(1.5,8.,d); } a*=smoothstep(130.,70.,d); o=vec4(vec3(1.,.60,.28)*a*.80*uGain,0.); }` }));
  m.renderOrder = 17; m.userData.noRain = m.userData.noMirror = true; m.frustumCulled = false; R.fx.add(m);
}
// heat over the dry lake: far off, seen almost flat, the ground turns to a strip of trembling sky
export function mirage(W) {
  const R = W.R, L = P.LAKE, n = 40, p = [L.x, L.y + .10, L.z], idx = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; p.push(L.x + cos(a) * L.rx * .86, L.y + .10, L.z + sin(a) * L.rz * .86); idx.push(0, 1 + (i + 1) % n, 1 + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uGain: R.U.uGain, uTime: R.U.uTime, uWind: R.U.uWind, uC: { value: new THREE.Vector4(L.x, L.z, L.rx * .86, L.rz * .86) } },
    vertexShader: 'out vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: COMMON + `in vec3 vP; out vec4 o; uniform float uGain; uniform vec4 uC; void main(){ vec3 v=vP-cameraPosition; float d=length(v),t=abs(v.y)/d; vec2 q=(vP.xz-uC.xy)/uC.zw; float w=vn(vec2(d*.10-uTime*.5,atan(v.x,v.z)*26.+uTime*.35)),k=vn(vec2(d*.35+uTime*1.3,atan(v.x,v.z)*70.));
      float a=smoothstep(.052,.022,t+(w-.5)*.020+(k-.5)*.008)*smoothstep(34.,62.,d)*smoothstep(1.,.80,length(q)); a*=.80; o=vec4(mix(vec3(.94,.78,.60),vec3(.46,.52,.78),clamp(t*26.-.1+(w-.5)*.5,0.,1.))*1.15*uGain*a,a); }` }));
  m.renderOrder = 3; m.userData.noRain = m.userData.noMirror = true; m.frustumCulled = false; R.fx.add(m);
}
void floor; void atan2; void LEN; void tar; void side; void at; void RAIL; void onTrestle;
