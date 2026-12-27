import { describe, expect, it } from 'vitest';
import { DUNGEONS, ENEMIES, type EnemyAbilityDef } from '../src/index.ts';
import { SILK_ABILITIES } from '../src/dungeons/silkfall/people.ts';
import { TALES } from '../src/realm/tables.ts';

const def = DUNGEONS.silkfall, abil = (id: string): EnemyAbilityDef => SILK_ABILITIES.find((a) => a.id === id)!;

describe('Silkfall', () => {
  it('has those the quests of Elderwood ask for', () => {
    const asked = Object.values(TALES).flatMap((t) => t.goals).flatMap((g) => (g.t === 'kill' && g.inside === 'silkfall' ? g.enemies : []));
    expect(asked.length).toBeGreaterThan(1);
    // Until the keeper takes the stand-ins out of elderwood/enemies.ts the tales mean `elderwood:matron` (docs/guests/silkfall.md).
    for (const e of asked) expect(def.bosses.some((b) => b.enemy === e.split(':').at(-1)), e).toBe(true);
  });
  it('asks one player for one break at a time: whoever brings the lamp has no cast of her own to stop', () => {
    for (const a of ENEMIES.lamp_moth.abilities) expect(abil(a).interruptible, a).toBe(false);
  });
  it('leaves ground dry whichever two rows of the Matron\'s roof come down', () => {
    const r = (abil('e_visiting_over').telegraph!.shape as { r: number }).r, marks = def.marks as Record<string, { x: number; z: number }>;
    const row = (n: number) => [0, 1, 2, 3, 4].map((c) => marks[`drop_${n}${c}`]!);
    for (const free of [0, 1, 2]) {
      const wet = [0, 1, 2].filter((n) => n !== free).flatMap(row);
      expect(row(free).some((p) => wet.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > r + 0.5)), `row ${free}`).toBe(true);
    }
  });
});
