# Surfaces for the Blender version: each one is modelled or node-painted in Blender, then rendered flat from above.
import bpy, math, random, sys, numpy as np, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'); random.seed(4)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = False; s.cycles.max_bounces = 0; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '16'; s.render.film_transparent = False; s.cycles.filter_width = 1.0
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 1; o = bpy.data.objects.new('c', c); o.location = (.5, .5, 5); s.collection.objects.link(o); s.camera = o; return s
class NT:  # tiny helper to write node trees as formulas
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.t.nodes.new('ShaderNodeOutputMaterial'); s.em = s.t.nodes.new('ShaderNodeEmission'); s.t.links.new(s.em.outputs[0], s.out.inputs[0]); g = s.t.nodes.new('ShaderNodeNewGeometry'); x = s.t.nodes.new('ShaderNodeSeparateXYZ'); s.t.links.new(g.outputs['Position'], x.inputs[0]); s.x, s.y, s.z = x.outputs; s.N = g.outputs['Normal']; oi = s.t.nodes.new('ShaderNodeObjectInfo'); q = s.t.nodes.new('ShaderNodeSeparateColor'); s.t.links.new(oi.outputs['Color'], q.inputs[0]); s.r1, s.r2, s.r3 = q.outputs[0], q.outputs[1], q.outputs[2]
    def put(s, sock, v):
        if hasattr(v, 'links'): s.t.links.new(v, sock)
        elif isinstance(v, (tuple, list)): k = len(sock.default_value); sock.default_value = (tuple(v) + (1,))[:k]
        else: sock.default_value = v
    def f(s, op, a, b=0., c=0., clamp=False): n = s.t.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp; s.put(n.inputs[0], a); s.put(n.inputs[1], b); s.put(n.inputs[2], c); return n.outputs[0]
    def mul(s, a, b): return s.f('MULTIPLY', a, b)
    def add(s, a, b): return s.f('ADD', a, b)
    def ss(s, a, b, x): n = s.t.nodes.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; s.put(n.inputs['Value'], x); s.put(n.inputs['From Min'], a); s.put(n.inputs['From Max'], b); return n.outputs[0]
    def mix(s, t, a, b): n = s.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; s.put(n.inputs[0], t); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def scale(s, c, k): n = s.t.nodes.new('ShaderNodeVectorMath'); n.operation = 'SCALE'; s.put(n.inputs[0], c); s.put(n.inputs['Scale'], k); return n.outputs[0]
    def torus(s, sx=1., sy=1., off=0.):
        P = 2 * math.pi; ax = s.mul(s.add(s.x, off), P); ay = s.mul(s.add(s.y, off * 1.7), P); v = s.t.nodes.new('ShaderNodeCombineXYZ'); s.put(v.inputs[0], s.mul(s.f('COSINE', ax), sx / P)); s.put(v.inputs[1], s.mul(s.f('SINE', ax), sx / P)); s.put(v.inputs[2], s.mul(s.f('COSINE', ay), sy / P)); return v.outputs[0], s.mul(s.f('SINE', ay), sy / P)
    def noise(s, k, detail=5, rough=.55, sx=1., sy=1., off=0., dist=0.): v, w = s.torus(sx * k, sy * k, off); n = s.t.nodes.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; s.put(n.inputs['Vector'], v); s.put(n.inputs['W'], w); s.put(n.inputs['Scale'], 1.); s.put(n.inputs['Detail'], float(detail)); s.put(n.inputs['Roughness'], rough); s.put(n.inputs['Distortion'], dist); return n.outputs[0]
    def vor(s, k, feature='F1', off=0.): v, w = s.torus(k, k, off); n = s.t.nodes.new('ShaderNodeTexVoronoi'); n.voronoi_dimensions = '4D'; n.feature = feature; s.put(n.inputs['Vector'], v); s.put(n.inputs['W'], w); s.put(n.inputs['Scale'], 1.); return n.outputs['Distance']
    def ao(s, dist=.03): n = s.t.nodes.new('ShaderNodeAmbientOcclusion'); n.samples = 12; s.put(n.inputs['Distance'], dist); return n.outputs['AO']
    def bump(s, h, k=1., d=.01, n0=None): n = s.t.nodes.new('ShaderNodeBump'); s.put(n.inputs['Height'], h); s.put(n.inputs['Strength'], k); s.put(n.inputs['Distance'], d); n0 and s.put(n.inputs['Normal'], n0); return n.outputs[0]
    def done(s, col, rough, metal, h, nrm): s.p = dict(col=col, rough=rough, metal=metal, h=h, nrm=nrm); return s
MATS = []
def finish(name, s, res, zlo, zhi):
    s.render.resolution_x = s.render.resolution_y = res; got = {}
    for p in ('col', 'h', 'nrm', 'rm'):
        for m in MATS:
            t, P = m.t, m.p
            if p == 'col': m.put(m.em.inputs[0], P['col'])
            elif p == 'h': q = m.f('DIVIDE', m.f('SUBTRACT', m.add(m.z, P['h']), zlo), zhi - zlo); m.put(m.em.inputs[0], q)
            elif p == 'nrm': n = t.nodes.new('ShaderNodeVectorMath'); n.operation = 'MULTIPLY_ADD'; m.put(n.inputs[0], P['nrm']); n.inputs[1].default_value = (.5,) * 3; n.inputs[2].default_value = (.5,) * 3; m.put(m.em.inputs[0], n.outputs[0])
            else: c = t.nodes.new('ShaderNodeCombineColor'); m.put(c.inputs[0], P['rough']); m.put(c.inputs[1], P['metal']); m.put(m.em.inputs[0], c.outputs[0])
        s.cycles.samples = 32 if p == 'col' else 16; f = f'{OUT}/_t_{name}_{p}.exr'; s.render.filepath = f; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'; a = np.empty(res * res * 4, np.float32); im.pixels.foreach_get(a); got[p] = a.reshape(res, res, 4); bpy.data.images.remove(im); os.remove(f)
    np.savez_compressed(f'{OUT}/tile_{name}.npz', alb=np.dstack([np.sqrt(np.clip(got['col'][..., :3], 0, 1)), np.clip(got['h'][..., 0], 0, 1)]), nrm=np.dstack([np.clip(got['nrm'][..., :2], 0, 1), np.clip(got['rm'][..., :2], 0, 1)])); print(name, 'height', got['h'][..., 0].min(), got['h'][..., 0].max(), flush=True)
def plane(m, sub=0, z=0.):
    bpy.ops.mesh.primitive_plane_add(size=3, location=(.5, .5, z)); o = bpy.context.object; o.data.materials.append(m.m); return o
CUBE = {}
def block(x, y, w, h, t, m, bev=.01, seg=3, z=0., tilt=0., wrap=True, sub=False):
    k = (round(w, 4), round(h, 4), round(t, 4), bev)
    r = (random.random(), random.random(), random.random(), 1); rot = (random.uniform(-tilt, tilt), random.uniform(-tilt, tilt), random.uniform(-tilt, tilt) * .4)
    for ox in (-1, 0, 1) if wrap else (0,):
        for oy in (-1, 0, 1) if wrap else (0,):
            X, Y = x + ox, y + oy
            if X + w < -.05 or X - w > 1.05 or Y + h < -.05 or Y - h > 1.05: continue
            me = CUBE.get(k)
            if not me or me.name not in bpy.data.meshes: bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; me = o.data; CUBE[k] = me; me.transform(__import__('mathutils').Matrix.Diagonal((w, h, t, 1))); me.materials.append(m.m); [setattr(p, 'use_smooth', True) for p in me.polygons]
            else: o = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(o)
            o.location = (X, Y, z); o.rotation_euler = rot; o.color = r
            if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.harden_normals = True
def start(name):
    MATS.clear(); CUBE.clear(); return reset()
C = lambda *a: (*a, 1)
def m_brick():
    m = NT('brick'); g = m.noise(14, 6, .62); big = m.noise(2.2, 4, .5, off=.3); pit = m.ss(.62, .72, m.noise(34, 3, .6, off=.7)); c = m.mix(m.r1, C(.60, .27, .19), C(.30, .125, .10)); c = m.mix(m.ss(.80, .84, m.r2), c, C(.78, .50, .36)); c = m.mix(m.ss(.93, .95, m.r3), c, C(.10, .075, .08)); c = m.scale(c, m.add(.55, m.mul(g, .85))); soot = m.ss(.42, .72, m.noise(3, 5, .6, sx=5., sy=.7, off=.2)); c = m.mix(m.mul(soot, .55), c, C(.10, .085, .08)); eff = m.ss(.60, .74, m.noise(4, 6, .65, off=.55)); c = m.mix(m.mul(eff, .35), c, C(.80, .74, .66)); c = m.scale(c, m.add(.25, m.mul(m.ao(.035), .85))); h = m.f('SUBTRACT', m.mul(g, .010), m.mul(pit, .012)); return m.done(c, m.add(.70, m.mul(g, .25)), 0., h, m.bump(h, 1., 1.))
def m_mortar():
    m = NT('mortar'); g = m.noise(40, 4, .7); c = m.scale(m.mix(m.noise(3), C(.34, .32, .29), C(.18, .17, .16)), m.add(.5, m.mul(g, .9))); c = m.scale(c, m.add(.2, m.mul(m.ao(.04), .9))); h = m.mul(g, .012); return m.done(c, .93, 0., h, m.bump(h, 1., 1.))
def brick():
    s = start('brick'); a, b = m_brick(), m_mortar(); MATS.extend([a, b]); plane(b, z=0); nx, ny = 8, 16
    for j in range(ny):
        for i in range(nx): w, h = 1 / nx, 1 / ny; block((i + .5 * (j % 2) + .5) * w + random.uniform(-.002, .002), (j + .5) * h + random.uniform(-.0012, .0012), w - .010 + random.uniform(-.003, .001), h - .010 + random.uniform(-.003, .001), .05, a, .0045, 3, .0 + random.uniform(-.006, .004), .022)
    finish('brick', s, 512, -.01, .045)
def ground():
    s = start('ground'); m = NT('sett'); g = m.noise(26, 7, .62); mid = m.noise(7, 4, .5, off=.2); c = m.mix(m.r1, C(.30, .30, .33), C(.17, .175, .20)); c = m.mix(m.ss(.80, .86, m.r2), c, C(.36, .27, .22)); c = m.scale(c, m.add(.45, m.mul(g, 1.1))); spk = m.ss(.66, .74, m.noise(90, 2, .5, off=.4)); c = m.mix(m.mul(spk, .5), c, C(.62, .60, .58)); wear = m.ss(.35, .75, m.noise(2, 4, .55, off=.6)); c = m.scale(c, m.add(.65, m.mul(wear, .6))); c = m.scale(c, m.add(.18, m.mul(m.ao(.03), .9))); h = m.add(m.mul(g, .006), m.mul(mid, .010)); m.done(c, m.add(.50, m.mul(g, .35)), 0., h, m.bump(h, 1., 1.)); q = NT('grit'); g = q.noise(60, 5, .7); moss = q.ss(.50, .66, q.noise(3, 5, .6, off=.1)); c = q.mix(moss, C(.085, .075, .07), C(.07, .10, .035)); c = q.scale(c, q.add(.4, q.mul(g, 1.1))); c = q.scale(c, q.add(.25, q.mul(q.ao(.03), .85))); h = q.mul(g, .010); q.done(c, .95, 0., h, q.bump(h, 1., 1.)); MATS.extend([m, q]); plane(q, z=.004)
    ny = 20
    for j in range(ny):
        h = 1 / ny; x = random.uniform(0, .05); X = x
        ws = [random.uniform(.8, 1.25) for _ in range(10)]; k = 1 / sum(ws)
        for w in ws: w *= k; block(X + w / 2, (j + .5) * h + random.uniform(-.0012, .0012), w - .0075, h - .0075 + random.uniform(-.0015, .001), .05, m, .0085, 5, random.uniform(-.006, .004), .030); X += w
    # a few pebbles washed into the joints
    for i in range(160): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=random.uniform(.0014, .003), location=(random.random(), round(random.random() * 20) / 20 % 1, .006)); o = bpy.context.object; o.data.materials.append(m.m); o.color = (random.random(), random.random(), 0, 1)
    finish('ground', s, 1024, -.004, .042)
def wood():
    s = start('wood'); m = NT('wood'); off = m.mul(m.r1, 7.); m.x = m.add(m.x, 0.); gr = m.noise(1.6, 7, .62, sx=1.4, sy=26., off=.0, dist=.25); fine = m.noise(3, 4, .7, sx=1.5, sy=60., off=.3); wv = m.f('SINE', m.mul(m.add(gr, m.mul(m.r2, .7)), 46.)); ring = m.ss(-.3, .9, wv); c = m.mix(m.r1, C(.42, .24, .125), C(.62, .40, .23)); c = m.mix(m.mul(ring, .55), c, C(.19, .085, .04)); c = m.scale(c, m.add(.55, m.mul(fine, .85))); wear = m.ss(.52, .72, m.noise(5, 5, .6, off=.8)); c = m.mix(m.mul(wear, .4), c, C(.52, .44, .36)); c = m.scale(c, m.add(.22, m.mul(m.ao(.03), .85))); h = m.add(m.mul(ring, -.0035), m.mul(fine, .005)); m.done(c, m.add(.52, m.mul(fine, .3)), 0., h, m.bump(h, 1., 1.)); q = NT('gap'); q.done(C(.012, .009, .008), 1., 0., 0., q.N); n = NT('nail'); n.done(C(.25, .24, .23), .4, .8, 0., n.N); MATS.extend([m, q, n]); plane(q, z=-.01)
    for j in range(8):
        cut = random.uniform(.2, .8)
        for a, b in ((cut, cut + .5), (cut + .5, cut + 1.0)):
            block((a + b) / 2 % 1, (j + .5) / 8, (b - a) - .005, 1 / 8 - .008, .05, m, .006, 4, random.uniform(-.004, .003), .010)
            for e in (a + .02, b - .02):
                for y in (.28, .72): bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=6, radius=.0042, location=(e % 1, (j + y) / 8, .024)); bpy.context.object.scale.z = .5; bpy.context.object.data.materials.append(n.m)
    finish('wood', s, 512, -.02, .032)
def panel():
    s = start('panel'); m = NT('panel'); e = m.f('SUBTRACT', 1., m.ss(.70, 1., m.ao(.035))); rn = m.noise(5, 7, .68, off=.2); rust = m.ss(.56, .64, m.add(rn, m.mul(e, .20))); run = m.mul(m.ss(.55, .75, m.noise(3, 5, .6, sx=9., sy=.6, off=.5)), .5); scr = m.ss(.69, .72, m.noise(2, 3, .8, sx=2., sy=70., off=.1)); c = m.scale(C(.80, .82, .84), m.add(.72, m.mul(m.noise(3, 4), .35))); c = m.mix(m.mul(scr, .5), c, C(.95, .95, .95)); c = m.mix(run, c, C(.34, .20, .12)); rc = m.mix(m.noise(30, 5, .7), C(.36, .13, .05), C(.12, .055, .035)); c = m.mix(rust, c, rc); c = m.scale(c, m.add(.3, m.mul(m.ao(.05), .75))); fl = m.noise(60, 4, .6); h = m.add(m.mul(rust, m.mul(fl, .006)), m.mul(m.noise(2.5, 2), .010)); m.done(c, m.add(m.add(.30, m.mul(rust, .5)), m.mul(rn, .15)), m.mul(m.f('SUBTRACT', 1., rust), .55), h, m.bump(h, 1., 1.)); q = NT('gap'); q.done(C(.02, .02, .022), .9, 0., 0., q.N); MATS.extend([m, q]); plane(q, z=-.012)
    for i in range(2):
        for j in range(2):
            block((i + .5) / 2, (j + .5) / 2, .5 - .009, .5 - .009, .03, m, .006, 3, -.004, .002)
            for k in range(7):
                for a, b in ((k / 6, 0), (k / 6, 1), (0, k / 6), (1, k / 6)): x, y = (i + .045 + a * .91) / 2, (j + .045 + b * .91) / 2; bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=.0065, location=(x, y, .0112)); bpy.context.object.scale.z = .55; bpy.context.object.data.materials.append(m.m)
    finish('panel', s, 512, -.014, .022)
def shutter():
    s = start('shutter'); m = NT('shutter'); e = m.f('SUBTRACT', 1., m.ss(.5, 1., m.ao(.03))); rn = m.noise(5, 6, .65, off=.3); rust = m.ss(.58, .68, m.add(rn, m.mul(e, .10))); run = m.ss(.50, .74, m.noise(3, 5, .6, sx=10., sy=.5)); c = m.scale(C(.78, .80, .82), m.add(.70, m.mul(m.noise(4), .4))); c = m.mix(m.mul(run, .45), c, C(.22, .15, .11)); c = m.mix(m.mul(rust, .8), c, m.mix(m.noise(40), C(.38, .15, .06), C(.12, .06, .04))); c = m.scale(c, m.add(.22, m.mul(m.ao(.04), .85))); h = m.mul(m.noise(3, 3), .010); m.done(c, m.add(.40, m.mul(rust, .4)), m.mul(m.f('SUBTRACT', 1., rust), .5), h, m.bump(h, 1., 1.)); MATS.append(m)
    n = 16; v, f = [], []; K = 10
    for i in range(-1, n + 1):
        for k in range(K): t = k / K; y = (i + t) / n; z = .020 * math.sin(math.pi * min(1, t / .82)) ** .7 if t < .82 else -.004 * math.sin(math.pi * (t - .82) / .18); v += [(-.5, y, z), (1.5, y, z)]
    for i in range(len(v) // 2 - 1): a = i * 2; f.append((a, a + 1, a + 3, a + 2))
    me = bpy.data.meshes.new('s'); me.from_pydata(v, [], f); [setattr(p, 'use_smooth', True) for p in me.polygons]; o = bpy.data.objects.new('s', me); me.materials.append(m.m); s.collection.objects.link(o); finish('shutter', s, 512, -.006, .032)
def tile():
    s = start('tile'); m = NT('tile'); c = m.scale(C(.92, .92, .90), m.add(.60, m.mul(m.r1, .42))); c = m.scale(c, m.add(.82, m.mul(m.noise(20), .3))); cr = m.ss(.02, .0, m.vor(16, 'DISTANCE_TO_EDGE')); c = m.mix(m.mul(cr, m.mul(m.ss(.7, .75, m.r2), .7)), c, C(.10, .09, .08)); h = m.mul(m.noise(9, 2), .006); m.done(m.scale(c, m.add(.4, m.mul(m.ao(.02), .65))), m.add(.09, m.mul(m.noise(6), .10)), 0., h, m.bump(h, 1., 1.)); q = NT('grout'); g = q.noise(50, 4, .7); q.done(q.scale(C(.24, .22, .20), q.add(.4, g)), .92, 0., q.mul(g, .004), q.bump(q.mul(g, .004), 1., 1.)); MATS.extend([m, q]); plane(q, z=.006); n = 20
    for j in range(n):
        for i in range(n):
            if random.random() < .012: continue
            block((i + .5) / n, (j + .5) / n, 1 / n - .0045, 1 / n - .0045, .03, m, .0035, 3, random.uniform(-.0015, .0015), .02)
    finish('tile', s, 512, 0, .02)
def flat(name, fn, zlo=-.02, zhi=.03, res=512): s = start(name); m = NT(name); fn(m); MATS.append(m); plane(m); finish(name, s, res, zlo, zhi)
def plaster(m):
    a, b = m.noise(4, 6, .6), m.noise(18, 6, .65, off=.4); vo = m.vor(3.2, 'DISTANCE_TO_EDGE', .2); w = m.noise(7, 4, .6, off=.9); ck = m.mul(m.ss(.030, .0, m.add(vo, m.mul(m.f('SUBTRACT', w, .5), .10))), m.ss(.50, .62, m.noise(2, 3, off=.6))); chip = m.ss(.585, .60, m.add(m.noise(4.2, 7, .66, off=.15), m.mul(m.noise(30, 2), .03))); lip = m.f('SUBTRACT', m.ss(.560, .588, m.noise(4.2, 7, .66, off=.15)), chip); st = m.ss(.45, .75, m.noise(2.6, 6, .62, sx=8., sy=.7, off=.3)); c = m.scale(C(.84, .80, .74), m.add(.52, m.mul(a, .75))); c = m.mix(m.mul(st, .55), c, C(.24, .20, .17)); br = m.f('SUBTRACT', m.f('PINGPONG', m.mul(m.y, 16.), .5), .06); under = m.mix(m.ss(0., .06, br), C(.20, .18, .16), m.mix(b, C(.44, .22, .15), C(.24, .12, .09))); c = m.mix(chip, c, under); c = m.mix(m.mul(ck, .85), c, C(.07, .06, .055)); h = m.add(m.add(m.mul(b, .012), m.mul(chip, -.013)), m.add(m.mul(ck, -.010), m.mul(lip, .003))); h = m.add(h, m.mul(m.mul(chip, m.ss(0., .05, br)), .004)); m.done(c, m.add(.72, m.mul(b, .22)), 0., h, m.bump(h, 1., 1.))
def fabric(m):
    k = 96 * 2 * math.pi; a, b = m.f('SINE', m.mul(m.x, k)), m.f('SINE', m.mul(m.y, k)); w = m.add(m.mul(m.mul(a, b), .5), .5); fo = m.noise(2.2, 3, .5, dist=.6); st = m.noise(5, 6, .6, off=.4); c = m.scale(C(.94, .94, .94), m.add(.50, m.add(m.mul(w, .16), m.mul(st, .55)))); c = m.mix(m.mul(m.ss(.58, .75, m.noise(3, 6, .65, off=.7)), .35), c, C(.30, .26, .22)); h = m.add(m.mul(w, .0011), m.mul(fo, .030)); m.done(c, .90, 0., h, m.bump(h, 1., 1.))
def concrete(m):
    a, b = m.noise(4, 7, .62), m.noise(40, 4, .7, off=.3); v = m.vor(26, 'F1', .1); pit = m.mul(m.ss(.20, .06, v), m.ss(.5, .6, m.noise(9, 2, off=.5))); st = m.ss(.48, .74, m.noise(3, 6, .6, sx=6., sy=.8, off=.6)); c = m.scale(C(.66, .65, .63), m.add(.50, m.mul(a, .85))); c = m.scale(c, m.add(.8, m.mul(b, .35))); c = m.mix(m.mul(st, .45), c, C(.16, .14, .13)); c = m.mix(m.mul(pit, .75), c, C(.06, .055, .05)); e = m.f('PINGPONG', m.mul(m.x, 2.), .5); f = m.f('PINGPONG', m.mul(m.y, 2.), .5); j = m.ss(.0, .012, m.f('MINIMUM', e, f)); c = m.mix(j, C(.08, .075, .07), c); h = m.add(m.add(m.mul(a, .010), m.mul(b, .004)), m.add(m.mul(pit, -.012), m.mul(j, .010))); m.done(c, m.add(.75, m.mul(b, .2)), 0., h, m.bump(h, 1., 1.))
def plastic(m): a = m.noise(40, 3, .6); s2 = m.ss(.67, .71, m.noise(3, 3, .8, sx=60., sy=2.)); c = m.scale(C(.96, .96, .96), m.add(.86, m.mul(m.noise(4), .2))); c = m.mix(m.mul(s2, .25), c, C(.6, .58, .55)); h = m.add(m.mul(a, .0012), m.mul(m.noise(3, 2), .004)); m.done(c, m.add(.36, m.mul(m.noise(5, 5, .6), .16)), 0., h, m.bump(h, 1., 1.))
def rubber(m): a = m.noise(50, 4, .7); c = m.scale(C(.85, .85, .85), m.add(.5, m.mul(m.noise(6, 6, .6), .8))); h = m.mul(a, .004); m.done(c, m.add(.72, m.mul(a, .2)), 0., h, m.bump(h, 1., 1.))
def card(m): f = m.f('SINE', m.mul(m.x, 60 * 2 * math.pi)); a = m.noise(4, 6, .6); c = m.scale(C(.92, .86, .78), m.add(m.add(.62, m.mul(f, .03)), m.mul(a, .5))); c = m.mix(m.mul(m.ss(.60, .72, m.noise(3, 5, off=.4)), .5), c, C(.34, .24, .16)); h = m.add(m.mul(f, .0012), m.mul(a, .008)); m.done(c, .88, 0., h, m.bump(h, 1., 1.))
def rust(m): a, b = m.noise(6, 8, .68), m.noise(28, 6, .7, off=.3); fl = m.ss(.48, .56, a); c = m.mix(b, C(.50, .19, .07), C(.13, .055, .035)); c = m.mix(m.ss(.6, .75, m.noise(12, 5, off=.6)), c, C(.66, .34, .12)); c = m.mix(m.mul(fl, .8), c, m.scale(C(.34, .33, .32), m.add(.5, b))); h = m.add(m.mul(b, .010), m.mul(fl, .006)); m.done(c, m.add(.62, m.mul(b, .3)), m.mul(fl, .35), h, m.bump(h, 1., 1.))
ALL = dict(brick=brick, ground=ground, wood=wood, panel=panel, shutter=shutter, tile=tile, plaster=lambda: flat('plaster', plaster), fabric=lambda: flat('fabric', fabric, -.01, .045), concrete=lambda: flat('concrete', concrete), plastic=lambda: flat('plastic', plastic), rubber=lambda: flat('rubber', rubber), card=lambda: flat('card', card), rust=lambda: flat('rust', rust))
for n in sys.argv[1:] or ALL: ALL[n]()
