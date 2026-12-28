# Models: everything that is built, out of carved parts

The owner has seen it and said yes (28 December: "MASSIVELY better"). Everything built is put together this way, in Briarvale and on the big land, for everybody but Potato and the old look (`look=classic`); `?models=0` in the address shows the old kind. People, beasts, trees and the land itself are not made this way, dungeons not yet.

## What there is

| | where |
|---|---|
| The fine forms, as numbers: what an axe, a chisel and thirty winters do to a block | `scripts/models/forms.py` |
| Light version, page, bake (Blender 5.3 as a Python module, Cycles on the processor), finish as a painting, one glTF | `scripts/models/make.py` |
| The file the game loads: about 90 forms, each near and far, one page of paint and one of bumps (2048 x 5120) | `packages/client/src/render/env/kit/modelled/kit.glb` |
| Reading it; packing the page for the card while loading (BC1 and BC5, 21 MB) | `modelled/glb.ts`, `modelled/packed.ts` |
| Laying, bending and joining parts, sheets that go round, shade where things lie close together | `modelled/heap.ts` |
| **The translator:** every block, post, roof and jar of any builder in `kit/` becomes stones, boards, slates ... | `modelled/carve.ts` |
| Every house, from the same `HouseSpec` as `kit/carpentry.ts`; the walls of all peoples | `modelled/house.ts`, `modelled/walls.ts` |
| What is put together by hand | `modelled/things.ts` |
| Which kinds are exceptions, how old they are, what is added to them | `modelled/index.ts` |
| How the page gets the game's light, rain, haze and dusk | `materials/kitPage.ts`, three places in `toon.ts`, one in `contact.ts` |

## How a thing in the kit becomes a carved one

1. Its builder is run as ever, with `making.on`. `block`, `loft`, `tube`, `rock`, `extrude` and so on write down what they have made (`Made` in `materials/geo/poly.ts`: form, size, and a way from its own metres to where it lies); `xf`, `warp` and `join` pass that on. So whoever writes a new building does nothing special.
2. `carve.ts` looks at the surface and the measure of each solid: masonry becomes courses round a dark core, with quoins, string courses, brackets under what stands out, frames round windows; boards become boards; roofs of slate, straw, turf, copper, scales, felt or clay get rows of those; barrels, wheels, sacks and jars become barrels, wheels, sacks and jars. What it has no part for stays as it was.
3. `house`, `gableRoof`, `door`, `windowAt`, `chimney` are not built at all but told (`carver.told`), and `house.ts` builds them from the same words. A builder can also ask for one part by name: `carver.told({ what: 'part', name: 'books', ... })`.
4. Far away (`d === 1`) everything is sheets and a few large pieces.

**Sizes never change:** what one bumps into fits what one sees, and walls go as deep into the ground as they did, for slopes. Nothing sticks out further than a foot can pass.

What is painted on a wall, let into it or nailed to it (hands, glowing windows, bars, shields) comes out as far as its stones do: `marks()` finds it. A test (`kit-modelled.test.ts`) measures old against carved for a handful of kinds.

**Exceptions** are words in `modelled/index.ts`: `WILD` (grown, left alone), `WHOLE` (giants, statues, rocks: no stones laid on stone; also every wonder), `AGE` (kept, ruined, sunk), `SIGNS` (upright stones somebody has written on), `also()` (arches, brackets, fallen stones that no block could have said).

**The peoples:** `ROOFING` in `city/culture.ts` says what each lays on its roofs, `WALL_OF` in `modelled/walls.ts` what its walls are; colours come from its `Style`, what stands on the ridge from `city/crests.ts`.

**Rooms** (`_room`, `_in`, `_work`): their walls, floors and roofs are single sheets that look inwards and must stay so, because the camera stands behind one of them. `lining()` lays boards of which only the front is kept. Whatever glows a little there (the sun does not come in) goes on glowing (`Heap.ember`).

## How it gets into the game

- **Briarvale:** `env/frontier/batch.ts` asks `joiner.carved`; a helper thread puts the models together while the zone loads.
- **The big land:** `env/continent/foundry.ts` hands every kind to a helper thread. It loads the parts and packs the page by itself. `continent/models.ts` asks for the far shape first and for the near one only when somebody comes within about 70 m of where it will be seen; the copies on this side of the card are thrown away.

## Adding something

**A building or a thing:** write it in `kit/` as ever, from `block`, `loft`, `tube`, `extrude`, `house(spec)`, each `part` with its `surf`. It comes out carved by itself; `brick` gives dressed stone, `stone` and `cobble` field stones, `timber` boards and beams, `bark` logs, `slate`, `thatch`, `cloth` what they say. Then look at it beside the old kind: `preview.html?mode=close&cols=2&list=<kind>:0` and the same with `&models=0`. Is it a statue or a rock, put its name into `WHOLE` (`modelled/index.ts`); is it old, into `AGE`; does an arch or a bracket fail to come, into `also()`.

**A look for a new people:** five words in five places.
1. `STYLES` in `city/culture.ts`: colours and surfaces of wall, roofs, stone, timber, cloth; `OWN` says in which region it is at home.
2. `ROOFING` beside it: what lies on the roofs (`straw`, `shingle`, `slate`, `turf`, `copper`, `scale`, `felt`, `clay`).
3. `WALL_OF` in `modelled/walls.ts`: what the walls are (`logs`, `boards`, `planks`, `cane`, `wattle`, `field`, `ashlar`, `brick`; nothing: timber frame and plaster).
4. `crest()` in `city/crests.ts`: what stands on the ridge.
5. Only if none of the roofs or walls will do: a new part (below) and a case for it in `roof()` (`modelled/house.ts`) or `wallOf()`.

**A part:** one function in `scripts/models/forms.py` that moves the points and one that paints them, one line `part(...)` in `make.py`, bake. In the game: `h.lay('<name>', { to: [long, high, deep], p, r, c })`, or from a builder `carver.told({ what: 'part', name, to, c }, p, yaw)`.

## How a part is made

1. A finely divided block (points 4 to 8 mm apart) is moved by a function in `forms.py`: rounded and chipped edges, axe marks, grain that bends round knots, splits, hewn facets. The same function paints it: pale on rubbed edges, dark in hollows, moss, soot.
2. The light version keeps a few of the same points, so page and shape always fit.
3. `make.py` bakes paint, bumps and shade from the fine one onto the light one, and turns the page into brush strokes. Cloth, skins and hewn stone get fewer of them (`QUIET`).
4. `python3 scripts/models/make.py` writes the file: 8 to 11 minutes and up to 5 GB on two cores, so run nothing else beside it. `only=sack,plank page=1024 out=/tmp/x look=/tmp/x` makes a few parts for a quick look. A new part is one line there and one function in `forms.py`.

## What it costs

Measured without a graphics card, so no frame rates.

| | before | carved |
|---|---|---|
| Draw calls | 79 / 78 (cottage / street) | the same: they lie in the same batches |
| Triangles in the picture, streets and castle of Briarvale | 1.7 to 2.5 million | 1.8 to 3.1 million |
| Download | 0 | 1.8 MB, once |
| Memory on the card for the page | 0 | 21 MB (43 before it was packed) |
| Ride of 1.6 km on the big land into a town: page memory | 1.83 GB | 1.52 to 1.69 GB |
| the same ride: longest halt of the main thread | 81 ms | 555 ms once (the page arrives), then 152 ms |

| Triangles near | |
|---|---|
| cottage, townhouse of any people | 12,000 to 25,000 |
| inn, minster, keep | 58,000 to 78,000 |
| wall, tower of a town | 6,000 to 12,000 |
| a kiln of the Host's, their seat | 57,000, 100,000 |
| a room | 2,000 to 12,000: as many as before |

## Dungeons

Every dungeon with a look (docs/dungeon-looks.md) is built out of the same parts, by itself: whoever writes a piece or a work need not know. So far that is only the Abbey. A dungeon without a look keeps its walls, floors and rock as they were; only its furniture is carved.

| | where |
|---|---|
| Any piece of `dungeon/pieces` through the translator; `cut` on a piece says what no block says of itself (how old, `heavy`, `hewn`, `tide`, `also`; `false`: never) | `modelled/piece.ts`, `shapeOf` in `pieces/common.ts` |
| Heavy pieces (houses, halls) are put together by a helper only for whoever comes near, and given back behind him; from afar and on level 0 and 1 there is their plain dress, carved as well | `dungeon/world/closeUp.ts`, `carver.worker.ts` |
| The mason lays single stones, timbers and walls with parts, arches out of stones with joints, shafts out of drums | `dungeon/world/mason.ts`, `gothic.ts` |
| Rock: pictures of a cliff, of worn and of hewn stone, and 15 great forms let into its skin where nobody walks | `scripts/models/rocks.py` writes `dungeon/world/rock.glb` (552 KB, a minute); `dungeon/world/crag.ts` |
| What drowned things have besides: slates over any outline, weed, slipped slates | `dungeon/pieces/carving.ts` |
| All of it is fetched with the dungeon | `dungeon/carved.ts` |

- `surf: 'mud'` (`HEWN`) is stone a chisel has cut; living rock is `living(paint)`. Masonry is `brick`.
- A new great form of rock is one line in `pieces()` of rocks.py. `sheets=kept` leaves the pictures as they are and takes 15 seconds.
- Without parts (Potato, `?models=0`) nothing changes: keep it so, `joiner.piece`, `joiner.heap` and `hasCrag()` are null or false there.

## What is not good enough yet

- **Frame rate has not been measured** on a real graphics card: here there is none.
- Near shapes are not given up again when one rides on; what one has seen close stays on the card.
- Sails, nets and washing still are plain cloth, because they move in the wind and the carved parts do not.
- Growth (`GROWTH_KIT`: drystone walls beside fields, loose masonry, stacks of firewood) has a drawing of its own and is still the old kind.

## A model from somebody else

- **Format:** glTF binary (`.glb`), meshes and one material; no lamps, no camera, no Draco. Whoever made it must be allowed to give it away: say where it is from.
- **Scale and axes:** 1 unit = 1 metre, y up, front towards +z, the origin on the ground in the middle. A door is 2.45 m high, a person 1.8 m.
- **Triangles:** hand-sized thing 100 to 500, barrel to cart 500 to 3,000, a whole house up to 25,000; and a far version with a tenth of that, named `<name>.far`. What text-to-3D tools give out has a hundred times too many and has to be rebuilt light first.
- **Texture:** one colour picture and one normal map (OpenGL, green up), 1024 for a thing, 2048 for a family that shares one page. No metal or roughness maps: the game does not read them. No light or cast shadow painted in; shade in the hollows is welcome.
- **Style:** heavy, worn, slightly crooked; thick edges that catch the light; broad brush strokes, no photographs, no plastic. Colours of `kit/palette.ts`. Hold it beside `kit.glb` in the preview page before anything else.
- The reader `glb.ts` already takes such a file as Blender writes it (WebP or PNG pictures inside, one material). Putting a whole model in as a kind of its own is a few lines in `modelled/index.ts`; that has not been tried yet.
