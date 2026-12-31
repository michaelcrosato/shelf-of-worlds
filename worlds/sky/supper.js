// Supper under the lanterns: when all three courses have been flown, everybody who flew and everybody who waved sits down at one long table below the old tree, and the cup is handed over.
// The table stays there afterwards. You sit until you get up (use or jump), and it can be had again from the list of things to do.
import { Geo, random } from '../../engine/gfx/geo.js';
import { CLOTH, ROPE, BRASS, DARK, PINE } from './build.js';
import { cup, cupMedal } from './cup.js';
import { isle } from './plan.js';
const { sin, cos, max, min, abs, PI } = Math, AT = [isle.tree.x + .45, isle.tree.z + 6.6], LONG = 6.1, SEAT = .47;

// planks on trestles, a runner, and far too much to eat
function table() {
  const g = new Geo(14), r = random(77); for (let i = 0; i < 4; i++) { g.set({ ...PINE, c: [.92, .66, .44].map(c => c * r(.86, 1.08)) }); g.push(r(-.03, .03), .74, -.33 + i * .22).box(LONG + r(-.04, .06), .045, .215, .01).pop(); } for (const x of [-2.4, 0, 2.4]) { g.set(DARK);
    for (const s of [-1, 1]) g.tube([[x, .72, s * .10], [x, 0, s * .40]], .040, 5); g.push(x, .69, 0).box(.10, .06, .80, .01).pop(); }
  for (const s of [-1, 1]) { g.set({ ...PINE, c: [.80, .56, .38] }); g.push(0, SEAT - .03, s * .86).box(LONG, .05, .28, .012).pop(); g.set(DARK); for (const x of [-2.6, 0, 2.6]) g.push(x, .21, s * .86).box(.08, .42, .24, .01).pop(); }
  g.set({ l: 'fabric', c: CLOTH.coral, u: 2 });
    g.surf((u, v) => { const x = (u - .5) * (LONG + .5), o = max(0, abs(x) - LONG / 2); return [min(LONG / 2 + .02, abs(x)) * Math.sign(x), .770 - o * 1.1, (v - .5) * .34]; }, 40, 3, { both: true, thick: .006, col: (u, v) => [...(v < .1 || v > .9 ? CLOTH.gold : (u * 26 | 0) % 2 ? CLOTH.coral : [1.0, .42, .26]), 1] });
  // a plate and a cup for each of fourteen
  for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, x = (floor(i / 2) - 3) * .82 + r(-.03, .03), z = s * .27; g.set({ l: 'plastic', c: [[1.25, 1.2, 1.1], [.55, .74, .92], [1.1, .86, .62]][i % 3], r: -.25 });
    g.push(x, .764, z).lathe([[.001, .004], [.07, .004], [.105, .018], [.11, .016], [.075, 0]], 14, { keep: 1 }).pop(); g.push(x + .15, .764, z - s * .06).lathe([[.001, .005], [.026, .004], [.036, .07], [.032, .07], [.024, .012]], 9, { keep: 1 }).pop();
    g.set({ l: 'fabric', c: [[1.0, .58, .22], [.86, .30, .16], [.62, .76, .28], [1.15, .92, .55]][i % 4], u: 4 }); g.push(x + r(-.02, .02), .785, z, r(0, 3)).sphere(r(.030, .048), 7, 4, .6).pop(); }
  // down the middle: Crumb's loaves, a pie, a tower of cake, fruit, two pots of tea, and jars with a light in them
  const loaf = (x, z, a, k = 1) => { g.set({ l: 'fabric', c: [.96, .52, .19], u: 3 }); g.push(x, .80, z, a, 0, 0, [k * .11, k * .075, k * .24]).sphere(1, 11, 7, 1, (u, v) => [...(Math.abs((v * 5) % 1 - .5) < .10 && v > .3 ? [1.25, .98, .60] : [.96, .52, .19]), .8 + .2 * v]).pop(); };
    loaf(-2.3, .02, .5); loaf(-1.95, -.05, 1.2, .8); loaf(1.55, .03, -.3, 1.1); loaf(2.5, 0, 1.5, .85);
  g.set({ l: 'plastic', c: [.70, .24, .14] }); g.push(-1.15, .765, 0).lathe([[.001, 0], [.13, 0], [.17, .05], [.16, .05]], 16, { keep: 1 }).pop(); g.set({ l: 'fabric', c: [1.12, .70, .30], u: 4 }); g.push(-1.15, .815, 0).lathe([[.165, 0], [.12, .028], [.001, .036]], 16, { keep: 1 }).pop();
  for (const [y, w, c] of [[0, .17, [1.3, 1.12, .96]], [.09, .125, [1.15, .52, .50]], [.17, .08, [1.3, 1.12, .96]]]) { g.set({ l: 'fabric', c, u: 4 }); g.push(.62, .775 + y, 0).cyl(w, w, .085, 16).pop(); for (let i = 0; i < 8; i++) { g.set({ l: 'plastic', c: [.80, .08, .06], r: -.2 });
    g.push(.62 + cos(i * .785) * w * .84, .775 + y + .095, sin(i * .785) * w * .84).sphere(.014, 6, 4).pop(); } }
  for (const x of [-.45, 2.02]) { g.set({ l: 'plastic', c: x < 0 ? [.10, .34, .42] : [1.1, .74, .24], r: -.25 }); g.push(x, .765, .03).lathe([[.001, 0], [.06, .004], [.10, .06], [.085, .13], [.03, .155], [.018, .175], [.001, .185]], 13, { keep: 1 }).pop();
    g.tube([[x + .08, .83, .03], [x + .14, .86, .03], [x + .17, .92, .03]], .014, 5); } for (let i = 0; i < 9; i++) { g.set({ l: 'plastic', c: [[.86, .16, .10], [1.0, .62, .14], [.46, .60, .16]][i % 3], r: -.15 });
    g.push(1.12 + r(-.12, .12), .80 + .04 * (i > 5 ? 1 : 0), r(-.10, .10)).sphere(.042, 7, 5).pop(); }
  for (const x of [-2.75, -1.55, -.10, 1.32, 2.78]) { g.set({ l: 'plastic', c: [1.9, 1.05, .40], g: 1.8, r: -.3 }); g.push(x, .765, -.10).lathe([[.001, .01], [.034, .01], [.040, .05], [.034, .10], [.024, .115]], 9, { keep: 1 }).pop(); }
  // lanterns on a line above it, from two poles
  g.set(DARK); for (const s of [-1, 1]) g.tube([[s * 3.7, 0, -.2], [s * 3.65, 2.95, 0]], .045, 6); g.set(ROPE); g.tube(Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [(t - .5) * 7.3, 2.95 - 1.6 * t * (1 - t), 0]; }), .010, 3);
    for (let i = 1; i < 8; i++) { const t = i / 8, x = (t - .5) * 7.3, y = 2.95 - 1.6 * t * (1 - t) - .16; g.set({ l: 'plastic', c: [[1.9, 1.0, .36], [1.9, .56, .34], [1.7, 1.35, .60]][i % 3], g: 1.7 }); g.push(x, y, 0).lathe([[.05, -.12], [.11, -.06], [.12, .02], [.05, .11]], 10, { keep: 1 }).pop();
    } void BRASS; return g;
}
const floor = Math.floor;
export function lay(W) { const y = W.targets.tree.y; W.table = { x: AT[0], z: AT[1], y, m: null }; W.table.put = on => { const T = W.table; if (on && !T.m) { const G = W.group(); G.position.set(T.x, T.y, T.z); T.m = W.add(table(), { actor: true, parent: G }); const c = new Geo(3); cup(c, .52);
  T.cup = W.add(c, { actor: true, parent: G }); T.cup.position.set(.14, .77, 0); } if (T.m) T.m.visible = !!on; if (T.cup) T.cup.visible = !!on; if (T.m?.userData.caster) T.m.userData.caster.visible = !!on; }; W.table.lamps = L => { for (let i = 1; i < 8; i++) { const t = i / 8;
  L.push({ x: AT[0] + (t - .5) * 7.3, y: y + 2.79 - 1.6 * t * (1 - t), z: AT[1], s: 1.5, k: .55 }); } }; if (W.cup.K.supper) W.table.put(true); }

// a seat for whoever plays
class Seat {
  scheme = 'walk'; holds = true; camera = { dist: 3.0, up: 1.22, side: .5, lazy: 0, rest: .16, wide: 0, free: true, fov: 56 };
  constructor(W, x, z, ry) { Object.assign(this, { W, me: W.me, x, z, ry }); }
  enter() { this.me.busy = true; } leave() { const m = this.me; m.busy = false; m.act = ''; m.seat = undefined; }
  update(dt, I) { const m = this.me, y = this.W.table.y; Object.assign(m, { x: this.x, y, z: this.z, ry: this.ry, rx: 0, rz: 0, pivot: 0, speed: 0, act: m.happy ? '' : 'bench', seat: SEAT + .02 }); this.t = (this.t || 0) + dt;
    if (this.t > 2.5 && (I.pressed('jump') || I.pressed('use'))) { I.eat('use'); this.W.dining.leave(); } return { x: m.x, y: y - .25, z: m.z, ry: m.ry, speed: 0, fast: 0 }; }
}
export function feast(W) {
  if (W.dining) return; const cupK = W.cup, K = cupK.K, T = W.table, first = !K.supper, sky = cupK.sky || W.skies?.now; cupK.sky = null; T.put(true); W.whiteK = 1.5; if (W.skies && W.skies.now !== 'dusk') W.skies.go('dusk', .8); W.lit.tree = 1; W.glow.tree = 1;
  // who sits where: the flyers and the islanders turn about, so that everyone has somebody new to talk to
  const R = cupK.racers, N = id => R.find(r => r.id === id).people, folk = ['tree', 'falls', 'arch', 'farm', 'peak', 'town', 'master'].map(k => W.talk[k]), far = [N('nana')[0], folk[0], N('crumb')[0], folk[2], N('twins')[0], N('twins')[1], folk[5]], near = [folk[1], N('vesper')[0], folk[3], null, null, folk[4], folk[6]], was = [], seats = [];
    for (const r of R) if (r.state !== 'rest') r.rest();
  const sit = (p, i, s) => { const x = T.x + (i - 3) * .82, z = T.z + s * .86, ry = s < 0 ? 0 : PI; if (!p) { seats.push([x, z, ry]); return; } was.push([p, p.x, p.y, p.z, p.ry, p.act, p.seat, p.items]);
    Object.assign(p, { x, z, y: T.y + (p.size < .9 ? .06 : 0), ry, rx: 0, rz: 0, pivot: 0, speed: 0, act: 'bench', seat: SEAT + .02, visible: true, items: [] }); }; far.forEach((p, i) => sit(p, i, 1)); near.forEach((p, i) => sit(p, i, -1));
    // you sit with your back to the tree, so that the last of the sun is on everybody's face
  // the goose does not sit. It walks about on the table
  const g = R.find(r => r.id === 'goose'), G = { x: g.x, z: g.z, gy: g.gy, y: g.y, ry: g.ry }; g.table = true;
  const D = W.dining = { t: 0, leave(quiet) { if (W.dining !== D) return; W.dining = null; for (const [p, x, y, z, ry, act, seat, items] of was) Object.assign(p, { x, y, z, ry, act, seat, items, talking: false, happy: 0 }); g.table = false; Object.assign(g, G); g.rest();
    W.all(() => { if (W.mover instanceof Seat) { const m = W.me; W.board(W.feet, true); m.x = T.x + (W.who.n ? 1.4 : .2); m.z = T.z + 2.35; m.y = W.space.floor(m.x, m.z, 99); m.ry = PI; W.cam.snap(m); } }); W.whiteK = .8; if (sky && sky !== 'dusk' && W.skies) W.skies.go(sky, 5);
    if (!quiet) W.ui.say(first ? '<b>The cup goes home with you.</b> It has a place on the shelf, and so do all of these people.' : '<b>Until the next one.</b>', 5); W.sound.song(W.home ? W.tunes.home : W.tunes.air, { k: .7 }); W.cur = W.sound.cur; } };
  let q = 0; W.all(() => { if (W.mover === W.wing) W.board(W.feet, true); const [x, z, ry] = seats[q++ % seats.length]; W.board(new Seat(W, x, z, ry), true); Object.assign(W.me, { x, z, ry, y: T.y }); W.cam.snap(W.me); W.cam.yaw += W.who.n ? .3 : -.30; W.cam.pitch = .24; W.ui.clock(null); });
    W.sound.song(W.tunes.home, { k: .9 }); W.sound.play('cheer', { x: T.x, z: T.z, k: .7 });
  const m = cupMedal(K), what = ['The Cloud Cup, and all the gold on it', 'The Cloud Cup, in silver', 'The Cloud Cup, in honest bronze'][max(0, m)], says = [[1.2, null, '<b>Supper under the lanterns.</b> Everybody who flew, and everybody who waved.', 4.6], [6.2, N('crumb')[0], '<b>Crumb:</b> "Eat! The crust is the best part. Ask the goose."', 4.4], [11, N('vesper')[0], '<b>Vesper:</b> "Next year I shall use both hands."', 4], [15.4, N('nana')[0], '<b>Nana Quill:</b> "Ninety two next year, dear. Keep me a place on the line."', 5], [20.8, folk[0], `<b>Old Juniper:</b> "Stand up, post. ${what}. It is yours to take home."`, 6], [27.4, null, `<b>${what}.</b> ${first ? 'And new cloth for your wing: All of the sky.' : 'It still shines.'}`, 6]];
    let n = 0;
  W.each(dt => {
    if (W.dining !== D || !W.live) return true; D.t += dt; const t = D.t; for (const [p] of was) p.talking = false; if (n < says.length && t > says[n][0]) { const s = says[n++]; W.all(() => W.ui.say(s[2], s[3])); D.who = s[1]; D.till = t + s[3] - .6; if (n === 6) toast(W, D, was, first);
      } if (D.who && t < D.till) { D.who.talking = true; for (const [p] of was) if (p !== D.who) p.look = max(-1, min(1, (D.who.x - p.x) * (p.ry ? -.35 : .35))); } if (D.hail > 0 && (D.hail -= dt) <= 0) for (const [p] of was) p.happy = 0;
    if (t > 34 && !D.told) { D.told = 1; W.all(() => W.ui.say(`Stay as long as you like. ${W.input.device === 'touch' ? 'The hand' : W.input.chip('use')} gets you up.`, 5)); }
    // the goose: up and down between the plates, with a peck at the bread
    const u = t * .16, k = sin(u * PI), v = cos(u * PI), step = abs(v) > .25; g.x = T.x + k * 2.2; g.z = T.z + .16 * sin(t * .5); g.gy = g.y = T.y + .78 + (step ? .015 * abs(sin(t * 9)) : 0); g.ry = v > 0 ? PI / 2 : -PI / 2; g.G.position.set(g.x, g.y, g.z);
      g.G.rotation.set(step ? 0 : .5 * abs(sin(t * 3)), g.ry, step ? .06 * sin(t * 9) : 0); g.G.scale.setScalar(.70); g.G.visible = true; g.fly.visible = false; g.stand.visible = true; });
}
function toast(W, D, was, first) {
  const T = W.table, K = W.cup.K; D.hail = 5; for (const [p] of was) p.happy = 1; W.sound.play('done'); W.sound.play('cheer', { x: T.x, z: T.z, k: 1 }); W.sparks.burst(T.x + .14, T.y + 1.4, T.z, 40, 1.6, [1, .8, .4]); W.input.rumble(.5, .8, 500); if (first) { K.supper = 1;
    if (!K.won.includes('dawn')) K.won.push('dawn'); K.wear = 'dawn'; W.cup.dress(); W.cup.save(); W.tell('supper'); } }
