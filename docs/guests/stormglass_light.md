# The Stormglass Light (`stormglass_light`, skerrow, 20 to 22)

Built from the design in `realm/regions/skerrow/NOTES.md`. In the game: `/ready 21`, `/dungeon stormglass_light`. **Meant for one player, alone.** NOTES.md gives no party size for it; an old man who cannot bear company seemed the right place for a solo dungeon.

## What it is

A lighthouse, and one goes up: the step, the racks, a landing with a breeze in it, a landing with nine days of drizzle, eight years of dinners on the stair, a kitchen, a drying loft, the lamp, the open gallery. Nineteen rooms, eleven packs, five bosses (one optional), four chests, four things to read, 19 named things and three suits.

1. **Little Nan.** Leaps, and hats that fly outward (jump). At half she comes apart, and nothing much hurts her until the bits are caught.
2. **The Long Wednesday.** Banks of fog cross one half of the landing, then the other. Break "Setting In", or it does.
3. **Cut and Run** (optional). Lightning turns between two walls. At 70 of 100 the other cork goes, and Run comes too.
4. **Hollis Vane.** The great beam goes round with him, first one arm, then two. "Please Go Down" is there to be broken. At a third he sits down and asks what day it is.
5. **The Rowan Night.** Gusts from the west or the north with one lane free, then lightning that looks for somebody. Twice there is a dead calm, and it heals.

**What makes it one person's**: alone, no pack has more than three people or more than one cast to break, no boss has more than one, and nothing asks for a second pair of hands (`stormglass_light.test.ts` holds that). Every mechanic is met with somebody ordinary first.

## Measured

Uncommon clothes, level 21, first tries, `PERSON`, 60 a cell (5 to 6 off either way by chance alone). Raw output is in `docs/guests/stormglass_light/`. How many of 100 times all of them fall. Three and five have somebody who holds and somebody who mends; in the last column three go who only strike.

| | warrior | mage | ranger | three | five | three who strike |
|---|---|---|---|---|---|---|
| Little Nan | 43 | 52 | 52 | 43 | 62 | 75 |
| The Long Wednesday | 32 | 43 | 63 | 48 | 48 | 77 |
| Cut and Run | 28 | 45 | 67 | 47 | 52 | 78 |
| Hollis Vane | 43 | 40 | 57 | 50 | 47 | 43 |
| The Rowan Night | 42 | 48 | 32 | 42 | 53 | 68 |

`FLAWLESS`, all five bosses, one, three and five: 0 to 3 of 100. Packs, of 100: warrior 8, mage 11, ranger 11 on average, 3 to 18 each; three 3, five 4.

What changed for it:

- **Cut and Run.** The turning light met a blow being drawn, and a ranger who made no mistake fell in 38 of 100. Below 70 of 100 it now turns at 0.55 instead of 0.9 and stands for 8 seconds instead of 9, comes a quarter less often for somebody alone, and Cut, Run and the light cost a little more or as much. The ranger is at 3.
- **The Long Wednesday.** Drizzle, sleeve and the time to see the sleeve: a ranger falls in 63 instead of 77.
- **Packs.** Six have one more or somebody heavier for whoever is alone, and more for company. `half_a_pint` and `at_table` were moved about so that nobody at the checkpoint is seen.
- **Company.** Every boss rests and rolls at a pace of its own for three and five. Five people meet one squall at each dead calm of the Rowan Night.

## What is not right yet

- **Cut and Run is still hard on a ranger (67) and easy on a warrior (28)**, and so is the Long Wednesday (63 and 32). What costs a ranger most there costs a warrior least; I found no number that turns only one of them.
- **Packs are soft for three and five** (3 and 4 of 100).
- Hollis lets three who only strike off lightly (43).
- All whole runs with `ordinary` bots reached the end: alone in 14 to 34 minutes with 6 to 42 deaths, three in 32 to 62 minutes with 49 to 86. That was measured one step before the last: two people were moved since, and the newest `scaling.ts` was not in.
- It has not been played by hand since these changes.

## I need from the engine

1. **A dungeon for one**: `party: [1, 1]` on `DungeonDef`, shown at the door, and whoever is in a party gets a copy of their own. Today a party shares one copy, so "alone" cannot be said. The same field would let the Sunken Mill say `[1, 5]` and Silkfall `[3, 3]`.
2. **The quests here** (`long_wednesday`, `rowan_night`) asked for stand-ins in `skerrow/enemies.ts` and for a group of three. The second commit takes the stand-ins out, so the tales mean those in here, and adds one that leads to the door. The baked files are not in it.
3. **Left out of the design**, because no act does it: breaking a bottle to let its weather out; a weapon that is snatched and has to be chased; shutting the windows; seeing only four metres in the fog; racks that hide one from the beam; wind that pushes all the time; carrying lightning to an iron post; stairs that a draught blows one off.
4. **Bosses who are not killed.** Hollis goes down to his dinner and the Rowan Night goes out to sea. Today both fall over like everybody else, and only the words say otherwise.
5. Its own name for the trash's loot, as in `sunken_mill.md`; it is `abbey_trash` here.
6. The door's front, `door_stormglass_light`.

I took no body that was not there. No picture, model or sound files.
