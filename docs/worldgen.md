# The land

The Aldermark is made offline by `scripts/worldgen/` and read by `packages/shared/src/continent/land/`. The drawing says where things are, nature (uplift, rain, rivers, ice, wind, fire) says what they look like.

## Using it
- Server: `installRealLand()` from `packages/server/src/world/land.ts`, once, before a zone opens. `readLand()` gives one without installing it (tests).
- Client: `await ensureLand()` from `packages/client/src/net/land.ts`. No DOM in it: a Web Worker can call it and has a land of its own.
- After that everything in `continent/index.ts` answers from the real land; until then from the made-up one. `theLand()` hands out the whole object: `rivers`, `lakes`, `roads`, `sampleGrid`.
- The ground is piecewise linear on a grid of `GROUND_CELL` = 2 m, cells split along (0,0)-(1,1) as in `heightfield.ts`. A mesh with those corners is what feet walk on.
- `sampleGrid(x0, z0, step, n, out)`: step 2 or 4 on even corners gives the walked ground. Step 8 and more leaves out what one cannot see from afar and bakes no tiles.
- Rivers: points carry level and half width, always downhill; two points with a steep drop between them are a fall. `kind: 'lava'` for the ones that glow. Still water has one level per lake; the pools of the Sallowfen are lakes of kind `swamp`.
- Bridges: the ground itself is raised to the deck in a strip as wide as the road (`Site.level`, `yaw`, `r` = half its length). Whoever draws bridges covers that strip; water runs on beneath in the river's line.
- Fords: the road dips about 0.2 m under water. Along narrow streams a road may run through the brook for a few steps.
- Water deeper than about 1.25 m counts as impassable in the walking tests; swimming is not this stream's business.

## Places
- Ids are stable. `sites.lock.json` holds where everything that has been built on lies: a new bake leaves it there as long as the ground is still dry, in the same region and reachable, and says `moved: <id>` when it is not. Delete a line to let the land choose again; `WORLDGEN_RELOCK=1` writes the file anew.
- Per region: a town (`<region>_town`; the capital is `dawnhold`), 2 villages, 2 dungeons, 3 camps, 3 ruins, 3 or 4 landmarks, 2 or 3 foundings. Then harbours (`<settlement>_harbour`), bridges, waystones. Bridges and waystones are numbered along the roads: their numbers may change when a road does.
- Everything but bridges, waystones and foundings has a `name`.
- Nothing is placed where one cannot walk to from `briarvale_gate`.

## Making it
`python3 scripts/worldgen/make.py [step]` (numpy, OpenCV, gcc; about five minutes on a quiet machine). Naming a step redoes the work from there on. Work in progress is kept in `$WORLDGEN_CACHE` (/tmp/worldgen-cache), pictures go to `$WORLDGEN_PICTURES` (/tmp/w-logs/worldgen): `map.png`, `regions.png`, `wet.png`, `warm.png`. The same seed gives the same bytes.

| Step | File | What happens |
|---|---|---|
| `grow` | `relief.py`, `native/flow.c` | The drawing (`sketch.py`) as fields of mean height, hardness and restlessness. Uplift holds the mean over 330 m to it; rivers cut (dh/dt = U - K A^m S, solved from the mouths up), slopes creep and slump. 20 m, then 10 m, then 5 m. Ridges and valleys come out of the water, not out of the drawing. |
| `shape` | `shape.py`, `native/forms.c` | What makes each country its own: chalk backs, rock heaps, U-valleys and drumlins, ice cap with shelf and crevasses, broken plates, terraces and dragon backs, volcanoes, karst towers, mesas, dunes (a sand simulation after Werner), stacks, fen pools. Then rain drops for the fine gullies. |
| `water` | `water.py` | Lakes fill until they find a way out. Priority flood, flow accumulation with orographic rain and snow melt, streams from 0.11 km2 of rain up. Bends, meanders on flat ground, pools and falls where it is steep, five arms for the delta, lava from the craters by the same rules. Valley floors are made to fit. |
| `people` | `people.py`, `sites.py`, `roads.py` | Regions spread from their cores (`places.py`) over a cost that is high at watersheds, crests and rivers. Settlements look for level dry ground near water around where they were wished. Roads are least-cost paths, cut and banked. What can be reached on foot is worked out, then everything else is placed. |
| `sculpt` | `sculpt.py`, `meadow.py`, `forms.py`, `fire.py`, `rift.py`, `ice.py`, `backs.py`, `beds.py`, `figures.py`, `resettle.py`, `fords.py` | The land made for playing: ground one can walk on (under 0.6) or a wall (over 1.2), as little as possible between; places joined by passes; rivers with a head, a bed and a mouth; roads cut into the slope. Country by country, see below. |
| `pack` | `countries.py`, `pack.py` | Climate (west wind, height, shade, drainage), then the shares of 31 biomes, then the files. |

`view.py` shows the land from a man's eyes: `python3 view.py name x z eye yaw pitch`, through the game's own sampler.

## Country by country
- `STAGES` in `sculpt.py` is the order. `WORLDGEN_STAGE=8` begins with the eighth, `WORLDGEN_LAST=8` stops after it; stages are kept in the cache. The same stage run twice gives the same land.
- **The first six countries** gave their neighbours a seam. **All others are strict:** a stage changes nothing outside its own country, neither ground nor water, sites or maps (`fenced` in `sculpt.py` sees to it and says aloud what has not kept to it; road ends may reach three metres over). So the order of their stages does not matter, and what has been settled stays settled.
- What grows is worked out at the end of a stage and only for its country; everywhere else the maps are those of the last commit, or of the folder in `$WORLDGEN_BASE`.
- Mountains and hills are laid out anew: places first, then passes, then rock between them (`STYLE`). The gentle countries keep the shape nature gave them (`meadow.py`): what is neither ground nor wall becomes one or the other where it lies (`crisp` in `forms.py`), walls get gaps, tall slopes go up in one to three storeys, and on empty stretches stands what belongs to the country (`STANDS`).
- A river that is laid aside takes its valley along (`swing`); a fall is cut into the land and never stands over it.
- `keep=1` (Sallowfen, Elderwood, Dawnreach, Hollowdown): roads, bridges, houses and the courses of rivers stay where they are, and so does the ground under everything in `held.json` and `KEPT`. Whoever puts new things into these countries adds them there before the land is made again.
- **Drawn countries** (`DRAWN` in `sculpt.py`; `drawn.py` is the toolkit, `downs.py` Hollowdown): somebody has said where every edge, combe, dry valley, bend and ford lies, in metres on the map. An edge has its high ground on the left of its line, dies out at both ends and gathers what the land falls by itself; a combe is dug until it leads through; roads keep their course and lie down on the new ground; what stands in `KEPT` keeps its ground to the centimetre. A new form is a line in the lists at the top of the file, and twelve seconds of work. Not one cell outside the country changes: a river keeps its plain trough beyond the border (a depth of nought in the layer `beds`), a road is cut in only within it (`parts` in the layer `roads`). In the fen (`fens.py`) trees keep to firm ground (`ON_FIRM` in `growthCell.ts`): islands and banks carry copses, the reed between them is open, so one sees from the way where the next dry spot is. In the Elderwood (`woods.py`) the old wood stands back from its walls (`BY_WALL`), brooks come down in steps but keep the height people know where a road goes through (`roads` in `waters()`), and under a sea cliff lies a low strand (`shingle` in `seacliff()`). Dawnreach (`shires.py`) is open land: fields and meadows, groves on brooks and shaded slopes (`fed` in `countries.py`), and there every wall keeps its trees at a distance whatever ground it stands in (`BY_WALL_IN`). A brook ends in the first larger water it comes to (`ended()`), a lake drawn with a round brush gets bays at its old height (`reshaped()`), and shallow water lies in a hollow cut into its slope, never dammed up above it (`pond()`). What is to stand in shallow water gets a flat floor in a stage of its own when all countries stand (`FLOORS` in `sculpt.py`): it raises the bottom of one mere and touches nothing else.
- By hand: `COMBES` (a way up between two places), `SHELVES` (a level spot halfway along a stretch that would be too long), `WISHED`, `JOINS`. Places stand where `sites.new.json` says; delete a line to let the land choose again.
- **A pass that is missing in a finished country** is a small stage of its own, `GAPS`: a line, half its width, and for a new gorge the steepest it may be. Nothing further than 45 m from the line changes. The fourth value `True` keeps the bottom quiet: on crags the fine noise of the ground makes steps of two metres that no map of five metres shows and nobody can climb, so ask `realm/foot.ts` and not only `measure.py` whether a pass is one. Keep the line forty metres off the rim of a lake.
- **After strict countries have been made** such a stage leaves every river and lake alone, and asks `out['all']` what has been made for walking: a strict stage itself knows only its own country, and with that alone the rock map would put ledges on a path in Stormcrown.
- `STONES` sets a waystone by hand, where whoever dies walks back for minutes and no road comes by. `OWN` in `meadow.py` is a shelf that only its own country knows of.
- **Steps under the arrow:** a lip of a metre or two that feet do not get up is cut by a line of its own in `GAPS`, where the arrow leads, with a reach of 22 m, so that no hillside beside it comes down. A road that stands over the ground beside it gets `SHOULDERS`. Measure with the game's own `getsUp`, not on the grid of five metres.
- **Another growth for a finished country** is a stage in `FACES`: only what grows, no height of the grid, no water, no road (the fine ground follows the growth: nine of ten points by less than ten centimetres). Clearings in finished countries stand in `LATE` in `countries.py`. What a country's ground carries that the same ground does not carry elsewhere stands in `GROWTH_IN` in `growth.ts`: Skerrow's heath has bent thorns, rock and stumps, and no tall tree.
- **Who comes last fits himself to the others.** A stage reads the ground along its border, and at a threshold a hill can go elsewhere. So the country nobody has settled yet stands last (`dawnreach`), and the settled ones stay as they are. Drawn countries throw their dice by a river's number (`no`), which stays when others drop a brook.
- **Two chains into one** are never merged as files: merge the scripts, put the stages one behind the other, compute, and compare country by country with the commits they come from. Only what was meant may differ.
- **What a name promises** (`figures.py`; `LEAPS` in `beds.py`): the Lying Lion, the King's Teeth, Hest Falls, the King's Table (flat on top, with one way up).
- **What one is meant to look at is seen:** `TRACKS` in `resettle.py` lead from a village to it, and the woods step back along the lines in `LOOKS` in `countries.py`. A wall or a lake behind a wood is seen by nobody.
- **Fords** (`fords.py`): every one is 0.17 m deep and as wide as the road needs, and none lies on the lip of a fall. In finished countries only the crossings in `NAMED` are touched; `LAID` holds roads that somebody has asked to have laid elsewhere. `npx tsx scripts/worldgen/wet.ts [metres]` lists roads under water without a bridge; `land.test.ts` asks the same.
- **A finished country stays as it is.** When a rule changes afterwards, the old one goes on for the countries made before (`BEFORE` in `fords.py`, `cut` in `beds.py`), and new entries in `COMBES` go to the end, because the place in the list is the dice.
- `measure.py <tree> <country> --map <folder>` says how it plays (seconds from place to place, ways into each) and draws it; `rings.py` finds steps that a round brush has left.

## The lands of the second world
All of them lie in one map, `shared/assets/frontline/land.*`, made by `frontline.py` (run it in `scripts/worldgen`; a minute). It uses the tools above and touches nothing of the Aldermark. It writes `shared/src/frontline/laid.ts` too: where things are. What they are called and give is said in `shared/src/frontline/lands/`.

| File | What |
|---|---|
| `farshore.py` | the first land, a drawing: places and their level ground, roads and where they must pass, coast, heights, rock, borders and narrows, rivers, lakes, the wild, what grows and what stands about |
| `frontlands.py` | every later land, a list each, with a word for each field at its head; `at` moves the whole of it |
| `frontplan.py` | all of them as one, in their order |
| `frontbase.py` | the window (6.4 km at 5 m, out of the format's 10.24 km) and the pencils |
| `frontline.py` | from the drawing to the ground: hills, rock, sea, steps, rivers, lakes, places, camps, walls and slopes |
| `frontroads.py` | roads, fords, bridges (from edge to edge where a brook lies deep), closed crests, pickets, the halls' doors |
| `frontout.py` | what grows, banner and plots, the files, the picture |
| `frontline_feet.py`, `frontline_round.py` | what feet can do on it; who gets round the narrows |

- **A border is shut by rule:** its crest is at least 9 m higher than the ground beside it and has no ramp against it (`spine`); `forms.crisp`, which gives every wall gaps, leaves it alone (`closed`). A country spreads from its hearts until it stands before rock, a great water or a narrow, so borders lie where one sees them.
- What stands about on open ground (`STANDS`: tables, heaps of blocks, backs of rock, hollows) keeps off places, roads, narrows, water and the wild.
- After every change, in this order: `python3 frontline_feet.py`, `python3 frontline_round.py`, `WORLD=frontline npx tsx scripts/frontline/lay-materials.ts` and `cave-check.ts`, `packages/server/test/frontlinePlan.test.ts` and `frontline-layouts.test.ts`.
- What stands for good is `landmarks.ts`, `wayside.ts` and `giants.ts` in `shared/src/frontline`; the mountain in the air is `client/src/render/frontline/aloft.ts` and has no walls, because nobody gets there.

## How a zone of the second world gets its shape
The continent (`continent/`, docs/CONTINENT.md) gives a zone its coast, its border of mountains and a gentle swell. Its own shape is drawn, in a file of data: `saltshape.py` for the Saltmouth Coast. The tools are in `zoneform.py` and know no zone.

| | |
|---|---|
| 1. Cut out | `continent/salt.py` writes `salt.npz`: 8.5 km at 10 m, heights, metres to the border (`wall`, `d_in`), sea. A further zone needs a file like it |
| 2. Shape | `zoneform.of_zone`: `LOW` (heights of the low country) with `ROLL` and `HUMPS`; `TABLES` (high country with an edge); `FOLDS` (long backs side by side); `RIDGES`; `SPINES` (a comb of rock with a crest to walk along); `CUTS` (valleys, gorges, ways up); then `WEAR`, rain for some rounds; `TERRACES`; the `CUTS` once more; `PATHS`. In `frontline.py` come `BLOCKS` (heaps and beds of rock), `STACKS` (rocks in the sea). Kept in the cache until drawing or tools change |
| 3. Water | runs off that shape by itself (`streams` in `saltmouth.py`); `SPRINGS` start a brook, `FALLS` say where one goes over an edge at once |
| 4. Places, roads | `saltmouth.py`: `ABOUT`, `LINKS`, `THROUGH` (which way up a road takes), `BRIDGES` from rim to rim |
| 5. Growth | `WOODS`, `OLD` (a few very old trees far apart), `OPEN`, `FENS`, `HEATHS` (`frontground.py`); faces, rims and tops stay open; `views.ts` keeps lines of sight free of trees |

- **An edge holds only if somebody has looked.** `rim` gives each stretch the share of its height that is crag: 0.7 and more is a wall, under 0.5 it is grass and everybody walks up. `least` is the height it has at least, however low the high country rolls there. `forms.crisp` gives walls gaps so that a land is no maze; `closed(..., tall)` keeps it off faces over about 25 m.
- **Where a road turns back on itself** it is a ledge beside a ledge: with its legs closer than some 10 m the upper one cuts the lower one off, and nobody gets up. `BENDS` in `saltmouth.py` (which road out, where, how far apart the legs lie) lets it turn on a round there (`spread` in `frontroads.py`); the rest of the road stays where it is, to the point. After a change, walk them: `client/test/front-way.test.ts` goes up and down the roads to Eastgate, the Moor Pass and the Coast Road gate.
- **Paths are not drawn but found** (`trails.py`, `native/trail.c`). `PATHS` says from where to where and by which hillside; the path looks for its own way on the finished ground: as steep as is comfortable, turning where there is a ledge, never at equal distances, wandering where it is flat. `level`: only within a strip along the drawn line; `over`: along a crest; `ledge=(from, to, half)`: between these two spots it is at least so wide each way, where the hill falls away beside it. It cuts into the hill as deep as it is wide, by the page and the server alike (`cutRoad`, kind `path`). Steps of rock or logs, the low wall on the outer side of a bend and the stones thrown down the slope follow from the line and the ground: `client/src/render/env/continent/trails.ts`.
- **A narrow is one only if the ground beside it is shut.** `python3 frontline_feet.py`, then `python3 frontline_narrows.py`: every stretch of road or path under 26 m wide, and how long the way round is when it is barred from wall to wall. A few metres more means it is none.
- **What stands on a rock is seen from below only if the ground falls away from under its walls** to where the crag begins (the pins of `the rock of Eastgate`). A level top up to the rim hides everything on it. `keep` on a table saves such a shoulder from `forms.crisp`; `SOFT` and `LOBES_OF` in `saltmouth.py` say how far a place evens its ground.
- **What counts as shut:** on ground steeper than 0.84 nobody gets higher, whichever way he goes (`movement.ts`). A test that only compares neighbouring heights lets people climb a cliff aslant.
- **Not general yet:** `frontline.py`, `frontroads.py`, `frontout.py` and `frontground.py` import `saltmouth` and `saltshape` by name. A second zone needs that made a choice; `zoneform.py` needs nothing.

## Land by place: from the coast into the next zone
With `NEAR=1` (second world only, off by default) `theLand()` is several lands in one, and the place says which of them answers (`shared/src/continent/joined.ts`). The coast is the first and is never touched; each neighbor has a file of its own, in metres of its own.

| | |
|---|---|
| Which there are | `shared/src/frontline/near/lands.ts`: id, name, the way out of the coast that leads there (its gate then stands open), countries (names in `near/zones.ts`). `near/laid.ts`, written by `python3 nearlaid.py`: `at` (where the middle of its file lies: whole cells of 64 m), `area` (a closed line: along the border, round the pass, straight through the gate), `ends` (its other ways out, each with a gate that is shut), `through` (a pass two neighbors share: open) |
| Files | `shared/assets/frontline/<id>/`: `land.bin`, `land.json` as for the coast, and `lines.json` (roads, rivers, lakes, places; 20 KB), made by `npx tsx scripts/worldgen/near-lines.ts` after every change. In this order: `nearzone.py` for each zone, `nearlaid.py`, `near-lines.ts` |
| At the line | up to the line the coast's ground, to the bit; over the next 24 m (`BLEND_M`) from the one into the other. A neighbor's file has the coast's heights in that strip, and its road is the coast's own for the first 30 m behind the gate (`gate` in `nearzone.py`), so there is no step. The coast's own roads end there: what its file has further out is a gorge to nowhere |
| Lists | roads, rivers, lakes, places of all of them are there from the beginning and never change, so `contSites()` goes on saying "still the same land". Heights, water, growth only while the file is there |
| When | the page fetches it from 1500 m on (`client/src/game/nearLand.ts`; its helper unpacks it and hands it over), the server from 900 m on (`server/src/world/frontline/near.ts`), at once under whoever is put right into it; both give it up after five minutes with nobody within 1800 m. A page without it lets nobody over the line |
| Who keeps something | `onNear` tells when ground has come or gone, and where: collision, cells, chunks, woods, the arrow's grid, the round map |
| Has to be the same with and without | whatever server and page both work out from the coast (grounds of the places, the front's field) asks `theCoast()`, never `theLand()` |

- The map is wider with it: ±8192 m, which is as far as ground is drawn; caves lie 24576 m to the east instead of 12288 (`near/switch.ts`). Nobody may walk further out than about 8000 m from the middle of the coast.
- Beyond the line everything is theirs and one is cut off (`whose`, `cutOff`); the front, its camps and the hunts behind the lines stay on the coast. Whoever falls wakes up on the coast.
- Two neighbors of each other: their areas overlap by 24 m or more, the later one in the list is on top.
- `whole` in `near/here.ts`: the coast with its roads as they are without neighbors. The front reckons with that one; the coast that is drawn has its roads cut off behind the line.
- Tests: `server/test/nearBorder.test.ts`, `client/test/near-way.test.ts`; `WORLD=frontline NEAR=1 npx tsx tests/bots/frontBorder.ts` walks over and back against a real server, with delay. Pictures: `/preview.html?mode=continent&world=frontline&near=1&x=2952&z=625&yaw=236&h=2.2&hero=0&d=0`.

## The zones round the coast
Eastwood Vale, Western Moors, Western Cape, Southwest Cape (and behind them the Giant Forest, below): `python3 nearzone.py eastwood` (`moors`, `westcape`, `southcape`), half a minute each, with `WORLDGEN_CACHE` set.

| | |
|---|---|
| Cut out | `continent/near.py` writes `continent/near/<zone>.npz` out of the continent's working files (`CONTINENT_WORK`) |
| Drawn | `nearby/<zone>.py`: the words of `saltshape.py`, and `PASSES` (ways through the border), `POOLS`, `BAYS`, `FLATS` (sand the tide leaves), `ROADS`, `LANES` (no trees where one is to see something), `grows` (which ground carries what) |
| Made | `nearzone.py` (shape, water, roads), `nearout.py` (growth, files, a map with views drawn without a browser: `WORLDGEN_PICTURES`/shape-<zone>.jpg) |
| Written | `packages/shared/assets/frontline/<zone>/land.{bin,json}`: the coast's format on a grid of its own; `at` in land.json is where its nought lies on the coast's map, whole cells of 64 m |

- **The strip:** up to 180 m inside the zone the ground is the coast's to the centimetre, read from its land.bin; until 450 m it goes over into the zone's own. When the coast's land changes near its border, make the zones again. Between two of these zones nothing is shared; the moors and the vale have one pass in common, and there the roads meet at the same height.
- **Roads:** `nearzone.py` says when a bend of a road lies on itself; there a ledge stands across it that people cannot get up. Move a point of `ROADS`.
- **Blades of rock** out of open ground (`FINS`, the landmark of the moors) are put up after wind and rain have done their work; what is put up before (`SPINES`) ends as a hill.
- **Water behind the border** is no sea of the zone (`of_zone` in `zoneform.py`): where it was taken for one, the drawing came up out of every lake of the neighbor's valleys as a needle of rock 300 m high.
- **Wet sand:** `wet` in `grounds.ts` darkens the ground where it lies low, and with neighbors on (`NEAR_ON`) flat wet ground mirrors the sky.
- **Look:** new kinds of ground in `shared/src/continent/nearBiomes.ts` (a table without words for one takes those of the ground it is like), light in `client/src/render/frontline/moods.ts`, what the zone does to its colours and to people in `client/src/render/materials/used.ts`.
- **How far out things are laid:** whatever is put up cell by cell in the page has to reach `LAND_HALF` (8192 m with neighbors, 127 cells), not the coast's old edge. Buildings (`EDGE` in `env/continent/built.ts`) ended at 90 cells: no walls, no far gates beyond 5760 m.
- **What people have built there, and what the sea has left:** the two capes have things as large as a village or a ship, each once. Where they stand is data on the shared side (`shared/src/frontline/near/capes`: `south.ts` rocks, bridges, lights, mills, arches; `west.ts` wrecks, port), worked out from the land while it is here, the same on server and page; `cells.ts` gives walls, clearings and small things to `frontCell`. What they look like: `client/src/render/frontline/capes`. `stage.ts` keeps each of them in three forms, and the plainest of all of them in one draw call as far as the eye goes; `moving.ts` has kites, sails and gulls in one more.
- **Rope bridges** (`boards.ts`) are floors for feet (`setFloors`). Bridges end where a rock is level; after every change of the rocks (`HOLMS` in `nearby/southcape.py`, drawn by `holms.py`) `capeBridges.test.ts` walks all of them both ways.
- **To see one:** preview `?mode=continent&world=frontline&land=eastwood&x=&z=&yaw=`; `&goods=` for the raw goods.

## Large things of the neighbor zones
Each of them has something one knows it by from two miles off (owner, 31 December: "Retain those extreme variances"). What is too large and too crooked for the kit is sculpted:

| | |
|---|---|
| Form | `scripts/worldgen/sculpt/clay.py`: solid is said as a distance, metre by metre, and written down as a block of bytes. `sitters.py` the seven giants (each a row in `SEVEN`: back, head, arms, crown, what is broken off), `oak.py 38` the oak bridge (`ROAD` is the road as it goes past her: read it off the land when that road moves; its second line of output is `near/oakTips.ts`). `--look <file.jpg>` shows a form in half a minute without a browser |
| Place | `SEATS` in `sculpt/seat.py`; `python3 seat.py moors` (`eastwood`) writes `shared/src/frontline/near/sights/<zone>Laid.ts`: height and the discs one runs into, measured on the land as it is. **Always after `nearzone.py`**; `nearSights.test.ts` says when it was forgotten |
| In the way | `shared/src/frontline/near/sights/<zone>.ts`: what of kit, walls and clearings belongs to it, for server and page alike; `near/cell.ts` hands it out cell by cell while the zone's ground is there |
| Drawn | `client/src/render/frontline/near/<zone>.ts`, one marvel per zone, fetched when its ground has come: `skin.ts` lays a skin over a block at three degrees of fineness (`large.ts`), `stone.ts` paints rock or bark, `longFall.ts` the fall, `wildHerd.ts` horses nobody can touch, `drifting.ts` leaves in the air |

A zone without a line in `SIGHTS` and `PAINTERS` has nothing of this. A bridge whose place `grownOver` names is not drawn: something else stands there.

## The Giant Forest: a zone behind the others
It lies behind Eastwood Vale (Forest Pass) and the Southwest Cape (South Road) and has no border with the coast. The square of the game ends 8192 m from the middle of the coast, a kilometre before the continent's own border of this zone: `ENDS` in `continent/near.py` shuts it there with a ridge, and the two far roads (Timber Pass, Timber Road) end at shut gates on it. Nothing of the square has changed.

| | |
|---|---|
| Ways in | `INLAND`, `NEXT_TO` in `nearby/forest.py`: no road of the coast, but passes the neighbors have already, point for point. Along the crest its ground is theirs (`neighbors` in `nearzone.py`). In `nearlaid.py` it is `BEHIND`: it comes last, lies on top, and the lines of the four others stay as they are to the byte; only their two gates stand open now (`through`). `lands.ts`: `door` in place of `exit` |
| Trees | `GIANTS` in `nearby/forest.py`: name, place, thickness, height, season, shape. Each has a mound with the backs of her roots in it, roads go round her, or through an `arch`. `python3 sculpt/grove.py` writes `near/sights/forestLaid.ts`: **always after `nearzone.py forest`**; `nearForest.test.ts` says when it was forgotten |
| How one is built | `shared/src/frontline/near/forest/form.ts`, in the manner of the giants of the first world (`realm/giants/form.ts`): a bundle of strands that are legs, trunk and limbs in one. `BUILD` has a row for each shape. Both sides work out the same; no file is loaded for them. No root lies across a road |
| Drawn | `client/src/render/frontline/near/forest/`: `trees.ts` (near, lean, far, and a hull for all the rest, by squares of a kilometre; the hulls are there as soon as a neighbor's ground is, so one sees the crowns over the mountains), `crown.ts`, `stump.ts`, `light.ts` (what is in the shade and what is not, shafts, mist), `dress.ts` (what tells how thick she is: fungus one could stand on, small trees in her forks, ferns, moss in tongues) |
| The crowns meet | `scripts/worldgen/forest-roof.ts` lays heaps of leaves in three storeys into the room between the trunks, each on a long bough of the nearest tree, over the heart of the forest and nowhere near its edges (`OPEN`), and picks the few places where a shaft of light comes out of them: `forest/roofLaid.ts` |
| Who lives there | `scripts/worldgen/forest-places.ts`, last of all: the Vhar's forts, port, camps, patrols, cloths on the trunks, the land of stumps, and the two villages of the elves; writes `near/sights/forestPlaces.ts`. Walls and floors `forestHeld.ts` and `near/forest/gallery.ts` (the road round the eldest tree, the felled giant, the piers: functions of a place, the same on both sides); drawn in `forest/works.ts`, `elfHouses.ts`, `felled.ts`, `smoke.ts`; alive in `server/src/world/frontline/tales/forest.ts`. `nearForestFolk.test.ts` walks it |
| Order | `nearzone.py forest`, `nearlaid.py`, `near-lines.ts`, `sculpt/grove.py`, `forest-light.ts` (where the sun comes down), `forest-roof.ts`, `forest-places.ts` |

## Moving something
- Coast, crests, valleys, lakes, volcanoes, lagoons, delta arms, river names: `sketch.py`, in metres. Needs `grow`.
- A country's own landforms: its paragraph in `shape.py`. Needs `shape`.
- A settlement, its name, a road, a region's heart: `places.py`. Needs `people`. Remove the id from the lock file if it is to move.
- What grows where: `biomes()` in `countries.py`. Needs `pack`, half a minute.
- What the ground is like below five metres: `land/texture.ts` and `detail()` in `land/ground.ts`. Needs no bake, but server and client have to change together.

## Decided
- Heights: 2049 by 2049 at 5 m, in 2 cm steps, guessed from their neighbours and deflated: 3 MB. Maps at 10 m. All in one `land.bin`, `land.json` says what is where.
- Below 5 m everything is noise from whole numbers, no `Math.sin`: the last bit is the same on the server and in every browser.
- Every plate of the Riven has gone over to one of four elements; that is the only region where neighbours need not get along.
