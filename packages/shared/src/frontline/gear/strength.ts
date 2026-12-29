import { PLACE_SHARE } from '../../items/budget.ts';
import { GEAR_SLOTS, type GearSlot, type ItemInstance, type WornGear } from '../../items/types.ts';
import { BASE_LEVEL, TOP_STRENGTH } from './scale.ts';

/** An empty place counts as rags. */
const NOTHING = 5;
type Piece = ItemInstance | null | undefined;

/** Which place of the body something that is only known by itself takes up: rings and trinkets one after the other. */
function* placed(worn: Iterable<Piece>): Generator<readonly [number, ItemInstance]> {
  for (const i of worn) {
    if (!i) continue;
    const share = i.slot === 'finger' ? PLACE_SHARE.finger1 : i.slot === 'trinket' ? PLACE_SHARE.trinket1 : i.slot === 'twohand' ? PLACE_SHARE.mainhand + PLACE_SHARE.offhand : PLACE_SHARE[i.slot as GearSlot];
    yield [share, i];
  }
}
/** What somebody's outfit makes of him, 5 to 19: every piece by how much of the outfit it is. */
export function strengthIn(worn: Iterable<Piece>): number {
  let share = 0, sum = 0;
  for (const [k, i] of placed(worn)) { share += k; sum += k * Math.min(TOP_STRENGTH, i.ilvl); }
  return sum + Math.max(0, 1 - share) * NOTHING;
}
/** What stands where a level stood, to a tenth: a tenth of a strength is one of power, the number beside his name (power.ts). */
export const strengthOf = (gear: WornGear): number => Math.max(1, Math.min(TOP_STRENGTH, Math.round(exactly(gear) * 10) / 10));
const exactly = (gear: WornGear): number => strengthIn(GEAR_SLOTS.map((s) => gear[s]));
/** Power to a tenth, for the page: a better ring is worth less than one, and still goes up where one sees it. */
export const finePowerOf = (gear: WornGear): number => Math.round((exactly(gear) * 10 - 20) * 10) / 10;
/** Stronger or not, all told: by the whole outfit, so that a wand alone is no better than a staff. */
export const strongerBy = (gear: WornGear, item: ItemInstance, off: readonly ItemInstance[]): number => { const now = GEAR_SLOTS.map((s) => gear[s]).filter((i) => i !== null); return strengthIn([...now.filter((i) => !off.includes(i)), item]) - strengthIn(now); };
export { BASE_LEVEL, TOP_STRENGTH };

/** How good a thing is, in a word, by its strength. */
export type Grade = 'crude' | 'plain' | 'good' | 'fine' | 'peerless';
export const GRADES: readonly (readonly [from: number, grade: Grade, name: string])[] = [[0, 'crude', 'Crude'], [13, 'plain', 'Plain'], [15, 'good', 'Good'], [17, 'fine', 'Fine'], [19, 'peerless', 'Peerless']];
export const gradeOf = (strength: number): Grade => { let g: Grade = 'crude'; for (const [from, id] of GRADES) if (strength >= from) g = id; return g; };
export const GRADE_NAMES = Object.fromEntries(GRADES.map(([, id, name]) => [id, name])) as Readonly<Record<Grade, string>>;
