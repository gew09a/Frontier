import { explore, find } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** What lies between the places in the Riven, and who is wondering about it. By the finds that are there (finds/lore/riven.ts). Levels 48 to 50. */
export const ACROSS: Readonly<Record<string, TaleDraft>> = {
  a_map_of_hodge: {
    level: 48, name: 'A Map of a Man', giver: 'ferrand', after: ['arrivals'], minLevel: 47, weight: 1.6,
    text: 'Do you know, I\'ve found a map of the Riven. It was under the sausage. It\'s dated, and it\'s signed by four surveyors, and it\'s a drawing of a man.\n\nHe\'s got a rod, and a hat. There\'s a very careful scale. And on the back it says, "He is the only thing here that was where we had left it."\n\nI\'ve nine children. I know what it is to count, and have it come out different. But I should like to see how one arrives at that. There\'ll have been field notes. One\'s lying a little way southwest, and one\'s right up in the north. And there\'s a man with a rod, over to the southeast. Oh dear. I don\'t suppose that anybody\'s told him he can go home.',
    wait: 'If he asks, say that the survey is being written up. That\'s always true.',
    done: 'Thirty-eight? He says that it\'s thirty-eight yards, today?\n\nBut it was ninety. I have it here, in their ink. Ninety, and he\'d built a hut.\n\nThen it\'s coming back. By itself! Nobody\'s doing anything to it. It only wanted somebody to stand still and hold the rod, so that one could tell.\n\nAnd he\'d shaved?\n\nI believe that I\'ll write home. I\'ll tell them to keep my dinner. I only came for the weekend.',
    goals: [find('page_2', 'The field notes, Point B'), find('page_3', 'What they left out of the report'), find('hermit_1', 'The man with the rod')], pay: { gear: ['head', 'trinket', 'neck'] },
  },
  fourth_leaf: {
    level: 48, name: 'The Fourth Leaf', giver: 'enna', after: ['arrivals'], minLevel: 47, weight: 1.4,
    text: 'You\'ve come at a good time, I\'m down to string. I can sew up anything. I was twenty years at it. But I can\'t sew up nerves, and that\'s what they\'ve all got, here. They come and sit by the fire, and they say, "It\'s only that it moves."\n\nThere\'s a plant for that. Fourwort. It\'s got one leaf that\'s hot, and one that\'s wet, and one that\'s hard, and the fourth one\'s blown away. And it\'s the fourth one that does you good.\n\nYou may laugh. Get me two good plants of it. There\'s some to the west, and some to the south, by the works. And split pears, if they\'re ripe. On this side.',
    wait: 'Don\'t chase the leaf. People do. That\'s how I get half my bites.',
    done: 'Three leaves, and three leaves. That\'s right. That\'s all that there ever is.\n\nI boil them up, and I hand it over, and I say, "Now, this is for the hot, and this is for the wet, and this is for the hard. And the other one\'s on its way." And they drink it, and they wait. And you see their shoulders come down.\n\nIt never has come. I\'ve been doing it for years.\n\nI had a cup myself, last night. I sat there and listened out for it. I slept like a stone.',
    goals: [find('herb_3', 'Fourwort, in the west'), find('fruit_4', 'Pears, ripe on this side'), find('herb_1', 'Fourwort, by the works')], pay: { gear: ['hands', 'wrists', 'feet'] },
  },
  not_received: {
    level: 49, name: 'Cake Not Received', giver: 'wyn', after: ['darned'], minLevel: 47, weight: 1.6,
    text: 'Item. Nineteen things, sent, and not arrived. I know what was sent, because they send a list. It comes over on a Monday, round a stone. "One pair gloves. One purse. One cake." And I tick. And there are nineteen without a tick.\n\nIt is not sad. It is an audit.\n\nI think that birds have had some of it. There is a nest to the northwest that is further out than it ought to be. And something keeps a heap, just north of here, and it is not particular. And there is a coat with a stick in it, east. Would you look? I am missing one purse. One glove, a child\'s, the left. And the cake.',
    wait: 'One purse, one glove, one cake. If it has been chewed, say so. I have a column for chewed.',
    done: 'One purse, in the nest. Tick. One glove, child\'s, left. Tick. Chewed.\n\nThere was no cake. No. I had not expected the cake.\n\nSo I have written back. One is not supposed to, it is only a list. I tied it to a stone. "Cake not received."\n\nAnd on the Monday there was a stone. It says, "We know. We ate it. Sorry."\n\nIt is not sad. I keep having to tell people. I had to go and stand outside for a little while, and tell people.',
    goals: [find('eyrie_1', 'The nest that is too far out'), find('den_4', 'The heap, gone through'), find('cache_2', 'What the stick is in')], pay: { gear: ['ring', 'back', 'waist'] },
  },
  do_they_talk: {
    level: 49, name: 'How Do They Do It?', giver: 'corbin', after: ['old_simmer'], minLevel: 47, weight: 1.4,
    text: 'You\'ve heard us. Well, you\'ll have heard her. We\'re back to normal, thank God, there was a jug this morning.\n\nBut I\'d like to ask you something, while she\'s round the front. There\'s a spring, a bit to the northwest. It\'s fire and water, the both of them, in the one hole. And it doesn\'t hiss! There\'s no steam to speak of. They\'ve been in there for years, and nobody\'s heard a word.\n\nI want to know how they do it. I don\'t want to do it! I only want to know. And there\'s a string that hangs straight, further on, and half a wagon to the southeast. I collect that sort of thing. Things that ought not to work.',
    wait: 'You can sit in it. They don\'t mind. Only don\'t ask them, that\'s all I\'ve heard.',
    done: 'You sat in it. And? Did they say anything?\n\nThey nudge? What do you mean, they nudge?\n\nOh. Like that. When one of them\'s got too hot, and the other one just leans over a bit. And then it\'s all right again.\n\nI\'ll be blowed. We do that. I do that with my foot, in bed.\n\nTILDA! There\'s a hole in the ground down the road that\'s the same as us! No! I said a HOLE! She says, "I heard you the first time." She never did.',
    goals: [find('spring_1', 'Where two of them get on'), find('shrine_2', 'The string that hangs straight'), find('wagon_2', 'Half a wagon')], pay: { gear: ['legs', 'feet', 'offhand'] },
  },
  she_goes_over: {
    level: 50, name: 'She Goes Over of a Tuesday', giver: 'tobit', after: ['three_oclock'], minLevel: 47, weight: 1.6,
    text: 'There\'s a step I know. She goes over me, of a Tuesday. Light. She\'s on the green one, and then she\'s on the brown. She takes the post across. I never say anything. I take my hand off, so as not to put her out.\n\nShe\'s not been. That\'s two Tuesdays.\n\nThere\'s soldiers got a cage, the boy says, just northeast of here. They\'d want a thing like that. They\'d want to know how it\'s done.\n\nAnd there\'s a house to the east that\'s in two halves. He\'s written to his wife, he\'s left it on the table. So he\'ll be waiting to hear. And his wife\'s answer will be in the walker\'s bag, won\'t it? Would you go and look?',
    wait: 'Listen for somebody who doesn\'t put her heel down.',
    done: 'She went over this morning. The green, and then the brown.\n\nAnd she stopped. Right over me. I\'d got my hand up already. And something was put in it. It\'s a bit of paper, round a stone. The boy read it to me.\n\n"Stay there. I am coming round. Do not move, this time."\n\nIt\'s not for me. She\'d given me the wrong one, it\'s for him, in the kitchen. I\'ve sent the boy up with it.\n\nBut I\'d sat there with it for a bit, before I had it read. I\'d got quite used to it.',
    goals: [find('captive_1', 'The one who walks over'), find('cellar_1', 'The house in two halves')], pay: { gear: ['neck', 'wrists', 'trinket'] },
  },
  round_once_more: {
    level: 50, name: 'Your Relief Has Been Appointed', giver: 'nessa', after: ['a_fortnight'], minLevel: 47, weight: 1.7,
    text: 'They\'ll have written. I\'ve always said so. You don\'t just forget a person. They\'ll have written, and it\'s been held up.\n\nAnd there\'s a courier! He goes by. I don\'t mean on the road, I mean in the air, over to the east there. He goes by, and after a while he goes by again. It\'s one of those places. I\'ve waved. He\'s got a satchel, and I\'ve never liked to shout.\n\nIt\'s only that it\'ll be twenty-six years in October. Would you ask him? And there\'s a chair, right out at the very end, where the road stops. I\'ve often wondered if somebody might be sitting in it. Somebody who\'d come to take over, and thought he\'d have a rest first.',
    wait: 'Have a bean for the road. Have one for him. He\'ll have to be quick.',
    done: '"To the Keeper of the Gate, acting. Your relief has been appointed, and will arrive on Thursday."\n\nThey did write! Oh, I knew it! They wrote straight away, look, it was the second week!\n\nI\'ve put clean sheets on. And then I sat down, and I thought, he\'ll not know about Gerald. He\'ll water him from the top.\n\nSo I went back out there, and I waited until he came by, and I put it back in his bag. I said, "You couldn\'t go round once more?" He said that he\'d be delighted.',
    goals: [find('courier_1', 'The courier, next time round'), find('view_2', 'The chair at the end of the road')], pay: { gear: ['chest', 'head', 'ring'] },
  },
  minus_a_pound: {
    level: 49, name: 'Minus a Pound', giver: 'mercy', after: ['arrivals'], minLevel: 47, weight: 1.5,
    text: 'Floatstone. It\'s a stone. It goes up.\n\nI sell things that stay put. Had a man in, wanted a pound of it. I said that\'d be minus a pound. He said, "Then you owe me."\n\nBeen up all night over that.\n\nThere\'s some to the east, past the Causeway. Get me a bit. Tie it to something. And look at the Causeway, while you\'re over there. Fire one side, sea the other. By rights it ought to have been down since spring. I want to know what\'s holding it up. There\'s a stone by it, with writing. That might say.',
    wait: 'Don\'t put it in your pocket. Lost a good apprentice that way.',
    done: 'On the scale. There. Needle\'s gone the other way.\n\nFifty years I\'ve had that scale. Didn\'t know it had another way.\n\nSo that\'s what\'s under the Causeway. Stuff that won\'t stay down, and a road on top that won\'t stay up. Hm. That\'s a marriage.\n\nIt\'s in the window. Got a cheese on it. "Minus one pound." If anybody wants it I\'ll have to pay them.\n\nNobody\'s asked. They come and look, though. I\'ve sold a lot of cheese.',
    goals: [explore('causeway', 'What holds the Causeway up'), find('stone_2', 'The stone with writing'), find('ore_2', 'A bit, tied to something')], pay: { gear: ['waist', 'hands', 'ring'] },
  },
  did_anybody_ask: {
    level: 48, name: 'Did Anybody Ask Them?', giver: 'ivo', after: ['arrivals'], minLevel: 47, weight: 1.6,
    text: 'I let people down over the wall. And their families stand there, and shout after them whatever they never got round to. It does them a great deal of good. I hold the rope.\n\nAnd it came to me, I\'ve heard all of Edge. I\'ve never heard the other four. Everybody says that they quarrelled, and nobody\'s ever told me what about.\n\nSomebody did ask, I believe, one at a time, and cut the answers into stones, and there\'s one not far from the south wall, and two in the west, and one northeast, up by Fourwinds. Would you read them to me? I\'ve a funeral on Sunday. I might want something to say, if they run out.',
    wait: 'Read them aloud to yourself. You\'ll find that you do the voices.',
    done: '"Stone says: I was here first. Stone says: I was here first. Stone says." Yes. We had an uncle.\n\nAnd then he asked them what about the people who lived here. And they were quiet. All four.\n\nYou know, I\'ve stood on that wall for twenty years. Everybody\'s got plenty to shout. And there\'s always the one, at the back, who doesn\'t, and she\'s looking at her shoes. I\'ve always thought that she\'d nothing to say.\n\nI\'ll ask her on Sunday. I\'ll hold the rope as long as she likes.',
    goals: [find('stone_3', 'What Stone says'), find('stone_4', 'What Air says'), find('stone_1', 'What Fire says'), find('stone_5', 'What nobody said')], pay: { gear: ['chest', 'neck', 'back'] },
  },
};
