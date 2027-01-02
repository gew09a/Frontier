# The second world: The Crossing

A war for a land, node by node. The design is the owner's (his page of 28 December); this page says how it is built. Working title of the mode "The Crossing", of its first land "The Saltmouth Coast" (in older notes "The Far Shore"); in the code it is `frontline`. There will be many lands. A land has an id (`shore`), a node is `<land>.<n>` for ever, and code never writes one down: it asks the plan.

## The frame, and why

**The second world is the same program once more, in a process of its own, with other data.** `WORLD=frontline` makes a server play it; without it a server plays the Aldermark, as ever.

Measured on 28 December (sources through tsx, no players): the Aldermark's server holds 797 MB and listens after 10 s; the second one 248 MB and 6.5 s. Both worlds in one process were not chosen, because nearly every table of the old one (countries, holds, finds, caves, craft nodes, plans of towns) is laid out while its modules are loaded, once per process, and one hundred places ask them without saying for which land. Two processes leave that alone, and neither world can bring the other down.

| | where |
|---|---|
| Which world this process, page or helper thread plays | `shared/src/which.ts` (`WORLD`, `AT_HOME`, `isHere`), said before the first module runs: by `WORLD=` on a server, by `index.html` for a page, by its name for a helper thread |
| What it is called, its countries, where one arrives | `shared/src/frontline/world.ts` |
| Its land | `shared/assets/frontline/land.{bin,json}`, the old format, made by `scripts/worldgen/frontline.py` from the drawings in `farshore.py` and `frontlands.py`; zone id `continent`, because the big land's code asks for that name |
| The lands: nodes, ways, what lies between | `shared/src/frontline/lands/`, a file for each; one plan of them all in `plan.ts`, questions to it in `theatre.ts` |
| What stands there and never changes | `standing(id, make)` in `shared/src/frontline/install.ts` |
| What runs on the server | `server/src/world/frontline/parts.ts`: a line for each part (`settle`, `run`, `arrived`, `leave`). One that breaks is a fault in the log and takes no other along. The last one, `book`, writes down what has happened in the step |
| Its light | `client/src/render/frontline/moods.ts` |

**One door.** The first server starts the second (`server/src/neighbour.ts`) when `SECOND_WORLD=1`, starts it again if it ends, and takes it along when it goes. It listens on this machine only; players reach it through the first, under `/frontline/api` and `/frontline/ws` (`http/neighbour.ts`). So one address, one port, one program to start. The door gives its own answer when nobody is behind it, when it takes longer than 20 seconds, and to whatever is asked there that does not exist; it says who somebody is, whatever he says himself.

| How the game is started | Second world |
|---|---|
| `npm run dev`, `npm run dev:embedded`, `npm run sandbox` | on; `-- --one-world` or `SECOND_WORLD=0` leaves it out |
| `npm start` (online), the Windows package | off, until `SECOND_WORLD=1` is set. Off: nobody sees it, nothing of it runs, no table of it is made |

**What is being tried** (`scripts/tried.mjs`) is on in development and off in `npm start`. There the environment of the server switches it, each by itself and without a new build: `DEEP=1`, `FRONT=1`, `LAND=new`. `NEAR=1` (one can walk out of Eastgate into a first rough Eastwood Vale, [worldgen.md](worldgen.md), "Land by place") is off in development too. The page hears of it from `/api/config` of its world, remembers it and is laid out anew once if it was laid out for something else (`client/src/game/said.ts`, `asTold` in `worlds.ts`). In `npm start` the first world keeps its own bodies, trees and houses also where the art team's are in the build, until `FIRST_WORLD_ART=1`.

**The owner's tools** (`DEV_CHARACTERS`) go by who has the name in the first world, and hold in both.

**What it costs:** `node --import tsx tests/production/both.ts` after `npm run build` (both worlds, people in both, memory and steps; `LIMIT=1024,1` for a small container).

**One database, one account.** The second world has a schema of its own, `frontline`, with the same tables as `public`, brought up to date by the same migrations and by those in `migrations/frontline` (numbered from 501), so every query and every rule about saving holds there without a word changed. Accounts and logins are `public`'s (`db/worldSchema.ts` says how). Characters, their things, their place, friends and feedback are kept apart.

**What passes between somebody and the war is one thing.** Goods he hands in, gear for the soldiers, what lay in a wreck or a cache, what he gets for ending trouble: whoever changes both calls `together(f, people)` (`war/state.ts`) in the same step, and both are stored in one transaction. Without it a server that falls between the two saves has the goods twice, or not at all.

**Whoever comes back** after an hour or more reads what has become of the places meanwhile, what is announced, and where the front runs (`shared/src/frontline/away.ts`, `war/away.ts` on the server, `ui/frontline/away.ts`). It comes out of the war's book (`front_history`); whoever has something that people should read the next day calls `note` (`war/state.ts`) and gives its kind a weight in `WORTH`. `/war away 24` shows it as if one had been gone for so many hours.

**On the page** the choice stands at the top of the start screen (`client/src/game/worlds.ts`). Another world means the page is loaded anew. The tab remembers its world and comes back to it after a reload or an update; the browser remembers the last one for the next visit. `?world=frontline` in the address wins over both.

## People and quests

They run by the code of the Aldermark (`server/src/world/vale/tales.ts`, `realm/tale.ts`): the same windows, arrow, log and saving. What is different stands in `shared/src/frontline/tales/`, and the server's side of it in `server/src/world/frontline/tales/part.ts`.

| | where |
|---|---|
| One land: who has a name there, what they want, in their words | a folder like `shore/`, one `LandBook`, a line in `index.ts`. The ids of its nodes stand in `shore/nodes.ts` and nowhere else |
| The first evening: nine pages in one row. The second is a weapon of one's own, made at the smithy of the camp (`gear/smithy.ts`) out of two trees and a lump of ore before the gate, and put on; `first` in the book, from which on boards have something for him, is the sawmill, the fourth | `shore/pages.ts`; where the lamp, the rise and the three who count us are: `shore/nodes.ts`. On the server `tales/watch.ts` (what comes to the lamp at night) and `tales/counters.ts` (the three). `ready` in the book: whoever has that page is told of the war |
| From theirs to ours, for every node of every land | `chain.ts`: somebody sends one there, a picket, the line, goods for the siege camp, camps, captain and banner, wagons, a wall, and what comes out when the army has gone. A step that has no sense there (no line, no siege camp) is left out (`hasSense` in `told.ts`). Words of a node's own in the book (`words`), else those for its kind of place (`common/places.ts`), else those for everywhere (`common/chain.ts`). Nobody written down: a lookout and a steward are made up |
| War boards | `work.ts`: templates (war gates, dens and ruins beside a place among them, under the names of `incidents/names.ts`), and for each a reason why it hangs there just now (`REASON`); three at a time, others every hour. Words in `common/notices.ts` |
| One quest for each thing one can do besides fighting, or would walk past: horn, goods, building, spare gear, workshop, hall, war gate, cache, old beast, mark | `shore/firsts.ts`. A new thing to do in the game wants one there |
| For how many a thing is | `size.ts`, by the sizes of the war (`frontline/size.ts`): said on card, board, map and tracker; whoever has not got three fifths of so many is led elsewhere by the arrow, and nobody is kept from trying |
| Finding others for it | "Look for others" in the log; `server/src/world/party/seek.ts`. Whoever looks is listed to everybody for half an hour and can be joined at once. A party holds five: for ten and more several parties go to the same place, and nothing joins them yet |
| What leads on after the ninth page: the captain's white map | `shore/thread.ts`. No numbers, nobody has to; each piece asks only how the war stands (`ours`, `least`, `theirs`), and where there is a choice any of them will do (`or`, `mark`, `ends`) |
| How the war goes, in what people say when nobody wants anything of them | `mood.ts`: `lost`, `won`, `far`, `begun`, read off the land alone; whoever has `says` in his row speaks of it, with the name of the place, once before anything else. The camp at the portal is `shore/camp.ts` |
| When a quest is told, what the land has done of it already, when it is over | `told.ts`, pure; it is handed how things stand (`view.ts`, the same on both sides of the wire) |

What a newcomer is sent for has to be got to, and be quiet. `client/test/front-way.test.ts` walks from the portal to every trunk, vein and flax bed near it, to the rise and to the three who count, by the arrow of the page and with the feet of the game; `frontTales` looks that no node of the land lies under a wall. The arrow goes from one heap to the next by how near it is and how near to home (`HOMEWARD` in `vale/tales.ts`): by nearness alone he dug himself out to the Salt Teeth. Whoever moves a place, a line or a nest runs both.

**What the first evening asks most of lies in heaps** (`HEAPS` in `scripts/frontline/lay-materials.ts`): seven to nine lumps of ore on each of three slopes (two along the edge above the shore, one below Lookout Hill), seven beds of flax in each of three corners of the meadows, 140 to 340 m from the portal, and ore never on flat ground (`HEAP.least`). Until 2 January the evening took up to 67 of iron or 49 of flax from one person; since the plainest gear costs a third it is about 25, and for the first weapon four lumps and four fallen beeches lie before the gate, 60 to 110 m from the bench (the last numbers of `f_longgrass` in `gear/spots.ts`, put there by hand; the script keeps them, and `frontSmithy.test.ts` looks that no tent stands on them). A lump gives 2, and what he has taken is not there again until the evening is over; with twelve lumps spread round the camp, as it was until 30 December, a warrior ran up to 880 m for the next one. Whoever asks for more of something on these nine pages, or moves the portal, looks at that number first. Timber needs nothing of the kind: more than sixty trees that can be felled stand within 260 m (`server/test/frontTrees.test.ts`). To see it: `/preview.html?mode=continent&world=frontline&hero=0&x=-300&z=-800&yaw=-130&h=22&pitch=-18&veins=300`.

**Who has what** (the owner, 2 January: "My quest log is WAY too full for barely starting. Make some of them chains if you have to", "a quest giver [may] have more than one, but that should be an exception, or as you enter a new zone", and "Quest givers should have their amount of quests....not dependent on the player's quest log. Just either spread the quests out, or add a lot more chain quests"): nothing looks at anybody's log. Every quest names what comes before it (`after`), and that is all there is to it:
- At the portal everybody has one thing at a time and the next when it is done. What lies at one place comes in one go from two or three people (the sawmill: saws, prisoners, ladders; then its overseer and its hounds), what lies further on hangs on what lies nearer: sawmill → iron diggings → marks; the wounded → burial ground → old battlefield; kennels → herds → flax fields. Nothing that takes more than two people, and nobody with a name, stands in the way of a chain, but at its end.
- After the nine pages the camp has ten things for somebody who has done nothing else (it was 42): seven people with one each, two teachers, and the captain, who names one place at a time, the nearest first.
- Two teachers at a time: each lesson comes after the last but one of the class (`lessons.ts`).
- A scout before a place of theirs says nothing before the ninth page, and then one step after the other: outpost, line, goods, camps, captain (`way` in `chain.ts`); some have something beside it for whoever is alone.
- A war board begins after the ninth page and has three notices, whoever reads them (`MOST` in `work.ts`).
- In a place that has just become ours four to six people have one thing each.
Test: `server/test/frontQuestChains.test.ts`; with TRACE=<file> it writes down who has what after every page.

Rules that hold for all of them, and are tested (`server/test/frontTales.test.ts` plays every one):
- A scout lies before a node while it is theirs (`lookout`), on our side of the line and of the picket, and stands at its banner afterwards; settlers are there as long as it is ours. So whoever gives a quest is where the arrow says.
- `open` says how the node has to stand for it to be told, `keep` for how long whoever has it keeps it. When the war ends that, or nobody is left to hear of it, it is paid in full and leaves the log.
- What somebody else has done counts: a camp that lies in ashes is broken. `fresh: true` where it should not.
- What came before a quest need not be done if the war has made it impossible: whoever comes late has the first evening like everybody, and goes on where the front is.
- Nothing hangs on a board for whoever has not done the land's `first`.
- What only he himself can have done (`horn`, `cache`, `rare`, `mark`, `wear`: a made weapon in his hands) is read off him once a second (`hisOwn` in `part.ts`), so it counts however he came by it. `made` with a `plot` counts only at the bench of that place.
- `leads`: the arrow has him do first what there is within 300 m, then this. `aside`: never the arrow. Whatever is `hard` in `firsts.ts` is `aside`.
- Whoever stands at the portal stands on free ground however far it has grown, and nobody else with a name within 5 m of him, or F picks the wrong one.
- No levels in a text, no compass word without a look at the map, at most 48 words to a `text`.

**A new land** needs nothing: it has a lookout, a steward, six quests and a board at every node as soon as it is in the list of lands (a test plays one with an empty book). Whoever wants to write about it makes a folder like `larder/`, the smaller of the two, and puts its book into `WRITTEN` in `index.ts`. The step by which one comes into a land may be written out in its book (`own`, `go_0`), so that the road there is part of it.

`tests/bots/frontEvening.ts` plays the first evening alone, each class, by the arrow (`TRACE=1`, `START=8` from that page on, `MOST=60` minutes, `SEED=2` only that one). **2 January, with the weapon as the second page and the plainest gear at a third:** the first weapon made and worn 2 minutes after arriving, the whole evening 27 to 36 minutes (bots, every class, one death at most). Whole evenings of 30 December on the Saltmouth Coast, seeds 1 and 2, power by hand at the end 104 to 105: warrior 48 to 52 min and 2 deaths, mage 40 to 42 and none or 1, ranger 36 to 40 and none; first weapon 3 to 5 minutes after it was asked for, armor 7 to 11 (mage, ranger) and 13 to 14 (warrior). A person reads, looks about and gets lost, so rather twice that. Evenings measured before that day are too long by 25 minutes each time a tree was wanted: the bot knew only the trees within 130 m, the arrow those within 240, and then it stood still until one had grown again.

`tests/bots/frontPages.ts` is older than the nine pages and still plays the old ones; it wants to be rewritten or thrown away. It plays the captain's orders, or the quests of any node of the shore, with real fights, and says how long it took.

## The war, by size of group

Every fight in it is made for a size of group, as dungeons and raids are, and nothing goes by how many are online. The sizes and how many of them stand there are in `size.ts`, every other number in `tuning.ts` (`WAR`).

| | for | stand there | in squads of |
|---|---|---|---|
| picket on a road | 1 to 3 | 20 | 2 to 4 |
| post, a stretch of the line | 5 | 70, 24 | 4 to 6 |
| works, village | 10 | 110, 140 | 6 to 9 |
| war camp | 15 | 180 | 8 to 12 |
| town, the raid that wins the land | 20 | 300 | 10 to 14 |

| Step | What one does | Where |
|---|---|---|
| The road | A picket of theirs keeps every wagon back; burnt it stays burnt for six hours, and with four of ours in it (F, goods of the place next door) no column of theirs gets through either | `pickets.ts`, `war/pickets.ts` |
| Before it | Places for ten and more: a siege camp on our side (F on the ground marked out for it), goods by hand and by wagon, hands, then rams out of the workshop behind it. It is where one wakes up, and while it stands the breach in their line stays open. A post needs none; a town besides that every place that feeds it ours or besieged as well | `war/before.ts`; the spot and what stands there `war/yards.ts` |
| The assault | The camps before it, then quarter by quarter, one for each lobe of its ground, the middle last. In the last ones an officer: a fight of his own, with something to do for whoever holds, mends or shoots. His quarter does not break before he has fallen. Towns and war camps have streets instead | `places/quarters.ts`, `officers.ts`, `places/streets.ts` |
| Who has the say | He comes when nothing is left between him and us; then the banner, three or four waves, wagons. What people bring shortens the loading; with empty stores they set out after twenty minutes all the same | `war/theirs.ts`, `war/contest.ts`, `war/wagons.ts` |
| Holding it | They come back one party after the other, made for five or for ten, in three lots; nobody marches out of a place that is besieged. Where nobody of ours is, soldiers, walls and stores hold out for hours, never for ever | `war/press.ts`, `war/ours.ts` |

- **What has fallen stays down** as long as somebody of ours is about and half an hour longer (`WAR.place.holds`). After that whoever is left spreads out again, a squad after the other, and officers come back to quarters that are nearly whole. Those who are missing come on the road: a column of forty in two and a half hours, out of a place that can spare them, and not over a road on which we hold a picket. So a group that gives up finds next evening what the war has made of it.
- **`war.budget`** is how many of them live at a place. Whoever stands in a camp, a quarter or a street is one of them.
- **Slightly scaled**: a man is worth what `WAR.men` says for that size, and between four fifths and one and a quarter of it by who is within 75 m (`server/.../war/measure.ts`). More people than it is made for make it easier.
- **With nobody on** nothing falls and nobody marches, but by a night attack that has been announced.
- **By rules** (`rules.ts`: `advance` lets time pass, `deed` is what somebody has done) everything goes on where nobody looks; where somebody does, men of flesh fight it out and report. They stand in squads on the ground the layout gives them (`squadsOf`), asleep, drilling or on a round until somebody has woken them; a squad is one pack and comes together (`server/.../war/squads.ts`, `people.ts`).
- **The board** over a place says what is wanted next (`theirs()` in `client/src/ui/frontline/words.ts`), and the arrow of a quest leads there. What somebody has done for a place, men and goods, he reads on it himself.
- **Bots**: `frontPicket.ts warrior 14 p_1` one to three at a picket, `frontHold.ts shore.1 5 15 8` so many at a banner of ours that is wanted back. `NEAR=1 STRENGTH=15 TRIES=2 UNTIL=staging npx tsx tests/bots/frontSolo.ts 1 five` (`eight`, `ten`, `twelve`, `fifteen`, `twenty`): what has to happen before the assault has happened. The same seed is not quite the same run: judge by several.

## The places of the natives

What stood in the country before we came. A node names a kind (`place`) and whoever commands there (`lord`, a name in `foes.ts`); everything else follows from lists, so a further land needs no code.

| | where |
|---|---|
| Kinds: `village`, `works`, `post`, `town`, `warcamp`. Houses, walls, towers, tents, work, by step of alarm | `shared/src/frontline/places/kinds.ts` |
| How a kind is put on the ground, burnt, mended and lived in by us | `layouts/natives.ts`; the outer camps, with a fire and tents for every squad, and the seat of whoever commands in `layouts/theirs.ts` |
| Quarters: what they are about, who stands in them and at what, which houses | `places/grounds.ts` (`THEMES`, `QUARTERS`) |
| Lanes, what divides quarters, grounds of the squads; houses wall to wall | `layouts/lanes.ts`, `layouts/quarters.ts`; `layouts/rows.ts` |
| Four steps of alarm, `ready` 0 to 3: asleep, warned, held, besieged | `places/alarm.ts`, every number in `ROUSE` |
| The war camp before the main place of a land, part by part | `places/answer.ts`, every number in `ANSWER` |
| People run indoors, squads leave what they were at | `server/src/world/frontline/war/bell.ts` |

**What it looks like.** What the Vhar build stands in `client/src/render/frontline/nativeKit.ts` (`vhar_hall`, `_mast`, `_post`, `_fence`, `_hide`, `_furnace`, `_loft` and `_row` where they live close together, and for a main place `_great`, `_wall`, `_gate`, `_tower`, `_stakes`, `_seat`): whole trunks, tarred, laced hides with soot in them, tusks, dried red, chalk. Kinds and footprints in `kinds.ts`, their lights in `nativeLit.ts`; huts are the north's `hide_hut`. Nothing with the Host's white hand belongs there. What makes a village of the houses (trodden ground, fences, posts, hides hung up) is `layouts/lived.ts`; it comes last and keeps off every door, gate, road and pair of feet. Of the huts about the middle (`close`) every other one goes when our wagons come.

**Whose land it is, one sees at once.** Eighty years of the Vhar, over their own houses and over other people's walls: long torn cloth the colour of dried blood, tusks at every way in, fire, faces on posts, cages. The land stays as bright as it is; these are the largest made things in it. What is done there is shown before or after, never itself: no bodies, no wounds, cages with nobody in them.

| | where |
|---|---|
| How much of it stands where, by rank of the place: `RANK`. A watch gathers round its cages, a village and a work camp round an altar in half a ring of faces, the war camp round a fire that never goes out, with a drum, a town has a temple. Banners at every way in, a tusk gate and torches at the main one, fire towers, cloth down every wall of stone; round war camp and town the meadow is beaten earth | `layouts/reign.ts`. The camps before a place: `theirs.ts`; pickets: `war/yards.ts`; the temple stands behind whoever commands (`keepAt` in `desk.ts`), and the wall goes round it |
| Ours | as soon as our banner stands the cloth is burnt; when our wagons have come all of it is gone. Stone stays, cold and with our colours: `vhar_temple_cold`, `vhar_pyre_cold` |
| Kinds and footprints, one kind for each thing | `kinds.ts`, `ReignStructureKind` |
| The two one walks up on: decks for the steps, a slope for the stair | `stepped.ts`, numbers only; whoever draws them keeps to those. `server/test/frontReign.test.ts` walks up |
| How they look | `client/src/render/frontline/empireKit.ts`, `templeKit.ts`: **a first idea; the art team decides how art looks.** With `?land=new` 25 kinds are played by theirs: one row each in `artKit.ts`, and nothing else has to know ([art-land.md](art-land.md), "The Empire's things") |
| In few draw calls | `reignPack.ts`: three lots, the older small kinds of theirs among them; their lights as well |
| Smoke by day and red light by night, from the next country, one draw call for all places; the temple beyond the distance at which buildings are drawn | `horizon.ts` (not in Potato) |
| The slow drum at temple and war camp | `client/src/audio/frontline/drums.ts` |
| Where they bring people, in the open: The Ritual Ground, The Fire Hill | two rows in `haunts/list.ts`, no quests yet |

**Two kinds of fortification, never to be taken for each other.** What the Vhar have had for generations is dressed stone and iron (`oldKit.ts`, kinds `old_…`): towns, gates of the land, passes, bridges. What they have thrown up in weeks because we came is raw timber and wet earth (`fieldKit.ts`, kinds `field_…`): the lowland, crossings, the ground before the old walls. No hide, horn or paint on either. Sizes in `kinds.ts`; outside is +z.

| Stone | | Timber | |
|---|---|---|---|
| `old_wall` | 5 m long, on the ground of `vhar_wall`; 0 clamped and ivied, 1 mended, 2 pier and anchors, 3 slit and a lost tooth | `field_palisade` | 5 m long; 0 plain, 1 gap stuffed with brushwood, 2 patched with boards |
| `old_tower` | where a wall turns or ends; 0 ivy, 1 a fire basket | `field_half_palisade` | the end of one still being built; one shoots over it |
| `old_gate`, `old_shut_gate` | the same gatehouse, 6 m clear; bars up and leaves open, or bars down: then nobody gets through | `field_gate` | 5 m clear, its leaves stand open |
| `old_watchtower` | alone over a pass, a beacon on top | `field_lookout` | four trunks and a floor |
| `old_bridgehead` | at the end of a bridge, the river behind it (-z) | `field_stakes`, `field_barricade` | before a wall; across a road |
| | | `field_cart`, `field_stumps` | what was left lying: beside whatever is of timber |

To look at any model on the land without a layout: `/preview.html?mode=continent&world=frontline&hero=0&d=0&h=1.8&x=-1550&z=518&yaw=180&set=old_gate:-8:27,field_palisade:6:15:-8:1` (kind : metres right : metres ahead : turned : which look; `preview/set-look.ts`).

**As large as it is.** Every circle of the level ground the map has drawn (`NodeDef.ground`) is a quarter of a post or a works. A village, a war camp and a town have a `core` instead: a square where the roads meet, a lane round it and one further out, alleys, houses wall to wall on both sides of all of them, small ones behind, two quarters by which one comes, two at the sides, the square, and on the far side whoever commands. A town has a gate before the gate, a ditch with stakes, a gate in every lane that leads on to the next quarters, and a wall round the lords' ground; a village pens and fields round it. Order on the ground: lanes, borders, squads, houses, the rest; what comes later makes room. One squad always has ground beside a lane, for its officer, before any other; `guard` and `patrol` stand in the lanes themselves.

**Where they stand.** `squadsOf(node, key, men, officer)` hands out exactly so many places, squad by squad, always the same ones: `q0`… the quarters, `st0` to `st2` the thirds of the way through a town or a war camp, `c0`… the camps outside. With each: what they are at while nobody has woken them (`habit`), the round of a patrol (`way`), and the door out of which whoever is missing comes (`door`).

**Laid out in pieces.** A town takes a quarter of a second to lay out, and nobody who plays may wait for that. `layAhead(node)` does the next piece, some milliseconds, and says true when all is there. The browser gives it 3 ms of every picture for the nearest place not yet laid out (`client/src/game/frontGround.ts`), the scenery does without the place until then (`wait`); the server takes a piece with every step for what lies ahead. Whoever asks for `layout`, `ringAt` or `squadsOf` before that waits for the whole of it, so do not ask for a far place without need.

**Alarm.** The first step a place takes by itself: a camp of it has fallen, a neighbour is ours, or somebody fights between its houses. For the next two a party has to march there along the roads; stopped on its way, it changes nothing. Left alone for an hour and a half a place goes back a step. The step says what stands there and who lives there; how good the men in the camps are is still said by the alert (`tierAt`).

**The answer.** From alert 30 on a column sets out for the main place of a land out of the land ahead, by the road through the gate, one in five hours; each pitches a part of a war camp before its walls, two at most. Where no land lies ahead they simply come. Parts are camps like the others, numbered after those of the plan: whoever goes over `war.nodes[id].camps` must not look every one of them up in the plan.

**The way through a town.** A `town` and a `warcamp` have three stages between the gate and whoever commands, each won in its own way. Which, what they are called, who stands there and what decides them is a list: `places/streets.ts` (every number in `STREET`); how it goes by rules `places/storm.ts`; where it stands `layouts/streets.ts`, measured out from gate, banner and captain, so a further town needs nothing; who runs, comes and falls `server/.../war/streets.ts`.

| Stage | What stands there | What decides it (F) |
|---|---|---|
| Barricaded street | two barricades, slingers on decks (`up`, `EnemyEntity.perch`) | a pitch kettle: they pour it on whoever stands before it; tipped over it burns them |
| Beacon yard | the open middle | a beacon that calls more, up to four in ten of a full stage (`STREET.called`): they have lived there; as long as it burns the stage does not break |
| Last ring | a ring round the command | a bell that calls more; a store: set on fire, a third of them runs to save it |

- **Order.** Camps, ward, streets, then three who have the say (`STREET.say`); all three have to fall. A stage breaks when its officer is down and hardly anybody is left; those run to the next one and are counted there. Then they come once for what they have lost (`push`). The squads of a stage stand in the order in which one comes to them from the gate (`stagesOf` in `layouts/index.ts`), the first of them at what decides it.
- **In a town nobody has to fall twice.** The last quarter of a camp runs for the gate. A camp left standing sends its men in behind whoever is in the street.
- **War camp.** A part has two thirds of a camp's men; every other one has an engine that throws at whoever fights before the gate or in the first street.
- **What is won stays won** while somebody of ours is within reach of the place, and half an hour longer (with nobody on at all the time stands still, as everywhere at night): stages, camps, things seen to. Whoever falls wakes one stage behind the last that is ours, before that in our siege camp. Two of our soldiers hold each stage, and with each one taken the horn may be blown again.
- **Side ways.** The other gate leads past the first street; near the store a length of the wall has come down. Store and bell can be seen to at any time.
- **The end.** With the last of the three the land falls: whoever lives there runs down the road into the next land, our banner is up, and wagons that have been waiting 210 m off roll in; it is `staging` until they have unpacked.

**Houses** stay whoever wins. About four in ten burn, some when their captain falls, more when our banner stands, the rest when we have it; they are mended at growth 2, looking like ours; the rest looks like theirs for ever. When they take a place back, what we had begun to build stands there burnt.

**Ours, between the fixed buildings:** `layouts/settled.ts`. The first evening a fire and what came off the wagons; with a palisade cottages, a well, stalls, lamps; with stone a street of narrow fronts beside the way, sheds behind them, paving where carts turn. At the portal the way of those who came through, with what they dropped. Nothing stands between a gate and the banner.

**Along the roads** something small every hundred metres or so (`SIGNS` in `wayside.ts`): posts, a cairn, graves, a broken cart. A further land has them by itself.

## What people wear

Whoever fights here is drawn in things of his own, on the bodies there were already: `client/src/render/frontline/wear/`. The tables (`foes.ts`, the halls) still name the old Host's body, and voice, blood and icon go by that; `wear/index.ts` finds what he is drawn in, by his id, his body and his rank.

| | where |
|---|---|
| Whose colours, light against dark first: shore, Larder, the land beyond, ours | `hues.ts` |
| Every single piece: hides, tusks, shields, paint, weapons | `pieces.ts` |
| The ranks, each with one thing in his outline nobody else has; captains; dogs; our soldiers | `vhar.ts`, `lords.ts`, `dogs.ts`, `ours.ts` |
| What the server has a say in: `kit`, `<land>/<0 to 2>` or `ours/<0 to 2>`, sent where a player's clothes go (`EntityFull.gear`) | `shared/src/frontline/worn.ts` |

**How much** somebody has on (0 to 2) goes by the alert and the alarm of his place when he appears; whoever is there already keeps on what he has. The Oathshield wears the colours of the land ahead, because he has marched in from there. A column wears those of the land it comes from. **Ours** go by what has been handed in at their barracks (`barracks.ts`): the camp's own; plain or good; fine or better. It is seen within a second, and wears out where one sees it.

**A further land or captain needs no line here.** A land without colours in `hues.ts` gets mixed ones, a captain without an entry in `LORDS` gets his things out of the same chests by his name. Whoever wants to choose adds an entry.

Rules, held by `client/test/front-wear.test.ts`: no two ranks cover more than four fifths of the same outline; ours are cold and theirs warm, on the axis that is left to whoever sees red and green alike; round hats, straight shields and the white strip are ours, horns, fur and round shields theirs; no regalia of a real people. A common soldier stays under 5300 triangles, a captain under 7100, one draw call each as for every body.

In the second world whoever shoots has a sling: the old Host's quarrel is called Slingstone here and flies as a stone, with the same numbers (`FRONT_ABILITY_NAMES`).

To look at them: `/preview.html?mode=continent&world=frontline&node=shore.1,enemy,0&men=0&right=-60&ahead=40&d=6&hero=0&row=front:spear(larder/2),ours.sword(ours/1)&far=8&gap=1.75&t=0.84`.

## Money and vendors

The counters, the bank, the signs and the saving are the first world's (`data/vendors.ts`, `server/src/world/vale/trade.ts`, `bank.ts`); everything that is different stands in one table, `shared/src/frontline/trade.ts`.

| | where |
|---|---|
| Who trades what at the portal, his sign and what stands under his name; in every place that has been taken whoever has the say there (`leads`) sells general goods, buys everything and keeps people's things | `FRONT_COUNTERS`, `AT_CAMP`, `tradeOf` |
| Coins: in the purse of whoever is a person (`purseOf`, by rank and strength; `frontPurse` says who is one), in the last of a hall, and for every quest by its `deeds` (`questCoins`) | the same page; `server/.../gear/spoils.ts`, `halls/loot.ts`, `tales/write.ts` |
| What things are worth: stuff by its step (`stuffWorth`), gear at four tenths of what it brings in the first world (`gearWorth`), what the camp hands out one copper | the same page |
| What is for sale to wear: half a step better than the camp's own, and no more power; the first thing one makes is better | `gear/plain.ts` |
| Mending for coins, at the smith at the portal: about a quarter of what the hours bring in that wore it out | `repairCost` in `gear/wear.ts` |
| On the page: the coin bag on every sign where one can sell, name and trade from 30 m, the sign from 55; the same signs on the small and the large map; stuff can be sold out of the bag while a counter is open | `ui/parts/nameplates.ts`, `minimap.ts`, `atlas/signs.ts`, `windows/bag.ts` |

Rules, held by `server/test/frontTrade.test.ts` over all goods, patterns and stock: nobody earns anything by buying and selling again, by making things of what he has bought (no stuff is for sale) or by taking them apart; a made thing brings between a third and four times what it took; whatever is for sale is weaker than the first made one of its kind; a first evening brings what three to five useful things cost. `tests/integration/front-trade.test.ts` shoots the server and looks whether purse and storage are as they were.

## Halls

The dungeons of the second world, and what they are to the war. Inside they run by the code of the Aldermark's (docs/party.md, docs/dungeon-ground.md): private copies, parties, waking places, strength by the number of people.

| | where |
|---|---|
| Which there are: door, front over the door, what it gives and to which places, both its lives | `shared/src/frontline/halls/list.ts` |
| What one is inside: a table for each life, made of a dungeon of the old world by `remake` | `tally.ts`, `hammer.ts`, `lamp.ts`; names of abilities in `names.ts`, because an ability has one name whoever uses it |
| Every number | `tuning.ts` |
| How it stands with them, pure | `rules.ts`; what one reads `words.ts`; what stands before the door `yard.ts` |
| On the server | `server/src/world/frontline/halls/`: `part.ts` doors, clears, who has been about; `loot.ts`; `mend.ts` |

**A gift.** While a hall is at work the places it serves have something of it (`gift`): `feeds` a third more men in every camp before them, `arms` the men of the next tier of alert, `mends` two in five of those who fall in a camp get up again, once. The war's rules only know `war.gifts` (`gifts.ts`).

**A clear** stops the gift for three hours of the war's clock, whoever it was. It counts toward breaking the hall when at least half of those who fought had not been counted within the last 20 hours; as long as five people or fewer have been about this week, three hours will do. How many it takes is said with the first one: half of all who have been about within a week, at least 2, at most 40. Then it is broken for good, and its second life begins: other people, other words, the same door, nothing to do with the war. Whoever is inside at that moment finishes what he has begun.

**`remake`** keeps some rooms of an old dungeon with everything in them, puts other people into the old ones' places at another strength, and changes every word. Whatever hangs on something that is not there falls away with it. A sentence, a thing one can use or an enemy the table says nothing about is a fault that stops the server, so nobody of the old world talks in this one. Halls are milder than the Aldermark's dungeons (`HALL.mild`); `WORLD=frontline npx tsx tests/bots/dungeon.ts --hall=hall_tally three 5 14 --ordinary` plays one.

**Whoever is inside has not gone.** The war, the troubles and the game master count him (`server/src/world/frontline/playing.ts`; a window left open for five minutes counts nowhere), and soldiers he has called wait before the door until their time is up. What the war does for whoever stands somewhere (a banner, a wagon) it does not do for him. What gear does by the tick (`gear/`: picked-up weapons, wear, rare things) `halls/part.ts` runs for every hall with somebody in it: whoever adds something there that belongs to the player adds it to that line as well.

**What lies there** is `loot.ts` on the server: stuff, the land's rarest, now and then a finished thing, better for more people; and at the last of them the rare thing whose source is this hall (`gear/marks/stuff.ts`, `{ k: 'hall' }`), for five twice as often as for one. No patterns: there are none to be had, whoever has the stuff may work it.

**A new hall:** a table like `lamp.ts`, a line in `pieces.ts`, an entry in `list.ts`, and a rare thing with it as its source (a test asks for one). Its door is a name and a spot in `DOORS` (`scripts/worldgen/farshore.py`): the map finds level ground there and `list.ts` takes it from `LAID_DOORS`. War boards near it send people there by themselves (`tales/work.ts`: the gifts, and `quiet` for the second life).

## The people round the portal

A whole people is fleeing from the end of its world, and this is where it comes out: every few minutes some more of them, and round the portal a camp that is being built while one looks. All of it is there to be seen and for nothing else. Nothing is counted, no rule asks about it, nobody of it can be talked to, and no server knows of the people in it.

| | where |
|---|---|
| What stands there and where: houses in every state, tents half up, the kitchen, the saw, the pen, the bell, the board of names, what somebody has carried here; and who is busy at each of them (`extras`) | `shared/src/frontline/layouts/refuge.ts`, laid out last, on ground the rest of the camp has left. It is part of the layout like everything else, so one bumps into it, and the paths between the things are beaten by the same `path` as everywhere |
| Which houses get further, by the war's clock (three hours a step), and which two never do | `shared/src/frontline/refuge/homes.ts`; the camp's age comes with its node (`age`) |
| Who comes through the portal, when, with what, and in which order they scatter | `refuge/arrivals.ts`. It follows from the hour alone: everybody who stands there sees the same people, and nothing is sent for it. Eight kinds, all of them once before one comes again, never the same twice running |
| How they get from here to there | `refuge/ways.ts`, a grid of steps asked only where somebody goes |
| The models | `client/src/render/frontline/refugeKit.ts`, `refugeHouse.ts`; what people carry `refuge/loads.ts` |
| The bodies, and who does what at which second | `client/src/render/frontline/refuge/index.ts`, `figure.ts`; `game/refuge.ts` fetches it two seconds after somebody has come, so nobody waits for it at the door. One body at a time, the most important first (`rank`): the camp is full within a minute. A machine without a graphics card gets half of them, and nobody comes when nobody is near |
| The light and the sound of it | `portalStir` in `portal.ts`; `audio/frontline/torn.ts`, `hands.ts`, and `FLED` in `places.ts` |

**The wall goes round the portal and all of this** (the owner, 2 January): what it takes in besides the camp itself is `AROUND` in `layouts/desk.ts`, metres from the portal to both sides of the way to the banner, and the line follows from that and from the ground. What an army needs stands in the middle (`inner` of `ringOf`), those who have fled live round it, the soldiers' fires and the squads that wait to go out stand outside. A gate for each road, and one more where the way to the lamp on the shore crosses the wall; it is the last in the list, and nobody of theirs is expected there. `server/test/frontOurGround.test.ts` holds it.

Rules, held by `server/test/frontRefuge.test.ts`: the way from the portal to the banner stays open, nobody with a name has anything or anybody before him, no more than about sixty figures from wherever one looks, nothing stands in anything else. Whoever wants another thing in the camp adds a kind (`kinds.ts`, then `scripts/sense/base.ts`, `cover.ts`, `reach.ts`) and a `place(...)` with who is busy at it.

To look at it without waiting: `?coming=wounded` behind the address of a developer's copy lets such a group step out some ten seconds after the camp is there; `family`, `old`, `cart`, `beast`, `craft`, `wounded`, `squad`, `many`.

## What one hears

`client/src/audio/frontline/`. The page is told nothing extra for it: everything is read off `state.front` and `state.trouble`, two looks one after the other (`news.ts`). Made by the program like every other sound, in the second world only, by a helper of its own (`frontline/render.worker.ts`, 22 kB): the one everybody fetches stays as it was.

| | where |
|---|---|
| Every sound, its level and how many takes | `bank.ts`; how it is made in `war.recipes.ts` (horns, bell, banner, drums, wagons) and `place.recipes.ts` (hands, war gates, portal, the ward in a gate, people, the land). That helper reads both: import nothing there but `dsp.ts` and other recipes |
| How far something carries | `CARRIES` in `far.ts`. A blow ends at 60 m; whoever is further off is played from near by in the same direction, duller and as quiet as is said there |
| What has happened and what is heard of it | `news.ts`, `index.ts`: horn and answer, bell, banner, drums before a wave, a place taken, held or lost, a camp down, the ward in a gate |
| What goes on | `road.ts` wagons, columns, thieves; `hands.ts` yards and plots; `gates.ts` the drums of a war gate, `torn.ts` the portal; `places.ts` who lives there, by kind of place, by day and night, and the land by its biome |
| Whoever swings a hammer | `work.ts`: at wood, stone, iron or a bell; in bouts when he is further off |

Rules: what goes on is played in pieces that fade into each other, each where its source is by then, never as a loop. News of a far place is nearly silent. While somebody fights, villages say nothing and the rest steps back. A further land needs no word here: kinds of place and biomes say it all.

**A further sound:** a recipe, a line in `bank.ts`, and `say(name, CARRIES.x, x, z)`. Then measure it: `/audio-preview.html?world=frontline&mode=war&scene=wave` plays a scene by the war's own rules through the real mixer (`bench.ts` has the scenes; `&fight=1` puts blows over it), `?mode=bank&names=war_horn` shows one alone. `packages/client/test/front-ears.test.ts` says what is heard when.

## What one learns

There is no level, no rank and no experience here, not in the rules, not on the page, not in a text (a test reads every text for the words). What somebody has done is counted by kind, and that is all there is: `shared/src/frontline/gear/did.ts`.

| | where |
|---|---|
| The count, and the one call that adds to it: `did(zone, p, what, which?)`, once for everybody who had a part in it | `gear/did.ts` in shared and on the server; who calls it for the war, the halls, the bench and the country: `server/.../gear/doing.ts` |
| Four abilities to begin with, and every other one of a class as a lesson: from a teacher, or come upon | `gear/learning.ts`: who, what he wants, how much of it; or the ways to it, any of which will do |
| What the teachers say | `tales/shore/lessons.ts`; the quests are made of that list. Goals of theirs count through `act: 'did'` |
| Points for talents: thirty-three things one tells of when one has done them for the first time, any fifteen of them | `gear/firsts.ts` |
| How long it takes, reckoned, not measured | `gear/reckon.ts`, on `TAKES` in `did.ts`; `WORLD=frontline npx tsx scripts/frontline/learning.ts` prints it |
| Whoever was here while there were ranks | migration 505 and `server/.../gear/before.ts`: he begins with the four, and what can still be read off him counts |
| On the page | the book of abilities (P: who has it, where, how far one is), the page behind the talents (N), `client/src/ui/frontline/{whence,firsts,lesson}.ts` |

Reckoned for one who goes for whatever is nearest: the first ability after 3.1 to 3.4 hours, all of them after 40 to 48, fifteen points after 47 to 50, about one in three hours and never more than ten without one. Nobody has played that yet.

**A teacher never asks for a number of dead.** `tests/bots/frontHunt.ts` measured why: in crude things, with the four abilities and alone, any class kills about two hundred beasts an hour, and twenty of us together a thousand of theirs. So a lesson asks for one of these:

| | counts | how long, and how we know |
|---|---|---|
| different kinds of beasts (`kinds: true`) | over a whole life, whoever asks | measured, five runs: 10 after half an hour, 20 after 1.0 to 1.4, 25 after 3.3 to 3.8. Then the bot, which does not go over into the next country, needs until 11 to 13 for its thirtieth; for somebody who does it is a guess |
| minutes in a fight with them (`fought`) | second by second while one of them is his target, or that of whom he keeps standing (`server/.../gear/doing.ts`) | guess: 18 minutes in an hour |
| dogs, singers, people in mail (`hound`, `singer`, `mailed`) | only for whoever strikes the last blow | guess: 10 to 12 an hour |
| stuff | brought in one go | reckoned with the pace of gear: 62 pieces of the first step an hour, 29 of the second |
| whole nights outside, old beasts, halls, caves | each by itself | guess; caves come back after eight hours |

Whoever changes an amount prints the reckoning again. Whoever measures one of the guesses puts it into `TAKES`.

Rules, held by `server/test/frontLearning.test.ts`: every ability of a class is one of the four or one lesson; every teacher lives at the portal; of the ways to what one comes upon one can always be gone alone; none of it needs a land that is won; no lists of single places, only kinds of things, so that a further land has all of it.

**Something new that is worth telling:** a word in `Did`, how long it takes in `TAKES`, what one wears for it in `WEARS`, the call where it happens, and if it is to be a point a line in `FIRSTS`.

**At the bench** nobody asks for a hand: whoever has the stuff may work it (the better half of it in a workshop only). Whoever has made three different things of a stuff knows it, and everything he makes of it from then on is one strength better (`KNOWS_STUFF`, `handFor` in `shared/src/crafts/make.ts`).

## Trying it out

`npm run dev:embedded`, choose The Crossing, make a character. In the chat (dev commands):

| Type | What happens |
|---|---|
| `/node list`, `/node list shore` | The nodes of the land one stands in, or of the one named, and how each one stands |
| `/node goto 1`, `/node goto shore.1` | Before that node; a number alone means the land one stands in, `shore.0` is the camp at the portal |
| `/war before larder.0`, then `/node goto larder.0` | Everything nearer to the portal than that node is ours, with walls and workshops: so one gets to the second land |
| `/node camps`, `/node quarter 2`, `/node captain` | Its outer camps fall; so do so many of its quarters, with their officers; its captain falls |
| `/node siege 3` | Our siege camp before it: 0 marked out, 1 all goods there, 2 it stands, 3 with its rams |
| `/post goto`, `/post ours`, `/post attack 6`, `/post wagon` | With FRONT=1: before the nearest outpost of theirs; it is ours; they come for it; beside a wagon ("The front") |
| `/post push`, `/post push 12` | What they make of the nearest push of ours; as if twelve of us had just taken what is ours round here, beyond the ring: they gather at once ("Where we push") |
| `/post camp 1`, `/post patrol`, `/post ring` | Before the second nearest of their camps; beside a patrol; everything round the nearest place of theirs is ours, so it is shut in |
| `/picket goto`, `/picket ours`, `/picket attack` | Before the nearest picket; it is `ours`, `them` or `none`; they come for it |
| `/node phase front 1` | A node is at once `enemy`, `contested`, `staging`, `front` or `pacified` |
| `/node wake 2 red_meadow` | How awake a place of theirs is, 0 to 3 |
| `/node pitch high_seat` | One more part of the war camp before a land's main place |
| `/node street 1 high_seat` | Its camps are down, so is the ward, and so many of its three streets are ours (0 to 3) |
| `/war fast 10` | The war's clock runs ten times as fast |
| `/war alert 60`, `/war raid`, `/war wreck`, `/war attack 8 shore.1`, `/war goods 20`, `/war reset` | Alert of the land one stands in; raiders for a wagon; the wagon in sight is lost as soon as they are at it; a warband; goods; all from the beginning |
| `/hall list`, `/hall goto`, `/hall in` | How it stands with the halls; before the door of the nearest one, or of `/hall goto lamp`; straight inside |
| `/hall clear 2`, `/hall warm`, `/hall break`, `/hall mend` | As if two others had cleared it; at work again; broken; as on the first day |
| `/learn 3`, `/firsts 5` | So many of one's lessons, 0 for none; so many things done for the first time, and a point for each. Without a number: all lessons |
| `/kit`, `/arms` | The crude kit once more; a weapon off the battlefield lies before one |
| `/marks 3` | Three of every rare thing, what it takes to fix them, and all there is to know of them |
| `/war away 24` | What somebody reads who has been gone for so many hours |
| `/goto place:shore.3`, `/goto sawmill` | To a place; to a haunt by its name. Goes only for whoever types it, so it also works for the owner online |
| `/goto haunt:felling`, `den:`, `cache:`, `ruin:`, `rift:` with the id out of `wilds`, `exit:eastgate`, `hall:lamp`, `inside:lamp` | What stands in the country; the ends of the zone; a hall, its door or inside |
| `/goto strong`, `gate`, `post`, `camp`, `patrol`, `wagon`, `behind`, `wargate` | The nearest of these; `post:2` the third nearest |
| `/goto giver:<quest>`, `/goto goal:<quest>` | To whoever gives a quest; to where one in the log is done next |
| `/great 1`, `/cave 1`, `/cave 11`, `/old 1` | A world boss, called out; before a cave, in the middle of it; an old beast |
| `/trouble open rift`, `/trouble grow`, `/trouble end` | A war gate near by, a stage more, gone |
| `/deep on`, `/deep off`, `/deep alarm 3`, `/deep run`, `/deep hide`, `/deep trip`, `/deep die` | Behind the lines ("Behind the lines") |
| `/hour 12`, `/wear 20`, `/mastery 100` | The hour for everybody; so much left of what one wears; a master of the weapon in hand |
| `/gear 15 rare tank`, `/item sword 19 legendary` | An outfit, one piece: 12 to 19 is power 100 to 170 |
| `/speed 3`, `/fly`, `/god on`, `/heal` | As in the old world |

**The dev panel** (`client/src/ui/windows/dev/`, for this world `dev/front/`) sends the same commands. Who may is asked on the server at each of them (`server/src/dev/own.ts`), and there are two of it:

| Who | How it opens | What it has |
|---|---|---|
| Everybody on a server for building the game (`DEV_COMMANDS`, `npm run sandbox`) | Settings, "Developer" | Myself, Gear, Places, Quests, World with the war, the front, behind the lines, war gates |
| The owner online (`DEV_CHARACTERS`) | F10, `/dev` | The same, with Players, Server, Accounts and the sky. **Nothing that moves the war:** the server refuses `node`, `war`, `post`, `deep`, `trouble` there, because others play in it, and the page does not show them |

How it goes without commands: a post's outer camps fall, then quarter by quarter, its captain comes out, he falls, F at the banner ground, three waves; then wagons are loaded in the nearest yard of ours, roll along the road, and unpack.

**What a thing holds** (`gear/grown.ts`): every thing begins as the crude one the camp hands out for its place, which holds power and health and nothing else, and each strength above that only adds, by its cut and by the stuff on the way up (`ladderOf`). So nothing made or found takes a number away from whoever wore the crude one, nor from whoever wore the same thing of plainer stuff; `frontGear.test.ts` holds every pattern, cut and stuff to it. What the page says of a thing comes in this order (`gear/gain.ts`, `ui/logic/gain.ts`): "Power 120, was 100", what one would notice in a fight, and the small numbers last. Things from before are brought up to it when their owner comes in (`gearOfToday`). Look at the windows without a server: `/ui-preview.html?world=frontline&scene=frontbench&pick=smith:ring`, `frontbag`, `frontloot`.

## Power, and what it takes to have some

There is no level, rank or experience here. **Power** is what somebody wears, all sixteen places together: 100 the camp's crude kit, 170 the best there is. Inside the engine it is still a strength of 12 to 19 (`powerOf`, `strengthFor` in `size.ts`); `p.level` and a spawn's `level` are that strength, to a tenth. No text and no window shows it: whatever stands beside a name goes through `shownLevel` on the page. What the old world calls Power, the stat, is called Force here.

| | where |
|---|---|
| Who has how much, by kind of place and how deep in the land; whoever commands has more | `POWER_AT`, `LORD_MORE`, `powerAt` in `gear/power.ts`. A land may say otherwise (`LandDef.power`), a place too (`NodeDef.power`), a country says it of whatever lives there (`CountryDef.power`) |
| What lies between two | `GAP`: for every 10 of power 11 % less done and 11 % more taken, no more than 45. Only between people and whoever fights them, worked out in `sim/combat/damage.ts`; soldiers and healing know nothing of it |
| How somebody stands to me: seven steps, each with a colour and a sign (arrows, a skull) | `STANDS`, `standsTo`; drawn by `ui/parts/rating.ts`, `css/power.css`. Look: `/ui-preview.html?world=frontline&scene=frontpower&target=5` |
| What everybody who fights us is worth on top of how he was drawn up | `worth.ts`, one place for all tables of enemies (`data/enemies.ts` applies it). Nobody grows any more with each one who strikes him |
| Whoever commands is made for a size of group | `lordScale` in `foes.ts` |

**What gear can do and what it cannot** says `WORLD=frontline npx tsx tests/bots/frontPower.ts 24` (`crude`, `own`, `party`); `server/test/frontPower.test.ts` holds it. Crude: a beast is prey, a scout is close, a soldier of a post is a loss. In gear of their own power one is a fight, two are what one is a match for at best, a squad never. A group in gear 20 below loses where one 20 above hardly notices.

**Two at once, for every class and either weapon.** Theirs stand about in twos, so that is the fight somebody alone has all the time. In gear of his own power he wins about half of them, whoever he is (41 to 71 in a hundred, by weapon and power). `WORLD=frontline KIT=all BRIEF=1 npx tsx tests/bots/frontEven.ts 12` prints the table; `TUNE='cleave.effects.0.coeff=0.6;a:lulled.durationMs=8000'` tries other numbers without writing them down, `FOUR` and `LEARN` other abilities to begin with, `TRACE=1` shows every blow of one fight. What is another number over here than in the old world stands in one place: `HERE` and `KIT_AURAS` in `gear/abilities.ts`. The bots play as people do after an evening or two (`tests/bots/lone.ts`): one is sung to sleep and let sleep, both are kept before the blade, whoever wades is left standing. Whoever judges a class by a bot looks at single fights first: bots that stood still and shot made the warrior look weak and the mage hopeless, and neither was true.

**The pace of gear** stands in `gear/pace.ts`, all of it: how many times a pattern's bill it takes at each step, a little of the rarest from the third step on, what a vein gives and when it is there again, how often a beast's hide is whole, what theirs have on them, how long a thing lasts. Finished things are found about once in ten hours; what one wears is made. `WORLD=frontline npx tsx tests/bots/frontPace.ts` reckons the hours: a first weapon after a few minutes, a plain outfit (118) in 3, 130 in 13, 150 in 43; a tenth to a fifth of what comes in goes into keeping what one has.

*What that stands on.* Counted: the bills, the veins as they lie (`gear/spots.ts`), the drops. Measured with bots: 200 to 240 beasts an hour in the new country. **Taken for granted, and played by nobody:** what an hour is spent on (40 % gathering, 15 % hunting, 15 % fighting theirs, the rest roads and talk), 80 of theirs an hour, two and a half pieces of the rarest an hour, how much of the time among the veins something bites. All of these are in `HOUR` in that file. After a new land, or once somebody has been seen playing: change them there, run it, set `pace.ts` by it.

**The first thing to make** is a weapon of beech and iron, for every class: the smith's quest asks for as much as the hungriest of them takes (4 and 2: `PACE.firstArm`; the rest of the first step `PACE.bill[0]`), and gives enough for gloves. What is of the first step counts a third as much as before when it is given to the soldiers (`PLAIN` in `gear/armoury.ts`).

**The bench, for whoever has never seen one** (the owner, 2 January: "FAR more visible and intuitive"). In the camp it is a smithy with a chimney and two fires beside the way from the portal (`gear/smithy.ts`, its ground kept free in `layouts/ours.ts`, its things in `gear/bench.ts`). Over every bench stands its name, read from 75 m, and a mark as long as a quest wants something made; on both maps it has a sign (`client/src/ui/frontline/benches.ts`). The window opens on the page "Craft" (`client/src/ui/frontline/workbench.ts`, its rules in `ui/logic/workbench.ts`): what would be better than what one wears, what one can make now on top, for each what it takes and where the nearest of what is missing stands, one button, and "Equip" when it is done. Trades, stuffs and cuts are behind "All recipes". To see it: `/ui-preview.html?world=frontline&scene=frontcraft&parts=4,2,0,0&goods=wreck_oak:4,strand_iron:2`, `&done=1`, `&class=mage`.

**The quests in the corner of the screen** (`ui/parts/tracker.ts`, `ui/logic/trackerLines.ts`; both worlds) show every goal on a line of its own. When there is no room the longest gives up lines first, what is done before what is open; the followed one is always whole. To see it: `&scene=frontquests&n=5`.

## Lands, and one front through all of them

A **land** has nodes, ways, wilds, a people, countries, and gates: ways whose other end lies in the next land. All of them together are the **theatre**, one plan (`FRONT_PLAN`), and lie on one map without loading. The war is one state (`War`): nodes and troops by node, wagons and parties of all lands in one list, and for each land its alert, whether it is won, and its mode.

| Mode of a land | When | What it costs and does |
|---|---|---|
| `far` | nothing of ours in it or next to it | looked at once a minute, numbers only; whoever has been sent away is replaced in a day |
| `war` | the front runs in it or along its edge | every step |
| `rest` | all of it is ours, and so is whatever lies next to it | once a minute; no wagons on the road while nobody is there, its goods wander toward the front as numbers and cross the last gate as a wagon |

- **How far the war is** is counted in roads, through gates as through anything else. Two roads away a place comes to peace; if somebody breaks through next door, its land is at war again.
- **From the land ahead** come columns of forty for the main place we fight for, on the road, where one can meet them; and word: what happens before a gate is heard behind it. If the first place behind the gate is ours, nobody comes through any more. Behind the last land there is more of their country, and it sends as many without being seen.
- **A land is won** when its main place (ring 4) falls. Nobody leads those who still sit in it: they march nowhere, and half of them run in two hours. If the main place is lost again, so is the land.
- Numbers: `tuning.ts` (`lands`, `column`). The rules one by one: `packages/server/test/frontRules.test.ts`; an assault with flesh on it: `frontAssault.test.ts`.
- The server looks after what stands at a node only while somebody is within 330 m of it, and lays out the next land's nodes one by one before anybody gets there.
- The map (M): the zone as one painted sheet, and one step back the continent it belongs to ("The map", below).

## The Saltmouth Coast on the ground

The first zone of a continent that is drawn as a whole (docs/CONTINENT.md; `scripts/worldgen/continent/`). It is cut out of that map, not invented for itself: `scripts/worldgen/saltmouth.py` says where places, farms and ways out lie, `frontline.py` makes the ground, `frontroads.py` the roads, `frontout.py` writes `assets/frontline/land.{bin,json}` and `shared/src/frontline/laid.ts`. 7 by 4.7 km, 28.8 km2 of it land one can walk on; sea in the west, mountains north and east, low hills south.

- **One theme.** Mild farmland between sea and mountains, the same light everywhere (`moods.ts`, `COAST`). Its countries (Shore, Farmland, Greenwood, River Marsh, Foothills) differ in ground and growth, never in climate.
- **The border is mountain or sea.** Rock too steep to stand on all along it, measured, not a wall one cannot see: `python3 scripts/worldgen/frontline.py --all` says how much land can be reached on foot, and none of it lies outside.
- **Four roads out** (`frontline/exits.ts`, `LAID_EXITS`): to the Western Cape, the Western Moors, the Eastwood Vale and the Southwest Cape. Each goes through the rock at a stone gate that is shut as long as the next zone is not built.
- **Roads:** the old one is paved (Saltmouth, Eastgate, the way east), the others are tracks. Two of them that share a bridge share it whole, and where one meets another both are as high (`DONE`).
- **Farms** round the villages (`FARMS`): fields, hedges, orchards.
- **Landmarks** stand beside every place, from before the war (`mark` in `lands/shore.ts`): windmill, lighthouse, beacon tower, chapels, very old trees, a quarry crane.

| | what |
|---|---|
| `NodeDef.ground` | level ground of a place as lobes, as much as its size wants (`size.ts`, `room`); `roomOf(n)` in `theatre.ts` says how far it reaches |
| `LandDef.narrows` | where the border between two countries is open. The Saltmouth Coast has none: its countries lie open to each other, and the line runs along whole borders |
| `LandDef.pickets` | one beside nearly every road, a few on hills |
| `wilds` | 12 dens, 10 mouths of caves (`cave`, `yaw` looks out of the rock), 6 ruins, 8 places for war gates (`rift`), 5 caches. Nearly all say in `lands/shore.ts` where they are; `server/test/frontSpots.test.ts` looks whether they lie dry, level, off the roads and lines, spread out, and where one gets on foot |
| `taken.ts` | ground that belongs to somebody already (grounds of their own, wilds, doors, mouths of caves): patrols, thieves and beasts keep off it |
| `CountryDef.power` | grows with the way from the portal |
| `LAID_DOORS` | level ground before the doors of the halls |

- **What has a spot of its own** (haunts, dens, caves, caches, jobs, the lookout hill, the three scouts) stays where it was written down when the land moves. `WORLD=frontline npx tsx scripts/frontline/spots-report.ts` says in ten seconds which of them stand wrong and why; `scripts/frontline/cave-spots.ts` finds faces of rock into which a cave fits; `scripts/frontline/lay-materials.ts` lays ore and herbs anew (five minutes). Work that needs a place looks for one that makes sense: the iron diggings at the foot of the Edge, the burial ground on its hill, the boats on the beach below Saltmouth, the great fire on the rim of the heath, the ghoul nest in the dell with a path to it.
- **To change it:** move something in `saltmouth.py`, then `cd scripts/worldgen; python3 frontline.py --pictures --all` (three and a half minutes). The same drawing gives the same land to the byte (the `hash` in `land.json`), so a refactoring of the generator can be checked. Everything hangs on everything: a place moved by ten metres moves the roads round it, and with them banner, yard and pickets there.

## The front: camps that move

`shared/src/frontline/outposts/`. Behind the switch `FRONT=1` (`switch.ts`); with it on it takes the place of the line of the next chapter and of the checkpoints. What the owner wants (31 December): a visible ring of theirs all the way round us, men within sight of each other; where we push, more of them show up and close the line again; the longer it gets the more it is strong points on the ground that matters, with patrols and watchpoints between them. What has been taken has to be held until allies get there.

| | where |
|---|---|
| The land as somebody sees it who looks for a spot to hold: squares of 16 m, how steep, how deep, where one gets on foot from the portal. Rivers and cliffs narrower than a square are looked for by themselves | `field.ts` |
| What a spot is worth, read off the land alone: crossing, bridge, pass, bend, rise, rim, edge of a wood, open ground; and where the outposts lie, the best first, 210 to 285 m apart, on nobody's ground (`taken.ts`) | `worth.ts`, `sites.ts` |
| The net: whose ground every square is on foot, who is whose neighbour, the way from one to the next | `net.ts` |
| What it blocks: the road, bridge or pass beside it, a few metres wide; nothing where there is only a hill | `barricade.ts` |
| What follows from who has what: who is at the front (also over a cliff: `besides` in `net.ts`), who is cut off (`fed`), who is behind their line (`deep`; a place of ours never is), how far one builds and with how many | `front.ts` |
| Their ring: up to `RING.short` nodes all of them are held; longer, none that is empty lies next to another empty one. Patrols (`round`) walk along it from node to node and turn round | `ring.ts`, `patrolTheirs` in `mesh/send.ts` |
| Growing, and being taken apart | `grow.ts` |
| Who is sent where, and the wagons | `men.ts` |
| Taken, and only held | `held.ts` |
| Time passes, people do something, what has happened | `step.ts` (`beginOutposts`, `tendOutposts`, `outpostDeed`) |
| Whose ground, cut off, the next one of theirs, men of a place: for whoever only asks | `ask.ts` |
| Every number | `tuning.ts` |

- **Nothing of it is written down on a map.** The net follows from the land, the same on both sides of the wire. Another land gives other outposts with other names, so a saved front carries the net's `key`, and begins anew by who has which place when that has changed. **From the first upload on that costs the players what they have fought for:** every change of the coast's land (height, water, roads, paths, even the width of one path) can change the key, also where no post moves, for their order counts as well. Whoever makes the land anew compares `outpostNet(FRONT_PLAN).key` before and after, and asks the owner before a new key goes online. The key now: `asqa0j`. With the neighbors (`NEAR=1`) it is the same: field, net and ground are worked out on the coast alone (`onCoast` in `near/here.ts`), and no neighbor's line may take in an outpost or a cave of the coast (`LIVED` in `scripts/worldgen/nearlaid.py`; `nearBorder.test.ts`).
- **Stages:** a fire, tents with a barricade, earthworks with stakes and a lookout, a fort. Each wants time at the front (longer where nothing happens), hands and timber. A fort comes only after two days in one place.
- **Men and timber are finite** and on the road. Men come from the places (`budget`, `garrison`), timber from their stock and from camps that are being taken apart. Whoever stops a wagon stops what would have been built.
- **Held:** no guards, nothing grows. Five men set out (two of theirs, if it is they who have stormed one) from the nearest outpost where ours have dug in, or from a place (`OURS.join`, `settles`); with them there, and the outpost touching our ground, it is ours. So whoever runs ahead of our line has to hold what he takes for longer. If nobody stays it goes back after half a minute; whoever stands there stays, whether he touches a key or not. If no soldier of ours can come because there is fighting over the place behind, the board says over which (`fightFor` in `ask.ts`). The others send men to take it back, by who is there. Theirs have to do the same with what they storm.
- **Cut off:** ours: nobody comes, nothing is built. They hold out as long as theirs would (`holdsOut`, ten minutes at a small node), then one man after the other runs off: whoever goes round a place has time to win back the one post whose loss has cut off all behind it. Theirs: see "The mesh".
- **With nobody on** it goes on, but they come only a third as often, and where nobody of us stands they never take more than a fifth of what the last day has brought, and three more (`PACE.night`, `atFloor`).
- **Behind the switch `FRONT=1`** (`switch.ts`) for the server; the page hears of it from `/api/config`. Off, everything is as it was: line and checkpoints. The outposts take their place (`war.ts` ties them to the war, `yard.ts` and `fort.ts` say what stands there, `wire.ts` and `page.ts` what the page knows; server `outposts/`, page `game/outpostGround.ts`, `ui/frontline/post.ts`). 
- **Saved** with the war: one row for each outpost (`front_outposts`, only those that have changed), one for all of it (`front_net`: key of the net, who is on the road, stock, clocks; migration 507). After a hard stop at most five seconds are missing (`tests/integration/front-moving.test.ts`). Another net, another key: the front begins anew.
- **Sieges:** of the men a place is made for so many are there as its stores feed (`fedShare`: all with full stores, about a third with none; `leanAt` in `war/theirs.ts`); they run down only while it is shut in ("The mesh"). Besides these men lie ready round each of their places (`ready.ts`; "How long it takes"). The troops of the outposts are at least as good as the zone answers by now, and as the campaign has grown (`postTier`).
- **Behind the lines** (`DEEP`): runners run to the nearest outpost with men; a patrol against one to three of us comes out of an outpost that can spare three, and is missing there (`lent`).
- **Quests:** a checkpoint is an outpost before that place (`placeBefore`, `picketsBy`, `isBefore` in `tales/view.ts`), those of the ring first; quests of the line are not made at all. Their words: `RING_WORDS`, `RING_NOTICES`. Our scouts stand on our side of the ring, and no outpost comes to lie on them or on a siege camp of ours (`KEPT_FREE` in `taken.ts`).
- **The way out, for one alone** (31 December; `client/src/ui/frontline/avoid.ts`, `client/test/front-way-ring.test.ts`): the arrow leaves our line by its gates, never over the barricade, goes round camps, places and the camps before them, and between two small posts where their men see nobody (`SEEN_M`); where there is no such gap, through the weakest, and through whatever is ours. It reads `frontNow().posts` (with `size`) and `works`, the same on the page and for the bots. The tracker says it in a few words (`PAST` in `parts/tracker.ts`): "Pass between the Vhar posts", "A Vhar post is in the way". Along a scarp it keeps to the road, leaves it only where feet get off it (`brinks`), follows the road's own line round a hairpin (`ui/logic/route/legs.ts`), and takes a wide road rather than a ledge (`LEDGE` in `search.ts`). From one leg of a hairpin to the other it does not go straight (`HAIRPIN_M` in `search.ts` and `guide.ts`).
- **A small post is made for one careful player** in what he has made on his first evening: while the land is quiet its men are 9 of power weaker than those of a camp (`MESH.node.weaker`), and the one on watch stands 17 m from the fire, to one side, so that he can be fought alone (`SENTRY` in `yard.ts`; further ahead he comes to blows with our barricade). Nobody of the ring runs for help (`inRing` in `deep/front.ts`): that is for whoever is found behind it. Whoever has run away from a post, or cannot be found there while one of us stands at the fire (`BARE_MS`), is taken off the count; and of those who come for one, whoever hangs back for more than `LATE_MS` as well. Without that nobody could raise a banner, or no soldier of ours could join. To measure it: `tests/bots/frontPost.ts`.
- **Order of the quests:** what lies beyond the ring comes after the ninth page (`beyond` in `shore/haunts.ts`), the kennels say how one gets past; the Ghoul Nest and the Prison Camp are for three (`TRIO` in `tales/size.ts`).
- **To try it** (`/post`, about the nearest one): `list` what it is, `goto`, `goto 3` before the nearest of theirs with men, or the third after it, `ours`, `them`, `none`, `grow` one stage more, `attack 6` they come for it, `wagon` beside whoever is on the road. `/picket` does the same there. `/war fast 20` makes all of it faster.

### Whose ground a place of theirs lies on

The owner, 2 January: "No Vhar behind our picket lines. All Vhar activity has to be on the other side of the front line." **One rule, in one place: `shared/src/frontline/outposts/given.ts`**; which places it is about says `haunts/theirs.ts`. On ground that is ours, our line and all behind it, no Vhar lives, works, watches, waits or sets out from; and within `CLEAR_M` (90 m) of our line, an outpost of ours or its men none does either.

| | |
|---|---|
| **The first morning** | Every haunt of theirs and the three lookouts lie further out than that, in gaps of their ring (`HUSHED`, with a distance of its own where it takes more), and the ground counts as nobody's far country (`EARLY`, asked by `cutOffAt`): whoever is there on his first evening loses nothing. The sawmill by the road east of us, the diggings in the valley south of the hill, the lookouts west, south and east. The burial ground and the old battlefield are `dead`: the dead do not care whose ground it is, but they lie outside as well |
| **Later** | As soon as an outpost of ours is joined, or a stretch of our line is begun, so near to one of these places, it is given up for good (`goneBy`, once every look of the front). The war keeps the list (`OutpostsWar.gone`, saved with the front), the page hears it with the outposts (`FrontNow.gone`). Nobody is asked for there any more; whoever is there ends his fight and walks off to the nearest fire that is still theirs (server `war/retreat.ts`); tents, banners, fires, cages go at once (`thingsOfTheirs`; server `tales/haunts.ts`, page `game/hauntGround.ts`), beams and slag stay. Our men fill a gap in the front by themselves, but not one so near to a camp of theirs (`bySomeone`): one of us has to take that post |
| **Quests** | One that needs somebody there is not told any more, and whoever has it gets it paid (`lostGround` in `tales/told.ts`). The nine pages go on without it |
| **On the way home** | Refugees and cattle are set upon only as far as our gate (`metresOutside`), from the side that leads away from it; where the start lies behind our line the quest is not told |
| **Also** | Patrols turn round where our line has come over their way (`line/traffic.ts`), nobody lies in wait for a wagon on our ground (`war/road.ts`), no war gate opens there (`incidents/rules.ts`), and round the portal their posts along the road are sawn off (`wayside.ts`) |
| **The net under it** | A man of ours at an outpost or behind the line fights any of the Vhar whom he sees within 20 m, whatever that one is at (`isAtUs` in `war/soldiers.ts`). He does not leave the works for it |

Whoever puts anything of theirs into the country asks `givenUp` or `isGone` first. `server/test/frontOurGround.test.ts` asks every source of life, cell by cell, on the first morning and after our line has gone past.

### Our own line

`shared/src/frontline/outposts/ours/`, `server/src/world/frontline/outposts/ours/`, on the page `game/oursLine.ts` and `render/frontline/oursKit.ts`. What the owner wants (31 December): our side of the front heavily barricaded all the way along and manned at all times, because we are more than they are out here but every one of ours who falls is missing for long. Theirs have no wall opposite, only their ring of posts further out.

| | where |
|---|---|
| Where it runs: from outpost to outpost of ours along the border of the net, at both ends down to water or rock. A stretch is called after what it hangs on (`o12.3~o40.5`), and that name is all one needs to lay it out | `ring.ts` |
| How it lies on the land: along crests, off the steep and the wet, straight across roads | `path.ts` |
| What stands along it and who stands where: gates on roads, gaps with a length before them, works in runs of one sort, platforms, fires, tents, stakes and felled trees in front; from which share of the building on each thing is there | `works.ts` |
| What an outpost has behind it, small ones and strong points | `camp.ts` |
| Building, taking apart, breaking, strong points, how many men | `rules.ts` |
| The squads that wait at the portal | `reserve.ts` |
| Every number | `tuning.ts` |
| Who is flesh and blood, relief, mending, alarm, pulling back who has gone down; how one fights over a barricade | server `men.ts`, `habits.ts`, `behind.ts`, `walls.ts` |

- **Men** belong to outposts, as before; half the places of a stretch belong to the outpost at each end. Every outpost belongs to a strong point (`under`), and that sends its men first. With the strong point gone nobody is relieved there for 20 minutes, then another one takes it over. With too few for all places all stretches are thinner (`thin`).
- **Two flows, kept apart.** The army grows with the ground: as many come through the portal as the front has places for, and wait there and in our places for somebody to call them, half of those who are missing within a quarter of an hour (`calls`); timber likewise (`timber`). Whoever falls is missing for long (`OutpostsWar.fell`): one is replaced in seven minutes, and half of all of them in twelve hours (`fresh`, `heals`). So a longer front is a manned front, and a post that is fought over again and again bleeds all of them. The garrisons of our places are not drawn on.
- **A front has width.** Between two of ours, one of them just taken by one of us, ours go by themselves to where nobody of theirs is left (`openTo` in `men.ts`).
- **It moves only behind the players.** An outpost they have taken and held is joined; then the stretch before it is begun: trees and stakes at once, the rest with timber from wagons, 13 minutes with enough hands. The old one comes down when every new one near it is two thirds done, and its timber goes on the wagons.
- **Nobody runs out.** Whoever stands behind it strikes over it or shoots from a platform. When they come, whoever sits or is on his round runs to where it is, also from the next outposts. Who goes down is pulled back eight metres and helped up; if nobody gets to him within a minute he is dead, and counted.
- **Round the portal** they try it with at most seven, and never take anything; if nobody is left there the stretch lies in ruins until it is put up again. Further out an outpost without men falls, its stretches are ruins, and the line is dug anew behind it.
- **Saved** with the front (`line`, `reserve`, `face` and `under` of an outpost). If they are missing the line stands complete at once, as on the first morning.
- To try it: `/post attack 7`, `/post them` and `/post ours` beside an outpost, `/war fast 10`. Tests: `server/test/frontOurLine.test.ts`.

### The mesh: nodes, camps, towns, roads

`outposts/mesh/`, every number in `MESH` (`outposts/tuning.ts`). Theirs only; our side has its own frame. The owner, 31 December: small nodes that are very common, backed by camps that are far more sparse, those secured by the towns; push the front all the way round a town and it is cut off. Nobody gets men from beside or from nowhere, only from the level above, and what loses its backing looks for another within reach.

| | where |
|---|---|
| **Small nodes:** a fire, three or four men, later one tent, never more | `want.ts` |
| **Camps** lie on the ground that decides who gets through (bridge, crossing, pass, head of a slope, road between woods or rocks), read off the land once and for good, 420 m apart at least (`Net.keys`). Whichever of these spots lies within 420 m behind their front is a camp: nine men at first, tents and a barricade, earthworks after a day or so, a fort after days, as fast as timber comes | `keys.ts`, `campsOf` in `mesh.ts`; what stands there and who is where `yard.ts` |
| Who backs whom: a node the nearest camp or place over their own ground; a camp the nearest place, or the next one if that has nobody. Reckoned from who has what, never saved, the same on the page | `backingOf` in `mesh.ts`, `spread.ts` |
| Who is sent: camp to node, town to camp, back again; patrols out of the camps | `send.ts` |
| What they do against us, each of it paid for with men who are missing where they came from (`Band.why`): `push`, a few out of a small node, only while somebody is on; `retake`, a camp or place that wants one back; `sally`, a town of whose ground we have more than a third, at the spot that keeps its way open, and whatever a town that is shut in sends at the ring; `relief`, a blow at a ring that comes from the next town; `last`. A ring that is closed they leave alone otherwise: see the next line | `push.ts` |
| **Against a ring that is closed** (the owner, 31 December: "held against defensive pushbacks from the city itself"): one blow after the other, one in eight to ten minutes, as large as it takes for those of us who are about (15 men for five, 27 for twelve), heard of four minutes before. Two of three come out of the town, and it has those men no more: nobody gets in. The third comes from a camp or town outside. Half of those whom its stores still feed the town keeps for its own walls; once the others are spent only those go who would starve otherwise, so it grows quieter. With nobody of us there five to seven come, half as often, and a post that has just lost men is left alone until it has them back: a ring that is dug in, five men to a post, lasts the night by itself. What is not dug in they take. While the town is being stormed nobody marches out of it | `mesh/ring.ts`, `MESH.ring` |
| **Round a town whose ring is open or in the making** only one of the larger attacks of camps and towns sets out within 1,200 m in eight to ten minutes, whoever it is for: those who are at it are to get on with it. And a camp that has sent men to win back a post which is only held gets nobody for twelve minutes, as after any other blow (`held.ts`): that is the moment to go for it | `retake` in `push.ts`, `MESH.retake.near`, `every` |
| Nobody backs it (`dry`): twelve minutes, then they go one by one; a camp without a town leaves as a whole after half an hour | `tendDry` in `cut.ts` |
| Cut off (`cut`): a node ten minutes, a camp one to two hours. Twice they try to break out. Then the enslaved among them drop their weapons and walk off towards us (server `outposts/going.ts`; nothing is counted, nobody joins), and the Vhar go at the nearest of ours (`last`) | `tendCut` |
| A place that is shut in: no way over their own ground to another place or to a road out of the zone. Its stores run down (`MESH.siege`; "How long it takes"), the more slowly the fewer of us are about. In three steps: no more columns; whoever is missing comes back more and more slowly; nobody does. The way open again nothing changes for ten minutes (`opens`): whoever closes the ring in that time has lost nothing. After that they fill up slowly, a day from empty to full, and whoever has starved is gone for good. While the banner is fought over all of that stays as it is; if it falls they have what they had. If its captain falls while it is shut in, no neighbour sends anybody against our banner: about a third of the usual waves come, out of the hills (`WAR.waves.cut`), and if the banner falls all the same a fifth of the men stand there again (`cutBack`), not half | `tendShut`, `siegeStep`; used in `war/theirs.ts` |
| The empire: columns with a wagon from the gates of the zone (`LAID_EXITS`) to whichever place is short (a place is short only of as many as its stores feed, `lack` in `outposts/war.ts`), more with the share we have, with how many of us are on, and with the days on which somebody has played (`age`), up to a ceiling. Whoever holds the ground at all the gates keeps them out | `empire.ts`, `grownBy` in `want.ts` |

- **On the map** (`tiesOf` in `ui/frontline/post.ts`): camps are seen from afar. Pointing at a camp draws a line to each of its small nodes and a broken one to its town; at a place, to its camps. A place that is shut in says "Cut off" under its name and how long its supplies last; the board there says the same. Of any other it says how much of the ground round it is ours.
- **Four rounds:** ours; theirs, who sends whom; their wagons and patrols; what they do against us. Each in a step of its own, so that no single step of the server does all of it (`step.ts`).

### Where we push

`outposts/push/`, every number in `PUSH` (`push/tuning.ts`). The owner, 31 December: "Where the players push, more show up to solidify the new front and push back"; 30 December: "The secondary line is in response to what the players are doing. Where are they threatening to break through and what spots will need to be built up next once they do?" His notes: the Vhar have finite troops, and an army sent to answer one thing leaves another front weaker. All of it happens within an evening and at that spot; how long a zone takes is the matter of `PACE`.

| | where |
|---|---|
| **A push is seen.** Whatever one of us takes counts 1 at its spot (`OutpostWar.won`) and half after 40 minutes. Enough of it close together, and enough of us there, is a push: how serious it is (`force`, 0 to 1.3), the one furthest out (`tip`), the camps and good spots ahead (`ahead`), the town behind them. One or two people are none. Up to four at once; they share what the Vhar have, the larger one gets more | `see.ts`, every 10 seconds; `OutpostsWar.pushes` |
| How strongly that is felt at each site, and where it is quiet meanwhile | `field.ts`, as `Lay.push` |
| **More show up there:** about twice as many at the fires before it as on quiet stretches, half as many again in the camps. They come on foot: out of the camp there, then out of camps of quiet stretches, then out of the town behind. The town behind keeps forty for those who push back. Towns further off send eight at a time, a long way. Who keeps at it until the near towns are spent breaks through | `help.ts`, `mesh/send.ts`, `mesh/want.ts` |
| **Elsewhere there are fewer:** one or two at a fire, a quarter of the fires left to the patrols, a third less in the camps. That is how a feint works: they walk, so a second push somewhere else has an hour to an hour and a half before as many stand there | `quietAt`, `quietMen` in `field.ts` |
| **They dig in ahead:** the camps it threatens and one good spot behind them get men and timber first and build up to twenty times as fast, up to earthworks. That is the second line. A fort takes its days as ever | `digsAt`, `campsWith` in `field.ts`, `grow.ts` |
| **They push back:** a camp or a town near it gathers a party for some minutes, longer if many are still on their way; once enough of them are there they stand in three ranks before the tents for a minute (`CAMP_RANKS` in `mesh/yard.ts`; at a town nothing of it is seen yet). As soon as they have set out for it that is said in words, with the number who will really come, and marked on the map; pointing at the mark draws a line to what they are going for. The first two of every three go round the side, where nobody of us stands; the third is the large one and goes for the spot on which most of ours hangs, as large as it takes for those of us who go together: 12 to 16 against four or five, 24 to 30 against twelve. Having taken one back they go on to the next beside it where nobody of us stands, until somebody stops them. They walk as one body, and whoever strikes one has all of them on him (server `outposts/bands.ts`) | `back.ts`, `Push.party`, `Band.why` = `back` |
| Whoever falls while they gather does not come. Once they have left, the camp keeps three men, and nobody is sent there for twelve minutes (`OutpostWar.short`): the moment to go for it | `back.ts` |
| **It ebbs:** an hour or two after the last one has been taken it is over, and they go home. What they have built stays, and is taken apart by the rules there are. With nobody on nobody gathers, nobody is fetched, and whoever is on his way stays where he is | `see.ts`, `back.ts` |
| The answer to the pace of the whole zone (`PACE.surge`): more men and more who come only where a push is felt (`surgeAt`); how often, how well armed and how many from inland as before | `pace.ts` |

- **An evening by numbers** (`scripts/frontline/axis.ts`, people as in `GUESS` there; one evening differs from the next by ten outposts, so never fewer than twelve of them): `GROUPS`, `SECOND` (a second group another way, later), `SKILL`, `SAY=1` (every attack). `STEP=1000` says what a step costs: 2.4 ms on average, 2.2 before all this.

| Four hours, twelve evenings each; the rules before all this (38a0b92a0) in brackets | Outposts of ours: 23 at first, then | Men at a fire before the push, by the hour | On quiet stretches | They push back |
|---|---|---|---|---|
| Three groups of four | 97 (87) | 5.1 3.4 4.0 4.4 (2.9 2.3 2.2 3.2) | 1.9 to 2.3 (3.0) | 4 times |
| Twelve at one spot | 45 (49) | 5.0 4.9 4.5 4.7 (3.3 3.5 3.4 2.8) | 1.8 to 2.3 (3.0) | 7 times |
| One group of four | 53 (47) | 3.5 4.4 4.3 4.1 (3.3 3.5 3.4 2.7) | 1.8 to 2.6 (3.0) | 3 times |
| Five beginners, two hours | 38 (36) | 3.9 4.4 (3.0 3.2) | 2.2 2.0 (3.0) | once |
| Two people, two hours | 35 (33) | 3.3 3.5 (3.4 3.5) | 2.9 (3.0) | never |
| Before our army grew with the ground: eight push east; after an hour twelve go north | | north, every half hour from then on: 2.1 2.9 3.7 3.7, without the push in the east 3.2 2.7 2.5 1.9 under today's rules; the quiet front they meet is at 1.8 instead of 3.0 | | |
- **Why more than before:** people take no more by themselves (three groups 55 instead of 62); hardly any of it is lost again (2 instead of 11), and ours fill the gaps beside it (19 instead of 6, `openTo`). Whoever wants less of an evening turns `OURS.settles` (90 minutes instead of 45: 92 instead of 96) or the gaps. Having them push back sooner, more often and with more changed nothing: fewer were together when they left.
- **To try it:** `/post push` says what they make of the nearest push: how serious, the tip, where they dig in, who gathers where and when they come. `/post push 12` beside outposts of ours beyond the ring: as if twelve of us had just taken them, and the large party gathers at once. `/war fast 10` for the waiting (the clock on the page runs at the usual speed meanwhile). `/post patrol 1` leads to those who are on their way to push back. Tests: `server/test/frontPush.test.ts`; in the world and on the page in `frontOutpostsWorld.test.ts` and `client/test/front-outposts.test.ts` ("gather").

### What holds

The owner, 31 December: "we'd fortify our position with barricades and fortifications and have them heavily manned at all times"; 1 January, the coordinator out of his words: what an evening has won has to be there tomorrow, by and large, and one has to see why something fell.

| | where |
|---|---|
| **Dug in** is an outpost of ours that is joined, has its tents and works (stage 3), the stretches of our line on both sides of it finished, and its men: an hour to an hour and a half after ours have got there. A handful of them breaks on it, whether anybody of us is there or not. Nothing says so anywhere: it follows from how many stand there and behind what (`CLASH`). What takes it is a large party that has gathered in plain sight ("Where we push"), with nobody of us there, or hunger | `ours/` |
| **Fresh** is everything else. It falls to three or four men, and a party that has taken one goes on over the next (`goOn`), until it comes to one that is dug in | `push/back.ts` |
| **The weak points first:** what closes the ring round a place of theirs, and whatever hangs on one other of ours at most, gets five men before any other gets its fourth | `weakPoints` in `men.ts` |
| **The night:** "With nobody on", above | `atFloor` in `pace.ts` |
| **A place of ours** is not attacked while 60 of 100 of the ground round it are ours (`WAR.press.ground`): that has to fall first | `groundIsOurs` in `war.ts` |
| **Their towns are not emptied** for it: to the fires, for an ambush, to a neighbour and against us go some of those who lie ready round a place (`MEN.front`); the others stay for the town itself, and of those who keep its streets at most a fifth goes, only where we have broken in | `ready.ts`, `MEN.keeps` |
| **Further in they have been dug in for long:** a new zone begins with earthworks and forts round the places of the third ring and beyond, not only with fires; a zone that was begun before keeps what it has | `MESH.camp.old` |
| **Against a ring:** the town itself strikes at it, of the camps round it one at a time, and nobody leaves a camp that is being attacked | `towns`, `ringedBy` in `mesh/push.ts`, `canGive` in `mesh/send.ts` |
| **Standing on the ring is no assault.** The posts round a place lie so near to it that whoever holds them counts as being there. An assault begins when one of theirs falls in the place, and goes on as long as somebody is about and the last of them has not been down for longer than `WAR.place.storms`. Until then the place goes hungry, sends men against the ring, and nobody is shown in it who is not counted | `theirs`, `thinOut` in `war/theirs.ts`; `lastFell`, `onFeet` in `places/storm.ts` |

- **What one sees of it:** the board of an outpost of ours says how many stand there, and how many more are cut off if it falls. Whatever is lost is said with the reason (`news.ts`).
- Tests: `server/test/frontHolds.test.ts`, `frontOurLine.test.ts`.

### A camp under attack

Server `outposts/defend.ts`, the legs `sim/ai/stand.ts` and `sim/ai/place.ts`. A camp (ground of `Net.keys`, tents and more) fights as one; a small node has nobody to call and stays what it was. Every man is as strong as anywhere else.

- **The shout:** one of them is hit, or sees somebody; from a lookout or a tower 30 and 40 m off (`SEES_M`, the arrow of the page keeps 46 m away). Within about three seconds all of them know, and each knows all of us who are there.
- **Tents:** everybody comes at once. **Earthworks:** the half that is nearest comes out, the others man the works and the lookouts, strike over them and shoot; with half of those outside down the rest falls back, and one has to go in. **Fort:** the gate is shut (`shut` on the wire, the piece `bar` in `yard.ts`, also across a road that goes through it), whoever shoots is up on a tower, and after seven seconds a squad comes out at whoever stands off. Behind it the gate stays open until it is over. The wall goes all the way round, down a bank and through the shallows as well, so the gate is the only way in (`frontSiege.test.ts` walks round every one of them).
- **Nobody sits still to be shot:** whoever is hit in his place by somebody he cannot get at comes out with half of those who are left, after three and a half seconds.
- **A place** (`e.stand`) has a reach: whoever has one goes for nobody beyond it, over a fence only as far as his arm. Behind works, and up on a platform for whoever is further off than five metres, half of every blow gets to him (`coverOf`). Sight to and from a tower goes over a fence (`hiddenFromAbove`, on the page `Intents.ts`).
- **Who commands it** (`chiefOf`, shared `outposts/mesh/chief.ts`): tents a shouter made for two or three, earthworks an officer for five, a fort a captain for ten, each measured with `lordScale` like whoever has the say in a place. He is one of the men who are counted there. He keeps to an inner place, goes out with nobody, and comes at us when two at most are left besides him. If he falls (`fallen`) the camp has none until men from a place of theirs get there. A small node has none.
- **It ends** when none of us is within 58 m for three and a half seconds: they go back to where they sat, whole again; who has fallen is missing until men come from the town.
- **Whoever is new in a quarter or a camp while it is being stormed** comes running, out of the nearest door or through the gate (`comesIn` in server `war/streets.ts`; `comes` of a spawn: he starts there from his first moment).
- **Nothing stands in the gateway:** what of the camp had its place there is taken down when the gate comes.
- Tests: `server/test/frontCampFight.test.ts`.

### Bots at the front

`tests/bots/frontCampaign.ts` has a group play the larger fights on the real land: `camp:2` to `camp:4`, `hold`, `push:8`, `push:20`, `ring:shore.1` (round a place until it is shut in, then it is held with so much left in the stores as `HOLD` says, `frontRing.ts`), `storm:shore.1` (at once, or with `WAR=` as the ring has left it; `MINUTES=1` what each minute of it is like, `ROADS=8` so many more against those who come to help; `frontStorm.ts`), `siege:shore.5` (all of it, one after the other). `GIVEN=1`: the ring is closed already, and dug in. `EVENING=90 NIGHT=18`: after so many minutes on the ring all but two go home for so many hours of the war. `GOODS=1`: all of them know what they do. The group is `frontGroup.ts`; `frontWatch.ts` looks on and writes down whatever is odd: men who are counted and not there, who stand still, whom nobody can hurt, who sit by while the next man is killed, and who has set out against us and whether he came on foot; `frontStand.ts` sets the front up and knows the smallest ring round a place.

### How long it takes

The owner's measure (30 December): the first zone days or weeks on launch, the continent more than a year; and "I kind of want to feel the pain of not having enough players online". **The towns set the pace, not what we lose.** Ground between two places goes quickly. Our men join nothing beyond the next road (`reachOf`), so the front comes to stand round the next place; and that takes a ring, hunger and a storm. Nothing is ever shut to anybody (the owner: no locks): a town that has not been starved is very hard, and that is all.

| What makes it slow | Number |
|---|---|
| **Garrisons.** Besides those who keep its streets so many times as many lie ready round a place, by how deep in the land it lies (its ring): hundreds in the second ring, thousands in the third and round Eastgate. One sees no more of them at a time than find room; they keep coming. A group gets down some 27 each in an hour, people who know what they do nearly forty: that is what all of it is reckoned on. Shut in they are inside, fewer as the stores are, and whoever was hurt in a storm that failed is back after some hours | `MEN.field`, `MEN.heals`, `ready.ts` |
| **Help.** While a way into it is open men come on foot to a town that is stormed, out of those who lie ready, the camps near it and the next towns: three on their way for each of us who is inside (whoever holds the roads round it does not count), a few against five, a stream against two dozen, and never more than find room in what is still theirs; whoever is stopped on the road is not replaced for six minutes (`stops`); nobody is kept from storming it, but whoever does not hold the ring, or at least the ways in, fights all of them. They are missing where they come from | `MESH.help`, `mesh/help.ts`; in the streets `helped` in `war/theirs.ts`; flesh `helpsIn` in server `outposts/bands.ts` |
| **Hunger.** Stores last so many hours with a dozen of us about (`hours` times `deep`), half as long with twice as many, and with nobody on they hardly go down: it takes people to keep carriers from slipping through (`about`, `goes`). So it goes by how much is played and not by the calendar. Near the portal there are enough of ours to see to it by themselves (`least`): for Longbridge an evening for the ring, then a night and a day, then the storm, whoever is on; half a day with a dozen all the time | `MESH.siege`, `storesOf`, `emptiesAt` |
| With full stores `full` times as many men stand in it as with none | `PACE.siege` |
| The answer: by the share of the zone's outposts we have, more men at each post, more and larger attacks, better armed, more men from inland; and by how fast we push | `answer`, `crowd`, `surge` |
| What a night may cost; a zone further in: 1.5 to 3, its stores too | `night`, `zones` |

Reckoned with the same script on 1 January, with the blows at a ring, the hunger near the portal and no more men by road than the stores feed (60 people two seeds, the others one):

| People | The coast is ours | Places of 13 after 1, 3, 7, 14, 28 days | Of what joined us lost within a day | Lost when older than six hours and not in a ring |
|---|---|---|---|---|
| 60 | Eastgate falls after 9.2 and 9.2 days | 5 to 6, 8, 12, all | 29 and 39 % | 5 and 13 posts of some 1,900 |
| 60 who know it (`SKILLED=1`) | after 6.9 days | 7, 11, all | 25 % | 16 |
| 20 | not in 28 days: Eastgate is left | 2, 6, 8, 10, 12 | 29 % | 10 of 1,700 |
| 5 | not in 30 days | 0, 2, 6, 8, 8 | 15 % | 1 of 1,400 |

On no day is our ground smaller than the day before. What is lost young is mostly won again within six hours. Longbridge falls on the first day to sixty, on the second to twenty, on the fifth to five. The long waits are at the third ring: twenty have the war camp after eighteen days, five stand there from the second week on. Whoever finds that too long turns `deep`.

**To try other numbers** without writing them down: `WORLD=frontline FRONT=1 LOG=1 N=60 DAYS=30 SEED=1 TURN='{"MESH":{"siege":{"fills":12}}}' npx tsx scripts/frontline/front-pace.ts`. It says every day what has been won and lost, who came at us and which places are shut in with what left, and at the end what has fallen: how old, by whom, dug in or not. What people do is taken for granted there and stands in its `GUESS`; how storms end goes by how many a group gets down in an hour (27 each), and that by about a dozen storms of the bots, mostly one seed each: good enough for weeks, not for a single storm. `SKILLED=1` plays with better people.
- **To see it:** `scripts/frontline/front-evening.ts` plays an evening by numbers, `front_maps.py` draws it; `axis.ts` one evening in one direction. Tests: `server/test/frontOutposts.test.ts`, in the world `frontOutpostsWorld.test.ts`, on the page `client/test/front-outposts.test.ts`.

## The line, and whose ground it is

`shared/src/frontline/line/`, `server/src/world/frontline/line/`. By rule for every land: nothing here names one.

| | where |
|---|---|
| Whose ground a spot is: the place from which one gets there soonest, by road and lie of the land. Worked out when the world is loaded, the same on both sides | `whose.ts`: `groundOf`, `whose`, `cutOff` |
| Borders between them, cut into stretches of about 100 m. A land that names its `narrows` has a line only there; any other along all of it | `borders.ts` |
| What stands along a stretch and who is there (28 numbers for ever, five squads and whoever digs) | `works.ts` |
| How it goes with it, pure: `fronts` (held by whom, since when), `stretches` somebody has touched, `ruins`. The war keeps it as `War.line` | `rules.ts` |
| Every number | `tuning.ts`: `LINE`, `BUSY`, `HUNT` |
| Walls, men, sally, watch fire, gates, fire | server `part.ts` |
| Who is about on their ground: rounds, roads, workplaces by rule (`rounds.ts`) | server `traffic.ts` |
| Now and then a handful of theirs comes out of the gate at our post, where somebody sees it | server `raids.ts` |
| What lies about where people work, and the fires on the rises; theirs or ours, by who has the place | `spots.ts` |
| Ours: a line never quite finished towards ground that is not ours, a post 96 m before each gate of theirs, our people on our ground | `ours.ts` on both sides |

- **Where it runs.** Behind the places next to the portal, whoever has them (`outside`), and from then on behind every place we take. Theirs against what is ours; nobody has to hold rock and water.
- **It moves** when wagons are on their way to a place (`holds`): the old one is dropped and lies in ruins for an hour and a half, the new one is dug in five steps over 55 minutes, by people with spades.
- **A stretch is a fight for five.** Two outposts by their fires, a guard before the gate, three up on decks, six behind. When the guard is down the gate goes up, and nine seconds later those behind come out (`sally`); when they are down one gets through for 20 minutes, for 60 if somebody sets fire to it (F beside the gate). It is manned again when nobody of ours has been near.
- **Watch fire.** If one of those up on the wall still stands after 40 seconds of fighting without a break, three from the nearest outpost of the next stretch come. Shoot them first, or step back in between. Once those behind the gate are out nobody lights it any more.
- **Cut off** is whoever stands on ground behind their line: no waking up, no horn, no wagons. `FOOTHOLDS` are the exceptions (a siege camp).
- **Their own go through.** The gate opens for columns of the war and for whoever says so in `COMING` (`coming.ts`).
- **Numbers until somebody is near.** Parties walk on as a number of metres; men are made at the edge of sight and put away behind it. Killing them costs the war no troops.
- To try it out: `/line list`, `goto 0`, `open`, `burn`, `shut`, `ours 0`, `meet` (beside whoever is about nearest). Bots: `tests/bots/frontLine.ts` (a party at a stretch), `frontWalk.ts` (whom one meets). Pictures: `/preview.html?mode=continent&world=frontline&hero=0&line=0&ahead=52&h=9` (`line-look.ts`).

## How to add a land

A map and a list, no code. The Larder, the second land, was made this way.

1. **The drawing.** One more `dict` at the end of `LATER` in `scripts/worldgen/frontlands.py`; every field is explained at its head. It needs 4 or more nodes (the first behind the gate, the last the main place), roads (the first is the gate, two to every node), the outline of the country and the passes that lead to it, heights, and what grows there. With `borders` and `narrows` it can be shut place by place, as the Far Shore can (the Larder has none yet), and then has pickets, too. Give each node a word in `frontline.names.json`.
2. **Make it:** in `scripts/worldgen` `python3 frontline.py --pictures` (a minute; `--sketch` is only the picture, before roads; it goes to `$WORLDGEN_PICTURES`; no road may say NOT ALL REACHED or be steeper than 0.36, or it wants a point in `via`), then `python3 frontline_feet.py` (hollows without a way out go into `hollows`) and `python3 frontline_round.py` (who gets round the narrows).
3. **The list.** `shared/src/frontline/lands/<id>.ts`, like `larder.ts`: for every node in the order of the drawing its name, one line, `ring` (1 near the gate to 4, the main place), good, landmark, what stood there before us (`place`), who commands (`lord`, a name in `foes.ts`; without one a warcaller does); the wilds; one thing by every road; its countries; `levels` of theirs by ring and how ready they are at `least`. And a word in `lands/index.ts`.
4. **If it is to have them:** its light in `client/src/render/frontline/moods.ts` (else the plain one), what it gives and what lives there in `gear/goods/<id>.ts` (else nothing lies there; `also` says what lies in a country besides what is at home in it, `STANDS_IN` in `goods/index.ts` where the things of a country that a land no longer has are found), then `WORLD=frontline npx tsx scripts/frontline/lay-materials.ts`, which lays it wherever one gets on foot, and `scripts/frontline/cave-check.ts` if it has caves. As strong as the shore's, step by step, and good at something else; the fourth step lies only within 620 m of a main place (`BY_SEAT`), else one has it from captains, lords and the old beasts. The bench shows a later land's stuff only to whoever has some of it (`knowsLand`); a found thing that comes apart gives the first land's.
5. **Look and test:** `npx vitest run packages/server/test/front`; the walk with `/war before <id>.0` and `/node goto <id>.0`; a party of three with `WORLD=frontline npx tsx tests/bots/frontSolo.ts <id>.0 three`.

Never change the id of a land, a node or a country, or the order of a land's nodes: they stand in saved games.

## Marks, and what land is good for

Power is gear and ends at 170. What people look for beyond that are **marks**: seventeen of them, one to a piece, in `shared/src/frontline/gear/marks/`.

| | where |
|---|---|
| What each does and what it costs (a weapon says how one strikes, a chest how one is struck, boots how one moves; a lining is worn on three pieces and halves one kind of harm) | `list.ts`; a mark is data in the words of the talents (`TalentMod`), for each class |
| The rare thing it is made of, what people say of it, and its one source: an old beast, captains who fight in one way, somebody who comes out of a war gate or a ruin, a cache, a hall (`hallRares`; who gets it is the halls' affair) | `stuff.ts`; which old beast has what stands in its line in `goods/<land>.ts` (`has`) |
| Who that is in the lands there are, by name | `where.ts`; it follows from the lists, nobody writes a name down |
| Putting one on and taking it off: any bench, one rare thing and three of the best stuff; off again only the rare thing comes back, also when the piece is worn through | `server/src/world/frontline/gear/marks.ts` |
| What somebody knows of them: told by people who have no work for him, and by boards, as soon as he has made something himself, one an hour each; or he has it in his hands | the same; saved beside his mastery as `mark:<id>` 1 or 2 |

**None of them makes anybody stronger**, for the band of 40 to 50 % is for everything together. `WORLD=frontline npx tsx tests/bots/frontMarks.ts` lets somebody fight until he falls, with and without each, in four different fights. Best gear is 1.445 of the crude kit; with the strongest three marks (of all 105 trios, each class) at most 1.48 on average and 1.59 in the fight they suit. A lining halves one kind of harm for a third less harm done: in a fight of nothing else it is worth 1.05 to 1.07 alone, 0.8 everywhere else, so one changes into it; it is made for whoever holds a shield or heals. `packages/server/test/frontMarks.test.ts` holds them to it. **A further mark** is an entry in `list.ts` and one in `stuff.ts`, and a sign in `client/src/render/vfx/data/skills/marks.ts`.

**What land is good for** (`gear/shares.ts`): every place of ours puts eight pieces a day by (`PACE.share`), of what it lives on, for whoever has done something for it within the week (`gear/worked.ts`: a deed of the war there, a quest of its people, trouble or a hall beside it), taken at any bench (Trades, Stores). A share is to make things of: it can be neither handed over nor sold (`InventoryState.kept`; whoever builds another way of giving asks `freeOf` in `shared/src/barter.ts`); what is made of it can. **What wears out:** a made piece lasts 8 hours of fighting at the first step, 14, 24 and 40 at the next ones (`PACE.lastsH`). Measured (`tests/bots/frontUpkeep.ts`): of an hour in which people take a place, 7 to 12 minutes are fighting for each of them; the dead have 20 to 45 pieces an hour on them for him. With a quarter of the time in a fight, three places keep a person in everyday gear.

## Behind the lines

A prototype out of the owner's notes of 30 December 2026 ("Core ethos", "Incursions into Vhar territory", "Durability and death", "Feints"), behind a switch: `DEEP=1` when a server starts, or `/deep on` and `/deep off` at any moment. Off (as it is by default, `DEEP.byDefault`) the game is what it was; tests hold it to that. The rules are in `shared/src/frontline/deep/`, the flesh in `server/src/world/frontline/deep/` (one line in `parts.ts`), and every number in `tuning.ts` and `blows.ts`.

| | where |
|---|---|
| **The gap.** 4 % for every 10 of power instead of 11, at most 30: what the gear itself holds does most of it. No word "Impossible" (`standsTo`) | `GAP_DEEP`, `gapNow` in `gear/power.ts` |
| **The heavy blow.** Whoever has 20 of power or more above the one he fights winds up for one every few seconds, drawn on the ground (1.2 to 1.5 s): out of it, and he is off balance, stunned for 1 to 2.2 s and hurt 30 % more. It grows with the gap (`blowWorth`, `openFor`). One for each way of fighting; whoever has a drawn blow of his own keeps to that. Never between equals, so an even fight is the same fight; never in the halls | `blows.ts`; server `deep/blows.ts`, asked by `sim/ai/abilities.ts` and `sim/combat/telegraphs.ts` |
| **The runner.** One of a squad that finds us behind its line may run for the next post: who and how often `runner.ts` (alone one in three, of three or more three in four, patrols and watches more often); dogs, slaves, officers and whoever is out with orders do not. He blows his horn for 1.2 s, then runs 6 m/s (we: 6.6). Somebody 0.7 s at his back has him: he turns and fights, and does not run again. Slows and stuns only hold him up. Out of sight he is a number that runs on | the legs `sim/ai/runner.ts` (state `runs`), the rest server `deep/runner.ts` |
| **The answer.** He gets through: the place wakes (`bell`), and men set out for where we were seen, there after one to two minutes. 1 to 3 of us seen: 4 to 6 men; 4 to 7: a hunting party of 9 to 13 with hounds, which go after us from there; 8 to 14: a column of 18 to 27; 15 and more: an army of 45 to 80 out of two to four places | `answer.ts`; server `deep/alarm.ts`, `hunts.ts` |
| **They are missing there.** Out of the nearest places that can spare them (deeds `sent`, `back`): camps and quarters are emptier at once. They look for two and a half minutes, go home on foot and are there again. Whoever falls is replaced within six hours; of no place more than a quarter may be away or fallen for raids at once, then it sends nobody. So a raid weakens a place for hours and never decides a land (`men.ts`; `tests/bots/frontRaids.ts` raids for days). Columns and armies are on everybody's map, and the place says how many are away | `men.ts`, `war/theirs.ts` (`sendOut`), `ui/atlas/signs.ts` |
| **Everything it asks of the front**: whose ground, the next post, the men of a place, how to take them and give them back. Today the places answer; the net of small posts (`outposts/ask.ts`) goes in there and nowhere else, and the old pickets are not asked | server `deep/front.ts` |
| A way on foot across country, from the coarse land: 5 to 15 ms, so one in a step | `ways.ts` |
| **Crouching.** X on foot: down, and up again (`descend` in `input/bindings.ts`, where the key can be changed; in water and in the air it is what it was). 55 % of one's pace. Whoever crouches is noticed later, anywhere under this sky, not in the halls; whoever does not is noticed exactly as before, for all of it is asked only about those who do. Over with the key, with attacking, jumping, a dash, a mount, deep water, a blow, or as soon as somebody has seen one; not possible in a fight | `sneak.ts`; server `deep/sneak.ts` (the key, what ends it), `sim/ai/unseen.ts` (the eyes), asked by `sim/ai/senses.ts` and by the lookouts of a camp (`outposts/defend.ts`) |
| **How far they see him.** A share of the distance from which the same one would notice him upright: 80 % in the open by day, down to 42 % of that in the thick of it, 70 % at night, 80 % while he does not move. Enemies look where their faces point: to about 60 degrees on either side as well as straight ahead, behind them 40 %; asleep 20 %. Where there has been a fight within 42 m in the last ten seconds they look round: a third further, and nobody is behind them; so does whoever has been sent to look for us. Once somebody is in sight it takes them 0.3 s (right before them) to 1.7 s (at the edge) to be sure, all of them together, and 3.5 s to forget it | `sightOf`, `surer`, `forgets`; numbers `DEEP.sneak` |
| **What hides.** What one sees there: the same patches the page plants its long grass, fern, reed and heather in (`TALL_GROWTH`; `client/test/deep-hide.test.ts` holds the two together), the very bushes it draws (`shared/src/realm/undergrowth/`, which the page takes them from as well), and the trunks of a wood. Roads, tracks and the trodden ground round a fire hide nobody. A plain meadow hides a quarter; the hem of a wood, reed and bushes nearly all | `hide.ts`; server `deep/sneak.ts` keeps the bushes by cell, half a millisecond each, one in a step |
| **The sign.** An eye over the bar that opens the more one is seen, and a word about the place one is in (In the open, Partly hidden, Well hidden). Only while one crouches and somebody is near who would have noticed one upright | `ui/parts/unseen.ts`; told in tenths, `{ t: 'sneak' }` |
| **A trip** begins when one crosses their line (also over the border of the coast) and is over on ground of ours, or after 20 s on the near side of it. What one digs, cuts and skins with one's own hands behind it is counted. The large sign that says one is behind enemy lines says once a trip what it may cost | `trip.ts`; server `deep/trip.ts`, asked by `crafts/gather.ts` |
| **Death out there** takes a third of what has been gathered on this trip, all kinds together and rounded down: never gear, never anything that was in the bag before, never what a quest of his still asks for; what he uses up on the way comes off what he has gathered first. The window one dies with says what is gone. One wakes up at the nearest place of ours; a camp of one's own behind their line is none (and says so when it is set up) | `lostOn`; `fellOutThere`, `wild/camp.ts` |

**Measured** (tables: `tests/bots/frontDeep.ts`, `frontRunner.ts`, `frontAnswer.ts`, `frontDeepLoad.ts`; held by `server/test/frontDeep.test.ts`, `frontRunner.test.ts`):
| Crude gear against a soldier of 165, won of 60 (warrior, mage, ranger) | today | behind the lines |
|---|---|---|
| very good, the first four abilities | 0, 0, 0 % | 43, 38, 67 %, in 19 to 23 s |
| very good, all abilities | 0, 0, 37 % | 92, 70, 100 %, in 17 to 19 s |
| ordinary, the first four abilities | 0, 0, 0 % | 0, 0, 0 % |
| ordinary, all abilities | 0, 0, 20 % | 32, 0, 37 % |
| very good against two | 0 % | 0 %; the ranger with all abilities 3 % |

The runner, 24 for each line: whoever goes after him at once has him after 4 to 6 s (warrior, ranger, any group); a mage alone lets 9 to 11 of 24 through. Whoever fights the others first: alone 18 to 23 get through (a warrior against two: 2), five of us against five 9. Nobody cares: 22 to 23, after 65 to 70 s; one or two get lost on steep ground and turn round. The answer is there after 66 to 125 s and home again after 6 to 22 minutes; a place is never more than 25 % weaker for it. Whoever goes 120 m off is found by a patrol in 3 of 20 tries, by hounds in 17 of 20; 250 m off in 1 and 20 of 20; 400 m off in 3 and 4 of 18 (`tests/bots/frontGetaway.ts`). A step of the server with 60 people behind the line: 6.8 ms on average, 17.9 of 99 in 100, with the switch off 4.6 and 13.1, of the 50 there are. Bots only: nobody has played it.


**Not being seen, measured** (`tests/bots/frontSneak.ts`): past three men about a fire behind the line, straight on, 20 times each; noticed, upright and crouched. Cover: 23 % on average in the open, 65 % where much grows.

| Metres from the fire | upright, day | crouched, open, day | in cover, day | open, night | in cover, night |
|---|---|---|---|---|---|
| 5 | 20, at 15 m | 20 | 15 | 16 | 8 |
| 8 | 20 | 16 | 8 | 4 | 1 |
| 12 | 20 | 2 | 0 | 0 | 0 |
| theirs 40 stronger: 8 | 20, at 16 m | 19 | 7 | 6 | 1 |
| 14 | 20 | 3 | 1 | 0 | 1 |

Sixty people who creep about among their posts at once (`LOW=1`, `tests/bots/frontDeepLoad.ts`): a step of the server takes 6.1 to 7.3 ms on average and 25 to 31 of 99 in 100, of the 50 there are; the same people on the same ways upright 5.2 to 6.8 and 24 to 30; about half a word a second to each page. (At nightfall, every 48 minutes, one step takes 0.6 s with sixty people in fifteen places, when the beasts of the night come out everywhere at once. That was so before and has nothing to do with this.). The first evening of somebody who never presses the key (`tests/bots/frontEvening.ts`, three classes, two evenings each, with both clocks stopped so that two runs of the same code are the same run) is line by line what it was before. Bots only: nobody has played it.

| Type | What happens |
|---|---|
| `/deep on`, `/deep off` | For everybody on this server, at once; off, whoever is out is back home |
| `/deep goto`, `/deep goto 3` | Behind their line, 40 m from a few of theirs by a fire: the nearest post (without the front that moves the nearest watch), or the third after it |
| `/deep run` | The nearest of them runs for help now |
| `/deep alarm`, `/deep alarm 20` | As if one had got through, with so many of us seen |
| `/deep list` | Whether one is behind the line, the next posts, who runs, who is out for us, and what each place could send |

| `/deep hide` | How well one is hidden here, and from how far each of theirs nearby would notice one, upright and crouched |
| `/deep trip`, `/deep die` | What has been gathered on this trip and what one would lose now; one falls here |

**What each class has for getting away, and what it lacks** (a list, nothing of it is built). *Warrior:* Shield Bash or Axe Hook (a second), Hobble as a lesson (one of them at half his pace). He lacks anything against several at once, anything that carries him away from them (Headlong Rush needs an enemy to run at), and anything against archers. *Mage:* Blink (12 m), Lull (one of them, 9 s, after 1.5 s of singing), Frost Nova and Hoarfrost as lessons. He lacks something at once against several before he has learned Frost Nova. *Ranger:* Disengage (9 m), Pinning Shot (one, 4 s), Jaw Trap and Smoke Pot as lessons. He lacks something against several; the Smoke Pot makes them less angry and does not make them forget him. *All three:* nothing ends a fight but distance: nobody can hide once he is in one, and nothing stops hounds on a trail.

**Not there yet:** a word for new players that there is such a key (it stands in the list of keys only), scouts or people who speak of an army that has left. The game master does not know of any of it. On the lowest graphics settings fewer bushes and tufts are drawn than hide one; the word under the eye is right.

## Trouble behind the lines

Something begins at a place of the wild beside a place of ours, does something while nobody looks after it, and ends when somebody has. One system, all of it data: `shared/src/frontline/incidents/` (`kinds.ts` what there is, `foes.ts` who comes with it, `rules.ts` when and what follows, `words.ts` what people are told), `server/src/world/frontline/incidents/` the flesh.

| Kind | Where, when | Left alone | How it ends |
|---|---|---|---|
| `rift`, a war gate | their singers' ground beside a place of ours, never on ground of ours ("Whose ground a place of theirs lies on") | made for 3; after an hour it is as high as a house, there are huts round it and the watch gets fewer: for 5; 35 minutes later there is a road through it: it comes at the banner beside it from behind every half hour, and that place counts as the front: for 10 | three drums hold it open; whoever goes for one has the next squad out of the gate on his hands until it bursts or he lets go of it: eight seconds after the last blow nobody else comes and he gets his breath back, for forty the drum stays as it is. Breath between two drums, none at the last stage |
| `den` | a den beside a place of ours | eats from the stores, goes by itself after 100 minutes | the old beast of the country is down |
| `ruin` | a ruin beside a place at peace | after 70 minutes the dead walk and take the watch, never the last two | the sleepers are down, later whoever woke them, too |

**A war gate** is the Vhar's own doing and nothing of what we ran from: tusks, laced hides, chalk, fire, no violet anywhere. The word `rift` is only its id, in saves and in the plan. What stands there is `incidents/gate.ts`, asked by the server (`buildOn`) and the page (`game/troubleGround.ts`) alike; the model and the drums `render/frontline/wargateKit.ts`, the smoke in it `wargates.ts`, a drum with its drummer `wear/drummer.ts`. Whoever comes out is of the ranks every camp has (`foes.ts`), in squads, in rows of three through the middle. To look at one: `/preview.html?mode=continent&world=frontline&wargate=0,2&ahead=30&hero=0` (which ground, stage, `,1` for one drum left).

**Made for a group.** A stage says for how many (`people`); who is there moves the squads and the thickness of a drum between four fifths and one and a quarter (`forThem`), nothing else does.

Its clock is hours of play: with nobody on nothing begins, grows or hurts. How often by how many are on: `TROUBLE_PACE`. **A further kind** is an entry in `kinds.ts` (and a draft in `foes.ts`, a paragraph in `words.ts`); **a land gets trouble** by having `rift`, `den` or `ruin` among its `wilds`. `tests/bots/frontTrouble.ts` says how long each takes.

An **ancient cache** (`wilds`, `cache`) is five stones one has to jump up by, laid out by rule on whatever ground there is (`incidents/hoard.ts`) and tried with the game's own feet (`frontCache.test.ts`); on the last one lies something for everybody once a week.

| Type | What happens |
|---|---|
| `/trouble open rift`, `/trouble open rift 2`, `den`, `ruin` | On the nearest ground for it, at that stage |
| `/trouble goto`, `list`, `grow`, `breach`, `end`, `soon` | There; what there is; the next stage; it does what it does now (nobody may stand there); gone; the next one by itself |

## The country lives

Whatever lives between the places and belongs to nobody. Nothing of it is set down on a map: it follows from the kind of country, the hour, the way one has come from the portal and whose ground it is, so a land drawn tomorrow has it on the first day. The rules are in `shared/src/frontline/wild/`, the flesh in `server/src/world/frontline/wild/` (one line in `parts.ts`), the map in `client/src/ui/frontline/great.ts`.

| | |
|---|---|
| **Kinds** | `kinds.ts`: a line each, some hundred. A line says what body, how large, what colour, in which natures, by day or by night, and its way: `herd`, `pack`, `swarm`, `flock`, `lone`, `ambush`, `water`, `stones`, `giant`, `back`. Ids stay for ever, `front:wild_<id>` |
| **Natures** | `natures.ts`: eleven countries have one each; any other goes by what grows on the spot. A patch of marsh, old wood, ash or snow is what it is in any country |
| **Where** | `country.ts`: squares of 116 m, four of them for herd and hunters, many small ones, few large ones, and something odd. The same square has the same life for everybody; by night it is asked again, with other kinds. `ground.ts` keeps it off places, roads, the portal and steep or deep ground |
| **How strong** | `wildPower`: by the way from the portal between the least and the most the country itself allows, a little up and down from one stretch to the next. Below 97 there are no packs and no large ones: whoever has just arrived hunts there |
| **For how many** | A single one is for one, a pack for two or three, a great one for five to ten |
| **Secured ground** | Whatever lies on our side of the line (`whose`) belongs to the beasts again: in nearly half of the squares a herd or a swarm more, and in a third something of the way `back`, that was gone while there was war and carries more |

**Lanes and quiet stretches** (the owner, 2 January: "You should be able to run between red mobs to navigate around ... maybe a 15-20% reduction", "it's OKAY to have some spaces where there aren't many mobs"): of two hostile loners closer than 16 m one is left out (`crowded`), nobody of them notices anyone from further than 11 m (`OPEN_EAR_M`; it was 13.5), and a third of the country has few of them (`quietAt`). Within 1,600 m of the portal that is a fifth fewer hostiles, and of a hundred runs of 250 m there are 17 instead of 50 on which one cannot get by within 48 m to either side.

It costs a server what the cells near people cost (`sim/regions.ts`), 0.6 ms for a cell asked once. A cell changes its look (night, whose ground) only while nobody is within 78 m of it. `scripts/frontline/wild-count.ts` counts what one would see within 120 m from so many points of a land: **10 to 20 nearly everywhere is the measure**; on 29 December 21 in the middle, ten or more at 94 of 100 points, by day and by night.

**The great ones** (`great.ts`): six, each with a body nobody else has, a way round of two to four kilometres through its countries that is worked out of the land when a server starts (`trails.ts`, a bite at a time; `scripts/frontline/trails.ts` says whether each has one). Two of them rest (`rests`), as this coast has neither a volcano nor a plateau: four are about, two hours about and then an hour gone. Everybody hears when one comes up and when one has fallen, and the map says roughly where. It is as tough as the group that has come, for five at least and twelve at most (`lordScale`, as with whoever commands a place). Measured with `tests/bots/frontWild.ts` in gear as good as it is: five who play well have it down in three minutes, ten in two and a half; a group of beginners, or one that never steps aside, does not. Whoever had a part in it gets the best stuff there is, and one in seven a thing with a name that comes from nowhere else.

**Caves** (`caves.ts`, `delves.ts`): every `wilds` entry of kind `cave` is one. Its mouth is looked for from that spot into the rock, up to 48 m on and 32 m aside, facing it: where one walks up on the level and the ground then goes up by three metres within two. Behind it lie three or four rooms in one of four plans, some hundred metres, and at the end somebody who is made for one, two or three, by the power of the country. What sort of cave it is follows from the country over it, or stands in its entry (`cave`), so that the hills have more than old mines. What he sits on is there again after eight hours, for each person. Rock, light and air go by its sort, and so does what grows, hangs and stands about in it (`client/src/render/env/caves/rock.ts`, `nature.ts`). They lie on the sheet under the land (docs/CAVES.md): one walks in, there is no door and no loading. `scripts/frontline/cave-check.ts` says where each mouth has come to lie and which bank is too low; `frontWild.test.ts` walks into every one with the keys.

**A camp of one's own** (`camp.ts`): everybody has the kit in his bag from the first minute; six hides and four pieces of timber each time, anywhere away from places, roads and the portal, behind their line as well. One wakes up there, but not behind their line while "behind the lines" is on (`isOutThere`). F at the fire roasts meat, or puts it out; one has one's breath back beside it, one wakes there after falling nearby. The light keeps small things off and by night, more often than not, brings a large one. Four hours, one for each person; a server that starts again has forgotten it.

**What they carry** (`takings.ts`): hides by step of the country (what everybody makes gear of), meat and bone. Meat is food at a fire, and food for the stores of a place; bone makes horns there.

| Type | What happens |
|---|---|
| `/hour 23` | It is that hour, for everybody on this server |
| `/great`, `/great 3` | Who is about and where; before the third one, awake |
| `/camp`, `/camp 1` | One with everything it takes; and whoever would come to see the fire comes now |
| `/cave`, `/cave 2`, `/cave 12` | Which there are; before the mouth of the second; in the middle of it |

**A further kind** is a line in `kinds.ts`; **a further great one** an entry in `great.ts` (a body, countries, words, three things that keep its name); **a further cave** a `wilds` entry in a land. How the fights go: `tests/bots/frontWild.ts`.

## The game master

`shared/src/frontline/master/`, `server/src/world/frontline/master/`. He looks at sums and places (`snapshotOf`: no names, no accounts, no chat) and proposes one of seven orders: a warlord's aim, a lieutenant with a warband, a raid on the supply, a war gate, a counter-siege, a night attack, a rumour with or without a bounty. `objections` says in plain sentences what speaks against one; the limits are in `limits.ts`. Men come out of the troops of the place they set out from, walk, and are missing there.

**Nothing changes the war before a person has said yes.** A proposal is a row in `front_orders`. The owner's desk (`/admin.html`, The Crossing) shows it with what it will do; `yes` has to name the very order the person has seen, checks once more, and only then `carry.ts` does it, by the war's own deeds. The desk talks to the first server, which has checked the admin token, and that one asks the second over the line between the two processes: the second world has no admin door of its own.

A **night attack** is the only thing that can take a place while nobody is on: announced at least four hours before to everybody (and on the map for whoever comes later), one in twenty hours, never the portal, never a place that has just become ours. Buildings are damaged, goods and gear in store are safe.

The plain master (`plain.ts`) is rules, no language model: he proposes when asked, and by himself every six hours of the war's clock while somebody plays. A language model would come in where `advise` is called, with `snapshotOf` as its only sight and `orderSchema` as its only voice. In a sandbox, where nothing is saved and there is no desk: `/master propose`, `/master yes`, `/master no`, `/master list`. Where there is a desk, `yes` and `no` are said there and nowhere else.

## What people do besides fighting

| What | How it goes | Where |
|---|---|---|
| War horn (`U`) | 2 to 4 of the nearest garrison run to whoever blows it, march and fight at his side for ten minutes and go home; whoever falls and is not helped up is gone. While they are out their place has so many fewer | `shared/frontline/horn.ts`, `server/.../war/horn.ts` |
| A soldier's fight | An enemy of the common sort to whom a soldier gets has his hands full with him until one of them is down | `server/src/sim/ai/scuffle.ts`, `war/soldiers.ts` |
| By hand (`F`) | Load at the stores, build at the plot they are at, get a fallen soldier up. It goes on until one moves | `war/hands.ts` |
| Brought along | Yard master, stores, barracks: material becomes a good of the place and shortens the loading further than hands can; spare gear goes onto the soldiers' backs and is worn out there | `shared/frontline/lend.ts`, `gear/armoury.ts`, `war/barracks.ts` |
| Ward in the gate | A town has one, any other when it is ready for a siege. While it hangs, whoever commands stays inside. Several voices speak it down, soldiers who march along among them, and they come out at whoever speaks | `shared/frontline/ward.ts`, `war/ward.ts`, `gear/chorus.ts` |
| A lost wagon | Lies there with part of its load; raiders run home with the rest, and whoever catches one has it back | `war/wreck.ts` |

Whoever commands a place, and every officer, is as tough as the group his place is made for (`lordScale` in `foes.ts`, `WAR.men.officer`). Whoever is out for something (`FrontWar.foes`) is kept awake by the war itself.

**One or two alone** can do pickets, scouts and patrols, hurt a place from its edges, bring goods to a siege camp, clear halls, and everything that is not the war. A place they do not get.

## Work that is not killing or gathering

Prisoners let out, camps set on fire, somebody walked home, a spot held, tracks followed: `shared/src/frontline/jobs/` says what and where, `server/src/world/frontline/jobs/` is the flesh (one line in `parts.ts`), `shared/src/frontline/tales/shore/jobs.ts` the quests that ask for it. None of it is required for anything and none of it changes who owns a place.

| Kind | How it goes | If it goes wrong |
|---|---|---|
| `free` | F at a cage or a stake for a few seconds, a hit interrupts it; whoever was in there runs. It counts for everybody of the group who stands near | The cage is shut again after a while, never under somebody's nose |
| `burn` | F with a torch; it burns, smokes, lies there black, and is there again later | As above |
| `walk` | Somebody who waits by a road sets out when he is asked, at a walk, is set upon two or three times, fights a little himself and waits for whoever falls behind | He falls or is left alone: the quest stays, and he can be asked again at once |
| `hold` | F lights, plants or tends it; then lot after lot. Everybody who stands by has a part in it, asked or not | Nobody is left there: the quest stays, and it can be begun again |
| `trail` | F at one set of tracks after the other, the arrow goes on to the next; at the end somebody or something | Nothing to lose |

**For how many.** A lot in `list.ts` is drawn up for `made` people; `lotFor` takes from it or adds to it by who is there. What one person has to do it with: `WORLD=frontline npx tsx tests/bots/frontJobs.ts 0 8` plays every lot of the walks and holds for one to three.

**Where.** Never by a bare number: `anchor.ts` counts metres along a road (`byRoad`), off a place or a haunt. `frontJobs.test.ts` looks at each spot: dry, level, reached on foot, off the roads, clear of doors and of everything else that lives there. `stand.ts` keeps trees off it and says what one bumps into, to the server and the page alike.

**A further one** is a row in `list.ts` (the arrow, the map and the card follow from it) and a quest with `job('<id>', '<what the tracker says>')` in `tales/<land>/jobs.ts`. A further thing to put one's hand to is a line in `HANDLES` (`types.ts`) and a body in `client/src/render/frontline/jobBodies.ts`. Cages and fires stand in a haunt; four small camps by the roads (`haunts/list.ts`: prison camp, grain depot, boat landing, siege yard) are there for nothing else.

| Type | What happens |
|---|---|
| `/job` | Which there are |
| `/job 4` | One has the quest that asks for the fourth and stands before it. If its place has to be ours first, it says so |

**Played from giver to reward.** `scripts/frontline/play-quests.sh [runs 6] [quests: all, or mill_hands,wolf] [first seed 1]` has bots play these quests and prints a table (`tests/bots/frontPlay.ts`). Where `/tmp/bin/cloud` is it takes half an hour to an hour on twelve machines, on one machine many hours. Nobody helps them: they walk or ride to the giver, follow the arrow of the page (it is the page's own code), press what their class has, eat, fall, wake up where one wakes up and come back. A quest for one is played by each class; one for one to three by each class and by three; one for five by one who holds, one who mends and three who hit. Of three seeds one plays well, one is on his first evenings, one never steps out of anything; of four seeds one plays by night.

| Column | Says |
|---|---|
| wear | the power of what they wear: as good as those they are sent for and as whatever lives in that country (`POWER=120` for something else) |
| done | how many of the runs got the reward within an hour (`MOST=60`) |
| no death | how many of them at the first try: nobody fell, and nothing had to be begun again |
| deaths, lost | on average: how often somebody fell; how often a hold or a walk was lost |
| min | from yes to the reward: the shortest and the longest run |
| walk, fight, rest | minutes of that on the way, in a fight, getting one's breath back |
| went wrong | where a run ended that did not finish, where the arrow pointed at nothing, where somebody was stuck for 25 seconds |

One quest step by step: `TRACE=1 WORLD=frontline npx tsx tests/bots/frontPlay.ts wolf mage 1 5` (quest, who, runs, first seed). The same seed is not quite the same run each time: judge by several. **After every change of the land play them all again**, and tune how many come, when, and how far one walks (`jobs/list.ts`), not the strength of the enemies.

**The arrow keeps out of their places** (`client/src/ui/frontline/avoid.ts`): a road runs from place to place, and the bots showed that it led whoever was sent behind the front through every checkpoint and through the middle of a garrison. Places that are theirs, manned checkpoints and the open enemy areas cost more on the way there now, and wild ground a little more than a road, unless one is sent there. When a place changes hands every way is looked for again.

To look at one without a server: `/preview.html?mode=continent&world=frontline&job=<id>[&n=0][&done=<seconds since>][&gone=<metres walked>]&ahead=8`. `tests/e2e/m20-jobs.spec.ts` plays one of each kind in the page.

## Not there

The tales, finds, towns, holds, waystones, traders and dungeons of the Aldermark. Its enemies, items and trades are there, as material.

## The map

M in the second world is a window of its own, `client/src/ui/atlas/`; the Aldermark keeps its old one (`ui/map/land/`). Zone and continent lie in the same metres, so one is a closer look at the other (`camera.ts`).

| | where |
|---|---|
| The painted sheets: the zone, four pieces of it twice as fine, where colour may lie, the continent | `atlas/sheets/`, made by `scripts/worldgen/atlas/`. Fetched when somebody opens the map, the fine ones when he looks closely, the continent when he steps back; each under 400 KB |
| Roads, rivers, the front, areas, borders of zones | drawn by `ink.ts`, sharp from near and from afar |
| Places, ways out, quests, dungeons, enemy areas, caves, whoever is on the road | `signs.ts`, out of what the game knows; `from` says from which of three steps on a sign is there |
| Houses, from near | `houses.ts`, from the layouts one walks through |
| Names: each beside its sign, none over another, off the roads; without room it is left out | `labels.ts`, `marks.ts` |
| The words: seas, ways out, a line on each zone | `words.ts` |
| The ground of the small round map, in the same colours | `round.ts` (a worker paints it), `onRound.ts`: houses, and whose ground one stands on, as the colour of the rim |

**Two things that are not the same:** the colour says who holds the ground, the line where the Vhar have dug in (`outside` in `line/whose.ts`). On the first day the three places next to the portal are theirs and lie before their line.

**Only the land is painted ahead.** Whatever people have put on it is read from the data, so a place that is moved is right on the map at once. When the land itself has been made anew a test says so (`client/test/atlas.test.ts`, "show the land as it is"), and the sheet is painted again:

```
WORLD=frontline node --import tsx scripts/worldgen/atlas/ground.ts /tmp/atlas-ground
python3 scripts/worldgen/atlas/zone.py /tmp/atlas-ground
```

`continent.py` paints the continent and needs what the scripts in `scripts/worldgen/continent/` leave in their folder. To look at it: `/ui-preview.html?world=frontline&scene=frontmap` with `&zoom=1`, `&me=1`, `&out=1`, `&over=<name>`, `&ours=1,2,9`; `scene=fronthud&x=440&z=-1640` for the round one.
