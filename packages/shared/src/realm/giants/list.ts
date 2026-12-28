/**
 * All the giants of Jadewater, on one page: where each of them stands, how thick and how high she is, how far she leans, and which season it is up
 * there. For whoever draws them, keeps a road or a camp off their feet, darkens the ground under them or puts them on a map; so it is complete from the
 * first day, though most of them do not stand yet (docs/countries/giants-steps.md). What follows from these few numbers is in form.ts.
 */
export type Season = 'green' | 'new' | 'gold' | 'copper' | 'silver' | 'violet' | 'bare' | 'half' | 'fallen';
export interface Giant {
  readonly id: string;
  /** Empty for those nobody has a name for. */
  readonly name: string;
  readonly x: number; readonly z: number;
  /** Metres through the trunk, and from foot to top. The one that lies has no height. */
  readonly thick: number; readonly high: number;
  readonly season: Season;
  /** How far the top stands beside the foot, east and south. */
  readonly lean: readonly [number, number];
}
type Row = readonly [id: string, name: string, x: number, z: number, thick: number, high: number, season: Season, lean?: readonly [number, number]];

/**
 * The First One was drawn at 925/2208, on the edge of a crag. She has moved 45 m down to where the pass opens into the country: there the ground
 * under her is one bowl, and the way through goes between her legs.
 */
const ROWS: readonly Row[] = [
  ['first', 'The First One', 905, 2248, 57, 320, 'green', [-1,-3]],
  ['eldest', 'The Eldest', 130, 3215, 62, 400, 'green'],
  ['steps', 'Aunt Nine Hundred', 742, 3032, 56, 370, 'green'],
  ['violet', 'Aunt in Violet', 512, 3035, 57, 385, 'violet'],
  ['listen', 'Aunt Who Is Listening', 590, 2610, 55, 380, 'silver'],
  ['wet', 'The Wet Aunt', 925, 2795, 57, 350, 'green'],
  ['twin_w', 'The Two Who Do Not Speak', 268, 2470, 50, 340, 'green', [-46,8]],
  ['twin_e', '', 385, 2492, 50, 335, 'new', [44,-6]],
  ['hurry', 'Aunt in a Hurry', 520, 2280, 52, 360, 'copper', [70,34]],
  ['lady', 'The Landlady', 40, 4035, 58, 345, 'green'],
  ['rain', 'The One Who Took the Temple', 885, 3735, 58, 330, 'silver'],
  ['sea', 'The Aunt in the Sea', -1165, 3470, 54, 300, 'bare'],
  ['half', 'Aunt Half and Half', 1500, 3770, 52, 320, 'half'],
  ['young', 'The Youngest', -560, 3850, 26, 175, 'new'],
  ['deaf', 'The Deaf Aunt', 1020, 3290, 55, 350, 'gold'],
  ['drowsy', 'Aunt Who Hums', 900, 4445, 50, 300, 'violet'],
  ['collar', 'The One Who Has the House by the Collar', -520, 4615, 46, 270, 'green'],
  ['well', 'Aunt With the Well', 330, 2745, 54, 350, 'gold'],
  ['struck', 'Aunt Who Was Struck', 235, 3790, 48, 290, 'copper'],
  ['hold', 'Aunt With the Cupboards', 300, 3060, 54, 365, 'green'],
  ['inner', '', 560, 2822, 50, 350, 'green'],
  ['far', '', 765, 2690, 53, 345, 'copper'],
  ['west', '', -85, 3112, 52, 340, 'green'],
  ['drum', 'The Late Aunt', -190, 3400, 60, 0, 'fallen'],
  ['a23', '', 719, 3272, 55, 313, 'green', [10,9]],
  ['a24', '', -107, 2717, 55, 340, 'green', [7,-5]],
  ['a25', '', 86, 2262, 51, 358, 'violet', [-10,3]],
  ['a26', '', 242, 2084, 57, 341, 'silver', [3,-2]],
  ['a27', '', 833, 2419, 56, 355, 'copper', [-4,-9]],
  ['a28', '', 806, 3493, 43, 230, 'green', [10,-12]],
  ['a29', '', -85, 2502, 55, 382, 'green', [10,-4]],
  ['a30', '', 440, 2068, 58, 313, 'green', [-7,8]],
  ['a31', '', -195, 2187, 58, 367, 'green', [11,6]],
  ['a32', '', 581, 3476, 35, 256, 'green', [8,-7]],
  ['a33', '', 16, 2905, 56, 383, 'green', [-9,2]],
  ['a34', '', 655, 2035, 56, 327, 'gold', [3,-3]],
  ['a35', '', 999, 3069, 55, 331, 'green', [-11,2]],
  ['a36', '', 95, 2657, 53, 356, 'green', [2,1]],
  ['a37', '', 1044, 2603, 54, 335, 'green', [-8,-10]],
  ['a38', '', 1046, 3492, 51, 316, 'green', [0,-3]],
  ['a40', '', 32, 2053, 56, 343, 'silver', [5,4]],
  ['a41', '', 1320, 4439, 57, 387, 'green', [-2,-8]],
  ['a42', '', -979, 2807, 38, 287, 'silver', [-10,10]],
  ['a43', '', 1636, 3359, 56, 351, 'green', [-10,-9]],
  ['a44', '', -403, 2888, 55, 379, 'copper', [-8,-2]],
  ['a45', '', 1070, 4032, 53, 386, 'green', [-5,3]],
  ['a46', '', -947, 3928, 47, 251, 'violet', [9,-6]],
  ['a47', '', 1580, 2854, 56, 375, 'green', [-4,-4]],
  ['a48', '', -614, 2647, 39, 248, 'copper', [2,1]],
  ['a49', '', -204, 4555, 50, 349, 'green', [-1,6]],
  ['a50', '', -786, 3382, 34, 213, 'copper', [-10,-9]],
  ['a51', '', 385, 4317, 40, 244, 'copper', [-2,11]],
  ['a52', '', 581, 4616, 47, 269, 'copper', [-8,-9]],
  ['a53', '', -697, 4249, 57, 349, 'gold', [-7,1]],
  ['a54', '', -385, 2424, 42, 252, 'green', [-7,7]],
  ['a55', '', 649, 4049, 51, 319, 'green', [10,-8]],
  ['a56', '', 1408, 2615, 59, 360, 'green', [8,8]],
  ['a57', '', 1436, 4103, 35, 245, 'green', [-4,-10]],
  ['a58', '', -841, 4691, 56, 324, 'gold', [7,4]],
  ['a59', '', -184, 3750, 34, 264, 'new', [-11,6]],
  ['a60', '', 1341, 3189, 39, 223, 'green', [-2,-7]],
];
export const GIANTS: readonly Giant[] = ROWS.map(([id, name, x, z, thick, high, season, lean = [0, 0]]) => ({ id, name, x, z, thick, high, season, lean }));
export const giantOf = (id: string): Giant => GIANTS.find((g) => g.id === id)!;
/**
 * The lesser ones round one of them: a tenth of her age, and still a wonder anywhere else. Their boughs and hers cross overhead; that is what makes it a wood and not one tree on a hill.
 * East and south of her middle, thickness, height. Between her and the pass nothing stands, for from up there one sees her whole; nor before the shelf, down the valley to the sea.
 */
const NIECE_ROWS: Readonly<Record<string, readonly (readonly [dx: number, dz: number, thick: number, high: number, season?: Season])[]>> = {
  first: [[98, 70, 13, 88], [40, 121, 14, 104], [-38, 128, 12, 116, 'new'], [-122, 26, 15, 132], [-104, -58, 12, 92], [-66, -112, 14, 84], [-22, -142, 11, 82, 'new'], [140, -26, 12, 92], [-168, 58, 14, 134], [-70, 165, 13, 126, 'new'], [-172, -22, 12, 116], [-130, 215, 13, 124]],
};
export const niecesOf = (g: Giant): readonly Giant[] => (NIECE_ROWS[g.id] ?? []).map(([dx, dz, thick, high, season = g.season], i) => ({ id: `${g.id}~${i}`, name: '', x: g.x + dx, z: g.z + dz, thick, high, season, lean: [0, 0] as const }));
/** Those that have been built. Whoever comes next adds a word here. */
export const STANDING: readonly string[] = ['first', 'sea'];
