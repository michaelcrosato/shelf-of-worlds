// Who else flies for the cup: five of them, each on something of their own. How they are built, where they wait when there is no race, and how they fly:
// down the course by the same rules of height and speed as your wing, on a line of their own, with a mistake now and then and an eye on you.
import * as THREE from 'three';
import { Geo, random } from '../../engine/gfx/geo.js';
import { bikeParts } from '../../engine/kit/bikes.js';
import { CLOTH, ROPE, BRASS, DARK, PINE } from './build.js';
import { WingRig } from './ship.js';
import { VESPER, TWINS } from './patterns.js';
import { PUSH, LIFT, place, spot } from './courses.js';
import { isle, height, sm, lerp } from './plan.js';
const { sin, cos, max, min, abs, hypot, atan2, asin, exp, floor, PI, random: luck } = Math, wrap = a => atan2(sin(a), cos(a)), ease = (dt, k) => 1 - exp(-dt * k), mix = lerp;
const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);

// skill: how often they find the middle of a gate. drag: how the air holds them back. wind: what they get out of it. weigh: how much a slope means to them. push: what they do for it themselves
// room: how far from the middle of the way they like to be. slip: how long between mistakes. lane: where they stand at the start
export const CAST = [
  { id: 'vesper', name: 'Vesper', skill: .94, drag: .70, wind: 1.0, weigh: 1, push: 0, room: 2.5, slip: 17, oops: 'show', near: 3.2,
    look: { body: 'coat', legs: 'leggings', shoe: 'boot', hair: 'side', asis: true, scarf: 'long', top: [.10, .06, .16], trim: [1.0, .72, .22], pants: [.09, .07, .12], accent: [1.0, .70, .18], hairc: [.03, .025, .03], skin: [.50, .30, .20] }, spot: ['arch', 9, 13.5, -2.9],
    says: { ready: ['Do try to keep me in sight.', 'I polished it twice.'], pass: ['Too slow, post!', 'Pardon me. Winner coming through.'], passed: ['That does not count!', 'I was looking at the view!'], close: ['Mind the varnish!', 'Careful, that is real gold thread!'], oops: ['That was on purpose.', 'And that is how it is done. Mostly.'], win: 'Naturally.', lose: 'The wind was against me. Only me.' } },
  { id: 'nana', name: 'Nana Quill', skill: .80, drag: 1.04, wind: 1.10, weigh: .92, push: .05, room: 5, slip: 23, oops: 'tea', near: 3.4,
    look: { body: 'dress', hair: 'bun', glasses: true, age: 'old', scarf: 'short', top: [.40, .16, .30], trim: [.9, .8, .7], accent: [.86, .54, .14], hairc: [.82, .80, .78], skin: [.72, .52, .42] }, spot: ['tree', 7.5, -6.5, .8],
    says: { ready: ['Ninety one, dear, and I have never once landed on purpose.', 'Tuck your scarf in.'], pass: ['Coming through, dear!', 'On your left. Or is it your right?'], passed: ['Oh, well flown!', 'Off you go, dear, I have my tea.'], close: ['Mind my tail!', 'Careful, that is hot!'], oops: ['Hold on, I have dropped a stitch.', 'Just one more sip.'], win: 'Well! Who would have thought it. I would.', lose: 'Lovely morning for it.' } },
  { id: 'twins', name: 'Bim and Bo', skill: .74, drag: 1.06, wind: 1, weigh: 1.0, push: .10, room: 6, slip: 13, oops: 'argue', near: 4.4,
    look: { body: 'hoodie', legs: 'shorts', shoe: 'sneaker', hair: 'curly', hat: 'goggles', top: [.95, .22, .16], trim: [1.2, 1.1, .9], pants: [.12, .14, .24], accent: [1, .8, .2], hairc: [.05, .035, .03], skin: [.34, .20, .13] }, look2: { top: [.12, .42, .72] }, size: .84, spot: ['falls', -19, 12, 2.2],
    says: { ready: ['Left. No, right! No, left first!', 'We practised. One of us did.'], pass: ['Lean! LEAN! Oh, hello!', 'We are winning! Are we winning?'], passed: ['That was your side!', 'After them! No, the other them!'], close: ['Whoa! Whoa! Whoa!', 'Was that you or was that us?'], oops: ['Left! RIGHT! LEFT!', 'Who is steering?'], win: 'We won! I won! WE won!', lose: 'It was the other one.' } },
  { id: 'crumb', name: 'Crumb', skill: .84, drag: .94, wind: 1, weigh: .30, push: .62, room: 4, slip: 21, oops: 'loaf', near: 4.6,
    look: { body: 'shirt', legs: 'pants', shoe: 'boot', hair: 'short', hat: 'beanie', beard: 1, apron: 1, build: .9, top: [1.0, .94, .84], pants: [.30, .34, .44], accent: [1.25, 1.2, 1.1], hairc: [.42, .22, .10], skin: [.80, .56, .44] }, spot: ['town', -8, 22.5, .2],
    says: { ready: ['I have rolls in the oven, so let us be quick.', 'One bicycle for me, and one for the flour.'], pass: ['Fresh rolls, coming past!', 'It is all in the knees!'], passed: ['Save me a place at the table!', 'Pedal! Oh. You have no pedals.'], close: ['Not the crust!', 'Steady! It is still warm!'], oops: ['There goes the rye.', 'Loaf overboard!'], win: 'And that is what breakfast can do.', lose: 'More for the table, then.' } },
  { id: 'goose', name: 'The goose', skill: .88, drag: .80, wind: .96, weigh: .72, push: .22, room: 7, slip: 9, oops: 'look', near: 2.4, spot: ['hut', 6.5, -13.5, 2.6],
    says: { ready: ['Honk.'], pass: ['HONK.', 'Honk honk.'], passed: ['Honk?', 'Hnk.'], close: ['HONK!'], oops: ['Honk?'], win: 'Honk.', lose: 'Honk.' } }
];

// ---- how they are built. The pen's zero is where the hips of a flyer hang
function kite() {
  const g = new Geo(5), C = [CLOTH.plum, CLOTH.rose, CLOTH.cream, CLOTH.gold], at = [0, 5.4, 1.6]; g.push(...at, 0, -.62); // a great old kite of four cloths, bowed by the wind, with a small one sewn into its middle
  const T = [[0, 2.7], [2.5, .45], [0, -3.3], [-2.5, .45]]; for (let i = 0; i < 4; i++) { const a = T[i], b = T[(i + 1) % 4]; g.set({ l: 'fabric', c: [1, 1, 1], u: 1.2 });
    g.surf((u, v) => { const r = v * .97 + .03, x = (a[0] + (b[0] - a[0]) * u) * r, y = (a[1] + (b[1] - a[1]) * u) * r; return [x, y, .55 * (1 - r * r) - .10 * sin(u * PI) * r + .05]; }, 6, 6, { both: true, thick: .012, col: (u, v) => { const k = (v * 5.99) | 0; return [...(k === 5 ? CLOTH.gold : k === 2 ? C[(i + 1) % 4] : C[i]), .72 + .28 * v]; } });
    }
  g.set(PINE); g.tube([[0, 2.75, 0], [0, 0, .50], [0, -3.35, 0]], .040, 5, { keep: 1 }); g.tube([[-2.55, .45, 0], [0, .45, .5], [2.55, .45, 0]], .036, 5, { keep: 1 }); g.set(BRASS); for (const p of T) g.push(p[0], p[1], 0).sphere(.07, 7, 5).pop(); g.pop();
  // the lines down to the chair
  const co = cos(-.62), si = sin(-.62), K = (x, y, z) => [x + at[0], y * co - z * si + at[1], y * si + z * co + at[2]]; g.set(ROPE);
    for (const [p, s] of [[[0, 2.6, 0], 1], [[0, 2.6, 0], -1], [[2.4, .45, 0], 1], [[-2.4, .45, 0], -1], [[0, -3.2, 0], 1], [[0, -3.2, 0], -1]]) g.tube([K(...p), [s * .42, .42, .26]], .012, 3);
  // bows on a long tail
  const e = K(0, -3.3, 0), P = Array.from({ length: 16 }, (_, i) => { const t = i / 15; return [.5 * sin(t * 9), e[1] - .3 - 1.4 * t + .35 * sin(t * 13), e[2] - .4 - t * 9.5]; }); g.set(ROPE); g.tube([e, ...P], .014, 3);
    P.forEach((p, i) => { if (i % 2) return; const c = C[(i / 2) % 4]; g.set({ l: 'fabric', c, u: 2 }); for (const s of [-1, 1]) g.push(p[0] + s * .17, p[1], p[2], .3 * i, 0, s * .5).box(.34, .17, .02, .006).pop(); }); return g;
}
function chair() {
  const g = new Geo(6), W = { l: 'wood', c: [.86, .60, .34], u: 2.4 }; g.set(W); // wicker, with a rug over the knees' end, a tea tray on one arm and a lantern on the other
  g.surf((u, v) => { const a = (u - .5) * 2.5, r = .44 + .05 * v; return [sin(a) * r, -.18 + v * .95 * (.55 + .45 * cos(a)), -.05 - cos(a) * r * .72]; }, 14, 7, { both: true, thick: .035, col: (u, v) => [...W.c.map(c => c * (((u * 28 | 0) + (v * 14 | 0)) % 2 ? .82 : 1.06)), .7 + .3 * v] });
    g.push(0, -.26, .06).box(.80, .13, .72, .05).pop(); g.set({ l: 'fabric', c: CLOTH.rose, u: 2 }); g.push(0, -.16, .08).box(.66, .09, .60, .04).pop(); g.set(W); for (const s of [-1, 1]) { g.tube([[s * .43, .24, -.12], [s * .46, .22, .20], [s * .42, .10, .40], [s * .40, -.25, .40]], .032, 6);
    g.tube([[s * .36, -.30, -.26], [s * .42, -.62, -.34]], .026, 5); g.tube([[s * .36, -.30, .34], [s * .42, -.62, .42]], .026, 5); }
  for (const s of [-1, 1]) g.surf((u, v) => [s * .42 + (u - .5) * .02, -.62 - .10 * sin(v * PI), -.55 + v * 1.25], 2, 8, { both: true, thick: .05 }); // runners
  g.set({ l: 'fabric', c: [.20, .42, .46], u: 3 }); g.surf((u, v) => [(u - .5) * .74, -.06 - v * .62 + .03 * sin(u * 14), .38 + .06 * v + .03 * sin(u * 9 + v * 4)], 8, 5, { both: true, thick: .02, col: (u, v) => [...((u * 6 | 0) + (v * 5 | 0)) % 2 ? [.20, .42, .46] : [1.0, .62, .26], .8] });
  g.set(BRASS); g.push(-.47, .27, .14).lathe([[.001, 0], [.13, 0], [.14, .02]], 12, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [1.3, 1.2, 1.05], r: -.2 }); g.push(-.47, .29, .10).lathe([[.001, 0], [.06, .01], [.075, .06], [.05, .11], [.001, .12]], 10, { keep: 1 }).pop();
    g.tube([[-.47, .35, .16], [-.47, .37, .21], [-.47, .41, .23]], .012, 5); g.push(-.43, .29, .22).lathe([[.02, 0], [.035, .05], [.03, .05], [.001, .01]], 8, { keep: 1 }).pop(); g.set({ l: 'plastic', c: [1.8, 1.05, .45], g: 1.4 });
    g.push(.50, .42, .16).lathe([[.04, -.08], [.07, -.03], [.07, .05], [.03, .10]], 8, { keep: 1 }).pop(); g.set(DARK); g.tube([[.46, .22, .16], [.50, .55, .16]], .012, 4); return g;
}
function loaf() {
  const g = new Geo(7), L = 3.9, R = 1.75, Y = 3.1, prof = t => sin(PI * min(1, max(0, t)) ** .92) ** .55; // a balloon the shape of a good long loaf: brown on top, floury below, four cuts opened by the oven
  g.set({ l: 'fabric', c: [1, 1, 1], u: .9, g: .10 });
    g.surf((u, v) => { const a = u * 2 * PI, s = sin(a), k = 1 + .10 * max(0, s) * sin(v * 4.2 * 2 * PI + a) ** 2, r = R * prof(v) * k; return [cos(a) * r * 1.12, Y + s * r * .94, L * (v * 2 - 1)]; }, 30, 30, { both: false, size: [11, 8], col: (u, v) => { const a = u * 2 * PI, s = sin(a), w = v * 5 + .55 * cos(a), d = abs(w - Math.round(w)), cut = s > -.25 && w > .8 && w < 4.4 && d < .13 ? 1 : 0, b = sm((s + .55) / 1.1), n = .92 + .12 * sin(v * 31 + u * 17); return [...[0, 1, 2].map(i => cut ? [1.55, 1.32, .92][i] : ([1.35, 1.12, .78][i] * (1 - b) + [1.28, .70, .25][i] * b) * n), .6 + .4 * (s * .5 + .5)]; } });
  g.set(ROPE); for (const z of [-1.5, 0, 1.5]) { const r = R * prof(z / L / 2 + .5) + .05; g.tube(Array.from({ length: 21 }, (_, i) => { const a = -.35 + (PI + .7) * i / 20; return [cos(a) * r * 1.12, Y + sin(a) * r * .96, z]; }), .028, 4);
    for (const s of [-1, 1]) g.tube([[s * r * 1.05, Y - .55, z], [s * .98, -.80, z * .62]], .018, 3); }
  // a plank to stand on, and on it two bicycles side by side: one for the baker, one for a sack of flour in a scarf
  g.set(PINE); for (const s of [-1, 1]) { g.push(s * .95, -.86, 0).box(.12, .10, 2.5, .02).pop(); } for (const z of [-1.0, 0, 1.0]) g.push(0, -.90, z).box(2.1, .06, .22, .015).pop(); for (const [s, c] of [[-1, [.62, .12, .08]], [1, [.10, .30, .42]]]) { const B = bikeParts(c, { basket: s < 0 });
    g.push(s * .48, -.86, 0); g.add(B.frame); g.push(0, .84, .385).add(B.fork).pop(); g.push(0, .34, -.52).add(B.wheel).pop(); g.push(0, .34, .56).add(B.wheel).pop(); g.pop(); }
  g.push(.48, .18, -.28); g.set({ l: 'fabric', c: [1.0, .90, .72], u: 2 }); g.lathe([[.001, 0], [.20, .01], [.25, .16], [.235, .42], [.19, .58], [.09, .66], [.12, .76], [.001, .74]], 12, { keep: 1 }); g.set({ l: 'fabric', c: [.80, .16, .12], u: 3 });
    g.push(0, .60, 0).lathe([[.14, 0], [.16, .04], [.13, .09]], 10, { keep: 1 }).pop(); g.surf((u, v) => [(u - .5) * .11 + .05, .60 - v * .30, .15 + .05 * v], 2, 3, { both: true, thick: .012 }); g.pop();
  g.set({ l: 'wood', c: [.78, .54, .30], u: 3 }); g.push(0, -.72, 1.25).lathe([[.001, 0], [.26, 0], [.32, .26], [.34, .27], [.30, .27]], 12, { keep: 1 }).pop(); const r = random(4); for (let i = 0; i < 9; i++) { g.set({ l: 'fabric', c: [.92, .50, .18].map(c => c * r(.8, 1.15)), u: 3 });
    const a = i * 2.4, d = .055 * Math.sqrt(i) * 1.7; g.push(cos(a) * d, -.44 + .05 * (i % 2), 1.25 + sin(a) * d, r(0, 3)).sphere(.10, 8, 5, .7).pop(); }
  g.set(DARK); g.tube([[0, -.55, -1.0], [0, -.40, -1.5]], .05, 5); g.set(BRASS); g.push(0, -.38, -1.56, 0, PI / 2).cyl(.09, .07, .22, 9).pop(); return g;
}
const prop = () => { const g = new Geo(8); for (let i = 0; i < 3; i++) { g.push(0, 0, 0, 0, 0, i * 2.094); g.set({ ...PINE, c: [.98, .60, .34] }); g.push(0, .46, 0, .5).box(.20, .84, .035, .012).pop(); g.pop(); } g.set(BRASS); g.sphere(.10, 8, 6); return g; };
// a goose, flying (neck out, feet back) or standing about
export function gooseGeo(up) {
  const g = new Geo(9), W = [1.42, 1.38, 1.30], G = [.62, .61, .60], K = [.10, .10, .11], F = (c, o) => g.set({ l: 'fabric', c, u: 2, ...o }), R = (z, y, w, h, n = 12) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return [cos(a) * w, y + sin(a) * h, z]; }), y = up ? 0 : .52;
    F(W);
  g.loft([R(-.52, y + .06, .012, .010), R(-.44, y + .03, .09, .035), R(-.28, y, .150, .110), R(-.05, y - .02, .185, .165), R(.16, y, .170, .165), R(.30, y + .04, .105, .115), R(.37, y + .08, .05, .06)], { col: (u, v) => v < .22 ? [...G, 1] : [...W, .75 + .25 * sin(u * 2 * PI)] });
  const N = up ? [[0, .05, .28], [0, .10, .52], [0, .13, .78], [0, .16, .98]] : [[0, y + .06, .26], [0, y + .28, .40], [0, y + .52, .36], [0, y + .68, .40]], h = N[3]; g.tube(N, t => .085 - .036 * Math.min(1, t * 1.4), 9, { keep: 1 });
    g.push(h[0], h[1] + .015, h[2] + .02, 0, 0, 0, [.86, .95, 1.25]).sphere(.068, 10, 7).pop(); g.set({ l: 'plastic', c: [1.25, .56, .10], r: -.1 }); g.push(0, h[1] - .002, h[2] + .135, 0, .10).box(.052, .045, .12, .016).pop(); g.set({ l: 'plastic', c: [.02, .02, .02], r: -.35 });
    for (const s of [-1, 1]) g.push(s * .054, h[1] + .03, h[2] + .045).sphere(.012, 6, 4).pop();
  if (up) { for (const s of [-1, 1]) { F(G);
    g.surf((u, v) => { const q = s > 0 ? 1 - u : u, c = .40 * (1 - q ** 2.4 * .72) * (1 + .06 * sin(q * 40) * v), x = .10 + q * 1.02; return [s * x, .08 + .10 * sin(q * 2.2), .22 - .16 * q ** 1.6 - c * v]; }, 14, 5, { both: true, thick: .014, col: (u, v) => { const q = s > 0 ? 1 - u : u; return [...(q > .72 || v > .82 ? K : v > .5 ? G : W), .8 + .2 * (1 - v)]; } });
    g.set({ l: 'plastic', c: [1.2, .52, .10] }); g.tube([[s * .06, -.10, -.22], [s * .06, -.06, -.52]], .014, 5); g.push(s * .06, -.055, -.58, 0, .2).box(.09, .012, .13, .004).pop(); } }
  else for (const s of [-1, 1]) { F(G);
    g.surf((u, v) => { const z = .20 - .66 * u, a = -.35 + 1.5 * v, k = sin(PI * min(1, .14 + u * .86)) ** .7; return [s * (.05 + .155 * cos(a) * k), y - .01 + .175 * sin(a) * (.55 + .45 * k) + .04 * u, z]; }, 9, 5, { thick: .010, both: true, col: (u, v) => [...(u > .8 ? K : v > .6 ? W : G), 1] });
    g.set({ l: 'plastic', c: [1.2, .52, .10] }); g.tube([[s * .075, y - .14, -.02], [s * .08, .02, 0]], .016, 5); g.push(s * .08, .012, .05).box(.11, .016, .16, .005).pop(); }
  return g;
}

// how much the air holds them back: they do not fly as neatly as somebody who holds the stick could
const TOLL = .0042;
// ---- one of them
export class Racer {
  constructor(W, c) {
    this.W = W; this.c = c; this.id = c.id; this.name = c.name; this.x = this.y = this.z = this.ry = this.pitch = this.roll = 0; this.v = 16; this.s = 0; this.a = this.b = this.va = this.vb = 0; this.t = luck() * 50; this.wob = 0; this.open = 1; this.state = 'rest'; this.o = {};
      this.kick = this.rv = this.run = 0; this.q = new THREE.Quaternion(); const G = this.G = W.group(); this.G.rotation.order = 'YXZ'; const add = (g, o = {}, parent = G) => W.add(g, { actor: true, parent, ...o }), I = isle[c.spot[0]];
      this.home = { x: I.x + c.spot[1], z: I.z + c.spot[2], ry: c.spot[3] };
    if (c.id === 'vesper' || c.id === 'twins') { this.rig = new WingRig(W, false, c.id === 'vesper' ? { art: VESPER, size: [1.02, 1, .84] } : { art: TWINS, size: [1.36, 1.05, 1.02] }); } else if (c.id === 'nana') { add(kite(), { sway: [0, .05, 0, 0], bump: .5 }); add(chair());
      } else if (c.id === 'crumb') { add(loaf()); this.prop = W.group(G); this.prop.position.set(0, -.38, -1.68); add(prop(), { cast: false }, this.prop); } else { this.fly = add(gooseGeo(true), { wag: [.62, 24, 0, 0] }); this.stand = add(gooseGeo(false)); }
    const P = o => W.crowd.person({ ...c.look, ...o, at: { x: 0, z: 0, y: -400, size: c.size || 1, visible: false } }); this.people = c.look ? c.look2 ? [P(), P(c.look2)] : [P()] : []; this.rest();
  }
  // no race: they wait on an island of their own, with what they fly beside them
  rest() { const h = this.home; this.state = 'rest'; this.x = h.x; this.z = h.z; this.gy = this.W.space.floor(h.x, h.z, 99); this.y = this.gy + { vesper: 1.05, twins: 1.05, nana: .72, crumb: 1.6, goose: 0 }[this.id]; this.ry = h.ry; this.pitch = this.roll = 0; this.v = this.rv = 0; this.open = 0;
    this.done = 0; this.flying = false; this.pose(0); }
  // at the line: the whole row of them, each in a lane
  ready(C, lane, n) { const L = C.line;
    Object.assign(this, { state: 'line', C, lane, run: 0, rv: 0, s: 0, a: lane, b: 0, va: 0, vb: 0, ry: L.ry, pitch: 0, roll: 0, v: 0, open: 0, done: 0, gate: 0, kick: 0, u: 0, slipT: this.c.slip * (.5 + luck() * .6), oops: 0, wob: 0, calm: 0, side: 0, up: 0, late: n * .05 + luck() * .12, flying: false, near: 99, was: 0, cool: 0 });
    this.stand2(); this.pose(0); }
  stand2() { const L = this.C.line, s = sin(L.ry), c = cos(L.ry), y = this.gy; this.x = L.x + s * this.run + c * this.lane; this.z = L.z + c * this.run - s * this.lane; const f = this.W.space.floor(this.x, this.z, 99); this.edge = y !== undefined && this.run > 1 && f < y - 1.2;
    if (!this.edge) this.gy = f; this.y = this.gy + { nana: .72, crumb: 1.5, goose: 0 }[this.id] || this.gy + .95; }
  // off they go. all: everyone in it, to give each other room
  update(dt, race) {
    this.t += dt; this.wob = max(0, this.wob - dt * .7); this.cool -= dt; const c = this.c; if (this.state === 'line') { this.pose(dt); return; }
    if (this.state === 'run') { if ((this.late -= dt) > 0) return this.pose(dt); this.rv += (8.8 - this.rv) * ease(dt, 2.6); this.run += this.rv * dt; this.stand2(); if (this.edge) { this.state = 'air'; this.flying = true; this.s = this.run; this.u = place(this.C, this.s, 0);
      spot(this.C, this.u, this.o); this.b = this.y + (this.id === 'goose' ? .6 : 0) - this.o.y; this.a = this.lane; this.v = 16 + luck() * 2.4; this.kick = 1 + luck() * 2.5; this.vb = 1; this.vv = V.set(sin(this.ry) * 9, 0, cos(this.ry) * 9).clone(); race.leap?.(this); } return this.pose(dt); }
    if (this.state === 'home') return this.homeward(dt); if (this.state === 'rest') return this.pose(dt);
    // ---- in the air: height for speed and speed for height, the same as for you
    const C = this.C, o = this.o, w = o.w * c.wind; const climb = (o.ty * (this.v + PUSH * w) - o.ty * (o.ty > 0 ? LIFT : PUSH) * w) / max(8, this.v);
      let acc = -9.8 * climb * c.weigh - c.drag * (TOLL * (C.toll || 1) * this.v * this.v + .034 * max(0, this.v - 28) ** 2) - .9 * abs(sin(this.roll)) - 3.6 / max(8, this.v) * c.weigh + c.push + (23 - this.v) * .2 * min(1, w); if (this.kick > 0) { const k = min(this.kick, 13 * dt); this.kick -= k;
      this.v += k; } if (this.tow) acc += 3.6 * this.tow;
    // a mistake now and then, each in their own way
    if ((this.slipT -= dt) < 0) { this.slipT = c.slip * (.7 + luck() * .7); this.oops = { show: 1.3, tea: 2.6, argue: 2.2, loaf: 1.8, look: 2.4 }[c.oops]; this.wide = luck() < .5 ? -1 : 1; race.oops?.(this); } if (this.oops > 0) { this.oops -= dt;
      acc -= { show: 2.0, tea: 1.1, argue: 1.8, loaf: 1.6, look: 2.8 }[c.oops]; if (this.oops <= 0 && c.oops === 'look') this.kick += 7; }
    acc -= race.ease(this); if (this.over) acc += (17 - this.v) * .8; this.v = max(10.5, min(36, this.v + acc * dt)); this.s += (this.v + PUSH * w) * dt; if (this.s >= C.len - .5) { if (!this.over) { this.over = true; race.home(this); } return this.circle(dt); }
    this.u = place(C, this.s, this.u); spot(C, this.u, o); const G = C.gates[this.gate]; if (G && this.s >= G.s) { this.gate++; this.kick += luck() < c.skill ? 4.4 : 2; } // the middle of a gate is worth more than its edge
    // ---- their own line: loose between gates, tidy through them, and room for whoever is beside them
    const g = C.gates[this.gate], p = C.gates[this.gate - 1], d = min(g ? g.s - this.s : 99, p ? this.s - p.s : 99), loose = sm((d - 6) / 40), roomy = min(c.room, (C.room?.[this.u | 0] ?? 6));
      let ta = roomy * loose * sin(this.t * .23 + this.id.length) * 1.1 + (1 - loose) * 1.6 * sin(this.t * .9 + 2), tb = roomy * .55 * loose * sin(this.t * .31 + 1.3 * this.id.length) + (1 - loose) * 1.1 * sin(this.t * .7); if (this.oops > 0 && c.oops !== 'show') { ta += this.wide * min(roomy, 4.5);
      } if (c.oops === 'argue' && this.oops > 0) ta += 3 * sin(this.t * 6);
    let pa = 0, pb = 0; for (const e of race.all) { if (e === this || !e.air) continue; const f = e.s - this.s; if (f < -4 || f > 16 || e.a === undefined) continue; const da = this.a - e.a, db = this.b - e.b, q = hypot(da, db); if (q < 5) { const k = (5 - q) / 5 * (f > 5 ? .6 : 1);
      pa += (da / (q || 1) || .7) * k * 6; pb += (db / (q || 1)) * k * 4; } } this.side += (pa - this.side) * ease(dt, 3); this.up += (pb - this.up) * ease(dt, 3); const R = max(1.5, min(8, C.room?.[this.u | 0] ?? 6)); ta = max(-R, min(R, ta + this.side)); tb = max(-R * .7, min(R * .7, tb + this.up));
    const early = sm((this.s - this.run) / 60), k = mix(.5, 1.5, early); this.va += ((ta - this.a) * k - this.va * 2 * Math.sqrt(k)) * dt; this.vb += ((tb - this.b) * k - this.vb * 2 * Math.sqrt(k)) * dt; this.a += this.va * dt; this.b += this.vb * dt; this.put(dt, this.v + PUSH * w);
  }
  // from the course to the world, and the lean and the nose that go with how they really move
  put(dt, fast) {
    const o = this.o, h = hypot(o.tx, o.tz) || 1, lx = o.tz / h, lz = -o.tx / h, ux = -o.tx * o.ty / h, uy = h, uz = -o.tz * o.ty / h, x = o.x + lx * this.a + ux * this.b, y = o.y + uy * this.b, z = o.z + lz * this.a + uz * this.b, vx = o.tx * fast + lx * this.va + ux * this.vb, vy = o.ty * fast + uy * this.vb, vz = o.tz * fast + lz * this.va + uz * this.vb;
      this.steer(dt, x, y, z, vx, vy, vz); }
  steer(dt, x, y, z, vx, vy, vz) { const ry = atan2(vx, vz), turn = wrap(ry - this.ry) / max(dt, .001), k = ease(dt, 6); this.ry = wrap(this.ry + wrap(ry - this.ry) * k); this.roll += (max(-1.15, min(1.15, -turn * 1.25)) - this.roll) * ease(dt, 3.2);
    this.pitch += (max(-.95, min(.8, atan2(vy, hypot(vx, vz)) * .85)) - this.pitch) * ease(dt, 4); this.x = x; this.y = y; this.z = z; this.vx = vx; this.vy = vy; this.vz = vz; this.open += (1 - this.open) * ease(dt, 7); this.pose(dt); }
  // over the line: round and round above it until everybody is in
  circle(dt) { const C = this.C, e = C.P[C.n - 1], i = this.done * .9, r = 24 + 4 * i, T = C.T, j = (C.n - 2) * 3; if (this.ca === undefined || !this.over2) { this.over2 = true; this.cx = e[0] + T[j] * 14 + T[j + 2] * r; this.cz = e[2] + T[j + 2] * 14 - T[j] * r;
    this.ca = atan2(this.x - this.cx, this.z - this.cz); this.cr = hypot(this.x - this.cx, this.z - this.cz); this.cy = this.y; } this.v += (15 - this.v) * ease(dt, .8); this.cr += (r - this.cr) * ease(dt, .5); this.cy += (e[1] + 9 + i * 2.2 - this.cy) * ease(dt, .35);
    const w = this.v / max(8, this.cr); this.ca += w * dt; const x = this.cx + sin(this.ca) * this.cr, z = this.cz + cos(this.ca) * this.cr; this.steer(dt, x, this.cy, z, cos(this.ca) * this.v, (this.cy - this.y) / max(dt, .01) * .3, -sin(this.ca) * this.v); }
  // and then home, over the top of everything
  leave() { if (this.state === 'rest' || this.state === 'line') return this.rest(); const h = this.home, d = hypot(h.x - this.x, h.z - this.z); this.state = 'home'; this.over = this.over2 = false; this.from = [this.x, this.y, this.z]; this.hop = 0; this.trip = max(3, d / 23);
    this.top = max(this.y, this.W.space.floor(h.x, h.z, 99)) + 14 + d * .12; }
  homeward(dt) { this.hop = min(1, this.hop + dt / this.trip);
    const h = this.home, t = this.hop, e = t < .5 ? t : sm(t) * .5 + t * .5, a = this.from, gy = this.W.space.floor(h.x, h.z, 99) + 1, x = mix(a[0], h.x, e), z = mix(a[2], h.z, e), y = (1 - e) ** 2 * a[1] + 2 * e * (1 - e) * this.top * 1.15 + e * e * gy;
    this.steer(dt, x, y, z, (x - this.x) / max(dt, .001), (y - this.y) / max(dt, .001), (z - this.z) / max(dt, .001)); if (t >= 1) this.rest(); }
  // a start, a brush, a word
  startle(k = 1) { this.wob = min(1, this.wob + k); }
  // ---- everything that is drawn of them
  pose(dt) {
    const W = this.W, c = this.c, far = W.afar(this.x, this.z), show = far < 900 && !this.hid; this.G.visible = show && c.id !== 'vesper' && c.id !== 'twins'; for (const p of this.people) p.visible = show; if (this.rig) this.rig.G.visible = show; if (!show) return;
      const t = this.t, air = this.flying, wob = this.wob * .38 * sin(t * 11), roll = this.roll + wob + (this.oops > 0 && c.oops === 'show' ? (1.3 - this.oops) / 1.3 * 2 * PI * this.wide : 0) + (this.oops > 0 && c.oops === 'argue' ? .4 * sin(t * 7) : 0), pitch = this.pitch + this.wob * .12 * sin(t * 8);
    if (c.id === 'vesper' || c.id === 'twins') return this.wing(dt, roll, pitch, air); const y = this.y + (air || c.id === 'crumb' ? .10 * sin(t * 1.4) : 0);
    if (c.id === 'nana') { E.set(-pitch * .35, this.ry, roll * .7 + .03 * sin(t * 1.1)); this.G.position.set(this.x, y, this.z); this.G.quaternion.setFromEuler(E); this.sit(this.people[0], 0, -.72, .02, 'bench', .56); }
    else if (c.id === 'crumb') { E.set(-pitch * .30, this.ry, roll * .55); this.G.position.set(this.x, y, this.z); this.G.quaternion.setFromEuler(E); const go = air && !(this.oops > 0) ? 1 : this.state === 'line' ? .15 : 0;
      this.crank = (this.crank || 0) + dt * (1 + 7 * go) * (this.state === 'rest' ? 0 : 1); this.prop.rotation.z += dt * (3 + 24 * go) * (this.state === 'rest' ? .1 : 1); const p = this.people[0]; p.phase = this.crank; this.sit(p, -.48, -.86, 0, 'bike', .98); }
    else { this.fly.visible = air; this.stand.visible = !air; const hop = !air && this.state === 'run' ? abs(sin(t * 14)) * .16 : 0; E.set(-pitch * .7, this.ry + (this.state === 'rest' || this.state === 'line' ? .3 * sin(t * .5) : 0), roll + (hop ? .14 * sin(t * 14) : 0));
      this.G.position.set(this.x, this.y + hop, this.z); this.G.quaternion.setFromEuler(E); this.G.scale.setScalar(air ? 1.25 : .86); }
  }
  // someone in a seat of the craft: where it is, turned with it
  sit(p, x, y, z, act, seat) { V.set(x, y, z).applyQuaternion(this.G.quaternion).add(this.G.position); E.setFromQuaternion(this.G.quaternion); p.x = V.x; p.y = V.y; p.z = V.z; p.rx = E.x; p.ry = E.y; p.rz = E.z; p.act = act; p.seat = seat; p.pivot = 0; p.speed = 0; }
  // under a wing: level and head first; on foot before the leap
  wing(dt, roll, pitch, air) {
    const n = this.people.length, k = this.open; if (air) { const f = this.f ||= { x: 0, y: 0, z: 0, ry: 0, pitch: 0, roll: 0, open: 0, legs: 0, sx: 0, v: 20, mush: 0 }; Object.assign(f, { x: this.x, y: this.y, z: this.z, ry: this.ry, pitch, roll, open: this.open, v: this.v });
      this.rig.update(dt, f); E.set(-pitch, this.ry, roll); Q.setFromEuler(E);
      this.people.forEach((p, i) => { V.set(n > 1 ? (i ? -.46 : .46) : 0, 0, 0).applyQuaternion(Q); const l = 1 - k; Q2.setFromAxisAngle(X, mix(1.40, .30, l * .6)); const q = this.q.copy(Q).multiply(Q2); E.setFromQuaternion(q); p.x = this.x + V.x; p.y = this.y - .95 + V.y; p.z = this.z + V.z; p.rx = E.x; p.ry = E.y; p.rz = E.z; p.act = 'glide'; p.k = 0; p.steer = -roll * .5; p.tuck = max(0, min(1, (this.v - 21) / 9)); p.pivot = .95; p.speed = 0; });
      return; }
    // on the ground the wing stands beside them, or is carried rolled up
    const run = this.state === 'run', c = cos(this.ry), s = sin(this.ry), rest = this.state === 'rest'; if (rest) { const f = this.f ||= {};
      Object.assign(f, { x: this.x - s * 1.6 + c * 2.2, y: this.gy + .62, z: this.z - c * 1.6 - s * 2.2, ry: this.ry + .5, pitch: .30, roll: .06, open: 1, legs: 0, sx: 0, v: 6, mush: 0 }); this.rig.update(min(dt, .03) || .016, f); this.rig.k = 1; } else { this.rig.k = max(0, this.rig.k * .9 - .01);
      this.rig.G.visible = false; }
    this.people.forEach((p, i) => { const e = n > 1 ? (i ? -.42 : .42) : 0; p.x = this.x + c * e; p.z = this.z - s * e; p.y = this.gy; p.rx = p.rz = 0; p.ry = this.ry + (rest && n > 1 ? (i ? .5 : -.5) : 0); p.pivot = 0; p.act = rest ? p.act === 'wave' ? 'wave' : '' : ''; p.speed = run ? this.rv : 0; p.phase += dt * this.rv * 2.1; });
      }
  // where the tips are, for the lines they draw
  tip(e, out) { if (this.rig) return this.rig.tip(e, out); const w = { nana: 2.4, crumb: 1.9, goose: 1.2 }[this.id], y = { nana: 5.4, crumb: 3.1, goose: .1 }[this.id]; return out.set(e * w, y, this.id === 'nana' ? .4 : 0).applyMatrix4(this.G.matrixWorld); }
}
void height; void floor; void asin;
