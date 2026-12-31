#!/usr/bin/env python3
"""The pictures of `npm run art`, one job per line on standard input, as JSON:
  {"base": path, "size": n, "outBase": path, "outMaps": path, "normal": path?, "mask": path?, "glow": path?, "cut": bool?, "areas": bool?}
Colours go out as WebP, a power of two wide. Slopes and masks go out as six grey pictures in one, half as wide each: along u, along v and metal
above, red, green and blue (cloth, second cloth and leather, or light of its own) below. Grey, because a packer that saves on colour smears one into the other.
`cut`: the colours have holes in them, as leaves have, and keep them.
`areas`: every corner knows its colour by itself; the mask only says, in red, where there is one.
Needs Pillow.
"""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageChops

def grey(path, size, bands, usual):
    if not path: return [Image.new('L', (size, size), u) for u in usual]
    im = Image.open(path); have = im.split(); im.close()
    return [(have[i] if i < len(have) else Image.new('L', have[0].size, usual[k])).resize((size, size), Image.LANCZOS if have[0].size[0] > size else Image.BICUBIC) for k, i in enumerate(bands)]

def make(line):
    j = json.loads(line); n = j['size']; half = n // 2
    base = Image.open(j['base']).convert('RGBA' if j.get('cut') else 'RGB')
    if base.size != (n, n): base = base.resize((n, n), Image.LANCZOS)
    base.save(j['outBase'], 'WEBP', quality=j.get('quality', 86), method=6)
    if j.get('outMaps'):
        u, v = grey(j.get('normal'), half, [0, 1], [128, 128]); r, g, b, a = grey(j.get('glow') or j.get('mask'), half, [0, 1, 2, 3], [0, 0, 0, 0])
        if j.get('areas'):
            for o in (g, b, a): r = ImageChops.lighter(r, o)
            g = b = a = Image.new('L', (half, half), 0)
        sheet = Image.new('L', (half * 3, half * 2))
        for k, im in enumerate((u, v, a, r, g, b)): sheet.paste(im, ((k % 3) * half, (k // 3) * half))
        sheet.convert('RGB').save(j['outMaps'], 'WEBP', quality=90, method=6)

if __name__ == '__main__':
    lines = [l for l in sys.stdin if l.strip()]
    with ProcessPoolExecutor() as pool:
        for _ in pool.map(make, lines, chunksize=4): pass
