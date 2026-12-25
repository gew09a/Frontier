# Settlements

On the continent people decide where cities stand. Whatever is done in the country of a settlement (fights, quests, notices, new ground, deliveries) makes it grow, from a campfire to a metropolis; more different people count for more. Somebody can claim it, tax it, build in it and lose it again. The nine nodes of the old frontier are a system of their own and stay as they were.

## Trying it out

With dev commands on, in the chat (Enter), one after the other:

| Type | What happens |
|---|---|
| `/town goto Harrowcote` | You stand at a founding site in Hollowdown. `/town goto` alone goes to the nearest one |
| `/town stage 3`, then 4, 5, 6, 7 | It is a hamlet, a village, a town, a city, a metropolis. `/town stage 0` clears it away |
| `/town activity 200` | As if you had fought and run errands around it for an hour |
| `/coins 200000` | 20 gold in your purse |
| `/town claim` | It is yours. Or by the rules: `/town standing 200`, then **U**, *Take it on* |
| `/town found` | A camp right where you stand. By the rules: **U** on free ground, 60 silver and a name |
| `/town treasury 500000`, `/town finish` | Money to build with, and whatever is being built is done |
| `/town days 40` | Forty days nobody comes: bills, decay, people leaving |
| `/town raid` | Raiders on the road |

**U** is the book of the place you are in, **M** shows all of them and how far their country goes, the notice board on the square has work.

## How it plays

| Stage | Points | What is there |
|---|---|---|
| 1 Campfire, 2 Camp | 20, 90 | a fire that stays lit; tents, a crier, a notice board, a pedlar |
| 3 Hamlet | 240 | about 8 houses, a waystone to wake up at, a well. Can be claimed |
| 4 Village | 1 500 | about 24 houses, inn, guards at every way in |
| 5 Town | 8 000 | streets paved, a palisade, a hall with a belfry, harbour where there is water |
| 6 City | 90 000 | stone wall outside the old palisade, towers, cobbles, a minster over the roofs, two hundred metres across and more |
| 7 Metropolis | 500 000 | the same in white and gold, a great tower beside the minster, houses of five storeys round the market, great gates, a great spire if somebody builds one |

One person alone has a hamlet within the hour, a village in a few evenings and a town in some weeks. Five make a town in three evenings. Fifty need a week and a half for a metropolis. (`packages/shared/test/settlements.test.ts` simulates exactly this.)

* **Where:** at the land's founding sites (`Site.kind === 'founding'`, 32 of them) a settlement begins by itself as soon as enough happens around it. Anywhere else for 60 silver, with a charter: U on free ground. The ground must be dry, not too steep, off the land's roads by a little, and some way from the land's towns and from other settlements (`founding.ts`, `canFound`; the window asks the same function).
* **What counts:** `ACTIVITY` in `growth.ts`. Everybody's day counts in full for the first 300 points, then half, a quarter, a tenth. Every further person of the last week makes all points count for 12% more, up to 2.5 times. Enemies far below one's level count a tenth.
* **Forgetting:** a place wants a number of points a day (`lively`). With less it loses up to 3% a day, and a stage once it is below 80% of what the stage took. A village that nobody visits is a hamlet after a week or two and gone after months.
* **Neighbours:** two places of a size need a distance (`apart`), measured in metres of easy going, not as the crow flies. The smaller of a pair is held down; half of what it cannot use goes to the bigger one.
* **Country:** every spot belongs to the settlement it is nearest to on foot, measured against its size: far along roads and valleys, hardly across rivers, not over ridges. It is never a circle (`travel.ts`, `influence.ts`). M shows the borders.
* **Running one:** claiming takes 150 points earned there and coins; a founder has the first word for two weeks and pays nothing. The steward sets the name, taxes (0 to 20%), what is built and where, what the place is known for, and names two helpers, who may do everything that can be undone. One place per character.
* **Money:** taxes from residents, a share of whatever its merchants and coaches sell, gifts. Upkeep every day. Unpaid for 3 days: doors close. For 8: the place runs itself again. A steward who is not seen for 30 days has left (a word in the news after 21).
* **Buildings** (`buildings.ts`): 18, each does something: trade, trainers, bank, rest, blessings, coaches, ships, better notices, growth, defence, one more work at a time. While nobody runs a place its people put up well, inn, market and palisade themselves.
* **Known for** (`policies.ts`): trade, arms, faith, lore, three steps each, small boons for everybody in its country.
* **Citizens:** one home for everybody: there they wake up after dying (within 1.8 km) and sleep best.
* **Notices** (`tasks.ts`): 3 to 7 repeatable tasks per place, new ones every four hours, the same for everybody: cull, hunt, scout, patrol, deliver.
* **Raids** (`raid.ts` on the server): off. `/town raid` calls one, `TOWN_RAIDS=1` lets them come by themselves where people are. Waves come in by a road; if they are not driven off within nine minutes, a building or two has to be mended and a tenth of the treasury is gone. A real siege of a settlement can begin where `startRaid` does and end where `endRaid` does.

## Where things are

**`packages/shared/src/settlements`** (import `@frontier/shared/settlements`, not the root: some names would clash). Pure rules, the same on both sides.

* `stages, growth, buildings, policies, founding, stewardship, tasks, names`: the rules above. A settlement is one plain `SettlementState`; functions change it or say why not.
* `plan.ts`: what a place may ever become, worked out once from its id, its spot and the ground, by the rules every town of the realm has (`shared/src/town`, in plain words `docs/TOWNS.md`): ways, everybody's plots, the steward's lots, and where fire, stone, board, well, statue, hall and stalls stand on the green. The first fire burns where the fountain will be; a farm of the hamlet lies on the ground of the plots it will be divided into. There are as many lots of each size as there have always been, from the same stages on.
* `layout.ts`: tells the town rules in plain answers what the place is today (`townInput`: stage, what stands on which lot, wall, fields, how people build here) and gives everything they put up its floor, its footing, its door. Whoever knows these answers can ask for a town: nothing else is needed.
* `before/`: how places were planned before that. Nothing is built after it any more. An old save knows its buildings by the lots of that plan, and each comes to live on the nearest free lot of its size, once (`moveIn` in `stewardship.ts`; where the lots of the forty sites lay is written down in the server's `oldLots.ts`). `tests/integration/oldTowns.test.ts` does it with towns saved by the last version of that time.
* `planWithin` / `layoutWithin` do the same in slices of a few milliseconds (`more()` says whether there is time left). Always the same result, on server and client, to the last digit (`exact.ts`): `packages/server/test/settlementLayouts.test.ts` checks all sites at all stages (nothing in water, on roads, in streets or in other houses; every door can be walked to) and that one place at seven stages is one town.
* `cultures.ts`: ten building styles by region. The models are in `client/src/render/env/kit/city`.

**Server** (`packages/server/src/world/settlements`): `towns.ts` holds the state and is the only place that turns changes into news (`touch`, `resized`, `note`); `run.ts` is the zone system; `raise.ts` thinks them out in slices of a tick, puts the walls up in one (`putUp`), and in the next ones whoever stood there steps aside and the people come (`AFTER`); `people.ts` is a `LifeSource` like any other; `acts.ts` is what players do (every rule asked again), `counter.ts` talking and services, `work.ts` notices, `book.ts` what clients are told.

* `countDeed(zone, player, kind, at?, foe?)` is what anything calls that should make places grow. Kills, finished tales and discoveries do already; crafting can use `'craft'`.
* `boonsAt(zone, x, z)` says what the place whose country this is gives (coins, damage, experience, recovery).
* People of settlements are ordinary NPCs with `e.town` set. Merchants, trainers and innkeepers have a synthetic `person`, so the shops and windows of Briarvale work as they are.

**Saving:** `migrations/012_settlements.sql`, `db/settlements.ts`. Settlements go into the same write-behind as the map (`WorldStore.saveTowns`): one transaction with the characters whose coins paid for the change. Points and the clock may be five seconds old after a crash; claims, works, gifts and notices are stored right after the tick. JSON is checked when it is read; a bad row goes to `quarantine` and what people did there stays. No foreign keys on purpose: a deleted character must not keep the world from being saved.

**Client:** `game/townGround.ts` lays places out and hands the walls to `landBuilt`, `render/env/settlements/source.ts` turns layouts into models for the structure feed, `render/env/continent/streets.ts` lays their streets like those of every other town (`growTown`), `ui/windows/town/*` is the book, `ui/map/townPlan.ts` the plan in it, `ui/map/land/settlements.ts` the layer on the map. `state.towns` and `intents.civic` are all the HUD uses.

## Decisions

* **Points, not timers.** Nothing grows because time passes. Works do go on by the clock, and every point earned in the country takes 2.5 seconds off them.
* **What is not near anybody is not there.** The server lays a settlement out when somebody comes within 900 m, in slices of a tick. Its state lives on regardless.
* **The world clock is the clock.** Days of upkeep and absence pass while a server runs, like everything else in this world.
* **A home is a choice, a claim is a job.** Citizens have no duties and no vote.

## Adding something

* A building: one line in `buildings.ts` (kind, lot, cost, effect in words), its effect where it belongs, a model for a new `kind` in `kinds.ts` and the city kit. If somebody stands at its door: `AT` in `people.ts`.
* A style: `cultures.ts` and `STYLES` in the city kit.
* A notice: a kind in `tasks.ts`, its goal in `ui/logic/towns.ts`, its progress in `work.ts`.
* Pictures without a server: `/preview.html?mode=continent&city=<x>,<z>,<stage>&stand=green` (see `preview/city-mode.ts`).

## Not done

* Sieges of settlements, trade routes, guilds that run a place together, votes.
* Nothing fits other players' own houses yet; lots in the plan have names (`h1` …) that would do.
