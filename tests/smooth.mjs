// How smoothly a world runs, without a picture:  node tests/smooth.mjs [world ...]     Everything is measured on a phone at Low.
//   rubbish    KB of memory a frame of an ordinary walk throws away. The browser stops the picture for a moment to clear it, so less of it means fewer hitches
//   script     milliseconds of script a frame, set against how fast this computer is just now
//   draws, triangles   the dearest frame at six places you come to in play
//   after the start    programs, pictures and everyday sounds that were still made once you were walking: each is a hitch, and belongs to the opening
// The limits per world are what was measured when they were set, with some room. Lower one when a world gets better, and never raise one to make a world pass.
import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
// world: [KB a frame, ms a frame, thousand triangles where it is not TRIS: the reef has long been over it in its timed run]
const MOST = {
  shelf: [35, 2.5], market: [60, 2.5], park: [180, 4.5], harbour: [145, 2.5], village: [100, 2.5], sky: [100, 2.5], canyon: [90, 2.5], toys: [75, 2.5],
  moon: [70, 3], jungle: [115, 2.5], roofs: [75, 2.5], fair: [105, 3.5], fox: [125, 2.5], train: [120, 2.5], golf: [50, 2.5], doors: [50, 2.5],
  paint: [60, 2.5], skate: [60, 2.5], planets: [140, 2.5], giants: [190, 2.5], reef: [175, 2.5, 400]
}, ROOMY = [60, 3], DRAWS = 180, TRIS = 364, own = fileURLToPath(import.meta.url), one = process.argv.indexOf('--one');
if (one < 0) {
  // each world in a program of its own: what one leaves behind would count for the next
  const { WORLDS } = await import('../worlds/list.js'), ask = process.argv.slice(2), ids = ask.length ? ask : WORLDS.map(w => w.id); let bad = 0;
  for (const id of ids) { const r = spawnSync(process.execPath, ['--maglev', '--max-semi-space-size=128', own, '--one', id], { encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, BLANK: '1' } }), said = (r.stdout || '').split('\n').filter(l => /^(smooth|  )/.test(l)).join('\n'); console.log(said || `smooth ${id}: did not run\n${(r.stderr || '').slice(-900)}`); if (r.status) bad++; }
  console.log(`smooth: ${ids.length - bad} good, ${bad} bad`); process.exit(bad ? 1 : 0);
}
const id = process.argv[one + 1], { openPage } = await import('./page.mjs'), { Session } = await import('inspector/promises');
const P = await openPage({ w: 844, h: 390, touch: true, real: true }); P.app.set.quality = 'low'; const W = await P.open(id), G = P.gl.count, S = P.app.sound, wrong = [], [kb, slow, most = TRIS] = MOST[id] || ROOMY;
const go = (n, f) => { for (let i = 0; i < n; i++) { P.app.advance(1 / 60); f?.(i); } }, mid = L => [...L].sort((a, b) => a - b)[L.length >> 1];
// --- the first half minute: what is still being made
const every = new Set(['take', 'done', 'jump', 'land', 'step']), late = [], made = S.made, pro = G.compiled, tex = P.gl.sets.tex.size; S.made = function (n, o, set) { const t = performance.now(), r = made.call(this, n, o, set), ms = performance.now() - t; if (ms > 1.5) late.push([set === 'step' ? 'step' : n, ms]); return r; };
// a walk that turns now and then, so that it sees more than one wall
const walk = i => { if (i % 420 === 0) P.key('KeyW'); if (i % 420 === 300) P.key('KeyA'); if (i % 420 === 345) P.key('KeyA', false); };
const places = [], seen = (n, k = 8) => { const D = [], T = []; go(k); for (let i = 0; i < 6; i++) { const a = G.draws, b = G.tris; go(1); D.push(G.draws - a); T.push(G.tris - b); } /* the second dearest: something that is drawn once, while a part of the world is still being made, is not what the place costs */ const hi = L => L.sort((a, b) => b - a)[1]; places.push([n, hi(D), Math.round(hi(T) / 1000)]); };
seen('start'); go(1800, walk); const programs = (G.compiled - pro) / 2, pictures = P.gl.sets.tex.size - tex; S.made = made;
// --- the walk goes on until the browser has settled, and then it is measured
go(900, walk); const N = new Float64Array(64).fill(.5), pace = () => { const t = performance.now(); for (let i = 0; i < 6e5; i++) for (let j = 0; j < 16; j++) N[j] = N[j] * .7 + N[j + 16] * .2 + N[j + 32] * .1; return performance.now() - t; }; pace(); pace();
const T = [], K = [], Q = [pace()], s = new Session(); s.connect(); await s.post('HeapProfiler.enable'); const mine = /^node:|\/tests\//, sum = (n, u) => { const f = n.callFrame, here = f.url || u; return (mine.test(here) || !here ? 0 : n.selfSize) + n.children.reduce((q, c) => q + sum(c, here), 0); };
for (let k = 0; k < 3; k++) { let t = performance.now(); go(240, i => { walk(i + k * 240); const n = performance.now(); T.push(n - t); t = n; }); Q.push(pace()); await s.post('HeapProfiler.startSampling', { samplingInterval: 512, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); go(200, walk); K.push(sum((await s.post('HeapProfiler.stopSampling')).profile.head, '') / 200 / 1024); }
// (the least of three: a flock that takes off or a sound made once is not the walk)
const rubbish = Math.min(...K), here = 20 / mid(Q), script = mid(T) * here, first = late.filter(l => every.has(l[0]) && l[1] > 12 && l[1] * here > 12);
// --- six places: the views the world itself lists as seen in play, and where the walk comes to if there are fewer
P.key('KeyW', false); let V = {}; try { V = (await import(`../worlds/${id}/views.js`)).default || {}; } catch { /* none */ }
for (const n of Object.keys(V)) { if (places.length > 5) break; if (n === 'two' || n === 'start') continue; let v; try { v = typeof V[n] === 'function' ? V[n](W) : V[n]; } catch { continue; } if (!v || v.eye) continue; if (v.play) { const m = W.me; m.x = v.play[0]; m.z = v.play[1]; m.ry = v.play[2]; m.y = v.play[3] ?? W.space.floor(m.x, m.z, 9); W.cam.snap(m, v.play[4]); } seen(n, 30); }
for (let i = 0; places.length < 6; i++) { go(400, walk); seen('walk ' + (i + 1)); }
const dear = places.reduce((a, b) => b[1] > a[1] ? b : a), full = places.reduce((a, b) => b[2] > a[2] ? b : a);
if (rubbish > kb) wrong.push(`${rubbish.toFixed(0)} KB of rubbish a frame, and ${kb} is the most`); if (script > slow) wrong.push(`${script.toFixed(2)} ms of script a frame, and ${slow} is the most`);
if (dear[1] > DRAWS) wrong.push(`${dear[1]} draws at ${dear[0]}, and ${DRAWS} is the most`); if (full[2] > most) wrong.push(`${full[2]} thousand triangles at ${full[0]}, and ${most} is the most`);
if (programs) wrong.push(`${programs} programs made after the start`); if (first.length) wrong.push(`made at first use: ${first.map(l => l[0] + ' ' + l[1].toFixed(0) + ' ms').join(', ')}`); if (P.errs.length) wrong.push(String(P.errs[0]).slice(0, 200));
console.log(`smooth ${id}: ${rubbish.toFixed(0)} KB and ${script.toFixed(2)} ms a frame; at most ${dear[1]} draws (${dear[0]}) and ${full[2]} thousand triangles (${full[0]}); after the start ${programs} programs, ${pictures} pictures, ${late.length} sounds (${late.reduce((a, l) => a + l[1], 0).toFixed(0)} ms)`);
if (process.env.ALL) console.log('   ' + places.map(p => p.join(' ')).join(' | ') + '\n   ' + K.map(k => k.toFixed(0)).join(', ') + ' KB; pace ' + mid(Q).toFixed(1)); for (const w of wrong) console.log('  NO ' + w); process.exit(wrong.length ? 1 : 0);
