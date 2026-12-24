# The first hour in Briarvale

What somebody new sees, does, gets and reads, minute by minute, and what is wrong with it. This is the thing we improve; every change is measured against it again.

**How it is measured.** `npx tsx tests/bots/valeHour.ts warrior 75` plays the real simulation in real time: walks along the ground, fights with the class's rotation and slow reactions, reads every quest at 270 words a minute, loots, rests, dresses, takes lessons, and does whatever errand is nearest. It always knows the way and never opens a window for fun, so a person needs about **one and a half to two times** as long. (The owner was level 6 after two hours; this player after 46 minutes.) "New" is a place, an enemy, a person, a quest, something to wear, an ability, a level or an event.

## Where we want to be

Goals for the scripted player since 24 December: level 5 by minute 20, level 10 by 90 to 100, reading under 12 %, one event at least every ten minutes, at most 3 deaths in 75 minutes (ranger 3, mage 6). Briarvale runs from level 1 to 10; until then it ran to 8, and most of its quests were for less than 5.

| | target (a person) | target (this player) | until 24 December | now: warrior, mage, ranger |
|---|---|---|---|---|
| first reward | 2 min | 1:15 | 0:31 | 0:31 |
| first new ability, and somebody to try it on | 5 min | 2 min | 0:56 | 0:56 |
| level 2, and the first good weapon | 4 min | 2:30 | 1:20 | 1:17, 1:14, 1:16 |
| level 5 | 25 min | 20 min | 15:22, 14:15, 13:45 | 14:11, 14:19, 13:24 |
| level 8 | | | 47:19, 48:01, 51:40 | 52:38, 53:21, 50:34 |
| level 10 | 2 to 3 hours | 90 to 100 min | not in Briarvale | 86:22, 104:14, 90:12 |
| quests offered two levels too low | none | none | not counted; the owner met them at level 4 | 0, 0, 0 of 52, 51, 52 |
| something happens that nobody ordered | every 10 min | every 10 min | nothing between 14 and 31 | stampede at 7, stack at 21, lanterns at 30, the count at 36 to 44, the service from 77, 96 and 86 on; **nothing from 45 to 77** |
| reading | | under 12 % | 19 %, 19 %, 20 % | **16, 17, 18 %**, of it words 11, 11, 11 % |
| deaths in 75 min | | 3, 6, 3 | 5, 11, 2 | **8, 9, 3** |

One run per class with one seed, 115 minutes, with the levels and the way of 24 December. Another seed moves the levels by up to five minutes and the deaths by up to seven, so one run says little about deaths.

**The yardstick changed on 24 December.** Until then the player did not count what people say to one's face as reading, and never bought a potion in Briarvale. Reading before that day is therefore too low by about 5 %.

## The way: once round

Asked for by the owner on 24 December: levels go up quickly, most quests are for the higher ones, nobody of level 4 is sent after things of level 1, and the walk round the vale comes at the beginning, one place at a time.

**The tradition.** Everybody new walks the bounds. Alda gives one the book as soon as the trainer is done with one; whoever is in charge of a place signs it, has work of his own, and turns the page when the most of it is done. `page` on a quest (data/tales.ts) makes it one of these; the talk window says which page it is.

| page | from, to | level | what there is to do | who lives there |
|---|---|---|---|---|
| | Larkwell | 1 | A New Name in the Ledger, Ask Somebody Who Knows, one's own straw man, What the Fox Left | straw |
| 1 | Alda to **Odo**, Goldmeadow and Sowhollow | 1 to 3 | Rooting Out Trouble, Next Year's Bread, Sixteen Sacks, They Have Been at the Wax (Ambrose Fell) | boars 1 to 3, diggers 3 |
| 2 | Odo, by Ambrose's hives, to **Dilys**, the orchard | 3 | Windfalls | boars 3 |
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
- Seven quests for the first two levels, 41 of 58 for level 5 and above.
- No enemy of a quest stands more than one level below what the quest is meant for (shared/test/bounds.test.ts).
- What is two levels below somebody has no golden mark any more and is not brought up; it is still in the list of whoever asks (`isPast`). Pages of the bounds never grow old, and what they wait for falls away two levels later (`isNext`), so nobody is sent back.
- The arrow goes to the nearest work first, and when there is none to whoever has the next page.
- **One at a time.** From level 6 on, whoever stands in the open stands alone nine times out of ten; pairs keep 27 m from everybody else, those with a skull beside the name have 27 m of room, and scenes send their people one after the other (`PAIRS_APART_NORTH` in vale/wild.ts). Until 24 December one came to the north two levels above it, and two at once were no trouble; now one meets everybody at one's own level. How a single fight goes has not changed.
- What a quest pays is a share of what the same work pays elsewhere, from level 5 on about half (`SHARE` in data/tales.ts): there are more than forty of them, and nobody is to be past a place before he gets there. What happens by itself pays by the same measure.
- Somebody from before there was a book goes on from the furthest page he has done.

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
| `supper`: Supper | the pot on the Barrowfield | never by itself: when somebody has told the cook to call them in, and bangs on the pot | he calls the dead by name | they come in and sit down; keep the captains off them | experience, stew |

**On the way through Hollowdown** (the same rules):

| `/event` | where | for whom | announced by | what one does |
|---|---|---|---|---|
| `fourth`: The Fourth One | the road to Briarvale's gate | level 6 to 20 | a cart with a stone on it | stop the cart, then push it to the one who always said that there were four |
| `drove`: Four Dogs Short | the lower gate of the Sheepwalks | level 7 to 20 | somebody whistles | be a dog: sheep go away from people, and they know the gate when they are near it |
| `goose`: At Large | the square of Wethercross | up to level 24, after the first work there | the cell is open, everybody runs | get hold of her three times; then she walks in front |
| `hue`: One Short | the road to High Fold | level 8 to 22, after "Up to High Fold" or the headcount | somebody runs this way | run after him, as fast as one likes, and knock their hands away |
| `post`: Since Tuesday | the Sheepwalks | level 8 to 22, with two of the headcount or after it | a man on a post | stand in front of the post, and then do not |

**Watched in the real client, from the first word to the last:** the first three events, the goose, One Short, the supper with everybody at the table, the lanterns floating, and all six rebuilt quests: the dog's farewell and Nine beside Hobb, the bandits getting up and going home, the cook, the small one running to the lake and sitting on the dock, forty puffs with the hill running from them, Wilf with his bag and later in Northwatch, each with the other ending as well. **Tested, but not looked at in full:** the climb, off duty, the flock, the man on the post since he stands on top of it.

## Measured last, and what is wrong

24 December, 115 minutes, one run each, the walk round the bounds with the new levels.

| | level 5 | level 8 | level 9 | level 10 | quests | kills | deaths | reading | of it words |
|---|---|---|---|---|---|---|---|---|---|
| goal | 20:00 | | | 90 to 100 | | | | 12 % | |
| warrior | 14:11 | 52:38 | 66:07 | 86:22 | 51 | 310 | 8 | 16 % | 11 % |
| mage | 14:19 | 53:21 | 76:28 | 104:14 | 49 | 245 | 22 | 17 % | 11 % |
| ranger | 13:24 | 50:34 | 69:30 | 90:12 | 51 | 295 | 5 | 18 % | 11 % |

1. **Deaths, the mage above all.** Until now one was two levels above everything in the north, and two at once were no trouble; now one meets them at one's own level, as in the south. A fight against one of one's own level goes as it always did: 6 to 9 seconds, 65 to 90 % of one's health left, all three classes, at every level from 1 to 10. Against two a mage wins about every other time. So there are few pairs in the north now, 27 m from everybody else, and scenes send their people one after the other. What is left of the mage's deaths: about half are those with a skull beside the name, whom she tries one level too early.
2. **Reading.** The pages of the book cost about 40 words each, eleven times; the words are 11 % and not yet 8.
3. **Nothing unordered from 45 to 77**, between the north road and the Barrowfield. That is where the next event belongs, best in the Webwood or below Northwatch.
4. **A player who does everything** still has the king and the last page before him when 115 minutes are over.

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

## Minute by minute, warrior, 24 December, with the six rebuilt quests

Seconds of each minute walking / fighting / reading / resting.

| min | w/f/r/s | where | new |
|---|---|---|---|
| 0 | 10/0/43/0 | Larkwell | first Straw Man; meets Reeve Alda Marrin; meets Pip; offered: A New Name in the Ledger; offered: What the Fox Left; meets Sergeant Hobb; meets Borin Ashhand; handed in: A New Name in the Ledger; offered: Ask Somebody Who Knows; offered: Mud and Tusks; meets Greta Ashhand; meets Dame Ysolde Kerr; meets Sister Wren; learns Shield Bash 1; handed in: Ask Somebody Who Knows |
| 1 | 32/5/18/0 | Larkwell, Goldmeadow Farms | offered: He Does Not Hit Back; **level 2**; handed in: He Does Not Hit Back; wears Crude Warhammer of the Kiln (uncommon twohand); meets Nell Barrowby; first Briar Boar; **Goldmeadow Farms**; meets Odo Brannock |
| 2 | 18/16/10/8 | Goldmeadow Farms | handed in: Mud and Tusks; offered: Rooting Out Trouble; meets Marta Brannock; first Southwood Wolf |
| 3 | 20/29/0/2 | Goldmeadow Farms, Sowhollow | **Sowhollow** |
| 4 | 33/16/8/0 | Sowhollow, Goldmeadow Farms | **level 3**; **Out of Sowhollow**; handed in: Rooting Out Trouble; wears Scrap Cuirass (common chest); first Agnes |
| 5 | 36/4/9/0 | Sowhollow, Goldmeadow Farms | **Out of Sowhollow: Half the wheat is flat. The other half is not. (bad)**; wears Threadbare Cloak of the Threshold (uncommon back); offered: Next Year's Bread; first Straw Guard |
| 6 | 35/0/15/0 | Goldmeadow Farms | first Burrowkin Digger; handed in: Next Year's Bread; wears Scrap Handguards (common hands); offered: Sixteen Sacks |
| 7 | 30/15/0/0 | Goldmeadow Farms, Sowhollow | nothing |
| 8 | 40/0/15/0 | Goldmeadow Farms, Larkwell | handed in: Sixteen Sacks; wears Scrap Warbelt of the Whetstone (uncommon waist); meets Tamsin Vale; handed in: What the Fox Left |
| 9 | 21/4/30/0 | Larkwell, The Old North Road | offered: A Man With a Table; offered: Carts Stop Here; offered: Measured Twice; learns Shield Slam 1; **The Old North Road**; **level 4**; first Road Wolf |
| 10 | 22/18/4/11 | The Old North Road | first Old Oak Bear; first The Magistrate; meets Somebody's Dog |
| 11 | 6/12/5/0 | The Old North Road | **The Count**; **Carts Stop Here: They are coming**; **Carts Stop Here: Wave 1 of 2**; **Carts Stop Here: Wave 2 of 2**; meets Under-Assessor Pym |
| 12 | 24/6/21/0 | The Old North Road | **The Count: You are down as number five. A day's pay, less deductions. (good)**; **Carts Stop Here: Stay with Somebody's Dog**; **Carts Stop Here: They have found Somebody's Dog** |
| 13 | 20/1/35/0 | The Old North Road, Larkwell | meets Nine; handed in: A Man With a Table; wears Scrap Armguards of the Whetstone (uncommon wrists); handed in: Carts Stop Here; offered: One Short; offered: Too Quiet; offered: Word to Northwatch |
| 14 | 30/19/6/0 | Larkwell, The Southwood | learns Taunt 1; **The Southwood** |
| 15 | 22/13/14/0 | The Southwood | meets Jory Wick; **level 5**; handed in: Too Quiet; offered: What the Snares Caught |
| 16 | 21/23/2/8 | The Southwood | first Greymaw; wears Rawhide Cap of the Whetstone (uncommon head) |
| 17 | 27/3/9/1 | The Southwood, The Smoulder | first The Reeve's Stag; **The Smoulder**; meets Bet Ashlock; **It Is Breathing**; offered: Three Bowls; first Small Fire |
| 18 | 44/8/5/0 | The Smoulder, The Southwood | **It Is Breathing: It is asleep again. Sixteen days, and nobody has seen a flame. (good)** |
| 19 | 22/0/35/0 | The Southwood, Larkwell | handed in: What the Snares Caught; wears Threadbare Drape of the Kiln (uncommon back); offered: The One That Taught Them; handed in: The One That Taught Them; wears Scrap Legguards of the Threshold (uncommon legs); learns Defensive Stance 1; learns Savage Strike 2 |
| 20 | 22/0/33/0 | Larkwell | handed in: Measured Twice; handed in: Three Bowls; offered: Once Round; offered: A Line in Their Book; meets Posy Larkin; offered: No Fish on Friday |
| 21 | 36/20/2/0 | Larkwell, The Old North Road, The Tithe Post | first Host Levyman; **The Tithe Post**; wears Tin Amulet of the Whetstone (uncommon neck) |
| 22 | 11/31/3/11 | The Tithe Post, The Webwood | wears Tin Brazier Stone (common trinket); first Webwood Spinner; first Host Bowman; **The Webwood**; **level 6**; wears Scrap Pauldrons of the Long Road (uncommon shoulders) |
| 23 | 29/13/10/0 | The Tithe Post, The Old North Road, Northwatch Camp | **Northwatch Camp**; meets Silas Quick; meets Corporal Vane; handed in: Word to Northwatch |
| 24 | 11/30/16/0 | Northwatch Camp, Redsash Hold | offered: Red Sashes; offered: An Evening Service; first Redsash Poacher; meets A Man in a Good Shirt; first Redsash Cutthroat; **Redsash Hold**; wears Scrap Gauntlets of the Anvil (uncommon hands); wears Scrap Warbelt (common waist) |
| 25 | 20/5/23/0 | Redsash Hold, The Barrowfield | first Captain Rusk; **died**; meets Brother Cassian; **The Barrowfield**; first Barrow Skeleton; first Barrow Wight; **The Evening Service**; handed in: An Evening Service; offered: Lie Down Again; offered: The Words |
| 26 | 11/30/2/8 | The Barrowfield | **The Evening Service: They are lying down again, and this time somebody was there. (good)**; meets The Cook; wears Crude Maul of the Whetstone (uncommon twohand); first Sergeant Nobody |
| 27 | 25/23/2/3 | The Barrowfield | first Barrow Guardian; wears Tin Signet (common finger); **An Open Door** |
| 28 | 26/27/0/0 | The Barrowfield | nothing |
| 29 | 36/9/0/0 | The Barrowfield, Redsash Hold | **died** |
| 30 | 22/33/2/0 | The Barrowfield, Redsash Hold | wears Tin Keepsake (common trinket) |
| 31 | 15/21/0/20 | Redsash Hold | nothing |
| 32 | 30/3/15/0 | The Old North Road, Northwatch Camp | nothing |
| 33 | 20/19/9/0 | Redsash Hold, Northwatch Camp | **died** |
| 34 | 24/24/8/0 | Redsash Hold, The Lookout, The Barrowfield | **The Lookout**; **level 7**; handed in: The Words; wears Copper Ring of the Anvil (uncommon finger) |
| 35 | 9/20/19/0 | The Barrowfield | **Lie Down Again: They are coming**; **Supper**; **Lie Down Again: Wave 1 of 3**; **Lie Down Again: Wave 2 of 3** |
| 36 | 9/31/3/0 | The Barrowfield, Redsash Hold | **Lie Down Again: Wave 3 of 3**; wears Scrap Armguards (common wrists); **died**; wears Scrap Sabatons (common feet) |
| 37 | 36/19/0/0 | The Barrowfield, Redsash Hold, Northwatch Camp | nothing |
| 38 | 32/0/26/0 | Northwatch Camp, The Old North Road, Larkwell | handed in: Red Sashes; offered: One Puff for a Man; offered: Somebody Pays Them; meets Dab Fenn |
| 39 | 17/0/36/0 | Larkwell | learns Cleave 2; learns Shield Bash 2; handed in: A Line in Their Book; wears Scrap Cuirass of the Whetstone (uncommon chest); handed in: One Short; offered: Stone Unturned |
| 40 | 46/0/10/0 | Larkwell | meets Magister Quillon; offered: Long, Short, Short, Long |
| 41 | 26/7/24/0 | Stillmere | **Stillmere**; first Stillmere Bogling; meets Old Hesk; first Bogling Tidecaller; handed in: No Fish on Friday; offered: Cut Loose; offered: It Washed Up |
| 42 | 20/12/23/0 | Stillmere, The Far Shore, The Dawnhold Road | meets Something in a Net; meets Moll Harrow; **The Far Shore**; handed in: It Washed Up; offered: What the Lake Dragged In; offered: For the Boats; **The Dawnhold Road** |
| 43 | 38/16/0/0 | Stillmere, The Far Shore, The Dawnhold Road | nothing |
| 44 | 15/28/0/0 | The Far Shore, Stillmere | first Old Mudwallow |
| 45 | 34/6/9/0 | Stillmere | first Long Tom; **For the Ones It Kept**; handed in: For the Boats |
| 46 | 20/0/0/0 | Stillmere | nothing |
| 47 | 21/0/22/0 | Stillmere, The Far Shore | **For the Ones It Kept: Across the water somebody has lit a lamp, and put it out, and lit it again. (good)**; **level 8**; handed in: What the Lake Dragged In |
| 48 | 1/39/2/0 | Stillmere, The Dawnhold Road, The Far Shore | **Cut Loose: They are coming**; **Cut Loose: Wave 1 of 2**; **Cut Loose: Wave 2 of 2**; **died** |
| 49 | 18/24/13/0 | The Far Shore, Stillmere | handed in: Cut Loose; wears Tin Amulet of the Quarry (uncommon neck) |
| 50 | 27/15/15/0 | Stillmere, The Lookout | offered: Drinker of the Lake; handed in: Drinker of the Lake; wears Stubborn Chausses (rare legs) |
| 51 | 14/37/2/2 | The Lookout | wears Scrap Helm of the Whetstone (uncommon head); first Lantern-Sergeant Grole |
| 52 | 6/9/21/13 | The Lookout | meets Nat Pilling; **One Puff for a Man: They are coming**; **One Puff for a Man: Wave 1 of 2** |
| 53 | 26/28/2/0 | The Lookout, Redsash Hold | **One Puff for a Man: Wave 2 of 2**; wears Scrap Warboots of the Whetstone (uncommon feet) |
| 54 | 7/24/21/0 | Redsash Hold, The Barrowfield | meets Wilf Halfpenny; **Somebody Pays Them: They are coming**; **Somebody Pays Them: Wave 1 of 2**; **Somebody Pays Them: Wave 2 of 2** |
| 55 | 28/24/2/0 | The Barrowfield, Redsash Hold | wears Tin Ember Core (common trinket) |
| 56 | 38/0/20/0 | Redsash Hold, Northwatch Camp, The Old North Road | handed in: One Puff for a Man; wears Scrap Shoulderplates of the Whetstone (uncommon shoulders); offered: A Square Fire |
| 57 | 23/0/31/0 | The Old North Road, Larkwell | handed in: Somebody Pays Them; wears Scrap Hauberk of the Anvil (uncommon chest); handed in: Long, Short, Short, Long; offered: Good Eyes; handed in: Good Eyes; wears Notched Slab of Hail (uncommon twohand) |
| 58 | 42/0/16/0 | Larkwell, Candlepit Quarry | learns Shield Slam 2; **Candlepit Quarry**; meets Foreman Dunn; handed in: Stone Unturned |
| 59 | 18/19/12/5 | Candlepit Quarry, Goldmeadow Farms | offered: Candles in the Dark; offered: A Short Fuse |
| 60 | 27/11/0/11 | Goldmeadow Farms, Candlepit Quarry | first Burrowkin Fusetosser; first Tallowick |
| 61 | 14/26/2/0 | Candlepit Quarry | **level 9**; wears Gallowglass Legguards (rare legs) |
| 62 | 14/0/39/0 | Candlepit Quarry | handed in: Candles in the Dark; handed in: A Short Fuse; offered: What They Burn; offered: Lord of Candles; handed in: Lord of Candles; wears Oxblood Claymore (rare twohand) |
| 63 | 24/16/0/18 | Candlepit Quarry, The Webwood | nothing |
| 64 | 18/19/0/19 | The Webwood | meets Warden Elsbeth |
| 65 | 40/1/18/0 | Candlepit Quarry, Goldmeadow Farms | handed in: What They Burn; offered: Lake in the Well |
| 66 | 48/8/0/0 | Goldmeadow Farms | **Out of Sowhollow: The wheat is still standing. (good)** |
| 67 | 27/0/25/0 | Goldmeadow Farms, Larkwell | learns Headlong Rush 1; offered: Moonpetal; offered: The Warden Hasn't Written |
| 68 | 46/11/0/0 | Larkwell, Stillmere | nothing |
| 69 | 45/11/0/0 | Stillmere, The Lookout | nothing |
| 70 | 26/23/2/0 | The Lookout, The Barrowfield | wears Hammerproof Warbelt (rare waist); **The Evening Service: They have gone in to supper. The names can wait until the plates are down. (good)** |
| 71 | 14/18/16/0 | The Barrowfield | **Supper: Forty rows, and it went round. It is very quiet on the Barrowfield. (good)**; handed in: Lie Down Again; wears Ringed Helm of the Whetstone (uncommon head) |
| 72 | 23/28/4/0 | The Barrowfield, Redsash Hold | offered: A Crown in Pieces; wears Tin Band (common finger) |
| 73 | 8/33/2/14 | Redsash Hold | wears Copper Amulet of Hail (uncommon neck); first Nailed Captain |
| 74 | 13/35/0/8 | Redsash Hold, Thornkeep | **Thornkeep** |
