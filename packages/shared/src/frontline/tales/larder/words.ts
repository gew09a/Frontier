import type { NodeId } from '../../types.ts';
import type { NodeWords } from '../words.ts';
import { CUTTING, GREEN, MILL, TABLE, WEIR } from './nodes.ts';

/** What the people of the Larder say about its places on their way to being ours. How one is sent to the first of them stands in life.ts. */
export const WORDS: Readonly<Partial<Record<NodeId, NodeWords>>> = {
  [CUTTING]: {
    camps: {
      name: 'They Can Hear You Sneeze', calls: 'Whisper! No, louder! I can\'t hear you!',
      text: 'It\'s a road with a mountain on both sides, and {n} camps sit in it. If one of them drops a spoon the other one says bless you.\n\nBreak them both. And don\'t shout when you\'ve done it. It takes ages to stop.',
      wait: 'Both camps. If you hear yourself coming, wait for yourself, and then go on.',
      done: 'Quiet. You can hear the water running down the walls.\n\nIt\'s rather nice. I\'d thought it was somebody.',
    },
    captain: {
      name: 'He Went First', calls: 'Don\'t stand between him and the wall! Or the other wall!',
      text: 'That\'s {captain}. They came to a mountain, and somebody had to go first, and he\'s never stopped being that.\n\nBring him down, plant the banner in the gap, and hold it. There\'s only one way they can come from. Two. Sorry. Two.',
      wait: 'He hits whatever\'s in front of him. It worked on the mountain.',
      done: 'He\'s lying right across the road. He\'s still in the way. Some people are like that.\n\nGet the carts up here. I can smell butter.',
    },
    wagon: {
      name: 'The Butter Road, Backwards', calls: 'If it\'s round, and it\'s rolling, let it go!',
      text: 'For a hundred years carts have come up this road full and gone down it empty. Ours are going the wrong way round.\n\nLend them a hand with the loading, and walk with them. It\'s a long road, and nobody lives on it.',
      wait: 'Into the yard first, then up to the gap. If the oxen stop, there\'s a cheese on the road.',
      done: 'What a wind. What a hole. Who puts a hole in a mountain and then doesn\'t put a door in it?\n\nThey did? Where? Oh, that\'s a good door. Prudence Hale. It\'s my door now.',
    },
    build: {
      name: 'The Wrong Way Round', cheers: 'And now nobody goes in or out until I\'ve found the key!',
      text: 'That wall was built against whoever comes from the sea. That was us. Now we\'re sitting behind it, and they\'re on the side where the steps are.\n\nEight pieces of wood, please. I\'d like it to be a wall from both sides.',
      wait: 'Wood. We\'ve got stone. We\'ve got nothing but stone. One can\'t sleep on it, either.',
      done: 'There. Now it keeps everybody out, whoever they are.\n\nIt\'s kept two of ours out since noon. I\'ve sent somebody round with a ladder.',
    },
    after: {
      name: 'A Hundred Years of Crumbs', cheers: 'The mice can stay! I\'ve talked to the mice!',
      text: 'A hundred years of carts, and every one of them lost a bit. There\'s a crumb in every crack of that rock. As long as there were soldiers here, nothing came for them.\n\nNow everything\'s come. Eight fewer in the old camps, please.',
      wait: 'Where the camps were. They\'re fat, and they\'re not grateful.',
      done: 'I opened the gate this morning, and there was nobody standing there. I said good morning all the same.',
    },
  },
  [MILL]: {
    go: {
      name: 'Put Your Ear to the Road', calls: 'Not in the rut! You\'ll get stuck!',
      text: 'Put your ear to the road. That\'s Sour Mill. It hasn\'t stopped since we got here, not for an hour, and there\'s a whole army at the other end of it, chewing.\n\nBarnaby\'s lying in front of it. Look for something white.',
      wait: 'Towards the rumbling. When your teeth start, you\'re close.',
      done: 'Sour rye. They let it stand until it\'s cross, and then they bake it. I got hold of a loaf. I\'ve still got some of it, it\'s in my cheek.\n\nGet down. You\'ll have to be quite close if I\'m to hear you.',
    },
    camps: {
      name: 'They Eat Better Than We Do', calls: 'Not on the bread! Don\'t bleed on the bread!',
      text: 'There are {n} camps round the mill, and all of them eat better than we do. That\'s not why we\'re doing it. It\'s only a reason.\n\nBreak all {n}. And if something falls over with a loaf in its hand, I\'ve been out here for four days.',
      wait: 'All {n} camps. They\'re slow after meals. There are a lot of meals.',
      done: 'Look at that. Butter on both sides.\n\nHow does one hold it? No, really. How do they hold it?',
    },
    captain: {
      name: 'He Asked What It Weighed', calls: 'Mind your sleeves!',
      text: '{captain}. Nobody\'s got another name for him. When somebody told him there was a war on, he asked what it weighed.\n\nStop him. Then the banner, and hold it. They\'ll be hungry by this evening, and they\'ll know whose fault it is.',
      wait: 'He won\'t come out for the shouting. He\'ll come out when it goes quiet.',
      done: 'It\'s stopped. Listen.\n\nNo, I don\'t like it either. Let\'s get somebody up here who can start it again.',
    },
    wagon: {
      name: 'Somebody Who Can Bake', calls: 'If it\'s ticking, it\'s the yeast!',
      text: 'We\'ve got a mill now, and nobody who can do more with flour than fall into it. But they\'re loading a wagon for us, with a miller on it, and she\'s brought her own yeast.\n\nHelp them, and walk with them. Don\'t let the yeast get cold.',
      wait: 'Into the yard, then along the road. She\'ll be the one with the pot under her coat.',
      done: 'So that\'s it. I\'d thought there\'d be water. What makes it go round, then?\n\nNobody knows. Good. Amabel Tench. Hold the pot. Hold it like a child. Like a child you\'re fond of.',
    },
    build: {
      name: 'One Spark', cheers: 'No pipes! Who\'s got a pipe? Put that out!',
      text: 'Do you know what flour does, when it\'s in the air, and somebody comes along with a torch? No. Nobody who knows is still about to tell you.\n\nI want a wall that keeps torches on the other side. Eight pieces of wood.',
      wait: 'Wood. And wipe your feet, and don\'t make sparks doing it.',
      done: 'That\'s one side. I\'ve sneezed twice since, and we\'re all still here.',
    },
    after: {
      name: 'It Began with Mice', cheers: 'Leave the owl! The owl\'s with us!',
      text: 'First it was mice. Then it was whatever eats mice. Then it was whatever eats that, and yesterday something looked in at my window, and I live upstairs.\n\nEight fewer, round their old camps. Begin at the top end.',
      wait: 'Begin with the ones that look at you. The mice I can do myself.',
      done: 'It\'s only mice again. I\'ve never been so glad to see a mouse. I gave it a crust, and then I came to my senses.',
    },
  },
  [GREEN]: {
    go: {
      name: 'When You Stop Smelling It', calls: 'Breathe out when you get there! Then don\'t breathe in!',
      text: 'Tallow Green. Every candle they\'ve got in this country comes from there, and every one of them was somebody\'s sheep.\n\nYou\'ll smell it before you see it. When you stop smelling it you\'re there, or your nose has gone home. Simeon\'s before it.',
      wait: 'Follow your nose as long as you\'ve got one.',
      done: 'It\'s better lying down. It rises.\n\nIn the evening they stand them in the windows, all of them, down the whole street. It\'s pretty. Nobody had told me that it\'d be pretty.',
    },
    camps: {
      name: 'As Bright as Day', calls: 'Go in backwards! No, don\'t! I\'ve thought about it!',
      text: '{n} camps, and there\'s no dark side to any of them. They\'ve got candles in the tents, candles on the tents, and one of them has got one on his hat.\n\nBreak all {n}. You can\'t creep up on them. So don\'t creep.',
      wait: 'All {n} camps. Start with the hat, if you like. I would.',
      done: 'All out. My eyes haven\'t got used to it yet. I can still see the one with the hat, but only when I shut them.',
    },
    captain: {
      name: 'She Takes Her Time', calls: 'Keep moving! And don\'t step in anything that shines!',
      text: '{captain}. She doesn\'t run at you, and she doesn\'t shout. She sets something alight, and then she waits until you\'ve noticed.\n\nBring her down, put our banner where she stood, and hold it. And if the ground\'s wet, that isn\'t water.',
      wait: 'Don\'t let her finish. She\'s got all evening. You haven\'t.',
      done: 'She went out. I don\'t know what else to call it. There was that smell, as when somebody pinches a wick.\n\nIt\'s dark in there now. People will need to be told where the steps are.',
    },
    wagon: {
      name: 'Begin with a Window', calls: 'Tell them it\'s a village! Don\'t tell them of what!',
      text: 'They\'re loading for Tallow Green, and I\'ve told them that it\'s a village, with a green. That\'s all I\'ve told them.\n\nHelp them load, and walk beside them. When the wind turns, tell them about the green again.',
      wait: 'Into the yard, then up the road. If they stop and look at each other, it\'s the wind.',
      done: 'You said a village. That\'s a cupboard. Somebody\'s been keeping sheep in a cupboard, and hasn\'t opened it since.\n\nRosa Fitch. We\'ll begin with a window. All the windows. Then we\'ll make some more.',
    },
    build: {
      name: 'It Ran Off in the Sun', cheers: 'And nobody leans a candle on it!',
      text: 'They\'d filled every crack in the old fence with tallow. Very neat, very tight. Yesterday the sun came out, and by noon the fence was in the ditch.\n\nEight pieces of wood. With nails. I want to hear nails.',
      wait: 'Wood. If it\'s greasy it\'s from here, and I don\'t want it.',
      done: 'That\'s wood. It\'s dry, it\'s got splinters, it smells of tree. I\'ve had three people stand next to it for a while, with their eyes shut.',
    },
    after: {
      name: 'Down to the String', cheers: 'And if it glows in the dark, it\'s had too many!',
      text: 'Something\'s been at the candles. It doesn\'t burn them, it eats them, all the way down, and it leaves the string. Neatly, in a row.\n\nIt\'s living in their old camps. Eight fewer of it, whatever it is. I need the light.',
      wait: 'Round the old camps. Look for something with a very smooth coat.',
      done: 'None gone last night. I sat up with one, to see. I got to the end of a book. I\'d forgotten that books have one.',
    },
  },
  [WEIR]: {
    go: {
      name: 'Up to the Chest', calls: 'If something touches your leg, be polite!',
      text: 'Eel Weir. They stand in the water up to the chest, and don\'t move, until something swims in. That\'s how they get eels. That\'s how they got the last two I sent.\n\nCrispin\'s still out there. He took a reed to breathe through.',
      wait: 'Along the bank. Look for a reed that\'s watching you.',
      done: 'I can\'t feel anything below the belt. It\'s wonderful. I\'d been having trouble with that knee.\n\nCome in. Slowly. They look at what\'s quick.',
    },
    camps: {
      name: 'Even They Have to Sleep', calls: 'If a stone gets up, it isn\'t a stone!',
      text: 'Out in the water you\'ll never get them. But even they have to sleep somewhere, and it isn\'t in the water, I\'ve looked. {n} camps, on dry land. More or less dry.\n\nBreak all {n}, while they\'ve got their boots off.',
      wait: 'The {n} camps. If you see a head on the water, it\'s a duck. If it doesn\'t dive, it isn\'t.',
      done: 'All of them? I didn\'t hear a thing.\n\nThat\'s how they\'d have done it. I don\'t know whether I ought to say that to people.',
    },
    captain: {
      name: 'He Threw It Back', calls: 'Get him out of the wet! Then hit him!',
      text: '{captain}. He stood in there for two days once, for one eel, and then he threw it back, because it was too small. That\'s who you\'ve got to be more patient than.\n\nGet him onto dry land. Then the banner, and hold it.',
      wait: 'He\'ll wait until you\'re tired. So sit down first, and have something to eat.',
      done: 'He looked surprised that it was us. I think we were too small.\n\nThe duck\'s seen everything. She hasn\'t moved. She\'d make a very good Vhar.',
    },
    wagon: {
      name: 'By the Water, She Said', calls: 'If it floats off, that\'s how it\'s meant to be!',
      text: 'They\'re loading for the Weir. Barrels, mostly. Empty ones, for the salt, and full ones, so that nobody has to drink what I\'ve been standing in.\n\nLend them a hand, and bring them here. There\'s a woman with them who\'s always wanted to live by the water.',
      wait: 'Into the yard, then along the road, until the road goes soft.',
      done: 'Where\'s the village? That? I\'d thought somebody had lost some planks.\n\nHarriet Coot. By the water, I said. I remember saying BY. Who do I see about the word BY?',
    },
    build: {
      name: 'It Went for a Swim', cheers: 'Tie it to something! Not to the boat!',
      text: 'We put up a fence. At high water it went out to sea. Somebody saw it off the point this morning, still standing up, with a seal behind it.\n\nEight pieces of wood. Heavy ones, that don\'t want to go anywhere.',
      wait: 'Heavy wood. Put it in the water. If it goes under, that\'s the one.',
      done: 'It\'s been through two high waters, and it\'s still there. It leans a bit. So would you.\n\nThe seal\'s come to look. I think it\'s hurt.',
    },
    after: {
      name: 'Eels Do Not Have Hands', cheers: 'And if it does have hands, tell it I want the traps back!',
      text: 'Somebody pulls our traps up onto the bank at night, and opens them, and eats what\'s in them, and leaves the lid beside them. Eels can\'t do that. I\'ve asked Jonah, and he had to think.\n\nEight of whatever it is, round the old camps.',
      wait: 'It\'s got teeth, or it\'s got pockets. Either way it smells of eel.',
      done: 'Eleven traps, eleven lids, and all of them on. We had eel.\n\nI don\'t know why I keep sounding as if that were good news.',
    },
  },
  [TABLE]: {
    go: {
      name: 'Four Courses from Here', calls: 'And don\'t listen to her stomach!',
      text: 'Everything we grind here used to go to one place. The Long Table. Two hundred paces of oak, and somebody sitting at every one of them with a spoon.\n\nFlora\'s in front of it. She can smell four courses from where she is. Take her a crust.',
      wait: 'Follow the ruts. All of them go there.',
      done: 'First there was soup. Then something with onions. Then they sang, and then there was something on a cart, with a lid.\n\nI\'ve written it all down. I\'m told it should have been the guards. There are a lot of guards. Did you bring anything?',
    },
    camps: {
      name: 'Those Who Eat Last', calls: 'Before the pudding! They\'re awake for the pudding!',
      text: 'There are {n} camps outside the wall. They only get what comes back out, so they\'re in a bad mood, and they\'ve all got one eye on the door.\n\nBreak all {n} while they\'re looking. Nobody inside will get up. One doesn\'t get up from that table.',
      wait: 'All {n} camps. Come from the side where there isn\'t a door.',
      late: 'There were {n} camps, and I\'d only just learned when each of them ate. Now nobody does.\n\nThey\'ve stopped singing inside, and they\'re carrying the benches into the street.',
      done: 'I heard the door open. Somebody looked out, and put four bowls down, and shut it again.\n\nThey were still warm. I\'m not made of stone.',
    },
    captain: {
      name: 'At the Head of It', calls: 'Together! It\'s no good being brave one at a time!',
      text: '{captain} sits at the top end. When he\'s had enough he gets up, and then everybody\'s had enough. That\'s how they\'d stop a war here.\n\nThere\'s a ward in the gate and three streets behind it. Go through, and see to it that he\'s had enough.',
      wait: 'It goes by courses, like everything here. The gate, the street, the yard with the fire, the ring. He\'s the pudding.',
      over: 'I was going to ask you to see to it that {captain} has had enough. He\'s had enough. They all got up at once and went.\n\nThey\'ve left the plates. Is anybody going to eat that?',
      done: 'They\'ve left the plates. The whole length of it, and every one with the spoon laid across. I don\'t know what it means. I think it means they\'ve finished.\n\nIs anybody going to eat that?',
    },
    build: {
      name: 'Any Other Wood', cheers: 'And nobody\'s to look at the table!',
      text: 'We need wood for the wall. I say WOOD, and everybody turns round and looks at the table. Two hundred paces, dry as a bone. I\'ve said no. I\'ve said I\'d lie down on it.\n\nEight pieces of any other wood. Quickly. One of them\'s fetched a saw.',
      wait: 'Any wood that hasn\'t got a plate on it.',
      done: 'Thank you. I got up off it just now. My back\'s got somebody\'s name in it, back to front.',
    },
    after: {
      name: 'Nobody Asked Them', cheers: 'Shut the door behind you! There\'s soup!',
      text: 'It\'s got about that there\'s food here. It\'s got about among people we know, and among people who\'ve been dead for a while, and among things that aren\'t people.\n\nThey\'re sitting in the old camps, waiting to be called in. Eight fewer. It only seats two hundred.',
      wait: 'Round the old camps. If it\'s brought its own bowl, be firm.',
      done: 'We counted heads at supper, and it came out right. There was one bowl too many, but that\'s Flora.',
    },
  },
};
