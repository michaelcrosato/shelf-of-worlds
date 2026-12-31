# A shelf of worlds

Twenty small 3D worlds, and the room they stand in, that you can walk, ride, skate, sail, sled, swim, glide, climb and drive through in a browser. They all run on one shared engine: open `index.html` from any web server and pick one, or step into the shelf room, where all the others stand on a shelf as small lit models.

| World | What you do there | How it was made |
| --- | --- | --- |
| **The shelf room** | A loft on a quiet evening. Walk along the shelf, lean in to a model, and go through the glass into its world | Drawn in code |
| **Night market** | Cook a shift at the noodle bar, find five lamp cells in the rain to light the big sign, and take the last hot boxes round the canals by boat | Built twice from one plan: drawn in code, and modelled in Blender. Swap between them in its menu |
| **Summer park and avenue** | Walk or cycle a big city park and the busy street beside it, throw a ball for the dog, and bring a band back its sheet music | Drawn in code |
| **Reef dive** | Swim over coral, through a cave and into a sunken ship, photograph the sea life, wake an old mosaic, and go down in a small yellow submarine | Drawn in code |
| **Harbour at golden hour** | Take a launch out, fish, follow dolphins to the island, climb the lighthouse, and dance on the quay after dark | Drawn in code |
| **Snow village** | Ride a sled run, win a snowball fight, find five lost lanterns for the big tree, and take the old lift up to ski down by day and by torchlight | Drawn in code |
| **Sky islands** | Glide the morning post between seven islands above the clouds, and race the Cloud Cup against five others | Drawn in code |
| **Canyon rally** | Slide a small car round a desert loop, against the clock or three rivals | Drawn in code |
| **Toy room** | As tall as a pencil: drive the train, mend the great domino chain, and build a marble run of your own while the child sleeps | Drawn in code |
| **Jungle temple** | Climb and swing into a sleeping temple, wake it with sunbeams and old mirrors, and go home by raft down the river | Drawn in code |
| **Rooftops at blue hour** | Run, vault, slide and zip over a city at dusk with six parcels to deliver | Drawn in code |
| **Moon base** | Bound about in low gravity, drive the rover, bring the lights back on, and take a rocket up and a lander home by hand | Drawn in code |
| **Lantern fair** | Ride the coaster and the big wheel, win something silly at the stalls, and visit the Polite Ghosts | Drawn in code |
| **Fox wood** | Be a young fox in an old wood with four seasons side by side: follow your nose, pounce, and turn the year | Drawn in code |
| **Night train** | Be the steward on a sleeper through snowy mountains: carry the tea, catch the mail, find whose things are whose, and drive the last climb | Drawn in code |
| **Little golf** | Nine holes on a table top, each a model of another world. Pull back, aim, let go, alone or in turns | Drawn in code |
| **House of doors** | Find seven door knobs in a tall old house whose doors open somewhere else altogether | Drawn in code |
| **Painted valley** | Carry a brush as tall as you are through a half painted valley, and bring back its colour | Drawn in code, as ink and wet paint |
| **Skate yard** | An old swimming bath with its pools empty: push, carve, grind and string tricks together before the water comes back | Drawn in code |
| **Small planets** | Eight worlds, each a minute's walk round. Jump from one to the next, plant bridges, and light the one that went dark | Drawn in code |
| **Valley of giants** | A herd of animals as big as houses in a misty valley: find all seven, learn what each likes, and ride with them to the high meadow | Drawn in code |

Most worlds also have a timed run with medals and a ghost of your best try. The menu's **To do** page lists everything a world offers and how you did. A second controller lets a second person join in every world, on a shared screen, and in most of them the menu changes the time of day and the weather.

- **A cat in every world.** Listen for it, come close slowly and stroke it. From then on it knows you.
- **A card of the day.** One small task a day, the same for everybody, with a mark in the passport when it is done. A day missed is simply blank.
- **Second chapters.** Ten worlds go on after their first story: a storm in the harbour, the canals by boat, a night in the toy room, a race in the sky, a launch from the moon, a day on skis and more. You can go straight to one from the first screen.
- **On a phone's home screen, and without a network.** Add the page to your home screen, and the worlds you have opened start without a connection.
- **How it runs.** A page in the menu that measures how smoothly the worlds run on your own device. What it finds stays there.

"Drawn in code" means there are no model or picture files at all: every wall, tree, face, wave and sound is worked out by the scripts when the world opens. The Blender market is the one that downloads models (about 7 MB).

## Try it

```sh
npm start            # then open http://localhost:8080
```

There is nothing to build. The page is plain JavaScript modules, and [three.js](https://threejs.org) comes from a public file server. `npm install` is only needed for the tests and for taking pictures without a browser.

## Controls

Made for a controller first, with a keyboard and mouse and a phone each getting controls of their own. Prompts follow whatever you touched last. The full list is in the menu under **Controls**, and the rules behind it are in [docs/CONTROLS.md](docs/CONTROLS.md).

| | Controller | Keyboard and mouse | Touch |
| --- | --- | --- | --- |
| Move | Left stick | W A S D or arrows | Thumb anywhere on the left half |
| Look | Right stick | Mouse | Drag on the right half |
| Sprint | L3 or R2 | Shift | Push the stick to its rim |
| Jump | Cross | Space | Round button |
| Use | Triangle | E or click | A button that comes up when there is something to use |
| Menu | Options | Esc | Round button, top right |

## What is in here

- `engine/` is the shared part: graphics (`gfx`), movement and collisions (`play`), controls (`input`), sound (`audio`), menus (`ui`) and a kit of ready-made things such as houses, cars and street lamps (`kit`). [docs/ENGINE.md](docs/ENGINE.md) says what each piece does.
- `worlds/` has one folder for each world, and `worlds/list.js` puts them on the first screen.
- `worlds/_starter/` is the smallest world that works. [docs/NEW-WORLD.md](docs/NEW-WORLD.md) shows how to turn a copy of it into a new one.
- **Pictures and a passport.** In every world you can stop time, fly the camera and keep a picture. The passport on the first screen has a page and a stamp for each world.
- `tools/` takes pictures of a world without a browser. `tests/` plays every world with a pretend controller, keyboard and phone. `blender/` holds the scripts behind the Blender market.
- [docs/CREDITS.md](docs/CREDITS.md) lists everything here that somebody else made.

## Checks

```sh
npm test                 # all worlds, all kinds of control, no browser needed (several minutes)
npm test -- reef         # one world
npm run pictures -- park --shots start,bridge     # pictures into shots/
```

Every push also runs these on GitHub, and opens the page in a real Chromium at TV, laptop and phone sizes. Its pictures are kept with the run under "browser-pictures".
