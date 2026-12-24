// Runs the page's own modules in Node on a software WebGL2 context (no browser), for pictures and tests on a machine without a graphics card.
import { createRequire } from 'module'; import fs from 'fs'; import zlib from 'zlib'; import path from 'path';
const require = createRequire(import.meta.url), createGL = require('gl'), { createCanvas, loadImage } = require('@napi-rs/canvas'), { PNG } = require('pngjs');
globalThis.window ??= globalThis; globalThis.self ??= globalThis;
globalThis.document ??= { createElement: () => createCanvas(16, 16), createElementNS: () => createCanvas(16, 16) };
globalThis.requestAnimationFrame ??= () => 0;
export function context(w, h) {
  const gl = createGL(w, h, { antialias: false, preserveDrawingBuffer: true }, { contextType: 'webgl2' }); if (!gl) throw new Error('no software WebGL2 here');
  const px = (s, flip) => { const c = s.getContext ? s : (() => { const k = createCanvas(s.width, s.height); k.getContext('2d').drawImage(s, 0, 0); return k; })(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(d.length), st = c.width * 4; for (let y = 0; y < c.height; y++) o.set(d.subarray((flip ? c.height - 1 - y : y) * st, (flip ? c.height - y : y + 1) * st), y * st); return [o, c.width, c.height]; };
  let flip = false; const ps = gl.pixelStorei.bind(gl); gl.pixelStorei = (a, b) => { if (a === gl.UNPACK_FLIP_Y_WEBGL) { flip = !!b; return ps(a, false); } if (a === 0x9243 || a === 0x9241) return; return ps(a, b); };
  const isImg = s => s && typeof s === 'object' && !ArrayBuffer.isView(s) && s.width, un = s => s && s.i ? s.i : s;
  const ti = gl.texImage2D.bind(gl); gl.texImage2D = (...a) => { a = a.map(un); if (a.length === 6 && isImg(a[5])) { const [d, w, h] = px(a[5], flip); return ti(a[0], a[1], a[2], w, h, 0, a[3], a[4], d); } return ti(...a); };
  const ts = gl.texSubImage2D.bind(gl); gl.texSubImage2D = (...a) => { a = a.map(un); if (a.length === 7 && isImg(a[6])) { const [d, w, h] = px(a[6], flip); return ts(a[0], a[1], a[2], a[3], w, h, a[4], a[5], d); } if (a.length === 9 && isImg(a[8])) { const [d, w, h] = px(a[8], flip); return ts(a[0], a[1], a[2], a[3], w, h, a[6], a[7], d); } return ts(...a); };
  return gl;
}
export const fakeCanvas = (w, h) => ({ width: w, height: h, style: {}, addEventListener() { }, removeEventListener() { }, getContext() { return null; } });
export function pixels(gl, w, h) { const b = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; }
export function save(gl, w, h, file) { const b = pixels(gl, w, h), p = new PNG({ width: w, height: h }); for (let y = 0; y < h; y++) p.data.set(b.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < p.data.length; i += 4) p.data[i] = 255; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, PNG.sync.write(p)); }
globalThis.nodeIO = { async json(p, on) { const b = fs.readFileSync(p); on?.(b.length); return JSON.parse(b); }, async image(p) { return loadImage(p); }, async gunzip(b64) { const u = zlib.gunzipSync(Buffer.from(b64, 'base64')); return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); } };
export const run = g => { let r; while (!(r = g.next()).done); return r.value; };
export { fs, loadImage, createCanvas };
