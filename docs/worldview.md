# worldview: drawing ten kilometres

`packages/client/src/render/env/continent/`. The land is never there as a whole: everything is ordered round the eye from the functions in `shared/continent`, worked out by a worker, and handed on from buffer to buffer.

## For whoever builds something (content, cities)
One door, `structureFeed` from `render/env/continent/feed.ts` (re-exported by `index.ts`). It works before the scenery exists and across leaving it.

```ts
structureFeed.add({
  id: 'realm',                                   // adding the same id again replaces the source
  structures: (cx, cz) => realmCell(cx, cz).structures,   // everything whose middle lies in this 64 m cell, now
  clears: (cx, cz) => [{ x, z, r }],             // optional: circles where trees make way, for things built while the game runs
  yards: () => [{ x, z, r, grade }],             // optional: beaten (0.34), cobbled (0.7) or paved (1) ground, all there is
});
structureFeed.invalidate(cx, cz);                // this cell is different now
structureFeed.invalidateAround(x, z, r);         // the same for everything within r metres
```
- `structures` is asked when a cell comes within 1.7 km and after `invalidate`, never per frame. Give back the same list for the same state.
- Things are told apart by kind, look, seed and place. After `invalidate` what stayed is not touched, what is new rises one after the other with dust, what is gone topples and sinks. In cells further than 700 m off it simply changes.
- `Built` is a `Structure` with two optional extras: `look` (another `KitId` with the same footprint) and `lift` (metres above the ground).
- Every `KitId` works. Its model is made when the first one comes near and given up when nobody needs it, so using many kinds in one place costs memory and draw calls (one per kind), using many of one kind does not.
- Trees come from `cellGround(cx, cz).scatter`. Whoever calls `setCellSource()` must also be imported in `render/env/continent/worker.ts`, because the worker plants the same trees.
- Bridges are drawn by us from the sites of kind `bridge`; roads from `Land.roads`.

## How it is put together
| File | What |
|---|---|
| `grid.ts`, `select.ts` | chunks of 64 x 64 squares, 2 m to 256 m wide, eight levels; which ones to draw from where the eye is. Never a hole: a chunk is split only when all four parts are there |
| `build.ts` | one chunk as numbers: heights (the walked ones up close), normals, paint, water; and for every vertex where the next coarser grid would put it |
| `terrain.ts` | buffers, ordering, showing. At most 176 chunks, handed on, never allocated in flight |
| `grounds.ts`, `groundPictures.ts`, `ground.ts` | what each biome looks like underfoot; the pictures; the shader |
| `water.ts`, `rivers.ts` | sea, lakes, rivers, swamp, lava; rivers as ribbons from 350 m on, where squares are too wide for them |
| `ways.ts` | roads and yards as two pictures: all of the land at 5 m, the surroundings at 1.25 m |
| `cells.ts`, `models.ts` | trees, rocks and small things as models within 158 m; one batch per kind |
| `planting.ts`, `woods.ts`, `impostor.ts` | beyond that: every tree a card to 760 m, groves to 3 km. The cards are photographed from the models at run time (three heights, colour and normals) |
| `patch.ts`, `cover.ts` | grass, flowers, ferns and so on around the player, by biome, from `BIOME_COVER` |
| `built.ts`, `feed.ts`, `realm.ts`, `bridges.ts` | buildings: who has them, those of the regions' books, bridges |
| `moods.ts`, `day.ts`, `atmosphere.ts`, `sky.ts`, `weather.ts` | light, hour, haze, sky, rain, snow, embers, sand, beams of sun |
| `cloudsea.ts`, `lamps.ts` | the clouds round Stormcrown, at 312 m; what fires and lamps throw on the ground |
| `detail.ts` | four amounts of all this. The renderer picks one (`setDetail`): 0 with `q=low` or a hopeless machine, 1 where the finish had to go, 2 as a rule, 3 with `q=high` |
| `labour.ts`, `workshop.ts`, `worker.ts`, `shared-labour.ts` | who does the heavy work: the worker, or this side in slices when there is none |
| `ui/map/land/` | the map (M) and the ground under the small round map |

**No cracks, no pops.** Every vertex slides onto the coarser grid before its chunk is exchanged (`SLIDE` in `ground.ts`), by its distance from `uEye`, the very eye the chunks were chosen for. Skirts hide what is left.

**Trees that stand.** Ground far away is drawn on squares of 16, 32, 64 m, and a hill loses its top. A grove knows its height on each of them and slides from one to the next with the ground.

**Shade.** Real shadows end 34 m from the player. Further out the worker paints how dark it is under every tree (`plantNear`, one picture per square of 256 m), and the ground shader reads it: without it woods seem to hover. Single clouds throw shadows that travel (`worldUniforms.uShade`, in every outdoor material).

**Card sheet.** Pictures lie side by side on it, so each has blank paper round it (`RIM`) and is never read smaller than an eighth (`SMALLEST`). Whoever changes one has to think of the other, or the neighbour's roots hang over every tree.

**Countryside.** `shared/src/continent/fields.ts` says where people plough: rows of fields bent by the ground round every town and village, each with a crop. Trees (`growthCell.ts`) keep out of them and stand in the hedges; the builder paints them, `hedges.ts` plants the bushes one walks up to, and the worker draws the hedges as lines for whoever looks down. Elsewhere `groveAt` puts trees into the folds of open land, and fallen rock at the foot of what it fell from. Server and client plant with the same function.

**Shaders.** On Windows every program costs time to build, so there are few (about 30 for the whole continent, counted by `preview/leak.mjs`) and all of them are built behind the loading picture: `Renderer.prepare` builds whatever hangs in the scenery, seen or not, and `samples` in `index.ts` holds one of everything that may only turn up later. What differs between plants is in uniforms. Whoever adds a material: put a sample there.

**Travel.** `node src/preview/leak.mjs <port>` jumps round the land twelve times, flies five minutes and prints what the page holds after each stretch. It has to stay level.

**Asking for heights.** `land.height` is the ground people walk on, kept in tiles: one question lays down 64 m of it, a millisecond. For anything nobody stands on use `heightFor` (`planting.ts`), and never `land.water` in a loop over the land.

**Arrival.** Whoever is moved more than 320 m between two pictures (waystone, `/goto`, a saved place) finds `EnvironmentView.arrived` below 1 until the ground, trees and houses round them are there; `Game.ts` shows the travel cover for so long.

**Haze.** `worldUniforms.uHaze` in `materials/toon.ts`: air one can look through for kilometres, thicker near the ground, shining towards the sun. All zero (everywhere else) means the old fog.

**Depth.** Beyond 300 m depth runs by orders of magnitude (`FAR_BODY`), so three kilometres off one metre is still told from the next.

**Day and night.** 48 minutes, a good two thirds of it light, read off the wall clock so that everybody sees the same evening. `dayClock.fixed = 0.42` stops it; that is the switch.

**How bright.** Every country has its own light (`moods.ts`), aimed at an average brightness of 0.30 to 0.45 in a picture at noon without the interface; the Gloam, Stormcrown and the Cinderlands may be darker, never under 0.18. Haze grows paler with distance, not darker. Under trees the sun and the light from everywhere are stronger (`GLADE` in `atmosphere.ts`, from the biomes around the player), or a wood is a cellar. `gold` in a mood says how golden the evening is; the golden quarter of an hour is the same as in Briarvale (`hour.gold` in `day.ts`). Small animals come by biome (`smalls.ts`): one draw call, client only.

## Looking at it
`?mode=continent&at=<region or site>&yaw=&d=&h=&pitch=&t=0.42`, or `&x=&z=`. `&land=practice` draws `preview/practice-land.ts`, which needs no download; tests use that one too. `shoot.mjs` moves the camera within one page. `preview/play.mjs` plays the real game for a picture and prints what a frame costs (needs a server with `DEV_COMMANDS=1`).
