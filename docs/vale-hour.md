# The first hour in Briarvale

What somebody new sees, does, gets and reads, minute by minute, and what is wrong with it. This is the thing we improve; every change is measured against it again.

**How it is measured.** `npx tsx tests/bots/valeHour.ts warrior 75` plays the real simulation in real time: walks along the ground, fights with the class's rotation and slow reactions, reads every quest at 270 words a minute, loots, rests, dresses, takes lessons, and does whatever errand is nearest. It always knows the way and never opens a window for fun, so a person needs about **one and a half to two times** as long. (The owner was level 6 after two hours; this player after 46 minutes.) "New" is a place, an enemy, a person, a quest, something to wear, an ability, a level or an event.

## Where we want to be

Goals for the scripted player since 24 December: level 5 by minute 20, level 10 between 75 and 100, reading under 12 %, one event at least every ten minutes, at most one death in ten minutes. Briarvale runs from level 1 to 10; until then it ran to 8, and most of its quests were for less than 5.

| | target (a person) | target (this player) | until 24 December | now: warrior, mage, ranger |
|---|---|---|---|---|
| first reward | 2 min | 1:15 | 0:31 | 0:31 |
| first new ability, and somebody to try it on | 5 min | 2 min | 0:56 | 0:56 |
| level 2, and the first good weapon | 4 min | 2:30 | 1:20 | 1:12, 1:12, 1:12 |
| level 5 | 25 min | 20 min | 15:22, 14:15, 13:45 | 13:57, 13:48, 13:24 |
| level 8 | | | 47:19, 48:01, 51:40 | 48:03, 48:52, 50:12 |
| level 10 | 2 to 3 hours | 75 to 100 min | not in Briarvale | 76:06, 75:56, 74:54 |
| quests offered two levels too low | none | none | not counted; the owner met them at level 4 | 0, 0, 0 of 55, 52, 55 |
| something happens that nobody ordered | every 10 min | every 10 min | nothing between 14 and 31 | warrior: stampede 7, stack 21, lanterns 27, count 39, toll 42, web 51, relief 59, highwayman 63, boot 67, late 71, service 75, supper 79, off duty 98; mage: stampede 7, stack 22, lanterns 27, count 40, toll 43, web 52, highwayman 57, relief 60, boot 68, late 71, service 75, climb 97, off duty 103; ranger: stampede 5, stack 19, lanterns 28, count 40, toll 42, web 53, highwayman 62, relief 64, late 67, service 78, boot 97; **longest without: 8 to 21, 8 to 22, 6 to 19** |
| reading | | under 12 % | 19 %, 19 %, 20 % | **15, 13, 14 %**, of it words 9, 8, 8 % |
| deaths | | one in 10 min | 5, 11, 2 in 75 min | **4, 6, 1 in 75 min, 4, 8, 3 in 105** |

One run per class with one seed, 105 minutes, with the levels and the way of 24 December. Another seed moves the levels by up to five minutes and the deaths by up to seven, so one run says little about deaths.

**The yardstick changed on 24 December.** Until then the player did not count what people say to one's face as reading, and never bought a potion in Briarvale. Reading before that day is therefore too low by about 5 %. He has also become a little less of a machine, so deaths before that day cannot be compared either:
- he walks along roads where there are some, because roads are safe now, and round the camps of those with a name unless he has come for them;
- a quest that has killed him twice he leaves alone for six minutes or until the next level, and the one great fight of a place he tries one level above it;
- where something stands between him and an archer he goes round it, and does not stand there being shot at;
- a death counts once (it was counted twice when he fell while looking for somebody).

He still goes into the next fight half healed, never steps back from a sword as a mage, and never runs away. A person does.

## The way: once round

Asked for by the owner on 24 December: levels go up quickly, most quests are for the higher ones, nobody of level 4 is sent after things of level 1, and the walk round the vale comes at the beginning, one place at a time.

**The tradition.** Everybody new walks the bounds. Alda gives one the book as soon as the trainer is done with one; whoever is in charge of a place signs it, has work of his own, and turns the page when the most of it is done. `page` on a quest (data/tales.ts) makes it one of these; the talk window says which page it is.

| page | from, to | level | what there is to do | who lives there |
|---|---|---|---|---|
| | Larkwell | 1 | A New Name in the Ledger, Ask Somebody Who Knows, one's own straw man, What the Fox Left | straw |
| 1 | Alda to **Odo**, Goldmeadow and Sowhollow | 1 to 3 | Rooting Out Trouble, Next Year's Bread, Sixteen Sacks, They Have Been at the Wax (Ambrose Fell) | boars 1 to 3, diggers 3 |
| 2 | Odo, by Ambrose's hives, to **Dilys**, the orchard | 3 | Windfalls | boars and goats 3 |
| 3 | Dilys to **Jory**, the Southwood | 4 to 5 | What the Snares Caught, Measured Twice, The One That Taught Them | wolves 4, Greymaw 5 |
| 4 | Jory, by Bet's fire in the Smoulder, to **Hesk**, Stillmere | 4 to 6 | Three Bowls, Cut Loose, It Washed Up, What the Lake Dragged In, For the Boats, Lake in the Well, Drinker of the Lake | boglings 5, Mudwallow 6 |
| 5 | Hesk home to **Alda**, half way | 5 to 7 | Carts Stop Here, A Man With a Table, One Short, A Line in Their Book, Long Short Short Long | road wolves 6, levymen 6 |
| 6 | Borin to **Dunn**, the Candlepit | 6 to 8 | Candles in the Dark, A Short Fuse, What They Burn, Lord of Candles | diggers 6 and 7, Tallowick 8 |
| 7 | Dunn to **Elsbeth**, the Webwood | 7 to 8 | Eight Legs Too Many, Moonpetal, Heart of the Webwood | spinners 7, the Silkmother 8 |
| 8 | Elsbeth home to **Alda**, six letters on the way | 7 | | |
| 9 | Hobb to **Vane**, Northwatch, with Redsash, the Lookout, Highfold, the Paymaster | 8 to 9 | Red Sashes, One Puff for a Man, Good Eyes, A Square Fire, Before They Hatch, Four-One-One, Somebody Pays Them, Return to Sender, The Captain's Price, Never a Penny Out | bandits and levymen 8 and 9 |
| 10 | Vane to **Cassian**, the Barrowfield and Thornkeep | 9 to 10 | Lie Down Again, The Words, A Crown in Pieces, The Hollow King | the dead 9 and 10 |
| 11 | Alda, Pip, Alda | 10 | the last page | |

**Rules.**
- Seven quests for the first two levels, 42 of 58 for level 5 and above.
- No enemy of a quest stands more than one level below what the quest is meant for (shared/test/bounds.test.ts).
- What is two levels below somebody has no golden mark any more and is not brought up; it is still in the list of whoever asks (`isPast`). Pages of the bounds never grow old, and what they wait for falls away two levels later (`isNext`), so nobody is sent back.
- The arrow goes to the nearest work first, and when there is none to whoever has the next page.
- **One at a time.** From level 6 on, whoever stands in the open stands alone nine times out of ten; there are about 15 m from one to the next, pairs keep 27 m from everybody else, those with a name have 30 m of room, and scenes send their people one after the other (`PAIRS_APART_NORTH`, `NAMED_APART` in vale/wild.ts). Until 24 December one came to the north two levels above it, and two at once were no trouble; now one meets everybody at one's own level. How a single fight goes has not changed.
- What a quest pays is a share of what the same work pays elsewhere, two thirds to four fifths from level 5 on, and a third for level 10 (`SHARE` in data/tales.ts): from six to nine a level takes 12 to 15 minutes, and nobody is to be past a place before he gets there. What happens by itself pays by the same measure.
- Somebody from before there was a book goes on from the furthest page he has done, to a place that still has work for him. What has become too much for him waits in his log, and no arrow goes there. Whoever went to sleep where everybody is two levels above him by now wakes up at the nearest fire that is for him (`tests/integration/morning.test.ts`, with characters this morning's server has saved).
- **What is read standing, and what is called after one.** The window holds one thought and its joke; what stands in the goal box below is not said above it. The rest is called after one, two breaths at most (`calls`, `cheers`; an empty line is a breath).

## The horse

From `RIDE.level` on (shared/riding.ts, 10 today) somebody hears of it four times: on the card of that level, with the price; from Alda, who sends him to Hettie Strang by the east wall ("Four More Legs", there only while `HORSES` is true); in a note in the corner beside whoever sells horses; and, once he has one, in a note with the key, until he has sat on it once.

## Events

They come by themselves, the first time for whom they are meant, afterwards every eleven to thirteen minutes for whoever is there. `/event <name>` starts one now and takes one there.

| `/event` | where | begins | announced by | what one does | what one gets |
|---|---|---|---|---|---|
| `stampede`: Out of Sowhollow | Goldmeadow | when the boars are handed in | the ground shakes, Odo | one blow turns a boar round; then Agnes | experience, coin, stew |
| `count`: The Count | Pym's table | when one comes to ask what Larkwell owes | a drum on the western road | stand in the fifth place of the row and be number five | experience, a day's pay |
| `lanterns`: For the Ones It Kept | Stillmere | after the first work for Hesk | a bell, Hesk | wade in and send the lanterns on that the reeds have caught | experience, trout |
| `service`: The Evening Service | the barrows | for whoever has finished the quest of the same name | Cassian begins to read | the dead stand up when their names are read: stand beside the one he has just called | experience, coin, potions and stew |
| `climb` | the road up to Thornkeep | when one sets out for the Hollow King | Hal and Long Meg get up | walk up with two of the watch, who shoot better than they talk | experience, coin, potions, and company as far as the gate |
| `offduty` | the castle hall | after the king | his men ask who has the watch | stand before the chair and tell them they are off duty | the most experience of all, coin, stew, and an ending |
| `stack`: It Is Breathing | the charcoal stacks on the heath | for whoever has or has done "Three Bowls" | the stack glows, Bet shouts | one blow puts a small fire out; one that is left alone catches | experience, coin, potions, stew |
| `kettle`: Like a Kettle | half way from the hives to the orchard | with Ambrose's basket in both hands | the basket begins to hum | stand still, and something nice gets said three times; whoever walks on is stung in the ear | experience |
| `supper`: Supper | the pot on the Barrowfield | never by itself: when somebody has told the cook to call them in, and bangs on the pot | he calls the dead by name | they come in and sit down; keep the captains off them | experience, stew |

**Those who come up and speak** (`pieces/meetings.ts`, half a minute each). Between one piece of work and the next somebody walks up. Nobody clicks anything: one stands still or walks on, and it comes out differently. They wait while one is fighting, and are not there for whoever has other things to do.

| `/event` | where | for whom | who | standing still, or walking on |
|---|---|---|---|---|
| `toll`: Toll | the road to the quarry | on the way to Dunn, or after | somebody small with a toll | he has never had anybody stop, or he runs ahead and puts it up again |
| `webbed`: A Long Night | the south of the Webwood | with work from Elsbeth, or after it | a man with a web over his head since Tuesday | he follows one's steps, and Elsbeth has a knife; or he follows another noise |
| `firstday`: His First Day | the north road, near Larkwell | on the way to Northwatch, or after | a highwayman, since this morning | there is a gap on his card, and one is in it; or he starts again from the top |
| `relief`: The Relief | the road to the Redsash | with work from Vane, or after it | a sentry of the Host, fourteen months at his post | one has the watch now; or one is like the last one |
| `boot`: Half Price | the lake road | after the quarry | somebody with one boot to sell | he can see one thinking about it; or it is a left one |
| `late`: Late Home | the road to the barrows | on the track of the money, or of Cassian | one of the forty rows, who said he would be back by supper | he sees it in one's face, and lies down; or he asks at the next house |

**On the way through Hollowdown** (the same rules):

| `/event` | where | for whom | announced by | what one does |
|---|---|---|---|---|
| `fourth`: The Fourth One | the road to Briarvale's gate | level 6 to 20, once one has got off the coach and Ilse has the list | a cart with a stone on it | stop the cart, then push it to the one who always said that there were four |
| `drove`: Four Dogs Short | the lower gate of the Sheepwalks | level 7 to 20 | somebody whistles | be a dog: sheep go away from people, and they know the gate when they are near it |
| `goose`: At Large | the square of Wethercross | up to level 24, after the first work there | the cell is open, everybody runs | get hold of her three times; then she walks in front |
| `hue`: One Short | the road to High Fold | level 8 to 22, after "Up to High Fold" or the headcount | somebody runs this way | run after him, as fast as one likes, and knock their hands away |
| `post`: Since Tuesday | the Sheepwalks | level 8 to 22, with two of the headcount or after it | a man on a post | stand in front of the post, and then do not |

**Watched in the real client, from the first word to the last:** the first three events, the goose, One Short, the supper with everybody at the table, the lanterns floating, and all six rebuilt quests: the dog's farewell and Nine beside Hobb, the bandits getting up and going home, the cook, the small one running to the lake and sitting on the dock, forty puffs with the hill running from them, Wilf with his bag and later in Northwatch, each with the other ending as well. **Tested, but not looked at in full:** the climb, off duty, the flock, the man on the post since he stands on top of it.

## Measured last, and what is wrong

24 December, 105 minutes, one run each, the walk round the bounds with the new levels.

| | level 5 | level 8 | level 9 | level 10 | quests | kills | deaths | reading | of it words |
|---|---|---|---|---|---|---|---|---|---|
| goal | 20:00 | | | 75 to 100 | | | 10 | 12 % | |
| warrior | 13:57 | 48:03 | 61:41 | 76:06 | 55 | 224 | 4 | 15 % | 9 % |
| mage | 13:48 | 48:52 | 61:37 | 75:56 | 48 | 212 | 8 | 13 % | 8 % |
| ranger | 13:24 | 50:12 | 61:53 | 74:54 | 52 | 223 | 3 | 14 % | 8 % |

1. **Deaths, the mage above all.** Until now one was two levels above everything in the north, and two at once were no trouble; now one meets them at one's own level, as in the south. A fight against one of one's own level goes as it always did: 6 to 9 seconds, 65 to 97 % of one's health left, all three classes, at every level from 1 to 10. Against two a mage wins about every other time. So there are few pairs in the north now, 27 m from everybody else, and scenes send their people one after the other.
2. **Reading** is 15, 13, 14 %. The words are 9, 8, 8 % of it all, the rest is opening and closing windows, putting things on and lessons. It was 18 % this morning. What is left is one thought and its joke to a page.
3. **The longest stretch in which nothing happens by itself** is 8 to 21, 8 to 22, 6 to 19. Until noon it was from 39 to 78.
4. **A player who does everything** still has the king and the last page before him when 105 minutes are over.

### Six quests that were the weakest, and what they are now

| quest | was | is |
|---|---|---|
| Carts Stop Here | eight wolves | four wolves, who keep away from one wagon: a dog lies there beside her carter. One lays stones over him, and then takes her along to Larkwell, or leaves her to her road |
| Red Sashes | ten bandits, where most people die | four, and a man who does not fight. Either one borrows Vane's shirt and shows it to four who are nearly beaten, and they walk home to Northwatch; or one finishes it with the sword |
| Lie Down Again | ten dead, and then the graves in the same place | five, and the cook who wakes them. Either one tells him that he can stop, or one calls them all in to supper |
| Cut Loose | five nets | three nets, and something small in the last one, holding on to a boot with both arms. Either one cuts it out while its own people attack, and it sits on Hesk's dock from then on; or one takes it to Hesk as it is |
| One Puff for a Man | three waves of levymen round a signal fire | the man who makes the smoke is a chimney sweep who does not know what it is for. Either one puts it out, or he does forty, and the whole hill runs to tell somebody |
| Somebody Pays Them | four pages out of the pockets of bandits, two in five of whom carry one | an old man with a bag who cannot read what he carries. Either one stops the money, or he goes on and counts them |

## Every second of doubt, minutes 0 to 10

Played as a stranger, picture by picture, on a small window (1280 x 720).

| where | the doubt | |
|---|---|---|
| Hobb's window | "Speak with your class trainer": who is that? | the name stands there now |
| the trainer | after the lesson back to a list, and one more click for the next thing | the conversation goes on by itself |
| the trainer | nothing more to say, but the window stays and offers lessons one cannot have yet | it closes; whoever wants more asks again |
| the reward | three weapons one below the other: the third, already chosen for me, lay hidden under the button | three pictures side by side, below them oneself with it on |
| first blow | the frame of what I hit lay behind the buttons at the edge | they step up in a small window |
| the square | "Villager", "Villager", "Child": which of them matters? | only those have a name who have one, and whoever stands right in front of me |
| the square | "Straw Man" above the roofs, from the other end of town | only close by |
| beside Hobb | F offered to talk to a villager | whoever has a name comes first |
| straw men | the ones that stood there could not be hit | they can |
| the hints | since the first lesson is a present, nobody was told that there are others, and what they cost | said at the first lesson one can pay for |
| the first card | does one read it before one has pressed the key? | not tried with a person |

## Minute by minute, warrior, 24 December, with the walk round the bounds

Seconds of each minute walking / fighting / reading / resting.

| min | w/f/r/s | where | new |
|---|---|---|---|
| 0 | 10/1/41/0 | Larkwell | first Straw Man; meets Reeve Alda Marrin; meets Pip; offered: A New Name in the Ledger; offered: What the Fox Left; meets Sergeant Hobb; meets Borin Ashhand; handed in: A New Name in the Ledger; offered: Ask Somebody Who Knows; meets Greta Ashhand; meets Dame Ysolde Kerr; learns Shield Bash 1; handed in: Ask Somebody Who Knows; offered: He Does Not Hit Back |
| 1 | 29/5/19/0 | Larkwell, Goldmeadow Farms | **level 2**; handed in: He Does Not Hit Back; wears Crude Warhammer of the Kiln (uncommon twohand 3); meets Sister Wren; offered: Once Round: Goldmeadow; meets Nell Barrowby; first Briar Boar; first Southwood Wolf; **Goldmeadow Farms** |
| 2 | 28/0/21/0 | Goldmeadow Farms | meets Odo Brannock; meets Marta Brannock; handed in: What the Fox Left; handed in: Once Round: Goldmeadow; offered: Rooting Out Trouble |
| 3 | 27/17/5/0 | Goldmeadow Farms | offered: Next Year's Bread; first Straw Guard; first Pudding |
| 4 | 32/4/14/0 | Goldmeadow Farms | first Burrowkin Digger; **level 3**; handed in: Next Year's Bread; wears Scrap Handguards (common hands 2); offered: Sixteen Sacks |
| 5 | 16/33/0/0 | Goldmeadow Farms, Sowhollow | **Sowhollow** |
| 6 | 22/16/2/10 | Sowhollow, Goldmeadow Farms | wears Threadbare Cape (common back 3) |
| 7 | 29/9/20/0 | Goldmeadow Farms, Sowhollow | handed in: Sixteen Sacks; wears Scrap Warbelt of the Whetstone (uncommon waist 3); **level 4**; **Out of Sowhollow**; handed in: Rooting Out Trouble; wears Scrap Cuirass (common chest 2); offered: Once Round: The Orchard; first Agnes |
| 8 | 29/12/14/0 | Goldmeadow Farms, Fell's Hives | **Out of Sowhollow: The wheat is still standing. (good)**; **Fell's Hives**; meets Ambrose Fell; offered: They Have Been at the Wax |
| 9 | 15/30/0/11 | Fell's Hives | nothing |
| 10 | 19/19/4/12 | Fell's Hives | handed in: They Have Been at the Wax |
| 11 | 48/0/10/0 | Fell's Hives, Candlepit Quarry, Larkwell | first Burrowkin Fusetosser; **Candlepit Quarry**; meets Foreman Dunn; meets Tamsin Vale; learns Shield Slam 1; learns Taunt 1 |
| 12 | 58/0/0/0 | Larkwell | nothing |
| 13 | 26/19/11/0 | Larkwell, Goldmeadow Farms, Cobb's Orchard | **Cobb's Orchard**; meets Dilys Cobb; handed in: Once Round: The Orchard; offered: Windfalls; **level 5** |
| 14 | 28/13/14/0 | Cobb's Orchard, Larkwell | handed in: Windfalls; wears Scrap Helm of the Kiln (uncommon head 4); offered: Once Round: The Southwood |
| 15 | 27/0/29/0 | Larkwell, The Southwood | learns Defensive Stance 1; learns Savage Strike 2; **The Southwood**; meets Jory Wick; first Old Oak Bear; handed in: Once Round: The Southwood; offered: What the Snares Caught; offered: Measured Twice; first Late Walker |
| 16 | 11/35/2/10 | The Southwood | first Road Wolf; first Bogling Tidecaller; wears Scrap Pauldrons of the Long Road (uncommon shoulders 4) |
| 17 | 8/24/0/23 | The Southwood, The Smoulder | **The Smoulder** |
| 18 | 34/15/0/0 | The Smoulder, The Southwood | meets Bet Ashlock; first The Reeve's Stag |
| 19 | 32/14/3/0 | The Smoulder, The Southwood | wears Tin Ring of the Long Road (uncommon finger 5) |
| 20 | 28/0/28/0 | The Southwood, Larkwell | handed in: What the Snares Caught; wears Threadbare Drape of the Kiln (uncommon back 5); offered: The One That Taught Them; offered: Once Round: Stillmere; handed in: Measured Twice; wears Scrap Cuirass of the Long Road (uncommon chest 5) |
| 21 | 43/1/13/0 | Larkwell, The Southwood, The Smoulder | **It Is Breathing**; offered: Three Bowls; first Small Fire |
| 22 | 38/2/16/0 | The Smoulder, Stillmere | **It Is Breathing: It is asleep again. Sixteen days, and nobody has seen a flame. (good)**; **Stillmere**; meets Old Hesk; **level 6**; handed in: Once Round: Stillmere; offered: Cut Loose |
| 23 | 27/23/6/0 | Stillmere | offered: It Washed Up; first Long Tom; first Stillmere Bogling; wears Scrap Girdle (common waist 5) |
| 24 | 37/6/2/0 | Stillmere | **died**; first Old Mudwallow; wears Tin Ring of the Kiln (uncommon finger 5) |
| 25 | 18/31/2/0 | Stillmere, The Far Shore | **The Far Shore**; **died** |
| 26 | 16/6/17/0 | The Far Shore, Stillmere | meets Moll Harrow; meets Something in a Net; handed in: It Washed Up; wears Redhanded Armguards (rare wrists 5); offered: What the Lake Dragged In; offered: For the Boats |
| 27 | 27/0/6/0 | Stillmere | **For the Ones It Kept**; handed in: For the Boats |
| 28 | 35/5/0/0 | Stillmere, The Far Shore | **For the Ones It Kept: Across the water somebody has lit a lamp, and put it out, and lit it again. (good)** |
| 29 | 47/11/0/0 | The Far Shore, Stillmere, The Dawnhold Road | **The Dawnhold Road**; meets Carter Bram |
| 30 | 29/15/3/0 | The Far Shore | wears Tin Pendant (common neck 5); wears Scrap Handguards (common hands 5); **died** |
| 31 | 14/12/21/0 | The Far Shore, Stillmere | handed in: What the Lake Dragged In; **Cut Loose: They are coming**; **Cut Loose: Wave 1 of 3** |
| 32 | 26/15/8/0 | Stillmere, The Dawnhold Road, The Far Shore | **Cut Loose: Wave 2 of 3**; **Cut Loose: Wave 3 of 3**; handed in: Cut Loose |
| 33 | 15/17/19/0 | Stillmere | wears Tin Amulet of the Whetstone (uncommon neck 6); offered: Once Round: Half Way; offered: Lake in the Well; offered: Drinker of the Lake |
| 34 | 34/7/0/12 | Stillmere | nothing |
| 35 | 55/0/0/0 | Stillmere | nothing |
| 36 | 51/4/3/0 | Stillmere, Larkwell | nothing |
| 37 | 21/0/34/0 | Larkwell | handed in: Once Round: Half Way; wears Scrap Pauldrons of the Kiln (uncommon shoulders 6); **level 7**; handed in: Three Bowls; learns Cleave 2; learns Shield Bash 2; offered: A Man With a Table; offered: Carts Stop Here; meets Posy Larkin; handed in: Lake in the Well |
| 38 | 38/17/2/0 | Larkwell, The Old North Road | wears Scrap Gauntlets of the Long Road (uncommon hands 6); **The Old North Road**; first The Magistrate |
| 39 | 13/14/7/13 | The Old North Road | meets Somebody's Dog; **The Count**; **Carts Stop Here: They are coming**; **Carts Stop Here: Wave 1 of 2**; **Carts Stop Here: Wave 2 of 2** |
| 40 | 11/8/8/12 | The Old North Road | meets Under-Assessor Pym; **The Count: You are down as number five. A day's pay, less deductions. (good)** |
| 41 | 35/8/13/0 | The Old North Road, Larkwell | **Carts Stop Here: Stay with Somebody's Dog**; **Carts Stop Here: They have found Somebody's Dog**; meets Nine; handed in: A Man With a Table |
| 42 | 21/0/32/0 | Larkwell | handed in: Carts Stop Here; wears Notched Sword of Hail (uncommon mainhand 7); offered: One Short; offered: Once Round: The Candlepit; offered: A Line in Their Book; meets Magister Quillon; offered: Long, Short, Short, Long; **Toll** |
| 43 | 26/10/20/0 | Candlepit Quarry, Goldmeadow Farms | handed in: Once Round: The Candlepit; wears Crude Bulwark (common offhand 3); offered: Candles in the Dark; offered: A Short Fuse; wears Crude Shield of the Cairn (uncommon offhand 5) |
| 44 | 17/22/0/18 | Goldmeadow Farms, Candlepit Quarry | first Tallowick |
| 45 | 28/22/0/7 | Candlepit Quarry | nothing |
| 46 | 34/8/0/0 | Candlepit Quarry | nothing |
| 47 | 28/0/28/0 | Candlepit Quarry, The Webwood | handed in: Candles in the Dark; wears Scrap Sabatons of the Threshold (uncommon feet 7); handed in: A Short Fuse; offered: What They Burn; offered: Lord of Candles; offered: Once Round: The Webwood; **The Webwood**; meets Warden Elsbeth; first Host Levyman |
| 48 | 11/16/17/14 | The Webwood | **level 8**; handed in: Once Round: The Webwood; offered: Moonpetal; offered: Eight Legs Too Many; first Webwood Spinner; wears Tin Keepsake of the Threshold (uncommon trinket 7) |
| 49 | 7/28/0/23 | The Webwood | nothing |
| 50 | 16/27/0/17 | The Webwood | nothing |
| 51 | 38/10/0/0 | The Webwood | **A Long Night**; first The Silkmother |
| 52 | 9/27/0/14 | The Webwood | nothing |
| 53 | 28/2/22/1 | The Webwood | handed in: What They Burn; handed in: Eight Legs Too Many; wears Ringed Handguards of the Anvil (uncommon hands 8); offered: Once Round: Six Letters; offered: Heart of the Webwood |
| 54 | 16/31/2/0 | The Webwood, The Tithe Post | **The Tithe Post**; wears Tin Talisman (common trinket 7) |
| 55 | 27/3/0/0 | Larkwell | **Toll: He has let you through. Out of sheer surprise he has paid you. (good)** |
| 56 | 26/0/27/0 | Larkwell, The Old North Road | handed in: Once Round: Six Letters; wears Copper Band of the Whetstone (uncommon finger 8); handed in: Moonpetal; learns Shield Slam 2; offered: Once Round: Northwatch |
| 57 | 29/17/0/10 | The Old North Road, The Tithe Post | first Host Bowman |
| 58 | 30/13/11/0 | The Tithe Post, The Old North Road, Northwatch Camp | **Northwatch Camp**; meets Silas Quick; meets Corporal Vane; handed in: Once Round: Northwatch; offered: Red Sashes |
| 59 | 20/26/2/11 | Northwatch Camp, Redsash Hold | **The Relief**; meets A Man in a Good Shirt; **Redsash Hold**; first Redsash Cutthroat; first Barrow Skeleton; wears Iron Falchion of the Threshold (uncommon mainhand 8); first Redsash Poacher; first Barrow Wight |
| 60 | 8/27/14/0 | Thornkeep, Northwatch Camp | first Nailed Captain; **Thornkeep**; **died** |
| 61 | 15/13/4/0 | Redsash Hold | **The Relief: You are on duty until somebody relieves you. Nobody will. (good)**; **level 9** |
| 62 | 32/4/19/0 | Redsash Hold, Northwatch Camp, The Old North Road | handed in: Red Sashes; wears Iron Falchion of the Kiln (uncommon mainhand 9); offered: One Puff for a Man; offered: Somebody Pays Them; meets Dab Fenn |
| 63 | 39/0/16/0 | The Old North Road, Larkwell | **His First Day**; handed in: One Short; handed in: A Line in Their Book; wears Scrap Cuirass of the Whetstone (uncommon chest 7); handed in: Long, Short, Short, Long |
| 64 | 52/0/5/0 | Larkwell, The Southwood | learns Headlong Rush 1 |
| 65 | 54/0/0/0 | The Southwood | nothing |
| 66 | 45/9/0/0 | The Southwood | first Greymaw |
| 67 | 45/7/6/0 | The Southwood, Stillmere | handed in: The One That Taught Them; wears Scrap Legguards of the Threshold (uncommon legs 6); **Half Price**; **Half Price: He is still holding it up. It is a left one. (good)** |
| 68 | 30/21/6/0 | Stillmere | handed in: Drinker of the Lake |
| 69 | 27/20/8/0 | Stillmere, The Lookout | **The Lookout**; wears Copper Talisman (common trinket 8); meets Nat Pilling |
| 70 | 15/23/12/0 | The Lookout | **One Puff for a Man: They are coming**; **One Puff for a Man: Wave 1 of 3**; **One Puff for a Man: Wave 2 of 3**; first Lantern-Sergeant Grole; **One Puff for a Man: Wave 3 of 3** |
| 71 | 14/21/10/12 | The Lookout, The Barrowfield | wears Copper Lodestone (common trinket 8); wears Ringed Coif (common head 8); **The Barrowfield**; meets Wilf Halfpenny; meets Brother Cassian; **Late Home** |
| 72 | 12/9/12/0 | The Barrowfield, Redsash Hold | **Late Home: An iron key, worn quite smooth. It is for a door in Larkwell, and there is no such door. (good)**; **Somebody Pays Them: They are coming**; **Somebody Pays Them: Wave 1 of 3** |
| 73 | 23/19/0/13 | Redsash Hold, The Barrowfield, The Lookout | **Somebody Pays Them: Wave 2 of 3**; **Somebody Pays Them: Wave 3 of 3** |
| 74 | 32/0/27/0 | Redsash Hold, Northwatch Camp | handed in: One Puff for a Man; wears Ringed Shoulderplates of the Whetstone (uncommon shoulders 9); offered: Good Eyes; offered: A Square Fire; offered: Once Round: The Barrowfield |
| 75 | 31/2/16/0 | Redsash Hold, The Barrowfield | **The Evening Service**; handed in: Once Round: The Barrowfield; offered: Lie Down Again; offered: The Words; **The Evening Service: They are lying down again, and this time somebody was there. (good)** |
| 76 | 16/41/0/0 | The Barrowfield | **level 10**; first Sergeant Nobody |
| 77 | 16/32/0/0 | The Barrowfield, The Lookout | nothing |
| 78 | 30/13/2/0 | The Lookout, The Barrowfield | wears Ringed Warboots (common feet 8) |
| 79 | 21/4/25/0 | The Barrowfield | handed in: The Words; wears Copper Pendant of the West Wind (uncommon neck 10); meets The Cook; **Lie Down Again: They are coming**; **Supper**; **Lie Down Again: Wave 1 of 4** |
| 80 | 15/22/2/0 | The Barrowfield | **Lie Down Again: Wave 2 of 4**; **Lie Down Again: Wave 3 of 4**; wears Ringed Sabatons of the Quarry (uncommon feet 9); **Lie Down Again: Wave 4 of 4**; **Supper: Forty rows, and it went round. It is very quiet on the Barrowfield. (good)** |
| 81 | 38/0/18/0 | The Barrowfield, Redsash Hold, Northwatch Camp | handed in: Lie Down Again; wears Ringed Helm of the Whetstone (uncommon head 10); offered: A Crown in Pieces; handed in: Good Eyes; wears Iron Slab of Hail (uncommon twohand 9); **The Relief: He has gone back to his post. He is telling the horse about it. (good)** |
| 82 | 16/29/0/14 | Redsash Hold, Thornkeep | nothing |
| 83 | 14/32/0/11 | Thornkeep | nothing |
| 84 | 13/32/0/13 | Thornkeep | nothing |
| 85 | 30/9/13/0 | Thornkeep, Highfold | wears Ringed Gauntlets of the Anvil (uncommon hands 9); **Highfold**; meets Sim Luddock; handed in: A Square Fire; offered: Before They Hatch |
| 86 | 30/10/0/0 | Highfold | nothing |
| 87 | 32/11/14/0 | Highfold | handed in: Before They Hatch; offered: Four-One-One; **Four-One-One: Stay with Sim Luddock**; **Four-One-One: They have found Sim Luddock** |
| 88 | 24/33/0/0 |  | first Widow Lace |
| 89 | 5/28/0/23 |  | nothing |
| 90 | 49/0/7/0 | Northwatch Camp, The Old North Road, Larkwell | handed in: Four-One-One; wears Ringed Handguards of the Kiln (uncommon hands 10) |
| 91 | 23/0/32/0 | Larkwell | learns Rouse 1; learns Savage Strike 3; handed in: Somebody Pays Them; wears Ringed Hauberk of the Anvil (uncommon chest 10); offered: The Captain's Price; offered: The Dawnhold Road |
| 92 | 54/0/4/0 | Stillmere, The Dawnhold Road | **Half Price: He is still holding it up. It is a left one. (good)**; handed in: The Dawnhold Road |
| 93 | 46/10/0/0 | Stillmere | nothing |
| 94 | 14/19/14/12 | The Lookout, The Barrowfield | handed in: A Crown in Pieces; wears Stubborn Chausses (rare legs 11); offered: The Hollow King |
| 95 | 35/13/0/0 | The Barrowfield, Redsash Hold | **The Evening Service: They are lying down again, and this time somebody was there. (good)**; first Captain Rusk |
| 96 | 28/27/2/0 | Redsash Hold | **level 11**; wears Stubborn Band (rare finger 10); **Late Home: He has gone on, the wrong way, quite cheerfully. (good)** |
| 97 | 23/34/0/0 | Redsash Hold, Thornkeep | first The Hollow King |
| 98 | 12/29/3/0 | Thornkeep | first Barrow Guardian; **Off Duty**; wears Charburner's Helm (rare head 11); wears Stormchaser's Slab (epic twohand 11) |
| 99 | 27/10/0/0 | Thornkeep, Highfold, The Webwood | **Off Duty: The watch at Thornkeep is over. It has lasted two hundred years. (good)** |
| 100 | 22/23/2/11 | The Webwood | wears Tin Ember Core of the Kiln (uncommon trinket 7); first Spiderling |
| 101 | 30/19/7/0 | The Webwood, Candlepit Quarry | handed in: Heart of the Webwood; wears Redhanded Lodestone (rare trinket 9); **A Long Night: She has cut him out. He would like to know who has been holding his hand. (good)** |
| 102 | 45/0/10/0 | Candlepit Quarry, Larkwell | handed in: Lord of Candles; handed in: The Captain's Price |
| 103 | 7/1/40/0 | Larkwell | handed in: The Hollow King; offered: Once Round: The Last Page; handed in: Once Round: The Last Page; wears Twice Round, Nailed (epic feet 12); learns Cleave 3 |
| 104 | 11/10/0/0 | Larkwell | nothing |
