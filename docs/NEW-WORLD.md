# Making a new world

1. Copy `worlds/_starter` to `worlds/yourname`.
2. Add a line for it to `worlds/list.js`: an id, a title, one line of words, four colours, and how to load it. Then give it a place on the shelf in `worlds/shelves.js`: a bay, a short name, one line, which part of its picture to keep, and, if it has one, its second chapter and how to go straight there (`#world/chapter` opens it from an address). A world that is not in there still shows, at the end.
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
| `lead(W)`, `via(W, it)`, `spot(W)`, `far(d, it, W)` | The mark that shows the way: when it comes by itself, which way round it goes, where it points once the quest is done, and the words under it. See "Showing the way" |

## Handy things on `W`

- `W.add(geo, { cast, cells, actor, ... })` puts a shape in the world. Anything still and big is sorted by place and drawn in one call, so that parts out of sight cost nothing; `cells: [16, 16]` says how large a part may be at most. Add things of one surface together: each `W.add` is one drawing call. `actor: true` is for things that move.
- `W.space.box / post / wall / deck` make things solid or good to stand on.
- `W.crowd.person({ ... })` adds somebody. `W.spots.add({ x, z, r, label, use })` makes something usable.
- `new Quest(W, { items, words, after, take })` is a hunt, saved on the player's device.
- `W.board(mover)` and `W.off(x, z)` get on and off things.
- `W.ui.say('<b>Cook:</b> "..."')`, `W.sound.play('take')`, `W.input.rumble(.3)`, `W.after(2, () => ...)`.

## Showing the way

Somebody who opens your world for the first time should not have to know a button for help. There is one mark, a small sign in the air with a distance under it, and it always points at the next thing: the nearest item of `W.quest`, the next gate of a timed run, or `spot(W)` when the quest is done. The player calls it with Create, the touchpad, Tab or the round button (`ping`). `W.ping = 6` shows it for six seconds from your own code.

**It comes by itself**, if you ask for it, in one of two ways. Both are the same clock (`World.lead`); take one of them.

- `W.quest.lead(dt)` in `update`, in every frame in which it fits (on foot, nobody talking, no game going on). It shows the mark once soon after the start, and again whenever nothing has been found for 50 seconds. `lead(dt, 40)` for another number. This suits a hunt.
- `lead: W => 9` in the world file: that many seconds after the last mark went it comes again, and 0 means not now. This suits a story that knows best itself: 4 seconds before the bag is picked up, never once two letters are delivered.

**It goes along ways that can be walked**, once you draw them:

```js
W.paths = new Way(W, [[[0, 47], [0, 8], [0, -26]], [[0, 8], [-14, 8], [-14, 26]]]);     // in build or ready: lines of [x, z], and y where one walks on something else than the ground
via: (W, it) => W.paths.to(W.me, it),                                                 // in the world file
```

Lines join wherever they come within 2.8 metres of each other. A line with `one = true` goes one way only (a slide), one with `tight = true` is a passage whose every corner has to be walked to; `{ ahead: 9, bend: 4, join: 2.8 }` are for going indoors, where all three are smaller. `via` may return a point of its own (`{ x, y, z, up, left }`), or null for straight on: that is how one is sent to the hole in the top of the reef first, and only then to the stone. `tests/guide.mjs` walks after the mark with a stick and nothing else, and has to arrive. Give your world a line in it.

**Looking, for a moment.** When something has just happened that people might miss:

- `W.cam.glance(W.me, x, z, .5)` turns the picture that way, smoothly, and leaves the player where they are. For somebody who starts to talk, or a door that opened behind you. `.5` keeps your own back out of the middle.
- `show(W, { eye, at, fov: 50, s: 4 })` from `play/show.js` lets the camera leave for a few seconds and come back. Whoever moves or looks about ends it at once. For a bridge that comes down across the valley. Not more than two or three in a world.
- `onward(W, 'The board by the ramp has a race on it.')`, from the same file, says once, a while after the story is done, what else there is.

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

## The model on the shelf

The shelf room shows every world as a small lit model of itself. A world without one still stands there, in a plain box with its picture on the front. To give yours its model, write `worlds/<id>/model.js` and add a line for it in `worlds/models.js`:

```js
export const model = {
  lamp: [.66, .80, 1],                                                   // the light it throws on the shelf
  day: { sun: [.5, .7, .5], col: [1.2, 1.1, .9], up: [.3, .4, .6], down: [.2, .2, .2] },     // its own small sky
  notes: [74, 79, 81],                                                   // played once as you step up to it
  build(K) {
    K.box.set({ l: 'plastic', c: [.5, .3, .16] }).box(.5, .04, .36);     // what it stands in: lit by the room
    K.g.set({ l: 'plastic', c: [.3, .6, .3] });                          // the little world: lit by its own day
    K.specks({ kind: 'snow', n: 40, at: [0, .25, 0], size: .003, box: [.2, .2, .15] });
    return (P, t) => { P[0].turn(t * .4); };                             // moves what was put in K.part(1)
  }
};
```

It is about .5 m wide, .36 deep and .45 high, stands on y = 0 and looks at you along +z. Pick a holder that tells the story: a snow globe, a bottle, a suitcase, a birdcage. Think of what is seen from two metres first: one clear shape, two or three colours, and one thing that moves. The rest of what `K` can do is at the top of `worlds/shelf/tiny.js`. Look at it with `node tools/look.mjs shelf --shots m_yourname`.

## A cat

There is a cat in every world. It is heard before it is seen, likes to be come up to slowly, and once it has been stroked it is found for good: it meets you when you come back, has its portrait in the passport, and may be seen asleep in the shelf room.

1. Give it a line in `CATS` in `engine/play/cat.js`: a name, a coat, one sentence, colours, and what it does with its day.
2. Hide it at the end of `build`:

```js
hide(W, 'yourname', [{ x: -5, z: 14, y: .5, ry: .5, pose: 'loaf' }, { x: -3, z: 12 }], {
  meet: [1.6, 8.2, .3],                                       // where it waits for you the next time, near the start
  hint: 'It knows every stall by smell. Try behind the umbrellas.'     // on the To do page until it is found
});
```

The first place is where it hides; the others are where it strolls to once it knows you. Give `y` where it sits on something, and `tight: true` where it has no room to stretch. Pick a place that asks for a little looking, a few steps off the way, with a metre of free ground beside it for you and for the camera. It carries a small light of its own that comes up as you come close, so it may well lie in the dark. `node tests/cats.mjs yourname` walks there from the start and strokes it.

## Cards of the day

Each day has one small task, the same for everybody, picked from the date. Give your world six to eight of them in `engine/play/cards.js`, each something of two to four minutes. The kinds are at the top of that file: a timed run in a kind time, something the world says has happened, a place to be (in a certain hour or weather if you like), a picture with something in it, and the cat. Ids never change once they are out, and new cards go at the end.

**`W.tell(what, value)`** is how a world says that something has happened: `W.tell('mail', score)`, `W.tell('snowman')`. Call it at the moment it is done, every time and not only the first. It costs nothing when no card waits for it. Timed runs and the cat do it by themselves. `node tests/days.mjs cards yourname` does every card you wrote, and checks that not quite is not enough.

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
node tests/guide.mjs yourname                   # whoever only follows the mark gets there
node tests/leaks.mjs yourname                   # three visits, and nothing stays behind
node tests/cats.mjs yourname                    # the cat can be reached, heard and stroked
node tests/days.mjs cards yourname              # every card of the day can be done
```

Give it a story test of its own in `tests/worlds/yourname.mjs`, which plays it from start to finish. The others are good to copy from.

`node tests/eyes.mjs "phone:#yourname" "laptop:#yourname;key:Tab;wait:800"` takes pictures of it in a real browser, words and buttons included, where one is installed (it is on GitHub, not on every desk). Each argument is a size (`tv, laptop, phone, side, small`), a place, and steps: `key:`, `click:`, `tap:x,y`, `wait:`, `shot`. They land in `shots/eyes`. Look at the first ten seconds on a phone held upright before anything else.
