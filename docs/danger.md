# How dangerous a dungeon is

The open country is made to be walked alone and to feel good, and nothing here touches it. A dungeon is the other thing: one goes in to be put to the test. People have played a hundred of these and know how to read a circle on the ground, so whoever only just keeps up has to lose there.

This is the rule since 25 December. The Drowned Abbey follows it, and every later dungeon is measured by it before anybody else sees it.

## The rule

A scripted player of the level and in the clothes the place is meant for (`PERSON` in `tests/bots/dungeon.ts`) does what every fight asks for: steps out, goes round, jumps, interrupts, drinks. He needs 0.3 to 0.5 seconds to see a thing, and one in five he misses or gets wrong.

1. **A boss** beats him in 50 to 60 of 100 attempts. Each class for itself, alone where the place can be played alone.
2. **A pack** beats him in about 10 to 15 of 100. The first ones behind the door are kinder, those before the last boss are not.
3. **Whoever makes no mistakes gets through.** The same player without the one in five (`FLAWLESS`) dies in fewer than 10 of 100, boss or pack. What he loses is what nobody could have helped.
4. **The harm is in what one can see coming.** Everything that takes more than a tenth of a life is warned of: a shape on the ground, a cast one can break, water that rises. Plain blows only keep one from standing still.
5. **No single mistake is the end.** The worst thing there is takes six tenths of a life from somebody alone, and never nine from anybody in a party. It is the second mistake before one has got one's breath back that kills.
6. **No fight gets longer for it.** Danger, not endurance: a boss alone lasts 45 to 80 seconds.

## How it is made

- **A mistake costs a share of a life**, not a number: `life` in the damage of an ability, `hurt` of a hazard or a trap. The share is of the life somebody of that class and level has in common clothes (`dressedLife`), so a mage pays for the same mistake what a warrior pays, and better clothes than that are worth having. Armour, luck and levels do not come into it; wards, stances and talents do. It counts only inside a dungeon: outside, the same ability hits by its `base` and `coeff` as before.
- **How often there is something to look out for** is `abilityGapMs` and the cooldowns. That is the better screw of the two: more to do is more fun than harder blows.
- **A party** shares the warnings among its heads, so enemies rest less between two of them (`paceScale`) and a mistake costs a little more (`mistakeScale`). Health grows as before (`dungeonScale`).
- **Teach first.** Whatever a boss does, somebody ordinary has done before, for less.

What a mistake costs in the Abbey, in hundredths of a life: ordinary dead 30 to 62, the bosses 33 to 60, barrels, pages, tolls and the procession 36 to 47.

## Another dungeon, or other numbers

1. Give everything that is warned of a `life` between 0.3 and 0.6, leave plain blows and unwarned things small.
2. Let a hundred of each class play each boss and each pack, `PERSON` and `FLAWLESS` (`runDungeonBots` with `only` and `once`). Fewer than fifty say nothing: with a hundred the number is right to about five.
3. Look at what they died of. If one class falls more than the others, it is mostly one thing: something that only reaches those who stand close, a cone too wide to leave through water, a chant nobody can break because the break is still cooling.
4. If the flawless one dies, the warning is too short or there is no way out. Change that, not the damage.
5. `packages/server/test/danger.test.ts` plays a small round of it with every test run and looks through the numbers of every dungeon.

## The Drowned Abbey

@@TABLES@@
