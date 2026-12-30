import type { LandGoods } from './types.ts';

/** What the Far Shore gives. Ids are saved with people's stores: never rename one. */
export const SHORE_GOODS: LandGoods = {
  land: 'shore', countries: ['f_strand', 'f_longgrass', 'f_bellows', 'f_underbough', 'f_shoulder', 'f_seat', 'f_teeth', 'f_fen', 'f_falls', 'f_drums', 'f_steps'],
  also: { f_strand: ['red_flax'], f_teeth: ['strand_iron', 'wreck_oak'], f_fen: ['red_flax', 'wreck_oak'], f_falls: ['bellows_iron', 'bough_wood', 'gale_pine'], f_drums: ['gate_iron', 'lantern_silk'], f_steps: ['gale_pine', 'lantern_silk', 'bark_cotton'], f_longgrass: ['strand_iron'] },
  best: 'On their captains and warlords, on beasts nobody comes home from, and a little of it round the High Seat',
  old: [
    { id: 'grandfather_salt', in: 'f_strand', has: 'salt_horn', draft: { name: 'Old Salt Golem', title: 'Was Here Before the Sea', kind: 'brute', rank: 'elite', body: 'ram', scale: 1.55, tint: ['#d6d2c4', 0.55], abilities: ['e_trample', 'e_heavy_blow'] } },
    { id: 'red_crown', in: 'f_longgrass', has: 'crown_point', draft: { name: 'Red Crab King', title: 'One Sees It Twice', kind: 'swift', rank: 'elite', body: 'elder_stag', scale: 1.3, tint: ['#a13a22', 0.5], abilities: ['e_trample', 'e_lunge'] } },
    { id: 'slagtooth', in: 'f_bellows', has: 'split_tusk', draft: { name: 'Slagtooth', title: 'Has Eaten a Bellows', kind: 'brute', rank: 'elite', body: 'boar', scale: 1.7, tint: ['#3a2622', 0.6], abilities: ['e_boar_charge', 'e_ground_slam'] } },
    { id: 'nobodys_bear', in: 'f_underbough', has: 'bread_paw', draft: { name: 'Old Black Bear', title: 'They Leave Bread Out for It', kind: 'brute', rank: 'elite', body: 'bear', scale: 1.45, tint: ['#3f4a34', 0.5], abilities: ['e_maul_swipe', 'e_ground_slam'] } },
    { id: 'last_ledge', in: 'f_shoulder', has: 'ledge_claw', draft: { name: 'Old Mountain Ram', title: 'There Were Two of Them', kind: 'swift', rank: 'elite', body: 'gloam_stalker', scale: 1.4, tint: ['#c4ccd6', 0.5], abilities: ['e_pounce', 'e_rend', 'e_maul_swipe'] } },
    { id: 'ninth_hound', in: 'f_seat', has: 'ninth_ear', draft: { name: 'Hound Alpha', title: 'It Did Not Come When Called', kind: 'swift', rank: 'elite', body: 'greymaw', scale: 1.4, tint: ['#6b1f1c', 0.45], abilities: ['e_pounce', 'e_maul_swipe', 'e_hamstring'] } },
    { id: 'fullstop', in: 'f_teeth', has: 'split_tusk', draft: { name: 'Old Tusker', title: 'Nobody Has Finished Telling It', kind: 'brute', rank: 'elite', body: 'boar', scale: 1.6, tint: ['#e4ddd2', 0.6], abilities: ['e_boar_charge', 'e_heavy_blow'] } },
    { id: 'sunk_cost', in: 'f_fen', has: 'bread_paw', draft: { name: 'Reef Horror', title: 'Has Come Up Again', kind: 'brute', rank: 'elite', body: 'bear', scale: 1.5, tint: ['#5a6238', 0.6], abilities: ['e_maul_swipe', 'e_ground_slam'] } },
    { id: 'wet_crown', in: 'f_falls', has: 'crown_point', draft: { name: 'Marsh Stag', title: 'Drinks Where It Falls', kind: 'swift', rank: 'elite', body: 'elder_stag', scale: 1.35, tint: ['#5f8a98', 0.5], abilities: ['e_trample', 'e_lunge'] } },
    { id: 'offbeat', in: 'f_drums', has: 'ninth_ear', draft: { name: 'Old Drum Ox', title: 'They Have Stopped Drumming for Him', kind: 'swift', rank: 'elite', body: 'greymaw', scale: 1.45, tint: ['#8a4a34', 0.5], abilities: ['e_pounce', 'e_rend', 'e_hamstring'] } },
    { id: 'rent_day', in: 'f_steps', has: 'ledge_claw', draft: { name: 'Hill Ogre Chief', title: 'Comes Round Every Terrace Once', kind: 'swift', rank: 'elite', body: 'gloam_stalker', scale: 1.4, tint: ['#9a9248', 0.5], abilities: ['e_pounce', 'e_rend', 'e_maul_swipe'] } },
  ],
  rows: {
    metal: [
      ['strand_iron', 'Strand Iron', 'Strand', 'f_strand', 'hp', ['iron', 'rust', 'soot'], 'Heavy, honest, and full of sand.', 'It lies in the cliff in lumps, and the sea has started on it already. We were quicker.'],
      ['bellows_iron', 'Bellows Iron', 'Bellows', 'f_bellows', 'power', ['blackiron', 'soot', 'iron'], 'It has been hot before, and remembers how.', 'The ground there does half the smith\'s work. The other half is getting it past the people who live on it.'],
      ['gate_iron', 'Gate Iron', 'Gatewrought', 'f_shoulder', 'guard', ['steel', 'blackiron', 'iron'], 'Nothing has gone through it yet.', 'Out of the rock their gates are hung in. One understands why they did not bother with locks.'],
      ['seat_iron', 'Seat Iron', 'High Seat', 'f_seat', 'crit', ['crimson', 'gold', 'blackiron'], 'It rings when nobody touches it.', 'Eight people in this whole land were allowed to wear it. We are not asking.'],
    ],
    timber: [
      ['wreck_oak', 'Black Fir', 'Fir', 'f_strand', 'hp', ['walnut', 'iron', 'rust'], 'It bends for nobody, and least of all for the wind.', 'It stands all round the portal, and some of it lies about already. The slim ones come down for anybody with an axe.'],
      ['bough_wood', 'Boughwood', 'Boughwood', 'f_underbough', 'power', ['walnut', 'bronze', 'verdigris'], 'One branch, and six people to carry it.', 'What a tree of that size calls a twig. It came down in the night and nobody slept after that.'],
      ['gale_pine', 'Gale Pine', 'Gale Pine', 'f_shoulder', 'haste', ['steel', 'bronze', 'walnut'], 'It would rather be moving.', 'It grows in the wind up there, bent double. Cut it, and it straightens. Stand back.'],
      ['oath_ash', 'Oath Ash', 'Oath Ash', 'f_seat', 'crit', ['crimson', 'gold', 'silver'], 'They swear by it. Now so do we.', 'From the grove where their lords are made. Every trunk has a name cut into it, and we cannot read any of them.'],
    ],
    fibre: [
      ['red_flax', 'Red Flax', 'Flaxen', 'f_longgrass', 'hp', ['russet', 'wine', 'undyed'], 'Rough, warm, and the wrong colour.', 'The red in the grass. It washes out after a week, if you get a week.'],
      ['bark_cotton', 'Bark Cotton', 'Barkspun', 'f_underbough', 'spirit', ['forest', 'teal', 'moss'], 'Soft as moss, because it is.', 'It hangs off the great trees in sheets. They wrap their children in it. It is very good.'],
      ['lantern_silk', 'Lantern Silk', 'Lanternspun', 'f_shoulder', 'haste', ['midnight', 'teal', 'silver'], 'Holds a little light, even folded.', 'Something spins it across the tarn at night. We have only ever found the silk.'],
      ['banner_thread', 'Banner Thread', 'Bannerspun', 'f_seat', 'crit', ['crimson', 'gold', 'midnight'], 'It was a warlord\'s colours. It still thinks so.', 'Unpicked, one thread at a time, from something they would have died for. Most of them did.'],
    ],
    hide: [
      ['grass_hide', 'Long Grass Hide', 'Grasshide', null, 'hp', ['walnut', 'russet', 'dun'], 'Better than a blanket.', 'From something that lived in the high grass until it met us.'],
      ['hound_hide', 'War Hound Hide', 'Houndhide', null, 'haste', ['soot', 'walnut', 'slate'], 'Tight, and it still wants to run.', 'They breed them for the march. It has the marks of a harness on it.'],
      ['shoulder_hide', 'Shoulder Hide', 'Shoulderhide', null, 'guard', ['slate', 'soot', 'bronze'], 'Wind does not get through. Little else does.', 'What lives up there has a coat for a reason.'],
      ['horned_hide', 'Horned Hide', 'Hornhide', null, 'crit', ['wine', 'bronze', 'gold'], 'Nobody was meant to have this.', 'Off one of the old ones. There are scars in it from people who were here before us.'],
    ],
  },
};
