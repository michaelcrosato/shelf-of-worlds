# second half: unwrap + bake detail (hero | npc), then weights, armature, animation clips and export (export)
RES = 1024; UVK = dict(head=2.1, eyes=2.2, lids=1.7, brows=.9, hands=1.15, hair=1.05, hair_bob=1.0, hair_short=.9, jacket=1.15, sleeves=1.05, soles=.45, strap=.6, bands=.45, armbands=.45, umb_top=.62, umb_frame=.35, hat_goggles=1.1, legs=.95, tails=.9)
if STAGE in ('hero', 'npc'):
    bpy.ops.wm.open_mainfile(filepath=OUT + '/people.blend'); SC = bpy.context.scene; P_ = {}
    for o in list(SC.objects):
        if o.type != 'MESH': continue
        w, n, k = o.name.split('.')[:3]
        if w == STAGE: P_.setdefault(n, {})[k] = o
        else: bpy.data.objects.remove(o)
    lows = [p['low'] for p in P_.values()]; bpy.ops.object.select_all(action='DESELECT')
    for n, p in P_.items():
        o = p['low']; [o.data.uv_layers.remove(u) for u in list(o.data.uv_layers)]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(68), island_margin=.002, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
        me = o.data; u = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2); me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', t); t = t.reshape(-1, 3); v = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', v); c = coords(o)[v]; e1 = u[t[:, 1]] - u[t[:, 0]]; e2 = u[t[:, 2]] - u[t[:, 0]]; au = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum(); as_ = np.linalg.norm(np.cross(c[t[:, 1]] - c[t[:, 0]], c[t[:, 2]] - c[t[:, 0]]), axis=1).sum(); u *= math.sqrt(as_ / max(au, 1e-9)) * UVK.get(n, 1.); me.uv_layers[0].data.foreach_set('uv', u.ravel())
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in lows]; bpy.context.view_layer.objects.active = lows[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0045, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); log('unwrapped')
    SC.render.engine = 'CYCLES'; SC.cycles.samples = 1; SC.cycles.use_denoising = False; b = SC.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .010; b.max_ray_distance = .03; b.margin = 5; b.use_clear = False; b.margin_type = 'EXTEND'
    imc = bpy.data.images.new('c', RES, RES, float_buffer=True, is_data=True); imn = bpy.data.images.new('n', RES, RES, float_buffer=True, is_data=True); imn.pixels.foreach_set(np.tile(np.array([.5, .5, 1, 1], np.float32), RES * RES)); imc.pixels.foreach_set(np.tile(np.array([.2, .2, .2, 1], np.float32), RES * RES))
    ml = bpy.data.materials.new('bake'); ml.use_nodes = True; nt = ml.node_tree.nodes.new('ShaderNodeTexImage'); ml.node_tree.nodes.active = nt
    mh = bpy.data.materials.new('high'); mh.use_nodes = True; T = mh.node_tree; T.nodes.clear(); e = T.nodes.new('ShaderNodeEmission'); ot = T.nodes.new('ShaderNodeOutputMaterial'); a = T.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; ao = T.nodes.new('ShaderNodeAmbientOcclusion'); ao.samples = 48; ao.inputs['Distance'].default_value = .11; mr = T.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .15; mr.inputs[2].default_value = .95; mr.inputs[3].default_value = .42; mr.inputs[4].default_value = 1.; mx = T.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; T.links.new(ao.outputs['AO'], mr.inputs[0]); T.links.new(a.outputs[0], mx.inputs[6]); T.links.new(mr.outputs[0], mx.inputs[7]); T.links.new(mx.outputs[2], e.inputs[0]); T.links.new(e.outputs[0], ot.inputs[0])
    for n, p in P_.items():
        for k, m in (('low', ml), ('high', mh)): p[k].data.materials.clear(); p[k].data.materials.append(m)
        p['low'].visible_shadow = False; p['low'].visible_diffuse = False
    EX = ('hair_short', 'hat_cap', 'hat_band', 'hat_goggles', 'apron', 'umb_top', 'umb_frame')
    for n, p in P_.items():
        for m, q in P_.items(): q['low'].hide_render = m != n; q['high'].hide_render = not (m == n or (n not in ('umb_top', 'umb_frame') and m not in EX and not (n == 'hair_short' and m == 'hair_bob') and not (n.startswith('hat') and m == 'hair_bob')))
        ex = .004 if n in ('eyes', 'lids', 'brows', 'strap', 'bands', 'armbands', 'umb_frame', 'umb_top') else .014 if n in ('hair', 'hair_bob', 'hair_short', 'scarf') else .010; b.cage_extrusion = ex; b.max_ray_distance = ex * 2.6; bpy.ops.object.select_all(action='DESELECT'); p['high'].select_set(True); p['low'].select_set(True); bpy.context.view_layer.objects.active = p['low']
        nt.image = imc; bpy.ops.object.bake(type='EMIT'); nt.image = imn; bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT'); log('baked', n)
    for im, nm in ((imc, 'c'), (imn, 'n')): a = np.empty(RES * RES * 4, np.float32); im.pixels.foreach_get(a); np.save(f'{OUT}/people_{STAGE}_{nm}.npy', a.reshape(RES, RES, 4)[..., :3].astype(np.float16))
    [bpy.data.objects.remove(p['high']) for p in P_.values()]; bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/people_{STAGE}.blend'); log('done')
# ---------------------------------------------------------------- posing
M3 = lambda x=0., y=0., z=0.: (lambda cx, sx, cy, sy, cz, sz: np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]))(cos(x), sin(x), cos(y), sin(y), cos(z), sin(z))
RP = {b[0]: np.array(b[2:]) for b in BONES}; PAR = {b[0]: (BONES[b[1]][0] if b[1] >= 0 else None) for b in BONES}; NB = 18
def world(pose, hip):  # joint places and turns for a pose
    W = {}; 
    for b in BONES[:NB]:
        n = b[0]; L_ = pose.get(n, np.eye(3))
        if n == 'root': W[n] = (np.zeros(3), np.eye(3)); continue
        p, r = W[PAR[n]]; o = RP[n] - RP[PAR[n]] if n != 'hips' else RP[n] + hip; W[n] = (p + r @ o, r @ L_)
    return W
def frame(d, f): y = -d / np.linalg.norm(d); z = f - y * (f @ y); z /= np.linalg.norm(z); return np.stack([np.cross(y, z), y, z], 1)
def limb(W, a, b, c, tgt, pole, parent):  # two-bone IK: turns for upper and lower bone so that joint c lands on tgt
    A = W[a][0]; l1 = np.linalg.norm(RP[b] - RP[a]); l2 = np.linalg.norm(RP[c] - RP[b]); v = tgt - A; d = np.linalg.norm(v); k = (l1 + l2) * .9985; v = v / d; d = min(d, k); ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d); pl = pole - v * (pole @ v); pl /= np.linalg.norm(pl); K = A + v * l1 * ca + pl * l1 * math.sqrt(max(0, 1 - ca * ca)); T_ = A + v * d; f0 = np.array([0, 0, 1.]) if c.startswith('foot') else np.array([0, 0, 1.]); r1 = frame(K - A, pole) @ frame(RP[b] - RP[a], f0).T; r2 = frame(T_ - K, pole) @ frame(RP[c] - RP[b], f0).T; pr = W[parent][1]; return pr.T @ r1, r1.T @ r2, r2
def legs_ik(pose, hip, feet):  # feet: L/R -> ankle place, pitch, yaw
    W = world(pose, hip)
    for s, (t, pitch, yaw) in feet.items(): fw = np.array([sin(yaw) * .8, 0, cos(yaw)]); th, sh, r2 = limb(W, 'thigh' + s, 'shin' + s, 'foot' + s, t, fw + np.array([0, .15, 0]), 'hips'); pose['thigh' + s], pose['shin' + s] = th, sh; pose['foot' + s] = r2.T @ (M3(0, yaw, 0) @ M3(pitch))
    return pose
def cyc(keys, t):  # smooth looping curve through (time, value) keys
    n = len(keys); t = t % 1.
    for i in range(n):
        t0, v0 = keys[i]; t1, v1 = keys[(i + 1) % n]; t1 += 1 if i == n - 1 else 0; q = t if t >= t0 else t + 1
        if t0 <= q <= t1 and t1 > t0:
            tp, vp = keys[i - 1]; tp -= 1 if i == 0 else 0; tn, vn = keys[(i + 2) % n]; tn += 1 if i + 2 >= n else 0; h = t1 - t0; m0 = (v1 - vp) / (t1 - tp); m1 = (vn - v0) / (tn - t0); u = (q - t0) / h; return (2 * u ** 3 - 3 * u ** 2 + 1) * v0 + (u ** 3 - 2 * u ** 2 + u) * h * m0 + (-2 * u ** 3 + 3 * u ** 2) * v1 + (u ** 3 - u ** 2) * h * m1
    return keys[0][1]
BALL, HEEL, ANK = np.array([0, .01, .105]), np.array([0, .01, -.075]), np.array([0, .09, 0.])
def step(ph, D, st, z0, pit, sw, X, side, yaw):  # one foot: planted and rolling while it carries weight, then swung through
    def plant(q):
        th = cyc_open(pit, q / st); piv = BALL if th > 0 else HEEL; z = z0 - D * q; a = piv + M3(th) @ (ANK - piv); return np.array([X, a[1], a[2] + z]), th
    if ph < st: return (*plant(ph), yaw * side)
    u = (ph - st) / (1 - st); p0, t0 = plant(st - 1e-4); p1, t1 = plant(0.); q0, _ = plant(st - .02); q1, _ = plant(.02); dv0 = (p0 - q0) / .02 * (1 - st); dv1 = (q1 - p1) / .02 * (1 - st); ks = [(0., p0[1], p0[2], t0), *sw, (1., p1[1], p1[2], t1)]; return np.array([X, cu(ks, 1, u, dv0[1], dv1[1] * .3), cu(ks, 2, u, dv0[2], dv1[2])]), cu(ks, 3, u, None, None), yaw * side
def cu(k, c, u, d0, d1):
    for i in range(len(k) - 1):
        if k[i][0] <= u <= k[i + 1][0]:
            a, b = k[i], k[i + 1]; h = b[0] - a[0]; sl = lambda j: (k[j + 1][c] - k[j - 1][c]) / (k[j + 1][0] - k[j - 1][0]); m0 = (d0 if d0 is not None else (b[c] - a[c]) / h) if i == 0 else sl(i); m1 = (d1 if d1 is not None else (b[c] - a[c]) / h) if i == len(k) - 2 else sl(i + 1); t = (u - a[0]) / h; return (2 * t ** 3 - 3 * t ** 2 + 1) * a[c] + (t ** 3 - 2 * t ** 2 + t) * h * m0 + (-2 * t ** 3 + 3 * t ** 2) * b[c] + (t ** 3 - t ** 2) * h * m1
def cyc_open(k, t):
    for (a, x), (b, y) in zip(k, k[1:]):
        if a <= t <= b: u = (t - a) / (b - a); u = u * u * (3 - 2 * u); return x + (y - x) * u
    return k[-1][1]
S_ = lambda t, o=0.: sin(2 * PI * (t + o)); C_ = lambda t, o=0.: cos(2 * PI * (t + o))
def walk(t):
    hip = np.array([.020 * S_(t, -.05), -.044 - .017 * C_(2 * t, -.20), .010 * C_(2 * t)]); p = {}; yw = .13 * C_(t); rl = .045 * S_(t, -.02); p['hips'] = M3(.05, -yw, -rl); p['spine'] = M3(.02 + .012 * C_(2 * t, .1), yw * .6, rl * .7); p['chest'] = M3(.005 + .015 * C_(2 * t, .1), yw * 1.1, rl * .5); p['neck'] = M3(-.03, -yw * .4, -rl * .1); p['head'] = M3(-.03 - .02 * C_(2 * t, .16), -yw * .3, -rl * .1)
    for s, o in ((1, 0.), (-1, .5)): q = -C_(t + o, -.03); sw = .47 * q; n = 'L' if s > 0 else 'R'; p['arm' + n] = M3(-sw + .06, .10 * s * q, s * (.085 + .02 * abs(q))); p['fore' + n] = M3(-.30 - .26 * max(0, -C_(t + o, -.10)) - .06 * C_(t + o), 0, -s * .05); p['hand' + n] = M3(-.06 + .14 * C_(t + o, -.16), 0, s * .04)
    pit = [(0, -.36), (.16, 0.), (.60, 0.), (1., .86)]; sw = [(.28, .215, -.30, 1.02), (.55, .185, .10, .42), (.82, .140, .375, -.22)]; return legs_ik(p, hip, {n: step((t + o) % 1, 1.33, .60, .355, pit, sw, s * (.072), s, .10) for n, s, o in (('L', 1, 0.), ('R', -1, .5))}), hip
def run(t):
    hip = np.array([.012 * S_(t, -.05), -.062 - .040 * C_(2 * t, -.14), .012 * C_(2 * t)]); p = {}; yw = .20 * C_(t); rl = .05 * S_(t); p['hips'] = M3(.15, -yw, -rl); p['spine'] = M3(.07, yw * .7, rl * .7); p['chest'] = M3(.06 + .03 * C_(2 * t), yw * 1.4, rl * .6); p['neck'] = M3(-.10, -yw * .5, -rl * .1); p['head'] = M3(-.13 - .03 * C_(2 * t, .1), -yw * .5, -rl * .15)
    for s, o in ((1, 0.), (-1, .5)): q = -C_(t + o, -.02); n = 'L' if s > 0 else 'R'; p['arm' + n] = M3(-.86 * q + .10, .22 * s * q, s * (.15 + .05 * abs(q))); p['fore' + n] = M3(-1.42 - .28 * q, 0, -s * .16); p['hand' + n] = M3(-.10 + .1 * q, 0, 0)
    pit = [(0, -.14), (.22, 0.), (.45, 0.), (1., .98)]; sw = [(.16, .33, -.52, 1.45), (.36, .47, -.28, 1.40), (.58, .37, .16, .62), (.80, .25, .46, -.05)]; return legs_ik(p, hip, {n: step((t + o) % 1, 2.15, .33, .30, pit, sw, s * .055, s, .06) for n, s, o in (('L', 1, 0.), ('R', -1, .5))}), hip
FEET = lambda a=.05, b=-.05, w=.105: {'L': (np.array([w, .09, a]), 0., .16), 'R': (np.array([-w, .09, b]), 0., -.22)}
def stand(t, lean=.0, sway=1., bend=0.):
    k = S_(t); hip = np.array([.030 * k * sway, -.016 - .006 * abs(k) - bend, .004 * S_(2 * t) - lean * .10]); p = {}; rl = .055 * k * sway; br = S_(4 * t); p['hips'] = M3(.0, .05 * S_(t, .1), -rl); p['spine'] = M3(.01 + .008 * br + lean * .5, -.03 * S_(t, .1), rl * .9); p['chest'] = M3(.0 + .014 * br + lean * .5, -.02 * S_(t, .1), rl * .6); p['neck'] = M3(-.01 - lean * .3, 0, -rl * .3); p['head'] = M3(.02 * S_(3 * t) - lean * .1, .10 * S_(t, .3) + .05 * S_(3 * t, .1), -rl * .3)
    for s in (1, -1): n = 'L' if s > 0 else 'R'; p['arm' + n] = M3(.03 + .02 * S_(2 * t, .1 * s), 0, s * (.085 + .010 * br)); p['fore' + n] = M3(-.24 - .03 * S_(2 * t, .2), 0, -s * .06); p['hand' + n] = M3(-.05, 0, s * .03)
    return p, hip
def idle(t): p, h = stand(t); return legs_ik(p, h, FEET()), h
def reach(p, h, n, tgt, el=(.6, -.5, -.5), wr=(0, 0, 0)): W = world(p, h); s = 1 if n == 'L' else -1; a, b, r = limb(W, 'arm' + n, 'fore' + n, 'hand' + n, np.array(tgt), np.array([-0., .25, 1.]), 'chest') if False else limb2(W, n, np.array(tgt), np.array([el[0] * s, el[1], el[2]])); p['arm' + n], p['fore' + n] = a, b; p['hand' + n] = M3(*wr)
def limb2(W, n, tgt, pole):  # arms: the elbow points towards pole, forearm turns with it
    a, b, c = 'arm' + n, 'fore' + n, 'hand' + n; A = W[a][0]; l1 = np.linalg.norm(RP[b] - RP[a]); l2 = np.linalg.norm(RP[c] - RP[b]); v = tgt - A; d = np.linalg.norm(v); v /= d; d = min(d, (l1 + l2) * .998); ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d); pl = pole - v * (pole @ v); pl /= np.linalg.norm(pl); K = A + v * l1 * ca + pl * l1 * math.sqrt(max(0, 1 - ca * ca)); T_ = A + v * d; back = np.array([0, 0, -1.]); r1 = frame(K - A, -pl) @ frame(RP[b] - RP[a], -back).T; r2 = frame(T_ - K, -pl) @ frame(RP[c] - RP[b], -back).T; pr = W['chest'][1]; return pr.T @ r1, r1.T @ r2, r2
def cook(t):  # tosses the pan with one hand, stirs with the other
    p, h = stand(t, .16, .6, .01); tz = max(0, S_(4 * t)) ** 3 if t % 1 < .5 else 0; reach(p, h, 'R', (-.17 + .06 * C_(6 * t), 1.045 + .012 * S_(12 * t), .37 + .055 * S_(6 * t)), wr=(-.25, 0, .2 * S_(6 * t))); reach(p, h, 'L', (.21, 1.05 + .07 * tz, .36 + .03 * S_(4 * t, .2)), wr=(-.2 - .3 * tz, 0, 0)); p['head'] = M3(.22 - .10 * tz, .10 * S_(t, .2) - .08, 0); return legs_ik(p, h, FEET(.06, -.10, .125)), h
def work(t):  # busy hands on the counter, a glance up now and then
    p, h = stand(t, .13, .8, .005); g = max(0, S_(t, -.05)) ** 4; reach(p, h, 'R', (-.13 + .05 * S_(5 * t), 1.055 + .02 * abs(S_(5 * t, .1)), .35 + .03 * C_(5 * t)), wr=(-.2, 0, 0)); reach(p, h, 'L', (.15 + .03 * S_(3 * t, .2), 1.05 + .012 * S_(5 * t), .34 + .035 * C_(3 * t)), wr=(-.2, 0, 0)); p['head'] = M3(.24 - .26 * g, .16 * S_(2 * t, .1) * (1 - g) + .25 * g, 0); return legs_ik(p, h, FEET(.05, -.08, .12)), h
def sit(t):  # on a stool, eating noodles
    k = S_(t); up = cyc([(0., 0.), (.12, 0.), (.24, 1.), (.38, 1.), (.50, 0.), (.72, 0.)], t); h = np.array([.004 * k, -.18, -.02]); p = {}; p['hips'] = M3(-.06, 0, 0); p['spine'] = M3(.16 + .03 * up, 0, 0); p['chest'] = M3(.16 + .05 * up + .012 * S_(3 * t), .03 * k, 0); p['neck'] = M3(.06, 0, 0); p['head'] = M3(.16 + .06 * up, .10 * S_(t, .2) * (1 - up), 0); reach(p, h, 'R', (-.13 + .07 * up, .985 + .27 * up, .34 - .13 * up), wr=(-.3, 0, .1)); reach(p, h, 'L', (.17, .985, .33), wr=(-.2, 0, 0)); return legs_ik(p, h, {'L': (np.array([.13, .27, .27]), .10, .22), 'R': (np.array([-.13, .27, .25]), .12, -.22)}), h
def talk(t):
    p, h = stand(t); g = .5 + .5 * S_(3 * t); reach(p, h, 'R', (-.20 - .08 * S_(2 * t, .1), 1.08 + .12 * g, .26 + .05 * S_(3 * t, .3)), (.7, -.9, -.2), (-.35 + .3 * S_(3 * t, .1), 0, .2)); g2 = max(0, S_(t, .2)); reach(p, h, 'L', (.24, .98 + .16 * g2, .10 + .17 * g2), (.8, -.6, -.4), (-.2, 0, 0)); p['head'] = M3(.05 * S_(3 * t), .14 * S_(t, .1) + .05 * S_(2 * t), .05 * S_(2 * t, .3)); return legs_ik(p, h, FEET(.03, -.06)), h
def look(t):  # leaning in, hands clasped behind the back
    p, h = stand(t, .30, .7); reach(p, h, 'R', (-.045, .985, -.185), (.9, .1, -.6), (.2, 0, .5)); reach(p, h, 'L', (.045, .995, -.175), (.9, .1, -.6), (.2, 0, -.5)); p['head'] = M3(-.05 + .06 * S_(2 * t), .32 * S_(t, .1), .08 * S_(t, .3)); return legs_ik(p, h, FEET(.05, -.03, .08)), h
def cheer(t):  # arms up, bouncing on both feet
    j = abs(S_(t)); h = np.array([.0, -.055 + .085 * j, .01]); p = {}; q = S_(2 * t); p['hips'] = M3(.02, .06 * S_(t), 0); p['spine'] = M3(-.05, 0, 0); p['chest'] = M3(-.09, .05 * S_(t), 0); p['neck'] = M3(-.05, 0, 0); p['head'] = M3(-.16, .06 * S_(t), .05 * S_(t))
    for s in (1, -1): n = 'L' if s > 0 else 'R'; p['arm' + n] = M3(-2.72 + .10 * q, 0, s * (.32 + .10 * q)); p['fore' + n] = M3(-.35 - .25 * abs(q), 0, 0); p['hand' + n] = M3(-.2 * q, 0, 0)
    lift = max(0, j - .45) * .13; return legs_ik(p, h, {'L': (np.array([.11, .09 + lift, .02]), .5 * lift / .07, .16), 'R': (np.array([-.11, .09 + lift, -.02]), .5 * lift / .07, -.16)}), h
CLIPS = dict(idle=(idle, 64, 7.), walk=(walk, 32, 1.), run=(run, 32, 1.), cook=(cook, 64, 5.), work=(work, 64, 6.), sit=(sit, 64, 7.), talk=(talk, 64, 5.), look=(look, 64, 8.), cheer=(cheer, 32, 1.1))
def quat(m): return np.array(Matrix([list(r) for r in m]).to_quaternion())[[1, 2, 3, 0]]  # x y z w
def sampled():
    o = {}
    for n, (f, N, sec) in CLIPS.items():
        Q = np.zeros((N, NB, 4)); H_ = np.zeros((N, 3))
        for i in range(N):
            p, h = f(i / N); H_[i] = h
            for j in range(NB): Q[i, j] = quat(p.get(BONES[j][0], np.eye(3)))
        for i in range(1, N): Q[i] *= np.where((Q[i] * Q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
        o[n] = (Q, H_, sec)
    return o
E_ = dict(hips=(0, .98, 0), spine=(0, 1.15, 0), chest=(0, 1.33, 0), neck=(0, 1.43, 0), head=(0, 1.68, 0), armL='foreL', foreL='handL', handL=(.262, .75, .04), armR='foreR', foreR='handR', handR=(-.262, .75, .04), thighL='shinL', shinL='footL', footL=(.10, .04, .13), thighR='shinR', shinR='footR', footR=(-.10, .04, .13), tail1='tail2', tail2='tail3', tail3=(.045, .90, -.205))
def weights(P, bones):  # nearest bones share each point, smoothly
    if not bones: return np.zeros((len(P), 4), np.uint8), np.tile(np.array([255, 0, 0, 0], np.uint8), (len(P), 1))
    D = []
    for n in bones: a = RP[n]; b = E_[n]; b = np.array(RP[b] if isinstance(b, str) else b); d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); D.append(1 / (((P - a - t[:, None] * d) ** 2).sum(1) ** 2 + 2e-6))
    D = np.stack(D, 1); k = min(4, len(bones)); o = np.argsort(-D, 1)[:, :k]; w = np.take_along_axis(D, o, 1); w /= w.sum(1, keepdims=True); ids = np.array([BI[n] for n in bones], np.uint8)[o]; I = np.zeros((len(P), 4), np.uint8); W = np.zeros((len(P), 4)); I[:, :k] = ids; W[:, :k] = w; W = np.round(W * 255); W[:, 0] += 255 - W.sum(1); return I, W.astype(np.uint8)
def tailw(P, I, W):  # hanging scarf ends follow three small bones
    y = P[:, 1]; I = np.zeros_like(I); W = np.zeros(I.shape); 
    for i, q in enumerate(y): a, b, t = (3, 18, min(1, max(0, (1.385 - q) / .085))) if q > 1.30 else (18, 19, (1.30 - q) / .16) if q > 1.14 else (19, 20, min(1, (1.14 - q) / .14)); I[i, :2] = a, b; W[i, :2] = 1 - t, t
    W = np.round(W * 255); W[:, 0] = 255 - W[:, 1]; return I, W.astype(np.uint8)
def armature(name):
    ar = bpy.data.armatures.new(name); o = bpy.data.objects.new(name, ar); SC.collection.objects.link(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for i, (n, p, *q) in enumerate(BONES): e = ar.edit_bones.new(n); e.head = G2B @ Vector(q); t = E_.get(n, (0, .2, 0)); t = RP[t] if isinstance(t, str) else t; e.tail = G2B @ Vector(t) if n != 'root' else (0, 0, .2); e.parent = ar.edit_bones[BONES[p][0]] if p >= 0 else None
    bpy.ops.object.mode_set(mode='POSE'); g = np.array(G2B.to_3x3())
    for n, (Q, H_, sec) in sampled().items():
        o.animation_data_create(); act = bpy.data.actions.new(name + '.' + n); act.use_fake_user = True; o.animation_data.action = act
        for i in range(0, len(Q) + 1, 2):
            for j in range(1, NB):
                pb = o.pose.bones[BONES[j][0]]; R0 = np.array(pb.bone.matrix_local.to_3x3()); q = Q[i % len(Q), j]; m = np.array(Quaternion((q[3], q[0], q[1], q[2])).to_matrix()); pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = Matrix((R0.T @ g @ m @ g.T @ R0).tolist()).to_quaternion(); pb.keyframe_insert('rotation_quaternion', frame=1 + i)
                if j == 1: pb.location = Matrix(R0.T.tolist()) @ (G2B.to_3x3() @ Vector(H_[i % len(Q)])); pb.keyframe_insert('location', frame=1 + i)
    o.animation_data.action = bpy.data.actions[name + '.idle']; bpy.ops.object.mode_set(mode='OBJECT'); return o
if STAGE == 'export':
    A_ = os.path.join(HERE, '../worlds/market/assets'); blob = bytearray()
    def put(a):
        while len(blob) % 4: blob.append(0)
        o = len(blob); a = np.ascontiguousarray(a); blob.extend(a.tobytes()); return [o, len(a), a.shape[1] if a.ndim > 1 else 1, a.dtype.name]
    from PIL import Image; bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; J = dict(bones=[[b[0], b[1], *b[2:]] for b in BONES], parts={}, clips={}); lay = lambda h, n: np.hstack([h, n]); C_h, C_n = [np.load(f'{OUT}/people_{w}_c.npy').astype(np.float32) for w in ('hero', 'npc')]; N_h, N_n = [np.load(f'{OUT}/people_{w}_n.npy').astype(np.float32) for w in ('hero', 'npc')]; c = lay(C_h, C_n); n_ = lay(N_h, N_n); lum = c.mean(-1); n_[..., 2] = np.clip(.60 - .22 * (lum - .35), .35, .8)
    for a, f, q in ((np.sqrt(np.clip(c / 1.0, 0, 1)), 'people_c', 88), (n_, 'people_n', 90)): Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + .5).astype(np.uint8)).save(f'{A_}/{f}.webp', quality=q, method=6)
    im = {}
    for k, f in (('c', 'people_c'), ('n', 'people_n')): im[k] = bpy.data.images.load(f'{A_}/{f}.webp'); im[k].colorspace_settings.name = 'Non-Color' if k == 'n' else 'sRGB'
    for w in ('hero', 'npc'):
        with bpy.data.libraries.load(f'{OUT}/people_{w}.blend') as (s, d): d.objects = [n for n in s.objects if n.endswith('.low')]
        col = bpy.data.collections.new(w); SC.collection.children.link(col); mt = bpy.data.materials.new(w); mt.use_nodes = True; T = mt.node_tree; tc = T.nodes.new('ShaderNodeTexImage'); tc.image = im['c']; mp = T.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, 1, 1); mp.inputs['Location'].default_value = (0 if w == 'hero' else .5, 0, 0); uv_ = T.nodes.new('ShaderNodeUVMap'); T.links.new(uv_.outputs[0], mp.inputs[0]); T.links.new(mp.outputs[0], tc.inputs[0]); T.links.new(tc.outputs[0], T.nodes['Principled BSDF'].inputs['Base Color']); rig = armature(w); rig.location.x = 0 if w == 'hero' else 1.2; tot = 0
        for o in d.objects:
            col.objects.link(o); nm = o.name.split('.')[1]; me = o.data; me.calc_loop_triangles(); nl = len(me.loops); g = lambda q, k, n, t=np.float32: (lambda a: (q.foreach_get(k, a), a)[1])(np.empty(n, t)); vi = g(me.loops, 'vertex_index', nl, np.int32); P = coords(o)[vi]; N = g(me.corner_normals, 'vector', nl * 3).reshape(-1, 3); N = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1); U = g(me.uv_layers[0].data, 'uv', nl * 2).reshape(-1, 2); bn = [b for b in o['bones'].split(',') if b]; I, W = weights(P, bn); 
            if nm == 'tails': I, W = tailw(P, I, W)
            lo, hi = P.min(0), P.max(0); sc = np.maximum(hi - lo, 1e-6); cs = [np.round((P - lo) / sc * 65535).astype(np.uint16), np.round(N * 127).astype(np.int8), np.round(np.clip(U, 0, 1) * 65535).astype(np.uint16), I, W]; raw = np.ascontiguousarray(np.hstack([q.view(np.uint8).reshape(nl, -1) if q.flags.c_contiguous else np.ascontiguousarray(q).view(np.uint8).reshape(nl, -1) for q in cs])); vw = raw.view([('', np.uint8)] * raw.shape[1]).ravel(); _, first, inv = np.unique(vw, return_index=True, return_inverse=True); tri = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', tri); idx = inv[tri]; tot += len(idx) // 3
            J['parts'][f'{w}.{nm}'] = dict(region=o['region'], rough=o['rough'], lo=lo.tolist(), sc=sc.tolist(), n=len(first), pos=put(cs[0][first]), nrm=put(cs[1][first]), uv=put(cs[2][first]), si=put(cs[3][first]), sw=put(cs[4][first]), idx=put(idx.astype(np.uint16)))
            me.materials.clear(); me.materials.append(mt); Iv, Wv = weights(coords(o), bn); Iv, Wv = tailw(coords(o), Iv, Wv) if nm == 'tails' else (Iv, Wv)
            if bn:
                for b in {BONES[q][0] for q in np.unique(Iv[Wv > 0])}: vg = o.vertex_groups.new(name=b); [vg.add([int(v)], float(Wv[v, k]) / 255, 'ADD') for v, k in zip(*np.where((Iv == BI[b]) & (Wv > 0)))]
                m = o.modifiers.new('rig', 'ARMATURE'); m.object = rig
            o.parent = rig; o.hide_render = nm in ('hair_short', 'hat_band', 'hat_goggles')
        print(w, 'tris', tot)
    for n, (Q, H_, sec) in sampled().items(): J['clips'][n] = dict(sec=sec, n=len(Q), q=put(np.round(Q.reshape(len(Q), -1) * 32767).astype(np.int16)), h=put(np.round(H_ * 100000).astype(np.int16)))
    J['gz'] = base64.b64encode(gzip.compress(bytes(blob), 9)).decode(); json.dump(J, open(A_ + '/people.json', 'w')); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=OUT + '/characters.blend'); print({f: os.path.getsize(f'{A_}/{f}') for f in ('people.json', 'people_c.webp', 'people_n.webp')}); log('exported')
