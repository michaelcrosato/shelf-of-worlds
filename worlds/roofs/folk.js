// Who is up on the roofs tonight, what they hold, and the cats.
import { THREE } from '../../engine/world.js';
import { Geo, random } from '../../engine/gfx/geo.js';
import { PLACES, TRAIN } from './plan.js';
const { PI, sin, cos, hypot, atan2, min, exp } = Math;
const C = { navy: [.05, .08, .20], rust: [.62, .20, .08], sand: [.72, .58, .40], teal: [.06, .34, .36], gold: [.90, .60, .14], plum: [.34, .10, .26], dk: [.07, .07, .10], den: [.12, .18, .32], cream: [.84, .78, .66], red: [.66, .08, .07], grn: [.12, .32, .16] };
const HAIR = [[.05, .035, .03], [.16, .09, .05], [.42, .26, .11], [.62, .58, .54], [.26, .08, .04], [.08, .06, .07]];
// few outfits, many people: each outfit costs a draw for every distance it is seen from
const SET = [
  { body: 'shirt', legs: 'pants', hair: 'short', top: C.cream, pants: C.den }, { body: 'dress', hair: 'bun', top: C.red, accent: C.gold },
  { body: 'hoodie', legs: 'pants', hair: 'curly', top: C.teal, pants: C.dk, trim: C.gold }, { body: 'coat', legs: 'pants', hair: 'bob', top: C.plum, trim: C.dk, pants: C.dk },
  { body: 'tee', legs: 'skirt', hair: 'long', top: C.gold, pants: C.navy }, { body: 'vest', legs: 'pants', hair: 'pony', top: C.rust, pants: C.dk }];

export function folk(W) {
  const cr = W.crowd, S = W.space, rnd = random(77), many = W.R.quality.people ?? 1; let li = 0;
  const P = (look, x, z, y, ry, act, o = {}) => cr.person({ hairc: HAIR[li++ % 6], ...look, at: { x, z, y: y ?? S.floor(x, z, 60), ry, act, size: .94 + rnd(0, .12), ...o } });
  const thing = (n, f, o, m = 12) => { const g = new Geo(6); f(g); cr.thing(n, g.geometry(), W.mat(o || {}), m); };
  // ---- things in hands
  const BR = { l: 'plastic', c: [1.25, .74, .20], m: .35, r: -.22, g: .12 };
  thing('sax', g => {
    g.set(BR); g.tube([[0, .30, -.14], [0, .34, -.02], [0, .26, .03], [0, -.18, .06], [0, -.30, .10], [0, -.30, .17], [0, -.16, .22]], t => .012 + .026 * t, 9, { keep: 1 });
    g.push(0, -.17, .22, 0, .16).lathe([[.036, 0], [.046, .08], [.075, .15], [.10, .17]], 14, { keep: 1 }).lathe([[.098, .17], [.07, .145], [.03, .05]], 14, { keep: 1 }).pop();
    for (let i = 0; i < 7; i++) g.push(.026, .18 - i * .055, .045, 0, 0, PI / 2).cyl(.012, .012, .012, 7).pop(); g.set({ l: 'plastic', c: [.03, .03, .03] }); g.push(0, .30, -.16, 0, PI / 2).cyl(.010, .012, .06, 6).pop();
  }, {}, 1);
  thing('glass', g => { g.set({ l: 'plastic', c: [1.1, .45, .16], r: -.3 }); g.lathe([[.026, -.05], [.032, .05], [.001, .045]], 9, { keep: 1 }); });
  thing('cone', g => { g.set({ l: 'card', c: [.90, .84, .72] }); g.lathe([[.045, -.08], [.065, .07]], 9, { keep: 1 }); g.set({ l: 'fabric', c: [1.2, 1.0, .58] }); for (let i = 0; i < 9; i++) g.push(cos(i * 2.4) * .035, .075 + (i % 3) * .012, sin(i * 2.4) * .035).sphere(.022, 5, 4).pop(); });
  thing('brush', g => { g.set({ l: 'wood', c: [.60, .36, .16] }); g.tube([[0, 0, -.08], [0, 0, .14]], .007, 5, { keep: 1 }); g.set({ l: 'plastic', c: [1.0, .42, .10] }); g.push(0, 0, .15, 0, PI / 2).lathe([[.010, 0], [.012, .02], [.001, .05]], 6, { keep: 1 }).pop(); }, {}, 1);
  thing('box', g => { g.set({ l: 'card', c: [.86, .62, .38], u: 2 }); g.box(.30, .22, .24, .015); g.set({ l: 'fabric', c: [.80, .16, .10] }); g.box(.305, .05, .245, .01).box(.05, .225, .245, .01); }, {}, 2);
  const hand = (p, thing, at = [0, -.05, .04], turn = [0, 0, 0], bone = 'handR') => { p.items.push({ thing, bone, at, turn }); return p; };
  // ---- the six who are waiting for a parcel, in the order of the rounds
  const at = k => PLACES[k], [gx, gz] = at('garden'), [tx, tz] = at('table'), [bx, bz] = at('booth'), [px, pz] = at('party'), [sx, sz] = at('scope'), [mx, mz] = at('sax'), [ax, az] = at('paint'); const F = W.folk = {};
  F.gardener = P({ body: 'shirt', legs: 'pants', hair: 'bun', hat: 'sun', apron: 1, age: 'old', hairc: HAIR[3], top: C.teal, pants: C.sand, accent: C.gold }, gx - .2, gz + .1, -1.5, PI / 2, 'work');
  F.one = P({ body: 'shirt', legs: 'pants', hair: 'short', beard: 1, top: C.navy, pants: C.dk }, tx - .85, tz, 2.2, PI / 2, 'sit', { seat: .46 }); F.two = P({ body: 'dress', hair: 'bob', top: C.gold, accent: C.red }, tx + .85, tz, 2.2, -PI / 2, 'sit', { seat: .46 });
  F.reel = P({ body: 'vest', legs: 'pants', hair: 'short', hat: 'cap', glasses: 1, top: C.rust, pants: C.dk, accent: C.cream }, bx + .1, bz + .2, 1, .35, 'look');
  F.host = hand(P({ body: 'dress', hair: 'curly', top: C.teal, accent: C.gold }, px - .4, pz - 1.6, 3, PI, 'dance', { beat: 1.97 }), 'glass'); F.host.stay = 1;
  F.kid = P({ age: 'child', body: 'hoodie', legs: 'pants', hair: 'curly', top: C.gold, pants: C.den, trim: C.red }, sx - .80, sz + .90, 9, 2.4, 'look'); F.kid2 = P({ age: 'child', body: 'coat', legs: 'pants', hair: 'pony', hat: 'beanie', top: C.red, pants: C.dk, accent: C.cream }, sx + 1.7, sz + .2, 9, 2.2, 'point');
  F.sax = P({ body: 'coat', legs: 'pants', hair: 'short', hat: 'sun', beard: 1, hairc: HAIR[3], top: C.navy, pants: C.dk, accent: C.dk }, mx + .2, mz - .1, 1, PI / 2, 'look'); hand(F.sax, 'sax', [-.03, -.10, .24], [.06, 0, .06], 'chest');
  F.painter = P({ body: 'shirt', legs: 'pants', hair: 'long', hat: 'beanie', apron: 1, top: C.plum, pants: C.den, accent: C.rust }, ax - .05, az - .1, 0, -PI / 2, 'work'); hand(F.painter, 'brush', [0, -.05, .05]);
  // who turns to look when you come near, and where they looked before
  W.mind = [F.gardener, F.reel, F.painter, F.sax, F.kid2].map(p => ({ p, ry: p.ry, act: p.act }));
  // ---- the cinema
  W.audience = []; let s = 0; for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) { const x = 5.5 - 6.6 + i * 2.2 + (r % 2) * .5, z = -118.6 + r * 2.7; if (Math.abs(x - 1.2) < 1 && r > 0) continue; if (s++ % 2 || s > 24 * many) continue; const p = P(SET[(s * 5 >> 1) % 6], x, z + .10, 1, PI, 'bench', { seat: .36 }); if (s % 3 === 0) hand(p, 'cone'); W.audience.push(p); }
  // ---- the party: round the floor and on it, a record player's hand, someone behind the bar
  W.dancers = []; for (const [dx, dz, r] of [[-2.6, .4, 1.2], [-1.2, 2.6, 2.4], [.8, 3.0, 3.3], [2.6, 1.6, 4.4], [2.9, -.9, 5.2], [1.2, -.4, .4], [-3.4, 2.9, 2], [3.6, 3.6, 3.9]]) W.dancers.push(P(SET[li % 6], px + dx, pz + 1 + dz, 3, r, 'dance', { beat: 1.97 }));
  F.dj = P({ body: 'hoodie', legs: 'pants', hair: 'short', hat: 'beanie', glasses: 1, top: C.dk, pants: C.dk, trim: C.gold }, W.desk[0], W.desk[1] + .75, 3, PI, 'work'); P(SET[0], 24.65, 14.4, 3, PI / 2, 'cook');
    for (const [x, z, r] of [[26.7, 13.2, -PI / 2], [26.8, 15.2, -1.9], [40.4, 10.4, PI], [40.9, 9.0, -.6], [39.2, 22.9, 2.0], [40.3, 22.0, -1.3]]) hand(P(SET[li % 6], x, z, 3, r, 'talk'), 'glass');
  // ---- in the glass hall far below, on the platforms, and here and there
  W.court.forEach(([x, z, a], i) => { if (i % 2 || i > 9 * many) return; for (const q of [0, PI]) P(SET[(i + (q ? 3 : 0)) % 6], x + cos(a + q) * 1.0, z + sin(a + q) * 1.0, -12.6, atan2(-cos(a + q), -sin(a + q)), 'sit', { seat: .46 }); });
  for (const z of TRAIN.stops) for (let i = 0; i < 4; i++) { const w = i % 2 ? 1 : -1, x = 52 + w * 5.2; if (S.floor(x, z - 9 + i * 6, 2) < -9) continue; P(SET[(i + 2) % 6], x, z - 9 + i * 6, -3.3 + .95, -w * PI / 2, ['phone', 'look', 'lean', 'phone'][i]); }
  for (const [x, z, y, r, act, k] of [[-20.6, 92.0, 0, .4, 'phone', 2], [-34.4, 108.2, 0, 2.2, 'bench', 0], [10.6, 86.4 - 24, 1.2, -2.0, 'talk', 3], [9.4, 61.4, 1.2, 1.1, 'talk', 1], [-26, -62, 2, 2.6, 'photo', 4], [70, 92, 6, 3.5, 'rail', 3], [104, 31.4, 2.5, .1, 'look', 5]]) P(SET[k], x, z, act === 'bench' ? y : S.floor(x, z, y + .5), r, act, { seat: .43 });
  // ---- cats: on ledges, beside warm vents, one on the way to somewhere
  W.catsets = [cats(W, [.86, .42, .12], [1.0, .86, .66]), cats(W, [.050, .050, .062], [.60, .58, .56])];
  W.kitty = [[-25.9, 103.6, .5], [-63.6, 66.8, 2.2], [tx + 2.4, tz - 1.2, 4.2], [bx - 3.0, bz + .6, 3.6], [ax + 1.4, az - 1.0, -1.2], [mx + 2.4, mz + 1.2, 3.8], [sx - 2.4, sz + 2.0, 1.4]].map(([x, z, ry], i) => { const c = { x, z, ry, y: S.floor(x, z, 12), look: 0, nod: 0, pat: 0, size: 1.25 + .1 * (i % 3), id: i }; W.catsets[i % 2].list.push(c); return c; });
}

// a cat that sits: a body like a pear, two straight front legs, a tail laid round its feet, and a head that turns by itself
function cats(W, c, u) {
  const F = { l: 'fabric', u: 2.2 }, b = new Geo(31), h = new Geo(32), R = W.R; b.set({ ...F, c });
  b.push(0, 0, -.035, 0, .16).lathe([[.001, 0], [.070, .004], [.094, .035], [.098, .075], [.086, .13], [.066, .19], [.050, .24], [.040, .275], [.001, .29]], 16, { keep: 1 }).pop();
    for (const s of [-1, 1]) { b.push(s * .062, .052, .012).sphere(.050, 10, 8, 1.05).pop(); b.tube([[s * .030, .20, .030], [s * .032, .10, .070], [s * .030, .016, .082]], t => .023 - .006 * t, 8, { keep: 1 }); b.push(s * .030, .013, .094).sphere(.019, 8, 6, .7).pop(); }
  b.tube([[0, .03, -.11], [.07, .022, -.125], [.125, .020, -.05], [.125, .018, .04], [.075, .018, .115]], t => .017 - .005 * t, 7, { keep: 1 }); b.set({ ...F, c: u }); b.push(0, .175, .030, 0, .25).sphere(.044, 10, 8, 1.35).pop();
  h.set({ ...F, c }); h.push(0, .012, 0).sphere(.062, 14, 10, .90).pop(); for (const s of [-1, 1]) { h.push(s * .028, -.012, .026).sphere(.034, 9, 7, .85).pop(); h.push(s * .036, .050, -.004, 0, 0, -s * .30).lathe([[.026, 0], [.001, .052]], 4, { keep: 1 }).pop(); }
  h.set({ ...F, c: u }); for (const s of [-1, 1]) h.push(s * .012, -.018, .054).sphere(.017, 8, 6, .8).pop(); h.set({ l: 'plastic', c: [.62, .24, .22], r: -.1 }); h.push(0, -.007, .070).sphere(.0065, 6, 5, .7).pop();
  for (const s of [-1, 1]) { h.set({ l: 'plastic', c: [.70, .95, .28], g: .5, r: -.3 }); h.push(s * .026, .012, .052).sphere(.0125, 8, 6).pop(); h.set({ l: 'plastic', c: [.01, .01, .01], r: -.3 }); h.push(s * .0275, .012, .0625).sphere(.0055, 6, 5, 1.5).pop(); }
  const mk = g => { const m = new THREE.InstancedMesh(g.geometry(), W.mat({}), 6); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); R.add(m, { actor: true, cast: false }); return m; }, mb = mk(b), mh = mk(h), M = new THREE.Matrix4(), N = new THREE.Matrix4(), E = new THREE.Euler();
  return { list: [], update() { const L = this.list, t = W.t; mb.count = mh.count = L.length; L.forEach((q, i) => { const s = q.size, br = 1 + .012 * sin(t * 2.2 + q.id); M.makeRotationY(q.ry).setPosition(q.x, q.y, q.z).multiply(N.makeScale(s, s * br, s)); mb.setMatrixAt(i, M);
        E.set(.10 + q.nod + .06 * sin(t * .7 + q.id * 2), q.look + .25 * sin(t * .4 + q.id * 3) * (q.near ? 0 : 1), q.pat > 0 ? .25 * sin(t * 3) : 0, 'YXZ'); N.makeRotationFromEuler(E).setPosition(0, .292, .018); M.multiply(N); mh.setMatrixAt(i, M); }); mb.instanceMatrix.needsUpdate = mh.instanceMatrix.needsUpdate = true; } };
}

// everyone who has something to do, every frame
export function moveFolk(W, dt) {
  const t = W.t; for (const s of W.catsets) s.update(dt);
  for (const c of W.kitty) { const me = W.nearest(c.x, c.z), d = hypot(c.x - me.x, c.z - me.z), a = atan2(me.x - c.x, me.z - c.z) - c.ry; c.near = d < 6; const want = c.near ? Math.max(-1.2, min(1.2, atan2(sin(a), cos(a)))) : 0; c.look += (want - c.look) * (1 - exp(-dt * 5)); if (c.pat > 0) c.pat -= dt; c.nod = c.pat > 0 ? -.25 : 0; }
  // the ones by themselves turn to you when you come up, then go back to it
  for (const q of W.mind) { const p = q.p, me = W.nearest(p.x, p.z), d = hypot(p.x - me.x, p.z - me.z), near = d < 5.5 && Math.abs(p.y - me.y) < 3 && !(p === W.folk.sax && W.playing); let r = near ? atan2(me.x - p.x, me.z - p.z) : q.ry; r = atan2(sin(r - p.ry), cos(r - p.ry)); p.ry += r * (1 - exp(-dt * 4));
      if (p === W.folk.sax && W.playing) p.act = 'sax'; else if (!p.busyT) p.act = near ? (q.act === 'work' || q.act === 'lean' ? 'talk' : q.act) : q.act; }
}
void THREE;
