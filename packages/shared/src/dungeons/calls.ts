import type { EnemyAbilityDef } from '../data/types.ts';

/** How somebody calls for help (PackDef.calls). Long enough to get to him and break it off, and one hears the difference: a shout comes sooner than a horn. */
const call = (id: string, name: string, castMs: number): EnemyAbilityDef => ({
  id, name, desc: '', like: 'e_call_pack', school: 'physical', target: 'none', area: { k: 'single' }, range: 60, castMs, cooldownMs: 0, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: true,
  effects: [], fx: { cast: 'shout', tier: 'medium' }, ai: { minRange: 0, maxRange: 0, weight: 0 },
});
export const CALL_ABILITIES: readonly EnemyAbilityDef[] = [call('e_shout', 'Shout for Help', 1600), call('e_whistle', 'Whistle', 1300), call('e_horn', 'Sound the Horn', 2600), call('e_ring_alarm', 'Ring the Alarm', 3200)];
