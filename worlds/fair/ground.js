// The ground of the fair, and what lies round it. Underfoot: trodden earth with wood chips, straw, tickets and wheel ruts, puddles that hold the bulbs hanging over them, coloured light that turns with the
// rides, long grass at the edges (engine/gfx/floor.js). Beyond: a meadow under the moon with mist lying in it, fields with hedges between them, a lane, farms with a window lit, and a church on its hill.
import { THREE } from '../../engine/world.js';
import { Geo, LAYER, random } from '../../engine/gfx/geo.js';
import { Floor, meshed } from '../../engine/gfx/floor.js';
import { letters } from '../../engine/kit/build.js';
import { stripes, stripesCone, rod } from './booths.js';
import * as P from './plan.js';
const { PI, sin, cos, max, min, abs, hypot, floor } = Math, { sm, MAP, HALL, HOUSE, BARN, STALLS, FIRE } = P, K = P.PAINT;
const wav = (x, z) => .5 + .27 * sin(x * 1.3 + 1.7 * sin(z * .9)) + .23 * sin(z * 2.1 + 1.3 * sin(x * 1.7 + 2)), inside = (x, z, e = 0) => [HALL, HOUSE, BARN].some(o => abs(x - o.x) < o.w / 2 + e && abs(z - o.z) < o.d / 2 + e);
export const STEP = 1.5, seen = meshed(P.height, MAP.org, MAP.size, Math.ceil(MAP.size[0] / STEP), Math.ceil(MAP.size[1] / STEP));

// ---- puddles: x, z, how wide. 0 outside, up to 1 in the middle
const POOLS = [[1.7, 43.6, 1.7], [-1.9, 36.6, 1.2], [1.2, 30.4, 1.5], [-2.0, 23.6, 1.5], [2.3, 16.8, 1.25], [-.7, 10.4, 1.7], [2.1, 3.6, 1.2], [-2.6, -4.6, 1.4], [5.4, -11.6, 1.6], [-5.6, -17.6, 1.2], [3.2, -22.0, 1.0], [15.6, 4.4, .95], [23.4, 13.2, 1.05], [32.6, 13.4, 1.1], [-13.4, 8.4, 1.0], [-13.6, 26.4, 1.1], [-31.4, -5.6, 1.0], [10.2, -17.0, .95]];
export const puddle = (x, z) => { let k = 0; for (const [a, b, r] of POOLS) { const dx = abs(x - a), dz = abs(z - b); if (dx < r * 1.6 && dz < r * 1.6) k = max(k, 1 - hypot(dx / 1.25, dz) / r); } return k; };

// ---- what lies where
export function lay(W) {
  const DIRT = [.42, .29, .19], GRASS = [.14, .19, .08]; W.floor = new Floor(W, { kinds: ['fair', 'meadow'], cell: .5, ragged: 1.0, low: .55, share: { tuft: .8 }, at: (x, z, o) => {
    if (abs(x - P.riverX(z)) < P.HALF + 1 || inside(x, z, .2)) return; const q = P.path(x, z) + sin(x * 1.3 + z * .7) * .22 + sin(z * 2.1 - x * .6) * .16; o.y = seen(x, z); if (q > .25) { o.kind = 'meadow'; o.c = GRASS; o.keep = min(1, .35 + q * .5); o.nook = q < 1.4 ? .3 : .6; return; }
    const w = puddle(x, z); if (w > .34) return; o.kind = 'fair'; o.c = DIRT; let k = 9; for (const s of STALLS) k = min(k, hypot(s.x + sin(s.ry) * 1.7 - x, (s.z - z) * .6)); k = min(k, hypot(x - FIRE[0], z - FIRE[1]) * .5); o.nook = max(sm(1 + q / .9) * .9, 1 - k / 2.6); o.keep = (.45 + .55 * wav(x * .5, z * .5)) * (w > .1 ? .5 : 1) * (hypot(x - FIRE[0], z - FIRE[1]) < 1.6 ? 0 : 1);
      } });
}
// ---- the ground's own material: ruts down the lane, puddles, light from the rides, and grass that takes the moon
export function trodden(W, m) {
  W.floor.dress(m, { road: 1 }); const f0 = 'vec3 F0=mix(vec3(.04),alb,metal);', env = 'vec3 env=textureLod('; for (const a of [f0, env]) if (!m.fragmentShader.includes(a)) throw new Error('fair/ground.js: the surface shader has changed'); W.glows = { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }; m.uniforms.uGlows = W.glows; m.uniforms.uMain = W.mainLit = { value: 1 };
    const v = a => 'vec3(' + a.map(q => q.toFixed(3)).join() + ')';
  m.fragmentShader = m.fragmentShader.replace('void main(){', `uniform float uMain; uniform vec4 uGlows[4]; // each ride that throws light: x, z, how far, how strong
    vec3 tint4(float i){ i=mod(i,4.); return i<1.?${v([1, .40, .10])}:i<2.?${v([1, .12, .22])}:i<3.?${v([.10, .62, .70])}:${v([.48, .16, .95])}; }
    vec3 thrown(vec2 p){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec4 g=uGlows[i]; vec2 d=p-g.xy; float r=length(d); if(g.w<.01||r>g.z*2.3) continue; float n=i==3?4.:8.,a=atan(d.y,d.x)/6.28318*n+(i==1?-.32:.55)*uTime*n/8.,k=floor(a),f=abs(fract(a)-.5); vec2 u=vec2(f,(r/g.z-1.25-.12*sin(k*2.4+uTime*.8))*.62); c+=tint4(k)*g.w*smoothstep(.46,.06,length(u*vec2(1.,1.15))); } return c; }
    // the strings over the lane, seen in the water: bulbs across it at every pair of poles and slanting from one pair to the next
    // and under them the lit fronts of the stalls, and the sky
    vec3 bulbs(vec3 p,vec3 r){ vec3 c=mix(vec3(.17,.095,.235),vec3(.055,.045,.13),smoothstep(.0,.6,r.y)); if(p.z<37.&&p.z>-3.&&abs(r.x)>.02){ float k=(6.1-p.x*sign(r.x))/abs(r.x); vec3 q=p+r*k; float s=(q.z-1.)/6.4,b=floor(s+.5),f=abs(s-b),on=smoothstep(.44,.36,f)*step(-3.,q.z)*step(q.z,37.);
      c=mix(c,mix(vec3(1.3,.62,.22),vec3(1.1,.20,.12),h11(b*3.7+sign(r.x)))*(.35+.65*smoothstep(1.,1.8,q.y))+vec3(1.5,1.,.4)*smoothstep(.16,.0,abs(q.y-2.9)),on*smoothstep(.1,.5,q.y)*smoothstep(3.6,3.1,q.y)); }
    if(r.y<.04) return c; float t=(4.05-p.y)/r.y; vec2 h=p.xz+r.xz*t; if(abs(h.x)>4.9||h.y>37.5||h.y<3.) return c; float w=.085+.011*t,b=floor(h.x/.62+.5),dx=h.x-b*.62; float n=(36.2-h.y)/6.4,z0=(n-floor(n+.5))*6.4,s=(h.x+4.7)/9.4,z1=(n-s-floor(n-s+.5))*6.4*.83;
      c+=mix(vec3(9.,5.2,1.8),vec3(9.,1.8,2.2),step(1.5,mod(b,3.)))*exp(-(dx*dx+z0*z0*.35)/(w*w)); c+=mix(vec3(9.,5.2,1.8),vec3(1.4,8.,7.),mod(b,2.))*exp(-(dx*dx+z1*z1*.35)/(w*w)); return c; }
    float pudl=0.; void main(){`).replace(f0, `
    { vec4 lk=texture(uMask,mapUV(vP.xz)); float way=smoothstep(.45,.85,sp.y+sp.w); pudl=smoothstep(.60,.78,lk.b+.34*(vn(vP.xz*1.9)-.5)+.14*(vn(vP.xz*6.1)-.5))*way*smoothstep(.95,.99,N.y); float rim=smoothstep(.38,.62,lk.b)*way;
      float moon=smoothstep(.55,1.,sp.x); alb*=mix(vec3(1.),vec3(2.5,2.6,3.3)*(.66+.68*vn(vP.xz*.16+9.)),moon); alb*=1.-.42*rim; rough=mix(rough,rough*.6,rim); vec2 rp=vec2(vn(vP.xz*3.+uTime*.5),vn(vP.xz*3.+31.-uTime*.4))-.5; alb=mix(alb,alb*.30+vec3(.012,.009,.008),pudl); rough=mix(rough,.03,pudl); Nb=normalize(mix(Nb,N+vec3(rp.x,0.,rp.y)*.030,pudl)); }
    ` + f0).replace(env, 'col+=dif*thrown(vP.xz); if(pudl>.01) col+=(.14+.86*pow(1.-nv,3.))*pudl*bulbs(vP,R)*uMain;\n  ' + env); m.needsUpdate = true; return m;
}
// each frame: how bright the rides are, and whose shadows are worth drawing (none that fall far from anybody)
export function moveGround(W, dt) {
  W.floor.update(dt); W.mainLit.value = .55 + .45 * (W.lit[0] || 0); const G = W.glows.value, L = W.lit, S = P.STAGE; G[0].set(P.ROUND.x, P.ROUND.z, P.ROUND.r, .45 + 1.3 * (L[3] || 0)); G[1].set(P.CHAIRS.x, P.CHAIRS.z, 6.4, .35 + 1.3 * (L[4] || 0)); G[2].set(P.WHEEL.x, P.WHEEL.z + 3, 7.5, .20 + .8 * (L[1] || 0)); G[3].set(S.x + sin(S.ry) * 2.6, S.z + cos(S.ry) * 2.6, 2.9, 1.1);
  if ((W.quiet = (W.quiet || 1) + dt) < .4) return; W.quiet = .001; const near = (x, z) => W.everyone.some(p => hypot(p.x - x, p.z - z) < (W.R.quality.lod < .7 ? 17 : 31)); for (const m of W.copies || []) { const a = m.instanceMatrix.array; let on = false; for (let i = 0; i < m.count && !on; i++) on = near(a[i * 16 + 12], a[i * 16 + 14]); m.userData.noShadow = !on; }
}

// ================= the country round about
// fields are cells of one bent grid; the shader below draws the same one
const bent = (i, z) => 52 * i - 14 * sin(z * .021), bentZ = (j, x) => 38 * j - 10 * sin(x * .017);
export const CHURCH = [-137, 34];
export function fields(W, C, far) {
  const [x0, z0] = MAP.org, [w, d] = MAP.size, out = (x, z, e = 6) => x < x0 - e || x > x0 + w + e || z < z0 - e || z > z0 + d + e, rnd = random(23);
  const m = W.mat({ bump: .97 }), f0 = 'vec3 F0=mix(vec3(.04),alb,metal);'; m.fragmentShader = m.fragmentShader.replace(f0, `
    if(N.y>.3){ vec2 q=vec2(vP.x+14.*sin(vP.z*.021),vP.z+10.*sin(vP.x*.017))/vec2(52.,38.),f=fract(q),id=floor(q); float h=h21(id*1.7+3.),h2=h21(id*3.1+9.),dt=length(cameraPosition-vP),n=vn(vP.xz*.11)*.6+vn(vP.xz*.5)*.4; vec3 c=h<.34?vec3(.115,.155,.075):h<.58?vec3(.36,.29,.15):h<.76?vec3(.15,.105,.075):vec3(.17,.20,.085); float a=h2*3.14,s=dot(vP.xz,vec2(cos(a),sin(a)));
      c*=1.+(h>.34&&h<.76?.34:.12)*sin(s*(h<.58?1.6:2.4))*smoothstep(330.,90.,dt); c*=.66+.68*n; vec2 e2=min(f,1.-f)*vec2(52.,38.); float e=min(e2.x,e2.y)+1.3*(n-.5); c=mix(c,vec3(.020,.028,.018),smoothstep(2.4,1.2,e)); float ln=abs(vP.x+66.-24.*sin(vP.z*.024)-8.*sin(vP.z*.061)); c=mix(c,vec3(.42,.36,.29),smoothstep(2.6,1.6,ln)*step(vP.z,-90.)); alb=c*vCol.rgb*2.6; rough=.95;
        Nb=normalize(mix(Nb,N,.7)); }
    ` + f0);
  { const g = new Geo(2); g.set({ l: 'grass', c: [1, 1, 1], u: .05 }); const n = 84, D = [0, 14, 40, 80, 140, 230, 340]; g.surf((u, v) => { const a = -u * 2 * PI, c = cos(a), s = sin(a), k = min((w / 2 - .3) / max(abs(c), 1e-4), (d / 2 - .3) / max(abs(s), 1e-4)), r = D[Math.round(v * (D.length - 1))], x = x0 + w / 2 + c * (k + r), z = z0 + d / 2 - s * (k + r);
    return [x, r ? far(x, z) : P.height(x, z) - .02, z]; }, n, D.length - 1, { both: false }); const q = W.add(g, { material: m, cast: false, mirror: false }); q.userData.ground = true; }
  // hedges along the edges of the fields, with trees left standing in them: lumps of three sizes, no two alike, in seven parts so that only those in view are drawn
  const S = Array.from({ length: 7 }, () => []), put = (x, z, s, tall = 1) => { if (!out(x, z)) return; const r = hypot(x - 12, z + 10); if (r > 330 || x > 20 && hypot(x - 20, z + 76) < 224 && r > 150 && x > 150) return; S[floor((Math.atan2(z + 10, x - 12) / (2 * PI) + 1) % 1 * 7)].push([x, far(x, z), z, s, tall]); };
  for (let i = 0; i < 190; i++) { const a = rnd(0, 2 * PI), r = 112 + 150 * rnd() ** 1.5, X = 12 + cos(a) * r, Z = -10 + sin(a) * r, h = rnd(1.5, 2.3); let x = X, z = Z, dx = 0, dz = 0; if (i % 2) { x = bent(Math.round((X + 14 * sin(Z * .021)) / 52), Z); dz = 3.4; } else { z = bentZ(Math.round((Z + 10 * sin(X * .017)) / 38), X); dx = 3.6; } const k = i % 3 === 0 ? 1 : 3;
    if (k === 1) { put(x, z, rnd(3.0, 4.6), rnd(1.0, 1.5)); put(x + rnd(-2.6, 2.6), z + rnd(-2.6, 2.6), rnd(2.0, 3.0), 1.4); } else for (let q = 0; q < k; q++) put(x + dx * (q - 1), z + dz * (q - 1), h * rnd(.8, 1.2), rnd(.75, 1)); }
  const T = [0, 1].map(k => { const t = new Geo(5 + k); t.set({ l: 'hedge', c: [.62, .68, .60], u: .22 }); t.surf((u, v) => { const a = u * 2 * PI, b = (v - .44) * PI * .94, r = 1 + .20 * sin(a * 2 + k * 2 + b * 2.3) + .14 * sin(a * 3 + 1 + k - b * 3); return [cos(a) * cos(b) * r, max(-.25, sin(b) * r * .92 + .55), -sin(a) * cos(b) * r];
    }, 7, 4, { both: false, wrap: true, col: (u, v) => { const e = .45 + .75 * v; return [e, e, e, 1]; } }); return t.geometry(); }), q = new THREE.Matrix4(), mat = W.mat({ bump: .96 });
  S.forEach((L, i) => { if (!L.length) return; const I = new THREE.InstancedMesh(T[i % 2], mat, L.length); L.forEach(([x, y, z, s, t], j) => { q.makeRotationY(j * 1.7).scale(new THREE.Vector3(s, s * t, s * (.8 + (j % 4) * .12))).setPosition(x, y - .3, z); I.setMatrixAt(j, q); }); I.computeBoundingSphere(); W.R.add(I, { mirror: false }); });
  // farms with somebody still up, and the church on its hill
  const g = new Geo(9), wall = { l: 'panel', c: [.30, .27, .27], u: .2 }, roof = { l: 'panel', c: [.13, .085, .085], u: .2 }, light = (x, y, z, c = [1, .62, .26], s = .7) => C.town.add(x, y, z, c, { mode: 0, size: s });
  const barn = (x, z, ry, a, b, h) => { const y = far(x, z) - .6; g.push(x, y, z, ry); g.set(wall); g.push(0, h / 2, 0).box(a, h, b, 0).pop(); g.set(roof); g.push(0, h - .1, -b / 2 - .3).extrude([[-a / 2 - .5, 0], [a / 2 + .5, 0], [0, a * .46]], b + .6).pop(); g.pop(); return y; };
  for (const [x, z, ry, n] of [[-118, -34, .5, 2], [-46, -158, -.2, 2], [58, -168, .3, 1], [-124, 92, 1.0, 2], [4, 132, .1, 1], [-92, -132, .7, 1]]) { const y = barn(x, z, ry, 7, 12, 4.2); barn(x + 11 * cos(ry), z - 11 * sin(ry) + 3, ry + PI / 2, 5.5, 9, 3.4); const tx = -x, tz = -z, l = hypot(tx, tz); for (let k = 0; k < n;
    k++) light(x + tx / l * 7.6 + (k - .5) * 2.6 * -tz / l, y + 2.7, z + tz / l * 7.6 + (k - .5) * 2.6 * tx / l); put(x + 9, z - 9, 4.2, 1.4); put(x - 9, z + 7, 3.4, 1.2); }
  { const [x, z] = CHURCH, y = far(x, z) - .5, ry = PI / 2 - .5; g.push(x, y, z, ry); g.set({ ...wall, c: [.46, .44, .46] }); g.push(0, 3, 0).box(8, 6, 17, 0).pop(); g.push(0, 7.5, 11).box(6, 15, 6, 0).pop(); g.set(roof); g.push(0, 5.9, -8.8).extrude([[-4.6, 0], [4.6, 0], [0, 5.6]], 17.4).pop(); g.push(0, 15, 11, PI / 4).cyl(4.4, .05, 13, 4).pop(); g.set({ ...wall, c: [.46, .44, .46] });
    for (const e of [-1, 1]) for (const f of [-1, 1]) g.push(e * 2.8, 15.6, 11 + f * 2.8).box(.7, 1.6, .7, 0).pop(); g.set({ l: 'plastic', c: [1, .72, .36], g: 1.6 }); for (let k = 0; k < 4; k++) for (const e of [-1, 1]) g.push(e * 4.04, 3.3, -6 + k * 4).box(.05, 2.9, 1.0, 0).pop(); g.push(0, 5, 14.04).box(1.5, 3.4, .05, 0).pop(); g.set({ l: 'plastic', c: [1, .92, .74], g: 1.1 });
    g.push(0, 12.4, 14.05, 0, PI / 2).cyl(1.05, 1.05, .06, 14).pop(); g.pop(); const c = cos(ry), s = sin(ry); light(x + s * 14.4, y + 12.4, z + c * 14.4, [1, .88, .66], 1.5); light(x + s * 14.4, y + 5, z + c * 14.4, [1, .66, .30], 1.3); }
  W.add(g, { cast: false, mirror: false });
}

// ================= more to look at: the crooked house and the big stage
export function trim(W, C) {
  const g = C.g, wood = (c, u = .7) => ({ l: 'wood', c, u, r: -.05 }), paint = (c, r = -.12) => ({ l: 'panel', c, u: .6, r }), brass = { l: 'plastic', c: [.95, .62, .20], m: .85, r: -.25 }, cloth = c => ({ l: 'fabric', c, u: 1.2 });
  // ---- the crooked house
  { const h = HOUSE, X = h.w / 2, bend = (x, y, z) => [h.x + x + .16 * y * sin(z * .3 + .5) + .05 * y, y, h.z + z + .10 * y * sin(x * .4)], face = (y, z, o, t, f) => { const p = bend(X + o, y, z); g.push(p[0], p[1], p[2], PI / 2, 0, t); f(); g.pop(); };
    // shutters hanging by one hinge, boxes of flowers, and somebody behind every pane
    [[-3.6, .7, .2], [-.6, .9, -.24], [3.0, .75, .16]].forEach(([z, w2, t], i) => { face(4.6, z, .46, t, () => { for (const e of [-1, 1]) { g.set(paint(i % 2 ? K.gold : K.red)); g.push(e * (w2 + .52), e * (i - 1) * .10 - .04, .02, e * -.35, 0, (i === 1 ? e : -e) * .13).box(.62, 1.62, .06, .015); for (let k = 0; k < 4; k++) g.push(0, -.56 + k * .37, .04).box(.46, .22, .03, .008).pop();
      g.pop(); }
      g.set(wood([.34, .20, .12])); g.push(0, -.98, .22, 0, 0, i * .05 - .05).box(w2 * 2 + .3, .22, .34, .02).pop(); for (let k = 0; k < 9; k++) { const u = (k / 8 - .5) * w2 * 2.1; g.set({ l: 'hedge', c: [.55, .75, .35], u: 1.5 }); g.push(u, -.80 + .05 * sin(k * 2.7), .24, k, .3).sphere(.13, 4, 3).pop();
        g.set({ l: 'plastic', c: [[1.0, .22, .28], [1.0, .74, .20], [.75, .30, .95]][k % 3], r: .3, g: .12 }); g.push(u + .05, -.68 + .06 * sin(k * 4.1), .30, k).sphere(.065, 4, 2).pop(); }
      g.set({ l: 'plastic', c: [.045, .025, .05] }); if (i === 0) { g.push(-.16, -.42, .085).box(.42, .56, .01, 0).pop(); g.push(-.16, -.02, .085, 0, PI / 2).lathe([[.15, 0], [.001, .001]], 10).pop(); g.push(-.16, .13, .086).box(.42, .035, .01, 0).pop(); g.push(-.16, .30, .086).box(.25, .32, .01, 0).pop();
        } else if (i === 1) { g.push(.38, -.52, .085, 0, PI / 2).lathe([[.17, 0], [.001, .001]], 10).pop(); g.push(.38, -.24, .086, 0, PI / 2).lathe([[.11, 0], [.001, .001]], 9).pop(); for (const e of [-1, 1]) g.push(.38 + e * .065, -.12, .086, 0, 0, e * -.2).box(.05, .10, .01, 0).pop();
        g.tube([[.52, -.62, .088], [.70, -.50, .088], [.66, -.28, .088], [.74, -.18, .088]], .022, 4, { keep: 1 }); } else { g.push(.10, -.50, .085).box(.34, .40, .01, 0).pop(); g.push(.10, -.20, .085, 0, PI / 2).lathe([[.13, 0], [.001, .001]], 10).pop(); g.push(.34, -.10, .086, 0, 0, -.5).box(.06, .42, .01, 0).pop(); } }); });
    // a clock that has given up, over the door side
    face(5.35, -2.15, .50, .12, () => { g.set({ ...brass }); g.push(0, 0, 0, 0, PI / 2).lathe([[.46, 0], [.48, .08], [.43, .10], [.40, .10]], 16).pop(); g.set({ l: 'plastic', c: [1.0, .94, .78], g: .5 }); g.push(0, 0, .105, 0, PI / 2).lathe([[.40, 0], [.001, .001]], 16).pop(); g.set({ l: 'plastic', c: [.05, .03, .05] }); for (let k = 0; k < 12;
      k++) { const a = k * PI / 6 + .12 * sin(k * 5); g.push(sin(a) * .33, cos(a) * .33, .11, 0, 0, -a).box(.03, .08, .01, 0).pop(); } g.push(.07, .09, .12, 0, 0, -.65).box(.035, .26, .012, 0).pop(); g.push(-.10, -.02, .125, 0, 0, 1.9).box(.025, .34, .012, 0).pop(); });
    // a turret on one corner, leaning, with a cap of stripes and a hare for a weather vane; braces under it
    { const p = bend(X - .2, 6.2, 4.6), a = [p[0] + .35, 5.3, p[2] + .5]; g.push(...a, .3, .05, -.12); g.set(paint(K.plum)); g.lathe([[.15, -1.1], [1.02, 0], [1.12, .06], [1.08, .16], [1.0, .16], [1.05, 2.3], [1.2, 2.36], [1.2, 2.5]], 10, { keep: 1 }); for (let k = 0; k < 5; k++) { const q = k * 1.2566 + .6; g.set({ l: 'plastic', c: [1, .60, .26], g: 1.3 });
      g.push(sin(q) * 1.04, 1.2, cos(q) * 1.04, q).box(.42, .86, .06, .01).pop(); g.set(paint(K.cream)); g.push(sin(q) * 1.07, 1.2, cos(q) * 1.07, q).box(.05, .9, .05, 0).pop(); g.push(sin(q) * 1.07, .72, cos(q) * 1.07, q).box(.60, .09, .12, .01).pop(); } g.pop(); const t = [a[0] - .30, a[1] + 2.45, a[2] + .10]; stripesCone(g, ...t, 1.55, 2.5, 10, [K.gold, K.plum], { seg: 2 });
      rod(g, [t[0], t[1] + 2.4, t[2]], [t[0] + .06, t[1] + 3.5, t[2]], .025, 4); g.set(brass); g.push(t[0] + .06, t[1] + 3.5, t[2], .7); g.extrude([[-.45, .02], [-.30, .22], [-.05, .20], [.16, .30], [.12, .62], [.20, .64], [.25, .34], [.40, .26], [.34, .14], [.18, .10], [.24, -.04], [.10, -.02], [.02, .06], [-.22, .05], [-.40, -.06]], .03); g.pop();
      C.B.line(Array.from({ length: 11 }, (_, i) => [t[0] + cos(i * .628) * 1.5, t[1] + .02, t[2] + sin(i * .628) * 1.5]), .45, i => [P.GOLD, P.ROSE, P.TEAL][i % 3], { part: 5, size: .11 }); }
    // the way in: a bent awning on two crooked posts, three steps that do not agree, a lamp on each side, and signs
    { const x = h.x + X; stripes(g, t => [x + .35, 2.74 + .06 * sin(t * 5), h.z + 1.35 - 2.7 * t], t => [x + 1.75, 2.26 + .08 * sin(t * 4 + 1), h.z + 1.5 - 3.0 * t], 7, [K.red, K.cream], { hang: .22 }); for (const e of [-1, 1]) { g.set(paint(K.gold));
      g.tube([[x + 1.68, -.05, h.z + e * 1.50], [x + 1.56, .8, h.z + e * 1.62], [x + 1.76, 1.6, h.z + e * 1.42], [x + 1.68, 2.32, h.z + e * 1.46]], .055, 6, { keep: 1 }); C.lamp(x + 1.72, 1.86, h.z + e * 1.42, e > 0 ? P.VIOL : P.LIME, { i: 1.6, size: .2, part: 5 }); }
      g.set(wood([.46, .32, .20])); for (const [z, u, r, t] of [[-2.3, 1.5, .5, .10], [-2.9, 2.1, -.35, -.06]]) g.push(x + u, .36, h.z + z, r, 0, t).lathe([[.001, -.36], [.24, -.36], [.31, 0], [.24, .36], [.001, .36]], 9, { keep: 1 }).pop(); g.set(paint(K.teal)); g.push(x + 1.5, .95, h.z - 2.3, .5, 0, .1).lathe([[.02, .3], [.22, .28], [.24, -.18], [.001, -.18]], 9, { keep: 1 }).pop();
        g.push(x + 1.6, 0, h.z + 2.7); g.set(wood([.40, .27, .17])); g.push(0, .9, 0, 0, .05, .12).box(.10, 1.9, .10, .01).pop(); [['UP', .5, 1.62, .25], ['DOWN', .5, 1.22, -.32], ['SIDEWAYS', .5, .80, .10]].forEach(([t, r, y, a], i) => { g.push(.02, y, .04, PI / 2 + r - i * .5, 0, a); g.set(paint([K.gold, K.cream, K.red][i])); g.box(t.length * .13 + .30, .27, .05, .012);
        letters(g, t, 0, 0, .03, .17, { l: 'plastic', c: i === 2 ? K.cream : K.dark }, { sides: 3, r: .016 }); g.pop(); }); g.pop(); W.space.post(x + 1.6, h.z + 2.7, .14, { y1: 2 }); for (const z of [-2.3, -2.9]) W.space.post(x + (z < -2.5 ? 2.1 : 1.5), h.z + z, .3, { y1: .8 }); }
    // the chimney smokes, round a corner
    { const c = bend(-2, 7, -2); g.set(paint(K.red)); g.push(c[0] - .28, 8.75, c[2], .4, 0, .75).box(.62, .9, .62, .02).pop(); g.set(paint(K.gold)); g.push(c[0] - .62, 9.05, c[2], .4, 0, 1.0).box(.74, .16, .74, .02).pop(); C.smoke.push([c[0] - .75, 9.2, c[2], 1.6]); } }
  // ---- the big stage
  { const s = P.STAGE; g.push(s.x, 0, s.z, s.ry);
    // painted on the cloth behind: a moon with a face turned away, hills, stars
    g.set({ l: 'plastic', c: [1.0, .86, .50], g: .30 }); { const M = []; for (let i = 0; i <= 14; i++) { const a = -PI * .42 + PI * 1.36 * i / 14; M.push([cos(a) * .62, sin(a) * .62]); } for (let i = 14; i >= 0; i--) { const a = -PI * .42 + PI * 1.36 * i / 14; M.push([cos(a) * .46 - .20, sin(a) * .46 + .04]); } g.push(1.55, 2.52, -1.82).extrude(M.reverse(), .02).pop(); } for (let i = 0;
      i < 13; i++) { const x = -2.4 + (i * .618 % 1) * 4.8, y = 1.9 + (i * .37 % 1) * 1.25; if (hypot(x - 1.5, y - 2.5) < .75) continue; g.push(x, y, -1.81, 0, 0, i).box(.10, .10, .01, 0).pop(); g.push(x, y, -1.81, 0, 0, i + PI / 4).box(.09, .09, .01, 0).pop(); } g.set({ l: 'fabric', c: [.07, .16, .20], u: 1 });
      g.surf((u, v) => [-2.75 + 5.5 * u, .62 + v * (.62 + .26 * sin(u * 7 + 1) + .12 * sin(u * 17)), -1.80], 18, 1, { both: false });
    // red curtains tied back at the sides
    for (const e of [-1, 1]) { g.set(cloth([.62, .06, .07])); g.surf((u, v) => { const tie = 1 - .62 * Math.exp(-(((v - .42) / .16) ** 2)), x = (.12 + u * .78 * tie) * e; return [2.85 * e - x, .62 + v * 2.75, 1.62 + .09 * sin(u * 24) * tie]; }, 12, 5, { both: true }); g.set(brass); g.push(2.60 * e, 1.78, 1.66).box(.34, .06, .22, .02).pop(); }
    // shells along the front with a light in each, a rail of lamps above, and what a band brings with it
    for (let i = 0; i < 9; i++) { const x = -2.4 + i * .6; g.set(brass); g.push(x, .60, 1.92, PI).lathe([[.001, 0], [.13, .03], [.15, .12], [.12, .15]], 8, { keep: 1 }).pop(); C.B.add(...C.at(s, x, .70, 1.84), i % 3 === 1 ? P.ROSE : i % 3 ? P.TEAL : P.GOLD, { size: .13, mode: 3 }); } g.set({ l: 'plastic', c: [.06, .055, .06] }); rod(g, [-2.7, 3.28, 1.5], [2.7, 3.28, 1.5], .03, 5);
      for (let i = 0; i < 5; i++) { const x = -2.0 + i; g.set({ l: 'plastic', c: [.06, .055, .06] }); g.push(x, 3.12, 1.5, 0, .7).lathe([[.05, .14], [.10, .05], [.13, -.12], [.11, -.12]], 8, { keep: 1 }).pop(); C.B.add(...C.at(s, x, 3.02, 1.42), [P.ROSE, P.GOLD, P.TEAL, P.GOLD, P.VIOL][i], { size: .22, mode: 3 }); }
    const box = (x, z, w, h, d, ry, c) => { g.push(x, .6, z, ry); g.set(wood(c)); g.push(0, h / 2, 0).box(w, h, d, .02).pop(); g.set(brass); for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(a * (w / 2 - .03), h / 2, b * (d / 2 - .03)).box(.07, h + .01, .07, .01).pop(); g.pop(); }; box(-2.35, -1.2, .8, .5, .5, .2, [.30, .16, .10]);
      box(-2.30, -1.22, .5, .85, .4, -.1, [.12, .20, .26]); box(2.3, -1.25, .9, .45, .5, -.25, [.34, .12, .09]); g.set({ l: 'plastic', c: [.08, .075, .08] }); g.push(2.2, 1.12, -1.2, .4, 0, .25).box(.95, .22, .30, .05).pop();
    // the name over it, on a board that curves, flags at both ends, and bales and barrels behind the ropes at the sides
    g.push(0, 4.05, 1.75, 0, -.06); g.set(paint(K.plum)); { const T = [[-2.1, 0], [2.1, 0]]; for (let i = 0; i <= 12; i++) { const a = i / 12; T.push([2.2 - 4.4 * a, .55 + .30 * sin(PI * a)]); } g.extrude(T, .07); g.set(paint(K.gold)); g.tube(T.slice(2).map(p => [p[0], p[1], .05]), .045, 5, { keep: 1 });
      } letters(g, 'MOONLIGHT BAND', 0, .35, .10, .30, { l: 'plastic', c: K.cream, g: .45 }, { r: .032, sides: 3 }); g.pop(); C.B.line(Array.from({ length: 13 }, (_, i) => C.at(s, -2.2 + 4.4 * i / 12, 4.62 + .30 * sin(PI * i / 12), 1.86)), .30, i => i % 2 ? P.GOLD : P.WARM, { size: .10 });
    for (const e of [-1, 1]) { rod(g, [e * 3.25, 0, 1.2], [e * 3.45, 5.2, 1.2], .04, 5); g.set(cloth(e > 0 ? K.gold : K.red)); g.surf((u, v) => [e * (3.42 + u * .95), 5.05 - v * .62 * (1 - u * .8) - u * .30, 1.2 + .10 * sin(u * 7)], 6, 2, { both: true });
      } for (const [x, y, z, r] of [[-3.75, .28, -.9, .1], [-3.7, .28, .1, -.06], [-3.72, .84, -.4, .3]]) { g.set({ l: 'card', c: [.98, .68, .26], u: 1.4 }); g.push(x, y, z, PI / 2 + r).box(.95, .54, .52, .05).pop(); } g.pop(); { const a = C.at(s, -3.72, 0, -.4); W.space.box(a[0], a[2], .7, 2.0, { ry: s.ry, y1: 1.1, cam: false }); } }
}
void LAYER; void cos;
