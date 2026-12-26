# Alone, at every level

The world is meant to be played alone, at every level. Whoever is in company gets more to do, and not the only way through. What had been done by hand in Hollowdown, the Elderwood and the Sallowfen (docs/down-hour.md, elder-hour.md, fen-hour.md) is one rule since 25 December, for all sixteen countries.

## The rule

One fight is one of them, or up to three of the small ones (`swarm`). Two of one's own level are more than any class is a match for from level eleven on. So:

- **In the open** whoever attacks stands alone. Pairs and herds are of the kind that lets people pass, and nobody in them minds what happens to a neighbour.
- **A camp of two** comes apart: one sits by the fire, the other keeps watch 19 m and more away. The guards of somebody with a name stand 28 m off; the second of a patrol comes from the other end.
- **A camp of three and more** stays together, and a quest that leads only into it says "Better with a friend". But where any quest sends somebody alone after just these people, they stand one by one as well. 26 are left that are for two: four in farmyards, and those in Heart Ground, on the Thorn Ride, in Mourners' Row, on the Abbey's ground, at the Unlit Tree, in the Foundry Yard, in the Red Seam and on the Gate Field.
- **Whoever calls for help** does so against two and more.
- **Scenes** (a place to hold, somebody to walk with) send somebody alone one of every wave; two and more get all who are written down. Of those one has woken at a find, one comes at a time and the others watch, and one guards a den or a cage instead of two.

The Kiln, the holds of the Host and the Abbey are as they were, and so is every number of a fight. (The Abbey has its own rule since the afternoon of the same day: docs/danger.md.) It is written in `archetypes.ts` (`fightsOf`), `alone.ts`, `cell.ts`, `open.ts` and `author.ts`, and in `scenes.ts` and `finds/fights.ts` on the server. It happens when a plan is unpacked, so an older bake gives the same world. `openAlone.test.ts` watches over it.

## What it does

The same player as in the other three (`tests/bots/valeHour.ts`), dressed for the level at which one comes to a country, beside the first who has work there: half an hour, three seeds, on foot.

| country, level | warrior: deaths an hour, before | now | mage: before | now | quests an hour, both: before | now |
|---|---|---|---|---|---|---|
| Skerrow, 16 | 0.0 | **0.0** | 6.0 | **0.0** | 13.0 | 13.0 |
| The Dawnreach, 18 | 7.3 | **0.0** | 16.7 | **2.7** | 6.3 | 11.7 |
| The Highmarch, 20 | 7.3 | **1.3** | 22.7 | **3.3** | 6.0 | 9.3 |
| The Amberveldt, 24 | 6.7 | **0.7** | 6.7 | **0.7** | 6.7 | 8.7 |
| Jadewater, 26 | 1.3 | **0.7** | 10.7 | **1.3** | 5.3 | 6.0 |
| Sunscar, 28 | 5.3 | **0.0** | 7.3 | **0.0** | 8.0 | 10.0 |
| Frostmere, 30 | 1.3 | **0.0** | 6.0 | **1.3** | 9.7 | 8.3 |
| The Gloamwood, 35 | 2.0 | **1.3** | 4.7 | **0.0** | 8.0 | 8.0 |
| The Palewaste, 36 | 3.3 | **0.0** | 12.7 | **4.0** | 8.7 | 9.3 |
| The Cinderlands, 40 | 4.0 | **2.7** | 8.7 | **1.3** | 7.7 | 7.7 |
| Stormcrown, 42 | 1.3 | **2.0** | 4.7 | **3.3** | 3.0 | 3.0 |
| Wyrmspine, 45 | 6.0 | **0.7** | 9.3 | **0.0** | 6.7 | 8.0 |
| The Riven, 47 | 3.3 | **0.0** | 14.0 | **4.0** | 8.7 | 6.7 |
| all | 3.8 | 0.7 | 10.0 | 1.7 | 7.5 | 8.4 |

Nobody dies more than four times an hour any more; before, it was six and more in fifteen of twenty-six cases. He is no master and no beginner: he steps out of most things, sits down when he is hurt, and never runs away.

**Again on the evening of the 25th,** on plans of version 35, with pairs that let people pass standing apart as well: the warrior dies 0.6 times an hour, the mage 2.1 times, and both get 8.8 quests done. The hardest is the Riven for the mage, with 5.3; in Sunscar neither of them died.

**Not measured:** the ranger; the later hours of each country; two players together.
