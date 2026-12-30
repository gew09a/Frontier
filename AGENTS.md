# AGENTS

Who you are here: [CLAUDE.md](CLAUDE.md). A second developer's Claude keeps to [GUEST.md](GUEST.md); whoever looks after the whole reads [HANDOFF.md](HANDOFF.md) first.

## Layout
```
packages/shared   Data, wire protocol, pure rules (movement, combat, threat, nodes, siege, DM schemas, reserved names). No I/O, no DOM, no Node APIs.
packages/server   Authoritative game server: net/ (gateway, validation), sim/ (zones, combat, AI), world/ (nodes, quests, siege, dm/ = applying directives),
                  db/ (saving, migrations), auth/, http/, admin/ (admin API), dm/ (telemetry, providers, approval), dev/ (dev commands)
                  world/vale/ = Briarvale: talk, tales, trade, training, places
packages/client   Vite + Three.js. net/ game/ input/ render/ ui/ audio/ debug/ ; admin.html + admin/ = GM dashboard
                  render/materials = paint, surfaces, mesh builders; render/env = sceneries and the building kit; render/finish.ts = after the picture is drawn
tests/integration Persistence, admin and DM tests against a real PostgreSQL; restart*.test.ts kill the server process
tests/production  Smoke test of the built client on a production server
tests/e2e         Playwright
tests/bots        Headless WebSocket bots, balance labs, load test
scripts/          dev startup, doctor, verify runners. No shell syntax, no npx: they have to work on Windows
```

## Commands
| | |
|---|---|
| `npm install` | install all workspaces |
| `npm run doctor` | what is missing on this machine, and how to fix it |
| `npm run dev` | database (Docker or `DATABASE_URL`) + migrations + server + client |
| `npm run dev:embedded` | the same with a PostgreSQL inside the project folder |
| `npm run sandbox` | Briarvale at once, no database, nothing saved; `-- --yard` for the training ground |
| `npx tsx tests/bots/valeBalance.ts` | how long Briarvale's fights take and what they cost, per class |
| `python3 scripts/surfaces/make.py` | makes the surface textures again |
| `npx tsx scripts/sense/check.ts --list` | does Briarvale make sense? Whatever stands in a road, hangs in the air, runs into something else or has a dock on dry land; the rules are in `packages/shared/src/sense/`, one line of plain words each, and a test keeps them at zero |
| `npx tsx scripts/sense/reach.ts` | after changing the shape of a model: measures again how far each one reaches |
| `npm run typecheck` | all packages |
| `npm test` | Vitest (needs PostgreSQL: `npm run db:up`) |
| `npm run test:e2e` | Playwright |
| `npm run bots` | load test |
| `npm run art` | packs models made by hand, if you have some: [docs/art.md](docs/art.md). They never go into git |
| `npm run build`, `npm start` | production build, production server |
| `npm run smoke:production` | checks the two above |
| `npm run verify` | everything; `-- --list` shows the parts |
| `npm run verify:mN` | milestone gate |

## Hard rules
1. **Server owns state.** Clients send intents only. Never trust a client position, damage, cooldown or timestamp.
2. **All client input goes through `packages/server/src/net/validate.ts`.** No second parser.
3. **Prediction uses the server's code.** Movement lives once, in `shared/src/movement.ts`. Never fork it.
4. **Rules live in `shared` as pure functions**, with a Vitest test. Numbers live in `shared/src/data`.
5. **Feedback on key-down.** Any player action must show/sound something the same frame. The server confirms or rolls back.
6. **Render never touches sim.** VFX, UI, audio read state and events; they never write them.
7. **DB fails closed.** Never add an in-memory fallback. What belongs together (reward and quest, siege and spoils, directive and its consequences) is one transaction. JSON columns are checked with Zod when read; bad rows go to `quarantine`, never into the simulation.
8. **DM directives never mutate the world outside `applyDirective`**, and only when `APPROVED`. The enemy builds no other way. No names, accounts or chat in telemetry.
9. **Migrations are forward-only.** Add the next number; never edit an applied one.
10. **Secrets stay on the server**: never in a log, a response, a URL query or a test fixture. SQL only with parameters.
11. No non-goals (SPEC §4).
12. **Presentation may fail, entering may not.** Modules run in `game/moduleHost.ts`. Never assume a property of the machine (sample rate, storage, extensions, frame rate); add it to `m7-machines.spec.ts`.
13. No per-frame allocation in render loops: pool vectors, particles, DOM nodes.

## Style
Strict TypeScript, ESM, no default exports, no classes where a function will do. Comments say *why*. Files under ~500 lines.

## Definition of done
Verification command run, real output seen, `STATUS.md` updated, one commit per milestone.
