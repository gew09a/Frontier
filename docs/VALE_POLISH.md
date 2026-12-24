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
