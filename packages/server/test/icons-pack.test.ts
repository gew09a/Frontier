import { describe, expect, it } from 'vitest';

describe('painted icons of a delivery', () => {
  it('takes every picture of a delivery whose name can be an id, and says which it left', async () => {
    const { mkdtempSync, mkdirSync, rmSync, writeFileSync } = await import('node:fs'), { join } = await import('node:path'), { tmpdir } = await import('node:os'), { packIcons } = await import('../../../scripts/art/icons.ts');
    const at = mkdtempSync(join(tmpdir(), 'icons-')), left: string[] = [];
    try {
      for (const d of ['abilities', 'menu', 'wip']) mkdirSync(join(at, 'icons', d), { recursive: true });
      for (const f of ['abilities/cleave.png', 'abilities/My Icon.png', 'menu/bag.png', 'menu/bag.psd', 'wip/taunt.png']) writeFileSync(join(at, 'icons', f), f);
      expect(packIcons(at, () => 'abc123', (w) => left.push(w)).map((i) => i.file)).toEqual(['icon.ab.cleave-abc123.webp', 'icon.mn.bag-abc123.webp']);
      expect(left).toHaveLength(1);
      expect(packIcons(join(at, 'nothing'), () => '', () => {})).toEqual([]);
    } finally { rmSync(at, { recursive: true, force: true }); }
  });
});
