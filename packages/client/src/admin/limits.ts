/**
 * What the form lets a game master choose. The rules themselves are the Zod schema in
 * shared/src/dm.ts, which stays out of the browser bundle; test/admin-logic.test.ts holds every
 * number here against it, so the two cannot drift apart unnoticed.
 */
export const LIMITS = {
  summary: [1, 600], reasoning: [1, 1500], actions: [0, 8],
  strength: [1, 3], intensity: [1, 3], days: [0.5, 7], rarityBonus: [0, 0.15],
  reason: [1, 200], title: [3, 60], flavor: [1, 240], name: [2, 32], text: [1, 240],
} as const satisfies Record<string, readonly [number, number]>;
export const TENSIONS = ['breather', 'rising', 'climax', 'aftermath'] as const;
export const TEMPLATES = ['supply', 'sabotage', 'clear'] as const;
export const AFFIXES = ['swift', 'burning', 'armored', 'frenzied'] as const;
