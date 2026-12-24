# The first hour in Briarvale

What somebody new sees, does, gets and reads, minute by minute, and what is wrong with it. This is the thing we improve; every change is measured against it again.

**How it is measured.** `npx tsx tests/bots/valeHour.ts warrior 75` plays the real simulation in real time: walks along the ground, fights with the class's rotation and slow reactions, reads every quest at 270 words a minute, loots, rests, dresses, takes lessons, and does whatever errand is nearest. It always knows the way and never opens a window for fun, so a person needs about **one and a half to two times** as long. (The owner was level 6 after two hours; this player after 46 minutes.) "New" is a place, an enemy, a person, a quest, something to wear, an ability, a level or an event.

## Where we want to be

Goals for the scripted warrior, agreed with the coordinator: level 5 by minute 20, level 8 by 55, reading under 12 %, the first quest against the Host by minute 25, one event at least every ten minutes, at most 3 deaths in 75 minutes (ranger 3, mage 6).

| | target (a person) | target (this player) | before | now: warrior, mage, ranger |
|---|---|---|---|---|
| first reward | 2 min | 1:15 | 1:27 | 0:57 |
| level 2 | 4 min | 2:30 | 3:23 | 1:35, 1:29, 1:31 |
| level 5 | 25 min | 20 min | 30 min (mage 40) | 16:45, 16:14, 16:04 |
| level 8 | 60 to 70 min | 55 min | not in 75 min | 51:35, 54:12, 54:16 |
| longest stretch without news, first 45 min | 3 min | 2 min | 4:20 | under 3, 3:30, 3:10 |
| something happens that nobody ordered | every 10 min | every 10 min | never | at about 6, 10 and 22 to 37 min |
| reading | | under 12 % | 26 % | 15 %, 17 %, 15 % |
| deaths in 75 min | | 3, 6, 3 | 9, 29, not measured | **13**, 5, 4 |
| first quest against the Host | | by 25 min | 65 min | taken at 11:30, 13:06, 12:22 |

One run each, with one seed; another seed moves the deaths by some, and the levels by a minute or two.

## Events

They come by themselves, the first time for whom they are meant, afterwards every eleven to thirteen minutes for whoever is there. `/event stampede`, `/event count`, `/event lanterns` start one now and take one there.

| | where | begins | announced by | what one does | what one gets |
|---|---|---|---|---|---|
| Out of Sowhollow | Goldmeadow | when the boars are handed in | the ground shakes, Odo | one blow turns a boar round; then Agnes | experience, coin, stew |
| The Count | Pym's table | when one comes to ask what Larkwell owes | a drum on the western road | stand in the fifth place of the row and be number five | experience, a day's pay |
| For the Ones It Kept | Stillmere | after the first work for Hesk | a bell, Hesk | wade in and send the lanterns on that the reeds have caught | experience, trout |

## What is wrong now, worst first

1. **A warrior dies 13 times**, eleven of them from minute 30 on, six round Redsash Hold, the Lookout and the Barrowfield: two or three of level 6 come at once, and one is sent there at level 6 or 7.
2. **Reading is still 15 to 17 %.** Offers are down to 29 words in the window, the rest is called after one. What is left is mostly the number of quests: 35 in 75 minutes.
3. **No event of its own between minutes 40 and 75**, only the first three again. The night at the barrows, the climb to Thornkeep and the hall are missing.
4. **The first five minutes are errands:** pick up hens, pick up seed. The first new ability comes at minute 7 to 8.
5. **Around minute 20** the mage has three and a half minutes with nothing new, while hunting Greymaw.

Settled since the first table: nothing happened by itself; half the experience it needed; nine people talking at once in Larkwell; enemies of level 4 on the farm (life); waking up among enemies one cannot fight.

## Minute by minute, mage, 23 December, 19:05

Seconds of each minute walking / fighting / reading / resting.

| min | w/f/r/s | where | new |
|---|---|---|---|
| 0 | 11/0/40/0 | Larkwell | meets Reeve Alda Marrin; meets Pip; offered: A New Name in the Ledger; offered: What the Fox Left; meets Sergeant Hobb; meets Borin Ashhand; handed in: A New Name in the Ledger; offered: Ask Somebody Who Knows; offered: Mud and Tusks; meets Nell Barrowby; meets Magister Quillon; handed in: Ask Somebody Who Knows |
| 1 | 32/0/21/0 | Larkwell, Goldmeadow Farms | first Briar Boar; **Goldmeadow Farms**; meets Odo Brannock; **level 2**; handed in: Mud and Tusks; offered: Rooting Out Trouble; meets Marta Brannock; offered: Next Year's Bread |
| 2 | 28/9/0/0 | Goldmeadow Farms | first Southwood Wolf |
| 3 | 26/11/5/0 | Goldmeadow Farms | nothing |
| 4 | 14/22/12/0 | Goldmeadow Farms | handed in: Next Year's Bread; wears Homespun Handwraps (common hands); offered: Sixteen Sacks; wears Clouded Globe of the Kiln (uncommon offhand) |
| 5 | 16/23/0/0 | Goldmeadow Farms, Sowhollow | **Sowhollow** |
| 6 | 19/8/16/0 | Goldmeadow Farms | **level 3**; handed in: Sixteen Sacks; wears Homespun Sash of Hail (uncommon waist); **Out of Sowhollow**; handed in: Rooting Out Trouble; wears Homespun Vestment (common chest); first Agnes |
| 7 | 38/20/0/0 | Goldmeadow Farms, Sowhollow | **Out of Sowhollow: Half the wheat is flat. The other half is not. (bad)** |
| 8 | 18/0/37/0 | Larkwell | learns Arcane Blast 1; learns Frost Nova 1; handed in: What the Fox Left; offered: A Man With a Table; offered: Too Quiet; offered: Carts Stop Here |
| 9 | 26/19/10/0 | Larkwell, The Old North Road | meets Greta Ashhand; offered: Measured Twice; first Road Wolf; **The Old North Road**; wears Tin Brazier Stone of the Bell Rope (uncommon trinket); **level 4** |
| 10 | 9/31/0/17 | The Old North Road | first Host Levyman; first Host Bowman |
| 11 | 15/3/1/6 | The Old North Road | **The Count**; meets Under-Assessor Pym |
| 12 | 23/4/16/0 | The Old North Road, Larkwell | **The Count: You are down as number five. A day's pay, less deductions. (good)**; handed in: A Man With a Table; wears Homespun Cuffs of the Quarry (uncommon wrists); handed in: Carts Stop Here; wears Notched Athame of the West Wind (uncommon mainhand) |
| 13 | 25/0/29/0 | Larkwell | offered: One Short; offered: Word to Northwatch; offered: Stone Unturned; meets Posy Larkin; learns Hush 1; meets Sister Wren; meets Dame Ysolde Kerr |
| 14 | 23/17/16/0 | The Southwood | **The Southwood**; meets Jory Wick; first Old Oak Bear; handed in: Too Quiet; offered: What the Snares Caught; wears Homespun Hood of the Bell Rope (uncommon head) |
| 15 | 20/33/2/2 | The Southwood | wears Threadbare Drape of the Whetstone (uncommon back) |
| 16 | 13/21/9/12 | The Southwood, The Smoulder | **The Smoulder**; **level 5**; wears Homespun Leggings (common legs); meets Bet Ashlock |
| 17 | 18/28/5/0 | The Smoulder, The Southwood | offered: Three Bowls; wears Tin Talisman of the Vigil (uncommon trinket); first The Reeve's Stag |
| 18 | 19/22/2/0 | The Southwood | wears The Eleventh Arrow (rare trinket); wears Homespun Shoes of the Quarry (uncommon feet); first Greymaw |
| 19 | 26/20/1/0 | The Southwood | nothing |
| 20 | 43/0/16/0 | The Southwood | wears Tin Signet (common finger); handed in: What the Snares Caught; wears Threadbare Cloak of the Long Road (uncommon back); offered: The One That Taught Them |
| 21 | 60/0/0/0 | The Southwood | nothing |
| 22 | 55/5/0/0 | The Southwood | nothing |
| 23 | 16/17/9/11 | The Southwood | handed in: The One That Taught Them; wears Homespun Trousers of the Quarry (uncommon legs) |
| 24 | 29/0/29/0 | The Southwood, Larkwell | learns Meteor 1; learns Firebolt 2; handed in: Three Bowls; offered: Once Round |
| 25 | 35/0/20/0 | Larkwell | offered: A Line in Their Book; handed in: Measured Twice; offered: No Fish on Friday; first Pudding |
| 26 | 40/3/14/0 | Larkwell, Stillmere | first Bogling Tidecaller; first Stillmere Bogling; **Stillmere**; meets Old Hesk; handed in: No Fish on Friday |
| 27 | 6/24/19/7 | Stillmere | offered: What the Lake Dragged In; offered: Cut Loose; offered: It Washed Up |
| 28 | 17/24/9/0 | The Southwood, The Smoulder, The Dawnhold Road, The Far Shore | **died**; **The Dawnhold Road**; meets Moll Harrow; **The Far Shore**; **level 6**; handed in: It Washed Up |
| 29 | 17/20/11/0 | The Far Shore | offered: For the Boats; wears Homespun Shawl (common shoulders) |
| 30 | 25/19/4/0 | The Far Shore, Stillmere | wears Homespun Gown of the Quarry (uncommon chest) |
| 31 | 16/11/20/0 | Stillmere | **For the Ones It Kept**; handed in: What the Lake Dragged In; wears Homespun Sash of Hail (uncommon waist); handed in: For the Boats |
| 32 | 24/7/3/0 | Stillmere | nothing |
| 33 | 21/11/3/0 | Stillmere, The Far Shore | **For the Ones It Kept: Across the water somebody has lit a lamp, and put it out, and lit it again. (good)** |
| 34 | 29/11/6/0 | The Far Shore, Stillmere | nothing |
| 35 | 17/20/20/0 | Stillmere | handed in: Cut Loose; wears Tin Pendant of the West Wind (uncommon neck); offered: Drinker of the Lake; wears Clouded Globe (common offhand); first Long Tom |
| 36 | 12/33/0/12 | Stillmere | first Old Mudwallow |
| 37 | 21/8/13/12 | Stillmere | handed in: Drinker of the Lake; wears Crooked Crook of the Kiln (uncommon twohand); **level 7** |
| 38 | 36/17/3/0 | Stillmere, Northwatch Camp | **Northwatch Camp**; meets Corporal Vane; meets Silas Quick |
| 39 | 8/29/19/0 | Northwatch Camp | handed in: Word to Northwatch; offered: Red Sashes; offered: One Puff for a Man; first Redsash Cutthroat; first Nailed Captain; first Barrow Skeleton |
| 40 | 6/18/2/33 | Redsash Hold | **Redsash Hold**; wears Tin Talisman (common trinket); first Redsash Poacher |
| 41 | 16/32/0/2 | Redsash Hold, Northwatch Camp | **died** |
| 42 | 12/11/12/23 | Redsash Hold, Northwatch Camp | handed in: Red Sashes |
| 43 | 13/17/20/7 | Northwatch Camp, Redsash Hold | offered: Return to Sender; offered: Somebody Pays Them; offered: An Evening Service |
| 44 | 20/22/0/1 | Redsash Hold, Northwatch Camp | first Captain Rusk; **died**; **died** |
| 45 | 14/26/6/9 | Northwatch Camp, The Old North Road, The Tithe Post | **The Tithe Post**; wears Homespun Handwraps (common hands) |
| 46 | 17/31/3/5 | The Tithe Post, The Old North Road | **The Count: They will be at it until dark. (bad)**; first The Magistrate |
| 47 | 36/17/2/4 | The Old North Road, The Tithe Post | nothing |
| 48 | 20/16/6/0 | The Tithe Post, The Webwood, Candlepit Quarry | **died**; **The Webwood**; first Webwood Spinner; meets Warden Elsbeth; first Burrowkin Digger; wears Tin Band (common finger); **Candlepit Quarry** |
| 49 | 12/9/36/0 | Candlepit Quarry | meets Foreman Dunn; handed in: Stone Unturned; offered: Candles in the Dark; offered: A Short Fuse; offered: What They Burn; first Burrowkin Fusetosser |
| 50 | 13/30/4/10 | Candlepit Quarry | nothing |
| 51 | 13/15/3/3 | Candlepit Quarry | first Tallowick |
| 52 | 11/7/27/0 | Candlepit Quarry | handed in: Candles in the Dark; handed in: A Short Fuse; wears Homespun Cuffs of the Kiln (uncommon wrists) |
| 53 | 15/29/7/3 | Candlepit Quarry | offered: Lord of Candles; wears Wickstaff (rare twohand); wears Furnaceman's Drape (rare back) |
| 54 | 30/10/16/0 | Candlepit Quarry, The Webwood | **level 8**; handed in: Lord of Candles |
| 55 | 18/23/6/8 | The Webwood | wears Tin Signet (common finger) |
| 56 | 43/1/13/0 | Candlepit Quarry, Larkwell | handed in: What They Burn; wears Tin Choker of the Whetstone (uncommon neck) |
| 57 | 3/0/55/0 | Larkwell | offered: Long, Short, Short, Long; learns Arcane Blast 2; learns Rime Lance 1; learns Frost Nova 2; learns Hush 2; handed in: A Line in Their Book; wears Homespun Gown of the Quarry (uncommon chest); offered: The Warden Hasn't Written |
| 58 | 31/2/21/0 | Larkwell, Candlepit Quarry | offered: The Dawnhold Road; offered: Moonpetal; handed in: One Short; wears Homespun Shawl of the West Wind (uncommon shoulders); meets Tamsin Vale |
| 59 | 24/6/27/0 | Candlepit Quarry, The Webwood | handed in: The Warden Hasn't Written; offered: Eight Legs Too Many; offered: Before They Hatch |
| 60 | 13/28/9/5 | The Webwood | wears Homespun Cowl (common head) |
| 61 | 16/18/6/8 | The Webwood | nothing |
| 62 | 18/13/4/12 | The Webwood | nothing |
| 63 | 29/5/10/0 | The Webwood | nothing |
| 64 | 31/7/10/0 | The Webwood, Highfold | handed in: Eight Legs Too Many; wears Homespun Gloves of the West Wind (uncommon hands); **Highfold** |
| 65 | 24/17/0/0 | Highfold | nothing |
| 66 | 6/11/2/27 | Highfold | wears Homespun Sash (common waist) |
| 67 | 21/27/2/10 | Highfold, The Webwood | first The Silkmother; first Spiderling; wears Homespun Robe of the Quarry (uncommon chest) |
| 68 | 28/15/13/0 | The Webwood | handed in: Before They Hatch; offered: Heart of the Webwood |
| 69 | 55/4/0/0 | The Webwood | nothing |
| 70 | 60/0/0/0 | The Webwood | nothing |
| 71 | 60/0/0/0 | The Webwood | nothing |
| 72 | 60/0/0/0 | The Webwood | nothing |
| 73 | 15/31/2/9 | The Webwood | wears Broodsilk Slippers (rare feet) |
| 74 | 35/4/8/9 | The Webwood, Candlepit Quarry | **level 9**; handed in: Heart of the Webwood; wears Brandished Lodestone (rare trinket) |
