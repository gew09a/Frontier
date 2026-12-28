# The Elderwood, 14 to 20

## In ten lines

1. The Elderwood tells one story now, from the first person at the hedge to the last lamp in the north. Its landlords, knee high and made of twigs, have hung a bent birch twig on every door: out by first frost. One carries the twig round and asks everybody whether they ever asked before they took.
2. There are eleven doors, and each says which it is: "Did anybody ask? Door 3 of 11". Each lies further along than the last, and between two of them there is work on the way.
3. From 14 to 20 it takes an hour and fifty minutes, 14 to 23 minutes a level. It was three hours, and 46 minutes for the longest level.
4. Whoever comes later than 14 begins at the door for his level. Nobody is sent below himself.
5. What lies beside the way waits until one has passed it, so the log is never full and the arrow never goes back.
6. Something nobody ordered happens about twenty times on the way; it was ten. Boughs creep back to lie in the road, barrels roll down to the river, the spiders make their evening round. And whoever has been alone for five and a half minutes is looked for by somebody.
7. All nineteen places have a middle now, with something to look at and something to do. Thirteen had none.
8. One falls once to five times in two hours and twenty minutes. The one who falls is mostly the mage, at the kilns: on the stool, and before Tobit Crane.
9. The way leads past the door of Silkfall at 18 and ends an hour's work from the Hollow Heart, with something there is only one of. Its last words name Skerrow and Dawnreach, and why one should go there.
10. Not done yet: the new land. Six places are weaker than 8 (docs/VALE_POLISH.md, at the end), and it is not worth mending them before the ground under them has moved.

## The way: did anybody ask?

The landlords, who are knee high and made of twigs, have hung a birch twig on every door, bent double. It is notice: out by first frost. Whoever knocks at his first tree has one in his hood as well, and did not know that they did strangers.

A notice can be answered. One carries the twig from door to door, and whoever has had nothing from the wood without asking ties a knot in it, with what he has in his hands all day: linen, sooty string, bark, the stalk of a leaf, wool, a root, an apron string, calfskin, a bandage, red tape, silk. Everybody is quite sure that it was the next one along. Thirteen people live off this wood, and one of them can't tie hers.

Over each of these quests stands "Did anybody ask? Door 3 of 11" (`regions/elderwood/tales/twig.ts`). They go round in three loops, and home to Rootholm after each.

| door | from, to | level | what there is to do on the way | who lives there |
|---|---|---|---|---|
| 1 | **Bettany** at the hedge, and back | 14 | knock at a tree; The One With the Nail In, It Has Fooled Two Magistrates, Like a Man Going to Bed (Old Stagger) | wolves, boars, windfalls 14; Old Stagger 15 |
| 2 | Agnes to **Nolly**, Five Nights | 14 | The Stool With One Leg, With a Hat Glued On, The Dresser of Stumps (Tobit Crane) | beetles 14, Tobit 16 |
| 3 | Nolly back to **Iven**, Thornglade | 15 | One Hand Wide, in the Ringed Acre | strippers and ringers 15 |
| 4 | Iven, by **Ines** in the Leaffall, to **Oda**, Rootholm | 16 | Somebody Drinks the Lamps | moths 16 |
| 5 | Oda, to **Linnet** and **Yarrow**, and back | 16 | One of Everything (the Rent Table), Within Talking Distance and Eye Level (the Named Wood), what one's trainer wants | landlords 16, tappers 16 |
| 6 | Mab to **Petra**, Mossmouth | 17 | Oil From No Fish, Somebody Said Yes (the Spill) | tappers, marksmen, coopers 16 and 17 |
| 7 | Petra, by **Wenna** and the Weeping Rows, to **Oda** | 18 | A Minute and a Bit of Clay | the Company 17 and 18 |
| 8 | Oda to **Serle**, Ivy Court | 18 | The Respondent Grew Over It | landlords, distrainers 17 |
| 9 | Serle to **Cade**, the Silk Water | 18 | Nobody Signs Them Out, Lift a Corner, Three Scars (Sister Bodkin); **the door of Silkfall** | spiders 17, Sister Bodkin 18 |
| 10 | Cade to **Hild**, the Last Sill | 19 | Up Late for the Fireworks | thin shades 19 |
| 11 | Hild to **Oda**, and to somebody with one glove | 20 | the last knot; **the Hollow Heart** is an hour's work from here | |

The end pays something there is only one of, for each class its own (items/uniques/threads.ts): **Receipt in Full**, a leaf with holes in it. The landlords are very exact about receipts.

Oda's last words name both countries that come next, and why: some of the light went by sea, and that ship is late in Skerrow; the rest burns at a gate in Dawnreach. Idony (Dawnreach), Jorun and Sculley (Skerrow) have the errands that lead there.

**Whoever comes later** begins at the door for his level: with 16 at the fourth, with 18 at the sixth. The first is for everybody, and costs nobody a blow.

**What lies beside the way** is told by the same people once one has passed: the south after door 4 (the beetles, the hare, Rafe Coyle, Moss Gate, the boards of Thornglade and Five Nights), round the river after door 7 (the clerk who wants to be stolen, Factor Prewett, the tide board), everything else after door 11 (the Stumps, the Swallowed Tower, both kinds of stones, the north, the rest of Serle's case). It was all offered on the way at first, and the scripted player stood at door 7 of 12 when he was twenty.

**Rules for whoever changes something here**
- What is new on the way takes the place of something. The way has room for about twenty pieces of work at 12 in 100 of a level each (docs/LEVELS.md).
- **What has to be held** (`defend`) stands alone: nobody who attacks has his place so near that he sees whoever stands there (realm/cell.ts), and the first wave waits as well while one is hurt. The mage came to the stool with half of her life, and two beetles came along with the wave.
- A loop goes on: the next piece of work lies further along and not back where one has been.
- `after` of a side quest names the door behind which it lies, and not only what it follows from.

## What happens by itself

| `/event` | where | what one does |
|---|---|---|
| `gerald`: Back by Supper | the road south of Thornglade, after The One With the Nail In | five boughs creep back to lie in the road, and a man with a cartload of cheese wants to get through: stand where one is going, and it thinks better of it |
| `downhill`: Downhill All the Way | below the Weeping Rows | the Company rolls its barrels down to the river, ten of them: stand in front of one, and what was in it goes up between the trees |
| `rounds`: Evening Rounds | the Silk Water | six orderlies, a Sister, and somebody tucked in: when they stop, stand still |
| `window`: As Far as the Light | before the Last Sill | seven come out of the dusk to look at the lamp: go to one and stand before it till it has seen enough |

Nobody is struck in any of them. Each comes again after thirteen minutes for whoever is there.

**Twenty-three who come up and speak,** half a minute each, nothing to click, and one can walk on (server world/realm/pieces/woodside.ts and deepwood.ts). They stand where the scripted player really passed. **Seventeen of them also look for people:** whoever has gone about on foot for five and a half minutes with nobody coming up to him is met where he is, by the one who lives nearest of those he has not met (`roams`, server world/vale/pieces.ts; the same rule in the Sallowfen).

| | |
|---|---|
| anywhere, from the first tree on | `axe` a man whose axe wants to go home · `hide` a girl who counts to a hundred, and there is one tree more than before |
| in the south | `tick` a gentleman from the Company with two answers to choose from · `arrears` something with a light in it, which counts one's buttons · `letter` the postman without his cart · `linen` a man the spiders have let go · `door` a woman who has only the door left |
| round Rootholm and the river | `beech` a man who can tell what tree one will be · `blink` a levyman who may not blink · `spoon` a woman who wants her spoon back · `hammer` a girl who knocks in the names of the dead · `barrel` a man who is paid for rolling an empty barrel · `cough` a man who is paid to cough while they saw |
| anywhere, from door 8 on | `please` a man who is asking a tree for a cradle · `it_hums` a merchant who has bought a lamp and would like to know whose it is · `name_sewn_in` a woman who does the spiders' washing |
| east and north | `jar` a boy with a Tuesday in a jar · `echo` a woman whom a stone has answered · `jury` the twelfth juror · `dull` a man with his lamp out · `beetroot` a man with a red bandage · `rope` a man on a rope · `sorry` a man who used to saw, at the Stumps |

## Measured

The scripted player begins at the hedge at 14 with what he had after Hollowdown, and goes on until he is 20. "Before" is 3323f5d76, six runs (warrior 1 to 3, mage 2 and 3, ranger 2). "Now" is f2f9792f8, one run for each class; three seeds each follow when the new land is in.

| | before | now: warrior | mage | ranger | wanted |
|---|---|---|---|---|---|
| 14 to 20, minutes | 168 to 186 | 111 | 114 | 105 | 122 |
| 14 to 15 | 18 to 26 | 17 | 22 | 17 | 19 |
| 15 to 16 | 19 to 22 | 14 | 20 | 16 | 20 |
| 16 to 17 | 28 to 32 | 20 | 18 | 17 | 20 |
| 17 to 18 | 29 to 34 | 23 | 19 | 21 | 20 |
| 18 to 19 | 31 to 46 | 19 | 17 | 16 | 21 |
| 19 to 20 | 28 to 41 | 19 | 18 | 19 | 21 |
| quests two levels below him | 2 to 5 | 0 | 0 | 0 | 0 |
| **deaths**, one in so many minutes | 21 to 45 | 140 | 30 | 140 | 12 or more |
| things nobody ordered | 10 or 11 | 22 | 20 | 19 | |
| longest without one on the way, minutes | 46 to 108 | 15 | 17 | 15 | 10 |
| walks over 60 s with nothing near, on the way | 0 or 1 | 0 | 0 | 0 | 0 |
| reading, % (words alone) | 8 to 11 (6 to 8) | 12 (9) | 12 (8) | 13 (9) | under 12 |
| the last door, at minute, at level | | 121, 20 | 119, 20 | 114, 20 | 20 |

**Not reached:** ten minutes at most without something unordered: it is so but for one stretch in each run, of 15 to 17 minutes. For the mage it was because she had met everybody by then; three more have been written since (`please`, `it_hums`, `name_sewn_in`), not measured yet. Reading lies on the line. It goes a tenth faster than the curve, as it did in the round before.

**After the last door** he is 20, and the wood has only what lies beside the way. The next level takes him 29 to 38 minutes, with two walks of a minute and a half in the north. That is what Skerrow and Dawnreach are for.

## Until 26 December: how it stopped being the deadliest wood

The same player, beginning at the third milestone with what he had after 75 minutes of Hollowdown.

### The three worst things, measured on 25 December

1. **He died.** 16 to 24 times in 75 minutes, every class, every seed; once in three to five minutes. In 124 of 178 deaths there were two on him: two of one's own level are more than most can do, and nearly everything here stood in pairs, in the open and in the camps. Old Stagger alone, with the one he calls up, had 57 of them, the night on the stool 44.
2. **His log was full.** It held twelve quests, and seven to nine of Hollowdown were in it when he came. It was full six minutes after he had set out, in every one of the nine runs. From then on he could only take on something new when he had finished something, and 8 to 31 times in the hour he went to somebody who had work for him and was told that he already carried twelve.
3. **Nothing happened by itself.** There was no event in the whole country. After the cart at the milestone 33 to 53 minutes went by with nothing but what he had been sent for.

And one thing that the measure does not show: **nobody in Hollowdown ever said that there is an Elderwood.** No quest led there.

### Before and now

Three runs for each class before, six now, one after the other where they differ.

| | warrior: before | now | mage: before | now | ranger: before | now |
|---|---|---|---|---|---|---|
| **deaths in 75 minutes** | 22, 17, 16 | **1, 1, 1, 1, 0, 1** | 19, 22, 20 | **5, 3, 6, 5, 3, 4** | 24, 19, 19 | **0, 1, 1, 1, 3, 1** |
| - of these in Stump Camp | | 1, 1, 1, 1, 0, 1 | | 2, 1, 1, 2, 2, 2 | | 0, 1, 1, 0, 1, 1 |
| quests done | 8, 9, 10 | 16 | 5, 5, 5 | 16 to 18 | 8, 8, 10 | 15 to 17 |
| quests offered | 15, 16, 17 | 30 to 32 | 8, 8, 8 | 31 to 33 | 14, 14, 17 | 32 or 33 |
| - two levels or more below him | 0 | 0 | 0 | 0 | 0 | 0 |
| - two levels or more above him | 3, 3, 2 | 1 or 2 | 3, 3, 3 | 1 or 2 | 2, 2, 3 | 1 |
| kills | 102, 104, 96 | 109 to 123 | 81, 79, 82 | 101 to 124 | 95, 93, 82 | 116 to 125 |
| different things that nobody ordered | 2, 2, 2 | 9 to 11 | 1, 1, 1 | 10 or 11 | 2, 2, 2 | 10 or 11 |
| longest without one, minutes | 37, 49, 45 | 9 to 15 | 41, 33, 41 | 9 to 17 | 53, 35, 47 | 9 to 12 |
| level 15 after, minutes | 18, 19, 25 | 21 to 28 | 52, 37, 43 | 22 to 29 | 21, 19, 18 | 19 to 23 |
| level 16 after | 70, 62, 63 | 42 to 49 | not reached | 42 to 51 | 66, 71, 58 | 38 to 43 |
| walking, % | 53, 49, 51 | 47 to 51 | 53, 54, 53 | 47 to 49 | 51, 53, 54 | 47 to 50 |
| fighting, % | 21, 25, 22 | 20 to 23 | 21, 20, 20 | 18 to 20 | 22, 20, 20 | 18 to 22 |
| reading, % | 8, 9, 9 | 13 or 14 | 6, 6, 6 | 14 or 15 | 8, 8, 9 | 14 or 15 |

"Before" is 39ee199b. "Now" is six seeds, because one says little about deaths: in between the mage had 6, 3, 7, then 14, 5, 7, then 10, 9, 4 with small differences in the wood. Seeds 4 to 6 begin with the same three characters as 1 to 3.

### Who stands where, and what comes when

No fight number was touched, and no place and no track.

- **Whoever is about is about alone,** in the open and in the camps; Small Change comes in threes.
- **Named ones** have nobody beside them, and call for help only when there is more than one against them.
- **What costs most is rare.** A fight of one against one, at 14 and from full health, costs a mage 57 % of it with a boar or a beetle, 76 % with a stripper of 15, 42 % with a wolf, 33 % with a bear, 16 % with a windfall. So boars and strippers are few now, the beetles of the Burning Ground are all 14, and windfalls and bears have taken their places.
- **The night on the stool** and its night watch: one, one and one, where it was two, two and three.
- **In every scene with waves, in every country:** to somebody alone those of one wave come one after the other, twelve seconds apart. When everybody who is there is below nine tenths of their health the next wave waits, twenty-five seconds at the most, and one is told that one may sit down. Until now it was four seconds, and he went into the second wave with a tenth of his life. **And a wave has at least one for each of those who are there,** up to five: what is right for one is nothing to do for three.
- **A patrol of the Host is at most one level above the place it walks past.** Those of Hewn Hall went by Thornglade at 18, where one is sent about at 14.
- **The log holds twenty.** While it is full the arrow sends nobody to people who have something new.
- Four quests that were offered two or three levels too early wait for a level or two (Which Side Is In, We Have Kept Your Tree, You've Missed One, Eleven Stools). "It Screams" is a camp of the Host and says so: better with a friend.

### The second hour, 17 to 19

The same player goes on with what he has after these 75 minutes, beginning at the gate of Rootholm (`--from=elderwood:mab`), 75 minutes more. "Before" is 2be388cb.

| | warrior: before | now | mage: before | now | ranger: before | now |
|---|---|---|---|---|---|---|
| **deaths in 75 minutes** | 7, 13, 9 | **7, 3, 1** | 26, 14, 43 | **5, 3, 11** | 11, 35, 17 | **1, 2, 3** |
| - of these in camps of the Host | 1, 1, 1 | 2, 1, 0 | 2, 6, 2 | 2, 1, 6 | 0, 3, 2 | 0, 0, 1 |
| quests done | 10, 6, 7 | 11, 13, 13 | 8, 10, 6 | 9, 12, 12 | 4, 6, 7 | 13, 13, 12 |
| different things that nobody ordered | 1, 4, 4 | 5, 7, 6 | 3, 2, 2 | 6, 7, 6 | 3, 1, 2 | 6, 6, 5 |
| longest without one, minutes | 54, 42, 28 | 22, 13, 23 | 32, 30, 33 | 18, 14, 12 | 34, 68, 32 | 17, 18, 20 |
| level 18 to 19 | not reached | 32 to 43 | not reached | 31 or 35 | not reached | 32 to 34 |
| walking, % | 49 to 54 | 48 or 49 | 42 to 45 | 50 to 55 | 37 to 45 | 48 to 50 |

In 146 of the 175 deaths before there had been two or three on him. Two of one's own level are more than any class can do at 17 as well: a tapper takes a fifth of a mage's life, a tapper with a marksman beside him wins nine fights of ten against her, and two of three against a warrior. From the Weeping Rows on nearly everything stood in pairs, and beside Rootholm, on the way to nearly everything, in threes of level 20.

- The rule of the first hour holds in the whole wood now. Three stand together only at the way into the Hollow Heart.
- "Stood There Till He Answered", "Leaning on the House" and the other scenes: one, one, one, and more for more (see above).
- **Ambrose Finch** was brought home in six minutes, five of them standing still: see down-hour.md, somebody who is walked home.
- Four more people on the way (see below).

**Still open:** the mage falls eleven times in one hour of three, six of these in camps of the Host, where the player goes in alone, twice, whatever they say. A level takes 31 to 43 minutes at 18, longer than at 16.

### From 18 to 20

The same player at 17, after his first hour in the wood, 150 minutes more. Three classes, three seeds each. "Before" is 0bfb95f72, the evening of 25 December.

| | on foot: before | now | on a horse: before | now |
|---|---|---|---|---|
| level 18 to 19, minutes | 35 to 46, mean **41** | 32 to 41, mean **37** | 34 to 49, mean **40** | 34 to 45, mean **37** |
| level 19 to 20 | 25 to 43, mean **33** | 24 to 39, mean **31** | 21 to 41, mean **32** | 23 to 36, mean **29** |
| level 20 to 21, who got so far | 36 to 43, mean **39** (4 of 9) | 32 to 42, mean **38** (8 of 9) | 31 to 48, mean **43** (7 of 9) | 32 to 40, mean **37** (9 of 9) |
| quests done in 150 minutes | 25 | 29 | 26 | 30 |
| deaths in 150 minutes | 7.4 | 3.4 | 10.4 | 6.0 |
| of these, all nine runs, by the hand of the Host | 39 of 67 | 6 of 31 | 49 of 94 | 5 of 54 |
| walking, % | 50 | 50 | 46 | 48 |

**The goal of 20 to 30 minutes a level is not reached.** The ways were not what it hung on. He gets between 800 and 1050 points of experience a minute, at 14 as at 19, and a level costs 21,400 of them at 14, 35,000 at 18 and 38,900 at 19. Four quests more in two and a half hours are worth two to six minutes a level. A quest pays 8 % of a level at 14 and 6 % from 18 on (`taleXp`, realm/author.ts).

**What was done.** No fight number, no place, no track.

- **Bettany's sister wants to hear of the gate.** Wenna sits 300 m from Moss Gate, Bettany 1300; nobody ever went back to tell her. Mab hears about the man in the wrong tree.
- **Two things for the same place at once:** Yarrow's plant and her taps, both in the Named Wood, a kilometre from her door. Cade's bundles and his dressings, both at the lake. Wenna's clay done, she has the Grandfather, the beds and the Mother of the Rows, and two of these are at the Stumps.
- **Telling Wenna about the webs** is an errand of its own ("Behind the Spiders"). It used to be the end of the seven dressings, and they lay in the log until one happened to go west.
- **The north road opens at 18** with Linnet's gloves, and not after the last of Serle's stones. Six pieces of work lie up there, and he came at 20.
- **Serle shows one the ivy** also without the figures from the Rent Table, which lies at the other end of the wood.
- **More emptied oaks at the Stumps.** Four are asked for, and he looked for them for eight minutes.
- Four long errands pay for their length: One of Everything, The Right Side of the Bed, Stones Are Admissible, The Second Candle.

**In every country: the arrow leads somebody alone past what is meant for two** as long as there is other work (`waitsForFriends`, client ui/logic/tales.ts). A camp of the Host took him eight or nine minutes and two deaths, and the arrow went there because it was nearest. From four levels above it, and two above a named one that is meant for two or three, it counts like everything else. Whoever chooses such a quest himself is led there, and so is whoever is in a party.

The scripted player had a fault that made these levels look longer than they are, and it is in none of these numbers any more: sent to look at a place and to kill something there, he went to the edge of the wood and turned round. Four quests were never finished.

### The way in

Ned Ostler at the stables in Wethercross, from level 13: **The Horse Came Back.** The post for the Elderwood went up on Thursday, and on Friday the horse came home by himself. It leads to Bettany at the gate of Thornglade, and she has the first work.

### Still open

- **The camps of the Host.** Of the 38 deaths of these eighteen runs 19 happened on the way to Stump Camp or in it. It is a place for two or three, and says so.
- **It goes fast:** a level takes 20 to 28 minutes. That is meant to stay.
- He reads 12 to 14 % of the time, a little more than wanted, because he gets twice as many quests done.
- ~~The straight line from the Ringed Acre to Rootholm goes through the Listening Stones and past Rootpit, where everything is 17.~~ The arrow goes round them now, as it goes round everything that is two levels above somebody (docs/content.md, "What the player sees of it").
