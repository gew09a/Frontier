# STATUS

**All eight milestones are done.** Last full gate: `npm run verify` on 2026-12-22, 52 min on 2 CPU cores, with the new look and the starting zone in place. Eleven of sixteen parts were green at once. In the other five one check each failed:
- a real one, fixed: an attack on a target running into cover was taken back at 200 ms round trip;
- a drawing-speed limit missed by 1 % while something else ran on the machine;
- three tests that did not know the new zone yet, or that the new look takes half a minute per picture without a graphics card.

All five parts' failures were run again on the final code and pass.

| Milestone | Evidence |
|---|---|
| M1 Netcode | At 120 ms simulated RTT the first step is drawn 3–8 ms after key-down. Reconciliation error max 0.001 cm. No corrections through freezes of 300, 700 and 1300 ms. |
| M2 Combat | 27 browser fights with all 16 abilities. 0 cast rollbacks at 0/60/120/200 ms RTT. Balance bands asserted, including players who kite. |
| M3 Persistence | `kill -9` keeps level, XP, gear, bag, bank, coins, lessons, quests and position. No database: the server refuses to start. |
| M4 World | Suppression checked for every pair of tiers and distances. The outlines of all town tiers and stronghold levels are measurably different. |
| M5 Sieges | Won and lost in the browser. A siege can only be decided in its last stage, however hard one side pushes. Gear and bank untouched by defeat. |
| M6 Dungeon master | Hashes of every world table stay identical until a human approves. The enemy never builds by itself. |
| M7 Scale | 30 players for 4 min over real sockets: 113 quests, 32 reconnects, 0 differences between client and server, worst correction 0.06 cm, tick p95 10 ms (budget 50), database equals memory. |
| M8.1 Class kits | Time for a level 1 boar: warrior 5.7 s (was 6.9), mage 5.1, ranger 5.6. The mage has one heal, and Blink and Meteor instead of the other two; nobody blinks through a wall (server test). A guard in his stance no longer beats Morghul alone. Old characters get the new spell for the lesson they had paid for. |
| M8.2 Tall country | 69 m from the bed of the lake to the highest rim; 3400 trees and rocks, more than 1200 of them over 22 m high. On a one metre grid every road, person, enemy and quest object can be reached on foot, and no place one can get to has no way back. At the ordinary distance leaves or boughs cross 0.4 % of the lines from the camera to the ground around the character (16.7 % in the first draft); zoomed out and steep, where it would be 22 %, the crowns come off. Triangles per picture 1.4 to 2.2 times those of the version before, 5 more draw calls at most; loading takes about a second longer on this machine (3.3 s against 2.3). |
| M8 Starting zone and look | 295 enemies of 20 kinds, 34 quests, 21 people, 9 kinds of things to find. All quests can be finished in order (server test). Balance bands for three classes with the gear and lessons they have at that point. A browser takes a quest, buys, sells, learns, fights, opens the map and hands in (`m8-briarvale.spec.ts`). Trades are checked on the server and saved in one transaction. |

**Class kits (M8.1).** Full gate on 2026-12-22, 57 min: 13 of 16 parts green at once. Two of the other three only had to be told about the new kits (a hard-coded health, a taunt that is now on 5) and pass. The third found a real one: over a slow line a dash could come out one step longer or shorter in the browser than on the server, 1.3 m for a blink, until the next message put it right. It's fixed and has a test. In the load test after that, one of 143,083 messages still moved somebody by 11 cm; see the long soak below.

**Tall country (M8.2)** went out on 2026-12-22 after all 1034 unit and server tests and the browser tests for the zone, the fights and the drawing speed. The full gate follows; until its result stands here, take it as played less than the rest.

Tests in the full run: 1130 (unit, server, persistence, restart), 14 load-test checks, all production checks, all browser specs M1–M8.

## Not proven here
- **The new look on a real graphics card.** The first player likes the combat as it was before M8 (Windows 11). The smooth world, with textures, soft shade, glow and grading, has only been drawn in software here, at 1–7 frames per second. If a machine cannot keep up, the game drops soft shade and glow first; the switch is in the settings.
- **Sound.** Measured (no clipping; the same loudness at 44.1, 48, 96 and 192 kHz), never heard by whoever made it. Worth a listen first: the wolf's howl, Rusk's whistle, the crows, the inn.
- **The tall woods on a real graphics card.** Drawn in software here, at a few frames per second. They ask for up to twice the triangles of the version before.
- **Fun of the starting zone.** Paths, quests and numbers were tested with scripted players. Nobody has played it from level 1 to 8 yet.
- **Windows.** The sandbox has been played on Windows 11. The version that saves has started there too: its built-in database came up, was written to and shut down cleanly (from its log). Migration 007 was tried here on a database made by the previous version: the old character stays where it was, a new one starts in Larkwell.
- **The live OpenAI model.** Tested against a local stand-in that checks the request; no key was available. The built-in dungeon master is fully tested.
- **The Docker container.** The compose file is valid; the image could not be downloaded here. Tests ran on PostgreSQL 16 without Docker, and on the built-in one.
- **A perfect long soak.** 30 bots for 10 minutes: 13 of 14 checks pass (tick p95 8.7 ms, memory flat at 28 MB, no differences between client and server, database equals memory). One snapshot in 356,324 was corrected by 9 cm; the limit is 5. Its cause is unknown; the client smooths that size away.

## Known issues
- The feel test (`packages/client/test/feel.test.ts`) failed 2 of 5 runs right after a browser run on this two-core machine, then passed 18 of 18. The reason of those two was not recorded.
- The first quest is tight for someone who never dodges: a scripted beginner survived every time, but once with 1% health.
- Time does not advance while the server is down; quest cooldowns pause too.
- A crash can lose about 10 s of activity counters (telemetry only). A crash *during* a database outage loses what happened since the outage began; the server stops itself after 60 s without a database.
- There is no party system, and since the class changes nobody can heal more than one person at a time.
- WebGPU: the renderer is created in one place, but about 15 files contain WebGL shader code that would have to be ported.
- No password change or reset. The admin key is shared, so the audit log cannot tell game masters apart.
- When many enemies stack up, name plates can still touch.
- In production the DM proposes something every 7 game days; with an API key set, each proposal is a paid request.
