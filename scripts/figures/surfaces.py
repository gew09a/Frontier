"""Photographed surfaces, CC0 only: ambientCG (docs.ambientcg.com/license: CC0 1.0) and Poly Haven (polyhaven.com/license: CC0). Runs where the
internet is open; leaves 512 pixel pictures and a list with every source. surfaces.py <folder>"""
import io, json, os, sys, urllib.request, zipfile
from PIL import Image
O = sys.argv[1]; os.makedirs(O, exist_ok=True); log = []; UA = {'User-Agent': 'texture-fetch/1.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
def keep(name, kind, data, size=512):
    im = Image.open(io.BytesIO(data)); im = im.convert('L' if kind in ('rough', 'height', 'metal') else 'RGB'); im.resize((size, size), Image.LANCZOS).save(f'{O}/{name}_{kind}.jpg', quality=90)
def ambient(q, n):
    try: a = json.loads(get(f'https://ambientcg.com/api/v2/full_json?type=Material&q={q}&limit={n}&sort=popular'))['foundAssets']
    except Exception as e: print('ambientcg', q, e); return
    for x in a:
        i = x['assetId']
        try:
            z = zipfile.ZipFile(io.BytesIO(get(f'https://ambientcg.com/get?file={i}_1K-JPG.zip')))
            for f in z.namelist():
                for s, k in (('_Color.', 'color'), ('_NormalGL.', 'normal'), ('_Roughness.', 'rough'), ('_Displacement.', 'height')):
                    if s in f: keep(i, k, z.read(f))
            log.append(f'{i}: https://ambientcg.com/a/{i} CC0'); print(i, flush=True)
        except Exception as e: print(i, e)
def haven(words, n):
    try: a = json.loads(get('https://api.polyhaven.com/assets?t=textures'))
    except Exception as e: print('polyhaven', e); return
    for w in words:
        hit = [s for s, x in a.items() if w in s or w in x.get('categories', []) or w in x.get('tags', [])]; hit.sort(key=lambda s: -a[s].get('download_count', 0))
        print(w, hit[:30], flush=True)
        for s in hit[:n]:
            if any(s in l for l in log): continue
            try:
                f = json.loads(get(f'https://api.polyhaven.com/files/{s}'))
                for k, m in (('Diffuse', 'color'), ('nor_gl', 'normal'), ('Rough', 'rough'), ('Displacement', 'height')):
                    if k in f: keep(s, m, get(f[k]['1k']['jpg']['url']))
                log.append(f'{s}: https://polyhaven.com/a/{s} CC0'); print(s, flush=True)
            except Exception as e: print(s, e)
for q, n in (('chainmail', 4), ('leather', 7), ('fabric', 9), ('metal', 7), ('rust', 3), ('steel', 3)): ambient(q, n)
haven(['leather', 'linen', 'wool', 'cotton', 'burlap', 'fabric'], 5)
open(f'{O}/SOURCES.txt', 'w').write('\n'.join(log) + '\n')
names = sorted({f.rsplit('_', 1)[0] for f in os.listdir(O) if f.endswith('_color.jpg')}); C = 8; s = 200; im = Image.new('RGB', (C * s, ((len(names) + C - 1) // C) * (s + 14)))
from PIL import ImageDraw
d = ImageDraw.Draw(im)
for i, n in enumerate(names): x, y = i % C * s, i // C * (s + 14); im.paste(Image.open(f'{O}/{n}_color.jpg').resize((s, s)), (x, y)); d.text((x + 2, y + s + 1), n, fill='white')
im.save(f'{O}/_all.jpg', quality=85)

# Skins, brows, lashes, eyes and hair of MakeHuman's own asset pack: every file in it says CC0 itself.
def pack():
    for u in ('https://files2.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip', 'http://files2.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip', 'https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip'):
        try: data = get(u); break
        except Exception as e: print(u, e, flush=True); data = None
    if data is None: return
    z = zipfile.ZipFile(io.BytesIO(data)); names = z.namelist(); print(len(data), len(names)); open(f'{O}/pack.txt', 'w').write('\n'.join(f'{z.getinfo(n).file_size} {n}' for n in names)); os.makedirs(f'{O}/pack', exist_ok=True)
    for n in names:
        low = n.lower(); b = '_'.join(n.split('/')[-2:]).replace(' ', '_')
        if low.endswith(('license.txt', 'readme.txt', 'packs.json', '.json')) and z.getinfo(n).file_size < 200000: open(f'{O}/pack/{b}', 'wb').write(z.read(n)); continue
        if '/skins/' in '/' + low and low.endswith(('.png', '.jpg', '.jpeg')) and 'diffuse' in low or ('/skins/' in '/' + low and low.endswith(('.png', '.jpg')) and z.getinfo(n).file_size > 1e6):
            im = Image.open(io.BytesIO(z.read(n))).convert('RGB'); im.resize((2048, 2048), Image.LANCZOS).save(f'{O}/pack/skin_{b.rsplit(".", 1)[0]}.jpg', quality=88)
        elif any(k in '/' + low for k in ('/hair/', '/eyebrows/', '/eyelashes/', '/eyes/')):
            if low.endswith(('.obj', '.mhclo', '.mhmat')): open(f'{O}/pack/{b}', 'wb').write(z.read(n))
            elif low.endswith('.png'): im = Image.open(io.BytesIO(z.read(n))); im.thumbnail((1024, 1024), Image.LANCZOS); im.save(f'{O}/pack/{b}', optimize=True)
    print('pack', sum(os.path.getsize(f'{O}/pack/{f}') for f in os.listdir(f'{O}/pack')))
pack()
