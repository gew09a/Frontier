# Models: houses and things out of carved parts

The owner has seen it and said yes (28 December: "MASSIVELY better"). Briarvale is built this way for everybody but Potato; `?models=0` in the address shows the old kind, `?models=all` the new one on the big land too, where it still waits for a helper thread.

## What there is

| | where |
|---|---|
| The fine forms, as numbers: what an axe, a chisel and thirty winters do to a block | `scripts/models/forms.py` |
| Light version, page, bake (Blender 5.3 as a Python module, Cycles on the processor), finish as a painting, one glTF | `scripts/models/make.py` |
| The file the game loads: 34 parts, each near and far, one page of paint, one of bumps | `packages/client/src/render/env/kit/modelled/kit.glb` |
| Reading it | `modelled/glb.ts` |
| Laying, bending and joining parts; shade where they lie close together | `modelled/heap.ts` |
| Every house, from the same `HouseSpec` as `kit/carpentry.ts` | `modelled/house.ts` |
| Well, cart, barrels, crates, fence, lamp post, bench, wood pile | `modelled/things.ts` |
| Which kinds are built this way | `modelled/index.ts` |
| How the page gets the game's light, rain, haze and dusk | `materials/kitPage.ts`, three places in `toon.ts`, one in `contact.ts` |

**The parts:** 2 beams, brace, 2 posts, 3 planks, rail, log, 7 stones, slab, 6 shingles, 4 sheaves of straw, a third of a barrel, lid, iron strap, rope, sack, lantern hat, leaded glass; and a plaster wall 9.6 m long that goes round.

**How a town gets them.** Whoever builds a house calls `house(spec)`. With the switch on he is told the same and gets carved parts. So 343 of the 2,019 kinds in the kit can be built this way (14 kinds of house, open and shut, for every people), and towns go on growing by themselves. In use now: the houses of Briarvale. Of the peoples of the continent only the plain kinds; `modelled/index.ts` would have to know their names.

## How a part is made

1. A finely divided block (points 4 to 8 mm apart) is moved by a function in `forms.py`: rounded and chipped edges, axe marks, grain that bends round knots, splits, hewn facets. The same function paints it: pale on rubbed edges, dark in hollows, moss, soot.
2. The light version keeps a few of the same points, so page and shape always fit.
3. `make.py` bakes paint, bumps and shade from the fine one onto the light one, and turns the page into brush strokes.
4. `python3 scripts/models/make.py` writes the file. A new part is one line there and one function in `forms.py`.

## What it costs (measured)

| | today | new |
|---|---|---|
| Draw calls, cottage / street | 79 / 78 | 79 / 78: they lie in the same batch as before |
| Triangles in the whole picture, cottage / street | 2.51 / 1.69 million | 3.06 / 2.21 million |
| Download | 0 | 999 KB for all houses and things, once, and 12 KB of code |
| Memory on the card for the page | 0 | about 43 MB (2 pages of 2048, unpacked) |
| Putting the models of Briarvale together | 7 s | 12 s, on two slow cores with nothing else to help |

| Triangles near / far | today | new |
|---|---|---|
| cottage | 4,308 / 408 | 20,650 / 2,860 |
| townhouse | 5,548 / 588 | 25,596 / 4,272 |
| inn | 15,927 / 1,536 | 85,757 / 14,846 |
| well | 1,104 / 262 | 6,740 / 1,012 |
| cart, barrels, crates | 1,116, 2,196, 1,276 | 1,996, 480, 2,208 |

Machine time for the whole kit: about two minutes on two cores. The trial from the first line to the last picture took an hour and a quarter: kit, builders, shader, pictures.

## What is not good enough yet

- **Loading:** the parts are put together on the main thread. On the continent a helper thread casts the models (`foundry.ts`); it has to get the parts, too, before this goes live. A picture format the card reads packed (KTX2) would take the 43 MB to about a quarter.
- **Frame rate has not been measured** on a real graphics card: here there is none. The inn is too heavy; its far version needs a plainer roof.
- What a house has besides walls and roof (signs, porches, steps, the woven hurdles, stone walls, the smithy, gates, towers) is still the old kind and now looks it.
- Walls that have been shot at (`wreck.ts`) are still today's. The rooms inside are today's.

## What it would take to do the rest

| Step | What it needs |
|---|---|
| All houses of all peoples | no new part; their names, colours and roofs in `modelled/index.ts`; the helper thread |
| Stone: town walls, gates, towers, smithy, chapel | 6 to 8 parts: ashlar, arch, battlement, buttress, slate |
| Furniture and rooms | mostly planks and posts as they are; 5 parts: turned leg, cushion, pot, book, cloth |
| Dungeons | a page of its own for each family (crypt, abbey, cave), 10 to 15 parts each, loaded with the dungeon |

People, beasts and trees are not made this way.

## A model from somebody else

- **Format:** glTF binary (`.glb`), meshes and one material; no lamps, no camera, no Draco. Whoever made it must be allowed to give it away: say where it is from.
- **Scale and axes:** 1 unit = 1 metre, y up, front towards +z, the origin on the ground in the middle. A door is 2.45 m high, a person 1.8 m.
- **Triangles:** hand-sized thing 100 to 500, barrel to cart 500 to 3,000, a whole house up to 25,000; and a far version with a tenth of that, named `<name>.far`. What text-to-3D tools give out has a hundred times too many and has to be rebuilt light first.
- **Texture:** one colour picture and one normal map (OpenGL, green up), 1024 for a thing, 2048 for a family that shares one page. No metal or roughness maps: the game does not read them. No light or cast shadow painted in; shade in the hollows is welcome.
- **Style:** heavy, worn, slightly crooked; thick edges that catch the light; broad brush strokes, no photographs, no plastic. Colours of `kit/palette.ts`. Hold it beside `kit.glb` in the preview page before anything else.
- The reader `glb.ts` already takes such a file as Blender writes it (WebP or PNG pictures inside, one material). Putting a whole model in as a kind of its own is a few lines in `modelled/index.ts`; that has not been tried yet.
