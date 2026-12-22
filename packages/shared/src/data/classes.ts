import type { ClassId, ResourceId, School } from './types.ts';

export interface AutoAttackDef { range: number; intervalMs: number; base: number; coeff: number; school: School; projectileSpeed: number; impactDelayMs: number; resourceGain: number }

export interface ClassDef {
  id: ClassId;
  name: string;
  role: string;
  blurb: string;
  color: string;
  resource: { id: ResourceId; name: string; max: number; start: number; /** Per second. */ regen: number; /** Per second out of combat; negative decays. */ regenOoc: number; /** Gained per 100% of max HP lost to damage. */ fromDamageTaken?: number };
  hp: { base: number; perLevel: number };
  power: { base: number; perLevel: number };
  armor: { base: number; perLevel: number };
  critChance: number;
  /** Passive multiplier on all threat. */
  threatMult: number;
  auto: AutoAttackDef;
}

export const CLASSES: Readonly<Record<ClassId, ClassDef>> = {
  warrior: {
    id: 'warrior', name: 'Warrior', role: 'Melee / Tank', color: '#d9a066',
    blurb: 'Open them up and wade through the rest. Later, if you care to, stand between them and your friends.',
    resource: { id: 'rage', name: 'Rage', max: 100, start: 0, regen: 0, regenOoc: -4, fromDamageTaken: 60 },
    hp: { base: 142, perLevel: 26 }, power: { base: 11, perLevel: 3 }, armor: { base: 28, perLevel: 7 }, critChance: 0.09, threatMult: 1.2,
    auto: { range: 3.2, intervalMs: 1900, base: 3, coeff: 0.46, school: 'physical', projectileSpeed: 0, impactDelayMs: 160, resourceGain: 12 },
  },
  mage: {
    id: 'mage', name: 'Mage', role: 'Magic DPS', color: '#6fc3ff',
    blurb: 'Fire from afar, frost up close, and a step through nothing when neither was enough.',
    resource: { id: 'mana', name: 'Mana', max: 120, start: 120, regen: 4.5, regenOoc: 14 },
    hp: { base: 98, perLevel: 16 }, power: { base: 12, perLevel: 3.4 }, armor: { base: 8, perLevel: 2 }, critChance: 0.1, threatMult: 1,
    auto: { range: 22, intervalMs: 1900, base: 2, coeff: 0.28, school: 'arcane', projectileSpeed: 30, impactDelayMs: 0, resourceGain: 2 },
  },
  ranger: {
    id: 'ranger', name: 'Ranger', role: 'Ranged Physical DPS', color: '#8fd16a',
    blurb: 'Build focus on the move, then plant your feet for the shot that matters.',
    resource: { id: 'focus', name: 'Focus', max: 100, start: 60, regen: 5, regenOoc: 12 },
    hp: { base: 112, perLevel: 19 }, power: { base: 12, perLevel: 3.2 }, armor: { base: 17, perLevel: 4 }, critChance: 0.13, threatMult: 1,
    auto: { range: 25, intervalMs: 2100, base: 2, coeff: 0.36, school: 'physical', projectileSpeed: 46, impactDelayMs: 0, resourceGain: 4 },
  },
};

export const CLASS_IDS: readonly ClassId[] = ['warrior', 'mage', 'ranger'];
