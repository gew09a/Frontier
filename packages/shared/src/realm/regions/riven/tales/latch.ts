import { ask, by, collect, defend, explore, kill, see, use } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** World's Edge and the Gate: who has the other end, and what a door wants. Levels 49 to 50. The end of the road, for now. */
export const LATCH: Readonly<Record<string, TaleDraft>> = {
  three_oclock: {
    level: 49, name: 'Three, Every Night', giver: 'tobit', after: ['roster'],
    text: 'Don\'t tread on the blue one.\n\nI sit here with my hand on this. It was our washing line. I don\'t see much, so people tell me things, and I\'ve found I would sooner ask the rope. There\'s wind in it, and birds, and the sea\'s in it when there\'s weather. And every night it shakes. Three good shakes. I\'ve always put it down as wind.\n\nBut it\'s at three. I\'m slow, I only thought of it last week. Wind doesn\'t know what time it is. I can\'t get round to the others. Would you put your hand on five of them for me? And don\'t say yes to please me.',
    wait: 'You\'ll want to pull. Don\'t. It\'s manners.',
    done: 'All five. The same three.\n\nThey\'re not pulling, are they. I\'ve thought all this time that they were pulling, that they wanted something, and I couldn\'t make out what it was. They\'re only going down the lane with a stick, and knocking on the posts.\n\nThey\'re waking each other up.',
    goals: [use('taut_rope', 5, 'Ropes listened to', 'worlds_edge')], pay: { gear: ['wrists', 'hands'] },
  },
  ravel: {
    level: 50, name: 'Live Rope', giver: 'tobit', after: ['three_oclock'], hard: true, weight: 1.7,
    text: 'There\'s a drake nests up past the watch posts. The boy says she\'s green. She builds with rope. I don\'t mind about the old ends, we leave those out for her. But she\'s begun on the live ones. She likes them for the spring in them.\n\nI know her. She came down beside me once and put her head on my foot, and it was like having a stove. So I\'m not asking because she\'s wicked. She\'s got eggs, and she\'d be a fool to stop, and we\'d be fools to let her. She breathes first, and then she comes down on you. Mind the blue one.',
    wait: 'You\'ll hear the nest before you see it. It hums. It\'s live rope, it can\'t help it.',
    done: 'That was her. I felt it go out of the ropes.\n\nGive me a minute with my hand on this. They\'ve noticed. It\'s gone quite still. They\'ll have had her on the line every night for years, all that shaking about, and now there\'s none of it.\n\nI gave it a knock. Just the one. I\'ve never done that before. I don\'t know what one knock means. I suppose I\'m asking if they\'re all right.',
    goals: [kill('ravel', 1, 'Ravel brought down', 'worlds_edge')], pay: { gear: ['shoulders', 'back', 'weapon'], rarity: 'rare' },
  },
  a_fortnight: {
    level: 49, name: 'A Fortnight\'s Work', giver: 'nessa', after: ['old_case'],
    text: 'You\'re from the office! You\'re not from the office. Never mind, sit down, sit down, have a bean.\n\nNessa Hale, keeper of the Gate. They wanted somebody for a fortnight while they found a proper one, eightpence a day and a lamp. That\'s twenty-six years in October. I\'ve written. I expect they\'re busy. I didn\'t like to just go, with it being locked, somebody ought to be by a thing like that. So I put some beans in.\n\nIt\'s the moths! They come for the lamp and stay for the beans. If you\'d see to them, and give the rows a drink? There\'s a can. I talk to them, but you needn\'t.',
    wait: 'At the roots, not over the leaves. And mind the runner by the post, that\'s Gerald.',
    done: 'Oh, that\'s better, they\'ve lifted their heads! Look at Gerald.\n\nI\'ll tell you what it does, since you haven\'t asked. It hums. The Gate. It\'s all four of them in there, each pulling its own way, and I sit with my back against it of an evening, it\'s warm on the one side. Then that judge came last week, lovely manners. She laid her hand on it, and she said "Soon". And it stopped. It was only a moment. I had to go and count my jars.',
    goals: [use('bean_row', 6, 'Rows watered', 'gate_field'), kill('lamp_moth', 6, 'Lamp moths driven off', 'gate_field')], pay: { gear: ['feet', 'waist'] },
  },
  last_word: {
    level: 50, name: 'The Last Word', giver: 'nessa', after: ['a_fortnight'], hard: true, group: 2, weight: 1.8,
    text: 'You\'ll have heard them down on the Down. That\'s all four, in the one field, going at it since the night. I used to lie here and follow it like a play. Water would say something, and you\'d think, well, there\'s no answer to that, and then Stone!\n\nOnly there\'s a fire there now that\'s got big, and it won\'t let anybody finish. It always has the last word. And when one of them always has it, the rest stop bothering, don\'t they? My aunt\'s marriage was like that. People said how well they got on. It wants taking down a peg. Don\'t go by yourself, dear. It goes on and on.',
    wait: 'It\'ll say "and another thing". They always do. Be out of the way of the other thing.',
    done: 'I heard Water get a word in! I had to put my tea down. And then Stone, and then all of them at once, oh, it was lovely, it\'s had two slates off the shed.\n\nAnd put your back to the Gate. There. Feel the warm bit? It\'s further left than it was, I think something\'s shifted. I\'ve been meaning to say. The key they gave me doesn\'t fit. I\'ve never mentioned it. I thought it might have been a test.',
    goals: [kill('last_word', 1, 'The Last Word answered', 'quarrel_down')], pay: { gear: ['weapon', 'head', 'neck'], rarity: 'rare' },
  },
  all_hands: {
    level: 50, name: 'All Hands', giver: 'berengaria', after: ['her_ruler', 'three_oclock', 'old_simmer'],
    text: 'That judge\'ll go up to the Gate with her papers and settle the four of them for good. And there goes the last noise in this country, and there goes every rope. I\'m not having it. I\'ve sat here for twenty-six years holding on. I want to pull.\n\nThere\'s one great line left, out at World\'s Edge, on the windlass. It wants forty on it, and there haven\'t been forty of us in one place since it tore, because there isn\'t one of us can stand the others. Go round for me. Ember and Tide, Fourwinds, Ballast, the Quay. Don\'t ask them nicely. Ask them if they think they\'re too good for it.',
    wait: 'Take the coach. Tell them to bring gloves.',
    done: 'They\'re coming up the road now. I can hear them. Tilda Brack\'s telling a man from Ballast that he\'s holding it wrong, and he hasn\'t said anything, and she\'s telling him that\'s exactly what she means!\n\nOh, that\'s a terrible noise. Isn\'t that a terrible noise? I\'d forgotten. My mother used to put a cushion over her head.',
    goals: [
      ask('tilda', 'Ask Tilda Brack', 'Too good for it? Is that what she said? Corbin! Corbin, leave the dog! We\'ll be there before she is. You tell her I\'ve pulled harder things than that out of a drain.'),
      ask('toly', 'Ask Grandfer Toly', 'Eh? A rope? How many knots? No, I\'ll come, I\'ll come, I\'ve got my teeth in. I\'ll bring the wind. We\'re on speaking terms again, it owes me a hat.'),
      ask('dorcas', 'Ask Dorcas Plumb', 'How long\'s the rope. What\'s it weigh.\n\nHm.\n\nForty of us. Mean weight, thirteen stone six. Edric\'s eleven and a quarter this morning. Put us at the back. That\'s where you want us. We\'re not quick, but once we\'ve gone back we stay back.'),
      ask('lucasta', 'Ask Lucasta Venn', 'Harbour log. Quay closed, by order of me, for the first time in two hundred years. All hands ashore. We\'ve been ashore since before some of them were born, but that\'s how one writes it.\n\nI\'ve six men who can splice and one who can sing. I\'m bringing the fish.'),
    ], pay: { goods: { half_loaf: 6, might: 2, bark: 2 } }, weight: 1.2,
  },
  long_pull: {
    level: 50, name: 'The Long Pull', giver: 'os', after: ['all_hands'], group: 2, weight: 1.6,
    text: 'Right. So everybody\'s on it, they\'re on it all the way back to the wall, and I\'m calling, because I\'m the only one they\'ve all agreed not to listen to. And when it starts to come it\'s going to make a noise, and everything out here that likes rope, or hates it, is going to come and have a look. So that\'s you.\n\nYou start the windlass. Then you stand there. If I stop calling it\'s not because I\'m dead, it\'s because it\'s, because something\'s happened. All right? On three. It was always going to be three.',
    wait: 'Heave! No, not you, you keep hitting things.',
    done: 'It came. Did you feel that? It came a yard, and another yard, and I was calling it, and then we were all on our faces, because it wasn\'t heavy any more. They\'d pulled too. At the same time! They must have somebody standing there calling it, some idiot like me.\n\nThere was a thing tied on the end. It\'s a shirt. It\'s about this big. It wouldn\'t go on a cat.\n\nIt\'s got sewing on it. I haven\'t looked yet. Would you stand there while I look?',
    goals: [defend('windlass', [['line_cutter', 'line_cutter', 'cutter_bow'], ['line_vulture', 'line_vulture', 'squall'], ['line_cutter', 'line_cutter', 'line_cutter'], ['rift_drake']], 50, 'The windlass held', 'worlds_edge')], pay: { gear: ['legs', 'chest', 'ring'] },
  },
  on_the_latch: {
    level: 50, name: 'On the Latch', giver: 'berengaria', ender: 'nessa', after: ['long_pull', 'last_word'], hard: true, group: 3, weight: 2.4,
    text: 'She\'s gone up to the Gate. The judge. She came past here at noon, on foot, and I said good day, and she said good day. I was at school with her sister.\n\nThere\'s a Warden to it. It\'s all four of them chained up to the one ring and told to keep it shut, and it comes if you touch the ring. I don\'t want it settled. I don\'t want it broken open either, I\'ve seen what you get when somebody decides a thing all at once. I only want those four let off the chain, so they can shout at each other like decent people. Then we\'ll see which way the door wants to go. Take everybody you\'ve got. We\'ll hold this end.',
    wait: 'When it tells you to be quiet, be quiet, and count to three. Then start again.',
    done: 'It\'s open! It\'s open this much, look, you can get your hand in. And there it\'s stuck.\n\nWe\'ve pushed. That judge pushed, she was the first, she\'d her shoulder to it, she\'d lost her hat! And it gives a bit, and then it comes back. I\'ve had my ear to it, and it\'s them. They\'re all on the other side, pushing.\n\nSomebody\'ll have to give way, and nobody will, and they\'ve started arguing about it through the crack. Oh, listen to them. I\'ve put a boot in it, so it won\'t shut.',
    goals: [defend('gate_ring', [['usher', 'usher', 'pleader'], ['settled_fire', 'settled_water'], ['settled_water', 'settled_fire', 'settled_water'], ['warden']], 50, 'The Warden let off the chain', 'gate_field')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'epic', ilvl: 52 },
  },
  three_knots: {
    level: 50, name: 'Three Knots', giver: 'stroud', after: ['on_the_latch'], weight: 0.9,
    text: 'I went there to close it. I had the pen out. And it opened, that little way, and somebody on the other side said, "You\'re in the draught, Averil."\n\nI\'ve come back here to pack. I\'m quite good at leaving. There is a line at World\'s Edge with three knots in it. It ran between our beds, we used to hang a blanket on it, so as not to see each other. I had it down for cutting. I should like to know whether it\'s tight. I can\'t go myself, I would only stand there. Would you knock on it? She always knocked twice, and I always said, in a minute.',
    wait: 'Twice. She\'ll know it isn\'t me, I never knocked. Say that I, no. Just twice.',
    done: 'It\'s tight. And when you\'d knocked?\n\nThree. She\'s cross, then. Three was for when I\'d been long enough.\n\nI have written to Dawnhold and reopened the case. There are four hundred and thirty witnesses on this side, and nobody can agree on a thing. I shall hear every one of them, all the way to the end. I\'m not packing. I thought I might walk over there. I thought I\'d say, what draught?',
    goals: [use('sisters_rope', 1, 'Two knocks', 'worlds_edge')], pay: { gear: ['neck', 'ring'], rarity: 'uncommon', ilvl: 51 },
  },
  wants_salt: {
    level: 50, name: 'Still Warm', giver: 'nessa', ender: 'hesper', after: ['on_the_latch', 'bread_out', 'darned'], weight: 0.8,
    text: 'This came through! I was sitting here with my tea, I\'d the boot in the door and my foot in the boot, and somebody tapped me on the ankle.\n\nIt\'s got a cloth round it. It isn\'t for me, nobody over there knows I\'m here, though I did say my name a few times, in case. There\'s a bit of paper pinned on, and it says "Loam". You\'d better run, I should think, or take the coach. I\'d go myself, only I\'ve just been told I can stop whenever I like, they\'ve sent the fortnight\'s money, all of it, in a bag. And I find I\'d sooner stay and see who comes.',
    wait: 'Don\'t squeeze it. Well, you can squeeze it a little.',
    done: 'It\'s half a loaf.\n\nIt isn\'t mine. I do rye, this is barley. He\'s cut it crooked. And he\'s sent the bigger half, the fool, he\'ll have stood there looking from the one to the other.\n\nGive me a knife. No, you have a piece as well, you carried it.\n\nIt wants salt.\n\nTwenty-six years, and he still can\'t. Where\'s my coat? No, the good one. I\'m going up there to tell him.',
    goals: [see('Take it to Hesper Loam')], pay: { goods: { half_loaf: 5 } },
  },
  set_aside: {
    level: 50, name: 'Why Nobody Put Them in One Room', giver: 'stroud', after: ['three_knots'], hard: true, group: 3, weight: 2,
    text: 'The door is ajar, and the court is still in there behind it. I\'ve looked. It\'s quite small. Four rooms, four chairs, and in the middle the thing I helped to write, standing up. I have struck it out on paper. It takes no notice.\n\nThe parties are in those rooms, each by itself. They\'ve been told not to speak, and they\'re very obedient, and they\'ll go for anybody who does. So do speak. And carry something in to each of them from next door. I ought to have thought of that at nineteen. I sat there all summer with a pencil, and I never once thought it.',
    wait: 'Something from next door. It needn\'t be kind.',
    done: 'Then it\'s set aside. I shall write that down quite small.\n\nThe door hasn\'t moved, you\'ll notice. I thought it might fly open! But it was never that. There\'s nothing holding it now except four hundred people on the one side and four hundred on the other. I find I can bear that. One can talk to people. It takes all day, and one\'s feet get cold.',
    goals: [kill('ruling', 1, 'The Ruling set aside', 'gate_field', { inside: 'fourfold_gate' })], pay: { gear: ['weapon', 'legs', 'trinket'], rarity: 'epic', ilvl: 52 },
  },
  // ── Out of the Riven, to the countries beside it ──
  same_thunder: {
    level: 47, name: 'One, Two, Three, Four', giver: 'verity', after: ['arrivals'], weight: 0.8,
    text: 'You came from the west, or you could have done. Then you know that there is a storm on Stormcrown which has not gone home for years. I have a theory about it. I\'m not going to tell you the theory, because then you\'d hear it.\n\nGo to Highanvil, and stand somewhere with a view of the peaks. Wait for a flash, and count until the thunder. Do it properly, not "about". I\'ll be sitting in this window doing the same thing with ours. The coach goes twice a week, and Perrin will talk to you, but that\'s not my fault.',
    wait: 'If you lose count, start again. If you\'re struck, write down the time.',
    done: 'Eleven. At what o\'clock? Wait. Wait, I have it here. Eleven. Eleven, then nine, then a long one.\n\nIt\'s the same one. It isn\'t a storm there and a quarrel here, it\'s the same row, and somebody\'s only left the window open between the rooms! I thought I\'d be pleased. I shall have to start the second volume again.',
    goals: [explore('hawsers', 'Thunder over Highanvil', { at: by('stormcrown_town'), r: 60 })], pay: { gear: ['ring', 'neck'] },
  },
  looking_up: {
    level: 48, name: 'Do They Still Look Up', giver: 'enna', after: ['arrivals'], weight: 0.8,
    text: 'I sewed people for twenty years in the Wyrmspine. Bites, mostly, and burns, and what you get from running into things while looking behind you. And one morning I was crossing the square at Drakewatch, and I noticed that I hadn\'t looked up. I\'d stopped. I went in and packed. When you\'ve stopped looking up you\'ve about a month.\n\nI\'d like to know if it\'s got to the others. Would you stand in the square and see if they still look up as they cross? You needn\'t speak to anybody. And two drake teeth off the Lean. I\'ll do your arm now. It isn\'t bad, it\'s only gone green.',
    wait: 'Every one of them. Before they step out from under the roof.',
    done: 'All of them? The children as well? And the old fellow with the barrow?\n\nGood. Good. That\'s all right, then. I might sleep.\n\nI do it here, you know, still. I come out of the tent, and I look up, and it\'s only sky, and I go and put the kettle on. I\'ve been here two years, and I can\'t tell you how nice it is.',
    goals: [collect('rift_drake', 2, 'Drake teeth, for the kit', 'lean', 0.8), explore('lean', 'The square at Drakewatch', { at: by('wyrmspine_town'), r: 60 })], pay: { goods: { potion: 6 } },
  },
  what_a_quay_sounds_like: {
    level: 48, name: 'What a Quay Sounds Like', giver: 'lucasta', after: ['tide_book'], weight: 0.8,
    text: 'I\'ve a favour to ask, and it isn\'t harbour business, so I\'ll put the pencil down.\n\nI\'ve forgotten what it sounds like. A quay. I know what\'s on the list. Halyards, and somebody swearing, and that slap it makes under the boards. But I say it over to myself, and it\'s only words. There\'s one up in the Cinderlands, Ember Quay, and I\'m told it\'s hot and it smells and nobody\'d go there for pleasure. Would you go and stand on it for a minute, with your eyes shut? And then come and tell me. Take your time over it.',
    wait: 'With your eyes shut. Anybody can look at a quay.',
    done: 'Go on. And then? And did he drop it?\n\nYes. That\'s it. That\'s exactly what they say.\n\nThank you. I had my eyes shut as well, did you notice? You do the swearing very nicely. I\'ll pick up the pencil now. Harbour log. Heard from Ember Quay.',
    goals: [explore('tideline', 'Ember Quay, eyes shut', { at: by('ember_quay'), r: 50 })], pay: { gear: ['trinket', 'back'] },
  },
};
