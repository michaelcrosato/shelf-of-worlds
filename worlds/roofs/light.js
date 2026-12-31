// Light over the roofs. The sky is the big soft lamp; it sinks from dusk to night and back in about twenty minutes. Lamps, windows and signs
// do the warm light: every lamp is poured into the engine's light grid here (with the roofs in the way), and the shaders get four things of
// their own: windows with rooms behind them for the whole city, wet patches that mirror the signs, soft shadows under people, and the wave.
import { THREE } from '../../engine/world.js';
import { FACADE_MAIN } from '../../engine/gfx/rooms.js';
import { LAYER } from '../../engine/gfx/geo.js';
import { CLOCK, STREET, height } from './plan.js';
const { max, min, floor, ceil, hypot, sqrt, sin, PI, exp } = Math, V3 = (a = [0, 0, 0]) => new THREE.Vector3(...a), V4 = (a = [0, 0, 0, 0]) => new THREE.Vector4(...a), u = value => ({ value }), sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
export const SUN = [-.40, .055, -.91];
// what each hour looks like: [dusk, night]
const HOURS = { zen: [[.013, .040, .150], [.0062, .0120, .040]], hor: [[.052, .118, .232], [.034, .044, .085]], gnd: [[.060, .070, .110], [.030, .030, .045]], glow: [[.92, .36, .035], [.15, .062, .040]] };

export const NU = 6, UN = { uNight: u(0), uWv: u(V4([CLOCK.x, CLOCK.z, -1, -1])), uWc: u(V3([.2, 1.0, .85])), uBody: u(Array.from({ length: NU }, () => V4([0, -999, 0, 0]))), uSg: u(null), uSgP: u(Array.from({ length: 6 }, () => V4([0, -999, 0, 0]))), uSgU: u(Array.from({ length: 6 }, () => V4([1, 0, 1, 1]))), uSgC: u(Array.from({ length: 6 }, () => V4([0, 0, 0, 0]))), uBrk: u(0) };
const HEAD = /* glsl */`uniform float uNight,uBrk; uniform vec4 uWv; uniform vec3 uWc;
// the wave: lights inside the first ring turn to one colour, and back again inside the second
vec3 wave(vec3 c, vec3 p){ if(uWv.z<0.) return c; float d=length(p.xz-uWv.xy)+(p.y-20.)*.3,k=smoothstep(uWv.z,uWv.z-14.,d)*(1.-smoothstep(uWv.w,uWv.w-22.,d)); float e=smoothstep(uWv.z-22.,uWv.z-6.,d)*smoothstep(uWv.z,uWv.z-6.,d); return mix(c,uWc*lum(c)*1.7,k)*(1.+e*1.6); }
`;
const BLOB = /* glsl */`uniform vec4 uBody[${NU}]; float blob(vec3 p, vec3 n){ float s=1.; for(int i=0;i<${NU};i++){ vec4 b=uBody[i]; float h=b.y-p.y; if(h<-.4||h>5.) continue; vec2 d=p.xz-b.xz; float r=.10+.10*max(h,0.); s*=1.-.78*b.w*exp(-dot(d,d)/(r*2.2))/(1.+max(h,0.)*.9)*(.35+.65*max(n.y,0.)); } return s; }
`;
// windows for the whole city. The wall's uv runs one unit for every 8 x 8 windows. aFx: g how many are lit, r a number of its own, m which kind of wall
const CITY = /* glsl */`
  float facW=0.; vec3 glo=vec3(0.); if(abs(vLayer-uFac)<.5){ float sty=floor(vFx.z*8.+.5),lit=vFx.x,own=vFx.y*40.+20.; vec2 q=vUv*8.,c=floor(q),f=q-c,fw=max(fwQ*8.,vec2(1e-3)); float far=smoothstep(.16,.75,max(fw.x,fw.y));
    vec2 lo=sty<.5?vec2(.27,.24):sty<1.5?vec2(.045,.20):sty<2.5?vec2(.16,.10):vec2(.30,.20),hi=sty<.5?vec2(.73,.80):sty<1.5?vec2(.955,.90):sty<2.5?vec2(.84,.90):vec2(.70,.86);
    vec2 a=smoothstep(lo-fw*.6,lo+fw*.6,f)*smoothstep(hi+fw*.6,hi-fw*.6,f); float cov=(hi.x-lo.x)*(hi.y-lo.y); facW=mix(a.x*a.y,cov,smoothstep(.45,1.1,max(fw.x,fw.y)));
    // the wall itself: brick courses, blocks or panels close to, plain further off
    vec3 bk=texture(uAlb,vec3(vUv*vec2(10.6,13.),sty>.5&&sty<1.5?uBrk+1.:uBrk)).rgb; vec4 bn=texture(uNrm,vec3(vUv*vec2(10.6,13.),sty>.5&&sty<1.5?uBrk+1.:uBrk)); float up=smoothstep(${(STREET).toFixed(1)},4.,vP.y);
    vec3 wa=vCol.rgb*mix(vec3(.62),bk*bk*1.55,sty>2.5?.35:.85)*(.55+.55*up)*(.82+.30*vn(vec2(vP.x+vP.z,vP.y*.3)*.5)); wa*=1.-.35*smoothstep(.60,.05,vn(vec2((vP.x+vP.z)*1.7,vP.y*.12)))*smoothstep(.1,.0,abs(f.x-.5)-.18); Nb=normalize(N+(Nb-N)*.0+vec3(bn.r-.5,0.,bn.g-.5)*.35*(1.-far)); 
    float sill=smoothstep(.030,.012,abs(f.y-lo.y+.022))*step(lo.x-.04,f.x)*step(f.x,hi.x+.04)*(1.-far)*step(sty,.5); wa=mix(wa,vCol.rgb*.9+.03,sill);
    // who is in: by rooms of one to three windows, more of them as it gets dark
    vec3 cw=vec3(c,own); float wide=1.+floor(h21(vec2(c.y*3.1,own))*2.6); vec2 rid=vec2(floor((c.x+floor(h21(vec2(c.y,own+4.))*3.))/wide),c.y); float r1=h21(rid*vec2(1.31,2.17)+own),r2=h21(rid*vec2(3.7,1.13)+own*1.7+5.),r3=h21(c*1.9+own+2.);
    float share=lit*(sty>.5&&sty<1.5?mix(.95,.62,uNight):mix(.62,1.06,sin(uNight*2.6+.35))),on=step(r1,share); vec3 warm=r2<.62?vec3(1.,.52,.19):r2<.80?vec3(1.,.68,.36):r2<.88?vec3(.55,.74,1.):r2<.94?vec3(1.,.42,.30):vec3(.95,.86,.70); if(sty>.5&&sty<1.5) warm=r2<.7?vec3(.98,.86,.64):vec3(.78,.90,1.);
    float tv=step(.80,r2)*step(r2,.88); float pw=(.35+1.15*r2*r2+.5*r3)*(1.+tv*.35*sin(uTime*(3.+r1*5.)+r1*40.)*step(.4,fract(uTime*.7+r1*9.)));
    // near: a room behind the glass, set back in the wall
    vec3 mean=warm*pw*on*(sty>.5&&sty<1.5?.42:.80); if(far<.98&&facW>.002){ vec3 Nh=normalize(vec3(N.x,1e-4,N.z)),Tn=normalize(cross(vec3(0.,1.,0.),Nh)),d=-V; vec3 dl=vec3(dot(d,Tn),d.y,max(-dot(d,Nh),.06)); vec2 cell=vec2(2.7,3.3); vec2 g=f+dl.xy/dl.z*.16/cell; bool rev=g.x<lo.x||g.x>hi.x||g.y<lo.y||g.y>hi.y; vec3 near=vec3(0.),em=vec3(0.);
      if(rev){ near=wa*(g.y>hi.y?.28:g.y<lo.y?1.0:.62); em=mean*.10*step(g.y,hi.y); } else { vec2 w01=(g-lo)/(hi-lo); float fr=min(min(w01.x,1.-w01.x)*(hi.x-lo.x)*2.7,min(w01.y,1.-w01.y)*(hi.y-lo.y)*3.3);
    float bar=min(fr-.055,sty<.5?abs(w01.y-.52)*1.85-.03:sty<1.5?9.:min(abs(fract(w01.x*3.)-.5)*.6-.02+0.,abs(fract(w01.y*4.)-.5)*.6-.02)); if(sty>1.5) bar=min(fr-.05,min(.5-abs(fract(w01.x*3.)-.5)-.035,.5-abs(fract(w01.y*4.)-.5)-.035)); float fm=smoothstep(.012,-.012,bar);
        vec2 p=vec2((mod(c.x+floor(h21(vec2(c.y,own+4.))*3.),wide)+g.x)*2.7,g.y*3.3); float W=wide*2.7,H=3.1,D=3.2+3.*r3; vec3 iv=1./(dl+vec3(lessThan(abs(dl),vec3(1e-3)))*2e-3); float tx=((dl.x>0.?W:0.)-p.x)*iv.x,ty=((dl.y>0.?H:0.)-p.y)*iv.y,tz=D*iv.z,t=min(tx,min(ty,tz)); vec3 h=vec3(p,0.)+dl*t; float r4=fract(r1*17.3);
    vec3 wl=r4<.3?vec3(.74,.62,.46):r4<.55?vec3(.52,.60,.58):r4<.8?vec3(.72,.50,.38):vec3(.70,.68,.62); if(sty>.5&&sty<1.5) wl=vec3(.72,.72,.68);
        vec3 al=t==ty?(dl.y>0.?vec3(.86):vec3(.42,.28,.17)):wl*(t==tz?1.:.82); if(t==tz){ float px=h.x-W*(.25+.5*r2); if(abs(px)<.42&&abs(h.y-1.7)<.32) al=mix(vec3(.15),vec3(.9,.75,.5),step(.36,max(abs(px),abs(h.y-1.7)*1.3))); if(h.y<.95&&abs(h.x-W*fract(r1*7.))<.9) al=vec3(.20,.13,.10); }
        vec3 lp=vec3(W*.5,H-.45,D*.5); float ld=length(h-lp); vec3 lg=mean*(.30+1.5/(.5+ld*ld)); em=al*lg*1.05+vec3(.004,.006,.010); if(t==ty&&dl.y>0.&&length(h.xz-lp.xz)<.34) em+=mean*2.6;
        // somebody, a lampshade, a plant, blinds and curtains
        { float z=D*.42; vec2 s=p+dl.xy*iv.z*z; if(z<t*dl.z+.01&&on>.5){ float px=s.x-W*(.2+.6*fract(r2*9.)); if(fract(r1*23.)<.30){ float b=min(length((vec2(px,s.y-1.52))*vec2(1.1,1.))-.13,max(abs(px)-.21-.05*s.y*.2,abs(s.y-.75)-.62)); em=mix(em,mean*vec3(.09,.07,.07),smoothstep(.03,-.03,b)); } else if(fract(r1*23.)<.55){
    float b=max(abs(px)-(.24-.12*(s.y-1.45)),abs(s.y-1.55)-.15); em=mix(em,mean*3.2,smoothstep(.03,-.03,b)); } } }
        float bl=fract(r3*7.7); if(bl<.34&&w01.y>1.-bl*2.3) em=mean*vec3(.50,.44,.36)*(.7+.3*step(.5,fract(w01.y*14.)))*.8; else if(bl>.55){ float cu=min(w01.x,1.-w01.x)-(.10+.16*fract(r3*31.)); em=mix(em,mean*mix(vec3(.62,.42,.30),vec3(.50,.55,.60),step(.5,fract(r3*51.)))*(.55+.25*sin(w01.x*70.)),smoothstep(.02,-.02,cu)); }
        near=vec3(.012,.014,.018); em=mix(em,mean*.05,fm); near=mix(near,vCol.rgb*.35+.02,fm); if(fm<.5) facW=max(facW,.001); }
      glo=mix(em,mean*.55,far); alb=mix(wa,mix(near,vec3(.018,.022,.030),far),facW); rough=mix(.86,rev?.8:.07,facW); } else { glo=mean*.55; alb=mix(wa,vec3(.020,.024,.032),facW); rough=mix(.86,.18,facW); }
    // far off: small windows run together, so a few bright ones are kept at a size a pixel can hold
    if(far>.02){ float k=exp2(max(0.,floor(log2(max(fw.x,fw.y)*1.6)))); vec2 cc=floor(q/k); float hh=h21(cc*1.7+own),h3=h21(cc*2.3+own+9.); float spark=step(hh,min(.92,share*(.72+.12*k)))*(.35+1.3*h3*h3)/(1.+.22*(k-1.)); vec3 w2=h3<.7?vec3(1.,.64,.32):h3<.85?vec3(.70,.82,1.):vec3(1.,.80,.56); glo=mix(glo,w2*spark*.62,far); }
    glo*=facW; glo+=vCol.rgb*vec3(1.,.55,.25)*.30*exp(-(vP.y-(${STREET.toFixed(1)}))*.13)*(1.-facW*.7); if(vFx.z>.93) glo*=.2; metal=0.; }
`;
// wet patches: flat dark mirrors in the low places of a roof, with the lit signs in them
const WET = /* glsl */`
  float pud=0.; if(N.y>.92){ float w=vn(vP.xz*.21+7.)*.62+vn(vP.xz*.63)*.26+vn(vP.xz*2.1)*.12; pud=smoothstep(.515,.550,w+(.55-A.a)*.05); float film=smoothstep(.38,.54,w); alb*=mix(1.,.66,film)*mix(1.,.42,pud); rough=mix(mix(rough,rough*.52,film),.03,pud); vec2 rp=vec2(vn(vP.xz*5.+uTime*.6),vn(vP.zx*5.-uTime*.5))-.5; rp*=.012;
    // rings where feet came down
    if(pud>.02) for(int i=0;i<6;i++){ vec4 r=uDrip[i]; float age=uTime-r.z; if(age<0.||age>2.2) continue; vec2 k=vP.xz-r.xy; float l=length(k),q=l-age*.95; rp+=k/(l+.01)*sin(q*34.)*exp(-abs(q)*7.)*exp(-age*1.9)*r.w*.16; } Nb=normalize(mix(Nb,N+vec3(rp.x,0.,rp.y),pud)); }
`;
const SIGNS = /* glsl */`uniform sampler2D uSg; uniform vec4 uSgP[6],uSgU[6],uSgC[6];
vec3 signs(vec3 p, vec3 r, float ro){ vec3 s=vec3(0.); for(int i=0;i<6;i++){ vec4 P=uSgP[i],U=uSgU[i],C=uSgC[i]; if(P.w<=0.) continue; vec3 n=vec3(-U.y,0.,U.x); float dn=dot(r,n); if(abs(dn)<.02) continue; float t=dot(P.xyz-p,n)/dn; if(t<0.||t>140.) continue; vec3 h=p+r*t-P.xyz; vec2 q=vec2(dot(h,vec3(U.x,0.,U.y))/U.z,h.y/U.w);
    vec2 e=abs(q); float sp=.08+ro*3.; if(e.x>1.+sp||e.y>1.+sp) continue; vec2 uv=(vec2(mod(float(i),2.),floor(float(i)*.5))+clamp(q*.5+.5,.01,.99))/vec2(2.,3.); s+=textureLod(uSg,uv,1.+ro*7.).rgb*C.rgb*smoothstep(1.+sp,1.,max(e.x,e.y)); } return s; }
`;
const swap = (f, a, b) => { if (!f.includes(a)) throw new Error('light.js: the shader has changed near ' + a.slice(0, 50)); return f.replace(a, () => b); };
// called for every surface as it is made. o.facade: the city's walls; o.wet: roofs that hold water; o.crowd: people
export function dress(m, o) {
  let f = m.fragmentShader; Object.assign(m.uniforms, { uNight: UN.uNight, uWv: UN.uWv, uWc: UN.uWc, uBrk: UN.uBrk }); let head = HEAD; if (o.facade !== undefined) f = swap(f, FACADE_MAIN, CITY); if (!o.crowd) { m.uniforms.uBody = UN.uBody; head += BLOB; } if (o.wet) { Object.assign(m.uniforms, { uDrip: UN.uDrip, uSg: UN.uSg, uSgP: UN.uSgP, uSgU: UN.uSgU, uSgC: UN.uSgC }); head += SIGNS + 'uniform vec4 uDrip[6];\n'; }
  f = swap(f, 'void main(){', head + 'void main(){'); f = f.includes('e=volE(vP,Nb);') ? swap(f, 'e=volE(vP,Nb);', 'e=wave(volE(vP,Nb),vP);') : f; const glow = o.facade !== undefined ? 'col+=wave(glo,vP);' : 'col+=wave(vCol.rgb*A.rgb*vFx.x,vP);'; f = o.cut ? swap(f, 'col+=alb*vFx.x;', 'col+=wave(alb*vFx.x,vP);') : swap(f, 'col+=vCol.rgb*A.rgb*vFx.x;', glow);
  if (!o.crowd) { f = swap(f, 'e*=vCol.a; col+=dif*e; amb=lum(dif*e);', 'float bl=blob(vP,N); e*=vCol.a*bl; col+=dif*e; amb=lum(dif*e);'); f = f.includes('e*=vCol.a; vec3 H=normalize(ld+V);') ? swap(f, 'e*=vCol.a; vec3 H=normalize(ld+V);', 'e*=vCol.a*mix(1.,blob(vP,N),.6); vec3 H=normalize(ld+V);') : f; }
  if (o.wet) { f = swap(f, 'vec3 F0=mix(vec3(.04),alb,metal);', WET + 'vec3 F0=mix(vec3(.04),alb,metal);'); f = swap(f, 'vec3 dif=alb*(1.-metal)', '/* still water looks brighter than it should: that is what makes a night street */ F=mix(F,vec3(.26+.74*pow(1.-nv,2.4)),pud); vec3 dif=alb*(1.-metal)'); f = swap(f, 'vec3 env=textureLod(uEnv,', 'if(rough<.5&&N.y>.9) col+=F*wave(signs(vP,R,rough),vP)*1.1;\n  R=normalize(mix(R,vec3(R.x,R.y*.34+.012,R.z),pud)); /* a puddle holds the skyline even when you look down into it */\n  vec3 env=textureLod(uEnv,'); }
  m.fragmentShader = f;
}

// ---- the lamps, poured into the grid: how much light goes through every two metres of air, and from where
//   l: { p: [x, y, z], c: [r, g, b], i: how bright, reach, n: which way it shines (all ways if left out) }
export function* pour(W, lamps) {
  const R = W.R, C = 2, org = [-157, -7, -137], N = [158, 21, 136], [nx, ny, nz] = N, n = nx * ny * nz, E = new Float32Array(n * 12); const top = new Float32Array((nx + 1) * (nz + 1)); for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) top[k * nx + i] = height(org[0] + i * C, org[2] + k * C);
    const roof = (x, z) => { const i = Math.round((x - org[0]) / C), k = Math.round((z - org[2]) / C); return i < 0 || k < 0 || i >= nx || k >= nz ? -99 : top[k * nx + i]; }; yield;
  let c = 0; for (const l of lamps) {
    const [x, y, z] = l.p, rc = l.reach || 11, r2 = rc * rc; for (let k = max(0, ceil((z - rc - org[2]) / C)); k <= min(nz - 1, floor((z + rc - org[2]) / C)); k++) for (let j = max(0, ceil((y - rc - org[1]) / C)); j <= min(ny - 1, floor((y + rc - org[1]) / C)); j++) for (let i = max(0, ceil((x - rc - org[0]) / C)); i <= min(nx - 1, floor((x + rc - org[0]) / C)); i++) {
      const X = org[0] + i * C, Y = org[1] + j * C, Z = org[2] + k * C; let dx = x - X, dy = y - Y, dz = z - Z; const d2 = dx * dx + dy * dy + dz * dz; if (d2 > r2) continue; if (Y < top[k * nx + i] - 1.2) continue; let shut = 0; for (const t of [.35, .7]) if (Y + dy * t < roof(X + dx * t, Z + dz * t) - .6) { shut = 1; break; }
        if (shut) continue; const d = sqrt(d2) || .01; let e = l.i / (d2 + 1.3) * (1 - (d2 / r2) ** 2); dx /= d; dy /= d; dz /= d; if (l.n) { const q = -(l.n[0] * dx + l.n[1] * dy + l.n[2] * dz); e *= q > 0 ? .12 + .88 * q : .05; }
      const o = ((k * ny + j) * nx + i) * 12; for (let a = 0; a < 3; a++) { const v = e * l.c[a]; E[o + a * 4] += v; E[o + a * 4 + 1] += v * dx; E[o + a * 4 + 2] += v * dy; E[o + a * 4 + 3] += v * dz; } }
    if (++c % 60 === 0) yield;
  }
  // cells inside a building take a little from beside them, so that the foot of a wall is never black
  const H = THREE.DataUtils.toHalfFloat, U = R.U, vol = []; for (let q = 0; q < 4; q++) { const t = R.own(new THREE.Data3DTexture(new Uint16Array(n * 4), nx, ny, nz)); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter;
      t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; vol.push(t); } const a = vol.map(t => t.image.data);
  for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { const o = i * 12 + q * 4; if (E[o] === 0) continue; for (let e = 0; e < 4; e++) a[q][i * 4 + e] = H(E[o + e]); a[3][i * 4 + q] = H(E[o]); } yield;
  for (const t of vol) t.needsUpdate = true; U.uVolR.value = vol[0]; U.uVolG.value = vol[1]; U.uVolB.value = vol[2]; U.uVolC.value = vol[3]; U.uVolOrg.value.set(org[0] - C / 2, org[1] - C / 2, org[2] - C / 2); U.uVolInv.value.set(1 / (nx * C), 1 / (ny * C), 1 / (nz * C));
}

// ---- pictures of the lit signs, for the wet patches to mirror. list: [{ at: [x, y, z], dir: [x, z] along it, w, h: half sizes, mesh, power }]
export function mirrorSigns(W, list) {
  const R = W.R, r = R.renderer, rt = R.own(new THREE.WebGLRenderTarget(512, 384, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false })),
      mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: 'in vec4 aCol,aFx; out vec3 c; void main(){ c=aCol.rgb*aCol.rgb*2.*aFx.y*aFx.y*16.; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
        fragmentShader: 'precision highp float; in vec3 c; out vec4 o; void main(){ o=vec4(min(c,vec3(6.)),1.); }', depthTest: false }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60), sc = new THREE.Scene(); sc.overrideMaterial = mat; r.setRenderTarget(rt); r.setClearColor(0, 1); r.clear();
  list.slice(0, 6).forEach((s, i) => { const [ax, az] = s.dir; UN.uSgP.value[i].set(...s.at, 1); UN.uSgU.value[i].set(ax, az, s.w, s.h); UN.uSgC.value[i].set(...(s.power || [1, 1, 1]), 1); cam.left = -s.w; cam.right = s.w; cam.top = s.h; cam.bottom = -s.h; cam.position.set(s.at[0] - az * 20, s.at[1], s.at[2] + ax * 20);
      cam.up.set(0, 1, 0); cam.lookAt(...s.at); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sc.clear(); for (const g of [].concat(s.mesh)) sc.add(new THREE.Mesh(g.geometry, mat)); rt.viewport.set((i % 2) * 256, floor(i / 2) * 128, 256, 128); rt.scissor.copy(rt.viewport); rt.scissorTest = true; r.setRenderTarget(rt); r.render(sc, cam); for (const g of [].concat(s.mesh)) g.geometry.dispose(); /* made for this one picture: given back at once, or every visit leaves them behind */ }); mat.dispose();
  for (let i = list.length; i < 6; i++) UN.uSgP.value[i].w = 0; rt.viewport.set(0, 0, 512, 384); rt.scissorTest = false; r.setRenderTarget(rt); r.setRenderTarget(null); UN.uSg.value = rt.texture;
}

// ---- the hours. k: 0 dusk, 1 night
export class Evening {
  constructor(W) { this.W = W; this.t = 0; this.len = 1200; this.k = -1; const U = W.R.U; this.base = { up: U.uSkyUp.value.clone(), side: U.uSkySide.value.clone(), back: U.uSkyBack.value.clone() }; this.hz = W.R.mHaze.uniforms; this.h0 = { c: this.hz.uHzCol.value.clone(), s: this.hz.uHzSun.value.clone() }; this.ring = -1; this.set(0); this.k = -1; }
  // seconds since the evening began: down to night in ten minutes, a while there, and back
  at() { const u = (this.t % this.len) / this.len; return sm(.5 - .5 * Math.cos(u * 2 * PI)); }
  set(k) {
    if (Math.abs(k - this.k) < .0015) return; this.k = k; const R = this.W.R, S = R.skyU, U = R.U, mix = (o, [a, b], q = k) => o.set(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q); UN.uNight.value = k; mix(S.uZen.value, HOURS.zen); mix(S.uHor.value, HOURS.hor);
      mix(S.uGnd.value, HOURS.gnd); mix(S.uGlow.value, HOURS.glow, sqrt(k)); S.uStar.value.x = 1.5 * sm(k * 1.3 - .1); S.uCloudK.value.z = 1 - .78 * k;
    const b = this.base, tint = [1 - .52 * k, 1 - .56 * k, 1 - .46 * k]; for (const [q, v] of [['uSkyUp', b.up], ['uSkySide', b.side], ['uSkyBack', b.back]]) U[q].value.set(v.x * tint[0], v.y * tint[1], v.z * tint[2]); U.uSunCol.value.set(.26 * (1 - k) ** 2, .095 * (1 - k) ** 2, .04 * (1 - k) ** 2);
      U.uEnvOn.value = 1 - .55 * k; const z = 1 - .58 * k; this.hz.uHzCol.value.copy(this.h0.c).multiplyScalar(z); this.hz.uHzSun.value.set(this.h0.s.x * (1 - .85 * k), this.h0.s.y * (1 - .85 * k), this.h0.s.z * (1 - .85 * k), this.h0.s.w);
  }
  update(dt) {
    // the evening goes its own slow way; under another sky it waits, and only the windows are told how late it is
    const own = !(this.W.other > 0); if (own) this.t += dt; if (own) this.set(this.hold ?? this.at()); const W = this.W, B = UN.uBody.value, me = W.me, c = W.R.camera.position, L = W.crowd.people; B[0].set(me.x, me.y, me.z, me.visible === false ? 0 : 1); this.n = (this.n || 0) + 1;
      if (this.n % 10 === 1) { this.near = L.filter(p => p !== me && p.visible && !p.ghost).map(p => [hypot(p.x - c.x, p.z - c.z, p.y - c.y), p]).filter(q => q[0] < 40).sort((a, b) => a[0] - b[0]).slice(0, NU - 1).map(q => q[1]); } for (let i = 1; i < NU; i++) { const p = this.near?.[i - 1]; if (p) B[i].set(p.x, p.y, p.z, 1); else B[i].set(0, -999, 0, 0); }
    // the wave: one ring goes out from the clock, and half a minute later another brings the colours back
    if (this.ring >= 0) { this.ring += dt; const r1 = this.ring * 46, r2 = max(-1, (this.ring - 9.5) * 46); UN.uWv.value.set(CLOCK.x, CLOCK.z, r1, r2); if (r2 > 900) { this.ring = -1; UN.uWv.value.z = UN.uWv.value.w = -1; } }
  }
}
export const facadeLayer = () => LAYER.windows; void exp; void sin;
