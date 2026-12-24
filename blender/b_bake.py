# Lights the market with Cycles: soft shadows and several bounces, stored in light maps and corner colours.
import bpy, sys, math, time, numpy as np, json
from mathutils import Vector
from b_common import *
sys.argv = sys.argv; SAMP = int(sys.argv[1]) if len(sys.argv) > 1 else 64; RES = int(sys.argv[2]) if len(sys.argv) > 2 else 2048; ONLY = sys.argv[3].split(',') if len(sys.argv) > 3 else None; T0 = time.time()
def log(*a): print(f'[{time.time() - T0:.0f}s]', *a, flush=True)
bpy.ops.wm.open_mainfile(filepath=OUT + '/market.blend'); sc = bpy.context.scene; O = bpy.data.objects
def only(*names):
    bpy.ops.object.select_all(action='DESELECT')
    for n in names: O[n].select_set(True)
    bpy.context.view_layer.objects.active = O[names[0]]
if 'Light' not in O['Big'].data.uv_layers:
    for n in ('Big', 'Facade'):
        only(n); me = O[n].data; me.uv_layers.new(name='Light'); me.uv_layers.active = me.uv_layers['Light']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0., area_weight=0.); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0011, rotate=True); bpy.ops.object.mode_set(mode='OBJECT'); log('unwrapped', n)
    bpy.ops.wm.save_as_mainfile(filepath=OUT + '/market.blend')
G2 = lambda p: Vector((p[0], -p[2], p[1])); K = 1.0
for i, l in enumerate(L['lights']):
    if l['n']: d = bpy.data.lights.new(f"{l['t']}_{i}", 'AREA'); d.shape = 'DISK'; d.size = max(.1, l['r'] * 1.5); d.energy = l['i'] * math.pi * math.pi * K
    else: d = bpy.data.lights.new(f"{l['t']}_{i}", 'POINT'); d.shadow_soft_size = max(.03, l['r'] * .6); d.energy = l['i'] * 4 * math.pi * math.pi * K
    d.color = l['c']; o = bpy.data.objects.new(d.name, d); o.location = G2(l['p']); sc.collection.objects.link(o)
    if l['n']: o.rotation_euler = G2(l['n']).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = SAMP; c.use_denoising = True; c.max_bounces = 5; c.diffuse_bounces = 5; c.sample_clamp_indirect = 4; c.use_adaptive_sampling = False; c.caustics_reflective = c.caustics_refractive = False; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.004, .0075, .013, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.
m = bpy.data.materials.new('bake'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); df = t.nodes.new('ShaderNodeBsdfDiffuse'); at = t.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Col'; mx = t.nodes.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'; mx.inputs['Scale'].default_value = .52; t.links.new(at.outputs[0], mx.inputs[0]); t.links.new(mx.outputs[0], df.inputs[0]); im = t.nodes.new('ShaderNodeTexImage'); uvn = t.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'Light'; t.links.new(uvn.outputs[0], im.inputs[0]); t.nodes.active = im
fx = t.nodes.new('ShaderNodeVertexColor'); fx.layer_name = 'Fx'; sp = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(fx.outputs[0], sp.inputs[0]); gt = t.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .055; t.links.new(sp.outputs[0], gt.inputs[0]); tr = t.nodes.new('ShaderNodeBsdfTransparent'); mi = t.nodes.new('ShaderNodeMixShader'); t.links.new(gt.outputs[0], mi.inputs[0]); t.links.new(df.outputs[0], mi.inputs[1]); t.links.new(tr.outputs[0], mi.inputs[2]); t.links.new(mi.outputs[0], out.inputs[0]); c.transparent_max_bounces = 24
gm = m.copy(); gm.node_tree.nodes[[n.name for n in gm.node_tree.nodes if n.type == 'BSDF_DIFFUSE'][0]].inputs[0].default_value = (.12, .12, .13, 1); [gm.node_tree.links.remove(k) for k in list(gm.node_tree.links) if k.to_node.type == 'BSDF_DIFFUSE']; [gm.node_tree.links.new(n.outputs[0], [q for q in gm.node_tree.nodes if q.type == 'OUTPUT_MATERIAL'][0].inputs[0]) for n in gm.node_tree.nodes if n.type == 'BSDF_DIFFUSE']; gim = [n for n in gm.node_tree.nodes if n.type == 'TEX_IMAGE'][0]; gm.node_tree.nodes.active = gim
for n in ('Big', 'Facade', 'Small'):
    for i in range(len(O[n].data.materials)): O[n].data.materials[i] = m
O['Ground'].data.materials[0] = gm
for n in ('Final', 'Cell', 'Train', 'Koi', 'Fish', 'Pics'): O[n].hide_render = True
def tags(t):
    for o in O:
        if o.type == 'LIGHT': o.hide_render = not o.name.startswith(t)
b = sc.render.bake; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False; b.margin = 6; b.margin_type = 'EXTEND'; b.use_clear = True
def lightmap(n, w, h, tag, name):
    if ONLY and name not in ONLY: return
    tags(tag); img = bpy.data.images.new(name, w, h, float_buffer=True); img.colorspace_settings.name = 'Non-Color'; (gim if n == 'Ground' else im).image = img; only(n); me = O[n].data; me.uv_layers.active = me.uv_layers['Light']; b.target = 'IMAGE_TEXTURES'; bpy.ops.object.bake(type='DIFFUSE'); a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3]; np.save(f'{OUT}/{name}.npy', a.astype(np.float16)); log(name, 'mean', a.mean(), 'max', a.max())
def corners(tag, attr):
    if ONLY and attr not in ONLY: return
    tags(tag); me = O['Small'].data; a = me.color_attributes.get(attr) or me.color_attributes.new(attr, 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = a; only('Small'); b.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='DIFFUSE'); q = np.empty(len(a.data) * 4, np.float32); a.data.foreach_get('color', q); q = q.reshape(-1, 4)[:, :3]; np.save(f'{OUT}/{attr}.npy', q.astype(np.float16)); log(attr, 'mean', q.mean(), 'max', q.max())
lightmap('Ground', RES // 4, RES, 'base', 'lm_ground'); lightmap('Big', RES, RES, 'base', 'lm_big'); lightmap('Facade', RES, RES, 'base', 'lm_facade')
lightmap('Ground', RES // 8, RES // 2, 'finale', 'lmf_ground'); lightmap('Big', RES // 2, RES // 2, 'finale', 'lmf_big'); lightmap('Facade', RES // 2, RES // 2, 'finale', 'lmf_facade'); corners('base', 'Lit'); corners('finale', 'LitF')
