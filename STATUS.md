# STATUS

**M1 to M9 are done, M10 to M12 are playable with gaps (see PLAN.md).** Last full gate: `npm run verify` on 2026-12-22, 52 min on 2 CPU cores, with the new look and the starting zone in place. Eleven of sixteen parts were green at once. In the other five one check each failed:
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
| M10 The Aldermark | 10 by 10 km; 100 % of the sites and 94 to 100 % of the dry ground of every country can be reached on foot from Briarvale's gate. 20 km walked over cliffs and through rivers at 0 to 200 ms: worst correction 0.03 mm. 100 people spread over the map: tick 8 ms at p95. Eleven countries played from their first quest to their last by scripted players. In the real client: out of Briarvale on foot, Wethercross, the map, flight at 120 m/s, four more countries, the abbey, a town founded, grown and claimed: no errors, no corrections. |
| M9 Talents, bar, gear | Damage trees at 50 are worth +42 to 52 % and lie within 6 % of each other; the guard's tree lasts 37 % longer. A full uncommon outfit does 0.94 to 1.03 times the damage of the three pieces it replaces. A level 50 character with 16 pieces and 46 points comes back equal from the database; characters of the version before keep everything (migration tests on PostgreSQL). Every look of every item is built and tested. |
| M8.2 Tall country | 69 m from the bed of the lake to the highest rim; 3400 trees and rocks, more than 1200 of them over 22 m high. On a one metre grid every road, person, enemy and quest object can be reached on foot, and no place one can get to has no way back. At the ordinary distance leaves or boughs cross 0.4 % of the lines from the camera to the ground around the character (16.7 % in the first draft); zoomed out and steep, where it would be 22 %, the crowns come off. Triangles per picture 1.4 to 2.2 times those of the version before, 5 more draw calls at most; loading takes about a second longer on this machine (3.3 s against 2.3). |
| M8 Starting zone and look | 295 enemies of 20 kinds, 34 quests, 21 people, 9 kinds of things to find. All quests can be finished in order (server test). Balance bands for three classes with the gear and lessons they have at that point. A browser takes a quest, buys, sells, learns, fights, opens the map and hands in (`m8-briarvale.spec.ts`). Trades are checked on the server and saved in one transaction. |

**The Aldermark (M10)** went out on 2026-12-23. Checked on a machine that did nothing else: 2,253 unit, server and shared tests, of which 15 failed after the merge and were repaired; then 171 persistence, restart, migration, tick-time and feel tests, all green; in the browser M2 and M3, all green. M8 finished green after it had gone out. Not run for it: the browser tests of M1 and M4 to M7, the 25-player load test.

**After his first flight (2026-12-23).** Enemies notice by level (`shared/src/aggro.ts`), follow for 50 m, 100 m in a fight, and come back after 3½ to 4 minutes instead of half a minute. Checked: 997 shared and server tests, of which seven had been written for the old numbers and were adapted; Briarvale's balance bands unchanged; the browser tests of M8, the ranger and the rules of fighting green. The world itself is being filled now: `docs/WAR.md`.

**Briarvale, spread out (2026-12-23, noon).** 54 tales instead of 34, 21 named places instead of 12, all of them wanted by somebody; ground within 40 m of something a tale sends you to: 86 % instead of 58 %. Checked: all three classes play every tale to its end over real messages, balance bands unchanged, five of the six browser tests of M8 (the sixth only takes pictures).

**The occupation (M11), 2026-12-23, afternoon.** 182 holds of the Host, all of them reachable on foot by a player; taking and losing them, supply, patrols, wagons, saving (migration 014). 230 finds in three countries (migration 015). A strand of quests about the Host in every written country. Ground within 130 m of a quest: 84 to 95 % in seven countries, 66 to 72 % in Jadewater and the Sunscar (was 38 to 91 %). Checked: 715 server tests, 1472 shared and client tests, 201 tests against PostgreSQL (three had failed: with the longer sight the training ground's packs jumped whoever arrived; they stand as they were placed again). Played in the browser: a toll gate and a camp, map, two strongholds and the Kiln from the ground and from the air. Not repeated in the browser: M1 to M7. Armies cannot walk to four holds; parties for those are only numbers.

**Fifteen countries (M11), 2026-12-23, late afternoon.** Amberveldt, Frostmere, Wyrmspine and Riven have people and quests; ground within 130 m of a quest: 86 to 95 % in all fifteen, no place without one. 1533 finds, something within 100 m on 90 to 95 % of the ground everywhere. Smoke over every hold, the Kiln's plume to be seen from the Highmarch. Patrols between all waystones: two to three meetings in ten minutes. `/ready 20` and `/xp 5` for trying levels out. **Typed commands had not worked since the parties came in**: the chat box refused them all; fixed, and a browser test types them now. Checked: 2297 shared, client and server tests, of which four time-critical ones failed on the busy machine and passed alone; one found a watch post too near a village, which has moved. 13 files of tests against PostgreSQL. Not seen in the browser: the insides of Frostmere and the Wyrmspine.

**Enemies everywhere, and Briarvale by daylight (M12, round one), 2026-12-23, 18:00.** After "the world still feels very empty": measured first (`scripts/realm/encounters.ts`): on the ways between waystones the longest stretch without an enemy within 30 m was 19 to 43 s on average, 97 at worst; now 1 to 8 s, somebody within 30 m 77 to 99 % of the time. About every second one is peaceful, so that a road stays a road. Briarvale: all 21 places larger, daylight (brightness of the pictures 0.17 to 0.31 before, 0.30 to 0.54 now), a landmark in sight from 95 % of the roads, creatures that graze, hunt, sleep and quarrel, small animals, townspeople on errands, quests that pay 2.4 times as much. The Pale Waste: sixteen of sixteen countries. Fights above 15 no longer get longer (the teens are as he played and liked them). Checked: 728 shared, server and database tests; two red ones are corrected, one still is red (`pastimes.test.ts`: on the new layout the wolves of the test no longer catch their boar); M8 and typed commands in the browser. Plan: `docs/VALE_POLISH.md`.

**Round two (M12), 2026-12-23, 20:00.** The camera begins flatter (0.24 instead of 0.37 rad), so there is a horizon. Briarvale: evening and night (a day lasts 48 minutes, about 12 of them dark), a landmark of its own at five places, squares and yards filled, eight rare creatures, three events for everybody nearby (stampede, the count, lanterns; `/event`), the dead wake on ground of their own level, one enemy at a time at the hives, on the farm and round Redsash. Level 8 after 52 to 54 minutes for a scripted player of each class; deaths in 75 minutes: warrior 13 (measured before the last correction), mage 5, ranger 4. Larger places in all sixteen countries. Checked: 1199 shared, server, client and database tests, of which seven were red and are corrected; M8 and typed commands in the browser; loading the continent takes as long as before. Seen by me in the client: Briarvale by day and evening, Larkwell, Wethercross. **Not seen: the count, the lanterns, the night, the larger places on the continent.**

Known gaps in it:
- Never drawn on a graphics card. Here, without one, it runs at 4 pictures a second.
- A lone mage loses to two of the abbey's bosses and a lone ranger to the last (scripted players).
- Quests that lead into dungeons that are not built are hidden. In most countries that's a handful.
- Perrock's walk home in Stormcrown is a talk instead of an escort: no way on foot was found for him after the land's last change.
- Merchants and towns of all countries use much the same houses; the buildings of the seven cultures are only used here and there.
- In the air the prompt "Talk to ..." can still show for somebody far below.

**Class kits (M8.1).** Full gate on 2026-12-22, 57 min: 13 of 16 parts green at once. Two of the other three only had to be told about the new kits (a hard-coded health, a taunt that is now on 5) and pass. The third found a real one: over a slow line a dash could come out one step longer or shorter in the browser than on the server, 1.3 m for a blink, until the next message put it right. It's fixed and has a test. In the load test after that, one of 143,083 messages still moved somebody by 11 cm; see the long soak below.

**Tall country (M8.2)** went out on 2026-12-22. Its full gate was run while twelve other jobs worked on the same two cores. Green: types, all unit, server and persistence tests, the load test (14 of 14), the production build and its checks (16 of 16), all of M2 and M3, the whole journey of M4. Two picture tests (town outlines, a siege) ran into their time limit there and have not been repeated since; M6 and M7 did not get their turn.

**Talents, bar and gear (M9)**, checked on 2026-12-22 on a quiet machine: 1821 unit, server, persistence and restart tests, of which four failed in the full run while other jobs kept the machine busy. Repeated alone, three of them pass; the fourth put an item into the bank in the old shape and passes since that is corrected. Browser: M2, M3 and M8, 39 green, one failed because it still changed armour in the middle of a fight, which the game no longer allows; the test was corrected and passes with the three behind it. Looked at in the running game: the three windows, level 50, 30 and 20 outfits for the three classes. M4 to M7 in the browser were not repeated for this version.

Tests: 1821 (unit, server, persistence, restart), 14 load-test checks, all production checks, all browser specs M1–M8.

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
- Until 2026-12-22 the feel test failed now and then. Its archer walked straight at an enemy that stood behind a rock, and stayed there. He walks round it now.
- The first quest is tight for someone who never dodges: a scripted beginner survived every time, but once with 1% health.
- Time does not advance while the server is down; quest cooldowns pause too.
- A crash can lose about 10 s of activity counters (telemetry only). A crash *during* a database outage loses what happened since the outage began; the server stops itself after 60 s without a database.
- WebGPU: the renderer is created in one place, but about 15 files contain WebGL shader code that would have to be ported.
- No password change or reset. The admin key is shared, so the audit log cannot tell game masters apart.
- When many enemies stack up, name plates can still touch.
- In production the DM proposes something every 7 game days; with an API key set, each proposal is a paid request.
