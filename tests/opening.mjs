// How long a world takes to open:  node tests/opening.mjs [world ...]     On a picture card that draws nothing, at Low, each world in a program of its own, opened twice.
//   first, again   milliseconds of script on the page itself, the first time in this page's life and the second. (The time of this thread alone, so other work on the computer hardly shows)
//   step           the longest single step, and the longest stretch without a picture of the loading line
//   dearest        the five things that cost the page most the first time, by name
//   ALONE=1        without second threads, as in a browser that refuses them      JSON=1: the numbers only      AFTER=market: another world is opened first
// The limits are what was measured when they were set, with room. Lower one when a world gets better, and never raise one to make a world pass.
import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url'; import fs from 'fs';
const own = fileURLToPath(import.meta.url), one = process.argv.indexOf('--one');
// world: [first, again, longest step], measured against how fast this computer is just now
const MOST = {
  shelf: [1600, 800, 110], market: [3500, 2100, 130], park: [2400, 950, 210], reef: [3700, 2200, 310], harbour: [2400, 950, 160], village: [2700, 900, 170], sky: [3500, 1850, 330],
  canyon: [3600, 1750, 250], toys: [1900, 700, 130], moon: [3200, 1750, 190], jungle: [2700, 1250, 170], roofs: [2200, 1250, 150], fair: [2900, 1050, 180], fox: [3000, 1100, 310],
  train: [1900, 900, 110], golf: [1700, 950, 110], doors: [2100, 800, 340], paint: [1900, 950, 260], skate: [2100, 750, 90], planets: [2800, 1500, 100], giants: [3500, 900, 150]
}, ROOMY = [3500, 1500, 200];
if (one < 0) {
  const { WORLDS } = await import('../worlds/list.js'), ask = process.argv.slice(2), ids = ask.length ? ask : WORLDS.map(w => w.id), json = process.env.JSON; let bad = 0;
  for (const id of ids) {
    const r = spawnSync(process.execPath, ['--expose-gc', '--max-semi-space-size=64', own, '--one', id], { encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, BLANK: '1' } }), l = (r.stdout || '').split('\n').find(q => q.startsWith('{"id"')); if (!l) { bad++; console.log(`opening ${id}: did not run\n${(r.stderr || '').slice(-900)}`); continue; } if (json) { console.log(l); continue; }
    const q = JSON.parse(l), [a, b, c] = MOST[id] || ROOMY, k = Math.min(1, q.pace), wrong = []; /* (a slower computer gets more time, a faster one no less) */ if (q.first * k > a) wrong.push(`${q.first} ms the first time, and ${a} is the most`); if (q.again * k > b) wrong.push(`${q.again} ms the second time, and ${b} is the most`); if (q.step * k > c) wrong.push(`one step of ${q.step} ms (${q.where}), and ${c} is the most`); if (q.errs.length) wrong.push(q.errs[0].slice(0, 200)); if (wrong.length) bad++;
    console.log(`opening ${id}: ${q.first} ms, again ${q.again} ms; longest step ${q.step} (${q.where}), stretch ${q.stretch}; beside the page ${q.beside} ms; dearest ${q.dear.map(d => d[0] + ' ' + d[1]).join(', ')}`); for (const w of wrong) console.log('  NO ' + w);
  }
  if (!json) console.log(`opening: ${ids.length - bad} good, ${bad} bad`); process.exit(bad ? 1 : 0);
}
const QUICK = 100; // what that little sum took when the limits were set
const id = process.argv[one + 1], { openPage } = await import('./page.mjs'), { crew } = await import('./crew.mjs'), { Session } = await import('inspector/promises'); if (!process.env.ALONE) globalThis.Worker = crew();
// the script this thread itself has done, whatever else the computer is busy with
const cpu = () => { try { return +fs.readFileSync('/proc/thread-self/schedstat', 'utf8').split(' ')[0] / 1e6; } catch { return performance.now(); } };
const pace = () => { const N = new Float64Array(64).fill(.5), t = cpu(); for (let i = 0; i < 4e6; i++) for (let j = 0; j < 16; j++) N[j] = N[j] * .7 + N[j + 16] * .2 + N[j + 32] * .1; return cpu() - t; }; /* (long enough for a clock that ticks every four milliseconds) */
const P = await openPage({ w: 844, h: 390, touch: true, real: true }), { World } = await import('../engine/world.js'); P.app.set.quality = process.env.Q || 'low'; pace(); const quick = Math.min(pace(), pace());
// every step of the opening by itself, and the stretches between two pictures of the loading line
const T = { step: 0, where: '', stretch: 0, last: 0 }, open = World.prototype.open; World.prototype.open = function () { const g = open.call(this), W = this; return { next() { const a = cpu(), r = g.next(), d = cpu() - a; if (d > T.step) { T.step = d; T.where = r.done ? 'the last' : `at ${Math.round(r.value[0] * 100)}%`; } return r; }, get W() { return W; } }; };
const st = globalThis.setTimeout; let from = 0; const fresh = () => { from = cpu(); }, rest = () => { const d = cpu() - from; if (d > T.stretch) T.stretch = d; }; globalThis.setTimeout = (f, ms, ...a) => { if (from) rest(); return st((...q) => { fresh(); f(...q); }, ms, ...a); };
const run = async w => { if (P.app.world) { P.app.leave(); P.run(.3); await new Promise(r => st(r, 30)); } globalThis.gc?.(); T.step = T.stretch = 0; fresh(); const a = cpu(), t = performance.now(); await P.open(w); rest(); const d = cpu() - a; from = 0; return { ms: Math.round(d), wall: Math.round(performance.now() - t), step: Math.round(T.step), where: T.where, stretch: Math.round(T.stretch) }; };
if (process.env.AFTER) await run(process.env.AFTER);
// what costs what: every sample goes to the outermost thing on the stack that has a name here, or else to the last plain one
const NAMED = [['sounds', /engine\/audio\//], ['sorting', /gfx\/(cells|still)\.js/], ['leaf sheets', /textures\.js:leaf|:leafSheet/i], ['surfaces', /gfx\/(textures|floor)\.js/], ['sky and clouds', /gfx\/(sky|skies|clouds|skyvis|lunar)\.js/], ['people', /gfx\/(people|figure|hair|wardrobe|poses)\.js/], ['sculpted animals', /kit\/(dogs|critters)\.js|play\/cat\.js|gfx\/(beast|sculpt|kinds|giant)\.js/], ['trees and grass', /gfx\/(foliage|grove|turf|carpet)\.js/], ['light and water', /gfx\/(lightgrid|lightmath|lampglow|under|water|river|round|contact|corners|beams)\.js/], ['shaders', /gfx\/(renderer|glsl)\.js:(surface|warm|warmAll|ready|proof|compile)|three\.module\.js:(WebGLRenderer\.compile|getProgram|initMaterial)/], ['first picture', /three\.module\.js:WebGLRenderer\.render/]], PLAIN = [['shapes', /gfx\/(geo|batch)\.js|engine\/kit\//], ["the world's own code", /worlds\//]];
const s = new Session(); s.connect(); await s.post('Profiler.enable'); await s.post('Profiler.setSamplingInterval', { interval: 1000 }); await s.post('Profiler.start'); const A = await run(id), { profile } = await s.post('Profiler.stop'), B = await run(id), sums = {};
{ const N = new Map(profile.nodes.map(n => [n.id, n])), self = new Map(); profile.samples.forEach((q, i) => self.set(q, (self.get(q) || 0) + profile.timeDeltas[i] / 1000)); const go = (n, name, firm) => { const f = n.callFrame, at = f.url + ':' + f.functionName; if (!firm) { const h = NAMED.find(q => q[1].test(at)) || (f.functionName === '(garbage collector)' && ['clearing memory']); if (h) { name = h[0]; firm = true; } else name = PLAIN.find(q => q[1].test(at))?.[0] || name; } if (name && f.functionName !== '(idle)') sums[name] = (sums[name] || 0) + (self.get(n.id) || 0); for (const c of n.children || []) go(N.get(c), name, firm); }; go(profile.nodes[0], '', false); }
const dear = Object.entries(sums).sort((a, b) => b[1] - a[1]).slice(0, process.env.ALL ? 20 : 5).map(([k, v]) => [k, Math.round(v)]);
console.log(JSON.stringify({ id, pace: QUICK / quick, first: A.ms, again: B.ms, wall: [A.wall, B.wall], step: A.step, where: A.where, stretch: A.stretch, step2: B.step, beside: Math.round(globalThis.Worker?.busy?.() || 0), dear, errs: P.errs.slice(0, 2), mb: P.gl.live().mb })); process.exit(0);
