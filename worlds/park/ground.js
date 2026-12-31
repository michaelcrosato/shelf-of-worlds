// The park at your feet. Clover, daisies and thin places in the lawns, mown lines that turn from light to dark as you walk round them, long grass and roots at the foot of the trees, leaves and acorns in
// their shade, gravel that has crept out from under the paths (engine/gfx/floor.js), round spots of sun that slip through the leaves onto the walks, and old rocks with cracks, moss and their feet in the ground.
import { THREE } from '../../engine/world.js';
import { Geo, random } from '../../engine/gfx/geo.js';
import { Floor } from '../../engine/gfx/floor.js';
import { Pigeons } from '../../engine/kit/critters.js';
import { MAP, WALL, ROCK, ground, path, rock, shore, sm } from './plan.js';
import { PLAY, DIAMOND, CHESS, bare } from './extra.js';
const { PI, sin, cos, max, min, abs, hypot, floor, sqrt } = Math, wav = (x, z) => .5 + .27 * sin(x * 1.3 + 1.7 * sin(z * .9)) + .23 * sin(z * 2.1 + 1.3 * sin(x * 1.7 + 2));
const WIDE = { elm: 4.6, oak: 5.0, birch: 2.6, pine: 2.4, willow: 4.4, cherry: 3.2, small: 2.6 };

// ---- what lies where. Trees and stones are put in squares of 8 m, so that a place only asks about those near it
const near = new Map(), key = (x, z) => floor(x / 8) * 1024 + floor(z / 8); export const mind = (x, z, r, kind) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = key(x + i * 8, z + j * 8); if (!near.has(k)) near.set(k, []); near.get(k).push([x, z, r, kind]); } };
export function lay(W) {
  near.clear(); const EARTH = [.46, .36, .25], GREEN = [.085, .15, .045], STONE = [.62, .60, .56];
  W.floor = new Floor(W, { kinds: ['lawn', 'shade', 'gravel', 'setts', 'yard'], cell: .5, ragged: .7, low: .52, share: { tuft: .55 }, at: (x, z, o) => {
    if (x < -13.9 || x > 114 || z > 93) return; if (x < WALL + .2 || z > 74.4) { if (x > -9.5 && x < 3.5 || z > 78 && z < 90) return; o.kind = 'setts'; o.y = .145; o.c = STONE; o.keep = .5; o.nook = max(sm(1 - abs(x - WALL) / 1.1), sm(1 - abs(x + 13.8) / .9)) * .9; return; }
    if (shore(x, z) < .2) return; const r = rock(x, z); if (r > .10) { o.kind = 'shade'; o.y = ground(x, z) + r; o.keep = r > 1 ? .12 : .30; o.nook = .8; o.c = [.40, .39, .36]; return; }
    const [d, k] = path(x, z, 3); o.y = ground(x, z); let foot = 0, shade = 0; for (const [a, b, q, t] of near.get(key(x, z)) || []) { const e = hypot(a - x, b - z); if (t === 'rug') { if (e < q) return; continue; } if (e < q * .8) return; foot = max(foot, 1 - (e - q) / (t === 'stone' ? .5 : .9)); if (t !== 'stone') shade = max(shade, 1 - e / WIDE[t]); }
    if (d < -.12) { o.kind = d > -.42 && k === 'a' ? 'gravel' : 'setts'; o.c = STONE; o.keep = o.kind === 'gravel' ? .8 : .45 + shade * .55; o.nook = max(d > -.8 ? .75 : 0, shade); return; } if (d < .24) { o.kind = 'gravel'; o.c = [.52, .46, .38]; o.nook = .5; o.keep = k === 'h' ? .5 : 1; return; }
    if (bare(x, z) > .55 || hypot(x - DIAMOND[0], z - DIAMOND[1]) < 8 || hypot(x - PLAY[0], z - PLAY[1]) < 7.6) { o.kind = 'yard'; o.c = EARTH; o.keep = .7; return; }
    o.kind = shade > .18 + .22 * wav(x, z) || foot > 0 ? 'shade' : 'lawn'; o.c = o.kind === 'lawn' ? GREEN : [.17, .17, .08]; o.nook = max(foot > 0 ? .55 + .45 * foot : 0, shade * .5); } });
}
// ---- the ground's own material
export function lawns(W, m) {
  const f0 = 'vec3 F0=mix(vec3(.04),alb,metal);', s0 = 'vec3 H=normalize(uSunDir+V); float a2=rough*rough; a2=max(a2*a2,2e-3);', st = '.80+.46*smoothstep(-.10,.10,sin(dot(p,vec2(.829,.559))*1.75))'; for (const a of [f0, s0, st]) if (!m.fragmentShader.includes(a)) throw new Error('park/ground.js: the surface shader has changed');
  // (the stripes themselves are painted fainter: how they lean does the rest)
  m.fragmentShader = m.fragmentShader.replace(st, '.90+.20*smoothstep(-.10,.10,sin(dot(p,vec2(.829,.559))*1.75))').replace(f0, `
    vec4 lk=texture(uMask,mapUV(vP.xz)); float dap=0.; { float gr=smoothstep(.5,.9,sp.x),dt=length(cameraPosition-vP); float lane=smoothstep(-.12,.12,sin(dot(vP.xz,vec2(.829,.559))*1.75))*2.-1.; vec3 lv=normalize(vec3(V.x,.0,V.z)+1e-4); float lean=dot(lv.xz,vec2(-.559,.829)); alb*=1.+gr*lk.a*lane*lean*.30*smoothstep(3.,12.,dt); Nb=normalize(Nb+vec3(-.559,0.,.829)*lane*lk.a*gr*.16);
      float a=vn(vP.xz*.33+21.)*.62+vn(vP.xz*1.1+4.)*.38,cl=smoothstep(.56,.66,a)*(1.-.6*lk.a),th=smoothstep(.62,.74,vn(vP.xz*.27+50.)*.7+vn(vP.xz*2.1+8.)*.3)*(1.-.35*lk.a); alb*=mix(vec3(1.),vec3(.62,.86,1.05),cl*gr); alb=mix(alb,mix(vec3(.21,.165,.095),vec3(.155,.165,.062),vn(vP.xz*5.)),th*gr*.62);
      alb*=1.+gr*(.34*(vn(vP.xz*13.)-.5)+.22*(vn(vP.xz*34.)-.5)*smoothstep(12.,4.,dt));
      // sun through leaves, on whatever is laid under trees: each gap throws a round picture of the sun, and they all sway a little
      float under=lk.a*step(lk.r,.02)*(1.-gr); if(under>.02){ vec2 q=vP.xz*1.9+vec2(.10*sin(uTime*.9+vP.z*.6),.08*sin(uTime*1.3+vP.x*.5)); for(int i=0;i<2;i++){ vec2 c=floor(q); for(int e=0;e<4;e++){ vec2 g=c+vec2(float(e&1),float(e>>1))-.5+step(.5,fract(q))-.5; vec2 h=h22(g*1.31+float(i)*7.); float rr=.07+.20*h.x*h.x*h.x+.05*h.x;
        dap=max(dap,smoothstep(rr,rr*.55,length(q-g-.5-(h-.5)*.7))*step(h.y,.46)); } q=q*.61+13.7; } dap*=smoothstep(.20,.42,uSunDir.y)*smoothstep(.05,.45,under)*(.30+.45*vn(vP.xz*.45+3.)); } }
    ` + f0).replace(s0, 's=max(s,dap*step(0.,ndl)); ' + s0); m.needsUpdate = true; W.floor.dress(m); for (const r of W.grass?.rings || []) r.mesh.material.vertexShader = r.mesh.material.vertexShader.replace(st, '.90+.20*smoothstep(-.10,.10,sin(dot(p,vec2(.829,.559))*1.75))'); return m;
}
// ---- once the trees stand: long grass round each trunk where no mower goes, and on the walks how much of a roof of leaves there is (kept where the lawn keeps its mown lines, which no path has)
export function tend(W, mask) {
  const { data: a, width: n } = mask.image, [x0, z0] = MAP.org, [w, d] = MAP.size, L = W.look.sky.sun, l = hypot(...L), sx = L[0] / l, sy = max(.3, L[1] / l), sz = L[2] / l, each = (x, z, r, f) => { for (let j = max(0, floor((z - r - z0) / d * n)); j <= min(n - 1, floor((z + r - z0) / d * n)); j++) for (let i = max(0, floor((x - r - x0) / w * n));
    i <= min(n - 1, floor((x + r - x0) / w * n)); i++) { const e = hypot(x0 + (i + .5) / n * w - x, z0 + (j + .5) / n * d - z); if (e < r) f((j * n + i) * 4, e / r); } }, up = (o, v) => { a[o] = max(a[o], min(255, v)); };
  for (const t of W.grove.T) { if (t.x < WALL + 1) continue; mind(t.x, t.z, .42 * t.s, t.kind); each(t.x, t.z, 1.7 * t.s, (o, e) => { if (!a[o]) return; up(o + 1, 255 * (1.05 - e * .75)); a[o + 3] *= sm(e * 1.6 - .5); }); const h = 4.6 * t.s / sy, R = (WIDE[t.kind] || 3) * t.s * 1.15; each(t.x - sx * h, t.z - sz * h, R, (o, e) => { if (a[o]) return; up(o + 3, 255 * sm((1 - e) * 1.8));
    }); }
  for (const [x, z, s] of W.stones || []) { mind(x, z, s, 'stone'); each(x, z, s + .7, (o, e) => { if (a[o]) { up(o + 1, 255 * (1.0 - e * .5)); a[o + 3] = 0; } }); } for (const [x, , z] of W.rugs) mind(x, z, 1.35, 'rug'); mask.needsUpdate = true;
}
// ---- roots: each big trunk grips the ground with a few of its own
export function roots(W) {
  const g = new Geo(31), R = random(55); for (const t of W.grove.T) { if (t.x < WALL + 2 || t.x > 106 || !['elm', 'oak', 'willow'].includes(t.kind)) continue; const n = 4 + (R() * 2 | 0), r0 = .30 * t.s; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI + R(-.35, .35), L = R(.7, 1.5) * t.s, b = R(-.5, .5), P = []; let ok = 1; for (let i = 0; i <= 4;
    i++) { const u = i / 4, e = r0 * .8 + L * u, q = a + b * u * u, x = t.x + cos(q) * e, z = t.z + sin(q) * e; if (path(x, z, 1)[0] < .1) ok = 0; P.push([x, ground(x, z) + (.26 * (1 - u) ** 2.4 + .035 - .10 * u * u) * t.s, z]); } if (!ok) continue;
      g.set({ l: 'bark', c: [.66, .56, .46], u: .6 }); g.tube(P, u => (.115 * (1 - u * .82) + .008) * t.s, 5, { ur: .5, keep: 1 }); } } W.add(g, { cells: [28, 28], cast: false });
}

// ---- rock. A ball cut by blunt planes, so that it breaks into faces; every face lies flat and catches the light by itself
export function boulder(g, q, s) {
  const R = random(floor(q * 997) + 3), cuts = Array.from({ length: 12 }, (_, i) => { const a = R(0, 2 * PI), y = i < 2 ? R(.75, 1) : R(-.7, .8), r = sqrt(max(0, 1 - y * y)); return [cos(a) * r, y, sin(a) * r, R(.58, .92)]; }), p = new THREE.IcosahedronGeometry(1, s > .5 ? 3 : s > .24 ? 1 : 0).attributes.position, P = i => { const v = [p.getX(i), p.getY(i), p.getZ(i)]; let r = 1;
    for (const c of cuts) { const d = v[0] * c[0] + v[1] * c[1] + v[2] * c[2]; if (d > .05) r = min(r, c[3] / d); } r *= 1.12 + .03 * sin(v[0] * 9 + q) * sin(v[2] * 8 + v[1] * 7); return v.map(e => e * r); };
  for (let i = 0; i < p.count; i += 3) { const a = P(i), b = P(i + 1), c = P(i + 2), u = [0, 1, 2].map(e => b[e] - a[e]), v = [0, 1, 2].map(e => c[e] - a[e]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n) || 1, k = .90 + .10 * R() + .08 * n[1] / l; if (max(a[1], b[1], c[1]) < -.75) continue;
    g.tri(...[a, b, c].map(e => { const f = sm((e[1] + .8) * 1.6), w = abs(n[1] / l) > .6; return g.v(...e, n[0] / l, n[1] / l, n[2] / l, w ? e[0] * .5 : (e[0] + e[2]) * .42, w ? e[2] * .5 : e[1] * .5, [k, k * .98, k * .95, .42 + .58 * f]); })); }
}
// cracks that run through it, dark below and bright along the lip, moss where rain stands, and rings of lichen
export function stony(W) {
  const m = W.mat({ bump: 1.29, auto: 1 }), f0 = 'vec3 F0=mix(vec3(.04),alb,metal);'; m.fragmentShader = m.fragmentShader.replace(f0, `
    { vec3 q=vP; float n1=vn(q.xz*.9+q.y*.7),n2=vn(q.zy*2.3+q.x),n3=vn(q.xz*9.+q.y*5.); float a=dot(q,vec3(.62,.42,.30))*.95+n1*.9+n2*.16,b=dot(q,vec3(-.35,.80,.52))*.80+n2*.5+4.,k1=abs(fract(a)-.5)/.95,k2=abs(fract(b)-.5)/.8; float w=.014+.016*n1; float cr=max(smoothstep(w,w*.25,k1)*smoothstep(.36,.52,vn(q.zx*.8+9.)),smoothstep(w*.8,w*.2,k2)*smoothstep(.44,.60,vn(q.xz*.7+q.y+30.)));
      float lip=smoothstep(w*3.,w*1.2,min(k1,k2))*(1.-cr);
      alb*=(.80+.40*n1)*(1.+.12*lip); alb*=1.-.80*cr; float ms=smoothstep(.50,.72,Nb.y*.62+n1*.55+(n3-.5)*.35-.08)*(1.-cr*.5); alb=mix(alb,mix(vec3(.050,.082,.020),vec3(.155,.185,.045),n3)*1.15,ms*.92); rough=mix(rough,.95,ms); vec2 lc=vec2(q.x+q.y*.6,q.z-q.y*.5)*2.2,li=floor(lc); vec2 lh=h22(li+3.); float ld=length(fract(lc)-.3-.4*lh);
        alb=mix(alb,vec3(.50,.52,.40)*(.7+.5*n3),step(.62,lh.x)*smoothstep(.26*lh.y+.05,.18*lh.y,ld)*(1.-ms)*.65); }
    ` + f0); m.needsUpdate = true; return m;
}
// broken pieces round the foot of the big rock
export function rubble(W, g) { const R = random(12); W.stones ||= []; for (let i = 0; i < 260; i++) { const a = R(0, 2 * PI), x = ROCK[0] + cos(a) * R(7, 12), z = ROCK[1] + sin(a) * R(5.6, 9.6), h = rock(x, z), s = R() ** 2.4 * .42 + .07; if (h > .16 || h < -.01 && R() < .6 || path(x, z, 2)[0] < .5) continue;
  g.push(x, ground(x, z) + s * .12, z, R(0, 6), R(-.3, .3), R(-.3, .3), [s * R(.9, 1.4), s * R(.5, .8), s * R(.8, 1.2)]); boulder(g, R(0, 9), s); g.pop(); W.stones.push([x, z, s]); if (W.stones.length > 96) break; } }

// ---- more of what lives here
const RUGS2 = [[45.6, 3.4, .9, [.12, .30, .50], [1.4, 1.34, 1.15]], [28.4, -14.6, -.4, [.90, .36, .12], [1.4, 1.32, 1.1]], [42.6, -9.6, .3, [.66, .12, .18], [1.38, 1.3, 1.15]], [25.8, 2.6, 1.2, [.14, .38, .30], [1.4, 1.34, 1.1]]];
export function blankets(W, mask) { const g = new Geo(6); let k = 0; for (const q of RUGS2) { if (k > 1 || W.grove.T.some(t => hypot(t.x - q[0], t.z - q[1]) < 2.6) || path(q[0], q[1], 3)[0] < 2) continue; W.spread(g, q); k++; const { data: a, width: n } = mask.image, [x0, z0] = MAP.org, [w, d] = MAP.size; for (let j = 0; j < n; j++) { const z = z0 + (j + .5) / n * d;
  if (abs(z - q[1]) > 1.9) continue; for (let i = 0; i < n; i++) if (hypot(x0 + (i + .5) / n * w - q[0], z - q[1]) < 1.72) a[(j * n + i) * 4] = 0; } } W.add(g, { cast: false }); }
export function friends(W) {
  // a dog beside two of the blankets, waiting for something to fall, and one that has found a good smell; sparrows that bathe in the dust
  const D = [[.72, .36, .14], [.10, .085, .075], [.92, .86, .74]], at = (x, z, o) => W.dogs.add({ x, z, y: ground(x, z), wag: .7, ...o }); (W.rugs || []).slice(-2).forEach(([x, , z, r], i) => { const a = r + 2.4, X = x + sin(a) * 1.75, Z = z + cos(a) * 1.75;
    at(X, Z, { ry: a + PI, sit: 1, coat: D[i], under: [1.3, 1.2, 1.0], dark: D[i].map(v => v * .6), size: i ? .7 : 1, legs: i ? .8 : 1, ears: i ? 'up' : undefined, collar: [.10, .40, .60] }); });
  W.sparrows = new Pigeons(W, [[PLAY[0] + 3.4, PLAY[1] + 4.6, 1.3], [DIAMOND[0] - 5, DIAMOND[1] + 5, 1.6], [CHESS[0][0] + 1.6, CHESS[0][1] - 2.6, 1.1], [PLAY[0] - 5, PLAY[1] - 4, 1.2], [47.6, 61.4, 1.2], [36.4, 24.6, 1.0]], Math.round(18 * min(1, W.R.quality.people)), { reach: 34, size: .46, coat: [1.25, .86, .56], quiet: 1, bathe: 1 });
}
// each frame: dogs so far off that they are a dot or two are left out, and the more so on a small phone
export function moveGround(W, dt) { W.sparrows.update(dt); const far = W.R.qualityId === 'low' ? 46 : 74; for (const b of W.dogs.list) b.visible = W.afar(b.x, b.z) < far; }
