import type { EnemyDraft } from '../../realm/draft.ts';

/** What sort of country it is. Whoever lives there goes by this and by nothing else, so a further land has its beasts as soon as it is drawn (natures.ts). */
export type Nature = 'strand' | 'salt' | 'grass' | 'fen' | 'fire' | 'wood' | 'falls' | 'steps' | 'high' | 'drums' | 'seat' | 'field';
/**
 * How they live, and that is where they are put and how many of them (country.ts):
 * `herd` minds its own business; `pack` hunts it, and whoever else goes by; `swarm` is small and many; `flock` sits about and picks at things;
 * `lone` has its ground for itself; `ambush` lies in the earth until somebody walks over it; `water` stays where it is wet; `stones` got up beside
 * something old; `giant` one sees from far off, and thinks about it; `back` had gone when the armies came, and is seen again where they have left.
 */
export type WildWay = 'herd' | 'pack' | 'swarm' | 'flock' | 'lone' | 'ambush' | 'water' | 'stones' | 'giant' | 'back';
export interface WildRow {
  readonly id: string; readonly in: readonly Nature[]; readonly way: WildWay; readonly n: readonly [least: number, most: number];
  /** Left out: whatever the hour. */ readonly when?: 'day' | 'night';
  /** Only where the country is this strong, and only as long as it is no stronger (power). */ readonly from?: number; readonly to?: number;
  /** How often beside the others of its way. 1 if left out. */ readonly often?: number;
  readonly draft: Omit<EnemyDraft, 'level' | 'carries'>;
}
