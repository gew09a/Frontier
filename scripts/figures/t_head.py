import sys; sys.path.insert(0, '/tmp/w/figures/scripts/figures')
from armour import *; from human import *; import head, view, face
from head import *
which = sys.argv[1:] or ['m', 'w']; view.clear(); S = []; o = view.bpy
for k, w in enumerate(which):
    P = Person(tall=1.9, heads=6.5, muscle=.9, ideal=.8, age=.55, curl=.3) if w == 'm' else Person(sex=0, tall=1.76, heads=6.5, muscle=.6, weight=.45, ideal=.8, age=.5, curl=.3); T = Tailor(P); H = Head(T, MAN if w == 'm' else WOMAN); sk = '#dba188'
    H.paint(f'/tmp/w-logs/figures/out/h_{w}.png', skin=sk); ps = [H.skin()] + H.eyes(iris='#4f86a8' if w == 'm' else '#6f8f4a', skin=sk) + (H.brows('#5a3422') if w == 'm' else H.brows('#6b3f28', thick=.62, mean=-.15, lift=.004)) + H.ears(sk)
    put_on(T, H); n0 = len(T.pieces); (hair_man(T, H, '#6b3b22'), beard_man(T, H, '#74412a')) if w == 'm' else hair_woman(T, H, '#7a4a2c'); ps += T.pieces[n0:]
    u_, t_ = face.polar(P.v, H.world(H.c)); keep = [f for f in P.faces if t_[f].min() < H.t[0] + .035 and P.v[f][:, 1].max() > 1.2]; dx = np.array([k * 1.2, 0, 0]); view.put(f'b{k}', P.v + dx, keep, lin(rgb(sk)), rough=.8)
    for i, p in enumerate(ps):
        x = view.put(f'p{k}_{i}', p.v + dx, p.f, lin(p.c), normals=getattr(p, 'n', None), rough=.75)
        if p.name == 'face':
            me = x.data; L = me.uv_layers.new(name='uv'); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li); L.data.foreach_set('uv', p.uv[li].astype('f').ravel()); m = me.materials[0]; N = m.node_tree.nodes; im = N.new('ShaderNodeTexImage'); im.image = view.bpy.data.images.load(f'/tmp/w-logs/figures/out/h_{w}.png'); m.node_tree.links.new(im.outputs[0], next(n for n in N if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    y = H.base[1] + .47 * H.H; S += [dict(at=(k * 1.2, y, .02), size=.36, yaw=a, pitch=2, w=330, h=370, samples=6) for a in (0, 38, 90)]
view.shot('/tmp/w-logs/figures/out/_warm.png', **{**S[0], 'samples': 1}); view.sheet('/tmp/w-logs/figures/out/head.jpg', S, 3)
