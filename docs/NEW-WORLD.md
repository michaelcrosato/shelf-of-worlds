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
| `*build(W)` | Makes everything. `yield` often, with a few words now and then: that is what keeps the opening screen moving |
| `ready(W)`, `hello(W)` | Just before it shows, and just after |
| `update(W, dt)` | Every frame |
| `use(W)`, `bell(W)` | The use and bell buttons, when nothing nearby wanted them |
| `sounds(W)` | Loops and music |
| `menu(W)` | Extra lines in the menu |
| `forget(W)` | Clears what this world saved, for "Start this world again" |

## Handy things on `W`

- `W.add(geo, { cast, cells, actor, ... })` puts a shape in the world. `cells: [16, 16]` cuts a big one up so that parts out of sight cost nothing. `actor: true` is for things that move.
- `W.space.box / post / wall / deck` make things solid or good to stand on.
- `W.crowd.person({ ... })` adds somebody. `W.spots.add({ x, z, r, label, use })` makes something usable.
- `new Quest(W, { items, words, after, take })` is a hunt, saved on the player's device.
- `W.board(mover)` and `W.off(x, z)` get on and off things.
- `W.ui.say('<b>Cook:</b> "..."')`, `W.sound.play('take')`, `W.input.rumble(.3)`, `W.after(2, () => ...)`.

## Before it is done

```sh
node tools/look.mjs yourname --size 640x360     # pictures, drawing calls and triangles for each view
node tests/controls.mjs pad yourname            # and keys, touch, touch yourname portrait
```

Give it a story test of its own in `tests/worlds/yourname.mjs`, which plays it from start to finish. The others are good to copy from.
