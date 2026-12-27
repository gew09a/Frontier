# Parties, private copies and dungeons

Status and design notes of the `party` stream. The last part explains how to build another dungeon.

## Decisions
- **A zone has a key.** `Zone.key` is the `ZoneId`, or `id#n` for a private copy. `World.zones` is keyed by it, `PlayerEntity.zoneKey` says where somebody is. Clients only hear the `ZoneId`.
- **Copies are made on entering** and belong to a party, or to one player. A solo copy becomes the party's when its owner joins one. Kept while anybody is inside and 10 minutes after, at most 40 at once, reset by the leader while nobody is inside.
- **Saving**: whoever is inside a copy is stored as standing before the entrance (`PlayerEntity.outside`). Where they stood inside is only remembered by the copy itself. So nothing new is stored and there is no migration 011.
- **Parties live in memory**, by character id, so a dropped line does not end one. A restart does.
- **Interiors are made of convex pieces of floor.** The walls are the outline of all pieces together, so a room cannot leak. One height per place: rooms lie on several levels, but never one exactly above another. Ledges are real, one can jump down.
- **Everything that moves in a dungeon** (doors, water) is a small state both sides rebuild the same colliders from, as towns in the frontier do.
- **Numbers of dungeon enemies are for one player.** `SCALING` in `shared/src/dungeons/scaling.ts` makes them right for two to five, one line per thing and one number per size: health, strength, how long they rest between abilities, what a mistake costs, what they do between abilities, casts one has to interrupt. How dangerous all of it should be: docs/danger.md.
- **For how many a fight is measured** (`server/src/world/instances/share.ts`): for everybody alive inside who is within 60 metres when it begins. After that it never gets easier, whoever leaves, dies or drops out. Whoever turns up later makes it harder from that moment on. What nobody has touched yet goes by how many are inside.
- **What there is to find goes by how many have earned it** (`SPOILS_BY_SIZE` in `shared/src/dungeons/spoils.ts`, one table for all dungeons): everybody who did at least a tenth of an even share of the work, in damage or healing, dead or alive; never more than the fight was measured for in its first ten seconds. Whoever did less finds what one alone finds, whoever only stood by finds no gear. A chest belongs to the fight it `needs` or `waits` for, and opens for nobody else. Coins and goods of a boss or chest are the same for every size, and so are experience and quests. `dungeonSpoils.test.ts` fails when a smaller party is ever better off than a larger one.
- **A door in the country** stands at the dungeon's site (`shared/src/dungeons/doors.ts`): the same walls on both sides (`fronts.ts`), a front to look at (client `render/env/kit/fronts/`, of the same stuff as houses, with a plainer version from 95 metres on), and an npc that leads inside. People come out seven metres before it. A dungeon that is not in `list.ts` has no door, even if its front is drawn already; one without a front of its own gets a plain doorway of cut stones.
- **One list** (`shared/src/dungeons/list.ts`): one line and a dungeon is in the game: its zone, its door, its enemies, abilities and effects, the way in for developers, the coach's shortcut, and every quest that waits for it (`inside: '<id>'`). A quest that leads inside means the dungeon's own people, whoever has the same name outside.
- **For how many it is meant** (`party: [min, max]` in the definition) is advice: read at the door with the levels, on the map, and by whoever has come with fewer under the round map. Nobody is kept out, and strength goes by who is inside as ever.
- **Whoever has fallen is out of the fight** once he is back at the checkpoint: what he has left bleeding or burning goes out with him, and nobody has him on his list. Behind the doors a boss has shut only those count whom he can walk to (`DungeonLife.within`). Before that a boss who was in the middle of a long spell when the last of them fell, and on whom something still ticked, ran after him against a shut door for ever.
- **Dev**: `/dungeon` (the one for one's level), `/dungeon mill` (an id or a part of one), `/room <id>` (with `clear`: and everything before it done), `/reset`; and Carter Bram in Larkwell goes to the one for one's level on servers that take dev commands.

## Where things are
| | |
|---|---|
| `shared/src/dungeons/` | a dungeon as data (`types.ts`), its ground (`ground.ts`), ways (`nav.ts`), moving hazards, scaling, checks |
| `shared/src/dungeons/abbey/` | the first one: `layout` rooms and doors, `dress` furniture, `people` enemies and what they can do, `script` fights, packs, rules, loot |
| `server/src/world/party/` | parties, shared credit |
| `server/src/world/instances/` | copies, and one file per thing that happens in a dungeon (see the top of `life.ts`) |
| `client/src/game/party/` | what the client knows of a party; doors for prediction |
| `client/src/render/env/dungeon/` | draws any dungeon from its data |
| `client/src/render/vfx/hazards.ts` | waves, tolls, pages, barrels, jets |
| `client/src/audio/hall.ts` | rooms, doors, water and fights by ear |
| `client/src/ui/map/hall*.ts`, `ui/parts/{halls,partyFrames,partyMenu}.ts` | plan, tracker, frames |
| `tests/bots/dungeon.ts` | plays it: `npx tsx tests/bots/dungeon.ts bosses 3 14 ordinary`, or `solo`, `all`, `warrior,mage 2 14 --optional --ordinary` |

## What a script can ask for, besides warnings, water, adds and things that roll

Four ideas of the second developer, and what became of them. All are data, the server decides them, and `server/test/dungeonActs.test.ts` tries each.

| | how one writes it | judged |
|---|---|---|
| **Floors that turn** | `turns` in the definition (a ring from `from` to `to`, `mps` at its edge, at most 3.2), act `{ t: 'turn', floor, speed: 1, 0 or -1, seconds }` | Worth it, and the best of the four: it does nothing by itself and makes everything else on the floor new. The ring is part of the movement step on both sides (`CollisionWorld.turns`), so nobody is pulled back by it. Whoever is in the air is not carried. It rests when the fight is over. No walls or furniture on the ring: they do not turn. |
| **Two who must fall together** | `twin` in the boss: the other one, `withinMs` per number of players, `share` of health with which the first gets up again | Worth it. The first one down is on his knees and cannot be hurt. Phases go by what both have left together, spoils and experience are paid once, when both are down. Give somebody alone twice the time. |
| **Being carried off** | `carries` in the boss: an ability that is drawn on the ground leaves an `aura`, then he casts `abil` and walks with whom he has to the nearest of `to` | Worth it, as somebody else's danger: a party buys him free with `free` of the boss's health, somebody alone breaks the cast (he may use what needs no standing still). It has to be a cast one can break, of 2.5 seconds or more, and the way has to be straight and free of furniture. |
| **Weighed by where one stands** | `pans`, act `{ t: 'weigh', pans, abil, lands, even }`, act `{ t: 'load', pan, n }` for sacks | Worth it with one change. "The lighter one goes" asks nothing of anybody: all stand on one and it is always the empty one. So the FULLER one is found heavy and has to be left, and if all weigh the same nobody has to go, and `even` follows (a boss who has nothing to say for a moment). A sack is a lever with `again: true` and a rule `use:sack` that loads a pan: with it one alone can make it even. |
| **Floors that go up and down** | `lifts` in the definition (a convex piece of floor written at the level it starts from, `levels` by name, `gates`: which stand open at which level), acts `{ t: 'lift', lift, to, seconds }` and `{ t: 'call', lift, here, there, boards, seconds }` for a cord at either end; the rule hears `lift:<id>:<level>` when it is there | Worth it twice: as a way (Griffon Shaft goes up thirteen metres in its cage) and in a fight, a man's height over the water. Its gate decides who is on it: whoever is not in when it leaves is out. Not faster than 3 m/s, and both floors have to be next to it in the plan, one on each side: nothing lies over anything else. Whoever logs out in it comes back to where it is by then |
| **Updraughts** | `vents` in the definition: a circle, how `high` one hangs in it, how fast it takes one `up` | Worth it, and it costs nothing: part of the building, always on, so people find out what it does before they need it. Steering out of it one comes down beside it, also onto a ledge that is a little lower: a chest up there is the best teacher. Whoever hangs in one cannot cast. Together with a hazard that is `jump` and deeper than a jump is long (8 m at 9 m/s) it is the only way over |
| **Stand still** | act `{ t: 'still', abil }`: he casts, and whoever still moves in the last half second gets the effects | Worth it as long as something else is going on that one would like to walk out of. The name of the ability has to say it, because nothing is drawn on the ground |
| **Good air that wanders** | a hazard with the shape `{ k: 'outside', r }` that goes from mark to mark: everybody of the fight who is further away than `r` is hit every 0.9 s for as long as he is | Worth it: a safe place one has to walk with. `hurt` is per breath, so 0.15 to 0.2. A pool with the look `gas` that rises meanwhile shows where the bad air is |
| **A lever that needs a rest** | `rest` in a fixture, with `again`. What is used in the middle of a fight is a part of it: `aura`, `go` and `say` mean its boss | For things that help: a cloth over the Canary, twice a minute at most |

## Another dungeon, step by step
1. **Name it.** One line in `shared/src/dungeons/list.ts`, with the piece its folder exports: `export const MILL = { def, enemies, abilities, auras } satisfies DungeonPiece`. The key is the id: of the zone, of the site on the continent where its door stands, and what quests say. Things with a name have a file and a line of their own (`items/uniques.ts`), and so do sounds, icons and effects in the client (`audio/table.ts`, `ui/icons/index.ts`, `render/vfx/data/index.ts`).
2. **Draw the plan** on squared paper first. Metres, x east, z south, y up. Rooms may lie on any level, but never one exactly above another. Then write it down in a `layout.ts`:
   - `ROOMS`: id, name, storey (which sheet of the map), `top` (height of the ceiling above zero), roof (`vault`, `barrel`, `timber`, `broken`, `open`), style (see `env/dungeon/styles.ts`), sound (see `audio/hall.ts`).
   - `FLOORS`: convex pieces, in order: a later piece lies over an earlier one. `slope` for stairs (keep them under 1.1 up per metre), `steps` for a dais or a sunken court. Two pieces that touch are one space; where nothing touches there is a wall. Leave at least 0.9 m between rooms that have nothing to do with each other: walls are that thick.
   - `GATES`: doors in short passages. Everything that is not `open` from the start needs a rule that opens it.
   - `POOLS`: levels by name. `CHECKPOINTS`: the first is where one comes in. `MARKS`: names for places that scripts need.
3. **Run the checks** (`packages/shared/test/dungeons.test.ts` runs them for every dungeon in the list): every room can be reached, every door opens in some order that ends with the last boss, nothing stands in a wall, packs have room.
4. **Furnish it.** `PROPS`: kind, place, turn. Pillars, shelves and tombs are cover and block sight from 1.6 m on. What there is stands in `fixtures.ts`; its shape in `env/dungeon/pieces/`. A new kind needs one line in each; a test says so when one is missing. Light comes from the furniture: candles, torches, windows, `ray` where the roof is gone, and whatever says so itself (`light` in the piece; `wall: true` for what hangs on one and is not to be seen from behind it). Vault bays follow the pillars.
5. **Fill it.** Enemies with numbers for ONE player, a level or so of trash below its boss. Teach every mechanic with somebody ordinary before a boss asks for it. `PACKS`: about four to seven enemies' worth of time between two rests, `path` for patrols, `from: 3` for those who only come to groups, `linked` for rooms that wake up together.
6. **Write the fights** in `script.ts`. A boss is phases (`below`: share of health) with acts on entering and patterns that come again. Acts are listed in `types.ts` (`Act`): doors, water, floods, adds, warnings at marks or under people, moving hazards and `quell`, which stops those that began at a mark (four taps in a wall, and a wheel beside each that shuts it), auras, walking somewhere, `oneOf` for patterns nobody should learn by heart. `PerPlayers` numbers read `[one, three, five]`, or one for each of the five. `pace` lets one boss rest longer or shorter against a party than the others do. Say once what is going to happen (`say`), then draw it on the ground.
7. **Rules**: what follows from what. `on: 'boss:x:down'`, `'use:lever'`, `'pack:x:down'`, `'pool:x:low'`, `'enter:room'`, several joined by `+`.
8. **Loot** (`LOOT` in `script.ts`): every boss and box says what `kind` it is (`boss`, `last`, `chest`, `hoard`), which things with a name are found there and nowhere else, a level, coins and goods. The ordinary dead of a dungeon have `loot: 'dungeon_trash'`, and what they leave stands in the dungeon's own `LOOT` under that same name, as `pack`. How much of it somebody finds, and how good, is not written there: it goes by the number of people, `SPOILS_BY_SIZE`. Things better than rare in the list are for three and more. Each player rolls alone. Every chest `needs` or `waits` for a fight, whose spoils it holds. Whatever has a name of its own goes into `items/uniques/`.
9. **Play it with bots**, then yourself. The aims are in docs/danger.md: somebody who plays like a person falls to a boss in 50 to 60 of 100 attempts and to a pack in 10 to 15, somebody who makes no mistakes in fewer than 10. Whatever is warned of says with `life` what a mistake costs.
10. **How it looks and sounds when somebody strikes**: say in the client's `render/vfx/data/<id>.ts` what each ability is made of (`fxMadeOf` in `stuff.ts` does the rest, by its shape), and in `audio/<id>.ts` what it sounds like. A wind-up is about as long as the cast; a test says so.
11. A door: walls in `shared/src/dungeons/fronts.ts` and a front in the client's `env/kit/fronts/`, one line each by id (`client/test/fronts.test.ts` holds them against each other). `preview.html?mode=continent&at=<id>&fronts=<id>` shows it on its ground before the dungeon is there.

## The abbey for somebody alone
How dangerous it is now, with tables for every boss and pack, stands in docs/danger.md. The numbers of the morning of 25 December (an ordinary bot won 97 to 100 % of all bosses) are gone with that: whoever has played such things before was never in danger.

**Why a lone mage and a lone ranger lost before that morning.** Most of it was the scripted player, some of it was the abbey, and one thing was a fault of the game:
- He did not know two of his own keys. Mage and ranger have had an interrupt (Hush, Rattling Shot) since the class kits; he let the Abbot finish the Last Rites every time. Nor did he jump in time when he stood beside the bell, walked against pews, and stood still in the water jets.
- **Nobody could jump within 35 cm of a wall or a cliff.** The ground was judged by how steep it is around the feet, and a wall counts as very steep. So the toll caught whoever stood at the edge of the pit. It was so everywhere in the game since the new jump of 24 December.
- **Groups woke each other.** In the tombs a patrol walked past two other groups, and somebody who shoots from twenty metres had all three at once; in the nave both aisles and the Precentor. They stand apart now, and `dungeons.test.ts` keeps it so.
- The Abbot calls one novice to somebody alone, where he called two.

## For whoever writes quests
`dungeonListeners` in `server/src/world/instances/script.ts` hears every event with the players who are inside. Of use in the abbey: `boss:gudgeon:down`, `boss:scrivener:down`, `boss:precentor:down`, `boss:cellarer:down` (optional), `boss:abbot:down`, `use:book_names` (the forty-one names), `use:book_cook` (hint to the cellar), `use:candlestick` (finds the reliquary), `use:chest_reliquary` (the Pilgrim's Token), `use:bell` (tying up the clapper: the end of the story, only there once the Abbot is down). Kills count like anywhere: enemy ids `drowned_brother`, `drowned_cantor`, `ink_scribe`, `crypt_warden`, `bell_thrall`, and the bosses by their own.
Four hooks that would fit: Martin Slype wants the page with his own name on it (`use:book_names`); somebody's father is a `bell_thrall` (kill six); the reeve wants the lead weighed (`boss:cellarer:down`, he kept the ledger); and the bell has to stop (`use:bell`).


## The Drowned Abbey, plan
x east, z south, entrance in the south. Levels 10 to 14.

    porch (0,62) --great door, barred from inside--> nave (0,29) --> crossing with the pit (0,-10) --> choir (0,-32)
      |                                               |  crypt stair, west                ^ night stair, east
    parlour (17,61) -> cloister (36,34) -> day stair (51,6) -> scriptorium (39,-3), one floor up
                         |                                     crypt (-40, 5), one floor down -> pit
                       refectory (67,34) -> kitchen -> cellar (optional boss)
