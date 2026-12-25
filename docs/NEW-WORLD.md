# Making a new world

1. Copy `worlds/_starter` to `worlds/yourname`.
2. Add a line for it to `worlds/list.js`: an id, a title, one line of words, four colours, and how to load it.
3. Run `npm start` and open `http://localhost:8080/#yourname`.
4. Give it a `cover` view in `views.js` and run `npm run covers -- yourname` for its picture on the first screen.

## What a world file holds

| Field | What it is |
| --- | --- |
| `schemes` | Ways of getting about, for the Controls page: `walk`, `bike`, `boat`, `sled`, `swim` |
| `people` | The most people it will ever have, you included |
| `bounds` | `[x0, z0, x1, z1]`, as far as you can go |
| `map` | `{ org, size, height(x, z), cell }`: the ground, and the area the light is worked out for |
| `ground` | `(x, z) => 'grass'`: the sound of footsteps there |
| `start` | `[x, z, facing]` |
| `surfaces`, `leaves` | Which surfaces from `gfx/textures.js` it uses. Fewer opens faster |
| `hero` | What you wear |
| `look(R)` | Sun, sky, haze, wind, shadows and the colour grade |
| `*build(W)` | Makes everything. `yield` often, with a few words now and then: that is what keeps the opening screen moving. No step over about 100 ms on a desktop, and heavy loops in plain functions, not in the generator itself |
| `ready(W)`, `hello(W)` | Just before it shows, and just after |
| `update(W, dt)` | Every frame |
| `use(W)`, `bell(W)` | The use and bell buttons, when nothing nearby wanted them |
| `sounds(W)` | Loops and music |
| `menu(W)` | Extra lines in the menu |
| `forget(W)` | Clears what this world saved, for "Start this world again" |
| `two`, `skies` | Whether two can share it, and its other hours and weathers. See below |

## Handy things on `W`

- `W.add(geo, { cast, cells, actor, ... })` puts a shape in the world. Anything still and big is sorted by place and drawn in one call, so that parts out of sight cost nothing; `cells: [16, 16]` says how large a part may be at most. Add things of one surface together: each `W.add` is one drawing call. `actor: true` is for things that move.
- `W.space.box / post / wall / deck` make things solid or good to stand on.
- `W.crowd.person({ ... })` adds somebody. `W.spots.add({ x, z, r, label, use })` makes something usable.
- `new Quest(W, { items, words, after, take })` is a hunt, saved on the player's device.
- `W.board(mover)` and `W.off(x, z)` get on and off things.
- `W.ui.say('<b>Cook:</b> "..."')`, `W.sound.play('take')`, `W.input.rumble(.3)`, `W.after(2, () => ...)`.

## Two players

`two: 'free'` lets the second player do everything here, `two: 'walk'` lets them walk along and find things, and leaving it out keeps a world for one. The screen is shared by the engine: shadows, sky and lamps are drawn once, haze, water mirror and picture once for each half, one quality step lower.

**The one idea to know:** `W.me`, `W.input`, `W.ui`, `W.cam`, `W.mover`, `W.feet`, `W.near`, `W.trial` belong to *whoever is playing just now*. The engine hands them over and calls the same code for the other player, so most of a world works for both without a change: prompts, spots, `use`, `on`, `step`, `W.after` and `W.each` all run as the player they belong to. Never keep one of these in a variable that outlives the frame. Read `W.me` again, or take a mover's own `me`.

| Field | What it is |
| --- | --- |
| `mine: ['sled', 'seat']` | What else on `W` each player has of their own. They start as undefined for player two; `join` fills them |
| `guest: { top, trim, ... }` | What player two wears, over `hero` |
| `join(W)`, `leave(W)` | Called as player two: make their vehicle, and put away what they made or were holding |
| `second(W, dt)` | Called as player two after `update`: the part of `update` that is about one person. Put that part in a function and call it from both |
| `see(W)` | Called before each half is drawn, with `W.R.camera` in place: whatever picks by the camera (scatters, trees, grass, what is out of sight) |
| `only: /boat|drill/` | With `'walk'`: labels of spots that stay player one's |

- `W.everyone` is the people playing (one or two), `W.nearest(x, z)` the closer one, `W.of(person)` the player a person belongs to (or null), `W.afar(x, z)` how far a place is from the nearest camera. Walkers, animals and traffic should use these and not `W.me` or `W.R.camera`.
- `W.as(player, () => ...)` does something as one of them, `W.all(() => ...)` once as each. `W.first`, `W.two` and `W.who` are the players; `W.who.n` is 0 or 1.
- A `Trial` is raced together in a `free` world. `go(W)` is called for each; give it `beside: 2.2` (metres) or a function for where the second one starts. Each has gates, a clock and splits of their own, and only player one's time is kept.
- Something only one of them should see (a line to aim along) goes on layer `1 + W.who.n`: `mesh.layers.set(1 + W.who.n)`.
- `new Along(W, { on, group, seat, out })` from `play/along.js` gives player two a seat in what player one drives.
- Try it: `node tests/two.mjs yourname`, `node tests/two.mjs yourname portrait`, and `node tools/look.mjs yourname --two side --shots a,b`, with views that use `W.as(W.two, () => ...)`.

## Photo mode and the passport

Both work in a new world without anything from you. Two small things make them better:

- `worlds/<id>/passport.js`, a light file of its own, because the passport reads it without opening the world. `export const stamp = { shape, ink, ring, art }` is the stamp (how to write one is at the top of `engine/ui/stamps.js`), and `export const passport = s => ({ done, lines })` says when it is earned and what stands on the page. `s('key')` reads `pw:<id>:key`; `s.story(5)`, `s.run(name, trialId, medals)`, `s.part(name, got, of)`, `s.best(name, value, v => words)` and `s.tick(name, yes)` each make a line. Copy a neighbour's, and add a line for it in `worlds/passports.js`. Without the file a world gets a plain star and what is known of every world.
- `photo: { poses: [{ name }, { name, on(W, me, dt), off(W) }] }` on the world, when the player is no person (the usual poses need `engine/gfx/people.js`). `W.unseen` is true while they want to be out of the picture; `W.me.visible` already follows it.

While a picture is taken `update` runs with `dt` at 0 (or very small) and nobody's hands on the controls, so divide by nothing that comes from `dt`. `node tests/photo.mjs pad yourname` and `node tests/passport.mjs` check them.

## Time and weather

```js
skies: {
  day: { name: 'Hot afternoon', help: 'The sun still high.', set: { lamps: 0, rain: 0 } },     // the first is the world's own look
  rain: { name: 'Summer shower', help: 'Warm rain, wet paths.', set: { rain: 1 }, look: { wet: 1, sunCol: [.95, .9, .78], sky: { ... }, haze: { ... }, grade: { ... } } }
},
weather(W, v, dt) { W.glows.set(v.lamps); W.rain.set(v.rain); W.sound.rate('shower', v.rain); }
```

The menu then has a page for it, and any of them comes in over about three seconds while people play. `look` says only what differs from `def.look`; `set` is a list of numbers of your own, handed to `weather` on their way. Changing the sun redraws the shadows and reflections by itself. `turned(W)` is called when the light has moved far enough for something of yours to be worked out again.

- A world that writes to the sky or the sun itself every frame (`uSkyUp`, `uSunCol`, `skyU`) has to start from the values as they are now: take them in `weather(W, v, dt, S)` from `S.cur` (`up`, `side`, `back`, `sunCol`, `aurora`, ...).
- Lamps of a light grid: `const light = useLighting(R, li)`, then `light.dim = v.lamps; light(W.fin)`, not more than about ten times a second. In a world of sun alone: `new Glows(R, lamps)` and `new Beams(R, cars)` from `gfx/lampglow.js`.
- `shower(R)` in `gfx/weather.js` is rain by daylight, or sand on the wind with `lean`. `look.wet` makes paths shine and puddle. Leave `wind` as it is: what drifts with it would jump.
- A story that changes the hour by itself keeps doing so. Give its sky `is(W)` and `pick(W)`, as the harbour does, so that there is one page and not two.
- `node tests/skies.mjs yourname`, and `node tools/look.mjs yourname --sky rain,day --shots start,cover`. Look at every one of them.

## Before it is done

```sh
node tools/look.mjs yourname --size 640x360     # pictures, drawing calls and triangles for each view
node tests/controls.mjs pad yourname            # and keys, touch, touch yourname portrait
```

Give it a story test of its own in `tests/worlds/yourname.mjs`, which plays it from start to finish. The others are good to copy from.
