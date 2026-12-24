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
- [x] All 16 abilities work, server-authoritative, data-driven
- [x] GCD, cast bars, cooldown sweeps, 400 ms spell queue; client feedback on key-down, not on server reply
- [x] Threat tables, taunt, heal threat, leash/evade/reset
- [x] Interruptible Cultist cast; Brute slam and Champion telegraphs dodgeable at 120 ms RTT
- [x] Floating numbers, VFX, procedural audio on every hit/cast/heal
- [x] Loot, 3 gear slots, death + respawn
- [x] Vitest combat/threat suite; Playwright plays all three classes and captures screenshots
- [x] Screenshots reviewed by eye for readability

## M3 — Persistence & progression
**Verify:** `npm run verify:m3`
- [x] Docker Compose Postgres + forward-only migrations
- [x] Register / login / create / select character
- [x] Levels 1–20; gear, inventory, XP, position saved
- [x] No DB → server exits non-zero
- [x] Restart test: kill -9 the server, restart, state intact

## M4 — 9-node world & suppression
**Verify:** `npm run verify:m4`
- [x] Contiguous 9-node world, distinct silhouette per tier and per stronghold level
- [x] Node XP → tier-up; suppression and min-distance rules enforced and unit-tested
- [x] Strongholds spread along edges; players can raze them; Heartland cannot be razed
- [x] Dev scenes `combat_sandbox`, `player_town`, `frontier_skirmish`, `ai_stronghold`

## M5 — Weeklong sieges
**Verify:** `npm run verify:m5`
- [x] Stage machine, tug-of-war meter, siege quests, world boss
- [x] Visible town degradation; win / loss consequences; gear safe on loss
- [x] Time-scale + admin triggers; siege survives restart; scene `active_siege`

## M6 — AI DM & approval dashboard
**Verify:** `npm run verify:m6`
- [x] Telemetry snapshot from Postgres; Zod-validated directives; mock + OpenAI providers
- [x] Pacing and population guardrails
- [x] GM UI: summary, diff, Approve / Edit / Reject; no mutation before approval (tested)

## M7 — Scale & polish
**Verify:** `npm run verify:m7`
- [x] 25+ bots move, fight, quest concurrently; no crash, no desync, tick p95 < 50 ms
- [x] Full Vitest + Playwright regression green
- [x] README with one-command startup

## M8 — Starting zone and look
**Verify:** `npm run verify`
- [x] Briarvale: a zone of real size with a walled town, twelve areas, 20 enemy types, six named ones
- [x] 34 quests that can all be finished, in some order, with nothing but the map and the people in it
- [x] Merchants, trainers, inn, food and draughts, coins; every trade checked on the server and saved in one transaction
- [x] Characters from before are untouched: same place, same abilities
- [x] Balance measured with people as they are at that point (gear from quests so far, lessons so far)
- [x] World smooth and textured, darker in tone, in all three zones; telegraphs readable everywhere
- [x] A browser plays the first hour: quest, merchant, trainer, map, fight

### M8.1 — Class kits (owner's request, 2026-12-22)
**Verify:** `npm run verify`
- [x] Mage: one heal; Blink and Meteor in place of Renewing Light and Group Mend
- [x] Warrior: Savage Strike and Cleave at level 1, as fast as the other two; shield and guard lessons later; threat comes from the stance
- [x] Characters from before get the new ability for the lesson they paid for
- [x] Bosses still hold with a guard who uses his stance (they had only been measured without)

### M8.2 — Tall country (owner's request, 2026-12-22)
**Verify:** `npm run verify`
- [x] Hills, scarps, a lake between bluffs; cliffs stop feet, hills stop sight; no trap, nothing out of reach
- [x] Distinct countries: old wood, fir wood, moor, farmland, lake basin, spider wood, graves, blight; each with its own ground, growth and light
- [x] Trees 16–40 m high, boughs above the camera, undergrowth between them; the ground around the character visible at every zoom and angle
- [x] No place on the ground or on the map is a circle
- [x] Frame cost and loading time measured against the version before

## M9 — Talents, action bar, gear (owner's request, 2026-12-22)
**Verify:** `npm run verify`
- [x] Levels to 50. One talent point per level from 5 on; three trees per class with a role each; talents that change abilities, that grant new ones, and one last talent each
- [x] One place where an ability is worked out for a character (`resolveAbility`), used by server, prediction, tooltips and bots
- [x] Spellbook, talent window, two rows of twelve on the bar with drag and drop, kept per character
- [x] Sixteen places for gear; cloth, leather, mail; fifteen kinds of weapons; items made to a budget; sets and named things
- [x] What is worn is seen on the character, by everybody, piece by piece
- [x] Characters from before keep every item, lesson and level (migrations 008 and 009 on a database of the version before)
- [x] Fights in Briarvale last as long as they did

What follows is planned in `docs/BIG_WORLD.md`: a continent of 10 by 10 km to level 50, a second zone with the first dungeon, cities that grow and can be run by a player.

## M10 — The Aldermark: continent, dungeon, parties, towns (owner's request, 2026-12-22 and 23)
**Verify:** `npm run verify`
- [x] A continent of 10 by 10 km from a simulation of uplift, erosion, rain and rivers; sixteen countries, biomes with transitions; drawn near and far; loaded and simulated only where people are
- [x] Flying mount as a dev tool; waystones; coach and road out of Briarvale
- [x] Eleven countries with towns, people, quests, enemies: Hollowdown, Sallowfen, Elderwood, Skerrow, Dawnreach, Highmarch, Jadewater, Sunscar, Gloam, Cinderlands, Stormcrown
- [ ] Five to go: Amberveldt, Frostmere, Wyrmspine, Riven (drafts on branches), Pale Waste (nothing yet)
- [x] Parties of up to five, private copies, the Drowned Abbey for one to five
- [ ] The abbey's last two bosses for a lone mage, the last for a lone ranger; more dungeons (designed in the regions' NOTES.md)
- [x] Settlements that grow with activity, can be founded, claimed and managed
- [ ] The whole browser suite on this version; frame rate on a real graphics card

## M11 — The world is taken: occupation, reasons to go everywhere (owner's request, 2026-12-23)
**Verify:** `npm run verify`; `npx tsx scripts/realm/reasons.ts`
- [x] Aggro by level, longer leash, slower respawns
- [x] Briarvale: 54 tales, 21 places, work further from its givers
- [x] 182 holds of the Host, layouts and soldiers, the Kiln; taking, retaking, supply, patrols, wagons, map
- [x] A strand about the Host in each of the eleven written countries
- [x] A quest within 130 m of 86 to 95 % of the ground in fifteen countries
- [x] Finds in all sixteen countries
- [x] Amberveldt, Frostmere, Wyrmspine, Riven
- [x] The Pale Waste
- [x] Smoke over every hold and the Kiln seen for kilometres
- [x] `/ready`, `/xp`: judging a level without playing up to it

## M12 — One zone like a finished game (owner's request, 2026-12-23, 16:19; runs until he says stop)
**Plan and measures:** `docs/VALE_POLISH.md`
- [x] Enemies everywhere in all sixteen countries, on the roads too
- [x] Briarvale: larger places, daylight, views, creatures that do something
- [x] Day, evening and night; rare creatures; set pieces; a town one can enter, with people who live by the hour
- [ ] Every place of Briarvale at 8 of 10 or better (lowest now 6.6); the first hour: level 8 by 55 minutes, 3 deaths, 12 % reading, for all three classes
- [x] Towns of all countries: enterable, each with a look of its own, inhabited
- [ ] Hollowdown as the second finished zone, then the other countries' places

What comes long after this, and what must not be built in its way: `docs/VISION.md`.
