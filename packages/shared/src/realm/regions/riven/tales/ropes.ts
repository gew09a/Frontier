import { ask, collect, escort, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Edge and what it is tied to: posts, bells, bread, the dead, and who gets paid by the fathom. Levels 47 to 48. */
export const ROPES: Readonly<Record<string, TaleDraft>> = {
  arrivals: {
    level: 47, name: 'Mind the Step', giver: 'perrin', ender: 'berengaria', weight: 0.4,
    text: 'End of the line! Mind the step, it isn\'t where it was. Now, before you go over, everybody asks me, so I\'ll tell you. Yes, it\'s moving. No, you can\'t feel it. Yes, you will.\n\nFollow the road across. It goes down and it goes up, and you\'ll come to a wall with a town in it, that\'s Edge. You\'ll want Berengaria Post. People always ask me what they ought to say to her, and I always tell them the same thing, say yes, and hold out your hands!',
    wait: 'Over the road and up. If there\'s a gap, go round the gap. I\'m told that\'s obvious, but I\'ve had complaints.',
    done: 'Both hands, please. Good, you\'ve had them on something heavier than a spoon.\n\nForgive me, I\'d get up, only this is the chapel roof I\'m holding, and the man who should be holding it is at lunch. We\'re tied on here. All of it. People will tell you the four of them tore us off with their quarrelling, fire and water and so on, and that\'s what they\'ll tell you. Stand there. Take this a moment.',
    goals: [see('Speak with Berengaria Post')],
  },
  let_it_bang: {
    level: 47, name: 'Let It Bang', giver: 'tilda', ender: 'dunstan', weight: 0.4,
    text: 'You\'ve come from the quiet side, I can tell, you close doors behind you. Don\'t. Let it bang! People here like to know there\'s somebody in.\n\nYou\'ll be wanting a town. That\'s Edge, it\'s a long way north of here, over four or five pieces, and you\'d do better to take the coach. There\'s an inn there with half a front. Ask for Dunstan Fell, and tell him he\'ll get no hot water from us this week, nor next, and I\'m not at liberty to say why. And if you see a rope going out over the drop with nobody on the end of it, don\'t lean on it, and don\'t say so. They know.',
    wait: 'North. If you\'re falling, that was one of the gaps.',
    done: 'No hot water. Did she throw anything? Nothing? Not so much as a sponge?\n\nThat\'s worrying. I\'ve had my water from those two for nineteen years, and I\'ve never once had a message from Tilda Brack that wasn\'t thrown. Sit down, there\'s soup. Then go across the square to Berengaria Post. She\'s the one who looks as if she\'s holding the roof on. She is.',
    goals: [see('Speak with Dunstan Fell in Edge')],
  },
  nine_of_twelve: {
    level: 47, name: 'Nine, I Hope', giver: 'perrin', after: ['arrivals'],
    text: 'There were twelve of these when I started driving. Twelve cables, as thick as the grey is round the middle, and they hold the Riven on to the rest of the world. Now it\'s nine, and I\'ve to tell the passengers something.\n\nIt isn\'t the wind. There\'s people sawing! They come at night, and they\'ve been at the pins as well, so those want hammering home again, every one. I\'d do it, only if I get down off this box I\'m a man holding five horses. Five pins, and as many of the sawyers as you can reason with. And would you count the cables while you\'re there? I\'ve got a feeling about it.',
    wait: 'Hard, on the flat of the head. If it sings, it\'s in.',
    done: 'Nine! Oh, thank God. I\'d got it into my head that it was eight.\n\nI\'ve a wife in Highanvil. Every time I drive over, I say to myself, that\'s the last time. And then there\'s somebody on this side sitting on a box with everything they own, and they say, are you going back across? And I say of course I am. What else would I say? Here. A gentleman left these on the seat, and he\'d gone before I could shout.',
    goals: [use('hawser_cleat', 5, 'Pins driven home', 'hawsers'), kill(['line_cutter', 'cutter_bow'], 6, 'Sawyers reasoned with', 'hawsers')], pay: { gear: ['hands', 'shoulders'] },
  },
  hold_this: {
    level: 47, name: 'Hold This a Moment', giver: 'berengaria', after: ['arrivals'],
    text: 'Every rope we have goes round a post, and every post gets a hand laid on it once a day. That\'s the whole of the work. My mother did it, I do it, and the day nobody does it you may have the town for what you can carry.\n\nThe Arches round is Gil\'s, and Gil has put his back out. Six posts, east of here, all along the drop. Don\'t pull. You only lay a hand on it and wait until you\'re sure. Then come and tell me which ones were slack.',
    wait: 'East, where the arches go out over nothing. Lay a hand on it and breathe out. It takes as long as it takes.',
    done: 'None slack. And you\'re rubbing your palm, and you\'d like to ask me something.\n\nThey\'re tied at this end. Yes. No, we\'ve never seen what\'s at the other. It\'s ninety feet of rope, and then it\'s cloud. The first forty weren\'t even ropes, they were washing lines. They ran across the street from window to window, and in the morning there wasn\'t any across. And they were tight. They\'d no business being tight.',
    goals: [use('rope_post', 6, 'Posts seen to', 'arches')], pay: { gear: ['hands', 'wrists'] },
  },
  bread_out: {
    level: 47, name: 'Rye, Cut in Two', giver: 'hesper', after: ['arrivals'],
    text: 'You\'re going out to the Arches? Then you can take this. It\'s rye. It\'s half of it, I\'ve cut it already, so don\'t come back and tell me it\'s been cut.\n\nThere\'s a line down there with a basket on it. You put the bread in, you pay it out until it won\'t take any more, and you leave it until it\'s light. The basket comes back empty. Every day but one, and that day I had a fever and sent a bun.\n\nPeople will tell you it\'s the birds. So while you\'re there, knock a few birds off it for me, and we\'ll see if it\'s the birds.',
    wait: 'Butter side up. He\'ll complain if it\'s been lying on its face.',
    done: 'Empty. And no birds to speak of, you say.\n\nHm. Well, the wind, then. Twenty-six years of rye that wind\'s had, you\'d think it would be fatter. Here, you have the other half, nobody eats it. I never was any good at baking for one.',
    goals: [[kill('line_vulture', 6, 'Vultures off the line', 'arches')], [use('bread_line', 1, 'The basket sent out', 'arches')]], pay: { goods: { half_loaf: 5, potion: 2 } }, weight: 0.9,
  },
  night_bells: {
    level: 47, name: 'Included in the Price', giver: 'dunstan', after: ['arrivals'],
    text: 'Breakfast at seven, hot water if the pipes are on speaking terms, and everybody\'s woken at three. It\'s included. I\'ve never once been asked to take it off the bill, because I don\'t explain, I just knock.\n\nThat\'s the whole town, not only the house. We take it in turns, and it\'s my turn, and I\'ve a knee like a pudding. There\'s a bell in every lane. Would you do six? Ring until somebody swears. If you ring and it\'s quiet in there, ring harder. If it\'s still quiet you come and get me, you run, never mind my knee.',
    wait: 'Until they swear. "All right, all right" isn\'t swearing. That can be done asleep.',
    done: 'That was a good one. I heard Hesper from here, I\'ve not heard that word since my father\'s time.\n\nWhy three? Somebody has to be up. No, that\'s all it is. It\'s an old town, you ask why and it\'s because. You look tired. Room five\'s free. I\'ve rooms one to six. Seven to twelve are across, I can\'t do anything for you there but hold the booking.',
    goals: [use('night_bell', 6, 'Lanes woken up', 'edge')], pay: { gear: ['neck', 'head'] }, weight: 0.8,
  },
  cut_clean: {
    level: 47, name: 'One Stroke', giver: 'berengaria', after: ['hold_this'],
    text: 'Rope frays. It gets wet, the birds sit on it, a drake takes a yard of it for her nest. I know what that looks like. This is not that. This is a knife, one stroke, and it\'s the third since the new moon.\n\nThere\'s a gang of them sitting round the Last Fire, as bold as you like, the one fire in this country nobody was ever to sit at without a reason. They keep the ends. I suppose they\'re paid by the piece. Get me six of those ends, and I\'ll tell you whose ropes they were.',
    wait: 'South-east, at the far end of our own piece. They\'ll have them on their belts. Look at the cut before you look at the man.',
    done: 'The school bell. The Arle line. This is ours, this one\'s the chapel.\n\nAnd this is blue. That was a washing line. Somebody\'s mother had blue, it was cheaper than white, because it ran. I\'m sorry. I\'ll be civil again in a moment. One doesn\'t cut those. They hold nothing up, they do no work at all. They\'re only tight.',
    goals: [collect(['line_cutter', 'cutter_bow'], 6, 'Cut ends', 'last_fire', 0.5)], pay: { gear: ['legs', 'feet'] },
  },
  lowering: {
    level: 47, name: 'Let Down Gently', giver: 'ivo', after: ['hold_this'],
    text: 'We don\'t dig here. It isn\'t safe, and there\'s not so much ground that one would waste it. I let them down over the edge on a good rope, with the name on a tag, and I tie the end to a post.\n\nThen their people come and talk to them. I look the other way. One always has something to finish with the dead. When it\'s finished, they cut the rope. It can take a week, or years.\n\nLately some are climbing back up. Would you bring me six of the tags? I\'d like to know who\'s been left hanging.',
    wait: 'They\'ll be along the arches. They come up slowly. They\'ve had practice at waiting.',
    done: 'Thank you. Let me put them straight.\n\nEdmer. Old Tace. Marian Pell. I know these. I let all of them down myself, and every one of them had somebody who came on Sundays. And then didn\'t. I thought they\'d finished. I never asked. It\'s the one thing I ought to have asked.',
    goals: [collect('hauled_dead', 6, 'Tags off the ropes', 'arches', 0.55)], pay: { gear: ['back', 'waist'] },
  },
  finish_it: {
    level: 47, name: 'What Was Left to Say', giver: 'ivo', after: ['lowering'], weight: 0.8,
    text: 'Three of these I can put a door to. I don\'t want to go myself. They see me coming up the lane in this coat, and they think somebody\'s died.\n\nThere\'s Hild at the smithy, this was her brother. Dunstan had an aunt. And Goodwin at the stables, this was his wife. They were married forty years and never agreed on a thing. Would you show them the tag and ask why they stopped? Don\'t be kind about it. People can hide behind that.',
    wait: 'The smithy, the inn, the stables. You only have to hold the tag up. You\'ll see.',
    done: 'They\'ve all gone out there. I can hear Goodwin from here, he\'s doing both voices.\n\nA form. "Both parties agree to say no more." You can\'t sign that with the dead, they\'ve nothing but what one says to them. Somebody\'s going from door to door in this town and taking people\'s quarrels away. I suppose it\'s meant well. It had a very good stamp on it.',
    goals: [
      ask('hild', 'Show Hild the tag', 'Edmer. He still owes me for a hammer. I\'d go out there every Sunday and tell him so. Then a gentleman with a folder said it was doing me harm, and I\'d a right to let it rest, and I signed. It was so quiet after. I\'ve not hit anything straight since.'),
      ask('dunstan', 'Show Dunstan the tag', 'Aunt Tace. I was going through the accounts with her, she left them in a shocking state. A very nice young man had a form for it. I thought, well, that\'s one thing less. I don\'t know where she\'d have signed.'),
      ask('goodwin', 'Show Goodwin the tag', 'Forty years she told me I was wrong about that horse. I was still going out there to say she was too. I\'d nearly got her to see it.\n\nThey gave me a paper, and a cup of tea. Is she cold? Don\'t tell me. I\'ll go out now. I\'ll take the horse.'),
    ], pay: { gear: ['ring', 'trinket'] },
  },
  new_line: {
    level: 48, name: 'Round Twice and Back Under', giver: 'os', after: ['cut_clean'],
    text: 'So I\'m the line runner, that\'s, when one\'s cut I run the new one, you need somebody light with no sense, they tell me. Os. It\'s only half. You get half a name here if you\'re born since, the other half\'s across, so there\'s something to ask for when, if, well. Anyway.\n\nThe school bell line\'s down, and I can\'t run it by myself, because the cutters wait until I\'ve both hands on the rope. Which I can see the sense of, from where they are. Walk with me? I talk the whole way. You don\'t have to answer, most people stop after a bit.',
    wait: 'Are you still there? Good. I go faster if I think somebody\'s looking.',
    done: 'My mother was in the next room. When it went. The midwife had me in the kitchen, to wash me, that was the warm room, and there\'d been a row about the name. They\'d only agreed on the front of it.\n\nThere\'s a wall there now. It\'s a nice wall, my dad put a shelf up. So I\'m just Os. I like running the lines. I don\'t think anything about it, if that\'s what you\'re going to ask. I only like it when it stops.',
    goals: [escort('os', 'arches', [['line_cutter', 'cutter_bow'], ['line_cutter', 'line_cutter'], ['line_cutter', 'line_cutter', 'cutter_bow']], 48, 'The new line run', 'There. Round twice, and back under itself. Now watch, this is the bit I like. I let go, and it ought to drop, and it goes out, and it goes out, and then it stops. There! Did you see it stop?')], pay: { gear: ['feet', 'shoulders'] },
  },
  slack: {
    level: 48, name: 'By the Fathom', giver: 'berengaria', after: ['new_line'], hard: true, weight: 1.7,
    text: 'Corin Slack. He learned his knots in this room. I could tell you he was always a bad one, but he wasn\'t, he was quick, and nobody told him so, and I was the nobody.\n\nHe\'s cut the Great Line. It went from the Arches to wherever it goes, it was as thick as my leg, and it took us eleven years to make. He\'s up by the Last Fire counting his money. He\'ll run at you, and he throws a net, and he\'ll shout for whoever\'s left. I want what\'s in his pockets. I\'d like to know what he got a fathom.',
    wait: 'He\'ll be the one sitting with his back to something. I taught him that as well.',
    done: 'Fourteen to the fathom. And a purse with the seal of the Assize on. That\'s Dawnhold. We\'d dealings with them, once.\n\nHis lookout came in and gave himself up. He held the lantern for it. He says when Corin got through the last strand they both jumped back, because one does, it\'s a ton of rope coming down. And it didn\'t come down. It went. Out, like a fish taking it. Somebody had hold of the other end, and was leaning.',
    goals: [kill('corin_slack', 1, 'Corin Slack stopped', 'last_fire')], pay: { gear: ['weapon', 'offhand', 'chest'], rarity: 'rare' },
  },
};
