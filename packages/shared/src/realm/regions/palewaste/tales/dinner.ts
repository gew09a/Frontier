import { ask, defend, explore, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Who is late, who will not stop talking, and who gets up first. Levels 38 to 42. */
export const DINNER: Readonly<Record<string, TaleDraft>> = {
  they_keep_stopping: {
    level: 40, name: 'They Keep Stopping', giver: 'hanneke', after: ['other_way_about'], minLevel: 38, weight: 1.5,
    text: 'There\'s one track I don\'t show people. Southeast, on the Cold Miles, a dancing shoe, from a coach on its side. Ten steps, and a stop. It\'s fresh every morning.\n\nLook in the coach. Then find her.',
    calls: 'Southwest, off the road! Go up to her quietly!',
    wait: 'Lady\'s been lying in the door since you left. She\'s waiting up for the other one.',
    done: 'She\'d never seen snow? She\'d stopped to look at it, that\'s all it was? I\'ve had it wrong for thirty years. She was the only one having a nice time.\n\nAnd you told her there\'s a light on? The dogs are all looking the same way.',
    goals: [use('coach_door', 1, 'The coach climbed into', 'cold_miles'), ask('lady', 'Somebody looking at the snow', '"Oh," she says. "Have they sent you for me? I only got out to look at it. I had never seen any. One came down on my glove, and it had six points, all alike, and I thought, now who has had the time to cut that out?"\n\nShe shows you the glove. There is nothing on it.\n\n"They won\'t have begun without me. Is there a light on?"\n\nYou tell her that there is.\n\n"Then I am not so very late," she says, and she begins to put up her hair.')], pay: { gear: ['feet', 'back', 'ring'] },
  },
  pray_silence: {
    level: 42, name: 'Pray Silence', giver: 'grace', after: ['enough'], minLevel: 40, weight: 2, hard: true, group: 2,
    text: 'The King\'s written it! But the Toastmaster\'s up on the roof, with his speech, and one can\'t sit while somebody\'s speaking.\n\nIf he gets started they\'ll stand there for ever. Take a friend, and interrupt him.',
    calls: 'It\'s in eleven parts! There\'s a joke in part nine, and it isn\'t one!',
    wait: 'It\'s in eleven parts. I found the notes. There\'s a joke in part nine, and it isn\'t one.',
    done: 'In the middle of a word? Which? "Unaccustomed." I shouldn\'t laugh. He was so ready. Nobody ever told him it\'s only so that people know when to stop chewing.\n\nI\'ve got his notes. I\'ll read them to him some time. All eleven parts.',
    goals: [kill('toastmaster', 1, 'The Toastmaster interrupted', 'skylights')], pay: { gear: ['weapon', 'head', 'neck'], rarity: 'rare' },
  },
  the_sweet: {
    level: 42, name: 'Back Soon', giver: 'tansy', after: ['enough', 'with_the_aunts', 'first_evening'], minLevel: 40, weight: 1.8,
    text: 'Apples, cut like a fan. Honey, to go on last. And the first evening\'s snow. It won\'t keep! The bowl\'s to go down the great chimney, on the hall, east.\n\nThey\'ll try to stop you. Stand there till it\'s landed.',
    calls: 'And say it when you let go! Say it\'s Backsoon!',
    wait: 'I can\'t sit down. I\'ve been to the door eleven times. I keep saying "back soon", to see how it sounds from the outside.',
    done: 'And they moved back? To make room? She\'d only popped out. Every one of us since has gone about as if there was something on the stove.\n\nIt\'s off. I can feel it\'s off. I don\'t know what you do in the evenings.',
    goals: [defend('great_chimney', [['footman', 'court_fiddle'], ['footman', 'footman', 'lady_in_waiting'], ['court_fiddle', 'footman', 'footman']], 42, 'The bowl let down', 'skylights')], pay: { gear: ['chest', 'hands', 'offhand'] },
  },
  shall_we: {
    level: 42, name: 'Shall We?', giver: 'tray', after: ['the_sweet', 'pray_silence', 'they_keep_stopping', 'his_hand_closed'], minLevel: 40, weight: 1.6,
    text: 'It is five to seven. I\'m not letting the basket down tonight. They\'ve got a sweet.\n\nSomebody ought to be there, and I can\'t look. Go and stand at the skylights, and then tell me plainly.',
    calls: 'If there\'s a draught, that will be the front door!',
    wait: 'I\'ve sat down. In the Butler\'s chair. I got up again directly.',
    done: 'She\'d snow on her shoes? And he pulled out her chair? And then they all sat. I heard it. I thought it was the ice.\n\nAnd she said, "Shall we?" And they went, in twos. Listen. In the yard. It sounds like something dripping.',
    goals: [explore('skylights', 'The skylights, at seven', { r: 40 })], pay: { gear: ['trinket', 'ring', 'neck'], ilvl: 43 },
  },
  was_not_asked: {
    level: 38, name: 'She Was Not Asked', giver: 'linnet', after: ['one_empty_peg'], minLevel: 36, weight: 1.8, hard: true, group: 3,
    text: 'There\'s one hook round the back that we don\'t talk about. That\'s the King\'s mother, the Dowager. She was dead, so naturally nobody sent her a card.\n\nShe\'s sat in the crypts, waiting to be asked. Somebody must tell her.',
    calls: 'Go in company! If she tells you to sit up straight, don\'t move!',
    wait: 'I\'ve brushed the fox. It bit me. It\'s only the clasp, but I took it personally.',
    done: 'She gave you her card? With the corner turned down? That means she called, and found nobody at home. She\'d rather that than not have been asked.\n\nI\'ll put it on the plate in the hall. They\'ll see it on their way out.',
    goals: [kill('dowager', 1, 'The Dowager told', 'cold_stairs', { inside: 'ice_crypts' })], pay: { gear: ['weapon', 'back', 'hands'], rarity: 'rare' },
  },
  getting_cold: {
    level: 42, name: 'It Is Getting Cold', giver: 'boots', after: ['his_hand_closed'], minLevel: 40, weight: 1.8, hard: true, group: 4,
    text: 'There\'s one pair of boots with no wear on them. That\'s the Carver. He stands there, and he waits.\n\nThe roast\'s long gone. And he\'s started looking along the table. Go down, four or five of you.',
    calls: 'Keep the table between you! When he whets it, get behind a chair!',
    wait: 'I\'ve done his boots again. I thought it might help. It\'s like polishing a cupboard.',
    done: 'He laid the knife straight, next to the fork? That\'s how he was brought up.\n\nThere\'s nothing left of the edge. Nine hundred years, and he only wanted somebody to say, "Shall I be mother?" I\'ll put a new blade to it. For bread.',
    goals: [kill('carver', 1, 'The Carver told it is enough', 'skylights', { inside: 'winter_court' })], pay: { gear: ['weapon', 'legs', 'shoulders'], rarity: 'rare' },
  },
};
