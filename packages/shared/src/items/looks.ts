import { AT_HOME } from '../which.ts';
import type { ArmorClass, GearSlot, ItemSlot, WeaponType, WornGear } from './types.ts';

/**
 * What gear looks like, in words. The contract with whoever draws it (`client/src/render/characters/`):
 * every item carries `look`, a key `<slot>/<style>/<palette>`, for example `chest/footman/iron` or `mainhand/greatsword_fine/bronze`.
 *
 *  - slot: one of LOOK_SLOTS. Two-handed weapons say `mainhand`. Rings, necklaces and trinkets have a look as well
 *    (`finger/jewel/gold`), for their icon; nobody sees them on the body and the wire leaves them out.
 *  - style: a key of STYLES. Clothes come in six families per armour class, from what a beggar wears to what a king is
 *    buried in; weapons in six makes per type. `band` says how far up a family stands.
 *  - palette: a key of PALETTES. Colours, nothing else.
 *
 * A look somebody does not know must still show something: `describeLook` never fails and falls back to a plain relative.
 * Styles with `like` are special. Whoever has not built one yet draws the family named there in the special one's palette.
 */

/**
 * What is worn in the country one is in at that level, most typical first. Most of what is found there comes in these colours
 * (generate.ts), so that a jumble of finds still looks like somebody and not like a fair. From item level, colours.
 */
export const COUNTRY_COLOURS: readonly (readonly [from: number, palettes: readonly string[]])[] = [
  [1, ['undyed', 'walnut', 'rust', 'iron']],            // Briarvale, the poor end
  [6, ['moss', 'russet', 'iron', 'walnut']],            // Briarvale, Hollowdown
  [14, ['teal', 'forest', 'verdigris', 'soot']],        // the fens and the old wood
  [20, ['midnight', 'steel', 'wine', 'slate']],         // Dawnreach, the Highmarch
  [26, ['ochre', 'forest', 'bronze', 'wine', 'gold']],  // steppe and jungle
  [32, ['bone', 'bronze', 'gold', 'blackiron']],        // the Sunscar
  [37, ['gloam', 'blackiron', 'midnight']],             // the Gloam
  [41, ['frost', 'silver', 'steel']],                   // the Pale Waste
  [44, ['ember', 'crimson', 'blood', 'blackiron']],     // the Cinderlands
  [48, ['storm', 'silver', 'steel']],                   // Stormcrown and the Wyrmspine
  [52, ['dawn', 'gold', 'storm']],                      // the end of the road
];

/** Places that can be seen. */
export type LookSlot = Exclude<GearSlot, 'neck' | 'finger1' | 'finger2' | 'trinket1' | 'trinket2'>;
export const LOOK_SLOTS: readonly LookSlot[] = ['head', 'shoulders', 'back', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet', 'mainhand', 'offhand'];

export type StyleKind = ArmorClass | 'cloak' | 'jewel' | WeaponType;
/** 0 ragged, 1 decent, 2 good, 3 rich, 4 enchanted, 5 magnificent. */
export type Band = 0 | 1 | 2 | 3 | 4 | 5;
/** First item level of each band. */
export const BAND_FROM: readonly number[] = [1, 8, 16, 25, 34, 43];
export const bandOf = (ilvl: number): Band => {
  // By how good it is, in the second world: crude, plain, good, fine, peerless.
  if (!AT_HOME) return ilvl <= 12 ? 0 : ilvl <= 14 ? 1 : ilvl <= 16 ? 2 : ilvl <= 18 ? 3 : 4;
  let b = 0;
  while (b < 5 && ilvl >= BAND_FROM[b + 1]!) b++;
  return b as Band;
};

export interface StyleDef {
  id: string;
  kind: StyleKind;
  band: Band;
  /** Special: made for a named enemy, a dungeon or a set. The family it grew out of. */
  like?: string;
  /** For whoever builds it: what one should recognise from ten steps away. */
  note: string;
  /** Which colours it comes in, plainest first. */
  palettes: readonly string[];
}

export interface Palette {
  /** Cloth, leather or, for weapons, the grip and wood. */
  main: string;
  /** Under it, lining, straps. */
  second: string;
  /** Hems, stitching, embroidery, gems. */
  trim: string;
  /** Rings, plates, buckles, blades. */
  metal: string;
  /** Only the better ones: light in seams and runes. */
  glow?: string;
}

const pal = (main: string, second: string, trim: string, metal: string, glow?: string): Palette => ({ main, second, trim, metal, ...(glow ? { glow } : {}) });
/** Muted on purpose: worn people in bad weather. The strong colours come late, and with the fire and the frost. */
export const PALETTES: Readonly<Record<string, Palette>> = {
  // Cloth and leather, the plain end
  undyed: pal('#a89a80', '#7d715c', '#c9bda2', '#7f7a72'), dun: pal('#8a7355', '#5f4e3a', '#b39a72', '#77716a'), moss: pal('#66704a', '#474d35', '#9aa06e', '#7a766c'), russet: pal('#8a4f36', '#5e3627', '#c08a5a', '#84786a'),
  slate: pal('#5f6b76', '#414b55', '#94a1ab', '#8b9298'), soot: pal('#4a4648', '#312e31', '#7d7677', '#6f6d6d'), ochre: pal('#a47c34', '#6e5326', '#d8b56a', '#8c8168'), walnut: pal('#6b4a33', '#483224', '#a57b52', '#8d7d64'),
  // Dyed
  wine: pal('#6e2c3a', '#481d27', '#b9785c', '#9a8a6a'), teal: pal('#2f6a6a', '#1f4748', '#8fb7a4', '#9b9a86'), midnight: pal('#2c3557', '#1c2239', '#8f9cc4', '#a3a8b4'), forest: pal('#2f5237', '#1f3726', '#a3b26a', '#8f8a66'),
  plum: pal('#583760', '#3a2440', '#b38ab8', '#a69a86'), bone: pal('#cfc3a6', '#8f836a', '#efe6cc', '#b3a98e'), sand: pal('#c0a06c', '#87704a', '#e8d3a0', '#b48d4a'),
  // Metals
  rust: pal('#6b5140', '#46362c', '#9a6a45', '#8a5f45'), iron: pal('#565a60', '#3b3e44', '#8c8f94', '#9aa0a6'), bronze: pal('#5e4a34', '#3f3224', '#c79a55', '#b58645'), steel: pal('#4b5564', '#333b47', '#a9b6c4', '#c3ccd4'),
  verdigris: pal('#3e564f', '#293a36', '#6fb09a', '#6c9384'), blackiron: pal('#33323a', '#212127', '#7a6f86', '#4d4b55'), silver: pal('#59627a', '#3c4356', '#d3dae6', '#dbe1ea'), gold: pal('#6a4a2c', '#46311f', '#f0cf7a', '#e0b14e'),
  crimson: pal('#7c2230', '#50161f', '#e0a04a', '#b9bcc4'),
  // With light in them
  ember: pal('#4a2a24', '#2c1a18', '#ff9a4a', '#6e4a40', '#ff7a2a'), frost: pal('#7f9db4', '#4f6a80', '#dff2ff', '#b8d2e2', '#8fdcff'), storm: pal('#3c4668', '#262d45', '#b9d0ff', '#aebbd6', '#7fb0ff'), gloam: pal('#2b2533', '#1b1722', '#7d5fa6', '#5a5366', '#a06bff'),
  venom: pal('#39442f', '#252d20', '#a6d24f', '#6f7a5a', '#b6f04a'), dawn: pal('#d9cdb4', '#9c8c6c', '#ffe08a', '#f0cf7a', '#ffd76a'), blood: pal('#3a1a1f', '#240f13', '#d8433f', '#7a5a5c', '#ff4a3a'), tide: pal('#2c4f5c', '#1c343d', '#8fe0d0', '#7f9c98', '#5fe0d0'),
};
export type PaletteId = string;

const PLAIN_CLOTH = ['undyed', 'dun', 'moss', 'russet', 'slate'], PLAIN_LEATHER = ['walnut', 'dun', 'soot', 'russet', 'moss'], PLAIN_METAL = ['rust', 'iron', 'soot', 'walnut'];
const DYED = ['wine', 'teal', 'midnight', 'forest', 'plum', 'bone', 'ochre'], METAL = ['iron', 'bronze', 'steel', 'verdigris', 'crimson', 'blackiron'], NOBLE = ['silver', 'gold', 'crimson', 'midnight', 'bone'];
const LIT = ['ember', 'frost', 'storm', 'gloam', 'venom', 'blood', 'tide', 'dawn'];

const families = (kind: StyleKind, rows: readonly (readonly [id: string, note: string, palettes: readonly string[]])[]): StyleDef[] => rows.map(([id, note, palettes], i) => ({ id, kind, band: i as Band, note, palettes }));
const special = (id: string, kind: StyleKind, like: string, band: Band, note: string, palettes: readonly string[]): StyleDef => ({ id, kind, like, band, note, palettes });

// ── Clothes ─────────────────────────────────────────────────────────────────────

const CLOTHES: readonly StyleDef[] = [
  ...families('cloth', [
    ['rags', 'Patched smock to the knee, rope for a belt, cloth wound round shins and wrists. Holes. Shoulders: a scrap of sacking. Head: a cowl that has been slept in.', PLAIN_CLOTH],
    ['wayfarer', 'Belted travelling robe, split for walking, a short hooded cape over the shoulders, sound boots.', [...PLAIN_CLOTH, 'teal', 'wine']],
    ['vestment', 'Robe in two layers, a long stole with a woven border down the front, wide cuffs. Head: a low mitre or a deep hood.', DYED],
    ['magister', 'Long coat over a robe, stiff high collar, rows of clasps, a small mantle standing off the shoulders.', [...DYED, 'silver', 'gold']],
    ['runeweave', 'Heavy folds with bands of runes along every hem that glow faintly, a broad pointed mantle, a hood with a metal brow.', ['midnight', 'plum', ...LIT]],
    ['astral', 'The best there is: split robe with light in its seams, a mantle like folded wings, a thin crown, trailing sleeves.', [...LIT, 'gold', 'silver']],
  ]),
  ...families('leather', [
    ['hide', 'Raw hides tied on with cord, fur still on the edges, nothing matches. Head: a skin cap with flaps.', PLAIN_LEATHER],
    ['trapper', 'Stitched jerkin with a fur collar, cross-belts with pouches, laced bracers and boots.', [...PLAIN_LEATHER, 'forest']],
    ['scout', 'Boiled leather with studs, one heavier shoulder on the bow arm, a pointed hood, a knife on the belt.', ['walnut', 'forest', 'soot', 'slate', 'wine']],
    ['stalker', 'Close-cut dark leather in overlapping plates, layered shoulders, many small buckles, a mask or half-hood.', ['soot', 'midnight', 'forest', 'wine', 'blackiron', 'bronze']],
    ['scaled', 'Scales as long as a thumb sewn over leather, ridged shoulders, clawed gloves, a helm with a brow of horn.', ['verdigris', 'bronze', 'blackiron', 'frost', 'venom', 'gloam']],
    ['wyrmhide', 'The best there is: dragon hide with spines along shoulders and forearms, a horned hood, heat or frost between the scales.', LIT],
  ]),
  ...families('mail', [
    ['scrap', 'Rusty patches of rings over padding, a dented pot for a helmet, one shoulder plate if that.', PLAIN_METAL],
    ['footman', 'A plain hauberk to the thigh over a padded coat, a kettle hat, simple round shoulder caps, iron-shod boots.', ['iron', 'rust', 'bronze', 'soot']],
    ['wardmail', 'Mail under a coat of small plates, a short tabard, a helmet with a nose guard and mail curtain, solid shoulders.', METAL],
    ['banneret', 'Knightly: mail with engraved plates on chest, shoulders and shins, a visored helm, a long tabard with a border.', ['steel', 'bronze', 'silver', 'crimson', 'blackiron', 'gold']],
    ['warforged', 'Heavy riveted plates over mail, broad shoulders with an edge, a helm with a crest, runes hammered into the rims.', ['blackiron', 'steel', 'crimson', ...LIT]],
    ['kingsguard', 'The best there is: full harness over fine mail, towering shoulders, a crowned or winged helm, light under the plates.', [...NOBLE, ...LIT]],
  ]),
  ...families('cloak', [
    ['tatter', 'A torn blanket on a string, to the hip.', PLAIN_CLOTH],
    ['traveller', 'Wool to the knee, a hood hanging behind, one plain pin.', [...PLAIN_CLOTH, 'teal', 'forest', 'wine']],
    ['mantled', 'To the calf, a shoulder cape on top, a woven border.', DYED],
    ['furred', 'Heavy, a fur collar across both shoulders, lined.', [...DYED, 'soot']],
    ['bannered', 'To the heel, a device on the back, metal corners that keep it down in wind.', ['crimson', 'midnight', 'gold', 'silver', ...LIT]],
    ['starfall', 'The best there is: a long split cloak that moves like smoke, its lower edge glowing.', LIT],
  ]),

  // ── What one arrives in: the class at a glance, long before anything shines ──
  special('recruit', 'mail', 'scrap', 0, 'A breastplate that has seen a father\'s war, sleeves in the colours of a house, a leather belt.', ['crimson', 'iron', 'steel']),
  special('woodsman', 'leather', 'hide', 0, 'A plain jerkin over a linen shirt, a cloth tied round the hips, long boots.', ['moss', 'walnut', 'russet']),
  special('novice', 'cloth', 'rags', 0, 'A straight robe with a light band down the front. The hem has been let out twice.', ['teal', 'undyed', 'slate']),

  // ── Special: the first six are wanted first ──
  special('barrow', 'mail', 'footman', 1, 'From the Hollow King\'s grave: green-black burial mail, strips of shroud, a broken iron crown for a helmet.', ['verdigris', 'blackiron']),
  special('redsash', 'leather', 'trapper', 1, 'A bandit captain\'s coat, too good for its owner. Always the wide red sash, whatever the colour of the rest.', ['wine', 'crimson', 'soot']),
  special('broodsilk', 'cloth', 'wayfarer', 1, 'Spun by the Silkmother: pale webbing in many thin layers, eight thin legs for clasps, a veil.', ['bone', 'venom']),
  special('abbey_choir', 'cloth', 'vestment', 2, 'The Drowned Abbey: waterlogged vestments, small green bells along the stole, weed at the hem.', ['tide', 'verdigris']),
  special('abbey_eel', 'leather', 'scout', 2, 'The Drowned Abbey: black eel skin that never dries, cords of kelp, fish-bone toggles.', ['tide', 'soot']),
  special('abbey_warden', 'mail', 'wardmail', 2, 'The Drowned Abbey: the mail of its last guards, barnacles on the plates, a lantern hanging at the belt.', ['verdigris', 'tide']),
  special('sandveil', 'cloth', 'magister', 3, 'The Sunscar: a buried king\'s priest. Pleated linen, a broad collar of gold leaves, a half mask.', ['sand', 'gold', 'dawn']),
  special('dunestrider', 'leather', 'stalker', 3, 'The Sunscar: scorpion plates on pale leather, a wrapped face, a tail for a crest.', ['sand', 'bronze', 'venom']),
  special('sunforged', 'mail', 'banneret', 3, 'The Sunscar: bronze lamellar, a rayed disc on the chest, a cheeked helm with a neck cloth.', ['bronze', 'gold', 'dawn']),
  special('gloamshroud', 'cloth', 'runeweave', 4, 'The Gloam: a shroud with nothing much inside, edges that fray into dark, one violet light under the hood.', ['gloam', 'blood']),
  special('gloamstalker', 'leather', 'scaled', 4, 'The Gloam: black bark and hide grown together, antlers cut short, leaves that never fell.', ['gloam', 'venom']),
  special('gloamguard', 'mail', 'warforged', 4, 'The Pale Waste: the household guard of a dead king, frost in the joints, shoulders like tombstones.', ['gloam', 'frost']),
  special('emberweave', 'cloth', 'astral', 5, 'The Cinderlands: cloth that is still burning along the hem, a mantle of ash and sparks.', ['ember', 'blood']),
  special('drakescale', 'leather', 'wyrmhide', 5, 'The Cinderlands: a red drake, more or less whole. Its wings make the shoulders.', ['ember', 'blood', 'gold']),
  special('cinderplate', 'mail', 'kingsguard', 5, 'The Cinderlands: black plates that have cracked and glow in the cracks, a furnace for a visor.', ['ember', 'blackiron']),
  special('wyrmspeaker', 'cloth', 'astral', 5, 'The Wyrmspine: scales of a white dragon on silk, a crown of teeth, wing bones holding the collar up.', ['dawn', 'storm', 'frost']),
  special('wyrmstalker', 'leather', 'wyrmhide', 5, 'The Wyrmspine: a hunter who has done it more than once. Skull hood, spined back, claws for buckles.', ['venom', 'storm', 'dawn']),
  special('wyrmbane', 'mail', 'kingsguard', 5, 'The Wyrmspine: harness of dragon bone and silver, a winged helm, shoulders like open jaws.', ['silver', 'dawn', 'storm']),
];

// ── Weapons ─────────────────────────────────────────────────────────────────────

/** How well a weapon is made. A weapon's style is `<type>_<make>`. */
export type Make = 'crude' | 'plain' | 'fine' | 'ornate' | 'runed' | 'exalted';
export const MAKES: readonly Make[] = ['crude', 'plain', 'fine', 'ornate', 'runed', 'exalted'];
const WOOD_AND_IRON = ['rust', 'iron', 'walnut'], GOOD_STEEL = ['iron', 'bronze', 'steel', 'verdigris'], RICH_STEEL = ['steel', 'silver', 'gold', 'crimson', 'blackiron'];
const MAKE_COLOURS: readonly (readonly string[])[] = [WOOD_AND_IRON, ['iron', 'bronze', 'walnut'], GOOD_STEEL, RICH_STEEL, LIT, LIT];
const WEAPONS: Readonly<Record<WeaponType, readonly [string, string, string, string, string, string]>> = {
  sword: ['Notched, no guard to speak of, grip wound with cord.', 'Straight blade, plain cross guard.', 'Fuller, curved guard, a proper pommel.', 'Broad engraved blade, guard with a device.', 'Runes in the fuller, swept guard.', 'Blade of light in a frame of steel, winged guard.'],
  axe: ['A wood axe with a cracked haft.', 'One bearded blade.', 'Bearded blade and a spike behind, bound haft.', 'Crescent blade with cut-outs.', 'Double bite, runes round the eye.', 'Two crescents that burn at the edge.'],
  mace: ['A knotted club with nails.', 'An iron ball on a stick.', 'Six flanges.', 'Flanged head with a crown, chased grip.', 'Head like a lantern with something in it.', 'A small sun held by eight claws.'],
  dagger: ['A kitchen knife.', 'Leaf blade, plain hilt.', 'Slim double edge, ring guard.', 'Waved blade, jewel in the pommel.', 'Rune blade, guard like horns.', 'A splinter of light with a hilt.'],
  wand: ['A stick somebody has carved.', 'Turned wood, a copper cap.', 'Two woods twisted, a small stone.', 'Bone and silver, a cut stone in a claw.', 'A rod with rings that turn.', 'Three shards floating before a gold grip.'],
  bow: ['A bent branch and gut.', 'Plain longbow, leather grip.', 'Recurved, bound with sinew.', 'Laminated horn, metal tips.', 'Runes along both limbs, a sight ring.', 'Limbs like wings, a string of light.'],
  greatsword: ['A bar of iron with an edge.', 'Long straight blade, wide cross guard.', 'Hand and a half grip, side rings, fuller.', 'Broad blade with a step near the guard, engraved.', 'Flame-edged, runes to the point.', 'As tall as its bearer, split down the middle with light in the gap.'],
  greataxe: ['A felling axe on too long a haft.', 'One broad blade, iron-shod haft.', 'Two uneven blades, bound haft.', 'Two crescents and a spike.', 'Blades like wings, runes on the cheeks.', 'A wheel of an axe with fire in the hub.'],
  maul: ['A log with a hole through it.', 'An iron block on a pole.', 'Hammer face and a beak.', 'A carved stone head bound in bronze.', 'Runes on both faces, light in the cracks.', 'A piece of a mountain, held together by gold.'],
  staff: ['A walking stick.', 'Straight ash, iron foot, a knot of roots on top.', 'A forked head holding a rough stone.', 'A crescent head with a cut stone hanging in it.', 'Rune rings round a floating stone.', 'A crown of branches or wings round a star.'],
  shield: ['Planks and rope.', 'Round, iron boss and rim.', 'Heater shield with a painted field.', 'Tall, engraved rim, a raised device.', 'Plates round a rune heart.', 'A wall with a face, light behind its eyes.'],
  offblade: ['Half a pair of shears.', 'A short curved knife with a knuckle bow.', 'A parrying dagger with long quillons.', 'A sword breaker, toothed on one side.', 'Three-pointed, springs open.', 'A mirror of the sword it goes with, made of light.'],
  orb: ['A river stone on a thong.', 'Cloudy glass in a leather cup.', 'Clear glass with smoke in it, a ring to hold it.', 'Cut crystal in a silver hand.', 'A sphere with a turning rune band.', 'A small storm, fire or star that follows the hand.'],
  tome: ['Loose pages between boards.', 'A prayer book with a strap.', 'Thick, brass corners.', 'Chained shut, a jewel on the cover.', 'Open, its letters lit.', 'Pages that turn by themselves and drift out.'],
  quiver: ['A sack with arrows in it.', 'Plain leather tube.', 'Tooled leather, a side pocket.', 'Hard case with metal bands.', 'Runes round the mouth, fletching that glows.', 'A frame of bone or wings, the arrows made of light.'],
};
const plainWeapons = (Object.keys(WEAPONS) as WeaponType[]).flatMap((t) => MAKES.map((m, i): StyleDef => ({ id: `${t}_${m}`, kind: t, band: i as Band, note: WEAPONS[t][i]!, palettes: MAKE_COLOURS[i]! })));

const NAMED_WEAPONS: readonly StyleDef[] = [
  // Off the battlefield (frontline/gear/arms.ts)
  ...MAKES.map((m, i) => special(`crossbow_${m}`, 'bow', i === 0 ? 'bow_crude' : `crossbow_${MAKES[i - 1]}`, i as Band, ['A sawn-off beam, a cart spring and a door bolt.', 'A plain stock, a steel bow, a stirrup for the boot.', 'A bound stock, broad limbs, a crank at the side.', 'Engraved side plates, limbs of horn and steel.', 'Runes along the groove. It is never quite still.', 'A siege engine for one, and it glows where the bolt lies.'][i]!, MAKE_COLOURS[i]!)),
  special('maul_brute', 'maul', 'maul_crude', 1, 'A boulder on a young tree, held on with chain. It was made for somebody twice as big.', ['iron']),
  // Briarvale
  special('greatsword_hollow', 'greatsword', 'greatsword_fine', 2, 'The Hollow King\'s own: a green-black blade with a hole where the heart of it was.', ['verdigris']),
  special('shield_hollow', 'shield', 'shield_fine', 2, 'A coffin lid with a handle.', ['verdigris']),
  special('staff_brood', 'staff', 'staff_fine', 2, 'Eight thin legs closed round a clutch of eggs.', ['bone', 'venom']),
  special('bow_redsash', 'bow', 'bow_fine', 2, 'Good yew, stolen, with a red sash tied under the grip.', ['crimson']),
  special('maul_tallow', 'maul', 'maul_fine', 1, 'A powder keg on a pole. The candles on it still burn.', ['ochre']),
  // The Drowned Abbey
  special('mace_bell', 'mace', 'mace_fine', 2, 'The clapper of the abbey\'s bell.', ['verdigris']),
  special('staff_crozier', 'staff', 'staff_ornate', 2, 'A crozier with a drowned lamp in the crook.', ['tide']),
  special('bow_driftwood', 'bow', 'bow_ornate', 2, 'Driftwood, white as bone, strung like a harp.', ['bone', 'tide']),
  special('shield_door', 'shield', 'shield_ornate', 2, 'The abbey\'s door, or enough of it. The knocker is a face.', ['verdigris', 'tide']),
  special('tome_psalter', 'tome', 'tome_ornate', 2, 'A psalter that drips.', ['tide']),
  // Far country
  special('sword_kingsun', 'sword', 'sword_runed', 3, 'A curved bronze blade with a sun for a guard.', ['gold']),
  special('dagger_sting', 'dagger', 'dagger_ornate', 3, 'A scorpion\'s sting, set in bronze.', ['venom']),
  special('greataxe_winter', 'greataxe', 'greataxe_runed', 4, 'Black iron with a hand\'s breadth of ice for an edge.', ['frost']),
  special('staff_nightfall', 'staff', 'staff_runed', 4, 'A dead branch round a piece of dark.', ['gloam']),
  special('bow_harrow', 'bow', 'bow_runed', 4, 'Antlers. The string is somebody\'s hair.', ['gloam']),
  special('maul_furnace', 'maul', 'maul_exalted', 5, 'An anvil from the Cinderlands. The core never went out.', ['ember']),
  special('greatsword_dawn', 'greatsword', 'greatsword_exalted', 5, 'White gold and morning light.', ['dawn']),
  special('staff_stormcrown', 'staff', 'staff_exalted', 5, 'A lightning-struck pine that has not finished being struck.', ['storm']),
  special('bow_wyrmgut', 'bow', 'bow_exalted', 5, 'The ribs of a drake, and the rest of it for a string.', ['ember', 'venom']),
  special('shield_wyrmhead', 'shield', 'shield_exalted', 5, 'The front of a dragon.', ['blood', 'silver']),
];

const JEWELS: readonly StyleDef[] = [
  { id: 'jewel', kind: 'jewel', band: 0, note: 'Never seen on the body. For its icon.', palettes: ['iron', 'bronze', 'silver', 'gold', 'verdigris', ...LIT] },
];

export const STYLES: Readonly<Record<string, StyleDef>> = Object.fromEntries([...CLOTHES, ...plainWeapons, ...NAMED_WEAPONS, ...JEWELS].map((s) => [s.id, s]));
/** The six families of an armour class or of cloaks, or the six makes of a weapon, ragged first. */
export const familiesOf = (kind: StyleKind): readonly StyleDef[] => PLAIN[kind];
const PLAIN = Object.values(STYLES).reduce((m, s) => { if (!s.like) (m[s.kind] ??= []).push(s); return m; }, {} as Record<StyleKind, StyleDef[]>);

/** How a weapon of this make looks: by what it is, where that has a look of its own, else by its kind. */
export const weaponStyle = (b: { id: string; weapon?: WeaponType }, band: Band): StyleDef => STYLES[`${b.id}_${MAKES[band]}`] ?? STYLES[`${b.weapon}_${MAKES[band]}`]!;

const PLACE: Readonly<Partial<Record<ItemSlot, string>>> = { twohand: 'mainhand' };
export const lookKey = (slot: ItemSlot, style: string, palette: string): string => `${PLACE[slot] ?? slot}/${style}/${palette}`;

export interface LookInfo { slot: string; style: StyleDef; palette: Palette; paletteId: string }
/** What to draw when a style is not known: something of the same place that is never wrong. */
const FALLBACK: Readonly<Record<string, string>> = { back: 'traveller', mainhand: 'sword_plain', offhand: 'shield_plain', neck: 'jewel', finger: 'jewel', trinket: 'jewel' };
/** Never fails: whatever it does not know becomes the plain thing for that place. */
export function describeLook(look: string): LookInfo {
  const [slot = 'chest', id = '', pid = ''] = look.split('/');
  const style = (Object.hasOwn(STYLES, id) ? STYLES[id] : undefined) ?? STYLES[FALLBACK[slot] ?? 'wayfarer']!;
  const paletteId = Object.hasOwn(PALETTES, pid) ? pid : style.palettes[0]!;
  return { slot, style, palette: PALETTES[paletteId]!, paletteId };
}

/** What others see of somebody's gear: slot → look. */
export function visibleGear(gear: WornGear): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of LOOK_SLOTS) { const i = gear[s]; if (i) out[s] = i.look; }
  return out;
}
