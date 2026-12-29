import type { Step, WordPool, Words } from '../words.ts';

/** What a lookout says when somebody else has been there before the one he is talking to. */
export const LATE: Readonly<Partial<Record<Step, string>>> = {
  camps: 'There were {n} camps round {place}. Were. I\'ve been lying here looking at the smoke, and I\'d like to know whom to thank.\n\nWhoever gives the orders in there has nobody left to give them to.',
  captain: 'They\'ve lost {captain} already. I saw it through the grass, and I\'d have clapped, but I\'m in hiding.\n\nThat leaves the banner. Put it in the ground, and stay with it until they stop asking for it back.',
};
/** And when there is nothing left of it to do. */
export const OVER: Readonly<Partial<Record<Step, string>>> = {
  captain: 'I had two things to ask of you: {captain}, and then the banner. I\'ve just crossed both of them out.\n\nI got up out of the grass for this. My knees have been waiting for it since Tuesday.',
};
/** For how many a place is, after whatever is said of it. */
export const SIZED: readonly string[] = ['That\'s work for {size}. I\'ve counted us. Count us again, would you?', 'It takes {size}. I\'ve seen three try it. I\'ve only seen it once.', '{size} of us, or it\'s no use. Bring people. Bring people who listen.'];
/** Where nothing is dug across the road: next to the portal. */
export const PICKET_IN_THE_OPEN: Words = {
  name: 'Their Fire Beside Our Road', calls: 'Two of them never look up! Start with those!',
  text: 'There\'s a picket on the road to {place}. Three fires, about twenty men, and they sit in twos and threes.\n\nSo take them in twos and threes. One can do it, if he\'s got something decent on. Three can do it and talk about it afterwards.',
  wait: 'Squad by squad, from the outside. None of them gets up for another one\'s fire.',
  done: 'Now there\'s nobody between us and {place} who counts our wagons. That\'ll annoy somebody who can count.',
};
/** From theirs to ours, in the words of whoever happens to lie before it. Nothing here may be true of one place only. */
export const EVERYWHERE: WordPool = {
  go: [
    {
      name: 'The Next One Along', calls: 'Follow the road until somebody tells you to get off it!',
      text: 'They still have {place}. Somebody of ours is lying in a ditch in front of it with a notebook.\n\nGo and find the ditch. What you do after that is up to the notebook.',
      wait: 'On the road to {place}. If you can count their fires, you\'ve walked past us.',
      done: 'You were followed. By me, for the last hundred yards.\n\nGet down here, and don\'t sit on the notebook.',
    }, {
      name: 'Ask About the Dog', calls: 'And find out whose dog it is!',
      text: '{place} is next, and I don\'t know what\'s in it. I sent somebody to look, and got back a drawing of a dog.\n\nGo and ask our lookout there about the dog.',
      wait: 'By the road, before {place}. Ask about the dog.',
      done: 'It was a big dog.\n\nAll right. Lie down, and I\'ll show you the rest of it.',
    }, {
      name: 'No News', calls: 'If it\'s bad, walk back! If it\'s good, run!',
      text: 'I\'ve heard nothing from our lookout before {place} since last night. Either there\'s nothing to say, or there\'s nobody to say it.\n\nGo and see which it is.',
      wait: 'The road to {place}. Look in the bushes.',
      done: 'Nothing to say? I\'ve got forty pages to say. I\'ve got nobody to carry them.\n\nSit. We\'ll start with the camps.',
    },
  ],
  picket: [
    {
      name: 'Round the Back', calls: 'If the gate goes up, count to three and run!',
      text: 'They\'ve dug in across the road to {place}. Behind that there\'s a picket, a few tents, men in twos and threes.\n\nGo round, or slip in when they open for a cart. One of you, or three. More, and they count you.',
      wait: 'Behind their line you\'re on your own. You don\'t wake up there, and nobody comes for you.',
      done: 'I saw their tents go up, and nobody came to look. So either they can\'t spare anybody, or they didn\'t like him much.',
    }, {
      name: 'Whoever Brings the Soup', calls: 'Bring the pot! Whatever happens, bring the pot!',
      text: 'Every evening somebody carries soup to a picket behind their line. I\'ve watched him for three days. I\'m so hungry that I\'ve given him a name.\n\nTake that picket. One can do it, if he\'s careful. Two can eat afterwards.',
      wait: 'Behind the line, beside the road. Squad by squad. None of them gets up for another one\'s fire.',
      done: 'Barley. I\'d hoped it was barley.\n\nNow every cart of theirs has to go the long way round. And he\'ll have to find another job.',
    }, {
      name: 'They Change at Dusk', calls: 'Don\'t come back the way you went in!',
      text: 'As long as there\'s a picket on that road, their wagons get through and ours don\'t.\n\nIt isn\'t in front of their line, that would be too easy. It\'s behind it. That\'s nothing for a crowd. That\'s for one, two or three.',
      wait: 'By the water, over the rocks, or through the gate while it\'s open for somebody else. There\'s always a way in. I\'m still thinking about the way out.',
      done: 'You\'re back. I\'d begun a letter to your people. I\'ll use the other side of it.',
    },
  ],
  line: [
    {
      name: 'It Is Not a Fence', calls: 'Five! Four and a dog isn\'t five!',
      text: 'That isn\'t a fence. That\'s trunks, earth, towers, and people who\'ve been told not to sleep. Rock to rock, right across our road.\n\nFive of us can open it. Go for the gate. Then everybody behind it comes out, so keep some breath.',
      wait: 'First those before the gate, then those who come out of it. Whoever\'s up on the towers has the stones.',
      done: 'It\'s open. They\'re dragging trunks already, so it won\'t be for long. But I\'ve seen through it. There\'s a whole country behind that.',
    }, {
      name: 'Somebody Built on Our Road', calls: 'And if somebody lights the fire up there, hurry!',
      text: 'We had a road to {place}. Now it\'s got a wall across it, and towers, and a gate that isn\'t for us.\n\nThat\'s work for five. Don\'t run along it looking for the end, there isn\'t one. There\'s rock, and then there\'s more rock.',
      wait: 'At the gate. If their watch fire burns, the next lot are on their way to help.',
      done: 'I walked through it. Only once, there and back. I took my hat off to somebody, out of habit, and he was dead.\n\nIt\'ll close again. Until then it\'s a road.',
    },
  ],
  goods: [
    {
      name: 'Nobody Does It out of His Pocket', calls: 'Meat as well! They hammer better on meat!',
      text: 'You can\'t take {place} out of your pocket. It wants a camp in front of it, and a bed in that for when it\'s gone wrong.\n\nBring whatever you can carry. Iron, wood, hides, meat. You don\'t need friends for that.',
      wait: 'Down our road, just before {place}. If there\'s nothing there but a peg, you\'re the first, and you may knock it in.',
      done: 'That\'s going to be a camp. Whoever falls over in front of those walls wakes up here from now on, and not half a day away.\n\nI\'ve picked my corner. It\'s the one without the draught.',
    }, {
      name: 'It Eats Like a Horse', calls: 'If you see the wagon, get behind it and push!',
      text: 'We\'re pitching a camp in front of {place}, for everybody who means to go in there. It eats like a horse, and it hasn\'t got a roof yet.\n\nOne wagon at a time isn\'t enough. Bring what you\'ve got lying about. One can do that alone.',
      wait: 'Into the stores there. It takes a few of the simple stuff to be worth carrying in, and less of the good.',
      done: 'I\'ve seen what they made of it. It had been your wood, and now it\'s a ladder.\n\nIt\'s a very long ladder. I don\'t want to be the one who finds out why.',
    },
  ],
  camps: [
    {
      name: 'The Edges First', calls: 'From the outside in! Like a pie!',
      text: 'There are {n} camps round {place}, and they sleep with their boots on.\n\nBreak every one of them. Then whoever gives the orders in there has nobody left to give them to.',
      wait: 'Pair by pair, from the edge. They don\'t run to help each other. They\'re too proud.',
      done: 'Every fire out. I\'ve never seen {place} so dark. It suits it.',
    }, {
      name: 'It Has to Come Out Even', calls: 'I\'ll count from here!',
      text: 'I\'ve counted them three times and got three answers. They keep moving. It\'s very rude.\n\nBreak the {n} camps round {place}. Then I can count them once and write it down.',
      wait: 'All {n} camps. I\'ve ruled the lines already.',
      done: 'None, none and none. That\'s the first time it\'s come out the same.',
    }, {
      name: 'That Was Duke', calls: 'He was a good ox!',
      text: 'They\'re cooking. Smell that? That\'s one of our oxen. He was called Duke.\n\nBreak their camps round {place}, all {n}. Start with whoever has the spoon.',
      wait: 'Follow your nose. All {n} of them had some.',
      done: 'That was for Duke.\n\nThe next bit is for the rest of us.',
    },
  ],
  captain: [
    {
      name: 'Whoever Shouts Loudest', calls: 'When it starts shouting, that\'s the one!',
      text: 'Once they run out of men, {captain} has to come out. Nobody else in {place} knows what to do next.\n\nPut an end to that. Then plant our banner, and hold it until they stop asking for it back.',
      wait: 'First {captain}. Then the banner. Then everybody who objects to the banner.',
      done: 'Still up. It\'s got four new holes in it. We\'ll say they were always there.',
    }, {
      name: 'One Flag Too Many', calls: 'The pole goes in first! The pointed end!',
      text: 'There\'s one flag too many at {place}, and it isn\'t ours.\n\nBring down {captain}, put our banner in the ground and stay with it. They\'ll send everybody they\'ve got left.',
      wait: 'Stand by the banner. If you can\'t see it any more, you\'ve gone too far after one of them.',
      done: 'I\'ve seen prettier flags. I haven\'t seen one I liked better.',
    },
  ],
  wagon: [
    {
      name: 'A Roof, They Said', calls: 'Beside the ox! Not behind the ox!',
      text: 'Now somebody has to live in it. They\'re loading in the yard, and they\'ll set out whether anybody walks with them or not.\n\nLend them a hand. Then bring them to {place} in one piece, or in as few as you can.',
      wait: 'Into the yard first, then along the road, at the speed of an ox.',
      done: 'Is this it? I was told there\'d be a roof.\n\nWell. There\'ll be a roof.',
    }, {
      name: 'Forty People and a Goat', calls: 'If something jumps out at them, jump back!',
      text: 'Our banner\'s up, and there\'s nobody under it but you and me, and I snore.\n\nHelp them load, and walk back to {place} with the wagons. They\'ve got a goat with them. Don\'t ask me.',
      wait: 'They\'re loading. The goat is helping. That\'s why they need you.',
      done: 'We\'ve lost a wheel, a hat, and an argument about the hat. Everybody\'s here.\n\nGo and sit down somewhere, if you can find a somewhere.',
    },
  ],
  build: [
    {
      name: 'Something Between Us and Them', cheers: 'You there! It\'s a wall, not a bench!',
      text: 'Tents don\'t stop anything. A tent is a way of not seeing what\'s about to hit you.\n\nI need wood for a palisade. Eight good pieces, and I\'ll find somebody with a hammer.',
      wait: 'Wood. Anything that used to be a tree, or a ship.',
      done: 'That\'s one corner. You\'d be amazed what one corner does for people. They\'ve all gone to stand in it.',
    }, {
      name: 'A Hole with a Gate in It', cheers: 'Now we only need the rest of it!',
      text: 'We\'ve got a gate. It came on the wagon, and it\'s a good one. What we haven\'t got is anything on either side of it.\n\nBring me eight pieces of wood, before somebody notices.',
      wait: 'They walked round the gate last night. They were very polite about it.',
      done: 'There. Now it\'s a gate. This morning it was a door standing in a field.',
    },
  ],
  after: [
    {
      name: 'What Comes Out Afterwards', cheers: 'I might even take my boots off!',
      text: 'The army\'s gone. Now everything\'s coming out that was afraid of the army.\n\nGo round their old camps at {place}, and clear out whatever has moved in. Eight of them, and I\'ll sleep.',
      wait: 'It bites, it steals, or it\'s been dead for a while. I\'d like less of all three.',
      done: 'I slept. Somebody took my boots, but I slept.',
    }, {
      name: 'New Neighbours', cheers: 'And if they come back, tell them we\'re full!',
      text: 'We\'ve got new neighbours. They\'ve moved into the old camps, and they haven\'t come to introduce themselves. They\'ve come for the hens.\n\nEight fewer of them would be a start.',
      wait: 'Where the camps used to be. Bring a stick. Bring a better stick than that.',
      done: 'The hens are laying again. One of them has started looking at me in a certain way, but that\'s between us.',
    },
  ],
};
/** Whoever lies before a place, and whoever runs it afterwards, as long as nobody has written down who that is. */
export const LOOKOUTS: readonly { title: string; look: string; lines: readonly string[] }[] = [
  { title: 'Lies in a Ditch', look: 'folk_trapper', lines: ['Not so loud. They can hear a spoon from there. I had to give up soup.', 'I have been here two days. My left side has gone to sleep, and I envy it.'] },
  { title: 'Sees Without Being Seen', look: 'folk_huntress', lines: ['They change the watch at dusk. The new ones yawn first and look second.', 'If I do this, get down. If I do this, run. If I do this, it is only my neck.'] },
  { title: 'Has a Notebook', look: 'folk_warden', lines: ['I write it all down. If they find it they will learn a great deal about what I think of the food.', 'You are standing on my page.'] },
];
export const STEWARDS: readonly { title: string; look: string; lines: readonly string[] }[] = [
  { title: 'Runs It, for Want of Anybody Else', look: 'folk_reeve', lines: ['I raised my hand to ask a question. That is how they pick them.', 'We have a list of what we need. It is on the back of a list of what we had.'] },
  { title: 'Has the Keys to Nothing Yet', look: 'folk_corporal', lines: ['Somebody lived here before. You can tell by the doorstep, it is worn. We are wearing it further.', 'We sleep in shifts. Two hours each, and one hour for complaining.'] },
];
