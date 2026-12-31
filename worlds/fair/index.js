// Lantern fair: a travelling fair in a meadow by a river, one warm autumn night. Its heart, the great organ, has lost five pipes, and the lights are going to sleep.
import { THREE } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { makeLighting, useLighting } from '../../engine/gfx/lightgrid.js';
import { steam, motes, Sparks } from '../../engine/gfx/weather.js';
import { Bulbs, bulbParts } from '../../engine/gfx/bulbs.js';
import * as P from './plan.js';
import { land } from './land.js';
import { booths } from './booths.js';
import { rides, turn } from './rides.js';
import { folk, moveFolk, farFolk } from './folk.js';
import { Way } from '../../engine/play/way.js';
import { story, moveStory, forgetStory, seconds, spot, rows, menuRows, useHand } from './story.js';
import { games, moveGames, forgetGames, gameRows } from './games.js';
import { ORGANTUNE } from './song.js';
import { trial } from './run.js';
import { trim, moveGround } from './ground.js';
import { hide } from '../../engine/play/cat.js';
import { Stage } from '../../engine/gfx/stage.js';
import { haunt, apart, moveGhosts, forgetGhosts, ghostRows } from './ghosts.js';
const { PI, sin, cos, max, min, abs, hypot } = Math;

export const world = {
  schemes: ['walk', 'ride', 'car', 'aim', 'dark', 'boo'], people: 168, bounds: P.BOUNDS, ground: P.kind, start: P.START, env: [0, 3.2, 14],
  surfaces: ['grass', 'dirt', 'trod', 'gravel', 'wood', 'fabric', 'plastic', 'panel', 'card', 'bark', 'rock', 'pile', 'hedge', 'rubber'], leaves: ['broad'],
  hero: { body: 'hoodie', legs: 'pants', shoe: 'boot', hair: 'short', hat: 'beanie', scarf: 'long', top: [.80, .44, .08], trim: [.92, .86, .70], pants: [.08, .11, .24], accent: [.60, .07, .07], hairc: [.14, .07, .04] },
  walk: { walk: 1.9, run: 4.3, sprint: 6.4 }, camera: { walk: { dist: 4.5, up: 1.46, side: .32, rest: .05, fov: 56 } },
  map: { ...P.MAP, height: P.height, cell: 1.5 },
  look: (R, stage = new Stage(R, { lamps: 7, shades: 6 })) => ({ stage, dress: (m, o) => stage.dress(m, o), light: 'both', sky: { zen: [.0095, .0085, .036], hor: [.052, .030, .082], gnd: [.030, .022, .045], glow: [.075, .038, .060], disk: [1.05, .98, .84], sun: [.300, .335, -.90], k: [2.8, 7, 5, 9], stars: 2.0, moon: 1.6, ambient: 7.2 }, sunCol: [.50, .63, 1.02], fill: [.028, .036, .078], wind: [.6, .4, .12, 0], shadow: { near: 26, far: 110, actors: 24, up: 60 }, far: 620, clear: 0x0a0716, haze: { density: [.0017, .0085, .26, 0], color: [.056, .042, .090], sun: [.13, .13, .19, .5], reach: 130, sky: 0, lamps: .075, own: stage.haze }, grade: { exposure: 1.06, contrast: .34, saturation: 1.12, bloomMix: .08, bloomAdd: .075, knee: 1.05, vignette: .5, grain: .014, fringe: .002, lo: [.002, -.002, .010], hi: [.014, .004, -.008] }, ao: .8, wet: .34 }),
  two: 'free', mine: ['prize', 'lantern'], guest: { hat: '', hair: 'curly', top: [.10, .32, .40], trim: [.90, .84, .60], accent: [.86, .52, .12], pants: [.24, .09, .10] },
  join(W) { W.prize = null; W.ui.say('<b>Welcome to the fair.</b> Every ride has room for two, and your tickets are shared.', 6); }, leave(W) { useHand(W, null); }, second(W, dt) { seconds(W, dt); },
  see(W) { W.forest.update(W.R.camera.position); farFolk(W, W.R.camera); W.floor.see(); },
  *build(W) {
    const R = W.R, parts = W.parts = bulbParts(8), C = W.C = { g: new Geo(5), parts, B: new Bulbs(R, parts), town: new Bulbs(R, parts), lights: [], solids: [], smoke: [] }; W.lit = parts.value; W.lit[0] = 1; if (R.quality.lod < .7) Object.assign(W.crowd.o, { casts: 8, behind: 9 }); /* a full lane: on a phone only those close by throw shadows */
    C.at = (s, x, y, z) => { const c = cos(s.ry), n = sin(s.ry); return [s.x + x * c + z * n, (s.y || 0) + y, s.z - x * n + z * c]; }; C.light = (s, x, y, z, c, i, r = .5, fin = 0) => C.lights.push({ p: C.at(s, x, y, z), c, i, r, n: null, t: fin ? 'finale' : '' });
    C.lamp = (x, y, z, c, o = {}) => { const g = C.g; g.set({ l: 'plastic', c: [.05, .045, .05] }); g.push(x, y + .02, z).lathe([[.02, .30], [.10, .20], [.12, .19], [.12, .17], [.001, .17]], 7).pop(); g.set({ l: 'card', c, g: 1.5 }); g.push(x, y, z).lathe([[.04, 0], [.10, .03], [.10, .16], [.05, .19]], 7).pop(); C.B.add(x, y + .1, z, c, { mode: 0, part: o.part ?? 0, size: o.size ?? .24 }); C.lights.push({ p: [x, y, z], c, i: o.i ?? 2, r: .3, n: null, t: o.part ? 'finale' : '' }); };
    yield* land(W, C); yield* booths(W, C); yield* rides(W, C); yield* haunt(W, C); trim(W, C); W.add(C.g, { cells: [15, 15], mirror: false }); C.B.mesh(null); C.town.mesh(null, {}); yield 'Lighting ' + (C.B.n + 1600) + ' bulbs'; flames(W); steam(R, C.smoke, { sun: true, rise: .5, dens: .34, drift: .5, per: 10, color: [1.3, 1.25, 1.5] }); steam(R, [[P.STALLS[0].x - .3, 1.8, 33, .5], [-7.0, 1.8, 1, .5], [7.0, 1.6, 13.8, .55], [6.9, 1.6, 1.4, .5], [P.FIRE[0], 1.6, P.FIRE[1], 1.3]], { sun: false, rise: .8, dens: .22, per: 8 }); yield;
    // ---- the light of all those lamps, worked out once
    const G = { cell: 2.3, org: [-50, .45, -66], n: [56, 6, 56], bounce: .34, sky: [0, 0, 0], rays: 14 }, X1 = G.org[0] + (G.n[0] - 1) * G.cell, Z1 = G.org[2] + (G.n[2] - 1) * G.cell, li = makeLighting({ lights: C.lights.filter(l => l.p[0] > G.org[0] + 1 && l.p[0] < X1 - 1 && l.p[2] > G.org[2] + 1 && l.p[2] < Z1 - 1).map(l => ({ ...l, i: l.i * .92 })), solids: C.solids.filter(Boolean).map(s => ({ b: [s.x - s.w / 2, -1, s.z - s.d / 2, s.x + s.w / 2, s.h, s.z + s.d / 2] })), grid: G, reach: 15 }); for (const f of li.build()) { void f; yield; }
    const [nx, ny, nz] = li.N; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const f = min(1, min(i, nx - 1 - i, k, nz - 1 - k) / 3, (ny - 1 - j) / 1.4); if (f < 1) { const o = ((k * ny + j) * nx + i) * 12; for (let e = 0; e < 12; e++) { li.base[o + e] *= f; if (li.fin.length) li.fin[o + e] *= f; } } } W.light = useLighting(R, li); W.fin = -1; yield 'Letting everyone in';
    folk(W); yield; W.sparks = new Sparks(R, { count: 110, size: .035, color: [1, .82, .45] }); W.embers = motes(R, { count: 260, size: .016, box: 16, fall: -.22, wind: .3, sway: .5, color: [1, .72, .40], alpha: .5, sunK: 0, lamps: 1.4 }); W.leaves = motes(R, { count: 90, size: .05, box: 20, fall: .5, wind: .5, sway: .7, shape: 'leaf', color: [1.2, .55, .18], alpha: .9, lamps: 1.0 }); games(W, C); story(W, C); turn(W, 0);
    // the cat of this place: where it hides, where it waits for you once it knows you, and a hint for the list
    hide(W, 'fair', [{ x: -7.65, y: .9, z: 4.2, ry: 1.5, pose: 'sit', tight: true }], { meet: [1.4, 42.6, .2], hint: 'Between two stalls, on something round, next to a great many ducks.' }); apart(W); return {};
  },
  ready(W) { W.cam.pitch = .02; W.crowd.group.userData.noMirror = true; W.R.collectMirror(); W.trials = [trial(W)].filter(Boolean);
    // the ways between the stalls: down the lane, out at both its ends, behind the stalls to the bumper hall and the crooked house, over to the coaster, and round the organ to the wheel
    W.paths = new Way(W, [[[0, 47], [0, 38.3], [0, 26], [0, 8], [0, -5], [0, -26]], [[0, 38.3], [-10, 38.4], [-14.4, 36], [-14.4, 26.5], [-14.4, 8], [-14, -4.6], [0, -5]], Object.assign([[-14.4, 31], [-20, 31], [-23.2, 31], [-23.2, 35.6], [-25.7, 35.6], [-25.7, 31], [-25.7, 26.4], [-28.1, 26.4], [-28.1, 31], [-28.1, 35.6], [-30.7, 35.6], [-30.7, 31], [-30.8, 27.6]], { tight: 1 }), [[0, -5], [9, -8], [22, -11.8]], [[22, -11.8], [36, -9.5]], [[0, -5], [-8, -10], [-13, -15.4]], [[0, -24], [8, -28], [9.4, -36], [6, -46], [-3.4, -51.8]]]); }, via: (W, it) => W.paths.to(W.me, it),
  hello(W) { if (W.got() === 0) W.ui.say('<b>The great organ has gone quiet.</b> Five of its golden pipes are missing, and the rides are falling asleep. One of them is standing in the hoopla stall, just ahead.', 8); if (!W.done) W.after(W.got() ? 1 : 6, () => { W.ping = max(W.ping, 9); }); },
  forget() { forgetStory(); forgetGames(); forgetGhosts(); }, spot, things: W => [...ghostRows(W), ...gameRows(W), ...rows(W)], menu: menuRows,
  update(W, dt) { const { t, R } = W; turn(W, dt); moveGround(W, dt); moveFolk(W, dt); W.sparks.update(dt); moveGames(W, dt); moveStory(W, dt); moveGhosts(W, dt); W.turf.update(R.camera, W.me); if (!W.two) { W.forest.update(R.camera.position); farFolk(W, R.camera); } seconds(W, dt); void t; },
  use(W) { if (W.mover === W.feet) useHand(W); },
  sounds(W) {
    const S = W.sound; S.scene({ room: 'open', key: 7, packs: ['toys', 'motor'], music: 2 }); S.loop('talk', 'crowd', { x: 0, z: 14, k: .55, near: 16 }); S.loop('talk2', 'crowd', { x: 4, z: -18, k: .45, near: 12 }); S.loop('fire', 'fire', { x: P.FIRE[0], z: P.FIRE[1], k: .9, near: 2.6 }); S.loop('river', 'stream', { x: 51, z: 0, k: .35, near: 12 }); S.loop('night', 'insects', { k: .22 });
    S.loop('coaster', 'viaduct', { x: 26, z: -12, k: .9, near: 9 }); S.rate('coaster', 0); S.loop('hall', 'motor', { x: P.HALL.x, z: P.HALL.z, k: .28, near: 7 }); S.loop('wheel', 'hum', { x: P.WHEEL.x, z: P.WHEEL.z, k: .3, near: 5 }); S.loop('rush', 'rush', { k: .8 }); S.rate('rush', 0); S.loop('gcar', 'rails', { k: .55 }); S.rate('gcar', 0); S.loop('gdrip', 'drips', { k: .9 }); S.rate('gdrip', 0); S.loop('gfire', 'fire', { k: .4 }); S.rate('gfire', 0); W.organTune = () => S.song(ORGANTUNE(W, { x: P.ORGAN[0], z: P.ORGAN[1] + 3 })); W.organTune();
  },
  close(W) { W.R.bulbMat = null; }
};
// flames of the bonfire, in one draw
function flames(W) {
  const R = W.R, [x, z] = P.FIRE, y = P.height(x, z), L = [[x, y + .05, z, 1.35], [x + .3, y, z + .2, .9], [x - .32, y, z - .15, 1.0], [x + .05, y, z + .35, .7]], g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(L.flat()), 4)); g.instanceCount = L.length; W.C.light({ x, y, z, ry: 0 }, 0, 1.3, 0, [1, .44, .14], 26, .8);
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: R.U.uTime, uGain: R.U.uGain }, vertexShader: 'in vec4 aF; uniform float uTime; out vec2 vQ; flat out float vS; void main(){ vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vS=fract(sin(dot(aF.xz,vec2(12.9,78.2)))*437.5)*9.; vQ=position.xy; vec3 p=aF.xyz+r*position.x*aF.w*.62+vec3(0.,position.y*aF.w*1.9,0.); p.x+=.10*aF.w*position.y*sin(uTime*5.+vS); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'precision highp float; in vec2 vQ; flat in float vS; uniform float uTime,uGain; out vec4 o; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } void main(){ float y=vQ.y; float t=uTime*2.4+vS; float x=vQ.x+(n(vec2(vQ.x*2.+vS,y*2.6-t))-.5)*.75*y; float w=.62*pow(1.-y,.62)*(.35+.65*smoothstep(0.,.22,y)); float d=abs(x)/max(w,.01); float a=smoothstep(1.,.25,d)*smoothstep(1.,.55,y+.45*n(vec2(x*3.,y*3.-t*1.4))); vec3 c=mix(vec3(1.,.20,.03),vec3(1.,.74,.26),smoothstep(.75,.0,d+y*.6)); o=vec4(c*a*2.4*uGain,1.); }' }); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 17; R.fx.add(q);
}
void PI; void max; void abs; void hypot;
