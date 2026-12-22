/** What the dungeon master can do to the enemies of a node for a while. The combat side is an aura (data/auras.ts), so it is data like everything else. */
export type MobAffix = 'swift' | 'burning' | 'armored' | 'frenzied';

export interface AffixDef {
  /** Carried by every enemy of the node except bosses, for as long as the affix lasts. */
  aura: string;
  /** For players and game masters. */
  label: string;
  effect: string;
}

export const AFFIXES: Readonly<Record<MobAffix, AffixDef>> = {
  swift: { aura: 'affix_swift', label: 'Swift enemies', effect: 'move 20% faster' },
  burning: { aura: 'affix_burning', label: 'Burning enemies', effect: 'set fire to whoever they strike and burst into flames when they die' },
  armored: { aura: 'affix_armored', label: 'Armored enemies', effect: 'take 35% less physical damage' },
  frenzied: { aura: 'affix_frenzied', label: 'Frenzied enemies', effect: 'attack 50% faster once they are below half health' },
};
