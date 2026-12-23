# The land

The Aldermark is made offline by `scripts/worldgen/` and read by `packages/shared/src/continent/land/`.

## Using it
- Server: `installRealLand()` from `packages/server/src/world/land.ts`, once, before a zone opens. `readLand()` gives one without installing it (tests).
- Client: `await ensureLand()` from `packages/client/src/net/land.ts`. No DOM in it: a Web Worker can call it and has a land of its own.
- After that everything in `continent/index.ts` answers from the real land; until then from the made-up one. `theLand()` hands out the whole object: `rivers`, `lakes`, `roads`, `sampleGrid`.
- The ground is piecewise linear on a grid of `GROUND_CELL` = 2 m, cells split along (0,0)-(1,1) as in `heightfield.ts`. A mesh with those corners is what feet walk on.
- `sampleGrid(x0, z0, step, n, out)`: step 2 or 4 on even corners gives the walked ground. Step 8 and more leaves out what one cannot see from afar and bakes no tiles.
- Water: `river` points carry level and half width, always downhill; two points with a steep drop between them are a fall. Standing water: `WaterAt.level`, one level per lake.
- Bridges: the ground itself is raised to the deck in a strip as wide as the road (`Site.level`, `yaw`, `r` = half its length). Whoever draws bridges covers that strip; water runs on beneath in the river's line.
- Fords: the road dips 0.3 m under water.
- `Site.name` is there for everything but bridges, waystones and foundings. The order of `sites` never changes for a given land; ids are stable.

## Making it
`python3 scripts/worldgen/make.py [step]` (numpy, OpenCV, gcc). Steps: `grow`, `water`, `people`, `pack`, `pictures`; naming one redoes the work from there on. Work in progress is kept in `/tmp/worldgen-cache`, pictures go to `/tmp/w-logs/worldgen`.
