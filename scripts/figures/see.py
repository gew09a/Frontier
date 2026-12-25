"""Looks at baked figures with Cycles, for the maker's eye: see.py out.jpg name[,view...] ...   views: full back face hand side"""
import sys, os, json, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, view
from people import OUT
def load(name):
    b = open(f'{OUT}/{name}.bin', 'rb').read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); o = 4 + n; r = []
    for k, t in ((4, '<u2'), (4, 'i1'), (4, 'u1'), (4, 'u1'), (2, '<u2'), (4, 'u1'), (4, 'u1')): c = h['n'] * k; a = np.frombuffer(b, t, c, o).reshape(-1, k); o += a.nbytes; r.append(a.astype(float))
    r[0] = r[0][:, :3] / 65535 * h['size'] + h['lo']; r[1] = r[1][:, :3] / 127; r[2] = (r[2][:, :3] / 255) ** 2; r[3][:, 1:] /= 255; r[4] = np.where(r[4] == 65535, -1, r[4] / 65534); r[5] /= 255
    r.append(np.frombuffer(b, '<u4' if h['n'] > 65535 else '<u2', h['t'] * 3, o).reshape(-1, 3)); return h, r
def show(name, at=(0, 0, 0), pose=None):
    h, (pos, nor, col, mat, uv, wei, idx, tri) = load(name); at_, F = np.array(h['at']), np.array(h['F']).reshape(-1, 3, 3)
    v = np.c_[pos[:, 0], -pos[:, 2], pos[:, 1]] + [at[0], -at[2], at[1]]; me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], tri.tolist()); me.update(); me.shade_smooth(); me.normals_split_custom_set_from_vertices(np.c_[nor[:, 0], -nor[:, 2], nor[:, 1]].tolist())
    def attr(n, a): x = me.color_attributes.new(n, 'FLOAT_COLOR', 'POINT'); x.data.foreach_set('color', np.c_[a, np.ones((len(a), 4 - a.shape[1]))].astype('f').ravel())
    on = (uv[:, 0] >= 0) & (mat[:, 0] < .5); attr('Col', col); attr('Mat', np.c_[1 - mat[:, 1], mat[:, 2], mat[:, 3]]); attr('On', np.repeat(on[:, None] * 1., 3, 1)); L = me.uv_layers.new(name='uv'); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li); L.data.foreach_set('uv', uv[li].astype('f').ravel())
    m = bpy.data.materials.new(name); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    def vc(n): q = N.new('ShaderNodeVertexColor'); q.layer_name = n; return q
    c, mt, onn = vc('Col'), vc('Mat'), vc('On'); im = N.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(f'{OUT}/{name}.png'); u = N.new('ShaderNodeUVMap'); u.uv_map = 'uv'; K.new(u.outputs[0], im.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; sel = N.new('ShaderNodeMix'); sel.data_type = 'RGBA'; K.new(onn.outputs[0], sel.inputs[0]); sel.inputs[6].default_value = (1, 1, 1, 1); K.new(im.outputs[0], sel.inputs[7]); K.new(c.outputs[0], mx.inputs[6]); K.new(sel.outputs[2], mx.inputs[7]); K.new(mx.outputs[2], b.inputs['Base Color'])
    sp = N.new('ShaderNodeSeparateColor'); K.new(mt.outputs[0], sp.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .25; mr.inputs[4].default_value = 1.; K.new(sp.outputs[0], mr.inputs[0]); K.new(mr.outputs[0], b.inputs['Roughness']); K.new(sp.outputs[1], b.inputs['Metallic']); me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return h
VIEW = dict(full=dict(y=.52, size=1.12, yaw=25), front=dict(y=.52, size=1.12, yaw=0), back=dict(y=.52, size=1.12, yaw=200), side=dict(y=.52, size=1.12, yaw=95), face=dict(y=.925, size=.20, yaw=25), face0=dict(y=.925, size=.20, yaw=0), head=dict(y=.90, size=.30, yaw=40), headb=dict(y=.90, size=.30, yaw=215), bust=dict(y=.80, size=.46, yaw=20), hand=dict(y=.60, size=.25, yaw=-30, x=-.33), hand2=dict(y=.60, size=.25, yaw=60, x=.33), feet=dict(y=.10, size=.35, yaw=35), waist=dict(y=.55, size=.5, yaw=20))
if __name__ == '__main__':
    out, specs = sys.argv[1], sys.argv[2:]; w = int(os.environ.get('W', 400)); hh = int(os.environ.get('H', 620)); view.clear(); S = []
    for i, s in enumerate(specs):
        n, *vs = s.split(','); h = show(n, (i * 3., 0, 0))
        for q in vs or ['full']: V = VIEW[q]; S.append(dict(at=(i * 3. + V.get('x', 0) * h['tall'], V['y'] * h['tall'], 0 if V['y'] < .6 else .02), size=V['size'] * h['tall'], yaw=V['yaw'], w=w, h=hh, samples=int(os.environ.get('N', 12))))
    view.shot("/tmp/w-logs/figures/out/_warm.png", **{**S[0], "samples": 1, "w": 16, "h": 16}); view.sheet(out, S, int(os.environ.get('COLS', 0)) or None)
