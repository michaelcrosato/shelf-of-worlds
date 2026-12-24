# Modelling helpers: collect shapes, then hand them to Blender for bevels, smoothing, cloth and curves.
import bpy, bmesh, math, random, numpy as np
from mathutils import Matrix, Vector, Euler, Quaternion
LAYERS = ['plaster', 'brick', 'panel', 'wood', 'fabric', 'concrete', 'shutter', 'plastic', 'tile', 'rubber', 'card', 'rust']
G2B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # game (x, y up, z south) -> Blender (z up)
PI = math.pi; sin, cos = math.sin, math.cos
def mats():
    for n in LAYERS + ['pics']:
        if n not in bpy.data.materials: bpy.data.materials.new(n)
    return [bpy.data.materials[n] for n in LAYERS]
class Buf:
    def __init__(s): s.v = []; s.f = []; s.uv = []; s.c = []; s.x = []; s.m = []; s.sm = []
class PG:
    def __init__(s, name): s.name = name; s.b = {}; s.M = Matrix(); s.st = []; s.s = dict(l=7, c=(1, 1, 1), g=0., r=0., m=0., u=.5); s.rand = random.Random(7)
    def set(s, l=None, c=None, g=0., r=0., m=0., u=None):
        if l is not None: s.s['l'] = LAYERS.index(l)
        if c is not None: s.s['c'] = tuple(c)
        s.s.update(g=g, r=r, m=m)
        if u: s.s['u'] = u
        return s
    def push(s, x=0, y=0, z=0, ry=0, rx=0, rz=0, k=1.):
        s.st.append(s.M); k = k if isinstance(k, (tuple, list)) else (k,) * 3
        s.M = s.M @ Matrix.Translation((x, y, z)) @ (Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z')) @ Matrix.Diagonal((*k, 1)); return s
    def pop(s): s.M = s.st.pop(); return s
    def P(s, x, y, z): return tuple(s.M @ Vector((x, y, z)))
    def D(s, x, y, z): return tuple(s.M.to_3x3() @ Vector((x, y, z)))
    def buf(s, bev=0): return s.b.setdefault(bev, Buf())
    def face(s, B, ids, uvs, cols=None, smooth=True):
        B.f.append(ids); B.uv.extend(uvs); q = s.s; B.c.extend([(*(c or q['c']), 1.) for c in (cols or [None] * len(ids))]); B.x.extend([(q['g'] / 16, q['r'] * .5 + .5, q['m'], 1.)] * len(ids)); B.m.append(q['l']); B.sm.append(smooth)
    def box(s, w, h, d, bev=.012):
        B = s.buf(bev); st = len(B.v); x, y, z = w / 2, h / 2, d / 2; u = s.s['u']; o = (s.rand.random(), s.rand.random())
        for p in ((-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z), (-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z)): B.v.append(s.P(*p))
        for ids, a, b in (((0, 1, 2, 3), w, h), ((5, 4, 7, 6), w, h), ((1, 5, 6, 2), d, h), ((4, 0, 3, 7), d, h), ((3, 2, 6, 7), w, d), ((4, 5, 1, 0), w, d)): s.face(B, [st + i for i in ids], [(o[0], o[1]), (o[0] + a * u, o[1]), (o[0] + a * u, o[1] + b * u), (o[0], o[1] + b * u)])
        return s
    def grid(s, pts, nu, nv, size=(1, 1), col=None, bev=0, closed=False, cap=None):
        B = s.buf(bev); st = len(B.v); u = s.s['u']; row = nu if closed else nu + 1
        for p in pts: B.v.append(s.P(*p))
        for j in range(nv):
            for i in range(nu):
                a = st + j * row + i; b = st + j * row + (i + 1) % row; ids = (a, b, b + row, a + row); uv = [((i + e) / nu * size[0] * u, (j + f) / nv * size[1] * u) for e, f in ((0, 0), (1, 0), (1, 1), (0, 1))]; s.face(B, ids, uv, [col((i + e) / nu, (j + f) / nv, i, j) for e, f in ((0, 0), (1, 0), (1, 1), (0, 1))] if col else None)
        return s
    def surf(s, fn, nu, nv, size=(1, 1), col=None, bev=0): return s.grid([fn(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)], nu, nv, size, col, bev)
    def lathe(s, prof, n=16, col=None, ur=None):
        pts = []; ln = 0
        for i, (r, y) in enumerate(prof):
            if i: ln += math.dist(prof[i - 1], (r, y))
            for k in range(n): a = k / n * 2 * PI; pts.append((cos(a) * r, y, -sin(a) * r))
        R = ur or max(p[0] for p in prof) * .7; return s.grid(pts, n, len(prof) - 1, (max(.2, 2 * PI * R), ln), col, 0, True)
    def cyl(s, r0, r1, h, n=12, caps=3):
        b = min(.01, h * .2, r0 * .3, r1 * .3); P = ([(.0005, 0), (r0 - b, 0), (r0, b)] if caps & 1 else [(r0, 0)]) + ([(r1, h - b), (r1 - b, h), (.0005, h)] if caps & 2 else [(r1, h)]); return s.lathe(P, n)
    def sphere(s, r, n=10, m=7, sy=1., col=None, f=None):
        P = [(max(.0005, cos(-PI / 2 + PI * j / m) * r), sin(-PI / 2 + PI * j / m) * r * sy) for j in range(m + 1)]
        if f: P = [f(p[0], p[1], j / m) for j, p in enumerate(P)]
        return s.lathe(P, n, col, r)
    def tube(s, pts, r, n=6, col=None):
        P = [Vector(p) for p in pts]; o = []; up = Vector((0, 1, 0)); ln = 0; m = len(P)
        for j, p in enumerate(P):
            T = (P[min(m - 1, j + 1)] - P[max(0, j - 1)]).normalized()
            if abs(T.dot(up)) > .98: up = Vector((1, 0, 0)) if abs(T.y) > .9 else Vector((0, 1, 0))
            S = T.cross(up).normalized(); U = S.cross(T).normalized(); up = U; ln += (p - P[j - 1]).length if j else 0; R = r(j / (m - 1)) if callable(r) else r
            for i in range(n): g = -i / n * 2 * PI; o.append(tuple(p + (S * cos(g) + U * sin(g)) * R))
        return s.grid(o, n, m - 1, (.2, ln), col, 0, True)
    def tri_petal(s, fn, nu, nv, col=None): return s.surf(fn, nu, nv, col=col)
    def add_mesh(s, me, mw, bev=0, keepcol=False):  # bring in a finished Blender mesh (game space)
        B = s.buf(bev); st = len(B.v); MM = s.M @ mw
        for v in me.vertices: B.v.append(tuple(MM @ v.co))
        uv = me.uv_layers.active; ca = me.color_attributes.get('Col') if keepcol else None
        for p in me.polygons: s.face(B, [st + i for i in p.vertices], [tuple(uv.data[l].uv) if uv else (0, 0) for l in p.loop_indices], [tuple(ca.data[l].color)[:3] for l in p.loop_indices] if ca else None)
    def build(s, seg=2, angle=38):
        obs = []; M = mats()
        for bev, B in s.b.items():
            if not B.f: continue
            me = bpy.data.meshes.new(s.name); me.from_pydata([tuple(G2B @ Vector(v)) for v in B.v], [], B.f)
            for m in M: me.materials.append(m)
            me.polygons.foreach_set('material_index', np.array(B.m, np.int32)); me.polygons.foreach_set('use_smooth', np.array(B.sm, bool)); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', np.array(B.uv, np.float32).ravel())
            for n, D in (('Col', B.c), ('Fx', B.x)): a = me.color_attributes.new(n, 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.array(D, np.float32).ravel())
            o = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(o)
            if bev: b = o.modifiers.new('bevel', 'BEVEL'); b.width = bev; b.segments = seg if bev >= .010 else 1; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40); b.harden_normals = False; b.use_clamp_overlap = True
            obs.append(o)
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs:
            o.select_set(True); bpy.context.view_layer.objects.active = o
            for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        if len(obs) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; o.name = s.name; o.data.set_sharp_from_angle(angle=math.radians(angle)); return o
def curve(pts, n):  # smooth line through points
    P = [Vector(p) for p in pts]; o = []; m = len(P) - 1
    for i in range(n + 1):
        t = i / n * m; k = min(int(t), m - 1); f = t - k; a, b, c, d = P[max(0, k - 1)], P[k], P[k + 1], P[min(m, k + 2)]; o.append(tuple(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)))
    return o
def sag(a, b, s, n=14): return [tuple(a[e] + (b[e] - a[e]) * i / n - (s * 4 * (i / n) * (1 - i / n) if e == 1 else 0) for e in range(3)) for i in range(n + 1)]
def cloth(pts, nu, nv, pins, frames=40, wind=(0, 0, 0), stiff=8., mass=.25, colliders=(), press=0., shrink=0., dist=.012):
    """Drape a sheet with Blender's cloth simulation. pts in game space; returns the settled points."""
    me = bpy.data.meshes.new('cloth'); me.from_pydata([tuple(G2B @ Vector(p)) for p in pts], [], [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]); o = bpy.data.objects.new('cloth', me); sc = bpy.context.scene; sc.collection.objects.link(o); g = o.vertex_groups.new(name='pin'); [g.add([i], 1., 'REPLACE') for i in pins]
    m = o.modifiers.new('c', 'CLOTH'); s = m.settings; s.quality = 6; s.mass = mass; s.tension_stiffness = s.compression_stiffness = 14; s.shear_stiffness = 5; s.bending_stiffness = stiff * .02; s.vertex_group_mass = 'pin' if pins else ''; s.shrink_min = shrink; m.collision_settings.distance_min = dist; m.collision_settings.collision_quality = 3
    if press: s.use_pressure = True; s.uniform_pressure_force = press
    cs = []
    for w, h, d, x, y, z in colliders: bpy.ops.mesh.primitive_cube_add(size=1); c = bpy.context.object; c.matrix_world = G2B @ Matrix.Translation((x, y, z)) @ Matrix.Diagonal((w, h, d, 1)); q = c.modifiers.new('k', 'COLLISION'); c.collision.thickness_outer = dist; cs.append(c)
    f = None
    if any(wind): bpy.ops.object.effector_add(type='WIND'); f = bpy.context.object; f.rotation_euler = (G2B.to_3x3() @ Vector(wind)).to_track_quat('Z', 'Y').to_euler(); f.field.strength = Vector(wind).length * 60; f.field.noise = 4
    sc.frame_start = 1; sc.frame_end = frames; m.point_cache.frame_end = frames
    for k in range(1, frames + 1): sc.frame_set(k)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); Q = G2B.inverted(); r = [tuple(Q @ (e.matrix_world @ v.co)) for v in e.data.vertices]
    for q in [o, *cs] + ([f] if f else []): bpy.data.objects.remove(q)
    sc.frame_set(1); return r
def text_mesh(txt, h, extrude=.012, bevel=.003, font=None, res=3):
    c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.size = h * 1.38; c.extrude = extrude; c.bevel_depth = bevel; c.bevel_resolution = 1; c.resolution_u = res; c.align_x = 'CENTER'; c.align_y = 'CENTER'
    if font: c.font = font
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); w = o.dimensions.x; bpy.data.objects.remove(o); return me, w
