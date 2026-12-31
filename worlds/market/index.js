// Night market: rain, neon and noodles on one short street. It is built twice from the same plan (layout.js), once drawn in code (drawn.js)
// and once modelled in Blender (modelled.js), and the menu swaps one for the other where you stand. A passage by the noodle bar leads to a canal landing
// (landing.js) with things to touch (toys.js), and you can work a shift behind the counter (bar.js).
import { COMMON } from '../../engine/gfx/glsl.js';
import { THREE, wrap } from '../../engine/world.js';
import { Geo } from '../../engine/gfx/geo.js';
import { makeLighting, useLighting } from '../../engine/gfx/lightgrid.js';
import { rainMap, rain, steam, Sparks } from '../../engine/gfx/weather.js';
import { Quest, bodies } from '../../engine/play/life.js';
import { mood } from '../../engine/audio/score.js';
import { NEON } from './song.js';
import { L as STREET } from './layout.js';
import { more, moreStep, moreSpots, lit } from './more.js';
import { drawn, umbrella } from './drawn.js';
import { modelled, fetchModels } from './modelled.js';
import { widen, solid, landing, moveLanding, cull, HOLE, XS, XE, XW } from './landing.js';
import { setBar, startShift, barRow, forgetBar, CLEAR } from './bar.js';
import { toys, moveToys, forgetToys } from './toys.js';
import './noise.js';
import { Quarter } from './canal/index.js';
import { forgetCanal } from './canal/story.js';
import { round, canalRows, canalSpots, rides } from './canal/play.js';
import { Along, along } from '../../engine/play/along.js';
import { hide } from '../../engine/play/cat.js';
import { show, onward } from '../../engine/play/show.js';
// the street's plan, with a way through to the canal and room on the counter for the pots that are really used
const L = { ...widen(STREET), hole: HOLE, bar: CLEAR };
const { sin, cos, atan2, hypot, max, min, abs, PI, exp } = Math, SAVE = 'pw:market:lit', NIGHT = 0x05070c;
const saved = v => { try { return v === undefined ? localStorage.getItem(SAVE) : v === null ? localStorage.removeItem(SAVE) : localStorage.setItem(SAVE, v); } catch { } };
const blender = app => app.set?.market === 'blender';

// what there is to do once the sign is lit: a shift behind the counter, until one has been worked
const helped = () => { let b = null; try { b = JSON.parse(localStorage.getItem('pw:market:shift') || 'null'); } catch { /* as if none had been */ } return b?.best ? 'The big sign is lit' : 'The cook could use a hand at the noodle bar'; };

export const world = {
  schemes: ['walk', 'work', 'punt'], people: 62, bounds: [-29.6, -16, 6, 15.4], ground: () => 'stone', start: [L.start[0], L.start[1], PI], env: [0, 2.2, -1],
  surfaces: ['plaster', 'brick', 'panel', 'wood', 'fabric', 'concrete', 'shutter', 'plastic', 'tile', 'rubber', 'card', 'rust'],
  hero: { body: 'coat', legs: 'pants', shoe: 'boot', hair: 'short', bag: 'satchel', scarf: 'long', glow: [.35, 1, .85], accent: [.85, .22, .12] },
  walk: { walk: 1.7, run: 3.6, sprint: 5.2 }, camera: { walk: { dist: 4.6, up: 1.45, side: .22, fov: 50, low: -.12, high: .62, rest: .13 } },
  look: () => ({ light: 'grid', wet: 1, pool: true, clear: NIGHT, far: 90, wind: [.3, .1, .2, 0], env: { clear: NIGHT, box: [[-6, -.02, -16.6], [6, 10, 17]] }, haze: { density: [.010, .010, .55, .8], color: [.0036, .0062, .0110], lamps: .40, noise: 1, reach: 46, sky: 1, beyond: [.050, .040, .085], beyondLow: [.10, .035, .05] } }),
  // the Blender version has files to fetch before it can be built
  async fetch(app, on) { return blender(app) ? fetchModels('worlds/market/assets/', on) : null; },
  // two can play: the second one walks, talks and finds. The noodle bar and the machine have one place each, and that is player one's
  two: 'walk', mine: ['seat', 'along'], only: /noodle bar|Bowl Tower|free stool|Take the boat/, guest: { top: [.86, .30, .10], scarf: 'long', accent: [.10, .52, .58], trim: [.95, .75, .30] },
  join(W) { W.seat = null; rides(W, Along, along); W.ui.say('<b>Welcome to the night market.</b> The green glow is worth following.', 5); },
  leave(W) { if (W.me.hold === 'umb') W.umb(0, 1); },
  second(W) { take(W); }, see(W) { cull(W); shown(W); },
  // two skies (engine/gfx/skies.js): the rain it came with, or a clear night with the moon over the gate
  skies: {
    rain: { name: 'Rain', help: 'It has rained here for as long as anybody can remember.', set: { rain: 1, clear: 0 } },
    clear: { name: 'Clear night', help: 'The rain has stopped. The street is still wet, and there is a moon.', set: { rain: 0, clear: 1 }, look: { wet: .5, haze: { density: [.0042, .0048, .55, .5], color: [.0040, .0062, .0125], lamps: .26, noise: .5, beyond: [.010, .015, .040], beyondLow: [.030, .022, .050] }, grade: { exposure: 1.18, contrast: .40, lo: [-.004, .001, .014] } } }
  },
  weather(W, v) { W.wetK = v.rain; W.heavens ||= night(W); W.heavens.material.uniforms.uK.value = v.clear; W.heavens.visible = v.clear > .01; W.sound.rate('rain', v.rain); W.rainOn?.(); },
  *build(W) {
    W.canal = new Quarter(W); /* the water behind the city. It is built later, when somebody comes near it */
    const R = W.R, S = W.space, files = W.files; W.drawn = !files; yield 'Hanging the lamps'; const li = makeLighting(lit(L)); for (const f of li.build()) { void f; yield; } W.light = useLighting(R, li); solid(W);
    for (const s of L.solids) { const [x0, y0, z0, x1, y1, z1] = s.b, b = S.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, { y0, y1 }); if (!s.walk) b.off = true; else if (y1 < 1.2 && !s.nl) S.deck((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y1, { kind: y1 > .93 ? 'metal' : 'wood' }); }
    const g = files ? modelled(W, L, li, files) : drawn(W, L, li); let r; yield files ? 'Setting out the Blender models' : 'Drawing the stalls and signs'; while (!(r = g.next()).done) yield; const M = W.M = r.value; W.files = null; W.out = []; M.root.traverse(o => { if (o.isMesh && ![M.koi, M.train, M.fin, ...M.cells].includes(o)) W.out.push(o); }); W.cells = M.cells;
    /* the paper lanterns at the corners of the stalls hang just as high as the camera flies: it keeps an arm's length from each, or one of them would fill the picture */ for (const s of L.stalls) for (const e of [-1, 1]) S.post(s.x + s.face * (s.d / 2 + .58), s.z + e * (s.w / 2 - .12), .42, { y0: 1.86, y1: 2.75, cam: true }); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, k = L.kiosk; S.post(k.x + cos(a) * (k.r + .56), k.z - sin(a) * (k.r + .56), .36, { y0: 1.86, y1: 2.6, cam: true }); }
    yield 'Opening the way to the canal'; for (const _ of landing(W, L, li, M)) { void _; yield; }
    yield 'Letting the rain in'; { const lid = new THREE.Mesh(new THREE.PlaneGeometry(XS - XE, 34).rotateX(-PI / 2).translate((XS + XE) / 2, 4.5, 0), W.mat({})); W.root.add(lid); lid.updateMatrixWorld(); rainMap(R, W.root, [XW - 2.8, -17.5, 37, 35], 4.55, [740, 700]); W.root.remove(lid); lid.geometry.dispose(); } R.rain = rain(R, { x0: XW - .2, x1: 6.4, y: -1 }); W.rainOn = () => { const f = R.rain, k = W.wetK ?? 1; f.visible = f.splash.visible = k > .01; f.splash.geometry.instanceCount = Math.round(420 * k); }; const n0 = L.stalls[0]; steam(R, [...[-4.36, -3.70, -2.69].map(z => [n0.x + .99, 1.2, z, .75]), [L.cart.x, 1.15, L.cart.z, .75], [L.kiosk.x, 1.25, L.kiosk.z, .55], [-1.9, .02, 6.9, 1.2], [3.1, .02, -6.6, 1.3], [-5.3, .4, -.05, 1]]); R.mirror({ y: 0, hide: [M.ground], clear: NIGHT, when: () => { cull(W); W.canal.wave(); return true; } }); W.sparks = new Sparks(R, { count: 90, size: .05 });
    yield 'Opening the stalls'; people(W, M); setBar(W); W.out.push(W.M.root.children.at(-1)); toys(W); yield; yield* more(W); const q = W.street = W.quest = new Quest(W, { items: L.cells.map(([x, z], i) => ({ x, z, y: 0, up: .8, where: WHERE[i] })), words: 'Find the five green lamp cells', after: saved() ? helped() : 'Take the cells to the noodle cook', take: it => { M.cells[it.i].visible = false; W.sparks.burst(it.x, .4, it.z, 26, 1); W.sound.play('take'); W.input.rumble(.35, .6, 130); const n = q.left(); W.ui.say(n ? `<b>A lamp cell</b> ${it.where}. ${n === 1 ? 'One more to find' : n + ' more to find'}.` : '<b>That\'s all five.</b> Take them to the cook at Low Tide.'); W.goal(); } });
    q.items.forEach((it, i) => { M.cells[i].visible = !it.got; }); W.lit = !!saved(); W.fin = W.lit ? 1 : 0; W.light(W.fin); spots(W); moreSpots(W, () => !W.seat && W.mover === W.feet); canalSpots(W); W.trials = [round(W)];
    // the cat of this place: where it hides, where it waits for you once it knows you, and a hint for the list
    hide(W, 'market', [{ x: -5.2, y: .5, z: -14.4, ry: .5, pose: 'sit', tight: true }], { meet: [1.6, 8.2, .3], hint: 'It knows every stall by smell. Try behind the umbrellas, where the bins are.' }); apart(W); return {};
  },
  ready(W) { bodies(W, W.cast.map(a => a.p)); },
  hello(W) { if (!W.lit && !W.quest.done) W.ui.say('<b>The big sign is dark.</b> Its five lamp cells rolled off down the street. They glow green.', 7); },
  forget() { saved(null); forgetBar(); forgetToys(); forgetCanal(); }, things: W => [barRow(W), ...canalRows(W), { name: 'Bowl Tower', help: 'The arcade machine on the canal landing. One button, one tower, and it sways.', state: W.arcade.best ? `Best ${W.arcade.best}` : '', go: W => { W.umb(0, 1); W.seat = null; W.me.busy = false; if (W.mover !== W.feet) W.board(W.feet, true); W.board(W.arcade, true); } }, { name: 'Down to the canal', help: 'Through the passage between the noodle bar and the parts stall.', state: '', go: W => { if (W.mover !== W.feet) W.board(W.feet, true); W.seat = null; W.me.busy = false; W.off(-4.4, 1.25, -PI / 2); W.cam.snap(W.me); } }],
  via: (W, it) => W.canal.via(it), use: W => W.canal.pressed(), bell: W => W.canal.bell(),
  spot: W => W.canal.back ? W.canal.story.next() : !W.lit ? { x: L.cook[0], z: L.cook[1], y: 0, up: 1.9 } : W.bar.best ? null : { x: -2.55, z: -.30, y: 0, up: 1.9 },
  menu: W => [{ name: W.drawn ? 'See it built in Blender' : 'See it drawn in code', go: () => { W.app.set.market = W.drawn ? 'blender' : 'code'; W.app.saved(); W.app.reopen(); }, help: W.drawn ? 'This street is drawn by code alone. The other one was modelled, lit and animated in Blender from the same plan: a 7 MB download.' : 'This street was modelled in Blender. The other one is drawn by code alone, with no model or picture files.' }],
  update(W, dt) {
    const t = W.t, me = W.me, M = W.M; if (W.mover === W.feet && !W.seat && !(W.party > 0)) W.quest.lead(dt); W.bar.draw(dt); W.arcade.draw(); W.canal.update(dt); cull(W); moveLanding(W, dt); moveToys(W, dt); take(W); for (const it of W.street.items) { const o = M.cells[it.i]; if (it.got) continue; o.position.set(it.x, .10 + .04 * sin(t * 2 + it.i), it.z); o.rotation.y = t * .8 + it.i; }
    if (W.lit && W.fin < 1) { W.fin = min(1, W.fin + dt / 2.6); if ((W.ft = (W.ft || 0) + dt) > .09 || W.fin === 1) { W.ft = 0; W.light(W.fin); } } W.party = max(0, (W.party || 0) - dt);
    const koi = M.koi; if (W.fin > 0) { koi.material.uniforms.uOn.value = W.fin; const a = t * .22; koi.position.set(sin(a) * 2.6, 4.75 + .35 * sin(t * .5), -3.2 + cos(a) * 5.6); koi.rotation.set(.06 * sin(t * .5), atan2(cos(a) * 2.6, -sin(a) * 5.6), -.18); }
    const T = (t + 14) % 26, run = T < 7.5; M.train.position.x = -48 + T * 15; W.passing = run; if (run !== W.running) { W.running = run; if (run) W.sound.loop('train', 'engine', { x: 0, z: -18, k: .5, near: 9 }); else W.sound.drop('train'); }
    shown(W); folk(W, dt); moreStep(W); W.sparks.update(dt);
    if (W.seat && (W.input.steering || W.input.pressed('jump'))) { me.busy = false; me.act = ''; W.seat = null; W.off(W.stool[0] + 1, W.stool[1]); }
  },
  sounds(W) { const S = W.sound; S.scene({ room: 'street', key: 0, wet: 1, packs: ['kitchen'], air: -7 }); S.loop('canal', 'canal', { x: -20, z: 0, k: .8, near: 6 }); S.loop('shrine', 'fire', { x: -28.8, z: -10, k: .25, near: 1.6 }); S.loop('rain', 'rain', { k: .9 }); S.loop('talk', 'crowd', { x: 0, z: -2, k: .55, near: 7 }); S.loop('pan', 'grill', { x: -4, z: -3, k: 1, near: 1.8 }); S.loop('fire', 'fire', { x: L.cart.x, z: L.cart.z, k: .6, near: 1.4 }); S.loop('sign', 'hum', { x: -4.6, z: 5.6, k: .5, near: 1.6 }); { const lively = mood(W, 5); W.airs = () => S.song(NEON(() => W.cook ? .85 : lively())); W.airs(); } },
  close(W) { W.sound.drop('train'); W.R.rain = null; NEAR.length = POOL.length = 0; W.canal.close(); }
};
const WHERE = ['by the rain barrel', 'behind the skewer cart', 'against the wall by the noodle stall', 'under the pipes past the fish tanks', 'at the far end, near the gate'];

// One material on single shapes and on copies of a shape would be set up afresh twice in every frame: the copies get a twin of it (Renderer.twin)
function apart(W) { const first = new Map(); W.R.scene.traverse(o => { if (!o.isMesh || !o.material?.isShaderMaterial) return; const k = o.isInstancedMesh ? 2 : 1, m = o.material; if (!first.has(m)) first.set(m, k); else if (first.get(m) !== k && m.userData.twin !== m) { o.material = W.R.twin(m); W.R.fresh.push(o); } }); }

// what a pair of eyes can see of the things that move, and a lamp cell underfoot
function shown(W) { const [st, la] = W.see, M = W.M; for (const it of W.street.items) M.cells[it.i].visible = st && !it.got; M.koi.visible = st && W.fin > 0; M.fin.visible = st; M.train.visible = W.passing && (st || la); }
function take(W) { const me = W.me; for (const it of W.street.items) if (!it.got && hypot(it.x - me.x, it.z - me.z) < .85 && me.y < 1) W.street.take(it); }

// stars and a moon, seen up between the houses, in puddles and on the canal. It lies behind everything else
function night(W) {
  const g = new THREE.SphereGeometry(78, 48, 24), m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uK: { value: 0 }, uTime: W.R.U.uTime, uGain: W.R.U.uGain, uM: { value: new THREE.Vector3(-.17, .50, -.85).normalize() } }, vertexShader: 'out vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cameraPosition.x,0.,cameraPosition.z),1.); }',
    fragmentShader: COMMON + /* glsl */`in vec3 vD; uniform float uK,uGain; uniform vec3 uM; out vec4 o; void main(){ vec3 d=normalize(vD); if(d.y<0.) discard; vec3 c=vec3(.006,.012,.034)*(1.-d.y*.5)+vec3(.030,.030,.060)*exp(-d.y*5.); vec3 a=abs(d); vec2 q=(a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*70.; vec2 i=floor(q),r=h22(i+(a.x>a.z?31.:0.)); float l=length(fract(q)-.15-.7*r); c+=pow(h21(i+7.),12.)*smoothstep(.15,0.,l)*1.6*(.7+.3*sin(uTime*(2.+5.*r.x)+r.y*40.));
      float ang=acos(clamp(dot(d,uM),-1.,1.)),R=.052; c+=vec3(.16,.22,.36)*(.55*exp(-ang*9.)+.35*exp(-ang*3.)); if(ang<R*1.1){ vec3 t=normalize(cross(uM,vec3(0.,1.,0.))),b=cross(t,uM); vec2 p=vec2(dot(d,t),dot(d,b))/R; float s=length(p),mar=fbm(p*2.3+4.)*.5+fbm(p*6.+9.)*.25; c=mix(c,vec3(2.6,2.75,2.9)*(.45+.85*mar)*(1.-.35*s*s),smoothstep(1.,.94,s)); } o=vec4(c*smoothstep(.02,.24,d.y)*uK*uGain,0.); }` });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 60; q.visible = false; q.userData.noRain = true; W.root.add(q); return q;
}

// ---- the people. The crowd keeps where everyone is and what they do; in the Blender version its own bodies stay hidden and the Blender ones follow
function people(W, M) {
  const C = W.crowd, KIT = { cook: { body: 'shirt', apron: true, hat: 'band', accent: [.12, .13, .16] }, v1: { body: 'coat', hat: 'goggles', apron: true }, v2: { body: 'coat', hair: 'bun', scarf: 'short' }, v3: { body: 'shirt', hat: 'cap', apron: true }, v4: { body: 'coat', hat: 'band', apron: true }, v5: { body: 'coat', hair: 'long', scarf: 'short' }, v6: { body: 'shirt', hat: 'cap', apron: true }, c1: { body: 'hoodie' }, c2: { body: 'coat', hat: 'cap' }, c3: { body: 'coat', hair: 'long' }, c4: { body: 'coat', hair: 'bob', bag: 'tote' }, c5: { body: 'coat' }, c6: { body: 'coat', hair: 'bob', scarf: 'short' }, w1: { body: 'parka' }, w2: { body: 'coat', hat: 'cap', bag: 'backpack' } };
  if (W.drawn) for (const n of L.npcs) if (n.umb) { const g = new Geo(3); umbrella(g, .62, n.umb, { glow: .30, len: .92 }); C.thing('umb-' + n.id, g.geometry(), W.mat({ bump: .3, side: THREE.DoubleSide }), 2); }
  W.cast = L.npcs.map((n, i) => { const at = n.path ? n.path[0] : [n.x, n.z], p = C.person({ body: 'coat', legs: 'pants', shoe: 'boot', hair: 'short', ...KIT[n.id], top: n.top, pants: n.pants, hairc: n.hair, accent: KIT[n.id]?.accent || n.pants.map(v => v * 1.6 + .05), at: { x: at[0], z: at[1], ry: n.ry || 0 } }); p.act = n.path ? '' : n.act === 'idle' ? '' : n.act; p.phase = i * 1.7; if (n.act === 'sit') p.seat = .64; if (n.umb) { p.hold = 'umb'; if (W.drawn) p.items.push({ thing: 'umb-' + n.id, bone: 'handL', at: [0, -.25, .60], turn: [1.87, 0, 0] }); } return { n, p, seg: 1, i }; });
  if (!W.drawn) { const add = o => { o.traverse(q => { q.userData.noRain = true; }); W.root.add(o); }; W.hero = {}; const h = W.rigs = { me: M.people.hero({ hair: [.10, .055, .06] }), cast: W.cast.map(a => M.people.npc(a.n)) }; add(h.me.obj); h.cast.forEach(r => add(r.obj)); W.cast.forEach(a => { a.p.ghost = a.p.rigged = true; }); }
}
const NEAR = [], POOL = [];
function folk(W, dt) {
  const me = W.me, t = W.t, S = W.space, A = W.R.U.uActors.value; me.ghost = !W.drawn || !!me.unseen; const list = NEAR; let used = 0; const near = (d, p) => { const q = POOL[used] ||= [0, null]; used++; q[0] = d; q[1] = p; list.push(q); }; list.length = 0;
  for (const a of W.cast) {
    const { n, p } = a, me = W.nearest(p.x, p.z), d = hypot(me.x - p.x, me.z - p.z); if (n.path) { const q = n.path[a.seg], dx = q[0] - p.x, dz = q[1] - p.z; if (hypot(dx, dz) < .25) a.seg = (a.seg + 1) % n.path.length; const near = hypot(me.x - p.x - sin(p.ry) * .5, me.z - p.z - cos(p.ry) * .5) < .75; p.speed += ((near || W.party > 0 ? 0 : n.speed) - p.speed) * (1 - exp(-5 * dt)); p.ry = wrap(p.ry + wrap(atan2(dx, dz) - p.ry) * (1 - exp(-3.5 * dt))); p.x += sin(p.ry) * p.speed * dt; p.z += cos(p.ry) * p.speed * dt; p.self = true; S.push(p, .26); p.self = false; p.phase += dt * (1.5 + p.speed * 2.15) * min(1, p.speed * 1.6); }
    const to = wrap(atan2(me.x - p.x, me.z - p.z) - p.ry), look = d < 2.6 && !n.path && abs(to) < 1.5 ? max(-1.1, min(1.1, to)) : 0; p.look += (look - p.look) * (1 - exp(-4 * dt)); p.happy = W.party > 0 && !n.umb && n.act !== 'sit' ? min(1, W.party) : 0; if (n.act !== 'sit' && d < 12 && p.visible) near(d, p);
  } for (const p of [...W.shore, ...W.bar.people.map(g => g.p)]) { const d = hypot(me.x - p.x, me.z - p.z); if (p.visible && d < 12 && p.act !== 'sit' && p.act !== 'bench') near(d, p); }
  for (const o of W.everyone) if (o !== me && o.y < .3) near(0, o); me.lookx = (me.lookx || 0) + ((W.party > 0 ? .5 : 0) - (me.lookx || 0)) * (1 - exp(-4 * dt)); list.sort((a, b) => a[0] - b[0]); A[0].set(me.x, me.y, me.z, me.y < .3 ? 1 : 0); for (let i = 1; i < 10; i++) { const q = list[i - 1]; if (q) A[i].set(q[1].x, 0, q[1].z, 1); else A[i].set(0, -99, 0, 0); }
  if (W.rigs) { const show = (r, p, n) => { r.obj.visible = p.visible && !p.unseen; r.obj.position.set(p.x, p.y, p.z); r.obj.rotation.set(p.rx, p.ry, p.rz); r.update({ t: t + p.id * 3.3, id: p.id, speed: p.speed, phase: p.phase, turn: p.turn, turnRate: (p.turn || 0) * 9, look: p.look, lookx: p.lookx, act: p.speed > .1 ? '' : n ? p.rest ? 'look' : n.act : p.act === 'bench' ? 'sit' : p.act === 'work' ? 'work' : '', umb: p.hold === 'umb', happy: p.happy }, dt); }; show(W.rigs.me, me); W.cast.forEach((a, i) => show(W.rigs.cast[i], a.p, a.n)); }
}

// ---- who has something to say, and what they give you
function spots(W) {
  const S = W.spots, say = (who, l) => { let i = -1; return () => { i = (i + 1) % l.length; W.ui.say(`<b>${who}:</b> "${l[i]}"`, 6); W.sound.play('ui'); }; }, by = id => W.cast.find(a => a.n.id === id).p, free = () => !W.seat && W.mover === W.feet;
  const wait = say('Cook', ['My sign\'s dead. Five lamp cells rolled off down the street. They glow green, you can\'t miss them.', 'Look low. They roll until something stops them.', 'No sign, no customers. Well, two customers.']), done = say('Cook', ['Could use a hand back here. Step in at the end of the counter.', 'Best that sign has looked in years.', 'Sit, sit. The bowl by the end stool is yours.']);
  S.add({ x: L.cook[0], z: L.cook[1], y: 0, r: 1.7, label: () => W.street.done && !W.lit ? 'Hand over the cells' : 'Talk to the cook', when: free, use: () => { if (W.lit) return done(); if (!W.street.done) return wait(); W.lit = true; saved('1'); W.party = 6; W.street.o.after = helped(); W.sound.play('done'); W.sound.play('light'); W.input.rumble(.5, .8, 300); W.sparks.burst(-3.6, 1.4, -3, 40, 1.3); W.goal(); show(W, { eye: [2.4, 1.9, .2], at: [-3.6, 3.9, -3], fov: 52, s: 5.5 }); W.ui.say('<b>Cook:</b> "There she goes! Stay, the first bowl\'s on me."', 7); onward(W, 'A shift behind the counter, and an arcade machine down by the canal.', 16); } });
  W.stool = [-2.62, -3.0]; S.add({ x: -2.3, z: -3.75, y: 0, r: .8, label: 'Take the free stool', when: () => free() && W.lit, use: () => { const m = W.me; W.feet.vx = W.feet.vz = 0; m.x = W.stool[0]; m.z = W.stool[1]; m.y = 0; m.ry = -1.5; m.busy = true; m.act = W.drawn ? 'sit' : 'bench'; m.seat = .64; W.seat = true; W.sound.play('ui'); W.ui.say('<b>Hot broth, cold rain.</b> Move to get up.', 5); } });
  const V = { v1: ['Every part here worked once.', 'That arm on the counter? It waves when it likes you.'], v3: ['The green ones hum if you hold them up to your ear.', 'Fresh this morning. Which morning, I don\'t ask.'], v4: ['Don\'t tap the glass. The blue one taps back.', 'They only sleep when the train goes by.'], v5: ['They grow in the gutter light. It suits them.', 'Take one home and it leans toward the nearest sign.'], v6: ['Nine lanterns, one kettle. That\'s the whole secret.', 'Careful, it stays hot for an hour.'] }, WHO = { v1: 'Parts dealer', v3: 'Fruit seller', v4: 'Fish keeper', v5: 'Flower seller', v6: 'Tea maker' };
  for (const id in V) { const p = by(id), f = say(WHO[id], V[id]), side = Math.sign(p.x) || 1, q = id === 'v6' ? { x: .5, z: -6.35 } : { x: p.x - side * 1.95, z: p.z }; S.add({ ...q, y: 0, r: id === 'v6' ? 1.2 : 1.35, label: 'Talk to the ' + WHO[id].toLowerCase(), when: free, use: f }); }
  // the way in behind the counter, and the button while you are there
  S.add({ x: -2.55, z: -.30, y: 0, r: 1.0, when: free, label: 'Work a shift at the noodle bar', use: () => startShift(W) }); S.add({ get x() { return W.me.x; }, get z() { return W.me.z; }, get y() { return W.me.y; }, r: 3, when: () => W.mover.todo && !!W.mover.todo(), label: () => W.mover.todo()?.label || '', use: () => { } });
  const u = by('v2'); S.add({ x: u.x + 1.95, z: u.z, y: 0, r: 1.35, when: free, label: () => !W.drawn ? 'Talk to the umbrella seller' : W.me.hold === 'umb' ? 'Give the umbrella back' : 'Borrow an umbrella', use: () => { const m = W.me; W.sound.play('ok'); if (!W.drawn) return W.ui.say('<b>Umbrella seller:</b> "Rain gear for a street where it never stops. Best trade there is."', 5); if (m.hold === 'umb') { W.umb(0, 1); return W.ui.say('<b>Umbrella seller:</b> "Dry already? Lucky you."', 4); } m.hold = 'umb'; m.items.push({ thing: 'umb-w1', umb: 1, bone: 'handL', at: [0, -.25, .60], turn: [1.87, 0, 0] }); W.ui.say('<b>Umbrella seller:</b> "Bring it back when the rain stops." It never does.', 5); } });
}
