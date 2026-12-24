# The first hour in Briarvale

What somebody new sees, does, gets and reads, minute by minute, and what is wrong with it. This is the thing we improve; every change is measured against it again.

**How it is measured.** `npx tsx tests/bots/valeHour.ts warrior 75` plays the real simulation in real time: walks along the ground, fights with the class's rotation and slow reactions, reads every quest at 270 words a minute, loots, rests, dresses, takes lessons, and does whatever errand is nearest. It always knows the way and never opens a window for fun, so a person needs about **one and a half to two times** as long. (The owner was level 6 after two hours; this player after 46 minutes.) "New" is a place, an enemy, a person, a quest, something to wear, an ability, a level or an event.

## Where we want to be

Goals for the scripted warrior, agreed with the coordinator: level 5 by minute 20, level 8 by 55, reading under 12 %, the first quest against the Host by minute 25, one event at least every ten minutes, at most 3 deaths in 75 minutes (ranger 3, mage 6).

| | target (a person) | target (this player) | before | now: warrior, mage, ranger |
|---|---|---|---|---|
| first reward | 2 min | 1:15 | 1:27 | 0:31 |
| first new ability, and somebody to try it on | 5 min | 2 min | 7 to 8 min | 0:55, 0:56, 0:56 |
| level 2, and the first good weapon | 4 min | 2:30 | 3:23 | 1:20, 1:19, 1:18 |
| level 5 | 25 min | 20 min | 30 min (mage 40) | 16:42, 17:32, 17:02 |
| level 8 | 60 to 70 min | 55 min | not in 75 min | 49:50, 56:31, 67:26 |
| longest stretch without news, first 45 min | 3 min | 2 min | 4:20 | under 3, 3:05, under 3 |
| something happens that nobody ordered | every 10 min | every 10 min | never | at about 5 to 7, 10 to 13, 32 and 40 to 53 min; **nothing between 14 and 31** |
| reading | | under 12 % | 26 % | 14 %, 15 %, 13 % |
| deaths | | 3, 6, 3 in 75 min | 9, 29, not measured | 4, **10**, 2 in 75 min |
| first quest against the Host | | by 25 min | 65 min | taken at 11 to 13 min |

**Two measurements stand side by side in the last column.** Level 5, level 8, reading and deaths are from 24 December, 75 minutes, before three quests were rebuilt (see "Measured last"). The other rows are older, from 23 December, 80 minutes, before the last changes of round three, and have not been repeated. Always one run per class with one seed; another seed moves the deaths by some, and the levels by a minute or two.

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

**Seen in the real client:** the first three, the goose, One Short, and the evening service up to the first names. **Only tested, never looked at in full:** the climb, off duty, the supper once they come in, the ram and the flock (both only through the arrival screen).

## Measured last, and what is wrong

One run each of 75 minutes on `big` 1bf35ecb, 24 December, with life's towns. **This is before the three quests below were rebuilt.** Mage and ranger are distorted from minute 33 on: the player shot at the wall of a walk-in crypt for 18 and 6 minutes.

| | level 5 | level 8 | deaths | reading |
|---|---|---|---|---|
| warrior | 16:42 | 49:50 | 4 | 14 % |
| mage | 17:32 | 56:31 | 10 | 15 % |
| ranger | 17:02 | 67:26 | 2 | 13 % |

1. **Dull:** minutes 55 to 59 on the Far Shore, 60 to 64 at the Lookout, 42 to 46 at Thornkeep and on the way home. No event at all between 26 and 52.
2. **Longest walk with nothing happening:** 201 seconds from minute 55, "Cut Loose". All six nets can be reached and lie within 100 m, so it is not the shore; the cause is not found yet.
3. **Reading** is above the 12 % we want, in every class.
4. **Mage:** 10 deaths instead of 6.

### Three quests that were the weakest, and what they are now

| quest | was | is |
|---|---|---|
| Carts Stop Here | eight wolves | four wolves, who keep away from one wagon: a dog lies there beside her carter. One lays stones over him, and then takes her along to Larkwell, or leaves her to her road |
| Red Sashes | ten bandits, where most people die | four, and a man who does not fight. Either one borrows Vane's shirt and shows it to four who are nearly beaten, and they walk home to Northwatch; or one finishes it with the sword |
| Lie Down Again | ten dead, and then the graves in the same place | five, and the cook who wakes them. Either one tells him that he can stop, or one calls them all in to supper |

**No valid table of these three exists yet.** Two attempts failed through faults of the scripted player: it gave up laying the stones, and it went round without letting time pass once it was dead. Both are repaired. Whether the hour is better now has to be shown by the next table.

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

## Minute by minute, warrior, 23 December, before the last changes of round three

Seconds of each minute walking / fighting / reading / resting.

| min | w/f/r/s | where | new |
|---|---|---|---|
| 0 | 10/0/43/0 | Larkwell | first Straw Man; meets Reeve Alda Marrin; meets Pip; offered: A New Name in the Ledger; offered: What the Fox Left; meets Sergeant Hobb; meets Borin Ashhand; handed in: A New Name in the Ledger; offered: Ask Somebody Who Knows; offered: Mud and Tusks; meets Greta Ashhand; meets Dame Ysolde Kerr; meets Sister Wren; learns Shield Bash 1; handed in: Ask Somebody Who Knows |
| 1 | 32/5/18/0 | Larkwell, Goldmeadow Farms | offered: He Does Not Hit Back; **level 2**; handed in: He Does Not Hit Back; wears Crude Warhammer of the Kiln (uncommon twohand); meets Nell Barrowby; first Briar Boar; **Goldmeadow Farms**; meets Odo Brannock |
| 2 | 19/0/17/0 | Goldmeadow Farms, Fell's Hives | handed in: Mud and Tusks; offered: Rooting Out Trouble; meets Marta Brannock; offered: Next Year's Bread; **Fell's Hives** |
| 3 | 34/3/0/0 | Fell's Hives, Goldmeadow Farms, Candlepit Quarry | first Southwood Wolf; **Candlepit Quarry** |
| 4 | 19/21/15/0 | Goldmeadow Farms | handed in: Next Year's Bread; wears Scrap Handguards (common hands); offered: Sixteen Sacks; **level 3**; first Pudding |
| 5 | 40/1/13/0 | Goldmeadow Farms, Larkwell | handed in: What the Fox Left; meets Posy Larkin; learns Shield Slam 1 |
| 6 | 38/9/8/0 | Goldmeadow Farms, Sowhollow | **Out of Sowhollow**; handed in: Rooting Out Trouble; wears Scrap Cuirass (common chest); first Agnes; **Sowhollow** |
| 7 | 0/0/0/0 | Goldmeadow Farms | nothing |
| 8 | 4/0/0/0 | Goldmeadow Farms | **Out of Sowhollow: Half the wheat is flat. The other half is not. (bad)** |
| 9 | 22/17/0/0 | Goldmeadow Farms, Sowhollow | nothing |
| 10 | 40/0/16/0 | Sowhollow, Goldmeadow Farms, Cobb's Orchard | handed in: Sixteen Sacks; wears Scrap Warbelt of the Whetstone (uncommon waist); **Cobb's Orchard**; **level 4**; meets Dilys Cobb; offered: No Bees for Harold |
| 11 | 35/0/22/0 | Cobb's Orchard, Larkwell | learns Taunt 1; offered: Measured Twice |
| 12 | 20/23/6/6 | Larkwell, The Old North Road | offered: A Man With a Table; offered: Carts Stop Here; first Road Wolf; **The Old North Road**; first The Magistrate |
| 13 | 22/21/0/5 | The Old North Road | **The Count**; meets Under-Assessor Pym |
| 14 | 25/0/14/0 | The Old North Road, Larkwell | first Host Levyman; **The Count: You are down as number five. A day's pay, less deductions. (good)**; handed in: A Man With a Table; wears Scrap Armguards of the Whetstone (uncommon wrists) |
| 15 | 25/2/31/0 | Larkwell, The Southwood | handed in: Carts Stop Here; offered: One Short; offered: Too Quiet; offered: Word to Northwatch; **The Southwood**; meets Jory Wick; handed in: Too Quiet |
| 16 | 13/25/5/12 | The Southwood | offered: What the Snares Caught; first Old Oak Bear |
| 17 | 20/23/0/0 | The Southwood | first The Reeve's Stag; first Greymaw; **level 5** |
| 18 | 24/15/2/0 | The Southwood | wears Scrap Chausses of the Long Road (uncommon legs) |
| 19 | 26/3/28/0 | The Southwood, Larkwell | handed in: What the Snares Caught; wears Threadbare Cloak of the Anvil (uncommon back); offered: The One That Taught Them; learns Defensive Stance 1; learns Savage Strike 2 |
| 20 | 30/0/25/0 | Larkwell | handed in: Measured Twice; wears Scrap Helm (common head); offered: Once Round; offered: No Fish on Friday; meets Magister Quillon |
| 21 | 54/4/0/0 | Larkwell, Goldmeadow Farms, Cobb's Orchard, Sowhollow | nothing |
| 22 | 40/13/1/0 | Sowhollow, Goldmeadow Farms, Fell's Hives | **Out of Sowhollow: Half the wheat is flat. The other half is not. (bad)**; meets Ambrose Fell |
| 23 | 51/2/5/0 | Fell's Hives, Goldmeadow Farms, Cobb's Orchard, The Southwood | handed in: No Bees for Harold; first Harold |
| 24 | 16/30/1/11 | The Southwood | wears Scrap Pauldrons (common shoulders) |
| 25 | 32/9/12/0 | The Southwood, The Smoulder | wears Greymaw's Pelt (rare back); wears Tin Band of the Anvil (uncommon finger); handed in: The One That Taught Them; wears Scrap Legguards of the Threshold (uncommon legs); **The Smoulder**; meets Bet Ashlock |
| 26 | 18/26/11/0 | The Smoulder, The Dawnhold Road, Stillmere | offered: Three Bowls; first Stillmere Bogling; **The Dawnhold Road**; first Bogling Tidecaller; **Stillmere**; wears Tin Pendant of the Anvil (uncommon neck) |
| 27 | 14/31/1/10 | Stillmere | wears Tin Charm of the Cairn (uncommon trinket); **level 6** |
| 28 | 18/7/30/0 | Stillmere, The Far Shore | wears Rawhide Gloves (common hands); meets Old Hesk; handed in: No Fish on Friday; offered: Cut Loose; offered: It Washed Up; meets Moll Harrow; **The Far Shore** |
| 29 | 22/13/20/0 | The Far Shore, Stillmere, The Dawnhold Road | handed in: It Washed Up; offered: What the Lake Dragged In; offered: For the Boats; wears Tin Charm of the Cairn (uncommon trinket) |
| 30 | 33/19/3/0 | The Dawnhold Road, The Far Shore, Stillmere | meets Carter Bram; wears Scrap Girdle (common waist); wears Tin Band (common finger) |
| 31 | 18/4/7/0 | Stillmere, The Far Shore | handed in: What the Lake Dragged In |
| 32 | 20/16/3/0 | Stillmere | **For the Ones It Kept**; wears Scrap Helm of the Whetstone (uncommon head); wears Homespun Shoes of the Bell Rope (uncommon feet) |
| 33 | 28/0/0/0 | Stillmere, The Far Shore | **For the Ones It Kept: Across the water somebody has lit a lamp, and put it out, and lit it again. (good)** |
| 34 | 13/18/23/0 | Stillmere | handed in: Cut Loose; wears Tin Amulet of the Quarry (uncommon neck); handed in: For the Boats; offered: Drinker of the Lake; wears Coalwalker's Armguards (rare wrists); first Long Tom |
| 35 | 13/40/2/0 | Stillmere | first Old Mudwallow; wears Gravedigger's Pauldrons (rare shoulders) |
| 36 | 38/0/19/0 | Stillmere, Larkwell | **level 7**; handed in: Drinker of the Lake; learns Cleave 2; learns Shield Bash 2 |
| 37 | 35/0/23/0 | Larkwell, The Old North Road | handed in: Once Round; wears Scrap Warboots of the Anvil (uncommon feet); handed in: Three Bowls; offered: A Line in Their Book |
| 38 | 5/22/22/0 | The Old North Road, The Tithe Post, Northwatch Camp | **The Tithe Post**; first Host Bowman; **died**; meets Corporal Vane; meets Silas Quick; **Northwatch Camp**; handed in: Word to Northwatch; offered: Red Sashes; offered: An Evening Service |
| 39 | 15/28/0/13 | Northwatch Camp, Redsash Hold | first Redsash Poacher; first Redsash Cutthroat; **Redsash Hold**; **died** |
| 40 | 18/8/23/0 | Redsash Hold, The Barrowfield | first Barrow Skeleton; first Barrow Wight; meets Brother Cassian; **The Barrowfield**; **The Evening Service**; handed in: An Evening Service; offered: Lie Down Again; offered: The Words |
| 41 | 11/38/0/0 | The Barrowfield | **The Evening Service: They are lying down again, and this time somebody was there. (good)**; first Barrow Guardian |
| 42 | 14/35/0/0 | The Barrowfield | **died** |
| 43 | 6/30/2/18 | The Barrowfield | wears Woollen Cape of the Long Road (uncommon back) |
| 44 | 25/18/0/3 | The Barrowfield | nothing |
| 45 | 13/26/2/12 | The Barrowfield, The Lookout | first Lantern-Sergeant Grole; **The Lookout**; wears Notched Slab of the Kiln (uncommon twohand) |
| 46 | 17/19/0/10 | The Barrowfield | nothing |
| 47 | 19/19/0/13 | The Barrowfield, The Lookout | nothing |
| 48 | 27/14/8/0 | The Lookout, The Barrowfield | nothing |
| 49 | 11/20/23/2 | The Barrowfield, Redsash Hold | **level 8**; handed in: Lie Down Again; wears Ringed Helm of the Whetstone (uncommon head); handed in: The Words; wears Copper Ring of the Anvil (uncommon finger); offered: A Crown in Pieces |
| 50 | 3/26/0/24 | Redsash Hold | first Captain Rusk; **died** |
| 51 | 22/32/0/0 | The Barrowfield, Redsash Hold, The Lookout | nothing |
| 52 | 12/9/27/0 | Redsash Hold, Northwatch Camp | **died**; handed in: Red Sashes; wears Scrap Sabatons (common feet); offered: One Puff for a Man; offered: Somebody Pays Them |
| 53 | 16/27/2/0 | Redsash Hold, The Lookout, The Barrowfield | wears Scrap Cuirass of the Cairn (uncommon chest); **died** |
| 54 | 25/18/2/0 | The Barrowfield | **The Evening Service: They are lying down again, and this time somebody was there. (good)**; wears Scrap Chausses of the Anvil (uncommon legs) |
| 55 | 8/25/1/21 | The Barrowfield, Redsash Hold | wears Scrap Cuirass of Hail (uncommon chest) |
| 56 | 15/33/0/5 | Redsash Hold, The Lookout | **died** |
| 57 | 8/44/0/0 | The Lookout, The Barrowfield | nothing |
| 58 | 11/33/0/0 | The Lookout, The Barrowfield, Redsash Hold | **died**; **died** |
| 59 | 42/14/0/0 | Redsash Hold, The Barrowfield, Northwatch Camp, The Old North Road | nothing |
| 60 | 26/0/30/0 | The Old North Road, Larkwell | handed in: One Short; handed in: Somebody Pays Them; wears Scrap Cuirass of the Kiln (uncommon chest); offered: Stone Unturned; learns Shield Slam 2 |
| 61 | 36/0/21/0 | Larkwell, Candlepit Quarry | offered: Long, Short, Short, Long; first Burrowkin Digger; meets Foreman Dunn; handed in: Stone Unturned |
| 62 | 21/19/11/2 | Candlepit Quarry | offered: Candles in the Dark; offered: A Short Fuse; first Burrowkin Fusetosser; first Tallowick |
| 63 | 13/14/0/14 | Candlepit Quarry | nothing |
| 64 | 4/22/17/0 | Candlepit Quarry | **died**; handed in: Candles in the Dark; wears Scrap Warboots of the Quarry (uncommon feet) |
| 65 | 23/4/16/0 | Candlepit Quarry | offered: What They Burn; handed in: A Short Fuse; offered: Lord of Candles |
| 66 | 25/19/11/0 | Candlepit Quarry | **level 9**; wears Oxblood Hauberk (rare chest); handed in: Lord of Candles; wears Oxblood Claymore (rare twohand); first Webwood Spinner |
| 67 | 12/28/0/17 | The Webwood | **The Webwood** |
| 68 | 3/18/2/35 | The Webwood | wears Stonebreaker's Legguards (rare legs); first The Silkmother |
| 69 | 18/23/0/15 | The Webwood, The Tithe Post | nothing |
| 70 | 14/32/0/0 | The Tithe Post | nothing |
| 71 | 35/2/18/0 | Candlepit Quarry, Larkwell | handed in: What They Burn |
| 72 | 17/0/36/0 | Larkwell | handed in: Long, Short, Short, Long; handed in: A Line in Their Book; offered: The Warden Hasn't Written; offered: Moonpetal; learns Headlong Rush 1 |
| 73 | 41/2/16/0 | Larkwell, Candlepit Quarry, The Webwood | meets Tamsin Vale; meets Warden Elsbeth; handed in: The Warden Hasn't Written; offered: Eight Legs Too Many |
| 74 | 11/24/6/13 | The Webwood | offered: Before They Hatch |
| 75 | 17/13/0/18 | The Webwood | first Widow Lace |
| 76 | 15/31/2/0 | The Webwood, The Tithe Post | wears Lace Cuffs (rare wrists) |
| 77 | 31/4/0/0 | The Tithe Post, The Webwood | nothing |
| 78 | 24/17/10/5 | The Webwood | handed in: Eight Legs Too Many; wears Scrap Handguards of the Anvil (uncommon hands) |
| 79 | 13/14/0/12 | The Webwood, Highfold | **Highfold** |
