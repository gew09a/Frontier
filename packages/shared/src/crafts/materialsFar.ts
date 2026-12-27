import type { RegionId } from '../continent/api.ts';
import type { Family, MaterialDef } from './types.ts';

/**
 * What the countries beyond Hollowdown have: a metal, a timber and a fibre each, and nine hides that go by how strong the beast was.
 * Two countries that people reach at the same time stand on the same step, with other colours and another lean: which of them one
 * works in is a matter of taste and of the way one takes, never of being better. Ids are for ever.
 */
type Row = readonly [id: string, name: string, word: string, lean: MaterialDef['lean'], palettes: readonly string[], good: string, desc: string];
const of = (region: RegionId | null, ilvl: number, needs: number, family: Family, [id, name, word, lean, palettes, good, desc]: Row): MaterialDef => ({ id, name, family, word, region, ilvl, needs, lean, palettes, good, desc });
const country = (region: RegionId, ilvl: number, needs: number, metal: Row, timber: Row, fibre: Row): MaterialDef[] => [of(region, ilvl, needs, 'metal', metal), of(region, ilvl, needs, 'timber', timber), of(region, ilvl, needs, 'fibre', fibre)];

export const FAR_MATERIALS: readonly MaterialDef[] = [
  // ── From level 12 ──
  ...country('sallowfen', 16, 13,
    ['sunk_iron', 'Sunk Iron', 'Sunk Iron', 'hp', ['verdigris', 'iron', 'blackiron'], 'It has stopped rusting. There was nothing left to rust.', 'Hinges, kettles, an anchor, all grown into one lump in the peat. What comes to rest belongs to whoever finds it.'],
    ['bog_oak', 'Bog Oak', 'Bog Oak', 'power', ['iron', 'verdigris', 'blackiron'], 'Black through and through, and hard as a door.', 'It went under before anybody had a name for the place. It has come up without a complaint.'],
    ['long_reed', 'Long Reed', 'Reed', 'spirit', ['teal', 'ochre', 'bone'], 'Light, and keeps the wet out.', 'Nobody in the fen will cut one short. Ask them why and they look at your boots.']),
  ...country('elderwood', 16, 13,
    ['root_iron', 'Root Iron', 'Root Iron', 'haste', ['bronze', 'iron', 'verdigris'], 'Springs back.', 'The roots push it up, a thumb\'s width in a year. What lies on top has been let go of.'],
    ['given_yew', 'Given Yew', 'Yew', 'crit', ['bronze', 'iron', 'verdigris'], 'Bends further than you would dare.', 'It came down by itself. In Rootholm they ask you twice whether it did.'],
    ['wood_silk', 'Wood Silk', 'Silk', 'haste', ['forest', 'plum', 'bone'], 'Weighs nothing, and does not tear.', 'Off trees that the spiders have bandaged and are done with. It is clean, mostly.']),
  // ── From level 16 ──
  ...country('skerrow', 20, 17,
    ['gull_iron', 'Gull Iron', 'Gull Iron', 'guard', ['steel', 'iron', 'verdigris'], 'Salt does nothing to it.', 'White on the outside, because of the birds. One scrapes for a while before one gets to the iron.'],
    ['mast_pine', 'Mast Pine', 'Pine', 'haste', ['steel', 'bronze', 'verdigris'], 'Straight for the whole of its length.', 'It was a mast, and it came ashore on a Thursday. The rope marks polish out.'],
    ['roof_hemp', 'Roof Hemp', 'Hemp', 'hp', ['bone', 'midnight', 'teal'], 'Holds on.', 'Grown for the ropes that go over the roofs. It has never been asked to be a shirt before.']),
  ...country('dawnreach', 20, 17,
    ['levy_iron', 'Levy Iron', 'Levy Iron', 'power', ['steel', 'crimson', 'iron'], 'Good, plain, and paid for by somebody else.', 'Dug for the army and stamped for the army. The army has not sent for it in three years.'],
    ['quay_walnut', 'Quay Walnut', 'Walnut', 'crit', ['bronze', 'steel', 'iron'], 'Takes a fine edge and a fine polish.', 'Planted along the water for the best chairs in the city. There have been fewer dinners.'],
    ['shirt_cotton', 'Shirt Cotton', 'Cotton', 'spirit', ['midnight', 'wine', 'plum'], 'Soft, and white if you keep it so.', 'It was meant to be somebody\'s last clean shirt. There are fields of it, and nobody to wear them.']),
  // ── From level 20 ──
  ...country('highmarch', 24, 21,
    ['skarn_iron', 'Skarn Iron', 'Skarn Iron', 'guard', ['steel', 'bronze', 'blackiron'], 'Does not give.', 'From under Craghollow. There is no song about it, and the roof stayed up.'],
    ['lean_birch', 'Leaning Birch', 'Birch', 'haste', ['steel', 'bronze', 'silver'], 'Quick to come round.', 'It has leant on the wind since it was a twig. Even cut, it is not quite straight about that.'],
    ['clan_wool', 'Clan Wool', 'Clan Wool', 'hp', ['forest', 'midnight', 'wine'], 'Thick as a wall and warmer.', 'Combed off the thorns after nine cows. Both clans say whose cows they are.']),
  // ── From level 24 ──
  ...country('amberveldt', 28, 25,
    ['burnt_ore', 'Burnt Ore', 'Burnt Iron', 'crit', ['bronze', 'gold', 'crimson'], 'Fired once already, by the grass.', 'The fire goes over it every so many years. By now half the smelting has been done.'],
    ['queue_thorn', 'Queue Thorn', 'Thornwood', 'power', ['gold', 'crimson', 'steel'], 'Dense, and it wants to be a club.', 'Whatever stands in one place long enough out here grows thorns. This has been waiting a while.'],
    ['amber_grass', 'Amber Grass', 'Amber Grass', 'haste', ['ochre', 'wine', 'gold'], 'Dry, light, and it whispers.', 'Chest high, and it lies down if one lets it. Keep it away from a candle.']),
  ...country('jadewater', 28, 25,
    ['river_jade', 'River Jade', 'Jade', 'guard', ['gold', 'bronze', 'steel'], 'Tough. It rings when it is struck, and that is all.', 'Washed out of the hills by more rain than anybody ordered. The green goes right through.'],
    ['rain_teak', 'Rain Teak', 'Teak', 'hp', ['gold', 'crimson', 'steel'], 'Has forgotten how to rot.', 'It has been wet for two hundred years and has got used to it. One bores it, one does not split it.'],
    ['step_ramie', 'Step Ramie', 'Ramie', 'spirit', ['forest', 'teal', 'gold'], 'Dries while you wear it.', 'It grows between the steps of the temples, where somebody used to weed.']),
  // ── From level 28 ──
  ...country('sunscar', 32, 29,
    ['pan_copper', 'Pan Copper', 'Pan Copper', 'power', ['gold', 'crimson', 'blackiron'], 'Hot by noon, and still warm at night.', 'It comes up green round the edge of the salt. One owes nothing for it, which makes people here uneasy.'],
    ['thirst_acacia', 'Thirst Acacia', 'Acacia', 'crit', ['gold', 'blackiron', 'crimson'], 'So hard that it spoils the saw.', 'Nine fathoms of root for one of tree. Whoever cuts it finds out what his axe is worth.'],
    ['court_flax', 'Court Flax', 'Court Linen', 'hp', ['bone', 'ochre', 'gold'], 'Cool at noon. It was made for lying in.', 'Sown for wrapping kings. There are no more kings, and nobody has told the flax.']),
  // ── From level 32 ──
  ...country('frostmere', 36, 33,
    ['blue_iron', 'Blue Iron', 'Blue Iron', 'guard', ['frost', 'steel', 'storm'], 'Never quite warm.', 'It lay under ice that had never gone out. Now the ice has, and here it is.'],
    ['door_larch', 'Door Larch', 'Larch', 'hp', ['frost', 'storm', 'tide'], 'Keeps things on their own side.', 'Every door in Hearthmere was made of this. Do not carry it through the town.'],
    ['trail_wool', 'Trail Wool', 'Mammoth', 'hp', ['frost', 'midnight', 'storm'], 'One needs half of what one thinks.', 'What the mammoths leave on the bushes. The Afterfolk do not mind, as long as one stays behind.']),
  // ── From level 36 ──
  ...country('gloamwood', 40, 37,
    ['dim_iron', 'Dim Iron', 'Dim Iron', 'haste', ['gloam', 'blackiron', 'venom'], 'It is there sooner than one sees it.', 'Hold a lamp to it and it is the lamp that looks worse for it.'],
    ['unlit_pine', 'Unlit Pine', 'Unlit Pine', 'spirit', ['gloam', 'venom', 'blood'], 'Full of light that nobody has taken.', 'It was never tapped, so all the resin is still in it. Take only what has fallen, they say.'],
    ['wick_cotton', 'Wick Cotton', 'Wick', 'power', ['gloam', 'plum', 'venom'], 'Catches at once.', 'Grown for lamps. Nobody here would think of wearing it, with what comes to a light.']),
  ...country('palewaste', 40, 37,
    ['court_silver', 'Court Silver', 'Silver', 'crit', ['frost', 'steel', 'storm'], 'Thin, bright, and very well behaved.', 'Spoons, once, for four hundred. The ice has pressed them into the rock.'],
    ['garden_lime', 'Garden Lime', 'Limewood', 'haste', ['frost', 'storm', 'dawn'], 'Carves like butter that has been outside.', 'Planted in two rows, for people to walk between after dinner. The guests are still at the table.'],
    ['rime_moss', 'Rime Moss', 'Rime Moss', 'hp', ['frost', 'midnight', 'storm'], 'Grey, soft, and full of air.', 'The only thing here that is growing. It does a finger in nine hundred years.']),
  // ── From level 40 ──
  ...country('cinderlands', 44, 41,
    ['mothers_iron', 'Mother\'s Iron', 'Cinder Iron', 'power', ['ember', 'blood', 'gold'], 'The volcano has done the hard part.', 'It ran out of Old Mother\'s side and set. People here say thank you when they break a piece off, and mean it.'],
    ['buried_oak', 'Buried Oak', 'Buried Oak', 'guard', ['ember', 'blood', 'dawn'], 'Charred outside, sound inside.', 'Roof beams and orchards, three days under the ash. The ash was warm. It has kept them well.'],
    ['fire_floss', 'Fire Floss', 'Floss', 'crit', ['ember', 'blood', 'gold'], 'Wash it in the fire.', 'It grows in threads out of the cracks, and does not burn. The salamanders line their beds with it.']),
  ...country('stormcrown', 44, 41,
    ['struck_iron', 'Struck Iron', 'Struck Iron', 'haste', ['storm', 'silver', 'frost'], 'It hums before the weather changes.', 'Everything up here has been hit by lightning once. This iron liked it.'],
    ['rod_pine', 'Rod Pine', 'Rod Pine', 'crit', ['storm', 'frost', 'dawn'], 'Split once, from top to bottom, and healed.', 'It stood on a ridge and took what was meant for the valley. One touches the ground before one cuts it.'],
    ['cloud_wool', 'Cloud Wool', 'Cloud Wool', 'spirit', ['storm', 'silver', 'frost'], 'It rises a little when one lets go.', 'The clouds are brought up in spring and sheared. What catches on the rocks is anybody\'s, if he can hold it down.']),
  // ── From level 44 ──
  ...country('wyrmspine', 48, 44,
    ['rib_iron', 'Rib Iron', 'Rib Iron', 'hp', ['dawn', 'gold', 'silver'], 'Heavy, and it remembers being alive.', 'The great dragon lay down across four hills and died, and what was in her blood went into the ground.'],
    ['smoke_juniper', 'Smoke Juniper', 'Juniper', 'power', ['dawn', 'ember', 'storm'], 'Smells of supper for years.', 'Low, twisted, and singed on one side: always the side the wyrms fly in from.'],
    ['sinew_grass', 'Sinew Grass', 'Sinew', 'haste', ['dawn', 'gold', 'storm'], 'Pull it. It pulls back.', 'It grows only where the great dragon lies, and as thick as string. Nobody asks what it lives on.']),
  ...country('riven', 48, 44,
    ['clear_iron', 'Clear Iron', 'Clear Iron', 'crit', ['tide', 'silver', 'storm'], 'One can nearly see through it.', 'It lies near the edge, and light goes straight through a thin piece. Nobody here has found a use for the shadow.'],
    ['tether_ash', 'Tether Ash', 'Tether Ash', 'guard', ['tide', 'storm', 'dawn'], 'Has a rope\'s patience.', 'Every tree near the edge has had a line round it for twenty-six years. It has grown into the wood.'],
    ['slack_hemp', 'Slack Hemp', 'Slack Hemp', 'spirit', ['tide', 'silver', 'storm'], 'It gives exactly as much as you do.', 'The ropes of the Riven are made of it. People there wish each other slack, and grow plenty.']),
  // ── What walks about, wherever it does ──
  ...([
    [16, 13, ['scarred_hide', 'Scarred Hide', 'Scarred Hide', 'hp', ['forest', 'walnut', 'teal'], 'Somebody has tried before you.', 'It has closed over an arrowhead. Leave it in, it does no harm there.']],
    [20, 17, ['winter_hide', 'Winter Hide', 'Winter Hide', 'haste', ['slate', 'wine', 'midnight'], 'Supple, for the weight of it.', 'Grown for a winter it had expected to see itself.']],
    [24, 21, ['bull_hide', 'Bull Hide', 'Bull Hide', 'guard', ['wine', 'soot', 'forest'], 'The knife goes round twice before it goes in.', 'Off something that never in its life went round anything.']],
    [28, 25, ['maned_hide', 'Maned Hide', 'Maned Hide', 'crit', ['bronze', 'wine', 'ochre'], 'Close, short, and it lies one way.', 'There is still grass in it. It had been lying in wait, and so had you.']],
    [32, 29, ['salted_hide', 'Salted Hide', 'Salted Hide', 'power', ['bronze', 'blackiron', 'ochre'], 'Half cured by the time you get to it.', 'Dust, salt, and sun, for years. A tanner would have charged for that.']],
    [36, 33, ['shaggy_hide', 'Shaggy Hide', 'Shaggy Hide', 'hp', ['frost', 'blackiron', 'midnight'], 'A coat already. It only wants sleeves.', 'One has to look for the animal in it. It was about half the size.']],
    [40, 37, ['grey_hide', 'Grey Hide', 'Grey Hide', 'haste', ['gloam', 'frost', 'blackiron'], 'It makes no noise at all.', 'It may have been another colour. It has been a long time without any light to say so.']],
    [44, 41, ['singed_hide', 'Singed Hide', 'Singed Hide', 'crit', ['ember', 'storm', 'blood'], 'Has been through worse than you.', 'Burnt on the outside, and the beast never noticed. Neither will you.']],
    [48, 44, ['elder_hide', 'Elder Hide', 'Elder Hide', 'power', ['dawn', 'storm', 'tide'], 'Nothing has ever gone through it. You went round.', 'Older than the road you came on. Fold it carefully, it has opinions about creases.']],
  ] as const).map(([ilvl, needs, row]) => of(null, ilvl, needs, 'hide', row)),
];
