"""Writes the views of figures: make.py <out.views> <figure> [<figure> ...]   a figure of ours has _ as its second letter; today's own go by their unit names"""
import sys
o, who = sys.argv[1], sys.argv[2:]; L = []
for w in who:
    new = len(w) > 1 and w[1] == '_'; n = w.replace('+-head', '_bare'); h = f'fig:{w}' if new else w.replace('+', '%2B'); ppl = f'&people={w}' if new else ''; v = f'mode=vale{ppl}&at=town&hero={h}'
    L += [f'{n}-{k} 520x900 {v}&turn={a}&d=3.3&h=1.08&pitch=-1&fov=40' for k, a in (('front', 183), ('side', 222), ('back', -8))] + [f'{n}-face 640x640 {v}&turn={a}&d=1.15&h={hh}&pitch=-1&fov=30' for a, hh in ((205, 1.72 if n.endswith('woman') else 1.82),)]
    L += [f'{n}-9m 1100x620 {v}&orbit=1&back=9&fov=50', f'{n}-9mrun 1100x620 {v}&orbit=1&back=9&fov=50&act=run']
    # what counts: how he moves with the clips there are
    c = [f'{h}~walk~{t}~62~4~1.22~ ~0.5' for t in (0, .25)] + [f'{h}~run~{t}~62' for t in (.0, .1, .2)] + [f'{h}~attack~{t}~35' for t in (.06, .15, .28)]
    L += [f'{n}-moves 2000x620 {ppl[1:] + "&" if ppl else ""}mode=cells&mute=1&cols=8&sky=%23a4aca6&floor=%238f8d70&cells={";".join(c)}']
open(o, 'w').write('\n'.join(L) + '\n')
