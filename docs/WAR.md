# The land is taken: plan and contracts

The owner, 2026-12-23, after flying over the continent: "The world itself is good, but it feels empty. While it's not EMPTY, there doesn't seem to be much point in all of the locations. This is what needs the largest overhaul." "In the starter zones a lot of the quest objectives are RIGHT NEXT to the giver, so 75% of the world is never explored because there's no reason to. In general, there should be a quest to visit everywhere on the map." "Assume that the world will start in a state of 'taken over' by enemy forces. There should be camps, strongholds, etc strewn about the world. We also need our 'Mordor'-esque location where enemy actions derive from. Make the world feel alive." "Let's craft the world more to fill up all the dead space."

Decisions are ours until he reviews. Combat and talents are fine; do not touch them.

## Where we stand
`npx tsx scripts/realm/reasons.ts` measures it: in Hollowdown 40 % of the dry ground has anything at all within 100 m, and 56 % lies within 130 m of any quest goal. Five countries (amberveldt, frostmere, palewaste, wyrmspine, riven) have nothing but roaming enemies.
**Goal:** in every country at least 90 % within 100 m of something worth stopping for, at least 90 % within 130 m of a quest goal, no named area without a quest, median way from giver to goal 450 m or more on the continent and 160 m or more in Briarvale (640 m across).

## The story
**The Host** has taken the land; it happened within living memory, piecemeal, and the towns that are left stand because it is cheaper to tax them than to burn them. It is not evil weather: it is an occupation, with quartermasters, rotas, levies, deserters, informers, and people who do well out of it. It marches under a **white handprint on ash grey**. Its seat is **the Kiln**, a fortress city in the greatest caldera of the Cinderlands (the lava lake in the north-east), walls inside walls, forges that never go out, one road in. Whatever the Host does anywhere begins there: orders, armour, war parties. The Host's commanders answer to **the Potter**, whom few have seen. (Morghul, of the old frontier zone, was one of its marshals.) The existing stories of the countries stay true: the Host is the pressure from above that the towns arrange themselves with, not the answer to every question. Tone as in docs/BIG_WORLD.md: worn people, dry humour, concrete things; no prophecies, no dark lords monologuing.

## Holds: the pieces of the occupation (`packages/shared/src/war/`)
A **hold** is a place the Host has: `watch` (a beacon, 3 to 5 people), `camp` (tents, 6 to 12), `works` (quarry, tannery, timber yard, salt pan, mine, with forced labour), `toll` (a gate across a road), `fort` (palisade, 15 to 25, a captain), `stronghold` (one or two per country: walls, yards, 30 to 60, a warlord with mechanics; elites; for a careful player alone at the top of the country's levels, or a party), and `kiln` (once).
- Numbers: about 9 to 14 holds per country, 150 to 190 in all, spread so that they fill the gaps `reasons.ts` shows, along roads, at bridges, passes, springs, on founding sites and hills with a view.
- `HoldDef { id, region, kind, name, x, z, yaw, r, level, feeds: id[] }`: `feeds` is the chain of supply: Kiln → strongholds → forts → the rest.
- `HoldState { owner: 'host' | 'free', strength 0..3, since, held: 0..1 }`. **The world starts with every hold in the Host's hands.**
- Taking one: beat its captain and put out its fire (a thing one uses; kills around it weaken it first). Then it is free: prisoners go home, a few armed locals and a banner stand there, sometimes a merchant or a waystone; the watchers' smoke is gone from the sky. The Host sends somebody to take it back: soon and strong if its supply is intact, late and weak if the hold that feeds it is free. A stronghold taken frees the whole country's breath for days: fewer patrols, better prices, news everywhere.
- Between holds the Host moves: patrols on the roads, wagons with escorts from works to forts, war parties one can see marching to where they are going. Real when somebody is near, a sum when nobody is.
- Grip: per country the share of holds the Host has, weighted by kind. On the map, in the country's panel, in what people say.
- Saved in PostgreSQL (migration 014), fair after a restart, works in the sandbox without a database.

## Four streams. Nobody edits another's files
| Stream | Branch and worktree | Owns | Delivers |
|---|---|---|---|
| **war** | `war`, /tmp/w/war | `shared/src/war/{types,defs,rules,supply}.ts`, `protocol/war.ts`, `validation/war.ts`, `server/src/world/war/`, `client/src/ui/windows/war*`, `ui/map/` marks for holds, migration 014 | the living occupation: where the holds are, who has them, taking and losing, marches, wagons, war parties, grip, map, messages, saving, dev commands |
| **host** | `host`, /tmp/w/host | `shared/src/war/{layouts,people}.ts`, `client/src/render/env/kit/host/`, `client/src/render/env/continent/war/`, `client/src/render/characters/bodies/host/` | what it looks like and who stands in it: architecture of the Host, layouts for every kind of hold on real ground, ruined and freed versions, the Kiln, soldiers at every level, captains and warlords with mechanics, smoke and fires one sees from miles away |
| **places** | `places`, /tmp/w/places | `shared/src/finds/`, `server/src/world/finds/`, `client/src/render/env/continent/finds/`, `ui/windows/finds*`, migration 015 | the dead space between: discoveries with a point |
| **tales** | `tales`, /tmp/w/tales | `shared/src/realm/regions/*`, `shared/src/data/tales.ts`, `shared/src/vale/*` (people, wild, layout, things), `shared/src/data/{valeEnemies,goods,vendors}.ts`, `server/src/world/vale/`, `scripts/realm/` | a reason to go everywhere: Briarvale first |

Shared lines (one line per stream, at the end of the list): the unions in `protocol.ts` and `validation.ts`, `shared/src/index.ts`, `server/src/server.ts`, `sim/tick.ts`, `ui/index.ts`, `State.ts`. The framework in `shared/src/realm/*.ts` (not regions) belongs to **places** if a fix is needed: say so to the coordinator.

### Contracts between them
- **war → all**: `HOLDS: readonly HoldDef[]` (pure, from the land's sites and the gaps), `holdsAt(cx, cz)`, on the server `holdOwner(id)`, on the client `state.war.holds`. First commit within the first half hour: types and a complete list of holds with names, kinds, levels and spots, so that host can build and tales can send people there. Spots do not move after that without telling the coordinator.
- **host → war**: `holdLayout(def, owner, strength): { structures, scatterCleared, spawns, things, people }`, pure and the same on both sides, colliders through the existing footprints; `HOST_ENEMIES` registered in ENEMIES. war calls it through the cell sources of docs/worldserver.md and `buildOn`.
- **tales → war**: goals `{ t: 'hold', id }` (freed, by whoever, while the quest is open, or already free) and `{ t: 'enter', area | hold }`. war implements crediting them.
- **places → tales**: `FINDS` with ids; goal `{ t: 'find', id }`. places implements crediting.
- **Everybody**: safe ground, hubs, quest areas and named spots of the regions stay free: ask `realmCell`, `planOf(region).places` and `settlementCell`. Order of precedence: regions' plans, holds, settlements' founding sites (occupied by a camp of the Host until it is freed), finds.

## Rules for everybody
As in docs/BIG_WORLD.md and AGENTS.md: own worktree only, `/tmp/bin/commit "message"` often, `/tmp/bin/quick` for jobs under a minute, `/tmp/bin/heavy` for the rest (two CPU cores for all; pictures: `heavy flock /tmp/pw.lock ...`, vite inside the job, stopped at its end), no whole test suites and no Playwright specs, never message the owner, no agents of your own, no edits to STATUS/PLAN/SPEC/README, nothing copied from other games, no place is a circle. The land (land.bin) is frozen. Merge-ready first, polish later: tell the coordinator the hash with merge hints in under 200 words, and go on.
