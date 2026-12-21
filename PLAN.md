# PLAN

Milestones run strictly in order. A milestone is done only when its command has been run and its real output confirmed; then commit. Results are recorded in `STATUS.md`.

## M1 — Responsive sandbox & authoritative netcode
**Verify:** `npm run verify:m1`
- [x] 20 Hz authoritative WebSocket server; mean tick interval 50 ms ± 2 ms
- [x] 32 m × 32 m stylized field renders; 4 enemy archetypes roam
- [x] WASD + mouse-orbit; predicted movement responds on the next frame
- [x] Reconciliation error stays < 5 cm in steady running at 120 ms simulated RTT
- [x] Remote entities interpolate smoothly (no backward snaps)
- [x] Speed-hack / malformed / flooded input rejected by the validation layer
- [x] `window.__GAME_DEBUG__` exposes player, target, cooldowns, node, siege, FPS/draw calls, tick/ping

## M2 — Combat feel & starter classes (hard quality gate)
**Verify:** `npm run verify:m2`
- [ ] All 16 abilities work, server-authoritative, data-driven
- [ ] GCD, cast bars, cooldown sweeps, 400 ms spell queue; client feedback on key-down, not on server reply
- [ ] Threat tables, taunt, heal threat, leash/evade/reset
- [ ] Interruptible Cultist cast; Brute slam and Champion telegraphs dodgeable at 120 ms RTT
- [ ] Floating numbers, VFX, procedural audio on every hit/cast/heal
- [ ] Loot, 3 gear slots, death + respawn
- [ ] Vitest combat/threat suite; Playwright plays all three classes and captures screenshots
- [ ] Screenshots reviewed by eye for readability

## M3 — Persistence & progression
**Verify:** `npm run verify:m3`
- [ ] Docker Compose Postgres + forward-only migrations
- [ ] Register / login / create / select character
- [ ] Levels 1–20; gear, inventory, XP, position saved
- [ ] No DB → server exits non-zero
- [ ] Restart test: kill -9 the server, restart, state intact

## M4 — 9-node world & suppression
**Verify:** `npm run verify:m4`
- [ ] Contiguous 9-node world, distinct silhouette per tier and per stronghold level
- [ ] Node XP → tier-up; suppression and min-distance rules enforced and unit-tested
- [ ] Strongholds spread along edges; players can raze them; Heartland cannot be razed
- [ ] Dev scenes `combat_sandbox`, `player_town`, `frontier_skirmish`, `ai_stronghold`

## M5 — Weeklong sieges
**Verify:** `npm run verify:m5`
- [ ] Stage machine, tug-of-war meter, siege quests, world boss
- [ ] Visible town degradation; win / loss consequences; gear safe on loss
- [ ] Time-scale + admin triggers; siege survives restart; scene `active_siege`

## M6 — AI DM & approval dashboard
**Verify:** `npm run verify:m6`
- [ ] Telemetry snapshot from Postgres; Zod-validated directives; mock + OpenAI providers
- [ ] Pacing and population guardrails
- [ ] GM UI: summary, diff, Approve / Edit / Reject; no mutation before approval (tested)

## M7 — Scale & polish
**Verify:** `npm run verify:m7`
- [ ] 25+ bots move, fight, quest concurrently; no crash, no desync, tick p95 < 50 ms
- [ ] Full Vitest + Playwright regression green
- [ ] README with one-command startup
