// Packs the worlds for 52in1: one folder that loads nothing from anywhere else but three.js, with the engine and each world in a file of their own.
//   node tools/release.mjs [out]        needs esbuild (npm install --no-save esbuild); three.js stays outside, by name
// What comes out: out/games/shelf-of-worlds/ (the page) and out/covers/shelf-of-worlds/ (three pictures, from tools/release/*.png if they are there)
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { createHash } from 'crypto';
const out = path.resolve(process.argv[2] || 'out/52in1'), game = path.join(out, 'games/shelf-of-worlds'), require = createRequire(process.env.KIT ? path.resolve(process.env.KIT, 'x.js') : import.meta.url), esbuild = require('esbuild'), THREE = '0.184.0';
fs.rmSync(game, { recursive: true, force: true }); fs.mkdirSync(game + '/js', { recursive: true });
const copy = (from, to = from) => { const t = path.join(game, to); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(from, t); };
// the page's own code
const common = { bundle: true, format: 'esm', target: 'es2022', minifyWhitespace: true, minifySyntax: true, external: ['three'], legalComments: 'none', logLevel: 'warning', define: { PACKED: 'true' } };
// Parts of the engine that many worlds use would each become a small file of their own, one for every mix of worlds. The site takes a hundred files, so what three worlds or more use goes into one, and so does what the first screen has loaded already
const reach = (f, s = new Set()) => { if (s.has(f) || !fs.existsSync(f)) return s; s.add(f); for (const m of fs.readFileSync(f, 'utf8').matchAll(/^\s*(?:import|export)\s[^'"]*['"](\.[^'"]+)['"]|^\s*import\s+['"](\.[^'"]+)['"]/gm)) reach(path.resolve(path.dirname(f), m[1] || m[2]), s); return s; };
const doors = fs.readdirSync('worlds').map(d => path.resolve('worlds', d, 'index.js')).filter(f => fs.existsSync(f) && !f.includes('_starter')), first = reach(path.resolve('main.js')), count = new Map(); for (const f of doors) for (const g of reach(f)) if (g.includes('/engine/') && !first.has(g)) count.set(g, (count.get(g) || 0) + 1);
const early = [...first].filter(f => !f.endsWith('/main.js')), often = [...count].filter(([, n]) => n >= 3).map(([g]) => g), together = { name: 'together', setup(b) { b.onResolve({ filter: /^(often|early)$/ }, a => ({ path: a.path, namespace: 'often' })); b.onLoad({ filter: /.*/, namespace: 'often' }, a => ({ contents: (a.path === 'early' ? early : often).map(g => `import ${JSON.stringify(g)};`).join('\n'), resolveDir: '.' })); b.onLoad({ filter: /worlds\/([a-z]+\/index|passports|models)\.js$|engine\/play\/(cat|day|trial)\.js$/ }, a => ({ contents: `import 'early';\n` + (/index\.js$/.test(a.path) ? `import 'often';\n` : '') + fs.readFileSync(a.path, 'utf8'), resolveDir: path.dirname(a.path) })); } };
const r = await esbuild.build({ ...common, entryPoints: { main: 'main.js' }, splitting: true, outdir: game + '/js', chunkNames: '[name]-[hash]', entryNames: '[name]-[hash]', metafile: true, plugins: [together, { name: 'own-letters', setup(b) { b.onLoad({ filter: /main\.js$/ }, a => ({ contents: fs.readFileSync(a.path, 'utf8').replace(/^\{ const f = document\.createElement\('link'\).*$/m, '') })); } }] });
await esbuild.build({ ...common, entryPoints: { 'cells-worker': 'engine/gfx/cells-worker.js', 'beside-worker': 'engine/beside-worker.js' }, outdir: game + '/js' });
// pictures, models and letters
const { WORLDS } = await import(path.resolve('worlds/list.js')); for (const w of WORLDS) for (const f of ['picture.jpg', 'small.jpg']) copy(`worlds/${w.id}/${f}`); { const D = 'worlds/market/assets/', L = {}, parts = []; let at = 0; for (const f of fs.readdirSync(D)) if (f.endsWith('.webp')) { const b = fs.readFileSync(D + f); L[f.slice(0, -5)] = [at, at += b.length]; parts.push(b); } else copy(D + f); const H = Buffer.from(JSON.stringify(L)), n = Buffer.alloc(4); n.writeUInt32BE(H.length); fs.writeFileSync(path.join(game, D, 'pictures.pack'), Buffer.concat([n, H, ...parts])); /* sixteen files less, as the site takes a hundred */ }
copy('tools/release/archivo.woff2', 'letters/archivo.woff2'); copy('tools/release/archivo-OFL.txt', 'letters/OFL.txt'); copy('docs/CREDITS.md', 'CREDITS.md');
const css = (await esbuild.build({ stdin: { contents: `@font-face{font-family:Archivo;font-style:normal;font-display:swap;font-weight:100 900;font-stretch:62% 125%;src:url(letters/archivo.woff2) format('woff2')}\n` + fs.readFileSync('engine/ui/ui.css', 'utf8'), loader: 'css', resolveDir: '.' }, bundle: true, external: ['*.woff2', '*.png', '*.jpg'], minify: true, write: false })).outputFiles[0].text; const sheet = `ui-${createHash('sha256').update(css).digest('hex').slice(0, 8)}.css`; fs.writeFileSync(path.join(game, sheet), css);
// what the first screen needs is asked for at once
const main = Object.entries(r.metafile.outputs).find(([, o]) => o.entryPoint === 'main.js'), seen = new Set(), walk = f => { for (const i of r.metafile.outputs[f].imports) if (i.kind === 'import-statement' && !i.external && !seen.has(i.path)) { seen.add(i.path); walk(i.path); } }; walk(main[0]);
const rel = f => path.relative(game, path.resolve(f)).split(path.sep).join('/'), src = fs.readFileSync('index.html', 'utf8'), start = rel(main[0]), body = src.slice(src.indexOf('<body')).replace(/src="main\.js"/, `src="${start}"`); if (!body.includes(start)) throw new Error('index.html no longer asks for main.js');
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;'), H = JSON.parse(fs.readFileSync('tools/release/head.json', 'utf8')), meta = (n, c) => `<meta name="${n}" content="${esc(String(c))}">`;
if (H.description.length > 200) throw new Error(`the description is ${H.description.length} long`); if (H.controls.length > 160) throw new Error(`the controls are ${H.controls.length} long`);
fs.writeFileSync(game + '/index.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(H.name)} — ${esc(H.tagline)}</title>
${meta('description', H.description)}
${meta('theme-color', H.color)}
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(fs.readFileSync('tools/release/icon.svg', 'utf8').trim())}">
${['catalogue', 'type', 'genre', 'tags', 'controls', 'harness', 'session', 'players', 'multiplayer', 'play-start'].filter(k => H[k] !== undefined).map(k => meta('hub:' + k, H[k])).join('\n')}
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@${THREE}/build/three.module.min.js"}}</script>
<link rel="stylesheet" href="${sheet}">
<link rel="modulepreload" href="${start}">
${[...seen].map(f => `<link rel="modulepreload" href="${rel(f)}">`).join('\n')}
</head>
${body}`);
// what it came to
const all = []; const list = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) f.isDirectory() ? list(path.join(d, f.name)) : all.push([rel(path.join(d, f.name)), fs.statSync(path.join(d, f.name)).size]); }; list(game);
const mb = n => (n / 1048576).toFixed(2) + ' MB'; console.log(`${all.length} files, ${mb(all.reduce((a, f) => a + f[1], 0))} in all, ${mb(all.filter(f => /\.js$/.test(f[0])).reduce((a, f) => a + f[1], 0))} of it script; first screen ${[...seen].length + 1} scripts`); if (all.length > 100) throw new Error('more than 100 files');
