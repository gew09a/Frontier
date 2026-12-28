# How a dungeon looks

How to turn the ground of a dungeon (docs/dungeon-ground.md) into a world one wants to walk into. **docs/DUNGEON_WORLDS.md says what a dungeon has to be; this says what
there is to paint it with.** Everything here is drawn only. What people stand on, run into, swim in and fight comes from the shared data and is never written a second time.

**Before all numbers:** the owner's measure is the spirit of adventure. Somebody comes round a corner, stops, and wants to know what is over there. Every number on this page
serves that. A place that keeps to all of them and makes nobody stop is not finished; one that breaks a number for the sake of such a moment says so on its page, and why.

A dungeon with a look is drawn as a world. One without is drawn as before, by the same code as before: nothing of what follows touches it.

## Where to begin

1. A file `packages/client/src/render/env/dungeon/looks/<id>.ts` that exports a `Look` (types.ts beside it), and one line in `looks/index.ts`.
2. Three things make a picture already: `districts` with one entry, `rock`, `hollows`.
3. Look at it: `preview.html?mode=hall&hall=<id>&x=&z=&yaw=` (yaw 180 looks north). `&tier=` for another level, `&orbit=1` for the game's own camera, `&graphics=potato`.
   Judge a place only through `&orbit=1`: a free lens hangs where no player's ever will. `&down=a,b` shows it with these bosses fallen, `&level=0` as a slow machine is given it.

Paint the first sight before anything else, and paint it as three to five depths one can count, each with air before it: what one stands on, what is just below, the middle, the
place one is going to, the wall of the world. The place one is going to is the lightest and the warmest.

## The parts of a look

| part | what it is |
|---|---|
| `districts` | by the word in `RoomDef.district`: light that is simply there (`above`, `beside`, `below`; linear, 0.3 a dim room, 0.7 a cloudy day), the air (`haze` as one sees it far off, `thick` for each metre: 0.003 one sees 300 m, 0.012 eighty) and mist on the ground. They run into each other over a dozen metres. |
| `rock` | which rock (`ROCKS`: lime, vault, slate), its paint, a seed, metres between two points (`cell`: 1 fine, 1.25 a valley, 1.5 what is very large) |
| `hollows` | air no floor tells of: the valley, a shaft, the space round a tower. An outline, from where to where; `lean`: how far its walls come forward and draw back |
| `stands` | how steeply ground falls away beside what one stands on, and how deep the water is |
| `mere` | one great sheet of water, and how much of the picture is spent on what stands upside down in it |
| `sky` | a sky of water: colours, its current, nets of light on the ground, what hangs in it, a shiver that goes out from one place (`toll`: with a clock of the data, or every so many seconds), and whose end lays it still (`still`) |
| `falls` | water that comes down, from the sky or a rim; bound to a pool of the data it runs full or in a few threads |
| `key` | the one light with edges: where from, how bright. Its shadows are made once, when one comes in |
| `lamps` | hundreds if you like: they are painted on the stone and cost nothing afterwards. `flame` trembles and has a halo |
| `works` | what is built by hand for this one place (below) |
| `breath` | steam, smoke, embers, drops: along a line or in a point, so many to a metre, so high. All of it one call |
| `goesOut` | windows that go out one after the other once somebody has fallen: round which place, over which height, in how many seconds |
| `flat` | places at an edge where only slabs lie, because one is meant to step up and look down |
| `niches`, `pages` | walls of niches with a flame for each; sheets that drift over all of it once somebody has fallen |
| `great` | pieces out of `pieces/` where no prop of the data stands |
| `walls` | what the walls of a room are made of, by its id: `'stone'` (if nothing is said) or `'timber'`, boards between posts with low hatches where there is air behind them (world/boards.ts) |
| `bare` | rooms whose walls and roofs are not made from the plan, because a work or a piece stands there |

**Without a word from you** come, out of the ground: rock round every way, caverns for rooms with `roof: 'rock'`, cliffs where the land drops more than 6.5 m, stones along their
edge, paving by its name (world/masses.ts, `PAVINGS`), parapets and kerbs, walls with windows where there is air behind them, roofs, doorways, tunnels with rock round them.

**A sky that goes away.** `sky.opens` names a stopped clock of the data and its phases, the last of them a very long one. When an act starts it, what hangs in the river lets go of its lead (it hails), goes up, the water draws back to one side like a curtain, and behind it is an evening with
its own light and air, and swallows. All of it follows from the clock (`world/evening.ts`, `hourOf`): everybody sees the same, whoever comes later finds the evening. In the preview: `&after=90`, so many seconds after it was started.

**Out of carved parts:** all of this is laid with the parts of the kit where there are any (docs/models.md, Dungeons). Look at a place once with `&models=0` and once on Potato: there it has to stand without them.

## Building by hand

A work gets a mason (`world/mason.ts`): `at` (a frame of its own), `quad`, `box`, `beam`, `round`, `draw` (a profile along a line), `facet`, `fallen` (a stone that lies as it fell).
Over that stands a grammar. It never gives the same thing twice, because everything in it takes a seed and an account of what has broken:

- `gothic.ts`: arches, pierced walls, mouldings, courses, bundled piers, windows with tracery, roses, ribbed vaults, rubble; four stones (`STONES`) and three kinds of glass (`PANES`)
- `hall.ts`: a whole nave (`hall`), its choir (`chancel`), its outside with buttresses (`flank`), its roof (`steep`), a west front, a tower, saints, a bay that has come down (`fallenBay`)
- `pave.ts`: streets and stairs along a line, a parapet, a bridge that has lost an arch
- `solids.ts`: roughly what of it keeps the light off (`hallSolid`, `frontSolid`). **A work without solids is shone through.**

`preview/deep/hollow.ts` is the example: a hollow with a stair, a broken bridge and a church in one file (`preview.html?mode=deep&scene=hollow&at=reveal`). The Abbey's church (`looks/abbeyChurch.ts`,
90 m) comes with the Abbey.

**Every work is made twice.** The second time `m.plain` is true and the grammar leaves out by itself what nobody sees from 70 m (`lod`). In what you write yourself, ask `m.plain` and
leave out what is thinner than 25 cm. The plain one is also what Potato shows from close by, so it has to stand on its own.

A piece in `pieces/` (`PIECES`) is for what stands in more than one place or belongs to a prop of the data: `{ build, plain?, lod?, hide?, variants?, bake: true }`. With `bake` it goes into
the same batch as the rock, with the light of the place on its corners. Without, it is small, and a hundred of it share one shape.

## Light

- **One light with edges, and it means something.** It falls on the place one is going to, or on what one must not miss.
- **A colour belongs to a cause.** In the Abbey green comes from the river and from nowhere else; whatever is warm has been lit by somebody.
- Dark is good as long as an edge of everything one can run into can be seen. Look at it on Potato, where there are no shadows and no shafts.
- What is light in the picture is where people go. A second way that nobody finds usually only lacks a lamp.

## What it costs

1280 x 720, the renderer's own numbers, for the Abbey's valley (290 x 340 m) on 27 December, in the preview, through the game's camera, on machines without a graphics card. They move
with every version; a dungeon keeps its own on its page.

| | High: calls, triangles | Potato: calls, triangles |
|---|---|---|
| the first sight over all of it, mirror included | 73, 0.36 million | 56, 0.16 million |
| the causeway | 73, 0.38 million | 55, 0.18 million |
| the torn crossing | 80, 0.50 million | 66, 0.18 million |
| built, four cores of a rented machine | 4.2 to 5.2 s | 3.1 s |
| script memory while it is being built, at the most; and after | 207 MB, 161 MB | not measured |

What holds for every dungeon: under 0.7 million on High from everywhere, about 0.15 million on Potato (0.20 from the worst place of the Abbey). The very first
picture draws the shadows of the one great light as well and costs more, once.

To weigh a place without a browser: `env.object.userData.parts` has every piece with its name, its middle, its triangles near and far and from where on it changes. Weigh before you
leave something out: in the Abbey a third of what was drawn from the first ledge stood in cellars.

- Rock, ground, masonry and pieces are one batch cut into cells of about 26 m: what is behind one is not drawn, what is far is drawn plain.
- The mirror in the mere draws the scene a second time. `mirror: 0` where the water does not lie in the picture's middle.
- `cell` counts by its third power in the time to build and by its square in triangles: 1 instead of 1.25 costs twice the time.
- Lamps cost time once (building), never pictures.
- Rooms with a roof are furnished later, 3 ms for each picture and the nearest first (`place.tend`), and always before one can see into them.
- **Nobody waits at the door.** Whoever comes within 120 m of one, on foot or mounted, has the dungeon built behind it on his way: 6 ms for each picture, only while pictures are in time, never in a
  fight, not on Potato and not where graphics and game share little memory. If he stays more than 250 m away for a minute it is given back (`game/doorAhead.ts`). So a scenery may touch nothing
  that all sceneries share before its first `update`, and has to put it back when it is taken out; hall-env.test.ts asks every dungeon for that.
- What stands in a room with a roof is not drawn from further off than the room is wide, by itself. A work says so with `hide`, a piece too.
- Tried and dropped: helpers that build beside the page. In a released build they needed longer than one alone, because each had to wake up and work the place out for itself.

## What holds it

`packages/client/test/hall-env.test.ts` puts every dungeon with a look up without a graphics card and asks: is every corner somewhere, does it stay within what it may weigh, and has
the lens air over every floor and on every level. If it says `room: -9.0 at x, z`, rock or a wall stands where people walk.

Words that turned out to matter:
- Ground asked right on its outline answers with the deep below it. Ask a hand's breadth inside (`footed` in rooms.ts, `t.at` instead of `t.height`).
- Nothing great may lie round 0/0/0 of its own shape if it stands somewhere else: the batch measures distance from the middle of a thing. `cells.ts` sees to it for everything in a look.
- Rock stands back behind rooms with walls, and none of its skin lies in one: it is only exact to half a metre.
- A wall that stands closer than a metre before the next room is only as thick as there is room for it.
