# How dangerous a dungeon is

The open country is made to be walked alone and to feel good, and nothing here touches it. A dungeon is the other thing: one goes in to be put to the test. People have played a hundred of these and know how to read a circle on the ground, so whoever only just keeps up has to lose there.

This is the rule since 25 December. The Drowned Abbey follows it, and every later dungeon is measured by it before anybody else sees it.

## The rule

A scripted player of the level and in the clothes the place is meant for (`PERSON` in `tests/bots/dungeon.ts`) does what every fight asks for: steps out, goes round, jumps, interrupts, drinks. He needs 0.3 to 0.5 seconds to see a thing, and one in five he misses or gets wrong.

**The measure is common clothes at the level the quest gives** (for the Abbey 14). Rare ones are looked at beside it: they may make it easier, down to about 40 of 100, and whoever has gone to the trouble has earned that. `/ready 14` gives rare ones.

1. **A boss** beats him in 50 to 60 of 100 attempts. Each class for itself, alone where the place can be played alone. For parties it goes by who is in them: 35 to 60 of 100 where somebody holds and somebody mends, **70 to 85 where everybody only strikes**. Where one of the two is missing it comes out much the same as where both are (65 to 75). The first is how it is meant, the others are hard and can be done.
2. **A pack** beats him in about 10 to 15 of 100. The first room behind the door is kinder, those before the last boss are not.
3. **Whoever makes no mistakes gets through.** The same player without the one in five (`FLAWLESS`) dies in fewer than 10 of 100, boss or pack. What he loses is what nobody could have helped.
4. **The harm is in what one can see coming.** Everything that takes more than a tenth of a life is warned of: a shape on the ground, a cast one can break, water that rises. Plain blows only keep one from standing still.
5. **No single mistake is the end.** The worst thing there is takes six tenths of a life from somebody alone, and never nine from anybody in a party. It is the second mistake before one has got one's breath back that kills. So of one volley only one circle counts, however many overlap where somebody stands.
6. **No fight gets longer for it.** Danger, not endurance: a boss alone lasts 45 to 80 seconds.

## How it is made

- **A mistake costs a share of a life**, not a number: `life` in the damage of an ability, `hurt` of a hazard or a trap. The share is of the life somebody of that class and level has in common clothes (`dressedLife`), so a mage pays for the same mistake what a warrior pays, and better clothes than that are worth having. Armour, luck and levels do not come into it; wards, stances and talents do. It counts only inside a dungeon: outside, the same ability hits by its `base` and `coeff` as before.
- **How often there is something to look out for** is `abilityGapMs` and the cooldowns. That is the better screw of the two: more to do is more fun than harder blows.
- **A party** shares the warnings among its heads, so enemies rest less between two of them and a mistake costs more. All of that is one table by size, `SCALING` in `shared/src/dungeons/scaling.ts`. One boss can rest longer or shorter against a party than the others (`pace` in `BossDef`), and what is called up or rolls through the room is written for one, three and five, or for each size (`PerPlayers`).
- **A party without a holder or a mender** is measured as one (`bare` in `SCALING`, from three people on). It is not health that kills such a group: with bosses at 65 of 100 of their health it still fell nearly every time, after 50 to 60 seconds, whatever was left of him. Four fifths of the harm were mistakes nobody could mend, the rest blows meant for somebody in mail. So where nobody holds, what an enemy does between its abilities is halved (`blow`); where nobody mends, mistakes cost less (`mistake`) and bosses last less long (`health`). Five get a little less of that help than three: with as much they came through a third dungeon more easily than five who had brought both. Who holds and who mends is read from what people have put most of their talents into, when the fight begins. Whoever mends and joins in later makes it what it was meant to be, and it stays so when he falls.
- **Teach first.** Whatever a boss does, somebody ordinary has done before, for less.

What a mistake costs in the Abbey, in hundredths of a life: ordinary dead 30 to 60, the bosses 33 to 60, barrels, pages, tolls and the procession 36 to 47, the jets 25.

## Another dungeon, or other numbers

1. Give everything that is warned of a `life` between 0.3 and 0.6, leave plain blows and unwarned things small.
2. Let a hundred of each class play each boss and each pack, `PERSON` and `FLAWLESS` (`runDungeonBots` with `only` and `once`). Fewer than fifty say nothing: with a hundred the number is right to about five.
3. Look at what they died of. If one class falls more than the others, it is mostly one thing: something that only reaches those who stand close, a cone too wide to leave through water, a chant nobody can break because the break is still cooling.
4. If a party still laughs although he hardly rests any more, `pace` has nothing left to give: `dear` in the boss is what a mistake costs in his fight, as a factor per number of players. One of them never costs more than 84 of 100, however dear.
5. If the flawless one dies, the warning is too short or there is no way out. Change that, not the damage.
6. `packages/server/test/danger.test.ts` plays a small round of it with every test run and looks through the numbers of every dungeon.

## The Drowned Abbey

A hundred attempts for each number, on 25 and 26 December. "Before" is the morning of the 25th, played by the same scripted player.

**Bosses, somebody alone, level 14: how many of a hundred die.** Before, now in common clothes, now in rare ones (as `/ready 14` gives them), and without mistakes.

| | warrior: before | now | rare | no mistakes | mage: before | now | rare | no mistakes | ranger: before | now | rare | no mistakes | seconds, before and now |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Mother Gudgeon | 0 | **53** | 34 | 1 | 0 | **60** | 42 | 0 | 0 | **60** | 53 | 5 | 46/50/50, 45/49/52 |
| The Scrivener | 0 | **56** | 40 | 0 | 0 | **51** | 47 | 5 | 0 | **50** | 33 | 3 | 68/67/64, 68/67/65 |
| The Precentor | 0 | **57** | 60 | 3 | 0 | **60** | 57 | 3 | 0 | **54** | 40 | 4 | 75/68/55, 78/69/58 |
| The Cellarer | 0 | **51** | 44 | 6 | 0 | **53** | 38 | 4 | 0 | **61** | 50 | 4 | 45/44/61, 44/48/47 |
| The Abbot | 0 | **58** | 35 | 1 | 0 | **59** | 49 | 0 | 1 | **64** | 47 | 2 | 64/67/66, 63/68/65 |
| all | 0 | **55** | 43 | 2.2 | 0 | **57** | 47 | 2.4 | 0 | **58** | 45 | 3.6 | |

**Packs, the same way,** by the rooms one comes through.

| | warrior: before | now | rare | mage: before | now | rare | ranger: before | now | rare | seconds, before and now |
|---|---|---|---|---|---|---|---|---|---|---|
| The parlour | 0 | **2** | 2 | 0 | **5** | 2 | 0 | **10** | 4 | 6/6/7, 9/13/14 |
| The cloister | 0 | **5** | 3 | 0 | **8** | 5 | 0 | **11** | 6 | 8/8/8, 10/14/15 |
| Refectory and cellar | 0 | **7** | 4 | 0 | **8** | 3 | 0 | **11** | 6 | 11/12/12, 13/17/18 |
| Day stair and scriptorium | 0 | **4** | 3 | 0 | **8** | 4 | 0 | **17** | 12 | 9/8/10, 13/16/18 |
| The church | 0 | **9** | 7 | 0 | **10** | 6 | 0 | **14** | 7 | 13/12/14, 17/19/22 |
| The ossuary | 0 | **5** | 3 | 0 | **13** | 9 | 0 | **17** | 8 | 14/13/14, 16/22/22 |
| The tombs | 0 | **16** | 10 | 0 | **17** | 11 | 0 | **18** | 10 | 15/14/16, 21/22/23 |
| all | 0 | **7** | 5 | 0 | **10** | 6 | 0 | **14** | 8 | |

Without mistakes: warrior 0.0, mage 0.0, ranger 0.3 of a hundred packs; the worst of all, bosses included, is the warrior at the Cellarer with 6.

**Parties,** level 14, common clothes, on the afternoon of the 26th. How many of a hundred times all of them are beaten, and after the stroke how many of a hundred heads fall. Two go as each of them would go alone; from three on the warrior takes the blows and the first mage mends.

| | Mother Gudgeon | The Scrivener | The Precentor | The Cellarer | The Abbot | all bosses |
|---|---|---|---|---|---|---|
| two: warrior, mage | 50 / 61 | 54 / 61 | 79 / 83 | 32 / 48 | 51 / 62 | **53** / 63 |
| two: warrior, ranger | 37 / 52 | 47 / 58 | 60 / 70 | 28 / 40 | 54 / 66 | **45** / 57 |
| two: mage, ranger | 65 / 72 | 54 / 66 | 62 / 74 | 56 / 66 | 62 / 72 | **60** / 70 |
| three: warrior, mage, ranger | 47 / 57 | 47 / 55 | 63 / 73 | 74 / 81 | 39 / 50 | **54** / 63 |
| four: warrior, two mages, ranger | 57 / 70 | 46 / 58 | 57 / 70 | 61 / 73 | 62 / 71 | **57** / 68 |
| four: warrior, mage, two rangers | 58 / 70 | 39 / 51 | 50 / 65 | 56 / 71 | 65 / 74 | **54** / 66 |
| five: warrior, two mages, two rangers | 52 / 68 | 38 / 55 | 52 / 71 | 53 / 68 | 55 / 69 | **50** / 66 |
| (two who guard and mend) | 2 / 5 | 1 / 5 | 23 / 27 | 3 / 6 | 6 / 7 | **7** / 10 |

Without mistakes they fall to 0 to 1 of 100 bosses. As a whole they fall to 0.5 to 3 of 100 packs; the two groups with a second warden, in the choir and before the Great Sluice, are the worst for four and five (13 to 29).

**Two are the size that says least.** A warrior and a mage who have both learnt nothing but guarding and mending are beaten by 7 of 100 bosses, two who have learnt to strike by 45 to 60. No number is right for both. This one is made for the latter, because that is how people get to 14.

**Parties in which nobody holds or nobody mends,** Abbey (level 14) and Sunken Mill (level 16) together, common clothes, 27 December: 16 attempts a boss where everybody strikes, so each number is right to about twelve and the mean of ten bosses to about four; 12 for the last two rows, over five bosses. All beaten, after the stroke how many heads fall.

| | the Abbey's five | the Mill's five | together | before |
|---|---|---|---|---|
| three who strike: warrior, mage, ranger | 50, 56, 44, 69, 69 | 75, 100, 88, 88, 100 | **74** / 80 | 95 to 100 |
| five who strike: two mages, three rangers | 81, 69, 88, 56, 88 | 44, 88, 100, 56, 94 | **76** / 88 | 95 to 100 |
| three, one of them holds, nobody mends | 58, 58, 67 (Gudgeon, Scrivener, Abbot) | 92, 100 (Old Grist, Quern) | **75** / 81 | not measured |
| three, one of them mends, nobody holds | 33, 75, 67 (Gudgeon, Scrivener, Abbot) | 67, 92 (Old Grist, Quern) | **67** / 77 | not measured |

The Abbey is the kinder of the two to such groups, and the hoistman and the miller are not made for them.

**What it shows.** In common clothes every class falls to every boss in 50 to 64 of 100, in rare ones in 33 to 60. To packs a ranger still falls twice as often as a warrior.

**What was changed for it**
- What is warned of takes 30 to 60 hundredths of a life where it took 5 to 18. Plain blows are as they were, or less.
- **Cold Hands** and **Hot Tallow** could not be avoided; now they are drawn on the ground like the rest. The Cellarer throws bottles (**Corked**), because he had nothing for those who keep away from him. The Precentor pulls people under like her cantors.
- Enemies rest a third to a half less between two abilities (the Abbot as before), and leaps and charges come at somebody close by too.
- Packs have one more in them for somebody alone (parties meet others besides), so they last two to ten seconds longer. No boss lasts longer, and no health was changed.

**Two levels too early,** at 12, in common clothes: a boss beats warrior, mage and ranger in 69, 80 and 74 of 100, a pack in 18, 24 and 28; without mistakes 2 to 5 of 100 bosses do. The fights last longer there, a mistake costs the same.

**What is not measured:** levels 10, 11 and 13, packs against parties in which nobody holds or mends, and people.
