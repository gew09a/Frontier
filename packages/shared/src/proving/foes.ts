import { ENEMIES, type EnemyDef, type EnemyId } from '../data/enemies.ts';
import { enemyStats, type CombatStats } from '../combat.ts';
import { strengthFor } from '../frontline/gear/power.ts';
import type { BossId } from './bossFoes.ts';
import { POWER } from './kits.ts';

/** What one person can fight on the field: groups made of the people of the land, one wave after the other, or any enemy there is. */
export type GroupId = 'one' | 'two' | 'pack' | 'hounds' | 'heavy' | 'waves' | 'any';
export interface Group { readonly id: GroupId; readonly name: string; /** The next comes when nobody of the last one stands any more. */ readonly waves: readonly (readonly EnemyId[])[]; /** How hard they hit, 1 as in the land. */ readonly blows?: number }

export const GROUPS: readonly Group[] = [
  { id: 'one', name: 'One enemy', waves: [['front:spear']] },
  { id: 'two', name: 'Two enemies', waves: [['front:spear', 'front:axe']] },
  { id: 'pack', name: 'A pack with a caster', waves: [['front:hand', 'front:dog', 'front:singer']], blows: 0.8 },
  { id: 'hounds', name: 'Hounds', waves: [['front:dog', 'front:hound', 'front:dog']] },
  { id: 'heavy', name: 'A heavy one with helpers', waves: [['front:breaker', 'front:dog']] },
  {
    id: 'waves', name: 'Waves that grow', waves: [
      ['front:dog'], ['front:hand'], ['front:spear'], ['front:hand', 'front:dog'], ['front:spear', 'front:dog'], ['front:axe', 'front:singer'], ['front:spear', 'front:axe'],
      ['front:hand', 'front:dog', 'front:singer'], ['front:breaker', 'front:dog'], ['front:caller', 'front:hand', 'front:dog'],
    ],
  },
  { id: 'any', name: 'Any enemy', waves: [] },
];
export const GROUP_IDS: readonly GroupId[] = GROUPS.map((g) => g.id);

/** What stands on the other side of the field: the boss counts in the modes against one, the rest for somebody alone. */
export interface FoeChoice { readonly boss: BossId; readonly group: GroupId; /** For `any`: which one, and how many of them. */ readonly kind: EnemyId; readonly count: number; /** As strong as somebody with this much power. */ readonly power: number }
export const FOES_MOST = 5;
export const USUAL_FOES: FoeChoice = { boss: 'golem', group: 'one', kind: 'front:spear', count: 1, power: 140 };

/** Whoever commands or hides something is not in the list: one meets them where they are at home. Nor is a bag of straw. */
const isOpen = (e: EnemyDef): boolean => !e.still && (e.rank === 'normal' || e.rank === 'elite');
export const isKind = (id: string): id is EnemyId => Object.hasOwn(ENEMIES, id) && isOpen(ENEMIES[id as EnemyId]);
/** One of each name, those of this land first. Worked out when somebody asks. */
export function kindsToChoose(): readonly EnemyDef[] {
  const seen = new Set<string>(), here = (e: EnemyDef): number => (e.id.startsWith('front:') ? 0 : 1);
  return Object.values(ENEMIES).filter(isOpen).sort((a, b) => here(a) - here(b) || a.name.localeCompare(b.name)).filter((e) => !seen.has(e.name) && seen.add(e.name));
}
export const wavesOf = (c: FoeChoice): readonly (readonly EnemyId[])[] => (c.group === 'any' ? [Array.from({ length: c.count }, () => c.kind)] : GROUPS.find((g) => g.id === c.group)!.waves);

/** Enemies grow faster with power than people do, so a group that is a fair fight at 130 would be none at 170. `any` stays exactly as it is in the land. */
export const foeBlows = (c: FoeChoice): number => (c.group === 'any' ? 1 : (GROUPS.find((g) => g.id === c.group)!.blows ?? 1) * (1 - 0.15 * Math.max(0, c.power - 130) / 40));

export const foeLevel = (power: number): number => Math.round(strengthFor(power));
/** His numbers at this level, also below the one he was written for: nobody's strength is a matter of where he lives. Never less than a tenth of it. */
export function foeStats(def: EnemyDef, level: number): CombatStats {
  const s = enemyStats(def, level), under = Math.max(0, def.level - level), less = (v: number, per: number): number => Math.max(v * 0.1, v - per * under);
  return under === 0 ? s : { ...s, maxHp: Math.round(less(s.maxHp, def.hpPerLevel)), power: less(s.power, def.powerPerLevel), armor: Math.max(0, s.armor - 6 * under) };
}

export function properFoes(c: FoeChoice): FoeChoice {
  const within = (v: number, least: number, most: number): number => Math.max(least, Math.min(most, Math.round(v)));
  return { boss: c.boss, group: c.group, kind: isKind(c.kind) ? c.kind : USUAL_FOES.kind, count: within(c.count, 1, FOES_MOST), power: within(c.power, POWER.least, POWER.most) };
}
