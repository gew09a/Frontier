# STATUS

**All seven milestones are done.** Last full gate: `npm run verify` on 2026-12-22, green in 31.8 min on 2 CPU cores.

| Milestone | Evidence |
|---|---|
| M1 Netcode | At 120 ms simulated RTT the first step is drawn 3–8 ms after key-down. Reconciliation error max 0.001 cm. No corrections through freezes of 300, 700 and 1300 ms. |
| M2 Combat | 27 browser fights with all 16 abilities. 0 cast rollbacks at 0/60/120/200 ms RTT. Balance bands asserted, including players who kite. |
| M3 Persistence | `kill -9` keeps level, XP, gear, bag, bank and position. No database: the server refuses to start. |
| M4 World | Suppression checked for every pair of tiers and distances. The outlines of all town tiers and stronghold levels are measurably different. |
| M5 Sieges | Won and lost in the browser. A siege can only be decided in its last stage, however hard one side pushes. Gear and bank untouched by defeat. |
| M6 Dungeon master | Hashes of every world table stay identical until a human approves. The enemy never builds by itself. |
| M7 Scale | 30 players for 4 min over real sockets: 98 quests, 444 kills, 32 reconnects, 0 differences between client and server, tick p95 9.4 ms (budget 50), database equals memory. |

After that run two more fixes went in:
- Morghul's arrival no longer throws players who are mid-leap (checked with the server tests and a 10-minute soak).
- **Nobody with a sound card at 48 kHz could enter the world**: stuck at "Building the world… 12%". The reverb was built for 44.1 kHz, the browser refused it, and the exception took the loading screen with it. Fixed for every rate. No part of the presentation can block the way in any more, and a start that stalls says where. `m7-machines.spec.ts` covers this; its 48 kHz test fails on the old code. Checked with all client tests and the browser specs M1, M3 accounts, M7 machines and M7 resilience, not with a second full gate.

Tests in the full run: 923 (unit, server, persistence, restart), 14 load-test checks, 16 production checks, all browser specs M1–M7.

Two reviewers who had not built any of it audited M6. Their findings were fixed, and the reproducible attacks were run again on the final code.

## Not proven here
- **Fun and feel on a real graphics card.** The build machine has none; it draws 1–5 frames per second in software. Behaviour was tested, 60–144 Hz was not seen by anyone.
- **Sound.** Measured (peak −6.6 dBFS, no clipping; the same loudness at 44.1, 48, 96 and 192 kHz), never heard.
- **Windows.** `npm install` and `npm run sandbox` work on Windows 11 as far as the name form (first player's report). Nothing beyond that has been seen there.
- **The live OpenAI model.** Tested against a local stand-in that checks the request; no key was available. The built-in dungeon master is fully tested.
- **The Docker container.** The compose file is valid; the image could not be downloaded here. Tests ran on PostgreSQL 16 without Docker, and on the built-in one.
- **A perfect long soak.** 30 bots for 10 minutes: 13 of 14 checks pass (tick p95 8.7 ms, memory flat at 28 MB, no differences between client and server, database equals memory). One snapshot in 356,324 was corrected by 9 cm; the limit is 5. Its cause is unknown; the client smooths that size away.

## Known issues
- At 200 ms round trip an attack pressed right at the edge of cover can be taken back by the server ("no line of sight"): the target is a little further along there than on screen. Seen in 1 of 6 runs of the feel test, which then fails.
- The first quest is tight for someone who never dodges: a scripted beginner survived every time, but once with 1% health.
- Time does not advance while the server is down; quest cooldowns pause too.
- A crash can lose about 10 s of activity counters (telemetry only). A crash *during* a database outage loses what happened since the outage began; the server stops itself after 60 s without a database.
- There is no party system: group heals reach everybody friendly within range.
- WebGPU: the renderer is created in one place, but about 15 files contain WebGL shader code that would have to be ported.
- No password change or reset. The admin key is shared, so the audit log cannot tell game masters apart.
- When many enemies stack up, name plates can still touch.
- In production the DM proposes something every 7 game days; with an API key set, each proposal is a paid request.
