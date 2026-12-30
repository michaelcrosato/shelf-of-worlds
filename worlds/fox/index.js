// Fox wood: a young fox in an old wood where the four seasons stand side by side. Everything is seen from forty centimetres above the ground.
import { Pack, grown } from '../../engine/gfx/beast.js';
import { YOUNG } from '../../engine/gfx/kinds.js';
import { Paws } from '../../engine/play/paws.js';
import { Carpet, Drift, Fling, PawPrints } from '../../engine/gfx/carpet.js';
import * as P from './plan.js';
import { land } from './land.js';
import { mood as light, DRESS, SUN0, HZ0, HC0, HS0 } from './mood.js';
import { Life, store } from './life.js';
import { SONG } from './song.js';
import { mood } from '../../engine/audio/score.js';
import { Trial, gatesAt, phantom } from '../../engine/play/trial.js';
import { Geo } from '../../engine/gfx/geo.js';
import { Glows, lampLit } from '../../engine/gfx/lampglow.js';
import { hide } from '../../engine/play/cat.js';
const { sin, cos, PI, hypot, max, min, random, abs, atan2 } = Math, { season, height, water, ice, SEASON_GLSL } = P;
export const COPPER = [[.88, .26, .045], [.95, .48, .07], [.90, .36, .055], [.62, .17, .04], [.55, .27, .10]], SNOW = [[.80, .86, .95], [.90, .94, 1]], EARTH = [[.16, .11, .07], [.24, .16, .10]], PETAL = [[1.0, .80, .84], [1, .95, .93]];
const LYING = SEASON_GLSL + ` vec4 lying(vec2 p, vec4 r, out vec3 c, out float s){ vec4 q=season(p); float a=fract(r.w*91.7),b=fract(r.z*57.3+r.w*13.1); c=b<.26?vec3(.88,.25,.045):b<.50?vec3(.95,.46,.07):b<.72?vec3(.92,.34,.05):b<.88?vec3(.60,.17,.04):vec3(.52,.27,.10); s=.034+.022*a; float n=.62+.55*vn(p*.55)-.35*smoothstep(.62,.80,vn(p*.21+7.)); float k=q.z*n; if(r.y>q.z+.02){ if(a<.5){ c=vec3(.98,.74,.80); s=.011+.004*b; } else { c=vec3(.42,.27,.13); s=.024; } k=q.x*(a<.5?.55*smoothstep(.42,.70,vn(p*.16+3.)):.22)+q.y*(a<.5?0.:.26); } return vec4(clamp(k,0.,1.),a,0.,0.); }`;
const FALLING = SEASON_GLSL + ` void falling(vec2 p, vec4 r, out vec3 c, out vec3 k){ vec4 q=season(p); float a=fract(r.w*91.7),b=fract(r.z*57.3+r.w*13.1),pick=fract(r.x*37.1+r.y*11.7); k=vec3(0.); c=vec3(1.); if(pick<q.x){ if(a<.42) return; if(a<.8){ c=vec3(1.0,.78,.84); k=vec3(.013,.62,0.); } else { c=vec3(.9,.9,.6); k=vec3(.006,.10,2.); } } else if(pick<q.x+q.y){ if(a<.35) return; c=vec3(1.0,.92,.66); k=vec3(.006+.004*b,.13,2.); } else if(pick<q.x+q.y+q.z){ if(a<.38) return; c=b<.3?vec3(.90,.27,.05):b<.6?vec3(.97,.50,.08):vec3(.93,.37,.06); k=vec3(.036+.016*b,.85,0.); } else { c=vec3(.86,.91,1.); k=vec3(.0085+.007*b,.62,1.); } }`;
const SILVER = { coat: [.42, .45, .50], white: [1.30, 1.28, 1.26], dark: [.040, .042, .050], back: [.20, .22, .27] };

export const world = {
  two: 'free', mine: ['sw', 'nosed'], schemes: ['paws'], people: 2, bounds: P.BOUNDS, ground: P.ground, start: [0, -18.5, PI, undefined, .42], env: [0, 13.5, -14],
  surfaces: ['grass', 'litter', 'trod', 'snow', 'bark', 'moss', 'wood', 'rock', 'ice', 'plastic', 'temple', 'shingle', 'oak', 'fabric'],
  leaves: ['broad', ['broad', [.46, .40, .30]], 'needle', ['blossom', [.98, .72, .78]], ['fern', [.36, .46, .22]], ['flower', [1, 1, 1]], ['reed', [.42, .42, .24], true], 'ivy'],
  map: { ...P.MAP, height, cell: 1.6, hres: 512 },
  look: () => ({ dress: (m, o) => { DRESS(m, o); lampLit(m); }, near: .06, sky: { zen: [.115, .215, .43], hor: [1.0, .70, .44], gnd: [.36, .28, .20], glow: [1.45, .80, .32], disk: [70, 44, 20], sun: P.SUN, k: [2.7, 6, 4.4, 9], ambient: 1.05, clouds: { cover: .40, tall: 1.2, thick: .9, scale: .46, streak: .5, lit: [3.2, 2.0, 1.15], dark: [.52, .47, .58], seed: 3.7, drift: .0003 } }, sunCol: SUN0, fill: [.135, .115, .100], wind: [.7, .45, .34, 0], cloudShade: [0, 0, 0, 0], shadow: { near: 24, far: 176, actors: 11, up: 60 }, far: 330, haze: { density: HZ0, color: HC0, sun: HS0, reach: 92, sky: .20 }, grade: { exposure: .66, contrast: .40, saturation: 1.10, bloomMix: .085, bloomAdd: .045, knee: 1.0, vignette: .46, grain: .012, fringe: .002, lo: [-.002, .001, .006], hi: [.008, .003, -.006] }, ao: .8 }),
  skies: {
    day: { name: 'The long day', help: 'Low sun, four seasons at once.', set: { night: 0 } },
    night: { name: 'Night over the wood', help: 'Stars, and the old stones awake.', set: { night: 1 }, look: { sky: { zen: [.010, .022, .066], hor: [.050, .080, .160], gnd: [.040, .055, .10], glow: [.07, .10, .17], disk: [5.2, 5.8, 6.8], sun: [.40, .52, -.75], k: [2.8, 8, 5, 9], stars: 2.2, moon: 1, ambient: 1.7, aurora: .5, clouds: { cover: .30, lit: [.30, .40, .58], dark: [.030, .044, .092] } }, sunCol: [.46, .60, .95], fill: [.024, .032, .058], haze: { color: [.040, .058, .115], sun: [.11, .15, .24, .58], density: [.0040, .012, .40, 0] }, grade: { exposure: 1.02, saturation: 1.06, bloomMix: .10, bloomAdd: .07, lo: [-.003, .0, .012], hi: [.004, .003, .002] } } }
  },
  ready(W) { W.cam.pitch = .27; },
  weather(W, v) { W.night = v.night; if (W.lamp) { W.glows ||= new Glows(W.R, [{ ...W.lamp, c: [1, .62, .24], s: .75, r: 4.6, g: height(W.lamp.x, W.lamp.z) }, ...P.RINGSTONES.map(s => { const d = hypot(s.x, s.z); return { x: s.x * (1 - .42 / d), y: height(s.x, s.z) + s.h * .58, z: s.z * (1 - .42 / d), c: [1, .55, .18], s: .42, r: 2.6, g: height(s.x * .9, s.z * .9) }; })]); W.glows.set(v.night); } if (W.spirals) W.spirals.visible = v.night > .15; },
  *build(W) {
    W.dt0 = .016; yield 'Waking the fox'; yield* grown(YOUNG); yield* land(W); yield 'Shaking the leaves down';
    const R = W.R; W.foxes = new Pack(W, YOUNG, 2, { near: 9, edge: .5 }); const [x, z, ry] = this.start, y = height(x, z); W.me = W.foxes.add({ x, y, z, ry, self: true, id: 1 }); W.guest = W.foxes.add({ x: x + 1, y, z, ry, self: true, visible: false, size: .97, ...SILVER }); W.feet = this.legs(W, W.me);
    W.carpet = new Carpet(R, { glsl: LYING, count: 4600, area: 13 }); W.drift = new Drift(R, { glsl: FALLING, count: 460 }); W.fling = new Fling(R, 260); W.prints = new PawPrints(R, 640); yield 'Hiding the cubs'; W.life = new Life(W); yield* W.life.build(); run(W);
    // the cat of this place: where it hides, where it waits for you once it knows you, and a hint for the list
    hide(W, 'fox', [{ x: 101, z: -13, ry: -1.4, pose: 'loaf' }], { label: c => c.known ? `Touch noses with ${c.name}` : 'Touch noses', meet: [1.6, -22.4, .3], hint: 'The farm has a cat, and the cat has the barn.' });
  },
  hello(W) { if (W.quest.done) { if (store('night')) W.ui.say('The wood is quiet. Everybody is home.'); return; } W.ui.say(W.quest.got() ? 'Some of the cubs are still out there.' : `<b>Your four brothers and sisters have wandered off</b>, one into each season. Hold ${W.input.chip?.('nose') || 'the button with the ring'} to follow your nose, and go where the bright threads lead.`, 9); },
  things: W => W.life.rows(), forget(W) { W.life?.forget(); W.trials?.forEach(t => t.forget()); },
  sounds(W) {
    const S = W.sound; S.scene({ room: 'trees', key: 2, packs: ['wild', 'wood'], music: 1.5 }); S.loop('leaves', 'leaves', { k: .55, v: .6 }); S.loop('wind', 'wind', { k: .5, v: 0 }); S.loop('brook', 'stream', { k: .6, v: 0 }); S.loop('fall', 'bigfall', { x: P.FALL.x, y: .5, z: P.FALL.z, near: 4, k: .45 }); S.loop('insects', 'insects', { k: .42, v: 0 });
    W.birds = null; W.songs = { day: () => SONG(mood(W, 9), () => P.SEASONS[P.most(W.first.kept.me?.x ?? W.me.x, W.first.kept.me?.z ?? W.me.z)], () => (W.night || 0) > .5) }; S.song(W.songs.day()); },
  legs: (W, me) => new Paws(me, W, { water, ice, slip: (x, z) => ice(x, z) && water(x, z) ? .22 : 1, ring: P.RING, prey: m => W.life?.prey(m) || null }),
  join(W) { W.feet = this.legs(W, W.me); W.board(W.feet, true); },
  // a paw comes down: a print where the ground takes one, and leaves, snow or drops thrown back by a fast one
  paw(W, b, i, g) { const s = season(g.x, g.z), v = b.speed, wt = water(g.x, g.z); if (W.afar(g.x, g.z) > 16) return; if (wt && !ice(g.x, g.z)) { W.water.userData.ring(g.x, g.z, .25 + v * .06); W.fling.burst(g.x, wt.y, g.z, 3 + (v > 3 ? 4 : 0), .5 + v * .12, { c: [.75, .82, .85], size: .013, soft: .6, life: .5, g: 7 }); return; } const h = g.y - .03 * b.size, sl = (a, c) => height(g.x + a, g.z + c) - height(g.x - a, g.z - c); if (s[3] > .5 || P.way(g.x, g.z) < .9 && s[3] < .4 && s[2] < .6) W.prints.put(g.x, height(g.x, g.z), g.z, b.ry, .040 * b.size * (i < 2 ? 1.08 : 1), s[3] > .5 ? 1 : .55, sl(.05, 0) * 10, sl(0, .05) * 10); if (v < 2.6 || W.space.under === 'wood' || W.space.under === 'stone') return; const k = v > 5 ? 1 : 0, bx = -sin(b.ry) * v * .22, bz = -cos(b.ry) * v * .22; if (s[3] > .5) W.fling.burst(g.x, h, g.z, 3 + k * 3, .55 + v * .09, { pick: SNOW, size: .020, soft: .8, life: .6, vx: bx, vz: bz }); else if (s[2] > .5) W.fling.burst(g.x, h, g.z, 1 + k * 2, .65 + v * .11, { pick: COPPER, size: .032, vx: bx, vz: bz, up: 1.4, life: 1.5 }); else if (P.way(g.x, g.z) < 1) W.fling.burst(g.x, h, g.z, 2 + k, .4 + v * .06, { pick: EARTH, size: .012, soft: .9, life: .5, vx: bx, vz: bz }); },
  on(W, what, a) {
    const F = W.fling, me = W.me, S = W.sound; if (what === 'pounce') { const s = season(a.x, a.z); F.burst(a.x, a.y + .05, a.z, s[3] > .5 ? 60 : 40, 1.9, s[3] > .5 ? { pick: SNOW, size: .042, soft: .7, life: 1.1, up: 1.6 } : s[2] > .5 ? { pick: COPPER, size: .038, life: 2.0, up: 1.9 } : { pick: [[.30, .42, .10], [.45, .48, .14], [.2, .14, .08]], size: .020, life: 1.2, up: 1.5 }); S.play(s[3] > .5 ? 'land' : 'rustle', { k: 1.1 }); W.life?.pounced(a); }
    else if (what === 'skid') { const s = season(a.x, a.z), bx = a.vx * .35, bz = a.vz * .35; F.burst(a.x, a.y + .03, a.z, 4 + a.k * 5, .9 + a.k * .5, s[3] > .5 ? { pick: SNOW, size: .024, soft: .8, life: .8, vx: bx, vz: bz } : s[2] > .4 ? { pick: COPPER, size: .036, life: 1.8, vx: bx, vz: bz, up: 1.6 } : { pick: EARTH, size: .014, soft: .8, life: .6, vx: bx, vz: bz }); S.play('rustle', { k: .3 + .4 * a.k }); }
    else if (what === 'splash') { F.burst(a.x, a.y, a.z, 26, 1.7, { c: [.80, .86, .90], size: .020, soft: .5, life: .8, g: 8, up: 1.5 }); W.water.userData.ring(a.x, a.z, 1.2); S.play('splash', { k: .4 + .5 * a.k }); } else if (what === 'swim') W.water.userData.ring(a.x, a.z, .7);
    else if (what === 'shake') { for (let i = 0; i < 12; i++) W.after(i * .06, () => { const m = a, t = random() * 6.3; F.burst(m.x, m.y + .36, m.z, 6, 1.5, { c: [.82, .88, .92], size: .011, soft: .4, life: .7, g: 8, vx: cos(t) * .8, vz: sin(t) * .8 }); }); S.play('rustle', { k: .8 }); }
    else if (what === 'land' && a > 2) { const s = season(me.x, me.z); if (s[2] > .5) F.burst(me.x, me.y + .02, me.z, 12, 1.2, { pick: COPPER, size: .034, life: 1.6, up: 1.3 }); else if (s[3] > .5) F.burst(me.x, me.y + .02, me.z, 14, 1.0, { pick: SNOW, size: .024, soft: .8, life: .8 }); }
  },
  // what you hear follows where you are
  ears(W, dt) { const S = W.sound, me = W.me, s = season(me.x, me.z), b = P.brook(me.x, me.z), n = W.night || 0; S.rate('brook', max(0, 1 - max(0, b) / 7.5) * (1 - .8 * s[3])); S.rate('wind', .12 + s[3] * .7); S.rate('leaves', .35 + .55 * s[2] + .3 * s[1]); S.rate('insects', s[1] * (1 - n) * .9 + n * .3); const m = P.most(me.x, me.z) + (n > .5 ? 4 : 0); if (m !== W.birds) { W.birds = m; S.sing(m > 3 ? { every: 14, kinds: ['hoot'] } : [{ every: 2.2, kinds: ['robin', 'finch', 'tit', 'thrush'] }, { every: 4, kinds: ['lark', 'dove', 'wren'] }, { every: 8, kinds: ['robin', 'wren'] }, { every: 13, kinds: ['tit'] }][m]); } W.frogT = (W.frogT ?? 4) - dt; if (W.frogT < 0) { W.frogT = 1.5 + random() * 4; if (hypot(me.x - P.POND.x, me.z - P.POND.z) < 40) { const a = random() * 6.3; S.play('frog', { x: P.POND.x + cos(a) * 18, z: P.POND.z + sin(a) * 10, k: .5 }); } } },
  update(W, dt) { W.dt0 = dt; this.ears(W, dt); const R = W.R, all = W.everyone; W.foxes.update(dt); W.life?.update(dt); W.fling.update(dt); this.see(W); W.grove.casts(W.me); void all; void R; },
  see(W) { const c = W.R.camera, all = W.everyone, o = all.find(m => m !== W.me); W.grove.sort(c); W.grass.update(c, W.me); W.carpet.update(c, W.me, o); for (const s of W.scatters) s.pick(c.position); light(W, W.me, W.feet.nose || 0, W.night || 0); W.glows?.near(c); W.life?.see(); }
};
// a gallop once round the year, from the misty beeches through the snow, the bluebells and the meadow, and back
function run(W) {
  const N = P.ROUND.length, at = i => P.ROUND[((i % N) + N) % N], n = 13, up = P.SPOKES[0], hill = k => up[Math.round(k * (up.length - 1))], pts = [hill(.24), hill(.50), ...Array.from({ length: n }, (_, i) => at(Math.round((i + .6) / n * N))), hill(.62), hill(.36), hill(.12)].map(p => [p[0], p[1], height(p[0], p[1])]), G = gatesAt(pts, 1.9), a = hill(.09), b = hill(.2);
  const ghost = () => { const g = new Geo(2); g.push(0, .33, -.04, 0, 0, 0, [.8, .85, 2.6]).sphere(.10, 12, 9).pop(); g.push(0, .48, .29, 0, 0, 0, [.9, .8, 1.2]).sphere(.065, 10, 8).pop(); g.push(0, .30, -.45, 0, -.15, 0, [.7, .7, 3]).sphere(.06, 10, 8).pop(); for (const s of [-1, 1]) { g.push(s * .035, .575, .27).cyl(.022, .002, .09, 5).pop(); for (const z of [-.18, .12]) g.push(s * .045, .14, z).cyl(.014, .02, .28, 5).pop(); } return phantom(W, g.geometry(), [1.4, .75, .30]); };
  W.trials = [new Trial(W, { id: 'year', title: 'Through the year', words: 'From the old stones, once round all four seasons, and back up the hill', look: 'gate', gates: G, medals: [70, 79, 96], foot: true, beside: 1.4, body: () => W.me, ghost, go: () => { W.off(a[0], a[1], atan2(b[0] - a[0], b[1] - a[1])); W.me.was = null; W.cam.snap(W.me); } })];
}
export default world;
void hypot; void max; void min; void abs;
