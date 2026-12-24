# The Blender market

These scripts make the second version of the night market: the one you get from "See it built in Blender" in its menu.

- `mklayout.py` writes the plan that both versions share (`layout.json` here, `../worlds/market/layout.js` for the page).
- `market.blend` is the finished street. `characters.blend` holds the hero and the townspeople, rigged, with nine animations each.
- Everything the page loads ends up in `../worlds/market/assets/`.

## Building it again

Needs Python 3.13 with `bpy` 5.3.1, `numpy` and `pillow`. Run inside this folder, in this order:

1. `python b_scene.py` models the street (about 15 seconds).
2. `python b_tiles.py` and `python b_pics.py` render the surfaces, signs and window interiors.
3. `python b_bake.py 48 1536` works out the light on every surface (about 18 minutes on 4 cores), then `python b_denoise.py lm_ground lm_big lm_facade lmf_ground lmf_big lmf_facade`.
4. `python b_people.py model`, then `hero`, `npc` and `export` in place of `model`, sculpt, texture, rig and animate the people.
5. `python b_export.py light tiles pics mesh glb` writes the files for the page. `glb` also writes the whole street as one file for other tools.
