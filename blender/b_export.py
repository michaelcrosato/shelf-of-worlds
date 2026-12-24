# Joins the baked light to the models, writes the .glb, and packs textures for the page.
import bpy, sys, numpy as np, json, os, gzip, base64
from b_common import *; from PIL import Image
A = os.path.join(HERE, '../worlds/market/assets'); os.makedirs(A, exist_ok=True); GAIN, RANGE, LQ = 1.25, 9.0, 84; sys.path.insert(0, HERE)
def load(n): p = f'{OUT}/{n}_d.npy'; return np.load(p if os.path.exists(p) else f'{OUT}/{n}.npy').astype(np.float32)
enc = lambda a: np.sqrt(np.clip(a * GAIN / RANGE, 0, 1)); img = lambda a: Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + .5).astype(np.uint8))
sizes = {}
def octa(N): # directions as two numbers
    n = N / np.maximum(np.abs(N).sum(1, keepdims=True), 1e-9); a, b = n[:, 0].copy(), n[:, 1].copy(); f = n[:, 2] < 0; a2 = (1 - np.abs(b)) * np.where(a >= 0, 1, -1); b2 = (1 - np.abs(a)) * np.where(b >= 0, 1, -1); return np.round(np.stack([np.where(f, a2, a), np.where(f, b2, b)], 1) * 127).astype(np.int8)
def walk_tris(idx, nv): # triangles in an order where each one touches the last: kinder to the graphics chip and packs smaller
    T_ = idx.reshape(-1, 3).tolist(); nb = [[] for _ in range(nv)]
    for i, t in enumerate(T_):
        for v in t: nb[v].append(i)
    done = bytearray(len(T_)); out = []; stack = []
    for s0 in range(len(T_)):
        if done[s0]: continue
        stack.append(s0)
        while stack:
            i = stack.pop()
            if done[i]: continue
            done[i] = 1; t = T_[i]; out.append(t); c = [j for v in t for j in nb[v] if not done[j]]
            if c: n2 = {}; [n2.__setitem__(j, n2.get(j, 0) + 1) for j in c]; stack.extend(sorted(n2, key=n2.get))
    return np.array(out, np.int32).ravel()
def save(im, n, q=88, **k): p = f'{A}/{n}'; im.save(p, quality=q, method=6, **k); sizes[n] = os.path.getsize(p)
if 'light' in sys.argv or len(sys.argv) < 2:
    for n in ('ground', 'big', 'facade'): save(img(enc(load('lm_' + n))), f'lm_{n}.webp', 90); save(img(enc(load('lmf_' + n))), f'lmf_{n}.webp', 86)
if 'tiles' in sys.argv or len(sys.argv) < 2:
    from b_kit import LAYERS
    al, nr = [], []
    for n in LAYERS: d = np.load(f'{OUT}/tile_{n}.npz'); al.append(d['alb']); nr.append(d['nrm'])
    def sheet(k, a): return np.vstack([np.hstack([a[r * 4 + c][..., k] for c in range(4)]) for r in (2, 1, 0)])
    rgb = [0, 1, 2]; save(img(sheet(rgb, al)), 'tiles_c.webp', 88); save(img(np.dstack([sheet(0, nr), sheet(1, nr), sheet(2, nr)])), 'tiles_n.webp', 90); save(img(np.dstack([sheet(3, al), sheet(3, nr), sheet(3, al) * 0])), 'tiles_h.webp', 80)
    d = np.load(f'{OUT}/tile_ground.npz'); save(img(d['alb'][..., :3]), 'ground_c.webp', 88); save(img(d['nrm'][..., :3]), 'ground_n.webp', 90); save(img(np.dstack([d['alb'][..., 3] * .86] * 3)), 'ground_h.webp', 88)
if 'pics' in sys.argv or len(sys.argv) < 2:
    o = np.zeros((2048, 2048, 3), np.float32)
    for n, (x, y, w, h) in RECT.items(): f = f'{OUT}/pic_{n}.npy'; o[y:y + h, x:x + w] = np.load(f)[::-1] if os.path.exists(f) else .3
    save(Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8)), 'pics.webp', 88); f = f'{OUT}/pic_skyline.npy'; os.path.exists(f) and save(img(np.load(f).astype(np.float32)), 'skyline.webp', 84)
if 'mesh' in sys.argv or len(sys.argv) < 2:
    bpy.ops.wm.open_mainfile(filepath=OUT + '/market.blend'); O = bpy.data.objects; me = O['Small'].data
    for at in ('Lit', 'LitF'):
        p = f'{OUT}/{at}.npy'
        if os.path.exists(p) and len(np.load(p)) == len(me.loops): q = np.load(p).astype(np.float32)
        else: q = np.full((len(me.loops), 3), .25, np.float32); print('no', at)
        # corners that share a point and a direction share their light, which also removes the last of the noise
        vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); nm = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', nm); nm = nm.reshape(-1, 3); key = vi.astype(np.int64) * 1000 + ((nm[:, 0] * 1.5).round() + 3).astype(np.int64) * 100 + ((nm[:, 1] * 1.5).round() + 3).astype(np.int64) * 10 + ((nm[:, 2] * 1.5).round() + 3).astype(np.int64); _, inv = np.unique(key, return_inverse=True); n = np.bincount(inv); q = np.stack([np.bincount(inv, np.minimum(q[:, c], 12.)) / n for c in range(3)], 1)[inv]
        a = me.color_attributes.get(at) or me.color_attributes.new(at, 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.hstack([enc(q), np.ones((len(q), 1))]).astype(np.float32).ravel())
    # own compact writer: every mesh of the .blend, corner by corner, merged where all values agree
    out = {}; blob = bytearray()
    # each component is stored on its own, as steps from one corner to the next where that packs smaller, low bytes before high bytes
    def pack(arr, plain=False):
        o = len(blob); fl = []
        for k in range(arr.shape[1]):
            c = np.ascontiguousarray(arr[:, k]); by = c.dtype.itemsize; u = c.view(f'u{by}').astype(np.int64); bits = by * 8; d = np.diff(u, prepend=0); d = (d + (1 << bits - 1)) % (1 << bits) - (1 << bits - 1); z = np.where(d < 0, -2 * d - 1, 2 * d); sp = lambda q: b''.join(((q >> 8 * e) & 255).astype(np.uint8).tobytes() for e in range(by)); A_, B_ = sp(u), sp(z); g = not plain and len(gzip.compress(B_, 5)) < len(gzip.compress(A_, 5)); fl.append(int(g)); blob.extend(B_ if g else A_)
        return [o, len(arr), arr.shape[1], arr.dtype.name, fl]
    for name in ('Big', 'Small', 'Facade', 'Ground', 'Pics', 'Final', 'Cell', 'Train', 'Koi', 'Fish'):
        me = O[name].data; me.calc_loop_triangles(); nl = len(me.loops); g = lambda d, k, n, t=np.float32: (lambda a: (d.foreach_get(k, a), a)[1])(np.empty(n, t)); vi = g(me.loops, 'vertex_index', nl, np.int32); co = g(me.vertices, 'co', len(me.vertices) * 3).reshape(-1, 3)[vi]; nm = g(me.corner_normals, 'vector', nl * 3).reshape(-1, 3); P = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1); N = np.stack([nm[:, 0], nm[:, 2], -nm[:, 1]], 1); lo, hi = P.min(0), P.max(0); sc = np.maximum(hi - lo, 1e-6); col = [np.round((P - lo) / sc * 32767).astype(np.uint16), octa(N)]; lay = ['pos', 'nrm']
        uv = g(me.uv_layers['UVMap'].data, 'uv', nl * 2).reshape(-1, 2)
        if name != 'Pics': pi = np.zeros(nl, np.int32); ls = g(me.polygons, 'loop_start', len(me.polygons), np.int32); lt = g(me.polygons, 'loop_total', len(me.polygons), np.int32); fl = np.repeat(np.arange(len(ls)), lt); base = np.floor(np.minimum.reduceat(uv, ls, axis=0))[fl]; uv = uv - base
        us = float(max(1., np.ceil(np.abs(uv).max()))); col.append(np.round(np.clip(uv / us, -1, 1) * 8191).astype(np.int16)); lay.append('uv')
        ca = me.color_attributes
        if 'Col' in ca: c = g(ca['Col'].data, 'color', nl * 4).reshape(-1, 4)[:, :3]; f = g(ca['Fx'].data, 'color', nl * 4).reshape(-1, 4); mi = g(me.polygons, 'material_index', len(me.polygons), np.int32)[fl]; col.append(np.round(np.sqrt(np.clip(c / 1.5, 0, 1)) * 255).astype(np.uint8)); col.append(np.stack([mi, np.round(np.sqrt(np.clip(f[:, 0], 0, 1)) * 255), np.round(np.clip(f[:, 1], 0, 1) * 255), np.round(np.clip(f[:, 2], 0, 1) * 255)], 1).astype(np.uint8)); lay += ['col', 'fx']
        if 'Kind' in ca: f = g(ca['Kind'].data, 'color', nl * 4).reshape(-1, 4); col.append(np.round(np.clip(f, 0, 1) * 255).astype(np.uint8)); lay.append('kind')
        if 'Light' in me.uv_layers: col.append(np.round(np.clip(g(me.uv_layers['Light'].data, 'uv', nl * 2).reshape(-1, 2), 0, 1) * 65535).astype(np.uint16)); lay.append('uv1')
        if name == 'Small': [(col.append(np.round(np.clip(g(ca[a].data, 'color', nl * 4).reshape(-1, 4)[:, :3], 0, 1) * LQ).astype(np.uint8)), lay.append(b)) for a, b in (('Lit', 'lit'), ('LitF', 'litf'))]
        raw = np.hstack([c.reshape(nl, -1).view(np.uint8).reshape(nl, -1) for c in col]); q = raw.copy(); q = np.ascontiguousarray(q); vw = q.view([('', q.dtype)] * q.shape[1]).ravel(); _, first, inv = np.unique(vw, return_index=True, return_inverse=True); tri = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', tri); idx = inv[tri]; idx = walk_tris(idx, len(first)); order = np.full(len(first), -1, np.int64); u, fi = np.unique(idx, return_index=True); order[u[np.argsort(fi)]] = np.arange(len(u)); idx = order[idx]; sel = first[u[np.argsort(fi)]]
        m = dict(n=len(sel), lo=lo.tolist(), sc=sc.tolist(), us=us)
        for c, l in zip(col, lay): m[l] = pack(c[sel])
        hw = np.maximum.accumulate(np.concatenate([[-1], idx[:-1]])) + 1; m['idx'] = pack((hw - idx).astype(np.uint32)[:, None], True); out[name] = m; print(name, 'verts', len(sel), 'tris', len(idx) // 3, flush=True)
    sj = json.load(open(OUT + '/scene.json')); gz = gzip.compress(bytes(blob), 9); bx, by, bw, bh = RECT['bigscreen']; json.dump(dict(range=RANGE, gain=GAIN, lq=LQ, rects=dict(bigscreen=[bx / 2048, 1 - (by + bh) / 2048, bw / 2048, bh / 2048]), meshes=out, tanks=sj['tanks'], gz=base64.b64encode(gz).decode()), open(f'{A}/market.json', 'w')); sizes['market.json'] = os.path.getsize(f'{A}/market.json'); print('raw', len(blob), 'gz', len(gz))
    if 'glb' in sys.argv: 
        bpy.ops.export_scene.gltf(filepath=OUT + '/night-market.glb', export_yup=True, export_apply=True, export_vertex_color='ACTIVE'); print('glb', os.path.getsize(OUT + '/night-market.glb'))
print(json.dumps(sizes))
