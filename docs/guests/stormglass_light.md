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

Uncommon clothes, level 21. Raw output is in `docs/guests/stormglass_light/`. How many of 100 fall at the first try, `PERSON`, 30 tries each:

| | warrior | mage | ranger | seconds |
|---|---|---|---|---|
| Little Nan | 47 | 50 | 53 | 45/48/47 |
| The Long Wednesday | 47 | 50 | 60 | 48/53/49 |
| Cut and Run | 23 | 60 | 70 | 58/62/79 |
| Hollis Vane | 50 | 43 | 60 | 60/65/71 |
| The Rowan Night | 33 | 67 | 40 | 62/64/55 |

All together: 50. All nine whole runs alone (`ordinary`) reached the end, in 8 to 22 minutes. Packs: 0 to 15 of 100, on average 5. `FLAWLESS`: 3 of 100 on average.

## What is not right yet

- **`FLAWLESS` still falls 23 of 100 as a mage at Cut and Run**, and 10 as a mage at Hollis. Something there cannot always be avoided; I suspect the turning light on top of a leap. Your aim is under 10.
- **Packs are too soft**: 5 of 100 against your 10 to 15.
- Cut and Run is easy on a warrior (23) and hard on a ranger (70).
- **It is not balanced for company**, on purpose. Anybody can still walk in with friends: in ten tries each, the Rowan Night and the Long Wednesday are far too easy for three and five (0 to 10), and Hollis is too hard for five (100).
- Nobody has played it by hand. I have seen every room in the preview, not in the running game, and have not heard the sounds.

## I need from the engine

1. **A dungeon for one**: `party: [1, 1]` on `DungeonDef`, shown at the door, and whoever is in a party gets a copy of their own. Today a party shares one copy, so "alone" cannot be said. The same field would let the Sunken Mill say `[1, 5]` and Silkfall `[3, 3]`.
2. **The quests here** (`long_wednesday`, `rowan_night`) asked for stand-ins in `skerrow/enemies.ts` and for a group of three. The second commit takes the stand-ins out, so the tales mean those in here, and adds one that leads to the door. The baked files are not in it.
3. **Left out of the design**, because no act does it: breaking a bottle to let its weather out; a weapon that is snatched and has to be chased; shutting the windows; seeing only four metres in the fog; racks that hide one from the beam; wind that pushes all the time; carrying lightning to an iron post; stairs that a draught blows one off.
4. **Bosses who are not killed.** Hollis goes down to his dinner and the Rowan Night goes out to sea. Today both fall over like everybody else, and only the words say otherwise.
5. Its own name for the trash's loot, as in `sunken_mill.md`; it is `abbey_trash` here.
6. The door's front, `door_stormglass_light`.

I took no body that was not there. No picture, model or sound files.
