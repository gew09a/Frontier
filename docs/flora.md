# Flora: what grows and lies about on the continent

Interface first; the models behind it are being made. Names and sizes below are settled.

- `shared/src/continent/growth.ts`: `GROWTH[kind]` = collider radius and height at scale 1, spacing, steepest slope, depth of water. `BIOME_GROWTH[biome]` = which kinds, odds, scales, how many per 64 m cell, and sets (a dead dragon, a stone circle).
- `shared/src/continent/growthCell.ts`: `growCell(land, cx, cz, clear?)` plants one cell. **`worldgen`: `scatter: (cx, cz) => growCell(land, cx, cz, clear)` is all there is to do.** Any `Land` will do; seamless across cells; 1 to 8 ms a cell.
- `client/src/render/env/kit/biomes/`: `GROWTH_KIT[kind]` and `DRESS_KIT[kind]` with `variants` and `build(variant, level)`; level 0 near, 1 far, 2 horizon. Variant = `seed % variants`, instance scale = `s`. The same entries are in `KIT` (structures.ts), so `createWorldBatch` takes them as they are.
- `dressCell(land, cx, cz, props)` deals out the small things without colliders (`BIOME_DRESS`), `BIOME_COVER` says what covers the ground, how thick and in which colours.
