# Briarvale, until it feels like a finished game

**The owner, 2026-12-23, 16:19:** "Combat feels great on all classes in the teens. … Overall the world still feels very empty. EVERYWHERE needs some kind of mobs. You can easily make the PoI's larger and more expansive to take up more space, like the towns. I found myself running for several minutes just to find someone to test fighting. … Pick one zone to really dial in. Maybe the starting area would be best. Keep running over it until it feels like a polished MMO experience. The gameplay is fun, so we need to make sure the world feels appealing as well. Run with agents until I tell you to stop."

Older words that still hold: a touch grimdark; "too flat/empty/open", verticality, distinct changes of biome, far taller trees; "Think WoW's Elwynn Forest and Loch Modan"; "don't make all of those PoI's into circles"; branches out of the camera's way. Names and designs are our own.

## What is wrong today (a round through it at eye level, quality high, 16:30)
1. **Murk.** Measured on 14 pictures (without the interface): average brightness 0.17 to 0.31, ten of them under 0.26; the brightest tenth begins at 0.26 to 0.35 in the woods and on the moor, 0.44 to 0.48 only at the lake and the quarry; contrast (deviation) 0.07 to 0.12. Dark brown on dark green, by day. Grimdark has to come from what one sees and from colour, not from not seeing it. Larkwell's square, with warm light against cold shade, is the one good example.
2. **Nothing to walk towards.** Trunks close every view after 40 m. No castle on its hill, no mill, no smoke, no light far off.
3. **Places are sets, not places.** Stillmere is two huts and a fire. The quarry is a wall. One is through each of them in five seconds.
4. **Enemies cannot be seen.** Forty metres away they are dark on dark; one meets a name plate, not a wolf.
5. **Nothing happens by itself.** They stand and wait. Nobody hunts, sleeps, digs, quarrels, flees.
6. **Everything is the same between places:** the same fern, the same boulder, the same grass blotch.

## What "polished" means here, so that it can be checked
| | Measure | Goal |
|---|---|---|
| Light | brightness of a picture by day, brightest tenth | 0.30 to 0.45, over 0.50, deviation over 0.13; night and Webwood may be darker, never under 0.18 |
| Views | from every 40 m of road: a landmark or a place in sight at 80 m or more | 90 % |
| Places | size, own outline, approach, middle, edge, something to climb or enter, three details one remembers | every one of the 21; big ones 60 to 110 m across the short side |
| Life | `npx tsx scripts/realm/encounters.ts briarvale 8` and `… road` | first under 4 s, longest gap under 8 s, one within 30 m 85 % of the time |
| Seen | an enemy 40 m away in a picture stands out from what is behind it | always |
| Doing | enemies and people that do something when nobody disturbs them | four out of five |
| Hour one | something new (place, enemy, ability, person, item, event) | every 3 minutes at most |

## Who does what (nobody else touches your files; what you need from another, ask for by message)
| Stream | Worktree | Files | Work |
|---|---|---|---|
| **land** | /tmp/w/land | shared/vale/{layout,terrain,relief,ground,collision}, client render/env/vale/{air,mood,land,foliage,undergrowth,underfoot,dressing,skyline,water}, render/env/kit | Light, views, clearings and thickets, landmarks, all 21 places bigger and built out, ground that changes |
| **life** | /tmp/w/life | shared/vale/wild, shared/data/valeEnemies, server sim/ai (idle), server world/vale/folk, client render/env/vale/life, how enemies stand out (render/characters, name plates) | Who lives where and what they do: herds, hunters and prey, camps with a day of their own, small animals, rare ones, townspeople |
| **play** | /tmp/w/play | shared/data/tales, vale/{people,things}, server world/vale/{tales,talk,trade,training}, client ui | Hour one as a new player goes through it: order, pace, rewards, set pieces, words, windows |
| **wilds** | /tmp/w/wilds | shared/continent/wild, shared/realm (engine, sizes of places in all regions), server world/realm, sim/regions, client env/continent (small animals), scripts/finds/lay | The same for the other sixteen countries: enemies everywhere, roads too; places bigger |

Order: **land** commits the new sizes and outlines of all places first (within 40 minutes, plain blocks are fine), because life and play stand on them. The others begin with what does not depend on it.

## Rules
- Small commits; every one of them typechecks and can be merged. `big` is the common branch: merge it often.
- Look at your own work in the real client, at eye level, on `high`, and judge it as somebody who paid for it. Pictures that only prove that something exists do not count.
- The machine has two cores: `heavy` for tests (two lanes, 25 minutes at most), `heavy flock /tmp/pw.lock` for browsers (one lane, ten minutes at most). Test what you changed, not everything.
- Cost: the client may draw at most a third more than today in the worst place; the server tick stays under 5 ms with 25 players in the vale.
- Combat numbers of the classes stay as they are. Enemies up to 8 keep their strength; more of them may not mean more of them at once: packs of one to three, 14 m or more between packs that would come together.
- Quest ids, person ids and find ids never change; saves hang on them.

## Round three, all twenty-one again (2026-12-24, 05:45)

Every place from the way in, from its middle and looking back, on `high` (63 pictures: /tmp/host-art/v/va.jpg to vf.jpg; six of them again after the last repairs: v6.jpg, and the hives in b8.jpg). Light 0.33 to 0.55 by day, brightest tenth 0.53 to 0.77, nothing under 0.18 by night (round two's pictures; the light has not been touched since).

| Place | Round one | Two | Three | What has been done since, and what a harsh critic would still say |
|---|---|---|---|---|
| Fell's Hives | 3.9 | 6.7 | **8.2** | One comes in between beds of lavender and hives with black ribbons, the terraces straight ahead |
| Sowhollow | 4.0 | 6.7 | **8.0** | The jaw of the old sow over the way in, the hollow behind it; the wheat ends before the gate. The burnt frame stands against a rock without much on it |
| Highfold | 4.0 | 6.6 | **8.0** | Stone shepherds on either hand, the fold with its gate of rams' horns, mud where the flock went. Firs still take half the sky |
| Cobb's Orchard | 4.6 | 6.7 | **8.0** | A real avenue, a ladder in the first tree, snow of petals. The yard behind the house is plain |
| The Tithe Post | 4.7 | 7.3 | **8.1** | Board, hands on banners and three waiting carts before the fence; inside the best queue in the game |
| The Paymaster's Camp | 4.7 | 6.9 | **8.0** | Stumps, a cut slope with revetments and banners; the counter between rails |
| The Smoulder | 5.0 | 7.4 | **8.2** | The first clamp glows beside the way in |
| Candlepit Quarry | 5.1 | 7.1 | **8.0** | Rails lead from the miners' row to the gate. On the ramp the ground is soft if one stands right on it |
| The Webwood | 5.1 | 8.0 | **8.5** | Doors of silk one behind the other |
| The Far Shore | 5.1 | 7.6 | **8.0** | The shore light shows the way; wrecks and boards under the cliff |
| The Lookout | 5.1 | 7.0 | **8.0** | A felled wood with a statue in it, then the drill ground, the war table, the beacon with its wood |
| Redsash Hold | 5.3 | 7.1 | **8.0** | The ground inside the gate is trodden, the mast stands in mud |
| The Barrowfield | 6.0 | 7.7 | **8.5** | Old stones on both sides, mist between them, the angel behind |
| Northwatch Camp | 6.1 | 6.9 | **8.1** | A cobbled yard with fire, kettle and map; banners on the slope below |
| Stillmere | 6.6 | 7.9 | **8.4** | |
| Goldmeadow Farms | 6.7 | 6.7 | **8.0** | A loaded harvest wagon and a hay roof give the big yard a size; earth between, not a plate |
| Thornkeep | 7.0 | 7.0 | **8.2** | Broken stair, statues, braziers at the first bend; the inner yard is much cobble |
| The Old North Road | 7.3 | 7.3 | **8.2** | Ash, a bridge, those who have come back to camp in what was theirs |
| The Dawnhold Road | 7.3 | 7.3 | **8.3** | Poplars and a wall on the drop side, the gate at the end of the avenue |
| The Southwood | 7.4 | 7.4 | **8.0** | Fern only where it is damp, bluebells and garlic, dead leaves elsewhere |
| Larkwell | 8.1 | 8.1 | **8.3** | Those who fled have put up their tents before the north gate, beside their first graves |

**What keeps the zone from a 9:** faces of rock are one kind of rock everywhere; the same three trees make the wood from Larkwell to the lake; nothing on the ground changes while one looks (tracks, puddles, leaves that blow).

## Round two, the same views again (2026-12-24, 03:35)

Rebuilt from the ground: all fifteen places that had less than 7. Pictures on `high`: /tmp/host-art/v/d2a.jpg to d5a.jpg (noon), d4b.jpg and d4c.jpg (dusk). Six stand as they were in round one.

| Place | Before | First sight | Reason to stop | Near / middle / far | Edges | Ground | Silhouettes | Repetition | Now | What is there, and what is still missing |
|---|---|---|---|---|---|---|---|---|---|---|
| Fell's Hives | 3.9 | 7 | 7 | 7 | 6 | 7 | 7 | 6 | **6.7** | Three terraces with people living in the walls, the mother hive, lavender, everything in mourning. The house beside it is dark and turns its shoulder |
| Sowhollow | 4.0 | 7 | 7 | 7 | 7 | 6 | 7 | 6 | **6.7** | One looks down into it over the brambles, and then stands in it: wallows, the fallen oak, the farm on its shelf. The best wheat beside it steals the first look |
| Highfold | 4.0 | 6 | 7 | 6 | 6 | 7 | 7 | 7 | **6.6** | Fold walls and hung flock are readable, shepherds of stone on the brow. Still the weakest: a cairn stands exactly before the cottage, and the brow is lost among firs |
| Cobb's Orchard | 4.6 | 7 | 7 | 7 | 6 | 6 | 7 | 7 | **6.7** | An avenue in flower, ladders, the table for six. Behind the first row the big trees begin too soon |
| The Tithe Post | 4.7 | 6 | 8 | 8 | 7 | 7 | 8 | 7 | **7.3** | Rails, desk, a scale that weighs carts, heaps by kind. From below one sees only the fence |
| The Paymaster's Camp | 4.7 | 6 | 8 | 7 | 7 | 6 | 7 | 7 | **6.9** | A counter with a lamp on either side, a way between rails, a street of tents, barred wagons with fresh straw. The slope before it is still only a slope |
| The Smoulder | 5.0 | 7 | 8 | 8 | 7 | 7 | 8 | 7 | **7.4** | Walls of split wood, clamps with their glow, smoke that keeps low between the trunks |
| Candlepit Quarry | 5.1 | 6 | 8 | 8 | 7 | 7 | 8 | 6 | **7.1** | Cut steps all round, a gate with forty hooks and eleven lamps, logs that hold the ramp. From the miners' row one sees too little of it |
| The Webwood | 5.1 | 7 | 9 | 8 | 8 | 7 | 9 | 8 | **8.0** | Dark floor, doors of silk, the red thread and the one who held its end |
| The Far Shore | 5.1 | 7 | 8 | 8 | 8 | 7 | 8 | 7 | **7.6** | Bays with what the lake gave back, the ferry's rope that goes down into the water, a house made of a boat |
| The Lookout | 5.1 | 6 | 8 | 8 | 6 | 6 | 8 | 7 | **7.0** | One stands over the lake on boards. The way there is bare ground with ferns |
| Redsash Hold | 5.3 | 7 | 8 | 7 | 7 | 6 | 8 | 7 | **7.1** | The mast with the sashes of the dead in the axis of the gate, a hall of other people's doors |
| The Barrowfield | 6.0 | 8 | 8 | 8 | 7 | 7 | 9 | 7 | **7.7** | Old stones on both sides, and one goes in under the third |
| Northwatch Camp | 6.1 | 7 | 8 | 7 | 6 | 5 | 8 | 7 | **6.9** | Map on a cartwheel, shields in black, a kettle. The yard is still sand |
| Stillmere | 6.6 | 8 | 8 | 9 | 8 | 7 | 8 | 7 | **7.9** | In between the halves of a boat; water one sees the bottom through, foam a hand wide; boards from dock to dock |

**The whole zone:** (1) banks, slopes and cliffs are painted from the side the triangle really faces, so nothing is drawn out into hair any more; (2) every rebuilt camp has something in its middle that one walks up to; (3) what lies about lies in drifts of one kind, twenty paces across, with bare stretches between, there are a third as many stacked rocks, and two of a kind side by side no longer look the same; (4) the Webwood's floor is needles and dead leaves; (5) black ground where coal was made, trodden ground before every counter.

**Next:** the way in for those whose first sight is a 6 (Highfold, the Tithe Post, the Paymaster's Camp, Candlepit, the Lookout), the yard of Northwatch, the big yard of Goldmeadow, the first bend to Thornkeep, ash on the Old North Road. Done since: the Lark, a brook from the rock above the burnt village past the town to Stillmere, with a bridge of stone and two of planks (pictures b1b.jpg, b2.jpg, b3.jpg).

## Round one of the harsh look (2026-12-24, 02:00)

Every place on `high` at eye level, at noon and in the evening, from the way a player comes: first sight, middle, view back (126 pictures, /tmp/host-art/v/c1a.jpg, c1b.jpg, c2a.jpg, c2b.jpg, c3a.jpg, c4a.jpg). Grades from 1 to 10 against a good MMO starting zone; 7 is what one would expect of a game one has paid for.

| Place | First sight | Reason to stop | Near / middle / far | Edges | Ground | Silhouettes | Repetition | Mean | What is wrong |
|---|---|---|---|---|---|---|---|---|---|
| Fell's Hives | 3 | 3 | 4 | 4 | 5 | 3 | 5 | **3.9** | One arrives and asks where the hives are: a cart and a signpost |
| Sowhollow | 3 | 4 | 4 | 4 | 5 | 4 | 4 | **4.0** | Not a hollow. A dark wood with stooks in front of it; the farm is lost behind trunks |
| Highfold | 3 | 4 | 4 | 4 | 5 | 3 | 5 | **4.0** | Knee-high walls in the heather, no line against the sky, the folds are not readable |
| Cobb's Orchard | 4 | 5 | 5 | 4 | 5 | 4 | 5 | **4.6** | No orchard to be seen: single blossom trees between big forest trees |
| The Tithe Post | 5 | 5 | 5 | 4 | 4 | 5 | 5 | **4.7** | An empty lawn with a fence round it; nothing in it is about tithes |
| The Paymaster's Camp | 5 | 5 | 5 | 4 | 4 | 5 | 5 | **4.7** | Everything stands at the rim, the middle is a lawn |
| The Smoulder | 5 | 6 | 5 | 5 | 5 | 4 | 5 | **5.0** | Smoke that keeps low is not there; black kilns against black trunks |
| Candlepit Quarry | 6 | 6 | 6 | 4 | 4 | 5 | 5 | **5.1** | Slopes like dough, single giant potatoes of rock, nothing cut or stepped at the way in |
| The Webwood | 6 | 5 | 6 | 5 | 3 | 6 | 5 | **5.1** | The floor reads as snow; webs hardly to be seen against it |
| The Far Shore | 6 | 5 | 6 | 3 | 4 | 6 | 6 | **5.1** | Squeezed between a smeared rock and the water |
| The Lookout | 6 | 5 | 6 | 4 | 4 | 6 | 5 | **5.1** | No outlook from the lookout: trees all round |
| Redsash Hold | 6 | 5 | 5 | 5 | 5 | 6 | 5 | **5.3** | Four tents on a lawn; behind the gate at first nothing |
| The Barrowfield | 5 | 7 | 6 | 5 | 5 | 8 | 6 | **6.0** | First sight is a hut and two trees |
| Northwatch Camp | 7 | 6 | 7 | 5 | 4 | 8 | 6 | **6.1** | A yard of sand with a fire in it |
| Stillmere | 7 | 7 | 8 | 5 | 6 | 7 | 6 | **6.6** | The cliff behind the lake is one smooth curtain; hard white foam sheet at the shore |
| Goldmeadow Farms | 8 | 7 | 7 | 6 | 6 | 7 | 6 | **6.7** | The big yard is one bare ochre plate |
| Thornkeep | 6 | 8 | 7 | 7 | 5 | 9 | 7 | **7.0** | The first bend hides the castle behind a hill |
| The Old North Road | 8 | 8 | 8 | 6 | 5 | 9 | 7 | **7.3** | Lawn between the ruins, no ash on the ground |
| The Dawnhold Road | 8 | 7 | 8 | 6 | 6 | 9 | 7 | **7.3** | Pass and gate are good; the verge is thin |
| The Southwood | 7 | 9 | 8 | 7 | 6 | 9 | 6 | **7.4** | The same fern everywhere |
| Larkwell | 8 | 9 | 8 | 7 | 8 | 9 | 8 | **8.1** | Meadow before the north gate: two carts on a lawn |

**In the whole zone:** (1) steep ground is dough: the ground picture is stretched down every slope of more than forty degrees, and nothing breaks the line of a cliff; (2) camps are lawns with things round the rim; (3) the same knee-high stone and the same fern lie on every ground at the same distance from each other; (4) the floor of the Webwood is white; (5) what people leave behind lies on grass, not on ground that has been used.

**Order:** Fell's Hives, Sowhollow, Highfold, Cobb's Orchard, the Tithe Post; with them (1) and (4). Then the Paymaster's Camp, the Smoulder, Candlepit, the Webwood, the Far Shore. Then the Lookout, Redsash, the Barrowfield, Northwatch, Stillmere.

# Hollowdown, looked at in the same way

## Round one (2026-12-24, 05:00): fourteen places, 26 pictures

The land is beautiful and every place is the same place. From the way in nothing says where one is: the same oaks and white thorns, the same lawn, and what a place is named after is as high as a knee or lies behind a hill. Grades as above, "now" after round two (wA.jpg by day, c8.jpg with four of them at dusk and by night: 0.38 to 0.52 by day, 0.23 to 0.26 by night; 1.00 to 1.22 million triangles and 213 to 296 calls, as before the work).

| Place | Before | What was wrong | Now | What stands there |
|---|---|---|---|---|
| The Long Hedges | 5.5 | Hedges a metre high, like worms on a field | **8.5** | A maze of clipped walls over four metres, an arch with a box for the penny, beasts of box along the way |
| The Sheepwalks | 5.0 | A lawn with a few low walls | **7.6** | Open downs with single thorns, an arch of horns into the fold, straw ewes on poles, the hay roof one sees from everywhere |
| The White Ewe | 5.0 | Nobody saw her (wilds has moved her) | **7.8** | An alley of straw ewes up to the altar, the ewe on the hill behind |
| The Nine Aunts | 5.0 | Nine thin menhirs far off | **8.0** | Nine aunts of six to seven metres in shawls of lichen, three with a hat; an avenue and a gate of horns |
| Wether Tor | 5.5 | Five loose boulders | **8.6** | Rock on rock to twenty metres, storm pines, a table for people of that size |
| The Millrace | 6.5 | Mills, but no race | **8.2** | A wheel for every mill in the ditch between the walls, poplars |
| The Osiers | 5.5 | Net racks and huts | **7.7** | Rods in shocks, baskets of every size, willows; a stack as high as a house |
| Gallows Rise | 6.0 | A scaffold behind graves | **8.6** | Wheels on posts on either hand, the gallows for nine against a grey sky, benches |
| The Barge Graves | 6.0 | Rowing boats, enlarged | **8.2** | Barges of thirteen metres: whole, broken, rolled over; treadwheel cranes; mist |
| Pennyfield | 6.0 | Rows of graves | **8.2** | An avenue on cobbles to an open hand of stone, full of pennies |
| The Old Bed | 5.5 | Battlements beside a ditch | **8.3** | A quay with rings, fenders and weed; ships lie on the grass between |
| Abbey Water | 7.0 | Good, and dark | **8.7** | Tall beeches, beams of light through the rose, flagstones in the nave |
| The Home Farms | 6.5 | Farmhouses like all others | **8.0** | Hay roofs, the last wagon with its wreath, a trodden yard |
| The Prize Field | 5.5 | A fence in a ring | **8.0** | Two stands under striped cloth, rosettes as large as cartwheels |

**How:** `shared/realm/wonders.ts` (what stands there, what the plan's pieces turn into, what is underfoot), `shared/realm/woods.ts` (what the wood is made of), `kit/downs.ts` (21 models), `continent/moods.ts` (`PLACE_MOODS`: the light). All of it is worked out when the land is there, on both sides alike; nothing is baked. A test (`server/test/wonders.test.ts`) walks from every gate to the middle and looks that nobody stands in anything.

## Round two (2026-12-24, 22:00): what somebody sees who comes there on foot

Round one looked at what stands in the middle of a place, from a good spot. This one asks the traveller, so its grades are lower and no step back. The same scale and the same harshness, on `high`: ninety metres before a place on its own track, forty metres before, and before the repairs also in the middle (`scripts/realm/places.sh hollowdown …`). Nine of the fourteen were seen before the repairs, five only after them. Seen from the preview page; since then two kilometres of it walked in the real client on `low`: out of Wethercross to the Millrace, and from Pennyfield over the Sheepwalks to High Fold.

What was wrong was the same nearly everywhere, and so are the repairs, which hold for all sixteen countries: **one could not see how to get there** (now a track leads from the next road to every place, and from place to place, with something beside it every forty paces or so), **the camps stood in the way in** (they move aside), **the same wall and the same burnt farm stood in every second place** (each country one comes to first has grounds of its own, and the most frequent one stands in 43 of a hundred places, where it was 79), and **stones, weeds and trees grew where people walk**.

| Place | Before | First sight | Reason to stop | Near / middle / far | Edges | Ground | Silhouettes | Repetition | Now | What is there, and what is still missing |
|---|---|---|---|---|---|---|---|---|---|---|
| Pennyfield | 4.9 | 8 | 7 | 8 | 7 | 7 | 8 | 7 | **7.4** | The track climbs to it between two walls, under poplars, along the iron fence; the arch opens on a paved avenue. Before: a grass hill, and no gate to be seen |
| The Osiers | 5.0 | 7 | 8 | 8 | 7 | 7 | 7 | 7 | **7.3** | Through old willows to a yard at work: pits, tables under a roof, baskets by size along the way in, withies in their stands. On the right it still runs out into meadow a little early |
| The Sheepwalks | 6.4 | 7 | 7 | 8 | 7 | 7 | 8 | 7 | **7.3** | Straw ewes on their poles beside a sunken lane, the shearing, the dew pond. The walls are fewer, and one knows them now |
| The Nine Aunts | 6.7 | 8 | 8 | 8 | 7 | 7 | 9 | 7 | **7.7** | A wall leads up to the arch of horns, standing stones on the other side, and the valley behind them |
| The Long Hedges | 6.9 | 7 | 8 | 7 | 7 | 7 | 8 | 7 | **7.3** | Hawthorn in flower over the way, the high hedge at its end. Not seen again from inside |
| The White Ewe | 6.9 | 6 | 8 | 8 | 6 | 7 | 8 | 7 | **7.1** | One comes over the brow and has it at one's feet, stones, avenue and all. The last hundred metres before that are only grass |
| The Barge Graves | 6.9 | 7 | 8 | 8 | 7 | 6 | 9 | 7 | **7.4** | A hull stands beside the way in, cranes and sails behind it. From the side one looks at the back of a barricade |
| The Millrace | 7.0 | 9 | 8 | 9 | 8 | 7 | 9 | 7 | **8.1** | Three mills, wheels, walls, water behind: the best first sight of the country |
| Wether Tor | 7.4 | 8 | 9 | 8 | 7 | 6 | 9 | 8 | **7.9** | The tor stands over the track from far off, dark pines before it. One small track runs up to its back and ends there |
| Gallows Rise | not seen | 6 | 9 | 8 | 7 | 7 | 9 | 7 | **7.6** | The avenue of lamps with the gallows at its end is as good as anything in Briarvale. From below one only sees that a way goes up |
| The Old Bed | not seen | 7 | 8 | 8 | 7 | 7 | 9 | 7 | **7.6** | A harbour in a meadow: walls, cranes, ships and no river |
| Abbey Water | not seen | 8 | 8 | 9 | 9 | 8 | 9 | 8 | **8.4** | Light through the leaves on broken arches. The best place of the fourteen |
| The Home Farms | not seen | 7 | 7 | 8 | 7 | 6 | 8 | 6 | **7.0** | Rich, red and yellow. Many barns look alike, and a heap of stones stands in the way in |
| The Prize Field | not seen | 7 | 8 | 8 | 7 | 7 | 8 | 7 | **7.4** | Stalls in stripes, rosettes, green beasts, and hills behind. The wood before it hides it a little long |

The nine that were seen twice went from 6.5 to 7.5 on average; all fourteen stand at 7.5, the lowest is the Home Farms with 7.0. The goal of 8 is reached by two of them. What would bring the others there is no rule any more but work on each: the climb to Gallows Rise, the brow before the White Ewe, the barns of the Home Farms.

# The Sallowfen, the same treatment (2026-12-24, 07:10)

wilds laid the hearts, the decisions and the people; the large things, the woods, the light and the floors come on top in the same way as in Hollowdown (`wonders/fens.ts`, `kit/fens.ts` with 18 models). Sixteen of eighteen places seen from the way in (/tmp/host-art/v/fA.jpg, fB.jpg: 0.30 to 0.54, 0.88 to 1.1 million triangles); not seen: Hurry Bend, and the Bar, which is known for having nothing.

| Place | One knows it by | Grade |
|---|---|---|
| The Drift | The bows of two ships on either side of the way in, planted upright | 7.8 |
| Longreed | Two rings of reed higher than a rider, and in the middle the bull, who is a bird | 8.0 |
| Lantern Island | A mast with seven yards of lanterns, and moths. From the way in two cypresses stand before it | 7.4 |
| The Cuttings | Black steps, and somebody in the second one | 7.6 |
| The Reeve's Folly | A lighthouse of twenty-four metres that shines inland | 8.4 |
| The Bellwater | A bell as high as two men with its lip in the water | 7.9 |
| The Give | A coach that was on its way to a wedding, up to its windows in mud | 7.6 |
| The Posts | Faces: fifty-eight, and none twice in a row | 8.6 |
| The Standing Wood | White trunks leaning together: a nave, and nobody built it | 8.8 |
| The Drowned Oak | Its roots, fourteen metres across | 8.0 |
| Stringtown | Eight houses of string with doors one has to open | 8.0 |
| Old Reedwick | Only the upper floors, with light in them and boats at the windows | 8.5 |
| The Keeping | Shelves in rows, and a label on everything | 8.0 |
| The Millpool | The mill, cranes, two sluices behind it | 8.0 |
| The Stopped Mouths | Seven gates seven metres high in one line | 7.9 |
| The Swallow | What went round has stopped, and stayed up | 7.6 |


# The Elderwood, the first six (2026-12-25, 13:55)

The verdict before: a very fine wood, in which nobody can tell one place from the next. So each of the nineteen gets what the places of Hollowdown have: a middle one comes to, one large thing nobody else has, and something to do there. Six stand, those one meets from 14 to 16; thirteen are laid and written and not switched on (`regions/elderwood/places.ts`, a line `heart:` each).

"Before" was seen from the track in the middle of the place, "now" from two spots, before the middle and beside it, on `high`, from the preview page. Not seen: the ninety metres before each on its track, and any of it in the real client. Graded by who built it.

| Place | Before | First sight | Reason to stop | Near / middle / far | Edges | Ground | Silhouettes | Repetition | Now | What is there, and what is still missing |
|---|---|---|---|---|---|---|---|---|---|---|
| The Windfalls | not seen | 8 | 8 | 8 | 8 | 7 | 9 | 8 | **8.0** | Three root plates higher than two men, in a row, and people who live off the wood behind them. The three are the same plate, turned |
| The Burning Ground | 5.9 | 7 | 7 | 8 | 8 | 6 | 7 | 8 | **7.3** | The clamp under its turf, the kiln men's hut, jars, a cart. The black rounds drowned in the grass; they are thicker since and have not been looked at again |
| The Ringed Acre | 5.9 | 8 | 8 | 8 | 8 | 7 | 8 | 8 | **7.9** | Twelve great trees with a pale belt each, where the bark is gone, and a block of the Host's on its sled. From the track one sees four of the belts at first |
| The Deep Fern | 5.9 | 8 | 7 | 7 | 8 | 7 | 8 | 8 | **7.6** | Fern higher than a rider, and a room in it. Somebody who goes in has leaves before his eyes, which go when they are too near. The room itself was not seen from inside |
| The Moss Gate | 6.3 | 9 | 8 | 8 | 8 | 7 | 9 | 8 | **8.1** | A gate of three stones over the way, a tree on top, its roots down both sides, columns and lamps before it, and no wall. The paving under it could go on further |
| The Leaffall | 6.7 | 9 | 8 | 9 | 8 | 8 | 8 | 8 | **8.3** | Six golden trees over the track and what has come down from them in drifts, lamps between: the best of the six. The edge of a drift is a little too clean |

Five went from 6.1 to 7.8 on average. **Cost:** 0.86 to 1.10 million triangles in these views and 200 to 264 draw calls. What the same places cost before was not written down, so nobody can say what the six add.

**What changed for everything else with it:** a heart is not laid where its large thing would stand in water; a gate and a stone stay upright on a slope, trees and wide flat things go along with the ground (`sense/lean.ts`, `env/lie.ts`).

**How:** `shared/realm/hearts/wood.ts` (the middles), `wonders/woods.ts` (the large things), `kit/woods.ts` (19 models), `finds/lore/elderwood.ts` (what there is to do).

# The Elderwood, all nineteen middles in the real client (2026-12-27, 13:05)

From a man's height, by day, `medium`, two spots each: where the scripted player comes from (or 40 m before it), and 20 m beside it. On the land of today; the new one is coming, and then all of them once more. One grade for each, by who built them, strict: 8 is a place one would stop at.

| Place | Grade | What one sees |
|---|---|---|
| The Windfalls | **8.7** | Three root plates against the light, a road between them, people's things in the lee. The best first sight in the south |
| The Ringed Acre | **8.6** | Great trunks with a belt cut out of each. One understands it at once, and does not like it |
| The Leaffall | **8.6** | Gold on the ground and gold overhead, and a rake |
| The Silk Water | **8.5** | Linen in bales, tied with red; cocoons between, a net on the ground. Clean, and wrong |
| The Rent Table | **8.2** | Chairs of stone for somebody larger, a swept floor |
| Moss Gate | **8.1** | A gate and columns over the way, and no wall |
| The Weeping Rows | **8.1** | Stumps in lines, a watchtower, casks |
| The Heart's Ground | **8.1** | Red cloth, torches, casks round roots as thick as a house |
| The Deep Fern | **8.0** | Fern higher than a rider; from outside one sees that there is a room in it |
| The Listening Stones | **8.0** | They have ears, and stand as if one had interrupted them |
| The Spill | **8.0** | Casks up the bank, a crane, a boat |
| The Moth Lofts | **8.0** | Grey cloth in every tree, and a ladder |
| The Speaking Stones (`sea_stones`) | 7.6 | Good stones, on a height. A fallen trunk lies across the view from one side |
| The Swallowed Tower | 7.4 | Walls and the tower behind them; nothing says that the tree has swallowed it |
| The Named Wood | 7.3 | A handsome wood. The names on the trunks cannot be seen from twenty metres |
| The Burning Ground | 7.2 | One clamp smokes; the rest lies thin over a wide slope |
| The Stumps | 7.2 | Emptied oaks on a hilltop. The great stump itself is not the first thing one sees |
| The Dim Edge | 5.5 | A bare slope. The row of lamps lies behind it and is not seen from where one comes; it was moved out of a founding place this morning and has got worse for it |
| Ivy Court | not graded | Both pictures were taken while the land was still loading |

Twelve of eighteen at 8 or better. **Weakest first after the new land:** the Dim Edge, the Stumps, the Burning Ground, the Named Wood, the Swallowed Tower, the Speaking Stones; and Ivy Court has to be looked at.

## The owner's list, 24 December 2026, morning
1. Jump over fences, rocks and the like. **Done** (tops.ts, movement.ts).
2. **Done.** Levels: the zone runs quickly from 1 to 10, most quests for the higher levels; nobody of level 4 is sent after level 1.
3. **Done.** "Once Round" is the tradition at the start that leads from hub to hub.
4. Roads relatively safe. **Done**, in Briarvale and on the continent (`shared/realm/quiet.ts`).
5. **Done**, in Briarvale (`shared/src/sense/`) and on the continent (`shared/realm/sense.ts`). Common sense: nothing in roads, most houses shut, a shop sign only where there is a shop, nothing through anything, docks in the water, rivers into their lake.
6. The look: palette, mood and feel stay. Grain, hard edges and empty ground go; things mesh together. Several directions to choose from. **Chosen at 9:02 and done in Briarvale:** Windswept's plants, Bold's colours, Weathered's buildings.
7. **Done on the continent**; Larkwell, Goldmeadow and Stillmere follow. Towns: made by rules that let a town grow (`docs/TOWNS.md`). Not suburbia (his word, 9:23) but how a village and a market town of the Middle Ages worked.
