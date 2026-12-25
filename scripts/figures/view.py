"""Quick looks at a mesh with Cycles on the processor: for the maker's eye only, never for the sheets."""
import bpy, math
import numpy as np
from mathutils import Vector

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def put(name, v, f, col=None, smooth=True, normals=None, rough=0.7, metal=0.0):
    """v in metres, y up; goes into Blender as z up"""
    me = bpy.data.meshes.new(name); v = np.asarray(v, float)
    me.from_pydata(np.c_[v[:, 0], -v[:, 2], v[:, 1]].tolist(), [], [list(map(int, x)) for x in f]); me.update()
    if smooth: me.shade_smooth()
    if normals is not None:
        n = np.asarray(normals); me.normals_split_custom_set_from_vertices(np.c_[n[:, 0], -n[:, 2], n[:, 1]].tolist())
    mat = bpy.data.materials.new(name); mat.use_nodes = True; bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); bsdf.inputs['Roughness'].default_value = rough; bsdf.inputs['Metallic'].default_value = metal
    if col is not None:
        col = np.asarray(col, float)
        if col.ndim == 1: bsdf.inputs['Base Color'].default_value = (*col[:3], 1)
        else:
            a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col[:, :3], np.ones(len(col))].astype('f').ravel())
            n = mat.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'Col'; mat.node_tree.links.new(n.outputs['Color'], bsdf.inputs['Base Color'])
    me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def shot(path, at=(0, .95, 0), size=2.1, yaw=0, pitch=5, w=420, h=840, samples=12, fov=20):
    sc = bpy.context.scene
    if 'cam' not in bpy.data.objects:
        c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(c); sc.camera = c
        for nm, d, e, col in (('key', (-.62, -.5, .72), 3.4, (1, .92, .8)), ('fill', (.8, -.5, .3), .7, (.75, .85, 1))):
            l = bpy.data.lights.new(nm, 'SUN'); l.energy = e; l.color = col; l.angle = .05; o = bpy.data.objects.new(nm, l); bpy.context.collection.objects.link(o); o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler()
        wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.42, .47, .52, 1); bg.inputs[1].default_value = .8
        sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 3; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.view_settings.view_transform = 'Standard'
    c = sc.camera; c.data.angle = math.radians(fov); c.data.sensor_fit = 'VERTICAL'
    d = size / 2 / math.tan(math.radians(fov) / 2); y, p = math.radians(yaw), math.radians(pitch); t = Vector((at[0], -at[2], at[1]))
    c.location = t + Vector((math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p))) * d; c.rotation_euler = (c.location - t).to_track_quat('Z', 'Y').to_euler()
    bpy.context.view_layer.update(); sc.cycles.samples = samples; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.filepath = path; bpy.ops.render.render(write_still=True)

def sheet(out, shots, cols=None):
    from PIL import Image
    ims = []
    for i, s in enumerate(shots):
        p = f'/tmp/w-logs/figures/out/_s{i}.png'; shot(p, **s); ims.append(Image.open(p).convert('RGB'))
    cols = cols or len(ims); w, h = ims[0].size; r = (len(ims) + cols - 1) // cols; im = Image.new('RGB', (w * cols, h * r))
    for i, x in enumerate(ims): im.paste(x, ((i % cols) * w, (i // cols) * h))
    im.save(out, quality=88)
