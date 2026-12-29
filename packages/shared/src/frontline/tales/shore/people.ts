import { CAMP_FOLK } from '../../camp.ts';
import type { PersonRow } from '../people.ts';
import { CAMP_LIFE, CAMP_SAYS } from './camp.ts';
import { BELLOWS, BOUGH, BRIDGE, LANTERN, MEADOW, SEAT, STAIR, THRESHOLD, WINDGATE } from './nodes.ts';

/** Who has a name on the Far Shore. Those before the portal stand in camp.ts; here is what they say later on, and everybody who comes after them. */
const LATER: Readonly<Record<string, PersonRow['after']>> = {
  'front:captain': [
    { tale: 'tale:shore:muster', lines: ['Eat something, if there is something. I will not have it said that we starved in front of them.', 'I had a speech for this morning. Then I saw who was left to hear it, and I said: tents over there.'] },
    { tale: 'tale:shore:counted', lines: ['Three roads out of here, and they hold all of them. Pick the one you like least, and the other two will feel like a rest.', 'One of you against one of them, that goes. Against a place it takes five, and five who know each other by name.'] },
    { tale: 'tale:shore:wagon_1', lines: ['Gull Stair. One rock with a view, and we are a country again. A small one. You can see all of it from the horse.', 'They will want it back. I would think less of them if they did not.'] },
  ],
  'front:smith': [{ tale: 'tale:shore:first', lines: ['Still holding? Then I was sober when I showed you.', 'Whatever you make next, make it for the place where they hit you last.', 'Two rings are not a coat. I say that to everybody, and then they make two rings.'] }],
  'front:healer': [{ tale: 'tale:shore:blankets', lines: ['Twenty-one, now. One of them snores under his. It is the best sound I have heard since we got here.', 'Sit down. No, not there. There is somebody under that hide.'] }],
  'front:scout': [{ tale: 'tale:shore:counted', lines: ['Nobody on the rocks this morning. I looked for a long time. I do not like that either.', 'They will send somebody better. They always send somebody better. It is quite flattering, if one lies down for it.'] }, { tale: 'tale:shore:go_1', lines: ['Did he look like a bush? He has been practising that since he was six.', 'East there are tents in high grass. I went close enough to smell what they cook. I went back a second time for that.'] }],
};
const camp: PersonRow[] = CAMP_FOLK.map(({ id, name, title, look, lines, x, z, yaw }) => ({ id, name, title, look, lines, node: THRESHOLD, at: { x, z, yaw }, ...((id as string) === 'front:captain' ? { leads: true as const } : {}), ...((id as string) === 'front:widower' ? { seen: { not: ['tale:shore:goat'] } } : {}), ...(LATER[id] ? { after: LATER[id]! } : {}), ...(CAMP_SAYS[id] ? { says: CAMP_SAYS[id]! } : {}) }));

export const SHORE_PEOPLE: readonly PersonRow[] = [
  ...camp, ...CAMP_LIFE,
  // ── Gull Stair ──
  { id: 'shore:rook', name: 'Rook', title: 'Looks Like a Bush', look: 'folk_trapper', node: STAIR, at: 'banner', scout: true,
    lines: ['Get down. You stand like a flagpole.', 'They sing in the evening. It is not bad. It is about people like us, I think.'],
    after: [{ tale: 'tale:shore:captain_1', lines: ['I can stand upright here. My back has opinions about it.', 'Nice view. You can see everything that is going to come and kill us.'] }] },
  { id: 'shore:marn', name: 'Marn Askew', title: 'Runs Gull Stair Since She Got Here', look: 'folk_reeve', node: STAIR, at: 'board', leads: true,
    lines: ['I asked for a place with a view. I should have asked what of.', 'Forty people, nine tents, one spoon. We are drawing up a list for the spoon.', 'If you hear a horn, it is either supper or them. We are working on two different horns.'] },
  { id: 'shore:dob', name: 'Dob Tarrow', title: 'Breaks Stone', look: 'folk_miner', node: STAIR, at: 'workshop',
    lines: ['Good stone. It splits where you ask it to. That is more than I can say for my family.', 'The big horns up there are hollow. I put my head in one. Do not put your head in one.'] },
  { id: 'shore:sparr', name: 'Widow Sparr', title: 'Gulls\' Eggs, Mostly', look: 'folk_farmwife', node: STAIR, at: 'shrine',
    lines: ['Eggs. You can have them boiled, or you can have them raw and be sorry.', 'My husband went back for the clock. I have stopped being angry about it. It was a good clock.'] },
  { id: 'shore:ida', name: 'Sergeant Ida Crumb', title: 'Eleven Men and Four Helmets', look: 'folk_sergeant', node: STAIR, at: 'barracks',
    lines: ['They take it in turns with the helmets. Whoever has one stands in front. Nobody hurries to get one.', 'That one was a baker, and that one was a thief. I am not telling them which of the two I sleep better behind.'],
    after: [{ tale: 'tale:shore:spare', lines: ['He has given it a name, that thing you brought. I do not ask what they give names to.', 'Five helmets now. There was nearly a fight about it. I was quite proud.'] }] },
  // ── Red Meadow ──
  { id: 'shore:wil', name: 'Long Wil', title: 'Too Tall for This', look: 'folk_warden', node: MEADOW, at: 'banner', scout: true,
    lines: ['Everybody else gets to lie down behind something. I get to lie down behind everything, in turn.', 'Red. All of it. I asked one of the cows, and she was red as well.'] },
  { id: 'shore:nessa', name: 'Nessa Coyle', title: 'Tanner, and Whatever Else', look: 'folk_farmwife', node: MEADOW, at: 'board', leads: true,
    lines: ['Stand over there. No, further. I am used to it, and you are not.', 'Give me hide and salt, and I will give you boots. Give me hide and no salt, and I will give you something that remembers being alive.'] },
  { id: 'shore:amery', name: 'Brother Amery', title: 'Buries Both Sides', look: 'folk_monk', node: MEADOW, at: 'shrine',
    lines: ['They put them sitting up. We put them lying down. I have started asking, but nobody answers.', 'I do not say much. They have heard most of it.'] },
  { id: 'shore:orrin', name: 'Hob Orrin', title: 'Drover without a Herd', look: 'folk_farmer', node: MEADOW, at: 'workshop',
    lines: ['Two hundred head I had. They would not go into it. They stood there and looked at me, and I went.', 'I whistle in the evening. You never know.'] },
  // ── The Bellows ──
  { id: 'shore:ash', name: 'Ash Merrin', title: 'Singed', look: 'folk_huntress', node: BELLOWS, at: 'banner', scout: true,
    lines: ['If it hisses, it is about to. If it stops hissing, it is now.', 'I have been warm for three days. I cannot tell you how much I dislike it.'] },
  { id: 'shore:gudrun', name: 'Gudrun Pell', title: 'Has a Forge at Last', look: 'folk_armorer', node: BELLOWS, at: 'workshop', leads: true,
    lines: ['Listen to that. The ground breathes in, the ground breathes out. I have had husbands who did it worse.', 'Bring me ore. I have run out of things that were already something else.'] },
  { id: 'shore:vetch', name: 'Corporal Vetch', title: 'Counts the Men, Then the Fires', look: 'folk_corporal', node: BELLOWS, at: 'board',
    lines: ['One of the fires moved. I have written it down as a man, to be on the safe side.', 'Eleven men, eighty-seven fires. I keep hoping it will turn round.'] },
  { id: 'shore:tib', name: 'Tib', title: 'Carries the Water', look: 'folk_child', node: BELLOWS, at: 'shrine',
    lines: ['I carry it there and then it is steam. Nobody told me about the steam.', 'I am nine. I was eight on the other side. It is because we went through at my birthday.'] },
  // ── Underbough ──
  { id: 'shore:perrin', name: 'Perrin Loe', title: 'Has Lost the Sky', look: 'folk_trapper', node: BOUGH, at: 'banner', scout: true,
    lines: ['There is a bird in there that says my name. I have not told anybody my name.', 'Out here is good. Out here has an up.'] },
  { id: 'shore:wat', name: 'Wat Hollin', title: 'Feller, in Theory', look: 'folk_miner', node: BOUGH, at: 'workshop', leads: true,
    lines: ['We have made a start. You can put your hand in it. The start, I mean. Up to here.', 'If one of them comes down, it comes down on everybody. We are giving it some thought.'] },
  { id: 'shore:bryony', name: 'Aunt Bryony', title: 'Talks to the Trees, Loudly', look: 'folk_farmwife', node: BOUGH, at: 'shrine',
    lines: ['I tell them what is going to happen to them. It is only fair. I would want to know.', 'That one leans. It did not lean yesterday. I said something about its bark.'] },
  { id: 'shore:sela', name: 'Sela Dray', title: 'Hunter', look: 'folk_huntress', node: BOUGH, at: 'board',
    lines: ['Everything in there is quiet, and then it is on your back. I respect that. I also shoot it.', 'No tracks. Nothing that lives in there ever comes down far enough to leave one.'] },
  // ── Longbridge ──
  { id: 'shore:finn', name: 'Finn Ottery', title: 'Wet to the Hip', look: 'folk_fisher', node: BRIDGE, at: 'banner', scout: true,
    lines: ['Cold? No. I stopped being cold yesterday. Now I am mostly river.', 'There is a pike in here as long as I am. We have an understanding.'] },
  { id: 'shore:osric', name: 'Osric Tull', title: 'Takes the Toll Now', look: 'folk_reeve', node: BRIDGE, at: 'board', leads: true,
    lines: ['Nobody pays. But everybody signs. I like to know who has been across me.', 'A bridge is a very simple thing. People come to it from both sides and expect to be let past.'] },
  { id: 'shore:maud', name: 'Maud Tull', title: 'Miller', look: 'folk_innkeeper', node: BRIDGE, at: 'workshop',
    lines: ['Bread. Real bread. I put the first loaf on the table and nobody would cut it. We all just stood there.', 'My brother has a bridge now. God help everybody on either side of it.'] },
  { id: 'shore:ilse', name: 'Ilse Harbin', title: 'Is Keeping Somebody a Place', look: 'folk_grocer', node: BRIDGE, at: 'yard',
    lines: ['That chair is taken. No, you cannot sit on it for a moment. It is taken.', 'I said to him, stay close. He said, I am close. He was talking to the goat.'],
    after: [{ tale: 'tale:shore:goat', lines: ['He is asleep in the chair. The goat is asleep on him. I have stopped talking so as not to wake them. It is very hard.', 'All that time I kept that chair. He sat down in it and said it was a bit low.'] }] },
  { id: 'shore:harbin', name: 'Old Harbin', title: 'Has a Cushion', look: 'folk_farmer', node: BRIDGE, at: 'yard', shift: [1.8, 0.6], seen: { by: ['tale:shore:goat'] },
    lines: ['It hums here as well, if you put your ear to the bridge. But it is only the river.', 'She has not stopped since I got here. I have not heard a word of it. It is very nice.'] },
  // ── Windgate ──
  { id: 'shore:lookout6', name: 'Bess Barrow', title: 'Tied to a Stone', look: 'folk_warden', node: WINDGATE, at: 'banner', scout: true,
    lines: ['HOLD ON TO SOMETHING. Not to me. I am holding on to something.', 'I had a notebook. Somebody in the next valley has a notebook.'],
    after: [{ tale: 'tale:shore:captain_6', lines: ['I still lean when I am indoors. People move their cups away.', 'They untied me. I walked about for a bit, and then I went back to the stone. One gets attached.'] }] },
  { id: 'shore:steward6', name: 'Alder Garth', title: 'Holds the Door', look: 'folk_reeve', node: WINDGATE, at: 'board', leads: true,
    lines: ['Three men hold it, and I am the one in the middle. If I scratch my nose, we lose a chicken.', 'Everything that is not nailed down has gone on ahead. We shall find it when we take the next place.'] },
  { id: 'shore:enoch', name: 'Enoch Starling', title: 'Listens at the Gate', look: 'folk_monk', node: WINDGATE, at: 'shrine',
    lines: ['It has two notes. The low one is the gate, and the high one is whoever is standing in it.', 'They cut slots in the rock so that it plays. It is one tune, and it lasts from here until spring.'] },
  // ── Cold Lantern ──
  { id: 'shore:lookout7', name: 'Yorick Inkpen', title: 'Is on Page Forty-One', look: 'folk_warden', node: LANTERN, at: 'banner', scout: true,
    lines: ['It went on at seven minutes past, and nobody was near it. I was not near it either. I have two witnesses, and one of them is me.', 'Do not stand between me and it. I do not like it when it is behind somebody.'] },
  { id: 'shore:steward7', name: 'Lotte Hythe', title: 'Has Hung Up Curtains', look: 'folk_corporal', node: LANTERN, at: 'board', leads: true,
    lines: ['We save a good deal on candles. Nobody says it, but we do.', 'I sleep very well. I sleep with my face to the wall, and very well.'] },
  { id: 'shore:marigold', name: 'Marigold Tansey', title: 'Picks What Grows Under It', look: 'folk_farmwife', node: LANTERN, at: 'workshop',
    lines: ['Everything grows on the side away from it. That is the wrong way round, for a plant. I have told them so.', 'This one is for sleeping, and this one is for staying awake. They look just the same, and I have stopped selling them after dark.'] },
  // ── The High Seat ──
  { id: 'shore:steward8', name: 'Orla Ashdown', title: 'Dusts the Chair', look: 'folk_reeve', node: SEAT, at: 'board', leads: true,
    lines: ['Nobody has sat in it. Everybody has a reason. I dust it, and I do not turn my back to it.', 'Eight bedrooms, and one spoon with a crest on it. I should have liked to be there for breakfast.'],
    says: { far: ['They all come up here to look back at the sea. Hardly anybody goes round behind and looks the other way.', '{place}, I hear. I have stopped being surprised at what people carry past me in crates. Mostly it is cheese.'] } },
  { id: 'shore:lookout8', name: 'Dessa Yarrow', title: 'Counts Boots under a Chair', look: 'folk_trapper', node: SEAT, at: 'banner', scout: true,
    lines: ['Eight of them. I know them by their boots. The third one has had his mended, and he hopes that nobody has noticed.', 'That mountain behind it is hanging in the air. I looked at it for a whole day, to see whether it would mind.'] },
  { id: 'shore:cyril', name: 'Cyril Bunce', title: 'Measures the Mountain', look: 'folk_peddler', node: SEAT, at: 'shrine',
    lines: ['It is up there, and there is nothing under it. I have been under it, to make sure. I did not take long over that part.', 'They swore their oaths by it. Whatever does not fall, they said. I should have sworn by something with less of an if in it.'] },
];
