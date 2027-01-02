import type { TradeId } from '../crafts/types.ts';
import type { ClassId } from '../data/types.ts';
import type { VendorId } from '../data/vendors.ts';
import type { RealmId, TaleId } from '../realm/ids.ts';
import type { Keeper, SignOf } from '../sense/doors.ts';
import type { PlaceId } from '../realm/tale.ts';
import { HORSES } from '../riding.ts';
import { AREAS, TOWN, type AreaId } from './terrain.ts';

/** Who lives in Briarvale. Quests refer to people by these ids (see data/tales.ts). */
export type ValePersonId =
  | 'alda' | 'hobb' | 'ysolde' | 'quillon' | 'tamsin' | 'borin' | 'greta' | 'posy' | 'nell' | 'wren' | 'pip'
  | 'odo' | 'marta' | 'jory' | 'hesk' | 'dunn' | 'elsbeth' | 'vane' | 'cassian' | 'silas' | 'bram'
  | 'dilys' | 'ambrose' | 'bet' | 'moll' | 'pym' | 'luddock' | 'hettie'
  | 'dog' | 'nine' | 'shirt' | 'dab' | 'cook' | 'boot' | 'boots' | 'nat' | 'sweep' | 'wilf' | 'halfpenny';
/** Everybody with a name, the people of the regions included (see realm/tables.ts). */
export type PersonId = ValePersonId | RealmId;

export type Service = 'trade' | /** What he keeps for people. */ 'bank' | 'train' | 'rest' | /** The coach. */ 'travel' | /** Straight to a dungeon: only on servers that take dev commands. */ 'delve' | /** Somebody who has to be taken somewhere: go now. */ 'lead' | /** His anvil, her bench. */ 'craft';
/** Body to draw. The client knows these ids; see render/characters. `_f` or `_m` behind it, where somebody is not what most of that trade are: folk_warden_m. */
export type Look =
  | 'folk_reeve' | 'folk_captain' | 'folk_sergeant' | 'folk_knight' | 'folk_magister' | 'folk_huntress' | 'folk_smith' | 'folk_armorer' | 'folk_innkeeper' | 'folk_grocer' | 'folk_priestess' | 'folk_child'
  | 'folk_farmer' | 'folk_farmwife' | 'folk_trapper' | 'folk_fisher' | 'folk_miner' | 'folk_warden' | 'folk_corporal' | 'folk_monk' | 'folk_peddler' | 'folk_carter'
  /** Whatever else the registry knows. */
  | (string & {});

export interface PersonDef {
  id: PersonId;
  name: string;
  title: string;
  look: Look;
  area: PlaceId;
  /** Worked out from the land when it is first asked for, outside Briarvale. Whoever lives in a cave has his x on its sheet (caves/under.ts): `trueX` says where that is. */
  readonly x: number; readonly z: number; readonly yaw: number;
  vendor?: VendorId;
  /** Keeps things for people: the same bank behind everybody who does (the second world). */
  bank?: true;
  /** Whose workshop is this: one can work there, and ask to be taught. */
  craft?: TradeId;
  trainer?: ClassId | 'all';
  inn?: boolean;
  coach?: boolean;
  /** Coaches between all the stables one has been to. */
  stable?: boolean;
  /** Work is posted here; nobody talks. */
  board?: boolean;
  /** Said when there is no quest to talk about; one of them each time. */
  lines: readonly string[];
  /** What they say instead once a quest is done. The last of these that is done counts. */
  after?: readonly { tale: string; lines: readonly string[] }[];
  /** There only for whoever has decided on one of `by`, and on none of `not` (marks of quests, `tale:wolves#home`). Left out: for everybody. */
  seen?: { by?: readonly string[]; not?: readonly string[]; /** Is somewhere else as soon as it is seen through, not only when it is handed in: whoever came along, or was let go. */ atOnce?: true };
}

const NORTH = Math.PI, EAST = Math.PI / 2, SOUTH = 0;
const list: PersonDef[] = [];
const person = (id: ValePersonId, name: string, title: string, look: Look, area: AreaId, dx: number, dz: number, yaw: number, extra: Pick<PersonDef, 'vendor' | 'craft' | 'trainer' | 'inn' | 'coach' | 'seen'>, ...lines: string[]): void => {
  const c = area === 'larkwell' ? TOWN : AREAS[area];
  list.push({ id, name, title, look, area, x: c.x + dx, z: c.z + dz, yaw, ...extra, lines });
};

// Larkwell: offsets from the fountain.
// Where whoever is new looks first (VALE_SPAWN), and has her in the picture, beside the fountain.
person('alda', 'Reeve Alda Marrin', 'Reeve of Larkwell', 'folk_reeve', 'larkwell', 2.8, 4.8, -0.41, {}, 'Forty years I\'ve kept this ledger. I used to write births in it.', 'If something howls, digs or wears a red sash, I want to hear about it before I hear it.');
person('hobb', 'Sergeant Hobb', 'Town Watch', 'folk_sergeant', 'larkwell', 3.4, -11.4, 0.3, {}, 'The gate opens at dawn and shuts at dusk. If you\'re outside at dusk, make yourself small.', 'The board behind me fills up faster than I can find people to send.');
person('ysolde', 'Dame Ysolde Kerr', 'Warrior Trainer', 'folk_knight', 'larkwell', 34, 5.2, NORTH, { trainer: 'warrior' }, 'Feet first, then the shield. The sword\'s for whoever\'s still standing after that.', 'Don\'t look at the scar, look at my hands. That\'s how I got the scar.');
person('quillon', 'Magister Quillon', 'Mage Trainer', 'folk_magister', 'larkwell', -17.5, 20.5, 2.5, { trainer: 'mage' }, 'Don\'t touch the third shelf. My last apprentice is on the third shelf.', 'Any fool can start a fire. I had a colleague who couldn\'t stop one. This tower used to have a twin.');
person('tamsin', 'Tamsin Vale', 'Ranger Trainer', 'folk_huntress', 'larkwell', -34.5, -14.5, EAST, { trainer: 'ranger', craft: 'woodwright' }, 'Breathe out, then let go. If your hands shake afterwards, good. Worry when they stop.', 'You walk like a cart. Things out there have been listening to carts all their lives.');
person('borin', 'Borin Ashhand', 'Weaponsmith', 'folk_smith', 'larkwell', 14.2, -13, -0.8, { vendor: 'weapons', craft: 'smith' }, 'If it breaks, bring me both halves. IF YOU BREAK, bring me the sword.', 'Greta says I shout. It\'s so I can\'t hear the gate.');
person('greta', 'Greta Ashhand', 'Armourer', 'folk_armorer', 'larkwell', 23, -6.2, -0.9, { vendor: 'armor', craft: 'leatherworker' }, 'My brother makes the holes. I patch what comes back, and I scrub it first.', 'Stand straight. The last one I measured slouched, and it went in under the arm.');
// Behind her bar. Whoever moves the inn (built.ts) moves her with it.
person('posy', 'Posy Larkin', 'Innkeeper', 'folk_innkeeper', 'larkwell', -21.05, -21.55, 0.89, { vendor: 'inn', inn: true }, 'Boots off, blades down, bowls up. If you\'re bleeding, bleed near the fire where I can see it.', 'The stew\'s been going since spring. Don\'t ask, just be glad it\'s hot.');
person('nell', 'Nell Barrowby', 'General Goods', 'folk_grocer', 'larkwell', -20.2, 7.2, EAST, { vendor: 'general', craft: 'weaver' }, 'I take coin, tusks and teeth. Not your own, love, not yet.', 'Half this stock belonged to somebody. They\'d want it used.');
person('wren', 'Sister Wren', 'Herbalist', 'folk_priestess', 'larkwell', 17.4, 15, -2.6, { vendor: 'herbs' }, 'Drink all of it. The part that burns is the part that works.', 'The chapel\'s always open. The roof saw to that when it came down.');
// Before the stables, with her back to the ones that bite.
if (HORSES) person('hettie', 'Hettie Strang', 'Horses', 'folk_farmwife', 'larkwell', 41.6, -6.4, -0.5, { vendor: 'stables' }, 'You don\'t choose a horse. You stand there, and one of them sighs.', 'That one bites. That one doesn\'t, but she\'s thought about it.');
person('pip', 'Pip', 'Nobody\'s Apprentice', 'folk_child', 'larkwell', -4.2, 6.2, 1.1, {}, 'When I\'m big I\'m going to be a bear. Nobody digs up a bear.', 'I counted the cobbles. I counted the people too. The cobbles are winning.');
// Outside the walls.
person('odo', 'Odo Brannock', 'Farmer', 'folk_farmer', 'goldmeadow', 4.5, -3, 2.4, {}, 'The wheat doesn\'t care who\'s buried under it. I keep telling myself that.');
person('marta', 'Marta Brannock', 'Farmer', 'folk_farmwife', 'goldmeadow', -4.2, 8.5, 2.2, {}, 'He talks to the scarecrow. Lately he waits for it to finish.');
person('jory', 'Jory Wick', 'Trapper', 'folk_trapper', 'southwood', 116 - AREAS.southwood.x + 2.6, 188 - AREAS.southwood.z - 1.6, 3.6, {}, 'Quiet. Hear that? No. Not a bird, not since the new moon.');
person('hesk', 'Old Hesk', 'Fisher', 'folk_fisher', 'stillmere', 168.6 - AREAS.stillmere.x, 63.4 - AREAS.stillmere.z, 1.2, { vendor: 'fish' }, 'Sixty years I\'ve taken from this lake. I suppose it was keeping count.');
person('dunn', 'Foreman Dunn', 'Candlepit Quarry', 'folk_miner', 'candlepit', -176 - AREAS.candlepit.x - 0.5, 56 - AREAS.candlepit.z + 2, 0.4, {}, 'Good stone down there. Good men in it.');
person('elsbeth', 'Warden Elsbeth', 'Keeper of the Wood', 'folk_warden', 'webwood', -180 - AREAS.webwood.x + 1.6, -56 - AREAS.webwood.z + 1.4, -0.5, {}, 'I knew every tree in there. Something\'s hung things on them.');
person('vane', 'Corporal Vane', 'Northwatch', 'folk_corporal', 'northwatch', 3.6, -2.4, -0.6, {}, 'Two dozen men, one road. We stopped digging single graves in October.');
person('silas', 'Silas Quick', 'Peddler', 'folk_peddler', 'northwatch', -6.4, 6.6, 1.4, { vendor: 'peddler' }, 'Everything on this cart fell off somebody. I never push.');
person('cassian', 'Brother Cassian', 'Keeper of the Barrows', 'folk_monk', 'barrowfield', 196 - AREAS.barrowfield.x + 1.2, -152 - AREAS.barrowfield.z + 2, 1.1, {}, 'I say the words every evening. Lately there\'s a pause after, like somebody\'s thinking it over.');
person('bram', 'Carter Bram', 'The Dawnhold Coach', 'folk_carter', 'dawnroad', 288 - AREAS.dawnroad.x + 3.4, 140 - AREAS.dawnroad.z + 3.4, -2.4, { coach: true }, 'Dawnhold and back, twice a week, if the road\'s still there. I don\'t take the horses past the third milestone after dark.');
// Between the places everybody knows.
person('dilys', 'Dilys Cobb', 'Cider, and Widowed', 'folk_farmwife', 'orchard', 2.6, -5.4, -0.6, {}, 'That\'s Harold on the end. He\'s a russet. He was always a bit rough on the outside.', 'Five husbands, and every one of them\'s come up lovely.', 'You don\'t want to sit there, dear. That\'s Edwin, and he drips.');
person('ambrose', 'Ambrose Fell', 'Keeps Bees', 'folk_monk', 'hives', 1.4, 2.2, 2.6, {}, 'Lower. They can hear you. They don\'t mind what you say, it\'s the tone.', 'You have to tell them things. Births, and who\'s been buried. If you don\'t, they take it badly, and then they leave.');
person('bet', 'Bet Ashlock', 'Charcoal', 'folk_farmwife', 'smoulder', -3.4, -1.6, 2.7, {}, 'There\'s nobody here but me. Three bowls? I get hungry.', 'Who sent you? Say it again. Slower.');
person('moll', 'Moll Harrow', 'Ferry, on the Wrong Side', 'folk_fisher', 'farshore', 274.6 - AREAS.farshore.x, 97 - AREAS.farshore.z, -1.8, {}, 'Can you see him? Little grey thing, by the fish racks. He\'s pretending to mend a net. He\'s had that net since Easter.', 'It\'s nice and quiet over here. I hate it.');
person('pym', 'Under-Assessor Pym', 'Accounts, Western Edge', 'folk_magister', 'crossways', -15.2 - AREAS.crossways.x, -49.2 - AREAS.crossways.z, 0.5, {}, 'Do mind the ink. No, no, sit, there\'s no charge for sitting. Not in this quarter.', 'I\'m not with the army, you understand. I\'m with Accounts. We don\'t eat together.', 'Nobody has laid a hand on me in eleven years. There was a village that did. You won\'t have heard of it.');
person('luddock', 'Sim Luddock', 'Third Levy, Formerly', 'folk_corporal', 'highfold', 4.2, 6.4, -2.2, {}, 'Luddock, Third Levy, number four-one-one! Sorry. It comes out by itself.', 'I still wake up for the whistle. There isn\'t one. I lie there and wait for it.');
// Those whose life hangs on what somebody has decided. Each is there twice, and nobody sees both.
person('dog', 'Somebody\'s Dog', 'On Duty', 'hound', 'crossways', 6.6 - AREAS.crossways.x, -8.6 - AREAS.crossways.z, -1.2, { seen: { not: ['tale:wolves#home'], atOnce: true } }, 'She looks up the road, and then down the road. All in order.', 'She lets you come near. She doesn\'t let you come between her and the wagon.');
person('nine', 'Nine', 'Town Watch', 'hound', 'larkwell', 6.6, -13.6, 0.2, { seen: { by: ['tale:wolves#home'] } }, 'She looks at your boots. She approves of your boots.', 'There\'s a tin tag on her with a number. Nine. It\'s how many days it was.', 'She has half of the sergeant\'s blanket. It began as a corner.');
person('shirt', 'A Man in a Good Shirt', 'Not Fighting', 'folk_trapper', 'redsash', 50 - AREAS.redsash.x, -124 - AREAS.redsash.z, 2.4, { seen: { not: ['tale:sashes#in', 'tale:sashes#out'] } }, 'I\'m not here. If anybody asks, I was never here, and I had my hands up.', 'It isn\'t my shirt. I\'d tell you whose, but you\'d think badly of me.');
person('dab', 'Dab Fenn', 'Northwatch, Again', 'folk_trapper', 'northwatch', -7, 12, 2.9, { seen: { by: ['tale:sashes#in', 'tale:sashes#out'] } }, 'Third blanket from the door. I\'d forgotten that I snore.');
person('cook', 'The Cook', 'Forty Rows, and Seconds', 'barrow_cook', 'barrowfield', 236 - AREAS.barrowfield.x, -164 - AREAS.barrowfield.z, 1.9, { seen: { not: ['tale:bones#ladle'] } }, '"Wipe your feet," he says. There isn\'t a door.', 'He stirs. There is nothing in the pot, and he tastes it, and he puts in salt.');
person('boot', 'Something in a Net', 'Quite Still', 'bogling_netted', 'farshore', 262 - AREAS.farshore.x, 104 - AREAS.farshore.z, -2.2, { seen: { not: ['tale:nets#loose', 'tale:nets#sack'], atOnce: true } }, 'Something is in the net that isn\'t fish. It has stopped moving, the way a hare does.');
person('boots', 'Boots', 'Nets, Mostly', 'bogling_boots', 'stillmere', 189.4 - AREAS.stillmere.x, 59 - AREAS.stillmere.z, 1.57, { seen: { by: ['tale:nets#loose'] } }, 'He holds up a net to show you. There\'s one great hole in it, very neatly done.', 'He\'s got the other boot now, too. It was by Hesk\'s door. They\'re both left boots, the way he wears them.');
person('nat', 'Nat Pilling', 'Does the Smoke', 'folk_miner', 'lookout', 190 - AREAS.lookout.x, -83 - AREAS.lookout.z, 1.2, { seen: { not: ['tale:signal#out', 'tale:signal#forty'] } }, 'Mind the draught, would you? They go flat if somebody walks past.', 'The one at six isn\'t mine. Long, short, short, long. That\'s the sergeant\'s. He does it himself, and he doesn\'t care to be watched.');
person('sweep', 'Nat Pilling', 'Does the Chimney', 'folk_miner', 'northwatch', -10, 8, 1.4, { seen: { by: ['tale:signal#forty'] } }, 'One puff is soup. Two is stew. If you see three, stay out, it\'s turnip.', 'I did eleven little ones, this morning, early. Nobody asked me to.');
person('wilf', 'Wilf Halfpenny', 'Carries It', 'folk_carter', 'redsash', 183 - AREAS.redsash.x, -150 - AREAS.redsash.z, -1.9, { seen: { not: ['tale:orders#bag'] } }, 'Eleven years I\'ve carried it. I\'ve never once looked in the bag. I\'ve a feeling about it, but it\'s not my bag.', 'I go round by the barrows. It\'s longer, but nobody robs you there.');
person('halfpenny', 'Wilf Halfpenny', 'Leans on It', 'folk_carter', 'northwatch', 9, 13, -2.6, { seen: { by: ['tale:orders#bag'] } }, 'It\'s on that cart, underneath. I\'m to stand next to it, and look like a man with turnips.', 'Nobody\'s ever robbed me. I said so to the Corporal, and he said, that\'s why it\'s you.');
void SOUTH;

/** What they say once something has happened. The last of these that is done counts. */
const AFTERWARDS: Readonly<Partial<Record<ValePersonId, PersonDef['after']>>> = {
  boots: [{ tale: 'tale:mudwallow', lines: ['He looks over at the north shore, and then at you. Then he moves up on the dock, so that there\'s room.'] }],
  wilf: [{ tale: 'tale:orders#on', lines: ['Thirty-one. Thirty, since Thursday. I do it on my fingers, in my pocket, and then I say good morning.'] }],
  cassian: [{ tale: 'tale:bones#ladle', lines: ['I say "Cook" last now, and I wait a little. I couldn\'t tell you what for.'] }, { tale: 'tale:bones#supper', lines: ['There\'s a smell of barley, about six. I never know whether to say grace.'] }],
  alda: [{ tale: 'tale:receipts', lines: ['Nineteen lines I\'ve had to take out. You can\'t, with ink. I\'ve been at them with a knife and a bit of bread, and you can still see where they were. I don\'t mind that they can be seen.'] }],
  hobb: [{ tale: 'tale:wolves#home', lines: ['She walks the wall with whoever\'s got the night. She doesn\'t care who. She counts them out, and she counts them in.'] }, { tale: 'tale:wolves#stays', lines: ['There\'s a cart got through on Tuesday. The carter said there was a dog sat by the road, and he took his hat off to her. He didn\'t know why.'] }, { tale: 'tale:assessor', lines: ['I went and looked at him, from the wall, with the glass. He was having his lunch. He\'d got a napkin.'] }],
  greta: [{ tale: 'tale:pelts', lines: ['Six small ones on the rack, and I\'ve left the seams wide. You leave the seams wide when you hope that somebody\'s going to grow.'] }],
  marta: [{ tale: 'tale:sacks', lines: ['Hush. He\'s just there. Damp, wasn\'t it, that lot. Terrible damp.'] }],
  hesk: [{ tale: 'tale:nets#sack', lines: ['It\'s been back. It doesn\'t come up. There\'s a fish on the dock of a morning, that\'s all, and I never put it there.'] }, { tale: 'tale:nets#loose', lines: ['He\'s up before me. He\'s had my breakfast twice. The lad used to do that.', 'I say the names of the knots to him. He says something back. It might be the names of the knots.'] }, { tale: 'tale:lamps', lines: ['She was late with it last night. I\'d got one boot on. Then it went out and came on again, and I took the boot off.'] }],
  dunn: [{ tale: 'tale:receipts', lines: ['Pike, Hallam, both the Dowsetts, Little Arthur, who\'s six foot four. I say them on the way up and I say them on the way down.'] }],
  dog: [{ tale: 'tale:wolves#stays', lines: ['She knows you. Her tail goes once. She\'s working.', 'Somebody has left a bone. There\'s a tin tag on her now, with a nine on it.'] }],
  cook: [{ tale: 'tale:bones#supper', lines: ['"Full house," he says. He is washing up. There are forty bowls, and there isn\'t any water.', '"They sent it all back," he says, "scraped." He is very pleased.'] }],
  dab: [{ tale: 'tale:sashes#in', lines: ['There\'s five of us at the long table. Nobody\'s said anything about it. Somebody passed me the salt.', 'He says that the shirt suits me. It doesn\'t suit anybody.'] }, { tale: 'tale:sashes#out', lines: ['I look over there of an evening. You can see their fires. I know who does the cooking.'] }],
  vane: [{ tale: 'tale:sashes#in', lines: ['I count them at night. I\'ve never once had it come out higher than I started.'] }, { tale: 'tale:levy', lines: ['He\'s got my lot folding their blankets. In thirds. I never asked for it, they just started doing it.'] }],
  tamsin: [{ tale: 'tale:grole', lines: ['You still walk like a cart. I\'ve decided it\'s a method.'] }],
  dilys: [{ tale: 'tale:bees', lines: ['That\'s Harold set, look at him, he\'s showing off. I\'ve told Edwin he could take an example.', 'I had a man here on Tuesday, asking what I\'d make from the cider. I said, friends.'] }],
  ambrose: [{ tale: 'tale:wax', lines: ['I\'ve told them all about you. They\'d like to know if you\'ve anybody at home.'] }],
  bet: [{ tale: 'tale:roll', lines: ['He\'s dead, then. He\'s round the back, splitting logs. I made him a cake. I don\'t know what for. It felt like you ought to have a cake.', 'A loaf came. No note. I cried all over it, and then we ate it with salt already in.'] }],
  moll: [{ tale: 'tale:lamps', lines: ['I could go round. It\'s only an hour, by the reeds. I\'ve thought about it. Then who\'d do the lamp?'] }],
  pip: [{ tale: 'tale:book', lines: ['I\'ve got a page. There\'s nothing on it yet. I go and look most days, in case.'] }],
  pym: [{ tale: 'tale:assessor', lines: ['Ah. The sergeant\'s friend. You are number two hundred and fifteen. I put you in myself. I gave you a very good seven.'] }, { tale: 'tale:receipts', lines: ['There has been an irregularity at the Pay Office. There will be another Paymaster by the first of the month, there always is. I do hope that they send his pens on. One gets so attached.'] }],
  luddock: [{ tale: 'tale:levy', lines: ['Corporal\'s got me up here days, keeping the fire in. If there\'s anybody else come up short on the count, they\'ll want something to walk towards.', 'I made a barrel. It\'s not a good barrel. I\'ve not made one in three years. I sat and looked at it all evening.'] }],
};
export const VALE_PEOPLE: Readonly<Record<ValePersonId, PersonDef>> = Object.fromEntries(list.map((p) => { const after = AFTERWARDS[p.id as ValePersonId]; return [p.id, after ? { ...p, after } : p]; })) as Record<ValePersonId, PersonDef>;
export const VALE_PERSON_IDS = list.map((p) => p.id as ValePersonId);
/** Who teaches this class in Larkwell. */
export const trainerOf = (c: ClassId): ValePersonId => VALE_PERSON_IDS.find((id) => VALE_PEOPLE[id].trainer === c)!;

/** Watchmen at the gates, looking out. They shoot whatever chases somebody home. */
export const VALE_GUARDS: readonly { x: number; z: number; yaw: number }[] = [
  ...[[-4.4, -43, NORTH], [4.4, -43, NORTH], [43, -4.4, EAST], [43, 4.9, EAST], [-43, -4.9, -EAST], [-43, 4.4, -EAST]].map(([x, z, yaw]) => ({ x: TOWN.x + x!, z: TOWN.z + z!, yaw: yaw! })),
  { x: AREAS.northwatch.x - 7.8, z: AREAS.northwatch.z + 16.6, yaw: 0 }, { x: AREAS.northwatch.x + 23.6, z: AREAS.northwatch.z - 12.4, yaw: 2.4 }, { x: AREAS.northwatch.x - 13.8, z: AREAS.northwatch.z - 15, yaw: -2.9 },
];
/** People who just live there, somewhere around these places. */
export const VALE_VILLAGERS: readonly { x: number; z: number }[] = [[-7, -14], [10, 1.5], [-15, 13], [21, 1.5], [-3, -27], [-31, 1.8], [31, 26], [6, 35]].map(([x, z]) => ({ x: TOWN.x + x!, z: TOWN.z + z! }))
  .concat([{ x: AREAS.goldmeadow.x - 21, z: AREAS.goldmeadow.z + 6 }, { x: 167, z: 78 }, { x: 178, z: 72 }]);

export const VALE_SPAWN = { x: TOWN.x, z: TOWN.z + 11, yaw: NORTH } as const;
/** Where the dead wake up: the nearest of these they are strong enough for. `from`: the level at which one can walk away from there again. */
export const VALE_RESPAWNS: readonly { x: number; z: number; yaw: number; from: number }[] = [
  { ...VALE_SPAWN, from: 1 }, { x: AREAS.goldmeadow.x + 1, z: AREAS.goldmeadow.z - 2, yaw: 0, from: 1 }, { x: 113, z: 186, yaw: 0.6, from: 1 }, { x: -4, z: 253, yaw: 0, from: 1 }, { x: 288, z: 141, yaw: -EAST, from: 1 },
  { x: -254, z: 141, yaw: 2, from: 3 }, { x: 239, z: 193, yaw: 2, from: 4 }, { x: 170, z: 71, yaw: 1.2, from: 4 }, { x: 272, z: 104, yaw: -EAST, from: 4 }, { x: -173, z: 58, yaw: -1.6, from: 5 },
  { x: AREAS.northwatch.x - 2.4, z: AREAS.northwatch.z + 6, yaw: NORTH, from: 6 }, { x: -178, z: -52.5, yaw: NORTH, from: 6 }, { x: -203, z: -252, yaw: 0.6, from: 7 }, { x: 193, z: -149, yaw: 1.8, from: 8 },
];

/** Who lives where he stands, or right behind it: his door is open. */
const AT_HOME: readonly ValePersonId[] = ['odo', 'marta', 'jory', 'dunn', 'elsbeth', 'dilys', 'ambrose', 'bet', 'cassian', 'luddock', 'tamsin', 'vane', 'bram'];
const SOLD: Readonly<Partial<Record<VendorId, SignOf>>> = { weapons: 'weapons', armor: 'armor', general: 'general', herbs: 'herbs', fish: 'fish', inn: 'inn' };
/** For the rule about doors (sense/doors.ts): where one buys, learns, or finds somebody in. Silas has a cart, and no door to hang anything over. */
export const VALE_KEEPERS: readonly Keeper[] = VALE_PERSON_IDS.map((id) => VALE_PEOPLE[id]).flatMap((p): Keeper[] => { const sign = p.vendor ? SOLD[p.vendor] : p.trainer === 'mage' ? 'magic' : undefined; return sign ? [{ x: p.x, z: p.z, sign }] : AT_HOME.includes(p.id as ValePersonId) ? [{ x: p.x, z: p.z, sign: null }] : []; });
