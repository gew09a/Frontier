/**
 * What stands under somebody's name: his job in plain words, or nothing. Older tables carry little sentences there; the owner wants none of them (30 December).
 * A title that already is a plain job stays; for all others it follows from what the person does, and else from what he is dressed as.
 */
interface Somebody { readonly id?: string; readonly name?: string; readonly title: string; readonly look: string; readonly vendor?: unknown; readonly bank?: boolean; readonly trainer?: string; readonly inn?: boolean }
const JOBS = 'Trainer|Innkeeper|Weaponsmith|Blacksmith|Smith|Armou?rer|Merchant|Goods|Grocer|Quartermaster|Captain|Sergeant|Corporal|Commander|Scout|Healer|Priest|Priestess|Baker|Miller|Farmer|Fisher|Fisherman|Fishmonger|Hunter|Huntress|Trapper|Carter|Coachman|Groom|Stables|Steward|Reeve|Mayor|Elder|Guard|Warden|Watchman|Tanner|Tailor|Weaver|Cook|Butcher|Brewer|Carpenter|Mason|Miner|Forester|Woodcutter|Herbalist|Alchemist|Apothecary|Jeweler|Scribe|Librarian|Monk|Abbot|Pilgrim|Peddler|Pedlar|Postmaster|Harbor Master|Harbour Master|Ferryman|Shepherd|Drover|Beekeeper|Gardener|Potter|Cobbler|Roofer|Sexton|Crier|Mage|Ranger|Warrior|Novice|Apprentice|Storekeeper|Wayfarer';
const PLAIN = new RegExp(`^(?:(?:General|Town|Master|Warrior|Mage|Ranger|Village|Head|Royal) )?(?:${JOBS})(?: of the Watch)?$`);
const LOOKS: Readonly<Record<string, string>> = {
  sergeant: 'Sergeant', corporal: 'Soldier', smith: 'Blacksmith', armorer: 'Armorer', priestess: 'Healer', grocer: 'Merchant', innkeeper: 'Cook', farmer: 'Farmer', farmwife: 'Farmer', fisher: 'Fisherman', miner: 'Miner',
  trapper: 'Trapper', huntress: 'Hunter', carter: 'Carter', reeve: 'Steward', monk: 'Monk', warden: 'Guard', peddler: 'Peddler', knight: 'Knight', magister: 'Mage', guard: 'Guard',
};
/** The portal camp and whoever else is dressed as something he is not. */
const BY_HAND: Readonly<Record<string, string>> = {
  'shore:hollis': 'Registrar', 'shore:sorrel': 'Sawmill Owner', 'shore:kit': 'Stable Hand', 'shore:dorcas': 'Washerwoman', 'shore:edwin': 'Scholar', 'shore:lettice': 'Seamstress', 'shore:rufus': 'Lamplighter', 'shore:toby': 'Barber',
  'shore:nob': 'Guard', 'shore:rook': 'Scout', 'shore:nessa': 'Tanner', 'shore:gudrun': 'Blacksmith', 'shore:steward7': 'Steward', 'shore:lookout8': 'Lookout', 'shore:lookout7': 'Lookout', 'shore:lookout6': 'Lookout',
};
const cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
export function plainTitle(d: Somebody): string {
  if (d.look === 'quest_board') return '';
  // Whoever has to do with money over there is called after what one goes to him for (frontline/trade.ts).
  if (d.bank || String(d.vendor ?? '').startsWith('front:')) return d.title;
  const own = d.id ? BY_HAND[d.id] : undefined;
  if (own) return own;
  if (d.trainer) return d.trainer === 'all' ? 'Class Trainer' : `${cap(d.trainer)} Trainer`;
  if (/^Captain /.test(d.name ?? '')) return 'Captain';
  if (d.title === 'Stables') return 'Stable Master';
  if (PLAIN.test(d.title)) return d.title.replace('Armourer', 'Armorer').replace(/^Smith$/, 'Blacksmith').replace('Harbour', 'Harbor').replace('Pedlar', 'Peddler');
  if (d.inn) return 'Innkeeper';
  if (/^Stables\b/.test(d.title) || d.vendor === 'stables') return 'Stable Master';
  const look = LOOKS[d.look.replace(/^folk_/, '')] ?? '';
  return d.vendor ? (/smith|armorer/i.test(look) ? look : 'Merchant') : look;
}

/** What somebody in the Crossing says when there is nothing to do for him: one ordinary sentence. */
const LINES: Readonly<Record<string, readonly string[]>> = {
  Captain: ['Stay alert. The Vhar could attack at any time.', 'Talk to me when you\'re ready for the next assault.'], Sergeant: ['Keep your weapon ready.', 'Report to the captain if you see any Vhar near the camp.'], Soldier: ['All quiet for now.', 'Be careful out there.'], Guard: ['All quiet for now.', 'Stay close to the camp after dark.'], Lookout: ['I can see their patrols from here.'],
  Scout: ['Stay off the roads if you\'re alone. The Vhar patrol them.', 'I\'ll let you know if they move.'], Quartermaster: ['Bring me any materials you can spare. The camp needs them.'], Blacksmith: ['Need something repaired? Use the bench.', 'Bring me iron and I can show you what to make.'], Armorer: ['Good armor will keep you alive out there.'],
  Healer: ['Are you hurt? Let me take a look.', 'Take some potions with you.'], Carter: ['The wagons leave as soon as the road is clear.'], 'Stable Hand': ['The horses are fed and rested.'], Cook: ['There\'s food at the fire if you\'re hungry.'], Farmer: ['The soil here is good. We could live here, if they let us.', 'We lost everything on the other side.'],
  Miner: ['There\'s good stone here.'], Trapper: ['Plenty of game around here. Watch out for the wolves.'], Hunter: ['Plenty of game around here. Watch out for the wolves.'], Fisherman: ['The fishing is good along this shore.'], Steward: ['We need more people here if we\'re going to hold this place.'], Merchant: ['Take a look, if you need anything.'], Peddler: ['Take a look, if you need anything.'],
  Monk: ['May you be safe on the road.'], Registrar: ['I keep a list of everyone who came through the portal.'], Scholar: ['Nobody has ever described this country. There is a lot to learn.'], Seamstress: ['Bring me flax and I can make cloth.'], Lamplighter: ['I light the lamps at dusk.'], Barber: ['Need a haircut, or a wound stitched?'], Washerwoman: ['Leave your bloody clothes with me.'],
  Tanner: ['Bring me hides and I can make leather.'], Miller: ['As soon as we have grain, we\'ll have bread.'], 'Sawmill Owner': ['We\'ll need a lot of timber before winter.'],
};
export const plainLines = (job: string): readonly string[] => LINES[job] ?? ['Hello.', 'Good luck out there.'];
