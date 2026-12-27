import { describe, expect, it } from 'vitest';
import { DUNGEONS, ENEMIES, groundOf, type EnemyAbilityDef } from '../src/index.ts';
import { GALE_ABILITIES } from '../src/dungeons/stormglass_light/people.ts';
import { TALES } from '../src/realm/tables.ts';

const def = DUNGEONS.stormglass_light, abil = (id: string): EnemyAbilityDef => GALE_ABILITIES.find((a) => a.id === id)!;
const breaks = (enemy: string): number => ENEMIES[enemy as keyof typeof ENEMIES].abilities.filter((a) => abil(a)?.interruptible).length;

describe('the Stormglass Light', () => {
  it('only goes up: every checkpoint lies above the one before', () => {
    const ground = groundOf('stormglass_light'), ys = def.checkpoints.map((c) => ground.height(c.x, c.z));
    for (let i = 1; i < ys.length; i++) expect(ys[i]!, def.checkpoints[i]!.id).toBeGreaterThan(ys[i - 1]!);
  });
  it('has those the quests of Skerrow ask for', () => {
    const asked = Object.values(TALES).flatMap((t) => t.goals).flatMap((g) => (g.t === 'kill' && g.inside === 'stormglass_light' ? g.enemies : []));
    expect(asked.length).toBeGreaterThan(1);
    for (const e of asked) expect(def.bosses.some((b) => b.enemy === e), e).toBe(true);
  });
  it('can be done by one alone: nobody is met by more than three, with more than one cast to break', () => {
    for (const p of def.packs) {
      const alone = p.members.filter((m) => !m.from);
      expect(alone.length, p.id).toBeLessThanOrEqual(3);
      expect(alone.reduce((n, m) => n + breaks(m.enemy), 0), p.id).toBeLessThanOrEqual(1);
    }
    for (const b of def.bosses) expect(breaks(b.enemy), b.id).toBeLessThanOrEqual(1);
  });
});
