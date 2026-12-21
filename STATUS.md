# STATUS

**Current milestone:** M2 — in progress

| Milestone | State | Evidence |
|---|---|---|
| M1 | done | `npm run verify:m1`: 133 unit/integration tests, 16 browser tests. At 120 ms RTT: first step 3 ms after key-down, reconciliation error max 0.001 cm, 0 corrections through 300/700/1300 ms freezes. 25 bots: tick p95 1.0 ms. |
| M2 | in progress | — |
| M3–M7 | not started | — |

## Known issues
- Verified on software rendering (no GPU in the build environment, ~15–18 fps). Feel at 60/144 Hz needs a human on real hardware.
