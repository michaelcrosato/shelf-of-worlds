# People, modelled and rigged in Blender: lofted clothes, sculpted folds, baked detail, IK walk cycles.
import bpy, math, random, sys, os, json, gzip, base64, time, numpy as np
from mathutils import Vector, Matrix, noise, Euler, Quaternion
from b_common import *; from b_kit import G2B, curve, PI, sin, cos
T0 = time.time(); RN = random.Random(9); R = RN.uniform; STAGE = sys.argv[1] if len(sys.argv) > 1 else 'all'
def log(*a): print(f'[{time.time() - T0:.0f}s]', *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; B2G = G2B.inverted()
BONES = [('root', -1, 0, 0, 0), ('hips', 0, 0, .90, 0), ('spine', 1, 0, 1.02, 0), ('chest', 2, 0, 1.18, 0), ('neck', 3, 0, 1.36, -.005), ('head', 4, 0, 1.43, 0), ('armL', 3, .172, 1.31, 0), ('foreL', 6, .222, 1.065, -.012), ('handL', 7, .250, .84, .025), ('armR', 3, -.172, 1.31, 0), ('foreR', 9, -.222, 1.065, -.012), ('handR', 10, -.250, .84, .025), ('thighL', 1, .085, .88, 0), ('shinL', 12, .095, .49, .015), ('footL', 13, .095, .09, -.015), ('thighR', 1, -.085, .88, 0), ('shinR', 15, -.095, .49, .015), ('footR', 16, -.095, .09, -.015), ('tail1', 3, .03, 1.37, -.10), ('tail2', 18, .035, 1.20, -.165), ('tail3', 19, .04, 1.02, -.19)]
BI = {b[0]: i for i, b in enumerate(BONES)}
# ---------------------------------------------------------------- modelling
def mesh(name, v, f, smooth=True): me = bpy.data.meshes.new(name); me.from_pydata([tuple(G2B @ Vector(p)) for p in v], [], f); me.polygons.foreach_set('use_smooth', [smooth] * len(f)); o = bpy.data.objects.new(name, me); SC.collection.objects.link(o); return o
def loft(rings, n=28, caps=True, up=None):  # rings: centre, half width, half depth front, half depth back, in the plane across the path
    v, f = [], []; m = len(rings)
    for i, (c, rx, rf, rb) in enumerate(rings):
        a, b = Vector(rings[max(0, i - 1)][0]), Vector(rings[min(m - 1, i + 1)][0]); T = (b - a); T = T.normalized() if T.length > 1e-6 else Vector((0, 1, 0)); X = Vector((1, 0, 0)) if up is None else Vector(up); Z = X.cross(T).normalized(); X = T.cross(Z).normalized()
        for k in range(n): t = k / n * 2 * PI; s = sin(t); q = Vector(c) + X * (cos(t) * rx) - Z * (s * (rf if s > 0 else rb)) * -1; v.append(tuple(q))
    for i in range(m - 1):
        for k in range(n): f.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    if caps: f.append(tuple(range(n))[::-1]); f.append(tuple((m - 1) * n + k for k in range(n)))
    o = mesh('loft', v, f); fixn(o); return o
def fixn(o): bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
def ball(c, r, sc=(1, 1, 1), rot=(0, 0, 0), n=32): bpy.ops.mesh.primitive_uv_sphere_add(segments=n, ring_count=n // 2, radius=r); o = bpy.context.object; o.matrix_world = G2B @ Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*sc, 1)) @ B2G; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
def box(c, w, h, d, bev, rot=(0, 0, 0)): bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.matrix_world = G2B @ Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((w, h, d, 1)) @ B2G; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 4; app(o); smooth(o); return o
def tube(pts, r, n=10, closed=False):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = max(1, n // 4); c.use_fill_caps = True; s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = closed
    for i, (q, p) in enumerate(zip(s.points, pts)): q.co = (*(G2B @ Vector(p)), 1); q.radius = r(i / (len(pts) - 1)) if callable(r) else r
    o = bpy.data.objects.new('t', c); SC.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); smooth(o); return bpy.context.object
def smooth(o): o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
def app(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    return o
def join(obs): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); return bpy.context.view_layer.objects.active
def fuse(obs, vox=.006, it=6, fac=.5): o = join(obs) if len(obs) > 1 else obs[0]; m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = it; s.factor = fac; app(o); return smooth(o)
def dup(o): q = o.copy(); q.data = o.data.copy(); SC.collection.objects.link(q); return q
def coords(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); a = a.reshape(-1, 3); return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
def normals(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('normal', a); a = a.reshape(-1, 3); return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
def displace(o, fn):  # sculpt: push points along their normals by a formula
    P, N = coords(o), normals(o); d = np.array([fn(*p) for p in P], np.float32); P = P + N * d[:, None]; q = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1); o.data.vertices.foreach_set('co', q.astype(np.float32).ravel()); o.data.update()
fr = lambda x, y, z, k: noise.fractal((x * k, y * k, z * k), .6, 2., 4)
PARTS = {}
def part(who, name, high, tris, colour, region, bones, rough=0., low=None, mirror=False):
    lo = low or dup(high)
    if low is None:
        n = len(lo.data.polygons) * 2; m = lo.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / max(1, n)); m.use_collapse_triangulate = True; app(lo)
    smooth(lo); ca = high.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); P, N = coords(high), normals(high); c = np.array([(*colour(*p, n), 1) for p, n in zip(P, N)], np.float32); ca.data.foreach_set('color', c.ravel()); PARTS.setdefault(who, []).append(dict(name=name, high=high, low=lo, region=region, bones=bones, rough=rough)); log(who, name, 'high', len(high.data.polygons), 'low', len(lo.data.polygons))
g3 = lambda k: (k, k, k)
from mathutils.bvhtree import BVHTree
def tree(o): return BVHTree.FromPolygons([tuple(p) for p in coords(o)], [tuple(f.vertices) for f in o.data.polygons])
def cast(T, a, y, r, off, c=(0, 0)):  # the coat's surface seen from outside at this height and angle
    d = Vector((sin(a), 0, cos(a))); h, n, i, q = T.ray_cast(Vector((c[0], y, c[1])) + d * r, -d); return tuple((h if h else Vector((c[0], y, c[1])) + d * r * .6) + d * off)
def near(T, p, off): h, n, i, q = T.find_nearest(Vector(p)); d = Vector((h.x, 0, h.z)).normalized() if abs(n.y) < .8 else n; return h, d
def fabric(base, k=1.):  # cloth colour with fading and grain
    return lambda x, y, z, n: tuple(v * (.80 + .30 * fr(x, y, z, 6) + .10 * fr(x, y, z, 40)) * k for v in base)
def legs(who, col, tris):
    L1 = [((.082, .955, 0), .070, .098, .098), ((.083, .88, -.002), .083, .094, .104), ((.085, .78, 0), .080, .086, .092), ((.089, .64, .006), .068, .073, .076), ((.093, .50, .013), .060, .064, .062), ((.095, .42, .008), .058, .058, .064), ((.095, .32, -.004), .056, .055, .062), ((.095, .27, -.012), .047, .047, .050), ((.095, .17, -.016), .044, .044, .048)]
    a = [loft([((c[0] * s, *c[1:]), x, y, z) for c, x, y, z in L1]) for s in (1, -1)]; h = loft([((0, 1.02, -.002), .118, .088, .092), ((0, .97, -.003), .132, .096, .104), ((0, .90, -.004), .138, .096, .112), ((0, .83, -.002), .118, .082, .098)]); o = fuse([*a, h], .0075, 10)
    lo = dup(o); f = lambda x, y, z: (.0072 * math.exp(-((y - .335) / .035) ** 2) * sin(y * 150 + math.atan2(z, abs(x) - .095) * 1.6 + fr(x, y, z, 9) * 5) + .0050 * math.exp(-((y - .50) / .07) ** 2) * sin(y * 105 + math.atan2(z, abs(x) - .09) * 2.2 + fr(x, y, z, 8) * 5) * (1.3 if z < 0 else .5) + .0035 * math.exp(-((y - .86) / .06) ** 2) * sin((y + abs(x) * 1.2) * 110 + fr(x, y, z, 7) * 4) + .0025 * fr(x, y, z, 7) - .0022 * math.exp(-((math.atan2(z, abs(x) - .088)) / .045) ** 2) * (abs(x) > .09)); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1; app(o); displace(o, f); part(who, 'legs', o, tris, fabric(col), 'pants', ['hips', 'thighL', 'shinL', 'thighR', 'shinR'], low=declow(lo, tris))
def declow(lo, tris): m = lo.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / (len(lo.data.polygons) * 2)); m.use_collapse_triangulate = True; m.use_symmetry = True; m.symmetry_axis = 'X'; return app(lo)
def boots(who, c1, c2, tris):
    obs = []
    for s in (1, -1):
        X = .096 * s; shaft = loft([((X, .305, -.012), .067, .068, .070), ((X, .275, -.013), .068, .069, .070), ((X, .20, -.016), .062, .064, .066), ((X, .13, -.018), .058, .062, .066), ((X, .075, -.018), .056, .062, .066), ((X, .03, -.016), .054, .066, .064)]); foot = loft([((X, .055, -.074), .040, .044, .040), ((X, .062, -.045), .054, .052, .055), ((X, .068, .0), .056, .056, .060), ((X, .060, .050), .058, .046, .052), ((X * 1.02, .052, .095), .060, .036, .044), ((X * 1.02, .046, .125), .050, .028, .036), ((X * 1.02, .042, .142), .028, .016, .024)], up=(1, 0, 0)); obs += [shaft, foot]
    o = fuse(obs, .0062, 6); lo = declow(dup(o), tris); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1; app(o); displace(o, lambda x, y, z: .0032 * math.exp(-((y - .115) / .035) ** 2) * sin(y * 190 + z * 70 + fr(x, y, z, 12) * 4) + .0012 * fr(x, y, z, 14) - .0028 * math.exp(-((y - .262) / .0035) ** 2) - .0025 * math.exp(-((z - .062 - y * .3) / .004) ** 2) * (y < .10)); col = lambda x, y, z, n: tuple(v * (.72 + .40 * fr(x, y, z, 9) + (.30 if y < .06 or z > .10 else 0) * fr(x, y, z, 30)) for v in (c2 if y > .264 else c1)); part(who, 'boots', o, tris, col, 'boot', ['shinL', 'footL', 'shinR', 'footR'], -.06, low=lo)
    def sole(X): o = loft([((X, .012, z), w, .020, .020) for z, w in ((-.094, .026), (-.086, .043), (-.060, .053), (-.02, .053), (.03, .053), (.07, .059), (.105, .062), (.135, .053), (.152, .034), (.158, .018))], 20, up=(1, 0, 0)); P = coords(o); P[:, 1] = np.clip(P[:, 1], .0, .0235); o.data.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).astype(np.float32).ravel()); return o
    so = join([sole(.098 * s) for s in (1, -1)]); part(who, 'soles', so, 240, lambda *a: g3(.03), 'sole', ['footL', 'footR'], low=declow(dup(so), 240))
def jacket(who, hero, col, tris):
    hem = .765 if hero else .800; k = 1. if hero else .955; RG = [((0, .84, 0), .10, .08, .08), ((0, hem + .02, 0), .16, .13, .13), ((0, hem, 0), .205 * k, .160 * k, .166 * k), ((0, hem + .012, 0), .209 * k, .164 * k, .170 * k), ((0, .84, 0), .194 * k, .150 * k, .156 * k), ((0, .92, 0), .174, .136, .140), ((0, 1.00, 0), .157, .124, .124), ((0, 1.08, .002), .158, .126, .120), ((0, 1.17, .002), .170, .132, .124), ((0, 1.25, 0), .178, .126, .124), ((0, 1.30, -.002), .166, .108, .114), ((0, 1.335, -.004), .132, .088, .100), ((0, 1.36, -.006), .092, .076, .084), ((0, 1.385, -.008), .076, .072, .074), ((0, 1.42, -.006), .080, .078, .074), ((0, 1.425, -.006), .070, .068, .064), ((0, 1.38, -.006), .05, .05, .05)]
    obs = [loft(RG, 40), *[ball((.136 * s, 1.284, -.004), .070, (1.10, .90, 1.0)) for s in (1, -1)]]
    if hero: obs += [ball((0, 1.330, -.108), .095, (1.22, .80, .66)), ball((0, 1.375, -.095), .070, (1.3, .55, .7))]
    o = fuse(obs, .0068, 7); lo = declow(dup(o), tris); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1; app(o)
    def f(x, y, z):
        a = math.atan2(x, z); q = .0046 * math.exp(-((y - 1.0) / .07) ** 2) * sin(y * 82 + a * 2.1 + fr(x, y, z, 6) * 6) + .0060 * max(0, 1 - (y - hem) / .20) ** 1.4 * sin(a * 8 + fr(x, y * .3, z, 5) * 5) + .0036 * math.exp(-(((abs(x) - .145) / .05) ** 2 + ((y - 1.20) / .07) ** 2)) * sin((y * .8 + abs(x)) * 115 + fr(x, y, z, 8) * 4) + .0030 * fr(x, y, z, 6); q -= .0022 * math.exp(-((abs(x) - .0) / .0030) ** 2) * (z > 0); q += .0030 * (abs(x) < .020) * (z > 0) * (y < 1.38); q -= .0020 * math.exp(-((y - hem - .035) / .0025) ** 2) + .0018 * math.exp(-((y - 1.235 + abs(x) * .25) / .0025) ** 2) * (z > 0)
        if z > .04 and .885 < y < .985 and .055 < abs(x) < .135: e = min(y - .885, .985 - y, abs(x) - .055, .135 - abs(x)); q += .0038 * min(1, e / .004)
        if z > .04 and .955 < y < .995 and .050 < abs(x) < .140: q += .0030
        return q
    displace(o, f); zc = (.92, .62, .20)
    def c(x, y, z, n):
        b = fabric(col)(x, y, z, n)
        if hero: return zc if abs(x) < .0045 and z > 0 and y < 1.40 else mix(b, tuple(v * .45 for v in col), .8) if (z < -.05 and y > 1.30) else mix(b, tuple(v * .62 for v in col), 1.) if y > 1.375 or abs(x) < .021 and z > 0 else b
        return tuple(v * .6 for v in b) if abs(x) < .021 and z > 0 or y > 1.375 else b
    part(who, 'jacket', o, tris, c, 'top', ['hips', 'spine', 'chest', 'thighL', 'thighR'], -.10 if hero else -.04, low=lo); shell = lo
    A = [((.112, 1.300, 0), .040, .050, .050), ((.140, 1.288, -.002), .058, .063, .063), ((.176, 1.243, -.004), .063, .065, .066), ((.203, 1.155, -.009), .060, .061, .061), ((.222, 1.065, -.012), .058, .058, .060), ((.233, .975, .003), .055, .055, .055), ((.245, .890, .018), .050, .050, .050), ((.2475, .872, .021), .054, .054, .054), ((.249, .852, .024), .054, .054, .054), ((.2495, .848, .0245), .042, .042, .042), ((.247, .875, .021), .036, .036, .036)]
    o = fuse([loft([((c_[0] * s, *c_[1:]), x, y, z) for c_, x, y, z in A], 28) for s in (1, -1)], .0062, 5); lo = declow(dup(o), int(tris * .7)); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1; app(o)
    displace(o, lambda x, y, z: .0066 * math.exp(-((y - 1.065) / .075) ** 2) * sin(y * 112 + z * 60 + fr(x, y, z, 9) * 6) * (.6 + .8 * (z > -.01)) + .0042 * math.exp(-((y - .915) / .035) ** 2) * sin(y * 170 + fr(x, y, z, 12) * 5) + .0044 * math.exp(-((y - 1.24) / .05) ** 2) * sin((y + abs(x)) * 90 + fr(x, y, z, 7) * 5) + .0022 * fr(x, y, z, 8)); tc = (.93, .58, .16) if hero else tuple(v * .5 for v in col); part(who, 'sleeves', o, int(tris * .7), lambda x, y, z, n: tuple(v * (.85 + .3 * fr(x, y, z, 12)) for v in tc) if y < .8785 else fabric(col)(x, y, z, n), 'top', ['armL', 'foreL', 'armR', 'foreR', 'chest'], -.10 if hero else -.04, low=lo)
def hands(who, tris):
    obs = []
    for s in (1, -1):
        X = lambda x: x * s; obs += [loft([((X(.2485), .880, .0225), .026, .028, .026), ((X(.250), .845, .028), .024, .031, .028), ((X(.254), .812, .034), .021, .038, .034), ((X(.257), .782, .038), .018, .036, .034), ((X(.257), .770, .040), .012, .028, .028)], 18)]
        for i in range(4): z = .066 - i * .018; l = (.052, .058, .054, .042)[i]; obs.append(tube(curve([(X(.256), .782, z), (X(.260), .765 - l * .25, z + .002), (X(.257), .765 - l * .72, z + .004), (X(.247), .765 - l, z + .006)], 8), lambda t: .0098 - .0025 * t, 12))
        obs.append(tube(curve([(X(.247), .825, .052), (X(.240), .800, .076), (X(.234), .772, .086), (X(.233), .752, .086)], 8), lambda t: .0125 - .004 * t, 12))
    o = fuse(obs, .0036, 3); part(who, 'hands', o, tris, lambda x, y, z, n: tuple(v * (.96 + .10 * fr(x, y, z, 20)) for v in (g3(1.) if y > .79 else (1, .93, .90))), 'skin', ['handL', 'handR', 'foreL', 'foreR'], .08)
def head(who, tris):
    H = loft([((0, 1.442, .028), .030, .026, .030), ((0, 1.452, .022), .046, .042, .050), ((0, 1.472, .014), .062, .058, .070), ((0, 1.500, .006), .078, .074, .092), ((0, 1.535, -.002), .091, .082, .108), ((0, 1.570, -.008), .099, .087, .116), ((0, 1.610, -.012), .100, .086, .117), ((0, 1.645, -.014), .090, .075, .106), ((0, 1.672, -.014), .068, .055, .080), ((0, 1.686, -.014), .036, .030, .044)], 40); N_ = loft([((0, 1.34, -.014), .056, .054, .056), ((0, 1.40, -.012), .049, .047, .050), ((0, 1.47, -.006), .050, .044, .056)], 24); obs = [H, N_, ball((0, 1.518, .082), .0125, (.9, .95, 1.1)), tube(curve([(0, 1.562, .070), (0, 1.542, .080), (0, 1.522, .090)], 6), lambda t: .0060 + .003 * t), ball((0, 1.462, .052), .022, (1.2, .8, .9)), ball((.040, 1.510, .028), .037, (1, .95, .95)), ball((-.040, 1.510, .028), .037, (1, .95, .95)), ball((.008, 1.4845, .0715), .0085, (1.35, .45, .8)), ball((-.008, 1.4845, .0715), .0085, (1.35, .45, .8)), ball((0, 1.4790, .0705), .0090, (1.45, .50, .85)), *[tube(curve([(s * .072, 1.572, .062), (s * .045, 1.584, .080), (s * .018, 1.576, .083)], 8), .0115) for s in (1, -1)]]
    for s in (1, -1): obs += [ball((s * .102, 1.530, -.010), .021, (.42, 1.35, .95), (0, s * .3, 0)), ball((s * .108, 1.545, -.016), .012, (.5, 1.2, 1))]
    o = fuse(obs, .0036, 9); c = join([ball((s * .0400, 1.550, .0900), .0235, (1.20, .92, .9)) for s in (1, -1)]); b = o.modifiers.new('b', 'BOOLEAN'); b.object = c; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; app(o); bpy.data.objects.remove(c); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0036; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = 2; s.factor = .5; app(o); smooth(o)
    def c(x, y, z, n):
        k = .97 + .06 * fr(x, y, z, 16); q = [k, k, k]; X = abs(x); f = z > .02
        if f: w = math.exp(-(((X - .056) / .020) ** 2 + ((y - 1.512) / .016) ** 2)) * .55; q = [k, k * (1 - .22 * w), k * (1 - .24 * w)]
        if f and z > .06: w = math.exp(-((X / .018) ** 4 + ((y - 1.4815) / .0066) ** 4)); q = mix(q, (.80, .46, .43), .60 * w); w = math.exp(-((X / .020) ** 4 + ((y - 1.4817 - X * X * 5) / .0014) ** 2)); q = mix(q, (.28, .12, .12), .8 * w); w = math.exp(-((X / .014) ** 2 + ((y - 1.516) / .012) ** 2)); q = mix(q, (1, .80, .76), .35 * w)
        if f: w = math.exp(-((math.hypot((X - .040) / 1.20, (y - 1.550) / .92) - .0195) / .0035) ** 2); q = mix(q, (.45, .24, .20), .55 * w)
        return tuple(q)
    part(who, 'head', o, tris, c, 'skin', ['neck', 'head'], .08)
    e = []
    for s in (1, -1): e.append(ball((s * .0385, 1.5500, .0640), .0222, n=28))
    ey = join(e); part(who, 'eyes', ey, 260, lambda x, y, z, n: (lambda d: (1.4, 1.4, 1.4) if math.hypot(x - math.copysign(.0375, x) + .0038, y - 1.5545) < .0030 else (.01, .01, .012) if d < .0072 else (.12, .27, .24) if d < .0122 else (.03, .05, .05) if d < .0134 else (.90, .89, .86))(math.hypot(abs(x) - .0375, y - 1.5495)) if z > .07 else (.9, .89, .86), 'eye', ['head'], -.34, low=declow(dup(ey), 280))
    lid = join([ball((s * .0385, 1.5505, .0637), .0235, n=28) for s in (1, -1)]); P = coords(lid); me = lid.data; bpy.context.view_layer.objects.active = lid; import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if (lambda p: p[2] < .062 or p[1] < 1.5600 - (abs(abs(p[0]) - .0385) / .02) ** 2 * .006)(B2G @ v.co)], context='VERTS'); bm.to_mesh(me); bm.free(); ls = join([lid, *[tube(curve([(s * .0175, 1.5535, .0775), (s * .029, 1.5610, .0845), (s * .042, 1.5620, .0850), (s * .0575, 1.5535, .0772)], 10), lambda t: .0010 + .0012 * sin(t * PI)) for s in (1, -1)]]); part(who, 'lids', ls, 160, lambda x, y, z, n: (.10, .05, .045) if y < 1.5630 and z > .075 else (.94, .86, .84), 'skin', ['head'], .08, low=declow(dup(ls), 200))
    br = join([tube(curve([(s * .020, 1.5835, .0850), (s * .038, 1.5915, .0835), (s * .060, 1.5850, .0715)], 10), lambda t: .0016 + .0030 * sin(min(1, t * 1.1 + .15) * PI)) for s in (1, -1)]); part(who, 'brows', br, 60, lambda *a: g3(1.), 'hair', ['head'], .05, low=declow(dup(br), 80))
def lock(p, d, l, r, bend, tw=0): P = [Vector(p)]; v = Vector(d).normalized(); g = Vector(bend); [P.append(P[-1] + (v + g * (i / 6) ** 1.3).normalized() * l / 6) for i in range(1, 7)]; return tube([tuple(q) for q in P], lambda t: r * (.55 + .75 * sin(min(1, t + .22) * PI)) * (1 - t) ** .35 + .0012, 8)
def hair(who, name, style, tris):
    cap = loft([((0, 1.470 if style != 'short' else 1.50, -.075), .070, .02, .040), ((0, 1.50, -.062), .094, .035, .066), ((0, 1.545, -.045), .108, .055, .088), ((0, 1.59, -.030), .113, .085, .103), ((0, 1.635, -.022), .108, .092, .106), ((0, 1.672, -.018), .087, .076, .090), ((0, 1.697, -.016), .054, .048, .056), ((0, 1.708, -.016), .020, .018, .020)], 36); obs = [cap]; n = 86 if style != 'short' else 60
    for i in range(n):  # locks laid over the crown, longer at the back and sides
        a = i * 2.39996; v = .06 + .94 * ((i + .5) / n) ** .8; el = 1.45 * (1 - v) + .05; q = Vector((sin(a) * cos(el) * .112, sin(el) * .112, cos(a) * cos(el) * .112)); c0 = Vector((0, 1.592, -.018)); p = c0 + q; front = cos(a); out = Vector((sin(a), 0, cos(a))); down = Vector((0, -1, 0)); d = out * (1.0 * sin(el) + .15) + down * (cos(el) + .3)
        if front > .35: l = .050 + .022 * R(0, 1); r = .015; bend = Vector((R(-.5, .5) + .35, -.5, .2)); p.y = max(p.y, 1.618); 
        elif front > -.25: l = (.105 if style != 'short' else .055) + .02 * R(0, 1); r = .017; bend = Vector((-math.copysign(.30, sin(a)), -.4, R(-.2, .3)))
        else: l = (.120 if style != 'short' else .060) + .03 * R(0, 1); r = .019; bend = Vector((-sin(a) * .5, -.4, .55))
        obs.append(lock(p, d, l, r, bend))
    o = fuse(obs, .0050, 2, .4); part(who, name, o, tris, lambda x, y, z, n: g3((.62 + .55 * max(0, fr(x * 2.2, y * .45, z * 2.2, 22) + .35)) * (.75 + .35 * min(1, max(0, (y - 1.48) / .2)))), 'hair', ['head'], .0)
mix = lambda a, b, t: tuple(p + (q - p) * t for p, q in zip(a, b))
if STAGE in ('all', 'model'):
    TEAL, TRED = (.075, .42, .385), (.80, .075, .05); legs('hero', (.125, .115, .19), 2600); boots('hero', (.30, .15, .08), (.90, .56, .18), 1900); jacket('hero', True, TEAL, 4200); hands('hero', 1500); head('hero', 3000); hair('hero', 'hair', 'hero', 3600)
    # glowing trim bands follow the jacket
    J = [p for p in PARTS['hero'] if p['name'] == 'jacket'][0]['low']; S_ = [p for p in PARTS['hero'] if p['name'] == 'sleeves'][0]['low']
    hj, hs = [[p for p in PARTS['hero'] if p['name'] == q][0]['high'] for q in ('jacket', 'sleeves')]; TJ, TS = tree(hj), tree(hs)
    def band(T, y0, y1, r, c=(0, 0), n=44, e=1.):
        v = []
        for y, o in ((y0, .0), (y0 + .002, .0055 * e), ((y0 + y1) / 2, .0062 * e), (y1 - .002, .0055 * e), (y1, .0)):
            for k in range(n): a = k / n * 2 * PI; v.append(cast(T, a, y, r, o, c))
        o = mesh('band', v, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(4) for k in range(n)]); fixn(o); return o
    bn = join([band(TJ, 1.100, 1.128, .3), band(TJ, .772, .800, .3, e=1.9)]); part('hero', 'bands', bn, 9999, lambda *a: g3(1.), 'glow', ['hips', 'spine', 'chest', 'thighL', 'thighR'], 0, low=dup(bn))
    bn = join([band(TS, 1.100, 1.127, .12, (s * .2150, -.0105), 22) for s in (1, -1)]); part('hero', 'armbands', bn, 9999, lambda *a: g3(1.), 'glow', ['armL', 'foreL', 'armR', 'foreR', 'chest'], 0, low=dup(bn))
    # scarf: two wraps and two hanging ends
    w = [tube([(sin(a) * r * 1.12, y + .013 * cos(a) - .010 * sin(a * 3 + e), cos(a) * r - .012) for a in [q / 48 * 2 * PI for q in range(48)]], t, 16, True) for e, (y, r, t) in enumerate(((1.375, .090, .034), (1.408, .080, .028), (1.352, .098, .026)))]; o = fuse(w, .0055, 4); lo = declow(dup(o), 1200); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1; app(o); displace(o, lambda x, y, z: .0036 * sin(y * 210 + math.atan2(x, z) * 1.3 + fr(x, y, z, 7) * 2.6) + .0018 * fr(x, y, z, 11)); part('hero', 'scarf', o, 1200, fabric(TRED, 1.05), 'top', ['chest', 'neck'], .1, low=lo)
    tl = []
    for ox, kk, ln in ((.022, 0, .46), (-.036, .5, .37)):
        n, m_ = 14, 26; v = []
        for sd in (0, 1):
            for j in range(m_ + 1):
                t = j / m_
                for i in range(n + 1): u = i / n; v.append((ox + (u - .5) * (.080 + .060 * t) + .02 * t * kk, 1.388 - t * ln, -.104 - .10 * sin(t * 1.5) + (.010 * sin(u * 9 + t * 4) * (.3 + t)) - (.007 if sd else 0) - kk * .012))
        f = [(s0 * (n + 1) * (m_ + 1) + q for q in (0,)) for s0 in ()]; F_ = []
        W = n + 1; K = W * (m_ + 1)
        for j in range(m_):
            for i in range(n): a = j * W + i; F_ += [(a, a + 1, a + W + 1, a + W), (K + a, K + a + W, K + a + W + 1, K + a + 1)]
        for j in range(m_): a = j * W; F_ += [(a, a + W, K + a + W, K + a), (a + n, K + a + n, K + a + n + W, a + n + W)]
        for i in range(n): a = m_ * W + i; F_ += [(a, a + 1, K + a + 1, K + a)]
        o = mesh('tail', v, F_); fixn(o); tl.append(o)
    o = join(tl); lo = dup(o); part('hero', 'tails', o, 0, lambda x, y, z, n: tuple(v * (.75 + .35 * fr(x, y, z, 9) + .12 * sin(y * 900)) for v in (TRED if y > 1.0 else mix(TRED, (.95, .75, .35), .0))) if not (.955 < y < .975) else (.90, .60, .22), 'top', ['chest', 'tail1', 'tail2', 'tail3'], .1, low=declow(lo, 700))
    # satchel
    LE = (.34, .19, .09); sb = [box((-.214, .905, .012), .078, .165, .225, .020, (0, .10, 0)), box((-.250, .940, .014), .016, .105, .232, .007, (0, .10, .04)), box((-.259, .893, .015), .012, .040, .034, .004, (0, .10, 0))]; o = fuse(sb, .004, 2); displace(o, lambda x, y, z: .0022 * fr(x, y, z, 16)); part('hero', 'satchel', o, 700, lambda x, y, z, n: (.85, .58, .22) if x < -.2575 and .87 < y < .917 and abs(z - .015) < .02 else tuple(v * (.7 + .5 * fr(x, y, z, 18)) for v in LE), 'boot', ['hips'], -.05)
    st = []
    for zz in (1, -1):
        P = [(-.205 + (.120 + .205) * t, .985 + .345 * t, zz * .25) for t in [q / 20 for q in range(21)]]; v = []; hz = []
        for q, (x, y, z) in enumerate(P): h = TJ.ray_cast(Vector((x, y, z)), Vector((0, 0, -zz)))[0]; hz.append(abs(h.z) if h and abs(h.z) > .03 and q > 3 else 0.)
        for q in range(3, -1, -1): hz[q] = hz[q + 1] - .008
        for _ in range(4): hz = [max(hz[q], (hz[max(0, q - 1)] + hz[min(20, q + 1)]) / 2) for q in range(21)]
        for q, (x, y, z) in enumerate(P): h = Vector((x, y, zz * hz[q])); up_ = Vector((-.7, .72, 0)) * .0125; o_ = Vector((0, 0, zz)); v += [tuple(h + up_ + o_ * .001), tuple(h - up_ + o_ * .001), tuple(h - up_ + o_ * .0065), tuple(h + up_ + o_ * .0065)]
        F_ = [(i * 4 + a, i * 4 + (a + 1) % 4, i * 4 + 4 + (a + 1) % 4, i * 4 + 4 + a) for i in range(20) for a in range(4)]; o = mesh('strap', v, F_, False); fixn(o); st.append(o)
    o = join(st); part('hero', 'strap', o, 9999, lambda *a: (.22, .12, .06), 'boot', ['hips', 'spine', 'chest'], low=dup(o))
    # townspeople: one body, swappable hair and hats, coloured in the game
    W1 = (1., 1., 1.); legs('npc', W1, 1300); boots('npc', W1, W1, 900); jacket('npc', False, W1, 1900); hands('npc', 700); head('npc', 1500); hair('npc', 'hair_bob', 'bob', 1500); hair('npc', 'hair_short', 'short', 1200)
    o = loft([((0, 1.600, -.022), .132, .120, .134), ((0, 1.625, -.022), .134, .120, .136), ((0, 1.670, -.022), .124, .108, .126), ((0, 1.708, -.022), .094, .082, .096), ((0, 1.728, -.022), .050, .044, .052), ((0, 1.734, -.022), .012, .012, .012)], 36); br = ball((0, 1.612, .108), .092, (1.05, .10, .95), (.12, 0, 0)); bt = ball((0, 1.735, -.022), .012, (1, .6, 1)); o = fuse([o, br, bt], .0055, 3); part('npc', 'hat_cap', o, 500, lambda x, y, z, n: g3((.8 + .3 * fr(x, y, z, 12)) * (.55 if abs(math.atan2(x, z + .022) * 3 / PI % 1 - .5) > .47 and y > 1.63 else 1)), 'hat', ['head'], .1)
    o = fuse([tube([(sin(a) * .128, 1.618 + .012 * cos(a), cos(a) * .124 - .020) for a in [q / 48 * 2 * PI for q in range(48)]], .019, 12, True), box((.030, 1.575, -.158), .030, .085, .012, .004, (0, 0, .4)), box((-.030, 1.570, -.158), .030, .075, .012, .004, (0, 0, -.35)), ball((0, 1.612, -.150), .020)], .005, 2); displace(o, lambda x, y, z: .003 * sin(y * 300 + math.atan2(x, z) * 6)); part('npc', 'hat_band', o, 420, lambda x, y, z, n: g3(.85 + .25 * fr(x, y, z, 12)), 'band', ['head'], .1)
    gg = [tube([(sin(a) * .129, 1.640, cos(a) * .124 - .020) for a in [q / 48 * 2 * PI for q in range(48)]], .010, 10, True)]
    for s in (1, -1): gg += [tube([(s * .042 + cos(a) * .032, 1.642 + sin(a) * .030, .104) for a in [q / 24 * 2 * PI for q in range(24)]], .0085, 8, True), ball((s * .042, 1.642, .100), .030, (1, .95, .32))]
    o = fuse(gg, .0042, 1); part('npc', 'hat_goggles', o, 620, lambda x, y, z, n: (.10, .80, .95) if z > .1015 and math.hypot(abs(x) - .042, y - 1.642) < .0255 else (.60, .42, .16) if z > .088 else (.06, .06, .07), 'raw', ['head'], -.2)
    TN = tree([p for p in PARTS['npc'] if p['name'] == 'jacket'][0]['high'])
    def apron(nu, nv, det):
        ys = [.775 + .455 * j / nv for j in range(nv + 1)]; Rr = np.zeros((nv + 1, nu + 1)); An = np.zeros_like(Rr)
        for j, y in enumerate(ys):
            w = 1.32 if y < .99 else 1.32 - .80 * min(1, (y - .99) / .10) ** .7
            for i in range(nu + 1): a = (i / nu * 2 - 1) * w; q = cast(TN, a, max(y, .812), .3, 0); An[j, i] = a; Rr[j, i] = math.hypot(q[0], q[2])
        B_ = Rr.copy()
        for _ in range(max(2, nv // 5)): B_ = np.maximum(B_, Rr); B_[1:-1] = (B_[:-2] + 2 * B_[1:-1] + B_[2:]) / 4; B_[:, 1:-1] = (B_[:, :-2] + 2 * B_[:, 1:-1] + B_[:, 2:]) / 4
        B_ = np.maximum(B_, Rr + .003) + .005; v = []
        for sd in (0, 1):
            for j, y in enumerate(ys):
                for i in range(nu + 1): a = An[j, i]; r = B_[j, i] - (.004 if sd else 0); r += 0 if not det else .0045 * sin(a * 9 + fr(a, y * .5, 0, 3) * 4) * max(0, 1 - (y - .775) / .2) + (.0035 if .90 < y < .985 and abs(a) < .50 and not sd else 0) + .002 * fr(a * .2, y, 1, 8); v.append((sin(a) * r, y, cos(a) * r))
        W = nu + 1; K = W * (nv + 1); f = []
        for j in range(nv):
            for i in range(nu): a = j * W + i; f += [(a, a + 1, a + W + 1, a + W), (K + a, K + a + W, K + a + W + 1, K + a + 1)]
            a = j * W; f += [(a, a + W, K + a + W, K + a), (a + nu, K + a + nu, K + a + nu + W, a + nu + W)]
        for i in range(nu): a = nv * W + i; f += [(a, a + 1, K + a + 1, K + a), (i, K + i, K + i + 1, i + 1)]
        o = mesh('apron', v, f); fixn(o); return o
    def tie(n): 
        v = []
        for y, o in ((.985, .001), (.987, .0095), (1.007, .0095), (1.009, .001)): v += [cast(TN, k / n * 2 * PI, y, .3, o) for k in range(n)]
        o = mesh('tie', v, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(3) for k in range(n)]); fixn(o); return o
    def neckstrap(n, k): return [tube([tuple(Vector(p)) for p in curve([(s * .052, 1.215, .139), (s * .066, 1.285, .121), (s * .074, 1.340, .085), (s * .072, 1.372, .02), (s * .05, 1.380, -.06), (0, 1.380, -.088)], n)], .0058, k) for s in (1, -1)]
    ap = join([apron(64, 72, True), tie(96), *neckstrap(20, 10)]); part('npc', 'apron', ap, 9999, lambda x, y, z, n: g3((.8 + .3 * fr(x, y, z, 10)) * (.62 if (.980 < y < .985 or .896 < y < .900) and abs(x) < .075 and z > .05 else .75 if y > .985 and y < 1.009 else 1)), 'apron', ['hips', 'spine', 'chest', 'thighL', 'thighR'], .05, low=join([apron(12, 14, False), tie(26), *neckstrap(8, 6)]))
    # a proper umbrella: tight cloth between ribs, a cane handle
    def canopy(nk, nr, th):
        v, f = [], []; m = 8 * nk
        for sd in (0, 1):
            for j in range(nr + 1):
                t = j / nr
                for i in range(m): a = i / m * 2 * PI; u = (i % nk) / nk; sagv = 4 * u * (1 - u); r = .60 * t * (1 - .10 * sagv * t ** 2); y = .175 * (1 - t ** 2.1) - .020 * t ** 5 + .020 * sagv * sin(t * PI) * (-.6) + .012 * sagv * t ** 6 - (th if sd else 0); v.append((sin(a) * r, y, cos(a) * r))
        K = m * (nr + 1)
        for j in range(nr):
            for i in range(m): a, b = j * m + i, j * m + (i + 1) % m; f += [(a, b, b + m, a + m), (K + a, K + a + m, K + b + m, K + b)]
        for i in range(m): a, b = nr * m + i, nr * m + (i + 1) % m; f.append((a, b, K + b, K + a))
        o = mesh('canopy', v, f); fixn(o); return o
    rib = [tube([(sin(k * PI / 4) * .60 * t, .175 * (1 - t ** 2.1) - .020 * t ** 5 - .008, cos(k * PI / 4) * .60 * t) for t in [q / 6 for q in range(7)]], .0042, 4) for k in range(8)]; stay = [tube([(0, -.10, 0), (sin(k * PI / 4) * .30, .124, cos(k * PI / 4) * .30)], .003, 4) for k in range(8)]
    pole = [tube([(0, .215, 0), (0, .19, 0), (0, -.80, 0)], .0085, 8), tube(curve([(0, -.76, 0), (0, -.88, 0), (.0, -.925, .018), (.0, -.940, .045), (.0, -.920, .070), (0, -.895, .072)], 12), .0145, 8), ball((0, .215, 0), .012, n=10)]
    part('npc', 'umb_top', canopy(12, 24, .003), 0, lambda x, y, z, n: g3((.86 + .12 * fr(x, y, z, 5)) * (.55 if abs(math.atan2(x, z) / PI * 4 % 1 - .5) > .485 else 1)), 'umb', [], -.38, low=canopy(4, 6, .003)); fr_ = join([*rib, *stay, *pole]); part('npc', 'umb_frame', fr_, 9999, lambda x, y, z, n: (.32, .15, .06) if y < -.755 else (.45, .46, .48), 'raw', [], -.2, low=dup(fr_))
    for who in PARTS:
        for p in PARTS[who]:
            for k in ('high', 'low'): p[k].name = f'{who}.{p["name"]}.{k}'; p[k]['region'] = p['region']; p[k]['rough'] = p['rough']; p[k]['bones'] = ','.join(p['bones'])
    bpy.ops.wm.save_as_mainfile(filepath=OUT + '/people.blend'); log('modelled')
exec(open(HERE + '/b_people2.py').read())
