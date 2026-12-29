import type { EnemyDef } from '../../data/enemies.ts';
import { enemyFrom } from '../../realm/archetypes.ts';
import type { FrontFoeId } from '../foes.ts';

/** People of ours who have gone into business for themselves along the roads. One careful player is a match for any of them. No imports of quests here: the book of all enemies (data/enemies.ts) takes them in. */
const NAMES = [
  { id: 'ham', name: 'Honest Ham', title: 'Found It Lying There', body: 'cutthroat', abilities: ['e_rend', 'e_dirty_cut'] },
  { id: 'fetch', name: 'Uncle Fetch', title: 'Only Looking After It', body: 'rusk', abilities: ['e_sweeping_blade', 'e_lunge'] },
  { id: 'ned', name: 'Borrowing Ned', title: 'Always Meant to Bring It Back', body: 'poacher', abilities: ['e_loose', 'e_net'] },
] as const;
export const OUTLAWS: readonly { id: FrontFoeId; name: string }[] = NAMES.map((n) => ({ id: `front:outlaw_${n.id}`, name: n.name }));
export const FRONT_OUTLAWS = Object.fromEntries(NAMES.map((n) => [`front:outlaw_${n.id}`, enemyFrom('cinderlands', `front:outlaw_${n.id}`, { name: n.name, title: n.title, kind: 'fighter', rank: 'elite', level: 12, body: n.body, scale: 1.1, abilities: [...n.abilities], hide: 'leather', tough: 0.85, fierce: 0.72, carries: 'bandit' })])) as Readonly<Record<FrontFoeId, EnemyDef>>;
