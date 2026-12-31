// The reef itself: rock meshed from the shape in plan.js, with real overhangs, a channel and a cave, painted by what would grow on it.
import * as THREE from 'three';
import { meshField } from '../../engine/gfx/people.js';
import { LAYER, packLook } from '../../engine/gfx/geo.js';
import { rock, wall, height, caveD, n3, n2, HEADS, sm, lerp, garden } from './plan.js';
const { min, max, abs, hypot, floor, ceil } = Math;
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// thin crusts of colour that live on rock in the light, each garden with its own two, and barer stone between them, deeper down and underneath
const CRUST = [[[1.7, .50, .74], [1.05, .58, 1.3]], [[1.65, 1.0, .40], [.88, 1.10, .50]], [[.70, .98, 1.5], [1.45, 1.38, 1.25]]], STONE = [.72, .66, .60], DEEP = [.44, .50, .58];
function paint(x, y, z, ny) { const a = n3(x * .11, y * .13, z * .11), b = n3(x * .45 + 7, y * .45, z * .45), c = n3(x * .9, y * .9 + 5, z * .9), lit = sm((ny + .35) / 1.0) * lerp(1, .45, sm((-6 - y) / 14)), k = CRUST[garden(x, z)]; let col = mixc(mixc(STONE, DEEP, sm((-8 - y) / 14)), mixc(k[0], k[1], sm((a - .40) / .16)), sm((c * .35 + b * .65 - .43) / .14) * lit * .92); const v = .58 + .55 * c + .16 * ny; return col.map(e => e * v); }
// the texture is laid from three sides and blended, so that it wraps round overhangs without seams; living crust shows where the paint is strong
export function stone(R, tex) {
  const m = R.surface(tex, { bump: 1.9 }), a = 'vec4 A=texture(uAlb,vec3(vUv,vLayer)),T=texture(uNrm,vec3(vUv,vLayer));', b = 'vec3 dpx=dFdx(vP)'; let f = m.fragmentShader; if (!f.includes(a) || !f.includes(b)) throw new Error('the surface shader changed: rock.js needs a look');
  f = f.replace(a, `vec3 tw=pow(abs(N),vec3(5.)); tw/=tw.x+tw.y+tw.z; vec4 A=vec4(0.),T=vec4(0.); vec3 tn=vec3(0.); float sc=.24,cr=${LAYER.coral}.; float cw=smoothstep(.50,.68,vn3(vP*.42+3.)*.7+vn3(vP*1.3)*.3)*smoothstep(-.25,.5,N.y);
    for(int i=0;i<3;i++){ float w=tw[i]; if(w<.06) continue; vec2 q=i==0?vP.zy:i==1?vP.xz:vP.xy; vec4 a=texture(uAlb,vec3(q*sc,vLayer)),t=texture(uNrm,vec3(q*sc,vLayer)); if(cw>.02){ a=mix(a,texture(uAlb,vec3(q*.55,cr)),cw); t=mix(t,texture(uNrm,vec3(q*.55,cr)),cw); } A+=a*w; T+=t*w; vec2 e=(t.rg*2.-1.)*w; tn+=i==0?vec3(0.,e.y,e.x):i==1?vec3(e.x,0.,e.y):vec3(e.x,e.y,0.); }`);
  const i = f.indexOf(b), j = f.indexOf('Nb=normalize(TT*im*nm.x+BB*im*nm.y+N);', i); f = f.slice(0, i) + 'Nb=normalize(N+tn*uBump);' + f.slice(j + 'Nb=normalize(TT*im*nm.x+BB*im*nm.y+N);'.length); m.fragmentShader = f; return m;
}
export function* reefRock(W) {
  const R = W.R, mat = W.stone = stone(R, W.tex), fine = R.qualityId === 'high' || R.qualityId === 'ultra' || R.qualityId === 'finest', h = fine ? .52 : .66, out = [], pts = [];
  const mesh = (lo, hi, hh, only) => {
    const P = [], N = [], idx = []; meshField((x, y, z) => rock(x, y, z), lo, hi, hh, (x, y, z, a, b, c) => { P.push(x, y, z); N.push(a, b, c); }, idx); if (!idx.length) return;
    const map = new Map(), p = [], n = [], c = [], I = [];
    for (let i = 0; i < idx.length; i += 3) { const T = [idx[i], idx[i + 1], idx[i + 2]]; if (T.every(v => P[v * 3 + 1] < height(P[v * 3], P[v * 3 + 2]) - .35)) continue; if (only && !only((P[T[0] * 3] + P[T[1] * 3] + P[T[2] * 3]) / 3, 0, (P[T[0] * 3 + 2] + P[T[1] * 3 + 2] + P[T[2] * 3 + 2]) / 3)) continue; for (const v of T) { let q = map.get(v); if (q === undefined) { map.set(v, q = p.length / 3); const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; p.push(x, y, z); n.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); c.push(...paint(x, y, z, N[v * 3 + 1]), x < -8 && x > -40 ? 1 - .93 * sm((1.1 - caveD(x + N[v * 3] * .8, y + N[v * 3 + 1] * .8, z + N[v * 3 + 2] * .8)) / 1.6) * sm((-3 - y) / 5) * (1 - .75 * sm((-24 - z) / 6)) : 1); } I.push(q); } }
    if (!I.length) return; const k = p.length / 3, t = new Float32Array(k * 2), f = []; for (let i = 0; i < k; i++) f.push(LAYER.reef, 0, 0, 0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); packLook(g, k, n, t, c, f); g.setIndex(new THREE.BufferAttribute(k > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeBoundingSphere(); out.push(W.add(g, { material: mat, ground: 1, dens: 1 }));
    // places for things to grow: a point on each piece of rock, with the way it faces
    for (let i = 0; i < I.length; i += 3) { const q = I[i], u = I[i + 1], v = I[i + 2]; pts.push([(p[q * 3] + p[u * 3] + p[v * 3]) / 3, (p[q * 3 + 1] + p[u * 3 + 1] + p[v * 3 + 1]) / 3, (p[q * 3 + 2] + p[u * 3 + 2] + p[v * 3 + 2]) / 3, n[q * 3], n[q * 3 + 1], n[q * 3 + 2]]); }
  };
  const step = 13, nx = ceil(step / h) + 2, row = (x0, h, nx) => { let a = 99, b = -99; for (let x = x0; x <= x0 + nx * h; x += 1) { const w = wall(x); a = min(a, w); b = max(b, w); } const but = x0 < -8 && x0 > -36 ? 9 : 0, g = v => floor(v / h) * h; mesh([x0, g(-27.5), g(a - 9 - but)], [x0 + (nx - 1) * h, 0, g(b + 14)], h); }; let x1 = -61; for (; x1 < 60; x1 += (nx - 2) * h) { row(x1, h, nx); yield; }
  // the wall runs on past where you can swim, more roughly made
  row(-61 + h - 18, 1.0, 20); yield; row(x1 + h - 1.0, 1.0, 12); yield;
  const hh = fine ? .34 : .42; for (const q of HEADS) { const r = q[3] + 1.6; if (abs(q[2] - wall(q[0])) < 13 + r && q[2] < wall(q[0]) + 14) { /* touches the wall: only its own part */ } mesh([q[0] - r, max(q[1] - r * q[4], q[1] - 2.6), q[2] - r], [q[0] + r, min(-.3, q[1] + r * q[4]), q[2] + r], hh, (x, y, z) => { const d = z - wall(x); return d > 16 || d < -12; }); } yield;
  W.rockPoints = pts; return out;
}
void n2;
