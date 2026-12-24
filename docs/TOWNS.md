# How a town is made

Nobody draws a town. It follows from a few answers and from the ground it stands on, and the same answers always give the same town, stone by stone, on the server and on every screen. The code is `packages/shared/src/town/`; the numbers named here stand at the top of its files.

**What is asked** (`TownInput`): where, how large it is now and how large it may ever become, which country it lies in (what people build with and put between their gardens), what has to stand there (an inn, a smith, a chapel, nine cottages), and whether it has a wall. **What is not asked:** where anything goes. That is what the rules are for.

## 1. Streets first (`streets.ts`)
- The roads that come in run on through the town. The two that are most nearly one road become the main street; a third one ends at the market place. Where too few roads come in, people have trodden one themselves, the easiest way, in the widest gap.
- Two gardens behind every main street another street runs along with it and bends where it bends. Side streets lead from one to the other like the rungs of a ladder, never one straight opposite the other. So every street comes out somewhere, and between them lie blocks a house can stand round. No chessboard, no ring road.
- No street goes through water, up a slope a cart could not climb, or across somebody else's grave.

| | carriageway | pavement on each side |
|---|---|---|
| main street | 6 m or a little more | 2 m |
| side street | 4.6 m | 1.25 m |
| lane | 2.9 m | none |

## 2. What a street is made of (`surface.ts`)
A carriageway a hand higher in its middle than at its edge, a gutter of flat stones, a kerb of single stones, a raised pavement of slabs laid along the kerb. Where two streets meet, the kerbs go round the corner in one bow, a band of slabs leads across, and where a lane or a yard comes out the kerb is low enough for a cart. Feet and pictures ask the same function, so one walks on what one sees.

Nothing ever stands on a carriageway or in the way on a pavement. Lamps stand at the kerb, now on this side and now on the other, always the same way apart.

## 3. The market place (`market.ts`)
Beside the main street, not in it: where that is straightest and the ground most level. It has a paving of its own (fields of small stones between bands of slabs, a border along the houses), and an order: what the town is proud of stands towards the street in a ring of stone; stalls stand back to back in rows with an aisle between them; trees grow out of stone rings in the corners with benches round them; the well is where the houses are. Posts keep the carts out. Hall, inn, store and storehouse have the plots round it.

## 4. Plots (`plots.ts`)
- Along every side of every street the ground is cut into plots, front to the pavement, as deep as half the block; neighbours share one fence.
- Those whose place matters choose first: the hall and the inn at the market, the smith on the way in, the stables and the watch by the gate, the chapel in a side street where there is room for the dead. Then houses, narrow ones on the main street, wide ones further out.
- What is left over between two gardens goes to whoever can reach it. What nobody can reach grows trees and bushes. A plot in which nobody lives yet is an orchard, beds in rows, or hay.

## 5. What stands on a plot (`furnish.ts`)
- **On the main street** houses stand wall to wall, front parallel to the street, one step from the pavement; over the alley between two of them an arch, or a gate to the yard.
- **Further out** a house stands back behind a wall or a hedge with a gate, a path of slabs to the door, flowers under the windows, sometimes a tree.
- **Behind the house** comes the yard (rain barrel, wood, a bench), and behind the yard the garden, on both sides of a path: beds, beans, fruit trees, hens, a sty, a shed, washing, herbs, cold frames, pears along the wall. Every household has a different choice of them, first of all what feeds it.
- **A trade** has a yard with what the trade is done with: the smith's anvil and coal, a paddock behind the stables, straw men behind the armoury, graves and yews round the chapel.
- Every house stands on a foundation that takes up the slope, never lower than the pavement, with steps where the door ends up above the street.
- A sign hangs only where somebody sells. Most doors are shut; open are the inn, the shops, whoever teaches something, and the places a tale leads to.

## 6. Wall and gates, and what lies outside
The wall goes round whatever stands there at that time, straight from one back fence to the next, with a gate wherever a main street goes through, a signpost and the watch beside it. Beyond the gate the street is the road it was before. Outside lie the fields side by side, and the mill where the wind is.

## 7. How a town grows
The plan is drawn once, for the largest the place may ever become, and says of every street and every plot from which stage on it is there. So a later stage always contains the earlier one: houses stay where they are and get better, tracks become streets, gaps fill up.

| stage | streets | houses |
|---|---|---|
| 1, 2 camp | one track, a fire | tents |
| 3 hamlet | one road, trodden | up to 9 cottages with large gardens |
| 4 village | gravel on the main street, the first lanes, a green with a well | up to 24 |
| 5 town | paving, kerbs, pavements, a market place, the first streets behind; a wall | up to 62, wall to wall on the main street |
| 6 city | a second row of streets, lanes paved as well | up to 150 |
| 7 metropolis | a third row | as many as there are plots |

## 8. What has to be true (`check.ts`)
Of a hundred towns nobody has ever seen, on made-up hills and lakes, and of every town in the game: nothing on carriageway or pavement but what belongs there; every door and every gate can be reached on foot from the market place; no house in another, no tree through a roof, nothing in a wall; no plot with nothing on it; no house on a cliff or in the water; no street that leads nowhere. `packages/shared/test/town.test.ts`.

## Changing something
A rule changes all towns at once, and that is the point. After changing one: raise `TOWN_VERSION` in `realm/bake.ts`, run `npx tsx scripts/realm/bake.ts`, look at Wethercross and at one steep town, run the test. A new thing for gardens or streets needs a footprint in `town/kinds.ts`, a model in `client/src/render/env/kit/town/bits.ts`, and a line in `furnish.ts` that says who has one.
