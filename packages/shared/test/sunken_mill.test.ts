import { describe, expect, it } from 'vitest';
import { DUNGEONS, ENEMIES, groundOf, type EnemyAbilityDef } from '../src/index.ts';
import { MILL_ABILITIES } from '../src/dungeons/sunken_mill/people.ts';
import { TALES } from '../src/realm/tables.ts';

const def = DUNGEONS.sunken_mill, abil = (id: string): EnemyAbilityDef => MILL_ABILITIES.find((a) => a.id === id)!;

describe('the Sunken Mill', () => {
  it('only goes down: every checkpoint lies under the one before', () => {
    const ground = groundOf('sunken_mill'), ys = def.checkpoints.map((c) => ground.height(c.x, c.z));
    for (let i = 1; i < ys.length; i++) expect(ys[i]!, def.checkpoints[i]!.id).toBeLessThan(ys[i - 1]!);
  });
  it('has those the quests of the Sallowfen ask for', () => {
    const asked = Object.values(TALES).flatMap((t) => t.goals).flatMap((g) => (g.t === 'kill' && g.inside === 'sunken_mill' ? g.enemies : []));
    expect(asked.length).toBeGreaterThan(1);
    for (const e of asked) expect(def.bosses.some((b) => b.enemy === e), e).toBe(true);
  });
  it('leaves somewhere to stand in the Weigher\'s loft, whichever pan he finds light', () => {
    const r = (abil('e_found_light').telegraph!.shape as { r: number }).r, { pan_w, pan_e } = def.marks as Record<string, { x: number; z: number }>;
    // On one pan one is safe from what comes down on the other.
    expect(Math.hypot(pan_w!.x - pan_e!.x, pan_w!.z - pan_e!.z)).toBeGreaterThan(r + 4);
  });
  it('leaves room for five in the eye of the upper stone', () => {
    const { inner } = abil('e_upper_stone').telegraph!.shape as { inner: number };
    expect(inner).toBeGreaterThan(ENEMIES.miller.radius + 3);
  });
});
