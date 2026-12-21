# SPEC — Frontier (v1 vertical slice)

Browser-based, stylized 3D tab-target MMO. An AI Dungeon Master (DM) directs the enemy faction's strategy, strongholds and weeklong sieges on a living 9-node map. **Combat feel is the foundation: if the minute-to-minute fight is stiff, laggy or unreadable, nothing else matters.**

## 1. Locked scope

### Combat (priority #1)
- Third-person tab-target. WASD + mouse-orbit, Tab/click target, target ring + nameplate, GCD, cast bars, cooldown sweeps, floating numbers, VFX, procedural Web Audio, ground telegraphs.
- 3 classes, levels 1–20, auto-attack + hotbar:
  | Class | Resource | Abilities |
  |---|---|---|
  | Warrior | Rage | Taunt, Shield Slam, Defensive Stance, Cleave, Shield Bash |
  | Mage | Mana | Firebolt, Frost Nova, Arcane Blast, Arcane Mend, Renewing Light, Group Mend |
  | Ranger | Focus | Quick Shot, Aimed Shot, Poison Arrow, Volley, Disengage |
- 4 enemy archetypes: Skirmisher (melee), Cultist (interruptible caster), Brute (telegraphed slam), Champion (mini-boss: cone, circles, interruptible cast, adds). Real threat tables, leash/evade/reset.
- Loot, gear slots `weapon | armor | trinket`, death + safe respawn.

### World
- `sandbox` zone: 32 m × 32 m open field (M1–M2). `frontier` zone: contiguous 9-node world (M4+).
- 9 nodes: 1 Heartland (permanent, never razed), 3 Frontier (contested), 5 Player-side.
- Player tiers `0 Wilderness → 1 Village → 2 Town → 3 City → 4 Metropolis`; each changes the 3D silhouette.
- Node XP from quests, kills, objectives.
- **Suppression.** For two nodes at tiers a, b the required hop distance is by `min(a,b)`: 0–2 → 1, 3 → 2, 4 → 3. A node cannot advance to a tier that breaks this against any existing node. Neighbors of a strictly larger node also gain XP at a reduced rate. Caps lift when the larger node is degraded or destroyed.
- AI strongholds `0 none → 1 Outpost → 2 Keep → 3 Citadel` spread outward from the Heartland along graph edges. Players can raid and raze them.

### Sieges
- Weeklong (7 game-day) server-wide campaign. Shared meter −100 (AI) … +100 (players). Stages `buildup → skirmish → assault → climax → aftermath`.
- Moved by siege quests (supply run, sabotage, camp clearing), kills, world boss.
- Town visibly degrades as the meter falls. Win → counter-offensive bonus. Loss → tier drop or ruin. **Character gear and progress are never lost.**
- Dev time-scale (default dev: 1 real hour = 1 game day) + admin triggers.

### AI DM
- Goal: player fun, tension, pacing. Not beating the server.
- `WorldTelemetrySnapshot` (Postgres) → provider (live OpenAI | deterministic mock) → Zod-validated `DMDirective` → guardrails → `PENDING_APPROVAL` → human Approve / Edit / Reject → applied in a transaction.
- Allowed levers only: move AI forces, upgrade/build stronghold, declare/escalate siege, spawn siege quest / world boss / mob affix / loot modifier, publish rumor.
- Guardrails: siege pacing (buildup → climax → breathing room), population scaling.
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
| Client intent validation (Zod) | `packages/shared/src/validation.ts` |
| Abilities, auras, classes, enemies, items | `packages/shared/src/data/*.ts` |
| Nodes, quests, sieges | `packages/shared/src/data/nodes.ts`, `quests.ts`, `siege.ts` |
| `DMDirective`, `WorldTelemetrySnapshot` (Zod) | `packages/shared/src/dm.ts` |
| Database | `packages/server/migrations/*.sql` |

v2 hooks, schema only, no gameplay: `nodes.pvp_enabled boolean default false`, `characters.guild_id text null`, `characters.subclass text null`.

## 4. Non-goals for v1
- PvP combat, dueling, guild-war UI
- Subclass selection UI
- Crafting trees, auction house
- Photorealistic assets, external Blender pipelines, recorded voice/music
- Autonomous live code generation or self-modifying deployments
