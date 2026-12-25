// The pictures on the first screen: node tools/cover.mjs [id ...]   Renders each world's "cover" view large, then shrinks it to worlds/<id>/picture.jpg, and to small.jpg for phones (under 57 KB).
// node tools/cover.mjs --small [id ...] makes only the small ones, from the pictures that are there
import { spawnSync } from 'child_process'; import fs from 'fs'; import { createRequire } from 'module';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas'), { WORLDS } = await import('../worlds/list.js'), only = process.argv.includes('--small'), ids = process.argv.slice(2).filter(a => a !== '--small'), W = 1600, H = 900;
const small = async (id, im) => { const c = createCanvas(800, 450), x = c.getContext('2d'), h = createCanvas(W, H), y = h.getContext('2d'); y.imageSmoothingQuality = x.imageSmoothingQuality = 'high'; y.drawImage(im, 0, 0, W, H); x.drawImage(h, 0, 0, 800, 450); let q = 74, b; do b = await c.encode('jpeg', q -= 4); while (b.length > 57000 && q > 30); fs.writeFileSync(`worlds/${id}/small.jpg`, b); console.log(id, 'small', Math.round(b.length / 1024) + ' KB, quality ' + q); };
for (const id of ids.length ? ids : WORLDS.map(w => w.id)) {
  if (only) { await small(id, await loadImage(`worlds/${id}/picture.jpg`)); continue; }
  const r = spawnSync('node', ['tools/look.mjs', id, '--shots', 'cover', '--size', '2400x1350', '--q', 'high', '--full', '--out', '/tmp/covers'], { encoding: 'utf8' }); if (r.status) { console.error(r.stdout + r.stderr); process.exit(1); }
  const im = await loadImage(`/tmp/covers/${id}-cover.png`), c = createCanvas(W, H), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, W, H); const b = await c.encode('jpeg', 80); fs.writeFileSync(`worlds/${id}/picture.jpg`, b); console.log(id, Math.round(b.length / 1024) + ' KB', r.stdout.trim().split('\n').pop()); await small(id, im);
}
