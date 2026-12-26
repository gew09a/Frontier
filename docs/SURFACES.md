# Surfaces: how water, lava, roads and rock lie in the land

One page for whoever wants to add a bank, a seam or a kind of stone. The shape of the land is made elsewhere (`docs/worldgen.md`); here is only how it looks. Nothing here changes a height: the server and the feet of the players never hear of it.

## What there is

| What one sees | Where it is made |
|---|---|
| The paint of the ground: soil, shingle, scree, basalt, rock, roads | `continent/ground.ts`, one shader for all countries |
| What every corner of the ground knows about its surroundings | `aBank` in `continent/build.ts`, worked out by the helper thread |
| Stones, plates and dry walls along lines and under walls (reeds and pebbles at the water: `patch.ts`) | `continent/banks.ts`, called by `workshop.ts` for each cell |
| Models of those stones | `kit/biomes/burnt.ts` (lava), `laid.ts` (walls, fallen blocks), `small.ts` |
| Lava: streams, falls, fans, the rocks at both ends, smoke | `continent/lava.ts`; how molten rock is painted: `melt.ts` |
| Rivers near by (on the grid of the land) and all standing water | `build.ts` (`pool`), painted by `water.ts` |
| Rivers from afar; waterfalls | `rivers.ts`; `falls.ts` |
| A line as rows, and where its real shore is | `flows.ts` (`flowOf`, `shoresOf`, `falling`) |
| Where people walk | `ways.ts` makes a picture of it, `ground.ts` paints by it |
| What things that stand here have done to the ground: trodden, rubble, soot, drift | `wear.ts` works it out (helper thread), `wearNear.ts` holds the picture, `ground.ts` paints it, `cover.ts` thins and shortens the grass by it |
| What leans against walls and houses: drifts, dead leaves, nettles, ivy, stones, burnt beams | `skirts.ts`; models in `kit/biomes/gathered.ts` |
| The floor of a wood, and its edge | the paint: `WOOD_FLOOR` in `ground.ts`; ferns, high grass and litter: `patch.ts`; bushes: `thickets.ts` |

All paths are under `packages/client/src/render/env/`.

## What the lines say

A `RiverLine` (`packages/shared/src/continent/api.ts`) has a `head`, a `mouth`, and for every point `level`, `half`, `bedL`, `bedR`, `deep`, `bank`, `crust`. `half` is the widest the surface can get. The shore is where the ground comes up through `level`, so ask `shoresOf`, never `half`.

## Adding a seam

1. **Let the ground know.** `aBank` has four numbers per corner: `x` how near lava is, `y` how near running water is, `z` how much of a wall stands over it, `w` is free. Each is 1 at the thing itself and 0 at its reach (`BANKS_M`, `FOOT_M`). Fill a new one in `build.ts` beside `brinks` and `feet`. Work in metres, not in squares, or it changes with the distance. Whatever looks beyond the chunk needs the squares around it (`PAD`), or two chunks will not agree at their border.
2. **Paint a band.** In `ground.ts` the order is: country, lava, water, foot of walls, rock, road, feet, wet. Take a second picture (`groundFlat`, or `groundRound` where `bank` is true), a share from 0 to 1, and lay it over with `surfEdge` and `surfOver`. Always add slow noise (`wide`, `n`, `drift`) to the distance before it becomes a share: a band of even width is a brush stroke.
3. **Put something on both sides of it.** Bands alone look painted on. A row in `banks.ts` costs no draw call and no collider. Dice only with `roll` on numbers of the place, so that everybody sees the same stone.
4. **Keep the grass away**, if it has to: `patch.ts` reads the same `aBank`.

## What stands here, and the ground it stands on

Nobody places worn ground. `wear.ts` has one table, `TRACES`, that says what a kind leaves behind: `front` (a worn place before its door), `round`, `through` (a gate), `leads` (people go from here to the next road, and a path is worn there), `fire` and `camp` (whatever belongs to a fire gets a track to it), `rubble`, `soot`, `lee` (the wind lays something down behind it). It is matched by name, later lines over earlier ones, and holds for the plans, the settlements, the finds and the Host's holds alike, because it asks `structureFeed`. A new kind usually has a trace already, by its name; if not, give it one there and nowhere else.

- The picture holds slopes and no shapes. Where the edge runs is decided by noise in the shader, the same noise in `ground.ts` (`TREAD`) and in `cover.ts`: whoever changes the one changes the other, or grass stands on bare earth.
- What it is made of is the country's: drifts are snow, sand, ash or leaves by what the ground has there, trodden earth is `landDirt`.
- It reaches 190 m round the player and is made again when he has gone 56 m or something was built. All of it happens in the helper thread; this side only writes down what stands there.
- No discs. `test/wear.test.ts` measures the rim of a fire's place: it has to be half as far again one way as another.

## Adding a stone

A builder in `kit/biomes`, its name in `DressKind`, its entry in the kit. What lies about stays under 2.3 m, 900 triangles near by, 280 from afar and 100 on the horizon (`flora.test.ts`). One walks through it, so nothing higher than a hip belongs where people go. What is as large as a tree is growth and has its own family.

## Rules that have cost us something

- **Ask the rounded slope which way a wall looks, not the triangle.** Neighbouring triangles answer differently, and the picture jumps between them: that was the sawtooth.
- **Rock begins where nobody can stand**, at a slope of 0.84. Whoever moves the one limit moves the other.
- **No sheet between two levels.** Where water or lava drops, it leaves the grid and gets a skin that lies on the rock (`falls.ts`, `cling` in `lava.ts`).
- **No line begins or ends in the open.** Both ends go into something: under rocks, into the sea, under a crust.
- **Glow only where it is hot.** Within 15 m of living lava trees and boulders are `WARM_KIT`; everywhere else what burnt is black.
- **What stands still and what drifts are two things.** Lava along the bank is painted by its place in the world, the rafts by how far they have come (`run`). Mixed up, the pattern is torn when the stream bends.
- **The helper thread knows no page.** `build.ts`, `banks.ts` and `flows.ts` may not import a material.
- **Nothing is worked out in the middle of a picture.** Heavy work goes to the helper thread or into steps with `work(until)`.

## Looking at it

`packages/client/preview.html?mode=continent&x=&z=&yaw=&h=&pitch=&t=`: `t` 0.5 is noon, 0.79 dusk, 0.95 night; `look=p` is Rich. Look from the height of a man and from a hill, by day and at night, and in both world styles. A seam is good when one cannot say where it is.
