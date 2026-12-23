# The first hour in Briarvale

What somebody new sees, does, gets and reads, minute by minute, and what is wrong with it. This is the thing we improve; every change is measured against it again.

**How it is measured.** `npx tsx tests/bots/valeHour.ts warrior 75` plays the real simulation in real time: walks along the ground, fights with the class's rotation and slow reactions, reads every quest at 270 words a minute, loots, rests, dresses, takes lessons, and does whatever errand is nearest. It always knows the way and never opens a window for fun, so a person needs about **one and a half to two times** as long. (The owner was level 6 after two hours; this player after 46 minutes.) "New" is a place, an enemy, a person, a quest, something to wear, an ability, a level or an event.

## Where we want to be

Goals for the scripted warrior, agreed with the coordinator: level 5 by minute 20, level 8 by 55, reading under 12 %, the first quest against the Host by minute 25, one event at least every ten minutes, at most 3 deaths in 75 minutes (ranger 3, mage 6).

| | target (a person) | target (this player) | before | shorter words, new order, quests pay 2.4 times |
|---|---|---|---|---|
| first reward | 2 min | 1:15 | 1:27 | 1:14 |
| level 2 | 4 min | 2:30 | 3:23 | 2:23 (mage 2:37, ranger 2:14) |
| level 5 | 25 min | 20 min | 30 min (mage 40) | 19 (mage 27, ranger 19) |
| level 8 | 60 to 70 min | 55 min | not in 75 min | 56 (mage and ranger 7 at 58 and 43) |
| longest stretch without news | 3 min | 2 min | 4:20 | under 3 (mage 3:14; ranger 5:11 at the end) |
| something happens that nobody ordered | every 10 min | every 10 min | never | never |
| reading | | under 12 % | 26 % | 24 % |
| deaths | | 3 in 75 min, mage 6 | warrior 9, mage 29 (in 75) | warrior 11, mage 12, ranger 6 (in 60) |
| first quest against the Host | | by 25 min | 65 min | 46 min |

## What is wrong, worst first

1. **Nothing happens by itself.** 75 minutes without one event. Every piece of news is a window or a number.
2. **Half the experience it needs.** Levels 5 to 7 take 15 to 19 minutes each. Quests pay 6,200 points in 75 minutes, bodies 6,600; level 8 needs 16,700.
3. **Minutes 9 to 12 are a reading room.** Nine people in Larkwell have something to say at the same time: 3 of 4 minutes are spent in one window. An offer has 73 words on average, the longest 107.
4. **Beginners die of level 4.** With the bigger places, burrowkin from the quarry stand at the edge of the wheat and round the hives. A mage of level 2 died seven times in minutes 4 to 7; a warrior killed at the farm woke up beside the quarry.
5. **The bog kills on sight.** Pairs of boglings and Old Mudwallow stand where the nets lie; the quarry floor is worse for a mage (13 deaths between minutes 23 and 34).
6. **The first ten minutes are three errands of the same kind:** pick up hens, pick up seed, pick up sacks. The first ability somebody learns comes at minute 10.
7. **The story starts late.** The Host is a man with a table at minute 22 and a patrol in the distance at minute 28; the first quest against it is taken at minute 65, and Northwatch, where the war is, is reached at minute 66.

## Minute by minute, warrior, after the first change of pace (23 December)

Seconds of each minute walking / fighting / reading / resting.

| min | w/f/r/s | where | new |
|---|---|---|---|
| 0 | 5/0/50/0 | Larkwell | meets Reeve Alda Marrin; meets Pip; offered: A New Name in the Ledger; offered: What the Fox Left; meets Sergeant Hobb; meets Borin Ashhand; handed in: A New Name in the Ledger; offered: Ask Somebody Who Knows |
| 1 | 41/0/8/0 | Larkwell, Goldmeadow Farms | offered: Mud and Tusks; meets Greta Ashhand; meets Dame Ysolde Kerr; meets Sister Wren; handed in: Ask Somebody Who Knows; meets Nell Barrowby; first Briar Boar; **Goldmeadow Farms** |
| 2 | 14/2/31/0 | Goldmeadow Farms | meets Marta Brannock; meets Odo Brannock; **level 2**; handed in: Mud and Tusks; offered: Rooting Out Trouble; offered: Next Year's Bread |
| 3 | 12/26/0/0 | Goldmeadow Farms, Candlepit Quarry | first Southwood Wolf; first Burrowkin Digger; first Burrowkin Fusetosser; **Candlepit Quarry**; **died** |
| 4 | 27/4/14/0 | Candlepit Quarry, Fell's Hives, Goldmeadow Farms | meets Ambrose Fell; **Fell's Hives**; handed in: Next Year's Bread; wears Scrap Handguards (common hands) |
| 5 | 22/14/16/0 | Goldmeadow Farms | offered: Sixteen Sacks; **level 3**; handed in: Rooting Out Trouble; wears Scrap Cuirass (common chest) |
| 6 | 13/21/2/0 | Goldmeadow Farms, Sowhollow | **Sowhollow**; wears Scrap Shoulderplates (common shoulders) |
| 7 | 33/9/12/0 | Sowhollow, Goldmeadow Farms | handed in: Sixteen Sacks; wears Scrap Warbelt of the Whetstone (uncommon waist) |
| 8 | 27/0/29/0 | Goldmeadow Farms, Larkwell | meets Tamsin Vale; meets Posy Larkin; learns Shield Bash 1; learns Shield Slam 1; offered: Measured Twice |
| 9 | 15/1/40/0 | Larkwell, The Old North Road | offered: A Man With a Table; offered: Too Quiet; offered: Carts Stop Here; handed in: What the Fox Left; first Road Wolf; **The Old North Road** |
| 10 | 17/27/2/11 | The Old North Road | wears Scrap Armguards of the Whetstone (uncommon wrists); first Host Levyman |
| 11 | 24/15/3/13 | The Old North Road | **level 4**; meets Under-Assessor Pym |
| 12 | 15/0/43/0 | The Old North Road, Larkwell | handed in: A Man With a Table; wears Scrap Armguards of the Quarry (uncommon wrists); handed in: Carts Stop Here; wears Notched Sword of Hail (uncommon mainhand); offered: Word to Northwatch |
| 13 | 27/12/16/0 | Larkwell | offered: Stone Unturned; learns Taunt 1 |
| 14 | 30/20/7/0 | The Southwood | first Old Oak Bear; **The Southwood** |
| 15 | 22/6/25/0 | The Southwood | meets Jory Wick; handed in: Too Quiet; offered: What the Snares Caught |
| 16 | 20/14/6/0 | The Southwood | nothing |
| 17 | 22/0/24/0 | The Southwood | handed in: What the Snares Caught; wears Threadbare Cloak of the Anvil (uncommon back); offered: The One That Taught Them |
| 18 | 19/25/12/0 | The Southwood | first Greymaw; wears Scrap Warboots of the Quarry (uncommon feet) |
| 19 | 26/0/29/0 | The Southwood, Larkwell | **level 5**; handed in: The One That Taught Them; wears Scrap Legguards of the Threshold (uncommon legs); learns Defensive Stance 1; learns Savage Strike 2; handed in: Measured Twice; wears Scrap Helm (common head) |
| 20 | 29/0/28/0 | Larkwell | offered: Once Round; offered: No Fish on Friday; meets Magister Quillon |
| 21 | 39/4/15/0 | Larkwell, Stillmere | **Stillmere**; first Bogling Tidecaller; first Stillmere Bogling; meets Old Hesk; handed in: No Fish on Friday |
| 22 | 4/17/36/0 | Stillmere | offered: What the Lake Dragged In; offered: Cut Loose; offered: It Washed Up; wears Tin Pendant (common neck) |
| 23 | 17/24/9/0 | Stillmere, The Far Shore | first Old Mudwallow; **The Far Shore** |
| 24 | 5/32/11/8 | The Far Shore | nothing |
| 25 | 25/0/19/0 | The Far Shore, Stillmere | handed in: What the Lake Dragged In; wears Scrap Warbelt of the West Wind (uncommon waist); handed in: Cut Loose |
| 26 | 15/16/25/0 | Stillmere, The Far Shore | wears Tin Amulet of the Quarry (uncommon neck); offered: Drinker of the Lake; wears Scrap Legguards of the West Wind (uncommon legs); wears Homespun Hood (common head); meets Moll Harrow |
| 27 | 8/9/35/0 | The Far Shore, Stillmere | **level 6**; handed in: It Washed Up; offered: For the Boats |
| 28 | 22/14/7/0 | Stillmere, The Far Shore | wears Scrap Pauldrons of the Quarry (uncommon shoulders) |
| 29 | 11/32/4/0 | The Far Shore | **died** |
| 30 | 26/12/12/4 | The Far Shore, Stillmere | nothing |
| 31 | 26/6/24/0 | Stillmere, Larkwell | handed in: For the Boats; learns Cleave 2 |
| 32 | 33/9/17/0 | Larkwell, Candlepit Quarry | meets Foreman Dunn; handed in: Stone Unturned |
| 33 | 8/11/37/0 | Candlepit Quarry | offered: Candles in the Dark; offered: A Short Fuse; offered: What They Burn |
| 34 | 8/30/6/14 | Candlepit Quarry | wears Homespun Shawl of the Anvil (uncommon shoulders); **died** |
| 35 | 11/22/3/4 | Candlepit Quarry | nothing |
| 36 | 7/22/2/11 | Candlepit Quarry | first Tallowick; **died** |
| 37 | 20/27/2/0 | Candlepit Quarry | **died** |
| 38 | 11/14/12/0 | Candlepit Quarry | **died**; handed in: Candles in the Dark |
| 39 | 12/15/22/0 | Candlepit Quarry | handed in: A Short Fuse; offered: Lord of Candles |
| 40 | 9/33/3/11 | Candlepit Quarry | nothing |
| 41 | 20/18/11/7 | Candlepit Quarry, The Webwood | **level 7**; handed in: Lord of Candles; wears Scrap Cuirass (common chest); wears Courier's Cape (rare back); **The Webwood**; first Webwood Spinner; meets Warden Elsbeth |
| 42 | 6/35/0/16 | The Webwood | nothing |
| 43 | 21/14/0/20 | The Webwood, Candlepit Quarry | nothing |
| 44 | 22/21/13/0 | Candlepit Quarry, The Tithe Post | handed in: What They Burn; **The Tithe Post**; first Host Bowman |
| 45 | 25/7/17/10 | The Tithe Post, The Old North Road, Northwatch Camp | **Northwatch Camp**; meets Silas Quick; meets Corporal Vane; handed in: Word to Northwatch |
| 46 | 8/26/19/2 | Northwatch Camp, Redsash Hold | offered: Red Sashes; offered: One Puff for a Man; first Redsash Poacher; first Redsash Cutthroat; **Redsash Hold**; wears Scrap Gauntlets of the Long Road (uncommon hands) |
| 47 | 1/46/0/13 | Redsash Hold | nothing |
| 48 | 0/60/0/0 | Redsash Hold | nothing |
| 49 | 18/24/0/0 | Redsash Hold, Northwatch Camp | **died**; **died** |
| 50 | 11/40/0/0 | Northwatch Camp, Redsash Hold, The Lookout, The Barrowfield | **The Lookout**; **died**; first Barrow Skeleton; first Barrow Guardian; meets Brother Cassian; **The Barrowfield**; first Lantern-Sergeant Grole |
| 51 | 7/30/0/14 | The Lookout, The Barrowfield | **died** |
| 52 | 4/32/0/2 | The Lookout, The Barrowfield | **One Puff for a Man: They are coming**; **One Puff for a Man: Wave 1 of 3**; **died** |
| 53 | 9/36/0/14 | The Barrowfield, The Lookout | first Barrow Wight |
| 54 | 9/33/0/14 | The Lookout | nothing |
| 55 | 18/14/12/10 | Stillmere | **level 8**; handed in: Drinker of the Lake |
| 56 | 28/2/25/0 | Stillmere, Larkwell | learns Shield Bash 2; learns Shield Slam 2; offered: Moonpetal |
| 57 | 9/0/47/0 | Larkwell | offered: The Warden Hasn't Written; offered: The Dawnhold Road; offered: Long, Short, Short, Long |
| 58 | 44/1/13/0 | Larkwell, Goldmeadow Farms, Cobb's Orchard | **Cobb's Orchard**; meets Dilys Cobb; offered: No Bees for Harold |
| 59 | 41/0/16/0 | Goldmeadow Farms, Fell's Hives, Candlepit Quarry | offered: Lake in the Well |
