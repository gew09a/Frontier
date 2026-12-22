# STATUS

**Current milestone:** M7 — in progress

| Milestone | State | Evidence |
|---|---|---|
| M1 | done | `npm run verify:m1`: at 120 ms RTT the first step is 3 ms after key-down; reconciliation error max 0.001 cm; 0 corrections through 300/700/1300 ms freezes. |
| M2 | done | `npm run verify:m2`: 313 unit/integration tests, 43 browser tests, balance bands asserted. 0 cast rollbacks at 0/60/120/200 ms RTT. 25 bots fighting: tick p95 5.5 ms. VFX peak 9 draw calls. Audio mix peak −6.6 dBFS, 0 clipped samples. |
| M3 | done | `npm run verify:m3`: 383 tests, restart test 6/6 (`kill -9` keeps level, XP, gear, bag, position), 8 account browser tests, 15 M2 smoke tests. Simulated solo time to level 20: 9–10 h. |
| M4 | done | `npm run verify:m4`: 600+ tests, 12 browser specs. 80 layout tests: every tier has its landmark on every node, every road reaches the centre. Killed (`kill -9`) 60 times during quest turn-ins: always all or nothing. 25 bots across the map: tick p95 5.5 ms. |
| M5 | done | `npm run verify:m5`: a full siege played in the browser (camps, engine sabotage, supply run, boss, victory and defeat). Killed (`kill -9`) 40 times while a siege was being decided: always all or nothing. Balance band asserted for 1–40 players. |
| M6 | done | `npm run verify:m6`: 812 tests, 8 GM dashboard browser specs. Hashes of every world table stay identical through propose, preview, edit and reject. Killed (`kill -9`) 24 times during approval: always all or nothing. |
| M7 | in progress | — |

## Known issues
- Built and verified on software rendering (no GPU, ~15–19 fps). Feel at 60/144 Hz and the *sound* of the audio need a human on real hardware.
- Time does not advance while the server is down; quest cooldowns pause too.
- A crash can lose about 10 s of activity counters (used for telemetry only).
- Dawnhold is never within two hops of a stronghold, so only an admin or dev command can besiege it.
- The admin token is shared: the audit log records addresses, not people.
- **The OpenAI provider has never talked to the real API** (no key in the build environment). It was tested against a local fake server that checks the request format. The mock provider is fully tested.
- In production the DM schedule is on (every 7 game days); with an API key set, each proposal is a paid request. In dev it only runs when asked.
- Docker Hub is unreachable from the build environment: `docker-compose.yml` passes `docker compose config` but the container itself has never been run here. All database tests ran against a native PostgreSQL 16.
- `npm run dev -- --embedded` was tested on Linux only.
- A server crash *during* a database outage loses what happened since the outage began (the server stops itself after 60 s without a database).
- No password change or reset.
