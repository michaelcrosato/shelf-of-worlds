# The engine

Plain JavaScript modules on top of three.js, drawn with WebGL2. No build step: what is in the folder is what runs.

**Why WebGL2 and not WebGPU?** Phones and TVs people already own run WebGL2 well today, and every effect here fits in it. The drawing code sits behind `engine/gfx/renderer.js`, so a move later touches one folder.

## One frame

1. **Shadows.** Three maps: near you (redrawn as you walk), the whole world (drawn once), and moving things (every frame).
2. **Mirror**, only where a world has flat water or a wet street.
3. **The scene** in high dynamic range, with multisampling where the device can afford it.
4. **Corner shading, haze with light shafts, glow, and the final grade.**

The page watches its own frame rate and draws a little softer or sharper to stay smooth (`App.pace`). Detail can also be set by hand: Low, Medium, High, Ultra.

## Light

- **Sun and sky** (`gfx/sky.js`, `gfx/skyvis.js`). The sky is computed, clouds, stars, moon and northern lights included. As a world opens, the engine works out how much sky each spot can see and what colour the ground throws back, so shade under trees and between houses is right without baked files.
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
| `gfx/clouds.js`, `dust.js`, `turf.js`, `grove.js`, `extras.js`, `batch.js` | Clouds to fly through, dust and tyre marks, near grass, trees and far crowds that cost little, copies culled by view |
| `gfx/lunar.js`, `prints.js` | Airless light with a torch, a starry sky with the Earth; foot prints, tracks and thrown dust |
| `gfx/foliage.js` | Trees that grow from rules, grass that bends round you, scattered rocks and plants, painted ground |
| `gfx/water.js`, `wet.js`, `weather.js` | Lakes, a sea with real waves that boats ride, wet streets, rain, snow, steam, fire, sparks, flocks of birds and fish |
| `play/space.js` | What is solid and what can be stood on |
| `play/move.js`, `glide.js`, `car.js` | Ways of getting about: on foot, bike, boat, sled, swimming, a wing, a car with real tyres |
| `play/low.js`, `fish.js`, `lens.js` | Low gravity walking, a rod and a fight with a fish, a camera you look through and a log of its pictures |
| `play/loose.js` | Loose things with weight: boxes and balls that push, stack, topple and sleep |
| `play/trial.js` | Timed runs: gates, a clock, medals, a ghost of your best |
| `play/camera.js` | A camera that follows, keeps out of walls, and swings back behind you when left alone |
| `play/life.js` | Walkers on paths, traffic that stops at lights and brakes for people, things to use, things to find |
| `input/` | Controller, keyboard, mouse and touch as named actions. See [CONTROLS.md](CONTROLS.md) |
| `audio/sound.js` | Every sound and tune, made from oscillators and noise. No sound files |
| `ui/` | First screen, menus, prompts and messages |
| `kit/` | Ready-made houses, cars, bikes, animals and street furniture |

## Budget

At Medium, aim for under 350 drawing calls and 900,000 triangles a frame with shadows counted. `npm run pictures -- <world>` prints both for each view.
