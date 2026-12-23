import type { AbilityDef, PlayerAbilityDef } from '../types.ts';

/** What most abilities of a kind have in common, so that a definition only says what is its own. */
type Common = Pick<AbilityDef, 'castMs' | 'cooldownMs' | 'gcd' | 'cost' | 'projectileSpeed' | 'impactDelayMs'>;
export const INSTANT = { castMs: 0, cooldownMs: 0, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0 } as const satisfies Common;
/** At arm's length. */
export const MELEE = { ...INSTANT, school: 'physical', target: 'enemy', area: { k: 'single' }, range: 3.4 } as const;
/** Off the global cooldown, on nobody but oneself. */
export const SELF = { ...INSTANT, target: 'self', area: { k: 'single' }, range: 0, gcd: false } as const;
/** From afar. */
export const SPELL = { ...INSTANT, target: 'enemy', area: { k: 'single' }, range: 24 } as const;
export const SHOT = { ...INSTANT, school: 'physical', target: 'enemy', area: { k: 'single' }, range: 25, projectileSpeed: 46 } as const;

/** Only a talent gives this. */
export const talented = (a: PlayerAbilityDef): PlayerAbilityDef => ({ ...a, talent: true });
