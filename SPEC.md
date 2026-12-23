# SPEC — Frontier (v1 vertical slice)

Browser-based, stylized 3D tab-target MMO. An AI Dungeon Master (DM) directs the enemy faction's strategy, strongholds and weeklong sieges on a living 9-node map. **Combat feel is the foundation: if the minute-to-minute fight is stiff, laggy or unreadable, nothing else matters.**

## 1. Locked scope

### Combat (priority #1)
- Third-person tab-target. WASD + mouse-orbit, Tab/click target, target ring + nameplate, GCD, cast bars, cooldown sweeps, floating numbers, VFX, procedural Web Audio, ground telegraphs.
- 3 classes, levels 1–50, auto-attack + hotbar. What each class starts from:
  | Class | Resource | Abilities |
  |---|---|---|
  | Warrior | Rage | Savage Strike, Cleave, Shield Bash, Shield Slam, Taunt, Defensive Stance |
  | Mage | Mana | Firebolt, Arcane Blast, Frost Nova, Arcane Mend, Blink, Meteor |
  | Ranger | Focus | Quick Shot, Aimed Shot, Poison Arrow, Volley, Disengage |
  In the order of their keys, which is the order trainers teach them in (the mage's heal is known from the start). Changed on 2026-12-22 at the owner's request: the mage has one heal, and the warrior starts as a fighter. Guarding is a posture: the stance doubles his threat, and his first two blows hold nobody by themselves.
- 4 enemy archetypes: Skirmisher (melee), Cultist (interruptible caster), Brute (telegraphed slam), Champion (mini-boss: cone, circles, interruptible cast, adds). Real threat tables, leash/evade/reset.
- **Talents** (M9). Three trees per class, each a way to play: warrior Bulwark (guard), Red Harvest and Stormblood (damage); mage Cinderwright and Starless (damage), Hearthkeeper (healer); ranger Deadeye, Briarfoot, Packbond (damage; the last with a hound). One point per level from 5 on, 46 at 50. Healing beyond the one spell every mage has is a choice. See `docs/talents.md`.
- **Action bar**: 24 places the player fills; trainers and talents fill the first free one.
- **Gear** (M9). Sixteen places; cloth for mages, leather for rangers, mail for warriors; common, uncommon, rare, epic, legendary. What is worn is seen. Armour can't be changed while an enemy is after you. See `docs/gear.md`, `docs/wardrobe.md`.
- A bag (40 places), death + safe respawn.
- A bank (64 places) for each character, opened at the storehouse of any settlement. Nothing in the bag, the bank or the gear is ever lost to a siege.

### Starting zone (`briarvale`, M8)
- 640 m × 640 m, levels 1–8, twelve named areas around the walled town of Larkwell. New characters begin here; the coach on the Dawnhold Road links it to the frontier. It has no nodes, and sieges never reach it.
- **Lie of the land** (owner's request, 2026-12-22; Elwynn Forest and Loch Modan as the measure). Three storeys: farms and old broadleaf wood at the bottom, fir wood and moor on the upland, the castle on its crag above both, some 65 m from the lake to the highest rim. Scarps and bluffs lie between them. Which country one is in follows from height, so a biome never ends at a line on a map. No place is a circle: every area, wall, pit and field has an outline of its own.
- **Trees.** Old trees stand 16–40 m high and their boughs begin above the camera at its ordinary distance. Bushes and bracken fill the space below. Young trees, with leaves at eye level, only grow on slopes and along the edge of the map. Leaves between the camera and the character open up wide; from higher up the whole roof of the wood comes off.
- **Cliffs count** (`climb` of a zone, 1.1 rise over run in Briarvale). Nobody walks, hops or blinks up one; whoever runs over an edge falls, unhurt. Hills hide people from each other and stop spells. Enemies do scramble up, so that no ledge is a safe place to shoot from. Everything a quest needs can be reached on foot, and there is no hole without a way out (tested on a one metre grid).
- 21 people with names: quest givers, one trainer per class, merchants, an innkeeper, a coach. 34 quests ("tales") in six strands, each done once per character. 20 enemy types, about 300 of them; six named ones end the strands. A named enemy can be beaten alone and gains health and strength with every further player.
- Coins (copper, silver, gold) and goods (food, draughts, odds and ends to sell). Merchants, buyback while the window is open.
- New characters know two abilities. Trainers teach the rest and ranks 2–4 (+7 % each) for coins. Characters older than M8 know everything of their level, as before.
- Potions share a 45 s timer and work in combat; food works only out of combat. A rest at the inn: 25 % more experience from kills for 20 min.

### The Aldermark (`continent`, M10)
- 10,240 m square, sixteen countries by level, one land without loading between them. Plan and contracts: `docs/BIG_WORLD.md`. The land: `docs/worldgen.md`, `docs/worldserver.md`, `docs/worldview.md`. Writing a country: `docs/content.md`. Dungeons and parties: `docs/party.md`. Settlements: `docs/cities.md`.
- No boss stands in the way of a country: only higher levels do.
- Geography follows from uplift, rain and rivers. No place is a circle.

### Look
- Characters: faceted, inked, hard light steps. The world around them: smooth, textured, softly lit, so that people and enemies stand out from it.
- Tone: a touch grimdark. Overcast and cold, colours drained, fire the only warm light. Darkness comes from colour and contrast; telegraphs and enemies must stay readable everywhere.
- All of it is generated: no photographs, no external models. Surfaces can be replaced by scans (`scripts/surfaces`).

### World
- `sandbox` zone: 32 m × 32 m open field (M1–M2). `frontier` zone: contiguous 9-node world (M4+).
- 9 nodes: 1 Heartland (permanent, never razed), 3 Frontier (contested), 5 Player-side.
- Player tiers `0 Wilderness → 1 Village → 2 Town → 3 City → 4 Metropolis`; each changes the 3D silhouette.
- Node XP from quests, kills, objectives.
- **Suppression.** For two nodes at tiers a, b the required hop distance is by `min(a,b)`: 0–2 → 1, 3 → 2, 4 → 3. A node cannot advance to a tier that breaks this against any existing node. Neighbors of a strictly larger node also gain XP at a reduced rate. Caps lift when the larger node is degraded or destroyed.
- AI strongholds `0 none → 1 Outpost → 2 Keep → 3 Citadel` spread outward from the Heartland along graph edges. Players can raid and raze them.
- **The AI builds only through approved directives.** Between directives it gathers strength: `pressure` on free frontier ground and `stronghold_growth` in its strongholds rise to 100 and stop there. A node at 100 is *ripe*, and waits for a directive that a human has approved.

### Sieges
- Weeklong (7 game-day) server-wide campaign. Shared meter −100 (AI) … +100 (players). Stages `buildup → skirmish → assault → climax → aftermath`.
- **Reach.** An Outpost threatens settlements up to two roads away, a Keep or Citadel up to three. The Heartland itself reaches two, and only strikes when no other stronghold can.
- **Pacing bands.** Each stage holds the meter between a floor and a ceiling, so nobody wins or loses a week on its first day. Only the climax reaches −100 and +100.
  | Stage | From day | Floor | Ceiling |
  |---|---|---|---|
  | buildup | 0 | −20 | +20 |
  | skirmish | 1 | −50 | +45 |
  | assault | 3 | −85 | +75 |
  | climax | 5.5 | −100 | +100 |
- Moved by siege quests (supply run, sabotage, camp clearing), kills, world boss. After a full day's work, a player's deeds count a quarter until the next game day.
- Razing the stronghold behind an army cuts it off: it goes on fighting, with 60 % of its pressure.
- When the week runs out: the town falls if the meter is at −25 or worse. Otherwise it has held if players pushed at least 12 points in that week. With less, it is a **stalemate**: the army goes home, and nobody gains or loses anything.
- Town visibly degrades as the meter falls. Win → counter-offensive bonus. Loss → tier drop or ruin. **Character gear and progress are never lost.**
- Dev time-scale (default dev: 1 real hour = 1 game day) + admin triggers.

### AI DM
- Goal: player fun, tension, pacing. Not beating the server.
- `WorldTelemetrySnapshot` (Postgres) → provider (live OpenAI | deterministic mock) → Zod-validated `DMDirective` → guardrails → `PENDING_APPROVAL` → human Approve / Edit / Reject → applied in a transaction.
- Allowed levers only: move AI forces, upgrade/build stronghold, declare/escalate siege, spawn siege quest / world boss / mob affix / loot modifier, publish rumor.
- The snapshot holds sums, places, the DM's own history and the game master's notes on it. No player names, account data or chat. (A note is free text: whoever writes one must leave names out.)
- Guardrails (`GUARDRAILS` in `shared/src/dm.ts`), checked when a directive is proposed and again when it is approved: siege and world boss cooldowns, caps by active players for sieges, intensity, forces and affix days, nothing hot in a `breather` or `aftermath`, no new threats while players keep dying, starting lands spared while players are new.
- **Nothing mutates live world state before approval.**

## 2. Hard constraints
- Node + TypeScript authoritative server over WebSockets at 20 Hz. Clients send intents only.
- One centralized input-validation layer (`packages/server/src/net/validate.ts`).
- PostgreSQL with migrations. **Fail closed**: no DB → server refuses to start. The only exception is the explicit `--ephemeral` sandbox flag, which is refused when `NODE_ENV=production` and in persistence tests.
- Everything tunable is data (`packages/shared/src/data/*` or DB state), not engine code.

## 3. Schemas (source of truth in code)
| Schema | File |
|---|---|
| Wire protocol | `packages/shared/src/protocol.ts` |
| Client intents and HTTP bodies (Zod) | `packages/shared/src/validation.ts` |
| Abilities, auras, classes, enemies, items, affixes | `packages/shared/src/data/*.ts` |
| Nodes, quests, sieges | `packages/shared/src/data/nodes.ts`, `quests.ts`, `siege.ts` |
| Briarvale: land, buildings, people, spawns | `packages/shared/src/vale/*.ts` |
| Briarvale: quests, goods, merchants, lessons | `packages/shared/src/data/tales.ts`, `goods.ts`, `vendors.ts`, `training.ts` |
| `DMDirective`, `WorldTelemetrySnapshot` (Zod), guardrails | `packages/shared/src/dm.ts` |
| Admin API | `packages/shared/src/admin.ts` |
| JSON columns when they are read (Zod) | `packages/server/src/db/rows.ts` |
| Database | `packages/server/migrations/*.sql` |

| Migration | Tables |
|---|---|
| `001_accounts_characters` | `accounts`, `sessions`, `characters`, `character_items` (gear, bag, bank) |
| `002_living_world` | `world_state` (clock, lease), `nodes`, `character_quests`, `world_counters`, `active_characters` |
| `003_sieges` | `sieges`, `siege_quests`, `siege_contributions`, `pending_rewards`, `world_modifiers`, `world_history`, `admin_audit` |
| `004_dungeon_master` | `telemetry_snapshots`, `dm_directives`, `rumors`, view `dm_history` |
| `005_bank_and_stalemate` | bank places, `sieges.pushed`, `sieges.cut_off`, outcome `stalemate`, effort per day |
| `006_quarantine` | `quarantine`: rows the game could not read, moved aside instead of deleted |
| `007_starting_zone` | coins, goods, lessons and places of a character; `character_tales` |

Migrations only go forward. One that has been applied anywhere is never edited.

v2 hooks, schema only, no gameplay: `nodes.pvp_enabled boolean default false`, `characters.guild_id text null`, `characters.subclass text null`.

## 4. Non-goals for v1
- PvP combat, dueling, guild-war UI
- Crafting trees, auction house
- Photorealistic assets, a build that needs Blender or any other outside program, recorded voice/music
- Autonomous live code generation or self-modifying deployments
