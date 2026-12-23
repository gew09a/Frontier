import type { StructureKind } from '../frontier/layout.ts';
import type { Stage } from './stages.ts';

/**
 * What a steward can put up. Every one of them does something: the texts say what, `services` says it to the
 * server, and `kind` says which model stands there. Costs come out of the treasury, not out of a purse.
 */
export type BuildingId =
  | 'well' | 'inn' | 'storehouse' | 'smithy' | 'market' | 'chapel' | 'drillhall' | 'stables' | 'watch' | 'palisade'
  | 'warehouse' | 'harbour' | 'guildhall' | 'statue' | 'fountain' | 'bulwark' | 'seat' | 'spire';

/** Which ground it wants: a small, medium or large lot, a spot on the square, the shore, or the line around the place. */
export type LotSize = 's' | 'm' | 'l' | 'green' | 'shore' | 'ring';

export interface BuildingDef {
  id: BuildingId;
  name: string;
  /** What it is good for, in one line. */
  does: string;
  lot: LotSize;
  kind: StructureKind;
  from: Stage;
  /** Copper, minutes of work, copper a day. */
  cost: number; minutes: number; upkeep: number;
  /** Has to stand first. */
  needs?: BuildingId;
  /** The people put it up by themselves at this stage while nobody runs the place. */
  people?: Stage;
}
const def = (id: BuildingId, name: string, lot: LotSize, kind: StructureKind, from: Stage, cost: number, minutes: number, upkeep: number, does: string, more: Partial<BuildingDef> = {}): BuildingDef => ({ id, name, does, lot, kind, from, cost, minutes, upkeep, ...more });

const list: readonly BuildingDef[] = [
  def('well', 'Well', 'green', 'well', 3, 400, 4, 5, 'Clean water. The place grows 5% faster.', { people: 3 }),
  def('inn', 'Inn', 'm', 'inn', 3, 3_000, 10, 60, 'Rest, food and gossip. Citizens stay rested half again as long.', { people: 4 }),
  def('storehouse', 'Storehouse', 'm', 'storehouse', 3, 3_500, 10, 60, 'Everybody\'s bank, whoever locked it and wherever.', {}),
  def('watch', 'Watch House', 's', 'watch_house', 4, 6_000, 15, 120, 'More guards, and they look further. Raids meet somebody.', {}),
  def('smithy', 'Smithy', 'm', 'smithy', 4, 8_000, 20, 120, 'Weapons and armour over the counter.', {}),
  def('market', 'Market', 'green', 'market', 4, 7_000, 15, 90, 'Merchants on the square, and a quarter more in taxes.', { people: 5 }),
  def('chapel', 'Chapel', 'm', 'chapel', 4, 9_000, 25, 120, 'Herbs, and a blessing on whoever asks: 5% less damage taken for half an hour.', {}),
  def('drillhall', 'Drill Hall', 'm', 'armory', 4, 10_000, 25, 160, 'Trainers for every calling.', {}),
  def('stables', 'Stables', 'm', 'stables', 4, 9_000, 20, 140, 'A coach to every other place that has stables.', {}),
  def('palisade', 'Palisade', 'ring', 'palisade', 5, 25_000, 45, 260, 'Logs around the town. Raiders have to use the gate, and fewer get in.', { people: 5 }),
  def('warehouse', 'Warehouse', 'm', 'warehouse', 5, 30_000, 40, 260, 'Deliveries pay a quarter more, and there are more of them.', {}),
  def('harbour', 'Harbour', 'shore', 'harbour_house', 5, 45_000, 60, 380, 'Ships to every other harbour, whatever lies between.', {}),
  def('guildhall', 'Guildhall', 'l', 'guildhall', 5, 60_000, 75, 420, 'Two more tasks on the board, and all of them pay a fifth more.', {}),
  def('statue', 'Monument', 'green', 'statue', 5, 20_000, 30, 40, 'Somebody worth remembering. The place grows 5% faster.', {}),
  def('fountain', 'Fountain', 'green', 'fountain', 5, 28_000, 35, 120, 'Taxes bother people a little less.', {}),
  def('bulwark', 'Town Wall', 'ring', 'stone_wall', 6, 160_000, 120, 900, 'Stone instead of logs, with towers. Raids break on it.', { needs: 'palisade' }),
  def('seat', 'Steward\'s Seat', 'l', 'keep', 6, 220_000, 150, 1_200, 'One more work at a time, and one more line of policy.', { needs: 'guildhall' }),
  def('spire', 'Great Spire', 'l', 'grand_spire', 7, 900_000, 300, 3_500, 'Seen from half the Aldermark. Its country reaches a fifth further.', { needs: 'seat' }),
];
export const BUILDINGS: Readonly<Record<BuildingId, BuildingDef>> = Object.fromEntries(list.map((b) => [b.id, b])) as Record<BuildingId, BuildingDef>;
/** "an inn", in the middle of a sentence. */
export const aThing = (name: string): string => `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`;
export const BUILDING_IDS = list.map((b) => b.id);
