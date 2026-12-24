# ------------------------------------------------------------------ separate moving things, the street, and saving
FI, CE, TR, KO, FH = PG('Final'), PG('Cell'), PG('Train'), PG('Koi'), PG('Fish'); b = L['bigsign']
FI.push(b['x'], b['y'], b['z'], PI / 2 - b['rot']); FI.push(.62, .22, .09); w_, _ = strokes(b['text']); tube_text(FI, b['text'], min(.74, b['w'] * .60 / w_), b['color'], 1, .032, 1e9, .06, False); FI.pop(); FI.push(.62, -.48, .09); tube_text(FI, 'NOODLES', .30, b['color2'], 1, .018, 1e9, .05, False); FI.pop()
def tb(P, r, c, n=9): FI.set('plastic', c, 1); FI.tube(P, r, 8)
tb([(-1.95, .02, .16), (-.95, .02, .16)], .024, b['color2']); tb(curve([(-1.88, 0, .16), (-1.78, -.30, .16), (-1.45, -.46, .16), (-1.12, -.30, .16), (-1.02, 0, .16)], 24), .024, b['color2']); tb([(-1.62, -.52, .16), (-1.28, -.52, .16)], .024, b['color2'])
for i in range(3): tb(curve([(-1.68 + i * .23 + .05 * sin(j * 1.9 + i), .14 + j * .12, .16) for j in range(5)], 18), .017, (1, .85, .6))
frame_tube(FI, b['w'] * .465, b['h'] * .425, .014, (1, .2, .35), 1, .13); frame_tube(FI, b['w'] * .45, b['h'] * .39, .014, (1, .2, .35), 1, .13); FI.pop()
CE.set('panel', (.80, .55, .22), 0, -.26, .35); [(CE.push(0, y, 0), CE.lathe([(.0005, 0), (.080, 0), (.094, .008), (.098, .018), (.094, .028), (.080, .034), (.072, .046), (.0005, .048)], 20), CE.pop()) for y in (0, .27)]; [CE.tube(curve([(cos(a) * .072, .04, sin(a) * .072), (cos(a) * .102, .10, sin(a) * .102), (cos(a) * .102, .22, sin(a) * .102), (cos(a) * .072, .28, sin(a) * .072)], 10), .0068, 7) for a in (.4, 1.97, 3.54, 5.11)]; CE.tube([(cos(i / 20 * 6.2832) * .103, .16, sin(i / 20 * 6.2832) * .103) for i in range(21)], .0055, 6); CE.tube(curve([(-.045, .31, 0), (-.05, .37, 0), (0, .41, 0), (.05, .37, 0), (.045, .31, 0)], 12), .0068, 7); CE.set('plastic', (.25, 1, .78), 6.5, -.3); CE.push(0, .16, 0); CE.lathe([(.0005, -.115), (.040, -.112), (.056, -.095), (.062, 0), (.056, .095), (.040, .112), (.0005, .115)], 18); CE.pop()
for c in range(4):
    TR.push(c * 9.2, 0, 0); n = 24; sec = [(cos(t) * 1.2, sin(t) * 1.15) for t in [q / n * 2 * PI for q in range(n)]]; rnd2 = lambda t: (math.copysign(abs(cos(t)) ** .42, cos(t)) * 1.2, 1.25 + math.copysign(abs(sin(t)) ** .42, sin(t)) * 1.16)
    P = []
    for x, k in ((-4.42, .001), (-4.42, .90), (-4.34, .97), (-4.2, 1), (4.2, 1), (4.34, .97), (4.42, .90), (4.42, .001)): P += [(x, 1.25 + (rnd2(-q / n * 2 * PI)[1] - 1.25) * k, rnd2(-q / n * 2 * PI)[0] * k) for q in range(n)]
    TR.set('panel', (.42, .47, .52), 0, -.14, u=.4); TR.grid(P, n, 7, (6, 9), closed=True); TR.set('panel', (.78, .15, .08), 0, -.1); TR.push(0, .55, 1.205); TR.box(8.5, .16, .03, .008); TR.pop()
    for i in range(7):
        x = -3.7 + i * 1.23; TR.set('panel', (.16, .17, .18), 0, -.1); [(TR.push(x + a, 1.55 + bb, 1.20), TR.box(p, q, .05, .010), TR.pop()) for a, bb, p, q in ((0, .39, 1.0, .06), (0, -.39, 1.0, .06), (-.48, 0, .06, .78), (.48, 0, .06, .78))]; TR.set('plastic', (1, .84, .60), 2.2); TR.surf(lambda u, v: (x - .46 + u * .92, 1.19 + v * .72, 1.198), 3, 4, col=lambda u, v, i2, j2: mul((1, .84, .60), .55 + .6 * v)); TR.set('plastic', (.05, .05, .06))
        if (i * 7 + c * 3) % 4 < 3: h_ = R(-.03, .05); TR.push(x + R(-.15, .2), 1.40 + h_, 1.203, 0, 0, 0, (1, 1, .1)); TR.sphere(.095, 12, 8, 1.15); TR.push(0, -.17, 0); TR.sphere(.17, 12, 6, .62); TR.pop(); TR.pop()
    TR.set('panel', (.05, .05, .06)); TR.push(0, .06, 0); TR.box(8, .2, 2, .02); TR.pop(); TR.pop()
def koi():
    W = lambda z: .40 * math.sqrt(max(0, sin(min(1, (1.15 - z) / 2.3 * 1.02 + .015) ** .62 * PI))) * (1 - .30 * (1.15 - z) / 2.3)
    pat = lambda x, y, z: (1, .30, .09) if sin(x * 6 + 1.3) * sin(z * 4.3 + .7) + sin(z * 7.1 + y * 5 + 2) * .5 > .12 else (.30, .80, 1); nu, nv = 40, 60
    def body(u, v): z = 1.15 - v * 2.3; a = u * 2 * PI; r = W(z); sc = 1 + (.018 * (sin(v * 92 + (int(u * nu) % 2) * PI) > 0) if .24 < v < .93 else 0); return (sin(a) * r * .74 * sc, cos(a) * r * (1.06 if cos(a) > 0 else .9) * sc - .03 * math.exp(-((v - .2) / .08) ** 2) * (cos(a) > 0), z)
    KO.surf(body, nu, nv, col=lambda u, v, i, j: mul(pat(*body(u, v)), .8 + .35 * ((i + j) % 2)))
    def fin(o, a, bb, n, c, wob=.05, m=10): KO.surf(lambda u, v: tuple(o[e] + a[e] * u + bb[e] * v * (.80 + .20 * abs(sin(u * n * PI * .5))) + (wob * sin(u * 11 + v * 3) * v if e == 0 or (e == 1 and abs(bb[0]) > .3) else 0) for e in range(3)), n * 4, m, col=lambda u, v, i, j: mul(c, (1.25 if i % 4 == 0 else .62) * (1 - .45 * v)))
    fin((0, .02, -.95), (0, .12, -.14), (0, .66, -1.0), 9, (.45, .85, 1)); fin((0, 0, -1.0), (0, -.12, -.10), (0, -.62, -.95), 9, (.45, .85, 1)); fin((0, .37, .40), (0, -.12, -.92), (0, .36, -.26), 13, (1, .5, .25), .04)
    for s in (-1, 1):
        fin((s * .26, -.12, .62), (0, -.03, -.24), (s * .66, -.28, -.44), 8, (.5, .9, 1), .03); fin((s * .16, -.28, -.15), (0, 0, -.22), (s * .34, -.26, -.32), 6, (.5, .9, 1), .03); fin((0, -.26, -.52), (0, .04, -.22), (0, -.26, -.22), 4, (.5, .9, 1), .02); KO.set('plastic', (1, 1, 1)); KO.push(s * .232, .10, .86); KO.sphere(.058, 14, 9); KO.set('plastic', (.1, .2, .3)); KO.push(s * .03, 0, .01); KO.sphere(.034, 10, 7); KO.pop(); KO.pop(); KO.set('plastic', (1, .7, .4)); KO.tube(curve([(s * .12, -.08, 1.08), (s * .2, -.16, 1.18), (s * .26, -.28, 1.15), (s * .27, -.36, 1.05)], 10), lambda t: .013 * (1 - .8 * t), 6)
        KO.set('plastic', (.8, 1, 1)); KO.tube(curve([(s * .21, .24, .62), (s * .275, .08, .55), (s * .23, -.14, .60)], 10), .010, 5)
koi()
def fish():
    W = lambda t: .085 * sin(min(1, t * .98 + .02) ** .62 * PI) ** .8 + .006; n = 12; P = []
    for j in range(15): t = j / 14; z = .20 - t * .36; P += [(sin(q / n * 2 * PI) * W(t) * .52, cos(q / n * 2 * PI) * W(t) * (1.05 if q < 4 or q > 8 else .95), z) for q in range(n)]
    FH.set('plastic', (1, 1, 1), .3, -.25); FH.grid(P, n, 14, (.2, .4), lambda u, v, i, j: mul((1, 1, 1), (.35 if (j % 5 in (2,)) else 1) * (.75 + .35 * abs(cos(u * PI)))), closed=True)
    for o, a, bb in (((0, .0, -.15), (0, .03, -.01), (0, .10, -.13)), ((0, .0, -.15), (0, -.03, -.01), (0, -.10, -.13)), ((0, .075, .06), (0, -.01, -.14), (0, .07, -.05)), ((0, -.07, -.02), (0, .02, -.08), (0, -.05, -.05)), ((.035, -.02, .07), (0, -.01, -.03), (.06, -.03, -.06)), ((-.035, -.02, .07), (0, -.01, -.03), (-.06, -.03, -.06))): FH.surf(lambda u, v: tuple(o[e] + a[e] * u + bb[e] * v * (.8 + .2 * abs(sin(u * 9))) for e in range(3)), 6, 4, col=lambda u, v, i, j: mul((1, 1, 1), (1.1 if i % 2 else .7) * (1 - .3 * v)))
    for s in (-1, 1): FH.set('plastic', (.95, .95, .9), .3, -.3); FH.push(s * .030, .012, .145); FH.sphere(.014, 9, 6); FH.set('plastic', (.01, .01, .01), 0, -.3); FH.push(s * .006, 0, .001); FH.sphere(.0095, 8, 5); FH.pop(); FH.pop()
fish()
OB = {}
for g in (A, G, F, FI, CE, TR, KO, FH): OB[g.name] = g.build(seg=1 if g.name == "Small" else 2); log('built', g.name, len(OB[g.name].data.vertices), 'verts', len(OB[g.name].data.loop_triangles) if OB[g.name].data.calc_loop_triangles() is None else 0, 'tris')
o = OB['Small']; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('lighter', 'DECIMATE'); m.ratio = .62; bpy.ops.object.modifier_apply(modifier=m.name); o.data.calc_loop_triangles(); log('lightened Small to', len(o.data.loop_triangles), 'tris')
OB['Koi'].data.polygons.foreach_set('use_smooth', [True] * len(OB['Koi'].data.polygons))
# the street plane carries its own light map
me = bpy.data.meshes.new('Ground'); nx, nz = 12, 48; me.from_pydata([(-6 + i, 30.8 - j - 17.2 - 30.8 + 0 + 0 + 17.2 * 0 + j * 2 * 0 - 0, 0) for j in range(nz + 1) for i in range(nx + 1)], [], [(j * 13 + i, j * 13 + i + 1, (j + 1) * 13 + i + 1, (j + 1) * 13 + i) for j in range(nz) for i in range(nx)])
for j in range(nz + 1):
    for i in range(nx + 1): me.vertices[j * 13 + i].co = (-6 + i, -17.2 + j, 0)
uv = me.uv_layers.new(name='UVMap'); uv2 = me.uv_layers.new(name='Light')
for l in me.loops: c = me.vertices[l.vertex_index].co; uv.data[l.index].uv = (c.x / 4, c.y / 4); uv2.data[l.index].uv = ((c.x + 6) / 12, (c.y + 17.2) / 48)
o = bpy.data.objects.new('Ground', me); bpy.context.scene.collection.objects.link(o); me.materials.append(bpy.data.materials['concrete']); OB['Ground'] = o
# rendered pictures: quads and cloth strips that show one rectangle of the picture sheet
v, f, uvs, kk = [], [], [], []
def rect(n): x, y, w, h = RECT[n]; e = 1.5; return ((x + e) / 2048, 1 - (y + h - e) / 2048, (x + w - e) / 2048, 1 - (y + e) / 2048)
for n, c, r_, u_, gl, lit, kind in PICS:
    a = rect(n); st = len(v); sd = R(0, 1)
    for i, j in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)): v.append(tuple(G2B @ Vector([c[e] + r_[e] * i + u_[e] * j for e in range(3)])))
    f.append((st, st + 1, st + 2, st + 3)); uvs += [(a[0], a[1]), (a[2], a[1]), (a[2], a[3]), (a[0], a[3])]; kk += [(gl / 8, lit, kind / 8, sd)] * 4
for n, P, nu, nv in NOREN:
    a = rect(n); st = len(v); v += [tuple(G2B @ Vector(p)) for p in P]
    for j in range(nv):
        for i in range(nu): q = st + j * (nu + 1) + i; f.append((q + nu + 1, q + nu + 2, q + 1, q)); uvs += [(a[0] + (a[2] - a[0]) * (i + p) / nu, a[3] - (a[3] - a[1]) * (j + s_) / nv) for p, s_ in ((0, 1), (1, 1), (1, 0), (0, 0))]; kk += [(.10 / 8, .95, 0, .5)] * 4
me = bpy.data.meshes.new('Pics'); me.from_pydata(v, [], f); me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(uvs, np.float32).ravel()); a = me.color_attributes.new('Kind', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.array(kk, np.float32).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(f)); me.materials.append(bpy.data.materials['pics']); o = bpy.data.objects.new('Pics', me); bpy.context.scene.collection.objects.link(o)
json.dump(dict(tanks=TANKS), open(OUT + '/scene.json', 'w')); bpy.ops.wm.save_as_mainfile(filepath=OUT + '/market.blend'); log('saved')
