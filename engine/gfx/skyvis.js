// How much sky each place can see, and what colour the ground throws back up. Worked out on the graphics card when a world opens:
// the world is drawn from above and from below to get the top and the underside of everything over each spot, then rays are walked
// through that to fill a 3D map. Streets go shady between tall houses, awnings and tree crowns darken what is under them.
import * as THREE from 'three';
import { COMMON } from './glsl.js';

export function* bakeSkyVis(R, W) {
  const r = R.renderer, U = R.U, m = W.map, [x0, z0] = m.org, [w, d] = m.size, HF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const N = m.res || 1024, aspect = d / w, tw = aspect > 1 ? Math.round(N / aspect) : N, th = aspect > 1 ? N : Math.round(N * aspect);
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, .1, 400), look = up => { cam.position.set(x0 + w / 2, up ? 200 : -150, z0 + d / 2); cam.up.set(0, 0, -1); cam.lookAt(x0 + w / 2, 0, z0 + d / 2); if (!up) { cam.up.set(0, 0, 1); cam.lookAt(x0 + w / 2, 0, z0 + d / 2); } cam.updateMatrixWorld(); cam.updateProjectionMatrix(); };
  // images come out with north at the top; flip them so that v runs with z like uMap
  const flip = R.fsMaterial('precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform float uB; void main(){ o=texture(uT,vec2(vUv.x,uB>.5?vUv.y:1.-vUv.y)); }', { uT: { value: null }, uB: { value: 0 } });
  const shot = (scene, up, clear, o = {}) => { R.packAll(); const a = new THREE.WebGLRenderTarget(o.w || tw, o.h || th, { ...HF, depthBuffer: true }); look(up); r.setRenderTarget(a); r.setClearColor(0x000000, 0); r.clear(); if (clear !== undefined) { R.fill.uniforms.uV.value.set(...clear); R.fsMesh.material = R.fill; r.render(R.fsScene, R.fsCam); r.clearDepth(); } r.render(scene, cam); const b = R.own(new THREE.WebGLRenderTarget(a.width, a.height, { ...HF, depthBuffer: false, ...(o.mip ? { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter } : {}) })); flip.uniforms.uT.value = a.texture; flip.uniforms.uB.value = up ? 0 : 1; R.pass(flip, b); a.depthTexture?.dispose(); a.dispose(); return b.texture; };
  // the ground's own height
  if (!m.ground) m.ground = R.heightTexture(W); U.uGround.value = m.ground;
  const top = shot(R.castStatic, true, [-50, 0, 0, 0]); yield; const bot = shot(R.castStatic, false, [500, 0, 0, 0]); yield; m.top = top; m.bot = bot;
  const vw = Math.min(192, Math.round(w / (m.cell || 1.2))), vh = Math.min(192, Math.round(d / (m.cell || 1.2))), L = 16, rt = R.own(new THREE.WebGL3DRenderTarget(vw, vh, L, { depthBuffer: false })), t = rt.texture; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.generateMipmaps = false;
  const v = R.fsMaterial(COMMON + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D uTop,uBot,uGround; uniform vec4 uMap; uniform float uLay;
    void main(){ vec2 q=uMap.xy+vUv/uMap.zw; float g=textureLod(uGround,vUv,0.).r; float y=g+(exp(uLay*5.3)-1.)*.25+.12; vec4 s=vec4(0.); float n=0.; for(int i=0;i<24;i++){ float dy=(float(i)+.5)/24.,r=sqrt(1.-dy*dy),a=float(i)*2.39996+.7; vec3 d=vec3(cos(a)*r,dy,sin(a)*r); float T=1.,t=.35; for(int k=0;k<16;k++){ vec3 p=vec3(q.x,y,q.y)+d*t; vec2 u=(p.xz-uMap.xy)*uMap.zw; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.||p.y>90.) break; vec4 a=textureLod(uTop,u,0.),b=textureLod(uBot,u,0.); if(p.y<a.r&&p.y>b.r-.02) T*=1.-min(a.g,max(b.g,.01)); if(p.y<textureLod(uGround,u,0.).r-.1) T=0.; if(T<.03) break; t+=.35+t*.30; } s+=vec4(d,1.)*T; n+=1.; } s/=n; o=vec4(s.xyz*.5+.5,s.w); }`,
    { uTop: { value: top }, uBot: { value: bot }, uGround: { value: m.ground }, uMap: U.uMap, uLay: { value: 0 } });
  if (R.ready) yield* R.ready(v); for (let i = 0; i < L; i++) { v.uniforms.uLay.value = i / (L - 1); R.fsMesh.material = v; r.setRenderTarget(rt, i); r.render(R.fsScene, R.fsCam); if (i % 4 === 3) yield; } U.uVis.value = t; v.dispose();
  // light thrown back by the ground: the ground alone, lit, seen from above
  m.shot = shot; m.flip = flip; yield; bounceShot(R, W); yield;
}
export function bounceShot(R, W) {
  const hide = []; W.root.traverse(o => { if ((o.isMesh || o.isPoints) && !o.userData.ground && o.visible) { o.visible = false; hide.push(o); } }); const fx = R.fx.visible, dm = R.dome.visible; R.fx.visible = R.dome.visible = false; const old = R.U.uBounce.value; R.U.uBounce.value = R.black; const on = R.U.uEnvOn.value; R.U.uEnvOn.value = 0;
  const t = W.map.shot(R.scene, true, undefined, { w: 256, h: 256, mip: true }); if (W.map.bounceT) W.map.bounceT.dispose(); W.map.bounceT = t; for (const o of hide) o.visible = true; R.fx.visible = fx; R.dome.visible = dm; R.U.uBounce.value = t; R.U.uEnvOn.value = on; void old;
}
