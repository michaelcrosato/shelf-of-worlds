// Brings the packed worlds into a light copy of the 52in1 repository (one without the other games' folders), as its own `scripts/ingest.mjs` would, and keeps what that script would drop because it cannot see the other games.
//   node tools/release/into52.mjs /path/to/52in1 [out/52in1]        run on a fresh branch from origin/main
import fs from 'fs'; import path from 'path'; import { execFileSync as run } from 'child_process';
const site = path.resolve(process.argv[2]), pack = path.resolve(process.argv[3] || 'out/52in1'), SLUG = 'shelf-of-worlds', KEY = SLUG + '/index.html', git = (...a) => run('git', ['-C', site, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }), at = f => path.join(site, f);
const had = git('ls-tree', '-r', '--name-only', 'HEAD', `games/${SLUG}`).trim(); if (had) for (const d of ['games', 'covers']) fs.rmSync(at(`${d}/${SLUG}`), { recursive: true, force: true });
console.log(run('node', ['scripts/ingest.mjs', pack], { cwd: site, encoding: 'utf8' }).split('\n').filter(l => /shelf|→|import/.test(l)).join('\n'));
for (const f of ['data/added.json', 'data/source-dates.json']) { const now = JSON.parse(fs.readFileSync(at(f), 'utf8'))[KEY], was = JSON.parse(git('show', 'HEAD:' + f)); if (!now) throw new Error(`${f}: no date for ${KEY}`); if (!(f.includes('added') && was[KEY])) was[KEY] = now; fs.writeFileSync(at(f), JSON.stringify(Object.fromEntries(Object.entries(was).sort(([a], [b]) => a.localeCompare(b))), null, 2) + '\n'); }
// (since January 2027 the Lab sorts its entries by their dates, and no list of ours has to name it)
if (had) git('rm', '-r', '-q', '--cached', '--sparse', '--ignore-unmatch', `games/${SLUG}`, `covers/${SLUG}`); // or the old version's files would stay
git('add', '--sparse', '-A', `games/${SLUG}`, `covers/${SLUG}`, 'data/added.json', 'data/source-dates.json', 'data/import-registry.json'); console.log(git('diff', '--cached', '--stat').split('\n').filter(l => !/games\/shelf/.test(l)).join('\n'));
