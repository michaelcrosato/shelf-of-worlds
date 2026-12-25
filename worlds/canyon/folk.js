// Everyone here: the crew at the stop, people behind the bales who cheer and step back, the one with the flag, three rivals, and a dog asleep in the shade.
import { THREE, wrap } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { skinTone } from '../../engine/gfx/people.js';
import { PLACES } from './stop.js';
import * as P from './plan.js';
const { sin, cos, PI, hypot, atan2, max, min, abs } = Math, { side, at, land, AT } = P;
// a few outfits shared by all, so that a crowd costs little
const FIT = [{ body: 'tee', legs: 'shorts', shoe: 'sneaker', hair: 'short', hat: 'cap' }, { body: 'shirt', legs: 'pants', shoe: 'boot', hair: 'short', hat: 'sun' }, { body: 'dress', shoe: 'sneaker', hair: 'long', hat: 'sun' }, { body: 'tee', legs: 'pants', shoe: 'sneaker', hair: 'curly' }, { body: 'vest', legs: 'shorts', shoe: 'sneaker', hair: 'bun' }];
const TOP = [[.86, .20, .08], [.10, .40, .42], [1.0, .74, .22], [.88, .86, .80], [.20, .26, .46], [.74, .36, .42], [.36, .46, .24], [.95, .52, .30]], PANT = [[.16, .20, .32], [.42, .32, .22], [.62, .54, .42], [.12, .12, .14]], HAIR = [[.05, .04, .035], [.24, .13, .06], [.55, .36, .16], [.50, .49, .47], [.36, .12, .05], [.03, .03, .035]];
export function folk(W) {
  const C = W.crowd; let n = 0; const add = (x, z, ry, o = {}, f = n % 5) => { const p = C.person({ ...FIT[f], top: TOP[(n * 3 + 1) % 8], trim: TOP[(n * 5 + 4) % 8], pants: PANT[n % 4], hairc: HAIR[(n * 5 + 2) % 6], accent: TOP[(n * 7 + 2) % 8], skin: skinTone(n * 3 + 1), ...o.look, at: { x, z, ry, y: W.space.floor(x, z, 9) } });
    p.size = o.size || [1, .95, 1.05, .9, 1.02, .97][n % 6]; p.act = o.act || ''; if (o.hold) p.hold = o.hold; n++; return p; }; W.folk = { fans: [], add };
  // behind the bales by the gate, and on the outside of three bends
  const fan = (s, d, f) => { const [x, z, q] = side(s, d); if (P.rock(x, z) < 1.2) return; const face = q.ry + (d > 0 ? PI / 2 : -PI / 2), p = add(x, z, face, { size: n % 7 === 3 ? .72 : 0 }, f); W.folk.fans.push({ p, x, z, y: p.y, ry: face, d: Math.sign(d), s, back: 0, joy: 0, t: n * 1.7 }); };
  for (const [s, d] of [[-25, -8.1], [-22.6, -8.7], [-18, -8.0], [-15.2, -8.4], [-12.4, -8.2], [29, -8.5], [32.4, -8.3], [35.2, -8.8], [39, -8.4], [-20, 8.2], [-6, 8.4], [5, 8.1], [12, 8.6]]) fan(s, d);
    for (const st of W.stands) for (const [e, o] of [[-7, 4.5], [-4.2, 4.9], [-1.4, 4.4], [2.2, 4.8], [5.4, 4.5]]) fan(st.s + e, st.e * (at(st.s + e).w + o));
  // the one with the flag stands at the gate
  { const [x, z, q] = side(2.4, -5.6); const p = W.flagger = add(x, z, q.ry + PI / 2, { look: { body: 'shirt', legs: 'pants', shoe: 'boot', hair: 'short', hat: 'sun', top: [.92, .90, .84], accent: [.92, .84, .62], skin: skinTone(3) } }, 1); W.flagT = 0; const g = new Geo(3); g.set({ l: 'wood', c: [.8, .7, .5] });
    g.push(0, -.25, 0).cyl(.013, .011, 1.15, 5).pop(); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { g.set({ l: 'fabric', c: (i + j) % 2 ? [1.2, 1.15, 1.05] : [.05, .05, .05], u: 2 });
    g.surf((u, v) => { const X = (i + u) * .13, Y = .36 + (j + v) * .12; return [X + .01, Y - .05 * sin(X * 3), .05 * sin(X * 9)]; }, 1, 1, { thick: .006 }); } C.thing('flag', g.geometry(), W.mat({ side: THREE.DoubleSide }), 2); p.items.push({ thing: 'flag', bone: 'handR', at: [0, -.05, .05], turn: [-1.4, 0, 0] }); }
  // the crew
  const cook = W.cook = add(-3.4, 162.2, .3, { look: { body: 'shirt', legs: 'pants', apron: 1, hair: 'bun', top: [.90, .30, .18], accent: [1.05, .98, .86], skin: skinTone(5), hairc: HAIR[3] }, act: 'talk' }), mech = W.mech = add(-47.6, 163.6, 1.9, { look: { body: 'tee', legs: 'pants', shoe: 'boot', hair: 'curly', top: [.16, .24, .36], pants: [.16, .24, .36], skin: skinTone(1) }, act: 'work' });
    add(-49.2, 160.6, 3.0, { look: { body: 'tee', legs: 'pants', shoe: 'boot', hair: 'curly', top: [.30, .32, .30], pants: [.14, .15, .17], hairc: HAIR[4] }, act: 'work' }); mech.act = 'work'; cook.act = 'talk';
  const t = W.tables; for (const [i, a] of [[0, .5], [0, 2.6], [1, 1.8]]) { const [x, z] = t[i], b = i * 0 + a, tt = [0, 1, 2].map(k => k * 2.1 + (i ? 9.0 : 4.6)), q = tt[Math.round(b) % 3], p = add(x + cos(q) * .93, z + sin(q) * .93, atan2(-cos(q), -sin(q)), {}); p.act = 'sit'; p.seat = .47; p.busy = true; }
  { const p = add(-15.4, 163.2, .5, {}, 3); p.act = 'talk'; const q = add(-14.2, 164.0, -2.2, {}, 1); q.act = 'look'; }
  // the rivals in their helmets
  W.drivers = [1, 2, 3].map(i => { const c = W.rally.paint[i], p = C.person({ body: 'shirt', legs: 'pants', shoe: 'boot', hair: 'bald', hat: 'racer', gloves: true, top: c.b.map(v => min(1, v)), trim: c.a, pants: c.a.map(v => v * .5), accent: c.hat, skin: skinTone(i * 2), at: { x: 0, z: 0 } }); p.shadow = false; return p; });
  dog(W); birds(W);
}
// a sandy dog, flat out in the shade of the canopy, breathing
function dog(W) {
  const g = new Geo(4), f = { l: 'fabric', u: 1.8 }, R = (z, x, y, w, h, n = 12) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return [x + cos(a) * w, max(.004, y + sin(a) * h), z]; }), c = [.86, .56, .30]; g.set({ ...f, c });
    g.loft([R(-.42, .02, .08, .03, .03), R(-.38, .01, .11, .10, .09), R(-.24, 0, .135, .145, .13), R(0, 0, .13, .135, .125), R(.20, 0, .14, .15, .135), R(.33, .01, .13, .10, .10), R(.42, .03, .12, .07, .075)], { col: u => [...(sin(u * 2 * PI) < -.3 ? [1.0, .80, .58] : c), 1] });
    g.loft([R(.40, .04, .13, .06, .07), R(.48, .05, .12, .085, .085), R(.56, .06, .10, .078, .07), R(.64, .07, .07, .045, .04), R(.72, .08, .06, .036, .032), R(.745, .08, .06, .015, .015)]); g.set({ l: 'plastic', c: [.03, .025, .025], r: -.2 }); g.push(.08, .075, .74).sphere(.018, 7, 5).pop(); g.set({ ...f, c: [.52, .28, .13] });
    for (const s of [-1, 1]) g.surf((u, v) => [.05 + s * (.05 + .055 * v), .165 - .10 * v, .47 + (u - .5) * .07 * (1.2 - v) + .02 * v], 3, 3, { thick: .008 }); g.set({ ...f, c });
    for (const [z, l, a] of [[.24, .36, .20], [.17, .34, -.10], [-.26, .36, .10], [-.34, .33, -.25]]) g.tube([[.08, .07, z], [.08 + l * .55, .045, z + a * .4], [.08 + l, .030, z + a]], t => .038 - .014 * t, 6, { keep: 1 }); g.tube([[0, .09, -.40], [-.08, .04, -.55], [-.02, .03, -.70]], t => .022 - .012 * t, 6, { keep: 1 });
    g.set({ l: 'fabric', c: [.80, .12, .05] }); g.push(.035, .125, .415, 0, PI / 2).lathe([[.078, -.014], [.084, 0], [.078, .014]], 12, { keep: 1 }).pop(); const m = W.dog = W.add(g, { actor: true, cast: true, auto: true }); const x = -13.0, z = 167.3; m.position.set(x, W.space.floor(x, z, 9) + .01, z); m.rotation.y = -.7;
    W.space.post(x, z, .4, { y1: land(x, z) + .4, cam: false }); W.dogAt = [x, z];
}
// broad-winged birds going round on the warm air
function birds(W) { const g = new Geo(2), D = { l: 'fabric', c: [.10, .065, .05], u: 1 }; g.set(D); g.loft([[-.55, .02], [-.35, .07], [0, .11], [.28, .09], [.42, .05], [.50, .015]].map(([z, r]) => Array.from({ length: 6 }, (_, i) => [cos(i / 6 * 2 * PI) * r, sin(i / 6 * 2 * PI) * r, z])));
  for (const s of [-1, 1]) { g.surf((u, v) => { const x = v * 1.45, w = .42 * (1 - .25 * v) * (v > .8 ? .8 + .2 * cos(u * 18) : 1); return [s * (x + .05), .05 + .24 * v ** 1.5, .16 - u * w + .06 * v]; }, 8, 6, { both: true, thick: .015 });
  } g.surf((u, v) => [(u - .5) * (.12 + .30 * v), .01, -.45 - .32 * v], 3, 2, { both: true, thick: .01 }); const n = 6, m = W.R.add(new THREE.InstancedMesh(g.geometry(), W.mat({}), n), { actor: true, cast: false }); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  W.birds = { m, L: [[26, 26, 34, 112, .10], [26, 26, 46, 126, -.075], [-28, 58, 26, 104, .12], [190, -120, 40, 74, .09], [-40, -270, 38, 96, -.09], [-200, 60, 50, 104, .07]], t: 0, M: new THREE.Matrix4(), E: new THREE.Euler(0, 0, 0, 'YXZ') }; }
export function moveFolk(W, dt) {
  const t = W.t, B = W.birds; B.t += dt; B.L.forEach(([x, z, r, y, w], i) => { const a = B.t * w * 1.6 + i * 2, k = 1 + .22 * sin(B.t * .13 + i); B.E.set(.04, a + (w > 0 ? PI : 0), .34 * (w > 0 ? 1 : -1)); B.M.makeRotationFromEuler(B.E); B.M.setPosition(x + cos(a) * -r * k * (w > 0 ? 1 : 1), y + 4 * sin(B.t * .11 + i * 3), z + sin(a) * r * k); B.M.toArray(B.m.instanceMatrix.array, i * 16); });
    B.m.instanceMatrix.needsUpdate = true; W.dog.scale.set(1, 1 + .035 * sin(t * 2.2), 1);
  // the crowd: wave a car in, jump for a good slide, step back when one comes close
  for (const f of W.folk.fans) { const p = f.p; let near = 1e9, c0 = null; for (const c of W.cars) { if (c.parked || c.speed < 2 && c !== W.car && c !== W.two?.kept.car) continue; const d = hypot(c.x - f.x, c.z - f.z); if (d < near) { near = d; c0 = c; } } const dist = p.dist ?? 99; if (dist > 130) continue; f.t += dt;
    const come = c0 && c0.speed > 4 && near < 46, close = c0 && near < 5.5 && c0.speed > 3; f.back += ((close ? 1 : 0) - f.back) * min(1, dt * (close ? 9 : 1.4)); const nx = -sin(f.ry) * -1, nz = -cos(f.ry) * -1; p.x = f.x - nx * f.back * 1.6; p.z = f.z - nz * f.back * 1.6;
    const want = come ? atan2(c0.x - p.x, c0.z - p.z) : f.ry + .5 * sin(f.t * .3 + f.s); p.ry = wrap(p.ry + wrap(want - p.ry) * min(1, dt * 5)); p.speed = f.back > .1 && close ? 1.2 : 0; if (come && near < 34) f.joy = max(f.joy, 1.2 + (c0.slip > .4 ? 1.4 : 0)); f.joy = max(0, f.joy - dt * .55); p.happy = min(1, f.joy);
    p.act = f.joy > 0 ? '' : come ? 'wave' : ['', 'talk', 'look', 'clap', 'photo'][(f.s * 7 | 0) % 5 >>> 0] || ''; if (c0 && near < 26 && c0.speed > 9 && t - (W.cheerAt ?? -9) > 3.2) { W.cheerAt = t; W.sound.play('cheer', { x: f.x, z: f.z, k: .9 }); } }
  // the flag: still while you wait, a big wave as you go under
  const q = W.flagger; let wave = W.flagT > 0; W.flagT = max(0, (W.flagT || 0) - dt); for (const c of W.cars) if (!c.parked && c.speed > 7 && hypot(c.x - q.x, c.z - q.z) < 30) wave = true; q.act = wave ? 'flag' : ''; q.hold = wave ? '' : 'lamp';
}
void abs; void PLACES; void AT;
