# The Sunken Mill (`sunken_mill`, sallowfen, 15 to 17)

Built from the design in `realm/regions/sallowfen/NOTES.md`. In the game: `/ready 16`, `/dungeon sunken_mill`.

## What it is

A tide mill the size of a church. One goes in by the loft door and only ever down: scales, dry store, hoist shaft, bolting room, meal floor, wheel pit, race, stones. Twenty rooms, twelve packs, five bosses (one can be let go instead of fought), four checkpoints, two chests, 23 named things and three suits. For one to five, like the abbey.

1. **The Weigher.** One of the two pans is "found light" and half of the floor goes with it. "Short Measure" gives him his health back unless it is interrupted.
2. **Rope and Sack.** At two thirds and at one third Rope goes up, out of reach, and Sack comes down. Sacks fall in rows; there is always a row free.
3. **Old Grist.** Everything white burns. Four places stand out of the flour, and they are wet.
4. **What the Wheel Caught** (optional). Paddles come across the pit with two lanes free. Lift the sluice and it goes home, and a chest is left.
5. **Quern the Miller.** Rings to jump, then two arms of the stone to walk round with, then the upper stone comes down and only the eye of it is open.

Every mechanic is met with somebody ordinary first: cones by the hands, casts to break by the clerks, lines by the carriers, leaps by the riggers, fire by the sifters, rings by the dressers.

## Measured

Uncommon clothes, level 16, `PERSON`, first tries, 100 a cell. Raw output is in `docs/guests/sunken_mill/`. How many of 100 fall:

| | warrior | mage | ranger | w+r | three | four | five | seconds: alone, three, five |
|---|---|---|---|---|---|---|---|---|
| The Weigher | 45 | 59 | 42 | 55 | 62 | 53 | 49 | 52/50/43, 98, 103 |
| Rope and Sack | 33 | 65 | 54 | 50 | 44 | 49 | 52 | 59/65/57, 123, 119 |
| Old Grist | 59 | 61 | 64 | 46 | 34 | 59 | 60 | 59/60/53, 121, 125 |
| The Wheel | 44 | 56 | 63 | 47 | 50 | 53 | 48 | 48/52/47, 105, 95 |
| Quern | 41 | 50 | 66 | 48 | 44 | 65 | 59 | 65/71/69, 132, 135 |

Alone 53 on average, in groups 51. With 100 tries a cell may be 5 off either way by chance alone. The crews are those of `tests/bots/dungeon.ts`; from three on, `treeFor` makes the warrior guard and the first mage heal. `FLAWLESS` and the packs were measured before the last tuning, which changed bosses only: one of 750 alone, and 0 to 35 of 100, on average 10.

What changed for it: how long bosses rest, for each size; the Beam reaches and is seen further, and is not swung at whoever stands right under him; Quern's Coarse is shorter and hits harder; for exactly three, one drowned rigger comes with Sack.

### Groups that only do damage

| | three | five |
|---|---|---|
| The Weigher | 95 | 95 |
| the four others | 100 | 100 |

**This is not the 70 to 85 that was asked for, and the mill cannot reach it by itself.** With all bosses resting 1.35 times as long, groups with a tank and a healer were down to 28 to 58, and those without were still at 100 against four of the five. A boss has 4.3 to 7.7 times the health for three to five (`SCALING.health`), so such a group stands there for minutes with nobody to heal it. That would have to change in `scaling.ts`, for all dungeons.

## Where one comes back

Three of the four checkpoints used to stand 4 to 6 m from the next pack, inside its sight, and whoever came back there was dead within seconds. They stand on the stairs before it now. One, three and five people stood at each of them for 25 seconds, and nobody came. First tries are not touched by it; whole runs were measured before.

## What is not right yet

- Outside of 50 to 60 by more than chance: Rope and Sack as a warrior (33), Old Grist for three (34), and the other way Quern as a ranger (66) and for four (65), Rope and Sack as a mage (65).
- Groups that only do damage, see above.
- Two packs are over the aim for a mage: `race_bend` (35) and `walk_end` (30).
- Three whole runs with three `ordinary` bots all reached the end, but slowly: 67 to 72 minutes, with 89 to 114 deaths (`runs_three.txt`). That was before the last tuning. An earlier set had one stuck at the Weigher after 49 tries. I have not run five from door to end, only its bosses.
- Nobody has played it by hand. I have seen every room in the preview, not in the running game, and have not heard the sounds.

## I need from the engine

Done since, by the keeper: the quests mean those who stand in here (the stand-ins are gone from `sallowfen/enemies.ts`), the trash's loot has a name of its own (`dungeon_trash`), `DungeonDef.party` says for how many a dungeon is meant, flour is a look of its own for a pool, whoever has fallen is out of a boss's fight (Quern ran after them), and the door stands in the Millpool.

Left out of the design, because no act did it when this was written: being weighed by who stands where and carrying sacks across; both halves of the hoist having to fall within ten seconds; being carried to the hopper; floor rings that turn whoever stands on them; knocking the wedge out in the fight.

I took no body that was not there. No picture, model or sound files.
