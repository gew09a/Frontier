import { collect, explore, kill, see, use, useOn } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** Those who came to ask, the mill that grinds what nobody asks for, and those who keep it all until somebody does. Levels 14 to 18. */
export const WAITING: Readonly<Record<string, TaleDraft>> = {
  forty_blankets: {
    level: 14, name: 'From Nobody in Particular', giver: 'idony', ender: 'ines', after: ['letters'], weight: 0.4,
    text: 'There\'s a camp in the middle of the fen. Upriver people. They walk all the way down here, and sit in a chair, and look at the water. They\'ve written to ask whether they may stay. I haven\'t answered. You\'ll have gathered I\'m not a great answerer.\n\nTake them this bundle. Item, blankets, forty, come to rest. I should be obliged if you\'d say they were from nobody in particular.',
    wait: 'Down the river, past the bend. Look for chairs.',
    done: 'Nobody in particular. That\'s the fourth lot we\'ve had from nobody in particular. She buys good wool.\n\nRight. Are you looking, or looked for? Neither? You\'re the first this month. There\'s a knife there, and those are the turnips.',
    goals: [see('Take the blankets to the Waiting')], pay: { goods: { eel_pie: 2 } },
  },
  labels: {
    level: 15, name: 'Kept', giver: 'ines', after: ['forty_blankets'],
    text: 'I try to send people home with something. A ring, a cap. It\'s easier walking if there\'s something in your hand. Lately I haven\'t had to look. It\'s left at the edge of the tents at night, clean, with a label on it.\n\nI don\'t believe in fairies. It\'s the hags, west of here, they\'ve got half the country out on shelves. Get me six of those labels. If they\'ve written down what they\'ve taken, I can use that. If they\'ve written down whom, I can use it more.',
    wait: 'They\'ll be on string. I\'ll say this for them, they\'re tidy.',
    done: '"Boot, left. Came Tuesday. Kept." "Spectacles, one glass. He had been reading." "Woman, about thirty. Red hair. Came with her arms round a boy. Shelf nine. Not separated."\n\nThey haven\'t taken anything. This is stock. I ran stores for nineteen years, and I\'ve never once written down that a man had been reading.',
    goals: [collect('fen_hag', 6, 'Labels', 'keeping', 0.6)], pay: { gear: ['chest', 'waist'] },
  },
  knot: {
    level: 15, name: 'A Bow With a Tuck', giver: 'ines', ender: 'wilkin', after: ['labels'], weight: 0.5,
    text: 'One more thing. I\'ve undone a few hundred of these by now, and one hand ties them all alike. Look. It\'s a double bow, and the loose end\'s tucked back under, so it won\'t come undone in the wet. You wouldn\'t do that on a parcel. You\'d do it for somebody small who runs about.\n\nI\'m told there\'s a clerk in Reedwick who knows about knots, and will go on about them. Let him go on. I\'d like a name. I don\'t care for stock without a signature.',
    wait: 'Don\'t pull it. Let him see it tied.',
    done: 'That\'s a reef, no, it\'s a, you see one takes the left, and then the\n\nIt\'s my shoes. That\'s how she did my shoes. She did them that morning, and I wouldn\'t undo them, I slept in them, I wore them till they came off in pieces. I\'ve tried to do it ever since, with string, in the evenings, and I never could think where the end went.\n\nIt goes under. Of course it does.',
    goals: [see('Show the label to Wilkin')], pay: { goods: { eel_pie: 2, potion: 1 } },
  },
  somebody_nine: {
    level: 16, name: 'From Somebody Who\'s Nine', giver: 'wilkin', ender: 'prudence', after: ['knot'], weight: 0.6,
    text: 'I\'ve thought of a great many things to send her, and I\'ve put them all back. There\'s a music box I never entered. It\'s the only dishonest thing I\'ve done. It came down when I was ten, and I thought, she\'d like that, and I hid it in the stove.\n\nI can\'t go. There\'s the Keep to mind. Also I\'m frightened. She\'d be out past the Waiting somewhere, if it\'s her. Would you take it? Don\'t say it\'s from a clerk. Say it\'s from somebody who\'s nine.',
    wait: 'If she\'s busy, just leave it. No. Don\'t leave it.',
    done: 'Wipe your, oh. What\'s that you\'ve got?\n\nIt wants oil. He never would oil things. Is he eating? Is he warm? Has he got anybody? Chairs. I see. Well, a chair\'s something.\n\nI\'m not what he\'d remember, from the knee down. You make a bargain like ours, and what it takes is whatever you\'d have run away on. Tell him I\'ve still got the shoes. No. Don\'t you tell him. I\'ll tell him.',
    goals: [see('Find Wilkin\'s mother')], pay: { gear: 'trinket' },
  },
  goody_lack: {
    level: 16, name: 'The Living Too', giver: 'ines', after: ['labels'], hard: true, weight: 1.7,
    text: 'Three gone from the tents. Living ones, I mean. A carter, the girl who did our washing, and old Mr Penhallow, who talks to himself, so it was two days before anybody noticed it was quiet.\n\nThere was a label left on each bed. "Man, sad." "Girl, sad." "Man, sad, talks." So one of those creatures has got it into her head to start early. She\'ll have them in wicker, up there. Cut open whatever coops you find, and then stop her. I don\'t want to hear what she says about it.',
    wait: 'Listen for somebody talking to himself. For once it\'ll be useful.',
    done: 'They\'re back. The girl says it was very clean. She says somebody sat by the coop all night, and told her, over and over, there, now it can\'t happen to you.\n\nPeople have been telling me about her. Goody Lack. Five sons on the barges. I\'ve said I\'m not writing that down. I need to be angry until about Thursday.',
    goals: [use('wicker_coop', 4, 'Coops cut open', 'keeping'), kill('goody_lack', 1, 'Goody Lack stopped', 'keeping')], pay: { gear: ['weapon', 'neck', 'chest'], rarity: 'rare' },
  },
  harness: {
    level: 16, name: 'Go On, Laugh', giver: 'fenn',
    text: 'There\'s people here lost husbands. There\'s one lost a street. And I\'m here about a horse. So I say it first, and they have a laugh, and that\'s us introduced.\n\nButton. He went in off the ferry, two springs back, with everything on. There were ninety of us went up into the Highmarch, and what came down again was me and him. There\'s brass lying in the mud by the Millpool, I\'m told. He\'d a crescent on his bit. I\'m not expecting anything. I just don\'t like to think of it lying there.',
    wait: 'It\'ll be green by now. I used to do it every Sunday.',
    done: 'That\'s him. That\'s his, and there\'s the buckle I mended with wire.\n\nHere, though. This strap isn\'t broken. It\'s been undone. And look at the crease in it, that\'s been hung up on a nail.\n\nNow who takes the harness off a drowned horse, and hangs it up?',
    goals: [use('harness', 5, 'Pieces of brass', 'millpool')], pay: { gear: ['wrists', 'hands'] },
  },
  silt: {
    level: 16, name: 'Fine as Flour', giver: 'ines', after: ['labels'],
    text: 'Not everybody stays on a shelf. I\'ve been reading the backs of those labels. When it\'s been a year and a day, and nobody\'s asked, some of them say "to the mill". There\'s a great deal that says "to the mill".\n\nThere\'s a wheel going under that water. You can feel it in the tent pegs. What walks about up there is white all over, and it carries sacks. I want to know what\'s in them. Put your hand in five. Then go and wash it.',
    wait: 'Don\'t breathe it in.',
    done: 'That\'s a tooth. That\'s a corner of a spectacle frame. This is paper, there\'s half a word left on it, and it\'s "dear".\n\nSo that\'s what it grinds. Whatever nobody came for. It goes out with the stream, as fine as flour, and settles in the Mouths, and sets. The hurdles only started it. It\'s everybody who wasn\'t asked after that has stopped the river.',
    goals: [use('silt_sack', 5, 'Sacks looked into', 'millpool'), kill('grist_man', 6, 'Grist men put down', 'millpool')], pay: { gear: ['feet', 'shoulders'] },
  },
  short_measure: {
    level: 16, name: 'Short Measure', giver: 'ines', after: ['silt'], hard: true, group: 3, weight: 2,
    text: 'There\'s a way in. The sack loft\'s still above water, so you go in at the top, and down. Two of my bargemen looked in at the hatch. They say there\'s a pair of scales as big as a cart, and somebody standing at them. He asked them what they weighed.\n\nI know the sort. He decides what\'s to be kept, and what goes down the chute. I\'d like him to stop deciding. Take two or three people. Pick ones who don\'t mind stairs.',
    wait: 'Watch his thumb.',
    done: 'With his thumb on the pan? All that time? There\'s always a thumb.\n\nI\'ll tell you something, as you\'ve been down there. I\'m not waiting for anybody. I found mine in the first week. I wrote "claimed" next to him, and I thought, I\'ll just do the soup tonight, and then I\'ll go home. That\'s two years.\n\nThey think I\'m one of them. I\'d be obliged to you.',
    goals: [kill('weigher', 1, 'The Weigher weighed', 'millpool', { inside: 'sunken_mill' })], pay: { gear: ['chest', 'legs', 'offhand'], rarity: 'rare' },
  },
  nobody_told_him: {
    level: 17, name: 'Is It Dinner Time', giver: 'mercy', after: ['short_measure', 'short_reed'], hard: true, group: 3, weight: 2.2,
    text: 'You\'ll be going on down that mill, they say. Would you give Mr Quern my regards? He was the miller, when I was small. He had flour in his eyebrows. He let us ride up on the hoist.\n\nThey told him, grind what\'s left over, nobody will miss it. And then they all got old, my duck, and it wasn\'t talked about, and I don\'t believe that anybody ever went down and told him he could stop. He\'d never stop by himself. He was so conscientious. I should have gone. I\'ve had ninety years to go in.',
    wait: 'We used to shout up the hoist to him when it was dinner. He always came down for that.',
    done: 'Did you say who it was from? Did he know me?\n\n"Is it dinner time?" Oh, bless him. Oh, he heard.\n\nIt\'s gone out of the floor. Can you feel? I\'ve had that in my feet all my life. I thought it was what feet were like.',
    goals: [kill('miller', 1, 'Quern told he can stop', 'millpool', { inside: 'sunken_mill' })], pay: { gear: ['weapon', 'chest', 'head'], rarity: 'rare' },
  },
  // ── With the hags ──
  overflow: {
    level: 17, name: 'Not Enough Shelves', giver: 'prudence', after: ['somebody_nine'],
    text: 'Mind the step. No, the other step. We\'re full, that\'s all it is. You\'ve no idea what has come down, these two winters. Some of them had lead sewn in. Who does that? We\'ve had to double up. I\'ve people lying next to one another who were never introduced.\n\nThose there\'s no room for won\'t lie still. They stand about in Old Reedwick, getting cold. If they\'ve a label they\'ll settle, they only want to be somebody\'s. You\'ll have to tire them first, poor things, they\'re so strong. Seven. And use a bow.',
    wait: 'Under, and back through. I\'ll show you again if you like, I don\'t mind.',
    done: 'With a bow? Good. You\'d be surprised how many people would just do a knot.\n\nWe thought somebody would come, you see. That\'s all keeping is. You keep a thing nice until they come and ask. A year and a day, we were told, and after that it would be seen to.\n\nI\'ve some I\'ve had for thirty-six years. I do them on Wednesdays. I know all their hands.',
    goals: [useOn('Label and String', 'Tying it with a bow', 'weak', 'settled', 7, 'Settled, and labelled', 'old_reedwick')], pay: { gear: ['shoulders', 'hands'] },
  },
  linen: {
    level: 17, name: 'Tucked In', giver: 'prudence', after: ['overflow'], hard: true, group: 3, weight: 2,
    text: 'I shouldn\'t say this about a colleague. There\'s two of them have the long hall, inside, where the people lie. Linen and Lamp. Lamp\'s no trouble, she does the lights. It\'s Linen.\n\nShe tucks them in. Well, we all do. Only she\'s begun going round the tents at the Waiting, of a night, tucking in people who are still using themselves. She does it so tight. I\'ve spoken to her. She told me to lie down, I looked tired. And I nearly did. Take some friends, and wipe your feet, and don\'t let her get the sheet round you.',
    wait: 'If the lights go out, light them again. She can\'t mend herself with somebody looking.',
    done: 'Did Lamp see? She tucked her in herself? Yes. She would.\n\nI\'ll take over the hall. It\'s only forty rows. Do you know, she\'d never once lost a pillowcase. I shall say that, when we have a proper sit down about her. I shall start with the pillowcases, and see how I get on.',
    goals: [kill('aunt_linen', 1, 'Aunt Linen put to bed', 'keeping', { inside: 'hagmother_mound' })], pay: { gear: ['legs', 'feet', 'ring'], rarity: 'rare' },
  },
  button: {
    level: 18, name: 'Seventeen Hands, Brown', giver: 'fenn', after: ['harness', 'overflow'], hard: true, group: 2, weight: 1.8,
    text: 'I went and asked your hag. I did. I wiped my feet. She looked it up. "Horse, brown. Came Friday, swimming. Not pleased." Swimming!\n\nThey put him out to grass, down at Kettle Mere, and now they can\'t get to him. There\'s something got up out of the water. It isn\'t one of theirs. She says it\'s only the river, all the part of it that couldn\'t get out, and it\'s been waiting so long that it\'s lost its temper. I\'ve one good arm and an apple. I could do with you.',
    wait: 'If he bites you, he likes you. If he doesn\'t, he\'s thinking about it.',
    done: 'He\'s there! He was stood right there, the fat fool, looking at me as if I was late.\n\nHe\'d a label on. "Horse. Kept. Likes his ears done." I never told anybody that. He\'d have had to tell them.\n\nThey all came out of the tents when we walked in, and not one of them laughed. I\'d left the gap and everything.',
    goals: [kill('undertow', 1, 'The Undertow let past', 'kettle_mere')], pay: { gear: ['weapon', 'back', 'ring'], rarity: 'rare' },
  },
  hagmother: {
    level: 18, name: 'Open Her Hands', giver: 'prudence', after: ['overflow', 'nineteenth'], hard: true, group: 3, weight: 2.4,
    text: 'I won\'t have a word said against her. Sabeth was the first, and nobody asked her to. She held it seven years on her own, and then all she asked for was another pair of hands.\n\nBut she can\'t put it down. She\'s every rope there is, and if one goes slack she takes it in, and she\'ll take in that Cradle girl, and whoever\'s next. In at the door, wipe your feet, and through to the end. You\'ll have to open her hands. Bring friends. Gentle ones, if you\'ve got any, but strong.',
    wait: 'A finger at a time. It\'s how you do it with a child, when it\'s got hold of something sharp.',
    done: 'Look at my hands. I\'ve had a rope in them for thirty-six years. I don\'t know what to do with them. They keep going up.\n\nDid she ask you if it was enough? She used to ask us, at night. What did you say?\n\nGood. That\'s right. It doesn\'t matter if it\'s true.\n\nThere, that\'s them going past. That\'s all my shelves. I did label them. They\'ll know who they are.',
    goals: [kill('hagmother', 1, 'The Hagmother\'s hands opened', 'keeping', { inside: 'hagmother_mound' })], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 19 },
  },
  gone_out: {
    level: 18, name: 'River, One', giver: 'prudence', ender: 'idony', after: ['hagmother'], weight: 0.6,
    text: 'Somebody ought to go and tell that girl of the Threechairs\'. I would, but there\'s a bridge, and floors, and I\'d leave prints.\n\nStop at the Drift on the way, where it all used to come ashore. Stand there for a bit and watch it not. Then you can say you\'ve seen it. And give her this, I\'ve written it out fair. "River, one. Given back."',
    wait: 'She\'ll want it for the book. They always want it for the book.',
    done: 'Down three feet since breakfast. I\'ve had to move my desk, the floor isn\'t where it was.\n\nMr Tallis-Vane was out at first light with his pegs. Eleven acres have come up by the Cuttings, black as a hat. And I was standing on them. I\'d been there since four. What comes to rest belongs to whoever finds it. I looked it up.\n\nThat\'s for Mudhaven. I\'ll take it over there myself. And I\'ve opened the drawer. Two hundred and eleven. Can you spell?',
    goals: [explore('drift', 'The Drift, with nothing on it', { r: 40 }), see('Tell the Reeve')], pay: { gear: ['neck', 'waist'], goods: { potion: 3 } },
  },
};
