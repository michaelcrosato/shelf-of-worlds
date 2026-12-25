// The sky: a painted gradient with a sun or moon, volumetric clouds worked out once when the world opens, stars and aurora.
import * as THREE from 'three';
import { COMMON } from './glsl.js';

export const SKY = /* glsl */`
uniform vec3 uSunDir,uZen,uHor,uGnd,uGlow,uDisk; uniform vec4 uSkyK,uStar,uAur; uniform sampler2D uClouds; uniform vec4 uCloudK;
vec3 skyBase(vec3 d){ float h=max(d.y,0.); vec3 c=mix(uHor,uZen,1.-exp(-h*uSkyK.x)); float m=clamp(dot(d,uSunDir),0.,1.); float az=clamp(dot(normalize(d.xz+1e-5),normalize(uSunDir.xz+1e-5))*.5+.5,0.,1.);
  c+=uGlow*(pow(m,uSkyK.y)*.55+pow(m,uSkyK.y*7.)*.6+pow(az,4.)*exp(-h*uSkyK.z)*.6); if(d.y<0.) c=mix(c,uGnd,1.-exp(d.y*uSkyK.w)); return c; }
`;
const NOISE3 = /* glsl */`uniform sampler3D uN3; float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture(uN3,(i+f+.5)/32.).r; }`;

export function noise3(R) {
  const n = 32, a = new Uint8Array(n * n * n); let s = 12345; for (let i = 0; i < a.length; i++) { s = s * 16807 % 2147483647; a[i] = s >> 7 & 255; }
  const t = R.own(new THREE.Data3DTexture(a, n, n, n)); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

// look.sky: { zen, hor, gnd, glow, disk, k:[climb, glow tightness, horizon glow height, below], sun:[x,y,z], clouds:{cover,thick,seed,scale,drift,lit,dark,streak}, stars, aurora }
export function* makeSky(R, o) {
  const U = R.U, V3 = (a) => new THREE.Vector3(...a), sun = V3(o.sun).normalize(); U.uSunDir.value.copy(sun);
  const S = R.skyU; S.uZen.value.set(...o.zen); S.uHor.value.set(...o.hor); S.uGnd.value.set(...(o.gnd || o.hor)); S.uGlow.value.set(...(o.glow || [0, 0, 0])); S.uDisk.value.set(...(o.disk || [0, 0, 0]));
  S.uSkyK.value.set(...(o.k || [3.2, 6, 5, 9])); S.uStar.value.set(o.stars || 0, o.diskSize || .9998, o.moon || 0, R.quality.clouds > 1024 ? 26 : 16); S.uAur.value.set(o.aurora || 0, 0, ...(o.auroraAt || [0, 0]));
  const c = o.clouds; S.uCloudK.value.set(c ? 1 : 0, (c?.drift ?? .0006), c?.fade ?? 1, 0);
  skyTones(R, o, sun); S.uClouds.value = R.blank; if (c) S.uClouds.value = yield* bakeClouds(R, o);
}
// the clouds of a sky, painted into a picture of their own, a strip at a time. own: the sky they belong to when it is not the one that shows (skies.js)
export function* bakeClouds(R, o, own) {
  const c = o.clouds, V3 = a => new THREE.Vector3(...a), v = a => ({ value: a }), K = own ? { uZen: v(V3(own.zen)), uHor: v(V3(own.hor)), uGnd: v(V3(own.gnd)), uGlow: v(V3(own.glow)), uDisk: v(V3(own.disk)), uSkyK: v(new THREE.Vector4(...own.k)), uStar: R.skyU.uStar, uAur: R.skyU.uAur, uClouds: v(R.blank), uCloudK: R.skyU.uCloudK, uSunDir: v(V3(own.sun)) } : { ...R.skyU, uSunDir: R.U.uSunDir };
  {
    const W = R.quality.clouds, H = W >> 2, rt = R.own(new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping }));
    const m = R.fsMaterial(COMMON + SKY + NOISE3 + /* glsl */`in vec2 vUv; out vec4 o; uniform vec4 uC,uD; uniform vec3 uLit,uDark;
      float dens(vec3 p,float lo){ float h=(p.y-1.1)/uD.x; if(h<0.||h>1.) return 0.; vec3 q=p*vec3(uC.z,uC.z*1.25,uC.z*uD.y)+uC.w; float a=n3(q)*.5+n3(q*2.03+3.1)*.25+n3(q*4.1+1.7)*.125; float b=lo>.5?.055:(n3(q*8.3)*.0625+n3(q*17.1)*.034+n3(q*34.)*.018); float big=n3(q*.27+9.)*.55+.45; float prof=smoothstep(0.,.10,h)*(1.-smoothstep(.25,1.,h)*.55); float d=(a+b)*big*1.32*prof-(1.-uC.x); return clamp(d*uC.y,0.,1.); }
      void main(){ float az=vUv.x*6.2831853; float y=vUv.y*vUv.y; float r=sqrt(max(0.,1.-y*y)); vec3 d=vec3(cos(az)*r,max(y,.004),sin(az)*r); float t0=1.1/d.y,t1=(1.1+uD.x)/d.y; t1=min(t1,t0+7.); vec3 L=normalize(vec3(uSunDir.x,max(uSunDir.y,.12),uSunDir.z)); float mu=dot(d,L); float ph=.55+.9*pow(clamp(mu*.5+.5,0.,1.),5.)+1.7*pow(clamp(mu,0.,1.),22.);
        if(t0>46.){ o=vec4(0.,0.,0.,1.); return; } const int N=44; float dt=(t1-t0)/float(N),j=ign(gl_FragCoord.xy); vec3 S=vec3(0.); float T=1.; for(int i=0;i<N;i++){ if(T<.02) break; vec3 p=d*(t0+(float(i)+j)*dt); float a=dens(p,0.); if(a<=0.) continue; float l=0.; for(int k=1;k<=5;k++) l+=dens(p+L*(.07*float(k*k)*.55+.03),step(2.5,float(k)))*(.05+.045*float(k)); float sh=exp(-l*7.)*.8+exp(-l*1.7)*.2; float pw=1.-exp(-a*6.); float hh=(p.y-1.1)/uD.x; vec3 c=uLit*sh*ph*mix(.6,1.,pw)+uDark*(.55+.6*hh); float e=exp(-a*dt*9.*uD.z); S+=T*(1.-e)*c; T*=e; }
        float f=exp(-t0*.055*uD.w); S=mix(skyBase(d)*(1.-T),S,f); o=vec4(S,T); }`, { ...K, uN3: { value: noise3(R) }, uC: { value: new THREE.Vector4(c.cover ?? .5, c.sharp ?? 5, c.scale ?? .55, c.seed ?? 3.3) }, uD: { value: new THREE.Vector4(c.tall ?? 1.4, c.streak ?? 1, c.thick ?? 1, c.haze ?? 1) }, uLit: { value: V3(c.lit || [2.4, 2.3, 2.1]) }, uDark: { value: V3(c.dark || [.45, .55, .72]) } });
    if (R.ready) yield* R.ready(m); const r = R.renderer, strips = R.quality.strips || 12; for (let i = 0; i < strips; i++) { R.fsMesh.material = m; rt.scissorTest = true; rt.scissor.set(0, Math.floor(H * i / strips), W, Math.ceil(H / strips) + 1); r.setRenderTarget(rt); r.render(R.fsScene, R.fsCam); yield; } rt.scissorTest = false; m.uniforms.uN3.value.dispose(); m.dispose(); return rt.texture;
  }
}
// what the sky gives to a surface facing up, toward the sun, and away from it
function skyTones(R, o, sun) { const t = tones(o, sun), u = R.U; u.uSkyUp.value.set(...t[0]); u.uSkySide.value.set(...t[1]); u.uSkyBack.value.set(...t[2]); }
export function tones(o, sun) {
  const k = o.k || [3.2, 6, 5, 9], g = o.glow || [0, 0, 0], c = o.clouds, cv = c ? Math.min(.8, (c.cover ?? .5) * .9) : 0, dk = c?.dark || [.45, .55, .72], lt = c?.lit || [2.4, 2.3, 2.1];
  const base = d => { const h = Math.max(d[1], 0), e = 1 - Math.exp(-h * k[0]), m = Math.max(0, d[0] * sun.x + d[1] * sun.y + d[2] * sun.z), l = Math.hypot(d[0], d[2]) || 1, sl = Math.hypot(sun.x, sun.z) || 1, az = Math.max(0, (d[0] * sun.x + d[2] * sun.z) / l / sl * .5 + .5), q = m ** k[1] * .55 + m ** (k[1] * 7) * .6 + az ** 4 * Math.exp(-h * k[2]) * .6; return [0, 1, 2].map(i => { const s = o.hor[i] + (o.zen[i] - o.hor[i]) * e + g[i] * q; return s * (1 - cv) + cv * (dk[i] * .8 + lt[i] * .28); }); };
  const E = N => { const s = [0, 0, 0]; let w = 0; for (let i = 0; i < 220; i++) { const y = (i + .5) / 220, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = [Math.cos(a) * r, y, Math.sin(a) * r], n = Math.max(0, d[0] * N[0] + d[1] * N[1] + d[2] * N[2]); if (n <= 0) continue; const b = base(d); w += n; for (let e = 0; e < 3; e++) s[e] += b[e] * n; } return s.map(v => v / w); };
  const l = Math.hypot(sun.x, sun.z) || 1, gain = o.ambient ?? 1; return [[0, 1, 0], [sun.x / l * .94, .34, sun.z / l * .94], [-sun.x / l * .94, .34, -sun.z / l * .94]].map(N => E(N).map(v => v * gain));
}
export function skyDome(R) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthWrite: false, depthFunc: THREE.LessEqualDepth, uniforms: { ...R.skyU, uSunDir: R.U.uSunDir, uTime: R.U.uTime, uWind: R.U.uWind, uGain: R.U.uGain, uSkyGain: R.U.uSkyGain },
    vertexShader: 'out vec3 vD; void main(){ vec3 r=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.); vD=r*mat3(viewMatrix); gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: COMMON + SKY + /* glsl */`in vec3 vD; out vec4 o; uniform float uGain,uSkyGain;
      float star(vec3 d){ vec3 a=abs(d); vec2 q=a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z; q=q*90.; vec2 i=floor(q); vec2 r=h22(i+floor(a.y*0.)+(a.x>a.z?31.:0.)); float l=length(fract(q)-.15-.7*r); float m=pow(h21(i+7.),14.); return m*smoothstep(.16,.0,l)*(.7+.3*sin(uTime*(2.+5.*r.x)+r.y*40.)); }
      // curtains of light: folds in a winding line far up, each drawn out along the way you look, with rays that shift. uAur: strength, flare (more violet), and which part of the pattern is overhead
      vec3 aurora(vec3 d){ if(d.y<.015) return vec3(0.); vec3 c=vec3(0.); float j=ign(gl_FragCoord.xy),tm=uTime*.020; vec2 sw=vec2(.20*sin(tm*1.6),.13*sin(tm*1.1)); float N=max(uStar.w,8.); for(float i=0.;i<N;i++){ float h=(i+j)/N; float t=(1.+h*h*1.25)/(d.y+.085); vec2 q=vec2(d.x,d.z)*t*.30+uAur.zw; float m=vn(q*.62+vec2(0.,3.)+sw)*3.1+vn(q*1.7-vec2(0.,1.)-sw*1.9)*.95+.22*vn(q*5.+tm*3.); float r=abs(fract(m+q.y*.30)-.5)*2.; float band=smoothstep(.62,1.,r); band*=band; if(band<.003) continue; float ray=.16+1.05*pow(vn(vec2(m*19.+q.x*8.,uTime*.20)),1.7)*(.45+1.1*vn(vec2(m*53.+q.x*19.,uTime*.45))); float e=band*ray*exp(-h*2.9)*smoothstep(0.,.07,h); c+=e*mix(vec3(.10,1.,.46),mix(vec3(.10,.62,.95),vec3(.72,.18,.95),smoothstep(.35,.9,h)),smoothstep(.10+.25*(1.-uAur.y),.75,h)); } return c/N*2.1*smoothstep(.015,.20,d.y)*(.30+1.05*smoothstep(.25,.75,vn(d.xz*1.25+vec2(0.,7.)+sw))); }
      void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d); float up=smoothstep(-.02,.10,d.y); if(uStar.x>0.&&d.y>0.) c+=star(d)*uStar.x*up; if(uAur.x>0.) c+=aurora(d)*uAur.x;
        float m=dot(d,uSunDir); 
        if(uStar.z>.5){ float a=acos(clamp(m,-1.,1.)); float R=.031; if(a<R*1.1){ vec3 t=normalize(cross(uSunDir,vec3(0.,1.,0.))),b=cross(t,uSunDir); vec2 q=vec2(dot(d,t),dot(d,b))/R; float l=length(q); float mar=fbm(q*2.3+4.)*.5+fbm(q*6.+9.)*.25; c=mix(c,uDisk*(.55+.75*mar)*(1.-.35*l*l),smoothstep(1.,.95,l)); } }
        else c+=uDisk*smoothstep(uStar.y,uStar.y+.00012,m);
        if(uCloudK.x>0.&&d.y>-.004){ float az=atan(d.z,d.x)/6.2831853+uTime*uCloudK.y*.16; vec4 k=textureGrad(uClouds,vec2(az,sqrt(max(d.y,0.))),vec2(0.),vec2(0.)); c=c*mix(1.,k.a,uCloudK.z)+k.rgb*uCloudK.z; }
        o=vec4(min(c*uGain*uSkyGain,vec3(40.)),0.); }` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 60; me.userData.sky = true; return me;
}
