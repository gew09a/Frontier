import { ABILITIES, DUNGEONS, ENEMY_ABILITIES, type WireDungeon } from '@frontier/shared';

const TRAPS: Readonly<Record<string, string>> = { jet: 'a jet of water', flame: 'a burst of flame', spikes: 'spikes' };

/** What a blow is called: an ability, something that moved across the room (h_…), or a trap (t_…). */
export function blowName(abil: string, dungeon: WireDungeon | null): string | null {
  if (abil === 'drowning') return 'the water';
  if (abil === 'fall') return 'the fall';
  if (abil === 'deep') return 'what is down there';
  const known = ENEMY_ABILITIES[abil] ?? ABILITIES[abil];
  if (known) return known.name;
  if (!dungeon) return null;
  const def = DUNGEONS[dungeon.id], id = abil.slice(2);
  if (abil.startsWith('h_')) return def.hazards.find((h) => h.id === id)?.name ?? null;
  if (abil.startsWith('t_')) { const t = def.traps.find((q) => q.id === id); return t ? TRAPS[t.kind]! : null; }
  return null;
}
/** Where one rises: in a dungeon one knows the place by name. */
export function riseHint(dungeon: WireDungeon | null, /** What falling has cost him, behind their line. */ lost = ''): string {
  const at = dungeon && DUNGEONS[dungeon.id].checkpoints.find((c) => c.id === dungeon.checkpoint);
  return at ? `You rise at ${at.name.replace(/^The /, 'the ')}. Whoever is still fighting goes on without you.` : lost ? `${lost} You rise at the nearest place of ours.` : 'You rise at the nearest safe place. You keep everything.';
}
