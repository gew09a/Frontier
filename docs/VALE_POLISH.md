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
