// Everything in the room that has writing or a picture on it, painted on one sheet and drawn in one call: brass plates, the player's own pictures on the string, the calendar, the cards for
// finished worlds, the passport's cover, plans on the wall. The sheet is 2048 by 1024, half that on a phone that is set to run smoothly.
import * as THREE from 'three';
import { Geo } from '../../engine/gfx/geo.js';
import { COMMON, GRID } from '../../engine/gfx/glsl.js';
import { inked, plain, font, seedOf } from '../../engine/ui/stamps.js';
const { min, max, sin, cos, PI, round, abs } = Math, W0 = 2048, H0 = 1024;
export class Paper {
 constructor(W) { this.W = W; const k = this.k = W.R.quality.tex > 256 || W.R.quality.phone === undefined && W.R.quality.tex > 128 ? 1 : .5, c = this.c = document.createElement('canvas'); c.width = W0 * k; c.height = H0 * k; const g = this.g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#e9dfc8';
    g.fillRect(0, 0, W0, H0); this.geo = new Geo(1); this.kinds = []; this.x = 2; this.y = 2; this.row = 0; }
  // a place on the sheet for something w by h, painted at once. Gives back where it is
 put(w, h, paint) { if (this.x + w + 4 > W0) { this.x = 2; this.y += this.row + 4; this.row = 0; } const x = this.x, y = this.y; this.x += w + 4; this.row = max(this.row, h); if (y + h > H0) { console.warn('the sheet of papers is full'); return [0, 0, 8, 8]; } const g = this.g; g.save(); g.beginPath();
    g.rect(x - 1, y - 1, w + 2, h + 2); g.clip(); g.translate(x, y); paint(g, w, h); g.restore(); this.dirty = true; return [x, y, w, h]; }
  again(r, paint) { const g = this.g; g.save(); g.beginPath(); g.rect(r[0] - 1, r[1] - 1, r[2] + 2, r[3] + 2); g.clip(); g.translate(r[0], r[1]); paint(g, r[2], r[3]); g.restore(); this.dirty = true; if (this.tex) this.tex.needsUpdate = true; }
  // hang a piece of the sheet somewhere: the pen of the Geo is where its middle is, facing +z. kind 0 paper, 1 brass. bend: how much its foot comes forward
 hang(r, w, h, o = {}) { const g = this.geo, n = o.n || 1, u0 = r[0] / W0, u1 = (r[0] + r[2]) / W0, v0 = 1 - (r[1] + r[3]) / H0, v1 = 1 - r[1] / H0, st = g.p.length / 3; g.s.u = 1;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = i / n, b = j / n, z = (o.bend || 0) * (1 - b) ** 2 + (o.curl || 0) * (2 * a - 1) ** 2; g.v((a - .5) * w, (b - .5) * h, z, (o.curl || 0) * -4 * (2 * a - 1) / w * .5, (o.bend || 0) * 2 * (1 - b) / h, 1, u0 + (u1 - u0) * a, v0 + (v1 - v0) * b);
    this.kinds.push(o.kind || 0); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = st + j * (n + 1) + i; g.i.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); } }
  finish() {
   const W = this.W, R = W.R, t = this.tex = new THREE.CanvasTexture(this.c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; R.own(t); const g = this.geo.geometry();
      g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(this.kinds), 1)); const u = {}; for (const k of ['uTime', 'uWind', 'uGain', 'uEnv', 'uEnvOn', 'uWet', 'uRainH', 'uRainB', 'uVolR', 'uVolG', 'uVolB', 'uVolC', 'uVolOrg', 'uVolInv']) u[k] = R.U[k];
   const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { ...u, ...W.hot, uPic: { value: t } },
      vertexShader: 'in float aK; out vec3 vP,vN; out vec2 vU; out float vK; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; vU=uv; vK=aK; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: COMMON + GRID + HOT + /* glsl */`in vec3 vP,vN; in vec2 vU; in float vK; out vec4 o; uniform sampler2D uPic; uniform samplerCube uEnv; uniform float uGain,uEnvOn;
     void main(){ vec3 N=normalize(vN); vec3 V=normalize(cameraPosition-vP); if(!gl_FrontFacing) N=-N; vec4 t=texture(uPic,vU); vec3 a=t.rgb*t.rgb; if(!gl_FrontFacing) a=vec3(.62,.56,.45); vec3 e=volE(vP,N)+hot(vP,N); vec3 c=a*e; if(vK>.5){ float k=smoothstep(.10,.34,lum(a)); c=a*e*.55+a*textureLod(uEnv,reflect(-V,N),2.2).rgb*uEnvOn*1.5*k; vec3 l=volDir(vP+N*.1); c+=a*volC(vP)*pow(max(0.,dot(N,normalize(l/(length(l)+1e-4)+V))),40.)*1.2*k; c+=a*a*.085; } o=vec4(c*uGain,vK>.5?.3:.8); }` });
    const q = this.mesh = W.add(g, { material: m, cast: false }); return q;
  }
}
// three small lights that come and go: the fire, and the model each player stands before. Every surface in the room reads them
export const HOT = 'uniform vec4 uHotP[3],uHotC[3]; vec3 hot(vec3 p, vec3 n){ vec3 e=vec3(0.); for(int i=0;i<3;i++){ float r=uHotP[i].w; if(r<=0.) continue; vec3 d=uHotP[i].xyz-p; float l2=dot(d,d); if(l2>r*r) continue; float l=sqrt(l2),k=1.-l2/(r*r); e+=uHotC[i].rgb*k*k*(.25+.75*clamp(dot(n,d/(l+.01)),0.,1.))/(l2+.10); } return e; }\n';
export const hotLights = () => ({ uHotP: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uHotC: { value: [0, 1, 2].map(() => new THREE.Vector4()) } });

// ---- what is painted
export const plate = title => (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#f2cf84'); f.addColorStop(.45, '#d9a94e'); f.addColorStop(1, '#a8762c'); g.fillStyle = f; g.fillRect(-2, -2, w + 4, h + 4); g.strokeStyle = 'rgba(70,40,8,.75)'; g.lineWidth = 2;
  g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = 'rgba(70,40,8,.8)'; for (const x of [14, w - 14]) { g.beginPath(); g.arc(x, h / 2, 3.4, 0, 7); g.fill(); } g.fillStyle = '#3a2006'; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = h * .56; font(g, 640, z);
  while (g.measureText(title).width > w - 52 && z > 14) font(g, 640, z *= .94); g.fillText(title, w / 2, h / 2 + 2); };
const sheet = (g, w, h, c = '#efe6d0') => { g.fillStyle = c; g.fillRect(-2, -2, w + 4, h + 4); g.fillStyle = 'rgba(120,90,50,.06)'; for (let i = 0; i < 60; i++) g.fillRect((i * 97) % w, (i * 61) % h, 2, 2); };
// a print with a white edge: the picture itself, or nothing yet but a pencilled word
export const print = (img, word, k = -1) => (g, w, h) => { sheet(g, w, h, '#faf6ea'); const e = 9;
  if (img) { const k = max((w - 2 * e) / img.width, (h - 2 * e - 8) / img.height), a = (w - 2 * e) / k, b = (h - 2 * e - 8) / k; g.drawImage(img, (img.width - a) / 2, (img.height - b) / 2, a, b, e, e, w - 2 * e, h - 2 * e - 8); return; } g.fillStyle = '#e6dcc6'; g.fillRect(e, e, w - 2 * e, h - 2 * e - 8);
  g.strokeStyle = 'rgba(70,60,50,.35)'; g.setLineDash([7, 6]); g.lineWidth = 1.6; g.strokeRect(e + 9, e + 9, w - 2 * e - 18, h - 2 * e - 26); g.setLineDash([]); if (!word && k >= 0) doodle(g, w, h, k);
  if (word) { g.fillStyle = 'rgba(66,58,50,.72)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h / 2 - 4); g.rotate(-.06); g.font = `italic 500 ${round(h * .22)}px Georgia, serif`; g.fillText(word, 0, 0); g.restore(); } };
// until there are pictures: a few lines in pencil of what might go there
function doodle(g, w, h, k) {
 g.save(); g.translate(w / 2, h / 2 - 5); const u = h * .19; g.scale(u, u); g.strokeStyle = 'rgba(62,54,48,.60)'; g.lineWidth = .075; g.lineJoin = g.lineCap = 'round'; const L = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.stroke(); },
    O = (x, y, r, a = 0, b = 7) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
 [() => { L(-1.1, .5, 1.1, .5, .75, .95, -.75, .95, -1.1, .5); L(0, .5, 0, -1.1, .9, .3, 0, .3); L(-.1, .3, -.1, -.8, -.8, .3, -.1, .3); }, () => { L(-1.8, .9, -.7, -.7, .1, .5, .7, -.2, 1.7, .9); L(-.95, -.35, -.65, -.15, -.45, -.35); O(1.0, -.8, .3); },
    () => { g.beginPath(); g.moveTo(-1.2, 0); g.quadraticCurveTo(0, -1.1, 1.0, 0); g.quadraticCurveTo(0, 1.1, -1.2, 0); g.stroke(); L(1.0, 0, 1.6, -.5, 1.6, .5, 1.0, 0); O(-.6, -.1, .09); O(-1.5, -.7, .13); O(-1.3, -1.05, .09); },
    () => { L(-.9, .9, -.9, -.1, 0, -.95, .9, -.1, .9, .9, -.9, .9); L(-.2, .9, -.2, .3, .25, .3, .25, .9); L(.4, -.55, .4, -1.0, .65, -1.0, .65, -.33); }, () => { O(0, 0, .85, .9, 5.4); O(.42, -.12, .72, 1.5, 4.7); L(1.2, -.9, 1.2, -.5); L(1.0, -.7, 1.4, -.7); L(-1.3, .6, -1.3, .9); L(-1.45, .75, -1.15, .75); },
    () => { O(0, -.4, .75); O(-.6, 0, .42); O(.6, 0, .42); L(-.1, .3, -.12, 1.0); L(.12, .3, .14, 1.0); L(-.9, 1.0, .9, 1.0); }, () => { L(.1, -1.0, .8, -.2, .1, .8, -.5, -.2, .1, -1.0); L(.1, -1.0, .1, .8); L(-.5, -.2, .8, -.2); L(.1, .8, -.2, 1.1, .2, 1.3, -.1, 1.6); },
    () => { O(0, -.1, .95); O(0, -.1, .12); for (let i = 0; i < 8; i++) { const a = i * PI / 4; L(0, -.1, cos(a) * .95, -.1 + sin(a) * .95); } L(-.6, 1.15, 0, -.1, .6, 1.15); }, () => { L(-.9, -1.0, -.75, .1, 0, .95, .75, .1, .9, -1.0, .35, -.55, -.35, -.55, -.9, -1.0); O(-.33, -.02, .07); O(.33, -.02, .07);
    L(-.1, .72, .1, .72); }][k % 9](); g.restore();
}
export const calendar = (day, title) => (g, w, h) => { sheet(g, w, h); const d = globalThis.shelfClock || new Date(); g.fillStyle = '#8a2a1c'; g.fillRect(0, 0, w, h * .17); g.fillStyle = '#f6ecd6'; g.textAlign = 'center'; g.textBaseline = 'middle'; font(g, 680, h * .085); let m = '';
  try { m = d.toLocaleDateString(undefined, { month: 'long' }); } catch { /* no name then */ } g.fillText(m, w / 2, h * .092); g.fillStyle = '#2e2620'; font(g, 780, h * .33); g.fillText(String(d.getDate()), w / 2, h * .37); font(g, 560, h * .058); g.fillStyle = '#6a5a48';
  try { g.fillText(d.toLocaleDateString(undefined, { weekday: 'long' }), w / 2, h * .55); } catch { /* nor this */ }
 g.strokeStyle = 'rgba(80,60,40,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * .12, h * .61); g.lineTo(w * .88, h * .61); g.stroke();
    if (day) { const T = fold(g, title || '', w * .82, h * .066, 700), dn = (T.length - 1) * .070; T.forEach((t, i) => { g.fillStyle = '#8a2a1c'; font(g, 700, h * .066); g.fillText(t, w / 2, h * (.67 + i * .072)); }); font(g, 540, h * .047); g.fillStyle = '#3a3028';
    const U = fold(g, day.title || '', w * .84, h * .050, 660), X = fold(g, day.words || '', w * .84, h * .043, 520); font(g, 660, h * .050); let y = .752 + dn; for (const t of U) { g.fillText(t, w / 2, h * y); y += .052; } font(g, 520, h * .043);
    for (const t of X) { if (y > .97) break; g.fillText(t, w / 2, h * y); y += .047; } if (day.done) { g.save(); g.translate(w * .84, h * .25); g.rotate(-.2); g.scale(.8, .8); g.strokeStyle = '#2c7a4a'; g.lineWidth = 7; g.beginPath(); g.moveTo(-26, 0); g.lineTo(-8, 20); g.lineTo(30, -26); g.stroke(); g.restore();
    } } else for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(80,60,40,.22)'; g.beginPath(); g.moveTo(w * .14, h * (.68 + i * .06)); g.lineTo(w * .86, h * (.68 + i * .06)); g.stroke(); } };
function fold(g, t, w, px, wt) { font(g, wt, px); const L = []; let s = ''; for (const q of String(t).split(' ')) { if (g.measureText(s + ' ' + q).width > w && s) { L.push(s); s = q; } else s = s ? s + ' ' + q : q; } if (s) L.push(s); return L; }
// the small card a finished world gets, with its own stamp on it; and the slip in the empty cabinet
export const card = p => (g, w, h) => { sheet(g, w, h, '#f4eddc'); g.strokeStyle = 'rgba(80,60,40,.35)'; g.lineWidth = 2; g.strokeRect(5, 5, w - 10, h - 10);
  try { const s = inked(p.stamp || plain(p.w), min(w, h) * .40 * (g.getTransform?.().a || 1), seedOf(p.w.id)), n = min(w, h) * .40 * 2.9; g.drawImage(s, w / 2 - n / 2, h / 2 - n / 2, n, n); } catch { /* a plain card then */ } };
// the second chapter of a world, on a strip under its brass plate: a dot while you have not seen it, a tick once it is done
export const tag = (t, state) => (g, w, h) => { sheet(g, w, h, '#f4eddc'); g.fillStyle = '#33291f'; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = h * .58; const f = () => { g.font = `600 ${round(z)}px Georgia, serif`; }; for (f(); g.measureText(t).width > w * .76 && z > 9; z *= .95) f(); g.fillText(t, w / 2 + h * .16, h * .54); const x = w / 2 + h * .16 - g.measureText(t).width / 2 - h * .36; if (state === 'done') { g.strokeStyle = '#b23a2a'; g.lineWidth = h * .09; g.beginPath(); g.moveTo(x - h * .18, h * .52); g.lineTo(x - h * .04, h * .68); g.lineTo(x + h * .18, h * .34); g.stroke(); } else { g.fillStyle = state === 'new' ? '#cf4b26' : 'rgba(60,44,30,.4)'; g.beginPath(); g.arc(x, h * .52, h * .13, 0, 7); g.fill(); } };
// what a bay is good for, on the wall over it
export const over = t => (g, w, h) => { sheet(g, w, h, '#f6efdd'); g.strokeStyle = 'rgba(150,100,50,.5)'; g.lineWidth = 2; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#33291f'; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = h * .46; const f = () => { g.font = `600 ${round(z)}px Georgia, serif`; }; for (f(); g.measureText(t).width > w * .86 && z > 9; z *= .95) f(); g.fillText(t, w / 2, h * .53); };
export const slip = (a, b) => (g, w, h) => { sheet(g, w, h, '#f4eddc'); g.fillStyle = '#3a3028'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 600 ${round(h * .26)}px Georgia, serif`; g.fillText(a, w / 2, h * .36); g.font = `italic 500 ${round(h * .19)}px Georgia, serif`; g.fillText(b, w / 2, h * .68); };
export const cover = (g, w, h) => { g.fillStyle = '#4a1f22'; g.fillRect(-2, -2, w + 4, h + 4); g.strokeStyle = '#d9a94e'; g.fillStyle = '#e2b65e'; g.lineWidth = 3; g.strokeRect(12, 12, w - 24, h - 24); g.beginPath(); g.arc(w / 2, h * .44, w * .23, 0, 7); g.stroke(); g.lineWidth = 2;
  for (const k of [.35, .75]) { g.beginPath(); g.ellipse(w / 2, h * .44, w * .23 * k, w * .23, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(w * .27, h * .44); g.lineTo(w * .73, h * .44); g.stroke(); g.textAlign = 'center'; font(g, 740, h * .085); g.fillText('PASSPORT', w / 2, h * .80); };
// a plan in pencil on squared paper: hills, a lighthouse, a railway, arrows and measures
export const plan = n => (g, w, h) => { sheet(g, w, h, n ? '#e8dfc8' : '#1f3d55'); const ink = n ? 'rgba(60,50,44,' : 'rgba(214,232,240,'; g.strokeStyle = ink + '.16)'; g.lineWidth = 1;
  for (let i = 0; i < w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let i = 0; i < h; i += 16) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.strokeStyle = ink + '.8)'; g.lineWidth = 2.4;
  const line = P => { g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * w, y * h)); g.stroke(); };
 if (n) { line(Array.from({ length: 40 }, (_, i) => { const u = i / 39; return [.08 + u * .84, .72 - .28 * Math.exp(-((u - .35) ** 2) / .02) - .14 * Math.exp(-((u - .7) ** 2) / .01) + .01 * sin(i * 2)]; }));
    for (const r of [.10, .15, .19]) { g.beginPath(); g.ellipse(w * .38, h * .70, w * r * 1.4, h * r * .5, 0, 0, 7); g.stroke(); } line([[.70, .56], [.72, .24], [.78, .24], [.80, .56]]); line([[.69, .24], [.81, .24]]); line([[.72, .24], [.75, .15], [.78, .24]]); g.font = `italic 500 ${round(h * .07)}px Georgia, serif`;
    g.fillStyle = ink + '.8)'; g.fillText('more sky here', w * .10, h * .18); line([[.24, .21], [.32, .34]]); g.fillText('42', w * .46, h * .90); line([[.10, .86], [.90, .86]]); }
 else { for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(w * .36, h * .5, h * (.14 + k * .10), 0, 7); g.stroke(); } for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; line([[.36 + cos(a) * .10 * h / w * 1.4, .5 + sin(a) * .14], [.36 + cos(a) * .34 * h / w, .5 + sin(a) * .34]]);
    } line([[.62, .22], [.92, .22], [.92, .62], [.62, .62], [.62, .22]]); line([[.62, .42], [.92, .42]]); line([[.70, .22], [.70, .62]]); line([[.62, .74], [.92, .74]]); line([[.62, .80], [.84, .80]]); } };
// the front of a box for a world that has no model yet: its picture
export const front = (img, w0) => (g, w, h) => { g.fillStyle = w0.theme?.deep || '#223'; g.fillRect(-2, -2, w + 4, h + 4);
  if (img) { const k = max(w / img.width, h / img.height); g.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k); } else { g.fillStyle = w0.theme?.glow || '#fb6'; g.beginPath(); g.arc(w / 2, h / 2, h * .28, 0, 7); g.fill(); } };
void abs;
