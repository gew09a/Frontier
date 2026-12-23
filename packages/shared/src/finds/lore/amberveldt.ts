import { aura, coins, foes, gear, goods, heal, hurt, lore, luck, may, reveal, text } from '../write.ts';

/** The Amberveldt: grass to the horizon and nobody owns a wall. The Host has brought fences, and has to keep going back for them. */
export const AMBERVELDT_FINDS = lore({
  region: 'amberveldt',
  boons: ['swiftness', 'might', 'rested', 'barkskin'],
  sets: [
    {
      id: 'amberveldt_fence', name: 'The Fence, From Both Sides', kind: 'page',
      blurb: 'The Host sent a man to put a fence across the Amberveldt. It was to be two hundred miles long. He kept a diary, and somebody has written on the backs.',
      parts: [
        'Began today. Forty posts. The riders came and watched. One of them asked, very civilly, what it was. I said, a fence. He asked who was in it. On the back: "He could not tell us. We were worried for him."',
        'Forty posts. Yesterday\'s forty are gone. I have found them. They have been set up again half a mile off, in a circle, and there are people dancing in it. On the back: "They were just the right height."',
        'Forty posts, and guards. In the morning the posts are there, and the wire has gone, and so have the guards\' trousers. On the back: "We needed something to hang on the wire."',
        'I asked the old woman whether she understood what a fence is for. She said, "Of course. It is so that you know where you are." She looked at me then in such a way. On the back: "He cried, a little. We gave him a horse."',
        'I have worked out that if one builds a fence long enough, and it bends ever so slightly, one ends up where one began. I have eleven miles of it. On the back: "He is very happy. He is in it. We take him soup."',
        'Took it down today. Forty posts. It goes a great deal faster. On the back there is nothing, only the print of a hoof, and it has been signed.',
      ],
      whole: 'There are riders here who have a man with them who cannot ride. He is tied on. They will tell you that nobody can find water as he can: he always knows where he is.',
      gives: [coins(1.5), gear('rare', 'waist')],
    },
    {
      id: 'amberveldt_wind', name: 'Lies the Wind Told', kind: 'stone',
      blurb: 'The riders have no books. They say that the wind tells you things, and that most of it is lies, but good ones. When they hear a very good one they put up a stone.',
      parts: [
        '"IT TOLD ME THAT IT WAS NOT GOING FAR."',
        '"IT TOLD ME THAT THE GRASS WAS THE SEA ONCE, AND IS ONLY WAITING FOR US TO LOOK AWAY."',
        '"IT TOLD ME SHE HAD ASKED AFTER ME."',
        '"IT TOLD ME THAT MY HORSE COULD SPEAK, AND HAD BEEN TOO POLITE."',
        '"SHE HAD, THOUGH."',
      ],
      whole: 'You go back to the third one, and stand there for a bit with your hat off. The wind goes over the grass, and it leans down as if it wanted to tell you something. You are not going to repeat what it was.',
      gives: [coins(1.2), gear('rare', 'neck')],
    },
  ],
  yields: {
    herb: [{ id: 'goldwort', name: 'Goldwort', desc: 'For the wind. Not against it, the riders say, only for it.', worth: 94 }, { id: 'sweetgrass', name: 'Sweet Grass', desc: 'They plait it into the mane, and then it is a feast day.', worth: 90 }],
    ore: [{ id: 'veldamber', name: 'Red Amber', desc: 'It is what is left of a forest. The grass had a hand in that.', worth: 116 }, { id: 'ochre', name: 'Red Ochre', desc: 'For horses, faces and doors, for those who have got doors.', worth: 98 }],
    fishing: [{ id: 'mudfish', name: 'Waterhole Catfish', desc: 'It was all there was in that hole, and it had been drinking it.', worth: 46, eat: 0.75 }],
    bees: { id: 'steppehoney', name: 'Steppe Honey', desc: 'The nest is in the ground. One finds it with one\'s horse.', worth: 72, eat: 0.8 },
    fruit: [{ id: 'veldplum', name: 'Veldt Plums', desc: 'Dry, and dark, and they keep for ever, and you can throw them at people.', worth: 36, eat: 0.65 }, { id: 'groundnut', name: 'Ground Nuts', desc: 'Something else has dug them up for you. It is still looking.', worth: 34, eat: 0.65 }],
  },
  beasts: {
    the_laugh: { name: 'The Laugh', title: 'It Has Heard This One', kind: 'swift', level: 27, body: 'hyena', scale: 1.6, tint: ['#c08a3c', 0.4], abilities: ['e_rend', 'e_hamstring', 'e_rally'], trophy: { name: 'Jaw of the Laugh', desc: 'If you put it on a shelf, sooner or later somebody will tell it a joke.' } },
    standing_up: { name: 'Standing Up', title: 'It Had Been Lying Down', kind: 'brute', level: 29, body: 'mammoth', scale: 0.9, tint: ['#b98a45', 0.5], abilities: ['e_trample', 'e_ground_slam', 'e_boar_charge'], trophy: { name: 'A Tuft of the Horizon', desc: 'Everybody had thought that it was a hill. There was a stone on top.' } },
  },
  texts: {
    wagon: [
      text('Wagon of Fence Posts', { says: 'Four thousand posts, and nobody left to put them in. The oxen have gone to live with some other oxen. There is a tally: "Posts set: 11,000. Posts standing: 0." It is in very small writing. The petty cash is under it, untouched. He had been an honest man.' }),
      text('Wagon in a Circle', { says: 'The tracks go round it, forty times at least. They had been told that the riders attack in circles, and they had thought it over. The riders had never come. They had only wondered, from the top of a rise, what it was for.' }),
    ],
    courier: [text('Courier Without a Horizon', { says: 'He had asked somebody how far it was, and they had said, "To the end of the grass." He has got quite a long way. He has written down the days, on his sleeve, and the sleeve is full, and he has begun on the other.', gives: [coins(0.5), reveal(4, 1400)] })],
    hollow: [
      text('Where Something Had Been Lying', { says: 'The grass has been pressed flat, in the shape of an animal as big as a barn, and it is still warm. In the middle are the things one gets under one when one lies about: a saddle, a kettle, somebody\'s strongbox, quite flat.', gives: [coins(0.7)] }),
      text('Dry Wallow', { says: 'In the rains it is a pond, with everybody in it. Now it is cracked like an old plate, and in the largest crack is what somebody dropped while they were getting out of the way.', gives: [coins(0.35), gear('uncommon')] }),
    ],
    cellar: [text('A House, for Some Reason', { says: 'Somebody had come from a country with walls, and put four of them up here, and lived in between. You can see the marks where the horses came to look in. Under the floor there are nine years\' savings and a paper: "It is very nice, but where does one put it all?"', gives: [coins(0.5), gear('uncommon')] })],
    view: [
      text('A Horse High', { says: 'It is the tallest thing for forty miles: as high as a horse. If one stands on it, and is on a horse, one can see tomorrow, the riders say. You can see a good part of this evening.' }),
      text('Spirit Poles', { says: 'Each rider ties on a hair from his horse when he goes. When he comes back he looks for it. There are thousands, and they are all blowing the same way. They point at something.' }),
      text('Where the Grass Leans', { says: 'It lies over in long streaks, as if somebody had stroked it. One of the streaks goes against the wind. You mark that down.' }),
    ],
    shrine: [
      text('The Saddle on a Post', { says: 'It is for a horse who died. The rider is buried somewhere, people are not quite sure. One puts one\'s hand on the pommel, and it is as warm as if somebody had only just got off.' }),
      text('Grandmother Wind', { says: 'It is three poles, with rags, and a stone to sit on. She is not in. She is never in. You may say it all the same, she will get it off the grass.' }),
    ],
    spring: [text('Nobody\'s Waterhole', { says: 'There is a lion on one side, and an antelope on the other, and in the middle a rider, filling his hat. They all look up at you. They all look down again. You find that there is a place left, just your size.' })],
    notice: [text('A Post in the Middle of the Grass', {
      text: '"TRESPASSERS WILL BE PROSECUTED." There is nothing round it for forty miles. It is the only post of the fence that the riders have left standing. They bring their children to see it.',
      choices: [
        may('Walk round it', 'You go right round it once. A small girl on a very large horse has been watching you. She claps. She has got something for you, for those who have done it. There seem to have been a good many.', [coins(0.4), reveal(2, 1000)]),
        may('Wait for somebody to be prosecuted by', 'They come over the rise in step, four of them, very red in the face, with a ladder, to put up another.', [foes(['@man', '@man', '@man'], [coins(0.6), gear('uncommon')], 'You lay the ladder down in the grass. By evening somebody will have found out what it is good for.')]),
      ],
    })],
    hermit: [
      text('The Man Who Walks', {
        text: '"I had a horse," he says. "We went everywhere. One day she stopped, and looked round at me, and I saw that I had never asked." He walks now. She goes along beside him, with no bridle on, and she has got his hat.',
        who: { name: 'Temur On Foot', title: 'And She Has His Hat', look: 'folk_carter' },
        choices: [may('Walk with them for a while', 'Nobody says anything. After about a mile you notice that you have stopped hurrying. After two, that you are going much faster.', [aura('swiftness')], { again: 25, open: true }), may('Plait some sweet grass for her', 'She holds still for it. You would not have thought that you could plait. When it is done she goes a little way off, and digs at the ground, and it is something that he had lost nine years ago. "So that is where it was," he says to her. She looks at the view.', [gear('uncommon')], { costs: { goods: { 'amberveldt:f_sweetgrass': 3 } }, note: 'Three Sweet Grass' })],
      }),
      text('She Is Selling the Horizon', {
        text: '"One copper," she says, "and you can have it from there to there." She holds up two fingers, and you look between them. "People laugh. And then they pay, and they go off with their piece, and I see how they walk."',
        who: { name: 'Sarnai the Elder', title: 'From There to There', look: 'folk_huntress' },
        choices: [may('Buy a piece', 'It is yours. You look at it for a while, between your own two fingers. It has got something in it that you had not seen before you owned it.', [reveal(5, 1600)], { costs: { copper: 1 } }), may('Buy one for somebody else', 'She does not ask who. She holds up the two fingers, and waits, and you tell her how wide. "That is a big one," she says. She gives you the copper back, and something with it. "He paid for yours," she says.', [gear('uncommon')], { costs: { coins: 0.4 } })],
      }),
    ],
    tinker: [text('Mobile Market', {
      text: '"The town was here on Tuesday," he says. "You have missed it by two days. I am the rest." It is a wagon, a stove, and a rug spread out on the grass. "They always leave me behind. Somebody has to tell people where it went."',
      who: { name: 'Batu Last-Wagon', title: 'He Is the Rest', look: 'folk_peddler' },
      choices: [
        may('A draught of something white', '"It is milk," he says. "It was."', [goods('potion', 3)], { costs: { copper: 150 }, again: 20, open: true }),
        may('Something from under the rug', '"I was keeping that for the next town," he says. "But that is in the other direction."', [gear('uncommon')], { costs: { coins: 0.9 } }),
        may('Where the town has gone', 'He wets a finger, and holds it up. "There," he says. "Unless they have thought better of it." He tells you what you will pass.', [reveal(5, 1600)], { costs: { copper: 30 } }),
      ],
    })],
    deserter: [text('Fence Guard Number Nine', {
      text: 'He has a very good tent, no trousers, and a sash that he has made into a kite. "I was to guard the wire," he says. "They came at night. They were so quiet. I felt somebody undoing my belt, and I thought, if I say something now, it will be embarrassing for everybody."',
      who: { name: 'Private Coe', title: 'It Would Have Been Embarrassing', look: 'folk_corporal' },
      choices: [may('Buy the rest of his kit', '"They left me all of it," he says. "They had only wanted the trousers. They are flying them somewhere."', [gear('uncommon')], { costs: { coins: 0.7 } }), may('Let him have a go with the wind', 'You hold the string while he runs. It goes up. It goes up a very long way, white hand and all, and from up there, he says, one can see everything, and then he lies on his back and tells you all of it.', [reveal(6, 1700), aura('rested')])],
    })],
    quarrel: [text('How Many Horses', {
      text: '"Three horses for the goat," says the one. "It is a very good goat." "Two horses, and it is a goat," says the other. They have been at this since sunrise. There is a crowd. Three weddings have been arranged round the edges. Neither of them has got a horse.',
      who: { name: 'Oyun of the Long Rein', title: 'Three Horses', look: 'folk_farmwife' },
      choices: [
        may('Three', 'There is a groan, and a cheer, and a lot of small coins change hands behind you. She strikes his palm. He owes her three horses. She knows that he has not got any. It has been a wonderful morning, she says. You get your share.', [coins(0.5)]),
        may('Two', 'There is a cheer, and a groan. "Robbery," she says, with shining eyes. "Same time tomorrow?" You get your share.', [coins(0.5)]),
        may('Offer four', 'Everybody goes quiet. They look at you, and you can see that you have done something that will be told in tents. She puts the rope into your hand. You have no horses either. You give the goat a scratch, and hand the rope on to him, as a gift. Nobody can say a word for quite some time.', [coins(0.4), aura('blessed_long')]),
      ],
      after: 'They have gone round to the other side of the goat, and begun again.',
    })],
    riddle: [text('Head on a Spear', {
      text: 'It is made of clay, and it has a horse\'s mane, and the riders ask it things before they set out. It would sooner do the asking:\n\n"I run all day over the grass and never leave a track. I can knock down a rider, and a child can shut me out with a blanket. I have never been home."',
      choices: [
        may('The wind', 'It blows in at your collar and out at your sleeves, as a friend might. The spear has bent, all the way to the ground, and shows you where to dig.', [coins(0.75), gear('uncommon')]),
        may('A horse', '"Some of those have been home," says the head.', [coins(0.15)]),
        may('The Host', '"They leave tracks," says the head. "Posts, mainly."', [coins(0.2)]),
      ],
      after: 'Its mane blows about. You could swear that it winks.',
    })],
    grave: [
      text('He Rode In', { text: 'It is a mound, with a horse\'s skull on it, looking north. "HE WAS NOT ONE OF US. HE RODE IN AMONG THEM ALL THE SAME." A button lies on it, from a Highmarch coat.', kin: { who: 'highmarch:tobi', word: 'Horn, or silver? Horn. With a chip out of it.\n\nThat was off my brother\'s coat. He only went down there to sell a horse. There are two hundred riders who tell a story about a mad highlander who charged a whole company with a bill of sale in his hand. I had it from a trader. I laughed till I cried. I thought, there is somebody else as daft as Bram.\n\nVerse seventy, that is me. He would have had a whole song. Take this. He got a good price for the horse.' } }),
      text('Fence Builder', { text: '"HE PUT IT UP. HE TOOK IT DOWN. THE GRASS IS VERY GOOD HERE." Forty posts stand round it in a ring, and they have flowers in the top.', gives: [coins(0.15), aura('rested')] }),
    ],
    idol: [text('The Stone Horse', {
      text: 'Nobody carved it, it only happens to be one. Every rider rubs its nose when he goes by, and it has got no nose left. There is a hollow in the back with coins in it, for the fare.',
      choices: [
        may('Pay the fare', 'It does not move. But you do, later on, and for a good long time you have the feeling that you are being carried.', [aura('swiftness')], { costs: { coins: 0.2 }, again: 45 }),
        may('Take the coins, and get off without paying', 'You have barely turned round when you hear hooves. There is only the one stone horse here.', [coins(0.8), luck([1, 'It is behind you for a mile. It stops when you stop.', aura('shaken')], [1, 'It is riders, and they have only been dead for a couple of hundred years.', foes(['@dead', '@dead'], [coins(0.5)], 'You rub what is left of the nose, to be on the safe side.')])]),
      ],
    })],
    beast: [text('The Laugh', { foe: 'amberveldt:f_the_laugh', says: 'It stops in the middle. All over the grass, one after another, the others stop as well, and you can hear them thinking it over. In the den is everything that it had ever found funny.', gives: [gear('rare'), coins(0.5)] }), text('Standing Up', { foe: 'amberveldt:f_standing_up', says: 'The horizon settles down again. There is a whole meadow growing on its back, and in the meadow is a camp that somebody had pitched there one evening, and which had been gone in the morning.', gives: [gear('rare'), coins(0.6)] })],
    captive: [text('A Rider in a Cage', { who: { name: 'Rider', title: 'In a Cage', look: 'folk_huntress' }, says: 'She goes ten steps, and stops, and does it again in the other direction, only because she can. "They asked me where our land begins," she says. "I could not make them see what was wrong with the question." She whistles. The horse had been standing behind the tent the whole time. It has something for you in the saddlebag.', gives: [coins(0.7), reveal(3, 1200)] })],
    bones: [text('An Old Migration', { says: 'There are nine of them, one after the other, large to small, as if they had only stopped for a moment. The grass comes up through the ribs. Somebody has taken care to tie a rag round the neck of the smallest one.', gives: [coins(0.5)] })],
  },
});
