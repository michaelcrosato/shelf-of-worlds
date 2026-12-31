// The shell of the room: floorboards, papered walls, the tall rainy window with its curtains and radiator, the door, the woven rug and the lanterns.
import { THREE } from '../../engine/world.js';
import { Geo, curve, sag, random } from '../../engine/gfx/geo.js';
import { ROOM, RUG, WINDOW, RULER, line } from './plan.js';
import { C, paint, wood, shade, pale, ribbon, disc, starShape, moonShape, lantern, letters, ruler } from './parts.js';
const { sin, cos, PI, abs, hypot, max, min } = Math;
export const WALL = [.225, .335, .355], TRIM = [.80, .75, .64];

export function* room(W) {
  const S = W.space, R = ROOM, rnd = random(11);
  // ---- floorboards, each one a real plank with worn edges, running to the window
  const f = new Geo(2); const wide = 2.95, n = Math.ceil((R.x1 - R.x0 + 4) / wide);
    for (let i = 0; i < n; i++) { const x = R.x0 - 2 + (i + .5) * wide; let z = R.z0 - 2 - rnd(0, 18);
    while (z < R.z1 + 2) { const len = rnd(20, 34), k = rnd(.74, 1.06), w = rnd(-.04, .05); f.set({ l: 'oak', c: [.80 * k + w, .72 * k, .66 * k - w * .5], u: .125 }); f.push(x, -.25, z + len / 2, PI / 2).box(len - .05, .5, wide - .05, .055, 99).pop();
    for (const e of [.7, len - .7]) for (const s of [-.8, .8]) { f.set(paint([.10, .08, .07], { m: .5 })); f.push(x + s, .001, z + e).cyl(.10, .10, .012, 8, 2).pop(); } z += len; } } W.add(f, { ground: true, cast: false, cells: [30, 34] }); yield 'Laying the floorboards';
  // ---- walls: paper with a small pattern of stars and moons, a rail, and a deep skirting board
  const w = new Geo(3), side = (len, x, z, ry, holes) => { w.push(x, 0, z, ry); const L = len / 2, H = R.top, put = (x0, x1, y0, y1) => { w.set({ l: 'card', c: WALL, u: .11, r: .02 }); w.patch([x0, y0, 0], [x1 - x0, 0, 0], [0, y1 - y0, 0], 60); };
    if (holes) { const [a, b, c, d] = holes; put(-L, a, 0, H); put(b, L, 0, H); put(a, b, 0, c); put(a, b, d, H); } else put(-L, L, 0, H);
    const open = (x, y) => holes && x > holes[0] - 1.6 && x < holes[1] + 1.6 && y > holes[2] - 2 && y < holes[3] + 1.8; let row = 0;
      for (let y = 8.4; y < H - 2; y += 4.6, row++) for (let i = -Math.floor(L / 5.4); i <= L / 5.4; i++) { const px = i * 5.4 + (row % 2) * 2.7; if (abs(px) > L - 1.4 || open(px, y)) continue; const q = (i * 7 + row * 5) % 6; w.set({ l: 'card', c: q === 1 ? [.62, .47, .24] : [.40, .47, .44], u: .3 }); w.push(px, y, .03, 0, 0, (q - 2.5) * .12);
      if (q % 3 === 1) w.extrude(moonShape(.62), .01, { back: false, sides: false }); else if (q % 3 === 2) { for (const [a, b] of [[0, 0], [.55, .3], [-.35, .5]]) w.push(a, b, 0).extrude(starShape(.17), .01, { back: false, sides: false }).pop(); } else w.extrude(starShape(.52), .01, { back: false, sides: false }); w.pop(); }
    // skirting: a profile pushed along the wall, with rails above
    const prof = (P, c, cut) => { w.set({ l: 'plastic', c, u: .2, r: .02 }); for (const [a, b] of cut || [[-L, L]]) for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i]; w.quad([a, p[1], p[0]], [b, p[1], p[0]], [b, q[1], q[0]], [a, q[1], q[0]], 40); } };
      prof([[.95, 0], [.95, 3.2], [.72, 3.5], [.72, 3.8], [.45, 4.1], [.30, 4.55], [0, 4.6]], TRIM); prof([[0, R.top - 2.6], [.5, R.top - 2.3], [.6, R.top - 1.6], [1.3, R.top - .7], [1.5, R.top]], TRIM); w.pop(); };
  side(80, 0, R.z0, 0, [WINDOW.x0, WINDOW.x1, WINDOW.y0, WINDOW.y1]); side(94, R.x0, 0, PI / 2); side(94, R.x1, 0, -PI / 2); side(80, 0, R.z1, PI); W.add(w, { cast: false, cells: [44, 48] });
  { const c = new Geo(4); c.set({ l: 'plastic', c: [.62, .60, .56], u: .06, r: .2 }); c.patch([R.x0, R.top, R.z0], [80, 0, 0], [0, 0, 94], 60); W.add(c, { cast: false }); }
  // what keeps the daylight out: the north wall, very tall, with the window cut in it. It is never drawn itself
  { const b = new Geo(5), q = WINDOW, bar = (x0, x1, y0, y1) => b.push((x0 + x1) / 2, (y0 + y1) / 2, R.z0 - .8).box(x1 - x0, y1 - y0, 1.2, 0).pop(); b.set(paint([1, 1, 1])); bar(-140, q.x0, -2, 260); bar(q.x1, 140, -2, 260); bar(q.x0, q.x1, -2, q.y0); bar(q.x0, q.x1, q.y1, 260); const m = W.add(b, { dens: 0 }); m.visible = false; }
  for (const [x, z, a, b] of [[0, R.z0 - 1, 84, 2], [0, R.z1 + 1, 84, 2], [R.x0 - 1, 0, 2, 98], [R.x1 + 1, 0, 2, 98]]) S.box(x, z, a, b, { y0: -2, y1: 60 }); yield 'Hanging the wallpaper';
  windowAt(W); yield 'Letting the rain in'; rug(W); yield 'Rolling out the rug'; lights(W); extras(W);
}

// ---- the window: a deep sill, white bars, glass with the garden behind it all blurred by rain, long curtains, and a radiator below
function windowAt(W) {
  const Q = WINDOW, g = new Geo(6), S = W.space, z = ROOM.z0, w = Q.x1 - Q.x0, h = Q.y1 - Q.y0, cx = (Q.x0 + Q.x1) / 2, cy = (Q.y0 + Q.y1) / 2, white = TRIM; g.set(paint(white, { u: .2, r: .0 }));
  for (const [x, y, a, b] of [[Q.x0 - .7, cy, 1.9, h + 3.2], [Q.x1 + .7, cy, 1.9, h + 3.2], [cx, Q.y1 + .7, w + 3.3, 1.9]]) g.push(x, y, z + .1).box(a, b, .9, .14, 40).pop(); g.push(cx, Q.y1 + 1.9, z + .3).box(w + 4.4, .7, 1.6, .2, 40).pop();
  for (const [x, y, a, b, d] of [[Q.x0, cy, .3, h, 2.4], [Q.x1, cy, .3, h, 2.4], [cx, Q.y1, w, .3, 2.4]]) g.push(x, y, z - .9).box(a, b, d, .05, 40).pop();
    for (const [x, y, a, b] of [[cx, cy, .9, h], [Q.x0 + w * .25, cy, .45, h], [Q.x0 + w * .75, cy, .45, h], [cx, Q.y0 + h * .30, w, .45], [cx, Q.y0 + h * .64, w, .7], [cx, Q.y0 + .4, w, .9], [cx, Q.y1 - .4, w, .8], [Q.x0 + .4, cy, .8, h], [Q.x1 - .4, cy, .8, h]]) g.push(x, y, z - 1.1).box(a, b, .55, .12, 40).pop();
  g.set(paint(white, { u: .2, r: -.02 })); g.push(cx, Q.sill - .55, (z + Q.out) / 2 - .5).box(w + 5.6, 1.1, Q.out - z + 1, .34, 40).pop(); g.push(cx, Q.sill - 1.5, z + .7).box(w + 4.4, .9, 1.4, .2, 40).pop(); g.set({ l: 'plastic', c: C.brass, m: .8, r: -.1 }); g.push(cx + .1, Q.y0 + h * .64, z - .72).box(.35, 1.3, .2, .06).pop();
    g.push(cx + .1, Q.y0 + h * .64 + .2, z - .4, .5).box(1.8, .3, .2, .08).pop();
  S.box(cx, (z + Q.out) / 2, w + 5.6, Q.out - z, { y0: Q.sill - 1.1, y1: Q.sill - .1 }); S.deck(cx, (z + Q.out) / 2, w + 5.6, Q.out - z, Q.sill); W.loose.solid({ x: cx, y: Q.sill - .55, z: (z + Q.out) / 2, size: [w + 5.6, 1.1, Q.out - z] });
  // radiator: fat iron ribs on little feet, a valve at one end
  const r = pale(TRIM, .1); for (let i = 0; i < 15; i++) { const x = -9.4 + i * 1.5; g.set(paint(r, { u: .3, r: -.08 })); for (const k of [-.55, .55]) g.push(x, 0, z + 1.9 + k).lathe([[.12, 1.5], [.42, 1.8], [.50, 2.3], [.44, 3.0], [.42, 9.6], [.50, 10.4], [.42, 11], [.14, 11.3]], 10, { keep: 1 }).pop(); g.push(x, 11.0, z + 1.9).box(.86, .6, 1.8, .28).pop();
    g.push(x, 1.9, z + 1.9).box(.86, .6, 1.8, .28).pop(); if (i === 0 || i === 14) for (const k of [-.5, .5]) g.push(x, 0, z + 1.9 + k).cyl(.26, .16, 1.7, 8).pop(); }
  g.tube(curve([[11.9, 2, z + 1.9], [13.4, 2, z + 1.9], [13.9, 1.7, z + 1.9], [13.9, -.2, z + 1.9]], 12), .28, 8); g.set({ l: 'plastic', c: C.white, r: -.1 }); g.push(13.0, 2.0, z + 1.9, 0, 0, PI / 2).push(0, .0, 0, 0, PI / 2).cyl(.5, .42, 1.1, 12).pop().pop(); S.box(1.1, z + 1.9, 23, 2.2, { y0: 0, y1: 11.4 });
    W.loose.solid({ x: 1.1, y: 5.7, z: z + 1.9, size: [23, 11.4, 2.2] }); W.add(g, { cells: [30, 0] });
  // curtains, in heavy folds, held back with a cord
  const c = new Geo(7), hang = (x0, x1, dir) => { c.set({ l: 'fabric', c: [.255, .075, .135], u: .28, r: .04 });
    c.surf((u, v) => { const y = .5 + v * 45.2, t = 1 - v, tie = Math.exp(-(((y - 17) / 6.5) ** 2)), sq = 1 - .52 * tie, a = u * PI * 2 * 5.5, x = dir > 0 ? x0 + (x1 - x0) * u * sq : x1 - (x1 - x0) * (1 - u) * sq, k = (.62 + .25 * t) * (1 - .35 * tie); return [x + .25 * sin(a * 2 + v * 3), y, z + 2.5 + k * sin(a) + .3 * sin(a * .5 + v * 2.2) + .25 * t];
    }, 88, 22, { thick: .10, size: [9, 45] }); c.set({ l: 'fabric', c: C.mustard, u: 1 }); const e = dir > 0 ? x0 : x1; c.tube(curve(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI * 2; return [e + dir * (2.5 + cos(a) * 2.7), 17 + sin(a) * .5, z + 2.6 + sin(a) * 1.4]; }), 24), .16, 6); }; hang(-21.5, -13.0, 1); hang(15.4, 24, -1);
  c.set(wood([.42, .24, .13], { u: .2 })); c.push(1.2, 46.0, z + 2.6, 0, 0, PI / 2).push(0, -25, 0).cyl(.42, .42, 50, 12).pop().pop(); for (const x of [-24, 26.4]) c.push(x, 46, z + 2.6).sphere(.95, 14, 10).pop();
    for (let i = 0; i < 12; i++) for (const a of [-20.8, 16]) { c.set({ l: 'plastic', c: C.brass, m: .8, r: -.1 }); c.push(a + i * .68, 45.9, z + 2.6, PI / 2).tube(Array.from({ length: 13 }, (_, q) => [cos(q / 12 * PI * 2) * .62, sin(q / 12 * PI * 2) * .62, 0]), .08, 5, { keep: 1 }).pop(); } W.add(c, { side: THREE.DoubleSide, cells: [22, 0], dens: .2 });
    glass(W);
}
// the garden through wet glass: soft trees, a street lamp and lit windows as round blurs, and drops that gather, run and leave clear trails
function glass(W) {
  const Q = WINDOW, U = W.R.U, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uTime: U.uTime, uGain: U.uGain, uFlash: W.flash = { value: 0 }, uNight: W.paneNight = { value: 0 }, uDawn: W.paneDawn = { value: 0 } }, vertexShader: 'out vec2 vU; out vec3 vW; void main(){ vU=uv; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: /* glsl */`precision highp float; in vec2 vU; in vec3 vW; uniform float uTime,uGain,uFlash,uNight,uDawn; out vec4 o;
    float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
    // the garden, out of focus. d: which way we look through the glass
    vec3 garden(vec2 d){ float y=d.y; vec3 c=mix(vec3(.46,.60,.74),vec3(.74,.86,1.0),smoothstep(-.1,.8,y)); c*=.86+.22*vn(d*vec2(1.3,2.6)+vec2(uTime*.012,0.)); float hill=.06+.10*vn(vec2(d.x*1.6,2.)); c=mix(c,vec3(.25,.36,.40),smoothstep(.16,-.10,y-hill)); float tr=0.; for(int i=0;i<4;i++){ float k=float(i); vec2 q=d-vec2(-1.0+k*.62+.2*sin(k*7.),.20+.12*sin(k*3.1)); float sw=.02*sin(uTime*.7+k*2.); q.x-=sw*q.y; float r=.34+.10*sin(k*5.); tr=max(tr,smoothstep(r+.16,r-.14,length(q*vec2(1.,.8))+.10*vn(q*5.+k))); tr=max(tr,smoothstep(.07,.01,abs(q.x))*step(q.y,0.)*.8); } c=mix(c,vec3(.13,.22,.20),tr*.78); c=mix(c,vec3(.12,.18,.15),smoothstep(-.12,-.55,y)*.8);
      for(int i=0;i<6;i++){ float k=float(i); vec2 b=i<2?vec2(-.72+k*1.55,.16+.05*k):vec2(-.35+(k-2.)*.24,-.08+.07*mod(k,2.)); float r=i<2?.105:.06; float l=length((d-b)*vec2(1.,1.)); float a=smoothstep(r,r*.82,l)*(.75+.35*smoothstep(0.,r,l)); c+=a*(i<2?vec3(2.3,1.45,.62):vec3(1.5,.86,.34)*(.6+.4*sin(k*9.)))*.62; } return c; }
    // the same garden by night: a clear sky with a moon over the trees; and early in the morning
    vec3 dark(vec2 d){ float y=d.y; vec3 c=mix(vec3(.050,.092,.20),vec3(.012,.026,.085),smoothstep(-.1,.95,y)); vec2 g=d*17.,i=floor(g); vec2 r=h2(i+3.); float tw=.6+.4*sin(uTime*(1.+2.*r.x)+r.y*40.); c+=vec3(.75,.85,1.)*smoothstep(.10,.02,length(fract(g)-.5-(r-.5)*.7))*step(.62,r.x)*tw*.55*smoothstep(.1,.4,y); vec2 m=d-vec2(-.114,.523); float l=length(m); c+=vec3(1.55,1.62,1.5)*smoothstep(.078,.070,l)*(.86+.14*vn(m*26.+4.)); c+=vec3(.20,.30,.52)*exp(-l*4.2)+vec3(.35,.42,.55)*exp(-l*15.); float tr=0.; for(int k=0;k<4;k++){ float q=float(k); vec2 b=d-vec2(-1.0+q*.62+.2*sin(q*7.),.10+.12*sin(q*3.1)); b.x-=.012*sin(uTime*.5+q*2.)*b.y; tr=max(tr,smoothstep(.40,.26,length(b*vec2(1.,.8))+.12*vn(b*5.+q))); } c=mix(c,vec3(.006,.013,.030),tr*.92); c=mix(c,vec3(.008,.016,.034),smoothstep(.02,-.30,y)); vec2 w=d-vec2(.83,.21); c+=vec3(1.5,.85,.32)*smoothstep(.05,.035,length(w))*.8+vec3(.5,.26,.09)*exp(-length(w)*7.)*.5; return c; }
    vec3 early(vec2 d){ float y=d.y; vec3 c=mix(vec3(1.35,.74,.44),vec3(.46,.62,.98),smoothstep(-.05,.75,y)); c+=vec3(.9,.45,.2)*exp(-length(d-vec2(.55,.12))*2.4); float hill=.06+.10*vn(vec2(d.x*1.6,2.)); c=mix(c,vec3(.30,.30,.34),smoothstep(.10,-.08,y-hill)); for(int k=0;k<4;k++){ float q=float(k); vec2 b=d-vec2(-1.0+q*.62+.2*sin(q*7.),.16+.12*sin(q*3.1)); c=mix(c,vec3(.17,.20,.17),smoothstep(.44,.24,length(b*vec2(1.,.8))+.12*vn(b*5.+q))*.8); } return c; }
    // drops: big ones that stick and slide, small ones that sit
    vec3 drops(vec2 u,float t){ vec2 a=vec2(5.5,1.); vec2 g=u*a*1.25; float col=floor(g.x); float sh=h1(vec2(col,3.)); g.y+=t*(.10+.14*sh)+sh*9.; vec2 id=floor(g),f=fract(g)-vec2(.5,0.); float n=h1(id); float tt=fract(t*(.08+.10*n)+n); float x=(n-.5)*.55+.10*sin(u.y*22.+n*20.)*(.5-abs(n-.5)); float y=(smoothstep(0.,.86,tt)*smoothstep(1.,.86,tt)-.5)*.82+.5; vec2 p=(f-vec2(x,y))/a*vec2(1.,1.); float d=length(p*vec2(1.,.82)); float big=smoothstep(.034,.012,d); float tl=smoothstep(.020*sqrt(max(0.,1.-f.y)),.0,abs((f.x-x)/a.x))*smoothstep(-.02,.03,f.y-y)*(1.-f.y); vec2 q=u*vec2(17.,17.); vec2 i2=floor(q); vec2 r2=h2(i2); vec2 pp=fract(q)-.5-(r2-.5)*.7; float s=smoothstep(.26,.06,length(pp))*step(.45,r2.x)*smoothstep(0.,.15,fract(r2.y+t*.03))*smoothstep(1.,.4,fract(r2.y+t*.03)); return vec3(p*big*34.+pp*s*2.4*(1.-min(1.,big+tl)),max(big,tl*.8)+s*.6); }
    void main(){ vec3 V=normalize(vW-cameraPosition); vec2 d=V.xy/max(.25,-V.z); d=clamp(d,-3.,3.); vec2 u=vU*vec2(1.,1.04)*1.5; vec3 a=drops(u,uTime),b=drops(u*1.9+7.,uTime*1.2); vec2 n=a.xy+b.xy*.7; float wet=clamp(a.z+b.z*.6,0.,1.); vec3 c=uNight<.99&&uDawn<.99?garden(d*vec2(.75,.9)+vec2(0.,-.05)+n*.55):vec3(0.); if(uNight>.01) c=mix(c,dark(d+n*.35),uNight); if(uDawn>.01) c=mix(c,early(d+n*.35),uDawn); c=mix(c,c*.90+vec3(.07,.085,.10)*(1.-uNight*.94),(1.-wet)*.55*(.7+.3*vn(vU*30.))); c+=pow(max(0.,n.y*.9),2.)*.35*vec3(.9,1.,1.1); c=c*.92+vec3(.02,.03,.05)*(1.-uNight*.9); c*=1.+uFlash*2.2; o=vec4(min(c*uGain*1.05,vec3(12.)),1.); }` });
  const g = new THREE.PlaneGeometry(Q.x1 - Q.x0, Q.y1 - Q.y0); g.translate((Q.x0 + Q.x1) / 2, (Q.y0 + Q.y1) / 2, ROOM.z0 - 1.25); const q = new THREE.Mesh(g, m); W.R.add(q, { cast: false }); return q;
}

// ---- the rug, woven with a little country of roads, a pond and fields
function rug(W) {
  const R = RUG, y = R.y, g = new Geo(8), cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, w = R.x1 - R.x0, d = R.z1 - R.z0, P = (c, a = 1) => ({ l: 'pile', c, u: .20, a, r: 0 }), L = k => y + .012 * k;
  g.set(P([.30, .42, .20])); g.push(cx, y - .15, cz).box(w, .30, d, .13, 12).pop();
    const band = (e, t, c, k) => { g.set(P(c)); for (const [x, z, a, b] of [[cx, R.z0 + e + t / 2, w - 2 * e, t], [cx, R.z1 - e - t / 2, w - 2 * e, t], [R.x0 + e + t / 2, cz, t, d - 2 * e - 2 * t], [R.x1 - e - t / 2, cz, t, d - 2 * e - 2 * t]]) g.patch([x - a / 2, L(k), z + b / 2], [a, 0, 0], [0, 0, -b], 14); }; band(.35, .8, [.52, .15, .10], 1);
    band(1.35, .35, [.86, .72, .46], 1); band(1.9, .18, [.10, .26, .30], 1);
  // fields and water under the roads
  const patchy = (x, z, a, b, c) => { g.set(P(c)); g.patch([x - a / 2, L(1), z + b / 2], [a, 0, 0], [0, 0, -b], 14); g.set(P(shade(c, .8))); for (let i = -2; i < 3; i++) g.patch([x + i * a / 5.4 - .14, L(2), z + b / 2 - .2], [.28, 0, 0], [0, 0, -b + .4], 14); }; patchy(-5.4, -5.6, 6, 4.4, [.70, .50, .16]); patchy(14.2, -6.2, 5.6, 3.6, [.60, .26, .14]);
    patchy(15.6, 9.6, 4.4, 5, [.62, .56, .22]); patchy(-6.4, 19.2, 5, 3.6, [.22, .40, .30]);
  g.set(P([.78, .66, .42])); disc(g, 3.6, L(1), 5.6, a => 4.5 + .6 * sin(a * 3 + 1) + .3 * sin(a * 5), 40); g.set(P([.10, .30, .42])); disc(g, 3.6, L(2), 5.6, a => 4.0 + .6 * sin(a * 3 + 1) + .3 * sin(a * 5), 40); g.set(P([.24, .50, .60])); for (const [x, z, r] of [[2.4, 4.6, .9], [4.7, 6.8, .7], [3.2, 7.4, .45]]) disc(g, x, L(3), z, r, 18, .45);
  const ROAD = line([[4, 14.4], [12, 14], [16.4, 11], [17, 5], [16.4, -1.4], [12, -3.6], [4, -3.4], [-4, -3], [-8.4, .4], [-8.8, 6], [-8, 11.6], [-3.4, 14.4]], true), OUT = line([[-3.6, 14.6], [-4.2, 18], [-2, 20.8], [4, 21.4], [11, 21], [13.4, 18], [12.6, 14.2]], false), UP = line([[4, -3.4], [4.4, -6.4], [2.6, -9.4]], false);
    for (const [q, k] of [[OUT, 3], [UP, 3], [ROAD, 4]]) { g.set(P([.78, .68, .48])); ribbon(g, q, 4.1, L(k)); g.set(P([.235, .215, .185])); ribbon(g, q, 3.5, L(k + 2)); g.set(P([.88, .78, .56])); const n = Math.floor(q.len / 2.2); for (let i = 0; i < n; i++) ribbon(g, q, .22, L(k + 3), { s0: i * 2.2 + .5, s1: i * 2.2 + 1.6, n: 3 }); } W.road = ROAD;
  // woven houses and trees beside the roads
  const flat = (x, z, F, c, k = 3) => { g.set(P(c)); g.push(x, L(k), z, 0, -PI / 2).extrude(F, .001, { back: false, sides: false }).pop(); }, sq = (a, b, x0 = -a / 2, y0 = 0) => [[x0, y0], [x0 + a, y0], [x0 + a, y0 + b], [x0, y0 + b]];
    for (const [x, z, c] of [[11.4, 8.4, C.coral], [-3.6, 9.8, C.mustard], [10.6, 1.4, C.sky], [18.4, 17.6, C.rose], [-9.6, -8.6, C.sky]]) { flat(x, z, sq(1.9, 1.5), pale(c, .1)); flat(x, z, [[-1.2, 1.5], [1.2, 1.5], [0, 2.6]], shade(c, .45)); flat(x, z, sq(.45, .8), [.86, .72, .42], 4);
    } for (const [x, z] of [[8.6, 10.6], [13.4, 1.0], [-6.2, 2.6], [-6.0, 5.6], [8.6, 18.6], [16.8, 20.8], [0, 18.2], [-9.4, 14.8], [9.4, -7.4], [-1.4, -8.6]]) { flat(x, z, sq(.3, .8), C.brown); flat(x, z, [[-.95, .7], [.95, .7], [.55, 1.5], [.7, 1.5], [0, 2.7], [-.7, 1.5], [-.55, 1.5]], [.09, .26, .13], 4); }
  // a knotted fringe at both short ends
  const rn = random(5); for (const [z, s] of [[R.z0, -1], [R.z1, 1]]) for (let x = R.x0 + .2; x < R.x1; x += .36) { const a = rn(-.16, .16), l = rn(.75, 1.1); g.set({ l: 'fabric', c: [.80, .70, .50], u: 1.2 }); g.tube([[x, .16, z], [x + a * .4, .11, z + s * l * .5], [x + a, .05, z + s * l]], t => .075 - .03 * t, 4, { keep: 1 }); }
  W.add(g, { ground: true, cast: true, cells: [17, 18], bump: 1.0 });
}

// ---- paper lanterns on a string from wall to wall, and flags
export const LAMPS = []; const LCOL = [[1, .70, .34], [1, .50, .30], [1, .80, .50], [.98, .44, .38], [1, .74, .38], [.78, .86, .52], [1, .58, .30]];
function lights(W) {
  LAMPS.length = 0; const g = new Geo(9), A = [-39.2, 36, -27], B = [39.2, 38.4, 13], P = sag(A, B, 9.4, 60); g.set({ l: 'fabric', c: [.10, .07, .06], u: 1 }); g.tube(P, .06, 5, { keep: 1 });
    for (let i = 0; i < 7; i++) { const p = P[7 + Math.round(i * 7.7)], r = [2.0, 2.7, 2.15, 2.9, 2.0, 2.6, 2.2][i], c = LCOL[i], y = p[1] - r * 1.35; g.tube([p, [p[0], y + r * .9, p[2]]], .05, 4, { keep: 1 }); g.push(p[0], y, p[2], i * .7); lantern(g, r, c.map(v => v * .95), 1.5); g.pop(); LAMPS.push({ p: [p[0], y, p[2]], c, r });
    } W.add(g, { dens: 0, cells: [26, 0] });
  const f = new Geo(10), Q = sag([-39.4, 40, 46], [39.4, 40, 46], 5, 40), D = [C.coral, C.mustard, C.mint, C.sky, C.rose, C.cream]; f.set({ l: 'fabric', c: C.cream, u: 1 }); f.tube(Q, .06, 4, { keep: 1 });
    for (let i = 1; i < 40; i++) { const p = Q[i]; f.set({ l: 'fabric', c: D[i % 6], u: .6 }); f.push(p[0], p[1], p[2] - .1, PI, .12 * sin(i * 3)).extrude([[-.85, 0], [0, -2.3], [.85, 0]], .04).pop(); } W.add(f, { cast: false });
}
// ---- the door, drawings on the walls, and the ruler that measures towers
function extras(W) {
  const g = new Geo(11), z = ROOM.z1, dc = [.72, .68, .58]; g.push(8, 0, z, PI); g.set(paint(TRIM, { u: .2 })); for (const s of [-1, 1]) g.push(s * 10.2, 20.2, .3).box(2.2, 40.4, .9, .2, 40).pop(); g.push(0, 41.2, .3).box(23, 2.4, 1.0, .2, 40).pop(); g.set(paint(dc, { u: .2 })); g.push(0, 20, .1).box(18.2, 39.6, .3, .05, 40).pop();
    for (const [x, y, a, b] of [[-4.4, 28, 6.4, 18], [4.4, 28, 6.4, 18], [-4.4, 9.6, 6.4, 12], [4.4, 9.6, 6.4, 12]]) { g.set(paint(shade(dc, .86), { u: .2 })); g.push(x, y, .22).box(a, b, .14, .06, 40).pop(); g.set(paint(dc, { u: .2 })); g.push(x, y, .28).box(a - 1.2, b - 1.2, .22, .10, 40).pop(); } g.set({ l: 'plastic', c: C.brass, m: .8, r: -.1 });
    g.push(7.6, 19.6, .6).sphere(.85, 16, 12).pop(); g.push(7.6, 19.6, .32).cyl(.9, .9, .1, 16).pop(); g.set({ l: 'plastic', c: [1, .62, .28], g: 2.4 }); g.push(0, .10, .30).box(18, .16, .1, .01).pop(); g.pop();
  // drawings in crayon, framed in painted wood
  const pic = (x, y, zz, ry, w, h, c, draw) => { g.push(x, y, zz, ry); g.set(paint(c, { u: .3 })); for (const [a, b, p, q] of [[0, h / 2, w + .9, .7], [0, -h / 2, w + .9, .7], [w / 2, 0, .7, h], [-w / 2, 0, .7, h]]) g.push(a, b, .3).box(p, q, .55, .12, 30).pop(); g.set({ l: 'card', c: [.86, .81, .70], u: .2 });
    g.patch([-w / 2, -h / 2, .16], [w, 0, 0], [0, h, 0]); g.push(0, 0, .19); draw(); g.pop().pop(); }, cr = (c, P, r = .13) => { g.set({ l: 'card', c, u: 1.2 }); g.tube(P.length > 2 ? curve(P.map(p => [p[0], p[1], 0]), P.length * 5) : P.map(p => [p[0], p[1], 0]), r, 4, { keep: 1 }); };
  pic(-39.7, 27, -22, PI / 2, 13, 10, C.coral, () => { cr(C.sky, [[-6, -3], [-4, -2.4], [-2, -3.2], [0, -2.5], [2, -3.2], [4, -2.5], [6, -3]]); cr(C.red, [[-3, -2], [-2.4, -3], [2, -3], [3, -1.8], [-3, -2]]); cr(C.brown, [[0, -2], [0, 3.4]]); cr(C.mustard, [[.2, 3.2], [2.8, -1], [.2, -1.2]]); cr(C.blue, [[-.2, 2.8], [-2.2, -1], [-.2, -1.2]]);
    cr(C.yellow, [[4.4, 3.4], [5.2, 2.8], [4.8, 1.9], [3.8, 2.0], [3.6, 3.0], [4.4, 3.4]], .16); });
  pic(-39.7, 25, 6, PI / 2, 8.6, 11, C.mint, () => { cr(C.leaf, [[-4, -4], [-1, -3.4], [2, -4.2], [4, -3.6]]); cr(C.brown, [[-.4, -3.6], [-.2, 0]], .24); cr(C.green, [[-2.4, .4], [-1.6, 2.6], [.4, 3.4], [2.2, 2.4], [2.2, .4], [0, -.6], [-2.4, .4]], .2);
    for (const [a, b] of [[-1, 1.4], [.8, 2.2], [1.2, .6]]) cr(C.red, [[a - .2, b], [a, b + .2], [a + .2, b], [a, b - .2], [a - .2, b]], .13); });
    pic(39.7, 27, 22, -PI / 2, 11, 9, C.mustard, () => { cr(C.plum, [[-3, -2], [-3.6, 0], [-2, 1.8], [1.4, 1.6], [3, 0], [2.6, -2]], .16); for (const a of [-2.4, -1, 1, 2.2]) cr(C.plum, [[a, -1.6], [a, -3.4]], .16); cr(C.plum, [[-3.4, .6], [-4.6, 0], [-4.4, -2]], .16); cr(C.yellow, [[-5, 3.6], [-4, 3.8], [-4.2, 2.8], [-5, 3.6]], .14); });
    W.add(g, { cast: false, cells: [44, 48] });
  // the measuring ruler, stood up in a wooden foot at the edge of the rug
  const r = new Geo(12); r.push(RULER.x, RUG.y, RULER.z); r.set(paint(C.teal)); r.push(0, .3, 0).box(2.6, .6, 1.8, .14).pop(); r.push(0, 8.5, 0, 0, 0, PI / 2).push(0, 0, 0, 0, PI / 2); r.set(wood([1, .82, .5], { u: .35 })); r.box(17, 1.7, .22, .05); r.set(paint(C.ink, { r: .2 }));
    for (const q of [1, -1]) for (let i = 1; i < 34; i++) { const x = -8.5 + i * .5, k = i % 2 ? .34 : .62; r.patch(q > 0 ? [x - .02, .84 - k, .115] : [x + .02, .84 - k, -.115], [.04 * q, 0, 0], [0, k, 0]); } r.pop().pop();
    for (let i = 1; i < 17; i++) { r.set(paint(i % 5 ? C.ink : C.red, { r: .2 })); r.push(.30, i, .12); letters(r, String(i), .42, .034, 1); r.pop(); r.push(-.30, i, -.12, PI); letters(r, String(i), .42, .034, 1); r.pop(); } r.pop(); W.add(r); W.space.box(RULER.x, RULER.z, 1.8, .8, { y0: 0, y1: 17 });
    W.loose.solid({ x: RULER.x, y: 8.8, z: RULER.z, size: [1.8, 17.6, .5] }); void hypot; void max; void min; void ruler; void disc;
}
