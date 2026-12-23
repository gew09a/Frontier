# Flora: what grows, lies about and has been built on the continent

Three kits, all made of painted polygons and leaf cards like the rest of the world, all drawn with the materials that were there before.

| | data (shared, the server walks round it too) | models (client) |
|---|---|---|
| Trees and rocks one bumps into | `continent/growth.ts`, `continent/growthCell.ts` | `render/env/kit/biomes/` |
| Small things and ground cover, no colliders | none; client only | `render/env/kit/biomes/table.ts`, `dressing.ts`, `cover.ts` |
| Buildings of six peoples, bridges, piers | `continent/places.ts` | `render/env/kit/places/` |

## Using it

- **Planting.** `growCell(land, cx, cz, clear?)` plants one cell of 64 m from `BIOME_GROWTH`. Any `GrowthLand` will do. Seamless across cells, the same on server and client, 1 to 8 ms a cell. `clear(x, z, r)` returns false where nothing may stand (roads, camps, towns).
- **Drawing.** `GROWTH_KIT[kind]` and `DRESS_KIT[kind]` are `{ variants, build(variant, level) }`. Level 0 is near, 1 far, 2 the horizon. Variant = `seed % variants`, instance scale = `s`. The same entries are in `KIT` (`structures.ts`), so `createWorldBatch` takes them as they are.
- **Distances.** `levelsOf(kind, s)` gives `[near, far]` in metres, by size: a birch turns into cards at 34 m, a sea stack is still a sea stack at 200 m. Do not use one distance for all.
- **Old kinds** (oak, fir, boulder ...) have only two levels of their own; `HOME_FAR[kind](v)` is their horizon.
- **Small things.** `dressCell(land, cx, cz, props)` lays them after the big ones, round trunks and away from paths. Draw to about 75 m, no colliders.
- **Ground cover.** `BIOME_COVER[biome]` says what, how many per 100 m², how large, which colours, how patchy. `coverProp(id)` is one tuft. `preview/wild-cover.ts` shows how patches are meant to fall.
- **Places.** `PLACE_FOOTPRINTS` are ordinary structure footprints, every front looks towards +z. `PLACE_LOOKS` has twelve ready places as `[kind, x, z, yaw, scale]`, the same shape as content's camps. `PLACE_SPAN` gives length, width and rise of bridges, piers and walks; their boards lie at y = 0 at both ends and they have no colliders, so whoever lays one says where people can walk.

## Rules the models keep

`test/flora.test.ts` and `test/places.test.ts` check all of these.

- Near up to about 3,000 triangles (giants 5,000, buildings 6,500), far up to about 550 (giants 750, buildings 1,300), horizon under 110.
- The trunk between knee and head is as thick as its collider.
- Old trees have no bough and no leaf below 5 m, so that the camera has room. What is lower than that is meant to be low (thorn, olive, cactus) and stands far apart.
- Tones of one crown stay close together. A tree in five greens looks like a salad.

## Painting

`Paint.bloom` gives the brightest parts of a card their own colour (petals, snow, embers); with it, `glow` lights only those. Nine new surfaces (`snow ice sand lava moss redrock salt scree mud`) and 21 new cards sit behind the old ones in `surfaces.ts`; the order matters, add at the end. The pictures come out of `scripts/surfaces/wild.py` (`python3 wild.py`, or `wild.py cards`). On the `lava` surface a glow of 0.02 to 0.18 lights only the cracks.

## Looking at it

    preview.html?mode=wild&b=jungle                       a country as the game plants it
    preview.html?mode=wild&b=badlands&set=dragon          with one of the sets in its middle
    preview.html?mode=wild&b=marsh&look=fen_village&z=17  a place in its country
    preview.html?mode=wild&list=redwood:0,redwood:1&level=0&gap=20&d=80&h=14&up=20    models in a row

## Trees and rocks

Radius and height at scale 1, `gap` to its own kind, metres.

| kind | r | h | gap | grows in |
|---|---|---|---|---|
| redwood | 2.2 | 56 | 9 | oldgrowth |
| mossoak | 1.15 | 24 | 9 | oldgrowth |
| chestnut | 1 | 24 | 6.6 | meadow, broadleaf |
| fieldelm | 0.7 | 16 | 8 | meadow, downs, steppe |
| poplar | 0.5 | 24 | 5 | meadow |
| hawthorn | 0.45 | 6.5 | 6 | downs |
| appletree | 0.4 | 6.4 | 6 | meadow |
| rowan | 0.32 | 8.5 | 6 | heath, alpine |
| mangrove | 1.5 | 11 | 6.5 | mangrove |
| bogcypress | 1.4 | 27 | 7 | marsh |
| seapine | 0.6 | 12 | 7 | beach, seacliff |
| spruce | 0.6 | 30 | 5.6 | conifer, taiga |
| larch | 0.6 | 25 | 6.4 | alpine, conifer |
| snowfir | 0.7 | 27 | 6.4 | taiga |
| tundrabirch | 0.35 | 5 | 5 | tundra |
| stormpine | 0.7 | 19 | 8 | scree, stormrock |
| olive | 0.8 | 8 | 7 | scrub, oasis |
| juniper | 0.6 | 7 | 6.5 | scrub, mesa |
| umbrella | 0.55 | 11 | 11 | savanna, oasis |
| bottletree | 1.9 | 16 | 13 | savanna |
| drythorn | 0.4 | 5.5 | 5.5 | steppe, scrub, savanna, dunes |
| saguaro | 0.45 | 7 | 5.5 | mesa |
| cactus | 1 | 3.6 | 4.5 | mesa |
| datepalm | 0.4 | 13 | 4.6 | oasis |
| shorepalm | 0.4 | 12 | 5 | mangrove, jungle |
| junglegiant | 2.3 | 46 | 10 | jungle |
| treefern | 0.36 | 6.5 | 4.4 | jungle |
| bamboo | 1.2 | 13 | 4.6 | jungle |
| figruin | 2.7 | 19 | 11 | jungle |
| gloamtree | 1.25 | 27 | 8 | gloam |
| blighttree | 0.9 | 14 | 8 | blight |
| burnttree | 0.6 | 15 | 6 | ashland, badlands |
| petrified | 1.4 | 7 | 7 | dunes, saltflat, badlands, rift |
| giantcap | 1.2 | 9.5 | 8 | gloam, blight |
| glowcap | 0.45 | 5.2 | 4 | gloam |
| stump | 1.7 | 2.4 | 6 | broadleaf, oldgrowth, marsh, gloam, blight, ashland |
| log | 1.3 | 1.4 | 6 | broadleaf, oldgrowth, marsh, mangrove, beach, conifer, jungle |
| crag | 2 | 5.5 | 7 | seacliff, alpine, tundra, scree, snowpeak, stormrock |
| tor | 2.5 | 5.4 | 10 | heath, steppe |
| menhir | 0.75 | 4.6 | 6 | downs, heath, steppe |
| snowrock | 1.6 | 2.6 | 6 | taiga, snowpeak |
| seastack | 4.4 | 21 | 15 | seacliff |
| basalt | 2.3 | 6.5 | 6.5 | ashland, lavafield, stormrock, rift |
| karst | 3.8 | 19 | 13 | jungle |
| mesarock | 2 | 4 | 7 | dunes, mesa, oasis, badlands |
| hoodoo | 1.8 | 10 | 9 | mesa, badlands |
| termite | 0.85 | 3.6 | 8 | savanna |
| iceblock | 1.7 | 3.2 | 6 | glacier, snowpeak |
| serac | 2.8 | 11 | 9 | glacier |
| saltpillar | 1.1 | 3 | 6 | saltflat |
| lavarock | 1.8 | 3 | 6 | ashland, lavafield |
| lavaspire | 1.5 | 9 | 11 | lavafield |
| crystal | 1.1 | 4.6 | 7 | stormrock, rift |
| riftrock | 1.9 | 12 | 10 | rift |
| fulgurite | 0.5 | 3.6 | 6 | stormrock, rift |
| coral | 0.9 | 1.8 | 3.2 | beach |
| dragonrib | 0.55 | 8.5 | 3 | badlands |
| dragonskull | 2.4 | 3.8 | 9 | sets only |
| vertebra | 0.95 | 1.7 | 3 | badlands |
| tusk | 0.4 | 3.8 | 5 | tundra, dunes, saltflat |

Sets (`GROWTH_SETS` in `growthCell.ts`): `dragon` (skull, spine and ribs one can walk under), `stonering`, `avenue`, `mammoths`, `rampart`.

## Places

| people | country | pieces |
|---|---|---|
| The drowned abbey | Hollowdown, the Sallowfen | abbey_front, abbey_wall, abbey_arch, abbey_pillar, abbey_tower, abbey_tomb, abbey_saint, fallen_bell |
| The buried kings | the Sunscar | tomb_gate, tomb_steps, tomb_wall, tomb_column, obelisk, tomb_guardian, colossus_head, mud_house, wind_tower, awning, cistern |
| The north, and the kingdom under the ice | the Highmarch, Frostmere, the Pale Waste | mead_hall, barrow_door, rune_stone, carved_post, hide_hut, frozen_wall, frozen_tower, ice_throne |
| Riders | the Amberveldt | yurt, rider_tent, wagon_house, horse_line, spirit_poles |
| On legs over the water | the Sallowfen | stilt_house, stilt_hut, net_rack, marsh_lantern, plank_walk |
| What the jungle has swallowed | Jadewater | temple_stair, temple_gate, temple_wall, temple_face, serpent_pillar, altar_stone, reed_hut |
| Under the great trees | the Elderwood | tree_house, root_house, living_arch, glow_post |
| Ways over things | anywhere | wood_bridge, stone_bridge, rope_bridge, long_pier |

A place is not a circle with things on it. `PLACE_LOOKS` lays them out as people would have: a nave with its tower beside it, a causeway to a tomb, huts along a boardwalk.

## Known to be weak

- Houses are solid: nobody can go inside, and the stairs of the tree house and the temple are for looking at.
- Coral and kelp have only been seen in shallow water, from above.
