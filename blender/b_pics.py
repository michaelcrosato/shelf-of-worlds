# Pictures for signs, windows, screens and the skyline, each one a small Blender scene rendered with Cycles.
import bpy, sys, math, random, os, numpy as np
from mathutils import Vector, Matrix
from b_common import *; from b_kit import text_mesh, curve, PI, sin, cos
RN = random.Random(5); R = RN.uniform; pick = RN.choice; FP = bpy.utils.resource_path('LOCAL') + '/datafiles/fonts/Inter.woff2'
def reset(w, h, ortho=1., samp=48, persp=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = samp; c.use_denoising = True; c.max_bounces = 5; s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '16'; k = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', k); s.collection.objects.link(o); s.camera = o; o.location = (0, 0, 5); k.type = 'ORTHO'; k.ortho_scale = max(1, w / h) * ortho if w >= h else ortho * 1.
    if persp: k.type = 'PERSP'; k.angle = persp
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0; return s
def mat(col, rough=.5, metal=0., emit=0., ecol=None, name='m'):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*(ecol or col), 1); b.inputs['Emission Strength'].default_value = emit
    return m
def obj(me, m, loc=(0, 0, 0), rot=(0, 0, 0), sc=(1, 1, 1)): o = bpy.data.objects.new('o', me); o.location, o.rotation_euler, o.scale = loc, rot, sc; bpy.context.scene.collection.objects.link(o); me.materials.append(m) if not me.materials else None; return o
def box(x, y, z, w, h, d, m, bev=.0, rot=(0, 0, 0)): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=rot); o = bpy.context.object; o.scale = (w, h, d); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m); bev and [setattr(b, k, v) for b in [o.modifiers.new('b', 'BEVEL')] for k, v in (('width', bev), ('segments', 3))]; return o
def cyl(x, y, z, r, d, m, rot=(0, 0, 0), n=32, r2=None): bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=d, location=(x, y, z), rotation=rot); o = bpy.context.object; o.data.materials.append(m); [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in o.data.polygons]; return o
def sph(x, y, z, r, m, sc=(1, 1, 1)): bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=18, radius=r, location=(x, y, z)); o = bpy.context.object; o.scale = sc; o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
def lamp(kind, loc, e, col=(1, 1, 1), size=.3, rot=(0, 0, 0), sy=None): d = bpy.data.lights.new('l', kind); d.energy = e; d.color = col; o = bpy.data.objects.new('l', d); o.location = loc; o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o); setattr(d, 'size' if kind == 'AREA' else 'shadow_soft_size', size); (sy and (setattr(d, 'shape', 'RECTANGLE'), setattr(d, 'size_y', sy))); return o
def glowmat(col, k, dirt=.5, tubes=None, W=1., H=1.):  # milky plastic lit from behind, with grime
    m = bpy.data.materials.new('g'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; o = N('ShaderNodeOutputMaterial'); e = N('ShaderNodeEmission'); g = N('ShaderNodeNewGeometry'); s = N('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Position'], s.inputs[0])
    def M(op, a, b=0.): n = N('ShaderNodeMath'); n.operation = op; [t.links.new(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', v) for i, v in enumerate((a, b))]; return n.outputs[0]
    edge = M('MULTIPLY', M('SUBTRACT', 1., M('POWER', M('ABSOLUTE', M('DIVIDE', s.outputs[1], H / 2)), 3.)), M('SUBTRACT', 1., M('MULTIPLY', M('POWER', M('ABSOLUTE', M('DIVIDE', s.outputs[0], W / 2)), 8.), .7))); tb = M('ADD', .62, M('MULTIPLY', edge, .5))
    if tubes: q = M('ABSOLUTE', M('SUBTRACT', M('ABSOLUTE', s.outputs[tubes[0]]), tubes[1])); tb = M('ADD', tb, M('MULTIPLY', M('EXPONENT', M('MULTIPLY', M('MULTIPLY', q, q), -tubes[2])), .55))
    n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.2; n.inputs['Detail'].default_value = 8; mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (3.5, .6, 1); t.links.new(g.outputs['Position'], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs[0]); r = N('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .42; r.inputs['From Max'].default_value = .75; r.inputs['To Min'].default_value = 1.; r.inputs['To Max'].default_value = 1 - dirt; t.links.new(n.outputs[0], r.inputs[0]); a = N('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = .12; a.samples = 8; k2 = M('MULTIPLY', M('MULTIPLY', tb, r.outputs[0]), M('ADD', .35, M('MULTIPLY', a.outputs['AO'], .65))); e.inputs[0].default_value = (*col, 1); t.links.new(M('MULTIPLY', k2, k), e.inputs[1]); t.links.new(e.outputs[0], o.inputs[0]); return m
def shoot(name, exp=1.):
    s = bpy.context.scene; f = f'{OUT}/_p_{name}.exr'; s.render.filepath = f; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3] * exp; os.remove(f); m = a.max(2, keepdims=True); a = a / np.maximum(1, m) * (1 - np.exp(-np.maximum(m, 1e-6) * 1.0)) / np.minimum(np.maximum(m, 1e-6), 1) ; np.save(f'{OUT}/pic_{name}.npy', np.sqrt(np.clip(a, 0, 1)).astype(np.float16)); print(name, w, h, round(float(a.mean()), 3), flush=True)
def glyph3(ch, h, m, x, y, z, r): 
    for l in L['glyphs'][ch]: c = bpy.data.curves.new('g', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; c.use_fill_caps = True; sp = c.splines.new('POLY'); P = rnd([tuple(p) for p in l]); sp.points.add(len(P) - 1); [setattr(q, 'co', (x + (p[0] - .5) * h, y + (.5 - p[1]) * h, z, 1)) for q, p in zip(sp.points, P)]; o = bpy.data.objects.new('g', c); bpy.context.scene.collection.objects.link(o); c.materials.append(m)
def word(txt, h, mx, m, x, y, z, ex=.02, bold=.012):
    f = bpy.data.fonts.load(FP); me, w = text_mesh(txt, h, ex, bold, f, 6); k = min(1, mx / w); obj(me, m, (x, y, z), (0, 0, 0), (k, k, 1)); return w * k
def board(name, title, sub, col):
    W, H = SIZES[name]; s = reset(W, H, 1.); w = W / H; obj_ = box(0, 0, -.1, w, 1, .1, glowmat(mix3(col, .12), 1.5, .55, (1, .22, 60.), w, 1)); dk = mat(tuple(v * .02 for v in col), .4); lamp('AREA', (0, 1.5, 3), 12, (1, 1, 1), 2., (-.45, 0, 0)); fr = mat((.05, .05, .055), .4, .7)
    for q in (-1, 1): box(0, q * .5, 0, w, .06, .22, fr, .012); box(q * w / 2, 0, 0, .06, 1, .22, fr, .012)
    box(-w / 2 + .5, 0, -.02, .74, .74, .10, mat(tuple(v * .05 for v in col), .35), .05); g = list(L['glyphs']); glyph3(g[ord(title[0]) % 8], .50, mat(col, .4, 0, 2.6, col), -w / 2 + .5, 0, .06, .034); cx = .42; word(title, .40, (w - 1) * .84, dk, cx, .13, .0, .05, .014); word(sub, .15, (w - 1) * .5, dk, cx, -.31, 0, .03, .004)
    for q in (-1, 1): [cyl(q * (w / 2 - .11), e * .38, .02, .022, .05, mat((.5, .5, .5), .3, 1)) for e in (-1, 1)]
    shoot(name)
mix3 = lambda c, t: tuple(v + (1 - v) * t for v in c)
def blade(i):
    b = L['blades'][i]; n = f'blade{i}'; W, H = SIZES[n]; s = reset(W, H, H / W); col = b['color']; h = H / W; box(0, 0, -.1, 1, h, .1, glowmat(mix3(col, .10), 1.45, .6, (0, .22, 40.), 1, h)); k = len(b['glyphs']); lamp('AREA', (.5, h / 2, 3), 12, (1, 1, 1), 2., (-.3, 0, 0))
    for j, ch in enumerate(b['glyphs']):
        y = h * (.5 - (j + .5) / k)
        if j % 2: box(0, y, -.02, .82, h / k * .88, .09, mat(tuple(v * .03 for v in col), .35), .05); glyph3(ch, min(.60, h / k * .66), mat(col, .4, 0, 2.6, col), 0, y, .06, .046)
        else: glyph3(ch, min(.66, h / k * .72), mat(tuple(v * .02 for v in col), .4), 0, y, .0, .055)
    fr = mat((.05, .05, .055), .4, .7); [(box(0, q * h / 2, 0, 1, .07, .2, fr, .012), box(q * .5, 0, 0, .07, h, .2, fr, .012)) for q in (-1, 1)]; shoot(n)
def person(x, y, z, k, m, hair): sph(x, y + .52 * k, z, .115 * k, m, (.9, 1.1, .95)); sph(x, y + .56 * k, z - .02 * k, .125 * k, hair, (.95, 1.0, .95)); sph(x, y + .12 * k, z, .24 * k, m, (1, 1.25, .6)); cyl(x, y + .38 * k, z, .05 * k, .2 * k, m, (PI / 2, 0, 0))
def window(i):
    n = f'win{i}'; W, H = SIZES[n]; s = reset(W, H, 1., 96, .52); s.camera.location = (0, 0, 2.62); h = H / W; w = 1.; D = 1.1; pal = [(.80, .58, .36), (.62, .70, .60), (.70, .48, .50), (.46, .56, .70)][i % 4]; wall = mat(pal, .9); lc = [(1, .66, .34), (1, .78, .5), (.6, .85, 1), (1, .5, .6)][(i * 3) % 4]
    box(0, 0, -D, 2, 2, .05, wall); [box(q * .72, 0, -D / 2, .05, 2, D, wall) for q in (-1, 1)]; box(0, -h / 2 - .12, -D / 2, 2, .05, D, mat((.30, .18, .10), .6)); box(0, h / 2 + .10, -D / 2, 2, .05, D, mat((.8, .78, .74), .9)); wd = mat((.36, .20, .11), .5)
    lamp('POINT', (.05, h / 2 - .12, -.55), 9, lc, .05); cyl(.05, h / 2 - .06, -.55, .10, .10, mat((.9, .5, .2), .6, 0, 1.4, lc), (PI / 2, 0, 0), 24, .04)
    if i in (0, 3, 6): box(-.38, -.02, -.95, .5, .9, .22, wd, .01); [box(-.38, -.32 + e * .22, -.84, .46, .02, .22, wd) for e in range(5)]; [box(-.56 + e * .052, -.24 + r * .22, -.80, R(.026, .044), R(.12, .17), .12, mat((R(.1, .9), R(.1, .6), R(.1, .6)), .6)) for r in range(4) for e in range(8)]
    if i in (1, 4): box(.25, -h / 2 + .16, -.75, .6, .03, .4, wd, .01); box(.25, -h / 2 + .34, -.80, .34, .26, .03, mat((.02, .02, .03), .2, 0, 2.2, (.3, .7, 1)), .01); lamp('AREA', (.25, -h / 2 + .34, -.76), 2.5, (.4, .75, 1), .3); person(.22, -h / 2 + .02, -.48, .62, mat((.10, .10, .13), .8), mat((.03, .02, .02), .6))
    if i in (2, 5): person(R(-.15, .15), -h / 2 + .06, -.34, .9, mat((.30, .10, .10) if i == 2 else (.12, .22, .26), .8), mat((.04, .03, .02), .6)); box(.35, .22, -1.05, .34, .44, .03, mat((.8, .7, .5), .6), .008); box(.35, .22, -1.03, .26, .36, .02, mat((.6, .16, .10), .6))
    if i == 7: [(cyl(-.34 + e * .34, -h / 2 + .08, -.12, .065, .14, mat((.55, .25, .14), .8), (PI / 2, 0, 0), 20, .085), [sph(-.34 + e * .34 + R(-.09, .09), -h / 2 + R(.16, .42), -.12 + R(-.05, .05), R(.03, .06), mat((.10, R(.3, .5), .12), .6), (1, 1, .3)) for _ in range(16)]) for e in range(3)]
    if i % 2 == 0:  # curtains
        for q in (-1, 1):
            bpy.ops.mesh.primitive_grid_add(x_subdivisions=60, y_subdivisions=2, size=1); o = bpy.context.object; m = mat([(.75, .30, .24), (.80, .74, .62), (.30, .46, .50), (.72, .54, .24)][i // 2 % 4], .9, 0, .12); o.data.materials.append(m)
            for v in o.data.vertices: u = v.co.x + .5; y = v.co.y; ww = .30 + .06 * (y + .5); v.co = (q * (.52 - u * ww), y * (h + .1), -.05 + .022 * sin(u * 38))
            [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    elif i in (1, 5): [box(0, h / 2 - e * .044, -.04, 1.2, .032, .006, mat((.85, .82, .74), .6), rot=(.7, 0, 0)) for e in range(int(R(6, 15)))]
    shoot(n, 1.6)
def poster(i):
    n = f'post{i}'; W, H = SIZES[n]; s = reset(W, H, H / W); h = H / W; A = [(.80, .13, .08), (.07, .36, .42), (.86, .58, .10), (.55, .14, .34), (.80, .76, .62), (.12, .18, .46)][i]; B = [(.92, .80, .55), (.92, .42, .22), (.07, .07, .14), (.95, .84, .72), (.70, .10, .07), (.90, .75, .22)][i]; p = bpy.ops.mesh.primitive_grid_add; p(x_subdivisions=60, y_subdivisions=80, size=1); o = bpy.context.object; o.data.materials.append(mat(A, .7)); rn = [(R(-.5, .5), R(-h / 2, h / 2), R(0, 3.1), R(.005, .02)) for _ in range(16)]
    for v in o.data.vertices: x, y = v.co.x, v.co.y * h; z = sum(k * abs(((x - a) * cos(t) + (y - b) * sin(t))) for a, b, t, k in rn) * .35; v.co = (x, y, z - .12 + .10 * max(0, abs(x) - .4) * (y < -.2))
    ink = mat(B, .7); dk = mat((.05, .04, .06), .7); Z = .06
    if i == 0: cyl(0, .22, Z, .30, .01, ink, n=64); [box(-.0, .22 - .30 + e * .085, Z + .02, .7, .03, .01, mat(A, .7)) for e in range(4)]
    elif i == 1: [box(-.32 + e * .16, -.05 + [.25, .32, .18, .36, .22][e] / 2, Z, .10, [.25, .32, .18, .36, .22][e] * 1.6, .01, ink) for e in range(5)]; cyl(.2, .45, Z, .10, .01, mat((.95, .9, .8), .7), n=48)
    elif i == 2: cyl(0, .15, Z, .40, .01, ink, n=3, rot=(0, 0, 0)); cyl(0, .12, Z + .01, .12, .01, mat(A, .7), n=48)
    elif i == 3: [cyl(sin(a) * .20, .2 + cos(a) * .20, Z + e * .002, .13, .01, ink if e % 2 else mat((.95, .5, .6), .7), n=40) for e, a in enumerate([q / 7 * 2 * PI for q in range(7)])]; cyl(0, .2, Z + .03, .09, .01, mat((.95, .75, .2), .7), n=40)
    elif i == 4: sph(0, .18, Z, .28, ink, (1, .62, .02)); sph(0, .18, Z + .01, .12, dk, (1, 1, .02)); [box(sin(e * .5 - 1.) * .36, .36 + cos(e * .5 - 1.) * .12, Z, .02, .12, .01, dk, rot=(0, 0, -(e * .5 - 1.))) for e in range(5)]
    else: [cyl(0, -.35 + 0, Z + e * .003, .62 - e * .11, .01, ink if e % 2 == 0 else mat(A, .7), n=64) for e in range(5)]
    g = list(L['glyphs']); [glyph3(g[(i * 3 + e) % 8], .20, ink, -.26 + e * .26, -h / 2 + .20, Z + .04, .017) for e in range(3)]; lamp('AREA', (-.8, 1.2, 3), 60, (1, 1, 1), 1., (-.4, -.25, 0)); s.world.node_tree.nodes['Background'].inputs[1].default_value = .35; shoot(n)
def vend(i):
    n = f'vend{i}'; W, H = SIZES[n]; s = reset(W, H, H / W, 96); h = H / W; tc = (.75, .92, 1) if i == 0 else (1, .72, .86); fr = mat((.10, .22, .40) if i == 0 else (.46, .09, .25), .35, .3); box(0, 0, -.45, 1, h, .02, mat((.85, .87, .9), .6)); lamp('AREA', (-.10, h / 2 - .14, .05), 16, tc, .7, (0, 0, 0), .06); lamp('AREA', (-.10, 0, .9), 9, tc, .7, (0, 0, 0), 1.2); cols = [(.75, .06, .05), (.90, .42, .04), (.05, .46, .28), (.06, .20, .60), (.42, .08, .46), (.80, .80, .78), (.04, .04, .05), (.90, .75, .10)]
    for r in range(4):
        y = h / 2 - .46 - r * .265; box(-.10, y - .015, -.2, .74, .022, .46, mat((.55, .57, .6), .3, .8), .003); box(-.10, y - .022, .035, .74, .035, .01, mat((.9, .9, .9), .5, 0, .6, tc))
        for e in range(7):
            c = cols[(e * 3 + r * 2 + i) % 8]; x = -.10 + (e - 3) * .103; m = mat(c, .22, .35)
            for zz in (0, -.12): cyl(x, y + .092, zz - .05, .040, .15, m, (PI / 2, 0, 0)); cyl(x, y + .172, zz - .05, .040, .012, mat((.8, .8, .82), .2, 1), (PI / 2, 0, 0), r2=.032); cyl(x, y + .085, zz - .05, .0408, .05, mat(mix3(c, .75), .4), (PI / 2, 0, 0))
            cyl(x, y - .022, .045, .010, .01, mat((.2, 1, .5), .4, 0, 3 if (e + r) % 4 else .0, (.2, 1, .4)))
    gl = box(-.10, .13, .10, .78, 1.24, .008, mat((1, 1, 1), .03)); gl.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 1; gl.visible_shadow = False
    box(-.10, h / 2 - .10, .06, .80, .16, .1, mat(mix3(tc, .3), .4, 0, 1.6, tc), .02); g = list(L['glyphs']); [glyph3(g[(i * 2 + e) % 8], .11, mat((.03, .05, .10), .4), -.34 + e * .16, h / 2 - .10, .125, .010) for e in range(4)]
    box(.40, 0, .06, .20, h, .10, fr, .015); [box(-.10 + q * .41, .13, .07, .05, 1.3, .1, fr, .012) for q in (-1, 1)]; box(.40, .42, .12, .13, .10, .02, mat((.02, .05, .03), .3, 0, 1.6, (.2, 1, .45)), .006); [box(.36 + (e % 3) * .040, .28 - (e // 3) * .045, .12, .030, .030, .02, mat((.75, .76, .78), .4), .005) for e in range(12)]; box(.40, .02, .12, .10, .03, .02, mat((.03, .03, .03), .4), .006); box(-.05, -h / 2 + .30, .06, .78, .34, .1, fr, .02); box(-.05, -h / 2 + .30, .12, .60, .20, .02, mat((.02, .02, .025), .25), .02); box(0, -h / 2 + .05, .05, 1, .12, .1, fr, .01); shoot(n, 1.35)
def tv(i):
    n = f'tv{i}'; W, H = SIZES[n]; w = W / H; s = reset(W, H, 1.); s.camera.data.ortho_scale = w; e = lambda c, k=1.: mat((0, 0, 0), .5, 0, k, c)
    if i == 0: box(0, 0, -.5, w, 1, .01, e((.02, .10, .05), .5)); [box(-w / 2 + q * .105, 0, -.4, .004, 1, .001, e((.1, .5, .25), .5)) for q in range(13)]; [box(0, -.5 + q * .125, -.4, w, .004, .001, e((.1, .5, .25), .5)) for q in range(9)]; [sph(-w / 2 + q * w / 160, .26 * sin(q * .16) * sin(q * .035 + 1), 0, .012, e((.3, 1, .5), 2.)) for q in range(161)]
    if i == 1: box(0, 0, -1.4, 4, 4, .01, e((.35, .06, .30), .6)); sph(0, .10, -1, .30, mat((1, .55, .15), .5, 0, 1.4, (1, .5, .16))); [box(0, -.10 + q * -.02 - q * q * .012, -.6 + q * .05, 3, .012 + q * .003, .01, e((.10, .9, 1), 1.2)) for q in range(9)]; [box(q * .22 * 1, -.35, -.5, .008, .55, .01, e((.10, .9, 1), 1.), rot=(0, 0, -q * .22)) for q in range(-5, 6)]
    if i == 2: [box(-w / 2 + (q + .5) * w / 7, .11, 0, w / 7, .78, .01, e([(.8, .8, .8), (.8, .8, .05), (.05, .75, .8), (.05, .75, .1), (.75, .06, .75), (.8, .07, .05), (.06, .08, .8)][q], .9)) for q in range(7)]; box(0, -.39, 0, w, .22, .01, e((.02, .02, .03))); word('NO SIGNAL', .12, 1, e((1, 1, 1), 1.2), 0, -.39, .1, .005, .002)
    if i == 3: s.camera.data.type = 'PERSP'; s.camera.data.angle = .6; s.camera.location = (0, .3, 2.4); s.camera.rotation_euler = (-.12, 0, 0); lamp('POINT', (.7, .9, 1.2), 60, (1, .75, .5), .1); lamp('POINT', (-.9, .2, .8), 40, (.3, .6, 1), .1); sph(0, 0, 0, .36, mat((.80, .50, .36), .5), (.86, 1.1, .9)); sph(0, .10, -.05, .40, mat((.55, .05, .20), .4), (.92, 1.05, .9)); [sph(q * .13, .05, .30, .045, mat((.9, .9, .9), .2)) for q in (-1, 1)]; [sph(q * .13, .05, .335, .022, mat((.02, .02, .02), .1)) for q in (-1, 1)]; sph(0, -.60, 0, .42, mat((.1, .12, .3), .6), (1.3, .8, .7)); box(0, 0, -1.2, 5, 3, .1, mat((.10, .22, .30), .8))
    if i == 4: box(0, 0, -.5, w, 1, .01, e((.03, .015, .0), .6)); g = list(L['glyphs']); [glyph3(g[(q * 7 + r * 3) % 8], .09, e((1, .5, .08), 1.5), -w / 2 + .09 + q * .115, .42 - r * .125, 0, .008) for r in range(8) for q in range(11) if (q * r * 5 + q) % 7 > 1]
    if i == 5: box(0, 0, -.5, w, 1, .01, e((.0, .02, .06), .8)); ob = [sph(0, 0, 0, .30, mat((.1, .5, .8), .3, .5, .15, (.1, .7, 1)))]; [cyl(0, 0, 0, r, .012, mat((.8, .3, .6), .3, .5, 1., (1, .2, .6)), (1.2, .3, q)) for q, r in ((0, .44), (.5, .52))]; lamp('POINT', (1, 1, 2), 60, (1, 1, 1))
    shoot(n)
def noren(i):
    n = f'noren{i}'; W, H = SIZES[n]; s = reset(W, H, 1.); w = W / H; s.camera.data.ortho_scale = w; m = mat((.50, .045, .035), .9); t = m.node_tree; a = t.nodes.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = 5; a.inputs['Detail'].default_value = 8; r = t.nodes.new('ShaderNodeMix'); r.data_type = 'RGBA'; r.inputs[6].default_value = (.60, .055, .04, 1); r.inputs[7].default_value = (.24, .022, .02, 1); t.links.new(a.outputs[0], r.inputs[0]); t.links.new(r.outputs[2], t.nodes['Principled BSDF'].inputs['Base Color']); box(0, 0, -.1, w, 1, .02, m); glyph3('HACG'[i], .62, mat((.86, .76, .54), .9), 0, 0, -.06, .048); [box(0, q * .46, -.07, w, .012, .01, mat((.80, .66, .42), .9)) for q in (-1, 1)]; lamp('AREA', (0, 0, 3), 150, (1, 1, 1), 3); shoot(n)
def big():
    W, H = SIZES['bigscreen']; s = reset(W, H, 1., 128, .75); s.camera.location = (0, .55, 5.2); s.camera.rotation_euler = (-.05, 0, 0); s.world.node_tree.nodes['Background'].inputs[1].default_value = .6; s.world.node_tree.nodes['Background'].inputs[0].default_value = (.05, .015, .12, 1)
    box(0, 2, -9, 30, 16, .1, mat((0, 0, 0), 1, 0, .5, (.20, .03, .24))); sph(1.0, 1.35, -5, 1.05, mat((1, .55, .25), .9, 0, 1.25, (1, .50, .22)))
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=320, y_subdivisions=320, size=14); o = bpy.context.object; o.rotation_euler = (PI / 2, 0, 0)
    for v in o.data.vertices: x, y = v.co.x, v.co.y; v.co.z = .10 * sin(x * 2.1 + y * .6) + .07 * sin(y * 3.3 - x) + .05 * sin(x * 5.1 + y * 4.2) + .03 * sin(x * 9 - y * 8)
    o.location = (0, -.75, -2); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; wm = mat((.01, .06, .12), .08, .2); o.data.materials.append(wm); lamp('AREA', (1.2, 3, -4), 260, (1, .5, .25), 3., (-1.2, 0, 0)); lamp('AREA', (-3, 2.5, 3), 170, (.2, .75, 1), 3., (-.7, -.8, 0)); lamp('POINT', (0, .8, 2), 30, (1, .6, .4), .3)
    # a leaping koi with overlapping scales
    pts = curve([(-1.55, -.55, .3), (-1.15, .25, .3), (-.45, .78, .3), (.35, .62, .3), (.80, .10, .3)], 40); n = 28; v, f = [], []; W2 = lambda t: .26 * sin(min(1, t * .97 + .03) ** .68 * PI) ** .8 + .012
    for i, p in enumerate(pts): t = 1 - i / 40; a = Vector(pts[max(0, i - 1)]); b = Vector(pts[min(40, i + 1)]); T = (b - a).normalized(); U = Vector((0, 0, 1)); V = T.cross(U); v += [tuple(Vector(p) + (U * cos(q / n * 2 * PI) * .72 + V * sin(q / n * 2 * PI)) * W2(t)) for q in range(n)]
    f = [(i * n + q, i * n + (q + 1) % n, (i + 1) * n + (q + 1) % n, (i + 1) * n + q) for i in range(40) for q in range(n)]; me = bpy.data.meshes.new('k'); me.from_pydata(v, [], f); [setattr(p, 'use_smooth', True) for p in me.polygons]; ca = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    for i in range(41):
        for q in range(n): k = sin(i * .42 + 1) * sin(q * .5 + .7) + .5 * sin(i * .9 + q * .3); ca.data[i * n + q].color = (.95, .22, .03, 1) if k > .05 else (.95, .90, .84, 1)
    km = mat((1, .4, .1), .25); nd = km.node_tree; at = nd.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'c'; nd.links.new(at.outputs[0], nd.nodes['Principled BSDF'].inputs['Base Color']); obj(me, km)
    fm = mat((1, .45, .2), .4, 0, .25, (1, .35, .12))
    def fin(o3, a, b, k=10): me = bpy.data.meshes.new('f'); vs = [tuple(o3[e] + a[e] * u / k + b[e] * w / 6 * (.8 + .2 * abs(sin(u * 1.5))) + (.05 * sin(u * 1.9 + w) * w / 6 if e == 2 else 0) for e in range(3)) for w in range(7) for u in range(k + 1)]; me.from_pydata(vs, [], [(w * (k + 1) + u, w * (k + 1) + u + 1, (w + 1) * (k + 1) + u + 1, (w + 1) * (k + 1) + u) for w in range(6) for u in range(k)]); [setattr(p, 'use_smooth', True) for p in me.polygons]; obj(me, fm)
    fin((-1.52, -.50, .3), (.10, .02, 0), (-.40, -.55, .1)); fin((-1.55, -.55, .3), (-.06, .05, 0), (-.62, -.10, -.1)); fin((-.75, .80, .3), (.75, .12, 0), (-.18, .36, 0), 14); fin((.10, .55, .48), (.12, -.10, 0), (-.30, -.40, .30)); fin((-.55, .50, .4), (.12, .02, 0), (-.20, -.35, .15)); sph(.62, .42, .46, .036, mat((.02, .02, .02), .05)); [sph(R(-2, -.9), R(-.7, .1), R(0, .8), R(.012, .045), mat((.8, .95, 1), .05, 0, .5, (.6, .9, 1))) for _ in range(90)]
    shoot('bigscreen', 1.2)
def skyline():  # matte painting: a modelled city in rain haze
    W, H = 2048, 1024; s = reset(W, H, 1., 40); c = s.camera; c.data.type = 'PERSP'; c.data.angle = 1.75; c.location = (0, -2, 5); c.rotation_euler = (PI / 2 + .20, 0, 0); s.world.node_tree.nodes['Background'].inputs[0].default_value = (.055, .030, .085, 1); s.world.node_tree.nodes['Background'].inputs[1].default_value = 1.
    m = bpy.data.materials.new('city'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; o = N('ShaderNodeOutputMaterial'); e = N('ShaderNodeEmission'); g = N('ShaderNodeNewGeometry'); sp = N('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Position'], sp.inputs[0]); oi = N('ShaderNodeObjectInfo'); L_ = t.links.new
    def M(op, a, b=0., c=0.): n = N('ShaderNodeMath'); n.operation = op; [L_(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', v) for i, v in enumerate((a, b, c))]; return n.outputs[0]
    u = M('DIVIDE', M('ADD', sp.outputs[0], sp.outputs[1]), M('ADD', .55, M('MULTIPLY', oi.outputs['Random'], .6))); v = M('DIVIDE', sp.outputs[2], M('ADD', .8, M('MULTIPLY', oi.outputs['Random'], .5))); wn = N('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '3D'; cb = N('ShaderNodeCombineXYZ'); L_(M('FLOOR', u), cb.inputs[0]); L_(M('FLOOR', v), cb.inputs[1]); L_(M('MULTIPLY', oi.outputs['Random'], 99.), cb.inputs[2]); L_(cb.outputs[0], wn.inputs[0]); fu, fv = M('FRACT', u), M('FRACT', v); on = M('MULTIPLY', M('MULTIPLY', M('GREATER_THAN', wn.outputs[0], .60), M('MULTIPLY', M('GREATER_THAN', fu, .18), M('LESS_THAN', fu, .82))), M('MULTIPLY', M('GREATER_THAN', fv, .28), M('LESS_THAN', fv, .78))); sN = N('ShaderNodeSeparateColor'); L_(wn.outputs[1], sN.inputs[0]); cr = N('ShaderNodeMix'); cr.data_type = 'RGBA'; cr.inputs[6].default_value = (1, .56, .24, 1); cr.inputs[7].default_value = (.38, .70, 1, 1); L_(M('GREATER_THAN', sN.outputs[1], .62), cr.inputs[0]); k = M('MULTIPLY', on, M('ADD', .25, M('MULTIPLY', sN.outputs[2], 1.6)))
    lit = N('ShaderNodeVectorMath'); lit.operation = 'SCALE'; L_(cr.outputs[2], lit.inputs[0]); L_(k, lit.inputs['Scale']); dist = M('DIVIDE', sp.outputs[1], 210.); hz = M('SUBTRACT', 1., M('EXPONENT', M('MULTIPLY', dist, -2.7))); fog = N('ShaderNodeMix'); fog.data_type = 'RGBA'; low = N('ShaderNodeMix'); low.data_type = 'RGBA'; low.inputs[6].default_value = (.20, .072, .10, 1); low.inputs[7].default_value = (.050, .030, .085, 1); L_(M('MINIMUM', M('DIVIDE', sp.outputs[2], 75.), 1.), low.inputs[0]); base = N('ShaderNodeVectorMath'); base.operation = 'ADD'; L_(lit.outputs[0], base.inputs[0]); base.inputs[1].default_value = (.006, .008, .014); L_(hz, fog.inputs[0]); L_(base.outputs[0], fog.inputs[6]); L_(low.outputs[2], fog.inputs[7]); L_(fog.outputs[2], e.inputs[0]); L_(e.outputs[0], o.inputs[0])
    r2 = random.Random(3)
    for i in range(300):
        y = 26 + (i / 300) ** 1.3 * 190; x = r2.uniform(-1, 1) * (y * 1.15 + 6)
        if abs(x) < 3.2 + y * .05 and y < 60: x = math.copysign(3.6 + y * .05 + r2.random() * 3, x)
        w = r2.uniform(4, 9) * (1 + y / 140); h = r2.uniform(12, 46) * (.75 + y / 120); d = r2.uniform(4, 9); box(x, y, h / 2, w, d, h, m, rot=(0, 0, r2.uniform(-.25, .25)))
        if r2.random() < .55: box(x + r2.uniform(-1, 1), y, h + h * .10, w * .6, d * .6, h * .2, m)
        if r2.random() < .35: box(x, y, h * 1.25, .14 + y / 700, .14, h * .22, m)
        if r2.random() < .30: cc = pick([(1, .10, .35), (.1, .8, 1), (1, .5, .1), (.5, .2, 1), (.2, 1, .6)]); k2 = math.exp(-y / 210 * 2.0); bw = r2.uniform(.8, 1.8); box(x + r2.uniform(-.4, .4) * w, y - d / 2 - .6, h * r2.uniform(.35, .7), bw, .1, r2.uniform(4, 11), mat((0, 0, 0), 1, 0, 1.5 * k2 + .1, cc))
    shoot('skyline', 1.)
JOBS = {}
for s_ in L['stalls']: JOBS['board_' + s_['id']] = lambda s=s_: board('board_' + s['id'], s['name'], s['sub'], s['color'])
JOBS['board_kiosk'] = lambda: board('board_kiosk', L['kiosk']['name'], L['kiosk']['sub'], L['kiosk']['color']); JOBS['board_cart'] = lambda: board('board_cart', L['cart']['name'], L['cart']['sub'], L['cart']['color'])
for i, b in enumerate(L['blades']):
    if b['style'] == 'box': JOBS[f'blade{i}'] = lambda i=i: blade(i)
for i in range(8): JOBS[f'win{i}'] = lambda i=i: window(i)
for i in range(6): JOBS[f'post{i}'] = lambda i=i: poster(i); JOBS[f'tv{i}'] = lambda i=i: tv(i)
for i in range(4): JOBS[f'noren{i}'] = lambda i=i: noren(i)
for i in range(2): JOBS[f'vend{i}'] = lambda i=i: vend(i)
JOBS['bigscreen'] = big; JOBS['skyline'] = skyline
for n in JOBS:
    if len(sys.argv) < 2 or any(n.startswith(a) for a in sys.argv[1:]):
        try: JOBS[n]()
        except Exception as e: import traceback; print('FAILED', n, e); traceback.print_exc()
