# worldserver: a land that is only there where somebody is

What the `content`, `cities`, `worldview` and `beasts` streams need to know, and what was decided.

## The ground of a cell (shared, both sides)
`packages/shared/src/continent/ground.ts`. A cell is 64 m (`CELL_M`), numbered by `Math.floor(x / 64)`.

- `setCellSource((cx, cz) => ({ scatter, colliders }))`: the one hook for whoever knows what always stands in a cell. `content` sets it once, when the realm module is loaded, on both sides: `scatter` = trees and rocks minus what had to make way, `colliders` = the structures' colliders. Pure, same order every time. Without it: bare `cellScatter`.
- `cellGround(cx, cz)`: the cached answer. Collision and drawing both ask here, never `cellScatter`, so nobody can walk through a tree that is drawn, or run into one that is not.
- A collider belongs to the cell its middle lies in and may reach 60 m from there.

`packages/shared/src/continent/collision.ts`: `collisionForZone(CONTINENT)` returns a `LandCollision`. It sorts the cells into squares when somebody asks, forgets them when nobody has (`tidy`), and has two more doors:
- `warm(x, z, r, budget)`: work out at most `budget` cells around a place, nearest first. The server does it within a time budget per tick, the client one per frame (`game/landCollision.ts`).
- `put(key, { colliders, clears } | null)`: what changes while the game runs. `clears` are circles in which trees make way. Whoever puts what in which order does not matter: things are sorted by key.

Planting a cell costs 2 to 8 ms, and a hundred walkers need forty a second. So the server has a second thread for it (`server/src/world/aldermark/planter.ts`, started by the first order, one land more in memory): `hirePlanter(fn)` says who takes orders, `offerCell` is how the result comes back. The worker runs the same `cellGround`, so whatever sets the cell source has to be loaded there too: **import it in `planterWorker.ts`**. If the thread dies the simulation plants for itself. Whoever travels to a stone waits up to 1.5 s until the ground there is planted.

## Life in a cell (server)
`packages/server/src/sim/regions.ts`. A cell comes to life when a player comes within 92 m, and is put away 25 s after the last one has left (later if somebody is still fighting there). Three doors, all of them by zone, so that private copies of zones work the same way:

1. **Spawns, and people one can list** : `addLife(zone, { id, cell(cx, cz, zone), owns?(x, z) })`.
   `cell` returns `{ spawns, figures }` or null. A spawn is an `EnemySpawn` with a `key`, a figure is a `key` and a `make(zone)` that returns a `createNpc(...)` without adding it. Keys are unique within the cell and stable: by them the zone knows that this wolf was killed two minutes ago (`respawnMs` runs on while the cell is away, for named enemies as for all others). `owns` keeps the default wild population out.
   `inRegion('hollowdown', cell)` wraps a `cell` function that is only about one region.
2. **By hand** : `addCellHook(zone, { id, settle(zone, cx, cz), leave(zone, cx, cz) })`: called once when a cell has come to life and once when it is put away. `settle` comes after the spawns.
3. **When something changes** : `stir(zone, x, z, r)` asks the sources again for the cells that are alive there. Same keys stay, new ones appear, the rest goes (enemies in a fight finish it first).

Do it in `createWorld`, after `settleAldermark(zone)`.

`buildOn(zone, key, built | null)` in `sim/building.ts` does all that a new building needs on the server: `put`, `stir`, and people step out of the walls. Tell the clients in a message of your own **in the same tick** (`p.outbox` arrives before the snapshot); the client calls `landBuilt(key, built)` when it comes in.

Places enemies keep out of: `setSafe(zone, old, now)` in `sim/safe.ts`. `town: true` also means they do not look in. On the continent never edit `zone.safe` or a circle in it: replace.

Where nobody has written anything, `continent/wild.ts` lets something suitable roam, by region and level (`wildSpawns`, `wildLevel`, `wildGround`).

## What a tick looks at
Thousands of enemies exist around a hundred players, and most have nobody near. `zone.awake` (enemies) and `zone.lively` (everybody) are those a tick goes through; `systems/sleep.ts` fills and empties them. In all other zones they are simply `zone.enemies` and `zone.entities`. **A system that goes through everybody each tick takes these two**, not the full lists. Whoever does something to an enemy that may be asleep calls `rouse(zone, e)`; damage, auras, threat and death do. Beyond 52 m from every player calm enemies stand still.

Measured with `npx tsx tests/bots/aldermarkSim.ts 100 12000` (computing time, real land, wild population, 100 people walking all over the map): see the end of this file. `tests/bots/aldermark.ts` does the same over real sockets with prediction.

## Movement
`shared/src/movement.ts` and `flight.ts`. `MoveState.mode` is `ON_FOOT`, `SWIMMING` or `FLYING`.
- Water deeper than 1.3 m is swum in, on the surface, at 55 % of the pace; `flowX/flowZ` carry a swimmer along. Banks up to 0.6 m above the surface can be climbed out onto, however steep. Lava is waded through at 35 % and burns a tenth of all health every half second (`sim/systems/waters.ts`).
- `resolveCollisions(world, x, z, r, feet)`: with `feet`, whatever ends below is passed over. Only flight uses that.
- `EntityFull.alt`: height above the sea for whoever flies or swims; null or absent for everybody the ground carries.

## Waystones
Every site of kind `waystone`, `gate`, `capital`, `town`, `village` or `harbour` has one, in the middle unless `placeWaystone(id, { x, z, yaw })` says otherwise. Names: `nameSites({ id: 'Name' })`, `siteName(site)`. Saved in `characters.ways` (migration 013).

## Dev tools
`/fly` (or F4), `/goto <region or place>`, `/speed <times>`; as dev commands `fly`, `goto`, `speed`.

A flight starts and ends on an exact movement command on both sides (`Prediction.ride`, `seq` in the dev command), so there is no correction when mounting. `mountUp`/`dismount` in `server/src/world/riding.ts` are what a real flying mount would call later; `mount` in `EntityFull.meta` is the body, seated in `client/src/game/Actors.ts`. No casting, no channelling, no auto-attack in the saddle; enemies ignore whoever is more than 14 m up. Above 160 m or faster than 55 m/s nothing on the ground is brought to life.

## Decisions
- The way out of Briarvale is Carter Bram's coach. It ends at `briarvale_gate`; without a continent it goes to the old frontier as before. Dawnhold has a marshal who takes people to the frontier zone, and the frontier's Dawnhold a carter who takes them back.
- The dead wake up at the nearest waystone they know, or at the gate if they know none.
- A waystone knows whoever comes within 9 m, on foot or low in the air.
- Somebody who logs out in the air stands on the ground below when they come back. Mounts are not saved.
- Coming near is enough to plant, not to populate: cells are populated 92 m around a player.

## Not done
- Nobody can swim under a bridge: the land raises the ground there.
- Who was killed when is forgotten when the server restarts, for named enemies too.
- There is no swimming animation: what shows above the water is head and shoulders, and that looks right; from below it does not.
