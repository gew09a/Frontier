import { ask, by, explore, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';
import { hold } from '../../host.ts';

/**
 * What the Host does in Jadewater, and to whom. It is only looking after things, and it gives a receipt for each. In a country
 * where everybody is minding something for somebody, that sounded quite natural; and on the Steps, where they have had a guest
 * for two hundred years, they thought that it was the host. Levels 28 to 32.
 */
export const CUSTODY: Readonly<Record<string, TaleDraft>> = {
  good_house: {
    level: 29, name: 'We Thought He Had Come Home', giver: 'vigil', after: ['late'], minLevel: 27, weight: 1.4,
    text: 'I must tell you something foolish. Please do not repeat it on the stairs.\n\nThere were soldiers at the gate, in the rain, with a white hand on their coats. I asked who they were. They said, "We are the Host."\n\nYou will understand how it was. We have had a guest for two hundred years. And here, at last, was the host. I gave them the good house, by the rust pool. My brother cried a little.\n\nIt seems that it is only what they are called. They have been there since the spring. One does not ask a guest how long. I have looked, and there is no rule at all about what one may ask a host.',
    wait: 'They call it Rustwater Camp. It was the Good House. You will know it by the bowls. They wash their feet in them.',
    done: 'They have gone? And did not say good night. No. They would not know that there is somebody to say it to.\n\nTwo hundred years we have wondered what he would be like. My brother thought tall. I thought that he would be sorry to have kept us waiting.\n\nI find that I am glad it was not he. I have washed the bowls twice. Then I washed them again, and that was only temper.',
    goals: [hold('rustwater_camp', 'Rustwater Camp cleared')], pay: { gear: ['chest', 'feet', 'back'] },
  },
  aunts: {
    level: 29, name: 'One Does Not Touch an Aunt', giver: 'oil', after: ['late'], minLevel: 27, weight: 1.2,
    text: 'You step quite well. I heard you only four times.\n\nWest of here there are big trees that we call the aunts. One does not touch an aunt. The soldiers have cut a mouth in every one, and hung a cup under it. It is for their tents. They smear it on, and the rain comes through, and they go back and cut a second mouth.\n\nI have hunted in that wood for thirty years, and I know what it sounds like. It drips. It always drips. This is slower.\n\nI cannot go in there and be quiet. So I am sending you. You are not quiet.',
    wait: 'Step where it is wet. Not where it is sticky. You would be there until my feast day.',
    done: 'I went along behind you with clay. One puts it in with two fingers. I have done sixty.\n\nIt is what one does for a grown person who is ill, and who would sooner that one did not look. So I looked at my feet.\n\nThey will have scars. I told them that I had seen worse. That is what my aunt said to me.',
    goals: [hold('bleeding_trees', 'The Bleeding Trees left in peace')], pay: { gear: ['hands', 'legs', 'waist'] },
  },
  which_lark: {
    level: 29, name: 'Which Lark', giver: 'wim', after: ['off_what'], minLevel: 27, weight: 1.2,
    text: 'There\'s a toll up the north road, with orchids on it. It\'s the only toll I\'ve ever seen with orchids on it. They ask you what ship you\'re off, and they\'ve got a list.\n\nOff the Lark, that\'s old family, that\'s tuppence. Off the Second Lark, that\'s a shilling. I said why? He said, "Doubtful provenance."\n\nIt was the first lot told them that. I know it was. Eighty years they\'ve been waiting to tell somebody!\n\nI\'ve stood behind that beam for three hours, with nine mules, being doubtful. And one of the first lot went by, and she lifted her hat to me. She hasn\'t got a hat. She\'d borrowed it.',
    wait: 'Don\'t say who sent you. Or say it was the first lot. Say that they were very rude about it.',
    done: 'And the list? You\'ve got the list?\n\nIt says "Lark, 41 persons." It just says Lark. All of us, one after another, with the same tick. They\'d never been told. They were only taking a shilling off anybody who looked cross.\n\nI\'ll have to go and say something to the first lot now. I don\'t know what. I\'ve never had to say anything to them but the one thing.',
    goals: [hold('orchid_toll', 'The Orchid Toll lifted')], pay: { gear: ['wrists', 'back', 'ring'] },
  },
  tar: {
    level: 29, name: 'There Has Been a Complaint', giver: 'short_vigil', after: ['supper'], minLevel: 27, weight: 1.2,
    text: 'My father carried the basket for forty years, and his father before him. There were no complaints. I have always said so to people. It is the one thing that we say about ourselves.\n\nThis morning I tasted the eels. One should taste what one gives. They taste of roof.\n\nThere is a yard up in the hills, where they boil the sap for their fire pots. What they do not want they tip out, and the stream has it, and the eel has it from the stream. I have asked at the gate. They said it was a sticky yard, and what had I expected?\n\nI had expected eels.',
    wait: 'Northwest, uphill. If your boots stay behind, you have found it.',
    done: 'I have thrown back nineteen. The twentieth I cooked, and I ate it on the top step, all of it, with the skin. It was only fair.\n\nThe water will be clean by the next moon. Until then it is rice.\n\nI sent a note down with the basket, to say why. I do not think that anybody can read it. But I have never before had to say that I was sorry about supper.',
    goals: [hold('sticky_yard', 'Sticky Yard shut')], pay: { gear: ['hands', 'offhand', 'neck'] },
  },
  bittern: {
    level: 29, name: 'The Second Half of a Bittern', giver: 'poll', after: ['songbook'], minLevel: 27, weight: 1.6, hard: true,
    text: 'Do you know what a bittern does? He goes "oomp". Once. Then he waits, and if one is very patient he goes "oomp" again, only lower. I have the first one. Number two hundred and six. I\'ve sat in those reeds for eleven springs waiting for the second!\n\nThey have built a fort on him.\n\nThey call it Bittern Fort. Somebody must have heard him, then. Somebody in there stood on the bank, with a spade, and heard that, and thought what a nice name.\n\nThere\'s a trumpet now. It does do two notes. They\'re both dreadful.',
    wait: 'East, in the reeds. If you hear an "oomp", stand absolutely still, whatever is hitting you.',
    done: 'I went down there as soon as it was quiet. I sat until my feet went. And about four in the morning he did it.\n\nIt was lower. It was so much lower than I thought! It isn\'t a song at all, it\'s a sort of a chair being moved.\n\nI\'ve written it in. Number two hundred and six, complete. I had to stop and blow my nose, and of course that finished it. He\'s gone to the next pond.',
    goals: [hold('bittern_fort', 'Bittern Fort taken')], pay: { gear: ['weapon', 'head', 'shoulders'], rarity: 'rare' },
  },
  no_rest: {
    level: 30, name: 'Two, and Two, and Two, and Two', giver: 'old_measure', after: ['listen'], minLevel: 28, weight: 1.6, hard: true,
    text: 'He has his hand in the air. It does not come down.\n\nYou listen. There is a drum, to the north, behind a wall. They march to it in there, round and round in the mud. Two, and two, and two, and two. There is no rest in it. Whoever beats it does not know that there ought to be one.\n\nThe old one is waiting for it. His arm has begun to shake. It has been a good while, by the look of the grass.\n\nHe turns, and he looks at you, and then at the wall. Then he looks at your sword, which he has never done before.',
    wait: 'His hand is still up. He is holding it there with the other one.',
    done: 'It has stopped. You hear the leaves drip, and a frog, and somebody a long way off, dropping a bucket.\n\nHe lets it go on. He lets it go on for much longer than you would have.\n\nThen the hand comes down on his knee, quite softly. He shuts his eyes. He pushes something across the moss to you with one finger. It is a drumstick, bitten through.',
    goals: [hold('fort_mildew', 'The drum in Fort Mildew silenced')], pay: { gear: ['chest', 'shoulders', 'ring'], rarity: 'rare' },
  },
  cabbages: {
    level: 29, name: 'Three Blinks Is Cabbages', giver: 'otho', after: ['bitterbark'], minLevel: 27, weight: 1.2,
    text: 'There\'s a star that\'s come down to live on the hill by the sea! It goes on and off. So I got the lamp and I put my hat on it and off it, and I did three. And it did three back.\n\nAnd the next day a man came with a cart, and it was cabbages. Forty! He said, "Who signed for these?" and I said it was me, and I did my name.\n\nDoctor Blount says that it\'s not a star. She says it\'s soldiers, and they do it when there\'s a boat, and then the boat doesn\'t get here. She was cross, and then she wasn\'t, and then we had cabbage.\n\nI did five last night. I don\'t know what five is. I think it was cross.',
    wait: 'It\'s called Heron Lamp, the cart man said. Don\'t blink at it! You could get anything.',
    done: 'It\'s gone out. I looked from the bed, and from the step, and from on top of Principal.\n\nBerta says there were three boats in this morning, and one of them had letters in it. And oranges. I\'ve never seen one of those. It\'s a ball, and there\'s another one inside.\n\nI did three with the lamp, just to say that I was sorry. Nobody came. I still think it was a bit of a star.',
    goals: [hold('heron_lamp', 'The Heron Lamp put out')], pay: { gear: ['head', 'feet', 'trinket'], goods: { eel_skewer: 3 } },
  },
  roll: {
    level: 30, name: 'Absent From Roll', giver: 'blount', after: ['moth_dust'], minLevel: 28, weight: 1.4,
    text: 'I\'ve eleven beds. There are fourteen boys lying on the ground in that camp to the east, under canvas, with water coming through on them, and every one of them is asleep.\n\nIt\'s the fever. I went over there with bark. I told the sergeant. He\'s got a list, and he calls it twice a day, and whoever doesn\'t answer is struck off. No rations for anybody who\'s been struck off. "They\'ve been told," he said.\n\nThey\'ve been told! They\'re asleep!\n\nI asked if I could have them, and he offered me a receipt. I\'ve turned people over for eleven years. I\'m asking you to go and turn that camp over.',
    wait: 'Don\'t step on anybody. They\'ll be the ones who aren\'t shouting.',
    done: 'Fourteen. We\'ve put them head to foot, and two in the kitchen. Small Otho\'s reading them the list, all their names, every morning and every night. He says that if somebody says yes, he gets a cabbage.\n\nOne did. This morning. "Here," he said. He was quite cross about it.\n\nI\'ve crossed out "eleven beds" on the board. I\'ve had to write "about".',
    goals: [hold('leaking_tents', 'Leaking Tents turned over')], pay: { gear: ['chest', 'legs', 'offhand'], goods: { potion: 3 } },
  },
  six_bell: {
    level: 30, name: 'Would You Please Cough', giver: 'sixth', after: ['loose_water'], minLevel: 28, weight: 1.2,
    text: 'You hear it? There is a gate on the road down to the town, and when a cart goes through they strike a bell. Once for a cart. Twice for a cart with a cow.\n\nThat is the six. I know its voice. Somebody left it behind on the stairs, when I left. They have given a receipt for it to the frogs, I suppose. There was nobody else there.\n\nIt is a small bell. One rings it when the lamps are lit, and then people go in. And now it says "cow". I lie here at night and I hear it say "cow", and I think, that is m\n\nThank you. That was a very good cough.',
    wait: 'Southwest. It has a chip in the rim. I do not say how I know about the chip.',
    done: 'It is here. I have put a cloth round it.\n\nI shall take it back up the steps when I have learned how to do that. It is a question of what one says at the door. "Here is the bell" is quite good. "Here is" and then the bell. There is nobody in it at all.\n\nI rang it once, tonight. Down on the road, a man with a cow looked up, and took off his hat, and went home.',
    goals: [hold('frog_gate', 'The Frog Gate down')], pay: { gear: ['wrists', 'neck', 'waist'] },
  },
  extra_lamp: {
    level: 30, name: 'Nine Hundred and One', giver: 'dayafter', after: ['late'], minLevel: 28, weight: 1.2,
    text: 'Sorry. Are you busy? It\'s only that I\'ve counted, and there are nine hundred and one.\n\nThere\'s a fire on the hill, to the northeast. Somebody lights it, every night, before I\'ve got to the first landing. And the old ones look out of the window, and they say, "There, he is early!" They\'re so pleased. I haven\'t said.\n\nIt\'s called the Dry Season Beacon. It\'s to be lit when the dry season comes, and then the soldiers all march up here. That\'s what the man told me. I said that there isn\'t a dry season. He\'d been told to wait for it. He\'s lighting it to keep in practice.\n\nI don\'t mind them. I just can\'t be earlier than that, sorry.',
    wait: 'If it\'s lit, it\'s lit. Could you put it out from the top down? That\'s how I\'d do it. Sorry.',
    done: 'Nine hundred. I went up twice. I went up and I touched each one.\n\nThey were at the window, and it was dark for a bit. I could hear them not saying anything. And then I got to the first landing and I lit it, and somebody said, "There he is."\n\nThey didn\'t say late. They didn\'t say early either. Sorry. I\'ve got something in my eye. It\'s the oil.',
    goals: [hold('dry_season_beacon', 'The Dry Season Beacon put out')], pay: { gear: ['back', 'ring', 'trinket'] },
  },
  dry_ground: {
    level: 30, name: 'They Tip It Out', giver: 'yssa', after: ['at_home'], minLevel: 28, weight: 1.3,
    text: 'Hold still, you\'re dripping. Thank you. No. I didn\'t say that.\n\nThere\'s a camp up north of here on the last dry hill. They\'ve a ditch round it. They\'ve dug it to keep the water off, and it fills, and then two men come with buckets and they take it to the edge and they tip it out. On the ground. On purpose. All day.\n\nI lay in the grass and watched them do it. I counted sixty buckets, and then I had to put my face in my sleeve. My mother went forty years on less than that.\n\nAnd if they see somebody with a jar, they take the jar. They\'ve got a pile of them. They give you a paper.',
    wait: 'I\'ll not tell you what to do with them. If there\'s a full bucket, though, put a hand over it.',
    done: 'You\'ve wet sleeves. You did, didn\'t you? You put your hand over it.\n\nNine jars. You stood them in a row for me, and one\'s mine, and I know who four of the others are. So I\'m not the only one that comes here at night, and puts out a hand. I\'d thought I was.\n\nI\'ve left them there, by the stone. In the morning they\'d all gone, and they were full. Don\'t tell Orru.',
    goals: [[hold('last_dry_camp', 'Last Dry Camp broken up')], [explore('last_wet_stone', 'The jars set down by the wet stone', { at: by('last_wet_stone'), r: 45 })]], pay: { gear: ['feet', 'hands', 'neck'] },
  },
  one_wood: {
    level: 31, name: 'Received: One Wood', giver: 'nets', after: ['with_her'], minLevel: 29, weight: 1.6, hard: true,
    text: 'I have been given a paper. It says, "Received, one wood, into care. To be returned as found." There is a white hand under it.\n\nA knot I understand. When a thing is with somebody, the cord goes from the one to the other, and one can put a finger on it. I have tried to tie this. I tied the wood, and I tied the hand, and there is no cord long enough, because they do not say where they live.\n\nThey have a fort to the east, and they are cutting a road from it, quite straight, to the temple. It is called Billhook. The wood is not being looked after at all. It is being burnt, under soup.',
    wait: 'I do not ask you to bring it back as found. I ask you to go and find who has it.',
    done: 'So. I have untied it. It took me the whole night, it was a very poor knot, I was angry when I made it.\n\nI have kept the paper. "To be returned as found." I read it to the children, and one of them asked whether the trees will be angry when they come home and see it.\n\nI did not have an answer. I have sent her out to plant some. It is what one gives children when one has not got an answer.',
    goals: [hold('fort_billhook', 'Fort Billhook taken')], pay: { gear: ['weapon', 'legs', 'head'], rarity: 'rare' },
  },
  one_coast: {
    level: 31, name: 'Item: One Coast, Wet', giver: 'percy', ender: 'crewe', after: ['resigned', 'roll', 'six_bell'], minLevel: 29, weight: 0.9,
    text: 'People will bring me papers. I suppose I\'ve a face for it. That\'s Doctor Blount\'s receipt, that\'s for a bell, and this is for, I beg your pardon, a wood.\n\nThey\'re numbered. I only wanted them in order!\n\nThey run from one to six hundred and four. It isn\'t receipts at all. It\'s a stock list. They\'re not minding the place, they\'re counting it, before it\'s shipped. The last one\'s got tomorrow\'s date on. It says, "Verdance, harbour of. One. With contents."\n\nContents! That\'s Miss Voss! Would you ask the Factor if I\'ve read it right? And then the Harbourmaster, please, quickly.',
    wait: 'I\'d run, only I\'ve got my slippers on. I resigned in them.',
    done: 'With contents. I see.\n\nI\'ve had a letter from them as well. It came with the fish. "The harbour will be taken into care, for one season." They\'d filled that in on the line themselves.\n\nI\'ve got a stamp that says that. I had it made. I\'ve put it on nine hundred people, and I\'ve put it on myself, and there is not one person in this town who doesn\'t know what one season is.\n\nSit down a moment. No. Don\'t. I think we had better both stand.',
    goals: [[ask('factor', 'The Factor reads it', 'Six hundred and four entries, no crossings out. Admirable. And here is a column for "wastage in transit". That is people, you know. One always puts it under W. I did so for nine years. I should go to the Harbourmaster now. I should go at a run, if I were a person who had listened sooner.')], [see('Take the list to Philomena Crewe')]], pay: { gear: ['ring', 'trinket'], goods: { potion: 3 } },
  },
  one_season: {
    level: 32, name: 'For One Season', giver: 'crewe', after: ['one_coast', 'one_wood'], minLevel: 30, weight: 2.2, hard: true, group: 3,
    text: 'I\'ve sat in this chair for fourteen years, and I\'ve told everybody that I was keeping it warm. He\'s not coming, the real one. I don\'t believe that I ever thought he was.\n\nSo if somebody\'s going to take my harbour into care, he\'ll have to talk to me about it.\n\nThey\'re at the Green Stockade, half an hour east. It\'s a lizard who runs it, in a green coat. He was a potter, up on the Steps, and he was a good one. He used to glaze bowls. He says that copper is difficult. He told my clerk that this town would come out a lovely colour.\n\nTake people with you. I\'d come. I\'ve got to be here, in case anybody asks who\'s in charge.',
    wait: 'Name, business, length of stay. Put "until it\'s done".',
    done: 'It\'s down? All of it?\n\nI went and stood on the landing. I thought there\'d be cheering. They were all out there, on the third-year floors, on the roofs, with their buckets. They looked at me, and nobody said a word. And then Connie Hatch called out, "Is that it, then, Harbourmaster?"\n\nI said, "That\'s it. Go to bed."\n\nI\'ve thrown the stamp in the harbour. It floated. I\'ve had to send a boy out after it.',
    goals: [hold('green_stockade', 'The Green Stockade taken')], pay: { gear: ['weapon', 'chest', 'neck'], rarity: 'epic', ilvl: 33 },
  },
  off_nothing: {
    level: 32, name: 'Off Nothing', giver: 'marjory', after: ['off_what', 'which_lark'], minLevel: 30, weight: 2.2, hard: true, group: 3,
    text: 'We asked them what they were off. You ask everybody. They stood there on the beach with their bundles, wet through, and one said, "We\'re off nothing. We walked."\n\nSo we gave them soup. We gave them the old keep to dry out in, it\'s only up the hill, nobody was using it. That was forty of them.\n\nIt\'s six hundred now. It\'s gone mouldy, and they say it\'s our damp. They come down of an evening and they take somebody up there to scrub, and it\'s three weeks, and they come home and they won\'t sit down at the table with you.\n\nWe leave a thing out, here, if it\'ll spoil your dinner. I\'m not leaving it out. I let them in. That was me.',
    wait: 'Fetch some others to go with you. I\'ll have the pot on. For whoever comes down.',
    done: 'Eleven of ours came down. And nine of theirs, with no coats on. Boys. They stood on the beach, just where the others did.\n\nAnd I thought, no. No, not again, I\'ve learnt.\n\nAnd one of them said, "Please, missus, we\'re off the Keep." So we\'re off to cut them a notch. What else can you do? Everybody\'s off something. But they\'re doing the washing-up.',
    goals: [hold('mouldering_keep', 'The Mouldering Keep taken')], pay: { gear: ['weapon', 'shoulders', 'offhand'], rarity: 'epic', ilvl: 33 },
  },
};
