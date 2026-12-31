// The snow close to. Wind has drawn it into long low ridges with blue in the hollows; feet have packed it hard on the ways and polished it to ice here and there, with grit thrown down; straw lies by the
// stalls, twigs and cones under the firs (engine/gfx/floor.js); it has drifted up against walls, fences and posts; and every lit window by the ground throws its own shape out onto it.
import { THREE } from '../../engine/world.js';
import { Geo, LAYER } from '../../engine/gfx/geo.js';
import { Floor, meshed } from '../../engine/gfx/floor.js';
import * as P from './plan.js';
const { PI, sin, cos, max, min, abs, hypot, floor, atan2, exp } = Math, { ground, lane, path, sm, ICE, BRIDGE, STALLS, HOUSES, TREE, FIRE, MAP } = P;
const wav = (x, z) => .5 + .27 * sin(x * 1.3 + 1.7 * sin(z * .9)) + .23 * sin(z * 2.1 + 1.3 * sin(x * 1.7 + 2));

// ---- how high the snow you see is: the ground's own triangles (build.js lays them this wide), not the smooth height they were taken from
export const STEP = 1.02, seen = meshed(ground, MAP.org, MAP.size, Math.ceil(MAP.size[0] / STEP), Math.ceil(MAP.size[1] / STEP));

// ---- what lies where
const SNOW = [.80, .87, .96], TROD = [.66, .68, .72], lies = W => (x, z, o) => {
  const B = BRIDGE; if (abs(x) < B.w / 2 && z > B.z0 && z < B.z1) { o.kind = 'packed'; o.y = P.bridgeY(z) + .02; o.keep = .5; o.c = TROD; return; } const y = seen(x, z); if (y < ICE + .03 && z > -24) { o.kind = 'rime'; o.y = ICE + .006; o.keep = .35 + .65 * wav(x * .7, z * .7) ** 3; o.c = SNOW; return; }
  const l = abs(lane(x, z)); o.y = y; if (l < 5.4) { o.kind = l < 4 ? 'rime' : 'snow'; o.keep = l < 4 ? .3 : 1; o.c = SNOW; return; } const d = path(x, z, 3); let k = 9; for (const s of STALLS) k = min(k, hypot(s.x + sin(s.ry) * 1.5 - x, s.z + cos(s.ry) * 1.5 - z)); k = min(k, hypot(x - FIRE[0], z - FIRE[1]) + 1.2, (hypot(x - 11.8, z - 45.6) + .4)); // (the hay rack)
  let nook = 0; for (const t of W.shade || []) { const e = hypot(t[0] - x, t[1] - z) / t[2]; if (e < 1) nook = max(nook, 1 - e * e * .7); } o.nook = nook; o.kind = k < 3.1 + 1.1 * (wav(x, z) - .5) && d < .8 ? 'straw' : d < .1 ? 'packed' : 'snow'; o.c = o.kind === 'snow' ? SNOW : TROD; o.keep = o.kind === 'packed' ? .55 + .45 * wav(x * .4 + 3, z * .4) : 1; };
export const lay = W => { W.floor = new Floor(W, { kinds: ['snow', 'packed', 'straw', 'rime'], at: lies(W), cell: .5, ragged: .9, low: .54, share: { tuft: .12 }, tweak: { snow: SNOWY } }); };
// twigs, needles and cones under the trees, seed heads of last summer's grass out in the open
const SNOWY = { grit: [{ n: .45, r: .014, a: [.78, .84, .94], b: [.88, .92, .98], dust: .6 }, { n: .10, r: .010, a: [.24, .17, .12], b: [.14, .10, .08], nook: .8 }], under: { l: 'snow', tile: .62, bump: 2.1, tint: .55, deep: .06, mean: .74, track: 1 }, stone: [{ n: .30, r: .042, a: [.80, .86, .95], b: [.90, .93, .98], flat: .6, dust: .7 }, { n: .55, r: .036, a: [.26, .15, .08], b: [.17,
  .10, .06], flat: 1.05, dust: .35, nook: 1 }], plate: [{ n: .12, r: .12, a: [.16, .10, .06], b: [.28, .18, .11], wide: .05, curl: .9, nook: .92 }, { n: .55, r: .030, a: [.07, .11, .04], b: [.22, .13, .06], wide: .10, curl: .5, nook: .9 }], tuft: [{ n: .05, r: .20, a: [.40, .32, .18], b: [.78, .64, .38], wide: .5, lean: .35, stiff: .3 }, { n: 0, r: .01, a: [.1, .1, .1], b: [.1, .1,
  .1] }] };

// ---- the snow itself, in the ground's own material: ridges and hollows from one surface laid out large, grey where it is trodden, and ice
export function snowy(W, m) {
  const at = 'vec3 F0=mix(vec3(.04),alb,metal);', n = LAYER.snow.toFixed(1); if (!m.fragmentShader.includes(at)) throw new Error('village/ground.js: the surface shader has changed');
  m.fragmentShader = m.fragmentShader.replace(at, `
    { const mat2 wm=mat2(.93,-.37,.37,.93); vec2 q=wm*vP.xz; vec4 ma=texture(uAlb,vec3(q*vec2(.050,.105),${n})),mt=texture(uNrm,vec3(q*vec2(.050,.105),${n})),mb=texture(uNrm,vec3(q.yx*vec2(.31,.19)+.37,${n})); float sn=sp.x,tr=sp.y,hi=smoothstep(.40,.64,ma.a); vec2 g=((mt.rg*2.-1.)*vec2(.8,1.7)+(mb.gr*2.-1.)*.55)*wm;
      Nb=normalize(Nb+vec3(g.x,0.,g.y)*(sn*.85+tr*.30)); alb*=mix(vec3(1.),mix(vec3(.70,.82,1.02),vec3(1.06,1.04,1.01),hi),sn); float gr=vn(vP.xz*.7+11.)*.6+vn(vP.xz*2.9)*.4; alb*=mix(vec3(1.),mix(vec3(.60,.58,.58),vec3(.93,.95,.98),smoothstep(.25,.62,gr)),tr);
      float ic=smoothstep(.625,.72,vn(q.yx*vec2(.30,.74)+3.)*.62+vn(vP.xz*1.7+7.)*.27+vn(vP.xz*5.3)*.11)*smoothstep(.55,.9,tr)*smoothstep(.93,.985,N.y); float cr=smoothstep(.40,.72,vn(vP.xz*3.1+20.)*.55+vn(vP.xz*9.+4.)*.25+mt.r*.2); alb=mix(alb,mix(vec3(.085,.15,.22),vec3(.46,.55,.64),cr),ic*.9); rough=mix(rough,.05+.40*cr,ic); Nb=normalize(mix(Nb,N,ic*.93)); }
    ` + at); m.needsUpdate = true; W.floor.dress(m); return m;
}

// ---- drifts. A skirt of snow round a closed or open line: each point has the way out from it, how high and how far the snow has come
function skirt(C, L, rows = 4) { const s = C.low, n = rows - 1, [a, b] = [L[0], L[1]]; if ((b[1] - a[1]) * a[2] - (b[0] - a[0]) * a[3] < 0) L.reverse(); /* its upper side up */ s.set({ l: 'snow', c: [1, 1, 1], u: .5 }); s.surf((u, v) => { const [x, z, ox, oz, h, w] = L[Math.round(u * (L.length - 1))], X = x + ox * w * v, Z = z + oz * w * v, k = (1 - v) ** 1.7;
  return [X, seen(X, Z) + h * k - (v === 1 ? .035 : .004), Z]; }, L.length - 1, n, { both: false, size: [L.length * .5, 1.2], col: (u, v) => { const e = v < .01 ? .72 : 1; return [e * .98, e, e * 1.02, 1]; } }); }
export function drifts(W, C) {
  C.low = new Geo(14);
  // along the walls: deep on the side out of the wind, scraped away by the door and where people pass
  for (const h of HOUSES) { const X = h.w / 2 + .07, Z = h.d / 2 + .07, c = cos(h.ry), s = sin(h.ry), L = [], door = h.barn ? 0 : h.doorx ?? -h.w * .15, gap = h.barn ? 2.6 : 1.45, put = (u, v, a) => { const x = h.x + c * u + s * v, z = h.z - s * u + c * v, ox = c * sin(a) + s * cos(a), oz = -s * sin(a) + c * cos(a), lee = .5 + .5 * (ox * .92 + oz * .39), d = path(x + ox * .7,
    z + oz * .7, 2); let k = (.16 + .30 * wav(x * .8, z * .8) + .20 * lee) * (.25 + .75 * sm((d + .1) / 1)); if (cos(a) > .9 && v > 0) k *= sm((abs(u - door) - gap + .5) / .7); L.push([x, z, ox, oz, max(.012, k), .35 + 1.5 * k + .3 * lee]); };
    const run = (u0, v0, u1, v1, a, n) => { for (let i = 0; i <= n; i++) put(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n, a); }; const n = Math.round(X / .42), m = Math.round(Z / .6); run(-X, Z, X, Z, 0, n); put(X, Z, PI / 4); run(X, Z, X, -Z, PI / 2, m); put(X, -Z, PI * .75); run(X, -Z, -X, -Z, PI, n >> 1); put(-X, -Z, PI * 1.25); run(-X, -Z, -X, Z, PI * 1.5, m);
      put(-X, Z, PI * 1.75); put(-X, Z, 2 * PI); skirt(C, L); }
  // along the fences: a ridge on the side out of the wind, and a scoop on the other
  for (const F of C.fences || []) for (const e of [1, -1]) { const L = []; for (let i = 0; i + 1 < F.length; i++) { const [a, b] = F[i], [p, q] = F[i + 1], l = hypot(p - a, q - b), n = Math.ceil(l / .55), tx = (p - a) / l, tz = (q - b) / l; for (let k = i ? 1 : 0; k <= n;
    k++) { const t = k / n, x = a + (p - a) * t, z = b + (q - b) * t, end = i === 0 && k === 0 || i + 2 === F.length && k === n; L.push([x, z, -tz * e, tx * e, end ? .02 : .13 + .26 * wav(x * .9, z * .9), .55 + .7 * wav(z, x)]); } } L.forEach(p => { if (p[2] * .92 + p[3] * .39 < 0) p[5] *= .55; }); skirt(C, L, 4); }
  // round the foot of every post
  for (const [x, z, r] of C.feet || []) { const n = 9, L = []; for (let i = 0; i <= n; i++) { const a = -i / n * 2 * PI + 1, k = .10 + .12 * wav(x + i % n, z); L.push([x + cos(a) * r, z + sin(a) * r, cos(a), sin(a), k, .16 + k * 1.3]); } skirt(C, L.reverse(), 3); }
  W.add(C.low, { cells: [26, 27], cast: false, mirror: false, spark: 1, bump: .7 });
}

// ---- windows. The lamp in the room stands behind and above each pane; where its rays meet the snow, the window is drawn again, long and leaning, its bars in shadow, softer the further it has come
export function spill(W, C) {
  const p = [], q = [], c = [], I = [], back = 1.25, up = .62, U = 4, V = 6; for (const { m, w, h, hue, k } of C.panes || []) { const at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m), o = at(0, 0, 0), out = at(0, 0, 1).sub(o), side = at(1, 0, 0).sub(o), y0 = seen(o.x + out.x * 2, o.z + out.z * 2), H = o.y - y0;
    if (H > 2.6 || H < .5 || w * h < .45 || path(o.x + out.x * 3, o.z + out.z * 3, 6) > 5) continue; /* only where people come by */
    const top = h / 2 + up, st = p.length / 3, d0 = (H - h / 2) * back / (top + h / 2), far = min(5.4, (H + h / 2) * back / max(.12, top - h / 2)); for (let j = 0; j <= V; j++) for (let i = 0; i <= U;
      i++) { const d = d0 * .8 + (far * 1.04 - d0 * .8) * (j / V) ** 1.35, s = (i / U - .5) * 1.5 * w * (back + d) / back, x = o.x + out.x * d + side.x * s, z = o.z + out.z * d + side.z * s, y = seen(x, z), t = back / (back + d);
      p.push(x, y + .02 + d * .003, z); q.push(s * t / w, ((o.y + top - (o.y + top - y) * t) - o.y) / h, d, w / h); const e = k * 2.3 * w * h / (.5 + (back + d) ** 2 * .42); c.push(hue[0] * e, hue[1] * e, hue[2] * e); }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = st + j * (U + 1) + i; I.push(a, a + 1, a + U + 2, a, a + U + 2, a + U + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array(q), 4)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(c), 3)); g.setIndex(I); const U0 = W.R.U;
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uGain: U0.uGain,
    uK: W.spillK = { value: 1 } },
    vertexShader: 'in vec4 aQ; in vec3 aC; out vec4 vQ; out vec3 vC,vW; void main(){ vQ=aQ; vC=aC; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; in vec4 vQ; in vec3 vC,vW; out vec4 o; uniform float uGain,uK; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float s=.014+.016*vQ.z; vec2 b=smoothstep(vec2(.5+s),vec2(.5-s),abs(vQ.xy)); float bar=(1.-.85*smoothstep(.050+s,.010,abs(vQ.x)))*(1.-.80*smoothstep(.045+s,.010,abs(vQ.y-.16))); float cur=1.-.55*smoothstep(.30-s,.36+s,abs(vQ.x)); float g=.78+.44*n(vW.xz*9.)*n(vW.xz*2.3)*2.; o=vec4(vC*b.x*b.y*bar*cur*g*smoothstep(5.4,3.2,vQ.z)*uGain*uK,1.); }` });
  const M = W.spill = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 2; M.userData.noRain = M.userData.noMirror = true; (W.R.root || W.R.scene).add(M); void atan2; void exp;
}
