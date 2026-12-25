"""Writes the views of figures: make.py <out.views> <figure> [<figure> ...]   today's own by their unit names"""
import sys
o, who = sys.argv[1], sys.argv[2:]; L = []
for w in who:
    new = w[1] == '_' if len(w) > 1 else False; n = w.replace('+-head', '_bare').replace('sober:', 'D_'); s = '&sober=1&bodies=0.35,0.1,0.35,0.72' if w.startswith('sober:') else ''; u = w.replace('sober:', ''); ppl = f'&people={u}' if new else s; h = f'fig:{u}' if new else u.replace('+', '%2B')
    v = f'mode=vale{ppl}&at=town&hero={h}'
    L += [f'{n}-front 640x960 {v}&turn=205&d=3.35&h=1.12&pitch=-1&fov=40', f'{n}-back 640x960 {v}&turn=-25&d=3.35&h=1.12&pitch=-1&fov=40', f'{n}-face 640x640 {v}&turn=207&d=1.05&h=1.80&pitch=-1&fov=30', f'{n}-9m 1100x620 {v}&orbit=1&back=9&fov=50', f'{n}-9mrun 1100x620 {v}&orbit=1&back=9&fov=50&act=run']
    if new: L += [f'{n}-dusk 1100x620 {v}&orbit=1&back=5&fov=50&t=0.845', f'{n}-hall 1100x620 mode=hall{ppl}&at=nave&hero={h}']
    L += [f'{n}-poses 1500x700 {ppl[1:] + "&" if ppl else ""}mode=cells&mute=1&cols=4&sky=%239fa8a0&floor=%238b8a66&cells={h}~idle~0.3~35~4~1.2~ ~0.5;{h}~run~0.1~60;{h}~attack~0.12~30;{h}~attack~0.24~30']
open(o, 'w').write('\n'.join(L) + '\n')
