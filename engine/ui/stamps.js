// Stamps for the passport, drawn in one ink on a 2D canvas. A stamp is written down as
//   { shape: 'round' | 'oval' | 'hex' | 'post' | 'ticket' | 'arch', ink: '#rrggbb', ring: 'WORDS ON IT', art: [[path, how], ...] }
// path: an SVG path about -52 .. 52 both ways, y down. how: 'f' filled, 'k' left out of the ink, a number for a line that wide, ['k', n] for a line left out.
const { sin, cos, PI, max, min, abs } = Math, FONT = 'Archivo, "Helvetica Neue", Arial, sans-serif';
export const font = (g, w, px, wide) => { g.font = `${w} ${px}px ${FONT}`; try { g.fontStretch = wide || 'normal'; } catch { /* older ones have one width */ } };
// a chance that is the same every time, so that a stamp always lies as it was put
export const luck = n => { let s = n | 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const seedOf = s => [...String(s)].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7);
// the edge of each shape, about 100 across from the middle. k: how far out
const EDGE = {
  round: (g, k) => g.arc(0, 0, 98 * k, 0, PI * 2), oval: (g, k) => g.ellipse(0, 0, 122 * k + (k - 1) * 14, 88 * k, 0, 0, PI * 2),
  hex: (g, k) => { for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; g[i ? 'lineTo' : 'moveTo'](cos(a) * 108 * k, sin(a) * 108 * k); } g.closePath(); },
  post: (g, k) => { const w = 84 * k, h = 100 * k; g.rect(-w, -h, w * 2, h * 2); },
  ticket: (g, k) => { const d = (1 - k) * 90, w = 126 - d, h = 84 - d, r = 16 + d * .4; g.moveTo(-w + r, -h); g.lineTo(w - r, -h); g.arc(w, -h, r, PI, PI / 2, true); g.lineTo(w, h - r); g.arc(w, h, r, -PI / 2, PI, true); g.lineTo(-w + r, h); g.arc(-w, h, r, 0, -PI / 2, true); g.lineTo(-w, -h + r); g.arc(-w, -h, r, PI / 2, 0, true); g.closePath(); },
  arch: (g, k) => { const d = (1 - k) * 90, w = 86 - d; g.moveTo(-w, 100 - d); g.lineTo(-w, -14); g.arc(0, -14, w, PI, 0); g.lineTo(w, 100 - d); g.closePath(); }
}, CURVED = { round: 78, oval: 0 }, LIFT = { hex: -12, post: -14, ticket: -14, arch: 4, oval: -8 }, FIT = { hex: 1.13, ticket: 1.16, oval: 1.12, arch: 1.16, post: 1.16 };
// half as wide as the stamp is high, or wider
export const wide = S => ({ oval: 1.26, ticket: 1.30, post: .87, arch: .89, hex: 1.0 })[S.shape] || 1;
// words along a circle, or on a straight line
function words(g, S) {
  const t = S.ring || '', r = CURVED[S.shape]; g.textAlign = 'center'; if (r) { g.textBaseline = 'alphabetic'; font(g, 720, 17.5); const gap = 3.2, W = [...t].map(c => g.measureText(c).width + gap), L = W.reduce((a, b) => a + b, 0), k = min(1, PI * 1.5 * r / L); let a = -L * k / r / 2; [...t].forEach((c, i) => { const h = W[i] * k / r; g.save(); g.rotate(a + h / 2); g.translate(0, -r + 5); g.fillText(c, 0, 0); g.restore(); a += h; }); const end = L * k / r / 2 + .16; g.lineWidth = 2.4; for (const s of [0]) { g.beginPath(); g.arc(0, 0, r + 1, -PI / 2 + end + s, PI * 1.5 - end); g.stroke(); } return; }
  g.textBaseline = 'middle'; const y = { hex: 66, post: 80, ticket: 60, arch: 80, oval: 60 }[S.shape], room = { hex: 118, post: 142, ticket: 214, arch: 142, oval: 146 }[S.shape]; let z = 21; font(g, 740, z); while (g.measureText(t).width + t.length * 1.5 > room && z > 9) font(g, 740, z -= .5); let x = -(g.measureText(t).width + (t.length - 1) * 1.5) / 2; g.textAlign = 'left'; for (const c of t) { g.fillText(c, x, y); x += g.measureText(c).width + 1.5; }
}
// one stamp's ink on a canvas of its own: r is half its height in dots
export function inked(S, r, seed = 1) {
  const c = document.createElement('canvas'), n = c.width = Math.ceil(r * 2.9), g = c.getContext('2d'), R = luck(seed), edge = EDGE[S.shape] || EDGE.round; c.height = n; const k = r / 104; g.translate(n / 2, n / 2); g.scale(k, k); g.fillStyle = g.strokeStyle = S.ink; g.lineJoin = g.lineCap = 'round';
  g.lineWidth = 4.6; g.beginPath(); edge(g, 1); g.stroke(); g.lineWidth = 1.8; g.beginPath(); edge(g, .925); g.stroke(); words(g, S);
  g.save(); g.translate(0, S.shape === 'round' || !S.shape ? 4 : LIFT[S.shape] || 0); const z = S.shape === 'round' || !S.shape ? 1.10 : FIT[S.shape] || 1; g.scale(z, z); for (const [d, how] of S.art || []) { const p = new Path2D(d), out = how === 'k' || Array.isArray(how); g.globalCompositeOperation = out ? 'destination-out' : 'source-over'; if (how === 'f' || how === 'k') g.fill(p); else { g.lineWidth = Array.isArray(how) ? how[1] : how; g.stroke(p); } } g.restore();
  // a hand pressed it: thinner to one side, and dry in small spots
  g.globalCompositeOperation = 'destination-out'; const a = R() * 7, f = g.createLinearGradient(cos(a) * 120, sin(a) * 120, -cos(a) * 120, -sin(a) * 120); f.addColorStop(0, 'rgba(0,0,0,.42)'); f.addColorStop(.42, 'rgba(0,0,0,.06)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(-150, -150, 300, 300); g.fillStyle = '#000';
  for (let i = 0; i < 520; i++) { const x = (R() - .5) * 250, y = (R() - .5) * 220, q = R(); g.globalAlpha = .25 + R() * .6; g.beginPath(); g.arc(x, y, .35 + q * q * q * 2.0, 0, 7); g.fill(); } for (let i = 0; i < 26; i++) { g.globalAlpha = .10; g.beginPath(); g.ellipse((R() - .5) * 220, (R() - .5) * 200, 6 + R() * 16, 3 + R() * 7, R() * 3, 0, 7); g.fill(); } return c;
}
// the place where one will go: a thin broken line
export function empty(g, S, x, y, r, tone = 'rgba(60,48,36,.34)') { g.save(); g.translate(x, y); g.scale(r / 104, r / 104); g.strokeStyle = tone; g.lineWidth = 104 / r * 1.4; g.setLineDash([9, 8]); g.beginPath(); (EDGE[S.shape] || EDGE.round)(g, 1); g.stroke(); g.restore(); }
// for a world that brings none: a star in its own colour, as dark as ink
export function plain(w) { const h = /^#(..)(..)(..)$/.exec(w.theme?.glow || '#a05030') || [0, 'a0', '50', '30'], c = h.slice(1).map(v => parseInt(v, 16)), l = max(...c) || 1, k = min(1, 165 / l) * .92, d = c.map(v => Math.round(v * k * (abs(v - l) < 40 ? 1 : .62)).toString(16).padStart(2, '0')).join(''); let p = ''; for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? 19 : 44; p += (i ? 'L' : 'M') + (cos(a) * q).toFixed(1) + ' ' + (sin(a) * q).toFixed(1); } return { shape: 'round', ink: '#' + d, ring: (w.title || '').toUpperCase(), art: [[p + 'Z', 'f']] }; }
