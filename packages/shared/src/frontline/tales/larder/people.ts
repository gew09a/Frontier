import type { PersonRow } from '../people.ts';
import { CUTTING, GREEN, MILL, TABLE, WEIR } from './nodes.ts';

/** Who has a name in the Larder. They have come over a mountain to a country in which everything can be eaten, and they do not quite trust it. */
export const LARDER_PEOPLE: readonly PersonRow[] = [
  // ── The Cutting ──
  { id: 'larder:teague', name: 'Teague Marl', title: 'Has Found Half a Cheese', look: 'folk_miner', node: CUTTING, at: 'banner', scout: true,
    lines: ['One road, and a wall on both sides. One cannot get lost in there. One can only be met.', 'I have found half a cheese. I am not saying where. You would want to know how long it had been there.'],
    after: [{ tale: 'tale:larder:captain_0', lines: ['Now I can walk down the middle of it. I keep to the side all the same. The side knows me.', 'The cheese is gone. I had two days with it. I do not regret anything.'] }] },
  { id: 'larder:prudence', name: 'Prudence Hale', title: 'Keeps the Gate Open with a Cheese', look: 'folk_reeve', node: CUTTING, at: 'board', leads: true,
    lines: ['We have wedged the gate with a cheese. It has held for two days. I should not like to meet the cow.', 'All of it came through here, everything they eat up there. Two hundred carts a week. The ruts are up to my knee.'] },
  { id: 'larder:meg', name: 'Meg Stannard', title: 'Cheese, Weighed Honestly', look: 'folk_grocer', node: CUTTING, at: 'workshop',
    lines: ['That one is four years old. Somebody turned it every day for four years, and then we came.', 'The blue ones are meant to be blue. I ate one to make sure. I am still here, and I am still not sure.'] },
  { id: 'larder:cuthbert', name: 'Cuthbert Rill', title: 'Reads What They Cut into the Wall', look: 'folk_monk', node: CUTTING, at: 'shrine',
    lines: ['There is a line in the rock for everybody who died making this road. I stopped at four hundred. The wall did not.', 'They ate while they worked. There are little shelves for it, all the way through. There are still crumbs.'],
    after: [{ tale: 'tale:larder:one_more', lines: ['Four hundred men and a cow. I have written it like that. It sounds like the beginning of something.', 'I have cut one line of my own. It is for my chisel.'] }] },
  // ── Sour Mill ──
  { id: 'larder:barnaby', name: 'Barnaby Thrupp', title: 'White from Head to Foot', look: 'folk_farmer', node: MILL, at: 'banner', scout: true,
    lines: ['I hid in a flour sack. It was a very good idea until I had to sneeze.', 'They sing while it grinds, always the same four lines. I dream them now. In the dream I know what they mean.'] },
  { id: 'larder:amabel', name: 'Amabel Tench', title: 'Miller, but Not That One', look: 'folk_innkeeper', node: MILL, at: 'workshop', leads: true,
    lines: ['Rye, and something else. I have stopped asking about the something else. It rises.', 'Mine at home went round because the river asked it to. This one goes round because it is angry about something.'] },
  { id: 'larder:griff', name: 'Griff Nolan', title: 'Listens to the Stones', look: 'folk_miner', node: MILL, at: 'board',
    lines: ['The left stone is saying something. It takes a whole turn to say it, and by the end I have forgotten how it began.', 'Never put your hand in there to see whether it has stopped. The one before me did that. He was called Lefty before, too, it is only a coincidence.'] },
  { id: 'larder:bea', name: 'Bea', title: 'Is Allowed to Hold the Sieve', look: 'folk_child', node: MILL, at: 'shrine',
    lines: ['I found a finger in the flour. It was only a bread one. They bake them on purpose.', 'If you hold the sieve up you can see the sun in little bits. I am not supposed to do it while there is flour in it.'] },
  // ── Tallow Green ──
  { id: 'larder:simeon', name: 'Simeon Glass', title: 'Breathes through His Mouth', look: 'folk_trapper', node: GREEN, at: 'banner', scout: true,
    lines: ['One does not get used to it. One only forgets what it was like before.', 'They dip all day, up and down, up and down. If you watch it for an hour you start to nod.'] },
  { id: 'larder:rosa', name: 'Rosa Fitch', title: 'Has Four Thousand Candles', look: 'folk_reeve', node: GREEN, at: 'board', leads: true,
    lines: ['Four thousand candles, and nobody is allowed to light one. It is like living in a shop.', 'It gets into the butter. It gets into everything. My husband asked for a wick yesterday, and he was only half joking.'] },
  { id: 'larder:godfrey', name: 'Godfrey Lunn', title: 'Boils What Is Left', look: 'folk_smith', node: GREEN, at: 'workshop',
    lines: ['It is sheep, mostly. MOSTLY is a word I have had to make friends with.', 'What floats is candles, what sinks is soap, and what does neither is supper. They had it all worked out.'] },
  { id: 'larder:clemence', name: 'Clemence Rowe', title: 'Keeps One Lit', look: 'folk_priestess', node: GREEN, at: 'shrine',
    lines: ['There is a room with a candle in it for everybody who went off to fight us. I could not blow them out. I have pulled the door to.', 'They burn for nine hours. One can sit a whole night through with one of them, and still see who is there in the morning.'],
    after: [{ tale: 'tale:larder:lit_room', lines: ['It is getting darker in there, one by one. I say something each time. It has become rather a long evening.', 'One of them will not go out. I have tried it with two fingers. So that one is alive, I tell myself, and very angry.'] }] },
  // ── Eel Weir ──
  { id: 'larder:crispin', name: 'Crispin Vole', title: 'Has Been a Reed since Sunday', look: 'folk_fisher', node: WEIR, at: 'banner', scout: true,
    lines: ['Something swims past my legs every evening at the same time. I have begun to look forward to it.', 'A duck has started building on me. I have not the heart to move.'],
    after: [{ tale: 'tale:larder:captain_3', lines: ['I am dry. I do not like it. Everything creaks.', 'The duck has got four eggs. I go and look every morning. She is quite cold to me.'] }] },
  { id: 'larder:harriet', name: 'Harriet Coot', title: 'Said She Wanted to Live by the Water', look: 'folk_reeve', node: WEIR, at: 'board', leads: true,
    lines: ['By the water, I said. By it. I have got a witness.', 'Eel in the morning, eel at noon, and in the evening we have what is left of the eel. The children have started to move differently.'] },
  { id: 'larder:jonah', name: 'Jonah Withy', title: 'Smokes Eels, and Is Smoked', look: 'folk_peddler', node: WEIR, at: 'workshop',
    lines: ['Never look an eel in the eye. Not because of him. It is just that nobody has ever managed to stop first.', 'Head on, skin on, two days, and do not open the door. I opened the door once. We ate it, but nobody spoke.'] },
  { id: 'larder:edith', name: 'Edith Sallow', title: 'Pulls Names out of the Water', look: 'folk_monk', node: WEIR, at: 'shrine',
    lines: ['They tie a stone to them with the name on it, and let them down by the weir. That is why the eels are so big. I have bread now.', 'I had a net full of names this morning. I read them out, and put them back.'] },
  // ── The Long Table ──
  { id: 'larder:flora', name: 'Flora Kemp', title: 'Has Read the Menu', look: 'folk_huntress', node: TABLE, at: 'banner', scout: true,
    lines: ['They eat in four sittings. The last one gets the bones, and there is a waiting list for it.', 'I have been lying here for three days with half a biscuit. The wind comes from over there. Do not talk to me.'] },
  { id: 'larder:bertram', name: 'Bertram Lyle', title: 'Sits at the Foot of It', look: 'folk_reeve', node: TABLE, at: 'board', leads: true,
    lines: ['From my end one cannot see who is sitting at the other. We wave. Somebody waves back.', 'If I want the salt I have to write a letter.'] },
  { id: 'larder:philippa', name: 'Philippa Stout', title: 'Cooks for Two Hundred', look: 'folk_innkeeper', node: TABLE, at: 'workshop',
    lines: ['There is a spoon in that kitchen as long as I am. I tried it. It is a very good spoon.', 'They kept a book of what was eaten, and who died of it. They did not think the two had anything to do with each other.'],
    after: [{ tale: 'tale:larder:feast', lines: ['Two hundred and six places, and I ran out of chairs. Nobody ran out of anything else.', 'Somebody fell asleep in the pudding. I have left him there. He looked as if he had earned it.'] }] },
  { id: 'larder:silvan', name: 'Silvan Dace', title: 'Lies under the Table and Reads', look: 'folk_carter', node: TABLE, at: 'shrine',
    lines: ['Everybody they ever beat is carved under there. I am as far as leg sixty. I have not found anybody I know.', 'One gets used to the feet.'],
    after: [{ tale: 'tale:larder:room_left#carved', lines: ['It looks good down there. It looks as if it had always been going to say that.', 'I am at leg ninety. There is a people here who are only a drawing of a goose. I should have liked to know them.'] }, { tale: 'tale:larder:room_left#empty', lines: ['I lie next to the empty bit, mostly. It is the only quiet place at the table.', 'I am at leg ninety. There is a people here who are only a drawing of a goose. I should have liked to know them.'] }] },
];
