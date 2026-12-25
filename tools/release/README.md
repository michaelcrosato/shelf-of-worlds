# Putting the worlds on 52in1

They stand in the Lab of 52in1 as a tech demo, at the slug `shelf-of-worlds` ("A Shelf of Worlds": "Playable Worlds" is the name of a real game studio, so it is not used in public).

1. `npm install --no-save esbuild` (or point `KIT` at a folder that has it), then `node tools/release.mjs out/52in1`. Words, tags and controls come from `head.json`: when a world is added, change the count there.
2. `BLANK=1 node tests/packed.mjs out/52in1/games/shelf-of-worlds` opens every world from the packed copy.
3. Pictures: `node tools/look.mjs <world> --size 1920x1440 --shots <view> --out <dir>` for three views, then `python3 tools/release/covers.py out/52in1/covers/shelf-of-worlds a.png b.png c.png` (640 by 480, baseline JPEG at 58, as the site asks when no browser is there to shrink them).
4. In a copy of the 52in1 repository: its own `lib/hub/catalogue-check.mjs` on `out/52in1`, then `node scripts/ingest.mjs out/52in1`. A later version is a new build: replace the folder `games/shelf-of-worlds` and say so in `PATCH-NOTES.md`.
5. To see it in a real browser first: `site-check/` holds a workflow (`check.yml` goes to `.github/workflows/shelf-check.yml`, the two `.mjs` to `.github/shelf/`) for a throwaway branch of the site, never merged. `python3 site-check/pictures.py <job id> <dir>` takes the pictures out of its log.
6. Run the site's Tests on the branch, bring it to `main`, and wait until `https://52in1.com/data/release.json` names the commit.

To take it down: delete `games/shelf-of-worlds`, `covers/shelf-of-worlds`, its lines in `data/added.json`, `data/source-dates.json` and `data/import-registry.json`, its name in `assets/js/lab/groups.js` and its patch note (or `git revert` the commit), and push.

When other work goes into the site right behind ours, our own build may be skipped (its check still says success): `data/release.json` then names the newer commit, which holds ours too. Look at that file before you say it is live.
