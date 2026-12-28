import type { RegionId } from '../../continent/api.ts';
import type { Family, MaterialDef } from '../../crafts/types.ts';
import type { Rarity } from '../../items/types.ts';

/**
 * What the Far Shore gives. Four steps in each of four families, and a step is a rank as well: 1, 5, 9 and 13. The first three
 * lie about where the front is at that time; the fourth only their best people have on them, the beasts nobody has come home from,
 * and the ground round the High Seat. Three ranks above what it takes, a thing gets one strength better. Ids are saved: never rename one.
 */
export const STEP_RANKS = [1, 5, 9, 13] as const;
const STRENGTH = [13, 15, 17, 19] as const;
/** So much better, three ranks later; the best is the best. */
export const FRONT_STEP = 3;
type Row = readonly [id: string, name: string, word: string, region: string | null, lean: MaterialDef['lean'], palettes: readonly string[], good: string, desc: string];
const family = (f: Family, rows: readonly [Row, Row, Row, Row]): MaterialDef[] => rows.map(([id, name, word, region, lean, palettes, good, desc], i) => ({ id, name, family: f, word, region: region as RegionId | null, ilvl: STRENGTH[i]!, needs: STEP_RANKS[i]!, lean, palettes, good, desc }));

export const FRONT_MATERIALS: readonly MaterialDef[] = [
  ...family('metal', [
    ['strand_iron', 'Strand Iron', 'Strand', 'f_strand', 'hp', ['iron', 'rust', 'soot'], 'Heavy, honest, and full of sand.', 'It lies in the cliff in lumps, and the sea has started on it already. We were quicker.'],
    ['bellows_iron', 'Bellows Iron', 'Bellows', 'f_bellows', 'power', ['blackiron', 'soot', 'iron'], 'It has been hot before, and remembers how.', 'The ground there does half the smith\'s work. The other half is getting it past the people who live on it.'],
    ['gate_iron', 'Gate Iron', 'Gatewrought', 'f_shoulder', 'guard', ['steel', 'blackiron', 'iron'], 'Nothing has gone through it yet.', 'Out of the rock their gates are hung in. One understands why they did not bother with locks.'],
    ['seat_iron', 'Seat Iron', 'High Seat', 'f_seat', 'crit', ['crimson', 'gold', 'blackiron'], 'It rings when nobody touches it.', 'Eight people in this whole land were allowed to wear it. We are not asking.'],
  ]),
  ...family('timber', [
    ['wreck_oak', 'Wreck Oak', 'Wreck Oak', 'f_strand', 'hp', ['walnut', 'iron', 'rust'], 'It has been through worse.', 'Somebody\'s ship, long before ours. Whoever it was did not get further than the beach.'],
    ['bough_wood', 'Boughwood', 'Boughwood', 'f_underbough', 'power', ['walnut', 'bronze', 'verdigris'], 'One branch, and six people to carry it.', 'What a tree of that size calls a twig. It came down in the night and nobody slept after that.'],
    ['gale_pine', 'Gale Pine', 'Gale Pine', 'f_shoulder', 'haste', ['steel', 'bronze', 'walnut'], 'It would rather be moving.', 'It grows in the wind up there, bent double. Cut it, and it straightens. Stand back.'],
    ['oath_ash', 'Oath Ash', 'Oath Ash', 'f_seat', 'crit', ['crimson', 'gold', 'silver'], 'They swear by it. Now so do we.', 'From the grove where their lords are made. Every trunk has a name cut into it, and we cannot read any of them.'],
  ]),
  ...family('fibre', [
    ['red_flax', 'Red Flax', 'Flaxen', 'f_longgrass', 'hp', ['russet', 'wine', 'undyed'], 'Rough, warm, and the wrong colour.', 'The red in the grass. It washes out after a week, if you get a week.'],
    ['bark_cotton', 'Bark Cotton', 'Barkspun', 'f_underbough', 'spirit', ['forest', 'teal', 'moss'], 'Soft as moss, because it is.', 'It hangs off the great trees in sheets. They wrap their children in it. It is very good.'],
    ['lantern_silk', 'Lantern Silk', 'Lanternspun', 'f_shoulder', 'haste', ['midnight', 'teal', 'silver'], 'Holds a little light, even folded.', 'Something spins it across the tarn at night. We have only ever found the silk.'],
    ['banner_thread', 'Banner Thread', 'Bannerspun', 'f_seat', 'crit', ['crimson', 'gold', 'midnight'], 'It was a warlord\'s colours. It still thinks so.', 'Unpicked, one thread at a time, from something they would have died for. Most of them did.'],
  ]),
  ...family('hide', [
    ['grass_hide', 'Long Grass Hide', 'Grasshide', null, 'hp', ['walnut', 'russet', 'dun'], 'Better than a blanket.', 'From something that lived in the high grass until it met us.'],
    ['hound_hide', 'War Hound Hide', 'Houndhide', null, 'haste', ['soot', 'walnut', 'slate'], 'Tight, and it still wants to run.', 'They breed them for the march. It has the marks of a harness on it.'],
    ['shoulder_hide', 'Shoulder Hide', 'Shoulderhide', null, 'guard', ['slate', 'soot', 'bronze'], 'Wind does not get through. Little else does.', 'What lives up there has a coat for a reason.'],
    ['horned_hide', 'Horned Hide', 'Hornhide', null, 'crit', ['wine', 'bronze', 'gold'], 'Nobody was meant to have this.', 'Off one of the old ones. There are scars in it from people who were here before us.'],
  ]),
];
/** From this strength of a beast on it wears this one. */
export const FRONT_HIDES: readonly (readonly [number, string])[] = [[1, 'grass_hide'], [14, 'hound_hide'], [17, 'shoulder_hide']];
/** What a made thing shows of how good it is. */
export const rarityAt = (strength: number): Rarity => (strength <= 12 ? 'common' : strength <= 14 ? 'uncommon' : strength <= 16 ? 'rare' : strength <= 18 ? 'epic' : 'legendary');
/** At a bench in a tent only so much can be done. For more somebody has to build a workshop (a node's plot). */
export const BENCH_NEEDS = STEP_RANKS[1];
/** The step of a family that belongs to somebody or something this strong: 0 to 2. Never the fourth: that is not found by the way. */
export const stepFor = (strength: number): 0 | 1 | 2 => (strength < 14 ? 0 : strength < 17 ? 1 : 2);
export const frontMaterial = (f: Family, step: number): MaterialDef => FRONT_MATERIALS.filter((m) => m.family === f)[step]!;
