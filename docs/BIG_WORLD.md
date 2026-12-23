# The big world: plan and contracts

The owner's order of 2026-12-22, in his words, shortened:

1. A full talent system: each class in three subclasses. Talents make the character stronger and give new skills; the action bar is free to arrange. World of Warcraft (Vanilla to WotLK only) is the inspiration.
2. A full gear system: what you wear is seen on the character. Cloth, leather and mail.
3. A second zone with the first dungeon. No boss guards the way there, only higher level mobs. The dungeon can be run alone, and scales for a group.
4. Zones up to level 50. Each makes the starter zone look small. The scale of Skyrim or Ashes of Creation. Geography that makes sense: rivers that flow as rivers do, forests that turn into deserts by believable steps; forests, deserts, mountains, firelands, elemental zones, shadow zones, undead, dragons. A flying mount as a dev tool.
5. The node system grown up: cities where they are wanted. The more players quest around a place, the bigger it gets. In the end a player claims it and runs it.

He has said: work-in-progress decisions are ours until he reviews. Do not ask him; decide, and write down what was decided.

**Inspired by, never copied.** Structure and feel may come from old WoW. Names, texts, icons, maps, characters and exact trees are our own. No Blizzard name anywhere, not even in comments.

**Tone.** A touch grimdark: worn people, dry humour, weather. Colour is allowed now, each country has its own. Texts in the voice of `data/tales.ts`: short, concrete, spoken. No em dashes, no lore dumps.

## Numbers everyone shares
- `MAX_LEVEL` is 50. Talent points: one per level from level 5 on, 46 at the cap.
- Briarvale stays for levels 1 to 8, its feel and its balance tests stay as they are.
- A full set of uncommon gear at item level L is worth about what the old three pieces (weapon, armour, trinket) were at L. More slots spread the budget, they do not multiply it.
- A finished talent build is worth +35 to 45 % output or survival at level 50, growing evenly from level 5. `enemyStats` answers with the same factor above level 10, so a fight of equals takes as long at 45 as at 5: 5 to 9 seconds for a normal enemy, alone.
- Party: up to 5. Raids later.

## The continent: the Aldermark
One zone, id `continent`, 10,240 m square, x and z from -5120 to 5120, north is -z, sea level is 0, the highest peaks about 620 m. Prevailing wind from the west. A mountain spine runs north to south east of the middle; behind it lies the rain shadow. Briarvale stays a zone of its own; its Dawnhold Road comes out on the continent in Hollowdown. The old `frontier` zone stays too, reached from Dawnreach.

| Region id | Name | Levels | Where | What |
|---|---|---|---|---|
| `hollowdown` | Hollowdown | 8–14 | south-west | rolling downs, hedges, a broad river. Bandits, wolves, ghouls. **Second zone.** Dungeon 1: the Drowned Abbey (10–14) |
| `sallowfen` | The Sallowfen | 12–18 | south-west coast, the river's delta | marsh into mangrove. Boglings, hags, the drowned |
| `elderwood` | The Elderwood | 14–20 | west, north of Hollowdown | giant old rain forest. Treants, spiders, fey |
| `skerrow` | Skerrow Coast | 16–22 | north-west coast | cliffs, stacks, wrecks. Pirates, harpies, crabs |
| `dawnreach` | Dawnreach | 18–24 | middle-west, where the rivers meet | rich lowland round the capital, Dawnhold. Cultists, deserters |
| `highmarch` | The Highmarch | 20–26 | west side of the spine | foothills and alpine meadows. Ogres, griffons, clans |
| `amberveldt` | The Amberveldt | 24–30 | east of the southern pass | gold steppe. Riders, hyenas, great birds |
| `jadewater` | Jadewater | 26–32 | south coast | jungle, sunken temples. Lizardfolk, apes, serpents |
| `sunscar` | The Sunscar | 28–36 | south-east, in the rain shadow | dunes, mesas, salt, buried kings. Scorpions, sand wyrms, the embalmed |
| `frostmere` | Frostmere | 30–37 | north | taiga into tundra. Frost wolves, mammoths, giants |
| `gloamwood` | The Gloam | 35–41 | north-west interior | a forest where it never gets light. Shades, wraiths, the cult that made it |
| `palewaste` | The Pale Waste | 36–42 | far north | glacier, ice shelf, a dead kingdom. Undead |
| `cinderlands` | The Cinderlands | 40–46 | north-east | volcanoes, ash, rivers of lava. Fire elementals, salamanders, drakes |
| `stormcrown` | Stormcrown | 42–47 | the top of the spine | peaks above the clouds. Storm and stone elementals, rocs |
| `wyrmspine` | The Wyrmspine | 45–50 | north end of the spine | badlands and bones. Dragons |
| `riven` | The Riven | 47–50 | east coast | the land torn open, all four elements at war. The end of the road, for now |

Neighbours differ by steps one could walk: downs, heath, dry grass, scrub, dunes. Nothing changes at a line. No place is a circle (the owner has already asked for that once).

### Code
`packages/shared/src/continent/` is the only truth about the land. Pure, the same numbers on both sides.
- `api.ts`: what others may call. **Stable; ask the coordinator before changing a signature, adding is fine.**
- Everything there works from the first day on a made-up land (`stub.ts`) until the real one is installed.
- Nothing may ask for the whole map at once. Trees, enemies and people exist per cell of 64 m, worked out from the cell's seed when somebody comes near.

## Streams
| Branch and worktree | What | Owns |
|---|---|---|
| `talents` | talents, spellbook, action bar, class abilities to level 50 | `shared/src/talents/`, `data/abilities*`, `data/training.ts`, `data/auras.ts` (player side), server casting rules, hotbar, talent and spellbook windows |
| `gear` | slots, armour classes, itemisation to 50, drops, saving, paper doll | `shared/src/items/` (`data/items.ts` moves there), loot, vendors' gear, `db` for items, character and bag windows |
| `wardrobe` | gear and weapons on the body | `client/src/render/characters/` for players, `outfits/` |
| `worldgen` | the land itself: heights, water, biomes, regions, roads, sites | `scripts/worldgen/`, `shared/src/continent/`, `shared/assets/continent/` |
| `worldserver` | a server that runs a land this size; flying | `server/src/sim/` for streaming, `movement.ts` (flight) |
| `worldview` | a client that draws it | `client/src/render/env/continent/` |
| `content` | the framework regions are written in; Briarvale moved onto it | `shared/src/realm/`, `server/src/world/realm/` |
| `party` | parties, private copies of zones, scaling, dungeon machinery, the Drowned Abbey | `shared/src/dungeons/`, `server/src/world/party/`, `server/src/world/instances/`, `client/src/render/env/dungeon/` |
| `cities` | settlements on the continent: founding, growth, claiming, managing | `shared/src/settlements/`, `server/src/world/settlements/`, its windows |
| `beasts` | bodies: undead, shades, dragons and drakes, great birds, the riding mount | `client/src/render/characters/bodies/` (own files) |
| `monsters` | bodies: elementals, giants, lizardfolk, desert and cold beasts, people of other cultures | the same, own files |
| `flora` | what grows and lies about in every biome; rocks, crystals, lava, ice | `client/src/render/env/kit/biomes/` |

## Contracts between streams
- **Bodies.** `EnemyDef.body` names a body in the character registry, `scale` and `tint` vary it. A definition without `body` uses its own id. So content can make thirty enemies from ten bodies.
- **Gear look.** Every item carries `look: string`, a key the wardrobe understands: `<slot>/<style>/<palette>`. The wire tells what others wear in `EntityFull.gear` (a short map slot → look). Unknown looks fall back to the plain one of that slot and armour class, never to nothing.
- **Abilities.** An ability as somebody uses it is `resolveAbility(id, build)`: base definition, rank and talents. Server, prediction and tooltips all ask there.
- **Stats.** `playerStats(classId, level, { gear, talents })`. Gear and talents each contribute through a pure function of their own; nobody else adds to it.
- **Zones.** `ZoneId` says what a place is. A running copy has a key: the id itself, or `id#n` for private ones. `Zone.key`, `PlayerEntity.zoneKey`. The client only ever hears the `ZoneId`.
- **Messages.** Each stream keeps its messages in `shared/src/protocol/<stream>.ts` and their schemas in `shared/src/validation/<stream>.ts`; `protocol.ts` and `validation.ts` only get one line each.
- **Migrations.** 008 talents, 009 gear, 010 content, 011 party, 012 settlements, 013 worldserver.
- **Dev commands** in the same way, one line each in the unions.

## Working rules
- Read `AGENTS.md` first; its hard rules hold. Files under about 500 lines, pure rules in shared with tests, no per-frame allocation, comments say why.
- Work only in your own worktree, `/tmp/w/<branch>`. Never touch `/home/claude/frontier`, other worktrees, or the owner's computer. Do not message the owner; report to the coordinator.
- **Two CPU cores for everybody.** Every typecheck, test run, build, preview server start or world generation goes through `/tmp/bin/heavy <command>`, which waits for a free slot. Run the test files you touched, not the suites. No Playwright specs: the coordinator runs those. Pictures through the preview pages are fine, one browser at a time: `heavy flock /tmp/pw.lock node ...`.
- Commit early and often with `/tmp/bin/commit "<message>"`. Something that typechecks and works in part beats something large that does not. The coordinator merges branches several times; keep yours mergeable, and merge `big` into it when told to.
- Do not edit `STATUS.md`, `PLAN.md`, `SPEC.md` or `README.md`. Write what the coordinator needs into `docs/<branch>.md`: what is there, what was decided and why, how to extend it, what is not done.
- Old characters must survive: every change of saved data has a migration and a test that loads the old shape.
- Look at what you make. For anything visible, take pictures and judge them hard before calling it done.
- Say honestly what does not work.
