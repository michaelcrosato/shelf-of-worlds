# The engine

Plain JavaScript modules on top of three.js, drawn with WebGL2. No build step: what is in the folder is what runs.

**Why WebGL2 and not WebGPU?** Phones and TVs people already own run WebGL2 well today, and every effect here fits in it. The drawing code sits behind `engine/gfx/renderer.js`, so a move later touches one folder.

## Opening a world

Much of the pure number work is done beside the page: `engine/beside.js` hands bodies, animals, sounds, leaf sheets, thinned shapes and part of the lamp light to a second thread (`beside-worker.js`), and the page does it itself where threads are refused, break or stay silent. What is the same from world to world (light grids, ground maps, leaf sheets) is kept in memory under a fixed ceiling, so that the next world opens faster. `node tests/opening.mjs [world ...]` measures it.

1. **Everything is asked for at once.** `index.html` lists the engine's own files, so the browser fetches them side by side. The code of the world you are looking at on the first screen comes over while you read about it.
2. **A world builds itself in slices** (`World.open`). `build` is a generator: each `yield` lets the page draw the loading line, and may bring new words. A step should stay under about 100 ms on a desktop, since a phone takes three to four times as long. Heavy loops belong in plain functions that the generator calls: browsers never make a loop inside a generator fast.
3. **Work that can wait is put off.** `R.later` holds jobs for this thread that are done a slice at a time (painted maps, people's bodies). `R.soon` holds jobs that run on beside it (surfaces and clouds drawn on the card, the sorting of still shapes on a second thread).
4. **All shaders are asked for together** and compile side by side where the browser can (`Renderer.warm`, `ready`, `proof`). A shader the card refuses is named in the console.
5. **Leaving gives everything back.** `Renderer.free` lets go of every shape, picture and program a world made. A world must not leave itself behind in a list that outlives it: hold it in a `WeakRef`, or let go at the end. `tests/phones.mjs` opens all worlds in turn and counts what is left.

## One frame

1. **Shadows.** Three maps: near you (redrawn as you walk, a part each frame, then swapped in whole), the whole world (drawn once), and moving things (every frame).
2. **Mirror**, only where a world has flat water or a wet street.
3. **The scene** in high dynamic range, with multisampling where the device can afford it.
4. **Corner shading, haze with light shafts, glow, and the final grade.** Corner shading (`gfx/corners.js`, Sharp and up) darkens where things meet and lets a coloured wall or cloth tint what stands next to it. On a phone the last pass also smooths edges, in place of multisampling.

**Still things are drawn in one call for each surface** (`gfx/still.js`, `gfx/cells.js`). `W.add` sorts a big still shape into small cells of the ground. Each camera then asks only for the cells it sees, nearest first, in a single call with many stretches (`WEBGL_multi_draw`; without it, one call for each). At Low and Medium a cell further off is drawn from a shorter list of the same corners, in which whatever is smaller than a dot or two has been drawn together. Edges, colours and thin rails are kept, and smooth flat stretches lose the most. `Scatter` does the same for copies: one call for each shape and distance, with the copies in view moved to the front.

**The page watches its own frame rate** (`App.pace`). It goes by the middle of each half second, so one long frame counts for nothing. Too slow: it draws a little softer. Room again for a while: a little sharper. A step up that turns out too much is taken back, and the next try waits three times as long, so a hot phone settles. A phone that cannot hold sixty is given an even thirty. The level is remembered for the next visit.

**Settings.** The menu calls them Smoothest, Smooth, Sharp, Sharpest and Finest (`low`, `medium`, `high`, `ultra`, `finest` in code). Finest is for a computer with a real graphics card: sharper shadows, twice the looks for corner shading, haze at full size, and more of everything that grows. Automatic never picks it, and opens at Sharp on a computer. On a phone it reads the graphics card's name and memory (`strength` in `app.js`) and opens at Smoothest or Smooth. `forPhone` in `renderer.js` then trims the setting for a small screen: about 0.64 or 0.98 million dots, no multisampling, smaller shadows.

**If the phone takes the graphics away** (`webglcontextlost`), a line says so and a button opens the world again where you were.

## Light

- **Sun and sky** (`gfx/sky.js`, `gfx/skyvis.js`). The sky is computed, clouds, stars, moon and northern lights included. As a world opens, the engine works out how much sky each spot can see and what colour the ground throws back, so shade under trees and between houses is right without baked files.
- **Shadows of the sun** are sharp where they begin and grow softer the further they fall, at Sharp and up (`softSun` in `gfx/glsl.js`). A world sets how soft with `look.shadow.soft`.
- **Under the feet** of everybody near you lies a soft shade, at every setting, so that nobody floats (`gfx/contact.js`). It is one drawing call for a whole crowd.
- **People catch light by what they are made of**, at Sharp and up: a nap on cloth, warmth at the edge of skin, a band of shine in hair.
- **Lamps** (`gfx/lightgrid.js`). Any number of lamps are worked out once into a 3D grid, with shadows and one bounce. Walls, people, rain, steam and haze all read that grid, so three hundred lamps cost the same as one. A second set can be faded in later, for a finale.
- **Baked light** from Blender, in maps or on the corners of a mesh, goes through the same shader.
- **Under water** (`gfx/under.js`): colour lost with depth, moving caustics, light shafts and the surface seen from below.

## Pieces

| Folder | What it gives a world |
| --- | --- |
| `gfx/geo.js` | The modelling kit. Boxes, turned shapes, tubes, cloth and lettering, with surface, colour, shine and glow on every corner |
| `gfx/textures.js` | Over 35 surfaces worked out on the graphics card: brick, setts, bark, snow, coral. Also sheets of leaves |
| `gfx/people.js`, `figure.js`, `hair.js`, `wardrobe.js`, `motion.js`, `poses.js` | A crowd with one drawing call for each kind of outfit. Bodies, heads and hands are carved from simple forms, with eighteen kinds of hair and a wardrobe. Faces blink, look about, smile and talk. Poses are pure maths: walk, run, sit, row, skate, play the trumpet |
| `gfx/rooms.js` | Rooms behind windows, worked out in the shader: homes, shops, car seats. One flat pane each |
| `gfx/still.js`, `cells.js`, `cells-worker.js` | Still shapes in one call: cells in view, shorter lists for far off, sorted on a second thread |
| `gfx/clouds.js`, `dust.js`, `turf.js`, `grove.js`, `extras.js`, `batch.js` | Clouds to fly through, dust and tyre marks, near grass, trees and far crowds that cost little, copies culled by view |
| `gfx/lunar.js`, `prints.js` | Airless light with a torch, a starry sky with the Earth; foot prints, tracks and thrown dust |
| `gfx/passing.js` | A country that goes by, for a world inside something that travels: the carriage stands still, and the land is bent along the line as it is drawn |
| `gfx/through.js`, `play/doors.js` | Openings that show another place and can be walked through, larger or smaller on the far side |
| `gfx/floor.js` | The ground at your feet: small real things laid round the player by kind of ground, with relief near by |
| `gfx/gale.js`, `squall.js`, `play/heavy.js` | A sea that gets up, storm light, a boat that feels it |
| `gfx/abyss.js`, `play/sub.js` | Water where no daylight comes: silt that hangs, slow snow in a lamp, lights that belong to somebody. And a small, heavy, gentle submarine with two lamps that follow your eyes |
| `gfx/stage.js`, `ghost.js`, `play/dark.js` | A place without a sun: a handful of lamps that turn, change colour and throw shadows, two places in one scene that never see each other, ghosts with manners, and a round car that takes you from scene to scene with a lantern |
| `gfx/paint.js` | A world of pencil and paper that wakes up where colour is put down: it spreads, runs downhill, mingles and dries with an edge. It draws the end of the picture itself |
| `play/roll.js` | A ball that rolls truly and always the same way for the same stroke |
| `gfx/foliage.js` | Trees that grow from rules, grass that bends round you, scattered rocks and plants, painted ground |
| `gfx/water.js`, `wet.js`, `weather.js` | Lakes, a sea with real waves that boats ride, wet streets, rain, snow, steam, fire, sparks, flocks of birds and fish |
| `play/space.js` | What is solid and what can be stood on |
| `play/move.js`, `glide.js`, `car.js` | Ways of getting about: on foot, bike, boat, sled, swimming, a wing, a car with real tyres |
| `play/low.js`, `fish.js`, `lens.js` | Low gravity walking, a rod and a fight with a fish, a camera you look through and a log of its pictures |
| `play/loose.js` | Loose things with weight: boxes and balls that push, stack, topple and sleep |
| `play/trial.js` | Timed runs: gates, a clock, medals, a ghost of your best. `worlds/sky/cup.js` builds a whole race on it, with five others in the air |
| `play/way.js` | The ways people can really walk, as lines that join. The mark goes along them: round walls, over bridges, up the right stair |
| `play/show.js` | A look at what has just happened: the camera leaves for a few seconds and comes back. `camera.glance` only turns it |
| `play/cat.js` | The cat of every world, all from one mesh: its coat, moods and voice, how it hides, meets you and is stroked. Each carries a soft light of its own for whoever is close |
| `play/day.js`, `cards.js` | The card of the day: worked out from the date, noticed by the game itself, kept in the passport |
| `play/camera.js` | A camera that follows, keeps out of walls, and swings back behind you when left alone |
| `play/life.js` | Walkers on paths, traffic that stops at lights and brakes for people, things to use, things to find |
| `input/` | Controller, keyboard, mouse and touch as named actions. See [CONTROLS.md](CONTROLS.md) |
| `audio/` | Every sound, instrument and tune, worked out in code and played back. No sound files. See [SOUND.md](SOUND.md) |
| `audio/rails.js` | A night on the rails: wheels over the joints from inside and out, a tunnel, steam, a whistle, sliding doors, tea in cups |
| `ui/` | First screen, menus, prompts and messages |
| `ui/gauge.js` | How it runs: a page that measures twenty seconds of play, or goes through all worlds in turn, and says in plain words what it found. It sends nothing anywhere |
| `ui/pages.js` | The last pages of the passport: the cats that know you, and the cards of the day by the month |
| `kit/` | Ready-made houses, cars, bikes, animals and street furniture |

### The shelf room

`worlds/shelf` is a world like the others, and the way into them: every world stands on its shelf as a model (`worlds/<id>/model.js`, gathered in `worlds/models.js`). It says `home: true` in `worlds/list.js`, so nothing that counts worlds counts it. A model is one mesh with a small light and sky of its own (`tiny.js`), so each costs one call, and only those close by are awake. Going in is one move of the camera, through the glass, while the world behind it opens. The cats you have found sleep there, the pictures you took hang on a string, and the window shows the hour your own clock says.

### Pictures and the passport

- `play/snap.js`: the free camera, its nine lights, soft focus, frames, poses and the shutter. The picture is drawn at twice the screen (4.6 million dots at most on a phone, 8.8 elsewhere) and copied in the same task, because the 3D canvas is wiped once it has been shown. `R.optic` is the one hook it needs in the renderer: a pass between the picture and its glow.
- `ui/darkroom.js`: what the player sees of it. `ui/album.js`: three dozen small copies in this browser, the oldest out first; where storage is refused they last until the page is closed. A file is offered only where a page may hand one out.
- `ui/passport.js` and `ui/stamps.js`: the book, drawn on a 2D canvas with real buttons over it, its words written out for a screen reader. With every stamp in, `app.gold` puts a gold trim on the player everywhere.

## Budget

Shadows counted, on a phone held sideways:

| | Drawing calls | Triangles |
| --- | --- | --- |
| Smoothest (`low`) | under 180 | under 350,000 |
| Smooth (`medium`) | under 180 | under 700,000 |
| Sharp (`high`) | under 250 | under 900,000 |

Opening: under 2.5 seconds of script on a desktop, no single step over 200 ms. Script for a frame: under 3 ms on a desktop, and as little garbage as you can: a list or an object made anew for each of a hundred things, sixty times a second, is what makes a phone hitch.

`node tests/smooth.mjs <world>` measures this and fails when a world gets worse: garbage and script for a frame of an ordinary walk, the dearest of six places seen in play, and whatever is still made after the start. The aim is 40 KB of garbage a frame. What helps, from most to least:

- Ask less often. A bubble far below the water does not need the height of the waves, and somebody behind you does not need a new pose every frame.
- `Net` in `play/space.js` remembers heights of the ground on a net of half metres, for the many who only need to know roughly.
- Numbers with a fraction make garbage when they pass between big functions. Hand them over in one shared `Float64Array` (`V` in `gfx/poses.js`), and use `len2` and `len3` from `engine/fast.js` for lengths, not `Math.hypot`.
- Give everything of one kind the same fields from the start (`SLOTS` in `gfx/people.js`).
- No `...`, no `[a, b] = ...` and no new functions in what runs every frame.

Garbage for a frame of a walk, in KB: shelf 19, doors 31, golf 32, market 39, paint 39, skate 39, moon 45, roofs 50, canyon 52, toys 52, village 68, sky 69, fair 74, jungle 83, fox 86, train 87, planets 102, harbour 106, reef 121, park 127, giants 138. Most of what is left is three's own work and numbers handed between functions.

Where it stands (the start of each world at `low`, on a phone held sideways, then the dearest view that is seen in play):

| | Calls | Thousand triangles | | Calls | Thousand triangles |
| --- | --- | --- | --- | --- | --- |
| Market | 73, 96 | 344, 344 | Roofs | 67, 73 | 258, 278 |
| Park | 131, 167 | 284, 322 | Fair | 95, 133 | 252, 291 |
| Reef | 86, 116 | 209, 354 | Fox | 53, 56 | 274, 322 |
| Harbour | 118, 121 | 334, 336 | Train | 65, 94 | 213, 328 |
| Village | 80, 94 | 312, 312 | Golf | 62, 65 | 190, 204 |
| Sky | 116, 122 | 312, 358 | Doors | 36, 45 | 129, 222 |
| Canyon | 87, 87 | 349, 356 | Painted valley | 56, 60 | 250, 253 |
| Toys | 124, 161 | 214, 333 | Skate yard | 57, 60 | 136, 136 |
| Moon | 120, 134 | 190, 248 | Small planets | 45, 70 | 138, 200 |
| Jungle | 137, 137 | 300, 300 | Shelf room | 28, 38 | 156, 209 |
| Giants | 74, 90 | 279, 311 | | | |

All are within the limit for calls. Over the one for triangles, each by three in a hundred or less, are the reef during its timed run, the canyon in its dunes, and the sky while six flyers stand at the line: so many things stand within a few steps of you there that no far version helps. The market and the park come close at their starts, and go over it by as much when a crowd walks by. On a larger screen the reef's timed run comes to 392.

- `npm run pictures -- <world>` prints calls and triangles for each view. Add `--phone --q low` to see a world as a phone draws it.
- `node tools/stands.mjs` makes the table above.
- `BLANK=1 node tests/...` runs any test on a picture card that only counts (`tests/blank.mjs`), about ten times as fast.
- `node tests/smooth.mjs [world ...]` checks garbage, script, calls and triangles, about ten seconds a world.
- `node tests/phones.mjs` checks the rest of what this page promises for phones, `node tests/leaks.mjs` that a third visit costs no more than the second.
