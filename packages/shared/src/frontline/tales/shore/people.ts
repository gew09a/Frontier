import { CAMP_FOLK } from '../../camp.ts';
import type { PersonRow } from '../people.ts';
import { CAMP_LIFE, CAMP_SAYS } from './camp.ts';
import { BELLOWS, BOUGH, BRIDGE, LANTERN, MEADOW, SEAT, STAIR, THRESHOLD, WINDGATE } from './nodes.ts';

/** Who has a name on the Saltmouth Coast. Those before the portal stand in camp.ts. */
const camp: PersonRow[] = CAMP_FOLK.map(({ id, name, title, look, lines, x, z, yaw }) => ({ id, name, title, look, lines, node: THRESHOLD, at: { x, z, yaw }, ...((id as string) === 'front:captain' ? { leads: true as const } : {}), ...((id as string) === 'front:widower' ? { seen: { not: ['tale:shore:goat'] } } : {}), ...(CAMP_SAYS[id] ? { says: CAMP_SAYS[id]! } : {}) }));

export const SHORE_PEOPLE: readonly PersonRow[] = [
  ...camp, ...CAMP_LIFE,
  // ── Gull Stair ──
  { id: 'shore:rook', name: 'Rook', title: 'Scout', look: 'folk_trapper', node: STAIR, at: 'banner', scout: true,
    lines: ['I can see their patrols from here.'] },
  { id: 'shore:marn', name: 'Marn Askew', title: 'Steward', look: 'folk_reeve', node: STAIR, at: 'board', leads: true,
    lines: ['We need more people here if we\'re going to hold the fort.'] },
  { id: 'shore:dob', name: 'Dob Tarrow', title: 'Miner', look: 'folk_miner', node: STAIR, at: 'workshop',
    lines: ['There\'s good stone in these cliffs.'] },
  { id: 'shore:sparr', name: 'Mary Sparr', title: 'Farmer', look: 'folk_farmwife', node: STAIR, at: 'shrine',
    lines: ['I sell fresh eggs, if you want some.'] },
  { id: 'shore:ida', name: 'Sergeant Ida Crumb', title: 'Sergeant', look: 'folk_sergeant_f', node: STAIR, at: 'barracks',
    lines: ['My soldiers could use better armor.'] },
  // ── Red Meadow ──
  { id: 'shore:wil', name: 'Wil Harper', title: 'Scout', look: 'folk_warden_m', node: MEADOW, at: 'banner', scout: true,
    lines: ['Stay out of the tall grass.'] },
  { id: 'shore:nessa', name: 'Nessa Coyle', title: 'Tanner', look: 'folk_farmwife', node: MEADOW, at: 'board', leads: true,
    lines: ['Bring me hides and I can make leather.'] },
  { id: 'shore:amery', name: 'Brother Amery', title: 'Monk', look: 'folk_monk', node: MEADOW, at: 'shrine',
    lines: ['May you be safe on the road.'] },
  { id: 'shore:orrin', name: 'Hob Orrin', title: 'Drover', look: 'folk_farmer', node: MEADOW, at: 'workshop',
    lines: ['I had a herd of my own before the war.'] },
  // ── The Bellows ──
  { id: 'shore:ash', name: 'Ash Merrin', title: 'Scout', look: 'folk_huntress', node: BELLOWS, at: 'banner', scout: true,
    lines: ['The Vhar at the mill never stop working.'] },
  { id: 'shore:gudrun', name: 'Gudrun Pell', title: 'Blacksmith', look: 'folk_armorer', node: BELLOWS, at: 'workshop', leads: true,
    lines: ['Bring me ore and I can put these forges to use.'] },
  { id: 'shore:vetch', name: 'Corporal Vetch', title: 'Soldier', look: 'folk_corporal', node: BELLOWS, at: 'board',
    lines: ['All quiet for now.'] },
  { id: 'shore:tib', name: 'Tib', title: '', look: 'folk_child', node: BELLOWS, at: 'shrine',
    lines: ['I carry water for the smiths.'] },
  // ── Underbough ──
  { id: 'shore:perrin', name: 'Perrin Loe', title: 'Scout', look: 'folk_trapper', node: BOUGH, at: 'banner', scout: true,
    lines: ['There are guards on every side of the quarry.'] },
  { id: 'shore:wat', name: 'Wat Hollin', title: 'Woodcutter', look: 'folk_miner', node: BOUGH, at: 'workshop', leads: true,
    lines: ['We work from sunrise to sunset.'] },
  { id: 'shore:bryony', name: 'Bryony Ashe', title: 'Herbalist', look: 'folk_farmwife', node: BOUGH, at: 'shrine',
    lines: ['There are good herbs in the forest.'] },
  { id: 'shore:sela', name: 'Sela Dray', title: 'Hunter', look: 'folk_huntress', node: BOUGH, at: 'board',
    lines: ['Plenty of game around here. Watch out for the wolves.'] },
  // ── Longbridge ──
  { id: 'shore:finn', name: 'Finn Ottery', title: 'Scout', look: 'folk_fisher', node: BRIDGE, at: 'banner', scout: true,
    lines: ['The Vhar check everybody who crosses the bridge.'] },
  { id: 'shore:osric', name: 'Osric Tull', title: 'Steward', look: 'folk_reeve_m', node: BRIDGE, at: 'board', leads: true,
    lines: ['The bridge is open. Watch your step.'] },
  { id: 'shore:maud', name: 'Maud Tull', title: 'Miller', look: 'folk_innkeeper', node: BRIDGE, at: 'workshop',
    lines: ['As soon as we have grain, we\'ll have bread.'] },
  { id: 'shore:ilse', name: 'Ilse Harbin', title: 'Farmer', look: 'folk_grocer', node: BRIDGE, at: 'yard',
    lines: ['My husband should be here soon.'] },
  { id: 'shore:harbin', name: 'Old Harbin', title: 'Farmer', look: 'folk_farmer', node: BRIDGE, at: 'yard', shift: [1.8, 0.6], seen: { by: ['tale:shore:goat'] },
    lines: ['It\'s good to be back with my wife.'] },
  // ── Windgate ──
  { id: 'shore:lookout6', name: 'Bess Barrow', title: 'Scout', look: 'folk_warden', node: WINDGATE, at: 'banner', scout: true,
    lines: ['Hold on to your hat. It\'s windy up here.'] },
  { id: 'shore:steward6', name: 'Alder Garth', title: 'Steward', look: 'folk_reeve_m', node: WINDGATE, at: 'board', leads: true,
    lines: ['The miners start work at dawn.'] },
  { id: 'shore:enoch', name: 'Enoch Starling', title: 'Monk', look: 'folk_monk', node: WINDGATE, at: 'shrine',
    lines: ['You can hear the wind in the old mine shafts.'] },
  // ── Cold Lantern ──
  { id: 'shore:lookout7', name: 'Yorick Inkpen', title: 'Scout', look: 'folk_warden_m', node: LANTERN, at: 'banner', scout: true,
    lines: ['I\'ve written down everything I saw here.'] },
  { id: 'shore:steward7', name: 'Lotte Hythe', title: 'Steward', look: 'folk_corporal_f', node: LANTERN, at: 'board', leads: true,
    lines: ['It\'s a quiet village now that the Vhar are gone.'] },
  { id: 'shore:marigold', name: 'Marigold Tansey', title: 'Herbalist', look: 'folk_farmwife', node: LANTERN, at: 'workshop',
    lines: ['I sell herbs for fever and for wounds.'] },
  // ── The High Seat ──
  { id: 'shore:steward8', name: 'Orla Ashdown', title: 'Steward', look: 'folk_reeve', node: SEAT, at: 'board', leads: true,
    lines: ['There is still a lot to repair in this fortress.'],
    says: { far: ['We hold {place} as well now.'] } },
  { id: 'shore:lookout8', name: 'Dessa Yarrow', title: 'Scout', look: 'folk_trapper_f', node: SEAT, at: 'banner', scout: true,
    lines: ['I\'ve never seen walls like these.'] },
  { id: 'shore:cyril', name: 'Cyril Bunce', title: 'Scholar', look: 'folk_peddler', node: SEAT, at: 'shrine',
    lines: ['These walls are older than the Vhar empire.'] },
];
