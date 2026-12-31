import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Where a delivery keeps its icons, and which family of ours that is (client ui/icons/index.ts). The file name is the id. */
const FOLDERS: Readonly<Record<string, string>> = { abilities: 'ab', menu: 'mn' };
/** As wide as anybody sees one. The painted ones come four times as large. */
const WIDE = 192;
export interface PaintedIcon { readonly from: string; readonly file: string; readonly size: number }
/** Every picture in them. What lies there counts as ready; there is no entry in the manifest for it. */
export function packIcons(art: string, print: (b: Buffer) => string, refuse: (why: string) => void): PaintedIcon[] {
  return Object.entries(FOLDERS).flatMap(([folder, family]) => {
    const at = join(art, 'icons', folder);
    if (!existsSync(at)) return [];
    return readdirSync(at).filter((f) => f.endsWith('.png')).sort().flatMap((f) => {
      const id = f.slice(0, -4), b = readFileSync(join(at, f));
      if (!/^\w+$/.test(id)) { refuse(`icons/${folder}/${f}: the name has to be the id, small letters and underscores`); return []; }
      return [{ from: join(at, f), file: `icon.${family}.${id}-${print(Buffer.concat([Buffer.from(`icon ${WIDE}`), b]))}.webp`, size: WIDE }];
    });
  });
}
