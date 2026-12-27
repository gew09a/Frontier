import { ask, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in the Sunscar, and to whom. Everybody here is born owing for water, and the Measure has sold the debt:
 * the Host has bought the book, and takes it in work, with interest. Levels 30 to 36. It ends with what one does with a book
 * in which everybody stands.
 */
export const SOLD: Readonly<Record<string, TaleDraft>> = {
  sold_on: {
    level: 30, name: 'Who Would Buy It?', giver: 'juna', after: ['not_from_here'], minLevel: 28, weight: 0.6,
    text: 'Would you look at this? A man came in to pay for his mother\'s washing. Eleven cups, he\'s been saving since the summer. And do you know what he was told, at the window?\n\nThat it isn\'t owed here any more. It\'s been sold. All of it has, hasn\'t it, every slate in the town? To somebody called the Host, with a white hand for a signature, who\'ll take it in work. How does one sell a thing like that? Who\'d buy it?\n\nI\'ve asked at the Measure, and they\'ve a cold. Would you ask Osmer? He won\'t look at me. And would you ask little Bo what\'s on his?',
    wait: 'Have you asked them both? Did he look at you? He didn\'t, did he?',
    done: 'So it\'s regular. Is that what he said? Regular?\n\nAnd Bo owes for one bath. Do they know how old he is? What do they suppose that he\'d be good for?\n\nI\'ve judged people over a cup for thirty years, and I always thought, at least it\'s ours. Was that any better? Don\'t answer that. Would you stay for a while? I think that I\'m going to need somebody who doesn\'t owe anything.',
    goals: [[ask('osmer', 'Ask Osmer whether it can be done', 'It is perfectly regular. A debt is a thing, and a thing may be sold. The First Measure signed it in the spring, against a sum in advance. I carried it over to them myself. They counted it. Then they counted me.'), ask('bo', 'Ask Bo what his slate says', 'It\'s got a hand on it now! I was one bath. Now I\'m one bath and interest. I said what\'s interest, and they said it\'s what happens when you wait. I\'ve only waited a bit.')], [see('Tell the judge')]], pay: { gear: ['ring', 'neck'], goods: { flat_bread: 3 } },
  },
  in_step: {
    level: 30, name: 'Left, Right', giver: 'tahl', after: ['first_cup'], minLevel: 28, weight: 1.3,
    text: 'Walk, walk, stop. That\'s how one goes, on sand. Never the same twice. There\'s a thing that listens.\n\nThere\'s a camp north of here, Awning Camp. Sixty of them, and a man with a stick. Morning and night he has them out on the flat, and it\'s left, right, left, right. All together! Sixty pairs of boots. He\'s so proud of it.\n\nI went up. I told him. He said that it\'s good for them. I said that I\'d had a band, once.\n\nThe sand has begun to move, out past the flags. Only a little. It\'s coming to have a look. Get them off there. I don\'t mind how.',
    wait: 'Don\'t run. If you\'ve got to run, run badly.',
    done: 'It came up where they drill. I saw it. An hour after they\'d gone. It went round once, and it lay there, and it went down again.\n\nThere\'s one of them still here. He\'s not twenty. He saw it too. He asked me how I walk, so I\'ve been showing him. Walk, walk, stop.\n\nHe\'s terrible at it. He keeps getting it right. We\'ll have that out of him by autumn.',
    goals: [hold('awning_camp', 'Awning Camp cleared')], pay: { gear: ['feet', 'legs', 'back'] },
  },
  my_line: {
    level: 31, name: 'One Sun', giver: 'senna', after: ['sold_on'], minLevel: 29, weight: 1.2,
    text: 'I point at things and they catch fire. It\'s a living. There\'s one sun, and I\'ve always felt that there\'s room for one person to be clever with it.\n\nThere\'s a fellow northwest of here, on the hill, with a mirror on a post. Flash, flash, all day, to somebody out east. On Tuesday he got bored, and he did the sheets on Ume\'s line. They went up like paper! I could see him laughing.\n\nIt wasn\'t even well done. I\'ve spent nineteen years learning how not to do that. Would you go up there and take it off him? And bring me a piece. I\'d like to see who ground it.',
    wait: 'Keep the sun behind you. No. Behind him. Keep moving, anyway.',
    done: 'Oh, that\'s good. That\'s beautiful glass. Somebody who loved their work made that, and then somebody else said, here, hold this, and wait for washing.\n\nI\'ve laid it flat in the window on a cloth. It puts a little round sun on the ceiling. My pupils come in, and they lie down under it, and nobody says anything.\n\nUme\'s got four new sheets. They were on her step. I don\'t know anything about that. I\'ve never been able to hem.',
    goals: [hold('mirror_post', 'The Mirror Post put out')], pay: { gear: ['offhand', 'head', 'wrists'] },
  },
  brown: {
    level: 31, name: 'It\'s Come Down Brown', giver: 'isko', after: ['a_hand_lower'], minLevel: 29, weight: 1.3,
    text: 'We never had a well, we had the river. And then it was the Measure\'s, and they sell it by the cup, all right, I\'ve drunk to that. But it was always a nice colour!\n\nIt\'s come down brown since yesterday. It\'s got hair in it. So I took a boat up. There\'s a yard to the west, the Drying Frames. Two hundred skins, on racks, and they rinse them off in the top of the river, and we get it at the bottom. Camels. Somebody\'s. They\'ve still got the bells on, some of them. They ring when there\'s wind.\n\nYou know what it costs here to spill one cup. Nobody\'s sent them a bill.',
    wait: 'Upstream. Don\'t drink until you\'re above them. Don\'t sell any either, if you\'ve got a heart.',
    done: 'Look at that. You can see the stones! I\'ve had people down here all morning, only to look at the stones.\n\nI took the bells off, all that I could find, and I\'ve got them on a string. Dova\'s been, and Rasko, and two that I didn\'t know. They didn\'t say much. They\'d pick one out, and shake it, and they\'d know.\n\nThere\'s one that nobody\'s come for. It says "Almond". I\'ve hung it on the gate. She can be mine.',
    goals: [hold('drying_frames', 'The Drying Frames shut')], pay: { gear: ['waist', 'hands', 'chest'] },
  },
  roof_tax: {
    level: 32, name: 'A Hat Is a Roof', giver: 'pavo', after: ['sold_on'], minLevel: 30, weight: 1.2,
    text: 'A hat\'s a roof. That\'s what the Host told me, up at the Reed Gate. It\'s got a brim, it casts a shade, there\'s a person living under it. So there\'s roof tax. One cup, please, and stand in the sun while we write it down.\n\nI was wearing one, and I was carrying forty. They\'d got me down as a village.\n\nNow people come in here, and they look at the hats, and they think of the gate, and they go without. I had a man last week as red as a brick. "I\'m only being careful," he said, and he fell over in the doorway.\n\nI can\'t make it any smaller. There comes a point where it\'s a saucer.',
    wait: 'North, where the road goes into the reeds. Go bareheaded. No, don\'t. Wear two.',
    done: 'Forty hats, and the one I had on. They\'d got them on a shelf, with a ticket. "Village, one."\n\nI\'ve hung the lot on the wall outside, and I\'ve written up, "Pay when you\'ve got home." Sela says that I shan\'t see a copper of it.\n\nIt was down to the hooks by dinner. And then a man came along, burnt like a loaf, who\'d walked the whole way from the gate. He looked at the wall, and he said, "Is this the village?"',
    goals: [hold('reed_gate', 'The Reed Gate opened')], pay: { gear: ['head', 'shoulders', 'trinket'] },
  },
  thumb: {
    level: 32, name: 'It\'s Got a Thumb in It', giver: 'lio', after: ['shrinking', 'sold_on'], minLevel: 30, weight: 1.2,
    text: 'It\'s called One Cup Toll and it\'s one cup to go through, which is fine, I mean it isn\'t fine, but it\'s clear, I do like it when it\'s clear, only I took the ruler to theirs. And it\'s not a cup! It\'s not ours and it\'s not the old one either. It\'s got a thumb in it!\n\nSomebody\'s pushed a thumb into the clay, on the inside, at the bottom, before it was baked. So it holds less. And that\'s the one they pay out with. When you pay in, it\'s another one, without. I measured it four times. I felt quite sick.\n\nI used to think that the worst thing you could do to a cup was get it wrong.',
    wait: 'Southwest, by the road. There\'ll be a shelf. The honest ones will be the dusty ones.',
    done: 'Can I hold it? It\'s exactly the size of a thumb. Mine goes in, and it just sits there.\n\nI\'ve got them all in a row now. There\'s the old one from the Pan, and there\'s ours, and there\'s this, and you can see it go down, like stairs. I\'d thought that we were one sort of thing and they were another.\n\nI\'ve put the ruler away. No, I haven\'t, it\'s here. I\'m going to go round the whole town with it. Nobody\'s told me to!',
    goals: [hold('one_cup_toll', 'One Cup Toll taken down')], pay: { gear: ['hands', 'ring', 'waist'] },
  },
  next_place: {
    level: 32, name: 'The One That Thinks', giver: 'rasko', minLevel: 30, weight: 1.3,
    text: 'I\'ve had eleven of them now. They come over the rise at night, holding their boots, and they say, "How much for a camel?" Soldiers. I say, "Where to?" They say, "What is there?"\n\nThere\'s a camp just up there. It\'s called Half Ration, and that\'s what they get. They\'re told that it\'s whole ration at the next place. They\'ve been to four next places.\n\nI can\'t sell them one. It\'s a rope for them, and it\'s a flogging for me, and I\'ve only got the one that thinks. He went up to the wire last night, by himself, and stood there. In the morning there was a lad asleep between his feet. I\'d call that a hint.',
    wait: 'Northwest. There\'s a sergeant who\'s on whole ration. You\'ll see which.',
    done: 'They\'re all off, every way there is. I pointed. "That way\'s wet, that way\'s dry, that way\'s my sister." Most of them went for my sister.\n\nI gave them what I\'d got in the skins. And they asked what they owed me. I opened my mouth, and I looked at them, and I said it was free.\n\nI\'ve never said that before. It was like having a tooth out. He spat on me, the camel. But quite gently.',
    goals: [hold('half_ration', 'Half Ration sent home')], pay: { gear: ['legs', 'back', 'neck'] },
  },
  boots: {
    level: 32, name: 'Knock Twice', giver: 'young_one', after: ['looking_well'], minLevel: 30, weight: 1.2,
    text: 'You get up. You take your boot, and you turn it over, and you knock on it, twice, for scorpions. Then you put it on. You were taught that before you were taught to talk.\n\nThere\'s a camp to the southeast, and you lay on the ridge and watched it. They don\'t knock. They have a man for it, the newest one. He\'s got sixty pairs to do. He puts his hand in, to see. Yesterday you saw him use the left hand, because the right one had got too big.\n\nYou are angry! That was about the one who is speaking. You\'d like the man with the best boots to put them on himself. Without knocking.',
    wait: 'Shake the tents out as well. They go up the poles, for the cool.',
    done: 'He\'s here. Your aunt has got his hand in a bucket. He\'ll keep it. He\'ll have a thumb that tells him when it\'s going to be hot.\n\nHe asked you your name. You said, "You." He said, "Me?" You said, "No, you." That went on for some time. Nobody here has laughed so much since the spring.\n\nYou gave him a mirror. He looked at himself. Then he turned it over, and he knocked on it, twice.',
    goals: [hold('scorpion_boots', 'Scorpion Boots cleared')], pay: { gear: ['feet', 'wrists', 'trinket'] },
  },
  for_ruo: {
    level: 32, name: 'A Letter for Ruo', giver: 'ib', after: ['give_back'], minLevel: 30, weight: 1.6, hard: true,
    text: 'I\'ve had a letter. Well, he has. It\'s for Ruo, my brother.\n\nIt says that his debt\'s been sold, and that he\'s to come up to Fort Thirst and work it off, and bring his own saw. I went. I said, he\'s dead. I said that he\'s laid out, and paid, I\'ve got the slip. And the man looked it up. "That was the salt," he said. "This is the interest." And if the one brother\'s not available they\'ll have the other.\n\nThey\'ve got two dozen of ours in there cutting stone. With the two-man saws. One man to a saw.\n\nI\'d have gone for him. I\'m not going for that. I can\'t get them to see that there\'s a difference.',
    wait: 'Northwest, on this side of the river. You\'ll know our saws. There\'s string round the handles.',
    done: 'They came down the quay at sunrise, two dozen of them. Old Stroke was there already. He got up on the stones and called it, so that they\'d something to walk to. Pull, and pull, and rest.\n\nI\'ve still got the letter. I took it out to where he is, and I read it to him. I did the voice.\n\nI laughed. It\'s the first time I have, by myself. It wasn\'t so bad. There were two of us, for a bit.',
    goals: [hold('fort_thirst', 'Fort Thirst taken')], pay: { gear: ['weapon', 'shoulders', 'chest'], rarity: 'rare' },
  },
  gertrud: {
    level: 32, name: 'A Hand on Gertrud', giver: 'rufa', after: ['full_cup'], minLevel: 30, weight: 1.6, hard: true,
    text: 'There are four trees in Last Shade. Nobody\'s ever cut one. Nobody\'s ever tied an animal to one. People have got married here to be in with the family that has the branch over its wall.\n\nI was doing the beds. I came out, and there was a man painting a white hand on Gertrud. He\'d got such a nice face. He said it\'s for the roof. They\'re building a fort, southeast of here, and the walls are up, and it\'s hot.\n\nI said, "This is shade. You\'re standing in it." And he looked up, and he said, "Oh, yes." And he went and painted the next one.\n\nThey\'re coming with the saws on Friday.',
    wait: 'I\'ve scrubbed it and it won\'t come off. I\'ve put a tablecloth round her.',
    done: 'Friday. I sat out here on a chair the whole day. Half the street did. We\'d got pans. Bessa had the good broom. Nobody came.\n\nIt\'s still there, the hand. My girl\'s put her own on top of it, in blue, and now they all want to do one. She\'s got nineteen hands on her.\n\nShe dropped a fig this morning. On the table, right in front of me. I know that it was only ripe. I said thank you anyway. One can, it isn\'t water.',
    goals: [hold('shade_fort', 'Shade Fort taken')], pay: { gear: ['chest', 'head', 'offhand'], rarity: 'rare' },
  },
  worthless: {
    level: 34, name: 'Good, Then You Won\'t Mind', giver: 'ebbe', after: ['terribly_salt'], minLevel: 32, weight: 1.6, hard: true,
    text: 'A gentleman came, with a white hand on him. He said, "Is that a lake?" I said, "It\'s salt!" I was very quick.\n\nHe said, "Good. Then you won\'t mind if we have it." There\'s a kiln somewhere, and they want water for the clay, any water. Sweet water\'s always somebody\'s, he said, there\'d be trouble. So he\'s put us down as "salt, worthless, nine hundred barrels a day".\n\nI can\'t tell him! I can\'t say, "Stop, it\'s sweet", I\'m under oath! I stood there and nodded. They\'ve built a fort at the red steps, for the pipes. I\'ve sent them a cake.\n\nThere\'s nothing wrong, of course. Isn\'t it bright?',
    wait: 'Northwest, up the steps. If they ask, you\'re from nowhere, and you\'ve never had a drink.',
    done: 'They\'ve gone? What a pity. I mean about the cake.\n\nIt\'s down by two fingers. I measured, at night, with my sleeve rolled up. It\'ll come back. That is, it won\'t, it\'s salt, it only sits there.\n\nI\'ll tell you something. When he wrote down "worthless" I nearly hit him. I had my hand up. I\'ve never hit anybody. I had to pretend that I was waving.',
    goals: [hold('red_step_fort', 'Red Step Fort taken')], pay: { gear: ['weapon', 'legs', 'ring'], rarity: 'rare' },
  },
  light_on: {
    level: 34, name: 'I Work Nights', giver: 'nila', after: ['washing_water'], minLevel: 32, weight: 1.3,
    text: 'Seven royal bedrooms, and every one of them slept with the light on. I don\'t mind that. They\'re dead, they don\'t sit up.\n\nBut now there\'s a hill out east with a light on it as big as a house, and it goes round! All night! I came out of the tombs with a jar under each arm, and I was lit up like an altar. Somebody clapped.\n\nIt\'s called East Glare. I work nights, that\'s the whole idea of me. I\'ve been behind this rock for two weeks with nineteen jars, and there are people in the Row who are waiting. Would you go and turn it off? I\'d do it myself, but you see the difficulty.',
    wait: 'Go by day. I know. I\'ve never tried it, but I\'m told that it works.',
    done: 'Dark! Look at that. You can\'t see a thing. Isn\'t it gorgeous?\n\nAll nineteen in one night. I was home by four. There\'s an old woman on the Row who has sat up for me every night with a candle, so that I\'d find the door. I said, "They\'ll see you." She said, "They\'ve got theirs and I\'ve got mine."\n\nI\'ve pinched the big lens. I don\'t know what for. I\'ve put it in a royal bedroom.',
    goals: [hold('east_glare', 'East Glare turned off')], pay: { gear: ['back', 'hands', 'neck'] },
  },
  halfway: {
    level: 36, name: 'To What, Nele?', giver: 'nele', after: ['in_step', 'boots'], minLevel: 33, weight: 2.2, hard: true, group: 3,
    text: 'I tell everybody that they\'re halfway. It cheers them up. It\'s been true for thirty years.\n\nSandlock\'s shut the road. Both ends. There\'s a door in it, would you believe, a door in the desert, with a bolt. Nobody can go on and nobody can go back. I\'ve a hundred and forty people under this cloth. I\'ve got a wedding. I\'ve got a man with a cart full of somebody else\'s furniture. They came for one night, in the spring.\n\nI said it this morning, out of habit. "You\'re halfway!" And an old fellow looked up, and he said, "To what, Nele?"\n\nIt wants opening, that door. Take friends.',
    wait: 'Southeast, just there. You can hear the bolt go at night. Everybody stops talking.',
    done: 'They went this morning, all at once, both ways. It was like shaking out a blanket.\n\nThe wedding went first. They\'d had it here, in the end. They\'ve sewn a piece on, off the groom\'s good shirt.\n\nIt\'s so quiet. I went along and rolled up the beds. And then there was a bell, and a fellow came in from the west with two goats, and he said, "Is it far?"\n\n"You\'re halfway," I said. Oh, I did enjoy that.',
    goals: [hold('sandlock', 'Sandlock taken')], pay: { gear: ['weapon', 'feet', 'back'], rarity: 'epic', ilvl: 37 },
  },
  the_book: {
    level: 36, name: 'The Buyer', giver: 'juna', after: ['thumb', 'for_ruo', 'roof_tax'], minLevel: 33, weight: 2.4, hard: true, group: 3,
    text: 'Did you know that it\'s all in one book? Everybody who was ever born here, and what they drank, and what they owe for it? They\'ve got it out east, haven\'t they, in the Bleached Keep, on a table, with a ribbon in?\n\nAnd do you know who arranged the sale? Would you believe Tamun? Wasn\'t he vizier here once, wasn\'t he wrapped, and buried with honours? He\'d been paid in advance. So he got up again.\n\nCan one try a man who\'s been buried? I\'ve decided that one can. But I\'ll want the book for evidence, and they won\'t hand it over, will they? Would you take some friends, and bring it to me?',
    wait: 'Is it a long way? Have you got water? Has somebody got a hand over it?',
    done: 'It\'s heavy, isn\'t it? Would you put it there?\n\nI\'ve read my own page. Shall I tell you what it says? "Juna. Washed, one cup. Cried, half a cup." They\'d charged my mother for it. Did she ever say? She never did.\n\nWhat do I do with it? If I burn it, isn\'t that evidence? If I give it back to the Measure, what was it all for?\n\nUme wants it for the paper. She says that one can wash that, and write on it again. Can one? Shall we see?',
    goals: [hold('bleached_keep', 'The Bleached Keep taken')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 37 },
  },
  new_page: {
    level: 36, name: 'Put Apple', giver: 'ume', after: ['the_book'], minLevel: 33, weight: 1.1,
    text: 'Sand gets it out! I\'ve done four already. You rub, and you shake, and up it comes, a whole clean page, with a name at the top and nothing under it.\n\nOnly I don\'t care for that. It looks as if they\'d never been. Somebody ought to go round, and ask people what they want put. Not what they owe! They all know that, to the gill. What they\'d like it to say.\n\nYou\'ve got the legs. Start with the far ones. Gran Marta down at the Harbour, and Nele, and Rufa at the inn. And that poor boy who cuts salt, he\'s got two pages. I\'ll have the ink ready.',
    wait: 'Write it down just as they say it. Don\'t you go making it better.',
    done: 'Is that all they said? I\'d have thought they\'d go on for hours! You ask a person what they owe, and it\'s three days. You ask what they are, and it\'s "Oh, put apple."\n\nIt comes up lovely. Only you can\'t get it quite white. Hold it to the sun, look, and there\'s still a bit of the old writing. Juna says that\'s as it should be. I say that it wants another go.\n\nThere\'s nine thousand to do. Well! I\'ve got the evenings.',
    goals: [[ask('gran', 'Gran Saltwater\'s page', 'What would I like it to say? Nobody\'s ever asked. Put Marta. And then leave room, would you, dear, in case the rest of it comes to me. And put that I once said yes to somebody.'), ask('nele', 'Nele\'s page', 'Put that I said they were halfway. No. Put how many. I\'ve kept count, on the tent pole. It\'s all the little scratches.'), ask('rufa', 'Rufa\'s page', '"Came in, sat down, had her feet up for five minutes." When? I don\'t know when. Put it anyway, it\'ll make people wonder.'), ask('ib', 'Ib\'s two pages', 'Mine can say salt. That\'s all right, I like salt. His? Put apple. Just that. He\'d know.')], [see('Take the four pages to Ume')]], pay: { gear: ['ring', 'back'], goods: { potion: 4, date_goat: 3 } },
  },
};
