import type { EnemyDef } from '../../data/enemies.ts';
import { enemyFrom } from '../../realm/archetypes.ts';
import type { FrontFoeId } from '../foes.ts';
import { overHere } from '../worth.ts';

/** People of ours who have gone into business for themselves along the roads. One careful player is a match for any of them. No imports of quests here: the book of all enemies (data/enemies.ts) takes them in. */
const NAMES = [
  { id: 'ham', name: 'Ham the Thief', title: 'Found It Lying There', body: 'cutthroat', abilities: ['e_rend', 'e_dirty_cut'] },
  { id: 'fetch', name: 'Fetch the Smuggler', title: 'Only Looking After It', body: 'rusk', abilities: ['e_sweeping_blade', 'e_lunge'] },
  { id: 'ned', name: 'Ned the Poacher', title: 'Always Meant to Bring It Back', body: 'poacher', abilities: ['e_loose', 'e_net'] },
] as const;
export const OUTLAWS: readonly { id: FrontFoeId; name: string }[] = NAMES.map((n) => ({ id: `front:outlaw_${n.id}`, name: n.name }));
export const FRONT_OUTLAWS = Object.fromEntries(NAMES.map((n) => [`front:outlaw_${n.id}`, enemyFrom('cinderlands', `front:outlaw_${n.id}`, { name: n.name, title: n.title, kind: 'fighter', rank: 'elite', level: 12, body: n.body, scale: 1.1, abilities: [...n.abilities], hide: 'leather', tough: 0.85, fierce: 0.72, carries: 'bandit' })])) as Readonly<Record<FrontFoeId, EnemyDef>>;

/** One of theirs alone on a rock, looking down at whoever has come through: for somebody in what he was handed it is a close thing, and for somebody who has made something himself a fair one. */
export const COUNTER: FrontFoeId = 'front:counter';
export const FRONT_COUNTER = { [COUNTER]: overHere(enemyFrom('cinderlands', COUNTER, { name: 'Vhar Lookout', title: 'Has Got as Far as You', kind: 'archer', level: 12, body: 'poacher', scale: 1.06, tint: ['#7a4f34', 0.55], abilities: ['h_quarrel'], hide: 'leather', carries: 'raider', tough: 0.7, fierce: 0.6 })) } as Readonly<Record<FrontFoeId, EnemyDef>>;
