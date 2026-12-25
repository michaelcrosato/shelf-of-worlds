// The bed: a mountain of mattress and pillows under a knitted blanket, one long corner of which slides to the floor and makes a hill to climb.
// Underneath is a cave with dust, a lost sock, and a torch that somebody left on.
import { Geo, curve, random } from '../../engine/gfx/geo.js';
import { THREE } from '../../engine/world.js';
import { BED, PILLOWS, blanket, LANE } from './plan.js';
import { C, paint, wood, shade, pale, stand } from './parts.js';
import { TORCH } from './light.js';
const { sin, cos, PI, max, min, abs } = Math;
export function bed(W) {
  const B = BED, S = W.space, g = new Geo(21), cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, w = B.x1 - B.x0, d = B.z1 - B.z0, oak = wood([.78, .52, .32], { u: .16, r: -.12 });
  // frame: rails, turned legs with ball tops, a headboard with bars, slats seen from the cave
  g.set(oak); g.push(B.x1 - .3, 7.2, cz, PI / 2).box(d, 2.2, .8, .18, 40).pop(); g.push(cx, 7.2, B.z1 - .3).box(w, 2.2, .8, .18, 40).pop(); g.push(B.x0 + .4, 7.2, cz, PI / 2).box(d, 2.2, .8, .18, 40).pop();
  for (const [x, z, h] of [[B.x1 - .5, B.z1 - .5, 12.6], [B.x0 + .8, B.z1 - .5, 9.0], [B.x1 - .5, B.z0 + .4, 23], [B.x0 + .8, B.z0 + .4, 23]]) { g.push(x, 0, z).lathe([[.55, 0], [.80, .4], [.62, 1.2], [.95, 2.0], [.70, 3.2], [.82, 5.2], [1.02, 5.8], [1.02, 8.6], [.84, 9.0], [.84, h - 1.6], [.62, h - 1.2], [.62, h - .8]], 16).pop();
    if (h > 10) g.push(x, h, z).sphere(1.05, 16, 12).pop(); S.post(x, z, 1.0, { y0: 0, y1: h, cam: true }); W.loose.solid({ x, y: h / 2, z, size: [1.6, h, 1.6] }); }
  g.push(cx, 20.4, B.z0 + .4).box(w - 2, 1.5, .9, .3, 40).pop(); g.push(cx, 12.4, B.z0 + .4).box(w - 2, 1.0, .7, .2, 40).pop(); for (let i = 0; i < 7; i++) g.push(B.x0 + 3.2 + i * 2.2, 8, B.z0 + .4).lathe([[.28, 0], [.34, 5], [.50, 7.6], [.34, 9], [.28, 12.2]], 10).pop();
    for (let z = B.z0 + 2.4; z < B.z1 - 1; z += 3.1) g.push(cx, 6.35, z).box(w - 1.4, .32, 2.0, .06, 40).pop();
  S.box(cx, cz, w, d, { y0: B.under, y1: B.top - 1.2 }); S.box(cx, B.z0 + .3, w, 1.2, { y0: 0, y1: 21 }); W.loose.solid({ x: cx, y: (B.under + B.top) / 2 - .2, z: cz, size: [w, B.top - B.under - .4, d] });
  // mattress, and the sheet it lies in
  g.set({ l: 'fabric', c: [.80, .78, .74], u: .3 }); g.push(cx, 9.0, cz).box(w - .9, 2.9, d - .8, .7, 40).pop(); W.add(g, { cells: [0, 26] });
  // the blanket: over the top, down the side in ripples, with stripes and a heavy hem
  const k = new Geo(22), stripe = (z, s) => { const q = ((z * .105 + s * .02) % 1 + 1) % 1; return q < .30 ? [.86, .50, .10] : q < .36 ? [.90, .82, .64] : q < .56 ? [.72, .17, .10] : q < .62 ? [.90, .82, .64] : q < .86 ? [.09, .31, .33] : [.90, .82, .64]; }, z0 = -30.5, z1 = B.z1 + .35, len = z1 - z0; k.set({ l: 'knit', c: [1, 1, 1], u: .36 });
  const hem = z => 5.0 + .8 * sin(z * .62) + .5 * sin(z * 1.9 + 1) + (z > -12 && z < -2 ? 0 : -.4), over = (u, v) => { const z = z0 + u * len, t = v < .70 ? v / .70 : 1, x = B.x0 - .1 + (w + .35) * t; if (v < .70) return [x, blanket(x, min(z, B.z1 - 2.6)) + .12 - (z > B.z1 - 1 ? (z - B.z1 + 1) ** 2 * .5 : 0), z];
    const q = (v - .70) / .30, y0 = blanket(B.x1 + .2, min(z, B.z1 - 2.6)), y = y0 - q * (y0 - hem(z)); return [B.x1 + .30 + .55 * sin(min(1, q * 3) * PI / 2) + q * (.42 * sin(z * 1.15) + .30 * sin(z * 2.3 + 2)), y, z]; };
  k.surf(over, 96, 44, { thick: .22, size: [len, 27], col: (u, v) => { const c = stripe(z0 + u * len, 0), a = v > .985 ? .55 : 1; return [c[0] * a, c[1] * a, c[2] * a, 1]; } });
  // over the foot, short, and the long tongue that reaches the floor
  const x2 = B.hill[1]; k.surf((u, v) => { const x = x2 - .2 + (B.x1 + .5 - x2) * u, y0 = blanket(x, B.z1 - 2.6) + .1, y = y0 - v * (5.4 + .6 * sin(x * .9) + .35 * sin(x * 2.2)); return [x, y, B.z1 + .34 + .55 * sin(min(1, v * 3) * PI / 2) + v * (.36 * sin(x * 1.3) + .2 * sin(x * 2.7))];
    }, 34, 26, { thick: .22, size: [12.6, 6], col: (u, v) => [...stripe(B.z1 + v * 12, 0), 1] });
  k.surf((u, v) => { const x = B.hill[1] + .5 - (B.hill[1] - B.hill[0] + 1.0) * u, z = B.z1 - 1 + (B.foot + .5 - B.z1 + 1) * v, e = min(u, 1 - u) * 8, y = blanket(max(B.x0, min(B.hill[1], x)), z), low = max(0, 1 - e); return [x + low * .3 * sin(z * 1.7), max(.05, y * (1 - low * low * (v > .1 ? 1 : v * 10)) + .06), z];
    }, 30, 46, { both: false, size: [8, 20], col: (u, v) => { const c = stripe(B.z1 - 1 + v * 19, 0), a = v > .985 || u < .02 || u > .98 ? .6 : 1; return [c[0] * a, c[1] * a, c[2] * a, 1]; } });
  k.set({ l: 'fabric', c: [.86, .85, .82], u: .4 }); k.surf((u, v) => { const x = B.x0 + .2 + (w + .1) * u, z = -45 + v * 14.8; let y = B.top + .02 + .10 * sin(x * .9 + z * .7) + .06 * sin(x * 2.1 - z); if (v > .93) y += .34 * sin((v - .93) / .07 * PI); if (x > B.x1 - .5) y -= (x - B.x1 + .5) ** 2 * 3; return [x, y, z];
    }, 34, 26, { both: false, size: [18, 14] });
  // pillows, with piping round the seam
  for (const [px, pz, a, b, r] of PILLOWS) { k.push(px, B.top, pz, r); k.set({ l: 'fabric', c: px < -29 ? [.90, .88, .84] : [.80, .62, .60], u: .5 });
    const at = (t, q) => { const c = cos(t), s = sin(t), m = (c ** 4 + s ** 4) ** -.25 * q, u = c * m, v = s * m; return [u * a, 2.9 * max(0, 1 - q ** 4) ** .25 * (1 - .18 * u * u) + .12 * sin(u * 7 + v * 5) * (1 - q), v * b]; }; k.surf((u, v) => at(-u * PI * 2, v), 40, 12, { wrap: true, both: false, size: [20, 7] });
    k.surf((u, v) => { const p = at(u * PI * 2, 1 - v * .5); return [p[0], .05 - v * .3, p[2]]; }, 40, 1, { wrap: true, both: false }); k.set({ l: 'fabric', c: px < -29 ? [.62, .16, .12] : C.cream, u: 1 }); k.tube(Array.from({ length: 49 }, (_, i) => { const p = at(i / 48 * PI * 2, 1.0); return [p[0] * 1.01, .10, p[2] * 1.01]; }), .16, 6, { keep: 1 });
    k.pop(); }
  W.add(k, { cells: [0, 20], bump: 1.3 }); S.deck(cx, (B.z0 + B.z1) / 2, w, d, (x, z) => blanket(x, z) + .1, { kind: 'grass' }); S.deck((B.hill[0] + B.hill[1]) / 2, (B.z1 + B.foot) / 2, B.hill[1] - B.hill[0], B.foot - B.z1 + .02, (x, z) => blanket(x, z) + .08, { kind: 'grass' });
  // blocks under the hill, so that it cannot be walked into from the side
  for (let z = B.z1; z < B.foot - 2; z += 1.2) { const y = blanket(-36, z + 1.2); if (y > .6) S.box((B.hill[0] + B.hill[1]) / 2, z + .6, B.hill[1] - B.hill[0], 1.2, { y0: -1, y1: y - .3, cam: false }); }
  cave(W);
}
// ---- under the bed
function cave(W) {
  const g = new Geo(23), rn = random(7), S = W.space, L = LANE; // two long pencils of track keep the reel in its lane... here, two rails of beech
  g.set(wood([1, .84, .58], { u: .3 })); for (const s of [-1, 1]) { const z0 = L.ramp[1] + .4, z1 = L.z1 + .6; g.push(L.x + s * (L.w / 2 + .12), .22, (z0 + z1) / 2, PI / 2).box(z0 - z1, .44, .24, .05, 40).pop(); S.box(L.x + s * (L.w / 2 + .12), (z0 + z1) / 2, .24, z0 - z1, { y0: -1, y1: .30, cam: false });
    W.loose.solid({ x: L.x + s * (L.w / 2 + .12), y: .22, z: (z0 + z1) / 2, size: [.24, .44, z0 - z1], f: .1 }); }
  // dust: soft grey tufts of thread that have rolled together
  for (let i = 0; i < 22; i++) { const x = rn(-38.5, -21.4), z = rn(-43, 1), r = rn(.16, .52), k0 = rn(0, 9); if (abs(x - L.x) < 1.9) continue; const c = rn(.52, .70); g.set({ l: 'pile', c: [c * 1.06, c, c * 1.03], u: .9, a: .85 });
    g.surf((u, v) => { const a = -u * PI * 2, b = (v - .5) * PI, q = r * (1 + .16 * sin(a * 3 + k0) * cos(b) + .12 * sin(b * 5 + a * 2 + k0) + .07 * sin(a * 7 - b * 4)); return [x + cos(a) * cos(b) * q * 1.25, max(.01, r * .62 + sin(b) * q * .72), z + sin(a) * cos(b) * q]; }, 16, 10, { wrap: true, both: false, size: [4 * r, 2 * r] });
    for (let q = 0; q < 9; q++) { const a = rn(0, 6.3), h = rn(.3, 1), P = []; for (let e = 0; e < 5; e++) { const t = e / 4; P.push([x + sin(a + t * 1.4) * r * (.8 + t * .8), r * (.3 + h * .9 * sin(t * 2.6)), z + cos(a + t * 1.4) * r * (.8 + t * .7)]); } g.tube(P, .012, 3, { keep: 1 }); } }
  // the sock: a striped tube with a heel, lying where it was kicked
  { g.push(-35.2, 0, -17, 1.2); const P = curve([[-3.0, .62, 0], [-1.4, .60, .25], [.2, .62, .1], [1.2, .62, -.7], [2.6, .52, -1.7]], 26), n = P.length; g.set({ l: 'knit', c: [1, 1, 1], u: .9 });
    const T = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; });
    g.surf((u, v) => { const i = min(n - 1, Math.round(v * (n - 1))), p = P[i], [tx, tz] = T[i], a = -u * PI * 2, r = v > .9 ? .95 * Math.sqrt(max(0, 1 - ((v - .9) / .1) ** 2)) : .95 + .12 * Math.exp(-(((v - .55) / .12) ** 2)) + (v < .08 ? .08 : 0); return [p[0] - tz * cos(a) * r, max(.03, p[1] + sin(a) * r * .60), p[2] + tx * cos(a) * r];
    }, 18, 30, { wrap: true, both: false, size: [4, 7], col: (u, v) => v < .10 ? [.86, .80, .68, 1] : v > .86 || abs(v - .56) < .08 ? [.70, .15, .10, 1] : Math.floor(v * 14) % 2 ? [.12, .34, .46, 1] : [.86, .80, .68, 1] }); g.pop(); S.box(-35.2, -17, 5.4, 2.4, { y0: 0, y1: 1.0, ry: 1.2, cam: false });
    S.deck(-35.2, -17, 5.0, 1.8, 1.15, { ry: 1.2, kind: 'grass' }); W.loose.solid({ x: -35.2, y: .5, z: -17, size: [5.4, 1.0, 2.2], ry: 1.2, mat: 'wool' }); }
  // a button, a biscuit with a bite out of it, a hairpin
  g.set(paint(C.coral, { r: -.25 })); g.push(-34.6, .02, -6, 0, .08); g.lathe([[.001, .12], [.55, .12], [.72, .20], [.92, .20], [1.0, .1], [.94, 0], [.001, 0]].reverse(), 24, { keep: 1 }); g.set({ l: 'plastic', c: [.10, .02, .01], r: .4 });
    for (const [a, b] of [[.18, .18], [-.18, .18], [.18, -.18], [-.18, -.18]]) g.push(a, .125, b).cyl(.10, .10, .012, 8, 2).pop(); g.pop(); g.set({ l: 'card', c: [.74, .46, .20], u: 1 }); g.push(-22.6, 0, -13.4).lathe([[.001, 0], [1.2, 0], [1.3, .10], [1.24, .34], [.001, .40]], 22, { keep: 1, a0: .5, a1: 6.0 }).pop(); S.deck(-22.6, -13.4, 2.1, 2.1, .38);
  // the torch: ribbed barrel, bright head, a switch
  const T = TORCH; g.push(T.x, T.y, T.z, T.ry); g.set(paint([.62, .10, .07], { r: -.2 })); g.push(0, 0, -1.4, 0, PI / 2).lathe([[.001, -2.6], [.62, -2.6], [.70, -2.45], [.70, 1.5], [.92, 2.2]], 20, { keep: 1 }).pop(); for (let i = 0; i < 9; i++) g.push(0, 0, -3.4 + i * .28, 0, PI / 2).lathe([[.70, -.06], [.75, 0], [.70, .06]], 20, { keep: 1 }).pop();
    g.set({ l: 'plastic', c: C.steel, m: .9, r: -.2 }); g.push(0, 0, 0, 0, PI / 2).lathe([[.92, .7], [.98, .85], [.98, 1.9], [.90, 2.0], [.84, 1.95], [.40, 1.2]], 22, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [1, .86, .58], g: 9 }); g.push(0, 0, 0, 0, PI / 2).push(0, 1.5, 0).cyl(.70, .70, .04, 20, 2).pop().pop(); g.set(paint(C.yellow));
    g.push(0, .72, -1.2).box(.3, .16, .6, .06).pop(); g.pop(); S.box(T.x - sin(T.ry) * .9, T.z - cos(T.ry) * .9, 1.9, 6, { y0: 0, y1: 1.7, ry: T.ry }); S.deck(T.x - sin(T.ry) * .9, T.z - cos(T.ry) * .9, 1.4, 5.6, 1.72, { ry: T.ry }); W.loose.solid({ x: T.x - sin(T.ry) * .9, y: .9, z: T.z - cos(T.ry) * .9, size: [1.8, 1.7, 5.8], ry: T.ry });
    W.add(g, { cells: [0, 24] });
  // its beam, seen in the dusty air
  const n = 26, len = 34, P = [], U = [], I = []; for (let j = 0; j <= 14; j++) for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, t = j / 14, r = .75 + t * 4.6; P.push(cos(a) * r, sin(a) * r * (sin(a) < 0 ? min(1, .9 / r + .12) : .85), t * len); U.push(i / n, t);
    if (i < n && j < 14) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals();
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uGain: W.R.U.uGain, uTime: W.R.U.uTime },
    vertexShader: 'out vec3 vN,vW; out vec2 vU; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'precision highp float; in vec3 vN,vW; in vec2 vU; uniform float uGain,uTime; out vec4 o; void main(){ vec3 V=normalize(cameraPosition-vW); float e=abs(dot(normalize(vN),V)); float d=length(cameraPosition-vW); float a=pow(e,1.6)*pow(1.-vU.y,1.4)*.115*smoothstep(.5,5.,d)*(.85+.15*sin(vW.x*3.+vW.z*2.+uTime*.6)); o=vec4(vec3(1.,.82,.52)*a*uGain,1.); }' });
    const b = new THREE.Mesh(q, m); b.position.set(T.x + sin(T.ry) * 1.6, T.y, T.z + cos(T.ry) * 1.6); b.rotation.y = T.ry; b.updateMatrixWorld(); b.renderOrder = 18; W.R.fx.add(b); void shade; void pale; void stand;
}
