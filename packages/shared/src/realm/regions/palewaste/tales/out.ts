import { by, explore, find, kill, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The uninvited, the last stop, the gap in the teeth, and whoever had been wondering. Levels 37 to 41. */
export const OUT: Readonly<Record<string, TaleDraft>> = {
  no_chair: {
    level: 38, name: 'There Were Twelve Too Many', giver: 'sabeth', after: ['transferred'], minLevel: 36, weight: 1.4,
    text: 'There are people walking about on the roof of the hall, west of here. They aren\'t on anybody\'s list. I can\'t bear that.\n\nI asked one. From behind a chimney. He said that he\'d been invited. They all had. There were twelve too many, somebody\'d added it up wrong, and they were asked to wait in the passage while chairs were found. They\'ve been in the passage for nine hundred years. They\'ve come up for some air.\n\nThey each had a card with their name on it, for the table. They\'ve dropped them all over the snow. Bring me six? And don\'t let them take your arm. They\'ll want you to come and explain.',
    wait: 'I know how it happens. One carries a two. I\'ve done it myself, and it was boots.',
    done: '"Baroness Ott." "Mr. Penn, and friend." "The gentleman from the Customs."\n\n"And friend"! He\'ll have brought somebody. He\'ll have told them that it would be lovely.\n\nI\'ve started a new page. I haven\'t put a heading. I\'ve only written them down, one under the other, and it says that they were there.\n\nIt\'s odd. I\'ve put three hundred men out of the world with this pen. I didn\'t know that it went the other way.',
    goals: [use('place_card', 6, 'Cards picked up', 'iced_hall'), kill('unseated', 7, 'Those who would like it explained', 'iced_hall')], pay: { gear: ['feet', 'head', 'ring'] },
  },
  some_mistake: {
    level: 38, name: 'There Has Been Some Mistake', giver: 'sabeth', after: ['no_chair'], minLevel: 36, weight: 1.7, hard: true,
    text: 'There\'s one of them whom I can\'t write down. He won\'t have it. He came here himself, at night, and he stood over my crate, and he read my page. And he said, "I am not on this. I am on the other."\n\nLord Below-the-Salt. He\'d been told that he would be next to the Queen. He has been telling the rest of them so ever since, and he says that when the chairs come he\'ll see who gets one.\n\nThere won\'t be any chairs. He\'d sooner that nobody sat down at all. He has started turning people back at the stairs, and some of them had only gone to look.\n\nHe goes round in a circle when he\'s angry, with the axe out. Step back, and let him finish.',
    wait: 'He\'s left a thumb mark on my page. I\'ve drawn a little frame round it.',
    done: 'It was in his glove? His card?\n\n"Next to the Baroness Ott. She is rather deaf. Please be kind."\n\nHe\'d known all along. He\'d had it on him the whole time.\n\nI\'ve put him in. Next to the Baroness. It\'s only a page, but they\'re side by side.',
    goals: [kill('below_the_salt', 1, 'His lordship shown his place', 'iced_hall')], pay: { gear: ['weapon', 'chest', 'hands'], rarity: 'rare' },
  },
  leave_granted: {
    level: 40, name: 'The Wrong Door', giver: 'yarrow', after: ['presently'], minLevel: 37, weight: 1.4,
    text: 'There\'s a letter that never came. It\'d have been two years ago. We\'d asked for leave, all four hundred of us, we\'d all signed. And the Captain said that it was gone up to headquarters, and there\'d be an answer presently.\n\nAnd I believed him, that time. Because I saw the lad set off with the bag. And I think that I saw him come back. It was snowing. He went by the fort, he\'d not seen it, and he went on to the northwest with his head down.\n\nThere\'s cracks out there with rooms under them. Would you go and see? I\'ve told the others that I\'m looking for firewood.',
    wait: 'I don\'t say that it was a yes. I only say that I\'d like to know that it wasn\'t.',
    done: '"The Twentieth may be released, at the discretion of their commanding officer." And the date\'s on it.\n\nHe\'d got it. He\'d got it in his bag. And he went in at the wrong door, and they sat him down, and gave him a napkin.\n\nAnd there\'s this on the back. "His Majesty regrets."\n\nThere. That\'s the first time that any of them has.\n\nI\'m going to read it out tonight. I\'m going to read them both sides.',
    goals: [find('courier_1', 'The lad with the bag'), find('hollow_1', 'A room under the ice')], pay: { gear: ['legs', 'shoulders', 'trinket'] },
  },
  a_big_one: {
    level: 38, name: 'There Was a Big One Before Me', giver: 'wick', after: ['a_horse'], minLevel: 36, weight: 1.3,
    text: 'He says that there was somebody before me. At the glass. I said, "Who?" and he did a drawing, and it\'s a man, and he\'s got a shovel. And he breathed on it for him! And then he went away and he never came back.\n\nHe\'s not cross. He only wants to know if he\'s all right. He thinks that he might\'ve been cold.\n\nI\'m not allowed past the wall. But I asked Mr. Orrin, because he knows everybody, and he says there\'s a digger who sits out by himself, a long way northwest, past Whitefall. And he threw his shovel away. So it might be him!\n\nYou\'ve got to ask him if he remembers the horse.',
    wait: 'I\'ve told him that you\'ve gone to look. He\'s put you in the drawing. You\'ve got very big feet.',
    done: 'He remembers! And he\'s kept it?\n\nThat\'s not fair, mine all melt.\n\nI\'ll tell him tonight. I\'ll do the shovel, and then I\'ll cross it out, and then I\'ll do a man lying down, no, that looks dead. I\'ll do him with a cup of tea.\n\nHe\'ll like that. He worries. He\'s the only one down there that\'s got time to.',
    goals: [find('deserter_1', 'The digger who threw it away')], pay: { gear: ['back', 'wrists', 'ring'] },
  },
  further_out: {
    level: 40, name: 'It Was Further Out Yesterday', giver: 'hoof', after: ['due_at_eight'], minLevel: 37, weight: 1.4,
    text: 'I run to a timetable. There\'s a stop up north, "The Edge". It\'s a post with a board on it, and I turn the horses round there, and I wait for four minutes. That\'s how my father did it.\n\nOnly it was forty yards further out when I was a lad. And it was ten yards further last week. I went up there on Monday, and I waited my four minutes, and I looked behind me, and there wasn\'t any behind me.\n\nWould you see if the post\'s there? And there\'s crabs come up on it, the size of the coach. They\'ve started waiting for me. They know what time I come!',
    wait: 'If you hear a crack, that\'s not it. It\'s when you don\'t hear one.',
    done: 'It\'s still there? With the board on? How far from the drop? Show me. That\'s three yards.\n\nI\'ll not turn round there any more, then. I\'ve been thinking about it. You come at a place from one side your whole life, and you never think that it could just decide.\n\nI\'m going to call it "The Edge (Request Stop)". And if anybody requests it I\'ll have a word with them.',
    goals: [explore('breaking_edge', 'The last stop', { at: by('breaking_edge', 'n', 70, { want: 'flat', within: 70 }), r: 26 }), kill('edge_crab', 6, 'Crabs that knew the time', 'breaking_edge')], pay: { gear: ['chest', 'feet', 'waist'] },
  },
  which_tooth: {
    level: 41, name: 'She Hums', giver: 'tib', after: ['both_names'], minLevel: 39, weight: 1.5,
    text: 'You know my three. There\'s the one who hums. It\'s only four notes, over and over, she does it when I\'m doing the pans.\n\nWell! Ned was right out east with the horses, and there\'s a row of peaks there that they call the King\'s Teeth. And there\'s a gap. And he says that when the wind goes through that gap it does four notes. And he did them. And I dropped the pan.\n\nSo that\'s where she\'s from. She\'s humming the way home!\n\nThere\'s a tree up there, somewhere behind, where people tie on a rag for what they want. If you had somebody who never came home by the gap, that\'s what you\'d do, isn\'t it? Read them for me. All of them.',
    wait: 'I\'ve stopped doing the pans for now. I don\'t like to start her off.',
    done: '"Let Elin come home by the gap."\n\nElin. Well, don\'t everybody look at me.\n\nElin?\n\nShe\'s stopped. She was right in the middle of it, and she\'s stopped. She did the fourth one, and then there was a sort of a fifth, that I\'d never heard, going down. So that\'s how it ends.\n\nOh, it\'s very quiet. I\'ll want to get used to that. She\'ll have to have a stone. It\'s old Tib, for two unknown.',
    goals: [explore('kings_teeth', 'The gap in the teeth', { r: 45 }), find('ribbons_1', 'What somebody wanted')], pay: { gear: ['neck', 'head', 'offhand'] },
  },
  five_miles: {
    level: 41, name: 'We Are Sorry About That', giver: 'halloran', after: ['borrowed'], minLevel: 38, weight: 1.3,
    text: 'I can\'t find my way back by the villages. They all look at me. So I thought I\'d go by the milestones.\n\nThere\'s the king\'s own road under here somewhere, and the milestones were on that. That lot dug down to every one, to see if there was gold in it. And then they chucked them out on the snow. So they\'re lying about on top now, and it\'s no good, a milestone that\'s been moved, it\'s only a stone with a number on it.\n\nBut if I\'d know what\'s written on them I could put them back in order. There\'s one just north, and there\'s one northeast, further on. The mason used to put a little something on each. For company.',
    wait: 'I\'ve had a look at one already. It was the wrong way up. I read it as "6", and I was quite pleased.',
    done: '"The inn is shut. We are sorry about that."\n\nHe\'d gone out there with his chisel, in all that, and he\'d stood there, and he\'d put that he was sorry about the inn.\n\nI\'ve been driving for that lot for three years, and I never said sorry for a thing. You\'d have a chair under your arm, and there\'d be somebody stood in the door.\n\nI\'m going to have a board made for the cart. I know what I\'m putting on it.',
    goals: [find('stone_2', 'Seven miles'), find('stone_3', 'Five miles')], pay: { gear: ['back', 'hands', 'ring'] },
  },
  out_of_the_ice: {
    level: 39, name: 'He Always Shook It', giver: 'ned', after: ['both_names'], minLevel: 37, weight: 1.3,
    text: 'I\'m being Big Ned. I\'m not big enough. I\'ve got a cushion.\n\nThere\'s a hand comes up out of the ice, southeast. Everybody says that it\'s marble. And Big Ned never drove by without he got down and shook it. And I can\'t! I pull up there every time, and I sit there, and I think, what if it shakes back?\n\nYou do it. And tell me if it\'s warm.\n\nAnd there\'s a box by the road, nearer in. It\'s been there for three weeks. It\'s a nice one, and nobody\'s ever picked it up. The horses won\'t go by it. I think that it\'s somebody\'s idea of a joke, and I don\'t think that it\'s funny.',
    wait: 'I\'ve been practising on the pump.',
    done: 'It was warm. And it\'s got a grip?\n\nAnd the box was a trap. I knew it! I said so to the bay, and he said so to me.\n\nI went out there last night with a lamp. I got down. I\'d got my glove off, and I said, "Good evening, I\'m Little Ned, I\'m for Big Ned."\n\nI\'m not going to tell anybody what it did. But I don\'t need the cushion.',
    goals: [find('shrine_2', 'The hand, and how it feels'), find('bait_1', 'A box nobody has picked up')], pay: { gear: ['hands', 'wrists', 'waist'] },
  },
  no_after_you: {
    level: 39, name: 'No, After You', giver: 'bram', after: ['am_i_very_late'], minLevel: 37, weight: 1.3,
    text: 'I\'m a changed man. I gave somebody a seal yesterday. I didn\'t care for it.\n\nThere\'s two gentlemen to the north, right by the shore, stood in front of a ladder. They\'re dead, but they\'re very well turned out. I\'ve been trying to sell them a seal for six years, and I can\'t get a word in. "After you." "No, after you." It\'s one of them that ought to go first, and neither of them\'ll have it.\n\nYou\'ve got a nice open face. Go and settle it.\n\nAnd there\'s a warm spot on the way, northwest, as big as a room, with a chair in it. I always go round it. Tell me who\'s in there. I can hear them putting out the forks.',
    wait: 'The goat\'s theirs. I asked. It\'s not for sale either.',
    done: 'Is that all that it was? Eleven minutes?\n\nMy brother\'s four minutes older than me. He\'s got a boat, in Skerrow. We\'ve not spoken since I fell off it. He says that I fell, and I say that I was leaning.\n\nI\'ve been sat here with a pencil. "Dear Jan." I\'ve got as far as that. I\'ve sent him a seal.',
    goals: [find('quarrel_1', 'Two gentlemen and a ladder'), find('spring_1', 'The warm spot')], pay: { gear: ['feet', 'legs', 'trinket'] },
  },
  one_candle_short: {
    level: 38, name: 'One Candle Short', giver: 'goose', after: ['returned'], minLevel: 36, weight: 1.3,
    text: 'I\'ve got eleven hundred candles. I\'ve got a book that says so. And every Monday I count them, and it\'s one less.\n\nI don\'t mind that it\'s gone. If somebody\'d sign! I left the book out, and a pencil on a string. And on Tuesday the string had been tied in a bow.\n\nThere\'s a light out on the ice, to the west, that nobody\'s ever owned up to. I\'d like to know if that\'s one of mine. They\'ve got a goose on the bottom.\n\nAnd while you\'re out, I\'m short of a page. It\'s from a book on manners, it was lent out in my grandmother\'s time. Somebody\'s seen it blowing about, southwest. It\'ll be overdue.',
    wait: 'I\'ve counted them again. I did it in the dark, so as not to use one.',
    done: 'It\'s got a goose on? And it was burning, and it was stood where you\'d put it for somebody who was late.\n\nWell, that\'s official. That\'s a light for a guest. You\'re supposed to have one of those, it\'s in the book, it\'s on the page before this. We\'ve never put one out. I thought that somebody had, and I expect that they all thought so too.\n\nI\'ve given it a column. "Lady\'s lamp. One candle, weekly." And I\'ve signed for it. All fifty-two.',
    goals: [find('shrine_1', 'A light that nobody owns up to'), find('page_1', 'A page, overdue')], pay: { gear: ['neck', 'chest', 'shoulders'] },
  },
  behind_him: {
    level: 39, name: 'What Is Behind the Gate', giver: 'sergeant_pike', after: ['airing_them'], minLevel: 36, weight: 1.2,
    text: 'He has taken his helmet off. There is nothing in it, particularly. He holds it under his arm.\n\n"I\'ve had my back to it," he says. "They put you on facing out. You\'re not to turn round. You hear things. I heard a cart go by behind me once, in the summer. I think it was a summer." He thinks. "It smelt of apples.\n\n"I could look now. I\'m off." He doesn\'t. He shifts his feet. "Only it\'d be nine hundred years, wouldn\'t it, all at once. I\'d sooner that somebody went first, and told me. It\'s west. And if there were such a thing as an apple."\n\nHe gives you his pike to hold, and then he takes it back.',
    wait: 'He is standing with his back to it. He has moved round by about a foot.',
    done: 'You tell him about the green line, and the sea after it, quite black. You tell him how loud it is when a piece goes. He nods at each thing, as if he were ticking it off.\n\nHe holds the apple up to the light. It has that whole afternoon in it.\n\n"That\'s her," he says. "That\'s the one that I smelt."\n\nAnd then he turns round. It takes him some time. He has to do it in four goes. And he stands there, with his mouth a little open, and for once nobody has to tell him what to say.',
    goals: [find('view_3', 'What there is, behind him'), find('fruit_10', 'Such a thing as an apple')], pay: { gear: ['offhand', 'waist', 'trinket'] },
  },
  one_buckle: {
    level: 37, name: 'Eleven Buckles', giver: 'boots', after: ['expected'], weight: 1.2,
    text: 'Four hundred pair, and I\'ll tell you which is which with my eyes shut. And there\'s one pair I can\'t put back. It wants a buckle. I\'ve got it down here from my grandad: "One silver, wanting." He\'d got it from his.\n\nThey\'re a lad\'s. About so long. He\'d have been stood there in his socks, while mine took them downstairs, and mine said, "I\'ll have them back to you before the sweet."\n\nThere\'s silver in the ground to the southeast. It\'s off coffins, I\'ll not lie to you, but it\'s good silver. And there\'s a page of some old book blowing round, just north. I want something flat to wrap them in.',
    wait: 'I\'ve done the left one. I\'ve done it twice.',
    done: 'That\'ll do it. That\'s bright, that is. That\'ll see him through.\n\n"One does not look at the empty chair. It is not empty. She is late." Is that what it says? I\'m not wrapping them in that. I\'ll give that to Mr. Tray, he can put it where he can see it.\n\nI\'ve sent them down in the basket. I put a bit of paper in the toe. "Sorry for the wait."\n\nThey\'ve not come up again. But there was a drawing this morning. It\'s a horse. It\'s got boots on. All five.',
    goals: [find('ore_2', 'Silver, for a buckle'), find('page_5', 'Something flat to wrap them in')], pay: { gear: ['feet', 'legs', 'back'] },
  },
};
