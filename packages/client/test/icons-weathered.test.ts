import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
const FILTER = /filter="url\(#(\w+)\)"/g, balanced = (s: string): boolean => (s.match(/<g\b/g) ?? []).length === (s.match(/<\/g>/g) ?? []).length;

describe('the drawings of The Crossing', () => {
  it('leaves the first world its own, and shows the old ones to whoever asks', async () => {
    expect((await import('../src/ui/icons/weathered.ts')).WEATHERED).toBe(false);
    vi.resetModules(); vi.stubGlobal('frontierWorld', 'frontline'); vi.stubGlobal('location', { search: '' });
    expect((await import('../src/ui/icons/weathered.ts')).WEATHERED).toBe(true);
    vi.resetModules(); vi.stubGlobal('location', { search: '?icons=old' });
    expect((await import('../src/ui/icons/weathered.ts')).WEATHERED).toBe(false);
  });

  it('weathers every kind of drawing: whole, without the thick ink, and with every filter and colour it speaks of', async () => {
    const { weathered, forged } = await import('../src/ui/icons/weathered.ts'), { ANEW_ABILITIES } = await import('../src/ui/icons/anew.ts'), { ANEW_MENU } = await import('../src/ui/icons/anewMenu.ts');
    const { ABILITY_ICONS } = await import('../src/ui/icons/abilities.ts'), { KIT_ICONS } = await import('../src/ui/icons/kits.ts'), { GLYPHS, ENEMY_EMBLEMS, ITEM_ICONS } = await import('../src/ui/icons/glyphs.ts'), { MOTIFS } = await import('../src/ui/icons/motifs.ts');
    const old = Object.entries({ ...ABILITY_ICONS, ...KIT_ICONS, ...GLYPHS, ...ENEMY_EMBLEMS, ...ITEM_ICONS, ...MOTIFS }), all = [...old.map(([id, a]) => [id, weathered(a)] as const), ...Object.entries({ ...ANEW_ABILITIES, ...ANEW_MENU }).map(([id, m]) => [id, forged(m, 3)] as const)];
    expect(all.length).toBeGreaterThan(200);
    for (const [id, s] of all) {
      expect(s, id).not.toMatch(/NaN|undefined|Infinity/);
      expect(balanced(s), id).toBe(true);
      expect(s, id).not.toContain('stroke="#1b1322" stroke-width="6"');
      for (const m of [...s.matchAll(FILTER), ...s.matchAll(/fill="url\(#(\w+)\)"/g)]) expect(s, `${id} ${m[1]}`).toContain(`id="${m[1]}"`);
    }
  });

  it('draws anew only what there is', async () => {
    vi.stubGlobal('frontierWorld', 'frontline');
    const { iconIds } = await import('../src/ui/icons/index.ts'), { ANEW_ABILITIES } = await import('../src/ui/icons/anew.ts'), { ANEW_MENU } = await import('../src/ui/icons/anewMenu.ts');
    for (const id of Object.keys(ANEW_ABILITIES)) expect(iconIds('ab')).toContain(id);
    for (const id of Object.keys(ANEW_MENU)) expect(iconIds('mn')).toContain(id);
  });
});

describe('icons painted for us', () => {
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
