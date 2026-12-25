// A page canvas that can be drawn on in Node: a real element of the document in front, @napi-rs/canvas behind. Import it before the page is opened, then call easel(P).
import { createRequire } from 'module'; import { Blob as B, File as F } from 'buffer';
const { createCanvas, Path2D, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas'); globalThis.Path2D ??= Path2D; globalThis.Blob ??= B; globalThis.File ??= F;
const under = c => c?.easel || c;
export function easel(P) {
  const { document } = P, make = document.createElement.bind(document), plain = P.win.Document.prototype.createElement; URL.createObjectURL ||= () => 'blob:here'; globalThis.addEventListener = P.win.addEventListener.bind(P.win);
  document.createElement = (t, ...a) => {
    if (t !== 'canvas') return make(t, ...a); const e = plain.call(document, 'canvas'), c = e.easel = createCanvas(300, 150); let g = null; for (const k of ['width', 'height']) Object.defineProperty(e, k, { get: () => c[k], set: v => { c[k] = v; } });
    e.getContext = () => { if (!g) { g = c.getContext('2d'); const d = g.drawImage.bind(g), p = g.createPattern.bind(g); g.drawImage = (s, ...v) => d(under(s), ...v); g.createPattern = (s, r) => p(under(s), r); } return g; }; e.toDataURL = (t, q) => c.toDataURL(t, q); e.toBlob = (f, t, q) => { const b = c.toBuffer(t || 'image/png', q === undefined ? undefined : Math.round(q * 100)); setTimeout(() => f(new Blob([b], { type: t || 'image/png' })), 0); }; e.toBuffer = (...a) => c.toBuffer(...a); return e;
  };
}
export { createCanvas, loadImage };
