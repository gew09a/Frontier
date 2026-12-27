# Silkfall (`silkfall`, elderwood, 17 to 19)

Built from the design in `realm/regions/elderwood/NOTES.md`. In the game: `/ready 18`, `/dungeon silkfall`.

## What it is

An infirmary behind a waterfall, kept by spiders who mean it well. Admissions, waiting room, ward, linen loft, theatre, a terrace in the sun, the Matron's office. Seventeen rooms, ten packs, five bosses (one optional), four chests, five things to read, 22 named things and three suits. **Meant for three**, but like the others it fits itself to one to five.

1. **The Night Sister.** Two long lights go round the ward. Twice the lamps go out and next to nothing hurts her until the moth that took the light is down. "Hush, Now" is there to be broken.
2. **The Litter.** Bobbins roll down the loft in rows, with lanes free. It unwinds, and small ones come out.
3. **The Surgeon.** Four chalk lines on the floor, then the cut. At half he washes the floor: rings to jump. Groups get a probationer to deal with.
4. **The Long Patient** (optional). Three years in bed and does not want to leave. Break "Bed Rest", or he gets better.
5. **The Matron.** Charts: her silk keeps her until the small ones are seen to. Then the fall comes in through the roof, two rows of three.

Every mechanic is met with somebody ordinary first: cones by the stitchers, a dose to break by the moths in attendance, leaps by the bobbins, circles by the swaddlers, rings by the porters.

## Measured

Uncommon clothes, level 18, first tries, `PERSON`, 60 a cell (5 to 6 off either way by chance alone). How many of 100 times all of them fall. Three and five are the crews of `tests/bots/dungeon.ts`, with somebody who holds and somebody who mends; the last two columns are a warrior and two rangers, and three rangers and two mages, who all only strike. Raw output is in `docs/guests/silkfall/`.

| | warrior | mage | ranger | three | five | three who strike | five who strike |
|---|---|---|---|---|---|---|---|
| The Night Sister | 58 | 57 | 50 | 52 | 45 | 53 | 43 |
| The Litter | 35 | 60 | 65 | 47 | 52 | 63 | 93 |
| The Surgeon | 50 | 65 | 57 | 47 | 40 | 77 | 72 |
| The Long Patient | 22 | 57 | 58 | 55 | 65 | 50 | 85 |
| The Matron | 30 | 55 | 58 | 48 | 48 | 83 | 75 |

`FLAWLESS`, 60 a cell: 0 to 7 of 100, and 13 for a warrior at the Night Sister.

**Packs**, 60 a cell: 5, 8 and 10 of 100 on average alone (warrior, mage, ranger), 2 and 4 for three and five.

**Whole runs** with `ordinary` bots: all twelve reached the end, alone in 9 to 33 minutes with 6 to 41 deaths, three in 33 to 60 minutes with 66 to 121. After them only the Litter's bobbins were slowed for five.

No blow takes more than six tenths of a life. The leap of the bobbins is announced for 1.35 seconds, because slower players could not get out of its way in one.

## What is not right yet

- The warrior has it easier alone at the Litter (35), the Matron (30) and the Long Patient (22).
- A warrior without a mistake still falls in 13 at the Night Sister; the aim is under 10.
- Packs are under the 10 to 15 for a warrior, and soft for three and five.
- The Night Sister lets groups off lightly who only strike (53 and 43).
- Nobody has played it by hand. I have seen every room in the preview, not in the running game, and have not heard the sounds.

## I need from the engine

1. **Please bake the Elderwood again**: a quest that leads to the door (`nine_weeks`), an errand from Thornglade that leads to that (`fridays_pot`), and `discharged` pays an epic thing. The baked files are left out.
2. **More for a healer or a tank to do.** No act says "whoever is hurt most" or "whoever is not holding her". `Triage` was to go for the most hurt.
3. **Left out of the design** when no act did it: lighting the lamps again by hand; being carried off to a bed and cut out by a friend (`carries` can do that now); two players stitched together; exits that have to be cut open.

Done since by the keeper: `party` (it says three to five here), a name of its own for the trash's loot, the door, and quests that mean those who stand in here.

I took no body that was not there. No picture, model or sound files.
