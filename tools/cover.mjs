// The pictures on the first screen: node tools/cover.mjs [id ...]   Renders each world's "cover" view large, then shrinks it to worlds/<id>/picture.jpg
import { spawnSync } from 'child_process'; import fs from 'fs'; import { createRequire } from 'module';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas'), ids = process.argv.slice(2), W = 1600, H = 900;
for (const id of ids.length ? ids : ['market', 'park', 'reef', 'harbour', 'village']) {
  const r = spawnSync('node', ['tools/look.mjs', id, '--shots', 'cover', '--size', '2400x1350', '--q', 'high', '--full', '--out', '/tmp/covers'], { encoding: 'utf8' }); if (r.status) { console.error(r.stdout + r.stderr); process.exit(1); }
  const im = await loadImage(`/tmp/covers/${id}-cover.png`), c = createCanvas(W, H), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, W, H); const b = await c.encode('jpeg', 80); fs.writeFileSync(`worlds/${id}/picture.jpg`, b); console.log(id, Math.round(b.length / 1024) + ' KB', r.stdout.trim().split('\n').pop());
}
