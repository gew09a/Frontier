# STATUS

**Current milestone:** M4 — in progress

| Milestone | State | Evidence |
|---|---|---|
| M1 | done | `npm run verify:m1`: at 120 ms RTT the first step is 3 ms after key-down; reconciliation error max 0.001 cm; 0 corrections through 300/700/1300 ms freezes. |
| M2 | done | `npm run verify:m2`: 313 unit/integration tests, 43 browser tests, balance bands asserted. 0 cast rollbacks at 0/60/120/200 ms RTT. 25 bots fighting: tick p95 5.5 ms. VFX peak 9 draw calls. Audio mix peak −6.6 dBFS, 0 clipped samples. |
| M3 | done | `npm run verify:m3`: 383 tests, restart test 6/6 (`kill -9` keeps level, XP, gear, bag, position), 8 account browser tests, 15 M2 smoke tests. Simulated solo time to level 20: 9–10 h. |
| M4 | in progress | — |
| M5–M7 | not started | — |

## Known issues
- Built and verified on software rendering (no GPU, ~15–19 fps). Feel at 60/144 Hz and the *sound* of the audio need a human on real hardware.
- A slow landing mid-run causes a 35–45 cm correction at 120 ms RTT (eased out, visible if you look for it). Fix needs speed changes announced for a future command.
- Docker Hub is unreachable from the build environment: `docker-compose.yml` passes `docker compose config` but the container itself has never been run here. All database tests ran against a native PostgreSQL 16.
- `npm run dev -- --embedded` was tested on Linux only.
- A server crash *during* a database outage loses what happened since the outage began (the server stops itself after 60 s without a database).
- No password change or reset.
