# When the land changes: everything on it goes along

    npx tsx scripts/settle.ts <country ...|all> [--since <commit>] [--afresh] [--walls] [--list <file>] [--jobs <n>] [--no-ways]

One command after every change of `packages/shared/assets/continent`. Name the countries whose land has changed, or say `all`. What stands well
stays to the millimetre; what does not goes to the nearest spot that suits it, with its name, its number, its story and its level. A second run
changes nothing. At the end comes a list: what has moved and how far (held against `--since`, the last commit if left out), and what has found no
place and why. When a country's land comes in several attempts, add `--since big --afresh`: holds, finds and veins then begin where they lay in
`big`, and do not carry the detours of the last attempt with them. Exit code 1 as long as there is something of the second kind. Then commit what it has written, and run the tests below.

## The order, and why
Its steps depend on each other: nothing is built beside a find, no find lies beside a building, a hold keeps away from a village. So they take
turns until a round changes nothing (two rounds as a rule, six at most; then somebody pushes somebody else to and fro, and the list says so).

| Step | Script | Writes | What moves, and how |
|---|---|---|---|
| 1 | `settle/pins.ts` | `shared/src/realm/pins.ts` | **Stand-ins**: a country counts on four camps, four ruins, four landmarks and so on (`PROMISED` in `realm/ground.ts`); where the land has fewer, one is found "as far as possible from all others". One landmark that moves would send all of them across the country, and with them every place that lies by one. So they are written down, and only move when their own ground has become bad. **Places** whose rule leads to where nobody gets on foot are pinned to the nearest spot with room round it. As long as the ground by its landmark is any good a place stays there, however crooked the way |
| 2 | `realm/bake.ts` | `shared/assets/realm/` | **Plans**: hubs, areas, camps, people, things, packs, patrols, tracks. Their authors write no coordinates, so they find their places by themselves. Baked are the countries whose land, pins, holds or finds have changed, or a neighbour's just over the border. With them, in `spots/`, where one is met on the ways of a country |
| 3 | `settle/holds.ts` | `shared/src/war/defs.ts` | **Holds of the Host**: one on a founding site goes where the site is, a toll along its road, every other to the nearest ground that carries it. None may see whoever is on a page of a thread and more than three levels below it, eight metres beside his arrow (`settle/threads.ts`). Only x, z and the way it looks change in its line |
| 4 | `finds/lay.ts --keep` | `shared/src/finds/spots.ts` | **Finds**: first a few steps aside, with the test's own questions; then the nearest spot of the right kind within one level. A map keeps its hole. New ones are only laid when less than nine tenths of the country have a reason |
| 5 | `crafts/lay.ts` | `shared/src/crafts/spots.ts` | **Veins**, where the country has any. Briarvale's never |
| 6 | `war/ways.ts` | `shared/assets/war/ways.json` | **Ways of the Host** and beside the roads, all of them, once at the end: two minutes. `--no-ways` leaves them out while one is trying things |
| 7 | `settle/who.ts`, `realm/check.ts`, `realm/ways.ts`, `settle/towns.ts`, `settle/order.ts`, `finds/cover.ts` | nothing | **Looking at it**: who cannot be reached, what the region's check says, whether everybody who is walked home finds a way, whether a founded town has a door nobody gets to, between whom a wall stands, and whether nine tenths of the country have something within 100 m |

Holds and finds of **all** countries are looked at, whichever are named: the ground changes up to 170 m beyond a border.

The ways of the Host begin and end before the doors of its holds and go round its walls; where the door lies in the lee of a cliff and there is no
other way, the script says "over their own ground".

Encounters, the wild layers of enemies, small things and planting are worked out from land and plan when somebody comes near, and need no step. Under the rule
for walls the plan also says where the wild ones would stand on tops nobody gets up to (`realm/aloft.ts`), and there nobody stands.

## The rule for walls
A country gets it with its new shape: the list `STAGES` in `scripts/worldgen/sculpt.py`; the first step brings it over into `SHAPED` in `pins.ts`. A country
that keeps its old land gets it with `--walls`. There
nothing is laid where one does not get on foot from the town over ground under 0.84 and back again (`shared/src/realm/foot.ts`; asked of the land
itself, two metres by two; lava and deep sea are shut, roads and bridges open, a river can be swum). The Host marches by the same rule. Everywhere else the old
questions are asked, so that nothing moves there before its time.

Whether feet are held to the rule in the game itself is another list, `WALLED` in `shared/src/continent/walls.ts`. The order is: new land, this command, and
when its list names nobody who is out of reach any more, the country's line in `WALLED`.

`npx tsx scripts/settle/who.ts <country>` says who would be out of reach in any country, before it has its new shape: three seconds, land only. `npx tsx
scripts/reach.ts <country>` is the audit with real feet, houses and seconds; the last word belongs to that one. `npx tsx scripts/realm/map.ts
<country> <file.png> --feet` draws it: blue lies what nobody gets to, pink dots are finds that lie there.
`npx tsx scripts/settle/moved.ts <commit> <country ...>` gives the list alone.

Then real feet go to everything (`settle/judge.ts`, the audit of `scripts/reach.ts`). A find they do not get to lies elsewhere in the next round; where an enemy, a person or a thing
was out of their reach, the spot goes into `SHUNNED` (`pins.ts`), and the plan lays nothing there again. `--afresh` forgets the shunned spots of the named countries.

**The arrow on the map** has to know a way to every place from every settlement within a kilometre. On old land that has got walls none may be 1.6 times as long as it was; on
land made anew one of them is at most twice the straight line, or two minutes (`settle/arrow.ts`). When places are driven far from their landmarks, look at the arrow first: twice it
was the arrow that was wrong (streets that bend, passes narrower than two of its squares), and not the land.

On a machine of GitHub's the command takes 10 to 20 minutes with `--jobs 4`. There is no `big` there: leave out `--since` and `--afresh`, and make the list here afterwards with `settle/moved.ts big <country ...>`.

**Do the places follow each other?** `npx tsx scripts/settle/order.ts <country>` lists them by level, with the seconds on foot from the nearest settlement and from the last place, and every errand with a long
stretch. `LEFT` stands before two who send people to each other round a wall (180 s and more for what is under 110 s straight), with the spot where a pass would help most: that goes to whoever makes the land. Where the author has a thread of pages, put the
places in the order of the pages, 40 to 60 s from edge to edge, and ask him first what has to lie by what (water, a height, a free view). People who wait by a place (`spot` in people.ts) and the stones to wake up at stand on its side of the wall by themselves.

**A piece that is cut off** (more than four tenths of a hectare with nothing on it) gets a basket line and finds of its own when the country has too little to find. Ask the feet first: a lip one metre wide counts as shut here, and people get over it.

## What has to be done by hand
- **An author's sentence that has lost its meaning.** Places are said relative to others ("by Old Mother"). When earth moves a landmark on purpose, whatever lies
  by it goes along, and that may be wrong: the Cold Shoulder, "the side of her that faces the sea", went into the crater with her. Read the places
  in the list that have moved more than a hundred metres, and change `at:` in the country's `places.ts`.
- **The Kiln** (`war/layoutKiln.ts`) is written for its valley, metre by metre. The list says when one no longer gets in.
- **Caves** (`shared/src/caves/`): cut into one hill, in coordinates.
- **`server/src/world/settlements/oldLots.ts`** and everything else about saved towns stays as it is: it says where something once stood.
- Nothing for towns that players have built: a saved town says where its lots lay (`lay` in `shared/src/settlements/types.ts`), and at the first start on new land every building goes to
  the nearest free lot of its size (`moveAlong`), once, with a line in the log. For saves from before that was written down there is `landLots.ts`; on whose land such a save was made it
  works out by itself, or is told by `TOWNS_SAVED_ON=b61f596cd` or `78691067d`.
- A founding site, a town, a dungeon's door: those are the land's, `scripts/worldgen/sites.new.json`.
- What the list ends with.

## Tests that say whether it is right
`finds`, `path`, `warDefs`, `warWays`, `war`, `settlementLayouts`, `realmContent`, `realm`, `crafts` in `packages/server/test`.
