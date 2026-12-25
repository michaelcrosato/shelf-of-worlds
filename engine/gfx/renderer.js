// The renderer every world runs on. One frame: shadows, a mirror image where there is water, the scene in high range,
// corner shading, haze with light shafts, glow, and the final grade. A world only fills in a "look" and adds its meshes.
//
//   const R = new Renderer(canvas); R.resize(w, h, dpr);
//   R.begin(look); R.add(mesh, { cast: true }); yield* R.finish(world); ... each frame: R.render(dt)
import * as THREE from 'three';
import { COMMON, GRID, SUN, SURF_VERT, SURF_FRAG, DEPTH_FRAG } from './glsl.js';
import { skyDome } from './sky.js';

export const QUALITY = {
  low:    { name: 'Low',    cap: .75e6, samples: 0, shadow: [1024, 1024, 512],  soft4: true,  ao: false, mirror: .35, haze: 8,  aniso: 2, tex: 256, clouds: 1024, grass: .18, lod: .55, people: .5,  strips: 8, cell: 40 },
  medium: { name: 'Medium', cap: 1.25e6, samples: 2, shadow: [2048, 2048, 1024], soft4: true,  ao: false, mirror: .5, haze: 12, aniso: 4, tex: 512, clouds: 1536, grass: .42, lod: .8,  people: .75, strips: 12, cell: 34 },
  high:   { name: 'High',   cap: 2.6e6, samples: 4, shadow: [2048, 2048, 1024], soft4: false, ao: true,  mirror: .5, haze: 16, aniso: 8, tex: 512, clouds: 2048, grass: 1,   lod: 1,   people: 1,   strips: 16 },
  ultra:  { name: 'Ultra',  cap: 8.3e6, samples: 4, shadow: [4096, 4096, 2048], soft4: false, ao: true,  mirror: .75, haze: 20, aniso: 8, tex: 1024, clouds: 3072, grass: 1.6, lod: 1.5, people: 1,  strips: 24 }
};
const V4 = (a = [0, 0, 0, 0]) => new THREE.Vector4(...a), V3 = (a = [0, 0, 0]) => new THREE.Vector3(...a), HF = THREE.HalfFloatType;
const PICK = (o, k) => Object.fromEntries(k.map(n => [n, o[n]]));
const GRID_U = ['uVolR', 'uVolG', 'uVolB', 'uVolC', 'uVolOrg', 'uVolInv', 'uWet', 'uRainH', 'uRainB'], SUN_U = ['uSunDir', 'uSunCol', 'uSkyUp', 'uSkySide', 'uSkyBack', 'uFill', 'uShM0', 'uShM1', 'uShM2', 'uSh0', 'uSh1', 'uSh2', 'uShK', 'uVis', 'uBounce', 'uGround', 'uMap', 'uCloudSh'];

export class Renderer {
  constructor(canvas, o = {}) {
    this.canvas = canvas; this.quality = { ...QUALITY[o.quality || 'high'] }; this.time = 0; this.scale = 1; this.owned = new Set(); this.shared = new Set(); this.lite = false;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, context: o.context, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false; r.shadowMap.enabled = false; this.maxSamples = o.samples ?? r.capabilities.maxSamples;
    // some phones smooth ordinary pictures but not the wide-range ones used here: ask for no more than both kinds of buffer allow
    try { const g = r.getContext(); for (const f of [g.RGBA16F, g.DEPTH_COMPONENT24]) { const n = g.getInternalformatParameter(g.RENDERBUFFER, f, g.SAMPLES); if (n) this.maxSamples = Math.min(this.maxSamples, Math.max(0, ...n)); } g.getError(); } catch { /* keep what the card said */ }
    this.camera = new THREE.PerspectiveCamera(52, 1, .12, 900); this.camera.layers.enable(1); this.mirrorCam = new THREE.PerspectiveCamera(); this.mirrorCam.matrixAutoUpdate = true;
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.fsMesh = new THREE.Mesh(tri, null); this.fsMesh.frustumCulled = false; this.fsScene = new THREE.Scene(); this.fsScene.add(this.fsMesh); this.fsCam = new THREE.Camera();
    const px = (a, f = THREE.RGBAFormat) => { const t = new THREE.DataTexture(new Uint8Array(a), 1, 1, f); t.needsUpdate = true; return t; }; this.blank = px([0, 0, 0, 255]); this.black = px([0, 0, 0, 0]); this.white = px([255, 255, 255, 255]);
    const vis = new THREE.Data3DTexture(new Uint8Array([128, 191, 128, 255]), 1, 1, 1); vis.needsUpdate = true; this.openVis = vis;
    const nolit = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); nolit.compareFunction = THREE.LessEqualCompare; const nrt = new THREE.WebGLRenderTarget(1, 1); nrt.depthTexture = nolit; this.noShadow = nrt; r.setRenderTarget(nrt); r.setClearColor(0, 1); r.clear();
    const v3d = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); v3d.needsUpdate = true; this.blank3 = v3d;
    const u = v => ({ value: v }), U = this.U = { uTime: u(0), uWind: u(V4([1, 0, .3, 0])), uRes: u(new THREE.Vector2(1, 1)), uGain: u(1), uSkyGain: u(1), uFin: u(0), uEnv: u(null), uEnvOn: u(0), uBoxA: u(V4()), uBoxB: u(V4()), uBoxC: u(V3()), uRefl: u(null), uActors: u(Array.from({ length: 10 }, () => V4([0, -99, 0, 0]))),
      uVolR: u(v3d), uVolG: u(v3d), uVolB: u(v3d), uVolC: u(v3d), uVolOrg: u(V3()), uVolInv: u(V3([1, 1, 1])), uWet: u(0), uRainH: u(this.black), uRainB: u(V4([-1, -1, 2, 2])),
      uSunDir: u(V3([0, 1, 0])), uSunCol: u(V3()), uSkyUp: u(V3()), uSkySide: u(V3()), uSkyBack: u(V3()), uFill: u(V3()), uShM0: u(new THREE.Matrix4()), uShM1: u(new THREE.Matrix4()), uShM2: u(new THREE.Matrix4()), uSh0: u(nolit), uSh1: u(nolit), uSh2: u(nolit), uShK: u(V4([1, 1, 1, .02])), uVis: u(vis), uBounce: u(this.black), uGround: u(this.black), uMap: u(V4([0, 0, 1, 1])), uCloudSh: u(V4()), uSnow: u(0) };
    this.skyU = { uZen: u(V3()), uHor: u(V3()), uGnd: u(V3()), uGlow: u(V3()), uDisk: u(V3()), uSkyK: u(V4([3, 6, 5, 9])), uStar: u(V4()), uAur: u(V4()), uClouds: u(this.blank), uCloudK: u(V4()) };
    this.fill = this.fsMaterial('precision highp float; uniform vec4 uV; out vec4 o; void main(){ o=uV; }', { uV: u(V4()) });
    this.makePost(); this.scene = new THREE.Scene(); this.fx = new THREE.Group(); this.dome = skyDome(this); this.begin({});
  }
  // ---- small helpers
  fsMaterial(fs, uniforms = {}) { const cu = /uTime|uWind/.test(fs) ? { uTime: this.U?.uTime, uWind: this.U?.uWind } : {}; return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: fs, uniforms: { ...cu, ...uniforms }, depthTest: false, depthWrite: false }); }
  pass(m, rt) { this.fsMesh.material = m; this.renderer.setRenderTarget(rt); this.renderer.render(this.fsScene, this.fsCam); }
  own(x) { this.owned.add(x); return x; } // freed when the next world opens
  // ---- worlds
  begin(look) { // clear the stage for a new world
    if (this.pair) this.share(null); this.free(); this.look = look; this.world = null; const U = this.U, s = this.scene; s.add(this.fx, this.dome); this.castStatic = new THREE.Scene(); this.castActors = new THREE.Scene(); this.actorPairs = []; this.env = null; this.finished = false;
    U.uWet.value = look.wet || 0; U.uGain.value = look.gain ?? 1; U.uFin.value = 0; U.uWind.value.set(...(look.wind || [1, 0, .25, 0])); U.uSnow.value = look.snow || 0; U.uCloudSh.value.set(...(look.cloudShade || [0, 0, 0, 0])); U.uFill.value.set(...(look.fill || [0, 0, 0])); U.uSunCol.value.set(...(look.sunCol || [0, 0, 0])); if (look.sky) U.uSunDir.value.set(...look.sky.sun).normalize(); U.uBoxA.value.set(0, 0, 0, 0);
    U.uVis.value = this.openVis; U.uBounce.value = this.black; U.uGround.value = this.black; U.uMap.value.set(0, 0, 1, 1); for (const k of ['uSh0', 'uSh1', 'uSh2']) U[k].value = this.noShadow.depthTexture; for (const k of ['uVolR', 'uVolG', 'uVolB', 'uVolC']) U[k].value = this.blank3; U.uEnvOn.value = 0; U.uEnv.value = this.blankCube ||= new THREE.CubeTexture([]); U.uRainH.value = this.black;
    this.dome.visible = !!look.sky; this.camera.far = look.far || 900; this.camera.near = look.near || .12; const h = look.haze || {}; this.setGrade(look.grade || {}); const z = this.mHaze.uniforms; z.uHz.value.set(...(h.density || [0, 0, .5, .4])); z.uHzCol.value.set(...(h.color || [0, 0, 0])); z.uHzSun.value.set(...(h.sun || [0, 0, 0, .6])); z.uHzR.value.set(h.reach || 120, h.sky ?? .0, h.lamps ?? 0, h.noise ?? 0); z.uHzOut.value.set(...(h.beyond || [0, 0, 0])); z.uHzUp.value.set(...(h.beyondLow || [0, 0, 0])); this.hazeDefs(h); if (!!look.crisp !== !!this.mOut.defines.CRISP) { if (look.crisp) this.mOut.defines.CRISP = 1; else delete this.mOut.defines.CRISP; this.mOut.needsUpdate = true; }
    // look.focus: [near, far, over, strength]: what is nearer than near, or further than far, goes soft like a photograph of small things. Needs grade.knee at 0
    if (!!look.focus !== !!this.mOut.defines.FOCUS) { if (look.focus) this.mOut.defines.FOCUS = 1; else delete this.mOut.defines.FOCUS; this.mOut.needsUpdate = true; } if (look.focus) this.mOut.uniforms.uFoc.value.set(...look.focus);
  }
  free() {
    if (this.scene) { this.fx.clear(); this.dome.parent?.remove(this.dome); this.fx.parent?.remove(this.fx); const kill = o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) m.dispose(); o.dispose?.(); }; this.scene.traverse(o => { if (o !== this.scene) kill(o); }); this.castStatic?.traverse(o => { for (const m of [].concat(o.material || [])) m?.dispose(); }); this.scene.clear(); }
    for (const x of this.owned) { x.depthTexture?.dispose(); x.dispose(); } this.owned.clear(); this.mats = new Map(); this.mirrorRT = null; this.sh = null;
  }
  // surface material. o: { rooms (windows with rooms behind them, rooms.js), facade (layer), fleet, folk, crowd, sway:[bend,flutter,from,1/height], cut:leafSheet, leaf, glass, tint, snow, spark, terrain:{splat,tile,lays}, bump, rim, side, light:'sun'|'grid'|'both', lm, vlit }
  surface(tex, o = {}) {
    const U = this.U, d = {}, u = PICK(U, ['uTime', 'uWind', 'uGain', 'uEnv', 'uEnvOn', 'uFin', 'uBoxA', 'uBoxB', 'uBoxC']), light = o.light || this.look.light || 'sun';
    if (light !== 'grid') { d.SUN = 1; Object.assign(u, PICK(U, SUN_U)); if (this.quality.soft4) d.SOFT4 = 1; } if (light !== 'sun') { d.GRID = 1; } Object.assign(u, PICK(U, GRID_U));
    u.uAlb = { value: tex?.alb }; u.uNrm = { value: tex?.nrm }; u.uBump = { value: o.bump ?? 1 }; u.uRim = { value: o.rim ?? 0 }; u.uTint = { value: new THREE.Color(1, 1, 1) };
    if (o.lm) { d.LM = 1; u.uLM = { value: o.lm }; u.uLMF = { value: o.lmf }; u.uLMRange = { value: o.range }; } if (o.vlit) d.VLIT = 1; if (o.skin) d.SKIN = 1;
    if (o.crowd) { d.CROWD = 1; u.uPose = o.crowd; } if (o.sway) { d.SWAY = 1; u.uSway = { value: V4(o.sway) }; } if (o.wag) { d.WAG = 1; u.uWag = { value: V4(o.wag) }; } if (o.cut) { d.CUT = 1; u.uLeaf = { value: o.cut }; if (this.samples > 0) d.MSAA = 1; } if (o.leaf) d.LEAF = 1; if (o.glass) d.GLASS = 1; if (o.tint) d.TINT = 1; if (o.rooms) d.ROOMS = 1; if (o.facade !== undefined) { d.FACADE = 1; u.uFac = { value: o.facade }; } if (o.fleet) d.FLEET = 1; if (o.folk) d.FOLK = 1; if (o.snow) { d.SNOW = 1; u.uSnow = U.uSnow; } if (o.spark) d.SPARK = 1; if (o.terrain) { d.TERRAIN = 1; if (o.terrain.on) { const q = o.terrain.on; d.SPLATON = 1; u.uSplatOn = { value: V4([q.org[0], q.org[1], 1 / q.size[0], 1 / q.size[1]]) }; } u.uSplat = { value: o.terrain.splat }; u.uTile = { value: V4(o.terrain.tile) }; u.uLays = { value: V4(o.terrain.lays) }; if (o.terrain.lawn) { d.LAWN = 1; u.uMask = { value: o.terrain.lawn }; } }
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: d, uniforms: u, side: o.side ?? THREE.FrontSide, vertexShader: COMMON + (d.SUN ? SUN : '') + SURF_VERT, fragmentShader: COMMON + (d.SUN ? SUN : '') + (light !== 'sun' ? GRID : '') + SURF_FRAG });
    if (d.MSAA) m.alphaToCoverage = true; m.userData.o = o; this.look?.dress?.(m, o); return m;
  }
  get samples() { return Math.min(this.quality.samples, this.maxSamples); }
  // add a mesh to the world. o: { cast (throws shadows), actor (moves), dens (how solid it is to sky light), ground, mirror:false (left out of reflections) }
  add(mesh, o = {}) {
    if (!mesh.parent) (o.parent || this.root || this.scene).add(mesh); const D = mesh.userData; D.ground = o.ground; if (o.mirror === false) D.noMirror = true; if (!o.actor) { mesh.updateMatrixWorld(); mesh.matrixAutoUpdate = o.auto ?? false; }
    if (o.cast) { const s = mesh.material.userData.o || {}, m = this.castMaterial(s, o.dens ?? 1, mesh.material.side), T = mesh.isInstancedMesh ? (() => { const q = new THREE.InstancedMesh(mesh.geometry, m, 0); q.instanceMatrix = mesh.instanceMatrix; q.count = mesh.count; q.boundingSphere = mesh.boundingSphere; return q; })() : new THREE.Mesh(mesh.geometry, m); T.matrixAutoUpdate = false; T.frustumCulled = mesh.frustumCulled; mesh.updateWorldMatrix(true, false); T.matrix.copy(mesh.matrixWorld); T.matrixWorldNeedsUpdate = true; T.userData.src = mesh; if (o.actor) { this.castActors.add(T); this.actorPairs.push([mesh, T]); } else this.castStatic.add(T); D.caster = T; }
    return mesh;
  }
  castMaterial(s, dens, side) {
    const k = [!!s.crowd, !!s.skin, !!s.folk, s.sway || 0, s.wag || 0, !!s.cut, dens, side].join(); let m = this.mats.get(k); if (m) return m; const U = this.U, d = { TOPS: 1 }, u = PICK(U, ['uTime', 'uWind']); u.uDens = { value: dens }; if (s.folk) d.FOLK = 1; if (s.crowd) { d.CROWD = 1; u.uPose = s.crowd; } if (s.skin) d.SKIN = 1; if (s.sway) { d.SWAY = 1; u.uSway = { value: V4(s.sway) }; } if (s.wag) { d.WAG = 1; u.uWag = { value: V4(s.wag) }; } if (s.cut) { d.CUT = 1; u.uLeaf = { value: s.cut }; }
    m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: d, uniforms: u, side: THREE.DoubleSide, vertexShader: COMMON + SURF_VERT, fragmentShader: DEPTH_FRAG.replace('out vec4 o;', 'in vec3 vP; uniform float uDens; out vec4 o;').replace('o=vec4(1.)', 'o=vec4(vP.y,uDens,0.,1.)') }); this.mats.set(k, m); return m;
  }
  // ---- the ground's height as a picture, from world.map.height(x, z)
  heightTexture(W) { const m = W.map, n = m.hres || 256, a = new Float32Array(n * n * 4), [x0, z0] = m.org, [w, d] = m.size; if (m.height) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[(j * n + i) * 4] = m.height(x0 + (i + .5) / n * w, z0 + (j + .5) / n * d); const O = m.wide; /* a larger, coarser map for the sea beyond, in the green channel */ if (O) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[(j * n + i) * 4 + 1] = m.height(O.org[0] + (i + .5) / n * O.size[0], O.org[1] + (j + .5) / n * O.size[1]); const h = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) h[i] = THREE.DataUtils.toHalfFloat(a[i]); const t = this.own(new THREE.DataTexture(h, n, n, THREE.RGBAFormat, HF)); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
  setMap(W) { const m = W.map; if (!m) return; this.U.uMap.value.set(m.org[0], m.org[1], 1 / m.size[0], 1 / m.size[1]); m.ground ||= this.heightTexture(W); this.U.uGround.value = m.ground; }
  // ---- shadows: near (re-drawn as you walk), far (drawn once), and people and cars (drawn every frame)
  makeShadows(W) {
    const L = this.look.shadow; if (!L) return; const q = this.quality.shadow.map((n, i) => Math.min(n, L.size?.[i] || n)), mk = n => { const rt = this.own(new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false })), t = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; rt.depthTexture = t; return rt; };
    const m = W.map, c = L.at ? new THREE.Vector3(...L.at) : new THREE.Vector3(m.org[0] + m.size[0] / 2, 0, m.org[1] + m.size[1] / 2), rad = L.far || Math.hypot(...m.size) / 2;
    this.sh = { near: L.near || 30, act: L.actors || 24, far: rad, rt: q.map(mk), cam: [0, 1, 2].map(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600)), at: null, c, up: L.up || 90 }; const U = this.U; ['uSh0', 'uSh1', 'uSh2'].forEach((k, i) => { U[k].value = this.sh.rt[i].depthTexture; }); U.uShK.value.set(q[0], q[1], q[2], 2 * this.sh.near / q[0] * 1.6); this.sh.M = [U.uShM0.value, null, U.uShM2.value]; this.sh.mk = mk; for (const rt of this.sh.rt) { this.renderer.setRenderTarget(rt); this.renderer.setClearColor(0xffffff, 1); this.renderer.clear(); } this.drawShadow(1, c, rad);
  }
  // k: 1 for the pictures that only the second player's half uses (see pair)
  drawShadow(i, at, rad, k = 0) {
    const s = this.sh, T = k ? s.two : s, cam = T.cam[i], n = T.rt[i].width, S = this.U.uSunDir.value, up = Math.abs(S.y) > .95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), r = this.renderer; cam.left = cam.bottom = -rad; cam.right = cam.top = rad; const D = i === 1 ? rad + s.up : 130; cam.near = 1; cam.far = i === 1 ? 2 * D : 2 * D; cam.up.copy(up); cam.position.copy(at).addScaledVector(S, D); cam.lookAt(at); cam.updateMatrixWorld(); // step by whole texels so still shadows don't crawl
    const v = at.clone().applyMatrix4(new THREE.Matrix4().lookAt(new THREE.Vector3(), S.clone().negate(), up).invert()), tx = 2 * rad / n; const fx = v.x - Math.round(v.x / tx) * tx, fy = v.y - Math.round(v.y / tx) * tx; const X = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), Y = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1); cam.position.addScaledVector(X, -fx).addScaledVector(Y, -fy); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    r.setRenderTarget(T.rt[i]); r.setClearColor(0xffffff, 1); r.clear(); const sc = i === 2 ? this.castActors : this.castStatic; for (const o of sc.children) { const m = o.userData.src; if (o.isInstancedMesh) o.count = m.count; if (m.userData.casting !== undefined) o.geometry.instanceCount = m.userData.casting; } this.polyOffset(sc, i); r.render(sc, cam); if (i === 2) for (const o of sc.children) { const m = o.userData.src; if (m.userData.casting !== undefined) o.geometry.instanceCount = m.userData.total; }
    const M = i === 1 ? this.U.uShM1.value : T.M[i]; M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5 - (i === 1 ? .0006 : .00025), 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  }
  polyOffset() { for (const m of this.mats.values()) if (!m.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = 1.6; m.polygonOffsetUnits = 2; } }
  updateShadows() {
    const s = this.sh; if (!s) return; if (this.pair) return this.pairShadows(s); const c = this.camera, f = new THREE.Vector3(); c.getWorldDirection(f); f.y = 0; f.normalize(); const p = this.focus || c.position, at = new THREE.Vector3(p.x, p.y || 0, p.z).addScaledVector(f, s.near * .45);
    if (!s.at || s.at.distanceTo(at) > s.near * .16 || this.shadowDirty) { s.at = at; this.shadowDirty = false; this.drawShadow(0, at, s.near); }
    this.poseCasters(); this.drawShadow(2, new THREE.Vector3(p.x, p.y || 0, p.z).addScaledVector(f, s.act * .5), s.act);
  }
  poseCasters() { for (const [a, b] of this.actorPairs) { const n = a.userData.casting; b.visible = a.visible && (a.parent?.visible ?? true) && !a.userData.noShadow && n !== 0; if (b.visible) { a.updateWorldMatrix(true, false); b.matrix.copy(a.matrixWorld); b.matrixWorldNeedsUpdate = true; } } }
  // two players: while they are close, both halves read the same shadow pictures, laid over the middle; further apart, each half has its own.
  // The picture of the whole world is always shared
  pairShadows(s) {
    const P = this.pair, i = P.i, U = this.U, V = P.eyes.map(e => { const f = e.camera.getWorldDirection(new THREE.Vector3()); f.y = 0; f.normalize(); const p = e.focus || e.camera.position, q = new THREE.Vector3(p.x, p.y || 0, p.z); return { near: q.clone().addScaledVector(f, s.near * .45), act: q.addScaledVector(f, s.act * .5) }; });
    if (!i) { const d = Math.max(V[0].near.distanceTo(V[1].near), V[0].act.distanceTo(V[1].act)), was = P.close; P.close = d < s.act * (was ? .62 : .5); if (P.close !== was) { s.at = null; if (s.two) s.two.at = null; } if (P.close) for (const k of ['near', 'act']) { V[0][k].add(V[1][k]).multiplyScalar(.5); } else if (!s.two) { const q = s.rt.map(t => t.width); s.two = { rt: [s.mk(q[0]), null, s.mk(q[2])], cam: [0, 1, 2].map(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600)), M: [new THREE.Matrix4(), null, new THREE.Matrix4()], at: null }; } }
    const own = !P.close && i, T = own ? s.two : s, dirty = i ? P.dirty : (P.dirty = this.shadowDirty); for (const k of [0, 2]) { U['uSh' + k].value = T.rt[k].depthTexture; U['uShM' + k].value = T.M[k]; } if (i && P.close) return;
    if (!T.at || dirty || T.at.distanceTo(V[i].near) > s.near * .16) { T.at = V[i].near; this.drawShadow(0, V[i].near, s.near, own ? 1 : 0); } if (i || P.close) this.shadowDirty = false; this.poseCasters(); this.drawShadow(2, V[i].act, s.act, own ? 1 : 0);
  }
  // ---- a picture of the surroundings for shiny things
  captureEnv(at, o = {}) {
    const n = o.size || 128, rt = this.own(new THREE.WebGLCubeRenderTarget(n, { type: HF, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })), cc = new THREE.CubeCamera(.1, this.camera.far, rt); cc.position.set(...at); const fx = this.fx.visible, U = this.U, rf = U.uRefl.value; this.fx.visible = false; U.uEnvOn.value = 0; U.uRefl.value = null; const hide = []; if (o.skyOnly) this.root?.traverse(q => { if (q.isMesh && q.visible) { q.visible = false; hide.push(q); } });
    const r = this.renderer; r.setClearColor(o.clear ?? 0, 1); r.autoClear = true; cc.update(r, this.scene); r.autoClear = false; U.uEnv.value = rt.texture; U.uEnvOn.value = 1; U.uRefl.value = rf; this.fx.visible = fx; for (const q of hide) q.visible = true; if (o.box) { U.uBoxA.value.set(...o.box[1], 1); U.uBoxB.value.set(...o.box[0], 1); U.uBoxC.value.set(...at); } this.env = rt; return rt.texture;
  }
  // the same again while people play, one of its six sides a frame. The old picture stays in use until the new one is whole
  *envSides(at, o = {}) {
    const n = o.size || 128, rt = this.own(new THREE.WebGLCubeRenderTarget(n, { type: HF, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter })), cc = new THREE.CubeCamera(.1, this.camera.far, rt), U = this.U, r = this.renderer; cc.position.set(...at); if (cc.coordinateSystem !== r.coordinateSystem) { cc.coordinateSystem = r.coordinateSystem; cc.updateCoordinateSystem(); } cc.updateMatrixWorld(true);
    for (let i = 0; i < 6; i++) { const fx = this.fx.visible, rf = U.uRefl.value, on = U.uEnvOn.value; this.fx.visible = false; U.uEnvOn.value = 0; U.uRefl.value = null; rt.texture.generateMipmaps = i === 5; r.setRenderTarget(rt, i); r.setClearColor(o.clear ?? 0, 1); r.clear(); r.render(this.scene, cc.children[i]); r.setRenderTarget(null); this.fx.visible = fx; U.uEnvOn.value = on; U.uRefl.value = rf; if (i < 5) yield i; }
    const old = this.env; U.uEnv.value = rt.texture; this.env = rt; if (old && old !== rt && this.owned.delete(old)) old.dispose();
  }
  // ---- post
  makePost() {
    const U = this.U, mk = (f, u) => this.fsMaterial(f, u), v2 = () => ({ value: new THREE.Vector2() }), n = v => ({ value: v });
    this.mHaze = mk('', { ...PICK(U, SUN_U), ...PICK(U, GRID_U), uTime: U.uTime, uWind: U.uWind, uDepth: n(null), uIPV: n(new THREE.Matrix4()), uCam: n(V3()), uHz: n(V4()), uHzCol: n(V3()), uHzSun: n(V4()), uHzR: n(V4()), uHzOut: n(V3()), uHzUp: n(V3()) }); this.hazeDefs({});
    this.mAO = mk(COMMON + `in vec2 vUv; out vec4 o; uniform sampler2D uDepth; uniform mat4 uIP; uniform vec2 uPx; uniform float uF; vec3 at(vec2 u){ float d=textureLod(uDepth,u,0.).r; vec4 v=uIP*vec4(u*2.-1.,d*2.-1.,1.); return v.xyz/v.w; }
      void main(){ float d=textureLod(uDepth,vUv,0.).r; if(d>=.99999){ o=vec4(1.); return; } vec3 p=at(vUv); vec3 l=at(vUv-vec2(uPx.x,0.)),r=at(vUv+vec2(uPx.x,0.)),t=at(vUv+vec2(0.,uPx.y)),b=at(vUv-vec2(0.,uPx.y)); vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p; vec3 N=normalize(cross(dx,dy)); float rad=.55+.012*-p.z; float a0=ign(gl_FragCoord.xy)*6.2831,s=0.; float sc=clamp(rad*uF/-p.z,.004,.12); for(int i=0;i<10;i++){ float k=(float(i)+.5)/10.,a=a0+float(i)*2.39996; vec2 u=vUv+vec2(cos(a),sin(a)*uPx.y/uPx.x)*sc*sqrt(k); vec3 q=at(u)-p; float ll=dot(q,q); s+=max(0.,dot(q,N)/sqrt(ll+1e-5)-.09)*clamp(1.-ll/(rad*rad*2.2),0.,1.); } o=vec4(clamp(1.-s/10.*2.3,0.,1.),-p.z,0.,1.); }`, { uDepth: n(null), uIP: n(new THREE.Matrix4()), uPx: v2(), uF: n(1) });
    this.mAOB = mk(`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; void main(){ vec2 c=texture(uT,vUv).rg; float s=0.,w=0.; for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ vec2 q=texture(uT,vUv+(vec2(x,y)-.5)*uPx).rg; float k=exp(-abs(q.g-c.g)*(8./(.4+c.g*.08)))+1e-4; s+=q.r*k; w+=k; } o=vec4(s/w,c.g,0.,1.); }`, { uT: n(null), uPx: v2() });
    this.mDown = mk(`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst,uKnee; vec3 s(vec2 d){ vec3 c=texture(uT,vUv+d*uPx).rgb; if(uFirst>.5){ c=min(c,vec3(14.)); float m=max(c.r,max(c.g,c.b)); c/=1.+m*.12; c*=smoothstep(uKnee*.4,uKnee*1.6+1e-4,m); } return c; } void main(){ vec3 c=s(vec2(0.))*4.; c+=s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)); c+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.5; o=vec4(c/10.,1.); }`, { uT: n(null), uPx: v2(), uFirst: n(0), uKnee: n(0) });
    this.mUp = mk(`precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT,uB; uniform vec2 uPx; uniform float uMix; void main(){ vec3 c=texture(uT,vUv).rgb*4.; c+=(texture(uT,vUv+uPx*vec2(1.,0.)).rgb+texture(uT,vUv-uPx*vec2(1.,0.)).rgb+texture(uT,vUv+uPx*vec2(0.,1.)).rgb+texture(uT,vUv-uPx*vec2(0.,1.)).rgb)*2.; c+=texture(uT,vUv+uPx).rgb+texture(uT,vUv-uPx).rgb+texture(uT,vUv+uPx*vec2(1.,-1.)).rgb+texture(uT,vUv+uPx*vec2(-1.,1.)).rgb; o=vec4(mix(texture(uB,vUv).rgb,c/16.,uMix),1.); }`, { uT: n(null), uB: n(null), uPx: v2(), uMix: n(.62) });
    this.mOut = mk(COMMON + `in vec2 vUv; out vec4 o; uniform sampler2D uT,uH,uB,uA; uniform vec2 uHPx; uniform float uAsp,uFade,uAO; uniform vec4 uGr,uGr2,uTintLo,uTintHi,uUnder;
      #ifdef CRISP
      uniform sampler2D uZ; uniform vec2 uZk; float zl(vec2 u){ return uZk.x/max(1e-7,uZk.y-texture(uZ,u).r); }
      #endif
      #ifdef FOCUS
      uniform sampler2D uZ,uF1,uF2; uniform vec2 uZk; uniform vec4 uFoc; float zl(vec2 u){ return uZk.x/max(1e-7,uZk.y-texture(uZ,u).r); } // uFoc: near blur gone by, far blur starts, full after so much more, how much
      #endif
      vec3 tm(vec3 x){ float m=max(x.r,max(x.g,x.b)); x=mix(x,vec3(m),smoothstep(1.2,9.,m)*.42); return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 uv=vUv; if(uUnder.x>0.){ uv+=vec2(sin(uv.y*19.+uTime*1.3),cos(uv.x*15.+uTime*1.1))*uUnder.x; uv=clamp(uv,.002,.998); } vec2 c=uv-.5; vec2 ca=c*dot(c,c)*uGr2.w; vec4 m=texture(uT,uv); vec3 s=vec3(texture(uT,uv+ca).r,m.g,texture(uT,uv-ca).b); 
        #ifdef FOCUS
        { float z=zl(uv),k=clamp(max((z-uFoc.y)/uFoc.z,(uFoc.x-z)/uFoc.x*.8),0.,1.)*uFoc.w; if(k>.01){ s=mix(s,texture(uF1,uv).rgb,smoothstep(0.,.5,k)); s=mix(s,texture(uF2,uv).rgb,smoothstep(.35,1.,k)); } }
        #endif
        if(uAO>0.) s*=mix(1.,texture(uA,uv).r,uAO*clamp(m.a,0.,1.));
        
        #ifdef CRISP
        // the haze picture is small: where depth jumps, take only the haze that belongs to this side of the edge
        vec4 hz; { float z0=zl(uv); vec4 e=abs(vec4(zl(uv+uHPx*vec2(.5,2.)),zl(uv+uHPx*vec2(-2.,.5)),zl(uv+uHPx*vec2(-.5,-2.)),zl(uv+uHPx*vec2(2.,-.5)))-z0)/z0; if(max(max(e.x,e.y),max(e.z,e.w))<.12) hz=(texture(uH,uv+uHPx*vec2(.5,1.5))+texture(uH,uv+uHPx*vec2(-1.5,.5))+texture(uH,uv+uHPx*vec2(-.5,-1.5))+texture(uH,uv+uHPx*vec2(1.5,-.5))+texture(uH,uv))*.2; else { vec2 a=(floor(uv/uHPx-.5)+.5)*uHPx,f=uv/uHPx-.5; f-=floor(f); vec2 o=vec2(1e-4); vec4 zz=vec4(zl(a+o),zl(a+o+vec2(uHPx.x,0.)),zl(a+o+vec2(0.,uHPx.y)),zl(a+o+uHPx)); e=abs(zz-z0)/z0; vec4 k=(vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y)+.03)/(e*e*60.+.004); hz=(texture(uH,a)*k.x+texture(uH,a+vec2(uHPx.x,0.))*k.y+texture(uH,a+vec2(0.,uHPx.y))*k.z+texture(uH,a+uHPx)*k.w)/(k.x+k.y+k.z+k.w); } }
        #else
        vec4 hz=(texture(uH,uv+uHPx*vec2(.5,1.5))+texture(uH,uv+uHPx*vec2(-1.5,.5))+texture(uH,uv+uHPx*vec2(-.5,-1.5))+texture(uH,uv+uHPx*vec2(1.5,-.5))+texture(uH,uv))*.2;
        #endif
        s=s*hz.a+hz.rgb; vec3 b=texture(uB,uv).rgb; s=mix(s,b,uGr2.x)+b*uGr2.y; s*=uGr.x; s*=1.-dot(c*vec2(mix(1.,uAsp,.35),1.),c)*uGr2.z; vec3 g=tm(s); g=mix(g,g*g*(3.-2.*g),uGr.y); float l=dot(g,vec3(.3,.6,.1)); g=mix(vec3(l),g,uGr.z); g+=uTintLo.rgb*(1.-l)*(1.-l)+uTintHi.rgb*l*l; g=pow(max(g,0.),vec3(1./2.2)); g+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)*uGr.w; o=vec4(g*uFade,1.); }`, { uTime: U.uTime, uWind: U.uWind, uT: n(null), uH: n(null), uB: n(null), uA: n(this.white), uHPx: v2(), uAsp: n(1), uFade: n(1), uAO: n(0), uGr: n(V4()), uGr2: n(V4()), uTintLo: n(V4()), uTintHi: n(V4()), uUnder: n(V4()), uZ: n(null), uZk: v2(), uF1: n(null), uF2: n(null), uFoc: n(V4()) });
  }
  // grade: exposure, contrast, saturation, grain, bloomMix, bloomAdd, knee, vignette, fringe, lo (shadow tint), hi (highlight tint), under (water wobble)
  setGrade(g) { const u = this.mOut.uniforms; u.uGr.value.set(g.exposure ?? 1.12, g.contrast ?? .38, g.saturation ?? 1.1, g.grain ?? .02); u.uGr2.value.set(g.bloomMix ?? .16, g.bloomAdd ?? .055, g.vignette ?? 1.05, g.fringe ?? .006); u.uTintLo.value.set(...(g.lo || [-.003, .004, .012]), 0); u.uTintHi.value.set(...(g.hi || [0, 0, 0]), 0); u.uUnder.value.set(g.under || 0, 0, 0, 0); this.mDown.uniforms.uKnee.value = g.knee ?? 0; }
  hazeDefs(h) { // which lights the haze picks up
    const m = this.mHaze, sun = this.look?.shadow ? 1 : 0, lamps = h.lamps ? 1 : 0, N = this.quality.haze; if (h.shafts) Object.assign(m.uniforms, h.shafts.uniforms); m.fragmentShader = COMMON + SUN + GRID + (h.shafts?.glsl || '') + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D uDepth; uniform mat4 uIPV; uniform vec3 uCam,uHzCol,uHzOut,uHzUp; uniform vec4 uHz,uHzSun,uHzR;
      void main(){ float d=texture(uDepth,vUv).r; vec4 w=uIPV*vec4(vUv*2.-1.,d*2.-1.,1.); vec3 p=w.xyz/w.w; vec3 r=p-uCam; float far=length(r); r/=far; float L=min(far,uHzR.x); float j=ign(gl_FragCoord.xy); float mu=clamp(dot(r,uSunDir),0.,1.),g=uHzSun.w; float ph=(1.-g*g)/pow(max(1.+g*g-2.*g*mu,1e-3),1.5);
        vec3 s=vec3(0.); float T=1.; const int N=${N}; float prev=0.; for(int i=0;i<N;i++){ float f=(float(i)+j)/float(N); f=f*f*.55+f*.45; float t=f*L,dt=t-prev; prev=t; vec3 q=uCam+r*t; float dn=uHz.x+uHz.y*exp(-max(q.y,0.)*uHz.z); if(uHzR.w>0.) dn*=mix(1.,.55+.9*vn(q.xz*.33+vec2(uTime*.10,q.y*.4-uTime*.05)),uHzR.w); vec3 c=uHzCol;
          ${lamps ? 'vec3 vh=uVolOrg+1./uVolInv,dd=max(uVolOrg-q,q-vh); c+=mix(volC(q),uHzOut.rgb+uHzUp.rgb*exp(-max(q.y-3.,0.)*.16),clamp(smoothstep(-1.,4.6,max(dd.x,dd.z))+smoothstep(-1.2,3.3,dd.y),0.,1.))*uHzR.z;' : ''}
          ${sun ? 'vec3 b=(uShM1*vec4(q,1.)).xyz; float sh=texture(uSh1,vec3(b.xy,b.z)); sh=mix(1.,sh,edge(b.xy)*step(b.z,1.)); ' + (h.shafts ? 'sh*=shaft(q); ' : '') + 'c+=uHzSun.rgb*sh*ph;' : 'c+=uHzSun.rgb*ph;'}
          float e=exp(-dn*dt); s+=T*(1.-e)*c; T*=e; }
        if(d>=.99999){ s*=uHzR.y; T=mix(1.,T,uHzR.y); } else if(far>L){ float e=exp(-uHz.x*(.8-uHz.w)*(far-L)); s+=T*(1.-e)*(uHzCol+uHzSun.rgb*ph*.6); T*=e; } o=vec4(s,T); }`; if (h.own) { Object.assign(m.uniforms, h.own.uniforms); m.fragmentShader = h.own.glsl(m.fragmentShader, N); } m.needsUpdate = true; // own: a haze pass of the world's own, made from this one (gfx/clouds.js)
  }
  // ---- two players on one screen. pair: { eyes: [{ camera, focus }, { camera, focus }], size(w, h, dpr): how big one half is, box: where each goes, turn(i): make player i the one R.camera and
  // R.focus speak of, and sort whatever depends on the camera }. Shadows of the whole world, sky, lamps and every surface are shared; what depends on the eye is drawn for each. null: one player again
  share(pair) {
    const s = this.sh, U = this.U; this.pair = pair || null; if (s) { for (const k of [0, 2]) { U['uSh' + k].value = s.rt[k].depthTexture; U['uShM' + k].value = s.M[k]; } s.at = null; if (!pair && s.two) { for (const t of s.two.rt) if (t) { this.owned.delete(t); t.depthTexture.dispose(); t.dispose(); } s.two = null; } }
    // one step less detail while there are two pictures to draw
    if (pair && !this.whole) { const q = this.whole = this.quality, d = QUALITY[{ ultra: 'high', high: 'medium', medium: 'low' }[this.qualityId] || 'low']; this.quality = { ...q, cap: (q.cap + d.cap) / 2, ao: q.ao && d.ao, mirror: Math.min(q.mirror, d.mirror), haze: Math.min(q.haze, d.haze), lod: Math.min(q.lod * .85, d.lod) }; } else if (!pair && this.whole) { this.quality = this.whole; this.whole = null; }
    this.hazeDefs(this.look?.haze || {}); this.W = 0; if (this.css) this.alloc();
  }
  // ---- sizes
  resize(w, h, dpr) { this.css = [w, h, dpr]; this.renderer.setPixelRatio(1); this.renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false); this.alloc(); }
  setQuality(k) { this.whole = null; this.quality = { ...QUALITY[k] }; this.qualityId = k; this.W = 0; if (this.css) this.alloc(); }
  alloc() {
    const [w0, h0, dpr] = this.css, [w, h] = this.pair ? this.pair.size(w0, h0, dpr) : [w0, h0], W = Math.max(16, Math.round(w * dpr * this.scale)), H = Math.max(16, Math.round(h * dpr * this.scale)); if (this.W === W && this.H === H) return; this.W = W; this.H = H; for (const t of this.rts || []) { t.depthTexture?.dispose(); t.dispose(); }
    const o = { type: HF, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, D = v => Math.max(8, v);
    this.rtMain = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true, samples: this.samples }); const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); dt.minFilter = dt.magFilter = THREE.NearestFilter; this.rtMain.depthTexture = dt;
    this.rtHaze = new THREE.WebGLRenderTarget(D(W >> 2), D(H >> 2), o); this.rtAO = [0, 1].map(() => new THREE.WebGLRenderTarget(D(W >> 1), D(H >> 1), { ...o, minFilter: THREE.LinearFilter })); this.bl = []; let a = W >> 1, b = H >> 1; for (let i = 0; i < 6 && a > 6 && b > 6; i++) { this.bl.push([new THREE.WebGLRenderTarget(a, b, o), new THREE.WebGLRenderTarget(a, b, o)]); a >>= 1; b >>= 1; }
    this.rts = [this.rtMain, this.rtHaze, ...this.rtAO, ...this.bl.flat()]; if (this.mirrorOn) { const k = this.quality.mirror; this.rtRefl = new THREE.WebGLRenderTarget(D(Math.round(W * k)), D(Math.round(H * k)), { ...o, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.rts.push(this.rtRefl); this.U.uRefl.value = this.rtRefl.texture; } this.U.uRes.value.set(W, H); this.mOut.uniforms.uAsp.value = W / H;
  }
  // a flat mirror at height y: wet streets and lakes. hide: things left out of the image; when(): is it in view
  mirror(o) { this.mirrorO = o; this.mirrorOn = !!o; this.W = 0; if (this.css) this.alloc(); }
  drawMirror() {
    const o = this.mirrorO, r = this.renderer, c = this.camera, m = this.mirrorCam, y = o.y || 0; m.layers.mask = c.layers.mask; m.fov = c.fov; m.aspect = c.aspect; m.near = c.near; m.far = o.far || c.far; m.updateProjectionMatrix(); const d = new THREE.Vector3(); c.getWorldDirection(d); m.position.set(c.position.x, 2 * y - c.position.y, c.position.z); m.up.set(0, 1, 0); m.lookAt(m.position.x + d.x, m.position.y - d.y, m.position.z + d.z); m.updateMatrixWorld();
    if (o.clip !== false) { // slide the near plane onto the water so nothing below it shows
      const n = new THREE.Vector4(0, 1, 0, -(y - (o.sink ?? .02))), v = m.matrixWorldInverse.clone().invert().transpose(); n.applyMatrix4(v); const P = m.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(n.x) + P[8]) / P[0], (Math.sign(n.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); n.multiplyScalar(2 / n.dot(q)); P[2] = n.x; P[6] = n.y; P[10] = n.z + 1 - 0; P[14] = n.w; }
    const fx = this.fx.visible, hid = []; this.fx.visible = false; for (const q of this.noMirror ||= []) if (q.visible) { q.visible = false; hid.push(q); } for (const q of o.hide || []) if (q.visible) { q.visible = false; hid.push(q); }
    r.setRenderTarget(this.rtRefl); r.setClearColor(o.clear ?? 0, 1); r.clear(); this.inMirror = true; r.render(this.scene, m); this.inMirror = false; for (const q of hid) q.visible = true; this.fx.visible = fx;
  }
  collectMirror() { this.noMirror = []; this.scene.traverse(o => { if (o.userData.noMirror) this.noMirror.push(o); }); }
  // ---- one frame
  render(dt) {
    const r = this.renderer, P = this.pair; this.time += dt; this.U.uTime.value = this.time; r.info.reset(); this.odd = !this.odd; if (!P) return this.view(dt);
    r.setRenderTarget(null); r.setClearColor(P.line ?? 0, 1); r.clear(); for (P.i = 0; P.i < 2; P.i++) { P.turn(P.i); this.view(P.i ? 0 : dt); } P.i = 0; P.turn(0, true); r.setViewport(0, 0, r.domElement.width, r.domElement.height);
  }
  // everything that belongs to one pair of eyes, from their shadows to the finished picture
  view(dt) {
    const r = this.renderer, c = this.camera, U = this.U; c.updateMatrixWorld(); this.world?.before?.(dt, this); this.updateShadows();
    const o = this.mirrorO; if (o && !(this.lite && this.odd && !this.pair) && (!o.when || o.when(c))) this.drawMirror();
    r.setRenderTarget(this.rtMain); r.setClearColor(this.look.clear ?? 0, 1); r.clear(); r.render(this.scene, c); this.calls = r.info.render.calls; this.tris = r.info.render.triangles;
    const ip = c.projectionMatrixInverse, ao = this.quality.ao && (this.look.ao ?? .8); if (ao) { const a = this.mAO.uniforms; a.uDepth.value = this.rtMain.depthTexture; a.uIP.value.copy(ip); a.uPx.value.set(1 / this.rtAO[0].width, 1 / this.rtAO[0].height); a.uF.value = c.projectionMatrix.elements[0] * .5; this.pass(this.mAO, this.rtAO[0]); const b = this.mAOB.uniforms; b.uT.value = this.rtAO[0].texture; b.uPx.value.copy(a.uPx.value); this.pass(this.mAOB, this.rtAO[1]); }
    const h = this.mHaze.uniforms; h.uDepth.value = this.rtMain.depthTexture; h.uIPV.value.multiplyMatrices(c.matrixWorld, ip); h.uCam.value.copy(c.position); this.pass(this.mHaze, this.rtHaze);
    const B = this.bl; let src = this.rtMain.texture, sw = this.W, sh = this.H; B.forEach(([a], i) => { const u = this.mDown.uniforms; u.uT.value = src; u.uPx.value.set(1 / sw, 1 / sh); u.uFirst.value = i ? 0 : 1; this.pass(this.mDown, a); src = a.texture; sw = a.width; sh = a.height; });
    let up = B[B.length - 1][0]; for (let i = B.length - 2; i >= 0; i--) { const u = this.mUp.uniforms; u.uT.value = up.texture; u.uB.value = B[i][0].texture; u.uPx.value.set(1 / up.width, 1 / up.height); this.pass(this.mUp, B[i][1]); up = B[i][1]; }
    const f = this.mOut.uniforms; f.uT.value = this.rtMain.texture; f.uH.value = this.rtHaze.texture; f.uHPx.value.set(1 / this.rtHaze.width, 1 / this.rtHaze.height); f.uB.value = up.texture; f.uA.value = ao ? this.rtAO[1].texture : this.white; f.uAO.value = ao || 0; if (this.look.focus) { f.uF1.value = B[0][0].texture; f.uF2.value = (B[2] || B[1] || B[0])[0].texture; } if (this.look.crisp || this.look.focus) { f.uZ.value = this.rtMain.depthTexture; f.uZk.value.set(c.near * c.far / (c.far - c.near), c.far / (c.far - c.near)); } if (this.pair) r.setViewport(...this.pair.box[this.pair.i]); this.pass(this.mOut, null);
  }
}
