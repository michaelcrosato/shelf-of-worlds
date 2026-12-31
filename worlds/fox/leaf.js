// Leaves that know what time of year it is. Every card of leaves asks season() where it hangs, takes one season as its own, and wears that season's spray and colour: new leaves, blossom, deep green, gold,
// or in winter bare twigs. When the year turns, each card shrinks away and grows again as the next. Flowers, ferns and mushrooms come up out of the ground in their own season and go back into it.
//   surface options read here (through DRESS in mood.js):  coat: a name from COAT    sea: [spring, summer, autumn, winter], how much it belongs to each    tone: a colour for each of the four
import { THREE } from '../../engine/world.js';
import { random } from '../../engine/gfx/geo.js';
import { leafGeo } from '../../engine/gfx/foliage.js';
import { SEASON_GLSL, YEAR_U } from './plan.js';
const { sin, cos, PI, sqrt, hypot, min } = Math;
// the sheet of sprays (world.leaves in index.js), by name
export const CELL = { broad: 0, twig: 1, needle: 2, blossom: 3, fern: 4, hazel: 5, reed: 6, ivy: 7 };
const BARE = ['twig', [.36, .30, .29], [.66, .60, .62]];
// for spring, summer, autumn and winter: which spray, and two colours that its cards vary between. cling: how many brown leaves stay on in winter
export const COAT = {
  oak: { cling: .08, of: [['broad', [.92, 1.12, .30], [1.22, 1.20, .40]], ['broad', [.19, .54, .12], [.36, .74, .17]], ['broad', [1.28, .80, .17], [1.02, .46, .12]], BARE] },
  elm: { cling: .06, of: [['broad', [.80, 1.32, .30], [1.10, 1.48, .40]], ['broad', [.17, .50, .11], [.32, .70, .16]], ['broad', [1.66, .52, .10], [1.72, .86, .16]], BARE] },
  birch: { cling: .02, of: [['broad', [.86, 1.40, .34], [1.20, 1.50, .46]], ['broad', [.32, .70, .18], [.50, .86, .24]], ['broad', [2.0, 1.32, .24], [1.9, .98, .18]], BARE] },
  cherry: { cling: .01, of: [['blossom', [1.05, .98, 1.0], [1.16, 1.06, 1.08]], ['broad', [.30, .66, .18], [.44, .78, .22]], ['broad', [1.62, .36, .12], [1.7, .60, .14]], BARE] },
  small: { cling: .03, of: [['hazel', [.86, 1.40, .34], [1.16, 1.50, .44]], ['hazel', [.22, .60, .14], [.40, .78, .20]], ['hazel', [2.0, 1.22, .22], [1.9, .74, .15]], BARE] },
  bramble: { cling: .42, of: [['hazel', [.60, 1.06, .28], [.90, 1.30, .36]], ['hazel', [.20, .50, .14], [.34, .66, .19]], ['hazel', [1.10, .24, .15], [.72, .52, .15]], ['twig', [.50, .28, .26], [.40, .32, .30]]] },
  ivy: { cling: 0, of: [['ivy', [.62, .96, .50], [.90, 1.22, .55]], ['ivy', [.42, .74, .38], [.62, .94, .46]], ['ivy', [.50, .66, .34], [.90, .52, .28]], ['ivy', [.34, .56, .42], [.48, .66, .50]]] }
};
const V3 = c => new THREE.Vector3(...c);
export function wear(m, name, sheet, base) {
  const K = COAT[name], o = sheet.cell(CELL[base || K.of[1][0]]); Object.assign(m.uniforms, YEAR_U, { uLfA: { value: K.of.map(s => V3(s[1])) }, uLfB: { value: K.of.map(s => V3(s[2])) }, uLfO: { value: K.of.map(s => { const c = sheet.cell(CELL[s[0]]); return new THREE.Vector2(c[0] - o[0], c[1] - o[1]); }) }, uLfW: { value: K.cling } });
  m.vertexShader = m.vertexShader.replace('void main(){', SEASON_GLSL + '\nin vec3 aC; uniform vec3 uLfA[4],uLfB[4]; uniform vec2 uLfO[4]; uniform float uLfW;\nvoid main(){').replace('vec4 w=M*vec4(p,1.);', `
    { vec3 C=(M*vec4(aC,1.)).xyz; vec4 q=season(C.xz),h=fract(sin(vec4(dot(C,vec3(1.99,7.23,3.72)),dot(C,vec3(3.35,1.14,8.16)),dot(C,vec3(7.16,5.24,.915)),dot(C,vec3(2.65,6.73,4.16))))*4758.5),v=q*(.35+1.3*h); int k=0; float b=v.x,c=0.; for(int i=1;i<4;i++){ if(v[i]>b){ c=b; b=v[i]; k=i; } else c=max(c,v[i]); }
      float z=smoothstep(0.,.12,b-c); if(k==3&&h.z<uLfW){ k=2; z*=.55; } p=aC+(p-aC)*z; vUv=uv+uLfO[k]; vCol.rgb*=mix(uLfA[k],uLfB[k],h.y); }
    vec4 w=M*vec4(p,1.);`);
  return m;
}
// comes up in its season
export function gate(m, sea, tone) {
  Object.assign(m.uniforms, YEAR_U, { uSeaK: { value: sea } }); if (tone) m.uniforms.uSeaT = { value: tone.map(V3) };
  m.vertexShader = m.vertexShader.replace('void main(){', SEASON_GLSL + `\nuniform vec4 uSeaK;${tone ? ' uniform vec3 uSeaT[4];' : ''}\nvoid main(){`).replace('vec4 w=M*vec4(p,1.);', `{ vec2 c=M[3].xz; vec4 q=season(c); float h=fract(sin(dot(c,vec2(12.99,78.23)))*43758.5),g=smoothstep(h*.45,h*.45+.35,dot(q,uSeaK)); p*=g; ${tone ? 'vCol.rgb*=q.x*uSeaT[0]+q.y*uSeaT[1]+q.z*uSeaT[2]+q.w*uSeaT[3];' : ''} }\n    vec4 w=M*vec4(p,1.);`); return m;
}
// the middle of every card, so that it can shrink about it (four corners each, as leafGeo lays them)
export function mids(g) { const P = g.attributes.position.array, n = P.length / 3, C = new Float32Array(n * 3); for (let i = 0; i < n; i += 4) for (let e = 0; e < 3; e++) { const m = (P[i * 3 + e] + P[i * 3 + 3 + e] + P[i * 3 + 6 + e] + P[i * 3 + 9 + e]) / 4; for (let k = 0; k < 4; k++) C[(i + k) * 3 + e] = m; } g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); return g; }
// cards of leaves at places [[x, y, z, size], ...] about a middle c
export const spray = (L, sheet, cell, c, seed = 3, keep = 1) => mids(leafGeo({ K: { sheet: CELL[cell], col: [1, 1, 1] }, cards: L.map(([x, y, z, s, ao]) => { const n = [x - c[0], y - c[1], z - c[2]], l = hypot(...n) || 1; return { p: [x, y, z], n: n.map(v => v / l), s, ao: ao ?? min(1, .42 + .5 * l / (c[3] || 1)) }; }) }, sheet, keep, seed));
// places for the leaves of a bush: many stems from one foot that lean apart. -> { L: cards, stems }
export function bush(seed, { h = 2.2, w = 1.3, n = 34, stems = 7, size = .74, low = .3 } = {}) {
  const R = random(seed * 61 + 7), S = [], L = []; for (let i = 0; i < stems; i++) { const a = i / stems * 2 * PI + R(-.3, .3), r = w * R(.55, 1), H = h * R(.75, 1.05), P = []; for (let k = 0; k <= 3; k++) { const t = k / 3; P.push([sin(a) * r * t ** 1.6, H * t * (1 - .12 * t), cos(a) * r * t ** 1.6]); } S.push(P); }
  for (let i = 0; i < n; i++) { const P = S[i % stems], t = low + (1 - low) * sqrt(R()), k = min(2, Math.floor(t * 3)), f = t * 3 - k, q = P[k].map((v, e) => v + (P[k + 1][e] - v) * f + R(-.24, .24) * w); q[1] = Math.max(size * .3, q[1]); L.push([...q, size * R(.8, 1.2)]); } return { L, stems: S };
}
