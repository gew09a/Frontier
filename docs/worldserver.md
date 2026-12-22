# worldserver: a land that is only there where somebody is

What the `content`, `cities`, `worldview` and `beasts` streams need to know, and what was decided.

## The ground of a cell (shared, both sides)
`packages/shared/src/continent/ground.ts`. A cell is 64 m (`CELL_M`), numbered by `Math.floor(x / 64)`.

- `setCellSource((cx, cz) => ({ scatter, colliders }))`: the one hook for whoever knows what always stands in a cell. `content` sets it once, when the realm module is loaded, on both sides: `scatter` = trees and rocks minus what had to make way, `colliders` = the structures' colliders. Pure, same order every time. Without it: bare `cellScatter`.
- `cellGround(cx, cz)`: the cached answer. Collision and drawing both ask here, never `cellScatter`, so nobody can walk through a tree that is drawn, or run into one that is not.
- A collider belongs to the cell its middle lies in and may reach 60 m from there.

`packages/shared/src/continent/collision.ts`: `collisionForZone(CONTINENT)` returns a `LandCollision`. It sorts the cells into squares when somebody asks, forgets them when nobody has (`tidy`), and has two more doors:
- `warm(x, z, r, budget)`: work out at most `budget` cells around a place, nearest first. The server does it within a time budget per tick, the client should do it while there is time in a frame.
- `put(key, { colliders, clears } | null)`: what changes while the game runs. `clears` are circles in which trees make way. Whoever puts what in which order does not matter: things are sorted by key.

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

## Movement
`shared/src/movement.ts` and `flight.ts`. `MoveState.mode` is `ON_FOOT`, `SWIMMING` or `FLYING`.
- Water deeper than 1.3 m is swum in, on the surface, at 55 % of the pace; `flowX/flowZ` carry a swimmer along. Banks up to 0.6 m above the surface can be climbed out onto, however steep. Lava is waded through at 35 % and burns a tenth of all health every half second (`sim/systems/waters.ts`).
- `resolveCollisions(world, x, z, r, feet)`: with `feet`, whatever ends below is passed over. Only flight uses that.
- `EntityFull.alt`: height above the sea for whoever flies or swims; null or absent for everybody the ground carries.

## Waystones
Every site of kind `waystone`, `gate`, `capital`, `town`, `village` or `harbour` has one, in the middle unless `placeWaystone(id, { x, z, yaw })` says otherwise. Names: `nameSites({ id: 'Name' })`, `siteName(site)`. Saved in `characters.ways` (migration 013).

## Dev tools
`/fly` (or F4), `/goto <region or place>`, `/speed <times>`; as dev commands `fly`, `goto`, `speed`.
